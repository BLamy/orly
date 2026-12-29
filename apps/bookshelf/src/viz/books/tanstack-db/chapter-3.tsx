// TanStack DB, chapter 3: a collection as two glass layers under the list; every read is a beam that stops at the first row it meets.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Arrow,
  BLUE,
  CastDefs,
  Clock,
  DIM,
  GREEN,
  Glow,
  INK,
  Label,
  MAG,
  Note,
  PINK,
  RED,
  ReqDot,
  RowCard,
  SERVER,
  Server,
  TxPill,
  breathe,
  clamp,
  lerp,
  smooth,
  span,
} from './cast';

const voice = voiceTrack(recording);
const P = 'tanstack-db-3';

// ───────────────────────── layout ─────────────────────────
const X0 = 260; // plates' front-left
const X1 = 940; // plates' front-right
const SKEW = 40; // how far the back edge leans right
const DEPTH = 20; // half the plate's visible depth
const COL = [350, 515, 680, 845]; // one column per key
const TITLES = ['buy milk', 'walk dog', 'pay rent', 'call Sam'];
const LIST_Y = 135;
const OPT_Y = 290;
const SYN_Y = 440;
const CARD_W = 150;
const CARD_H = 46;
const RX = 1120; // right column
const SRV = { x: 1060, y: 80, w: 120, h: 110 };
const PILL_Y = 370;
const PILL2_Y = 450;
const HANDLER_Y = 248;

// tx state codes
const NONE = 0;
const PENDING = 1;
const PERSISTING = 2;
const COMPLETED = 3;
const FAILED = 4;
const STATE_WORD = ['', 'pending', 'persisting', 'completed', 'failed'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel<number>(name, v);
  const cam = tl.channel<CameraState>('cam', { x: 742, y: 168, k: 1.32 }, cameraInterp);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const on = voice.on;
  const after = voice.after;

  // line 0: the tap, the server with no answer
  const listIn = ch('listIn');
  tl.tween(listIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const tap = ch('tap');
  tl.tween(tap, 1, { at: on(0, 'checkbox'), dur: 0.7, ease: ease.enter });
  const listTick = ch('listTick');
  tl.tween(listTick, 1, { at: on(0, 'checkbox') + 0.1, dur: 0.3, ease: ease.enter });
  const srvIn = ch('srvIn');
  tl.tween(srvIn, 1, { at: 0.1, dur: 0.6, ease: ease.enter });
  const dot0 = ch('dot0');
  tl.tween(dot0, 1, { at: on(0, 'updates'), dur: 1.0, ease: ease.move });
  const noAnswer = ch('noAnswer');
  tl.tween(noAnswer, 1, { at: on(0, 'server'), dur: 0.5, ease: ease.enter });
  tl.tween(noAnswer, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(cam, { x: 742, y: 178, k: 1.25 }, { at: 0, dur: voice.on(0, 'machinery'), ease: ease.linear });
  const lift = ch('lift');
  tl.tween(lift, 1, { at: on(0, 'machinery'), dur: 1.0, ease: ease.move });
  tl.tween(cam, { x: 740, y: 200, k: 1.18 }, { at: on(0, 'machinery'), dur: 2.0, ease: ease.move });

  // line 1: two layers
  tl.tween(cam, CAMERA_HOME, { at: on(1, 'two layers'), dur: 1.4, ease: ease.move });
  const names = ch('names');
  tl.tween(names, 1, { at: on(1, 'two layers'), dur: 0.5, ease: ease.enter });
  const syn = ch('syn');
  tl.tween(syn, 1, { at: on(1, 'bottom layer'), dur: 0.9, ease: ease.move });
  const synSub = ch('synSub');
  tl.tween(synSub, 1, { at: on(1, 'rows your backend'), dur: 0.5, ease: ease.enter });
  const opt = ch('opt');
  tl.tween(opt, 1, { at: on(1, 'top layer'), dur: 0.9, ease: ease.move });
  const optSub = ch('optSub');
  tl.tween(optSub, 1, { at: on(1, 'writes that'), dur: 0.5, ease: ease.enter });
  const optWalk = ch('optWalk');
  tl.tween(optWalk, 1, { at: on(1, 'top layer') + 0.4, dur: 0.6, ease: ease.enter });

  // line 2: reads look down through both
  const beams = ch('beams');
  tl.tween(beams, 1, { at: on(2, 'looks down'), dur: 1.0, ease: ease.draw });
  const rule1 = ch('rule1');
  tl.tween(rule1, 1, { at: on(2, 'A row written'), dur: 0.5, ease: ease.enter });
  const optPay = ch('optPay');
  tl.tween(optPay, 1, { at: on(2, 'deleted'), dur: 0.6, ease: ease.enter });
  const payGone = ch('payGone');
  tl.tween(payGone, 1, { at: on(2, 'is gone'), dur: 0.5, ease: ease.move });
  const rule2 = ch('rule2');
  tl.tween(rule2, 1, { at: on(2, 'deleted'), dur: 0.5, ease: ease.enter });
  const rule3 = ch('rule3');
  tl.tween(rule3, 1, { at: on(2, 'Otherwise'), dur: 0.5, ease: ease.enter });
  const rulesOut = ch('rulesOut');
  tl.tween(rulesOut, 1, { at: voice.at(3) + 0.8, dur: 0.6, ease: ease.move });
  const subsOut = ch('subsOut');
  tl.tween(subsOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.move });
  const beamsDim = ch('beamsDim');
  tl.tween(beamsDim, 1, { at: voice.at(3), dur: 0.8, ease: ease.move });

  // line 3: an insert lands in the top layer only
  const optSam = ch('optSam');
  tl.tween(optSam, 1, { at: on(3, 'lands') - 0.15, dur: 0.6, ease: ease.enter });
  const listSam = ch('listSam');
  tl.tween(listSam, 1, { at: after(3, 'lands') + 0.1, dur: 0.4, ease: ease.enter });
  const topOnly = ch('topOnly');
  tl.tween(topOnly, 1, { at: on(3, 'nowhere else'), dur: 0.5, ease: ease.enter });
  tl.tween(topOnly, 0, { at: on(3, 'mutation handler'), dur: 0.5, ease: ease.move });
  const rerender = ch('rerender');
  tl.tween(rerender, 1, { at: on(3, 're-renders'), dur: 1.0, ease: ease.linear });
  const handler = ch('handler');
  tl.tween(handler, 1, { at: on(3, 'mutation handler'), dur: 0.5, ease: ease.pop });
  const req = ch('req');
  tl.tween(req, 1, { at: on(3, 'starts'), dur: 0.9, ease: ease.move });
  const handlerNote = ch('handlerNote');
  tl.tween(handlerNote, 1, { at: on(3, 'mutation handler') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(handlerNote, 0, { at: voice.at(4) + 1.2, dur: 0.5, ease: ease.move });

  // line 4–5: the transaction
  const tx = ch('tx', NONE);
  const pill = ch('pill');
  tl.tween(pill, 1, { at: on(4, 'opened'), dur: 0.5, ease: ease.pop });
  tl.set(tx, PENDING, on(4, 'opened'));
  const fnLabel = ch('fnLabel');
  tl.tween(fnLabel, 1, { at: on(4, 'your mutation function'), dur: 0.5, ease: ease.move });
  const commit = ch('commit');
  tl.tween(commit, 1, { at: on(4, 'commit'), dur: 1.2, ease: ease.draw });
  tl.set(tx, PERSISTING, on(5, 'persisting') - 0.1);
  const notWaiting = ch('notWaiting');
  tl.tween(notWaiting, 1, { at: on(5, 'The interface'), dur: 2.4, ease: ease.linear });

  // line 6: yes → synced; the optimistic copy evaporates
  const back = ch('back');
  tl.tween(back, 1, { at: on(6, 'server says yes'), dur: 1.1, ease: ease.move });
  tl.set(tx, COMPLETED, on(6, 'yes'));
  const synSam = ch('synSam');
  tl.tween(synSam, 1, { at: on(6, 'syncs'), dur: 0.8, ease: ease.enter });
  const wins = ch('wins');
  tl.tween(wins, 1, { at: on(6, 'synced data wins'), dur: 0.5, ease: ease.pop });
  tl.tween(wins, 0, { at: voice.at(7) + 0.6, dur: 0.5, ease: ease.move });
  const evap = ch('evap');
  tl.tween(evap, 1, { at: on(6, 'simply') - 0.1, dur: 1.3, ease: ease.move });
  const commitOut = ch('commitOut');
  tl.tween(commitOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });

  // line 7: a hidden flag flips
  const pin = ch('pin');
  tl.tween(pin, 1, { at: on(7, 'nothing moves'), dur: 0.5, ease: ease.enter });
  const flag = ch('flag');
  tl.tween(flag, 1, { at: on(7, 'hidden flag'), dur: 0.4, ease: ease.enter });
  const flip = ch('flip');
  tl.tween(flip, 1, { at: on(7, 'flips'), dur: 0.5, ease: ease.move });
  const handRest = ch('handRest');
  tl.tween(handRest, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });
  tl.tween(handRest, 0, { at: voice.at(8), dur: 0.5, ease: ease.move });
  const handOut = ch('handOut');
  tl.tween(handOut, 1, { at: voice.at(9) + 0.6, dur: 0.6, ease: ease.move });
  const txLabelOut = ch('txLabelOut');
  tl.tween(txLabelOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const l7Out = ch('l7Out');
  tl.tween(l7Out, 1, { at: voice.at(8), dur: 0.6, ease: ease.move });

  // line 8: an edit, and the server says no
  tl.set(tx, PENDING, on(8, 'other ending'));
  const editTag = ch('editTag');
  tl.tween(editTag, 1, { at: on(8, 'edit'), dur: 0.5, ease: ease.enter });
  tl.set(tx, PERSISTING, on(8, 'same way'));
  const req2 = ch('req2');
  tl.tween(req2, 1, { at: on(8, 'same way'), dur: 0.9, ease: ease.move });
  const no = ch('no');
  tl.tween(no, 1, { at: on(8, 'server says no'), dur: 0.9, ease: ease.move });
  const noLabel = ch('noLabel');
  tl.tween(noLabel, 1, { at: on(8, 'says no'), dur: 0.4, ease: ease.pop });

  // line 9: failed; the top layer is rebuilt from what is still alive
  tl.set(tx, FAILED, on(9, 'fails'));
  const sweep = ch('sweep');
  tl.tween(sweep, 1, { at: on(9, 'top layer'), dur: 1.8, ease: ease.move });
  const alive = ch('alive');
  tl.tween(alive, 1, { at: on(9, 'transactions still'), dur: 0.5, ease: ease.enter });
  const rebuilt = ch('rebuilt');
  tl.tween(rebuilt, 1, { at: on(9, 'rebuilt'), dur: 0.5, ease: ease.enter });
  tl.tween(optWalk, 0, { at: on(9, 'vanishes') - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(listTick, 0, { at: on(9, 'falls back'), dur: 0.4, ease: ease.move });

  // line 10: two pending transactions share a row
  const l9Out = ch('l9Out');
  tl.tween(l9Out, 1, { at: voice.at(10), dur: 0.6, ease: ease.move });
  const ab = ch('ab');
  tl.tween(ab, 1, { at: on(10, 'two pending'), dur: 0.6, ease: ease.enter });
  tl.tween(optWalk, 1, { at: on(10, 'two pending'), dur: 0.5, ease: ease.enter });
  tl.tween(listTick, 1, { at: on(10, 'two pending') + 0.1, dur: 0.3, ease: ease.enter });
  const abTag = ch('abTag');
  tl.tween(abTag, 1, { at: on(10, 'touched'), dur: 0.5, ease: ease.enter });
  const aFail = ch('aFail');
  tl.tween(aFail, 1, { at: on(10, 'rolling'), dur: 0.4, ease: ease.move });
  const link = ch('link');
  tl.tween(link, 1, { at: on(10, 'rolls back'), dur: 0.5, ease: ease.draw });
  const bFail = ch('bFail');
  tl.tween(bFail, 1, { at: on(10, 'the other'), dur: 0.4, ease: ease.move });
  tl.tween(optWalk, 0, { at: on(10, 'the other'), dur: 0.7, ease: ease.move });
  tl.tween(listTick, 0, { at: after(10, 'the other') - 0.2, dur: 0.3, ease: ease.move });
  const fate = ch('fate');
  tl.tween(fate, 1, { at: on(10, 'share a key'), dur: 0.5, ease: ease.pop });

  // line 11: the list steady between both endings
  const end = ch('end');
  tl.tween(end, 1, { at: on(11, 'interface') - 0.3, dur: 1.3, ease: ease.move });
  const yes = ch('yes');
  tl.tween(yes, 1, { at: on(11, 'truth'), dur: 0.8, ease: ease.draw });
  const nope = ch('nope');
  tl.tween(nope, 1, { at: on(11, 'catches up'), dur: 0.8, ease: ease.draw });

  return {
    tl, cam, clock, listIn, tap, listTick, srvIn, dot0, noAnswer, lift, names, syn, synSub, opt, optSub, optWalk, beams,
    subsOut, rule1, optPay, payGone, rule2, rule3, rulesOut, beamsDim, optSam, listSam, topOnly, rerender, handler, req,
    handlerNote, tx, pill, fnLabel, commit, notWaiting, back, synSam, wins, evap, commitOut, pin, flag, flip, l7Out,
    handRest, handOut, txLabelOut, editTag, req2, no, noLabel, sweep, alive, rebuilt, l9Out, ab, abTag, aFail, link, bFail, fate, end, yes, nope,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
/** A thick glass plate seen from slightly above. */
function Plate({ y, op, solid, glint }: { y: number; op: number; solid: boolean; glint: number }) {
  if (op <= 0.001) return null;
  const top = `M${X0},${y + DEPTH} L${X1},${y + DEPTH} L${X1 + SKEW},${y - DEPTH} L${X0 + SKEW},${y - DEPTH} Z`;
  const edge = `M${X0},${y + DEPTH} L${X1},${y + DEPTH} L${X1},${y + DEPTH + 12} L${X0},${y + DEPTH + 12} Z`;
  const gx = lerp(X0 - 80, X1 + 80, glint % 1);
  return (
    <g opacity={op}>
      <path d={top} fill={solid ? `url(#${P}-solid)` : `url(#${P}-glass)`} stroke={solid ? '#d6c3d0' : '#f472b6'} strokeWidth={solid ? 2.5 : 3} strokeDasharray={solid ? undefined : '12 8'} />
      <path d={edge} fill={solid ? '#5a2a4a' : '#f472b6'} opacity={solid ? 0.9 : 0.25} />
      <clipPath id={`${P}-clip-${solid ? 's' : 'o'}`}>
        <path d={top} />
      </clipPath>
      <g clipPath={`url(#${P}-clip-${solid ? 's' : 'o'})`}>
        <path d={`M${gx},${y + DEPTH} L${gx + 60},${y + DEPTH} L${gx + 60 + SKEW},${y - DEPTH} L${gx + SKEW},${y - DEPTH} Z`} fill="#ffffff" opacity={0.08} />
      </g>
    </g>
  );
}

const cardY = (plateY: number) => plateY - CARD_H / 2 - 2;
const colX = (i: number) => COL[i] + SKEW / 2;

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(scene.clock);
  const end = smooth(v(scene.end));
  const keep = 1 - end;
  const syn = v(scene.syn);
  const opt = v(scene.opt);
  const optWalk = v(scene.optWalk);
  const optPay = v(scene.optPay);
  const optSam = v(scene.optSam);
  const evap = v(scene.evap);
  const synSam = v(scene.synSam);
  const listTick = v(scene.listTick);
  const payGone = v(scene.payGone);
  const listSam = v(scene.listSam);
  const flip = v(scene.flip);
  const tx = Math.round(v(scene.tx));
  const l7Out = v(scene.l7Out);
  const l9Out = v(scene.l9Out);
  const beams = v(scene.beams) * keep;
  const beamsDim = v(scene.beamsDim);
  const lift = v(scene.lift);

  // what each layer holds, per key
  const optHas = [0, optWalk * opt, optPay * opt, optSam * (1 - evap)];
  const synHas = [syn, syn, syn, synSam];

  // the list: horizontal over the plates, then a phone in the middle at the end
  const listCard = (i: number) => {
    const hx = colX(i);
    const hy = LIST_Y - lift * 8;
    const order = [0, 1, -1, 2][i];
    const vx = 640;
    const vy = 210 + 74 * Math.max(0, order);
    return { x: lerp(hx, vx, end), y: lerp(hy, vy, end) };
  };
  const listOp = v(scene.listIn);
  const shown = [1, 1, 1 - payGone, listSam];

  // request dots
  const listToSrv = (u: number) => ({ x: lerp(colX(1) + 40, SRV.x - 14, u), y: lerp(LIST_Y, SRV.y + 55, u) - Math.sin(Math.PI * u) * 30 });
  const handlerTop = HANDLER_Y - 32;
  const dot0 = v(scene.dot0);
  const req = v(scene.req);
  const back = v(scene.back);
  const req2 = v(scene.req2);
  const no = v(scene.no);
  const srvBottom = SRV.y + SRV.h;

  const pillWord = STATE_WORD[tx];
  const pillOp = v(scene.pill) * keep * (tx === NONE ? 0 : 1) * (1 - l9Out) * (1 - v(scene.handRest));
  const handlerOp = v(scene.handler) * keep * (1 - v(scene.handRest)) * (1 - v(scene.handOut));
  const fnLabel = v(scene.fnLabel);
  const commit = v(scene.commit) * (1 - v(scene.commitOut));

  // beams: from a list card down to the first layer that holds the key
  const beamHit = (i: number) => {
    if (optHas[i] > 0.5) return cardY(OPT_Y) - CARD_H / 2;
    if (synHas[i] > 0.5) return cardY(SYN_Y) - CARD_H / 2;
    return SYN_Y + DEPTH;
  };

  const rulesOut = v(scene.rulesOut);
  const sweep = v(scene.sweep);
  const ab = v(scene.ab) * keep;
  const aFail = v(scene.aFail);
  const bFail = v(scene.bFail);
  const link = v(scene.link);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <defs>
        <linearGradient id={`${P}-solid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b3058" />
          <stop offset="1" stopColor="#3a1830" />
        </linearGradient>
        <linearGradient id={`${P}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f9a8d4" stopOpacity="0.16" />
          <stop offset="1" stopColor="#f9a8d4" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={`${P}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d6" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fff6d6" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {/* the two layers */}
      <Plate y={SYN_Y} op={syn * keep} solid glint={clock * 0.07} />
      <Plate y={OPT_Y} op={opt * keep} solid={false} glint={clock * 0.07 + 0.5} />
      {/* rebuild sweep across the top layer */}
      {sweep > 0 && sweep < 1 && keep > 0 && (
        <path
          d={`M${lerp(X0, X1, sweep) - 8},${OPT_Y + DEPTH} L${lerp(X0, X1, sweep) + 8},${OPT_Y + DEPTH} L${lerp(X0, X1, sweep) + 8 + SKEW},${OPT_Y - DEPTH} L${lerp(X0, X1, sweep) - 8 + SKEW},${OPT_Y - DEPTH} Z`}
          fill={PINK}
          opacity={0.8 * Math.sin(Math.PI * sweep)}
        />
      )}

      {/* rows in the synced layer */}
      {[0, 1, 2, 3].map((i) =>
        synHas[i] > 0.001 ? (
          <RowCard key={`s${i}`} p={P} x={colX(i)} y={cardY(SYN_Y) + (1 - smooth(synHas[i])) * 30} w={CARD_W} h={CARD_H} title={TITLES[i]} size={22} check={i < 3 ? 0 : undefined} op={smooth(synHas[i]) * keep} hot={i === 3 ? Math.sin(Math.PI * clamp(synSam)) * 0.8 : 0} hotColor={GREEN} />
        ) : null,
      )}
      {/* rows in the optimistic layer */}
      {optWalk * opt * keep > 0.001 && <RowCard p={P} x={colX(1)} y={cardY(OPT_Y) - (1 - optWalk) * 16} w={CARD_W} h={CARD_H} title={TITLES[1]} size={22} check={1} optimistic={1} op={optWalk * opt * keep} hot={v(scene.editTag) * (1 - v(scene.sweep)) * (0.6 + 0.4 * breathe(clock, 1))} hotColor={BLUE} />}
      {optPay * opt * keep > 0.001 && <RowCard p={P} x={colX(2)} y={cardY(OPT_Y)} w={CARD_W} h={CARD_H} title={TITLES[2]} size={22} check={0} optimistic={1} struck={optPay} op={optPay * opt * keep} hot={sweep > 0.5 && sweep < 1 ? Math.sin(Math.PI * (sweep - 0.5) * 2) : 0} hotColor={PINK} />}
      {optSam * (1 - evap) * keep > 0.001 && (
        <RowCard p={P} x={colX(3)} y={cardY(OPT_Y) - (1 - smooth(optSam)) * 160 - evap * 50} w={CARD_W} h={CARD_H} title={TITLES[3]} size={22} optimistic={1} op={smooth(optSam) * (1 - evap) * keep} />
      )}
      <Note x={colX(3)} y={cardY(OPT_Y) - 50} text="insert: top layer only" op={v(scene.topOnly) * keep} size={22} />
      {v(scene.topOnly) > 0 && <rect x={X0 - 8} y={SYN_Y - DEPTH - 60} width={X1 - X0 + SKEW + 16} height={DEPTH * 2 + 72} rx={14} fill="none" stroke={INK} strokeOpacity={0.5 * v(scene.topOnly)} strokeWidth={2} strokeDasharray="4 6" />}

      {/* beams: each read looks down through both layers */}
      {beams > 0.001 &&
        [0, 1, 2, 3].map((i) => {
          const sh = shown[i] * (i === 3 ? listSam : 1);
          const top = LIST_Y + CARD_H / 2;
          const deleted = optHas[i] > 0.5 && i === 2;
          const hit = beamHit(i);
          if (i === 3 && listSam <= 0.01) return null;
          const len = lerp(top, hit, i === 3 ? 1 : v(scene.beams));
          const op = beams * (1 - beamsDim * 0.6) * (deleted ? 0.9 : Math.max(0.3, sh));
          return (
            <g key={`b${i}`} opacity={op}>
              <rect x={colX(i) - 26} y={top} width={52} height={Math.max(0, len - top)} fill={`url(#${P}-beam)`} />
              <line x1={colX(i)} y1={top} x2={colX(i)} y2={len} stroke={deleted ? RED : '#fff1c2'} strokeWidth={2.5} />
              {v(scene.beams) >= 1 && <ellipse cx={colX(i)} cy={hit} rx={44} ry={8} fill={deleted ? RED : '#fff1c2'} opacity={0.6} />}
            </g>
          );
        })}

      {/* layer names */}
      <Label x={X0 - 22} y={LIST_Y} text="list" size={30} anchor="end" op={v(scene.names) * keep} weight={800} />
      <Label x={X0 - 22} y={OPT_Y - 14} text="optimistic" size={28} anchor="end" color="#f9a8d4" op={opt * keep} weight={800} />
      <Note x={X0 - 22} y={OPT_Y + 18} text="not confirmed yet" anchor="end" op={v(scene.optSub) * keep * (1 - v(scene.subsOut))} size={20} />
      <Label x={X0 - 22} y={SYN_Y - 14} text="synced" size={28} anchor="end" op={syn * keep} weight={800} />
      <Note x={X0 - 22} y={SYN_Y + 16} text="confirmed by" anchor="end" op={v(scene.synSub) * keep * (1 - v(scene.subsOut))} size={20} />
      <Note x={X0 - 22} y={SYN_Y + 40} text="the backend" anchor="end" op={v(scene.synSub) * keep * (1 - v(scene.subsOut))} size={20} />

      {/* the list (what the user sees) */}
      {listOp > 0.001 && (
        <g opacity={listOp}>
          {end < 1 && (
            <g opacity={1 - end}>
              <rect x={X0 - 4} y={LIST_Y - 40 - lift * 8} width={X1 - X0 + SKEW + 8} height={80} rx={18} fill="#121722" stroke="#6b7893" strokeWidth={3} />
            </g>
          )}
          {end > 0 && (
            <g opacity={end}>
              <rect x={640 - 150} y={150} width={300} height={278} rx={28} fill="#121722" stroke="#6b7893" strokeWidth={3} />
            </g>
          )}
          {[0, 1, 2, 3].map((i) => {
            const op = shown[i] * (i === 2 ? 1 : 1);
            if (op <= 0.001) return null;
            const { x, y } = listCard(i);
            const optimisticEdge = i === 3 ? 1 - flip : i === 1 ? listTick : 0;
            return (
              <RowCard
                key={`l${i}`}
                p={P}
                x={x}
                y={y}
                w={lerp(CARD_W, 250, end)}
                h={lerp(CARD_H, 54, end)}
                title={TITLES[i]}
                size={22}
                check={i < 3 ? (i === 1 ? listTick : 0) : undefined}
                optimistic={optimisticEdge * (1 - end)}
                op={op * (i === 2 ? 1 - payGone : 1)}
                hot={i === 3 ? Math.max(Math.sin(Math.PI * v(scene.rerender)), v(scene.notWaiting) > 0 && v(scene.notWaiting) < 1 ? 0.5 + 0.5 * Math.sin(v(scene.notWaiting) * Math.PI * 4) : 0, v(scene.pin) * (1 - l7Out)) : 0}
                hotColor={i === 3 && v(scene.pin) > 0 ? INK : PINK}
              />
            );
          })}
          {/* the tap */}
          {v(scene.tap) > 0 && v(scene.tap) < 1 && <circle cx={colX(1) - CARD_W / 2 + CARD_H / 2} cy={LIST_Y} r={10 + 40 * v(scene.tap)} fill="none" stroke="#ffffff" strokeWidth={3} opacity={1 - v(scene.tap)} />}
        </g>
      )}
      <Note x={X0 + 14} y={LIST_Y - 62} text="made-up todos" anchor="start" op={listOp * keep} size={20} />

      {/* the rules of a read */}
      {[
        { op: v(scene.rule1), a: 'written up top wins', b: '', c: '#f9a8d4' },
        { op: v(scene.rule2), a: 'deleted up top = gone', b: '', c: RED },
        { op: v(scene.rule3), a: 'otherwise:', b: 'the synced row', c: INK },
      ].map((r, i) => (
        <g key={i} opacity={r.op * (1 - rulesOut) * keep}>
          <Label x={RX} y={268 + i * 70} text={r.a} size={22} color={r.c} weight={700} />
          {r.b && <Label x={RX} y={296 + i * 70} text={r.b} size={22} color={r.c} weight={700} />}
        </g>
      ))}

      {/* the server */}
      <Server p={P} x={SRV.x} y={SRV.y} w={SRV.w} h={SRV.h} slots={3} op={v(scene.srvIn) * keep} clock={clock} />
      <Label x={SRV.x + SRV.w / 2} y={SRV.y - 22} text="server" size={26} color={SERVER} op={v(scene.srvIn) * keep * (1 - v(scene.noLabel) * (1 - v(scene.handOut))) * (1 - v(scene.rule1) * (1 - v(scene.rulesOut)))} />
      {v(scene.noAnswer) > 0.001 && (
        <g opacity={v(scene.noAnswer)}>
          <Clock x={RX - 76} y={srvBottom + 26} r={13} turn={clock * 0.9} color={INK} />
          <Label x={RX - 56} y={srvBottom + 26} text="no answer yet" size={21} anchor="start" weight={600} />
        </g>
      )}
      {dot0 > 0 && v(scene.noAnswer) > 0.001 && <ReqDot p={P} {...listToSrv(smooth(dot0))} r={8} op={v(scene.noAnswer)} />}

      {/* the mutation handler */}
      {handlerOp > 0.001 && (
        <g opacity={handlerOp}>
          <rect x={RX - 105} y={HANDLER_Y - 32} width={210} height={64} rx={14} fill="#161b27" stroke={BLUE} strokeWidth={3} />
          <g opacity={1 - fnLabel}>
            <Label x={RX} y={HANDLER_Y} text="mutation handler" size={22} weight={700} halo={false} />
          </g>
          <g opacity={fnLabel}>
            <Label x={RX} y={HANDLER_Y} text="mutation function" size={21} weight={700} halo={false} />
          </g>
          <Note x={RX} y={HANDLER_Y + 50} text="your code that saves it" op={v(scene.handlerNote)} size={20} />
          {/* handler → server */}
          <Arrow a={[RX, handlerTop - 4]} b={[RX, srvBottom + 8]} color={BLUE} width={3.5} head={11} op={0.9} />
        </g>
      )}
      {/* pill → handler on commit */}
      <Arrow a={[RX, PILL_Y - 34]} b={[RX, HANDLER_Y + 36]} color={BLUE} width={3.5} head={11} u={commit} op={keep * (tx === NONE ? 0 : 1) * (1 - l9Out)} />
      {/* request out: handler → server, waiting there while persisting */}
      {req > 0 && back < 0.02 && keep > 0 && <ReqDot p={P} x={RX} y={lerp(handlerTop, srvBottom + 2, smooth(req))} r={8} op={1} />}
      {/* yes: back down to the synced layer */}
      {back > 0.02 && back < 1 && (
        <g>
          <ReqDot p={P} x={lerp(RX, colX(3), smooth(back))} y={lerp(srvBottom + 2, cardY(SYN_Y), smooth(back)) - Math.sin(Math.PI * back) * 40} r={11} color={GREEN} />
          <path d={`M${lerp(RX, colX(3), smooth(back)) - 5},${lerp(srvBottom + 2, cardY(SYN_Y), smooth(back)) - Math.sin(Math.PI * back) * 40} l4,4 l7,-8`} fill="none" stroke="#06281a" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
      {/* the edit goes out, and comes back no */}
      {req2 > 0 && no < 0.02 && keep > 0 && <ReqDot p={P} x={RX} y={lerp(handlerTop, srvBottom + 2, smooth(req2))} r={8} />}
      {no > 0.02 && no < 1 && (
        <g>
          <ReqDot p={P} x={RX} y={lerp(srvBottom + 2, PILL_Y - 30, smooth(no))} r={11} color={RED} />
        </g>
      )}
      <Label x={SRV.x + SRV.w / 2} y={SRV.y - 22} text="server: no" size={26} color={RED} op={v(scene.noLabel) * (1 - v(scene.handOut)) * keep} weight={800} />

      {/* the transaction */}
      <Note x={RX - 108} y={PILL_Y} anchor="end" text={v(scene.editTag) > 0.5 ? 'edit: walk dog' : 'transaction'} op={pillOp * (tx >= PENDING ? 1 : 0) * Math.max(1 - v(scene.txLabelOut), v(scene.editTag))} size={21} />
      <TxPill x={RX} y={PILL_Y} state={pillWord} size={24} w={190} op={pillOp} />

      {/* synced data wins: the copy up top evaporates */}
      <Label x={colX(3)} y={(OPT_Y + DEPTH + 12 + cardY(SYN_Y) - CARD_H / 2) / 2} text="synced data wins" size={26} color={GREEN} op={v(scene.wins) * keep} weight={800} />

      {/* the hidden flag */}
      {v(scene.flag) * (1 - l7Out) > 0.001 && (
        <g opacity={v(scene.flag) * (1 - l7Out)}>
          <line x1={colX(3)} y1={LIST_Y + CARD_H / 2 + 4} x2={colX(3)} y2={LIST_Y + 70} stroke={DIM} strokeWidth={2} strokeDasharray="3 4" />
          <rect x={colX(3) + 30 - 100} y={LIST_Y + 70} width={200} height={94} rx={14} fill="#161b27" stroke={DIM} strokeWidth={2} />
          <Label x={colX(3) + 30} y={LIST_Y + 92} text="hidden flag:" size={20} color={DIM} weight={600} halo={false} />
          <Label x={colX(3) + 30} y={LIST_Y + 116} text="pending local write?" size={20} weight={600} halo={false} />
          <Label x={colX(3) + 30} y={LIST_Y + 146} text="yes" size={26} color="#f9a8d4" weight={800} op={1 - flip} halo={false} />
          <Label x={colX(3) + 30} y={LIST_Y + 146} text="no" size={26} color={GREEN} weight={800} op={flip} halo={false} />
        </g>
      )}

      {/* line 9: rebuilt from the transactions still alive */}
      {v(scene.alive) * (1 - l9Out) * keep > 0.001 && (
        <g opacity={v(scene.alive) * (1 - l9Out) * keep}>
          <line x1={RX - 70} y1={PILL2_Y} x2={colX(2) + CARD_W / 2} y2={cardY(OPT_Y)} stroke={DIM} strokeWidth={2} strokeDasharray="4 5" />
          <TxPill x={RX} y={PILL2_Y} state="pending" size={24} w={190} />
        </g>
      )}
      <Label x={600} y={(OPT_Y + DEPTH + 12 + cardY(SYN_Y) - CARD_H / 2) / 2} text="rebuilt from live transactions" size={24} color={INK} op={v(scene.rebuilt) * (1 - l9Out) * keep} weight={700} />

      {/* line 10: A and B share a row */}
      {ab > 0.001 && (
        <g opacity={ab}>
          {[
            { y: PILL_Y, name: 'A', fail: aFail },
            { y: PILL2_Y, name: 'B', fail: bFail },
          ].map((t) => (
            <g key={t.name}>
              <line x1={RX - 96} y1={t.y} x2={colX(1) + CARD_W / 2 + 4} y2={cardY(OPT_Y) + (t.name === 'A' ? -8 : 8)} stroke={t.fail > 0.5 ? RED : DIM} strokeWidth={2.5} />
              <TxPill x={RX} y={t.y} state={t.fail > 0.5 ? 'failed' : 'pending'} prefix={`${t.name}: `} size={24} w={200} />
            </g>
          ))}
          {link > 0 && <path d={`M${RX + 112},${PILL_Y} C${RX + 150},${PILL_Y + 20} ${RX + 150},${PILL2_Y - 20} ${RX + 112},${PILL2_Y}`} fill="none" stroke={RED} strokeWidth={4} strokeDasharray={140} strokeDashoffset={140 * (1 - link)} />}
        </g>
      )}
      <Label x={600} y={205} text="A and B touch the same row" size={26} op={v(scene.abTag) * keep} weight={700} />
      <Label x={RX} y={282} text="same row =" size={28} color={RED} op={v(scene.fate) * keep} weight={800} />
      <Label x={RX} y={316} text="same fate" size={28} color={RED} op={v(scene.fate) * keep} weight={800} />

      {/* line 11: both endings meet at the list */}
      {end > 0.001 && (
        <g>
          <Glow x={640} y={290} r={260} color={MAG} op={end * (0.6 + 0.2 * breathe(clock, 3))} />
          <Arrow a={[110, 300]} b={[500, 300]} color={GREEN} width={5} u={v(scene.yes)} op={1} head={16} />
          <Label x={300} y={240} text="yes:" size={30} color={GREEN} op={smooth(span(v(scene.yes), 0.2, 0.6))} weight={800} />
          <Label x={300} y={350} text="row becomes synced" size={26} color={GREEN} op={smooth(span(v(scene.yes), 0.3, 0.7))} weight={700} />
          <Arrow a={[1170, 300]} b={[780, 300]} color={RED} width={5} u={v(scene.nope)} op={1} head={16} />
          <Label x={980} y={240} text="no:" size={30} color={RED} op={smooth(span(v(scene.nope), 0.2, 0.6))} weight={800} />
          <Label x={980} y={350} text="write rolled back" size={26} color={RED} op={smooth(span(v(scene.nope), 0.3, 0.7))} weight={700} />
          <Label x={640} y={460} text="list" size={28} op={end} weight={700} color={DIM} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
