# Start here, Claude

Read `HANDOFF.md` before changing this project. This is the actual source of the live AutomationWorks website.

## Preserve these decisions

- **No public pricing.** Every project is quoted individually after a free consultation. Do not add prices, dollar amounts, tiers, "from $X", monthly fees, setup fees or price fields in JSON-LD to any page, meta tag or OG description. `npm run lint` fails if pricing reappears. The only allowed dollar amounts are the visitor's own budget-range options on `/consultation/`.
- Pricing questions get this answer (see `src/data/faq.ts`): "Every business is different, so we quote each project individually after a free consultation. You'll get a clear written proposal with no obligation."
- The story is three pillars: **Marketing** (`/social-media-automation/`, every social platform), **Websites** (`/website-automation/`), **Operations** (`/operations-automation/`). Primary industries: restaurants & takeout, real estate, engineering, shipping & logistics, contractors & construction (homepage selector + `/restaurants/`, `/real-estate/`, `/engineering/`, `/logistics/`, `/construction/`). Six legacy industry pages stay live for their URLs.
- Every consultation CTA links to `/consultation/` (optionally `?service=marketing|website|operations|not-sure` and `&industry=<slug>`; old `social-media` and `workflow` values still work). The old modal dialog is retired.
- Visual system (Nov 30, 2026 redesign): deep ink `#111214` feature sections, warm ivory `#f4efe6` sections, one electric-orange accent `#ff5b1f` (use `#b53a0b` for orange text on ivory). Bricolage Grotesque display, Instrument Serif italic accents, DM Sans body — all self-hosted in `public/fonts/`. Tokens live in `src/styles/global.css`.
- Photography is real (Unsplash License), graded consistently and stored in `src/assets/photos/`; always render through `src/components/Photo.astro` (responsive AVIF/WebP). Don't hotlink images.
- Interface fragments over photos are **concept examples** and must stay labelled as such with sample data only.
- The old "Watch an inquiry handle itself" live demo was removed at the owners' request. `/#demo` anchors to the Examples section. No opening animation that delays the site.
- Motion is progressive: `[data-reveal]` content is visible without JS and with `prefers-reduced-motion`.
- Never invent testimonials, client logos, results, reviews, statistics, guarantees, offices or contact details. Use obvious placeholders like `[CLIENT QUOTE]`.
- Every page has a unique static title, meta description, canonical URL, OG tags and JSON-LD, available without JavaScript.
- Keep consultation records private. Never commit `.env` files, Blob credentials or real inquiry data. Demos use sample data and must not send anything.

## Work in this repository

- Astro (static output) + React + Tailwind CSS v4. Pages in `src/pages/`, shared pieces in `src/components/`, copy/data in `src/data/`.
- Most UI is Astro components with small inline scripts. Only `ConsultationForm` (`client:load`) and `WebsiteShowcase` (`client:visible`) hydrate React. Prefer zero-JS components.
- Several components are adapted from 21st.dev (credited at the top of each file). Restyle anything new from 21st to the tokens in `src/styles/global.css`; avoid a patchwork of demo styles.
- The consultation backend is unchanged: `api/consultations.js` + `lib/consultation-handler.js` (Vercel Function + private Vercel Blob). Don't replace it with an alert, fake success, mailto or disconnected form. The form must keep sending the same JSON keys. New leads are emailed to sales@automationworks.ca through Resend (`lib/lead-email.js`); an email failure must never fail the request.
- Before shipping: `npm run build` (includes page/metadata checks) and `npm run lint` (type check + pricing check). Check mobile (390px) for horizontal overflow and console errors.
- The GitHub repo is connected to the Vercel project `kosta-x-george/automationworks`: every pushed branch gets a preview, and anything merged to `main` deploys to production. Keep existing environment variables/storage connections.
