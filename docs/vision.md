# Run FixMyCity vision experiments

The notebooks start in synthetic mode. No cloud account is needed for the repository checks. The owner chose to open Google Colab later. This guide does not grant permission to submit photos, train on contributions or publish weights.

## Quick start for the owner

In [Colab Free](https://colab.research.google.com/), use File → Upload notebook and choose the files from [ml/notebooks](../ml/notebooks) in order. Use free compute only. No API key, client secret, hosted endpoint or payment method is required. If the free quota ends, stop and resume later. [Colab FAQ](https://research.google.com/colaboratory/faq.html)

1. [Source review](../ml/notebooks/01_source_review.ipynb) checks manifest hashes, group isolation, coverage and source metadata. Metadata refresh is optional and off by default.
2. [Training](../ml/notebooks/02_train.ipynb) saves an epoch, then resumes. Repeat with each architecture in ARCH. Compare frozen features with tuning the final blocks at a lower rate. Do not overwrite an earlier experiment with different settings.
3. [Comparison](../ml/notebooks/03_compare.ipynb) evaluates candidates on validation data and runs duplicate and equal-budget labeling experiments. Do not select a model with the test data.
4. [Export](../ml/notebooks/04_export.ipynb) checks CPU parity and INT8 differences. For real data, name the reviewed candidate explicitly and keep final evaluation locked until model selection is complete.

Each notebook fetches the same pinned public code revision in Colab. Local execution uses the current checkout. Run all cells in order. With FIXTURE true the generated 64×64 color patterns test software only. Start with this setting. Outputs are stored under private/phase5/synthetic. No pretrained weights are downloaded by the synthetic experiment.

**Persistence matters.** Opening a different Colab notebook can create a new runtime. Either set USE_FREE_DRIVE to true in all four notebooks yourself after checking free space and reviewing the code, or transfer the private workspace manually between runtimes. Drive is off by default. When enabled, the path is MyDrive/FixMyCity/phase5. Never share that folder. Local files in an unmounted Colab runtime can disappear. Never use personal data or real complaints. Never share notebooks with outputs or mounted credentials.

## Data audit before any real run

The publisher pages below list CC BY 4.0. The following counts are from public file metadata, not decoded images. The checksums are publisher-provided. They have not been verified against downloaded archives. File downloads returned HTTP 403 in this workspace. Do not bypass publisher controls. Where supported, use the publisher's normal download interface for authorized files. Skip sources without appropriate access, provenance or training terms.

| Publisher source | Metadata findings | Decision |
| --- | --- | --- |
| [Road surface v1](https://data.mendeley.com/datasets/tj2m7zz4rg/1) | One ZIP, 5,447,475,954 bytes. Publisher describes 4,242 smartphone photos and 13 videos in Nashik and Mumbai. | Review photos, city and sequence IDs first. Never split video frames at random. |
| [Asphalt cracks v2](https://data.mendeley.com/datasets/xnzhj3x8v4/2) | 200 crack and 200 non-crack entries plus an archive. 399 distinct checksums among loose files. | Start with loose images after review. Exclude the redundant archive and repeated images. |
| [Road anomaly v2](https://data.mendeley.com/datasets/fbhdy3bxgv/2) | One ZIP, 801,543,787 bytes. Publisher describes 600 images. | Candidate independent evaluation after overlap and provenance checks. |
| [QR4Change v2](https://data.mendeley.com/datasets/zndzygc3p3/2) | 4,938 entries, 4,694 distinct checksums. 103 hashes shared across task folders. The garbage-positive folder has 713 entries versus 712 images described. | Quarantine. Mixed source types are not resolved by the directory names. Never assume a file is a Pune field photo from its label. |

The difference of 244 entries in QR4Change does not establish that all repeated entries are mislabeled. The same photo may legitimately have a label in each task. Inspect file types and reconcile reviewed labels into a single row. Never count a repeated photo as independent evidence. Record attribution, source link, license notices and modifications. Check rights separately for training, sample display and model distribution. Review pretrained weight terms independently from framework licenses. [Attribution terms](https://creativecommons.org/licenses/by/4.0/)

## International source audit

Source records checked 2027-01-02. Use the free public metadata first. No API key, payment, hosted compute or owner account is required. These findings describe publisher annotations. They do not measure model performance.

| Source | What was verified | Scope and limits |
| --- | --- | --- |
| [RDD2022 v1](https://doi.org/10.6084/m9.figshare.21431547.v1) | The listing has 47,420 distinct image entries, with matching XML names for all 38,385 training entries. India contributes 7,706 train and 1,959 test. Other sources are Japan, Czechia, Norway, USA and China, including drone imagery. | The [DOI metadata](https://api.datacite.org/dois/10.6084/m9.figshare.21431547.v1) lists CC BY 4.0. The [file API](https://api.figshare.com/v2/articles/21431547) leaves the licence blank. Reconcile terms and attribution before admitting photos. File names alone cannot establish pothole counts. |
| [BR-RoadDefects-GoPro](https://zenodo.org/records/24990106) | CC BY 4.0 in both the record and LICENSE. All 15,905 COCO frames matched the metadata. Recording IDs were disjoint across partitions. | Mato Grosso, Brazil. Keep repaired patches separate from open potholes. Highway footage cannot establish phone performance in West Bengal. |
| [pLitterStreet](https://zenodo.org/records/8288500) | CC BY 4.0 on the record. All 13,064 ten-class image names and per-class instance counts reconciled across partitions and the combined file. | [Study locations](https://arxiv.org/abs/2401.14719) include Sri Lanka, Thailand and Vietnam. Use pile annotations for review. Bins, bags and scattered litter alone do not establish accumulation. Never sum the four-class and ten-class schemes. |

Each entry below gives positive frames / annotated objects. One frame may contain several objects and one incident may appear in several frames.

| Annotation | Train | Validation | Test | All |
| --- | ---: | ---: | ---: | ---: |
| Brazil pothole | 376 / 496 | 42 / 64 | 292 / 411 | 710 / 971 |
| pLitterStreet pile | 573 / 926 | 120 / 209 | 85 / 160 | 778 / 1,295 |

In pLitterStreet, 149 training filename stems also occur in validation or test after dropping a trailing underscore, frame number and .jpg. Flag those possible sequence overlaps before relying on these splits. Preserve the publisher partitions, resolve recording IDs and exclude suspect training groups from independent evaluation. Use only reviewed training groups for calibration. Do not tune on test data. Do not treat the absence of a box as a confirmed negative.

### Reproduce the counts

Place the following original files in the ignored private/phase5/large directory. The owner's local copies already exist. No image ZIPs are needed.

- RDD2022 File_List_CRDDC_RDD2022.txt as RDD2022-list.txt
- Brazilian annotations.zip and metadata.csv as 24990106-annotations.zip and 24990106-metadata.csv
- pLitterStreet annotations.zip as 8288500-annotations.zip

Run `python -m ml.source_audit` locally. The audit checks sizes and publisher MD5 transfer checksums, reads named annotation members without extracting archives, and prints counts. Reject incomplete or changed inputs. The tool neither downloads data nor approves rows.

The private large-review directory contains three small training samples per annotated source. Selection favored smaller files from separate recordings or filename groups, so these samples cannot estimate accuracy. Supported ZIP range reads matched all 376 and 573 positive training names to archive entries. In this first probe only six examples were decoded and checked against member CRCs, with SHA-256 recorded locally. Whole image archives remain unverified. One sample has a GPS tag. Keep all six offline, pending source, rights, privacy, scene and label review.

[Dhaka Street Cleanliness](https://data.mendeley.com/datasets/23j6fftdyz/1) is a regional lead only. Its inventory returned HTTP 403 and cleanliness grades require relabeling. Exclude [Bangladesh dumping](https://data.mendeley.com/datasets/rkh7nz2rcp/1) under the CC BY 4.0 policy because of its noncommercial restriction. Its stated class counts also sum to 814 against 804 reported originals. [PavSurface](https://zenodo.org/records/20581123) timed out during transfer. Exclude the partial file.

## Independent photo review

Keep source archives, manifests, galleries, votes and attribution files local under private/phase5. Use generated records for CI. All source and comparison labels are suggestions. Neither a matched count nor reviewer agreement authorizes training, distribution or a public claim.

### India

Both the [concept DOI](https://api.datacite.org/dois/10.6084/m9.figshare.21431547) and [version DOI](https://api.datacite.org/dois/10.6084/m9.figshare.21431547.v1) explicitly identify CC BY 4.0. The Figshare version API returns a null field. Keep both rights records with the original attribution. The [authors](https://doi.org/10.1002/gdj3.260) describe different capture methods across countries. Limit this review to Indian vehicle-mounted smartphone data. No permission for other subsets is inferred.

The local India.zip was read as the stored 526,709,145-byte member of Figshare file 38030910. Its ZIP CRC matched f186f6f8. The offline importer pins the SHA-256 of this locally verified member. The complete parent archive was not downloaded. Use the original nested ZIP bytes without recompression.

All 7,706 training image names paired with XML. D40 appeared in 1,530 frames across 3,187 boxes. The private gallery also includes 48 hash-selected controls with no annotated objects. There were 266 difference-hash pairs within four bits, zero repeated file hashes and zero GPS tags in these 1,578 selected frames. Check adjacent scenes and visible identities manually. Unknown groups stay unassigned. The importer never opens the 1,959 test images.

### Brazil and pLitterStreet

The transfer plan targets 376 Brazilian pothole frames, 573 pile frames, 32 road controls and 64 waste controls. All 48 initial waste controls shared a filename prefix with a held-out partition. A supplemental 16 came from 16 other groups with no detected overlap. Controls include patches, roads with no target annotations, bins, scattered litter and scenes with no boxes. All require human interpretation. Some nominally different Brazilian frames share identical bytes. Deduplicate before splitting.

Input files under private/phase5/large include the version metadata JSON named by record ID, the files in the source audit above, india/India.zip and batch/plan.json with optional extra.json. Each local plan entry maps a record, numeric key, uid (record-key), archive member, hint, size and CRC to batch/uid.jpg. Only publisher training members are selected. Range reads require exact byte intervals and per-member checksums. Complete Zenodo image archives have not been verified. The offline tool checks the manifest against the pinned COCO annotations, rechecks sizes and CRCs, then records SHA-256. Keep journal files and partial downloads outside any training tree.

### Operator steps

Use a fresh numeric snapshot ID for each inventory. A partial snapshot covers only fully downloaded images. Do not combine successive snapshots or the earlier six-file probe because the same source rows recur. Preserve decisions by matching both source ID and digest, never row order across snapshots.

```sh
python -m ml.training_review india 1
python -m ml.training_review zenodo 2
python -m ml.blind_review 1 2
```

The owner's copies already exist. Under private/phase5/quarantine, start in blind-1-2/review-1.html. Two independent reviewers should work locally in first.csv and second.csv without inspecting source hints. Enter 1 for visible, 0 for confidently absent and blank for uncertain for each of the three labels and visible_personal_data. Do not infer a label from another task. The packet contains original files and may include private details. Never share it externally.

The sampler matches positive hints to an equal number of comparison hints within each source. It skips known held-out prefix warnings, repeated hashes and repeated known groups. Unresolved groups require inspection. The packet is intentionally balanced, so it cannot measure prevalence or serve as a benchmark.

After both reviews, run `python -m ml.blind_review 1 2 --compare`. Inspect flags.csv for unknowns, disagreements and privacy concerns. Archive earlier flags before another comparison. A separate rights, scene, metadata and anonymization review is still required. Keep originals immutable. Use sanitized, rehashed derivatives only after clearance. Never use these raw sheets as notebook inputs.

## Offline archive review

The separate [Major South African highway binary crack dataset](https://zenodo.org/records/7795975) by Hermann Tapamo, Anna Bosman, James Maina and Emile Horak is listed as CC BY 4.0. Preserve credit, [license](https://creativecommons.org/licenses/by/4.0/) and modification history. It can inform crack research. It establishes neither pothole labels nor performance on citizen phone photos in West Bengal. The [RoadDefects-ISeg record](https://zenodo.org/records/17194814) also mentions research and academic use only. Exclude it pending clarification of transferable rights.

For an independent copy, use the publisher's data.zip for record 7795975. Place it at `private/phase5/quarantine/7795975.zip`. The verified copy has SHA-256 `e965756fc7ee78fb3d8b83899240b942e670474da3aae3f04b14856b025b267e`. Run the following once from the project root in the Python environment. Skip these steps on the owner's original workspace, where review materials exist.

```sh
python -m ml.audit_archive 7795975
python -m ml.review_index
```

The private 7795975-review directory contains the original inventory (review.csv), a deduplicated working.csv, a summary and 234 local HTML pages starting at review-1.html. Keep them offline. The sheet uses original row numbers for comparisons. Edit a separate copy of working.csv. The importer rejects repeated archive runs to preserve human decisions. Publisher partitions and classes are recorded separately from approved labels. Keep the test set sealed for evaluation. Never tune against its contents.

The local audit decoded 14,000 JPEG entries at 200 × 200. Seven repeated byte sequences were removed from the working sheet. One repeated image spanned train and test and two spanned train and validation. Keeping the held-out occurrences left 11,193 training candidates, 1,400 validation and 1,400 test. The difference-hash index flagged 29,228 cross-partition pairs within four bits. These are similarity candidates, not confirmed duplicates. Inspect candidate groups before splitting, especially low-texture tiles. Without reliable scene identifiers, hold out the source or mark the grouping evidence insufficient. Do not treat independent crops as independent incidents.

No row is approved. Confirm rights, privacy, scene groups and visible labels before moving only eligible files and their edited rows into public-reviewed. Use the exact file paths relative to the new sheet. Reserve calibration groups from training only. Do not automatically infer an undamaged road or absence of other issues from a negative crack label. Check the notebook's current code revision before an owner-run training session.

### Training crop suitability

Using working.csv on 2027-01-02, we rechecked each training SHA-256 and 64-bit difference hash. Compare each train hash against only the validation and test hashes at Hamming distance up to four. Of 11,193 train crops, 984 matched at least once (27,134 train-to-holdout pairs). The earlier 29,228 count includes other partition combinations. No held-out image needed decoding in this pass.

The local train-triage.csv contains original row numbers and per-image measurements. On oriented RGB converted to Pillow L, median within-image population standard deviation was 7.63 on a 0-255 scale. No tile was constant. Of the 27,134 pairs, 26,609 involved train tiles with standard deviation below 10. Low contrast may explain some matches. This descriptive threshold cannot decide duplication. No train crop provided an EXIF camera model. Keep the source separate for possible crack research until scene grouping is defensible. Omit it from phone-photo evaluation.

## Individual photo review

The first private Commons batch contains 22 distinct original JPEGs from 17 distinct credit strings. Eight came from pothole searches and fourteen from waste searches. These are retrieval hints only. Six originals have an EXIF GPS tag. Keep originals offline, including their metadata. No within-batch pair triggered the four-bit check. Review scene overlap manually even when that check is clear.

To reproduce intake on a fresh private workspace, save a numeric page ID's original as `private/phase5/commons/<id>.jpg` and the corresponding Commons API page object as `item-<id>.json`. Request one imageinfo revision with url, extmetadata, sha1, size, mime and timestamp. Run `python -m ml.commons` once. It checks declared own work, CC BY 4.0 fields, byte count, publisher checksum, JPEG decoding and oriented dimensions. A failed batch leaves no completed directory. The local metadata itself must come from a trusted retrieval. The tool cannot establish ownership.

Open `private/phase5/quarantine/commons-review/review-1.html` offline. Keep review.csv unchanged. The owner's working.csv adds original row, metadata flag and retrieval hint. For a new batch copy review.csv to working.csv before editing. Verify the source page, revision, attribution and any conflicting terms for each item. Reject unclear rights. Inspect visible personal information and metadata even on unflagged files. Create separate sanitized derivatives only after approval, preserving private linkage, credits, licence and modification history. Recompute digests for derivatives. Review labels independently, group by incident and capture sequence, then check similarity across all sources before splitting. Never upload the quarantine to Colab.

### Compare private batches

The second intake checked 25 source checksums and page declarations. One apparent JPEG decoded as a two-frame MPO and was excluded. Keep multi-frame files out of the input directory. The other 24 yielded 18 pothole and six waste search results. Both batches together contain 46 pending candidates (26 pothole and 20 waste search results). These counts describe searches, not verified labels or independent incidents.

On a fresh workspace with the first batch and separate second inputs in private/phase5/commons-b, run once from the repository root. The owner's copy already has these outputs.

```sh
python -c "from pathlib import Path; from ml.commons import build; d=Path('private/phase5'); build(d/'commons-b', d/'quarantine/commons-b-review')"
python -m ml.compare_batches commons-review commons-b-review
```

Open batch-comparison.csv in private/phase5/quarantine. Each reference gives the folder and original review.csv row number. The command rechecks SHA-256 before comparing oriented images. It refuses changed files, repeated batches and existing output. Archive the prior report privately before adding a batch. Keep working.csv edits separate.

- No repeated SHA-256 or difference hashes within four bits appeared across 46 images. Different views of the same incident may still match by eye.
- Of 31 normalized credit strings, ten repeat across 25 files. Compare those photos together first. Numeric credit groups depend on input order and do not establish creator identity or scene boundaries.
- Sixteen originals carry an EXIF GPS tag. The report stores only its presence. Check all files for other metadata and visible private details manually. Keep labels and splits blank until review.

## Review sheet

Keep FIXTURE false only for a deliberate, reviewed real run. Under public-reviewed create images/ with cleared source files. No archives, scripts, symlinks or unreviewed third-party media. The first run of notebook 01 creates review.csv. Pause before the audit cell. Keep the original copy. Use a text editor or spreadsheet with automatic formula execution disabled. The file paths are relative to the sheet. Preserve the bytes and SHA-256. Do not place data in Git.

- Keep review pending until rights and privacy are checked. The public loader requires kind public, an original HTTPS source, creator, license CC BY 4.0, privacy and rights both cleared, and review approved. These are human declarations. Code cannot independently establish ownership. Exclude unresolved QR4Change origins, private contributions and withdrawn material.
- Record capture context such as phone-day, phone-rain, vehicle or unknown separately from how a file was downloaded. Keep each incident, video sequence and all transformations in a single group. Assign split as train, validation, calibration or test. Aim for 70/10/5/15 by group, with flexibility for rare labels. A separate calibration portion prevents threshold selection on the final test. Never move groups to improve scores.
- Use 1 for visible evidence, 0 for a verified absence and blank for unknown. A pothole does not imply additional surface deterioration. A crack can support Damaged roads. Garbage accumulation requires visible waste accumulation. A binary negative for one task says nothing about the others. Review source errors, corrupt files, unrelated scenes and geographic coverage.
- Exact duplicates are rejected. Inspect similar pairs before splitting. Regroup related scenes. Only mark similarity distinct on both rows when review proves the scenes are independent. The hash check can miss crops or find false matches.

## Training and evaluation

Review the model weight terms before changing WEIGHTS_REVIEWED. Start at 224 pixels, batch 16, up to 30 epochs with patience 5. Compare 320 only when resources permit. Record software versions, input size, groups, seeds and every experiment. Training uses AdamW, cosine decay, head rate 0.001 and optional late blocks at 0.0001. FP32 is the reproducible starting point. The masked loss averages over known pairs. Compare positive weights from training examples only. Restart from last.pt. Export from best.pt. Never load untrusted checkpoints. A changed manifest or runtime version requires a separate run or a compatible environment.

Compare per-class precision, recall, F1, average precision, Brier scores, review rate, counts and missing annotations. Candidate targets are 0.90 precision, 0.85 recall and 0.90 macro F1. These are review targets, never automatic approval. Report uncertainty and held-out source coverage. A withheld suggestion is a request for review. The model cannot reject a report, establish authenticity, detect all safety issues or prove a streetlight is broken. The initial model covers only three possible labels. No label has release approval. Lack of representative phone data or geographic coverage blocks local accuracy claims.

The duplicate comparison uses difference hashes and DBSCAN on embeddings. Pair counts measure agreement with scene groups. The uncertainty experiment uses fixed color histograms and logistic regression on training groups only, with an equal random baseline. It is a proxy for review prioritization. Neither experiment merges complaints or changes user permissions. Reinforcement learning and private retraining are excluded.

## Local verification and service

On Linux with Python 3.12 use the CPU environment below. Keep node dependencies installed via npm ci --ignore-scripts. The CI Chrome tests use only ephemeral artifacts. No live API tokens are needed.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install torch==2.8.0 torchvision==0.23.0 --index-url https://download.pytorch.org/whl/cpu
python -m pip install -r ml/requirements.txt
python -m unittest ml.test_api ml.test_archive ml.test_commons ml.test_source_audit ml.test_training_review -v
python -m ml.verify_notebooks
python -m ml.check start private/smoke
python -m ml.check resume private/smoke
node ml/shadow.mjs
node ml/browser.mjs
```

Use a fresh private run directory to repeat the restart test. A clean environment is important. The two Python invocations simulate a restart. The browser test compares all three logits on a zero input with the PyTorch reference. The adapter test starts a temporary authenticated loopback API and submits only generated, cleared examples. Blocked and pending samples never reach the service.

The optional Docker build uses the project root and ml/Dockerfile. Keep the build context filter in ml/Dockerfile.dockerignore. The standalone service needs ml/runtime.txt only. For local manual testing set FMC_MODEL_DIR to a trusted directory containing baseline.onnx and bundle.json and FMC_ML_TOKEN to a locally generated random secret of at least 32 characters. Never post either in chat or Git. Use python -m uvicorn ml.service:create_app --factory --host 127.0.0.1 --port 8123 --no-access-log. No manual configuration is needed for the automated checks.

GET /health exposes liveness only. Other endpoints require a Bearer token. GET /ready, /v1/models and /v1/categories report status. POST /v1/quality and /v1/classify accept one multipart image field. /v1/classify-batch accepts up to three image fields. /v1/screen always returns 503 until a separate safety release is approved. Never route a raw upload into category inference before safety clearance. File digests check consistency, not the trustworthiness of an artifact. Trust only owner-reviewed bundles. Do not bind the service publicly.

The Phase 4 job path is still a simulation. No approved bundle exists to replace it. The adapter is exercised separately. Browser delivery of private weights is prohibited. No hosting, model distribution, storage subscriptions or paid quotas were configured.
