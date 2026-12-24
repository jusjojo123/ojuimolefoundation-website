"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

type NavItem = {
  href: string
  label: string
  /** admin = Administrator or Super Admin; super = Super Admin only */
  access?: "admin" | "super"
  section?: string
}

const NAV: NavItem[] = [
  { href: "/admin/dashboard", label: "Overview", section: "Content" },
  { href: "/admin/dashboard/content-list", label: "All Content" },
  { href: "/admin/dashboard/new", label: "New Content" },
  { href: "/admin/dashboard/media", label: "Media Library", section: "Website" },
  { href: "/admin/dashboard/content", label: "Website Content", access: "admin" },
  { href: "/admin/dashboard/appearance", label: "Appearance & Navigation", access: "admin" },
  { href: "/admin/dashboard/pages", label: "Website Pages", access: "admin" },
  { href: "/admin/dashboard/team", label: "Directors / Leadership", access: "admin" },
  { href: "/admin/dashboard/analytics", label: "Analytics", access: "admin", section: "Insights" },
  { href: "/admin/dashboard/newsletter", label: "Newsletter", access: "admin" },
  { href: "/admin/dashboard/activity", label: "Activity Log", access: "admin" },
  { href: "/admin/dashboard/users", label: "Team & Roles", access: "super", section: "Administration" },
  { href: "/admin/dashboard/backups", label: "Backups", access: "super" },
  { href: "/admin/dashboard/account", label: "My Account", section: "Account" },
]

export function DashboardNav({
  role,
  isAdmin,
  isSuperAdmin,
}: {
  role: "super_admin" | "admin" | "editor"
  isAdmin: boolean
  isSuperAdmin: boolean
}) {
  const pathname = usePathname()

  const visible = NAV.filter((item) => {
    if (item.access === "super") return isSuperAdmin
    if (item.access === "admin") return isAdmin
    return true
  })

  return (
    <nav className="flex lg:flex-col gap-1 lg:gap-0.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0" aria-label="Dashboard navigation">
      {visible.map((item, index) => {
        const isActive =
          item.href === "/admin/dashboard"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <div key={item.href} className="contents lg:block">
            {item.section && (
              <p className="hidden lg:block px-4 pt-5 pb-1.5 text-[10px] uppercase tracking-[0.2em] text-cream/30 first:pt-0">
                {item.section}
              </p>
            )}
            <Link
              href={item.href}
              className={`whitespace-nowrap rounded-md px-4 py-2.5 text-sm tracking-wide transition-colors border ${
                isActive
                  ? "bg-gold/15 text-gold border-gold/30"
                  : "text-cream/60 hover:text-cream hover:bg-muted border-transparent"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              {item.label}
            </Link>
            {index === visible.length - 1 && role === "editor" && (
              <span className="sr-only">Signed in as Editor</span>
            )}
          </div>
        )
      })}
    </nav>
  )
}
