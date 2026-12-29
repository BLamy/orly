// Teach Without the Robot, chapter 3: 100 raw captures pass a mapping-and-cleaning gate and a simulated-robot replay
// gate, thinning to 96; one survivor grows into an annotated, reviewed, traceable episode card.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  CAM,
  Check,
  DIM,
  EpisodeCard,
  GOOD,
  GREY,
  INK,
  Label,
  ORANGE,
  PULSE,
  RIG,
  Ribbon,
  SOFT,
  Strike,
  VIOLET,
  VIOLET_LIT,
  bump,
  clamp01,
  lerp,
  steps,
  vis,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);

// ── the grid of 100 raw captures (an example batch; 98 and 96 are the paper's rates applied to it) ──
const COLS = 10;
const CW = 42;
const CH = 29;
const PX = 50;
const PY = 36;
const GX0 = 64;
const GY0 = 140;
const cardXY = (i: number): Pt => [GX0 + (i % COLS) * PX, GY0 + Math.floor(i / COLS) * PY];
const RECOMPUTE = [34, 47, 58];
const DROP1 = [83, 96];
const DROP_KIN = 41;
const DROP_DYN = 77;
const CHOSEN = 44;
const FLAGGED = [3, 15, 22, 44, 51, 60, 66, 72, 89, 93];
const LOWCONF = new Set([15, 51, 72, 93]);

// ── the simulated robot ──
const BASE: Pt = [760, 450];
const L1 = 118;
const L2 = 98;
function arm(a1: number, rel: number): { e: Pt; tip: Pt; a2: number } {
  const e: Pt = [BASE[0] + L1 * Math.cos(a1), BASE[1] - L1 * Math.sin(a1)];
  const a2 = a1 + rel;
  return { e, tip: [e[0] + L2 * Math.cos(a2), e[1] - L2 * Math.sin(a2)], a2 };
}

// L0 ribbon
const RIB = (() => {
  const pts: Pt[] = [];
  for (let k = 0; k <= 60; k++) {
    const u = k / 60;
    pts.push([90 + 470 * u, 320 + 95 * Math.sin(u * 7.5) * (0.6 + 0.4 * u) - 50 * u]);
  }
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
})();

// pixel texture for the mini video frames
const PR = mulberry32(331);
const PIX = Array.from({ length: 6 }, () => Array.from({ length: 20 }, () => Math.floor(PR() * 4)));
const PIXC = ['#2b3550', '#56658a', '#a08a6a', '#5f7d78'];

// ── the big card ──
const BIG = { x: 400, y: 112, w: 800, h: 370 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const end = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, end, { at: 0, dur: end, ease: ease.linear });

  // line 0: a ribbon, and a robot that has not tried it
  const ribbon = tl.channel('ribbon', 0);
  tl.tween(ribbon, 1, { at: 0, dur: 1.4, ease: ease.draw });
  const ribbonOut = steps(tl, 'ribbonOut', 0, [[voice.at(1), 1, 1.0]]);
  const recLbl = vis(tl, 'recLbl', voice.on(0, 'reconstructed') - 0.1, voice.at(1));
  const ghost = vis(tl, 'ghost', 0.2, voice.at(1) + 0.2, 0.8, 0.6);
  const ghostQ = vis(tl, 'ghostQ', voice.on(0, 'claim') - 0.1, voice.at(1) + 0.2);
  const ghostLbl = vis(tl, 'ghostLbl', voice.on(0, 'motion') - 0.1, voice.at(1) + 0.2);

  // line 1: 100 cards, gate 1
  const cards = tl.channel('cards', 0);
  tl.tween(cards, 1, { at: voice.at(1) - 0.05, dur: 1.4, ease: ease.linear });
  const rawLbl = vis(tl, 'rawLbl', voice.at(1), voice.on(2, 'About') - 0.2);
  const gate1 = tl.channel('gate1', 0);
  tl.tween(gate1, 1, { at: voice.on(1, 'first gate') - 0.1, dur: voice.end(1) - voice.on(1, 'first gate') + 0.1, ease: ease.linear });
  const g1Lbl = vis(tl, 'g1Lbl', voice.on(1, 'first gate') - 0.1, voice.end(1) + 0.4);
  const recompute = tl.channel('recompute', 0);
  tl.tween(recompute, 1, { at: voice.on(1, 'recomputing') - 0.05, dur: 2.2, ease: ease.linear });
  const recLbl2 = vis(tl, 'recLbl2', voice.on(1, 'recomputing') - 0.05, voice.end(1) + 0.4);
  const drop1 = tl.channel('drop1', 0);
  tl.tween(drop1, 1, { at: voice.on(1, 'removing') - 0.05, dur: 1.6, ease: ease.linear });
  const remLbl = vis(tl, 'remLbl', voice.on(1, 'removing') - 0.05, voice.end(1) + 0.4);

  // line 2: 98%
  const n98 = vis(tl, 'n98', voice.on(2, 'ninety-eight') - 0.05, voice.end(5) + 0.5);
  const n98sub = vis(tl, 'n98sub', voice.on(2, 'raw') - 0.1, voice.at(5) - 0.2);
  const g1name = vis(tl, 'g1name', voice.at(5), voice.end(5) + 0.5);

  // line 3: gate 2, retarget and replay
  const robot = vis(tl, 'robot', voice.at(3) - 0.1, voice.end(5) + 0.5, 0.7);
  const g2Lbl = vis(tl, 'g2Lbl', voice.at(3) - 0.1, voice.end(5) + 0.5);
  const retLbl = vis(tl, 'retLbl', voice.on(3, 'retargeted') - 0.1, voice.end(3) + 0.3);
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'retargeted'), dur: voice.end(5) - voice.on(3, 'retargeted'), ease: ease.linear });
  const replay = vis(tl, 'replay', voice.on(3, 'replayed') - 0.1, voice.end(5) + 0.5, 0.6);

  // line 4: infeasible motion
  const kin = steps(tl, 'kin', 0, [
    [voice.on(4, 'Kinematically') - 0.05, 1, 0.9],
    [voice.on(4, 'dynamically') - 0.3, 0, 0.6],
  ]);
  const dyn = steps(tl, 'dyn', 0, [
    [voice.on(4, 'dynamically') - 0.05, 1, 1.0],
    [voice.on(4, 'training') - 0.1, 0, 0.8],
  ]);
  const kinLbl = vis(tl, 'kinLbl', voice.on(4, 'Kinematically') - 0.05, voice.end(4) + 0.4);
  const dynLbl = vis(tl, 'dynLbl', voice.on(4, 'dynamically') - 0.05, voice.end(4) + 0.4);
  const dropK = tl.channel('dropK', 0);
  tl.tween(dropK, 1, { at: voice.on(4, 'Kinematically') + 0.6, dur: 1.6, ease: ease.linear });
  const dropD = tl.channel('dropD', 0);
  tl.tween(dropD, 1, { at: voice.on(4, 'dynamically') + 0.6, dur: 1.6, ease: ease.linear });
  const discLbl = vis(tl, 'discLbl', voice.on(4, 'discarded') - 0.05, voice.end(4) + 0.4);

  // line 5: 98% × 98% ≈ 96%
  const x98 = vis(tl, 'x98', voice.on(5, 'ninety-eight') - 0.05, voice.end(5) + 0.5);
  const serial = vis(tl, 'serial', voice.on(5, 'serial') - 0.05, voice.end(5) + 0.5);
  const n96 = vis(tl, 'n96', voice.on(5, 'ninety-six') - 0.05, voice.end(5) + 0.5);
  const thumbLbl = vis(tl, 'thumbLbl', voice.end(5) + 0.9, undefined, 0.6);
  const glow96 = vis(tl, 'glow96', voice.on(5, 'ninety-six'), voice.on(5, 'ninety-six') + 1.4, 0.4, 0.8);

  // line 6: one card grows; draft labels
  const shrink = steps(tl, 'shrink', 0, [
    [voice.end(5) + 0.6, 1, 1.1],
    [voice.at(7) - 0.1, 0.5, 1.0],
    [voice.at(8) - 0.3, 1, 1.0],
  ]);
  const big = steps(tl, 'big', 0, [
    [voice.at(6) - 0.2, 1, 1.1],
    [voice.at(7) - 0.1, 0, 1.0],
    [voice.at(8) - 0.3, 1, 1.0],
  ]);
  const pen = vis(tl, 'pen', voice.on(6, 'annotation') - 0.1, voice.end(6) + 0.3);
  const d1 = tl.channel('d1', 0);
  tl.tween(d1, 1, { at: voice.on(6, 'task') - 0.05, dur: 1.2, ease: ease.linear });
  const d2 = vis(tl, 'd2', voice.on(6, 'subtask') - 0.05, undefined, 0.6);
  const d3 = vis(tl, 'd3', voice.on(6, 'object') - 0.05, undefined, 0.5);
  const d4 = vis(tl, 'd4', voice.on(6, 'abnormal') - 0.05, undefined, 0.5);
  const d5 = vis(tl, 'd5', voice.on(6, 'uncertainty') - 0.05, undefined, 0.6);

  // line 7: reviewers on flagged cards
  const reviewer = vis(tl, 'reviewer', voice.at(7) - 0.1, voice.end(7) + 0.4, 0.6);
  const flag = vis(tl, 'flag', voice.on(7, 'flagged') - 0.1, voice.end(7) + 0.4, 0.4);
  const pull = tl.channel('pull', 0);
  tl.tween(pull, 1, { at: voice.on(7, 'flagged') + 0.3, dur: 2.6, ease: ease.move });
  tl.tween(pull, 0, { at: voice.end(7) + 0.3, dur: 0.9, ease: ease.move });
  const revLbl = vis(tl, 'revLbl', voice.on(7, 'flagged') - 0.1, voice.end(7) + 0.4);
  const raw = vis(tl, 'raw', voice.on(7, 'instead') - 0.1, voice.end(7) + 0.4);
  const rawX = vis(tl, 'rawX', voice.on(7, 'every raw'), undefined, 0.5);

  // line 8: the final episode
  const f1 = vis(tl, 'f1', voice.on(8, 'synchronized') - 0.05, undefined, 0.6);
  const f2 = vis(tl, 'f2', voice.on(8, 'calibrated') - 0.05, undefined, 0.6);
  const f3 = vis(tl, 'f3', voice.on(8, 'gripper') - 0.05, undefined, 0.6);
  const f4 = vis(tl, 'f4', voice.on(8, 'language') - 0.05, undefined, 0.6);
  const f5 = vis(tl, 'f5', voice.on(8, 'boundaries') - 0.05, undefined, 0.6);
  const f6 = vis(tl, 'f6', voice.on(8, 'traceable') - 0.05, undefined, 0.7);
  const draft = steps(tl, 'draft', 1, [[voice.at(8) - 0.3, 0, 0.6]]);

  return {
    tl, life, ribbon, ribbonOut, recLbl, ghost, ghostQ, ghostLbl, cards, rawLbl, gate1, g1Lbl, recompute, recLbl2, drop1, remLbl,
    n98, n98sub, g1name, robot, g2Lbl, retLbl, scan, replay, kin, dyn, kinLbl, dynLbl, dropK, dropD, discLbl, x98, serial,
    n96, thumbLbl, glow96, shrink, big, pen, d1, d2, d3, d4, d5, reviewer, flag, pull, revLbl, raw, rawX, f1, f2, f3, f4, f5, f6, draft,
  };
}
const scene = buildScene();

function Robot({ a1, rel, opacity, ghost = false, hot = 0, limit = 0, heavy = 0 }: { a1: number; rel: number; opacity: number; ghost?: boolean; hot?: number; limit?: number; heavy?: number }) {
  if (opacity <= 0.01) return null;
  const { e, tip, a2 } = arm(a1, rel);
  const col = ghost ? '#7c8199' : SOFT;
  const dash = ghost ? '3 12' : undefined;
  const g1: Pt = [tip[0] + 18 * Math.cos(a2 + 0.5), tip[1] - 18 * Math.sin(a2 + 0.5)];
  const g2: Pt = [tip[0] + 18 * Math.cos(a2 - 0.5), tip[1] - 18 * Math.sin(a2 - 0.5)];
  return (
    <g opacity={opacity} strokeLinecap="round" strokeLinejoin="round">
      {!ghost && <rect x={BASE[0] - 46} y={BASE[1] + 8} width={92} height={18} rx={6} fill="#2a2f40" stroke={col} strokeWidth={2} />}
      <path d={`M${BASE[0]},${BASE[1]} L${e[0]},${e[1]} L${tip[0]},${tip[1]}`} fill="none" stroke={col} strokeWidth={ghost ? 9 : 24} strokeDasharray={dash} opacity={ghost ? 1 : 0.95} />
      {!ghost && <path d={`M${BASE[0]},${BASE[1]} L${e[0]},${e[1]} L${tip[0]},${tip[1]}`} fill="none" stroke="#2c3042" strokeWidth={16} />}
      <path d={`M${g1[0]},${g1[1]} L${tip[0]},${tip[1]} L${g2[0]},${g2[1]}`} fill="none" stroke={col} strokeWidth={ghost ? 4 : 6} strokeDasharray={ghost ? '3 6' : undefined} />
      <circle cx={BASE[0]} cy={BASE[1]} r={ghost ? 9 : 15} fill={hot > 0.01 ? BAD : '#2c3042'} fillOpacity={hot > 0.01 ? 0.3 + 0.7 * hot : 1} stroke={col} strokeWidth={3} strokeDasharray={ghost ? '3 4' : undefined} />
      <circle cx={e[0]} cy={e[1]} r={ghost ? 8 : 12} fill={limit > 0.5 ? BAD : '#2c3042'} stroke={limit > 0.5 ? BAD : col} strokeWidth={3} strokeDasharray={ghost ? '3 4' : undefined} />
      {limit > 0.01 && (
        <path d={`M${e[0] + 34 * Math.cos(a1 + Math.PI - 0.6)},${e[1] - 34 * Math.sin(a1 + Math.PI - 0.6)} A34,34 0 0 1 ${e[0] + 34 * Math.cos(a2)},${e[1] - 34 * Math.sin(a2)}`} fill="none" stroke={BAD} strokeWidth={5} opacity={limit} />
      )}
      {heavy > 0.01 && (
        <g opacity={heavy}>
          <line x1={tip[0]} y1={tip[1]} x2={tip[0]} y2={tip[1] + 22} stroke={SOFT} strokeWidth={2} />
          <rect x={tip[0] - 24} y={tip[1] + 22} width={48} height={38} rx={5} fill="#3a2a2e" stroke={BAD} strokeWidth={2.5} />
          <path d={`M${tip[0] - 8},${tip[1] + 34} h16 M${tip[0]},${tip[1] + 28} v24`} stroke={BAD} strokeWidth={3} transform={`rotate(45,${tip[0]},${tip[1] + 41})`} />
        </g>
      )}
    </g>
  );
}

function MiniFrames({ x, y, w, h, t, opacity = 1 }: { x: number; y: number; w: number; h: number; t: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const fw = (w - 2 * 6) / 3;
  const fh = (h - 6) / 2;
  return (
    <g opacity={opacity}>
      {PIX.map((px, i) => {
        const fx = x + (i % 3) * (fw + 6);
        const fy = y + Math.floor(i / 3) * (fh + 6);
        return (
          <g key={i}>
            <rect x={fx} y={fy} width={fw} height={fh} rx={4} fill="#141a2a" stroke={CAM} strokeWidth={1.5} />
            {px.map((c, j) => (
              <rect key={j} x={fx + 2 + (j % 5) * ((fw - 4) / 5)} y={fy + 2 + Math.floor(j / 5) * ((fh - 4) / 4)} width={(fw - 4) / 5 - 1} height={(fh - 4) / 4 - 1} fill={PIXC[(c + Math.floor(t * 1.5 + j)) % 4 === 0 && j % 3 === 0 ? (c + 1) % 4 : c]} />
            ))}
          </g>
        );
      })}
      <line x1={x + w * 0.62} y1={y - 6} x2={x + w * 0.62} y2={y + h + 6} stroke={PULSE} strokeWidth={2.5} />
    </g>
  );
}

function Person({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y - 60 * s} r={30 * s} fill="#2f2549" stroke={RIG} strokeWidth={2.6} />
      <path d={`M${x - 62 * s},${y + 60 * s} Q${x - 60 * s},${y - 20 * s} ${x},${y - 22 * s} Q${x + 60 * s},${y - 20 * s} ${x + 62 * s},${y + 60 * s} Z`} fill="#2a2142" stroke={RIG} strokeWidth={2.6} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const cards = s.get(S.cards);
  const gate1 = s.get(S.gate1);
  const rec = s.get(S.recompute);
  const drop1 = s.get(S.drop1);
  const dropK = s.get(S.dropK);
  const dropD = s.get(S.dropD);
  const shrink = s.get(S.shrink);
  const big = s.get(S.big);
  const pull = s.get(S.pull);
  const flag = s.get(S.flag);
  const scan = s.get(S.scan);

  // grid placement: full, then a small thumbnail at the left
  const gk = lerp(1, 0.42, shrink);
  const gdx = lerp(0, -22, shrink);
  const gdy = lerp(0, 90, shrink);
  const G = (p: Pt): Pt => [GX0 + (p[0] - GX0) * gk + gdx, GY0 + (p[1] - GY0) * gk + gdy];

  // the robot's pose
  const kin = s.get(S.kin);
  const dyn = s.get(S.dyn);
  const ph = t * 1.6;
  const replay = s.get(S.replay);
  let a1 = 1.2 + 0.22 * Math.sin(ph) * replay;
  let rel = -1.05 + 0.4 * Math.sin(ph * 1.3) * replay;
  rel = lerp(rel, -2.95, kin);
  a1 = lerp(a1, 0.35 + 0.05 * Math.sin(t * 40) * dyn, dyn);
  rel = lerp(rel, -0.3, dyn);

  // the card being replayed right now
  const scanIdx = Math.min(99, Math.floor(scan * 100));
  const removed = (i: number) =>
    (DROP1.includes(i) && drop1 >= 1) || (i === DROP_KIN && dropK >= 1) || (i === DROP_DYN && dropD >= 1);

  const bigR = {
    x: lerp(G(cardXY(CHOSEN))[0], BIG.x, big),
    y: lerp(G(cardXY(CHOSEN))[1], BIG.y, big),
    w: lerp(CW * gk, BIG.w, big),
    h: lerp(CH * gk, BIG.h, big),
  };
  const draft = s.get(S.draft);
  const reviewer = s.get(S.reviewer);
  const REV: Pt = [1070, 290];

  return (
    <g>
      {/* ── line 0 ── */}
      {s.get(S.ribbon) > 0.001 && s.get(S.ribbonOut) < 1 && (
        <Ribbon d={RIB} color={ORANGE} width={7} draw={s.get(S.ribbon)} opacity={1 - s.get(S.ribbonOut)} />
      )}
      <Label x={320} y={190} size={34} color={ORANGE} opacity={s.get(S.recLbl)}>
        reconstructed
      </Label>
      <Robot a1={1.15 + 0.05 * Math.sin(t)} rel={-1.0} opacity={s.get(S.ghost)} ghost />
      {s.get(S.ghost) > 0.01 && (
        <Label x={BASE[0] + 20} y={290} size={96} weight={700} color={DIM} opacity={s.get(S.ghostQ)}>
          ?
        </Label>
      )}
      <Label x={BASE[0] + 20} y={150} size={32} color={INK} opacity={s.get(S.ghostLbl)}>
        but can the robot run it?
      </Label>

      {/* ── the grid ── */}
      {cards > 0.001 &&
        Array.from({ length: 100 }, (_, i) => {
          const app = clamp01(cards * 2.2 - (Math.hypot((i % 10) - 4.5, Math.floor(i / 10) - 4.5) / 6.4) * 1.2);
          if (app <= 0.001) return null;
          let [x, y] = G(cardXY(i));
          y += 2.2 * Math.sin(t * 1.3 - (i % 10) * 0.5 - Math.floor(i / 10) * 0.3) * gk;
          const w = CW * gk;
          const h = CH * gk;
          let tone: 'kept' | 'grey' | 'red' | 'lit' = 'kept';
          let o = app;
          let rot = 0;
          let glow = 0;
          // gate 1: recompute flicker, then a green ring
          if (RECOMPUTE.includes(i) && rec > 0) {
            const k = RECOMPUTE.indexOf(i);
            const u = clamp01(rec * 3 - k * 0.9);
            if (u > 0 && u < 0.6) tone = Math.floor(u * 12) % 2 ? 'lit' : 'grey';
            glow = u >= 0.6 ? bump((u - 0.6) / 0.4 * 0.5 + 0.5) : 0;
          }
          // drops
          const dropAt = DROP1.includes(i) ? clamp01(drop1 * 1.6 - DROP1.indexOf(i) * 0.6) : i === DROP_KIN ? dropK : i === DROP_DYN ? dropD : 0;
          if (dropAt > 0) {
            tone = DROP1.includes(i) ? 'grey' : 'red';
            const fall = clamp01((dropAt - 0.3) / 0.7);
            y += 220 * fall * fall * gk;
            x += 30 * fall * gk;
            rot = 50 * fall;
            o *= 1 - fall;
          }
          // the replay scan lights each card as it passes
          if (scan > 0 && scan < 1 && i === scanIdx && !removed(i)) glow = 1;
          if (i === CHOSEN && big > 0.001) return null;
          // flagged cards in line 7
          let fx = 0;
          let fy = 0;
          if (FLAGGED.includes(i) && pull > 0) {
            const k = FLAGGED.indexOf(i);
            const tx = REV[0] - 130 + (k % 5) * 52;
            const ty = REV[1] + 80 + Math.floor(k / 5) * 40;
            const u = clamp01(pull * 1.5 - k * 0.05);
            fx = (tx - x) * u;
            fy = (ty - y) * u;
          }
          const holes = removed(i);
          return (
            <g key={i}>
              {holes && <rect x={G(cardXY(i))[0]} y={G(cardXY(i))[1]} width={w} height={h} rx={Math.min(w, h) * 0.2} fill="none" stroke={GREY} strokeWidth={1.5} strokeDasharray="3 3" />}
              {o > 0.01 && <EpisodeCard x={x + fx} y={y + fy} w={w} h={h} tone={tone} opacity={o} rot={rot} glow={Math.max(glow, FLAGGED.includes(i) ? flag : 0)} />}
              {FLAGGED.includes(i) && flag > 0.01 && o > 0.01 && (
                LOWCONF.has(i) ? (
                  <rect x={x + fx + w * 0.15} y={y + fy + h * 0.62} width={w * 0.25} height={h * 0.18} fill={BAD} opacity={flag} />
                ) : (
                  <path d={`M${x + fx + w * 0.7},${y + fy + h * 0.85} v${-h * 0.6} l${w * 0.22},${h * 0.14} l${-w * 0.22},${h * 0.14}`} fill={BAD} stroke={BAD} strokeWidth={1.5} opacity={flag} />
                )
              )}
            </g>
          );
        })}
      {/* gate 1 band */}
      {gate1 > 0.001 && gate1 < 1 && (
        <g>
          <rect x={GX0 - 14} y={GY0 - 8 + gate1 * 10 * PY - 6} width={COLS * PX + 18} height={12} rx={6} fill={VIOLET_LIT} opacity={0.35} />
          <rect x={GX0 - 14} y={GY0 - 8 + gate1 * 10 * PY - 2} width={COLS * PX + 18} height={4} rx={2} fill="#e9dcff" />
        </g>
      )}
      <Label x={GX0} y={124} size={30} anchor="start" color={INK} opacity={s.get(S.rawLbl)}>
        100 raw captures
      </Label>
      <Label x={GX0 + COLS * PX + 24} y={GY0 + 20} size={30} anchor="start" color={VIOLET_LIT} opacity={s.get(S.g1Lbl)}>
        gate 1: mapping + cleaning
      </Label>
      <Label x={GX0 + COLS * PX + 24} y={GY0 + 4.6 * PY} size={30} anchor="start" color={GOOD} opacity={s.get(S.recLbl2)}>
        ↻ recompute
      </Label>
      <Label x={GX0 + COLS * PX + 24} y={GY0 + 8.9 * PY} size={30} anchor="start" color={DIM} opacity={s.get(S.remLbl)}>
        remove failures
      </Label>

      {/* ── gate 2: the simulated robot ── */}
      {s.get(S.robot) > 0.01 && (
        <g opacity={s.get(S.robot)}>
          <rect x={610} y={185} width={290} height={300} rx={20} fill="#121726" stroke="#5b6480" strokeWidth={2.5} />
          {scan > 0 && scan < 1 && !removed(scanIdx) && (() => {
            const c = G(cardXY(scanIdx));
            return <line x1={c[0] + CW / 2} y1={c[1] + CH / 2} x2={BASE[0] - 30} y2={BASE[1]} stroke={VIOLET_LIT} strokeWidth={2} opacity={0.6} />;
          })()}
          <Robot a1={a1} rel={rel} opacity={1} hot={dyn} limit={kin} heavy={dyn} />
        </g>
      )}
      <Label x={755} y={168} size={28} color={INK} opacity={s.get(S.g2Lbl)}>
        gate 2: replay in simulation
      </Label>
      <Label x={755} y={222} size={24} color={SOFT} opacity={s.get(S.retLbl)}>
        retarget to the target robot
      </Label>
      <Label x={755} y={222} size={28} color={BAD} opacity={s.get(S.kinLbl)}>
        can't reach
      </Label>
      <Label x={755} y={256} size={24} color={BAD} opacity={s.get(S.dynLbl)}>
        too much for its motors
      </Label>
      <Label x={1080} y={318} size={28} color={BAD} opacity={s.get(S.discLbl)}>
        discarded before training
      </Label>

      {/* ── the numbers ── */}
      {s.get(S.n98) > 0.01 && (
        <g opacity={s.get(S.n98)}>
          <Label x={1080} y={190} size={88} weight={700} color={INK}>
            98%
          </Label>
          <Label x={1080} y={228} size={28} color={SOFT} opacity={s.get(S.n98sub)}>
            98 of 100 pass gate 1
          </Label>
          <Label x={1080} y={226} size={26} color={VIOLET_LIT} opacity={s.get(S.g1name)}>
            gate 1
          </Label>
        </g>
      )}
      {s.get(S.x98) > 0.01 && (
        <g opacity={s.get(S.x98)}>
          <Label x={1080} y={318} size={88} weight={700} color={INK}>
            × 98%
          </Label>
          <Label x={1080} y={354} size={26} color={SOFT}>
            gate 2
          </Label>
        </g>
      )}
      {s.get(S.serial) > 0.01 && (
        <g opacity={s.get(S.serial)}>
          <Label x={1080} y={100} size={28} color={SOFT}>
            two serial gates
          </Label>
        </g>
      )}
      {s.get(S.n96) > 0.01 && (
        <g opacity={s.get(S.n96)}>
          <circle cx={1080} cy={418} r={90} fill={GOOD} opacity={0.14 * s.get(S.glow96)} />
          <Label x={1080} y={448} size={92} weight={700} color={GOOD}>
            ≈ 96%
          </Label>
          <Label x={1080} y={486} size={24} color={INK}>
            96 of 100 survive both gates
          </Label>
        </g>
      )}
      <Label x={G(cardXY(0))[0]} y={G(cardXY(0))[1] - 16} size={30} anchor="start" color={GOOD} opacity={s.get(S.thumbLbl)}>
        96 of 100
      </Label>

      {/* ── line 7: reviewer ── */}
      {reviewer > 0.01 && (
        <g opacity={reviewer}>
          <Person x={REV[0]} y={REV[1] - 30} s={1} />
          <Label x={REV[0]} y={REV[1] - 140} size={30} color={INK} opacity={s.get(S.revLbl)}>
            review flagged cards
          </Label>
        </g>
      )}
      {s.get(S.raw) > 0.01 && (
        <g opacity={s.get(S.raw)}>
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <rect x={560 + k * 12} y={170 + k * 12} width={250} height={120} rx={8} fill="#141a2a" stroke="#4a5370" strokeWidth={2} />
              {[0, 1, 2, 3, 4, 5, 6].map((j) => (
                <rect key={j} x={572 + k * 12 + j * 33} y={180 + k * 12} width={22} height={12} rx={2} fill="#2f3850" />
              ))}
            </g>
          ))}
          <Label x={709} y={350} size={30} color={DIM}>
            not all raw footage
          </Label>
          <Strike x1={560} x2={850} y={250} u={s.get(S.rawX)} />
        </g>
      )}

      {/* ── the big card ── */}
      {big > 0.001 && (
        <g>
          <rect x={bigR.x} y={bigR.y} width={bigR.w} height={bigR.h} rx={Math.min(28, bigR.h * 0.2)} fill="#1b1430" stroke={VIOLET_LIT} strokeWidth={3} />
          <rect x={bigR.x} y={bigR.y} width={bigR.w} height={bigR.h} rx={Math.min(28, bigR.h * 0.2)} fill={VIOLET} opacity={0.22} />
          {big > 0.97 && (
            <g>
              {/* draft labels, line 6 */}
              {draft > 0.01 && (
                <g opacity={draft}>
                  <Label x={BIG.x + 36} y={BIG.y + 52} size={30} anchor="start" color={VIOLET_LIT}>
                    draft labels
                  </Label>
                  <Label x={BIG.x + BIG.w - 32} y={BIG.y + 50} size={24} anchor="end" color={DIM}>
                    an example
                  </Label>
                  {s.get(S.d1) > 0.01 && (
                    <g>
                      <defs>
                        <clipPath id="hifi-umi-3-type">
                          <rect x={BIG.x + 30} y={BIG.y + 80} width={720 * s.get(S.d1)} height={60} />
                        </clipPath>
                      </defs>
                      <g clipPath="url(#hifi-umi-3-type)">
                        <Label x={BIG.x + 36} y={BIG.y + 122} size={34} anchor="start" color={INK} weight={500}>
                          “put the cup on the plate”
                        </Label>
                      </g>
                    </g>
                  )}
                  {s.get(S.d2) > 0.01 && (
                    <g opacity={s.get(S.d2)}>
                      <rect x={BIG.x + 36} y={BIG.y + 170} width={560} height={16} rx={8} fill="#3a3355" />
                      {[0, 0.3, 0.62, 1].map((u, k) => (
                        <line key={k} x1={BIG.x + 36 + 560 * u} y1={BIG.y + 158} x2={BIG.x + 36 + 560 * u} y2={BIG.y + 198} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={clamp01(s.get(S.d2) * 4 - k * 0.8)} />
                      ))}
                      <Label x={BIG.x + 620} y={BIG.y + 188} size={28} anchor="start" color={SOFT}>
                        boundaries
                      </Label>
                    </g>
                  )}
                  {s.get(S.d3) > 0.01 && (
                    <g opacity={s.get(S.d3)}>
                      <circle cx={BIG.x + 80} cy={BIG.y + 268} r={36} fill={PULSE} opacity={0.15 + 0.1 * Math.sin(t * 3)} />
                      <path d={`M${BIG.x + 64},${BIG.y + 250} h32 l-4,38 h-24 Z`} fill="#c9a36a" stroke="#f3dcb1" strokeWidth={2} />
                      <path d={`M${BIG.x + 96},${BIG.y + 258} q12,4 0,20`} fill="none" stroke="#f3dcb1" strokeWidth={3} />
                      <Label x={BIG.x + 130} y={BIG.y + 280} size={28} anchor="start" color={INK}>
                        object: cup
                      </Label>
                    </g>
                  )}
                  {s.get(S.d4) > 0.01 && (
                    <g opacity={s.get(S.d4)}>
                      <path d={`M${BIG.x + 36 + 560 * 0.8},${BIG.y + 200} v-62 l30,12 l-30,12`} fill={BAD} stroke={BAD} strokeWidth={3} strokeLinejoin="round" />
                      <Label x={BIG.x + 36 + 560 * 0.8} y={BIG.y + 236} size={26} color={BAD}>
                        abnormal event
                      </Label>
                    </g>
                  )}
                  {s.get(S.d5) > 0.01 && (
                    <g opacity={s.get(S.d5)}>
                      <rect x={BIG.x + 36} y={BIG.y + 328} width={240} height={20} rx={10} fill="#3a3355" />
                      <rect x={BIG.x + 36} y={BIG.y + 328} width={240 * 0.32 * s.get(S.d5)} height={20} rx={10} fill={BAD} />
                      <Label x={BIG.x + 296} y={BIG.y + 346} size={28} anchor="start" color={INK}>
                        confidence: low
                      </Label>
                    </g>
                  )}
                </g>
              )}
              {/* final episode, line 8 */}
              {draft < 0.99 && (
                <g opacity={1 - draft}>
                  <Label x={BIG.x + 36} y={BIG.y + 52} size={32} anchor="start" color={VIOLET_LIT}>
                    one episode
                  </Label>
                  <MiniFrames x={BIG.x + 36} y={BIG.y + 80} w={230} h={110} t={t} opacity={s.get(S.f1)} />
                  <Label x={BIG.x + 151} y={BIG.y + 226} size={26} color={INK} opacity={s.get(S.f1)}>
                    video
                  </Label>
                  {s.get(S.f2) > 0.01 && (
                    <g opacity={s.get(S.f2)}>
                      <Ribbon d={`M${BIG.x + 300},${BIG.y + 170} C${BIG.x + 350},${BIG.y + 80} ${BIG.x + 420},${BIG.y + 180} ${BIG.x + 520},${BIG.y + 100}`} color={VIOLET_LIT} width={5} draw={s.get(S.f2)} />
                      <Ribbon d={`M${BIG.x + 300},${BIG.y + 130} C${BIG.x + 370},${BIG.y + 190} ${BIG.x + 440},${BIG.y + 90} ${BIG.x + 520},${BIG.y + 150}`} color={ORANGE} width={5} draw={s.get(S.f2)} />
                      <Label x={BIG.x + 410} y={BIG.y + 226} size={26} color={INK}>
                        trajectories
                      </Label>
                    </g>
                  )}
                  {s.get(S.f3) > 0.01 && (
                    <g opacity={s.get(S.f3)}>
                      <circle cx={BIG.x + 660} cy={BIG.y + 135} r={46} fill="none" stroke={SOFT} strokeWidth={3} />
                      <line x1={BIG.x + 660} y1={BIG.y + 135} x2={BIG.x + 660 + 38 * Math.cos(-0.8 + 0.3 * Math.sin(t))} y2={BIG.y + 135 + 38 * Math.sin(-0.8 + 0.3 * Math.sin(t))} stroke={RIG} strokeWidth={5} strokeLinecap="round" />
                      <Label x={BIG.x + 660} y={BIG.y + 226} size={26} color={INK}>
                        gripper state
                      </Label>
                    </g>
                  )}
                  {s.get(S.f4) > 0.01 && (
                    <Label x={BIG.x + 36} y={BIG.y + 284} size={28} anchor="start" color={INK} weight={500} opacity={s.get(S.f4)}>
                      “put the cup on the plate”
                    </Label>
                  )}
                  {s.get(S.f5) > 0.01 && (
                    <g opacity={s.get(S.f5)}>
                      <rect x={BIG.x + 440} y={BIG.y + 266} width={170} height={12} rx={6} fill="#3a3355" />
                      {[0, 0.3, 0.62, 1].map((u, k) => (
                        <line key={k} x1={BIG.x + 440 + 170 * u} y1={BIG.y + 256} x2={BIG.x + 440 + 170 * u} y2={BIG.y + 288} stroke={INK} strokeWidth={4} strokeLinecap="round" />
                      ))}
                      <Label x={BIG.x + 630} y={BIG.y + 284} size={26} anchor="start" color={INK}>
                        boundaries
                      </Label>
                    </g>
                  )}
                  {s.get(S.f6) > 0.01 && (
                    <g opacity={s.get(S.f6)}>
                      <rect x={BIG.x + 24} y={BIG.y + 310} width={BIG.w - 48} height={44} rx={12} fill="#120e20" stroke={GOOD} strokeWidth={2} />
                      <Label x={BIG.x + 44} y={BIG.y + 342} size={26} anchor="start" color={GOOD}>
                        quality history
                      </Label>
                      {[0, 1, 2].map((k) => {
                        const cx = BIG.x + 330 + k * 150;
                        const u = clamp01(s.get(S.f6) * 3 - k * 0.6);
                        return (
                          <g key={k} opacity={u}>
                            <circle cx={cx} cy={BIG.y + 332} r={15} fill="none" stroke={GOOD} strokeWidth={2.5} />
                            {k === 0 && <rect x={cx - 7} y={BIG.y + 325} width={14} height={14} rx={3} fill={GOOD} />}
                            {k === 1 && <circle cx={cx} cy={BIG.y + 328} r={6} fill={GOOD} />}
                            {k === 2 && <Check x={cx} y={BIG.y + 332} s={16} />}
                            {k < 2 && <line x1={cx + 20} y1={BIG.y + 332} x2={cx + 130} y2={BIG.y + 332} stroke={GOOD} strokeWidth={2} strokeDasharray="4 5" />}
                          </g>
                        );
                      })}
                    </g>
                  )}
                </g>
              )}
            </g>
          )}
          {s.get(S.pen) > 0.01 && big > 0.97 &&
            (() => {
              const d = [s.get(S.d1), s.get(S.d2), s.get(S.d3), s.get(S.d4), s.get(S.d5)];
              const spots: Pt[] = [
                [BIG.x + 36 + 560 * s.get(S.d1), BIG.y + 126],
                [BIG.x + 600, BIG.y + 180],
                [BIG.x + 104, BIG.y + 292],
                [BIG.x + 520, BIG.y + 150],
                [BIG.x + 36 + 77 * d[4], BIG.y + 345],
              ];
              let k = 0;
              for (let j = 0; j < 5; j++) if (d[j] > 0.01) k = j;
              const p = spots[k];
              const o = s.get(S.pen);
              return (
                <g opacity={o}>
                  <g transform={`translate(${p[0]},${p[1]}) rotate(35)`}>
                    <rect x={-6} y={-52} width={12} height={38} rx={4} fill={PULSE} />
                    <path d="M-6,-14 L6,-14 L0,0 Z" fill="#fff5c4" />
                  </g>
                  <Label x={Math.min(p[0] + 40, BIG.x + BIG.w - 150)} y={BIG.y - 18} size={26} anchor="start" color={PULSE}>
                    annotation model
                  </Label>
                </g>
              );
            })()}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
