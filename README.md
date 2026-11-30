# AutomationWorks

Production website for AutomationWorks: marketing, website and operations automation for restaurants, real estate, engineering, logistics and construction businesses.

**Live:** https://www.automationworks.ca/

**Continuing in Claude? Read [CLAUDE.md](CLAUDE.md), then [HANDOFF.md](HANDOFF.md).**

## Stack

- [Astro](https://astro.build) (static output) + React + Tailwind CSS v4. Pages are plain HTML; only the consultation form and the before/after slider load React in the browser.
- 18 pages (incl. `/free-audit/` and `/thank-you/`): homepage, three pillar pages (Marketing, Websites, Operations), `/consultation/`, five primary and six legacy industry pages.
- Node.js 24 Vercel Function at `api/consultations.js` + private Vercel Blob storage for consultation requests; each new lead is also emailed to sales@automationworks.ca via Resend (`lib/lead-email.js`).
- No public pricing: every project is quoted individually after a free consultation.

## Local development

```sh
npm ci
npm run dev        # http://localhost:4321
```

The consultation API only runs on Vercel (or `vercel dev` with an authorized, linked project and a test environment). Never commit the Blob token.

## Checks

```sh
npm run build      # builds dist/ and verifies pages, unique metadata, JSON-LD, duplicate ids
npm run lint       # astro check (types) + pricing lint (fails on prices, tiers, price fields)
npm test           # lead email step (fake Resend API)
```

## Deployment

`vercel.json` installs with `npm ci`, runs `npm run build`, serves `dist/`, enables clean URLs and trailing slashes, and keeps the consultation function's 15-second limit. The Vercel project is `kosta-x-george/automationworks`.

## Important files

| Path | Purpose |
| --- | --- |
| `src/pages/index.astro` | Homepage |
| `src/pages/social-media-automation.astro`, `website-automation.astro`, `operations-automation.astro` + `src/components/PillarPage.astro` + `src/data/pillars.ts` | Marketing, Websites and Operations pillar pages |
| `src/components/home/` | Homepage sections |
| `src/assets/photos/` + `src/components/Photo.astro` | Graded Unsplash photography, responsive delivery |
| `src/pages/consultation.astro` + `src/components/ConsultationForm.tsx` | Consultation page and form |
| `src/pages/free-audit.astro` + `src/components/AuditForm.tsx` | Free audit offer page and form (same backend) |
| `src/pages/thank-you.astro` | Post-submit page (counts leads in analytics) |
| `marketing/` | Google Business Profile copy and images (not deployed) |
| `src/pages/[industry].astro` + `src/data/industries.ts` | Industry pages (5 primary + 6 legacy) |
| `src/layouts/BaseLayout.astro` | Shared head (SEO, OG, JSON-LD), header, footer |
| `src/components/` | Sections, many adapted from 21st.dev (credited in each file) |
| `src/styles/` | Design tokens (`global.css`) and self-hosted fonts |
| `api/consultations.js`, `lib/consultation-handler.js` | Consultation backend (unchanged) |
| `public/` | Logo, icons, fonts, robots.txt, sitemap.xml, social preview image |

Feather interface icons are in `public/icons/`; see `THIRD_PARTY_NOTICES.md`.
