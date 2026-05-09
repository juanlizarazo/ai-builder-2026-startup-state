# Startup State

> Built for **AI Builder Day** — Utah Governor's Office of Economic Development hackathon

## 🚀 Live at [startup.juanlizarazo.com](http://startup.juanlizarazo.com/)

---

Utah's startup ecosystem has world-class resources — free capital, mentorship, programs for every stage. The problem is findability. Founders working 100-hour weeks don't have time to hunt through a government website. **Startup State** fixes that with two interconnected tools.

---

## What We Built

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

---

## Stack

- **Frontend**: Angular 21 (standalone), Angular Material, SCSS
- **Backend**: Firebase Cloud Functions (TypeScript), Firestore
- **AI**: Claude (Anthropic) for Navigator chat and resource matching
- **Email**: Resend for briefing delivery
- **Hosting**: Firebase Hosting

---

## Hackathon Context

Built over a weekend for the **Utah Governor's Office of Economic Development AI Builder Day**. The challenge: build a working prototype of the Startup State platform — a resource navigator and startup map — production-quality enough to go live on `startup.utah.gov` and be shown to international investors.

Prize: $10,000 cash + potential to go live on the official state website.
