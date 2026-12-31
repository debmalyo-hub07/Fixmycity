# Phase 1 handoff · 2026-12-31

**Status** · Local feasibility passed. Hosting is provisional. Phase 2 awaits owner approval. The owner selected the proposed local rehearsal and deferred visual work until Phase 13.

**Repository** · The original workspace had no Git history. The public remote was empty. The initial main commit 2b4f234 contains only ignore rules and line endings. The experiment is commit b9e9637 on phase-1/feasibility in [PR #1](https://github.com/debmalyo-hub07/Fixmycity/pull/1). Review the files before merging. To roll back, close the unmerged PR or revert its merge. No service, persistent database or application migration exists.

## Verification

Windows, Node 24.21.0. Run `npm test` then `npm run bench` from the repository root. [GitHub Actions](https://github.com/debmalyo-hub07/Fixmycity/actions/runs/52990878061) passed both jobs on a fresh checkout, including the disposable PostGIS probe. No provider credentials used.

- Eight tests covered challenges, single-use grants, caller and draft scope, service pause, exhausted storage, invalid input, blocked media, supporting-only evidence, retry, duplicate delivery, concurrent submission and reads while screening waits.
- ST_Covers found one, two, one and zero areas for the four synthetic pins. The shared edge needs review. The probe verifies spatial behavior only. Tenant isolation and migrations belong to Phase 2.
- The storage and challenge doubles are in-memory contracts. There is no network adapter. Unknown storage modes and R2 environment variables fail closed. This does not test provider SDKs, signed links, Turnstile Siteverify or Supabase pause recovery.
- One serial safety lane waited 5 ms per fixture and category delivery waited 10 ms per job. The OS can round up these waits. One generated silent WAV accompanied each burst. Three trials per row, 18 runs total. See [raw local timing data](phase-01.jsonl).

| Submitters × images | Scenario | First receipt (ms) | Last receipt (ms) | Result per burst |
| --- | --- | --- | --- | --- |
| 1 × 1 | Healthy | 28–31 | 28–31 | 1 receipt |
| 1 × 3 | Healthy | 60–62 | 60–62 | 1 receipt |
| 5 × 1 | Healthy | 28–30 | 91–93 | 5 receipts |
| 5 × 3 | Healthy | 53–59 | 243–248 | 5 receipts |
| 5 × 3 | Safety unavailable | None | None | 5 drafts |
| 5 × 3 | Category timeout | 56–59 | 251–254 | 5 receipts and 5 pending jobs |

One fresh child process reported 42.34 ms startup. Its first single-image receipt took 28.37 ms after submission. Warm repeats took 29.37 and 30.03 ms. Peak process RSS reached 69.26 MiB across all cases. V8 old space was capped at 128 MiB. CPU time per burst ranged from 0 to 32 ms at Windows timer resolution. These are local timings with no model loaded, HTTP server, remote cold start or CPU throttling. Category work starts after all receipts in this benchmark. A hung safety call can stall this mock lane. Require bounded timeouts and persistent job recovery before live use.

## Capacity and next tests

The five-user three-image burst took 5.37–9.84 ms to generate and copy 2,228,109 bytes locally. Fifteen PGM images plus one WAV at one such burst daily would retain 200,529,810 bytes over 90 days. One monthly write and one full read per daily burst would move about 133.7 MB in 30 days. These examples exclude retries, backups, thumbnails and staff evidence. Real photo sizes and unresolved cases can dominate. Recalculate before choosing storage.

Keep local tests as the fallback. No licensed screening and category model pair was available. Render's proposed 512 MB and 0.1 CPU envelope remains unverified. Next, benchmark approved artifacts independently with one process and sequential decoding, measuring model load, CPU, peak RSS, safety quality and cold versus warm receipt latency. Recheck free limits before any hosted trial. Test a private Supabase bucket separately. Keep remote R2 disabled and citizen intake off.

The full 25-user mix, role reassignment, reconnect, real authentication and dashboard latency require the later application. No performance or accuracy claim is ready for the résumé.

**Next decision** · Recommend versioned PostgreSQL/PostGIS SQL migrations with rollback and isolation tests on disposable synthetic data. A schema tool can simplify routine tables but still needs spatial SQL and policy review. Ask the owner before starting Phase 2.
