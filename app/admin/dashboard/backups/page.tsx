import { requireSuperAdmin } from "@/lib/auth-helpers"
import { BackupManager } from "@/components/admin/backup-manager"

export default async function BackupsPage() {
  await requireSuperAdmin()

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h1 className="font-heading text-3xl text-cream">Backups &amp; Recovery</h1>
        <p className="text-cream/50 text-sm mt-1">
          Download a copy of your website content, restore from a backup, or restore earlier revisions from any item&apos;s edit screen.
        </p>
      </div>

      <BackupManager />

      <section className="rounded-lg border border-border bg-card/50 p-5 text-sm text-cream/60 leading-relaxed">
        <h2 className="font-heading text-lg text-cream mb-2">Database Point-in-Time Recovery</h2>
        <p>
          The website data is stored in a Neon PostgreSQL database, which keeps automatic backups and supports
          point-in-time restore from the Neon dashboard (Project → Backups / Branches). Media files stored in
          Vercel Blob can be re-downloaded from the Media Library. Keep periodic JSON backups from this page
          somewhere safe outside the website as an extra precaution.
        </p>
      </section>
    </div>
  )
}
