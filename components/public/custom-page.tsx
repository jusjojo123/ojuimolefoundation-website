import Image from "next/image"
import Link from "next/link"
import type { Page, PageSection } from "@/lib/db/schema"
import { RichContent } from "@/components/public/rich-content"
import { GalleryViewer } from "@/components/public/gallery-viewer"
import { VideoEmbed } from "@/components/public/video-embed"

function SectionBody({ html, className }: { html?: string; className?: string }) {
  if (!html) return null
  return <RichContent html={html} className={className ?? "text-cream/70 leading-relaxed space-y-4"} />
}

function Section({ section }: { section: PageSection }) {
  switch (section.type) {
    case "hero":
      return (
        <section className="relative overflow-hidden border-b border-gold/10">
          {section.image ? (
            <>
              <Image
                src={section.image}
                alt={section.imageAlt || section.heading || ""}
                fill
                priority
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-gold/10 via-transparent to-transparent" />
          )}
          <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:px-6 lg:py-32">
            {section.subheading && (
              <p className="text-xs uppercase tracking-[0.3em] text-gold/70">{section.subheading}</p>
            )}
            {section.heading && (
              <h1 className="mt-4 font-heading text-4xl text-cream text-balance lg:text-5xl">
                {section.heading}
              </h1>
            )}
            <div className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />
            {section.body && (
              <SectionBody html={section.body} className="mx-auto mt-6 max-w-2xl text-cream/70 leading-relaxed space-y-4" />
            )}
            {section.buttonLabel && section.buttonHref && (
              <Link
                href={section.buttonHref}
                className="mt-8 inline-block rounded gold-gradient px-8 py-3 font-heading text-sm uppercase tracking-[0.2em] text-primary-foreground hover:opacity-90 transition-opacity"
              >
                {section.buttonLabel}
              </Link>
            )}
          </div>
        </section>
      )

    case "richText":
      return (
        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          {section.heading && (
            <h2 className="font-heading text-2xl text-cream mb-4 text-balance sm:text-3xl">
              {section.heading}
            </h2>
          )}
          {section.subheading && <p className="text-gold/70 text-sm uppercase tracking-[0.2em] mb-4">{section.subheading}</p>}
          <SectionBody html={section.body} />
        </section>
      )

    case "imageText":
      return (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-12 ${section.image ? "" : "lg:grid-cols-1"}`}>
            {section.image && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-gold/15">
                <Image
                  src={section.image}
                  alt={section.imageAlt || section.heading || ""}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            )}
            <div>
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.2em] text-gold/70 mb-2">{section.subheading}</p>
              )}
              {section.heading && (
                <h2 className="font-heading text-2xl text-cream mb-4 text-balance sm:text-3xl">
                  {section.heading}
                </h2>
              )}
              <SectionBody html={section.body} />
              {section.buttonLabel && section.buttonHref && (
                <Link
                  href={section.buttonHref}
                  className="mt-6 inline-block rounded border border-gold/40 px-6 py-2.5 text-sm text-gold hover:bg-gold/10 transition-colors"
                >
                  {section.buttonLabel}
                </Link>
              )}
            </div>
          </div>
        </section>
      )

    case "gallery":
      return (
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          {section.heading && (
            <h2 className="font-heading text-2xl text-cream mb-6 text-balance sm:text-3xl">{section.heading}</h2>
          )}
          {section.subheading && <p className="text-cream/60 mb-6">{section.subheading}</p>}
          {section.gallery && section.gallery.length > 0 ? (
            <GalleryViewer images={section.gallery} />
          ) : (
            <p className="text-sm text-cream/40">No photographs have been added to this gallery yet.</p>
          )}
        </section>
      )

    case "video":
      return (
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          {section.heading && (
            <h2 className="font-heading text-2xl text-cream mb-6 text-balance sm:text-3xl">{section.heading}</h2>
          )}
          {section.videoUrl && <VideoEmbed url={section.videoUrl} title={section.heading || "Video"} />}
          <SectionBody html={section.body} className="mt-6 text-cream/70 leading-relaxed space-y-4" />
        </section>
      )

    case "quote":
      return (
        <section className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
          <div className="mx-auto mb-6 h-px w-16 bg-gold/40" />
          <blockquote className="font-heading text-xl leading-relaxed text-cream/90 text-balance sm:text-2xl">
            &ldquo;{section.quote || section.body}&rdquo;
          </blockquote>
          {section.attribution && (
            <p className="mt-4 text-sm uppercase tracking-wider text-gold/70">{section.attribution}</p>
          )}
        </section>
      )

    case "cta":
      return (
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <div className="rounded-lg border border-gold/20 bg-card/50 p-8 text-center lg:p-12">
            {section.heading && (
              <h2 className="font-heading text-2xl text-cream mb-3 text-balance sm:text-3xl">
                {section.heading}
              </h2>
            )}
            {section.body && <SectionBody html={section.body} className="text-cream/70 leading-relaxed space-y-4 max-w-2xl mx-auto" />}
            {section.buttonLabel && section.buttonHref && (
              <Link
                href={section.buttonHref}
                className="mt-7 inline-block rounded gold-gradient px-8 py-3 font-heading text-sm uppercase tracking-[0.2em] text-primary-foreground hover:opacity-90 transition-opacity"
              >
                {section.buttonLabel}
              </Link>
            )}
          </div>
        </section>
      )

    default:
      return null
  }
}

/** Renders a CMS-built page (sections in the order chosen by the admin). */
export function CustomPage({ page }: { page: Page }) {
  const hasHero = page.sections.some((s) => s.type === "hero")
  return (
    <article>
      {!hasHero && (
        <header className="mx-auto max-w-4xl px-4 pt-12 pb-4 text-center sm:px-6">
          <h1 className="font-heading text-4xl text-cream text-balance">{page.title}</h1>
          {page.excerpt && <p className="mt-4 text-cream/60 text-lg text-pretty">{page.excerpt}</p>}
          <div className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-gold to-transparent" />
        </header>
      )}
      {page.sections.map((section) => (
        <Section key={section.id} section={section} />
      ))}
    </article>
  )
}
