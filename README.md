# FixMyCity

An independent civic reporting project inspired by SIH 25031. The intended service lets residents document local issues and follow inspection, repairs and review. No municipality receives reports from this repository.

**Phase 1** contains an offline experiment and a design storyboard. The experiment accepts only generated test inputs. There is no live website, authentication, model or public intake.

## Run the experiment

Use Git and Node.js 24 with npm. Until [PR #1](https://github.com/debmalyo-hub07/Fixmycity/pull/1) merges, check out its branch.

```sh
git clone --branch phase-1/feasibility https://github.com/debmalyo-hub07/Fixmycity.git
cd Fixmycity
npm test
npm run bench
```

After merge use the default branch. There are no npm dependencies, cloud accounts, environment files or installations beyond the tools above. Run in a clean environment without R2 variables. Storage is in memory and resets on exit. CI additionally runs [a boundary probe](phase1/boundary.sql) in disposable PostGIS. Never run it against an existing database.

The tests exercise owner scope, attachment limits, safety and category failures, temporary grants, service pauses and replay. Each benchmark row describes a simulated burst. Durations use milliseconds and artificial waits. See [results and limits](docs/phase-01.md) before interpreting them.

## Project guide

- [Product and requirements](IMPLEMENTATION_PLAN.md) · [Delivery phases](IMPLEMENTATION_PHASES.md) · [Research](PLANNING_RESEARCH.md)
- [Agent instructions](AGENTS.md) · [Decision record](docs/decisions.md) · [Security](SECURITY.md)
- Open [the storyboard](HOMEPAGE_STORYBOARD.html) locally in a browser to explore a fictional case. The final cinematic sequence belongs to Phase 13.

## Use and rights

For development with synthetic data only. Never upload personal information or evidence. Public terms, privacy notices, licensing and final attribution require review before release. No third-party media, training sets or municipal endorsements are included.
