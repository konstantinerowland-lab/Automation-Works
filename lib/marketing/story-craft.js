// How a story explainer is written: the craft the owner asked for (Dec 2, 2026). The model is the
// narrated "hidden cost" reel the owner sent (a busy local business that is quietly losing money,
// told beat by beat over screens and a gliding camera) and our own "Friday night" story, which they
// liked. These rules are shared by the Strategist (ideas), the Scriptwriter (the story) and the
// Story editor (who scores every script against the rubric and rewrites it until it is strong).
//
// Nothing here copies the reference reel's words; it describes how that kind of story works.

/** The shape of a story that holds a viewer to the end. */
export const STORY_FORMULA = `How these stories work (the format the owner wants):
1. THE HOOK (scene 1, first 2 seconds): a counterintuitive claim about something that looks normal or even like success, about a specific kind of local business, with a hidden loss in it. It opens a question the viewer needs answered. Strong: "The busiest takeout spot on your street could be losing money every Friday night." Weak: "Customers keep calling to ask where their order is." (a complaint, no mystery) or anything that names the fix.
2. PUT THE VIEWER IN THE MOMENT (scenes 2 to 3): second person, a concrete time and place: "It's seven o'clock. You're hungry, so you call." The viewer is the customer, or standing next to the owner.
3. PULL BACK THE CURTAIN, ONE BEAT AT A TIME: every scene reveals ONE new concrete thing the viewer didn't know, and each one raises the stakes of the one before (it rings out → inside, four callers are waiting → so you order on an app → the app keeps a cut of every order → 14 calls like that on one night is more than $600). Use small, specific, believable numbers from the business's own day.
4. THE INVISIBLE PART: name the loss nobody sees: the caller who never rings back, the customer who quietly books someone else, and the owner never finds out why.
5. THE TRAP (or the twist): the obvious fix makes it worse, or the thing that looks like success is the cause (busier means more missed calls; more ads bring more cheap jobs nobody can answer; hiring another person adds cost but not answers). This is what makes the story feel smart.
6. THE REFRAME: one short, quotable line that flips the hook, the line people repeat: "The busiest kitchen on the street isn't always winning. Sometimes it's just the busiest way to lose money."
7. ONLY THEN AUTOMATIONWORKS: one or two plain sentences about what we set up and what it does in that moment ("At AutomationWorks, we set up an assistant that picks up when you can't and sends the order straight to the kitchen."). No adjectives, no pitch.
8. ONE CLOSE: a share ask that names 2 or 3 specific trades and a moment ("Know someone who runs a restaurant or a food truck? Send this to them before their next Friday rush."). It may add one short line for the owner: "And if that's you, the link in our bio shows what your busiest night is really costing you."

Craft:
- Every line earns the next. End a beat on a small pull forward ("And that's not even the expensive part.", "Here's the part nobody sees.") at most twice per story.
- Spoken, natural sentences, 4 to 14 words, that flow as one continuous read by one narrator. Contractions. No lists, abbreviations or symbols he would trip over (money in digits with a dollar sign, like "$600", is the house format and reads fine).
- Concrete nouns over abstractions: "a $48 pad thai order", not "revenue"; "the fourth caller", not "customers".
- No clichés or sales words: no "in today's fast-paced world", "game-changer", "streamline", "seamless", "unlock", "leverage", "efficiency".
- Numbers belong to the story's fictional business (its order value, its missed calls that night), stay small and believable, and add up. Never invent industry statistics, averages or studies, never a percentage, never "x times more", "doubled", "in half" or "saves N hours". General facts only when they are common knowledge and said without false precision ("delivery apps keep a cut of every order").
- The picture for each scene shows exactly what its line says (if the line is about a call, the scene is a call or a call log).`;

/** What the Story editor scores (each 1 to 10). A script ships only when every score is 8 or more. */
export const STORY_RUBRIC = [
  ['hook', 'Scene 1 is a counterintuitive, specific claim with a hidden loss that makes a non-owner need the answer. Not a complaint, not a question with an obvious answer, never the fix.'],
  ['immersion', 'By scene 3 the viewer is inside a concrete moment (second person, a time, a place).'],
  ['escalation', 'Every scene reveals one new, concrete thing; the stakes rise beat by beat; small specific numbers carry the stakes; nothing repeats or stalls.'],
  ['hidden_loss', 'The loss nobody sees is named (the customer who never comes back, and the owner never knows).'],
  ['twist', 'There is a trap or twist: the obvious fix makes it worse, or the success is the cause. It feels smart, not obvious.'],
  ['reframe', 'A short, quotable line flips the hook before AutomationWorks appears.'],
  ['ending', 'AutomationWorks appears only near the end, in one or two plain sentences; one close that names specific trades; nothing salesy.'],
  ['visuals', 'Each scene\'s kind and screen text show exactly what its line says; the kinds vary; each scene\'s set shows what its line is about (a backyard dig for a backyard line, a ticket rail for a kitchen line), 2 or 3 moments, and the sets change as the story moves (it feels like a world, not a slideshow); the screen text is believable and specific.'],
  ['voice', 'It reads aloud as one smooth take: short spoken sentences, contractions, no clichés, no awkward phrasing, no symbols (money written "$600" is the house format, not a symbol problem).'],
];

export const STORY_PASS_SCORE = 8;

/** The rubric as prompt text. */
export const rubricText = () => STORY_RUBRIC.map(([k, v]) => `- ${k}: ${v}`).join('\n');

/** How long a story runs: long enough for the curtain to come back, short enough to watch to the end. */
// About a minute on screen (Dec 3, 2026: the owner asked for 1 minute; cards and the end card add ~6 s).
export const STORY_LENGTH = { minScenes: 9, maxScenes: 13, minSeconds: 42, maxSeconds: 55 };
