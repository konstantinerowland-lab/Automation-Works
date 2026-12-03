// Look development: three stills that test the target picture quality before a full render.
//   LookObject   an object close-up: the unread yes on Sam's phone, lying on the van's dashboard
//   LookWorld    a dimensional environment: the same street at night, lit and with depth of field
//   LookGraphic  a graphic storytelling frame: three accepted quotes stacked, the total, where it went
// Built from the existing assets plus fx.tsx (light, lens, grain, objects with real thickness).
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { aim, screen } from './camera';
import { ACCENT, look } from './look';
import { StageDefs } from './parts';
import { StageCaptions } from './overlay';
import { FOCUS_Y } from './camera';
import { OURS, SINK, Town } from './sequences/town';
import { Van } from './assets';
import { RenderedVan } from './vanSprite';
import { Bokeh, Grain, Haze, Slab, Spotlight, TiltShift, Vignette } from './fx';
import type { CapWord } from './plan';

const font = 'DM Sans';
const display = 'Bricolage Grotesque';

/** A caption line as it looks mid-sentence: every word said, [bracketed] words boxed. */
function Caption({ text }: { text: string }) {
  let key = false;
  const words: CapWord[] = text.split(/\s+/).map((raw) => {
    if (raw.startsWith('[')) key = true;
    const w = { text: raw.replace(/[[\]]/g, ''), key, at: 0, phrase: 1 };
    if (/\][^\w]*$/.test(raw)) key = false;
    return w;
  });
  return <StageCaptions words={words} frame={60} end={999} />;
}

// ------------------------------------------------------------------ 1. object close-up

function LockScreen() {
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(165deg,#1d232b 0%,#0c0f13 70%)', fontFamily: font }}>
      <div style={{ position: 'absolute', left: '50%', top: 22, width: 118, height: 34, borderRadius: 20, background: '#000', transform: 'translateX(-50%)' }} />
      <div style={{ position: 'absolute', top: 110, width: '100%', textAlign: 'center', color: '#dfe4ea', fontFamily: display, fontSize: 118, fontWeight: 600, letterSpacing: -4 }}>2:14</div>
      <div style={{ position: 'absolute', top: 245, width: '100%', textAlign: 'center', color: '#8a929c', fontSize: 28, fontWeight: 600 }}>Wednesday</div>
      <div style={{ position: 'absolute', left: 22, right: 22, top: 330, background: 'rgba(242,238,230,0.95)', borderRadius: 30, padding: '22px 26px', boxShadow: '0 14px 30px rgba(0,0,0,0.45)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 22, fontWeight: 700, color: '#5d6168' }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: ACCENT }} /> MESSAGES · 11:02 AM
        </div>
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 800, color: '#141517' }}>Jordan</div>
        <div style={{ fontSize: 30, color: '#2a2c30', marginTop: 2 }}>Yes, let's go ahead!</div>
      </div>
      <div style={{ position: 'absolute', top: 520, width: '100%', textAlign: 'center', color: '#9aa1aa', fontSize: 24, fontWeight: 700 }}>1 unread</div>
      <div style={{ position: 'absolute', left: '50%', bottom: 18, width: 150, height: 6, borderRadius: 3, background: '#dfe4ea', opacity: 0.7, transform: 'translateX(-50%)' }} />
      {/* glass: a soft diagonal reflection of the windshield */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(118deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.10) 42%, rgba(255,255,255,0) 52%)' }} />
    </div>
  );
}

function QuotePaper() {
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '40px 44px', fontFamily: font, color: '#1b1c1f', background: 'linear-gradient(160deg,#f3eee4 0%,#e4ddcf 100%)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ fontFamily: display, fontSize: 40, fontWeight: 800 }}>Northside Plumbing</div>
        <div style={{ fontSize: 22, color: '#80848a', fontWeight: 600 }}>Quote #204</div>
      </div>
      <div style={{ fontSize: 20, letterSpacing: 2, color: '#6b6f74', fontWeight: 700, marginTop: 6 }}>QUOTE · WATER HEATER SWAP</div>
      <div style={{ height: 2, background: '#d0c8b9', margin: '22px 0 14px' }} />
      {[['New tank and parts', '$900'], ['Labour and removal', '$500']].map(([a, b]) => (
        <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28, padding: '6px 0' }}><span>{a}</span><span>{b}</span></div>
      ))}
      <div style={{ height: 3, background: '#1b1c1f', margin: '14px 0 10px' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 36, fontWeight: 800 }}><span>Total</span><span>$1,400</span></div>
      {/* a fold line across the sheet */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: '58%', height: 2, background: 'linear-gradient(90deg, rgba(0,0,0,0.05), rgba(0,0,0,0.12), rgba(0,0,0,0.04))' }} />
    </div>
  );
}

export const LookObject: React.FC = () => (
  <AbsoluteFill style={{ background: '#07080a', overflow: 'hidden' }}>
    {/* through the windshield: the street, out of focus */}
    <AbsoluteFill style={{ background: 'linear-gradient(180deg,#131820 0%,#0d1015 30%,#07080a 42%)' }} />
    <Bokeh lights={[{ x: 140, y: 520, r: 70, c: '#ffcf8a', o: 0.55 }, { x: 420, y: 470, r: 44, c: '#ffcf8a', o: 0.4 }, { x: 860, y: 540, r: 90, c: '#ffb766', o: 0.5 }, { x: 980, y: 430, r: 36, c: '#d8e6ff', o: 0.35 }, { x: 640, y: 560, r: 26, c: '#ff5b1f', o: 0.35 }]} />
    {/* the bottom edge of the windshield and the dashboard top, receding into the dark */}
    <div style={{ position: 'absolute', left: -40, right: -40, top: 640, height: 26, background: 'linear-gradient(180deg,#2b3038,#111317)', transform: 'rotate(-2deg)', boxShadow: '0 2px 0 rgba(255,255,255,0.08)' }} />
    <div style={{ position: 'absolute', left: -40, right: -40, top: 660, bottom: -40, transform: 'rotate(-2deg)', background: 'radial-gradient(ellipse 700px 520px at 52% 58%, #2b2e33 0%, #1a1c1f 55%, #0c0d0f 100%)' }} />
    {/* the phone's light on the dashboard */}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 430px 300px at 540px 1120px, rgba(190,210,240,0.22) 0%, rgba(190,210,240,0) 100%)', mixBlendMode: 'screen' }} />
    <AbsoluteFill style={{ perspective: 1700, perspectiveOrigin: '50% 30%' }}>
      <div style={{ position: 'absolute', left: 540, top: 1080, transformStyle: 'preserve-3d', transform: 'rotateX(52deg) rotateZ(-16deg)' }}>
        {/* the quote, under the phone, and its shadow */}
        <div style={{ position: 'absolute', left: -380, top: -330, width: 640, height: 460, transform: 'translateZ(-1px) rotateZ(24deg)', transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 0.45, filter: 'blur(14px)', transform: 'translate(10px, 16px)' }} />
          <Slab w={640} h={460} depth={2} face="#f0ebe1" edge="#cfc6b6"><QuotePaper /></Slab>
        </div>
        {/* contact shadow, then the phone itself */}
        <div style={{ position: 'absolute', left: -230, top: -440, width: 460, height: 880, borderRadius: 70, background: '#000', opacity: 0.75, filter: 'blur(22px)', transform: 'translate(24px, 34px) translateZ(2px)' }} />
        <div style={{ position: 'absolute', left: -230, top: -440, transform: 'translateZ(20px)', transformStyle: 'preserve-3d' }}>
          <Slab w={460} h={880} depth={18} radius={70} face="#0b0d10" edge="#3a3f46" rim="linear-gradient(90deg,#8d939b,#4a5058 40%,#a8aeb6)">
            <div style={{ position: 'absolute', inset: 14, borderRadius: 58, overflow: 'hidden' }}><LockScreen /></div>
          </Slab>
        </div>
      </div>
    </AbsoluteFill>
    {/* the notification's light: a little accent bloom off the glass */}
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 260px 140px at 520px 960px, rgba(255,91,31,0.18) 0%, rgba(255,91,31,0) 100%)', mixBlendMode: 'screen' }} />
    <Vignette strength={0.8} y={1050} />
    <Grain opacity={0.12} seed={4} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 480, background: 'linear-gradient(#07080af0, #07080a00)' }} />
    <Caption text="and his phone's out in the [van.]" />
  </AbsoluteFill>
);

// ------------------------------------------------------------------ 2. dimensional environment

const World: React.FC<{ rendered?: boolean }> = ({ rendered = false }) => {
  const L = look(1);
  const cam = aim(OURS.x + 10, OURS.y - 40, 20, 2.15);
  const vans = [
    { key: 'ours', x: OURS.x, y: OURS.y, body: '#e4e1da', brand: 'NORTHSIDE PLUMBING', sub: 'HEATING · DRAINS · REPAIRS', phone: 1, headlights: 0 },
  ];
  const world = (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <StageDefs />
      <g transform={`translate(540 ${FOCUS_Y}) scale(${cam.zoom}) translate(${-cam.x} ${-cam.y})`}>
        <Town t={40} L={L} vans={rendered ? [] : vans} owner={null} atJob />
        {rendered && <RenderedVan body="#e4e1da" x={OURS.x} y={OURS.y} night={1} phone={1} brand="NORTHSIDE PLUMBING" sub="HEATING · DRAINS · REPAIRS" />}
      </g>
    </svg>
  );
  const van = screen(cam, OURS.x + 40, OURS.y + 14, 20);
  const job = screen(cam, SINK.x + 40, SINK.y + 40, 30);
  return (
    <AbsoluteFill style={{ background: L.bg, overflow: 'hidden' }}>
      <TiltShift focus={(van[1] + job[1]) / 2 + 40} band={520} blur={6}>{world}</TiltShift>
      <AbsoluteFill style={{ filter: 'blur(18px) brightness(1.8) contrast(1.6)', mixBlendMode: 'screen', opacity: 0.35 }}>{world}</AbsoluteFill>
      {/* light: a cool beam on the van (the phone inside), warm spill from the job's window */}
      <Haze x={van[0]} y={van[1] + 60} top={-120} spread={520} strength={0.16} />
      <Spotlight x={van[0]} y={van[1] + 20} rx={330} ry={230} color="#cfdcff" strength={0.2} />
      <Spotlight x={job[0]} y={job[1]} rx={360} ry={260} color="#ffc27a" strength={0.14} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${L.bg} 0%, ${L.bg}00 28%, ${L.bg}00 72%, ${L.bg} 100%)` }} />
      <Vignette strength={0.7} y={van[1]} />
      <Grain opacity={0.1} seed={6} />
      <Caption text="But Sam's [under a sink] across town," />
    </AbsoluteFill>
  );
};
export const LookWorld: React.FC = () => <World />;
export const LookWorld3D: React.FC = () => <World rendered />;

// ------------------------------------------------------------------ 3. graphic storytelling composition

const CARDS = [
  { job: 'Toilet replacement', amount: '$900' },
  { job: 'Drain line repair', amount: '$1,300' },
  { job: 'Water heater swap', amount: '$1,400' },
];

function QuoteCard({ job, amount }: { job: string; amount: string }) {
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '30px 34px', fontFamily: font, background: 'linear-gradient(160deg,#f4efe6 0%,#e2dbcd 100%)', borderTop: `10px solid ${ACCENT}` }}>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#6b6f74', letterSpacing: 2 }}>QUOTE · ACCEPTED</div>
      <div style={{ fontSize: 34, fontWeight: 800, color: '#16171a', marginTop: 6 }}>{job}</div>
      <div style={{ fontFamily: display, fontSize: 72, fontWeight: 800, color: '#16171a', marginTop: 10 }}>{amount}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: ACCENT, fontWeight: 800, fontSize: 26, marginTop: 4 }}>
        <svg width="28" height="28" viewBox="0 0 30 30"><path d="M6 15.5 L12.5 22 L24 8.5" stroke={ACCENT} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>Customer said yes
      </div>
    </div>
  );
}

const Graphic: React.FC<{ rendered?: boolean }> = ({ rendered = false }) => {
  const L = look(1);
  // Dave's van, small, low in the frame: where the money went
  const vanSvg = (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <StageDefs />
      <g transform="translate(640 1470) scale(3.2)">
        {rendered
          ? <RenderedVan body="#5d6670" x={0} y={0} night={1} headlights={1} brand="DAVE'S PLUMBING" sub="LICENSED PLUMBER" />
          : <Van x={0} y={0} L={L} body="#5d6670" brand="DAVE'S PLUMBING" sub="LICENSED PLUMBER" headlights={1} />}
      </g>
    </svg>
  );
  return (
    <AbsoluteFill style={{ background: '#08090b', overflow: 'hidden' }}>
      <Spotlight x={540} y={980} rx={620} ry={560} color="#ffffff" strength={0.12} />
      <Haze x={540} y={1180} top={-200} spread={700} strength={0.06} />
      {/* the floor the cards cast shadows on */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 520px 180px at 540px 1250px, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0) 100%)' }} />
      {/* the total */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 500, textAlign: 'center', fontFamily: font }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: '#a9aeb5', letterSpacing: 4 }}>3 QUIET YESES</div>
        <div style={{ fontFamily: display, fontSize: 210, fontWeight: 800, color: '#f6f2ea', letterSpacing: -8, lineHeight: 1.02, textShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>$3,600</div>
        <div style={{ fontSize: 30, fontWeight: 600, color: '#8e939a' }}>avg $1,200 a job</div>
      </div>
      {/* three accepted quotes, stacked in space under the light */}
      <AbsoluteFill style={{ perspective: 1500, perspectiveOrigin: '50% 40%' }}>
        <div style={{ position: 'absolute', left: 540, top: 1160, transformStyle: 'preserve-3d', transform: 'rotateX(56deg) rotateZ(-22deg)' }}>
          <div style={{ position: 'absolute', left: -230, top: -150, width: 460, height: 300, background: '#000', opacity: 0.7, filter: 'blur(26px)', transform: 'translate(30px, 40px)' }} />
          {CARDS.map((c, i) => (
            <div key={i} style={{ position: 'absolute', left: -230, top: -150, transformStyle: 'preserve-3d', transform: `translateZ(${8 + i * 26}px) rotateZ(${(i - 1) * 7}deg) translate(${(i - 1) * 16}px, ${(1 - i) * 10}px)` }}>
              <Slab w={460} h={300} depth={5} face="#f2ede3" edge="#c8bfae" rim="#fbf8f2"><QuoteCard {...c} /></Slab>
            </div>
          ))}
        </div>
      </AbsoluteFill>
      {/* where it went: a line from the stack to the competitor's van */}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <path d="M 640 1300 C 700 1360, 740 1400, 770 1452" stroke={ACCENT} strokeWidth={4} fill="none" strokeDasharray="2 14" strokeLinecap="round" />
        <circle cx={772} cy={1458} r={7} fill={ACCENT} />
      </svg>
      {vanSvg}
      <div style={{ position: 'absolute', left: 540, top: 1700, transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontFamily: font, fontSize: 28, fontWeight: 800, color: '#d9dde2', letterSpacing: 1.5, background: '#16191d', border: '1.5px solid #343941', borderRadius: 999, padding: '10px 24px' }}>Went to Dave's Plumbing</div>
      <Vignette strength={0.75} y={1000} />
      <Grain opacity={0.1} seed={8} />
      <Caption text="That's [$3,600] that went to whoever checked in." />
    </AbsoluteFill>
  );
};
export const LookGraphic: React.FC = () => <Graphic />;
export const LookGraphic3D: React.FC = () => <Graphic rendered />;
