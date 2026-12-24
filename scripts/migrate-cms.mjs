// Idempotent CMS upgrade migration. Safe to re-run; never deletes content.
import pg from "pg"
import { statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const { Pool } = pg
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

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

// Original public-site artwork, imported into the Media Library as-is so every
// existing photograph can be found, selected and replaced from the dashboard.
// The public site keeps pointing at these same /images/... paths.
const originalMedia = [
  {
    file: "logo.png",
    title: "Ojú Ìmọ́lẹ̀ Media Foundation Logo",
    alt: "Ojú Ìmọ́lẹ̀ Media Foundation logo",
    caption: "Official logo of Ojú Ìmọ́lẹ̀ Media Foundation",
    folder: "Branding",
    tags: ["logo", "branding"],
  },
  {
    file: "hero-sacred-flames.jpg",
    title: "Homepage Banner — Sacred Flames",
    alt: "Lit clay oil lamps surrounding a bowl of sacred kola nuts",
    caption: "Homepage banner photograph",
    folder: "Homepage Banner",
    tags: ["hero", "banner"],
  },
  {
    file: "cultural-preservation.jpg",
    title: "Cultural Preservation",
    alt: "Hands holding a carved wooden figurine at a cultural market",
    caption: "Preserving cultural heritage for future generations",
    folder: "About & Founder",
    tags: ["about", "culture"],
  },
  {
    file: "founder-jolene-smart-new.jpg",
    title: "Founder Jolene Smart — Current Portrait",
    alt: "Portrait of Ifagbejami Jolene Smart, Founder and Chief Executive Director of Ojú Ìmọ́lẹ̀ Media Foundation",
    caption: "Founder's message photograph",
    folder: "About & Founder",
    tags: ["founder"],
  },
  {
    file: "founder-jolene-smart-framed.jpg",
    title: "Founder Jolene Smart — Circular Portrait",
    alt: "Circular gold-framed portrait of Ifagbejami Jolene Smart in white lace attire",
    caption: "Alternate circular portrait of the Founder",
    folder: "About & Founder",
    tags: ["founder"],
  },
  {
    file: "founder-jolene-smart.jpg",
    title: "Founder Jolene Smart — Original Portrait",
    alt: "Portrait of Ifagbejami Jolene Smart, Founder of Ojú Ìmọ́lẹ̀ Media Foundation",
    caption: "Original founder portrait retained from the first website version",
    folder: "About & Founder",
    tags: ["founder"],
  },
  {
    file: "jolene-smart-leadership.jpg",
    title: "Ifagbejami Jolene Smart",
    alt: "Ifagbejami Jolene Smart, Founder and Chief Executive Director",
    caption: "Leadership team portrait",
    folder: "Leadership",
    tags: ["leadership"],
  },
  {
    file: "olumbe-diaz.jpg",
    title: "Olumbe Diaz",
    alt: "Olumbe Diaz, Director of Cultural Affairs and Strategic Development",
    caption: "Leadership team portrait",
    folder: "Leadership",
    tags: ["leadership"],
  },
  {
    file: "keisha-smart-ellis.jpg",
    title: "Keisha Smart Ellis",
    alt: "Keisha Smart Ellis, Director of Charity and Community Outreach",
    caption: "Leadership team portrait",
    folder: "Leadership",
    tags: ["leadership"],
  },
  {
    file: "afiya-diaz.jpg",
    title: "Ọmọlẹ̀yẹ Afiya Diaz",
    alt: "Ọmọlẹ̀yẹ Afiya Diaz, Director of Education, Culture, and Media Support",
    caption: "Leadership team portrait",
    folder: "Leadership",
    tags: ["leadership"],
  },
  {
    file: "yannick-finch.jpg",
    title: "Yannick Finch",
    alt: "Yannick Finch, Director of Youth Development and Empowerment",
    caption: "Leadership team portrait",
    folder: "Leadership",
    tags: ["leadership"],
  },
  {
    file: "cultural-event.jpg",
    title: "Cultural Performance",
    alt: "Egbé Omo Oni Isese cultural performance with traditional drums",
    caption: "Isese traditions celebration",
    folder: "Programs & Community",
    tags: ["programs", "culture", "gallery"],
  },
  {
    file: "charity-work.jpg",
    title: "Charity Outreach",
    alt: "Community charity and humanitarian work",
    caption: "Humanitarian outreach in the community",
    folder: "Programs & Community",
    tags: ["programs", "charity", "gallery"],
  },
  {
    file: "youth-education.jpg",
    title: "Youth Education",
    alt: "Youth education program",
    caption: "Education and youth development",
    folder: "Programs & Community",
    tags: ["programs", "youth", "gallery"],
  },
  {
    file: "media-production.jpg",
    title: "Media Production",
    alt: "Documentary media production",
    caption: "Documentary media production in the field",
    folder: "Programs & Community",
    tags: ["programs", "media", "gallery"],
  },
  {
    file: "documentary-filming.jpg",
    title: "Documentary Filming",
    alt: "Filming a documentary in the community",
    caption: "Media & Documentary Projects section photograph",
    folder: "Programs & Community",
    tags: ["media", "documentary"],
  },
  {
    file: "volunteer-work.jpg",
    title: "Volunteer Work",
    alt: "Volunteer community service",
    caption: "Volunteers serving the community",
    folder: "Programs & Community",
    tags: ["community", "gallery"],
  },
  {
    file: "community-event.jpg",
    title: "Community Event",
    alt: "Community gathering event",
    caption: "Community gathering",
    folder: "Programs & Community",
    tags: ["community", "gallery"],
  },
  {
    file: "community-outreach.jpg",
    title: "Community Outreach",
    alt: "Volunteers packing and handing out food and supplies to community members",
    caption: "Direct support for families and community members",
    folder: "Programs & Community",
    tags: ["community", "charity"],
  },
  {
    file: "obatala-sacred-items.jpg",
    title: "Ọbàtálá Sacred Items",
    alt: "White cloth arranged with Ọbàtálá sacred items, including a white tureen, carved staffs and beads",
    caption: "Isese spiritual heritage",
    folder: "Spiritual Heritage",
    tags: ["spiritual", "isese"],
  },
  {
    file: "ifa-divination-items.jpg",
    title: "Ifá Divination Items",
    alt: "Traditional Ifá divination items and sacred objects",
    caption: "Ifá spiritual heritage",
    folder: "Spiritual Heritage",
    tags: ["spiritual", "ifa"],
  },
  {
    file: "spiritual-heritage.jpg",
    title: "Spiritual Heritage",
    alt: "Ceremonial beads, a carved staff and lit candles arranged on cloth",
    caption: "Sacred objects of the tradition",
    folder: "Spiritual Heritage",
    tags: ["spiritual"],
  },
  {
    file: "sacred-flames.jpg",
    title: "Sacred Flames",
    alt: "A ring of lit clay oil lamps glowing in the dark",
    caption: "Oil lamps lit in honour of the ancestors",
    folder: "Spiritual Heritage",
    tags: ["spiritual"],
  },
  {
    file: "elders-community.jpg",
    title: "Community Elders",
    alt: "Group photograph of community elders dressed in traditional white and patterned attire",
    caption: "Honoring Our Elders",
    folder: "Honoring Our Elders",
    tags: ["elders"],
  },
  {
    file: "elder-interview.jpg",
    title: "Elder Interview",
    alt: "An elder being interviewed with a microphone",
    caption: "Recording an elder's story",
    folder: "Honoring Our Elders",
    tags: ["elders", "oral-history"],
  },
  {
    file: "elder-storytelling.jpg",
    title: "Elder Storytelling",
    alt: "An elder sharing stories with the community",
    caption: "Elders passing on oral history",
    folder: "Honoring Our Elders",
    tags: ["elders"],
  },
  {
    file: "elder-drumming.jpg",
    title: "Elder Drumming",
    alt: "An elder playing traditional drums",
    caption: "Traditional drumming",
    folder: "Honoring Our Elders",
    tags: ["elders"],
  },
  {
    file: "elder-teaching.jpg",
    title: "Elder Teaching",
    alt: "An elder teaching traditional knowledge to younger community members",
    caption: "Passing knowledge to the next generation",
    folder: "Honoring Our Elders",
    tags: ["elders"],
  },
  {
    file: "elder-blessing.jpg",
    title: "Elder Blessing",
    alt: "An elder offering a traditional blessing",
    caption: "A blessing from the elders",
    folder: "Honoring Our Elders",
    tags: ["elders"],
  },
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

    const adminRow = await client.query(
      `SELECT id FROM "user" WHERE role = 'super_admin' ORDER BY "createdAt" LIMIT 1`,
    )
    const uploaderId = adminRow.rows[0]?.id ?? null
    let importedMedia = 0
    for (const item of originalMedia) {
      const url = `/images/${item.file}`
      let size = null
      let contentType = "image/jpeg"
      try {
        size = statSync(path.join(projectRoot, "public", "images", item.file)).size
        if (item.file.toLowerCase().endsWith(".png")) contentType = "image/png"
      } catch {
        console.log(`[migrate-cms] skipped missing image file: ${item.file}`)
        continue
      }
      const result = await client.query(
        `INSERT INTO public.media
           (url, pathname, kind, filename, title, alt, caption, description, credit, folder, tags, size, "contentType", "uploadedById")
         SELECT $1, $1, 'image', $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12
         WHERE NOT EXISTS (SELECT 1 FROM public.media WHERE url = $1)`,
        [
          url,
          item.file,
          item.title,
          item.alt,
          item.caption,
          item.caption,
          "Ojú Ìmọ́lẹ̀ Media Foundation",
          item.folder,
          JSON.stringify(item.tags),
          size,
          contentType,
          uploaderId,
        ],
      )
      importedMedia += result.rowCount ?? 0
    }
    console.log(
      importedMedia > 0
        ? `[migrate-cms] imported ${importedMedia} original images into the media library`
        : "[migrate-cms] original images already present in the media library",
    )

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
