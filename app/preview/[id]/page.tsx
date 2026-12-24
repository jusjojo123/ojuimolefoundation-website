import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth-helpers"
import { db } from "@/lib/db"
import { content } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { PageShell } from "@/components/public/page-shell"
import { ContentDetail } from "@/components/public/content-detail"
import { SITE_URL } from "@/lib/site"

export const metadata: Metadata = {
  title: "Preview | Ojú Ìmọ́lẹ̀ Media Foundation",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

/** Admin-only preview of a saved item in any status (drafts included). */
export default async function PreviewContentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/admin")

  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()

  const [item] = await db.select().from(content).where(eq(content.id, numId)).limit(1)
  if (!item) notFound()

  return (
    <PageShell>
      <div className="border-b border-gold/30 bg-gold/10">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-gold">
            Preview mode — status: <span className="uppercase tracking-wider">{item.status}</span>
            {item.status === "scheduled" && item.publishDate
              ? ` · scheduled for ${new Date(item.publishDate).toLocaleString()}`
              : ""}
            {item.status !== "published" ? " · not visible to the public yet" : ""}
          </p>
          <div className="flex items-center gap-4">
            <Link href={`/admin/dashboard/edit/${item.id}`} className="text-cream/80 hover:text-gold">
              Edit this item
            </Link>
            <Link href="/admin/dashboard" className="text-cream/60 hover:text-cream">
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>

      <ContentDetail item={item} shareUrl={`${SITE_URL}/preview/${item.id}`} />
    </PageShell>
  )
}
