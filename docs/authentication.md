# Account portals · local rehearsal

Phase 3 uses Next.js and Better Auth with PostgreSQL. SQL migration 004 owns the authn schema. The Drizzle repository remains the boundary for future civic queries. Derive profile and appointment IDs from verified server state before using it. Never take either ID from the browser.

## Start without cloud accounts

Use Node 24 and npm. Run the following from the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm run typecheck
npm test
npm run bench
```

- For the design preview, use `npm run start` and open [localhost](http://localhost:3000). The API returns 503 until the isolated rehearsal is started. Use sample inputs only.
- For the full rehearsal, stop any process on port 3000. Use Linux with Bash, OpenSSL and Docker Engine. Run `npm run auth:local` after building. It creates a temporary PostGIS instance, local Mailpit, random secrets and a fictional municipality. Allow local ports 3000, 1025 and 8025. Do not forward those ports. Close the process with Ctrl+C. Containers and fixture state are disposable.
- For database verification, run `npm run db:check`. CI adds `FMC_BROWSER_TEST=yes` to run the Chrome virtual authenticator exercise on the same isolated runner. No personal hardware or paid provider is needed.

Use [the local mailbox](http://127.0.0.1:8025) for OTPs. Anyone with access to the machine may see it. Never configure delivery to real recipients during this exercise.

## Try the portals

1. Open /citizen/signup. Register a fictional identity with at least 15 password characters and the emailed code. Keep the offline recovery code outside the browser. Use /citizen/reset to set or reset a password.
2. Sign in at /citizen/login to inspect sessions, add a passkey or verify a backup address. A signed-in visitor to another role sees a switch notice. Sign out explicitly. For mailbox loss, /citizen/recover requires a saved code, the previously verified backup address and a new verified mailbox. Use reset afterwards. This flow excludes professional profiles.
3. For a synthetic owner, first register owner@example.test as a citizen, then use /admin/owner while signed out. Confirm the password and code. Enroll two different test credentials. Save the newly issued offline owner code. Avoid creating permanent passkeys for a disposable test. The virtual browser test is preferable.
4. At /admin/login, use the password and a verified passkey. Invite an officer for a department such as Drainage. Give the synthetic recipient the single-use key privately. Only the original owner can issue or approve admin invitations. Worker invitations require a current primary OIC appointment in the same division.
5. Register a citizen identity matching the invitation. Use /oic/apply, /worker/apply or /admin/apply, then request administrator review. Following approval, use the corresponding /activate route under that role with the invitation and a fresh email code. Workers enroll an authenticator app. Officers and admins register a passkey. Admin emergency recovery requires the allowed local context, password, unused owner recovery code and two replacement keys.

## Boundaries

- Only the server calls Better Auth's password endpoints. No generic auth handler is mounted. Password hashes use Argon2id. Custom portal tickets are random, stored as keyed digests and delivered by HTTP-only, same-site cookies. The local browser harness uses HTTP on loopback only.
- Email codes last five minutes with five attempts and a 60-second resend delay. Codes are purpose-bound. New codes replace previous codes. Login and email traffic use database limits. Server sessions lock after 7 days for citizens, 30 minutes for workers, 15 minutes for officers and 10 minutes for admins. Maximum durations are 30 days, 12 hours, 8 hours and 8 hours respectively. Polling does not count as activity.
- Google is disabled without a client ID. The optional Google Identity Services flow uses ID tokens with audience and nonce checks. Existing matching emails require password confirmation. Google-first Gmail signup accepts a verified provider claim and requires mailbox verification before setting a password. An enabled citizen passkey is checked on both sign-in paths. Use no live provider until the owner approves configuration.
- The rehearsal server binds to 127.0.0.1. Only the dedicated local runner enables admin operations. It does not implement a deployed perimeter. Never expose this runner through a tunnel. Before hosting, require HTTPS, secure cookies, verified proxy and IP policy, production key storage, trusted origin configuration, abuse controls and independent security review.
- The core service runs under fixture_auth, a member of fmc_auth. That role provisions identity data but is denied report and media reads. The privileged test setup connection is never used by the site. Database roles, keys, backups, audit monitoring and incident response require separate deployment review.
