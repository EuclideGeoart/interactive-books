"""Regression evidence for the Book IV native exp/log four-step convention."""
import math
import struct
import unittest

from native import Rejected, bits, check, compare, rank, reference


def word(value):
    return struct.unpack('>d', bytes.fromhex(value))[0]


class NativeAdmissionTests(unittest.TestCase):
    def test_adjacent_representable_steps(self):
        references = [
            1.0, math.nextafter(1.0, -math.inf), math.nextafter(1.0, math.inf),
            -1.0, math.nextafter(-1.0, -math.inf), math.nextafter(-1.0, math.inf),
            float.fromhex('0x1p-1022'), -float.fromhex('0x1p-1022'), 0.0, -0.0,
        ]
        for ref in references:
            for direction in (-math.inf, math.inf):
                actual = ref
                for step in range(6):
                    with self.subTest(ref=ref, direction=direction, step=step):
                        if step <= 4:
                            compare(ref, actual)
                        else:
                            with self.assertRaises(Rejected):
                                compare(ref, actual)
                    actual = math.nextafter(actual, direction)
        self.assertEqual(rank(0.0), rank(-0.0))
        self.assertEqual(abs(rank(-5e-324) - rank(0.0)), 1)
        self.assertEqual(bits(word('3feffffffffffffc')), bits(1.0 - 4 * 2.0**-53))
        self.assertEqual(bits(word('3ff0000000000004')), bits(1.0 + 4 * 2.0**-52))

    def test_original_independently_rounded_iv40_words(self):
        operand = word('4002f16ac6c59de7')
        self.assertEqual(bits(reference('log', operand)), 0x3feb957620981157)
        for output in ('3feb957620981156', '3feb957620981157'):
            check(40, 'normalization-log', operand, word(output))
        for direction in (-math.inf, math.inf):
            result = reference('log', operand)
            for step in range(1, 6):
                result = math.nextafter(result, direction)
                if step <= 4:
                    check(40, 'normalization-log', operand, result)
                else:
                    with self.assertRaises(Rejected):
                        check(40, 'normalization-log', operand, result)

    def test_reference_refines_and_fails_closed(self):
        operand = word('4002f16ac6c59de7')
        with self.assertRaises(Rejected):
            reference('log', operand, (1,))
        self.assertEqual(bits(reference('log', operand, (1, 2, 120))), 0x3feb957620981157)

    def test_exact_identities_and_invalid_native_results(self):
        for zero in (0.0, -0.0):
            self.assertEqual(bits(check(40, 'shifted-exp', zero, 1.0)), bits(1.0))
        self.assertEqual(bits(check(40, 'normalization-log', 1.0, 0.0)), bits(0.0))
        cases = [
            (40, 'normalization-log', 1.0, -0.0), (40, 'shifted-exp', 0.0, 0.0),
            (42, 'shifted-exp', -1.0, -1.0), (42, 'normalization-log', 2.0, 0.0),
            (42, 'normalization-log', 2.0, -1.0), (42, 'normalization-log', 2.0, math.nan),
            (42, 'shifted-exp', -1.0, math.inf), (42, 'shifted-exp', math.nan, 1.0),
            (42, 'normalization-log', math.inf, 1.0), (40, 'shifted-exp', -80.0, 1.0),
            (41, 'perplexity-exp', 26.0, 1.0), (40, 'perplexity-exp', 0.0, 1.0),
            (40.0, 'normalization-log', 2.0, 0.6931471805599453),
        ]
        for case in cases:
            with self.subTest(case=case), self.assertRaises(Rejected):
                check(*case)


if __name__ == '__main__':
    unittest.main()
