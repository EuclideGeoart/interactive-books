"""IV-38 — Subwords and Vocabulary Trade-Offs.

Compute THREE real streams for the same exact text: character ID=1024+scalar,
byte ID=byte, and longest active byte piece with byte fallback. Every stream
is decoded independently from its actual IDs. This fixed dictionary is not
trained BPE; IV-39 will add learned pair ranks under a separate signed packet.

Hand default 'lower low': bytes [108,111,119,101,114,32,108,111,119].
At byte offset0 both low(ID384,width3) and lower(ID385,width5) match; choose
385. At offset5 the space falls back to32; at offset6 choose384. Result:
[385,32,384], compared with nine byte tokens and nine character tokens.
vocabLimit1 gives [384,101,114,32,384]; limit0 gives all nine bytes.
'猫' has one scalar U+732B=29483=7*4096+12*64+43, three bytes [231,140,171]
and three byte-fallback pieces. NFC é and e+combining-acute remain different.
Possible vocabulary sizes include reserved EOS: 1112065 / 257 / (257+limit).
These counts do not allocate an embedding matrix or prove model quality.

All code is authored source. No import, calculation, test or CLI was executed.
Keep token_reference.py beside this file; paths resolve from __file__.
"""
import importlib.util
from pathlib import Path
from types import MappingProxyType
import numpy as np

_helper_spec = importlib.util.spec_from_file_location(
    "_p09_token_reference", Path(__file__).resolve().with_name("token_reference.py"))
_helper = importlib.util.module_from_spec(_helper_spec)
_helper_spec.loader.exec_module(_helper)

DEFAULT_IV38 = MappingProxyType(dict(_helper.IV38_DEFAULTS))


@_helper.guarded
def derive_iv38(state):
    """Encode three vocabularies, save greedy decisions, decode each actual stream."""
    s = _helper.text_state(state, 38)
    input_text, limit, eos = s["text"], s["vocabLimit"], s["eos"]
    encoding_trace = _helper.TokenTrace()
    encoded = _helper.utf8_encode(input_text, "source", encoding_trace)
    units = _helper.utf16_length(input_text)
    trace = _helper.TokenTrace()
    trace.add("setup", "Declare three independent token vocabularies", "characterID=1024+cp; byteID=byte; active subwords=first vocabLimit entries",
              "Every stream preserves the same exact input. The fixed dictionary is not trained, and character means scalar, not grapheme. All controls are validated before any text semantics.",
              dict(vocabLimit=limit, eos=eos),
              dict(utf16Units=units, scalarCount=len(encoded["codePoints"]), byteBound=_helper.BYTE_BOUND,
                   characterBase=_helper.CHARACTER_BASE, EOS=_helper.EOS))
    trace.steps.extend(encoding_trace.steps)
    # Add the namespace base with Python ints, then store the actual int32 IDs.
    character_ids = np.array([_helper.CHARACTER_BASE + int(cp) for cp in encoded["codePoints"]], dtype=np.int32)
    for index, stored in enumerate(encoded["codePoints"]):
        cp = int(stored)
        trace.add(f"char_token_{index}", f"Character scalar {index} gets an algorithmic ID", "id=1024+codePoint",
                  "This invertible namespace has holes for surrogate code points and does not allocate a dense embedding table.",
                  dict(index=index, codePoint=cp, utf16Offset=int(encoded["offsets"][index])), dict(id=int(character_ids[index])))
    character_ids = _helper.append_eos(character_ids, eos, "char", trace)
    byte_ids = encoded["bytes"].copy()
    for index, stored in enumerate(encoded["bytes"]):
        byte = int(stored)
        trace.add(f"byte_token_{index}", f"Byte {index} gets its declared ID", "id=byte",
                  "One Unicode scalar may contribute several byte tokens; every byte is retained.",
                  dict(index=index, byte=byte), dict(id=byte))
    byte_ids = _helper.append_eos(byte_ids, eos, "byte", trace)
    subword_ids = _helper.greedy_ids(encoded["bytes"], limit, trace)
    subword_ids = _helper.append_eos(subword_ids, eos, "subword", trace)
    character_decoded = _helper.decode_character_ids(character_ids, eos, "char", trace)
    byte_decoded = _helper.decode_byte_ids(byte_ids, eos, "byte", trace)
    subword_decoded = _helper.decode_subword_ids(subword_ids, eos, limit, "subword", trace)
    character_equal = int(character_decoded == input_text)
    byte_equal = int(byte_decoded["decoded"] == input_text)
    subword_equal = int(subword_decoded["decoded"] == input_text)
    if not (character_equal and byte_equal and subword_equal):
        raise _helper.NumericalFault("INVALID_INPUT", "An actual token stream did not reconstruct the original text.")
    trace.add("roundtrip", "Compare all three actual reconstructions", "eachEqual=(actualDecoded===input)",
              "Three decoders independently reconstruct text from actual IDs. Token counts include explicit EOS; source byte and scalar counts do not.",
              dict(originalUnits=units, characterDecodedUnits=_helper.utf16_length(character_decoded),
                   byteDecodedUnits=_helper.utf16_length(byte_decoded["decoded"]), subwordDecodedUnits=_helper.utf16_length(subword_decoded["decoded"])),
              dict(characterTokens=len(character_ids), byteTokens=len(byte_ids), subwordTokens=len(subword_ids),
                   characterEqual=character_equal, byteEqual=byte_equal, subwordEqual=subword_equal))
    character_labels, character_expansions = [], []
    for index, character in enumerate(input_text):
        cp = int(encoded["codePoints"][index])
        character_labels.append(f"{_helper.json_text(character)} U+{cp:04X}")
        start, width = int(encoded["byteOffsets"][index]), int(encoded["byteWidths"][index])
        character_expansions.append(_helper.json_text(encoded["bytes"][start:start + width].tolist()))
    if eos == 1:
        character_labels.append("EOS (explicit control)")
        character_expansions.append("[]")
    tensors = []
    for identifier, axis, values, provenance in (
        ("CodePoints", "Scalars", encoded["codePoints"], "Validated source scalars, not grapheme clusters."),
        ("Bytes", "Bytes", encoded["bytes"], "Manual UTF-8 encoding shared by the byte and greedy encoders."),
        ("CharacterIDs", "CharacterTokens", character_ids, "1024 plus each scalar, followed by explicit optional EOS."),
        ("ByteIDs", "ByteTokens", byte_ids, "Byte-valued IDs, followed by explicit optional EOS."),
        ("SubwordIDs", "SubwordTokens", subword_ids, "Actual longest-match decisions with byte fallback and explicit optional EOS."),
    ):
        if len(values):
            tensors.append(_helper.tensor(identifier, axis, values, provenance))
    for identifier, _, expansion in _helper.SUBWORDS[:limit]:
        values = np.array(expansion, dtype=np.int32)
        tensors.append(_helper.tensor(f"Vocab{identifier}Bytes", "PieceBytes", values,
                                      "Fixed authored dictionary entry; no learned parameters."))
    labels = {identifier: label for identifier, label, _ in _helper.SUBWORDS[:limit]}
    expansions = {identifier: expansion for identifier, _, expansion in _helper.SUBWORDS[:limit]}
    subword_labels, subword_expansions = [], []
    for stored in subword_ids:
        identifier = int(stored)
        subword_labels.append("EOS (explicit control)" if identifier == _helper.EOS else
                              f"byte {identifier}" if identifier <= 255 else _helper.json_text(labels[identifier]))
        expansion = [] if identifier == _helper.EOS else [identifier] if identifier <= 255 else expansions[identifier]
        subword_expansions.append(_helper.json_text(expansion))
    summary = dict(byteCount=len(encoded["bytes"]), characterTokens=len(character_ids), byteTokens=len(byte_ids), subwordTokens=len(subword_ids),
                   scalarCount=len(encoded["codePoints"]), utf16Units=units, activeSubwordEntries=limit,
                   characterVocabularyItems=1112065, byteVocabularyItems=257, subwordVocabularyItems=257 + limit, eos=eos, EOS=_helper.EOS)
    texts = dict(input=input_text, characterDecoded=character_decoded, byteDecoded=byte_decoded["decoded"], subwordDecoded=subword_decoded["decoded"],
                 characterLabels=character_labels, characterExpansions=character_expansions,
                 byteLabels=_helper.byte_labels(byte_ids), byteExpansions=_helper.byte_expansions(byte_ids),
                 subwordLabels=subword_labels, subwordExpansions=subword_expansions,
                 vocabularyLabels=[_helper.json_text(label) for _, label, _ in _helper.SUBWORDS[:limit]])
    return trace.result(summary, tensors, texts)


if __name__ == "__main__":
    _helper.run(derive_iv38, DEFAULT_IV38)
