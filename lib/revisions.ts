import "server-only"
import { db } from "@/lib/db"
import { revision } from "@/lib/db/schema"
import { and, desc, eq } from "drizzle-orm"

export type RevisionEntity = "content" | "page" | "site_content"

export async function createRevision(input: {
  entityType: RevisionEntity
  entityId: string | number
  label: string
  snapshot: Record<string, unknown>
  note?: string
  user?: { id: string; name: string } | null
}): Promise<void> {
  try {
    await db.insert(revision).values({
      entityType: input.entityType,
      entityId: String(input.entityId),
      label: input.label.slice(0, 240),
      snapshot: input.snapshot,
      note: input.note ?? null,
      createdById: input.user?.id ?? null,
      createdByName: input.user?.name ?? null,
    })
  } catch (err) {
    console.log("[v0] createRevision failed:", err)
  }
}

export async function listRevisions(entityType: RevisionEntity, entityId: string | number, limit = 25) {
  try {
    return await db
      .select({
        id: revision.id,
        label: revision.label,
        note: revision.note,
        createdByName: revision.createdByName,
        createdAt: revision.createdAt,
      })
      .from(revision)
      .where(and(eq(revision.entityType, entityType), eq(revision.entityId, String(entityId))))
      .orderBy(desc(revision.createdAt))
      .limit(limit)
  } catch (err) {
    console.log("[v0] listRevisions failed:", err)
    return []
  }
}

export async function getRevision(id: number) {
  const [row] = await db.select().from(revision).where(eq(revision.id, id)).limit(1)
  return row ?? null
}
