"use client"

import { useMemo, useState, useTransition } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { saveSiteContentBatch, resetSiteContent } from "@/app/actions/site-content"
import { MediaUploader } from "@/components/admin/media-uploader"
import type { SiteGroup } from "@/lib/site-content-registry"

type Props = {
  groups: SiteGroup[]
  saved: Record<string, string>
  meta: Record<string, { updatedByName: string | null; updatedAt: string }>
}

const inputClass =
  "w-full rounded-md bg-background border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60 transition-colors"

export function SiteContentManager({ groups, saved, meta }: Props) {
  const router = useRouter()
  const [activeGroup, setActiveGroup] = useState(groups[0]?.id ?? "")
  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    for (const group of groups) {
      for (const field of group.fields) {
        initial[field.key] = saved[field.key] ?? field.default
      }
    }
    return initial
  })
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [savingKey, setSavingKey] = useState<string | null>(null)

  const group = useMemo(() => groups.find((g) => g.id === activeGroup) ?? groups[0], [groups, activeGroup])

  const changedEntries = useMemo(() => {
    const entries: { key: string; value: string }[] = []
    for (const g of groups) {
      for (const field of g.fields) {
        const baseline = saved[field.key] ?? field.default
        if ((values[field.key] ?? "") !== baseline) {
          entries.push({ key: field.key, value: values[field.key] ?? "" })
        }
      }
    }
    return entries
  }, [groups, saved, values])

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setMessage(null)
  }

  function saveAll() {
    if (changedEntries.length === 0) {
      setMessage({ ok: true, text: "No changes to save." })
      return
    }
    setMessage(null)
    startTransition(async () => {
      const res = await saveSiteContentBatch(changedEntries)
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      setMessage({ ok: true, text: `Saved ${changedEntries.length} change${changedEntries.length === 1 ? "" : "s"}. The live website is updated.` })
      router.refresh()
    })
  }

  function resetField(key: string, fallback: string) {
    setMessage(null)
    setSavingKey(key)
    startTransition(async () => {
      const res = await resetSiteContent(key)
      setSavingKey(null)
      if (!res.ok) {
        setMessage({ ok: false, text: res.error })
        return
      }
      setValues((prev) => ({ ...prev, [key]: fallback }))
      setMessage({ ok: true, text: "Field reset to its original text." })
      router.refresh()
    })
  }

  if (!group) return null

  return (
    <div className="flex flex-col gap-5 pb-24">
      {/* Group selector */}
      <div className="flex flex-col gap-2">
        <label htmlFor="content-section" className="text-sm text-cream/70">
          Choose a part of the website to edit
        </label>
        <select
          id="content-section"
          value={group.id}
          onChange={(e) => {
            setActiveGroup(e.target.value)
            setMessage(null)
          }}
          className="w-full sm:max-w-md rounded-md bg-card border border-border px-4 py-2.5 text-cream outline-none focus:border-gold/60"
        >
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
        <p className="text-sm text-cream/50">{group.description}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setActiveGroup(g.id)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              g.id === group.id
                ? "border-gold/60 bg-gold/15 text-gold"
                : "border-border text-cream/60 hover:text-cream"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <section className="rounded-lg bg-card border border-border p-5 flex flex-col gap-5">
        <h2 className="font-heading text-xl text-cream">{group.label}</h2>
        {group.fields.map((field) => {
          const value = values[field.key] ?? ""
          const isOverride = saved[field.key] !== undefined
          const info = meta[field.key]
          return (
            <div key={field.key} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={`field-${field.key}`} className="text-sm text-cream/80">
                  {field.label}
                  {isOverride && (
                    <span className="ml-2 text-[10px] uppercase tracking-wider text-gold/70 bg-gold/10 rounded px-1.5 py-0.5">
                      Edited
                    </span>
                  )}
                </label>
                {isOverride && (
                  <button
                    type="button"
                    onClick={() => resetField(field.key, field.default)}
                    disabled={pending && savingKey === field.key}
                    className="text-xs text-cream/50 hover:text-gold transition-colors disabled:opacity-40"
                  >
                    {pending && savingKey === field.key ? "Resetting…" : "Reset to original"}
                  </button>
                )}
              </div>

              {field.type === "image" ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative w-full sm:w-56 aspect-video rounded-md overflow-hidden border border-border bg-background shrink-0">
                    {value ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={value} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Image src="/placeholder.svg" alt="" fill className="object-contain opacity-30" />
                    )}
                  </div>
                  <div className="flex-1 flex flex-col gap-2">
                    <MediaUploader accept="image" onUploaded={(url) => setValue(field.key, url)} label={value ? "Replace image" : "Upload image"} />
                    <input
                      id={`field-${field.key}`}
                      value={value}
                      onChange={(e) => setValue(field.key, e.target.value)}
                      className={inputClass}
                      placeholder="/images/… or https://…"
                    />
                  </div>
                </div>
              ) : field.type === "textarea" ? (
                <textarea
                  id={`field-${field.key}`}
                  value={value}
                  onChange={(e) => setValue(field.key, e.target.value)}
                  rows={Math.min(8, Math.max(3, Math.ceil(value.length / 90)))}
                  className={`${inputClass} leading-relaxed`}
                />
              ) : (
                <input
                  id={`field-${field.key}`}
                  value={value}
                  onChange={(e) => setValue(field.key, e.target.value)}
                  className={inputClass}
                  placeholder={field.type === "url" ? "https://… or /page or #section" : undefined}
                />
              )}
              {field.help && <p className="text-xs text-cream/40">{field.help}</p>}
              {info?.updatedByName && (
                <p className="text-xs text-cream/30">
                  Last edited by {info.updatedByName} on {new Date(info.updatedAt).toLocaleString()}
                </p>
              )}
            </div>
          )
        })}
      </section>

      {/* Sticky save bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gold/20 bg-background/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={saveAll}
            disabled={pending || changedEntries.length === 0}
            className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-6 py-2.5 text-sm hover:opacity-90 disabled:opacity-40"
          >
            {pending ? "Saving…" : changedEntries.length > 0 ? `Save ${changedEntries.length} Change${changedEntries.length === 1 ? "" : "s"}` : "All Changes Saved"}
          </button>
          {message && (
            <span role="status" className={`text-sm ${message.ok ? "text-green-400" : "text-red-400"}`}>
              {message.text}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
