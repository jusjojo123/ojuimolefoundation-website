// Single source of truth for editable website copy and images.
// Used by the admin "Website Content" screen and by public components for
// default values. Keys are stable — never rename keys that already have saved
// overrides in the site_content table.

export type SiteFieldType = "text" | "textarea" | "image" | "url"

export type SiteField = {
  key: string
  label: string
  type: SiteFieldType
  default: string
  help?: string
}

export type SiteGroup = {
  id: string
  label: string
  description: string
  fields: SiteField[]
}

const f = (
  key: string,
  label: string,
  type: SiteFieldType,
  value: string,
  help?: string,
): SiteField => ({ key, label, type, default: value, help })

const t = (key: string, label: string, value: string, help?: string) => f(key, label, "text", value, help)
const area = (key: string, label: string, value: string, help?: string) =>
  f(key, label, "textarea", value, help)
const img = (key: string, label: string, value: string) => f(key, label, "image", value)
const url = (key: string, label: string, value: string, help?: string) => f(key, label, "url", value, help)

export const SITE_CONTENT_GROUPS: SiteGroup[] = [
  {
    id: "branding",
    label: "Branding & Footer",
    description: "Logo, foundation name, footer text and social heading.",
    fields: [
      img("site.logo", "Logo", "/images/logo.png"),
      t("site.brandName", "Brand name", "Ojú Ìmọ́lẹ̀"),
      t("site.brandSuffix", "Brand subtitle", "Media Foundation"),
      t("site.donateLabel", "Header button label", "Donate"),
      area(
        "footer.description",
        "Footer description",
        "Eye of Light. Preserving cultural heritage and sacred traditions through media excellence.",
      ),
      t("footer.tagline", "Footer tagline", "Honoring Our Past, Inspiring Our Future"),
      t("footer.quickLinksHeading", "Footer links heading", "Quick Links"),
      t("footer.contactHeading", "Footer contact heading", "Contact"),
      t("footer.socialHeading", "Footer social heading", "Follow Us"),
      t(
        "footer.copyright",
        "Copyright line",
        "Ojú Ìmọ́lẹ̀ Media Foundation. All rights reserved.",
      ),
      t("footer.founded", "Footer closing line", "Founded in 2025 in Trinidad and Tobago"),
    ],
  },
  {
    id: "hero",
    label: "Homepage Banner",
    description: "The full-screen banner at the top of the homepage.",
    fields: [
      img("hero.bgImage", "Background image", "/images/hero-sacred-flames.jpg"),
      img("hero.logo", "Banner logo", "/images/logo.png"),
      t("hero.name", "Foundation name", "Ojú Ìmọ́lẹ̀"),
      t("hero.subtitle", "Subtitle", "Media Foundation"),
      t("hero.tagline", "Tagline", "Eye of Light"),
      t("hero.slogan", "Main slogan", "Honoring Our Past, Inspiring Our Future"),
      t("hero.secondarySlogan", "Secondary slogan", "Rooted in Vision, Rising in Purpose"),
      t("hero.ctaPrimary.label", "Primary button label", "Discover Our Mission"),
      url("hero.ctaPrimary.href", "Primary button link", "#about"),
      t("hero.ctaSecondary.label", "Secondary button label", "Support Our Work"),
      url("hero.ctaSecondary.href", "Secondary button link", "#donate"),
      t("hero.location", "Location badge", "Founded in 2025 in Trinidad and Tobago, West Indies"),
    ],
  },
  {
    id: "about",
    label: "About Us",
    description: "The About section of the homepage.",
    fields: [
      img("about.image", "Photograph", "/images/cultural-preservation.jpg"),
      t("about.eyebrow", "Small label", "Who We Are"),
      t("about.heading", "Heading", "About The Foundation"),
      area(
        "about.p1",
        "Paragraph 1",
        "Ojú Ìmọ́lẹ̀ Media Foundation is a Trinidad and Tobago based nonprofit cultural media foundation with an international vision rooted in Isese traditions, cultural preservation, media storytelling, education, youth empowerment, humanitarian outreach, and spiritual heritage documentation.",
      ),
      area(
        "about.p2",
        "Paragraph 2",
        "Our name, meaning “Eye of Light” in the Yoruba language, embodies our commitment to illuminating culture, preserving sacred knowledge, and shining light on untold stories that deserve to be shared with the world.",
      ),
      area(
        "about.p3",
        "Paragraph 3",
        "The foundation welcomes people of all backgrounds who genuinely support cultural awareness, education, humanitarian development, and the preservation of sacred traditions and community history globally.",
      ),
      t("about.stat1.value", "Highlight 1 value", "2025"),
      t("about.stat1.label", "Highlight 1 label", "Founded"),
      t("about.stat2.value", "Highlight 2 value", "T&T"),
      t("about.stat2.label", "Highlight 2 label", "Based"),
      t("about.stat3.value", "Highlight 3 value", "Global"),
      t("about.stat3.label", "Highlight 3 label", "Vision"),
    ],
  },
  {
    id: "mission",
    label: "Mission, Vision & Objectives",
    description: "Mission and vision statements plus the four core pillars.",
    fields: [
      t("mission.eyebrow", "Small label", "Our Purpose"),
      t("mission.heading", "Heading", "Mission and Vision"),
      t("mission.missionTitle", "Mission card title", "Our Mission"),
      area(
        "mission.missionP1",
        "Mission paragraph 1",
        "Ojú Ìmọ́lẹ̀ Media Foundation is committed to preserving cultural heritage, spiritual wisdom, oral traditions, and community stories through media, documentation, education, humanitarian outreach, and global cultural archiving.",
      ),
      area(
        "mission.missionP2",
        "Mission paragraph 2",
        "Rooted in Isese traditions and guided by the vision of unity, empowerment, and enlightenment, the foundation exists to honor ancestral knowledge, uplift communities, inspire future generations, and create lasting impact through storytelling, creativity, service, and cultural preservation.",
      ),
      t("mission.visionTitle", "Vision card title", "Our Vision"),
      area(
        "mission.visionP1",
        "Vision paragraph",
        "To become a globally respected cultural media foundation dedicated to preserving heritage, documenting untold stories, empowering communities, supporting humanitarian work, uplifting youth, and inspiring future generations through media, education, storytelling, and cultural preservation.",
      ),
      t("mission.pillarsHeading", "Pillars heading", "Our Core Pillars"),
      t("mission.pillar1.title", "Pillar 1 title", "Cultural Preservation"),
      t("mission.pillar1.desc", "Pillar 1 description", "Documenting and protecting sacred traditions"),
      t("mission.pillar2.title", "Pillar 2 title", "Media Storytelling"),
      t("mission.pillar2.desc", "Pillar 2 description", "Creating powerful documentary content"),
      t("mission.pillar3.title", "Pillar 3 title", "Youth Empowerment"),
      t("mission.pillar3.desc", "Pillar 3 description", "Inspiring the next generation of leaders"),
      t("mission.pillar4.title", "Pillar 4 title", "Humanitarian Service"),
      t("mission.pillar4.desc", "Pillar 4 description", "Uplifting communities through action"),
    ],
  },
  {
    id: "founder",
    label: "Founder's Message",
    description: "Message from the founder on the homepage.",
    fields: [
      img("founder.photo", "Founder photograph", "/images/founder-jolene-smart-new.jpg"),
      t("founder.eyebrow", "Small label", "From Our Founder"),
      t("founder.heading", "Heading", "A Message of Purpose"),
      area(
        "founder.quote1",
        "Paragraph 1",
        "Our foundation was born from a deep reverence for cultural heritage and a burning desire to preserve the sacred traditions that connect us to our ancestors. Every story we document, every community we serve, and every young person we inspire brings us closer to fulfilling our mission of illuminating culture and empowering generations.",
      ),
      area(
        "founder.quote2",
        "Paragraph 2",
        "In Trinidad and Tobago, we have witnessed the beauty of diverse traditions coming together. It is this spirit of unity and cultural pride that drives our work. Through media, education, and humanitarian service, we are building bridges between the past and the future.",
      ),
      t("founder.name", "Founder name", "Ifagbejami Jolene Smart"),
      t("founder.role", "Founder role", "Founder and Chief Executive Director"),
    ],
  },
  {
    id: "leadership",
    label: "Leadership Section",
    description: "Headings for the leadership team section. Edit team members under Directors / Leadership.",
    fields: [
      t("leadership.eyebrow", "Small label", "Our People"),
      t("leadership.title", "Heading", "Leadership Team"),
      area(
        "leadership.subtitle",
        "Subtitle",
        "Dedicated individuals committed to preserving heritage and empowering communities",
      ),
    ],
  },
  {
    id: "programs",
    label: "Programs & Projects",
    description: "The programs section and its four programme cards.",
    fields: [
      t("programs.eyebrow", "Small label", "What We Do"),
      t("programs.heading", "Heading", "Our Programs"),
      area(
        "programs.intro",
        "Introduction",
        "From cultural preservation to humanitarian service, our programs create meaningful impact",
      ),
      t("programs.eventsHeading", "Events box heading", "Events and Community Programs"),
      area(
        "programs.eventsText",
        "Events box text",
        "Join us for cultural celebrations, educational workshops, community gatherings, and service events throughout the year.",
      ),
      t("programs.eventsBadge", "Events box badge", "Upcoming Events To Be Announced"),
      t("programs.item1.title", "Programme 1 title", "Cultural Preservation"),
      area(
        "programs.item1.description",
        "Programme 1 description",
        "Documenting and archiving sacred traditions, oral histories, and cultural practices for future generations.",
      ),
      img("programs.item1.image", "Programme 1 image", "/images/cultural-event.jpg"),
      t("programs.item2.title", "Programme 2 title", "Humanitarian Outreach"),
      area(
        "programs.item2.description",
        "Programme 2 description",
        "Supporting families, youth, and vulnerable community members through charitable initiatives and direct assistance.",
      ),
      img("programs.item2.image", "Programme 2 image", "/images/charity-work.jpg"),
      t("programs.item3.title", "Programme 3 title", "Education and Youth Development"),
      area(
        "programs.item3.description",
        "Programme 3 description",
        "Empowering young people through cultural education, leadership programs, and creative development opportunities.",
      ),
      img("programs.item3.image", "Programme 3 image", "/images/youth-education.jpg"),
      t("programs.item4.title", "Programme 4 title", "Media and Documentary"),
      area(
        "programs.item4.description",
        "Programme 4 description",
        "Professional media production capturing cultural stories, community voices, and heritage documentation.",
      ),
      img("programs.item4.image", "Programme 4 image", "/images/media-production.jpg"),
    ],
  },
  {
    id: "spiritual",
    label: "Spiritual Heritage",
    description: "Spiritual Heritage section: Isese, Ifá, Orisa tradition, teachings and resources.",
    fields: [
      t("spiritual.eyebrow", "Section small label", "Rooted in Tradition"),
      t("spiritual.heading", "Section heading", "Spiritual Heritage"),
      area(
        "spiritual.intro",
        "Section introduction",
        "Ojú Ìmọ́lẹ̀ Media Foundation is dedicated to honoring, documenting and preserving the sacred traditions of Yoruba Isese and Ifa, alongside the Orisa tradition of Trinidad and Tobago. Through education, media, cultural exchange and community engagement, we seek to safeguard ancestral wisdom, uphold the distinct identity of each tradition and build upon the legacy of our ancestors for future generations.",
      ),
      t("spiritual.isese.eyebrow", "Isese small label", "Living Tradition"),
      t("spiritual.isese.title", "Isese heading", "Isese: The Original Way"),
      img("spiritual.isese.image", "Isese photograph", "/images/obatala-sacred-items.jpg"),
      t(
        "spiritual.isese.imageAlt",
        "Isese photograph alt text",
        "Sacred Obatala items including white eleke beads, ceremonial vessels, and sacred objects",
      ),
      area(
        "spiritual.isese.p1",
        "Isese paragraph 1",
        'Isese (meaning "the source" or "the original way") refers to the traditional and cultural practices of the Isese community. It encompasses the study, practice, and wisdom of Ifá, alignment with the Òrìṣà (deities), veneration of ancestors, and adherence to ancient customs that have been passed down through generations.',
      ),
      area(
        "spiritual.isese.p2",
        "Isese paragraph 2",
        "In Trinidad and Tobago and throughout the Caribbean diaspora, Isese traditions have been preserved and adapted, creating vibrant communities that maintain connections to their African ancestral roots while developing unique expressions of the tradition.",
      ),
      area(
        "spiritual.isese.p3",
        "Isese paragraph 3",
        "Isese practitioners gather for ceremonies, festivals, educational programs, and community celebrations that honor ancestral traditions, celebrate life passages, strengthen community bonds, and preserve sacred cultural knowledge through shared spiritual and cultural practices.",
      ),
      t("spiritual.ifa.eyebrow", "Ifá small label", "The Sacred Tradition"),
      t("spiritual.ifa.title", "Ifá heading", "Understanding Ifá"),
      img("spiritual.ifa.image", "Ifá photograph", "/images/ifa-divination-items.jpg"),
      t(
        "spiritual.ifa.imageAlt",
        "Ifá photograph alt text",
        "Sacred Ifá divination items including ikin palm nuts and ceremonial objects",
      ),
      area(
        "spiritual.ifa.p1",
        "Ifá paragraph 1",
        "Ifá is an ancient system of divination and spiritual philosophy originating from the Yorùbá people. It encompasses a vast body of wisdom, poetry, and teachings known as Odù Ifá, which provides guidance on ethics, morality, history, and the nature of existence.",
      ),
      area(
        "spiritual.ifa.p2",
        "Ifá paragraph 2",
        "At its core, Ifá teaches the importance of developing good character (ìwà rere), living in harmony with nature, honoring ancestors, and maintaining balance between the spiritual and physical worlds. The tradition emphasizes personal responsibility, community welfare, and the pursuit of wisdom.",
      ),
      area(
        "spiritual.ifa.p3",
        "Ifá paragraph 3",
        "Through Ifá, practitioners seek guidance from Ọ̀rúnmìlà, the deity of wisdom and divination, to navigate life's challenges by aligning with their inner consciousness (orí) to fulfill their destiny (àyànmọ́).",
      ),
      t("spiritual.orisa.title", "Orisa tradition heading", "The Orisa Tradition of Trinidad and Tobago"),
      area(
        "spiritual.orisa.p1",
        "Orisa paragraph 1",
        "Rooted in African spirituality, particularly Yoruba traditions, the Orisa tradition of Trinidad and Tobago embodies the resilience, devotion and ancestral wisdom of our forebears.",
      ),
      area(
        "spiritual.orisa.p2",
        "Orisa paragraph 2",
        "Through spiritual yards, Orisa feasts, sacred drumming, traditional chants, ceremonial dances, ancestral reverence and communal worship, our ancestors preserved and developed a distinctive spiritual and cultural heritage that continues to be practised across generations.",
      ),
      area(
        "spiritual.orisa.p3",
        "Orisa paragraph 3",
        "Although the Orisa tradition of Trinidad and Tobago and Yoruba Isese share ancestral roots and certain spiritual similarities, they are distinct traditions with their own ritual systems, ceremonial practices and methods of worship. The veneration of Ifa, Idafa (Ifa divination) and Ebo Riru (prescribed ritual sacrifice) are practices associated with Yoruba Isese and do not form part of the traditional Orisa system of worship in Trinidad and Tobago.",
      ),
      area(
        "spiritual.orisa.p4",
        "Orisa paragraph 4",
        "Oju Imole Media Foundation is committed to honouring, documenting and preserving this living tradition, recognising the invaluable contributions of our ancestors, elders and spiritual communities.",
      ),
      area(
        "spiritual.orisa.p5",
        "Orisa paragraph 5",
        "Through education, interviews, cultural exchange and historical documentation, we seek to foster mutual understanding while respecting the distinct identity, integrity and practices of both traditions. Our purpose is to build upon and add to the foundation our ancestors left us, not to take away from, diminish or replace what they established, ensuring that their legacy is preserved for future generations.",
      ),
      t("spiritual.teachings.eyebrow", "Teachings small label", "Foundations of Wisdom"),
      t("spiritual.teachings.title", "Teachings heading", "Core Teachings and Values"),
      t("spiritual.teaching1.title", "Teaching 1 title", "Ìwà Rere"),
      t("spiritual.teaching1.subtitle", "Teaching 1 subtitle", "Good Character"),
      area(
        "spiritual.teaching1.desc",
        "Teaching 1 description",
        'Ìwà Rere means "good character" and is one of the most important principles in Yorùbá tradition. It refers to living with honesty, integrity, kindness, humility, respect, patience, and moral discipline. It teaches that true success and blessings come not only from knowledge or spiritual practice, but from cultivating good character and treating others with dignity and respect.',
      ),
      t("spiritual.teaching2.title", "Teaching 2 title", "Orí"),
      t("spiritual.teaching2.subtitle", "Teaching 2 subtitle", "Inner Consciousness & Spiritual Essence"),
      area(
        "spiritual.teaching2.desc",
        "Teaching 2 description",
        "Each person carries a sacred inner consciousness that guides their journey through life. Through wisdom, self awareness, and right character, one aligns with their Orí to walk in purpose, fulfill destiny, and live in harmony with their highest potential.",
      ),
      t("spiritual.teaching3.title", "Teaching 3 title", "Àyànmọ́"),
      t("spiritual.teaching3.subtitle", "Teaching 3 subtitle", "Destiny"),
      area(
        "spiritual.teaching3.desc",
        "Teaching 3 description",
        "In Yorùbá tradition, destiny is understood as the sacred path and purpose a person chooses before coming into the world. It represents the journey, lessons, experiences, and responsibilities connected to one's life. Through wisdom, right character, self awareness, and alignment with one's inner consciousness (Orí), a person moves closer toward fulfilling their destiny and living in harmony with their highest purpose and potential.",
      ),
      t("spiritual.teaching4.title", "Teaching 4 title", "Àṣẹ"),
      t("spiritual.teaching4.subtitle", "Teaching 4 subtitle", "Divine Power"),
      area(
        "spiritual.teaching4.desc",
        "Teaching 4 description",
        "The life force and authority that flows through all creation, empowering words, actions, and intentions with spiritual efficacy.",
      ),
      t("spiritual.teaching5.title", "Teaching 5 title", "Ẹbọ Riru"),
      t("spiritual.teaching5.subtitle", "Teaching 5 subtitle", "Sacrifice and Offering"),
      area(
        "spiritual.teaching5.desc",
        "Teaching 5 description",
        "A traditional spiritual practice of making prescribed offerings to promote balance, gratitude, harmony, and positive transformation in one's life and community.",
      ),
      t("spiritual.edu.eyebrow", "Resources small label", "Learning and Growth"),
      t("spiritual.edu.title", "Resources heading", "Educational Resources"),
      area(
        "spiritual.edu.intro",
        "Resources introduction",
        "We are committed to providing accessible education about Isese and Ifá traditions through various media and community programs.",
      ),
      t("spiritual.resource1.title", "Resource 1 title", "Documentary Series"),
      area(
        "spiritual.resource1.desc",
        "Resource 1 description",
        "In-depth video documentaries exploring the history, practices, and living traditions of Isese and Ifá in the Caribbean diaspora.",
      ),
      t("spiritual.resource1.status", "Resource 1 status", "Coming Soon"),
      t("spiritual.resource2.title", "Resource 2 title", "Educational Articles"),
      area(
        "spiritual.resource2.desc",
        "Resource 2 description",
        "Written resources covering topics from basic concepts to deeper philosophical teachings, suitable for all levels of understanding.",
      ),
      t("spiritual.resource2.status", "Resource 2 status", "Coming Soon"),
      t("spiritual.resource3.title", "Resource 3 title", "Community Workshops"),
      area(
        "spiritual.resource3.desc",
        "Resource 3 description",
        "Interactive learning sessions led by elders and practitioners, offering hands-on cultural education and spiritual guidance.",
      ),
      t("spiritual.resource3.status", "Resource 3 status", "Coming Soon"),
      area(
        "spiritual.closing",
        "Closing quote",
        "We approach these sacred traditions with deep respect and humility, recognizing that true understanding comes through patient study, guidance from elders, and sincere spiritual practice. Our mission is to document and share these teachings authentically, honoring those who have preserved them across generations.",
      ),
    ],
  },
  {
    id: "elders",
    label: "Honoring Our Elders",
    description: "Elders section headings, feature cards and closing quote.",
    fields: [
      t("elders.eyebrow", "Small label", "Preserving Heritage"),
      t("elders.title", "Heading", "Honoring Our Elders"),
      area(
        "elders.intro",
        "Introduction",
        "We believe the wisdom of our elders carries the light of history, culture, spirituality, and community memory. Through storytelling, documentation, and preservation, we honor the voices that continue to guide future generations.",
      ),
      t("elders.feature1.title", "Feature 1 title", "Community Wisdom Gathering"),
      t("elders.feature1.desc", "Feature 1 description", "Elders and community members united in traditional ceremony"),
      img("elders.feature1.image", "Feature 1 image", "/images/elders-community.jpg"),
      t("elders.feature2.title", "Feature 2 title", "Elder Interview Coming Soon"),
      t("elders.feature2.desc", "Feature 2 description", "Documenting wisdom from community elders"),
      img("elders.feature2.image", "Feature 2 image", "/images/elder-interview.jpg"),
      t("elders.feature3.title", "Feature 3 title", "Cultural Archive Documentation"),
      t("elders.feature3.desc", "Feature 3 description", "Preserving oral traditions for future generations"),
      img("elders.feature3.image", "Feature 3 image", "/images/elder-storytelling.jpg"),
      t("elders.feature4.title", "Feature 4 title", "Community Wisdom Series"),
      t("elders.feature4.desc", "Feature 4 description", "Traditional drumming and ceremonial gatherings"),
      img("elders.feature4.image", "Feature 4 image", "/images/elder-drumming.jpg"),
      t("elders.feature5.title", "Feature 5 title", "Voices of Heritage"),
      t("elders.feature5.desc", "Feature 5 description", "Intergenerational knowledge transfer"),
      img("elders.feature5.image", "Feature 5 image", "/images/elder-teaching.jpg"),
      t("elders.feature6.title", "Feature 6 title", "Traditional Knowledge Preservation"),
      t("elders.feature6.desc", "Feature 6 description", "Sacred traditions and community blessings"),
      img("elders.feature6.image", "Feature 6 image", "/images/elder-blessing.jpg"),
      t("elders.placeholder1", "Upcoming card 1", "Elder Portrait Coming Soon"),
      t("elders.placeholder2", "Upcoming card 2", "Oral History Archive"),
      t("elders.placeholder3", "Upcoming card 3", "Sacred Traditions Documentation"),
      area(
        "elders.quote",
        "Closing quote",
        "The wisdom of our ancestors is not meant to be locked away, but to flow through generations like a river of light, nourishing all who seek its guidance.",
      ),
    ],
  },
  {
    id: "media",
    label: "Media & Documentary Projects",
    description: "Headings for the media and documentary projects section.",
    fields: [
      t("media.eyebrow", "Small label", "Our Work"),
      t("media.heading", "Heading", "Media and Documentary Projects"),
      area(
        "media.intro",
        "Introduction",
        "Through cinematic storytelling, we preserve and share cultural heritage with the world",
      ),
      t("media.featuredLabel", "Featured label", "Featured Project"),
      t("media.fallbackTitle", "Fallback featured title", "Cultural Heritage Documentary Series"),
      t("media.fallbackPlaceholder", "Fallback video placeholder", "Documentary Clip To Be Added"),
      t("media.articlesHeading", "Articles heading", "Articles and News"),
      t("media.articlesPlaceholderLabel", "Article placeholder label", "Coming Soon"),
      t("media.articlesPlaceholderTitle", "Article placeholder title", "New Article Coming Soon"),
      area(
        "media.articlesPlaceholderText",
        "Article placeholder text",
        "Stories, updates, and news from our community will be featured here.",
      ),
      t("media.articlesPlaceholderImage", "Article placeholder image text", "Image To Be Added"),
      t("media.cat1.title", "Category 1 title", "Documentary Films"),
      t("media.cat1.desc", "Category 1 description", "Long-form cultural documentaries"),
      t("media.cat2.title", "Category 2 title", "Interview Series"),
      t("media.cat2.desc", "Category 2 description", "Conversations with elders and leaders"),
      t("media.cat3.title", "Category 3 title", "Photo Archives"),
      t("media.cat3.desc", "Category 3 description", "Visual heritage documentation"),
      t("media.cat4.title", "Category 4 title", "Audio Archives"),
      t("media.cat4.desc", "Category 4 description", "Oral history recordings"),
    ],
  },
  {
    id: "gallery",
    label: "Photo & Video Galleries",
    description: "Headings for the community and video gallery on the homepage.",
    fields: [
      t("gallery.eyebrow", "Small label", "Visual Stories"),
      t("gallery.heading", "Heading", "Community Gallery"),
      area(
        "gallery.intro",
        "Introduction",
        "Capturing moments of culture, community, and celebration",
      ),
      t("gallery.videoHeading", "Video gallery heading", "Video Gallery"),
    ],
  },
  {
    id: "future",
    label: "Future Vision",
    description: "Future expansion vision section.",
    fields: [
      t("future.eyebrow", "Small label", "Looking Ahead"),
      t("future.title", "Heading", "Future Expansion Vision"),
      area(
        "future.body",
        "Paragraph",
        "As we grow, Ojú Ìmọ́lẹ̀ Media Foundation envisions expanding our reach to serve communities across the Caribbean and throughout the diaspora. Our future plans include establishing cultural centers, developing comprehensive educational curricula, and building a global network of cultural preservation advocates.",
      ),
      t("future.goal.cultural-archive.title", "Goal 1 title", "Cultural Archive Center"),
      area(
        "future.goal.cultural-archive.desc",
        "Goal 1 description",
        "A dedicated facility for preserving and showcasing cultural artifacts, documents, and media",
      ),
      t("future.goal.partnerships.title", "Goal 2 title", "International Partnerships"),
      area(
        "future.goal.partnerships.desc",
        "Goal 2 description",
        "Collaborations with cultural organizations across the Caribbean, Africa, and global diaspora",
      ),
      t("future.goal.youth-academy.title", "Goal 3 title", "Youth Leadership Academy"),
      area(
        "future.goal.youth-academy.desc",
        "Goal 3 description",
        "Comprehensive programs to develop the next generation of cultural leaders and media professionals",
      ),
    ],
  },
  {
    id: "donate",
    label: "Donate / Donation Information",
    description: "Support our mission section and donation contact details.",
    fields: [
      t("donate.eyebrow", "Small label", "Make a Difference"),
      t("donate.title", "Heading", "Support Our Mission"),
      area(
        "donate.body",
        "Description",
        "Your support helps us preserve cultural heritage, document sacred traditions, empower communities, support humanitarian outreach, and inspire future generations through media, education, and cultural preservation.",
      ),
      t("donate.buttonLabel", "Button label", "Donate Now"),
      t("donate.email", "Donation email", "ojuimolefoundation@gmail.com", "Used for the donation button link."),
    ],
  },
  {
    id: "contact",
    label: "Contact Information",
    description: "Contact section and the contact details shown on the homepage and footer.",
    fields: [
      t("contact.eyebrow", "Small label", "Get in Touch"),
      t("contact.title", "Heading", "Contact Us"),
      area(
        "contact.subtitle",
        "Subtitle",
        "We would love to hear from you. Reach out to learn more about our work or discuss partnership opportunities.",
      ),
      t("contact.email", "Email address", "ojuimolefoundation@gmail.com"),
      t("contact.phone", "Phone number", "+1 (868) 254-2540"),
      t("contact.location", "Location", "6th Company Village, New Grant, Trinidad and Tobago"),
      area(
        "contact.responseTime",
        "Response time note",
        "We typically respond to inquiries within 24 to 48 hours. For urgent matters, please call us directly.",
      ),
    ],
  },
]

export const SITE_CONTENT_FIELDS: SiteField[] = SITE_CONTENT_GROUPS.flatMap((g) => g.fields)

const DEFAULTS: Record<string, string> = Object.fromEntries(
  SITE_CONTENT_FIELDS.map((field) => [field.key, field.default]),
)

const FIELD_MAP: Record<string, SiteField> = Object.fromEntries(
  SITE_CONTENT_FIELDS.map((field) => [field.key, field]),
)

/** Default value for a site content key (empty string when unknown). */
export function siteDefault(key: string): string {
  return DEFAULTS[key] ?? ""
}

export function siteField(key: string): SiteField | undefined {
  return FIELD_MAP[key]
}

export function isRegisteredSiteKey(key: string): boolean {
  return key in FIELD_MAP
}

/**
 * Keys that existed in the site before the registry was introduced. Inline
 * editing uses a few dynamic keys, so allow them alongside registry keys.
 */
export function isAllowedSiteKey(key: string): boolean {
  return isRegisteredSiteKey(key) || /^[a-z0-9]+(\.[a-z0-9_-]+)+$/i.test(key)
}
