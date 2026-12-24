import { requireAdmin } from "@/lib/auth-helpers"
import { listSiteContentOverrides } from "@/app/actions/site-content"
import { SITE_CONTENT_GROUPS } from "@/lib/site-content-registry"
import { SiteContentManager } from "@/components/admin/site-content-manager"

export const dynamic = "force-dynamic"

export default async function WebsiteContentPage() {
  await requireAdmin()
  const overrides = await listSiteContentOverrides()
  const saved: Record<string, string> = {}
  const meta: Record<string, { updatedByName: string | null; updatedAt: string }> = {}
  for (const row of overrides) {
    saved[row.key] = row.value
    meta[row.key] = {
      updatedByName: row.updatedByName,
      updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Website Content</h1>
        <p className="text-cream/50 text-sm mt-1">
          Edit the words, headings, images and buttons across the website. Changes are saved
          permanently and appear on the live site straight away.
        </p>
      </div>
      <SiteContentManager groups={SITE_CONTENT_GROUPS} saved={saved} meta={meta} />
    </div>
  )
}
