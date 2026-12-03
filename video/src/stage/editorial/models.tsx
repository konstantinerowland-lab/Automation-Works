// Original procedural models. No footage, meshes, logos or textures from the reference reel.
// Coordinates use metres; every shot shares these materials and the same physical objects.
import { useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh, Object3D, SRGBColorSpace } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PALETTE = { ink: '#0c1010', ivory: '#dddcd1', siding: '#a8aaa0', roof: '#343d3b', grass: '#4c5948', wood: '#86765c', orange: '#ff5b1f', glass: '#172b30' };
type V3 = [number, number, number];

export function Block({ at = [0, 0, 0], size, color = PALETTE.ivory, bevel = 0, rotation = [0, 0, 0], metal = 0, rough = 0.65, glow = 0 }: {
  at?: V3; size: V3; color?: string; bevel?: number; rotation?: V3; metal?: number; rough?: number; glow?: number;
}) {
  const geometry = useMemo(() => bevel ? new RoundedBoxGeometry(...size, 2, bevel) : null, [size[0], size[1], size[2], bevel]);
  return <mesh position={at} rotation={rotation} castShadow receiveShadow geometry={geometry || undefined}>
    {!geometry && <boxGeometry args={size} />}
    <meshStandardMaterial color={color} roughness={rough} metalness={metal} emissive={color} emissiveIntensity={glow} />
  </mesh>;
}

// Bake static parts into one vertex-coloured mesh. Moving parts stay independent.
type Part = { geometry: BufferGeometry; at: V3; color: string; rotation?: V3 };
const box = (at: V3, size: V3, color: string, bevel = 0): Part => ({ at, color, geometry: bevel ? new RoundedBoxGeometry(...size, 2, bevel) : new BoxGeometry(...size) });
function combine(parts: Part[]) {
  const obj = new Object3D();
  const buffers = parts.map((part) => {
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    obj.position.set(...part.at); obj.rotation.set(...(part.rotation || [0, 0, 0])); obj.updateMatrix(); g.applyMatrix4(obj.matrix);
    const color = new Color(part.color); const data = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < data.length; i += 3) { data[i] = color.r; data[i + 1] = color.g; data[i + 2] = color.b; }
    g.setAttribute('color', new Float32BufferAttribute(data, 3)); return g;
  });
  const merged = mergeGeometries(buffers, false)!;
  buffers.forEach((g) => g.dispose()); return merged;
}
function StaticMesh({ geometry, rough = 0.75 }: { geometry: BufferGeometry; rough?: number }) {
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={rough} /></mesh>;
}

export function Fence({ width = 6, height = 2.1, progress = 1, broken = false }: { width?: number; height?: number; progress?: number; broken?: boolean }) {
  const count = Math.round(width / 0.21);
  const frame = useMemo(() => combine([
    ...[-width / 2, width / 2].flatMap((x) => [box([x, height / 2, 0], [0.24, height + 0.18, 0.24], PALETTE.ivory, 0.025), box([x, height + 0.17, 0], [0.34, 0.1, 0.34], PALETTE.ivory, 0.02), box([x, 0.18, 0], [0.3, 0.28, 0.3], '#bfc1b7', 0.018)]),
    ...[0.35, height - 0.3].map((y) => box([0, y, 0.045], [width, 0.14, 0.16], PALETTE.ivory, 0.012)),
    box([width / 2 - 0.5, 1.05, -0.08], [0.15, 0.06, 0.08], '#303737', 0.012),
  ]), [width, height]);
  const slats = useRef<InstancedMesh>(null);
  const slatShape = useMemo(() => new RoundedBoxGeometry(width / count - 0.018, height - 0.1, 0.075, 2, 0.009), [width, count, height]);
  useLayoutEffect(() => {
    if (!slats.current) return;
    const obj = new Object3D();
    for (let i = 0; i < count; i++) {
      const p = Math.max(0, Math.min(1, progress * 1.4 - i / count * 0.4));
      obj.rotation.set(broken && i > count / 2 ? -0.7 : 0, 0, 0);
      obj.position.set(-width / 2 + (i + 0.5) * width / count, (1 - p) * 2.5, 0);
      obj.translateY(height / 2); obj.updateMatrix(); slats.current.setMatrixAt(i, obj.matrix);
    }
    slats.current.instanceMatrix.needsUpdate = true;
    slats.current.computeBoundingSphere();
  }, [width, height, progress, broken, count]);
  return <group>
    <StaticMesh geometry={frame} rough={0.6} />
    <instancedMesh ref={slats} args={[slatShape, undefined, count]} castShadow receiveShadow><meshStandardMaterial color={broken ? PALETTE.wood : PALETTE.ivory} roughness={0.42} /></instancedMesh>
  </group>;
}

export function Tree({ at, scale = 1 }: { at: V3; scale?: number }) {
  const geometry = useMemo(() => combine([
    { geometry: new CylinderGeometry(0.13, 0.2, 2.2, 7), at: [0, 1.1, 0], color: '#514b3f' },
    ...[[0, 3, 0, 1.35], [-0.7, 2.6, 0.3, 1], [0.7, 2.7, -0.2, 1.1], [0.1, 3.7, 0, 0.8]].map(([x, y, z, r], i): Part => ({ geometry: new IcosahedronGeometry(r, 1), at: [x, y, z], color: ['#43513e', '#55624c', '#4b5b43', '#657055'][i] })),
  ]), []);
  return <group position={at} scale={scale}><StaticMesh geometry={geometry} rough={0.95} /></group>;
}

export function House({ at = [0, 0, 0], scale = 1, warm = false }: { at?: V3; scale?: number; warm?: boolean }) {
  const geometry = useMemo(() => {
    const parts: Part[] = [box([0, 1.6, 0], [5.5, 3.2, 4.6], PALETTE.siding, 0.025)];
    for (let i = 0; i < 17; i++) parts.push(box([0, 0.1 + i * 0.185, 2.31], [5.5, 0.025, 0.025], '#7d857c'));
    parts.push({ geometry: new ConeGeometry(4.4, 1.9, 4), at: [0, 3.9, 0], rotation: [0, Math.PI / 4, 0], color: PALETTE.roof });
    parts.push(box([-1.7, 4.1, -0.7], [0.55, 1.8, 0.55], '#75685a', 0.02));
    for (const x of [-1.65, 1.65]) for (const y of [0.95, 2.25]) {
      parts.push(box([x, y, 2.34], [1.05, 0.95, 0.08], '#e5e4da'), box([x, y, 2.39], [0.86, 0.77, 0.04], warm ? '#b1a27c' : PALETTE.glass), box([x, y, 2.43], [0.035, 0.8, 0.02], PALETTE.ivory), box([x, y, 2.43], [0.86, 0.035, 0.02], PALETTE.ivory));
    }
    parts.push(box([0, 0.95, 2.36], [0.8, 1.9, 0.12], '#46524d', 0.02), box([0.25, 0.95, 2.44], [0.06, 0.06, 0.06], '#b9ad82'));
    for (let i = 0; i < 3; i++) parts.push(box([0, 0.1 + i * 0.11, 3.3 - i * 0.2], [1.65, 0.2, 1.2 - i * 0.2], '#a5a89b'));
    return combine(parts);
  }, [warm]);
  return <group position={at} scale={scale}><StaticMesh geometry={geometry} /></group>;
}

export function Yard({ pool = false, gate = true, warm = false, outline = 0 }: { pool?: boolean; gate?: boolean; warm?: boolean; outline?: number }) {
  const lawn = useMemo(() => combine([box([0, -0.18, 1.5], [12, 0.3, 16], PALETTE.grass, 0.06), ...Array.from({ length: 9 }, (_, i) => box([-5.3 + i * 1.3, -0.02, 2], [0.65, 0.02, 13], i % 2 ? '#4b5846' : '#53604d'))]), []);
  return <group>
    <StaticMesh geometry={lawn} rough={0.95} />
    <House at={[0, 0, -3.2]} warm={warm} />
    <Tree at={[-4.5, 0, -3]} scale={1.25} /><Tree at={[4.7, 0, -2]} scale={1.05} />
    {gate && <group position={[0, 0, 7.2]}><Fence width={10.5} height={1.65} /></group>}
    {[-5.3, 5.3].map((x) => <group key={x} position={[x, 0, 2]} rotation={[0, Math.PI / 2, 0]}><Fence width={10.3} height={1.6} /></group>)}
    {pool && <group position={[1, 0, 3]}>
      <Block at={[0, 0.05, 0]} size={[5.4, 0.15, 4]} color="#b9bcb0" bevel={0.07} />
      <Block at={[0, 0.14, 0]} size={[4.8, 0.04, 3.4]} color="#497b7c" rough={0.14} metal={0.2} />
      {[0, 1, 2, 3].map((i) => <Block key={i} at={[-1.8 + i * 1.1, 0.17, 0]} size={[0.025, 0.01, 3.1]} color="#6d9690" />)}
    </group>}
    {outline > 0 && <group position={[0, 0.08, 1.7]}>
      {[-1, 1].map((s) => <group key={s}><Block at={[s * 5.7, 0, 0]} size={[0.045, 0.025, 14.9]} color={PALETTE.orange} glow={outline * 2} /><Block at={[0, 0, s * 7.45]} size={[11.4, 0.025, 0.045]} color={PALETTE.orange} glow={outline * 2} /></group>)}
    </group>}
  </group>;
}

export function Dog({ at = [0, 0, 0], t = 0 }: { at?: V3; t?: number }) {
  return <group position={at} rotation={[0, -0.6, 0]}>
    <Block at={[0, 0.7, 0]} size={[0.95, 0.4, 0.32]} color="#b3a17e" bevel={0.12} />
    <Block at={[0.48, 0.92, 0]} size={[0.35, 0.38, 0.3]} color="#c1b18d" bevel={0.08} />
    <Block at={[0.68, 0.86, 0]} size={[0.28, 0.15, 0.24]} color="#baa57e" bevel={0.04} />
    {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Block key={`${x}-${z}`} at={[x * 0.32, 0.3, z * 0.12]} size={[0.1, 0.5, 0.1]} rotation={[0, 0, Math.sin(t * 0.4 + x * z) * 0.25]} color="#aa9671" bevel={0.03} />))}
    <Block at={[-0.6, 0.95, 0]} size={[0.35, 0.08, 0.08]} rotation={[0, Math.sin(t * 0.3) * 0.4, -0.6]} color="#b3a17e" bevel={0.03} />
    {[-0.12, 0.12].map((z) => <Block key={z} at={[0.4, 1.1, z]} size={[0.12, 0.3, 0.1]} rotation={[0, 0, -0.2]} color="#796e58" bevel={0.02} />)}
  </group>;
}

export interface ScreenContent { title: string; body: string; detail?: string; next?: string; accent?: string }
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number) {
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (ctx.measureText(next).width > width && row) { ctx.fillText(row, x, y); y += line; row = word; } else row = next;
  }
  ctx.fillText(row, x, y);
  return y + line;
}

export function YardSign({ content }: { content: ScreenContent }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
    const x = c.getContext('2d')!; x.fillStyle = PALETTE.ivory; x.fillRect(0, 0, 1024, 640);
    x.fillStyle = PALETTE.orange; x.fillRect(0, 0, 1024, 22);
    x.fillStyle = '#222d28'; x.font = 'bold 49px Arial'; wrap(x, content.title, 65, 110, 895, 58);
    x.font = 'bold 43px Arial'; wrap(x, content.body, 65, 270, 895, 56);
    x.fillStyle = '#5f6a61'; x.font = '32px Arial'; wrap(x, content.detail || '', 65, 540, 895, 39);
    const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; return map;
  }, [content.title, content.body, content.detail]);
  return <group position={[0, 2, 0]} rotation={[0, -0.12, 0]}>
    <Block size={[3.5, 2.2, 0.1]} color={PALETTE.ivory} bevel={0.025} />
    <mesh position={[0, 0, 0.056]}><planeGeometry args={[3.42, 2.12]} /><meshBasicMaterial map={texture} /></mesh>
  </group>;
}

export function useScreen(content: ScreenContent, kind: 'phone' | 'document' | 'calendar' = 'phone') {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 1280;
    const x = c.getContext('2d')!; x.fillStyle = '#eeeade'; x.fillRect(0, 0, 768, 1280);
    x.fillStyle = '#d4d5ca'; x.fillRect(0, 0, 768, 220);
    x.fillStyle = '#262d2a'; x.font = 'bold 44px Arial'; wrap(x, content.title, 55, 115, 650, 54);
    x.fillStyle = '#6e766f'; x.font = '25px Arial'; x.fillText(kind === 'phone' ? 'MESSAGES' : kind === 'calendar' ? 'ESTIMATE APPOINTMENT' : 'REQUEST DETAILS', 55, 188);
    if (kind === 'calendar') {
      x.strokeStyle = '#d0cec1'; x.lineWidth = 2;
      for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(55, 290 + i * 120); x.lineTo(710, 290 + i * 120); x.stroke(); }
      x.fillStyle = content.accent || PALETTE.orange; x.fillRect(115, 430, 585, 195);
      x.fillStyle = 'white'; x.font = 'bold 39px Arial'; wrap(x, content.body, 145, 490, 515, 52);
    } else {
      x.fillStyle = kind === 'document' ? '#dedbce' : '#d4d6cb'; x.beginPath(); x.roundRect(40, 275, 650, 350, 32); x.fill();
      x.fillStyle = '#242a27'; x.font = 'bold 39px Arial'; wrap(x, content.body, 75, 345, 570, 54);
      if (content.detail) { x.fillStyle = content.accent || PALETTE.orange; x.beginPath(); x.roundRect(105, 685, 620, 240, 32); x.fill(); x.fillStyle = 'white'; x.font = 'bold 37px Arial'; wrap(x, content.detail, 140, 750, 550, 52); }
    }
    x.fillStyle = '#858d83'; x.font = '26px Arial'; x.fillText(kind === 'calendar' ? 'Appointment details' : 'A clear next step', 55, 1170);
    const texture = new CanvasTexture(c); texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4; return texture;
  }, [content.title, content.body, content.detail, content.accent, kind]);
}

export function Phone({ content, at = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: { content: ScreenContent; at?: V3; rotation?: V3; scale?: number }) {
  const map = useScreen(content);
  return <group position={at} rotation={rotation} scale={scale}>
    <Block size={[2.4, 4.4, 0.22]} color="#202828" bevel={0.18} metal={0.75} rough={0.22} />
    <mesh position={[0, 0, 0.119]}><planeGeometry args={[2.16, 4.08]} /><meshBasicMaterial map={map} /></mesh>
    <Block at={[0, 1.93, 0.14]} size={[0.7, 0.1, 0.025]} color="#141a19" bevel={0.04} />
    <Block at={[-1.23, 0.8, 0]} size={[0.06, 0.5, 0.09]} color="#57605c" bevel={0.015} metal={0.8} />
  </group>;
}

export function Document({ content, at = [0, 0, 0], rotation = [0, 0, 0], scale = 1, kind = 'document' }: {
  content: ScreenContent; at?: V3; rotation?: V3; scale?: number; kind?: 'document' | 'calendar';
}) {
  const map = useScreen(content, kind);
  return <group position={at} rotation={rotation} scale={scale}>
    <Block at={[0.05, -0.06, -0.03]} size={[3.3, 4.4, 0.06]} color="#b4b5a9" bevel={0.025} />
    <Block size={[3.3, 4.4, 0.04]} color={PALETTE.ivory} bevel={0.015} />
    <mesh position={[0, 0, 0.025]}><planeGeometry args={[3.24, 4.34]} /><meshBasicMaterial map={map} /></mesh>
    {kind === 'document' && <Block at={[0, 2.13, 0.07]} size={[0.45, 0.35, 0.035]} color="#8d9690" metal={0.9} rough={0.2} bevel={0.08} />}
  </group>;
}
