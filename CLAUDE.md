# Start here, Claude

Read `HANDOFF.md` before changing this project. This is the actual source of the live AutomationWorks website.

## Preserve these decisions

- **No public pricing.** Every project is quoted individually after a free consultation. Do not add prices, dollar amounts, tiers, "from $X", monthly fees, setup fees or price fields in JSON-LD to any page, meta tag or OG description. `npm run lint` fails if pricing reappears. The only allowed dollar amounts are the visitor's own budget-range options on `/consultation/`.
- Pricing questions get this answer (see `src/data/faq.ts`): "Every business is different, so we quote each project individually after a free consultation. You'll get a clear written proposal with no obligation."
- AutomationWorks is the parent company with departments: Social Media Automation (`/social-media-automation/`), Website Automation & Revamps (`/website-automation/`), and Business Workflow Automation & Client Portals (homepage + eight industry pages).
- Every consultation CTA links to `/consultation/` (optionally `?service=social-media|website|workflow|not-sure` and `&industry=<slug>`). The old modal dialog is retired.
- Keep the restrained light design: steel blue `#2b6487`, charcoal ink, warm off-white paper `#fbfaf8`, DM Sans body and Manrope headings (self-hosted in `public/fonts/`).
- The workflow demos are live HTML/JS and auto-start. They are **not videos**: no play button, timeline, scrubber or video styling. Keep the brief AW entry reveal (homepage), animated cursor, pause/resume, visitor takeover and reduced-motion support.
- Never invent testimonials, client logos, results, reviews, statistics, guarantees, offices or contact details. Use obvious placeholders like `[CLIENT QUOTE]`.
- Every page has a unique static title, meta description, canonical URL, OG tags and JSON-LD, available without JavaScript.
- Keep consultation records private. Never commit `.env` files, Blob credentials or real inquiry data. Demos use sample data and must not send anything.

## Work in this repository

- Astro (static output) + React + Tailwind CSS v4. Pages in `src/pages/`, shared pieces in `src/components/`, copy/data in `src/data/`.
- React components render to static HTML at build time. Only `ConsultationForm` (`client:load`) and `WebsiteShowcase` (`client:visible`) hydrate. Prefer zero-JS components.
- Several components are adapted from 21st.dev (see the comment at the top of each file). Restyle anything new from 21st to the tokens in `src/styles/global.css`.
- The consultation backend is unchanged: `api/consultations.js` + `lib/consultation-handler.js` (Vercel Function + private Vercel Blob). Don't replace it with an alert, fake success, mailto or disconnected form. The form must keep sending the same JSON keys.
- Before shipping: `npm run build` (includes page/metadata checks) and `npm run lint` (type check + pricing check). Check mobile (390px) for horizontal overflow and console errors.
- GitHub source and Vercel deployment are separate. Do not assume pushes deploy until the repository is linked to the existing Vercel project. Keep existing environment variables/storage connections when deploying.
