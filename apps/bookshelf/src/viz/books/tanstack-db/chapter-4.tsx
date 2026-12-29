// TanStack DB, chapter 4: a collection's ledger of rows diffs each snapshot from your API into a few deltas, then takes other plugs.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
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
  TxPill,
  breathe,
  clamp,
  lerp,
  smooth,
  span,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const P = 'tanstack-db-4';

// ───────────────────────── layout ─────────────────────────
const LED = { x: 640, y: 150, w: 300, h: 320 };
const LED_X = LED.x + LED.w / 2;
const SLOT_Y = [195, 255, 315, 375, 435];
const CARD_W = 250;
const CARD_H = 46;
const TRAY_X = 390;
const TRAY = { x: 255, y: 160, w: 270, h: 305 };
const SRV = { x: 60, y: 175, w: 120, h: 250 };
const SCREEN = { x: 1060, y: 220, w: 160, h: 180 };
const STAMP_X = 958;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel<number>(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const on = voice.on;
  const after = voice.after;
  const at = voice.at;

  // line 0: the collection syncs from your backend
  const led = ch('led');
  tl.tween(led, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const srv = ch('srv');
  tl.tween(srv, 1, { at: on(0, 'sync') - 0.3, dur: 0.5, ease: ease.enter });
  const syncArrow = ch('syncArrow');
  tl.tween(syncArrow, 1, { at: on(0, 'sync'), dur: 0.8, ease: ease.draw });
  const fill0 = ch('fill0');
  tl.tween(fill0, 1, { at: on(0, 'sync') + 0.2, dur: 1.6, ease: ease.linear });
  const have = ch('have');
  tl.tween(have, 1, { at: on(0, 'backend'), dur: 1.0, ease: ease.linear });

  // line 1: the source, described once
  const tags = ch('tags');
  tl.tween(tags, 1, { at: on(1, 'query key'), dur: 0.5, ease: ease.pop });
  tl.tween(tags, 2, { at: on(1, 'fetch function'), dur: 0.5, ease: ease.pop });
  tl.tween(tags, 3, { at: on(1, 'how to pull'), dur: 0.5, ease: ease.pop });
  const tsq = ch('tsq');
  tl.tween(tsq, 1, { at: on(1, 'Tan Stack Query'), dur: 0.5, ease: ease.pop });
  const rest = ch('rest');
  tl.tween(rest, 1, { at: on(1, 'the collection does'), dur: 1.2, ease: ease.linear });
  const l1Out = ch('l1Out');
  tl.tween(l1Out, 1, { at: at(2), dur: 0.5, ease: ease.move });

  // line 2: a snapshot lands
  const s1 = ch('s1');
  tl.tween(s1, 1, { at: on(2, 'fetch lands'), dur: 1.2, ease: ease.move });
  const trayName = ch('trayName');
  tl.tween(trayName, 1, { at: on(2, 'plain array'), dur: 0.5, ease: ease.enter });
  const snapName = ch('snapName');
  tl.tween(snapName, 1, { at: on(2, 'snapshot'), dur: 0.5, ease: ease.enter });

  // line 3: compare, don't replace
  const replace = ch('replace');
  tl.tween(replace, 1, { at: on(3, 'replace'), dur: 0.7, ease: ease.draw });
  const compare = ch('compare');
  tl.tween(compare, 1, { at: on(3, 'compares'), dur: 1.2, ease: ease.draw });

  // line 4: stamps
  const st1 = ch('st1');
  tl.tween(st1, 1, { at: on(4, 'Unchanged'), dur: 0.5, ease: ease.pop });
  const silent = ch('silent');
  tl.tween(silent, 1, { at: on(4, 'silence') - 0.3, dur: 0.8, ease: ease.move });
  const st2 = ch('st2');
  tl.tween(st2, 1, { at: on(4, 'changed'), dur: 0.5, ease: ease.pop });
  const upd = ch('upd');
  tl.tween(upd, 1, { at: on(4, 'update'), dur: 0.8, ease: ease.move });
  const st4 = ch('st4');
  tl.tween(st4, 1, { at: on(4, 'brand new'), dur: 0.5, ease: ease.pop });
  const ins = ch('ins');
  tl.tween(ins, 1, { at: on(4, 'insert'), dur: 0.9, ease: ease.move });
  const st3 = ch('st3');
  tl.tween(st3, 1, { at: on(4, 'stopped'), dur: 0.5, ease: ease.pop });
  const del = ch('del');
  tl.tween(del, 1, { at: on(4, 'delete') - 0.2, dur: 1.0, ease: ease.move });
  const l4Out = ch('l4Out');
  tl.tween(l4Out, 1, { at: at(5), dur: 0.5, ease: ease.move });
  const compact = ch('compact');
  tl.tween(compact, 1, { at: at(5) + 0.2, dur: 0.8, ease: ease.move });

  // line 5: only deltas ride on; a refetch with no change repaints nothing
  const screen = ch('screen');
  tl.tween(screen, 1, { at: on(5, 'Only'), dur: 0.6, ease: ease.enter });
  const ride = ch('ride');
  tl.tween(ride, 1, { at: on(5, 'ride'), dur: 1.6, ease: ease.move });
  const onlyTag = ch('onlyTag');
  tl.tween(onlyTag, 1, { at: on(5, 'Only'), dur: 0.5, ease: ease.enter });
  const s2 = ch('s2');
  tl.tween(s2, 1, { at: on(5, 'A refetch'), dur: 1.0, ease: ease.move });
  const same2 = ch('same2');
  tl.tween(same2, 1, { at: on(5, 'changes nothing'), dur: 0.5, ease: ease.enter });
  const noRepaint = ch('noRepaint');
  tl.tween(noRepaint, 1, { at: on(5, 'repaints'), dur: 0.5, ease: ease.enter });
  const l5Out = ch('l5Out');
  tl.tween(l5Out, 1, { at: at(6), dur: 0.5, ease: ease.move });

  // line 6: a write, in reverse
  const optLayer = ch('optLayer');
  tl.tween(optLayer, 1, { at: on(6, 'Writes'), dur: 0.8, ease: ease.enter });
  const newTodo = ch('newTodo');
  tl.tween(newTodo, 1, { at: on(6, 'lands') - 0.1, dur: 0.6, ease: ease.enter });
  const post = ch('post');
  tl.tween(post, 1, { at: on(6, 'insert handler'), dur: 0.9, ease: ease.draw });
  const postDot = ch('postDot');
  tl.tween(postDot, 1, { at: on(6, 'posts'), dur: 1.0, ease: ease.move });

  // line 7: the handler refetches; the diff writes the row; the copy retires
  const refetch = ch('refetch');
  tl.tween(refetch, 1, { at: on(7, 'refetches'), dur: 0.8, ease: ease.draw });
  const s3 = ch('s3');
  tl.tween(s3, 1, { at: on(7, 'fresh snapshot'), dur: 1.0, ease: ease.move });
  const quiet3 = ch('quiet3');
  tl.tween(quiet3, 1, { at: on(7, 'contains') + 0.4, dur: 0.8, ease: ease.move });
  const write5 = ch('write5');
  tl.tween(write5, 1, { at: on(7, 'diff writes'), dur: 0.9, ease: ease.move });
  const retire = ch('retire');
  tl.tween(retire, 1, { at: on(7, 'optimistic copy'), dur: 1.0, ease: ease.move });
  const youWrite = ch('youWrite');
  tl.tween(youWrite, 1, { at: on(7, 'refetches'), dur: 0.5, ease: ease.enter });
  const l7Out = ch('l7Out');
  tl.tween(l7Out, 1, { at: at(8), dur: 0.5, ease: ease.move });

  // line 8: a gate holds stale refreshes while a write persists
  const w6 = ch('w6');
  tl.tween(w6, 1, { at: on(8, 'while a write'), dur: 0.6, ease: ease.enter });
  const gate = ch('gate');
  tl.tween(gate, 1, { at: on(8, 'incoming'), dur: 0.6, ease: ease.enter });
  const s4 = ch('s4');
  tl.tween(s4, 1, { at: on(8, 'incoming'), dur: 1.0, ease: ease.move });
  const gateName = ch('gateName');
  tl.tween(gateName, 1, { at: on(8, 'gate'), dur: 0.4, ease: ease.pop });
  const waits = ch('waits');
  tl.tween(waits, 1, { at: on(8, 'A stale'), dur: 0.5, ease: ease.enter });
  const l8Out = ch('l8Out');
  tl.tween(l8Out, 1, { at: at(9), dur: 0.6, ease: ease.move });

  // line 9: the loading strategy is a plug
  const socket = ch('socket');
  tl.tween(socket, 1, { at: on(9, 'plug'), dur: 0.6, ease: ease.enter });
  const plug = ch('plug');
  tl.tween(plug, 1, { at: on(9, 'real-time') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(plug, 2, { at: on(9, 'local database') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(plug, 3, { at: on(9, 'browser') - 0.1, dur: 0.6, ease: ease.move });
  const pop = ch('pop');
  tl.tween(pop, 1, { at: on(9, 'Swap'), dur: 0.5, ease: ease.move });
  const steady = ch('steady');
  tl.tween(steady, 1, { at: on(9, 'collection interface'), dur: 1.2, ease: ease.linear });

  // line 10: same query; handlers change
  tl.tween(plug, 4, { at: on(10, 'Load'), dur: 0.7, ease: ease.move });
  const chipA = ch('chipA');
  tl.tween(chipA, 1, { at: on(10, 'today'), dur: 0.5, ease: ease.enter });
  const upgrade = ch('upgrade');
  tl.tween(upgrade, 1, { at: on(10, 'upgrade'), dur: 0.7, ease: ease.enter });
  const query = ch('query');
  tl.tween(query, 1, { at: on(10, 'queries'), dur: 0.6, ease: ease.pop });
  const swapIn = ch('swapIn');
  tl.tween(swapIn, 1, { at: on(10, 'write handlers'), dur: 0.8, ease: ease.move });
  tl.tween(plug, 5, { at: on(10, 'write handlers'), dur: 0.8, ease: ease.move });

  return {
    tl, cam, clock, led, srv, syncArrow, fill0, have, tags, tsq, rest, l1Out, s1, trayName, snapName, replace, compare,
    st1, silent, st2, upd, st4, ins, st3, del, l4Out, compact, screen, ride, onlyTag, s2, same2, noRepaint, l5Out,
    optLayer, newTodo, post, postDot, refetch, s3, quiet3, write5, retire, youWrite, l7Out, w6, gate, s4, gateName, waits,
    l8Out, socket, plug, pop, steady, chipA, upgrade, query, swapIn,
  };
}
const scene = buildScene();

// ───────────────────────── pieces ─────────────────────────
function Stamp({ y, text, color, op }: { y: number; text: string; color: string; op: number }) {
  if (op <= 0.001) return null;
  const pop = 1 + 0.25 * (1 - clamp(op * 1.5));
  return (
    <g opacity={op} transform={`translate(${STAMP_X},${y}) scale(${pop}) translate(${-STAMP_X},${-y})`}>
      <Label x={STAMP_X} y={y} text={text} size={23} color={color} anchor="start" weight={800} />
    </g>
  );
}

const PLUGS: { a: string; b?: string }[] = [
  { a: 'query fetch' },
  { a: 'sync engine,', b: 'like ElectricSQL' },
  { a: 'local database' },
  { a: 'browser storage' },
  { a: 'query fetch' },
  { a: 'sync engine' },
];

function Plug({ i, val, popOut, y }: { i: number; val: number; popOut: number; y: number }) {
  const d = val - i;
  const away = Math.abs(d);
  const off = Math.max(away < 1 ? away * 380 : 380, popOut * 70);
  const op = away < 1 ? 1 - away : 0;
  if (op <= 0.001) return null;
  const x1 = LED.x - 16 - off; // the plug's nose
  const x0 = x1 - 250;
  return (
    <g opacity={op}>
      <path d={`M40,${y} C${x0 - 60},${y} ${x0 - 40},${y} ${x0},${y}`} stroke="#5d6a82" strokeWidth={10} fill="none" strokeLinecap="round" />
      <rect x={x0 + 4} y={y - 40} width={250} height={80} rx={16} fill="#05070c" opacity={0.5} />
      <rect x={x0} y={y - 44} width={250} height={80} rx={16} fill="#1d2433" stroke="#9aa6b8" strokeWidth={3} />
      <rect x={x1} y={y - 22} width={18} height={12} rx={3} fill="#c9d1de" />
      <rect x={x1} y={y + 4} width={18} height={12} rx={3} fill="#c9d1de" />
      {PLUGS[i].b ? (
        <g>
          <Label x={x0 + 125} y={y - 18} text={PLUGS[i].a} size={23} weight={700} halo={false} />
          <Label x={x0 + 125} y={y + 12} text={PLUGS[i].b ?? ''} size={21} color={DIM} weight={600} halo={false} />
        </g>
      ) : (
        <Label x={x0 + 125} y={y - 4} text={PLUGS[i].a} size={24} weight={700} halo={false} />
      )}
    </g>
  );
}

type Row = { id: number; title: string };
function TrayCards({ rows, slots, op, stampSame = 0, fadeIds = {}, moveIds = {} }: { rows: Row[]; slots: number[]; op: number; stampSame?: number; fadeIds?: Record<number, number>; moveIds?: Record<number, { x: number; y: number; u: number }> }) {
  if (op <= 0.001) return null;
  return (
    <g>
      {rows.map((r, k) => {
        const y0 = SLOT_Y[slots[k]];
        const fade = fadeIds[r.id] ?? 0;
        const mv = moveIds[r.id];
        const x = mv ? lerp(TRAY_X, mv.x, smooth(mv.u)) : TRAY_X;
        const y = mv ? lerp(y0, mv.y, smooth(mv.u)) : y0;
        const cop = op * (1 - fade) * (mv && mv.u >= 1 ? 0 : 1);
        if (cop <= 0.001) return null;
        return (
          <g key={r.id}>
            <RowCard p={P} x={x} y={y} w={230} h={CARD_H} title={`${r.id}  ${r.title}`} size={22} op={cop} />
            {stampSame > 0 && <Label x={TRAY.x - 8} y={y} text="same" size={20} color={DIM} anchor="end" op={stampSame * cop} weight={800} />}
          </g>
        );
      })}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const clock = v(scene.clock);
  const led = v(scene.led);
  const srvOp = v(scene.srv) * (1 - v(scene.l8Out));
  const l1Out = v(scene.l1Out);
  const l4Out = v(scene.l4Out);
  const l5Out = v(scene.l5Out);
  const l7Out = v(scene.l7Out);
  const l8Out = v(scene.l8Out);
  const compact = smooth(v(scene.compact));
  const upd = v(scene.upd);
  const ins = v(scene.ins);
  const del = v(scene.del);
  const fill0 = v(scene.fill0);
  const ride = v(scene.ride);
  const steady = v(scene.steady);

  // ledger rows
  const slot4 = lerp(SLOT_Y[3], SLOT_Y[2], compact);
  const rows: { key: string; y: number; title: string; op: number; opt?: number; struck?: number; hot?: number; hotColor?: string; lift?: number }[] = [];
  const f = (k: number) => smooth(stag(fill0, k, 3, 0.5));
  rows.push({ key: '1', y: SLOT_Y[0], title: '1  buy milk', op: f(0) });
  rows.push({ key: '2', y: SLOT_Y[1], title: upd > 0.5 ? '2  walk the dog' : '2  walk dog', op: f(1), hot: Math.sin(Math.PI * clamp(upd)), hotColor: DELTA });
  rows.push({ key: '3', y: SLOT_Y[2], title: '3  pay rent', op: f(2) * (1 - smooth(span(del, 0.55, 1))), struck: smooth(span(del, 0, 0.5)), hot: Math.sin(Math.PI * clamp(del)) * 0.8, hotColor: RED });
  rows.push({ key: '4', y: slot4, title: '4  call Sam', op: ins >= 1 ? 1 : 0 });
  const write5 = v(scene.write5);
  const retire = v(scene.retire);
  const newTodo = v(scene.newTodo);
  rows.push({ key: '5o', y: SLOT_Y[3] - (1 - smooth(newTodo)) * 120 - retire * 30, title: write5 > 0.3 ? '' : '5  new todo', op: smooth(newTodo) * (1 - retire), opt: 1 });
  rows.push({ key: '5s', y: SLOT_Y[3], title: '5  new todo', op: smooth(write5), hot: Math.sin(Math.PI * clamp(write5)) * 0.8, hotColor: GREEN });
  const w6 = v(scene.w6) * (1 - l8Out);
  rows.push({ key: '6o', y: SLOT_Y[4] - (1 - smooth(v(scene.w6))) * 120, title: '6  water plants', op: w6, opt: 1 });
  // the write settles and the row stays, now as a synced one
  rows.push({ key: '6s', y: SLOT_Y[4], title: '6  water plants', op: l8Out });

  const optLayer = v(scene.optLayer) * (1 - l8Out);

  // snapshots
  const s1 = v(scene.s1) * (1 - l4Out);
  const s2 = v(scene.s2) * (1 - l5Out);
  const s3 = v(scene.s3) * (1 - l7Out);
  const s4 = v(scene.s4) * (1 - l8Out);
  const trayOp = Math.max(smooth(s1), s2, s3, s4);
  const fromSrv = (u: number) => ({ x: lerp(SRV.x + SRV.w, TRAY_X, smooth(u)) });

  const compare = v(scene.compare) * (1 - l4Out);
  const replace = v(scene.replace) * (1 - smooth(span(v(scene.compare), 0, 0.5)));

  const screenOp = v(scene.screen);
  const screenRows = ride >= 0.95 ? ['buy milk', 'walk the dog', 'call Sam'] : ['buy milk', 'walk dog', 'pay rent'];
  const screenRows2 = write5 >= 0.5 ? [...screenRows, 'new todo'] : newTodo > 0.5 ? [...screenRows, 'new todo'] : screenRows;
  const screenList = v(scene.w6) > 0.5 ? [...screenRows2, 'water plants'] : screenRows2;

  const plugVal = v(scene.plug);
  const socket = v(scene.socket);
  const pop = v(scene.pop);
  const swapIn = v(scene.swapIn);
  const upgrade = v(scene.upgrade);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* the backend */}
      <Server p={P} x={SRV.x} y={SRV.y} w={SRV.w} h={SRV.h} op={srvOp} clock={clock} slots={5} />
      {v(scene.have) > 0 && v(scene.have) < 1 && <Glow x={SRV.x + SRV.w / 2} y={SRV.y + SRV.h / 2} r={140} color={SERVER} op={Math.sin(Math.PI * v(scene.have))} />}
      <Label x={SRV.x + SRV.w / 2} y={SRV.y - 28} text="your backend" size={26} color={SERVER} op={srvOp} />

      {/* line 0–1: sync arrow with the source's three options */}
      <Arrow a={[SRV.x + SRV.w + 10, 315]} b={[LED.x - 12, 315]} color={MAG} width={5} u={v(scene.syncArrow)} op={1 - l1Out} head={15} />
      <Label x={TRAY_X + 20} y={345} text="sync" size={26} color="#ffb3dc" op={v(scene.syncArrow) * (1 - l1Out)} weight={700} />
      {fill0 > 0 && fill0 < 1 &&
        [0, 1, 2].map((k) => {
          const u = clamp(fill0 * 1.6 - k * 0.3);
          if (u <= 0 || u >= 1) return null;
          return <RowCard key={k} p={P} x={lerp(SRV.x + SRV.w + 40, LED_X, smooth(u))} y={lerp(315, SLOT_Y[k], smooth(u))} w={120} h={30} lines op={Math.min(1, (1 - u) * 6)} />;
        })}
      {['queryKey', 'queryFn', 'getKey: row id'].map((t, i) => {
        const u = clamp(v(scene.tags) - i);
        if (u <= 0) return null;
        const y = 180 + i * 46;
        return (
          <g key={t} opacity={u * (1 - l1Out)}>
            <rect x={TRAY_X - 110} y={y - 20} width={240} height={40} rx={10} fill="#1a1f2c" stroke={i === 1 && v(scene.tsq) > 0 ? DELTA : '#ffb3dc'} strokeWidth={2.5} />
            <Label x={TRAY_X + 10} y={y + 1} text={t} size={22} font={MONO} weight={700} halo={false} />
            <line x1={TRAY_X + 10} y1={y + 20} x2={TRAY_X + 10} y2={i === 2 ? 306 : y + 26} stroke="#ffb3dc" strokeOpacity={0.5} strokeWidth={2} />
          </g>
        );
      })}
      {v(scene.tsq) * (1 - l1Out) > 0.001 && (
        <g opacity={v(scene.tsq) * (1 - l1Out)}>
          <Label x={TRAY_X + 10} y={122} text="TanStack Query fetches" size={24} color={DELTA} weight={800} />
          <line x1={TRAY_X + 10} y1={138} x2={TRAY_X + 10} y2={204} stroke={DELTA} strokeWidth={2.5} strokeDasharray="3 4" />
        </g>
      )}

      {/* the ledger: the collection's synced rows */}
      <StoreBox p={P} x={LED.x} y={LED.y} w={LED.w} h={LED.h} op={led} glow={0.35 + 0.15 * Math.sin(clock * 1.3) + Math.sin(Math.PI * clamp(v(scene.rest))) * 0.5 + (steady > 0 && steady < 1 ? Math.sin(Math.PI * steady) * 0.5 : 0)} glint={clock * 0.1} />
      {led > 0.001 && (
        <g opacity={led}>
          <rect x={LED_X - 82} y={LED.y - 19} width={164} height={38} rx={19} fill={MAG} />
          <text x={LED_X} y={LED.y + 1} fontSize={24} fontFamily={FONT} fontWeight={800} fill="#ffffff" textAnchor="middle" dominantBaseline="middle">
            collection
          </text>
        </g>
      )}
      {/* the optimistic layer laid over the ledger */}
      {optLayer > 0.001 && (
        <g opacity={optLayer}>
          <rect x={LED.x - 14} y={LED.y + 28} width={LED.w + 28} height={LED.h - 14} rx={26} fill="#f9a8d4" fillOpacity={0.07} stroke="#f472b6" strokeWidth={3} strokeDasharray="12 8" />
          <Label x={LED.x + LED.w + 4} y={LED.y + 52} text="optimistic" size={22} color={PINK} anchor="start" weight={800} />
        </g>
      )}
      {rows.map((r) =>
        r.op > 0.001 ? (
          <RowCard key={r.key} p={P} x={LED_X} y={r.y} w={CARD_W} h={CARD_H} title={r.title} size={22} op={r.op * led} optimistic={r.opt ?? 0} struck={r.struck ?? 0} hot={r.hot ?? 0} hotColor={r.hotColor} />
        ) : null,
      )}
      <Note x={LED_X} y={108} text="made-up rows" op={smooth(span(fill0, 0.2, 0.5))} size={21} />

      {/* the snapshot tray */}
      {trayOp > 0.001 && (
        <g opacity={trayOp}>
          <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx={20} fill="#ffffff" fillOpacity={0.03} stroke="#9aa6b8" strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" />
        </g>
      )}
      <Label x={TRAY_X} y={136} text="plain array" size={24} op={v(scene.trayName) * (1 - v(scene.snapName)) * (1 - l4Out)} weight={700} />
      <Label x={TRAY_X} y={136} text="plain array = a snapshot" size={24} op={v(scene.snapName) * (1 - l4Out)} weight={700} />
      <Label x={TRAY_X} y={136} text="snapshot" size={24} op={Math.max(s2, s3, s4)} weight={700} />
      {/* snapshot 1: rows 1, 2 (changed), 4 (new); row 3 is missing */}
      {v(scene.s1) > 0 && v(scene.s1) < 1 && (
        <RowCard p={P} x={fromSrv(v(scene.s1)).x} y={SLOT_Y[1]} w={140} h={40} lines op={1 - v(scene.s1)} />
      )}
      <TrayCards
        rows={[
          { id: 1, title: 'buy milk' },
          { id: 2, title: 'walk the dog' },
          { id: 4, title: 'call Sam' },
        ]}
        slots={[0, 1, 3]}
        op={smooth(span(v(scene.s1), 0.5, 1)) * (1 - l4Out)}
        fadeIds={{ 1: v(scene.silent) }}
        moveIds={{ 2: { x: LED_X, y: SLOT_Y[1], u: upd }, 4: { x: LED_X, y: SLOT_Y[3], u: ins } }}
      />
      {/* compare lines: each incoming row to the stored row with the same id */}
      {compare > 0.001 &&
        [
          { y: SLOT_Y[0], dash: false, op: 1 - v(scene.silent) },
          { y: SLOT_Y[1], dash: false, op: 1 - smooth(upd) },
          { y: SLOT_Y[2], dash: true, op: 1 - smooth(span(del, 0.5, 1)) },
          { y: SLOT_Y[3], dash: true, op: 1 - smooth(ins) },
        ].map((c, i) => (
          <line key={i} x1={TRAY_X + 118} y1={c.y} x2={lerp(TRAY_X + 118, LED_X - CARD_W / 2 - 6, clamp(v(scene.compare) * 1.6 - i * 0.2))} y2={c.y} stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} strokeDasharray={c.dash ? '5 6' : undefined} opacity={compare * c.op} />
        ))}
      {/* compare, don't replace */}
      {replace > 0.001 && (
        <g opacity={replace}>
          <Arrow a={[TRAY_X, 118]} b={[LED_X, 118]} color={DIM} width={8} head={20} bow={30} u={v(scene.replace)} />
          <Label x={(TRAY_X + LED_X) / 2} y={66} text="replace" size={28} color={DIM} weight={800} />
          <path d={`M${(TRAY_X + LED_X) / 2 - 30},${74} L${(TRAY_X + LED_X) / 2 + 30},${124} M${(TRAY_X + LED_X) / 2 + 30},${74} L${(TRAY_X + LED_X) / 2 - 30},${124}`} stroke={RED} strokeWidth={7} strokeLinecap="round" opacity={span(v(scene.replace), 0.6, 1)} />
        </g>
      )}
      <Label x={(TRAY_X + LED_X) / 2} y={80} text="compare, don't replace" size={30} weight={800} op={smooth(span(v(scene.compare), 0.2, 0.6)) * (1 - l4Out)} />

      {/* stamps */}
      <Stamp y={SLOT_Y[0]} text="same: nothing" color={DIM} op={v(scene.st1) * (1 - l4Out)} />
      <Stamp y={SLOT_Y[1]} text="changed: update" color={DELTA} op={v(scene.st2) * (1 - l4Out)} />
      <Stamp y={SLOT_Y[3]} text="new: insert" color={GREEN} op={v(scene.st4) * (1 - l4Out)} />
      <Stamp y={SLOT_Y[2]} text="gone: delete" color={RED} op={v(scene.st3) * (1 - l4Out)} />

      {/* line 5: only the three deltas ride the live query to the screen */}
      {screenOp > 0.001 && (
        <g opacity={screenOp}>
          <rect x={LED.x + LED.w} y={300} width={SCREEN.x - LED.x - LED.w} height={22} fill="#1a1f2c" stroke="#7d879c" strokeWidth={2} />
          {[0, 1].map((k) => (
            <rect key={k} x={LED.x + LED.w + 34 + k * 40} y={294} width={10} height={34} rx={3} fill="#7d879c" />
          ))}
          <Label x={(LED.x + LED.w + SCREEN.x) / 2} y={278} text="live query" size={20} color={DIM} weight={700} />
          <rect x={SCREEN.x + 5} y={SCREEN.y + 10} width={SCREEN.w} height={SCREEN.h + 40} rx={18} fill="#05070c" opacity={0.5} />
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h + 40} rx={18} fill="#121722" stroke="#6b7893" strokeWidth={3} />
          <Label x={SCREEN.x + 14} y={SCREEN.y + 22} text="screen" size={22} anchor="start" weight={700} halo={false} />
          {screenList.slice(0, 5).map((t, k) => (
            <g key={t}>
              <rect x={SCREEN.x + 10} y={SCREEN.y + 44 + k * 34} width={SCREEN.w - 20} height={26} rx={6} fill={CARD} />
              <rect x={SCREEN.x + 20} y={SCREEN.y + 54 + k * 34} width={(SCREEN.w - 50) * (0.4 + 0.08 * t.length / 4)} height={6} rx={3} fill="#9aa3b3" />
            </g>
          ))}
          {ride > 0.9 && ride < 1 && <Glow x={SCREEN.x + SCREEN.w / 2} y={SCREEN.y + 110} r={120} color={DELTA} op={1} />}
        </g>
      )}
      {ride > 0 && ride < 1 &&
        ['update', 'insert', 'delete'].map((t, k) => {
          const u = clamp(ride * 1.4 - k * 0.2);
          if (u <= 0 || u >= 1) return null;
          const y0 = [SLOT_Y[1], SLOT_Y[2], SLOT_Y[2]][k];
          const x = lerp(LED_X + 60, SCREEN.x + SCREEN.w / 2, smooth(u));
          const y = lerp(y0, 311, smooth(clamp(u * 2))) + (u > 0.5 ? 0 : 0);
          return <DeltaChip key={t} p={P} x={x} y={y} text={t} size={20} op={Math.min(1, (1 - u) * 6, u * 8)} />;
        })}
      <Label x={(LED.x + LED.w + SCREEN.x + SCREEN.w) / 2 + 10} y={122} text="only changes go on" size={26} color={DELTA} op={v(scene.onlyTag) * (1 - l5Out)} weight={800} />
      <TrayCards
        rows={[
          { id: 1, title: 'buy milk' },
          { id: 2, title: 'walk the dog' },
          { id: 4, title: 'call Sam' },
        ]}
        slots={[0, 1, 2]}
        op={smooth(s2)}
        stampSame={v(scene.same2)}
      />
      <Label x={SCREEN.x + SCREEN.w / 2} y={SCREEN.y + SCREEN.h + 70} text="refetch, no change:" size={21} op={v(scene.noRepaint) * (1 - l5Out)} weight={700} />
      <Label x={SCREEN.x + SCREEN.w / 2} y={SCREEN.y + SCREEN.h + 96} text="no repaint" size={21} op={v(scene.noRepaint) * (1 - l5Out)} weight={700} />

      {/* line 6–7: POST, then the refetch */}
      <Arrow a={[LED.x - 20, SLOT_Y[3]]} b={[SRV.x + SRV.w + 10, SLOT_Y[3]]} color={BLUE} width={4} u={v(scene.post)} op={1 - l7Out} head={13} />
      <Label x={TRAY_X + 10} y={SLOT_Y[3] - 26} text="onInsert: POST" size={22} font={MONO} weight={700} color="#9cc3ff" op={smooth(span(v(scene.post), 0.3, 0.8)) * (1 - l7Out) * (1 - smooth(v(scene.s3)))} />
      {v(scene.postDot) > 0 && v(scene.postDot) < 1 && <ReqDot p={P} x={lerp(LED.x - 20, SRV.x + SRV.w + 10, smooth(v(scene.postDot)))} y={SLOT_Y[3]} r={8} />}
      <Arrow a={[LED.x - 20, SLOT_Y[4] + 2]} b={[SRV.x + SRV.w + 10, SLOT_Y[4] + 2]} color={BLUE} width={4} u={v(scene.refetch)} op={(1 - l7Out) * (1 - smooth(v(scene.s3)) * 0.5)} head={13} dash="10 8" />
      <Label x={TRAY_X + 10} y={SLOT_Y[4] + 30} text="refetch" size={22} font={MONO} weight={700} color="#9cc3ff" op={smooth(span(v(scene.refetch), 0.3, 0.8)) * (1 - l7Out)} />
      <Label x={TRAY_X + 10} y={66} text="you write the refetch" size={28} weight={800} color="#9cc3ff" op={v(scene.youWrite) * (1 - l7Out)} />
      <Note x={TRAY_X + 10} y={100} text="handlers don't refetch on their own" op={v(scene.youWrite) * (1 - l7Out)} size={20} />
      <TrayCards
        rows={[
          { id: 1, title: 'buy milk' },
          { id: 2, title: 'walk the dog' },
          { id: 4, title: 'call Sam' },
          { id: 5, title: 'new todo' },
        ]}
        slots={[0, 1, 2, 3]}
        op={smooth(s3)}
        fadeIds={{ 1: v(scene.quiet3), 2: v(scene.quiet3), 4: v(scene.quiet3) }}
      />
      {v(scene.write5) > 0 && l7Out < 1 && <line x1={TRAY_X + 118} y1={SLOT_Y[3]} x2={lerp(TRAY_X + 118, LED_X - CARD_W / 2 - 6, clamp(write5 * 2))} y2={SLOT_Y[3]} stroke={GREEN} strokeWidth={3} opacity={1 - l7Out} />}

      {/* line 8: the gate */}
      <TrayCards
        rows={[
          { id: 1, title: 'buy milk' },
          { id: 2, title: 'walk the dog' },
          { id: 4, title: 'call Sam' },
        ]}
        slots={[0, 1, 2]}
        op={smooth(s4)}
      />
      {v(scene.gate) * (1 - l8Out) > 0.001 && (
        <g opacity={v(scene.gate) * (1 - l8Out)}>
          <rect x={(TRAY.x + TRAY.w + LED.x - 14) / 2 - 9} y={TRAY.y - 6} width={18} height={TRAY.h + 12} rx={9} fill={RED} opacity={0.95} />
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={(TRAY.x + TRAY.w + LED.x - 14) / 2 - 9} y={TRAY.y + 20 + k * 62} width={18} height={22} fill="#ffffff" opacity={0.85} />
          ))}
        </g>
      )}
      <Label x={(TRAY.x + TRAY.w + LED.x - 14) / 2} y={TRAY.y - 30} text="gate" size={26} color={RED} op={v(scene.gateName) * (1 - l8Out)} weight={800} />
      <TxPill x={LED_X + 70} y={SLOT_Y[4] + 46} state="persisting" size={21} w={170} op={w6} />
      <Label x={TRAY_X + 30} y={74} text="sync waits while a write is persisting" size={24} op={v(scene.waits) * (1 - l8Out)} weight={700} />

      {/* line 9–10: the plug */}
      {socket > 0.001 && (
        <g opacity={socket}>
          <rect x={LED.x - 22} y={315 - 52} width={26} height={104} rx={8} fill="#0b0e15" stroke={MAG} strokeWidth={3} />
          {PLUGS.map((_, i) => (
            <Plug key={i} i={i} val={plugVal} popOut={i === 0 ? pop : 0} y={315} />
          ))}
        </g>
      )}
      {/* line 10: same query on the screen side; handler chips beside the plug */}
      {v(scene.query) > 0.001 && (
        <g opacity={v(scene.query)}>
          <rect x={SCREEN.x - 30} y={76} width={SCREEN.w + 40} height={96} rx={16} fill="#151a26" stroke="#4b5670" strokeWidth={2.5} />
          <Label x={SCREEN.x + SCREEN.w / 2 - 10} y={106} text="from todos" size={21} font={MONO} weight={700} halo={false} />
          <Label x={SCREEN.x + SCREEN.w / 2 - 10} y={140} text="where not done" size={21} font={MONO} weight={700} halo={false} />
          <Label x={SCREEN.x + SCREEN.w / 2 - 10} y={52} text="same query ✓" size={24} color={GREEN} weight={800} />
        </g>
      )}
      {v(scene.chipA) > 0.001 && (
        <g>
          <g opacity={v(scene.chipA)}>
            <rect x={70} y={398} width={470} height={44} rx={12} fill="#161b27" stroke={swapIn > 0.5 ? '#5d6a82' : BLUE} strokeWidth={2.5} />
            <Label x={90} y={421} text="query fetch:" size={20} color={DIM} anchor="start" weight={600} halo={false} />
            <Label x={218} y={421} text="handler: await refetch" size={20} font={MONO} anchor="start" weight={700} color={swapIn > 0.5 ? DIM : INK} halo={false} />
          </g>
          <g opacity={smooth(swapIn)}>
            <rect x={70} y={452} width={510} height={44} rx={12} fill="#161b27" stroke={BLUE} strokeWidth={2.5} />
            <Label x={90} y={475} text="sync engine:" size={20} color={DIM} anchor="start" weight={600} halo={false} />
            <Label x={218} y={475} text="handler: await awaitTxId(txid)" size={20} font={MONO} anchor="start" weight={700} halo={false} />
          </g>
        </g>
      )}
      {/* upgrade: the sync engine plug waits beside the socket, then clicks in with the new handler */}
      {upgrade > 0.001 && swapIn < 1 && (
        <g opacity={upgrade * (1 - swapIn)}>
          <rect x={90} y={150} width={250} height={70} rx={16} fill="#1d2433" stroke="#9aa6b8" strokeWidth={2.5} strokeDasharray="6 6" />
          <Label x={215} y={185} text="sync engine" size={23} weight={700} halo={false} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
