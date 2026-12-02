/**
 * One agent, drawn in SVG (40 x 64 units, feet at the bottom centre). Each agent keeps the look
 * it had on the first Live floor (colours and accessories). Limbs are separate groups so CSS can
 * animate a walk cycle, typing, blinking and a head bob; the whole drawing flips to face left.
 */
const OUTFIT: Record<string, { shirt: string; sleeve: string; pants: string; skin: string; hair: string; shoes: string }> = {
  strategist: { shirt: '#6D4FD6', sleeve: '#5E43C2', pants: '#2B2350', skin: '#F1C7A3', hair: '#3B2A20', shoes: '#15151C' },
  scriptwriter: { shirt: '#2F5BFF', sleeve: '#284FE0', pants: '#23304F', skin: '#8D5A3B', hair: '#1B1B1B', shoes: '#15151C' },
  producer: { shirt: '#0E97A6', sleeve: '#0B7C88', pants: '#233040', skin: '#E8B48A', hair: '#C0662A', shoes: '#3A2A20' },
  compliance: { shirt: '#F26B21', sleeve: '#D85C17', pants: '#2E2A33', skin: '#F3D2B5', hair: '#6B4A2E', shoes: '#15151C' },
  publisher: { shirt: '#1F9A5A', sleeve: '#1A844D', pants: '#2B3A30', skin: '#C68B5E', hair: '#2A1A12', shoes: '#3A2A20' },
  analyst: { shirt: '#EEF1F6', sleeve: '#D9DEE8', pants: '#3A4252', skin: '#F0C9A8', hair: '#A7AFBE', shoes: '#15151C' },
};

function Accessory({ k }: { k: string }) {
  switch (k) {
    case 'strategist': return <><path d="M18.2 22h3.6l-.6 2.5 1.6 9-2.8 2.5-2.8-2.5 1.6-9z" fill="#FFB547" /><path d="M14 22l6 6 6-6" fill="none" stroke="#fff" strokeWidth="1.4" /></>;
    case 'scriptwriter': return <><ellipse cx="18.5" cy="6" rx="9.5" ry="3.6" fill="#D63B4B" /><circle cx="18" cy="2.6" r="1.3" fill="#D63B4B" /><path d="M13 28h14M13 32.5h14M13 37h14" stroke="#fff" strokeWidth="1.4" opacity=".75" /></>;
    case 'producer': return <><path d="M11 13a9 9 0 0 1 18 0" fill="none" stroke="#15151C" strokeWidth="2" /><rect x="9" y="11" width="4" height="6.5" rx="1.8" fill="#15151C" /><rect x="27" y="11" width="4" height="6.5" rx="1.8" fill="#15151C" /></>;
    case 'compliance': return <><path d="M11.5 10a8.5 8.5 0 0 1 17 0z" fill="#FFC93C" /><rect x="9.5" y="9.3" width="21" height="2.4" rx="1.2" fill="#E0A800" /><rect x="14" y="26" width="5.5" height="4" rx="1" fill="#fff" /><path d="M15.2 28l1.2 1.1 2-2.2" fill="none" stroke="#17663F" strokeWidth=".9" /></>;
    case 'publisher': return <><path d="M12 9.5a8 8 0 0 1 16 0z" fill="#145C38" /><path d="M26 9.2h7a1.2 1.2 0 0 1 0 2.4h-7z" fill="#145C38" /><path d="M12 23l15 17" stroke="#8A5A2B" strokeWidth="2" /></>;
    case 'analyst': return <><path d="M20 22v21" stroke="#AEB6C6" strokeWidth="1" /><path d="M15 22l5 7 5-7" fill="#6B7DB3" /><circle cx="17" cy="14" r="2.6" fill="none" stroke="#15151C" strokeWidth=".9" /><circle cx="23" cy="14" r="2.6" fill="none" stroke="#15151C" strokeWidth=".9" /><path d="M19.6 14h.8" stroke="#15151C" strokeWidth=".9" /></>;
    default: return null;
  }
}

/** Something held in the right hand: each agent's tool of the trade. */
function HandProp({ k }: { k: string }) {
  switch (k) {
    case 'strategist': return <g><rect x="29" y="33" width="8" height="10" rx="1.2" fill="#F4EBD8" stroke="#8A6A3A" strokeWidth=".8" /><path d="M30.5 36h5M30.5 38.5h5M30.5 41h3" stroke="#8A6A3A" strokeWidth=".7" /></g>;
    case 'scriptwriter': return <rect x="31" y="31" width="2" height="9" rx=".8" fill="#FFC93C" transform="rotate(20 32 35)" />;
    case 'producer': return <g><rect x="28" y="35" width="10" height="7" rx="1.5" fill="#2A2F3A" /><circle cx="33" cy="38.5" r="2.4" fill="#5FD6E3" stroke="#15151C" strokeWidth=".8" /></g>;
    case 'compliance': return <g><circle cx="35" cy="34" r="3.6" fill="#DCEBFF" fillOpacity=".5" stroke="#E6EAF2" strokeWidth="1.3" /><path d="M32.6 36.6l-2 3" stroke="#E6EAF2" strokeWidth="1.6" strokeLinecap="round" /></g>;
    case 'publisher': return <rect x="28" y="36" width="10" height="8" rx="2" fill="#B57A3E" />;
    case 'analyst': return <g><rect x="29" y="33" width="9" height="11" rx="1" fill="#1B2233" /><path d="M30.5 42l2-3 2 1.5 2-4" fill="none" stroke="#FFD166" strokeWidth=".9" /></g>;
    default: return null;
  }
}

export function Person({ k }: { k: string }) {
  const o = OUTFIT[k] || OUTFIT.analyst;
  return (
    <svg className="sa-person" viewBox="0 0 40 64" aria-hidden="true" focusable="false">
      <ellipse className="sa-shadow" cx="20" cy="61" rx="11" ry="2.6" fill="#000" opacity=".38" />
      <g className="sa-body">
        <g className="sa-legs-stand">
          <g className="sa-legL"><rect x="14" y="40" width="5.2" height="16" rx="2.2" fill={o.pants} /><rect x="12.4" y="54.5" width="8" height="4.2" rx="2" fill={o.shoes} /></g>
          <g className="sa-legR"><rect x="20.8" y="40" width="5.2" height="16" rx="2.2" fill={o.pants} /><rect x="20.4" y="54.5" width="8" height="4.2" rx="2" fill={o.shoes} /></g>
        </g>
        <g className="sa-legs-sit">
          <rect x="13" y="40" width="15" height="6" rx="2.6" fill={o.pants} />
          <rect x="22.5" y="42" width="5.2" height="13" rx="2.2" fill={o.pants} /><rect x="22" y="53.5" width="8" height="4.2" rx="2" fill={o.shoes} />
        </g>
        <g className="sa-armL"><rect x="6.6" y="23" width="5" height="15" rx="2.5" fill={o.sleeve} /><circle cx="9.1" cy="38.6" r="2.4" fill={o.skin} /></g>
        <rect x="11" y="22" width="18" height="21" rx="6" fill={o.shirt} />
        <rect x="11" y="39" width="18" height="3" fill="#000" opacity=".18" />
        <g className="sa-armR"><rect x="28.4" y="23" width="5" height="15" rx="2.5" fill={o.sleeve} /><circle cx="30.9" cy="38.6" r="2.4" fill={o.skin} /><HandProp k={k} /></g>
        <rect x="17.5" y="18" width="5" height="5" fill={o.skin} />
        <g className="sa-head">
          <circle cx="20" cy="13" r="8" fill={o.skin} />
          <circle cx="12.4" cy="14" r="1.6" fill={o.skin} /><circle cx="27.6" cy="14" r="1.6" fill={o.skin} />
          <path d="M12 13c0-6 3.5-9.5 8-9.5s8 3.5 8 9.5c-2-3.2-5-4.4-8-4.4s-6 1.2-8 4.4z" fill={o.hair} />
          <g className="sa-eyes"><circle cx="17" cy="14" r="1.05" fill="#15151C" /><circle cx="23" cy="14" r="1.05" fill="#15151C" /></g>
          <circle cx="15.2" cy="16.6" r="1.3" fill="#ff8f7a" opacity=".35" /><circle cx="24.8" cy="16.6" r="1.3" fill="#ff8f7a" opacity=".35" />
          <path className="sa-mouth" d="M18 17.3c1.2.9 2.8.9 4 0" fill="none" stroke="#15151C" strokeWidth=".8" strokeLinecap="round" />
          <Accessory k={k} />
        </g>
      </g>
    </svg>
  );
}
