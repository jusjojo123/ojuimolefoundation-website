import { betterAuth } from "better-auth"
import { nextCookies } from "better-auth/next-js"
import { pool, db } from "@/lib/db"
import { recoveryLink, user as userTable } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { escapeHtml, rememberDelivery, sendEmail } from "@/lib/email"

/** Canonical public URL of this deployment (used for reset links and auth). */
export function getAuthBaseUrl(): string {
  return (
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL ?? "http://localhost:3000")
  )
}

export const auth = betterAuth({
  database: pool,
  baseURL: getAuthBaseUrl(),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
    sendResetPassword: async ({ user, token }) => {
      const link = `${getAuthBaseUrl()}/admin/reset-password?token=${encodeURIComponent(token)}`

      // Deactivated accounts cannot recover access.
      try {
        const [row] = await db
          .select({ isActive: userTable.isActive })
          .from(userTable)
          .where(eq(userTable.id, user.id))
          .limit(1)
        if (row && row.isActive === false) return
      } catch (err) {
        console.log("[v0] reset-password active check failed:", err)
      }

      const { sent } = await sendEmail({
        to: user.email,
        subject: "Reset your Ojú Ìmọ́lẹ̀ Media Foundation admin password",
        text: `Hello ${user.name},\n\nA password reset was requested for your administrator account. Open this link within the next hour to choose a new password:\n\n${link}\n\nIf you did not request this, you can safely ignore this email.`,
        html: `<p>Hello ${escapeHtml(user.name)},</p><p>A password reset was requested for your administrator account. This link is valid for one hour:</p><p><a href="${escapeHtml(link)}">Choose a new password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
      })
      // Recorded before the link row is stored so the admin action can read the
      // outcome as soon as the row appears.
      rememberDelivery(link, sent)

      // Always record the link so a Super Admin can hand it over securely when
      // the email could not be delivered.
      try {
        await db.insert(recoveryLink).values({
          userId: user.id,
          email: user.email,
          url: link,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        })
      } catch (err) {
        console.log("[v0] recovery link store failed:", err)
      }
    },
  },
  user: {
    additionalFields: {
      // Exposed on the session so we can gate the dashboard by role.
      // input: false => clients can never set their own role at sign-up.
      role: {
        type: "string",
        required: false,
        defaultValue: "editor",
        input: false,
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === "development"
      ? [
          "http://localhost:3000",
          "http://localhost:3001",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:3001",
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
          "https://*.vusercontent.net",
          "https://*.vercel.run",
          "https://*.v0.dev",
        ]
      : []),
    ...(process.env.NODE_ENV === "production"
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
    "https://www.ojuimolefoundation.org",
    "https://ojuimolefoundation.org",
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  plugins: [nextCookies()],
  ...(process.env.NODE_ENV === "development"
    ? {
        advanced: {
          // In dev (v0 preview iframe), force cross-site cookies so the
          // session cookie is stored by the browser.
          defaultCookieAttributes: {
            sameSite: "none" as const,
            secure: true,
          },
        },
      }
    : {}),
})

export type SessionUser = typeof auth.$Infer.Session.user
