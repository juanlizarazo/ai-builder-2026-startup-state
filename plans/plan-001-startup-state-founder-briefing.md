# AI Builder Day — Startup State (Plan)

## Context

This is the kickoff plan for **AI Builder Day (Utah GOED)** — a weekend hackathon with real stakes: winning builds go live on `startup.utah.gov` and get shown to international investors.

The brief defines two products. Per organizers' explicit warning ("rather have one exceptional product than two half-baked"), **we focus Phase 1 entirely on Part 1 — The Founder's Navigator** — and architect Phase 2 (The Utah Startup Map) as a deferred but pre-wired extension on the same Firebase platform.

**Why Navigator first?**
- Higher signal on judging criteria — "Usability & Experience" (30%) and "Innovation" (20%) are easier to nail with a personalized AI guide than with a static map.
- Reuses Utah's existing curated resource data (already provided as a sheet) — no scraping/data-wrangling tax.
- The Map needs verification flows, image hosting, claim workflows — all Firebase-native, but expensive in build time.
- Done well, the Navigator is the *destination* the Map points users into. Building it first makes the Map more valuable later.

**Goals**
- Production-quality, deployable, beautiful Angular Material app on Firebase Hosting.
- Personalized founder experience (≤ 2 minutes to "what should I do next").
- Non-technical content updates (no redeploy).
- Architecture that opens the door for Phase 2 without rework — shared auth, shared theme, shared layout, reserved routes, Firestore namespaces ready.

---

## References & Source Material

- **Existing site we'd replace/enhance:** [startup.utah.gov](https://startup.utah.gov/) — current top-nav: *Start Your Journey · Resources · Get Funding · Why Utah? · Events · News · Contact*. This is the "library" IA judges said fails founders; we use it as the **anti-pattern** — our Navigator is *not* a menu of categories, it's a guided conversation that ends in a personalized plan.
- **Phase 2 reference map:** [pampam.city/utah-startup-map](https://www.pampam.city/utah-startup-map-rtqSlvDvpOKV8Y5VrdZN) — visual + filterable. We'll match or beat this on look-and-feel, plus add self-service claim/edit.
- **Data — already in `resources/`** (xlsx, can be converted to CSV for ingest):
  - **`Resources List - Builder Day.xlsx`** — 213 rows × 9 cols. Headers: `id, Title, description, Communities, Industries, Locations, Topics, link, email`. `Industries` and `Locations` are **pipe-delimited** lists (e.g. `"Aerospace and Defense|Agriculture|..."`, `"Beaver|Box Elder|..."`). `Topics` holds a single stage label (e.g. `"Late Stage Growth"`). This is the Phase 1 corpus.
  - **`Map Data for Builder Day .xlsx`** — 223 rows × 12 cols. Headers: `Display Type, LinkedIn Link, Startup Name, Full Address, Description, Website, Stage, # of Employees, Section, ...` (3 unnamed cols). **Data-quality notes for Phase 2:** the `# of Employees` column actually contains dates (looks like a column-misalignment), and `Section` and `Stage` have trailing-space variants — needs a cleanup pass during ingest. Phase 2 only.

## Repository Layout

```
/
├── app/                    # Angular 21 (latest) standalone, Angular Material, custom theme — seeded from user-provided scaffolding
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/              # Auth, Firestore, AI client, guards
│   │   │   ├── shared/            # Design system: buttons, cards, chips, layouts
│   │   │   ├── features/
│   │   │   │   ├── landing/       # Dual-audience hero
│   │   │   │   ├── navigator/     # Onboarding intake + personalized results + chat
│   │   │   │   ├── resources/     # Browse / filter library (fallback)
│   │   │   │   ├── admin/         # Content management (auth-gated)
│   │   │   │   └── map/           # Phase 2 stub route — "Coming Soon"
│   │   │   └── theme/             # Angular Material tokens, palette, typography
│   │   └── styles/
│   ├── angular.json
│   └── package.json
├── functions/              # Firebase Cloud Functions (Node 20, TypeScript)
│   ├── src/
│   │   ├── ai/                    # recommend, chat (streaming)
│   │   ├── ingest/                # Resource import from CSV/Sheet
│   │   ├── admin/                 # Custom claims, role assignment
│   │   └── index.ts
│   └── package.json
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
└── .firebaserc
```

---

## Phase 1 — The Founder's Navigator

### Design concept: "The Founder Briefing"

A single conceptual frame ties every surface together. The product is not a *portal*, *dashboard*, *quiz*, or *chatbot* — it is a **briefing**: a personalized document the State of Utah quietly prepares *for you*, in 60 seconds, with the resources, deadlines, and next moves that match your situation.

Why this frame:
- **Memorable.** Judges see hundreds of "AI portals." A briefing is a different category.
- **Anti-library.** The brief explicitly calls the existing site a "library" failure. A briefing is the opposite of a library — curated, addressed-to-you, time-bounded.
- **Investor-ready.** Reads as credible, governmental, professional — not toy-like.
- **Founder-shaped.** Founders read decks, briefs, memos. They don't read filter sidebars.
- **Print-able and shareable.** A briefing has a real-world artifact (PDF, email, share-link). Extends the experience past the app.
- **Tonally distinct from generic AI UX.** No "Welcome! What can I help you with today? 👋" chatbot energy. No purple gradients. No "AI-generated" badges. Editorial, declarative, restrained.

Every screen earns its place against this frame: does it feel like part of the briefing experience, or like a generic SaaS surface? If the latter, redesign.

### Voice & copy principles

- **Journalistic, declarative, specific.** Bad: "Find resources to help your business grow." Good: "Eight months ago, the state opened $2.3M in non-dilutive grants for pre-revenue Utah founders. Most never find them. Tell us about your company — we'll show you what's yours."
- **Second-person, present tense.** "You qualify for…" / "You should apply by Friday."
- **Numbers over adjectives.** "$15K · 14-day turnaround · Lehi" beats "Generous, fast funding option in northern Utah."
- **No exclamation marks. No emoji. No "Hey there!".** Restraint signals seriousness.
- **Short headlines, long-enough paragraphs.** The plan page should read like a Stratechery memo, not a SaaS product tour.

### Surface 1 — Landing (the "front cover")

A masthead, not a hero block.

- **Top bar:** small wordmark (`UTAH FOUNDER BRIEFINGS` set in tracked-out caps) · today's date · "Briefings prepared this week: 247" live counter from Firestore aggregate. No nav menu — this isn't a site to browse.
- **Display headline** (asymmetric, left-aligned, large, tight): *"Utah's startup playbook is hiding in plain sight. We'll prepare yours in 60 seconds."* — set in the display face (see Typography below).
- **Two paths beneath the headline**, presented as two large cards laid on a 2/3 + 1/3 grid (intentionally unequal):
  - Primary card (2/3 width): *"I'm building a company in Utah."* → starts intake.
  - Secondary card (1/3 width): *"I'm exploring Utah's ecosystem."* → investor/visitor lens (resource directory + Phase-2 map teaser).
- **Below the fold:** a **sample briefing preview** — three actual resource cards rendered as if from a real briefing, slightly faded, with a label *"What a briefing looks like."* This is *show-don't-tell* and shortcuts the "what is this" question.
- **Footer:** small attribution to GOED, link to startup.utah.gov, version stamp.
- **Atmosphere:** generous negative space, a faint paper-grain texture overlay (CSS `feTurbulence` + low-opacity SVG, or a small noise PNG), subtle horizontal rules between sections. Indigo used sparingly — only on the primary CTA, the live counter dot, and `<a>` underlines.

### Surface 2 — Intake (Mad Libs, not Typeform)

The intake is the most-visible interaction. We reject two clichés:
1. **Typeform clone** — one big question per page, slow and patronizing for 6 questions.
2. **Multi-step form with progress bar** — feels like government paperwork, the exact thing we're escaping.

Instead: **a single sentence the founder completes by tapping inline tokens.**

```
I'm a [pre-revenue ▾] founder building in [tech / AI ▾] from
[Salt Lake County ▾]. Right now I most need [capital ✕] [mentorship ✕]
[customers +], and I'm moving [fast ▾].
```

- Each `[token]` is an inline pill that opens a small popover with options (chips for multi-select, single-select for stage/county/urgency).
- As the founder fills tokens, the sentence becomes a real, readable English sentence — they're literally *declaring intent*, not filling a form.
- Below the sentence: a single button that updates its label as the sentence completes:
  - 0 tokens: button is hidden / disabled.
  - 1–4 tokens: *"Keep going…"*
  - All tokens filled: *"**Prepare my briefing →**"*
- Estimated time-to-complete: ~25-40 seconds for a motivated founder.
- Optional: a small "Skip the questions, show me everything" link → goes to the browse fallback.
- Mobile: same sentence reflows; tokens become full-width chips that open bottom sheets.

This pattern is uncommon enough to be memorable, fast enough to beat Typeform, and *legible as a sentence* in a way no form is.

### Signature moment — "Preparing your briefing"

The transition between intake submit and plan render is the **single highest-impact moment** in the product. We invest disproportionate motion budget here:

- 2.5–4 seconds long. Not a generic spinner.
- Background fades to a "document preparation" state: warm paper background, the founder's sentence rises to the top and locks in place as the *briefing's subtitle*.
- A `BRIEFING N°2541` masthead types in (uses the founder's session id, monospace numerals).
- Today's date stamps in beneath.
- Below, three placeholder cards skeleton-shimmer in sequence with status copy that updates:
  *"Reading your situation…"* → *"Filtering 213 programs…"* → *"Ranking the top matches…"* → *"Drafting your next moves…"*
- The status copy is honest — these are real backend stages. Latency is the feature, not a bug.
- Final transition: cards fill in with their content via a staggered fade-up (50ms apart), then the chat dock slides in from the right.

This is the moment that gets clipped into the demo video. It's also the moment that justifies "AI" in a way that feels earned, not gratuitous.

### Surface 3 — Your Briefing (the plan page)

Layout = a real document. Not a dashboard, not a card grid.

```
┌──────────────────────────────────────────────────────────────────────┐
│  UTAH FOUNDER BRIEFINGS                            BRIEFING N°2541  │
│  ──────────────────────────────────────────────────────────────────  │
│                                                                      │
│  Prepared for a pre-revenue founder building tech / AI from          │
│  Salt Lake County, who needs capital and mentorship, fast.           │
│                                                  May 8, 2026         │
│  ──────────────────────────────────────────────────────────────────  │
│                                                                      │
│  WHAT WE HEARD                                                       │
│  Two-sentence restatement of their profile in plain language.        │
│  Proves we listened. Editable inline ("Not quite right? Adjust →").  │
│                                                                      │
│  WHAT YOU SHOULD DO THIS WEEK                                        │
│  1. ____ (concrete, dated)                                           │
│  2. ____                                                             │
│  3. ____                                                             │
│                                                                      │
│  YOUR TOP RESOURCES                                                  │
│  Tier I — Most Relevant (3 cards, full detail)                       │
│  Tier II — Worth Knowing (2 cards, condensed)                        │
│  Tier III — Save for Later (1–2 cards, single-line)                  │
│                                                                      │
│  THE NAVIGATOR                                                       │
│  [chat dock, persistent on right rail at desktop, bottom on mobile]  │
└──────────────────────────────────────────────────────────────────────┘
```

Concrete decisions:
- **Section headings** set in tracked-out small caps, with hairline rules above.
- **Resource cards** are not Material `<mat-card>` clones. Custom: a left rule in indigo, a tier label, the title in display weight, the *why-this-matches-you* line in italic body, then a row of metadata chips (sector · stage · county · ~deadline) and a primary action ("Apply", "Visit", "Email"). No shadows. Borders only.
- **Tier labels** are explicit and human ("Most Relevant", "Worth Knowing", "Save for Later") — no "★★★" or score percentages.
- **Inline editing of the profile sentence** — clicking a token in "What we heard" re-opens the intake popover and re-runs the recommendation. No reload, no "back to intake" trip.
- **Sticky right rail (desktop):** save-by-email card · "Share this briefing" · "Print as PDF". Briefing has a stable shareable URL: `/b/N2541`.
- **Print stylesheet:** the briefing prints as a clean 1–2 page PDF. We test this; it's part of the demo.
- **Empty / weak-match states:** if recommendations are thin, *say so* — "Only two strong matches. We'd rather give you two than fake six." This honesty is itself a design choice.

### Surface 4 — The Navigator (chat, framed as margin notes)

The persistent chat reads as **margin annotations on the briefing**, not as a chatbot.

- **Desktop:** docked on the right rail of the plan page, ~360px wide. Heading: *"Ask the Navigator."* Subhead: *"Follow up on your briefing."*
- **Mobile:** collapses to a bottom sheet that drags up; same content.
- **Empty state:** three suggested first questions personalized to their profile (e.g. "What's the deadline on the SBIR program?", "Which mentor program fits a pre-revenue founder?", "Are there any in-person events in Salt Lake this month?").
- **Streaming:** Claude streams token-by-token at a deliberate cadence (the SDK already does this; we throttle to ~30 tokens/sec for readability rather than firehose).
- **Citations** render as inline mini-cards (a ¼-height version of the resource card), clickable to scroll the briefing to that resource. Reinforces that the chat is *anchored* in the briefing.
- **No "AI" labels, no robot avatars, no "✨".** The Navigator is implicit; the trust comes from the citations.
- **Tone (system prompt):** terse, declarative, journalistic — same voice as the rest of the product.

### Surface 5 — Browse fallback (`/resources`)

For users who decline the briefing, or admins / partners auditing what's available.

- **Editorial table-of-contents layout**, not a filter dashboard. Categories as chapter headings; resources as entries.
- Sticky filter row at top (sector · stage · county · need) using Material chips.
- A persistent banner at the top: *"Don't know where to start? Take the 60-second briefing →"* — drives users back to the guided flow.
- Same resource-card visual language as the briefing, slightly more compact.

### Surface 6 — Admin (`/admin`)

Workmanlike, density-forward — admins live here and need speed:

- Resource table with inline edit on key fields, draft/publish toggle, status badges.
- "Sync from sheet" → diff preview → confirm.
- "Re-embed all" button (after taxonomy changes).
- Audit log: who edited what, when.
- Visually inherits the same theme but uses condensed table density. No editorial flourishes — this is the back office.

### Typography

The single highest-leverage upgrade against "default Material" feel — and worth the small extra investment:

- **Display face: Fraunces** (Google Fonts, free, variable). Modern serif with a strong character — used for the wordmark, the landing display headline, briefing section heads, and the briefing number. *Not* used for body or UI.
- **Body / UI face: Inter Tight** (Google Fonts, free). Tight metrics work well in editorial layouts; default Inter is too wide for our document feel.
- **Monospace numerals: JetBrains Mono** for the briefing N°, dates, and any tabular numerals.

All three configured once in the Angular Material typography tokens (`app/src/app/theme/_theme.scss`). +30 minutes over Inter-only; total theming budget ~1.5 hours.

### Color & atmosphere

- **Light mode (default):** warm paper background `#FAF8F4` (not pure white), ink `#15171C`, indigo primary `#3B4CCA` used sparingly (CTAs, links, the hairline accent on resource cards), a single muted accent `#7A6E5A` (a warm neutral) for tier labels and metadata.
- **Dark mode:** ink `#0E1014`, paper-equivalent `#1A1D24`, indigo gets a slight lift to `#6B7BFF` for contrast.
- **Atmosphere:** a 2% noise overlay at the page level for "paper" feel. No gradients. No glassmorphism. No mesh backgrounds. The atmosphere comes from typography, hairlines, and grain — not effects.

### Motion strategy

Three high-impact moments. Everything else: minimal.
1. **Landing → intake:** the masthead lifts up, the headline rotates out, the sentence-completion drops in. ~600ms, eased.
2. **Intake → briefing (the signature moment described above).** ~3s.
3. **Chat citations:** clicking a citation scrolls the briefing to the cited resource and pulses its left rule briefly.

No scattered hover micro-interactions, no parallax, no entrance animations on every card. Restraint is the aesthetic.

### Component inventory (custom, not stock Material)

These five custom components do most of the heavy lifting and live in `app/src/app/shared/`:
- `<masthead>` — the editorial header used on landing + briefing.
- `<sentence-builder>` — the Mad-Libs intake interaction.
- `<resource-card>` — three density variants (full / condensed / single-line).
- `<briefing-section>` — the small-caps + hairline section block.
- `<navigator-dock>` — the chat experience as margin notes.

Everything else uses stock Angular Material.

### What we are deliberately *not* doing

- No purple-gradient hero.
- No floating chatbot bubble in the corner.
- No splash screen with a glowing logo.
- No "How it works" 3-step illustration.
- No testimonial carousel.
- No animated AI sparkle effects on streaming text.
- No emoji as decoration.
- No chartjunk; if a chart appears, it earns its place.

### User journey (operational summary)

1. **Landing** → masthead, dual paths, sample briefing teaser.
2. **Intake** → Mad-Libs sentence, ~30s.
3. **Signature transition** → "preparing your briefing" sequence.
4. **Briefing page** → editorial document with tiered resources + Navigator dock.
5. **Follow-up via Navigator** → chat anchored to briefing with grounded citations.
6. **Save / share** → email-me, PDF print, shareable `/b/{id}` URL.
7. **Browse fallback** (optional path) → editorial TOC of all resources.
8. **Admin** (auth-gated) → resource CRUD + sheet sync + audit log.


### Personalization engine

- **Resources** stored in Firestore. Schema mirrors the source columns and normalizes the pipe-delimited lists into arrays:
  - `id` (carry over the source id), `title`, `description`, `link`, `email`
  - `industries: string[]` (split `"...|...|..."`), `locations: string[]` (counties, split), `communities: string[]`, `topics: string[]` (stage labels split too in case multiple)
  - Derived: `stage` (normalized enum from `topics`), `needs: string[]` (derived/tagged in a one-time enrichment pass — capital/mentorship/education/customers/hiring/legal), `embedding: number[]`
  - `status: 'published' | 'draft'`, `updatedAt`, `updatedBy`
- An enrichment pass runs once at ingest: classify each resource into our `need` taxonomy via Claude (cached), so personalization can match founder needs without forcing founders to use the source's vocabulary.
- Embeddings via OpenAI `text-embedding-3-small` (cheap, fast, fine for this corpus size). Stored on the resource doc.
- **Recommend (callable function)**: takes founder profile → (a) tag-filter shortlist, (b) cosine-rank by embedding similarity to a profile-derived query, (c) pass top-N + profile to LLM for final ranking + per-item rationale + suggested actions. Cache by profile hash.
- **Chat (streaming function)**: server-side RAG. Retrieves relevant resources by hybrid search (tag + embedding), grounds response. Cites resources by ID; UI renders inline cards.

### Updatable content (non-technical)

- **Admin UI** in the same Angular app, custom-claim gated.
  - Resource CRUD with draft/publish.
  - "Sync from Google Sheet" — paste published-CSV URL, function fetches, diffs against Firestore, shows preview, admin confirms upsert.
  - Re-embed on save (function trigger on resource write).
- No redeploy required for content. Firestore is the source of truth.

### Theme & design (constrained)

User wants minimum time on theming. We honor that — *all* design effort goes into custom Navigator components (`<masthead>`, `<sentence-builder>`, `<resource-card>`, `<briefing-section>`, `<navigator-dock>`) and **none** into Material widget customization. See **Typography**, **Color & atmosphere**, **Motion strategy** sections above for the specifics.

- **Stock Angular Material** for buttons, form fields, dialogs, menus, chips. Light + dark modes. Use whatever theming API the installed `@angular/material` version supports (M3 if available in this version, M2 SCSS API otherwise — check `@angular/material`'s package version once we pull the scaffolding in).
- Single theme override file (`app/src/app/theme/_theme.scss`): primary = `#3B4CCA`, surface tints from the warm-paper palette, type tokens wired to the chosen font stack.
- **Total theming budget:** ~1.5 hours including the typography wiring (3 Google Fonts), pending the typography decision below.

### Tech stack

| Layer | Choice |
|---|---|
| Frontend | **Angular 21 (latest)**, standalone components, signals, control-flow syntax, **Angular Material** (M3 if the installed version supports it, M2 otherwise — confirm at install), AngularFire — built on top of user-provided scaffolding |
| Hosting | Firebase Hosting (single SPA target) |
| Backend | Firebase Cloud Functions (Node 20, TS) — onCall + onRequest |
| DB | Firestore (resources, users, profiles, sessions, companies-stub) |
| Auth | Firebase Auth — **anonymous-first**; optional upgrade to email/Google to save plan, required (with admin custom claim) for `/admin` |
| Storage | Firebase Storage (Phase 2 photo gallery, configured but not used in Phase 1) |
| AI | **Claude (Anthropic)** via `@anthropic-ai/sdk` from Cloud Functions, with prompt caching on the resource corpus |
| CI / Deploy | `firebase deploy` from local; GitHub Action stub for later |

### Firestore schema (Phase 1 + Phase 2 stubs)

```
resources/{id}            # Phase 1
  name, description, link, category, sectors[], stages[], needs[], regions[],
  audience[], tags[], embedding[], status: draft|published, updatedAt, updatedBy

users/{uid}               # Phase 1
  email?, displayName?, role: founder|admin, createdAt

profiles/{uid}            # Phase 1 — founder intake
  stage, sectors[], region, needs[], urgency, updatedAt

sessions/{id}             # Phase 1 — recommendation + chat history
  uid, profileSnapshot, recommendations[], messages[], createdAt

companies/{id}            # Phase 2 stub — schema reserved, rules locked down
claims/{id}               # Phase 2 stub
```

### Security rules (sketch)

- `resources` — public read where `status == 'published'`; write requires `admin` claim.
- `profiles/{uid}` — owner read/write only.
- `sessions/{id}` — owner read/write only.
- `companies` / `claims` — locked (returns false) until Phase 2 rules ship.

---

## Phase 2 — The Utah Startup Map (deferred; door open)

Pre-wired now, built later:

- Reserved route `/map` shipping a "Coming Soon" page with email capture so we get credit for the breadth.
- `companies` and `claims` collections defined in rules (locked), Storage bucket configured.
- Shared auth, theme, layout already work — Phase 2 = new feature module, not new project.
- When built: Mapbox/MapLibre for the visual map, claim flow with email-domain verification, profile fields per brief, filters mirroring the Navigator's sector/stage/region taxonomy (single source of truth).

---

## Critical files (to be created)

- `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`
- `app/angular.json`, `app/src/app/app.config.ts`, `app/src/app/app.routes.ts`
- `app/src/app/theme/_palette.scss`, `_typography.scss`, `_theme.scss`
- `app/src/app/core/firebase.providers.ts`, `auth.service.ts`, `ai.service.ts`
- `app/src/app/features/navigator/intake.component.ts`, `plan.component.ts`, `chat-dock.component.ts`
- `app/src/app/features/admin/resources-table.component.ts`, `resource-edit.component.ts`, `sheet-sync.component.ts`
- `functions/src/ai/recommend.ts`, `chat.ts`, `embed.ts`
- `functions/src/ingest/import-resources.ts` (xlsx → normalize → enrich `needs` via Claude → embed → upsert)
- `functions/src/admin/set-role.ts`

---

## Build order (suggested for the weekend)

0. **Reset branch + persist plan into the repo.** First actions on exit: (a) reset current branch to `origin/main` (user has already merged a separate PR with the Angular 21 + Firebase scaffolding); (b) copy this plan file to `plans/ai-builder-day.md` in the repo so it lives in version control; (c) `npm install` in `app/` and `functions/` to confirm the scaffolding builds; (d) read `package.json` to confirm `@angular/material` version and decide M3 vs M2 theming API. Keep `plans/ai-builder-day.md` updated as decisions evolve.
1. **Wire Firebase + deploy hello-world.** Confirm Firebase project linked, Functions skeleton present (add if not), anonymous auth wired, deployed to Hosting.
2. **Apply theme.** Stock Angular Material + the chosen typography stack + brand primary + light/dark. ~1.5 hours, then move on.
3. **Firestore schema + rules** (resources + profiles + sessions; companies/claims locked stubs).
4. **Resource ingest script** (`functions/src/ingest/import-resources.ts`): xlsx → normalize → Claude enrichment pass for `needs` → embed → upsert. Run once locally. Real data live in Firestore.
5. **Landing + intake flow** + routing skeleton. Anonymous-auth on first visit. Profile saves to Firestore.
6. **Recommend Cloud Function (Claude)** + Plan page rendering with per-item rationale + suggested actions.
7. **Chat dock** with streaming RAG, grounded citations rendered as inline resource cards.
8. **Browse fallback** `/resources` with filter sidebar (sector / stage / county / need).
9. **Admin UI** (resource CRUD + re-run ingest button).
10. **Phase 2 stubs**: `/map` "Coming Soon" page with email capture, locked rules for `companies`/`claims`, Storage bucket configured.
11. **Polish pass**: animations, empty states, mobile, a11y, copy.
12. **Deploy, smoke-test, record demo.**

---

## Verification

- **Local dev**: `firebase emulators:start` (Auth + Firestore + Functions + Hosting) + `ng serve` proxied to emulator.
- **Manual end-to-end**:
  - Landing → intake (founder persona A: pre-revenue tech founder in SLC) → plan renders 3–6 *visibly different* resources than persona B (scaling life sciences in Provo).
  - Chat: ask "I need legal help to incorporate" → returns grounded answer citing resources.
  - Admin: edit a resource, refresh founder view, change appears without redeploy.
  - Sheet sync: paste sheet URL → preview diff → confirm → resources update.
- **Deploy check**: `firebase deploy` succeeds; live URL works on mobile and desktop.
- **A11y / polish**: keyboard nav across intake, color contrast AA, no console errors.

---

## Decisions (locked)

- **Angular version:** 21 (latest). User is providing a base starter structure — we build on it rather than scaffolding from `ng new`.
- **AI provider:** Claude (Anthropic) via Cloud Functions, with prompt caching on the resource corpus. Embeddings via OpenAI `text-embedding-3-small`.
- **Theme:** stock Angular Material + light/dark (M3 if the installed version supports it, M2 otherwise; confirmed at install time). Brand primary = **deep indigo `#3B4CCA`**. Type stack = **Fraunces** (display) + **Inter Tight** (body/UI) + **JetBrains Mono** (numerals/monospace). Warm-paper light mode (`#FAF8F4` / ink `#15171C`). Total theming budget: ~1.5 hours.
- **Auth:** anonymous-first; upgrade to email/Google optional for save-state; admin custom claim for `/admin`.
- **Data:** real data already provided in `resources/` (Resources List for Phase 1, Map Data for Phase 2). Ingest = a one-time TS script that reads the xlsx (via `xlsx` npm package) → normalizes pipe-delimited fields → enrichment pass via Claude → upserts to Firestore. Admin Sheet-sync UI layered on after.
