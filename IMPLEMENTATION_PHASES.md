# FixMyCity implementation phases

This sequence supports the [implementation plan](./IMPLEMENTATION_PLAN.md). [Phase 1 local checks passed](docs/phase-01.md). See [Phase 2 verification](docs/phase-02.md). Hosting remains provisional. Phases 3–15 await owner approval. The [numbered acceptance checks](./IMPLEMENTATION_PLAN.md#first-release-acceptance-checks) describe observable behavior. Use fictional records until the safeguards for citizen submissions have passed.

## Owner review at every phase

Before starting each phase, present a short recommendation based on the previous results. Explain the expected outcome, affected areas, viable free alternatives, tradeoffs, tests and fallback. Identify which decisions are already settled. Ask the owner which path to take and wait for the answer before implementing that phase. One answer can cover a clearly described set of related choices. If independent decisions remain, ask about them before the dependent work. A previous phase passing its tests does not authorize the next one.

Record the selected path, reasons and remaining limitations in the handoff. Reopen the relevant decision if evidence changes it. Apply this process to frontend and UX, backend and security, model development, database and storage, deployment and documentation. When creating AGENTS.md in Phase 1, include this process and the zero-cost constraint.

| Phase | Starting point for the recommendation |
| --- | --- |
| 1 | Repository safety, local provider simulation, resource limits and the order of feasibility tests |
| 2 | Schema, PostGIS boundaries, transaction rules, isolation and migration approach |
| 3 | Portal UX, authentication library, linking, session revocation and recovery |
| 4 | Review category layout for the full list, the [photo source rules](./IMPLEMENTATION_PLAN.md#photo-source-and-incident-verification), camera and file controls, location, voice, safety checks and private storage. |
| 5 | Review the [learning methods](./IMPLEMENTATION_PLAN.md#learning-methods-and-scope) and experiment design for supervised classification, unsupervised duplicate review and active learning. Confirm Google Colab Free, dataset rights, model, loss, calibration, per-category release criteria and CPU export. |
| 6 | Two timeline views, routing, staff consent and ambiguous boundaries |
| 7 | Worker and OIC interfaces, field evidence, approvals, handovers and corrections |
| 8 | Closure UX, conflict handling, timer recovery, retention and deletion |
| 9 | Map provider, dashboard layouts, live changes and reconnect behavior |
| 10 | Priority rules, delay attribution and explanations for users |
| 11 | In-app updates, email sender, job delivery and failure handling |
| 12 | Analytics definitions, privacy, query cost and visualization |
| 13 | Compare a filmed opening with a real-time render. Use the [award references and camera tests](./PLANNING_RESEARCH.md#award-references-and-motion-studies) to review the skyline-to-street descent and street-to-map transition at full and quarter speed. Show the owner the rights, phone and desktop crops, frame timings, free transfer budget and [video tool shortlist](./PLANNING_RESEARCH.md#media-and-camera-tools-to-compare) before producing the final shot. |
| 14 | Hosting eligibility, billing controls, privacy readiness, capacity, release and rollback |
| 15 | Setup guide, security reporting, credits, licensing, repository presentation and résumé evidence |

## How to advance a phase

1. Read the current plan, prior test results, unresolved decisions and repository instructions. Check for changes made by the owner. Document the next outcome and what would disprove the proposed approach.
2. Expand only the current phase into tasks with dependencies, expected files, fixtures, verification commands, privacy impact, failure behavior and rollback steps. Ask the owner about choices that affect access, cost, policy or product behavior. Request configuration only when the current phase needs it. Use a local environment file or the host’s private settings for values.
3. Work in a focused branch. Preserve the owner’s changes. Use small commits and a pull request with the phase scope, checks, screenshots or measurements where relevant, migrations, risks and rollback instructions. Review the staged files before sharing. Do not commit the résumé, credentials, real evidence, private models or local test accounts.
4. Exercise the intended path, a denied action, a failure and a retry. Record what actually ran, the commit, environment, results and unresolved limitations. Mark untested behavior explicitly. If a required check fails, fix it or reconsider the decision that depends on it before advancing.
5. Refresh the plan, setup instructions, decision record and handoff. Record which evidence supports the next phase. Separate a verified phase from authorization to release to the public.

## Phase 1 · Repository and deployment feasibility

**Question to resolve.** Can the proposed free deployment screen three photos safely while the web API stays responsive? Test this before committing to a model or building all the dashboards.

| Task | Work to plan for execution | Evidence for review |
| --- | --- | --- |
| 1.1 Repository | Check the owner’s repository, default branch, local history and access before connecting the workspace. Protect private files. Establish branch, review and CI conventions. | A clean checkout can follow the initial setup guide. The tracked file list contains only intended project files. |
| 1.2 Agent instructions | Prepare root agent instructions with the reading order, role and privacy rules, project commands and completion checklist. Establish a decision record and dated phase handoffs. | A new contributor can identify the current phase, latest results, pending questions and next safe task without chat history. |
| 1.3 Test fixtures | Use fictional declarations and benign fixtures without needing personal photos. Cover one and three attachments, a forwarded-only draft, a simulated blocked image, an unavailable safety service, a slow classifier and duplicate delivery. | Distinguish simulated results from inference on licensed examples. Ensure fixtures cannot create real reports or training consent. |
| 1.4 Smallest working flow | Exercise a test draft, scoped upload, screening status and pending category job. Test first with simulated results. Benchmark representative licensed model artifacts separately before treating hosting as viable. | A safety outage leaves a draft. A category outage yields one receipt for an eligible draft with a cleared firsthand photo. Supporting images alone leave a draft. Refresh and retry cannot duplicate it. |
| 1.5 Resource test | Measure CPU time, peak memory, model loading, upload duration and first and last receipt times. Compare warm and cold requests. Start locally with limits, then verify actual hosted behavior when configuration is available. | Show what fits within the [Render constraints](./PLANNING_RESEARCH.md#render-capacity-and-scheduling). Report separately what was measured locally and remotely. An estimate cannot establish actual free-host performance. |
| 1.6 Managed services | Evaluate Supabase Free PostgreSQL/PostGIS, locally simulated R2 and Turnstile test challenges. Reject remote R2 configuration and use fictional cases. Check a boundary pin, denied read, expired grant, paused service and retry. | Verify local storage traffic stays local. Separately estimate retained bytes and transfer. Test exhausted quotas with fixtures. List unverified hosted behavior and the [free storage alternative](./PLANNING_RESEARCH.md#supabase-and-cloudflare-for-fixmycity). |
| 1.7 Decision | Keep, revise or replace the proposed hosts based on measurements. Record availability, safety, privacy, maintenance and cost assumptions. | If a model or service fails to fit, record the failure and the smallest follow-up test. Never silently disable screening or enable billing. |

**Exit.** Confirm repository safety, repeatable fixtures and an evidenced hosting direction or a documented need to retest. If a representative model is unavailable, mark hosting provisional. Continue independent local work with clearly labeled test doubles. Block real uploads until the final models pass.

## Phase 2 · Data and permissions

The owner approved SQL migrations and Drizzle. Read the [architecture](docs/database.md) and [verification record](docs/phase-02.md).

| Task | Result to verify |
| --- | --- |
| 2.1–2.2 Architecture and migrations | Review the relationships, apply the numbered scripts twice and roll back an initial setup. |
| 2.3–2.4 Profiles and locations | Isolate identities, active appointments and departments. Test boundary pins and ambiguous routing in PostGIS. |
| 2.5–2.6 Reports and history | Check opt-in, independent timelines, assignment expiry, a competing update and an atomic transfer. |
| 2.7–2.8 Evidence, jobs and permissions | Enforce screening, firsthand eligibility and separate consent. Deny raw media references and duplicate jobs. |
| 2.9–2.10 Rehearsal | Test with synthetic records, restore to a separate database and rerun permission checks. |

## Later phases

Treat each row as a proposed outcome. Review dependencies again when the preceding phase finishes.

| Phase | Working outcome | Evidence before advancing |
| --- | --- | --- |
| 2 · Data and permissions | PostgreSQL and PostGIS store identities, scoped appointments, service areas, cases, immutable events, consent, media references and queued jobs. | Restore a synthetic backup, rehearse migration rollback, verify cross-role isolation and race two conflicting changes. |
| 3 · Accounts and portals | Citizen email and Google onboarding, recovery, staff invitations, owner enrollment, role changes, session limits and enforcement. | Test both linking orders, OTP replay, suspended sessions, wrong-portal access, owner recovery and self-review denial. |
| 4 · Citizen reporting | Build responsive forms, confirmed pin, private uploads, safety checks, appeals, cooldowns, independent drafts, text and voice. Implement the [privacy safeguards](./IMPLEMENTATION_PLAN.md#privacy-and-operational-readiness) and default real intake to off. | Use fictional reports for checks 1, 2 and 17 with a simulated classifier and sample map. Deny direct intake when disabled, protect unsafe media including thumbnails, preserve valid evidence on retry and test restricted access and expiry. |
| 5 · Classifier and independent service | Train the approved baseline in Google Colab Free. Integrate category suggestions, splitting, relevance challenges and outage handling. | Reproduce the [math checks](./PLANNING_RESEARCH.md#training-math-and-verification), resume from a fresh runtime and compare CPU export with the original. Record data provenance, held-out results by class, model version and service-only tests. Run check 1 and the intake, retry and outage portions of 19–20 with approved artifacts. Simulate staff decisions until the review workflow exists. |
| 6 · Private timelines | Deliver a guided simulation and a separate opt-in staff workflow. Implement automatic routing and boundary review. | Run checks 3–10 and 18 for access, routing, independent histories and transfer consent. Use fixtures for later work stages and queued notices. Exercise staff opt-in for 19–20 and record remaining integration tests. |
| 7 · Field operations | Deliver worker inspection and repair reports, OIC authorization, temporary handovers, correction requests and administrative review. | Checks 11–12. Verify append-only actions, simultaneous approvals and loss of access during a handover. |
| 8 · Closure and history | Handle confirmation, disputes, reopening, linked recurrences, automatic withdrawal on citizen deletion, 7-day draft expiry, separate 90-day evidence windows and account-lifetime summaries. | Run checks 13–16 and 21–23 with a controlled clock. Repeat 5–7 and 19–20 through closure using real role permissions and fictional cases. Test stale approvals, holds, shared files and restored backups. Inspect queued events until delivery is integrated. |
| 9 · Live maps and filters | Authorized dashboards show current assignments, maps and filters. Public maps contain sample cases only. | Repeat checks 2, 9, 10, 18 and 21 on the live map. Reconnect during a transfer and verify map, list, counts and authorization across two sessions. |
| 10 · Priority and delays | Explain the queue order, overdue work and authorized priority changes. | Reconcile priority and elapsed time against known cases after transfers and corrections. |
| 11 · Notifications | Publish authorized in-app and email updates using reliable delivery and retries. | Repeat checks 9 and 14 through a test mailbox. Replay a job, interrupt the provider and revoke a recipient’s access. Check for duplicates and private information in messages. |
| 12 · Department analytics | Distinguish confirmed closures, unconfirmed closures, withdrawals, disputes, reopened cases and recurrences. | Reconcile results against synthetic event histories. Exclude guided simulations from staff performance and withdrawals from successful repairs. |
| 13 · Public experience | Prepare an opening still, choose a free delivery format and finish the interactive 3D story, sample map, navigation, about, policies, terms, metadata and search indexing. Carry the same motion style into earlier screens with stable controls. | Run the [interaction and motion checks](./IMPLEMENTATION_PLAN.md#homepage-and-interaction-design). Check both transitions, bridge supports, road continuity and cursor independence in the skyline. Test first-frame actions, rejected autoplay, interrupted camera moves, keyboard and touch input, system motion changes, slow devices and no 3D. Verify no private case appears in public markup or search results. |
| 14 · Deployment and release | Finalize the [operator decisions](./IMPLEMENTATION_PLAN.md#deferred-decisions). Recheck the [video transfer budget](./PLANNING_RESEARCH.md#delivery-and-cost-checks) against actual site traffic. Verify storage, moderation escalation, privacy, usage budgets, monitoring, incident response, restore and rollback. | Run all 23 [acceptance checks](./IMPLEMENTATION_PLAN.md#first-release-acceptance-checks) end to end and the [25-user workload](./IMPLEMENTATION_PLAN.md#public-portfolio-workload) with five simultaneous reporters and 15 photos. Record the results of outage, duplicate delivery, escalation, hold and intake shutdown tests. Keep real intake closed if any release requirement remains unresolved. |
| 15 · Handover and résumé | Produce setup and operations guides, repository description, credits, security reporting instructions, license decisions, independent ML deployment guide and an evidence-based résumé entry. | Verify installation from a clean checkout, independent ML startup without application accounts and the live demo after inactivity. Trace each résumé claim to a working feature or measurement. |

### Photo and learning checks across phases

- Phase 4 tests the camera, gallery, downloaded photo and unknown-source paths, denied permissions, missing metadata and replacement within a mixed draft. Require one safety-cleared firsthand photo per complaint in both the form and API. Test removal of the only qualifying photo, stale declarations after replacement, split drafts, forwarded-only retries and a category outage.
- Phase 5 starts with the [public dataset review](./PLANNING_RESEARCH.md#public-dataset-review). Produce a versioned manifest, attribution record, per-class counts, exclusions and disjoint scene groups. Check that missing rights, invalid files, private uploads and cross-split duplicates fail admission. A clean run must reproduce the approved split without personal photos.
- Phase 5 runs [source-specific evaluation](./PLANNING_RESEARCH.md#photo-source-checks) alongside category tests. Compare clustering with a simple duplicate check and active learning with random selection under the same labeling budget. Record negative results and missing local coverage. Use fictional consent records to test exclusion, withdrawal and rollback before any real contribution. Reinforcement learning stays outside the release.
- Phase 7 tests a correct category with the wrong reported site. Verify that simulated inspection and OIC review preserve the initial submission and explain the discrepancy.
- Phase 14 repeats these checks with safe fixtures and verifies that no photo leaves the approved processing path.

## Configuration and owner decisions

Before connecting any external service, record the plan, published limits, behavior after exhaustion and whether usage can generate charges. Reject billable configurations, including paid CI minutes, automatic top-ups and overage billing. Budget alerts and application quotas alone cannot guarantee zero cost. If the account or plan cannot be verified, use local fixtures and mark the hosted test pending. Repeat the check before release and after plan changes.

| When needed | Confirm with the owner | How to proceed without access |
| --- | --- | --- |
| Phase 1 | Confirm the repository target and verify access before publishing. Confirm host availability before a hosted benchmark. | Run an isolated local trial. Record any unmeasured hosting limits. |
| Phases 2–4 | Choose the database, storage region, identity provider configuration, email sender and administrative access policy. | Use a local database, isolated test inbox, simulated sign-in and private test storage. Mark provider integration pending. |
| Phase 5 | Review dataset and weight licenses, evaluation results, supported labels and free compute limits. | Preserve the last validated baseline. Route unsupported categories to manual selection. Keep unchecked images in drafts. |
| Phases 6–13 | Validate service areas, staff invitations, interface samples, operational thresholds and notification copy before broad rollout. | Keep fictional coverage, recipients and field records clearly labeled. |
| Phase 14 | Confirm the operator, privacy and safety procedures, recovery access and release evidence. | Keep intake closed. Record any missing decisions and the exact retest needed. |
| Phase 15 | Review attribution, license, public project description and résumé claims against the measured results. | Keep publication changes in draft until reviewed. |

Provide configuration names, purpose, scope and setup instructions when the relevant integration starts. Use placeholders in examples. Have the owner enter secrets directly into private settings. Never request secret values in chat or reproduce them in logs, screenshots, commits or pull requests.

## Proposed handoff record

Use one dated record per phase. Include the outcome, branch and commit, decisions and reasons, test commands and observed results, known failures, migration and rollback notes, configuration names without values, links to safe evidence, owner questions and proposed next tasks. Keep the main plan authoritative for agreed behavior. Update the README alongside setup changes.

For each acceptance scenario track the phase, test identifier, fixture or integrated environment, expected and observed result, evidence location and pending rerun. A fixture can verify a specific rule. Only a successful integrated run completes the corresponding release check. Reopen affected checks after changes to data retention, permissions, models or hosting. Keep unverified results visible in the next handoff.

## Release boundary

The portfolio release demonstrates simulated municipal operations. A municipal deployment needs its own authorization, jurisdiction records, privacy and incident procedures, capacity tests and hosting agreement. A standalone classification installation must pass the [independent service checks](./IMPLEMENTATION_PLAN.md#proposed-handover-tests) without relying on the portfolio account or private model.
