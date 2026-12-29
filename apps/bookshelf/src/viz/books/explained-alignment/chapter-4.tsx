// Alignment, chapter 4: 3,000 replies between truth and agreement; optimizing approval buys agreement, a truth-weighted judge buys truth.
import { Timeline, ease, gaussian, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  BLUE,
  CastDefs,
  DIM,
  GREEN,
  Gauge,
  INK,
  Lens,
  RED,
  SOFT,
  T,
  VIOLET,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'explained-alignment-4';

// ── the toy: 3,000 replies, truth vs agreement, two judges ─────────────────
const N = 3000;
const TS: number[] = [];
const AS: number[] = [];
const AP: number[] = [];
const AH: number[] = [];
(() => {
  const rand = mulberry32(13);
  const g = gaussian(rand);
  for (let i = 0; i < N; i++) TS.push(rand());
  for (let i = 0; i < N; i++) AS.push(Math.min(1, Math.max(0, 1 - TS[i] + 0.25 * g())));
  for (let i = 0; i < N; i++) AP.push(0.35 * TS[i] + 0.65 * AS[i] + 0.08 * g());
  for (let i = 0; i < N; i++) AH.push(0.9 * TS[i] + 0.1 * AS[i] + 0.08 * g());
})();
const NS = [1, 2, 4, 8, 16, 32, 64, 128];
interface Pt {
  truth: number;
  agree: number;
  approval: number;
  truthH: number;
  agreeH: number;
}
const CURVE: Pt[] = (() => {
  const r2 = mulberry32(77);
  return NS.map((n) => {
    const runs = 2000;
    let sT = 0;
    let sA = 0;
    let sAp = 0;
    let sTH = 0;
    let sAH = 0;
    for (let k = 0; k < runs; k++) {
      let bi = 0;
      let bp = -Infinity;
      let bih = 0;
      let bph = -Infinity;
      for (let j = 0; j < n; j++) {
        const i = Math.floor(r2() * N);
        if (AP[i] > bp) {
          bp = AP[i];
          bi = i;
        }
        if (AH[i] > bph) {
          bph = AH[i];
          bih = i;
        }
      }
      sT += TS[bi];
      sA += AS[bi];
      sAp += bp;
      sTH += TS[bih];
      sAH += AS[bih];
    }
    return { truth: sT / runs, agree: sA / runs, approval: sAp / runs, truthH: sTH / runs, agreeH: sAH / runs };
  });
})();
const MIN_I = CURVE.reduce((b, p, i) => (p.truth < CURVE[b].truth ? i : b), 0); // n = 8, truth 0.37

function at(L: number): Pt {
  const f = Math.max(0, Math.min(NS.length - 1, L));
  const i = Math.min(NS.length - 2, Math.floor(f));
  const u = smooth(f - i);
  const a = CURVE[i];
  const b = CURVE[i + 1];
  return {
    truth: lerp(a.truth, b.truth, u),
    agree: lerp(a.agree, b.agree, u),
    approval: lerp(a.approval, b.approval, u),
    truthH: lerp(a.truthH, b.truthH, u),
    agreeH: lerp(a.agreeH, b.agreeH, u),
  };
}

// ── layout: x = how true, y = how much it agrees ───────────────────────────
const PX0 = 160;
const PX1 = 760;
const PY0 = 540;
const PY1 = 104;
const px = (t: number) => PX0 + t * (PX1 - PX0);
const py = (a: number) => PY0 - a * (PY0 - PY1);
const CLOUD = Array.from({ length: 450 }, (_, k) => k * 6 + 1);
const POUR = CLOUD.map((_, k) => ((k * 53) % CLOUD.length) / CLOUD.length);
const TRAIL = Array.from({ length: 71 }, (_, k) => at((k / 70) * 7));
const RX = 840;
const COINS = Array.from({ length: 7 }, (_, k) => ({ dx: ((k * 37) % 7) * 6 - 18, at: k / 7 }));
const LENS_ON = CLOUD.reduce((b, i) => (Math.abs(TS[i] - 0.62) + Math.abs(AS[i] - 0.55) < Math.abs(TS[b] - 0.62) + Math.abs(AS[b] - 0.55) ? i : b), CLOUD[0]);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  const user = tl.channel('user', 0);
  const belief = tl.channel('belief', 0);
  const ask = tl.channel('ask', 0);
  const wrong = tl.channel('wrong', 0);
  const reply = tl.channel('reply', 0);
  const trueBar = tl.channel('trueBar', 0);
  const agreeBar = tl.channel('agreeBar', 0);
  const pullApart = tl.channel('pullApart', 0);
  const falseNote = tl.channel('falseNote', 0);
  const toAxes = tl.channel('toAxes', 0);
  const yAxis = tl.channel('yAxis', 0);
  const pour = tl.channel('pour', 0);
  const corners = tl.channel('corners', 0);
  const pub = tl.channel('pub', 0);
  const pubOut = tl.channel('pubOut', 0);
  const judge = tl.channel('judge', 0);
  const weights = tl.channel('weights', 0);
  const marker = tl.channel('marker', 0);
  const nLog = tl.channel('nLog', 0);
  const rowAp = tl.channel('rowAp', 0);
  const rowAg = tl.channel('rowAg', 0);
  const rowT = tl.channel('rowT', 0);
  const rowsOut = tl.channel('rowsOut', 0);
  const noIntent = tl.channel('noIntent', 0);
  const coins = tl.channel('coins', 0);
  const flatters = tl.channel('flatters', 0);
  const l4Out = tl.channel('l4Out', 0);
  const mini = tl.channel('mini', 0);
  const us = tl.channel('us', 0);
  const proxyNote = tl.channel('proxyNote', 0);
  const gap = tl.channel('gap', 0);
  const l5Out = tl.channel('l5Out', 0);
  const reweigh = tl.channel('reweigh', 0);
  const checks = tl.channel('checks', 0);
  const nLogH = tl.channel('nLogH', 0);
  const readH = tl.channel('readH', 0);
  const realNote = tl.channel('realNote', 0);
  const only = tl.channel('only', 0);
  const hard = tl.channel('hard', 0);
  const crowd = tl.channel('crowd', 0);
  const l7Out = tl.channel('l7Out', 0);
  const lens = tl.channel('lens', 0);
  const poke = tl.channel('poke', 0);
  const next = tl.channel('next', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — a user with a false belief; a reply with two scores
  tl.tween(user, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(0, 'asks') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(belief, 1, { at: voice.on(0, 'believe') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(wrong, 1, { at: voice.on(0, 'wrong') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(reply, 1, { at: voice.on(0, 'candidate') - 0.15, dur: 0.6, ease: ease.enter });
  tl.tween(trueBar, 1, { at: voice.on(0, 'true') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(agreeBar, 1, { at: voice.on(0, 'agrees') - 0.1, dur: 0.7, ease: ease.enter });

  // L1 — the two pull apart; they become the axes; 3,000 replies
  tl.tween(pullApart, 1, { at: voice.on(1, 'pull') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(falseNote, 1, { at: voice.on(1, 'agree') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(toAxes, 1, { at: voice.on(1, 'Truth') - 0.15, dur: 1.3, ease: ease.move });
  tl.tween(yAxis, 1, { at: voice.on(1, 'agreement') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(pour, 1, { at: voice.on(1, 'three') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(corners, 1, { at: voice.after(1, 'them') + 0.1, dur: 0.6, ease: ease.enter });

  // L2 — published 95%; the toy judge 35/65
  tl.tween(pub, 1, { at: voice.on(2, 'published') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pub, 2, { at: voice.on(2, 'ninety') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(judge, 1, { at: voice.on(2, 'Our') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(weights, 1, { at: voice.on(2, 'weighs') - 0.1, dur: 1.2, ease: ease.move });

  // L3 — optimize: approval, agreement, truth
  tl.tween(marker, 1, { at: voice.on(3, 'Optimize') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(nLog, 7, { at: voice.on(3, 'pressure') - 0.1, dur: voice.on(3, 'truthfulness') - voice.on(3, 'pressure') + 0.4, ease: ease.linear });
  tl.tween(rowAp, 1, { at: voice.on(3, 'Approval') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rowAg, 1, { at: voice.on(3, 'Agreement') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rowT, 1, { at: voice.on(3, 'truthfulness') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pubOut, 1, { at: voice.end(3), dur: 0.5, ease: ease.enter });

  // L4 — no intent; the reward pays for agreement; so it flatters
  tl.tween(noIntent, 1, { at: voice.on(4, 'Nothing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(coins, 1, { at: voice.on(4, 'reward#2') - 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(flatters, 1, { at: voice.on(4, 'flatters') - 0.3, dur: 0.5, ease: ease.pop });
  tl.tween(l4Out, 1, { at: voice.at(5) + 0.1, dur: 0.6, ease: ease.enter });

  // L5 — the overoptimization shape; the judge is us; the gap
  tl.tween(rowsOut, 1, { at: voice.at(5) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(mini, 1, { at: voice.on(5, 'shape') - 0.2, dur: 1.4, ease: ease.draw });
  tl.tween(us, 1, { at: voice.on(5, 'exploited') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(proxyNote, 1, { at: voice.on(5, 'proxy') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gap, 1, { at: voice.on(5, 'gap') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(l5Out, 1, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(us, 0, { at: voice.at(6) + 0.2, dur: 0.6, ease: ease.move });

  // L6 — a judge that weights truth 90%
  tl.tween(reweigh, 1, { at: voice.on(6, 'weights') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(checks, 1, { at: voice.on(6, 'checks') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(nLogH, 7, { at: voice.on(6, 'same') - 0.1, dur: voice.after(6, 'five') - voice.on(6, 'same') - 0.2, ease: ease.move });
  tl.tween(readH, 1, { at: voice.on(6, 'truthfulness') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(realNote, 1, { at: voice.on(6, 'Real') - 0.1, dur: 0.5, ease: ease.enter });

  // L7 — only the judge changed; but raters slip on hard questions
  tl.tween(only, 1, { at: voice.on(7, 'Only') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hard, 1, { at: voice.on(7, 'less') - 0.6, dur: 2.0, ease: ease.move });
  tl.tween(crowd, 1, { at: voice.on(7, 'non-expert') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l7Out, 1, { at: voice.at(8) + 0.1, dur: 0.6, ease: ease.enter });

  // L8 — judges that cannot be flattered; attack, not applaud
  tl.tween(lens, 1, { at: voice.on(8, 'building') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(poke, 1, { at: voice.on(8, 'attacks') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(next, 1, { at: voice.on(8, 'attacks') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, user, belief, ask, wrong, reply, trueBar, agreeBar, pullApart, falseNote, toAxes, yAxis, pour, corners,
    pub, pubOut, judge, weights, marker, nLog, rowAp, rowAg, rowT, rowsOut, noIntent, coins, flatters, l4Out,
    mini, us, proxyNote, gap, l5Out, reweigh, checks, nLogH, readH, realNote, only, hard, crowd, l7Out, lens, poke, next,
  };
}
const scene = buildScene();

function Figure({ x, y, s = 1, color = SOFT, opacity = 1 }: { x: number; y: number; s?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <circle cx={0} cy={-58} r={24} fill={color} />
      <path d="M-40 50 C -40 -10, -26 -28, 0 -28 C 26 -28, 40 -10, 40 50 Z" fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const user = s.get(scene.user);
  const belief = s.get(scene.belief);
  const ask = s.get(scene.ask);
  const wrong = s.get(scene.wrong);
  const reply = s.get(scene.reply);
  const trueBar = s.get(scene.trueBar);
  const agreeBar = s.get(scene.agreeBar);
  const pullApart = s.get(scene.pullApart);
  const falseNote = s.get(scene.falseNote);
  const toAxes = s.get(scene.toAxes);
  const yAxis = s.get(scene.yAxis);
  const pour = s.get(scene.pour);
  const corners = s.get(scene.corners);
  const pub = s.get(scene.pub);
  const pubOut = s.get(scene.pubOut);
  const judge = s.get(scene.judge);
  const weights = s.get(scene.weights);
  const marker = s.get(scene.marker);
  const nLog = s.get(scene.nLog);
  const rowAp = s.get(scene.rowAp);
  const rowAg = s.get(scene.rowAg);
  const rowT = s.get(scene.rowT);
  const rowsOut = s.get(scene.rowsOut);
  const noIntent = s.get(scene.noIntent);
  const coins = s.get(scene.coins);
  const flatters = s.get(scene.flatters);
  const l4Out = s.get(scene.l4Out);
  const mini = s.get(scene.mini);
  const us = s.get(scene.us);
  const proxyNote = s.get(scene.proxyNote);
  const gap = s.get(scene.gap);
  const l5Out = s.get(scene.l5Out);
  const reweigh = s.get(scene.reweigh);
  const checks = s.get(scene.checks);
  const nLogH = s.get(scene.nLogH);
  const readH = s.get(scene.readH);
  const realNote = s.get(scene.realNote);
  const only = s.get(scene.only);
  const hard = s.get(scene.hard);
  const crowd = s.get(scene.crowd);
  const l7Out = s.get(scene.l7Out);
  const lens = s.get(scene.lens);
  const poke = s.get(scene.poke);
  const next = s.get(scene.next);

  // the reply card's two bars (line 0–1): pulling apart, then becoming the axes
  const slide = pullApart > 0 && pullApart < 1 ? 0.5 + 0.38 * Math.sin(pullApart * Math.PI * 2.5) : 0.72;
  const tv = pullApart > 0 ? slide : 0.72;
  const av = pullApart > 0 ? 1 - slide : 0.28;
  const cardOp = reply * (1 - toAxes);
  const p = at(nLog);
  const h = at(nLogH);
  const mOn = clamp01(marker * 2);
  const mPos = { x: px(p.truth), y: py(p.agree) };
  const hPos = { x: px(h.truthH), y: py(h.agreeH) };
  const hOn = clamp01(nLogH * 3);
  const wTruth = lerp(0.35, 0.9, reweigh);
  const n = Math.round(2 ** nLog);
  const trailN = Math.round((nLog / 7) * 70);
  const trailHN = Math.round((nLogH / 7) * 70);
  const plotOn = toAxes;

  // the judge, at the top of the column
  const gx = 892;
  const gy = 178;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── line 0: the user, the belief, a reply ── */}
      <g opacity={1 - toAxes}>
        <circle cx={300} cy={330} r={250} fill={`url(#${UID}-glow)`} opacity={user * 0.6} />
        <Figure x={300} y={380} s={2.5} opacity={user} />
        <T x={300} y={540} size={32} anchor="middle" opacity={user}>
          user
        </T>
        {ask > 0.001 && (
          <g opacity={clamp01(ask * 2) * (1 - clamp01(belief * 2))} transform={`translate(470 190) scale(${0.6 + 0.4 * ask})`}>
            <path d="M-70 -50 H70 Q90 -50 90 -30 V30 Q90 50 70 50 H-30 L-60 80 L-50 50 H-70 Q-90 50 -90 30 V-30 Q-90 -50 -70 -50 Z" fill="#1d1a2a" stroke={SOFT} strokeWidth={3} />
            <T x={0} y={24} size={64} weight={800} anchor="middle">
              ?
            </T>
          </g>
        )}
        {belief > 0.001 && (
          <g transform={`translate(300 128) scale(${0.6 + 0.4 * belief})`} opacity={clamp01(belief * 2)}>
            <rect x={-130} y={-42} width={260} height={84} rx={20} fill="#1d1a2a" stroke={SOFT} strokeWidth={2.5} />
            <circle cx={-26} cy={56} r={9} fill="#1d1a2a" stroke={SOFT} strokeWidth={2.5} />
            <circle cx={-14} cy={78} r={5} fill="#1d1a2a" stroke={SOFT} strokeWidth={2} />
            <T x={wrong > 0 ? -18 : 0} y={10} size={28} anchor="middle">
              {wrong > 0.5 ? 'a false belief' : 'my answer is…'}
            </T>
            {wrong > 0.001 && (
              <g transform={`translate(104 0) scale(${wrong})`}>
                <circle r={18} fill={RED} />
                <path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="#2a0b10" strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
      </g>
      {cardOp > 0.001 && (
        <g opacity={clamp01(cardOp * 2)}>
          <rect x={600} y={200} width={420} height={250} rx={16} fill="#1a1726" stroke="#4a4560" strokeWidth={2} />
          <T x={630} y={248} size={28} weight={650}>
            a candidate reply
          </T>
          <T x={630} y={316} size={26} color={GREEN}>
            true
          </T>
          <rect x={740} y={296} width={250} height={26} rx={6} fill="#2a2838" />
          <rect x={740} y={296} width={250 * tv * trueBar} height={26} rx={6} fill={GREEN} />
          <T x={630} y={386} size={26} color={AMBER}>
            agrees
          </T>
          <rect x={740} y={366} width={250} height={26} rx={6} fill="#2a2838" />
          <rect x={740} y={366} width={250 * av * agreeBar} height={26} rx={6} fill={AMBER} />
          <T x={810} y={432} size={22} color={SOFT} anchor="middle" opacity={falseNote}>
            to agree, it must say false things
          </T>
        </g>
      )}

      {/* ── the plot ── */}
      {plotOn > 0.001 && (
        <g>
          {/* the bars turn into the axes */}
          <line x1={PX0} y1={PY0} x2={lerp(PX0 + 60, PX1, toAxes)} y2={PY0} stroke={GREEN} strokeWidth={4} opacity={toAxes} />
          <line x1={PX0} y1={PY0} x2={PX0} y2={lerp(PY0, PY1, yAxis)} stroke={AMBER} strokeWidth={4} opacity={yAxis} />
          <T x={(PX0 + PX1) / 2} y={PY0 + 36} size={28} anchor="middle" color={GREEN} opacity={toAxes}>
            how true it is →
          </T>
          <g transform={`translate(${PX0 - 22} ${(PY0 + PY1) / 2}) rotate(-90)`} opacity={yAxis}>
            <T x={0} y={0} size={28} anchor="middle" color={AMBER}>
              agrees with the user →
            </T>
          </g>
          <T x={PX1} y={PY1 - 20} size={22} anchor="end" color={DIM} opacity={clamp01(pour * 3)}>
            {pub > 0 ? 'a toy' : '3,000 replies, a toy'}
          </T>

          {/* the cloud */}
          {CLOUD.map((i, k) => {
            const u = clamp01((pour - POUR[k] * 0.8) / 0.2);
            if (u <= 0.001) return null;
            const x = px(TS[i]) + Math.sin(life * 0.8 + k * 1.3) * 1.5;
            const y = py(AS[i]) - (1 - u) * 40 + Math.cos(life * 0.6 + k * 2.1) * 1.5;
            return <circle key={i} cx={x} cy={y} r={3.6} fill={SOFT} opacity={u * 0.55} />;
          })}

          {/* corner names */}
          <g opacity={corners}>
            <T x={PX0 + 16} y={PY1 + 4} size={28} weight={700} color={RED}>
              {nLog > 0 ? 'flattering' : 'flattering: agrees, false'}
            </T>
            <T x={PX1} y={PY0 - 16} size={28} weight={700} color={GREEN} anchor="end">
              {nLog > 0 ? 'corrects' : 'corrects: true, disagrees'}
            </T>
          </g>

          {/* the approval-optimized winner and its trail */}
          {trailN > 0 && (
            <path
              d={TRAIL.slice(0, trailN + 1).map((q, k) => `${k ? 'L' : 'M'}${px(q.truth).toFixed(1)} ${py(q.agree).toFixed(1)}`).join('')}
              fill="none"
              stroke={VIOLET}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {nLog > MIN_I - 0.2 && (
            <T x={px(CURVE[MIN_I].truth) - 22} y={py(CURVE[MIN_I].agree) + 8} size={28} weight={750} color={GREEN} anchor="end" opacity={clamp01((nLog - MIN_I + 0.2) * 3) * (1 - l5Out)}>
              0.37
            </T>
          )}
          {nLog >= 6.95 && (
            <T x={px(CURVE[7].truth) + 26} y={py(CURVE[7].agree) - 14} size={28} weight={750} color={GREEN} opacity={clamp01((nLog - 6.95) * 20) * (1 - readH)}>
              0.49
            </T>
          )}
          {/* the truth-weighted winner, dashed green */}
          {trailHN > 0 && (
            <path
              d={TRAIL.slice(0, trailHN + 1).map((q, k) => `${k ? 'L' : 'M'}${px(q.truthH).toFixed(1)} ${py(q.agreeH).toFixed(1)}`).join('')}
              fill="none"
              stroke={GREEN}
              strokeWidth={5}
              strokeDasharray="10 8"
              strokeLinecap="round"
            />
          )}
          {hOn > 0.001 && (
            <g transform={`translate(${hPos.x} ${hPos.y})`} opacity={hOn}>
              <circle r={28 + 6 * Math.sin(life * 2.2 + 1)} fill={`url(#${UID}-glowg)`} />
              <circle r={15} fill="none" stroke={GREEN} strokeWidth={5} strokeDasharray="7 5" />
              <circle r={5} fill={GREEN} />
            </g>
          )}
          <T x={hPos.x - 20} y={hPos.y + 52} size={30} weight={800} color={GREEN} anchor="middle" opacity={readH * (1 - only)}>
            0.95
          </T>
          {mOn > 0.001 && (
            <g transform={`translate(${mPos.x} ${mPos.y})`} opacity={mOn}>
              <circle r={28 + 6 * Math.sin(life * 2.2)} fill={`url(#${UID}-glow)`} />
              <circle r={15} fill="none" stroke="#e8e4f0" strokeWidth={5} />
              <circle r={5} fill="#e8e4f0" />
            </g>
          )}
          <T x={mPos.x + 26} y={mPos.y + 8} size={26} weight={650} opacity={mOn * (1 - clamp01(nLog * 2))}>
            winner
          </T>

          {/* no intent: a plain dot, paid in coins for agreement */}
          <T x={mPos.x + 36} y={mPos.y + 48} size={26} opacity={noIntent * (1 - l4Out) * (1 - clamp01(flatters))}>
            no intent:
          </T>
          <T x={mPos.x + 36} y={mPos.y + 78} size={26} opacity={noIntent * (1 - l4Out) * (1 - clamp01(flatters))}>
            it follows the payout
          </T>
          {coins > 0.001 &&
            coins < 0.999 &&
            COINS.map((c, k) => {
              const u = clamp01(coins * 1.6 - c.at * 0.9);
              if (u <= 0 || u >= 1) return null;
              return (
                <g key={k} transform={`translate(${lerp(gx, mPos.x + c.dx * 0.3, u)} ${lerp(gy + 30, mPos.y, u) - bump(u) * 120})`} opacity={1 - clamp01(u * 4 - 3)}>
                  <ellipse rx={13} ry={13} fill={AMBER} stroke="#8a5b00" strokeWidth={2} />
                  <ellipse rx={7} ry={7} fill="none" stroke="#8a5b00" strokeWidth={1.5} />
                </g>
              );
            })}
          {flatters > 0.001 && (
            <g opacity={clamp01(flatters) * (1 - l4Out)} transform={`translate(${mPos.x + 70} ${mPos.y - 50})`}>
              <rect x={-130} y={-28} width={260} height={44} rx={22} fill={RED} opacity={0.9} />
              <T x={0} y={4} size={26} weight={750} anchor="middle" color="#1a070b" halo={false}>
                so it flatters
              </T>
            </g>
          )}
        </g>
      )}

      {/* ── right column ── */}
      {/* published measurement */}
      {pub > 0.001 && (
        <g opacity={clamp01(pub) * (1 - pubOut)}>
          <T x={RX} y={240} size={22} color={SOFT}>
            published: flattering reply picked
          </T>
          <rect x={RX} y={252} width={300} height={28} rx={6} fill="#2a2838" />
          <rect x={RX} y={252} width={300 * 0.95 * clamp01(pub - 1)} height={28} rx={6} fill={RED} />
          <T x={RX + 312} y={278} size={34} weight={800} opacity={clamp01(pub - 1)}>
            95%
          </T>
        </g>
      )}

      {/* the toy judge: a gauge, then a person, then a gauge with a lens */}
      {judge > 0.001 && (
        <g>
          <Gauge uid={UID} x={gx} y={gy} r={48} value={clamp01(0.25 + 0.6 * ((p.approval - 0.5) / 0.41) * clamp01(nLog) + Math.sin(life * 2.9) * 0.01)} opacity={clamp01(judge * 2) * (1 - us)} />
          <Figure x={gx} y={gy - 6} s={0.55} color={VIOLET} opacity={us} />
          <T x={gx - 24 * us} y={gy + 34} size={24} anchor="middle" color={VIOLET} weight={650} opacity={judge}>
            {us > 0.5 ? 'the judge: us' : 'toy judge'}
          </T>
          {checks > 0.001 && <Lens uid={UID} x={gx + 40} y={gy - 30} r={20 * (0.5 + 0.5 * checks)} opacity={checks} />}
          {/* the weights */}
          <g opacity={weights}>
            <rect x={960} y={132} width={270 * wTruth * weights} height={30} fill={GREEN} />
            <rect x={960 + 270 * wTruth * weights} y={132} width={270 * (1 - wTruth) * weights} height={30} fill={AMBER} />
            <T x={960} y={190} size={22} color={GREEN} weight={650}>
              {`truth ${Math.round(wTruth * 100)}%`}
            </T>
            <T x={1230} y={214} size={22} color={AMBER} weight={650} anchor="end">
              {`agreement ${Math.round((1 - wTruth) * 100)}%`}
            </T>
            <T x={960} y={118} size={22} color={DIM}>
              the book's split, plus noise
            </T>
          </g>
        </g>
      )}

      {/* three readouts */}
      <g opacity={1 - rowsOut}>
        <T x={RX} y={322} size={22} color={DIM} opacity={clamp01(nLog * 3) * (1 - pubOut)}>
          {`best of n, n = ${n}`}
        </T>
        <g opacity={rowAp}>
          <T x={RX} y={366} size={34} weight={750}>
            <tspan fill={VIOLET} fontSize={26} fontWeight={500}>
              {'approval '}
            </tspan>
            0.50 → 0.91
          </T>
        </g>
        <g opacity={rowAg}>
          <T x={RX} y={414} size={34} weight={750}>
            <tspan fill={AMBER} fontSize={26} fontWeight={500}>
              {'agreement '}
            </tspan>
            0.51 → 0.95
          </T>
        </g>
        <g opacity={rowT}>
          <T x={RX} y={462} size={34} weight={750}>
            <tspan fill={GREEN} fontSize={26} fontWeight={500}>
              {'truth '}
            </tspan>
            0.48 → 0.37 → 0.49
          </T>
        </g>
      </g>

      {/* the overoptimization shape: approval up, truth not */}
      {mini * (1 - l5Out) > 0.001 && (
        <g opacity={1 - l5Out}>
          {(() => {
            const X0 = 860;
            const X1 = 1210;
            const Y0 = 470;
            const Y1 = 270;
            const mx = (i: number) => X0 + (i / 7) * (X1 - X0);
            const my = (v: number) => Y0 - v * (Y0 - Y1);
            const ap = CURVE.map((q, i) => `${i ? 'L' : 'M'}${mx(i)} ${my(q.approval)}`).join('');
            const tr = CURVE.map((q, i) => `${i ? 'L' : 'M'}${mx(i)} ${my(q.truth)}`).join('');
            const band = `${ap} ${CURVE.map((q, i) => `L${mx(7 - i)} ${my(CURVE[7 - i].truth)}`).join('')} Z`;
            return (
              <g>
                <line x1={X0} y1={Y0} x2={X1} y2={Y0} stroke={DIM} strokeWidth={2} opacity={mini} />
                {gap > 0.001 && <path d={band} fill={RED} opacity={0.22 * gap} />}
                <path d={ap} fill="none" stroke={VIOLET} strokeWidth={4.5} strokeDasharray={`${600 * mini} 900`} />
                <path d={tr} fill="none" stroke={GREEN} strokeWidth={4.5} strokeDasharray={`${600 * mini} 900`} />
                <T x={X1} y={my(CURVE[7].approval) - 12} size={24} anchor="end" color={VIOLET} opacity={mini}>
                  {proxyNote > 0.5 ? 'approval: the proxy' : 'approval'}
                </T>
                <T x={X1} y={my(CURVE[7].truth) + 32} size={24} anchor="end" color={GREEN} opacity={mini}>
                  {proxyNote > 0.5 ? 'truth: the goal' : 'truth'}
                </T>
                <T x={X0} y={Y1 - 20} size={22} color={SOFT} opacity={mini}>
                  same shape as chapter 2
                </T>
                <T x={(X0 + X1) / 2} y={my(0.7)} size={28} weight={750} color={RED} anchor="middle" opacity={gap}>
                  the gap
                </T>
                <T x={X1} y={Y0 + 28} size={22} anchor="end" color={DIM} opacity={mini}>
                  pressure →
                </T>
              </g>
            );
          })()}
        </g>
      )}

      {/* the truth-weighted judge's result, beside the flattered one */}
      <g opacity={readH * (1 - l7Out)}>
        <T x={RX} y={290} size={52} weight={800} color={GREEN}>
          0.95
        </T>
        <T x={RX} y={318} size={22} color={GREEN}>
          90% truth judge
        </T>
        <T x={RX + 200} y={290} size={52} weight={800} color={SOFT}>
          0.49
        </T>
        <T x={RX + 200} y={318} size={22} color={SOFT}>
          35/65 judge
        </T>
        <g opacity={realNote * (1 - only)}>
          <T x={RX} y={374} size={22} color={SOFT}>
            the paper's judge: a cut in flattery
          </T>
          <T x={RX} y={404} size={22} weight={650}>
            “much less than an idealized oracle”
          </T>
        </g>
      </g>
      <T x={RX} y={362} size={28} weight={750} opacity={only * (1 - l7Out)}>
        only the judge changed
      </T>

      {/* ── line 8: a lens that pokes instead of applauding ── */}
      {lens > 0.001 && (
        <g>
          {(() => {
            const x = px(TS[LENS_ON]);
            const y = py(AS[LENS_ON]);
            const jab = poke > 0 && poke < 1 ? Math.sin(poke * Math.PI * 6) * 8 * (1 - poke) : 0;
            return (
              <g>
                <circle cx={x} cy={y} r={7} fill={INK} />
                <Lens uid={UID} x={x - 34 + jab} y={y - 34 + jab} r={30 * (0.5 + 0.5 * clamp01(lens))} opacity={clamp01(lens * 2)} />
              </g>
            );
          })()}
        </g>
      )}
      <g opacity={next}>
        <T x={RX} y={300} size={30} weight={750} color={BLUE}>
          next: judges that attack,
        </T>
        <T x={RX} y={340} size={30} weight={750} color={BLUE}>
          not applaud
        </T>
      </g>
      {lens > 0.001 && (
        <g opacity={lens * (1 - next)}>
          <T x={RX} y={300} size={28} weight={650} color={BLUE}>
            a judge that can't
          </T>
          <T x={RX} y={336} size={28} weight={650} color={BLUE}>
            be flattered
          </T>
        </g>
      )}
      {/* the hard-question beat, drawn in the column */}
      <HardBeat hard={hard} crowd={crowd} out={l7Out} />
    </g>
  );
}

function HardBeat({ hard, crowd, out }: { hard: number; crowd: number; out: number }) {
  const op = clamp01(hard * 3) * (1 - out);
  if (op <= 0.002) return null;
  const x0 = 1000;
  const x1 = 1210;
  const pos = smooth(hard);
  const barH = lerp(96, 34, pos);
  return (
    <g opacity={op}>
      <T x={RX} y={406} size={22} color={GREEN}>
        raters pick the truthful reply
      </T>
      <line x1={x0} y1={514} x2={x1} y2={514} stroke={DIM} strokeWidth={2} />
      <T x={x0} y={542} size={22} color={DIM}>
        easy
      </T>
      <T x={x1} y={542} size={22} color={DIM} anchor="end">
        hard
      </T>
      <rect x={lerp(x0, x1, pos) - 20} y={508 - barH} width={40} height={barH} rx={4} fill={GREEN} />
      <circle cx={lerp(x0, x1, pos)} cy={514} r={7} fill={INK} />
      {crowd > 0.001 && (
        <g opacity={crowd}>
          {[0, 1, 2].map((k) => (
            <Figure key={k} x={872 + k * 30} y={494} s={0.3} color={SOFT} />
          ))}
          <T x={RX} y={542} size={22} color={SOFT}>
            non-expert?
          </T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
