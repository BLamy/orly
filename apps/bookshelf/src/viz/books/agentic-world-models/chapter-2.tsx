// Agentic World Models, chapter 2: the tape becomes one ribbon of sixteen tokens; a mask sorts them, the agent's tokens
// rise into a spiky river, the environment's sink into a flat one, and both pour into one loss.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_LIT,
  ActionCard,
  BAD,
  CastDefs,
  DIM,
  GLOW,
  GOOD,
  INK,
  Label,
  MASK,
  LossMeter,
  MaskStrip,
  Mark,
  ObsCard,
  REWARD,
  SOFT,
  SupGlow,
  TEAL_LIT,
  Token,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'agentic-world-models-2';

const SEQ = 'AAAOOOAAOOOAAAOO'.split('') as ('A' | 'O')[];
const N = SEQ.length;
const RY = 320; // ribbon centre line
const UP_Y = 200; // upper river
const LO_Y = 440; // lower river
const MASK_Y = 384;
const MET = { x: 1150, y: RY, r: 86 };
const RIVER_X0 = 70;
const RIVER_X1 = 960;

// token centre x and size, from wide (pack 0) to packed beside the meter (pack 1)
const tokX = (i: number, pack: number) => lerp(100 + i * 72, 92 + i * 60, pack);
const tokS = (pack: number) => lerp(64, 54, pack);

// a made-up group of four rollouts of one prompt: rewards 1, 0, 0, 0 → advantages +1.73, -0.58, -0.58, -0.58
const GROUP = [
  { ok: true, adv: 1.73, seq: SEQ },
  { ok: false, adv: -0.58, seq: 'AAOOAAAOOOAAOOOA'.split('') },
  { ok: false, adv: -0.58, seq: 'AOOOAAOOAAAOOAAO'.split('') },
  { ok: false, adv: -0.58, seq: 'AAAOOAAOOOAOOAAA'.split('') },
];
// made-up "how likely it found the token" levels, for the log-prob readout
const LOGP = [0.82, 0.64, 0.9, 0.35, 0.58, 0.72, 0.48, 0.88, 0.4, 0.66, 0.77, 0.55, 0.92, 0.3, 0.69, 0.5];

// the river paths: straight along, then curving into the meter's rim
const upPath = `M${RIVER_X0} ${UP_Y} L${RIVER_X1} ${UP_Y} C${RIVER_X1 + 80} ${UP_Y} ${MET.x - 70} ${UP_Y + 2} ${MET.x - 49} ${MET.y - 70}`;
const loPath = `M${RIVER_X0} ${LO_Y} L${RIVER_X1} ${LO_Y} C${RIVER_X1 + 80} ${LO_Y} ${MET.x - 70} ${LO_Y - 2} ${MET.x - 49} ${MET.y + 70}`;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0 — zoom into the tape; it dissolves into sixteen tokens, two kinds, one stream
  const tape = vis(tl, 'tape', 0, undefined, 0.3);
  const zoom = tl.channel('zoom', 0);
  tl.tween(zoom, 1, { at: voice.on(0, 'Zoom'), dur: 1.9, ease: ease.move });
  const toks = tl.channel('toks', 0);
  tl.tween(toks, 1, { at: voice.on(0, 'trajectory') - 0.3, dur: 1.0, ease: ease.enter });
  const kinds = tl.channel('kinds', 0);
  tl.tween(kinds, 1, { at: voice.on(0, 'two'), dur: 1.2, ease: ease.linear });
  const wave = tl.channel('wave', 0);
  tl.tween(wave, 1, { at: voice.on(0, 'tangled'), dur: 0.8, ease: ease.move });
  tl.tween(wave, 0.35, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const streamLabel = vis(tl, 'streamLabel', voice.on(0, 'one stream'), voice.at(1), 0.5, 0.5);
  const example = vis(tl, 'example', voice.on(0, 'two'), undefined, 0.6);

  // L1 — the agent wrote these, the environment wrote those
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(1, 'generated'), dur: 0.9, ease: ease.move });
  tl.tween(up, 0, { at: voice.at(2), dur: 0.9, ease: ease.move });
  const agentLabel = vis(tl, 'agentLabel', voice.on(1, 'generated'), voice.at(2), 0.5, 0.5);
  const icons = vis(tl, 'icons', voice.on(1, 'words'), voice.at(2), 0.5, 0.5);
  const down = tl.channel('down', 0);
  tl.tween(down, 1, { at: voice.on(1, 'Others'), dur: 0.9, ease: ease.move });
  tl.tween(down, 0, { at: voice.at(2), dur: 0.9, ease: ease.move });
  const envLabel = vis(tl, 'envLabel', voice.on(1, 'read back'), voice.at(2), 0.5, 0.5);

  // L2 — both kinds through one loss
  const pack = tl.channel('pack', 0);
  tl.tween(pack, 1, { at: voice.at(2) + 0.2, dur: 1.2, ease: ease.move });
  const meter = vis(tl, 'meter', voice.on(2, 'one loss') - 0.1, undefined, 0.6);
  const feed = tl.channel('feed', 0);
  tl.tween(feed, 1, { at: voice.on(2, 'through'), dur: 2.4, ease: ease.linear });
  const codeLabel = vis(tl, 'codeLabel', voice.on(2, 'one loss'), voice.at(3) + 0.2, 0.5, 0.5);
  const trick = tl.channel('trick', 0);
  tl.tween(trick, 1, { at: voice.on(2, 'whole trick'), dur: 0.9, ease: ease.draw });
  tl.tween(trick, 0, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.move });

  // L3 — next-token prediction = RL with a flat positive weight
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: voice.on(3, 'ordinary'), dur: 3.6, ease: ease.linear });
  const nextLabel = vis(tl, 'nextLabel', voice.on(3, 'ordinary'), voice.end(3) + 0.15, 0.5, 0.5);
  const rlLabel = vis(tl, 'rlLabel', voice.on(3, 'reinforcement'), voice.end(3) + 0.15, 0.5, 0.5);
  const flatBars = tl.channel('flatBars', 0);
  tl.tween(flatBars, 1, { at: voice.on(3, 'flat'), dur: 1.2, ease: ease.linear });
  tl.tween(flatBars, 0, { at: voice.end(3) + 0.15, dur: 0.5, ease: ease.move });
  const scaleNote = vis(tl, 'scaleNote', voice.on(3, 'mathematically'), voice.end(3) + 0.15, 0.5, 0.5);

  // L4 — two styles become one loss, split by a mask
  const styles = tl.channel('styles', 0);
  tl.tween(styles, 1, { at: voice.on(4, 'two separate'), dur: 0.6, ease: ease.enter });
  tl.tween(styles, 2, { at: voice.on(4, 'one loss'), dur: 0.9, ease: ease.move });
  const mask = tl.channel('mask', 0);
  tl.tween(mask, 1, { at: voice.on(4, 'mask'), dur: 0.8, ease: ease.move });
  const slotsA = tl.channel('slotsA', 0);
  tl.tween(slotsA, 1, { at: voice.on(4, 'which token'), dur: 0.6, ease: ease.move });
  const slotsO = tl.channel('slotsO', 0);
  tl.tween(slotsO, 1, { at: voice.on(4, 'is which') , dur: 0.6, ease: ease.move });
  const maskLabel = vis(tl, 'maskLabel', voice.on(4, 'mask'), voice.at(5) - 0.2, 0.5, 0.5);

  // L5 — actions rise into the GRPO river
  const upRiver = tl.channel('upRiver', 0);
  tl.tween(upRiver, 1, { at: voice.on(5, 'Action'), dur: 1.4, ease: ease.draw });
  const pgLabel = vis(tl, 'pgLabel', voice.on(5, 'policy gradient'), voice.on(5, 'group') - 0.2, 0.5, 0.4);
  const group = tl.channel('group', 0);
  tl.tween(group, 1, { at: voice.on(5, 'group of rollouts'), dur: 1.0, ease: ease.linear });
  tl.tween(group, 0, { at: voice.end(6) + 0.15, dur: 0.5, ease: ease.move });
  const grpo = vis(tl, 'grpo', voice.on(5, 'G R P O'), voice.at(7) + 0.2, 0.5, 0.5);

  // L6 — uneven on purpose: +1.73 against -0.58
  const adv = tl.channel('adv', 0);
  tl.tween(adv, 1, { at: voice.on(6, 'uneven'), dur: 0.9, ease: ease.move });
  const avgLine = vis(tl, 'avgLine', voice.on(6, 'average') - 0.1, voice.end(6) + 0.15, 0.5, 0.5);
  const spiky = tl.channel('spiky', 0);
  tl.tween(spiky, 1, { at: voice.on(6, 'pulses'), dur: 0.9, ease: ease.move });

  // L7 — observations sink into a flat river
  const loRiver = tl.channel('loRiver', 0);
  tl.tween(loRiver, 1, { at: voice.on(7, 'Observation'), dur: 1.4, ease: ease.draw });
  const guess = tl.channel('guess', 0);
  tl.tween(guess, 1, { at: voice.on(7, 'predict'), dur: 1.8, ease: ease.linear });
  const flatPulse = tl.channel('flatPulse', 0);
  tl.tween(flatPulse, 1, { at: voice.on(7, 'constant'), dur: 0.9, ease: ease.move });
  const flatLabel = vis(tl, 'flatLabel', voice.on(7, 'no spikes'), voice.at(8) + 0.2, 0.5, 0.5);

  // L8 — the multiplexer
  const cursor = tl.channel('cursor', 0);
  tl.tween(cursor, 1, { at: voice.on(8, 'multiplexer'), dur: voice.end(8) - voice.on(8, 'multiplexer'), ease: ease.linear });
  const cursorOn = vis(tl, 'cursorOn', voice.on(8, 'multiplexer') - 0.1, voice.end(8) + 0.15, 0.4, 0.5);
  const fA = vis(tl, 'fA', voice.on(8, 'action mask'), voice.end(8) + 0.15, 0.5, 0.5);
  const fO = vis(tl, 'fO', voice.on(8, 'observation mask'), voice.end(8) + 0.15, 0.5, 0.5);

  // L9 — both paths converge into one number; the whole trajectory lights
  const converge = tl.channel('converge', 0);
  tl.tween(converge, 1, { at: voice.on(9, 'converge'), dur: 1.0, ease: ease.move });
  tl.tween(converge, 0, { at: voice.end(9) + 0.2, dur: 0.8, ease: ease.move });
  const oneLoss = vis(tl, 'oneLoss', voice.on(9, 'one number'), voice.end(9) + 0.2, 0.5, 0.5);
  const flash = tl.channel('flash', 0);
  tl.tween(flash, 1, { at: voice.on(9, 'whole trajectory'), dur: 1.2, ease: ease.linear });

  // L10 — no new model; just a mask and some bookkeeping over log probabilities
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(10, 'no new'), dur: 0.5, ease: ease.enter });
  tl.tween(ghost, 2, { at: voice.on(10, 'model') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(ghost, 3, { at: voice.on(10, 'Just') - 0.2, dur: 0.5, ease: ease.move });
  const maskPing = tl.channel('maskPing', 0);
  tl.tween(maskPing, 1, { at: voice.on(10, 'mask'), dur: 1.0, ease: ease.linear });
  const logp = vis(tl, 'logp', voice.on(10, 'log'), voice.at(11) - 0.1, 0.8, 0.5);
  const compute = vis(tl, 'compute', voice.on(10, 'barely'), voice.at(11) - 0.1, 0.5, 0.5);

  // L11 — the final picture
  const dense = tl.channel('dense', 0);
  tl.tween(dense, 1, { at: voice.on(11, 'dense'), dur: 1.0, ease: ease.linear });
  const denseLabel = vis(tl, 'denseLabel', voice.on(11, 'dense'), undefined, 0.5);
  const sparse = tl.channel('sparse', 0);
  tl.tween(sparse, 1, { at: voice.on(11, 'sparse'), dur: 1.0, ease: ease.linear });
  const sparseLabel = vis(tl, 'sparseLabel', voice.on(11, 'sparse'), undefined, 0.5);
  const onePass = tl.channel('onePass', 0);
  tl.tween(onePass, 1, { at: voice.on(11, 'single pass'), dur: 0.6, ease: ease.move });

  return {
    tl,
    ch: {
      life, tape, zoom, toks, kinds, wave, streamLabel, example, up, agentLabel, icons, down, envLabel, pack, meter, feed,
      codeLabel, trick, hop, nextLabel, rlLabel, flatBars, scaleNote, styles, mask, slotsA, slotsO, maskLabel, upRiver,
      pgLabel, group, grpo, adv, avgLine, spiky, loRiver, guess, flatPulse, flatLabel, cursor, cursorOn, fA, fO, converge,
      oneLoss, flash, ghost, maskPing, logp, compute, dense, denseLabel, sparse, sparseLabel, onePass,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

const TAPE = ['A', 'O', 'A', 'O', 'A', 'O', 'A', 'O', 'A'] as const;

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]) as number;
  const t = v.life;
  const S = tokS(v.pack);
  const xs = SEQ.map((_, i) => tokX(i, v.pack));
  const As = SEQ.map((k, i) => (k === 'A' ? i : -1)).filter((i) => i >= 0);
  const Os = SEQ.map((k, i) => (k === 'O' ? i : -1)).filter((i) => i >= 0);

  // where each token sits
  const tokY = (i: number) => {
    const w = (v.wave * 16 + 3) * Math.sin(t * 2.1 - xs[i] * 0.012);
    const k = SEQ[i];
    const lift = k === 'A' ? -95 * v.up : 95 * v.down;
    return RY + w + lift;
  };

  // --- the opening tape (L0) ---------------------------------------------------------------------------------------
  const tapeO = v.tape * (1 - smooth((v.zoom - 0.45) / 0.5));
  const z = lerp(1, 4.2, ease.move(v.zoom));
  const focus = { x: 640 + 4 * 68 - 30, y: RY };

  // --- the next-token hops (L3) --------------------------------------------------------------------------------------
  const hopI = v.hop * (N - 1);

  // --- rivers -------------------------------------------------------------------------------------------------------------
  const riverSpan = RIVER_X1 - RIVER_X0;
  const pulseX = (k: number, speed: number, n: number) => RIVER_X0 + ((((t * speed + (k * riverSpan) / n) % riverSpan) + riverSpan) % riverSpan);
  const conv = 1 + 1.6 * v.converge;

  // --- the multiplexer cursor (L8) ----------------------------------------------------------------------------------------
  const curI = Math.min(N - 1, Math.floor(v.cursor * N));
  const curFrac = v.cursor * N - curI;
  const curX = lerp(xs[curI], xs[Math.min(N - 1, curI + 1)], smooth((curFrac - 0.6) / 0.4));
  const curKind = SEQ[curI];

  // gauge fill: what feeds the meter
  const feedFill = clamp01(v.feed * 1.4) * 0.5;
  const goldFill = Math.max(feedFill, v.upRiver, v.converge);
  const tealFill = Math.max(feedFill, v.loRiver, v.converge);

  const ghostO = v.ghost <= 1 ? v.ghost : v.ghost <= 2 ? 1 : 3 - v.ghost;
  const cross = clamp01(v.ghost - 1);

  return (
    <g>
      <CastDefs uid={UID} />

      {/* the opening tape: nine cards from chapter 1, zoomed into at its end */}
      {tapeO > 0.01 && (
        <g opacity={tapeO} transform={`translate(${focus.x} ${focus.y}) scale(${z}) translate(${-focus.x} ${-focus.y})`}>
          {TAPE.map((k, i) => {
            const x = 640 - 4.5 * 68 + i * 68 + 4;
            return k === 'A' ? (
              <ActionCard key={i} uid={UID} x={x} y={RY - 46} w={60} h={92} lines={[]} />
            ) : (
              <ObsCard key={i} uid={UID} x={x} y={RY - 46} w={60} h={92} marks={3} seed={i} />
            );
          })}
        </g>
      )}

      {/* the stream band behind the ribbon */}
      {v.toks > 0.01 && (
        <path
          d={`M${xs[0] - 50} ${RY} ${xs.map((x) => `L${x} ${RY + (v.wave * 16 + 3) * Math.sin(t * 2.1 - x * 0.012)}`).join(' ')} L${xs[N - 1] + 50} ${RY}`}
          fill="none"
          stroke={SOFT}
          strokeWidth={S * 0.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.07 * v.toks}
        />
      )}

      {/* upper river: GRPO */}
      {v.upRiver > 0.01 && (
        <g>
          <path d={upPath} fill="none" stroke={AMBER_LIT} strokeWidth={16} opacity={0.16} pathLength={1} strokeDasharray={`${v.upRiver} 1`} />
          <path d={upPath} fill="none" stroke={AMBER_LIT} strokeWidth={3.5} opacity={0.95} pathLength={1} strokeDasharray={`${v.upRiver} 1`} />
          {As.map((i) => {
            const u = clamp01(v.upRiver * 1.6 - xs[i] / 1600);
            return <line key={i} x1={xs[i]} y1={tokY(i) - S / 2 - 4} x2={xs[i]} y2={lerp(tokY(i) - S / 2 - 4, UP_Y, u)} stroke={AMBER_LIT} strokeWidth={2} opacity={0.5} />;
          })}
          {v.upRiver > 0.9 &&
            Array.from({ length: 12 }, (_, k) => {
              const x = pulseX(k, 70 * conv, 12);
              const a = GROUP[k % 4].adv;
              const h = lerp(0, a * 18, v.spiky);
              const fade = clamp01((RIVER_X1 - x) / 60) * clamp01((x - RIVER_X0) / 40);
              return (
                <g key={k} opacity={fade}>
                  {Math.abs(h) > 0.5 && <line x1={x} y1={UP_Y} x2={x} y2={UP_Y - h} stroke={a > 0 ? REWARD : AMBER_LIT} strokeWidth={3} />}
                  <circle cx={x} cy={UP_Y - h} r={12} fill={`url(#${UID}-g-gold)`} />
                  <circle cx={x} cy={UP_Y - h} r={6} fill={a > 0 ? REWARD : AMBER_LIT} />
                </g>
              );
            })}
        </g>
      )}

      {/* lower river: supervised */}
      {v.loRiver > 0.01 && (
        <g>
          <path d={loPath} fill="none" stroke={TEAL_LIT} strokeWidth={16} opacity={0.16} pathLength={1} strokeDasharray={`${v.loRiver} 1`} />
          <path d={loPath} fill="none" stroke={TEAL_LIT} strokeWidth={3.5} opacity={0.95} pathLength={1} strokeDasharray={`${v.loRiver} 1`} />
          {Os.map((i) => {
            const u = clamp01(v.loRiver * 1.6 - xs[i] / 1600);
            return <line key={i} x1={xs[i]} y1={tokY(i) + S / 2 + 4} x2={xs[i]} y2={lerp(tokY(i) + S / 2 + 4, LO_Y, u)} stroke={TEAL_LIT} strokeWidth={2} opacity={0.5} />;
          })}
          {v.loRiver > 0.9 &&
            Array.from({ length: 12 }, (_, k) => {
              const x = pulseX(k, 70 * conv, 12);
              const h = 16 * v.flatPulse;
              const fade = clamp01((RIVER_X1 - x) / 60) * clamp01((x - RIVER_X0) / 40);
              return (
                <g key={k} opacity={fade}>
                  {h > 0.5 && <line x1={x} y1={LO_Y} x2={x} y2={LO_Y - h} stroke={TEAL_LIT} strokeWidth={3} />}
                  <circle cx={x} cy={LO_Y - h} r={12} fill={`url(#${UID}-g-cyan)`} />
                  <circle cx={x} cy={LO_Y - h} r={6} fill="#c9fff7" />
                </g>
              );
            })}
        </g>
      )}

      {/* the mask under the ribbon */}
      {v.mask > 0.01 && (
        <g transform={`translate(${(1 - v.mask) * -260} 0)`}>
          <MaskStrip
            xs={xs}
            y={MASK_Y}
            slot={S * 0.8}
            h={lerp(24, 30, bump(v.maskPing))}
            open={SEQ.map((k) => (k === 'A' ? v.slotsA : v.slotsO))}
            tint={SEQ.map((k) => (k === 'A' ? AMBER_LIT : TEAL_LIT))}
            opacity={v.mask}
          />
        </g>
      )}

      {/* supervised glow and score rims on the final picture */}
      {Os.map((i, j) => (
        <SupGlow key={i} x={xs[i] - S / 2} y={tokY(i) - S / 2} w={S} h={S} r={S * 0.2} o={stag(v.dense, j, Os.length, 2) * (0.85 + 0.15 * Math.sin(t * 2 + j))} />
      ))}
      {As.map((i, j) => {
        const u = stag(v.sparse, j, As.length, 2);
        if (u <= 0.01) return null;
        return <circle key={i} cx={xs[i]} cy={tokY(i)} r={S * 0.95} fill={`url(#${UID}-g-gold)`} opacity={u * 0.9} />;
      })}

      {/* the ribbon */}
      {v.toks > 0.01 &&
        SEQ.map((k, i) => {
          const u = stag(v.toks, i, N, 4);
          if (u <= 0.01) return null;
          const grey = 1 - stag(v.kinds, i, N, 4);
          const fl = v.flash > 0 && v.flash < 1 ? bump(v.flash * 1.4 - (i / N) * 0.4) : 0;
          return (
            <g key={i}>
              <Token uid={UID} x={xs[i]} y={tokY(i)} s={S * lerp(1.35, 1, u)} kind={k} grey={grey} opacity={u} />
              {fl > 0.01 && <rect x={xs[i] - S / 2 - 3} y={tokY(i) - S / 2 - 3} width={S + 6} height={S + 6} rx={S * 0.24} fill="none" stroke="#ffffff" strokeWidth={3} opacity={fl} />}
              {v.logp > 0.01 && (
                <rect x={xs[i] - S / 2 + 6} y={tokY(i) + S / 2 - 6 - (S - 12) * LOGP[i] * v.logp} width={S - 12} height={(S - 12) * LOGP[i] * v.logp} rx={4} fill="#ffffff" opacity={0.55} />
              )}
            </g>
          );
        })}

      {/* L3: next-token hops above the ribbon and flat equal bars beneath */}
      {v.hop > 0 && v.nextLabel > 0.01 &&
        SEQ.map((_, i) => {
          if (i >= N - 1) return null;
          const u = clamp01(hopI - i + 1);
          if (u <= 0) return null;
          const x0 = xs[i];
          const x1 = xs[i + 1];
          const y0 = tokY(i) - S / 2 - 4;
          const recent = clamp01(1 - (hopI - i) / 3);
          return (
            <path
              key={i}
              d={`M${x0} ${y0} Q${(x0 + x1) / 2} ${y0 - 36} ${x1} ${y0}`}
              fill="none"
              stroke={GLOW}
              strokeWidth={2.5}
              pathLength={1}
              strokeDasharray={`${clamp01(u)} 1`}
              opacity={v.nextLabel * (0.35 + 0.65 * recent)}
            />
          );
        })}
      {v.flatBars > 0.01 &&
        SEQ.map((_, i) => {
          const u = stag(v.flatBars, i, N, 3);
          const h = 46 * u;
          return <rect key={i} x={xs[i] - S * 0.32} y={462 - h} width={S * 0.64} height={h} rx={4} fill={GLOW} opacity={0.85} />;
        })}
      {v.flatBars > 0.01 && <line x1={xs[0] - S / 2} y1={462} x2={xs[N - 1] + S / 2} y2={462} stroke={DIM} strokeWidth={2} opacity={v.flatBars} />}

      {/* L2: copies of both kinds arc into the one loss */}
      {v.feed > 0 && v.feed < 1 &&
        SEQ.map((k, i) => {
          const u = clamp01((v.feed - (i / N) * 0.5) / 0.5);
          if (u <= 0 || u >= 1) return null;
          const e = ease.move(u);
          const x0 = xs[i];
          const y0 = tokY(i) - S / 2;
          const x1 = MET.x;
          const y1 = MET.y - MET.r * 0.3;
          const cx = (x0 + x1) / 2;
          const cy = 140;
          const px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x1;
          const py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y1;
          return <Token key={i} uid={UID} x={px} y={py} s={22 * (1 - 0.5 * e)} kind={k} opacity={1 - smooth((u - 0.85) / 0.15)} />;
        })}

      {/* L7: the model's guess lands on each observation token */}
      {v.guess > 0 && v.guess < 1 &&
        Os.map((i, j) => {
          const u = clamp01(v.guess * (Os.length + 2) - j) / 1;
          if (u <= 0 || u >= 1) return null;
          const dy = -40 * (1 - ease.move(clamp01(u * 1.5)));
          return (
            <rect key={i} x={xs[i] - S / 2 - 4} y={tokY(i) - S / 2 - 4 + dy} width={S + 8} height={S + 8} rx={S * 0.24} fill="none" stroke={GLOW} strokeWidth={3} strokeDasharray="6 5" opacity={bump(u)} />
          );
        })}

      {/* L8: the multiplexer — a cursor with a two-way switch */}
      {v.cursorOn > 0.01 && (
        <g opacity={v.cursorOn}>
          <rect x={curX - S / 2 - 7} y={RY - S / 2 - 7} width={S + 14} height={S + 14} rx={S * 0.3} fill="none" stroke="#ffffff" strokeWidth={3} />
          <line x1={curX} y1={curKind === 'A' ? RY - S / 2 - 7 : RY + S / 2 + 7} x2={curX} y2={curKind === 'A' ? UP_Y : LO_Y} stroke={curKind === 'A' ? REWARD : GLOW} strokeWidth={5} />
          <circle cx={curX} cy={curKind === 'A' ? UP_Y : LO_Y} r={9} fill={curKind === 'A' ? REWARD : GLOW} />
        </g>
      )}

      {/* the one loss */}
      <LossMeter
        uid={UID}
        x={MET.x}
        y={MET.y}
        r={MET.r}
        gold={goldFill}
        teal={tealFill}
        opacity={v.meter}
        spin={t * 50 * conv}
        label=""
      />
      {v.meter > 0.01 && (
        <g>
          <circle cx={MET.x} cy={MET.y} r={MET.r * 1.6} fill={`url(#${UID}-g-gold)`} opacity={0.6 * v.converge + 0.4 * bump(v.flash)} />
          <text x={MET.x} y={MET.y + 10} textAnchor="middle" fontSize={28 + 4 * v.oneLoss} fontWeight={700} fill={INK} opacity={v.meter * (1 - v.onePass)}>
            one loss
          </text>
          <text x={MET.x} y={MET.y + 10} textAnchor="middle" fontSize={30} fontWeight={700} fill={REWARD} opacity={v.onePass}>
            one pass
          </text>
        </g>
      )}
      {v.trick > 0.01 && (
        <g opacity={clamp01(v.trick * 3)}>
          <circle cx={MET.x} cy={MET.y} r={MET.r + 18} fill="none" stroke={REWARD} strokeWidth={4} pathLength={1} strokeDasharray={`${v.trick} 1`} transform={`rotate(-90 ${MET.x} ${MET.y})`} />
          <path
            d={`M${MET.x + 76} ${MET.y - 100} l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2 Z`}
            fill={REWARD}
            opacity={clamp01(v.trick * 2 - 1)}
          />
        </g>
      )}

      {/* L4: two training styles fold into the one loss */}
      {v.styles > 0.01 && v.styles < 2 && (() => {
        const into = clamp01(v.styles - 1);
        const o = clamp01(v.styles) * (1 - smooth((into - 0.6) / 0.4));
        const e = ease.move(into);
        const pill = (x: number, y: number, w: number, text: string, col: string) => {
          const px = lerp(x, MET.x, e);
          const py = lerp(y, MET.y, e);
          const sc = lerp(1, 0.3, e);
          return (
            <g transform={`translate(${px} ${py}) scale(${sc})`}>
              <rect x={-w / 2} y={-28} width={w} height={56} rx={28} fill="#141a26" stroke={col} strokeWidth={3} />
              <text y={10} textAnchor="middle" fontSize={30} fontWeight={700} fill={col}>
                {text}
              </text>
            </g>
          );
        };
        return (
          <g opacity={o}>
            {pill(420, 170, 120, 'RL', AMBER_LIT)}
            {pill(700, 170, 230, 'supervised', TEAL_LIT)}
          </g>
        );
      })()}

      {/* L5–L6: a made-up group of four rollouts */}
      {v.group > 0.01 && (
        <g>
          <Label x={60} y={48} anchor="start" size={22} color={DIM} weight={500} opacity={v.group}>
            made-up group of 4 rollouts
          </Label>
          {GROUP.map((g, r) => {
            const u = stag(v.group, r, 4, 1);
            if (u <= 0.01) return null;
            const y = 78 + r * 28;
            const zx = 420;
            const bw = g.adv * 60 * v.adv;
            return (
              <g key={r} opacity={u}>
                {g.seq.map((k, i) => (
                  <rect key={i} x={60 + i * 13} y={y - 8} width={11} height={16} rx={3} fill={k === 'A' ? AMBER_LIT : TEAL_LIT} opacity={0.85} />
                ))}
                <Mark x={290} y={y} r={18} ok={g.ok} />
                {v.adv > 0.01 && (
                  <g>
                    <rect x={Math.min(zx, zx + bw)} y={y - 9} width={Math.abs(bw)} height={18} rx={4} fill={g.adv > 0 ? GOOD : BAD} opacity={0.9} />
                    <Label x={540} y={y + 9} anchor="start" size={24} color={g.adv > 0 ? GOOD : BAD} opacity={v.adv}>
                      {g.adv > 0 ? '+1.73: beat the group' : '-0.58'}
                    </Label>
                  </g>
                )}
              </g>
            );
          })}
          <Label x={640} y={142} anchor="start" size={24} color={BAD} opacity={v.adv * v.group}>
            fell short
          </Label>
          {v.avgLine > 0.01 && (
            <g opacity={v.avgLine * v.group}>
              <line x1={420} y1={60} x2={420} y2={172} stroke={SOFT} strokeWidth={2} strokeDasharray="6 6" />
              <Label x={428} y={62} anchor="start" size={20} color={SOFT} weight={500}>
                group average
              </Label>
            </g>
          )}
        </g>
      )}

      {/* labels */}
      <Label x={1228} y={56} anchor="end" size={22} color={DIM} weight={500} opacity={v.example * (1 - v.group)}>
        a made-up example
      </Label>
      <Label x={640} y={196} size={32} color={INK} opacity={v.streamLabel}>
        one stream of tokens
      </Label>
      {v.agentLabel > 0.01 && (
        <g opacity={v.agentLabel}>
          <Label x={xs[0] - 30} y={150} anchor="start" size={30} color={AMBER_LIT}>
            the agent wrote this
          </Label>
          {v.icons > 0.01 && (
            <g opacity={v.icons} transform="translate(430 138) scale(1.35)">
              {/* speech bubble */}
              <path d="M0 -18 h44 a8 8 0 0 1 8 8 v20 a8 8 0 0 1 -8 8 h-26 l-10 9 v-9 h-8 a8 8 0 0 1 -8 -8 v-20 a8 8 0 0 1 8 -8 z" fill="none" stroke={AMBER_LIT} strokeWidth={3} />
              {/* wrench */}
              <g transform="translate(86 0) rotate(-45)">
                <rect x={-4} y={-4} width={8} height={30} rx={3} fill={AMBER_LIT} />
                <path d="M-12 -14 a12 12 0 1 0 24 0 l-6 0 l0 8 l-12 0 l0 -8 z" fill={AMBER_LIT} />
              </g>
            </g>
          )}
        </g>
      )}
      <Label x={xs[0] - 30} y={496} anchor="start" size={30} color={TEAL_LIT} opacity={v.envLabel}>
        the environment wrote this
      </Label>
      <Label x={xs[N - 1] + 70} y={448} anchor="end" size={26} color={SOFT} opacity={v.codeLabel}>
        same loss code for both
      </Label>
      <Label x={640} y={156} size={30} color={GLOW} opacity={v.nextLabel} anchor="end">
        next-token prediction
      </Label>
      <Label x={652} y={156} size={30} color={INK} opacity={v.rlLabel} anchor="start">
        = RL with a flat positive weight
      </Label>
      <Label x={xs[N - 1] + S / 2} y={500} anchor="end" size={22} color={DIM} weight={500} opacity={v.scaleNote}>
        up to a constant scale
      </Label>
      <Label x={xs[0] - S / 2} y={MASK_Y + 52} anchor="start" size={28} color={MASK} opacity={v.maskLabel}>
        a mask: action or observation
      </Label>
      <Label x={60} y={154} anchor="start" size={26} color={AMBER_LIT} opacity={v.pgLabel}>
        policy gradient = reward what scored well
      </Label>
      <Label x={RIVER_X1 - 10} y={UP_Y - 44} anchor="end" size={36} color={AMBER_LIT} weight={800} opacity={v.grpo}>
        GRPO
      </Label>
      <Label x={60} y={LO_Y + 58} anchor="start" size={28} color={TEAL_LIT} opacity={v.flatLabel}>
        flat, always positive
      </Label>
      <Label x={60} y={UP_Y - 46} anchor="start" size={26} color={AMBER_LIT} family={mono} opacity={v.fA}>
        action_mask × GRPO loss
      </Label>
      <Label x={60} y={LO_Y + 58} anchor="start" size={26} color={TEAL_LIT} family={mono} opacity={v.fO}>
        + observation_mask × constant weight
      </Label>

      {/* L10: no second model; log probabilities; barely more compute */}
      {ghostO > 0.01 && (
        <g opacity={ghostO}>
          <circle cx={640} cy={110} r={46} fill="none" stroke={SOFT} strokeWidth={3} strokeDasharray="8 7" />
          <circle cx={640} cy={110} r={26} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="5 6" opacity={0.6} />
          <Label x={706} y={120} anchor="start" size={28} color={SOFT}>
            a second model
          </Label>
          {cross > 0.01 && (
            <path d="M600 70 L680 150 M680 70 L600 150" stroke={BAD} strokeWidth={7} strokeLinecap="round" pathLength={1} strokeDasharray={`${cross} 1`} />
          )}
        </g>
      )}
      <Label x={640} y={150} size={28} color={INK} opacity={v.logp}>
        log prob: how likely it found the token
      </Label>
      <Label x={640} y={98} size={30} color={GOOD} opacity={v.compute}>
        same pass, barely more compute
      </Label>
      <Label x={60} y={UP_Y - 46} anchor="start" size={28} color={AMBER_LIT} opacity={v.sparseLabel}>
        amber: one reward per rollout
      </Label>
      <Label x={60} y={LO_Y + 58} anchor="start" size={28} color={TEAL_LIT} opacity={v.denseLabel}>
        teal: learn from every token
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
