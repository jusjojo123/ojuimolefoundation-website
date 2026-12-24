"use server"

import { db } from "@/lib/db"
import { siteContent } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { getCurrentUser } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { createRevision } from "@/lib/revisions"
import {
  SITE_CONTENT_FIELDS,
  isRegisteredSiteKey,
  siteField,
} from "@/lib/site-content-registry"
import { revalidatePath } from "next/cache"

type Result = { ok: true } | { ok: false; error: string }

const MAX_LEN = 20000
const ALLOWED_TYPES = new Set(["text", "richtext", "image"])

function isSafeUrl(value: string): boolean {
  const v = value.trim()
  if (!v) return true
  if (v.startsWith("/")) return !v.startsWith("//")
  try {
    const u = new URL(v)
    return u.protocol === "https:" || u.protocol === "http:"
  } catch {
    return false
  }
}

function validateValue(type: string, value: string): string | null {
  if (typeof value !== "string") return "Invalid value."
  if (value.length > MAX_LEN) return "This text is too long."
  if (type === "image" && value && !isSafeUrl(value)) {
    return "Image addresses must be a web link or a path starting with /."
  }
  return null
}

/** Inline editing on the public site (Administrators and Super Admins only). */
export async function saveSiteContent(
  key: string,
  type: string,
  value: string,
): Promise<Result> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.isAdmin) return { ok: false, error: "Only administrators can edit website content." }

  if (!key || typeof key !== "string" || key.length > 200) {
    return { ok: false, error: "Invalid key." }
  }
  if (!ALLOWED_TYPES.has(type)) return { ok: false, error: "Invalid content type." }
  if (!isRegisteredSiteKey(key)) {
    return { ok: false, error: "This field is not part of the editable website content." }
  }
  const problem = validateValue(type, value)
  if (problem) return { ok: false, error: problem }

  const now = new Date()
  const [previous] = await db.select().from(siteContent).where(eq(siteContent.key, key)).limit(1)
  if (previous) {
    await createRevision({
      entityType: "site_content",
      entityId: key,
      label: siteField(key)?.label ?? key,
      snapshot: { key, type: previous.type, value: previous.value },
      note: "Previous value",
      user,
    })
  }

  await db
    .insert(siteContent)
    .values({
      key,
      type,
      value,
      updatedById: user.id,
      updatedByName: user.name,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: siteContent.key,
      set: { type, value, updatedById: user.id, updatedByName: user.name, updatedAt: now },
    })

  await logActivity({
    user,
    action: "site_content.save",
    entityType: "site_content",
    entityId: key,
    summary: `${user.name} updated website content: ${siteField(key)?.label ?? key}`,
  })

  revalidatePath("/", "layout")
  return { ok: true }
}

/** Remove an override so the site falls back to its default copy. */
export async function resetSiteContent(key: string): Promise<Result> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.isAdmin) return { ok: false, error: "Only administrators can edit website content." }

  const [previous] = await db.select().from(siteContent).where(eq(siteContent.key, key)).limit(1)
  if (previous) {
    await createRevision({
      entityType: "site_content",
      entityId: key,
      label: siteField(key)?.label ?? key,
      snapshot: { key, type: previous.type, value: previous.value },
      note: "Value before reset",
      user,
    })
  }
  await db.delete(siteContent).where(eq(siteContent.key, key))
  await logActivity({
    user,
    action: "site_content.reset",
    entityType: "site_content",
    entityId: key,
    summary: `${user.name} reset website content to default: ${siteField(key)?.label ?? key}`,
  })
  revalidatePath("/", "layout")
  return { ok: true }
}

/**
 * Save many fields at once from the Website Content screen. Only registered
 * keys are accepted and each value is validated on the server.
 */
export async function saveSiteContentBatch(
  entries: { key: string; value: string }[],
): Promise<{ ok: true; saved: number } | { ok: false; error: string }> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }
  if (!user.isAdmin) return { ok: false, error: "Only administrators can edit website content." }
  if (!Array.isArray(entries) || entries.length === 0) {
    return { ok: false, error: "Nothing to save." }
  }
  if (entries.length > SITE_CONTENT_FIELDS.length + 20) {
    return { ok: false, error: "Too many fields submitted at once." }
  }

  const clean: { key: string; value: string; type: string }[] = []
  for (const entry of entries) {
    if (!entry || typeof entry.key !== "string" || typeof entry.value !== "string") continue
    if (!isRegisteredSiteKey(entry.key)) continue
    const field = siteField(entry.key)
    if (!field) continue
    const type = field.type === "image" ? "image" : field.type === "textarea" ? "text" : "text"
    const problem = validateValue(type, entry.value)
    if (problem) return { ok: false, error: `${field.label}: ${problem}` }
    clean.push({ key: entry.key, value: entry.value, type })
  }
  if (clean.length === 0) return { ok: false, error: "Nothing to save." }

  const now = new Date()
  const existing = await db.select().from(siteContent)
  const previousMap = new Map(existing.map((row) => [row.key, row]))

  for (const item of clean) {
    const previous = previousMap.get(item.key)
    if (previous && previous.value !== item.value) {
      await createRevision({
        entityType: "site_content",
        entityId: item.key,
        label: siteField(item.key)?.label ?? item.key,
        snapshot: { key: item.key, type: previous.type, value: previous.value },
        note: "Previous value",
        user,
      })
    }
    await db
      .insert(siteContent)
      .values({
        key: item.key,
        type: item.type,
        value: item.value,
        updatedById: user.id,
        updatedByName: user.name,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: siteContent.key,
        set: { type: item.type, value: item.value, updatedById: user.id, updatedByName: user.name, updatedAt: now },
      })
  }

  const changed = clean.filter((c) => (previousMap.get(c.key)?.value ?? "") !== c.value)
  await logActivity({
    user,
    action: "site_content.save",
    entityType: "site_content",
    summary: `${user.name} updated ${changed.length} website content field${changed.length === 1 ? "" : "s"}`,
  })

  revalidatePath("/", "layout")
  return { ok: true, saved: clean.length }
}

export type SiteContentRow = {
  key: string
  value: string
  updatedByName: string | null
  updatedAt: Date
}

/** Saved overrides for the admin Website Content screen. */
export async function listSiteContentOverrides(): Promise<SiteContentRow[]> {
  const user = await getCurrentUser()
  if (!user?.isAdmin) return []
  const rows = await db.select().from(siteContent)
  return rows.map((r) => ({
    key: r.key,
    value: r.value,
    updatedByName: r.updatedByName,
    updatedAt: r.updatedAt,
  }))
}
