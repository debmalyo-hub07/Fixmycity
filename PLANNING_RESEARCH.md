# FixMyCity research notes

These findings inform the [implementation plan](./IMPLEMENTATION_PLAN.md). The options below still need evaluation.

## SIH 25031

The [official SIH 2025 page](https://www.sih.gov.in/sih2025PS) returned an empty problem table during review. A [community archive of SIH 25031](https://github.com/Vigneshrdy/sih-ps-archive/blob/main/2025/SIH25031.md) and a [separate 2025 index](https://github.com/AL-PARITOSH/sih2025PS) identify Jharkhand’s civic reporting challenge under Clean & Green Technology. Treat the archive as secondary evidence.

The archived description includes a mobile-friendly report with photo, location and text or voice. It also describes a live map, priority rules, routing by area and category, staff filters and assignments, progress notifications, integration APIs and response-time analytics. The [first release scope](./IMPLEMENTATION_PLAN.md#sih-features-for-the-first-release) incorporates these alongside four separate roles, protected status history and photo classification.

## Citizen sign-in

[Google’s server verification guide](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) describes how to verify identity tokens and use the stable Google subject identifier. Google can establish ownership of a Gmail address. An address outside Google’s control can have an older verification result. Matching email text alone cannot establish who set an existing FixMyCity password.

[Auth0’s account linking guidance](https://auth0.com/docs/manage-users/user-accounts/user-account-linking) recommends authenticating both accounts before linking. The [OWASP recovery guide](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) recommends expiring single-use tokens and responses that protect account privacy. These references inform the design without choosing an authentication vendor.

[OWASP’s authentication guide](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) describes verification when changing a registered email. [OWASP’s MFA guide](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html) covers OTP expiration, resend and attempt limits as well as passkeys with user verification. [NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html) distinguishes email verification and recovery from out-of-band authentication. Use this as security guidance for the design. Staff approvals need a stronger check independent of email.

[Brevo’s free plan](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) describes a daily sending cap and delayed transactional delivery when the quota is exhausted. Budget verification and recovery email capacity separately from routine notifications. A delayed OTP must still expire on schedule.

## Session limits

[OWASP’s session management guide](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) distinguishes inactivity from total session duration. [NIST’s reauthentication guidance](https://pages.nist.gov/800-63-4/sp800-63b.html) varies limits by authentication assurance. The suggested FixMyCity durations are product choices to test against desk work, field visits and private device use. They do not imply certification.

## Administrator enrollment

[OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) recommends checking permissions on every request. Protect the underlying admin operations even if a visitor knows a portal URL. The proposed invitation key applies the [single-use, expiring token pattern](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) to enrollment. A separate approval decides whether to grant the role.

## Role changes

[OWASP’s transaction authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Transaction_Authorization_Cheat_Sheet.html) recommends showing the exact change, authorizing each operation separately and checking it on the server before execution. For FixMyCity, changing the target person, role or division invalidates the previous confirmation. Review [session handling after privilege changes](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) when implementing revocation.

## Demo staff privacy

The [W3C privacy principles on data minimization](https://www.w3.org/TR/privacy-principles/#data-minimization) recommend limiting personal data collection to what the activity requires. Use sample staff information for public demonstrations and keep permission to review real submissions separate. Email verification demonstrates inbox access. An authorized reviewer must verify the person’s appointment independently.

## Name and attribution

[FixMyCity](https://fixmycityapp.com/) and [FixMyCity India](https://apps.apple.com/in/app/fixmycity-india/id6833459087) already describe similar services in India. A capitalization change alone leaves search results and spoken names easy to confuse. A subtitle and clear author credit can distinguish the portfolio. The search establishes overlapping use only. Availability for a public launch remains unverified.

## New Barrackpore

The [West Bengal Urban Development and Municipal Affairs directory](https://udma.wb.gov.in/Main/urban_local_bodies) lists New Barrackpore Municipality in North 24 Parganas. The [municipal overview](https://nbmonline.org/about?subject=About+New+Barrackpore+Municipality) places the town near Kolkata and lists coordinates of 22.6924° N, 88.4493° E. Use these as a suggested initial map center only.

The municipality publishes a [GIS map](https://nbmonline.org/gis-map) as an image. The [municipal board directory](https://nbmonline.org/runing-board) references numbered wards. A current, reusable set of digital ward boundaries has yet to be verified. Use fictional staff data and keep official contact details out of the demo.

## Maps and search

- The [W3C Geolocation specification](https://www.w3.org/TR/geolocation/) requires permission for device location and describes accuracy as a radius in meters. The device can be far from the reported fault. Use this as an optional starting point and require confirmation of the actual incident site. Keep the final pin usable independently of address search.
- [OpenStreetMap’s tile policy](https://operations.osmfoundation.org/policies/tiles/) allows normal interactive use subject to its rules. Display attribution, send the required referrer, honor caching, avoid bulk downloads and prefetching, and configure a replacement provider. Availability is best effort.
- Address lookup is separate. [Public Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) sets an aggregate ceiling of one request per second for the entire app and prohibits client-side autocomplete. Avoid sending private data to the public endpoint. Pin placement does not require address search.
- [Google Maps India pricing](https://developers.google.com/maps/billing-and-pricing/pricing-india) lists free usage per service for qualifying accounts. Check eligibility and billing exposure before considering it for a strict zero-cost deployment.
- Test with location permission denied, an inaccurate GPS reading, a point outside the service area and unavailable tiles. Verify that the user can correct the location and that address text is never silently converted into an invented precise point.

## Municipal adoption

[MoHUA’s UPYOG adoption models](https://www.nudm.mohua.gov.in/choice-based-model/) describe using selected modules alongside existing municipal software. A city that keeps its complaint portal could evaluate the classifier alone. The national dashboard APIs described there are for reporting metrics. Any live complaint connection would require separate arrangements with the receiving agency.

The [NIUA Municipal Grievance Redressal standard](https://niua.in/intranet/sites/default/files/publications/MGR_NIUA_2024-1.pdf), sections 5.1.1 and 5.3.1, gives context for assigning responsibility by area and category. Keep a future external grievance number separate from the internal case identifier. A demo receipt must never imply official registration.

The Ministry of Panchayati Raj’s [Local Government Directory](https://panchayat.gov.in/lgd/) assigns unique codes to local government bodies. A proposed deployment can store those identifiers alongside local display names. Confirm ward boundaries and category responsibility separately with the adopting office. A directory code alone does not identify the crew responsible for a road.

Use [GIGW 3.0](https://guidelines.india.gov.in/introduction/) as a reference for accessibility, security, integration and ongoing management when assessing a government installation. Verify the receiving agency’s current requirements before rollout. The portfolio does not claim approval, certification or government affiliation.

[ONNX Runtime CPU builds](https://onnxruntime.ai/docs/get-started/with-python.html) provide one option for running an exported model on a department’s own hardware. Pair [model profiling](https://onnxruntime.ai/docs/performance/tune-performance/profiling-tools.html) with timing from upload to result. Check model, data and dependency redistribution rights before packaging. No performance result has been measured yet.

## Photo evidence

**Training resources.** [Google Colab’s FAQ](https://research.google.com/colaboratory/faq.html) describes variable free GPU access and runtime limits. For a first transfer learning experiment, checkpoint after each epoch and verify that a fresh session can restore the model, optimizer state and dataset split. Use authorized baseline images only. Keep ordinary local checks small enough for the available memory. Benchmark CPU inference on the actual deployment separately.

### Public dataset review

**Status.** The following candidates were checked against publisher records. Archives, individual rights, labels and duplicates still need review. Start without personal photographs. A file downloaded from a documented smartphone collection can still be a real field photograph. Record how it was captured separately from how it was obtained.

**Recommended order.** Inspect the mobile road collection first, then the traceable Pune field subset for garbage and additional potholes. Use only files that can be linked to a source and appropriate terms. If the mixed collection cannot be separated reliably, quarantine the unresolved portion. Broader road damage needs independently reviewed crack and deterioration examples. Keep unsupported classes on the manual path.

**Source checks.** For material under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), retain creator credits, source links, notices and license references, and indicate modifications when sharing. Check privacy and other third-party rights separately. Review training, public sample display, redistribution and model handover separately. Exclude [RDD2020 v1](https://data.mendeley.com/datasets/5ty2wb6gvg/1) from the general-purpose baseline because the publisher lists a noncommercial license. This project aims to support future deployment beyond the portfolio.

[Bhutad and Patil’s road surface dataset](https://data.mendeley.com/datasets/tj2m7zz4rg/1) lists CC BY 4.0 and describes 4,242 phone images and 13 videos collected in Nashik and Mumbai. Potholes, speed breakers and roadside barriers appear in the collection. Inspect labels and scene groupings. If usable, reserve a city for testing how well the model handles new locations.

[QR4Change v2](https://data.mendeley.com/datasets/zndzygc3p3/2) lists CC BY 4.0 and describes smartphone photos from Pune alongside material from other sources. Its authors report 1,004 pothole and 1,962 plain-road images, plus 712 garbage dump and 1,259 comparison images. These are two separate classification tasks. Inspect provenance and cross-source duplicates before using either collection. A label for one task says nothing about the other.

[Road Anomaly Detection System v2](https://data.mendeley.com/datasets/fbhdy3bxgv/2) lists CC BY 4.0 and 300 images each of potholes and good roads. Collection location is unclear. Check overlap with QR4Change before using it as an independent test.

The [RDD2022 dataset authors](https://github.com/sekilab/RoadDamageDetector#dataset) provide Indian road images. The [paper](https://arxiv.org/abs/2209.08538) describes vehicle-based collection and road damage classes. Verify reuse rights before training. Hold out phone photos by incident and location to test real submissions. Suitable local training data for streetlight and drainage faults remains unverified.

Benchmark a [MobileNetV3 Small](https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.mobilenet_v3_small.html) classifier using [transfer learning](https://docs.pytorch.org/tutorials/beginner/transfer_learning_tutorial.html). Compare CPU inference with and without [ONNX quantization](https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html). Report precision, recall, false rejections and human review rates per category. Set thresholds on validation data and reserve separate test cases.

Check every file for safety. Test one clear close-up plus two context shots, conflicting photos, unrelated images and model outages. Record which report decisions still need field inspection. Train updates offline with permitted, reviewed labels and a rollback path. Reinforcement learning remains a future research topic.

**Learning experiments.** Before the split, cluster embeddings from a fixed feature extractor to find possible duplicates. Review candidate groups and keep related views together. After the split, limit active learning to a training pool. Compare uncertainty sampling against random sampling with the same starting labels, model, annotation budget and validation groups. Record per-class gains and annotation time across repeated runs. Keep selection independent of the test set. See [Effective Evaluation of Deep Active Learning on Image Classification Tasks](https://arxiv.org/abs/2106.15324). Neither experiment requires private citizen data.

### Photo source checks

[MDN on file capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture) describes platform-dependent camera and file choices. [Browser camera streams](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) may come from physical or virtual sources. [Apple Photos](https://support.apple.com/guide/iphone/see-photo-and-video-information-iph0edb9c18f/ios) allows edits to location and time. Treat all three signals as contextual evidence. A visitor could photograph a screen, or upload their own older photo without metadata.

For known-source test fixtures record the true scene, capture date if known, source, transformations, visible categories and whether the image depicts the claimed location. Keep each original and all variants in the same split. Test a download of the reporter's own picture, two different citizens documenting the same drain and two similar drains on different streets. Track identical copies, visually related scenes and location confirmation as separate outcomes. A match in an approved reference collection shows similarity within that collection. A missed match says nothing about publication elsewhere.

Use private synthetic cases for service tests. Keep duplicate review of training data separate from any matching across private reports. Do not build an index of private citizen photos for this experiment. Permission to include a photo in a complaint does not authorize model training or redistribution.

### Training math and verification

**Phase 5 proposal.** In Google Colab Free, start with an approved pretrained MobileNetV3 Small and train a new output layer. Compare that run with unfreezing the last feature blocks at a lower learning rate. Record the input resolution, transformations, batch size, optimizer, learning rate, stopping rule, package versions, seeds and split manifest. Save the current and best checkpoints, including optimizer, scheduler and random generator states, outside the temporary runtime. Restart in a clean session and verify the same saved weights produce matching evaluation scores within a declared tolerance before continuing.

**Multiple labels.** A photo may show both a pothole and rubbish. For image $i$ and category $c$, convert the raw model output $z_{ic}$ to a score $p_{ic}=1/(1+e^{-z_{ic}})$. Use $y_{ic}=1$ for confirmed presence and $y_{ic}=0$ for confirmed absence. Set $m_{ic}=1$ only when that category was annotated. Replace unknown targets with a finite placeholder and use $m_{ic}=0$ to exclude them. An image labeled only for potholes gives no evidence about rubbish.

**Baseline objective.** Average binary cross-entropy over known image and category pairs.

$$
L = -\frac{\sum_{i,c}m_{ic}\left[y_{ic}\log p_{ic}+(1-y_{ic})\log(1-p_{ic})\right]}{\sum_{i,c}m_{ic}}
$$

Use [PyTorch BCEWithLogitsLoss](https://docs.pytorch.org/docs/stable/generated/torch.nn.BCEWithLogitsLoss.html) with raw logits and no reduction, apply the mask and divide by the known-label count. Skip an all-unknown batch. The formula explains the objective. Use the library's numerically stable implementation. A zero logit must yield a score of 0.5 and loss of $\ln 2$ for either known label. Changing a masked logit must leave the loss unchanged and its gradient zero. Test extreme logits for finite loss. Compare class weighting only after the unweighted run, using training data to derive weights.

**Evaluation.** Deduplicate before splitting. Group by incident, sequence and near-duplicate scene. Train on one set, select settings and thresholds on validation groups and keep final test groups untouched until the candidate is fixed. Fit any [calibration](https://scikit-learn.org/stable/modules/calibration.html) on separate held-out groups or out-of-fold predictions. Check reliability per class before presenting scores as probabilities. Include licensed phone photos, poor lighting, unrelated scenes and mixed issues. Add a separate local evaluation cohort only when eligible examples exist. Keep it out of active learning and retraining. Evaluate only reviewed labels and report annotation coverage.

**Worked metric check.** For each category let TP mean correct positive suggestions, FP mean incorrect positive suggestions and FN mean missed positives. Compute [precision, recall and F1](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.precision_recall_fscore_support.html) as follows.

$$
P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN},\qquad F_1=\frac{2TP}{2TP+FP+FN}
$$

With 8 correct suggestions, 2 incorrect suggestions and 4 missed positives, expect 80% precision, 66.67% recall and 72.73% F1. This is a synthetic arithmetic test. Mark undefined ratios explicitly and show sample counts. Compare thresholds using precision-recall curves and agreed error costs. Report false rejections, manual review rates and mistakes by category. If evidence is insufficient, leave that category available for manual reporting. Recheck decisions and latency after ONNX export and any quantization.

## Photo contributions and withdrawal

The [W3C privacy principles](https://www.w3.org/TR/privacy-principles/) recommend an accessible way to review and withdraw consent. Permission from the uploader does not cover everyone visible in a street scene. Screen the image itself as well as embedded metadata.

Deleting a training image removes a source file. Its influence on an already trained model is a separate question. [Google Research on machine unlearning](https://research.google/blog/new-framework-for-auditing-machine-unlearning/) discusses why verifying removal is difficult. Track which model used which data and avoid promising that independently distributed copies can be recalled.

## Image moderation

The [OWASP file upload guide](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) recommends multiple checks, protected storage, access controls and limits. A correctly formatted image may still contain explicit content. Evaluate content separately from file validity and issue relevance.

For the zero-cost demo, benchmark a locally hosted screening model. [NSFWJS](https://github.com/infinitered/nsfwjs) documents server-side use and local model hosting. Verify model rights, supported categories, CPU memory and performance on civic images before choosing it. [Cloud Vision SafeSearch](https://docs.cloud.google.com/vision/docs/detecting-safe-search) is a managed alternative to compare for cost and privacy. No provider has been selected.

[Microsoft’s content safety guidance](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/content-safety/transparency-note) discusses false positives and false negatives. Measure both. A flagged upload can be withheld while account penalties remain subject to an independent, documented decision. Provide a way to report unsafe images that screening missed.

**Indian deployment review.** Separate the seven-day cooldown counter from evidence retention. [MeitY’s consolidated IT Rules, Rule 3(1)(g) and (h)](https://www.meity.gov.in/static/uploads/2026/03/824844a3b380467666137d39149ac47e.pdf#page=10) include 180-day preservation requirements in specified circumstances for intermediaries. Whether the deployment qualifies and which pre-registration blocks, removals or account records fall within those provisions need legal review. Avoid applying that period to every photo. Confirm current rules, exceptions and lawful holds before switching on deletion jobs or real uploads.

**Urgent reporting.** [Section 19 of the POCSO Act](https://www.cbfcindia.gov.in/assets/pdf/POCSO.pdf#page=8) sets reporting duties for anticipated or known offences against children under the Act and identifies the Special Juvenile Police Unit or local police. Establish a trained contact and an escalation procedure independent of ordinary moderation. A generic model label cannot determine the facts. Never wait for a fourth incident or an appeal before addressing a reporting obligation. Test routing with synthetic event records and no sensitive media.

## Retention and access

The time a citizen can view an attachment is a product choice. Required preservation and deletion periods depend on the operator, processing purpose, applicable law and launch date. The [Digital Personal Data Protection Rules, 2025, Rules 1 and 8](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=24) specify phased commencement. [Rule 8(3)](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=27) describes a minimum one-year period for specified data and purposes once applicable. Review the effective text, commencement, scope, exceptions and [other preservation duties](#image-moderation) before scheduling deletion. A dashboard access window cannot settle those obligations.

For each data type, identify the purpose, responsible operator, permitted readers, retention trigger, expiry, preservation exceptions and deletion evidence. Include derived files, cached copies and backups. Size storage using observed media sizes and retention periods. If the free storage budget cannot support the required period, restrict intake or change hosting before accepting real data.

## Database comparison

**Recommendation.** Evaluate PostgreSQL with PostGIS as the main database. The strongest reason is the number of rules that span people, roles, jurisdictions, assignments, approvals and independent timelines. Both databases support transactions and geographic data. No benchmark has established a universal performance winner.

| Test case | PostgreSQL with PostGIS | MongoDB |
| --- | --- | --- |
| Move an open case from Drainage to Sanitation | Use a [transaction](https://www.postgresql.org/docs/current/tutorial-transactions.html) to change responsibility, end old assignments, append an event and queue a notification. Use [foreign keys](https://www.postgresql.org/docs/current/ddl-constraints.html) for valid references. | A single case document is convenient for details usually read and changed together. [Multi-document transactions](https://www.mongodb.com/docs/manual/core/transactions/) cover separately stored assignments, audit records and notifications. |
| Keep one active supervisor per task while preserving previous ones | A [partial unique index](https://www.postgresql.org/docs/current/indexes-partial.html) can cover only assignments without an end time. | Model the active supervisor on the task or enforce uniqueness on a separate assignment collection. Plan how to keep related records consistent. |
| Determine which service area contains a pin | [ST_Covers](https://postgis.net/docs/ST_Covers.html) includes the boundary. Test points exactly on a shared edge, which may match both polygons. | [2dsphere indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/geospatial/2dsphere/) and [geographic intersection queries](https://www.mongodb.com/docs/manual/reference/operator/query/geointersects/) support geographic lookups. Test boundary behavior explicitly. |
| Store evolving classification results | Keep model version and reviewed category in typed columns. Use [JSONB](https://www.postgresql.org/docs/current/datatype-json.html) for optional per-model details. | Nested documents naturally fit variable predictions and related metadata. |

**Integrity test.** Attempt two concurrent assignments and inject a failure midway through a transfer. Require at most one current supervisor, no half-completed transfer and no notification for rolled-back changes. Submit a dispute just before automatic closure. Test [row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) under the actual application role if used. Table owners can bypass these policies. Keep separate application authorization checks and restrict updates and deletes on historical records. The database choice alone cannot guarantee immutability.

## Supabase and Cloudflare for FixMyCity

**Selected first trial.** Evaluate Supabase Free for PostgreSQL and PostGIS, Cloudflare R2 in local simulation and Turnstile Free on abuse-prone forms. Keep the Next.js application and API on Vercel and Render as a separate Python inference candidate, subject to zero-cost eligibility. Recheck published allowances in the target account before connecting any service. [Phase 1](docs/phase-01.md) tested synthetic intake and disposable PostGIS. Hosted accounts and model benchmarks remain pending.

### Supabase as a managed data service

| Capability | Why it fits | What to verify |
| --- | --- | --- |
| Database | [PostGIS](https://supabase.com/docs/guides/database/extensions/postgis) supports point and boundary queries. [Mumbai](https://supabase.com/docs/guides/platform/regions) is a listed region. Use the [transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) for Vercel requests. | Confirm availability, latency and driver compatibility. Test overlapping service areas and transaction rollback. Store business tables in a private schema. Restrict grants and [Data API exposure](https://supabase.com/docs/guides/api/securing-your-api), including functions. Test that direct requests cannot skip application approvals. |
| Queues and scheduling | [Queues](https://supabase.com/docs/guides/queues) uses pgmq. [Cron](https://supabase.com/docs/guides/cron) uses pg_cron. Evaluate both for notification delivery, overdue work and cleanup. | Save the pending work with the case transaction. Test a worker lease expiring, duplicate delivery, recovery after downtime and idle quota use. An authenticated consumer still has to run jobs. Keep inference outside the database. |
| Dashboard updates | Free includes [200 peak connections](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-peak-connections) and [2 million messages](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages) per month. | Begin with API refreshes. Trial private Realtime channels only if authorization works with the chosen session system. Broadcast an update signal, then fetch authorized data. Test a transfer while connected, multiple tabs, fan-out and revoked sessions. |
| Continuity | [Free plan](https://supabase.com/pricing) lists a 500 MB database, 1 GB of files, 5 GB of egress and a separate 5 GB of cached egress. Free projects may pause after a week of inactivity. | Exercise recovery after a pause before promising availability. Plan encrypted off-site exports and a restore drill. [Database backups](https://supabase.com/docs/guides/platform/backups) exclude the actual storage objects. Recover eligible evidence separately and reapply deletions and access restrictions. |

**Authentication needs its own decision.** [Supabase Auth](https://supabase.com/docs/guides/auth/auth-identity-linking) automatically links matching email identities. FixMyCity requires proof of the existing password before linking Google. Enforcing a prompt only in the UI would leave other provider routes unchecked. Test that a canceled link changes nothing and that another sign-in route cannot grant access before confirmation. Keep the provider open until this is proven. Use maintained authentication and WebAuthn libraries. Keep role activation, session revocation and action-specific approvals in the application.

Built-in [session duration controls](https://supabase.com/docs/guides/auth/sessions) require Pro or above. [Passkey support](https://supabase.com/docs/guides/auth/passkeys) is documented as experimental. Public OTP delivery with Supabase Auth requires [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), where a verified Brevo sender could fit. Test these requirements separately from database selection.

### Evidence storage and zero cost

At an illustrative three 2 MB photos per report, two reports per day for 90 days consume **1,080 MB** in originals alone. The example assumes all these photos coexist. Actual storage depends on open-case duration, closure dates, drafts, thumbnails, voice notes, inspection photos, holds and deletion lag. A 90-day post-closure window starts at closure. It cannot cap storage for unresolved cases. Estimate the peak stored bytes and monthly outbound bytes separately. Include ML reads, staff views and restore copies.

- **Supabase Storage** keeps the first deployment simple. Use [private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals). Its [signed upload URL](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl) lasts two hours. A [signed URL](https://supabase.com/docs/guides/storage/security/access-control) remains usable until expiry even after a policy change. Verify this fits the upload policy or choose an alternative upload mechanism.
- **Cloudflare R2 Standard** includes [10 GB-month of storage, one million Class A and ten million Class B operations monthly](https://developers.cloudflare.com/r2/pricing/). Direct R2 egress is free. [Activation requires a subscription](https://developers.cloudflare.com/r2/get-started/) and usage above allowances can incur charges. [Budget alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/) only notify. The documented [spending limits](https://developers.cloudflare.com/billing/manage/spend-management/) do not establish a guaranteed zero invoice for R2. Exclude hosted R2 under the current constraint. An [Asia-Pacific location hint](https://developers.cloudflare.com/r2/reference/data-location/) does not guarantee storage in India.
- **Local R2 testing** uses the [official simulation](https://developers.cloudflare.com/r2/local-development/) without creating a hosted bucket. Disable remote bindings, use local test credentials and restrict the development storage endpoint to loopback. Verify no storage request reaches Cloudflare. Use fixtures to model quota failures. This validates integration locally. It cannot establish hosted latency, billing, residency or production permissions.
- **Zero-cost hosting fallback.** [Supabase cost controls](https://supabase.com/docs/guides/platform/cost-control) specify that Free projects incur no usage charges. Service restrictions can follow quota exhaustion. Confirm the organization is on Free, measure total capacity, and get the owner's choice before using a private bucket. If retained evidence will exceed the allowance, limit new intake and keep the sample walkthrough available. Exclude any other provider below that cannot meet the same zero-cost requirement.
- **Both options** need per-account and global upload limits. Reserve capacity before granting a write, use a unique private quarantine path and recheck ownership, expiry, size and exact bytes on finalization. Test a late upload, an overwrite attempt, a changed file after screening, an abandoned draft and a duplicate callback. Never grant write access to cleared objects. Bind screening to an immutable copy or verified version. Use an authorization check per read where revocation must take immediate effect. Keep [presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) out of logs. If capacity runs low, stop new grants, explain the delay and preserve existing evidence.

### Cloudflare at the application boundary

Use [Turnstile](https://developers.cloudflare.com/turnstile/) on registration, repeated OTP requests and suspicious upload attempts. Its [free plan](https://developers.cloudflare.com/turnstile/plans/) works without moving DNS or proxying Vercel. Perform [server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), check the hostname and action, and handle expired or repeated challenges accessibly. Retain rate limits, human appeals, safety screening and 2FA. Test a failed challenge without losing the draft. [Vercel recommends direct traffic](https://vercel.com/docs/security/reverse-proxy) because another proxy can obscure client IPs and add latency.

[Cloudflare Workers Free](https://developers.cloudflare.com/workers/platform/limits/) allows 100,000 requests per day with 10 ms of CPU per HTTP request. Lightweight routing is plausible. Adding a second API runtime creates another permission boundary to maintain. [D1](https://developers.cloudflare.com/d1/) uses SQLite semantics and cannot host the chosen PostGIS extension. [Supabase Edge Functions](https://supabase.com/docs/guides/functions/limits) also have CPU and duration limits. Keep the portable Python model service independent. Neither storage choice removes its cold start.

**Fallback.** Compare [Neon](https://neon.com/pricing) with [PostGIS](https://neon.com/docs/extensions/postgis) if Supabase pause recovery, quotas or regional availability fail the trial. Compare time to first successful report after inactivity, restore steps, network transfer and total maintenance for the same workload. Keep migrations and object references portable.

## Backend deployment options

[Next.js Route Handlers](https://nextjs.org/docs/app/guides/backend-for-frontend) can expose a web API. Keep HTTP details in handlers and move permissions, routing, workflow decisions and database transactions into testable TypeScript modules. Server-rendered pages can call those modules directly after authentication. Public clients use a versioned API. Keep ML behind its own service contract.

For a later [NestJS](https://github.com/nestjs/nest) deployment, reuse business rules and tests behind new controllers. Moving authentication, networking, jobs, deployment and observability will still require work. Revisit the split if measured workloads require independent scaling, persistent connections, or a municipality needs its own API lifecycle. A mobile app can call the initial API without that split.

### Vercel backend constraints

**Availability.** Hosting the site and API on Vercel gives the browser one origin. A broken deployment, provider outage or shared quota can affect both. [Hobby usage limits](https://vercel.com/docs/plans/hobby) include CPU, memory and request budgets. Review [Hobby terms](https://vercel.com/legal/terms) before launch and before any institutional deployment. Check [optional model training preferences](https://vercel.com/changelog/updates-to-terms-of-service-march-2026) before deploying. Keep credentials and personal case data out of source, build logs and diagnostics.

**Uploads and execution time.** [Function limits](https://vercel.com/docs/functions/limitations) give Hobby functions with Fluid compute a maximum duration of 300 seconds. Request bodies default to 4.5 MB. A larger beta request allowance is unnecessary with direct private uploads. Make short calls to issue upload permissions, confirm object references and retrieve job status. Reserve longer processing for bounded background jobs.

**Database.** [Vercel region guidance](https://vercel.com/docs/functions/configuring-functions/region) recommends running network-heavy functions near their data source. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling) can reuse PostgreSQL connections across callers. Benchmark the pooled endpoint after inactivity and during bursts. Keep the aggregate number of connections bounded and measure time waiting for a connection.

**Live updates.** [Vercel WebSockets](https://vercel.com/docs/functions/websockets) are supported with Fluid compute on all plans. Connections close at the function duration limit. A reconnect can reach a different instance. Store event history outside the function and test a shared event channel, automatic reconnect, resubscription and refresh after missed events. Measure usage against a simpler fallback that refreshes only visible dashboards.

**Deferred jobs.** [Vercel Queues](https://vercel.com/docs/queues) is a beta option with automatic retries. Its [pricing](https://vercel.com/docs/queues/pricing) counts operations, so one job can consume several units. Compare with QStash using actual delivery attempts and delays. Keep PostgreSQL as the durable work record even if publishing fails. Queue choice remains open.

## Award references and motion studies

**Direction for FixMyCity.** Give the camera a clear destination. Start with a view of everyday life. Use a real feature of the street to guide the eye to a single location. Leave the reporting action and the navigation still. These are design references for original work. The award entries establish the recognition and the case studies explain the techniques.

| Study | What to examine | What to try in Phase 13 |
| --- | --- | --- |
| [Igloo Inc.](https://www.igloo.inc/) · [Webby winner for visual design, 2026](https://winners.webbyawards.com/2026/websites-and-mobile-sites/features-design/best-visual-design-aesthetic/361001/igloo-inc) | The [independent design review](https://rickcreates.com/design/r/2024-07-23-igloo-inc) describes the camera descending through a continuous environment. | Keep a zebra crossing in view as the camera rises. Match its angle, width and screen position in the film and 3D scene. The viewer should still be able to point to the drain before its marker appears. |
| [Lusion v3](https://www.cssdesignawards.com/woty/lusion-v3/44311/) · CSS Design Awards Website of the Year 2023 | [Lusion's studio account](https://tympanus.net/codrops/2026/04/13/lusion-where-digital-craft-meets-ambitious-experimentation/) shows how art direction and early technical experiments work together. | Test one short shot before commissioning a whole sequence. Use one direction of light. Give the foreground, buildings and horizon different apparent speeds. Check wheel movement, shadows, reflections and the loop seam at quarter speed. |
| [The Black Elevation Map](https://www.oneclub.org/awards/theoneshow/-award/48584/the-black-elevation-map/) · One Show UX/UI case | A quick preview image gives way to a detailed interactive map. Zoom level determines how much information appears. | Match the first still to the first moving frame. Reveal the route and local detail as the camera settles. Keep labels in the page so they stay legible. Test with the 3D download blocked. |
| [Google Maps Live View](https://winners.webbyawards.com/2020/apps-mobile-and-voice/apps-mobile-features/best-user-interface/121927/google-maps-live-view) · Webby winner for best user interface, 2020 | [Google's description of landmarks](https://blog.google/products-and-platforms/products/maps/new-sense-direction-live-view/) explains how a familiar object helps people orient themselves. | In the sample, show the same shop corner and crossing in the overview and close-up. Ask a first-time viewer to locate the issue again after the move. No device camera or GPS permission is needed. |
| [Ciel Rose production notes](https://tympanus.net/codrops/2025/04/07/case-study-ciel-rose/) · technical reference | The designers cover video readiness, transitions and device-specific behavior. | Keep the last good frame visible while the destination prepares. If playback fails, leave the still in place and open the requested screen immediately. |

### First impression and camera tests

**Selected sequence.** Combine the two ideas in one short test. Use identical type, actions and timing for a filmed version and a real-time render. Compare both on phones and desktops. Review the first frame, each transition and the final resting frame side by side.

1. **Skyline to street.** Open wide over the river. Follow a vehicle from the bridge onto a connected road and descend toward a crossing just after rain. If a cut is needed, pass behind a foreground structure and match direction, light and camera speed across the cut. Keep motion independent of the pointer. Never translate a bridge separately from the riverbank.
2. **Street to map.** Follow the curb to a drain. Hold the reflection beside the crossing just long enough to see the fault. Rise into the map with the same street marking in view. Match the image across the handoff and decelerate once. Keep the pin on the curb while labels settle. Accept input throughout.
3. **Direct tasks, both versions.** Report and Track must accept input from the first frame. Give immediate visual feedback. Never require the camera tour, a video download or a scroll sequence. Keep ordinary scrolling, focus and the browser Back action available.

**Bridge inspection.** At a fixed camera pose, sweep the pointer left and right, leave the page and return. Compare the tower tops and approach piers with the shore. Sample several seconds without input too. Confirm that structural points stay put while water and traffic move. Check both ends of the visible deck and trace a vehicle across the bank. Review all narrow crops for cut-off towers. During a deliberate camera move, verify that the road, banks and piers share the same perspective.

**River and motion review.** Use the same site, weather and light for all shots. Treat the preview as a visual approximation. For Phase 13 compare rights-cleared footage with an original render using the following checks.

| Element | Inspect at normal speed and a quarter speed |
| --- | --- |
| Towers and piers | Trace a line from the cables to the deck, bearing, pier and foundation. Check that the feet enter the water, that the nearest pier has visible depth and that the waterline stays attached during a camera move. Check a mobile crop for abrupt edges. |
| Surface current | Follow a highlight upstream and downstream. The current splits near the upstream face, passes on both sides and rejoins in a fading wake. Avoid uniform scrolling, repeated bands, jumps at the loop seam or water passing through solid supports. |
| Reflections | Keep the sun path below the sun and the broken dark reflections under the piers. Nearby ripples show more detail. Check that lights move with their sources and reflections stop at the shore. |
| Life around the bridge | Follow one vehicle behind a tower leg and onto the approach road. Check the direction of headlamps, tail lights and lanes. Vary bird wingbeats with short glides. Match the wind across moving foliage, flags and ripples if present. |
| Playback cost | Compare the same shot with and without moving water. Check dropped frames, warm-up time, responsiveness and energy use on real devices. Reduce water detail first if the full scene cannot stay smooth within the free budget. |

The storyboard uses two moving wave patterns to distort a reflected image. The current and wake are drawn effects. This preview does not establish hydraulic accuracy, structural safety or the playback cost of final 4K assets.

**Review method.** Record first and repeat visits at 320, 375 and 1024 CSS pixels, then test on a real lower-powered phone. Review at normal speed and frame by frame. Check title and action contrast over the brightest frame, the skyline crop, missing frames, abrupt shifts in camera speed and visible changes in focus. Try rapid selections, reverse navigation during the move, resize, hidden tabs, reduced motion, data saving and failed media. Verify that the latest action wins and that the selected issue stays in view. Keep a static route ready.

**Performance evidence.** Save the device, browser, refresh rate, viewport, transferred bytes, input latency, 95th percentile and longest frame intervals for each run. Flag gaps over 50 ms for investigation. Compare them with the display interval, about 16.7 ms at 60 Hz. Check the actual video for dropped frames as well as the page animation. Repeat with the film, map and transition isolated to find the cause. Pick a lighter version if the movement still catches. A 4K source alone says nothing about frame pacing.

**Storyboard finding.** At 375 CSS pixels, the first version jumped from 547 to 820 pixels high at the instant of selection. In a follow-up Edge run the revised view started at 548 pixels, held that height on click, then grew to 812. The logo stayed at the same coordinates through the move at 375 and 1024 pixels. This fixed the initial layout jump. The headless run still recorded a 150 ms frame gap at 375 and a 333 ms gap at 1024. These are individual test observations. Recheck on physical hardware before accepting the motion or choosing a delivery format.

## Cinematic landing page

**Recommendation for Phase 13.** Start with a short, silent shot of a working city. Let the visitor move directly to the neighborhood, where the camera can respond to the issue they select. A recorded clip has a fixed viewpoint. The interactive scene can change perspective. Use similar lighting, direction of movement and landmarks to connect the two. Keep live headings and actions above the image.

**Art direction.** Use the same time of day and weather for the riverside commute, the wet street and the start of the 3D map. Review stills and small motion samples at phone and desktop crops before rendering a large master. Favor ordinary places, coherent traffic, natural light and one continuous shot. Avoid generic futuristic overlays, fabricated city statistics, recognizable faces, readable plates and official branding. Clear rights separately for public display. No citizen evidence or ML training photos go into the opening.

### Media and camera tools to compare

| Job | Candidate and relevant documentation | Decision test |
| --- | --- | --- |
| Capture or source footage | First choice is original footage with permission. [Pexels Video](https://www.pexels.com/license/) and [Mixkit](https://mixkit.co/license/) are possible sources. | Save the exact clip, creator, source and license record. Check the individual clip's terms, recognizable places, people and logos. Avoid implying a depicted location is receiving service. |
| Create an original cinematic shot | [Blender EEVEE](https://docs.blender.org/manual/en/latest/render/eevee/index.html) for lighting, camera movement and offline rendering. [Motion Canvas](https://motioncanvas.io/docs/rendering/) for precise animated illustrations if needed. | Compare a short, low-resolution test with real footage. Measure render time and memory before planning a 4K export on available hardware. |
| Create web versions | [FFmpeg](https://ffmpeg.org/ffmpeg.html) for trimming, scaling, removing audio and encoding. | Compare visual quality and measured bytes. Check the loop seam, reflections, gradients and smooth movement on phones. |
| Deliver a short loop | [Native video in Next.js](https://nextjs.org/docs/app/guides/videos) with a responsive still image, muted inline playback and a chosen source. [hls.js](https://github.com/video-dev/hls.js/) supports adaptive streaming if a longer sequence justifies it. | Prefer a single small file for the first trial. Add streaming only if it improves measured startup or buffering enough to justify more files and code. Never fetch every quality on one visit. |
| Move from overview to detail | Compare [camera-controls](https://github.com/yomotsu/camera-controls) for smooth Three.js camera targets and [Theatre.js](https://www.theatrejs.com/docs/latest/getting-started/with-react-three-fiber) for authored shots. [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) can coordinate chapter changes. | Choose one camera controller. Check library compatibility and current licenses. A new choice interrupts an unfinished move and starts from the current pose. Keep all category targets reachable. |

### Delivery and cost checks

- Treat 3840 × 2160 as a proposed master resolution. Start with a responsive poster and readable actions. Compare short 720p and 1080p encodes first. Offer 2160p only if the source, visible size, network, device, hosting terms and remaining budget justify it. Avoid upscaling a low-resolution clip. Keep the full master offline.
- [web.dev's video loading guide](https://web.dev/articles/lazy-loading-video) covers posters and loading priority. [Media Capabilities](https://developer.mozilla.org/en-US/docs/Web/API/MediaCapabilities/decodingInfo) can estimate decode support, smoothness and efficiency. Test actual dropped frames and startup on target devices. Unknown capability defaults to the smaller option. If autoplay fails, leave the still and all actions intact.
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) currently includes 100 GB of Fast Data Transfer. Recheck [usage rules](https://vercel.com/docs/limits/fair-use-guidelines), account eligibility, other deployment traffic and actual delivery before enabling the clip. At 8 seconds and 4 megabits per second, video alone is roughly 4 MB per complete download. At 16 megabits per second it is 16 MB. Five thousand uncached downloads would consume about 20 GB or 80 GB respectively, before other assets. These illustrate bandwidth, not required bitrates or measured file sizes. Measure repeat requests and range requests as well.
- Keep the sample motion independent of ML, private storage and authentication. Respect data-saving preferences when available. Use a still when capacity or eligibility is uncertain. Stop hidden or offscreen work. Avoid fetching the clip again on dashboard routes. Keep the free deployment usable without video.
- The [W3C guidance on moving content](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) calls for a mechanism to pause, stop or hide applicable nonessential motion that starts automatically and lasts longer than five seconds alongside other content. Keep the hero free of transport buttons. For an ongoing loop, provide an easy keyboard-accessible site preference to hide background motion, honor the device setting immediately and test persistence. If that mechanism is unavailable, show one short introduction of at most five seconds and settle on a still.

## Frontend references

These are candidates for evaluation. Select only the components needed, check individual licenses, inspect source and dependencies, and verify accessible behavior before adoption. Keep private citizen information out of third-party component demos.

| Surface | Reference and proposed use | Evaluation check |
| --- | --- | --- |
| Site navigation and activity history | Browse [21st.dev](https://21st.dev/community/components) for menu and timeline patterns. Compare [Aceternity UI’s Timeline](https://ui.aceternity.com/components/timeline) for the public walkthrough. | A citizen can distinguish simulated progress from staff decisions without relying on motion or color. |
| Homepage | Compare [Magic UI’s animated grid](https://magicui.design/docs/components/animated-grid-pattern) with [React Bits](https://github.com/DavidHDev/react-bits) for a restrained response to pointer movement. | The report button and location search work before effects load, with touch, keyboard and a static fallback. |
| 3D explanation | Use [React Three Fiber](https://r3f.docs.pmnd.rs/advanced/scaling-performance) for an original street scene. Consider [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) for chapter transitions. | Use one animation loop while visible. Keep decorative motion independent of chapter navigation, suspend it offscreen and render static alternatives for reduced motion. |
| Sign-in, uploads and approvals | [shadcn/ui](https://ui.shadcn.com/docs) with [Radix primitives](https://www.radix-ui.com/primitives/docs/overview/accessibility) for labels, dialogs, inline errors and focus handling. | Complete a form and a protected decision by keyboard. Ensure screen readers announce errors, progress and outcomes. |
| Staff queues and analytics | [TanStack Table through shadcn/ui](https://ui.shadcn.com/docs/components/data-table) and [chart examples](https://ui.shadcn.com/docs/components/chart) for filtering, overdue work and confirmed versus unconfirmed closure. | Preserve filters after updates. Supply a readable table for each chart. Show a compact list on small screens. |
| Issue location | Compare the location-first entry on [FixMyStreet](https://www.fixmystreet.com/) with a movable pin in [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/). | Test location permission denied, manual location entry and missing map tiles. Public examples remain fictional. |
| Reduced motion | [Motion’s reduced-motion hook](https://motion.dev/docs/react-use-reduced-motion) and [W3C interaction guidance](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) inform a static alternative. | Disable pointer tracking, camera movement and decorative animation when requested. Preserve all actions and copy. |

## Free hosting

**Vercel.** [Function limits](https://vercel.com/docs/functions/limitations) list 2 GB RAM and one virtual CPU for Hobby, with a default request limit of 4.5 MB. Three 2 MB photos exceed that before audio. Authorize [direct uploads](https://vercel.com/docs/vercel-blob/client-upload) and check [private delivery](https://vercel.com/docs/vercel-blob/private-storage) controls. The [Python runtime](https://vercel.com/docs/functions/runtimes/python) documents a standard 500 MB uncompressed bundle. Measure runtime dependencies and both safety and classification models before choosing.

**Railway.** The [free plan](https://docs.railway.com/pricing/free-plan) lists 0.5 GB RAM per service, one virtual CPU and $5 in monthly resource usage. Services sleep after 5–10 minutes without outgoing traffic. Inbound pings alone do not reliably address this. When the monthly allowance runs out, services stop until the next cycle. Test the continuing free tier separately from the initial trial.

**Oracle Cloud.** The [Always Free compute reference](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) lists an aggregate allowance equivalent to 2 OCPUs and 12 GB of RAM on Arm A1. A single eligible 2 OCPU, 12 GB VM running for 744 hours uses 1,488 OCPU-hours and 8,928 GB-hours. That fits the documented monthly 1,500 and 9,000 limits if no other A1 instance uses the allowance. Check disk, networking and other charges separately. Confirm the Always Free label in the home region. Avoid paid upgrades and temporary trial resources.

**Availability and operations.** The running VM can keep both models in memory between requests. Home-region capacity can be unavailable. Oracle can reclaim idle instances under its seven-day utilization policy. The [signup FAQ](https://www.oracle.com/cloud/free/faq/) describes card verification and possible temporary authorization holds. Keep source releases, private model artifacts and durable complaint data recoverable outside the VM. Test Arm packages, service restarts, updates, monitoring and redeployment with sample data. Budget maintenance time even if the hosting charge is zero.

**Other hosts.** [Google Cloud Run](https://docs.cloud.google.com/run/docs/configuring/min-instances) bills for idle minimum instances. The [Compute Engine free VM](https://docs.cloud.google.com/free/docs/free-cloud-features) is limited to selected US regions. [Hugging Face Spaces](https://huggingface.co/docs/hub/spaces-overview) lists paid-plan requirements for creating new Docker Spaces even when CPU Basic has no hourly charge. Check account eligibility again when deploying.

**Optimizations worth measuring.** [Vercel Fluid compute](https://vercel.com/docs/fluid-compute) can reuse instances. Do not assume that a Python model remains loaded indefinitely. Compare a compact ONNX package with the original classifier using the same held-out images. [ONNX Runtime quantization](https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html) needs accuracy and speed checks on the actual hardware. A public baseline could optionally provide an early category suggestion in the browser using [ONNX Runtime Web caching](https://onnxruntime.ai/docs/tutorials/web/deploy.html). First downloads and low-end devices still incur cost and delay. Keep the enhanced model private. Never trust a browser safety verdict.

**Background delivery.** Compare authenticated job delivery with a scheduled sweep of outstanding PostgreSQL jobs. [QStash Free](https://upstash.com/pricing/qstash) lists 1,000 messages per day and counts retries. A job ID is sufficient. Avoid sending images, signed download URLs or personal information. Cap retries in the app and preserve pending work when delivery is unavailable. Check platform eligibility, signing and duplicate handling before adopting a provider.

**Database wake-up.** [Neon Free](https://neon.com/docs/introduction/scale-to-zero) suspends compute after five minutes of inactivity. Measure the first real request to load a citizen’s draft before the upload begins. Even a persistent classifier cannot remove all sources of delay.

**Database and media.** Neon lists [PostGIS support](https://neon.com/docs/extensions/extension-explorer) and [5 GB of free object storage](https://neon.com/docs/storage/overview). Its listed object storage regions include Singapore. Confirm region and data handling before accepting real media. A database provider need not also store media.

**Seven-day review.** [Vercel Hobby scheduling](https://vercel.com/docs/cron-jobs/usage-and-pricing) allows daily jobs with limited timing precision. Calculate the deadline from the approval record. Apply it consistently on reads and writes and use a scheduled sweep for untouched cases. Daily scheduling alone may delay notifications. Test both the deadline and delayed delivery.

The portfolio plan uses Vercel for the website and application API and one Render service for ML. Check [Neon](https://neon.com/pricing) and [Supabase](https://supabase.com/pricing) for storage, idle behavior, geography and recovery. Recheck terms and quotas at deployment.

Try private uploads with short-lived permissions. Validate and re-encode images on the server before inference. Test one and three photos, interrupted transfers, duplicate submissions and a sleeping service. Measure peak memory, cold-start time, typical and 95th percentile latency, and how many reports fit each free quota. Check whether the résumé link remains useful after inactivity.

### Render capacity and scheduling

[Render's cold-start guide](https://render.com/articles/do-render-apps-sleep-or-have-cold-starts) confirms a free web service sleeps after 15 minutes without inbound traffic. An incoming request wakes it in roughly a minute. The model may take additional time to load. Steady HTTP requests can prevent idle sleep, but [Render's free service rules](https://render.com/docs/free) allow restarts and limit free hours across the workspace. Render advises against production use of free instances. Reassess hosting before municipal operations.

| Running web services in one workspace | Estimated hours in a 31-day month | Effect on the 750-hour allowance |
| --- | --- | --- |
| One running continuously | 744 | 6 hours left |
| Two running continuously | 1,488 | 738 hours over budget |
| One running 14 hours per day | 434 before extra traffic and idle time | About 316 hours left before those extras |

The allowance counts running time. A ping every ten minutes around the clock keeps the service running between checks. When the allowance runs out, Render suspends all free web services in that workspace until the next month. Bandwidth and build minutes have independent limits. Check existing workspace usage, payment settings and spend controls before testing. Avoid paid overages.

**Compute and storage.** [Render's compute plans](https://render.com/docs/compute-plans) list 0.1 CPU and 512 MB for a free web service. Measure resident and peak memory with both models loaded before accepting this design. Files created at runtime are ephemeral. Put model artifacts in the deployment image, keep private evidence in durable storage and use external PostgreSQL with PostGIS. Render Free Postgres expires after 30 days. Free web services lack inbound private networking, so authenticate service calls over HTTPS and expose no private details on health endpoints. Use the email provider's HTTPS API if sending mail from Render because common outbound SMTP ports are blocked.

**Scheduling options.** [Render Cron Jobs](https://render.com/docs/cronjobs) have a $1 minimum monthly charge per job. [Vercel Hobby cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) permits daily schedules only. [cron-job.org](https://cron-job.org/en/) supports a free ten-minute schedule. Its [FAQ](https://cron-job.org/en/faq/) describes a 30-second timeout and possible scheduling delays. A sleeping instance may exceed that timeout. Check the next readiness result before diagnosing a sustained outage. Keep the endpoint free of database activity to avoid waking Neon for monitoring.

**Test design.** Compare genuine report activity alone, scheduled checks in a selected daily window and continuous monitoring of one service if allowance permits. Measure the first request after sleep and after deploy, the first usable safety result, actual receipt time and the incremental usage cost. Use synthetic evidence. Keep monitoring separate from workflow operations. Failure of the scheduler must never skip safety checks or cause an approval, report submission or closure.
