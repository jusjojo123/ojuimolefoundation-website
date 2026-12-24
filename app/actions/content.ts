"use server"

import { db } from "@/lib/db"
import { content, type Content, type GalleryImage } from "@/lib/db/schema"
import { getCurrentUser } from "@/lib/auth-helpers"
import { contentTypePath, isValidContentType } from "@/lib/content-config"
import { logActivity } from "@/lib/activity"
import { createRevision, getRevision, listRevisions } from "@/lib/revisions"
import { and, desc, eq, ilike, lte, or, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export type ContentActionResult =
  | { ok: true; id: number; slug: string }
  | { ok: false; error: string }

export type ContentStatus = "draft" | "scheduled" | "published" | "archived"

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

async function uniqueSlug(base: string, ignoreId?: number): Promise<string> {
  const root = base || "untitled"
  let candidate = root
  let n = 1
  while (true) {
    const existing = await db
      .select({ id: content.id })
      .from(content)
      .where(eq(content.slug, candidate))
      .limit(1)
    if (existing.length === 0 || existing[0].id === ignoreId) return candidate
    n += 1
    candidate = `${root}-${n}`
  }
}

type ContentInput = {
  id?: number
  type: string
  title: string
  slug?: string
  excerpt?: string
  body?: string
  category?: string
  coverImage?: string
  videoUrl?: string
  audioUrl?: string
  documentUrl?: string
  gallery?: GalleryImage[]
  tags?: string[]
  location?: string
  eventDate?: string | null
  publishDate?: string | null
  /** ISO date-time picked when saving as scheduled. */
  scheduledFor?: string | null
  authorName?: string
  seoTitle?: string
  seoDescription?: string
  socialImage?: string
  featured?: boolean
  status?: ContentStatus
}

/** Revalidate every public surface that depends on CMS content. */
function revalidatePublic(type?: string, slug?: string) {
  revalidatePath("/", "layout")
  revalidatePath("/")
  if (type && isValidContentType(type)) {
    const base = `/${contentTypePath(type)}`
    revalidatePath(base)
    if (slug) revalidatePath(`${base}/${slug}`)
  }
}

/** Snapshot a content row for the revision history (dates as ISO strings). */
function snapshotOf(row: Content): Record<string, unknown> {
  return JSON.parse(JSON.stringify(row)) as Record<string, unknown>
}

/** Scheduled items whose time has arrived become published. */
export async function promoteDueScheduled(): Promise<number> {
  try {
    const rows = await db
      .update(content)
      .set({
        status: "published",
        publishedAt: sql`COALESCE(${content.publishedAt}, ${content.publishDate}, now())`,
        updatedAt: new Date(),
      })
      .where(and(eq(content.status, "scheduled"), lte(content.publishDate, new Date())))
      .returning({ id: content.id, type: content.type, slug: content.slug })
    for (const row of rows) revalidatePublic(row.type, row.slug)
    return rows.length
  } catch (err) {
    console.log("[v0] promoteDueScheduled failed:", err)
    return 0
  }
}

export async function saveContent(input: ContentInput): Promise<ContentActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  if (!input.title?.trim()) return { ok: false, error: "Title is required." }
  if (!isValidContentType(input.type)) return { ok: false, error: "Invalid content type." }

  // Resolve requested status against this user's permissions.
  let status: ContentStatus =
    input.status === "published" ||
    input.status === "archived" ||
    input.status === "scheduled"
      ? input.status
      : "draft"
  if (status !== "draft" && !user.canPublish) {
    // Editors without publish rights can only save drafts.
    status = "draft"
  }

  let scheduledFor: Date | null = null
  if (status === "scheduled") {
    scheduledFor = input.scheduledFor ? new Date(input.scheduledFor) : null
    if (!scheduledFor || Number.isNaN(scheduledFor.getTime())) {
      return { ok: false, error: "Choose a date and time to schedule this item." }
    }
    if (scheduledFor.getTime() <= Date.now()) {
      return { ok: false, error: "The scheduled time must be in the future." }
    }
  }

  const slug = await uniqueSlug(
    input.slug?.trim() ? slugify(input.slug) : slugify(input.title),
    input.id,
  )
  const eventDate = input.eventDate ? new Date(input.eventDate) : null
  const publishDate = scheduledFor ?? (input.publishDate ? new Date(input.publishDate) : null)

  const values = {
    type: input.type,
    title: input.title.trim(),
    slug,
    excerpt: input.excerpt?.trim() || null,
    body: input.body ?? null,
    category: input.category?.trim() || null,
    coverImage: input.coverImage?.trim() || null,
    videoUrl: input.videoUrl?.trim() || null,
    audioUrl: input.audioUrl?.trim() || null,
    documentUrl: input.documentUrl?.trim() || null,
    gallery: input.gallery ?? [],
    tags: input.tags ?? [],
    location: input.location?.trim() || null,
    eventDate,
    publishDate,
    authorName: input.authorName?.trim() || user.name,
    seoTitle: input.seoTitle?.trim() || null,
    seoDescription: input.seoDescription?.trim() || null,
    socialImage: input.socialImage?.trim() || null,
    status,
    featured: input.featured ?? false,
    updatedById: user.id,
    updatedByName: user.name,
    updatedAt: new Date(),
  }

  try {
    if (input.id) {
      const [existing] = await db
        .select({ publishedAt: content.publishedAt })
        .from(content)
        .where(eq(content.id, input.id))
        .limit(1)
      const publishedAt =
        status === "published"
          ? existing?.publishedAt ?? new Date()
          : existing?.publishedAt ?? null

      const [row] = await db
        .update(content)
        .set({ ...values, publishedAt })
        .where(eq(content.id, input.id))
        .returning()
      await createRevision({
        entityType: "content",
        entityId: row.id,
        label: row.title,
        snapshot: snapshotOf(row),
        note:
          status === "scheduled"
            ? `Saved & scheduled for ${scheduledFor?.toISOString()}`
            : status === "published"
              ? "Published version saved"
              : `Saved as ${status}`,
        user,
      })
      await logActivity({
        user,
        action: status === "scheduled" ? "content.schedule" : "content.save",
        entityType: "content",
        entityId: row.id,
        summary:
          status === "scheduled"
            ? `${user.name} scheduled "${row.title}"`
            : `${user.name} updated "${row.title}" (${status})`,
      })
      revalidatePublic(input.type, row.slug)
      return { ok: true, id: row.id, slug: row.slug }
    }

    const [row] = await db
      .insert(content)
      .values({
        ...values,
        authorId: user.id,
        publishedAt: status === "published" ? new Date() : null,
      })
      .returning()
    await createRevision({
      entityType: "content",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note:
        status === "scheduled"
          ? `Created & scheduled for ${scheduledFor?.toISOString()}`
          : `Created as ${status}`,
      user,
    })
    await logActivity({
      user,
      action: status === "scheduled" ? "content.schedule" : "content.save",
      entityType: "content",
      entityId: row.id,
      summary:
        status === "scheduled"
          ? `${user.name} scheduled "${row.title}"`
          : `${user.name} created "${row.title}" (${status})`,
    })
    revalidatePublic(input.type, row.slug)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] saveContent failed:", err)
    return { ok: false, error: "Could not save. Please try again." }
  }
}

export async function setPublishStatus(
  id: number,
  status: Exclude<ContentStatus, "scheduled">,
): Promise<ContentActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.canPublish)
    return { ok: false, error: "You do not have permission to change publish status." }

  try {
    const [existing] = await db
      .select()
      .from(content)
      .where(eq(content.id, id))
      .limit(1)
    if (!existing) return { ok: false, error: "Not found." }

    const publishedAt =
      status === "published" ? existing.publishedAt ?? new Date() : existing.publishedAt

    const [row] = await db
      .update(content)
      .set({
        status,
        publishedAt,
        updatedById: user.id,
        updatedByName: user.name,
        updatedAt: new Date(),
      })
      .where(eq(content.id, id))
      .returning()

    await createRevision({
      entityType: "content",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note:
        status === "published"
          ? "Published"
          : status === "archived"
            ? "Archived"
            : status === "draft"
              ? "Unpublished (draft)"
              : `Marked ${status}`,
      user,
    })
    await logActivity({
      user,
      action: "content.status",
      entityType: "content",
      entityId: row.id,
      summary: `${user.name} set "${row.title}" to ${status}`,
    })
    revalidatePublic(existing.type, row.slug)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] setPublishStatus failed:", err)
    return { ok: false, error: "Could not update status." }
  }
}

export async function toggleFeatured(
  id: number,
  featured: boolean,
): Promise<ContentActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.canPublish)
    return { ok: false, error: "You do not have permission to feature content on the public site." }
  try {
    const [row] = await db
      .update(content)
      .set({ featured, updatedAt: new Date(), updatedById: user.id, updatedByName: user.name })
      .where(eq(content.id, id))
      .returning({ id: content.id, slug: content.slug, type: content.type, title: content.title })
    if (!row) return { ok: false, error: "Not found." }
    await logActivity({
      user,
      action: "content.feature",
      entityType: "content",
      entityId: row.id,
      summary: `${user.name} ${featured ? "featured" : "unfeatured"} "${row.title}"`,
    })
    revalidatePublic(row.type)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] toggleFeatured failed:", err)
    return { ok: false, error: "Could not update." }
  }
}

export async function deleteContent(id: number): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.canDelete)
    return { ok: false, error: "You do not have permission to delete content." }
  try {
    const [row] = await db.select().from(content).where(eq(content.id, id)).limit(1)
    if (!row) return { ok: false, error: "Not found." }

    // Keep a final snapshot so a deleted item can still be recovered by an admin.
    await createRevision({
      entityType: "content",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note: "Snapshot before deletion",
      user,
    })
    await db.delete(content).where(eq(content.id, id))
    await logActivity({
      user,
      action: "content.delete",
      entityType: "content",
      entityId: id,
      summary: `${user.name} deleted "${row.title}"`,
    })
    revalidatePublic(row.type, row.slug)
    return { ok: true }
  } catch (err) {
    console.log("[v0] deleteContent failed:", err)
    return { ok: false, error: "Could not delete." }
  }
}

/** Dashboard listing with optional type filter, status filter, and search. */
export async function listContent(opts: {
  type?: string
  status?: string
  q?: string
}) {
  const user = await getCurrentUser()
  if (!user) return []

  await promoteDueScheduled()

  const filters = []
  if (opts.type && opts.type !== "all") filters.push(eq(content.type, opts.type))
  if (opts.status && opts.status !== "all") filters.push(eq(content.status, opts.status))
  if (opts.q?.trim()) {
    const term = `%${opts.q.trim()}%`
    filters.push(
      or(
        ilike(content.title, term),
        ilike(content.excerpt, term),
        ilike(content.category, term),
        ilike(content.authorName, term),
      ),
    )
  }

  return db
    .select()
    .from(content)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(content.updatedAt))
    .limit(300)
}

export async function getContentById(id: number) {
  const user = await getCurrentUser()
  if (!user) return null
  const [row] = await db.select().from(content).where(eq(content.id, id)).limit(1)
  return row ?? null
}

export async function getDashboardStats() {
  const user = await getCurrentUser()
  if (!user) return { total: 0, published: 0, drafts: 0, scheduled: 0, archived: 0 }
  await promoteDueScheduled()
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      published: sql<number>`count(*) filter (where ${content.status} = 'published')::int`,
      drafts: sql<number>`count(*) filter (where ${content.status} = 'draft')::int`,
      scheduled: sql<number>`count(*) filter (where ${content.status} = 'scheduled')::int`,
      archived: sql<number>`count(*) filter (where ${content.status} = 'archived')::int`,
    })
    .from(content)
  return row ?? { total: 0, published: 0, drafts: 0, scheduled: 0, archived: 0 }
}

// --- Revisions -------------------------------------------------------------

export async function listContentRevisions(contentId: number) {
  const user = await getCurrentUser()
  if (!user) return []
  return listRevisions("content", contentId, 30)
}

/**
 * Restore a previous version. The current state is snapshotted first, then the
 * stored snapshot is applied. Editors without publish rights get a draft.
 */
export async function restoreContentRevision(
  revisionId: number,
): Promise<ContentActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  try {
    const rev = await getRevision(revisionId)
    if (!rev || rev.entityType !== "content") {
      return { ok: false, error: "Revision not found." }
    }
    const snap = rev.snapshot as Record<string, unknown>
    const targetId = Number(rev.entityId)

    const [current] = await db.select().from(content).where(eq(content.id, targetId)).limit(1)
    if (!current) {
      return { ok: false, error: "The original item no longer exists, so it cannot be restored." }
    }
    if (current.status === "published" && !user.canPublish) {
      return {
        ok: false,
        error: "This item is published. Only a publisher can restore a different version of it.",
      }
    }

    // Save the current state before replacing it.
    await createRevision({
      entityType: "content",
      entityId: current.id,
      label: current.title,
      snapshot: snapshotOf(current),
      note: `Replaced when restoring revision #${revisionId}`,
      user,
    })

    const restoreStatus =
      snap.status === "published" || snap.status === "scheduled" || snap.status === "archived"
        ? (snap.status as ContentStatus)
        : "draft"
    const allowedStatus: ContentStatus =
      restoreStatus !== "draft" && !user.canPublish ? "draft" : restoreStatus

    const slug = await uniqueSlug(
      typeof snap.slug === "string" ? snap.slug : current.slug,
      current.id,
    )
    const dateOrNull = (v: unknown) => {
      if (!v) return null
      const d = new Date(String(v))
      return Number.isNaN(d.getTime()) ? null : d
    }

    const [row] = await db
      .update(content)
      .set({
        type: typeof snap.type === "string" ? snap.type : current.type,
        title: typeof snap.title === "string" ? snap.title : current.title,
        slug,
        excerpt: typeof snap.excerpt === "string" ? snap.excerpt : null,
        body: typeof snap.body === "string" ? snap.body : null,
        category: typeof snap.category === "string" ? snap.category : null,
        coverImage: typeof snap.coverImage === "string" ? snap.coverImage : null,
        videoUrl: typeof snap.videoUrl === "string" ? snap.videoUrl : null,
        audioUrl: typeof snap.audioUrl === "string" ? snap.audioUrl : null,
        documentUrl: typeof snap.documentUrl === "string" ? snap.documentUrl : null,
        gallery: Array.isArray(snap.gallery) ? (snap.gallery as GalleryImage[]) : [],
        tags: Array.isArray(snap.tags) ? (snap.tags as string[]) : [],
        location: typeof snap.location === "string" ? snap.location : null,
        eventDate: dateOrNull(snap.eventDate),
        publishDate: dateOrNull(snap.publishDate),
        seoTitle: typeof snap.seoTitle === "string" ? snap.seoTitle : null,
        seoDescription: typeof snap.seoDescription === "string" ? snap.seoDescription : null,
        socialImage: typeof snap.socialImage === "string" ? snap.socialImage : null,
        status: allowedStatus,
        featured: Boolean(snap.featured),
        publishedAt:
          allowedStatus === "published"
            ? dateOrNull(snap.publishedAt) ?? current.publishedAt ?? new Date()
            : current.publishedAt,
        updatedById: user.id,
        updatedByName: user.name,
        updatedAt: new Date(),
      })
      .where(eq(content.id, current.id))
      .returning()

    await createRevision({
      entityType: "content",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note: `Restored from revision #${revisionId}`,
      user,
    })
    await logActivity({
      user,
      action: "content.restore",
      entityType: "content",
      entityId: row.id,
      summary: `${user.name} restored "${row.title}" to an earlier version`,
    })
    revalidatePublic(row.type, row.slug)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] restoreContentRevision failed:", err)
    return { ok: false, error: "Could not restore this revision." }
  }
}
