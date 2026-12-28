# Startup State

> Built solo by [Juan Lizarazo](https://juanlizarazo.com) of [Mindignite Group](https://mindignitegroup.com) for **AI Builder Day** — Utah Governor's Office of Economic Development

## Live at [startupstate.mindignitegroup.com](https://startupstate.mindignitegroup.com/)

Utah's startup ecosystem has world-class resources — free capital, mentorship, programs for every stage. The problem is findability. Founders working 100-hour weeks don't have time to hunt a government website. **Startup State** fixes that with two tools.

---

## The Two Tools

### 1. Founder's Navigator
Fill out a 1-minute intake form (stage, industry, county, needs) and get a personalized briefing of exactly which state resources apply to you — with a rationale for each. Then chat with it.

### 2. Utah Startup Map
An interactive map of every business in Utah's startup ecosystem. Founders find partners, customers, and capital. Investors see the full picture. Companies self-manage their own listings.

---

## Demo Flow

**As a founder:**
1. [startupstate.mindignitegroup.com](https://startupstate.mindignitegroup.com/) → **Build my blueprint**
2. Fill out the intake form → get your personalized briefing
3. Chat with the AI, ask follow-up questions
4. Email yourself the briefing

**As an investor:**
1. Landing page → **Explore the map**
2. Filter by sector, stage, hiring status
3. Click any company for a full profile

**As admin (demo shortcut):**
1. Sign in → on the role-select screen, choose **Admin**
2. Manage resources (add, edit, publish/unpublish)
3. Review and approve company claims

---

## How the AI Works

**Step 1 — Scoring** filters the full resource library against the founder's profile:

| Match | Points |
|-------|--------|
| Stage | +3 |
| Industry | +2 |
| County | +2 |
| Each need matched (up to 3) | +1 |

Top 15 candidates go to Claude.

**Step 2 — Claude Sonnet** ranks and explains. Returns exactly 6 picks in three tiers:
- **Most Relevant** — act now
- **Worth Knowing** — good to be aware of
- **Save for Later** — relevant at a future stage

Each pick has a one-sentence rationale written for that specific founder's profile.

**Step 3 — Live chat via Claude Haiku** (fast, low-latency). The system prompt includes the founder's profile and their top resources. Claude cites resources inline using `[RESOURCE:id]` — those render as clickable links that scroll to the resource card.

**Why two models?** Sonnet for the one-shot ranking (accuracy matters, latency doesn't). Haiku for every chat message (latency matters, lower cost at scale).

---

## Company Claiming

Anyone can claim their company's listing:
1. Find the company on the map → **Claim listing**
2. Enter your role — email is pulled from your signed-in account
3. A verification link is emailed to you
4. Admin reviews and approves the claim
5. Owner gets an approval email and can now edit the profile

Claimed companies can update: description, sector, employee count, hiring status, job postings, photo gallery.

---

## Keeping Content Fresh

Resources are managed entirely through the admin panel — no developer or redeployment needed. Add, edit, publish, or unpublish any resource. The AI immediately uses the updated library on the next request.

---

## Production Notes

| Hackathon shortcut | Production equivalent |
|---|---|
| Role-select screen to become Admin | Firebase custom claims set by super-admin |
| Claiming verified by admin manually | Domain-match auto-approval or LinkedIn verification |
| Single Firebase project | Same stack, just a `startup.utah.gov` domain |

---

## Stack

- **Frontend**: Angular 21 (standalone), Angular Material, SCSS
- **Backend**: Firebase Cloud Functions (TypeScript), Firestore
- **Map**: Mapbox GL
- **AI**: Claude Sonnet + Haiku (Anthropic)
- **Email**: Resend
- **Hosting**: Firebase Hosting

---

## Requirements Checklist

| Requirement | Status |
|---|---|
| Working prototype / live demo | ✅ |
| Personalized resource experience (AI) | ✅ |
| Easily updatable without redeployment | ✅ |
| Map: self-service company profiles | ✅ |
| Map: rich profiles (all required fields) | ✅ |
| Map: filterable by sector, stage, hiring status | ✅ |
| Map: verification flow for claims | ✅ token-based email |
| Dual audience — founders + investors | ✅ |
| Production quality | ✅ |
