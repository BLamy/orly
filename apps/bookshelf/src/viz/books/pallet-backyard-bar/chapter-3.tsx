// The Pallet Bar, chapter 3: the 65-inch shelf laid on the U, added up across
// the face, overhung 8 in, screwed into stringers, and shown to stiffen the U.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_TEXT,
  Cross,
  KEEP,
  Motes,
  Plank,
  REJECT,
  Ruler,
  Solids,
  Stool,
  Tick,
  Txt,
  WOOD_TOP,
  WireBox,
  WoodDefs,
  boxFaces,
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
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'pallet-backyard-bar-3';

function centerOn(yaw: number, tilt: number, k: number, p: V3, sx: number, sy: number): View {
  const r = rot({ yaw, tilt, k: 1, cx: 0, cy: 0 }, p);
  return { yaw, tilt, k, cx: sx - k * r[0], cy: sy + k * r[1] };
}
const V0 = centerOn(24, 50, 9.2, [0, 24, -6], 600, 320); // where chapter 2 left it
const VA = centerOn(22, 44, 8.6, [0, 30, -3], 620, 330);
const VS = centerOn(5, 16, 12, [0, 30, 6], 640, 380);
const VB = centerOn(82, 8, 7.2, [0, 32, 14], 760, 330);
const VC = centerOn(24, 44, 7.8, [-16, 30, -6], 640, 330);
const VD = centerOn(14, 58, 15, [-6, 41, 3], 600, 320);
const VF = centerOn(30, 22, 8.6, [0, 22, -3], 600, 330);

const CUT_Z = -18;
const TOP_Y = 41.25;
const SIDE_TOP = (side: number): V3 => [side * 26.5 - 4.75, 40, -21];
const BOARD0: V3 = [-74, 26, -14];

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

  // line 0: where we left off
  go(VA, 0.2, 2.2);
  const recap = ch('recap');
  up(recap, voice.on(0, 'three'), 0.5);
  up(recap, voice.end(0) + 0.4, 0.5, 0);
  const sky = ch('sky');
  up(sky, voice.on(0, 'open'), 0.7);
  up(sky, voice.on(1, 'shelf'), 0.6, 0);

  // line 1: the shelf that already existed
  const shelfIn = ch('shelfIn');
  up(shelfIn, voice.on(1, 'wooden shelf') - 0.2, 1.1, 1, ease.move);
  const existing = ch('existing');
  up(existing, voice.on(1, 'already'), 0.5);
  up(existing, voice.end(1) + 0.3, 0.5, 0);
  const r65 = ch('r65');
  up(r65, voice.on(1, 'sixty-five'), 0.9, 1, ease.draw);
  up(r65, voice.end(2) + 0.3, 0.5, 0);
  const r175 = ch('r175');
  up(r175, voice.on(1, 'seventeen'), 0.8, 1, ease.draw);
  up(r175, voice.end(2) + 0.3, 0.5, 0);

  // line 2: add it up
  const settle = ch('settle');
  up(settle, voice.at(2), 1.0, 1, ease.move);
  go(VS, voice.at(2), 1.4);
  const s47 = ch('s47');
  up(s47, voice.on(2, 'forty-seven'), 0.8, 1, ease.draw);
  const s6 = ch('s6');
  up(s6, voice.on(2, 'six'), 0.6, 1, ease.draw);
  const s3 = ch('s3');
  up(s3, voice.on(2, 'three'), 0.6, 1, ease.draw);
  const sumA = ch('sumA');
  up(sumA, voice.on(2, 'forty-seven,'), 0.4);
  const sumB = ch('sumB');
  up(sumB, voice.on(2, 'plus twelve'), 0.4);
  const sumC = ch('sumC');
  up(sumC, voice.on(2, 'plus six'), 0.4);
  const sumD = ch('sumD');
  up(sumD, voice.on(2, 'sixty-five'), 0.5, 1, ease.pop);
  const segOut = ch('segOut');
  up(segOut, voice.end(2) + 0.3, 0.5);
  const sumOut = ch('sumOut');
  up(sumOut, voice.end(3) + 0.3, 0.5);

  // line 3: eight inches toward you
  go(VB, voice.at(3) - 0.2, 1.7);
  const sumShift = ch('sumShift');
  up(sumShift, voice.at(3) - 0.2, 1.2, 1, ease.move);
  const r8 = ch('r8');
  up(r8, voice.on(3, 'eight'), 0.7, 1, ease.draw);
  up(r8, voice.at(4) + 0.4, 0.5, 0);
  const bar = ch('bar');
  up(bar, voice.on(3, 'shelf and'), 0.5);
  up(bar, voice.on(3, 'eight inches#2') - 0.1, 0.4, 0);
  const elbows = ch('elbows');
  up(elbows, voice.on(3, 'elbows') - 0.1, 0.8, 1, ease.move);
  const stool = ch('stool');
  up(stool, voice.on(3, 'knees') - 0.2, 1.2, 1, ease.move);
  const l3Out = ch('l3Out');
  up(l3Out, voice.end(3) + 0.3, 0.5);

  // line 4: one bought board, cut down the middle
  go(VC, voice.end(3) + 0.3, 1.5);
  const board = ch('board');
  up(board, voice.on(4, 'only lumber') - 0.3, 0.9, 1, ease.move);
  const bought = ch('bought');
  up(bought, voice.on(4, 'bought'), 0.5);
  up(bought, voice.on(4, 'one for each') + 0.8, 0.5, 0);
  const cutLn = ch('cutLn');
  up(cutLn, voice.on(4, 'cut straight'), 0.8, 1, ease.draw);
  const split = ch('split');
  up(split, voice.on(4, 'two pieces') - 0.2, 0.8, 1, ease.move);
  const dims = ch('dims');
  up(dims, voice.on(4, 'two pieces'), 0.5);
  up(dims, voice.end(5) + 0.3, 0.5, 0);
  const fly = ch('fly');
  up(fly, voice.on(4, 'one for each'), 1.2, 1, ease.move);

  // line 5: look through the top; stringer or gap
  go(VD, voice.on(5, 'screws'), 1.6);
  const screwsIn = ch('screwsIn');
  up(screwsIn, voice.on(5, 'driven'), 0.6);
  const glass = ch('glass');
  up(glass, voice.on(5, 'look through') - 0.1, 0.8, 1, ease.move);
  const strLbl = ch('strLbl');
  up(strLbl, voice.on(5, 'stringer'), 0.5);
  const sGood = ch('sGood');
  up(sGood, voice.on(5, 'lands on') - 0.1, 0.9, 1, ease.move);
  const sBad = ch('sBad');
  up(sBad, voice.on(5, 'lands in') - 0.1, 1.6, 1, ease.linear);
  const l5Out = ch('l5Out');
  up(l5Out, voice.end(5) + 0.2, 0.5);
  tl.tween(glass, 0, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6: screws alone, the U leans like a lidless box
  go(VA, voice.at(6), 1.4);
  const lift = ch('lift');
  up(lift, voice.at(6) + 0.2, 1.2, 1, ease.move);
  const joints = ch('joints');
  up(joints, voice.on(6, 'two joints'), 0.5);
  const swing = ch('swing');
  up(swing, voice.on(6, 'wings swing') - 0.1, 0.7);
  const alone = ch('alone');
  up(alone, voice.on(6, 'screws alone'), 0.5);
  const skew = ch('skew');
  up(skew, voice.on(6, 'push') + 0.2, 2.2, 1, ease.move);
  const hand = ch('hand');
  up(hand, voice.on(6, 'push') - 0.2, 0.5, 1, ease.move);
  const boxIcon = ch('boxIcon');
  up(boxIcon, voice.on(6, 'cardboard') - 0.1, 0.6);
  const l6Out = ch('l6Out');
  up(l6Out, voice.end(6) + 0.2, 0.5);

  // line 7: the top ties all three together
  tl.tween(lift, 0, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(skew, 0, { at: voice.at(7), dur: 1.0, ease: ease.move });
  tl.tween(swing, 0, { at: voice.at(7), dur: 0.8, ease: ease.move });
  const loops = ch('loops');
  up(loops, voice.on(7, 'ties'), 1.1, 1, ease.draw);
  const ties = ch('ties');
  up(ties, voice.on(7, 'ties'), 0.5);
  const push2 = ch('push2');
  up(push2, voice.on(7, 'wings') - 0.2, 0.5, 1, ease.move);
  const shiver = ch('shiver');
  up(shiver, voice.on(7, 'swing') - 0.1, 0.8, 1, ease.linear);
  const structure = ch('structure');
  up(structure, voice.on(7, 'structure'), 0.6, 1, ease.pop);
  const notDeco = ch('notDeco');
  up(notDeco, voice.on(7, 'not decoration'), 0.5);
  const l7Out = ch('l7Out');
  up(l7Out, voice.end(7) + 0.2, 0.5);

  // line 8: built; next, the weather
  go(VF, voice.at(8) - 0.3, 1.8);
  const built = ch('built');
  up(built, voice.on(8, 'built'), 0.5);
  const finalR = ch('finalR');
  up(finalR, voice.on(8, 'built') + 0.3, 1.2, 1, ease.draw);
  const weather = ch('weather');
  up(weather, voice.on(8, 'first winter'), 0.7);

  return {
    tl, life, view, recap, sky, shelfIn, existing, r65, r175, settle, s47, s6, s3, sumA, sumB, sumC, sumD, segOut,
    sumOut, sumShift, r8, bar, elbows, stool, l3Out, board, bought, cutLn, split, dims, fly, screwsIn, glass, strLbl, sGood, sBad,
    l5Out, lift, joints, swing, alone, skew, hand, boxIcon, l6Out, loops, ties, push2, shiver, structure, notDeco, l7Out,
    built, finalR, weather,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function plankBox(key: string, o: V3, size: V3, opacity = 1, glass = 0, tone = WOOD_TOP): Face[] {
  const top = (w: number, h: number) => <Plank w={w} h={h} glass={glass} tone={tone} seed={key.length * 7} />;
  const edge = (w: number, h: number) => <rect width={w} height={h} fill="#c9a46a" opacity={1 - glass * 0.75} />;
  return boxFaces({ key, o, size, opacity, topNear: 14, draw: { top, bottom: top, front: edge, back: edge, left: edge, right: edge } });
}

/** wing turned with its raw end forward, swung about its front end by theta degrees */
function wing(side: number, theta: number, opacity = 1): Face[] {
  const t = (theta * Math.PI) / 180;
  const dx = -12 * Math.sin(t);
  const dz = 12 - 12 * Math.cos(t);
  return wingFaces(ID, {
    key: `w${side}`,
    side,
    a: 0,
    b: 24,
    rawB: true,
    psi: 180 * side + theta,
    gap: side < 0 ? -dx : dx,
    back: -dz,
    opacity,
  });
}

function Screw({ x, y, s, o = 1, color = '#d6dbe2' }: { x: number; y: number; s: number; o?: number; color?: string }) {
  if (o <= 0.002) return null;
  // y is the point; the screw stands 3 in tall above it
  const h = 3 * s;
  const w = 0.32 * s;
  const threads: string[] = [];
  for (let i = 1; i < 7; i++) threads.push(`M${x - w * 1.3},${y - h + i * (h / 7.5) + 3} l${w * 2.6},${-4}`);
  return (
    <g opacity={o}>
      <polygon points={`${x - w},${y - h + 4} ${x + w},${y - h + 4} ${x + w * 0.6},${y - 6} ${x},${y} ${x - w * 0.6},${y - 6}`} fill={color} />
      <path d={threads.join(' ')} stroke="#6a7280" strokeWidth={2} />
      <rect x={x - w * 2.6} y={y - h - 4} width={w * 5.2} height={10} rx={4} fill={color} />
    </g>
  );
}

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

const pts = (vs: V3[], v: View) => vs.map((p) => proj(v, p)).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const v0 = s.get(S.view);
  const shiver = s.get(S.shiver);
  const view: View = { ...v0, yaw: v0.yaw + Math.sin(life * 0.16) * 2, cx: v0.cx + Math.sin(shiver * Math.PI * 8) * 3 * (1 - shiver) };
  const P = (x: number, y: number, z: number) => proj(view, [x, y, z]);

  const shelfIn = s.get(S.shelfIn);
  const settle = s.get(S.settle);
  const glass = s.get(S.glass);
  const lift = s.get(S.lift);
  const skew = s.get(S.skew);
  const swing = s.get(S.swing);
  const fly = s.get(S.fly);
  const split = s.get(S.split);
  const board = s.get(S.board);

  // ---------------- the bar ----------------
  const theta = skew * 16 + swing * (1 - skew) * Math.sin(life * 5) * 4;
  const faces: Face[] = [...frontPallet(ID), ...wing(-1, theta), ...wing(1, theta)];
  const shelfDy = (1 - settle) * (12 + Math.sin(life * 1.3) * 1.2) + (1 - shelfIn) * 30 + lift * 34;
  const shelfO = smooth(shelfIn * 1.5) * (1 - smooth(span(lift, 0.3, 1)));
  if (shelfO > 0.002) faces.push(...shelfFaces(shelfDy, shelfO, glass));
  // the bought board and its halves
  if (board > 0.002) {
    [-1, 1].forEach((side) => {
      const half: V3 = [BOARD0[0] + (side < 0 ? 0 : 9.5) + side * split * 4, BOARD0[1] + (1 - board) * 20, BOARD0[2]];
      const dest = SIDE_TOP(side);
      const e = fly;
      const at: V3 = [lerp(half[0], dest[0], e), lerp(half[1], dest[1] + (1 - settle) * 0, e) + Math.sin(e * Math.PI) * 18 + lift * 34, lerp(half[2], dest[2], e)];
      const o = smooth(board * 1.5) * (1 - smooth(span(lift, 0.3, 1)));
      faces.push(...plankBox(`st${side}`, at, [9.5, 1.25, 17.5], o, glass, '#e6c993'));
    });
  }

  // floor
  const floor = pts(
    [
      [-260, 0, -260],
      [260, 0, -260],
      [260, 0, 140],
      [-260, 0, 140],
    ],
    view,
  );
  const tiles: [V3, V3][] = [];
  const PT = { x0: -50, x1: 50, z0: -27, z1: 16 };
  for (let x = PT.x0 + 12.5; x < PT.x1; x += 12.5) tiles.push([[x, 0, PT.z0], [x, 0, PT.z1]]);
  for (let z = PT.z0 + 10.75; z < PT.z1; z += 10.75) tiles.push([[PT.x0, 0, z], [PT.x1, 0, z]]);
  const patioPoly = pts(
    [
      [PT.x0, 0, PT.z0],
      [PT.x1, 0, PT.z0],
      [PT.x1, 0, PT.z1],
      [PT.x0, 0, PT.z1],
    ],
    view,
  );

  // ---------------- side view people (line 3) ----------------
  const l3Out = s.get(S.l3Out);
  const elbows = s.get(S.elbows);
  const stoolP = s.get(S.stool);

  return (
    <g>
      <WoodDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-floor`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#3b2a19" stopOpacity={0.55} />
          <stop offset="1" stopColor="#3b2a19" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${ID}-sky`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#bfe0ff" stopOpacity={0.4} />
          <stop offset="1" stopColor="#bfe0ff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={330} rx={620} ry={340} fill={`url(#${ID}-pool)`} />
      <polygon points={floor} fill={`url(#${ID}-floor)`} />
      <g>
        <polygon points={patioPoly} fill="#6d6a66" opacity={0.28} stroke="#a9a49c" strokeWidth={3} />
        {tiles.map(([a, b], i) => {
          const A = proj(view, a);
          const B = proj(view, b);
          return <line key={i} x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#a9a49c" strokeWidth={1.5} opacity={0.4} />;
        })}
      </g>
      <Motes t={life} o={0.7} />

      {/* stool and seated customer behind the solids in side view */}
      {elbows > 0.002 && l3Out < 0.999 && (
        <g opacity={(1 - l3Out) * smooth(elbows * 2)}>
          {(() => {
            const sz = lerp(31, 24, stoolP);
            const base = P(0, 0, sz);
            return <Stool x={base[0]} y={base[1]} k={view.k} seat={29} />;
          })()}
        </g>
      )}

      {/* the sky over the open U */}
      {s.get(S.sky) > 0.002 && (
        <g opacity={s.get(S.sky)}>
          <polygon
            points={pts(
              [
                [-29.5, 40.5, CUT_Z],
                [29.5, 40.5, CUT_Z],
                [29.5, 40.5, 6],
                [-29.5, 40.5, 6],
              ],
              view,
            )}
            fill="#bfe0ff"
            opacity={0.16}
            stroke="#d8ecff"
            strokeWidth={3}
            strokeDasharray="10 8"
          />
          {(() => {
            const q = P(0, 40, -6);
            return <ellipse cx={q[0]} cy={q[1] - 60} rx={300} ry={120} fill={`url(#${ID}-sky)`} />;
          })()}
        </g>
      )}

      <Solids view={view} faces={faces} />

      {/* ---------------- line 0 ---------------- */}
      {(() => {
        const o = s.get(S.recap);
        const so = s.get(S.sky);
        return (
          <g>
            <Txt x={1080} y={150} size={40} weight={800} o={o}>3 pallets,</Txt>
            <Txt x={1080} y={198} size={34} o={o}>screwed together</Txt>
            <Txt x={P(0, 40, -6)[0]} y={P(0, 40, -6)[1] - 150} size={34} color="#cfe6ff" o={so}>open to the sky</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 1: the shelf ---------------- */}
      {(() => {
        const dy = shelfDy;
        const a = P(-32.5, 40 + dy + 1.25, -3.5);
        const b = P(32.5, 40 + dy + 1.25, -3.5);
        const c1 = P(32.5, 40 + dy + 1.25, -3.5);
        const c2 = P(32.5, 40 + dy + 1.25, 14);
        return (
          <g>
            <Ruler x1={a[0]} y1={a[1] - 16} x2={b[0]} y2={b[1] - 16} p={s.get(S.r65)} label="65 in" off={-30} size={38} />
            <Ruler x1={c1[0] + 16} y1={c1[1]} x2={c2[0] + 16} y2={c2[1]} p={s.get(S.r175)} label="17.5 in" off={-62} size={36} />
            <Txt x={1080} y={430} size={34} color="#efe3c8" o={s.get(S.existing)}>an existing shelf</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 2: add it up ---------------- */}
      {(() => {
        const o = 1 - s.get(S.segOut);
        if (o <= 0.002 || s.get(S.s47) <= 0.002) return null;
        const y = TOP_Y;
        const z = 14.4;
        const seg = (x0: number, x1: number, p: number, color: string, label: string, lift2 = 0) => {
          if (p <= 0.002) return null;
          const A = P(x0, y, z);
          const B = P(x1, y, z);
          const mx = lerp(A[0], B[0], 0.5);
          const my = lerp(A[1], B[1], 0.5);
          return (
            <g>
              <line x1={A[0]} y1={A[1] + 14} x2={lerp(A[0], B[0], p)} y2={lerp(A[1], B[1], p) + 14} stroke={color} strokeWidth={10} strokeLinecap="butt" />
              <line x1={A[0]} y1={A[1] + 4} x2={A[0]} y2={A[1] + 24} stroke="#120c07" strokeWidth={3} />
              <Txt x={mx} y={my + 48 + lift2} size={34} weight={800} color={color} o={smooth(span(p, 0.5, 1))}>
                {label}
              </Txt>
            </g>
          );
        };
        return (
          <g opacity={o}>
            {seg(-23.5, 23.5, s.get(S.s47), '#e0b277', '47')}
            {seg(-29.5, -23.5, s.get(S.s6), '#c58b4a', '6')}
            {seg(23.5, 29.5, s.get(S.s6), '#c58b4a', '6')}
            {seg(-32.5, -29.5, s.get(S.s3), AMBER_TEXT, '3', 34)}
            {seg(29.5, 32.5, s.get(S.s3), AMBER_TEXT, '3', 34)}
          </g>
        );
      })()}
      {(() => {
        const o = 1 - s.get(S.sumOut);
        if (o <= 0.002 || s.get(S.sumA) <= 0.002) return null;
        const sh = s.get(S.sumShift);
        return (
          <g opacity={o} transform={`translate(${-330 * sh} ${-10 * sh}) translate(640 92) scale(${1 - 0.3 * sh}) translate(-640 -92)`}>
            <Txt x={420} y={70} size={58} weight={800} color="#e0b277" o={s.get(S.sumA)}>47</Txt>
            <Txt x={545} y={70} size={58} weight={800} color="#c58b4a" o={s.get(S.sumB)}>+ 12</Txt>
            <Txt x={680} y={70} size={58} weight={800} color={AMBER_TEXT} o={s.get(S.sumC)}>+ 6</Txt>
            <Txt x={880} y={70} size={64} weight={800} color={KEEP} o={s.get(S.sumD)}>= 65 in</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 3: the overhang, from the side ---------------- */}
      <Txt x={P(0, 50, 10)[0]} y={P(0, 50, 10)[1] - 40} size={36} weight={700} color={AMBER_TEXT} o={s.get(S.bar)}>
        shelf → bar
      </Txt>
      {(elbows > 0.002 || stoolP > 0.002) && l3Out < 0.999 && (
        <g opacity={1 - l3Out} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {(() => {
            // a customer seated on the stool, side view; z grows to the right
            const k = view.k;
            const sz = lerp(31, 24, stoolP);
            const hip = P(0, 31, sz - 1);
            const knee = P(0, 32.5, sz - 13);
            const foot = P(0, 2, sz - 11);
            const sh = P(0, 52, sz - 4);
            const head = P(0, 60.5, sz - 5);
            const elb = P(0, 42.6, lerp(14, 11.5, stoolP));
            const handP = P(0, 42.6, lerp(5, 2.5, stoolP));
            const col = '#aab0b9';
            return (
              <g opacity={smooth(elbows * 2)}>
                <path d={`M${hip[0]},${hip[1]} L${knee[0]},${knee[1]} L${foot[0]},${foot[1]}`} stroke={col} strokeWidth={k * 4.6} />
                <path d={`M${hip[0]},${hip[1]} L${sh[0]},${sh[1]}`} stroke={col} strokeWidth={k * 7} />
                <circle cx={head[0]} cy={head[1]} r={k * 4.2} fill={col} />
                <path d={`M${sh[0]},${sh[1]} L${elb[0]},${elb[1]} L${handP[0]},${handP[1]}`} stroke="#c3c8cf" strokeWidth={k * 3.2} />
                <Txt x={head[0] + 60} y={head[1] + 10} size={34} color={AMBER_TEXT} anchor="start" o={elbows}>elbows above</Txt>
                <Txt x={knee[0] - 70} y={knee[1] + 50} size={34} color={AMBER_TEXT} anchor="end" o={stoolP}>knees below</Txt>
                <circle cx={knee[0]} cy={knee[1]} r={k * 3.4} fill="none" stroke={AMBER_TEXT} strokeWidth={4} opacity={stoolP} />
                <circle cx={elb[0]} cy={elb[1]} r={k * 3} fill="none" stroke={AMBER_TEXT} strokeWidth={4} opacity={elbows} />
              </g>
            );
          })()}
        </g>
      )}
      {/* the 8 in ruler sits over the customer's arm */}
      {(() => {
        const p8 = s.get(S.r8);
        const A = P(0, 42, 6);
        const B = P(0, 42, 14);
        return <Ruler x1={A[0]} y1={A[1] - 12} x2={B[0]} y2={B[1] - 12} p={p8} label="8 in" off={-30} size={40} tick={8} />;
      })()}

      {/* ---------------- line 4: one bought board ---------------- */}
      {(() => {
        const o = s.get(S.bought);
        if (o <= 0.002 || board <= 0.002) return null;
        const q = P(BOARD0[0] + 9.5, BOARD0[1] + 1.25, BOARD0[2] - 2);
        const cl = s.get(S.cutLn) * (1 - smooth(span(split, 0, 0.4)));
        const A = P(BOARD0[0] + 9.5, BOARD0[1] + 1.3, BOARD0[2]);
        const B = P(BOARD0[0] + 9.5, BOARD0[1] + 1.3, BOARD0[2] + 17.5);
        return (
          <g opacity={o}>
            <g transform={`translate(${q[0] - 150} ${q[1] - 150})`}>
              <path d="M0,0 h70 l26,26 l-26,26 h-70 z" fill="#f1e6cf" />
              <circle cx={74} cy={26} r={6} fill="#120c07" />
            </g>
            <Txt x={q[0] - 36} y={q[1] - 124} size={34} anchor="start">one bought board</Txt>
            <Txt x={q[0] - 36} y={q[1] - 86} size={30} weight={800} color={AMBER_TEXT} anchor="start">19 × 17.5 in</Txt>
            {cl > 0.002 && <line x1={A[0]} y1={A[1]} x2={lerp(A[0], B[0], cl)} y2={lerp(A[1], B[1], cl)} stroke="#ffd27a" strokeWidth={5} strokeDasharray="12 8" />}
          </g>
        );
      })()}
      {(() => {
        const o = s.get(S.dims) * (1 - s.get(S.l5Out) * 0);
        if (o <= 0.002) return null;
        return (
          <g opacity={o}>
            <Txt x={1090} y={440} size={34} weight={700}>2 pieces:</Txt>
            <Txt x={1090} y={484} size={38} weight={800} color={AMBER_TEXT}>17.5 × 9.5 in</Txt>
            <Txt x={1090} y={526} size={26}>big top covers 3.5 in more;</Txt>
            <Txt x={1090} y={560} size={26}>the last 3 in stay open</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 5: look through the top ---------------- */}
      {(() => {
        const o = 1 - s.get(S.l5Out);
        const si = s.get(S.screwsIn);
        if (si <= 0.002 || o <= 0.002) return null;
        const gd = s.get(S.sGood);
        const bd = s.get(S.sBad);
        const k = view.k;
        const goodAt = P(0, TOP_Y + lerp(6, 0, gd), 3);
        const fall = smooth(span(bd, 0.45, 1));
        const badAt = P(-12, TOP_Y + lerp(6, 0, smooth(span(bd, 0, 0.4))) - fall * 30, 3);
        const badRing = P(-12, TOP_Y, 3);
        const stq = P(0, 40, 3);
        return (
          <g opacity={o}>
            <Screw x={goodAt[0]} y={goodAt[1]} s={k} o={si} color={gd > 0.95 ? KEEP : '#d6dbe2'} />
            <Screw x={badAt[0]} y={badAt[1]} s={k} o={si * (1 - fall)} />
            {gd > 0.95 && <circle cx={stq[0]} cy={stq[1]} r={k * 2.4} fill={KEEP} opacity={0.35} />}
            <Txt x={stq[0] + 70} y={stq[1] + 60} size={34} color={KEEP} anchor="start" o={smooth(span(gd, 0.9, 1))}>grips</Txt>
            <Tick x={stq[0] + 40} y={stq[1] + 62} s={1.1} p={smooth(span(gd, 0.9, 1))} />
            <Cross x={badRing[0]} y={badRing[1]} r={20} p={smooth(span(bd, 0.55, 0.85))} />
            <Txt x={badRing[0]} y={badRing[1] + 74} size={34} color={REJECT} o={smooth(span(bd, 0.55, 0.85))}>gap: nothing</Txt>
            <g opacity={s.get(S.strLbl)}>
              <Txt x={stq[0] + 200} y={stq[1] - 150} size={32} color={AMBER_TEXT} anchor="start">stringer: the thick post</Txt>
              <line x1={stq[0] + 210} y1={stq[1] - 130} x2={stq[0] + 30} y2={stq[1] - 16} stroke={AMBER_TEXT} strokeWidth={3} />
              <polygon
                points={pts(
                  [
                    [-2.1, 40.2, 0.5],
                    [2.1, 40.2, 0.5],
                    [2.1, 40.2, 5.5],
                    [-2.1, 40.2, 5.5],
                  ],
                  view,
                )}
                fill="none"
                stroke={AMBER_TEXT}
                strokeWidth={4}
              />
            </g>
          </g>
        );
      })()}

      {/* ---------------- line 6: screws alone ---------------- */}
      {(() => {
        const o = 1 - s.get(S.l6Out);
        if (o <= 0.002) return null;
        const j = s.get(S.joints);
        const h = s.get(S.hand);
        const bx = s.get(S.boxIcon);
        const tr = (theta * Math.PI) / 180;
        const corner = P(29.5 - 24 * Math.sin(tr), 40, 6 - 24 * Math.cos(tr));
        const sk = skew;
        return (
          <g opacity={o}>
            {skew > 0.01 && (
              <g opacity={smooth(skew * 3)}>
                <WireBox view={view} o={[-29.5, 0, CUT_Z]} size={[6, 40, 24]} color="#e9dfcf" width={2.5} />
                <WireBox view={view} o={[23.5, 0, CUT_Z]} size={[6, 40, 24]} color="#e9dfcf" width={2.5} />
              </g>
            )}
            {[-1, 1].map((side) => {
              const q = P(side * 23.5, 40.5, 3);
              return (
                <g key={side} opacity={j}>
                  <circle cx={q[0]} cy={q[1]} r={13} fill={KEEP} />
                  <path d={`M${q[0] - 7},${q[1]} h14 M${q[0]},${q[1] - 7} v14`} stroke="#123" strokeWidth={3} />
                </g>
              );
            })}
            <Arm x={corner[0] + 10} y={corner[1]} ang={-8} o={h} />
            <Txt x={1060} y={150} size={34} weight={700} o={s.get(S.alone)}>screws alone:</Txt>
            <Txt x={1060} y={194} size={34} weight={700} color={REJECT} o={s.get(S.swing)}>the wings swing</Txt>
            {bx > 0.002 && (
              <g opacity={bx} transform={`translate(1060 400)`}>
                {/* a lidless box, leaning the same way */}
                {(() => {
                  const d = 50 * sk;
                  const W = 120;
                  const H = 80;
                  const D = 50;
                  const f = `${-W / 2 + d},${-H} ${W / 2 + d},${-H} ${W / 2},0 ${-W / 2},0`;
                  const back = `${-W / 2 + D + d},${-H - D * 0.6} ${W / 2 + D + d},${-H - D * 0.6} ${W / 2 + D},${-D * 0.6} ${-W / 2 + D},${-D * 0.6}`;
                  return (
                    <g strokeLinejoin="round">
                      <polygon points={back} fill="#8a6a45" stroke="#c9a46a" strokeWidth={3} />
                      <polygon points={`${W / 2 + d},${-H} ${W / 2 + D + d},${-H - D * 0.6} ${W / 2 + D},${-D * 0.6} ${W / 2},0`} fill="#a07c50" stroke="#c9a46a" strokeWidth={3} />
                      <polygon points={f} fill="#b88f5c" stroke="#e0bf86" strokeWidth={3} />
                    </g>
                  );
                })()}
                <Txt x={20} y={48} size={30}>a box with no lid</Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------------- line 7: the top ties it together ---------------- */}
      {(() => {
        const o = 1 - s.get(S.l7Out);
        if (o <= 0.002) return null;
        const lp = s.get(S.loops);
        const src = P(0, TOP_Y + 0.5, 5);
        const dests: V3[] = [
          [0, 20, 6],
          [-26.5, 26, -10],
          [26.5, 26, -10],
        ];
        const ps = s.get(S.push2);
        const corner = P(29.5, 40, CUT_Z);
        return (
          <g opacity={o}>
            {lp > 0.002 &&
              dests.map((d, i) => {
                const q = proj(view, d);
                const mx = (src[0] + q[0]) / 2 + (i === 0 ? 70 : 0);
                const my = Math.min(src[1], q[1]) - 120;
                const L = 900;
                return (
                  <path
                    key={i}
                    d={`M${src[0]},${src[1]} Q${mx},${my} ${q[0]},${q[1]}`}
                    fill="none"
                    stroke={AMBER_TEXT}
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={L}
                    strokeDashoffset={L * (1 - lp)}
                  />
                );
              })}
            {lp > 0.002 &&
              dests.map((d, i) => {
                const q = proj(view, d);
                return <circle key={`c${i}`} cx={q[0]} cy={q[1]} r={9} fill={AMBER_TEXT} opacity={smooth(span(lp, 0.8, 1))} />;
              })}
            <Arm x={corner[0] + 10} y={corner[1]} ang={-8} o={ps * (1 - s.get(S.structure))} />
            <Txt x={1070} y={150} size={34} o={s.get(S.ties)}>the top ties</Txt>
            <Txt x={1070} y={192} size={34} o={s.get(S.ties)}>all three together</Txt>
            <Txt x={P(0, TOP_Y, -3.5)[0] - 40} y={P(0, TOP_Y, -3.5)[1] - 120} size={84} weight={800} color={AMBER_TEXT} o={s.get(S.structure)}>
              structure
            </Txt>
            <Txt x={1070} y={260} size={34} color="#cfc4b6" o={s.get(S.notDeco)}>not decoration</Txt>
          </g>
        );
      })()}

      {/* ---------------- line 8: built ---------------- */}
      {(() => {
        const b = s.get(S.built);
        if (b <= 0.002) return null;
        const fr = s.get(S.finalR);
        const a65 = P(-32.5, TOP_Y + 0.4, -3.5);
        const b65 = P(32.5, TOP_Y + 0.4, -3.5);
        const o8 = P(-32.5, TOP_Y, 6);
        const e8 = P(-32.5, TOP_Y, 14);
        const a47 = P(-23.5, 8, 6.2);
        const b47 = P(23.5, 8, 6.2);
        const w = s.get(S.weather);
        return (
          <g>
            <Ruler x1={a65[0]} y1={a65[1] - 18} x2={b65[0]} y2={b65[1] - 18} p={fr} label="65 in" off={-30} size={36} />
            <Ruler x1={o8[0] - 16} y1={o8[1]} x2={e8[0] - 16} y2={e8[1]} p={fr} label="8 in" off={44} size={34} />
            <Ruler x1={a47[0]} y1={a47[1]} x2={b47[0]} y2={b47[1]} p={fr} label="47 in" off={-28} size={34} />
            <Txt x={1090} y={150} size={64} weight={800} color={KEEP} o={b}>Built</Txt>
            {w > 0.002 && (
              <g opacity={w}>
                {Array.from({ length: 16 }, (_, i) => {
                  const x = 120 + ((i * 197) % 1040);
                  const y = 60 + ((i * 113 + life * (i % 2 ? 26 : 40)) % 440);
                  if (i % 2) {
                    return (
                      <g key={i} stroke="#e6f2ff" strokeWidth={3} strokeLinecap="round" opacity={0.75}>
                        <line x1={x - 9} y1={y} x2={x + 9} y2={y} />
                        <line x1={x - 4.5} y1={y - 8} x2={x + 4.5} y2={y + 8} />
                        <line x1={x - 4.5} y1={y + 8} x2={x + 4.5} y2={y - 8} />
                      </g>
                    );
                  }
                  return <line key={i} x1={x} y1={y} x2={x - 6} y2={y + 22} stroke="#9fcbff" strokeWidth={3} strokeLinecap="round" opacity={0.6} />;
                })}
                <Txt x={1090} y={232} size={34} color="#cfe6ff">next: weather</Txt>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}


export const vizScene = () => scene;
