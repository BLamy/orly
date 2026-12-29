// Decisions Become Actions, chapter 2: one request carries the menu to the sealed TypeSafe box, four answer strips
// slide out of it, only the one that matches the chosen operation passes a shape check and walks back to the To field.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Backlight,
  C,
  Check,
  FlightPage,
  MONO,
  MenuRow,
  Packet,
  Pill,
  ServiceBox,
  StopBar,
  T,
  Thread,
  UI,
  bez,
  clamp01,
  knot,
  lerp,
  pillW,
  seg,
  smooth,
  stag,
  tw,
} from './cast';
import type { Ctl } from './cast';

const voice = voiceTrack(recording);
const ID = 'decisions-become-actions-2';

// ------------------------------------------------------------------ layout
type Rect = { x: number; y: number; w: number; h: number };
const BOX_BIG: Rect = { x: 960, y: 130, w: 260, h: 360 };
const BOX_MED: Rect = { x: 1040, y: 230, w: 180, h: 240 };
const BOX_END: Rect = { x: 900, y: 150, w: 290, h: 330 };

const MENU_X = 60;
const MENU_W = 480;
const MENU_Y = [200, 268, 336, 404];
const MENU: { name: string; value?: string }[] = [
  { name: 'From', value: 'Zurich' },
  { name: 'To', value: '' },
  { name: 'Ticket type', value: 'Round trip' },
  { name: 'Search' },
];

/** a trip: out along the top of a loop, back along its bottom */
const loopPath = (yc: number, x0 = 540, x1 = 960, bulge = 62): string =>
  `M${x0} ${yc}C${x0 + 120} ${yc - bulge} ${x1 - 120} ${yc - bulge} ${x1} ${yc}C${x1 - 120} ${yc + bulge} ${x0 + 120} ${yc + bulge} ${x0} ${yc}`;
const onLoop = (yc: number, u: number, x0 = 540, x1 = 960, bulge = 62): [number, number] => {
  if (u <= 0.45) {
    const t = u / 0.45;
    return [bez(x0, x0 + 120, x1 - 120, x1, t), bez(yc, yc - bulge, yc - bulge, yc, t)];
  }
  if (u < 0.55) return [x1, yc];
  const t = (u - 0.55) / 0.45;
  return [bez(x1, x1 - 120, x0 + 120, x0, t), bez(yc, yc + bulge, yc + bulge, yc, t)];
};
const LOOP1 = 228;
const LOOP2 = 404;
const LOOPM = 316;

// the four answer strips
const LANE_X = 160;
const LANE_Y = [192, 272, 352, 432];
const LANE_H = 64;
const LANES = ['operation', 'type_text_target', 'click_target', 'select_target'];
/** voice order of the questions on the packet: operation, click, typing, select */
const TAG_ORDER = [0, 2, 1, 3];
const TAG_Y = [236, 292, 348, 404];
const ANS_X = 420;
const BAR_X = 640;
const BAR_W = 240;
const ANSWERS: { text: string; p: number; pText: string }[] = [
  { text: 'TYPE_TEXT', p: 0.88, pText: '0.88' },
  { text: '[2] To', p: 0.92, pText: '0.92' },
  { text: '[4] Search', p: 0.65, pText: '0.65' },
  { text: '3:1 One way', p: 0.95, pText: '0.95' },
];

// the gate (line 5)
const GATE_X = 480;
const PATH_Y = 350;

// the chain (line 6)
const PAGE_K = 0.84;
const PAGE_X = 40;
const PAGE_Y = 236;
const PAGE_CROP = 246;
const TG_X = 560;
const TG_W = 270;
const CHOICE_X = 940;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const box = tl.channel<Rect>('box', BOX_BIG);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0 — two trips, then one
  const menuIn = ch('menuIn');
  tl.tween(menuIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const boxIn = ch('boxIn');
  tl.tween(boxIn, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  const rewind = ch('rewind');
  tl.tween(rewind, 1, { at: 0, dur: 0.4, ease: ease.enter });
  const trip1 = ch('trip1');
  const t1 = voice.on(0, 'first ask');
  tl.tween(trip1, 1, { at: t1, dur: 2.3, ease: ease.linear });
  const trip1L = ch('trip1L');
  tl.tween(trip1L, 1, { at: t1, dur: 0.5, ease: ease.enter });
  const trip2 = ch('trip2');
  const t2 = voice.on(0, 'then ask');
  tl.tween(trip2, 1, { at: t2, dur: 2.3, ease: ease.linear });
  const trip2L = ch('trip2L');
  tl.tween(trip2L, 1, { at: t2, dur: 0.5, ease: ease.enter });
  const merge = ch('merge');
  tl.tween(merge, 1, { at: voice.on(0, 'both kinds'), dur: 1.1, ease: ease.move });
  const oneReq = ch('oneReq');
  tl.tween(oneReq, 1, { at: voice.on(0, 'one request'), dur: 0.5, ease: ease.enter });

  // line 1 — the shared state goes to TypeSafe with four questions
  const fold = ch('fold');
  tl.tween(fold, 1, { at: voice.on(1, 'shared state'), dur: 0.7, ease: ease.move });
  tl.tween(rewind, 0, { at: voice.on(1, 'shared state'), dur: 0.4, ease: ease.move });
  const fly = ch('fly');
  tl.tween(fly, 1, { at: voice.on(1, 'goes'), dur: 1.1, ease: ease.move });
  tl.tween(oneReq, 0, { at: voice.on(1, 'goes'), dur: 0.4, ease: ease.move });
  const boxSub = ch('boxSub');
  tl.tween(boxSub, 1, { at: voice.on(1, 'remote model service'), dur: 0.5, ease: ease.enter });
  tl.tween(boxSub, 0, { at: voice.at(3) - 0.5, dur: 0.5, ease: ease.move });
  const tags = ch('tags');
  [voice.on(1, 'operation question'), voice.on(1, 'clicking'), voice.on(1, 'typing'), voice.on(1, 'selection')].forEach((at, i) =>
    tl.tween(tags, i + 1, { at, dur: 0.45, ease: ease.linear }),
  );
  const enter = ch('enter');
  tl.tween(enter, 1, { at: voice.on(1, 'available'), dur: 0.7, ease: ease.move });
  const lanes = ch('lanes');
  tl.tween(lanes, 1, { at: voice.on(1, 'available') + 0.45, dur: 1.2, ease: ease.linear });
  const hum = ch('hum');
  tl.tween(hum, 1, { at: voice.on(1, 'available') + 0.3, dur: 0.6, ease: ease.enter });

  // line 2 — a conditional target question, answered without waiting
  const spot = ch('spot');
  tl.tween(spot, 1, { at: voice.on(2, 'target question'), dur: 0.5, ease: ease.move });
  const q1 = ch('q1');
  tl.tween(q1, 1, { at: voice.on(2, 'if'), dur: 1.1, ease: ease.linear });
  const q2 = ch('q2');
  tl.tween(q2, 1, { at: voice.on(2, 'which'), dur: 0.6, ease: ease.linear });
  const cands = ch('cands');
  tl.tween(cands, 1, { at: voice.on(2, 'editable'), dur: 0.9, ease: ease.linear });
  const answered = ch('answered');
  tl.tween(answered, 1, { at: voice.on(2, 'answered'), dur: 0.5, ease: ease.enter });
  const qOff = voice.at(3) - 0.35;
  tl.tween(q1, 0, { at: qOff, dur: 0.01 });
  const qO = ch('qO', 1);
  tl.tween(qO, 0, { at: qOff - 0.4, dur: 0.4, ease: ease.move });

  // line 3 — an example response, every strip answered
  const note2 = ch('note2');
  tl.tween(note2, 1, { at: voice.on(3, 'Imagine'), dur: 0.5, ease: ease.enter });
  tl.tween(spot, 0, { at: voice.on(3, 'response'), dur: 0.5, ease: ease.move });
  const a0 = ch('a0');
  tl.tween(a0, 1, { at: voice.on(3, 'chooses typing'), dur: 0.8, ease: ease.move });
  const a1 = ch('a1');
  tl.tween(a1, 1, { at: voice.on(3, 'destination'), dur: 0.8, ease: ease.move });
  tl.tween(answered, 0, { at: voice.on(3, 'destination'), dur: 0.4, ease: ease.move });
  const a2 = ch('a2');
  tl.tween(a2, 1, { at: voice.on(3, 'click target'), dur: 0.8, ease: ease.move });
  const a3 = ch('a3');
  tl.tween(a3, 1, { at: voice.on(3, 'returned'), dur: 0.8, ease: ease.move });
  const stamp = ch('stamp');
  tl.tween(stamp, 1, { at: voice.on(3, 'not an instruction'), dur: 0.45, ease: ease.linear });

  // line 4 — the operation picks one target answer, the others are discarded
  const sel = ch('sel');
  tl.tween(sel, 1, { at: voice.on(4, 'selects'), dur: 0.9, ease: ease.draw });
  const selHead = ch('selHead');
  tl.tween(selHead, 1, { at: voice.on(4, 'exactly one'), dur: 0.5, ease: ease.enter });
  const disc = ch('disc');
  tl.tween(disc, 1, { at: voice.on(4, 'discarded'), dur: 0.5, ease: ease.move });
  const guess = ch('guess');
  tl.tween(guess, 1, { at: voice.on(4, 'speculative'), dur: 0.5, ease: ease.enter });
  const off4 = voice.end(4) + 0.25;
  const retract = ch('retract');
  tl.tween(retract, 1, { at: off4, dur: 0.8, ease: ease.move });
  tl.tween(selHead, 0, { at: off4, dur: 0.4, ease: ease.move });
  tl.tween(guess, 0, { at: off4, dur: 0.4, ease: ease.move });

  // line 5 — the shape check
  const a5 = voice.at(5);
  const card = ch('card');
  tl.tween(card, 1, { at: a5, dur: 1.1, ease: ease.move });
  tl.tween(box, BOX_MED, { at: a5, dur: 1.1, ease: ease.move });
  const gate = ch('gate');
  tl.tween(gate, 1, { at: a5 + 0.4, dur: 0.6, ease: ease.enter });
  const tick1 = ch('tick1');
  tl.tween(tick1, 1, { at: voice.on(5, 'offered choice'), dur: 0.45, ease: ease.linear });
  const tick2 = ch('tick2');
  tl.tween(tick2, 1, { at: voice.on(5, 'probabilities'), dur: 0.45, ease: ease.linear });
  const bad = ch('bad');
  tl.tween(bad, 1, { at: voice.on(5, 'Bad output') - 0.1, dur: 0.6, ease: ease.move });
  const stop = ch('stop');
  tl.tween(stop, 1, { at: voice.on(5, 'stops'), dur: 0.45, ease: ease.move });
  const badOut = ch('badOut');
  const but = voice.on(5, 'But');
  tl.tween(badOut, 1, { at: but - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(stop, 0, { at: but, dur: 0.5, ease: ease.move });
  const pass = ch('pass');
  tl.tween(pass, 1, { at: voice.on(5, 'well-formed'), dur: 1.2, ease: ease.move });
  const warn = ch('warn');
  tl.tween(warn, 1, { at: voice.on(5, 'wrong'), dur: 0.45, ease: ease.linear });
  const off5 = voice.end(5) + 0.2;
  tl.tween(gate, 0, { at: off5, dur: 0.5, ease: ease.move });
  tl.tween(warn, 2, { at: off5, dur: 0.5, ease: ease.move });

  // line 6 — the index walks back to the real control
  const a6 = voice.at(6);
  const chain = ch('chain');
  tl.tween(chain, 1, { at: a6 - 0.15, dur: 1.0, ease: ease.move });
  const pageIn = ch('pageIn');
  tl.tween(pageIn, 1, { at: a6 - 0.15, dur: 0.8, ease: ease.enter });
  const walk1 = ch('walk1');
  tl.tween(walk1, 1, { at: voice.on(6, 'maps back'), dur: 0.8, ease: ease.move });
  const fill = ch('fill');
  tl.tween(fill, 1, { at: voice.on(6, 'action'), dur: 0.5, ease: ease.enter });
  const thread = ch('thread');
  tl.tween(thread, 1, { at: voice.on(6, 'snapshot'), dur: 0.9, ease: ease.draw });
  const xs = ch('xs');
  [voice.on(6, 'selector'), voice.on(6, 'coordinates'), voice.on(6, 'executed')].forEach((at, i) =>
    tl.tween(xs, i + 1, { at, dur: 0.45, ease: ease.linear }),
  );

  // line 7 — one round trip saved, the service stays closed
  const a7 = voice.at(7);
  const end7 = ch('end7');
  tl.tween(end7, 1, { at: a7 - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(box, BOX_END, { at: a7 - 0.3, dur: 1.0, ease: ease.move });
  const barA = ch('barA');
  tl.tween(barA, 1, { at: voice.on(7, 'saves'), dur: 1.0, ease: ease.move });
  const barB = ch('barB');
  tl.tween(barB, 1, { at: voice.on(7, 'saves') + 0.5, dur: 0.7, ease: ease.move });
  const saved = ch('saved');
  tl.tween(saved, 1, { at: voice.on(7, 'round trip'), dur: 0.5, ease: ease.enter });
  const closed = ch('closed');
  tl.tween(closed, 1, { at: voice.on(7, 'repository'), dur: 0.5, ease: ease.enter });
  tl.tween(hum, 0, { at: voice.on(7, 'repository'), dur: 0.8, ease: ease.move });

  return {
    tl,
    box,
    c: {
      life, menuIn, boxIn, rewind, trip1, trip1L, trip2, trip2L, merge, oneReq, fold, fly, boxSub, tags, enter, lanes, hum,
      spot, q1, q2, qO, cands, answered, note2, a0, a1, a2, a3, stamp, sel, selHead, disc, guess, retract, card, gate,
      tick1, tick2, bad, stop, badOut, pass, warn, chain, pageIn, walk1, fill, thread, xs, end7, barA, barB, saved, closed,
    },
  };
}
const scene = buildScene();

type Ch = typeof scene.c;
type Vals = { [K in keyof Ch]: number };
function sample(s: SceneState): Vals {
  const out = {} as Vals;
  (Object.keys(scene.c) as (keyof Ch)[]).forEach((k) => {
    out[k] = s.get(scene.c[k]) as number;
  });
  return out;
}

const typed = (text: string, u: number): string => text.slice(0, Math.round(text.length * clamp01(u)));

/** a probability bar: track = 1.0, fill = p */
function Bar({ x, y, p, u, color, o = 1, label }: { x: number; y: number; p: number; u: number; color: string; o?: number; label: string }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x} y={y - 7} width={BAR_W} height={14} rx={7} fill="rgba(148,163,184,0.16)" />
      <rect x={x} y={y - 7} width={BAR_W * p * u} height={14} rx={7} fill={color} />
      <T x={x + BAR_W + 14} y={y + 9} size={24} mono weight={700} color={color} o={seg(u, 0.6, 1)}>
        {label}
      </T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const B = s.get(scene.box);
  const flow = v.life * 0.35;
  const lifeT = v.life;

  // menu → packet
  const foldU = smooth(v.fold);
  const packetFrom: [number, number] = [MENU_X + MENU_W / 2, 302];
  const hover: [number, number] = [700, 320];
  const flyU = smooth(v.fly);
  const enterU = smooth(v.enter);
  const boxMid: [number, number] = [B.x + B.w / 2, B.y + B.h / 2];
  const pkX = lerp(lerp(packetFrom[0], hover[0], flyU), boxMid[0], enterU);
  const pkY = lerp(lerp(packetFrom[1], hover[1], flyU), boxMid[1], enterU) - Math.sin(Math.PI * flyU) * 40;
  const pkS = lerp(lerp(0.6, 1.5, flyU), 0.5, enterU);

  // lanes
  const laneX1 = B.x;
  const laneU = [0, 1, 2, 3].map((i) => smooth(stag(v.lanes, i, 4, 1.6)));
  const retractU = smooth(v.retract);
  const laneLen = (i: number) => (laneX1 - LANE_X) * laneU[i] * (i >= 2 ? 1 - retractU : 1);
  const cardU = smooth(v.card);
  const laneO = (i: number): number => {
    let o = laneU[i] > 0 ? 1 : 0;
    if (i >= 2) o *= 1 - seg(retractU, 0.7, 1);
    else o *= 1 - seg(cardU, 0, 0.5);
    return o;
  };
  const dimOf = (i: number): number => {
    const spotDim = i === 1 ? 1 : i === 0 ? 1 - 0.35 * v.spot : 1 - 0.6 * v.spot;
    return spotDim;
  };
  const discU = v.disc;
  const greyed = (i: number) => (i >= 2 ? discU : 0);

  // line 5: the answer card
  const passU = smooth(v.pass);
  const cardRect: Rect = {
    x: lerp(lerp(LANE_X, 640, cardU), 70, passU),
    y: lerp(LANE_Y[0] - LANE_H / 2, PATH_Y - 56, cardU),
    w: lerp(laneX1 - LANE_X, 290, cardU),
    h: lerp(LANE_Y[1] - LANE_Y[0] + LANE_H, 112, cardU),
  };
  const chainU = smooth(v.chain);
  const end7U = smooth(v.end7);
  // in line 6 the card becomes the choice: "2"
  const choice: Rect = { x: CHOICE_X - 72, y: 306, w: 144, h: 120 };
  const cr: Rect = {
    x: lerp(cardRect.x, choice.x, chainU),
    y: lerp(cardRect.y, choice.y, chainU),
    w: lerp(cardRect.w, choice.w, chainU),
    h: lerp(cardRect.h, choice.h, chainU),
  };
  const cardO = v.card > 0.01 ? (1 - end7U) : 0;

  const badU = smooth(v.bad);
  const badOutU = smooth(v.badOut);

  // page and its To field (lines 6–7)
  const pageX = lerp(PAGE_X - 80, PAGE_X, smooth(v.pageIn));
  const pageY = lerp(PAGE_Y, 90, end7U);
  const [kx, ky] = knot('to', pageX, pageY, PAGE_K);
  const tgRowY = [334, 398];
  const pageShow: Partial<Record<Ctl, number>> = { ticket: 0, search: 0, sug: 0 };

  const corner = v.note2 > 0.5 ? 'an example · made-up numbers' : 'an example';

  return (
    <g>
      <Backlight id={`${ID}-a`} x={B.x + B.w / 2 - 300 + 30 * Math.sin(lifeT * 0.2)} y={330} r={520} color="#94a3b8" />
      <T x={44} y={50} size={20} color={C.muted} o={v.menuIn}>
        {corner}
      </T>

      {/* the service */}
      <ServiceBox
        id={`${ID}-svc`}
        x={B.x}
        y={B.y}
        w={B.w}
        h={B.h}
        o={v.boxIn}
        hum={v.hum + (v.trip1 > 0.4 && v.trip1 < 0.6 ? 1 : 0) + (v.trip2 > 0.4 && v.trip2 < 0.6 ? 1 : 0)}
        life={lifeT}
        size={lerp(30, 40, clamp01((B.w - 180) / 80))}
        sub={v.closed > 0.01 ? ['inside the service:', 'not in the repository'] : ['a remote', 'model service']}
        subO={v.closed > 0.01 ? v.closed : v.boxSub * (1 - seg(B.w, 255, 180) * 0) * (B.w > 200 ? 1 : 0)}
        subColor={v.closed > 0.01 ? C.text : '#cbd5e1'}
      />

      {/* line 0: the menu, from before London */}
      <T x={MENU_X} y={150} size={26} weight={700} color={C.gold} o={v.rewind * v.menuIn}>
        rewind: before London
      </T>
      {v.fold < 0.999 && (
        <g
          transform={`translate(${packetFrom[0]} ${packetFrom[1]}) scale(${1 - 0.85 * foldU}) translate(${-packetFrom[0]} ${-packetFrom[1]})`}
          opacity={v.menuIn * (1 - seg(foldU, 0.3, 0.75))}
        >
          {MENU.map((r, i) => (
            <MenuRow key={r.name} id={`${ID}-m${i}`} x={MENU_X} y={MENU_Y[i]} w={MENU_W} h={56} num={String(i + 1)} name={r.name} value={r.value} />
          ))}
        </g>
      )}

      {/* the two trips, then one */}
      {[
        { yc: LOOP1, u: v.trip1, L: v.trip1L, text: 'trip 1: what operation?', ly: 150 },
        { yc: LOOP2, u: v.trip2, L: v.trip2L, text: 'trip 2: which element?', ly: 494 },
      ].map((t, i) => {
        if (t.L <= 0.01) return null;
        const m = smooth(v.merge);
        const yc = lerp(t.yc, LOOPM, m);
        const o = t.L * (1 - seg(m, 0.75, 1));
        const [x, y] = onLoop(yc, t.u);
        return (
          <g key={i} opacity={o}>
            <path d={loopPath(yc)} fill="none" stroke={C.req} strokeWidth={2} strokeOpacity={0.55} strokeDasharray="7 6" />
            {t.u > 0.002 && t.u < 0.998 && !(t.u > 0.45 && t.u < 0.55) && <Packet x={x} y={y} s={0.55} />}
            <T x={750} y={lerp(t.ly, i === 0 ? 236 : 420, m)} size={26} weight={650} color={C.req} anchor="middle" o={1 - m}>
              {t.text}
            </T>
          </g>
        );
      })}
      {v.merge > 0.7 && v.fly < 0.3 && (
        <g opacity={seg(v.merge, 0.7, 1) * (1 - seg(v.fly, 0, 0.3))}>
          <path d={loopPath(LOOPM)} fill="none" stroke={C.req} strokeWidth={2.6} strokeOpacity={0.8} />
        </g>
      )}
      <T x={750} y={242} size={30} weight={750} color={C.req} anchor="middle" o={v.oneReq}>
        1 request, both questions
      </T>

      {/* line 1: the packet and its four questions */}
      {v.fold > 0.3 && v.enter < 0.999 && <Packet x={pkX} y={pkY} s={pkS} o={seg(v.fold, 0.3, 0.7) * (1 - seg(enterU, 0.8, 1))} glow={v.fly} />}
      {[0, 1, 2, 3].map((k) => {
        const lane = TAG_ORDER[k];
        const u = clamp01(v.tags - k);
        if (u <= 0.01) return null;
        // ride on the packet, then become the lane's name
        const toLane = laneU[lane];
        const x = lerp(612, LANE_X + 18, smooth(toLane));
        const y = lerp(TAG_Y[k], LANE_Y[lane], smooth(toLane));
        const anchorEnd = toLane < 0.5;
        const w = pillW(LANES[lane], 22);
        const o = clamp01(u * 2) * laneO(lane) ** (toLane > 0 ? 1 : 0) * (toLane > 0 ? dimOf(lane) : 1);
        if (toLane > 0.999) return null;
        return (
          <g key={k} opacity={o}>
            {toLane < 0.01 && <path d={`M612 ${y}L${pkX - 40 * pkS} ${pkY}`} stroke={C.req} strokeOpacity={0.4} strokeWidth={1.4} />}
            <Pill x={anchorEnd ? x : x} y={y} text={LANES[lane]} size={22} color={C.req} fill="#2a1f0a" anchor={anchorEnd ? 'end' : 'start'} dashed={lane === 3} />
            {false && w}
          </g>
        );
      })}

      {/* the four strips */}
      {LANES.map((name, i) => {
        const len = laneLen(i);
        const o = laneO(i) * dimOf(i);
        if (len < 2 || o <= 0.01) return null;
        const y = LANE_Y[i];
        const g = greyed(i);
        const x0 = laneX1 - len;
        const glow = i === 1 ? Math.max(v.spot, v.sel) : 0;
        const col = g > 0.5 ? C.muted : C.text;
        const ans = ANSWERS[i];
        const au = [v.a0, v.a1, v.a2, v.a3][i];
        const showContent = laneU[i] > 0.999 && (i < 2 || retractU < 0.01);
        return (
          <g key={name} opacity={o}>
            <defs>
              <linearGradient id={`${ID}-lane${i}`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#151c28" />
                <stop offset="1" stopColor="#1e2633" />
              </linearGradient>
            </defs>
            {glow > 0.01 && <rect x={x0 - 6} y={y - LANE_H / 2 - 6} width={len + 6} height={LANE_H + 12} rx={16} fill={C.menu} opacity={0.12 * glow} />}
            <rect x={x0} y={y - LANE_H / 2} width={len + 14} height={LANE_H} rx={12} fill={`url(#${ID}-lane${i})`} stroke={glow > 0.01 ? C.menu : C.svc} strokeOpacity={0.5 + 0.5 * glow} strokeWidth={1.5 + glow} strokeDasharray={i === 3 ? '8 6' : undefined} />
            {showContent && (
              <>
                <text x={LANE_X + 18} y={y + 8} fontSize={22} fontFamily={MONO} fontWeight={650}>
                  <tspan fill={g > 0.5 ? C.muted : C.req}>{name}</tspan>
                  {au > 0.01 && (
                    <tspan x={ANS_X} y={y + 10} fontSize={28} fontWeight={750} fill={col} fillOpacity={au}>
                      {ans.text}
                    </tspan>
                  )}
                </text>
                {/* line 2: the operation strip still waiting */}
                {i === 0 && au < 0.5 && (
                  <g opacity={1 - au * 2}>
                    {[0, 1, 2].map((d) => (
                      <circle key={d} cx={ANS_X + 14 + d * 26} cy={y} r={6} fill={C.muted} opacity={0.35 + 0.65 * Math.max(0, Math.sin(lifeT * 4 - d * 0.9))} />
                    ))}
                  </g>
                )}
                {/* line 2: two candidates in the typing strip */}
                {i === 1 && v.cands > 0.01 && au < 0.999 && (
                  <g>
                    <Pill x={ANS_X} y={y} text="[1] From" size={22} color={C.text} stroke={C.menu} o={stag(v.cands, 0, 2, 1) * (1 - au)} />
                    <Pill x={ANS_X + pillW('[1] From', 22) + 12} y={y} text="[2] To" size={22} color={C.text} stroke={C.menu} o={stag(v.cands, 1, 2, 1) * (1 - au)} />
                    <T x={ANS_X + pillW('[1] From', 22) + pillW('[2] To', 22) + 30} y={y + 8} size={21} weight={650} color={C.menu} o={v.answered}>
                      answered without waiting
                    </T>
                  </g>
                )}
                {au > 0.01 && (
                  <g opacity={au}>
                    <Bar x={BAR_X} y={y} p={ans.p} u={au} color={g > 0.5 ? C.muted : i === 0 ? C.req : C.text} label={ans.pText} />
                  </g>
                )}
              </>
            )}
          </g>
        );
      })}
      {/* stamps on the unused strips */}
      {v.stamp > 0.01 && retractU < 0.99 && (() => {
        const s1 = 1 + 0.6 * (1 - clamp01(v.stamp));
        const words = discU > 0.5 ? 'discarded' : 'not an instruction';
        const len = laneLen(2);
        return (
          <g opacity={clamp01(v.stamp * 2) * (1 - seg(retractU, 0, 0.5))} transform={`translate(${laneX1 - len + 600} ${LANE_Y[2]}) scale(${s1})`}>
            <rect x={-122} y={-21} width={244} height={42} rx={8} fill="#1b2230" stroke="#e2e8f0" strokeWidth={2} />
            <T x={0} y={8} size={24} weight={800} anchor="middle" color="#e2e8f0">
              {words}
            </T>
          </g>
        );
      })()}
      {discU > 0.01 && retractU < 0.99 && (
        <g opacity={discU * (1 - seg(retractU, 0, 0.5))} transform={`translate(${laneX1 - laneLen(3) + 600} ${LANE_Y[3]})`}>
          <rect x={-122} y={-21} width={244} height={42} rx={8} fill="#1b2230" stroke="#e2e8f0" strokeWidth={2} />
          <T x={0} y={8} size={24} weight={800} anchor="middle" color="#e2e8f0">
            discarded
          </T>
        </g>
      )}

      {/* line 2 header: the conditional question */}
      {(v.q1 > 0.01 || v.q2 > 0.01) && (
        <text x={LANE_X + 18} y={112} fontSize={34} fontFamily={MONO} fontWeight={750} opacity={v.qO}>
          <tspan fill={C.req}>{typed('IF TYPE_TEXT → ', v.q1)}</tspan>
          <tspan fill={C.text}>{typed('which field?', v.q2)}</tspan>
        </text>
      )}
      {/* line 4 header and the one arrow */}
      <T x={LANE_X + 18} y={112} size={32} mono weight={750} color={C.menu} o={v.selHead}>
        TYPE_TEXT → use type_text_target
      </T>
      {v.sel > 0.01 && (
        <g opacity={1 - seg(cardU, 0, 0.4)}>
          <path
            d={`M${LANE_X} ${LANE_Y[0]}C${LANE_X - 70} ${LANE_Y[0]} ${LANE_X - 70} ${LANE_Y[1]} ${LANE_X - 6} ${LANE_Y[1]}`}
            fill="none"
            stroke={C.menu}
            strokeWidth={3.5}
            pathLength={1}
            strokeDasharray={`${v.sel} 2`}
            strokeLinecap="round"
          />
          {v.sel > 0.95 && <path d={`M${LANE_X - 18} ${LANE_Y[1] - 9}L${LANE_X - 4} ${LANE_Y[1]}L${LANE_X - 18} ${LANE_Y[1] + 9}`} fill="none" stroke={C.menu} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      )}
      <T x={LANE_X + 18 + (laneX1 - LANE_X) / 2} y={500} size={28} weight={700} anchor="middle" color={C.text} o={v.guess}>
        guesses never reach the browser
      </T>

      {/* line 5: the gate */}
      {v.gate > 0.01 && (
        <g opacity={v.gate}>
          <defs>
            <linearGradient id={`${ID}-post`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#334155" />
              <stop offset="1" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          {[GATE_X - 70, GATE_X + 52].map((gx) => (
            <g key={gx}>
              <rect x={gx - 8} y={PATH_Y - 128} width={34} height={256} rx={12} fill={v.stop > 0.05 ? C.stop : C.menu} opacity={0.1 * Math.max(v.tick2, v.stop)} />
              <rect x={gx} y={PATH_Y - 120} width={18} height={240} rx={6} fill={`url(#${ID}-post)`} stroke={v.stop > 0.05 ? C.stop : v.tick2 > 0.5 ? C.menu : '#64748b'} strokeOpacity={0.8} />
            </g>
          ))}
          <rect x={GATE_X - 80} y={PATH_Y - 132} width={160} height={16} rx={6} fill="#334155" stroke="#64748b" />
          <T x={GATE_X} y={PATH_Y - 146} size={22} weight={700} anchor="middle" color={C.muted}>
            shape check
          </T>
          <Check x={GATE_X - 250} y={116} s={popScale(v.tick1)} o={clamp01(v.tick1 * 2)} />
          <T x={GATE_X - 222} y={125} size={26} weight={650} o={clamp01(v.tick1 * 2)}>
            choice is an offered id
          </T>
          <Check x={GATE_X - 250} y={160} s={popScale(v.tick2)} o={clamp01(v.tick2 * 2)} />
          <T x={GATE_X - 222} y={169} size={26} weight={650} o={clamp01(v.tick2 * 2)}>
            probabilities add up to 1 (±0.02)
          </T>
        </g>
      )}
      {/* the bad answer and the stop */}
      {v.bad > 0.01 && v.badOut < 0.999 && (
        <g opacity={clamp01(v.bad * 2) * (1 - badOutU)} transform={`translate(0 ${lerp(-200, 0, badU) + badOutU * 120})`}>
          <rect x={GATE_X - 95} y={PATH_Y - 44} width={190} height={88} rx={14} fill="#2a1418" stroke={C.stop} strokeWidth={2} />
          <text x={GATE_X} y={PATH_Y - 6} textAnchor="middle" fontFamily={MONO} fontSize={26} fontWeight={750} fill={C.stop}>
            <tspan>choice "9"</tspan>
            <tspan x={GATE_X} dy={30} fontFamily={UI} fontSize={21} fontWeight={600}>
              not offered
            </tspan>
          </text>
        </g>
      )}
      <StopBar x={GATE_X - 120} y={PATH_Y + 64} w={240} drop={v.stop} text="no action executed" />

      {/* the answer card: two strips merged, then the choice "2" */}
      {cardO > 0.01 && (() => {
        const u = chainU;
        return (
          <g opacity={cardO}>
            <rect x={cr.x - 6} y={cr.y - 6} width={cr.w + 12} height={cr.h + 12} rx={20} fill={C.menu} opacity={0.08 + 0.08 * u} />
            <rect x={cr.x} y={cr.y} width={cr.w} height={cr.h} rx={16} fill="#0f2c25" stroke={C.menu} strokeWidth={2} />
            {u < 0.5 && cardU > 0.5 && (
              <text x={cr.x + 22} y={cr.y + 46} fontFamily={MONO} fontSize={26} fontWeight={750} opacity={1 - u * 2}>
                <tspan fill={C.req}>TYPE_TEXT</tspan>
                <tspan x={cr.x + cr.w - 22} textAnchor="end" fill={C.req}>
                  0.88
                </tspan>
                <tspan x={cr.x + 22} dy={40} fill={C.text}>
                  [2] To
                </tspan>
                <tspan x={cr.x + cr.w - 22} textAnchor="end" fill={C.text}>
                  0.92
                </tspan>
              </text>
            )}
            {u > 0.5 && (
              <g opacity={(u - 0.5) * 2}>
                <T x={cr.x + cr.w / 2} y={cr.y - 16} size={24} weight={650} anchor="middle" color={C.muted}>
                  choice
                </T>
                <T x={cr.x + cr.w / 2} y={cr.y + cr.h / 2 + 24} size={66} mono weight={800} anchor="middle" color={C.gold}>
                  "2"
                </T>
              </g>
            )}
          </g>
        );
      })()}
      {/* amber warning: the shape, not the truth */}
      {v.warn > 0.01 && v.warn < 1.99 && (() => {
        const o = clamp01(v.warn * 2) * (1 - clamp01(v.warn - 1));
        const sc = 1 + 0.5 * (1 - clamp01(v.warn));
        const cx = 70 + 145;
        return (
          <g opacity={o} transform={`translate(${cx} ${PATH_Y + 118}) scale(${sc})`}>
            <rect x={-160} y={-36} width={320} height={78} rx={12} fill="#2a1f0a" stroke={C.req} strokeWidth={2.2} />
            <text x={0} y={-6} textAnchor="middle" fontSize={25} fontWeight={750} fontFamily={UI} fill={C.req}>
              <tspan>checks the shape</tspan>
              <tspan x={0} dy={31}>
                not whether it is right
              </tspan>
            </text>
          </g>
        );
      })()}

      {/* line 6: the chain back to the page */}
      {v.pageIn > 0.01 && (
        <FlightPage
          id={`${ID}-page`}
          x={pageX}
          y={pageY}
          k={PAGE_K}
          crop={PAGE_CROP}
          show={pageShow}
          o={v.pageIn}
          lit={{ to: v.thread }}
          toGlow={v.thread}
          life={lifeT}
        />
      )}
      {v.chain > 0.01 && (() => {
        const o = clamp01(v.chain * 2) * (1 - end7U);
        const top = 280;
        return (
          <g opacity={o}>
            <rect x={TG_X} y={top} width={TG_W} height={164} rx={16} fill="#0c1a17" stroke={C.menu} strokeOpacity={0.7} strokeWidth={1.6} />
            <T x={TG_X + 18} y={top - 14} size={22} mono weight={700} color={C.menu}>
              TYPE_TEXT targets
            </T>
            {[0, 1].map((r) => {
              const lit = r === 1 ? v.walk1 : 0;
              return (
                <g key={r}>
                  <rect x={TG_X + 12} y={tgRowY[r] - 24} width={TG_W - 24} height={48} rx={10} fill={lit > 0.01 ? '#13372d' : 'transparent'} stroke={C.gold} strokeOpacity={0.9 * lit} strokeWidth={2} />
                  <text x={TG_X + 28} y={tgRowY[r] + 10} fontFamily={UI} fontSize={28}>
                    <tspan fontFamily={MONO} fontWeight={800} fill={C.gold}>{`[${r + 1}]`}</tspan>
                    <tspan dx={14} fontWeight={600} fill={C.text}>
                      {r === 0 ? 'From' : 'To'}
                    </tspan>
                  </text>
                </g>
              );
            })}
            <T x={TG_X + TG_W / 2} y={top + 164 + 40} size={26} weight={700} anchor="middle" color={C.text} o={v.fill}>
              → action: fill To
            </T>
          </g>
        );
      })()}
      {/* the "2" walks from the choice to entry 2 */}
      {v.walk1 > 0.01 && v.walk1 < 0.999 && (() => {
        const u = smooth(v.walk1);
        const x = lerp(CHOICE_X, TG_X + TG_W - 40, u);
        const y = lerp(366, tgRowY[1], u) - Math.sin(Math.PI * u) * 50;
        return (
          <T x={x} y={y + 14} size={40} mono weight={800} anchor="middle" color={C.gold}>
            2
          </T>
        );
      })()}
      {v.walk1 > 0.01 && v.end7 < 0.999 && (
        <path d={`M${CHOICE_X - 76} 366L${TG_X + TG_W + 10} ${tgRowY[1]}`} stroke={C.gold} strokeWidth={2.4} strokeDasharray="6 6" opacity={seg(v.walk1, 0.6, 1) * (1 - end7U)} />
      )}
      {v.thread > 0.01 && (
        <Thread x1={kx} y1={ky} x2={TG_X} y2={tgRowY[1]} p={v.thread} flow={flow} o={1 - end7U} bright={0.6} />
      )}
      {v.xs > 0.01 && (
        <g opacity={1 - end7U}>
          {['selector', 'coordinates', 'code to run'].map((w, i) => {
            const u = clamp01(v.xs - i);
            if (u <= 0.01) return null;
            const x = [330, 620, 940][i];
            const yy = 150;
            return (
              <g key={w} opacity={clamp01(u * 2)}>
                <circle cx={x - 22} cy={yy} r={15} fill={C.stop} opacity={0.16} />
                <path d={`M${x - 29} ${yy - 7}l14 14M${x - 15} ${yy - 7}l-14 14`} stroke={C.stop} strokeWidth={3.2} strokeLinecap="round" />
                <T x={x} y={yy + 9} size={28} weight={650} color="#cbd5e1">
                  {w}
                </T>
                <path d={`M${x - 4} ${yy}H${x + tw(w, 28) + 4}`} stroke={C.stop} strokeWidth={2.4} opacity={seg(u, 0.4, 1)} />
              </g>
            );
          })}
        </g>
      )}

      {/* line 7: two trips against one */}
      {v.barA > 0.01 && (() => {
        const X0 = 230;
        const SEG = 250;
        const yA = 400;
        const yB = 480;
        const uA = smooth(v.barA);
        const uB = smooth(v.barB);
        const segRect = (x: number, y: number, w: number, color: string, o: number, key: string) => (
          <g key={key} opacity={o}>
            <rect x={x} y={y - 20} width={Math.max(0, w)} height={40} rx={10} fill={color} opacity={0.85} />
          </g>
        );
        return (
          <g>
            <T x={X0 - 20} y={yA + 10} size={28} weight={700} anchor="end" color={C.text} o={uA}>
              2 trips
            </T>
            {segRect(X0, yA, SEG * clamp01(uA * 2) - 4, C.svc, 1, 'a1')}
            {segRect(X0 + SEG + 4, yA, SEG * clamp01(uA * 2 - 1) - 4, C.svc, 1, 'a2')}
            <T x={X0 - 20} y={yB + 10} size={28} weight={700} anchor="end" color={C.req} o={uB}>
              1 trip
            </T>
            {segRect(X0, yB, SEG * uB - 4, C.req, 1, 'b1')}
            {v.saved > 0.01 && (
              <g opacity={v.saved}>
                <rect x={X0 + SEG + 4} y={yB - 20} width={SEG - 4} height={40} rx={10} fill="none" stroke={C.menu} strokeWidth={2} strokeDasharray="7 6" />
                <T x={X0 + SEG + SEG / 2 + 2} y={yB + 8} size={22} weight={700} anchor="middle" color={C.menu}>
                  saved: 1 round trip
                </T>
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

function popScale(u: number): number {
  const c = 1.9;
  const v = clamp01(u) - 1;
  return 1 + (c + 1) * v * v * v + c * v * v;
}

export const vizScene = () => scene;
