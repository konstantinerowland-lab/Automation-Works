import { Composition, Still } from 'remotion';
import { ServiceDemo, type DemoProps, FPS } from './ServiceDemo';
import { ServiceDemoV2, type DemoV2Props } from './ServiceDemoV2';
import { CartoonEpisode, type CartoonProps } from './CartoonEpisode';
import { StoryExplainer, type StoryProps, END_FRAMES, storyFrames } from './StoryExplainer';
import { SetSheet } from './sets/SetSheet';
import { StageStory } from './stage/Stage';
import { planFrames, type VisualPlan } from './stage/plan';
import { PLUMBER_PLAN } from './stage/samples/plumber';
import { LookGraphic, LookGraphic3D, LookObject, LookWorld, LookWorld3D } from './stage/lookdev';
import { NO_SHOW_PLAN } from './stage/samples/noShow';
import { EDITORIAL_DEMAND_PLAN } from './stage/samples/editorialDemand';
import { PLUMBER_FULL_PLAN, PLUMBER_SHORT_LINK_PLAN, PLUMBER_SHORT_PLAN, PLUMBER_VARIANTS } from './stage/samples/plumberFull';

// The first story (curiosity first, the company only at the end). Without narration files the
// scenes are timed by their words, which is enough to check the look and the timing.
const L = (text: string, amount = 0, flag: '' | 'bad' | 'good' | 'highlight' = '') => ({ text, amount, flag });
export const SAMPLE_STORY: StoryProps = {
  title: 'The $672 Friday night', industry: 'Restaurants and takeout', business: 'Marigold Kitchen',
  pictures: {},
  trades: ['Thai place', 'Pizzeria', 'Café', 'Diner', 'Food truck', 'Bakery'], music: { url: 'static:story/music-dark.mp3' },
  scenes: [
    { kind: 'number', voiceover: 'This takeout spot lost [$672] in one Friday night.', label: 'gone in one Friday night', lines: [], count: 0, amount: 672, frames: 0 },
    { kind: 'street', voiceover: "It's [seven] o'clock. You're hungry, so you [call.]", label: 'Marigold Kitchen', lines: [L('Thai takeout · Fri 7:00 PM')], count: 0, amount: 0, frames: 0 },
    { kind: 'call', voiceover: 'It rings. And [rings.] [Nobody] picks up.', label: 'Marigold Kitchen', lines: [L('No answer', 0, 'bad')], count: 0, amount: 48, frames: 0 },
    { kind: 'place', voiceover: "[Inside,] the phone hasn't [stopped] ringing.", label: 'Right now', lines: [L('Phone: 4 callers waiting', 0, 'bad'), L('Cook: plating 6 orders'), L('Front counter: bagging pickups')], count: 0, amount: 0, frames: 0 },
    { kind: 'pile', voiceover: 'Every cook is [buried] in tickets.', label: 'Orders waiting', lines: ['#1041 · 2× Pad thai', '#1042 · Green curry', '#1043 · Pad see ew', '#1044 · 3× Pad thai', '#1045 · Massaman', '#1046 · Tom yum', '#1047 · Basil chicken'].map((t) => L(t)), count: 0, amount: 0, frames: 0 },
    { kind: 'checkout', voiceover: 'So you order on a delivery [app] instead.', label: 'Checkout · delivery app', lines: [L('2× Pad thai', 32), L('Spring rolls', 9), L('Thai iced tea', 7)], count: 0, amount: 0, frames: 0 },
    { kind: 'receipt', voiceover: 'Same [food,] but the app keeps a [cut] of every order.', label: 'Delivery app payout', lines: [L('Customer paid for food', 48), L('Kept by the app', -14.4, 'highlight')], count: 0, amount: 0, frames: 0 },
    { kind: 'tally', voiceover: '[14] missed calls on one Friday is [$672] gone.', label: 'Friday night · 5 PM to 10 PM', lines: [L('Missed calls'), L('Average order'), L('Walked out the door')], count: 14, amount: 48, frames: 0 },
    { kind: 'fix', voiceover: 'At [AutomationWorks,] we set up an assistant that picks up when you [can’t,]', label: 'Missed-call assistant', lines: [L('Answers every call'), L('Takes the order'), L('Sends it to the kitchen')], count: 0, amount: 0, frames: 0 },
    { kind: 'printout', voiceover: 'and sends the order straight to the [kitchen.]', label: '#1048', lines: [L('2× Pad thai'), L('Pickup 7:55 PM'), L('VIA ASSISTANT')], count: 0, amount: 0, frames: 0 },
    { kind: 'share', voiceover: 'Know someone who runs a [restaurant?] [Send] this to them.', label: 'Dana', lines: [], count: 0, amount: 0, frames: 0 },
  ],
};

const SAMPLE: DemoProps = {
  title: 'Missed-call text-back for contractors',
  service: 'Operations automation',
  industry: 'Construction and contracting',
  scenes: [
    { voiceover: 'You’re up a ladder and the phone rings. You miss it.', onScreen: 'Missed a call?', visualType: 'missed_call', items: ['New customer'], frames: 0 },
    { voiceover: 'A friendly text goes out right away, with a link to book a time.', onScreen: 'They get a text back', visualType: 'text_message', items: ['Hi, do you do deck repairs?', 'Sorry we missed you! Book a time here:', 'Thanks, booked for Thursday'], frames: 0 },
    { voiceover: 'The booking lands in your calendar with their details.', onScreen: 'Booked for you', visualType: 'calendar', items: ['Deck repair quote', 'Thu 2:30 pm'], frames: 0 },
    { voiceover: 'Want this for your business? Book a free audit at the link in our bio.', onScreen: 'Free audit', visualType: 'cta', items: [], frames: 0 },
  ],
};

// Without clips (no network) the shots show a plain background: enough to check timing and overlays.
const SAMPLE_CARTOON: CartoonProps = {
  title: SAMPLE.title, service: SAMPLE.service, industry: SAMPLE.industry, music: null,
  scenes: [
    { voiceover: '', onScreen: 'Third call this *hour*', visualType: 'missed_call', items: ['New customer'], frames: 120 },
    { voiceover: '', onScreen: '*Splash*', visualType: 'none', items: [], frames: 120 },
    { voiceover: 'Now every missed call gets a text back, with a link to book.', onScreen: '', visualType: 'text_message', items: ['Sorry we missed you! Book a time here:', 'Thursday afternoon works', 'Booked: Thu 2:30 pm'], frames: 132 },
  ],
  cta: { text: 'Want this for your business? Book a free audit at the link in our bio.', frames: 150 },
};

const SAMPLE_V2: DemoV2Props = { ...SAMPLE, format: 'pov', music: null, scenes: SAMPLE.scenes.map((s) => ({ ...s, background: null, character: null })) };

export const Root = () => (
  <>
  <Composition
    id="EditorialDemand"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={EDITORIAL_DEMAND_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Composition
    id="StageStory"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={PLUMBER_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Composition
    id="StageStoryShort"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={PLUMBER_SHORT_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Composition
    id="StageStoryShortLink"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={PLUMBER_SHORT_LINK_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Composition
    id="StageNoShow"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={NO_SHOW_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Composition
    id="StageStoryFull"
    component={StageStory}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={PLUMBER_FULL_PLAN}
    calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
  />
  <Still id="LookObject" component={LookObject} width={1080} height={1920} />
  <Still id="LookWorld" component={LookWorld} width={1080} height={1920} />
  <Still id="LookGraphic" component={LookGraphic} width={1080} height={1920} />

  <Still id="LookGraphic3D" component={LookGraphic3D} width={1080} height={1920} />

  <Still id="LookWorld3D" component={LookWorld3D} width={1080} height={1920} />
  {PLUMBER_VARIANTS.map((v, i) => (
    <Composition
      key={i}
      id={`StageStoryV${i + 1}`}
      component={StageStory}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={v}
      calculateMetadata={({ props }: { props: VisualPlan }) => ({ durationInFrames: planFrames(props) })}
    />
  ))}
  <Composition
    id="SetSheet"
    component={SetSheet}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={600}
    defaultProps={{ ids: ['backyard_dig'], tod: 'day' as const, shot: 0, industry: 'Construction and contracting', business: 'Stonecrest Landscaping', ring: false }}
  />
  <Composition
    id="StoryExplainer"
    component={StoryExplainer}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={SAMPLE_STORY}
    calculateMetadata={({ props }) => {
      const scenes = props.scenes.map((s) => ({ ...s, frames: s.frames || storyFrames(s) }));
      return { durationInFrames: scenes.reduce((n, s) => n + s.frames, 0) + END_FRAMES, props: { ...props, scenes } };
    }}
  />
  <Composition
    id="CartoonEpisode"
    component={CartoonEpisode}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={SAMPLE_CARTOON}
    calculateMetadata={({ props }) => ({ durationInFrames: props.scenes.reduce((n, s) => n + s.frames, 0) + props.cta.frames })}
  />
  <Composition
    id="ServiceDemoV2"
    component={ServiceDemoV2}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={SAMPLE_V2}
    calculateMetadata={({ props }) => {
      const scenes = props.scenes.map((s) => ({ ...s, frames: s.frames || estimateFrames(s.voiceover) }));
      return { durationInFrames: scenes.reduce((n, s) => n + s.frames, 0), props: { ...props, scenes } };
    }}
  />
  <Composition
    id="ServiceDemo"
    component={ServiceDemo}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={300}
    defaultProps={SAMPLE}
    calculateMetadata={({ props }) => {
      const scenes = props.scenes.map((s) => ({ ...s, frames: s.frames || estimateFrames(s.voiceover) }));
      return { durationInFrames: scenes.reduce((n, s) => n + s.frames, 0), props: { ...props, scenes } };
    }}
  />
  </>
);

/** Without a voiceover file, time each scene by its words (about 2.6 words a second). */
export function estimateFrames(text: string) {
  const words = text.trim().split(/\s+/).length;
  return Math.max(75, Math.round((words / 2.6) * FPS) + 18);
}
