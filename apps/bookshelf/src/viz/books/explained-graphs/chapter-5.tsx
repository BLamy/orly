// Graph Learning, chapter 5: the graph as a drum. Its Laplacian is the instrument; the flat mode says nothing; the
// second mode, found by power iteration, swings community B up and A down, so the signs find the split, the bridge
// nodes sit nearest zero, λ₂ = 0.24 falls to 0 when the bridge is cut, and the nodes line up by their value.
import { MathLabel, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  ADJ,
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  BRIDGE,
  CORAL,
  CORAL_LIT,
  CastDefs,
  DEG,
  DIM,
  Disc,
  EDGE,
  EDGES,
  GPOS,
  INK,
  Label,
  N,
  Pool,
  blip,
  clamp01,
  lerp,
  mix,
  rgba,
  span,
  ui,
  win,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;
const UID = 'explained-graphs-5';
type P = [number, number];

// ── the example's own computation: power iteration for the second Laplacian mode ─────────────────────────────────
const L: number[][] = ADJ.map((row, i) => row.map((v, j) => (i === j ? DEG[i] : -v)));
const mulL = (v: number[]) => L.map((row) => row.reduce((a, l, j) => a + l * v[j], 0));
const ITER = 60;
const V: number[][] = (() => {
  const r = mulberry32(5);
  let v = Array.from({ length: N }, () => r() * 2 - 1);
  const out: number[][] = [];
  const norm = (x: number[]) => {
    const m = x.reduce((a, b) => a + b, 0) / N;
    const y = x.map((q) => q - m); // keep it away from the flat mode
    const s = Math.max(...y.map(Math.abs));
    return y.map((q) => q / s);
  };
  v = norm(v);
  out.push(v);
  for (let k = 1; k <= ITER; k++) {
    const lv = mulL(v);
    v = norm(v.map((q, i) => 8 * q - lv[i])); // (8I − L) v: the second mode is its largest non-flat one
    out.push(v);
  }
  const sign = out[ITER][9] > 0 ? 1 : -1;
  return out.map((x) => x.map((q) => q * sign));
})();
const VF = V[ITER]; // shape of the Fiedler vector, largest entry ±1
const unitLen = Math.hypot(...VF);
const FIED = VF.map((q) => q / unitLen); // unit length: node 4 ≈ −0.16, node 5 ≈ 0.22
const LAMBDA2 = mulL(FIED)[9] / FIED[9]; // 0.2422

// ── when ───────────────────────────────────────────────────────────────────
const tSecondWay = voice.on(0, 'second way');
const tStrike = voice.on(0, 'drum');
const tVibrates = voice.on(0, 'listen');
const tLap = voice.on(1, 'laplacian');
const tDiag = voice.on(1, 'degree on the diagonal');
const tMinus = voice.on(1, 'minus one');
const tDisagree = voice.on(1, 'measures');
const tHeight = voice.on(2, 'assigns a height');
const tLazy = voice.on(2, 'laziest');
const tEvenly = voice.on(2, 'lifts the whole graph');
const tZero = voice.on(2, 'zero disagreement');
const tNothing = voice.on(2, 'tells us nothing');
const tSecondMode = voice.at(3);
const tPower = voice.on(3, 'power iteration');
const tSwing = voice.on(3, 'one community swings');
const tCheapest = voice.on(3, 'cheapest');
const tSigns = voice.at(4);
const tNeg = voice.on(4, 'all five of one side');
const tPos = voice.on(4, 'all five of the other');
const tNobody = voice.on(4, 'nobody told it');
const tTouching = voice.on(5, 'two nodes touching');
const tNearest = voice.on(5, 'nearest to zero');
const tFence = voice.on(5, 'fence-sitters');
const tPitch = voice.on(6, 'pitch');
const tTwoFour = voice.on(6, 'zero point two four');
const tAlg = voice.on(6, 'algebraic connectivity');
const tCut = voice.on(6, 'cut the bridge');
const tExactly = voice.on(6, 'exactly zero');
const tLine = voice.at(7);
const tSeparate = voice.on(7, 'communities separate');
const tMiddle = voice.on(7, 'bridge in the middle');
const tSpectral = voice.on(7, 'spectral clustering');
const tSettling = voice.on(8, 'settling before');
const tRounds = voice.on(8, 'averaging');
const tTuned = voice.on(8, 'the same idea');
const tMatrix = voice.on(9, 'one matrix');
const tMessages = voice.on(9, 'messages');
const tDepth = voice.on(9, 'the depth');
const tTasks = voice.on(9, 'the tasks');
const tSpectrum = voice.on(9, 'the spectrum');

// ── the drum ───────────────────────────────────────────────────────────────
interface Cam {
  cx: number;
  cy: number;
  s: number;
  tilt: number; // 0 flat (top-down) … 1 perspective
  yaw: number;
}
const TILT = (58 * Math.PI) / 180;
function proj(gx: number, gy: number, z: number, c: Cam): [number, number, number] {
  const X = gx * c.s;
  const Y = gy * c.s;
  const Z = z * c.s;
  const ca = Math.cos(c.yaw);
  const sa = Math.sin(c.yaw);
  const x1 = X * ca - Y * sa;
  const y1 = X * sa + Y * ca;
  const th = TILT * c.tilt;
  const yS = y1 * Math.cos(th) - Z * Math.sin(th);
  const depth = y1 * Math.sin(th) + Z * Math.cos(th);
  const f = 1500 / (1500 - depth * 0.6 * c.tilt + 0.0001);
  return [c.cx + x1 * f, c.cy + yS * f, depth];
}
const DRUM_C: P = [-0.02, 0.03];
const DRUM_R: P = [1.06, 0.64];
const ringPts = (z: number, c: Cam, rs = 1, from = 0, to = Math.PI * 2, n = 72) =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / n;
    const p = proj(DRUM_C[0] + Math.cos(a) * DRUM_R[0] * rs, DRUM_C[1] + Math.sin(a) * DRUM_R[1] * rs, z, c);
    return `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  });

// made-up heights for "a mode assigns a height to every node" (a sketch)
const SKETCH = [0.6, -0.3, 0.9, -0.7, 0.2, 0.8, -0.5, 0.4, -0.9, 0.1];
const AMP = 0.3;
const OMEGA = (Math.PI * 2) / 2.2;
const STRIKE: P = [-0.55, 0.0];

function heights(T: number): number[] {
  const h = Array(N).fill(0) as number[];
  // the strike: ripples outward
  const tS = tStrike + 0.25;
  if (T > tS && T < tLap + 1.5) {
    const dt = T - tS;
    const fade = Math.exp(-dt / 1.7) * (1 - win(T, tLap, 1.2));
    for (let i = 0; i < N; i++) {
      const r = Math.hypot(GPOS[i][0] - STRIKE[0], GPOS[i][1] - STRIKE[1]);
      const front = clamp01((dt * 0.9 - r) * 4);
      h[i] += 0.12 * Math.sin(r * 12 - dt * 9) * fade * front;
    }
  }
  // disagreement: one node lifted
  h[0] += 0.24 * span(T, tDisagree, tHeight - 0.2, 0.7, 0.6);
  // a height for every node, then the flat mode, then flat again
  const sk = span(T, tHeight, tEvenly, 0.8, 1.0);
  const flat = span(T, tEvenly, tSecondMode + 0.2, 1.0, 0.9);
  for (let i = 0; i < N; i++) h[i] += 0.22 * SKETCH[i] * sk + 0.2 * flat;
  // power iteration, then the mode
  if (T > tPower) {
    const kk = Math.min(ITER, Math.floor(ITER * Math.pow(clamp01((T - tPower) / 1.8), 1.6)));
    const iterU = win(T, tPower, 0.5);
    let shape = V[kk];
    const osc1 = T > tSwing ? lerp(Math.cos(OMEGA * (T - tSwing)), 1, win(T, tSigns, 1.0, ease.move)) : 1;
    const osc2 = T > tPitch ? lerp(Math.cos(OMEGA * (T - tPitch)), 1, win(T, tCut, 0.6, ease.move)) : 1;
    const toLine = 1 - win(T, tLine, 1.2, ease.move);
    if (kk >= ITER) shape = VF;
    for (let i = 0; i < N; i++) h[i] += AMP * shape[i] * iterU * osc1 * (T > tPitch ? osc2 : 1) * toLine;
  }
  return h;
}

// ── the sorted line ───────────────────────────────────────────────────────
const LINE_Y = 392;
const LX = (v: number) => 640 + v * 1300;
const STACK: number[] = (() => {
  // nodes with the same value stack upward
  const st = Array(N).fill(0) as number[];
  const order = [...Array(N).keys()].sort((a, b) => FIED[a] - FIED[b]);
  for (let a = 0; a < order.length; a++) {
    let row = 0;
    for (let b = 0; b < a; b++) if (Math.abs(LX(FIED[order[b]]) - LX(FIED[order[a]])) < 30) row++;
    st[order[a]] = row;
  }
  return st;
})();

// ── the matrix ──────────────────────────────────────────────────────────────
const MX = 808;
const MY = 136;
const MP = 38;
const MC = 33;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const h = heights(T);

  // camera
  const tiltU = win(T, tSecondWay, 1.6, ease.move) * (1 - win(T, tLine, 1.2, ease.move));
  const side = span(T, tLap - 0.3, tHeight - 0.4, 1.2, 1.2);
  const right = win(T, tHeight - 0.4, 1.2, ease.move);
  const cam: Cam = {
    cx: lerp(lerp(640, 380, side), 520, right * (1 - side)),
    cy: lerp(lerp(330, 340, side), 340, right),
    s: lerp(lerp(490, 300, side), 435, right * (1 - side)),
    tilt: tiltU,
    yaw: 0.1 * Math.sin(T * 0.21) * tiltU,
  };
  const drumO = 1 - win(T, tLine + 0.3, 1.0);
  const toLine = win(T, tLine, 1.6, ease.move);
  const toEnd = win(T, tMatrix - 0.6, 1.4, ease.move);
  const cut = win(T, tCut, 0.8, ease.move) * (1 - win(T, tLine - 0.4, 0.8, ease.move));
  const shift = (i: number) => (i < 5 ? -1 : 1) * 26 * cut;

  // where each node is drawn
  const ENDP = { cx: 640, cy: 228, s: 330 };
  const node = (i: number): [number, number, number, number] => {
    const g = GPOS[i];
    const p = proj(g[0], g[1], h[i], cam);
    const base = proj(g[0], g[1], 0, cam);
    let x = p[0] + shift(i);
    let y = p[1];
    if (toLine > 0) {
      const lx = LX(FIED[i]);
      const ly = LINE_Y - STACK[i] * 40;
      const scaled = win(T, tSettling + 0.5, 1.0, ease.move) * (1 - win(T, tRounds + 0.7, 1.0, ease.move));
      const lx2 = lerp(lx, 640 + (lx - 640) * LAMBDA2, scaled);
      x = lerp(x, lx2, toLine);
      y = lerp(y, ly, toLine);
    }
    if (toEnd > 0) {
      x = lerp(x, ENDP.cx + g[0] * ENDP.s, toEnd);
      y = lerp(y, ENDP.cy + g[1] * ENDP.s, toEnd);
    }
    return [x, y, base[0] + shift(i), base[1]];
  };
  const pts = Array.from({ length: N }, (_, i) => node(i));
  const depthOf = (i: number) => proj(GPOS[i][0], GPOS[i][1], h[i], cam)[2];
  const order = [...Array(N).keys()].sort((a, b) => depthOf(a) - depthOf(b));

  const rNode = lerp(lerp(30, 24, side), lerp(20, 24, toEnd), toLine);
  const signs = (i: number) => (i < 5 ? win(T, tNeg + i * 0.12, 0.4) : win(T, tPos + (i - 5) * 0.12, 0.4));
  const colorOf = (i: number) => mix('#c3ccdb', i < 5 ? CORAL : BLUE, signs(i));
  const fence = span(T, tTouching, D + 1, 0.5, 0.5);
  const fenceVals = span(T, tNearest, tSettling - 0.2, 0.5, 0.5);

  // matrix
  const matO = span(T, tLap, tHeight - 0.4, 0.6, 0.6);
  const diagU = win(T, tDiag, 0.9);
  const minusU = win(T, tMinus, 1.2);

  // ripples
  const tS = tStrike + 0.25;
  const ripples = T > tS && T < tS + 5 ? [0, 0.55, 1.1].map((o) => T - tS - o).filter((dt) => dt > 0) : [];

  // waveform of the pitch
  const waveO = span(T, tPitch, tLine, 0.6, 0.6);
  const flatWave = win(T, tCut, 0.8, ease.move);
  const lamO = span(T, tTwoFour, tLine + 1.0, 0.5, 0.6);
  const lamVal = lerp(LAMBDA2, 0, win(T, tExactly - 0.5, 0.9, ease.move));
  const lamShown = T > tCut ? lamVal : LAMBDA2;

  const lineO = win(T, tLine + 0.4, 0.8) * (1 - toEnd);

  return (
    <g>
      <CastDefs uid={UID} />
      <defs>
        <radialGradient id={`${UID}-skin`} cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#3a4a6e" stopOpacity={0.55} />
          <stop offset="1" stopColor="#141c30" stopOpacity={0.55} />
        </radialGradient>
        <linearGradient id={`${UID}-shell`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a4632" />
          <stop offset="1" stopColor="#2a1f16" />
        </linearGradient>
      </defs>
      <Pool uid={UID} x={cam.cx} y={cam.cy + 20} rx={cam.s * 1.3} ry={cam.s * 0.8} />

      {/* ── the drum body ── */}
      {drumO > 0.01 && (
        <g opacity={drumO}>
          {tiltU > 0.02 && (
            <polygon
              points={[...ringPts(0, cam, 1, 0, Math.PI, 48), ...ringPts(-0.2, cam, 1, Math.PI, 0, 48)].join(' ')}
              fill={`url(#${UID}-shell)`}
              opacity={tiltU}
            />
          )}
          <polygon points={ringPts(0, cam).join(' ')} fill={`url(#${UID}-skin)`} stroke={rgba('#d6c3a0', 0.75 * tiltU)} strokeWidth={3} opacity={0.35 + 0.65 * tiltU} />
          {/* ripples */}
          {ripples.map((dt, k) => {
            const rs = dt * 0.55;
            if (rs > 1) return null;
            const pr = Array.from({ length: 49 }, (_, q) => {
              const a = (Math.PI * 2 * q) / 48;
              const gx = STRIKE[0] + Math.cos(a) * rs * 1.6;
              const gy = STRIKE[1] + Math.sin(a) * rs * 0.95;
              // keep it on the skin
              const ex = (gx - DRUM_C[0]) / DRUM_R[0];
              const ey = (gy - DRUM_C[1]) / DRUM_R[1];
              const m = Math.hypot(ex, ey);
              const sc = m > 0.98 ? 0.98 / m : 1;
              const p = proj(DRUM_C[0] + ex * sc * DRUM_R[0], DRUM_C[1] + ey * sc * DRUM_R[1], 0, cam);
              return `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
            });
            return <polyline key={k} points={pr.join(' ')} fill="none" stroke="#e8dcc0" strokeWidth={2.5} opacity={(1 - rs) * 0.7} />;
          })}
          {/* the mallet */}
          {span(T, tStrike - 0.7, tStrike + 1.2, 0.4, 0.5) > 0.01 &&
            (() => {
              const o = span(T, tStrike - 0.7, tStrike + 1.2, 0.4, 0.5);
              const hit = proj(STRIKE[0], STRIKE[1], 0, cam);
              const dip = T < tS ? clamp01((T - (tStrike - 0.7)) / 0.95) : 1 - clamp01((T - tS) / 0.6);
              const hy = hit[1] - 18 - (1 - ease.move(dip)) * 120;
              const hx = hit[0] - (1 - ease.move(dip)) * 40;
              return (
                <g opacity={o}>
                  <line x1={hx} y1={hy} x2={hx + 160} y2={hy - 150} stroke="#c9a77a" strokeWidth={9} strokeLinecap="round" />
                  <circle cx={hx} cy={hy} r={20} fill="#efe6d4" />
                  <circle cx={hx - 6} cy={hy - 6} r={7} fill="#ffffff" opacity={0.7} />
                </g>
              );
            })()}
        </g>
      )}

      {/* ── stems and shadows ── */}
      {drumO > 0.01 && tiltU > 0.02 && toLine < 0.99 &&
        order.map((i) => {
          const [x, y, bx, by] = pts[i];
          const up = h[i] >= 0;
          return (
            <g key={`st${i}`} opacity={drumO * tiltU * (1 - toLine)}>
              <ellipse cx={bx} cy={by} rx={rNode * 0.9} ry={rNode * 0.38} fill="#000" opacity={0.35} />
              {Math.abs(h[i]) > 0.01 && <line x1={bx} y1={by} x2={x} y2={y} stroke={up ? mix('#c3ccdb', BLUE_LIT, signs(i)) : mix('#c3ccdb', CORAL_LIT, signs(i))} strokeWidth={4} opacity={0.75} />}
            </g>
          );
        })}

      {/* ── edges: springs that glow with their stretch ── */}
      {EDGES.map(([a, b], k) => {
        const isB = k === BRIDGE;
        const A = pts[a];
        const B = pts[b];
        const stretch = clamp01(Math.abs(h[a] - h[b]) / 0.25) * (1 - toLine);
        const col = isB ? AMBER : mix(EDGE, '#ffe2a8', stretch);
        if (toLine > 0.01 && toEnd < 0.99) {
          // arcs under the sorted line
          const dx = Math.abs(B[0] - A[0]);
          const mx = (A[0] + B[0]) / 2;
          const my = Math.max(A[1], B[1]) + 20 + dx * 0.32;
          const ox = lerp(A[0], B[0], 0.5);
          const oy = (A[1] + B[1]) / 2;
          const qx = lerp(ox, mx, toLine * (1 - toEnd));
          const qy = lerp(oy, my, toLine * (1 - toEnd));
          return (
            <g key={k}>
              {isB && <path d={`M ${A[0]} ${A[1]} Q ${qx} ${qy} ${B[0]} ${B[1]}`} fill="none" stroke={AMBER} strokeWidth={14} opacity={0.18} />}
              <path d={`M ${A[0]} ${A[1]} Q ${qx} ${qy} ${B[0]} ${B[1]}`} fill="none" stroke={col} strokeWidth={isB ? 5 : 2.5} opacity={isB ? 0.95 : 0.6} />
            </g>
          );
        }
        if (isB && cut > 0.01) {
          // the cut bridge: two stubs pulling back
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2;
          const g = 0.5 - 0.35 * cut;
          return (
            <g key={k}>
              <line x1={A[0]} y1={A[1]} x2={lerp(A[0], mx, g * 2)} y2={lerp(A[1], my, g * 2)} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
              <line x1={B[0]} y1={B[1]} x2={lerp(B[0], mx, g * 2)} y2={lerp(B[1], my, g * 2)} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g key={k}>
            {(isB || stretch > 0.05) && <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={isB ? AMBER : '#ffe2a8'} strokeWidth={isB ? 16 : 10} opacity={isB ? 0.16 : 0.25 * stretch} strokeLinecap="round" />}
            <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={col} strokeWidth={isB ? 6 : 3 + 2 * stretch} strokeLinecap="round" opacity={0.85} />
          </g>
        );
      })}

      {/* scissors at the cut */}
      {span(T, tCut, tLine - 0.3, 0.3, 0.5) > 0.01 &&
        (() => {
          const A = pts[4];
          const B = pts[5];
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2 - 46;
          const o = span(T, tCut, tLine - 0.3, 0.3, 0.5);
          const open = 0.35 * Math.abs(Math.sin((T - tCut) * 6)) * (1 - win(T, tCut + 0.8, 0.3));
          return (
            <g opacity={o} transform={`translate(${mx}, ${my})`}>
              {[1, -1].map((sg) => (
                <g key={sg} transform={`rotate(${sg * (12 + open * 40)})`}>
                  <line x1={0} y1={0} x2={0} y2={34} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                  <circle cx={sg * 9} cy={-14} r={9} fill="none" stroke={INK} strokeWidth={3.5} />
                </g>
              ))}
            </g>
          );
        })()}

      {/* the zero line under the sorted nodes */}
      {lineO > 0.01 && (
        <g opacity={lineO}>
          <line x1={110} y1={LINE_Y + rNode + 8} x2={1170} y2={LINE_Y + rNode + 8} stroke="#a9b8d8" strokeWidth={2.5} />
          <line x1={640} y1={LINE_Y + rNode - 6} x2={640} y2={LINE_Y + rNode + 22} stroke="#ffffff" strokeWidth={3} />
          <Label x={640} y={LINE_Y + rNode + 50} size={26} weight={700}>
            0
          </Label>
          <Label x={130} y={LINE_Y + rNode + 50} size={26} color={CORAL_LIT} anchor="start" opacity={win(T, tSeparate, 0.5)}>
            community A
          </Label>
          <Label x={1150} y={LINE_Y + rNode + 50} size={26} color={BLUE_LIT} anchor="end" opacity={win(T, tSeparate, 0.5)}>
            community B
          </Label>
        </g>
      )}

      {/* ── nodes, back to front ── */}
      {order.map((i) => {
        const [x, y] = pts[i];
        const isF = i === 4 || i === 5;
        return (
          <g key={i}>
            {isF && fence > 0.01 && <circle cx={x} cy={y} r={rNode + 9} fill="none" stroke={AMBER} strokeWidth={3.5} opacity={fence} />}
            <Disc uid={UID} x={x} y={y} r={rNode} fill={colorOf(i)} label={side > 0.5 ? undefined : String(i)} labelColor={signs(i) > 0.5 ? '#ffffff' : '#1a2132'} glow={blip(T, tNeg + i * 0.12, 0.8) * (i < 5 ? 1 : 0) + blip(T, tPos + (i - 5) * 0.12, 0.8) * (i >= 5 ? 1 : 0)} glowColor={colorOf(i)} />
            {/* sign badges */}
            {signs(i) > 0.01 && toLine < 0.5 && (
              <g opacity={signs(i) * (1 - win(T, tTouching, 0.5)) * (1 - toLine * 2)}>
                <circle cx={x + rNode * 0.95} cy={y - rNode * 0.95} r={13} fill={i < 5 ? CORAL : BLUE} stroke="#0b1020" strokeWidth={2} />
                <line x1={x + rNode * 0.95 - 6} y1={y - rNode * 0.95} x2={x + rNode * 0.95 + 6} y2={y - rNode * 0.95} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
                {i >= 5 && <line x1={x + rNode * 0.95} y1={y - rNode * 0.95 - 6} x2={x + rNode * 0.95} y2={y - rNode * 0.95 + 6} stroke="#fff" strokeWidth={3} strokeLinecap="round" />}
              </g>
            )}
          </g>
        );
      })}

      {/* hop by hop: a walker */}
      {T < tSecondWay + 0.6 &&
        (() => {
          const path = [1, 0, 4, 5, 6, 8, 9, 5];
          const u = clamp01(T / (tSecondWay - 0.2)) * (path.length - 1);
          const k = Math.min(path.length - 2, Math.floor(u));
          const f = ease.move(clamp01(u - k));
          const A = pts[path[k]];
          const B = pts[path[k + 1]];
          const o = 1 - win(T, tSecondWay, 0.5);
          return (
            <g opacity={o}>
              <circle cx={lerp(A[0], B[0], f)} cy={lerp(A[1], B[1], f) - Math.sin(Math.PI * f) * 34} r={11} fill="#ffffff" />
              <circle cx={lerp(A[0], B[0], f)} cy={lerp(A[1], B[1], f) - Math.sin(Math.PI * f) * 34} r={22} fill="#ffffff" opacity={0.2} />
            </g>
          );
        })()}

      {/* fence-sitter values */}
      {fenceVals > 0.01 && (
        <g opacity={fenceVals * (1 - toEnd)}>
          <Label x={pts[4][0] - 10} y={pts[4][1] + rNode + 42} size={30} weight={700} color={CORAL_LIT}>
            {FIED[4].toFixed(2).replace('-', '−')}
          </Label>
          <Label x={pts[5][0] + 10} y={pts[5][1] + rNode + 42} size={30} weight={700} color={BLUE_LIT}>
            {FIED[5].toFixed(2)}
          </Label>
        </g>
      )}
      <Label x={640} y={76} size={32} color={AMBER_LIT} opacity={span(T, tFence, tPitch - 0.2, 0.5, 0.5)}>
        fence-sitters: closest to 0
      </Label>

      {/* ── the Laplacian ── */}
      {matO > 0.01 && (
        <g opacity={matO}>
          {ADJ.map((row, i) =>
            row.map((v, j) => {
              const isD = i === j;
              const on = isD ? diagU * clamp01(diagU * 12 - i) : v ? minusU : 1;
              const fill = isD ? mix('#273049', AMBER, 0.55 * on) : v ? mix('#273049', '#5a6787', on) : '#1c2338';
              return <rect key={`${i}-${j}`} x={MX + j * MP} y={MY + i * MP} width={MC} height={MC} rx={5} fill={fill} opacity={isD || v ? 1 : 0.55} />;
            }),
          )}
          {/* the diagonal: degrees */}
          {DEG.map((d, i) => (
            <text key={`dg${i}`} x={MX + i * MP + MC / 2} y={MY + i * MP + MC / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={800} fill="#ffffff" textAnchor="middle" opacity={clamp01(diagU * 12 - i)}>
              {d}
            </text>
          ))}
          {/* −1 for every edge: a minus bar in its cell */}
          {ADJ.flatMap((row, i) =>
            row.map((v, j) =>
              v ? <line key={`m${i}-${j}`} x1={MX + j * MP + 9} y1={MY + i * MP + MC / 2} x2={MX + j * MP + MC - 9} y2={MY + i * MP + MC / 2} stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" opacity={minusU} /> : null,
            ),
          )}
          <MathLabel tex="L = D - A" x={MX + 5 * MP} y={MY - 52} fontSize={34} color={INK} />
          <Label x={MX + 2.5 * MP} y={MY + 10 * MP + 34} size={24} color={AMBER_LIT} opacity={diagU}>
            diagonal: degree
          </Label>
          <Label x={MX + 7.5 * MP} y={MY + 10 * MP + 34} size={24} opacity={minusU}>
            edge: −1
          </Label>
        </g>
      )}
      <Label x={cam.cx} y={86} size={28} opacity={span(T, tDisagree, tHeight - 0.4, 0.5, 0.5)}>
        measures disagreement with neighbors
      </Label>
      <Label x={640} y={64} size={30} opacity={span(T, tStrike, tLap - 0.2, 0.5, 0.5)}>
        strike it, listen
      </Label>

      {/* ── words on the right ── */}
      <Label x={1090} y={150} size={28} opacity={span(T, tHeight, tLazy, 0.5, 0.4)}>
        mode = a height
      </Label>
      <Label x={1090} y={188} size={28} opacity={span(T, tHeight, tLazy, 0.5, 0.4)}>
        for every node
      </Label>
      <Label x={1090} y={160} size={28} opacity={span(T, tLazy, tSecondMode, 0.5, 0.5)}>
        same height everywhere
      </Label>
      <Label x={1090} y={290} size={120} weight={800} opacity={span(T, tZero, tSecondMode, 0.5, 0.5)}>
        0
      </Label>
      <Label x={1090} y={334} size={28} color={DIM} opacity={span(T, tZero, tSecondMode, 0.5, 0.5)}>
        disagreement
      </Label>
      <Label x={1090} y={420} size={28} opacity={span(T, tNothing, tSecondMode, 0.5, 0.5)}>
        tells us nothing
      </Label>

      <Label x={1090} y={110} size={30} weight={700} opacity={span(T, tSecondMode + 0.2, tSigns, 0.5, 0.5)}>
        second mode
      </Label>
      <Label x={1090} y={160} size={28} opacity={span(T, tPower, tSwing, 0.4, 0.4)}>
        power iteration on 8I − L
      </Label>
      <Label x={1090} y={196} size={24} color={DIM} weight={500} opacity={span(T, tPower, tSwing, 0.4, 0.4)}>
        flat mode removed
      </Label>
      <Label x={1090} y={290} size={84} weight={800} opacity={span(T, tPower, tSwing + 0.4, 0.3, 0.4)}>
        {`×${Math.min(ITER, Math.floor(ITER * Math.pow(clamp01((T - tPower) / 1.8), 1.6)))}`}
      </Label>
      <Label x={1090} y={170} size={28} opacity={span(T, tSwing, tSigns, 0.5, 0.5)}>
        one side up, one down
      </Label>
      <MathLabel tex="L v = \lambda_2 v" x={1090} y={290} fontSize={40} color={INK} opacity={span(T, tCheapest, tSigns + 0.6, 0.5, 0.5)} />

      <Label x={1090} y={190} size={30} weight={700} color={BLUE_LIT} opacity={span(T, tPos, tTouching, 0.5, 0.5)}>
        5 positive
      </Label>
      <Label x={1090} y={420} size={30} weight={700} color={CORAL_LIT} opacity={span(T, tNeg, tTouching, 0.5, 0.5)}>
        5 negative
      </Label>
      <Label x={1090} y={305} size={24} color={DIM} weight={500} opacity={span(T, tNobody, tTouching, 0.5, 0.5)}>
        no labels were given
      </Label>

      {/* the pitch and the eigenvalue */}
      {waveO > 0.01 && (
        <g opacity={waveO}>
          <polyline
            points={Array.from({ length: 61 }, (_, k) => {
              const x = 1005 + k * 4;
              const amp = 26 * (1 - flatWave);
              return `${x},${470 + amp * Math.sin(k * 0.32 - (T - tPitch) * OMEGA * 1.6)}`;
            }).join(' ')}
            fill="none"
            stroke={AMBER_LIT}
            strokeWidth={3}
          />
          <Label x={1125} y={520} size={22} color={DIM} weight={500}>
            {flatWave > 0.5 ? 'no pitch' : 'pitch'}
          </Label>
        </g>
      )}
      <g opacity={lamO}>
        <MathLabel tex="\lambda_2 =" x={1125} y={150} fontSize={36} color={INK} />
        <Label x={1125} y={290} size={110} weight={800} color={lamShown < 0.005 ? INK : AMBER_LIT}>
          {lamShown < 0.005 ? '0' : lamShown.toFixed(2)}
        </Label>
        <Label x={1125} y={340} size={26} opacity={win(T, tAlg, 0.5)}>
          algebraic connectivity
        </Label>
        <Label x={1125} y={378} size={22} color={DIM} weight={500}>
          {T > tExactly - 0.2 ? 'joined: 0.24' : 'this example'}
        </Label>
        <Label x={1125} y={408} size={22} color={DIM} weight={500} opacity={win(T, tExactly - 0.2, 0.4)}>
          bridge cut: 0
        </Label>
      </g>

      {/* the sorted line */}
      <Label x={640} y={86} size={34} weight={700} opacity={span(T, tSpectral, tSettling - 0.2, 0.5, 0.5)}>
        spectral clustering
      </Label>
      <Label x={640} y={86} size={30} opacity={span(T, tLine + 0.6, tSpectral - 0.1, 0.5, 0.4)}>
        nodes in order of their value
      </Label>
      <Label x={640} y={LINE_Y + 150} size={26} color={AMBER_LIT} opacity={span(T, tMiddle, tSettling - 0.2, 0.5, 0.5)}>
        the bridge, in the middle
      </Label>
      <MathLabel tex="L v = 0.24\, v" x={640} y={96} fontSize={36} color={INK} opacity={span(T, tSettling, tMatrix - 0.6, 0.5, 0.5)} />
      <Label x={640} y={150} size={26} opacity={span(T, tSettling + 0.5, tTuned - 0.1, 0.5, 0.4)}>
        same shape, only scaled
      </Label>
      <Label x={640} y={150} size={26} opacity={span(T, tTuned, tMatrix - 0.6, 0.5, 0.5)}>
        the same idea, tuned to structure
      </Label>

      {/* ── the book in five pictures ── */}
      {T > tMatrix - 0.3 && (
        <g>
          {(
            [
              ['matrix', tMatrix, 216],
              ['messages', tMessages, 428],
              ['depth', tDepth, 640],
              ['tasks', tTasks, 852],
              ['spectrum', tSpectrum, 1064],
            ] as [string, number, number][]
          ).map(([w, t, x], k) => {
            const o = win(T, t, 0.5, ease.pop);
            const y = 440;
            return (
              <g key={w} opacity={clamp01(o)} transform={`translate(${x}, ${y}) scale(${0.7 + 0.3 * clamp01(o)})`}>
                <circle cx={0} cy={0} r={58} fill="#141b2e" stroke={rgba('#a9b8d8', 0.5)} strokeWidth={2} />
                {k === 0 &&
                  Array.from({ length: 16 }, (_, q) => {
                    const r = Math.floor(q / 4);
                    const c = q % 4;
                    const on = (r < 2 && c < 2 && r !== c) || (r >= 2 && c >= 2 && r !== c) || (r === 1 && c === 2) || (r === 2 && c === 1);
                    const col = r === 1 && c === 2 ? AMBER : r === 2 && c === 1 ? AMBER : r < 2 ? CORAL : BLUE;
                    return <rect key={q} x={-34 + c * 17.5} y={-34 + r * 17.5} width={15} height={15} rx={3} fill={on ? col : '#2a3248'} />;
                  })}
                {k === 1 && (
                  <g>
                    <line x1={-30} y1={0} x2={30} y2={0} stroke={EDGE} strokeWidth={3} />
                    <circle cx={-30} cy={0} r={13} fill={CORAL} />
                    <circle cx={30} cy={0} r={13} fill={BLUE} />
                    <circle cx={-30 + ((T * 0.8) % 1) * 60} cy={0} r={6} fill="#ffffff" />
                  </g>
                )}
                {k === 2 && (
                  <polyline points={Array.from({ length: 17 }, (_, q) => `${-36 + q * 4.5},${28 - 56 * Math.pow(0.918, q)}`).join(' ')} fill="none" stroke={AMBER} strokeWidth={4} />
                )}
                {k === 3 && (
                  <g>
                    <line x1={-24} y1={-18} x2={24} y2={18} stroke={INK} strokeWidth={3} strokeDasharray="5 5" />
                    <circle cx={-24} cy={-18} r={13} fill={CORAL} />
                    <circle cx={24} cy={18} r={13} fill={BLUE} />
                    <circle cx={24} cy={-18} r={10} fill={mix(CORAL, BLUE, 0.3)} />
                  </g>
                )}
                {k === 4 && (
                  <g>
                    <line x1={-40} y1={12} x2={40} y2={12} stroke="#a9b8d8" strokeWidth={2.5} />
                    {[-34, -26, -18, 14, 24, 32].map((xx, q) => (
                      <circle key={q} cx={xx} cy={2} r={6} fill={q < 3 ? CORAL : BLUE} />
                    ))}
                  </g>
                )}
                <Label x={0} y={92} size={26}>
                  {w}
                </Label>
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;

