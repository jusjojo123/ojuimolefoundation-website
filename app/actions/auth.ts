"use server"

import { auth, getAuthBaseUrl } from "@/lib/auth"
import { db } from "@/lib/db"
import { recoveryLink, user as userTable } from "@/lib/db/schema"
import { getCurrentUser, requireSuperAdmin } from "@/lib/auth-helpers"
import { logActivity } from "@/lib/activity"
import { takeDeliveryOutcome } from "@/lib/email"
import { and, desc, eq, gt, isNull } from "drizzle-orm"
import { headers } from "next/headers"

export type AuthResult = { ok: true } | { ok: false; error: string }

const GENERIC_LOGIN_ERROR = "Invalid email or password."

/**
 * Server-side sign-in so deactivated accounts are rejected before a session is
 * issued and successful sign-ins are recorded in the activity log.
 */
export async function signInAction(input: { email: string; password: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase()
  if (!email || !input.password) return { ok: false, error: GENERIC_LOGIN_ERROR }

  try {
    const [existing] = await db
      .select({ isActive: userTable.isActive })
      .from(userTable)
      .where(eq(userTable.email, email))
      .limit(1)
    if (existing && existing.isActive === false) {
      return { ok: false, error: GENERIC_LOGIN_ERROR }
    }

    const result = await auth.api.signInEmail({
      body: { email, password: input.password },
      headers: await headers(),
    })

    if (!result?.user) return { ok: false, error: GENERIC_LOGIN_ERROR }

    await logActivity({
      user: { id: result.user.id, name: result.user.name, email: result.user.email },
      action: "auth.login",
      entityType: "user",
      entityId: result.user.id,
      summary: `${result.user.name} signed in to the admin dashboard`,
    })
    return { ok: true }
  } catch (err) {
    console.log("[v0] signInAction failed:", err instanceof Error ? err.message : err)
    return { ok: false, error: GENERIC_LOGIN_ERROR }
  }
}

/** Starts a password reset. Always reports success so accounts can't be enumerated. */
export async function requestPasswordResetAction(input: { email: string }): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." }
  }
  try {
    await auth.api.requestPasswordReset({
      body: { email, redirectTo: `${getAuthBaseUrl()}/admin/reset-password` },
      headers: await headers(),
    })
  } catch (err) {
    console.log("[v0] requestPasswordResetAction:", err instanceof Error ? err.message : err)
  }
  return { ok: true }
}

/** Change the signed-in user's own password. */
export async function changePasswordAction(input: {
  currentPassword: string
  newPassword: string
}): Promise<AuthResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Unauthorized" }

  if (!input.currentPassword) return { ok: false, error: "Enter your current password." }
  if (input.newPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." }
  }
  if (input.newPassword === input.currentPassword) {
    return { ok: false, error: "Choose a password different from your current one." }
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    })
    await logActivity({
      user,
      action: "auth.password",
      entityType: "user",
      entityId: user.id,
      summary: `${user.name} changed their password`,
    })
    return { ok: true }
  } catch (err) {
    console.log("[v0] changePasswordAction failed:", err instanceof Error ? err.message : err)
    return { ok: false, error: "Current password is incorrect." }
  }
}

/**
 * Super Admin: creates a one-time password reset link for another user and
 * returns it so it can be shared securely (also emailed when configured).
 */
export async function generateRecoveryLinkAction(
  targetUserId: string,
): Promise<{ ok: true; url: string; emailed: boolean } | { ok: false; error: string }> {
  const current = await requireSuperAdmin()
  const [target] = await db
    .select({ id: userTable.id, name: userTable.name, email: userTable.email, isActive: userTable.isActive })
    .from(userTable)
    .where(eq(userTable.id, targetUserId))
    .limit(1)
  if (!target) return { ok: false, error: "User not found." }
  if (!target.isActive) {
    return { ok: false, error: "Activate this account before creating a recovery link." }
  }

  const startedAt = new Date()
  try {
    await auth.api.requestPasswordReset({
      body: { email: target.email, redirectTo: `${getAuthBaseUrl()}/admin/reset-password` },
      headers: await headers(),
    })
  } catch (err) {
    console.log("[v0] generateRecoveryLinkAction:", err instanceof Error ? err.message : err)
  }

  // The reset callback runs asynchronously in Better Auth; give it a moment.
  let url: string | null = null
  for (let attempt = 0; attempt < 15 && !url; attempt += 1) {
    const [row] = await db
      .select({ url: recoveryLink.url })
      .from(recoveryLink)
      .where(and(eq(recoveryLink.userId, target.id), gt(recoveryLink.createdAt, startedAt)))
      .orderBy(desc(recoveryLink.createdAt))
      .limit(1)
    if (row?.url) {
      url = row.url
      break
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }

  if (!url) return { ok: false, error: "Could not create a recovery link. Please try again." }

  const emailed = takeDeliveryOutcome(url) ?? false

  await logActivity({
    user: current,
    action: "user.recovery_link",
    entityType: "user",
    entityId: target.id,
    summary: `${current.name} created a password recovery link for ${target.email}`,
  })

  return { ok: true, url, emailed }
}

export type RecoveryLinkRow = {
  id: number
  userId: string
  email: string
  url: string
  createdAt: Date
  expiresAt: Date
}

/** Super Admin: active (unused, unexpired) recovery links. */
export async function listRecoveryLinks(): Promise<RecoveryLinkRow[]> {
  const current = await getCurrentUser()
  if (!current?.isSuperAdmin) return []
  try {
    return await db
      .select({
        id: recoveryLink.id,
        userId: recoveryLink.userId,
        email: recoveryLink.email,
        url: recoveryLink.url,
        createdAt: recoveryLink.createdAt,
        expiresAt: recoveryLink.expiresAt,
      })
      .from(recoveryLink)
      .where(and(isNull(recoveryLink.usedAt), gt(recoveryLink.expiresAt, new Date())))
      .orderBy(desc(recoveryLink.createdAt))
      .limit(20)
  } catch (err) {
    console.log("[v0] listRecoveryLinks failed:", err)
    return []
  }
}
