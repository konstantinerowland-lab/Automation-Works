// A contact sheet of sets (3 × 3, each a full frame shrunk to a third), for checking the drawings.
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { kitFor, type Tod } from '../World';
import { SetView } from './SetView';

export interface SetSheetProps extends Record<string, unknown> { ids: string[]; tod: Tod; shot: number; industry: string; business: string; ring: boolean }

export function SetSheet({ ids, tod, shot, industry, business, ring }: SetSheetProps) {
  const frame = useCurrentFrame();
  const kit = kitFor(industry, business);
  if (ids.length === 1) return <SetView set={ids[0]} shot={shot} t={frame} frame={frame} tod={tod} kit={kit} fx={ring ? 'ring' : ''} />;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {ids.slice(0, 9).map((id, i) => (
        <div key={id} style={{ position: 'absolute', left: (i % 3) * 360, top: Math.floor(i / 3) * 640, width: 1080, height: 1920, transform: 'scale(0.3333)', transformOrigin: '0 0', overflow: 'hidden', outline: '6px solid #000' }}>
          <SetView set={id} shot={shot} t={frame} frame={frame} tod={tod} kit={kit} fx={ring ? 'ring' : ''} />
          <div style={{ position: 'absolute', left: 20, top: 20, font: '700 54px DM Sans, sans-serif', color: '#fff', background: 'rgba(0,0,0,0.55)', padding: '6px 16px' }}>{id}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
}
