/**
 * The Studio floor drawn in SVG: hallway, rooms, furniture and props. Two layers: the back layer
 * sits under the agents; the front layer (desk fronts and laptops) sits over seated agents so
 * they look like they are working behind their desks.
 */
import type { ReactNode } from 'react';
import { SPOTS, type Layout, type RoomBox, type RoomKey } from './layout';

export type Sky = 'day' | 'dusk' | 'night';
const SKY: Record<Sky, [string, string]> = { day: ['#8fd0ff', '#d9f0ff'], dusk: ['#ff9b6b', '#5b4a8a'], night: ['#0c1430', '#24305e'] };

const WOOD = '#6b5238', WOOD_D = '#4a3a2a', WOOD_DD = '#3a2d21';
const STEEL = '#2b3550', STEEL_L = '#3b4768';

export interface Live { working: Record<string, boolean>; launch: boolean; flash: RoomKey | null; sky: Sky }

/* ---------- small props (design-box units) ---------- */

const Chair = ({ x, y, owner = false }: { x: number; y: number; owner?: boolean }) => (
  <g>
    <rect x={x - 15} y={y - 56} width="30" height={owner ? 36 : 30} rx="7" fill={owner ? '#ff5b1f' : STEEL_L} />
    <rect x={x - 12} y={y - 53} width="24" height={owner ? 30 : 24} rx="5" fill={owner ? '#ff7a45' : '#4a5880'} opacity=".6" />
    <rect x={x - 17} y={y - 24} width="34" height="7" rx="3.5" fill={owner ? '#c8430f' : STEEL} />
  </g>
);
const DeskTop = ({ cx, y, w }: { cx: number; y: number; w: number }) => (
  <g>
    <rect x={cx - w / 2} y={y - 36} width={w} height="16" rx="3" fill={WOOD} />
    <rect x={cx - w / 2 + 2} y={y - 36} width={w - 4} height="3" rx="1.5" fill="#8a6c4c" />
  </g>
);
const DeskFront = ({ cx, y, w, plate }: { cx: number; y: number; w: number; plate?: string }) => (
  <g>
    <rect x={cx - w / 2} y={y - 20} width={w} height="26" rx="2" fill={WOOD_D} />
    <rect x={cx - w / 2} y={y - 20} width={w} height="3" fill={WOOD_DD} />
    <rect x={cx + w / 2 - 26} y={y - 12} width="16" height="3" rx="1.5" fill="#8a6c4c" />
    <rect x={cx - w / 2 + 4} y={y + 6} width={w - 8} height="3" rx="1.5" fill="#000" opacity=".25" />
    {plate && <g><rect x={cx - 18} y={y - 13} width="36" height="12" rx="2" fill="#ffd08a" /><text x={cx} y={y - 4} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#3d2600" fontFamily="DM Sans, sans-serif">{plate}</text></g>}
  </g>
);
const LaptopBack = ({ cx, y }: { cx: number; y: number }) => (
  <g>
    <rect x={cx - 16} y={y - 50} width="32" height="16" rx="2.5" fill="#c9d0de" />
    <circle cx={cx} cy={y - 42} r="2.6" fill="#ff5b1f" />
    <rect x={cx - 18} y={y - 35} width="36" height="3" rx="1" fill="#9aa3b5" />
  </g>
);
const Mug = ({ x, y }: { x: number; y: number }) => (
  <g><rect x={x} y={y - 9} width="8" height="9" rx="1.5" fill="#f4efe6" /><path d={`M${x + 8} ${y - 7}h2.5a2 2 0 0 1 0 4H${x + 8}`} fill="none" stroke="#f4efe6" strokeWidth="1.2" /></g>
);
const Papers = ({ x, y }: { x: number; y: number }) => (
  <g>{[0, 1, 2, 3].map((i) => <rect key={i} x={x + (i % 2)} y={y - 4 - i * 3} width="20" height="4" rx=".8" fill={i % 2 ? '#e9edf5' : '#d7deeb'} />)}</g>
);
const Plant = ({ x, y, k = 1 }: { x: number; y: number; k?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <ellipse cx="0" cy="4" rx="12" ry="3" fill="#000" opacity=".3" />
    <path d="M-9 -12h18l-3 16h-12z" fill="#b5653a" />
    <g fill="#3cae6e"><ellipse cx="-7" cy="-20" rx="5" ry="10" transform="rotate(-30 -7 -20)" /><ellipse cx="7" cy="-21" rx="5" ry="10" transform="rotate(30 7 -21)" /><ellipse cx="0" cy="-26" rx="5" ry="12" /></g>
    <g fill="#2a8a55"><ellipse cx="-3" cy="-16" rx="3" ry="7" transform="rotate(-12 -3 -16)" /><ellipse cx="4" cy="-15" rx="3" ry="7" transform="rotate(18 4 -15)" /></g>
  </g>
);
const SideTable = ({ x, y }: { x: number; y: number }) => (
  <g><rect x={x - 20} y={y - 2} width="40" height="10" rx="2" fill={WOOD} /><rect x={x - 17} y={y + 8} width="3" height="10" fill={WOOD_DD} /><rect x={x + 14} y={y + 8} width="3" height="10" fill={WOOD_DD} /></g>
);
const Screen = ({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: ReactNode }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx="4" fill="#0d1220" stroke={STEEL_L} strokeWidth="2.5" />
    <rect x={x + w / 2 - 4} y={y + h} width="8" height="8" fill={STEEL} />
    {children}
  </g>
);

/* ---------- rooms (design box 235 x 190) ---------- */

function RoomBack({ k, live }: { k: RoomKey; live: Live }) {
  const S = SPOTS[k];
  const seat = S.seat;
  switch (k) {
    case 'ideas':
      return (
        <g>
          <rect x="14" y="2" width="130" height="72" rx="3" fill="#e9edf5" stroke="#9aa6bf" strokeWidth="2.5" />
          {[['#ffd166', 24, 12], ['#ff8fab', 62, 12], ['#8fd3ff', 100, 12], ['#b8f28a', 24, 42], ['#ffd166', 62, 42], ['#ff8fab', 100, 42]].map(([c, x, y], i) => (
            <g key={i}><rect x={x as number} y={y as number} width="24" height="20" rx="1.5" fill={c as string} /><path d={`M${(x as number) + 4} ${(y as number) + 7}h14M${(x as number) + 4} ${(y as number) + 12}h10`} stroke="#00000055" strokeWidth="1.4" /></g>
          ))}
          <path d="M48 22h12M86 22h12M48 52h12" stroke="#2f5bff" strokeWidth="1.6" markerEnd="" />
          <rect x="40" y="74" width="70" height="5" rx="2" fill="#9aa6bf" />
          <Plant x={214} y={74} />
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={92} />
        </g>
      );
    case 'review1':
    case 'review2':
      return (
        <g>
          <ellipse cx={seat.x} cy={seat.y - 6} rx="92" ry="34" fill="#3a2c14" opacity=".7" />
          <ellipse cx={seat.x} cy={seat.y - 6} rx="80" ry="27" fill="none" stroke="#c9922e" strokeWidth="1.2" strokeDasharray="4 4" opacity=".7" />
          {k === 'review1' ? <g><rect x="200" y="20" width="4" height="86" fill={STEEL_L} /><path d="M190 22h24l-6-14h-12z" fill="#ffd08a" /><ellipse cx="202" cy="106" rx="10" ry="3" fill={STEEL} /></g>
            : <g><rect x="24" y="20" width="4" height="86" fill={STEEL_L} /><path d="M14 22h24l-6-14h-12z" fill="#ffd08a" /><ellipse cx="26" cy="106" rx="10" ry="3" fill={STEEL} /></g>}
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} owner />
          <DeskTop cx={seat.x} y={seat.y} w={124} />
          <Screen x={seat.x - 36} y={seat.y - 92} w={72} h={48}>
            {k === 'review1' ? (
              <g><rect x={seat.x - 26} y={seat.y - 84} width="52" height="32" rx="3" fill="#f4efe6" /><rect x={seat.x - 22} y={seat.y - 80} width="18" height="5" rx="2" fill="#ff5b1f" /><path d={`M${seat.x - 22} ${seat.y - 68}h40M${seat.x - 22} ${seat.y - 62}h30`} stroke="#5b5449" strokeWidth="2" /></g>
            ) : (
              <g><rect x={seat.x - 11} y={seat.y - 88} width="22" height="40" rx="3" fill="#1f2a44" stroke="#5fd6e3" strokeWidth="1" /><path d={`M${seat.x - 3} ${seat.y - 73}v10l8-5z`} fill="#ff5b1f" /></g>
            )}
          </Screen>
        </g>
      );
    case 'script':
      return (
        <g>
          <rect x="10" y="2" width="84" height="74" rx="2" fill={WOOD_D} />
          {[0, 1, 2].map((r) => <rect key={r} x="12" y={22 + r * 24} width="80" height="3" fill={WOOD_DD} />)}
          {Array.from({ length: 18 }).map((_, i) => { const r = Math.floor(i / 6), c = i % 6; const colors = ['#d63b4b', '#2f5bff', '#ffc93c', '#3cae6e', '#b79cff', '#f4efe6']; return <rect key={i} x={15 + c * 12.5} y={5 + r * 24 + (i % 3)} width="9" height={16 - (i % 3)} rx="1" fill={colors[(i * 7) % 6]} />; })}
          <rect x="112" y="6" width="74" height="46" rx="2" fill="#b98b5a" stroke={WOOD_D} strokeWidth="3" />
          {[[120, 12, '#f4efe6'], [146, 16, '#ffd166'], [166, 12, '#8fd3ff'], [128, 32, '#ff8fab']].map(([x, y, c], i) => <g key={i}><rect x={x as number} y={y as number} width="16" height="14" fill={c as string} /><circle cx={(x as number) + 8} cy={(y as number) + 2} r="1.6" fill="#d63b4b" /></g>)}
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={94} />
          <Chair x={175} y={seat.y} />
          <DeskTop cx={175} y={seat.y} w={94} />
        </g>
      );
    case 'compliance':
      return (
        <g>
          <rect x="14" y="8" width="44" height="60" rx="3" fill="#b98b5a" />
          <rect x="18" y="14" width="36" height="50" rx="1" fill="#f4efe6" />
          <rect x="28" y="6" width="16" height="8" rx="2" fill={STEEL_L} />
          {[0, 1, 2, 3].map((i) => <g key={i}><rect x="22" y={20 + i * 11} width="7" height="7" rx="1" fill="none" stroke="#5b5449" strokeWidth="1.2" />{i < 3 && <path d={`M23 ${23.5 + i * 11}l2 2 3-4`} fill="none" stroke="#2f6b45" strokeWidth="1.5" />}<path d={`M33 ${24 + i * 11}h16`} stroke="#5b5449" strokeWidth="1.4" /></g>)}
          <Screen x={86} y={4} w={136} h={64}>
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect x={95 + i * 42} y={14} width="34" height="40" rx="2" fill={i === 1 ? '#3a2340' : '#1f3a4a'} />
                <circle cx={112 + i * 42} cy={30} r="7" fill={i === 1 ? '#ff8fab' : '#8fd3ff'} opacity=".8" />
                <circle cx={124 + i * 42} cy={48} r="5" fill={i === 1 ? '#ff5b1f' : '#3ccb8a'} />
                {i === 1 ? <path d={`M${121.5 + i * 42} ${45.5}l5 5m0-5l-5 5`} stroke="#fff" strokeWidth="1.4" /> : <path d={`M${121.5 + i * 42} ${48}l2 2 3.5-4`} fill="none" stroke="#fff" strokeWidth="1.4" />}
              </g>
            ))}
            <rect x="92" y="10" width="124" height="3" fill="#ffffff22" />
          </Screen>
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={112} />
        </g>
      );
    case 'studio': {
      const on = live.working.producer;
      return (
        <g>
          <rect x="6" y="0" width="86" height="120" rx="4" fill="#1d2740" stroke="#5fd6e3" strokeOpacity=".5" strokeWidth="2" />
          {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${10 + (i % 6) * 13} ${6 + Math.floor(i / 6) * 13}l6.5 11 6.5-11z`} fill="#2b3550" />)}
          <rect x="6" y="60" width="86" height="60" fill="#5fd6e3" opacity=".06" />
          <path d="M49 60v44M40 104h18" stroke="#9aa3b5" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="43" y="44" width="12" height="20" rx="6" fill="#c9d0de" /><path d="M41 56a8 8 0 0 0 16 0" fill="none" stroke="#9aa3b5" strokeWidth="2" />
          <g className={`sa-onair${on ? ' on' : ''}`}><rect x="22" y="-10" width="54" height="13" rx="3" /><text x="49" y="0" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="DM Sans, sans-serif">ON AIR</text></g>
          {on && <g className="sa-waves"><path d="M62 50a8 8 0 0 1 0 12M67 46a14 14 0 0 1 0 20" fill="none" stroke="#5fd6e3" strokeWidth="1.6" strokeLinecap="round" /></g>}
          <Screen x={104} y={4} w={124} h={62}>
            <rect x="110" y="10" width="54" height="30" rx="2" fill="#ffd166" opacity=".85" />
            <circle cx="126" cy="24" r="6" fill="#ff5b1f" /><rect x="136" y="28" width="22" height="8" rx="2" fill="#3cae6e" />
            {[0, 1, 2].map((r) => <g key={r}>{[0, 1, 2, 3].map((c) => <rect key={c} x={170 + c * 13} y={12 + r * 9} width="11" height="6" rx="1" fill={['#b79cff', '#5fd6e3', '#ff8fab'][r]} opacity=".85" />)}</g>)}
            <rect x="110" y="46" width="112" height="14" rx="2" fill="#1b2233" />
            {[0, 1, 2, 3, 4, 5].map((c) => <rect key={c} x={112 + c * 18} y={49} width="15" height="8" rx="1.5" fill={c % 2 ? '#ff5b1f' : '#5fd6e3'} opacity=".7" />)}
            <rect className={`sa-playhead${on ? ' run' : ''}`} x="112" y="44" width="2.5" height="18" fill="#fff" />
          </Screen>
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={110} />
        </g>
      );
    }
    case 'dock':
      return (
        <g>
          <rect x="128" y="0" width="98" height="64" rx="2" fill={WOOD_D} />
          <rect x="130" y="30" width="94" height="3" fill={WOOD_DD} />
          {[[134, 8, '#b57a3e'], [160, 12, '#c98d4f'], [190, 6, '#b57a3e'], [138, 38, '#c98d4f'], [170, 40, '#b57a3e'], [200, 36, '#c98d4f']].map(([x, y, c], i) => (
            <g key={i}><rect x={x as number} y={y as number} width="24" height="20" rx="2" fill={c as string} /><path d={`M${(x as number) + 12} ${y}v20`} stroke="#8a5a2b" strokeWidth="2" /></g>
          ))}
          {[52, 117, 182].map((x, i) => (
            <g key={x} className={`sa-pad${live.launch ? ' on' : ''}`} style={{ animationDelay: `${i * 0.15}s` }}>
              <ellipse cx={x} cy={170} rx="28" ry="11" className="sa-pad-ring" />
              <ellipse cx={x} cy={169} rx="20" ry="7" className="sa-pad-core" />
            </g>
          ))}
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={94} />
        </g>
      );
    case 'lab':
      return (
        <g>
          <Screen x={12} y={2} w={146} h={74}>
            <path d="M22 66h126M22 10v56" stroke="#3b4768" strokeWidth="1.5" />
            {[30, 46, 22, 52, 40].map((h, i) => <rect key={i} x={30 + i * 14} y={66 - h} width="9" height={h} rx="1.5" fill={i === 3 ? '#ff5b1f' : '#5fd6e3'} opacity=".85" />)}
            <path d="M104 56l10-12 10 6 12-22" fill="none" stroke="#ffd166" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="136" cy="28" r="2.6" fill="#ffd166" />
          </Screen>
          <Plant x={214} y={74} />
          <g transform="translate(176 66)"><path d="M-6 0h12l-2-10v-10h-8v10z" fill="#5fd6e3" opacity=".45" /><rect x="-5" y="-22" width="10" height="3" fill="#c9d0de" /></g>
          <SideTable x={S.tray.x} y={S.tray.y} />
          <Chair x={seat.x} y={seat.y} />
          <DeskTop cx={seat.x} y={seat.y} w={96} />
        </g>
      );
  }
}

function RoomFront({ k }: { k: RoomKey }) {
  const seat = SPOTS[k].seat;
  switch (k) {
    case 'ideas': return <g><DeskFront cx={seat.x} y={seat.y} w={92} /><LaptopBack cx={seat.x} y={seat.y} /><Mug x={seat.x + 26} y={seat.y - 36} /></g>;
    case 'review1': return <g><DeskFront cx={seat.x} y={seat.y} w={124} plate="YOU" /><Mug x={seat.x + 44} y={seat.y - 36} /></g>;
    case 'review2': return <g><DeskFront cx={seat.x} y={seat.y} w={124} plate="YOU" /><Papers x={seat.x - 56} y={seat.y - 36} /></g>;
    case 'script': return <g><DeskFront cx={seat.x} y={seat.y} w={94} /><LaptopBack cx={seat.x} y={seat.y} /><Papers x={seat.x + 22} y={seat.y - 36} /><DeskFront cx={175} y={seat.y} w={94} /><LaptopBack cx={175} y={seat.y} /><Mug x={195} y={seat.y - 36} /><Papers x={137} y={seat.y - 36} /></g>;
    case 'compliance': return <g><DeskFront cx={seat.x} y={seat.y} w={112} /><LaptopBack cx={seat.x} y={seat.y} /><g transform={`translate(${seat.x + 34} ${seat.y - 44})`}><circle r="6" fill="#dcebff" fillOpacity=".4" stroke="#e6eaf2" strokeWidth="2" /><path d="M4 4l6 6" stroke="#e6eaf2" strokeWidth="2.6" strokeLinecap="round" /></g></g>;
    case 'studio': return <g><DeskFront cx={seat.x} y={seat.y} w={110} /><LaptopBack cx={seat.x} y={seat.y} /><rect x={seat.x + 22} y={seat.y - 42} width="26" height="6" rx="2" fill="#2a2f3a" /></g>;
    case 'dock': return <g><DeskFront cx={seat.x} y={seat.y} w={94} /><LaptopBack cx={seat.x} y={seat.y} /><Mug x={seat.x - 38} y={seat.y - 36} /></g>;
    case 'lab': return <g><DeskFront cx={seat.x} y={seat.y} w={96} /><LaptopBack cx={seat.x} y={seat.y} /><Papers x={seat.x - 44} y={seat.y - 36} /></g>;
  }
}

/* ---------- room shell (floor units) ---------- */

function Shell({ r, you, flash }: { r: RoomBox; you: boolean; flash: boolean }) {
  const { x, y, w, h, wall, door } = r;
  const winW = Math.min(70, w * (w < 200 ? 0.24 : 0.3));
  const winX = r.doorSide === 'top' ? x + w * 0.46 : x + w - winW - 12;
  return (
    <g>
      <rect x={x} y={y + wall} width={w} height={h - wall} fill={you ? 'url(#sa-floor-you)' : 'url(#sa-floor)'} />
      <rect x={x} y={y} width={w} height={wall} fill={you ? '#3a2c14' : '#232c44'} />
      <rect x={x} y={y + wall - 4} width={w} height="4" fill={you ? '#2a1f0e' : '#1a2135'} />
      <g>
        <rect x={winX} y={y + 5} width={winW} height={wall - 12} rx="2" fill="url(#sa-sky)" stroke="#5a6788" strokeWidth="2" />
        <path d={`M${winX + winW / 2} ${y + 5}v${wall - 12}`} stroke="#5a6788" strokeWidth="1.5" />
      </g>
      {r.doorSide === 'top' && <g><rect x={door.x - 20} y={y} width="40" height={wall} fill="#131a2b" /><path d={`M${door.x - 20} ${y + wall}V${y + 2}h40V${y + wall}`} fill="none" stroke="#5a6788" strokeWidth="2" /></g>}
      <rect x={x} y={y} width={w} height={h} rx="6" fill="none" stroke={you ? '#c9922e' : '#2d3958'} strokeWidth={you ? 2 : 2.5} strokeDasharray={you ? '7 5' : undefined} className={flash ? 'sa-flash' : undefined} />
      {r.doorSide === 'bottom' && <rect x={door.x - 22} y={y + h - 4} width="44" height="8" fill="#131a2b" />}
      {r.doorSide === 'left' && <rect x={x - 4} y={door.y - 22} width="8" height="44" fill="#131a2b" />}
      {r.doorSide === 'right' && <rect x={x + w - 4} y={door.y - 22} width="8" height="44" fill="#131a2b" />}
    </g>
  );
}

function Hall({ L }: { L: Layout }) {
  const { x0, y0, x1, y1, axis } = L.hall;
  const c = L.coffee, w = L.cooler;
  return (
    <g>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="url(#sa-tiles)" />
      {L.narrow
        ? <rect x={axis - 14} y={y0 + 8} width="28" height={y1 - y0 - 16} rx="6" fill="#ff5b1f" opacity=".1" />
        : <rect x={x0 + 40} y={axis - 16} width={x1 - x0 - 80} height="32" rx="8" fill="#ff5b1f" opacity=".09" />}
      {/* coffee machine */}
      <g transform={`translate(${c.x} ${c.y})`}>
        <ellipse cx="0" cy="8" rx="17" ry="4" fill="#000" opacity=".35" />
        <rect x="-15" y="-34" width="30" height="42" rx="4" fill={STEEL} />
        <rect x="-15" y="-34" width="30" height="10" rx="4" fill={STEEL_L} />
        <rect x="-8" y="-18" width="16" height="14" rx="2" fill="#0d1220" />
        <rect x="-4" y="-10" width="8" height="7" rx="1" fill="#f4efe6" />
        <circle cx="9" cy="-28" r="2" fill="#ff5b1f" />
        <path className="sa-steam" d="M-2 -38c-3-4 3-6 0-10M3 -38c-3-4 3-6 0-10" fill="none" stroke="#c9d0de" strokeWidth="1.4" strokeLinecap="round" opacity=".6" />
      </g>
      {/* water cooler */}
      <g transform={`translate(${w.x} ${w.y})`}>
        <ellipse cx="0" cy="8" rx="13" ry="3.5" fill="#000" opacity=".35" />
        <rect x="-11" y="-16" width="22" height="24" rx="3" fill="#c9d0de" />
        <rect x="-9" y="-40" width="18" height="24" rx="7" fill="#8fd3ff" opacity=".7" />
        <rect x="-6" y="-36" width="4" height="16" rx="2" fill="#fff" opacity=".5" />
        <rect x="-3" y="-10" width="6" height="4" rx="1" fill="#2f5bff" />
      </g>
      {L.plants.map((p, i) => <Plant key={i} x={p.x} y={p.y} k={0.8} />)}
    </g>
  );
}

export function FloorBack({ L, live }: { L: Layout; live: Live }) {
  const [skyA, skyB] = SKY[live.sky];
  return (
    <>
      <defs>
        <linearGradient id="sa-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={skyA} /><stop offset="1" stopColor={skyB} /></linearGradient>
        <pattern id="sa-floor" width="40" height="12" patternUnits="userSpaceOnUse"><rect width="40" height="12" fill="#18203a" /><path d="M0 11.5h40M20 0v12" stroke="#141b31" strokeWidth="1.2" /></pattern>
        <pattern id="sa-floor-you" width="40" height="12" patternUnits="userSpaceOnUse"><rect width="40" height="12" fill="#241c10" /><path d="M0 11.5h40M20 0v12" stroke="#1c160c" strokeWidth="1.2" /></pattern>
        <pattern id="sa-tiles" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#121a2c" /><path d="M0 .5h32M.5 0v32" stroke="#1b2540" strokeWidth="1" /></pattern>
      </defs>
      <rect width={L.W} height={L.H} fill="#0c111d" />
      <Hall L={L} />
      {Object.values(L.rooms).map((r) => (
        <g key={r.key}>
          <Shell r={r} you={r.key === 'review1' || r.key === 'review2'} flash={live.flash === r.key} />
          <g transform={`translate(${r.ox} ${r.oy}) scale(${r.s})`}><RoomBack k={r.key} live={live} /></g>
        </g>
      ))}
      {live.sky === 'night' && <rect width={L.W} height={L.H} fill="#0a0f2a" opacity=".18" pointerEvents="none" />}
    </>
  );
}

export function FloorFront({ L }: { L: Layout }) {
  return (
    <>
      {Object.values(L.rooms).map((r) => (
        <g key={r.key} transform={`translate(${r.ox} ${r.oy}) scale(${r.s})`}><RoomFront k={r.key} /></g>
      ))}
    </>
  );
}
