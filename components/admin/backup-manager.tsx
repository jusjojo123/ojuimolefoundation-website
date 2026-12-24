"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { exportBackup, restoreBackup } from "@/app/actions/backup"

type Counts = {
  content: number
  page: number
  site_content: number
  media: number
  nav_item: number
  social_link: number
  newsletter_subscriber: number
}

export function BackupManager() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [exportedCounts, setExportedCounts] = useState<Counts | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleExport() {
    setMessage(null)
    startTransition(async () => {
      const res = await exportBackup()
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      const blob = new Blob([res.json], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = res.filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setExportedCounts(res.counts)
      setMessage({ ok: true, text: `Backup downloaded: ${res.filename}` })
    })
  }

  async function handleRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (fileRef.current) fileRef.current.value = ""
    if (!file) return
    setMessage(null)
    if (!confirm("Restore this backup? Matching items are updated and missing items are added. Existing items that are not in the backup are kept. User accounts and passwords are not changed.")) {
      return
    }
    let text = ""
    try {
      text = await file.text()
    } catch {
      setMessage({ ok: false, text: "Could not read that file." })
      return
    }
    startTransition(async () => {
      const res = await restoreBackup(text)
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      setMessage({
        ok: true,
        text: `Restore complete: ${res.counts.content} content items, ${res.counts.page} pages, ${res.counts.site_content} content fields, ${res.counts.media} media items, ${res.counts.nav_item} menu items, ${res.counts.social_link} social links.`,
      })
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {message && (
        <p
          role="status"
          className={`rounded-md border px-4 py-3 text-sm ${
            message.ok
              ? "border-green-900/50 bg-green-950/30 text-green-300"
              : "border-red-900/50 bg-red-950/40 text-red-400"
          }`}
        >
          {message.text}
        </p>
      )}

      <section className="rounded-lg bg-card border border-border p-5 flex flex-col gap-3">
        <h2 className="font-heading text-xl text-cream">Download a Backup</h2>
        <p className="text-sm text-cream/60 leading-relaxed">
          Exports all content, custom pages, website content fields, media records, menus, social links and newsletter subscribers as a single JSON file. Store it somewhere safe. User accounts and passwords are intentionally excluded.
        </p>
        <div>
          <button
            type="button"
            onClick={handleExport}
            disabled={pending}
            className="rounded-md gold-gradient text-primary-foreground font-medium px-5 py-2.5 text-sm hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Working…" : "Download Backup File"}
          </button>
        </div>
        {exportedCounts && (
          <p className="text-xs text-cream/40">
            Last export: {exportedCounts.content} content items · {exportedCounts.page} pages · {exportedCounts.site_content} content fields · {exportedCounts.media} media items · {exportedCounts.newsletter_subscriber} subscribers
          </p>
        )}
      </section>

      <section className="rounded-lg bg-card border border-border p-5 flex flex-col gap-3">
        <h2 className="font-heading text-xl text-cream">Restore from a Backup</h2>
        <p className="text-sm text-cream/60 leading-relaxed">
          Upload a backup file created here to recover content after an accidental change. Restoring never deletes existing items, never changes user accounts, and is recorded in the activity log. Every content item and page also keeps its own restorable revision history.
        </p>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestore}
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose a backup file to restore"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={pending}
            className="rounded-md border border-gold/40 text-gold px-5 py-2.5 text-sm hover:bg-gold/10 transition-colors disabled:opacity-50"
          >
            {pending ? "Restoring…" : "Choose Backup File…"}
          </button>
        </div>
      </section>
    </div>
  )
}
