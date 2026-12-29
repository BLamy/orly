// Agentic World Models, chapter 1: one long tape of nine cards gets a single reward at its end, then relights card by
// card until every observation teaches too, and every card pours into one loss.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { SceneState } from '../../core';
import {
  AMBER_LIT,
  ActionCard,
  Brace,
  CastDefs,
  DIM,
  GLOW,
  GOOD,
  INK,
  Label,
  LossMeter,
  Mark,
  ObsCard,
  Pulse,
  REWARD,
  SOFT,
  SupGlow,
  TEAL_LIT,
  BAD,
  bump,
  clamp01,
  lerp,
  mono,
  stag,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'agentic-world-models-1';

// ---- the tape ---------------------------------------------------------------------------------------------------
const N = 9;
const CW = 110;
const CH = 190;
const X0 = 50;
const CY = 150; // card top
const MIDY = CY + CH / 2; // 245
const SPAN = 1070; // home width of the tape
const KIND = ['A', 'O', 'A', 'O', 'A', 'O', 'A', 'O', 'A'] as const;
const AMBERS = [0, 2, 4, 6, 8];
const TEALS = [1, 3, 5, 7];
const cxHome = (i: number) => X0 + i * 120 + CW / 2;
const COIN = { x: 1180, y: MIDY, r: 38 };
const SB = 480; // signal strip baseline
const MET = { x: 640, y: 458, r: 66 };

/** Where card i sits and how wide it is, for `count` cards and a `tight` (no gaps) amount. */
function layout(count: number, tight: number) {
  if (count <= 9) {
    const g = lerp(10, 0, tight);
    return { w: CW, x: (i: number) => X0 + i * (CW + g) };
  }
  const g = Math.max(3, 10 - (count - 9) * 0.35);
  const w = (SPAN - g * (count - 1)) / count;
  return { w, x: (i: number) => X0 + i * (w + g) };
}

// What the lifted observation cards show (a made-up run).
const CONTENT: Record<number, { s: string; color?: string }[]> = {
  1: [
    { s: '3 failed,', color: BAD },
    { s: '12 passed', color: GOOD },
  ],
  3: [{ s: 'yaml spec' }, { s: 'cfg docs' }, { s: 'bug #212' }],
  5: [{ s: 'status:' }, { s: '  ok', color: GOOD }],
};
const TYPED = ['3', 'failed,', '12', 'passed'];

// Faint dust drifting behind everything: the slow life of the stage.
const rnd = mulberry32(11);
const DUST = Array.from({ length: 36 }, () => ({ x: rnd() * 1280, y: rnd() * 720, r: 0.8 + rnd() * 1.6, v: 4 + rnd() * 8 }));
// Sparks over the opened observations.
const SPARKS = Array.from({ length: 24 }, (_, k) => ({ card: TEALS[k % 4], dx: (rnd() - 0.5) * 80, h: 50 + rnd() * 70, d: rnd() * 0.5 }));

// A stream from the bottom of card i to the top of the meter (a cubic bezier).
function streamPts(i: number) {
  const x = cxHome(i);
  const a = (-170 + (160 * i) / 8) * (Math.PI / 180);
  const R = MET.r + 2;
  const ex = MET.x + R * Math.cos(a);
  const ey = MET.y + R * Math.sin(a);
  return [x, CY + CH + 4, x, CY + CH + 44, MET.x + (R + 46) * Math.cos(a), MET.y + (R + 46) * Math.sin(a), ex, ey];
}
function bez(p: number[], t: number) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — the tape builds
  const agent = vis(tl, 'agent', 0.05, 10.4, 0.4, 0.4);
  const track = tl.channel('track', 0);
  tl.tween(track, 0.35, { at: 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(track, 1, { at: voice.on(0, 'long'), dur: 0.9, ease: ease.draw });
  tl.tween(track, 0, { at: voice.on(0, 'answers'), dur: 0.4, ease: ease.move });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(0, 'call') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(count, 2, { at: voice.on(0, 'read') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(count, 3, { at: voice.on(0, 'call another') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(count, 4, { at: voice.on(0, 'read again') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(count, 34, { at: voice.on(0, 'dozens'), dur: 1.3, ease: ease.move });
  tl.tween(count, 8, { at: voice.on(0, 'dozens') + 1.35, dur: 0.6, ease: ease.move });
  const final = vis(tl, 'final', voice.on(0, 'answers') - 0.05, undefined, 0.5);
  const nameA = vis(tl, 'nameA', voice.on(0, 'call') - 0.05, voice.at(1), 0.5, 0.5);
  const nameO = vis(tl, 'nameO', voice.on(0, 'read') - 0.05, voice.at(1), 0.5, 0.5);
  const example = vis(tl, 'example', voice.on(0, 'call') + 0.3, undefined, 0.6);

  // L1 — one move, one reward
  const brace1 = vis(tl, 'brace1', voice.on(1, 'entire'), voice.at(2), 0.9, 0.5);
  const oneMove = vis(tl, 'oneMove', voice.on(1, 'one move'), voice.at(2), 0.5, 0.5);
  const tight = tl.channel('tight', 0);
  tl.tween(tight, 1, { at: voice.on(1, 'one move'), dur: 0.8, ease: ease.move });
  tl.tween(tight, 0, { at: voice.at(2), dur: 0.8, ease: ease.move });
  const coin = vis(tl, 'coin', voice.on(1, 'one reward') - 0.05, voice.at(3) + 0.3, 0.5, 0.6);
  const coinLabel = vis(tl, 'coinLabel', voice.on(1, 'one reward'), voice.at(2) - 0.2, 0.5, 0.4);
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 4, { at: voice.on(1, 'success'), dur: voice.at(2) + 0.4 - voice.on(1, 'success'), ease: ease.linear });

  // L2 — the tape goes dark; one reward, copied to the actions only
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(2), dur: 0.9, ease: ease.move });
  const rewardTag = vis(tl, 'rewardTag', voice.on(2, 'One reward'), voice.at(3) + 0.3, 0.5, 0.6);
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(2, 'One reward'), dur: 1.4, ease: ease.linear });
  const copy = tl.channel('copy', 0);
  tl.tween(copy, 1, { at: voice.on(2, 'copied'), dur: 1.9, ease: ease.linear });
  const zeros = vis(tl, 'zeros', voice.on(2, 'observation cards'), voice.at(4) - 0.6, 0.5, 0.5);
  const strip = vis(tl, 'strip', voice.on(2, 'copied'), voice.at(4) - 0.6, 0.5, 0.5);
  const sameLabel = vis(tl, 'sameLabel', voice.on(2, 'every action'), voice.at(4) - 0.6, 0.5, 0.5);
  const obsLabel = vis(tl, 'obsLabel', voice.on(2, 'observation cards'), voice.at(4) - 0.6, 0.5, 0.5);

  // L3 — which choice helped? equal bars; zero for the observations
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(3, 'explain'), dur: 1.0, ease: ease.linear });
  tl.tween(ask, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.move });
  const askLabel = vis(tl, 'askLabel', voice.on(3, 'explain'), voice.end(3) + 0.1, 0.5, 0.5);
  const level = tl.channel('level', 0);
  tl.tween(level, 1, { at: voice.on(3, 'reaches'), dur: 1.0, ease: ease.draw });
  const zeroPulse = tl.channel('zeroPulse', 0);
  tl.tween(zeroPulse, 1, { at: voice.on(3, 'zero'), dur: 1.0, ease: ease.linear });

  // L4 — the observations open
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(4, 'not empty'), dur: 0.8, ease: ease.move });
  const lift1 = tl.channel('lift1', 0);
  const lift3 = tl.channel('lift3', 0);
  const lift5 = tl.channel('lift5', 0);
  tl.tween(lift1, 1, { at: voice.on(4, 'terminal') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lift1, 0, { at: voice.on(4, 'search') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(lift3, 1, { at: voice.on(4, 'search') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lift3, 0, { at: voice.on(4, 'tool') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(lift5, 1, { at: voice.on(4, 'tool') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lift5, 0, { at: voice.on(4, 'each one') - 0.1, dur: 0.5, ease: ease.move });
  const info = tl.channel('info', 0);
  tl.tween(info, 1, { at: voice.on(4, 'real information'), dur: 1.6, ease: ease.linear });
  const infoLabel = vis(tl, 'infoLabel', voice.on(4, 'real information'), voice.at(5) + 0.2, 0.5, 0.5);

  // L5 — same rollout, a second lesson, relight card by card
  const brace5 = vis(tl, 'brace5', voice.on(5, 'same rollout'), voice.end(5) + 0.15, 0.8, 0.5);
  const rollLabel = vis(tl, 'rollLabel', voice.on(5, 'same rollout'), voice.end(5) + 0.15, 0.5, 0.5);
  const passLabel = vis(tl, 'passLabel', voice.on(5, 'forward pass'), voice.end(5) + 0.15, 0.5, 0.5);
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(5, 'draws'), dur: 1.7, ease: ease.linear });
  const relight = tl.channel('relight', 0);
  tl.tween(relight, 1, { at: voice.on(5, 'relight'), dur: 1.9, ease: ease.linear });

  // L6 — a glow of its own; it predicts its own tokens; no reward
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(6, 'glow'), dur: 1.0, ease: ease.linear });
  const lift6 = tl.channel('lift6', 0);
  tl.tween(lift6, 1, { at: voice.on(6, 'predicts') - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(lift6, 0, { at: voice.end(6) + 0.1, dur: 0.6, ease: ease.move });
  const typed = tl.channel('typed', 0);
  tl.tween(typed, 4, { at: voice.on(6, 'predicts'), dur: 1.6, ease: ease.linear });
  const predLabel = vis(tl, 'predLabel', voice.on(6, 'predicts'), voice.end(6) + 0.1, 0.5, 0.5);
  const noReward = vis(tl, 'noReward', voice.on(6, 'no reward'), voice.end(6) + 0.1, 0.5, 0.5);

  // L7 — the signal curve
  const axis = tl.channel('axis', 0);
  tl.tween(axis, 1, { at: voice.on(7, 'signal'), dur: 1.0, ease: ease.draw });
  const curveLabel = vis(tl, 'curveLabel', voice.on(7, 'signal'), voice.on(8, 'constant'), 0.5, 0.5);
  const spike = tl.channel('spike', 0);
  tl.tween(spike, 1, { at: voice.on(7, 'lonely'), dur: 0.8, ease: ease.pop });
  const bumps = tl.channel('bumps', 0);
  tl.tween(bumps, 1, { at: voice.on(7, 'steady'), dur: 1.6, ease: ease.linear });

  // L8 — nearly free: the bumps flatten into one constant weight; the reward spreads to the actions
  const free = vis(tl, 'free', voice.on(8, 'nearly'), voice.end(8) + 0.2, 0.5, 0.5);
  const flat = tl.channel('flat', 0);
  tl.tween(flat, 1, { at: voice.on(8, 'constant'), dur: 1.0, ease: ease.move });
  const flatLabel = vis(tl, 'flatLabel', voice.on(8, 'constant'), voice.end(8) + 0.2, 0.5, 0.5);
  const share = tl.channel('share', 0);
  tl.tween(share, 1, { at: voice.on(8, 'share'), dur: 0.9, ease: ease.move });

  // L9 — one combined loss; two streams pour into it
  const drain = tl.channel('drain', 0);
  tl.tween(drain, 1, { at: voice.at(9), dur: 0.7, ease: ease.move });
  const meter = vis(tl, 'meter', voice.at(9) + 0.1, undefined, 0.6);
  const goldS = tl.channel('goldS', 0);
  tl.tween(goldS, 1, { at: voice.on(9, 'keep'), dur: 1.4, ease: ease.linear });
  const tealS = tl.channel('tealS', 0);
  tl.tween(tealS, 1, { at: voice.on(9, 'get their'), dur: 1.4, ease: ease.linear });
  const rlLabel = vis(tl, 'rlLabel', voice.on(9, 'keep'), voice.at(10) + 0.2, 0.5, 0.5);
  const supLabel = vis(tl, 'supLabel', voice.on(9, 'get their'), voice.at(10) + 0.2, 0.5, 0.5);

  // L10 — before and after
  const before = tl.channel('before', 0);
  tl.tween(before, 1, { at: voice.on(10, 'one reward') - 0.1, dur: 0.8, ease: ease.move });
  const pulse10 = tl.channel('pulse10', 0);
  tl.tween(pulse10, 1, { at: voice.on(10, 'pulse'), dur: 1.3, ease: ease.linear });
  const beforeLabel = vis(tl, 'beforeLabel', voice.on(10, 'one reward'), voice.on(10, 'dense') + 0.1, 0.5, 0.5);
  const wipe = tl.channel('wipe', 0);
  tl.tween(wipe, 1, { at: voice.on(10, 'dense'), dur: 1.8, ease: ease.linear });
  const nowLabel = vis(tl, 'nowLabel', voice.on(10, 'dense') + 0.6, undefined, 0.6);

  return {
    tl,
    ch: {
      life, agent, track, count, final, nameA, nameO, example, brace1, oneMove, tight, coin, coinLabel, flip, dim,
      rewardTag, pulse, copy, zeros, strip, sameLabel, obsLabel, ask, askLabel, level, zeroPulse, open, lift1, lift3,
      lift5, info, infoLabel, brace5, rollLabel, passLabel, scan, relight, glow, lift6, typed, predLabel, noReward, axis,
      curveLabel, spike, bumps, free, flat, flatLabel, share, drain, meter, goldS, tealS, rlLabel, supLabel, before,
      pulse10, beforeLabel, wipe, nowLabel,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** A command glyph for an action card: a chevron and an underscore. */
function CmdGlyph({ x, y, s, light }: { x: number; y: number; s: number; light: number }) {
  const c = light > 0.5 ? '#3a2800' : '#b08f45';
  return (
    <g opacity={0.85}>
      <path d={`M${x - s * 0.55} ${y - s * 0.45} L${x - s * 0.05} ${y} L${x - s * 0.55} ${y + s * 0.45}`} fill="none" stroke={c} strokeWidth={s * 0.18} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${x + 0.05 * s} ${y + s * 0.45} H${x + s * 0.6}`} stroke={c} strokeWidth={s * 0.18} strokeLinecap="round" />
    </g>
  );
}

/** One plateau of the signal strip: a gaussian when p = 2, a flat-topped block as p grows. */
const shape = (dx: number, sig: number, p: number) => Math.exp(-Math.pow(Math.abs(dx) / sig, p));

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]) as number;
  const t = v.life;

  // --- card light levels -----------------------------------------------------------------------------------------
  const copyLand = (j: number) => clamp01((v.copy * (5 + 1.2) - j) / 1.0 - 0.6) * 2.5; // after its flight
  const lightOf = (i: number) => {
    let L = lerp(1, 0.22, v.dim);
    const a = AMBERS.indexOf(i);
    if (a >= 0) L += 0.5 * clamp01(copyLand(a)) * v.dim;
    else L += (0.3 * v.open + 0.35 * clamp01(v.info * 2) - 0.08 * clamp01(v.zeroPulse * 2) * (1 - v.open)) * v.dim;
    L = lerp(L, 1, stag(v.relight, i, N, 1.5));
    L = lerp(L, i === 8 ? 1 : 0.16, v.before);
    const wx = lerp(-60, 1260, v.wipe);
    L = lerp(L, 1, clamp01((wx - (cxHome(i) - 60)) / 120));
    return clamp01(L);
  };
  const wipeAt = (i: number) => clamp01((lerp(-60, 1260, v.wipe) - (cxHome(i) - 60)) / 120);

  const lay = layout(v.count, v.tight);
  const shown = Math.ceil(v.count - 0.001);
  const lifts: Record<number, number> = { 1: Math.max(v.lift1, v.lift6), 3: v.lift3, 5: v.lift5 };

  // --- the tape ---------------------------------------------------------------------------------------------------
  const cards: ReactElement[] = [];
  const lifted: ReactElement[] = [];
  const nCards = Math.max(shown, v.final > 0 ? 9 : 0);
  for (let i = 0; i < nCards; i++) {
    const isFinal = i === 8 && v.final > 0 && v.count <= 8.01;
    const appear = isFinal ? v.final : clamp01(v.count - i);
    if (appear <= 0.01) continue;
    const kind = i % 2 === 0 ? 'A' : 'O';
    const w = i < 9 && v.count <= 9 ? CW : lay.w;
    const x = (i < 9 && v.count <= 9 ? lay.x(i) : lay.x(i)) + (1 - appear) * 40;
    const bob = 1.6 * Math.sin(t * 1.1 + i * 0.8);
    const y = CY + bob;
    const L = i < 9 ? lightOf(i) : 1;
    const lift = i < 9 && v.count <= 9 ? lifts[i] ?? 0 : 0;
    const el =
      kind === 'A' ? (
        <g key={i}>
          <ActionCard uid={UID} x={x} y={y} w={w} h={CH} lines={isFinal ? ['final', 'answer'] : []} light={L} opacity={appear} />
          {!isFinal && w > 60 && appear > 0.3 && <CmdGlyph x={x + w / 2} y={y + CH / 2 + 4} s={30} light={L} />}
        </g>
      ) : (
        <ObsCard key={i} uid={UID} x={x} y={y} w={w} h={CH} light={L} opacity={appear} seed={i} marks={w > 40 ? 5 : 3} text={lift > 0.02 ? [] : undefined} />
      );
    if (lift > 0.02) {
      const S = 1 + 0.7 * lift;
      const cx = x + w / 2;
      const cy = MIDY - 24 * lift;
      const content = v.lift6 > 0.02 && i === 1 ? null : CONTENT[i];
      const tOp = clamp01((lift - 0.65) / 0.3);
      lifted.push(
        <g key={`lift${i}`} transform={`translate(${cx} ${cy}) scale(${S}) translate(${-cx} ${-MIDY})`}>
          <rect x={x - 6} y={CY - 2} width={w + 12} height={CH + 18} rx={18} fill="#000" opacity={0.35 * lift} />
          <ObsCard uid={UID} x={x} y={CY} w={w} h={CH} light={1} text={[]} />
          {content &&
            content.map((ln, k) => (
              <text key={k} x={x + 10} y={CY + 80 + k * 24} fontSize={15} fontFamily={mono} fontWeight={700} fill={ln.color ?? TEAL_LIT} opacity={tOp}>
                {ln.s}
              </text>
            ))}
          {i === 1 &&
            v.lift6 > 0.02 &&
            TYPED.map((word, k) => {
              const u = clamp01(v.typed - k);
              if (u <= 0) return null;
              const row = k < 2 ? 0 : 1;
              const col = k % 2 === 0 ? 0 : k === 1 ? 20 : 30;
              const wx = x + 10 + col;
              const wy = CY + 84 + row * 44;
              const ww = word.length * 9;
              return (
                <g key={k} opacity={u * tOp}>
                  <text x={wx} y={wy} fontSize={15} fontFamily={mono} fontWeight={700} fill={k < 2 ? (k === 0 ? BAD : BAD) : GOOD}>
                    {word}
                  </text>
                  <rect x={wx} y={wy + 5} width={ww * clamp01(u * 1.5)} height={3} rx={1.5} fill={GLOW} />
                </g>
              );
            })}
        </g>,
      );
      // keep the slot underneath so the tape doesn't look broken
      cards.push(<rect key={`slot${i}`} x={x} y={CY} width={w} height={CH} rx={14} fill="#0e1a1e" opacity={0.6 * lift} />);
    } else cards.push(el);
  }

  // --- the supervised glow on the teal cards ------------------------------------------------------------------------
  const glows = TEALS.map((i, j) => {
    let o = stag(v.glow, j, 4, 1);
    o *= 1 - v.before;
    o = Math.max(o, v.glow > 0 ? wipeAt(i) : 0);
    o *= 1 - 0.6 * (lifts[i] ?? 0);
    const breathe = 0.85 + 0.15 * Math.sin(t * 2 + j);
    return <SupGlow key={i} x={cxHome(i) - CW / 2} y={CY + 1.6 * Math.sin(t * 1.1 + i * 0.8)} w={CW} h={CH} o={o * breathe} r={14} />;
  });

  // --- scan line (L5) -------------------------------------------------------------------------------------------------
  const scanX = lerp(30, 1150, v.scan);
  const scanO = v.scan > 0 && v.scan < 1 ? bump(v.scan) : 0;
  const scanFlash = (i: number) => (v.scan > 0 && v.scan < 1 ? clamp01(1 - Math.abs(scanX - cxHome(i)) / 70) : 0);

  // --- the strip under the tape ---------------------------------------------------------------------------------------
  const H = 90;
  const pts: string[] = [];
  const goldPts: string[] = [];
  const showCurve = v.axis > 0 && v.drain < 1;
  if (showCurve) {
    const p = lerp(2, 10, v.flat);
    const sig = lerp(24, 36, v.flat);
    const tealH = lerp(0.6, 0.42, v.flat) * (1 - v.drain);
    const goldH = (spx: number) => spx * (1 - v.drain);
    const xEnd = lerp(50, 1170, v.axis);
    for (let x = 50; x <= xEnd; x += 4) {
      let g = 0;
      g += v.spike * shape(x - cxHome(8), lerp(18, 36, Math.max(v.flat, v.share)), lerp(2, 10, Math.max(v.flat, v.share))) * lerp(1, 0.75, v.share);
      for (let j = 0; j < 4; j++) g += v.share * shape(x - cxHome(AMBERS[j]), 36, 10) * 0.75;
      let c = 0;
      TEALS.forEach((i, j) => {
        c += stag(v.bumps, j, 4, 1) * shape(x - cxHome(i), sig, p);
      });
      const gy = goldH(g) * H;
      const cyy = c * tealH * H;
      goldPts.push(`${x},${SB - gy}`);
      pts.push(`${x},${SB - gy - cyy}`);
    }
  }
  const area = (arr: string[]) => (arr.length > 1 ? `M50,${SB} L${arr.join(' L')} L${arr[arr.length - 1].split(',')[0]},${SB} Z` : '');

  // --- streams into the meter -----------------------------------------------------------------------------------------
  const streamU = (i: number) => {
    const isA = i % 2 === 0;
    let u = isA ? stag(v.goldS, AMBERS.indexOf(i), 5, 1.5) : stag(v.tealS, TEALS.indexOf(i), 4, 1.5);
    if (i !== 8) u *= 1 - v.before;
    if (v.wipe > 0) u = Math.max(u, wipeAt(i));
    return u;
  };
  const streams = v.meter > 0.01
    ? Array.from({ length: N }, (_, i) => {
        const u = streamU(i);
        if (u <= 0.01) return null;
        const P = streamPts(i);
        const col = i % 2 === 0 ? AMBER_LIT : TEAL_LIT;
        const d = `M${P[0]} ${P[1]} C${P[2]} ${P[3]} ${P[4]} ${P[5]} ${P[6]} ${P[7]}`;
        const dots = [0, 1, 2, 3].map((k) => {
          const tt = ((t * 0.45 + k / 4 + i * 0.07) % 1 + 1) % 1;
          if (tt > u) return null;
          const [px, py] = bez(P, tt);
          return <circle key={k} cx={px} cy={py} r={4.5} fill={i % 2 === 0 ? REWARD : '#c9fff7'} opacity={0.9} />;
        });
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={col} strokeWidth={7} opacity={0.22} pathLength={1} strokeDasharray={`${u} 1`} />
            <path d={d} fill="none" stroke={col} strokeWidth={2.5} opacity={0.9} pathLength={1} strokeDasharray={`${u} 1`} />
            {dots}
          </g>
        );
      })
    : null;
  const goldFill = AMBERS.reduce((a, i) => a + streamU(i), 0) / 5;
  const tealFill = TEALS.reduce((a, i) => a + streamU(i), 0) / 4;

  // --- the coin ----------------------------------------------------------------------------------------------------------
  const f = v.flip;
  const ok = Math.round(f) % 2 === 0;
  const coinSX = f > 0 && f < 4 ? Math.abs(Math.cos(Math.PI * f)) : 1;

  return (
    <g>
      <CastDefs uid={UID} />
      {DUST.map((d, k) => (
        <circle key={k} cx={d.x} cy={(((d.y - t * d.v) % 720) + 720) % 720} r={d.r} fill={SOFT} opacity={0.12} />
      ))}

      {/* the agent at the head of the tape, before the first card, and the long task ahead */}
      {v.track > 0.01 && (
        <line x1={X0} y1={MIDY} x2={lerp(X0, 1120, v.track)} y2={MIDY} stroke={SOFT} strokeWidth={2} strokeDasharray="6 10" opacity={0.35 * (1 - clamp01(v.count - 3))} />
      )}
      {v.agent > 0.01 && (() => {
        const head = v.count < 0.02 ? X0 + 34 : Math.min(lay.x(Math.max(0, shown - 1)) + lay.w + 18, 1200);
        const hx = v.count <= 1 ? lerp(X0 + 34, X0 + CW + 18, clamp01(v.count)) : head;
        return (
          <g opacity={v.agent}>
            <circle cx={hx} cy={MIDY} r={60} fill={`url(#${UID}-g-gold)`} opacity={0.8 + 0.2 * Math.sin(t * 4)} />
            <circle cx={hx} cy={MIDY} r={16} fill={AMBER_LIT} />
            <circle cx={hx - 4} cy={MIDY - 5} r={6} fill={REWARD} opacity={0.7} />
            <Label x={X0} y={MIDY - 58} anchor="start" size={30} color={AMBER_LIT} opacity={clamp01(1 - v.count * 1.5)}>
              an agent
            </Label>
          </g>
        );
      })()}

      {/* scan line */}
      {scanO > 0.01 && (
        <g opacity={scanO}>
          <rect x={scanX - 14} y={CY - 30} width={28} height={CH + 60} fill={`url(#${UID}-g-white)`} />
          <line x1={scanX} y1={CY - 24} x2={scanX} y2={CY + CH + 24} stroke="#ffffff" strokeWidth={3} />
        </g>
      )}

      {glows}
      {cards}
      {/* flashes as the scan passes: gold on actions, cyan on observations */}
      {Array.from({ length: N }, (_, i) => {
        const o = scanFlash(i);
        if (o <= 0.01) return null;
        return <rect key={i} x={cxHome(i) - CW / 2 - 4} y={CY - 4} width={CW + 8} height={CH + 8} rx={16} fill="none" stroke={i % 2 === 0 ? REWARD : GLOW} strokeWidth={4} opacity={o} />;
      })}

      {/* sparks over the opened observations */}
      {v.info > 0 && v.info < 1 &&
        SPARKS.map((sp, k) => {
          const u = clamp01((v.info - sp.d) / 0.5);
          if (u <= 0 || u >= 1) return null;
          return <circle key={k} cx={cxHome(sp.card) + sp.dx * 0.5} cy={CY - 6 - sp.h * u} r={3.5 * (1 - u) + 1} fill={k % 2 ? GLOW : '#ffffff'} opacity={1 - u} />;
        })}

      {/* question tags on the actions */}
      {AMBERS.map((i, j) => {
        const u = stag(v.ask, j, 5, 1.5);
        if (u <= 0.01) return null;
        return (
          <g key={i} opacity={u} transform={`translate(${cxHome(i)} ${CY}) scale(${0.6 + 0.4 * u})`}>
            <circle r={21} fill="#1b1508" stroke={AMBER_LIT} strokeWidth={2.5} />
            <text y={9} textAnchor="middle" fontSize={26} fontWeight={800} fontFamily="inherit" fill={AMBER_LIT}>
              ?
            </text>
          </g>
        );
      })}

      {/* braces over the whole tape */}
      <Brace x0={X0} x1={lerp(X0 + 9 * CW + 80, X0 + 9 * CW, v.tight)} y={CY - 18} depth={14} color={SOFT} opacity={v.brace1} />
      <Brace x0={X0} x1={X0 + 9 * CW + 80} y={CY - 18} depth={14} color={SOFT} opacity={v.brace5} />

      {/* the reward coin */}
      {v.coin > 0.01 && (
        <g opacity={v.coin}>
          <circle cx={COIN.x} cy={COIN.y} r={COIN.r * 2.2} fill={`url(#${UID}-g-reward)`} opacity={0.35 + 0.3 * bump(v.pulse)} />
          <g transform={`translate(${COIN.x} ${COIN.y}) scale(${coinSX * (0.7 + 0.3 * v.coin)} ${0.7 + 0.3 * v.coin}) translate(${-COIN.x} ${-COIN.y})`}>
            <circle cx={COIN.x} cy={COIN.y} r={COIN.r} fill="#2a2512" stroke={REWARD} strokeWidth={3} />
            <Mark x={COIN.x} y={COIN.y} r={COIN.r} ok={ok} opacity={v.flip > 0 ? 1 : 0} />
          </g>
          <Pulse x={COIN.x} y={COIN.y} u={v.pulse} r0={COIN.r} r1={COIN.r + 46} />
          <Label x={COIN.x} y={COIN.y - COIN.r - 18} size={26} color={REWARD} opacity={v.rewardTag}>
            reward
          </Label>
        </g>
      )}
      <Label x={1228} y={392} anchor="end" size={26} color={REWARD} opacity={v.coinLabel}>
        reward: pass or fail
      </Label>

      {/* the score copies fly back to the action cards */}
      {v.copy > 0 && v.copy < 1 &&
        AMBERS.map((i, j) => {
          const u = clamp01((v.copy * 6.2 - j) / 1.6);
          if (u <= 0 || u >= 1) return null;
          const x0 = COIN.x;
          const y0 = COIN.y + COIN.r;
          const x1 = cxHome(i);
          const y1 = SB - 45;
          const cxp = (x0 + x1) / 2;
          const cyp = SB + 10;
          const e = ease.move(u);
          const px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cxp + e * e * x1;
          const py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cyp + e * e * y1;
          return (
            <g key={i}>
              <circle cx={px} cy={py} r={18} fill={`url(#${UID}-g-reward)`} />
              <circle cx={px} cy={py} r={7} fill={REWARD} />
            </g>
          );
        })}

      {/* the strip: equal action bars and observation zeros (L2–L3) */}
      {v.strip > 0.01 && (
        <g opacity={v.strip}>
          <line x1={X0} y1={SB} x2={X0 + 9 * CW + 80} y2={SB} stroke={DIM} strokeWidth={2} />
          {AMBERS.map((i, j) => {
            const h = 80 * clamp01(copyLand(j));
            if (h <= 0.5) return null;
            return (
              <g key={i}>
                <rect x={cxHome(i) - 24} y={SB - h} width={48} height={h} rx={5} fill={AMBER_LIT} />
                <rect x={cxHome(i) - 24} y={SB - h} width={48} height={Math.min(h, 10)} rx={5} fill={REWARD} opacity={0.6} />
              </g>
            );
          })}
          {v.level > 0.01 && (
            <line x1={X0} y1={SB - 80} x2={lerp(X0, X0 + 9 * CW + 80, v.level)} y2={SB - 80} stroke={REWARD} strokeWidth={2} strokeDasharray="8 8" opacity={0.85} />
          )}
        </g>
      )}
      {TEALS.map((i) => (
        <Label key={i} x={cxHome(i)} y={SB - 8} size={34} color={TEAL_LIT} weight={800} opacity={v.zeros}>
          <tspan fontSize={34 * (1 + 0.25 * bump(v.zeroPulse))}>0</tspan>
        </Label>
      ))}
      <Label x={X0} y={386} anchor="start" size={26} color={AMBER_LIT} opacity={v.sameLabel}>
        same score on every action
      </Label>
      <Label x={1228} y={386} anchor="end" size={26} color={TEAL_LIT} opacity={v.obsLabel}>
        observations: 0
      </Label>

      {/* the signal curve (L7–L8) */}
      {showCurve && (
        <g>
          <line x1={X0} y1={SB} x2={lerp(X0, 1170, v.axis)} y2={SB} stroke={DIM} strokeWidth={2} />
          <path d={area(goldPts)} fill={AMBER_LIT} opacity={0.8} />
          {/* the cyan bumps sit on top of the gold */}
          <path
            d={pts.length > 1 ? `M${goldPts.join(' L')} L${[...pts].reverse().join(' L')} Z` : ''}
            fill={GLOW}
            opacity={0.7}
          />
          <polyline points={pts.join(' ')} fill="none" stroke="#f4f7fb" strokeWidth={3} />
        </g>
      )}
      <Label x={X0} y={384} anchor="start" size={26} color={INK} opacity={v.curveLabel}>
        what the world told the model
      </Label>
      <Label x={X0} y={414} anchor="start" size={22} color={DIM} weight={500} italic opacity={v.curveLabel}>
        sketch, not measured
      </Label>
      <Label x={X0} y={386} anchor="start" size={26} color={INK} opacity={v.flatLabel}>
        supervised = RL with a flat, positive weight
      </Label>

      {/* L4–L6 labels */}
      <Label x={640} y={104} size={30} color={GLOW} opacity={v.infoLabel}>
        real information
      </Label>
      <Label x={X0} y={424} anchor="start" size={28} color={GLOW} opacity={v.predLabel}>
        learns to predict its own words
      </Label>
      {v.noReward > 0.01 && (
        <g opacity={v.noReward}>
          <circle cx={X0 + 22} cy={466} r={20} fill="#2a2512" stroke={REWARD} strokeWidth={2.5} />
          <line x1={X0 + 4} y1={484} x2={X0 + 40} y2={448} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
          <Label x={X0 + 58} y={476} anchor="start" size={28} color={INK}>
            no reward needed
          </Label>
        </g>
      )}

      {/* lifted observation cards ride above everything */}
      {lifted}

      {/* the meter and its streams (L9–L10) */}
      {streams}
      <LossMeter uid={UID} x={MET.x} y={MET.y} r={MET.r} gold={goldFill} teal={tealFill} opacity={v.meter} spin={t * 40} labelSize={24} />
      <Label x={MET.x - 12} y={MET.y + MET.r + 44} anchor="end" size={28} color={AMBER_LIT} opacity={v.rlLabel}>
        RL on actions +
      </Label>
      <Label x={MET.x + 2} y={MET.y + MET.r + 44} anchor="start" size={28} color={TEAL_LIT} opacity={v.supLabel}>
        prediction on observations
      </Label>
      {v.pulse10 > 0 && <Pulse x={cxHome(8)} y={MIDY} u={v.pulse10} r0={30} r1={140} />}

      {/* top labels */}
      <Label x={1228} y={70} anchor="end" size={22} color={DIM} weight={500} opacity={v.example}>
        a made-up example run
      </Label>
      <Label x={cxHome(0)} y={134} size={26} color={AMBER_LIT} opacity={v.nameA}>
        call a tool
      </Label>
      <Label x={cxHome(1) + 30} y={134} anchor="start" size={26} color={TEAL_LIT} opacity={v.nameO}>
        what comes back
      </Label>
      <Label x={lerp(640, 545, v.tight)} y={108} size={32} color={INK} opacity={v.oneMove}>
        one move
      </Label>
      <Label x={640} y={108} size={30} color={AMBER_LIT} opacity={v.askLabel}>
        which choice helped?
      </Label>
      <Label x={640} y={108} size={28} color={INK} opacity={v.rollLabel}>
        rollout = the whole tape, one run
      </Label>
      <Label x={640} y={404} size={28} color={SOFT} opacity={v.passLabel}>
        same forward pass, no extra rollouts
      </Label>
      <Label x={640} y={108} size={34} color={GOOD} opacity={v.free}>
        nearly free
      </Label>
      <Label x={640} y={108} size={32} color={REWARD} opacity={v.beforeLabel}>
        before: one pulse at the end
      </Label>
      <Label x={640} y={108} size={34} color={INK} opacity={v.nowLabel}>
        now: every step teaches
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
