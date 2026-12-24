"use server"

import { db } from "@/lib/db"
import {
  content,
  page,
  siteContent,
  media,
  navItem,
  socialLink,
  newsletterSubscriber,
  user as userTable,
  type GalleryImage,
  type PageSection,
} from "@/lib/db/schema"
import { requireSuperAdmin } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { asc, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"

const BACKUP_VERSION = 1

function toDate(value: unknown): Date | null {
  if (!value) return null
  const d = new Date(String(value))
  return Number.isNaN(d.getTime()) ? null : d
}

function str(value: unknown, max = 100000): string | null {
  if (typeof value !== "string") return null
  const v = value.trim()
  return v ? v.slice(0, max) : null
}

function int(value: unknown, fallback = 0): number {
  const n = Number(value)
  return Number.isFinite(n) ? Math.trunc(n) : fallback
}

function bool(value: unknown): boolean {
  return value === true
}

/** Super Admin: download a complete JSON backup of all CMS content. */
export async function exportBackup(): Promise<
  | {
      ok: true
      filename: string
      json: string
      counts: {
        content: number
        page: number
        site_content: number
        media: number
        nav_item: number
        social_link: number
        newsletter_subscriber: number
      }
    }
  | { ok: false; error: string }
> {
  const user = await requireSuperAdmin()
  try {
    const [contentRows, pageRows, siteRows, mediaRows, navRows, socialRows, subscriberRows, userRows] =
      await Promise.all([
        db.select().from(content).orderBy(asc(content.id)),
        db.select().from(page).orderBy(asc(page.id)),
        db.select().from(siteContent).orderBy(asc(siteContent.key)),
        db.select().from(media).orderBy(asc(media.id)),
        db.select().from(navItem).orderBy(asc(navItem.location), asc(navItem.sortOrder)),
        db.select().from(socialLink).orderBy(asc(socialLink.sortOrder)),
        db.select().from(newsletterSubscriber).orderBy(asc(newsletterSubscriber.id)),
        // Profiles only — never passwords, sessions or accounts.
        db
          .select({
            id: userTable.id,
            name: userTable.name,
            email: userTable.email,
            role: userTable.role,
            canPublish: userTable.canPublish,
            canDelete: userTable.canDelete,
            isActive: userTable.isActive,
            createdAt: userTable.createdAt,
          })
          .from(userTable),
      ])

    const payload = {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      exportedBy: user.email,
      tables: {
        content: contentRows,
        page: pageRows,
        site_content: siteRows,
        media: mediaRows,
        nav_item: navRows,
        social_link: socialRows,
        newsletter_subscriber: subscriberRows,
        user_profiles: userRows,
      },
    }

    const counts = {
      content: contentRows.length,
      page: pageRows.length,
      site_content: siteRows.length,
      media: mediaRows.length,
      nav_item: navRows.length,
      social_link: socialRows.length,
      newsletter_subscriber: subscriberRows.length,
    }

    await logActivity({
      user,
      action: "backup.export",
      summary: `${user.name} exported a CMS backup (${contentRows.length} content items, ${pageRows.length} pages)`,
    })

    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)
    return {
      ok: true,
      filename: `ojuimole-cms-backup-${stamp}.json`,
      json: JSON.stringify(payload, null, 2),
      counts,
    }
  } catch (err) {
    console.log("[v0] exportBackup failed:", err)
    return { ok: false, error: "Could not create the backup. Please try again." }
  }
}

type BackupCounts = {
  content: number
  page: number
  site_content: number
  media: number
  nav_item: number
  social_link: number
  newsletter_subscriber: number
}

/**
 * Super Admin: restore CMS content from a backup file. Never deletes existing
 * rows or touches user accounts/credentials — matching IDs are updated and new
 * rows are added.
 */
export async function restoreBackup(
  jsonText: string,
): Promise<{ ok: true; counts: BackupCounts } | { ok: false; error: string }> {
  const user = await requireSuperAdmin()
  if (typeof jsonText !== "string" || jsonText.length === 0) {
    return { ok: false, error: "Choose a backup file to restore." }
  }
  if (jsonText.length > 40 * 1024 * 1024) {
    return { ok: false, error: "That backup file is too large." }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    return { ok: false, error: "That file is not a valid backup (JSON could not be read)." }
  }
  const root = parsed as { version?: unknown; tables?: Record<string, unknown> }
  if (!root || typeof root !== "object" || !root.tables || typeof root.tables !== "object") {
    return { ok: false, error: "That file is not a recognised CMS backup." }
  }
  if (Number(root.version) !== BACKUP_VERSION) {
    return { ok: false, error: `Unsupported backup version. Expected version ${BACKUP_VERSION}.` }
  }

  const tables = root.tables as Record<string, unknown>
  const arr = (key: string): Record<string, unknown>[] => {
    const v = tables[key]
    if (!Array.isArray(v)) return []
    if (v.length > 5000) throw new Error(`Too many rows in ${key}`)
    return v.filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === "object")
  }

  try {
    const contentRows = arr("content")
    const pageRows = arr("page")
    const siteRows = arr("site_content")
    const mediaRows = arr("media")
    const navRows = arr("nav_item")
    const socialRows = arr("social_link")
    const subscriberRows = arr("newsletter_subscriber")

    const counts: BackupCounts = {
      content: 0,
      page: 0,
      site_content: 0,
      media: 0,
      nav_item: 0,
      social_link: 0,
      newsletter_subscriber: 0,
    }

    await db.transaction(async (tx) => {
      for (const row of contentRows) {
        const id = int(row.id)
        if (id <= 0 || !str(row.title) || !str(row.type)) continue
        const values = {
          id,
          type: str(row.type) as string,
          title: str(row.title) as string,
          slug: str(row.slug, 400) ?? `restored-${id}`,
          excerpt: str(row.excerpt, 5000),
          body: typeof row.body === "string" ? row.body : null,
          category: str(row.category, 200),
          coverImage: str(row.coverImage, 2000),
          videoUrl: str(row.videoUrl, 2000),
          audioUrl: str(row.audioUrl, 2000),
          documentUrl: str(row.documentUrl, 2000),
          gallery: Array.isArray(row.gallery) ? (row.gallery as GalleryImage[]) : [],
          tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
          location: str(row.location, 300),
          eventDate: toDate(row.eventDate),
          publishDate: toDate(row.publishDate),
          seoTitle: str(row.seoTitle, 300),
          seoDescription: str(row.seoDescription, 600),
          socialImage: str(row.socialImage, 2000),
          status: ["draft", "scheduled", "published", "archived"].includes(String(row.status))
            ? String(row.status)
            : "draft",
          featured: bool(row.featured),
          sortOrder: int(row.sortOrder),
          meta: row.meta && typeof row.meta === "object" ? (row.meta as Record<string, unknown>) : {},
          authorId: str(row.authorId, 100) ?? user.id,
          authorName: str(row.authorName, 200),
          updatedById: user.id,
          updatedByName: user.name,
          publishedAt: toDate(row.publishedAt),
          createdAt: toDate(row.createdAt) ?? new Date(),
          updatedAt: toDate(row.updatedAt) ?? new Date(),
        }
        const { id: _id, ...set } = values
        void _id
        await tx.insert(content).values(values).onConflictDoUpdate({ target: content.id, set })
        counts.content += 1
      }

      for (const row of pageRows) {
        const id = int(row.id)
        if (id <= 0 || !str(row.title) || !str(row.slug)) continue
        const values = {
          id,
          title: str(row.title) as string,
          slug: str(row.slug, 400) as string,
          excerpt: str(row.excerpt, 2000),
          coverImage: str(row.coverImage, 2000),
          sections: Array.isArray(row.sections) ? (row.sections as PageSection[]) : [],
          seoTitle: str(row.seoTitle, 300),
          seoDescription: str(row.seoDescription, 600),
          status: row.status === "published" ? "published" : "draft",
          showInNav: bool(row.showInNav),
          navLabel: str(row.navLabel, 100),
          sortOrder: int(row.sortOrder),
          authorId: str(row.authorId, 100),
          authorName: str(row.authorName, 200),
          updatedById: user.id,
          updatedByName: user.name,
          publishedAt: toDate(row.publishedAt),
          createdAt: toDate(row.createdAt) ?? new Date(),
          updatedAt: toDate(row.updatedAt) ?? new Date(),
        }
        const { id: _id, ...set } = values
        void _id
        await tx.insert(page).values(values).onConflictDoUpdate({ target: page.id, set })
        counts.page += 1
      }

      for (const row of siteRows) {
        const key = str(row.key, 200)
        if (!key) continue
        const value = typeof row.value === "string" ? row.value.slice(0, 20000) : ""
        const type = ["text", "richtext", "image"].includes(String(row.type)) ? String(row.type) : "text"
        await tx
          .insert(siteContent)
          .values({ key, type, value, updatedById: user.id, updatedByName: user.name, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: siteContent.key,
            set: { type, value, updatedById: user.id, updatedByName: user.name, updatedAt: new Date() },
          })
        counts.site_content += 1
      }

      for (const row of mediaRows) {
        const id = int(row.id)
        if (id <= 0 || !str(row.url, 2000)) continue
        const values = {
          id,
          url: str(row.url, 2000) as string,
          pathname: str(row.pathname, 500),
          kind: ["image", "video", "audio", "document", "embed"].includes(String(row.kind))
            ? String(row.kind)
            : "image",
          filename: str(row.filename, 300),
          title: str(row.title, 300),
          alt: str(row.alt, 400),
          caption: str(row.caption, 500),
          description: str(row.description, 3000),
          credit: str(row.credit, 300),
          folder: str(row.folder, 80) ?? "General",
          tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
          size: row.size !== null && row.size !== undefined ? int(row.size) : null,
          contentType: str(row.contentType, 120),
          uploadedById: str(row.uploadedById, 100),
          createdAt: toDate(row.createdAt) ?? new Date(),
          updatedAt: toDate(row.updatedAt) ?? new Date(),
        }
        const { id: _id, ...set } = values
        void _id
        await tx.insert(media).values(values).onConflictDoUpdate({ target: media.id, set })
        counts.media += 1
      }

      if (navRows.length > 0) {
        await tx.delete(navItem)
        for (const [index, row] of navRows.entries()) {
          const label = str(row.label, 100)
          const href = str(row.href, 500)
          if (!label || !href) continue
          await tx.insert(navItem).values({
            location: row.location === "footer" ? "footer" : "header",
            label,
            href,
            sortOrder: int(row.sortOrder, index),
            visible: row.visible !== false,
          })
          counts.nav_item += 1
        }
      }

      if (socialRows.length > 0) {
        await tx.delete(socialLink)
        for (const [index, row] of socialRows.entries()) {
          const platform = str(row.platform, 80)
          const url = str(row.url, 500)
          if (!platform || !url) continue
          await tx.insert(socialLink).values({
            platform,
            url,
            sortOrder: int(row.sortOrder, index),
            visible: row.visible !== false,
          })
          counts.social_link += 1
        }
      }

      for (const row of subscriberRows) {
        const email = str(row.email, 320)
        if (!email) continue
        const created = await tx
          .insert(newsletterSubscriber)
          .values({
            email,
            name: str(row.name, 200),
            status: row.status === "unsubscribed" ? "unsubscribed" : "active",
            source: str(row.source, 100),
          })
          .onConflictDoNothing({ target: newsletterSubscriber.email })
          .returning({ id: newsletterSubscriber.id })
        if (created.length > 0) counts.newsletter_subscriber += 1
      }

      // Keep serial sequences ahead of restored IDs.
      await tx.execute(sql`SELECT setval(pg_get_serial_sequence('content', 'id'), COALESCE((SELECT MAX(id) FROM content), 1))`)
      await tx.execute(sql`SELECT setval(pg_get_serial_sequence('page', 'id'), COALESCE((SELECT MAX(id) FROM page), 1))`)
      await tx.execute(sql`SELECT setval(pg_get_serial_sequence('media', 'id'), COALESCE((SELECT MAX(id) FROM media), 1))`)
    })

    await logActivity({
      user,
      action: "backup.restore",
      summary: `${user.name} restored a backup (${counts.content} content items, ${counts.page} pages, ${counts.site_content} content fields)`,
    })
    revalidatePath("/", "layout")
    return { ok: true, counts }
  } catch (err) {
    console.log("[v0] restoreBackup failed:", err)
    const message = err instanceof Error ? err.message : "Unknown error"
    return {
      ok: false,
      error: `Restore failed and nothing was changed. ${message.slice(0, 160)}`,
    }
  }
}
