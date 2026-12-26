// Agent CODEOWNERS, chapter 5: a merge gate with two locks, code owner approval and the one stable check. A roster of
// agents grows behind the check without the ruleset changing, and the gate opens only when both locks are satisfied.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AgentBadge,
  BLUE,
  BLUE_HI,
  CastDefs,
  CheckPill,
  Chip,
  Cross,
  DIM,
  Example,
  GREEN,
  GREY,
  Halo,
  INK,
  NIGHT,
  Padlock,
  PersonIcon,
  RED,
  RobotIcon,
  T,
  TEAL,
  TEAL_HI,
  Tick,
  Wire,
  agentBadgeWidth,
  checkPillWidth,
  clamp,
  lerp,
  mix,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'agent-codeowners-5';

// ───────────── layout ─────────────
const GATE_Y0 = 132;
const GATE_Y1 = 480;
const LOCK_Y = 238;
const LOCK_S = 92;
const LABEL_Y = 336;
const BOX_Y = 404;
const PILL_FS = 22;
const SWAP_Y = 368;
const ARROW_Y = 446;
const PILL_W = checkPillWidth(PILL_FS);
const ROSTER_X = 730;
const rosterY = (k: number) => 172 + k * 62;
const ROSTER = ['database review', 'package file reviewer', 'foobar review'];

function gateGeom(side: number) {
  const x0 = lerp(140, 60, side);
  const x1 = lerp(1140, 662, side);
  const seam = (x0 + x1) / 2;
  return { x0, x1, seam, lx: (x0 + seam) / 2, rx: (seam + x1) / 2 };
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const gate = tl.channel('gate', 0);
  const sign = tl.channel('sign', 0);
  const signSub = tl.channel('signSub', 0);
  const checkLock = tl.channel('checkLock', 0);
  const pillGlow = tl.channel('pillGlow', 0);
  const lintel = tl.channel('lintel', 0);
  const human = tl.channel('human', 0);
  const humanAsks = tl.channel('humanAsks', 0);
  const notThese = tl.channel('notThese', 0);
  const struck = tl.channel('struck', 0);
  const passFail = tl.channel('passFail', 0);
  const humanLock = tl.channel('humanLock', 0);
  const boxes = tl.channel('boxes', 0);
  const and = tl.channel('and', 0);
  const swap = tl.channel('swap', 0);
  const swapX = tl.channel('swapX', 0);
  const side = tl.channel('side', 0);
  const roster = tl.channel('roster', 0); // 0..4
  const bracket = tl.channel('bracket', 0);
  const terra = tl.channel('terra', 0);
  const unchanged = tl.channel('unchanged', 0);
  const split = tl.channel('split', 0);
  const checkSide = tl.channel('checkSide', 0);
  const fixIn = tl.channel('fixIn', 0);
  const rerun = tl.channel('rerun', 0);
  const green = tl.channel('green', 0);
  const reviewSide = tl.channel('reviewSide', 0);
  const dismiss = tl.channel('dismiss', 0);
  const tickH = tl.channel('tickH', 0);
  const tickC = tl.channel('tickC', 0);
  const open = tl.channel('open', 0);
  const inset = tl.channel('inset', 0);
  const rosterBack = tl.channel('rosterBack', 0);
  const w1 = tl.channel('w1', 0);
  const w2 = tl.channel('w2', 0);
  const w3 = tl.channel('w3', 0);

  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — the ruleset requires exactly one check.
  tl.tween(gate, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(sign, 1, { at: voice.on(0, 'branch ruleset') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(signSub, 1, { at: voice.on(0, 'requires') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(checkLock, 1, { at: voice.on(0, 'one check') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lintel, 1, { at: voice.on(0, 'merge') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pillGlow, 1, { at: voice.on(0, 'agent code review') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(pillGlow, 0, { at: voice.end(0) + 0.1, dur: 0.6, ease: ease.move });

  // 1 — not a human reviewer: no approve, no request changes; only pass or fail.
  tl.tween(human, 1, { at: voice.on(1, 'human reviewer') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(humanAsks, 1, { at: voice.on(1, 'approving') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(notThese, 1, { at: voice.on(1, 'approving') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(struck, 1, { at: voice.on(1, 'requesting changes') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(passFail, 1, { at: voice.on(1, 'pass') - 0.1, dur: 0.5, ease: ease.pop });

  // 2 — two separate requirements, both required.
  const t2 = voice.at(2);
  tl.tween(humanAsks, 0, { at: t2 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(notThese, 0, { at: t2 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(passFail, 0, { at: t2 - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(humanLock, 1, { at: voice.on(2, 'Human code owner') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(boxes, 1, { at: voice.on(2, 'separate') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(and, 1, { at: voice.on(2, 'Both') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(swap, 1, { at: voice.on(2, 'one never') - 0.1, dur: 0.7, ease: ease.draw });
  tl.tween(swapX, 1, { at: voice.on(2, 'substitutes') - 0.1, dur: 0.5, ease: ease.enter });

  // 3 — the gate moves aside; a roster of agents runs under the one name.
  const t3 = voice.at(3);
  tl.tween(and, 0, { at: t3 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(swap, 0, { at: t3 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(swapX, 0, { at: t3 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(side, 1, { at: t3, dur: 1.1, ease: ease.move });
  tl.tween(bracket, 1, { at: voice.on(3, 'whole roster') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(roster, 1, { at: voice.on(3, 'database review') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(roster, 2, { at: voice.on(3, 'package') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(roster, 3, { at: voice.on(3, 'foobar') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(roster, 4, { at: voice.on(3, 'and more') - 0.1, dur: 0.6, ease: ease.enter });

  // 4 — a terraform reviewer joins; the ruleset is unchanged.
  tl.tween(terra, 1, { at: voice.on(4, 'terraform') - 0.1, dur: voice.on(4, 'joins') - voice.on(4, 'terraform') + 0.3, ease: ease.move });
  tl.tween(unchanged, 1, { at: voice.on(4, 'never has to change') - 0.1, dur: 0.5, ease: ease.pop });

  // 5 — a status check simply reruns; a review stays until someone dismisses it.
  const t5 = voice.at(5);
  tl.tween(split, 1, { at: t5 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(checkSide, 1, { at: voice.on(5, 'status check') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fixIn, 1, { at: voice.on(5, 'a fix') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rerun, 1, { at: voice.on(5, 'reruns') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(green, 1, { at: voice.on(5, 'reruns') + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(reviewSide, 1, { at: voice.on(5, 'permanent') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(dismiss, 1, { at: voice.on(5, 'someone') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — both satisfied: the merge opens. Neither alone is enough.
  const t6 = voice.at(6);
  tl.tween(split, 0, { at: t6 - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(tickH, 1, { at: voice.on(6, 'human owner') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(tickC, 1, { at: voice.on(6, 'the check') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(open, 1, { at: voice.on(6, 'merge opens') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(inset, 1, { at: voice.on(6, 'Neither') - 0.1, dur: 0.6, ease: ease.enter });

  // 7 — one stable check, on top of human review, a growing roster.
  const t7 = voice.at(7);
  tl.tween(inset, 0, { at: t7 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(sign, 0, { at: t7 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(rosterBack, 1, { at: t7 + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(w1, 1, { at: voice.on(7, 'One stable') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(7, 'additive') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(w3, 1, { at: voice.on(7, 'keep growing') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, gate, sign, signSub, checkLock, pillGlow, lintel, human, humanAsks, notThese, struck, passFail,
    humanLock, boxes, and, swap, swapX, side, roster, bracket, terra, unchanged, split, checkSide, fixIn, rerun, green,
    reviewSide, dismiss, tickH, tickC, open, inset, rosterBack, w1, w2, w3,
  };
}
const scene = buildScene();

/** A big padlock with an emblem in its body. */
function BigLock({ x, y, s, color, emblem, shut, o = 1 }: { x: number; y: number; s: number; color: string; emblem: 'person' | 'robot'; shut: number; o?: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={s * 0.75} fill={color} opacity={0.1} />
      <Padlock x={x} y={y - s * 0.1} s={s} shut={shut} color={color} />
      {emblem === 'person' ? <PersonIcon x={x} y={y + s * 0.16} s={s * 0.34} color={NIGHT} /> : <RobotIcon x={x} y={y + s * 0.17} s={s * 0.34} color={NIGHT} eye={color} />}
    </g>
  );
}

function TickBox({ x, y, u, tick }: { x: number; y: number; u: number; tick: number }) {
  if (u <= 0.01) return null;
  return (
    <g opacity={u}>
      <rect x={x - 19} y={y - 19} width={38} height={38} rx={8} fill={mix('#141a24', '#123222', tick)} stroke={mix(GREY, GREEN, tick)} strokeWidth={3} />
      <Tick x={x} y={y} s={26} color={GREEN} u={tick} w={5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const gate = s.get(scene.gate);
  const sign = s.get(scene.sign);
  const signSub = s.get(scene.signSub);
  const checkLock = s.get(scene.checkLock);
  const pillGlow = s.get(scene.pillGlow);
  const lintel = s.get(scene.lintel);
  const human = smooth(s.get(scene.human));
  const humanAsks = s.get(scene.humanAsks);
  const notThese = s.get(scene.notThese);
  const struck = s.get(scene.struck);
  const passFail = s.get(scene.passFail);
  const humanLock = smooth(s.get(scene.humanLock));
  const boxes = s.get(scene.boxes);
  const and = s.get(scene.and);
  const swap = s.get(scene.swap);
  const swapX = s.get(scene.swapX);
  const side = smooth(s.get(scene.side));
  const roster = s.get(scene.roster);
  const bracket = s.get(scene.bracket);
  const terra = s.get(scene.terra);
  const unchanged = s.get(scene.unchanged);
  const split = smooth(s.get(scene.split));
  const checkSide = s.get(scene.checkSide);
  const fixIn = smooth(s.get(scene.fixIn));
  const rerun = s.get(scene.rerun);
  const green = s.get(scene.green);
  const reviewSide = s.get(scene.reviewSide);
  const dismiss = s.get(scene.dismiss);
  const tickH = s.get(scene.tickH);
  const tickC = s.get(scene.tickC);
  const open = smooth(s.get(scene.open));
  const inset = s.get(scene.inset);
  const rosterBack = smooth(s.get(scene.rosterBack));
  const w1 = s.get(scene.w1);
  const w2 = s.get(scene.w2);
  const w3 = s.get(scene.w3);

  const breathe = Math.sin(t * 1.3);
  const G = gateGeom(side);
  const mainO = 1 - split;
  const leafW = (G.x1 - G.x0) / 2 - 14;
  const slide = open * leafW * 0.42;
  // roster: shown in lines 3–4, gone for the comparison and the opening, back at the end
  const rosterO = (1 - split) * (1 - clamp(open * 3)) + rosterBack;
  const terraY = lerp(rosterY(4), rosterY(3), rosterBack);
  const moreO = 1 - rosterBack;
  const pillX = G.rx - PILL_W / 2;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* ───────── the merge gate ───────── */}
      {mainO > 0.01 && gate > 0.01 && (
        <g opacity={gate * mainO}>
          {/* the opening behind the doors */}
          <rect x={G.x0 + 14} y={GATE_Y0 + 14} width={G.x1 - G.x0 - 28} height={GATE_Y1 - GATE_Y0 - 28} rx={10} fill="#07140d" />
          {open > 0.01 && (
            <g opacity={open}>
              <Halo id={ID} tone="green" x={G.seam} y={(GATE_Y0 + GATE_Y1) / 2} rx={slide * 1.8 + 40} ry={170} o={0.9 + 0.1 * breathe} />
              <path d={`M${G.seam - 46},${ARROW_Y} H${G.seam + 20} M${G.seam + 4},${ARROW_Y - 20} L${G.seam + 30},${ARROW_Y} L${G.seam + 4},${ARROW_Y + 20}`} fill="none" stroke={GREEN} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {/* two leaves, with planks, clipped to the opening */}
          <clipPath id={`${ID}-gate`}>
            <rect x={G.x0 + 7} y={GATE_Y0 + 7} width={G.x1 - G.x0 - 14} height={GATE_Y1 - GATE_Y0 - 14} rx={12} />
          </clipPath>
          <g clipPath={`url(#${ID}-gate)`}>
          {[0, 1].map((k) => {
            const lx = k === 0 ? G.x0 + 14 - slide : G.seam + 0 + slide;
            return (
              <g key={k}>
                <rect x={lx} y={GATE_Y0 + 14} width={leafW} height={GATE_Y1 - GATE_Y0 - 28} rx={6} fill={`url(#${ID}-slate)`} stroke="#4a5568" strokeWidth={2} />
                {Array.from({ length: 5 }, (_, j) => (
                  <line key={j} x1={lx + ((j + 1) * leafW) / 6} x2={lx + ((j + 1) * leafW) / 6} y1={GATE_Y0 + 24} y2={GATE_Y1 - 24} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={2} />
                ))}
                <rect x={lx} y={GATE_Y0 + 60} width={leafW} height={8} fill="#5a6474" opacity={0.5} />
                <rect x={lx} y={GATE_Y1 - 76} width={leafW} height={8} fill="#5a6474" opacity={0.5} />
              </g>
            );
          })}
          </g>
          {/* the frame, drawn over the leaves' outer edges */}
          <rect x={G.x0} y={GATE_Y0} width={G.x1 - G.x0} height={GATE_Y1 - GATE_Y0} rx={18} fill="none" stroke="#6b7587" strokeWidth={14} />
          <rect x={G.x0 - 7} y={GATE_Y0 - 7} width={G.x1 - G.x0 + 14} height={GATE_Y1 - GATE_Y0 + 14} rx={22} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={2} />
          <rect x={G.seam - 60} y={GATE_Y0 - 22} width={120} height={44} rx={12} fill="#141a24" stroke={mix('#6b7587', GREEN, open)} strokeWidth={3} opacity={lintel} />
          <T x={G.seam} y={GATE_Y0} size={28} anchor="middle" weight={800} color={mix(INK, GREEN, open)} o={lintel}>
            merge
          </T>
        </g>
      )}

      {/* ───────── the ruleset sign ───────── */}
      {sign > 0.01 && mainO > 0.01 && (
        <g opacity={clamp(sign * 2) * mainO} transform={`translate(${G.seam}, 62)`}>
          <rect x={-200} y={-30} width={400} height={50} rx={10} fill="#141a24" stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          <T x={0} y={-6} size={24} anchor="middle" weight={750} color={INK}>
            {signSub > 0.5 ? 'branch ruleset: requires 1 check' : 'branch ruleset'}
          </T>
          {unchanged > 0.01 && (
            <g transform={`translate(214, -6) scale(${0.7 + 0.3 * Math.min(1, unchanged)})`}>
              <Chip x={0} y={0} text="unchanged" color={GREEN} fill="#123222" size={22} o={clamp(unchanged * 2)} />
            </g>
          )}
        </g>
      )}

      {/* ───────── the two locks ───────── */}
      {mainO > 0.01 && (
        <g opacity={mainO}>
          {/* human: first a reviewer arriving, then the code owner lock */}
          {human > 0.01 && (
            <g opacity={clamp(human * 2)}>
              {humanLock < 0.99 && (
                <g opacity={1 - humanLock} transform={`translate(${(1 - human) * -260}, 0)`}>
                  <circle cx={G.lx} cy={LOCK_Y} r={52} fill={BLUE} stroke={BLUE_HI} strokeWidth={3} />
                  <PersonIcon x={G.lx} y={LOCK_Y + 4} s={70} color={INK} />
                  <T x={G.lx} y={LABEL_Y - 10} size={26} anchor="middle" weight={700} color={BLUE_HI}>
                    human reviewer
                  </T>
                </g>
              )}
              <BigLock x={G.lx} y={LOCK_Y} s={LOCK_S} color={mix(BLUE, GREEN, tickH)} emblem="person" shut={1 - open} o={humanLock} />
              <T x={G.lx} y={LABEL_Y} size={26} anchor="middle" weight={750} color={mix(BLUE_HI, GREEN, tickH)} o={humanLock}>
                code owner approval
              </T>
              <TickBox x={G.lx} y={BOX_Y} u={boxes} tick={tickH} />
            </g>
          )}
          {/* the check */}
          {checkLock > 0.01 && (
            <g opacity={clamp(checkLock * 2)} transform={`translate(${G.rx}, ${LOCK_Y}) scale(${0.7 + 0.3 * Math.min(1, checkLock)}) translate(${-G.rx}, ${-LOCK_Y})`}>
              <BigLock x={G.rx} y={LOCK_Y} s={LOCK_S} color={mix(TEAL, GREEN, tickC)} emblem="robot" shut={1 - open} />
              {pillGlow > 0.01 && <Halo id={ID} tone="teal" x={G.rx} y={LABEL_Y} rx={240} ry={60} o={pillGlow} />}
              <CheckPill id={ID} x={pillX} y={LABEL_Y} size={PILL_FS} pass={tickC} />
              <TickBox x={G.rx} y={BOX_Y} u={boxes} tick={tickC} />
            </g>
          )}
          {/* line 1: what each one can say */}
          {humanAsks > 0.01 && (
            <g opacity={humanAsks}>
              <Chip x={G.lx - 12} y={BOX_Y} text="approve" color={BLUE_HI} size={22} anchor="end" />
              <Chip x={G.lx + 12} y={BOX_Y} text="request changes" color={BLUE_HI} size={22} />
            </g>
          )}
          {void notThese}{void struck}
          {passFail > 0.01 && (
            <g opacity={passFail} transform={`translate(0, ${(1 - Math.min(1, passFail)) * 16})`}>
              <Chip x={G.rx - 12} y={BOX_Y} text="pass" color={GREEN} size={24} anchor="end" />
              <Chip x={G.rx + 12} y={BOX_Y} text="fail" color={RED} size={24} />
            </g>
          )}
          {/* line 2: and, both required, never a substitute */}
          {and > 0.01 && (
            <g opacity={and}>
              <circle cx={G.seam} cy={LOCK_Y} r={36} fill="#141a24" stroke={INK} strokeWidth={3} />
              <T x={G.seam} y={LOCK_Y + 1} size={30} anchor="middle" weight={850} color={INK}>
                and
              </T>
              <T x={G.seam} y={BOX_Y + 52} size={26} anchor="middle" weight={750} color={GREEN}>
                both required
              </T>
            </g>
          )}
          {swap > 0.01 && (
            <g opacity={clamp(swap * 2)}>
              <path d={`M${G.lx + 40},${SWAP_Y} H${G.lx + 40 + (G.rx - G.lx - 80) * swap}`} fill="none" stroke={INK} strokeWidth={4} />
              {swap > 0.9 && <path d={`M${G.rx - 54},${SWAP_Y - 12} L${G.rx - 40},${SWAP_Y} L${G.rx - 54},${SWAP_Y + 12}`} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
              <Cross x={G.seam} y={SWAP_Y} s={36} color={RED} u={swapX} w={7} />
            </g>
          )}
        </g>
      )}

      {/* ───────── the roster under the one stable name ───────── */}
      {rosterO > 0.01 && (
        <g opacity={rosterO}>
          <g opacity={rosterBack > 0 ? 1 : bracket}>
            <Wire a={[pillX + PILL_W + 4, LABEL_Y]} b={[ROSTER_X - 30, LABEL_Y]} u={Math.max(bracket, rosterBack)} color={TEAL} w={4} />
            <path d={`M${ROSTER_X - 14},${rosterY(0)} H${ROSTER_X - 30} V${rosterY(4) + (rosterBack > 0 ? 0 : 0)} H${ROSTER_X - 14}`} fill="none" stroke={TEAL} strokeWidth={4} opacity={Math.max(bracket, rosterBack)} />
          </g>
          {ROSTER.map((name, k) => {
            const u = rosterBack > 0 ? 1 : clamp(roster - k);
            if (u <= 0.01) return null;
            return (
              <g key={name} transform={`translate(0, ${(1 - smooth(u)) * 40})`}>
                <AgentBadge id={ID} x={ROSTER_X + 26} y={rosterY(k)} name={name} size={24} o={u} />
              </g>
            );
          })}
          <Example x={ROSTER_X + agentBadgeWidth('foobar review', 24) + 14} y={rosterY(2)} text="foobar is a made-up name" o={rosterBack > 0 ? 1 : clamp(roster - 2)} />
          {/* "and more" */}
          {clamp(roster - 3) * moreO > 0.01 && (
            <g opacity={clamp(roster - 3) * moreO}>
              <rect x={ROSTER_X} y={rosterY(3) - 25} width={110} height={50} rx={10} fill="#0f2a2a" stroke={TEAL} strokeWidth={2.5} strokeDasharray="6 6" />
              {[0, 1, 2].map((j) => (
                <circle key={j} cx={ROSTER_X + 33 + j * 22} cy={rosterY(3)} r={5} fill={TEAL_HI} />
              ))}
              <T x={ROSTER_X + 128} y={rosterY(3)} size={26} weight={650} color={TEAL_HI}>
                and more
              </T>
            </g>
          )}
          {/* the terraform reviewer joins */}
          {terra > 0.01 && (
            <g transform={`translate(${(1 - smooth(terra)) * 600}, ${0})`}>
              <AgentBadge id={ID} x={ROSTER_X + 26} y={terraY} name="terraform reviewer" size={24} o={clamp(terra * 2)} glow={Math.sin(clamp(terra * 1.2 - 0.2) * Math.PI)} />
            </g>
          )}
          <Example x={1200} y={rosterY(4) + 40} anchor="end" text="an example agent" o={clamp(terra * 2) * (1 - rosterBack)} />
          <Example x={ROSTER_X + agentBadgeWidth('terraform reviewer', 24) + 14} y={rosterY(3)} text="an example" o={rosterBack} />
          {/* a slot left open */}
          {w3 > 0.01 && (
            <g opacity={w3}>
              <rect x={ROSTER_X} y={rosterY(4) - 26} width={380} height={52} rx={10} fill="none" stroke={TEAL} strokeWidth={2.5} strokeDasharray="8 7" strokeDashoffset={-t * 12} />
              <T x={ROSTER_X + 190} y={rosterY(4)} size={30} anchor="middle" weight={700} color={TEAL_HI}>
                +
              </T>
            </g>
          )}
        </g>
      )}

      {/* ───────── neither alone: a small gate, one lock green, still shut ───────── */}
      {inset > 0.01 && (
        <g opacity={inset} transform={`translate(0, ${(1 - inset) * 20})`}>
          <rect x={790} y={210} width={360} height={230} rx={14} fill="#10151e" stroke="#6b7587" strokeWidth={8} />
          <line x1={970} x2={970} y1={216} y2={434} stroke="#6b7587" strokeWidth={3} />
          <BigLock x={880} y={310} s={56} color={GREEN} emblem="person" shut={1} />
          <BigLock x={1060} y={310} s={56} color={GREY} emblem="robot" shut={1} />
          <Tick x={880} y={385} s={26} color={GREEN} w={5} />
          <rect x={1046} y={371} width={28} height={28} rx={6} fill="none" stroke={GREY} strokeWidth={3} />
          <T x={970} y={180} size={28} anchor="middle" weight={750} color={INK}>
            one alone: still shut
          </T>
        </g>
      )}

      {/* ───────── line 5: a review that stays, a check that reruns ───────── */}
      {split > 0.01 && (
        <g opacity={split}>
          <line x1={640} x2={640} y1={130} y2={480} stroke={INK} strokeOpacity={0.25 * reviewSide} strokeWidth={2} />
          {/* the status check: centred until the review joins it */}
          <g opacity={checkSide} transform={`translate(${-320 * (1 - smooth(reviewSide))}, 0)`}>
            <T x={960} y={140} size={28} anchor="middle" weight={750} color={INK}>
              status check: reruns on the fix
            </T>
            <CheckPill id={ID} x={960 - checkPillWidth(28) / 2} y={300} size={28} fail={1 - green} run={rerun} pass={green} spin={t * 400} />
            {fixIn > 0.01 && fixIn < 0.999 && (
              <g opacity={Math.sin(fixIn * Math.PI)} transform={`translate(${lerp(1240, 960, fixIn)}, 400)`}>
                <Chip x={0} y={0} text="fix" color={TEAL_HI} fill="#0f3a38" size={26} anchor="middle" />
              </g>
            )}
            <T x={960} y={400} size={26} anchor="middle" weight={650} color={GREEN} o={green}>
              nothing left behind
            </T>
          </g>
          {/* the review */}
          <g opacity={reviewSide}>
            <T x={330} y={140} size={28} anchor="middle" weight={750} color={INK}>
              review: stays until dismissed
            </T>
            <rect x={150} y={220} width={360} height={150} rx={16} fill={`url(#${ID}-amber)`} stroke={AMBER} strokeWidth={3} />
            <T x={180} y={250} size={22} weight={700} color={AMBER}>
              pull request
            </T>
            <g transform={`translate(330, 310) rotate(-4)`}>
              <rect x={-150} y={-30} width={300} height={60} rx={30} fill="#3a1418" stroke={RED} strokeWidth={3.5} />
              <circle cx={-118} cy={0} r={22} fill={RED} />
              <PersonIcon x={-118} y={2} s={30} color={INK} />
              <T x={14} y={1} size={23} anchor="middle" weight={750} color={'#ffd1d1'}>
                changes requested
              </T>
            </g>
            <Padlock x={490} y={232} s={40} shut={1} color={RED} />
            {dismiss > 0.01 && (
              <g opacity={dismiss}>
                <circle cx={190} cy={428} r={22} fill={BLUE} />
                <PersonIcon x={190} y={430} s={30} color={INK} />
                <path d={`M214,428 H246 M236,428 V440 M244,428 V438`} stroke={AMBER} strokeWidth={4} strokeLinecap="round" fill="none" />
                <circle cx={256} cy={428} r={9} fill="none" stroke={AMBER} strokeWidth={4} />
                <T x={280} y={429} size={25} weight={650} color={INK}>
                  someone must dismiss it
                </T>
              </g>
            )}
          </g>
        </g>
      )}

      {/* ───────── the last image's three words ───────── */}
      <T x={205} y={78} size={30} anchor="middle" weight={800} color={TEAL_HI} o={w1}>
        one stable check
      </T>
      <T x={560} y={78} size={30} anchor="middle" weight={800} color={BLUE_HI} o={w2}>
        on top of human review
      </T>
      <T x={960} y={78} size={30} anchor="middle" weight={800} color={GREEN} o={w3}>
        a growing roster
      </T>
    </Camera>
  );
}
export const vizScene = () => scene;
