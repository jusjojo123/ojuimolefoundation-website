import Link from "next/link"
import { getOverviewData } from "@/app/actions/overview"
import { contentTypeLabel } from "@/lib/content-config"
import { ROLE_LABELS } from "@/lib/auth-helpers"

export const dynamic = "force-dynamic"

function formatDateTime(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default async function DashboardOverviewPage() {
  const data = await getOverviewData()
  if (!data) return null
  const { user, stats, activity, upcomingEvents, recentContent } = data

  const cards: { label: string; value: number; sub?: string; href: string }[] = [
    { label: "Published articles", value: stats.published, sub: `${stats.archived} archived`, href: "/admin/dashboard/content-list?status=published" },
    { label: "Draft articles", value: stats.drafts, href: "/admin/dashboard/content-list?status=draft" },
    { label: "Scheduled posts", value: stats.scheduled, href: "/admin/dashboard/content-list?status=scheduled" },
    { label: "Website pages", value: stats.pagesTotal, sub: `${stats.pagesPublished} published`, href: "/admin/dashboard/pages" },
    { label: "Media library", value: stats.mediaCount, sub: "files & links", href: "/admin/dashboard/media" },
    { label: "Upcoming events", value: stats.upcomingEvents, href: "/admin/dashboard/content-list?type=event" },
    { label: "Registered administrators", value: stats.admins, sub: `${stats.editors} editors`, href: user.isSuperAdmin ? "/admin/dashboard/users" : "/admin/dashboard" },
  ]

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold/60">
            {ROLE_LABELS[user.role]} Dashboard
          </p>
          <h1 className="font-heading text-3xl text-cream mt-1">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="text-cream/50 text-sm mt-1">
            Here is what is happening across the Ojú Ìmọ́lẹ̀ Media Foundation website.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/dashboard/new"
            className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-5 py-2.5 text-sm hover:opacity-90 transition-opacity"
          >
            + New Content
          </Link>
          {user.isAdmin && (
            <Link
              href="/admin/dashboard/content"
              className="rounded-md border border-gold/40 text-gold px-5 py-2.5 text-sm hover:bg-gold/10 transition-colors"
            >
              Edit Website Content
            </Link>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-lg bg-card border border-border px-4 sm:px-5 py-4 hover:border-gold/30 transition-colors"
          >
            <p className="text-3xl font-heading gold-text-gradient">{card.value}</p>
            <p className="text-[11px] sm:text-xs uppercase tracking-wider text-cream/50 mt-1">
              {card.label}
            </p>
            {card.sub && <p className="text-[11px] text-cream/30 mt-0.5">{card.sub}</p>}
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent activity */}
        <section className="rounded-lg bg-card border border-border">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-heading text-lg text-cream">Recent Administrative Activity</h2>
            {user.isAdmin && (
              <Link href="/admin/dashboard/activity" className="text-xs text-gold hover:underline">
                View all
              </Link>
            )}
          </div>
          {activity.length === 0 ? (
            <p className="px-5 py-6 text-sm text-cream/40">No activity recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {activity.map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-sm text-cream/80">{a.summary}</p>
                  <p className="text-xs text-cream/35 mt-0.5">
                    {formatDateTime(a.createdAt)}
                    {a.userEmail ? ` · ${a.userEmail}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          {/* Upcoming events */}
          <section className="rounded-lg bg-card border border-border">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-heading text-lg text-cream">Upcoming Events</h2>
              <Link href="/admin/dashboard/new?type=event" className="text-xs text-gold hover:underline">
                Add event
              </Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="px-5 py-5 text-sm text-cream/40">
                No upcoming events are scheduled. Add an event to feature it on the website.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {upcomingEvents.map((ev) => (
                  <li key={ev.id} className="px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-cream truncate">{ev.title}</p>
                      <p className="text-xs text-cream/40">
                        {ev.eventDate ? formatDateTime(ev.eventDate) : "Date to be confirmed"}
                        {ev.location ? ` · ${ev.location}` : ""}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-gold/70 bg-gold/10 rounded px-1.5 py-0.5 shrink-0">
                      {ev.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recently updated */}
          <section className="rounded-lg bg-card border border-border">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-heading text-lg text-cream">Recently Updated Content</h2>
              <Link href="/admin/dashboard/content-list" className="text-xs text-gold hover:underline">
                All content
              </Link>
            </div>
            {recentContent.length === 0 ? (
              <p className="px-5 py-5 text-sm text-cream/40">Nothing here yet. Create your first item.</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentContent.map((item) => (
                  <li key={item.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-cream truncate">{item.title}</p>
                      <p className="text-xs text-cream/40">
                        {contentTypeLabel(item.type)} · {item.status}
                        {item.updatedByName ? ` · ${item.updatedByName}` : ""}
                      </p>
                    </div>
                    <Link
                      href={`/admin/dashboard/edit/${item.id}`}
                      className="text-xs text-gold hover:underline shrink-0"
                    >
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
