"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { saveNavLinks, saveSocialLinks } from "@/app/actions/navigation"

type NavRow = { id: number; label: string; href: string; visible: boolean }
type SocialRow = { id: number; platform: string; url: string; visible: boolean }

const inputClass =
  "w-full rounded-md bg-background border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60 transition-colors"
const smallBtn =
  "rounded border border-border px-2 py-1 text-xs text-cream/70 hover:border-gold/40 hover:text-cream disabled:opacity-40"

function LinkEditor({
  title,
  description,
  location,
  initial,
}: {
  title: string
  description: string
  location: "header" | "footer"
  initial: NavRow[]
}) {
  const router = useRouter()
  const [items, setItems] = useState<{ label: string; href: string; visible: boolean }[]>(
    initial.map(({ label, href, visible }) => ({ label, href, visible })),
  )
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  function update(index: number, patch: Partial<{ label: string; href: string; visible: boolean }>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }
  function move(index: number, dir: -1 | 1) {
    const to = index + dir
    if (to < 0 || to >= items.length) return
    setItems((prev) => {
      const next = [...prev]
      const [it] = next.splice(index, 1)
      next.splice(to, 0, it)
      return next
    })
  }
  function add() {
    setItems((prev) => [...prev, { label: "", href: "", visible: true }])
  }
  function remove(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }
  function save() {
    setMessage(null)
    startTransition(async () => {
      const res = await saveNavLinks(location, items)
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      setMessage({ ok: true, text: "Menu saved and live on the website." })
      router.refresh()
    })
  }

  return (
    <section className="rounded-lg bg-card border border-border p-5 flex flex-col gap-4">
      <div>
        <h2 className="font-heading text-xl text-cream">{title}</h2>
        <p className="text-sm text-cream/50 mt-1">{description}</p>
      </div>
      <div className="flex flex-col gap-2">
        {items.map((item, index) => (
          <div key={index} className="flex flex-col sm:flex-row gap-2 rounded-md border border-border p-3">
            <input
              value={item.label}
              onChange={(e) => update(index, { label: e.target.value })}
              className={`${inputClass} sm:w-44`}
              placeholder="Label"
              aria-label={`Menu item ${index + 1} label`}
            />
            <input
              value={item.href}
              onChange={(e) => update(index, { href: e.target.value })}
              className={`${inputClass} flex-1`}
              placeholder="Link e.g. #about, /events or https://…"
              aria-label={`Menu item ${index + 1} link`}
            />
            <div className="flex items-center gap-2 shrink-0">
              <label className="flex items-center gap-1.5 text-xs text-cream/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.visible}
                  onChange={(e) => update(index, { visible: e.target.checked })}
                  className="h-4 w-4 accent-[#c9a227]"
                />
                Visible
              </label>
              <button type="button" className={smallBtn} onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up">↑</button>
              <button type="button" className={smallBtn} onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label="Move down">↓</button>
              <button type="button" className="rounded border border-red-900/50 px-2 py-1 text-xs text-red-400/80 hover:text-red-400" onClick={() => remove(index)}>Remove</button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-cream/40">No menu items. Add one below.</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={add} className="rounded-md border border-border px-4 py-2 text-sm text-cream/80 hover:border-gold/40 hover:text-cream">
          + Add Menu Item
        </button>
        <button type="button" onClick={save} disabled={pending} className="rounded-md gold-gradient text-primary-foreground font-medium px-5 py-2 text-sm hover:opacity-90 disabled:opacity-50">
          {pending ? "Saving…" : "Save Menu"}
        </button>
        {message && (
          <span className={`text-sm ${message.ok ? "text-green-400" : "text-red-400"}`}>{message.text}</span>
        )}
      </div>
    </section>
  )
}

export function NavigationManager({
  header,
  footer,
  social,
}: {
  header: NavRow[]
  footer: NavRow[]
  social: SocialRow[]
}) {
  const router = useRouter()
  const [socialItems, setSocialItems] = useState<{ platform: string; url: string; visible: boolean }[]>(
    social.map(({ platform, url, visible }) => ({ platform, url, visible })),
  )
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  function updateSocial(index: number, patch: Partial<{ platform: string; url: string; visible: boolean }>) {
    setSocialItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }
  function saveSocial() {
    setMessage(null)
    startTransition(async () => {
      const res = await saveSocialLinks(socialItems)
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      setMessage({ ok: true, text: "Social links saved." })
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <LinkEditor
        title="Header Menu"
        description="Main navigation shown at the top of the website. Use #section links for homepage sections or /page for other pages. Published custom pages marked ‘Show in menu’ are added automatically."
        location="header"
        initial={header}
      />
      <LinkEditor
        title="Footer Quick Links"
        description="Links shown in the footer under Quick Links."
        location="footer"
        initial={footer}
      />

      <section className="rounded-lg bg-card border border-border p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-xl text-cream">Social Media Links</h2>
          <p className="text-sm text-cream/50 mt-1">Shown in the footer and contact section.</p>
        </div>
        <div className="flex flex-col gap-2">
          {socialItems.map((item, index) => (
            <div key={index} className="flex flex-col sm:flex-row gap-2 rounded-md border border-border p-3">
              <input
                value={item.platform}
                onChange={(e) => updateSocial(index, { platform: e.target.value })}
                className={`${inputClass} sm:w-44`}
                placeholder="Platform (e.g. Facebook)"
                aria-label={`Social link ${index + 1} name`}
              />
              <input
                value={item.url}
                onChange={(e) => updateSocial(index, { url: e.target.value })}
                className={`${inputClass} flex-1`}
                placeholder="https://…"
                aria-label={`Social link ${index + 1} address`}
              />
              <div className="flex items-center gap-2 shrink-0">
                <label className="flex items-center gap-1.5 text-xs text-cream/70 cursor-pointer">
                  <input type="checkbox" checked={item.visible} onChange={(e) => updateSocial(index, { visible: e.target.checked })} className="h-4 w-4 accent-[#c9a227]" />
                  Visible
                </label>
                <button type="button" className="rounded border border-red-900/50 px-2 py-1 text-xs text-red-400/80 hover:text-red-400" onClick={() => setSocialItems((prev) => prev.filter((_, i) => i !== index))}>
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSocialItems((prev) => [...prev, { platform: "", url: "", visible: true }])}
            className="rounded-md border border-border px-4 py-2 text-sm text-cream/80 hover:border-gold/40 hover:text-cream"
          >
            + Add Social Link
          </button>
          <button
            type="button"
            onClick={saveSocial}
            disabled={pending}
            className="rounded-md gold-gradient text-primary-foreground font-medium px-5 py-2 text-sm hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save Social Links"}
          </button>
          {message && (
            <span className={`text-sm ${message.ok ? "text-green-400" : "text-red-400"}`}>{message.text}</span>
          )}
        </div>
      </section>
    </div>
  )
}
