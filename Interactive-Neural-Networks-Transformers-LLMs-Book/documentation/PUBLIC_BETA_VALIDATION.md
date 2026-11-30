# Book IV public beta: validation status

The owner authorized public beta publication on 1 December 2026, without restarting the validation campaign. The public beta application and publication source is `30a7bd328c25f1c965df0a3382a05feafbf81cb4`; the subsequent documentation-only checkpoint records this SHA. The earlier validated feature-branch baseline was `a497efbe862ef9dded34db20b1106c4f17f740dd`.

An uninterrupted five-command milestone passed on earlier commit `ef88cdb`: 203 unit files, 4,596 tests passed and 6 skipped, plus the four later milestone commands. It is historical evidence, not a final-source acceptance. A later milestone on `a497efb` was intentionally stopped after 24 unit tests passed at the owner's request. Subsequent focused IV40–42 browser checks and the IV40 mobile fix are recorded in the preserved local validation receipts. These checks cover different source states and are not combined into a complete gate.

The IV40 mobile overflow correction was verified by the previously failing focused browser check. Exhaustive final browser acceptance, including the remaining root/subpath, viewport and accessibility matrix, is incomplete. Native-device, assistive-technology and comprehensive offline acceptance are not claimed. The beta is published with these limitations.

Raw mathematical and browser evidence is retained outside Git under `validation-results/`; generated logs, screenshots, traces and builds are excluded from the repository. See the preserved `stabilization-2026-10-25/FAST-ONLY-2026-12-01.md` for the latest focused checks and original receipts for their exact provenance.

A clean independent `npm ci` and root `npm run build` succeeded with Node 24.18.0 and the committed lockfile, without Book II dependency links.
