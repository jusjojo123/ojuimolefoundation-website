import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth-helpers"
import { getPageForPreview } from "@/app/actions/pages"
import { PageShell } from "@/components/public/page-shell"
import { CustomPage } from "@/components/public/custom-page"

export const metadata: Metadata = {
  title: "Page Preview | Ojú Ìmọ́lẹ̀ Media Foundation",
  robots: { index: false, follow: false },
}

export const dynamic = "force-dynamic"

export default async function PreviewCustomPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect("/admin")
  if (!user.isAdmin) redirect("/admin/dashboard")

  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()
  const page = await getPageForPreview(numId)
  if (!page) notFound()

  return (
    <PageShell>
      <div className="border-b border-gold/30 bg-gold/10">
        <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-gold">
            Preview mode — status: <span className="uppercase tracking-wider">{page.status}</span>
            {page.status !== "published" ? " · not visible to the public yet" : ""}
          </p>
          <div className="flex items-center gap-4">
            <Link href={`/admin/dashboard/pages/edit/${page.id}`} className="text-cream/80 hover:text-gold">
              Edit this page
            </Link>
            <Link href="/admin/dashboard/pages" className="text-cream/60 hover:text-cream">
              All pages
            </Link>
          </div>
        </div>
      </div>
      <CustomPage page={page} />
    </PageShell>
  )
}
