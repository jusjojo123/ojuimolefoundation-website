// Idempotent CMS upgrade migration. Safe to re-run; never deletes content.
import pg from "pg"

const { Pool } = pg
const pool = new Pool({ connectionString: process.env.DATABASE_URL })

const statements = [
  // --- roles: introduce super_admin, promote existing admins once ---
  `UPDATE "user" SET role = 'super_admin', "canPublish" = true, "canDelete" = true WHERE role = 'admin'`,

  // --- content: scheduled publishing status uses existing publishDate ---
  `CREATE INDEX IF NOT EXISTS content_status_idx ON public.content (status, "publishDate")`,

  // --- custom pages ---
  `CREATE TABLE IF NOT EXISTS public.page (
     id serial PRIMARY KEY,
     title text NOT NULL,
     slug text NOT NULL UNIQUE,
     excerpt text,
     "coverImage" text,
     sections jsonb NOT NULL DEFAULT '[]'::jsonb,
     "seoTitle" text,
     "seoDescription" text,
     status text NOT NULL DEFAULT 'draft',
     "showInNav" boolean NOT NULL DEFAULT false,
     "navLabel" text,
     "sortOrder" integer NOT NULL DEFAULT 0,
     "authorId" text,
     "authorName" text,
     "updatedById" text,
     "updatedByName" text,
     "publishedAt" timestamp,
     "createdAt" timestamp NOT NULL DEFAULT now(),
     "updatedAt" timestamp NOT NULL DEFAULT now()
   )`,

  // --- revisions ---
  `CREATE TABLE IF NOT EXISTS public.revision (
     id serial PRIMARY KEY,
     "entityType" text NOT NULL,
     "entityId" text NOT NULL,
     label text NOT NULL,
     snapshot jsonb NOT NULL,
     note text,
     "createdById" text,
     "createdByName" text,
     "createdAt" timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS revision_entity_idx ON public.revision ("entityType", "entityId", "createdAt" DESC)`,

  // --- activity log ---
  `CREATE TABLE IF NOT EXISTS public.activity_log (
     id serial PRIMARY KEY,
     "userId" text,
     "userName" text,
     "userEmail" text,
     action text NOT NULL,
     "entityType" text,
     "entityId" text,
     summary text NOT NULL,
     "createdAt" timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS activity_created_idx ON public.activity_log ("createdAt" DESC)`,

  // --- password recovery links ---
  `CREATE TABLE IF NOT EXISTS public.recovery_link (
     id serial PRIMARY KEY,
     "userId" text NOT NULL,
     email text NOT NULL,
     url text NOT NULL,
     "expiresAt" timestamp NOT NULL,
     "usedAt" timestamp,
     "createdAt" timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS recovery_user_idx ON public.recovery_link ("userId", "createdAt" DESC)`,

  // --- navigation & social links ---
  `CREATE TABLE IF NOT EXISTS public.nav_item (
     id serial PRIMARY KEY,
     location text NOT NULL DEFAULT 'header',
     label text NOT NULL,
     href text NOT NULL,
     "sortOrder" integer NOT NULL DEFAULT 0,
     visible boolean NOT NULL DEFAULT true,
     "createdAt" timestamp NOT NULL DEFAULT now(),
     "updatedAt" timestamp NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS public.social_link (
     id serial PRIMARY KEY,
     platform text NOT NULL,
     url text NOT NULL,
     "sortOrder" integer NOT NULL DEFAULT 0,
     visible boolean NOT NULL DEFAULT true,
     "createdAt" timestamp NOT NULL DEFAULT now()
   )`,

  // --- media library metadata ---
  `ALTER TABLE public.media ADD COLUMN IF NOT EXISTS caption text`,
  `ALTER TABLE public.media ADD COLUMN IF NOT EXISTS description text`,
  `ALTER TABLE public.media ADD COLUMN IF NOT EXISTS credit text`,
  `ALTER TABLE public.media ADD COLUMN IF NOT EXISTS folder text NOT NULL DEFAULT 'General'`,
  `ALTER TABLE public.media ADD COLUMN IF NOT EXISTS "updatedAt" timestamp NOT NULL DEFAULT now()`,
  `CREATE INDEX IF NOT EXISTS media_folder_idx ON public.media (folder)`,
]

const defaultNav = [
  { location: "header", label: "About", href: "#about", sortOrder: 0 },
  { location: "header", label: "Mission", href: "#mission", sortOrder: 1 },
  { location: "header", label: "Leadership", href: "#leadership", sortOrder: 2 },
  { location: "header", label: "Programs", href: "#programs", sortOrder: 3 },
  { location: "header", label: "Media", href: "#media", sortOrder: 4 },
  { location: "header", label: "Gallery", href: "#gallery", sortOrder: 5 },
  { location: "header", label: "Donate", href: "#donate", sortOrder: 6 },
  { location: "header", label: "Contact", href: "#contact", sortOrder: 7 },
  { location: "footer", label: "About", href: "#about", sortOrder: 0 },
  { location: "footer", label: "Mission", href: "#mission", sortOrder: 1 },
  { location: "footer", label: "Leadership", href: "#leadership", sortOrder: 2 },
  { location: "footer", label: "Programs", href: "#programs", sortOrder: 3 },
  { location: "footer", label: "Media", href: "#media", sortOrder: 4 },
  { location: "footer", label: "Donate", href: "#donate", sortOrder: 5 },
  { location: "footer", label: "Contact", href: "#contact", sortOrder: 6 },
]

const defaultSocial = [
  { platform: "Facebook", url: "https://facebook.com/OjuImoleMedia", sortOrder: 0 },
  { platform: "TikTok", url: "https://tiktok.com/@ojuimolemedia", sortOrder: 1 },
  { platform: "Instagram", url: "https://instagram.com/ojuimolemedia", sortOrder: 2 },
]

const run = async () => {
  const client = await pool.connect()
  try {
    for (const sql of statements) {
      await client.query(sql)
      console.log("[migrate-cms] ok:", sql.slice(0, 64).replace(/\s+/g, " "))
    }

    const navCount = await client.query(`SELECT count(*)::int AS n FROM public.nav_item`)
    if (navCount.rows[0].n === 0) {
      for (const item of defaultNav) {
        await client.query(
          `INSERT INTO public.nav_item (location, label, href, "sortOrder") VALUES ($1, $2, $3, $4)`,
          [item.location, item.label, item.href, item.sortOrder],
        )
      }
      console.log("[migrate-cms] seeded default navigation")
    }

    const socialCount = await client.query(`SELECT count(*)::int AS n FROM public.social_link`)
    if (socialCount.rows[0].n === 0) {
      for (const item of defaultSocial) {
        await client.query(
          `INSERT INTO public.social_link (platform, url, "sortOrder") VALUES ($1, $2, $3)`,
          [item.platform, item.url, item.sortOrder],
        )
      }
      console.log("[migrate-cms] seeded default social links")
    }

    const roles = await client.query(`SELECT role, count(*)::int AS n FROM "user" GROUP BY role`)
    console.log("[migrate-cms] roles:", roles.rows)
    console.log("[migrate-cms] complete")
  } finally {
    client.release()
    await pool.end()
  }
}

run().catch((err) => {
  console.error("[migrate-cms] failed:", err)
  process.exit(1)
})
