// Scaling to Millions, chapter 1: one big cut-open box holds a web server and a database; it gets an address, three
// doors and four meters, grows through three sizes, fails as a single point, and ends with cut lines drawn across it.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  Arrow,
  BAD,
  BOX,
  DIM,
  Defs,
  Drum,
  FILES,
  FileChip,
  GOOD,
  INK,
  Label,
  MONO,
  Meter,
  Padlock,
  Person,
  ReqDot,
  Room,
  WARN,
  WebServer,
  XMark,
  along,
  clamp,
  hash,
  lerp,
  mix,
  roomGeom,
  smooth,
} from './cast';
import type { Pt, RoomGeom } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-scaling-aws-1';

// The box at size 1: bottom centre, width, height.
const BOX_CX = 600;
const BOX_BY = 478;
const BOX_W = 560;
const BOX_H = 330;
const SIZES = [1, 1.12, 1.24];
const RUNGS = [
  { cpu: '2 vCPU', mem: '8 GiB', y: 432 },
  { cpu: '4 vCPU', mem: '16 GiB', y: 302 },
  { cpu: '8 vCPU', mem: '32 GiB', y: 172 },
];
const LADDER_X = 1108;
const USERS: Pt[] = [
  { x: 128, y: 262 },
  { x: 186, y: 262 },
];
const CROWD: Pt[] = Array.from({ length: 9 }, (_, i) => ({
  x: 70 + (i % 5) * 44 + (Math.floor(i / 5) % 2) * 22,
  y: 214 + Math.floor(i / 5) * 92 + (hash(i + 3) - 0.5) * 10,
})).filter((p) => !USERS.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 40));
const METER_F = [1, 0.78, 0.55, 0.68];
const METER_NAMES = ['CPU', 'memory', 'disk', 'network'];
const SKY = Array.from({ length: 19 }, (_, i) => ({
  x: 60 + i * 62 + (hash(i) - 0.5) * 14,
  w: 42 + hash(i + 20) * 24,
  h: 150 + hash(i + 40) * 210 + (i < 4 || i > 14 ? 40 : 0),
}));
const N_DOTS = 30;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the box, its two programs, its first users
  const boxIn = tl.channel('boxIn', 0);
  tl.tween(boxIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const rent = tl.channel('rent', 0);
  tl.tween(rent, 1, { at: voice.on(0, 'one rented') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rent, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.move });
  const web = tl.channel('web', 0);
  tl.tween(web, 1, { at: voice.on(0, 'web'), dur: 0.6, ease: ease.pop });
  const db = tl.channel('db', 0);
  tl.tween(db, 1, { at: voice.on(0, 'SQL'), dur: 0.6, ease: ease.pop });
  const side = tl.channel('side', 0);
  tl.tween(side, 1, { at: voice.on(0, 'side by side'), dur: 0.5, ease: ease.enter });
  tl.tween(side, 0, { at: voice.after(0, 'box'), dur: 0.6, ease: ease.move });
  const users = tl.channel('users', 0);
  tl.tween(users, 1, { at: voice.on(0, 'first two') - 0.15, dur: 0.9, ease: ease.enter });
  const usersLabel = tl.channel('usersLabel', 0);
  tl.tween(usersLabel, 1, { at: voice.on(0, 'first two') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(usersLabel, 0, { at: voice.on(1, 'domain') - 0.5, dur: 0.4, ease: ease.move });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 0.22, { at: voice.on(0, 'users'), dur: 1.2, ease: ease.enter });

  // line 1: address plate, domain name, live, replaced
  const plate = tl.channel('plate', 0);
  tl.tween(plate, 1, { at: voice.on(1, 'public address'), dur: 0.6, ease: ease.pop });
  const domain = tl.channel('domain', 0);
  tl.tween(domain, 1, { at: voice.on(1, 'domain name'), dur: 0.7, ease: ease.enter });
  const live = tl.channel('live', 0);
  tl.tween(live, 1, { at: voice.on(1, 'live'), dur: 0.4, ease: ease.enter });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(1, 'replaced') - 0.1, dur: 1.7, ease: ease.move });
  const swapLabel = tl.channel('swapLabel', 0);
  tl.tween(swapLabel, 1, { at: voice.on(1, 'points') - 0.1, dur: 0.5, ease: ease.enter });
  for (const ch of [plate, domain, live, swapLabel]) tl.tween(ch, 0, { at: voice.end(1) + 0.35, dur: 0.6, ease: ease.move });

  // line 2: the wall, three doors
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(2, 'Lock'), dur: 1.4, ease: ease.draw });
  const doors = tl.channel('doors', 0);
  tl.tween(doors, 1, { at: voice.on(2, 'three ports'), dur: 0.6, ease: ease.enter });
  const d1 = tl.channel('d1', 0);
  tl.tween(d1, 1, { at: voice.on(2, 'web traffic'), dur: 0.5, ease: ease.enter });
  const d2 = tl.channel('d2', 0);
  tl.tween(d2, 1, { at: voice.on(2, 'secure'), dur: 0.5, ease: ease.enter });
  const d3 = tl.channel('d3', 0);
  tl.tween(d3, 1, { at: voice.on(2, 'remote login'), dur: 0.5, ease: ease.enter });
  const guest = tl.channel('guest', 0);
  tl.tween(guest, 1, { at: voice.on(2, 'whitelisted'), dur: 0.5, ease: ease.enter });
  const doorLabels = tl.channel('doorLabels', 1);
  tl.tween(doorLabels, 0, { at: voice.end(2) + 0.25, dur: 0.6, ease: ease.move });

  // line 3: the loop of four words, and the skyline we must not jump to
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(3, 'benchmark') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(ring, 0, { at: voice.on(3, 'Never') - 0.1, dur: 0.5, ease: ease.move });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(3, 'benchmark'), dur: 0.4, ease: ease.enter });
  tl.tween(words, 2, { at: voice.on(3, 'profile'), dur: 0.4, ease: ease.enter });
  tl.tween(words, 3, { at: voice.on(3, 'fix'), dur: 0.4, ease: ease.enter });
  tl.tween(words, 4, { at: voice.on(3, 'repeat'), dur: 0.4, ease: ease.enter });
  const sky = tl.channel('sky', 0);
  tl.tween(sky, 1, { at: voice.on(3, 'Never'), dur: 0.9, ease: ease.move });
  tl.tween(sky, 0, { at: voice.end(3) + 0.25, dur: 0.7, ease: ease.move });
  const skyX = tl.channel('skyX', 0);
  tl.tween(skyX, 1, { at: voice.on(3, 'final'), dur: 0.5, ease: ease.draw });
  tl.tween(skyX, 0, { at: voice.end(3) + 0.25, dur: 0.6, ease: ease.move });

  // line 4: users arrive, four meters, the load climbs
  const crowd = tl.channel('crowd', 0);
  tl.tween(crowd, 1, { at: voice.on(4, 'Users'), dur: 1.2, ease: ease.enter });
  tl.tween(stream, 0.6, { at: voice.on(4, 'Users'), dur: 1.5, ease: ease.move });
  tl.tween(stream, 1, { at: voice.on(4, 'needs'), dur: 1.0, ease: ease.move });
  const meters = tl.channel('meters', 0);
  tl.tween(meters, 1, { at: voice.on(4, 'processor'), dur: 0.5, ease: ease.pop });
  tl.tween(meters, 2, { at: voice.on(4, 'memory'), dur: 0.5, ease: ease.pop });
  tl.tween(meters, 3, { at: voice.on(4, 'disk'), dur: 0.5, ease: ease.pop });
  tl.tween(meters, 4, { at: voice.on(4, 'network'), dur: 0.5, ease: ease.pop });
  const load = tl.channel('load', 0.12);
  tl.tween(load, 0.5, { at: voice.on(4, 'Users'), dur: 8, ease: ease.move });
  tl.tween(load, 0.72, { at: voice.on(4, 'needs') - 0.1, dur: 0.9, ease: ease.move });
  const pointer = tl.channel('pointer', 0);
  tl.tween(pointer, 1, { at: voice.on(4, 'needs'), dur: 0.5, ease: ease.enter });
  tl.tween(pointer, 0, { at: voice.on(5, 'bigger'), dur: 0.4, ease: ease.move });

  // line 5: a bigger box, three times
  const size = tl.channel('size', SIZES[0]);
  const rungs = tl.channel('rungs', 0);
  tl.tween(rungs, 1, { at: voice.on(5, 'buy'), dur: 0.5, ease: ease.enter });
  tl.tween(size, SIZES[1], { at: voice.on(5, 'bigger'), dur: 1.0, ease: ease.move });
  tl.tween(rungs, 2, { at: voice.on(5, 'bigger') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(load, 0.4, { at: voice.on(5, 'bigger'), dur: 1.0, ease: ease.move });
  tl.tween(load, 0.6, { at: voice.after(5, 'box'), dur: 2.6, ease: ease.linear });
  const vert = tl.channel('vert', 0);
  tl.tween(vert, 1, { at: voice.on(5, 'vertical'), dur: 0.5, ease: ease.enter });
  tl.tween(size, SIZES[2], { at: voice.on(5, 'for a while'), dur: 1.0, ease: ease.move });
  tl.tween(rungs, 3, { at: voice.on(5, 'for a while') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(load, 0.3, { at: voice.on(5, 'for a while'), dur: 1.0, ease: ease.move });
  tl.tween(load, 0.42, { at: voice.on(5, 'for a while') + 1.0, dur: 3.5, ease: ease.linear });
  const metersOut = tl.channel('metersOut', 1);
  tl.tween(metersOut, 0, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6: each step doubles; web and database share one size
  const steps = tl.channel('steps', 0);
  tl.tween(steps, 1, { at: voice.on(6, 'first two'), dur: 0.6, ease: ease.enter });
  const doubles = tl.channel('doubles', 0);
  tl.tween(doubles, 1, { at: voice.on(6, 'doubles'), dur: 0.5, ease: ease.pop });
  const bracket = tl.channel('bracket', 0);
  tl.tween(bracket, 1, { at: voice.on(6, 'share'), dur: 0.6, ease: ease.enter });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(6, 'cannot'), dur: 0.5, ease: ease.pop });
  const ladderOut = tl.channel('ladderOut', 1);
  tl.tween(ladderOut, 0, { at: voice.end(6) + 0.25, dur: 0.6, ease: ease.move });
  for (const ch of [bracket, lock]) tl.tween(ch, 0, { at: voice.end(6) + 0.25, dur: 0.6, ease: ease.move });

  // line 7: one point of failure
  const red = tl.channel('red', 0);
  tl.tween(red, 1, { at: voice.on(7, 'one point'), dur: 0.5, ease: ease.enter });
  const xmark = tl.channel('xmark', 0);
  tl.tween(xmark, 1, { at: voice.on(7, 'one point'), dur: 0.55, ease: ease.draw });
  const spof = tl.channel('spof', 0);
  tl.tween(spof, 1, { at: voice.on(7, 'one point'), dur: 0.5, ease: ease.enter });
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(7, 'one point'), dur: 0.6, ease: ease.move });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(7, 'everything'), dur: 1.3, ease: ease.move });
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(7, 'everything'), dur: 0.5, ease: ease.enter });

  // line 8: colour returns, the cut lines
  const back = voice.at(8);
  tl.tween(grey, 0, { at: back, dur: 1.0, ease: ease.move });
  tl.tween(red, 0, { at: back, dur: 1.0, ease: ease.move });
  tl.tween(xmark, 0, { at: back, dur: 0.5, ease: ease.move });
  tl.tween(bounce, 0, { at: back + 0.4, dur: 0.8, ease: ease.move });
  for (const ch of [spof, down]) tl.tween(ch, 0, { at: back, dur: 0.5, ease: ease.move });
  const files = tl.channel('files', 0);
  tl.tween(files, 1, { at: voice.on(8, 'taking') - 0.1, dur: 0.6, ease: ease.pop });
  const cuts = tl.channel('cuts', 0);
  tl.tween(cuts, 1, { at: voice.on(8, 'taking'), dur: 1.5, ease: ease.draw });
  const tremble = tl.channel('tremble', 0);
  tl.tween(tremble, 1, { at: voice.on(8, 'carefully'), dur: 0.4, ease: ease.enter });
  tl.tween(tremble, 0.35, { at: voice.after(8, 'carefully') + 0.6, dur: 0.8, ease: ease.move });
  const oneB = tl.channel('oneB', 0);
  tl.tween(oneB, 1, { at: voice.on(8, 'one bottleneck'), dur: 0.5, ease: ease.enter });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, { at: voice.on(8, 'next chapter') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    life,
    boxIn,
    rent,
    web,
    db,
    side,
    users,
    usersLabel,
    stream,
    plate,
    domain,
    live,
    swap,
    swapLabel,
    wall,
    doors,
    d1,
    d2,
    d3,
    guest,
    doorLabels,
    ring,
    words,
    sky,
    skyX,
    crowd,
    meters,
    load,
    pointer,
    size,
    rungs,
    vert,
    metersOut,
    steps,
    doubles,
    bracket,
    lock,
    ladderOut,
    red,
    xmark,
    spof,
    bounce,
    grey,
    down,
    files,
    cuts,
    tremble,
    oneB,
    next,
  };
}
const scene = buildScene();

/** where the inside parts stand, for a box of geometry g */
function parts(g: RoomGeom, s: number) {
  const webP = { x: lerp(g.bx0, g.bx1, 0.2), y: g.floor, w: 112 * s, h: 132 * s };
  const dbP = { x: lerp(g.bx0, g.bx1, 0.74), y: g.floor + 2 * s, r: 56 * s, h: 116 * s };
  const doorY = [0.46, 0.63, 0.8].map((k) => g.y0 + g.h * k);
  const meterY = g.by0 + 44 * s;
  const meterX = [0, 1, 2, 3].map((i) => lerp(g.bx0, g.bx1, (i + 0.5) / 4));
  return { webP, dbP, doorY, meterY, meterX };
}

export function Render({ s }: { s: SceneState }) {
  const v = <T,>(ch: { key: string }) => s.get(ch as never) as T;
  const n = (ch: { key: string }) => v<number>(ch);
  const life = n(scene.life);
  const size = n(scene.size);
  const swap = n(scene.swap);
  const red = n(scene.red);
  const grey = n(scene.grey);
  const load = n(scene.load);
  const stream = n(scene.stream);
  const bounce = n(scene.bounce);
  const tremble = n(scene.tremble);
  const metersOn = n(scene.meters);
  const metersOut = n(scene.metersOut);

  const W = BOX_W * size;
  const H = BOX_H * size;
  const g = roomGeom(BOX_CX, BOX_BY, W, H);
  const P = parts(g, size);
  const userOrigin = { x: 214, y: 236 };
  const door = { x: g.x0 - g.slab, y: P.doorY[0] };

  // one machine: shell, programs, meters. off = sideways offset (for the swap), op = opacity
  const machine = (off: number, op: number, key: string): ReactNode => {
    if (op <= 0.01) return null;
    const gg = roomGeom(BOX_CX + off, BOX_BY, W, H);
    const pp = parts(gg, size);
    const shake = (k: number) => Math.sin(life * 38 + k * 2.1) * 2.2 * tremble;
    const webOp = n(scene.web);
    const dbOp = n(scene.db);
    const health = lerp(1 - 0.45 * load, 0.04, red);
    const sideGlow = n(scene.side);
    const ms: ReactNode[] = [];
    if (metersOn > 0 && metersOut > 0) {
      for (let i = 0; i < 4; i++) {
        const sc = clamp(metersOn - i);
        if (sc <= 0) continue;
        const val = clamp(load * METER_F[i] + Math.sin(life * 1.7 + i * 1.9) * 0.025);
        ms.push(
          <Meter key={i} x={pp.meterX[i]} y={pp.meterY} r={30 * size} value={val} label={METER_NAMES[i]} size={22 * size} scale={sc} opacity={metersOut} />,
        );
      }
    }
    return (
      <g key={key} opacity={op}>
        <Room id={ID} g={gg} red={red} />
        {ms}
        {metersOn > 0 && (
          <Label x={(pp.webP.x + pp.dbP.x) / 2 + 6 * size} y={gg.by0 + 128 * size} size={20 * size} color={DIM} weight={500} opacity={clamp(metersOn) * metersOut}>
            an example
          </Label>
        )}
        <g transform={`translate(${shake(1)},0)`}>
          <WebServer id={ID} x={pp.webP.x} y={pp.webP.y} w={pp.webP.w * (0.6 + 0.4 * webOp)} h={pp.webP.h * (0.6 + 0.4 * webOp)} opacity={webOp} glow={sideGlow * 0.8} red={red * 0.6} />
        </g>
        <g transform={`translate(${shake(2)},0)`}>
          <Drum id={ID} x={pp.dbP.x} y={pp.dbP.y} r={pp.dbP.r * (0.6 + 0.4 * dbOp)} h={pp.dbP.h * (0.6 + 0.4 * dbOp)} opacity={dbOp} health={health} glow={sideGlow * 0.8} />
        </g>
      </g>
    );
  };

  // request dots: user → door → web server → database, or bouncing off the wall
  const dots: ReactNode[] = [];
  const swapVis = 1 - Math.sin(Math.PI * swap);
  if (stream > 0.01 && swapVis > 0.02) {
    const path: Pt[] = [userOrigin, door, { x: g.x0 + 20, y: door.y }, { x: P.webP.x, y: P.webP.y - P.webP.h * 0.5 }, { x: P.dbP.x, y: P.dbP.y - P.dbP.h * 0.55 }];
    for (let i = 0; i < N_DOTS; i++) {
      if (hash(i * 7 + 1) > stream) continue;
      const ph = (life * 0.2 + i / N_DOTS + hash(i) * 0.02) % 1;
      const base = swapVis * smooth(Math.min(ph * 12, (1 - ph) * 10));
      if (bounce < 0.99) {
        const p = along(path, ph);
        dots.push(<ReqDot key={`d${i}`} id={ID} x={p.x} y={p.y} r={5.5} opacity={base * (1 - bounce)} />);
      }
      if (bounce > 0.01) {
        const k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        const back = ph >= 0.5;
        const bx = lerp(userOrigin.x, door.x - 8, k);
        const by = lerp(userOrigin.y, door.y, k) + (back ? (1 - k) * 40 : 0);
        dots.push(<ReqDot key={`b${i}`} id={ID} x={bx} y={by} r={5.5} color={back ? BAD : REQCOL} opacity={swapVis * bounce * (back ? k : 1)} />);
      }
    }
  }

  // people
  const usersU = n(scene.users);
  const crowdU = n(scene.crowd);
  const people: ReactNode[] = [];
  const pc = mix('#eef0f6', '#8a909c', grey);
  USERS.forEach((u, i) => {
    const walk = clamp(usersU * 1.3 - i * 0.3);
    people.push(<Person key={`u${i}`} x={lerp(u.x - 90, u.x, smooth(walk))} y={u.y} color={pc} opacity={walk} />);
  });
  CROWD.forEach((u, i) => {
    const k = clamp(crowdU * (CROWD.length + 2) / 3 - i * 0.35);
    people.push(<Person key={`c${i}`} x={lerp(u.x - 70, u.x, smooth(k))} y={u.y} s={0.9} color={pc} opacity={k} />);
  });

  // line 1 plate and domain tag
  const plateU = n(scene.plate);
  const domainU = n(scene.domain);
  const liveU = n(scene.live);
  const plateLift = Math.sin(Math.PI * swap) * 64;
  const plateP = { x: BOX_CX, y: g.y0 - g.slab - plateLift };
  const plateNode =
    plateU > 0.01 ? (
      <g opacity={Math.min(1, plateU)}>
        {domainU > 0.01 && (
          <g opacity={domainU}>
            <path
              d={`M${400},${84} C${470},${84} ${470},${plateP.y - 4} ${plateP.x - 150},${plateP.y - 4}`}
              fill="none"
              stroke={liveU > 0.5 ? GOOD : DIM}
              strokeWidth={3}
              strokeDasharray="7 6"
            />
            <rect x={120} y={60} width={280} height={46} rx={23} fill="#141a35" stroke={DIM} strokeWidth={2} />
            <Label x={260} y={92} size={22} mono weight={500}>
              your-domain.example
            </Label>
            <Label x={260} y={136} size={20} color={DIM} weight={500}>
              a made-up name
            </Label>
          </g>
        )}
        <g transform={`translate(${plateP.x},${plateP.y}) scale(${0.7 + 0.3 * plateU})`}>
          <rect x={-150} y={-26} width={300} height={52} rx={12} fill="#141a35" stroke={mix('#a9b3c8', GOOD, liveU)} strokeWidth={3.5} />
          <circle cx={-122} cy={-4} r={8} fill={WARN} />
          <path d="M-122,4 L-122,16" stroke={WARN} strokeWidth={3.5} strokeLinecap="round" />
          <Label x={8} y={9} size={25}>
            public address
          </Label>
        </g>
        {liveU > 0.01 && (
          <g opacity={liveU}>
            <circle cx={plateP.x + 96} cy={plateP.y - 50} r={9} fill={GOOD} />
            <Label x={plateP.x + 112} y={plateP.y - 40} size={30} color={GOOD} anchor="start">
              live
            </Label>
          </g>
        )}
      </g>
    ) : null;

  // line 2 wall and doors
  const wallU = n(scene.wall);
  const doorsU = n(scene.doors);
  const doorLit = [n(scene.d1), n(scene.d2), n(scene.d3)];
  const doorLab = n(scene.doorLabels);
  const guestU = n(scene.guest);
  const perim = 2 * (W + H + 4 * g.slab);
  const doorNames: [string, string][] = [
    ['80', 'web'],
    ['443', 'secure web'],
    ['', 'remote login'],
  ];
  const doorNodes: ReactNode[] = [];
  if (doorsU > 0.01) {
    P.doorY.forEach((dy, i) => {
      const lit = doorLit[i];
      const c = i === 2 ? '#c9a2ff' : WARN;
      doorNodes.push(
        <g key={`door${i}`} opacity={doorsU}>
          <rect x={g.x0 - g.slab - 5} y={dy - 19 * size} width={g.slab + 10} height={38 * size} rx={4} fill={mix('#0b1024', c, lit * 0.9)} stroke={lit > 0.5 ? c : DIM} strokeWidth={2} />
          {lit > 0.01 && <ellipse cx={g.x0 - g.slab - 4} cy={dy} rx={26} ry={30 * size} fill={`url(#${ID}-glow-warn)`} opacity={lit * 0.8} />}
          {lit > 0.01 && doorLab > 0.01 && (
            <g opacity={lit * doorLab}>
              {doorNames[i][0] && (
                <Label x={g.x0 - g.slab - 22} y={dy + 11} size={32} color={c} anchor="end" weight={700} mono>
                  {doorNames[i][0]}
                </Label>
              )}
              <Label x={g.x0 - g.slab - (doorNames[i][0] ? 22 + doorNames[i][0].length * 20 + 12 : 22)} y={dy + 10} size={27} anchor="end">
                {doorNames[i][1]}
              </Label>
            </g>
          )}
        </g>,
      );
    });
    if (guestU > 0.01 && doorLab > 0.01) {
      const gy = P.doorY[2] + 44;
      doorNodes.push(
        <g key="guest" opacity={guestU * doorLab}>
          <Padlock x={g.x0 - g.slab - 30} y={gy - 6} s={0.75} color="#c9a2ff" />
          <Label x={g.x0 - g.slab - 52} y={gy + 2} size={23} color="#c9a2ff" anchor="end" weight={600}>
            allowed addresses
          </Label>
          <Label x={g.x0 - g.slab - 52} y={gy + 30} size={23} color="#c9a2ff" anchor="end" weight={600}>
            only
          </Label>
        </g>,
      );
    }
  }

  // line 3: the ring of four words and the skyline
  const ringU = n(scene.ring);
  const wordsU = n(scene.words);
  const ringNodes: ReactNode[] = [];
  if (ringU > 0.01) {
    const rx = 470;
    const ry = 228;
    const cy = 300;
    const rot = ((life - 41) * 2.4 * Math.PI) / 180;
    const circ = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    ringNodes.push(
      <ellipse
        key="orbit"
        cx={BOX_CX}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke={METERISH}
        strokeWidth={3}
        strokeDasharray={`${circ * clamp(ringU * 1.4)} ${circ}`}
        opacity={Math.min(1, ringU * 1.5) * 0.7}
      />,
    );
    // chevrons travelling clockwise
    for (let k = 0; k < 12; k++) {
      const a = rot * 3 + (k / 12) * Math.PI * 2;
      const x = BOX_CX + rx * Math.cos(a);
      const y = cy + ry * Math.sin(a);
      const tx = -rx * Math.sin(a);
      const ty = ry * Math.cos(a);
      const ang = (Math.atan2(ty, tx) * 180) / Math.PI;
      ringNodes.push(
        <path key={`ch${k}`} d="M-7,-7 L3,0 L-7,7" transform={`translate(${x},${y}) rotate(${ang})`} fill="none" stroke={METERISH} strokeWidth={3} opacity={clamp(ringU * 2 - 1) * 0.8} />,
      );
    }
    const names = ['benchmark', 'profile', 'fix one thing', 'repeat'];
    names.forEach((w, i) => {
      const u = clamp(wordsU - i);
      if (u <= 0) return;
      const ai = (RING_ANG[i] * Math.PI) / 180 + rot;
      const x = BOX_CX + rx * Math.cos(ai);
      const y = cy + ry * Math.sin(ai);
      ringNodes.push(
        <g key={`w${i}`} opacity={u * Math.min(1, ringU * 1.5)}>
          <circle cx={x} cy={y} r={9} fill={METERISH} />
          <Label x={x} y={y - 20} size={34} weight={700}>
            {w}
          </Label>
        </g>,
      );
    });
  }
  const skyU = n(scene.sky);
  const skyXU = n(scene.skyX);
  const skyNode =
    skyU > 0.01 ? (
      <g opacity={Math.min(1, skyU * 1.4)}>
        {SKY.map((b, i) => {
          const h = b.h * smooth(clamp(skyU * 1.6 - (i % 5) * 0.12));
          return <rect key={i} x={b.x} y={BOX_BY - h} width={b.w} height={h} fill="#1b2142" stroke="#59648f" strokeWidth={2} rx={3} />;
        })}
        <XMark x={BOX_CX} y={318} size={196} draw={skyXU} width={18} />
      </g>
    ) : null;

  // line 5–6: the ladder of sizes
  const rungsU = n(scene.rungs);
  const ladderOut = n(scene.ladderOut);
  const vertU = n(scene.vert);
  const stepsU = n(scene.steps);
  const doublesU = n(scene.doubles);
  const ladder: ReactNode[] = [];
  if (rungsU > 0.01 && ladderOut > 0.01) {
    RUNGS.forEach((r, i) => {
      const u = clamp(rungsU - i);
      if (u <= 0) return;
      const current = rungsU >= i + 1 && rungsU < i + 2 ? 1 : i === 2 && rungsU >= 3 ? 1 : 0;
      ladder.push(
        <g key={`r${i}`} opacity={u} transform={`translate(0,${(1 - u) * 20})`}>
          <rect x={LADDER_X - 108} y={r.y - 38} width={216} height={76} rx={14} fill="#141a35" stroke={current ? BOX : '#59648f'} strokeWidth={current ? 3.5 : 2} />
          <Label x={LADDER_X} y={r.y - 3} size={32} weight={700}>
            {r.cpu}
          </Label>
          <Label x={LADDER_X} y={r.y + 27} size={24} color={DIM} weight={600}>
            {r.mem}
          </Label>
        </g>,
      );
      if (i > 0) {
        const y1 = RUNGS[i - 1].y - 42;
        const y2 = r.y + 42;
        ladder.push(
          <g key={`a${i}`} opacity={u}>
            <Arrow x1={LADDER_X - 40} y1={y1} x2={LADDER_X - 40} y2={y2} color={stepsU > 0.5 ? WARN : DIM} width={4} head={12} />
            {doublesU > 0.01 && (
              <Label x={LADDER_X + 10} y={(y1 + y2) / 2 + 12} size={34} color={WARN} weight={800} anchor="start" opacity={clamp(doublesU)}>
                ×2
              </Label>
            )}
          </g>,
        );
      }
    });
    if (vertU > 0.01) {
      ladder.push(
        <Label key="vert" x={LADDER_X} y={96} size={30} weight={700} opacity={vertU}>
          vertical scaling
        </Label>,
      );
    }
  }

  // line 6: the shared-size bracket
  const bracketU = n(scene.bracket);
  const lockU = n(scene.lock);
  let bracketNode: ReactNode = null;
  if (bracketU > 0.01) {
    const bx0 = P.webP.x - P.webP.w / 2 - 22;
    const bx1 = P.dbP.x + P.dbP.r * 1.3 + 22;
    const by0 = P.webP.y - P.webP.h - 32 * size;
    const by1 = P.webP.y + 18;
    bracketNode = (
      <g opacity={bracketU}>
        <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={18} fill="none" stroke={INK} strokeWidth={3.5} strokeDasharray="10 8" />
        <Label x={(bx0 + bx1) / 2} y={by0 - 34} size={32} weight={700}>
          share one size
        </Label>
        <Padlock x={(bx0 + bx1) / 2} y={by0 + 2} s={1.25 * lockU} color={WARN} opacity={lockU} />
      </g>
    );
  }

  // line 7: failure
  const xU = n(scene.xmark);
  const spofU = n(scene.spof);
  const downU = n(scene.down);
  // line 8: cut lines, files, last words
  const cutsU = n(scene.cuts);
  const filesU = n(scene.files);
  const oneBU = n(scene.oneB);
  const nextU = n(scene.next);
  let cutNode: ReactNode = null;
  if (cutsU > 0.01) {
    const mx = (P.webP.x + P.webP.w / 2 + P.dbP.x - P.dbP.r * 1.25) / 2;
    const top = g.y0 - g.slab - 16;
    const bot = g.y1 + g.slab + 16;
    const a = clamp(cutsU * 1.6);
    const b = clamp(cutsU * 1.6 - 0.6);
    const fx = g.bx1 - 70 * size;
    const fy = g.by0 + 50 * size;
    cutNode = (
      <g fill="none" stroke={INK} strokeWidth={4} strokeDasharray="12 9" strokeLinecap="round">
        <line x1={mx} y1={top} x2={mx} y2={lerp(top, bot, a)} />
        {b > 0 && (
          <path
            d={`M${g.x1 + g.slab + 14},${fy + 62 * size} L${fx - 78 * size},${fy + 62 * size} L${fx - 78 * size},${g.y0 - g.slab - 14}`}
            pathLength={1}
            strokeDasharray={`${b} 1`}
            stroke={FILES}
          />
        )}
      </g>
    );
  }
  const filesNode =
    filesU > 0.01 ? (
      <g opacity={Math.min(1, filesU)}>
        {[0, 1, 2].map((k) => (
          <g key={k} transform={`translate(${Math.sin(life * 38 + k * 1.3 + 5) * 2.2 * tremble},0)`}>
            <FileChip x={g.bx1 - 70 * size + (k - 1) * 30 * size} y={g.by0 + 34 * size + (k % 2) * 6} s={1.15 * size * filesU} />
          </g>
        ))}
        <Label x={g.bx1 - 70 * size} y={g.by0 + 98 * size} size={28} color={FILES} weight={700}>
          files
        </Label>
      </g>
    ) : null;

  const rentU = n(scene.rent);
  const usersLabelU = n(scene.usersLabel);
  const swapLabelU = n(scene.swapLabel);
  const pointerU = n(scene.pointer);
  const boxIn = n(scene.boxIn);

  const picture = (
    <g>
      <ellipse cx={BOX_CX} cy={BOX_BY + 34} rx={W * 0.62} ry={26} fill="#000" opacity={0.35 * boxIn} />
      {skyNode}
      <g opacity={boxIn} transform={`translate(${BOX_CX},${BOX_BY}) scale(${0.92 + 0.08 * boxIn}) translate(${-BOX_CX},${-BOX_BY})`}>
        {swap < 0.999 && machine(-940 * smooth(swap), 1 - swap, 'old')}
        {swap > 0.001 && machine(940 * (1 - smooth(swap)), swap, 'new')}
      </g>
      {wallU > 0.01 && (
        <rect
          x={g.x0 - g.slab - 7}
          y={g.y0 - g.slab - 7}
          width={W + 2 * g.slab + 14}
          height={H + 2 * g.slab + 14}
          rx={g.slab * 2.2}
          fill="none"
          stroke={mix('#e8e8f0', BAD, red)}
          strokeWidth={9}
          strokeDasharray={`${perim * wallU} ${perim}`}
        />
      )}
      {doorNodes}
      {bracketNode}
      {cutNode}
      {filesNode}
      {people}
      {dots}
      {ringNodes}
      {xU > 0.01 && <XMark x={BOX_CX} y={g.y0 + H * 0.48} size={H * 0.36} draw={xU} width={22} opacity={Math.min(1, xU * 2)} />}
    </g>
  );

  return (
    <g>
      <Defs id={ID} />
      <g style={grey > 0.01 ? { filter: `saturate(${(1 - grey * 0.92).toFixed(3)})` } : undefined}>{picture}</g>
      {plateNode}
      {rentU > 0.01 && (
        <g opacity={rentU}>
          <Label x={BOX_CX - 20} y={g.y0 - g.slab - 28} size={36} weight={700}>
            one rented machine
          </Label>
          <g transform={`translate(${g.x1 + 4},${g.y0 - g.slab + 2}) rotate(${12 + Math.sin(life * 2) * 4})`}>
            <line x1={0} y1={0} x2={0} y2={30} stroke={DIM} strokeWidth={2} />
            <path d="M-22,30 L22,30 L22,78 L0,92 L-22,78 Z" fill={WARN} />
            <circle cx={0} cy={40} r={4} fill={HALOISH} />
            <text x={0} y={70} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={800} fill={HALOISH}>
              $
            </text>
          </g>
        </g>
      )}
      {usersLabelU > 0.01 && (
        <g opacity={usersLabelU}>
          <Label x={157} y={164} size={28}>
            your first
          </Label>
          <Label x={157} y={198} size={28}>
            2 users
          </Label>
        </g>
      )}
      {swapLabelU > 0.01 && (
        <g opacity={swapLabelU}>
          <Label x={1075} y={262} size={30} weight={700}>
            same address,
          </Label>
          <Label x={1075} y={300} size={30} weight={700}>
            new box
          </Label>
        </g>
      )}
      {pointerU > 0.01 && (
        <g opacity={pointerU}>
          <Arrow x1={P.meterX[0]} y1={g.y0 - g.slab - 70} x2={P.meterX[0]} y2={P.meterY - 36 * size - 4} color={WARN} width={5} head={16} />
          <Label x={P.meterX[0] - 18} y={g.y0 - g.slab - 52} size={26} color={WARN} anchor="end" weight={700}>
            next
          </Label>
        </g>
      )}
      {skyU > 0.01 && (
        <g opacity={Math.min(1, skyU * 1.4)}>
          <Label x={BOX_CX} y={96} size={34} weight={700} color={skyXU > 0.3 ? BAD : INK}>
            {skyXU > 0.3 ? 'not the final architecture yet' : 'the final architecture'}
          </Label>
        </g>
      )}
      {ladder}
      {spofU > 0.01 && (
        <g opacity={spofU}>
          <Label x={LADDER_X} y={220} size={38} color={BAD} weight={800}>
            single point
          </Label>
          <Label x={LADDER_X} y={264} size={38} color={BAD} weight={800}>
            of failure
          </Label>
        </g>
      )}
      {downU > 0.01 && (
        <g opacity={downU}>
          <Label x={LADDER_X} y={352} size={30} color={INK} weight={600}>
            one box down =
          </Label>
          <Label x={LADDER_X} y={390} size={30} color={INK} weight={600}>
            everything down
          </Label>
        </g>
      )}
      {oneBU > 0.01 && (
        <g opacity={oneBU}>
          <Label x={LADDER_X} y={220} size={34} weight={700}>
            one bottleneck
          </Label>
          <Label x={LADDER_X} y={262} size={34} weight={700}>
            at a time
          </Label>
        </g>
      )}
      {nextU > 0.01 && (
        <g opacity={nextU}>
          <Label x={LADDER_X} y={352} size={30} color={WARN} weight={700}>
            next:
          </Label>
          <Label x={LADDER_X} y={392} size={30} color={WARN} weight={700}>
            take it apart
          </Label>
        </g>
      )}
    </g>
  );
}

const METERISH = '#8be0a4';
const REQCOL = '#f2b134';
const HALOISH = '#141a35';
const RING_ANG = [-150, -30, 30, 150];

export const vizScene = () => scene;
