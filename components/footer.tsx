import Link from "next/link"
import Image from "next/image"
import { getSiteContentMap, resolve } from "@/lib/site-content"
import { siteDefault } from "@/lib/site-content-registry"
import { getNavLinks, getSocialLinks, resolveNavHref } from "@/lib/navigation"

export async function Footer() {
  const currentYear = new Date().getFullYear()
  const [c, quickLinks, socialLinks] = await Promise.all([
    getSiteContentMap(),
    getNavLinks("footer"),
    getSocialLinks(),
  ])

  const logo = resolve(c, "site.logo", siteDefault("site.logo"))
  const brandName = resolve(c, "site.brandName", siteDefault("site.brandName"))
  const brandSuffix = resolve(c, "site.brandSuffix", siteDefault("site.brandSuffix"))
  const description = resolve(c, "footer.description", siteDefault("footer.description"))
  const tagline = resolve(c, "footer.tagline", siteDefault("footer.tagline"))
  const quickLinksHeading = resolve(c, "footer.quickLinksHeading", siteDefault("footer.quickLinksHeading"))
  const contactHeading = resolve(c, "footer.contactHeading", siteDefault("footer.contactHeading"))
  const socialHeading = resolve(c, "footer.socialHeading", siteDefault("footer.socialHeading"))
  const email = resolve(c, "contact.email", siteDefault("contact.email"))
  const phone = resolve(c, "contact.phone", siteDefault("contact.phone"))
  const location = resolve(c, "contact.location", siteDefault("contact.location"))
  const copyright = resolve(c, "footer.copyright", siteDefault("footer.copyright"))
  const founded = resolve(c, "footer.founded", siteDefault("footer.founded"))

  const telHref = `tel:${phone.replace(/[^0-9+]/g, "")}`

  return (
    <footer className="bg-background border-t border-gold/10 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-6">
              <div className="relative w-14 h-14">
                <Image src={logo || "/images/logo.png"} alt={`${brandName} ${brandSuffix}`} fill className="object-contain" />
              </div>
              <div>
                <span className="wordmark text-gold text-xl block">{brandName}</span>
                <span className="text-cream/50 text-xs tracking-widest uppercase">{brandSuffix}</span>
              </div>
            </Link>
            <p className="text-cream/50 text-sm leading-relaxed mb-4">{description}</p>
            <p className="text-gold/60 text-sm italic">{tagline}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading text-cream text-lg mb-6 tracking-wide">{quickLinksHeading}</h4>
            <nav className="flex flex-col gap-3" aria-label="Footer navigation">
              {quickLinks.map((link) => (
                <Link
                  key={`${link.href}-${link.label}`}
                  href={resolveNavHref(link.href, false)}
                  className="text-cream/50 hover:text-gold transition-colors text-sm"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-cream text-lg mb-6 tracking-wide">{contactHeading}</h4>
            <div className="flex flex-col gap-3 text-sm">
              <a href={`mailto:${email}`} className="text-cream/50 hover:text-gold transition-colors break-all">
                {email}
              </a>
              <a href={telHref} className="text-cream/50 hover:text-gold transition-colors">
                {phone}
              </a>
              <span className="text-cream/50">{location}</span>
            </div>
          </div>

          {/* Social */}
          <div>
            <h4 className="font-heading text-cream text-lg mb-6 tracking-wide">{socialHeading}</h4>
            <div className="flex flex-col gap-3">
              {socialLinks.map((social) => (
                <a
                  key={`${social.href}-${social.label}`}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cream/50 hover:text-gold transition-colors text-sm"
                >
                  {social.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-gold/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm">
            <p className="text-cream/40">
              © {currentYear} {copyright}
            </p>
            <p className="text-cream/40">{founded}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
