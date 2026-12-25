// Threads and Reactions, chapter 2: ten notes of one conversation arrive from three relays in the
// wrong order, and each one's own markers pull it into place in a thread tree. An orphan waits on
// the left until its parent lands. Then the tally, a second client building the same shape, the
// same notes flattened by timestamp alone, and the tree back again with the relays plain beside it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  CastDefs,
  DIM,
  DrawPath,
  EPill,
  Glow,
  INK,
  MONO,
  ROOT_LIT,
  REPLY_LIT,
  RELAY_LIT,
  RelayTower,
  Txt,
  bump,
  clamp,
  lerp,
  quadAt,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const P = 'nips-threads-and-reactions-2';

// ---------------------------------------------------------------------------
// The thread (example clock times, made up). Index = creation order.
// lx / lv: place in the tree (x offset from the root, level).
// ---------------------------------------------------------------------------
interface Note {
  t: string;
  parent: number | null;
  lx: number;
  lv: number;
}
const NOTES: Note[] = [
  { t: '9:00', parent: null, lx: 0, lv: 0 },
  { t: '9:02', parent: 0, lx: 220, lv: 1 },
  { t: '9:04', parent: 0, lx: -220, lv: 1 },
  { t: '9:07', parent: 2, lx: -340, lv: 2 },
  { t: '9:09', parent: 1, lx: 120, lv: 2 },
  { t: '9:11', parent: 2, lx: -100, lv: 2 },
  { t: '9:15', parent: 1, lx: 320, lv: 2 },
  { t: '9:18', parent: 3, lx: -340, lv: 3 },
  { t: '9:20', parent: 5, lx: -100, lv: 3 },
  { t: '9:26', parent: 8, lx: -100, lv: 4 },
];
const byTime = (t: string) => NOTES.findIndex((n) => n.t === t);
// arrival order: 9:07, 9:02, 9:26, 9:00, 9:09, 9:04, 9:20, 9:11, 9:18, 9:15
const ARRIVAL = ['9:07', '9:02', '9:26', '9:00', '9:09', '9:04', '9:20', '9:11', '9:18', '9:15'].map(byTime);
const arrIdx = (i: number) => ARRIVAL.indexOf(i);
// which relay delivered each arrival (an example too)
type Relay = 0 | 1 | 2;
const ARR_RELAY: Relay[] = [0, 1, 2, 0, 2, 1, 0, 2, 1, 0];
const relayOf = (i: number): Relay => ARR_RELAY[arrIdx(i)];
const RELAY_TINT = ['#a78bfa', '#fbbf24', '#38bdf8'];
const RELAY_NAME = ['Relay A', 'Relay B', 'Relay C'];
const R = 44; // note radius at scale 1
const LEVEL = 96;
const SPREAD = 1.25;

// ---------------------------------------------------------------------------
// Spots a note can stand in
// ---------------------------------------------------------------------------
type Spot = 'tower' | 'row' | 'lift' | 'wait1' | 'wait2' | 'tree' | 'flat';
interface Layout {
  cx: number;
  top: number;
  s: number;
}
const TREE_HOME: Layout = { cx: 700, top: 100, s: 1 };
const TREE_TALLY: Layout = { cx: 520, top: 222, s: 0.68 };
const TREE_SIDE: Layout = { cx: 380, top: 222, s: 0.68 };
const TREE_END: Layout = { cx: 680, top: 198, s: 0.78 };
const TOWERS0 = [330, 640, 950].map((x) => ({ x, y: 210 }));
const LIFT: Record<number, Pt> = { [byTime('9:00')]: { x: 300, y: 130 }, [byTime('9:02')]: { x: 640, y: 130 }, [byTime('9:11')]: { x: 980, y: 130 } };
const WAIT1 = { x: 110, y: 210 };
const WAIT2 = { x: 110, y: 350 };
const rowX = (i: number) => 150 + arrIdx(i) * 100;
const flatX = (i: number) => 150 + i * 109;
const FLAT_Y = 340;

interface Step {
  to: Spot;
  at: number;
  dur: number;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  const on = (l: number, w: string) => voice.on(l, w);

  // ---- every note's route ----
  const routes: Spot[][] = NOTES.map(() => ['tower', 'row']);
  const steps: Step[][] = NOTES.map(() => []);
  const go = (t: string, to: Spot, at: number, dur = 0.9) => {
    const i = byTime(t);
    routes[i].push(to);
    steps[i].push({ to, at, dur });
  };
  // line 0: drops from the towers, in arrival order
  ARRIVAL.forEach((i, k) => steps[i].push({ to: 'row', at: 0.3 + k * 0.6, dur: 0.8 }));
  // line 1: three notes lift to show their tags, then go back
  go('9:11', 'lift', on(1, 'Each reply') - 0.1);
  go('9:02', 'lift', on(1, 'Each reply') + 0.3);
  go('9:00', 'lift', on(1, 'Each reply') + 0.6);
  const back = voice.at(2) - 0.4;
  go('9:11', 'row', back);
  go('9:02', 'row', back);
  go('9:00', 'row', back);
  // line 2: the client reads the claims
  go('9:07', 'wait1', on(2, 'First arrival') - 0.1);
  go('9:02', 'tree', on(2, 'Next'));
  go('9:26', 'wait2', on(2, 'Then the root') - 0.6, 0.7);
  go('9:00', 'tree', on(2, 'root itself'));
  // line 3: the rest snap in
  go('9:09', 'tree', on(3, 'snap in'));
  go('9:04', 'tree', on(3, 'pulled'));
  go('9:07', 'tree', on(3, 'markers') - 0.1);
  go('9:20', 'wait1', on(3, 'missing parent'));
  go('9:11', 'tree', on(3, 'Nobody asked'), 0.8);
  go('9:20', 'tree', on(3, 'Nobody asked') + 0.4, 0.8);
  go('9:26', 'tree', on(3, 'Nobody asked') + 0.4, 0.8);
  go('9:18', 'tree', on(3, 'the tags knew') - 0.4, 0.7);
  go('9:15', 'tree', on(3, 'the tags knew'), 0.7);
  // line 5: flattened by time; line 6: back to the tree
  NOTES.forEach((n, i) => go(n.t, 'flat', on(5, 'old position') + i * 0.1, 1.0));
  NOTES.forEach((n, i) => go(n.t, 'tree', voice.at(6) + 0.1 + (9 - i) * 0.05, 1.1));

  const nCh = NOTES.map((_, i) => {
    const ch = tl.channel(`n${i}`, 0);
    steps[i].forEach((st, k) => tl.tween(ch, k + 1, { at: st.at, dur: st.dur, ease: ease.move }));
    return ch;
  });

  // ---- branch lines: grow when a note's parent is there ----
  const edgeAt: Record<string, number> = {
    '9:02': on(2, 'tree has a trunk') - 0.1,
    '9:09': on(3, 'snap in') + 0.8,
    '9:04': on(3, 'pulled') + 0.8,
    '9:07': on(3, 'markers') + 0.7,
    '9:26': on(3, 'finds its branch') - 0.1,
    '9:11': on(3, 'Nobody asked') + 0.7,
    '9:20': on(3, 'Nobody asked') + 1.0,
    '9:18': on(3, 'the tags knew') + 0.3,
    '9:15': on(3, 'the tags knew') + 0.6,
  };
  const eCh = NOTES.map((n, i) => {
    const ch = tl.channel(`e${i}`, 0);
    if (edgeAt[n.t] !== undefined) tl.tween(ch, 1, { at: edgeAt[n.t], dur: 0.6, ease: ease.draw });
    return ch;
  });
  const edgeOp = tl.channel('edgeOp', 1);
  tl.tween(edgeOp, 0, { at: on(5, 'Strip') - 0.05, dur: 1.0, ease: ease.move });
  const redraw = tl.channel('redraw', 1);
  tl.set(redraw, 0, on(5, 'Strip') + 1.2);
  tl.set(edgeOp, 1, on(5, 'Strip') + 1.25);
  tl.tween(redraw, 1, { at: voice.at(6) + 0.9, dur: 1.2, ease: ease.draw });

  const orphanFix = tl.channel('orphanFix', 0); // red → its own colour
  tl.tween(orphanFix, 1, { at: on(3, 'finds its branch') + 0.3, dur: 0.6, ease: ease.move });

  // ---- layouts ----
  const tree = tl.channel<Layout>('tree', TREE_HOME);
  tl.tween(tree, TREE_TALLY, { at: on(4, 'Pull back') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(tree, TREE_SIDE, { at: on(4, 'Any client') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(tree, TREE_END, { at: voice.at(6), dur: 1.2, ease: ease.move });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: on(4, 'Any client') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(copy, 0, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.move });
  const rowY = tl.channel('rowY', 420);
  tl.tween(rowY, 462, { at: voice.at(1), dur: 0.8, ease: ease.move });

  // ---- towers ----
  const towers = tl.channel('towers', 0); // 0 = across the top, 1 = small column on the right
  tl.tween(towers, 1, { at: voice.at(1) - 0.2, dur: 1.0, ease: ease.move });
  const towersIn = tl.channel('towersIn', 0);
  tl.tween(towersIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(towersIn, 0, { at: on(4, 'Pull back'), dur: 0.6, ease: ease.move });
  const ends = tl.channel('ends', 0); // plain relays on each side, line 6
  tl.tween(ends, 1, { at: on(6, 'Relays stay dumb') - 0.1, dur: 0.7, ease: ease.enter });

  // ---- line 0 highlights ----
  const firstTwo = tl.channel('firstTwo', 0);
  tl.tween(firstTwo, 1, { at: on(0, 'Seven past nine') - 0.05, dur: 0.5, ease: ease.enter });
  const backArrow = tl.channel('backArrow', 0);
  tl.tween(backArrow, 1, { at: on(0, 'before') - 0.05, dur: 0.7, ease: ease.draw });
  const endBegin = tl.channel('endBegin', 0);
  tl.tween(endBegin, 1, { at: on(0, 'The end') - 0.05, dur: 0.5, ease: ease.enter });
  const beginning = tl.channel('beginning', 0);
  tl.tween(beginning, 1, { at: on(0, 'beginning') - 0.05, dur: 0.5, ease: ease.enter });
  const hiOut = tl.channel('hiOut', 0);
  tl.tween(hiOut, 1, { at: voice.end(0) + 0.15, dur: 0.6, ease: ease.move });
  const orderLbl = tl.channel('orderLbl', 0);
  tl.tween(orderLbl, 1, { at: on(0, 'whatever order') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(orderLbl, 0, { at: voice.end(0) + 0.2, dur: 0.6, ease: ease.move });
  const rowMute = tl.channel('rowMute', 0); // the idle row drops its times while three notes speak
  tl.tween(rowMute, 1, { at: voice.at(1) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(rowMute, 0, { at: voice.at(2) - 0.2, dur: 0.6, ease: ease.move });

  // ---- line 1: the server that isn't, and the claims ----
  const server = tl.channel('server', 0);
  tl.tween(server, 1, { at: voice.at(1) - 0.1, dur: 0.5, ease: ease.enter });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: on(1, 'owns') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(server, 0, { at: on(1, 'Each reply') - 0.4, dur: 0.5, ease: ease.move });
  const rootTags = tl.channel('rootTags', 0);
  tl.tween(rootTags, 1, { at: on(1, 'root tag') - 0.1, dur: 0.6, ease: ease.enter });
  const replyTag = tl.channel('replyTag', 0);
  tl.tween(replyTag, 1, { at: on(1, 'reply tag') - 0.1, dur: 0.5, ease: ease.enter });
  const topLvl = tl.channel('topLvl', 0);
  tl.tween(topLvl, 1, { at: on(1, 'below the top level') - 0.05, dur: 0.5, ease: ease.enter });
  const tagsOut = tl.channel('tagsOut', 0);
  tl.tween(tagsOut, 1, { at: back - 0.3, dur: 0.5, ease: ease.move });

  // ---- line 2/3 labels ----
  const looking = tl.channel('looking', 0);
  tl.tween(looking, 1, { at: on(2, 'parent it has') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(looking, 0, { at: on(3, 'pulled') - 0.2, dur: 0.4, ease: ease.move });
  const rootSlot = tl.channel('rootSlot', 0);
  tl.tween(rootSlot, 1, { at: on(2, 'a branch off') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rootSlot, 0, { at: on(2, 'root itself') + 0.6, dur: 0.4, ease: ease.move });
  const unseen = tl.channel('unseen', 0);
  tl.tween(unseen, 1, { at: on(3, 'the red one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(unseen, 0, { at: on(3, 'finds its branch') + 0.4, dur: 0.5, ease: ease.move });
  const nobody = tl.channel('nobody', 0);
  tl.tween(nobody, 1, { at: on(3, 'Nobody asked') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(nobody, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // ---- line 4: tally ----
  const tally = tl.channel('tally', 0);
  tl.tween(tally, 1, { at: on(4, 'ten notes') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tally, 2, { at: on(4, 'three relays') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tally, 3, { at: on(4, 'zero questions') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(tally, 4, { at: on(4, 'one thread') - 0.05, dur: 0.6, ease: ease.enter });
  const tallyOut = tl.channel('tallyOut', 0);
  tl.tween(tallyOut, 1, { at: voice.at(6) + 0.1, dur: 0.6, ease: ease.move });

  // ---- line 5: flat ----
  const flatLbl = tl.channel('flatLbl', 0);
  tl.tween(flatLbl, 1, { at: on(5, 'timestamps') - 0.05, dur: 0.5, ease: ease.enter });
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: on(5, 'flat') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(press, 0, { at: on(5, 'flat') + 0.45, dur: 0.5, ease: ease.move });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: on(5, 'flat') - 0.05, dur: 0.5, ease: ease.enter });
  const who = tl.channel('who', 0);
  tl.tween(who, 1, { at: on(5, 'who answered') - 0.05, dur: 0.8, ease: ease.enter });
  const flatOut = tl.channel('flatOut', 0);
  tl.tween(flatOut, 1, { at: voice.end(5) + 0.1, dur: 0.6, ease: ease.move });

  // ---- line 6 ----
  const structure = tl.channel('structure', 0);
  tl.tween(structure, 1, { at: on(6, 'structure lives') - 0.05, dur: 0.6, ease: ease.enter });
  const smart = tl.channel('smart', 0);
  tl.tween(smart, 1, { at: on(6, 'clients stay smart') - 0.05, dur: 0.6, ease: ease.enter });
  const waiter = tl.channel('waiter', 0);
  tl.tween(waiter, 1, { at: on(6, 'survives') - 0.1, dur: 0.8, ease: ease.enter });

  return {
    tl, life, routes, nCh, eCh, edgeOp, redraw, orphanFix, tree, copy, rowY, towers, towersIn, ends,
    firstTwo, backArrow, endBegin, beginning, hiOut, orderLbl, server, cross, rootTags, replyTag, topLvl, tagsOut,
    rowMute, looking, rootSlot, unseen, nobody, tally, tallyOut, flatLbl, press, feed, who, flatOut, structure, smart, waiter,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
const treePos = (i: number, L: Layout): Pt => ({ x: L.cx + NOTES[i].lx * SPREAD * L.s, y: L.top + NOTES[i].lv * LEVEL * L.s });

function NoteDot({
  x,
  y,
  r,
  label,
  tint,
  glow = 0,
  opacity = 1,
  textSize,
  squash = 1,
  labelOp = 1,
}: {
  x: number;
  y: number;
  r: number;
  label?: string;
  tint: string;
  glow?: number;
  opacity?: number;
  textSize?: number;
  squash?: number;
  labelOp?: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={squash !== 1 ? `translate(${x} ${y}) scale(1 ${squash}) translate(${-x} ${-y})` : undefined}>
      <Glow x={x} y={y} r={r * 1.9} color={tint} opacity={glow} />
      <circle cx={x + 3} cy={y + 6} r={r} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={r} fill={tint} opacity={0.28} />
      <circle cx={x} cy={y} r={r} fill={`url(#${P}-dot)`} />
      <circle cx={x} cy={y} r={r - 1.5} fill="none" stroke={tint} strokeWidth={3} />
      <ellipse cx={x - r * 0.25} cy={y - r * 0.45} rx={r * 0.5} ry={r * 0.22} fill="#fff" opacity={0.12} />
      {label && labelOp > 0.01 && (
        <text opacity={labelOp} x={x} y={y + (textSize ?? 28) * 0.36} fontSize={textSize ?? 28} fontWeight={700} fill="#f4f7fb" textAnchor="middle" fontFamily={MONO}>
          {label}
        </text>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const life = g(scene.life);
  const tree = g(scene.tree);
  const rowY = g(scene.rowY);
  const towers = g(scene.towers);
  const orphanFix = g(scene.orphanFix);
  const press = g(scene.press);
  const rowMute = g(scene.rowMute);
  const redraw = g(scene.redraw);
  const edgeOp = g(scene.edgeOp);

  const towerPos = (k: number) => {
    const a = TOWERS0[k];
    const b = { x: 1190, y: 190 + k * 128 };
    return { x: lerp(a.x, b.x, towers), y: lerp(a.y, b.y, towers), s: lerp(1, 0.58, towers) };
  };

  const spotPos = (i: number, spot: Spot): { x: number; y: number; s: number } => {
    switch (spot) {
      case 'tower': {
        const tp = towerPos(relayOf(i));
        return { x: tp.x, y: tp.y - 50 * tp.s, s: 0.4 };
      }
      case 'row':
        return { x: rowX(i), y: rowY, s: 1 };
      case 'lift':
        return { x: LIFT[i].x, y: LIFT[i].y, s: 1 };
      case 'wait1':
        return { x: WAIT1.x, y: WAIT1.y, s: 1 };
      case 'wait2':
        return { x: WAIT2.x, y: WAIT2.y, s: 1 };
      case 'tree': {
        const p = treePos(i, tree);
        return { x: p.x, y: p.y, s: tree.s };
      }
      case 'flat':
        return { x: flatX(i), y: FLAT_Y, s: 1 };
    }
  };

  // where every note is now
  const pos = NOTES.map((_, i) => {
    const v = g(scene.nCh[i]);
    const route = scene.routes[i];
    const k = Math.min(Math.floor(v), route.length - 1);
    const u = v - k;
    const a = spotPos(i, route[k]);
    if (u <= 0.0001 || k >= route.length - 1) return { ...a, v, spot: route[k] };
    const b = spotPos(i, route[k + 1]);
    const q = quadAt(a, b, Math.abs(b.x - a.x) > 30 ? -40 : 0, u);
    return { x: q.x, y: q.y, s: lerp(a.s, b.s, u), v, spot: u > 0.5 ? route[k + 1] : route[k] };
  });
  const bob = (i: number) => Math.sin(life * 1.3 + i * 0.9) * 2.5;

  // colours: relay tint; the orphan is red from the moment it waits until it finds its branch
  const tintOf = (i: number) => {
    if (NOTES[i].t === '9:26') {
      const waitStart = 2; // route index of wait2
      const v = pos[i].v;
      if (v >= waitStart && orphanFix < 1) return orphanFix > 0.5 ? RELAY_TINT[relayOf(i)] : BAD;
      if (v > waitStart - 0.5 && v < waitStart) return BAD;
    }
    return RELAY_TINT[relayOf(i)];
  };

  const firstTwo = g(scene.firstTwo) * (1 - g(scene.hiOut));
  const endBegin = g(scene.endBegin) * (1 - g(scene.hiOut));
  const beginning = g(scene.beginning) * (1 - g(scene.hiOut));
  const smart = g(scene.smart);
  const copy = g(scene.copy);
  const tally = g(scene.tally);
  const tallyOut = g(scene.tallyOut);
  const towersIn = g(scene.towersIn);
  const tagsOut = g(scene.tagsOut);

  // the second client's copy of the tree (line 4)
  const COPY: Layout = { cx: 965, top: 250, s: 0.5 };

  return (
    <g>
      <CastDefs p={P} />
      <defs>
        <radialGradient id={`${P}-dot`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#2c3850" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0b111c" stopOpacity="0.9" />
        </radialGradient>
      </defs>

      {/* ------------------------------------------------ relays */}
      {[0, 1, 2].map((k) => {
        const tp = towerPos(k);
        const blink = 0.5 + 0.5 * Math.sin(life * 3 + k * 2);
        return (
          <RelayTower
            key={k}
            p={P}
            x={tp.x}
            y={tp.y}
            s={tp.s}
            lit={0.35 + 0.3 * blink}
            name={towers < 0.5 || g(scene.ends) > 2 ? RELAY_NAME[k] : undefined}
            nameSize={26}
            tint={RELAY_TINT[k]}
            opacity={towersIn}
          />
        );
      })}

      {/* line 0: arrival order */}
      {g(scene.orderLbl) > 0.01 && (
        <g opacity={g(scene.orderLbl)}>
          <line x1={110} y1={rowY + 64} x2={1080} y2={rowY + 64} stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <path d={`M1080,${rowY + 64} l-14,-8 v16 z`} fill={DIM} />
          <Txt x={1092} y={rowY + 73} size={26} weight={600} anchor="start" color={DIM}>
            arrival order
          </Txt>
        </g>
      )}
      {/* time running the wrong way between the first two arrivals */}
      {g(scene.backArrow) > 0.01 && g(scene.hiOut) < 0.99 && (
        <g opacity={1 - g(scene.hiOut)}>
          <DrawPath d={`M${rowX(byTime('9:07'))},${rowY - 52} Q${(rowX(byTime('9:07')) + rowX(byTime('9:02'))) / 2},${rowY - 110} ${rowX(byTime('9:02'))},${rowY - 52}`} p={g(scene.backArrow)} color={BAD} width={4} />
          {g(scene.backArrow) > 0.9 && (
            <path d={`M${rowX(byTime('9:02'))},${rowY - 50} l-4,-16 l14,6 z`} fill={BAD} />
          )}
          <Txt x={(rowX(byTime('9:07')) + rowX(byTime('9:02'))) / 2} y={rowY - 118} size={24} weight={700} color={BAD} opacity={g(scene.backArrow)}>
            later, then earlier
          </Txt>
        </g>
      )}
      {endBegin > 0.01 && (
        <Txt x={rowX(byTime('9:26'))} y={rowY - 66} size={26} weight={700} color={INK} opacity={endBegin}>
          the end
        </Txt>
      )}
      {beginning > 0.01 && (
        <Txt x={rowX(byTime('9:00'))} y={rowY + 108} size={26} weight={700} color={INK} opacity={beginning}>
          the beginning
        </Txt>
      )}

      {/* line 1: the server nobody has */}
      {g(scene.server) > 0.01 && (
        <g opacity={g(scene.server)}>
          <RelayTower p={P} x={640} y={300} s={1.5} name="a thread server?" nameSize={28} tint={RELAY_LIT} />
          <DrawPath d="M570,140 L710,320" p={g(scene.cross)} color={BAD} width={9} />
          <DrawPath d="M710,140 L570,320" p={clamp(g(scene.cross) * 1.4 - 0.4)} color={BAD} width={9} />
        </g>
      )}

      {/* the root slot, empty for a moment */}
      {g(scene.rootSlot) > 0.01 && (
        <g opacity={g(scene.rootSlot)}>
          <circle cx={treePos(0, tree).x} cy={treePos(0, tree).y} r={R} fill="none" stroke={ROOT_LIT} strokeWidth={3} strokeDasharray="8 7" strokeDashoffset={-life * 10} />
          <Txt x={treePos(0, tree).x + R + 14} y={treePos(0, tree).y + 9} size={24} weight={600} anchor="start" color={ROOT_LIT}>
            root?
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ branch lines */}
      {NOTES.map((n, i) => {
        if (n.parent === null) return null;
        const e = g(scene.eCh[i]);
        if (e <= 0.001) return null;
        const a = pos[n.parent];
        const b = pos[i];
        const ra = R * a.s;
        const rb = R * b.s;
        const ay = a.y + bob(n.parent) + ra;
        const by = b.y + bob(i) - rb;
        const isOrphanThread = n.t === '9:26' && orphanFix < 1;
        const color = isOrphanThread ? BAD : n.parent === 0 ? ROOT_LIT : REPLY_LIT;
        const d = `M${a.x.toFixed(1)},${ay.toFixed(1)} C${a.x.toFixed(1)},${(ay + (by - ay) * 0.5).toFixed(1)} ${b.x.toFixed(1)},${(ay + (by - ay) * 0.5).toFixed(1)} ${b.x.toFixed(1)},${by.toFixed(1)}`;
        const flow = (life * 0.5 + i * 0.13) % 1;
        const fx = (1 - flow) ** 3 * a.x + 3 * (1 - flow) ** 2 * flow * a.x + 3 * (1 - flow) * flow * flow * b.x + flow ** 3 * b.x;
        const fy = (1 - flow) ** 3 * ay + 3 * (1 - flow) ** 2 * flow * (ay + (by - ay) * 0.5) + 3 * (1 - flow) * flow * flow * (ay + (by - ay) * 0.5) + flow ** 3 * by;
        return (
          <g key={`e${i}`} opacity={edgeOp}>
            <DrawPath d={d} p={e * redraw} color={color} width={5 * Math.max(0.7, b.s)} />
            {e * redraw >= 1 && <circle cx={fx} cy={fy} r={4} fill={color} opacity={0.9 * Math.sin(flow * Math.PI)} />}
          </g>
        );
      })}

      {/* the second client's tree */}
      {copy > 0.01 && (
        <g opacity={clamp(copy * 1.5)}>
          {NOTES.map((n, i) => {
            if (n.parent === null) return null;
            const a = treePos(n.parent, COPY);
            const b = treePos(i, COPY);
            const ay = a.y + R * COPY.s;
            const by = b.y - R * COPY.s;
            const d = `M${a.x},${ay} C${a.x},${(ay + by) / 2} ${b.x},${(ay + by) / 2} ${b.x},${by}`;
            return <DrawPath key={i} d={d} p={clamp(copy * 1.6 - 0.4)} color={n.parent === 0 ? ROOT_LIT : REPLY_LIT} width={3.5} />;
          })}
          {NOTES.map((_, i) => {
            const p = treePos(i, COPY);
            return <NoteDot key={i} x={p.x} y={p.y} r={R * COPY.s} tint={RELAY_TINT[relayOf(i)]} opacity={clamp(copy * 2 - i * 0.08)} />;
          })}
          <line x1={670} y1={380} x2={750} y2={380} stroke={INK} strokeWidth={2.5} strokeDasharray="6 6" opacity={copy} />
          <Txt x={710} y={440} size={28} weight={700} color={INK} opacity={copy}>
            same shape
          </Txt>
        </g>
      )}

      {/* ------------------------------------------------ the notes */}
      {NOTES.map((n, i) => {
        const p = pos[i];
        if (p.v <= 0.02) return null;
        const appear = clamp(p.v / 0.5);
        const tint = tintOf(i);
        let glow = 0;
        const ai = arrIdx(i);
        if (ai <= 1) glow += firstTwo;
        if (n.t === '9:26') glow += endBegin + (tint === BAD ? 0.7 + 0.3 * Math.sin(life * 5) : 0);
        if (n.t === '9:00') glow += beginning;
        if (p.spot === 'tree') glow += smart * 0.3;
        const ts = 28 * Math.max(p.s, 0.76);
        return (
          <NoteDot
            key={i}
            x={p.x}
            y={p.y + bob(i)}
            r={R * p.s}
            label={p.s > 0.6 ? n.t : undefined}
            tint={tint}
            glow={clamp(glow)}
            opacity={appear}
            textSize={ts * (p.s < 0.75 ? 1 : 1)}
            squash={p.spot === 'flat' ? 1 - press * 0.35 : 1}
            labelOp={p.spot === 'row' && p.v >= 1 ? 1 - rowMute : 1}
          />
        );
      })}

      {/* line 1: tags of the three lifted notes */}
      {g(scene.rootTags) > 0.01 && tagsOut < 0.99 && (
        <g opacity={1 - tagsOut}>
          {[
            { i: byTime('9:00'), label: 'no e tag' },
            { i: byTime('9:02'), label: 'root only' },
            { i: byTime('9:11'), label: 'root + reply' },
          ].map(({ i, label }) => {
            const L = LIFT[i];
            const op = g(scene.rootTags);
            const x0 = L.x - 139;
            const isRoot = NOTES[i].t === '9:00';
            const isDeep = NOTES[i].t === '9:11';
            return (
              <g key={i}>
                {isRoot ? (
                  <g opacity={op}>
                    <rect x={L.x - 90} y={L.y + 62} width={180} height={50} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="9 7" />
                    <Txt x={L.x} y={L.y + 96} size={26} mono weight={500} color={DIM} halo={false}>
                      [ ]
                    </Txt>
                  </g>
                ) : (
                  <EPill p={P} x={x0} y={L.y + 62} id="9:00" idW={96} marker="root" show={[1, 1, 0, 1]} opacity={op} />
                )}
                {isDeep && <EPill p={P} x={x0} y={L.y + 122} id="9:04" idW={96} marker="reply" show={[1, 1, 0, 1]} opacity={g(scene.replyTag)} glow={bump(g(scene.replyTag), 0, 1)} />}
                <Txt x={L.x} y={L.y + 216} size={28} weight={700} color={INK} opacity={isDeep ? g(scene.replyTag) : op}>
                  {label}
                </Txt>
              </g>
            );
          })}
          <Txt x={LIFT[byTime('9:11')].x} y={LIFT[byTime('9:11')].y + 254} size={26} weight={700} color={REPLY_LIT} opacity={g(scene.topLvl)}>
            below the top level
          </Txt>
        </g>
      )}

      {/* line 2/3 labels beside the waiting notes */}
      {g(scene.looking) > 0.01 && (
        <Txt x={WAIT1.x + 56} y={WAIT1.y + 9} size={26} weight={700} anchor="start" color={DIM} opacity={g(scene.looking)}>
          waits: looking for 9:04
        </Txt>
      )}
      {g(scene.unseen) > 0.01 && (
        <Txt x={WAIT2.x + 56} y={WAIT2.y + 9} size={26} weight={700} anchor="start" color={BAD} opacity={g(scene.unseen)}>
          parent unseen
        </Txt>
      )}
      {g(scene.nobody) > 0.01 && (
        <Txt x={WAIT2.x - 50} y={WAIT2.y + 120} size={30} weight={700} anchor="start" color={INK} opacity={g(scene.nobody)}>
          nobody asked
        </Txt>
      )}

      {/* line 4: the tally */}
      {tally > 0.01 && tallyOut < 0.99 && (
        <g opacity={1 - tallyOut}>
          {[
            { n: 10, w: 'notes' },
            { n: 3, w: 'relays' },
            { n: 0, w: 'questions' },
            { n: 1, w: 'thread' },
          ].map((it, k) => {
            const u = clamp(tally - k);
            if (u <= 0.01) return null;
            const x = 210 + k * 280;
            const shown = Math.round(it.n * clamp(u * 1.3));
            return (
              <g key={k} opacity={clamp(u * 2)}>
                <Txt x={x - 50} y={124} size={84} weight={800} color={INK} anchor="start">
                  {String(shown)}
                  <tspan fontSize={32} fontWeight={600} fill={DIM} dx={12}>
                    {it.w}
                  </tspan>
                </Txt>
                {k === 1 &&
                  [0, 1, 2].map((r) => <circle key={r} cx={x + 50 + r * 30} cy={146} r={9} fill={RELAY_TINT[r]} opacity={u} />)}
              </g>
            );
          })}
        </g>
      )}

      {/* line 5: the flat feed */}
      {g(scene.flatLbl) > 0.01 && g(scene.flatOut) < 0.99 && (
        <g opacity={1 - g(scene.flatOut)}>
          <line x1={110} y1={FLAT_Y + 66} x2={1150} y2={FLAT_Y + 66} stroke={DIM} strokeWidth={3} opacity={g(scene.flatLbl)} />
          <path d={`M1160,${FLAT_Y + 66} l-14,-8 v16 z`} fill={DIM} opacity={g(scene.flatLbl)} />
          <Txt x={640} y={FLAT_Y + 108} size={28} weight={700} color={DIM} opacity={g(scene.flatLbl)}>
            timestamps only
          </Txt>
          <Txt x={110} y={FLAT_Y - 70} size={30} weight={700} anchor="start" color={INK} opacity={g(scene.feed)}>
            a feed
          </Txt>
          {g(scene.who) > 0.01 && (
            <g opacity={g(scene.who)}>
              {['9:15', '9:18', '9:20'].map((tt, k) => {
                const a = { x: flatX(9), y: FLAT_Y - R };
                const b = { x: flatX(byTime(tt)), y: FLAT_Y - R };
                return (
                  <g key={tt}>
                    <path d={`M${a.x},${a.y} Q${(a.x + b.x) / 2},${a.y - 60 - k * 34} ${b.x},${b.y}`} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="6 7" />
                  </g>
                );
              })}
              <Txt x={1170} y={FLAT_Y - 150} size={30} weight={700} anchor="end" color={BAD}>
                who answered whom?
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 6: the moral */}
      {g(scene.structure) > 0.01 && (
        <g>
          <Txt x={640} y={96} size={42} weight={800} color={INK} opacity={g(scene.structure)}>
            structure lives in the events
          </Txt>
          <Txt x={640} y={140} size={28} weight={700} color={REPLY_LIT} opacity={smart}>
            clients build the tree
          </Txt>
        </g>
      )}
      {g(scene.ends) > 0.01 && (
        <g opacity={g(scene.ends)}>
          <RelayTower p={P} x={150} y={360} s={1} lit={0.3 + 0.2 * Math.sin(life * 3)} tint={RELAY_LIT} />
          <RelayTower p={P} x={1150} y={290} s={1} lit={0.3 + 0.2 * Math.sin(life * 3 + 2)} tint={RELAY_LIT} />
          <Txt x={150} y={400} size={26} weight={700} color={RELAY_LIT}>
            relays
          </Txt>
          <Txt x={150} y={432} size={24} weight={600} color={RELAY_LIT}>
            store and serve
          </Txt>
        </g>
      )}
      {g(scene.waiter) > 0.01 && (() => {
        const w = g(scene.waiter);
        const x = 1150;
        const y = 470 + (1 - w) * 30;
        return (
          <g opacity={w}>
            <circle cx={x} cy={380} r={28} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="6 6" strokeDashoffset={-life * 8} />
            <Txt x={x} y={390} size={26} weight={700} color={DIM} halo={false}>
              ?
            </Txt>
            <line x1={x} y1={y - 30} x2={x} y2={410} stroke={DIM} strokeWidth={3} strokeDasharray="6 7" />
            <NoteDot x={x} y={y} r={30} tint="#9aa5b4" />
            <Txt x={x - 46} y={y + 9} size={26} weight={700} anchor="end" color={DIM}>
              a reply waits for its parent
            </Txt>
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
