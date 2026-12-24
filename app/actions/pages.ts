"use server"

import { db } from "@/lib/db"
import { page, type Page, type PageSection, type PageSectionType, type GalleryImage } from "@/lib/db/schema"
// PAGE_SECTION_TYPES is shared with the client-side page editor.
import { requireAdmin } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { createRevision, getRevision, listRevisions } from "@/lib/revisions"
import { CONTENT_TYPE_LIST } from "@/lib/content-config"
import { PAGE_SECTION_TYPES } from "@/lib/page-sections"
import { desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { randomBytes } from "crypto"

export type PageResult = { ok: true; id: number; slug: string } | { ok: false; error: string }

const RESERVED_SLUGS = new Set([
  "admin",
  "preview",
  "api",
  "login",
  "logout",
  "robots",
  "sitemap",
  "favicon",
  ...CONTENT_TYPE_LIST.map((c) => c.path),
])

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

async function uniqueSlug(base: string, ignoreId?: number): Promise<string> {
  const root = base || "page"
  let candidate = root
  let n = 1
  while (true) {
    if (!RESERVED_SLUGS.has(candidate)) {
      const existing = await db
        .select({ id: page.id })
        .from(page)
        .where(eq(page.slug, candidate))
        .limit(1)
      if (existing.length === 0 || existing[0].id === ignoreId) return candidate
    }
    n += 1
    candidate = `${root}-${n}`
  }
}

const str = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined
  const trimmed = v.trim()
  return trimmed ? trimmed.slice(0, max) : undefined
}

function cleanSections(input: unknown): PageSection[] {
  if (!Array.isArray(input)) return []
  const allowed = new Set(PAGE_SECTION_TYPES.map((s) => s.type))
  const out: PageSection[] = []
  for (const raw of input.slice(0, 60)) {
    if (!raw || typeof raw !== "object") continue
    const s = raw as Record<string, unknown>
    if (!allowed.has(s.type as PageSectionType)) continue
    const id = str(s.id, 40)?.replace(/[^a-z0-9-]/gi, "") || randomBytes(5).toString("hex")
    const section: PageSection = { id, type: s.type as PageSectionType }
    const heading = str(s.heading, 220)
    if (heading) section.heading = heading
    const subheading = str(s.subheading, 320)
    if (subheading) section.subheading = subheading
    const body = typeof s.body === "string" && s.body.trim() ? s.body.slice(0, 60000) : undefined
    if (body) section.body = body
    const image = str(s.image, 2000)
    if (image) section.image = image
    const imageAlt = str(s.imageAlt, 300)
    if (imageAlt) section.imageAlt = imageAlt
    const videoUrl = str(s.videoUrl, 2000)
    if (videoUrl) section.videoUrl = videoUrl
    const buttonLabel = str(s.buttonLabel, 120)
    if (buttonLabel) section.buttonLabel = buttonLabel
    const buttonHref = str(s.buttonHref, 2000)
    if (buttonHref) section.buttonHref = buttonHref
    const quote = str(s.quote, 4000)
    if (quote) section.quote = quote
    const attribution = str(s.attribution, 200)
    if (attribution) section.attribution = attribution
    if (Array.isArray(s.gallery)) {
      const gallery: GalleryImage[] = []
      for (const g of s.gallery.slice(0, 60)) {
        if (!g || typeof g !== "object") continue
        const item = g as Record<string, unknown>
        const url = str(item.url, 2000)
        if (!url) continue
        gallery.push({
          url,
          alt: str(item.alt, 300),
          caption: str(item.caption, 400),
          credit: str(item.credit, 200),
        })
      }
      section.gallery = gallery
    }
    out.push(section)
  }
  return out
}

export type PageInput = {
  id?: number
  title: string
  slug?: string
  excerpt?: string
  coverImage?: string
  sections?: unknown
  seoTitle?: string
  seoDescription?: string
  status?: "draft" | "published"
  showInNav?: boolean
  navLabel?: string
  sortOrder?: number
}

function snapshotOf(row: Page): Record<string, unknown> {
  return JSON.parse(JSON.stringify(row)) as Record<string, unknown>
}

function revalidatePublic(slug?: string) {
  revalidatePath("/", "layout")
  revalidatePath("/")
  if (slug) revalidatePath(`/${slug}`)
}

export async function savePage(input: PageInput): Promise<PageResult> {
  const user = await requireAdmin()
  if (!input.title?.trim()) return { ok: false, error: "Page title is required." }

  const status = input.status === "published" ? "published" : "draft"
  const sections = cleanSections(input.sections)
  const slug = await uniqueSlug(
    input.slug?.trim() ? slugify(input.slug) : slugify(input.title),
    input.id,
  )
  if (RESERVED_SLUGS.has(slugify(input.slug ?? ""))) {
    return {
      ok: false,
      error: "That URL is reserved by the website. Choose a different page URL.",
    }
  }

  const values = {
    title: input.title.trim().slice(0, 220),
    slug,
    excerpt: str(input.excerpt, 500) ?? null,
    coverImage: str(input.coverImage, 2000) ?? null,
    sections,
    seoTitle: str(input.seoTitle, 220) ?? null,
    seoDescription: str(input.seoDescription, 400) ?? null,
    status,
    showInNav: Boolean(input.showInNav),
    navLabel: str(input.navLabel, 80) ?? null,
    sortOrder: Number.isFinite(input.sortOrder) ? Math.trunc(input.sortOrder as number) : 0,
    updatedById: user.id,
    updatedByName: user.name,
    updatedAt: new Date(),
  }

  try {
    if (input.id) {
      const [existing] = await db.select().from(page).where(eq(page.id, input.id)).limit(1)
      if (!existing) return { ok: false, error: "Page not found." }
      const [row] = await db
        .update(page)
        .set({
          ...values,
          publishedAt: status === "published" ? existing.publishedAt ?? new Date() : existing.publishedAt,
        })
        .where(eq(page.id, input.id))
        .returning()
      await createRevision({
        entityType: "page",
        entityId: row.id,
        label: row.title,
        snapshot: snapshotOf(row),
        note: status === "published" ? "Published version saved" : "Saved as draft",
        user,
      })
      await logActivity({
        user,
        action: "page.save",
        entityType: "page",
        entityId: row.id,
        summary: `${user.name} updated page "${row.title}" (${status})`,
      })
      revalidatePublic(existing.slug)
      revalidatePublic(row.slug)
      return { ok: true, id: row.id, slug: row.slug }
    }

    const [row] = await db
      .insert(page)
      .values({
        ...values,
        authorId: user.id,
        authorName: user.name,
        publishedAt: status === "published" ? new Date() : null,
      })
      .returning()
    await createRevision({
      entityType: "page",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note: `Created as ${status}`,
      user,
    })
    await logActivity({
      user,
      action: "page.create",
      entityType: "page",
      entityId: row.id,
      summary: `${user.name} created page "${row.title}" (${status})`,
    })
    revalidatePublic(row.slug)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] savePage failed:", err)
    return { ok: false, error: "Could not save this page. Please try again." }
  }
}

export async function setPageStatus(id: number, status: "draft" | "published") {
  const user = await requireAdmin()
  const [existing] = await db.select().from(page).where(eq(page.id, id)).limit(1)
  if (!existing) return { ok: false as const, error: "Page not found." }
  const [row] = await db
    .update(page)
    .set({
      status,
      publishedAt: status === "published" ? existing.publishedAt ?? new Date() : existing.publishedAt,
      updatedById: user.id,
      updatedByName: user.name,
      updatedAt: new Date(),
    })
    .where(eq(page.id, id))
    .returning()
  await createRevision({
    entityType: "page",
    entityId: row.id,
    label: row.title,
    snapshot: snapshotOf(row),
    note: status === "published" ? "Published" : "Unpublished (draft)",
    user,
  })
  await logActivity({
    user,
    action: "page.status",
    entityType: "page",
    entityId: row.id,
    summary: `${user.name} ${status === "published" ? "published" : "unpublished"} page "${row.title}"`,
  })
  revalidatePublic(row.slug)
  return { ok: true as const }
}

export async function deletePage(id: number): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAdmin()
  const [existing] = await db.select().from(page).where(eq(page.id, id)).limit(1)
  if (!existing) return { ok: false, error: "Page not found." }
  await createRevision({
    entityType: "page",
    entityId: existing.id,
    label: existing.title,
    snapshot: snapshotOf(existing),
    note: "Snapshot before deletion",
    user,
  })
  await db.delete(page).where(eq(page.id, id))
  await logActivity({
    user,
    action: "page.delete",
    entityType: "page",
    entityId: id,
    summary: `${user.name} deleted page "${existing.title}"`,
  })
  revalidatePublic(existing.slug)
  return { ok: true }
}

export async function listPages(): Promise<Page[]> {
  await requireAdmin()
  return db.select().from(page).orderBy(desc(page.updatedAt)).limit(200)
}

export async function getPageById(id: number): Promise<Page | null> {
  await requireAdmin()
  const [row] = await db.select().from(page).where(eq(page.id, id)).limit(1)
  return row ?? null
}

/** Any signed-in administrator can preview a page in any status. */
export async function getPageForPreview(id: number): Promise<Page | null> {
  const user = await requireAdmin()
  void user
  const [row] = await db.select().from(page).where(eq(page.id, id)).limit(1)
  return row ?? null
}

export async function listPageRevisions(pageId: number) {
  await requireAdmin()
  return listRevisions("page", pageId, 30)
}

export async function restorePageRevision(revisionId: number): Promise<PageResult> {
  const user = await requireAdmin()
  try {
    const rev = await getRevision(revisionId)
    if (!rev || rev.entityType !== "page") return { ok: false, error: "Revision not found." }
    const snap = rev.snapshot as Record<string, unknown>
    const targetId = Number(rev.entityId)
    const [current] = await db.select().from(page).where(eq(page.id, targetId)).limit(1)
    if (!current) return { ok: false, error: "The original page no longer exists." }

    await createRevision({
      entityType: "page",
      entityId: current.id,
      label: current.title,
      snapshot: snapshotOf(current),
      note: `Replaced when restoring revision #${revisionId}`,
      user,
    })

    const status = snap.status === "published" ? "published" : "draft"
    const slug = await uniqueSlug(typeof snap.slug === "string" ? snap.slug : current.slug, current.id)
    const [row] = await db
      .update(page)
      .set({
        title: typeof snap.title === "string" ? snap.title : current.title,
        slug,
        excerpt: typeof snap.excerpt === "string" ? snap.excerpt : null,
        coverImage: typeof snap.coverImage === "string" ? snap.coverImage : null,
        sections: cleanSections(snap.sections),
        seoTitle: typeof snap.seoTitle === "string" ? snap.seoTitle : null,
        seoDescription: typeof snap.seoDescription === "string" ? snap.seoDescription : null,
        status,
        showInNav: Boolean(snap.showInNav),
        navLabel: typeof snap.navLabel === "string" ? snap.navLabel : null,
        sortOrder: typeof snap.sortOrder === "number" ? snap.sortOrder : 0,
        publishedAt:
          status === "published"
            ? new Date(String(snap.publishedAt ?? new Date().toISOString()))
            : current.publishedAt,
        updatedById: user.id,
        updatedByName: user.name,
        updatedAt: new Date(),
      })
      .where(eq(page.id, current.id))
      .returning()

    await createRevision({
      entityType: "page",
      entityId: row.id,
      label: row.title,
      snapshot: snapshotOf(row),
      note: `Restored from revision #${revisionId}`,
      user,
    })
    await logActivity({
      user,
      action: "page.restore",
      entityType: "page",
      entityId: row.id,
      summary: `${user.name} restored page "${row.title}" to an earlier version`,
    })
    revalidatePublic(row.slug)
    return { ok: true, id: row.id, slug: row.slug }
  } catch (err) {
    console.log("[v0] restorePageRevision failed:", err)
    return { ok: false, error: "Could not restore this revision." }
  }
}
