import { sql, eq, asc } from 'drizzle-orm'
import { pgSchema, uuid, text, integer, timestamp } from 'drizzle-orm/pg-core'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { Pool } from 'pg'

// Read projections only. Versioned SQL owns the schema and all write permissions.
const civic = pgSchema('civic')
const reports = civic.table('report', {
  id: uuid().primaryKey(),
  selected: text().notNull(),
  verified: text(),
  registered: timestamp({ withTimezone: true }),
})
const timelines = civic.table('timeline', {
  id: uuid().primaryKey(),
  reportId: uuid('report_id').notNull(),
  kind: text().notNull(),
  state: text().notNull(),
  version: integer().notNull(),
})
const events = civic.table('event', {
  timelineId: uuid('timeline_id').notNull(),
  version: integer().notNull(),
  action: text().notNull(),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
})

// The trusted server resolves identity. Never take these values from a request body.
export function repository(pool: Pool) {
  const db = drizzle(pool)
  return function asProfile(profile: string, appointment?: string) {
    function run<T>(fn: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => Promise<T>) {
      return db.transaction(async tx => {
        await tx.execute(sql`select set_config('fmc.profile', ${profile}, true),
          set_config('fmc.appointment', ${appointment ?? ''}, true)`)
        return fn(tx)
      })
    }
    return {
      report: (id: string) => run(tx => tx.select().from(reports).where(eq(reports.id,id))),
      paths: (id: string) => run(tx => tx.select().from(timelines).where(eq(timelines.reportId,id))),
      history: (id: string) => run(tx => tx.select().from(events)
        .where(eq(events.timelineId,id)).orderBy(asc(events.version))),
      register: (id: string) => run(tx => tx.execute(sql`select civic.register_report(${id})`)),
      review: (id: string, target: string) => run(tx =>
        tx.execute(sql`select civic.request_review(${id},${target})`)),
      advance: (id: string, expected: number) => run(tx =>
        tx.execute(sql`select civic.step_demo(${id},${expected})`)),
    }
  }
}
