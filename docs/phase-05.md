# Phase 5 handoff · 2027-01-02

**In progress.** The owner chose the hybrid approach, then requested local notebooks for a later owner-run Colab session. [Draft PR #6](https://github.com/debmalyo-hub07/Fixmycity/pull/6) uses phase-5/vision. [Implementation 72bb637](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53192798567) passed all four CI jobs. Read the [vision guide](vision.md), [decisions](decisions.md) and [reporting limits](reporting.md).

## Verification

- A project-only Python 3.13 environment on Windows passed the two service and eligibility tests plus notebook validation. Windows Application Control blocked PyTorch's native library. Leave that policy in place. The Linux CPU job exercises the training path.
- On Node 24, npm ci --ignore-scripts, npm run build, npm run typecheck, npm test and npm run bench passed. Linux CI added npm run db:check with temporary PostGIS and Chrome. Existing web checks use synthetic data.
- Linux Python 3.12 ran the commands in the [guide](vision.md#local-verification-and-service) and executed the four notebook bodies with synthetic defaults. The wiring test uses 48 generated patterns, random initial weights, 64-pixel inputs and two epochs per candidate. It checks masked gradients, arithmetic, checkpoint restart in a separate process, three architectures, evaluation, ONNX CPU export and disabled suggestions.
- Node checked the temporary authenticated API with generated Phase 4 examples. Chrome ran the WebAssembly runtime locally without a CDN. No citizen media or secrets were used. The [initial export exercise](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53192218061) measured 6,076,484 bytes for FP32 and 1,691,031 for INT8. INT8 had higher median warm latency on that CPU. This small fixture is unsuitable for release performance estimates.

## Archive tooling

[Review tools at 74eff30](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53256282020) passed all four jobs. Run `python -m unittest ml.test_api ml.test_archive -v` for the synthetic checks. These cover partial transfers, unsafe archive paths, repeated images across partitions, offline links and comparison of the hash index with exhaustive search. The actual archive is held locally. CI never reads it.

## Private intake extension, 2027-01-02

Tested phase-5/vision at b5466b2 with the Node 24 commands above, `python -m unittest ml.test_api ml.test_archive ml.test_commons -v` (nine passed) and `python -m ml.verify_notebooks` (four passed). Local `python -m ml.commons` indexed 22 candidates. Rechecked SHA-256 on the copies and confirmed the loader rejected the pending sheet. See [suitability and privacy findings](vision.md#training-crop-suitability). Keep both batches offline. To roll back this intake, stop using the new sheet and revert the importer commit. Preserve any local review decisions.

## Cross-batch comparison, 2027-01-02

On phase-5/vision, tested 100cb78 with the Node 24 commands above, `python -m unittest ml.test_api ml.test_archive ml.test_commons` (ten passed) and `python -m ml.verify_notebooks` (four passed). [Offline comparison](vision.md#compare-private-batches) covered 46 pending candidates and the loader rejected the second working sheet. No new dependencies. Review repeated credits and metadata before any real training. To roll back, revert the comparison commit and set the private report aside. Neither original inventory changes.

## International source audit, 2027-01-02

Tested phase-5/vision at 1a82bea. The Node 24 commands above passed locally. Run `python -m unittest ml.test_api ml.test_archive ml.test_commons ml.test_source_audit` (13 synthetic tests), `python -m ml.verify_notebooks` (four notebooks) and [the offline publisher audit](vision.md#international-source-audit). No new dependencies. Six training samples passed technical checks and the loader rejected the pending inventory. No complete international image archive has been verified. To roll back, revert the audit commit and set aside the new private folder. Leave existing inventories intact.

## Targeted training intake, 2027-01-02

On phase-5/vision, tested 5a410b6 with the Node 24 commands above, `python -m unittest ml.test_api ml.test_archive ml.test_commons ml.test_source_audit ml.test_training_review` (18 passed) and `python -m ml.verify_notebooks` (four passed). No new packages. See [private review commands](vision.md#independent-photo-review).

The local India snapshot contains 1,578 unapproved frames. Zenodo snapshot 2 captured 332 completed frames including all 96 controls. It flagged 140 possible sequence overlaps, 41 GPS tags and three repeated files. The matched packet has 182 distinct frames. Rechecked SHA-256 and confirmed pending source sheets cannot be loaded for training. Remaining transfers are separate from this snapshot. Keep human decisions in the existing review folder. For rollback pause the private transfer, preserve existing decisions and revert the tooling commit. No model, database or account changed.

## Outstanding evidence

Mendeley acquisition remains at metadata level after HTTP 403 responses. See the [Zenodo archive review](vision.md#offline-archive-review) for the separate road candidate. No source image has been approved for training and no pretrained weight has been used. Verify licenses and source provenance, label quality, private information removal, group isolation, independent geography and capture conditions. The owner will run the notebooks later. Colab and Drive were never accessed. No inference service has been deployed. The Docker recipe is untested. The independent HTTP service and the browser runtime were exercised on Linux CI.

No content safety candidate has been approved. NSFWJS and NudeNet would require separate checks of weight provenance, applicable terms, class coverage, civic false positives, CPU limits and lawful evaluation material. The safety endpoint remains unavailable. Collect no sensitive evaluation media from citizens. Keep all three civic labels disabled and use manual categories only after safety clearance. No automatic learning or publication.

## Rollback and next owner decision

Stop the local API and leave the adapter disconnected. Use the previous trusted artifacts for isolated testing only. Close this unmerged draft or revert its eventual merge in a separate PR and restore the prior lockfile. No SQL migration or live service was changed.

Continue Phase 5 after an authorized dataset source and owner-run results are available. Review the held-out metrics and deployment constraints before enabling any model. Phase 6 requires a separate presentation of free alternatives, tests, rollback and explicit authorization.
