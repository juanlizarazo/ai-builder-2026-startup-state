# Startup State

> Built for **AI Builder Day** — Utah Governor's Office of Economic Development hackathon

## 🚀 Live at [startup.juanlizarazo.com](http://startup.juanlizarazo.com/)

---

Utah's startup ecosystem has world-class resources — free capital, mentorship, programs for every stage. The problem is findability. Founders working 100-hour weeks don't have time to hunt through a government website. **Startup State** fixes that with two interconnected tools.

---

## What I Built

### 1. Founder's Navigator
An AI-powered chat that helps founders find the right state resources in under two minutes. Tell it your situation — pre-seed in Salt Lake, veteran manufacturer in Ogden, rural agribusiness in St. George — and it surfaces exactly what's relevant. No hunting, no scrolling through a library of programs.

- Personalized resource recommendations via Claude AI
- Shareable briefing pages (founders can send their resource summary via email)
- Admin CRUD for content updates without redeployment

### 2. Utah Startup Map
An interactive visual map of every business in Utah's startup ecosystem — built to impress international investors and help founders find customers, partners, and capital.

- Filterable by sector, size, stage, hiring status, and location
- Self-service company profiles (claim, create, update)
- Rich profiles: name, website, employees, sector, founding year, LinkedIn, description, hiring status, job postings, photo gallery
- Investor view with live company count

### Auth & Profiles
- Email/password and Google sign-in
- Founders can save their Navigator briefing and manage their company listing

### Admin
- Full CRUD for resources and companies
- No developer required for content updates
- **Demo note:** On the role-select screen after sign-in, choose **Admin** to access the admin panel. This is a hackathon-only shortcut — in production, admin access would be granted via Firebase custom claims.

---

## How the AI Works

### Step 1 — Founder fills out a short intake form
Stage, industry, county, needs. Takes under a minute.

### Step 2 — Scoring filters the resource library
Every published resource is scored against the founder's profile:

| Match | Points |
|-------|--------|
| Stage match | +3 |
| Industry overlap | +2 |
| Location (county) match | +2 |
| Each matching need (up to 3) | +1 each |

The top 15 resources by score become candidates.

### Step 3 — Claude Sonnet ranks and explains
The 15 candidates go to **Claude Sonnet** with the founder's full profile. Claude returns exactly 6 picks, tiered by relevance, each with a one-sentence rationale written for that specific founder:

- **Most Relevant** — act on these now
- **Worth Knowing** — good to be aware of
- **Save for Later** — relevant at a future stage

Claude also writes a 2–3 sentence personalized summary at the top of the briefing.

### Step 4 — Live chat with Claude Haiku
After receiving their briefing, founders can ask follow-up questions. Each message goes to **Claude Haiku** (fast, low-latency) with:
- The founder's profile as context
- Their top-ranked resources in the system prompt
- The full conversation history

Claude can cite specific resources inline using `[RESOURCE:id]` notation — those citations render as clickable links that scroll to the resource card in the briefing.

### Step 5 — Suggested follow-ups
After the briefing loads, Claude Haiku generates 3 context-aware follow-up questions tailored to the founder's stage, county, and needs — so they know exactly what to ask next.

---

## Stack

- **Frontend**: Angular 21 (standalone), Angular Material, SCSS
- **Backend**: Firebase Cloud Functions (TypeScript), Firestore
- **AI**: Claude (Anthropic) for Navigator chat and resource matching
- **Email**: Resend for briefing delivery
- **Hosting**: Firebase Hosting

---

## Hackathon Context

Built solo over a weekend by **[Juan Lizarazo](https://juanlizarazo.com)** for the **Utah Governor's Office of Economic Development AI Builder Day**. The challenge: build a working prototype of the Startup State platform — a resource navigator and startup map — production-quality enough to go live on `startup.utah.gov` and be shown to international investors.

Prize: $10,000 cash + potential to go live on the official state website.

---

## Requirements Checklist

| Requirement | Status |
|-------------|--------|
| Working prototype / live demo | ✅ |
| Personalized resource experience (AI) | ✅ |
| Easily updatable without redeployment (admin CRUD) | ✅ |
| Map: self-service company profiles | ✅ |
| Map: rich profile pages (all required fields) | ✅ |
| Map: filterable by sector, stage, hiring status | ✅ |
| Map: verification flow for claims | ✅ (token-based email) |
| Dual audience — founders + investors | ✅ |
| Production quality | ✅ |
