// Effect, chapter 1: one glass pull line across the stage. Demand packets race upstream, crates of numbers ride down
// and change in the map station, the cover lifts to show Stream → channel → Pull, and the done token seals the tray.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  CrateBox,
  DIM,
  DoneToken,
  FlipTile,
  Glow,
  INK,
  Label,
  PURPLE,
  PURPLE_LIT,
  PullPacket,
  RED,
  SOFT,
  TEAL,
  Tile,
  bump,
  clamp01,
  crateWidth,
  frac,
  lerp,
  mix,
  mono,
  smooth,
  span,
  vis,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'effect-advanced-1';
const D = voice.duration;

// ── the line ──
const PY = 315; // centre of the pipe
const X0 = 215;
const X1 = 1065;
const HH = 90; // half height of the pipe
const PKY = PY - 48; // the demand lane (top)
const CY = PY + 24; // the crate lane (bottom)
const SX = 125; // source column
const TX = 1155; // collector tray
const TS = 58; // tile size in the line
const colY = (i: number) => PY + (i - 2) * 66;
const CRATE_X0 = 310;
const CRATE_X1 = 990;
const PK_FROM = 1035;
const PK_TO = 255;

/** Which crate each source tile rides in, and its place in it. */
const CRATES = [
  { tiles: [0, 1] },
  { tiles: [2, 3] },
  { tiles: [4] },
];
const crateOf = (k: number) => (k < 2 ? 0 : k < 4 ? 1 : 2);
const placeIn = (k: number) => CRATES[crateOf(k)].tiles.indexOf(k);
const crateSlotX = (cx: number, n: number, j: number) => {
  const w = crateWidth(n, TS);
  return cx - w / 2 + TS * 0.22 + TS / 2 + j * TS * 1.18;
};

// ── the cutaway ──
const CUT = { x0: 140, x1: 1140, cy: 290, hh: 110 };
const BOX = { x: 470, y: 290, w: 220, h: 200 };
const EXIT0 = { x: BOX.x + BOX.w / 2, y: BOX.y };
const SPLIT = { x: 730, y: 352 };
const END_CHUNK = { x: 900, y: 175 };
const END_FAIL = { x: 900, y: 300 };
const END_DONE = { x: 900, y: 430 };

// ── where the cutaway's lines run ──
const qbez = (a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});
const CHUNK_C = { x: 700, y: 175 };
const SHARED_A = { x: EXIT0.x, y: EXIT0.y + 34 };
const FAIL_C = { x: 820, y: 300 };
const DONE_C = { x: 820, y: 430 };
/** a point along the error rail: u 0..0.5 shared, 0.5..1 the branch */
const errorRail = (u: number, done: boolean) => {
  if (u < 0.5) {
    const k = u / 0.5;
    return { x: lerp(SHARED_A.x, SPLIT.x, k), y: lerp(SHARED_A.y, SPLIT.y, k) };
  }
  return qbez(SPLIT, done ? DONE_C : FAIL_C, done ? END_DONE : END_FAIL, (u - 0.5) / 0.5);
};

// voice moments used more than once
const T_PK1 = voice.on(2, 'one pull');
const T_FORM_A = voice.on(3, 'answers');
const T_FLIP_A = voice.on(4, 'transforms');
const T_DROP_A = voice.on(5, 'consumer');
const T_PK2 = voice.on(5, 'second pull');
const T_FORM_B = voice.on(5, 'a second crate');
const T_BUSY = voice.on(5, 'gets busy');
const T_OPEN = voice.on(6, 'open');
const T_PULL = voice.on(8, 'pull');
const T_BACK = voice.at(10);
const T_FORM_C = voice.on(10, 'last crate');
const T_PK4 = voice.on(10, 'next pull');
const T_TOKEN = voice.on(10, 'amber');

// line 11's demo run through filter and take
const DEMO_T0 = voice.on(11, 'take') + 0.3;
const DEMO_GAP = 0.55;
const DEMO_V = 220; // px a second
const DEMO_X0 = X0 + 30;
const FILTER_X = 640;
const TAKE_X = 840;
const DEMO_N = 7;
const DEMO_TAKE = 2;
const demoDropped = (i: number) => i % 2 === 1;
const demoSpawn = (i: number) => DEMO_T0 + i * DEMO_GAP;
/** the gate shuts when the take-th kept element has passed the take station */
const T_GATE = (() => {
  let kept = 0;
  for (let i = 0; i < DEMO_N; i++) {
    if (demoDropped(i)) continue;
    kept++;
    if (kept === DEMO_TAKE) return demoSpawn(i) + (TAKE_X + 20 - DEMO_X0) / DEMO_V;
  }
  return DEMO_T0 + 4;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: push vs pull
  const push = vis(tl, 'push', voice.on(0, 'push'), voice.on(0, 'Effect'), 0.6, 0.8);
  const pullArrow = tl.channel('pullArrow', 0);
  tl.tween(pullArrow, 1, { at: voice.on(0, 'nothing moves'), dur: 1.3, ease: ease.draw });
  tl.tween(pullArrow, 0, { at: voice.at(1) + 0.3, dur: 0.6, ease: ease.move });
  const pullFade = tl.channel('pullFade', 1);
  tl.tween(pullFade, 0, { at: voice.at(1) + 0.3, dur: 0.6, ease: ease.move });

  // line 1: a description
  const desc = vis(tl, 'desc', voice.on(1, 'description') - 0.1, voice.on(1, 'start pulling') + 0.3);
  const codeA = vis(tl, 'codeA', voice.on(1, 'Build'), voice.at(2) + 0.1);
  const srcLit = vis(tl, 'srcLit', voice.on(1, 'Build'));
  const codeB = vis(tl, 'codeB', voice.on(1, 'bolt'), voice.at(2) + 0.1);
  const mapIn = tl.channel('mapIn', 0);
  tl.tween(mapIn, 1, { at: voice.on(1, 'bolt'), dur: 0.8, ease: ease.pop });
  const codeC = vis(tl, 'codeC', voice.on(1, 'consumer'), voice.at(2) + 0.1);
  const trayIn = tl.channel('trayIn', 0);
  tl.tween(trayIn, 1, { at: voice.on(1, 'consumer'), dur: 0.8, ease: ease.pop });
  const running = vis(tl, 'running', voice.on(1, 'start pulling'), undefined, 1.2);

  // line 2: the first pull
  const pk1 = tl.channel('pk1', 0);
  tl.tween(pk1, 1, { at: T_PK1, dur: 3.4, ease: ease.move });
  const demand = vis(tl, 'demand', voice.on(2, 'packet') - 0.1, voice.at(3) + 1.6);

  // crates: form (tiles fly in), x along the line, flip in the station, drop into the tray
  const form = [tl.channel('formA', 0), tl.channel('formB', 0), tl.channel('formC', 0)];
  const cx = [tl.channel('xA', CRATE_X0), tl.channel('xB', CRATE_X0), tl.channel('xC', CRATE_X0)];
  const flip = [tl.channel('flipA', 0), tl.channel('flipB', 0), tl.channel('flipC', 0)];
  const drop = [tl.channel('dropA', 0), tl.channel('dropB', 0), tl.channel('dropC', 0)];
  // A: slow, on the words
  tl.tween(form[0], 1, { at: T_FORM_A, dur: 0.9, ease: ease.move });
  tl.tween(cx[0], 630, { at: T_FORM_A + 0.9, dur: T_FLIP_A - T_FORM_A - 0.9, ease: ease.linear });
  tl.tween(flip[0], 1, { at: T_FLIP_A, dur: 1.1, ease: ease.move });
  tl.tween(cx[0], CRATE_X1, { at: T_FLIP_A + 1.3, dur: T_DROP_A - T_FLIP_A - 1.6, ease: ease.linear });
  tl.tween(drop[0], 1, { at: T_DROP_A - 0.3, dur: 0.8, ease: ease.move });
  // B: fast, the consumer sets the pace
  tl.tween(form[1], 1, { at: T_FORM_B, dur: 0.4, ease: ease.move });
  tl.tween(cx[1], CRATE_X1, { at: T_FORM_B + 0.4, dur: 1.3, ease: ease.linear });
  tl.tween(flip[1], 1, { at: T_FORM_B + 0.75, dur: 0.45, ease: ease.move });
  tl.tween(drop[1], 1, { at: T_FORM_B + 1.7, dur: 0.45, ease: ease.move });
  // C: after the cover closes
  tl.tween(form[2], 1, { at: T_FORM_C, dur: 0.4, ease: ease.move });
  tl.tween(cx[2], CRATE_X1, { at: T_FORM_C + 0.4, dur: 1.2, ease: ease.linear });
  tl.tween(flip[2], 1, { at: T_FORM_C + 0.72, dur: 0.45, ease: ease.move });
  tl.tween(drop[2], 1, { at: T_FORM_C + 1.6, dur: 0.45, ease: ease.move });

  const chunkLbl = vis(tl, 'chunkLbl', voice.on(3, 'chunk'), voice.at(4) - 0.2);
  const groups = vis(tl, 'groups', voice.on(3, 'crate'), undefined, 0.6);
  const many = vis(tl, 'many', voice.on(3, 'not one'), voice.at(4) + 0.2);
  const mapLbl = vis(tl, 'mapLbl', voice.on(4, 'in flight') - 0.2, voice.at(5) - 0.2);
  const station = tl.channel('station', 0);
  tl.tween(station, 1, { at: voice.on(4, 'stations'), dur: 1.2, ease: ease.linear });

  // line 5: pace, busy, waiting, backpressure
  const pace = vis(tl, 'pace', voice.on(5, 'consumer sets'), voice.on(5, 'Backpressure') - 0.4, 0.5, 0.4);
  const pk2 = tl.channel('pk2', 0);
  tl.tween(pk2, 1, { at: T_PK2, dur: 1.0, ease: ease.move });
  const busy = vis(tl, 'busy', T_BUSY, T_BACK + 0.3);
  const parked = vis(tl, 'parked', T_BUSY + 0.1);
  const pk3 = tl.channel('pk3', 0);
  tl.tween(pk3, 1, { at: T_BACK + 0.3, dur: 1.1, ease: ease.move });
  const waiting = vis(tl, 'waiting', voice.on(5, 'simply waits'), T_FORM_C - 0.2);
  const bp = vis(tl, 'bp', voice.on(5, 'Backpressure'), T_OPEN, 0.6, 0.6);

  // the cutaway
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: T_OPEN, dur: 1.5, ease: ease.move });
  tl.tween(open, 0, { at: T_BACK, dur: 1.3, ease: ease.move });
  const streamLbl = vis(tl, 'streamLbl', voice.on(6, 'thin wrapper') - 0.3, T_PULL);
  const chan = vis(tl, 'chan', voice.on(6, 'channel'), T_PULL + 0.6, 0.7);
  // crates ride into the wrapper as soon as it is open, before the inner channel is named
  const flowIn = vis(tl, 'flowIn', voice.on(6, 'A stream'), T_PULL + 0.6, 0.6);
  const arr = vis(tl, 'arr', voice.on(6, 'non-empty'), voice.at(7) + 0.4);
  const chanName = vis(tl, 'chanName', voice.on(7, 'channel'), T_PULL, 0.6, 0.6);
  const ports = [
    vis(tl, 'pIn', voice.on(7, 'read input'), T_PULL, 0.5, 0.5),
    vis(tl, 'pOut', voice.on(7, 'write output'), T_PULL, 0.5, 0.5),
    vis(tl, 'pErr', voice.on(7, 'fail'), T_PULL, 0.5, 0.5),
    vis(tl, 'pDone', voice.on(7, 'finish'), T_PULL, 0.5, 0.5),
  ];
  const pullC = tl.channel('pullC', 0);
  tl.tween(pullC, 1, { at: T_PULL - 0.1, dur: 1.3, ease: ease.move });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: T_BACK, dur: 0.6, ease: ease.move });
  const stepLbl = vis(tl, 'stepLbl', voice.on(8, 'one effect'), voice.at(9) + 0.4);
  const steps = tl.channel('steps', 0); // packet trips into the Pull box: 0..4
  tl.tween(steps, 1, { at: voice.on(8, 'one effect') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(steps, 2, { at: voice.on(8, 'chunk') - 0.8, dur: 0.8, ease: ease.move });
  tl.tween(steps, 3, { at: voice.on(8, 'fails') - 0.75, dur: 0.75, ease: ease.move });
  tl.tween(steps, 4, { at: voice.on(8, 'reports') - 0.7, dur: 0.7, ease: ease.move });
  const exChunk = tl.channel('exChunk', 0);
  tl.tween(exChunk, 1, { at: voice.on(8, 'chunk'), dur: 0.7, ease: ease.move });
  tl.tween(exChunk, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  const exFail = tl.channel('exFail', 0);
  tl.tween(exFail, 1, { at: voice.on(8, 'fails'), dur: 0.7, ease: ease.move });
  const exDone = tl.channel('exDone', 0);
  tl.tween(exDone, 1, { at: voice.on(8, 'reports'), dur: 0.7, ease: ease.move });
  const rails = vis(tl, 'rails', T_PULL + 0.9, undefined, 0.6);
  const shared = vis(tl, 'shared', voice.on(9, 'error channel') - 0.1, undefined, 0.5);
  const ride = tl.channel('ride', 0);
  tl.tween(ride, 1, { at: voice.on(9, 'rides'), dur: 1.8, ease: ease.move });
  const checker = vis(tl, 'checker', voice.on(9, 'cheap'), undefined, 0.5);
  const sortU = tl.channel('sortU', 0);
  tl.tween(sortU, 1, { at: voice.on(9, 'never confused'), dur: 1.4, ease: ease.move });
  const rename = vis(tl, 'rename', voice.on(9, 'end of input'), undefined, 0.5);
  const renameFail = vis(tl, 'renameFail', voice.on(9, 'real failure'), undefined, 0.4);

  // line 10: the last crate, the empty source, the token, the seal
  const flipLbl = vis(tl, 'flipLbl', T_FORM_C + 0.7, voice.on(10, 'every value') - 0.4, 0.5, 0.4);
  const pk4 = tl.channel('pk4', 0);
  tl.tween(pk4, 1, { at: T_PK4, dur: 1.2, ease: ease.move });
  const empty = vis(tl, 'empty', voice.on(10, 'source empty'), T_TOKEN, 0.4, 0.4);
  const tokIn = vis(tl, 'tokIn', T_TOKEN, undefined, 0.5);
  const tokX = tl.channel('tokX', 0);
  tl.tween(tokX, 1, { at: voice.on(10, 'flows'), dur: voice.on(10, 'and the collector') - voice.on(10, 'flows'), ease: ease.move });
  const lid = tl.channel('lid', 0);
  tl.tween(lid, 1, { at: voice.on(10, 'seals') - 0.25, dur: 0.6, ease: ease.move });
  const list = vis(tl, 'list', voice.on(10, 'every value') - 0.1, voice.on(11, 'Map') + 0.3, 0.3, 0.5);

  // line 11: more stations, scoped bubbles
  const shiftMap = tl.channel('shiftMap', 0);
  tl.tween(shiftMap, 1, { at: voice.on(11, 'Map') - 0.1, dur: 0.7, ease: ease.move });
  const filterIn = tl.channel('filterIn', 0);
  tl.tween(filterIn, 1, { at: voice.on(11, 'filter'), dur: 0.7, ease: ease.pop });
  const takeIn = tl.channel('takeIn', 0);
  tl.tween(takeIn, 1, { at: voice.on(11, 'take'), dur: 0.7, ease: ease.pop });
  const fm = vis(tl, 'fm', voice.on(11, 'flatMap'), undefined, 0.7);
  const cc = vis(tl, 'cc', voice.on(11, 'concat'), undefined, 0.7);
  const scope = vis(tl, 'scope', voice.on(11, 'may give'), undefined, 0.5);
  // filter and take at work: a short run of elements, some dropped, then the take gate shuts
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: T_GATE, dur: 0.45, ease: ease.move });

  return {
    tl, cam, life, push, pullArrow, pullFade, desc, codeA, codeB, codeC, srcLit, mapIn, trayIn, running, pk1, demand,
    form, cx, flip, drop, chunkLbl, groups, many, mapLbl, station, pace, pk2, busy, parked, pk3, waiting, bp, open,
    streamLbl, chan, arr, chanName, ports, pullC, back, stepLbl, steps, exChunk, exFail, exDone, rails, shared, ride,
    checker, sortU, rename, renameFail, flipLbl, pk4, empty, tokIn, tokX, lid, list, shiftMap, filterIn, takeIn, fm,
    cc, scope, flowIn, gate,
  };
}
const scene = buildScene();

/** A station housing around the pipe: drawn translucent so a crate can be seen changing inside. */
function Station({ x, y, name, drop, pulse, opacity }: { x: number; y: number; name: string; drop: number; pulse: number; opacity: number }) {
  if (opacity <= 0.003 || drop <= 0.001) return null;
  const dy = (1 - drop) * -160;
  const a = clamp01(drop * 1.6) * opacity;
  const w = 128;
  const h = 224;
  return (
    <g opacity={a} transform={`translate(0 ${dy})`}>
      <Glow uid={UID} kind="gPurple" x={x} y={y} r={150} opacity={0.35 + 0.5 * pulse} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={18} fill={PURPLE} opacity={0.22} stroke={mix(PURPLE_LIT, '#ffffff', pulse * 0.5)} strokeWidth={3} />
      <rect x={x - w / 2 - 8} y={y - h / 2} width={w + 16} height={16} rx={6} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={2} />
      <rect x={x - w / 2 - 8} y={y + h / 2 - 16} width={w + 16} height={16} rx={6} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={2} />
      <Label x={x} y={y - h / 2 - 30} size={30}>
        {name}
      </Label>
    </g>
  );
}

/** A canister standing at one end of the line (the source, the tray). */
function Canister({ x, lit, busy, opacity }: { x: number; lit: number; busy: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  const w = 96;
  const h = 372;
  const stroke = mix(mix('#4a5568', PURPLE_LIT, lit), '#4a5568', busy);
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={PY - h / 2 + 6} width={w} height={h} rx={22} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={PY - h / 2} width={w} height={h} rx={22} fill={`url(#${UID}-steel)`} stroke={stroke} strokeWidth={3} />
      <rect x={x - w / 2 + 8} y={PY - h / 2 + 8} width={10} height={h - 16} rx={5} fill="#fff" opacity={0.06} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const S = scene;
  const t = v(S.life);
  const open = v(S.open);
  const pullC = v(S.pullC);
  const back = v(S.back);
  const lineOp = 1 - open; // everything that belongs to the line, not the cutaway
  const run = v(S.running);
  const busy = v(S.busy);

  // the pipe, morphing between the line and the cutaway's shell
  const px0 = lerp(X0, CUT.x0, open);
  const px1 = lerp(X1, CUT.x1, open);
  const pcy = lerp(PY, CUT.cy, open);
  const phh = lerp(HH, CUT.hh, open);
  const shellOp = clamp01(1 - pullC * (1 - back));
  const streamDim = 1 - 0.55 * v(S.chanName);

  const els: ReactElement[] = [];

  // ── the pipe ──
  els.push(
    <g key="pipe" opacity={shellOp * (open > 0.5 ? streamDim : 1)}>
      <rect x={px0} y={pcy - phh + 8} width={px1 - px0} height={phh * 2} rx={phh * 0.55} fill="#000" opacity={0.35} />
      <rect
        x={px0}
        y={pcy - phh}
        width={px1 - px0}
        height={phh * 2}
        rx={phh * 0.55}
        fill={`url(#${UID}-steel)`}
        stroke={mix('#46506a', PURPLE_LIT, Math.max(run * 0.8, open))}
        strokeWidth={3}
      />
      <rect x={px0 + 20} y={pcy - phh + 10} width={px1 - px0 - 40} height={8} rx={4} fill="#fff" opacity={0.09} />
    </g>,
  );
  if (run > 0.01 && lineOp > 0.01) {
    els.push(<Glow key="pg" uid={UID} kind="gPurple" x={640} y={PY} r={520} opacity={0.18 * run * lineOp} />);
  }
  // upstream drift: faint chevrons in the demand lane once the line is running
  if (run > 0.01 && shellOp > 0.01) {
    const n = 9;
    const L = px1 - px0 - 80;
    for (let i = 0; i < n; i++) {
      const u = frac(t * 0.045 + i / n);
      const x = px1 - 40 - u * L;
      const y = open > 0.5 ? pcy - phh + 22 : PKY;
      const a = 0.32 * run * bump(u) * shellOp * (1 - v(S.chan) * open);
      if (a < 0.01) continue;
      els.push(
        <path key={`ch${i}`} d={`M ${x + 7} ${y - 9} L ${x - 4} ${y} L ${x + 7} ${y + 9}`} fill="none" stroke={PURPLE_LIT} strokeWidth={3} strokeLinecap="round" opacity={a} />,
      );
    }
  }

  // ── line 0: push fan, pull arrow ──
  const push = v(S.push);
  if (push > 0.01) {
    const ox = 180;
    const oy = PY - 70;
    const angles = [-30, -20, -10, 0];
    angles.forEach((deg, i) => {
      const a = (deg * Math.PI) / 180;
      const L = 430 * push;
      const ex = ox + Math.cos(a) * L;
      const ey = oy + Math.sin(a) * L;
      els.push(<line key={`pf${i}`} x1={ox} y1={oy} x2={ex} y2={ey} stroke={SOFT} strokeWidth={3} opacity={0.5 * push} strokeDasharray="10 8" />);
      els.push(
        <path
          key={`ph${i}`}
          d={`M ${ex - Math.cos(a - 0.5) * 14} ${ey - Math.sin(a - 0.5) * 14} L ${ex} ${ey} L ${ex - Math.cos(a + 0.5) * 14} ${ey - Math.sin(a + 0.5) * 14}`}
          fill="none"
          stroke={SOFT}
          strokeWidth={3}
          opacity={0.6 * push}
        />,
      );
      // values fired into nowhere
      for (let j = 0; j < 2; j++) {
        const u = frac(t * 0.55 + i * 0.27 + j * 0.5);
        const d = 420 * u + 20;
        els.push(
          <Tile key={`pv${i}-${j}`} x={ox + Math.cos(a) * d} y={oy + Math.sin(a) * d + u * u * 40} v={((i + j * 2) % 5) + 1} s={34} text="" opacity={push * (1 - u) * 0.85} />,
        );
      }
    });
    els.push(
      <Label key="pushL" x={660} y={118} anchor="start" size={30} color={SOFT} opacity={push}>
        push: source fires
      </Label>,
    );
  }
  const pa = v(S.pullArrow);
  const pf = v(S.pullFade);
  if (pa > 0.01) {
    const xs = X1 - 20;
    const xe = lerp(xs, X0 + 30, pa);
    els.push(
      <g key="pullA" opacity={Math.min(1, pa * 3) * pf}>
        <Glow uid={UID} kind="gPurple" x={xe} y={PKY} r={70} />
        <line x1={xs} y1={PKY} x2={xe + 10} y2={PKY} stroke={PURPLE_LIT} strokeWidth={7} strokeLinecap="round" />
        <path d={`M ${xe + 22} ${PKY - 18} L ${xe} ${PKY} L ${xe + 22} ${PKY + 18}`} fill="none" stroke={PURPLE_LIT} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        <Label x={640} y={PY - HH - 34} size={30} color={PURPLE_LIT} opacity={span(pa, 0.3, 0.7)}>
          pull: consumer asks
        </Label>
      </g>,
    );
  }

  // ── the line's ends and stations ──
  const srcLit = v(S.srcLit);
  const trayIn = v(S.trayIn);
  const mapX = lerp(640, 440, v(S.shiftMap));
  const stPulse = bump(v(S.station));
  els.push(<Canister key="src" x={SX} lit={Math.max(srcLit * 0.5, run)} busy={0} opacity={lineOp} />);
  els.push(
    <Label key="srcL" x={SX} y={100} size={30} opacity={lineOp}>
      source
    </Label>,
  );
  if (trayIn > 0.01) {
    const dy = (1 - trayIn) * 60;
    els.push(
      <g key="tray" transform={`translate(0 ${dy})`} opacity={clamp01(trayIn * 1.5)}>
        <Canister x={TX} lit={run} busy={busy} opacity={lineOp} />
        <Label x={TX} y={100} size={30} opacity={lineOp}>
          collect
        </Label>
      </g>,
    );
  }

  // ── crates and tiles ──
  const forms = S.form.map((c) => v(c));
  const xs = S.cx.map((c) => v(c));
  const flips = S.flip.map((c) => v(c));
  const drops = S.drop.map((c) => v(c));
  const groups = v(S.groups);
  const tilesEls: ReactElement[] = [];
  const boxEls: ReactElement[] = [];
  CRATES.forEach((cr, ci) => {
    const f = forms[ci];
    const d = drops[ci];
    const n = cr.tiles.length;
    const shown = ci === 0 ? f : Math.max(f, groups);
    if (shown <= 0.01 || d >= 0.999) return;
    // a box that morphs from a vertical grouping in the source into a crate on the line
    const top = colY(cr.tiles[0]) - TS / 2 - 9;
    const bot = colY(cr.tiles[n - 1]) + TS / 2 + 9;
    const vb = { x: SX - TS / 2 - 9, y: top, w: TS + 18, h: bot - top };
    const cw = crateWidth(n, TS);
    const ch = TS * 1.44;
    const hb = { x: xs[ci] - cw / 2, y: CY - ch / 2, w: cw, h: ch };
    const m = smooth(f);
    const op = (ci === 0 ? clamp01(f * 3) : Math.max(clamp01(f * 3), groups)) * (1 - d) * lineOp;
    boxEls.push(
      <CrateBox key={`box${ci}`} uid={UID} x={lerp(vb.x, hb.x, m)} y={lerp(vb.y, hb.y, m)} w={lerp(vb.w, hb.w, m)} h={lerp(vb.h, hb.h, m)} opacity={op} />,
    );
  });
  for (let k = 0; k < 5; k++) {
    const ci = crateOf(k);
    const j = placeIn(k);
    const n = CRATES[ci].tiles.length;
    const f = forms[ci];
    const d = drops[ci];
    const c0 = { x: SX, y: colY(k) };
    const c1 = { x: crateSlotX(xs[ci], n, j), y: CY };
    const c2 = { x: TX, y: colY(k) };
    let x: number;
    let y: number;
    if (d > 0) {
      const u = smooth(d);
      x = lerp(c1.x, c2.x, u);
      y = lerp(c1.y, c2.y, u) - bump(u) * 50;
    } else {
      const u = smooth(f);
      x = lerp(c0.x, c1.x, u);
      y = lerp(c0.y, c1.y, u) - bump(u) * 40;
    }
    const fu = flips[ci];
    tilesEls.push(<FlipTile key={`t${k}`} x={x} y={y} v={k + 1} to={(k + 1) * 10} u={fu} s={TS} opacity={lineOp * (0.55 + 0.45 * Math.max(srcLit, f))} />);
  }
  els.push(...boxEls, ...tilesEls);

  // line 11: elements run through filter and take; filter drops some, take shuts its gate after two
  const demo: ReactElement[] = [];
  if (t > DEMO_T0 && lineOp > 0.01) {
    let kept = 0;
    for (let i = 0; i < DEMO_N; i++) {
      const s0 = demoSpawn(i);
      if (s0 >= T_GATE || t < s0) continue;
      const dropped = demoDropped(i);
      const keeper = !dropped && kept < DEMO_TAKE;
      const parkX = 945 - kept * 52;
      if (!dropped) kept++;
      const age = t - s0;
      let x = DEMO_X0 + age * DEMO_V;
      let y = CY;
      let a = clamp01(age * 4);
      if (dropped && x > FILTER_X) {
        const fall = (x - FILTER_X) / DEMO_V;
        x = FILTER_X;
        y = CY + 150 * fall * fall + 70 * fall;
        a *= clamp01(1 - fall / 1.1);
      }
      if (keeper) {
        x = Math.min(x, parkX);
      } else if (t > T_GATE) {
        // the source stops: whatever has not passed take fades where it is
        const k = clamp01((t - T_GATE) / 0.5);
        x = Math.min(x, DEMO_X0 + (T_GATE - s0) * DEMO_V);
        if (!dropped) x = Math.min(x, TAKE_X - 44);
        a *= 1 - k;
      } else if (!dropped) {
        x = Math.min(x, TAKE_X - 44);
      }
      if (a <= 0.01) continue;
      demo.push(
        <g key={`dm${i}`} opacity={a}>
          <Tile x={x} y={y} v={9} text="A" s={50} />
        </g>,
      );
    }
  }
  const gate = v(S.gate);
  if (gate > 0.01) {
    const gy = lerp(PY - HH, PY + HH, 0.5);
    els.push(
      <rect key="gate" x={TAKE_X - 7} y={PY - HH + 6} width={14} height={(gy - (PY - HH) - 6) * 2 * smooth(gate)} rx={6} fill={INK} opacity={0.85 * lineOp} />,
    );
  }

  // stations drawn over the crates (translucent), so the change happens inside
  els.push(<Station key="map" x={mapX} y={PY} name="map: n × 10" drop={v(S.mapIn)} pulse={stPulse} opacity={lineOp} />);
  els.push(<Station key="filter" x={640} y={PY} name="filter" drop={v(S.filterIn)} pulse={0} opacity={lineOp} />);
  els.push(<Station key="take" x={840} y={PY} name="take" drop={v(S.takeIn)} pulse={0} opacity={lineOp} />);
  els.push(...demo);

  // the tray's lid and seal
  const lid = v(S.lid);
  if (lid > 0.01) {
    const ly = lerp(PY - 250, PY - 186, smooth(lid));
    els.push(
      <g key="lid" opacity={clamp01(lid * 2)}>
        <rect x={TX - 58} y={ly - 10} width={116} height={20} rx={9} fill={PURPLE} stroke={PURPLE_LIT} strokeWidth={3} />
      </g>,
    );
  }

  // ── packets ──
  const pkAt = (u: number) => lerp(PK_FROM, PK_TO, u);
  const pk1 = v(S.pk1);
  const pk1Hold = t < T_FORM_A + 0.3 ? 1 : 0;
  if (pk1 > 0.001 && (pk1 < 0.999 || pk1Hold)) {
    const x = pkAt(pk1);
    const fade = clamp01((T_FORM_A + 0.3 - t) / 0.4);
    els.push(<PullPacket key="pk1" uid={UID} x={x} y={PKY} r={24} trail={pk1 < 0.999 ? Math.min(160, pk1 * 600) : 0} opacity={lineOp * fade} />);
    els.push(
      <Label key="pk1L" x={x} y={PKY - 54} size={28} color={PURPLE_LIT} opacity={lineOp * fade}>
        pull
      </Label>,
    );
  }
  for (const [key, ch] of [['pk2', S.pk2], ['pk4', S.pk4]] as const) {
    const u = v(ch);
    if (u > 0.001 && u < 0.999) els.push(<PullPacket key={key} uid={UID} x={pkAt(u)} y={PKY} r={20} trail={140} opacity={lineOp} />);
  }
  const parked = v(S.parked);
  const pk3 = v(S.pk3);
  if (parked > 0.01 && pk3 < 0.999) {
    const throb = 0.75 + 0.25 * Math.sin(t * 3);
    els.push(<PullPacket key="pk3" uid={UID} x={pkAt(pk3)} y={PKY} r={20} trail={pk3 > 0.01 ? 140 : 0} opacity={parked * lineOp * (pk3 > 0.01 ? 1 : throb)} />);
  }

  // ── done token, along the same rail ──
  const tokIn = v(S.tokIn);
  if (tokIn > 0.01) {
    const u = v(S.tokX);
    const rise = smooth(span(u, 0.82, 1));
    const x = lerp(CRATE_X0, X1 - 46, smooth(u));
    els.push(<DoneToken key="tok" uid={UID} x={x} y={CY} r={40} opacity={tokIn * lineOp} />);
  }

  // ── busy, waiting, empty ──
  if (busy > 0.01) {
    els.push(
      <g key="busy" opacity={busy * lineOp}>
        <rect x={TX - 148} y={150} width={84} height={38} rx={19} fill="#1e2433" stroke={SOFT} strokeWidth={2} />
        <Label x={TX - 106} y={170} size={24} color={SOFT}>
          busy
        </Label>
      </g>,
    );
  }
  els.push(
    <Label key="wait" x={X0 + 6} y={colY(4) + 8} anchor="start" size={28} color={AMBER} opacity={v(S.waiting) * lineOp}>
      waiting
    </Label>,
  );
  els.push(
    <Label key="empty" x={SX} y={PY} size={26} color={SOFT} opacity={v(S.empty) * lineOp}>
      empty
    </Label>,
  );

  // ── code chain (line 1) ──
  const code = (key: string, x: number, text: string, a: number, anchor: 'start' | 'middle' | 'end') =>
    a > 0.01 && (
      <g key={key} opacity={a} transform={`translate(0 ${(1 - a) * -14})`}>
        <Label x={x} y={48} size={22} font={mono} weight={500} color={PURPLE_LIT} anchor={anchor}>
          {text}
        </Label>
      </g>
    );
  const cA = code('cA', 60, 'Stream.fromIterable([1, 2, 3, 4, 5])', v(S.codeA), 'start');
  const cB = code('cB', 720, 'Stream.map((n) => n * 10)', v(S.codeB), 'middle');
  const cC = code('cC', 1220, 'Stream.runCollect', v(S.codeC), 'end');
  if (cA) els.push(cA);
  if (cB) els.push(cB);
  if (cC) els.push(cC);

  // ── labels under the line, one at a time ──
  const under = (key: string, text: string, a: number, color = INK, size = 30, font?: string) =>
    a > 0.01 && (
      <Label key={key} x={640} y={PY + 132} size={size} color={color} opacity={a * lineOp} font={font}>
        {text}
      </Label>
    );
  const unders = [
    under('u1', 'a description, not a run', v(S.desc), SOFT),
    under('u2', 'demand flows up', v(S.demand), PURPLE_LIT),
    under('u3', 'one pull, many values', v(S.many), TEAL),
    under('u4', '[1, 2] → [10, 20]', v(S.mapLbl), INK, 32, mono),
    under('u5', 'consumer sets the pace', v(S.pace), INK),
    under('u6', 'backpressure', v(S.bp), PURPLE_LIT, 48),
    under('u7', '[5] → [50]', v(S.flipLbl), INK, 32, mono),
    under('u8', '[10, 20, 30, 40, 50]', v(S.list), INK, 34, mono),
  ];
  for (const u of unders) if (u) els.push(u);
  const chunkLbl = v(S.chunkLbl);
  if (chunkLbl > 0.01) {
    els.push(
      <Label key="chunkL" x={xs[0]} y={CY - 62} size={28} color={TEAL} opacity={chunkLbl * lineOp}>
        chunk
      </Label>,
    );
  }

  // ── line 11: scoped bubbles under the line ──
  const bubble = (key: string, bx: number, name: string, a: number) => {
    if (a <= 0.01) return;
    const by = 482;
    const r = 64 * (0.6 + 0.4 * a);
    const inner: ReactElement[] = [];
    for (let i = 0; i < 3; i++) {
      const u = frac(t * 0.25 + i / 3);
      inner.push(<rect key={i} x={bx - 44 + u * 80} y={by - 22} width={12} height={12} rx={3} fill={TEAL} opacity={bump(u)} />);
    }
    els.push(
      <g key={key} opacity={a}>
        <line x1={bx} y1={PY + HH} x2={bx} y2={by - r} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="6 6" opacity={0.7} />
        <circle cx={bx} cy={by} r={r} fill={PURPLE} fillOpacity={0.16} stroke={PURPLE_LIT} strokeWidth={3} strokeDasharray="10 7" strokeDashoffset={-t * 8} />
        <rect x={bx - 50} y={by - 26} width={100} height={20} rx={10} fill="#141a26" stroke={SOFT} strokeWidth={2} />
        {inner}
        <Label x={bx} y={by + 22} size={24} font={mono} weight={600}>
          {name}
        </Label>
      </g>,
    );
  };
  bubble('fm', 300, 'flatMap', v(S.fm));
  bubble('cc', 990, 'concat', v(S.cc));
  els.push(
    <Label key="scopeL" x={640} y={482} size={30} color={PURPLE_LIT} opacity={v(S.scope)}>
      own scope
    </Label>,
  );

  // ── the cutaway ──
  const cut: ReactElement[] = [];
  if (open > 0.01) {
    const cutOp = open;
    els.push(
      <Label key="streamL" x={CUT.x0 + 10} y={CUT.cy - CUT.hh - 30} anchor="start" size={34} color={mix(PURPLE_LIT, DIM, v(S.chanName) * 0.6)} opacity={v(S.streamLbl) * cutOp}>
        Stream
      </Label>,
    );
    // the channel inside, morphing into the Pull box
    const chanA = v(S.chan);
    const m = smooth(pullC);
    const cx0 = lerp(CUT.x0 + 44, BOX.x - BOX.w / 2, m);
    const cx1 = lerp(CUT.x1 - 44, BOX.x + BOX.w / 2, m);
    const chh = lerp(72, BOX.h / 2, m);
    const boxOp = Math.max(chanA, pullC) * cutOp * (1 - back);
    const flowA = Math.max(chanA, v(S.flowIn)) * (1 - pullC);
    const flowOp = cutOp * (1 - back);
    if (boxOp > 0.01 || flowA * flowOp > 0.01) {
      const lit = v(S.chanName);
      cut.push(
        <g key="chan" opacity={boxOp}>
          <Glow uid={UID} kind="gPurple" x={(cx0 + cx1) / 2} y={CUT.cy} r={(cx1 - cx0) * 0.6} opacity={0.5 + 0.3 * Math.max(lit, pullC)} />
          <rect x={cx0} y={CUT.cy - chh} width={cx1 - cx0} height={chh * 2} rx={lerp(chh * 0.6, 26, m)} fill={PURPLE} fillOpacity={lerp(0.28, 0.55, m)} stroke={PURPLE_LIT} strokeWidth={lerp(3, 4, m)} />
        </g>,
      );
      // ports (line 7)
      const pIn = v(S.ports[0]);
      const pOut = v(S.ports[1]);
      const pErr = v(S.ports[2]);
      const pDone = v(S.ports[3]);
      const stub = (key: string, x: number, y0: number, y1: number, a: number, color: string) =>
        a > 0.01 && (
          <g key={key} opacity={a * boxOp}>
            <rect x={x - 17} y={Math.min(y0, lerp(y0, y1, a))} width={34} height={Math.abs(y1 - y0) * a} rx={10} fill="#141a26" stroke={color} strokeWidth={3} />
          </g>
        );
      const topY = CUT.cy - 72;
      const botY = CUT.cy + 72;
      const s1 = stub('sIn', 330, topY, 108, pIn, PURPLE_LIT);
      const s2 = stub('sOut', 950, topY, 108, pOut, TEAL);
      const s3 = stub('sErr', 560, botY, 452, pErr, RED);
      const s4 = stub('sDone', 780, botY, 452, pDone, AMBER);
      for (const x of [s1, s2, s3, s4]) if (x) cut.push(x);
      if (pIn > 0.5) {
        const u = frac(t * 0.6);
        cut.push(<Tile key="inT" x={330} y={lerp(110, topY + 10, u)} v={9} text="A" s={40} opacity={bump(u) * boxOp} />);
        cut.push(
          <Label key="inL" x={360} y={112} anchor="start" size={28} opacity={span(pIn, 0.5, 1) * boxOp}>
            reads input
          </Label>,
        );
      }
      if (pOut > 0.5) {
        const u = frac(t * 0.6 + 0.4);
        cut.push(<Tile key="outT" x={950} y={lerp(topY - 4, 104, u)} v={9} text="A" s={40} opacity={bump(u) * boxOp} />);
        cut.push(
          <Label key="outL" x={920} y={112} anchor="end" size={28} color={TEAL} opacity={span(pOut, 0.5, 1) * boxOp}>
            writes output
          </Label>,
        );
      }
      if (pErr > 0.3) {
        cut.push(
          <g key="errX" opacity={span(pErr, 0.3, 1) * boxOp}>
            <circle cx={560} cy={456} r={18} fill="#3a1420" stroke={RED} strokeWidth={3} />
            <path d="M 552 448 L 568 464 M 568 448 L 552 464" stroke={RED} strokeWidth={4} strokeLinecap="round" />
            <Label x={592} y={456} anchor="start" size={28} color={RED}>
              fails
            </Label>
          </g>,
        );
      }
      if (pDone > 0.3) {
        cut.push(
          <g key="doneP" opacity={span(pDone, 0.3, 1) * boxOp}>
            <DoneToken uid={UID} x={780} y={458} r={22} glow={0.6} />
            <Label x={812} y={458} anchor="start" size={28} color={AMBER}>
              done
            </Label>
          </g>,
        );
      }
      // the channel's name and the crates of A flowing through it (lines 6–7)
      const nameA = (1 - pullC) * chanA;
      cut.push(
        <Label key="chanL" x={cx0 + 30} y={CUT.cy - 44} anchor="start" size={lerp(30, 36, lit)} weight={lerp(600, 750, lit)} color={mix(SOFT, '#ffffff', lit)} opacity={nameA * boxOp}>
          {lit > 0.5 ? 'Channel' : 'channel'}
        </Label>,
      );
      const arr = v(S.arr);
      if (flowA > 0.01) {
        const sizes = [2, 3, 1];
        const L = cx1 - cx0 - 120;
        sizes.forEach((n, i) => {
          const u = frac(t * 0.05 + i / 3);
          const x = cx0 + 60 + u * L;
          const a = clamp01(Math.min(u, 1 - u) * 8) * flowA;
          const w = crateWidth(n, 38);
          cut.push(<CrateBox key={`fc${i}`} uid={UID} x={x - w / 2} y={CUT.cy + 18 - 27} w={w} h={54} opacity={a * flowOp} />);
          for (let j = 0; j < n; j++) {
            cut.push(<Tile key={`fa${i}-${j}`} x={x - w / 2 + 38 * 0.22 + 19 + j * 38 * 1.18} y={CUT.cy + 18} v={9} text="A" s={38} opacity={a * flowOp} />);
          }
        });
        cut.push(
          <Label key="arrL" x={720} y={CUT.cy - 44} size={26} font={mono} weight={600} color={TEAL} opacity={arr * boxOp * (1 - pullC)}>
            NonEmptyReadonlyArray&lt;A&gt;
          </Label>,
        );
      }
      // the Pull box (line 8 on)
      if (pullC > 0.3) {
        const a = span(pullC, 0.5, 1) * boxOp;
        cut.push(
          <Label key="pullL" x={BOX.x} y={BOX.y + 2} size={48} weight={800} color="#f3e8ff" opacity={a}>
            Pull
          </Label>,
        );
        cut.push(
          <Label key="stepL" x={BOX.x} y={66} size={28} color={PURPLE_LIT} opacity={v(S.stepLbl) * boxOp}>
            one step = one effect
          </Label>,
        );
        // the packet trips: from the right along the top, then down into the box
        const st = v(S.steps);
        const k = st - Math.floor(st);
        if (st > 0.001 && k > 0.001 && k < 0.999) {
          const path = (u: number) => {
            if (u < 0.7) return { x: lerp(1180, BOX.x, u / 0.7), y: 118 };
            return { x: BOX.x, y: lerp(118, BOX.y - BOX.h / 2, (u - 0.7) / 0.3) };
          };
          const p = path(k);
          cut.push(<PullPacket key="stp" uid={UID} x={p.x} y={p.y} r={22} opacity={boxOp * clamp01((1 - k) * 8)} />);
        }
        // exits
        const rails = v(S.rails) * boxOp;
        const shared = v(S.shared);
        const exC = v(S.exChunk);
        const exF = v(S.exFail);
        const exD = v(S.exDone);
        const chunkOp = rails;
        const chunkFade = exC > 0 ? 1 : 1 - shared;
        if (rails > 0.01) {
          const dChunk = `M ${EXIT0.x} ${EXIT0.y - 34} Q ${CHUNK_C.x} ${CHUNK_C.y} ${END_CHUNK.x - 60} ${END_CHUNK.y}`;
          cut.push(<path key="rC" d={dChunk} fill="none" stroke={TEAL} strokeWidth={6} opacity={chunkOp * chunkFade * (0.35 + 0.65 * Math.min(1, exC * 3))} strokeLinecap="round" />);
          cut.push(
            <line key="rS" x1={SHARED_A.x} y1={SHARED_A.y} x2={SPLIT.x} y2={SPLIT.y} stroke={mix(SOFT, AMBER, shared * 0.6)} strokeWidth={6 + 6 * shared} opacity={rails * (0.45 + 0.55 * Math.max(exF, exD))} strokeLinecap="round" />,
          );
          if (shared > 0.01) {
            cut.push(<line key="rSr" x1={SHARED_A.x} y1={SHARED_A.y + 3} x2={SPLIT.x} y2={SPLIT.y + 3} stroke={RED} strokeWidth={4} opacity={rails * shared * 0.8} strokeLinecap="round" />);
          }
          cut.push(<path key="rF" d={`M ${SPLIT.x} ${SPLIT.y} Q ${FAIL_C.x} ${FAIL_C.y} ${END_FAIL.x - 30} ${END_FAIL.y}`} fill="none" stroke={RED} strokeWidth={6} opacity={rails * (0.35 + 0.65 * Math.min(1, exF * 3))} strokeLinecap="round" />);
          cut.push(<path key="rD" d={`M ${SPLIT.x} ${SPLIT.y} Q ${DONE_C.x} ${DONE_C.y} ${END_DONE.x - 30} ${END_DONE.y}`} fill="none" stroke={AMBER} strokeWidth={6} opacity={rails * (0.35 + 0.65 * Math.min(1, exD * 3))} strokeLinecap="round" />);
        }
        // what comes out of each exit
        if (exC > 0.01) {
          const p = qbez({ x: EXIT0.x, y: EXIT0.y - 34 }, CHUNK_C, { x: END_CHUNK.x, y: END_CHUNK.y }, smooth(exC));
          const w = crateWidth(2, 36);
          const a = boxOp * Math.min(1, exC * 4) * chunkFade;
          cut.push(<CrateBox key="xC" uid={UID} x={p.x - w / 2 + 30} y={p.y - 26} w={w} h={52} opacity={a} />);
          cut.push(<Tile key="xC1" x={p.x - w / 2 + 30 + 8 + 18} y={p.y} v={1} s={36} opacity={a} />);
          cut.push(<Tile key="xC2" x={p.x - w / 2 + 30 + 8 + 18 + 42} y={p.y} v={2} s={36} opacity={a} />);
          cut.push(
            <Label key="xCL" x={END_CHUNK.x + 100} y={END_CHUNK.y} anchor="start" size={30} color={TEAL} opacity={a * span(exC, 0.7, 1)}>
              chunk
            </Label>,
          );
        }
        const redX = (key: string, x: number, y: number, a: number) => (
          <g key={key} opacity={a}>
            <circle cx={x} cy={y} r={20} fill="#3a1420" stroke={RED} strokeWidth={3} />
            <path d={`M ${x - 8} ${y - 8} L ${x + 8} ${y + 8} M ${x + 8} ${y - 8} L ${x - 8} ${y + 8}`} stroke={RED} strokeWidth={4} strokeLinecap="round" />
          </g>
        );
        if (exF > 0.01) {
          const p = errorRail(smooth(exF), false);
          cut.push(redX('xF', p.x, p.y, boxOp * Math.min(1, exF * 4)));
          cut.push(
            <Label key="xFL" x={END_FAIL.x + 36} y={END_FAIL.y} anchor="start" size={30} color={RED} opacity={boxOp * span(exF, 0.7, 1)}>
              {v(S.renameFail) > 0.5 ? 'real failure' : 'error'}
            </Label>,
          );
        }
        if (exD > 0.01) {
          const p = errorRail(smooth(exD), true);
          cut.push(<DoneToken key="xD" uid={UID} x={p.x} y={p.y} r={24} glow={0.6} opacity={boxOp * Math.min(1, exD * 4)} />);
          cut.push(
            <Label key="xDL" x={END_DONE.x + 36} y={END_DONE.y} anchor="start" size={30} color={AMBER} opacity={boxOp * span(exD, 0.7, 1)}>
              {v(S.rename) > 0.5 ? 'end of input' : 'done'}
            </Label>,
          );
        }
        // line 9: the error rail carries both; a checker sorts them
        if (shared > 0.01) {
          cut.push(
            <Label key="eL" x={(SHARED_A.x + SPLIT.x) / 2 - 10} y={SPLIT.y + 50} size={30} font={mono} weight={700} color={INK} opacity={shared * boxOp}>
              E | Done
            </Label>,
          );
          const ride = v(S.ride);
          if (ride > 0.001 && ride < 0.999) {
            const p = errorRail(ride, true);
            cut.push(<DoneToken key="rideT" uid={UID} x={p.x} y={p.y} r={20} glow={0.7} opacity={boxOp * clamp01((1 - ride) * 10)} />);
          }
          const ch = v(S.checker);
          if (ch > 0.01) {
            cut.push(
              <g key="chk" opacity={ch * boxOp}>
                <rect x={SPLIT.x - 14} y={SPLIT.y - 14} width={28} height={28} transform={`rotate(45 ${SPLIT.x} ${SPLIT.y})`} fill="#1b2130" stroke={INK} strokeWidth={3} />
              </g>,
            );
          }
          const so = v(S.sortU);
          if (so > 0.001 && so < 0.999) {
            const a = boxOp * clamp01((1 - so) * 10);
            const pr = errorRail(so, false);
            const pd = errorRail(so, true);
            cut.push(redX('soF', pr.x, pr.y - (so < 0.5 ? 12 : 0), a));
            cut.push(<DoneToken key="soD" uid={UID} x={pd.x} y={pd.y + (so < 0.5 ? 12 : 0)} r={18} glow={0.6} opacity={a} />);
          }
        }
      }
    }
  }

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs uid={UID} />
      {els}
      {cut}
    </Camera>
  );
}
export const vizScene = () => scene;
