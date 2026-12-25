// The Masked Mechanism, chapter 4: one route through one checkpoint (a stack of 24 blocks) to three readouts.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  C, COL, CastDefs, Cross, CurveArrow, Label, Pool, TaskSlots, Tile, Arrow, bump, clamp, lerp, mix, smooth, stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'limix-2-contextual-mechanism-4';

// ── the route, left to right
const FRONT = { x: 600, y: 300, w: 180, h: 130 }; // layer 1 of the checkpoint
const STEP = 3.6; // each deeper layer sits up and to the right
const NL = 24;
const layerXY = (k: number) => ({ x: FRONT.x + STEP * k, y: FRONT.y - STEP * k });
const FINAL = layerXY(NL - 1);
const LANES = [
  { name: 'Classification', y: 160 },
  { name: 'Regression', y: 320 },
  { name: 'Imputation', y: 470 },
];
const LX = 900;
const BANK_X = 340;
const BANKS = [
  { name: 'classification', n: 32, y: 130 },
  { name: 'regression', n: 32, y: 250 },
  { name: 'imputation', n: 8, y: 380 },
];
const ICON = { w: 22, h: 16, sx: 28, sy: 21 };

// classification: four made-up ensemble members, each a row of probabilities; their mean is 0.62 / 0.25 / 0.13
const MEMBERS = [
  [0.7, 0.2, 0.1],
  [0.55, 0.3, 0.15],
  [0.65, 0.22, 0.13],
  [0.58, 0.28, 0.14],
];
const MEAN = [0, 1, 2].map((j) => MEMBERS.reduce((a, m) => a + m[j], 0) / MEMBERS.length);

// regression: 5000 ordered bins over a smooth, lopsided hump; the answer is the probability-weighted centre
const B = 5000;
const HUMP = (() => {
  const p: number[] = [];
  let sum = 0;
  for (let i = 0; i < B; i++) {
    const u = i / (B - 1);
    const v = Math.exp(-((u - 0.42) ** 2) / (2 * 0.07 ** 2)) + 0.45 * Math.exp(-((u - 0.66) ** 2) / (2 * 0.09 ** 2));
    p.push(v);
    sum += v;
  }
  return p.map((v) => v / sum);
})();
const HUMP_MAX = Math.max(...HUMP);
const CENTER_U = HUMP.reduce((a, v, i) => a + v * (i / (B - 1)), 0);
const REG = { x: 950, y: 396, w: 280, h: 62 };
function humpPath(progress: number): string {
  const n = Math.floor(B * clamp(progress));
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const x = REG.x + (i / (B - 1)) * REG.w;
    const h = (HUMP[i] / HUMP_MAX) * REG.h;
    if (h < 0.3) continue;
    d += `M${x.toFixed(2)},${REG.y}V${(REG.y - h).toFixed(2)}`;
  }
  return d;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 260, y: 320, k: 1.45 }, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const support = ch('support');
  const query = ch('query');
  const joinIn = ch('joinIn');
  const route = ch('route');
  const pick = ch('pick', 1); // which lane the selector sits on
  const taskLbl = ch('taskLbl');
  const split = ch('split');
  const steps = ch('steps');
  const hist = ch('hist');
  const enc = ch('enc');
  const shuf = ch('shuf');
  const banks = ch('banks');
  const reunite = ch('reunite');
  const sameLbl = ch('sameLbl');
  const strips = ch('strips');
  const cls = ch('cls');
  const avg = ch('avg');
  const sum1 = ch('sum1');
  const scalar = ch('scalar');
  const hump = ch('hump');
  const marker = ch('marker');
  const imp = ch('imp');
  const impFill = ch('impFill');
  const summ = ch('summ');
  const changes = ch('changes');
  const lock = ch('lock');
  const travel = ch('travel');
  const axes = ch('axes');
  const answer = ch('answer');
  const endLbl = ch('endLbl');
  const lanePulse = ch('lanePulse');
  const otherBanks = ch('otherBanks', 1);
  const bankY = ch('bankY');

  tl.tween(life, D * 0.3, { at: 0, dur: D, ease: ease.linear });

  // 0 — support features + targets, aligned query features; the task picks a route
  tl.tween(support, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(query, 1, { at: voice.on(0, 'aligned') - 0.2, dur: 0.7, ease: ease.enter });
  tl.tween(joinIn, 1, { at: voice.on(0, 'features#2') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(0, 'task') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(route, 1, { at: voice.on(0, 'task'), dur: 0.8, ease: ease.draw });
  tl.tween(taskLbl, 1, { at: voice.on(0, 'task'), dur: 0.5, ease: ease.enter });
  tl.tween(pick, 0, { at: voice.on(0, 'chooses'), dur: 0.8, ease: ease.pop });
  tl.tween(taskLbl, 0, { at: voice.end(0) + 0.3, dur: 0.4 });

  // 1 — ensemble members: rebalance, encode categories, shuffle columns
  tl.tween(cam, { x: 400, y: 300, k: 1.4 }, { at: voice.at(1) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(1, 'configured'), dur: 1.0, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(1, 'rebalance'), dur: 0.4, ease: ease.enter });
  tl.tween(hist, 1, { at: voice.on(1, 'rebalance'), dur: 1.0, ease: ease.move });
  tl.tween(steps, 2, { at: voice.on(1, 'encode'), dur: 0.4, ease: ease.enter });
  tl.tween(enc, 1, { at: voice.on(1, 'encode'), dur: 0.7, ease: ease.move });
  tl.tween(steps, 3, { at: voice.on(1, 'shuffle'), dur: 0.4, ease: ease.enter });
  tl.tween(shuf, 1, { at: voice.on(1, 'shuffle'), dur: 0.9, ease: ease.move });
  const e1 = voice.end(1);
  tl.tween(steps, 4, { at: e1 + 0.2, dur: 0.5 });

  // 2 — 32, 32 and 8 pipelines
  tl.tween(cam, { x: 400, y: 290, k: 1.3 }, { at: e1 + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(banks, 1, { at: voice.on(2, 'thirty-two') - 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(banks, 2, { at: voice.on(2, 'regression') + 0.4, dur: 1.0, ease: ease.linear });
  tl.tween(banks, 3, { at: voice.on(2, 'eight') - 0.6, dur: 0.6, ease: ease.linear });

  // 3 — every copy reunites at the same checkpoint; context and query rows enter
  tl.tween(cam, CAMERA_HOME, { at: voice.at(3) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(reunite, 1, { at: voice.on(3, 'reunite') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sameLbl, 1, { at: voice.on(3, 'same'), dur: 0.5, ease: ease.enter });
  tl.tween(strips, 1, { at: voice.on(3, 'context'), dur: 1.2, ease: ease.move });
  const e3 = voice.end(3);
  tl.tween(reunite, 0, { at: e3 + 0.2, dur: 0.5 });
  tl.tween(sameLbl, 0, { at: e3 + 0.2, dur: 0.4 });
  tl.tween(otherBanks, 0, { at: e3 + 0.2, dur: 0.5 });
  tl.tween(bankY, 1, { at: e3 + 0.5, dur: 0.8, ease: ease.move });

  // 4 — classification: final task slots → class logits; the ensemble is averaged into rows that sum to one
  tl.tween(cam, { x: 1060, y: 236, k: 1.55 }, { at: voice.at(4) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(cls, 1, { at: voice.on(4, 'final-layer'), dur: 1.0, ease: ease.enter });
  tl.tween(cls, 2, { at: voice.on(4, 'class'), dur: 0.8, ease: ease.move });
  tl.tween(avg, 1, { at: voice.on(4, 'turns'), dur: 1.2, ease: ease.move });
  tl.tween(sum1, 1, { at: voice.on(4, 'sum'), dur: 0.5, ease: ease.enter });

  // 5 — regression: not one scalar, but 5000 ordered bins and their weighted centre
  tl.tween(cam, { x: 1060, y: 340, k: 1.55 }, { at: voice.at(5) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(scalar, 1, { at: voice.on(5, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(scalar, 2, { at: voice.on(5, 'scalar'), dur: 0.4, ease: ease.pop });
  tl.tween(scalar, 3, { at: voice.on(5, 'predicts'), dur: 0.5 });
  tl.tween(hump, 1, { at: voice.on(5, 'five'), dur: 1.6, ease: ease.draw });
  tl.tween(marker, 1, { at: voice.on(5, 'weighted') - 0.1, dur: 1.0, ease: ease.move });

  // 6 — imputation reads an early layer and fills cells
  tl.tween(cam, { x: 900, y: 430, k: 1.3 }, { at: voice.at(6) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(imp, 1, { at: voice.on(6, 'shallow') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(impFill, 1, { at: voice.on(6, 'fill'), dur: 0.8, ease: ease.move });
  tl.tween(summ, 1, { at: voice.on(6, 'rather'), dur: 0.5, ease: ease.enter });
  tl.tween(summ, 0, { at: voice.end(6) + 0.3, dur: 0.4 });

  // 7 — preprocessing and readout change; the checkpoint is locked
  tl.tween(cam, CAMERA_HOME, { at: voice.at(7) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(changes, 1, { at: voice.on(7, 'changes'), dur: 0.6, ease: ease.enter });
  tl.tween(changes, 2, { at: voice.on(7, 'readout'), dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(7, 'does'), dur: 0.6, ease: ease.pop });
  const e7 = voice.end(7);
  tl.tween(changes, 3, { at: e7 + 0.2, dur: 0.5 });

  // 8 — our masked cell travels the route and comes out answered
  tl.tween(travel, 1, { at: voice.at(8) - 0.2, dur: voice.on(8, 'gathered') - voice.at(8) + 0.4, ease: ease.move });
  tl.tween(axes, 1, { at: voice.on(8, 'across'), dur: 1.1, ease: ease.linear });
  tl.tween(travel, 2, { at: voice.on(8, 'became') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(answer, 1, { at: voice.on(8, 'answer') - 0.3, dur: 0.6, ease: ease.enter });

  // 9 — model the dependencies first, then choose what to ask
  tl.tween(lock, 0, { at: voice.at(9) - 0.4, dur: 0.4 });
  tl.tween(endLbl, 1, { at: voice.on(9, 'model'), dur: 0.6, ease: ease.enter });
  tl.tween(lanePulse, 1, { at: voice.on(9, 'prediction'), dur: 0.5, ease: ease.linear });
  tl.tween(lanePulse, 2, { at: voice.on(9, 'regression'), dur: 0.5, ease: ease.linear });
  tl.tween(lanePulse, 3, { at: voice.on(9, 'reconstruction'), dur: 0.5, ease: ease.linear });
  tl.tween(endLbl, 2, { at: voice.on(9, 'choose'), dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, support, query, joinIn, route, pick, taskLbl, split, steps, hist, enc, shuf, banks, reunite, sameLbl,
    strips, cls, avg, sum1, scalar, hump, marker, imp, impFill, summ, changes, lock, travel, axes, answer, endLbl,
    lanePulse, otherBanks, bankY,
  };
}
const scene = buildScene();

/** A tiny table icon: one pipeline's copy of the table. */
function Icon({ x, y, lit, opacity }: { x: number; y: number; lit: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={ICON.w} height={ICON.h} rx={3} fill={mix('#2a3346', '#3b4a66', lit)} stroke={mix('#4a566e', C.ink, lit)} strokeWidth={1.4} />
      <line x1={x + 3} y1={y + ICON.h / 2} x2={x + ICON.w - 3} y2={y + ICON.h / 2} stroke={mix('#4a566e', C.teal, lit)} strokeWidth={1.4} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const camS = g(scene.cam);
  const life = g(scene.life);
  const supportA = g(scene.support);
  const queryA = g(scene.query);
  const joinIn = smooth(g(scene.joinIn));
  const routeA = g(scene.route);
  const pick = g(scene.pick);
  const split = g(scene.split);
  const steps = g(scene.steps);
  const banks = g(scene.banks);
  const reunite = g(scene.reunite);
  const stripsA = smooth(g(scene.strips));
  const clsA = g(scene.cls);
  const avg = smooth(g(scene.avg));
  const scalar = g(scene.scalar);
  const humpA = g(scene.hump);
  const marker = smooth(g(scene.marker));
  const impA = g(scene.imp);
  const impFill = g(scene.impFill);
  const changes = g(scene.changes);
  const lockA = g(scene.lock);
  const travel = g(scene.travel);
  const axes = g(scene.axes);
  const answer = g(scene.answer);
  const endLbl = g(scene.endLbl);
  const lanePulse = g(scene.lanePulse);
  const otherBanks = g(scene.otherBanks);
  const bankY = smooth(g(scene.bankY));
  const L4 = s.t > voice.at(4) - 0.2 && s.t < voice.at(5) - 0.2;
  const L45 = s.t > voice.at(4) - 0.2 && s.t < voice.at(6) - 0.2;
  const L5 = s.t > voice.at(5) - 0.2 && s.t < voice.at(6) - 0.2;
  const ckLbl = camS.k < 1.2 || (s.t > voice.at(6) && s.t < voice.at(7)) ? routeA : 0;

  // ── inputs: a support table (features + violet targets) and a smaller aligned query table
  const inputGone = 1 - clamp(split * 1.5);
  const SUP = { x: 60, y: 210 };
  const qy = lerp(380, 210 + 4 * 30 + 6, joinIn);
  const inputs: JSX.Element[] = [];
  if (inputGone > 0.01) {
    const cols = [COL.age, COL.income, COL.city, COL.balance];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const a = stag(supportA, r + c, 8, 3);
        const x = SUP.x + c * 40;
        const y = SUP.y + r * 30;
        inputs.push(c < 4
          ? <Tile key={`s${r}${c}`} id={ID} x={x} y={y} w={34} h={24} hue={cols[c]} opacity={a * inputGone} depth={0.6} />
          : <rect key={`s${r}${c}`} x={x} y={y} width={34} height={24} rx={5} fill="#3a2a52" stroke={C.violet} strokeWidth={2} opacity={a * inputGone} />);
      }
    }
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const a = stag(queryA, r + c, 5, 2);
        inputs.push(<Tile key={`q${r}${c}`} id={ID} x={SUP.x + c * 40} y={qy + r * 30} w={34} h={24} hue={cols[c]} rim={C.amber} opacity={a * inputGone} depth={0.6} />);
      }
    }
  }

  // ── the bank: cards fanned out in line 1, then 32 / 32 / 8 icons
  const bankEls: JSX.Element[] = [];
  for (let b = 0; b < 3; b++) {
    const bk = b === 0 ? { ...BANKS[0], y: lerp(BANKS[0].y, 280, bankY) } : BANKS[b];
    const p = clamp(banks - b);
    if (p <= 0) continue;
    const rows = Math.ceil(bk.n / 8);
    const o = b === 0 ? 1 : otherBanks;
    for (let i = 0; i < bk.n; i++) {
      const r = Math.floor(i / 8);
      const c = i % 8;
      const a = clamp(p * (bk.n + 4) - i, 0, 1);
      const flowLit = reunite > 0 ? 0.5 + 0.5 * Math.sin(life * 8 - i * 0.4) : 0;
      const chg = changes > 0 && changes < 3 && b === 0 ? bump(clamp((changes > 1 ? 1 : changes))) : 0;
      bankEls.push(<Icon key={`${b}-${i}`} x={BANK_X + c * ICON.sx} y={bk.y + r * ICON.sy} lit={Math.max(a < 1 ? a : 0.35, flowLit * reunite, chg)} opacity={a * o} />);
    }
    const count = Math.min(bk.n, Math.round(p * (bk.n + 4)));
    bankEls.push(
      <g key={`l${b}`} opacity={o}>
        <Label x={BANK_X - 18} y={bk.y + 14} size={22} anchor="end" color={C.dim} weight={600}>{bk.name}</Label>
        <Label x={BANK_X - 18} y={bk.y + 14 + Math.max(rows * ICON.sy, 30) + 14} size={44} anchor="end" weight={800} mono>{count}</Label>
      </g>,
    );
  }

  // line 1: fanned cards and one magnified copy
  const cardA = split * (banks > 0.05 ? clamp(1 - (banks - 0.05) * 3) : 1);
  const cards: JSX.Element[] = [];
  if (cardA > 0.01) {
    for (let i = 7; i >= 0; i--) {
      const x = lerp(SUP.x, 300 + i * 9, smooth(split));
      const y = lerp(SUP.y, 150 + i * 9, smooth(split));
      cards.push(<rect key={i} x={x} y={y} width={200} height={190} rx={12} fill="#1a2131" stroke="#3a465c" strokeWidth={1.5} opacity={cardA * 0.9} />);
    }
  }
  const histP = smooth(g(scene.hist));
  const encP = smooth(g(scene.enc));
  const shufP = smooth(g(scene.shuf));
  const MAG = { x: 372, y: 222, cw: 64, rh: 30 };
  const magCols = [
    { name: 'age', hue: COL.age, vals: ['34', '41', '29', '55'] },
    { name: 'city', hue: COL.city, vals: ['Oslo', 'Rome', 'Oslo', 'Lima'], codes: ['0', '1', '0', '2'] },
    { name: 'income', hue: COL.income, vals: ['52k', '38k', '61k', '47k'] },
  ];
  const order = [lerp(0, 2, shufP), 1, lerp(2, 0, shufP)];
  const SKEW = [0.95, 0.7, 0.42, 0.25, 0.15, 0.1, 0.06, 0.04];
  const FLAT = [0.35, 0.48, 0.58, 0.62, 0.6, 0.52, 0.42, 0.3];
  const magA = cardA;

  // ── the checkpoint stack
  const layers: JSX.Element[] = [];
  for (let k = NL - 1; k >= 1; k--) {
    const { x, y } = layerXY(k);
    const lit = impA > 0 && k === 2 ? impA : 0;
    const top = clsA > 0 && k === NL - 1 ? clamp(clsA) : 0;
    const tr = travel > 0.9 && travel < 1.95 ? bump(clamp((axes * 26 - k) / 4)) * 0.6 : 0;
    layers.push(
      <rect key={k} x={x} y={y} width={FRONT.w} height={FRONT.h} rx={12} fill={mix('#182030', '#2b3a55', Math.max(lit, top, tr) * 0.8)}
        stroke={mix('#3e4b63', lit > 0 ? C.good : C.violet, Math.max(lit, top))} strokeWidth={1.4} opacity={0.95 - k * 0.012} />,
    );
  }

  // the front face: a small table inside the checkpoint, with context and query strips
  const front: JSX.Element[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      const x = FRONT.x + 14 + c * 31;
      const y = FRONT.y + 14 + r * 26 + (r >= 3 ? 6 : 0);
      const colLit = axes > 0 && axes < 0.55 && c === 1 ? bump(clamp(axes / 0.55)) : 0;
      const rowLit = axes >= 0.45 && axes < 1 && r === 1 ? bump(clamp((axes - 0.45) / 0.55)) : 0;
      front.push(<rect key={`${r}${c}`} x={x} y={y} width={26} height={20} rx={4} fill={mix('#2c3648', '#e8eef8', Math.max(colLit, rowLit) * 0.85)} stroke={c === 4 ? C.violet : C.red} strokeWidth={1.4} />);
    }
  }

  // ── routes from the checkpoint to the lanes: final layer to cls and reg, an early layer to imputation
  const early = layerXY(2);
  const fromFinal = { x: FINAL.x + FRONT.w, y: FINAL.y + FRONT.h / 2 };
  const fromEarly = { x: early.x + FRONT.w, y: early.y + FRONT.h - 18 };
  const zoomed = s.t > voice.at(4) - 0.2 && s.t < voice.at(7) - 0.3;
  const focusLane = s.t < voice.at(5) - 0.2 ? 0 : s.t < voice.at(6) - 0.2 ? 1 : 2;
  const laneO = (i: number) => (!zoomed || i === focusLane ? 1 : 0);
  const lit = (i: number) => {
    const sel = pick <= 1 ? 1 - Math.abs(pick - i) : 0;
    const pulse = lanePulse > i ? bump(clamp(lanePulse - i)) : 0;
    const chg = changes > 1 && changes < 3 ? bump(clamp(changes - 1)) : 0;
    return Math.max(i === 0 ? clamp(1 - pick) : 0, pulse, chg) * (sel >= 0 ? 1 : 1);
  };

  // ── the travelling cell
  const P0 = { x: 100, y: 300 };
  const P1 = { x: BANK_X + 110, y: 322 };
  const P2 = { x: FRONT.x + 45, y: FRONT.y + 40 };
  const P3 = { x: 1120, y: 470 };
  let cx = 0;
  let cy = 0;
  if (travel <= 1) {
    const u = travel;
    if (u < 0.5) { cx = lerp(P0.x, P1.x, u * 2); cy = lerp(P0.y, P1.y, u * 2); }
    else { cx = lerp(P1.x, P2.x, (u - 0.5) * 2); cy = lerp(P1.y, P2.y, (u - 0.5) * 2); }
  } else {
    const u = travel - 1;
    cx = lerp(P2.x, P3.x, u);
    cy = lerp(P2.y, P3.y, u) - 60 * bump(u);
  }
  const inside = travel > 0.98 && travel < 1.1;
  const cellO = travel > 0.01 ? (inside ? 0.35 : 1) : 0;

  const pulseIcons = reunite > 0.01;
  const particles: JSX.Element[] = [];
  if (pulseIcons) {
    for (let k = 0; k < 24; k++) {
      const ph = (life * 1.6 + k / 24) % 1;
      const b = k % 3;
      const sx = BANK_X + 226;
      const sy = BANKS[b].y + 30;
      const ex = FRONT.x + 6;
      const ey = FRONT.y + 30 + (k % 5) * 18;
      particles.push(<circle key={k} cx={lerp(sx, ex, ph)} cy={lerp(sy, ey, ph)} r={3.5} fill={C.ink} opacity={reunite * (b === 0 ? 1 : otherBanks) * Math.min(1, ph * 6, (1 - ph) * 6)} />);
    }
  }

  return (
    <Camera {...camS}>
      <CastDefs id={ID} />
      <Pool id={ID} x={720} y={320} rx={560} ry={330} opacity={0.85 + 0.15 * Math.sin(life * 0.8)} />

      {/* routes */}
      {routeA > 0.01 && (
        <g opacity={routeA}>
          <path d={`M270,330 C330,330 380,330 ${FRONT.x - 6},${FRONT.y + 65}`} fill="none" stroke="#3a465c" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
          {LANES.map((ln, i) => {
            const from = i < 2 ? fromFinal : fromEarly;
            const l = lit(i);
            return (
              <CurveArrow key={i} x1={from.x + 4} y1={from.y} cx={from.x + 40} cy={ln.y + 8} x2={LX - 14} y2={ln.y + 8} p={routeA}
                color={mix('#56627a', i === 2 ? C.good : C.violet, l)} width={3 + l * 2} head={11} />
            );
          })}
        </g>
      )}

      {/* the checkpoint */}
      <g>
        <ellipse cx={FRONT.x + 130} cy={FRONT.y + 20} rx={190} ry={150} fill={`url(#${ID}-violetglow)`} opacity={0.35 + 0.1 * Math.sin(life * 2)} />
        {layers}
        <rect x={FRONT.x + 8} y={FRONT.y + 10} width={FRONT.w} height={FRONT.h} rx={12} fill="#06080d" opacity={0.6} />
        <rect x={FRONT.x} y={FRONT.y} width={FRONT.w} height={FRONT.h} rx={12} fill="#1c2436" stroke="#56627a" strokeWidth={2} />
        {front}
        {stripsA > 0.01 && (
          <g>
            <rect x={lerp(FRONT.x - 220, FRONT.x + 6, stripsA)} y={FRONT.y + 8} width={FRONT.w - 12} height={84} rx={8} fill={C.teal} opacity={0.22 * stripsA} stroke={C.teal} strokeWidth={2.5} />
            <rect x={lerp(FRONT.x - 260, FRONT.x + 6, stripsA)} y={FRONT.y + 94} width={FRONT.w - 12} height={30} rx={8} fill={C.amber} opacity={0.22 * stripsA} stroke={C.amber} strokeWidth={2.5} />
            <Label x={FRONT.x + FRONT.w / 2} y={FRONT.y + 58} size={22} anchor="middle" color={C.teal} weight={800} opacity={stripsA * (s.t < voice.end(3) + 0.3 ? 1 : 0)}>context</Label>
            <Label x={FRONT.x + FRONT.w / 2} y={FRONT.y + 117} size={20} anchor="middle" color={C.amber} weight={800} opacity={stripsA * (s.t < voice.end(3) + 0.3 ? 1 : 0)}>query</Label>
          </g>
        )}
        <Label x={FRONT.x + 60} y={FRONT.y + FRONT.h + 40} size={26} anchor="middle" weight={700} opacity={ckLbl}>LimiX-2</Label>
        <Label x={FRONT.x + 60} y={FRONT.y + FRONT.h + 70} size={24} anchor="middle" color={C.dim} weight={600} opacity={ckLbl}>checkpoint</Label>
      </g>

      {/* inputs */}
      {inputs}
      {inputGone > 0.01 && (
        <g opacity={inputGone}>
          <Label x={SUP.x} y={SUP.y - 22} size={20} weight={700} opacity={supportA}>support features + targets</Label>
          <Label x={SUP.x} y={qy + 2 * 30 + 22 + (joinIn > 0.5 ? 0 : 0)} size={20} weight={700} color={C.amber} opacity={queryA}>query features</Label>
        </g>
      )}

      {/* bank */}
      {cards}
      {magA > 0.01 && (
        <g opacity={magA}>
          <rect x={MAG.x - 16} y={MAG.y - 74} width={MAG.cw * 3 + 32} height={4 * MAG.rh + 100} rx={14} fill="#1f2738" stroke="#56627a" strokeWidth={2} />
          {/* the age column's distribution, rebalanced */}
          {SKEW.map((v, i) => {
            const slot = order[0];
            const hx = MAG.x + slot * MAG.cw + 4 + i * 7;
            const h = lerp(v, FLAT[i], histP) * 34;
            return <rect key={i} x={hx} y={MAG.y - 26 - h} width={5.5} height={h} fill={COL.age} />;
          })}
          {magCols.map((col, ci) => {
            const x = MAG.x + order[ci] * MAG.cw;
            const lift = ci !== 1 ? (ci === 0 ? -26 : 26) * bump(shufP) : 0;
            return (
              <g key={col.name} transform={`translate(0,${lift})`}>
                <rect x={x + 6} y={MAG.y - 16} width={MAG.cw - 12} height={12} rx={4} fill={col.hue} />
                {col.vals.map((_v, r) => {
                  return (
                    <g key={r}>
                      <rect x={x + 2} y={MAG.y + r * MAG.rh} width={MAG.cw - 4} height={MAG.rh - 4} rx={5} fill="#2c3648" stroke={col.codes && encP > 0.5 ? C.ink : C.red} strokeWidth={1.4} />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {/* all the cell texts as one label per row */}
          {[0, 1, 2, 3].map((r) => (
            <text key={r} fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize={20} fontWeight={600} fill={C.ink} textAnchor="middle">
              {magCols.map((col, ci) => {
                const x = MAG.x + order[ci] * MAG.cw + MAG.cw / 2;
                const lift = ci !== 1 ? (ci === 0 ? -26 : 26) * bump(shufP) : 0;
                const shown = col.codes && encP > 0.5 ? col.codes[r] : col.vals[r];
                const o = col.codes ? (encP < 0.5 ? 1 - encP * 2 : encP * 2 - 1) : 1;
                return <tspan key={ci} x={x.toFixed(1)} y={(MAG.y + r * MAG.rh + 19 + lift).toFixed(1)} fillOpacity={o}>{shown}</tspan>;
              })}
            </text>
          ))}
        </g>
      )}
      {steps > 0.01 && steps < 4 && (
        <g>
          {['rebalance', 'encode categories', 'shuffle columns'].map((t, i) => {
            const o = clamp(steps - i);
            const now = steps >= i + 1 && steps < i + 2 ? 1 : 0;
            return <Label key={t} x={MAG.x - 86} y={MAG.y - 30 + i * 46} size={26} anchor="end" weight={700} color={now ? C.ink : C.dim} opacity={o}>{t}</Label>;
          })}
        </g>
      )}
      {bankEls}
      {particles}
      {g(scene.sameLbl) > 0.01 && (
        <Label x={640} y={64} size={30} anchor="middle" weight={700} opacity={g(scene.sameLbl)}>one checkpoint, same weights</Label>
      )}

      {/* lanes */}
      {LANES.map((ln, i) => (
        <Label key={ln.name} x={LX} y={ln.y + 16} size={26} weight={700} color={mix('#a7b3c8', i === 2 ? C.good : C.ink, lit(i))} opacity={laneO(i) * routeA}>{ln.name}</Label>
      ))}
      {g(scene.taskLbl) > 0.01 && <Label x={LX} y={LANES[0].y - 40} size={22} color={C.dim} weight={600} opacity={g(scene.taskLbl)}>task:</Label>}

      {/* classification readout */}
      {clsA > 0.01 && (() => {
        const y0 = LANES[0].y + 34;
        const membersO = clamp(clsA - 1) * (1 - avg);
        const barsX = 1080;
        return (
          <g>
            <TaskSlots x={LX + 2} y={y0 + 22} w={64} h={18} join={0} fill={1} glow={clamp(clsA) * (1 - clamp(clsA - 1))} opacity={clamp(clsA)} />
            <Arrow x1={LX + 72} y1={y0 + 31} x2={LX + 104} y2={y0 + 31} color={C.dim} width={2.5} head={9} opacity={clamp(clsA)} />
            {MEMBERS.map((m, k) => (
              <g key={k} opacity={membersO}>
                {m.map((v, j) => {
                  const x = lerp(LX + 112 + k * 50 + j * 14, barsX + j * 40, avg);
                  const hh = lerp(v * 70, MEAN[j] * 100, avg);
                  return <rect key={j} x={x} y={y0 + 96 - hh} width={lerp(11, 30, avg)} height={hh} fill={C.violet} opacity={0.75} />;
                })}
              </g>
            ))}
            {avg > 0.01 && MEAN.map((v, j) => (
              <g key={j} opacity={avg}>
                <rect x={barsX + j * 40} y={y0 + 96 - v * 100} width={30} height={v * 100} rx={3} fill={C.violet} />
                <Label x={barsX + j * 40 + 15} y={y0 + 88 - v * 100} size={15} anchor="middle" mono weight={700} opacity={g(scene.sum1) * (L45 ? 1 : 0)}>{v.toFixed(2)}</Label>
              </g>
            ))}
            {avg > 0.01 && <Label x={barsX + 126} y={y0 + 96} size={16} mono weight={700} color={C.good} opacity={g(scene.sum1) * (L45 ? 1 : 0)}>= 1.00</Label>}
            <Label x={LX} y={y0 + 124} size={15} color={C.dim} weight={600} opacity={avg * (L4 ? 1 : 0)}>ensemble average → probabilities sum to 1</Label>
            <Label x={LX + 112} y={y0 + 16} size={15} color={C.dim} weight={600} opacity={membersO * (clsA > 1.5 ? 1 : 0)}>class logits</Label>
          </g>
        );
      })()}

      {/* regression readout */}
      {(scalar > 0.01 || humpA > 0.01) && (
        <g>
          {scalar > 0.01 && scalar < 3 && (
            <g opacity={scalar < 2 ? clamp(scalar) : 1 - clamp(scalar - 2)}>
              <line x1={REG.x + REG.w / 2} y1={REG.y} x2={REG.x + REG.w / 2} y2={REG.y - 70} stroke={C.ink} strokeWidth={4} />
              <circle cx={REG.x + REG.w / 2} cy={REG.y - 70} r={6} fill={C.ink} />
              <Label x={REG.x + REG.w / 2 + 14} y={REG.y - 60} size={15} weight={700} color={C.dim}>one raw scalar</Label>
              <Cross x={REG.x + REG.w / 2} y={REG.y - 36} s={14} width={4} opacity={clamp(scalar - 1)} />
            </g>
          )}
          {humpA > 0.01 && (
            <g>
              <line x1={REG.x} y1={REG.y + 1} x2={REG.x + REG.w} y2={REG.y + 1} stroke="#56627a" strokeWidth={1.5} />
              <path d={humpPath(humpA)} stroke={C.teal} strokeWidth={0.14} />
              <Label x={REG.x} y={REG.y + 22} size={15} weight={700} color={C.teal} opacity={clamp(humpA * 3) * (L5 ? 1 : 0)}>5,000 ordered bins</Label>
            </g>
          )}
          {marker > 0.01 && (() => {
            const mx = REG.x + lerp(0, CENTER_U, marker) * REG.w;
            return (
              <g opacity={clamp(marker * 4)}>
                <line x1={mx} y1={REG.y + 6} x2={mx} y2={REG.y - REG.h - 10} stroke={C.ink} strokeWidth={2.5} />
                <path d={`M${mx - 7},${REG.y + 14} L${mx + 7},${REG.y + 14} L${mx},${REG.y + 5} Z`} fill={C.ink} />
                <Label x={mx + 8} y={REG.y - REG.h - 2} size={15} weight={700} opacity={L5 ? 1 : 0}>answer</Label>
                <Label x={REG.x} y={REG.y + 42} size={15} weight={700} color={C.dim} opacity={L5 ? 1 : 0}>answer = probability-weighted center</Label>
              </g>
            );
          })()}
        </g>
      )}

      {/* imputation readout */}
      {impA > 0.01 && (() => {
        const y0 = LANES[2].y + 32;
        const holes = [[0, 1], [1, 3], [2, 0]];
        return (
          <g>
            <CurveArrow x1={fromEarly.x + 4} y1={fromEarly.y} cx={fromEarly.x + 50} cy={y0 + 20} x2={LX - 4} y2={y0 + 22} p={impA} color={C.good} width={4} head={12} />
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => {
              const hole = holes.some(([hr, hc]) => hr === r && hc === c);
              return (
                <Tile key={`${r}${c}`} id={ID} x={LX + 4 + c * 40} y={y0 + r * 26} w={34} h={20} hue={null}
                  blank={hole ? 1 - impFill : 0} glow={hole ? impFill : 0} glowColor={C.good} opacity={clamp(impA * 1.5)} depth={0.5} fontSize={14} noMark />
              );
            }))}
            <Label x={LX + 176} y={y0 + 20} size={16} weight={700} color={C.good} opacity={camS.k > 1.2 ? clamp(impA * 2) : 0}>early layer:</Label>
            <Label x={LX + 176} y={y0 + 42} size={16} weight={700} color={C.good} opacity={camS.k > 1.2 ? clamp(impA * 2) : 0}>local detail kept</Label>
          </g>
        );
      })()}
      {g(scene.summ) > 0.01 && (
        <Label x={fromFinal.x + 12} y={fromFinal.y - 18} size={16} weight={600} color={C.dim} opacity={g(scene.summ) * 0.9}>for summaries of a target</Label>
      )}

      {/* line 7: what changes, and the lock */}
      {changes > 0.01 && changes < 3 && (
        <g opacity={changes < 2 ? 1 : 1 - clamp(changes - 2)}>
          <Label x={640} y={64} size={30} anchor="middle" weight={700}>changes: preprocessing, readout</Label>
        </g>
      )}
      {lockA > 0.01 && (
        <g opacity={clamp(lockA)} transform={`translate(${FINAL.x + FRONT.w / 2 - 30},${FINAL.y - 36}) scale(${0.8 + 0.2 * clamp(lockA)})`}>
          <path d="M-12,-4 V-14 A12,12 0 0 1 12,-14 V-4" fill="none" stroke={C.ink} strokeWidth={5} />
          <rect x={-18} y={-6} width={36} height={28} rx={5} fill={C.ink} />
          <Label x={-30} y={14} size={26} weight={700} anchor="end">same weights</Label>
        </g>
      )}

      {/* line 8: our masked cell */}
      {cellO > 0.01 && (
        <g opacity={cellO}>
          <Tile id={ID} x={cx - 45} y={cy - 25} w={90} h={50} hue={COL.income} badge="income" badgeSize={18} blank={1 - answer} glow={answer} glowColor={C.good} fontSize={26} />
          {answer > 0.01 && <Label x={cx} y={cy + 9} size={26} anchor="middle" mono weight={700} opacity={answer}>40k</Label>}
        </g>
      )}
      {travel > 0.01 && (
        <Label x={640} y={64} size={30} anchor="middle" weight={700} opacity={clamp(travel * 3) * (1 - clamp(endLbl * 2))}>identity → both axes → one answer</Label>
      )}
      {answer > 0.01 && <Label x={1238} y={58} size={22} anchor="end" color={C.dim} weight={500} opacity={answer}>an example</Label>}

      {/* line 9 */}
      {endLbl > 0.01 && (
        <g>
          <Label x={640} y={64} size={30} anchor="middle" weight={700} opacity={clamp(endLbl)}>model the dependencies first</Label>
          <Label x={LX} y={LANES[0].y - 44} size={28} weight={700} color={C.violet} opacity={clamp(endLbl - 1)}>then choose what to ask</Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
