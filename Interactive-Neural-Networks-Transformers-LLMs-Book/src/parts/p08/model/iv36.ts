import { finite, tensor, unavailable, type NumericalResult } from '../../../platform/numerics';
import { ROPE_DEFAULTS, positionState, positionTrace } from './positions';

export const DEFAULT_IV36 = Object.freeze({ ...ROPE_DEFAULTS });
export function deriveIV36(state: Record<string, number>): NumericalResult {
  try {
    const s = positionState(state, 36), trace = positionTrace(), { D, base, m, n } = s, pairs = D / 2;
    trace.add('setup', 'Validate adjacent pairs and choose query/key positions', 'pairs=D/2; D must be even; query position=m; key position=n',
      'All 12 stored scalars are validated, including q2,q3,k2,k3 at D=2. Positions are integer indices; their frequency-scaled angles are radians. This standard mechanism rotates Q and K, not V.',
      s, { D, pairs, base, m, n });
    const Q = [s.q0, s.q1, s.q2, s.q3].slice(0, D), K = [s.k0, s.k1, s.k2, s.k3].slice(0, D);
    const Frequencies: number[] = [], Angles: number[] = [];
    function rotate(route: string, position: number, vector: number[]) {
      const rotated: number[] = [];
      for (let pair = 0; pair < pairs; pair++) {
        const x = vector[2 * pair], y = vector[2 * pair + 1], exponent = -2 * pair / D;
        const frequency = finite(base ** exponent, 'rotary frequency'), angle = finite(position * frequency, 'rotary angle');
        const cosine = finite(Math.cos(angle), 'rotation cosine'), sine = finite(Math.sin(angle), 'rotation sine');
        const product0 = finite(x * cosine, 'x*cosine'), product1 = finite(y * sine, 'y*sine');
        const product2 = finite(x * sine, 'x*sine'), product3 = finite(y * cosine, 'y*cosine');
        const value0 = finite(product0 - product1, 'rotated first coordinate'), value1 = finite(product2 + product3, 'rotated second coordinate');
        rotated.push(value0, value1); Angles.push(angle);
        if (route === 'q') Frequencies.push(frequency);
        trace.add(`${route}_rotate_${pair}`, `${route === 'q' ? 'Query' : route === 'k' ? 'Key' : 'Relative key'} rotation: pair ${pair}`,
          'frequency=base**(-2*pair/D); angle=position*frequency; c=cos(angle); s=sin(angle); product0=x*c; product1=y*s; product2=x*s; product3=y*c; value0=product0-product1; value1=product2+product3',
          route === 'relative' ? 'Rotate the original key at the derived signed position n-m. A negative relative angle is valid; it is not a raw position to revalidate.' : 'Rotate one adjacent pair, preserving its real squared norm. Pair 0 uses frequency 1 for both supported widths, D=2 and D=4.',
          { pair, position, base, D, x, y, exponent }, { frequency, angle, cosine, sine, product0, product1, product2, product3, value0, value1 });
      }
      return rotated;
    }
    const RotatedQ = rotate('q', m, Q), RotatedK = rotate('k', n, K), RelativeK = rotate('relative', n - m, K);
    function dotProduct(prefix: string, q: number[], k: number[]) {
      let running = 0;
      for (let pair = 0; pair < pairs; pair++) {
        const q0 = q[2 * pair], q1 = q[2 * pair + 1], k0 = k[2 * pair], k1 = k[2 * pair + 1], previous = running;
        const product0 = finite(q0 * k0, 'dot first product'), product1 = finite(q1 * k1, 'dot second product');
        const pairDot = finite(product0 + product1, 'pair dot');
        running = finite(previous + pairDot, 'dot running sum');
        trace.add(`${prefix}_${pair}`, `${prefix === 'dot' ? 'Rotated Q with rotated K' : 'Original Q with relative K'}: dot pair ${pair}`,
          'product0=q0*k0; product1=q1*k1; pairDot=product0+product1; running=previous+pairDot',
          'Pairs accumulate from zero in increasing pair order. The relative route uses the original Q and K rotated by n-m, not m-n.',
          { pair, q0, q1, k0, k1, previous }, { product0, product1, pairDot, running });
      }
      return running;
    }
    const dot = dotProduct('dot', RotatedQ, RotatedK), relativeDot = dotProduct('relative_dot', Q, RelativeK);
    let qBeforeSquared = 0, qAfterSquared = 0, kBeforeSquared = 0, kAfterSquared = 0;
    for (let pair = 0; pair < pairs; pair++) {
      const q0 = Q[2 * pair], q1 = Q[2 * pair + 1], k0 = K[2 * pair], k1 = K[2 * pair + 1];
      const qR0 = RotatedQ[2 * pair], qR1 = RotatedQ[2 * pair + 1], kR0 = RotatedK[2 * pair], kR1 = RotatedK[2 * pair + 1];
      const values = {
        qBeforeSquared: finite(q0 * q0 + q1 * q1, 'Q pair squared norm'),
        qAfterSquared: finite(qR0 * qR0 + qR1 * qR1, 'rotated Q pair squared norm'),
        kBeforeSquared: finite(k0 * k0 + k1 * k1, 'K pair squared norm'),
        kAfterSquared: finite(kR0 * kR0 + kR1 * kR1, 'rotated K pair squared norm'),
      };
      qBeforeSquared = finite(qBeforeSquared + values.qBeforeSquared, 'Q total squared norm');
      qAfterSquared = finite(qAfterSquared + values.qAfterSquared, 'rotated Q total squared norm');
      kBeforeSquared = finite(kBeforeSquared + values.kBeforeSquared, 'K total squared norm');
      kAfterSquared = finite(kAfterSquared + values.kAfterSquared, 'rotated K total squared norm');
      trace.add(`norm_${pair}`, `Squared norms before and after: pair ${pair}`,
        'qBeforeSquared=q0*q0+q1*q1; qAfterSquared=qR0*qR0+qR1*qR1; kBeforeSquared=k0*k0+k1*k1; kAfterSquared=kR0*kR0+kR1*kR1',
        'Each squared norm is two explicit squares and their sum. Total squared norms add these pair results from zero in increasing pair order; rounding residuals are retained.',
        { pair, q0, q1, k0, k1, qR0, qR1, kR0, kR1 }, values);
    }
    const score = finite(dot / Math.sqrt(D), 'scaled rotary score'), relativeScore = finite(relativeDot / Math.sqrt(D), 'scaled relative score');
    const difference = finite(dot - relativeDot, 'relative identity residual');
    const normQError = finite(qAfterSquared - qBeforeSquared, 'Q norm residual'), normKError = finite(kAfterSquared - kBeforeSquared, 'K norm residual');
    trace.add('summary', 'Compare relative-position identity and squared norm evidence',
      'score=dot/sqrt(D); relativeScore=relativeDot/sqrt(D); difference=dot-relativeDot; normQError=qAfterSquared-qBeforeSquared; normKError=kAfterSquared-kBeforeSquared',
      'The real identity is dot(R_m q,R_n k)=dot(q,R_(n-m)k). Stored residuals are actual binary64 subtractions, not asserted zeros. Scaling uses D, including the second pair at D=4.',
      { dot, relativeDot, D, qBeforeSquared, qAfterSquared, kBeforeSquared, kAfterSquared }, { score, relativeScore, difference, normQError, normKError });
    return { status: 'defined', outputs: { dot, relativeDot, score, difference, relativeScore, normQError, normKError, D, m, n, base, ...trace.outputs }, steps: trace.steps, tensors: [
      tensor('Q', [D], ['Feature'], Q, 'Original active query coordinates; inactive stored coordinates remain validated.'),
      tensor('K', [D], ['Feature'], K, 'Original active key coordinates.'),
      tensor('RotatedQ', [D], ['Feature'], RotatedQ, 'Adjacent query pairs rotated at position m.'),
      tensor('RotatedK', [D], ['Feature'], RotatedK, 'Adjacent key pairs rotated at position n.'),
      tensor('RelativeK', [D], ['Feature'], RelativeK, 'Original key rotated at the signed relative position n-m.'),
      tensor('Frequencies', [pairs], ['Pair'], Frequencies, 'base**(-2*pair/D); pair 0 is 1 for both D=2 and D=4.'),
      tensor('Angles', [3, pairs], ['Route', 'Pair'], Angles, 'Route rows in order: Q at m, K at n, relative K at n-m. Angles are radians.'),
    ] };
  } catch (error) { return unavailable(error); }
}
