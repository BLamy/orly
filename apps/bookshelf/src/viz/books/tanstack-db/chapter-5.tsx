// TanStack DB, chapter 5: the production machine (browser, app server, Electric, Postgres) and the txid claim ticket that ends one write.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Arrow,
  BLUE,
  CARD,
  CastDefs,
  DELTA,
  DIM,
  DeltaChip,
  FONT,
  GREEN,
  Glow,
  INK,
  Label,
  MAG,
  MONO,
  Note,
  PINK,
  RED,
  ReqDot,
  RowCard,
  SERVER,
  Server,
  StoreBox,
  clamp,
  lerp,
  pathD,
  quad,
  smooth,
  span,
  stag,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const P = 'tanstack-db-5';

// ───────────────────────── layout ─────────────────────────
const BR = { x: 50, y: 130, w: 380, h: 380 }; // the browser
const COLL = { x: 72, y: 186, w: 336, h: 300 }; // its collection
const ROW_X = COLL.x + COLL.w / 2;
const SYN_Y = [244, 296, 348];
const NEW_Y = 420;
const NEW_X = 172;
const TICKET: Pt = [330, NEW_Y];
const APP = { x: 480, y: 80, w: 320, h: 120 };
const APP_OPEN_H = 210;
const EL = { x: 760, y: 340, w: 160, h: 96 };
const PIPE_Y = 388;
const PG = { cx: 1140, top: 240, w: 170, h: 230 };
const LOG_X0 = EL.x + EL.w;
const LOG_X1 = PG.cx - PG.w / 2;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel<number>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const on = voice.on;
  const at = voice.at;

  // line 0: so far, asked and answered; now a sync service pushes changes
  const base = ch('base');
  tl.tween(base, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const ask = ch('ask');
  tl.tween(ask, 1, { at: on(0, 'answered'), dur: 0.8, ease: ease.draw });
  const pg = ch('pg');
  tl.tween(pg, 1, { at: on(0, 'production'), dur: 0.6, ease: ease.enter });
  const el = ch('el');
  tl.tween(el, 1, { at: on(0, 'sync service'), dur: 0.7, ease: ease.move });
  const log = ch('log');
  tl.tween(log, 1, { at: on(0, 'change log'), dur: 0.7, ease: ease.draw });
  const fan = ch('fan');
  tl.tween(fan, 1, { at: on(0, 'pushes'), dur: 1.0, ease: ease.move });

  // line 1: the production wiring
  const fanOut = ch('fanOut');
  tl.tween(fanOut, 1, { at: on(1, 'production'), dur: 0.8, ease: ease.move });
  const askOut = ch('askOut');
  tl.tween(askOut, 1, { at: on(1, 'production'), dur: 0.6, ease: ease.move });
  const appName = ch('appName');
  tl.tween(appName, 1, { at: on(1, 'app server'), dur: 0.6, ease: ease.move });
  const writes = ch('writes');
  tl.tween(writes, 1, { at: on(1, 'handling writes'), dur: 0.5, ease: ease.pop });
  const beside = ch('beside');
  tl.tween(beside, 1, { at: on(1, 'Beside'), dur: 1.4, ease: ease.linear });
  const syncEngine = ch('syncEngine');
  tl.tween(syncEngine, 1, { at: on(1, 'a sync engine'), dur: 0.5, ease: ease.enter });
  const replName = ch('replName');
  tl.tween(replName, 1, { at: on(1, 'replication'), dur: 0.5, ease: ease.move });

  // line 2: a shape
  const table = ch('table');
  tl.tween(table, 1, { at: on(2, 'collection'), dur: 0.6, ease: ease.enter });
  const shape = ch('shape');
  tl.tween(shape, 1, { at: on(2, 'shape'), dur: 0.6, ease: ease.draw });
  const shapeName = ch('shapeName');
  tl.tween(shapeName, 1, { at: on(2, 'shape') + 0.1, dur: 0.5, ease: ease.enter });
  const streamName = ch('streamName');
  tl.tween(streamName, 1, { at: on(2, 'streams'), dur: 0.5, ease: ease.enter });
  const firstLoad = ch('firstLoad');
  tl.tween(firstLoad, 1, { at: on(2, 'first load'), dur: 1.0, ease: ease.linear });
  const changes = ch('changes');
  tl.tween(changes, 1, { at: on(2, 'every change'), dur: 1.4, ease: ease.linear });
  const flTag = ch('flTag');
  tl.tween(flTag, 1, { at: on(2, 'first load'), dur: 0.5, ease: ease.enter });
  const l2Out = ch('l2Out');
  tl.tween(l2Out, 1, { at: at(3) + 1.0, dur: 0.6, ease: ease.move });

  // line 3: a write starts as before
  const newRow = ch('newRow');
  tl.tween(newRow, 1, { at: on(3, 'lands') - 0.1, dur: 0.6, ease: ease.enter });
  const screen = ch('screen');
  tl.tween(screen, 1, { at: on(3, 'screen updates'), dur: 0.8, ease: ease.linear });
  const post = ch('post');
  tl.tween(post, 1, { at: on(3, 'post'), dur: 1.0, ease: ease.move });

  // line 4: the server reads the transaction id inside the insert
  const open = ch('open');
  tl.tween(open, 1, { at: on(4, 'one extra'), dur: 0.8, ease: ease.move });
  const stepInsert = ch('stepInsert');
  tl.tween(stepInsert, 1, { at: on(4, 'Inside'), dur: 0.5, ease: ease.enter });
  const stepAsk = ch('stepAsk');
  tl.tween(stepAsk, 1, { at: on(4, 'asks Postgres'), dur: 0.5, ease: ease.enter });
  const toPg = ch('toPg');
  tl.tween(toPg, 1, { at: on(4, 'asks Postgres'), dur: 0.9, ease: ease.draw });
  const gotId = ch('gotId');
  tl.tween(gotId, 1, { at: on(4, 'transaction id') - 0.1, dur: 0.5, ease: ease.pop });
  const resp = ch('resp');
  tl.tween(resp, 1, { at: on(4, 'returns'), dur: 1.4, ease: ease.move });

  // line 5: a claim ticket; the client waits for 123 in the stream
  const close = ch('close');
  tl.tween(close, 1, { at: at(5) + 0.3, dur: 0.7, ease: ease.move });
  const claim = ch('claim');
  tl.tween(claim, 1, { at: on(5, 'claim ticket'), dur: 1.2, ease: ease.linear });
  const keeps = ch('keeps');
  tl.tween(keeps, 1, { at: on(5, 'keeps'), dur: 1.2, ease: ease.linear });
  const watch = ch('watch');
  tl.tween(watch, 1, { at: on(5, 'waits'), dur: 0.5, ease: ease.enter });

  // line 6: the change flows round, carrying 123; the ticket matches
  const flow = ch('flow');
  tl.tween(flow, 1, { at: on(6, 'flows'), dur: 1.0, ease: ease.move }); // Postgres → log
  tl.tween(flow, 2, { at: on(6, 'through Electric'), dur: 1.0, ease: ease.move }); // → Electric
  tl.tween(flow, 3, { at: on(6, 'into the shape'), dur: 1.6, ease: ease.move }); // → down the stream
  const txTag = ch('txTag');
  tl.tween(txTag, 1, { at: on(6, 'carrying'), dur: 0.5, ease: ease.pop });
  const match = ch('match');
  tl.tween(match, 1, { at: on(6, 'Ticket matched') - 0.1, dur: 0.8, ease: ease.move });
  const solid = ch('solid');
  tl.tween(solid, 1, { at: on(6, 'overlay swaps'), dur: 0.8, ease: ease.move });

  // line 7: why the ceremony: no ticket blinks; with the ticket it is seamless
  const machineOut = ch('machineOut');
  tl.tween(machineOut, 1, { at: on(7, 'ceremony') - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(machineOut, 0, { at: at(8), dur: 0.8, ease: ease.move });
  const cmp = ch('cmp');
  tl.tween(cmp, 1, { at: on(7, 'ceremony'), dur: 0.6, ease: ease.enter });
  tl.tween(cmp, 0, { at: at(8) - 0.3, dur: 0.5, ease: ease.move });
  const heads = ch('heads');
  tl.tween(heads, 1, { at: on(7, 'Without'), dur: 0.5, ease: ease.enter });
  const dropped = ch('dropped');
  tl.tween(dropped, 1, { at: on(7, 'dropped'), dur: 0.3, ease: ease.move });
  const arrived = ch('arrived');
  tl.tween(arrived, 1, { at: on(7, 'arrived'), dur: 0.4, ease: ease.move });
  const blink = ch('blink');
  tl.tween(blink, 1, { at: on(7, 'blink'), dur: 0.4, ease: ease.pop });
  const seamless = ch('seamless');
  tl.tween(seamless, 1, { at: on(7, 'seamless'), dur: 0.4, ease: ease.pop });

  // line 8: every other browser gets the same message
  const tiles = ch('tiles');
  tl.tween(tiles, 1, { at: at(8), dur: 0.9, ease: ease.move });
  const msg = ch('msg');
  tl.tween(msg, 1, { at: on(8, 'gets'), dur: 1.6, ease: ease.move });
  const update = ch('update');
  tl.tween(update, 1, { at: on(8, 'update'), dur: 0.6, ease: ease.enter });
  const multi = ch('multi');
  tl.tween(multi, 1, { at: on(8, 'Multiplayer'), dur: 0.5, ease: ease.pop });

  // line 9: the whole machine, in three cards
  const recap = ch('recap');
  tl.tween(recap, 1, { at: on(9, 'Load') - 0.5, dur: 0.6, ease: ease.move });
  const bar1 = ch('bar1');
  tl.tween(bar1, 1, { at: on(9, 'Load') - 0.1, dur: 0.6, ease: ease.enter });
  const bar2 = ch('bar2');
  tl.tween(bar2, 1, { at: on(9, 'Query') - 0.1, dur: 0.6, ease: ease.enter });
  const bar3 = ch('bar3');
  tl.tween(bar3, 1, { at: on(9, 'Write') - 0.1, dur: 0.6, ease: ease.enter });

  // line 10: sync settles the truth; the wait gives up after 15 s
  const recapOut = ch('recapOut');
  tl.tween(recapOut, 1, { at: at(10), dur: 0.6, ease: ease.move });
  const fin = ch('fin');
  tl.tween(fin, 1, { at: at(10) + 0.2, dur: 0.9, ease: ease.move });
  const refetch = ch('refetch');
  tl.tween(refetch, 1, { at: on(10, 'refetch'), dur: 0.9, ease: ease.draw });
  const pushed = ch('pushed');
  tl.tween(pushed, 1, { at: on(10, 'pushed'), dur: 0.9, ease: ease.draw });
  const never = ch('never');
  tl.tween(never, 1, { at: on(10, 'never shows'), dur: 0.5, ease: ease.enter });
  const ring = ch('ring');
  tl.tween(ring, 1, { at: on(10, 'gives up') - 0.2, dur: 1.6, ease: ease.linear });
  const ringName = ch('ringName');
  tl.tween(ringName, 1, { at: on(10, '15'), dur: 0.4, ease: ease.pop });
  const fork = ch('fork');
  tl.tween(fork, 1, { at: on(10, 'handler decides'), dur: 0.8, ease: ease.draw });

  return {
    tl, cam, clock, base, ask, pg, el, log, fan, fanOut, askOut, appName, writes, beside, syncEngine, replName, table,
    shape, shapeName, streamName, firstLoad, changes, flTag, l2Out, newRow, screen, post, open, stepInsert, stepAsk,
    toPg, gotId, resp, close, claim, keeps, watch, flow, txTag, match, solid, machineOut, cmp, heads, dropped, arrived,
    blink, seamless, tiles, msg, update, multi, recap, bar1, bar2, bar3, recapOut, fin, refetch, pushed, never, ring,
    ringName, fork,
  };
}
const scene = buildScene();

const bump = (u: number) => (u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0);

// ───────────────────────── pieces ─────────────────────────
function Browser({ x, y, w, h, op, name, flash = 0, children }: { x: number; y: number; w: number; h: number; op: number; name: string; flash?: number; children?: ReactNode }) {
  if (op <= 0.001) return null;
  return (
    <g opacity={op}>
      {flash > 0 && <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx={22} fill="none" stroke={INK} strokeWidth={3} opacity={flash} />}
      <rect x={x + 5} y={y + 10} width={w} height={h} rx={16} fill="#05070c" opacity={0.5} />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="#121722" stroke="#6b7893" strokeWidth={3} />
      <path d={`M${x},${y + 36} L${x + w},${y + 36}`} stroke="#3a4458" strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 18 + i * 15} cy={y + 18} r={4.5} fill={['#fb7185', '#fbbf24', '#34d399'][i]} opacity={0.8} />
      ))}
      <Label x={x + 72} y={y + 19} text={name} size={21} anchor="start" weight={700} halo={false} />
      {children}
    </g>
  );
}

function Cylinder({ cx, top, w, h, op }: { cx: number; top: number; w: number; h: number; op: number }) {
  if (op <= 0.001) return null;
  const rx = w / 2;
  const ry = 18;
  return (
    <g opacity={op}>
      <path d={`M${cx - rx},${top} L${cx - rx},${top + h} A${rx},${ry} 0 0 0 ${cx + rx},${top + h} L${cx + rx},${top} Z`} fill={`url(#${P}-pg)`} stroke="#7aa2d6" strokeWidth={3} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#3b5f8f" stroke="#9cc3ff" strokeWidth={3} />
    </g>
  );
}

/** The claim ticket: a yellow stub that reads "txid 123". */
function Ticket({ x, y, op, glow = 0, color = DELTA }: { x: number; y: number; op: number; glow?: number; color?: string }) {
  if (op <= 0.001) return null;
  const hw = 56;
  return (
    <g opacity={op}>
      {glow > 0 && <Glow x={x} y={y} r={70} color={color} op={glow} />}
      <path
        d={`M${x - hw},${y - 19} L${x + hw},${y - 19} L${x + hw},${y - 6} A6,6 0 0 0 ${x + hw},${y + 6} L${x + hw},${y + 19} L${x - hw},${y + 19} L${x - hw},${y + 6} A6,6 0 0 0 ${x - hw},${y - 6} Z`}
        fill={color}
      />
      <line x1={x - hw + 14} y1={y - 15} x2={x - hw + 14} y2={y + 15} stroke="#2a2000" strokeWidth={1.5} strokeDasharray="3 3" />
      <text x={x + 7} y={y + 1} fontSize={20} fontFamily={FONT} fontWeight={800} fill="#2a2000" textAnchor="middle" dominantBaseline="middle">
        txid 123
      </text>
    </g>
  );
}

function MiniList({ x, y, op, rowOp, rowOpt, gone }: { x: number; y: number; op: number; rowOp: number; rowOpt: number; gone: number }) {
  if (op <= 0.001) return null;
  return (
    <Browser x={x - 170} y={y - 150} w={340} h={300} op={op} name="">
      {[0, 1].map((i) => (
        <RowCard key={i} p={P} x={x} y={y - 62 + i * 60} w={280} h={46} lines />
      ))}
      {gone > 0 && <rect x={x - 140} y={y + 35} width={280} height={46} rx={9} fill="none" stroke={RED} strokeWidth={3} strokeDasharray="6 6" opacity={gone * 0.9} />}
      <RowCard p={P} x={x} y={y + 58} w={280} h={46} title="new todo" size={23} optimistic={rowOpt} op={rowOp} />
    </Browser>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(scene.clock);
  const mOut = v(scene.machineOut);
  const recap = v(scene.recap);
  const recapOut = v(scene.recapOut);
  const fin = v(scene.fin);
  // the machine is on in lines 0–6 and 8; off for the comparison, the recap and the finale
  const machine = (1 - mOut) * (1 - recap);
  const tiles = smooth(v(scene.tiles));
  const single = machine * (1 - tiles); // the one-browser parts
  const pgOp = v(scene.pg) * machine;
  const elOp = v(scene.el) * machine;
  const open = smooth(v(scene.open)) * (1 - smooth(v(scene.close)));
  const appH = lerp(APP.h, APP_OPEN_H, open);
  const appOp = v(scene.base) * single;
  const flow = v(scene.flow);
  const match = v(scene.match);
  const solid = v(scene.solid);
  const newRow = v(scene.newRow);
  const resp = v(scene.resp);
  const elX = EL.x + (1 - smooth(v(scene.el))) * 120;

  // wires
  const pipeA: Pt = [EL.x, PIPE_Y];
  const pipeB: Pt = [BR.x + BR.w, PIPE_Y];
  const pipeMid = (pipeA[0] + pipeB[0]) / 2;
  const postA: Pt = [BR.x + BR.w - 40, BR.y - 6];
  const postB: Pt = [APP.x - 6, APP.y + 50];
  const postC: Pt = [422, 50];
  const toPgA: Pt = [APP.x + APP.w + 6, APP.y + 120];
  const toPgB: Pt = [PG.cx - PG.w / 2 - 8, PG.top + 24];
  const toPgC: Pt = [990, 150];
  const respC: Pt = [470, 260];
  const flowDash = -((clock * 50) % 40);

  // Postgres table rows and the shape band
  const tRows = 6;
  const tY = (i: number) => PG.top + 42 + i * 28;
  const shapeTop = tY(1) - 13;
  const shapeBot = tY(3) + 13;

  // the change that flows round in line 6
  const flowPt = (): Pt => {
    if (flow <= 1) return [lerp(PG.cx - 40, LOG_X1, smooth(flow)), lerp(tY(2), PIPE_Y, smooth(flow))];
    if (flow <= 2) return [lerp(LOG_X1, EL.x + EL.w / 2, smooth(flow - 1)), PIPE_Y];
    return [lerp(EL.x + EL.w / 2, BR.x + BR.w + 80, smooth(flow - 2)), PIPE_Y];
  };
  const [fx, fy] = flowPt();
  const mu = smooth(match);
  const chipX = lerp(fx, NEW_X, mu);
  const chipY = lerp(fy, NEW_Y, mu);
  const tagX = lerp(fx, TICKET[0], mu);
  const tagY = lerp(fy + 40, TICKET[1], mu);
  const inEl = Math.max(0, 1 - Math.abs(flow - 2) / 0.45);
  const chipOp = (1 - 0.95 * inEl) * (1 - span(match, 0.55, 1));

  const optOn = newRow * (1 - solid);
  const ticketOp = (resp >= 1 ? 1 : 0) * (1 - smooth(solid));
  const ticketGlow = Math.max(bump(v(scene.claim)), bump(match));

  // the browser tiles for line 8
  const tileY = [130, 260, 390];
  const tileH = 110;

  // final layout (line 10)
  const F = { coll: { x: 490, y: 250, w: 300, h: 220 }, api: { x: 70, y: 260, w: 130, h: 180 }, el: { x: 970, y: 325, w: 130, h: 90 }, pg: { cx: 1175, top: 290, w: 110, h: 150 } };
  const ringC: Pt = [640, 160];
  const ringR = 70;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />
      <defs>
        <linearGradient id={`${P}-pg`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2d4a73" />
          <stop offset="0.6" stopColor="#1d3354" />
          <stop offset="1" stopColor="#14253f" />
        </linearGradient>
      </defs>

      {/* ───── the machine ───── */}
      {/* app server (your backend in line 0) */}
      {appOp > 0.001 && (
        <g opacity={appOp}>
          <rect x={APP.x + 5} y={APP.y + 10} width={APP.w} height={appH} rx={16} fill="#05070c" opacity={0.5} />
          <rect x={APP.x} y={APP.y} width={APP.w} height={appH} rx={16} fill={`url(#${P}-server)`} stroke={SERVER} strokeWidth={3} />
          <Label x={APP.x + APP.w / 2} y={APP.y + 30} text="your backend" size={28} color={INK} op={1 - v(scene.appName)} weight={700} halo={false} />
          <Label x={APP.x + APP.w / 2} y={APP.y + 30} text="your app server" size={28} color={INK} op={v(scene.appName)} weight={700} halo={false} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={APP.x + 24 + i * 16} cy={APP.y + appH - 20} r={4.5} fill={GREEN} opacity={0.35 + 0.65 * (0.5 + 0.5 * Math.sin(clock * 2.2 + i * 1.7))} />
          ))}
          <g opacity={v(scene.writes) * (1 - open)}>
            <rect x={APP.x + APP.w / 2 - 54} y={APP.y + 60} width={108} height={36} rx={18} fill="none" stroke={BLUE} strokeWidth={2.5} />
            <Label x={APP.x + APP.w / 2} y={APP.y + 79} text="writes" size={23} color="#9cc3ff" weight={700} halo={false} />
          </g>
          {/* the insert transaction */}
          {open > 0.01 && (
            <g opacity={smooth(span(open, 0.5, 1))}>
              <rect x={APP.x + 18} y={APP.y + 66} width={APP.w - 36} height={118} rx={12} fill="#0f131c" stroke={DIM} strokeWidth={2} strokeDasharray="6 5" />
              <Label x={APP.x + APP.w / 2} y={APP.y + 66} text="insert transaction" size={20} color={DIM} weight={700} op={v(scene.stepInsert)} />
              <Label x={APP.x + 36} y={APP.y + 98} text="insert row" size={22} font={MONO} anchor="start" weight={700} op={v(scene.stepInsert)} halo={false} />
              <Label x={APP.x + 36} y={APP.y + 130} text="pg_current_xact_id()" size={22} font={MONO} anchor="start" weight={700} color={DELTA} op={v(scene.stepAsk)} halo={false} />
              <Label x={APP.x + 36} y={APP.y + 162} text="→ txid 123" size={22} font={MONO} anchor="start" weight={700} color={DELTA} op={v(scene.gotId)} halo={false} />
            </g>
          )}
        </g>
      )}
      {/* line 0: the old way, asked and answered */}
      {v(scene.ask) * (1 - v(scene.askOut)) * machine > 0.001 && (
        <g opacity={(1 - v(scene.askOut)) * machine}>
          <path d={pathD(Array.from({ length: 25 }, (_, i) => quad(postA, postC, postB, (i / 24) * v(scene.ask))))} fill="none" stroke={BLUE} strokeWidth={4} strokeLinecap="round" />
          <Label x={392} y={74} text="?" size={36} color="#9cc3ff" weight={800} op={span(v(scene.ask), 0.6, 1)} />
        </g>
      )}
      {/* POST and the response */}
      {v(scene.post) > 0 && single > 0.001 && (
        <g opacity={single}>
          <path d={pathD(Array.from({ length: 25 }, (_, i) => quad(postA, postC, postB, i / 24)))} fill="none" stroke={BLUE} strokeWidth={3} strokeOpacity={0.6} strokeDasharray="4 7" />
          {v(scene.post) < 1 && <ReqDot p={P} x={quad(postA, postC, postB, smooth(v(scene.post)))[0]} y={quad(postA, postC, postB, smooth(v(scene.post)))[1]} r={8} />}
          <Label x={398} y={72} text="POST" size={22} font={MONO} color="#9cc3ff" weight={700} anchor="end" op={smooth(span(v(scene.post), 0, 0.3)) * (1 - v(scene.close))} />
        </g>
      )}
      {v(scene.toPg) > 0 && machine > 0.001 && (
        <path d={pathD(Array.from({ length: 25 }, (_, i) => quad(toPgA, toPgC, toPgB, (i / 24) * v(scene.toPg))))} fill="none" stroke={DELTA} strokeWidth={3} strokeDasharray="4 6" opacity={machine * (1 - v(scene.close)) * 0.9} />
      )}
      {v(scene.toPg) > 0 && v(scene.toPg) < 1 && (() => {
        const [x, y] = quad(toPgA, toPgC, toPgB, smooth(v(scene.toPg)));
        return <ReqDot p={P} x={x} y={y} r={7} color={DELTA} op={machine} />;
      })()}
      {resp > 0 && resp < 1 && single > 0 && (() => {
        const [x, y] = quad(postB, respC, TICKET, smooth(resp));
        return (
          <g opacity={single}>
            <rect x={x - 84} y={y - 20} width={168} height={40} rx={10} fill="#1a1f2c" stroke={DELTA} strokeWidth={2.5} />
            <Label x={x} y={y + 1} text="todo + txid 123" size={20} weight={700} halo={false} />
          </g>
        );
      })()}

      {/* Postgres */}
      <Cylinder cx={PG.cx} top={PG.top} w={PG.w} h={PG.h} op={pgOp} />
      <Label x={PG.cx} y={PG.top - 44} text="Postgres" size={32} color="#9cc3ff" op={pgOp} weight={800} />
      {v(scene.table) * pgOp > 0.001 && (
        <g opacity={v(scene.table) * pgOp}>
          {Array.from({ length: tRows }, (_, i) => (
            <g key={i}>
              {[0, 1, 2].map((c) => (
                <rect key={c} x={PG.cx - 66 + c * 46} y={tY(i) - 9} width={40} height={18} rx={3} fill="#cfe0ff" opacity={i >= 1 && i <= 3 && v(scene.shape) > 0.5 ? 0.95 : 0.4} />
              ))}
            </g>
          ))}
          {v(scene.shape) > 0 && <rect x={PG.cx - 76} y={shapeTop} width={152} height={shapeBot - shapeTop} rx={8} fill="none" stroke={MAG} strokeWidth={4} strokeDasharray={440} strokeDashoffset={440 * (1 - v(scene.shape))} />}
        </g>
      )}
      <Label x={1030} y={156} text="shape = a filtered slice of one table" size={23} color="#ffb3dc" op={v(scene.shapeName) * pgOp * (1 - v(scene.l2Out))} weight={700} />

      {/* replication log */}
      {v(scene.log) * machine > 0.001 && (
        <g opacity={machine}>
          <rect x={LOG_X0} y={PIPE_Y - 9} width={(LOG_X1 - LOG_X0) * v(scene.log)} height={18} fill="#1a2335" stroke="#7aa2d6" strokeWidth={2} />
          <rect x={LOG_X0} y={PIPE_Y - 9} width={(LOG_X1 - LOG_X0) * v(scene.log)} height={18} fill="none" stroke="#cfe0ff" strokeWidth={6} strokeDasharray="3 13" strokeDashoffset={-flowDash} opacity={0.6} />
          <Label x={(LOG_X0 + LOG_X1) / 2} y={PIPE_Y - 58} text="change" size={20} color="#9cc3ff" op={span(v(scene.log), 0.5, 1) * (1 - v(scene.replName))} weight={700} />
          <Label x={(LOG_X0 + LOG_X1) / 2} y={PIPE_Y - 58} text="replication" size={20} color="#9cc3ff" op={v(scene.replName)} weight={700} />
          <Label x={(LOG_X0 + LOG_X1) / 2} y={PIPE_Y - 34} text="log" size={20} color="#9cc3ff" op={span(v(scene.log), 0.5, 1)} weight={700} />
        </g>
      )}

      {/* the shape stream: Electric → the browser(s) */}
      {elOp > 0.001 && (
        <g opacity={elOp}>
          {tiles < 1 && (
            <g opacity={1 - tiles}>
              <rect x={pipeB[0]} y={PIPE_Y - 14} width={pipeA[0] - pipeB[0]} height={28} rx={6} fill="#251226" stroke={MAG} strokeWidth={2.5} />
              <rect x={pipeB[0]} y={PIPE_Y - 14} width={pipeA[0] - pipeB[0]} height={28} fill="none" stroke="#ffb3dc" strokeWidth={10} strokeDasharray="4 22" strokeDashoffset={flowDash} opacity={0.35 + 0.4 * v(scene.streamName)} />
            </g>
          )}
          {tiles > 0 &&
            tileY.map((ty, i) => (
              <path key={i} d={`M${EL.x},${PIPE_Y} C${EL.x - 160},${PIPE_Y} ${BR.x + BR.w + 140},${ty + tileH / 2} ${BR.x + BR.w},${ty + tileH / 2}`} fill="none" stroke={MAG} strokeWidth={8} opacity={tiles * 0.8} />
            ))}
          <Label x={pipeMid} y={PIPE_Y - 36} text="shape stream" size={24} color="#ffb3dc" op={v(scene.streamName) * (1 - tiles)} weight={700} />
          <Label x={pipeMid} y={PIPE_Y + 44} text="first load, then every change" size={22} op={v(scene.flTag) * (1 - v(scene.l2Out))} weight={600} />
        </g>
      )}
      {/* first load: a batch of rows; then single changes */}
      {single > 0 && v(scene.firstLoad) > 0 && v(scene.firstLoad) < 1 &&
        Array.from({ length: 10 }, (_, i) => {
          const u = clamp(v(scene.firstLoad) * 1.8 - i * 0.08);
          if (u <= 0 || u >= 1) return null;
          return <rect key={i} x={lerp(EL.x, BR.x + BR.w, u) - 12} y={PIPE_Y - 7 + ((i % 3) - 1) * 4} width={24} height={14} rx={3} fill={CARD} opacity={single} />;
        })}
      {single > 0 && v(scene.changes) > 0 && v(scene.changes) < 1 &&
        [0, 1, 2].map((i) => {
          const u = clamp(v(scene.changes) * 1.6 - i * 0.3);
          if (u <= 0 || u >= 1) return null;
          return <rect key={i} x={lerp(EL.x, BR.x + BR.w, u) - 12} y={PIPE_Y - 7} width={24} height={14} rx={3} fill={DELTA} opacity={single} />;
        })}

      {/* Electric */}
      {elOp > 0.001 && (
        <g opacity={elOp}>
          <Glow x={elX + EL.w / 2} y={EL.y + EL.h / 2} r={120} color={DELTA} op={Math.max(bump(v(scene.beside)), inEl * 0.8)} />
          <rect x={elX + 5} y={EL.y + 10} width={EL.w} height={EL.h} rx={16} fill="#05070c" opacity={0.5} />
          <rect x={elX} y={EL.y} width={EL.w} height={EL.h} rx={16} fill="#2a2410" stroke={DELTA} strokeWidth={3} />
          <path d={`M${elX + 26},${EL.y + 62} l12,-28 l6,15 l12,-24`} fill="none" stroke={DELTA} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={elX + EL.w / 2 + 18} y={EL.y + EL.h / 2} text="Electric" size={28} color={DELTA} weight={800} halo={false} />
          <Label x={elX + EL.w / 2} y={EL.y + EL.h + 26} text="a sync engine" size={22} color={DIM} op={v(scene.syncEngine)} weight={600} />
        </g>
      )}
      {/* line 0: pushes changes to every client */}
      {v(scene.fan) * (1 - v(scene.fanOut)) * machine > 0.001 && (
        <g opacity={(1 - v(scene.fanOut)) * machine}>
          {[262, 512].map((by, i) => {
            const nm = i === 0 ? 'browser 2' : 'browser 3';
            const u = smooth(v(scene.fan));
            const bx = 520;
            return (
              <g key={i} opacity={u}>
                <rect x={bx} y={by - 28} width={170} height={56} rx={12} fill="#121722" stroke="#6b7893" strokeWidth={2.5} />
                <Label x={bx + 85} y={by} text={nm} size={22} weight={700} halo={false} />
                <Arrow a={[EL.x - 8, PIPE_Y + (i === 0 ? -20 : 20)]} b={[bx + 178, by]} color={MAG} width={3.5} u={u} head={12} bow={i === 0 ? 20 : -20} />
              </g>
            );
          })}
        </g>
      )}

      {/* the browser: its collection, the new row, the ticket */}
      <Browser x={BR.x} y={BR.y} w={BR.w} h={BR.h} op={v(scene.base) * single} name={v(scene.fan) * (1 - v(scene.fanOut)) > 0.01 ? 'browser 1' : 'browser'} flash={bump(v(scene.screen)) * 0.9}>
        <StoreBox p={P} x={COLL.x} y={COLL.y} w={COLL.w} h={COLL.h} glow={0.25 + 0.1 * Math.sin(clock * 1.3)} glint={clock * 0.1} />
        <rect x={ROW_X - 62} y={COLL.y - 16} width={124} height={32} rx={16} fill={MAG} />
        <text x={ROW_X} y={COLL.y + 1} fontSize={21} fontFamily={FONT} fontWeight={800} fill="#ffffff" textAnchor="middle" dominantBaseline="middle">
          collection
        </text>
        {SYN_Y.map((y, i) => (
          <RowCard key={i} p={P} x={ROW_X} y={y} w={280} h={40} lines op={smooth(stag(v(scene.base), i, 3, 0.6))} />
        ))}
        {optOn > 0.001 && (
          <rect x={COLL.x + 10} y={NEW_Y - 32} width={COLL.w - 20} height={64} rx={14} fill="#f9a8d4" fillOpacity={0.08 + 0.08 * bump(v(scene.keeps))} stroke="#f472b6" strokeWidth={2} strokeDasharray="8 6" opacity={optOn} />
        )}
        <RowCard p={P} x={NEW_X} y={NEW_Y - (1 - smooth(newRow)) * 120} w={160} h={42} title="new todo" size={22} optimistic={1 - smooth(solid)} op={smooth(newRow)} hot={Math.max(bump(match), bump(solid))} hotColor={GREEN} />
      </Browser>
      <Note x={BR.x + BR.w / 2} y={BR.y + BR.h + 28} text="made-up todo" op={newRow * single * (resp >= 0.3 ? 0 : 1)} size={21} />
      <Note x={BR.x + BR.w / 2} y={BR.y + BR.h + 28} text="made-up todo and txid" op={single * smooth(span(resp, 0.3, 0.6))} size={21} />
      <Ticket x={TICKET[0]} y={TICKET[1]} op={ticketOp * single} glow={ticketGlow} color={match > 0.6 ? GREEN : DELTA} />
      {v(scene.watch) * single > 0.001 && (
        <g opacity={v(scene.watch) * single * (1 - span(flow, 2.0, 2.4))}>
          <Label x={pipeMid} y={PIPE_Y + 44} text="waiting for 123 in the stream" size={22} weight={600} />
        </g>
      )}
      {/* the change and its txid header */}
      {flow > 0 && match < 1 && single > 0 && (
        <g opacity={single}>
          <DeltaChip p={P} x={chipX} y={chipY} text="synced row" size={20} op={chipOp} />
          {v(scene.txTag) > 0 && (
            <g opacity={v(scene.txTag) * (1 - span(match, 0.5, 1))}>
              <rect x={tagX - 100} y={tagY - 16} width={200} height={32} rx={8} fill="#1a1f2c" stroke={DELTA} strokeWidth={2} />
              <Label x={tagX} y={tagY + 1} text="headers.txids: 123" size={20} font={MONO} weight={700} halo={false} />
            </g>
          )}
        </g>
      )}
      <Label x={BR.x + BR.w / 2} y={BR.y - 28} text="ticket matched" size={28} color={GREEN} op={smooth(span(match, 0.4, 1)) * single} weight={800} />

      {/* ───── line 7: no ticket vs with the ticket ───── */}
      {v(scene.cmp) > 0.001 && (
        <g>
          <MiniList x={400} y={310} op={v(scene.cmp)} rowOp={v(scene.arrived) > 0 ? v(scene.arrived) : 1 - v(scene.dropped)} rowOpt={v(scene.arrived) > 0 ? 0 : 1} gone={v(scene.dropped) * (1 - v(scene.arrived))} />
          <MiniList x={880} y={310} op={v(scene.cmp)} rowOp={1} rowOpt={1 - v(scene.arrived)} gone={0} />
          <Label x={400} y={504} text="blink" size={36} color={RED} op={v(scene.blink) * v(scene.cmp)} weight={800} />
          <Label x={880} y={504} text="seamless" size={36} color={GREEN} op={v(scene.seamless) * v(scene.cmp)} weight={800} />
          <Label x={400} y={120} text="no ticket" size={34} color={INK} op={v(scene.heads) * v(scene.cmp)} weight={800} />
          <Label x={880} y={120} text="with the ticket" size={34} color={INK} op={v(scene.heads) * v(scene.cmp)} weight={800} />
        </g>
      )}

      {/* ───── line 8: three browsers on the same shape ───── */}
      {tiles > 0.001 && machine > 0.001 && (
        <g opacity={machine}>
          {tileY.map((ty, i) => {
            const name = ['browser A (yours)', 'browser B', 'browser C'][i];
            const got = i === 0 ? 1 : v(scene.update);
            return (
              <Browser key={name} x={BR.x} y={ty} w={BR.w} h={tileH} op={tiles} name={name} flash={i > 0 ? bump(v(scene.update)) : 0}>
                {[0, 1].map((k) => (
                  <rect key={k} x={BR.x + 18 + k * 112} y={ty + 56} width={102} height={26} rx={6} fill={CARD} opacity={0.85} />
                ))}
                <rect x={BR.x + 244} y={ty + 52} width={116} height={34} rx={7} fill={CARD} stroke={GREEN} strokeWidth={2.5} opacity={got} />
              </Browser>
            );
          })}
          {v(scene.msg) > 0 && v(scene.msg) < 1 &&
            tileY.map((ty, i) => {
              const t = smooth(v(scene.msg));
              const p0: Pt = [EL.x, PIPE_Y];
              const p3: Pt = [BR.x + BR.w, ty + tileH / 2];
              const c1: Pt = [EL.x - 160, PIPE_Y];
              const c2: Pt = [BR.x + BR.w + 140, ty + tileH / 2];
              const b = (a: number, b1: number, c: number, d: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b1 + 3 * (1 - t) * t * t * c + t ** 3 * d;
              return <rect key={i} x={b(p0[0], c1[0], c2[0], p3[0]) - 14} y={b(p0[1], c1[1], c2[1], p3[1]) - 8} width={28} height={16} rx={3} fill={DELTA} />;
            })}
          <Label x={640} y={110} text="multiplayer:" size={32} color={GREEN} op={v(scene.multi)} weight={800} />
          <Label x={640} y={150} text="you wrote none of it" size={30} color={GREEN} op={v(scene.multi)} weight={700} />
        </g>
      )}

      {/* ───── line 9: the recap, three cards ───── */}
      {recap * (1 - recapOut) > 0.001 && (
        <g opacity={1 - recapOut}>
          {[
            { u: v(scene.bar1), a: 'load once:', b: 'collections' },
            { u: v(scene.bar2), a: 'query:', b: 'pipelines' },
            { u: v(scene.bar3), a: 'write:', b: 'overlay' },
          ].map((c, i) => {
            if (c.u <= 0.001) return null;
            const lay = smooth(v(scene.bar2));
            const X = i === 0 ? lerp(640, 250, lay) : 250 + i * 390;
            const k = i === 0 ? lerp(1.3, 1, lay) : 1;
            const cx = 0;
            const y0 = -180 + (1 - smooth(c.u)) * 40;
            const iy = y0 + 230;
            return (
              <g key={c.b} opacity={c.u} transform={`translate(${X},${300}) scale(${k})`}>
                <rect x={cx - 170 + 6} y={y0 + 12} width={340} height={360} rx={24} fill="#05070c" opacity={0.5} />
                <rect x={cx - 170} y={y0} width={340} height={360} rx={24} fill="#161320" stroke={MAG} strokeWidth={3} />
                <Label x={cx} y={y0 + 50} text={c.a} size={32} weight={800} halo={false} />
                <Label x={cx} y={y0 + 92} text={c.b} size={34} color="#ffb3dc" weight={800} halo={false} />
                {i === 0 && (
                  <g>
                    <StoreBox p={P} x={cx - 120} y={iy - 80} w={240} h={170} glow={0.3} glint={clock * 0.12} />
                    {[0, 1, 2].map((k) => (
                      <RowCard key={k} p={P} x={cx} y={iy - 40 + k * 44} w={190} h={34} lines op={smooth(stag(c.u, k, 3, 0.6))} />
                    ))}
                  </g>
                )}
                {i === 1 && (
                  <g>
                    {[0, 1, 2].map((k) => (
                      <rect key={k} x={cx - 130 + k * 96} y={iy - 30} width={68} height={60} rx={12} fill="#1d2433" stroke="#7d8597" strokeWidth={2.5} />
                    ))}
                    {[0, 1].map((k) => (
                      <line key={k} x1={cx - 62 + k * 96} y1={iy} x2={cx - 34 + k * 96} y2={iy} stroke="#7d8597" strokeWidth={3} />
                    ))}
                    <DeltaChip p={P} x={cx - 140 + ((clock * 70) % 280)} y={iy - 62} text="+1" size={22} />
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <RowCard p={P} x={cx} y={iy + 30} w={220} h={46} lines />
                    <RowCard p={P} x={cx} y={iy - 26 - 6 * Math.sin(clock * 2)} w={220} h={46} lines optimistic={1} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ───── line 10: sync settles the truth ───── */}
      {fin > 0.001 && (
        <g opacity={fin}>
          {/* the collection with its waiting optimistic row */}
          <StoreBox p={P} x={F.coll.x} y={F.coll.y} w={F.coll.w} h={F.coll.h} glow={0.35 + 0.1 * Math.sin(clock * 1.3)} glint={clock * 0.1} />
          <rect x={640 - 62} y={F.coll.y - 16} width={124} height={32} rx={16} fill={MAG} />
          <text x={640} y={F.coll.y + 1} fontSize={21} fontFamily={FONT} fontWeight={800} fill="#ffffff" textAnchor="middle" dominantBaseline="middle">
            collection
          </text>
          {[0, 1].map((i) => (
            <RowCard key={i} p={P} x={640} y={F.coll.y + 54 + i * 48} w={250} h={38} lines />
          ))}
          <RowCard p={P} x={640} y={F.coll.y + 164} w={250} h={42} title="new todo" size={22} optimistic={1} />
          {/* the simple case: your API, refetch */}
          <Server p={P} x={F.api.x} y={F.api.y} w={F.api.w} h={F.api.h} slots={4} clock={clock} />
          <Label x={F.api.x + F.api.w / 2} y={F.api.y - 28} text="your API" size={28} color={SERVER} weight={700} />
          <Arrow a={[F.api.x + F.api.w + 12, 370]} b={[F.coll.x - 12, 370]} color={BLUE} width={4.5} u={v(scene.refetch)} head={14} />
          <Label x={(F.api.x + F.api.w + F.coll.x) / 2} y={336} text="refetch" size={28} color="#9cc3ff" op={span(v(scene.refetch), 0.4, 1)} weight={800} />
          {/* the fancy one: a pushed txid from Electric (beside Postgres) */}
          <rect x={F.el.x} y={F.el.y} width={F.el.w} height={F.el.h} rx={14} fill="#2a2410" stroke={DELTA} strokeWidth={3} />
          <Label x={F.el.x + F.el.w / 2} y={F.el.y + F.el.h / 2} text="Electric" size={26} color={DELTA} weight={800} halo={false} />
          <Cylinder cx={F.pg.cx} top={F.pg.top} w={F.pg.w} h={F.pg.h} op={1} />
          <Label x={F.pg.cx} y={F.pg.top - 40} text="Postgres" size={26} color="#9cc3ff" weight={800} />
          <rect x={F.el.x + F.el.w} y={363} width={F.pg.cx - F.pg.w / 2 - F.el.x - F.el.w} height={14} fill="#1a2335" stroke="#7aa2d6" strokeWidth={2} />
          <Arrow a={[F.el.x - 12, 370]} b={[F.coll.x + F.coll.w + 12, 370]} color={DELTA} width={4.5} u={v(scene.pushed)} head={14} />
          <Label x={(F.el.x + F.coll.x + F.coll.w) / 2} y={336} text="pushed txid" size={26} color={DELTA} op={span(v(scene.pushed), 0.4, 1)} weight={800} />
          {/* the ticket, waiting; a ring that gives up at 15 s */}
          <line x1={640} y1={ringC[1] + 24} x2={640} y2={F.coll.y + 140} stroke={DELTA} strokeWidth={2} strokeDasharray="3 4" opacity={0.7} />
          <Ticket x={ringC[0]} y={ringC[1]} op={1} glow={v(scene.never) * (0.45 + 0.3 * Math.sin(clock * 3))} />
          {v(scene.ring) > 0 && (
            <g>
              <circle cx={ringC[0]} cy={ringC[1]} r={ringR} fill="none" stroke="#3a4458" strokeWidth={8} />
              <path
                d={(() => {
                  const a = clamp(v(scene.ring)) * Math.PI * 2 * 0.9999;
                  const x = ringC[0] + ringR * Math.sin(a);
                  const y = ringC[1] - ringR * Math.cos(a);
                  return `M${ringC[0]},${ringC[1] - ringR} A${ringR},${ringR} 0 ${a > Math.PI ? 1 : 0} 1 ${x},${y}`;
                })()}
                fill="none"
                stroke={v(scene.ring) >= 1 ? RED : DELTA}
                strokeWidth={8}
                strokeLinecap="round"
              />
            </g>
          )}
          <Label x={ringC[0]} y={58} text="gives up after 15 s (default)" size={26} color={INK} op={v(scene.ringName)} weight={700} />
          {/* the handler decides */}
          <Arrow a={[ringC[0] - ringR - 8, ringC[1]]} b={[450, ringC[1]]} color={RED} width={4.5} u={v(scene.fork)} head={14} />
          <Arrow a={[ringC[0] + ringR + 8, ringC[1]]} b={[830, ringC[1]]} color={PINK} width={4.5} u={v(scene.fork)} head={14} />
          <Label x={438} y={ringC[1]} text="roll back" size={30} color={RED} anchor="end" op={span(v(scene.fork), 0.5, 1)} weight={800} />
          <Label x={842} y={ringC[1]} text="keep the row" size={30} color={PINK} anchor="start" op={span(v(scene.fork), 0.5, 1)} weight={800} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
