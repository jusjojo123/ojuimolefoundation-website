import "server-only"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user as userTable } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

export type Role = "super_admin" | "admin" | "editor"

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: Role
  /** Super Admin: full control incl. managing users, roles and backups. */
  isSuperAdmin: boolean
  /** Administrator or Super Admin: content, media, site content, appearance. */
  isAdmin: boolean
  /** Whether this user may publish/unpublish/schedule/archive content. */
  canPublish: boolean
  /** Whether this user may delete content. */
  canDelete: boolean
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Administrator",
  editor: "Editor",
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: "Full access, including managing administrators, roles, recovery links and backups.",
  admin: "Manage content, media library, website content, navigation, appearance and activity.",
  editor: "Create and edit content and use the media library. Publishing depends on granted permissions.",
}

function normalizeRole(value: unknown): Role {
  return value === "super_admin" || value === "admin" || value === "editor" ? value : "editor"
}

/** Returns the current session user, or null if not signed in / deactivated. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null
  const u = session.user as typeof session.user & { role?: string }

  // Fetch role + permission flags fresh from the DB so admin changes take
  // effect immediately without waiting for a new session.
  const [row] = await db
    .select({
      role: userTable.role,
      canPublish: userTable.canPublish,
      canDelete: userTable.canDelete,
      isActive: userTable.isActive,
    })
    .from(userTable)
    .where(eq(userTable.id, u.id))
    .limit(1)

  // A deactivated (un-approved) account has no admin access at all.
  if (row && row.isActive === false) return null

  const role = normalizeRole(row?.role ?? u.role)
  const isSuperAdmin = role === "super_admin"
  const isAdmin = isSuperAdmin || role === "admin"

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role,
    isSuperAdmin,
    isAdmin,
    canPublish: isAdmin || (row?.canPublish ?? false),
    canDelete: isAdmin || (row?.canDelete ?? false),
  }
}

/** Requires any signed-in admin/editor. Redirects to /admin if not. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/admin")
  return user
}

/** Requires an Administrator or Super Admin. Editors are sent to the dashboard. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser()
  if (!user.isAdmin) redirect("/admin/dashboard")
  return user
}

/** Requires a Super Admin. Other roles are sent to the dashboard. */
export async function requireSuperAdmin(): Promise<CurrentUser> {
  const user = await requireUser()
  if (!user.isSuperAdmin) redirect("/admin/dashboard")
  return user
}
