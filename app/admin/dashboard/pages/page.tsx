import Link from "next/link"
import { requireAdmin } from "@/lib/auth-helpers"
import { listPages } from "@/app/actions/pages"
import { PageList } from "@/components/admin/page-list"

export default async function PagesPage() {
  const user = await requireAdmin()
  void user
  const pages = await listPages()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl text-cream">Website Pages</h1>
          <p className="text-cream/50 text-sm mt-1">
            Build new pages and sections without modifying the website&apos;s source code.
          </p>
        </div>
        <Link
          href="/admin/dashboard/pages/new"
          className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-5 py-2.5 text-sm hover:opacity-90 transition-opacity"
        >
          + New Page
        </Link>
      </div>
      <PageList pages={pages} />
    </div>
  )
}
