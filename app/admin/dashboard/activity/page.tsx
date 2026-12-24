import Link from "next/link"
import { requireAdmin } from "@/lib/auth-helpers"
import { listActivityPage } from "@/lib/activity"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 40

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requireAdmin()
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const { rows, total } = await listActivityPage({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Activity Log</h1>
        <p className="text-cream/50 text-sm mt-1">
          A permanent record of administrative actions — sign-ins, content changes, publishing, media uploads, user and settings changes.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-16 text-center text-cream/40">
          No activity recorded yet.
        </div>
      ) : (
        <ul className="rounded-lg border border-border divide-y divide-border bg-card">
          {rows.map((row) => (
            <li key={row.id} className="px-4 sm:px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-gold/70 bg-gold/10 rounded px-1.5 py-0.5">
                  {row.action}
                </span>
                <span className="text-xs text-cream/35">
                  {new Date(row.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-cream/85 mt-1">{row.summary}</p>
              {row.userEmail && (
                <p className="text-xs text-cream/35 mt-0.5">{row.userEmail}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Activity pages">
          {page > 1 ? (
            <Link href={`/admin/dashboard/activity?page=${page - 1}`} className="text-gold hover:underline">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-cream/40">
            Page {page} of {totalPages} · {total} entries
          </span>
          {page < totalPages ? (
            <Link href={`/admin/dashboard/activity?page=${page + 1}`} className="text-gold hover:underline">
              Older →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  )
}
