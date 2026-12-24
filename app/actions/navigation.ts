"use server"

import { db } from "@/lib/db"
import { navItem, socialLink } from "@/lib/db/schema"
import { requireAdmin } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { asc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"

type NavInput = { label: string; href: string; visible?: boolean }
type SocialInput = { platform: string; url: string; visible?: boolean }

function safeHref(href: string): string | null {
  const v = href.trim()
  if (!v || v.length > 500) return null
  if (v.startsWith("/") && !v.startsWith("//")) return v
  if (v.startsWith("#")) return v
  if (/^https?:\/\//i.test(v)) return v
  if (/^mailto:[^\s]+$/i.test(v) || /^tel:[+0-9()\-\s]+$/i.test(v)) return v
  return null
}

function safeUrl(url: string): string | null {
  const v = url.trim()
  if (!v || v.length > 500) return null
  return /^https?:\/\//i.test(v) ? v : null
}

export async function saveNavLinks(
  location: "header" | "footer",
  items: NavInput[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin()
  if (location !== "header" && location !== "footer") {
    return { ok: false, error: "Invalid menu location." }
  }
  if (!Array.isArray(items) || items.length > 40) {
    return { ok: false, error: "Invalid menu." }
  }

  const clean: { label: string; href: string; visible: boolean }[] = []
  for (const item of items) {
    const label = typeof item?.label === "string" ? item.label.trim().slice(0, 80) : ""
    const href = typeof item?.href === "string" ? safeHref(item.href) : null
    if (!label || !href) {
      return {
        ok: false,
        error: `Each menu item needs a label and a valid link (starting with /, #, or https://). Check "${label || "untitled"}".`,
      }
    }
    clean.push({ label, href, visible: item.visible !== false })
  }

  try {
    await db.delete(navItem).where(eq(navItem.location, location))
    if (clean.length > 0) {
      await db.insert(navItem).values(
        clean.map((item, index) => ({
          location,
          label: item.label,
          href: item.href,
          visible: item.visible,
          sortOrder: index,
        })),
      )
    }
    await logActivity({
      user,
      action: "navigation.save",
      entityType: "navigation",
      entityId: location,
      summary: `${user.name} updated the ${location} navigation menu`,
    })
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (err) {
    console.log("[v0] saveNavLinks failed:", err)
    return { ok: false, error: "Could not save the menu. Please try again." }
  }
}

export async function saveSocialLinks(
  items: SocialInput[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin()
  if (!Array.isArray(items) || items.length > 20) {
    return { ok: false, error: "Invalid list." }
  }
  const clean: { platform: string; url: string; visible: boolean }[] = []
  for (const item of items) {
    const platform = typeof item?.platform === "string" ? item.platform.trim().slice(0, 60) : ""
    const url = typeof item?.url === "string" ? safeUrl(item.url) : null
    if (!platform || !url) {
      return {
        ok: false,
        error: `Each social link needs a name and a full https:// web address. Check "${platform || "untitled"}".`,
      }
    }
    clean.push({ platform, url, visible: item.visible !== false })
  }
  try {
    await db.delete(socialLink)
    if (clean.length > 0) {
      await db.insert(socialLink).values(
        clean.map((item, index) => ({
          platform: item.platform,
          url: item.url,
          visible: item.visible,
          sortOrder: index,
        })),
      )
    }
    await logActivity({
      user,
      action: "social.save",
      entityType: "social",
      summary: `${user.name} updated social media links`,
    })
    revalidatePath("/", "layout")
    return { ok: true }
  } catch (err) {
    console.log("[v0] saveSocialLinks failed:", err)
    return { ok: false, error: "Could not save social links. Please try again." }
  }
}

export async function listNavigationAdmin() {
  await requireAdmin()
  const [header, footer, social] = await Promise.all([
    db.select().from(navItem).where(eq(navItem.location, "header")).orderBy(asc(navItem.sortOrder), asc(navItem.id)),
    db.select().from(navItem).where(eq(navItem.location, "footer")).orderBy(asc(navItem.sortOrder), asc(navItem.id)),
    db.select().from(socialLink).orderBy(asc(socialLink.sortOrder), asc(socialLink.id)),
  ])
  return { header, footer, social }
}
