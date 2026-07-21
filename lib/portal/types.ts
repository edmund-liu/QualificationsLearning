/**
 * Data model for the 3D Learning Portal.
 *
 * The portal shows four "pillar" cards. Each pillar aggregates courses, and
 * each course is a playlist of lessons whose videos can come from YouTube,
 * Vimeo, Spotlightr, self-hosted files, or link out to an external site.
 * Everything here is editable from the admin panel and persisted as JSON.
 */

export type VideoSource =
  | "youtube"
  | "vimeo"
  | "spotlightr"
  | "file"
  | "external";

export interface Lesson {
  id: string;
  title: string;
  source: VideoSource;
  /** Watch/embed/file URL. For "external" this is the page linked to. */
  url: string;
  durationMin?: number;
  description?: string;
}

export interface Course {
  id: string;
  pillarId: string;
  title: string;
  description: string;
  /** Optional cover image URL shown on the course card. */
  thumbnail?: string;
  level?: "Beginner" | "Intermediate" | "Advanced";
  published: boolean;
  /** When set, the course card links straight out instead of opening lessons. */
  externalUrl?: string;
  /** One-time price in cents. 0 / unset = free course. */
  priceCents?: number;
  lessons: Lesson[];
  order: number;
}

export interface Pillar {
  id: string;
  title: string;
  tagline: string;
  description: string;
  /** Accent color (hex) used for the card glow, meter and 3D scene. */
  color: string;
  /** Emoji badge shown on the card; an image URL overrides it if set. */
  icon: string;
  image?: string;
  /** Popularity score 0–100, set from the backend — the "game" number. */
  score: number;
  /** Total card clicks recorded from the portal (read-only telemetry). */
  clicks: number;
  /** Bundle price in cents for every paid course in this pillar. */
  bundlePriceCents?: number;
  order: number;
}

/**
 * Selling configuration. All three models (one-time course purchase, pillar
 * bundle, site-wide subscription) can be toggled independently from the
 * backend, so you decide which to use and when. With `enabled` off the whole
 * portal stays free. Prices are charged via Stripe Checkout once
 * STRIPE_SECRET_KEY is set.
 */
export interface CommerceSettings {
  enabled: boolean;
  /** ISO currency code for Stripe, e.g. "sgd", "usd". */
  currency: string;
  oneTimeEnabled: boolean;
  bundlesEnabled: boolean;
  subscriptionEnabled: boolean;
  subscriptionName: string;
  subscriptionPriceCents: number;
}

export interface SpotlightrSettings {
  /** Spotlightr API key, used to import your video library. Stored only in data/portal.json (gitignored). */
  apiKey: string;
}

/** Brand palette applied across the portal (ISCA-inspired defaults). */
export interface BrandSettings {
  /** Page background (deep navy). */
  background: string;
  /** Primary accent (gold). */
  accent: string;
}

export interface PortalData {
  siteTitle: string;
  siteTagline: string;
  brand: BrandSettings;
  commerce: CommerceSettings;
  spotlightr: SpotlightrSettings;
  pillars: Pillar[];
  courses: Course[];
}

export const DEFAULT_PORTAL: PortalData = {
  siteTitle: "Qualifications Learning Portal",
  siteTagline: "Four pillars. One place to learn, grow and get qualified.",
  // ISCA-inspired corporate palette: deep navy ground, gold accent.
  brand: {
    background: "#071c33",
    accent: "#c9a227",
  },
  commerce: {
    enabled: false,
    currency: "sgd",
    oneTimeEnabled: true,
    bundlesEnabled: true,
    subscriptionEnabled: true,
    subscriptionName: "All-Access Membership",
    subscriptionPriceCents: 4900,
  },
  spotlightr: {
    apiKey: "",
  },
  pillars: [
    {
      id: "certifications",
      title: "Certifications & Qualifications",
      tagline: "Accredited paths to recognised credentials",
      description:
        "Structured programmes that prepare you for recognised certifications and formal qualifications.",
      color: "#c9a227",
      icon: "🎓",
      score: 72,
      clicks: 0,
      order: 0,
    },
    {
      id: "professional-skills",
      title: "Professional Skills",
      tagline: "Communication, leadership & business acumen",
      description:
        "Practical workplace skills: presenting, negotiating, managing teams and projects.",
      color: "#4f9fd8",
      icon: "💼",
      score: 58,
      clicks: 0,
      order: 1,
    },
    {
      id: "technical-it",
      title: "Technical & IT Courses",
      tagline: "Hands-on technology and digital skills",
      description:
        "From spreadsheets to software development, cloud and AI — learn by doing.",
      color: "#7c88d8",
      icon: "💻",
      score: 64,
      clicks: 0,
      order: 2,
    },
    {
      id: "personal-development",
      title: "Personal Development",
      tagline: "Mindset, habits and lifelong growth",
      description:
        "Build confidence, productivity and wellbeing habits that compound for life.",
      color: "#3fa88a",
      icon: "🌱",
      score: 45,
      clicks: 0,
      order: 3,
    },
  ],
  courses: [
    {
      id: "sample-cert-course",
      pillarId: "certifications",
      title: "Getting Certified: A Starter Roadmap",
      description:
        "A sample course showing how lessons from different video platforms are aggregated in one place. Replace it with your own from the admin panel.",
      level: "Beginner",
      published: true,
      order: 0,
      lessons: [
        {
          id: "sample-lesson-1",
          title: "Welcome to the portal (YouTube sample)",
          source: "youtube",
          url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          durationMin: 4,
          description: "Swap this URL for any YouTube, Vimeo or Spotlightr video.",
        },
      ],
    },
  ],
};
