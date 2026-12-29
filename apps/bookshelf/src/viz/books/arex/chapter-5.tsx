// The Answer Audits Itself, chapter 5: one teacher run, a strip of cards, is filtered, rewarded as a whole, then
// marked at its turning points, weighed fairly against a longer run, and finally bent into the recursive loop.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER, Card, CardDefs, Cross, DIM, Flag, GOLD, GREEN_HI, INK, ROSE, T, Tick, Glow, clamp, lerp, smooth,
} from './cast';
import type { Tint } from './cast';

const voice = voiceTrack(recording);
const ID = 'arex-5';

// ───────────── the made-up teacher run ─────────────
type Kind = 'act' | 'call' | 'page' | 'think' | 'answer';
const RUN: Kind[] = ['act', 'call', 'page', 'think', 'call', 'page', 'think', 'act', 'call', 'page', 'page', 'think', 'call', 'page', 'think', 'act', 'call', 'page', 'think', 'answer'];
const N = RUN.length;
const X0 = 80, P = 52, CW = 44, CH = 118, Y = 196;
const cardX = (i: number) => X0 + i * P;
const KEY = [9, 12, 15]; // turning points: found evidence, dropped a wrong path, updated the context
const KEY_NAMES = ['found evidence', 'dropped a wrong path', 'updated the context'];
const FLAWS = [
  { i: 8, name: 'bad tool call', up: true },
  { i: 10, name: 'page ignored', up: false },
  { i: 14, name: 'claim without support', up: true },
  { i: 19, name: 'answer not backed by pages', up: false },
];
const Y2 = 412, CH2 = 88; // the lower strip
const RING = { x: 450, y: 316, r: 190 };
const STOPS = [
  { i: 0, name: 'a candidate' },
  { i: 4, name: 'evidence' },
  { i: 8, name: 'audit' },
  { i: 12, name: 'state' },
  { i: 16, name: 'turning points' },
];

function Glyph({ k, x, y, w, h, o = 1 }: { k: Kind; x: number; y: number; w: number; h: number; o?: number }) {
  if (o < 0.02) return null;
  const cx = x + w / 2, cy = y + h / 2;
  const s = Math.min(w, h) / 44;
  let d: ReactNode = null;
  if (k === 'act') d = <path d={`M${cx - 7 * s},${cy - 9 * s} L${cx + 9 * s},${cy} L${cx - 7 * s},${cy + 9 * s} Z`} fill="#dbe4ee" />;
  if (k === 'call') d = (<g fill="none" stroke="#fbbf24" strokeWidth={2.6 * s}><circle cx={cx - 2 * s} cy={cy - 2 * s} r={7 * s} /><line x1={cx + 3 * s} y1={cy + 3 * s} x2={cx + 9 * s} y2={cy + 9 * s} strokeLinecap="round" /></g>);
  if (k === 'page') d = (<g><rect x={cx - 9 * s} y={cy - 12 * s} width={18 * s} height={24 * s} rx={2.5 * s} fill="#e2e8f0" />{[0, 1, 2].map((r) => <rect key={r} x={cx - 6 * s} y={cy - 7 * s + r * 6 * s} width={12 * s} height={2 * s} fill="#3b4652" />)}</g>);
  if (k === 'think') d = (<g fill="#c4b5fd">{[-7, 0, 7].map((dx) => <circle key={dx} cx={cx + dx * s} cy={cy} r={2.8 * s} />)}</g>);
  if (k === 'answer') d = <Tick x={cx} y={cy} s={0.75 * s} color="#d9f7d9" w={3.5 * s} />;
  return <g opacity={o}>{d}</g>;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 340, k: 1 }, cameraInterp);
  const turn = tl.channel('turn', 0);
  const draw = tl.channel('draw', 0);
  const header = tl.channel('header', 0);
  const kinds = tl.channel('kinds', 0);
  const flaws = tl.channel('flaws', 0);
  const reject = tl.channel('reject', 0);
  const clean = tl.channel('clean', 0);
  const green = tl.channel('green', 0);
  const check = tl.channel('check', 0);
  const flat = tl.channel('flat', 0);
  const sweep = tl.channel('sweep', 0);
  const qs = tl.channel('qs', 0);
  const gold = tl.channel('gold', 0);
  const replay = tl.channel('replay', 0);
  const kb = tl.channel('kb', 0);
  const success = tl.channel('success', 0);
  const failed = tl.channel('failed', 0);
  const bonus = tl.channel('bonus', 0);
  const ceiling = tl.channel('ceiling', 0);
  const runs = tl.channel('runs', 0);
  const avg1 = tl.channel('avg1', 0);
  const avg2 = tl.channel('avg2', 0);
  const tokens = tl.channel('tokens', 0);
  const back = tl.channel('back', 0);
  const known = tl.channel('known', 0);
  const future = tl.channel('future', 0);
  const open = tl.channel('open', 0);
  const ring = tl.channel('ring', 0);
  const stops = tl.channel('stops', 0);
  const centre = tl.channel('centre', 0);
  const models = tl.channel('models', 0);

  tl.tween(turn, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 340, k: 1.025 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the teacher's run draws itself; its kinds are named
  tl.tween(draw, 1, { at: 0, dur: voice.on(0, 'structured') + 0.2, ease: ease.linear });
  tl.tween(header, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  const kindAt = [voice.on(0, 'actions'), voice.on(0, 'tool'), voice.on(0, 'observations'), voice.on(0, 'analysis'), voice.on(0, 'structured')];
  kindAt.forEach((at, k) => tl.tween(kinds, k + 1, { at: at - 0.08, dur: 0.4, ease: ease.enter }));

  // 1 — flaws found; the flawed run is thrown out, a clean one replaces it
  tl.tween(kinds, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  const flawAt = [voice.on(1, 'invalid'), voice.on(1, 'ignored'), voice.on(1, 'unsupported'), voice.on(1, 'answers')];
  flawAt.forEach((at, k) => tl.tween(flaws, k + 1, { at: at - 0.05, dur: 0.45, ease: ease.pop }));
  tl.tween(reject, 1, { at: voice.on(1, 'reconstruct'), dur: 1.1, ease: ease.move });
  tl.tween(clean, 1, { at: voice.after(1, 'reconstruct') + 0.1, dur: 0.9, ease: ease.move });

  // 2 — one outcome reward for the whole run
  tl.tween(green, 1, { at: voice.on(2, 'final') - 0.05, dur: 1.2, ease: ease.linear });
  tl.tween(check, 1, { at: voice.on(2, 'reward') - 0.05, dur: 0.6, ease: ease.pop });

  // 3 — a flat signal: same credit everywhere; which turn mattered?
  tl.tween(flat, 1, { at: voice.on(3, 'flat') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(3, 'which') - 0.05, dur: 2.6, ease: ease.linear });
  tl.tween(qs, 1, { at: voice.on(3, 'decisive') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(qs, 3, { at: voice.on(3, 'corrected') - 0.05, dur: 0.8, ease: ease.linear });

  // 4 — mark a few turning points; replay them in mid-training
  tl.tween(flat, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(check, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(gold, 1, { at: voice.on(4, 'marks') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(replay, 1, { at: voice.on(4, 'replays') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(kb, 1, { at: voice.on(4, 'mid') - 0.05, dur: 0.9, ease: ease.move });

  // 5 — successful runs give marked steps a capped bonus
  tl.tween(replay, 0, { at: voice.on(5, 'successful') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(kb, 0, { at: voice.on(5, 'successful') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(success, 1, { at: voice.on(5, 'successful') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(failed, 1, { at: voice.on(5, 'trajectories') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(bonus, 1, { at: voice.on(5, 'marked') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(ceiling, 1, { at: voice.on(5, 'bounded') - 0.1, dur: 0.6, ease: ease.draw });

  // 6 — average over steps, then over runs: a long run does not win by length
  tl.tween(runs, 1, { at: voice.at(6) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(avg1, 1, { at: voice.on(6, 'Averaging') + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(avg2, 1, { at: voice.on(6, 'then') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(tokens, 1, { at: voice.on(6, 'longer') - 0.05, dur: 1.0, ease: ease.move });

  // 7 — labels need a known right answer; the general way is future work
  tl.tween(back, 1, { at: voice.at(7) - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(known, 1, { at: voice.on(7, 'labelled') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(future, 1, { at: voice.on(7, 'next') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(open, 1, { at: voice.on(7, 'general') - 0.05, dur: 1.0, ease: ease.move });

  // 8 — the strip bends into the loop
  tl.tween(ring, 1, { at: voice.at(8) - 0.3, dur: 1.6, ease: ease.move });
  const stopAt = [voice.on(8, 'candidate'), voice.on(8, 'gather'), voice.on(8, 'audit'), voice.on(8, 'preserve'), voice.on(8, 'reward')];
  stopAt.forEach((at, k) => tl.tween(stops, k + 1, { at: at - 0.1, dur: 0.5, ease: ease.enter }));
  tl.tween(centre, 1, { at: voice.on(8, 'recursive') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(models, 1, { at: voice.on(8, 'That') - 0.05, dur: 0.8, ease: ease.enter });
  return { tl, cam, turn, draw, header, kinds, flaws, reject, clean, green, check, flat, sweep, qs, gold, replay, kb, success, failed, bonus, ceiling, runs, avg1, avg2, tokens, back, known, future, open, ring, stops, centre, models };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <V,>(c: ChannelRef<V>) => s.get(c);
  const turn = g(scene.turn);
  const draw = g(scene.draw);
  const reject = smooth(g(scene.reject));
  const clean = smooth(g(scene.clean));
  const greenU = g(scene.green);
  const gold = g(scene.gold);
  const runs = smooth(g(scene.runs));
  const back = smooth(g(scene.back));
  const ring = smooth(g(scene.ring));
  const avg1 = smooth(g(scene.avg1)), avg2 = smooth(g(scene.avg2));
  const sixMode = runs * (1 - back); // line 6: the two runs
  const flawsU = g(scene.flaws);

  // ── the main strip (the clean run after line 1; the flawed one before)
  const strip = (flawed: boolean): ReactNode[] => {
    const out: ReactNode[] = [];
    for (let i = 0; i < N; i++) {
      const k = RUN[i];
      let x = cardX(i), y = Y, w = CW, h = CH, rot = 0;
      let o = 1;
      let tint: Tint = k === 'answer' ? 'green' : 'slate';
      let glyphO = 1;
      if (flawed) {
        const appear = clamp(draw * (N + 1) - i);
        if (appear <= 0) continue;
        y -= (1 - smooth(appear)) * 40;
        o = smooth(appear);
        const fl = FLAWS.findIndex((f) => f.i === i);
        if (fl >= 0 && flawsU > fl) tint = 'rose';
        if (reject > 0) { y += reject * 260; rot = reject * (i % 2 ? 10 : -8); o *= 1 - reject; }
        if (o < 0.01) continue;
      } else {
        if (clean <= 0) continue;
        x += (1 - clean) * 900;
        o = clamp(clean * 2);
        // line 2: one even green
        const gU = clamp(greenU * (N + 3) - i);
        if (gU > 0.5) tint = 'green';
        if (KEY.includes(i) && gold > 0 && ring < 0.5) tint = gold > 0.5 ? 'gold' : tint;
        // line 6: becomes the long run (18 cards), then collapses into its average
        if (sixMode > 0) {
          if (i >= 18) o *= 1 - sixMode;
          if (sixMode > 0.5 && i < 18) tint = 'slate';
          const tx = lerp(x, 80 + i * 4, avg1), ty = lerp(y, 248, avg1);
          x = lerp(x, tx, sixMode); y = lerp(y, ty, sixMode);
          w = lerp(w, lerp(CW, 28, avg1), sixMode); h = lerp(h, lerp(CH, 0, avg1), sixMode);
          glyphO = 1 - avg1;
          o *= 1 - clamp(avg1 * 1.4) * sixMode;
        }
        // line 8: the strip bends into a ring
        if (ring > 0) {
          const a = -Math.PI / 2 + (i / N) * Math.PI * 2 + turn * 0.9 * ring;
          const rx = RING.x + Math.cos(a) * RING.r - 20, ry = RING.y + Math.sin(a) * RING.r - 30;
          x = lerp(x, rx, ring); y = lerp(y, ry, ring);
          w = lerp(w, 40, ring); h = lerp(h, 60, ring);
          rot = ((a * 180) / Math.PI + 90) * ring;
        }
        if (o < 0.01) continue;
      }
      const stopIdx = STOPS.findIndex((q) => q.i === i);
      const lit = ring > 0.5 && stopIdx >= 0 ? clamp(g(scene.stops) - stopIdx) : 0;
      const tr = rot ? `rotate(${rot} ${x + w / 2} ${y + h / 2})` : undefined;
      out.push(
        <g key={`${flawed ? 'f' : 'c'}${i}`} transform={tr}>
          {lit > 0.01 && <Glow x={x + w / 2} y={y + h / 2} r={56} color={GOLD} o={lit} />}
          <Card id={ID} x={x} y={y} w={w} h={h} r={8} tint={lit > 0.5 ? 'gold' : tint} o={o}>
            <Glyph k={k} x={x} y={y} w={w} h={h} o={glyphO} />
          </Card>
        </g>,
      );
    }
    return out;
  };

  // the spotlight sweeping the strip (line 3)
  const sweep = g(scene.sweep);
  const sweepX = cardX(Math.min(N - 1, Math.floor(sweep * N))) + CW / 2;
  const flat = g(scene.flat);
  const qs = g(scene.qs);
  const bonus = g(scene.bonus), ceiling = g(scene.ceiling);
  const success = g(scene.success), failedU = smooth(g(scene.failed));
  const CEIL_Y = Y - 64;

  // the lower strip: the failed run (line 5) becomes the short run (line 6)
  const lower: ReactNode[] = [];
  if (failedU > 0.01) {
    const n = 12;
    for (let j = 0; j < n; j++) {
      let x = X0 + j * P + (1 - failedU) * 900, y = Y2, w = CW, h = CH2;
      let o = clamp(failedU * 2) * (1 - back);
      if (sixMode > 0) {
        if (j >= 6) o *= 1 - sixMode;
        const tx = lerp(x, 80 + j * 4, avg1), ty = lerp(y, 448, avg1);
        x = lerp(x, tx, sixMode); y = lerp(y, ty, sixMode);
        w = lerp(w, lerp(CW, 28, avg1), sixMode); h = lerp(h, lerp(CH2, 0, avg1), sixMode);
        o *= 1 - clamp(avg1 * 1.4) * sixMode;
      }
      if (o < 0.01) continue;
      lower.push(
        <Card key={`l${j}`} id={ID} x={x} y={y} w={w} h={h} r={8} tint={sixMode > 0.5 ? 'slate' : 'rose'} o={o}>
          <Glyph k={RUN[j]} x={x} y={y} w={w} h={h} o={1 - avg1} />
        </Card>,
      );
    }
  }

  // run weights after step averaging (line 6)
  const BAR_W = 300;
  const barTop = { y: 236 }, barBot = { y: 436 };
  const tokens = smooth(g(scene.tokens));

  return (
    <Camera {...g(scene.cam)}>
      <CardDefs id={ID} />
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />

      {/* the ribbon band under the strip */}
      {ring < 0.99 && (
        <rect x={X0 - 14} y={Y - 14} width={(N * P + 24) * clamp(draw * 1.2)} height={CH + 28} rx={14} fill="#121a22" stroke="#2c3a48" strokeWidth={1.5}
          opacity={(1 - ring) * (1 - sixMode)} />
      )}
      {ring > 0.01 && <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="#121a22" strokeWidth={84} opacity={ring} />}

      {/* the flat credit and the sweep (line 3) */}
      {flat > 0.01 && (
        <g opacity={flat}>
          {RUN.map((_, i) => <rect key={i} x={cardX(i) + 8} y={Y - 34} width={CW - 16} height={18} rx={4} fill={GREEN_HI} opacity={0.75} />)}
          <T x={X0} y={Y - 52} size={28} color={INK}>same credit for every step</T>
        </g>
      )}
      {sweep > 0.01 && sweep < 0.999 && (
        <g>
          <path d={`M${sweepX - 40},${Y - 70} L${sweepX + 40},${Y - 70} L${sweepX + 34},${Y + CH + 20} L${sweepX - 34},${Y + CH + 20} Z`} fill="#ffffff" opacity={0.08} />
          <rect x={sweepX - CW / 2 - 4} y={Y - 4} width={CW + 8} height={CH + 8} rx={10} fill="none" stroke={INK} strokeWidth={2} opacity={0.6} />
        </g>
      )}

      {strip(true)}
      {strip(false)}
      {lower}

      {/* line 0: names of the kinds */}
      <T x={X0} y={96} size={30} color={INK} o={g(scene.header) * (1 - clamp(flawsU))}>teacher = a strong model's run</T>
      <T x={X0 + N * P - 8} y={64} size={22} color={DIM} weight={500} anchor="end" o={g(scene.header) * (1 - ring) * (1 - sixMode) * (1 - g(scene.known))}>made-up example run</T>
      {[
        { i: 7, name: 'action', up: true },
        { i: 4, name: 'tool call', up: false },
        { i: 13, name: 'observation', up: true },
        { i: 11, name: 'analysis', up: false },
        { i: 19, name: 'structured answer', up: true },
      ].map((it, k) => {
        const u = clamp(g(scene.kinds) - [7, 4, 13, 11, 19].indexOf(it.i));
        if (u < 0.01) return null;
        const cx = cardX(it.i) + CW / 2;
        return (
          <g key={k} opacity={u}>
            <line x1={cx} y1={it.up ? Y - 20 : Y + CH + 18} x2={cx} y2={it.up ? Y - 34 : Y + CH + 32} stroke={INK} strokeWidth={1.5} opacity={0.6} />
            <T x={Math.min(cx, 1200 - it.name.length * 7)} y={it.up ? Y - 44 : Y + CH + 60} size={26} anchor="middle" color={INK}>{it.name}</T>
          </g>
        );
      })}

      {/* line 1: the flaws */}
      {FLAWS.map((f, k) => {
        const u = clamp(flawsU - k) * (1 - reject);
        if (u < 0.01) return null;
        const cx = cardX(f.i) + CW / 2;
        return (
          <g key={k} opacity={u}>
            <Flag x={cx - 2} y={Y - 2 + (1 - u) * -20} color={ROSE} s={1.1} />
            <T x={Math.min(Math.max(cx, 150), 1060)} y={f.up ? Y - 60 : Y + CH + 46} size={26} anchor="middle" color={ROSE}>{f.name}</T>
          </g>
        );
      })}

      {/* line 2: one reward */}
      {g(scene.check) > 0.01 && (
        <g>
          <Glow x={1170} y={Y + CH / 2} r={70} color={GREEN_HI} o={g(scene.check) * (1 - gold)} />
          <Tick x={1166} y={Y + CH / 2} s={2.2 * g(scene.check)} color={GREEN_HI} w={9} o={clamp(g(scene.check) * 2)} />
          <T x={1180} y={Y + CH + 52} size={28} anchor="end" color={GREEN_HI} o={clamp(g(scene.check) * 2)}>one reward for the whole run</T>
        </g>
      )}

      {/* line 3: which step mattered? */}
      {KEY.map((i, k) => {
        const u = clamp(qs - k) * (1 - clamp(gold * 2));
        if (u < 0.01) return null;
        return <T key={k} x={cardX(i) + CW / 2} y={Y + CH / 2 + 16} size={52} anchor="middle" weight={800} color={AMBER} o={u}>?</T>;
      })}
      <T x={X0 + N * P - 8} y={Y - 52} size={28} anchor="end" color={AMBER} o={clamp(qs) * (1 - clamp(gold * 2))}>which step mattered?</T>

      {/* line 4: gold flags and their names */}
      {KEY.map((i, k) => {
        const u = clamp(gold * 3 - k * 0.6) * (1 - sixMode) * (1 - ring);
        const nameO = (1 - runs) * (1 - clamp(bonus * 4));
        if (u < 0.01) return null;
        const cx = cardX(i) + CW / 2;
        return (
          <g key={k} opacity={clamp(u * 2)}>
            <Flag x={cx - 2} y={Y - 2 + (1 - smooth(u)) * -30} color={GOLD} s={1.2} />
            <T x={cx + [-40, 0, 40][k]} y={Y - 70 - (k % 2) * 34} size={24} anchor="middle" color={GOLD} o={nameO}>{KEY_NAMES[k]}</T>
          </g>
        );
      })}
      {g(scene.replay) > 0.01 && (() => {
        const u = smooth(g(scene.replay));
        return (
          <g opacity={clamp(g(scene.replay) * 2)}>
            {KEY.map((i, k) => {
              const x = lerp(cardX(i), X0 + k * 60, u), y = lerp(Y, Y2, u);
              return <Card key={k} id={ID} x={x} y={y} w={CW} h={lerp(CH, CH2, u)} r={8} tint="gold"><Glyph k={RUN[i]} x={x} y={y} w={CW} h={lerp(CH, CH2, u)} /></Card>;
            })}
            <T x={X0 + 200} y={Y2 + 38} size={26} color={GOLD} o={u}>replayed in mid-training</T>
            <T x={X0 + 200} y={Y2 + 70} size={22} color={DIM} weight={500} o={u}>mid-training = extra training first</T>
          </g>
        );
      })()}
      {g(scene.kb) > 0.01 && (() => {
        const u = smooth(g(scene.kb));
        const bx = 720, sc = 4.6;
        return (
          <g opacity={clamp(g(scene.kb) * 2)}>
            <T x={bx} y={Y2 - 10} size={22} color={DIM} weight={500}>BrowseComp accuracy</T>
            <rect x={bx} y={Y2 + 4} width={82.5 * sc * u} height={36} rx={8} fill={GOLD} />
            <T x={bx + 12} y={Y2 + 30} size={22} color="#1a1405">key steps</T>
            <T x={bx + 82.5 * sc + 12} y={Y2 + 32} size={28} weight={800} color={GOLD}>82.5</T>
            <rect x={bx} y={Y2 + 52} width={74.1 * sc * u} height={36} rx={8} fill="#56626f" />
            <T x={bx + 12} y={Y2 + 78} size={22} color={INK}>random steps</T>
            <T x={bx + 74.1 * sc + 12} y={Y2 + 80} size={28} weight={800} color={INK}>74.1</T>
          </g>
        );
      })()}

      {/* line 5: success, a capped bonus, and a failed run with none */}
      {success > 0.01 && (
        <T x={X0} y={Y + CH + 46} size={26} color={GREEN_HI} o={success * (1 - runs)}>successful run</T>
      )}
      {failedU > 0.01 && <T x={X0} y={Y2 + CH2 + 36} size={26} color={ROSE} o={failedU * (1 - runs)}>failed run: no bonus</T>}
      {bonus > 0.01 && runs < 0.99 && (
        <g opacity={1 - runs}>
          {KEY.map((i, k) => {
            const raw = clamp(bonus * 1.6 - k * 0.2) * 90;
            const hgt = Math.min(raw, ceiling > 0.5 ? 56 : raw);
            const cx = cardX(i) + CW / 2;
            return <rect key={k} x={cx - 14} y={Y - 44 - hgt} width={28} height={hgt} rx={5} fill={GOLD} opacity={0.9} />;
          })}
          {ceiling > 0.01 && (
            <g>
              <line x1={cardX(KEY[0]) - 30} y1={CEIL_Y - 36} x2={lerp(cardX(KEY[0]) - 30, cardX(KEY[2]) + CW + 30, ceiling)} y2={CEIL_Y - 36} stroke={INK} strokeWidth={3} strokeDasharray="10 6" />
              <T x={cardX(KEY[0]) - 42} y={CEIL_Y - 28} size={26} color={INK} anchor="end" o={ceiling}>bonus, capped</T>
            </g>
          )}
        </g>
      )}

      {/* line 6: two runs, each counts once */}
      {sixMode > 0.01 && (
        <g opacity={sixMode}>
          <T x={X0} y={Y - 26} size={28} color={INK}>long run</T>
          <T x={X0} y={Y2 - 18} size={28} color={INK}>short run</T>
          <T x={1200} y={96} size={22} color={DIM} weight={500} anchor="end">made-up example</T>
          {avg1 > 0.01 && (
            <g>
              {[barTop, barBot].map((b, k) => (
                <g key={k} opacity={clamp(avg1 * 1.5)}>
                  <rect x={X0} y={b.y} width={BAR_W * avg1} height={44} rx={10} fill={k === 0 ? '#8fbcff' : '#c4b5fd'} />
                  {k === 0 && <T x={X0 + 16} y={b.y + 30} size={22} color="#0b1118" o={avg1}>one weight per run</T>}
                </g>
              ))}
              {avg2 > 0.01 && (
                <g opacity={avg2}>
                  <path d={`M${X0 + BAR_W + 16},${barTop.y + 22} h18 V${barBot.y + 22} h-18 M${X0 + BAR_W + 34},${(barTop.y + barBot.y) / 2 + 22} h18`} fill="none" stroke={GREEN_HI} strokeWidth={3} />
                  <T x={X0 + BAR_W + 62} y={(barTop.y + barBot.y) / 2 + 20} size={30} color={GREEN_HI}>each run</T>
                  <T x={X0 + BAR_W + 62} y={(barTop.y + barBot.y) / 2 + 54} size={30} color={GREEN_HI}>counts once</T>
                </g>
              )}
            </g>
          )}
          {tokens > 0.01 && (
            <g opacity={tokens}>
              <T x={640} y={Y - 26} size={26} color={ROSE}>if every token counted</T>
              <rect x={640} y={barTop.y} width={18 * 30 * tokens} height={44} rx={10} fill="none" stroke={ROSE} strokeWidth={2.5} strokeDasharray="8 6" />
              <rect x={640} y={barBot.y} width={6 * 30 * tokens} height={44} rx={10} fill="none" stroke={ROSE} strokeWidth={2.5} strokeDasharray="8 6" />
              <Cross x={640 + 18 * 30 + 30} y={barTop.y + 22} s={1.2} o={clamp(tokens * 2 - 1)} />
            </g>
          )}
        </g>
      )}
      {/* line 7: labels need a known right answer */}
      {g(scene.known) > 0.01 && ring < 0.99 && (() => {
        const u = g(scene.known);
        const bx = 950, by = 60;
        return (
          <g opacity={clamp(u * 2) * (1 - ring)}>
            <rect x={bx} y={by} width={270} height={58} rx={14} fill="#10241a" stroke={GREEN_HI} strokeWidth={2.5} />
            <T x={bx + 135} y={by + 38} size={26} anchor="middle" color={GREEN_HI}>known right answer</T>
            {KEY.map((i, k) => {
              const cx = cardX(i) + CW / 2;
              const pu = clamp(u * 1.6 - k * 0.2);
              return <path key={k} d={`M${cx + 10},${Y - 34} Q${cx + 40},${by + 29} ${lerp(cx + 10, bx, pu)},${lerp(Y - 34, by + 29, pu)}`} fill="none" stroke={GOLD} strokeWidth={2.5} opacity={0.8} />;
            })}
            <T x={X0} y={Y + CH + 48} size={26} color={INK} o={clamp(u * 2) * (1 - g(scene.open))}>labels need a known right answer</T>
          </g>
        );
      })()}
      {g(scene.open) > 0.01 && (() => {
        const u = smooth(g(scene.open));
        return (
          <g opacity={clamp(g(scene.open) * 2) * (1 - ring)}>
            {RUN.slice(0, 14).map((k, j) => <Card key={j} id={ID} x={X0 + j * P + (1 - u) * 300} y={Y2} w={CW} h={CH2} r={8} tint="slate" o={u}><Glyph k={k} x={X0 + j * P + (1 - u) * 300} y={Y2} w={CW} h={CH2} /></Card>)}
            <T x={X0 + 14 * P + 40} y={Y2 + 70} size={96} weight={800} color={AMBER}>?</T>
            <T x={X0} y={Y2 - 16} size={26} color={INK}>open question: no answer, no label</T>
          </g>
        );
      })()}
      <T x={X0 + 14 * P + 110} y={Y2 + 40} size={26} color={AMBER} o={g(scene.future) * (1 - ring)}>future work</T>
      <T x={X0 + 14 * P + 110} y={Y2 + 72} size={22} color={DIM} weight={500} o={g(scene.future) * (1 - ring)}>used in training only</T>

      {/* line 8: the loop */}
      {ring > 0.01 && (
        <g>
          {STOPS.map((st, k) => {
            const lit = clamp(g(scene.stops) - k);
            if (lit < 0.01) return null;
            const a = -Math.PI / 2 + (st.i / N) * Math.PI * 2 + turn * 0.9 * ring;
            const lx = RING.x + Math.cos(a) * (RING.r + 74), ly = RING.y + Math.sin(a) * (RING.r + 62);
            const anchor = Math.cos(a) > 0.3 ? 'start' : Math.cos(a) < -0.3 ? 'end' : 'middle';
            return <T key={k} x={lx} y={ly + 10} size={30} anchor={anchor} color={GOLD} o={lit}>{st.name}</T>;
          })}
          <T x={RING.x} y={RING.y - 6} size={30} anchor="middle" color={INK} o={g(scene.centre)}>recursive research</T>
          <T x={RING.x} y={RING.y + 32} size={30} anchor="middle" color={INK} o={g(scene.centre)}>as a trainable loop</T>
        </g>
      )}
      {g(scene.models) > 0.01 && (
        <g opacity={g(scene.models)}>
          <T x={850} y={244} size={36} weight={800} color={GREEN_HI}>AREX-Turbo</T>
          <T x={850} y={284} size={28} color={INK}>4B, dense</T>
          <T x={850} y={372} size={36} weight={800} color={GREEN_HI}>AREX-Base</T>
          <T x={850} y={412} size={28} color={INK}>122B total, 10B active</T>
          <T x={850} y={470} size={22} color={DIM} weight={500}>AREX = the research agent in the paper</T>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
