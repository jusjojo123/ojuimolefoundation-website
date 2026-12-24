"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { requestPasswordResetAction, changePasswordAction } from "@/app/actions/auth"
import type { EmailStatus } from "@/lib/email"

const inputClass =
  "w-full rounded-md bg-background border border-border px-4 py-3 text-cream outline-none focus:border-gold/60 transition-colors"

const SENT_HINT: Record<EmailStatus, string> = {
  ready: " Please check the inbox for that address for a reset link (valid for one hour).",
  pending_verification:
    " Email delivery is still being set up, so if nothing arrives, ask a Super Admin to generate a recovery link from the Team & Roles page.",
  not_configured:
    " Email delivery is not configured yet, so ask a Super Admin to generate a recovery link from the Team & Roles page.",
}

export function ForgotPasswordForm({ emailStatus }: { emailStatus: EmailStatus }) {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const res = await requestPasswordResetAction({ email })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-cream/80 leading-relaxed">
          If an administrator account exists for that email, a password reset has been started.
          {SENT_HINT[emailStatus]}
        </p>
        <Link href="/admin" className="text-sm text-gold hover:underline">
          ← Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <p className="text-sm text-cream/60 leading-relaxed">
        Enter the email address used for your administrator account. We&apos;ll start a secure
        password reset for it.
      </p>
      <div className="flex flex-col gap-2">
        <label htmlFor="reset-email" className="text-sm text-cream/70 tracking-wide">
          Email
        </label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="you@ojuimolefoundation.org"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md px-4 py-3">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide py-3 hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Sending…" : "Send Reset Link"}
      </button>
      <Link href="/admin" className="text-center text-sm text-cream/50 hover:text-gold transition-colors">
        ← Back to sign in
      </Link>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirm) {
      setError("Passwords do not match.")
      return
    }
    setLoading(true)
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    })
    setLoading(false)
    if (resetError) {
      setError("This reset link is invalid or has expired. Request a new one.")
      return
    }
    setDone(true)
    setTimeout(() => router.push("/admin"), 1800)
  }

  if (!token) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-cream/70">
          This reset link is missing its security token. Request a fresh link to continue.
        </p>
        <Link href="/admin/forgot-password" className="text-sm text-gold hover:underline">
          Request a new reset link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-green-400">
          Your password has been updated. Redirecting you to sign in…
        </p>
        <Link href="/admin" className="text-sm text-gold hover:underline">
          Go to sign in now
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="new-password" className="text-sm text-cream/70 tracking-wide">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          placeholder="At least 8 characters"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="confirm-password" className="text-sm text-cream/70 tracking-wide">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
          placeholder="Repeat your new password"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md px-4 py-3">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide py-3 hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Updating…" : "Set New Password"}
      </button>
      <Link href="/admin" className="text-center text-sm text-cream/50 hover:text-gold transition-colors">
        ← Back to sign in
      </Link>
    </form>
  )
}

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)
    if (newPassword !== confirm) {
      setError("New passwords do not match.")
      return
    }
    setLoading(true)
    const res = await changePasswordAction({ currentPassword, newPassword })
    setLoading(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setCurrentPassword("")
    setNewPassword("")
    setConfirm("")
    setMessage("Password updated. Other sessions have been signed out.")
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-md">
      <div className="flex flex-col gap-2">
        <label htmlFor="current-password" className="text-sm text-cream/70 tracking-wide">
          Current password
        </label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="account-new-password" className="text-sm text-cream/70 tracking-wide">
          New password
        </label>
        <input
          id="account-new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="account-confirm-password" className="text-sm text-cream/70 tracking-wide">
          Confirm new password
        </label>
        <input
          id="account-confirm-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md px-4 py-3">
          {error}
        </p>
      )}
      {message && <p className="text-sm text-green-400">{message}</p>}
      <div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-6 py-2.5 hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Updating…" : "Update Password"}
        </button>
      </div>
    </form>
  )
}
