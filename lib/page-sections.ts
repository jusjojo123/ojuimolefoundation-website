import type { PageSectionType } from "@/lib/db/schema"

export const PAGE_SECTION_TYPES: {
  type: PageSectionType
  label: string
  description: string
}[] = [
  { type: "hero", label: "Hero banner", description: "Large title, short introduction and optional background image." },
  { type: "richText", label: "Text section", description: "Heading with formatted body text." },
  { type: "imageText", label: "Image + text", description: "Photograph beside a block of text." },
  { type: "gallery", label: "Photo gallery", description: "Grid of photographs with captions." },
  { type: "video", label: "Video", description: "Embedded YouTube/Vimeo link or uploaded video." },
  { type: "quote", label: "Quote", description: "Highlighted quotation with attribution." },
  { type: "cta", label: "Call to action", description: "Short message with a button." },
]
