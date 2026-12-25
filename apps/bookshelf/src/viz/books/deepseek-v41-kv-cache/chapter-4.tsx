// A Token to Remember, chapter 4: a returning conversation (an example tape of 192 tokens) has its global memory but
// not its local one; only the recent 128 tokens are replayed, the decoder replays its own window, and our token's
// path ends with four stops.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Bead,
  Bracket,
  CastDefs,
  Entry,
  Glow,
  INDIGO,
  INDIGO_LIT,
  INK,
  Label,
  Lock,
  PINK_LIT,
  Ring,
  SOFT,
  StageLight,
  TOKEN_LIT,
  TROUBLE,
  Tray,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  vis,
  wave,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'deepseek-v41-kv-cache-4';

// ── the example conversation ──
const CACHED = 160; // positions 0 … 159 were cached
const PROMPT = 192; // positions 160 … 191 are new
const WIN = 128;
const REPLAY_FROM = CACHED - WIN; // 32
const DEC_FROM = PROMPT - WIN; // 64
const ENC_LAYERS = 20;
const OUR = 143;
const Q40 = 40;

// ── layout of the tape ──
const tx = (p: number) => 190 + p * 5.3;
const TAPE_Y = 318;
const STRIP_Y = 264;
const ES = 9.8; // entry size; one entry per pair of tokens
const LOCAL_Y = 346;
const LOCAL_H = 40;

// twin rings for line 7: the replayed window and the full pass differ a little, in no measured way
const SHADE_A = (() => {
  const r = mulberry32(5);
  return Array.from({ length: 64 }, () => 0.72 + 0.28 * r());
})();
const SHADE_B = SHADE_A.map((v, i) => clamp01(v + (i % 5 === 0 ? -0.22 : i % 7 === 0 ? 0.18 : 0)));

// line 9: the four stops
const STOPS = ['build its cache', 'compress + share', 'reuse the search', 'replay the tail'];
const stopX = (k: number) => 170 + k * 312;
const PATH_Y = 350;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0: the tape returns; global survives; local is missing
  const tapeIn = tl.channel('tapeIn', 0);
  tl.tween(tapeIn, 1, { at: voice.on(0, 'conversation'), dur: 1.6, ease: ease.move });
  const globIn = tl.channel('globIn', 0);
  tl.tween(globIn, 1, { at: voice.on(0, 'global'), dur: 0.9, ease: ease.move });
  const lbl72 = vis(tl, 'lbl72', voice.on(0, 'global'), voice.at(1) - 0.2, 0.5, 0.4);
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(0, 'short'), dur: 0.4, ease: ease.enter });
  tl.tween(ghost, 0, { at: voice.on(0, 'missing') - 0.3, dur: 0.9, ease: ease.move });
  const band = vis(tl, 'band', voice.on(0, 'short'), undefined, 0.5);
  const lblMin = vis(tl, 'lblMin', voice.on(0, 'short'), voice.at(1) - 0.2, 0.5, 0.4);
  const rowLbl = tl.channel('rowLbl', 0);
  tl.tween(rowLbl, 1, { at: 0.8, dur: 0.6, ease: ease.enter });
  tl.tween(rowLbl, 0, { at: voice.at(1) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rowLbl, 1, { at: voice.at(2) - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(rowLbl, 0, { at: voice.at(3) - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rowLbl, 1, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(rowLbl, 0, { at: voice.at(6) - 0.4, dur: 0.4, ease: ease.move });

  // line 1: the dependency cone
  const group = tl.channel('group', 1);
  tl.tween(group, 0, { at: voice.at(1) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(group, 1, { at: voice.at(2) - 0.6, dur: 0.6, ease: ease.move });
  tl.tween(group, 0, { at: voice.end(7) + 0.4, dur: 0.6, ease: ease.move });
  const cone = tl.channel('cone', 0);
  tl.tween(cone, 1, { at: voice.on(1, 'dependencies'), dur: 2.6, ease: ease.linear });
  const coneLbl = vis(tl, 'coneLbl', voice.on(1, 'spread'), voice.end(1) + 0.2, 0.5, 0.4);
  const encLbl = vis(tl, 'encLbl', voice.on(1, "encoder's"), voice.end(1) + 0.2, 0.5, 0.4);
  const coneBr = vis(tl, 'coneBr', voice.on(1, 'twenty#2'), voice.end(1) + 0.2, 0.5, 0.4);
  const oneWin = vis(tl, 'oneWin', voice.on(1, 'far'), voice.end(1) + 0.2, 0.5, 0.4);
  const coneOut = tl.channel('coneOut', 1);
  tl.tween(coneOut, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });

  // line 2: replay only the last 128 of the cached prefix
  const badge = vis(tl, 'badge', voice.on(2, 'deliberate'), voice.end(2) + 0.6, 0.5, 0.4);
  const replayBr = tl.channel('replayBr', 0);
  tl.tween(replayBr, 1, { at: voice.on(2, 'most'), dur: 1.2, ease: ease.move });
  const replayLbl = vis(tl, 'replayLbl', voice.on(2, 'most'), voice.end(2) + 0.6, 0.5, 0.4);
  const n128 = vis(tl, 'n128', voice.on(2, 'one'), voice.end(2) + 0.6, 0.5, 0.4);
  const tail = tl.channel('tail', 0);
  tl.tween(tail, 1, { at: voice.on(2, 'most'), dur: 1.0, ease: ease.move });
  tl.tween(tail, 0, { at: voice.at(5) - 0.4, dur: 0.6, ease: ease.move });

  // line 3: inside the replay, token 40 cannot see behind 32
  tl.tween(cam, { x: 330, y: 318, k: 2.0 }, { at: voice.on(3, 'Inside'), dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(3) + 0.4, dur: 1.0, ease: ease.move });
  const see = vis(tl, 'see', voice.on(3, 'replay'), voice.end(3) + 0.3, 0.6, 0.4);
  const crop = tl.channel('crop', 0);
  tl.tween(crop, 1, { at: voice.on(3, 'Inside'), dur: 1.0, ease: ease.move });
  tl.tween(crop, 0, { at: voice.end(3) + 0.5, dur: 1.0, ease: ease.move });
  const boundary = tl.channel('boundary', 0);
  tl.tween(boundary, 1, { at: voice.on(3, 'cannot'), dur: 0.6, ease: ease.move });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(3, 'behind'), dur: 0.9, ease: ease.move });
  const missing = tl.channel('missing', 0);
  tl.tween(missing, 1, { at: voice.on(3, 'missing'), dur: 0.7, ease: ease.move });
  const offAll3 = tl.channel('offAll3', 1);
  tl.tween(offAll3, 0, { at: voice.end(3) + 0.3, dur: 0.4, ease: ease.move });

  // line 4: replay rebuilds local memory; global entries are locked and reused
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(4, 'Replayed'), dur: voice.on(4, 'rebuild') - voice.on(4, 'Replayed'), ease: ease.linear });
  const rebuiltLbl = vis(tl, 'rebuiltLbl', voice.on(4, 'rebuild'), voice.at(5) - 0.3, 0.5, 0.4);
  const locks = tl.channel('locks', 0);
  tl.tween(locks, 1, { at: voice.on(4, 'cached'), dur: 0.9, ease: ease.linear });
  tl.tween(locks, 0, { at: voice.at(5) - 0.3, dur: 0.5, ease: ease.move });
  const reusedLbl = vis(tl, 'reusedLbl', voice.on(4, 'global'), voice.at(5) - 0.3, 0.5, 0.4);
  const bounce = tl.channel('bounce', 0);
  tl.tween(bounce, 1, { at: voice.on(4, 'without'), dur: 1.6, ease: ease.linear });

  // line 5: the new suffix builds both; where the cache hit matters
  const suffix = tl.channel('suffix', 0);
  tl.tween(suffix, 1, { at: voice.on(5, 'New'), dur: 2.4, ease: ease.linear });
  const suffixLbl = vis(tl, 'suffixLbl', voice.on(5, 'both'), voice.at(6) - 0.3, 0.5, 0.4);
  const hit = vis(tl, 'hit', voice.on(5, 'depend'), voice.at(6) - 0.3, 0.5, 0.4);
  const slide = tl.channel('slide', 0);
  tl.tween(slide, 1, { at: voice.on(5, 'where'), dur: 0.7, ease: ease.move });
  tl.tween(slide, 0, { at: voice.on(5, 'occurred') + 0.2, dur: 0.7, ease: ease.move });

  // line 6: the decoder replays the prompt's last window
  tl.tween(cam, { x: 1125, y: 366, k: 0.62 }, { at: voice.on(6, 'decoder'), dur: 1.2, ease: ease.move });
  const stack = tl.channel('stack', 0);
  tl.tween(stack, 1, { at: voice.on(6, 'decoder') + 0.2, dur: 1.2, ease: ease.move });
  const stackLbl = vis(tl, 'stackLbl', voice.on(6, 'decoder'), voice.on(7, 'rebuilds'), 0.5, 0.4);
  const tail64 = vis(tl, 'tail64', voice.on(6, 'final'), voice.end(7) + 0.3, 0.5, 0.5);
  const decLbl = vis(tl, 'decLbl', voice.on(6, 'final'), voice.on(7, 'rebuilds'), 0.5, 0.4);
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: voice.on(6, 'final'), dur: 2.4, ease: ease.linear });
  const stackFill = tl.channel('stackFill', 0);
  tl.tween(stackFill, 1, { at: voice.on(6, 'through'), dur: 1.3, ease: ease.linear });

  // line 7: the decoder's window ring; a new token; approximate, not identical
  const toRing = tl.channel('toRing', 0);
  tl.tween(toRing, 1, { at: voice.on(7, 'rebuilds'), dur: 1.0, ease: ease.move });
  const ringFill = tl.channel('ringFill', 0);
  tl.tween(ringFill, 1, { at: voice.on(7, 'local'), dur: 1.0, ease: ease.linear });
  const gen = tl.channel('gen', 0);
  tl.tween(gen, 1, { at: voice.on(7, 'generation'), dur: 1.0, ease: ease.move });
  const savedLbl = vis(tl, 'savedLbl', voice.on(7, 'generation'), voice.end(7) + 0.4, 0.5, 0.5);
  const twin = vis(tl, 'twin', voice.on(7, 'approximate'), voice.end(7) + 0.4, 0.6, 0.5);
  const ringsOut = tl.channel('ringsOut', 1);
  tl.tween(ringsOut, 0, { at: voice.end(7) + 0.4, dur: 0.6, ease: ease.move });

  // line 8: the persistent footprint, about 1/8
  const barIn = vis(tl, 'barIn', voice.at(8), voice.end(8) + 0.5, 0.6, 0.6);
  const globGlow = tl.channel('globGlow', 0);
  tl.tween(globGlow, 1, { at: voice.on(8, 'global'), dur: 0.5, ease: ease.enter });
  tl.tween(globGlow, 0, { at: voice.on(8, 'dropping'), dur: 0.5, ease: ease.move });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(8, 'dropping'), dur: 1.3, ease: ease.move });
  const halfLbl = vis(tl, 'halfLbl', voice.on(8, 'caches'), voice.end(8) + 0.5, 0.5, 0.6);
  const quarter = tl.channel('quarter', 0);
  tl.tween(quarter, 1, { at: voice.on(8, 'brings'), dur: 1.4, ease: ease.move });
  const qLbl = vis(tl, 'qLbl', voice.on(8, 'brings') + 0.4, voice.end(8) + 0.5, 0.5, 0.6);
  const eighthLbl = vis(tl, 'eighthLbl', voice.on(8, 'one'), voice.end(8) + 0.5, 0.5, 0.6);

  // line 9: our token's four stops
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: voice.at(9), dur: 1.8, ease: ease.draw });
  const beadOn = vis(tl, 'beadOn', voice.on(9, 'our'), undefined, 0.6);
  const bpos = tl.channel('bpos', -0.55);
  tl.tween(bpos, 0, { at: voice.on(9, 'our') + 0.2, dur: voice.on(9, 'build') - voice.on(9, 'our') - 0.3, ease: ease.move });
  tl.tween(bpos, 1, { at: voice.on(9, 'compress') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(bpos, 2, { at: voice.on(9, 'reuse') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(bpos, 3, { at: voice.on(9, 'replay') - 0.15, dur: 0.8, ease: ease.move });
  const s1 = vis(tl, 's1', voice.on(9, 'build'), undefined, 0.5);
  const s2 = vis(tl, 's2', voice.on(9, 'compress'), undefined, 0.5);
  const s3 = vis(tl, 's3', voice.on(9, 'reuse'), undefined, 0.5);
  const s4 = vis(tl, 's4', voice.on(9, 'replay'), undefined, 0.5);

  return {
    tl, life, cam, tapeIn, globIn, lbl72, ghost, band, lblMin, rowLbl, group, cone, coneLbl, encLbl, coneBr, oneWin, coneOut,
    badge, replayBr, replayLbl, n128, tail, see, crop, boundary, cut, missing, offAll3, pulse, rebuiltLbl, locks, reusedLbl,
    bounce, suffix, suffixLbl, hit, slide, stack, stackLbl, tail64, decLbl, feed, stackFill, toRing, ringFill, gen,
    savedLbl, twin, ringsOut, barIn, globGlow, drop, halfLbl, quarter, qLbl, eighthLbl, path, beadOn, bpos, s1, s2, s3,
    s4,
  };
}
const scene = buildScene();

/** each new suffix token's progress: it appears, then leaves both memories */
const sufU = (p: number, suffix: number) => wave(suffix, p - CACHED, PROMPT - CACHED, 0.25);

/** small icons for the four stops */
function StopIcon({ k, x, y, lit, uid }: { k: number; x: number; y: number; lit: number; uid: string }) {
  const op = 0.35 + 0.65 * lit;
  if (k === 0) {
    return (
      <g opacity={op}>
        <Ring uid={uid} cx={x - 30} cy={y} r={26} w={9} n={24} lit={() => 1} glow={0.4 * lit} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={x + 6 + i * 15} y={y - 6} width={12} height={12} rx={2} fill={`url(#${uid}-entry)`} />
        ))}
      </g>
    );
  }
  if (k === 1) {
    return (
      <g opacity={op}>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={x - 36 + i * 15} y={y - 6} width={12} height={12} rx={2} fill={`url(#${uid}-entry)`} />
        ))}
        <path d={`M${x - 66},${y} l16,0 m-6,-7 l7,7 l-7,7`} stroke={INDIGO_LIT} strokeWidth={3} fill="none" strokeLinecap="round" />
        <path d={`M${x + 66},${y} l-16,0 m6,-7 l-7,7 l7,7`} stroke={INDIGO_LIT} strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (k === 2) {
    return (
      <g opacity={op}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const up = i === 1 || i === 4 ? 10 : 0;
          return (
            <g key={i}>
              <rect x={x - 48 + i * 16} y={y - 6 - up} width={13} height={13} rx={2} fill={`url(#${uid}-entry)`} />
              {up ? <rect x={x - 50 + i * 16} y={y - 8 - up} width={17} height={17} rx={3} fill="none" stroke={PINK_LIT} strokeWidth={2} /> : null}
            </g>
          );
        })}
      </g>
    );
  }
  return (
    <g opacity={op}>
      <line x1={x - 60} x2={x + 60} y1={y + 6} y2={y + 6} stroke={SOFT} strokeWidth={3} strokeDasharray="2 4" />
      <rect x={x - 2} y={y - 2} width={62} height={16} rx={4} fill={AMBER} opacity={0.85} />
      <Bracket x0={x - 2} x1={x + 60} y={y - 10} dir={-1} color={AMBER_LIT} tick={7} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const camS = g(S.cam);
  const out: ReactNode[] = [];
  const screen: ReactNode[] = [];
  const bob = Math.sin(life * 1.6) * 2.5;

  const group = g(S.group);
  const tapeIn = g(S.tapeIn);
  const globIn = g(S.globIn);
  const ghost = g(S.ghost);
  const band = g(S.band);
  const tail = g(S.tail);
  const pulse = g(S.pulse);
  const suffix = g(S.suffix);
  const slide = smooth(g(S.slide));
  const tail64 = g(S.tail64);
  const gen = g(S.gen);
  const k = camS.k;
  const toScreen = (x: number, y: number) => ({ x: 640 + (x - camS.x) * k, y: 360 + (y - camS.y) * k });

  // while the camera is close on token 40, the tape ends softly at position ~72 so nothing runs off the stage
  const crop = smooth(g(S.crop));
  const maxP = lerp(PROMPT + 8, 72, crop);
  const keep = (p: number) => clamp01((maxP - p) / 8);
  // ── the tape group (inside the camera) ──
  if (group > 0.01 && tapeIn > 0.01) {
    const shimmer = (life * 30) % 260 - 30;
    // global strip: one entry per completed pair
    const ents: ReactNode[] = [];
    const nEnt = PROMPT / 2;
    for (let e = 0; e < nEnt; e++) {
      const p = 2 * e + 1;
      let a: number;
      if (p < CACHED) a = wave(globIn, e, CACHED / 2, 0.25);
      else a = clamp01((sufU(p, suffix) - 0.4) / 0.6);
      a *= keep(2 * e);
      if (a <= 0.01) continue;
      const hl = Math.max(0, 1 - Math.abs(2 * e - shimmer) / 10) * 0.25 + (p >= CACHED ? bump(a) * 0.6 : 0);
      ents.push(<Entry key={e} uid={UID} x={tx(2 * e) + 0.5} y={STRIP_Y} s={ES} fill={1} hl={hl} opacity={a} />);
    }
    const lastEnt = suffix > 0.01 ? Math.min(PROMPT, CACHED + Math.ceil(suffix * 34)) : CACHED;
    out.push(
      <Tray key="tray" x0={tx(0)} x1={Math.min(tx(maxP - 6), tx(0) + (tx(lastEnt) - tx(0)) * globIn)} y={STRIP_Y} h={ES} opacity={globIn} />,
      <g key="ents">{ents}</g>,
    );
    // locks over the reused entries (line 4)
    const locks = g(S.locks);
    if (locks > 0.01) {
      for (let e = 20; e < 80; e += 8) {
        const u = clamp01(locks * 2 - (e - 20) / 60);
        out.push(<Lock key={`lk${e}`} x={tx(2 * e) + 5} y={STRIP_Y - 10} s={14} opacity={u} />);
      }
      const bounce = g(S.bounce);
      if (bounce > 0.01 && bounce < 1) {
        const bx = lerp(tx(REPLAY_FROM), tx(CACHED - 1), bounce);
        const lift = bump(clamp01((bounce * 8) % 1)) * 16;
        out.push(<circle key="bn" cx={bx} cy={TAPE_Y - 16 - lift} r={4} fill={AMBER_LIT} opacity={0.9 * locks} />);
      }
    }
    // tokens
    const dots: ReactNode[] = [];
    const nShown = CACHED;
    for (let p = 0; p < PROMPT + 1; p++) {
      let a: number;
      if (p < nShown) a = wave(tapeIn, p, CACHED, 0.2);
      else if (p < PROMPT) a = clamp01(sufU(p, suffix) * 2.5);
      else a = gen > 0.98 ? 1 : 0;
      a *= keep(p);
      if (a <= 0.01) continue;
      let col = SOFT;
      let r = 2.8;
      if (tail > 0.01 && p < CACHED) col = p >= REPLAY_FROM ? mix(SOFT, '#ffffff', tail) : mix(SOFT, '#4a5468', tail);
      if (tail64 > 0.01) col = p >= DEC_FROM ? mix(col, '#ffffff', tail64) : mix(col, '#4a5468', tail64);
      const pz = Math.abs(p - lerp(REPLAY_FROM, CACHED, pulse));
      if (pulse > 0.01 && pulse < 1 && p >= REPLAY_FROM && p < CACHED && pz < 4) {
        col = AMBER_LIT;
        r = 3.4;
      }
      if (p === OUR) {
        col = TOKEN_LIT;
        r = 3.6;
      }
      if (p === Q40) {
        const sw = g(S.see);
        r = lerp(2.4, 4.2, sw);
        col = mix(col, '#ffffff', sw);
      }
      dots.push(<circle key={p} cx={tx(p)} cy={TAPE_Y} r={p === OUR ? r + 1.4 : r} fill={col} opacity={a} />);
    }
    out.push(
      <rect key="tapeband" x={tx(0) - 8} y={TAPE_Y - 10} width={Math.min(tx(maxP - 6) - tx(0) + 16, (tx(CACHED - 1) - tx(0) + 16) * tapeIn + (tx(PROMPT - 1) - tx(CACHED - 1)) * clamp01(suffix * 1.1))} height={20} rx={10} fill="#dfe8ff" opacity={0.05} />,
      <g key="dots">{dots}</g>,
    );
    // local memory: missing, then rebuilt for 32 … 159, then built by the suffix
    const cells: ReactNode[] = [];
    const pulseAt = lerp(REPLAY_FROM, CACHED, pulse);
    for (let p = 0; p < PROMPT; p++) {
      let lit = 0;
      if (p < CACHED) {
        lit = ghost * (0.4 + 0.6 * ((p * 37) % 11) / 10);
        if (p >= REPLAY_FROM && pulse > 0 && p <= pulseAt) lit = 1;
      } else {
        lit = clamp01((sufU(p, suffix) - 0.25) / 0.5);
      }
      lit *= keep(p);
      if (lit <= 0.01) continue;
      const tint = p >= CACHED ? mix(AMBER, AMBER_LIT, slide * 0.9) : AMBER;
      cells.push(<rect key={p} x={tx(p) - 2.1} y={LOCAL_Y} width={4.2} height={LOCAL_H} rx={1.5} fill={tint} opacity={lit} />);
    }
    out.push(
      <rect key="band" x={tx(0) - 6} y={LOCAL_Y - 4} width={tx(Math.min(CACHED - 1, maxP - 6)) - tx(0) + 12} height={LOCAL_H + 8} rx={6} fill="none" stroke={AMBER} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="6 5" opacity={band} />,
      <g key="cells">{cells}</g>,
    );
    // cache-hit marker (line 5)
    const hit = g(S.hit);
    if (hit > 0.01) {
      const hx = tx(CACHED) - 2.65;
      const gx2 = lerp(hx, tx(96) - 2.65, slide);
      out.push(
        <line key="hit" x1={hx} x2={hx} y1={STRIP_Y - 26} y2={LOCAL_Y + LOCAL_H + 12} stroke={INK} strokeWidth={2.5} opacity={hit} />,
        <line key="hitg" x1={gx2} x2={gx2} y1={STRIP_Y - 26} y2={LOCAL_Y + LOCAL_H + 12} stroke={INK} strokeWidth={2} strokeDasharray="5 5" opacity={hit * clamp01(slide * 3)} />,
      );
    }
  }
  // replay bracket (line 2), in tape space
  const rb = g(S.replayBr);
  if (rb > 0.01 && group > 0.01) {
    const x0 = lerp(tx(0) - 6, tx(REPLAY_FROM) - 3, smooth(rb));
    const x1 = tx(CACHED - 1) + 3;
    out.push(<Bracket key="rb" x0={x0} x1={x1} y={STRIP_Y - 28} dir={-1} color={AMBER_LIT} tick={12} width={3.5} opacity={g(S.replayLbl) * group} />);
  }

  // ── screen-space labels for the tape ──
  const rowLbl = g(S.rowLbl) * group;
  screen.push(
    <Label key="rg" x={172} y={STRIP_Y + ES / 2} text="global" size={26} anchor="end" color={INDIGO_LIT} opacity={rowLbl * clamp01(globIn * 2)} />,
    <Label key="rt" x={172} y={TAPE_Y} text="tokens" size={26} anchor="end" color={SOFT} opacity={rowLbl} />,
    <Label key="rl" x={172} y={LOCAL_Y + LOCAL_H / 2} text="local" size={26} anchor="end" color={AMBER_LIT} opacity={rowLbl * band} />,
    <Label key="l72" x={tx(80)} y={STRIP_Y - 34} text="global: at least 72 hours" size={30} color={INDIGO_LIT} opacity={g(S.lbl72)} />,
    <Label key="lmin" x={tx(80)} y={LOCAL_Y + LOCAL_H + 38} text="local: only minutes" size={30} color={AMBER_LIT} opacity={g(S.lblMin)} />,
    <Label key="badge" x={1225} y={96} text="approximate, on purpose" size={28} anchor="end" color={AMBER_LIT} opacity={g(S.badge)} />,
    <Label key="rpl" x={(tx(REPLAY_FROM) + tx(CACHED)) / 2} y={STRIP_Y - 92} text="replay: tokens 32 to 159" size={30} opacity={g(S.replayLbl)} />,
    <Label key="n128" x={(tx(REPLAY_FROM) + tx(CACHED)) / 2} y={STRIP_Y - 56} text="128 tokens, not 2,560" size={28} color={AMBER_LIT} opacity={g(S.n128)} />,
    <Label key="reb" x={(tx(REPLAY_FROM) + tx(CACHED)) / 2} y={LOCAL_Y + LOCAL_H + 38} text="local memory: rebuilt" size={30} color={AMBER_LIT} opacity={g(S.rebuiltLbl)} />,
    <Label key="reu" x={(tx(REPLAY_FROM) + tx(CACHED)) / 2} y={STRIP_Y - 50} text="global entries: reused as they are" size={30} color={INDIGO_LIT} opacity={g(S.reusedLbl)} />,
    <Label key="suf" x={1225} y={LOCAL_Y + LOCAL_H + 38} text="new tokens 160 to 191: both memories" size={28} anchor="end" opacity={g(S.suffixLbl)} />,
    <Label key="hitL" x={tx(CACHED) - 40} y={STRIP_Y - 50} text="cache hit at 160 (an example)" size={28} opacity={g(S.hit)} />,
  );

  // ── line 3: what token 40 can see ──
  const see = g(S.see);
  if (see > 0.01) {
    const off = g(S.offAll3);
    const P = (p: number) => toScreen(tx(p), 0).x;
    const by = 184;
    const boundary = g(S.boundary);
    const cut = smooth(g(S.cut));
    const missing = g(S.missing);
    const x0 = P(0) - 4;
    const x32 = P(REPLAY_FROM) - 5;
    const x40 = P(Q40) + 4;
    screen.push(
      <g key="see" opacity={see * off}>
        {/* the part before 32: cut off and left missing */}
        <rect x={x0} y={by} width={x32 - x0 - 8 * cut} height={22} rx={6} fill={mix(AMBER, TROUBLE, missing)} opacity={1 - 0.75 * cut} />
        {missing > 0.01 ? <rect x={x0} y={by} width={x32 - x0 - 8 * cut} height={22} rx={6} fill="none" stroke={TROUBLE} strokeWidth={2.5} strokeDasharray="7 5" opacity={missing} /> : null}
        <rect x={x32} y={by} width={x40 - x32} height={22} rx={6} fill={AMBER_LIT} />
        <line x1={x40} x2={x40} y1={by + 22} y2={toScreen(0, TAPE_Y).y - 8} stroke={INK} strokeWidth={2} opacity={0.6} />
        {boundary > 0.01 ? <line x1={x32 - 3} x2={x32 - 3} y1={by - 14} y2={toScreen(0, LOCAL_Y + LOCAL_H).y + 10} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={boundary} /> : null}
      </g>,
      <Label key="see1" x={(x0 + x40) / 2} y={140} text="token 40 normally sees 0 to 40" size={30} opacity={see * off * (1 - 0.4 * cut)} />,
      <Label key="see2" x={x32 + 12} y={96} text="in replay it sees only 32 to 40" size={30} anchor="start" color={AMBER_LIT} opacity={off * cut} />,
      <Label key="miss" x={x0 - 16} y={by + 11} anchor="end" text="missing" size={28} color={TROUBLE} opacity={off * missing} />,
    );
  }

  // ── line 1: the dependency cone (screen space) ──
  const cone = g(S.cone);
  const coneOut = g(S.coneOut);
  if (cone > 0.01 && coneOut > 0.01) {
    const AX = 1150;
    const AY = 382;
    const per = 0.37 * WIN; // px per window
    const rows: ReactNode[] = [];
    for (let L = 1; L <= ENC_LAYERS; L++) {
      const u = smooth(clamp01(cone * (ENC_LAYERS + 3) - (L - 1)));
      if (u <= 0.01) continue;
      const y = AY - L * 12.5;
      const len = L * per * u;
      const isOne = L === 1;
      rows.push(<rect key={L} x={AX - len} y={y} width={len} height={9} rx={3} fill={isOne ? AMBER_LIT : AMBER} opacity={isOne ? 1 : 0.35 + 0.5 * (1 - L / ENC_LAYERS)} />);
    }
    const ow = g(S.oneWin);
    screen.push(
      <g key="cone" opacity={coneOut}>
        <Glow uid={UID} kind="gAmber" x={AX} y={AY - 4} r={60} />
        {rows}
        <circle cx={AX + 10} cy={AY - 7} r={9} fill={INK} />
      </g>,
      <Label key="cl" x={AX - 10 * per - 0} y={AY - 21 * 12.5 - 34} text="each layer reaches one more window back" size={30} opacity={g(S.coneLbl) * coneOut} />,
      <Bracket key="cb" x0={AX - ENC_LAYERS * per} x1={AX} y={AY + 26} dir={1} color={INK} opacity={g(S.coneBr) * coneOut} />,
      <Label key="cbl" x={AX - (ENC_LAYERS * per) / 2} y={AY + 58} text="20 windows × 128 = 2,560 tokens" size={30} opacity={g(S.coneBr) * coneOut} />,
      <Label key="enl" x={AX - ENC_LAYERS * per} y={AY - 40} text="20 encoder layers" size={30} anchor="start" color={AMBER_LIT} opacity={g(S.encLbl) * coneOut} />,
      <Bracket key="ob" x0={AX - per} x1={AX} y={AY - 12.5 - 10} dir={-1} color={AMBER_LIT} opacity={ow * coneOut} tick={8} />,
      <Label key="obl" x={AX - per - 14} y={AY - 12.5 + 4} text="one window = 128" size={28} anchor="end" color={AMBER_LIT} opacity={ow * coneOut} />,
    );
  }

  // ── line 6: the decoder stack, fed by the prompt's last window ──
  const stack = g(S.stack);
  const toRing = smooth(g(S.toRing));
  const ringsOut = g(S.ringsOut);
  const RX = 850;
  const RY = 250;
  const TW = 290; // distance between the replayed ring and its full-pass twin
  const MID = RX + TW / 2;
  if (stack > 0.01 && ringsOut > 0.01) {
    const stackFill = g(S.stackFill);
    const plates: ReactNode[] = [];
    const sx0 = 840;
    const sx1 = 1180;
    for (let j = 0; j < 20; j++) {
      const a = smooth(clamp01(stack * 24 - j));
      if (a <= 0.01) continue;
      const y = 448 - j * 16 - (1 - a) * 12;
      const f = clamp01(stackFill * 22 - j);
      const pts = `${sx0 + 10},${y} ${sx1 + 10},${y} ${sx1},${y + 11} ${sx0},${y + 11}`;
      plates.push(
        <g key={j}>
          <polygon points={pts} fill="#1a2140" stroke={SOFT} strokeOpacity={0.35} strokeWidth={1} />
          {f > 0.01 ? <polygon points={`${sx0 + 10},${y} ${sx0 + 10 + (sx1 - sx0) * f},${y} ${sx0 + (sx1 - sx0) * f},${y + 11} ${sx0},${y + 11}`} fill={AMBER} opacity={0.85} /> : null}
        </g>,
      );
    }
    screen.push(
      <g key="stack" opacity={(1 - toRing) * ringsOut}>
        {plates}
      </g>,
      <Label key="stL" x={(sx0 + sx1) / 2} y={104} text="20 decoder layers" size={30} opacity={g(S.stackLbl)} />,
    );
    // the feed: encoder outputs of tokens 64 … 191 stream up the side of the stack
    const feed = g(S.feed);
    if (feed > 0.01 && feed < 1 && toRing < 0.5) {
      const pts: ReactNode[] = [];
      for (let i = 0; i < 26; i++) {
        const u = (feed * 2.2 - i / 26) % 1;
        if (u < 0 || feed * 2.2 - i / 26 < 0 || feed * 2.2 - i / 26 > 1.6) continue;
        const p = DEC_FROM + Math.round((i / 25) * (PROMPT - 1 - DEC_FROM));
        const from = toScreen(tx(p), TAPE_Y);
        const via = { x: 812, y: 470 };
        const to = { x: 826, y: lerp(450, 150, u) };
        const t = clamp01(u * 1.6);
        const x = t < 1 ? lerp(from.x, via.x, t) : to.x;
        const y = t < 1 ? lerp(from.y, via.y, t) - 30 * bump(t) : lerp(via.y, 140, clamp01((u - 0.62) / 0.38));
        pts.push(<circle key={i} cx={x} cy={y} r={4} fill={AMBER_LIT} opacity={0.9} />);
      }
      screen.push(<g key="feed">{pts}</g>);
    }
    screen.push(<Label key="decL" x={toScreen((tx(DEC_FROM) + tx(PROMPT)) / 2, 0).x} y={toScreen(0, LOCAL_Y + LOCAL_H).y + 44} text="decoder replay: tokens 64 to 191" size={28} opacity={g(S.decLbl)} />);

    // line 7: the stack becomes the decoder's window ring
    if (toRing > 0.01) {
      const ringFill = g(S.ringFill);
      const twin = g(S.twin);
      const shadeA = (i: number) => (i / 64 < ringFill ? SHADE_A[i] : 0);
      screen.push(
        <Ring key="rA" uid={UID} cx={RX} cy={RY} r={84} w={18} n={64} lit={shadeA} opacity={toRing * ringsOut} sheen={(life * 0.06) % 1} />,
        <Label key="rAl" x={RX} y={RY + 120} text="decoder window" size={26} color={AMBER_LIT} opacity={toRing * ringsOut} />,
        <Label key="rAl2" x={RX} y={RY + 150} text="replayed" size={26} color={AMBER_LIT} opacity={toRing * ringsOut} />,
      );
      if (twin > 0.01) {
        screen.push(
          <Ring key="rB" uid={UID} cx={RX + TW} cy={RY} r={84} w={18} n={64} lit={(i) => SHADE_B[i]} opacity={twin * ringsOut} glow={0.5} />,
          <Label key="rBl" x={RX + TW} y={RY + 120} text="full pass" size={26} color={SOFT} opacity={twin * ringsOut} />,
          <Label key="approx" x={MID} y={RY + 2} text="≈" size={64} weight={700} opacity={twin * ringsOut} />,
          <Label key="apL" x={MID} y={RY + 200} text="approximate, not identical" size={30} opacity={twin * ringsOut} />,
        );
      }
      screen.push(<Label key="sv" x={MID} y={112} text="used for decoding only, not saved" size={28} color={SOFT} opacity={g(S.savedLbl)} />);
      if (gen > 0.01 && gen < 0.99) {
        const to = toScreen(tx(PROMPT), TAPE_Y);
        const u = smooth(gen);
        const x = lerp(RX, to.x, u);
        const y = lerp(RY, to.y, u) - 90 * bump(u);
        screen.push(<Bead key="gen" uid={UID} x={x} y={y} r={lerp(16, 6, u)} label="" other />);
      }
    }
  }

  // ── line 8: the persistent footprint ──
  const barIn = g(S.barIn);
  if (barIn > 0.01) {
    const drop = smooth(g(S.drop));
    const quarter = smooth(g(S.quarter));
    const globGlow = g(S.globGlow);
    const BASE = 470;
    const H = 330;
    const W = 120;
    const ghostX = lerp(700, 440, drop);
    const liveX = 700;
    const half = H / 2;
    const gH = lerp(half, half / 4, quarter);
    const sh = (life * 0.25) % 1;
    const seg = (key: string, x: number, y: number, h: number, c: string, op: number) => (
      <g key={key} opacity={op}>
        <rect x={x - W / 2} y={y} width={W} height={h} rx={6} fill={c} />
        <rect x={x - W / 2} y={y + h * sh * 0.8} width={W} height={Math.min(h, 14)} rx={6} fill="#ffffff" opacity={0.08} />
      </g>
    );
    // the earlier model's bar, kept as an outline once the live one starts to change
    screen.push(
      <g key="ghostbar" opacity={barIn * clamp01(drop * 3)}>
        <rect x={ghostX - W / 2} y={BASE - H} width={W} height={H} rx={6} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="7 6" />
        <line x1={ghostX - W / 2} x2={ghostX + W / 2} y1={BASE - half} y2={BASE - half} stroke={SOFT} strokeOpacity={0.4} strokeDasharray="4 6" />
      </g>,
      <Label key="ghostL" x={ghostX} y={BASE - H - 32} text="V4-Flash" size={30} color={SOFT} opacity={barIn * clamp01(drop * 3)} />,
    );
    // the live bar: local (bottom) slides away, global drops to the base, then shrinks to a quarter
    const localY = BASE - half + drop * 60;
    const globY = lerp(BASE - H, BASE - half, drop) + (half - gH);
    screen.push(
      seg('loc', liveX + drop * 70, localY, half, AMBER, barIn * (1 - drop)),
      seg('glo', liveX, globY, gH, INDIGO, barIn),
    );
    if (globGlow > 0.01) screen.push(<rect key="gg" x={liveX - W / 2 - 4} y={globY - 4} width={W + 8} height={gH + 8} rx={8} fill="none" stroke={INDIGO_LIT} strokeWidth={3} opacity={globGlow * barIn} />);
    screen.push(
      <Label key="locIn" x={liveX + drop * 70} y={localY + half / 2} text="local" size={28} color="#2a1a00" weight={700} opacity={barIn * (1 - drop)} />,
      <Label key="gloIn" x={liveX} y={globY + Math.max(gH / 2, 14)} text="global" size={quarter > 0.5 ? 22 : 28} color="#e9ecff" weight={700} opacity={barIn * (gH > 30 ? 1 : 0)} />,
      <Label key="liveL" x={liveX} y={lerp(BASE - H, globY, 1) - 32} text="V4-Flash" size={30} opacity={barIn * (1 - clamp01(drop * 3))} />,
      <Label key="liveL2" x={liveX} y={globY - 32} text="V4.1-Flash" size={30} color={INDIGO_LIT} opacity={barIn * clamp01((drop - 0.6) * 3)} />,
      <Label key="half" x={820} y={BASE - half + 6} text="about 1/2: no local cache" size={30} anchor="start" opacity={g(S.halfLbl)} />,
      <Label key="qt" x={820} y={BASE - half / 4 - 34} text="× about 1/4: smaller global part" size={30} anchor="start" opacity={g(S.qLbl)} />,
      <Label key="e8" x={820} y={BASE - 8} text="about 1/8 of V4-Flash" size={36} weight={700} anchor="start" color={INK} opacity={g(S.eighthLbl)} />,
    );
  }

  // ── line 9: our token's path ──
  const path = g(S.path);
  if (path > 0.01) {
    const x0 = 90;
    const x1 = stopX(3) + 60;
    const lits = [g(S.s1), g(S.s2), g(S.s3), g(S.s4)];
    const bpos = g(S.bpos);
    const bx = bpos >= 0 ? stopX(0) + bpos * 312 : stopX(0) + bpos * 140;
    screen.push(
      <line key="pathBase" x1={x0} x2={x0 + (x1 - x0) * path} y1={PATH_Y} y2={PATH_Y} stroke={SOFT} strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" />,
      <line key="pathLit" x1={x0} x2={Math.max(x0, bx)} y1={PATH_Y} y2={PATH_Y} stroke={TOKEN_LIT} strokeOpacity={0.85} strokeWidth={5} strokeLinecap="round" opacity={g(S.beadOn)} />,
    );
    STOPS.forEach((name, i) => {
      const appear = clamp01(path * 4 - i * 0.7);
      const lit = lits[i];
      screen.push(
        <g key={`st${i}`} opacity={appear}>
          {lit > 0.01 ? <Glow uid={UID} kind="gToken" x={stopX(i)} y={PATH_Y} r={46} opacity={lit} /> : null}
          <circle cx={stopX(i)} cy={PATH_Y} r={13} fill={mix('#1a2232', TOKEN_LIT, lit)} stroke={mix('#5a6478', TOKEN_LIT, lit)} strokeWidth={3} />
        </g>,
        lit > 0.01 ? (
          <g key={`si${i}`} opacity={lit} transform={`translate(${stopX(i)} ${PATH_Y - 112 + 14 * (1 - lit)}) scale(1.55) translate(${-stopX(i)} ${-(PATH_Y - 112)})`}>
            <StopIcon k={i} x={stopX(i)} y={PATH_Y - 112} lit={1} uid={UID} />
          </g>
        ) : null,
        <Label key={`sn${i}`} x={stopX(i)} y={PATH_Y + 64} text={name} size={32} weight={700} color={INK} opacity={lit} />,
      );
    });
    screen.push(<Bead key="bead" uid={UID} x={bx} y={PATH_Y - 1 + bob} r={30} label="143" opacity={g(S.beadOn)} />);
  }

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={320} rx={660} ry={320} />
      <g opacity={group}>
        <Camera {...camS}>{out}</Camera>
      </g>
      {screen}
    </g>
  );
}
export const vizScene = () => scene;
