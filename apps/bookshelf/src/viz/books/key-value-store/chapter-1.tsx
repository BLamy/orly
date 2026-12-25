// The Key-Value Store, chapter 1: one machine as a cabinet of eight hash-table drawers — a key hashed into drawer 2,
// a flood that fills it, a crack that kills it, and the cabinet sliced into partitions and stamped into replicas.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BAD,
  Check,
  CopyCard,
  DIM,
  FONT,
  GOOD,
  INK,
  KEY,
  KeyChip,
  Label,
  MONO,
  Pool,
  backOut,
  clamp,
  lerp,
  mix,
  ramp,
  span,
  win,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

const T = {
  kv: voice.on(0, 'key-value'),
  two: voice.on(0, 'Two'),
  put: voice.on(0, 'put'),
  get: voice.on(0, 'get'),
  e0: voice.end(0),
  ds: voice.on(1, 'data structure'),
  heart: voice.on(1, 'store'),
  hash: voice.on(1, 'hash table'),
  cls: voice.on(1, 'this exact class'),
  e1: voice.end(1),
  hf: voice.on(2, 'hash function'),
  key: voice.on(2, 'key'),
  mod: voice.on(2, 'mod the table size'),
  ft: voice.on(2, 'number forty-two'),
  b2: voice.on(2, 'bucket two'),
  eight: voice.on(2, 'eight-bucket'),
  e2: voice.end(2),
  reads: voice.at(3),
  oneHash: voice.on(3, 'One hash'),
  bucket: voice.on(3, 'bucket'),
  search: voice.on(3, 'short search'),
  inside: voice.on(3, 'inside'),
  e3: voice.end(3),
  l4: voice.at(4),
  small: voice.on(4, 'small scale'),
  mem: voice.on(4, 'in memory'),
  e4: voice.end(4),
  l5: voice.at(5),
  traffic: voice.on(5, 'traffic'),
  millions: voice.on(5, 'millions of keys'),
  thousands: voice.on(5, 'thousands'),
  aimed: voice.on(5, 'all aimed'),
  e5: voice.end(5),
  fills: voice.on(6, 'Memory fills first'),
  entire: voice.on(6, 'entire keyspace'),
  e6: voice.end(6),
  worse: voice.on(7, 'worse'),
  spof: voice.on(7, 'single point of failure'),
  dies: voice.on(7, 'every key it holds dies'),
  e7: voice.end(7),
  splits: voice.on(8, 'splits'),
  part: voice.on(8, 'partition it'),
  rep: voice.on(8, 'replicate it'),
  too: voice.on(8, 'Too much data'),
  vanish: voice.on(8, 'vanish'),
  e8: voice.end(8),
  answers: voice.on(9, 'those two answers'),
  price: voice.on(9, 'price'),
  first: voice.on(9, 'First, the split'),
};

// ───────────────────────── geometry ─────────────────────────

const CAB = { x0: 490, x1: 790, y0: 96, y1: 516 };
const DR_Y0 = 120;
const PITCH = 49;
const DH = 44;
const DX0 = 508;
const DX1 = 772;
const drawerY = (i: number) => DR_Y0 + PITCH * i + 2;
const drawerMid = (i: number) => drawerY(i) + DH / 2;

const GATE = { x: 250, y: 196 };
const BEAM = { x0: GATE.x, y0: GATE.y + 38, x1: DX0 + 4, y1: drawerMid(2) };
const beamPt = (u: number) => {
  // a cubic from the gate's mouth down and across to drawer 2
  const p0 = [BEAM.x0, BEAM.y0];
  const p1 = [BEAM.x0, BEAM.y0 + 70];
  const p2 = [BEAM.x0 + 120, BEAM.y1];
  const p3 = [BEAM.x1, BEAM.y1];
  const m = 1 - u;
  const a = m * m * m;
  const b = 3 * m * m * u;
  const c = 3 * m * u * u;
  const d = u * u * u;
  return { x: a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], y: a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1] };
};
const BEAM_D = `M${BEAM.x0},${BEAM.y0} C${BEAM.x0},${BEAM.y0 + 70} ${BEAM.x0 + 120},${BEAM.y1} ${BEAM.x1},${BEAM.y1}`;
const BEAM_LEN = 420;

/** The cabinet slices into four boxes of two drawers; box 1 (drawers 2, 3) is then copied three times. */
const SLICE = [0, 1, 2, 3].map((j) => ({ x: 640, y: DR_Y0 + 98 * j + 47 }));
const BOX_AT = [
  { x: 250, y: 262 },
  { x: 535, y: 262 },
  { x: 250, y: 372 },
  { x: 535, y: 372 },
];
const BOX_K = 0.85;
const COPY_AT = [
  { x: 985, y: 250 },
  { x: 985, y: 350 },
  { x: 985, y: 450 },
];

// the flood: falling keys and incoming requests
const rnd = mulberry32(1442);
const RAIN = Array.from({ length: 64 }, () => ({ x: 520 + rnd() * 240, sp: 0.6 + rnd() * 0.7, ph: rnd(), w: 22 + rnd() * 14 }));
const REQ = Array.from({ length: 12 }, (_, i) => {
  const left = i % 2 === 0;
  const k = Math.floor(i / 2);
  const y0 = 150 + k * 62 + rnd() * 20;
  const y1 = 180 + k * 52;
  return { x0: left ? 44 : 1236, y0, x1: left ? CAB.x0 - 14 : 935, y1, ph: rnd() };
});

// the few keys sitting in drawers once the table is in use (grey = other keys)
const FEW: Array<{ drawer: number; x: number }> = [
  { drawer: 0, x: 620 },
  { drawer: 3, x: 660 },
  { drawer: 5, x: 600 },
  { drawer: 6, x: 700 },
  { drawer: 7, x: 640 },
];

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 640, y: 330, k: 1.05 }, { at: T.ds + 1.2, dur: 5, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: T.e1 + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 640, y: 340, k: 1.04 }, { at: T.fills, dur: 6, ease: ease.move });
  tl.tween(cam, { x: 640, y: 360, k: 1 }, { at: T.splits, dur: 1.4, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────

function GreyChip({ x, y, w = 54, text, opacity = 1 }: { x: number; y: number; w?: number; text?: string; opacity?: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <rect x={-w / 2} y={-14} width={w} height={28} rx={9} fill="#8794aa" />
      <rect x={-w / 2 + 3} y={-12} width={w - 6} height={8} rx={4} fill="#ffffff" opacity={0.22} />
      {text && (
        <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} fill="#141925">
          {text}
        </text>
      )}
    </g>
  );
}

function Magnifier({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <circle r={38} fill="#ffffff" opacity={0.08} />
      <circle r={38} fill="none" stroke={INK} strokeWidth={5} />
      <line x1={27} y1={27} x2={52} y2={52} stroke={INK} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
}

// ───────────────────────── render ─────────────────────────

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── the cabinet's life and moods
  const appear = ramp(t, 0, 0.9, backOut);
  const reveal = ramp(t, T.ds, 1.2);
  const lightUp = (i: number) => ramp(t, T.hash + i * 0.12, 0.35);
  const shakeAmt = ramp(t, T.millions, 1) * (1 - ramp(t, T.e6 - 0.5, 1)) * 1 + ramp(t, T.spof, 0.2) * (1 - ramp(t, T.spof + 0.6, 0.6)) * 3;
  const shx = shakeAmt * (Math.sin(t * 41) * 2.4 + Math.sin(t * 27) * 1.6);
  const shy = shakeAmt * Math.sin(t * 33) * 1.4;
  const red = ramp(t, T.spof, 0.7) * (1 - ramp(t, T.splits, 1));
  const crack = ramp(t, T.spof + 0.15, 0.9, (u) => u) * (1 - ramp(t, T.splits, 1));
  const dark = ramp(t, T.dies, 1) * (1 - ramp(t, T.splits, 1));
  const fall = ramp(t, T.dies + 0.2, 1.4, (u) => u * u);
  const restored = ramp(t, T.splits + 0.4, 0.8);
  const split = ramp(t, T.part, 1.3);
  const swell = ramp(t, T.too, 0.9) * (1 - ramp(t, T.part, 0.6));
  const vanish = Math.max(0, Math.sin(Math.PI * span(t, T.vanish, T.vanish + 1.1))) * (t < T.rep ? 1 : 0);
  const rep = ramp(t, T.rep, 1.1);
  const firstOn = ramp(t, T.first, 0.7);

  // ── what is in the drawers
  const chip42 = ramp(t, T.b2, 1.0);
  const open = ramp(t, T.bucket, 0.8) * (1 - ramp(t, T.l4, 0.8));
  const fewIn = (i: number) => ramp(t, T.small + i * 0.18, 0.4, backOut);
  const fill = ramp(t, T.millions + 0.6, T.entire - T.millions + 0.4, (u) => u);
  const preFall = 1 - fall; // contents before the crash
  const back = restored; // contents after the restore
  const dropY = fall * (1 - back) * 300;

  // ── memory bar
  const mem = ramp(t, T.fills, 1.8, (u) => u) ;
  const memOp = win(t, T.fills - 0.1, T.dies + 0.4, 0.3, 0.8) ;

  const life = Math.sin(t * 1.3);
  const bob = (j: number) => split * Math.sin(t * 1.1 + j * 1.7) * 3;

  // a drawer front with its contents
  const drawer = (i: number, dx = 0): ReactNode => {
    const y = drawerY(i);
    const lit = lightUp(i);
    const isBucket = i === 2;
    const glow2 = isBucket ? ramp(t, T.b2, 0.4) * (1 - ramp(t, T.e3, 1)) : 0;
    const fillC = mix('#141b2b', '#1d3644', lit);
    const contents: ReactNode[] = [];
    // drawer 2: key 10 (example) and user:42
    if (isBucket) {
      const tenOp = Math.max(ramp(t, T.bucket + 0.3, 0.5) * preFall, back);
      if (tenOp > 0) contents.push(<GreyChip key="ten" x={598} y={DH / 2 + dropY} w={50} text={split > 0.5 ? undefined : '10'} opacity={tenOp} />);
    }
    FEW.forEach((f, k) => {
      if (f.drawer !== i) return;
      const op = Math.max(fewIn(k) * preFall, back);
      if (op > 0) contents.push(<GreyChip key={`f${k}`} x={f.x} y={DH / 2 + dropY} opacity={op} />);
    });
    // the flood: extra keys overflow out of every drawer
    const extra = Math.min(9, Math.floor(fill * 9 + ((i * 3) % 4) * 0.25 * fill));
    for (let k = 0; k < extra; k++) {
      const x = 576 + k * 22 + (i % 2) * 4;
      const fy = fall * (260 + ((i * 7 + k * 13) % 9) * 30);
      contents.push(
        <GreyChip key={`x${k}`} x={x} y={DH / 2 + fy} w={20} opacity={preFall * (1 - dark * 0.3)} />,
      );
    }
    return (
      <g key={i} transform={`translate(${dx},${y})`}>
        {glow2 > 0 && <rect x={DX0 - 8} y={-6} width={DX1 - DX0 + 16} height={DH + 12} rx={10} fill={KEY} opacity={0.18 * glow2} />}
        <rect x={DX0} y={0} width={DX1 - DX0} height={DH} rx={7} fill={fillC} stroke={mix('#33415c', '#5fd0d0', lit * 0.8 + glow2 * 0.2)} strokeWidth={2} />
        <rect x={DX0 + 4} y={3} width={DX1 - DX0 - 8} height={10} rx={5} fill="#ffffff" opacity={0.05 + lit * 0.04} />
        <text x={DX0 + 22} y={DH / 2 + 10} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={mix('#56627a', INK, lit)}>
          {i}
        </text>
        <line x1={DX0 + 40} y1={6} x2={DX0 + 40} y2={DH - 6} stroke="#33415c" strokeWidth={2} />
        {contents}
        {isBucket && chip42 >= 1 && (
          <g transform={`translate(${716},${DH / 2 + dropY})`} opacity={Math.max(preFall, back)}>
            <KeyChip x={0} y={0} scale={0.85} text={split > 0.5 ? '       ' : 'user:42'} />
          </g>
        )}
      </g>
    );
  };

  // ── the gate, the beam and the formula
  const gateOp = win(t, T.hf, T.e3 + 0.2, 0.5, 0.6);
  const chipDrop = ramp(t, T.key, 0.9, backOut);
  const chipRoute = ramp(t, T.b2, 1.0);
  const formOp = ramp(t, T.mod, 0.4) * (1 - ramp(t, T.e3 + 0.2, 0.6));
  const has42 = t >= T.ft;
  const eq2 = ramp(t, T.b2, 0.35);
  const beamDraw = ramp(t, T.b2, 0.6, (u) => u);
  const beamOp = win(t, T.b2, T.e3 + 0.2, 0.2, 0.6) * (0.55 + 0.45 * ramp(t, T.oneHash, 0.3) * (1 - ramp(t, T.oneHash + 1, 0.5)));
  const probe = ramp(t, T.oneHash, 1.0);
  const probeOp = win(t, T.reads, T.bucket + 0.1, 0.4, 0.3);
  // chip route: drop above the gate, then down through it and along the beam into drawer 2
  let chipX = GATE.x;
  let chipY = lerp(-40, GATE.y - 62, chipDrop);
  if (chipRoute > 0) {
    const u = chipRoute;
    if (u < 0.25) {
      chipY = lerp(GATE.y - 62, BEAM.y0, u / 0.25);
    } else {
      const p = beamPt((u - 0.25) / 0.75);
      chipX = lerp(p.x, 716, span(u, 0.85, 1));
      chipY = p.y;
    }
  }
  const chipFlightOp = chipRoute < 1 && t >= T.key ? 1 : 0;
  let probeX = GATE.x;
  let probeY = GATE.y - 62;
  if (probe > 0) {
    if (probe < 0.25) probeY = lerp(GATE.y - 62, BEAM.y0, probe / 0.25);
    else {
      const p = beamPt((probe - 0.25) / 0.75);
      probeX = p.x;
      probeY = p.y;
    }
  }

  // drawer 2 slides out to the right to show its short list
  const openDx = open * 300;
  const magOp = win(t, T.search - 0.1, T.e3, 0.3, 0.5);
  const magX = lerp(598, 716, ramp(t, T.search + 0.45, 0.5)) + openDx;
  const magY = drawerMid(2);
  const tenLabel = win(t, T.bucket + 0.5, T.e3, 0.4, 0.5);

  // ── L0: put / get
  const pairIn = ramp(t, 0.1, 0.8);
  const putMove = ramp(t, T.put, 1.1);
  const pairX = lerp(lerp(-80, 170, pairIn), 600, putMove);
  const pairOp = pairIn * (1 - ramp(t, T.put + 0.8, 0.35));
  const getMove = ramp(t, T.get, 1.1);
  const getOp = ramp(t, T.get, 0.3) * (1 - ramp(t, T.e0 + 0.2, 0.5));
  const getX = lerp(700, 1010, getMove);
  const putLbl = win(t, T.put, T.e0 + 0.2, 0.4, 0.5);
  const getLbl = win(t, T.get, T.e0 + 0.2, 0.4, 0.5);

  // ── titles over the cabinet, one at a time
  const titles: Array<[string, number, number, string, number]> = [
    ['key-value store', T.kv, T.hash, INK, 36],
    ['hash table', T.hash, T.millions - 0.3, INK, 36],
    ['all keys, one machine', T.entire, T.worse + 0.8, INK, 36],
    ['single point of failure', T.spof, T.e7 + 0.3, BAD, 38],
  ];
  const titleY = 76;

  // ── the split
  const boxXf = (j: number) => {
    const a = SLICE[j];
    const b = BOX_AT[j];
    const k = lerp(1, BOX_K, split);
    const x = lerp(a.x, b.x, split);
    const y = lerp(a.y, b.y, split) + bob(j);
    return `translate(${x},${y}) scale(${k}) translate(${-a.x},${-a.y})`;
  };
  const sliceFrame = (j: number, op: number) => (
    <rect x={CAB.x0 + 4} y={SLICE[j].y - 50} width={CAB.x1 - CAB.x0 - 8} height={100} rx={14} fill="#16203a" stroke="#7fa7d9" strokeWidth={2.5} opacity={op} />
  );

  const body = 1 - ramp(t, T.part, 0.35);
  const cabFill = mix(mix('#18223a', '#4a1c26', red * 0.8), '#07090e', dark * 0.85);
  const rim = mix(mix('#7fa7d9', BAD, red), '#2a2f3a', dark * 0.7);

  // ── final words
  const partLbl = win(t, T.part, T.answers, 0.5, 0.4);
  const repLbl = win(t, T.rep, T.answers, 0.5, 0.4);
  const partBig = ramp(t, T.answers, 0.6);
  const repBig = ramp(t, T.answers + 0.4, 0.6);
  const tag = ramp(t, T.price, 0.6, backOut);

  return (
    <Camera {...s.get(scene.cam)}>
      <Pool x={640} y={330} rx={560} ry={300} color={red > 0.3 ? BAD : '#5b7fb5'} opacity={appear * (1 - split * 0.4)} />

      {/* memory bar on the cabinet's left side */}
      {memOp > 0 && (
        <g opacity={memOp} transform={`translate(${shx},${shy})`}>
          <rect x={436} y={CAB.y0 + 20} width={30} height={CAB.y1 - CAB.y0 - 30} rx={10} fill="#0d1422" stroke="#4a5a78" strokeWidth={2} />
          <rect
            x={440}
            y={CAB.y1 - 14 - (CAB.y1 - CAB.y0 - 38) * mem}
            width={22}
            height={(CAB.y1 - CAB.y0 - 38) * mem}
            rx={7}
            fill={mix('#7fa7d9', BAD, span(mem, 0.6, 1))}
          />
          <Label x={420} y={320} anchor="end" color={mem >= 1 ? BAD : INK} size={30}>
            {mem >= 1 ? 'memory: full' : 'memory'}
          </Label>
        </g>
      )}

      {/* the cabinet */}
      <g transform={`translate(${shx},${shy + (1 - appear) * 30}) translate(640,306) scale(${1 + swell * 0.06}) translate(-640,-306)`} opacity={Math.min(1, appear * 1.4)}>
        {body > 0 && (
          <g opacity={body}>
            <path d={`M${CAB.x1},${CAB.y0 + 14} L${CAB.x1 + 18},${CAB.y0 + 26} L${CAB.x1 + 18},${CAB.y1 + 8} L${CAB.x1},${CAB.y1}`} fill="#0b1120" stroke={rim} strokeWidth={1.5} opacity={0.9} />
            <rect x={CAB.x0} y={CAB.y0} width={CAB.x1 - CAB.x0} height={CAB.y1 - CAB.y0} rx={18} fill={cabFill} stroke={rim} strokeWidth={3} />
            <rect x={CAB.x0 + 8} y={CAB.y0 + 5} width={CAB.x1 - CAB.x0 - 16} height={8} rx={4} fill="#ffffff" opacity={0.12 * (1 - dark)} />
            {/* status lights */}
            {Array.from({ length: 6 }, (_, k) => {
              const on = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.7 + k * 0.37) + k * 2.1));
              return <circle key={k} cx={CAB.x1 - 26 - k * 16} cy={CAB.y0 + 13} r={4} fill={mix(mix(GOOD, BAD, red), '#222', dark)} opacity={on * (1 - dark * 0.9)} />;
            })}
          </g>
        )}
        {[0, 1, 2, 3].map((j) => (
          <g key={j} transform={boxXf(j)} opacity={j === 1 ? 1 - vanish * 0.85 : 1}>
            {split > 0 && sliceFrame(j, split)}
            {j === 1 ? drawer(3) : drawer(2 * j)}
            {j === 1 ? drawer(2, openDx) : drawer(2 * j + 1)}
          </g>
        ))}
        {/* the front panel, before the drawers are revealed */}
        {reveal < 1 && (
          <g>
            <clipPath id="key-value-store-1-cab">
              <rect x={CAB.x0 + 10} y={CAB.y0 + 22} width={CAB.x1 - CAB.x0 - 20} height={CAB.y1 - CAB.y0 - 32} rx={10} />
            </clipPath>
            <g clipPath="url(#key-value-store-1-cab)">
              <g transform={`translate(0,${-reveal * 420})`}>
                <rect x={CAB.x0 + 10} y={CAB.y0 + 22} width={CAB.x1 - CAB.x0 - 20} height={CAB.y1 - CAB.y0 - 32} rx={10} fill="#1a253d" stroke="#3e5478" strokeWidth={2} />
                {Array.from({ length: 22 }, (_, k) => (
                  <line key={k} x1={CAB.x0 + 40} x2={CAB.x1 - 40} y1={CAB.y0 + 60 + k * 17} y2={CAB.y0 + 60 + k * 17} stroke="#3a4d72" strokeWidth={5} strokeLinecap="round" />
                ))}
                <circle cx={640} cy={CAB.y0 + 210} r={34 + life * 3} fill="#0d1422" stroke="#9fc4ff" strokeWidth={4} opacity={0.85} />
                <circle cx={640} cy={CAB.y0 + 210} r={10} fill="#9fc4ff" opacity={0.9} />
                <rect x={CAB.x0 + 14} y={CAB.y0 + 40 + ((t * 0.22) % 1) * 360} width={CAB.x1 - CAB.x0 - 28} height={14} rx={7} fill="#9fc4ff" opacity={0.18} />
              </g>
            </g>
          </g>
        )}
        {/* the crack and the red */}
        {crack > 0 && body > 0 && (
          <path
            d={`M${CAB.x0 - 6},300 L560,284 L598,318 L650,290 L700,330 L742,306 L${CAB.x1 + 12},336`}
            fill="none"
            stroke="#ffd6dc"
            strokeWidth={5}
            strokeLinejoin="round"
            strokeDasharray={420}
            strokeDashoffset={420 * (1 - crack)}
            opacity={0.9 * (1 - dark * 0.5)}
          />
        )}
        {red > 0 && body > 0 && <rect x={CAB.x0} y={CAB.y0} width={CAB.x1 - CAB.x0} height={CAB.y1 - CAB.y0} rx={18} fill={BAD} opacity={0.16 * red * (1 - dark)} />}
        {dark > 0 && body > 0 && <rect x={CAB.x0} y={CAB.y0} width={CAB.x1 - CAB.x0} height={CAB.y1 - CAB.y0} rx={18} fill="#05070b" opacity={0.6 * dark} />}
      </g>

      {/* replicas: box 1 stamped three times */}
      {rep > 0 &&
        COPY_AT.map((c, k) => {
          const u = clamp(rep * 1.6 - k * 0.3);
          if (u <= 0) return null;
          const a = SLICE[1];
          const from = BOX_AT[1];
          const x = lerp(from.x, c.x, u);
          const y = lerp(from.y, c.y, u) + Math.sin(t * 1.1 + k * 2.2) * 3;
          const dim = 1 - firstOn * 0.45;
          return (
            <g key={k} opacity={Math.min(1, u * 2) * dim} transform={`translate(${x},${y}) scale(${BOX_K}) translate(${-a.x},${-a.y})`}>
              {sliceFrame(1, 1)}
              {drawer(2)}
              {drawer(3)}
            </g>
          );
        })}

      {/* the gate */}
      {gateOp > 0 && (
        <g opacity={gateOp}>
          <path d={`M${GATE.x - 74},${GATE.y - 34} L${GATE.x + 74},${GATE.y - 34} L${GATE.x + 34},${GATE.y + 36} L${GATE.x - 34},${GATE.y + 36} Z`} fill="#18223a" stroke="#7fa7d9" strokeWidth={3} strokeLinejoin="round" />
          <text x={GATE.x} y={GATE.y + 9} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={INK}>
            hash
          </text>
          {beamOp > 0 && (
            <path d={BEAM_D} fill="none" stroke={KEY} strokeWidth={6} strokeLinecap="round" strokeDasharray={BEAM_LEN} strokeDashoffset={BEAM_LEN * (1 - beamDraw)} opacity={beamOp} />
          )}
          {formOp > 0 && (
            <g opacity={formOp}>
              <text x={GATE.x} y={GATE.y + 108} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={46} fill={INK} stroke="rgba(6,8,14,0.85)" strokeWidth={8} paintOrder="stroke">
                <tspan fill={has42 ? KEY : INK}>{has42 ? '42' : 'key'}</tspan>
                <tspan> % 8</tspan>
                {eq2 > 0 && (
                  <tspan fill={KEY} opacity={eq2}>
                    {' = 2'}
                  </tspan>
                )}
              </text>
            </g>
          )}
        </g>
      )}

      {/* user:42 in flight, before it settles in drawer 2 */}
      {chipFlightOp > 0 && <KeyChip x={chipX} y={chipY} scale={lerp(1, 0.85, chipRoute)} />}
      {(() => {
        const op = win(t, T.ft, T.b2, 0.4, 0.3);
        if (op <= 0) return null;
        return (
          <text x={GATE.x + 66} y={GATE.y - 50} fontFamily={MONO} fontWeight={800} fontSize={34} fill={KEY} opacity={op}>
            = 42
          </text>
        );
      })()}
      {probeOp > 0 && (
        <g transform={`translate(${probeX},${probeY})`} opacity={probeOp}>
          <rect x={-62} y={-20} width={124} height={40} rx={12} fill="#0d1422" stroke={KEY} strokeWidth={3} />
          <text y={9} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={24} fill={KEY}>
            get(42)
          </text>
        </g>
      )}
      <Magnifier x={magX} y={magY} opacity={magOp} />

      {/* L0: put and get */}
      {pairOp > 0 && (
        <g opacity={pairOp}>
          <KeyChip x={pairX} y={330} />
          <CopyCard x={pairX + 108} y={330} v="v1" />
        </g>
      )}
      {getOp > 0 && <CopyCard x={getX} y={330} v="v1" opacity={getOp} trail={{ dx: 1, dy: 0, len: 60 * (1 - getMove) + 10 }} />}
      <Label x={250} y={262} size={32} font={MONO} opacity={putLbl}>
        put(key, value)
      </Label>
      <Label x={1010} y={262} size={32} font={MONO} opacity={getLbl}>
        get(key)
      </Label>
      <Label x={pairX + 54} y={392} size={22} color={DIM} opacity={pairOp}>
        an example
      </Label>

      {/* titles */}
      {titles.map(([text, a, b, color, size]) => {
        const op = win(t, a, b, 0.5, 0.4);
        return (
          <Label key={text} x={640 + shx} y={titleY} size={size} color={color} weight={700} opacity={op * Math.min(1, appear * 2)}>
            {text}
          </Label>
        );
      })}

      {/* L1: the class from the primer */}
      {(() => {
        const op = win(t, T.cls, T.e1 + 0.2, 0.5, 0.5);
        const dx = (1 - ramp(t, T.cls, 0.7)) * 40;
        if (op <= 0) return null;
        return (
          <g opacity={op} transform={`translate(${dx},0)`}>
            <line x1={CAB.x1 + 24} y1={200} x2={850} y2={200} stroke={DIM} strokeWidth={2} />
            <rect x={856} y={174} width={300} height={54} rx={10} fill="#0d1422" stroke="#5fd0d0" strokeWidth={2} />
            <text x={1006} y={210} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={28} fill="#bff2f2">
              class HashTable
            </text>
            <Label x={1006} y={266} size={24} color={DIM}>
              an example, from the primer
            </Label>
          </g>
        );
      })()}

      {/* L2–L3 labels */}
      <Label x={CAB.x1 + 40} y={430} anchor="start" size={30} opacity={win(t, T.eight, T.e3, 0.4, 0.5)}>
        8 buckets
      </Label>
      <Label x={985} y={drawerMid(2) - 52} size={28} opacity={win(t, T.search, T.e3, 0.4, 0.5)}>
        a short list to check
      </Label>
      <Label x={980} y={drawerMid(2) + 84} size={26} opacity={tenLabel}>
        10 % 8 = 2 too
      </Label>
      <Label x={980} y={drawerMid(2) + 114} size={22} color={DIM} opacity={tenLabel}>
        another key, an example
      </Label>

      {/* L4: done at small scale */}
      {(() => {
        const op = win(t, T.mem, T.traffic, 0.5, 0.5);
        if (op <= 0) return null;
        const k = ramp(t, T.mem, 0.6, backOut);
        return (
          <g opacity={op}>
            <Check x={CAB.x1 + 64} y={300} r={24} scale={k} />
            <Label x={CAB.x1 + 100} y={290} anchor="start" size={28}>
              one machine,
            </Label>
            <Label x={CAB.x1 + 100} y={326} anchor="start" size={28}>
              in memory
            </Label>
          </g>
        );
      })()}

      {/* L5: the flood */}
      {(() => {
        const rain = win(t, T.millions, T.entire - 1.2, 0.6, 0.9);
        const req = win(t, T.thousands, T.e6, 0.6, 1);
        const out: ReactNode[] = [];
        if (rain > 0)
          RAIN.forEach((r, k) => {
            const f = (t * 0.55 * r.sp + r.ph) % 1;
            const y = -30 + f * 150;
            out.push(<rect key={`r${k}`} x={r.x - r.w / 2} y={y} width={r.w} height={13} rx={5} fill="#8794aa" opacity={rain * (f < 0.85 ? 0.85 : (1 - f) / 0.15 * 0.85)} />);
          });
        if (req > 0)
          REQ.forEach((r, k) => {
            const dx = r.x1 - r.x0;
            const dy = r.y1 - r.y0;
            const l = Math.hypot(dx, dy);
            const ux = dx / l;
            const uy = dy / l;
            out.push(
              <g key={`q${k}`} opacity={req * 0.85}>
                <line x1={r.x0} y1={r.y0} x2={r.x1 - ux * 12} y2={r.y1 - uy * 12} stroke="#c7d6ee" strokeWidth={3} strokeDasharray="10 16" strokeDashoffset={-t * 90 - r.ph * 26} />
                <path d={`M${r.x1},${r.y1} L${r.x1 - ux * 16 - uy * 8},${r.y1 - uy * 16 + ux * 8} L${r.x1 - ux * 16 + uy * 8},${r.y1 - uy * 16 - ux * 8} Z`} fill="#c7d6ee" />
              </g>,
            );
          });
        return (
          <g>
            {out}
            <Label x={CAB.x1 + 40} y={78} anchor="start" size={28} opacity={win(t, T.millions, T.e5 + 0.1, 0.4, 0.5)}>
              millions of keys
            </Label>
            <Label x={1010} y={480} size={28} opacity={win(t, T.thousands, T.e5 + 0.1, 0.4, 0.5)}>
              thousands of requests a second
            </Label>
          </g>
        );
      })()}

      {/* L8–L9: the two answers */}
      <Label x={395} y={168} size={30} opacity={partLbl}>
        too much data: partition
      </Label>
      <Label x={985} y={186} size={30} opacity={repLbl}>
        a machine can vanish: replicate
      </Label>
      {partBig > 0 && (
        <g>
          <Label x={395} y={168} size={46} weight={800} color={mix(INK, '#ffffff', firstOn)} opacity={partBig}>
            1. partition
          </Label>
          {firstOn > 0 && (
            <g opacity={firstOn} transform={`translate(${(1 - firstOn) * -30 + Math.sin(t * 3) * 4},0)`}>
              <path d="M150,154 L216,154" stroke={INK}strokeWidth={9} strokeLinecap="round" />
              <path d="M214,138 L240,154 L214,170 Z" fill={INK} />
            </g>
          )}
        </g>
      )}
      {repBig > 0 && (
        <g opacity={repBig * (1 - firstOn * 0.45)}>
          <Label x={985} y={186} size={46} weight={800}>
            2. replicate
          </Label>
          {tag > 0 && (
            <g transform={`translate(1165,${170 + Math.sin(t * 2) * 3}) rotate(${10 + Math.sin(t * 1.6) * 4}) scale(${tag})`}>
              <path d="M-8,-18 L56,-18 L56,18 L-8,18 L-26,0 Z" fill="#0d1422" stroke={DIM} strokeWidth={2.5} strokeLinejoin="round" />
              <circle cx={-12} cy={0} r={4} fill={DIM} />
              <text x={24} y={7} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill={INK}>
                price
              </text>
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
