import Image from "next/image";
import { getSiteContentMap, resolve } from "@/lib/site-content";
import { siteDefault } from "@/lib/site-content-registry";

export async function SpiritualHeritage() {
  const c = await getSiteContentMap();
  const r = (key: string) => resolve(c, key, siteDefault(key));

  const teachings = [1, 2, 3, 4, 5].map((n) => ({
    title: r(`spiritual.teaching${n}.title`),
    subtitle: r(`spiritual.teaching${n}.subtitle`),
    description: r(`spiritual.teaching${n}.desc`),
  }));

  const resources = [1, 2, 3].map((n) => ({
    title: r(`spiritual.resource${n}.title`),
    description: r(`spiritual.resource${n}.desc`),
    status: r(`spiritual.resource${n}.status`),
  }));

  return (
    <section id="spiritual-heritage" className="py-24 lg:py-32 bg-background relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-gold/5 via-transparent to-transparent pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Header */}
        <div className="text-center mb-16 lg:mb-20">
          <p className="text-gold/60 text-sm tracking-[0.3em] uppercase mb-4">{r("spiritual.eyebrow")}</p>
          <h2 className="font-heading text-3xl md:text-4xl lg:text-5xl text-cream mb-6">
            {r("spiritual.heading")}
          </h2>
          <div className="w-24 h-px bg-gradient-to-r from-transparent via-gold to-transparent mx-auto mb-8" />
          <p className="text-cream/70 text-lg max-w-3xl mx-auto leading-relaxed">
            {r("spiritual.intro")}
          </p>
        </div>

        {/* Isese Section */}
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-20">
          <div>
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-gold/20">
              <Image
                src={r("spiritual.isese.image") || "/placeholder.svg"}
                alt={r("spiritual.isese.imageAlt")}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
            </div>
          </div>
          <div>
            <p className="text-gold/60 text-sm tracking-[0.2em] uppercase mb-3">{r("spiritual.isese.eyebrow")}</p>
            <h3 className="font-heading text-2xl md:text-3xl text-cream mb-6">
              {r("spiritual.isese.title")}
            </h3>
            <div className="space-y-4 text-cream/70 leading-relaxed">
              <p>{r("spiritual.isese.p1")}</p>
              <p>{r("spiritual.isese.p2")}</p>
              <p>{r("spiritual.isese.p3")}</p>
            </div>
          </div>
        </div>

        {/* About Ifá Section */}
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center mb-20">
          <div className="order-2 lg:order-1">
            <p className="text-gold/60 text-sm tracking-[0.2em] uppercase mb-3">{r("spiritual.ifa.eyebrow")}</p>
            <h3 className="font-heading text-2xl md:text-3xl text-cream mb-6">
              {r("spiritual.ifa.title")}
            </h3>
            <div className="space-y-4 text-cream/70 leading-relaxed">
              <p>{r("spiritual.ifa.p1")}</p>
              <p>{r("spiritual.ifa.p2")}</p>
              <p>{r("spiritual.ifa.p3")}</p>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden border border-gold/20">
              <Image
                src={r("spiritual.ifa.image") || "/placeholder.svg"}
                alt={r("spiritual.ifa.imageAlt")}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>

        {/* Orisa Tradition of Trinidad and Tobago */}
        <div className="mb-20">
          <div className="bg-card/30 border border-gold/10 rounded-lg p-8 lg:p-12">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-10">
                <h3 className="font-heading text-2xl md:text-3xl text-cream mb-4 text-balance">
                  {r("spiritual.orisa.title")}
                </h3>
                <div className="w-16 h-px bg-gold/30 mx-auto" />
              </div>
              <div className="space-y-4 text-cream/70 leading-relaxed">
                <p>{r("spiritual.orisa.p1")}</p>
                <p>{r("spiritual.orisa.p2")}</p>
                <p>{r("spiritual.orisa.p3")}</p>
                <p>{r("spiritual.orisa.p4")}</p>
                <p>{r("spiritual.orisa.p5")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Core Teachings */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <p className="text-gold/60 text-sm tracking-[0.2em] uppercase mb-3">{r("spiritual.teachings.eyebrow")}</p>
            <h3 className="font-heading text-2xl md:text-3xl text-cream mb-4">
              {r("spiritual.teachings.title")}
            </h3>
            <div className="w-16 h-px bg-gold/30 mx-auto" />
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachings.map((teaching, i) => (
              <div
                key={i}
                className="bg-card/50 border border-gold/10 rounded-lg p-6 hover:border-gold/30 transition-colors"
              >
                <h4 className="font-heading text-xl text-gold mb-1">{teaching.title}</h4>
                <p className="text-cream/80 text-sm mb-3 italic">{teaching.subtitle}</p>
                <p className="text-cream/60 text-sm leading-relaxed">{teaching.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Educational Resources */}
        <div className="bg-card/30 border border-gold/10 rounded-lg p-8 lg:p-12">
          <div className="text-center mb-10">
            <p className="text-gold/60 text-sm tracking-[0.2em] uppercase mb-3">{r("spiritual.edu.eyebrow")}</p>
            <h3 className="font-heading text-2xl md:text-3xl text-cream mb-4">
              {r("spiritual.edu.title")}
            </h3>
            <p className="text-cream/60 max-w-2xl mx-auto">{r("spiritual.edu.intro")}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {resources.map((resource, i) => (
              <div key={i} className="bg-background/50 border border-gold/10 rounded-lg p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-gold/10 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h4 className="font-heading text-lg text-cream mb-2">{resource.title}</h4>
                <p className="text-cream/60 text-sm leading-relaxed mb-4">{resource.description}</p>
                <span className="inline-block text-gold/70 text-xs tracking-wider uppercase border border-gold/20 px-3 py-1 rounded-full">
                  {resource.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Closing Statement */}
        <div className="text-center mt-16 max-w-3xl mx-auto">
          <div className="w-16 h-px bg-gold/30 mx-auto mb-8" />
          <p className="text-cream/60 italic leading-relaxed">&ldquo;{r("spiritual.closing")}&rdquo;</p>
        </div>
      </div>
    </section>
  );
}
