import Link from "next/link"
import { notFound } from "next/navigation"
import { requireUser } from "@/lib/auth-helpers"
import { getContentById, listContentRevisions } from "@/app/actions/content"
import { ContentEditor } from "@/components/admin/content-editor"

export default async function EditContentPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const user = await requireUser()
  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()

  const item = await getContentById(numId)
  if (!item) notFound()
  const revisions = await listContentRevisions(numId)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl text-cream">Edit Content</h1>
          <p className="text-cream/50 text-sm mt-1">
            Status: <span className="text-gold capitalize">{item.status}</span>
            {item.status === "scheduled" && item.publishDate
              ? ` · goes live ${new Date(item.publishDate).toLocaleString()}`
              : ""}
          </p>
        </div>
        <Link
          href={`/preview/${item.id}`}
          target="_blank"
          className="rounded-md border border-gold/40 text-gold px-4 py-2 text-sm hover:bg-gold/10 transition-colors"
        >
          Open Preview ↗
        </Link>
      </div>
      <ContentEditor
        key={item.updatedAt.toString()}
        initial={item}
        canPublish={user.canPublish}
        revisions={revisions}
      />
    </div>
  )
}
