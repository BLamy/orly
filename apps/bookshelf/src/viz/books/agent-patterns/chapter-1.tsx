// Agent Patterns, chapter 1: one amber PARENT ring fans a question out to three teal workers, prints every spawn and
// every answer onto its cream tape, goes dark between wakes, is relit by each gold wake, and braids three answers
// into one — ending on the tape, large, every row readable.
import type { ReactElement } from 'react';
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER_INK,
  AMBER_TEXT,
  Bell,
  Card,
  CastDefs,
  Cross,
  DIM,
  Example,
  GOLD,
  INK,
  OPT,
  OPT_INK,
  PESS,
  PESS_INK,
  PRAG,
  PRAG_INK,
  ParentRing,
  RED_TEXT,
  SOFT,
  Spot,
  Struck,
  TEAL_LIT,
  Tape,
  Txt,
  WakePulse,
  Worker,
  blip,
  clamp01,
  lerp,
  mono,
  qbez,
  span,
  stepAt,
  win,
} from './cast';
import type { P, TapeRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'agent-patterns-1';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tThinkers = voice.on(0, 'three thinkers');
const tManager = voice.on(0, 'one manager');
const tFan = voice.on(0, 'fan of workers');
const tWorkersWord = voice.on(0, 'workers');
const tRoles = [voice.on(1, 'optimist'), voice.on(1, 'pessimist'), voice.on(1, 'pragmatist')];
const tSame = voice.on(1, 'same question');
const tDiff = voice.on(1, 'different instructions');
const tWrite = voice.on(2, 'every spawn');
const tSpawnRows = [voice.on(2, 'spawn'), voice.on(2, 'also'), voice.on(2, 'write')];
const tKey = voice.on(2, 'a key');
const tAddr = voice.on(2, "child's address");
const tRole = voice.on(2, 'role');
const tWoken = voice.on(3, 'woken');
const tReturns = voice.on(3, 'returns');
const tDarkWord = voice.on(3, 'dark');
const tNothing = voice.on(4, 'nothing');
const tThread = voice.on(4, 'thread');
const tProcess = voice.on(4, 'process');
const tMemory = voice.on(4, 'memory');
const tStream = voice.on(4, 'plan lives');
const tPessDone = voice.on(5, 'finishes');
const tWake1 = voice.on(5, 'wake');
const tLit1 = voice.on(5, 'lights up');
const tRec1 = voice.on(5, 'records');
const tDark1 = voice.on(5, 'goes dark');
const tTwoMore = voice.on(6, 'two more');
const tLightUp = voice.on(6, 'light up');
const tWriteDown = voice.on(6, 'write it down');
const tDisappear = voice.on(6, 'disappear');
const tAsk = voice.on(7, 'ask again');
const tChecks = voice.on(7, 'checks');
const tExist = voice.on(7, 'children already');
const tSends = voice.on(7, 'sends');
const tTwins = voice.on(7, 'spawning twins');
const tTwinsWord = voice.on(7, 'twins');
const tModel = voice.on(8, 'model runs');
const tSynth = voice.on(8, 'synthesis');
const tPersp = voice.on(8, 'three perspectives');
const tBraid = voice.on(8, 'braided');
const tOneAnswer = voice.on(8, 'one answer');
const tFixed = voice.on(9, 'fixed set');
const tSubject = voice.on(9, 'same subject');
const tParallel = voice.on(9, 'all in parallel');
const tTape = voice.on(9, 'tape');
const tRemember = voice.on(9, 'remember');

// the wakes: optimist and pragmatist land in line 6, in quick succession
const wake2 = { done: tTwoMore + 0.05, go: tTwoMore + 0.25, lit: tTwoMore + 1.05, rec: tTwoMore + 1.35, dark: tTwoMore + 1.75 };
const wake3 = { done: tTwoMore + 2.0, go: tLightUp - 0.95, lit: tLightUp, rec: tWriteDown, dark: tDisappear };
const DONE = [wake2.done, tPessDone, wake3.done]; // optimist, pessimist, pragmatist
const WAKE_GO = [wake2.go, tWake1, wake3.go];
const WAKE_LIT = [wake2.lit, tLit1, wake3.lit];

// ── layout ─────────────────────────────────────────────────────────────────
const RC: P = [640, 318];
const RR = 90;
const WK = { w: 176, h: 90 };
const WPOS: P[] = [
  [310, 178],
  [640, 100],
  [970, 178],
];
const ROLE = ['optimist', 'pessimist', 'pragmatist'];
const ROLE_COL = [OPT, PESS, PRAG];
const ROLE_INK = [OPT_INK, PESS_INK, PRAG_INK];
const CARD_HOME: P = [1010, 318];
const TAPE = { x: 160, w: 960, y: 440, h: 150 };
const TAPE_FIN = { y: 262, h: 328 };
const COLS = [56, 200, 420, 660];
const SPAWN_COLS = [56, 200, 600, 790];

// ── the tape's rows ────────────────────────────────────────────────────────
const ANSWERS = ['“Ship it, we’re ready.”', '“Too risky on a Friday.”', '“Ship, with a rollback.”'];
const ROWS: TapeRow[] = [
  ...[0, 1, 2].map((i) => ({ at: tSpawnRows[i], cells: ['spawn', ROLE[i], '/worker/…', ROLE[i]], cols: SPAWN_COLS, inks: [AMBER_INK, ROLE_INK[i], undefined, ROLE_INK[i]] })),
  { at: tRec1, cells: ['done', 'pessimist', ANSWERS[1]], inks: [AMBER_INK, PESS_INK] },
  { at: wake2.rec, cells: ['done', 'optimist', ANSWERS[0]], inks: [AMBER_INK, OPT_INK] },
  { at: wake3.rec, cells: ['done', 'pragmatist', ANSWERS[2]], inks: [AMBER_INK, PRAG_INK] },
  { at: tOneAnswer + 0.1, cells: ['synth', 'manager', 'one answer'], inks: [AMBER_INK] },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── helpers ────────────────────────────────────────────────────────────────
/** the curve of the fan from the ring's edge to a worker's foot */
function fanCurve(rc: P, rr: number, w: P, wh: number): [P, P, P] {
  const foot: P = [w[0], w[1] + wh / 2];
  const dx = foot[0] - rc[0];
  const dy = foot[1] - rc[1];
  const n = Math.hypot(dx, dy) || 1;
  const edge: P = [rc[0] + (dx / n) * rr, rc[1] + (dy / n) * rr];
  const ctrl: P = Math.abs(dx) < 4 ? [(edge[0] + foot[0]) / 2, (edge[1] + foot[1]) / 2] : [foot[0] * 0.75 + edge[0] * 0.25, edge[1] - 10];
  return [edge, ctrl, foot];
}
function curveLen(c: [P, P, P]): number {
  let L = 0;
  let prev = c[0];
  for (let k = 1; k <= 16; k++) {
    const p = qbez(c[0], c[1], c[2], k / 16);
    L += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return L;
}

/** one coloured strand of the braid, a sine about the centre line, phase-shifted per strand */
function braidPath(x0: number, x1: number, y: number, amp: number, phase: number, k: number, grow: number): string {
  const n = 40;
  const pts: string[] = [];
  const xe = lerp(x0, x1, grow);
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, xe, i / n);
    const u = (x - x0) / 60;
    const yy = y + amp * Math.sin(u * Math.PI + phase + (k * Math.PI * 2) / 3);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${yy.toFixed(1)}`);
  }
  return pts.join(' ');
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const fin = win(T, tTape, 1.5, ease.move);

  // ── the machine's geometry (it settles up and smaller at the end) ──
  const rc: P = [640, lerp(RC[1], 190, fin)];
  const rr = lerp(RR, 56, fin);
  const wScale = lerp(1, 0.8, fin);
  const wpos: P[] = WPOS.map((p) => [p[0], lerp(p[1], 82, fin)]);
  const wh = WK.h * wScale;

  // ── the parent's light ──
  const lit =
    win(T, tManager, 0.7) -
    win(T, tReturns + 0.1, 1.6, ease.move) +
    WAKE_LIT.reduce((a, t, i) => a + win(T, t, 0.45) - win(T, [tDark1, wake2.dark, wake3.dark][i], 0.9, ease.move), 0) +
    win(T, tAsk + 0.2, 0.6) -
    win(T, voice.end(7) + 0.3, 0.9, ease.move) +
    win(T, tModel, 0.6) -
    win(T, voice.at(9) + 0.1, 1.0, ease.move);
  const ringGrow = win(T, tManager, 0.7, ease.pop);
  const ringFlash = WAKE_LIT.reduce((m, t) => Math.max(m, blip(T, t, 0.8)), 0);

  // ── the question card ──
  const cardIn = win(T, 0, 0.5);
  const cardMove = win(T, tManager - 0.12, 0.9, ease.move);
  const cardOut = win(T, tWrite + 1.1, 0.6, ease.move);
  const cardPos: P = [lerp(640, CARD_HOME[0], cardMove), lerp(318, CARD_HOME[1], cardMove) + 3 * Math.sin(T * 1.3)];
  const cardK = lerp(1, 0.78, cardMove);

  // ── workers ──
  const seat = (i: number) => win(T, tThinkers + i * 0.18, 0.5);
  const solid = (i: number) => win(T, tFan + i * 0.12, 0.6, ease.move);
  const lineDraw = (i: number) => win(T, tFan + i * 0.12, 0.9, ease.draw);
  const sendMon = (i: number) => tSends + 0.1 + i * 0.12;
  const working = (i: number) =>
    Math.min(solid(i), 1 - win(T, DONE[i], 0.4)) + Math.min(win(T, sendMon(i) + 0.8, 0.4), 1 - win(T, voice.end(7) + 0.6, 0.5));
  const parallelPulse = span(T, tParallel, voice.end(9) - 0.3, 0.3, 0.6);

  // ── tape ──
  const tapeY = lerp(TAPE.y, TAPE_FIN.y, fin);
  const tapeH = lerp(TAPE.h, TAPE_FIN.h, fin);
  const scroll = 3 * (win(T, tChecks, 0.9, ease.move) - win(T, voice.at(8), 0.9, ease.move));
  const tapeGlow = span(T, tStream + 0.2, voice.end(4) + 1.6, 0.5, 0.6);
  const lens = clamp01((T - (tChecks + 0.6)) / 1.6);
  const lensOn = span(T, tChecks + 0.5, tExist + 1.6, 0.3, 0.4);
  const rows: TapeRow[] = ROWS.map((r, i) => {
    if (i < 3) {
      // the magnifier passes over the three spawn rows (now at slots 0..2 after the scroll)
      const slot = 2 - i; // spawn-pragmatist is the top one once scrolled
      const g = lensOn > 0 ? clamp01((lens * 3 - slot) * 2) * lensOn : 0;
      return { ...r, glow: Math.max(g, tapeGlow) };
    }
    return r;
  });
  const tapeLabelOp = win(T, tStream, 0.4);
  const tapeReveal = win(T, tWrite - 0.25, 0.6, ease.move);
  const lblState = span(T, tWrite + 1.0, tWoken - 0.5, 0.5, 0.4);

  // ── labels on the left (one message at a time) ──
  const L = 250;
  const lbl1 = span(T, tManager + 0.2, tRoles[0] - 0.9, 0.5, 0.5);
  const lblSame = span(T, tSame, tWrite + 0.3, 0.4, 0.5);
  const lblDiff = span(T, tDiff, tWrite + 0.3, 0.4, 0.5);
  const lblWake = span(T, tWoken, voice.at(4) - 0.4, 0.5, 0.4);
  const lblWakeDef = span(T, tWoken + 0.9, voice.at(4) - 0.4, 0.5, 0.4);
  const lblNothing = span(T, tNothing, voice.at(5) - 0.3, 0.5, 0.5);
  const counter = span(T, WAKE_LIT[1], tChecks - 0.2, 0.4, 0.4);
  const counterN = stepAt(T, [[WAKE_LIT[1], 1], [WAKE_LIT[0], 2], [WAKE_LIT[2], 3]], 1);
  const lblFound = span(T, tExist, voice.at(8) + 0.4, 0.4, 0.5);
  const lblTwins = span(T, tTwinsWord, voice.at(8) + 0.4, 0.4, 0.5);
  const lblSynth = span(T, tSynth, voice.at(9) + 0.9, 0.4, 0.5);
  const lblF = [span(T, tFixed, tTape - 0.5, 0.4, 0.4), span(T, tSubject, tTape - 0.5, 0.4, 0.4), span(T, tParallel, tTape - 0.5, 0.4, 0.4)];

  // ── right side ──
  const darkLbl = span(T, tDarkWord - 0.2, voice.at(4) - 0.2, 0.4, 0.4);
  const arrow = span(T, tStream, voice.at(5) + 0.9, 0.7, 0.5);
  const words3 = [span(T, tLightUp, tAsk - 0.4, 0.3, 0.4), span(T, tWriteDown, tAsk - 0.4, 0.3, 0.4), span(T, tDisappear, tAsk - 0.4, 0.3, 0.4)];
  const firstLbl = span(T, tPessDone + 0.4, tTwoMore + 0.8, 0.4, 0.4);
  const monIn = win(T, tAsk, 0.6, ease.move);
  const monOut = win(T, voice.end(7) + 0.7, 0.5, ease.move);
  const twinsIn = win(T, tTwins, 0.5);
  const twinsCross = win(T, tTwinsWord, 0.5);
  const twinsOut = win(T, voice.at(8) + 0.4, 0.5, ease.move);
  const strands = win(T, tPersp, 0.9, ease.draw);
  const strandsOut = win(T, tTape - 0.4, 0.5, ease.move);
  const braid = win(T, tBraid, 1.0, ease.draw);
  const answerCard = win(T, tOneAnswer, 0.5, ease.pop);
  const remember = win(T, tRemember, 0.6);
  const makeUp = span(T, tRec1, D + 1, 0.5, 0.5);

  const phase = T / 1.3;

  return (
    <Camera x={640} y={360} k={1}>
      <CastDefs uid={UID} />
      <Spot uid={UID} x={640} y={300} rx={620} ry={300} />

      {/* ── the fan: lines from the ring to the workers ── */}
      {WPOS.map((_, i) => {
        const d = lineDraw(i);
        if (d <= 0) return null;
        const c = fanCurve(rc, rr * ringGrow, wpos[i], wh);
        const len = curveLen(c);
        const strand = strands * (1 - strandsOut);
        return (
          <g key={i}>
            <path d={`M ${c[0][0]} ${c[0][1]} Q ${c[1][0]} ${c[1][1]} ${c[2][0]} ${c[2][1]}`} fill="none" stroke={TEAL_LIT} strokeOpacity={0.55} strokeWidth={4} strokeDasharray={`${len * d} ${len}`} strokeLinecap="round" />
            {strand > 0.01 && (
              <path d={`M ${c[2][0]} ${c[2][1]} Q ${c[1][0]} ${c[1][1]} ${c[0][0]} ${c[0][1]}`} fill="none" stroke={ROLE_COL[i]} strokeWidth={9} strokeDasharray={`${len * strand} ${len}`} strokeLinecap="round" opacity={1 - strandsOut} />
            )}
          </g>
        );
      })}

      {/* ── the braid out of the ring and the one answer ── */}
      {braid > 0.01 && (1 - strandsOut) > 0.01 && (
        <g opacity={1 - strandsOut}>
          {[0, 1, 2].map((k) => (
            <path key={k} d={braidPath(rc[0] + rr - 4, 960, rc[1], 13, -T * 2.2, k, braid)} fill="none" stroke={ROLE_COL[k]} strokeWidth={8} strokeLinecap="round" />
          ))}
        </g>
      )}
      <Card uid={UID} x={1060} y={rc[1]} w={210} h={72} size={30} scale={answerCard} opacity={answerCard * (1 - strandsOut)}>
        one answer
      </Card>

      {/* ── the parent ── */}
      <ParentRing uid={UID} x={rc[0]} y={rc[1]} r={rr * ringGrow} lit={lit} opacity={ringGrow} breathe={T / 4} flash={ringFlash} />

      {/* ── wakes from finished workers to the ring ── */}
      {[0, 1, 2].map((i) => {
        const u = (T - WAKE_GO[i]) / (WAKE_LIT[i] - WAKE_GO[i]);
        const c = fanCurve(rc, rr, wpos[i], wh);
        return <WakePulse key={i} uid={UID} u={u} at={(v) => qbez(c[2], c[1], c[0], v)} />;
      })}

      {/* ── workers ── */}
      {WPOS.map((_, i) => {
        const [x, y] = wpos[i];
        const sd = solid(i);
        const op = seat(i);
        const roleU = win(T, tRoles[i], 0.4);
        const label = roleU > 0 ? ROLE[i] : 'worker';
        const lop = roleU > 0 ? roleU : sd * (1 - roleU);
        const twin = twinsIn * (1 - twinsOut);
        return (
          <g key={i}>
            <Worker
              uid={UID}
              x={x}
              y={y}
              w={WK.w}
              h={WK.h}
              scale={wScale}
              opacity={op}
              ghost={1 - sd}
              work={Math.max(working(i), parallelPulse)}
              phase={parallelPulse > 0.5 ? T / 1.1 : phase + i * 0.31}
              done={win(T, DONE[i], 0.5)}
              tag={{ color: ROLE_COL[i], u: roleU }}
            />
            <Txt x={x} y={y + 4 * wScale} size={(roleU > 0 ? 27 : 26) * wScale} weight={700} color="#ffffff" opacity={lop * op}>
              {label}
            </Txt>
            {/* the question it holds */}
            {win(T, tSame + 0.15 + i * 0.15 + 0.7, 0.3) > 0.01 && fin < 0.99 && (
              <g opacity={1 - fin} transform={`translate(${x - (WK.w / 2) * wScale + 2} ${y - (WK.h / 2) * wScale + 2}) scale(${win(T, tSame + 0.85 + i * 0.15, 0.4, ease.pop) * wScale * (1 + 0.25 * blip(T, sendMon(i) + 0.8, 0.6) + 0.25 * blip(T, tSubject, 0.7))})`}>
                <circle r={18} fill="#ffffff" stroke="#0c1424" strokeWidth={3} />
                <Txt x={0} y={1} size={22} color="#1d2230" weight={800}>
                  ?
                </Txt>
              </g>
            )}
            <Bell x={x + (WK.w / 2) * wScale - 8} y={y + (WK.h / 2) * wScale - 4} s={win(T, tWoken + i * 0.15, 0.4, ease.pop) * wScale} ring={win(T, tWoken + i * 0.15, 1.2, ease.linear)} opacity={win(T, tWoken + i * 0.15, 0.3)} />
            {twin > 0.01 && (
              <g opacity={twin}>
                <Worker uid={UID} x={x + 92} y={y + 60} w={WK.w} h={WK.h} ghost={1} phase={phase} />
                <Cross x={x + 92} y={y + 60} r={34} u={twinsCross} />
              </g>
            )}
          </g>
        );
      })}

      {/* the copies of the question fly out along the fan */}
      {[0, 1, 2].map((i) => {
        const go = (T - (tSame + 0.15 + i * 0.15)) / 0.75;
        const go2 = (T - sendMon(i)) / 0.8;
        const out: ReactElement[] = [];
        [
          [go, 'Friday?'],
          [go2, 'Monday?'],
        ].forEach(([g, text], k) => {
          const u = g as number;
          if (u <= 0 || u >= 1) return;
          const e = ease.move(u);
          const a: P = CARD_HOME;
          const b: P = [wpos[i][0] - WK.w / 2 + 2, wpos[i][1] - WK.h / 2 + 2];
          const p = qbez(a, [lerp(a[0], b[0], 0.5), Math.min(a[1], b[1]) - 60], b, e);
          out.push(
            <Card key={k} uid={UID} x={p[0]} y={p[1]} w={128} h={44} size={22} opacity={1 - clamp01((u - 0.75) / 0.25)} scale={1 - 0.15 * ease.enter(clamp01((u - 0.7) / 0.3))}>
              {text}
            </Card>,
          );
        });
        return <g key={i}>{out}</g>;
      })}

      {/* "1st" beside the pessimist */}
      <Txt x={wpos[1][0] + 140} y={wpos[1][1]} size={30} color={GOLD} weight={800} opacity={firstLbl}>
        1st
      </Txt>

      {/* ── the question card ── */}
      <Card uid={UID} x={cardPos[0]} y={cardPos[1]} w={520} h={96} size={34} scale={cardK} opacity={cardIn * (1 - cardOut)}>
        Should we ship on Friday?
      </Card>
      <Example x={cardPos[0]} y={cardPos[1] + 76 * cardK} opacity={cardIn * (1 - cardOut)}>
        an example question
      </Example>
      {/* the second question */}
      <Card uid={UID} x={lerp(1380, CARD_HOME[0], monIn)} y={CARD_HOME[1] + 3 * Math.sin(T * 1.3)} w={420} h={76} size={27} opacity={monIn * (1 - monOut)}>
        What if we wait until Monday?
      </Card>
      <Example x={lerp(1380, CARD_HOME[0], monIn)} y={CARD_HOME[1] + 62} opacity={monIn * (1 - monOut)}>
        an example question
      </Example>

      {/* ── the left-hand messages ── */}
      <Txt x={L} y={290} size={34} color={AMBER_TEXT} weight={800} opacity={lbl1}>
        1 manager
      </Txt>
      <Txt x={L} y={338} size={34} color={TEAL_LIT} weight={800} opacity={lbl1 * win(T, tWorkersWord, 0.4)}>
        + 3 workers
      </Txt>
      <Txt x={L} y={290} size={30} color={INK} weight={700} opacity={lblSame}>
        same question
      </Txt>
      <Txt x={L} y={336} size={30} color={INK} weight={700} opacity={lblDiff}>
        different instructions
      </Txt>
      <Txt x={L} y={280} size={30} color={AMBER_TEXT} weight={700} opacity={lblState}>
        state =
      </Txt>
      <Txt x={L} y={320} size={30} color={AMBER_TEXT} weight={700} opacity={lblState}>
        the manager's own notes
      </Txt>
      <Txt x={L} y={262} size={28} color={GOLD} weight={700} opacity={lblWake}>
        wake me when
      </Txt>
      <Txt x={L} y={298} size={28} color={GOLD} weight={700} opacity={lblWake}>
        a child finishes
      </Txt>
      <Txt x={L} y={346} size={22} color={SOFT} weight={500} opacity={lblWakeDef}>
        wake = the platform
      </Txt>
      <Txt x={L} y={374} size={22} color={SOFT} weight={500} opacity={lblWakeDef}>
        calls the manager again
      </Txt>
      <Txt x={L} y={262} size={34} color={INK} weight={800} opacity={lblNothing}>
        nothing running
      </Txt>
      <Struck x={L} y={308} size={26} width={80} strike={win(T, tThread + 0.25, 0.4)} opacity={lblNothing * win(T, tThread - 0.1, 0.3)}>
        thread
      </Struck>
      <Struck x={L} y={344} size={26} width={102} strike={win(T, tProcess + 0.25, 0.4)} opacity={lblNothing * win(T, tProcess - 0.1, 0.3)}>
        process
      </Struck>
      <Struck x={L} y={380} size={26} width={106} strike={win(T, tMemory + 0.2, 0.4)} opacity={lblNothing * win(T, tMemory - 0.1, 0.3)}>
        memory
      </Struck>
      <Txt x={L} y={318} size={36} color={GOLD} weight={800} opacity={counter}>
        {`wake ${counterN} of 3`}
      </Txt>
      <Txt x={L} y={272} size={30} color={INK} weight={700} opacity={lblFound}>
        notes found:
      </Txt>
      <Txt x={L} y={312} size={30} color={INK} weight={700} opacity={lblFound}>
        3 children
      </Txt>
      <Txt x={L} y={364} size={30} color={RED_TEXT} weight={800} opacity={lblTwins}>
        no twins
      </Txt>
      <Txt x={L} y={318} size={36} color={AMBER_TEXT} weight={800} opacity={lblSynth}>
        synthesis
      </Txt>
      {['fixed roles', 'same subject', 'in parallel'].map((w, i) => (
        <Txt key={w} x={L} y={270 + i * 46} size={30} color={INK} weight={700} opacity={lblF[i]}>
          {w}
        </Txt>
      ))}

      {/* ── right-hand words ── */}
      <Txt x={rc[0] + rr + 30} y={rc[1]} size={32} color={DIM} weight={700} anchor="start" opacity={darkLbl}>
        dark
      </Txt>
      {['light up', 'write it down', 'disappear'].map((w, i) => (
        <Txt key={w} x={rc[0] + rr + 40} y={rc[1] - 50 + i * 50} size={30} color={[AMBER_TEXT, INK, DIM][i]} weight={700} anchor="start" opacity={words3[i]}>
          {w}
        </Txt>
      ))}
      {arrow > 0.01 && (
        <g opacity={arrow}>
          <path d={`M ${rc[0] + rr + 8} ${rc[1] + 20} Q ${880} ${rc[1] + 20} ${900} ${TAPE.y - 18}`} fill="none" stroke={AMBER_TEXT} strokeWidth={5} strokeDasharray={`${300 * win(T, tStream, 0.7, ease.draw)} 400`} strokeLinecap="round" />
          <path d={`M ${888} ${TAPE.y - 34} L ${900} ${TAPE.y - 14} L ${914} ${TAPE.y - 32}`} fill="none" stroke={AMBER_TEXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={win(T, tStream + 0.5, 0.3)} />
          <Txt x={940} y={rc[1] + 40} size={30} color={AMBER_TEXT} weight={800} anchor="start">
            the plan is here
          </Txt>
        </g>
      )}

      {/* ── the tape ── */}
      <Tape uid={UID} T={T} x={TAPE.x} y={tapeY} w={TAPE.w} h={tapeH} rows={rows} cols={COLS} rowH={44} size={24} scroll={scroll} label="stream = the tape" labelOp={tapeLabelOp} reveal={tapeReveal} />
      {/* column names while the spawn rows are new */}
      {[
        ['key', tKey, SPAWN_COLS[1]],
        ['address', tAddr, SPAWN_COLS[2]],
        ['role', tRole, SPAWN_COLS[3]],
      ].map(([w, t, cx]) => (
        <Txt key={w as string} x={TAPE.x + (cx as number)} y={TAPE.y - 30} size={24} color={AMBER_TEXT} weight={700} anchor="start" font={mono} opacity={span(T, t as number, voice.at(3) + 1.4, 0.3, 0.5)}>
          {w as string}
        </Txt>
      ))}
      <Example x={TAPE.x + TAPE.w} y={tapeY - 30} anchor="end" opacity={makeUp}>
        made-up answers
      </Example>

      {/* the magnifier reading the notes */}
      {lensOn > 0.01 && (
        <g opacity={lensOn} transform={`translate(${TAPE.x + TAPE.w - 120} ${TAPE.y + 14 + 20 + lens * 2 * 44})`}>
          <circle r={30} fill="rgba(255,255,255,0.18)" stroke="#1d2230" strokeWidth={5} />
          <line x1={22} y1={22} x2={44} y2={44} stroke="#1d2230" strokeWidth={8} strokeLinecap="round" />
        </g>
      )}

      <Txt x={1000} y={rc[1]} size={34} color={AMBER_TEXT} weight={800} opacity={remember}>
        remember the tape
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
