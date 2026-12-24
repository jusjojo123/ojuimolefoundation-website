import { getSiteContentMap, resolve } from "@/lib/site-content"
import { siteDefault } from "@/lib/site-content-registry"
import { getNavLinks, resolveNavHref } from "@/lib/navigation"
import { HeaderClient } from "./header-client"

export async function Header() {
  const [c, links] = await Promise.all([getSiteContentMap(), getNavLinks("header")])

  return (
    <HeaderClient
      logo={resolve(c, "site.logo", siteDefault("site.logo"))}
      brandName={resolve(c, "site.brandName", siteDefault("site.brandName"))}
      brandSuffix={resolve(c, "site.brandSuffix", siteDefault("site.brandSuffix"))}
      navLinks={links.map((l) => ({ label: l.label, href: resolveNavHref(l.href, true) }))}
    />
  )
}
