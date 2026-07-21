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
  order: number;
}

export interface PortalData {
  siteTitle: string;
  siteTagline: string;
  pillars: Pillar[];
  courses: Course[];
}

export const DEFAULT_PORTAL: PortalData = {
  siteTitle: "Qualifications Learning Portal",
  siteTagline: "Four pillars. One place to learn, grow and get qualified.",
  pillars: [
    {
      id: "certifications",
      title: "Certifications & Qualifications",
      tagline: "Accredited paths to recognised credentials",
      description:
        "Structured programmes that prepare you for recognised certifications and formal qualifications.",
      color: "#f59e0b",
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
      color: "#38bdf8",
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
      color: "#a78bfa",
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
      color: "#34d399",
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
