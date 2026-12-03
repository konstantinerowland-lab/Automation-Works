# Editorial 3D: reference breakdown and production contract

Status: original sample and opt-in renderer, not a production rollout. Reference: https://www.instagram.com/reel/DgfG_V9uJkH/ (HyperSkalers). Source art, footage, audio, logos, client claims and script are not included in this repository.

## What was inspected

The full public video was decoded at two-second intervals (66 frames across approximately 131 seconds). Its public audio was transcribed to understand the editorial structure. This was a frame-by-frame sampling and transcript review, not a claim of full-speed audiovisual playback. The reference is substantially longer than the requested one-minute format.

| Approximate source time | Visual construction | Reusable principle |
| --- | --- | --- |
| 0–8 s | Mechanical product detail, backyard scale change, dense unit field, geographic silhouette | Begin with a tangible object; reveal scale rather than starting with a logo |
| 10–18 s | Fence hero, separated components, material alternatives | Reuse one identifiable object in several compositions |
| 20–36 s | Overhead plots, dog/pool/old-gate triggers, product replacement | Show specific reasons a customer needs the service |
| 38–60 s | Many units, geographic points, installer truck, house, sign, workshop | Alternate macro objects, people’s surroundings and market scale |
| 62–92 s | Tool detail, product repetition, phone in hand, form and calendar, changing yard | Turn an abstract marketing process into physical actions |
| 94–118 s | Brand landscape, workspace, phones, result counters, commercial document | Keep mechanisms large and readable; omit unsupported results and agency pricing |
| 120–131 s | Phone interaction, sharing invitation, product image returns | Clear next action and a visual callback |

The important ingredients are true perspective, dimensional materials, restrained olive/grey colours, directional shadows, a dark peripheral treatment, small phrase captions and coherent hero objects. It is not simply a continuous street. Much of its apparent continuity comes from editorial cuts and changes of scale between recurring objects.

## Original implementation

`sequences/editorialDemand.tsx` supplies eleven selectable shot types; `editorial/models.tsx` supplies original procedural geometry. The director assembles a variable six-to-fourteen-beat plan rather than filling a mandatory eleven-role narrative. The sample happens to demonstrate every shot type once.

- Product detail, neighbourhood, homeowner triggers, district, yard sign.
- Handoff, phone, flow, appointment document, product payoff, CTA.
- One material palette and fence/house/phone family across all compositions.
- Per-frame camera movement from Remotion time; no wall-clock animation or external image/video generation.
- Instanced fence slats and batched static house, fence-frame, tree and lawn geometry reduce draw calls in district views.
- Screens are populated from the plan on their first frame. A flow’s final step comes from `screen.next`, not a fixed sample appointment.
- Existing stage captions, music rotation, voice timing, sound effects, review gates, spend reservations and render queue remain in use.

This is a procedural 3D interpretation. It does not reproduce the reference’s custom sculpted hand, simulation, detailed workshop, depth-of-field treatment or every bespoke transition. The sample uses deliberate cuts and short exposure dips, not a physically continuous camera route between every location. These are remaining art-direction improvements, not features to claim as complete.

## Scope and honest story content

The first kit depicts fencing and backyards. Do not use it for a plumbing, restaurant or freight story merely because the script mentions a phone. The director must return `none` for a story the assets cannot accurately depict, keeping the scene renderer fallback. Additional industry kits should implement the same contract with relevant models and triggers.

The sample explains an illustrative enquiry-to-estimate process. It begins “Picture a fence crew”, makes no claim that Cedarline is an actual agency client, and reports no invented growth, revenue, testimonial or agency service price. It ends “Comment FREE for a free business automation audit.” Existing Instagram DM handling is separate; rendering a CTA does not prove the account/webhook is configured to deliver it.

## Running the sample

From `video/`, run `npm ci`, `npm run typecheck`, then `npm run sample:editorial`. `node render-editorial.mjs --preview` produces a 540×960 review MP4; without `--preview` it produces 1080×1920. `--stills-only` writes one JPEG per beat and a storyboard JSON without encoding an MP4. Outputs are in ignored `video/out/editorial/`. The preview also reduces the 3D framebuffer to match the review resolution; full-resolution output uses the full framebuffer. CI uploads look-development stills before encoding the MP4.

The checked-in WAV narration is a local macOS Daniel preview voice, generated without a paid API call. It is not the selected production Hale voice. Production still uses the existing voice configuration and ledger. The sample uses an existing repository music bed; reference music was not reused.

`.github/workflows/editorial-sample.yml` renders the preview on feature-branch video changes without production secrets or database access. Linux uses `swangle` (SwiftShader through ANGLE) for WebGL2, following [Remotion's GPU-free rendering guidance](https://www.remotion.dev/docs/troubleshooting/webgl2-context). Do not activate this profile in the live dashboard until the resulting motion, legibility and render time have been reviewed.

## Five videos per day

The default daily target is now five, with two spare ideas. Existing saved dashboard counts and environment overrides retain their values. Under Story explainers, Story direction offers Scene drawings or Editorial 3D. Saving Editorial enables direction without the legacy `story_stage` flag; `MARKETING_STORY_STAGE=off` remains an explicit emergency override. Existing completed videos keep their saved plans when re-rendered; a mix change applies to newly directed stories.

Keep both approval gates. Approve one sample first; do not manufacture fourteen videos to evaluate an unapproved design. A five-per-day target is throughput, not evidence of originality or likely views. The director sees the last five editorial plans from a two-week window, and exact repeated shot orders are rejected with one budgeted retry. This does not establish conceptual uniqueness: the existing story editor and idea-history loop remain responsible for topic, hook and narrative variety.

The monthly cap remains USD 200. Writing, direction retries, voice and checks continue through the existing budget ledger. Reusing geometry creates no per-shot image/video API bill. GitHub runner availability, storage, bandwidth and renderer licensing still need to fit the operator’s actual account terms; this change does not promise unlimited rendering or a guaranteed monthly total.

## Review criteria before enabling

Watch the entire rendered sample at phone size, with sound. Check the first frame, every screen and the final CTA; inspect transitions and caption sync in motion. Confirm the fence/dog/pool action can be understood without narration and the paperwork can be read without pausing. Verify an actual production-format job with measured narration, then compare runtime with the queue’s 40-minute stale threshold.

For distribution experiments, keep a record of the actual first-frame treatment, hook, duration and audience. Compare retention, completion, shares/saves and qualified enquiries after comparable exposure. A small number of trials can identify failures; it cannot establish a view guarantee. No number of uploads guarantees 5,000 views or virality.
