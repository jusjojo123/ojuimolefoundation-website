import Image from "next/image"
import { getFeaturedByType, getPublishedByTypes } from "@/lib/public-content"
import { VideoPlayer } from "@/components/video-player"
import { contentTypeLabel } from "@/lib/content-config"
import type { Content } from "@/lib/db/schema"
import { getSiteContentMap, resolve } from "@/lib/site-content"
import { siteDefault } from "@/lib/site-content-registry"

export async function Media() {
  const [featured, articles, c] = await Promise.all([
    getFeaturedByType("documentary"),
    getPublishedByTypes(["article", "news", "interview"], 6),
    getSiteContentMap(),
  ])
  const r = (key: string) => resolve(c, key, siteDefault(key))

  const categories = [
    { title: r("media.cat1.title"), desc: r("media.cat1.desc"), icon: "M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" },
    { title: r("media.cat2.title"), desc: r("media.cat2.desc"), icon: "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" },
    { title: r("media.cat3.title"), desc: r("media.cat3.desc"), icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" },
    { title: r("media.cat4.title"), desc: r("media.cat4.desc"), icon: "M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" },
  ]

  return (
    <section id="media" className="py-24 lg:py-32 bg-card relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16 lg:mb-20">
          <span className="text-gold/70 text-sm tracking-[0.3em] uppercase mb-4 block">
            {r("media.eyebrow")}
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl text-cream tracking-wide mb-6">
            {r("media.heading")}
          </h2>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-gold to-transparent mx-auto mb-6" />
          <p className="text-cream/60 text-lg max-w-2xl mx-auto">
            {r("media.intro")}
          </p>
        </div>

        {/* Featured Documentary */}
        <div className="relative mb-16">
          <div className="relative aspect-video rounded overflow-hidden bg-muted border border-gold/10">
            {featured ? (
              <>
                {featured.coverImage && (
                  <Image
                    src={featured.coverImage}
                    alt={featured.title}
                    fill
                    className="object-cover opacity-60"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                {featured.videoUrl ? (
                  <VideoPlayer url={featured.videoUrl} poster={featured.coverImage} title={featured.title} />
                ) : null}
                <div className="absolute bottom-0 left-0 right-0 p-8 z-10 pointer-events-none">
                  <span className="text-gold/70 text-sm tracking-wider uppercase">{r("media.featuredLabel")}</span>
                  <h3 className="font-heading text-2xl lg:text-3xl text-cream mt-2">{featured.title}</h3>
                  {featured.excerpt && (
                    <p className="text-cream/60 mt-2 max-w-2xl">{featured.excerpt}</p>
                  )}
                </div>
              </>
            ) : (
              <>
                <Image
                  src="/images/documentary-filming.jpg"
                  alt="Documentary filmmaking in progress"
                  fill
                  className="object-cover opacity-60"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-full border-2 border-gold/50 flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gold ml-1" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                    <p className="text-gold/70 text-sm tracking-wider">{r("media.fallbackPlaceholder")}</p>
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-8 z-10">
                  <span className="text-gold/70 text-sm tracking-wider uppercase">{r("media.featuredLabel")}</span>
                  <h3 className="font-heading text-2xl lg:text-3xl text-cream mt-2">{r("media.fallbackTitle")}</h3>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Project Categories */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <div
              key={category.title}
              className="bg-background/50 rounded p-6 border border-gold/10 hover:border-gold/20 transition-colors group text-center"
            >
              <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-gold/20 transition-colors">
                <svg className="w-6 h-6 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={category.icon} />
                </svg>
              </div>
              <h4 className="text-cream font-medium mb-2">{category.title}</h4>
              <p className="text-cream/50 text-sm">{category.desc}</p>
            </div>
          ))}
        </div>

        {/* Articles Section */}
        <div className="mt-20">
          <h3 className="font-heading text-2xl text-cream text-center mb-10 tracking-wide">
            {r("media.articlesHeading")}
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            {articles.length > 0
              ? articles.map((item) => <ArticleCard key={item.id} item={item} />)
              : [1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-background/50 rounded overflow-hidden border border-gold/10"
                  >
                    <div className="aspect-[4/3] bg-muted flex items-center justify-center">
                      <div className="text-center p-4">
                        <svg className="w-12 h-12 text-gold/20 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <p className="text-cream/40 text-sm tracking-wider">{r("media.articlesPlaceholderImage")}</p>
                      </div>
                    </div>
                    <div className="p-6">
                      <span className="text-gold/60 text-xs tracking-wider uppercase">{r("media.articlesPlaceholderLabel")}</span>
                      <h4 className="text-cream font-medium mt-2 mb-2">{r("media.articlesPlaceholderTitle")}</h4>
                      <p className="text-cream/50 text-sm">{r("media.articlesPlaceholderText")}</p>
                    </div>
                  </div>
                ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function ArticleCard({ item }: { item: Content }) {
  return (
    <article className="bg-background/50 rounded overflow-hidden border border-gold/10 hover:border-gold/20 transition-colors group">
      <div className="aspect-[4/3] bg-muted relative overflow-hidden">
        {item.coverImage ? (
          <Image
            src={item.coverImage}
            alt={item.title}
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-12 h-12 text-gold/20" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>
      <div className="p-6">
        <span className="text-gold/60 text-xs tracking-wider uppercase">
          {item.category ?? contentTypeLabel(item.type)}
        </span>
        <h4 className="text-cream font-medium mt-2 mb-2 text-balance">{item.title}</h4>
        {item.excerpt && <p className="text-cream/50 text-sm text-pretty">{item.excerpt}</p>}
      </div>
    </article>
  )
}
