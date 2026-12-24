import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/auth-helpers"
import { getPageById, listPageRevisions } from "@/app/actions/pages"
import { PageEditor } from "@/components/admin/page-editor"

export default async function EditPageRoute({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()
  const page = await getPageById(numId)
  if (!page) notFound()
  const revisions = await listPageRevisions(numId)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Edit Page</h1>
        <p className="text-cream/50 text-sm mt-1">
          Status: <span className="text-gold capitalize">{page.status}</span> · /{page.slug}
        </p>
      </div>
      <PageEditor key={page.updatedAt.toString()} initial={page} revisions={revisions} />
    </div>
  )
}
