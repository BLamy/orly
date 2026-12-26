// Sequence Models, chapter 2: a gated cell rides an orange belt through eighteen slots, takes in the clue once and
// keeps 0.95 through sixteen steps of noise, while a plain tanh net fed the same inputs drifts to −0.10.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  CLUE,
  CastDefs,
  Clue,
  INK,
  Label,
  Lock,
  MEM_LIT,
  MemoryDisc,
  NOISE,
  NoiseDot,
  PLAIN,
  SOFT,
  bump,
  clamp01,
  lerp,
  mono,
  smooth,
  stag,
  tanhPath,
  vis,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const UID = 'explained-sequence-models-2';

// ── the real run: an LSTM cell with hand-set gates, and a plain tanh net, on the same eighteen inputs ──
const N = 18;
const sig = (x: number) => 1 / (1 + Math.exp(-x));
const rand = mulberry32(11);
const NOISE_V: number[] = Array.from({ length: N }, () => rand() * 2 - 1);
const MARKS: number[] = Array.from({ length: N }, (_, t) => (t === 1 ? 1 : 0));
/** cell state c_0 … c_18: forget = sigmoid(6) always, input gate opens only for the clue, candidate tanh(3) */
const C: number[] = (() => {
  let c = 0;
  const out = [0];
  for (let t = 0; t < N; t++) {
    c = sig(6) * c + sig(MARKS[t] ? 6 : -6) * Math.tanh(3 * MARKS[t]);
    out.push(c);
  }
  return out;
})();
/** plain net h_0 … h_18: h = tanh(0.9·h + 0.5·x), x = 3 at the clue plus 0.4 × noise */
const H: number[] = (() => {
  let h = 0;
  const out = [0];
  for (let t = 0; t < N; t++) {
    h = Math.tanh(0.9 * h + 0.5 * (0.4 * NOISE_V[t] + (MARKS[t] ? 3 : 0)));
    out.push(h);
  }
  return out;
})();
// the band the red trace wanders over in its last five steps
const BAND_LO = Math.min(...H.slice(N - 4));
const BAND_HI = Math.max(...H.slice(N - 4));

// ── layout ──
const sx = (i: number) => 172 + i * 55; // slot i = 0..17
const INY = 334;
const BELT_Y = 200;
const DOOR_Y = BELT_Y + 60;
const DR = 40;
const PY = 445;
const PA = 50;
const CENTER = (640 - 172) / 55;
const AX = 1196;
const AY0 = 312;
const AA = 160;
const ay = (v: number) => AY0 - v * AA;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 380, y: 330, k: 1.75 }, cameraInterp);
  tl.tween(cam, { x: 430, y: 330, k: 1.6 }, { at: 0, dur: voice.on(0, 'sixteen') - 0.2, ease: ease.linear });
  tl.tween(cam, { x: 650, y: 330, k: 1.12 }, { at: voice.on(0, 'sixteen') - 0.2, dur: 1.6, ease: ease.move });
  const WIDE: CameraState = { x: 652, y: 300, k: 1.07 };
  tl.tween(cam, WIDE, { at: voice.on(1, 'conveyor') - 0.3, dur: 1.4, ease: ease.move });

  // line 0: the task
  const intro = vis(tl, 'intro', 0.05, voice.on(0, 'signed') - 0.5, 0.5, 0.5);
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: voice.on(0, 'breaks'), dur: 0.7, ease: ease.draw });
  const slots = tl.channel('slots', 0);
  tl.tween(slots, 1, { at: 0.05, dur: 2.6, ease: ease.linear });
  const n0 = vis(tl, 'n0', 1.0, undefined, 0.6);
  const clueIn = tl.channel('clueIn', 0);
  tl.tween(clueIn, 1, { at: voice.on(0, 'signed') - 0.1, dur: 0.9, ease: ease.move });
  const clueLbl = vis(tl, 'clueLbl', voice.on(0, 'clue'), voice.on(1, 'conveyor'), 0.5, 0.4);
  tl.tween(clueLbl, 1, { at: voice.on(4, 'marker'), dur: 0.5, ease: ease.enter });
  tl.tween(clueLbl, 0, { at: voice.on(4, 'sixteen'), dur: 0.5, ease: ease.move });
  const noiseIn = tl.channel('noiseIn', 0);
  tl.tween(noiseIn, 1, { at: voice.on(0, 'sixteen'), dur: 1.9, ease: ease.linear });
  const noiseLbl = vis(tl, 'noiseLbl', voice.on(0, 'sixteen'), voice.on(1, 'conveyor'), 0.5, 0.4);
  const ask = vis(tl, 'ask', voice.on(0, 'recall'), voice.on(1, 'conveyor'), 0.5, 0.4);

  // line 1: the belt and its two doors
  const belt = tl.channel('belt', 0);
  tl.tween(belt, 1, { at: voice.on(1, 'conveyor'), dur: 1.1, ease: ease.move });
  const lstm = vis(tl, 'lstm', voice.on(1, 'long'), voice.at(2) - 0.2, 0.6, 0.4);
  const stateLbl = vis(tl, 'stateLbl', voice.on(1, 'cell state'), voice.at(2) - 0.2, 0.5, 0.4);
  const through = tl.channel('through', 0);
  tl.tween(through, 1, { at: voice.on(1, 'straight'), dur: 1.4, ease: ease.move });
  const fDoor = vis(tl, 'fDoor', voice.on(1, 'one'), undefined, 0.5);
  const fLbl = vis(tl, 'fLbl', voice.on(1, 'one'), voice.at(2) + 0.4, 0.5, 0.4);
  const iDoor = vis(tl, 'iDoor', voice.on(1, 'one#2'), undefined, 0.5);
  const iLbl = vis(tl, 'iLbl', voice.on(1, 'one#2'), voice.at(2) - 0.1, 0.5, 0.4);
  const rowO = tl.channel('rowO', 1);
  tl.tween(rowO, 0, { at: voice.at(2) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(rowO, 1, { at: voice.at(4), dur: 0.6, ease: ease.enter });
  tl.tween(rowO, 0, { at: voice.at(7) + 0.1, dur: 0.6, ease: ease.move });

  // line 2: the forget gate up close
  tl.tween(cam, { x: 600, y: 250, k: 1.7 }, { at: voice.at(2) - 0.2, dur: 1.2, ease: ease.move });
  const demoV = tl.channel('demoV', 0);
  tl.tween(demoV, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(demoV, 0, { at: voice.at(3) - 0.3, dur: 0.4, ease: ease.move });
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 9, { at: voice.on(2, 'multiplies'), dur: voice.end(2) - voice.on(2, 'multiplies'), ease: ease.linear });
  const keep = vis(tl, 'keep', voice.on(2, 'ninety'), voice.at(3) - 0.2, 0.5, 0.35);
  const hand = vis(tl, 'hand', voice.on(2, 'This'), voice.at(3) - 0.2, 0.5, 0.35);
  const noTanh = vis(tl, 'noTanh', voice.on(2, 'No'), voice.at(3) - 0.2, 0.5, 0.35);
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(2, 'sits'), dur: 0.5, ease: ease.draw });

  // line 3: the input gate up close
  tl.tween(cam, { x: 640, y: 290, k: 1.6 }, { at: voice.at(3) - 0.2, dur: 1.0, ease: ease.move });
  const dn = tl.channel('dn', 0);
  tl.tween(dn, 3, { at: voice.on(3, 'slammed') - 0.4, dur: 1.8, ease: ease.linear });
  const dc = tl.channel('dc', 0);
  tl.tween(dc, 1, { at: voice.on(3, 'swings') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(demoV, 1, { at: voice.on(3, 'swings') + 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(demoV, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(3, 'swings'), dur: 0.35, ease: ease.move });
  tl.tween(open, 0, { at: voice.on(3, 'Write'), dur: 0.2, ease: ease.move });
  const lock = vis(tl, 'lock', voice.on(3, 'lock'), voice.on(4, 'marker') - 0.3, 0.3, 0.3);
  const shutLbl = vis(tl, 'shutLbl', voice.on(3, 'slammed'), voice.at(4) - 0.1, 0.45, 0.35);
  const openLbl = vis(tl, 'openLbl', voice.on(3, 'swings'), voice.at(4) - 0.1, 0.45, 0.35);
  const lockLbl = vis(tl, 'lockLbl', voice.on(3, 'lock'), voice.at(4) - 0.1, 0.45, 0.35);

  // line 4: the real run along the belt
  tl.tween(cam, WIDE, { at: voice.at(4) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(6, 'identical') - 0.3, dur: 1.2, ease: ease.move });
  const pos = tl.channel('pos', CENTER);
  tl.tween(pos, 0, { at: voice.at(4), dur: 1.3, ease: ease.move });
  tl.tween(pos, 1, { at: voice.on(4, 'marker') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(pos, N - 1, { at: voice.on(4, 'sixteen'), dur: voice.at(5) - voice.on(4, 'sixteen'), ease: ease.linear });
  const cr = tl.channel('cr', 0);
  tl.tween(cr, 1, { at: voice.on(4, 'marker'), dur: 1.4, ease: ease.move });
  tl.tween(cr, 2, { at: voice.on(4, 'jumps') - 0.75, dur: 0.7, ease: ease.move });
  tl.tween(open, 1, { at: voice.on(4, 'opens') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(open, 0, { at: voice.on(4, 'jumps') + 0.05, dur: 0.2, ease: ease.move });
  const jump = tl.channel('jump', 0);
  tl.tween(jump, 1, { at: voice.on(4, 'jumps') - 0.1, dur: 0.45, ease: ease.pop });
  const g99 = vis(tl, 'g99', voice.on(4, 'jumps'), voice.at(6) - 0.2, 0.5, 0.4);
  const counter = vis(tl, 'counter', voice.on(4, 'sixteen'), voice.on(5, 'zero') - 0.1, 0.4, 0.3);

  // line 5: still there
  const g95 = vis(tl, 'g95', voice.on(5, 'zero'), voice.at(7) - 0.2, 0.5, 0.4);
  const later = vis(tl, 'later', voice.on(5, 'Sixteen'), voice.at(7) - 0.2, 0.5, 0.4);
  const still = vis(tl, 'still', voice.on(5, 'memory'), voice.at(6) + 0.3, 0.5, 0.4);
  const pile = tl.channel('pile', 0);
  tl.tween(pile, 1, { at: voice.on(5, 'never') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(pile, 0, { at: voice.at(6) - 0.1, dur: 0.9, ease: ease.move });

  // line 6: the plain net on the same inputs
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(6, 'identical'), dur: 1.0, ease: ease.draw });
  const same = vis(tl, 'same', voice.on(6, 'identical'), voice.at(7) - 0.1, 0.5, 0.4);
  const plain = vis(tl, 'plain', voice.on(6, 'plain'), undefined, 0.5);
  const plainLbl = vis(tl, 'plainLbl', voice.on(6, 'plain'), voice.at(7) - 0.1, 0.5, 0.4);
  const rpos = tl.channel('rpos', 0);
  tl.tween(rpos, 1, { at: voice.on(6, 'marker') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rpos, N - 1, { at: voice.on(6, 'every'), dur: voice.end(6) - voice.on(6, 'every') + 0.2, ease: ease.linear });
  const oneCh = vis(tl, 'oneCh', voice.on(6, 'everything'), voice.at(7) - 0.1, 0.5, 0.4);

  // line 7: one shared axis
  const toAxis = tl.channel('toAxis', 0);
  tl.tween(toAxis, 1, { at: voice.at(7), dur: 1.2, ease: ease.move });
  tl.tween(toAxis, 0, { at: voice.at(8), dur: 1.1, ease: ease.move });
  const axis = vis(tl, 'axis', voice.at(7), voice.at(8), 0.6, 0.5);
  const gLbl = vis(tl, 'gLbl', voice.at(7) + 0.5, voice.at(8), 0.5, 0.4);
  const pLbl = vis(tl, 'pLbl', voice.on(7, 'negative'), voice.at(8), 0.5, 0.4);
  const band = vis(tl, 'band', voice.on(7, 'inside'), voice.at(8), 0.6, 0.4);
  const which = vis(tl, 'which', voice.on(7, 'Ask'), voice.at(8), 0.5, 0.4);

  // line 8: the trick, and the skip
  const vals = vis(tl, 'vals', voice.at(8) + 0.8, undefined, 0.5);
  const ph1 = vis(tl, 'ph1', voice.on(8, 'replace'), undefined, 0.6);
  const ph2 = vis(tl, 'ph2', voice.on(8, 'put'), undefined, 0.6);
  const yr = vis(tl, 'yr', voice.on(8, 'Gated'), undefined, 0.6);
  const arc = tl.channel('arc', 0);
  tl.tween(arc, 1, { at: voice.on(8, 'until'), dur: 1.5, ease: ease.draw });

  return {
    tl, life, cam, intro, crack, slots, n0, clueIn, clueLbl, noiseIn, noiseLbl, ask, belt, lstm, stateLbl, through, fDoor, fLbl,
    iDoor, iLbl, rowO, demoV, squeeze, keep, hand, noTanh, cross, dn, dc, open, lock, shutLbl, openLbl, lockLbl,
    pos, cr, jump, g99, counter, g95, later, still, pile, strip, same, plain, plainLbl, rpos, oneCh,
    toAxis, axis, gLbl, pLbl, band, which, vals, ph1, ph2, yr, arc,
  };
}
const scene = buildScene();

const TANH_ICON = tanhPath(0, 0, 26, 14, 3, 24);

/** where an input sits: its slot, with a faint idle drift */
const restY = (i: number, life: number) => INY + Math.sin(life * 1.4 + i * 1.7) * 2.5;

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const belt = s.get(scene.belt);
  const pos = s.get(scene.pos);
  const rowO = s.get(scene.rowO);
  const open = s.get(scene.open);
  const toAxis = s.get(scene.toAxis);
  const pile = s.get(scene.pile);
  const rpos = s.get(scene.rpos);
  const strip = s.get(scene.strip);
  const noiseIn = s.get(scene.noiseIn);

  const cx = lerp(sx(0), sx(N - 1), pos / (N - 1));
  // the gated cell's value: the demo in lines 2–3, then the real run
  const inRun = s.t >= voice.at(4) - 0.1;
  const gk = Math.min(N - 1, Math.floor(pos + 0.3));
  const runV = pos <= 1.01 ? C[2] * s.get(scene.jump) : lerp(C[gk], C[gk + 1], clamp01((pos - (gk - 0.3)) / 0.3));
  const gv = inRun ? runV : s.get(scene.demoV);
  // the plain net's value along its run
  const rk = Math.min(N - 1, Math.floor(rpos + 0.3));
  const rv = lerp(H[rk], H[rk + 1], smooth(clamp01((rpos - (rk - 0.3)) / 0.3)));
  const rx = lerp(sx(0), sx(N - 1), rpos / (N - 1));

  // positions on the shared axis (line 7)
  const gx = lerp(cx, AX, toAxis);
  const gy = lerp(BELT_Y, ay(C[N]), toAxis);
  const px = lerp(rx, AX, toAxis);
  const py = lerp(PY - rv * PA, ay(H[N]), toAxis);
  const gr = lerp(DR, 28, toAxis);

  const doorW = 30;
  const squeezeU = s.t < voice.at(3) ? bump((s.get(scene.squeeze) % 1) * 1.4) : 0;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-door`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4b5568" />
          <stop offset="1" stopColor="#222937" />
        </linearGradient>
      </defs>

      {/* ── the belt ── */}
      {belt > 0 && (
        <g opacity={Math.min(1, belt * 2)}>
          <rect x={sx(0) - 70} y={BELT_Y - 13} width={(sx(N - 1) - sx(0) + 140) * belt} height={26} rx={13} fill={`url(#${UID}-belt)`} />
          {Array.from({ length: 30 }, (_, i) => {
            const span = sx(N - 1) - sx(0) + 120;
            const x = sx(0) - 60 + ((i * (span / 30) + life * 40) % span);
            if (x > sx(0) - 70 + (span + 20) * belt - 12) return null;
            return <path key={i} d={`M${x},${BELT_Y - 6} l6,6 l-6,6`} fill="none" stroke="#ffe0b8" strokeOpacity={0.55} strokeWidth={2} />;
          })}
          {s.get(scene.through) > 0 && s.get(scene.through) < 1 && (
            <circle cx={lerp(sx(0) - 60, sx(N - 1) + 60, s.get(scene.through))} cy={BELT_Y} r={34} fill={`url(#${UID}-glowMem)`} />
          )}
        </g>
      )}
      <Label x={sx(1)} y={BELT_Y - 26} size={28} color={MEM_LIT} weight={700} o={s.get(scene.stateLbl)}>
        cell state
      </Label>
      <Label x={640} y={86} size={34} color={INK} weight={700} o={s.get(scene.lstm)}>
        LSTM: long short-term memory
      </Label>

      {/* line 0: the net this task breaks */}
      {s.get(scene.intro) > 0 && (
        <g opacity={s.get(scene.intro)}>
          <MemoryDisc uid={UID} x={400} y={210} r={50} v={0.35 + 0.1 * Math.sin(life * 2)} rim={PLAIN} rimW={4} />
          <path
            d="M372,172 L394,204 L382,220 L410,248 L404,262"
            fill="none"
            stroke="#ffd2d2"
            strokeWidth={3.5}
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${s.get(scene.crack)} 1`}
          />
          <Label x={466} y={204} size={20} color={PLAIN} weight={700} anchor="start">
            plain
          </Label>
          <Label x={466} y={230} size={20} color={PLAIN} weight={700} anchor="start">
            recurrent net
          </Label>
        </g>
      )}
      {/* ── the input slots, on a tape ── */}
      {s.get(scene.slots) > 0 && (
        <rect
          x={sx(0) - 34}
          y={INY - 33}
          width={(sx(N - 1) - sx(0) + 68) * Math.min(1, s.get(scene.slots) * 1.4)}
          height={66}
          rx={18}
          fill="#0f141e"
          stroke="#2c3447"
          strokeWidth={1.5}
          opacity={rowO}
        />
      )}
      {Array.from({ length: N }, (_, i) => {
        const u = stag(s.get(scene.slots), i, N, 3);
        if (u <= 0) return null;
        return (
          <rect
            key={i}
            x={sx(i) - 22}
            y={INY - 22}
            width={44}
            height={44}
            rx={10}
            fill="#141a26"
            stroke="#3a4458"
            strokeWidth={1.5}
            opacity={u * rowO}
          />
        );
      })}
      {/* slot 0: faint noise */}
      <NoiseDot uid={UID} x={sx(0)} y={restY(0, life)} r={5} o={s.get(scene.n0) * 0.6 * rowO} />
      {/* the clue */}
      {(() => {
        const u = s.get(scene.clueIn);
        if (u <= 0) return null;
        const c = s.get(scene.cr);
        // in the run: rise to the door (cr 0→1), then through it into the disc (1→2)
        if (inRun && c > 0) {
          const doorX = lerp(sx(0), sx(N - 1), Math.min(pos, 1) / (N - 1));
          const y = c <= 1 ? lerp(INY, DOOR_Y + 26, c) : lerp(DOOR_Y + 26, BELT_Y, c - 1);
          return <Clue uid={UID} x={doorX} y={y} s={18} o={c < 1.7 ? 1 : clamp01((2 - c) / 0.3)} />;
        }
        return <Clue uid={UID} x={sx(1)} y={lerp(INY - 170, INY, ease.pop(u))} s={20} o={Math.min(1, u * 3) * rowO} />;
      })()}
      <Label x={sx(1)} y={inRun ? INY + 60 : INY - 40} size={26} color={CLUE} weight={700} o={s.get(scene.clueLbl) * rowO}>
        clue
      </Label>
      {/* noise dots */}
      {Array.from({ length: N - 2 }, (_, j) => {
        const i = j + 2;
        const u = stag(noiseIn, j, N - 2, 1);
        if (u <= 0) return null;
        let x = sx(i);
        let y = lerp(INY - 120, restY(i, life), ease.enter(u));
        // the gated run: rise to the shut door and bounce back
        const f = pos - (i - 0.6);
        if (inRun && f > 0 && f < 1 && s.t < voice.at(5) + 0.3) {
          y = restY(i, life) - (INY - DOOR_Y - 20) * bump(f);
        }
        // piled outside the shut door
        if (pile > 0) {
          const a = (j / (N - 2)) * Math.PI;
          const hx = sx(N - 1) - 70 + (j % 6) * 15 - 36 + Math.cos(a) * 4;
          const hy = DOOR_Y + 52 - Math.floor(j / 6) * 13;
          const p = smooth(clamp01(pile * 1.3 - (j / (N - 2)) * 0.3));
          x = lerp(x, hx, p);
          y = lerp(y, hy, p);
        }
        return <NoiseDot key={i} uid={UID} x={x} y={y} r={8} o={Math.min(1, u * 2) * rowO} />;
      })}
      <g opacity={s.get(scene.noiseLbl)}>
        <path d={`M${sx(2) - 18},${INY + 34} v10 H${sx(N - 1) + 18} v-10`} fill="none" stroke={NOISE} strokeWidth={2} />
        <Label x={(sx(2) + sx(N - 1)) / 2} y={INY + 80} size={28} color={SOFT}>
          16 steps of noise
        </Label>
      </g>
      <g opacity={s.get(scene.ask)}>
        <Label x={sx(N - 1) + 12} y={INY - 54} size={72} color={CLUE} weight={800} o={0.75 + 0.25 * Math.sin(life * 4)}>
          ?
        </Label>
        <Label x={sx(N - 1) + 40} y={INY + 80} size={28} color={INK} anchor="end" o={1}>
          what was the clue?
        </Label>
      </g>

      {s.get(scene.band) > 0 && (
        <g opacity={s.get(scene.band)}>
          <rect x={AX - 40} y={ay(BAND_HI)} width={80} height={ay(BAND_LO) - ay(BAND_HI)} rx={8} fill={NOISE} fillOpacity={0.28} stroke={NOISE} strokeOpacity={0.6} />
          <Label x={AX - 56} y={ay((BAND_HI + BAND_LO) / 2) - 4} size={26} color={SOFT} anchor="end">
            inside its own noise
          </Label>
        </g>
      )}
      {/* ── the plain net's strip ── */}
      {strip > 0 && (
        <g>
          <line x1={sx(0) - 30} y1={PY} x2={lerp(sx(0) - 30, sx(N - 1) + 30, strip)} y2={PY} stroke={PLAIN} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="6 6" />
          {rpos > 0 && (
            <polyline
              points={[
                `${sx(0) - 30},${PY}`,
                ...Array.from({ length: rk + 1 }, (_, k) => (k < rk ? `${sx(k).toFixed(1)},${(PY - H[k + 1] * PA).toFixed(1)}` : '')).filter(Boolean),
                `${rx.toFixed(1)},${(PY - rv * PA).toFixed(1)}`,
              ].join(' ')}
              fill="none"
              stroke={PLAIN}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}
        </g>
      )}
      {/* inputs dropping straight onto the plain disc */}
      {rpos > 0.2 && toAxis === 0 &&
        (() => {
          const k = Math.floor(rpos + 0.5);
          const drop = clamp01((rpos - (k - 0.5)) / 0.5);
          if (k < 1 || drop >= 1) return null;
          const y = lerp(INY + 20, PY - rv * PA - 10, drop);
          return k === 1 ? (
            <Clue uid={UID} x={sx(1)} y={y} s={14} o={1 - drop * 0.8} glow={0.5} />
          ) : (
            <NoiseDot uid={UID} x={sx(k)} y={y} r={7} o={1 - drop * 0.8} />
          );
        })()}
      <MemoryDisc uid={UID} x={px} y={py} r={lerp(30, 26, toAxis)} v={toAxis > 0 ? H[N] : rv} rim={PLAIN} rimW={3.5} o={s.get(scene.plain)} />
      <Label x={sx(0) - 44} y={PY + 64} size={28} color={PLAIN} weight={700} anchor="start" o={s.get(scene.plainLbl)}>
        plain tanh net
      </Label>
      <Label x={sx(N - 1) + 30} y={PY + 64} size={26} color={SOFT} anchor="end" o={s.get(scene.oneCh)}>
        one channel for everything
      </Label>
      <Label x={640} y={INY - 44} size={26} color={SOFT} o={s.get(scene.same)}>
        same clue, same noise
      </Label>

      {/* ── the gated cell: forget door, input door, disc ── */}
      {belt > 0.3 && (
        <g>
          {/* forget door: a collar on the belt, upstream of the disc */}
          <g opacity={s.get(scene.fDoor) * (1 - toAxis)}>
            <rect x={cx - DR - 30} y={BELT_Y - 34 + squeezeU * 6} width={16} height={68 - squeezeU * 12} rx={6} fill={`url(#${UID}-door)`} stroke={MEM_LIT} strokeWidth={2} />
            <circle cx={cx - DR - 22} cy={BELT_Y - 52} r={13} fill="#1e2534" stroke={MEM_LIT} strokeWidth={2} />
            <path d={`M${cx - DR - 27},${BELT_Y - 57} l10,10 M${cx - DR - 17},${BELT_Y - 57} l-10,10`} stroke={MEM_LIT} strokeWidth={2.5} strokeLinecap="round" />
          </g>
          {/* input door: two slabs under the disc that part to let something in */}
          <g opacity={s.get(scene.iDoor) * (1 - toAxis)}>
            <line x1={cx} y1={DOOR_Y - 4} x2={cx} y2={BELT_Y + DR + 2} stroke={MEM_LIT} strokeWidth={2} strokeOpacity={0.5} />
            <rect x={cx - doorW - open * 22} y={DOOR_Y - 6} width={doorW} height={12} rx={3} fill={`url(#${UID}-door)`} stroke={MEM_LIT} strokeWidth={2} />
            <rect x={cx + open * 22} y={DOOR_Y - 6} width={doorW} height={12} rx={3} fill={`url(#${UID}-door)`} stroke={MEM_LIT} strokeWidth={2} />
            <circle cx={cx + doorW + 22} cy={DOOR_Y} r={13} fill="#1e2534" stroke={MEM_LIT} strokeWidth={2} />
            <path d={`M${cx + doorW + 15},${DOOR_Y} h14 M${cx + doorW + 22},${DOOR_Y - 7} v14`} stroke={MEM_LIT} strokeWidth={2.5} strokeLinecap="round" />
          </g>
          <MemoryDisc uid={UID} x={gx} y={gy} r={gr} v={toAxis > 0 ? C[N] : gv} o={Math.min(1, belt * 2)} glow={0.9 + 0.1 * Math.sin(life * 2)} />
        </g>
      )}
      <Label x={cx - DR - 46} y={BELT_Y - 44} size={28} color={MEM_LIT} weight={700} anchor="end" o={s.get(scene.fLbl)}>
        forget gate: erase
      </Label>
      <Label x={cx + doorW + 46} y={DOOR_Y + 10} size={28} color={MEM_LIT} weight={700} anchor="start" o={s.get(scene.iLbl)}>
        input gate: write
      </Label>

      {/* line 2: forget gate close-up (camera at k 1.7: world sizes × 1.7 on screen) */}
      <g opacity={s.get(scene.keep)}>
        <Label x={cx - 210} y={BELT_Y + 60} size={20} color={INK} weight={700}>
          forget gate: keeps
        </Label>
        <Label x={cx - 210} y={BELT_Y + 102} size={40} color={MEM_LIT} weight={800}>
          99.8%
        </Label>
      </g>
      <Label x={cx - 210} y={BELT_Y + 130} size={14} color={SOFT} o={s.get(scene.hand)}>
        set by hand, like a trained cell
      </Label>
      {s.get(scene.noTanh) > 0 && (
        <g opacity={s.get(scene.noTanh)} transform={`translate(${cx + 30},${BELT_Y - 64})`}>
          <path d={TANH_ICON} fill="none" stroke={SOFT} strokeWidth={3} />
          <line x1={-30} y1={18} x2={lerp(-30, 30, s.get(scene.cross))} y2={lerp(18, -18, s.get(scene.cross))} stroke={PLAIN} strokeWidth={4} strokeLinecap="round" />
          <Label x={42} y={6} size={16} color={INK} anchor="start" weight={700}>
            no tanh on the belt
          </Label>
        </g>
      )}

      {/* line 3: input gate close-up: noise bounces off, the clue gets in, then the lock */}
      {s.get(scene.dn) > 0 && s.t < voice.at(4) &&
        Array.from({ length: 3 }, (_, k) => {
          const f = s.get(scene.dn) - k;
          if (f <= 0 || f > 1.2) return null;
          const x = cx - 40 + k * 24;
          const y = lerp(INY + 20, DOOR_Y + 16, bump(Math.min(1, f)));
          return <NoiseDot key={k} uid={UID} x={x + f * 16} y={y} r={10} o={f < 1 ? 1 : clamp01((1.2 - f) / 0.2)} />;
        })}
      {s.get(scene.dc) > 0 && s.get(scene.dc) < 1 && s.t < voice.at(4) && (
        <Clue uid={UID} x={cx} y={lerp(INY + 30, BELT_Y, s.get(scene.dc))} s={13} o={s.get(scene.dc) < 0.85 ? 1 : (1 - s.get(scene.dc)) / 0.15} />
      )}
      <Lock x={cx} y={DOOR_Y + 22} s={22} color={MEM_LIT} o={s.get(scene.lock)} shut={clamp01(s.get(scene.lock) * 1.5)} />
      <Label x={cx - 60} y={DOOR_Y + 52} size={18} color={NOISE} weight={700} anchor="end" o={s.get(scene.shutLbl)}>
        noise: door shut
      </Label>
      <Label x={cx + 60} y={DOOR_Y + 52} size={18} color={CLUE} weight={700} anchor="start" o={s.get(scene.openLbl)}>
        clue: door opens
      </Label>
      <Label x={cx} y={DOOR_Y + 74} size={18} color={INK} weight={700} o={s.get(scene.lockLbl)}>
        then locked
      </Label>

      {/* line 4–5: the gauges */}
      <g opacity={s.get(scene.g99)}>
        <Label x={sx(0) - 50} y={92} size={30} color={INK} anchor="start">
          clue in:
        </Label>
        <Label x={sx(0) + 64} y={100} size={64} color={MEM_LIT} anchor="start" weight={800}>
          0.99
        </Label>
      </g>
      <Label x={cx} y={BELT_Y - 62} size={28} color={INK} weight={700} font={mono} o={s.get(scene.counter)}>
        {`step ${Math.max(1, Math.min(16, Math.floor(pos) - 1 + (pos % 1 > 0.4 ? 1 : 0)))}`}
      </Label>
      <g opacity={s.get(scene.g95)}>
        <Label x={sx(N - 1) + 50} y={108} size={84} color={MEM_LIT} anchor="end" weight={800}>
          0.95
        </Label>
      </g>
      <Label x={sx(N - 1) - 150} y={98} size={30} color={INK} anchor="end" o={s.get(scene.later)}>
        16 steps later:
      </Label>
      <Label x={640} y={290} size={30} color={MEM_LIT} weight={700} o={s.get(scene.still)}>
        the clue is still there
      </Label>

      {/* line 7: one shared axis */}
      {s.get(scene.axis) > 0 && (
        <g opacity={s.get(scene.axis)}>
          <line x1={AX} y1={ay(1) - 10} x2={AX} y2={ay(-1) + 10} stroke={SOFT} strokeWidth={2} />
          {[1, 0, -1].map((v) => (
            <g key={v}>
              <line x1={AX - 10} y1={ay(v)} x2={AX + 10} y2={ay(v)} stroke={SOFT} strokeWidth={2} />
            </g>
          ))}
          <Label x={AX + 36} y={ay(-1) + 8} size={22} color={SOFT} anchor="start">
            −1
          </Label>
          <Label x={AX + 36} y={ay(0) + 8} size={22} color={SOFT} anchor="start">
            0
          </Label>
        </g>
      )}
      <Label x={AX - 44} y={ay(C[N]) + 10} size={30} color={MEM_LIT} weight={700} anchor="end" o={s.get(scene.gLbl)}>
        gated: 0.95
      </Label>
      <Label x={AX - 56} y={ay(H[N]) + 34} size={30} color={PLAIN} weight={700} anchor="end" o={s.get(scene.pLbl)}>
        plain net: −0.10
      </Label>
      <g opacity={s.get(scene.which)}>
        <Label x={AX} y={ay(H[N]) + 96} size={64} color={PLAIN} weight={800} o={0.8 + 0.2 * Math.sin(life * 4)}>
          ?
        </Label>
        <Label x={AX - 40} y={ay(H[N]) + 82} size={28} color={INK} anchor="end">
          which clue was it?
        </Label>
      </g>

      {/* line 8 */}
      <g opacity={s.get(scene.vals)}>
        <Label x={sx(N - 1) + DR + 6} y={BELT_Y - 30} size={34} color={MEM_LIT} weight={800} anchor="start">
          0.95
        </Label>
        <Label x={sx(N - 1) - 40} y={PY - 34} size={30} color={PLAIN} weight={800} anchor="end">
          −0.10
        </Label>
      </g>
      <Label x={640} y={300} size={34} color={INK} weight={700} o={s.get(scene.ph1)}>
        multiplied chain → additive belt
      </Label>
      <Label x={640} y={356} size={34} color={INK} weight={700} o={s.get(scene.ph2)}>
        learned locks on the doors
      </Label>
      <Label x={sx(0) - 60} y={BELT_Y + 56} size={40} color={MEM_LIT} weight={800} anchor="start" o={s.get(scene.yr)}>
        1997
      </Label>
      {s.get(scene.arc) > 0 && (
        <g>
          <path
            d={`M${sx(N - 1) + 8},${BELT_Y - 44} C${sx(N - 1) - 160},${30} ${sx(0) + 160},${30} ${sx(0) - 40},${BELT_Y - 20}`}
            fill="none"
            stroke={CLUE}
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${s.get(scene.arc)} 1`}
          />
          <Label x={640} y={122} size={32} color={CLUE} weight={700} o={clamp01(s.get(scene.arc) * 2 - 0.6)}>
            2017
          </Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
