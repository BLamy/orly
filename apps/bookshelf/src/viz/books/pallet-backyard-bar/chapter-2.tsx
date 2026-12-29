// The Pallet Bar, chapter 2: from above, two side pallets are cut to two feet,
// turned so their raw ends face front, and screwed home into a U that stands.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  AMBER_TEXT,
  Cross,
  KEEP,
  Motes,
  REJECT,
  Ruler,
  STOOL,
  Saw,
  Solids,
  Tick,
  Txt,
  WireBox,
  WoodDefs,
  clamp01,
  frontPallet,
  lerp,
  proj,
  rot,
  shelfFaces,
  smooth,
  span,
  wingFaces,
} from './cast';
import type { Face, V3, View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'pallet-backyard-bar-2';

// ---------------------------------------------------------------------------
// Camera states
// ---------------------------------------------------------------------------
function centerOn(yaw: number, tilt: number, k: number, p: V3, sx: number, sy: number): View {
  const r = rot({ yaw, tilt, k: 1, cx: 0, cy: 0 }, p);
  return { yaw, tilt, k, cx: sx - k * r[0], cy: sy + k * r[1] };
}
const V0: View = { yaw: 24, tilt: 22, k: 9, cx: 635.5, cy: 480 }; // where chapter 1 left it
const VA = centerOn(6, 74, 11, [0, 40, 3], 640, 300);
const VB = centerOn(20, 52, 7.2, [0, 26, -17], 600, 300);
const VC = centerOn(22, 52, 9, [0, 26, -6], 600, 300);
const VD = centerOn(16, 60, 18, [-18, 40, 2], 560, 330);
const VE = centerOn(24, 50, 9.2, [0, 24, -6], 600, 320);
const VF = centerOn(64, 12, 8, [0, 20, -10], 560, 320);
const VG = centerOn(32, 38, 8.2, [0, 20, -6], 620, 320);

const CUT_Z = 6 - 24; // the cut line, 24 in back from the front end
const PATIO = { x0: -50, x1: 50, z0: -27, z1: 16 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const view = tl.channel<View>('view', V0);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  const go = (v: View, at: number, dur: number) => tl.tween(view, v, { at, dur, ease: ease.move });

  // line 0: look straight down
  go(VA, voice.on(0, 'bar from above') - 0.1, 1.8);
  const above = ch('above');
  up(above, voice.on(0, 'above'), 0.6);
  up(above, voice.end(0) + 0.3, 0.5, 0);
  const r47a = ch('r47a');
  up(r47a, voice.on(0, 'long bar'), 0.9, 1, ease.draw);
  up(r47a, voice.at(1) + 0.4, 0.5, 0);
  const zero = ch('zero');
  up(zero, voice.on(0, 'no cutting'), 0.6, 1, ease.pop);
  up(zero, voice.at(1) + 0.4, 0.5, 0);

  // line 1: two more pallets, too deep
  go(VB, voice.on(1, 'sides'), 1.6);
  const wingIn = ch('wingIn');
  up(wingIn, voice.on(1, 'two more'), 1.0, 1, ease.move);
  const sideLbl = ch('sideLbl');
  up(sideLbl, voice.on(1, 'pallets'), 0.5);
  up(sideLbl, voice.end(1) + 0.4, 0.5, 0);
  const match = ch('match');
  up(match, voice.on(1, 'match'), 0.8, 1, ease.move);
  up(match, voice.on(1, 'set them'), 0.5, 0);
  const r47 = ch('r47');
  up(r47, voice.on(1, 'nearly'), 1.0, 1, ease.draw);
  up(r47, voice.end(1) + 0.4, 0.5, 0);
  const patio = ch('patio');
  up(patio, voice.on(1, 'nobody') - 0.1, 0.8, 1, ease.draw);
  const deep = ch('deep');
  up(deep, voice.on(1, 'nobody'), 0.6);
  up(deep, voice.on(2, 'cut'), 0.5, 0);

  // line 2: cut down to two feet
  const cutLine = ch('cutLine');
  up(cutLine, voice.on(2, 'cut'), 0.8, 1, ease.draw);
  const r2 = ch('r2');
  up(r2, voice.on(2, 'two feet'), 0.9, 1, ease.draw);
  up(r2, voice.at(4) + 0.3, 0.5, 0);
  const bottles = ch('bottles');
  up(bottles, voice.on(2, 'bottles'), 0.9, 1, ease.move);
  const surface = ch('surface');
  up(surface, voice.on(2, 'working'), 0.7, 1, ease.move);
  const room = ch('room');
  up(room, voice.on(2, 'bottles'), 0.5);
  up(room, voice.at(3) + 0.2, 0.5, 0);
  up(bottles, voice.at(3) + 0.2, 0.5, 0);
  up(surface, voice.at(3) + 0.2, 0.5, 0);
  const hatch = ch('hatch');
  up(hatch, voice.on(2, 'not a step'), 0.6);

  // line 3: the only two cuts
  const cuts = ch('cuts');
  up(cuts, voice.on(3, 'two cuts'), 0.6, 1, ease.pop);
  up(cuts, voice.at(5) + 0.3, 0.5, 0);
  const sawL = ch('sawL');
  up(sawL, voice.on(3, 'one across') - 0.1, 0.9, 1, ease.move);
  const sawR = ch('sawR');
  up(sawR, voice.on(3, 'side pallet') - 0.1, 0.9, 1, ease.move);
  const offL = ch('offL');
  up(offL, voice.on(3, 'one across') + 0.7, 1.4, 1, ease.move);
  const offR = ch('offR');
  up(offR, voice.on(3, 'side pallet') + 0.7, 1.4, 1, ease.move);
  const same = ch('same');
  up(same, voice.on(3, 'same line') - 0.4, 0.8, 1, ease.draw);
  up(same, voice.at(4) + 0.6, 0.5, 0);
  up(cutLine, voice.at(4) + 0.6, 0.5, 0);

  // line 4: raw end forward, under the top
  go(VC, voice.at(4), 1.4);
  const raw = ch('raw');
  up(raw, voice.on(4, 'salvaged'), 0.6);
  const psi = ch('psi');
  tl.tween(psi, 1, { at: voice.on(4, 'turned') - 0.1, dur: 1.7, ease: ease.move });
  const fwd = ch('fwd');
  up(fwd, voice.on(4, 'points forward'), 0.5);
  const shelf = ch('shelf');
  up(shelf, voice.on(4, 'bar top'), 1.0, 1, ease.move);
  const hides = ch('hides');
  up(hides, voice.on(4, 'hide'), 0.5);
  const l4Out = ch('l4Out');
  up(l4Out, voice.end(4) + 0.2, 0.6);

  // line 5: tight in, screws into the stringers
  const gap = ch('gap', 4);
  tl.tween(gap, 0, { at: voice.on(5, 'come in'), dur: 1.2, ease: ease.move });
  go(VD, voice.on(5, 'front pallet') - 0.3, 1.5);
  const strLbl = ch('strLbl');
  up(strLbl, voice.on(5, 'front pallet') + 1.0, 0.5);
  const screws = ch('screws');
  up(screws, voice.on(5, 'deck screws'), 1.1, 1, ease.move);
  const ghost = ch('ghost');
  up(ghost, voice.on(5, 'screwed into'), 1.6, 1, ease.linear);
  const l5Out = ch('l5Out');
  up(l5Out, voice.end(5) + 0.2, 0.5);

  // line 6: the U, measured
  go(VE, voice.end(5) + 0.4, 1.4);
  const u47 = ch('u47');
  up(u47, voice.on(6, 'forty-seven'), 0.9, 1, ease.draw);
  const u2 = ch('u2');
  up(u2, voice.on(6, 'two feet'), 0.9, 1, ease.draw);
  const open = ch('open');
  up(open, voice.on(6, 'open'), 0.6);
  const tender = ch('tender');
  up(tender, voice.on(6, 'stand') - 0.3, 1.5, 1, ease.move);
  const l6Out = ch('l6Out');
  up(l6Out, voice.end(6) + 0.3, 0.5);

  // line 7: a lone pallet from the side tips over
  go(VF, voice.on(7, 'watch'), 1.9);
  const wingO = ch('wingO', 1);
  tl.tween(wingO, 0, { at: voice.on(7, 'on its own'), dur: 0.7, ease: ease.move });
  const hand = ch('hand');
  up(hand, voice.on(7, 'lean') - 0.3, 0.5, 1, ease.move);
  const alpha = ch('alpha', 90);
  tl.tween(alpha, 1, { at: voice.on(7, 'lean') + 0.4, dur: 2.2, ease: ease.move });
  const tips = ch('tips');
  up(tips, voice.on(7, 'lean'), 0.5);
  const fence = ch('fence');
  up(fence, voice.on(7, 'fence'), 0.5);
  const l7Out = ch('l7Out');
  up(l7Out, voice.end(7) + 0.2, 0.5);
  tl.tween(alpha, 90, { at: voice.end(7) + 0.4, dur: 1.0, ease: ease.move });

  // line 8: with wings it has to twist the whole shape
  go(VG, voice.at(8), 1.7);
  tl.tween(wingO, 1, { at: voice.on(8, 'two feet'), dur: 1.0, ease: ease.move });
  const angles = ch('angles');
  up(angles, voice.on(8, 'right angles'), 0.5);
  const push2 = ch('push2');
  up(push2, voice.on(8, 'same push') - 0.2, 0.5, 1, ease.move);
  const shiver = ch('shiver');
  up(shiver, voice.on(8, 'push') + 0.2, 0.7, 1, ease.linear);
  const twist = ch('twist');
  up(twist, voice.on(8, 'twist'), 1.0, 1, ease.draw);
  const greenW = ch('greenW');
  up(greenW, voice.on(8, 'they are'), 0.6);
  const l8Out = ch('l8Out');
  up(l8Out, voice.end(8) + 0.2, 0.5);

  // line 9: three pallets, two cuts, one open shape; needs a top
  go(VE, voice.end(8) + 0.3, 1.4);
  const p3 = ch('p3');
  up(p3, voice.on(9, 'three'), 0.5, 1, ease.pop);
  const c2 = ch('c2');
  up(c2, voice.on(9, 'two'), 0.5, 1, ease.pop);
  const shape = ch('shape');
  up(shape, voice.on(9, 'open'), 0.8, 1, ease.draw);
  const wobbly = ch('wobbly');
  up(wobbly, voice.on(9, 'still'), 0.5);
  const topBox = ch('topBox');
  up(topBox, voice.on(9, 'job'), 0.7, 1, ease.draw);

  return {
    tl, life, view, above, r47a, zero, wingIn, sideLbl, match, r47, patio, deep, cutLine, r2, bottles, surface, room,
    hatch, cuts, sawL, sawR, offL, offR, same, raw, psi, fwd, shelf, hides, l4Out, gap, strLbl, screws, ghost, l5Out,
    u47, u2, open, tender, l6Out, wingO, hand, alpha, tips, fence, l7Out, angles, push2, shiver, twist, greenW, l8Out,
    p3, c2, shape, wobbly, topBox,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Arm({ x, y, ang, o, len = 170 }: { x: number; y: number; ang: number; o: number; len?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang})`} opacity={o}>
      <rect x={0} y={-17} width={len} height={34} rx={17} fill="#c4ae9c" />
      <rect x={0} y={-17} width={len} height={10} rx={5} fill="#fff" opacity={0.2} />
      <rect x={-12} y={-26} width={36} height={52} rx={14} fill="#d2bba8" />
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, color = REJECT, p = 1, w = 8 }: { x1: number; y1: number; x2: number; y2: number; color?: string; p?: number; w?: number }) {
  if (p <= 0.002) return null;
  const ex = lerp(x1, x2, p);
  const ey = lerp(y1, y2, p);
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = w * 3;
  return (
    <g>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * h * 0.6} y2={ey - Math.sin(a) * h * 0.6} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <polygon
        points={`${ex},${ey} ${ex - Math.cos(a - 0.45) * h},${ey - Math.sin(a - 0.45) * h} ${ex - Math.cos(a + 0.45) * h},${ey - Math.sin(a + 0.45) * h}`}
        fill={color}
      />
    </g>
  );
}

const pts = (vs: V3[], v: View) => vs.map((p) => proj(v, p)).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const v0 = s.get(S.view);
  const shiver = s.get(S.shiver);
  const view: View = { ...v0, yaw: v0.yaw + Math.sin(life * 0.16) * 2.5, cx: v0.cx + Math.sin(shiver * Math.PI * 7) * 4 * (1 - shiver) };
  const P = (x: number, y: number, z: number) => proj(view, [x, y, z]);

  const wingIn = s.get(S.wingIn);
  const wingO = s.get(S.wingO);
  const offL = s.get(S.offL);
  const offR = s.get(S.offR);
  const sawL = s.get(S.sawL);
  const sawR = s.get(S.sawR);
  const cutL = sawL > 0.55;
  const cutR = sawR > 0.55;
  const psi = s.get(S.psi);
  const psi0 = s.get(S.psi);
  const gap = s.get(S.gap) + 11 * Math.sin(psi0 * Math.PI);
  const raw = s.get(S.raw);
  const l4Out = s.get(S.l4Out);
  const alpha = s.get(S.alpha);
  const greenW = s.get(S.greenW);

  // ---------------- the pieces ----------------
  const faces: Face[] = [...frontPallet(ID, alpha)];
  const wo = wingIn * wingO;
  const glow = raw * (1 - l4Out);
  [-1, 1].forEach((side) => {
    const isL = side < 0;
    const cut = isL ? cutL : cutR;
    const off = isL ? offL : offR;
    const common = { side, gap, dy: (1 - wingIn) * 40, opacity: wo };
    if (!cut) {
      faces.push(...wingFaces(ID, { key: `w${side}`, a: 0, b: 47, ...common }));
    } else {
      faces.push(...wingFaces(ID, { key: `w${side}`, a: 0, b: 24, rawB: true, psi: psi * 180 * side, rawGlow: glow, ...common }));
      if (off < 0.999) faces.push(...wingFaces(ID, { key: `o${side}`, a: 24, b: 47, rawA: true, back: off * 34, ...common, opacity: wo * (1 - smooth(span(off, 0.4, 1))) }));
    }
  });
  // the bartender stands inside the U, behind the front pallet: drawn under the pallets
  const behind: Face[] = [];
  const tp = s.get(S.tender) * (1 - s.get(S.l6Out));
  if (tp > 0.002) {
    const tz = lerp(-48, -11, tp);
    behind.push({
      key: 'tender',
      o: [-10, 66, tz],
      u: [1, 0, 0],
      v: [0, -1, 0],
      w: 20,
      h: 66,
      n: [0, 0, 1],
      opacity: smooth(tp * 3),
      draw: () => (
        <g fill="#aab0b9">
          <circle cx={10} cy={5.5} r={4.6} />
          <rect x={4} y={11.5} width={12} height={27} rx={4} />
          <rect x={1.2} y={12.5} width={3.2} height={22} rx={1.6} />
          <rect x={15.6} y={12.5} width={3.2} height={22} rx={1.6} />
          <rect x={5} y={37} width={4.4} height={29} rx={2} />
          <rect x={10.6} y={37} width={4.4} height={29} rx={2} />
        </g>
      ),
    });
  }
  const shelfIn = s.get(S.shelf);
  if (shelfIn > 0.001 && l4Out < 0.999) faces.push(...shelfFaces((1 - shelfIn) * 30, smooth(shelfIn * 1.4) * (1 - l4Out)));

  // ---------------- floor ----------------
  const floor = pts(
    [
      [-260, 0, -260],
      [260, 0, -260],
      [260, 0, 140],
      [-260, 0, 140],
    ],
    view,
  );
  const patio = s.get(S.patio);
  const patioPoly = pts(
    [
      [PATIO.x0, 0, PATIO.z0],
      [PATIO.x1, 0, PATIO.z0],
      [PATIO.x1, 0, PATIO.z1],
      [PATIO.x0, 0, PATIO.z1],
    ],
    view,
  );
  const tiles: [V3, V3][] = [];
  for (let x = PATIO.x0 + 12.5; x < PATIO.x1; x += 12.5) tiles.push([[x, 0, PATIO.z0], [x, 0, PATIO.z1]]);
  for (let z = PATIO.z0 + 10.75; z < PATIO.z1; z += 10.75) tiles.push([[PATIO.x0, 0, z], [PATIO.x1, 0, z]]);

  // the part of each long wing that sticks out past the patio
  const deep = s.get(S.deep);
  const hatch = s.get(S.hatch);

  const above = s.get(S.above);
  const zero = s.get(S.zero);
  const cuts = s.get(S.cuts);

  return (
    <g>
      <WoodDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-floor`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#3b2a19" stopOpacity={0.55} />
          <stop offset="1" stopColor="#3b2a19" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${ID}-open`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity={0.55} />
          <stop offset="1" stopColor="#ffcf7a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={330} rx={620} ry={340} fill={`url(#${ID}-pool)`} />
      <polygon points={floor} fill={`url(#${ID}-floor)`} />
      {patio > 0.002 && (
        <g opacity={patio}>
          <polygon points={patioPoly} fill="#6d6a66" opacity={0.28} stroke="#a9a49c" strokeWidth={3} />
          {tiles.map(([a, b], i) => {
            const A = proj(view, a);
            const B = proj(view, b);
            return <line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#a9a49c" strokeWidth={1.5} opacity={0.4} />;
          })}
        </g>
      )}
      <Motes t={life} o={0.7} />

      {behind.map((f) => {
        const o = proj(view, f.o);
        const pu = rot(view, f.u);
        const pv = rot(view, f.v);
        const m = `matrix(${view.k * pu[0]} ${-view.k * pu[1]} ${view.k * pv[0]} ${-view.k * pv[1]} ${o[0]} ${o[1]})`;
        return (
          <g key={f.key} transform={m} opacity={f.opacity ?? 1}>
            {f.draw(f.w, f.h)}
          </g>
        );
      })}
      <Solids view={view} faces={faces} />
      {/* bottles and a work surface behind the bar (seen from above) */}
      {(() => {
        const b = s.get(S.bottles);
        const w = s.get(S.surface);
        return (
          <g>
            {w > 0.002 && (
              <polygon
                points={pts(
                  [
                    [-19, 34, -17],
                    [19, 34, -17],
                    [19, 34, -10],
                    [-19, 34, -10],
                  ],
                  view,
                )}
                fill="#cdb894"
                opacity={w * 0.85}
              />
            )}
            {b > 0.002 &&
              [-14, -8.5, -3, 2.5, 8, 13.5].map((x, i) => {
                const q = P(x, 34, -13.5);
                const o = clamp01(b * 7 - i);
                return (
                  <g key={i} opacity={o}>
                    <circle cx={q[0]} cy={q[1]} r={view.k * 1.6} fill={i % 2 ? '#3f7a4f' : '#7a4a2a'} />
                    <circle cx={q[0]} cy={q[1]} r={view.k * 0.6} fill="#e6d3a8" />
                  </g>
                );
              })}
          </g>
        );
      })()}


      {/* red: past the patio edge */}
      {deep > 0.002 &&
        [-1, 1].map((side) => {
          const x0 = side < 0 ? -29.5 - gap : 23.5 + gap;
          return (
            <polygon
              key={side}
              points={pts(
                [
                  [x0, 40, -41],
                  [x0 + 6, 40, -41],
                  [x0 + 6, 40, PATIO.z0],
                  [x0, 40, PATIO.z0],
                ],
                view,
              )}
              fill={REJECT}
              opacity={deep * 0.6}
            />
          );
        })}
      {/* the 23 in beyond the cut: not needed */}
      {hatch > 0.002 &&
        [-1, 1].map((side) => {
          const off = side < 0 ? offL : offR;
          const x0 = side < 0 ? -29.5 - gap : 23.5 + gap;
          const o = hatch * (1 - smooth(span(off, 0, 0.5)));
          if (o <= 0.002) return null;
          return (
            <g key={side} opacity={o}>
              <polygon
                points={pts(
                  [
                    [x0, 40, -41],
                    [x0 + 6, 40, -41],
                    [x0 + 6, 40, CUT_Z],
                    [x0, 40, CUT_Z],
                  ],
                  view,
                )}
                fill="#000"
                opacity={0.45}
              />
              <polygon
                points={pts(
                  [
                    [x0, 40, -41],
                    [x0 + 6, 40, -41],
                    [x0 + 6, 40, CUT_Z],
                    [x0, 40, CUT_Z],
                  ],
                  view,
                )}
                fill={`url(#${ID}-hatch)`}
              />
            </g>
          );
        })}

      {/* ---------------- line 0 ---------------- */}
      <Txt x={640} y={70} size={30} color="#cfc4b6" o={above}>
        seen from above
      </Txt>
      <Ruler x1={P(-23.5, 40, -1)[0]} y1={P(-23.5, 40, -1)[1] - 14} x2={P(23.5, 40, -1)[0]} y2={P(23.5, 40, -1)[1] - 14} p={s.get(S.r47a)} label="47 in" off={-28} size={36} />
      {zero > 0.002 && (
        <g opacity={smooth(zero * 2)}>
          <Txt x={1080} y={290} size={72} weight={800} color={AMBER_TEXT}>
            0 cuts
          </Txt>
          <Saw x={1150} y={180} s={0.7} rot={-10} />
          <Cross x={1080} y={190} r={30} p={smooth(span(zero, 0.2, 1))} w={8} />
        </g>
      )}

      {/* ---------------- line 1 ---------------- */}
      {(() => {
        const o = s.get(S.sideLbl);
        if (o <= 0.002) return null;
        const q = P(29.5 + gap, 40, -17);
        return (
          <Txt x={q[0] + 30} y={q[1]} size={34} anchor="start" o={o}>
            side pallets
          </Txt>
        );
      })()}
      {(() => {
        const m = s.get(S.match);
        if (m <= 0.002) return null;
        // the matching heights: a level line along the three top edges
        const a = P(-29.5 - gap, 40, 6);
        const b = P(29.5 + gap, 40, 6);
        return <line x1={a[0] - 20} y1={a[1]} x2={lerp(a[0] - 20, b[0] + 20, m)} y2={b[1]} stroke={AMBER_TEXT} strokeWidth={4} strokeDasharray="12 8" opacity={0.9} />;
      })()}
      {(() => {
        const p = s.get(S.r47);
        const a = P(-31.5 - gap, 40, 6);
        const b = P(-31.5 - gap, 40, -41);
        return <Ruler x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} p={p} label="47 in" off={-52} size={36} />;
      })()}
      <Txt x={P(0, 40, PATIO.z0)[0]} y={P(0, 40, -41)[1] - 0 + 30} size={34} weight={700} color={REJECT} o={deep}>
        too deep for a patio
      </Txt>

      {/* ---------------- line 2 ---------------- */}
      {(() => {
        const p = s.get(S.cutLine);
        if (p <= 0.002) return null;
        return (
          <g>
            {[-1, 1].map((side) => {
              const x0 = side < 0 ? -30.5 - gap : 22.5 + gap;
              const a = P(x0, 40.2, CUT_Z);
              const b = P(x0 + 8, 40.2, CUT_Z);
              return <line key={side} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], p)} y2={b[1]} stroke="#ffd27a" strokeWidth={6} strokeLinecap="round" />;
            })}
          </g>
        );
      })()}
      {(() => {
        const p = s.get(S.r2);
        const a = P(-32 - gap, 40, 6);
        const b = P(-32 - gap, 40, CUT_Z);
        return <Ruler x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} p={p} label="2 ft" off={-56} size={48} />;
      })()}
      {(() => {
        const o = s.get(S.room);
        const q = P(0, 34, -17);
        return (
          <g opacity={o}>
            <Txt x={q[0]} y={q[1] - 64} size={30}>bottles +</Txt>
            <Txt x={q[0]} y={q[1] - 30} size={30}>work surface</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 3 ---------------- */}
      {cuts > 0.002 && (
        <Txt x={1100} y={140} size={72} weight={800} color={AMBER_TEXT} o={smooth(cuts * 2)}>
          2 cuts
        </Txt>
      )}
      {[
        [-1, sawL],
        [1, sawR],
      ].map(([side, p]) => {
        if (p <= 0.002 || p >= 0.999) return null;
        const x0 = side < 0 ? -29.5 - gap : 23.5 + gap;
        const q = P(lerp(x0 - 6, x0 + 12, p), 40, CUT_Z);
        return <Saw key={side} x={q[0] + 150 * 0.6} y={q[1] - 10} s={0.6} rot={-90} o={smooth(Math.min(p, 1 - p) * 6)} />;
      })}
      {(() => {
        const p = s.get(S.same);
        if (p <= 0.002) return null;
        const a = P(-29.5 - gap, 40.2, CUT_Z);
        const b = P(29.5 + gap, 40.2, CUT_Z);
        return (
          <g>
            <line x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], p)} y2={b[1]} stroke={AMBER_TEXT} strokeWidth={4} strokeDasharray="12 9" />
            <Txt x={(a[0] + b[0]) / 2} y={a[1] - 26} size={32} color={AMBER_TEXT} o={smooth(span(p, 0.5, 1))}>
              same line
            </Txt>
          </g>
        );
      })()}

      {/* ---------------- line 4 ---------------- */}
      {(() => {
        const o = s.get(S.fwd) * (1 - s.get(S.hides)) * (1 - l4Out);
        if (o <= 0.002) return null;
        const q = P(29.5 + gap, 40, 6);
        return (
          <Txt x={q[0] + 26} y={q[1] + 10} size={34} anchor="start" color={AMBER_TEXT} o={o}>
            cut end forward
          </Txt>
        );
      })()}
      {(() => {
        const o = s.get(S.hides) * (1 - l4Out);
        if (o <= 0.002) return null;
        const q = P(32.5, 41, 5);
        return (
          <Txt x={q[0] + 26} y={q[1]} size={34} anchor="start" o={o}>
            the top hides it
          </Txt>
        );
      })()}

      {/* ---------------- line 5: close on the joint ---------------- */}
      {(() => {
        const o = s.get(S.strLbl) * (1 - s.get(S.l5Out));
        if (o <= 0.002) return null;
        const q = P(-21.75, 40, 3);
        const sc = s.get(S.screws);
        const gh = s.get(S.ghost);
        const good: V3[] = [
          [-21.75, 40, 1.9],
          [-21.75, 40, 4.1],
        ];
        const gp: V3 = [-12, 40 - smooth(span(gh, 0.45, 1)) * 30, 3];
        const gq = P(...gp);
        const gq0 = P(-12, 40, 3);
        return (
          <g opacity={o}>
            {/* the end stringer, ringed */}
            <polygon
              points={pts(
                [
                  [-23.9, 40.2, 0.4],
                  [-19.6, 40.2, 0.4],
                  [-19.6, 40.2, 5.6],
                  [-23.9, 40.2, 5.6],
                ],
                view,
              )}
              fill="none"
              stroke={AMBER_TEXT}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <Txt x={q[0] + 120} y={q[1] - 150} size={32} color={AMBER_TEXT} anchor="start">
              stringer: the thick runner
            </Txt>
            <line x1={q[0] + 130} y1={q[1] - 128} x2={q[0] + 12} y2={q[1] - 40} stroke={AMBER_TEXT} strokeWidth={3} />
            {good.map((g, i) => {
              const r = P(...g);
              const p = clamp01(sc * 2 - i * 0.6);
              const rr = lerp(40, 13, p);
              return (
                <g key={i} opacity={smooth(p * 2)}>
                  <circle cx={r[0]} cy={r[1]} r={rr} fill={p > 0.95 ? KEEP : '#d6dbe2'} />
                  <path d={`M${r[0] - rr * 0.6},${r[1]} h${rr * 1.2} M${r[0]},${r[1] - rr * 0.6} v${rr * 1.2}`} stroke="#22303a" strokeWidth={3} />
                </g>
              );
            })}
            <Tick x={q[0] - 20} y={q[1] + 90} s={1.3} p={smooth(span(sc, 0.8, 1))} />
            <Txt x={q[0] + 50} y={q[1] + 88} size={34} color={KEEP} anchor="start" o={smooth(span(sc, 0.8, 1))}>
              holds
            </Txt>
            {gh > 0.002 && (
              <g>
                <circle cx={gq[0]} cy={gq[1]} r={lerp(40, 13, smooth(span(gh, 0, 0.4)))} fill="#d6dbe2" opacity={(1 - smooth(span(gh, 0.6, 1))) * smooth(gh * 4)} />
                <Cross x={gq0[0]} y={gq0[1]} r={22} p={smooth(span(gh, 0.55, 0.85))} />
                <Txt x={gq0[0] + 36} y={gq0[1] + 64} size={34} color={REJECT} anchor="start" o={smooth(span(gh, 0.55, 0.85))}>
                  gap: nothing
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------------- line 6: the U ---------------- */}
      {(() => {
        const o = 1 - s.get(S.l6Out);
        if (o <= 0.002) return null;
        const a = P(-23.5, 40, 8.5);
        const b = P(23.5, 40, 8.5);
        const l1 = P(-32, 40, 6);
        const l2 = P(-32, 40, CUT_Z);
        const r1 = P(32, 40, 6);
        const r2 = P(32, 40, CUT_Z);
        const op = s.get(S.open);
        const ob = P(0, 40, CUT_Z - 4);
        return (
          <g opacity={o}>
            {op > 0.002 && (
              <g opacity={op}>
                <ellipse cx={ob[0]} cy={ob[1]} rx={view.k * 26} ry={view.k * 11} fill={`url(#${ID}-open)`} />
                <Txt x={ob[0] - 150} y={ob[1] - 40} size={32} color={AMBER_TEXT} anchor="end">
                  open at the back
                </Txt>
              </g>
            )}
            <Ruler x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} p={s.get(S.u47)} label="47 in" off={34} size={38} />
            <Ruler x1={l1[0]} y1={l1[1]} x2={l2[0]} y2={l2[1]} p={s.get(S.u2)} label="2 ft" off={-50} size={38} />
            <Ruler x1={r1[0]} y1={r1[1]} x2={r2[0]} y2={r2[1]} p={s.get(S.u2)} label="2 ft" off={50} size={38} />
          </g>
        );
      })()}

      {/* ---------------- line 7: a lone panel tips ---------------- */}
      {(() => {
        const h = s.get(S.hand);
        const o = 1 - s.get(S.l7Out);
        if (h <= 0.002 || o <= 0.002) return null;
        const a = (alpha * Math.PI) / 180;
        // the top front edge of the panel as it tips back
        const top: V3 = [0, 40 * Math.sin(a) + 6 * Math.cos(a), -40 * Math.cos(a) + 6 * Math.sin(a)];
        const q = proj(view, top);
        const follow = smooth(span(90 - alpha, 0, 25));
        return (
          <g opacity={o}>
            <Arm x={q[0] + 8} y={q[1] + 10} ang={-8} o={h * (1 - follow)} />
            <Arrow x1={q[0] + 210} y1={q[1] - 50} x2={q[0] + 40} y2={q[1] - 50} p={h} />
            <Txt x={1030} y={330} size={36} weight={700} color={REJECT} o={s.get(S.tips)}>
              lean on it: it tips
            </Txt>
            <Txt x={1030} y={390} size={34} o={s.get(S.fence)}>
              a fence panel,
            </Txt>
            <Txt x={1030} y={430} size={34} o={s.get(S.fence)}>
              not furniture
            </Txt>
          </g>
        );
      })()}

      {/* ---------------- line 8: wings at right angles ---------------- */}
      {(() => {
        const o = 1 - s.get(S.l8Out);
        if (o <= 0.002) return null;
        const ang = s.get(S.angles);
        const ps = s.get(S.push2);
        const tw = s.get(S.twist);
        const fq = P(6, 40, 6);
        const arc: string[] = [];
        const n = 30;
        for (let i = 0; i <= Math.round(n * tw); i++) {
          const th = lerp(-0.15, 1.15, i / n) * Math.PI;
          const q = P(Math.cos(th) * 42, 2, -6 + Math.sin(th) * 30);
          arc.push(`${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`);
        }
        const endTh = lerp(-0.15, 1.15, Math.round(n * tw) / n) * Math.PI;
        const e0 = P(Math.cos(endTh) * 42, 2, -6 + Math.sin(endTh) * 30);
        const e1 = P(Math.cos(endTh + 0.08) * 42, 2, -6 + Math.sin(endTh + 0.08) * 30);
        return (
          <g opacity={o}>
            {greenW > 0.002 && (
              <g opacity={greenW}>
                <WireBox view={view} o={[-29.5, 0, CUT_Z]} size={[6, 40, 24]} color={KEEP} dash="none" width={5} fill={KEEP} />
                <WireBox view={view} o={[23.5, 0, CUT_Z]} size={[6, 40, 24]} color={KEEP} dash="none" width={5} fill={KEEP} />
              </g>
            )}
            {tw > 0.002 && (
              <g>
                <path d={arc.join(' ')} fill="none" stroke={AMBER_TEXT} strokeWidth={7} strokeLinecap="round" />
                {tw > 0.9 && <Arrow x1={e0[0]} y1={e0[1]} x2={e1[0]} y2={e1[1]} color={AMBER_TEXT} w={7} />}
              </g>
            )}
            <Arm x={fq[0] + 6} y={fq[1] + 30} ang={30} o={ps} />
            <Arrow x1={fq[0] + 120} y1={fq[1] + 110} x2={fq[0] + 20} y2={fq[1] + 40} p={ps} />
            <Txt x={1060} y={130} size={34} o={ang}>wings at right angles</Txt>
            <Txt x={1060} y={180} size={34} color={AMBER_TEXT} o={tw}>the push has to</Txt>
            <Txt x={1060} y={220} size={34} color={AMBER_TEXT} o={tw}>twist the whole U</Txt>
            <Txt x={1060} y={290} size={36} weight={700} color={KEEP} o={greenW}>they are its feet</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 9 ---------------- */}
      {(() => {
        const sh = s.get(S.shape);
        const p3 = s.get(S.p3);
        const c2 = s.get(S.c2);
        const wob = s.get(S.wobbly);
        const tb = s.get(S.topBox);
        if (p3 <= 0.002) return null;
        const a = P(-23.5, 40, 8.5);
        const b = P(23.5, 40, 8.5);
        const l1 = P(-32, 40, 6);
        const l2 = P(-32, 40, CUT_Z);
        return (
          <g>
            <Txt x={1110} y={150} size={56} weight={800} color={TEXT_ON} o={p3}>3 pallets</Txt>
            <Txt x={1110} y={220} size={56} weight={800} color={AMBER_TEXT} o={c2}>2 cuts</Txt>
            <g opacity={sh}>
              <WireBox view={view} o={[-29.5, 0, CUT_Z]} size={[6, 40, 24]} color={KEEP} dash="none" width={4} p={sh} />
              <WireBox view={view} o={[23.5, 0, CUT_Z]} size={[6, 40, 24]} color={KEEP} dash="none" width={4} p={sh} />
              <WireBox view={view} o={[-23.5, 0, 0]} size={[47, 40, 6]} color={KEEP} dash="none" width={4} p={sh} />
            </g>
            <Ruler x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} p={sh} label="47 in" off={34} size={38} />
            <Ruler x1={l1[0]} y1={l1[1]} x2={l2[0]} y2={l2[1]} p={sh} label="2 ft" off={-50} size={38} />
            <WireBox view={view} o={[-32.5, 46, -3.5]} size={[65, 1.25, 17.5]} p={tb} color={AMBER_TEXT} fill={AMBER} width={4} />
            <Txt x={1110} y={300} size={34} color={AMBER_TEXT} o={wob}>
              still wobbly:
            </Txt>
            <Txt x={1110} y={342} size={34} color={AMBER_TEXT} o={wob}>
              needs a top
            </Txt>
          </g>
        );
      })()}
    </g>
  );
}
const TEXT_ON = '#f3ece2';

export const vizScene = () => scene;
