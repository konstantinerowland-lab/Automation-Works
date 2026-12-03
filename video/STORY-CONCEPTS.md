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
| 2 | Fully booked, six tables empty *(sample built)* | Reservation no-shows, no reminders | Restaurants | "Saturday night. Fully booked, so they turned this couple away." | Reserved cards on empty tables | Built: `StageNoShow` (restaurant set, list and end-card inserts) |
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

## Sample 2: "Fully booked, six tables empty" (`StageNoShow`)

Three candidates were developed; the sample produces only the first.

| Candidate | Who cares / why they'd send it | What's surprising | How it differs from the plumber story |
|---|---|---|---|
| **Fully booked, six tables empty** (chosen) | Every restaurant owner and anyone who's been turned away at a door; you send it to the friend who runs a place | The contradiction is on screen from the first frame: "fully booked" in front of empty tables | The customer forgets, not the business; the loss is visible (empty seats), the fix gives the table back the same night |
| The 9:47 PM enquiry (real estate) | Agents and buyers | A night-time enquiry goes to whoever replies first | Close to the plumber's "slow reply" lesson; less visual |
| Where's my truck? (logistics) | Dispatchers, shippers | Four calls for an answer that was already on a screen | Strong, but the payoff (a quiet phone) is hard to show |

Story: conflict (turned away while six reserved tables sit empty) → escalation (the couple eats next door, the bookings never come; six × $140 = $840) → reveal (nobody cancelled; they booked weeks ago and were never reminded) → resolution (the same Saturday with a morning-of text: four confirm, two tables are freed, the same couple is seated, every table full) → offer.

The recurring object changes form instead of repeating: reserved card → "Reserved" tag → $140 → the $840 total → a reservation list stamped "No-show" → the same list answering "Confirmed / Table freed" → people at those tables.

Post copy (the end card stays short; details go here and in the DM):

- **Caption:** see `cast.caption` in `video/src/stage/samples/no-show.json`.
- **DM:** "Here's your link to book your free business automation audit: <tracked /free-audit/ link>" (sent by `lib/marketing/instagram-dm.js` once Instagram is connected).

Reusable pieces added for the dashboard: `restaurant.tsx` (DiningTable, ReservedCard, Pendant, HostStand, Storefront, BladeSign, a walking Person), `StatusList` (a list whose status column changes on cue), `PinTag` (a label pinned to a world point that can glide and change), `CommentCard` (the short end card), lock-screen time on `PhoneInsert`, and `plan.quiet` (hide captions where an end card already says the words).
