"use server"

import { db } from "@/lib/db"
import { content, page, media, user as userTable, newsletterSubscriber } from "@/lib/db/schema"
import { getCurrentUser } from "@/lib/auth-helpers"
import { promoteDueScheduled } from "@/app/actions/content"
import { listRecentActivity } from "@/lib/activity"
import { and, asc, desc, eq, gte, inArray, ne, sql } from "drizzle-orm"

export type OverviewStats = {
  published: number
  drafts: number
  scheduled: number
  archived: number
  pagesTotal: number
  pagesPublished: number
  mediaCount: number
  upcomingEvents: number
  admins: number
  editors: number
  subscribers: number
}

export type OverviewEvent = {
  id: number
  title: string
  eventDate: Date | null
  location: string | null
  status: string
}

export async function getOverviewData() {
  const user = await getCurrentUser()
  if (!user) return null

  await promoteDueScheduled()

  const now = new Date()

  const [
    contentCounts,
    pageCounts,
    mediaCountRow,
    eventCountRow,
    userCounts,
    subscriberRow,
    activity,
    upcomingEvents,
    recentContent,
  ] = await Promise.all([
    db
      .select({
        published: sql<number>`count(*) filter (where ${content.status} = 'published')::int`,
        drafts: sql<number>`count(*) filter (where ${content.status} = 'draft')::int`,
        scheduled: sql<number>`count(*) filter (where ${content.status} = 'scheduled')::int`,
        archived: sql<number>`count(*) filter (where ${content.status} = 'archived')::int`,
      })
      .from(content),
    db
      .select({
        total: sql<number>`count(*)::int`,
        published: sql<number>`count(*) filter (where ${page.status} = 'published')::int`,
      })
      .from(page),
    db.select({ n: sql<number>`count(*)::int` }).from(media),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(content)
      .where(
        and(
          eq(content.type, "event"),
          gte(content.eventDate, now),
          inArray(content.status, ["published", "scheduled"]),
        ),
      ),
    db
      .select({
        admins: sql<number>`count(*) filter (where ${userTable.role} in ('super_admin','admin') and ${userTable.isActive} = true)::int`,
        editors: sql<number>`count(*) filter (where ${userTable.role} = 'editor' and ${userTable.isActive} = true)::int`,
      })
      .from(userTable),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(newsletterSubscriber)
      .where(eq(newsletterSubscriber.status, "active")),
    listRecentActivity(10),
    db
      .select({
        id: content.id,
        title: content.title,
        eventDate: content.eventDate,
        location: content.location,
        status: content.status,
      })
      .from(content)
      .where(
        and(
          eq(content.type, "event"),
          gte(content.eventDate, now),
          inArray(content.status, ["published", "scheduled"]),
        ),
      )
      .orderBy(asc(content.eventDate))
      .limit(5),
    db
      .select({
        id: content.id,
        title: content.title,
        type: content.type,
        status: content.status,
        updatedAt: content.updatedAt,
        updatedByName: content.updatedByName,
      })
      .from(content)
      .where(ne(content.status, "archived"))
      .orderBy(desc(content.updatedAt))
      .limit(5),
  ])

  const stats: OverviewStats = {
    published: contentCounts[0]?.published ?? 0,
    drafts: contentCounts[0]?.drafts ?? 0,
    scheduled: contentCounts[0]?.scheduled ?? 0,
    archived: contentCounts[0]?.archived ?? 0,
    pagesTotal: pageCounts[0]?.total ?? 0,
    pagesPublished: pageCounts[0]?.published ?? 0,
    mediaCount: mediaCountRow[0]?.n ?? 0,
    upcomingEvents: eventCountRow[0]?.n ?? 0,
    admins: userCounts[0]?.admins ?? 0,
    editors: userCounts[0]?.editors ?? 0,
    subscribers: subscriberRow[0]?.n ?? 0,
  }

  return {
    user,
    stats,
    activity,
    upcomingEvents: upcomingEvents as OverviewEvent[],
    recentContent,
  }
}
