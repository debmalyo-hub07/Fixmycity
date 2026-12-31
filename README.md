# FixMyCity

An independent civic reporting project inspired by SIH 25031. The intended service lets residents document local issues and follow inspection, repairs and review. No municipality receives reports from this repository.

**Phase 3** adds [local account portals](docs/authentication.md) for citizens, workers, officers and administrators. The rehearsal uses Better Auth and PostgreSQL with fictional accounts and a local mailbox. Public intake and live inference remain disabled. See the [current handoff](docs/phase-03.md).

## Run locally

Use Git and Node.js 24 with npm. Until [PR #4](https://github.com/debmalyo-hub07/Fixmycity/pull/4) merges, select its branch after cloning.

```sh
git clone https://github.com/debmalyo-hub07/Fixmycity.git
cd Fixmycity
# Only before PR #4 merges
git switch phase-3/authentication
npm ci --ignore-scripts
npm run build
npm run typecheck
npm test
npm run bench
```

Use `npm run start` for a visual preview at [localhost](http://localhost:3000). To try authentication, stop the preview and follow the [isolated setup](docs/authentication.md) for `npm run auth:local`.

For the full database rehearsal use `npm run db:check` on Linux with Bash, OpenSSL and Docker Engine, or inspect the GitHub Actions database job. The runner generates credentials for an isolated database, tests rollback and restore, then removes the container. No hosted account or .env file is required. The Phase 1 experiment runs separately in memory and rejects R2 variables.

The tests exercise owner scope, attachment limits, safety and category failures, temporary grants, service pauses and replay. Each benchmark row describes a simulated burst. Durations use milliseconds and artificial waits. See [results and limits](docs/phase-01.md) before interpreting them.

## Project guide

- [Database architecture](docs/database.md) · [Phase 1](docs/phase-01.md) · [Phase 2](docs/phase-02.md)
- [Agent instructions](AGENTS.md) · [Decision record](docs/decisions.md) · [Security](SECURITY.md)

## Use and rights

For development with synthetic data only. Never upload personal information or evidence. Public terms, privacy notices, licensing and final attribution require review before release. No third-party media, training sets or municipal endorsements are included.
