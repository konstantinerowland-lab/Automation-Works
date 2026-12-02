import { Composition } from 'remotion';
import { ServiceDemo, type DemoProps, FPS } from './ServiceDemo';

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

export const Root = () => (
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
);

/** Without a voiceover file, time each scene by its words (about 2.6 words a second). */
export function estimateFrames(text: string) {
  const words = text.trim().split(/\s+/).length;
  return Math.max(75, Math.round((words / 2.6) * FPS) + 18);
}
