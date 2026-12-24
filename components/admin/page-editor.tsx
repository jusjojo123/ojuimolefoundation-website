"use client"

import { useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { savePage, restorePageRevision } from "@/app/actions/pages"
import { PAGE_SECTION_TYPES } from "@/lib/page-sections"
import { MediaUploader } from "@/components/admin/media-uploader"
import { RichTextEditor } from "@/components/admin/rich-text-editor"
import type { GalleryImage, Page, PageSection, PageSectionType } from "@/lib/db/schema"

const inputClass =
  "w-full rounded-md bg-background border border-border px-4 py-2.5 text-cream outline-none focus:border-gold/60 transition-colors"
const labelClass = "text-sm text-cream/70 tracking-wide"
const smallBtn = "rounded border border-border px-2 py-1 text-xs text-cream/70 hover:border-gold/40 hover:text-cream disabled:opacity-40"

type RevisionRow = {
  id: number
  label: string
  note: string | null
  createdByName: string | null
  createdAt: Date | string
}

function newId() {
  return `s${Math.random().toString(36).slice(2, 10)}`
}

const SECTION_DEFAULTS: Record<PageSectionType, Partial<PageSection>> = {
  hero: { heading: "", subheading: "", body: "", image: "", buttonLabel: "", buttonHref: "" },
  richText: { heading: "", subheading: "", body: "" },
  imageText: { heading: "", subheading: "", body: "", image: "", buttonLabel: "", buttonHref: "" },
  gallery: { heading: "", subheading: "", gallery: [] },
  video: { heading: "", videoUrl: "", body: "" },
  quote: { quote: "", attribution: "" },
  cta: { heading: "", body: "", buttonLabel: "", buttonHref: "" },
}

export function PageEditor({
  initial,
  revisions = [],
}: {
  initial?: Page
  revisions?: RevisionRow[]
}) {
  const router = useRouter()
  const [title, setTitle] = useState(initial?.title ?? "")
  const [slug, setSlug] = useState(initial?.slug ?? "")
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "")
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "")
  const [sections, setSections] = useState<PageSection[]>(initial?.sections ?? [])
  const [showInNav, setShowInNav] = useState(initial?.showInNav ?? false)
  const [navLabel, setNavLabel] = useState(initial?.navLabel ?? "")
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 0))
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle ?? "")
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription ?? "")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<"draft" | "published" | null>(null)
  const [restoring, setRestoring] = useState(false)

  function addSection(type: PageSectionType) {
    setSections((prev) => [...prev, { id: newId(), type, ...SECTION_DEFAULTS[type] } as PageSection])
  }

  function updateSection(id: string, patch: Partial<PageSection>) {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function removeSection(id: string) {
    if (!confirm("Remove this section from the page?")) return
    setSections((prev) => prev.filter((s) => s.id !== id))
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sections.length) return
    setSections((prev) => {
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  async function save(status: "draft" | "published") {
    setError(null)
    setSaving(status)
    const res = await savePage({
      id: initial?.id,
      title,
      slug,
      excerpt,
      coverImage,
      sections,
      seoTitle,
      seoDescription,
      status,
      showInNav,
      navLabel,
      sortOrder: Number(sortOrder) || 0,
    })
    setSaving(null)
    if (!res.ok) {
      setError(res.error)
      return
    }
    router.push("/admin/dashboard/pages")
    router.refresh()
  }

  async function restore(revisionId: number) {
    if (!confirm("Restore this version? The current version is saved to history first.")) return
    setRestoring(true)
    const res = await restorePageRevision(revisionId)
    setRestoring(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    window.location.reload()
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="page-title">Page Title</label>
          <input id="page-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="e.g. Our History" />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="page-slug">Page URL</label>
          <input id="page-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className={inputClass} placeholder="auto-generated-from-title" />
          <span className="text-xs text-cream/40">The page will live at /your-page-url. Leave blank to use the title.</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className={labelClass} htmlFor="page-excerpt">Short Summary (optional)</label>
        <textarea id="page-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} className={inputClass} placeholder="Shown in search results and when no hero section is used" />
      </div>

      <div className="grid sm:grid-cols-2 gap-4 items-start">
        <div className="flex flex-col gap-2">
          <label className={labelClass}>Cover Image (optional, used for social sharing)</label>
          {coverImage && (
            <div className="relative w-full max-w-xs aspect-video rounded-md overflow-hidden border border-border">
              <Image src={coverImage} alt="Cover preview" fill className="object-cover" />
            </div>
          )}
          <MediaUploader accept="image" onUploaded={setCoverImage} label={coverImage ? "Replace image" : "Upload cover image"} />
        </div>
        <div className="flex flex-col gap-3 rounded-md border border-border p-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={showInNav} onChange={(e) => setShowInNav(e.target.checked)} className="h-4 w-4 accent-[#c9a227]" />
            <span className="text-sm text-cream/80">Show this page in the website navigation menu</span>
          </label>
          {showInNav && (
            <div className="flex flex-col gap-2">
              <label className={labelClass} htmlFor="nav-label">Menu Label (optional)</label>
              <input id="nav-label" value={navLabel} onChange={(e) => setNavLabel(e.target.value)} className={inputClass} placeholder="Defaults to the page title" />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <label className={labelClass} htmlFor="sort-order">Menu Order</label>
            <input id="sort-order" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputClass} />
          </div>
        </div>
      </div>

      {/* Sections builder */}
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <div>
          <h2 className="font-heading text-xl text-cream">Page Sections</h2>
          <p className="text-sm text-cream/50 mt-1">
            Add sections, fill in their content, and reorder them to build the page. No coding needed.
          </p>
        </div>

        {sections.length === 0 && (
          <p className="rounded-md border border-dashed border-border px-4 py-6 text-sm text-cream/40 text-center">
            This page has no sections yet. Add a Hero banner or a Text section below to begin.
          </p>
        )}

        {sections.map((section, index) => (
          <div key={section.id} className="rounded-lg border border-border bg-card/60 p-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-gold/80 bg-gold/10 rounded px-2 py-1">
                {SECTION_TYPES_LABEL[section.type] ?? section.type}
              </span>
              <span className="text-xs text-cream/40">Section {index + 1}</span>
              <div className="ml-auto flex items-center gap-1.5">
                <button type="button" className={smallBtn} onClick={() => moveSection(index, -1)} disabled={index === 0} aria-label="Move section up">↑ Move up</button>
                <button type="button" className={smallBtn} onClick={() => moveSection(index, 1)} disabled={index === sections.length - 1} aria-label="Move section down">↓ Move down</button>
                <button type="button" className="rounded border border-red-900/50 px-2 py-1 text-xs text-red-400/80 hover:text-red-400" onClick={() => removeSection(section.id)}>Remove</button>
              </div>
            </div>

            <SectionFields section={section} onChange={(patch) => updateSection(section.id, patch)} />
          </div>
        ))}

        <div className="rounded-lg border border-dashed border-gold/30 p-4">
          <p className="text-sm text-cream/70 mb-3">Add a section</p>
          <div className="flex flex-wrap gap-2">
            {PAGE_SECTION_TYPES.map((t) => (
              <button
                key={t.type}
                type="button"
                onClick={() => addSection(t.type)}
                title={t.description}
                className="rounded-md border border-border bg-background px-3 py-2 text-xs text-cream/80 hover:border-gold/50 hover:text-gold transition-colors"
              >
                + {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SEO */}
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <h2 className="font-heading text-xl text-cream">Search Engine Optimisation</h2>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="seo-title">SEO Title (optional)</label>
          <input id="seo-title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inputClass} placeholder="Defaults to the page title" />
        </div>
        <div className="flex flex-col gap-2">
          <label className={labelClass} htmlFor="seo-desc">SEO Description (optional)</label>
          <textarea id="seo-desc" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={2} className={inputClass} placeholder="Defaults to the short summary" />
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-red-400 bg-red-950/40 border border-red-900/50 rounded-md px-4 py-3">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => save("published")}
          disabled={saving !== null}
          className="rounded-md gold-gradient text-primary-foreground font-medium tracking-wide px-6 py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving === "published" ? "Publishing…" : initial?.status === "published" ? "Update Published Page" : "Publish Page"}
        </button>
        <button
          type="button"
          onClick={() => save("draft")}
          disabled={saving !== null}
          className="rounded-md border border-border text-cream/80 px-6 py-2.5 hover:border-gold/40 hover:text-cream transition-colors disabled:opacity-50"
        >
          {saving === "draft" ? "Saving…" : "Save Draft"}
        </button>
        {initial?.id && (
          <a href={`/preview/page/${initial.id}`} target="_blank" rel="noopener noreferrer" className="text-sm text-cream/70 hover:text-gold px-2">
            Preview ↗
          </a>
        )}
        <button
          type="button"
          onClick={() => router.push("/admin/dashboard/pages")}
          className="text-sm text-cream/50 hover:text-cream ml-auto"
        >
          Cancel
        </button>
      </div>

      {initial?.id && (
        <section className="rounded-md border border-border">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="text-sm text-cream/80">Revision History</h2>
            <span className="text-xs text-cream/40">{revisions.length} saved version{revisions.length === 1 ? "" : "s"}</span>
          </div>
          {revisions.length === 0 ? (
            <p className="px-4 py-4 text-sm text-cream/40">Versions are recorded automatically each time you save.</p>
          ) : (
            <ul className="divide-y divide-border">
              {revisions.map((rev) => (
                <li key={rev.id} className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-cream truncate">{rev.note || "Saved version"}</p>
                    <p className="text-xs text-cream/40">
                      {new Date(rev.createdAt).toLocaleString()}
                      {rev.createdByName ? ` · ${rev.createdByName}` : ""} · #{rev.id}
                    </p>
                  </div>
                  <button type="button" onClick={() => restore(rev.id)} disabled={restoring} className="text-sm text-gold hover:underline disabled:opacity-50 self-start sm:self-auto">
                    {restoring ? "Restoring…" : "Restore"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

const SECTION_TYPES_LABEL: Record<string, string> = Object.fromEntries(
  PAGE_SECTION_TYPES.map((t) => [t.type, t.label]),
)

function SectionFields({
  section,
  onChange,
}: {
  section: PageSection
  onChange: (patch: Partial<PageSection>) => void
}) {
  const headingField = (
    <Field label="Heading">
      <input value={section.heading ?? ""} onChange={(e) => onChange({ heading: e.target.value })} className={inputClass} placeholder="Section heading" />
    </Field>
  )
  const subheadingField = (
    <Field label="Small label above heading (optional)">
      <input value={section.subheading ?? ""} onChange={(e) => onChange({ subheading: e.target.value })} className={inputClass} placeholder="e.g. Our Story" />
    </Field>
  )
  const bodyField = (
    <Field label="Body text">
      <RichTextEditor value={section.body ?? ""} onChange={(body) => onChange({ body })} placeholder="Write the section content…" />
    </Field>
  )
  const buttonFields = (
    <div className="grid sm:grid-cols-2 gap-4">
      <Field label="Button label (optional)">
        <input value={section.buttonLabel ?? ""} onChange={(e) => onChange({ buttonLabel: e.target.value })} className={inputClass} placeholder="e.g. Learn more" />
      </Field>
      <Field label="Button link">
        <input value={section.buttonHref ?? ""} onChange={(e) => onChange({ buttonHref: e.target.value })} className={inputClass} placeholder="e.g. /#contact or https://…" />
      </Field>
    </div>
  )
  const imageField = (label = "Photograph") => (
    <Field label={label}>
      {section.image && (
        <div className="relative w-full max-w-sm aspect-video rounded-md overflow-hidden border border-border">
          <Image src={section.image} alt="" fill className="object-cover" />
        </div>
      )}
      <MediaUploader accept="image" onUploaded={(image) => onChange({ image })} label={section.image ? "Replace photograph" : "Upload photograph"} />
      <input value={section.imageAlt ?? ""} onChange={(e) => onChange({ imageAlt: e.target.value })} className={inputClass} placeholder="Alt text — describe the photograph for screen readers" />
    </Field>
  )

  switch (section.type) {
    case "hero":
      return (
        <>
          {subheadingField}
          {headingField}
          {bodyField}
          {imageField("Background photograph (optional)")}
          {buttonFields}
        </>
      )
    case "richText":
      return (
        <>
          {subheadingField}
          {headingField}
          {bodyField}
        </>
      )
    case "imageText":
      return (
        <>
          {imageField()}
          {subheadingField}
          {headingField}
          {bodyField}
          {buttonFields}
        </>
      )
    case "gallery":
      return (
        <>
          {subheadingField}
          {headingField}
          <GalleryField gallery={section.gallery ?? []} onChange={(gallery) => onChange({ gallery })} />
        </>
      )
    case "video":
      return (
        <>
          {headingField}
          <Field label="Video link (YouTube, Vimeo) or upload">
            <input value={section.videoUrl ?? ""} onChange={(e) => onChange({ videoUrl: e.target.value })} className={inputClass} placeholder="Paste a YouTube/Vimeo link" />
            <MediaUploader accept="video" onUploaded={(videoUrl) => onChange({ videoUrl })} label={section.videoUrl ? "Replace with uploaded video" : "Or upload a video file"} />
          </Field>
          {bodyField}
        </>
      )
    case "quote":
      return (
        <>
          <Field label="Quote">
            <textarea value={section.quote ?? ""} onChange={(e) => onChange({ quote: e.target.value })} rows={3} className={inputClass} placeholder="The quotation to highlight" />
          </Field>
          <Field label="Attribution (optional)">
            <input value={section.attribution ?? ""} onChange={(e) => onChange({ attribution: e.target.value })} className={inputClass} placeholder="Who said it" />
          </Field>
        </>
      )
    case "cta":
      return (
        <>
          {headingField}
          {bodyField}
          {buttonFields}
        </>
      )
    default:
      return null
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className={labelClass}>{label}</span>
      {children}
    </div>
  )
}

function GalleryField({
  gallery,
  onChange,
}: {
  gallery: GalleryImage[]
  onChange: (g: GalleryImage[]) => void
}) {
  function move(from: number, to: number) {
    if (to < 0 || to >= gallery.length) return
    const next = [...gallery]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-3">
      <span className={labelClass}>Photographs</span>
      {gallery.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {gallery.map((img, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <div className="relative aspect-square rounded-md overflow-hidden border border-border">
                <Image src={img.url} alt={img.alt ?? ""} fill className="object-cover" />
                <button
                  type="button"
                  onClick={() => onChange(gallery.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 rounded bg-background/80 text-red-400 text-xs px-2 py-1 hover:bg-background"
                >
                  Remove
                </button>
                <div className="absolute bottom-1 left-1 flex gap-1">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="rounded bg-background/80 text-cream text-xs px-1.5 py-0.5 disabled:opacity-30" aria-label="Move left">←</button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === gallery.length - 1} className="rounded bg-background/80 text-cream text-xs px-1.5 py-0.5 disabled:opacity-30" aria-label="Move right">→</button>
                </div>
              </div>
              <input
                value={img.alt ?? ""}
                onChange={(e) => onChange(gallery.map((g, idx) => (idx === i ? { ...g, alt: e.target.value } : g)))}
                className="w-full rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60"
                placeholder="Alt text"
              />
              <input
                value={img.caption ?? ""}
                onChange={(e) => onChange(gallery.map((g, idx) => (idx === i ? { ...g, caption: e.target.value } : g)))}
                className="w-full rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60"
                placeholder="Caption"
              />
            </div>
          ))}
        </div>
      )}
      <MediaUploader
        accept="image"
        label="Add photograph"
        onUploaded={(url) => onChange([...gallery, { url, alt: "", caption: "" }])}
      />
    </div>
  )
}
