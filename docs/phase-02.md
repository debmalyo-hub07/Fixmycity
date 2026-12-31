# Phase 2 handoff · 2026-12-31

**Database foundation verified.** The owner approved SQL migrations and Drizzle. [PR #2](https://github.com/debmalyo-hub07/Fixmycity/pull/2) uses branch phase-2/database. Implementation commit b560828 passed [all three CI jobs](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/52993959930). Read the [database guide and diagram](database.md), [decision log](decisions.md) and [Phase 1 limitations](phase-01.md).

## Results

- Windows Node 24.21.0 loaded the typed repository. TypeScript passed. Eight Phase 1 tests passed and all 18 simulated benchmark rows completed.
- The local machine lacked Docker and PostgreSQL. GitHub Actions installed locked packages without install scripts, ran type checking and started disposable PostGIS 16-3.5 using Node 24. No project environment variables or hosted resources were needed.
- The first CI attempt failed because the test checked Drizzle's outer message. The corrected assertions check PostgreSQL's error code and underlying reason. No database rule was relaxed.
- Applying the three migrations twice produced three ledger entries. A separate transaction rolled back creation of the civic schema. A custom-format dump restored into a new database, retaining both histories, restricted grants and spatial results.
- The database suite exercised unconfirmed and ambiguous pins, out-of-range coordinates, firsthand evidence, pending and blocked attachments, duplicate submission, private defaults, explicit opt-in and separation of training consent.
- A citizen's professional profile could not inspect its own case. Staff in another city or department could not see it. Suspension and consent withdrawal removed access. Two concurrent simulation requests with the same expected version produced one event and one stale-version error.
- A forced notification conflict aborted an internal departmental transfer without losing the active assignment. A valid retry moved the case, recorded the event and removed old officer and worker access. Cross-city transfer was rejected. Runtime staff writes remain denied.

## Limits and rollback

These tests establish a synthetic data foundation. They do not establish identity verification, deployed tenant isolation, hosted performance, provider backups or public readiness. Test actors, appointment creation and fixture state changes are controlled by the test harness. The trusted API must validate sessions before binding a profile or appointment. Do not grant application access to migration credentials. The database owner can bypass row policies.

Future phases must add real identity and session flows, controlled upload and cleanup operations, per-photo contribution choices, correction approvals, time-based closure and actual queue processing. Rehearse expiry boundaries, competing staff actions, location retention, and pooled request isolation again with authenticated sessions. The disposable cluster already contains the roles during restore. A future host needs its own role provisioning and recovery rehearsal.

No live schema changed. Close the unmerged PR or revert the merge to undo this phase. Check [migration recovery](database.md#rehearsal) before any later deployment.

**Next gate** · Ask the owner to review Phase 3 options for portal UX, authentication, Google linking, email verification, session revocation and recovery. Wait for the choice. Keep real uploads off and motion refinements in Phase 13.
