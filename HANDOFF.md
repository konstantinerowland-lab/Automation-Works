# AutomationWorks — project handoff

## December 15, 2026: Instagram "Comment AUDIT" replies

`lib/marketing/instagram-dm.js` answers keyword comments (AUDIT and FREE by default, `IG_DM_WORDS`) on every post
and reel the account made in the last 30 days, however it was posted: one private reply with the free-audit link
(the dashboard's own videos keep their tracked `?v=` link; anything posted by hand gets the plain link with
`utm_campaign=aw-shorts`), then a short public "@name sent" under the comment (`IG_PUBLIC_REPLY=0` turns that off).
Left alone: our own comments, comments we already replied to by hand, comments older than 7 days (Instagram's limit)
and remarks longer than 80 characters. One private reply per comment, ever (`mk_dm_replies`). If Instagram refuses
one comment it is not tried again; if the token, the permissions or Instagram itself is the problem, the run stops
and the next one tries again. The dashboard's log says what was sent.

- **Off until** `IG_USER_ID` and `IG_ACCESS_TOKEN` are set in Vercel (see `.env.example`). The token is a 60-day
  one; the agents' round refreshes it weekly and keeps the fresh one in the `ig_token` setting.
- **The database stays asleep** (Neon's free plan: 100 compute-hours a month, counted while it is awake, and it
  sleeps after about 5 idle minutes). A check reads Instagram only; the database is woken only for a comment that
  looks unanswered. Answered comments carry our public "sent" reply, so later checks see they are done without it.
  The 50-second gap, our username and the token are kept in the server's memory, failures pause checks for 10
  minutes and are logged once an hour, and the open route's answer is cached by Vercel's CDN for 50 seconds.
- **When it runs:** on every agents round (GitHub's schedule, often an hour or more apart) and on
  `GET /api/marketing/replies/`, which needs no key and does at most one run every 50 seconds, so anything can
  ping it once a minute (for example a cron line on a server: `* * * * * curl -fsS -m 60 https://www.automationworks.ca/api/marketing/replies/ >/dev/null`).
  With `Authorization: Bearer CRON_SECRET` it runs at once and returns the counts.
- **Tests:** `node scripts/test-marketing-dm.mjs` (a fake Instagram; nothing is sent).
- **Not checked against the live API yet:** whether Standard Access is enough to message commenters who have no
  role on the Meta app (Meta's pages don't say outright). The first live run will show it in the dashboard's log.

## November 30, 2026 update: consultation model, departments, Astro

This supersedes anything below that conflicts with it.

- **Public pricing removed.** No prices, tiers, monthly/setup fees, annual-total toggle or "Pricing" nav anywhere. Every project is quoted individually after a free consultation, with a written proposal and no obligation. `npm run lint` fails if pricing reappears. `/pricing` and `/packages` redirect to `/consultation/`.
- **Parent company + departments.** Homepage positions AutomationWorks as the parent company with three departments: Social Media Automation (`/social-media-automation/`), Website Automation & Revamps (`/website-automation/`), Business Workflow Automation & Client Portals (homepage + industry pages).
- **New pages:** `/social-media-automation/`, `/website-automation/`, `/consultation/`. The eight industry pages keep their unique titles, descriptions, headlines and cards; their "Where to start" text no longer names packages.
- **Consultation:** the modal dialog is retired. All CTAs link to `/consultation/`, a full-page React form that posts the same JSON keys to the unchanged `/api/consultations` handler. `?service=social-media|website|workflow|not-sure` pre-selects the service; `&industry=<slug>` pre-selects the industry. Service values stored in `package`/`service`: "Social Media Automation", "Website Automation & Revamps", "Workflow Automation & Portals", "Not sure yet". Budget options are the visitor's own range, in Canadian dollars.
- **Stack:** Astro 7 static output (`dist/`) + React 19 + Tailwind CSS 4. `vercel.json` uses `framework: null`, `npm ci`, `npm run build`, output `dist`, so the root `api/` function keeps working. Fonts are self-hosted in `public/fonts/`.
- **21st.dev components adapted:** header (Classic Header with Sheet Menu), department/feature cards (Feature Grid Spotlight Cards), process steps (Vertical How It Works Timeline), closing CTA (Gradient CTA Banner), department heroes (Hero with text and two buttons), consultation form layout (Centered Contact Form), before/after slider (Compare Slider), FAQ (Base UI accordion anatomy on native `<details>`), footer (Footer with Navigation Grid).
- **Placeholders to replace:** before/after mock-ups and `[CLIENT / INDUSTRY]`, `[CLIENT QUOTE]` cards on `/website-automation/`; `[CLIENT QUOTE]` block on `/social-media-automation/`. Only publish real, approved work.
- **Still not configured:** calendar booking, CRM sync, admin dashboard. (Lead emails: see "Lead emails" above.)

---

## Lead generation additions (November 30, 2026)

- **`/free-audit/`**: low-commitment offer (website, social media and inquiry-process audit). Uses the same `/api/consultations/` backend with `package` = "Free website & automation audit"; audit answers are folded into `challenge`, so it's saved and emailed like any lead. An orange "Not ready for a call?" band links to it from the homepage, pillar pages and industry pages, plus the footer.
- **`/thank-you/`** (noindex): both forms redirect here after a successful submit, so each lead is a countable page view in analytics (and usable as an ads conversion later).
- **Vercel Web Analytics**: script loads only on `*.automationworks.ca` (not previews/local). It must be enabled once in Vercel → Project → Analytics.
- **Google Business Profile kit**: `marketing/google-business-profile.md` (copy, services, posts, review request) plus `marketing/gbp-logo.png` and `marketing/gbp-cover.png`.

## Lead emails (November 30, 2026)

Each consultation request is saved to private Blob storage first, then emailed to `sales@automationworks.ca` via Resend (`lib/lead-email.js`, called from `api/consultations.js`). Reply-To is the lead's email. If the email fails or times out (8 s), the visitor still sees success and the lead is still saved; the error is logged in Vercel runtime logs. Env vars: `RESEND_API_KEY` (required), optional `LEAD_NOTIFY_TO`, `LEAD_NOTIFY_FROM`. The sending domain `automationworks.ca` must be verified in Resend (DKIM/SPF records on Vercel DNS; Google Workspace MX/SPF on the root are untouched). `npm test` covers the email step.

## Marketing dashboard (December 1, 2026)

A private dashboard at `/dashboard/` (noindex, blocked in robots.txt, not in the sitemap) where agents plan, script and check short service videos for Instagram, TikTok and YouTube, and the owner approves them twice: the idea (review 1) and the finished video (review 2). Decisions the owner made: about 10 videos a day; exactly two human reviews; every video gets its own tracked free-audit link; a strict spending cap ($200 USD a month at launch, a daily share of it, warning at 80%), with every charge shown on the dashboard.

- **Code:** `lib/marketing/` (agents, pipeline, spending cap, sign-in, Postgres store), one Vercel Function `api/marketing.js` (vercel.json rewrites `/api/marketing/<action>/` to it), UI in `src/components/dashboard/` (Professional view and animated Live floor) mounted by `src/pages/dashboard/index.astro`.
- **Spending cap:** every paid step reserves its worst-case cost first under a database lock and is refused if it would cross the daily or monthly cap, then settles to the real cost (`lib/marketing/budget.js`, table `mk_ledger`). Claude costs come from each response's token usage at the published rates in `lib/marketing/config.js`.
- **Agents running now:** Strategist (Claude Sonnet 5.5, ideas each morning), Scriptwriter (Sonnet 5.5), Compliance (fixed rules for prices, results, testimonials and guarantees, then Claude Haiku 5.5). Sonnet calls use server-side refusal fallback. **Producer:** records each scene's voiceover with Kokoro on fal (`lib/marketing/voice.js`, charged per character), then queues the video; the GitHub Action renders it with the Remotion template in `video/` (one animated design per scene type, brand fonts and colours), uploads the MP4 to the public Blob store `VIDEOS_READ_WRITE_TOKEN`, and the video goes through the shot check and lands in Review 2 (`lib/marketing/render-queue.js`). Rendering is free (public repo). Preview a render locally: `cd video && npm install && npm run sample`. **Not built yet:** Publisher (Composio). It waits with "waiting for setup" and spends nothing until its key exists.
- **Lessons loop (December 2, 2026):** models don't learn from use, so the agents get a memory and checks instead (`lib/marketing/lessons.js`, tables `mk_lessons`, `mk_qc_shots`). (1) A **playbook** of short lessons goes into every agent's instructions, seeded once with the lessons from the hand-made Episode 1 videos and editable on the dashboard ("Lessons and shot checks"; at most 30). (2) When the owner rejects or sends back a video **with a note**, the Analyst drafts one general lesson from it; it joins the playbook only after the owner approves it (notes with nothing general are listed so the owner can write one). (3) A **shot check** after rendering: the render script uploads 3 half-size stills per shot, Claude (Haiku 5.5 vision, `MARKETING_MODEL_QC`) checks for garbled text, wrong action, character drift and continuity, and a failed shot is rewritten and re-made once (back through Compliance and Production, only changed voice lines re-recorded) if the whole redo fits in what's left of the day's cap; otherwise it's flagged in Review 2. Failures are counted by kind per week. Shot-check spend shows as its own line ("Claude API (vision)"). (4) The **Analyst** writes `analyst_learnings` once a day from real posts only (at least 5 posts that are 2+ days old; audit requests per tracked link plus any platform numbers the Publisher stores in `data.metrics`), and drops any line that quotes a number not in the data. The Strategist reads it each morning.
- **Two video styles (December 2, 2026):** each video is a **Cartoon episode** (like Episode 1: AI-drawn and AI-animated, about $4.15 at 480p or $8 at 720p) or an **Illustrated explainer** (like Sample B: Remotion template v2 with a drawn character, cents). The owner picks how many of each day's ideas are cartoons and the sharpness under "Video mix and budget" (setting `video_plan`, default 0 cartoons, so nothing changes until chosen), and can switch any single video until production starts (`POST /api/marketing/style/`; past the script it is rewritten). Costs and fal models live in `lib/marketing/styles.js` (fal's published prices, Dec 2 2026). Cartoon production (`produceCartoon` in the pipeline): a character sheet and one 9:16 storyboard frame per shot with Nano Banana 2 edit, copying the owner's **look picture** (`cartoon_style_ref`, required); each frame animated for 4 s by Seedance 2.0 (no audio); narration with MiniMax Speech 2.8 HD ("Voice 4", Wise_Woman); music from Lyria 2 unless a **house track** is set (`cartoon_music_url`). It starts only if the whole episode fits in what's left of today's and this month's cap (else "waiting for budget"); a part that fails 3 times sets the video aside. Rendered by `video/src/CartoonEpisode.tsx` (hard cuts, screen text drawn in code, word subtitles, music ducked under the voice, logo end card). Explainers render with `ServiceDemoV2`; each industry's character is drawn once with Recraft (vector, $0.08) and kept in the `cast` setting. New spending lines: images, clips (Seedance), music.
- **Story explainers are the main format (December 2, 2026):** like the "Friday night" mock: an everyday problem told as a short story about one fictional local business (dark grid world, one gliding camera, phones/receipts/tickets drawn in code, word-by-word captions with orange key words), and AutomationWorks only in the last third, then a "send this to…" ask and the logo end card. `video_plan.mainStyle` is `story` by default (`explainer` keeps the old template); cartoons stay a per-day mix-in. Code: scene kinds, story arcs, hook styles, the figures check and the brand-placement check in `lib/marketing/story.js`; the Scriptwriter's story prompt in `lib/marketing/agents.js`; production in `produceStory`/`storyPictures` (pipeline); template `video/src/StoryExplainer.tsx`. Cost about $0.14 a story (writing, narration per scene, checks). Each industry's street and inside pictures are drawn once (Nano Banana 2, $0.08 each; restaurants ship built in under `video/public/story/`) and kept in the `story_pictures` setting; each is animated once into a "living picture" (Seedance, about $0.56) only when $3 of today's budget would remain (`MARKETING_STORY_CLIP_RESERVE_USD`). Stories may show simple made-up figures that the code checks add up; never AutomationWorks prices or results. The owner wants **no "Illustrative" or "fictional" labels in the videos** (removed Dec 2, 2026); don't add them back. Music choice follows `lib/marketing/music.js` (`STORY_MUSIC_RULE`, `judgeTrack`, `STORY_MUSIC_PROMPT`): dark detuned saw texture, a repeating motif, a strong opening, room for the narrator, no vocals or drops, and a licence covering business accounts, monetized posts and ads on Instagram, TikTok, YouTube, Facebook and LinkedIn (anything else is reference only). Narrator: ElevenLabs Eleven v4 "Hale" on fal (`elevenlabs/tts/eleven-v4`, voice dXtC3XhB9GtPusIpNtQx, stability 0.5, similarity 0.75, $0.08 per 1,000 characters), the voice of the first mock the owner picked (v3 sounded different to them). The whole story is read in **one continuous take** (`video.data.take`), cut into the scenes' lines by its word timings (`takeWords`/`splitTake` in the pipeline; each scene keeps `audioFrom` and `voiceSeconds`, and the template plays only that stretch). fal answers with character timings in chunks that can split a word, which `takeWords` joins back up (checked against a live call on Dec 2, 2026). If the words don't match the script, or a line is rewritten after the quality check, lines are recorded one by one (length from timestamps, else measured from the MP3 at render). `MARKETING_STORY_VOICE_ENGINE=minimax` switches back to MiniMax Voice 4; `MARKETING_STORY_VOICE` overrides the voice ID. Sound effects are scaled by `SFX_LEVEL` (0.3) in the template: the owner wants them quiet. Music: stories rotate through five dark saw-wave synth beds made from that rule with Lyria 3.5 (`STORY_MUSIC_TRACKS` in `music.js`, files in `video/public/story/music-*.mp3`: ticking clock, ache, night drive, hypnotic, the first dark bed; Dec 2, 2026, after the owner noticed every video had the same soundtrack). Each story is given the bed used longest ago when it's queued for rendering (`pickStoryTrack`, recent picks in the `story_music_recent` setting), keeps it in `video.data.music` for re-renders, and gets a fresh one when sent back to ideas or switched style. At volume 0.3, ducked to half under the narrator; the owner found the playful cartoon house track too "free music". `MARKETING_STORY_MUSIC_URL` (https) replaces it; the cartoon house track no longer applies to stories. The "Video sample" GitHub workflow renders the sample story and a still of each scene on pull requests that change `video/`; locally: `node render.mjs --sample` in `video/`. "Approve all N ideas" sits under Needs you. `POST /api/marketing/hold/` `{ videoIds, hold }` holds approved videos (stage script or compliance, status `held`, shown as "On hold") before anything is spent on making them, so the owner can watch one finish first; `hold: false` lets them go ahead (Dec 2, 2026). A finished video in final review can be **rendered again with the latest template** ("Render again with the latest template (free)" in its details, or `POST /api/marketing/decide/` `{ videoId, decision: 'rerender' }`): same script, pictures, narration and music, a new file (`CODE-n.mp4`), then the shot check; no Claude call or spend, and a note on it is not turned into a lesson. The shot check's answer room grows with the shot count (`qcMaxTokens` in `config.js`): a flat 2,500 tokens cut off on an 18-shot story. `POST /api/marketing/back-to-ideas/` `{ videoIds }` sends finished videos (final review, scheduled, set aside) back to the Strategist's ideas in the main style, clearing the made video from the dashboard (storage files stay). `POST /api/marketing/rewrite-ideas/` `{ videoIds }` has the Strategist rewrite waiting ideas as story ideas on the same topics (issue-first title and hook, a story arc and hook style each, spread across the batch; `restoryIdeas` in agents, `rewriteIdeasAsStories` in the pipeline). Ideas without a story arc otherwise fall back to the money-leak arc, so they'd all come out alike. Cartoon ideas are left alone.
- **How stories are written (Dec 2, 2026):** the owner wants every story to hold a viewer like the narrated "hidden cost" reel they sent (a busy local business quietly losing money, revealed beat by beat) and our "Friday night" story. `lib/marketing/story-craft.js` holds the formula (counterintuitive hook → viewer in the moment → escalating reveals with the business's own small numbers → the loss nobody sees → the trap/twist → a quotable reframe → AutomationWorks in one or two plain sentences → one share close), the editor's rubric (9 scores, each must be 8+) and the length (12–18 scenes, 50–80 s). Ideas carry a spine (`thesis`, `beats`, `twist`, `payoff`); the **story editor** (`editIdeas`, Opus) scores the Strategist's story ideas and rewrites any under 8 before you see them, and `editStory` (Opus) scores every story script and rewrites it, up to two rounds; its scores are kept in `video.data.editor` and logged. Strategist, story writer and editor default to `claude-opus-5-5` (`MARKETING_MODEL_STRATEGIST`, `MARKETING_MODEL_STORYWRITER`, `MARKETING_MODEL_EDITOR`); a story now costs about $0.40. No invented industry statistics: numbers belong to the story's fictional business. `POST /api/marketing/new-ideas/` plans a fresh set now; `POST /api/marketing/settings/` `{ dailyCapTodayUsd }` sets a limit for today only (`daily_cap_override`).
- **Story pictures and long steps (Dec 2, 2026):** to look like the reel (a real world behind every beat, not a slideshow), each scene has a `backdrop` sentence and there is a full-screen `moment` scene kind. Each story draws up to 5 pictures of its own (`storyBackdrops`, FLUX.2 [dev] on fal, about $0.03 each, one look set by `backdropPrompt`), reused by every scene in the same place; phones, receipts and numbers float in front of them (`Backdrop` in `video/src/StoryExplainer.tsx`). A story costs about $0.60. Opus calls take a minute or two, so `api/marketing.js` may run 300 s, a round starts new steps only in its first 90 s, and a story is written in steps (the draft, then each story-editor round on its own; the draft waits in `video.data.draft`). Ideas are planned in two steps too: the Strategist drafts them (`idea_drafts` setting, up to 18,000 tokens: 10,000 was cut off with 12 full story spines), then the story editor reads them in the next round (16,000 tokens) and only then do they reach your review; the story draft gets 15,000 tokens (medium effort) and each story-editor round 17,000 (high), and a story step starts only in the first 30 s of a round, so it ends inside 300 s (a story now costs about $0.75); `new-ideas` drafts them and starts the agents' run for the editor's pass. A story-editor rewrite that breaks a rule checked in code (`storyCodeProblems` in agents.js: the figures add up, AutomationWorks only at the end) is set aside and the earlier version kept (`kept: 'earlier'` in `video.data.editor`), because a rules-check send-back redoes the whole story, about $0.50 (one story looped twice on Dec 2, 2026). The figures check (`storyFigures`) counts a number written in any card's text ("Update emails so far today: 9", "$720"; clock times are skipped) and the number of entries on a calendar, not just tallies, receipts, call logs and piles: it had sent back two good stories for big numbers that were on screen.
- **The illustrated world (Dec 3, 2026; replaces the story pictures above):** the owner wanted the stories to look like the HyperSkalers HVAC reel they sent (a flat, side-on illustrated street; buildings that open up like a dollhouse with tiny staff inside; vans driving; the app floating over it), with **more cuts and more going on**. A 10-second proof was approved, then built into the template: `video/src/World.tsx` draws one long street in code (the business with its sign, opening up to show staff; an annex per industry: workshop bays, loading docks, a parking lot or a shopfront; houses with chimney smoke; the customer's home, which also opens up; a job site with an excavator, trench, tarp and crane, or a parking lot; traffic that keeps moving across cuts, cyclists, walkers with a dog, birds, clouds, power lines, street lights, a traffic light and a dark foreground strip), plus a desk close-up insert. Each industry gets a kit (`kitFor`). `planStory` picks each scene's place from its kind and its `backdrop` sentence (business, home, site or street), its time of day from the card or backdrop (day, dusk or night: palettes, lit windows, lamps, headlights, the moon), and its framings: a scene cuts to a new framing about every 3 seconds (up to three), a new place gets 8 frames of world before the card comes in, and card scenes frame the world lower so it shows under the card. Pins, flying emails, a ringing phone and orange lines into the business mark the story's beats. Nothing in it is paid for: **stories no longer draw any pictures** (no industry pictures, living pictures or story backdrops), so a story costs only its writing and narration (about $0.60). The render job sends each scene's `backdrop` sentence instead of a picture URL. "Render again with the latest template (free)" puts any finished story into the new look without rewriting it.
- **Story sets (Dec 3, 2026):** the owner said the pictures didn't match the lines ("your backyard is dug up for a retaining wall" showed a road) and asked for about 50 more (then 75–100). There are 99 drawn sets. Each scene now plays in front of a **set**: a full-frame drawn scene of one situation (a backyard dug up with a half-built block wall, a leaking water heater, a kitchen ticket rail, a dispatcher's desk, a truck cab at night, a salon chair, an empty apartment…), in the street's look, with 2 or 3 framings it cuts between. The catalog (ids, what each shows, match words) is `lib/marketing/story-sets.js`; the drawings are `video/src/sets/` (`home`, `trades`, `food`, `freight`, `office` groups, shared pieces in `parts.tsx`, rendering in `SetView.tsx`); `npm test` checks the two lists match. The scriptwriter picks a `set` for every scene from the catalog, plus up to two more in `also` that show the same line from another side (both are in the scene schema and the scene guide); `world_*` ids still show the street. The picture cuts about every 2 seconds, in turn between the scene's sets, and the set gets most of a second on its own before the scene's card comes in (cards are drawn a little smaller in front of a set). Scripts written before this get sets from their backdrop, voiceover and label (`pickSets`, backdrop weighted highest, the industry's own scenes preferred, not opening on the previous scene's picture), so "Render again with the latest template (free)" moves an older story onto sets too. The shot check is told which picture is behind each shot. To look at sets locally: the `SetSheet` composition (one id = a full frame, several = a 3 × 3 contact sheet).
- **Pace, transitions and one minute (Dec 3, 2026):** the owner said "The Quotes That Quietly Went Cold" was really close but needed more cuts, more context for the setting, more transitions, shorter (1 minute), and cuts that show something actually different (not another framing of the same drawing). They rejected AI-generated footage (Seedance clips and 3D stills) for this format. Now: (1) stories are 9–13 scenes and 42–55 s of speech (`STORY_LENGTH`), about a minute on screen; (2) `pickSets` fills every scene up to four *different* drawings of the same beat (`KIND_COMPANIONS` by scene kind, plus the trade at work for "busy" lines, `GROUP_AT_WORK`), and never uses another trade's workplace (a plumber's kitchen table is not a restaurant kitchen); a `moment` only gets drawings its own words match; (3) the template cuts on every caption phrase (about every 1–1.5 s, `cutOnPhrases`), and every cut has an animated transition from a rotating set (`Cut` in `StoryExplainer.tsx`: iris circle with an orange ring, push-through, orange-band wipe, tilt, pull-out from a detail, whip), with both drawings on screen during the move; (4) a pin tag names where and when each time the story moves somewhere new (`placeTags`, from the scene's backdrop sentence and a time in its label), with the business name on the first scene; (5) captions are white, bold and larger. The shot check is told that drawing changes and mid-transition frames inside a shot are intended.
- **Stage template, prototype (Dec 3, 2026):** the owner sent a second reference reel (dark editorial motion graphics: dimensional objects that persist and accumulate in one dark space, motivated camera moves, one accent, captions at the top with a selection box on key words) and asked for a reusable 2.5D system directed by a structured visual plan instead of keyword-picked sets. Built alongside the story template, which still renders every production video (nothing in the pipeline uses the stage yet). `video/src/stage/`: `iso.ts` (one fixed isometric projection and light, so every asset shares perspective, proportions and shadows; keyframe tracks, arcs, paths), `look.ts` (muted palette blended from day to night; the accent only for the story's focal object), `parts.tsx` + `assets.tsx` (shaded boxes, roofs, soft shadows, light pools; houses, cut-away rooms, a kitchen table with a couple, a quote sheet printed with the story's own figures, a plumber at a sink, service vans with their lettering, trees, street lights), `camera.ts` (named framings, eased moves with zoom interpolated on a log scale, the sequence contract), `overlay.tsx` (messages, a booking tile, a day/time tag, the paper plane and its fold, the new captions), `behaviours.tsx` (the "courier": the story's recurring object folding, flying a path, resting, hopping to someone else; vehicles driving in and out; pop-in life), `plan.ts` (the visual plan: per beat narration and timing, subject, action, assets, composition, camera from/to, objects carried over, transition move and why the moment is interesting; cues tie behaviour to spoken words), `sequences/quoteGoesCold.tsx` (enquiry → quote → yes → silence → another provider checks in: the town, the framings and the choreography, reusable for any trade that quotes) and `Stage.tsx` (composition `StageStory`). First plan: `samples/plumber.json`, three beats of "The Quotes That Quietly Went Cold" on the real narration take (13.5 s): the couple's yes lands on Sam's quote as a tick, the sheet folds into a paper plane, flies across town while night turns to day, settles unseen on his van's windshield, and is collected by the plumber who checked in. Pipeline side: `lib/marketing/visual-plan.js` (sequence catalog, the JSON schema for the creative-direction step, `checkVisualPlan`: framings exist, every cue is a spoken word, cast complete, three treatments, tags are a day or time and never a production note); `npm test` keeps the catalog and the drawn sequence in step. Everything is drawn in code: no licences, no new services, rendering costs nothing (about 13 s for the prototype on a laptop). **Not built yet:** the creative-direction agent that writes plans, more sequences (missed call → enquiries pile up → auto-reply → booking; scattered appointments → clash → organised calendar), and switching production stories to the stage.
- **Stage template, whole story + creative director (Dec 3, 2026):** second step of the stage work. `sequences/quietYes.tsx` plays a whole one-minute story in 11 role beats (hook, problem, quote, yes, unseen, rival, misread, tally, reframe, fix, share): the owner alone by his van while yeses fly past him; the customer's leaking water heater; the quote lands on the table; the yes folds into a paper plane and misses him; the competitor checks in and gets it; that night he stamps it "too expensive"; three more yeses fly to other vans while a total counts up; wide on the quiet town; then the automatic check-in goes out and the same plane lands on his van as a booking (the opening, resolved). `sequences/town.tsx` holds the shared town layout so sequences reuse one geography; new assets: water heater and puddle, the owner standing with his phone; new overlays: a counting total and a stamped record card (grey, never the accent). Beats without measured phrase timings get them spread automatically from punctuation (`phrasesOf` in `plan.ts`). Sample: `samples/plumber-full.json` (composition `StageStoryFull`, 55 s, on the real take). Pipeline: `creativeDirector` in `agents.js` (Sonnet 5.5, `MODELS.director`) writes three treatments, picks one and fills a sequence (one script scene per beat, narration word for word); `checkVisualPlan` now also checks role order, story order, scene lines, and that the quote items and the tally add up to the figures spoken; one retry with the problems, then the scene template. It runs after narration in `produceStory`, only when the setting `story_stage` is true or `MARKETING_STORY_STAGE=on` (off by default); the plan is stored as `data.visualPlan`, timed from the scenes' audio (`timePlan`), and dropped when the script is rewritten. `render-queue.js` sends directed stories to `StageStory`; `render.mjs` takes QC stills from the beat that plays each scene. Cost: about 2 to 6 cents per story for direction (up to two Sonnet calls); rendering is still free on GitHub Actions.
- **Stage template, close-ups, openings and a rebuilt revenue beat (Dec 3, 2026):** the owner reviewed the first full render and found it too wide: too many similar neighbourhood views, and the important actions stayed small. The town stays as the foundation (same layout, palette, assets and animations), but objects that carry the story are now lifted out and shown large over the dimmed town: `video/src/stage/inserts.tsx` adds `PhoneInsert` (a message thread, or a locked screen where a notification lands unread), `QuoteDoc` (the quote as paper with its own figures, a wrong-reason stamp and a later correction), `CalendarInsert` (a booking sliding into a day; grey for a competitor, accent for ours), `QuoteStack` (accepted quotes appearing one per spoken cue, combining into the total, then travelling to a point on screen), `Chip` (short story labels) and `EndCard`. `quietYes.tsx` is redirected around them: close on the dripping valve, then the water and the customer throwing their hands up; the call as a thread and the quote readable before it settles on the table; the yes landing on Sam's locked phone in an empty van; Dave's check-in, the reply and his calendar; that night the quote stamped "too expensive" while a label shows Sam's phone still holds the unread yes (the plant that pays off); the revenue beat (about 34 to 41 s) as three accepted quotes, $1,400 + $1,300 + $900, combining into $3,600 labelled "avg $1,200 a job" (so the $1,400 quote and the $1,200 figure agree) and moving to Dave's van on "went"; the same quote corrected to "No follow-up"; the payoff repeats the miss with the same objects: automatic check-in, the customer's reply, the plane landing on Sam's van, his Friday booking, the van leaving, an end card. Beats can `hold` (0 to 1.5 s) for reading. Captions are brighter with a soft shadow; the van has mirrors, handles, a bumper and wheel contact shadows; the heater has a relief valve, discharge pipe and gas control. **Opening variants:** the hook beat plays one of four openings (`plan.opening`: owner-alone, unseen-yes, misread, outpaced). Five hooks were written; the strongest three were recorded line by line in Hale's voice (about 5 Creative Claw credits) and are compositions `StageStoryV1` to `V3` (`withOpening` in `samples/plumberFull.ts`), identical after the hook so they can be compared on retention. **Directing rules** for future stories are in `DIRECTING_RULES` (`lib/marketing/visual-plan.js`) and go into the creative director's prompt along with the openings; the director now also writes five scored hooks and the tally's cards, and `checkVisualPlan` checks the cards add up to count × average, openings exist and holds are in range. **Reviewed:** stills at every beat and frames either side of each cut from the rendered MP4s, plus a check that each hook's audio is present; not reviewed: listening at full speed or watching real-time playback. **Next, when data exists:** compare the variants on 3-second hold, completion, shares per view and relevant enquiries (the dashboard's tracked audit links), keep the opening that wins, and feed what worked into the director's rules. Switching production stories to the stage is still off (`story_stage`).
- **Schedule:** `.github/workflows/marketing-tick.yml` keeps the agents working while videos are in progress: it calls `/api/marketing/tick/` (with `x-marketing-worker: 1`), renders anything queued, and repeats about every 40 s until no video can be moved along (`inProgress` 0), for up to 35 minutes, or stops after 3 rounds that only hit errors (`problems`). Repo secret `MARKETING_CRON_SECRET` = Vercel `CRON_SECRET`. GitHub's 10-minute schedule runs late or not at all (only twice on Dec 2, 2026), so any other round (the dashboard runs one after each approval) starts this run when videos are in progress (`startRender`, needs `GITHUB_DISPATCH_TOKEN`; the worker marks `render_dispatched_at` each round so no second run is started).
- **Sign-in:** emailed link through Resend, only for `DASHBOARD_EMAILS` (default sales@automationworks.ca), then a 30-day signed cookie.
- **Tracked links:** `/free-audit/?v=<code>` → `AuditForm` sends `source_video` → saved with the lead, shown in the lead email and counted per video (`mk_leads`).
- **Setup:** env vars in `.env.example`; tables are created automatically the first time the app connects (or run `npm run marketing:migrate`). Local preview with sample data and no spending: `npm run build && npm run dashboard:preview`. `npm test` covers the cap, pipeline, sign-in, routes, attribution and the lessons loop.

## November 30, 2026 (later): visual redesign

Supersedes the visual notes below. The owners found the first Astro version bland, so the site was redesigned:

- **Positioning:** "Marketing. Websites. Operations." Hero headline "More business. Less busywork." Pillar pages: `/social-media-automation/` (Marketing, all social platforms), `/website-automation/` (Websites), `/operations-automation/` (Operations, new).
- **Primary industries:** restaurants & takeout, real estate, engineering, shipping & logistics, contractors & construction. New pages `/restaurants/`, `/engineering/`, `/logistics/`. Legacy pages (home services, auto detailing, salons, fitness, accounting, property management) remain, linked from the footer.
- **Homepage:** photo-collage hero with concept interface cards and an industry marquee → pillars bento → interactive industry selector (stacked on mobile/no-JS) → "What this could look like for your business" examples (replaces the removed live demo; `/#demo` lands here) → Discover/Design/Build/Improve process → commitments → FAQ → full-bleed closing CTA.
- **Design system:** ink / ivory / electric orange; Bricolage Grotesque + Instrument Serif + DM Sans (self-hosted). See `src/styles/global.css`.
- **Photography:** 13 Unsplash License photos, graded in-house, in `src/assets/photos/`, served via `Photo.astro` as responsive AVIF/WebP. AI image generation through Vercel AI Gateway was not used (it requires a card on file). Replace with your own photography whenever you have it.
- **Consultation form:** service options are now "Social media & marketing automation", "Website redesign & lead capture", "Operations & workflow automation", "Not sure yet". `?service=marketing|website|operations|not-sure` (old `social-media` and `workflow` still work). `?industry=<slug>` pre-selects the industry. Backend unchanged.


Updated November 25, 2026. This file records the website's current production implementation and the decisions behind it.

## Business and user goals

Two founders are starting AutomationWorks. They want to sell practical, repeatable packages to small niche industries: websites, forms, workflow automation and branded client portals, with a strong emphasis on recurring revenue. The main company branches into industry-specific webpages. The site should make it easy to understand the offer, see useful examples and request a free consultation.

The founders want approachable pricing, clearly scoped work, professional design and strong monthly revenue. They disliked generic AI-looking websites, walls of text, excessive numbers, glossy contractor/house imagery, toy calculators and dashboard clutter.

## Current production and infrastructure

- Canonical site: https://www.automationworks.ca/
- Apex domain redirects to www. Domain was purchased through Vercel.
- Also served at https://automationworks.vercel.app/.
- Vercel team/project: `kosta-x-george/automationworks`.
- Last verified production deployment: `9EW9hj3L35dMb3hr4yc6ytnm2k2t`.
- Release was uploaded through Vercel Drop, then passed Vercel identity verification.
- Repo creation alone does not establish Git-triggered Vercel deployments. Connect this repo to the existing project if desired.
- There is an older Sites/Cloudflare/D1 implementation elsewhere in the original workspace. It is **not** this production site. Do not accidentally republish that older source.

## Design evolution and accepted direction

Early versions were light, text-heavy small-studio websites. We added managed monthly plans, eight industry pages, working calculators, website/automation/portal previews and a real consultation backend. The user subsequently rejected the visual direction and calculator examples as too generic and AI-looking.

We researched Jobber, ServiceTitan and WebFX as adjacent established businesses, borrowing service clarity and the principle of showing work rather than copying branding or claiming equivalent scale. Many static visual concepts were explored and rejected. The user eventually supplied https://multivariate.tech/products and specified that they liked **only the top portion**.

The accepted direction combines that spacious text/product-preview composition with a calmer specialist technology studio: charcoal text, off-white background, restrained steel-blue buttons, comfortable spacing, plain language and a genuine editable product demonstration. The selected light mock was refined to remove every video affordance. `design-reference.png` captures this revised target; `live-homepage.png` captures the shipped result. The actual existing AW mark was retained rather than replacing it with generated lettering.

Current homepage headline: “Your website and tools. Working together.”

Supporting copy: “We build websites, automate routine tasks and give your clients a simpler way to work with you.”

Primary action: free consultation. Secondary action: explore services.

## Entry reveal and interactive demo

Implementation: `public/app.js` and `public/redesign.css`, with markup in each HTML page.

- A brief AW brand reveal appears on first entry in a browser session, tracked with `sessionStorage` key `aw-intro-seen`.
- Header, headline and preview fade/rise into place with short staggered animations.
- The hero's real HTML interface automatically demonstrates an inquiry arriving, request organization and a follow-up appearing.
- A Feather mouse-pointer asset moves smoothly between controls. It hides after the sequence; no video playback UI exists.
- The demo repeats after a pause. `IntersectionObserver` and page visibility stop motion when the preview is offscreen or the tab is hidden.
- Pause/resume is available so motion is not forced.
- “Try it yourself” cancels automatic motion, exposes editable details and allows a local sample submission.
- The edited project type/details flow into the follow-up and project summary. “Reset animation” restores auto mode.
- Requests / Projects / Files tabs work. Files offers a downloadable sample text brief.
- Demos do not call the production consultation endpoint or contact any real person.
- `prefers-reduced-motion` removes the intro and transitions and avoids automatic demo startup; an explicit start control remains.

The mock is a design target, not a video or a finished screenshot used as the actual UI. Everything interactive in the shipped preview is code.

## Industries and examples

Dedicated static landing pages:

- `/construction/`
- `/real-estate/`
- `/home-services/`
- `/auto-detailing/`
- `/salons/`
- `/fitness/`
- `/accounting/`
- `/property-management/`

The hero automatically selects the relevant scenario on industry pages. The homepage defaults to a website inquiry; its “Start with your industry” section switches scenarios in the same preview.

| Industry | Current scenario |
| --- | --- |
| Construction | Change request → scope review → client approval handoff |
| Real estate | Buyer inquiry → agent assignment → discovery follow-up |
| Property management | Maintenance intake → team review → vendor follow-up |
| Home services | Service intake → organize details → scheduling review |
| Auto detailing | Vehicle intake → scope review → quote follow-up |
| Salons | Service inquiry → review → consultation follow-up |
| Fitness | Trial request → trainer assignment → introduction task |
| Accounting | Client intake → organize needs → discovery checklist |

These use a shared three-stage demonstration framework. They are illustrative handoffs, not fully implemented external CRM, legal approval, booking, pricing or vendor-dispatch systems. Construction's last state is “ready for approval”; the demo does not bind an actual client or price. A production customer's tools, permissions and approval steps would be scoped separately.

The previous fence, cleaning, detailing, salon, fitness and bookkeeping calculators were removed from the public interactive sections during the redesign. Some industry prose still describes estimate-related services that the business can scope; don't confuse that with a currently working pricing engine.

## Pricing (retired November 30, 2026)

Fixed public packages were removed. Projects are quoted individually after the free consultation. Do not reintroduce public prices without the founders' explicit decision.

## Free consultation and backend

Multiple CTAs open a shared dialog for a free 20-minute consultation. It collects name, work email, business, industry, package interest, budget, availability, challenge and affirmative contact consent. Submission is a request, not a calendar reservation.

`public/consultation.js` posts JSON to `/api/consultations`; Vercel's trailing-slash redirect preserves POST to `/api/consultations/`.

`api/consultations.js` adapts `lib/consultation-handler.js` to `@vercel/blob`:

- Node 24; `@vercel/blob` 2.9.0; function max duration 15 seconds.
- Requires `BLOB_READ_WRITE_TOKEN` supplied by Vercel storage/environment configuration. The token is not in the repository.
- Existing **private** Blob store is named `automationworks-consultations`, region Montreal/YUL1. Keep it private and connected to the existing project.
- Validates method, origin, JSON content type, body length (15 KB), field types/limits, required fields, email and consent. Honeypot `website_url` must remain empty.
- Caps recent submissions per normalized email hash/day by listing a limited private prefix.
- Saves to `consultations/YYYY-MM-DD/<hashed-email-prefix>/<uuid>.json`.
- Returns HTTP 201 with an `AW-…` reference only after an awaited private write.
- No public list/read endpoint for consultation records.
- A clearly marked deployment test record from the earlier backend deployment exists. Do not treat it as a customer, copy private records into source, or delete production data casually.

The latest redesign release verified invalid-request handling without creating a new valid inquiry. Earlier backend deployment had passed a successful production storage test. Python static preview cannot test this API. Do not claim the latest redesign re-tested a new successful storage write.

**Not configured:** email alerts to founders, calendar booking, billing, subscription checkout, CRM sync or an inquiry admin dashboard. The confirmation text says the team will follow up by email, but storing a request does not automatically notify them; this is an operational gap worth addressing next.

## SEO work already shipped

Originally all nine pages were identical HTML and JS changed the title after load. Now each industry page has its own static title, meta description, H1, introduction and useful industry content, available before JavaScript executes.

- Canonical domain is `https://www.automationworks.ca/` with trailing-slash page URLs.
- Vercel `cleanUrls` and `trailingSlash` enabled; non-slash industry URLs redirect permanently.
- `robots.txt` allows public pages, excludes API crawling and points at the sitemap.
- `sitemap.xml` lists all nine canonical pages.
- Open Graph and Twitter metadata use `social-preview.png` (1200 × 630).
- Organization, WebSite and WebPage JSON-LD; industry pages also include Service and BreadcrumbList.
- No fake reviews, star ratings, offices or addresses in structured data.
- Favicon and logo assets are local SVGs.
- Font loading uses head stylesheet links and preconnects rather than a CSS import.
- Skip link, meaningful navigation and basic accessibility improvements.

Search Console verification/sitemap submission was not completed. No ranking or performance score was promised. Static HTTP/crawl checks passed, not a full Lighthouse/Core Web Vitals audit.

## Content truthfulness

The original testimonial layout had clearly labeled future-client placeholders. Those cards and their related FAQ were removed in the redesign. There are no verified customer testimonials ready to publish. Add only real, approved quotes.

No public business email, telephone number or office address has been finalized in this source. Do not invent them. Domain-branded Google Workspace setup was attempted separately but no successful account setup was confirmed; that is not a website dependency and no credential belongs here.

## Files, duplication and maintenance

- `public/style.css` contains legacy base/lower-page CSS and unused older preview rules.
- `public/redesign.css` is loaded after it and provides current overrides. Check specificity before adding more overrides.
- `public/app.js` was rewritten for the new animation/scenarios and no longer runs the old calculators.
- `public/consultation.js` preserves the real form and pricing category behavior.
- Each industry HTML duplicates shared site sections. There is currently no template generator in the production repository. Avoid updating only the homepage and leaving prices or shared copy inconsistent elsewhere.
- `scripts/build.mjs` checks files exist. It does not generate pages or test runtime behavior.
- `vercel.json` also includes nosniff and strict-origin referrer headers.
- `.gitignore` excludes credentials, Vercel local metadata, local dependencies and generated runtime/build files.

## Verification already performed

- Selected mock and desktop implementation reviewed together; text/layout polish adjusted after the first pass.
- Desktop reference viewport: 1488 × 1056. Mobile checked at 390 × 844 with no horizontal overflow.
- Auto demo observed, takeover/editing/submission/reset tested, project data propagation checked.
- Portal tabs and sample brief control checked, construction and real-estate selectors checked.
- Mobile navigation and consultation open/close checked.
- Portal package tab and first-year totals checked.
- No browser console errors observed in checks.
- JavaScript syntax checks passed.
- Nine unique titles/descriptions/H1s, JSON-LD parsing, internal links and canonical sitemap checked.
- After deployment, HTTP responses for all nine pages and new JS/CSS/icon assets matched local source exactly; consultation invalid request returned HTTP 400.
- Vercel dashboard showed the release ready on the custom domain.

## Suggested next work

1. Arrange private, reliable inquiry notifications and a way for founders to review records; test an authorized complete submission without exposing customer data.
2. Connect this GitHub repo to the existing Vercel project and confirm production/preview environment variables.
3. Refine each industry demonstration beyond the shared framework if desired, preserving sample-data boundaries and human approvals.
4. Verify Search Console and submit the sitemap; collect real performance evidence before making performance claims.
5. Consider a small template-generation script to reduce nine-page drift without migrating the whole frontend.

## A useful first prompt for Claude

> Read CLAUDE.md and HANDOFF.md first. This repository is the deployed AutomationWorks website. Preserve the selected design, automatic non-video workflow demos, real private consultation backend, the no-public-pricing consultation model, and static SEO. Inspect the current implementation before changing it. Tell me what you understand and then work on the specific change I request. Do not replace it with a generic template or invent social proof.
