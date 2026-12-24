"use server"

import { db } from "@/lib/db"
import { content, media, page, siteContent, type Media } from "@/lib/db/schema"
import { SITE_CONTENT_FIELDS } from "@/lib/site-content-registry"
import { requireUser } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { and, desc, eq, ilike, or, sql } from "drizzle-orm"
import { del } from "@vercel/blob"
import { revalidatePath } from "next/cache"

export type SaveMediaInput = {
  url: string
  kind: "image" | "video" | "audio" | "document" | "embed"
  filename?: string
  title?: string
  alt?: string
  caption?: string
  description?: string
  credit?: string
  folder?: string
  tags?: string[]
  contentType?: string
  size?: number
  pathname?: string
}

const KINDS = new Set(["image", "video", "audio", "document", "embed"])

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null
  const v = value.trim()
  return v ? v.slice(0, max) : null
}

function cleanFolder(value: unknown): string {
  const v = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : ""
  return (v || "General").slice(0, 60)
}

function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 25)
}

function isSafeMediaUrl(value: string): boolean {
  if (!value) return false
  if (value.startsWith("/") && !value.startsWith("//")) return true
  try {
    const u = new URL(value)
    return u.protocol === "https:" || u.protocol === "http:"
  } catch {
    return false
  }
}

export async function saveMedia(input: SaveMediaInput) {
  const user = await requireUser()
  if (!isSafeMediaUrl(input.url)) throw new Error("Invalid media address")
  const kind = KINDS.has(input.kind) ? input.kind : "image"

  const [row] = await db
    .insert(media)
    .values({
      url: input.url,
      kind,
      filename: cleanText(input.filename, 240),
      title: cleanText(input.title, 200),
      alt: cleanText(input.alt, 300),
      caption: cleanText(input.caption, 400),
      description: cleanText(input.description, 2000),
      credit: cleanText(input.credit, 200),
      folder: cleanFolder(input.folder),
      tags: cleanTags(input.tags),
      contentType: cleanText(input.contentType, 120),
      size: typeof input.size === "number" && Number.isFinite(input.size) ? Math.round(input.size) : null,
      pathname: cleanText(input.pathname, 500),
      uploadedById: user.id,
    })
    .returning()

  await logActivity({
    user,
    action: "media.upload",
    entityType: "media",
    entityId: row.id,
    summary: `${user.name} added ${kind} "${row.title ?? row.filename ?? row.id}" to the media library`,
  })
  revalidatePath("/admin/dashboard/media")
  return { ok: true as const, media: row }
}

export async function listMedia(
  opts: { kind?: string; search?: string; folder?: string } = {},
): Promise<Media[]> {
  await requireUser()
  const conditions = []
  if (opts.kind && opts.kind !== "all") conditions.push(eq(media.kind, opts.kind))
  if (opts.folder && opts.folder !== "all") conditions.push(eq(media.folder, opts.folder))
  if (opts.search?.trim()) {
    const q = `%${opts.search.trim()}%`
    conditions.push(
      or(
        ilike(media.title, q),
        ilike(media.filename, q),
        ilike(media.alt, q),
        ilike(media.caption, q),
        ilike(media.credit, q),
        ilike(media.folder, q),
        sql`${media.tags}::text ilike ${q}`,
      ),
    )
  }
  return db
    .select()
    .from(media)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(media.createdAt))
    .limit(400)
}

export async function listMediaFolders(): Promise<string[]> {
  await requireUser()
  const rows = await db
    .selectDistinct({ folder: media.folder })
    .from(media)
    .orderBy(media.folder)
  const folders = rows.map((r) => r.folder).filter(Boolean)
  return folders.includes("General") ? folders : ["General", ...folders]
}

export type MediaPatch = {
  title?: string
  alt?: string
  caption?: string
  description?: string
  credit?: string
  folder?: string
  tags?: string[]
}

export async function updateMedia(id: number, patch: MediaPatch) {
  const user = await requireUser()
  await db
    .update(media)
    .set({
      ...(patch.title !== undefined ? { title: cleanText(patch.title, 200) } : {}),
      ...(patch.alt !== undefined ? { alt: cleanText(patch.alt, 300) } : {}),
      ...(patch.caption !== undefined ? { caption: cleanText(patch.caption, 400) } : {}),
      ...(patch.description !== undefined ? { description: cleanText(patch.description, 2000) } : {}),
      ...(patch.credit !== undefined ? { credit: cleanText(patch.credit, 200) } : {}),
      ...(patch.folder !== undefined ? { folder: cleanFolder(patch.folder) } : {}),
      ...(patch.tags !== undefined ? { tags: cleanTags(patch.tags) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(media.id, id))
  await logActivity({
    user,
    action: "media.update",
    entityType: "media",
    entityId: id,
    summary: `${user.name} updated media item #${id}`,
  })
  revalidatePath("/admin/dashboard/media")
  return { ok: true as const }
}

/** Replace the file behind a library item while keeping its details and folder. */
export async function replaceMediaFile(input: {
  id: number
  url: string
  pathname?: string
  filename?: string
  contentType?: string
  size?: number
}) {
  const user = await requireUser()
  if (!isSafeMediaUrl(input.url)) {
    return { ok: false as const, error: "Invalid file address." }
  }
  const [existing] = await db.select().from(media).where(eq(media.id, input.id)).limit(1)
  if (!existing) return { ok: false as const, error: "Media item not found." }
  if (existing.kind === "embed") {
    return { ok: false as const, error: "Video links cannot be replaced with a file." }
  }

  const [row] = await db
    .update(media)
    .set({
      url: input.url,
      pathname: cleanText(input.pathname, 500) ?? existing.pathname,
      filename: cleanText(input.filename, 240) ?? existing.filename,
      contentType: cleanText(input.contentType, 120) ?? existing.contentType,
      size: typeof input.size === "number" ? Math.round(input.size) : existing.size,
      updatedAt: new Date(),
    })
    .where(eq(media.id, input.id))
    .returning()

  // Point every CMS reference at the new file so replacing a photograph
  // updates the public site everywhere it is used, including fields that were
  // still relying on the original /images/... default.
  const previousUrl = existing.url
  if (previousUrl !== input.url) {
    const patch = { value: input.url, updatedAt: new Date(), updatedById: user.id, updatedByName: user.name }

    await db.update(siteContent).set(patch).where(eq(siteContent.value, previousUrl))

    for (const field of SITE_CONTENT_FIELDS) {
      if (field.type !== "image" || field.default !== previousUrl) continue
      await db
        .insert(siteContent)
        .values({ key: field.key, type: "image", ...patch })
        .onConflictDoUpdate({ target: siteContent.key, set: patch })
    }

    const contentPatch = { updatedAt: new Date(), updatedById: user.id, updatedByName: user.name }
    for (const column of [
      content.coverImage,
      content.socialImage,
      content.videoUrl,
      content.audioUrl,
      content.documentUrl,
    ] as const) {
      await db.update(content).set({ ...contentPatch, [column.name]: input.url }).where(eq(column, previousUrl))
    }
    await db.update(page).set({ ...contentPatch, coverImage: input.url }).where(eq(page.coverImage, previousUrl))

    // Galleries, page sections and rich-text bodies keep URLs inside JSON/HTML.
    const like = `%${previousUrl}%`
    await db.execute(
      sql`UPDATE content SET gallery = replace(gallery::text, ${previousUrl}, ${input.url})::jsonb, "updatedAt" = now() WHERE gallery::text LIKE ${like}`,
    )
    await db.execute(
      sql`UPDATE content SET body = replace(body, ${previousUrl}, ${input.url}), "updatedAt" = now() WHERE body LIKE ${like}`,
    )
    await db.execute(
      sql`UPDATE page SET sections = replace(sections::text, ${previousUrl}, ${input.url})::jsonb, "updatedAt" = now() WHERE sections::text LIKE ${like}`,
    )
  }

  // Remove the superseded blob once the record and its references point at the new file.
  if (previousUrl && previousUrl !== input.url && previousUrl.includes(".public.blob.vercel-storage.com")) {
    try {
      await del(previousUrl)
    } catch (err) {
      console.log("[v0] blob delete during replace failed:", err)
    }
  }

  await logActivity({
    user,
    action: "media.replace",
    entityType: "media",
    entityId: row.id,
    summary: `${user.name} replaced the file for "${row.title ?? row.filename ?? row.id}"`,
  })
  revalidatePath("/admin/dashboard/media")
  revalidatePath("/", "layout")
  return { ok: true as const, media: row }
}

/** Register a YouTube/Vimeo video link in the library (no file upload). */
export async function createEmbedMedia(input: {
  url: string
  title?: string
  description?: string
  folder?: string
}): Promise<{ ok: true; media: Media } | { ok: false; error: string }> {
  const user = await requireUser()
  const url = input.url.trim()
  const isYoutube = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)[\w-]{11}/.test(url)
  const isVimeo = /vimeo\.com\/(?:video\/)?\d+/.test(url)
  if (!isYoutube && !isVimeo) {
    return { ok: false, error: "Paste a valid YouTube or Vimeo video link." }
  }
  const [row] = await db
    .insert(media)
    .values({
      url,
      kind: "embed",
      title: cleanText(input.title, 200) ?? "Video embed",
      description: cleanText(input.description, 2000),
      folder: cleanFolder(input.folder),
      contentType: isYoutube ? "video/youtube" : "video/vimeo",
      uploadedById: user.id,
    })
    .returning()
  await logActivity({
    user,
    action: "media.upload",
    entityType: "media",
    entityId: row.id,
    summary: `${user.name} added video embed "${row.title}" to the media library`,
  })
  revalidatePath("/admin/dashboard/media")
  return { ok: true, media: row }
}

export async function deleteMedia(id: number) {
  const user = await requireUser()
  if (!user.isAdmin && !user.canDelete) {
    return { ok: false as const, error: "You do not have permission to delete media." }
  }
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1)
  if (row?.url && row.kind !== "embed") {
    try {
      await del(row.url)
    } catch (err) {
      console.log("[v0] blob delete error:", err)
    }
  }
  await db.delete(media).where(eq(media.id, id))
  await logActivity({
    user,
    action: "media.delete",
    entityType: "media",
    entityId: id,
    summary: `${user.name} deleted media "${row?.title ?? row?.filename ?? id}"`,
  })
  revalidatePath("/admin/dashboard/media")
  return { ok: true as const }
}
