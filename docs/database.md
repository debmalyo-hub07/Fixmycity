# Database architecture

The owner selected versioned SQL and typed Drizzle queries. SQL owns every change. TypeScript projects only the fields a caller needs. Keep one private PostgreSQL database with PostGIS and one application schema, `civic`. Use functional table groups within it. This keeps cross-department updates atomic and avoids granting broad access to many namespaces. Roles, policies and column grants separate access. No hosted account is needed.

## Relationships

```mermaid
erDiagram
  PERSON ||--o{ PROFILE : separates
  PROFILE ||--o{ APPOINTMENT : holds
  MUNICIPALITY ||--o{ APPOINTMENT : scopes
  MUNICIPALITY ||--o{ DIVISION : contains
  DEPARTMENT ||--o{ DIVISION : operates
  DIVISION ||--o{ AREA : covers
  DEPARTMENT ||--o{ CATEGORY : groups
  CATEGORY ||--o{ REPORT : selected
  PROFILE ||--o{ REPORT : owns
  REPORT ||--o{ MEDIA : references
  REPORT ||--o{ CONSENT : records
  REPORT ||--o{ TIMELINE : separates
  DIVISION o|--o{ TIMELINE : handles
  TIMELINE ||--o{ ASSIGNMENT : allocates
  APPOINTMENT ||--o{ ASSIGNMENT : supervises
  APPOINTMENT ||--o{ ASSIGNMENT : works
  TIMELINE ||--o{ EVENT : appends
  REPORT ||--o{ JOB : queues
  JOB ||--o| PREDICTION : produces
```

## Access and transitions

| Caller | Database behavior |
| --- | --- |
| Personal profile | Read own reports. Register an eligible draft, advance its simulation and request review by the single matching division. |
| Professional profile | Requires the active appointment in the same transaction. A second profile cannot review its own person's complaint. |
| Worker | Current assignment and matching city and department required. |
| OIC | Read opted-in cases in the appointed division. Transfer is an internal routine only. |
| Admin | Read opted-in cases within the appointed municipality. Simulations stay private. |
| Queue role | Read pending job identifiers, types, attempt counts and availability. No media keys, coordinates or profile data. |
| Migration owner | Owns objects and bypasses row policies. Use only during controlled setup and rehearsal. |

The [repository](../db/client.ts) sets the active profile and appointment inside each transaction. The backend must derive both from a verified session and enforce any required step-up. Anyone who can run arbitrary SQL as the runtime role could set the context. Never expose SQL credentials to a client. The test harness uses separate setup and runtime connections. New tables and functions must explicitly restrict privileges.

1. Use a stable request ID per owner. A locked draft requires a confirmed WGS 84 point, at least one cleared firsthand photo and no pending, expired or blocked attachments. Slots 1–3 are images. Slot 4 is optional audio. Retrying registration returns the same ID and queues one category job.
2. Query all distinct eligible divisions using PostGIS with longitude first. Repeated polygons in one division count once. A shared edge between divisions returns multiple destinations and requires review. Uncovered points remain private. Coordinates in legal ranges can still be reversed, so show the pin for confirmation.
3. Creating the staff timeline records explicit municipal consent. Training consent is independent. Staff access checks current membership, case scope and conflicts on each read. The simulation uses a version check and row lock so concurrent edits cannot both advance it.
4. The internal transfer routine rechecks the OIC, consent, category coverage and destination municipality. It ends assignments, records the verified category, advances the version, appends history and queues delivery in one transaction. External calls stay outside transactions. No app role can edit historical events. A database owner could disable protections, so audit and recovery controls remain necessary.
5. Media contains opaque references only. No public files or model weights belong in PostgreSQL. Later phases must implement media ingestion, retention exceptions for registered evidence, per-photo training permission and controlled job delivery. Default to no intake and no training.

## Rehearsal

Run from the root on Linux with Bash, Docker Engine, OpenSSL and Node 24. The GitHub workflow provides the same environment. Docker publishes a random loopback port with a temporary generated password and removes the disposable instance on exit. No project secrets, cloud SDKs or hosted database URLs are read by this rehearsal.

```sh
npm ci --ignore-scripts
npm run typecheck
npm run db:check
```

The [migration entry point](../db/migrate.sql) expects an empty isolated target with PostGIS available and four provisioned NOLOGIN roles, `fmc_app`, `fmc_jobs`, `fmc_auth` and `fmc_intake`. It uses psql, a transaction lock and an applied-version ledger. Never change an applied migration after release. Add a numbered script and a guarded ledger entry. Do not run Drizzle schema push. The [container script](../db/check.sh) is the only supported entry point for now.

The suite applies twice, rolls back the initial schema transaction on a separate database, runs access and race tests, dumps the fixture database, restores to another database and queries it again. A failed migration aborts before commit. For an already committed change, use a tested compensating migration or restore into an isolated replacement and verify before switching. Never drop a live schema. No deployment has occurred.
