# Phase 3 handoff · 2026-12-31

[PR #4](https://github.com/debmalyo-hub07/Fixmycity/pull/4) uses branch phase-3/authentication. Read the [setup and session policy](authentication.md), [owner decisions](decisions.md) and [database design](database.md).

## Verification

- Run `npm ci --ignore-scripts`, `npm run build`, `npm run typecheck`, `npm test` and `npm run bench` on Node 24. The benchmark simulates intake only. Check the portals with `npm run start`. Local layout checks covered widths from 320 to 1300 pixels.
- Run `FMC_BROWSER_TEST=yes npm run db:check` on Linux with Docker, Bash, OpenSSL and Chrome. [CI on 7f78931](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53001000095) passed all three jobs. The browser test caught a missing refresh after sign-out during development. It now checks the cookie and revisits the admin portal.
- Exercise OTP replay, conflicting resets, expired and suspended sessions, worker TOTP reuse, cross-portal denial and restricted evidence access. Test Google linking in both orders with a simulated token verifier. Chrome uses a local mailbox and virtual authenticators for signup, owner setup, admin login and invitation.
- [Additional checks on ac385c8](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/53001336081) cover owner recovery with replacement credentials and rejection of self-approval. A consumed code expires even for a competing transaction with an earlier start time.

## Release limits and rollback

Keep public traffic disabled. Live Google sign-in, external delivery, physical authenticators, production IP enforcement and full staff lifecycle testing remain outstanding. The invitation flow provisions initial roles. Existing appointment changes, disciplinary actions and operational dashboards need separate controls before use. No real credentials or hosted resources are required.

Stop the local process to dispose of fixtures. To roll back code, close the unmerged PR or revert its merge in a separate PR and rebuild from the previous lockfile. Never drop a persistent schema with this test runner.

## Next owner decision

Review Phase 3 before merging. Before Phase 4, present free choices for a private reporting draft, precise location, photo safety, storage and outage behavior. Require explicit owner approval before implementation. Keep real submissions disabled.
