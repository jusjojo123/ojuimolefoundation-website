"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { deletePage, setPageStatus } from "@/app/actions/pages"
import type { Page } from "@/lib/db/schema"

export function PageList({ pages }: { pages: Page[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null)
    startTransition(async () => {
      const res = await fn()
      if (!res.ok && res.error) setError(res.error)
      router.refresh()
    })
  }

  if (pages.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border py-16 text-center">
        <p className="text-cream/50">No custom pages yet.</p>
        <p className="text-cream/30 text-sm mt-1">
          Create pages for new programmes, campaigns, resources or announcements without touching code.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md px-4 py-3">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {pages.map((p) => (
          <li key={p.id} className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg bg-card border border-border px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-[10px] uppercase tracking-wider rounded px-1.5 py-0.5 ${
                    p.status === "published" ? "text-green-400 bg-green-500/10" : "text-cream/50 bg-muted"
                  }`}
                >
                  {p.status === "published" ? "Published" : "Draft"}
                </span>
                {p.showInNav && (
                  <span className="text-[10px] uppercase tracking-wider text-gold/80 bg-gold/10 rounded px-1.5 py-0.5">
                    In menu
                  </span>
                )}
                <span className="text-xs text-cream/40">{p.sections.length} section{p.sections.length === 1 ? "" : "s"}</span>
              </div>
              <p className="text-cream mt-1 truncate">{p.title}</p>
              <p className="text-xs text-cream/40">
                /{p.slug}
                {p.updatedByName ? ` · last edited by ${p.updatedByName}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/admin/dashboard/pages/edit/${p.id}`} className="text-sm text-cream/70 hover:text-gold px-2">
                Edit
              </Link>
              <Link href={`/preview/page/${p.id}`} target="_blank" className="text-sm text-cream/70 hover:text-gold px-2">
                Preview
              </Link>
              {p.status === "published" ? (
                <button onClick={() => run(() => setPageStatus(p.id, "draft"))} disabled={pending} className="text-sm text-cream/70 hover:text-gold px-2 disabled:opacity-50">
                  Unpublish
                </button>
              ) : (
                <button onClick={() => run(() => setPageStatus(p.id, "published"))} disabled={pending} className="text-sm text-gold hover:opacity-80 px-2 disabled:opacity-50">
                  Publish
                </button>
              )}
              <button
                onClick={() => {
                  if (confirm(`Delete the page "${p.title}"? A snapshot is kept in its revision history.`)) {
                    run(() => deletePage(p.id))
                  }
                }}
                disabled={pending}
                className="text-sm text-red-400/80 hover:text-red-400 px-2 disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
