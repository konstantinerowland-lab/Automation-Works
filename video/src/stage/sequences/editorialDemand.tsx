// A shot vocabulary rather than a fixed story: the director chooses a real 3D composition per beat.
// Geometry is reused across neighbourhood, detail, broken-product and payoff views.
import { useLayoutEffect } from 'react';
import { AbsoluteFill } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { Block, Dog, Document, Fence, House, PALETTE, Phone, Tree, Yard, type ScreenContent } from '../editorial/models';
import { Grain, Vignette } from '../fx';
import { CommentCard } from '../inserts';
import { lin, easeInOut } from '../iso';
import { timeBeats, type Beat, type VisualPlan } from '../plan';
import type { Cam, StageSequence } from '../camera';

export const EDITORIAL_SHOTS = ['product', 'neighbourhood', 'triggers', 'district', 'yard-sign', 'handoff', 'phone', 'flow', 'calendar', 'payoff', 'cta'] as const;
export type EditorialShot = typeof EDITORIAL_SHOTS[number];
type V3 = [number, number, number];

const anchors: Record<string, Cam> = {
  macro: { x: -0.12, y: -0.08, zoom: 1.25 },
  object: { x: 0, y: 0, zoom: 1 },
  world: { x: 0.12, y: 0.08, zoom: 0.9 },
  district: { x: -0.08, y: 0.15, zoom: 0.8 },
  mechanism: { x: 0, y: 0, zoom: 0.94 },
  end: { x: 0, y: 0, zoom: 1 },
};
const CUES = [] as const;
const CAST = ['business', 'agency', 'ctaWord', 'ctaLine'] as const;

const views: Record<EditorialShot, { eye: V3; target: V3; fov: number }> = {
  product: { eye: [5, 2.5, 8], target: [0, 1.15, 0], fov: 35 },
  neighbourhood: { eye: [18, 17, 26], target: [0, 1, 2], fov: 40 },
  triggers: { eye: [12, 7, 16], target: [0, 1, 2], fov: 40 },
  district: { eye: [39, 40, 55], target: [0, 0, 0], fov: 45 },
  'yard-sign': { eye: [5, 2.7, 9], target: [0, 1.5, 0], fov: 36 },
  handoff: { eye: [4, 3, 13], target: [0, 1.8, 0], fov: 38 },
  phone: { eye: [2, 2.8, 10], target: [0, 2.1, 0], fov: 36 },
  flow: { eye: [6, 7, 25], target: [0, 2, 0], fov: 42 },
  calendar: { eye: [-1.5, 2.8, 10], target: [0, 2.1, 0], fov: 37 },
  payoff: { eye: [17, 11, 24], target: [0, 1, 2], fov: 40 },
  cta: { eye: [10, 9, 20], target: [0, 1, 2], fov: 40 },
};

function Lens({ shot, progress, from, to }: { shot: EditorialShot; progress: number; from: Cam; to: Cam }) {
  const { camera } = useThree();
  const v = views[shot];
  const k = easeInOut(progress);
  const zoom = from.zoom + (to.zoom - from.zoom) * k;
  const pan = from.x + (to.x - from.x) * k;
  const height = from.y + (to.y - from.y) * k;
  // Deliberate dolly/orbit: every shot's start/end comes from the visual plan, not wall-clock time.
  useLayoutEffect(() => {
    const target = new Vector3(...v.target);
    const offset = new Vector3(...v.eye).sub(target).multiplyScalar(1 / zoom);
    offset.applyAxisAngle(new Vector3(0, 1, 0), pan);
    offset.y += height * 3;
    camera.position.copy(target.clone().add(offset)); camera.lookAt(target);
    if ('fov' in camera) camera.fov = v.fov;
    camera.updateProjectionMatrix();
  }, [camera, v, zoom, pan, height]);
  return null;
}

function Floor() {
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} receiveShadow><planeGeometry args={[220, 220]} /><meshStandardMaterial color="#202923" roughness={0.95} /></mesh>
    <gridHelper args={[180, 90, '#303c33', '#29322c']} position={[0, -0.19, 0]} />
  </>;
}

function District({ progress }: { progress: number }) {
  return <group>
    {Array.from({ length: 9 }, (_, i) => <group key={i} position={[(i % 3 - 1) * 14, 0, (Math.floor(i / 3) - 1) * 20]}>
      <Yard pool={i === 2 || i === 7} outline={progress > i / 12 ? 0.7 : 0} />
    </group>)}
    {[-7, 7].map((x) => <Block key={x} at={[x, -0.15, 0]} size={[2, 0.05, 70]} color="#252d2c" />)}
  </group>;
}

function Path({ progress }: { progress: number }) {
  return <group position={[0, 0.2, 0]}>
    {[-4.2, 0, 4.2].map((x, i) => <group key={x} position={[x, 0, 0]}>
      <mesh receiveShadow><cylinderGeometry args={[1.65, 1.75, 0.08, 48]} /><meshStandardMaterial color="#2e3c34" /></mesh>
      {i < 2 && <Block at={[2.1, 0.04, 0]} size={[1.5, 0.035, 0.06]} color={PALETTE.orange} glow={1.5} />}
    </group>)}
    <mesh position={[-4.2 + progress * 8.4, 0.17, 0]}><sphereGeometry args={[0.12, 16, 16]} /><meshStandardMaterial color={PALETTE.orange} emissive={PALETTE.orange} emissiveIntensity={3} /></mesh>
  </group>;
}

function Scene({ shot, t, p, content }: { shot: EditorialShot; t: number; p: number; content: ScreenContent }) {
  if (shot === 'product') return <group><Fence progress={Math.min(1, 0.65 + p)} /><Tree at={[-4.5, 0, -4]} /><Tree at={[5, 0, -6]} /></group>;
  if (shot === 'neighbourhood' || shot === 'payoff' || shot === 'cta') return <group><Yard pool={shot !== 'neighbourhood'} warm={shot === 'payoff'} outline={shot === 'payoff' ? 0.8 : 0} /><Tree at={[-8, 0, -9]} scale={1.6} /><Tree at={[8, 0, -10]} scale={1.8} /></group>;
  if (shot === 'triggers') {
    // Three visual reasons, each readable on its own, connected by the same yard geometry.
    const phase = Math.min(2, Math.floor(p * 3));
    return <group><Yard pool={phase === 1} gate={phase !== 2} />
      {phase === 0 && <Dog at={[-1 + p * 3, 0, 5.1]} t={t} />}
      {phase === 2 && <group position={[0, 0, 7.2]}><Fence width={7.5} broken /></group>}
    </group>;
  }
  if (shot === 'district') return <District progress={p} />;
  if (shot === 'yard-sign') return <group>
    <House at={[0, 0, -9]} /><Tree at={[-5, 0, -6]} scale={1.4} />
    <Block at={[0, 0.9, 0]} size={[0.12, 1.8, 0.12]} color="#7e8578" metal={0.4} />
    <group position={[0, 2, 0]} scale={0.55}><Document content={content} rotation={[0, -0.12, 0]} /></group>
    <group position={[0, 0, -3]}><Fence width={8} height={1.4} /></group>
  </group>;
  if (shot === 'phone') return <Phone content={content} at={[0, 2.2, 0]} rotation={[0.02, -0.12 + p * 0.16, -0.03]} />;
  if (shot === 'calendar') return <Document content={content} at={[0, 2.2, 0]} kind="calendar" rotation={[0.02, 0.1 - p * 0.15, 0.025]} />;
  if (shot === 'handoff') return <group>
    <Phone content={content} at={[-2 + p * 0.5, 2.2, 0]} rotation={[0.02, 0.18, -0.08]} scale={0.82} />
    <Document content={{ title: content.title, body: content.detail || 'An enquiry waiting for a next step.' }} at={[2.3 - p * 0.4, 2, -1]} rotation={[0.05, -0.25, 0.05]} scale={0.65} />
    <Block at={[0, 0.25, 0]} size={[2.5, 0.05, 0.035]} color={PALETTE.orange} glow={1.4} />
  </group>;
  return <group>
    <Path progress={p} />
    <Phone content={content} at={[-4.2, 2, 0]} rotation={[0, 0.15, 0]} scale={0.62} />
    <Document content={{ title: 'Request details', body: content.detail || content.body }} at={[0, 2.2, 0]} scale={0.68} />
    <Document content={{ title: 'Next step', body: content.next || content.body }} at={[4.2, 2.2, 0]} scale={0.68} kind="calendar" />
  </group>;
}

function EditorialFrame({ t, beat, index, plan, start, frames }: { t: number; beat: Beat; index: number; plan: VisualPlan; start: number; frames: number }) {
  const shot = (beat.shot || 'product') as EditorialShot;
  const p = Math.max(0, Math.min(1, (t - start) / Math.max(1, frames - 1)));
  const content: ScreenContent = beat.screen || { title: plan.cast.business, body: beat.subject, detail: beat.action };
  // An outgoing object scales through the lens on a scale/transform cut; a short dip avoids a
  // crossfade of incompatible spaces. Holds keep the composition steady for document reading.
  const entrance = index === 0 ? 1 : lin(t - start, 0, 7);
  const brightness = 0.48 + 0.52 * entrance;
  return <AbsoluteFill style={{ background: PALETTE.ink }}>
    <ThreeCanvas width={1080} height={1920} shadows camera={{ position: [5, 3, 10], fov: 38, near: 0.1, far: 250 }}
      gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }} dpr={plan.previewPixelRatio === 0.5 ? 0.5 : 1} style={{ filter: `brightness(${brightness})` }}>
      <color attach="background" args={[PALETTE.ink]} /><fog attach="fog" args={[PALETTE.ink, 35, 110]} />
      <ambientLight intensity={0.65} /><hemisphereLight args={['#b9c6bd', '#171d17', 1.5]} />
      <directionalLight position={[9, 16, 10]} intensity={3.4} color="#e9e5d4" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-normalBias={0.04} />
      <directionalLight position={[-12, 8, -10]} intensity={1.6} color="#9bb2b0" />
      <Lens shot={shot} progress={beat.transition.move === 'hold' ? 0.5 : p} from={anchors[beat.camera.from] || anchors.object} to={anchors[beat.camera.to] || anchors.object} />
      <Floor /><Scene shot={shot} t={t - start} p={p} content={content} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: 'linear-gradient(#0c1010 0%,#0c1010cc 18%,transparent 36%,transparent 75%,#0c1010e6 100%)', pointerEvents: 'none' }} />
    <Vignette strength={0.55} />
    <Grain opacity={0.045} />
    {shot === 'cta' ? <CommentCard t={t} at={start} word={plan.cast.ctaWord} line={plan.cast.ctaLine} agency={plan.cast.agency} /> : null}
  </AbsoluteFill>;
}

export const editorialDemand: StageSequence = {
  anchors, cues: CUES, cast: CAST,
  frame: (t, plan) => {
    const spans = timeBeats(plan);
    let i = spans.findIndex((s) => t >= s.start && t < s.start + s.frames);
    if (i < 0) i = spans.length - 1;
    return { world: null, overlay: <EditorialFrame t={t} beat={plan.beats[i]} index={i} plan={plan} {...spans[i]} />, cam: { x: 0, y: 0, zoom: 1 }, night: 0.8 };
  },
  sfx: (plan, cues) => plan.beats.flatMap((b, i) => i === 0 ? [] : [[b.shot === 'phone' || b.shot === 'calendar' ? 'ding' : 'whoosh', cues[`${b.id}.start`], 0.25] as ['ding' | 'whoosh', number, number]]),
};
