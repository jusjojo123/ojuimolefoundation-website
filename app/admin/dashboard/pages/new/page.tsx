import { requireAdmin } from "@/lib/auth-helpers"
import { PageEditor } from "@/components/admin/page-editor"

export default async function NewPageRoute() {
  await requireAdmin()
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Create a Page</h1>
        <p className="text-cream/50 text-sm mt-1">
          Add a title and URL, then build the page from sections. Save as a draft until you are ready to publish.
        </p>
      </div>
      <PageEditor />
    </div>
  )
}
