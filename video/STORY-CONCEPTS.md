# Story concepts and how we decide what to invest in

Working baseline: `StageStoryShort` (quiet-yes, about 41 s, Blender vans, "Comment FREE" ending), with
`StageStoryShortLink` for platforms that can't DM a commenter. The baseline before the edit is
tagged `baseline/quiet-yes-blender-vans`.

All five concepts below follow the same shape: open on the moment of loss, explain it with one
recurring object, show the competitor or cost, then the automated fix changes the same moment,
then the offer. Names, businesses and amounts are fictional. Story prices are allowed;
AutomationWorks' own prices are never shown.

| # | Story | Business problem | Industry | Hook (first line) | Recurring object | Reuses |
|---|-------|------------------|----------|-------------------|------------------|--------|
| 1 | The quiet yes *(baseline)* | No follow-up after a quote | Trades | "The customer said yes. The plumber never knew." | The yes on two phones | Everything |
| 2 | The 9:47 PM call | Missed calls after hours | Restaurants & takeout | "They called to order. Nobody picked up." | A ringing phone on a counter | Town, phone, calendar inserts; needs a restaurant set |
| 3 | The showing nobody booked | Slow reply to listing enquiries | Real estate | "She asked to see the house. The agent replied the next day." | The enquiry message, and a SOLD sign | Phone, calendar; needs a house-for-sale set |
| 4 | Where's my truck? | "Where is it" calls tie up dispatch | Shipping & logistics | "The customer called four times. The answer was on a screen nobody shared." | A tracking map pin | Phone inserts; needs a road, truck and depot |
| 5 | The review that never came | Happy customers never asked for a review | Contractors & construction | "Ten happy customers. Zero reviews." | Five empty stars that fill | Town, phone; needs a review card insert |

Each concept's offer stays the same ("Comment FREE" / link in profile → `/free-audit/`), so the ending
is a constant across tests and only the story changes.

## What we measure (real numbers only)

Per video and platform, from the dashboard (`mk_videos.data.metrics`, `mk_leads`, `mk_dm_replies`):

1. **Hold**: share of viewers still watching at 3 s (does the opening work?).
2. **Retention**: average percentage watched, and completion rate (does the middle hold?).
3. **Shares and sends** (does someone pass it to an owner they know?).
4. **Offer response**: "FREE" comments (Instagram), DMs sent, and link clicks where available.
5. **Audit requests**: free-audit forms submitted from that video's tracked link (`v=<code>`).
6. **Bookings**: audits or consultations that turn into a booked call.

A missing platform number is "unknown", not zero. Nothing is reported that wasn't measured.

## How we decide

- **One change at a time.** A test compares two versions that differ in one thing (the hook, a beat, or a visual upgrade); everything else is identical, as the opening variants already are.
- **Wait for enough viewers.** Judge a version after it has 1,000 views or 7 days, whichever comes first, on each platform.
- **Order of evidence.** Audit requests and bookings outrank shares; shares outrank retention; retention outranks hold. A version that holds better but brings fewer audit requests doesn't win.
- **Keep a story** when it beats the running median of our own videos on retention and at least matches it on audit requests. **Retire** it after two versions that land below the median on both.
- **Invest in a visual upgrade** (more Blender objects, a new set) only when a version with the upgrade beats the same story without it on retention in at least 2 of 3 paired posts. Until then, upgrades stay one-asset experiments like the van.
- **Spend:** each new story costs about $0.20 in narration (8 to 9 short lines); Blender assets are rendered once locally for $0. Everything stays inside the $200/month total operating cap, tracked per video on the dashboard.

## Next steps

1. Produce concept 2 or 5 next (they reuse the most), as a short sequence like `quiet-yes-short`.
2. Post the Instagram and link-in-profile cuts of the baseline, and record their numbers.
3. Switch on the Instagram replies once the owner's Meta app token is in place (see the Instagram notes in the PR).
