import "server-only"
import { db } from "@/lib/db"
import { navItem, socialLink, page } from "@/lib/db/schema"
import { and, asc, eq } from "drizzle-orm"

export const DEFAULT_NAV: Record<"header" | "footer", { label: string; href: string }[]> = {
  header: [
    { label: "About", href: "#about" },
    { label: "Mission", href: "#mission" },
    { label: "Leadership", href: "#leadership" },
    { label: "Programs", href: "#programs" },
    { label: "Media", href: "#media" },
    { label: "Gallery", href: "#gallery" },
    { label: "Donate", href: "#donate" },
    { label: "Contact", href: "#contact" },
  ],
  footer: [
    { label: "About", href: "#about" },
    { label: "Mission", href: "#mission" },
    { label: "Leadership", href: "#leadership" },
    { label: "Programs", href: "#programs" },
    { label: "Media", href: "#media" },
    { label: "Donate", href: "#donate" },
    { label: "Contact", href: "#contact" },
  ],
}

export const DEFAULT_SOCIAL = [
  { platform: "Facebook", url: "https://facebook.com/OjuImoleMedia" },
  { platform: "TikTok", url: "https://tiktok.com/@ojuimolemedia" },
  { platform: "Instagram", url: "https://instagram.com/ojuimolemedia" },
]

export type NavLink = { label: string; href: string }

/**
 * Navigation links for the public header/footer: admin-managed items plus any
 * published custom pages marked "show in navigation".
 */
export async function getNavLinks(location: "header" | "footer"): Promise<NavLink[]> {
  try {
    const rows = await db
      .select({ label: navItem.label, href: navItem.href })
      .from(navItem)
      .where(and(eq(navItem.location, location), eq(navItem.visible, true)))
      .orderBy(asc(navItem.sortOrder), asc(navItem.id))

    const pages = await db
      .select({ title: page.title, slug: page.slug, navLabel: page.navLabel })
      .from(page)
      .where(and(eq(page.status, "published"), eq(page.showInNav, true)))
      .orderBy(asc(page.sortOrder), asc(page.title))

    const base = rows.length > 0 ? rows : DEFAULT_NAV[location]
    // On interior pages the homepage anchors need a leading "/".
    const pageLinks: NavLink[] = pages.map((p) => ({
      label: p.navLabel || p.title,
      href: `/${p.slug}`,
    }))
    if (location === "header") {
      return [...pageLinks.slice(0, 2), ...base, ...pageLinks.slice(2)]
    }
    return [...base, ...pageLinks]
  } catch (err) {
    console.log("[v0] getNavLinks failed:", err)
    return DEFAULT_NAV[location]
  }
}

export async function getSocialLinks(): Promise<NavLink[]> {
  try {
    const rows = await db
      .select({ platform: socialLink.platform, url: socialLink.url })
      .from(socialLink)
      .where(eq(socialLink.visible, true))
      .orderBy(asc(socialLink.sortOrder), asc(socialLink.id))
    if (rows.length === 0) return DEFAULT_SOCIAL.map((s) => ({ label: s.platform, href: s.url }))
    return rows.map((r) => ({ label: r.platform, href: r.url }))
  } catch (err) {
    console.log("[v0] getSocialLinks failed:", err)
    return DEFAULT_SOCIAL.map((s) => ({ label: s.platform, href: s.url }))
  }
}

/** Anchor links on the homepage vs. interior pages (prefixes "#" with "/"). */
export function resolveNavHref(href: string, onHomePage: boolean): string {
  if (onHomePage && href.startsWith("#")) return href
  if (!onHomePage && href.startsWith("#")) return `/${href}`
  return href
}
