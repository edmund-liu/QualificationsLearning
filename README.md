# AI Employee — Digital Human Avatar

A self-hosted **digital AI employee**: a talking 3D avatar that visitors can converse
with by voice or text, on your website or on a dedicated kiosk screen — configured
entirely from a backend admin panel.

Inspired by enterprise "digital human" platforms (Soul Machines/UneeQ, NVIDIA ACE,
D-ID, RAVATAR) and open-source projects like TalkingHead-3D and Linly-Talker, this
implementation runs the whole pipeline in the browser and one Next.js server, with
no per-minute vendor fees and no mandatory API keys.

## What it does

- **Talking 3D avatar** — a built-in stylized digital human rendered with Three.js:
  animated lip-sync while speaking, natural blinking, gaze that follows the visitor's
  pointer, idle motion, and a status halo (listening / thinking). Optionally swap in
  any **Ready Player Me compatible `.glb`** avatar via the admin panel — its
  jaw/blink morph targets are driven automatically.
- **Voice conversation** — speech-to-text in (Web Speech API, Chrome/Edge) and
  spoken replies out (browser TTS, any modern browser). No audio ever leaves the
  stack you control.
- **Pluggable AI brain** — Anthropic **Claude**, **OpenAI**, or a keyless **demo
  mode**, switchable at runtime from the admin panel. Adding another provider is one
  small file (`lib/ai/`).
- **Admin panel** (`/admin`) — configure persona (name, job title, personality,
  greeting, knowledge base), AI provider & API keys, voice, avatar appearance and
  colors, kiosk behaviour, and integrations. Changes go live on save, no restart.
- **Kiosk mode** (`/kiosk`) — fullscreen attract screen, tap-to-wake spoken
  greeting, hands-free listening loop, and automatic reset after inactivity. Built
  for dedicated physical screens in stores, lobbies and events.
- **Website embedding** — use the main page as-is or embed on any site:
  `<iframe src="https://your-host/kiosk" allow="microphone" />`.

## 3D Learning Portal

The repo also ships a **3D interactive, mobile-responsive learning portal**
(`/portal`) that aggregates learning videos from anywhere onto one site:

- **Four pillar cards** — Certifications & Qualifications, Professional Skills,
  Technical & IT, Personal Development — floating over a Three.js particle
  scene. Cards tilt in 3D toward the pointer on desktop and stack into a
  single-column layout on phones. Tapping a card opens that pillar's course
  catalogue.
- **Game-style popularity scores** — each card carries a 0–100 popularity
  meter you raise or lower from the backend; the leading pillar wears a
  "Most Popular" badge, and every card click is counted server-side so you can
  see real demand in the admin panel.
- **Video aggregation** — courses are playlists of lessons sourced from
  **YouTube, Vimeo, Spotlightr, self-hosted video files, or external course
  links**; paste any URL in the admin panel and the right player is rendered
  automatically.
- **Portal backend** (`/admin/portal`) — rename/re-color/re-order pillars,
  adjust scores, create courses and lessons, and publish/unpublish content;
  changes go live on save. Uses the same `ADMIN_PASSWORD` as the avatar admin.

Routes: `/portal` (3D home) → `/portal/<pillar>` (course catalogue) →
`/portal/course/<id>` (video playlist player). Data persists in
`data/portal.json` (gitignored, seeded with sensible defaults on first run).

### Learner accounts (Google Sign-In)

Learners sign in with Google from the portal header. Create OAuth credentials
in Google Cloud Console, add `https://your-host/api/auth/google/callback` as an
authorized redirect URI, and set:

```
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
AUTH_SECRET=any-long-random-string   # session cookie signing key
```

Accounts live in `data/users.json` (gitignored) with each learner's purchases
and subscription state.

### Selling (three switchable models)

The **Selling** section of `/admin/portal` turns commerce on/off and toggles
each model independently, so you decide which to use and when:

1. **One-time course purchase** — set a price (in cents) on any course.
2. **Pillar bundle** — set a bundle price on a pillar to sell all its paid
   courses at once.
3. **Site-wide subscription** — monthly all-access membership with its own
   name and price.

Locked courses show a paywall listing whichever options are enabled. Payments
run through **Stripe Checkout** (no SDK dependency — plain REST):

```
STRIPE_SECRET_KEY=sk_test_...        # test mode until you switch to live keys
STRIPE_WEBHOOK_SECRET=whsec_...      # webhook endpoint: /api/commerce/webhook
```

Point a Stripe webhook at `/api/commerce/webhook` with events
`checkout.session.completed` and `customer.subscription.deleted` to fulfil
purchases automatically. With commerce disabled (the default) everything
stays free.

### Spotlightr import

Save your Spotlightr API key in **Admin → Spotlightr library**, click *Load my
videos*, pick a course, and add videos from your library as lessons in one
click. The key is stored server-side only, in `data/portal.json`.

### Branding

The portal ships with an ISCA-inspired corporate palette (deep navy
`#071c33`, gold `#c9a227`) — both editable in **Admin → Site & branding**,
along with each pillar's accent color.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

- `/` — the AI employee widget (chat + voice + avatar)
- `/kiosk` — fullscreen kiosk experience
- `/admin` — admin panel (password: `admin` until you set `ADMIN_PASSWORD`, see `.env.example`)
- `/portal` — the 3D learning portal · `/admin/portal` — its backend manager

It works immediately in demo mode. For real conversations, open
**Admin → AI Brain**, choose Claude or OpenAI and paste an API key.

Production:

```bash
npm run build && npm start
```

Kiosk deployment on a physical screen:

```bash
chrome --kiosk --autoplay-policy=no-user-gesture-required https://your-host/kiosk
```

## Architecture

```
app/
  page.tsx               Website widget
  kiosk/page.tsx         Fullscreen kiosk mode
  admin/page.tsx         Admin panel
  api/chat               Conversation endpoint → configured AI provider
  api/config             Public config subset for the widget
  api/admin/*            Auth + full config read/write (cookie session)
components/
  Avatar3D.tsx           Three.js avatar: procedural head or .glb with morph targets
  ChatExperience.tsx     Shared chat/voice/kiosk experience
  admin/AdminPanel.tsx   Admin UI
hooks/useSpeech.ts       Web Speech API: recognition + synthesis
lib/
  config-schema.ts       Typed config + defaults (shared client/server)
  config.ts              Config store (JSON file in data/) — swap for a DB here
  auth.ts                Admin session auth
  ai/                    Provider abstraction: claude / openai / demo + prompt builder
  integrations/          Extension point: tool-calling against business systems
  vision/                Extension point: webcam vision ("the avatar can see")
```

Configuration is stored in `data/app-config.json` (gitignored — it holds API keys).
`lib/config.ts` is the single storage seam: replace its two functions to move to
SQLite/Prisma or a hosted database.

## Extension points (roadmap)

- **Integrations → live tool-calling** — integrations (REST/webhook/database) are
  already configurable in the admin panel and described to the AI; the next step,
  documented in `lib/integrations/types.ts`, is executing them via Claude tool-use /
  OpenAI function-calling so the employee can look up orders, check stock or book
  appointments.
- **Webcam vision** — planned flow in `lib/vision/types.ts`: on-device presence
  detection to greet approaching visitors, plus on-demand frame capture sent to the
  configured multimodal model ("what am I holding?").
- **Streaming + premium voices** — stream provider tokens for lower latency and add
  a cloud TTS option (e.g. ElevenLabs) behind the same voice config.
- **Analytics** — log conversations (with consent) for an admin insights view.

## Research references

- [D-ID — Enterprise AI avatar landscape](https://www.d-id.com/blog/navigating-the-ai-avatar-landscape-a-2026-guide-for-enterprise-leaders/)
- [NVIDIA — 2D/3D digital human avatars for AI agents](https://developer.nvidia.com/blog/expanding-ai-agent-interface-options-with-2d-and-3d-digital-human-avatars/)
- [Soul Machines](https://www.soulmachines.com/) and [digital human vendor comparison](https://www.digitalhumans.com/blog/the-best-digital-human-providers-platforms-comparison-rankings-2026)
- [met4citizen/TalkingHead — real-time lip-sync 3D avatars](https://github.com/met4citizen/talkinghead)
- [Linly-Talker — open-source conversational digital human](https://www.solosoft.dev/post/linly-talker-digital-human-2026/)
- [MachineAvatars — top digital human assistants](https://machineavatars.com/blog/top-digital-human-ai-assistants)
