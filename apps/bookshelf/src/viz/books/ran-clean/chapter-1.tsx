// Ran Clean, chapter 1: the agent's program leaves it, threads through the SegmentRevenue sheet and RAN lights; the
// grader finds all 64 requested changes right, then runs 200 regression checks and 24 of them fail on N/A.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  Agent,
  DIM,
  FAIL,
  FONT,
  INK,
  LAMP_NAMES,
  LAMP_R,
  LAMP_X,
  Label,
  Lamp,
  NA_CELLS,
  PASS,
  Ribbon,
  SH,
  SHEET_H,
  SHEET_W,
  Sheet,
  TOUCHED,
  TOUCH_U,
  WALK,
  bump,
  clamp,
  lerp,
  smooth,
  stag,
  typed,
} from './cast';
import type { Cell, CellLook } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'ran-clean-1';
const NX = 1080; // centre of the number column under the lamps
const RIB_PX = 640; // length of the program, in px of its walk
const LY = [120, 208, 296]; // the lamps, spaced to leave room for a line under each
const SUB_X = LAMP_X + LAMP_R + 18;
const SUB_DY = 39;
const GOOD_TEXT = '#b6f5d2';
const BAD_TEXT = '#ffb0a8';

/** the first requested cell the program writes: shown changing value, close up */
const POP: Cell = TOUCHED.find((c) => c.kind === 'req')!;
const NA_RANK = new Map(NA_CELLS.slice().sort((a, b) => a.i - b.i).map((c, k) => [c.i, k]));
const QUESTION = 'How do you know it did the job?';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const sheetIn = tl.channel('sheetIn', 0);
  const agent = tl.channel('agent', 0);
  const agentPulse = tl.channel('agentPulse', 0);
  const bubble = tl.channel('bubble', 0);
  const head = tl.channel('head', 0);
  const retract = tl.channel('retract', 0);
  const flick = tl.channel('flick', 0);
  const pop = tl.channel('pop', 0);
  const lamps = tl.channel('lamps', 0);
  const ran = tl.channel('ran', 0);
  const asked = tl.channel('asked', 0);
  const left = tl.channel('left', 0);
  const pulse = tl.channel('pulse', 0);
  const scan1 = tl.channel('scan1', 0);
  const scanA = tl.channel('scanA', 0);
  const scan2 = tl.channel('scan2', 0);
  const tag = tl.channel('tag', 0);
  const glowP = tl.channel('glowP', 0);
  const glowAmt = tl.channel('glowAmt', 1);
  const ringAmt = tl.channel('ringAmt', 1);
  const n64 = tl.channel('n64', 0);
  const n64g = tl.channel('n64g', 0);
  const n64out = tl.channel('n64out', 0);
  const n200 = tl.channel('n200', 0);
  const cut24 = tl.channel('cut24', 0);
  const n24out = tl.channel('n24out', 0);
  const checksOut = tl.channel('checksOut', 0);
  const flagP = tl.channel('flagP', 0);
  const flagAmt = tl.channel('flagAmt', 1);
  const dim = tl.channel('dim', 0);
  const ask = tl.channel('ask', 0);
  const askOut = tl.channel('askOut', 0);
  const sep = tl.channel('sep', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 646, y: 356, k: 1.018 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — the sheet; the agent, asked to fix it
  tl.tween(sheetIn, 1, { at: 0.1, dur: 2.0, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(0, 'AI agent') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(bubble, 1, { at: voice.on(0, 'AI agent') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(agentPulse, 1, { at: voice.on(0, 'takes steps') - 0.05, dur: 0.9, ease: ease.linear });

  // 1 — the program leaves the agent, runs under the sheet and in at its left edge, writes its cells; the grid
  //     recalculates. 2 — it finishes and RAN lights.
  const makes = voice.on(1, 'makes');
  const fin = voice.on(2, 'finishes');
  const first = TOUCH_U[TOUCHED[0].i];
  tl.set(agentPulse, 0, voice.on(1, 'writes') - 0.06);
  tl.tween(agentPulse, 1, { at: voice.on(1, 'writes') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(bubble, 0, { at: voice.on(1, 'writes'), dur: 0.5, ease: ease.move });
  tl.tween(head, first, { at: voice.on(1, 'writes'), dur: makes - voice.on(1, 'writes'), ease: ease.move });
  tl.tween(head, 1, { at: makes, dur: fin - makes, ease: ease.linear });
  const tPop = makes + ((TOUCH_U[POP.i] - first) / (1 - first)) * (fin - makes);
  tl.tween(pop, 1, { at: tPop - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(flick, 1, { at: voice.on(1, 'recalculates'), dur: 1.0, ease: ease.linear });
  tl.tween(retract, 1, { at: fin, dur: 0.8, ease: ease.move });
  tl.tween(lamps, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(ran, 1, { at: voice.on(2, 'saved'), dur: 0.5, ease: ease.enter });

  // 3 — the grader reads the sheet; the benchmark, one reported run
  tl.tween(scan1, 1, { at: voice.on(3, 'grader'), dur: voice.end(3) - voice.on(3, 'grader'), ease: ease.linear });
  tl.tween(tag, 1, { at: voice.on(3, 'benchmark'), dur: 0.5, ease: ease.enter });
  tl.tween(tag, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(agent, 0, { at: voice.at(4) - 0.4, dur: 0.6, ease: ease.move });

  // 4 — the grader sweeps the 64 requested changes: looked at, counted, all green
  tl.tween(scanA, 1, { at: voice.on(4, 'checks'), dur: voice.on(4, '64') - voice.on(4, 'checks'), ease: ease.linear });
  tl.tween(n64, 1, { at: voice.on(4, '64'), dur: 0.5, ease: ease.enter });
  tl.tween(glowP, 1, { at: voice.on(4, 'got'), dur: 0.8, ease: ease.linear });
  tl.tween(n64g, 1, { at: voice.on(4, 'got'), dur: 0.4, ease: ease.enter });
  tl.tween(asked, 1, { at: voice.on(4, 'right'), dur: 0.5, ease: ease.enter });

  // 5 — 200 regression checks, one outline per cell as the sweep passes; 24 of them fail on N/A
  tl.tween(glowAmt, 0, { at: voice.at(5), dur: 0.7, ease: ease.move });
  tl.tween(ringAmt, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(n64out, 1, { at: voice.at(5) - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(n200, 1, { at: voice.on(5, '200'), dur: 0.45, ease: ease.enter });
  tl.tween(scan2, 1, { at: voice.on(5, '200'), dur: voice.on(5, 'In 24') - voice.on(5, '200') - 0.25, ease: ease.linear });
  tl.set(cut24, 1, voice.on(5, 'In 24'));
  tl.tween(flagP, 1, { at: voice.on(5, 'typed'), dur: 1.0, ease: ease.linear });
  tl.tween(left, 1, { at: voice.on(5, 'N/A'), dur: 0.5, ease: ease.enter });

  // 6 — the question; 24 failed moves under its lamp
  tl.tween(n24out, 1, { at: voice.at(6), dur: 0.9, ease: ease.move });
  tl.tween(dim, 1, { at: voice.at(6) + 0.4, dur: 1.2, ease: ease.move });
  tl.tween(ask, 1, { at: voice.on(6, 'how do you know'), dur: 0.6, ease: ease.linear });
  tl.tween(askOut, 1, { at: voice.at(7) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(dim, 0, { at: voice.at(7) - 0.4, dur: 0.8, ease: ease.move });

  // 7 — a score that only counts the requested changes: the checks and the N/A forgotten, 64 of 64 alone
  tl.tween(glowAmt, 1, { at: voice.on(7, 'requested'), dur: 0.7, ease: ease.enter });
  tl.tween(flagAmt, 0, { at: voice.on(7, 'would'), dur: 0.8, ease: ease.move });
  tl.tween(checksOut, 1, { at: voice.on(7, 'would'), dur: 0.8, ease: ease.move });
  tl.tween(left, 0, { at: voice.on(7, 'would'), dur: 0.6, ease: ease.move });
  tl.tween(ran, 0.15, { at: voice.on(7, 'would'), dur: 0.6, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(7, 'perfect') - 0.1, dur: 0.9, ease: ease.linear });

  // 8 — the N/A cells come back; ran ≠ done
  tl.tween(flagAmt, 1, { at: voice.at(8), dur: 0.8, ease: ease.move });
  tl.tween(glowAmt, 0, { at: voice.at(8), dur: 0.8, ease: ease.move });
  tl.tween(left, 1, { at: voice.at(8) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(ran, 1, { at: voice.at(8) + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(sep, 1, { at: voice.on(8, 'separates'), dur: 1.1, ease: ease.move });

  return { tl, cam, life, sheetIn, agent, agentPulse, bubble, head, retract, flick, pop, lamps, ran, asked, left, pulse, scan1, scanA, scan2, tag, glowP, glowAmt, ringAmt, n64, n64g, n64out, n200, cut24, n24out, checksOut, flagP, flagAmt, dim, ask, askOut, sep };
}
const scene = buildScene();

/** the grader's sweep: a bright line across the sheet with its name on it */
function Scan({ y, op }: { y: number; op: number }) {
  if (op <= 0.001) return null;
  const tx = SH.x0 + SHEET_W - 8;
  return (
    <g opacity={op}>
      <rect x={SH.x0} y={y - 10} width={SHEET_W} height={20} fill={INK} opacity={0.06} />
      <rect x={SH.x0} y={y - 1} width={SHEET_W} height={2} fill={INK} opacity={0.9} />
      <rect x={tx - 84} y={y - 15} width={84} height={30} rx={15} fill="#0d1218" stroke={INK} strokeOpacity={0.7} strokeWidth={1.4} />
      <text x={tx - 42} y={y + 7} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={20} fill={INK}>
        grader
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const sheetIn = s.get(scene.sheetIn);
  const head = s.get(scene.head);
  const retract = s.get(scene.retract);
  const flick = s.get(scene.flick);
  const pop = s.get(scene.pop);
  const scan1 = s.get(scene.scan1);
  const scanA = s.get(scene.scanA);
  const scan2 = s.get(scene.scan2);
  const glowP = s.get(scene.glowP);
  const glowAmt = s.get(scene.glowAmt);
  const ringAmt = s.get(scene.ringAmt);
  const flagP = s.get(scene.flagP);
  const flagAmt = s.get(scene.flagAmt);
  const checksOn = 1 - smooth(s.get(scene.checksOut));

  const dataY = (u: number) => SH.y0 + SH.rh + u * (SHEET_H - SH.rh);
  const scanY1 = dataY(scan1);
  const scanYA = dataY(scanA);
  const scanY2 = dataY(scan2);
  const scanOp = (u: number) => clamp(u * 14) * (1 - clamp((u - 0.93) * 14));

  const look = (c: Cell): CellLook => {
    const L: CellLook = {};
    if (c.order >= 0) L.fill = clamp(((head - TOUCH_U[c.i]) * WALK.len) / 26 + 0.15);
    // recalculation: a wave of light across the grid
    const d = (c.col / SH.cols + c.row / SH.rows) / 2;
    let lit = bump(clamp((flick * 1.5 - d) / 0.5));
    if (scan1 > 0 && scan1 < 1) lit = Math.max(lit, clamp(1 - Math.abs(c.cy - scanY1) / 26) * 0.9);
    L.lit = lit;
    if (c.ask >= 0) {
      const gl = stag(glowP, c.ask, 64, 0.15);
      const seen = scanA > 0 ? clamp((scanYA - c.y) / SH.rh) : 0;
      L.ring = seen * (1 - gl) * ringAmt;
      L.glow = gl * glowAmt;
    }
    // one regression check per cell that should stay as it was, outlined as the sweep reaches it
    if (c.reg >= 0 && scan2 > 0) L.check = clamp((scanY2 - c.y) / SH.rh) * checksOn;
    if (c.kind === 'na') L.flag = stag(flagP, NA_RANK.get(c.i) ?? 0, 24, 0.3) * flagAmt;
    return L;
  };

  // the program: a fixed length of ribbon behind its head, drawn back into the head when it finishes
  const tail = lerp(Math.max(0, head - RIB_PX / WALK.len), head, retract);
  const ribbonOp = 1 - smooth(clamp((retract - 0.6) / 0.4));

  // lamps
  const lampsIn = s.get(scene.lamps);
  const sep = s.get(scene.sep);
  const ys = [LY[0] - 12 * sep, LY[1] + 22 * sep, LY[2] + 22 * sep];
  const onv = [s.get(scene.ran), s.get(scene.asked), s.get(scene.left)];
  const cols = [PASS, PASS, FAIL];
  const pulse = s.get(scene.pulse);

  // numbers
  const n64 = s.get(scene.n64);
  const n64g = s.get(scene.n64g);
  const n64out = s.get(scene.n64out);
  const n200 = s.get(scene.n200);
  const cut24 = s.get(scene.cut24);
  const n24out = s.get(scene.n24out);
  const tagOp = s.get(scene.tag);
  const dim = s.get(scene.dim);
  const ask = s.get(scene.ask);
  const askOut = s.get(scene.askOut);
  const agentOp = s.get(scene.agent);
  const bubble = s.get(scene.bubble);

  /** a big number travelling into the line under its lamp */
  const into = (u: number, x: number, y: number, ly: number) => {
    const e = smooth(u);
    return `translate(${lerp(x, SUB_X + 50, e).toFixed(1)},${lerp(y, ly + SUB_DY - 8, e).toFixed(1)}) scale(${lerp(1, 0.25, e).toFixed(3)})`;
  };
  const bigOp = (u: number) => 1 - smooth(clamp((u - 0.45) / 0.45));
  const subOp = (u: number) => smooth(clamp((u - 0.55) / 0.45));
  const sheen = ((life % 16) / 16) * 1.7 - 0.35;

  // the close-up of one cell changing value as the program writes it
  const popIn = smooth(clamp(pop * 5)) * (1 - smooth(clamp((pop - 0.72) / 0.28)));
  const popBar = smooth(clamp((pop - 0.12) / 0.3));

  return (
    <Camera {...s.get(scene.cam)}>
      <g opacity={sheetIn} transform={`translate(0,${(1 - sheetIn) * 18})`}>
        <Sheet id={ID} look={look} light={sheetIn} sheen={sheen}>
          <Scan y={scanY1} op={scan1 > 0 && scan1 < 1 ? scanOp(scan1) : 0} />
          <Scan y={scanYA} op={scanA > 0 && scanA < 1 ? scanOp(scanA) : 0} />
          <Scan y={scanY2} op={scan2 > 0 && scan2 < 1 ? scanOp(scan2) : 0} />
        </Sheet>
        {dim > 0.01 && <rect x={SH.x0 - 4} y={SH.y0 - 4} width={SHEET_W + 8} height={SHEET_H + 8} rx={8} fill="#05070b" opacity={0.32 * dim} />}
        <Ribbon tr={WALK} head={head} tail={tail} opacity={ribbonOp} />
        {popIn > 0.01 && (
          <g transform={`translate(${POP.cx},${POP.cy}) scale(${(1 + 1.3 * popIn).toFixed(3)})`}>
            <rect x={-SH.cw / 2 - 2} y={-SH.rh / 2 - 2} width={SH.cw + 4} height={SH.rh + 4} rx={4} fill="#2f3b49" stroke={INK} strokeWidth={1.6} opacity={popIn} />
            <rect x={SH.cw / 2 - 6 - 26 * popBar} y={-2.5} width={Math.max(0.1, 26 * popBar)} height={5} rx={2.5} fill="#f2f7fc" opacity={popIn} />
          </g>
        )}
      </g>

      {/* the agent, and what it was asked */}
      <Agent id={ID} opacity={agentOp} pulse={s.get(scene.agentPulse)} life={life} />
      {bubble > 0.01 && (
        <g opacity={bubble * agentOp} transform={`translate(0,${(1 - smooth(bubble)) * 10})`}>
          <path
            d={`M${AGENT.x - 104},${AGENT.y - 116} h208 a14,14 0 0 1 14,14 v28 a14,14 0 0 1 -14,14 h-92 l-12,14 l-12,-14 h-92 a14,14 0 0 1 -14,-14 v-28 a14,14 0 0 1 14,-14 Z`}
            fill="#e8edf2"
            opacity={0.96}
          />
          <text x={AGENT.x} y={AGENT.y - 83} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={26} fill="#10151c">
            fix this sheet
          </text>
          <Label x={AGENT.x} y={AGENT.y - 132} size={20} color={DIM} anchor="middle" weight={500}>
            an example
          </Label>
        </g>
      )}

      {/* the lamps, each with the line under it */}
      {LAMP_NAMES.map((name, k) => (
        <Lamp key={name} id={`${ID}-lamp${k}`} opacity={lampsIn} s={{ on: onv[k], color: cols[k], y: ys[k], text: name, pulse: k === 1 ? pulse : 0, label: 1 }} />
      ))}
      {n64out > 0.01 && (
        <g transform={`translate(${SUB_X},${ys[1] + SUB_DY}) scale(${(1 + 0.25 * bump(pulse)).toFixed(3)})`}>
          <Label x={0} y={0} size={24} weight={700} color={pulse > 0.01 ? PASS : GOOD_TEXT} opacity={subOp(n64out)}>
            64 of 64
          </Label>
        </g>
      )}
      <Label x={SUB_X} y={ys[2] + SUB_DY} size={24} weight={700} color={BAD_TEXT} opacity={subOp(n24out) * clamp(onv[2])}>
        24 failed
      </Label>

      {sep > 0.01 && <line x1={LAMP_X - 20} x2={LAMP_X - 20 + 240 * smooth(sep)} y1={LY[0] + 39} y2={LY[0] + 39} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5} />}

      {/* the benchmark, and how many runs it is */}
      <Label x={1238} y={66} size={24} color={DIM} anchor="end" opacity={tagOp} weight={600}>
        SpreadsheetBench 2 Verified
      </Label>
      <Label x={1238} y={94} size={22} color={DIM} anchor="end" opacity={tagOp} weight={500}>
        one reported run
      </Label>

      {/* 64 of 64, which moves under ASKED FOR */}
      {n64 > 0.01 && bigOp(n64out) > 0.01 && (
        <g transform={into(n64out, NX, 444, ys[1])} opacity={n64 * bigOp(n64out)}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={112} fill={n64g > 0.5 ? PASS : INK} transform={`scale(${0.9 + 0.1 * n64})`}>
            64
          </text>
          <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={32} fill={INK} opacity={n64g}>
            of 64
          </text>
        </g>
      )}

      {/* 200 regression checks; then, cut in, 24 failed */}
      {n200 > 0.01 && cut24 < 0.5 && (
        <g opacity={n200}>
          <text x={NX} y={448} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={104} fill={INK}>
            200
          </text>
          <Label x={NX} y={494} size={30} anchor="middle">
            regression checks
          </Label>
        </g>
      )}
      {cut24 >= 0.5 && (
        <Label x={NX} y={lerp(494, 400, smooth(n24out))} size={28} anchor="middle" opacity={checksOn}>
          200 regression checks
        </Label>
      )}
      {cut24 >= 0.5 && bigOp(n24out) > 0.01 && (
        <g transform={into(n24out, NX, 448, ys[2])} opacity={bigOp(n24out)}>
          <text x={-6} y={0} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={108} fill={FAIL}>
            24
          </text>
          <text x={6} y={0} fontFamily={FONT} fontWeight={600} fontSize={42} fill={INK}>
            failed
          </text>
        </g>
      )}

      {/* the question */}
      {ask > 0 && askOut < 1 && (
        <Label x={640} y={70} size={36} anchor="middle" weight={600} opacity={1 - askOut}>
          {typed(QUESTION, ask)}
        </Label>
      )}

      {/* ran ≠ done */}
      {sep > 0.01 && (
        <g opacity={smooth(clamp(sep * 1.6))} transform={`translate(${NX},${470 - 8 * (1 - sep)})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={60}>
            <tspan fill={PASS}>ran</tspan>
            <tspan fill={INK} dx={14}>≠</tspan>
            <tspan fill={FAIL} dx={14}>done</tspan>
          </text>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
