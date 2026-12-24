"use client"

import { useRef, useState, useTransition } from "react"
import Image from "next/image"
import { uploadFileWithProgress } from "@/lib/upload-client"
import {
  saveMedia,
  listMedia,
  listMediaFolders,
  deleteMedia,
  updateMedia,
  replaceMediaFile,
  createEmbedMedia,
} from "@/app/actions/media"
import type { Media } from "@/lib/db/schema"

type Kind = "all" | "image" | "video" | "audio" | "document" | "embed"

const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "audio", label: "Audio" },
  { value: "document", label: "Documents" },
  { value: "embed", label: "Video Links" },
]

const inputClass =
  "w-full rounded bg-background border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60"

function kindOf(contentType: string | null | undefined, filename: string | null | undefined): "image" | "video" | "audio" | "document" {
  const ct = contentType ?? ""
  if (ct.startsWith("image/")) return "image"
  if (ct.startsWith("video/")) return "video"
  if (ct.startsWith("audio/")) return "audio"
  const ext = (filename ?? "").toLowerCase().split(".").pop() ?? ""
  if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)) return "image"
  if (["mp4", "webm", "mov", "ogv"].includes(ext)) return "video"
  if (["mp3", "wav", "ogg", "m4a", "aac"].includes(ext)) return "audio"
  return "document"
}

export function MediaLibrary({
  initialItems,
  initialFolders,
  canDelete,
}: {
  initialItems: Media[]
  initialFolders: string[]
  canDelete: boolean
}) {
  const [items, setItems] = useState<Media[]>(initialItems)
  const [folders, setFolders] = useState<string[]>(initialFolders.length ? initialFolders : ["General"])
  const [kind, setKind] = useState<Kind>("all")
  const [folder, setFolder] = useState("all")
  const [search, setSearch] = useState("")
  const [uploading, setUploading] = useState(false)
  const [uploadPct, setUploadPct] = useState(0)
  const [uploadFolder, setUploadFolder] = useState("General")
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [replacingId, setReplacingId] = useState<number | null>(null)
  const [showEmbed, setShowEmbed] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()
  const replaceRef = useRef<HTMLInputElement>(null)

  async function refresh(next: { kind?: Kind; search?: string; folder?: string } = {}) {
    const k = next.kind ?? kind
    const s = next.search ?? search
    const f = next.folder ?? folder
    const [rows, fl] = await Promise.all([
      listMedia({ kind: k, search: s, folder: f }),
      listMediaFolders(),
    ])
    setItems(rows)
    setFolders(fl.length ? fl : ["General"])
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    setFeedback(null)
    try {
      for (const file of Array.from(files)) {
        setUploadPct(0)
        const result = await uploadFileWithProgress(file, (pct) => setUploadPct(pct))
        await saveMedia({
          url: result.url,
          kind: kindOf(file.type, file.name),
          filename: file.name,
          title: file.name.replace(/\.[^.]+$/, ""),
          contentType: file.type,
          size: file.size,
          pathname: result.pathname,
          folder: uploadFolder,
        })
      }
      setFeedback({ ok: true, text: `Uploaded ${files.length} file${files.length === 1 ? "" : "s"} to “${uploadFolder}”.` })
      await refresh()
    } catch (err) {
      console.log("[v0] media upload error:", err)
      setFeedback({ ok: false, text: "Upload failed. Please try again." })
    } finally {
      setUploading(false)
      setUploadPct(0)
    }
  }

  async function handleReplace(file: File | undefined) {
    if (!file || replacingId === null) return
    const id = replacingId
    setReplacingId(null)
    setFeedback(null)
    try {
      const result = await uploadFileWithProgress(file, () => {})
      const res = await replaceMediaFile({
        id,
        url: result.url,
        pathname: result.pathname,
        filename: file.name,
        contentType: file.type,
        size: file.size,
      })
      if (!res.ok) {
        setFeedback({ ok: false, text: res.error })
        return
      }
      setFeedback({
      ok: true,
      text: "File replaced. Every page, post and website field that used the old photograph now shows the new one.",
    })
      await refresh()
    } catch (err) {
      console.log("[v0] media replace error:", err)
      setFeedback({ ok: false, text: "Could not replace the file. Please try again." })
    }
  }

  return (
    <div>
      {feedback && (
        <p
          role="status"
          className={`mb-4 rounded-md border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-green-900/50 bg-green-950/30 text-green-300"
              : "border-red-900/50 bg-red-950/40 text-red-400"
          }`}
        >
          {feedback.text}
        </p>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 mb-6">
        <div className="flex flex-wrap gap-2">
          <div className="flex flex-wrap gap-1 rounded-lg bg-card border border-border p-1">
            {KINDS.map((k) => (
              <button
                key={k.value}
                onClick={() => {
                  setKind(k.value)
                  startTransition(() => refresh({ kind: k.value }))
                }}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  kind === k.value ? "bg-gold/20 text-gold" : "text-cream/60 hover:text-cream"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <select
            value={folder}
            onChange={(e) => {
              setFolder(e.target.value)
              startTransition(() => refresh({ folder: e.target.value }))
            }}
            className="rounded-lg bg-card border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60"
            aria-label="Filter by folder"
          >
            <option value="all">All folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                startTransition(() => refresh())
              }
            }}
            placeholder="Search title, caption, credit, folder or tags…"
            className="flex-1 rounded-lg bg-background border border-border px-4 py-2 text-sm text-cream outline-none focus:border-gold/60"
          />
          <button
            type="button"
            onClick={() => startTransition(() => refresh())}
            className="rounded-lg border border-border px-4 py-2 text-sm text-cream/80 hover:border-gold/40 hover:text-cream transition-colors"
          >
            Search
          </button>
          <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs text-cream/60">
            Upload to
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value)}
              className="bg-transparent text-cream text-sm outline-none"
              aria-label="Folder for new uploads"
            >
              {folders.map((f) => (
                <option key={f} value={f} className="bg-card">
                  {f}
                </option>
              ))}
              <option value="New folder…" className="bg-card">New folder…</option>
            </select>
          </label>
          {uploadFolder === "New folder…" && (
            <input
              placeholder="New folder name"
              className="rounded-lg bg-background border border-border px-3 py-2 text-sm text-cream outline-none focus:border-gold/60 sm:w-40"
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name) {
                  setFolders((prev) => (prev.includes(name) ? prev : [...prev, name]))
                  setUploadFolder(name)
                } else {
                  setUploadFolder("General")
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur()
              }}
            />
          )}
          <label className="cursor-pointer rounded-lg gold-gradient px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity text-center whitespace-nowrap">
            {uploading ? `Uploading ${uploadPct}%…` : "Upload Files"}
            <input
              type="file"
              multiple
              accept="image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.txt"
              className="hidden"
              disabled={uploading}
              onChange={(e) => handleUpload(e.target.files)}
            />
          </label>
          <button
            type="button"
            onClick={() => setShowEmbed((s) => !s)}
            className="rounded-lg border border-gold/40 text-gold px-4 py-2 text-sm hover:bg-gold/10 transition-colors whitespace-nowrap"
          >
            + YouTube / Vimeo Link
          </button>
        </div>

        {showEmbed && (
          <EmbedForm
            folders={folders}
            onDone={async (ok, text) => {
              setFeedback({ ok, text })
              if (ok) {
                setShowEmbed(false)
                await refresh()
              }
            }}
          />
        )}
      </div>

      {/* Hidden input used for replacing a file */}
      <input
        ref={replaceRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,audio/*,application/pdf,.pdf,.doc,.docx"
        onChange={(e) => {
          handleReplace(e.target.files?.[0])
          if (replaceRef.current) replaceRef.current.value = ""
        }}
      />

      {/* Grid */}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-20 text-center text-cream/40">
          No media yet. Upload files or add a video link to build your library.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((m) => (
            <div key={m.id} className="rounded-lg bg-card border border-border overflow-hidden group">
              <div className="relative aspect-square bg-background flex items-center justify-center overflow-hidden">
                {m.kind === "image" ? (
                  <Image src={m.url || "/placeholder.svg"} alt={m.alt ?? m.title ?? ""} fill sizes="240px" className="object-cover" />
                ) : m.kind === "video" ? (
                  <video src={`${m.url}#t=0.5`} muted preload="metadata" className="h-full w-full object-cover" aria-label={m.title ?? "Video"} />
                ) : (
                  <div className="text-center px-2">
                    <span className="block text-cream/40 text-xs uppercase tracking-wider">
                      {m.kind === "embed" ? "Video link" : m.kind}
                    </span>
                    {m.kind === "embed" && m.title && (
                      <span className="mt-1 block text-[11px] text-cream/60 line-clamp-2">{m.title}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="text-xs text-cream truncate" title={m.title ?? m.filename ?? ""}>
                  {m.title ?? m.filename ?? "Untitled"}
                </p>
                <p className="text-[10px] text-gold/60 truncate mt-0.5">
                  {m.folder}
                  {m.tags.length > 0 ? ` · ${m.tags.join(", ")}` : ""}
                </p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(m.url)
                      setCopiedId(m.id)
                      setTimeout(() => setCopiedId(null), 1500)
                    }}
                    className="text-[11px] text-cream/60 hover:text-gold transition-colors"
                  >
                    {copiedId === m.id ? "Copied!" : "Copy URL"}
                  </button>
                  <button
                    onClick={() => setEditing(editing === m.id ? null : m.id)}
                    className="text-[11px] text-cream/60 hover:text-gold transition-colors"
                  >
                    {editing === m.id ? "Close" : "Edit"}
                  </button>
                  {m.kind !== "embed" && (
                    <button
                      onClick={() => {
                        setReplacingId(m.id)
                        replaceRef.current?.click()
                      }}
                      className="text-[11px] text-cream/60 hover:text-gold transition-colors"
                    >
                      Replace
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => {
                        if (!confirm("Delete this file permanently?")) return
                        startTransition(async () => {
                          const res = await deleteMedia(m.id)
                          if (!res.ok) setFeedback({ ok: false, text: res.error ?? "Could not delete." })
                          await refresh()
                        })
                      }}
                      className="text-[11px] text-red-400/70 hover:text-red-400 transition-colors ml-auto"
                    >
                      Delete
                    </button>
                  )}
                </div>

                {editing === m.id && (
                  <MediaEditForm
                    item={m}
                    folders={folders}
                    onSaved={async (text) => {
                      setFeedback({ ok: true, text })
                      setEditing(null)
                      await refresh()
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {isPending && <p className="text-xs text-cream/40 mt-4">Working…</p>}
    </div>
  )
}

function EmbedForm({
  folders,
  onDone,
}: {
  folders: string[]
  onDone: (ok: boolean, text: string) => void | Promise<void>
}) {
  const [url, setUrl] = useState("")
  const [title, setTitle] = useState("")
  const [folder, setFolder] = useState("General")
  const [busy, setBusy] = useState(false)

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        const res = await createEmbedMedia({ url, title, folder })
        setBusy(false)
        if (!res.ok) {
          await onDone(false, res.error)
          return
        }
        await onDone(true, "Video link added to the media library.")
        setUrl("")
        setTitle("")
      }}
      className="rounded-lg border border-gold/25 bg-card p-4 grid gap-3 sm:grid-cols-[2fr_1fr_auto_auto] sm:items-end"
    >
      <label className="flex flex-col gap-1 text-xs text-cream/60">
        YouTube or Vimeo link
        <input value={url} onChange={(e) => setUrl(e.target.value)} required className={inputClass} placeholder="https://www.youtube.com/watch?v=…" />
      </label>
      <label className="flex flex-col gap-1 text-xs text-cream/60">
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="Video title" />
      </label>
      <label className="flex flex-col gap-1 text-xs text-cream/60">
        Folder
        <select value={folder} onChange={(e) => setFolder(e.target.value)} className={inputClass}>
          {folders.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        disabled={busy}
        className="rounded-md gold-gradient px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Adding…" : "Add Link"}
      </button>
    </form>
  )
}

function MediaEditForm({
  item,
  folders,
  onSaved,
}: {
  item: Media
  folders: string[]
  onSaved: (text: string) => void | Promise<void>
}) {
  const [title, setTitle] = useState(item.title ?? "")
  const [alt, setAlt] = useState(item.alt ?? "")
  const [caption, setCaption] = useState(item.caption ?? "")
  const [credit, setCredit] = useState(item.credit ?? "")
  const [description, setDescription] = useState(item.description ?? "")
  const [folder, setFolder] = useState(item.folder ?? "General")
  const [tags, setTags] = useState((item.tags ?? []).join(", "))
  const [saving, setSaving] = useState(false)

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        setSaving(true)
        const tagList = tags.split(",").map((t) => t.trim()).filter(Boolean)
        await updateMedia(item.id, { title, alt, caption, credit, description, folder, tags: tagList })
        setSaving(false)
        await onSaved("Media details saved.")
      }}
      className="mt-3 flex flex-col gap-2 border-t border-border pt-3"
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Alt text (for accessibility)" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <input value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="Image credit / photographer" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Description" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <input value={folder} onChange={(e) => setFolder(e.target.value)} list="media-folders-list" placeholder="Folder (e.g. Events)" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <datalist id="media-folders-list">
        {folders.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (comma-separated)" className="rounded bg-background border border-border px-2 py-1 text-xs text-cream outline-none focus:border-gold/60" />
      <button
        type="submit"
        disabled={saving}
        className="rounded gold-gradient px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save Details"}
      </button>
    </form>
  )
}
