# Private reporting rehearsal

Use **fictional data on loopback only**. No hosted accounts, external tiles, API credentials or paid resources are needed. The district and photos are generated fixtures. All test staff activity stays in a disposable database.

## Try it

1. Follow the [local setup](authentication.md) on Node 24. Build with `npm run build`. On Linux with Bash, OpenSSL and Docker Engine run `npm run auth:local`. This starts both authentication and reporting. Stop with Ctrl+C. A plain `npm run start` gives a visual preview with the reporting API disabled.
2. Register a fictional account through [citizen signup](http://localhost:3000/citizen/signup), retrieve the code from [Mailpit](http://127.0.0.1:8025) and sign in. Choose **My reports** or open [the form](http://localhost:3000/report).
3. Choose **Blocked drains**, type a fictional description or record up to 60 seconds of test audio. The microphone is optional. A photo-first path opens Evidence immediately. Return to Issue for the remaining details.
4. Select a source for each upload. For a simulated firsthand photo choose **I took this at the site** and then **Blocked drains** under generated examples. Only those exact fixture bytes have safety decisions. A real camera or gallery selection cannot pass this rehearsal. Do not supply personal media.
5. Choose **Market square** or move the pin on the example map. Confirm explicitly. This single-tile map uses invented streets and four test landmarks. Outside coverage, use the coordinate inputs or return to the sample district. Prefer landmarks over sharing device coordinates.
6. Review and register. Optional staff review requires exactly one matching PostGIS division. An outside or ambiguous pin rolls back the entire attempted registration. Leave staff review unchecked to proceed privately. Save the tracking ID. An asynchronous simulated suggestion cannot change the selected category.
7. Reopen drafts and receipts in **My reports**. Switching between them preserves saved edits. A version mismatch requires reopening the draft. Drafts expire seven days after their last edit. Receipts in this disposable fixture expire after 90 days. Stopping the runner discards the whole rehearsal sooner.

## Failure exercises

- Add one supporting photo and try to continue. Add a firsthand sample, then remove it. Both attempts require cleared firsthand evidence.
- Choose a drain and pothole sample. Move one to a new draft. Check both locations again. Each report needs its own description or voice note and firsthand photo.
- Add an unrelated example. Explain why it helps or replace it. A category mismatch carries no penalty.
- Choose the safety block or outage example alongside a good sample. The blocked or unchecked attachment cannot be previewed and must be removed. The good sample survives. Unrecognized images leave an unapproved placeholder without retained bytes.
- One high-confidence simulated block per upload batch counts in a rolling seven-day window. The sequence is a warning, 15 minutes, one hour and then 24 hours with an escalation flag. Open **My reports** to request review. The rehearsal stores appeals. Admin adjudication UI comes later. Tests simulate reversal through privileged fixture setup.
- Run `FMC_PAUSE_EXAMPLES=yes npm run auth:local` to see a pending category check. Safety clearance is still required. The fixture database lives only until shutdown.

## Implementation and limits

The server verifies the citizen session. The reporting connection sets the profile for one transaction and uses a dedicated role with row policies. Client fields cannot specify an owner, object path, clearance or routing target. Versioned SQL publishes the complaint, evidence references, simulation, opt-in staff path and unique classification job atomically. Registered records are read-only through this API.

Uploads use a bounded multipart request. Accept one to three JPEG, PNG or WebP images up to 10 MiB each, 160 pixels minimum on each axis and 24 megapixels maximum. Sharp decodes, rotates, resizes and strips metadata. A small grayscale Laplacian sharpness estimate and exposure checks are advisory. Duplicate checks compare exact normalized digests only. Declarations cannot establish real provenance. The rehearsal performs no live content moderation, face redaction or ML training.

Voice notes use MediaRecorder and are converted to 16 kHz mono PCM WAV. Server checks enforce a canonical format and duration. There is no transcription or audio moderation. Use only synthetic sound. Previews require a fresh authenticated read and matching content digest. Random filenames in a temporary private directory are never public URLs. The rehearsal caps each owner at 40 records and 32 MiB, with 128 MiB across registered and draft references. Expired draft cleanup runs on owner access. The full fixture vault is removed at runner shutdown.

Before any public deployment, replace sample decisions with reviewed screening, add licensed regional data and validated boundaries, implement production privacy and deletion rules, enforce streaming admission limits, review access and abuse controls, and test external storage recovery and orphan reconciliation. The global transaction lock and local file store are for a small disposable environment. File operations cannot roll back atomically with PostgreSQL. Never deploy this runner or enable its fixture settings on a public host.
