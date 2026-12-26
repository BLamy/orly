// How to Build a Shed, chapter 1: one 8 ft cube swallows the clutter, is built from whole boards and sheets, and is
// set down on a lawn that falls 12 in, so one corner hangs in the air.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BAD,
  BOARD,
  Backlight,
  Barrow,
  Bike,
  Check,
  CubeFrame,
  DIM,
  Dim,
  GOOD,
  INK,
  LAWN,
  LEVEL,
  Label,
  Lawn,
  LevelLine,
  Mower,
  SHED,
  SHED_LINE,
  SHEET,
  Solids,
  Tools,
  box,
  clamp,
  lerp,
  projector,
  shift,
  stag,
  view,
} from './cast';
import type { Solid, View } from './cast';

const voice = voiceTrack(recording);
const ID = 'how-to-build-a-shed-1';

// The views. One projection; the camera only turns, tips and moves.
const V_YARD = view(36, 26, 29, 880, 330, 4, 4, 3.4);
const V_CLOSE = view(34, 27, 37, 700, 300, 4, 4, 3.6);
const V_STACK = view(36, 26, 27, 760, 300, 2, 4, 3.4);
const V_LEFT = view(36, 26, 28, 360, 300, 4, 4, 3.6);
const V_DIG = view(28, 13, 31, 800, 250, 2, 4, 2.2);
const V_SIDE = view(17, 6, 40, 660, 292, 4, 4, 3.6);
const V_END = view(19, 7, 40, 790, 285, 4, 4, 3.6);

// The clutter: where each piece stands in the yard, and where it ends up inside the cube (offsets from the cube's
// floor centre, at a smaller scale).
const CLUTTER = [
  { name: 'bikes', x: 140, y: 470, inX: -46, inY: -6, kind: 'bikes' },
  { name: 'lawnmower', x: 330, y: 480, inX: 38, inY: 4, kind: 'mower' },
  { name: 'wheelbarrow', x: 510, y: 470, inX: 4, inY: 22, kind: 'barrow' },
  { name: 'garden tools', x: 700, y: 488, inX: 60, inY: -18, kind: 'tools' },
] as const;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  const cam = tl.channel<View>('cam', V_YARD);
  const drop = tl.channel('drops', [0, 0, 0, 0]);
  const spot = tl.channel('spot', 0);
  const cube = tl.channel('cube', 0);
  const e8 = tl.channel('e8', [0, 0, 0]);
  const name = tl.channel('name', 0);
  const swallow = tl.channel('swallow', 0);
  const clutterOut = tl.channel('clutterOut', 1);
  const boards = tl.channel('boards', 0);
  const boardOp = tl.channel('boardOp', 0);
  const sheets = tl.channel('sheets', 0);
  const seam = tl.channel('seam', 0);
  const stack = tl.channel('stack', 0);
  const tag = tl.channel('tag', 0);
  const scrap = tl.channel('scrap', 0);
  const stackOp = tl.channel('stackOp', 1);
  const bar = tl.channel('bars', [0, 0]);
  const tall = tl.channel('tall', 0);
  const plug = tl.channel('plug', 0);
  const stamp = tl.channel('stamp', 0);
  const flip = tl.channel('flip', 0);
  const rulesOp = tl.channel('rulesOp', 1);
  const dig = tl.channel('dig', 0);
  const phone = tl.channel('phone', 0);
  const flag = tl.channel('flag', 0);
  const free = tl.channel('free', 0);
  const digOp = tl.channel('digOp', 1);
  const lift = tl.channel('lift', 0);
  const slope = tl.channel('slope', 0);
  const sideDim = tl.channel('sideDim', 0);
  const air = tl.channel('air', 0);
  const level = tl.channel('level', 0);
  const pieces = tl.channel('pieces', 0);
  const pulse = tl.channel('pulse', 0);
  const motto = tl.channel('motto', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — the clutter drops in, and the empty spot asks where it goes
  tl.tween(drop, [1, 0, 0, 0], { at: voice.on(0, 'bikes') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(drop, [1, 1, 0, 0], { at: voice.on(0, 'lawnmower') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(drop, [1, 1, 1, 0], { at: voice.on(0, 'wheelbarrow') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(drop, [1, 1, 1, 1], { at: voice.on(0, 'garden') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(spot, 1, { at: voice.on(0, 'nowhere') - 0.1, dur: 0.6, ease: ease.enter });

  // 1 — the cube draws itself, is measured three ways, and swallows the heap
  tl.tween(cube, 1, { at: voice.on(1, 'shed'), dur: 1.8, ease: ease.draw });
  tl.tween(spot, 0, { at: voice.on(1, 'shed'), dur: 0.6, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(1, 'eight-foot') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(e8, [1, 0, 0], { at: voice.on(1, 'eight-foot'), dur: 0.5, ease: ease.enter });
  tl.tween(e8, [1, 1, 0], { at: voice.on(1, 'eight-foot') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(e8, [1, 1, 1], { at: voice.on(1, 'cube'), dur: 0.5, ease: ease.enter });
  tl.tween(swallow, 1, { at: voice.on(1, 'swallow'), dur: 1.3, ease: ease.move });

  // 2 — closer: three whole boards snap onto three edges, two whole sheets tile the floor
  tl.tween(clutterOut, 0, { at: voice.end(1) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(e8, [0, 0, 0], { at: voice.on(2, 'Boards'), dur: 0.4, ease: ease.enter });
  tl.tween(cam, V_CLOSE, { at: voice.at(2), dur: 1.6, ease: ease.move });
  tl.tween(boardOp, 1, { at: voice.on(2, 'Boards') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(boards, 1, { at: voice.on(2, 'Boards') - 0.1, dur: 1.8, ease: ease.move });
  tl.tween(sheets, 1, { at: voice.on(2, 'sheet goods'), dur: 1.6, ease: ease.move });
  tl.tween(seam, 1, { at: voice.on(2, 'almost nothing'), dur: 0.6, ease: ease.enter });

  // 3 — the pieces stack beside the cube; the price; the tiny scrap pile
  tl.tween(cam, V_STACK, { at: voice.at(3), dur: 1.4, ease: ease.move });
  tl.tween(stack, 1, { at: voice.at(3), dur: 1.6, ease: ease.move });
  tl.tween(seam, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(tag, 1, { at: voice.on(3, 'twelve hundred') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(scrap, 1, { at: voice.on(3, 'scrap'), dur: 0.6, ease: ease.pop });
  tl.tween(stackOp, 0, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.enter });

  // 4 — the cube moves left; the three rules of one city, then the stamp
  tl.tween(cam, V_LEFT, { at: voice.at(4), dur: 1.4, ease: ease.move });
  tl.tween(bar, [1, 0], { at: voice.on(4, 'one hundred') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bar, [1, 1], { at: voice.on(4, 'square feet'), dur: 0.9, ease: ease.move });
  tl.tween(tall, 1, { at: voice.on(4, 'eight feet tall'), dur: 0.6, ease: ease.enter });
  tl.tween(plug, 1, { at: voice.on(4, 'never wired'), dur: 0.7, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(4, 'permit') - 0.1, dur: 0.5, ease: ease.pop });

  // 5 — your city may differ; then down to the soil: call first, the line is marked, it is free
  tl.tween(flip, 1, { at: voice.on(5, 'Check'), dur: 0.7, ease: ease.move });
  tl.tween(rulesOp, 0, { at: voice.after(5, 'anything') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(cam, V_DIG, { at: voice.on(5, 'And'), dur: 1.4, ease: ease.move });
  tl.tween(dig, 1, { at: voice.on(5, 'dig') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(phone, 1, { at: voice.on(5, 'call first') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(flag, 1, { at: voice.on(5, 'buried utility'), dur: 0.9, ease: ease.pop });
  tl.tween(free, 1, { at: voice.on(5, 'costs nothing') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(digOp, 0, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.enter });

  // 6 — side view: the lawn tips 12 in over 8 ft, the cube is set down, a corner floats
  tl.tween(cam, V_SIDE, { at: voice.at(6), dur: 1.8, ease: ease.move });
  tl.tween(lift, 1.0, { at: voice.at(6), dur: 1.4, ease: ease.move });
  tl.tween(slope, 1, { at: voice.on(6, 'lawn drops') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(sideDim, 1, { at: voice.on(6, 'foot'), dur: 0.7, ease: ease.enter });
  tl.tween(lift, 0, { at: voice.on(6, 'Set'), dur: 1.3, ease: ease.move });
  tl.tween(air, 1, { at: voice.on(6, 'floats') - 0.1, dur: 0.7, ease: ease.enter });

  // 7 — one level cube, whole boards and sheets, the ground pulses, the motto
  tl.tween(cam, V_END, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(level, 1, { at: voice.on(7, 'level cube') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(pieces, 1, { at: voice.on(7, 'whole boards'), dur: 0.9, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(7, 'ground'), dur: 1.8, ease: ease.linear });
  tl.tween(motto, 1, { at: voice.on(7, 'Convincing'), dur: 0.8, ease: ease.enter });

  return {
    tl,
    life,
    cam,
    drop,
    spot,
    cube,
    e8,
    name,
    swallow,
    clutterOut,
    boards,
    boardOp,
    sheets,
    seam,
    stack,
    tag,
    scrap,
    stackOp,
    bar,
    tall,
    plug,
    stamp,
    flip,
    rulesOp,
    dig,
    phone,
    flag,
    free,
    digOp,
    lift,
    slope,
    sideDim,
    air,
    level,
    pieces,
    pulse,
    motto,
  };
}
const scene = buildScene();

function ClutterIcon({ kind }: { kind: string }) {
  if (kind === 'bikes')
    return (
      <g>
        <g transform="translate(34,-14) scale(0.92)" opacity={0.75}>
          <Bike />
        </g>
        <g transform="translate(-26,0)">
          <Bike />
        </g>
      </g>
    );
  if (kind === 'mower') return <Mower />;
  if (kind === 'barrow') return <Barrow />;
  return <Tools />;
}

/** the lumberyard's pieces: where they are while on the cube, and where they lie in the stack */
function pieceSolids(boards: number, sheets: number, stack: number, op: number): Solid[] {
  const out: Solid[] = [];
  const T = 0.42; // drawn thickness of a board, ft
  // three boards, one along each direction of the cube
  const homes = [
    box(0, -T, 0, 8, T, T), // along the front bottom edge
    box(8, 0, 0, T, 8, T), // along the right bottom edge
    box(-T, -T, 0, T, T, 8), // up the front left post
  ];
  const starts = [
    [-9, 0, 0],
    [0, -9, 0],
    [0, 0, 9],
  ];
  const piles = [
    box(-11.5, 1, 0, 8, 0.9, T),
    box(-11.5, 2, 0, 8, 0.9, T),
    box(-11.5, 1.5, T, 8, 0.9, T),
  ];
  homes.forEach((h, i) => {
    const u = stag(boards, i, 3, 1.2);
    if (u <= 0) return;
    const [sx, sy, sz] = starts[i];
    const placed = shift(h, sx * (1 - u), sy * (1 - u), sz * (1 - u));
    const pts = placed.map((p, k) => {
      const q = piles[i][k];
      return [lerp(p[0], q[0], stack), lerp(p[1], q[1], stack), lerp(p[2], q[2], stack)] as [number, number, number];
    });
    out.push({ pts, color: BOARD, op: op * clamp(u * 3) });
  });
  // two sheets on the floor face
  for (let i = 0; i < 2; i++) {
    const u = stag(sheets, i, 2, 1.4);
    if (u <= 0) continue;
    const h = shift(box(i * 4, 0, 0.02, 4, 8, 0.16), 0, 0, 5 * (1 - u));
    const pile = box(-11.5, 0.8, 2 * T + 0.02 + i * 0.18, 8, 4, 0.16);
    // the sheet turns as it goes to the pile: blend corner by corner to the pile's corners
    const order = [1, 3, 0, 2, 5, 7, 4, 6];
    const pts = h.map((p, k) => {
      const q = pile[order[k]];
      return [lerp(p[0], q[0], stack), lerp(p[1], q[1], stack), lerp(p[2], q[2], stack)] as [number, number, number];
    });
    out.push({ pts, color: SHEET, op: op * clamp(u * 3), bias: -0.5 });
  }
  return out;
}

export function Render({ s }: { s: SceneState }) {
  const t = s.t;
  const life = s.get(scene.life);
  const V = s.get(scene.cam);
  const sway = 5 * Math.sin(life * Math.PI * 2 * 2.2);
  const P = projector({ ...V, yaw: V.yaw + sway });
  const [d0, d1, d2, d3] = s.get(scene.drop);
  const drops = [d0, d1, d2, d3];
  const spot = s.get(scene.spot);
  const cube = s.get(scene.cube);
  const e8 = s.get(scene.e8);
  const name = s.get(scene.name);
  const swallow = s.get(scene.swallow);
  const clutterOut = s.get(scene.clutterOut);
  const boards = s.get(scene.boards);
  const boardOp = s.get(scene.boardOp);
  const sheets = s.get(scene.sheets);
  const seam = s.get(scene.seam);
  const stack = s.get(scene.stack);
  const tag = s.get(scene.tag);
  const scrap = s.get(scene.scrap);
  const stackOp = s.get(scene.stackOp);
  const [b120, b64] = s.get(scene.bar);
  const tall = s.get(scene.tall);
  const plug = s.get(scene.plug);
  const stamp = s.get(scene.stamp);
  const flip = s.get(scene.flip);
  const rulesOp = s.get(scene.rulesOp);
  const dig = s.get(scene.dig);
  const phone = s.get(scene.phone);
  const flag = s.get(scene.flag);
  const free = s.get(scene.free);
  const digOp = s.get(scene.digOp);
  const lift = s.get(scene.lift);
  const slope = s.get(scene.slope);
  const sideDim = s.get(scene.sideDim);
  const air = s.get(scene.air);
  const level = s.get(scene.level);
  const pieces = s.get(scene.pieces);
  const pulse = s.get(scene.pulse);
  const motto = s.get(scene.motto);

  const lawnO = {
    drop: slope,
    x0: -26,
    x1: 13,
    y0: -2.5,
    y1: 11,
    depth: 3.2,
    pulse: pulse > 0 && pulse < 1 ? Math.sin(pulse * Math.PI * 3) ** 2 : 0,
  };
  const floor = P(4, 4, lift);

  // the cube's edges: 0 front bottom (x), 1 right bottom (y), 4 front-left post (z); top ring 8..11
  const hi: number[] = [];
  if (e8[0] > 0.5) hi.push(0);
  if (e8[1] > 0.5) hi.push(1);
  if (e8[2] > 0.5 || tall > 0.5) hi.push(7);
  const lab = (a: [number, number, number], b: [number, number, number], dx: number, dy: number) => {
    const pa = P(a[0], a[1], a[2] + lift);
    const pb = P(b[0], b[1], b[2] + lift);
    return [(pa[0] + pb[0]) / 2 + dx, (pa[1] + pb[1]) / 2 + dy] as const;
  };
  const L0 = lab([0, 0, 0], [8, 0, 0], -18, 34);
  const L1 = lab([8, 0, 0], [8, 8, 0], 40, 26);
  const L2 = lab([0, 8, 0], [0, 8, 8], -46, 0);
  const LB = lab([0, 0, 0], [0, 0, 8], 0, 0);

  // the price tag swings on its string and settles
  const swing = tag > 0 ? 16 * Math.exp(-tag * 3.2) * Math.cos(tag * 14) : 0;
  const tagOp = clamp(tag * 6) * stackOp;

  // the side view's wedge of air under the floor, on the front face
  const w0 = P(0, 0, 0);
  const w1 = P(8, 0, 0);
  const w2 = P(8, 0, -slope);
  const airPath = `M${w0[0]},${w0[1]}L${w1[0]},${w1[1]}L${w2[0]},${w2[1]}Z`;

  const stampText = flip < 0.5 ? 'no permit needed' : 'your city may differ';
  const stampSub = flip < 0.5 ? 'in this city' : 'check first';
  const stampCol = flip < 0.5 ? GOOD : LEVEL;
  const flipK = Math.abs(Math.cos(flip * Math.PI));

  // the buried line runs along the soil's cut face
  const dA = P(-15, -2.5, -1.7);
  const dB = P(lerp(-15, 13, dig), -2.5, -1.7);
  const flagBase = P(-9, -2.5, 0);
  const ring = phone > 0 && phone < 1 ? phone : 0;

  return (
    <g>
      <Backlight id={ID} x={lerp(880, 640, clamp(t / 20))} y={320} />
      <Lawn o={lawnO} P={P} id={ID} />

      {/* the empty spot: a dashed footprint and a question */}
      {spot > 0.003 && (
        <g opacity={spot}>
          <path
            d={`M${[P(0, 0, 0), P(8, 0, 0), P(8, 8, 0), P(0, 8, 0)].map((p) => `${p[0]},${p[1]}`).join('L')}Z`}
            fill={SHED}
            fillOpacity={0.25}
            stroke={SHED_LINE}
            strokeWidth={3}
            strokeDasharray="12 9"
          />
          <Label x={floor[0]} y={floor[1] - 130 - 10 * Math.sin(life * 60)} size={130} color={SHED_LINE} weight={700}>
            ?
          </Label>
        </g>
      )}

      {/* the wedge of air under the floor */}
      {air > 0.003 && (
        <g opacity={air}>
          <path d={airPath} fill={LEVEL} opacity={0.3 + 0.12 * Math.sin(life * 90)} />
          <path d={airPath} fill="none" stroke={LEVEL} strokeWidth={3} />
        </g>
      )}

      {/* the floor glows while its 64 sq ft is compared */}
      {b64 > 0.003 && rulesOp > 0.003 && (
        <path
          d={`M${[P(0, 0, 0), P(8, 0, 0), P(8, 8, 0), P(0, 8, 0)].map((p) => `${p[0]},${p[1]}`).join('L')}Z`}
          fill={SHED_LINE}
          opacity={0.35 * b64 * rulesOp}
        />
      )}
      <LevelLine P={P} z={0} y={0} x0={-7} x1={12} draw={level} op={1} />

      {/* the cube itself, and the pieces that build it */}
      <CubeFrame
        P={P}
        draw={cube}
        lift={lift}
        hi={level > 0.5 ? [8, 9, 10, 11] : hi}
        hiColor={level > 0.5 ? GOOD : INK}
        faces={clamp(cube * 2 - 1) * (1 - boardOp * 0.5)}
      />
      <Solids solids={pieceSolids(boards, sheets, stack, boardOp * stackOp)} P={P} />

      {/* the seam between the two sheets glows: they meet exactly */}
      {seam > 0.003 && (
        <g opacity={seam}>
          <line x1={P(4, 0, 0.2)[0]} y1={P(4, 0, 0.2)[1]} x2={P(4, 8, 0.2)[0]} y2={P(4, 8, 0.2)[1]} stroke={INK} strokeWidth={10} opacity={0.25} />
          <line x1={P(4, 0, 0.2)[0]} y1={P(4, 0, 0.2)[1]} x2={P(4, 8, 0.2)[0]} y2={P(4, 8, 0.2)[1]} stroke={INK} strokeWidth={3} />
        </g>
      )}

      {/* the clutter: in the yard, then inside the cube */}
      {CLUTTER.map((c, i) => {
        const d = drops[i];
        if (d <= 0.003 || clutterOut <= 0.003) return null;
        const u = swallow;
        const x = lerp(c.x, floor[0] + c.inX, u);
        const y = lerp(c.y - 220 * (1 - d), floor[1] + c.inY + 30, u);
        const k = lerp(1, 0.4, u);
        return (
          <g key={c.name} opacity={clamp(d * 2) * clutterOut}>
            <g transform={`translate(${x},${y}) scale(${k})`}>
              <ClutterIcon kind={c.kind} />
            </g>
            <Label x={x} y={y + 30} size={28} op={clamp(d * 2) * (1 - clamp(u * 3))} color={DIM}>
              {c.name}
            </Label>
          </g>
        );
      })}

      {/* 8 ft on each of the three directions */}
      <Label x={L0[0]} y={L0[1]} size={32} op={e8[0] * (1 - boardOp)}>
        8 ft
      </Label>
      <Label x={L1[0]} y={L1[1]} size={32} op={e8[1] * (1 - boardOp)}>
        8 ft
      </Label>
      <Label x={L2[0]} y={L2[1]} size={32} op={Math.max(e8[2] * (1 - boardOp), tall * rulesOp)}>
        8 ft
      </Label>
      <Label x={floor[0]} y={P(4, 4, 8 + lift)[1] - 92} size={34} op={name * (1 - boardOp)} color={SHED_LINE}>
        an eight-foot cube
      </Label>

      {/* the pieces named */}
      <Label x={LB[0] - 26} y={LB[1] + 40} size={28} color={BOARD} anchor="end" op={clamp(boards * 3) * (1 - stack)}>
        board: 8 ft
      </Label>
      <Label x={P(2, 0, 0)[0] - 30} y={P(2, 0, 0)[1] + 72} size={28} color={SHEET} op={clamp(sheets * 2 - 0.4) * (1 - stack)}>
        sheet: 4 ft × 8 ft
      </Label>
      <Label x={P(8, 4, 0)[0] + 70} y={P(8, 4, 0)[1] + 92} size={28} color={INK} op={seam}>
        2 sheets = the whole floor
      </Label>

      {/* the price tag and the scrap pile */}
      {tagOp > 0.003 && (
        <g opacity={tagOp} transform={`translate(-690,0) rotate(${swing} 1010 50)`}>
          <line x1={1010} y1={50} x2={1010} y2={110} stroke={DIM} strokeWidth={2} />
          <path d="M890,110 L1130,110 L1150,180 L1130,250 L890,250 Z" fill="#f4ead2" stroke="#c9b78c" strokeWidth={3} />
          <circle cx={1010} cy={120} r={6} fill="#1a1d24" />
          <text x={1010} y={148} fontSize={24} fontWeight={600} fill="#4a3c22" textAnchor="middle">
            a little over
          </text>
          <text x={1010} y={226} fontSize={58} fontWeight={800} fill="#2a2010" textAnchor="middle">
            $1,200
          </text>
          <Label x={1010} y={286} size={28} color={DIM}>
            2015 prices
          </Label>
        </g>
      )}
      {scrap > 0.003 && stackOp > 0.003 && (
        <g opacity={clamp(scrap) * stackOp}>
          <Solids
            solids={[
              { pts: box(-1.6, 0.4, 0, 0.9, 0.35, 0.3), color: BOARD },
              { pts: box(-1.2, 0.9, 0, 0.5, 0.6, 0.12), color: SHEET },
              { pts: box(-1.5, 0.6, 0.3, 0.6, 0.3, 0.25), color: BOARD },
            ]}
            P={P}
          />
          <Label x={P(-1.2, 0.5, 0)[0] + 10} y={P(-1.2, 0.5, 0)[1] + 52} size={28} color={INK}>
            very little waste
          </Label>
        </g>
      )}

      {/* the city's three rules, on the right */}
      {rulesOp > 0.003 && (
        <g opacity={rulesOp}>
          {b120 > 0.003 && (
            <g>
              <Label x={720} y={128} size={30} anchor="start" op={b120}>
                120 sq ft or less
              </Label>
              <rect x={720} y={156} width={480 * b120} height={40} rx={6} fill="none" stroke={DIM} strokeWidth={3} />
              <rect x={720} y={156} width={480 * b120} height={40} rx={6} fill={DIM} opacity={0.14} />
            </g>
          )}
          {b64 > 0.003 && (
            <g>
              <rect x={720} y={210} width={256 * b64} height={40} rx={6} fill={SHED} stroke={SHED_LINE} strokeWidth={3} />
              <Label x={720 + 256 * b64 + 18} y={231} size={30} anchor="start" color={SHED_LINE} op={b64}>
                this shed: 64
              </Label>
            </g>
          )}
          <g opacity={tall}>
            <Check x={744} y={322} size={38} draw={tall} />
            <Label x={784} y={322} size={30} anchor="start" op={tall}>
              8 ft tall or less
            </Label>
          </g>
          {plug > 0.003 && (
            <g opacity={plug}>
              <g transform="translate(744,408)" stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
                <rect x={-14} y={-12} width={28} height={22} rx={5} fill={INK} fillOpacity={0.2} />
                <path d="M-7,-12 L-7,-22 M7,-12 L7,-22 M0,10 L0,22" />
                <line x1={-24} y1={24} x2={24} y2={-26} stroke={BAD} strokeWidth={6} strokeDasharray={72} strokeDashoffset={72 * (1 - plug)} />
              </g>
              <Label x={784} y={408} size={30} anchor="start">
                not wired for power
              </Label>
            </g>
          )}
          {stamp > 0.003 && (
            <g transform={`translate(960,496) rotate(-3) scale(${lerp(1.5, 1, clamp(stamp))} ${lerp(1.5, 1, clamp(stamp)) * Math.max(0.04, flipK)})`} opacity={clamp(stamp * 2)}>
              <rect x={-215} y={-62} width={430} height={124} rx={12} fill="#10141c" fillOpacity={0.6} stroke={stampCol} strokeWidth={5} />
              <text x={0} y={-20} fontSize={38} fontWeight={800} fill={stampCol} textAnchor="middle" dominantBaseline="middle" letterSpacing={1}>
                {stampText}
              </text>
              <text x={0} y={34} fontSize={24} fontWeight={600} fill={stampCol} textAnchor="middle" dominantBaseline="middle">
                {stampSub}
              </text>
            </g>
          )}
        </g>
      )}

      {/* the buried line, the call, the flag, the price of it */}
      {digOp > 0.003 && dig > 0.003 && (
        <g opacity={digOp}>
          <line x1={dA[0]} y1={dA[1]} x2={dB[0]} y2={dB[1]} stroke="#f2d34f" strokeWidth={6} strokeDasharray="20 12" strokeLinecap="round" />
          <Label x={P(9, -2.5, -1.7)[0]} y={P(9, -2.5, -1.7)[1] + 34} size={28} color="#f2d34f" op={clamp(dig * 2 - 1)}>
            buried line
          </Label>
          {phone > 0.003 && (
            <g transform="translate(250,150)">
              {[0, 1, 2].map((k) => {
                const r = ((ring * 3 + k / 3) % 1) * 70;
                return ring > 0 ? <circle key={k} r={30 + r} fill="none" stroke={INK} strokeWidth={3} opacity={(1 - r / 70) * 0.6} /> : null;
              })}
              <circle r={34} fill="#1b2230" stroke={INK} strokeWidth={3} />
              <path d="M-14,-14 q-4,16 12,30 l8,-8 l-8,-8 l-4,4 q-6,-6 -6,-12 l4,-4 l-8,-8 Z" fill={INK} transform="translate(2,-2)" />
              <Label x={52} y={0} size={30} anchor="start">
                call before you dig
              </Label>
            </g>
          )}
          {flag > 0.003 && (
            <g>
              <line
                x1={flagBase[0]}
                y1={flagBase[1]}
                x2={flagBase[0]}
                y2={flagBase[1] - 90 * clamp(flag)}
                stroke={INK}
                strokeWidth={4}
              />
              <path
                d={`M${flagBase[0]},${flagBase[1] - 90 * clamp(flag)} l46,12 l-46,14 Z`}
                fill="#f2d34f"
                opacity={clamp(flag * 2 - 1)}
              />
              <line x1={flagBase[0]} y1={flagBase[1]} x2={flagBase[0]} y2={dA[1]} stroke="#f2d34f" strokeWidth={2} strokeDasharray="4 6" opacity={clamp(flag)} />
            </g>
          )}
          <Label x={flagBase[0] - 20} y={flagBase[1] - 120} size={34} anchor="end" color={GOOD} op={free}>
            free
          </Label>
          <Label x={flagBase[0] - 20} y={flagBase[1] - 80} size={26} anchor="end" color={DIM} op={free}>
            and required in most places
          </Label>
        </g>
      )}

      {/* the slope measured, the air under the corner */}
      {sideDim > 0.003 && (
        <g>
          <Dim a={[P(8, 0, 0)[0] + 46, P(8, 0, 0)[1]]} b={[P(8, 0, -1)[0] + 46, P(8, 0, -1)[1]]} op={sideDim} size={32} off={-48} text="12 in" color={LEVEL} />
          <Dim a={[P(0, 0, 8 + lift)[0], P(0, 0, 8 + lift)[1] - 30]} b={[P(8, 0, 8 + lift)[0], P(8, 0, 8 + lift)[1] - 30]} op={sideDim * (1 - motto)} size={30} off={-26} text="8 ft" />
          <Label x={P(-3, -2.5, -1.4)[0]} y={P(-3, -2.5, -1.4)[1]} size={30} color="#9ccc80" op={sideDim * (1 - level)}>
            lawn falls 12 in
          </Label>
        </g>
      )}
      <Label x={(w0[0] + w1[0]) / 2 + 120} y={w2[1] + 44} size={32} color={LEVEL} op={air}>
        12 in of air
      </Label>

      {/* the plan, in small: one board and one sheet at the cube's foot */}
      {pieces > 0.003 && (
        <g opacity={pieces}>
          <Solids
            solids={[
              { pts: box(-4.6, 0.6, 0.02 + 3 * (1 - pieces), 3.6, 0.5, 0.4), color: BOARD },
              { pts: box(-4.4, 1.4, 0.02 + 3 * (1 - pieces), 1.8, 3.4, 0.14), color: SHEET },
            ]}
            P={P}
          />
          <Label x={P(-3, 0, 0)[0] - 10} y={P(-3, 0, 0)[1] + 46} size={26} color={DIM}>
            whole pieces
          </Label>
        </g>
      )}
      <Label x={250} y={170} size={30} color={GOOD} op={level * (1 - motto)}>
        one level cube
      </Label>
      <g opacity={motto}>
        <Label x={240} y={150} size={54} weight={800} op={motto}>
          the ground
        </Label>
        <Label x={240} y={218} size={54} weight={800} color={LAWN} op={motto}>
          comes first
        </Label>
      </g>
    </g>
  );
}
export const vizScene = () => scene;
