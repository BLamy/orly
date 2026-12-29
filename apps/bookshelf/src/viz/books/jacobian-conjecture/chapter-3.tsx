// Jacobian Conjecture, chapter 3: three points in the source box, fed through the map by exact fractions, land on
// one amber ring in the target box.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { C, DetBadge, Dot, FONT, GlassBox, Label, Ring, TEXT, VISITOR, YearBar, clamp01, lerp, mapF, project, seg, smooth } from './cast';
import type { View } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);

// The three visitors, and the one place they all land.
const PTS: [number, number, number][] = [
  [0, 0, -0.25],
  [1, -1.5, 6.5],
  [-1, 1.5, 6.5],
];
const LANDING = mapF(...PTS[1]); // (−1/4, 0, 0): exact in fractions, checked on the worksheet
// source box: x ∈ [−1.5, 1.5], y ∈ [−2, 2], z ∈ [−1, 7]; target box: each coordinate in [−0.6, 0.6]
const toSrc = (p: [number, number, number]): [number, number, number] => [p[0] / 1.5, p[1] / 2, (p[2] - 3) / 4];
const toTgt = (v: [number, number, number]): [number, number, number] => [v[0] / 0.6, v[1] / 0.6, v[2] / 0.6];
const COORDS = ['(0, 0, −1/4)', '(1, −3/2, 13/2)', '(−1, 3/2, 13/2)'];

type Boxes = { sx: number; sy: number; ss: number; tx: number; ty: number; ts: number };
const ONE: Boxes = { sx: 640, sy: 300, ss: 150, tx: 640, ty: 300, ts: 150 };
const A: Boxes = { sx: 350, sy: 305, ss: 145, tx: 930, ty: 305, ts: 145 };
const B: Boxes = { sx: 172, sy: 262, ss: 88, tx: 1108, ty: 262, ts: 88 };
const CC: Boxes = { sx: 340, sy: 292, ss: 128, tx: 940, ty: 292, ts: 128 };
const D: Boxes = { sx: 330, sy: 232, ss: 106, tx: 950, ty: 232, ts: 106 };

// The worksheet: one row at a time, newest at the bottom, four rows visible.
type Part = { s: string; c?: string; late?: boolean };
const ROWS: { tag?: string; parts: Part[] }[] = [
  { parts: [{ s: 'x·y = 1 × (−3/2) = −3/2' }] },
  { parts: [{ s: 'u', c: C.teal }, { s: ' = 1 + (−3/2) = ' }, { s: '−1/2', c: C.teal }] },
  { parts: [{ s: 'u³', c: C.teal }, { s: ' = −1/8' }] },
  { parts: [{ s: '−1/8 × 13/2 ' }, { s: '= −13/16', c: C.ring, late: true }] },
  { parts: [{ s: 'y²·u·(4 + 3xy) ' }, { s: '= 9/16', c: C.ring, late: true }] },
  { tag: 'F₁', parts: [{ s: '−13/16 + 9/16 ' }, { s: '= −1/4', c: C.ring, late: true }] },
  { tag: 'F₂', parts: [{ s: '−3/2 + 39/8 − 27/8 ' }, { s: '= 0', c: C.right, late: true }] },
  { tag: 'F₃', parts: [{ s: '2 + 9/2 − 13/2 ' }, { s: '= 0', c: C.right, late: true }] },
];
const WS = { x: 640, yBottom: 412, gap: 78, size: 42 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const boxes = tl.channel<Boxes>('boxes', ONE);
  const boxIn = tl.channel('boxIn', 0);
  const names = tl.channel('names', 0);
  const dots = tl.channel('dots', 0);
  const lbl = [0, 1, 2].map((i) => tl.channel(`lbl${i}`, 0));
  const swing = tl.channel('swing', 0);
  const input = tl.channel('input', 0);
  const rows = tl.channel('rows', 0);
  const late = ROWS.map((_, i) => tl.channel(`late${i}`, 0));
  const ws = tl.channel('ws', 0);
  const tick = tl.channel('tick', 0);
  const ring = tl.channel('ring', 0);
  const exact = tl.channel('exact', 0);
  const flyV = tl.channel('flyV', 0);
  const mirror = tl.channel('mirror', 0);
  const flip = tl.channel('flip', 0);
  const flipLbl = tl.channel('flipLbl', 0);
  const signLbl = tl.channel('signLbl', 0);
  const flyP = tl.channel('flyP', 0);
  const early = tl.channel('early', 1); // the copies from lines 4–5, cleared before all three set out
  const trails = tl.channel('trails', 0);
  const ringLbl = tl.channel('ringLbl', 0);
  const threeOne = tl.channel('threeOne', 0);
  const notOne = tl.channel('notOne', 0);
  const eq = tl.channel('eq', 0);
  const authors = tl.channel('authors', 0);
  const badge = tl.channel('badge', 0);
  const stamp = tl.channel('stamp', 0);
  const year = tl.channel('year', 0);
  const yearFill = tl.channel('yearFill', 0);
  const ask = tl.channel('ask', 0);

  // ---- line 0: the box splits; three ordinary points in the source
  tl.tween(boxIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(boxes, A, { at: voice.on(0, 'Here'), dur: 1.3, ease: ease.move });
  tl.tween(names, 1, { at: voice.on(0, 'Here') + 0.6, dur: 0.6, ease: ease.enter });
  tl.tween(dots, 3, { at: voice.on(0, 'three'), dur: 1.4, ease: ease.linear });

  // ---- line 1: their coordinates; the mirror partners
  tl.tween(lbl[0], 1, { at: voice.on(1, 'zero') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lbl[1], 1, { at: voice.on(1, 'one,') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(swing, 1, { at: voice.on(1, 'reflection'), dur: 1.4, ease: ease.move });
  tl.tween(lbl[2], 1, { at: voice.on(1, 'reflection'), dur: 0.5, ease: ease.enter });

  // ---- line 2: feed the second point to the map; the worksheet
  for (const c of lbl) tl.tween(c, 0, { at: voice.at(2), dur: 0.4 });
  tl.tween(swing, 0, { at: voice.at(2), dur: 0.3 });
  tl.tween(boxes, B, { at: voice.at(2), dur: 1.3, ease: ease.move });
  tl.tween(input, 1, { at: voice.on(2, 'second'), dur: 0.6, ease: ease.enter });
  tl.tween(ws, 1, { at: voice.on(2, 'fractions') - 0.1, dur: 0.4, ease: ease.enter });
  const rowAt = [
    voice.on(2, 'fractions'),
    voice.on(2, 'gear'),
    voice.on(2, 'Cube'),
    voice.on(2, 'multiply'),
    voice.on(3, 'second piece'),
    voice.on(3, 'Add'),
    voice.on(4, 'second'),
    voice.on(4, 'third'),
  ];
  const lateAt = [0, 0, 0, voice.on(2, 'minus thirteen'), voice.on(3, 'plus nine'), voice.on(3, 'minus one'), voice.on(4, 'zero'), voice.on(4, 'zero') + 0.15];
  rowAt.forEach((at, i) => {
    tl.tween(rows, i + 1, { at: at - 0.1, dur: 0.6, ease: ease.move });
    if (ROWS[i].parts.some((p) => p.late)) tl.tween(late[i], 1, { at: lateAt[i] - 0.1, dur: 0.4, ease: ease.pop });
  });

  // ---- line 3: lands where the first point is headed
  tl.tween(tick, 1, { at: voice.on(3, 'first output'), dur: 0.6, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(3, 'lands'), dur: 0.6, ease: ease.pop });

  // ---- line 4: both telescope to zero; exact
  tl.tween(exact, 1, { at: voice.on(4, 'Nothing'), dur: 0.5, ease: ease.pop });

  // ---- line 5: symmetry does the third point
  tl.tween(ws, 0, { at: voice.at(5), dur: 0.5 });
  tl.tween(exact, 0, { at: voice.at(5), dur: 0.5 });
  tl.tween(input, 0, { at: voice.at(5), dur: 0.5 });
  tl.tween(tick, 0, { at: voice.at(5), dur: 0.5 });
  tl.tween(names, 0, { at: voice.at(5), dur: 0.5 });
  tl.tween(boxes, CC, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(flyV, 1, { at: voice.at(5) + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(mirror, 1, { at: voice.on(5, 'Symmetry') + 0.3, dur: 0.8, ease: ease.draw });
  tl.tween(flip, 1, { at: voice.on(5, 'Flip'), dur: 1.6, ease: ease.move });
  tl.tween(flipLbl, 1, { at: voice.on(5, 'Flip'), dur: 0.5, ease: ease.enter });
  tl.tween(signLbl, 1, { at: voice.on(5, 'flips'), dur: 0.5, ease: ease.enter });
  tl.tween(flyP, 1, { at: voice.on(5, 'image') - 0.1, dur: 0.9, ease: ease.move });

  // ---- line 6: all three at once
  tl.tween(mirror, 0, { at: voice.at(6), dur: 0.5 });
  tl.tween(flip, 0, { at: voice.at(6), dur: 0.01 });
  tl.tween(flipLbl, 0, { at: voice.at(6), dur: 0.5 });
  tl.tween(signLbl, 0, { at: voice.at(6), dur: 0.5 });
  tl.tween(early, 0, { at: voice.at(6), dur: 0.5 });
  tl.tween(trails, 1, { at: voice.on(6, 'Three'), dur: 3.6, ease: ease.linear });
  tl.tween(threeOne, 1, { at: voice.on(6, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(ringLbl, 1, { at: voice.on(6, 'minus') - 0.1, dur: 0.5, ease: ease.enter });

  // ---- line 7: not one to one; one-to-one ⇒ polynomial inverse
  tl.tween(notOne, 1, { at: voice.on(7, 'not one') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(threeOne, 0, { at: voice.on(7, 'And'), dur: 0.4 });
  tl.tween(eq, 1, { at: voice.on(7, 'one to one#2') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(authors, 1, { at: voice.on(7, 'injective'), dur: 0.5, ease: ease.enter });

  // ---- line 8: the two facts; eighty-seven years; how does it get away with it?
  tl.tween(eq, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(authors, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(notOne, 0, { at: voice.at(8), dur: 0.5 });
  tl.tween(boxes, D, { at: voice.at(8), dur: 1.2, ease: ease.move });
  tl.tween(badge, 1, { at: voice.on(8, 'Constant'), dur: 0.5, ease: ease.pop });
  tl.tween(stamp, 1, { at: voice.on(8, 'Three'), dur: 0.5, ease: ease.pop });
  tl.tween(year, 1, { at: voice.on(8, 'Together'), dur: 0.5, ease: ease.enter });
  tl.tween(yearFill, 1, { at: voice.on(8, 'eighty-seven'), dur: 1.0, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(8, 'how'), dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, boxes, boxIn, names, dots, lbl, swing, input, rows, late, ws, tick, ring, exact, flyV, mirror, flip,
    flipLbl, signLbl, flyP, early, trails, ringLbl, threeOne, notOne, eq, authors, badge, stamp, year, yearFill, ask,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------

/** A quadratic arc from a to b that bows upward; p draws it from a. */
function arc(a: [number, number], b: [number, number], lift: number) {
  const c: [number, number] = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift];
  const at = (u: number): [number, number] => [
    (1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
    (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
  ];
  const d = (p: number) => {
    let out = '';
    const n = 30;
    for (let k = 0; k <= n; k++) {
      const q = at((k / n) * p);
      out += `${k ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    }
    return out;
  };
  return { at, d };
}

export function Render({ s }: { s: SceneState }) {
  const g = scene;
  const t = s.get(g.life);
  const B0 = s.get(g.boxes);
  const yaw = 0.58 + 0.13 * Math.sin(t * 0.21);
  const split = Math.abs(B0.tx - B0.sx) > 300;
  const SV: View = { cx: B0.sx, cy: B0.sy, s: B0.ss, yaw, pitch: 0.4 };
  const TV: View = { cx: B0.tx, cy: B0.ty, s: B0.ts, yaw, pitch: 0.4 };
  const boxIn = s.get(g.boxIn);
  const names = s.get(g.names);
  const dots = s.get(g.dots);
  const swing = s.get(g.swing);
  const flip = s.get(g.flip);
  const trails = s.get(g.trails);
  const early = s.get(g.early);
  const ring = s.get(g.ring);

  const src = PTS.map((p) => {
    const q = toSrc(p);
    return project(SV, q[0], q[1], q[2]);
  });
  const lq = toTgt(LANDING);
  const ringP = project(TV, lq[0], lq[1], lq[2]);
  const ringXY: [number, number] = [ringP[0], ringP[1]];
  const pulse = (t * 0.7) % 1;

  // a copy of P+ turning half a turn about the z axis: (x, y) → (−x, −y)
  const turnCopy = (u: number): [number, number] => {
    const q = toSrc(PTS[1]);
    const th = Math.PI * u;
    const x = q[0] * Math.cos(th) - q[1] * Math.sin(th);
    const y = q[0] * Math.sin(th) + q[1] * Math.cos(th);
    const p = project(SV, x, y, q[2]);
    return [p[0], p[1]];
  };
  const turnPath = (u: number) => {
    let d = '';
    for (let k = 0; k <= 24; k++) {
      const p = turnCopy((k / 24) * u);
      d += `${k ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    }
    return d;
  };

  const zTop = project(SV, 0, 0, 1.15);
  const zBot = project(SV, 0, 0, -1.1);
  const rows = s.get(g.rows);
  const ws = s.get(g.ws);
  const lift = 150 + (B0.ss - 100) * 0.6;

  return (
    <Camera {...s.get(g.cam)}>
      <defs>
        <radialGradient id="jacobian-conjecture-3-glow">
          <stop offset="0" stopColor={C.ring} stopOpacity={0.35} />
          <stop offset="1" stopColor={C.ring} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* the two boxes */}
      <GlassBox v={TV} id="jacobian-conjecture-3-t" color="#e9c27c" opacity={boxIn} label={names > 0 ? 'target' : undefined} labelColor={C.ring} axisLabels={B0.ts > 100 && split}>
        {/* the first axis tick at −1/4 */}
        {s.get(g.tick) > 0 && (
          <g opacity={s.get(g.tick)}>
            <circle cx={ringP[0]} cy={ringP[1]} r={5} fill={C.ring} />
            <Label x={ringP[0]} y={ringP[1] - 22} size={28} family={FONT.mono} color={C.ring}>
              −1/4
            </Label>
          </g>
        )}
      </GlassBox>
      <GlassBox v={SV} id="jacobian-conjecture-3-s" opacity={boxIn} label={names > 0 ? 'source' : undefined} labelColor={C.glass} axisLabels={B0.ss > 100}>
        {/* the mirror: the z axis, about which (x, y) → (−x, −y) turns */}
        {s.get(g.mirror) > 0 && (
          <line
            x1={zBot[0]}
            y1={zBot[1]}
            x2={lerp(zBot[0], zTop[0], s.get(g.mirror))}
            y2={lerp(zBot[1], zTop[1], s.get(g.mirror))}
            stroke={C.white}
            strokeWidth={3.5}
            strokeDasharray="10 7"
          />
        )}
      </GlassBox>

      {/* the landing ring */}
      {ring > 0 && <circle cx={ringXY[0]} cy={ringXY[1]} r={60} fill="url(#jacobian-conjecture-3-glow)" opacity={ring} />}
      <Ring x={ringXY[0]} y={ringXY[1]} r={B0.ts > 100 ? 22 : 16} opacity={ring} pulse={pulse} />

      {/* trails: all three at once */}
      {trails > 0 &&
        src.map((p, i) => {
          const a = arc([p[0], p[1]], ringXY, lift + i * 34 - 34);
          const u = clamp01(trails * 1.25 - i * 0.12);
          if (u <= 0) return null;
          const head = a.at(smooth(u));
          return (
            <g key={i}>
              <path d={a.d(smooth(u))} fill="none" stroke={VISITOR[i]} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
              {u < 1 && <Dot x={head[0]} y={head[1]} color={VISITOR[i]} r={8} />}
            </g>
          );
        })}

      {/* earlier single flights: P+ after the worksheet, P− by symmetry */}
      {early > 0 &&
        [
          { i: 1, p: s.get(g.flyV) },
          { i: 2, p: s.get(g.flyP) },
        ].map(({ i, p }) => {
          if (p <= 0) return null;
          const a = arc([src[i][0], src[i][1]], ringXY, lift);
          const head = a.at(smooth(p));
          return (
            <g key={i} opacity={early}>
              <path d={a.d(smooth(p))} fill="none" stroke={VISITOR[i]} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
              <Dot x={head[0] + (p >= 1 ? (i === 1 ? -7 : 7) : 0)} y={head[1]} color={VISITOR[i]} r={p >= 1 ? 7 : 9} />
            </g>
          );
        })}

      {/* the three visitors */}
      {src.map((p, i) => {
        const appear = clamp01(dots - i);
        if (appear <= 0) return null;
        return <Dot key={i} x={p[0]} y={p[1]} color={VISITOR[i]} r={(B0.ss > 100 ? 12 : 9) * (0.6 + 0.4 * smooth(appear))} opacity={smooth(appear)} />;
      })}

      {/* the reflection: P+ turned half a turn about z */}
      {swing > 0 && swing < 1.01 && (
        <g opacity={1 - seg(swing, 0.85, 1) * 0}>
          <path d={turnPath(swing)} fill="none" stroke={C.pMinus} strokeWidth={3} strokeDasharray="6 7" opacity={0.9} />
          {swing < 1 && <Dot x={turnCopy(swing)[0]} y={turnCopy(swing)[1]} color={C.pPlus} r={9} opacity={0.8} />}
        </g>
      )}
      {flip > 0 && flip < 1 && (
        <g>
          <path d={turnPath(flip)} fill="none" stroke={C.pMinus} strokeWidth={3} strokeDasharray="6 7" />
          <Dot x={turnCopy(flip)[0]} y={turnCopy(flip)[1]} color={C.pPlus} r={10} opacity={0.85} />
        </g>
      )}

      {/* coordinates */}
      {[0, 1, 2].map((i) => {
        const o = s.get(g.lbl[i]);
        if (o <= 0) return null;
        const p = src[i];
        const dx = i === 0 ? 0 : i === 1 ? 40 : 30;
        const dy = i === 0 ? 52 : i === 1 ? -30 : 12;
        return (
          <Label key={i} x={p[0] + dx} y={p[1] + dy} size={30} family={FONT.mono} weight={600} color={VISITOR[i]} anchor={i === 0 ? 'middle' : 'start'} opacity={o}>
            {COORDS[i]}
          </Label>
        );
      })}

      {/* ---------------- the worksheet */}
      {s.get(g.input) > 0 && (
        <Label x={WS.x} y={110} size={32} family={FONT.mono} color={C.pPlus} opacity={s.get(g.input)}>
          x = 1, y = −3/2, z = 13/2
        </Label>
      )}
      {ws > 0 &&
        ROWS.map((row, i) => {
          const shown = clamp01(rows - i);
          if (shown <= 0) return null;
          const y = WS.yBottom - (rows - 1 - i) * WS.gap;
          const fadeTop = clamp01((y - 165) / 30);
          const o = ws * smooth(shown) * fadeTop;
          if (o <= 0.01) return null;
          const lateP = s.get(g.late[i]);
          const isNew = rows - i < 1.5;
          return (
            <g key={i} opacity={o}>
              {row.tag && (
                <Label x={WS.x - 330} y={y} size={34} family={FONT.math} italic color={C.white} anchor="start">
                  {row.tag}
                </Label>
              )}
              <text x={WS.x} y={y} fontFamily={FONT.mono} fontSize={isNew ? WS.size : WS.size * 0.86} textAnchor="middle" fill={C.white} fontWeight={600}>
                {row.parts.map((p, k) => (
                  <tspan key={k} fill={p.c ?? C.white} opacity={p.late ? lateP : 1}>
                    {p.s}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      <Label x={WS.x} y={486} size={30} weight={600} color={C.right} opacity={s.get(g.exact)}>
        exact fractions, no rounding
      </Label>

      {/* ---------------- symmetry */}
      <Label x={B0.sx} y={518} size={30} family={FONT.mono} color={C.white} opacity={s.get(g.flipLbl)}>
        (x, y) → (−x, −y)
      </Label>
      <Label x={B0.tx} y={518} size={26} color={C.white} opacity={s.get(g.signLbl)}>
        outputs 2 and 3 change sign; 0 stays 0
      </Label>

      {/* ---------------- one image */}
      <Label x={ringXY[0]} y={ringXY[1] + 64} size={30} family={FONT.mono} weight={600} color={C.ring} opacity={s.get(g.ringLbl)}>
        (−1/4, 0, 0)
      </Label>
      <Label x={640} y={518} size={32} weight={600} color={C.white} opacity={s.get(g.threeOne)}>
        3 points → 1 image
      </Label>
      {s.get(g.notOne) > 0 && (
        <g opacity={s.get(g.notOne)} transform={`translate(${ringXY[0]}, ${ringXY[1] + 128}) rotate(-6)`}>
          <rect x={-120} y={-26} width={240} height={46} rx={8} fill="none" stroke={C.wall} strokeWidth={3} />
          <text x={0} y={7} fill={C.wall} fontFamily={FONT.ui} fontWeight={700} fontSize={26} textAnchor="middle">
            not one-to-one
          </text>
        </g>
      )}
      {s.get(g.eq) > 0 && (
        <g opacity={clamp01(s.get(g.eq) * 2)}>
          <Label x={lerp(250, 470, smooth(s.get(g.eq)))} y={74} size={32} color={TEXT} anchor="end">
            one-to-one
          </Label>
          <Label x={500} y={74} size={34} weight={700} color={C.ring} anchor="middle" opacity={seg(s.get(g.eq), 0.7, 1)}>
            ⇒
          </Label>
          <Label x={lerp(780, 530, smooth(s.get(g.eq)))} y={74} size={32} color={TEXT} anchor="start">
            polynomial inverse
          </Label>
          <Label x={500} y={112} size={24} color={C.muted} opacity={s.get(g.authors)}>
            Białynicki-Birula & Rosenlicht
          </Label>
        </g>
      )}

      {/* ---------------- the two facts, the years, the question */}
      <DetBadge x={480} y={436} opacity={s.get(g.badge)} scale={0.5 + 0.5 * smooth(s.get(g.badge))} />
      {s.get(g.stamp) > 0 && (
        <g opacity={s.get(g.stamp)} transform={`translate(800, 436) scale(${0.5 + 0.5 * smooth(s.get(g.stamp))})`}>
          <rect x={-150} y={-30} width={300} height={60} rx={14} fill="#0b111c" fillOpacity={0.88} stroke={C.ring} strokeOpacity={0.8} strokeWidth={1.6} />
          <text x={0} y={11} fill={C.ring} fontFamily={FONT.mono} fontSize={30} fontWeight={600} textAnchor="middle">
            3 points, 1 image
          </text>
        </g>
      )}
      <YearBar x={460} y={512} w={360} fill={s.get(g.yearFill)} opacity={s.get(g.year)} />
      <Label x={640} y={68} size={36} weight={600} color={C.white} opacity={s.get(g.ask)}>
        how does it get away with it?
      </Label>
    </Camera>
  );
}
export const vizScene = () => scene;
