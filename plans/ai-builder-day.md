# Plan-001 Review — Viability & Milestone Refinement

## Context

You asked whether `bilbao/.context/plans/plan-001-startup-state-founder-briefing.md` is viable for winning AI Builder Day, whether it's phased into testable milestones, and whether it needs refinement.

This file is a **review and milestone-restructure** of plan-001 — not a re-plan from scratch. The concept and architecture in plan-001 stand. What's missing is a milestone cut: plan-001 has a 13-step *build order* (steps 0–12), but those are sequential tasks, not demo-able checkpoints. For a weekend hackathon you want each milestone to be (a) shippable, (b) demo-able, and (c) a fallback if you run out of time.

---

## Verdict: viable, with disciplined scope cuts

**Strengths that map to the judging criteria:**

| Criterion | Weight | Why plan-001 is positioned to win |
|---|---|---|
| Usability & Experience | 30% | "Briefing" frame + Mad-Libs intake = judges remember this; not a generic chatbot |
| Technical Execution | 25% | Real RAG (tag filter + embeddings + LLM rerank), real ingest, real auth, real Firestore, deployable on Firebase |
| Design & Visual Impact | 25% | Editorial / Stratechery aesthetic is rare in hackathons; Fraunces+Inter Tight is genuinely unusual; "preparing your briefing" signature moment is the demo-clip moment |
| Innovation | 20% | The intake-as-sentence pattern + briefing-as-document framing is the differentiator. Most teams will ship a chatbot or a filtered list |

**The bet (revised):** Build *both* products real — Navigator + full Phase 2 Map (directory + interactive map + claim flow + email-domain verification + photo gallery + admin moderation). Honor the organizers' "depth beats breadth" warning by making each surface genuinely good — no fakes, no stubs, no "coming soon" pages. Yes, the time budget is tight; the cut-ladder below is the contingency, not the primary plan.

**No fakes anywhere — all real:**

| Item | Implementation |
|---|---|
| Recommendations | Real Claude API + real 213-row corpus |
| Chat | Real streaming RAG with real grounded citations |
| Admin | Real Firestore CRUD |
| Live counter | Real Firestore aggregate doc, incremented from Cloud Function |
| Email-me-the-briefing | Real Mailgun SMTP via Firebase Trigger Email extension |
| Map | Real Mapbox GL JS with real geocoded markers for all 223 companies |
| Claim flow | Real Cloud Function + real Mailgun verification email + real Firestore-backed token |
| Photo upload | Real Firebase Storage |
| Persona differentiation | Real, demonstrable in test |

**Where plan-001 over-reaches for a weekend:**

Plan-001 is a *complete product spec*. For a 2-day hackathon with a 3–5 minute demo, several items don't earn their slot:

### Final cut decisions (per your call)

| # | Item | Decision |
|---|---|---|
| 1 | **Dark mode** | DROPPED — light-only ships better |
| 2 | **Print-as-PDF stylesheet** | DROPPED — judges won't print |
| 3 | **Audit log** on admin | DROPPED |
| 4 | **"Sync from Google Sheet" diff-preview UI** | DROPPED — full admin CRUD covers the "non-developer updates without redeployment" requirement; initial 213-row migration runs once via the local ingest script. |
| 5 | **OpenAI embeddings** | DROPPED entirely — tag-filter + Claude rerank handles 213 resources with no second-vendor dependency |
| 6 | **"Re-embed on save" trigger** | KEPT as architectural placeholder — function file scaffolded but disabled. Flipping on later (if embeddings ever ship) is a one-line change. **Note:** logically depends on #5 being on; functionally a no-op for now. |
| 7 | **Browse fallback `/resources`** page | **KEPT — BUILDING IT.** Editorial table-of-contents of all 213 resources with sticky filter row (sector / stage / county / need). Visual language matches resource cards from the briefing. Banner at top driving traffic back to the briefing. |

### Confirmed kept and *upgraded* (your choices)

| # | Item | Decision |
|---|---|---|
| A | **Full Phase 2 Map** — directory + interactive map widget + claim flow + verification | UPGRADED from stub. Meets Hard Req #4 and #5 honestly. |
| B | **Live "briefings prepared" counter** | KEPT REAL — Firestore aggregate, not faked |
| C | **Email-me-the-briefing** | KEPT REAL — real transactional email via Firebase Trigger Email extension (uses SMTP / SendGrid) or Resend |
| D | **Full admin module** (resources) | KEPT — list + detail/edit + create + delete + custom-claim guard |

### Kept and **upgraded** — full admin CRUD

The brief's hard requirement ("non-developer updates without redeployment") demands a real admin. Per your direction, this is upgraded from "table with inline edit" to a **full admin module** because (a) it's the kind of surface judges check when assessing "production quality," (b) GOED staff are the actual end users for it, and (c) it's a credible second demo surface beyond the founder flow.

**Initial data migration = one-shot local script** (`functions/src/ingest/import-resources.ts`, run via `npm run ingest`) writes the 213 rows from `Resources List - Builder Day.xlsx` straight to Firestore. Run once at the start of M2. Not a UI feature; not shown in demo.

**Admin module scope (M3):**
- **`/admin/resources`** — list view: paginated table with search, filter by status (draft/published) and stage, status badge, click row → detail. "+ New resource" button.
- **`/admin/resources/:id`** — detail/edit page: full form with every field (title, description, link, email, industries multi-select, locations/counties multi-select, communities, stage single-select, needs multi-select, status toggle). Material form fields per `[MAT-04]`. Save with optimistic UI + `AlertBannerComponent` on error per `[ANG-07]`.
- **`/admin/resources/new`** — same form, blank state, on save redirects to `/admin/resources/:id`.
- **Delete** with confirm dialog.
- **Custom-claim gated route guard** — `/admin/*` only accessible if the user has `admin: true` custom claim. Non-admins get a "Not authorized" screen.
- **Set-role helper** — small Cloud Function `setAdminRole` callable only by an existing admin OR a one-shot script with the Firebase Admin SDK to grant yourself the claim during M1. Document the bootstrap step in the plan file.
- Visual style: same theme as the founder side, but density-forward — Material table with compact rows, no editorial flourishes. This is the back office.

**Where the plan needs tightening before execution:**

- Plan-001 says "Angular 21, signals, control-flow." `AGENTS.md` says **`[ANG-03]` Do NOT use signals — use regular properties and observables.** The plan must defer to `AGENTS.md`. (One word swap; flagging because it'll bite during code review.)
- Plan-001 names interfaces without the `I` prefix in the schema sketch. `[TS-10]` requires it. Easy fix at implementation time.
- "Re-embed on save" trigger is wired to embeddings — moot if we defer embeddings.

---

## Throughput model — AI agents, not human hours

Time estimates calibrated to human typing throughput don't apply here. Build is agent-driven; *typing code is not the bottleneck*. The real cost units are different:

**What's fast (agent does in minutes, not hours):**
- Scaffolding components, services, routes, guards
- Wiring Firebase Auth/Firestore/Functions
- Ingest scripts (xlsx → normalize → upsert)
- Cloud Functions (callables, RAG, email triggers)
- Mapbox GL JS integration with default styles
- Standard Material forms and tables
- Storage rules, Firestore rules, indexes
- Test scaffolds

**What's actually slow (review cycles, taste, integration):**

| Bottleneck | Why it's slow |
|---|---|
| **Editorial copy** (landing headline, briefing tone, status copy) | Taste-driven; needs your review and rewrites |
| **Mapbox custom style** | Visual taste; 1–3 iterations to land the warm-paper monochrome aesthetic |
| **Persona QA on the recommend output** | You have to read briefings A and B and confirm they feel right; iterate the prompt |
| **Signature transition** (motion timing, status copy cadence) | Taste-driven; needs to be felt, not described |
| **Resource-card visual language** (left rule, tier label, metadata row) | Taste-driven; agent can scaffold but you'll iterate |
| **Mobile reflow on real devices** | Requires actual hardware to QA |
| **Mailgun sender domain DNS** | External: SPF/DKIM records propagating |
| **Mapbox account + token** | External: account creation, billing setup |
| **Firebase project on Blaze plan** | External: billing must be enabled for Cloud Functions and the Trigger Email extension |
| **Demo recording** | Manual; you in front of the screen, ~30–60 min for a clean take |

**Implication:** the plan no longer carries hour budgets per milestone. Instead, milestones are ordered by *dependency depth* and *review-cycle count*. If something gets stuck, it'll be stuck on a bottleneck above, not on lines-of-code.

**Pre-flight checklist (do these before agents start coding):**

- [ ] Firebase project upgraded to **Blaze plan** (required for Cloud Functions + Mailgun extension)
- [ ] **Mapbox account** created, access token saved
- [ ] **Mailgun** API key + sender domain confirmed; DNS (SPF/DKIM) propagated; sandbox-or-real domain decided
- [ ] **Anthropic API key** stored in Firebase secrets (`firebase functions:secrets:set ANTHROPIC_API_KEY`)
- [ ] `xlsx` files in `resources/` are the latest provided versions
- [ ] Local toolchain: Node 20, Firebase CLI, gcloud (for emulator), Angular CLI

These are the actual blockers — getting them out of the way first means agents are never waiting on external accounts during the build.

## Milestones — Build → Verify → Done

Six phases. Each has a **scope** (what to build), an explicit **verification gate** (what must pass before moving on), and a **done definition** (the demo claim if you stopped here). Do not start the next milestone until the verification gate is green; the gate is the contract.

---

### M1 — Skeleton on Firebase

**Done if you stop here:** Anonymous founders hit a styled live URL, every route resolves, Firestore has all 213 resources loaded.

**Scope (build):**
- Reset `juanlizarazo/plan-001-review` to `origin/main`; copy plan-001 + this milestone plan into `plans/ai-builder-day.md` in the repo so it's tracked in source.
- Verify scaffolding builds: `npm install` in `app/` and `functions/`, `ng build`, `firebase deploy --only hosting` succeeds.
- Wire **anonymous Firebase Auth** on first visit (silent sign-in, persisted).
- Apply **theme tokens**: Fraunces (display) + Inter Tight (body/UI) + JetBrains Mono (numerals); indigo primary `#3B4CCA`; warm-paper bg `#FAF8F4`; light mode only.
- Define Firestore data model: `resources/`, `profiles/`, `sessions/`, `users/`, `companies/`, `claims/`, `metrics/`, `mail/`. Write `firestore.rules` (resources public-read-where-published; profiles/sessions owner-only; companies public-read; claims locked; metrics public-read; mail locked).
- Run **one-shot ingest script** `import-resources.ts` reading `Resources List - Builder Day.xlsx` → normalize pipe-delimited `Industries`/`Locations`/`Communities`/`Topics` into arrays → write to `resources/`. Includes a Claude classification pass for the `needs` taxonomy.
- Stand up **routing skeleton** with placeholder components: `/` (landing), `/intake`, `/b/:id` (briefing), `/admin/*`, `/map`, `/directory`, `/companies/:id`, `/resources`.

**Verification gate (all must pass):**
1. ✅ Live URL responds; opening it triggers anonymous sign-in (visible UID in dev tools).
2. ✅ Firestore has exactly 213 docs in `resources/` with normalized arrays (verify by inspecting one doc — `industries` is `string[]`, not pipe-string).
3. ✅ Every route in the skeleton renders without console errors.
4. ✅ Fraunces, Inter Tight, JetBrains Mono all load (Network tab shows the woff2s); the masthead in `<h1>` renders in Fraunces.
5. ✅ `firestore.rules` compile and deploy without errors; `metrics` is publicly readable, `mail` is locked.

---

### M2 — Briefing end-to-end with personalized recommend

**Done if you stop here:** Founder completes the Mad-Libs sentence and gets a personalized 6-resource briefing in <4 seconds. Persona A and Persona B see demonstrably different briefings. The signature transition plays.

**Scope (build):**
- `<sentence-builder>` Mad-Libs intake (stage / industries / county / needs / urgency tokens). Mobile reflow to bottom-sheet pickers.
- `recommend` callable Cloud Function: profile in → tag-filter shortlist (`industries ∩ profile.sectors`, `locations ∩ profile.region`, stage match, needs overlap) → Claude rerank top 8 → return top 6 with per-item rationale + tier (Most Relevant / Worth Knowing / Save for Later).
- Briefing page rendering: masthead, "What we heard" restatement, tiered resource cards (custom: left indigo rule, no shadows, tier label small-caps, primary action button), `BRIEFING N°{sessionShortId}`, today's date.
- "Preparing your briefing" **signature transition** (~3s, four status copy stages: "Reading your situation…" / "Filtering 213 programs…" / "Ranking the top matches…" / "Drafting your next moves…").
- Persist `profiles/{uid}` (overwritten on intake change) and `sessions/{id}` (one per briefing generation).

**Verification gate (all must pass):**
1. ✅ Filling all tokens enables the "Prepare my briefing" button; clicking it triggers the transition and lands on the briefing page in <4s end-to-end.
2. ✅ **Persona A** (pre-revenue, tech / AI, Salt Lake County, needs capital + mentorship, urgency fast) and **Persona B** (Late Stage Growth, Life Sciences, Provo / Utah County, needs customers + hiring, urgency steady) → ≥4 of 6 resources differ between the two briefings.
3. ✅ Each resource card has a per-item rationale that references the founder's profile (not generic copy).
4. ✅ Inline-edit on a profile token in "What we heard" re-runs the recommend and updates the briefing without a full reload.
5. ✅ `sessions/{id}` doc is written with `profileSnapshot` + `recommendations[]`; `profiles/{uid}` reflects the latest intake.

---

### M3 — Navigator chat + share + full resource admin + counter + email

**Done if you stop here:** Founder asks follow-ups with grounded citations. Admin (with claim) can fully manage the 213 resources from the UI. Live counter ticks. Email-me-the-briefing actually delivers via Mailgun. Stable share URL works.

**Scope (build):**
- `<navigator-dock>` chat: streaming RAG via Claude. Retrieval = tag-filter on profile + keyword score against title/description; pass top 6 retrieved + briefing context + chat history to Claude. Stream tokens. Citations render as inline ¼-height resource cards anchored in the briefing.
- Three personalized first-question suggestions in chat empty state, generated from the founder's profile.
- Stable **share URL** `/b/{sessionId}` — read-only briefing view (no chat, no edit, no PII beyond what was in the briefing).
- **Full resource admin module** (`/admin/resources` list + `/admin/resources/:id` detail + `/admin/resources/new`):
  - List view: paginated table, search by title, filter by status (draft/published) and stage. "+ New resource" button.
  - Detail/edit form: every field — title, description, link, email, industries multi-select, locations multi-select, communities, stage single-select, needs multi-select, status toggle.
  - Create flow: same form, blank state, on save redirects to detail.
  - Delete with confirm dialog.
  - Custom-claim route guard on `/admin/*`; non-admin gets a "Not authorized" screen.
  - Bootstrap admin claim via a one-shot script (`functions/src/admin/grant-admin.ts`) you run once with your UID.
- **Live counter** on landing masthead: a `metrics/briefings` doc, incremented from the `recommend` Cloud Function via `FieldValue.increment(1)`. Frontend reads it via Firestore listener and displays "Briefings prepared this week: N."
- **Email-me-the-briefing**: button on briefing page opens a small dialog ("Where should we send it?"). Calls a `sendBriefingEmail` callable that renders a clean HTML email and writes to `mail/{id}` — the **Firebase Trigger Email extension** picks it up and sends via Mailgun SMTP. Pre-flight: sender domain DNS records (SPF/DKIM) propagated.

**Verification gate (all must pass):**
1. ✅ Chat: ask "I need legal help to incorporate" → response cites a real resource by ID; clicking the citation scrolls to that card and pulses its left rule.
2. ✅ Chat empty state shows three suggestions tied to the founder's profile (e.g., mentions their stage or sector).
3. ✅ Admin: create a brand-new resource → publish → re-run a matching persona's briefing → the new resource appears.
4. ✅ Admin: edit an existing resource title → reload briefing → updated title shows.
5. ✅ Admin: delete a draft → it's gone.
6. ✅ Non-admin user hitting `/admin/resources` is bounced to "Not authorized."
7. ✅ Live counter increments visibly when a fresh briefing is generated in another tab.
8. ✅ Email-me-the-briefing: enter your address → email arrives within ~30s with the briefing rendered properly (resource titles, your "what we heard," links work).
9. ✅ Open `/b/{sessionId}` in incognito → read-only briefing view loads (no edit affordances visible).

---

### M4 — Directory + interactive map + browse fallback

**Done if you stop here:** Investors see Utah's full ecosystem on a beautiful interactive Mapbox map plus a filterable directory of all 223 startups. Founders who want to browse all 213 resources directly have a real `/resources` page.

**Scope (build):**
- One-shot ingest script `import-companies.ts`: read `Map Data for Builder Day .xlsx`, clean data-quality issues (column-misalignment on `# of Employees`, trailing-space variants on `Section`/`Stage`), **geocode addresses** via Mapbox Geocoder (cache results to avoid re-billing), write to `companies/{id}` with normalized schema. Run once.
- `/directory` list view: filter by sector / stage / employees range; search by name; editorial card grid (custom company-card component, mirrors resource-card visual language).
- `/companies/:id` detail page: render all required brief fields — Name, Website, LinkedIn, Description, Address, Stage, Employees, Sector, Year founded, Hiring status, Job postings (read-only list of titles + apply links). Gallery section is empty / "no photos yet" until M5 wires uploads.
- `/map` interactive map: **Mapbox GL JS** with a custom monochrome style tuned to the warm-paper palette. Markers clustered by zoom, custom marker SVG matching the editorial aesthetic. Click marker → side-panel with company summary + "View profile" link. Style tuning is taste-driven; iterate 1–3 times.
- Wire from landing "I'm exploring Utah's ecosystem" card → `/map`.
- **Browse fallback `/resources`**: editorial table-of-contents layout, sticky filter row (sector / stage / county / need) using Material chips, same resource-card visual language (compact density), persistent top banner "Don't know where to start? Take the 60-second briefing →" linking to `/intake`.

**Verification gate (all must pass):**
1. ✅ `companies/` has 223 docs with normalized fields and geocoded `lat`/`lng`.
2. ✅ `/map` loads all 223 markers (clustered at low zoom). Click a cluster → zooms in. Click a marker → side panel shows company summary.
3. ✅ "View profile" → `/companies/:id` renders every brief-required field.
4. ✅ `/directory` filters work: pick sector "Life Sciences" → list shrinks to matching companies. Search by name returns the right results.
5. ✅ `/resources` lists all 213 resources, filters work, banner CTA drives to `/intake`.
6. ✅ All three surfaces (`/map`, `/directory`, `/resources`) responsive on mobile (no horizontal scroll, marker side-panel becomes bottom-sheet).
7. ✅ Mapbox style passes a "looks better than pampam.city" gut check (your call as the taste reviewer).

---

### M5 — Self-service company claim flow + verification + photo gallery

**Done if you stop here:** Anyone can claim their company profile via email-domain verification, then edit it (description, hiring status, job postings, photos). Edge cases (mismatched email domains) flow to an admin moderation queue.

**Scope (build):**
- "Claim this company" button on `/companies/:id` for unclaimed entries → opens a small dialog: name, role, work email.
- Callable function `requestCompanyClaim`: creates a `claims/{claimId}` doc in `pending` state with a one-time `verificationToken` (random 32-byte hex, 24h expiry), writes to `mail/{id}` to send a verification email via the Trigger Email + Mailgun pipeline (already wired in M3) with link `/claim/verify?token=...`.
- `/claim/verify` page: extracts token, calls `verifyCompanyClaim` callable. The function:
  - Checks token matches a pending claim, not expired.
  - Compares email domain to the claim's `company.website` domain.
  - **Match** → set `claims.status = 'approved'`, add `companyId` to `users/{uid}.claimed[]`, mark `companies/{id}.claimedBy = uid`.
  - **Mismatch** → set `claims.status = 'pending_review'`. Show user "Submitted for review — we'll email when approved."
- `/companies/:id/edit` (route-guarded: only the claimer can access): edit form for description, hiring status, **job postings list** (add/remove rows of `{title, link}`), employees count, sector, photos. Per `[GIT-02]` the edit form follows the side-panel async-submit pattern from `AGENTS.md [UI-12]`–`[UI-15]`.
- **Photo gallery upload** to Firebase Storage path `/companies/{id}/photos/`. Multiple images, preview, delete. Storage rules: only the claimer can upload/delete; anyone can read.
- **Admin moderation queue** at `/admin/claims`: list of pending-review claims with claim metadata (claimer name, role, email, company, why it failed auto-verify) and Approve / Reject buttons. (This is the surface that handles the edge cases — see "What is the moderation queue" note above.)
- Notification email on claim approval: when admin approves a pending-review claim, fire another Trigger Email entry to notify the claimer "You're verified — start editing your profile."

**Verification gate (all must pass):**
1. ✅ Happy path (matched domain): claim a company with an email matching its website domain → email arrives → click link → claim approved → edit page accessible → upload a photo → public profile shows it.
2. ✅ Edge path (mismatched domain): claim a company with a Gmail address → email arrives → click link → "Submitted for review" message → claim shows up in `/admin/claims` → admin approves → claimer receives "you're verified" email → edit page accessible.
3. ✅ Edit page persists changes: edit description + add a job posting → save → reload public profile → changes visible.
4. ✅ Photo gallery: upload 3 images → all preview correctly → delete one → only 2 remain → public profile reflects the same 2.
5. ✅ Storage rules: a non-claimer attempting upload is rejected (check via Firebase emulator or rules test).
6. ✅ Expired token: try a verification link 25h after creation → "This link has expired" message; no claim approval.
7. ✅ Job postings render on the public `/companies/:id` page as a list of "{title} → Apply" links.

---

### M6 — Polish + mobile + demo recording

**Done if you stop here:** Final.

**Scope (build):**
- Mobile reflow QA on real device: landing, intake (chips → bottom sheets), briefing (stack), chat (bottom-sheet drag-up), directory (single column), map (full-screen + bottom sheet for marker details), `/resources` browse, claim flow.
- Empty / weak-match states with honesty copy ("Only two strong matches. We'd rather give you two than fake six.").
- Keyboard nav + AA contrast pass on the founder flow.
- Record **demo video** (target: 3–4 min). Suggested take: landing → live counter visible → click founder card → sentence intake → signature transition → briefing → Navigator chat with citation → admin edits a resource → reload briefing → email-me-the-briefing (cut to inbox) → back to landing → "exploring ecosystem" → map → click marker → company profile → claim flow walkthrough → admin moderation queue (show the edge case being approved).
- Final `firebase deploy`, smoke-test on mobile + desktop on the live URL.

**Verification gate (all must pass):**
1. ✅ Mobile Safari: every surface above is usable (no horizontal scroll, no off-screen controls, tap targets ≥44pt).
2. ✅ Lighthouse on the production URL: zero red a11y issues on `/`, `/intake`, `/b/:id`, `/companies/:id`.
3. ✅ Console clean on every surface (no errors, no warnings about deprecated APIs).
4. ✅ Demo video exported, ≤4 min, clean cuts, audio synced.
5. ✅ Live URL works in incognito on a phone you don't own (test on a coworker's device or LTE).

### Order of cuts if something is fighting you

Time isn't the constraint, but specific surfaces sometimes refuse to cooperate (Mapbox style won't render right, photo gallery upload bumps into Storage rules, etc.). If a specific surface is eating review cycles and demo day is closing, drop in this order:

1. Browse fallback `/resources` (M4) — demote.
2. Photo gallery upload (M5) — show placeholder.
3. Admin moderation queue (M5) — auto-approve all email-domain-matched claims and silently reject mismatches with a "contact support" message.
4. Mobile polish for `/map` and `/directory` (M6) — desktop-only for those surfaces.
5. Job postings field on company profile (M5) — single field "open roles?" Y/N instead. *(This degrades a Hard Requirement field from the brief; only cut if truly stuck.)*
6. Cluster markers (M4) — show all 223 markers raw if clustering is fighting you.
7. Three-question chat suggestions (M3) — ship empty chat with placeholder.
8. Per-item rationale on resource cards (M2) — ship without.
9. Signature transition motion (M2) — ship a plain spinner.

Above the line = required for a winning demo. Cuts 1–4 are acceptable losses, 5–9 are last-resort. Keep cutting in order until the bottleneck clears.

---

## Refinements to plan-001 (apply before coding M1)

1. Replace "signals + control-flow" with "regular properties + observables + new control-flow syntax" per `AGENTS.md [ANG-03]` and `[ANG-02]`.
2. Prefix interfaces with `I` in the schema (`IResource`, `IProfile`, `ISession`) per `[TS-10]`. File them in `.interfaces.ts`.
3. Drop OpenAI embedding dependency from M1–M3. Keep `embedding: number[]` field reserved on the schema, populate only in stretch.
4. Drop "re-embed on save" trigger.
5. Keep admin resource CRUD (REQUIRED by the brief). Replace the elaborate "Sync from Google Sheet" diff-preview UI with a re-runnable local ingest script (`functions/src/ingest/import-resources.ts` invoked via `npm run ingest`).
6. "Save by email" → KEEP REAL. Use Firebase Trigger Email extension (configured with SendGrid SMTP or similar). Real transactional email.
7. Cut print stylesheet, dark mode (LOCKED), audit log, sheet-sync UI from Phase 1.
8. Map fully built (Phase 2 promoted, not stubbed). Add `import-companies.ts` ingest script and the M4–M5 surfaces.
8. Confirm `@angular/material` version on first install → pick M3 vs M2 theming API. Plan-001 already flags this.

---

## Critical files (relative to repo root)

- `plans/ai-builder-day.md` (copy of plan-001 + this milestone cut into the repo)
- `app/src/app/theme/_theme.scss`, `_palette.scss`, `_typography.scss`
- `app/src/app/core/services/firebase.service.ts`, `auth.service.ts`, `ai.service.ts`, `metrics.service.ts` (live counter listener)
- `app/src/app/features/landing/landing.component.{ts,html,scss}` (with live counter + dual paths)
- `app/src/app/features/navigator/intake.component.*`, `plan.component.*`, `chat-dock.component.*`, `email-briefing-dialog.component.*`
- `app/src/app/features/admin/admin.routes.ts`, `resources-list.component.*`, `resource-edit.component.*`, `resource-form.component.*` (shared between new + edit), `confirm-delete-dialog.component.*`, `admin.guard.ts`, `claims-queue.component.*` (M5)
- `app/src/app/features/resources/resources-browse.component.*` (M4 browse fallback)
- `app/src/app/features/companies/companies.routes.ts`, `directory.component.*`, `company-detail.component.*`, `company-edit.component.*`, `claim-dialog.component.*`, `claim-verify.component.*`
- `app/src/app/features/map/map.component.*` (Mapbox GL JS wrapper)
- `app/src/app/features/map/mapbox-style.json` (custom monochrome style tuned to warm-paper palette)
- `app/src/app/shared/components/{masthead,sentence-builder,resource-card,briefing-section,navigator-dock,company-card,filter-bar}/*`
- `app/src/types/firestore.d.ts`
- `functions/lib/firestore/index.d.ts`, `functions/lib/types/index.d.ts`
- `functions/src/ai/{recommend,chat,enrich-needs}.ts`
- `functions/src/ingest/import-resources.ts`, `import-companies.ts`
- `functions/src/admin/set-role.ts`
- `functions/src/email/send-briefing.ts` (callable that renders the briefing as HTML and writes to the `mail/` collection consumed by Trigger Email extension)
- `functions/src/claims/{request-claim,verify-claim,approve-claim}.ts`
- `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `firebase.json`
- `firebase.json` extension entry for Firebase Trigger Email

Existing scaffold to reuse: `LoadingService`, `AlertBannerComponent`, `SidePanelComponent`, `ScreenToolbarComponent`, `MainLayout`, `PublicLayout`, anonymous-auth wiring (verify), the auth/login screen.

---

## Verification (end-to-end, after M6)

1. `firebase emulators:start` boots Auth + Firestore + Functions + Hosting. `ng serve` proxies to emulator.
2. Persona A pre-revenue tech founder Salt Lake County → briefing has Founder Friendly + relevant SLC resources, top tier feels right.
3. Persona B scaling life sciences Provo → ≥4 of 6 resources differ from Persona A.
4. Chat: "I need legal help to incorporate" → grounded answer with citations.
5. Admin (with custom claim): create a new resource → publish → matching founder persona sees it on next briefing. Edit title of existing resource → founder reload → title updated, no redeploy. Delete a draft → gone. Non-admin user hitting `/admin` → bounced to "Not authorized."
6. Sheet-sync: publish a Google Sheet with one added + one changed + one deleted row → paste URL into `/admin/sync` → preview shows three changes → confirm → Firestore matches.
7. Live counter increments visibly on the landing page when a fresh briefing is generated in another tab.
8. Email-me-the-briefing: click button → email arrives via Mailgun in inbox with the briefing rendered properly.
9. Browse fallback: `/resources` lists all 213 resources, filters work, banner CTA returns to intake.
10. Map: 223 markers (clustered at low zoom) on Mapbox, click pin → company side panel → "View profile" → company detail page with all required fields.
11. Claim flow: claim a company with email matching its domain → email arrives → click verification link → claim approved → edit page accessible → upload photo → public profile shows it. Domain mismatch → goes to admin claims queue → admin approves.
12. Share URL opens read-only briefing in incognito.
13. Mobile Safari renders intake chips as bottom sheets; chat dock as bottom sheet; map as full-screen with bottom-sheet marker details.
14. Lighthouse: no a11y red flags, no console errors.
15. `firebase deploy` succeeds; live URL works on mobile + desktop.

---

## Bottom line

Going for the win means meeting **every** Hard Requirement honestly with no fakes: real Navigator, real full resource admin (CRUD), real browse fallback, real interactive Map, real claim flow with email-domain verification, real admin moderation queue for edge cases, real counter, real Mailgun transactional email.

**Final cuts:** dark mode, print stylesheet, audit log, OpenAI embeddings, sheet-sync diff-preview UI.

**Built real, no fakes:** full resource admin (list + detail + create + delete), browse fallback `/resources`, live counter (Firestore aggregate), Mailgun transactional email via Firebase Trigger Email extension, full Phase 2 Map (Mapbox interactive map + directory + company profile pages with all brief-required fields including job postings + claim + email-domain verification + photo gallery + admin moderation queue for mismatched-domain claims).

Six demo-able milestones, no per-milestone hour budgets — typing is fast, review cycles are the cost. The real bottlenecks are taste-driven (Mapbox style, editorial copy, signature transition motion, persona QA), external (Mailgun DNS, Mapbox account, Firebase Blaze plan), and manual (mobile-device QA, demo recording). Pre-flight checklist clears the external blockers before agents start; the cut-ladder names what to drop if a specific surface is fighting you.

The shape that wins the room is intact: **Founder Briefing** frame, sentence-as-intake, editorial aesthetic, signature transition moment, real interactive Utah ecosystem map, real self-service claim flow.
