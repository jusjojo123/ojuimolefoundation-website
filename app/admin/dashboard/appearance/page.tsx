import Link from "next/link"
import { requireAdmin } from "@/lib/auth-helpers"
import { listNavigationAdmin } from "@/app/actions/navigation"
import { NavigationManager } from "@/components/admin/navigation-manager"

export const dynamic = "force-dynamic"

export default async function AppearancePage() {
  await requireAdmin()
  const { header, footer, social } = await listNavigationAdmin()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Appearance &amp; Navigation</h1>
        <p className="text-cream/50 text-sm mt-1">
          Manage the website menus and social media links.
        </p>
      </div>

      <div className="rounded-lg border border-gold/20 bg-card/60 p-5 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <h2 className="font-heading text-lg text-cream">Logos, banners, photographs &amp; headings</h2>
          <p className="text-sm text-cream/50 mt-1">
            The logo, homepage banner, background images, section headings and buttons are edited in Website Content.
          </p>
        </div>
        <Link
          href="/admin/dashboard/content"
          className="rounded-md border border-gold/40 text-gold px-4 py-2 text-sm hover:bg-gold/10 transition-colors whitespace-nowrap"
        >
          Open Website Content
        </Link>
      </div>

      <NavigationManager header={header} footer={footer} social={social} />
    </div>
  )
}
