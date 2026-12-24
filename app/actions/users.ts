"use server"

import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { user as userTable, session as sessionTable } from "@/lib/db/schema"
import { getCurrentUser, requireSuperAdmin, type Role } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { asc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"

export type SimpleResult = { ok: true } | { ok: false; error: string }

const ROLES: Role[] = ["super_admin", "admin", "editor"]

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isRole(value: unknown): value is Role {
  return value === "super_admin" || value === "admin" || value === "editor"
}

async function countSuperAdmins(excludeUserId?: string): Promise<number> {
  const rows = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.role, "super_admin"))
  return rows.filter((r) => r.id !== excludeUserId).length
}

/**
 * One-time bootstrap: creates the very first Super Admin account. Guarded by
 * ADMIN_SETUP_KEY and refuses to run once any user exists.
 */
export async function createFirstAdmin(input: {
  setupKey: string
  name: string
  email: string
  password: string
}): Promise<SimpleResult> {
  const expected = process.env.ADMIN_SETUP_KEY
  if (!expected) return { ok: false, error: "Setup key is not configured on the server." }
  if (input.setupKey !== expected) return { ok: false, error: "Invalid setup key." }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(userTable)
  if (count > 0) {
    return { ok: false, error: "Setup already completed. An account already exists." }
  }

  if (!input.name?.trim()) return { ok: false, error: "Name is required." }
  if (!validEmail(input.email)) return { ok: false, error: "Enter a valid email." }
  if (input.password.length < 8) return { ok: false, error: "Password must be at least 8 characters." }

  const email = input.email.trim().toLowerCase()
  try {
    await auth.api.signUpEmail({
      body: { name: input.name.trim(), email, password: input.password },
    })
  } catch (err) {
    console.log("[v0] createFirstAdmin signUp failed:", err)
    return { ok: false, error: "Could not create the account. It may already exist." }
  }

  await db
    .update(userTable)
    .set({ role: "super_admin", emailVerified: true, canPublish: true, canDelete: true, updatedAt: new Date() })
    .where(eq(userTable.email, email))

  const [created] = await db
    .select({ id: userTable.id, name: userTable.name, email: userTable.email })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1)
  await logActivity({
    user: created,
    action: "user.setup",
    entityType: "user",
    entityId: created?.id,
    summary: `First Super Admin account created for ${email}`,
  })

  return { ok: true }
}

/** Super Admin only: create an additional Super Admin, Administrator or Editor. */
export async function createUser(input: {
  name: string
  email: string
  password: string
  role: Role
}): Promise<SimpleResult> {
  const current = await requireSuperAdmin()

  if (!input.name?.trim()) return { ok: false, error: "Name is required." }
  if (!validEmail(input.email)) return { ok: false, error: "Enter a valid email." }
  if (input.password.length < 8) return { ok: false, error: "Password must be at least 8 characters." }
  const role: Role = isRole(input.role) ? input.role : "editor"
  const email = input.email.trim().toLowerCase()

  try {
    await auth.api.signUpEmail({
      body: { name: input.name.trim(), email, password: input.password },
    })
  } catch (err) {
    console.log("[v0] createUser signUp failed:", err)
    return { ok: false, error: "Could not create user. The email may already be in use." }
  }

  await db
    .update(userTable)
    .set({
      role,
      emailVerified: true,
      canPublish: role !== "editor",
      canDelete: role !== "editor",
      updatedAt: new Date(),
    })
    .where(eq(userTable.email, email))

  const [created] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1)

  await logActivity({
    user: current,
    action: "user.create",
    entityType: "user",
    entityId: created?.id,
    summary: `${current.name} added ${email} as ${role}`,
  })

  revalidatePath("/admin/dashboard/users")
  return { ok: true }
}

/** Super Admin only: change a user's role. */
export async function updateUserRole(userId: string, role: Role): Promise<SimpleResult> {
  const current = await requireSuperAdmin()
  if (!isRole(role)) return { ok: false, error: "Invalid role." }
  if (userId === current.id) return { ok: false, error: "You cannot change your own role." }

  const [target] = await db
    .select({ role: userTable.role, email: userTable.email, name: userTable.name })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) return { ok: false, error: "User not found." }

  if (target.role === "super_admin" && role !== "super_admin") {
    const remaining = await countSuperAdmins(userId)
    if (remaining === 0) return { ok: false, error: "At least one Super Admin must remain." }
  }

  await db
    .update(userTable)
    .set({
      role,
      // Administrators and Super Admins always keep full content rights.
      ...(role !== "editor" ? { canPublish: true, canDelete: true } : {}),
      updatedAt: new Date(),
    })
    .where(eq(userTable.id, userId))

  await logActivity({
    user: current,
    action: "user.role",
    entityType: "user",
    entityId: userId,
    summary: `${current.name} changed ${target.email} to ${role}`,
  })
  revalidatePath("/admin/dashboard/users")
  return { ok: true }
}

/** Super Admin only: set an editor's publish/delete permission flags. */
export async function updateUserPermissions(
  userId: string,
  perms: { canPublish?: boolean; canDelete?: boolean },
): Promise<SimpleResult> {
  const current = await requireSuperAdmin()

  const [target] = await db
    .select({ role: userTable.role, email: userTable.email })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) return { ok: false, error: "User not found." }
  if (target.role !== "editor") {
    return { ok: false, error: "Administrators and Super Admins always have full content rights." }
  }

  const patch: { canPublish?: boolean; canDelete?: boolean; updatedAt: Date } = { updatedAt: new Date() }
  if (typeof perms.canPublish === "boolean") patch.canPublish = perms.canPublish
  if (typeof perms.canDelete === "boolean") patch.canDelete = perms.canDelete
  if (Object.keys(patch).length === 1) return { ok: true }

  await db.update(userTable).set(patch).where(eq(userTable.id, userId))
  await logActivity({
    user: current,
    action: "user.permissions",
    entityType: "user",
    entityId: userId,
    summary: `${current.name} updated permissions for ${target.email}`,
  })
  revalidatePath("/admin/dashboard/users")
  return { ok: true }
}

/** Super Admin only: activate/deactivate a user. Cannot deactivate yourself or the last Super Admin. */
export async function setUserActive(userId: string, isActive: boolean): Promise<SimpleResult> {
  const current = await requireSuperAdmin()
  if (userId === current.id) return { ok: false, error: "You cannot deactivate your own account." }

  const [target] = await db
    .select({ role: userTable.role, email: userTable.email })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) return { ok: false, error: "User not found." }

  if (!isActive && target.role === "super_admin") {
    const remaining = await countSuperAdmins(userId)
    if (remaining === 0) return { ok: false, error: "Cannot deactivate the last remaining Super Admin." }
  }

  await db.update(userTable).set({ isActive, updatedAt: new Date() }).where(eq(userTable.id, userId))
  // Deactivating also ends any active sessions straight away.
  if (!isActive) {
    await db.delete(sessionTable).where(eq(sessionTable.userId, userId))
  }

  await logActivity({
    user: current,
    action: isActive ? "user.activate" : "user.deactivate",
    entityType: "user",
    entityId: userId,
    summary: `${current.name} ${isActive ? "activated" : "deactivated"} ${target.email}`,
  })
  revalidatePath("/admin/dashboard/users")
  return { ok: true }
}

/** Super Admin only: delete a user. Cannot delete yourself or the last Super Admin. */
export async function deleteUser(userId: string): Promise<SimpleResult> {
  const current = await requireSuperAdmin()
  if (userId === current.id) return { ok: false, error: "You cannot remove your own account." }

  const [target] = await db
    .select({ role: userTable.role, email: userTable.email })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1)
  if (!target) return { ok: false, error: "User not found." }

  if (target.role === "super_admin") {
    const remaining = await countSuperAdmins(userId)
    if (remaining === 0) return { ok: false, error: "Cannot remove the last remaining Super Admin." }
  }

  await db.delete(userTable).where(eq(userTable.id, userId))
  await logActivity({
    user: current,
    action: "user.delete",
    entityType: "user",
    entityId: userId,
    summary: `${current.name} removed ${target.email}`,
  })
  revalidatePath("/admin/dashboard/users")
  return { ok: true }
}

export async function listUsers() {
  const current = await getCurrentUser()
  if (!current?.isSuperAdmin) return []
  return db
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
    .from(userTable)
    .orderBy(asc(userTable.createdAt))
}

/** Whether any account exists — used to gate the setup page. */
export async function hasAnyUser(): Promise<boolean> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(userTable)
  return count > 0
}

export async function getRoleOptions() {
  return ROLES
}
