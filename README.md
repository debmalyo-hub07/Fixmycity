# FixMyCity

An independent civic reporting project inspired by SIH 25031. The intended service lets residents document local issues and follow inspection, repairs and review. No municipality receives reports from this repository.

**Phase 2** adds a [PostgreSQL/PostGIS database and Drizzle repository](docs/database.md) alongside the offline intake experiment. See the [current handoff](docs/phase-02.md). Everything uses synthetic data. Public intake, authentication and live inference remain off.

## Run the experiment

Use Git and Node.js 24 with npm. Until [PR #2](https://github.com/debmalyo-hub07/Fixmycity/pull/2) merges, select its branch after cloning.

```sh
git clone https://github.com/debmalyo-hub07/Fixmycity.git
cd Fixmycity
# Only before PR #2 merges
git switch phase-2/database
npm ci --ignore-scripts
npm run typecheck
npm test
npm run bench
```

For the full database rehearsal use `npm run db:check` on Linux with Bash, OpenSSL and Docker Engine, or inspect the GitHub Actions database job. The runner generates credentials for an isolated database, tests rollback and restore, then removes the container. No hosted account or .env file is required. The Phase 1 experiment runs separately in memory and rejects R2 variables.

The tests exercise owner scope, attachment limits, safety and category failures, temporary grants, service pauses and replay. Each benchmark row describes a simulated burst. Durations use milliseconds and artificial waits. See [results and limits](docs/phase-01.md) before interpreting them.

## Project guide

- [Product and requirements](IMPLEMENTATION_PLAN.md) · [Delivery phases](IMPLEMENTATION_PHASES.md) · [Research](PLANNING_RESEARCH.md)
- [Agent instructions](AGENTS.md) · [Decision record](docs/decisions.md) · [Security](SECURITY.md)
- Open [the storyboard](HOMEPAGE_STORYBOARD.html) locally in a browser to explore a fictional case. The final cinematic sequence belongs to Phase 13.

## Use and rights

For development with synthetic data only. Never upload personal information or evidence. Public terms, privacy notices, licensing and final attribution require review before release. No third-party media, training sets or municipal endorsements are included.
