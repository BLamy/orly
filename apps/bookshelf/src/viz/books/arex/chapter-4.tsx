// The Answer Audits Itself, chapter 4: one history ribbon piles up, is buried and blindly cut, then folds by
// meaning into one compact state card; clutter falls away and fresh steps grow after the card.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER, DIM, GREEN, GREEN_HI, GREY, INK, MONO, ROSE, SLATE, T, Glow, Cross, Flag, clamp, lerp, mix, smooth, stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'arex-4';

// ───────────── the made-up run ─────────────
type Kind = 'E' | 'F' | 'C' | 'D' | 'P' | 'cand' | 'sup' | 'unres' | 'rej' | 'next';
const SEQ: Kind[] = ['E', 'F', 'cand', 'D', 'C', 'E', 'F', 'P', 'D', 'sup', 'E', 'C', 'F', 'D', 'P', 'unres', 'E', 'D', 'C', 'rej', 'F', 'P', 'E', 'next'];
const N = SEQ.length;
const ORANGE = '#f08a3a';
const CAND = '#8fbcff';
const baseFill: Record<Kind, string> = {
  E: GREEN, F: '#3b4652', C: ORANGE, D: '#56626f', P: '#3b4652', cand: SLATE, sup: SLATE, unres: SLATE, rej: SLATE, next: SLATE,
};
const stateFill: Partial<Record<Kind, string>> = { cand: CAND, unres: AMBER, rej: ROSE, next: '#e6edf6' };
// when each kind joins the ribbon (line 0)
const JOIN: Record<Kind, string> = { E: 'evidence', F: 'failed', C: 'conflicts', D: 'duplicates', P: 'plans', cand: '', sup: '', unres: '', rej: '', next: '' };

// ───────────── layouts ─────────────
const RX = 64, RY = 210, RW = 40, RH = 160, RP = 48; // the ribbon
const EXTRA = 20; // more messages pile in (line 1)
const CP = (1216 - RX) / (N + EXTRA); // crushed pitch
const CUT = 14; // the oldest third (of the crushed ribbon) is cut off
const TW = 34, TH = 46; // folded tiles

// the compact state card
const SC = { x: 110, y: 120, w: 580, h: 350 };
const ROWS = [
  { name: 'verified findings', y: 178 },
  { name: 'candidates', y: 240 },
  { name: 'unresolved constraints', y: 302 },
  { name: 'concerns + rejections', y: 364 },
  { name: 'next plan', y: 426 },
];
const TILE_X = 430;
// junk piles at the right
const JUNK = [
  { name: 'duplicates', kinds: ['D'] as Kind[], y: 196 },
  { name: 'replaced conclusions', kinds: ['sup'] as Kind[], y: 286 },
  { name: 'obsolete plans', kinds: ['P'] as Kind[], y: 376 },
  { name: '', kinds: ['F'] as Kind[], y: 466 },
];
const JX = 820;

/** where a cell sits once folded by meaning */
const FOLD = (() => {
  const count: Record<string, number> = {};
  return SEQ.map((k) => {
    const n = (count[k] = (count[k] ?? 0) + 1) - 1;
    const row = k === 'E' ? 0 : k === 'cand' ? 1 : k === 'unres' ? 2 : k === 'C' ? 3 : k === 'rej' ? 3 : k === 'next' ? 4 : -1;
    if (row >= 0) {
      const off = k === 'rej' ? 3 : n;
      return { x: TILE_X + off * (TW + 8), y: ROWS[row].y - TH / 2 - 8, row, junk: -1 };
    }
    const j = JUNK.findIndex((q) => q.kinds.includes(k));
    return { x: JX + n * (TW + 8), y: JUNK[j].y - TH / 2 - 8, row: -1, junk: j };
  });
})();
const ROW_OF = (row: number) => SEQ.map((_, i) => i).filter((i) => FOLD[i].row === row);

// fresh steps after the compact state (lines 6–8)
const NEW_N = 9;
const NX = 590, NY = 186, NW = 38, NH = 104, NP = 46;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 340, k: 1 }, cameraInterp);
  const turn = tl.channel('turn', 0);
  const band = tl.channel('band', 0);
  const others = tl.channel('others', 0);
  const join = (['E', 'F', 'C', 'D', 'P'] as Kind[]).map((k) => tl.channel(`join${k}`, 0));
  const header = tl.channel('header', 0);
  const kindLabels = tl.channel('kindLabels', 1);
  const crush = tl.channel('crush', 0);
  const bury = tl.channel('bury', 0);
  const cut = tl.channel('cut', 0);
  const lost = tl.channel('lost', 0);
  const restore = tl.channel('restore', 0);
  const chip = tl.channel('chip', 0);
  const chipTag = tl.channel('chipTag', 0);
  const solved = tl.channel('solved', 0);
  const lift = tl.channel('lift', 0);
  const fold = tl.channel('fold', 0);
  const meaning = tl.channel('meaning', 0);
  const tags = tl.channel('tags', 0);
  const frame = tl.channel('frame', 0);
  const rows = tl.channel('rows', 0);
  const junk = JUNK.map((_, i) => tl.channel(`junk${i}`, 0));
  const junkLabel = JUNK.map((_, i) => tl.channel(`junkLabel${i}`, 0));
  const dock = tl.channel('dock', 0);
  const grow = tl.channel('grow', 0);
  const ghost = tl.channel('ghost', 0);
  const bc = tl.channel('bc', 0);
  const flags = tl.channel('flags', 0);
  const tok = tl.channel('tok', 0);
  const split = tl.channel('split', 0);
  const code = tl.channel('code', 0);

  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 340, k: 1.025 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the run accumulates, kind by kind
  tl.tween(band, 1, { at: 0, dur: 1.0, ease: ease.enter });
  tl.tween(header, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(others, 1, { at: 0.1, dur: 1.0, ease: ease.linear });
  (['E', 'F', 'C', 'D', 'P'] as Kind[]).forEach((k, i) => tl.tween(join[i], 1, { at: voice.on(0, JOIN[k]) - 0.08, dur: 0.6, ease: ease.linear }));

  // 1 — keeping every message buries the next step; blind truncation loses evidence
  tl.tween(kindLabels, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(crush, 1, { at: voice.on(1, 'every') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(bury, 1, { at: voice.on(1, 'bury') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(bury, 0, { at: voice.on(1, 'Blind') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(1, 'Blind') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(lost, 1, { at: voice.on(1, 'discard') - 0.05, dur: 0.5, ease: ease.enter });

  // 2 — the paper's tool, which the model calls itself
  tl.tween(restore, 1, { at: voice.at(2) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(header, 0, { at: voice.at(2) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(chip, 1, { at: voice.on(2, 'learned') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(chipTag, 1, { at: voice.on(2, 'context') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(solved, 1, { at: voice.on(2, 'meaningfully') - 0.1, dur: 0.7, ease: ease.enter });

  // 3 — the ribbon lifts and folds by meaning; findings stay clipped to their sources
  tl.tween(chipTag, 0, { at: voice.at(3) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(solved, 0, { at: voice.at(3) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(3, 'ribbon') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fold, 1, { at: voice.on(3, 'folds') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(meaning, 1, { at: voice.on(3, 'meaning') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(frame, 1, { at: voice.on(3, 'Verified') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(3, 'source') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(meaning, 0, { at: voice.end(3) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(tags, 0, { at: voice.end(3) + 0.2, dur: 0.4, ease: ease.move });

  // 4 — five more slots light
  const rowAt = [voice.on(4, 'candidates'), voice.on(4, 'unresolved'), voice.on(4, 'concerns'), voice.on(4, 'next')];
  rowAt.forEach((at, k) => tl.tween(rows, k + 1, { at: at - 0.08, dur: 0.45, ease: ease.enter }));

  // 5 — clutter falls away
  const junkAt = [voice.on(5, 'Duplicate'), voice.on(5, 'superseded'), voice.on(5, 'obsolete'), voice.on(5, 'fall')];
  junkAt.forEach((at, i) => {
    if (JUNK[i].name) tl.tween(junkLabel[i], 1, { at: at - 0.05, dur: 0.4, ease: ease.enter });
    tl.tween(junk[i], 1, { at: at + 0.35, dur: 1.0, ease: ease.move });
    if (JUNK[i].name) tl.tween(junkLabel[i], 0, { at: at + 0.9, dur: 0.5, ease: ease.move });
  });

  // 6 — fresh steps after the compact state
  tl.tween(dock, 1, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(grow, NEW_N, { at: voice.on(6, 'append'), dur: 5.4, ease: ease.linear });
  tl.tween(ghost, 1, { at: voice.on(6, 'full') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ghost, 2, { at: voice.on(6, 'full') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(bc, 1, { at: voice.on(6, 'full') + 0.1, dur: 0.8, ease: ease.move });

  // 7 — when the model updates; how often, at what size
  tl.tween(bc, 0, { at: voice.on(7, 'resolving'), dur: 0.4, ease: ease.move });
  const flagAt = [voice.on(7, 'resolving'), voice.on(7, 'rejecting'), voice.on(7, 'reconciling'), voice.on(7, 'changing')];
  flagAt.forEach((at, k) => tl.tween(flags, k + 1, { at: at - 0.05, dur: 0.6, ease: ease.move }));
  tl.tween(tok, 1, { at: voice.on(7, 'resolving') + 0.5, dur: 0.9, ease: ease.move });

  // 8 — in the paper / in the released code
  tl.tween(tok, 0, { at: voice.at(8) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(8, 'belongs') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(code, 1, { at: voice.on(8, 'only') - 0.1, dur: 0.8, ease: ease.move });
  return { tl, cam, turn, band, others, join, header, kindLabels, crush, bury, cut, lost, restore, chip, chipTag, solved, lift, fold, meaning, tags, frame, rows, junk, junkLabel, dock, grow, ghost, bc, flags, tok, split, code };
}
const scene = buildScene();

/** a message cell: flat colour, a rim of light, and the mark of its kind */
function Cell({ k, x, y, w, h, fill, o = 1, glow = 0, tag = 0, strike = 0 }: {
  k: Kind; x: number; y: number; w: number; h: number; fill: string; o?: number; glow?: number; tag?: number; strike?: number;
}) {
  if (o < 0.01) return null;
  const r = Math.min(8, w / 3);
  const marks: ReactNode[] = [];
  if (k === 'F') marks.push(<Cross key="x" x={x + w / 2} y={y + h / 2} s={Math.min(w, h) / 44} color="#9fb0c2" w={3} />);
  if (k === 'D') marks.push(<g key="d">{[0.3, 0.45, 0.6].map((f) => <rect key={f} x={x + w * 0.2} y={y + h * f} width={w * 0.6} height={3} rx={1.5} fill="#cdd6e0" opacity={0.6} />)}</g>);
  if (k === 'P') marks.push(<rect key="p" x={x} y={y} width={w} height={h} rx={r} fill={`url(#${ID}-stripes)`} />);
  if (k === 'next' && fill !== SLATE) marks.push(<path key="n" d={`M${x + w * 0.22},${y + h / 2} h${w * 0.5} m${-w * 0.2},${-w * 0.2} l${w * 0.2},${w * 0.2} l${-w * 0.2},${w * 0.2}`} fill="none" stroke="#0b1118" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />);
  return (
    <g opacity={o}>
      {glow > 0.01 && <Glow x={x + w / 2} y={y + h / 2} r={Math.max(w, h) * 0.9} color={fill === SLATE ? INK : fill} o={glow} />}
      <rect x={x + 1.5} y={y + 4} width={w} height={h} rx={r} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${ID}-sheen)`} />
      <rect x={x + 0.75} y={y + 0.75} width={w - 1.5} height={h - 1.5} rx={r} fill="none" stroke="#ffffff" strokeOpacity={0.22} strokeWidth={1.5} />
      {marks}
      {k === 'E' && (
        <g>
          <rect x={x + w * 0.55} y={y - 9} width={w * 0.5} height={14} rx={3} fill="#e8eef4" stroke={tag > 0 ? GREEN_HI : 'none'} strokeWidth={2} />
          <circle cx={x + w * 0.66} cy={y - 2} r={2.6} fill={GREEN} />
          {tag > 0.01 && <rect x={x + w * 0.5} y={y - 14} width={w * 0.6} height={24} rx={5} fill="none" stroke={GREEN_HI} strokeWidth={2} opacity={tag} />}
        </g>
      )}
      {strike > 0.01 && <line x1={x - 4} y1={y + h * 0.75} x2={x - 4 + (w + 8) * strike} y2={y + h * 0.25} stroke={ROSE} strokeWidth={3.5} strokeLinecap="round" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const turn = g(scene.turn);
  const crush = smooth(g(scene.crush));
  const restore = smooth(g(scene.restore));
  const crushU = crush * (1 - restore);
  const cut = smooth(g(scene.cut)) * (1 - restore);
  const lost = g(scene.lost) * (1 - restore);
  const lift = smooth(g(scene.lift));
  const fold = g(scene.fold);
  const rows = g(scene.rows);
  const dock = smooth(g(scene.dock));
  const split = smooth(g(scene.split));
  const frame = g(scene.frame);
  const chipO = g(scene.chip);

  const joinU = (k: Kind) => {
    const idx = ['E', 'F', 'C', 'D', 'P'].indexOf(k);
    return idx >= 0 ? g(scene.join[idx]) : g(scene.others);
  };
  const rowLit = (row: number) => (row === 0 ? clamp(frame * 2) : clamp(rows - (row - 1)));

  // the compact card's dock: after line 6 it shrinks to the top left
  const dk = { s: lerp(1, 0.78, dock), tx: lerp(0, 44 - SC.x * 0.78, dock), ty: lerp(0, 112 - SC.y * 0.78, dock) };
  const dockPt = (x: number, y: number) => ({ x: dk.tx + x * dk.s, y: dk.ty + y * dk.s });

  // cells
  const cells: ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const k = SEQ[i];
    const appear = clamp(joinU(k) * 3 - (k === 'E' || k === 'F' || k === 'C' || k === 'D' || k === 'P' ? 0 : (i / N) * 2));
    if (appear <= 0) continue;
    // ribbon → crushed
    let x = lerp(RX + i * RP, RX + i * CP, crushU);
    let y = RY;
    let w = lerp(RW, CP - 6, crushU);
    let h = RH;
    let rot = 0;
    // blind truncation: the oldest part falls
    if (i <= CUT && cut > 0) {
      y += cut * 120;
      x -= cut * 30;
      rot = -cut * 8;
    }
    y -= lift * 26 * (1 - clamp(fold * 2));
    y -= (1 - smooth(appear)) * 40;
    // fold by meaning
    const f = FOLD[i];
    const fu = smooth(stag(fold, f.row >= 0 ? f.row : 5 + f.junk, 9, 3));
    if (fu > 0) {
      let tx = f.x, ty = f.y;
      if (f.row >= 0 && dock > 0) { const p = dockPt(tx, ty); tx = p.x; ty = p.y; }
      x = lerp(x, tx, fu); y = lerp(y, ty, fu);
      w = lerp(w, f.row >= 0 ? TW * (dock > 0 ? dk.s : 1) : TW, fu); h = lerp(h, f.row >= 0 ? TH * (dock > 0 ? dk.s : 1) : TH, fu);
      rot *= 1 - fu;
    }
    let o = smooth(appear);
    let fill = baseFill[k];
    // slots light in line 4
    if (f.row > 0 && stateFill[k]) fill = mix(SLATE, stateFill[k] as string, rowLit(f.row));
    if (k === 'C' && f.row === 3) fill = mix(ORANGE, ORANGE, 1);
    if (i === 10 && lost > 0) fill = mix(GREEN, ROSE, lost);
    // junk falls away
    let strike = 0;
    if (f.junk >= 0) {
      const ju = smooth(g(scene.junk[f.junk]));
      if (k === 'sup') strike = clamp(g(scene.junkLabel[f.junk]) * 2 + ju);
      if (k === 'D' && ju > 0) x = lerp(x, JX + (i % 2) * 10 + (SEQ.slice(0, i).filter((q) => q === 'D').length >= 2 ? 50 : 0), ju * 0.5);
      y += ju * 220;
      rot += ju * (i % 2 ? 20 : -16);
      o *= 1 - ju;
    }
    if (o < 0.01) continue;
    const glow = (k === 'next' ? g(scene.bury) * (0.6 + 0.4 * Math.sin(turn * 60)) : 0) + (i === 22 ? g(scene.solved) * (0.7 + 0.3 * Math.sin(turn * 50)) : 0);
    const tr = rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined;
    cells.push(
      <g key={i} transform={tr}>
        <Cell k={k} x={x} y={y} w={w} h={h} fill={fill} o={o} glow={glow} tag={k === 'E' ? g(scene.tags) : 0} strike={strike} />
      </g>,
    );
  }
  // more messages pile in, then leave
  for (let j = 0; j < EXTRA; j++) {
    const i = N + j;
    const u = clamp(crush * 1.6 - j / EXTRA * 0.6) * (1 - restore);
    if (u <= 0.01) continue;
    const kinds: Kind[] = ['F', 'D', 'P', 'C', 'F', 'E', 'D'];
    const k = kinds[j % kinds.length];
    const x = lerp(1300, RX + i * CP, smooth(u));
    cells.push(<Cell key={`x${j}`} k={k} x={x} y={RY + (1 - u) * 20} w={CP - 6} h={RH} fill={baseFill[k]} o={u} />);
  }

  // the ribbon's backing band
  const bandO = g(scene.band) * (1 - clamp(fold * 1.5));
  const bandW = (1216 - RX + 24) * g(scene.band);

  // chip position: above the ribbon, then top right
  const chipPos = fold > 0.01 ? { x: lerp(1060, 770, dock), y: lerp(96, 92, dock) } : { x: 640, y: 120 };
  const chipPulse = g(scene.solved) + (() => { const f = g(scene.flags); const fr = f - Math.floor(f); return f > 0 && f < 4.0 ? Math.sin(fr * Math.PI) : 0; })();

  // fresh steps
  const grow = g(scene.grow);
  const flags = g(scene.flags);
  const newY = NY;
  const fresh: ReactNode[] = [];
  const NEW_KINDS: Kind[] = ['E', 'F', 'C', 'rej', 'E', 'C', 'D', 'E', 'next'];
  for (let j = 0; j < NEW_N; j++) {
    const u = clamp(grow - j);
    if (u <= 0) continue;
    const k = NEW_KINDS[j];
    fresh.push(<Cell key={`n${j}`} k={k} x={NX + j * NP} y={newY - (1 - smooth(u)) * 30} w={NW} h={NH * lerp(1, 0.8, split)} fill={stateFill[k] ?? baseFill[k]} o={smooth(u)} />);
  }
  const FLAG_AT = [0, 3, 5, 8]; // fresh cells where an update could fire
  const FLAG_NAMES = ['subproblem solved', 'candidate rejected', 'conflict settled', 'plan changed'];

  return (
    <Camera {...g(scene.cam)}>
      <defs>
        <pattern id={`${ID}-stripes`} width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={4} height={10} fill="#8a9aab" opacity={0.45} />
        </pattern>
        <linearGradient id={`${ID}-sheen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`${ID}-card`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#1f2a36" />
          <stop offset="1" stopColor="#111821" />
        </linearGradient>
      </defs>

      {/* the ribbon's band */}
      {bandO > 0.01 && (
        <g opacity={bandO}>
          <rect x={RX - 12} y={RY - 16 - lift * 26} width={bandW} height={RH + 32} rx={16} fill="#121a22" stroke="#2c3a48" strokeWidth={1.5} />
          {lift > 0.01 && <rect x={RX - 12} y={RY + RH + 30} width={bandW} height={16} rx={8} fill="#000" opacity={0.3 * lift} />}
        </g>
      )}

      {/* the compact state card */}
      {frame > 0.01 && (
        <g transform={`translate(${dk.tx},${dk.ty}) scale(${dk.s})`} opacity={clamp(frame * 1.5)}>
          <rect x={SC.x + 3} y={SC.y + 8} width={SC.w} height={SC.h} rx={22} fill="#000" opacity={0.35} />
          <rect x={SC.x} y={SC.y} width={SC.w} height={SC.h} rx={22} fill={`url(#${ID}-card)`} stroke={GREEN_HI} strokeOpacity={0.55} strokeWidth={2.5}
            strokeDasharray={`${frame * 1900} 2000`} />
          <T x={SC.x + 24} y={SC.y - 16} size={30} color={GREEN_HI} o={clamp(frame * 2)}>compact state</T>
          {ROWS.map((r, k) => (
            <T key={k} x={SC.x + 28} y={r.y + 4} size={26} weight={600} color={mix('#55606d', '#e6edf6', rowLit(k))} o={rowLit(k) > 0.01 ? 0.3 + 0.7 * rowLit(k) : 0}>{r.name}</T>
          ))}
        </g>
      )}

      {cells}

      {/* labels of line 0 */}
      <T x={RX} y={112} size={30} color={INK} o={g(scene.header)}>history = everything so far, in order</T>
      <T x={1216} y={476} size={22} color={DIM} weight={500} anchor="end" o={g(scene.band) * (1 - clamp(fold * 3))}>made-up example run</T>
      {(() => {
        const kl = g(scene.kindLabels);
        if (kl < 0.01) return null;
        const items: { k: Kind; i: number; text: string; up: boolean }[] = [
          { k: 'E', i: 5, text: 'evidence', up: true },
          { k: 'F', i: 6, text: 'failed query', up: false },
          { k: 'C', i: 11, text: 'conflict', up: true },
          { k: 'D', i: 13, text: 'duplicate', up: false },
          { k: 'P', i: 21, text: 'old plan', up: true },
        ];
        return items.map((it) => {
          const o = clamp(joinU(it.k) * 2) * kl;
          if (o < 0.01) return null;
          const cx = RX + it.i * RP + RW / 2;
          const y1 = it.up ? RY - 22 : RY + RH + 18, y2 = it.up ? RY - 40 : RY + RH + 36;
          return (
            <g key={it.text} opacity={o}>
              <line x1={cx} y1={y1} x2={cx} y2={y2} stroke={INK} strokeWidth={1.5} opacity={0.6} />
              <T x={cx} y={it.up ? y2 - 10 : y2 + 26} size={26} anchor="middle" color={INK}>{it.text}</T>
            </g>
          );
        });
      })()}

      {/* line 1: buried, cut, lost */}
      {g(scene.bury) > 0.01 && (() => {
        const i = 23;
        const cx = RX + i * CP + (CP - 6) / 2;
        return (
          <g opacity={g(scene.bury)}>
            <line x1={cx} y1={RY + RH + 16} x2={cx} y2={RY + RH + 40} stroke={INK} strokeWidth={2} />
            <T x={cx} y={RY + RH + 70} size={28} anchor="middle" color={INK}>buried: the next useful step</T>
          </g>
        );
      })()}
      {cut > 0.01 && (() => {
        const bx = RX + (CUT + 1) * CP - 4;
        return (
          <g>
            <line x1={bx} y1={RY - 40} x2={bx} y2={lerp(RY - 40, RY + RH + 40, clamp(cut * 2))} stroke={ROSE} strokeWidth={4} strokeLinecap="round" />
            <T x={bx + 14} y={RY - 22} size={28} color={ROSE} o={clamp(cut * 2)}>cut by age</T>
          </g>
        );
      })()}
      {lost > 0.01 && (() => {
        const x = RX + 10 * CP - cut * 30 + 8, y = RY + cut * 120 + RH + 40;
        return <T x={x} y={y} size={28} anchor="middle" color={ROSE} o={lost}>evidence lost</T>;
      })()}

      {/* the update tool */}
      {chipO > 0.01 && (
        <g transform={`translate(${chipPos.x},${chipPos.y}) scale(${lerp(0.6, 1, clamp(chipO)) * (1 + 0.08 * chipPulse)})`} opacity={clamp(chipO)}>
          {chipPulse > 0.01 && <Glow x={0} y={0} r={130} color={GREEN_HI} o={chipPulse * 0.7} />}
          <rect x={-128} y={-26} width={256} height={52} rx={26} fill="#10241a" stroke={GREEN_HI} strokeWidth={2.5} />
          <T x={0} y={10} size={28} anchor="middle" family={MONO} color={GREEN_HI}>update_context</T>
        </g>
      )}
      <T x={640} y={176} size={26} anchor="middle" color={INK} o={g(scene.chipTag)}>learned: the model decides when</T>
      {g(scene.solved) > 0.01 && (
        <path d={`M${RX + 22 * RP + RW / 2},${RY - 14} Q${RX + 22 * RP},${120} ${640 + 128},${120}`} fill="none" stroke={GREEN_HI} strokeWidth={2.5} strokeDasharray="6 6" opacity={g(scene.solved)} />
      )}

      {/* line 3 labels */}
      <T x={SC.x} y={530} size={28} color={INK} o={g(scene.meaning)}>folds by meaning, not by age</T>
      <T x={TILE_X - 20} y={110} size={24} color={GREEN_HI} o={g(scene.tags)}>finding + its source stay together</T>

      {/* junk labels */}
      {JUNK.map((j, i) => (j.name ? <T key={i} x={JX} y={j.y - 42} size={26} color={INK} o={g(scene.junkLabel[i])}>{j.name}</T> : null))}

      {/* fresh steps after the compact state */}
      {dock > 0.01 && (
        <g>
          <path d={`M${NX - 46},${newY + 50} h30 m-10,-10 l10,10 l-10,10`} fill="none" stroke={GREEN_HI} strokeWidth={3} opacity={dock} strokeLinecap="round" strokeLinejoin="round" />
          {fresh}
          <T x={NX} y={newY - 22} size={26} color={INK} o={clamp(grow) * (1 - clamp(flags * 2))}>+ new steps</T>
        </g>
      )}
      {/* the full history, a ghost that sinks away */}
      {g(scene.ghost) > 0.01 && g(scene.ghost) < 1.99 && (() => {
        const u = g(scene.ghost);
        const sink = smooth(clamp(u - 1));
        return (
          <g opacity={clamp(u) * (1 - sink)} transform={`translate(0,${sink * 120})`}>
            {SEQ.map((k, i) => <rect key={i} x={60 + i * 24} y={420} width={18} height={60} rx={4} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 3" />)}
            <T x={60} y={406} size={24} color={DIM} weight={500}>full history</T>
          </g>
        );
      })()}
      {/* BrowseComp: full history vs compact state */}
      {g(scene.bc) > 0.01 && (() => {
        const u = g(scene.bc);
        const bx = 640, scale = 5.2;
        return (
          <g opacity={clamp(u * 1.5)}>
            <T x={bx} y={366} size={24} color={DIM} weight={500}>BrowseComp accuracy, one round</T>
            <rect x={bx} y={384} width={59.6 * scale * smooth(u)} height={40} rx={8} fill="#56626f" />
            <T x={bx + 59.6 * scale + 14} y={414} size={30} weight={800} color={INK}>59.6</T>
            <T x={bx + 12} y={412} size={22} color={INK}>full history</T>
            <rect x={bx} y={440} width={71.4 * scale * smooth(u)} height={40} rx={8} fill={GREEN} />
            <T x={bx + 71.4 * scale + 14} y={470} size={30} weight={800} color={GREEN_HI}>71.4</T>
            <T x={bx + 12} y={468} size={22} color={INK}>compact</T>
          </g>
        );
      })()}

      {/* line 7: four reasons to update */}
      {FLAG_AT.map((j, k) => {
        const u = clamp(flags - k);
        if (u <= 0.01) return null;
        const x = NX + j * NP + NW / 2;
        return (
          <g key={k}>
            <Flag x={x} y={newY - 4 + (1 - smooth(u)) * -30} color={GREEN_HI} o={clamp(u * 2)} s={1.1} />
            <T x={x} y={newY + NH + 34 + (k % 2) * 30} size={22} anchor="middle" color={INK} o={clamp(u * 2) * (1 - split)}>{FLAG_NAMES[k]}</T>
          </g>
        );
      })}
      {g(scene.tok) > 0.01 && (() => {
        const u = smooth(g(scene.tok));
        const bx = 560, full = 600;
        const mean = (25721 / 128000) * full;
        return (
          <g opacity={clamp(g(scene.tok) * 1.5)}>
            <T x={bx} y={414} size={28} color={GREEN_HI}>update in 80.3% of cases</T>
            <rect x={bx} y={436} width={full * u} height={30} rx={8} fill="#2c3a48" />
            <rect x={bx} y={436} width={mean * u} height={30} rx={8} fill={GREEN} />
            <T x={bx + mean + 12} y={460} size={24} color={INK} o={u}>mean 25,721 tokens</T>
            <T x={bx + full} y={500} size={24} anchor="end" color={DIM} weight={500} o={u}>limit: 128K tokens</T>
            <line x1={bx + full} y1={430} x2={bx + full} y2={472} stroke={DIM} strokeWidth={2} />
          </g>
        );
      })()}

      {/* line 8: in the paper / in the released code */}
      {split > 0.01 && (
        <g opacity={split}>
          <T x={1220} y={364} size={28} color={INK} anchor="end">in the paper</T>
          <line x1={60} y1={398} x2={lerp(60, 1220, split)} y2={398} stroke="#3b4652" strokeWidth={2} />
        </g>
      )}
      {g(scene.code) > 0.01 && (() => {
        const u = smooth(g(scene.code));
        const px = 560, py = 420;
        return (
          <g opacity={clamp(g(scene.code) * 1.5)}>
            <T x={60} y={468} size={28} color={INK}>in the released code</T>
            <g transform={`translate(${px},${py}) scale(${lerp(1, 0.9, u)},${lerp(1, 0.6, u)})`}>
              <rect x={0} y={0} width={90} height={120} rx={8} fill="#dfe5ec" />
              {[0, 1, 2, 3, 4, 5].map((r) => <rect key={r} x={12} y={16 + r * 16} width={(0.5 + 0.4 * Math.abs(Math.sin(r * 2.1))) * 66} height={5} rx={2} fill={r % 2 ? '#3b4652' : GREEN} opacity={0.7} />)}
            </g>
            <T x={px + 112} y={py + 46} size={28} color={GREY}>page summary only</T>
          </g>
        );
      })()}
    </Camera>
  );
}
export const vizScene = () => scene;
