// The Answer Audits Itself, chapter 3: a confidence arch is the gate. Answer cards arrive from the run at the left,
// the score swings on the arch, and each card leaves by ACCEPT, REFINE or RESTART; the gate ends beside the paper's
// count of wrong answers that still scored 60 or higher.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER, Card, CardDefs, DIM, GREEN_HI, GREY, INK, Lines, ROSE, T, Glow, clamp, lerp, smooth,
} from './cast';
import type { Tint } from './cast';

const voice = voiceTrack(recording);
const ID = 'arex-3';

// ───────────── layout ─────────────
const GC = { x: 600, y: 410 }; // the arch's hub
const R = 280, TH = 34;
const PASS = 75; // where the pass mark is drawn; the paper gives it no value, so no number is written
const ang = (score: number) => Math.PI - (score / 100) * Math.PI;
const onArc = (score: number, r = R) => ({ x: GC.x + Math.cos(ang(score)) * r, y: GC.y - Math.sin(ang(score)) * r });
const arcPath = (a: number, b: number, r = R) => {
  const p = onArc(a, r), q = onArc(b, r);
  const large = Math.abs(b - a) > 100 ? 1 : 0;
  return `M${p.x},${p.y} A${r},${r} 0 ${large} 1 ${q.x},${q.y}`;
};

const HOME = { x: GC.x, y: 362, w: 280, h: 100 }; // a card standing in the gate
const OPEN = { x: GC.x, y: 326, w: 300, h: 172 }; // the card opened into its three parts

const EXITS = [
  { name: 'ACCEPT', color: GREEN_HI, y: 92 },
  { name: 'REFINE', color: AMBER, y: 252 },
  { name: 'RESTART', color: ROSE, y: 412 },
];
const EX = 1000, EW = 220, EH = 110;
const exitMid = (i: number) => ({ x: EX + EW / 2, y: EXITS[i].y + EH / 2 });

// the run so far, as a ring of message cards at the left (the same tape as chapter 2)
const RUN = { x: 168, y: 330, r: 86 };
const N_RUN = 14;
const OPEN_IDX = new Set([2, 5, 8, 11, 12]);

// bars (line 8), real figures from the paper
const BX = 100, BW = 800;
const BARS = [
  { name: 'without context updates', below: 61.0, above: 39.0, y: 236 },
  { name: 'with context updates', below: 55.2, above: 44.8, y: 392 },
];
const BH = 76;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 340, k: 1 }, cameraInterp);
  const turn = tl.channel('turn', 0);
  const outer = tl.channel('outer', 0);
  const outerLabel = tl.channel('outerLabel', 0);
  const arch = tl.channel('arch', 0);
  const cardA = tl.channel('cardA', 0);
  const opened = tl.channel('opened', 0);
  const slots = tl.channel('slots', 0);
  const gauge = tl.channel('gauge', 0);
  const lamps = tl.channel('lamps', 0);
  const lampsOut = tl.channel('lampsOut', 0);
  const score = tl.channel('score', 0);
  const scoreShow = tl.channel('scoreShow', 0);
  const pass = tl.channel('pass', 0);
  const exits = EXITS.map((_, i) => tl.channel(`exit${i}`, 0));
  const goA = tl.channel('goA', 0);
  const cardB = tl.channel('cardB', 0);
  const judge = tl.channel('judge', 0);
  const trajLabel = tl.channel('trajLabel', 0);
  const progress = tl.channel('progress', 0);
  const kept = tl.channel('kept', 0);
  const open = tl.channel('open', 0);
  const goB = tl.channel('goB', 0);
  const nextQ = tl.channel('nextQ', 0);
  const cardC = tl.channel('cardC', 0);
  const messy = tl.channel('messy', 0);
  const goC = tl.channel('goC', 0);
  const wipe = tl.channel('wipe', 0);
  const fresh = tl.channel('fresh', 0);
  const past = tl.channel('past', 0);
  const cap = tl.channel('cap', 0);
  const best = tl.channel('best', 0);
  const shrink = tl.channel('shrink', 0);
  const bars = tl.channel('bars', 0);
  const red1 = tl.channel('red1', 0);
  const red2 = tl.channel('red2', 0);
  const unknown = tl.channel('unknown', 0);
  const said60 = tl.channel('said60', 0);

  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 340, k: 1.03 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — a second loop; finishing research is not finishing the job
  tl.tween(outer, 1, { at: voice.on(0, 'second') - 0.05, dur: 1.4, ease: ease.draw });
  tl.tween(outerLabel, 1, { at: voice.on(0, 'loop'), dur: 0.5, ease: ease.enter });
  tl.tween(outerLabel, 0, { at: voice.at(1) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(arch, 1, { at: voice.on(0, 'second') - 0.05, dur: 1.6, ease: ease.draw });
  tl.tween(cardA, 0.01, { at: 0, dur: 0.4, ease: ease.linear });
  tl.tween(cardA, 1, { at: voice.on(0, 'does') - 0.1, dur: 1.3, ease: ease.move });

  // 1 — three things: answer, evidence, confidence score
  tl.tween(opened, 1, { at: voice.on(1, 'three') - 0.05, dur: 0.8, ease: ease.move });
  const slotAt = [voice.on(1, 'provisional'), voice.on(1, 'supporting'), voice.on(1, 'confidence')];
  slotAt.forEach((at, k) => tl.tween(slots, k + 1, { at: at - 0.05, dur: 0.5, ease: ease.enter }));
  tl.tween(gauge, 1, { at: voice.on(1, 'confidence') - 0.05, dur: 1.0, ease: ease.move });

  // 2 — four ingredients light; the needle settles
  tl.tween(opened, 0, { at: voice.at(2), dur: 0.8, ease: ease.move });
  const lampAt = [voice.on(2, 'completeness'), voice.on(2, 'consistency'), voice.on(2, 'provenance'), voice.on(2, 'timely')];
  lampAt.forEach((at, k) => tl.tween(lamps, k + 1, { at: at - 0.1, dur: 0.45, ease: ease.enter }));
  tl.tween(score, 92, { at: voice.on(2, 'timely'), dur: 1.0, ease: ease.move });
  tl.tween(scoreShow, 1, { at: voice.on(2, 'timely'), dur: 0.5, ease: ease.enter });
  tl.tween(lampsOut, 1, { at: voice.end(2) + 0.15, dur: 0.6, ease: ease.move });

  // 3 — above the threshold: accept
  tl.tween(pass, 1, { at: voice.on(3, 'threshold') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(exits[0], 1, { at: voice.on(3, 'outer') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(goA, 1, { at: voice.on(3, 'accepts') - 0.05, dur: 1.0, ease: ease.move });

  // 4 — below the threshold: does this trajectory hold useful progress?
  tl.tween(cardB, 1, { at: voice.on(4, 'Below') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(score, 48, { at: voice.on(4, 'Below'), dur: 1.0, ease: ease.move });
  tl.tween(judge, 1, { at: voice.on(4, 'asks') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(trajLabel, 1, { at: voice.on(4, 'trajectory') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(progress, 1, { at: voice.on(4, 'useful') - 0.05, dur: 0.5, ease: ease.pop });

  // 5 — recoverable: keep the reliable findings, refine the rest
  tl.tween(exits[1], 1, { at: voice.on(5, 'recoverable') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(judge, 0, { at: voice.on(5, 'recoverable'), dur: 0.5, ease: ease.move });
  tl.tween(progress, 0, { at: voice.on(5, 'recoverable'), dur: 0.5, ease: ease.move });
  tl.tween(kept, 1, { at: voice.on(5, 'reliable') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(5, 'remaining') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(goB, 1, { at: voice.on(5, 'targeted') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(nextQ, 1, { at: voice.on(5, 'targeted') + 0.5, dur: 1.4, ease: ease.move });

  // 6 — too noisy: restart from the original problem
  tl.tween(nextQ, 2, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(kept, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(open, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(cardC, 1, { at: voice.on(6, 'trajectory') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(score, 20, { at: voice.on(6, 'noisy') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(messy, 1, { at: voice.on(6, 'noisy') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(exits[2], 1, { at: voice.on(6, 'next') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(goC, 1, { at: voice.on(6, 'restarts') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(wipe, 1, { at: voice.on(6, 'restarts') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(fresh, 1, { at: voice.on(6, 'original') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(scoreShow, 0, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.move });

  // 7 — bounded rounds; return the highest-scoring completed answer
  tl.tween(past, 3, { at: voice.on(7, 'Recursive'), dur: 1.4, ease: ease.linear });
  tl.tween(cap, 1, { at: voice.on(7, 'bounded') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(best, 1, { at: voice.on(7, 'highest') - 0.05, dur: 0.9, ease: ease.move });

  // 8 — the score can be wrong: the paper's count
  tl.tween(shrink, 1, { at: voice.on(8, 'wrong') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(bars, 1, { at: voice.on(8, 'count') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(red1, 1, { at: voice.on(8, '39') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(red2, 1, { at: voice.on(8, '45') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(said60, 1, { at: voice.on(8, 'scored') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(unknown, 1, { at: voice.on(8, 'never') - 0.05, dur: 0.6, ease: ease.pop });
  return { tl, cam, turn, outer, outerLabel, arch, cardA, opened, slots, gauge, lamps, lampsOut, score, scoreShow, pass, exits, goA, cardB, judge, trajLabel, progress, kept, open, goB, nextQ, cardC, messy, goC, wipe, fresh, past, cap, best, shrink, bars, red1, red2, unknown, said60 };
}
const scene = buildScene();

/** an answer card: from the run to the gate, then out through an exit */
function cardPlace(arrive: number, go: number, exit: number) {
  const a = smooth(arrive), gU = smooth(go);
  const from = { x: RUN.x, y: RUN.y, w: 64, h: 40 };
  let x = lerp(from.x, HOME.x, a), y = lerp(from.y, HOME.y, a) - Math.sin(a * Math.PI) * 60;
  let w = lerp(from.w, HOME.w, a), h = lerp(from.h, HOME.h, a);
  if (gU > 0) {
    const e = exitMid(exit);
    x = lerp(x, e.x, gU); y = lerp(y, e.y, gU) - Math.sin(gU * Math.PI) * 30;
    w = lerp(w, 120, gU); h = lerp(h, 50, gU);
  }
  const o = clamp(arrive * 100) * (1 - clamp((go - 0.75) * 4));
  return { x, y, w, h, o };
}

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const turn = g(scene.turn);
  const arch = g(scene.arch);
  const gauge = g(scene.gauge);
  const lamps = g(scene.lamps), lampsOut = g(scene.lampsOut);
  const scoreShow = g(scene.scoreShow);
  const pass = g(scene.pass);
  const goA = g(scene.goA), goB = g(scene.goB), goC = g(scene.goC);
  const cardA = g(scene.cardA), cardB = g(scene.cardB), cardC = g(scene.cardC);
  const shrink = smooth(g(scene.shrink));
  const past = g(scene.past), best = g(scene.best), cap = g(scene.cap);
  const kept = g(scene.kept), open = g(scene.open), messy = g(scene.messy), wipe = g(scene.wipe), fresh = g(scene.fresh);
  const nextQ = g(scene.nextQ);

  // the needle wobbles while the ingredients are weighed, then settles
  const weighing = lamps > 0 && lamps < 4 ? 1 : 0;
  const score = clamp(g(scene.score) + weighing * (6 + 5 * Math.sin(turn * 160)), 0, 100);
  const verdictCol = score >= PASS ? GREEN_HI : score >= 35 ? AMBER : ROSE;
  const showNeedle = gauge > 0.01 && past < 0.01;

  // the arch shrinks into a small gauge at the right for the last line
  const archT = `translate(${lerp(0, 1080 - GC.x * 0.42, shrink)},${lerp(0, 350 - GC.y * 0.42, shrink)}) scale(${lerp(1, 0.42, shrink)})`;
  const fade8 = 1 - shrink;

  const ticks: ReactNode[] = [];
  for (let v = 0; v <= 100; v += 5) {
    const major = v % 25 === 0;
    const p = onArc(v, R - TH / 2 - 4), q = onArc(v, R - TH / 2 - (major ? 22 : 12));
    ticks.push(<line key={v} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#9fb0c2" strokeWidth={major ? 3 : 1.5} opacity={0.6 * gauge} />);
  }

  // the run ring
  const runCards: ReactNode[] = [];
  for (let i = 0; i < N_RUN; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / N_RUN) * Math.PI * 2 + turn * 0.8;
    let x = RUN.x + Math.cos(a) * RUN.r, y = RUN.y + Math.sin(a) * RUN.r;
    let rot = (a * 180) / Math.PI + 90;
    let tint: Tint = i % 3 === 1 ? 'green' : 'slate';
    let o = 1;
    if (kept > 0.5 && !OPEN_IDX.has(i)) tint = 'green';
    if (open > 0.5 && OPEN_IDX.has(i)) tint = 'amber';
    if (messy > 0.5) { tint = i % 4 === 0 ? 'slate' : 'rose'; rot += Math.sin(i * 2.7) * 40 * messy; x += Math.sin(i * 5.1) * 10 * messy; y += Math.cos(i * 3.3) * 10 * messy; }
    if (wipe > 0) { const w = smooth(clamp(wipe * 1.6 - (i / N_RUN) * 0.6)); y += w * 200; o = 1 - w; rot += w * 60; }
    if (o < 0.01) continue;
    runCards.push(
      <g key={i} transform={`rotate(${rot} ${x} ${y})`}>
        <Card id={ID} x={x - 13} y={y - 18} w={26} h={36} r={6} tint={tint} o={o} />
      </g>,
    );
  }

  const answerCard = (arrive: number, go: number, exit: number, key: string, op = 0) => {
    if (arrive <= 0.001) return null;
    const p = cardPlace(arrive, go, exit);
    if (p.o < 0.01) return null;
    const u = smooth(op);
    const w = lerp(p.w, OPEN.w, u), h = lerp(p.h, OPEN.h, u);
    const cx = p.x, cy = lerp(p.y, OPEN.y, u);
    const x = cx - w / 2, y = cy - h / 2;
    const detail = clamp((smooth(arrive) - 0.7) / 0.3) * (1 - clamp(go * 3));
    const sl = g(scene.slots);
    return (
      <g key={key} opacity={p.o}>
        <Card id={ID} x={x} y={y} w={w} h={h} tint="green">
          {detail > 0.01 && (
            <g opacity={detail}>
              {u < 0.5 ? (
                <g opacity={1 - u * 2}>
                  <T x={x + 20} y={y + 40} size={26} color="#d9f7d9">answer</T>
                  <Lines x={x + 20} y={y + 58} w={w * 0.5} n={2} color="#d9f7d9" o={0.5} />
                  {[0, 1, 2].map((k) => <rect key={k} x={x + w - 120 + k * 34} y={y + 24} width={26} height={34} rx={5} fill="#d9f7d9" opacity={0.35} />)}
                </g>
              ) : (
                <g opacity={u * 2 - 1}>
                  <g opacity={clamp(sl)}>
                    <T x={x + 20} y={y + 40} size={26} color="#e6fbe6">answer</T>
                    <Lines x={x + 130} y={y + 26} w={w - 150} n={2} color="#d9f7d9" o={0.55} />
                  </g>
                  <g opacity={clamp(sl - 1)}>
                    <T x={x + 20} y={y + 94} size={26} color="#e6fbe6">evidence</T>
                    {[0, 1, 2].map((k) => (
                      <g key={k}>
                        <rect x={x + 150 + k * 46} y={y + 66} width={36} height={40} rx={6} fill="#e8eef4" opacity={0.85} />
                        <circle cx={x + 158 + k * 46} cy={y + 74} r={4} fill={GREEN_HI} />
                        <rect x={x + 156 + k * 46} y={y + 84} width={22} height={3} fill="#3b4652" />
                        <rect x={x + 156 + k * 46} y={y + 92} width={16} height={3} fill="#3b4652" />
                      </g>
                    ))}
                  </g>
                  <g opacity={clamp(sl - 2)}>
                    <T x={x + 20} y={y + 148} size={26} color="#e6fbe6">confidence</T>
                    <circle cx={x + w - 34} cy={y + 140} r={9} fill={AMBER} />
                  </g>
                </g>
              )}
            </g>
          )}
        </Card>
      </g>
    );
  };

  // the next question flies from REFINE back to the run
  const nq = (() => {
    if (nextQ <= 0.01 || nextQ >= 1.99) return null;
    const u = smooth(clamp(nextQ));
    const fade = 1 - clamp(nextQ - 1);
    const e = exitMid(1);
    const cy0 = -20;
    const x = (1 - u) * (1 - u) * e.x + 2 * (1 - u) * u * ((e.x + RUN.x) / 2) + u * u * RUN.x;
    const y = (1 - u) * (1 - u) * e.y + 2 * (1 - u) * u * cy0 + u * u * RUN.y;
    return (
      <g opacity={clamp(nextQ * 3) * fade}>
        {u > 0.02 && <path d={`M${e.x},${e.y} Q${(e.x + RUN.x) / 2},${cy0} ${RUN.x},${RUN.y}`} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="8 8" opacity={0.5} />}
        <Card id={ID} x={x - 80} y={y - 30} w={160} h={60} tint="amber">
          <T x={x} y={y + 9} size={24} anchor="middle" color="#fff2c8">next question</T>
        </Card>
      </g>
    );
  })();

  // past rounds (line 7)
  const PAST = [48, 61, 55];
  const pastCards = PAST.map((v, k) => {
    const u = clamp(past - k);
    if (u <= 0.01) return null;
    const isBest = v === 61;
    const lift = isBest ? smooth(best) : 0;
    const x = GC.x + (k - 1) * 128, y = 338 - lift * 70;
    return (
      <g key={k} opacity={clamp(u * 2) * fade8}>
        {isBest && lift > 0.01 && <Glow x={x} y={y} r={90} color={INK} o={lift * 0.6} />}
        <Card id={ID} x={x - 54} y={y - 44} w={108} h={88} tint="green" rim={isBest && lift > 0.5 ? '#ffffff' : undefined}>
          <T x={x} y={y + 14} size={44} anchor="middle" weight={800} color={INK}>{String(v)}</T>
        </Card>
      </g>
    );
  });

  return (
    <Camera {...g(scene.cam)}>
      <CardDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-band`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b2530" />
          <stop offset="0.5" stopColor="#2a3644" />
          <stop offset="1" stopColor="#1b2530" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* the run (the same tape, closed into a loop) and the paper's outer loop around it */}
      <g opacity={fade8}>
        <circle cx={RUN.x} cy={RUN.y} r={RUN.r} fill="none" stroke="#121a22" strokeWidth={50} />
        {runCards}
        {fresh > 0.01 && (
          <g>
            <Card id={ID} x={RUN.x - 15} y={RUN.y - RUN.r - 21} w={30} h={42} r={6} tint="slate" o={fresh} rim={INK} />
            <T x={RUN.x} y={RUN.y + 10} size={24} anchor="middle" color={INK} o={fresh}>original</T>
            <T x={RUN.x} y={RUN.y + 38} size={24} anchor="middle" color={INK} o={fresh}>question only</T>
          </g>
        )}
        {g(scene.outer) > 0.01 && (
          <g>
            <circle cx={RUN.x} cy={RUN.y} r={RUN.r + 52} fill="none" stroke={GREY} strokeWidth={3} strokeDasharray="10 8"
              strokeDashoffset={-turn * 400} opacity={0.85 * g(scene.outer)} transform={`rotate(${-90 + (1 - g(scene.outer)) * -120} ${RUN.x} ${RUN.y})`} />
            <path d={`M${RUN.x + RUN.r + 52 - 10},${RUN.y - 14} l10,14 l10,-14`} fill="none" stroke={GREY} strokeWidth={3} opacity={g(scene.outer)} />
          </g>
        )}
        <T x={RUN.x} y={RUN.y - RUN.r - 76} size={30} anchor="middle" color={INK} o={g(scene.outerLabel)}>outer loop</T>
        <T x={RUN.x} y={RUN.y + RUN.r + 96} size={24} anchor="middle" color={GREY} weight={500} o={g(scene.outerLabel)}>paper only</T>
        {/* trajectory labels */}
        <T x={50} y={RUN.y + RUN.r + 92} size={24} color={DIM} weight={500} o={g(scene.trajLabel) * (1 - wipe)}>trajectory =</T>
        <T x={50} y={RUN.y + RUN.r + 122} size={24} color={DIM} weight={500} o={g(scene.trajLabel) * (1 - wipe)}>the whole run so far</T>
        <T x={50} y={RUN.y - RUN.r - 108} size={30} color={INK} o={g(scene.progress)}>any useful progress?</T>
        <T x={50} y={RUN.y - RUN.r - 76} size={24} color={DIM} weight={500} o={g(scene.judge)}>the model itself judges</T>
        <T x={RUN.x} y={RUN.y - 4} size={28} anchor="middle" color={GREEN_HI} o={kept}>kept</T>
        <T x={RUN.x} y={RUN.y + 28} size={26} anchor="middle" color={AMBER} o={open}>open</T>
        <T x={RUN.x} y={RUN.y + 10} size={28} anchor="middle" color={ROSE} o={messy * (1 - clamp(wipe * 3))}>noisy</T>
        <T x={RUN.x} y={RUN.y + 10} size={28} anchor="middle" color={ROSE} o={clamp(wipe * 3) * (1 - fresh)}>wiped</T>
      </g>

      {/* the gate: a confidence arch */}
      <g transform={archT}>
        {arch > 0.01 && (
          <g>
            <path d={arcPath(0, 100)} fill="none" stroke={`url(#${ID}-band)`} strokeWidth={TH} strokeLinecap="round"
              strokeDasharray={`${arch * 900} 2000`} />
            <path d={arcPath(0, 100, R + TH / 2)} fill="none" stroke="#9fb0c2" strokeWidth={1.5} opacity={0.35 * arch} />
            <path d={arcPath(0, 100, R - TH / 2)} fill="none" stroke="#000" strokeWidth={2} opacity={0.4 * arch} />
            {/* pillars */}
            <rect x={GC.x - R - TH / 2} y={GC.y} width={TH} height={lerp(0, 40, arch)} fill="#1b2530" />
            <rect x={GC.x + R - TH / 2} y={GC.y} width={TH} height={lerp(0, 40, arch)} fill="#1b2530" />
          </g>
        )}
        {ticks}
        {gauge > 0.01 && (
          <g opacity={gauge * fade8}>
            <T x={GC.x - R} y={GC.y + 76} size={26} anchor="middle" color={DIM}>0</T>
            <T x={GC.x + R} y={GC.y + 76} size={26} anchor="middle" color={DIM}>100</T>
          </g>
        )}
        {/* score fill and needle bead */}
        {showNeedle && score > 0.3 && <path d={arcPath(0, score)} fill="none" stroke={verdictCol} strokeWidth={TH - 10} strokeLinecap="round" opacity={0.85 * gauge} />}
        {showNeedle && (() => {
          const p = onArc(score);
          return (
            <g opacity={gauge}>
              <Glow x={p.x} y={p.y} r={46} color={verdictCol} />
              <circle cx={p.x} cy={p.y} r={17} fill="#0b1118" stroke={verdictCol} strokeWidth={5} />
            </g>
          );
        })()}
        {/* past rounds' beads */}
        {past > 0.01 && [48, 61, 55].map((v, k) => {
          const u = clamp(past - k);
          const p = onArc(v);
          return u > 0.01 ? <circle key={k} cx={p.x} cy={p.y} r={10} fill={v === 61 && best > 0.5 ? INK : AMBER} opacity={u} /> : null;
        })}
        {/* the pass mark */}
        {pass > 0.01 && (() => {
          const a = onArc(PASS, R + TH / 2 + 14), b = onArc(PASS, R - TH / 2 - 14);
          const l = onArc(PASS, R + TH / 2 + 30);
          const u = g(scene.unknown);
          return (
            <g>
              <line x1={lerp(b.x, a.x, 0)} y1={b.y} x2={lerp(b.x, a.x, pass)} y2={lerp(b.y, a.y, pass)} stroke={INK} strokeWidth={6} strokeLinecap="round" />
              <g opacity={pass * fade8}>
                <T x={l.x + 6} y={l.y - 8} size={28} color={INK}>pass mark</T>
                <T x={l.x + 6} y={l.y + 22} size={22} color={DIM} weight={500}>(threshold)</T>
              </g>
              {u > 0.01 && (
                <T x={l.x + 10} y={l.y + 8} size={lerp(40, 96, u)} color={AMBER} weight={800} o={u}>?</T>
              )}
            </g>
          );
        })()}
        {/* the score */}
        <g opacity={scoreShow * (past > 0.01 ? 0 : 1)}>
          <T x={GC.x} y={258} size={88} anchor="middle" weight={800} color={verdictCol}>{String(Math.round(g(scene.score)))}</T>
          <T x={GC.x} y={290} size={22} anchor="middle" weight={500} color={DIM}>example score</T>
        </g>
      </g>

      {/* the ingredients of confidence */}
      {lamps > 0.01 && lampsOut < 0.99 && (
        <g opacity={1 - lampsOut}>
          {['complete', 'consistent', 'provenance', 'still current'].map((w, k) => {
            const u = clamp(lamps - k);
            const y = 156 + k * 84;
            return (
              <g key={k} opacity={u}>
                <circle cx={924} cy={y - 9} r={14} fill={u > 0.5 ? AMBER : '#2c3a48'} />
                {u > 0.5 && <circle cx={924} cy={y - 9} r={24} fill={AMBER} opacity={0.15} />}
                <T x={952} y={y} size={30} color={INK}>{w}</T>
                {k === 2 && <T x={952} y={y + 30} size={22} color={DIM} weight={500}>where each fact came from</T>}
              </g>
            );
          })}
        </g>
      )}

      {/* exits */}
      {EXITS.map((e, i) => {
        const o = g(scene.exits[i]) * fade8;
        if (o < 0.01) return null;
        const active = (i === 0 && goA > 0.05 && goA < 1) || (i === 1 && goB > 0.05 && goB < 1) || (i === 2 && goC > 0.05 && goC < 1);
        return (
          <g key={i} opacity={o}>
            {active && <Glow x={EX + EW / 2} y={e.y + EH / 2} r={120} color={e.color} />}
            <path d={`M${EX},${e.y + EH} V${e.y + 30} Q${EX},${e.y} ${EX + 30},${e.y} H${EX + EW - 30} Q${EX + EW},${e.y} ${EX + EW},${e.y + 30} V${e.y + EH}`}
              fill="#0d141c" stroke={e.color} strokeWidth={active ? 4 : 2.5} />
            <T x={EX + EW / 2} y={e.y + EH / 2 + 12} size={34} anchor="middle" weight={800} color={e.color}>{e.name}</T>
          </g>
        );
      })}

      {/* answer cards */}
      {answerCard(cardA, goA, 0, 'A', g(scene.opened))}
      {answerCard(cardB, goB, 1, 'B')}
      {answerCard(cardC, goC, 2, 'C')}
      {nq}

      {/* past rounds */}
      {pastCards}
      {past > 0.01 && (
        <g opacity={fade8}>
          <g opacity={cap}>
            <rect x={GC.x + 200} y={290} width={8} height={100} rx={4} fill={ROSE} />
            <T x={GC.x + 220} y={350} size={26} color={ROSE}>capped</T>
          </g>
          <T x={GC.x} y={444} size={22} anchor="middle" color={DIM} weight={500} o={clamp(past)}>made-up scores, one per round</T>
          <T x={GC.x} y={482} size={28} anchor="middle" color={INK} o={best}>highest score returned</T>
        </g>
      )}

      {/* the paper's count of wrong answers */}
      {g(scene.bars) > 0.01 && (() => {
        const u = smooth(g(scene.bars));
        return (
          <g>
            <T x={BX} y={150} size={34} color={INK} o={u}>wrong answers in the paper</T>
            <T x={BX + BW} y={150} size={28} color={ROSE} anchor="end" o={g(scene.said60)}>scored 60 or higher</T>
            {BARS.map((b, k) => {
              const red = smooth(k === 0 ? g(scene.red1) : g(scene.red2));
              const full = BW * u;
              const redW = (BW * b.above) / 100 * red;
              return (
                <g key={k} opacity={u}>
                  <T x={BX} y={b.y - 16} size={28} color={DIM} weight={600}>{b.name}</T>
                  <rect x={BX} y={b.y} width={full} height={BH} rx={10} fill="#3a4654" />
                  {redW > 0.5 && <rect x={BX + BW - redW} y={b.y} width={redW} height={BH} rx={10} fill={ROSE} />}
                  {redW > 0.5 && <rect x={BX + BW - redW} y={b.y} width={Math.min(12, redW)} height={BH} fill={ROSE} />}
                  <T x={BX + 20} y={b.y + BH / 2 + 10} size={28} color={INK} o={red}>{`${b.below.toFixed(1)}%${k === 0 ? ' below 60' : ''}`}</T>
                  <T x={BX + BW - 20} y={b.y + BH / 2 + 20} size={56} anchor="end" weight={800} color="#1a0a0e" o={red}>{`${b.above.toFixed(1)}%`}</T>
                </g>
              );
            })}
          </g>
        );
      })()}
      <T x={1080} y={430} size={24} anchor="middle" color={AMBER} o={g(scene.unknown)}>threshold: no value given</T>
    </Camera>
  );
}
export const vizScene = () => scene;
