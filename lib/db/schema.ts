import {
  pgTable,
  text,
  timestamp,
  boolean,
  serial,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core"

// --- Better Auth required tables -------------------------------------------
// Column names are camelCase to match Better Auth's defaults. Do not rename.

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  // Role-based permissions: "super_admin", "admin" or "editor".
  role: text("role").notNull().default("editor"),
  // Per-editor permission flags (admins always have both regardless).
  canPublish: boolean("canPublish").notNull().default(false),
  canDelete: boolean("canDelete").notNull().default(false),
  // Deactivated accounts keep their data but lose all admin access.
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
})

// --- Content ---------------------------------------------------------------
// Single unified content table. The `type` column distinguishes articles,
// interviews, documentaries, news, events, community projects, videos and
// gallery photos so every content kind shares one editing pipeline.

export type GalleryImage = { url: string; alt?: string; caption?: string; credit?: string }

export const content = pgTable("content", {
  id: serial("id").primaryKey(),
  // See lib/content-config.ts for the full list of content types.
  type: text("type").notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull(),
  excerpt: text("excerpt"),
  body: text("body"),
  category: text("category"),
  coverImage: text("coverImage"),
  videoUrl: text("videoUrl"),
  audioUrl: text("audioUrl"),
  documentUrl: text("documentUrl"),
  gallery: jsonb("gallery").$type<GalleryImage[]>().notNull().default([]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  location: text("location"),
  eventDate: timestamp("eventDate"),
  publishDate: timestamp("publishDate"),
  // SEO + social metadata
  seoTitle: text("seoTitle"),
  seoDescription: text("seoDescription"),
  socialImage: text("socialImage"),
  // draft | scheduled | published | archived
  status: text("status").notNull().default("draft"),
  featured: boolean("featured").notNull().default(false),
  // Manual ordering within a type (used for leadership/team, partners, etc.)
  sortOrder: integer("sortOrder").notNull().default(0),
  // Per-type extra settings (e.g. leadership imagePosition/isFramed).
  meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
  authorId: text("authorId").notNull(),
  authorName: text("authorName"),
  // Audit: who last edited this item.
  updatedById: text("updatedById"),
  updatedByName: text("updatedByName"),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export type Content = typeof content.$inferSelect
export type NewContent = typeof content.$inferInsert

// --- Custom pages ----------------------------------------------------------

export type PageSectionType =
  | "hero"
  | "richText"
  | "imageText"
  | "gallery"
  | "video"
  | "quote"
  | "cta"

export type PageSection = {
  id: string
  type: PageSectionType
  heading?: string
  subheading?: string
  body?: string
  image?: string
  imageAlt?: string
  gallery?: GalleryImage[]
  videoUrl?: string
  buttonLabel?: string
  buttonHref?: string
  quote?: string
  attribution?: string
}

export const page = pgTable("page", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt"),
  coverImage: text("coverImage"),
  sections: jsonb("sections").$type<PageSection[]>().notNull().default([]),
  seoTitle: text("seoTitle"),
  seoDescription: text("seoDescription"),
  // draft | published
  status: text("status").notNull().default("draft"),
  showInNav: boolean("showInNav").notNull().default(false),
  navLabel: text("navLabel"),
  sortOrder: integer("sortOrder").notNull().default(0),
  authorId: text("authorId"),
  authorName: text("authorName"),
  updatedById: text("updatedById"),
  updatedByName: text("updatedByName"),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export type Page = typeof page.$inferSelect

// --- Site content: inline-editable page copy/image overrides ---------------

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  // text | richtext | image
  type: text("type").notNull().default("text"),
  value: text("value").notNull().default(""),
  updatedById: text("updatedById"),
  updatedByName: text("updatedByName"),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export type SiteContent = typeof siteContent.$inferSelect

// --- Navigation & social links ---------------------------------------------

export const navItem = pgTable("nav_item", {
  id: serial("id").primaryKey(),
  // header | footer
  location: text("location").notNull().default("header"),
  label: text("label").notNull(),
  href: text("href").notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export type NavItem = typeof navItem.$inferSelect

export const socialLink = pgTable("social_link", {
  id: serial("id").primaryKey(),
  platform: text("platform").notNull(),
  url: text("url").notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
})

export type SocialLink = typeof socialLink.$inferSelect

// --- Content revisions (restorable snapshots) ------------------------------

export const revision = pgTable(
  "revision",
  {
    id: serial("id").primaryKey(),
    // content | page | site_content
    entityType: text("entityType").notNull(),
    entityId: text("entityId").notNull(),
    label: text("label").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    note: text("note"),
    createdById: text("createdById"),
    createdByName: text("createdByName"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (t) => [index("revision_entity_idx").on(t.entityType, t.entityId, t.createdAt)],
)

export type Revision = typeof revision.$inferSelect

// --- Activity log ----------------------------------------------------------

export const activityLog = pgTable(
  "activity_log",
  {
    id: serial("id").primaryKey(),
    userId: text("userId"),
    userName: text("userName"),
    userEmail: text("userEmail"),
    // e.g. content.save, content.publish, media.upload, user.role, auth.login
    action: text("action").notNull(),
    entityType: text("entityType"),
    entityId: text("entityId"),
    summary: text("summary").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)],
)

export type ActivityLog = typeof activityLog.$inferSelect

// --- Password recovery links (for admins when email is not configured) ----

export const recoveryLink = pgTable("recovery_link", {
  id: serial("id").primaryKey(),
  userId: text("userId").notNull(),
  email: text("email").notNull(),
  url: text("url").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
})

export type RecoveryLink = typeof recoveryLink.$inferSelect

// --- Analytics: first-party page views -------------------------------------

export const pageview = pgTable("pageview", {
  id: serial("id").primaryKey(),
  path: text("path").notNull(),
  referrer: text("referrer"),
  source: text("source"),
  country: text("country"),
  device: text("device"),
  sessionId: text("sessionId"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
})

export type Pageview = typeof pageview.$inferSelect

// --- Media library ---------------------------------------------------------

export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  pathname: text("pathname"),
  // image | video | audio | document | embed
  kind: text("kind").notNull().default("image"),
  filename: text("filename"),
  title: text("title"),
  alt: text("alt"),
  caption: text("caption"),
  description: text("description"),
  credit: text("credit"),
  // Folder / category used to organise the library.
  folder: text("folder").notNull().default("General"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  size: integer("size"),
  contentType: text("contentType"),
  uploadedById: text("uploadedById"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
})

export type Media = typeof media.$inferSelect

// --- Newsletter ------------------------------------------------------------

export const newsletterSubscriber = pgTable("newsletter_subscriber", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  // active | unsubscribed
  status: text("status").notNull().default("active"),
  source: text("source"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
})

export type NewsletterSubscriber = typeof newsletterSubscriber.$inferSelect
