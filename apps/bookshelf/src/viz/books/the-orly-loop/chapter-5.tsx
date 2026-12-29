// ORLY Loop, chapter 5: one big pull request card waits for a person; then the whole ring closes round it as a snake.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  BAD,
  Book,
  DIM,
  GOOD,
  Gate,
  Human,
  INK,
  IssueCard,
  Pill,
  RING_C,
  Sheet,
  Snake,
  StationRing,
  T,
  TEAL,
  TEAL_GLOW,
  TEAL_HI,
  UI,
  WARN,
  clamp01,
  lerp,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'the-orly-loop-5';

// ───────── geometry ─────────
const C = { x: 420, y: 66, w: 440, h: 440 }; // the pull request card
const CC = { x: C.x + C.w / 2, y: C.y + C.h / 2 };
const MERGE = { x: 236, y: 378, w: 184, h: 48 }; // card space
const SHELF = { x: 930, y: 210, w: 280, h: 130 };
const HUMAN = { x: 905, y: 466 };
const LOOP = { x: 290, top: 150, bottom: 371 };
const TILES = [
  { y: 320, name: 'same scenes' },
  { y: 250, name: 'same voice' },
  { y: 180, name: 'push' },
];
const loopLen = (C.x - LOOP.x) * 2 + (LOOP.bottom - LOOP.top);
const tileP = TILES.map((t) => (C.x - LOOP.x + (LOOP.bottom - t.y)) / loopLen);
function loopPoint(p: number) {
  const d = clamp01(p) * loopLen;
  const h = C.x - LOOP.x;
  if (d < h) return { x: C.x - d, y: LOOP.bottom };
  if (d < h + (LOOP.bottom - LOOP.top)) return { x: LOOP.x, y: LOOP.bottom - (d - h) };
  return { x: LOOP.x + (d - h - (LOOP.bottom - LOOP.top)), y: LOOP.top };
}

// the big ring at the end
const R = { x: 640, y: 290, r: 205 };
const STOPS = ['Issue', 'Scenes', 'Voice + cues', 'Browser check', 'Merge'];
const stopAng = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / 5;
const stopPos = (i: number) => ({ x: R.x + R.r * Math.cos(stopAng(i)), y: R.y + R.r * Math.sin(stopAng(i)) });
const LABEL_AT = [
  { x: 604, y: 94, a: 'end' as const },
  { x: 872, y: 236, a: 'start' as const },
  { x: 796, y: 470, a: 'start' as const },
  { x: 484, y: 470, a: 'end' as const },
  { x: 408, y: 236, a: 'end' as const },
];
const arcPath = (a0: number, a1: number, r = R.r) => {
  const p = (a: number) => `${R.x + r * Math.cos(a)},${R.y + r * Math.sin(a)}`;
  return `M${p(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`;
};

const TITLE = 'ORLY Loop — recreate #78';

// ───────── timeline ─────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the card rises; the run's work falls in, even the half-finished part
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: 0, dur: 0.9, ease: ease.enter });
  const prName = tl.channel('prName', 0);
  tl.tween(prName, 1, { at: voice.on(0, 'pull request'), dur: 0.5, ease: ease.enter });
  const files = tl.channel('files', 0);
  tl.tween(files, 1, { at: voice.on(0, 'commits'), dur: 1.6, ease: ease.linear });
  const partial = tl.channel('partial', 0);
  tl.tween(partial, 1, { at: voice.on(0, 'died'), dur: 0.7, ease: ease.move });
  const saved = tl.channel('saved', 0);
  tl.tween(saved, 1, { at: voice.on(0, 'partial work'), dur: 0.5, ease: ease.pop });
  tl.tween(saved, 0, { at: voice.on(1, 'purpose'), dur: 0.4, ease: ease.move });

  // line 1: left open; merging is the approval; nothing ships
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(1, 'open'), dur: 0.5, ease: ease.pop });
  const openTag = tl.channel('openTag', 0);
  tl.tween(openTag, 1, { at: voice.on(1, 'purpose'), dur: 0.5, ease: ease.enter });
  tl.tween(openTag, 0, { at: voice.at(2) + 0.6, dur: 0.4, ease: ease.move });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(1, 'stays'), dur: 0.5, ease: ease.pop });
  const human = tl.channel('human', 0);
  tl.tween(human, 1, { at: voice.on(1, 'human'), dur: 0.5, ease: ease.pop });
  const shelf = tl.channel('shelf', 0);
  tl.tween(shelf, 1, { at: voice.on(1, 'publishing'), dur: 0.7, ease: ease.enter });
  const approval = tl.channel('approval', 0);
  tl.tween(approval, 1, { at: voice.on(1, 'merging'), dur: 0.5, ease: ease.enter });
  tl.tween(approval, 0, { at: voice.at(2) + 0.6, dur: 0.4, ease: ease.move });
  const waiting = tl.channel('waiting', 0);
  tl.tween(waiting, 1, { at: voice.on(1, 'production'), dur: 0.5, ease: ease.enter });
  const waitOut = tl.channel('waitOut', 0);
  tl.tween(waitOut, 1, { at: voice.at(4), dur: 0.5, ease: ease.move });

  // line 2: the preview at its own address, the link on the PR, the same link every push
  const filesOut = tl.channel('filesOut', 0);
  tl.tween(filesOut, 1, { at: voice.on(2, 'preview') - 0.3, dur: 0.5, ease: ease.move });
  const preview = tl.channel('preview', 0);
  tl.tween(preview, 1, { at: voice.on(2, 'preview'), dur: 0.8, ease: ease.move });
  const address = tl.channel('address', 0);
  tl.tween(address, 1, { at: voice.on(2, 'address'), dur: 0.5, ease: ease.enter });
  const link = tl.channel('link', 0);
  tl.tween(link, 1, { at: voice.on(2, 'link') - 0.1, dur: 0.6, ease: ease.move });
  const push = tl.channel('push', 0);
  tl.tween(push, 1, { at: voice.on(2, 'push'), dur: 0.7, ease: ease.move });
  const refresh = tl.channel('refresh', 0);
  tl.tween(refresh, 1, { at: voice.on(2, 'updates'), dur: 0.8, ease: ease.linear });
  const sameLink = tl.channel('sameLink', 0);
  tl.tween(sameLink, 1, { at: voice.on(2, 'same link'), dur: 0.5, ease: ease.enter });
  tl.tween(sameLink, 0, { at: voice.on(3, 'real browser'), dur: 0.4, ease: ease.move });

  // line 3: watch the finished book before deciding
  const grow = tl.channel('grow', 0);
  tl.tween(grow, 1, { at: voice.on(3, 'finished'), dur: 0.9, ease: ease.move });
  const realB = tl.channel('realB', 0);
  tl.tween(realB, 1, { at: voice.on(3, 'real browser'), dur: 0.4, ease: ease.enter });
  const realA = tl.channel('realA', 0);
  tl.tween(realA, 1, { at: voice.on(3, 'real address'), dur: 0.4, ease: ease.enter });
  const l3Out = tl.channel('l3Out', 0);
  tl.tween(l3Out, 1, { at: voice.on(4, 'reply'), dur: 0.4, ease: ease.move });
  const noDecision = tl.channel('noDecision', 0);
  tl.tween(noDecision, 1, { at: voice.on(3, 'before'), dur: 0.5, ease: ease.enter });
  tl.tween(noDecision, 0, { at: voice.on(4, 'reply'), dur: 0.4, ease: ease.move });

  // line 4: reply, mention the bot, plain words
  tl.tween(grow, 0, { at: voice.on(4, 'reply') - 0.2, dur: 0.7, ease: ease.move });
  const reply = tl.channel('reply', 0);
  tl.tween(reply, 1, { at: voice.on(4, 'reply'), dur: 0.5, ease: ease.enter });
  const replyTag = tl.channel('replyTag', 0);
  tl.tween(replyTag, 1, { at: voice.on(4, 'reply'), dur: 0.5, ease: ease.enter });
  tl.tween(replyTag, 0, { at: voice.at(5) - 0.1, dur: 0.4, ease: ease.move });
  const mention = tl.channel('mention', 0);
  tl.tween(mention, 1, { at: voice.on(4, 'mention'), dur: 0.6, ease: ease.linear });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(4, 'describe'), dur: 1.4, ease: ease.linear });

  // line 5: around again with the same scenes and voice, pushed to the same PR
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: voice.on(5, 'sends'), dur: 0.9, ease: ease.draw });
  const pulse = tl.channel('pulse', -1);
  tl.set(pulse, 0, voice.on(5, 'sends'));
  tl.tween(pulse, tileP[0], { at: voice.on(5, 'sends'), dur: voice.on(5, 'scenes') - voice.on(5, 'sends'), ease: ease.linear });
  tl.tween(pulse, tileP[1], { at: voice.on(5, 'scenes'), dur: voice.on(5, 'voice') - voice.on(5, 'scenes'), ease: ease.linear });
  tl.tween(pulse, tileP[2], { at: voice.on(5, 'voice'), dur: voice.on(5, 'pushes') - voice.on(5, 'voice'), ease: ease.linear });
  tl.tween(pulse, 1, { at: voice.on(5, 'pushes'), dur: voice.on(5, 'very same') - voice.on(5, 'pushes'), ease: ease.linear });
  const samePr = tl.channel('samePr', 0);
  tl.tween(samePr, 1, { at: voice.on(5, 'very same'), dur: 0.5, ease: ease.enter });
  tl.tween(samePr, 0, { at: voice.on(6, 'fresh') - 0.5, dur: 0.4, ease: ease.move });

  // line 6: lap after lap, each ending at a fresh preview and a person
  tl.set(pulse, 0, voice.on(6, 'ends'));
  tl.tween(pulse, 1, { at: voice.on(6, 'ends'), dur: voice.on(6, 'preview') - voice.on(6, 'ends'), ease: ease.linear });
  tl.set(pulse, 0, voice.on(6, 'deciding'));
  tl.tween(pulse, 1, { at: voice.on(6, 'deciding'), dur: voice.after(6, 'takes') - voice.on(6, 'deciding'), ease: ease.linear });
  const freshTag = tl.channel('freshTag', 0);
  tl.tween(freshTag, 1, { at: voice.on(6, 'fresh'), dur: 0.5, ease: ease.enter });
  const decides = tl.channel('decides', 0);
  tl.tween(decides, 1, { at: voice.on(6, 'human'), dur: 0.5, ease: ease.enter });
  const lap = tl.channel('lap', 0);
  tl.tween(lap, 1, { at: voice.on(6, 'runs'), dur: 0.5, ease: ease.enter });

  // line 7: merge; the shelf goes live; the book takes its place
  const l6Out = tl.channel('l6Out', 0);
  tl.tween(l6Out, 1, { at: voice.on(7, 'merge') + 0.2, dur: 0.6, ease: ease.move });
  const unlock = tl.channel('unlock', 0);
  tl.tween(unlock, 1, { at: voice.on(7, 'merge'), dur: 0.5, ease: ease.move });
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: voice.on(7, 'merge') + 0.3, dur: 0.25, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(7, 'merge') + 0.6, dur: 0.4, ease: ease.move });
  const live = tl.channel('live', 0);
  tl.tween(live, 1, { at: voice.on(7, 'redeploys'), dur: 0.8, ease: ease.enter });
  const liveTag = tl.channel('liveTag', 0);
  tl.tween(liveTag, 1, { at: voice.on(7, 'live'), dur: 0.5, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(7, 'sitting'), dur: 1.1, ease: ease.move });
  const older = tl.channel('older', 0);
  tl.tween(older, 1, { at: voice.on(7, 'every book'), dur: 1.0, ease: ease.linear });

  // line 8: the whole ring
  const l7Out = tl.channel('l7Out', 0);
  tl.tween(l7Out, 1, { at: voice.on(8, 'look'), dur: 0.6, ease: ease.move });
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(8, 'whole ring') - 0.3, dur: 1.2, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(8, 'whole ring'), dur: 1.3, ease: ease.move });
  const lit = tl.channel('lit', 0); // big ring: stops lit
  const arcs = tl.channel('arcs', 0); // big ring: arcs lit
  tl.tween(lit, 1, { at: voice.on(8, 'issue'), dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 0.5, { at: voice.on(8, 'plan') - 0.1, dur: 0.6, ease: ease.move });
  const planTag = tl.channel('planTag', 0);
  tl.tween(planTag, 1, { at: voice.on(8, 'plan'), dur: 0.4, ease: ease.enter });

  // line 9: scenes = script, voice with cues
  tl.tween(arcs, 1, { at: voice.on(9, 'became') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lit, 2, { at: voice.on(9, 'scenes'), dur: 0.5, ease: ease.enter });
  const script = tl.channel('script', 0);
  tl.tween(script, 1, { at: voice.on(9, 'script'), dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 2, { at: voice.on(9, 'script became') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(lit, 3, { at: voice.on(9, 'voice'), dur: 0.5, ease: ease.enter });
  const cues = tl.channel('cues', 0);
  tl.tween(cues, 1, { at: voice.on(9, 'exact cue'), dur: 0.9, ease: ease.linear });

  // line 10: gates, a warning, a person merges
  const redGate = tl.channel('redGate', 0);
  tl.tween(redGate, 1, { at: voice.on(10, 'gates'), dur: 0.5, ease: ease.pop });
  const gateTag = tl.channel('gateTag', 0);
  tl.tween(gateTag, 1, { at: voice.on(10, 'stopped'), dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 3, { at: voice.on(10, 'failed') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(lit, 4, { at: voice.on(10, 'browser'), dur: 0.5, ease: ease.enter });
  const warn = tl.channel('warn', 0);
  tl.tween(warn, 1, { at: voice.on(10, 'warning'), dur: 0.5, ease: ease.pop });
  tl.tween(arcs, 4, { at: voice.on(10, 'waited'), dur: 0.8, ease: ease.move });
  const human10 = tl.channel('human10', 0);
  tl.tween(human10, 1, { at: voice.on(10, 'person'), dur: 0.5, ease: ease.pop });
  tl.tween(lit, 5, { at: voice.on(10, 'merge'), dur: 0.5, ease: ease.enter });
  const l10Out = tl.channel('l10Out', 0);
  tl.tween(l10Out, 1, { at: voice.on(11, 'watched'), dur: 0.6, ease: ease.move });

  // line 11: this book; the snake eats its tail
  const issue = tl.channel('issue', 0);
  tl.tween(issue, 1, { at: voice.on(11, 'this book'), dur: 0.9, ease: ease.move });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(11, 'issue titled'), dur: 0.8, ease: ease.linear });
  const opened = tl.channel('opened', 0);
  tl.tween(opened, 1, { at: voice.on(11, 'itself'), dur: 0.5, ease: ease.pop });
  const snake = tl.channel('snake', 0);
  tl.tween(snake, 1, { at: voice.on(11, 'the snake') - 0.6, dur: voice.after(11, 'tail') - voice.on(11, 'the snake') + 0.6, ease: ease.move });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(11, 'whole machine'), dur: 0.8, ease: ease.enter });

  return {
    tl, cam, life, card, prName, files, partial, saved, open, openTag, lock, human, shelf, approval, waiting, waitOut, filesOut,
    preview, address, link, push, refresh, sameLink, grow, realB, realA, l3Out, noDecision, reply, replyTag, mention, words,
    loop, pulse, samePr, freshTag, decides, lap, l6Out, unlock, press, live, liveTag, fly, older, l7Out, shrink, ring, lit,
    arcs, planTag, script, cues, redGate, gateTag, warn, human10, l10Out, issue, title, opened, snake, glow,
  };
}
const scene = buildScene();

// ───────── pieces ─────────
const OLDER = [
  { h: 92, c: '#2f6f8f' },
  { h: 104, c: '#7a5a9a' },
  { h: 86, c: '#a0603a' },
  { h: 110, c: '#3f7d5a' },
  { h: 96, c: '#8a4b5e' },
  { h: 100, c: '#4b6a9a' },
  { h: 90, c: '#7d7a3a' },
];

function Shelf({ u, live, older, life }: { u: number; live: number; older: number; life: number }) {
  if (u <= 0.001) return null;
  const base = SHELF.y + SHELF.h - 14;
  return (
    <g opacity={u}>
      <rect x={SHELF.x - 14} y={SHELF.y - 14} width={SHELF.w + 28} height={SHELF.h + 28} rx={20} fill={GOOD} opacity={0.07 * live} />
      {OLDER.map((b, i) => {
        const x = SHELF.x + 10 + i * 30;
        const glow = clamp01(older * 8 - i);
        return (
          <g key={i} opacity={0.45 + 0.55 * live}>
            <rect x={x} y={base - b.h} width={24} height={b.h} rx={3} fill={b.c} />
            <rect x={x + 4} y={base - b.h + 10} width={16} height={4} rx={2} fill="#ffffff" opacity={0.35 + 0.4 * glow * (0.6 + 0.4 * Math.sin(life * 3 + i))} />
          </g>
        );
      })}
      <rect x={SHELF.x} y={base} width={SHELF.w} height={12} rx={4} fill={live > 0.5 ? '#c9b48a' : '#6b6252'} />
      <T x={SHELF.x + SHELF.w / 2} y={SHELF.y + SHELF.h + 36} size={28} weight={750} anchor="middle">
        production shelf
      </T>
    </g>
  );
}

function MiniBook({ x, y, w, h, a, id }: { x: number; y: number; w: number; h: number; a: number; id: string }) {
  const r = Math.min(w, h) * 0.3;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={`url(#${ID}-view)`} />
      <circle cx={x + w / 2} cy={y + h / 2} r={r * 1.5} fill={TEAL_HI} opacity={0.07} />
      <Snake cx={x + w / 2} cy={y + h / 2} r={r} width={Math.max(4, r * 0.17)} a0={a} id={id} />
    </g>
  );
}

// ───────── render ─────────
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const card = s.get(scene.card);
  const shrink = s.get(scene.shrink);
  const issue = s.get(scene.issue);
  const files = s.get(scene.files);
  const partial = s.get(scene.partial);
  const filesOut = s.get(scene.filesOut);
  const preview = s.get(scene.preview);
  const grow = s.get(scene.grow);
  const reply = s.get(scene.reply);
  const lock = s.get(scene.lock);
  const unlock = s.get(scene.unlock);
  const press = s.get(scene.press);
  const l6Out = s.get(scene.l6Out);
  const l7Out = s.get(scene.l7Out);
  const refresh = s.get(scene.refresh);
  const pulse = s.get(scene.pulse);
  const loop = s.get(scene.loop) * (1 - l6Out);

  // the preview's place in the card: opens in the middle, fills the card, then makes room for the reply
  const pvTop = lerp(132, 72, grow);
  const pvBot = reply > 0 ? lerp(lerp(366, 362, grow), 236, reply * (1 - grow)) : lerp(366, 362, grow);
  const flash = (() => {
    let f = refresh > 0 && refresh < 1 ? Math.sin(Math.PI * refresh) : 0;
    if (pulse > 0.96 && pulse <= 1 && s.t > voice.on(6, 'ends')) f = Math.max(f, (pulse - 0.96) * 25);
    return f;
  })();

  // the card in stage space
  const cardS = lerp(1, 0.45, shrink);
  const cardOpacity = clamp01(card * 1.4) * (1 - issue);

  const cardBody = (
    <g>
      {/* line 0: the work files */}
      <T x={24} y={88} size={22} color={DIM} weight={600} opacity={s.get(scene.prName) * (1 - filesOut)}>
        a change to review
      </T>
      {files > 0 && filesOut < 1 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const u = clamp01(files * 6.5 - i);
          if (u <= 0) return null;
          const cx = 100 + (i % 3) * 120;
          const cy = 164 + Math.floor(i / 3) * 112;
          const isPartial = i === 5;
          if (isPartial && partial <= 0) return null;
          const fall = isPartial ? partial : u;
          return (
            <g key={i} opacity={(isPartial ? clamp01(partial * 2) : 1) * (1 - filesOut)} transform={`translate(0 ${(1 - fall) * -120})`}>
              {isPartial ? (
                <g>
                  <path d={`M${cx - 40},${cy - 48} H${cx + 40} V${cy + 10} L${cx + 26},${cy + 2} L${cx + 12},${cy + 14} L${cx - 4},${cy + 2} L${cx - 20},${cy + 14} L${cx - 40},${cy + 4} Z`} fill="#c9d3dc" />
                  <path d={`M${cx - 40},${cy + 4} V${cy + 48} H${cx + 40} V${cy + 10}`} fill="none" stroke="#8796a8" strokeWidth={2.5} strokeDasharray="6 6" />
                </g>
              ) : (
                <Sheet x={cx} y={cy} w={80} h={96} lines={4} color={i === 4 ? '#bfe6e2' : '#d7e0e8'} />
              )}
            </g>
          );
        })}
      {s.get(scene.saved) > 0 && <Pill x={C.w / 2} y={346} text="partial work saved" color="#1f7a55" size={22} opacity={s.get(scene.saved)} scale={0.8 + 0.2 * s.get(scene.saved)} />}
      {s.get(scene.approval) > 0 && (
        <T x={C.w - 22} y={360} size={24} weight={750} anchor="end" color={GOOD} opacity={s.get(scene.approval)}>
          merge = the approval
        </T>
      )}

      {/* lines 2–6: the preview */}
      {preview > 0 && (
        <g opacity={preview} transform={`translate(${C.w / 2} ${(pvTop + pvBot) / 2}) scale(${0.6 + 0.4 * preview}) translate(${-C.w / 2} ${-(pvTop + pvBot) / 2})`}>
          <rect x={20} y={pvTop} width={C.w - 40} height={pvBot - pvTop} rx={12} fill="#0b141c" stroke={flash > 0.2 ? TEAL_GLOW : '#4b6072'} strokeWidth={2 + flash * 2} />
          <rect x={30} y={pvTop + 10} width={C.w - 60} height={30} rx={8} fill="#1b2733" stroke={s.get(scene.realA) * (1 - s.get(scene.l3Out)) > 0.5 ? TEAL_GLOW : 'none'} strokeWidth={2} />
          <path d={`M44,${pvTop + 30} v-7 a5,5 0 0 1 10,0 v7`} fill="none" stroke={GOOD} strokeWidth={2.5} />
          <rect x={41} y={pvTop + 27} width={16} height={10} rx={2} fill={GOOD} />
          <rect x={68} y={pvTop + 21} width={190} height={9} rx={4.5} fill="#5b6b80" />
          <MiniBook x={30} y={pvTop + 48} w={C.w - 60} h={Math.max(20, pvBot - pvTop - 58)} a={life * 0.7} id={`${ID}-pv`} />
          {flash > 0 && <rect x={30} y={pvTop + 48} width={C.w - 60} height={Math.max(20, pvBot - pvTop - 58)} rx={8} fill="#ffffff" opacity={0.25 * flash} />}
        </g>
      )}
      {/* the link lands on the PR */}
      {s.get(scene.link) > 0 && grow < 1 && (
        <g opacity={s.get(scene.link) * (1 - grow)} transform={`translate(${(1 - s.get(scene.link)) * 60} 0)`}>
          <rect x={20} y={74} width={250} height={44} rx={10} fill="#10262a" stroke={TEAL_HI} strokeWidth={2} />
          <g transform="translate(40 96)" fill="none" stroke={TEAL_GLOW} strokeWidth={3}>
            <rect x={-10} y={-6} width={13} height={12} rx={6} />
            <rect x={1} y={-6} width={13} height={12} rx={6} />
          </g>
          <T x={64} y={104} size={24} weight={750} color={TEAL_GLOW}>
            preview link
          </T>
          {flash > 0.2 && <rect x={20} y={74} width={250} height={44} rx={10} fill={TEAL_GLOW} opacity={0.2 * flash} />}
        </g>
      )}
      {/* line 4: the reply */}
      {reply > 0 && l7Out < 1 && (
        <g opacity={reply * (1 - grow) * (1 - l7Out)}>
          <rect x={20} y={248} width={C.w - 40} height={112} rx={12} fill="#13202b" stroke={AMBER} strokeWidth={2} />
          <text x={36} y={324} fontSize={24} fontWeight={700} fontFamily={UI}>
            <tspan fill={TEAL_GLOW}>{'@claude'.slice(0, Math.round(7 * clamp01(s.get(scene.mention))))}</tspan>
            <tspan fill={INK}>{' make the title shorter'.slice(0, Math.round(23 * clamp01(s.get(scene.words))))}</tspan>
          </text>
          {s.get(scene.mention) > 0 && s.get(scene.mention) < 1 && <rect x={36 + 7 * 13 * s.get(scene.mention)} y={304} width={3} height={26} fill={INK} />}
          <T x={C.w - 34} y={278} size={22} italic color={DIM} anchor="end">
            an example
          </T>
        </g>
      )}

      {/* the merge button */}
      <g transform={`translate(${MERGE.x + MERGE.w / 2} ${MERGE.y + MERGE.h / 2}) scale(${1 - 0.06 * press})`}>
        <rect x={-MERGE.w / 2 - 6} y={-MERGE.h / 2 - 6} width={MERGE.w + 12} height={MERGE.h + 12} rx={16} fill={GOOD} opacity={0.15 * unlock + 0.4 * press} />
        <rect x={-MERGE.w / 2} y={-MERGE.h / 2} width={MERGE.w} height={MERGE.h} rx={12} fill={unlock > 0.5 ? GOOD : '#1f6b4e'} opacity={unlock > 0.5 ? 1 : 0.8} />
        <T x={14} y={9} size={26} weight={800} anchor="middle" color={unlock > 0.5 ? '#06281d' : '#cfe9dd'}>
          {s.t >= voice.on(7, 'merge') + 0.5 ? 'merged' : 'Merge'}
        </T>
        {lock > 0 && (
          <g transform={`translate(${-MERGE.w / 2 + 28} 2) scale(${lock})`} opacity={1 - clamp01(unlock * 2 - 0.6)}>
            <path d={`M-8,-4 V-11 A8,8 0 0 1 8,-11 V${-4 - unlock * 10}`} fill="none" stroke="#e6edf6" strokeWidth={4} transform={`translate(0 ${-unlock * 6})`} />
            <rect x={-12} y={-5} width={24} height={18} rx={4} fill="#e6edf6" />
          </g>
        )}
      </g>
      {/* open pill in the title bar */}
      {s.get(scene.open) > 0 && <Pill x={C.w - 70} y={29} text="open" color="#1f7a55" size={22} opacity={s.get(scene.open)} scale={s.get(scene.open)} />}
    </g>
  );

  // big ring
  const ringU = s.get(scene.ring);
  const lit = s.get(scene.lit);
  const arcs = s.get(scene.arcs);
  const snakeU = s.get(scene.snake);
  const l10Out = s.get(scene.l10Out);
  const glow = s.get(scene.glow);

  // the corner ring flies in and becomes the big ring
  const cornerK = lerp(1, R.r / RING_C.r, ringU);
  const cornerX = lerp(RING_C.x, R.x, ringU);
  const cornerY = lerp(RING_C.y, R.y, ringU);

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <radialGradient id={`${ID}-view`} cx="50%" cy="50%" r="65%">
          <stop offset="0" stopColor="#123038" />
          <stop offset="1" stopColor="#0a141b" />
        </radialGradient>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={TEAL} stopOpacity={0.22} />
          <stop offset="1" stopColor={TEAL} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={R.x} cy={R.y} r={330} fill={`url(#${ID}-halo)`} opacity={0.6 + 0.4 * glow + 0.1 * Math.sin(life * 1.2)} />

      {/* the production shelf */}
      <Shelf u={s.get(scene.shelf) * (1 - l7Out)} live={s.get(scene.live)} older={s.get(scene.older)} life={life} />
      {s.get(scene.waiting) > 0 && l7Out < 1 && (
        <T x={SHELF.x + SHELF.w / 2} y={SHELF.y + SHELF.h + 70} size={26} weight={700} anchor="middle" color={DIM} opacity={s.get(scene.waiting) * (1 - s.get(scene.waitOut))}>
          waiting
        </T>
      )}
      {s.get(scene.liveTag) > 0 && (
        <T x={SHELF.x + SHELF.w / 2} y={SHELF.y + SHELF.h + 70} size={26} weight={750} anchor="middle" color={GOOD} opacity={s.get(scene.liveTag) * (1 - l7Out)}>
          live on the shelf
        </T>
      )}

      {/* lines 5–6: the loop back to the same PR */}
      {loop > 0 && (
        <g opacity={loop}>
          <path
            d={`M${C.x},${LOOP.bottom} H${LOOP.x} V${LOOP.top} H${C.x - 6}`}
            fill="none"
            stroke={TEAL_HI}
            strokeWidth={5}
            strokeDasharray="8 10"
            strokeDashoffset={-life * 30}
            pathLength={undefined}
          />
          <path d={`M${C.x - 22},${LOOP.top - 12} L${C.x - 4},${LOOP.top} L${C.x - 22},${LOOP.top + 12}`} fill="none" stroke={TEAL_HI} strokeWidth={5} strokeLinecap="round" />
          {TILES.map((tile, i) => {
            const hit = pulse >= tileP[i] - 0.02 && pulse <= tileP[i] + 0.08 ? 1 : 0;
            return (
              <g key={tile.name}>
                <rect x={LOOP.x - 40} y={tile.y - 28} width={80} height={56} rx={12} fill={hit ? '#16454a' : '#13202b'} stroke={hit ? TEAL_GLOW : '#5b6b80'} strokeWidth={2.5} />
                {i === 0 && (
                  <g transform={`translate(${LOOP.x} ${tile.y})`}>
                    <rect x={-22} y={-15} width={44} height={30} rx={4} fill="none" stroke={TEAL_HI} strokeWidth={3} />
                    <circle cx={-6} cy={0} r={6} fill={TEAL_HI} />
                  </g>
                )}
                {i === 1 &&
                  Array.from({ length: 7 }, (_, k) => {
                    const h = 6 + 16 * Math.abs(Math.sin(k * 1.3 + life * (hit ? 8 : 1)));
                    return <rect key={k} x={LOOP.x - 24 + k * 7} y={tile.y - h / 2} width={4} height={h} rx={2} fill={TEAL_HI} />;
                  })}
                {i === 2 && <path d={`M${LOOP.x - 14},${tile.y + 6} L${LOOP.x},${tile.y - 10} L${LOOP.x + 14},${tile.y + 6} M${LOOP.x},${tile.y - 10} V${tile.y + 14}`} fill="none" stroke={TEAL_HI} strokeWidth={4} strokeLinecap="round" />}
                <T x={LOOP.x - 54} y={tile.y + 9} size={26} weight={700} anchor="end">
                  {tile.name}
                </T>
              </g>
            );
          })}
          {pulse >= 0 && pulse < 1 && (
            <g>
              <circle cx={loopPoint(pulse).x} cy={loopPoint(pulse).y} r={22} fill={TEAL_GLOW} opacity={0.2} />
              <circle cx={loopPoint(pulse).x} cy={loopPoint(pulse).y} r={10} fill={TEAL_GLOW} />
            </g>
          )}
          {s.get(scene.lap) > 0 && (
            <g transform={`translate(${(LOOP.x + C.x) / 2} ${(LOOP.top + LOOP.bottom) / 2}) rotate(${life * 160})`} opacity={s.get(scene.lap)}>
              <path d="M0,-26 A26,26 0 1 1 -24,-10" fill="none" stroke={TEAL_GLOW} strokeWidth={5} strokeLinecap="round" />
              <path d="M-32,-16 L-24,-10 L-16,-20" fill="none" stroke={TEAL_GLOW} strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
      {s.get(scene.samePr) > 0 && (
        <T x={70} y={110} size={26} weight={750} color={TEAL_HI} opacity={s.get(scene.samePr)}>
          same pull request
        </T>
      )}
      {s.get(scene.freshTag) > 0 && (
        <T x={70} y={110} size={26} weight={750} color={TEAL_GLOW} opacity={s.get(scene.freshTag) * (1 - l6Out)}>
          fresh preview each lap
        </T>
      )}

      {/* side labels for lines 1–4 */}
      <T x={C.x - 24} y={110} size={26} weight={700} anchor="end" color={GOOD} opacity={s.get(scene.openTag)}>
        left open on purpose
      </T>
      <T x={C.x - 24} y={110} size={26} weight={700} anchor="end" color={TEAL_GLOW} opacity={s.get(scene.sameLink)}>
        same link every time
      </T>
      <T x={C.x - 24} y={C.y + pvTop + 34} size={26} weight={700} anchor="end" color={TEAL_GLOW} opacity={s.get(scene.realA) * (1 - s.get(scene.l3Out))}>
        a real address
      </T>
      <T x={C.x - 24} y={C.y + 250} size={26} weight={700} anchor="end" color={TEAL_GLOW} opacity={s.get(scene.realB) * (1 - s.get(scene.l3Out))}>
        a real browser
      </T>
      <T x={C.x - 24} y={C.y + 310} size={26} weight={700} anchor="end" color={AMBER} opacity={s.get(scene.replyTag)}>
        Reply on the pull request
      </T>
      {s.get(scene.push) > 0 && s.get(scene.push) < 1 && (
        <g opacity={Math.sin(Math.PI * s.get(scene.push))}>
          <path d={`M${lerp(200, C.x - 10, s.get(scene.push)) - 80},${C.y + 200} H${lerp(200, C.x - 10, s.get(scene.push))}`} stroke={TEAL_GLOW} strokeWidth={6} strokeLinecap="round" />
          <path d={`M${lerp(200, C.x - 10, s.get(scene.push)) - 16},${C.y + 186} L${lerp(200, C.x - 10, s.get(scene.push))},${C.y + 200} L${lerp(200, C.x - 10, s.get(scene.push)) - 16},${C.y + 214}`} fill="none" stroke={TEAL_GLOW} strokeWidth={6} strokeLinecap="round" />
          <T x={lerp(200, C.x - 10, s.get(scene.push)) - 80} y={C.y + 186} size={24} weight={700} color={TEAL_GLOW}>
            push
          </T>
        </g>
      )}

      {/* the pull request card */}
      {cardOpacity > 0 && (
        <IssueCard
          x={lerp(C.x, CC.x - (C.w * 0.45) / 2, shrink)}
          y={lerp(C.y, R.y - (C.h * 0.45) / 2, shrink) + (1 - card) * 60}
          w={C.w}
          h={C.h}
          scale={cardS}
          opacity={cardOpacity}
          title={s.get(scene.prName) > 0 ? 'Pull request' : ''}
          titleSize={lerp(30, 46, shrink)}
          id={`${ID}-pr`}
          bar={56}
          edge={GOOD}
        >
          {shrink < 0.7 && <g opacity={1 - clamp01(shrink / 0.7)}>{cardBody}</g>}
        </IssueCard>
      )}

      {/* the Human */}
      {s.get(scene.human) > 0 && l7Out < 1 && (
        <g opacity={s.get(scene.human) * (1 - l7Out)}>
          <Human x={HUMAN.x} y={HUMAN.y - press * 10} r={30} />
          <T x={HUMAN.x + 44} y={HUMAN.y + 9} size={26} weight={750} color={AMBER} opacity={s.get(scene.noDecision)}>
            no decision yet
          </T>
          <T x={HUMAN.x + 44} y={HUMAN.y + 9} size={26} weight={750} color={AMBER} opacity={s.get(scene.decides) * (1 - l6Out)}>
            a person decides
          </T>
        </g>
      )}

      {/* line 7: the new book flies onto the shelf */}
      {s.get(scene.fly) > 0 && (
        <g opacity={1 - l7Out}>
          <Book
            x={lerp(CC.x, SHELF.x + SHELF.w - 32, s.get(scene.fly))}
            y={lerp(CC.y, SHELF.y + SHELF.h - 14 - 46, s.get(scene.fly)) - Math.sin(Math.PI * s.get(scene.fly)) * 80}
            s={lerp(1, 0.44, s.get(scene.fly))}
            id={`${ID}-book`}
          />
        </g>
      )}

      {/* line 8+: the big ring */}
      {ringU > 0 && (
        <g opacity={clamp01(ringU * 2 - 0.6)}>
          <circle cx={R.x} cy={R.y} r={R.r} fill="none" stroke="#3b4a5c" strokeWidth={6} pathLength={1} strokeDasharray={`${ringU} 1`} transform={`rotate(-90 ${R.x} ${R.y})`} />
          {[0, 1, 2, 3].map((i) => {
            const u = clamp01(arcs - i);
            if (u <= 0) return null;
            const a0 = stopAng(i) + 0.14;
            const a1 = stopAng(i + 1) - 0.14;
            return <path key={i} d={arcPath(a0, a0 + (a1 - a0) * u)} fill="none" stroke={TEAL_HI} strokeWidth={8} strokeLinecap="round" />;
          })}
          {/* the snake closes the ring */}
          <Snake cx={R.x} cy={R.y} r={R.r} u={snakeU} a0={-Math.PI / 2 + 0.3} span={0.965} width={22} id={`${ID}-snake`} />
          {/* the red gate: unspeakable lines stop the build */}
          {s.get(scene.redGate) > 0 && (
            <g opacity={s.get(scene.redGate)}>
              <g transform={`translate(${R.x + R.r * Math.cos(stopAng(1.5))} ${R.y + R.r * Math.sin(stopAng(1.5))}) rotate(${(stopAng(1.5) * 180) / Math.PI})`}>
                <Gate x={0} y0={-34} y1={34} w={16} stop={1} mark={false} />
              </g>
            </g>
          )}
          {/* the cues on the voice stop */}
          {s.get(scene.cues) > 0 &&
            [0, 1, 2].map((k) => {
              const u = clamp01(s.get(scene.cues) * 3 - k);
              const a = stopAng(2) - 0.22 + k * 0.22;
              const x = R.x + (R.r - 34) * Math.cos(a);
              const y = R.y + (R.r - 34) * Math.sin(a);
              return u > 0 ? (
                <g key={k} opacity={u * (1 - l10Out * 0.0)}>
                  <path d={`M${x},${y} L${x},${y - 18 * u}`} stroke={INK} strokeWidth={2.5} />
                  <circle cx={x} cy={y - 18 * u} r={5} fill={TEAL_GLOW} />
                </g>
              ) : null;
            })}
          {STOPS.map((name, i) => {
            const p = stopPos(i);
            const u = clamp01(lit - i);
            const appear = clamp01(ringU * 6 - i * 0.6);
            const L = LABEL_AT[i];
            return (
              <g key={name} opacity={appear}>
                {u > 0 && <circle cx={p.x} cy={p.y} r={30 + 10 * u} fill={TEAL_HI} opacity={0.18 * u} />}
                <circle cx={p.x} cy={p.y} r={22} fill={u > 0.5 ? TEAL : '#141c26'} stroke={u > 0.5 ? TEAL_GLOW : '#6a7a8c'} strokeWidth={3} />
                <T x={p.x} y={p.y + 9} size={24} weight={800} anchor="middle" color={u > 0.5 ? '#ffffff' : DIM}>
                  {String(i + 1)}
                </T>
                <T x={L.x} y={L.y} size={30} weight={800} anchor={L.a} color={u > 0.5 ? INK : DIM} opacity={0.35 + 0.65 * u}>
                  {i === 3 ? 'Browser check' : name}
                </T>
              </g>
            );
          })}
          {/* sub-labels */}
          <T x={790} y={128} size={28} weight={750} color={TEAL_GLOW} opacity={s.get(scene.planTag)}>
            Plan
          </T>
          <T x={872} y={266} size={24} weight={650} color={DIM} opacity={s.get(scene.script)}>
            captions = the script
          </T>
          <T x={872} y={384} size={24} weight={750} color={BAD} opacity={s.get(scene.gateTag) * (1 - l10Out)}>
            unspeakable → build stops
          </T>
          {s.get(scene.warn) > 0 && (
            <g>
              <g transform={`translate(${stopPos(3).x - 2} ${stopPos(3).y - 48}) scale(${s.get(scene.warn)})`}>
                <path d="M0,-20 L22,17 L-22,17 Z" fill={WARN} stroke="#5a4a00" strokeWidth={2} strokeLinejoin="round" />
                <T x={0} y={13} size={22} weight={900} anchor="middle" color="#3a3000">
                  !
                </T>
              </g>
              <T x={484} y={500} size={24} weight={750} anchor="end" color={WARN} opacity={s.get(scene.warn) * (1 - l10Out)}>
                fails → warning
              </T>
            </g>
          )}
          {s.get(scene.human10) > 0 && (
            <g>
              <Human x={stopPos(4).x + 60} y={stopPos(4).y - 40} r={22} hand={false} opacity={s.get(scene.human10)} />
              <T x={408} y={266} size={24} weight={750} anchor="end" color={AMBER} opacity={s.get(scene.human10) * (1 - l10Out)}>
                a person merges
              </T>
            </g>
          )}
        </g>
      )}

      {/* line 11: this book's own issue */}
      {issue > 0 && (
        <IssueCard x={R.x - 172} y={R.y - 52} w={344} h={140} bar={54} opacity={issue} flip={Math.abs(Math.cos(Math.PI * (1 - issue) * 0.5))} id={`${ID}-issue`} titleSize={24}
          title={TITLE.slice(0, Math.round(TITLE.length * clamp01(s.get(scene.title))))}
        >
          {s.get(scene.title) <= 0 && <rect x={24} y={22} width={200} height={12} rx={6} fill="#9fb0bf" />}
          {s.get(scene.opened) > 0 && <Pill x={110} y={98} text="Opened #98" color="#1f7a55" size={24} opacity={s.get(scene.opened)} scale={s.get(scene.opened)} />}
        </IssueCard>
      )}

      {/* the corner ring: four lit, then it becomes the big ring */}
      {ringU < 1 && (
        <g transform={`translate(${cornerX} ${cornerY}) scale(${cornerK}) translate(${-RING_C.x} ${-RING_C.y})`} opacity={1 - clamp01(ringU * 2)}>
          <StationRing lit={4} pulse={4} pulseU={0.5 + 0.5 * Math.sin(life * 2.4)} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
