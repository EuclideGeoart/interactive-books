# IV66 independent output-count correction — 2026-10-25

Independent reviewer Confucius (Sol Extra High) hand-counted the signed contract and all three actual projection constructions before adoption. Default observed output count1309 agrees with that independent derivation. This corrects the manual count hypothesis, not numerical results or a trace-cap failure.

Both original strict39 tokenizer frames AND the complete tokenizer output-copy frame are required. For example `capstone_tokenizer_setup_corpusUnits` and `capstone_tokenizer_outputs_setup_corpusUnits` are distinct required aliases. The prior inventory counted only the latter family.

| Output family | Default | Conservative ceiling |
| --- | ---: | ---: |
| Root primary summaries |22|22|
| Setup/raw/vocabulary |28|28|
| Original tokenizer frame aliases S |120|158|
| Complete tokenizer-map copy K=S+11 |131|169|
| Both full uncached forwards |310+634=944|636+1003=1639|
| Final real decoding |42|68|
| Finish summary aliases |22|22|
| Total |1309|2106|

Tokenizer frame-output families, default/max: setup8/8, UTF8 encoding24/24, pair counts6/8, comparisons14/21, selections4/8, rule expansions3/8, training replacements10/15, target replacements5/20, corpus expansion+decode28/26, target expansion+decode14/16, roundtrip4/4. Their totals are120/158.

One unchanged block contributes `(21T²+215T+18)/2` scalar frame outputs: normalization32T; setup/reshape9; projection/permutation24T; scores4T²; softmax(5T²+5T)/2; value mixing4T²+2T; join/projection12T; residuals4T; FFN31T. A complete capstone forward adds feature4T, readout20T, class-softmax(17+A)T, selection4 and disposition(T+6), giving `21T²+(257+A)T+28`.

With N logical IDs, e the EOS flag and B decoded bytes, final decoding contributes `2N-e+6B`. Therefore root outputs are `72+S+K+sum(forward(Td,A))+2N-e+6B`, equivalently `61+2K+sum(forward(Td,A))+2N-e+6B`. Default is72+120+131+310+634+42=1309. The exact aa/merges2/two257-selections case has T2/3,A5,N4,B10 and72+158+169+636+1003+68=2106.

Default aliases are1287 in addition to22 primary outputs. Default317frames/257tensors/1157cells/80texts/36natives and conservative510frames/267tensors/1809cells/80texts/67natives are unaffected. The512-operation limit, full traces, duplicate-copy roles, WORD/VALUE semantics, all arithmetic, tolerances and native admissions remain intact.

Current executable unit/browser/canonical/independent assertions and fixture budgets use1309/2106. This addendum supersedes1189/1948 count hypotheses in historical H review/handoff notes, IMPLEMENTATION_LEDGER records, OPEN_VALIDATION_RISKS and oracle manifest narrative; those records preserve their original chronology and are not executed evidence. H_AUTHOR_NOTES and H_OWNER_ADOPTION contain the corrected current formula. Full acceptance still requires the complete runtime campaign; this correction grants none.
