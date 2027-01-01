# Phase 4 handoff · 2027-01-01

[PR #5](https://github.com/debmalyo-hub07/Fixmycity/pull/5) uses branch phase-4/reporting. Implementation d461bcb passed the [three GitHub checks](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53173729117). See [reporting setup](reporting.md), [decisions](decisions.md) and [database](database.md).

## What changed

The four-step workflow supports private resumable drafts, optional test audio, source declarations, per-image review, split drafts, explicit map confirmation and tracking IDs. Only a server-verified citizen can open their evidence. SQL migrations 005 and 006 add scoped drafts, moderation records, registration and asynchronous fixture delivery. Runtime roles have distinct capabilities. No real ML weights or municipal endpoints are involved.

## Verification

- Windows Node 24 ran `npm ci --ignore-scripts`, `npm run build`, `npm run typecheck`, `npm test` and `npm run bench`. All 11 local tests passed. The benchmark still measures Phase 1 synthetic intake with artificial delays.
- Edge layout checks used mocked records at 320, 390 and 1280 pixels. A local build caught an unavailable icon export. The map initially failed to start its worker despite a usable landmark fallback. It now loads the worker from the same origin. The browser test waits for rendered vector features.
- Linux CI ran `FMC_BROWSER_TEST=yes npm run db:check` against disposable PostGIS, Chrome, synthetic microphone input and Mailpit. It exercised sign-in, recording and removing audio, sample upload, location confirmation, opt-in test review, registration and asynchronous result display.
- Database tests exercised private reads, concurrent submissions, stale edits, split ownership, expiry, removal of the only firsthand photo, blocked and unchecked evidence, cooldowns, appeal reversal, ambiguous boundaries and duplicate job delivery. Repeated migration, transactional rollback and restore checks ran in the same job.

## Limits and rollback

Keep live intake disabled. Review the [fixture boundaries](reporting.md) before changing permissions. Hardware camera capture, physical mobile browsers, live GPS, regional cartography, validated moderation, real inference, provider storage, staff adjudication and production retention remain outside this test. The local job worker uses only test labels. No accuracy or authenticity claim follows from this exercise.

Stop the runner to remove temporary files and containers. Leave the reporting fixture flag unset to disable the API. Close the unmerged PR or revert its merge separately, restore the previous lockfile and rebuild with a fresh disposable database. Never remove a live schema to roll back.

## Next owner decision

Review Phase 4 for merge. Before Phase 5, compare free training paths, dataset licensing, class coverage, mathematical evaluation, hardware budgets, safety models and independent inference deployment. Obtain the owner's choice before model work.
