// Replay QA, chapter 5: a claimed fix earns a rerun; the new tape shows a 200 where the 500 lived; then both tapes shrink into one tile of a mostly dark map.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  Backdrop,
  CARD,
  CardBody,
  Chip,
  DIM,
  GREEN,
  INK,
  Playhead,
  RED,
  SOFT,
  Stamp,
  StatusChip,
  TAPE,
  Tape,
  Thread,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  tapeTicks,
  tapeX,
  ui,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'replay-qa-5';

// ── two tapes, aligned in time ────────────────────────────────────────────
const OLD = { x: 150, y: 220, w: 1000, h: 70 };
const NEW = { x: 150, y: 360, w: 1000, h: 70 };
const uX = (u: number) => tapeX(OLD.x, OLD.w, OLD.h, u);
const OLD_TICKS = tapeTicks(2024, 3, 120).filter((t) => t.row !== 1);
const NEW_TICKS = tapeTicks(2026, 3, 120).filter((t) => t.row !== 1);
const PAY_U = 0.92;
const STONES = [
  { label: 'browse', u: 0.06 },
  { label: 'add to cart', u: 0.3 },
  { label: 'check out', u: 0.56 },
  { label: 'pay', u: PAY_U },
];
const CARD5 = { x: 60, y: 40, w: 540, h: 140 };

// ── the map: 16 × 8 = 128 tiles, an example ───────────────────────────────
const MAP = { x: 160, y: 120, tw: 56, th: 36, sx: 60, sy: 40 };
const tileX = (c: number) => MAP.x + c * MAP.sx;
const tileY = (r: number) => MAP.y + r * MAP.sy;
const MAIN = { c: 5, r: 3 };
const BUG = { c: 12, r: 4 };
const BLOCK = { c: 13, r: 6 };
const LIT0: [number, number][] = [
  [1, 2], [2, 2], [2, 3], [3, 3], [4, 3], [5, 3], [5, 4], [6, 4], [3, 4], [4, 2], [6, 3], [7, 3], [12, 4], [11, 4], [2, 4],
];
const SCOUT: [number, number][] = [[7, 4], [8, 4], [8, 5], [9, 5], [10, 5]];
const litKey = (c: number, r: number) => c * 10 + r;
const LIT_SET = new Set(LIT0.map(([c, r]) => litKey(c, r)));
const SCOUT_IDX = new Map(SCOUT.map(([c, r], i) => [litKey(c, r), i]));
const MAIN_C = { x: tileX(MAIN.c) + MAP.tw / 2, y: tileY(MAIN.r) + MAP.th / 2 };
const CONTENT_C = { x: 640, y: 255 };
const K_END = MAP.tw / 1200;

// ── the closing tape ──────────────────────────────────────────────────────
const BIG = { x: 140, y: 400, w: 1000, h: 76 };
const PANEL_L = { x: 100, y: 196, w: 500, h: 132 };
const PANEL_R = { x: 680, y: 196, w: 500, h: 132 };

// where the new recording head is
const REC_KEYS: [number, number][] = [
  [voice.on(3, 'begins'), 0],
  [voice.on(4, 'browse'), 0.06],
  [voice.on(4, 'add'), 0.3],
  [voice.on(4, 'check'), 0.56],
  [voice.on(4, 'pay'), 0.9],
  [voice.end(4), 0.9],
  [voice.on(5, 'two hundred') + 0.6, 1],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const turn = ch('turn');
  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0: a callback says fixed
  const base = ch('base');
  tl.tween(base, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const bubble = ch('bubble');
  tl.tween(bubble, 1, { at: voice.on(0, 'callback') - 0.1, dur: 0.6, ease: ease.pop });
  const says = ch('says');
  tl.tween(says, 1, { at: voice.on(0, 'says'), dur: 0.4, ease: ease.enter });
  const pricey = ch('pricey');
  tl.tween(pricey, 1, { at: voice.on(0, 'expensive'), dur: 0.6, ease: ease.pop });
  const recorded = ch('recorded');
  tl.tween(recorded, 1, { at: voice.on(0, 'recorded'), dur: 0.45, ease: ease.enter });
  const notYet = ch('notYet');
  tl.tween(notYet, 1, { at: voice.on(0, 'believed'), dur: 0.5, ease: ease.enter });
  const out0 = ch('out0');
  tl.tween(out0, 1, { at: voice.at(1) + 0.8, dur: 0.5, ease: ease.move });

  // line 1: a status is a label
  const flip = ch('flip');
  tl.tween(flip, 1, { at: voice.on(1, 'flips'), dur: 0.6, ease: ease.move });
  const justLabel = ch('justLabel');
  tl.tween(justLabel, 1, { at: voice.on(1, 'status#2'), dur: 0.5, ease: ease.enter });
  tl.tween(justLabel, 0, { at: voice.at(2) + 1.0, dur: 0.5, ease: ease.move });
  const strip = ch('strip');
  tl.tween(strip, 1, { at: voice.on(1, 'Evidence'), dur: 0.7, ease: ease.move });
  const noneYet = ch('noneYet');
  tl.tween(noneYet, 1, { at: voice.on(1, 'no recording'), dur: 0.5, ease: ease.enter });
  tl.tween(noneYet, 0, { at: voice.on(2, 'queued') - 0.3, dur: 0.3, ease: ease.move });

  // line 2: checks, queued
  const check1 = ch('check1');
  tl.tween(check1, 1, { at: voice.on(2, 'project'), dur: 0.5, ease: ease.enter });
  const tick1 = ch('tick1');
  tl.tween(tick1, 1, { at: voice.on(2, 'active'), dur: 0.4, ease: ease.pop });
  const queued = ch('queued');
  tl.tween(queued, 1, { at: voice.on(2, 'queued') - 0.1, dur: 0.9, ease: ease.draw });
  const aTest = ch('aTest');
  tl.tween(aTest, 1, { at: voice.on(2, 'earned'), dur: 0.5, ease: ease.enter });
  const out2 = ch('out2');
  tl.tween(out2, 1, { at: voice.at(3) + 0.4, dur: 0.5, ease: ease.move });

  // line 3: a fresh run, a new recording
  const box = ch('box');
  tl.tween(box, 1, { at: voice.on(3, 'container'), dur: 0.8, ease: ease.pop });
  const fresh = ch('fresh');
  tl.tween(fresh, 1, { at: voice.on(3, 'fresh run') - 0.1, dur: 0.6, ease: ease.move });
  const head = ch('head');
  for (let i = 1; i < REC_KEYS.length; i++) {
    tl.tween(head, REC_KEYS[i][1], { at: REC_KEYS[i - 1][0], dur: REC_KEYS[i][0] - REC_KEYS[i - 1][0], ease: ease.linear });
  }
  const runLabel = ch('runLabel');
  tl.tween(runLabel, 1, { at: voice.on(3, 'brand-new'), dur: 0.5, ease: ease.enter });
  const yesterday = ch('yesterday');
  tl.tween(yesterday, 1, { at: voice.on(3, 'yesterday'), dur: 0.8, ease: ease.move });
  const cross = ch('cross');
  tl.tween(cross, 1, { at: voice.on(3, 'cannot'), dur: 0.6, ease: ease.draw });
  tl.tween(cross, 0, { at: voice.at(4) + 1.4, dur: 0.6, ease: ease.move });

  // line 4: stones
  const stones = ch('stones');
  tl.tween(stones, 1, { at: voice.on(4, 'browse'), dur: 0.35, ease: ease.enter });
  tl.tween(stones, 2, { at: voice.on(4, 'add'), dur: 0.35, ease: ease.enter });
  tl.tween(stones, 3, { at: voice.on(4, 'check'), dur: 0.35, ease: ease.enter });
  tl.tween(stones, 4, { at: voice.on(4, 'pay'), dur: 0.35, ease: ease.enter });
  const stonesOut = ch('stonesOut');
  tl.tween(stonesOut, 1, { at: voice.at(5) + 0.6, dur: 0.5, ease: ease.move });

  // line 5: 200 where the 500 lived
  const align = ch('align');
  tl.tween(align, 1, { at: voice.on(5, 'moment'), dur: 0.8, ease: ease.draw });
  const two = ch('two');
  tl.tween(two, 1, { at: voice.on(5, 'two hundred') - 0.1, dur: 0.6, ease: ease.move });
  const lived = ch('lived');
  tl.tween(lived, 1, { at: voice.on(5, 'five hundred'), dur: 1.0, ease: ease.linear });
  const okNote = ch('okNote');
  tl.tween(okNote, 1, { at: voice.on(5, 'two hundred') + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(okNote, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.move });
  const passed = ch('passed');
  tl.tween(passed, 1, { at: voice.on(5, 'runs on') + 0.3, dur: 0.5, ease: ease.pop });
  tl.tween(passed, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.move });
  const notCb = ch('notCb');
  tl.tween(notCb, 1, { at: voice.on(5, 'not the'), dur: 0.4, ease: ease.enter });
  const cbCross = ch('cbCross');
  tl.tween(cbCross, 1, { at: voice.on(5, 'callback'), dur: 0.4, ease: ease.draw });
  tl.tween(notCb, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.move });
  const seal = ch('seal');
  tl.tween(seal, 1, { at: voice.on(5, 'green'), dur: 0.5, ease: ease.pop });
  tl.tween(seal, 0, { at: voice.at(6) + 0.6, dur: 0.5, ease: ease.move });

  // line 6: if it had come back
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(6, 'shown'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.on(6, 'didn'), dur: 0.5, ease: ease.move });
  const ifBack = ch('ifBack');
  tl.tween(ifBack, 1, { at: voice.on(6, 'reopen'), dur: 0.5, ease: ease.enter });
  tl.tween(ifBack, 0, { at: voice.on(6, 'It didn'), dur: 0.3, ease: ease.move });
  const didnt = ch('didnt');
  tl.tween(didnt, 1, { at: voice.on(6, 'It didn'), dur: 0.4, ease: ease.enter });
  tl.tween(didnt, 0, { at: voice.on(6, 'recording#2') - 0.1, dur: 0.3, ease: ease.move });
  const behind = ch('behind');
  tl.tween(behind, 1, { at: voice.on(6, 'recording#2'), dur: 0.9, ease: ease.draw });

  // line 7: pull back to the map
  const lbl6 = ch('lbl6');
  tl.tween(lbl6, 1, { at: voice.at(7), dur: 0.35, ease: ease.move });
  const pull = ch('pull');
  tl.tween(pull, 1, { at: voice.at(7) + 0.2, dur: 1.8, ease: ease.move });
  const exampleMap = ch('exampleMap');
  tl.tween(exampleMap, 1, { at: voice.at(7) + 1.4, dur: 0.5, ease: ease.enter });
  const dark = ch('dark');
  tl.tween(dark, 1, { at: voice.on(7, 'Nothing'), dur: 0.5, ease: ease.enter });
  const found = ch('found');
  tl.tween(found, 1, { at: voice.on(7, 'journeys'), dur: 1.2, ease: ease.linear });
  const blocked = ch('blocked');
  tl.tween(blocked, 1, { at: voice.on(7, 'blocked') - 0.1, dur: 0.5, ease: ease.pop });
  const out7 = ch('out7');
  tl.tween(out7, 1, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.move });

  // line 8: explore, replay, grow
  const scout = ch('scout');
  tl.tween(scout, 1, { at: voice.on(8, 'exploration'), dur: voice.after(8, 'journeys') - voice.on(8, 'exploration'), ease: ease.linear });
  const lbl = ch('lbl');
  tl.set(lbl, 1, voice.on(8, 'Each'));
  tl.set(lbl, 2, voice.on(8, 'Test runs') - 0.05);
  tl.set(lbl, 3, voice.on(8, 'Coverage') - 0.05);
  const lblIn = ch('lblIn');
  tl.tween(lblIn, 1, { at: voice.on(8, 'Each'), dur: 0.4, ease: ease.enter });
  const replay = ch('replay');
  tl.tween(replay, 1, { at: voice.on(8, 'Test runs'), dur: 1.6, ease: ease.linear });
  const grows = ch('grows');
  tl.tween(grows, 1, { at: voice.on(8, 'Coverage'), dur: 1.0, ease: ease.linear });

  // line 9: a hot cell
  const hot = ch('hot');
  tl.tween(hot, 1, { at: voice.on(9, 'hot cell'), dur: 1.2, ease: ease.move });
  const hotLabel = ch('hotLabel');
  tl.tween(hotLabel, 1, { at: voice.on(9, 'exercised'), dur: 0.5, ease: ease.enter });
  const working = ch('working');
  tl.tween(working, 1, { at: voice.on(9, 'show it working'), dur: 0.5, ease: ease.enter });
  const aBug = ch('aBug');
  tl.tween(aBug, 1, { at: voice.on(9, 'or a bug'), dur: 0.5, ease: ease.enter });
  const readIt = ch('readIt');
  tl.tween(readIt, 1, { at: voice.on(9, 'read'), dur: 0.5, ease: ease.enter });

  // line 10: the loop, on tape
  const merge = ch('merge');
  tl.tween(merge, 1, { at: voice.at(10) + 0.2, dur: 1.4, ease: ease.move });
  const broken = ch('broken');
  tl.tween(broken, 1, { at: voice.on(10, 'Broken'), dur: 0.5, ease: ease.enter });
  const checked = ch('checked');
  tl.tween(checked, 1, { at: voice.on(10, 'checked'), dur: 0.5, ease: ease.pop });
  const claims = [ch('c0'), ch('c1'), ch('c2')];
  tl.tween(claims[0], 1, { at: voice.on(10, 'Works'), dur: 0.4, ease: ease.pop });
  tl.tween(claims[1], 1, { at: voice.on(10, 'fixed'), dur: 0.4, ease: ease.pop });
  tl.tween(claims[2], 1, { at: voice.on(10, 'green'), dur: 0.4, ease: ease.pop });
  const ties = ch('ties');
  tl.tween(ties, 1, { at: voice.on(10, 'ends'), dur: 1.2, ease: ease.draw });
  const onTape = ch('onTape');
  tl.tween(onTape, 1, { at: voice.on(10, 'on tape') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, turn, base, bubble, says, pricey, recorded, notYet, out0, flip, justLabel, strip, noneYet, check1, tick1,
    queued, aTest, out2, box, fresh, head, runLabel, yesterday, cross, stones, stonesOut, align, two, lived, notCb, cbCross,
    seal, okNote, passed, ghost, ifBack, didnt, behind, lbl6, pull, exampleMap, dark, found, blocked, out7, scout, lbl, lblIn, replay,
    grows, hot, hotLabel, working, aBug, readIt, merge, broken, checked, claims, ties, onTape,
  };
}
const scene = buildScene();

function Tick({ x, y, on }: { x: number; y: number; on: number }) {
  if (on <= 0) return null;
  return <path d={`M${x - 10},${y} l7,8 l14,-16`} stroke={GREEN} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={on} />;
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const turn = g(scene.turn) * voice.duration;
  const out0 = 1 - g(scene.out0);
  const out2 = 1 - g(scene.out2);
  const flip = g(scene.flip);
  const fresh = smooth(g(scene.fresh));
  const head = g(scene.head);
  const yest = g(scene.yesterday);
  const lbl6 = 1 - g(scene.lbl6);
  const pull = g(scene.pull);
  const z = smooth(pull);
  const hot = smooth(g(scene.hot));
  const merge = smooth(g(scene.merge));

  // the pull back: everything of lines 0-6 shrinks into one tile
  const k = Math.exp(lerp(0, Math.log(K_END), z));
  const zeta = (1 - k) / (1 - K_END);
  const tx = lerp(CONTENT_C.x, MAIN_C.x, zeta);
  const ty = lerp(CONTENT_C.y, MAIN_C.y, zeta);
  const groupT = `translate(${tx},${ty}) scale(${k}) translate(${-CONTENT_C.x},${-CONTENT_C.y})`;
  const groupOp = 1 - clamp01(hot * 3);
  const words = 1 - clamp01(z * 5); // text inside the group goes before it gets small

  // statuses
  const fixedGreen = g(scene.behind);
  const statusText = flip > 0.5 ? 'fixed' : 'open';
  const statusColor = flip > 0.5 ? mix(SOFT, GREEN, fixedGreen) : INK;
  const statusScale = 1 - 0.35 * bump(flip);

  // the map
  const litNow = (c: number, r: number) => {
    if (LIT_SET.has(litKey(c, r))) return 1;
    const i = SCOUT_IDX.get(litKey(c, r));
    if (i !== undefined) return clamp01(g(scene.scout) * (SCOUT.length + 0.5) - i);
    return 0;
  };
  const scoutF = g(scene.scout) * (SCOUT.length - 1);
  const si = Math.min(SCOUT.length - 2, Math.floor(scoutF));
  const sv = scoutF - si;
  const scoutX = lerp(tileX(SCOUT[si][0]), tileX(SCOUT[si + 1][0]), smooth(sv)) + MAP.tw / 2;
  const scoutY = lerp(tileY(SCOUT[si][1]), tileY(SCOUT[si + 1][1]), smooth(sv)) + MAP.th / 2;
  const tiles = [];
  const mapOp = clamp01(z * 1.5) * (1 - hot);
  let litCount = 0;
  if (mapOp > 0.002) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 16; c++) {
        const d = Math.hypot(c - MAIN.c, (r - MAIN.r) * 1.5) / 14;
        const appear = clamp01((z - 0.3 - d * 0.5) * 4);
        if (appear <= 0) continue;
        const lit = litNow(c, r);
        if (lit >= 1) litCount++;
        const wave = g(scene.replay) > 0 && g(scene.replay) < 1 && lit >= 1 ? bump(clamp01(g(scene.replay) * 1.6 - c / 16 * 0.6) ) : 0;
        const found = lit >= 1 && g(scene.found) > 0 && g(scene.found) < 1 ? bump(g(scene.found)) : 0;
        const x = tileX(c);
        const y = tileY(r);
        const isMain = c === MAIN.c && r === MAIN.r;
        tiles.push(
          <g key={`${c}-${r}`} opacity={appear * mapOp}>
            <rect x={x} y={y} width={MAP.tw} height={MAP.th} rx={6} fill={lit > 0 ? mix('#141a2a', '#4c3a8c', lit) : '#121726'} stroke={lit > 0 ? mix('#232b40', TAPE, lit * (0.6 + 0.4 * Math.max(wave, found))) : '#232b40'} strokeWidth={lit > 0 ? 2 : 1.5} />
            {lit > 0 && !isMain && <rect x={x + 8} y={y + MAP.th / 2 - 4} width={(MAP.tw - 16) * lit} height={8} rx={4} fill={mix(TAPE, '#ffffff', Math.max(wave, found) * 0.6)} />}
          </g>,
        );
      }
    }
  }
  const coverFrac = (litCount || LIT0.length) / 128;

  // panels for line 9
  const mainRect = { x: tileX(MAIN.c), y: tileY(MAIN.r), w: MAP.tw, h: MAP.th };
  const bugRect = { x: tileX(BUG.c), y: tileY(BUG.r), w: MAP.tw, h: MAP.th };
  const lerpRect = (a: typeof mainRect, b: typeof mainRect, u: number) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
  const pl = lerpRect(mainRect, PANEL_L, hot);
  const pr = lerpRect(bugRect, PANEL_R, hot);
  // their tapes, which merge into the closing tape
  const tL = lerpRect({ x: PANEL_L.x + 30, y: PANEL_L.y + 36, w: 440, h: 60 }, BIG, merge);
  const tR = lerpRect({ x: PANEL_R.x + 30, y: PANEL_R.y + 36, w: 440, h: 60 }, BIG, merge);
  const glint = (turn * 0.15) % 1;

  const RULE_LBL = ['', 'exploration = roams the app, finds journeys', 'test run = replays the known ones', 'coverage grows over time'];
  const lblN = Math.round(g(scene.lbl));
  const out7 = 1 - g(scene.out7);

  return (
    <>
      <Backdrop id={ID} cx={640} cy={290} />

      {/* the map */}
      {tiles}
      {g(scene.scout) > 0 && g(scene.scout) < 1 && mapOp > 0 && (
        <g opacity={mapOp}>
          <circle cx={scoutX} cy={scoutY} r={22} fill={AMBER} opacity={0.25} />
          <circle cx={scoutX} cy={scoutY} r={9} fill={AMBER} />
        </g>
      )}
      {mapOp > 0 && (
        <g opacity={mapOp}>
          <rect x={MAP.x} y={MAP.y - 26} width={960} height={10} rx={5} fill="#1b2134" />
          <rect x={MAP.x} y={MAP.y - 26} width={960 * coverFrac} height={10} rx={5} fill={TAPE} opacity={clamp01(z * 2 - 1)} />
          <Txt x={MAP.x + 960 * coverFrac + 12} y={MAP.y - 14} size={22} color={TAPE} weight={700} opacity={clamp01(z * 2 - 1) * (0.8 + 0.2 * bump(g(scene.grows)))}>
            covered
          </Txt>
          <Txt x={MAP.x + 960} y={tileY(8) + 26} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.exampleMap)}>
            128 tiles: an example map
          </Txt>
          <Txt x={MAP.x} y={tileY(8) + 26} size={24} color={SOFT} weight={600} opacity={g(scene.dark) * out7}>
            dark = nobody explored it
          </Txt>
          <Txt x={tileX(15) + MAP.tw} y={tileY(1) + 28} size={26} anchor="end" color={INK} weight={700} opacity={g(scene.dark) * out7}>
            nothing tests it
          </Txt>
          {g(scene.blocked) > 0 && (
            <g opacity={Math.min(1, g(scene.blocked) * 2) * out7}>
              <rect x={tileX(BLOCK.c) + 18} y={tileY(BLOCK.r) + 14} width={20} height={16} rx={3} fill={AMBER} />
              <path d={`M${tileX(BLOCK.c) + 22},${tileY(BLOCK.r) + 14} v-5 a6,6 0 0 1 12,0 v5`} stroke={AMBER} strokeWidth={3} fill="none" />
              <Txt x={tileX(BLOCK.c) + MAP.tw + 10} y={tileY(BLOCK.r) + 27} size={24} color={AMBER} weight={700}>
                blocked
              </Txt>
            </g>
          )}
          {lblN > 0 && (
            <Txt x={MAP.x} y={72} size={30} weight={700} color={lblN === 1 ? AMBER : lblN === 2 ? TAPE : INK} opacity={g(scene.lblIn)}>
              {RULE_LBL[lblN]}
            </Txt>
          )}
        </g>
      )}

      {/* lines 0-6: the card and the two tapes (shrinks into one tile at line 7) */}
      {groupOp > 0.002 && (
        <g transform={groupT} opacity={groupOp}>
          {/* old tape */}
          <Tape id={`${ID}-old`} x={OLD.x} y={OLD.y} w={OLD.w} h={OLD.h} ticks={OLD_TICKS} fill={1} grey={yest * 0.85} opacity={g(scene.base)} />
          <StatusChip x={uX(PAY_U)} y={OLD.y + OLD.h / 2} code="500" size={30} opacity={g(scene.base) * words} glow={bump(g(scene.lived))} scale={1 + 0.15 * bump(g(scene.lived))} />
          {g(scene.cross) > 0 && (
            <path d={`M${OLD.x + 380},${OLD.y - 14} L${OLD.x + 620},${OLD.y + OLD.h + 14} M${OLD.x + 620},${OLD.y - 14} L${OLD.x + 380},${OLD.y + OLD.h + 14}`} stroke={RED} strokeWidth={8} strokeLinecap="round" strokeDasharray="700" strokeDashoffset={700 * (1 - Math.min(1, g(scene.cross) * 1.2))} opacity={Math.min(1, g(scene.cross) * 3) * lbl6} />
          )}
          {z === 0 && <rect x={uX(glint) - 22} y={OLD.y + 4} width={44} height={OLD.h - 8} rx={16} fill="#fff" opacity={0.1 * bump(glint) * (1 - yest)} />}
          <Txt x={OLD.x + 10} y={OLD.y - 14} size={24} color={DIM} weight={600} opacity={yest * lbl6}>
            yesterday's tape
          </Txt>

          {/* the empty strip, then the new tape */}
          {g(scene.strip) > 0 && (
            <Tape id={`${ID}-new`} x={NEW.x} y={NEW.y} w={NEW.w * lerp(smooth(g(scene.strip)), 1, fresh)} h={NEW.h} ticks={NEW_TICKS} fill={head} opacity={Math.min(1, g(scene.strip) * 2)} glow={0.4 * fixedGreen} />
          )}
          {head > 0 && head < 1 && <Playhead x={uX(head)} y1={NEW.y - 8} y2={NEW.y + NEW.h + 8} color={INK} />}
          <Txt x={NEW.x + NEW.w / 2} y={NEW.y + NEW.h / 2 + 9} size={26} anchor="middle" color={DIM} weight={600} opacity={g(scene.noneYet) * lbl6}>
            recording of the fix: none yet
          </Txt>
          <Txt x={NEW.x + 30} y={NEW.y + NEW.h / 2 + 9} size={26} color={INK} weight={700} opacity={g(scene.queued) * out2 * lbl6}>
            queued: checkout journey
          </Txt>
          <Txt x={NEW.x + NEW.w - 30} y={NEW.y + NEW.h / 2 + 9} size={26} anchor="end" color={AMBER} weight={700} opacity={g(scene.aTest) * out2 * lbl6}>
            a test, not belief
          </Txt>
          {g(scene.queued) > 0 && (
            <path d={`M${CARD5.x + 40},${CARD5.y + CARD5.h} C${CARD5.x + 40},${NEW.y - 40} ${NEW.x - 70},${NEW.y} ${NEW.x - 10},${NEW.y + NEW.h / 2}`} fill="none" stroke={AMBER} strokeWidth={4} strokeDasharray="500" strokeDashoffset={500 * (1 - g(scene.queued))} opacity={out2} />
          )}
          {/* the fresh container */}
          {g(scene.box) > 0 && (
            <g opacity={Math.min(1, g(scene.box) * 2) * lbl6} transform={`translate(${NEW.x - 62},${NEW.y + NEW.h / 2}) rotate(${(1 - g(scene.box)) * -180}) scale(${lerp(0.4, 1, g(scene.box))})`}>
              <rect x={-24} y={-24} width={48} height={48} rx={8} fill="#1e293b" stroke={SOFT} strokeWidth={3} />
              <circle cx={0} cy={0} r={9} fill={head > 0 ? RED : '#475569'} />
            </g>
          )}
          <Txt x={NEW.x + 10} y={NEW.y - 14} size={24} family={mono} color={TAPE} weight={700} opacity={g(scene.runLabel) * lbl6}>
            run-002 · new recording e91c7a40…
          </Txt>
          <Txt x={NEW.x + 545} y={NEW.y - 14} size={22} color={DIM} weight={500} opacity={g(scene.runLabel) * lbl6}>
            ids are examples
          </Txt>
          {/* the stones */}
          {STONES.map((st, i) => {
            const p = clamp01(g(scene.stones) - i);
            if (p <= 0) return null;
            const lit = head >= st.u - 0.005 ? 1 : 0.4;
            const op = p * (i === 3 ? 1 : 1 - g(scene.stonesOut)) * lbl6;
            return (
              <g key={st.label} opacity={op}>
                <circle cx={uX(st.u)} cy={NEW.y + NEW.h + 18} r={8} fill={lit >= 1 ? AMBER : DIM} />
                <Txt x={uX(st.u)} y={NEW.y + NEW.h + 50} size={24} anchor="middle" color={lit >= 1 ? AMBER : SOFT} weight={700}>
                  {st.label}
                </Txt>
              </g>
            );
          })}
          {/* line 5: same moment, 200 where the 500 lived */}
          {g(scene.align) > 0 && (
            <line x1={uX(PAY_U)} y1={OLD.y + OLD.h + 4} x2={uX(PAY_U)} y2={OLD.y + OLD.h + 4 + (NEW.y - OLD.y - OLD.h - 8) * g(scene.align)} stroke={AMBER} strokeWidth={3} strokeDasharray="7 6" opacity={lbl6} />
          )}
          {g(scene.two) > 0 && (
            <StatusChip x={uX(PAY_U)} y={lerp(NEW.y - 60, NEW.y + NEW.h / 2, smooth(g(scene.two)))} code="200" size={30} opacity={Math.min(1, g(scene.two) * 2) * words} glow={g(scene.seal)} />
          )}
          <Txt x={uX(PAY_U) - 40} y={NEW.y + NEW.h + 50} size={28} anchor="end" color={GREEN} weight={800} opacity={g(scene.seal) * lbl6}>
            green = this recording
          </Txt>
          <Txt x={uX(PAY_U) - 40} y={NEW.y + NEW.h + 100} size={24} anchor="end" color={SOFT} weight={600} opacity={g(scene.okNote) * lbl6}>
            200 = the request succeeded
          </Txt>
          <Tick x={uX(PAY_U) - 2} y={NEW.y + NEW.h + 93} on={g(scene.passed) * lbl6} />
          <Txt x={uX(PAY_U) + 26} y={NEW.y + NEW.h + 100} size={24} color={GREEN} weight={700} opacity={g(scene.passed) * lbl6}>
            journey passed
          </Txt>
          {/* line 6: a ghost of the bug coming back */}
          {g(scene.ghost) > 0 && (
            <g opacity={g(scene.ghost) * (0.45 + 0.4 * Math.max(0, Math.sin(turn * 14))) * words}>
              <StatusChip x={uX(PAY_U)} y={NEW.y - 36} code="500" size={26} />
              <line x1={uX(PAY_U)} y1={NEW.y - 18} x2={uX(PAY_U)} y2={NEW.y + 6} stroke={RED} strokeWidth={3} strokeDasharray="4 4" />
            </g>
          )}

          {/* the finding card */}
          <CardBody id={`${ID}-card`} x={CARD5.x} y={CARD5.y} w={CARD5.w} h={CARD5.h} opacity={g(scene.base)} rim={CARD} />
          <g opacity={g(scene.base) * words}>
            <Chip x={CARD5.x + 90} y={CARD5.y + 42} label="critical" color={RED} filled size={24} />
            <g transform={`translate(${CARD5.x + CARD5.w - 80},${CARD5.y + 42}) scale(${statusScale})`}>
              <rect x={-60} y={-21} width={120} height={42} rx={21} fill={flip > 0.5 ? mix('#0b0f1c', '#0b2a1a', fixedGreen) : '#0b0f1c'} stroke={statusColor} strokeWidth={3} />
              <text x={0} y={9} fontSize={24} fontWeight={800} fontFamily={ui} fill={statusColor} textAnchor="middle">
                {statusText}
              </text>
            </g>
            <Txt x={CARD5.x + 26} y={CARD5.y + 108} size={28} weight={700}>
              Checkout fails with a server error
            </Txt>
          </g>
          <Txt x={CARD5.x + CARD5.w + 30} y={CARD5.y + 52} size={26} color={SOFT} weight={600} opacity={g(scene.justLabel) * lbl6}>
            ← a status is a label
          </Txt>
          <Thread a={[CARD5.x + CARD5.w - 30, CARD5.y + CARD5.h + 2]} b={[uX(0.46), NEW.y + 2]} grow={g(scene.behind)} bend={-0.1} width={4} opacity={1} />

          {/* line 0: the callback */}
          {g(scene.bubble) > 0 && out0 > 0 && (
            <g opacity={out0}>
              <g transform={`translate(${830},${92}) scale(${lerp(0.5, 1, g(scene.bubble))})`} opacity={Math.min(1, g(scene.bubble) * 2)}>
                <rect x={-170} y={-40} width={340} height={80} rx={40} fill={INK} />
                <path d="M-150,10 L-210,30 L-130,30 Z" fill={INK} />
                <text x={0} y={11} fontSize={32} fontWeight={800} fontFamily={ui} fill="#0f172a" textAnchor="middle" opacity={g(scene.says)}>
                  “checkout is fixed”
                </text>
                {g(scene.says) < 1 &&
                  [0, 1, 2].map((d) => <circle key={d} cx={(d - 1) * 26} cy={0} r={8} fill="#334155" opacity={(1 - g(scene.says)) * (0.35 + 0.65 * Math.max(0, Math.sin(turn * 6 - d)))} />)}
              </g>
              <Txt x={830} y={40} size={22} anchor="middle" color={DIM} weight={600} opacity={g(scene.bubble)}>
                a callback
              </Txt>
              <Stamp x={830} y={170} label="expensive claim" color={AMBER} size={24} land={g(scene.pricey)} angle={-4} />
            </g>
          )}
          <Stamp x={1110} y={86} label="recorded" color={SOFT} size={24} land={g(scene.recorded)} opacity={out0} angle={-8} />
          <Txt x={1110} y={150} size={26} anchor="middle" color={DIM} weight={700} opacity={g(scene.notYet) * out0}>
            not believed yet
          </Txt>
          {/* line 2: the checks */}
          <g opacity={out2}>
            <Txt x={700} y={86} size={28} weight={700} opacity={g(scene.check1)}>
              project active?
            </Txt>
            <Tick x={680} y={78} on={g(scene.tick1)} />
          </g>
          {/* line 5: not the callback */}
          {g(scene.notCb) > 0 && (
            <g opacity={g(scene.notCb)}>
              <rect x={680} y={66} width={300} height={56} rx={28} fill={INK} opacity={0.9} />
              <text x={830} y={103} fontSize={26} fontWeight={800} fontFamily={ui} fill="#0f172a" textAnchor="middle">
                “checkout is fixed”
              </text>
              <line x1={690} y1={94} x2={690 + 280 * g(scene.cbCross)} y2={94} stroke={RED} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          {/* line 6 labels */}
          <Txt x={680} y={86} size={28} weight={700} color={RED} opacity={g(scene.ifBack) * lbl6}>
            if it came back:
          </Txt>
          <Txt x={680} y={126} size={28} weight={700} opacity={g(scene.ifBack) * lbl6}>
            reopen, or a new bug
          </Txt>
          <Txt x={680} y={106} size={34} weight={800} color={GREEN} opacity={g(scene.didnt) * lbl6}>
            it didn't
          </Txt>
          <Txt x={680} y={106} size={30} weight={800} color={GREEN} opacity={g(scene.behind) * lbl6}>
            fixed, with a recording
          </Txt>
        </g>
      )}

      {/* line 9: two hot cells open onto their tapes */}
      {hot > 0 && (
        <g>
          {merge < 1 && (
            <g opacity={1 - merge}>
              <rect x={pl.x} y={pl.y} width={pl.w} height={pl.h} rx={lerp(6, 18, hot)} fill="#151a2b" stroke={TAPE} strokeWidth={2.5} />
              <rect x={pr.x} y={pr.y} width={pr.w} height={pr.h} rx={lerp(6, 18, hot)} fill="#151a2b" stroke={TAPE} strokeWidth={2.5} />
            </g>
          )}
          {hot > 0.6 && (
            <g opacity={clamp01((hot - 0.6) / 0.4)}>
              <Tape id={`${ID}-tl`} x={tL.x} y={tL.y} w={tL.w} h={tL.h} ticks={NEW_TICKS} fill={1} glow={g(scene.onTape)} />
              {merge < 1 && (
                <g opacity={1 - merge}>
                  <Tape id={`${ID}-tr`} x={tR.x} y={tR.y} w={tR.w} h={tR.h} ticks={OLD_TICKS} fill={1} />
                  <StatusChip x={tapeX(tL.x, tL.w, tL.h, PAY_U)} y={tL.y + tL.h / 2} code="200" size={26} />
                  <StatusChip x={tapeX(tR.x, tR.w, tR.h, PAY_U)} y={tR.y + tR.h / 2} code="500" size={26} />
                </g>
              )}
              {merge >= 1 && <rect x={tapeX(BIG.x, BIG.w, BIG.h, glint) - 24} y={BIG.y + 4} width={48} height={BIG.h - 8} rx={16} fill="#fff" opacity={0.09 * bump(glint)} />}
            </g>
          )}
          <g opacity={1 - merge}>
            <Txt x={640} y={150} size={34} anchor="middle" weight={800} opacity={g(scene.hotLabel)}>
              hot = exercised and recorded
            </Txt>
            <Txt x={PANEL_L.x + PANEL_L.w / 2} y={PANEL_L.y + PANEL_L.h + 44} size={30} anchor="middle" color={GREEN} weight={700} opacity={g(scene.working)}>
              it may show working
            </Txt>
            <Txt x={PANEL_R.x + PANEL_R.w / 2} y={PANEL_R.y + PANEL_R.h + 44} size={30} anchor="middle" color={RED} weight={700} opacity={g(scene.aBug)}>
              or a bug
            </Txt>
            <Txt x={640} y={450} size={32} anchor="middle" weight={800} color={TAPE} opacity={g(scene.readIt)}>
              read the recording first
            </Txt>
          </g>
        </g>
      )}

      {/* line 10: the loop */}
      {g(scene.broken) > 0 && (
        <g opacity={g(scene.broken)}>
          <circle cx={150} cy={196} r={14} fill={RED} />
          <circle cx={150} cy={196} r={22} fill="none" stroke={GREEN} strokeWidth={3.5} opacity={g(scene.checked)} />
          <Txt x={186} y={207} size={34} weight={800}>
            broken:<tspan fill={GREEN} opacity={g(scene.checked)}> checked</tspan>
          </Txt>
        </g>
      )}
      {['works', 'fixed', 'green'].map((label, i) => {
        const p = g(scene.claims[i]);
        if (p <= 0) return null;
        const x = 790 + i * 160;
        return (
          <g key={label}>
            <Thread a={[x, 222]} b={[tapeX(BIG.x, BIG.w, BIG.h, 0.66 + i * 0.13), BIG.y + 2]} grow={clamp01(g(scene.ties) * 1.5 - i * 0.25)} bend={0.08} width={3.5} />
            <Chip x={x} y={196} label={label} size={32} color={mix(CARD, TAPE, g(scene.ties))} scale={lerp(0.6, 1, p)} opacity={Math.min(1, p * 2)} />
          </g>
        );
      })}
      <Txt x={560} y={350} size={48} anchor="middle" weight={800} color={TAPE} opacity={g(scene.onTape)}>
        on tape
      </Txt>
    </>
  );
}
export const vizScene = () => scene;
