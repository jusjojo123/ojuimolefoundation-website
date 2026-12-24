"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import {
  createUser,
  deleteUser,
  updateUserRole,
  updateUserPermissions,
  setUserActive,
} from "@/app/actions/users"
import { generateRecoveryLinkAction, type RecoveryLinkRow } from "@/app/actions/auth"

type Role = "super_admin" | "admin" | "editor"

type UserRow = {
  id: string
  name: string
  email: string
  role: string
  canPublish: boolean
  canDelete: boolean
  isActive: boolean
  createdAt: Date | string
}

const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Administrator",
  editor: "Editor",
}

const ROLE_HELP: Record<Role, string> = {
  super_admin: "Full access including users, roles, recovery links and backups.",
  admin: "Content, media, website content, appearance, pages, activity and analytics.",
  editor: "Creates and edits content and uses the media library.",
}

const inputClass =
  "w-full rounded-md bg-background border border-border px-4 py-2.5 text-cream outline-none focus:border-gold/60 transition-colors"

export function UserManager({
  users,
  currentUserId,
  recoveryLinks,
}: {
  users: UserRow[]
  currentUserId: string
  recoveryLinks: RecoveryLinkRow[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "editor" as Role })
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [newLink, setNewLink] = useState<{ email: string; url: string; emailed: boolean } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setMessage(null)
    const res = await createUser(form)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setMessage(`Created ${form.email} as ${ROLE_LABEL[form.role]}. Share the temporary password privately and ask them to change it after signing in.`)
    setForm({ name: "", email: "", password: "", role: "editor" })
    router.refresh()
  }

  function generateLink(u: UserRow) {
    setError(null)
    setMessage(null)
    setNewLink(null)
    startTransition(async () => {
      const res = await generateRecoveryLinkAction(u.id)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setNewLink({ email: u.email, url: res.url, emailed: res.emailed })
      router.refresh()
    })
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      setError("Could not copy automatically — select the link and copy it manually.")
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Add user */}
      <section className="rounded-lg bg-card border border-border p-6">
        <h2 className="font-heading text-xl text-cream mb-1">Add Team Member</h2>
        <p className="text-sm text-cream/50 mb-4">
          Create an account and choose the role. Only Super Admins can add or change users.
        </p>
        <form onSubmit={handleCreate} className="grid sm:grid-cols-2 gap-4">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Full name" required aria-label="Full name" />
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} placeholder="Email" required aria-label="Email" />
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} placeholder="Temporary password (min 8 chars)" minLength={8} required aria-label="Temporary password" />
          <div className="flex flex-col gap-1">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className={inputClass} aria-label="Role">
              <option value="editor">Editor — create &amp; edit content</option>
              <option value="admin">Administrator — manage website &amp; publish</option>
              <option value="super_admin">Super Admin — full access incl. users</option>
            </select>
            <span className="text-xs text-cream/40">{ROLE_HELP[form.role]}</span>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-6 py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              Add Member
            </button>
            {error && <span role="alert" className="text-sm text-red-400">{error}</span>}
            {message && <span className="text-sm text-green-400">{message}</span>}
          </div>
        </form>
      </section>

      {newLink && (
        <section className="rounded-lg border border-gold/40 bg-gold/5 p-5 flex flex-col gap-3">
          <h2 className="font-heading text-lg text-gold">Password Recovery Link Ready</h2>
          <p className="text-sm text-cream/70">
            Send this one-time link to <strong>{newLink.email}</strong> through a trusted channel. It expires in one hour.
            {newLink.emailed
              ? " A copy has also been emailed to them."
              : " The email could not be sent, so sharing this link is the way they can reset their password."}
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input readOnly value={newLink.url} className={`${inputClass} text-xs`} onFocus={(e) => e.currentTarget.select()} aria-label="Recovery link" />
            <button type="button" onClick={() => copy(newLink.url, "new")} className="rounded-md gold-gradient text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 whitespace-nowrap">
              {copied === "new" ? "Copied!" : "Copy Link"}
            </button>
          </div>
        </section>
      )}

      {/* Active recovery links */}
      {recoveryLinks.length > 0 && (
        <section className="rounded-lg bg-card border border-border p-5">
          <h2 className="font-heading text-lg text-cream mb-1">Active Recovery Links</h2>
          <p className="text-sm text-cream/50 mb-4">
            Unused reset links generated in the last hour. Share them privately with the right person; they expire automatically.
          </p>
          <ul className="flex flex-col gap-3">
            {recoveryLinks.map((link) => (
              <li key={link.id} className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-md border border-border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-cream">{link.email}</p>
                  <p className="text-xs text-cream/40">Expires {new Date(link.expiresAt).toLocaleString()}</p>
                  <p className="text-xs text-cream/40 break-all mt-1">{link.url}</p>
                </div>
                <button type="button" onClick={() => copy(link.url, `link-${link.id}`)} className="rounded-md border border-gold/40 text-gold px-3 py-1.5 text-xs hover:bg-gold/10 whitespace-nowrap">
                  {copied === `link-${link.id}` ? "Copied!" : "Copy Link"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Existing users */}
      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-xl text-cream mb-2">Team Members</h2>
        {users.map((u) => {
          const isSelf = u.id === currentUserId
          const role = (u.role as Role) in ROLE_LABEL ? (u.role as Role) : "editor"
          const isEditor = role === "editor"
          return (
            <div key={u.id} className="flex flex-col gap-3 rounded-lg bg-card border border-border px-4 py-4">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-cream truncate">
                    {u.name} {isSelf && <span className="text-xs text-gold/60">(you)</span>}
                    {!u.isActive && (
                      <span className="ml-2 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-red-400">
                        Deactivated
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-cream/40 truncate">{u.email}</p>
                  <p className="text-xs text-cream/35 mt-1">{ROLE_HELP[role]}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={role}
                    aria-label={`Role for ${u.name}`}
                    disabled={isSelf || isPending}
                    onChange={(e) =>
                      startTransition(async () => {
                        const res = await updateUserRole(u.id, e.target.value as Role)
                        if (!res.ok) setError(res.error)
                        setMessage(null)
                        router.refresh()
                      })
                    }
                    className="rounded-md bg-background border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60 disabled:opacity-50"
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Administrator</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => generateLink(u)}
                      disabled={isPending || !u.isActive}
                      className="text-sm text-gold hover:underline disabled:opacity-40"
                    >
                      Recovery Link
                    </button>
                  )}
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() =>
                        startTransition(async () => {
                          const res = await setUserActive(u.id, !u.isActive)
                          if (!res.ok) setError(res.error)
                          setMessage(null)
                          router.refresh()
                        })
                      }
                      disabled={isPending}
                      className="text-sm text-cream/70 hover:text-gold transition-colors disabled:opacity-50"
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  )}
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Remove ${u.name} (${u.email})? This cannot be undone.`)) {
                          startTransition(async () => {
                            const res = await deleteUser(u.id)
                            if (!res.ok) setError(res.error)
                            setMessage(null)
                            router.refresh()
                          })
                        }
                      }}
                      disabled={isPending}
                      className="text-sm text-red-400/80 hover:text-red-400 transition-colors disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Per-editor permissions */}
              {isEditor && (
                <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3">
                  <span className="text-xs uppercase tracking-wider text-cream/40">Editor permissions</span>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={u.canPublish}
                      disabled={isPending}
                      onChange={(e) =>
                        startTransition(async () => {
                          await updateUserPermissions(u.id, { canPublish: e.target.checked })
                          router.refresh()
                        })
                      }
                      className="h-4 w-4 accent-[#c9a227]"
                    />
                    <span className="text-sm text-cream/80">Can publish, schedule, unpublish &amp; archive</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={u.canDelete}
                      disabled={isPending}
                      onChange={(e) =>
                        startTransition(async () => {
                          await updateUserPermissions(u.id, { canDelete: e.target.checked })
                          router.refresh()
                        })
                      }
                      className="h-4 w-4 accent-[#c9a227]"
                    />
                    <span className="text-sm text-cream/80">Can delete content &amp; media</span>
                  </label>
                  <span className="text-xs text-cream/35">Editors can always save drafts.</span>
                </div>
              )}
            </div>
          )
        })}
      </section>
    </div>
  )
}
