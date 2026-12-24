import "server-only"
import { db } from "@/lib/db"
import { activityLog } from "@/lib/db/schema"
import { desc, sql } from "drizzle-orm"

export type ActivityActor = {
  id: string
  name: string
  email?: string
}

export type LogActivityInput = {
  user?: ActivityActor | null
  action: string
  entityType?: string
  entityId?: string | number
  summary: string
}

/** Records an administrative action. Never throws so logging can't break a save. */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await db.insert(activityLog).values({
      userId: input.user?.id ?? null,
      userName: input.user?.name ?? null,
      userEmail: input.user?.email ?? null,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId !== undefined ? String(input.entityId) : null,
      summary: input.summary.slice(0, 500),
    })
  } catch (err) {
    console.log("[v0] logActivity failed:", err)
  }
}

export async function listRecentActivity(limit = 12) {
  try {
    return await db.select().from(activityLog).orderBy(desc(activityLog.createdAt)).limit(limit)
  } catch (err) {
    console.log("[v0] listRecentActivity failed:", err)
    return []
  }
}

export async function listActivityPage(opts: { limit?: number; offset?: number } = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200)
  const offset = Math.max(opts.offset ?? 0, 0)
  try {
    const [rows, [countRow]] = await Promise.all([
      db.select().from(activityLog).orderBy(desc(activityLog.createdAt)).limit(limit).offset(offset),
      db.select({ n: sql<number>`count(*)::int` }).from(activityLog),
    ])
    return { rows, total: countRow?.n ?? 0, limit, offset }
  } catch (err) {
    console.log("[v0] listActivityPage failed:", err)
    return { rows: [], total: 0, limit, offset }
  }
}
