// The Runtime Controller, chapter 2: the Evidence Packet fills row by row, every claim tied by a thread to its Worker turn
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Backlight,
  Block,
  C,
  Card,
  CastDefs,
  Check,
  Cross,
  FONT,
  Folder,
  Label,
  MONO,
  Padlock,
  Pencil,
  Seat,
  Stamp,
  Tag,
  clamp,
  lerp,
  mix,
  span,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'looparena-runtime-controller-2';

// ---------------------------------------------------------------- geometry
const COL = { x: 60, w: 110, top: 94, h: 28, pitch: 33, n: 12 };
const SHOWN = [1, 3, 7, 12];
const blockY = (i: number) => COL.top + i * COL.pitch; // i = 0 is T1
const blockMid = (t: number) => blockY(t - 1) + COL.h / 2;
const COPY_X = 205;

const CW = 620;
const ROW0 = 78;
const ROWP = 42;
const rowTop = (i: number) => ROW0 + i * ROWP;
const ROWS = [
  { name: 'task', words: 'what was asked' },
  { name: 'state', words: 'what is done' },
  { name: 'evidence', words: 'what was checked' },
  { name: 'doubt', words: 'what is open' },
];
// example citations: [turn, row]
const CHIPS = [
  { t: 7, row: 1 },
  { t: 3, row: 2 },
  { t: 12, row: 3 },
];
const QUOTE_Y = 254;
const QUOTE_X = [84, 214, 344];
const FOOT_Y = 300;
const LEGAL_Y = 376;

// card placement: top-left and scale
const PLACE = {
  l0: { x: 480, y: 270, k: 0.7 },
  l1: { x: 840, y: 270, k: 0.64 },
  hero: { x: 330, y: 268, k: 1 },
  end: { x: 330, y: 268, k: 0.9 },
};

// ---------------------------------------------------------------- timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const place = tl.channel('place', PLACE.l0);
  const cardH = tl.channel('cardH', 160);
  const appear = tl.channel('appear', 0);
  tl.tween(appear, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // line 0: no hidden repo; visible evidence only
  const seat = tl.channel('seat', 0);
  tl.tween(seat, 1, { at: voice.on(0, 'Controller') - 0.1, dur: 0.6, ease: ease.pop });
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(0, 'second'), dur: 0.6, ease: ease.enter });
  const ghostX = tl.channel('ghostX', 0);
  tl.tween(ghostX, 1, { at: voice.on(0, 'repository') - 0.1, dur: 0.5, ease: ease.draw });
  const visible = tl.channel('visible', 0);
  tl.tween(visible, 1, { at: voice.on(0, 'built'), dur: 0.5, ease: ease.pop });
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: voice.on(0, 'visible'), dur: 0.9, ease: ease.draw });
  const l0 = tl.channel('l0', 1);
  tl.tween(l0, 0, { at: voice.end(0) + 0.3, dur: 0.7, ease: ease.move });

  // line 1: the temporary copy; the original is locked
  tl.tween(place, PLACE.l1, { at: voice.end(0) + 0.3, dur: 1.0, ease: ease.move });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: voice.on(1, 'temporary') - 0.1, dur: 1.0, ease: ease.move });
  const scribble = tl.channel('scribble', 0);
  tl.tween(scribble, 1, { at: voice.on(1, 'copy'), dur: 2.4, ease: ease.linear });
  const swing = tl.channel('swing', 0);
  tl.tween(swing, 1, { at: voice.on(1, 'reporting'), dur: 0.7, ease: ease.move });
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(1, 'rewrite') - 0.1, dur: 0.8, ease: ease.pop });
  const lock = tl.channel('lock', 0);
  tl.tween(lock, 1, { at: voice.on(1, 'cannot') - 0.1, dur: 0.5, ease: ease.pop });
  const orig = tl.channel('orig', 0);
  tl.tween(orig, 1, { at: voice.on(1, 'persistent') - 0.15, dur: 0.5, ease: ease.enter });
  const l1 = tl.channel('l1', 1);
  tl.tween(l1, 0, { at: voice.end(1) + 0.4, dur: 0.7, ease: ease.move });

  // line 2: the card becomes the hero; four report parts
  tl.tween(place, PLACE.hero, { at: voice.on(2, 'four') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cardH, 250, { at: voice.on(2, 'four') - 0.3, dur: 1.2, ease: ease.move });
  const rowsOn = [voice.on(2, 'task'), voice.on(2, 'current'), voice.on(2, 'verification'), voice.on(2, 'unresolved')].map((at, i) => {
    const c = tl.channel(`row${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.5, ease: ease.enter });
    return c;
  });

  const plain = tl.channel('plain', 1);
  tl.tween(plain, 0, { at: voice.end(2) + 0.4, dur: 0.7, ease: ease.move });

  // line 3: chips cite Worker turns; a scan numbers them in first-appearance order
  const chips = tl.channel('chips', 0);
  tl.tween(chips, 1, { at: voice.on(3, 'cite'), dur: 1.0, ease: ease.linear });
  const threads = tl.channel('threads', 0);
  tl.tween(threads, 1, { at: voice.on(3, 'cite') + 0.2, dur: 1.4, ease: ease.draw });
  const exTag = tl.channel('exTag', 0);
  tl.tween(exTag, 1, { at: voice.on(3, 'cite'), dur: 0.5, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'scans'), dur: 1.9, ease: ease.linear });
  const nums = tl.channel('nums', 1);
  tl.tween(nums, 0, { at: voice.end(3) + 0.5, dur: 0.6, ease: ease.move });

  // line 4: T99 finds nothing, is rejected, and is not guessed
  const bad = tl.channel('bad', 0);
  tl.tween(bad, 1, { at: voice.on(4, 'unknown') - 0.1, dur: 0.4, ease: ease.pop });
  const search = tl.channel('search', 0);
  tl.tween(search, 1, { at: voice.on(4, 'unknown') + 0.1, dur: 1.0, ease: ease.move });
  const reject = tl.channel('reject', 0);
  tl.tween(reject, 1, { at: voice.on(4, 'rejected'), dur: 0.5, ease: ease.pop });
  const shake = tl.channel('shake', 0);
  tl.tween(shake, 1, { at: voice.on(4, 'rejected'), dur: 0.6, ease: ease.linear });
  const guess = tl.channel('guess', 0);
  tl.tween(guess, 1, { at: voice.on(4, 'does'), dur: 0.5, ease: ease.draw });
  const guessX = tl.channel('guessX', 0);
  tl.tween(guessX, 1, { at: voice.on(4, 'guess'), dur: 0.45, ease: ease.draw });
  const l4 = tl.channel('l4', 1);
  tl.tween(l4, 0, { at: voice.end(4) + 0.3, dur: 0.7, ease: ease.move });

  // line 5: whole turns lifted into quotes
  tl.tween(cardH, 300, { at: voice.on(5, 'lift') - 0.4, dur: 0.6, ease: ease.move });
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(5, 'lift'), dur: 1.8, ease: ease.move });
  const asIs = tl.channel('asIs', 0);
  tl.tween(asIs, 1, { at: voice.on(5, 'without'), dur: 0.5, ease: ease.enter });
  tl.tween(asIs, 0, { at: voice.end(5) + 0.4, dur: 0.6, ease: ease.move });

  // line 6: footer cells
  tl.tween(cardH, 368, { at: voice.on(6, 'previous') - 0.4, dur: 0.6, ease: ease.move });
  const foot = [voice.on(6, 'previous'), voice.on(6, 'round'), voice.on(6, 'how many')].map((at, i) => {
    const c = tl.channel(`foot${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.5, ease: ease.pop });
    return c;
  });
  const exVals = tl.channel('exVals', 0);
  tl.tween(exVals, 1, { at: voice.on(6, 'previous') - 0.05, dur: 0.4, ease: ease.enter });

  // line 7: legal decisions stamped; whole structure validated
  tl.tween(cardH, 436, { at: voice.on(7, 'only') - 0.3, dur: 0.6, ease: ease.move });
  const legal = tl.channel('legal', 0);
  tl.tween(legal, 1, { at: voice.on(7, 'legal') - 0.1, dur: 0.4, ease: ease.enter });
  const stamps = [voice.on(7, 'advance'), voice.on(7, 'verify'), voice.on(7, 'stop')].map((at, i) => {
    const c = tl.channel(`stamp${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.4, ease: ease.pop });
    return c;
  });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: voice.on(7, 'validates'), dur: 1.0, ease: ease.draw });
  const valid = tl.channel('valid', 0);
  tl.tween(valid, 1, { at: voice.on(7, 'complete'), dur: 0.6, ease: ease.draw });
  tl.tween(valid, 0, { at: voice.end(7) + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(frame, 0, { at: voice.end(7) + 0.5, dur: 0.6, ease: ease.move });

  // line 8: compact, read only, traceable; the threads light
  tl.tween(place, PLACE.end, { at: voice.at(8), dur: 1.0, ease: ease.move });
  const fold = tl.channel('fold', 0);
  const foldR = tl.channel('foldR', 0);
  tl.tween(foldR, 1, { at: voice.end(3) + 0.5, dur: 0.8, ease: ease.move });
  const foldQ = tl.channel('foldQ', 0);
  tl.tween(foldQ, 1, { at: voice.at(6) + 0.1, dur: 0.8, ease: ease.move });
  const foldF = tl.channel('foldF', 0);
  tl.tween(foldF, 1, { at: voice.at(7) + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fold, 1, { at: voice.on(8, 'compact') - 0.2, dur: 0.9, ease: ease.move });
  const words = [voice.on(8, 'compact'), voice.on(8, 'read'), voice.on(8, 'traceable')].map((at, i) => {
    const c = tl.channel(`word${i}`, 0);
    tl.tween(c, 1, { at: at - 0.05, dur: 0.5, ease: ease.enter });
    return c;
  });
  const bright = tl.channel('bright', 0);
  tl.tween(bright, 1, { at: voice.on(8, 'claim'), dur: 0.9, ease: ease.enter });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(8, 'attached'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, place, cardH, appear, seat, ghost, ghostX, visible, feed, l0, copy, scribble, swing, bounce, lock, orig, l1,
    rowsOn, plain, chips, threads, exTag, scan, bad, search, reject, shake, guess, guessX, l4, lift, asIs, foot, exVals, legal,
    stamps, frame, valid, words, bright, note, fold, nums, foldR, foldQ, foldF,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------- render
interface Place {
  x: number;
  y: number;
  k: number;
}

function threadPath(x0: number, y0: number, x1: number, y1: number) {
  const mx = (x0 + x1) / 2;
  return `M${x0.toFixed(1)},${y0.toFixed(1)} C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
}

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const pl = s.get(scene.place) as Place;
  const H = n(scene.cardH);
  const bob = Math.sin(life * 0.9) * 3;
  const shakeP = n(scene.shake);
  const shakeX = shakeP > 0 && shakeP < 1 ? Math.sin(shakeP * Math.PI * 8) * 12 * (1 - shakeP) : 0;
  const top = Math.max(44, pl.y - (H * pl.k) / 2);
  const toStage = (cx: number, cy: number) => ({ x: pl.x + shakeX + cx * pl.k, y: top + bob + cy * pl.k });

  const l0 = n(scene.l0);
  const l1 = n(scene.l1);
  const l4 = n(scene.l4);
  const chips = n(scene.chips);
  const threads = n(scene.threads);
  const scan = n(scene.scan);
  const bright = n(scene.bright);
  const lift = n(scene.lift);
  const copy = n(scene.copy) * l1;
  const reject = n(scene.reject);
  const fold = n(scene.fold);
  const tx = 1 - fold;
  const fR = n(scene.foldR);
  const fQ = n(scene.foldQ);
  const fF = n(scene.foldF);
  const Bar = ({ x, y, w, f }: { x: number; y: number; w: number; f: number }) => (f > 0 ? <rect x={x} y={y - 12} width={w} height={9} rx={4.5} fill="#8c7d5c" opacity={0.5 * f} /> : null);

  // which Worker blocks are being pointed at
  const citedGlow = (t: number) => {
    const i = CHIPS.findIndex((c) => c.t === t);
    if (i < 0) return 0;
    return stag(threads, i, 3, 1) * (0.6 + 0.4 * bright);
  };

  // scan bar position, in card y
  const scanY = lerp(rowTop(0) - 6, rowTop(3) + 42, scan);
  const scanned = (row: number) => scan > 0 && scanY > rowTop(row) + 18;

  // the T99 thread end, searching down the column
  const search = n(scene.search);
  const badChip = toStage(14, rowTop(0) + 3 + 15);
  const searchEnd = { x: COL.x + COL.w + 14, y: lerp(blockMid(1), blockY(11) + COL.h + 14, search) };

  // pencil: scribbles on the copy, then swings at the original and bounces off
  const swing = n(scene.swing);
  const bounce = n(scene.bounce);
  const scr = n(scene.scribble);
  const pencilOnCopy = { x: COPY_X + 70 + Math.sin(scr * 40) * 18, y: blockY(5) + Math.cos(scr * 31) * 30 };
  const pencilAtLock = { x: COL.x + 150, y: 74 };
  const back = Math.sin(clamp(bounce) * Math.PI) * 1;
  const pencil = {
    x: lerp(pencilOnCopy.x, pencilAtLock.x, swing) + back * 40,
    y: lerp(pencilOnCopy.y, pencilAtLock.y, swing) - back * 14,
    rot: lerp(30, 50, swing) + back * 30,
  };

  return (
    <g>
      <CastDefs id={ID} />
      <Backlight id={ID} x={640} y={290} r={520} />

      {/* the Worker column, the source of every quote */}
      <Label x={COL.x} y={74} text="Worker" size={32} color={C.workerHi} opacity={n(scene.appear)} />
      {Array.from({ length: COL.n }, (_, i) => {
        const t = i + 1;
        const g = citedGlow(t);
        const a = stag(n(scene.appear), i, COL.n, 4);
        return (
          <Block
            key={t}
            id={ID}
            seed={t}
            x={COL.x}
            y={blockY(i)}
            w={COL.w}
            h={COL.h}
            label={SHOWN.includes(t) || (t === 9 && n(scene.guess) * l4 > 0) ? `T${t}` : undefined}
            hi={g}
            glow={g}
            stroke={g > 0.05 ? mix(C.workerHi, C.cream, g) : undefined}
            opacity={a}
          />
        );
      })}
      <Padlock x={COL.x + 130} y={62} s={0.9 + 0.2 * Math.sin(clamp(bounce) * Math.PI)} opacity={n(scene.lock)} />

      {/* line 0: visible evidence feeding the card */}
      {n(scene.feed) > 0 && l0 > 0 &&
        CHIPS.map((c, i) => {
          const to = toStage(0, 60 + i * 40);
          return (
            <path key={c.t} d={threadPath(COL.x + COL.w, blockMid(c.t), to.x, to.y)} fill="none" stroke={C.workerHi} strokeWidth={2.5} opacity={0.7 * l0} pathLength={100} strokeDasharray={`${n(scene.feed) * 100} 100`} />
          );
        })}

      {/* line 1: the temporary copy */}
      {copy > 0 && (
        <g>
          {Array.from({ length: COL.n }, (_, i) => (
            <Block key={i} id={ID} seed={i + 1} x={lerp(COL.x, COPY_X, stag(n(scene.copy), COL.n - 1 - i, COL.n, 4))} y={blockY(i)} w={COL.w} h={COL.h} dashed opacity={copy} />
          ))}
          <Label x={COPY_X + COL.w / 2 + 14} y={76} text="Reporter" size={30} color={C.reporter} anchor="middle" opacity={copy} />
          <Stamp x={COPY_X + COL.w / 2} y={blockY(7)} text="temporary copy" color={C.reporter} p={copy} rot={-70} size={24} />
          <Pencil x={pencil.x} y={pencil.y} rot={pencil.rot} s={1.1} opacity={copy * clamp(scr * 8)} />
        </g>
      )}
      <Label x={345} y={150} text="original" size={30} color={C.goldText} opacity={n(scene.orig) * l1} />
      <Label x={345} y={188} text="stays untouched" size={30} color={C.goldText} opacity={n(scene.orig) * l1} />

      {/* line 0: the Controller and the repository it never sees */}
      {l0 > 0 && (
        <g opacity={l0}>
          <Seat id={ID} x={1130} y={120} r={42} s={n(scene.seat)} dial={Math.sin(life * 0.8) * 0.8} />
          <Label x={1062} y={132} text="Controller" size={30} color={C.goldText} anchor="end" opacity={n(scene.seat)} />
          <g opacity={n(scene.ghost)}>
            <Folder id={ID} x={1110} y={330} s={1.1} opacity={0.55} />
            <Cross x={1110} y={332} r={48} p={n(scene.ghostX)} width={8} />
            <Label x={1110} y={418} text="no hidden copy" size={28} color={C.bad} anchor="middle" opacity={n(scene.ghostX)} />
            <Label x={1110} y={452} text="of the repo" size={28} color={C.bad} anchor="middle" opacity={n(scene.ghostX)} />
          </g>
        </g>
      )}

      {/* threads from chips to their Worker turns (behind the card) */}
      {threads > 0 &&
        CHIPS.map((c, i) => {
          const p = stag(threads, i, 3, 1);
          const from = toStage(14, rowTop(c.row) + 18);
          const d = threadPath(from.x, from.y, COL.x + COL.w + 2, blockMid(c.t));
          return (
            <g key={c.t}>
              <path d={d} fill="none" stroke={C.workerHi} strokeWidth={2.5 + 2 * bright} opacity={0.55 + 0.45 * bright} pathLength={100} strokeDasharray={`${p * 100} 100`} />
              {bright > 0 &&
                [0, 1, 2].map((k) => {
                  const u = (life * 0.35 + k / 3 + i * 0.13) % 1;
                  const x = lerp(from.x, COL.x + COL.w, u);
                  const tt = (x - from.x) / (COL.x + COL.w - from.x);
                  const sm = tt * tt * (3 - 2 * tt);
                  const y = lerp(from.y, blockMid(c.t), sm);
                  return <circle key={k} cx={x} cy={y} r={4} fill="#fff" opacity={bright * 0.9} />;
                })}
            </g>
          );
        })}
      {n(scene.bad) > 0 && l4 > 0 && (
        <g opacity={l4}>
          <path d={threadPath(badChip.x, badChip.y, searchEnd.x, searchEnd.y)} fill="none" stroke={mix(C.workerHi, C.bad, reject)} strokeWidth={3} strokeDasharray={reject > 0 ? '8 6' : undefined} />
          <circle cx={searchEnd.x} cy={searchEnd.y} r={6} fill={mix(C.workerHi, C.bad, reject)} />
          {/* the guess it does not make */}
          {n(scene.guess) > 0 && (
            <g>
              <path d={`M${searchEnd.x + 6},${searchEnd.y - 8} Q${searchEnd.x + 60},${blockMid(9) + 40} ${COL.x + COL.w + 8},${blockMid(9)}`} fill="none" stroke={C.muted} strokeWidth={3} strokeDasharray="6 6" pathLength={100} opacity={0.9} />
              <path d={`M${COL.x + COL.w + 8},${blockMid(9)} l14,-8 l-2,14 z`} fill={C.muted} opacity={n(scene.guess)} />
              <Cross x={searchEnd.x + 44} y={blockMid(9) + 46} r={18} p={n(scene.guessX)} width={6} />
            </g>
          )}
        </g>
      )}

      {/* the Evidence Packet */}
      <g transform={`translate(${pl.x + shakeX} ${top + bob}) scale(${pl.k})`}>
        <Card id={ID} x={0} y={0} w={CW} h={H} opacity={n(scene.appear)} frame={n(scene.frame)}>
          <text x={28} y={50} fontSize={32} fontWeight={850} fill={C.ink} fontFamily={FONT}>
            Evidence Packet
          </text>
          <rect x={24} y={64} width={CW - 70} height={2.5} fill={C.ink} opacity={0.3} />

          {/* four report parts */}
          {ROWS.map((r, i) => {
            const on = n(scene.rowsOn[i]);
            if (on <= 0) return null;
            const y = rowTop(i);
            return (
              <g key={r.name} opacity={on} transform={`translate(${(1 - on) * 16} 0)`}>
                <rect x={10} y={y} width={CW - 20} height={36} rx={8} fill={C.reporter} opacity={0.12 * (1 - span(on, 0.6, 1)) + 0.06} />
                <circle cx={94} cy={y + 18} r={5} fill={C.reporter} />
                <text x={108} y={y + 27} fontSize={27} fontWeight={800} fill={C.ink} fontFamily={FONT} opacity={1 - fR}>
                  {r.name}
                </text>
                <Bar x={108} y={y + 27} w={[230, 190, 260, 170][i]} f={fR} />
                <text x={250} y={y + 27} fontSize={25} fontWeight={500} fill="#6e5d3c" fontFamily={FONT} opacity={n(scene.plain)}>
                  {r.words}
                </text>
              </g>
            );
          })}

          {/* citation chips */}
          {CHIPS.map((c, i) => {
            const a = stag(chips, i, 3, 1);
            if (a <= 0) return null;
            const y = rowTop(c.row) + 3;
            const num = scanned(c.row) ? 1 : 0;
            return (
              <g key={c.t} transform={`translate(14 ${y}) scale(${0.6 + 0.4 * a})`} opacity={clamp(a * 2)}>
                <rect x={0} y={0} width={62} height={30} rx={8} fill={C.worker} stroke="#2a3a5c" strokeWidth={1.5} />
                <text x={31} y={22} textAnchor="middle" fontSize={21} fontWeight={800} fill="#fff" fontFamily={MONO}>
                  T{c.t}
                </text>
                {num > 0 && n(scene.nums) > 0 && (
                  <g transform="translate(60 0)" opacity={n(scene.nums)}>
                    <circle r={14} fill={C.goldHi} stroke="#7a5600" strokeWidth={1.5} />
                    <text y={7} textAnchor="middle" fontSize={20} fontWeight={900} fill="#2a1d00" fontFamily={FONT}>
                      {i + 1}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {n(scene.bad) > 0 && l4 > 0 && (
            <g transform={`translate(14 ${rowTop(0) + 3})`} opacity={l4 * n(scene.bad)}>
              <rect x={0} y={0} width={62} height={30} rx={8} fill={mix(C.worker, C.bad, reject)} />
              <text x={31} y={22} textAnchor="middle" fontSize={21} fontWeight={800} fill="#fff" fontFamily={MONO}>
                T99
              </text>
            </g>
          )}
          {scan > 0 && scan < 1 && (
            <g>
              <rect x={6} y={scanY - 2} width={CW - 12} height={4} rx={2} fill={C.goldHi} />
              <rect x={6} y={scanY - 14} width={CW - 12} height={14} fill={C.goldHi} opacity={0.18} />
            </g>
          )}

          {/* quoted Worker turns, same size and text as in the column */}
          {lift >= 1 &&
            CHIPS.map((c, i) => <Block key={c.t} id={ID} seed={c.t} x={QUOTE_X[i]} y={QUOTE_Y} w={COL.w} h={COL.h} label={fQ < 0.5 ? `T${c.t}` : undefined} hi={1} />)}

          {/* footer: previous action, round, responses left */}
          {n(scene.foot[0]) > 0 && (
            <g>
              <rect x={10} y={FOOT_Y} width={CW - 20} height={62} rx={8} fill="#e3d4ae" opacity={0.7} />
              <Bar x={24} y={FOOT_Y + 38} w={150} f={fF} />
              <Bar x={214} y={FOOT_Y + 38} w={70} f={fF} />
              <Bar x={330} y={FOOT_Y + 38} w={220} f={fF} />
              <g opacity={n(scene.foot[0]) * (1 - fF)}>
                <text x={24} y={FOOT_Y + 24} fontSize={20} fontWeight={700} fill="#6e5d3c" fontFamily={FONT}>
                  previous action
                </text>
                <rect x={24} y={FOOT_Y + 31} width={118} height={26} rx={13} fill={C.violet} />
                <text x={83} y={FOOT_Y + 51} textAnchor="middle" fontSize={20} fontWeight={800} fill="#fff" fontFamily={FONT}>
                  advance
                </text>
              </g>
              <g opacity={n(scene.foot[1]) * (1 - fF)}>
                <text x={214} y={FOOT_Y + 24} fontSize={20} fontWeight={700} fill="#6e5d3c" fontFamily={FONT}>
                  round
                </text>
                <text x={214} y={FOOT_Y + 57} fontSize={32} fontWeight={900} fill={C.ink} fontFamily={FONT}>
                  3
                </text>
              </g>
              <g opacity={n(scene.foot[2]) * (1 - fF)}>
                <text x={330} y={FOOT_Y + 24} fontSize={20} fontWeight={700} fill="#6e5d3c" fontFamily={FONT}>
                  Worker responses left
                </text>
                <text x={330} y={FOOT_Y + 57} fontSize={32} fontWeight={900} fill="#3d5a8c" fontFamily={FONT}>
                  41
                </text>
              </g>
            </g>
          )}

          {/* legal decisions */}
          {n(scene.legal) > 0 && (
            <g>
              <text x={24} y={LEGAL_Y + 33} fontSize={24} fontWeight={800} fill={C.ink} fontFamily={FONT} opacity={n(scene.legal) * tx}>
                legal:
              </text>
              {['advance', 'verify', 'stop'].map((w, i) => {
                const p = n(scene.stamps[i]);
                if (p <= 0) return null;
                const x = 110 + i * 150 + 64;
                const k = 1 + 0.5 * (1 - p);
                return (
                  <g key={w} transform={`translate(${x} ${LEGAL_Y + 24}) rotate(${-4 + i * 3}) scale(${k})`} opacity={clamp(p * 1.5) * tx}>
                    <rect x={-64} y={-20} width={128} height={40} rx={8} fill="none" stroke={C.violet} strokeWidth={3.5} />
                    <text y={9} textAnchor="middle" fontSize={24} fontWeight={900} fill="#5d43b5" fontFamily={FONT} opacity={tx}>
                      {w}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
        </Card>
      </g>

      {/* whole Worker turns flying into the card */}
      {lift > 0 && lift < 1 &&
        CHIPS.map((c, i) => {
          const u = clamp(lift * 1.4 - i * 0.2);
          const to = toStage(QUOTE_X[i], QUOTE_Y);
          const x = lerp(COL.x, to.x, u);
          const y = lerp(blockY(c.t - 1), to.y, u) - Math.sin(u * Math.PI) * 50;
          const k = lerp(1, pl.k, u);
          return <Block key={c.t} id={ID} seed={c.t} x={x} y={y} w={COL.w * k} h={COL.h * k} label={`T${c.t}`} hi={1} stroke={C.cream} />;
        })}

      {/* right side: names and verdicts */}
      <Tag x={1240} y={60} text={n(scene.exVals) > 0.5 && fF < 0.5 ? 'labels and values: an example' : 'turn labels: an example'} opacity={n(scene.exTag)} />
      <g opacity={n(scene.visible) * l0}>
        <rect x={PLACE.l0.x + 70} y={PLACE.l0.y + 96} width={300} height={46} rx={23} fill="#0d2f2c" stroke={C.reporter} strokeWidth={2.5} />
        <Label x={PLACE.l0.x + 220} y={PLACE.l0.y + 128} text="visible evidence only" size={26} color={C.reporter} anchor="middle" />
      </g>
      {l4 > 0 && (
        <g opacity={l4}>
          <Label x={980} y={150} text="T99:" size={30} color={C.bad} opacity={n(scene.bad)} />
          <Label x={980} y={188} text="no such turn" size={30} color={C.bad} opacity={n(scene.bad)} />
          <Stamp x={1090} y={270} text="rejected" color={C.bad} p={reject} rot={-10} size={34} />
          <Label x={980} y={360} text="never guessed" size={30} color={C.text} opacity={n(scene.guessX)} />
        </g>
      )}
      <Label x={980} y={300} text="whole turn," size={30} color={C.workerHi} opacity={n(scene.asIs)} />
      <Label x={980} y={338} text="quoted as written" size={30} color={C.workerHi} opacity={n(scene.asIs)} />
      {n(scene.valid) > 0 && (
        <g opacity={clamp(n(scene.valid) * 2)}>
          <Check x={1030} y={210} s={1.5} p={n(scene.valid)} width={10} />
          <Label x={980} y={290} text="structure valid" size={30} color={C.green} opacity={n(scene.valid)} />
        </g>
      )}
      {['compact', 'read only', 'traceable'].map((w, i) => (
        <Label key={w} x={950} y={150 + i * 56} text={w} size={40} color={i === 2 ? C.goldText : C.text} weight={800} opacity={n(scene.words[i])} />
      ))}
    </g>
  );
}

export const vizScene = () => scene;
