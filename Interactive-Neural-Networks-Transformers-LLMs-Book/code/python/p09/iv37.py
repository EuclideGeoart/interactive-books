"""IV-37 — From Unicode Text to Token IDs.

The declared byte vocabulary maps each UTF-8 byte to the same numeric ID.
That declaration does not make IDs semantic distances or Unicode scalars.
The optional EOS control appends ID512; literal '<eos>' is ordinary text.

Hand default: A=65; é=233=3*64+41 -> [195,169]. Fox U+1F98A is
129418=0*64**3+31*64**2+38*64+10 -> [240,159,166,138]. Its UTF-16
units are D83E,DD8A: 62*1024+394+65536=129418. Offsets [0,1,2] count
UTF-16 units; the input has 4 units, 3 scalars and 7 bytes. Decoder payload
accumulators for the fox are 0,31,2022,129418, not copied input characters.
Empty input is valid; no zero-length tensor is padded with invented values.

Keep token_reference.py beside this file. Loading uses __file__, so an absolute
script path or file-based import works independently of the process cwd.
All source, imports, NumPy operations and CLI paths remain UNRUN.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType

_helper_spec = importlib.util.spec_from_file_location(
    "_p09_token_reference", Path(__file__).resolve().with_name("token_reference.py"))
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)

DEFAULT_IV37 = MappingProxyType(dict(_helper.IV37_DEFAULTS))


@_helper.guarded
def derive_iv37(state):
    """Validate, encode actual scalars/bytes/IDs, decode IDs, then compare strings."""
    s = _helper.text_state(state, 37)
    input_text, eos = s["text"], s["eos"]
    encoding_trace = _helper.TokenTrace()
    encoded = _helper.utf8_encode(input_text, "source", encoding_trace)
    units = _helper.utf16_length(input_text)
    trace = _helper.TokenTrace()
    trace.add("setup", "Count exact text storage and declare byte IDs", "byte IDs=0..255; EOS=512; byteBound=32",
              "UTF-16 units store the input string; Unicode scalars name code points; UTF-8 uses one to four bytes per scalar. Byte IDs equal byte values by this toy vocabulary declaration.",
              dict(eos=eos), dict(utf16Units=units, scalarCount=len(encoded["codePoints"]), byteBound=_helper.BYTE_BOUND, EOS=_helper.EOS))
    trace.steps.extend(encoding_trace.steps)
    # These are real NumPy int32 IDs, separate from the source byte storage.
    ids = encoded["bytes"].copy()
    for index, stored in enumerate(encoded["bytes"]):
        byte = int(stored)
        trace.add(f"byte_token_{index}", f"Byte {index} becomes its declared token ID", "id=byte",
                  "This is a vocabulary lookup declaration, not a universal property of tokenizers or a measure of semantic similarity.",
                  dict(index=index, byte=byte), dict(id=byte))
    ids = _helper.append_eos(ids, eos, "byte", trace)
    decoded = _helper.decode_byte_ids(ids, eos, "byte", trace)
    equal = int(decoded["decoded"] == input_text)
    if not equal:
        raise _helper.NumericalFault("INVALID_INPUT", "Actual byte reconstruction did not equal the original text.")
    trace.add("roundtrip", "Compare actual reconstructed text with input", "equal=(actualDecoded===input)",
              "The decoder concatenated validated scalar reconstructions from expanded IDs. Empty input reconstructs the empty string; EOS contributes no text.",
              dict(originalUnits=units, decodedUnits=_helper.utf16_length(decoded["decoded"]), decodedByteCount=len(decoded["bytes"])),
              dict(tokenCount=len(ids), equal=equal))
    tensors = []
    for identifier, axis, values, provenance in (
        ("CodePoints", "Scalars", encoded["codePoints"], "Validated Unicode scalars in source order."),
        ("UTF16Offsets", "Scalars", encoded["offsets"], "Zero-based source UTF-16 offset for each scalar."),
        ("Bytes", "Bytes", encoded["bytes"], "Manual UTF-8 encoding in source byte order."),
        ("TokenIDs", "Tokens", ids, "Declared byte IDs, with explicit optional EOS tail."),
        ("DecodedBytes", "Bytes", decoded["bytes"], "Actual ID expansions passed into the strict UTF-8 decoder."),
    ):
        if len(values):
            tensors.append(_helper.tensor(identifier, axis, values, provenance))
    summary = dict(utf16Units=units, scalarCount=len(encoded["codePoints"]), byteCount=len(encoded["bytes"]),
                   tokenCount=len(ids), eos=eos, EOS=_helper.EOS)
    texts = dict(input=input_text, decoded=decoded["decoded"], byteLabels=_helper.byte_labels(ids),
                 byteExpansions=_helper.byte_expansions(ids))
    return trace.result(summary, tensors, texts)


if __name__ == "__main__":
    _helper.run(derive_iv37, DEFAULT_IV37)
