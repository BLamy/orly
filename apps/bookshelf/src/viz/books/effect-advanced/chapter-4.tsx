// Effect, chapter 4: two big account cells with version badges and a cream journal beside them. The journal fills in
// pencil while the cells stay put, a version check commits all or nothing, a race throws the journal away, and a
// sleeping fiber wakes only when something it read changes.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  Fiber,
  GREEN,
  Glow,
  INK,
  Label,
  PENCIL,
  PURPLE,
  PURPLE_DEEP,
  PURPLE_LIT,
  Padlock,
  PauseBadge,
  RED,
  SOFT,
  Struck,
  Tile,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  span,
  vis,
} from './cast';
import { colors } from '../../core';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'effect-advanced-4';
const D = voice.duration;
const hand = colors.font.math;
const INKC = '#1f2a4d';

// ── the cells ──
const CX = 300;
const CW = 300;
const CH = 150;
const CY = [190, 410];
const NAMES = ['checking', 'savings'];
/** what each cell shows at each step (a step channel moves between them, flipping) */
const VALS = [
  [100, 90, 100, 90],
  [20, 25, 35],
];
const VERS = [
  [1, 1, 1, 2],
  [1, 2, 3],
];
/** what the first run's writes would make the cells, shown only as pending (they never land) */
const PENDING = ['$90', '$30'];
const GHOST_X = 528;

// ── the journal ──
const J = { x0: 760, x1: 1200, y0: 120, y1: 480 };
const rowY = (i: number) => J.y0 + 112 + i * 62;
const RUN1 = ['read checking v1 → 100', 'read savings v1 → 20', 'write checking ← 90', 'write savings ← 30'];
const RUN2 = ['read checking v1 → 100', 'read savings v2 → 25', 'write checking ← 90', 'write savings ← 35'];

// ── the transactional queue (lines 9–10) ──
const Q = { x: 960, y: 262 };
const QSLOT = (p: number) => Q.x + 135 - p * 90;

// ── the family (line 11) ──
const FAM = [
  { name: 'TxQueue', x: 280, y: 150 },
  { name: 'TxPubSub', x: 1000, y: 150 },
  { name: 'TxChunk', x: 1000, y: 450 },
  { name: 'TxSemaphore', x: 280, y: 450 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const step = [tl.channel('stepC', 0), tl.channel('stepS', 0)];
  const flipTo = (cell: number, to: number, at: number, dur = 0.6) => tl.tween(step[cell], to, { at, dur, ease: ease.move });

  // line 0: two writes, a peek, locks, a boundary
  const coin = tl.channel('coin', 0); // 0 in checking, 1 hovering between, 0 again
  tl.tween(coin, 1, { at: voice.on(0, 'money') - 0.1, dur: 1.6, ease: ease.move });
  flipTo(0, 1, voice.on(0, 'two writes'));
  const example = vis(tl, 'example', voice.on(0, 'money'), voice.on(0, 'Locks') - 0.2);
  const eye = vis(tl, 'eye', voice.on(0, 'peeks'), voice.on(0, 'Locks') - 0.55, 0.5, 0.4);
  const total = vis(tl, 'total', voice.on(0, 'vanished') - 0.1, voice.on(0, 'Locks') - 0.55, 0.4, 0.4);
  const lock0 = vis(tl, 'lock0', voice.on(0, 'Locks'), voice.at(1) - 0.1, 0.5, 0.6);
  const box = tl.channel('box', 0); // 1 around the cells, 2 around cells and journal
  tl.tween(box, 1, { at: voice.on(0, 'better'), dur: 0.8, ease: ease.move });
  tl.tween(coin, 0, { at: voice.end(0) + 0.1, dur: 0.8, ease: ease.move });
  flipTo(0, 2, voice.end(0) + 0.5);

  // line 1: TxRef, versions
  const txref = vis(tl, 'txref', voice.on(1, 'transactional'), voice.at(3) - 0.2);
  const badges = vis(tl, 'badges', voice.on(1, 'version'), undefined, 0.5);
  const counts = vis(tl, 'counts', voice.on(1, 'counts'), voice.at(2) + 0.6);

  // line 2: a journal, no lock, the boundary
  const journal = tl.channel('journal', 0);
  tl.tween(journal, 1, { at: voice.on(2, 'opens') - 0.2, dur: 1.1, ease: ease.move });
  const fiberA = vis(tl, 'fiberA', voice.on(2, 'fiber'), voice.at(9), 0.5, 0.6);
  const noLock = vis(tl, 'noLock', voice.on(2, 'Nothing'), voice.on(2, 'instead') + 0.6, 0.4, 0.5);
  const noLockX = tl.channel('noLockX', 0);
  tl.tween(noLockX, 1, { at: voice.on(2, 'locks') - 0.1, dur: 0.4, ease: ease.move });
  const privateL = vis(tl, 'privateL', voice.on(2, 'private'), voice.at(3) + 0.4, 0.5, 0.6);
  const arrows = tl.channel('arrows', 0);
  tl.tween(arrows, 1, { at: voice.on(2, 'every read'), dur: 0.9, ease: ease.draw });
  tl.tween(arrows, 2, { at: voice.at(3) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(box, 2, { at: voice.on(2, 'inside'), dur: 0.9, ease: ease.move });
  tl.tween(box, 3, { at: voice.at(3) + 0.3, dur: 0.6, ease: ease.move });

  // journal rows: written (0..1), inked (0 pencil .. 1 ink)
  const rows = [0, 1, 2, 3].map((i) => tl.channel(`row${i}`, 0));
  const inked = [2, 3].map((i) => tl.channel(`ink${i}`, 0));
  const run = tl.channel('run', 1); // which run's text
  const write = (i: number, at: number, dur = 0.9) => tl.tween(rows[i], 1, { at, dur, ease: ease.linear });

  // line 3: reads
  write(0, voice.on(3, 'checking'), 1.1);
  write(1, voice.on(3, 'savings'), 1.0);
  const bet = vis(tl, 'bet', voice.on(3, 'bet'), voice.at(4), 0.5, 0.5);

  // line 4: writes in pencil; the cells don't move
  const pencil = vis(tl, 'pencil', voice.on(4, 'Writes'), voice.at(5), 0.4, 0.5);
  write(2, voice.on(4, 'ninety') - 0.25, 0.7);
  write(3, voice.on(4, 'thirty') - 0.2, 0.7);
  const still = [tl.channel('still0', 0), tl.channel('still1', 0)];
  tl.tween(still[0], 1, { at: voice.on(4, 'one hundred'), dur: 1.2, ease: ease.linear });
  tl.tween(still[1], 1, { at: voice.on(4, 'twenty'), dur: 1.2, ease: ease.linear });
  const outside = vis(tl, 'outside', voice.on(4, 'Nobody'), voice.at(5) - 0.1);

  // checks: per read row, 0 none, 1 ✓, -1 ✗
  const chk = [tl.channel('chk0', 0), tl.channel('chk1', 0)];
  const gate = tl.channel('gate', 0);

  // line 5: commit
  tl.tween(gate, 1, { at: voice.on(5, 'Commit'), dur: 0.6, ease: ease.enter });
  const current = vis(tl, 'current', voice.on(5, 'every reference'), voice.on(5, 'all#2') - 0.3);
  tl.tween(chk[0], 1, { at: voice.on(5, 'reference'), dur: 0.4, ease: ease.pop });
  tl.tween(chk[1], 1, { at: voice.on(5, 'version#2'), dur: 0.4, ease: ease.pop });
  const land = voice.on(5, 'land') - 0.1;
  tl.tween(inked[0], 1, { at: land, dur: 0.5, ease: ease.move });
  tl.tween(inked[1], 1, { at: land, dur: 0.5, ease: ease.move });
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: land, dur: 0.6, ease: ease.move });
  // the writes are only shown pending: the race comes first, and this commit never lands
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: land + 0.35, dur: 0.6, ease: ease.move });
  tl.tween(ghost, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const allNone = vis(tl, 'allNone', voice.on(5, 'all#2'), voice.at(6) - 0.1);

  // line 6: rewind, then fiber B
  const rw = voice.at(6);
  tl.tween(inked[0], 0, { at: rw, dur: 0.5, ease: ease.move });
  tl.tween(inked[1], 0, { at: rw, dur: 0.5, ease: ease.move });
  tl.tween(chk[0], 0, { at: rw, dur: 0.3, ease: ease.move });
  tl.tween(chk[1], 0, { at: rw, dur: 0.3, ease: ease.move });
  tl.tween(gate, 0, { at: rw, dur: 0.4, ease: ease.move });
  const fiberB = vis(tl, 'fiberB', voice.on(6, 'second fiber'), voice.at(7) + 1.0, 0.6, 0.6);
  const depCoin = tl.channel('depCoin', 0);
  tl.tween(depCoin, 1, { at: voice.on(6, 'deposits'), dur: 1.0, ease: ease.move });
  tl.tween(depCoin, 2, { at: voice.on(6, 'commits'), dur: 0.5, ease: ease.move }); // into the cell, as fiber B commits
  flipTo(1, 1, voice.on(6, 'commits') + 0.2);
  const ourV1 = tl.channel('ourV1', 0);
  tl.tween(ourV1, 1, { at: voice.on(6, 'version'), dur: 1.4, ease: ease.linear });

  // line 7: the bet fails, the journal is thrown away, run 2
  tl.tween(gate, 1, { at: voice.on(7, 'commit') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(chk[0], 1, { at: voice.on(7, 'its bet'), dur: 0.4, ease: ease.pop });
  tl.tween(chk[1], -1, { at: voice.on(7, 'fails'), dur: 0.4, ease: ease.pop });
  const moved = vis(tl, 'moved', voice.on(7, 'read savings'), voice.on(7, 'So') - 0.1);
  const crumple = tl.channel('crumple', 0);
  tl.tween(crumple, 1, { at: voice.on(7, 'thrown'), dur: 0.9, ease: ease.move });
  tl.set(run, 2, voice.on(7, 'thrown') + 0.95);
  rows.forEach((r) => tl.set(r, 0, voice.on(7, 'thrown') + 0.95));
  chk.forEach((c) => tl.set(c, 0, voice.on(7, 'thrown') + 0.95));
  tl.tween(gate, 0, { at: voice.on(7, 'thrown'), dur: 0.4, ease: ease.move });
  tl.tween(crumple, 2, { at: voice.on(7, 'thrown') + 1.0, dur: 0.7, ease: ease.move }); // a fresh sheet slides in
  const run2 = vis(tl, 'run2', voice.on(7, 'runs again'), voice.at(9), 0.4, 0.6);
  const r2 = voice.on(7, 'body');
  write(0, r2, 0.5);
  write(1, voice.on(7, 'fresh') - 0.3, 0.5);
  write(2, r2 + 0.55, 0.45);
  write(3, voice.on(7, 'values') - 0.05, 0.45);

  // line 8: commit clean; optimistic
  tl.tween(gate, 1, { at: voice.on(8, 'Run'), dur: 0.4, ease: ease.enter });
  tl.tween(chk[0], 1, { at: voice.on(8, 'Run') + 0.2, dur: 0.35, ease: ease.pop });
  tl.tween(chk[1], 1, { at: voice.on(8, 'again'), dur: 0.35, ease: ease.pop });
  const land2 = voice.on(8, 'commit') - 0.1;
  tl.tween(inked[0], 1, { at: land2, dur: 0.5, ease: ease.move });
  tl.tween(inked[1], 1, { at: land2, dur: 0.5, ease: ease.move });
  tl.tween(pulse, 2, { at: land2, dur: 0.6, ease: ease.move });
  flipTo(0, 3, land2 + 0.4);
  flipTo(1, 2, land2 + 0.4);
  const opt = vis(tl, 'opt', voice.on(8, 'optimistic'), voice.on(8, 'It also') - 0.3);
  const noHeld = vis(tl, 'noHeld', voice.on(8, 'no locks'), voice.on(8, 'It also') - 0.3);
  const cost = vis(tl, 'cost', voice.on(8, 'conflicts'), voice.on(8, 'It also') - 0.3);
  const twice = vis(tl, 'twice', voice.on(8, 'run twice') - 0.2, voice.at(9) + 0.4);
  const sfx = vis(tl, 'sfx', voice.on(8, 'side effects'), voice.at(9) + 0.4);
  const sfxX = tl.channel('sfxX', 0);
  tl.tween(sfxX, 1, { at: voice.on(8, 'out of'), dur: 0.4, ease: ease.move });

  // line 9: an empty transactional queue, retry, the fiber parks
  const journalOut = tl.channel('journalOut', 0);
  tl.tween(journalOut, 1, { at: voice.at(9), dur: 0.7, ease: ease.move });
  const cellsDim = tl.channel('cellsDim', 0);
  tl.tween(cellsDim, 1, { at: voice.at(9) + 0.2, dur: 0.8, ease: ease.move });
  const txq = vis(tl, 'txq', voice.on(9, 'wait') - 0.3, voice.at(11) - 0.1, 0.8, 0.6);
  const cons = vis(tl, 'cons', voice.on(9, 'Take') - 0.4, voice.at(11) - 0.1, 0.5, 0.6);
  const takeTry = tl.channel('takeTry', 0);
  tl.tween(takeTry, 1, { at: voice.on(9, 'Take'), dur: 0.8, ease: ease.move });
  tl.tween(takeTry, 0, { at: voice.on(9, 'retry') - 0.2, dur: 0.5, ease: ease.move });
  const retry = vis(tl, 'retry', voice.on(9, 'retry') - 0.1, voice.on(10, 'wakes'), 0.4, 0.4);
  const asleep = tl.channel('asleep', 0);
  tl.tween(asleep, 1, { at: voice.on(9, 'parks'), dur: 0.5, ease: ease.enter });
  const poll = vis(tl, 'poll', voice.on(9, 'no polling'), voice.at(10) - 0.2, 0.4, 0.5);
  const pollX = tl.channel('pollX', 0);
  tl.tween(pollX, 1, { at: voice.on(9, 'polling'), dur: 0.4, ease: ease.move });
  const watch = vis(tl, 'watch', voice.on(9, 'until'), voice.at(11) - 0.1, 0.6, 0.6);

  // line 10: an offer, the version ticks, the sleeper wakes, take succeeds
  const prod = vis(tl, 'prod', voice.on(10, 'producer') - 0.3, voice.at(11) - 0.1, 0.5, 0.6);
  const offer = tl.channel('offer', 0);
  tl.tween(offer, 1, { at: voice.on(10, 'offers'), dur: 0.8, ease: ease.move });
  const qv = tl.channel('qv', 0);
  tl.tween(qv, 1, { at: voice.on(10, 'version'), dur: 0.5, ease: ease.pop });
  const wakePulse = tl.channel('wakePulse', 0);
  tl.tween(wakePulse, 1, { at: voice.on(10, 'ticks') + 0.1, dur: 0.6, ease: ease.move });
  tl.tween(asleep, 0, { at: voice.on(10, 'wakes') - 0.3, dur: 0.4, ease: ease.move });
  const taken = tl.channel('taken', 0);
  tl.tween(taken, 1, { at: voice.on(10, 'take runs'), dur: 0.9, ease: ease.move });
  const ok = vis(tl, 'ok', voice.on(10, 'succeeds'), voice.at(11) - 0.1, 0.4, 0.5);
  const noLock2 = vis(tl, 'noLock2', voice.on(10, 'without'), voice.at(11) - 0.1, 0.4, 0.5);

  // line 11: TxRef and its family
  const fam = tl.channel('fam', 0); // the account cells leave; a plain TxRef takes the centre
  tl.tween(fam, 1, { at: voice.at(11), dur: 1.2, ease: ease.move });
  const members = [
    vis(tl, 'f0', voice.on(11, 'queues'), undefined, 0.5),
    vis(tl, 'f1', voice.on(11, 'hubs'), undefined, 0.5),
    vis(tl, 'f2', voice.on(11, 'chunks'), undefined, 0.5),
    vis(tl, 'f3', voice.on(11, 'semaphores'), undefined, 0.5),
  ];
  const block = vis(tl, 'block', voice.on(11, 'built'), undefined, 0.5);
  const txb = vis(tl, 'txb', voice.on(11, 'One transaction'), undefined, 0.6);
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: voice.on(11, 'move'), dur: 1.6, ease: ease.move });
  const atomic = vis(tl, 'atomic', voice.on(11, 'single atomic') - 0.1, undefined, 0.5);

  return {
    tl, life, step, coin, example, eye, total, lock0, box, txref, badges, counts, journal, fiberA, noLock, noLockX,
    privateL, arrows, rows, inked, run, bet, pencil, still, outside, chk, gate, current, pulse, allNone, fiberB, depCoin,
    ourV1, ghost, moved, crumple, run2, opt, noHeld, cost, twice, sfx, sfxX, journalOut, cellsDim, txq, cons, takeTry, retry,
    asleep, poll, pollX, watch, prod, offer, qv, wakePulse, taken, ok, noLock2, fam, members, block, txb, hop, atomic,
  };
}
const scene = buildScene();

/** An account cell: name, big value, version badge; it flips when its step changes. */
function Cell({ x, y, name, stepV, cell, badge, glow, opacity, tag, w = CW, h = CH, alert = 0 }: {
  x: number; y: number; name: string; stepV: number; cell: number; badge: number; glow: number; opacity: number; tag: number; w?: number; h?: number; alert?: number;
}) {
  if (opacity <= 0.003) return null;
  const lo = Math.floor(stepV + 1e-6);
  const k = stepV - lo;
  const sq = Math.max(0.05, Math.abs(Math.cos(Math.PI * k)));
  const face = Math.max(0, Math.min(VALS[cell].length - 1, k < 0.5 ? lo : lo + 1));
  const val = VALS[cell][face];
  const ver = VERS[cell][face];
  return (
    <g opacity={opacity}>
      <Glow uid={UID} kind={alert > 0.01 ? 'gRed' : 'gPurple'} x={x} y={y} r={w * 0.85} opacity={0.35 + 0.5 * glow + alert * 0.4} />
      <rect x={x - w / 2} y={y - h / 2 + 6} width={w} height={h} rx={26} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={26} fill={`url(#${UID}-steel)`} stroke={mix(PURPLE_LIT, '#ffffff', glow * 0.5)} strokeWidth={3} />
      <rect x={x - w / 2 + 14} y={y - h / 2 + 8} width={w - 28} height={10} rx={5} fill="#fff" opacity={0.07} />
      <text x={x - w / 2 + 24} y={y - h / 2 + 34} fontSize={28} fontWeight={650} fontFamily={colors.font.ui} fill={SOFT} dominantBaseline="middle">
        {name}
      </text>
      {tag > 0.01 && (
        <text x={x - w / 2 + 4} y={y - h / 2 - 22} fontSize={26} fontWeight={700} fontFamily={mono} fill={PURPLE_LIT} opacity={tag} dominantBaseline="middle">
          TxRef
        </text>
      )}
      <g transform={`translate(${x - 30} ${y + 22}) scale(1 ${sq}) translate(${-(x - 30)} ${-(y + 22)})`}>
        <text x={x - 30} y={y + 24} fontSize={76} fontWeight={800} fontFamily={colors.font.ui} fill={INK} textAnchor="middle" dominantBaseline="middle">
          {`$${val}`}
        </text>
      </g>
      {badge > 0.01 && (
        <g opacity={badge} transform={`translate(${x + w / 2 - 62} ${y - h / 2 + 34}) scale(1 ${sq})`}>
          <rect x={-40} y={-22} width={80} height={44} rx={22} fill={alert > 0.01 ? mix(PURPLE, RED, alert) : PURPLE} stroke={PURPLE_LIT} strokeWidth={2} />
          <text x={0} y={1} fontSize={28} fontWeight={800} fontFamily={colors.font.ui} fill="#f3e8ff" textAnchor="middle" dominantBaseline="middle">
            {`v${ver}`}
          </text>
        </g>
      )}
    </g>
  );
}

function Eye({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <path d={`M ${x - 40} ${y} Q ${x} ${y - 34} ${x + 40} ${y} Q ${x} ${y + 34} ${x - 40} ${y} Z`} fill="#e6edf6" stroke={SOFT} strokeWidth={2} />
      <circle cx={x - 8} cy={y} r={13} fill="#1e293b" />
      <circle cx={x - 12} cy={y - 4} r={4} fill="#fff" />
    </g>
  );
}

function Coin({ x, y, text, opacity = 1 }: { x: number; y: number; text: string; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y + 4} r={34} fill="#000" opacity={0.35} />
      <circle cx={x} cy={y} r={34} fill="#a7f3d0" stroke="#ecfdf5" strokeWidth={3} />
      <circle cx={x} cy={y} r={26} fill="none" stroke="#065f46" strokeWidth={2} opacity={0.5} />
      <text x={x} y={y + 1} fontSize={24} fontWeight={800} fontFamily={colors.font.ui} fill="#064e3b" textAnchor="middle" dominantBaseline="middle">
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const t = v(S.life);
  const els: ReactElement[] = [];
  const over: ReactElement[] = [];
  const fam = v(S.fam);
  const cellsDim = v(S.cellsDim);
  const badge = v(S.badges);

  // ── the transaction boundary ──
  const box = v(S.box);
  if (box > 0.01 && box < 2.999) {
    const u = Math.min(box, 2) - 1;
    const x0 = CX - CW / 2 - 26;
    const y0 = CY[0] - CH / 2 - 52;
    const x1 = lerp(CX + CW / 2 + 26, J.x1 + 18, clamp01(u));
    const y1 = lerp(CY[1] + CH / 2 + 22, J.y1 + 22, clamp01(u));
    const a = box < 1 ? box : box > 2 ? 3 - box : 1;
    els.push(<rect key="box" x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={30} fill={PURPLE} fillOpacity={0.06} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="12 9" strokeDashoffset={-t * 10} opacity={a} />);
  }

  // ── the cells ──
  const gate = v(S.gate);
  const chk = S.chk.map((c) => v(c));
  const famCell = fam > 0.01;
  [0, 1].forEach((i) => {
    const glow = bump(v(S.still[i])) + (i === 1 ? bump(v(S.ourV1)) * 0.6 : 0);
    let x = CX;
    let y = CY[i];
    let op = 1 - cellsDim * 0.45;
    if (famCell) {
      op *= 1 - fam;
    }
    const alert = i === 1 && chk[1] < 0 ? -chk[1] : 0;
    els.push(
      <Cell key={`cell${i}`} x={x} y={y} name={NAMES[i]} stepV={v(S.step[i])} cell={i} badge={badge} glow={glow + gate * 0.3} opacity={op} tag={v(S.txref)} alert={alert} />,
    );
  });

  // ── line 0: the coin, the peek, the locks ──
  const coin = v(S.coin);
  if (coin > 0.01) {
    const x = lerp(CX + 116, CX + 186, smooth(coin)) + 30 * bump(coin);
    const y = lerp(CY[0] + 26, (CY[0] + CY[1]) / 2, smooth(coin));
    els.push(<Coin key="coin" x={x} y={y} text="$10" opacity={Math.min(1, coin * 4)} />);
  }
  over.push(
    <Label key="ex" x={CX} y={48} size={28} color={SOFT} opacity={v(S.example)}>
      an example: move $10
    </Label>,
  );
  const eye = v(S.eye);
  if (eye > 0.01) {
    els.push(<Eye key="eye" x={720} y={300} opacity={eye} />);
    const tt = v(S.total);
    over.push(
      <Label key="tot" x={780} y={282} anchor="start" size={34} weight={800} color={RED} opacity={tt}>
        total: $110
      </Label>,
    );
    over.push(
      <Label key="tot2" x={780} y={326} anchor="start" size={28} color={RED} opacity={tt}>
        money vanished
      </Label>,
    );
  }
  const lock0 = v(S.lock0);
  if (lock0 > 0.01) {
    over.push(<Padlock key="lk0" x={720} y={280} s={2} opacity={lock0 * 0.8} />);
    over.push(
      <Label key="lk0L" x={720} y={372} size={30} color={SOFT} opacity={lock0}>
        locks: the old answer
      </Label>,
    );
  }
  over.push(
    <Label key="counts" x={760} y={300} anchor="start" size={30} color={PURPLE_LIT} opacity={v(S.counts)}>
      version = committed changes
    </Label>,
  );
  const cnt = v(S.counts);
  if (cnt > 0.01) {
    for (const i of [0, 1]) {
      els.push(<line key={`cl${i}`} x1={750} y1={300} x2={CX + CW / 2 - 20} y2={CY[i] - CH / 2 + 34} stroke={PURPLE_LIT} strokeWidth={2.5} strokeDasharray="6 6" opacity={0.7 * cnt} />);
    }
  }

  // ── the journal ──
  const jIn = v(S.journal);
  const crumple = v(S.crumple);
  const jOut = v(S.journalOut);
  const runN = v(S.run);
  const rowsU = S.rows.map((r) => v(r));
  const inkU = S.inked.map((r) => v(r));
  const drawSheet = (key: string, u: number, rot: number, dx: number, dy: number, sc: number, a: number, live: boolean) => {
    if (u <= 0.01 || a <= 0.01) return;
    const h = (J.y1 - J.y0) * smooth(u);
    const cx = (J.x0 + J.x1) / 2;
    const cy = (J.y0 + J.y1) / 2;
    const text = runN >= 2 ? RUN2 : RUN1;
    const kids: ReactElement[] = [];
    kids.push(<rect key="sh" x={J.x0} y={J.y0 + 8} width={J.x1 - J.x0} height={h} rx={10} fill="#000" opacity={0.35} />);
    kids.push(<rect key="pp" x={J.x0} y={J.y0} width={J.x1 - J.x0} height={h} rx={10} fill={`url(#${UID}-paper)`} />);
    if (u > 0.6 && live) {
      const ia = span(u, 0.6, 1);
      // ruled lines
      for (let i = 0; i < 4; i++) {
        kids.push(<line key={`rl${i}`} x1={J.x0 + 22} y1={rowY(i) + 22} x2={J.x1 - 22} y2={rowY(i) + 22} stroke="#c9bb95" strokeWidth={1.5} opacity={ia} />);
      }
      kids.push(
        <text key="title" x={J.x0 + 26} y={J.y0 + 42} fontSize={30} fontWeight={700} fontFamily={mono} fill={PURPLE} opacity={ia} dominantBaseline="middle">
          Effect.tx
        </text>,
      );
      kids.push(
        <text key="priv" x={J.x1 - 26} y={J.y0 + 44} fontSize={24} fontStyle="italic" fontFamily={hand} fill="#6b5f45" opacity={ia * v(S.privateL)} textAnchor="end" dominantBaseline="middle">
          private journal
        </text>,
      );
      text.forEach((line, i) => {
        const w = rowsU[i];
        if (w <= 0.001) return;
        const n = Math.ceil(line.length * w);
        const isWrite = i >= 2;
        const col = isWrite ? mix(PENCIL, INKC, inkU[i - 2]) : INKC;
        kids.push(
          <text key={`r${i}`} x={J.x0 + 28} y={rowY(i)} fontSize={28} fontStyle="italic" fontWeight={isWrite ? 500 : 650} fontFamily={hand} fill={col} opacity={ia} dominantBaseline="middle">
            {line.slice(0, n)}
          </text>,
        );
        // the check stamp on the read rows
        if (i < 2) {
          const c = chk[i];
          if (Math.abs(c) > 0.01) {
            const good = c > 0;
            kids.push(
              <text key={`ck${i}`} x={J.x1 - 34} y={rowY(i) + 2} fontSize={40} fontWeight={900} fontFamily={colors.font.ui} fill={good ? '#0f8a5f' : '#d9334f'} opacity={Math.min(1, Math.abs(c))} textAnchor="middle" dominantBaseline="middle">
                {good ? '✓' : '✗'}
              </text>,
            );
          }
        }
      });
      // our journal still says savings v1
      const o = bump(v(S.ourV1));
      if (o > 0.01) kids.push(<rect key="hl" x={J.x0 + 16} y={rowY(1) - 22} width={J.x1 - J.x0 - 32} height={44} rx={8} fill={RED} opacity={0.22 * o} />);
      kids.push(
        <text key="bet" x={J.x0 + 28} y={J.y1 - 24} fontSize={24} fontStyle="italic" fontFamily={hand} fill="#7a6a48" opacity={ia * v(S.bet)} dominantBaseline="middle">
          a bet: nothing changes underneath
        </text>,
      );
      if (v(S.pencil) > 0.01) {
        const px = J.x1 - 70;
        const py = rowY(2) - 4;
        kids.push(
          <g key="pencil" opacity={v(S.pencil) * ia} transform={`rotate(-35 ${px} ${py})`}>
            <rect x={px - 6} y={py - 50} width={12} height={80} rx={3} fill="#f4c76b" />
            <polygon points={`${px - 6},${py + 30} ${px + 6},${py + 30} ${px},${py + 46}`} fill="#e8d3a8" />
            <polygon points={`${px - 2},${py + 40} ${px + 2},${py + 40} ${px},${py + 46}`} fill="#4a4a4a" />
          </g>,
        );
      }
    }
    els.push(
      <g key={key} opacity={a} transform={`translate(${cx + dx} ${cy + dy}) rotate(${rot}) scale(${sc}) translate(${-cx} ${-cy})`}>
        {kids}
      </g>,
    );
  };
  if (crumple < 1) {
    // the first sheet; it crumples and falls away
    const c = clamp01(crumple);
    drawSheet('j1', jIn, -1 + c * 40, c * 160, c * 260, 1 - c * 0.75, (1 - jOut) * (1 - span(c, 0.6, 1)), c < 0.25);
  }
  if (crumple > 1) {
    const u = clamp01(crumple - 1);
    drawSheet('j2', 1, -1, 0, (1 - smooth(u)) * -420, 1, u * (1 - jOut), true);
  }
  if (crumple > 0.01 && crumple < 1) {
    // a crumpled ball
    const c = crumple;
    const bx = (J.x0 + J.x1) / 2 + c * 160;
    const by = (J.y0 + J.y1) / 2 + c * 220;
    els.push(<circle key="ball" cx={bx} cy={by} r={lerp(60, 40, c)} fill="#e4d8b8" stroke="#b9a77c" strokeWidth={2} opacity={span(c, 0.25, 0.5) * (1 - span(c, 0.8, 1))} />);
  }
  over.push(
    <Label key="crL" x={(J.x0 + J.x1) / 2} y={J.y1 + 46} size={28} color={RED} opacity={bump(clamp01(crumple))}>
      journal thrown away
    </Label>,
  );
  // fiber A (the journal's owner)
  const fa = v(S.fiberA);
  if (fa > 0.01) els.push(<Fiber key="fa" uid={UID} x={(J.x0 + J.x1) / 2} y={74} name="fiber A" w={190} h={56} size={24} phase={t * 0.6} opacity={fa * (1 - jOut)} />);
  const r2 = v(S.run2);
  if (r2 > 0.01) {
    over.push(
      <g key="run2" opacity={r2}>
        <rect x={J.x1 - 110} y={52} width={110} height={44} rx={22} fill={PURPLE_DEEP} stroke={PURPLE_LIT} strokeWidth={2} />
        <Label x={J.x1 - 55} y={75} size={26} color={PURPLE_LIT}>
          run 2
        </Label>
      </g>,
    );
  }

  // arrows from the cells into the journal (line 2)
  const ar = v(S.arrows);
  if (ar > 0.01) {
    const a = ar <= 1 ? 1 : 2 - ar;
    [0, 1].forEach((i) => {
      const x0 = CX + CW / 2 + 8;
      const y0 = CY[i];
      const x1 = J.x0 - 14;
      const y1 = rowY(i);
      const len = Math.hypot(x1 - x0, y1 - y0) + 40;
      els.push(
        <path key={`ar${i}`} d={`M ${x0} ${y0} C ${x0 + 120} ${y0} ${x1 - 120} ${y1} ${x1} ${y1}`} fill="none" stroke={PURPLE_LIT} strokeWidth={4} strokeDasharray={`${len}`} strokeDashoffset={len * (1 - Math.min(ar, 1))} opacity={a} />,
      );
    });
  }
  // the commit gate, between journal and cells
  if (gate > 0.01 && jOut < 0.99) {
    const gx = 605;
    els.push(
      <g key="gate" opacity={gate * (1 - jOut)}>
        <Glow uid={UID} kind="gPurple" x={gx} y={300} r={170} opacity={0.7} />
        <rect x={gx - 7} y={150} width={14} height={300} rx={7} fill={PURPLE_LIT} />
        <Label x={gx} y={118} size={28} color={PURPLE_LIT} opacity={t < voice.at(6) ? 1 : 0}>
          commit
        </Label>
      </g>,
    );
  }
  // pulses from the write rows to the cells as they land
  const pulse = v(S.pulse);
  const pk = pulse - Math.floor(pulse);
  if (pk > 0.01 && pk < 0.99) {
    [0, 1].forEach((i) => {
      const x = lerp(J.x0 - 10, pulse < 1 ? GHOST_X + 60 : CX + CW / 2, smooth(pk));
      const y = lerp(rowY(2 + i), CY[i], smooth(pk));
      els.push(<circle key={`pl${i}`} cx={x} cy={y} r={12} fill={PURPLE_LIT} opacity={bump(pk)} />);
    });
  }

  // line 5: the writes, pending beside the cells (dashed: not landed)
  const gh = v(S.ghost);
  if (gh > 0.01) {
    [0, 1].forEach((i) => {
      const y = CY[i];
      const dx = (1 - smooth(gh)) * 50;
      els.push(
        <g key={`gh${i}`} opacity={gh} transform={`translate(${dx} 0)`}>
          <rect x={GHOST_X - 62} y={y - 46} width={124} height={92} rx={20} fill={PURPLE} fillOpacity={0.12} stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 7" />
          <text x={GHOST_X} y={y + 2} fontSize={40} fontWeight={800} fontFamily={colors.font.ui} fill={SOFT} textAnchor="middle" dominantBaseline="middle">
            {PENDING[i]}
          </text>
        </g>,
      );
    });
  }

  // labels for lines 2–8, beside the cells or across the top
  over.push(<Padlock key="nl" x={605} y={300} s={1.6} cross={v(S.noLockX)} opacity={v(S.noLock)} />);
  over.push(
    <Label key="still" x={CX} y={52} size={28} color={INK} opacity={v(S.outside)}>
      cells: still $100 and $20
    </Label>,
  );
  if (v(S.outside) > 0.01) els.push(<Eye key="eye2" x={70} y={300} opacity={v(S.outside)} />);
  over.push(
    <Label key="cur" x={CX} y={52} size={28} color={INK} opacity={v(S.current)}>
      is every version still current?
    </Label>,
  );
  over.push(
    <Label key="all" x={605} y={500} size={40} weight={800} color={GREEN} opacity={v(S.allNone)}>
      all, or nothing
    </Label>,
  );
  const fb = v(S.fiberB);
  if (fb > 0.01) {
    const fx = 605;
    const fy = 500;
    els.push(<Fiber key="fb" uid={UID} x={fx} y={fy} name="fiber B" w={180} h={56} size={24} phase={t * 0.6} opacity={fb} />);
    over.push(
      <Label key="dep" x={fx + 104} y={fy + 2} anchor="start" size={26} color={SOFT} opacity={fb * (1 - span(v(S.depCoin), 1.5, 1.9))}>
        deposit $5 (an example)
      </Label>,
    );
    const dc = v(S.depCoin);
    if (dc > 0.01 && dc < 1.999) {
      const u = Math.min(dc, 1);
      const m = Math.max(0, dc - 1);
      const park = { x: CX + CW / 2 + 44, y: CY[1] + 14 };
      const x = lerp(lerp(fx - 60, park.x, smooth(u)), CX + 40, smooth(m));
      const y = lerp(lerp(fy - 20, park.y, smooth(u)) - bump(u) * 60, CY[1] + 20, smooth(m));
      els.push(<Coin key="dc" x={x} y={y} text="+$5" opacity={1 - span(m, 0.5, 1)} />);
    }
  }
  over.push(
    <Label key="moved" x={605} y={500} size={30} weight={700} color={RED} opacity={v(S.moved) * (1 - fb)}>
      savings: v1 ≠ v2
    </Label>,
  );
  over.push(
    <Label key="opt" x={CX} y={52} size={30} weight={700} color={PURPLE_LIT} opacity={v(S.opt)}>
      optimistic: no locks
    </Label>,
  );
  over.push(<Padlock key="nh" x={605} y={250} s={1.4} cross={1} opacity={v(S.noHeld)} />);
  const cost = v(S.cost);
  if (cost > 0.01) {
    over.push(
      <g key="cost" opacity={cost * (1 - jOut)}>
        <Label x={605} y={360} size={26} color={SOFT}>
          conflicts paid
        </Label>
        <Label x={605} y={404} size={40} weight={800} color={AMBER}>
          1 retry
        </Label>
      </g>,
    );
  }
  over.push(
    <Label key="twice" x={CX} y={52} size={30} weight={700} color={INK} opacity={v(S.twice)}>
      the body can run twice
    </Label>,
  );
  over.push(<Struck key="sfx" x={605} y={500} text="side effects in the body" size={28} strike={v(S.sfxX)} opacity={v(S.sfx)} />);

  // ── lines 9–10: the transactional queue ──
  const txq = v(S.txq);
  if (txq > 0.01) {
    const qvU = v(S.qv);
    const ver = qvU > 0.5 ? 2 : 1;
    const sq = Math.max(0.05, Math.abs(Math.cos(Math.PI * qvU)));
    els.push(
      <g key="txq" opacity={txq}>
        <Glow uid={UID} kind="gPurple" x={Q.x} y={Q.y} r={280} opacity={0.4 + 0.4 * bump(qvU)} />
        <rect x={Q.x - 200} y={Q.y - 56} width={400} height={112} rx={26} fill={`url(#${UID}-steel)`} stroke={PURPLE_LIT} strokeWidth={3} />
        {[0, 1, 2, 3].map((p) => (
          <rect key={p} x={QSLOT(p) - 38} y={Q.y - 38} width={76} height={76} rx={16} fill="#0b0f18" stroke="#2a3346" strokeWidth={2} />
        ))}
        <g transform={`translate(${Q.x + 150} ${Q.y - 82}) scale(1 ${sq})`}>
          <rect x={-40} y={-22} width={80} height={44} rx={22} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={2} />
          <text x={0} y={1} fontSize={28} fontWeight={800} fontFamily={colors.font.ui} fill="#f3e8ff" textAnchor="middle" dominantBaseline="middle">
            {`v${ver}`}
          </text>
        </g>
      </g>,
    );
    over.push(
      <Label key="txqL" x={Q.x - 60} y={Q.y - 84} size={30} font={mono} weight={700} color={PURPLE_LIT} opacity={txq}>
        TxQueue
      </Label>,
    );
    // the value the producer offers, and the take
    const of = v(S.offer);
    const tk = v(S.taken);
    if (of > 0.01) {
      const x = lerp(Q.x + 360, QSLOT(0), smooth(of));
      const y0 = lerp(120, Q.y, smooth(of));
      const tx = lerp(x, Q.x, smooth(tk));
      const ty = lerp(y0, 450, smooth(tk));
      els.push(<Tile key="qt" x={tk > 0 ? tx : x} y={tk > 0 ? ty : y0} v={7} s={66} opacity={txq * (1 - span(tk, 0.85, 1))} />);
    }
  }
  const pr = v(S.prod);
  if (pr > 0.01) els.push(<Fiber key="prod" uid={UID} x={Q.x + 120} y={110} name="producer" w={200} h={56} size={24} phase={t * 0.6} opacity={pr} />);
  const cs = v(S.cons);
  const sleep = v(S.asleep);
  if (cs > 0.01) {
    const cy = 450;
    els.push(<Fiber key="cons" uid={UID} x={Q.x} y={cy} name="consumer" w={210} h={58} size={24} run={1 - sleep} phase={t * 0.6} opacity={cs} />);
    if (sleep > 0.01) {
      els.push(<PauseBadge key="cz" x={Q.x + 96} y={cy - 36} r={20} opacity={sleep * cs} />);
      over.push(
        <Label key="zzz" x={Q.x + 128} y={cy - 56 - 4 * Math.sin(t * 2)} anchor="start" size={26} weight={800} color={SOFT} opacity={sleep * cs}>
          z z z
        </Label>,
      );
    }
    const tt = v(S.takeTry);
    if (tt > 0.01) {
      els.push(<line key="tt" x1={Q.x - 50} y1={cy - 34} x2={Q.x - 50} y2={lerp(cy - 34, Q.y + 60, tt)} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.8} />);
      over.push(
        <Label key="ttL" x={Q.x - 70} y={(cy + Q.y) / 2 + 6} anchor="end" size={28} font={mono} weight={700} opacity={Math.min(1, tt * 2)}>
          take
        </Label>,
      );
    }
    const ok = v(S.ok);
    if (ok > 0.01) {
      over.push(
        <Label key="ok" x={Q.x + 130} y={cy + 2} anchor="start" size={44} weight={900} color={GREEN} opacity={ok}>
          ✓
        </Label>,
      );
    }
  }
  const rt = v(S.retry);
  if (rt > 0.01) {
    over.push(
      <g key="retry" opacity={rt}>
        <rect x={Q.x - 170 - 120} y={360} width={240} height={50} rx={12} fill="#2a1e06" stroke={AMBER} strokeWidth={3} />
        <Label x={Q.x - 170} y={386} size={28} font={mono} weight={700} color={AMBER}>
          Effect.txRetry
        </Label>
      </g>,
    );
  }
  over.push(<Struck key="poll" x={Q.x - 170} y={500} text="polling" size={30} strike={v(S.pollX)} opacity={v(S.poll)} />);
  const wt = v(S.watch);
  if (wt > 0.01) {
    const wp = v(S.wakePulse);
    const x0 = Q.x + 110;
    const y0 = 430;
    const x1 = Q.x + 150;
    const y1 = Q.y - 60;
    els.push(<line key="watch" x1={x0} y1={y0} x2={x1} y2={y1} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="6 7" opacity={0.8 * wt} />);
    if (wp > 0.01 && wp < 0.999) els.push(<circle key="wp" cx={lerp(x1, x0, wp)} cy={lerp(y1, y0, wp)} r={11} fill={PURPLE_LIT} opacity={wt} />);
    over.push(
      <Label key="wL" x={Q.x + 70} y={336} anchor="end" size={24} color={PURPLE_LIT} opacity={wt * (1 - v(S.prod))}>
        wakes on change
      </Label>,
    );
  }
  over.push(<Padlock key="nl2" x={Q.x - 260} y={140} s={1.3} cross={1} opacity={v(S.noLock2)} />);

  // ── line 11: the family ──
  if (fam > 0.01) {
    const ms = S.members.map((m) => v(m));
    const cx = 640;
    const cy = 300;
    // a plain TxRef at the centre: a value with its version, no particular account
    const nodeA = smooth(clamp01(fam));
    els.push(
      <g key="txnode" opacity={nodeA}>
        <Glow uid={UID} kind="gPurple" x={cx} y={cy} r={200} opacity={0.6} />
        <rect x={cx - 110} y={cy - 54} width={220} height={108} rx={24} fill={`url(#${UID}-steel)`} stroke={PURPLE_LIT} strokeWidth={3} />
        <rect x={cx + 34} y={cy - 40} width={58} height={34} rx={17} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={2} />
        <text x={cx + 63} y={cy - 22} fontSize={22} fontWeight={800} fontFamily={colors.font.ui} fill="#f3e8ff" textAnchor="middle" dominantBaseline="middle">
          v
        </text>
      </g>,
    );
    over.push(
      <Label key="txnodeL" x={cx - 20} y={cy + 12} size={34} font={mono} weight={750} color={PURPLE_LIT} opacity={nodeA}>
        TxRef
      </Label>,
    );
    FAM.forEach((f, i) => {
      const a = ms[i];
      if (a <= 0.01) return;
      const w = f.name.length * 17 + 60;
      const h = 112;
      els.push(<line key={`fl${i}`} x1={f.x} y1={f.y} x2={lerp(f.x, cx, 0.7)} y2={lerp(f.y, cy, 0.7)} stroke={PURPLE_LIT} strokeWidth={3} opacity={0.6 * a} />);
      // each collection holds its own small TxRefs
      const minis: ReactElement[] = [];
      for (let k = 0; k < 3; k++) {
        const mx = f.x - 46 + k * 46;
        minis.push(<rect key={k} x={mx - 17} y={f.y + 10} width={34} height={26} rx={7} fill={PURPLE} fillOpacity={0.55} stroke={PURPLE_LIT} strokeWidth={2} />);
      }
      els.push(
        <g key={`fb${i}`} opacity={a}>
          <rect x={f.x - w / 2} y={f.y - h / 2} width={w} height={h} rx={20} fill={`url(#${UID}-steel)`} stroke={PURPLE_LIT} strokeWidth={3} />
          {minis}
        </g>,
      );
      over.push(
        <Label key={`fn${i}`} x={f.x} y={f.y - 22} size={28} font={mono} weight={700} opacity={a}>
          {f.name}
        </Label>,
      );
    });
    over.push(
      <Label key="blk" x={cx} y={cy + 96} size={30} color={PURPLE_LIT} opacity={v(S.block)}>
        each made of TxRefs
      </Label>,
    );
    const tb = v(S.txb);
    if (tb > 0.01) {
      const a = FAM[0];
      const b = FAM[3];
      els.push(<rect key="txb" x={a.x - 160} y={a.y - 70} width={360} height={b.y - a.y + 140} rx={30} fill={PURPLE} fillOpacity={0.08} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="12 9" strokeDashoffset={-t * 10} opacity={tb} />);
      over.push(
        <Label key="txbL" x={a.x} y={(a.y + b.y) / 2} size={30} font={mono} weight={700} color={PURPLE_LIT} opacity={tb}>
          Effect.tx
        </Label>,
      );
      const hp = v(S.hop);
      if (hp > 0.01) {
        const x = a.x + 165 + bump(hp) * 10;
        const y = lerp(a.y + 30, b.y - 30, smooth(hp));
        els.push(<Tile key="hop" x={x} y={y} v={7} s={44} opacity={tb} />);
      }
    }
    over.push(
      <Label key="atomic" x={FAM[0].x} y={(FAM[0].y + FAM[3].y) / 2 + 44} size={26} color={GREEN} opacity={v(S.atomic)}>
        one atomic step
      </Label>,
    );
  }

  return (
    <Camera {...CAMERA_HOME}>
      <CastDefs uid={UID} />
      {els}
      {over}
    </Camera>
  );
}
export const vizScene = () => scene;
