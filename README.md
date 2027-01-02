# FixMyCity

An independent civic reporting project inspired by SIH 25031. The intended service lets residents document local issues and follow inspection, repairs and review. No municipality receives reports from this repository.

**Phase 5** includes [highway crop review](docs/vision.md#offline-archive-review), [individual photo checks](docs/vision.md#individual-photo-review), [cross-batch comparisons](docs/vision.md#compare-private-batches), [international dataset audits](docs/vision.md#international-source-audit) and [independent photo review](docs/vision.md#independent-photo-review). It provides [owner-run vision notebooks](docs/vision.md) and an independent CPU inference rehearsal. Training and inference checks use generated patterns only. There is no approved trained civic model. See the [current handoff](docs/phase-05.md).

**Phase 4** adds [private reporting](docs/reporting.md) to the [local account portals](docs/authentication.md). Try a fictional complaint from first photo to tracking ID. The rehearsal uses Better Auth and PostgreSQL with fictional accounts and a local mailbox. Public intake and live inference remain disabled.

## Run locally

Use Git and Node.js 24 with npm. Until [PR #6](https://github.com/debmalyo-hub07/Fixmycity/pull/6) merges, select its branch after cloning.

```sh
git clone https://github.com/debmalyo-hub07/Fixmycity.git
cd Fixmycity
# Only before PR #6 merges
git switch phase-5/vision
npm ci --ignore-scripts
npm run build
npm run typecheck
npm test
npm run bench
```

Use `npm run start` for a visual preview at [the reporting preview](http://localhost:3000/report). To try authentication, stop the preview and follow the [isolated setup](docs/authentication.md) for `npm run auth:local`.

For the full database rehearsal use `npm run db:check` on Linux with Bash, OpenSSL and Docker Engine, or inspect the GitHub Actions database job. The runner generates credentials for an isolated database, tests rollback and restore, then removes the container. No hosted account or .env file is required. The Phase 1 experiment runs separately in memory and rejects R2 variables.

The tests exercise owner scope, attachment limits, safety and category failures, temporary grants, service pauses and replay. Each benchmark row describes a simulated burst. Durations use milliseconds and artificial waits. See [results and limits](docs/phase-01.md) before interpreting them.

## Project guide

- [Database architecture](docs/database.md) · [Phase 1](docs/phase-01.md) · [Phase 2](docs/phase-02.md) · [Phase 3](docs/phase-04.md) · [Phase 4](docs/phase-04.md) · [Phase 5](docs/phase-05.md)
- [Agent instructions](AGENTS.md) · [Decision record](docs/decisions.md) · [Security](SECURITY.md)

## Use and rights

For development with synthetic data only. Never upload personal information or evidence. Public terms, privacy notices, licensing and final attribution require review before release. No third-party media, training sets or municipal endorsements are included.
