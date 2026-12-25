// No Foreman Needed, chapter 2: one dot becomes a tree of equal teammates that recruit, retire, wait and wake;
// then the real team sizes, Ctags rising to 19 and falling to 5, FFmpeg still hiring at minute 106.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Flag,
  INK,
  Label,
  Note,
  PauseMark,
  QUIET,
  NestGlow,
  RUST,
  Shade,
  Worker,
  clamp,
  radialTree,
  lerp,
  span,
} from './cast';
import type { TreeNode } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;

/** eased progress of a change that starts at `at` */
const R = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));

// ── the small tree of lines 0 to 6, placed by hand so each power has its own branch
type Hand = { x: number; y: number; p: number };
const A: Hand[] = [
  { x: 640, y: 330, p: -1 }, // 0 the first member
  { x: 780, y: 250, p: 0 }, // 1 its recruit
  { x: 900, y: 345, p: 1 }, // 2 recruited by the recruit
  { x: 660, y: 160, p: 1 },
  { x: 965, y: 192, p: 2 }, // 4 raises a flag
  { x: 1010, y: 430, p: 2 }, // 5 retires
  { x: 500, y: 215, p: 3 },
  { x: 790, y: 465, p: 2 },
  { x: 440, y: 330, p: 6 }, // 8 wakes 9 and 10
  { x: 560, y: 440, p: 8 }, // 9 waits: blocked
  { x: 330, y: 420, p: 8 }, // 10 waits: idle
];
const RET = 5;
const WAITERS = [9, 10];
const WAKER = 8;
const T = {
  root: voice.on(0, 'any member') - 0.1,
  power: voice.on(0, 'finds new work'),
  every: voice.on(0, 'any member'),
  recruit: voice.on(0, 'recruit'),
  pausing: voice.on(0, 'without pausing'),
  waiting: voice.on(0, 'waiting'),
  note: voice.on(1, 'handoff note'),
  fresh: voice.on(1, 'starts fresh'),
  copy: voice.on(1, 'inherits'),
  privateCtx: voice.on(1, 'private context'),
  same: voice.on(2, 'same powers'),
  others: voice.on(2, 'recruit others'),
  leaves: voice.on(2, 'leaves'),
  swell: voice.on(3, 'Every new member'),
  mind: voice.on(3, 'one more mind'),
  organize: voice.on(3, 'help organize'),
  grows: voice.on(3, 'So the'),
  done: voice.on(4, 'A member whose'),
  retire: voice.on(4, 'retire'),
  drops: voice.on(4, 'drops'),
  stays: voice.on(4, 'finished work stays'),
  blocked: voice.on(5, 'blocked'),
  idle: voice.on(5, 'idle'),
  wait: voice.on(5, 'wait'),
  wake: voice.on(5, 'wake'),
  kit: voice.on(6, 'recruit'),
  kitRetire: voice.on(6, 'retire'),
  kitWait: voice.on(6, 'wait'),
  kitWake: voice.on(6, 'wake'),
  caps: voice.on(6, 'caps the total'),
  watch: voice.at(7),
  ctags: voice.on(7, 'Ctags'),
  nineteen: voice.on(7, 'nineteen'),
  shrank: voice.on(7, 'then shrank'),
  five: voice.on(7, 'five'),
  ffmpeg: voice.at(8),
  adding: voice.on(8, 'adding'),
  audio: voice.on(8, 'audio'),
  minute: voice.on(8, 'minute'),
  cost: voice.at(9),
  pile: voice.on(9, 'pile up'),
  bury: voice.on(9, 'old ones bury'),
};
const birthA = [T.root, T.recruit, T.others, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => T.swell + 0.1 + i * 0.2)];

// ── the real runs, grown from a seed
const CT_C = { x: 500, y: 312 };
const CT = radialTree(19, 7, { r: 180, sx: 1.5, turn: 0.4 });
const FF = radialTree(36, 23, { r: 185, sx: 1.55, turn: 0.2 });
const SH = 'no-foreman-needed-2-shade';
// Ctags keeps five
const ctKeep = (() => {
  const r = mulberry32(5);
  const order = CT.map((_, i) => ({ i, k: r() + (i > 9 ? 0.25 : 0) })).sort((a, b) => b.k - a.k);
  return new Set(order.slice(0, 5).map((o) => o.i));
})();
const ctRetireOrder = CT.map((_, i) => i).filter((i) => !ctKeep.has(i));
// FFmpeg: some already retired, some waiting, the last one is the audio recruit
const FF_N = FF.length - 1;
const ffRetired = new Set([0, 2, 4, 7, 10, 15]);
const ffWaiting = new Set([5, 12, 21, 28]);
const ffPiles = [1, 9, 14, 19, 25, 31].filter((i) => !ffRetired.has(i) && !ffWaiting.has(i));
const birthFF = (i: number) => (i === FF_N ? T.adding : T.ffmpeg + 0.75 + (i / FF_N) * 1.5);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const cam = tl.channel<CameraState>('cam', { x: 640, y: 330, k: 2.4 }, cameraInterp);
  tl.tween(cam, { x: 712, y: 292, k: 2.1 }, { at: T.recruit, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 800, y: 268, k: 1.85 }, { at: T.fresh - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 772, y: 300, k: 1.8 }, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: T.swell - 0.1, dur: 1.8, ease: ease.move });
  const smat = tl.channel('smat', 0);
  tl.tween(smat, 1, { at: voice.on(0, 'SMAT'), dur: 0.5, ease: ease.enter });
  // a job posted for someone to claim: it sits there, and nobody needs it
  const unclaimed = tl.channel('unclaimed', 0);
  tl.tween(unclaimed, 1, { at: T.waiting, dur: 0.5, ease: ease.enter });
  tl.tween(unclaimed, 0, { at: T.note - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(smat, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const every = tl.channel('every', 0);
  tl.tween(every, 1, { at: T.recruit, dur: 0.6, ease: ease.enter });
  tl.tween(every, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });

  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: T.note, dur: 1.2, ease: ease.move });
  const noteLbl = tl.channel('noteLbl', 0);
  tl.tween(noteLbl, 1, { at: T.note + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(noteLbl, 0, { at: T.fresh - 0.3, dur: 0.4, ease: ease.enter });
  const fork = tl.channel('fork', 0);
  tl.tween(fork, 1, { at: T.fresh, dur: 0.7, ease: ease.move });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: T.copy, dur: 0.7, ease: ease.move });
  const ctxLbl = tl.channel('ctxLbl', 0);
  tl.tween(ctxLbl, 1, { at: T.privateCtx - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(fork, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(copy, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });

  const peers = tl.channel('peers', 0);
  tl.tween(peers, 1, { at: T.same, dur: 0.5, ease: ease.enter });
  tl.tween(peers, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const organizers = tl.channel('organizers', 0);
  tl.tween(organizers, 1, { at: T.grows, dur: 0.6, ease: ease.enter });
  tl.tween(organizers, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });

  // the kit labels and the cap
  const kit = tl.channel('kit', 0);
  tl.tween(kit, 1, { at: T.kit, dur: T.kitWake + 0.4 - T.kit, ease: ease.linear });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: T.caps - 0.1, dur: 1.0, ease: ease.move });
  const capLbl = tl.channel('capLbl', 0);
  tl.tween(capLbl, 1, { at: T.caps + 0.2, dur: 0.5, ease: ease.enter });
  const kitOut = tl.channel('kitOut', 1);
  tl.tween(kitOut, 0, { at: T.watch, dur: 0.6, ease: ease.enter });

  // the small tree folds into the first dot of the real run
  const fold = tl.channel('fold', 0);
  tl.tween(fold, 1, { at: T.watch + 0.2, dur: 1.4, ease: ease.move });
  const ct = tl.channel('ct', 1);
  tl.tween(ct, 19, { at: T.ctags, dur: T.nineteen + 0.1 - T.ctags, ease: ease.linear });
  const ctOut = tl.channel('ctOut', 0);
  tl.tween(ctOut, 14, { at: voice.on(7, 'shrank'), dur: voice.after(7, 'five') - voice.on(7, 'shrank'), ease: ease.linear });
  const ctName = tl.channel('ctName', 0);
  tl.tween(ctName, 1, { at: T.ctags, dur: 0.5, ease: ease.enter });
  tl.tween(ctName, 0, { at: T.ffmpeg, dur: 0.4, ease: ease.enter });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: T.five + 0.3, dur: 0.5, ease: ease.enter });
  const ctFold = tl.channel('ctFold', 0);
  tl.tween(ctFold, 1, { at: T.ffmpeg, dur: 0.75, ease: ease.move });
  const ffName = tl.channel('ffName', 0);
  tl.tween(ffName, 1, { at: T.ffmpeg + 0.3, dur: 0.5, ease: ease.enter });
  const minute = tl.channel('minute', 0);
  tl.tween(minute, 1, { at: T.minute, dur: 0.5, ease: ease.enter });
  tl.tween(minute, 0, { at: T.cost, dur: 0.5, ease: ease.enter });
  tl.tween(ffName, 0, { at: T.cost, dur: 0.5, ease: ease.enter });
  const bury = tl.channel('bury', 0);
  tl.tween(bury, 1, { at: T.bury, dur: 0.6, ease: ease.enter });

  return { tl, cam, life, smat, unclaimed, every, note, noteLbl, fork, copy, ctxLbl, peers, organizers, kit, ring, capLbl, kitOut, fold, ct, ctOut, ctName, arrow, ctFold, ffName, minute, bury };
}
const scene = buildScene();

const RING = { x: 710, y: 318, rx: 500, ry: 234 };
/** the cap's ring, drawn round from the top up to fraction u */
function ringPath(u: number) {
  const n = Math.max(2, Math.round(160 * u));
  let d = '';
  for (let k = 0; k <= n; k++) {
    const a = -Math.PI / 2 + (k / 160) * Math.PI * 2;
    d += `${k ? 'L' : 'M'}${(RING.x + Math.cos(a) * RING.rx).toFixed(1)},${(RING.y + Math.sin(a) * RING.ry).toFixed(1)}`;
  }
  return d;
}

/** A thread between a recruiter and its recruit, with a spark of work running along it. */
function Link({ x1, y1, x2, y2, o = 1, color = AMBER, spark = -1 }: { x1: number; y1: number; x2: number; y2: number; o?: number; color?: string; spark?: number }) {
  if (o <= 0.01) return null;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={5} opacity={0.08 * o} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2} opacity={0.55 * o} strokeLinecap="round" />
      {spark >= 0 && <circle cx={lerp(x1, x2, spark)} cy={lerp(y1, y2, spark)} r={2.8} fill="#fff1c8" opacity={o * Math.sin(Math.PI * spark)} />}
    </g>
  );
}

/** A tiny sound wave glyph */
function Wave({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  const hs = [6, 12, 18, 10, 15, 7];
  return (
    <g opacity={o}>
      <rect x={x - 6} y={y - 24} width={62} height={48} rx={10} fill="#1d150b" stroke={AMBER} strokeWidth={1.5} />
      {hs.map((h, i) => (
        <line key={i} x1={x + 4 + i * 8.5} x2={x + 4 + i * 8.5} y1={y - h} y2={y + h} stroke={CREAM} strokeWidth={4} strokeLinecap="round" />
      ))}
    </g>
  );
}

function SmallTree({ s, life, k }: { s: SceneState; life: number; k: number }) {
  const fold = s.get(scene.fold);
  if (fold >= 0.999) return null;
  const fork = s.get(scene.fork);
  const copy = s.get(scene.copy);
  const note = s.get(scene.note);
  const kit = s.get(scene.kit);
  const kitOut = s.get(scene.kitOut);
  // where each dot is: budding out of its parent, then folding into the next run's first dot
  const pos = A.map((n, i) => {
    const b = R(life, birthA[i], 0.7, ease.pop);
    const p = n.p >= 0 ? A[n.p] : n;
    const x = lerp(p.x, n.x, i === 0 ? 1 : b);
    const y = lerp(p.y, n.y, i === 0 ? 1 : b);
    return { x: lerp(x, CT_C.x, fold), y: lerp(y, CT_C.y, fold), b: R(life, birthA[i], 0.5, ease.enter) };
  });
  const rootLit = 1 - R(life, T.leaves, 0.8);
  const retLit = 1 - R(life, T.retire, 0.9);
  const waitOn = clamp(R(life, T.wait, 0.6) * (1 - R(life, T.wake + 0.55, 0.5)) + R(life, T.kitWait, 0.6));
  const spark = clamp((life - T.wake) / 0.6);
  const inner = (i: number) => (i >= 3 ? R(life, T.mind + (i - 3) * 0.12, 0.4, ease.enter) : 0);
  const op = 1 - fold;
  const ret = pos[RET];
  const wk = pos[WAKER];
  const flag = R(life, T.organize, 0.5, ease.pop) * (1 - R(life, voice.at(4), 0.5));
  // line 0: the recruiter keeps working while its recruit buds
  const working = R(life, T.recruit, 0.4, ease.enter) * (1 - R(life, voice.at(1), 0.6, ease.enter));
  const unclaimed = s.get(scene.unclaimed);
  const UNC = { x: 548, y: 236 };
  // line 1: the recruit's two possible starts
  const one = A[1];
  const freshP = { x: one.x + 150 * fork, y: one.y - 70 * fork };
  const copyP = { x: one.x + 150 * copy, y: one.y + 70 * copy };
  // the handoff note slides down the link from the recruiter to the recruit
  const noteP = { x: lerp(A[0].x, A[1].x, note), y: lerp(A[0].y, A[1].y, note) - 26 };
  const noteO = Math.min(1, note * 4) * (1 - R(life, T.fresh - 0.3, 0.4, ease.enter));
  // line 4: the retiring member's claims leave with it; its finished work stays on the tree
  const claimsIn = R(life, T.done, 0.5, ease.enter);
  const claimsGo = R(life, T.drops, 1.1, ease.move);
  const claimsO = claimsIn * (1 - claimsGo);
  const blockIn = R(life, T.done + 0.3, 0.6, ease.enter);
  const blockGlow = Math.sin(Math.PI * clamp((life - T.stays) / 1.4));
  const workLbl = R(life, T.stays, 0.5, ease.enter) * (1 - R(life, voice.at(5), 0.4, ease.enter));
  const BLOCK = { x: ret.x + 20, y: ret.y - 56 };
  // line 5: one waits because it is blocked, one because it has nothing to do
  const why = [R(life, T.blocked, 0.4, ease.enter), R(life, T.idle, 0.4, ease.enter)].map((u) => u * (1 - R(life, T.wake + 0.4, 0.5, ease.enter)));

  const kitLabels = [
    { text: 'recruit', at: T.kit, x: A[3].x - 34, y: A[3].y + 4, anchor: 'end' as const },
    { text: 'retire', at: T.kitRetire, x: ret.x - 32, y: ret.y + 6, anchor: 'end' as const },
    { text: 'wait', at: T.kitWait, x: 445, y: 446, anchor: 'middle' as const },
    { text: 'wake', at: T.kitWake, x: wk.x - 36, y: wk.y + 4, anchor: 'end' as const },
  ];
  // the labels each power gets while it is being told
  const told = [
    { text: 'retire', o: R(life, T.retire, 0.5, ease.enter) * (1 - R(life, voice.at(5), 0.4)), x: ret.x - 32, y: ret.y + 6, anchor: 'end' as const },
    { text: 'wait', o: R(life, T.wait, 0.5, ease.enter) * (1 - R(life, voice.at(6) - 0.2, 0.4)), x: 445, y: 446, anchor: 'middle' as const },
    { text: 'wake', o: R(life, T.wake, 0.5, ease.enter) * (1 - R(life, voice.at(6) - 0.2, 0.4)), x: wk.x - 36, y: wk.y + 4, anchor: 'end' as const },
  ];
  return (
    <g opacity={op}>
      {A.map((n, i) =>
        n.p >= 0 && pos[i].b > 0 ? <Link key={i} x1={pos[n.p].x} y1={pos[n.p].y} x2={pos[i].x} y2={pos[i].y} o={pos[i].b} spark={pos[i].b > 0.99 ? (life * 0.4 + i * 0.37) % 1 : -1} /> : null,
      )}
      {/* line 0: still at work, a pulse of work going out from the recruiter */}
      {working > 0.01 &&
        [0, 0.5].map((off) => {
          const u = (life * 0.9 + off) % 1;
          return <circle key={off} cx={pos[0].x} cy={pos[0].y} r={18 + u * 26} fill="none" stroke={AMBER} strokeWidth={1.6} opacity={working * (1 - u) * 0.7} />;
        })}
      {/* line 0: a job posted for someone to claim, that nobody needs */}
      {unclaimed > 0.01 && (
        <g opacity={unclaimed}>
          <rect x={UNC.x - 22} y={UNC.y - 15} width={44} height={30} rx={3} fill="none" stroke={QUIET} strokeWidth={1.4} strokeDasharray="3 3" />
          <Note x={UNC.x} y={UNC.y} w={40} h={26} rot={-4} opacity={0.75} lines={2} />
          <Label x={UNC.x} y={UNC.y + 18 + 18 / k} text="unclaimed" size={26 / k} color={QUIET} />
        </g>
      )}
      {/* line 1: fresh or a copy */}
      {fork > 0.01 && (
        <g opacity={fork}>
          <line x1={one.x} y1={one.y} x2={freshP.x} y2={freshP.y} stroke={AMBER} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
          <circle cx={freshP.x} cy={freshP.y} r={14} fill="#1a140b" stroke={AMBER} strokeWidth={2} />
          <circle cx={freshP.x} cy={freshP.y} r={19} fill="none" stroke={AMBER} strokeWidth={1.4} opacity={0.6} />
          <Label x={freshP.x + 22 + 14 / k} y={freshP.y + 2} text="fresh" size={32 / k} anchor="start" />
        </g>
      )}
      {copy > 0.01 && (
        <g opacity={copy}>
          <line x1={one.x} y1={one.y} x2={copyP.x} y2={copyP.y} stroke={AMBER} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
          <Worker x={copyP.x} y={copyP.y} r={14} glow={0.8} phase={life} />
          {Array.from({ length: 10 }, (_, k) => {
            const a = (k / 10) * Math.PI * 2 + life * 0.6;
            return <circle key={k} cx={copyP.x + Math.cos(a) * 30} cy={copyP.y + Math.sin(a) * 30} r={2.6} fill={CREAM} opacity={0.8} />;
          })}
          <Label x={copyP.x + 42} y={copyP.y + 2} text="private context" size={30 / k} anchor="start" color={CREAM} opacity={s.get(scene.ctxLbl)} />
        </g>
      )}
      {/* line 4: the finished work, a solid cream block that stays on the tree */}
      {blockIn > 0.01 && (
        <g opacity={blockIn}>
          <line x1={ret.x} y1={ret.y} x2={BLOCK.x} y2={BLOCK.y} stroke={CREAM} strokeWidth={2.5} opacity={0.6} />
          {blockGlow > 0.01 && <rect x={BLOCK.x - 32} y={BLOCK.y - 32} width={64} height={64} rx={12} fill={CREAM} opacity={0.22 * blockGlow} />}
          <rect x={BLOCK.x - 18} y={BLOCK.y - 18} width={36} height={36} rx={4} fill={CREAM} />
          <rect x={BLOCK.x - 18} y={BLOCK.y + 8} width={36} height={10} rx={2} fill="#000" opacity={0.18} />
          <line x1={BLOCK.x - 18} x2={BLOCK.x + 18} y1={BLOCK.y - 4} y2={BLOCK.y - 4} stroke="#b9a37a" strokeWidth={1.5} />
          <Label x={BLOCK.x} y={BLOCK.y - 40} text="finished work" size={30} color={CREAM} opacity={workLbl} />
        </g>
      )}
      {/* line 4: its claims, a gold square, lift off and dissolve */}
      {claimsO > 0.01 && (
        <g opacity={claimsO}>
          <g transform={`translate(${ret.x + 44},${ret.y - claimsGo * 70}) rotate(${claimsGo * 25}) scale(${1 - 0.4 * claimsGo})`}>
            <rect x={-13} y={-13} width={26} height={26} rx={4} fill={AMBER} />
            <rect x={-13} y={-13} width={26} height={26} rx={4} fill="none" stroke="#fff1c8" strokeWidth={1.5} opacity={0.6} />
          </g>
          <Label x={ret.x + 66} y={ret.y + 2 - claimsGo * 70} text="its claims" size={30} anchor="start" />
        </g>
      )}
      {pos.map((p, i) => {
        if (p.b <= 0.01) return null;
        const big = i === 1 ? R(life, T.same, 0.6, ease.pop) : 1;
        const r = (i === 1 ? lerp(10, 14, big) : 14) * Math.min(1, p.b * 1.3);
        const lit = i === 0 ? rootLit : i === RET ? retLit : 1;
        const glow =
          i === 0
            ? 0.4 * Math.sin(Math.PI * clamp((life - T.power) / 1.2)) + 0.3 * working * (0.5 + 0.5 * Math.sin(life * 5.5))
            : 0;
        return <Worker key={i} x={p.x} y={p.y} r={r} lit={lit} wait={WAITERS.includes(i) ? waitOn : 0} inner={inner(i)} phase={life} glow={glow} shade={SH} />;
      })}
      {/* line 5: why each one waits */}
      {why[0] > 0.01 && (
        <g opacity={why[0]}>
          <g transform={`translate(${pos[9].x + 38},${pos[9].y})`}>
            <path d="M-6,-14 H6 L14,-6 V6 L6,14 H-6 L-14,6 V-6 Z" fill={RUST} />
            <rect x={-8} y={-2.5} width={16} height={5} rx={1.5} fill="#fff1e8" />
          </g>
          <Label x={pos[9].x + 62} y={pos[9].y + 2} text="blocked" size={28} anchor="start" />
        </g>
      )}
      {why[1] > 0.01 && (
        <g opacity={why[1]}>
          <rect x={pos[10].x - 60} y={pos[10].y - 13} width={34} height={26} rx={3} fill="none" stroke={CREAM} strokeWidth={2} strokeDasharray="4 3" />
          <Label x={pos[10].x - 72} y={pos[10].y + 2} text="idle" size={28} anchor="end" />
        </g>
      )}
      {WAITERS.map((i) => (
        <PauseMark key={i} x={pos[i].x - 2} y={pos[i].y - 38} opacity={waitOn} />
      ))}
      {spark > 0 &&
        spark < 1 &&
        WAITERS.map((i) => (
          <g key={i}>
            <circle cx={lerp(wk.x, pos[i].x, spark)} cy={lerp(wk.y, pos[i].y, spark)} r={16} fill={AMBER} opacity={0.35} />
            <circle cx={lerp(wk.x, pos[i].x, spark)} cy={lerp(wk.y, pos[i].y, spark)} r={7} fill="#fff4d0" />
          </g>
        ))}
      <Flag x={pos[4].x + 6} y={pos[4].y - 20} up={flag} s={1.5} />
      <Note x={noteP.x} y={noteP.y} w={56} h={40} opacity={noteO} rot={-6} />
      <Label x={lerp(A[0].x, A[1].x, 0.5) - 10} y={A[1].y - 30 - 36 / k} text="handoff note" size={32 / k} color={CREAM} opacity={s.get(scene.noteLbl)} />
      {/* the first recruiter dims as it leaves; its name stays through the swell */}
      <Label x={A[0].x} y={A[0].y + 42 / k} text="recruiter retired" size={28 / k} color={QUIET} opacity={R(life, T.leaves, 0.5, ease.enter) * (1 - R(life, voice.at(4) - 0.1, 0.4, ease.enter))} />
      <Label x={A[1].x + 10} y={A[1].y - 26 - 34 / k} text="equal peers" size={32 / k} opacity={s.get(scene.peers)} />
      {told.map((l) => (
        <Label key={l.text} x={l.x} y={l.y} text={l.text} size={30 / k} anchor={l.anchor} opacity={l.o * (1 - span(kit, 0, 0.05))} color={l.text === 'retire' ? QUIET : INK} />
      ))}
      {kitLabels.map((l) => {
        const o = R(life, l.at, 0.4, ease.enter) * kitOut;
        return <Label key={l.text} x={l.x} y={l.y} text={l.text} size={32 / k} weight={700} anchor={l.anchor} color={AMBER} opacity={o} />;
      })}
    </g>
  );
}

function RunTree({
  nodes,
  c,
  life,
  births,
  litOf,
  waitOf,
  fold,
  r = 10,
}: {
  nodes: TreeNode[];
  c: { x: number; y: number };
  life: number;
  births: (i: number) => number;
  litOf: (i: number) => number;
  waitOf: (i: number) => number;
  fold: number;
  r?: number;
}) {
  const pos = nodes.map((n, i) => {
    const b = R(life, births(i), 0.55, ease.pop);
    const p = n.parent >= 0 ? nodes[n.parent] : n;
    const x = c.x + lerp(p.x, n.x, i === 0 ? 1 : b) * (1 - fold);
    const y = c.y + lerp(p.y, n.y, i === 0 ? 1 : b) * (1 - fold);
    return { x, y, b: i === 0 ? 1 : R(life, births(i), 0.4, ease.enter) };
  });
  return (
    <g opacity={1 - fold}>
      {nodes.map((n, i) =>
        n.parent >= 0 && pos[i].b > 0.01 ? (
          <Link key={i} x1={pos[n.parent].x} y1={pos[n.parent].y} x2={pos[i].x} y2={pos[i].y} o={pos[i].b * (0.45 + 0.55 * litOf(i))} spark={litOf(i) > 0.5 && pos[i].b > 0.99 ? (life * 0.5 + i * 0.37) % 1 : -1} />
        ) : null,
      )}
      {pos.map((p, i) => (p.b > 0.01 ? <Worker key={i} x={p.x} y={p.y} r={r * Math.min(1, p.b * 1.2)} lit={litOf(i)} wait={waitOf(i)} phase={life + i} shade={SH} /> : null))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const camS = s.get(scene.cam);
  const nA = birthA.reduce((n, b) => n + R(life, b, 0.8), 0);
  const fold = s.get(scene.fold);
  const ct = s.get(scene.ct);
  const ctOut = s.get(scene.ctOut);
  const ctFold = s.get(scene.ctFold);
  const ring = s.get(scene.ring);
  const kitOut = s.get(scene.kitOut);

  // Ctags: born in order up to `ct`, retired in order up to `ctOut`
  const ctBirth = (i: number) => (i === 0 ? 0 : T.ctags + ((i - 0.5) / 18) * (T.nineteen + 0.15 - T.ctags) - 0.25);
  const ctLit = (i: number) => {
    const k = ctRetireOrder.indexOf(i);
    return k < 0 ? 1 : 1 - clamp(ctOut - k);
  };
  const active = Math.max(1, Math.min(19, Math.floor(ct + 0.001)) - Math.floor(ctOut + 0.001));
  const showCt = fold > 0.5 && ctFold < 0.999;
  const showFF = ctFold > 0.5;
  const ffFold = 1 - R(life, T.ffmpeg + 0.7, 0.01);

  // FFmpeg notes piling up
  const pile = R(life, T.pile, 0.8, ease.enter);
  const bury = s.get(scene.bury);
  const flash = bury > 0 ? 0.5 + 0.5 * Math.cos((life - T.bury) * 5) : 0;


  return (
    <g>
      <Shade id={SH} />
      <Label x={640} y={96} text="SMAT" size={72} weight={800} color={AMBER} spacing={4} opacity={s.get(scene.smat)} />
      <Label x={640} y={160} text="any member can recruit" size={32} opacity={s.get(scene.every)} />

      <Camera {...camS}>
        <NestGlow id="no-foreman-needed-2-nestA" x={lerp(640, 710, nA / 10)} y={lerp(330, 318, nA / 10)} r={70 + 26 * nA} opacity={1 - fold} />
        <SmallTree s={s} life={life} k={camS.k} />
      </Camera>
      <Label x={710} y={58} text="more members, more organizers" size={32} opacity={s.get(scene.organizers)} />

      {/* the cap: a dotted ring closing round the whole team */}
      {ring > 0.01 && kitOut > 0.01 && <path d={ringPath(ring)} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" opacity={0.8 * kitOut} />}
      <Label x={RING.x} y={56} text="cap: 100 members (rebuild tests)" size={34} weight={700} opacity={s.get(scene.capLbl) * kitOut} />

      {/* Ctags */}
      <NestGlow id="no-foreman-needed-2-nestB" x={CT_C.x} y={CT_C.y} r={showFF ? 300 : 90 + 11 * Math.min(19, ct) - 5 * ctOut} opacity={fold * (showFF ? 1 - ffFold : 1)} />
      {/* the first member of the run, waiting to grow */}
      {showCt && ct < 1.5 &&
        [0, 0.5].map((off) => {
          const u = (life * 0.55 + off) % 1;
          return <circle key={off} cx={CT_C.x} cy={CT_C.y} r={16 + u * 70} fill="none" stroke={AMBER} strokeWidth={2} opacity={(1 - u) * 0.5 * (1.5 - ct)} />;
        })}
      {showCt && (
        <RunTree nodes={CT} c={CT_C} life={life} births={ctBirth} litOf={ctLit} waitOf={() => 0} fold={ctFold} r={13} />
      )}
      <Label x={1065} y={174} text="Ctags:" size={36} weight={700} color={INK} opacity={s.get(scene.ctName)} />
      <Label x={1065} y={214} text="a tool that indexes code" size={26} weight={600} color={QUIET} opacity={s.get(scene.ctName)} />
      <Label x={1065} y={318} text={String(active)} size={130} weight={800} color={AMBER} opacity={s.get(scene.ctName)} />
      <Label x={1065} y={428} text="19 → 5" size={36} weight={600} opacity={s.get(scene.arrow) * s.get(scene.ctName)} />

      {/* FFmpeg */}
      {showFF && (
        <g>
          <RunTree
            nodes={FF}
            c={CT_C}
            life={life}
            births={birthFF}
            litOf={(i) => (ffRetired.has(i) ? 0 : 1)}
            waitOf={(i) => (ffWaiting.has(i) ? 1 : 0)}
            fold={ffFold}
            r={11}
          />
          <Wave x={CT_C.x + FF[FF_N].x * 1.0 + (FF[FF_N].x >= 0 ? 24 : -82)} y={CT_C.y + FF[FF_N].y + (FF[FF_N].y >= 0 ? 30 : -30)} o={R(life, T.audio, 0.5, ease.enter)} />
          {pile > 0.01 &&
            ffPiles.map((i, k) => {
              const n = FF[i];
              const x = CT_C.x + n.x + 16;
              const y = CT_C.y + n.y - 26;
              return (
                <g key={i}>
                  {[0, 1, 2].map((j) => {
                    const u = clamp(pile * 4 - j - k * 0.3);
                    // the newest note is at the bottom of the pile; the old ones lie on top of it and go stale
                    const old = j > 0 ? bury : 0;
                    return <Note key={j} x={x + j * 5} y={y - j * 7} w={34} h={24} rot={(j - 1) * 8} opacity={u} stale={old * (0.75 + 0.25 * flash)} lines={1} glow={old * flash * 0.6} />;
                  })}
                </g>
              );
            })}
        </g>
      )}
      <Label x={1065} y={200} text="FFmpeg" size={36} weight={700} color={QUIET} opacity={s.get(scene.ffName)} />
      <Label x={1065} y={258} text="minute" size={34} opacity={s.get(scene.minute)} />
      <Label x={1065} y={376} text="106" size={120} weight={800} color={AMBER} opacity={s.get(scene.minute)} />
      <Label x={1065} y={290} text="Old notes" size={42} weight={700} color={RUST} opacity={s.get(scene.bury)} />
      <Label x={1065} y={346} text="bury new ones" size={42} weight={700} color={RUST} opacity={s.get(scene.bury)} />
    </g>
  );
}
export const vizScene = () => scene;
