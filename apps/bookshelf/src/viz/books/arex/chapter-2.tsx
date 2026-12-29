// The Answer Audits Itself, chapter 2: one message tape grows card by card as calls go out to three tool doors
// and come back as evidence; it outgrows the model's limit, ends in a plain answer, and closes into a loop.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER, Card, CardDefs, DIM, GREEN_HI, INK, Lines, MONO, PaperOnly, ROSE, SLATE_HI, T, Cross, Glow, clamp, lerp, mix,
  smooth,
} from './cast';
import type { Tint } from './cast';

const voice = voiceTrack(recording);
const ID = 'arex-2';

// ───────────── layout ─────────────
const X0 = 60;
const PITCH = 188;
const CW = 170, CH = 230;
const CY = 215; // card top
const MID = CY + CH / 2;
const SW = 40, SH = 64, SP = 46; // compressed cards
const LIMIT_X = 700;
const DOORS = [
  { name: 'search', sub: 'the web', y: 60 },
  { name: 'google_scholar', sub: 'papers', y: 215 },
  { name: 'visit', sub: 'open one page', y: 370 },
];
const DX = 1010, DW = 210, DH = 130;
const doorMid = (i: number) => ({ x: DX + 6, y: DOORS[i].y + DH / 2 });

type Kind = 'policy' | 'question' | 'call' | 'result' | 'notes' | 'answer';
interface CardDef { kind: Kind; fn?: string; q?: string }
const CARDS: CardDef[] = [
  { kind: 'policy' },
  { kind: 'question' },
  { kind: 'call', fn: 'search', q: 'query 1' },
  { kind: 'result' },
  { kind: 'call', fn: 'visit', q: '' },
  { kind: 'notes' },
  { kind: 'call', fn: 'search', q: 'query 2' },
];
const N_BIG = CARDS.length;
const N_RUN = 13; // cards in the run that ends normally
const N_ALL = 19; // the run that outgrows the limit
const tintOf = (i: number): Tint => (i < N_BIG ? (CARDS[i].kind === 'result' || CARDS[i].kind === 'notes' ? 'green' : 'slate') : i % 2 === 0 ? 'slate' : 'green');

// ring (line 8)
const RING = { x: 370, y: 320, r: 190 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const turn = tl.channel('turn', 0);
  const ribbon = tl.channel('ribbon', 0);
  const tapeLabel = tl.channel('tapeLabel', 0);
  const arrive = CARDS.map((_, i) => tl.channel(`arrive${i}`, 0));
  const tag = tl.channel('tag', 0);
  const scan = tl.channel('scan', 0);
  const chipName = tl.channel('chipName', 0);
  const chipArgs = tl.channel('chipArgs', 0);
  const doors = DOORS.map((_, i) => tl.channel(`door${i}`, 0));
  const point = tl.channel('point', 0);
  const pk1 = tl.channel('pk1', 0);
  const wait = tl.channel('wait', 0);
  const runner = tl.channel('runner', 0);
  const sheet = tl.channel('sheet', 0);
  const wrap = tl.channel('wrap', 0);
  const drop = tl.channel('drop', 0);
  const plus = tl.channel('plus', 0);
  const scroll = tl.channel('scroll', 0);
  const pk2 = tl.channel('pk2', 0);
  const page = tl.channel('page', 0);
  const cut = tl.channel('cut', 0);
  const hi = tl.channel('hi', 0);
  const extract = tl.channel('extract', 0);
  const change = tl.channel('change', 0);
  const compress = tl.channel('compress', 0);
  const rounds = tl.channel('rounds', 0);
  const limit = tl.channel('limit', 0);
  const noCheck = tl.channel('noCheck', 0);
  const stream = tl.channel('stream', N_BIG);
  const fail = tl.channel('fail', 0);
  const reset = tl.channel('reset', 0);
  const doorsOut = tl.channel('doorsOut', 0);
  const fin = tl.channel('fin', 0);
  const strip = tl.channel('strip', 0);
  const ret = tl.channel('ret', 0);
  const ring = tl.channel('ring', 0);
  const marks = tl.channel('marks', 0);
  const paper = tl.channel('paper', 0);

  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 360, k: 1.02 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the tape and its first two messages
  tl.tween(ribbon, 1, { at: 0, dur: voice.on(0, 'research'), ease: ease.enter });
  tl.tween(tapeLabel, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(tapeLabel, 0, { at: voice.at(5) - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(arrive[0], 1, { at: voice.on(0, 'research') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(arrive[1], 1, { at: voice.on(0, 'question') - 0.1, dur: 0.7, ease: ease.move });

  // 1 — a tagged tool call, and the parser
  tl.tween(arrive[2], 1, { at: voice.on(1, 'answers') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(tag, 1, { at: voice.on(1, 'tagged') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(scan, 1, { at: voice.on(1, 'parser'), dur: 1.0, ease: ease.move });
  tl.tween(chipName, 1, { at: voice.on(1, 'function') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(chipArgs, 1, { at: voice.on(1, 'arguments') - 0.05, dur: 0.7, ease: ease.move });

  // 2 — three doors
  const doorAt = [voice.on(2, 'web'), voice.on(2, 'scholarly'), voice.on(2, 'visiting')];
  doors.forEach((ch, i) => tl.tween(ch, 1, { at: doorAt[i] - 0.05, dur: 0.7, ease: ease.enter }));
  tl.tween(point, 1, { at: voice.after(2, 'page'), dur: 0.6, ease: ease.draw });

  // 3 — dispatch, wait, format
  tl.tween(pk1, 1, { at: voice.on(3, 'dispatches') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(point, 0, { at: voice.on(3, 'dispatches') + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(runner, 1, { at: voice.on(3, 'runner'), dur: 0.5, ease: ease.enter });
  tl.tween(runner, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(wait, 1, { at: voice.on(3, 'waits') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(wait, 0, { at: voice.on(3, 'formats'), dur: 0.4, ease: ease.move });
  tl.tween(sheet, 1, { at: voice.on(3, 'formats'), dur: 1.1, ease: ease.move });

  // 4 — wrapped as a tool response, appended
  tl.tween(wrap, 1, { at: voice.on(4, 'wrapped') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(drop, 1, { at: voice.on(4, 'appended') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(plus, 1, { at: voice.on(4, 'growing') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(plus, 0, { at: voice.end(4) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(wrap, 0, { at: voice.end(4) + 0.3, dur: 0.4, ease: ease.move });

  // 5 — a page visit: bounded, then extracted
  tl.tween(scroll, PITCH, { at: voice.at(5) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(arrive[4], 1, { at: voice.on(5, 'page') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(pk2, 1, { at: voice.on(5, 'visit'), dur: 0.7, ease: ease.move });
  tl.tween(page, 1, { at: voice.on(5, 'another'), dur: 1.0, ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(5, 'bounded') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(hi, 1, { at: voice.on(5, 'extractor') - 0.05, dur: 1.1, ease: ease.linear });
  tl.tween(extract, 1, { at: voice.on(5, 'serves') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(arrive[5], 1, { at: voice.on(5, 'serves') + 0.75, dur: 0.25, ease: ease.linear });

  // 6 — the next query changes; up to 600 rounds; nothing checks the limit
  tl.tween(scroll, PITCH * 2, { at: voice.at(6), dur: 0.8, ease: ease.move });
  tl.tween(arrive[6], 1, { at: voice.on(6, 'observation'), dur: 0.6, ease: ease.move });
  tl.tween(change, 1, { at: voice.on(6, 'change') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(compress, 1, { at: voice.on(6, 'loop') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(rounds, 1, { at: voice.on(6, 'six') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(limit, 1, { at: voice.on(6, 'model') - 0.4, dur: 0.8, ease: ease.draw });
  tl.tween(noCheck, 1, { at: voice.on(6, 'nothing') - 0.05, dur: 0.5, ease: ease.pop });
  // steady growth: one card every 0.36 s, crossing the limit, until the run fails
  const streamFrom = voice.on(6, 'rounds');
  tl.tween(stream, N_ALL, { at: streamFrom, dur: (N_ALL - N_BIG) * 0.36, ease: ease.linear });
  tl.tween(fail, 1, { at: voice.on(6, 'fail') - 0.05, dur: 0.6, ease: ease.pop });

  // 7 — no tool call: strip the thinking, return the answer
  tl.tween(reset, 1, { at: voice.at(7) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(doorsOut, 1, { at: voice.on(7, 'no'), dur: 0.7, ease: ease.move });
  tl.tween(fin, 1, { at: voice.on(7, 'response'), dur: 1.0, ease: ease.move });
  tl.tween(strip, 1, { at: voice.on(7, 'strips') - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(ret, 1, { at: voice.on(7, 'returns') - 0.05, dur: 0.9, ease: ease.move });

  // 8 — act, observe, append, repeat: the tape closes into a loop; two tools are paper only
  tl.tween(ring, 1, { at: voice.at(8), dur: 1.6, ease: ease.move });
  const markAt = [voice.on(8, 'act'), voice.on(8, 'observe'), voice.on(8, 'append'), voice.on(8, 'repeat')];
  markAt.forEach((at, k) => tl.tween(marks, k + 1, { at: at - 0.05, dur: 0.45, ease: ease.move }));
  tl.tween(paper, 1, { at: voice.on(8, 'context') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(paper, 2, { at: voice.on(8, 'finish') - 0.05, dur: 0.7, ease: ease.enter });
  return { tl, cam, turn, ribbon, tapeLabel, arrive, tag, scan, chipName, chipArgs, doors, point, pk1, wait, runner, sheet, wrap, drop, plus, scroll, pk2, page, cut, hi, extract, change, compress, rounds, limit, noCheck, stream, fail, reset, doorsOut, fin, strip, ret, ring, marks, paper };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const turn = g(scene.turn);
  const ribbon = g(scene.ribbon);
  const scroll = g(scene.scroll);
  const comp = smooth(g(scene.compress));
  const ring = g(scene.ring);
  const ringU = smooth(ring);
  const stream = g(scene.stream);
  const reset = g(scene.reset);
  const fin = g(scene.fin), strip = g(scene.strip), ret = g(scene.ret);
  const doorsOut = g(scene.doorsOut);
  const drop = g(scene.drop), sheet = g(scene.sheet), wrap = g(scene.wrap);
  const extract = g(scene.extract);
  const marks = g(scene.marks);
  const paper = g(scene.paper);

  // slot position of card i, in the three layouts: big line, compressed line, ring
  const nRing = N_RUN + 1;
  const place = (i: number) => {
    const bx = X0 + i * PITCH - scroll;
    const sx = X0 + i * SP;
    let x = lerp(bx, sx, comp), y = lerp(CY, MID - SH / 2, comp);
    let w = lerp(CW, SW, comp), h = lerp(CH, SH, comp);
    let rot = 0;
    if (ringU > 0) {
      const a = -Math.PI / 2 + ((i + 0.5) / nRing) * Math.PI * 2 + turn * 1.2 * ringU;
      const rx = RING.x + Math.cos(a) * RING.r, ry = RING.y + Math.sin(a) * RING.r;
      x = lerp(x, rx - SW / 2, ringU);
      y = lerp(y, ry - SH / 2, ringU);
      rot = (a * 180) / Math.PI + 90;
      w = SW; h = SH;
    }
    return { x, y, w, h, rot: rot * ringU };
  };

  const cardBody = (i: number, x: number, y: number, w: number, h: number): ReactNode => {
    const detail = clamp(1 - comp * 3) * clamp((x - 30) / 40);
    if (detail < 0.05 || i >= N_BIG) return null;
    const c = CARDS[i];
    const cx = x + w / 2;
    const role = c.kind === 'policy' ? 'system' : c.kind === 'question' ? 'user' : c.kind === 'call' ? 'model' : 'tool';
    const col = c.kind === 'result' || c.kind === 'notes' ? '#c9f2c9' : INK;
    return (
      <g opacity={detail}>
        {c.kind === 'call' && <T x={x + 16} y={y + 34} size={22} color={DIM} weight={600}>{role}</T>}
        {c.kind === 'policy' && (<><T x={cx} y={y + 100} size={30} anchor="middle" color={col}>research</T><T x={cx} y={y + 138} size={30} anchor="middle" color={col}>policy</T><Lines x={x + 20} y={y + 170} w={w - 40} n={3} /></>)}
        {c.kind === 'question' && (<><T x={cx} y={y + 100} size={30} anchor="middle" color={col}>the</T><T x={cx} y={y + 138} size={30} anchor="middle" color={col}>question</T><Lines x={x + 20} y={y + 170} w={w - 40} n={2} /></>)}
        {c.kind === 'call' && (
          <g>
            <rect x={x + 12} y={y + 58} width={w - 24} height={50} rx={9} fill="#0b1118" stroke={i === 2 ? mix('#5b6b7a', AMBER, g(scene.tag)) : '#5b6b7a'} strokeWidth={2} />
            <T x={cx} y={y + 92} size={26} anchor="middle" family={MONO} color={i === 2 ? mix(INK, AMBER, g(scene.tag)) : AMBER}>{c.fn}</T>
            <T x={cx} y={y + 150} size={26} anchor="middle" color={i === 6 ? mix(DIM, GREEN_HI, g(scene.change)) : DIM} weight={600}>{c.q}</T>
            <Lines x={x + 20} y={y + 178} w={w - 40} n={2} />
          </g>
        )}
        {c.kind === 'result' && (<><T x={cx} y={y + 70} size={30} anchor="middle" color={col}>results</T><Lines x={x + 20} y={y + 100} w={w - 40} n={7} gap={15} color="#c9f2c9" /></>)}
        {c.kind === 'notes' && (<><T x={cx} y={y + 70} size={30} anchor="middle" color={col}>page</T><T x={cx} y={y + 104} size={30} anchor="middle" color={col}>notes</T><Lines x={x + 20} y={y + 134} w={w - 40} n={4} gap={15} color="#c9f2c9" /></>)}
      </g>
    );
  };

  // which cards are on the tape now
  const visible: ReactNode[] = [];
  const nNow = Math.floor(stream);
  const total = Math.max(N_BIG, nNow + (stream % 1 > 0 ? 1 : 0));
  for (let i = 0; i < total; i++) {
    let o = 1;
    let p = place(i);
    let tint = tintOf(i);
    let lift = 0;
    if (i < N_BIG) {
      const a = g(scene.arrive[i]);
      if (i === 3) {
        if (sheet <= 0) continue;
        // the returned sheet: from the search door to above its slot, then dropped in
        const d = doorMid(0);
        const hover = { x: p.x, y: p.y - 34 };
        const u = smooth(sheet);
        const sx = lerp(d.x - 40, hover.x, u), sy = lerp(d.y - 50, hover.y, u);
        const du = smooth(drop);
        p = { ...p, x: lerp(sx, p.x, du), y: lerp(sy, p.y, du), w: p.w * lerp(lerp(0.5, 1, u), 1, du), h: p.h * lerp(lerp(0.5, 1, u), 1, du) };
        lift = 1 - du;
      } else if (i === 5) {
        if (a <= 0) continue;
        o = a;
      } else {
        if (a <= 0) continue;
        const u = smooth(a);
        p = { ...p, y: p.y - (1 - u) * 120 };
        o = clamp(a * 1.6);
      }
    } else {
      const u = clamp(stream - i);
      if (u <= 0) continue;
      o = clamp(u * 2);
      p = { ...p, y: p.y - (1 - smooth(u)) * 50 };
      if (i >= N_RUN) {
        o *= 1 - reset;
        p = { ...p, y: p.y + reset * 160 };
        if (o < 0.01) continue;
      }
    }
    o *= clamp((p.x + p.w - 10) / p.w);
    if (o < 0.01) continue;
    const over = comp > 0.5 && p.x + p.w > LIMIT_X && i >= N_RUN;
    if (over) tint = 'rose';
    if (ringU > 0 && i >= N_RUN) continue;
    const rot = p.rot ? `rotate(${p.rot} ${p.x + p.w / 2} ${p.y + p.h / 2})` : undefined;
    visible.push(
      <g key={i} transform={rot}>
        <Card id={ID} x={p.x} y={p.y} w={p.w} h={p.h} tint={tint} o={o} lift={lift} r={lerp(12, 7, comp)}>
          {cardBody(i, p.x, p.y, p.w, p.h)}
        </Card>
      </g>,
    );
  }

  // the ribbon under the cards (straight; in the ring it becomes a circle)
  const ribbonO = ribbon > 0 ? 1 : 0;
  const ribbonW = (1220 - X0 + 20) * ribbon;
  const bandY = lerp(CY - 14, MID - SH / 2 - 10, comp), bandH = lerp(CH + 28, SH + 20, comp);
  const sprockets: ReactNode[] = [];
  if (ringU < 0.99) {
    const step = 28;
    const off = (turn * 600) % step;
    for (let x = X0 - 20 - off + step; x < X0 - 20 + ribbonW; x += step) {
      sprockets.push(<rect key={`a${x}`} x={x} y={bandY + 4} width={10} height={5} rx={2} fill="#9fb0c2" opacity={0.25} />);
      sprockets.push(<rect key={`b${x}`} x={x} y={bandY + bandH - 9} width={10} height={5} rx={2} fill="#9fb0c2" opacity={0.25} />);
    }
  }

  // parser chips
  const c2 = place(2);
  const chipName = g(scene.chipName), chipArgs = g(scene.chipArgs);
  const pk1 = g(scene.pk1);
  const sd = doorMid(0);
  const chipPos = (k: number, u: number) => {
    const fx = c2.x + c2.w / 2, fy = c2.y + 70;
    const tx = 380 + k * 250, ty = 150;
    const x = lerp(fx, tx, smooth(u)), y = lerp(fy, ty, smooth(u));
    return { x: lerp(x, sd.x - 70, smooth(pk1)), y: lerp(y, sd.y, smooth(pk1)) };
  };

  const doorO = (i: number) => g(scene.doors[i]) * (1 - doorsOut);
  const wait = g(scene.wait);
  const pk2 = g(scene.pk2);
  const pageU = g(scene.page), cut = g(scene.cut), hi = g(scene.hi);

  // the long page in front of the doors
  const PX = 1022, PW = 186, PTOP = 40, PBOT = 580, CUT_Y = 196;
  const pageO = clamp(pageU * 2) * (1 - clamp(extract * 1.4));

  // final answer card
  const FX = 830, FY = 130, FW = 320, FH = 300;
  const finU = smooth(fin);
  const finO = clamp(fin * 2);
  const afterRing = { x: 650, y: 236, w: 230, h: 168 };
  const fx = lerp(FX, afterRing.x, ringU), fy = lerp(FY - ret * 20, afterRing.y, ringU);
  const fw = lerp(FW, afterRing.w, ringU), fh = lerp(FH, afterRing.h, ringU);

  return (
    <Camera {...g(scene.cam)}>
      <CardDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* the tape ribbon */}
      {ribbonO > 0 && ringU < 0.99 && (
        <g opacity={1 - ringU}>
          <rect x={X0 - 20} y={bandY} width={ribbonW} height={bandH} rx={14} fill="#121a22" stroke="#2c3a48" strokeWidth={1.5} />
          {sprockets}
        </g>
      )}
      {ringU > 0.01 && (
        <g opacity={ringU}>
          <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#121a22" strokeWidth={78} />
          <circle cx={RING.x} cy={RING.y} r={RING.r + 39} fill="none" stroke="#2c3a48" strokeWidth={1.5} />
          <circle cx={RING.x} cy={RING.y} r={RING.r - 39} fill="none" stroke="#2c3a48" strokeWidth={1.5} />
        </g>
      )}
      <T x={X0} y={bandY + bandH + 40} size={26} color={DIM} weight={500} o={g(scene.tapeLabel) * (1 - ringU) * (1 - comp)}>the tape = every message so far</T>

      {/* doors */}
      {DOORS.map((d, i) => {
        const o = doorO(i);
        if (o < 0.01) return null;
        const rise = (1 - smooth(g(scene.doors[i]))) * 40;
        const active = (i === 0 && (pk1 > 0 && pk1 < 1 || wait > 0.01)) || (i === 2 && pk2 > 0 && pk2 < 1);
        return (
          <g key={i} opacity={o} transform={`translate(0,${rise})`}>
            <rect x={DX} y={d.y} width={DW} height={DH} rx={18} fill="#0d141c" stroke={active ? AMBER : SLATE_HI} strokeWidth={active ? 3 : 2} />
            <rect x={DX + 10} y={d.y + 10} width={18} height={DH - 20} rx={6} fill={active ? AMBER : '#2c3a48'} opacity={active ? 0.6 : 1} />
            <T x={DX + DW / 2 + 12} y={d.y + 58} size={d.name.length > 10 ? 22 : 28} anchor="middle" family={MONO} color={INK}>{d.name}</T>
            <T x={DX + DW / 2 + 12} y={d.y + 94} size={22} anchor="middle" color={DIM} weight={500}>{d.sub}</T>
          </g>
        );
      })}
      {/* the clock while the runner waits */}
      {wait > 0.01 && (
        <g opacity={wait}>
          <circle cx={DX - 40} cy={sd.y} r={22} fill="#0d141c" stroke={AMBER} strokeWidth={3} />
          <line x1={DX - 40} y1={sd.y} x2={DX - 40 + Math.cos(turn * 260) * 15} y2={sd.y + Math.sin(turn * 260) * 15} stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          <T x={DX - 14} y={sd.y + 66} size={26} anchor="end" color={AMBER} weight={600}>waiting for the service</T>
        </g>
      )}

      {/* tape cards */}
      {visible}

      {/* pointer from the call's tag to the search door */}
      {g(scene.point) > 0.01 && (
        <path d={`M${c2.x + c2.w},${c2.y + 72} C${c2.x + c2.w + 260},${c2.y + 72} ${sd.x - 200},${sd.y} ${sd.x - 6},${sd.y}`} fill="none"
          stroke={AMBER} strokeWidth={3} strokeDasharray="8 8" strokeDashoffset={-turn * 300} opacity={g(scene.point) * 0.9} />
      )}

      {/* the parser: a scanning bar, then the two parts it pulls out */}
      {g(scene.scan) > 0.01 && g(scene.scan) < 0.999 && comp < 0.01 && (
        <g>
          <rect x={c2.x - 6} y={lerp(c2.y, c2.y + c2.h - 8, g(scene.scan))} width={c2.w + 12} height={8} rx={4} fill={AMBER} opacity={0.85} />
          <Glow x={c2.x + c2.w / 2} y={lerp(c2.y, c2.y + c2.h, g(scene.scan))} r={60} color={AMBER} o={0.6} />
        </g>
      )}
      {g(scene.scan) > 0.01 && pk1 < 0.9 && (
        <T x={c2.x - 14} y={c2.y - 20} size={26} color={AMBER} weight={700} anchor="end" o={clamp(g(scene.scan) * 3) * (1 - g(scene.doors[0]))}>parser</T>
      )}
      {[chipName, chipArgs].map((u, k) => {
        if (u <= 0.01 || pk1 >= 0.999) return null;
        const p = chipPos(k, u);
        const sc = lerp(1, 0.4, smooth(pk1));
        const label = k === 0 ? 'name: search' : 'arguments: query';
        const w = k === 0 ? 200 : 248;
        return (
          <g key={k} opacity={clamp(u * 2) * clamp(1 - pk1 * 2.2)} transform={`translate(${p.x},${p.y}) scale(${sc})`}>
            <rect x={-w / 2} y={-24} width={w} height={46} rx={23} fill="#2a2108" stroke={AMBER} strokeWidth={2} />
            <T x={0} y={8} size={24} anchor="middle" family={MONO} color={AMBER}>{label}</T>
          </g>
        );
      })}
      <T x={505} y={98} size={22} color={DIM} weight={500} anchor="middle" o={clamp(chipName * 2) * (1 - pk1) * (1 - clamp(g(scene.runner) * 4))}>an example call</T>

      {/* the runner moves the call */}
      <T x={640} y={62} size={26} color={INK} weight={500} anchor="middle" o={g(scene.runner)}>runner = the loop that runs the tools</T>

      {/* the returned evidence gets its wrapper */}
      {wrap > 0.01 && (() => {
        const p = place(3);
        const y = lerp(p.y - 34, p.y, smooth(drop));
        return (
          <g opacity={wrap}>
            <T x={p.x + p.w / 2} y={y - 16} size={22} anchor="middle" family={MONO} color={GREEN_HI}>{'<tool_response>'}</T>
            <path d={`M${p.x - 8},${y + 10} h-8 v${p.h - 20} h8 M${p.x + p.w + 8},${y + 10} h8 v${p.h - 20} h-8`} fill="none" stroke={GREEN_HI} strokeWidth={3} />
          </g>
        );
      })()}
      {g(scene.plus) > 0.01 && (() => {
        const p = place(3);
        return <T x={p.x + p.w + 30} y={p.y + p.h / 2 + 10} size={28} color={GREEN_HI} weight={700} o={g(scene.plus)}>+ one more card</T>;
      })()}

      {/* packet to the visit door */}
      {pk2 > 0.01 && pk2 < 0.999 && (() => {
        const p = place(4);
        const d = doorMid(2);
        const u = smooth(pk2);
        const x = lerp(p.x + p.w, d.x, u), y = lerp(p.y + 70, d.y, u) - Math.sin(u * Math.PI) * 40;
        return (
          <g>
            <Glow x={x} y={y} r={26} color={AMBER} />
            <rect x={x - 22} y={y - 14} width={44} height={28} rx={8} fill="#2a2108" stroke={AMBER} strokeWidth={2} />
          </g>
        );
      })()}
      {/* packet to the search door is the two chips; a dot marks its flight */}
      {pk1 > 0.01 && pk1 < 0.999 && (() => {
        const p = chipPos(0, 1);
        return <Glow x={p.x} y={p.y} r={30} color={AMBER} />;
      })()}

      {/* the long page: cut at a limit, then only what serves the goal */}
      {pageO > 0.01 && (() => {
        const u = smooth(pageU);
        const top = PTOP;
        const bot = lerp(PTOP + 80, PBOT, u);
        const fall = smooth(cut);
        return (
          <g opacity={pageO}>
            {/* kept part */}
            <rect x={PX} y={top} width={PW} height={Math.min(bot, CUT_Y) - top} rx={10} fill="#dfe5ec" />
            {[...Array(10)].map((_, k) => {
              const y = top + 22 + k * 13.5;
              if (y > Math.min(bot, CUT_Y) - 8) return null;
              const isKept = [1, 2, 5, 6].includes(k);
              const w = (0.6 + 0.35 * Math.abs(Math.sin(k * 7.3))) * (PW - 30);
              const hiU = clamp(hi * 1.4 - k * 0.06);
              return (
                <g key={k}>
                  {isKept && hiU > 0 && <rect x={PX + 12} y={y - 5} width={w * hiU + 6} height={13} rx={3} fill={GREEN_HI} opacity={0.75} />}
                  <rect x={PX + 15} y={y} width={w} height={4} rx={2} fill="#3b4652" opacity={isKept ? 0.9 : lerp(0.55, 0.18, hi)} />
                </g>
              );
            })}
            {/* the part beyond the limit falls away */}
            {bot > CUT_Y && (
              <g transform={`translate(${fall * 30},${fall * 260}) rotate(${fall * 12} ${PX + PW / 2} ${CUT_Y})`} opacity={1 - fall}>
                <rect x={PX} y={CUT_Y} width={PW} height={bot - CUT_Y} rx={10} fill="#cfd6de" />
                {[...Array(Math.max(0, Math.floor((bot - CUT_Y - 20) / 13.5)))].map((_, k) => (
                  <rect key={k} x={PX + 15} y={CUT_Y + 18 + k * 13.5} width={(0.55 + 0.4 * Math.abs(Math.sin(k * 3.1))) * (PW - 30)} height={4} rx={2} fill="#3b4652" opacity={0.5} />
                ))}
              </g>
            )}
            {cut > 0.01 && cut < 0.999 && <line x1={PX - 20} y1={CUT_Y} x2={PX + PW + 10} y2={CUT_Y} stroke={ROSE} strokeWidth={3} strokeDasharray="10 6" />}
            <T x={PX - 18} y={70} size={28} anchor="end" color={INK} o={clamp(pageU * 2) * (1 - clamp(hi * 3))}>long page</T>
            <T x={PX - 18} y={CUT_Y + 10} size={28} anchor="end" color={ROSE} o={clamp(cut * 3) * (1 - clamp(hi * 3))}>cut at a limit</T>
            <T x={PX - 18} y={100} size={26} anchor="end" color={GREEN_HI} o={clamp(hi * 3)}>extractor keeps</T>
            <T x={PX - 18} y={132} size={26} anchor="end" color={GREEN_HI} o={clamp(hi * 3)}>what serves the goal</T>
          </g>
        );
      })()}
      {/* the kept lines fly to the tape as the next card */}
      {extract > 0.01 && extract < 0.999 && (() => {
        const target = place(5);
        const u = smooth(extract);
        const x = lerp(PX, target.x, u), y = lerp(PTOP + 30, target.y, u);
        const w = lerp(PW, target.w, u), h = lerp(70, target.h, u);
        return <Card id={ID} x={x} y={y} w={w} h={h} tint="green" o={1} />;
      })()}

      {/* the next query changes because of the new evidence */}
      {g(scene.change) > 0.01 && comp < 0.99 && (() => {
        const a = place(5), b = place(6);
        const u = g(scene.change);
        return (
          <g opacity={(1 - comp) * clamp(u * 2)}>
            <path d={`M${a.x + a.w / 2},${a.y + 4} C${a.x + a.w / 2},${a.y - 60} ${b.x + b.w / 2},${b.y - 60} ${b.x + b.w / 2},${b.y + 4}`} fill="none" stroke={GREEN_HI} strokeWidth={3}
              strokeDasharray="400" strokeDashoffset={400 * (1 - u)} />
            <T x={(a.x + b.x + b.w) / 2} y={a.y - 62} size={26} anchor="middle" color={GREEN_HI} o={clamp(u * 2)}>new query</T>
          </g>
        );
      })()}

      {/* 600 rounds, the model's limit, no check */}
      {g(scene.rounds) > 0.01 && (
        <g opacity={clamp(g(scene.rounds)) * (1 - reset)}>
          <T x={X0} y={196} size={110} color={INK} weight={800}>600</T>
          <T x={X0 + 236} y={150} size={28} color={INK} weight={600}>rounds</T>
          <T x={X0 + 236} y={186} size={28} color={DIM} weight={500}>at most</T>
        </g>
      )}
      {g(scene.limit) > 0.01 && (
        <g opacity={1 - reset}>
          <line x1={LIMIT_X} y1={lerp(MID, 250, g(scene.limit))} x2={LIMIT_X} y2={lerp(MID, 420, g(scene.limit))} stroke={ROSE} strokeWidth={4} strokeDasharray="12 8" />
          <T x={LIMIT_X - 14} y={270} size={28} color={ROSE} weight={700} anchor="end" o={g(scene.limit)}>model's limit</T>
          <T x={LIMIT_X} y={456} size={22} color={DIM} weight={500} anchor="middle" o={g(scene.limit)}>paper's limit: 128K tokens</T>
        </g>
      )}
      {g(scene.noCheck) > 0.01 && (
        <g opacity={g(scene.noCheck) * (1 - reset)}>
          <T x={LIMIT_X - 14} y={236} size={28} color={ROSE} weight={700} anchor="end">no check in the runner</T>
          <Cross x={LIMIT_X - 360} y={226} s={0.85} />
        </g>
      )}
      {g(scene.fail) > 0.01 && (() => {
        const xEnd = X0 + (N_ALL - 1) * SP + SW;
        const u = g(scene.fail);
        return (
          <g opacity={clamp(u) * (1 - reset)}>
            <T x={(LIMIT_X + xEnd) / 2} y={MID + 78} size={34} color={ROSE} weight={800} anchor="middle">run fails</T>
          </g>
        );
      })()}

      {/* the final reply: no tool call; hidden thinking stripped; plain text answer */}
      {finO > 0.01 && (() => {
        const start = place(N_RUN - 1);
        const x = lerp(start.x, fx, finU), y = lerp(start.y, fy, finU);
        const w = lerp(start.w, fw, finU), h = lerp(start.h, fh, finU);
        const detail = clamp((finU - 0.6) / 0.4) * (1 - ringU);
        const st = smooth(strip);
        const green = smooth(ret);
        return (
          <g>
            {green > 0.01 && <Glow x={x + w / 2} y={y + h / 2} r={w * 0.62} color={GREEN_HI} o={green * 0.6} />}
            <Card id={ID} x={x} y={y} w={w} h={h} tint={green > 0.5 ? 'green' : 'slate'} o={finO} rim={mix(SLATE_HI, GREEN_HI, green)}>
              {detail > 0.01 && (
                <g opacity={detail}>
                  <T x={x + 18} y={y + 34} size={20} color={DIM}>model</T>
                  <T x={x + w - 18} y={y + 34} size={22} color={AMBER} anchor="end" o={1 - green}>no tool call</T>
                </g>
              )}
              <Lines x={x + 22} y={y + lerp(150, 34, ringU)} w={w - 44} n={6} gap={lerp(16, 15, ringU)} color={green > 0.5 ? '#d9f7d9' : '#c7d0da'} o={0.6 * clamp((finU - 0.6) / 0.4)} />
            </Card>
            {/* the hidden thinking block, cut off and falling */}
            {detail > 0.01 && (
              <g opacity={detail * (1 - st)} transform={`translate(${st * 40},${st * 220}) rotate(${st * -14} ${x + w / 2} ${y + 90})`}>
                <rect x={x + 16} y={y + 52} width={w - 32} height={72} rx={8} fill="#2a1a20" stroke={ROSE} strokeWidth={2} strokeDasharray="6 5" />
                <T x={x + w / 2} y={y + 98} size={22} anchor="middle" family={MONO} color={ROSE}>{'<think> … </think>'}</T>
              </g>
            )}
            {st > 0.05 && st < 0.999 && <line x1={x - 10} y1={y + 132} x2={x + w + 10} y2={y + 132} stroke={ROSE} strokeWidth={3} strokeDasharray="10 6" opacity={1 - st} />}
            <T x={x + w / 2} y={y - 22} size={28} anchor="middle" color={ROSE} weight={700} o={detail * clamp(st * 3) * (1 - green)}>{'<think> removed'}</T>
            {green > 0.01 && (
              <T x={x + w / 2} y={y - 22 + ringU * (h + 70)} size={30} anchor="middle" color={GREEN_HI} weight={800} o={green}>final answer</T>
            )}
          </g>
        );
      })()}

      {/* the loop's four marks */}
      {ringU > 0.01 && (() => {
        const words = ['act', 'observe', 'append', 'repeat'];
        const pos = [[RING.x, RING.y - 92], [RING.x + 96, RING.y + 10], [RING.x, RING.y + 112], [RING.x - 96, RING.y + 10]];
        const orbit = -Math.PI / 2 + (marks / 4) * Math.PI * 2;
        return (
          <g opacity={ringU}>
            {words.map((w, k) => {
              const lit = clamp(marks - k);
              return <T key={k} x={pos[k][0]} y={pos[k][1]} size={30} anchor="middle" weight={700} color={mix('#6b7b8c', INK, lit)} o={0.35 + 0.65 * lit}>{w}</T>;
            })}
            {marks > 0.01 && (
              <g>
                <Glow x={RING.x + Math.cos(orbit) * RING.r} y={RING.y + Math.sin(orbit) * RING.r} r={40} color={AMBER} />
                <circle cx={RING.x + Math.cos(orbit) * RING.r} cy={RING.y + Math.sin(orbit) * RING.r} r={9} fill={AMBER} />
              </g>
            )}
            <path d={`M${RING.x + RING.r + 46},${RING.y} L${afterRing.x - 16},${RING.y} m-12,-10 l12,10 l-12,10`} fill="none" stroke={GREEN_HI} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
          </g>
        );
      })()}

      {/* paper-only tools */}
      <PaperOnly x={930} y={150} w={290} h={120} name="update_context" o={clamp(paper)} />
      <PaperOnly x={930} y={320} w={290} h={120} name="finish" o={clamp(paper - 1)} />
    </Camera>
  );
}
export const vizScene = () => scene;
