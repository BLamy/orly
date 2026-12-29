// The URL Shortener, chapter 3: one paste is cut in two. The light strip becomes a teal row in the database, the heavy
// slab sinks into a deep-blue object store, and the path is the thread between them. An index races a full scan.
import type { ReactElement } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER,
  BLUE_LIT,
  CastDefs,
  Cross,
  Drum,
  GREEN_LIT,
  Glow,
  KeyIcon,
  LINK,
  Label,
  LinkPlate,
  Machine,
  ObjectStore,
  PasteCard,
  RED,
  Row,
  SOFT,
  TEAL,
  Tick,
  bump,
  clamp01,
  frac,
  lerp,
  mix,
  mono,
  run,
  smooth,
  vis,
} from './cast';
import type { RowCell } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const UID = 'url-shortener-3';
const D = voice.duration;

// ── the finished split ──
const DB = { x: 190, y: 150, rx: 78, h: 100 };
const ROW_X = 300;
const ROW_Y = 150;
const CELLS = [
  { w: 230, name: LINK },
  { w: 190, name: 'expiration' },
  { w: 160, name: 'created' },
  { w: 200, name: 'path' },
];
const cellMid = (i: number) => ROW_X + CELLS.slice(0, i).reduce((a, c) => a + c.w, 0) + CELLS[i].w / 2;
const ROW_END = ROW_X + CELLS.reduce((a, c) => a + c.w, 0); // 1080
const PATH_X = cellMid(3) + 62; // the pointer leaves the right of the path cell
const STORE = { x: 860, y: 455, w: 380, h: 150 };
const CARD = { x: 640, y: 320, w: 170, h: 220 };

// ── line 1: the chain ──
const CLIENT = { x: 130, y: 320 };
const WEB = { x: 420, y: 320 };
const WRITE = { x: 720, y: 320 };
const CHECK = { x: 1060, y: 320 };

// ── line 6: the table of 360,000,000 rows, drawn as a wall of lines ──
const WALL = { x0: 360, x1: 920, y0: 196, y1: 548 };
const WALL_LINES = 160;
const TARGET_Y = 452;
/** the index's jumps: a few levels of a tree, each much nearer to our row (not to scale) */
const JUMPS = [WALL.y0, TARGET_Y - 84, TARGET_Y + 34, TARGET_Y];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });

  // the plate
  const px = tl.channel('px', 230);
  const py = tl.channel('py', 82);
  const ps = tl.channel('ps', 30);
  const place = (at: number, x: number, y: number, sl: number, dur = 0.9) => {
    tl.tween(px, x, { at, dur, ease: ease.move });
    tl.tween(py, y, { at, dur, ease: ease.move });
    tl.tween(ps, sl, { at, dur, ease: ease.move });
  };
  const plate = vis(tl, 'plate', 0.05, undefined, 0.5);
  tl.tween(plate, 0, { at: voice.on(4, 'shortlink') + 0.5, dur: 0.4, ease: ease.move });

  // the card: where it is, how big
  const cx = tl.channel('cx', CARD.x);
  const cy = tl.channel('cy', 285);
  const cw = tl.channel('cw', 130);
  const card = vis(tl, 'card', voice.on(0, 'paste') - 0.1, undefined, 0.6);
  const moveCard = (at: number, x: number, y: number, w: number, dur = 0.9, e = ease.move) => {
    tl.tween(cx, x, { at, dur, ease: e });
    tl.tween(cy, y, { at, dur, ease: e });
    tl.tween(cw, w, { at, dur, ease: e });
  };

  // line 0: two homes
  const homes = vis(tl, 'homes', voice.on(0, 'two homes') - 0.1, voice.at(1) - 0.3, 0.6, 0.4);
  const homesLab = vis(tl, 'homesLab', voice.on(0, 'two homes') - 0.1, voice.at(1) - 0.3, 0.6, 0.4);

  // line 1: client → web server → write service
  const chain = vis(tl, 'chain', voice.on(1, 'client') - 0.1, voice.at(3) + 0.3, 0.5, 0.6);
  const web = vis(tl, 'web', voice.on(1, 'web server') - 0.1, voice.at(3) + 0.3, 0.5, 0.6);
  const proxy = vis(tl, 'proxy', voice.on(1, 'reverse proxy') - 0.1, voice.at(3) + 0.3, 0.5, 0.6);
  const write = vis(tl, 'write', voice.on(1, 'write service') - 0.6, voice.at(3) + 0.3, 0.5, 0.6);
  moveCard(voice.on(1, 'client') - 0.2, CLIENT.x, CLIENT.y - 74, 56, 0.9);
  moveCard(voice.on(1, 'create') , WEB.x, WEB.y - 80, 56, voice.on(1, 'web server') - voice.on(1, 'create') + 0.3);
  moveCard(voice.on(1, 'hands'), WRITE.x, WRITE.y - 80, 56, voice.on(1, 'write service') - voice.on(1, 'hands') + 0.4);
  const reqDot = tl.channel('reqDot', 0); // 0 at client, 1 at web, 2 at write
  tl.tween(reqDot, 1, { at: voice.on(1, 'create'), dur: voice.on(1, 'web server') - voice.on(1, 'create') + 0.3, ease: ease.move });
  tl.tween(reqDot, 2, { at: voice.on(1, 'hands'), dur: voice.on(1, 'write service') - voice.on(1, 'hands') + 0.4, ease: ease.move });

  // line 2: mint and check
  place(voice.at(2) - 0.1, WRITE.x, 196, 34);
  const remint = run(tl, 'remint', voice.on(2, 'minted') - 0.2, 1.0, ease.linear);
  const check = vis(tl, 'check', voice.on(2, 'checked') - 0.5, voice.at(3) + 0.4, 0.5, 0.6);
  const carry = run(tl, 'carry', voice.on(2, 'checked') - 0.3, 0.8);
  const ok = run(tl, 'ok', voice.on(2, 'database') - 0.05, 0.5, ease.draw);
  const dupe = run(tl, 'dupe', voice.on(2, 'no two') - 0.4, 1.4, ease.linear);
  const noTwo = vis(tl, 'noTwo', voice.on(2, 'no two') - 0.05, voice.at(3) + 0.4);
  place(voice.at(3) + 0.2, 230, 82, 30);

  // line 3: the split
  const dbx = tl.channel('dbx', CHECK.x);
  const dby = tl.channel('dby', CHECK.y);
  const dbr = tl.channel('dbr', 100);
  tl.tween(dbx, 640, { at: voice.on(3, 'relational') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(dby, 250, { at: voice.on(3, 'relational') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(dbr, 140, { at: voice.on(3, 'relational') - 0.3, dur: 1.0, ease: ease.move });
  const dbLab = vis(tl, 'dbLab', voice.on(3, 'relational') - 0.1);
  const hashLab = vis(tl, 'hashLab', voice.on(3, 'hash table') - 0.1, voice.on(3, 'stuffing') - 0.2);
  moveCard(voice.at(3) + 0.2, 1040, 330, 130, 0.9);
  const stuff = run(tl, 'stuff', voice.on(3, 'stuffing') - 0.1, voice.on(3, 'bloat') - voice.on(3, 'stuffing') + 0.2, ease.move);
  const bloat = tl.channel('bloat', 0);
  tl.tween(bloat, 1, { at: voice.on(3, 'bloat') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(bloat, 0, { at: voice.on(3, 'So the') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(stuff, 0, { at: voice.on(3, 'So the') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(dbx, DB.x, { at: voice.on(3, 'separates') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(dby, DB.y, { at: voice.on(3, 'separates') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(dbr, DB.rx, { at: voice.on(3, 'separates') - 0.2, dur: 1.0, ease: ease.move });
  moveCard(voice.on(3, 'So the') - 0.1, CARD.x, CARD.y, CARD.w, 0.8);
  const cut = run(tl, 'cut', voice.on(3, 'separates') - 0.1, 1.1, ease.move);
  const light = vis(tl, 'light', voice.on(3, 'light') - 0.05, voice.at(6) - 0.2);
  const heavy = vis(tl, 'heavy', voice.on(3, 'heavy') - 0.05, voice.on(5, 'object store') - 0.2);

  // line 4: the row
  const cells = CELLS.map((c, i) =>
    run(tl, `cell${i}`, i === 0 ? voice.on(4, 'shortlink') - 0.1 : voice.on(4, ['', 'expiration', 'created', 'path'][i]) - 0.1, 0.6, ease.enter),
  );
  place(voice.on(4, 'shortlink') - 0.2, cellMid(0) + 14, ROW_Y, 20, 0.6);
  const key = vis(tl, 'key', voice.on(4, 'primary') - 0.1, voice.at(6) - 0.2);
  const bytes = vis(tl, 'bytes', voice.on(4, 'two hundred') - 0.1, voice.at(6) - 0.2);
  const points = run(tl, 'points', voice.on(4, 'points') - 0.1, 0.9, ease.draw);

  // line 5: the object store
  const store = vis(tl, 'store', voice.on(5, 'sinks') - 0.2, undefined, 0.6);
  const sink = run(tl, 'sink', voice.on(5, 'sinks') - 0.1, 1.0, ease.move);
  const storeLab = vis(tl, 'storeLab', voice.on(5, 'object store') - 0.1);
  const s3 = vis(tl, 's3', voice.on(5, "Amazon's") - 0.1, voice.at(6) - 0.2);
  const noFile = vis(tl, 'noFile', voice.on(5, 'No file') - 0.1, voice.on(5, 'path in') - 0.1, 0.4, 0.6);
  const noFileX = run(tl, 'noFileX', voice.on(5, 'No file') + 0.4, 0.5, ease.draw);
  const thread = run(tl, 'thread', voice.on(5, 'path in') - 0.1, 1.2, ease.draw);
  const threadLab = vis(tl, 'threadLab', voice.on(5, 'thread') - 0.1);

  // line 6: the race
  const RACE_END = voice.at(7) - 0.3; // the wall leaves just before the next line
  const hideStore = tl.channel('hideStore', 0);
  tl.tween(hideStore, 1, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(hideStore, 0, { at: RACE_END + 0.1, dur: 0.7, ease: ease.move });
  const wall = run(tl, 'wall', voice.on(6, 'builds') - 0.1, 1.0, ease.move);
  const wallOff = run(tl, 'wallOff', RACE_END, 0.6);
  const sinkRow = tl.channel('sinkRow', 0);
  tl.tween(sinkRow, 1, { at: voice.on(6, 'builds') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sinkRow, 0, { at: RACE_END + 0.1, dur: 0.8, ease: ease.move });
  const RACE_AT = voice.on(6, 'watch') - 0.05;
  const jump = run(tl, 'jump', voice.on(6, 'logarithmic'), 1.4, ease.linear);
  tl.set(jump, 0, RACE_AT);
  tl.tween(jump, 1, { at: RACE_AT, dur: 1.2, ease: ease.linear });
  const idxLab = vis(tl, 'idxLab', voice.on(6, 'logarithmic') - 0.1, RACE_END);
  // the scan: the share of the wall it has checked, at one steady pace
  const SCAN_RATE = 0.09;
  const crawl = tl.channel('crawl', 0);
  const C0 = voice.on(6, 'crawl') - 0.1;
  tl.tween(crawl, SCAN_RATE * (RACE_AT - C0), { at: C0, dur: RACE_AT - C0, ease: ease.linear });
  tl.set(crawl, 0, RACE_AT);
  tl.tween(crawl, SCAN_RATE * (RACE_END + 0.6 - RACE_AT), { at: RACE_AT, dur: RACE_END + 0.6 - RACE_AT, ease: ease.linear });
  const scanLab = vis(tl, 'scanLab', voice.on(6, 'crawl') - 0.1, RACE_END);
  const count = vis(tl, 'count', voice.on(6, 'three hundred') - 0.1, RACE_END);

  // line 7: one request, one row, one object
  const client2 = vis(tl, 'client2', voice.on(7, 'write is done'), voice.end(7) + 0.4, 0.5, 0.5);
  const trip = tl.channel('trip', 0);
  tl.tween(trip, 1, { at: voice.on(7, 'one request') - 0.3, dur: voice.on(7, 'one row') - voice.on(7, 'one request') + 0.3, ease: ease.move });
  tl.tween(trip, 2, { at: voice.on(7, 'one row') + 0.3, dur: voice.on(7, 'one object') - voice.on(7, 'one row') - 0.2, ease: ease.move });
  tl.tween(trip, 3, { at: voice.on(7, 'response') - 0.1, dur: voice.on(7, 'back') - voice.on(7, 'response') + 0.2, ease: ease.move });
  const l1 = vis(tl, 'l1', voice.on(7, 'one request') - 0.05, voice.end(7) + 0.4);
  const l2 = vis(tl, 'l2', voice.on(7, 'one row') - 0.05, voice.end(7) + 0.4);
  const l3 = vis(tl, 'l3', voice.on(7, 'one object') - 0.05, voice.end(7) + 0.4);
  const newCard = run(tl, 'newCard', voice.on(7, 'one object') - 0.1, 0.5, ease.enter);
  const resp = vis(tl, 'resp', voice.on(7, 'back') - 0.05, voice.end(7) + 0.4);

  // line 8: the pace
  const pace = vis(tl, 'pace', voice.on(8, 'Four') - 0.1, undefined, 0.6);
  const master = vis(tl, 'master', voice.on(8, 'write master') - 0.1);
  const standby = vis(tl, 'standby', voice.on(8, 'standby') - 0.1);
  const calm = vis(tl, 'calm', voice.on(8, 'breathing') - 0.1);
  const next = run(tl, 'next', voice.on(8, 'read path') - 0.1, 0.9, ease.draw);

  return {
    tl, cam, clock, px, py, ps, plate, cx, cy, cw, card, homes, homesLab, chain, web, proxy, write, reqDot, remint, check, carry,
    ok, dupe, noTwo, dbx, dby, dbr, dbLab, hashLab, stuff, bloat, cut, light, heavy, cells, key, bytes, points, store, sink,
    storeLab, s3, noFile, noFileX, thread, threadLab, hideStore, wall, wallOff, sinkRow, jump, idxLab, crawl, scanLab,
    count, client2, trip, l1, l2, l3, newCard, resp, pace, master, standby, calm, next,
  };
}
const scene = buildScene();

function Laptop({ x, y, opacity = 1, s = 1 }: { x: number; y: number; opacity?: number; s?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x}, ${y}) scale(${s})`}>
      <rect x={-56} y={-44} width={112} height={74} rx={8} fill="#141c2c" stroke="#8aa0c8" strokeWidth={3} />
      <rect x={-46} y={-35} width={92} height={56} rx={4} fill="#1f3050" />
      <path d="M-74,34 L74,34 L64,46 L-64,46 Z" fill="#8aa0c8" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const clock = s.get(S.clock);
  const pX = s.get(S.px);
  const pY = s.get(S.py);
  const pS = s.get(S.ps);
  const cX = s.get(S.cx);
  const cY = s.get(S.cy);
  const cW = s.get(S.cw);
  const cH = (cW * CARD.h) / CARD.w;

  const remint = s.get(S.remint);
  const cut = smooth(s.get(S.cut));
  const sink = smooth(s.get(S.sink));
  const hideStore = s.get(S.hideStore);
  const sinkRow = smooth(s.get(S.sinkRow));
  const wall = s.get(S.wall);
  const wallOff = s.get(S.wallOff);
  const thread = s.get(S.thread);
  const trip = s.get(S.trip);
  const store = s.get(S.store);
  const cellsP = S.cells.map((c) => s.get(c));
  const rowOn = cellsP[0] > 0.001;
  const rowY = lerp(ROW_Y, TARGET_Y, sinkRow);
  const rowH = lerp(64, 30, sinkRow);
  const pace = s.get(S.pace);
  const master = s.get(S.master);
  const standby = s.get(S.standby);

  // plate characters: re-minted in line 2
  const drops = remint > 0.001 && remint < 0.999 ? Array.from({ length: 7 }, (_, i) => clamp01(remint * 2.2 - i * 0.17 - 0.2)) : undefined;

  // where the request dot is in line 1
  const reqDot = s.get(S.reqDot);
  const chain = s.get(S.chain);
  const reqX = reqDot < 1 ? lerp(CLIENT.x, WEB.x, smooth(reqDot)) : lerp(WEB.x, WRITE.x, smooth(reqDot - 1));

  // the card cut in two: the strip rises into the row, the slab drops to the store
  const strip = { x: lerp(cX, (ROW_X + ROW_END) / 2, cut), y: lerp(cY - cH / 2 + 12, ROW_Y, cut), w: lerp(cW, 300, cut), h: lerp(24, 20, cut) };
  const slab = {
    x: lerp(cX, STORE.x, cut),
    y: lerp(lerp(cY + 12, STORE.y - 150, cut), STORE.y + 2, sink),
    w: lerp(lerp(cW, 110, cut), STORE.w * 0.12, sink),
    h: lerp(lerp(cH - 24, 140, cut), STORE.h * 0.5, sink),
  };

  // the row's cells
  const rowCells: RowCell[] = CELLS.map((c, i) => ({
    w: c.w * lerp(1, 560 / 780, sinkRow),
    text: sinkRow > 0.5 ? undefined : i === 0 ? LINK : c.name,
    fill: cellsP[i],
    key: i === 0,
    lit: (i === 3 ? bump(thread) : 0) + (trip > 0.6 && trip < 1.6 ? bump(trip - 0.6) : 0),
  }));
  const rowX = lerp(ROW_X, WALL.x0, sinkRow);

  // line 7: the request's trip: client → row → store → client
  const C2 = { x: 150, y: 420 };
  let tripPt = { x: C2.x, y: C2.y };
  if (trip > 0 && trip <= 1) tripPt = { x: lerp(C2.x, cellMid(0), smooth(trip)), y: lerp(C2.y, ROW_Y + 40, smooth(trip)) };
  else if (trip > 1 && trip <= 2) {
    const u = smooth(trip - 1);
    tripPt = u < 0.4 ? { x: lerp(cellMid(0), PATH_X, u / 0.4), y: ROW_Y + 40 } : { x: lerp(PATH_X, STORE.x + 40, (u - 0.4) / 0.6), y: lerp(ROW_Y + 40, STORE.y - 30, (u - 0.4) / 0.6) };
  } else if (trip > 2) {
    // along the same curve the return trail draws
    const u = smooth(clamp01(trip - 2));
    const a = { x: STORE.x + 40, y: STORE.y - 30 };
    const c = { x: (a.x + C2.x) / 2, y: (a.y + C2.y) / 2 - 120 };
    tripPt = { x: (1 - u) * (1 - u) * a.x + 2 * u * (1 - u) * c.x + u * u * C2.x, y: (1 - u) * (1 - u) * a.y + 2 * u * (1 - u) * c.y + u * u * C2.y };
  }

  const storeOp = store * (1 - hideStore);
  const stX = STORE.x;
  const stY = STORE.y;
  const stW = STORE.w;
  const stH = STORE.h;
  const threadOp = (1 - hideStore) * clamp01(thread * 3);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs uid={UID} />
      <Glow uid={UID} kind="gWhite" x={640} y={330} r={620} />

      {/* ── line 0: two homes ── */}
      {s.get(S.homes) > 0.01 ? (
        <g opacity={s.get(S.homes)} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="10 9" strokeDashoffset={-clock * 10}>
          <rect x={ROW_X} y={ROW_Y - 32} width={ROW_END - ROW_X} height={64} rx={8} stroke={TEAL} />
          <rect x={STORE.x - STORE.w / 2} y={STORE.y - STORE.h / 2} width={STORE.w} height={STORE.h} rx={8} stroke={BLUE_LIT} />
        </g>
      ) : null}
      <Label x={1110} y={262} text="two homes" size={44} weight={800} opacity={s.get(S.homesLab)} />
      <Label x={1110} y={308} text="for one paste" size={30} color={SOFT} opacity={s.get(S.homesLab)} />

      {/* ── line 1: the chain ── */}
      {chain > 0.01 ? (
        <g opacity={chain}>
          <Laptop x={CLIENT.x} y={CLIENT.y} />
          <Label x={CLIENT.x} y={CLIENT.y + 82} text="client" size={30} />
          <line x1={CLIENT.x + 80} y1={CLIENT.y} x2={WEB.x - 130} y2={WEB.y} stroke="#3b4a66" strokeWidth={4} opacity={s.get(S.web)} />
          <line x1={WEB.x + 130} y1={WEB.y} x2={WRITE.x - 130} y2={WRITE.y} stroke="#3b4a66" strokeWidth={4} opacity={s.get(S.write)} />
          {reqDot > 0.01 && reqDot < 1.99 ? <circle cx={reqX} cy={CLIENT.y} r={11} fill={AMBER} /> : null}
          <Machine uid={UID} x={WEB.x} y={WEB.y} w={240} h={110} opacity={s.get(S.web)} label="web server" />
          <Label x={WEB.x} y={WEB.y + 84} text="reverse proxy" size={28} color={SOFT} opacity={s.get(S.proxy)} />
          <Label x={WEB.x} y={WEB.y + 118} text="forwards requests" size={24} color={SOFT} weight={500} opacity={s.get(S.proxy)} />
          <Machine uid={UID} x={WRITE.x} y={WRITE.y} w={240} h={110} opacity={s.get(S.write)} label="write service" />
        </g>
      ) : null}

      {/* ── line 2: checked against the database ── */}
      {s.get(S.check) > 0.01 ? (
        <g opacity={s.get(S.check)}>
          {(() => {
            const c = s.get(S.carry);
            if (c <= 0.01 || c >= 0.999) return null;
            return <LinkPlate uid={UID} x={lerp(WRITE.x, CHECK.x, smooth(c))} y={lerp(196, CHECK.y - 60, smooth(c)) - bump(c) * 40} slot={22} glow={0.2} />;
          })()}
          <Tick x={CHECK.x + 140} y={CHECK.y - 60} s={26} draw={s.get(S.ok)} />
          {(() => {
            const d = s.get(S.dupe);
            if (d <= 0.01 || d >= 0.999) return null;
            const inU = clamp01(d / 0.45);
            const outU = clamp01((d - 0.45) / 0.55);
            const x = outU > 0 ? lerp(CHECK.x - 40, CHECK.x - 260, smooth(outU)) : lerp(CHECK.x - 320, CHECK.x - 40, smooth(inU));
            const y = CHECK.y + 140 - bump(outU) * 50;
            return (
              <g opacity={1 - outU * 0.7}>
                <LinkPlate uid={UID} x={x} y={y} slot={22} glow={0} slotTint={() => (outU > 0 ? '#4a1620' : undefined)} />
                {outU > 0 ? <Cross x={x + 110} y={y - 30} s={14} /> : null}
              </g>
            );
          })()}
          <Label x={CHECK.x} y={CHECK.y + 196} text="no two pastes" size={30} color={RED} weight={700} opacity={s.get(S.noTwo)} />
          <Label x={CHECK.x} y={CHECK.y + 232} text="share a name" size={30} color={RED} weight={700} opacity={s.get(S.noTwo)} />
        </g>
      ) : null}

      {/* ── the database drum (it travels: checker, then the bloat test, then home beside the row) ── */}
      {(s.get(S.check) > 0.01 || s.get(S.dbLab) > 0.01) && master < 0.999
        ? (() => {
            const bl = s.get(S.bloat);
            const rx = s.get(S.dbr) * (1 + 0.35 * bl);
            const h = rx * 1.25 * (1 + 0.2 * bl);
            const op = Math.max(s.get(S.check), s.get(S.dbLab));
            return (
              <g>
                <Drum uid={UID} x={s.get(S.dbx)} y={s.get(S.dby)} rx={rx} h={h} red={bl} glow={0.25 + 0.4 * bl} opacity={op}>
                  {/* stuffed content: cards jammed inside */}
                  {s.get(S.stuff) > 0.01
                    ? Array.from({ length: 6 }, (_, i) => (
                        <PasteCard key={i} uid={UID} x={s.get(S.dbx) - rx * 0.55 + i * rx * 0.22} y={s.get(S.dby) + 8 + (i % 2) * 10} w={rx * 0.3} h={rx * 0.4} tag={false} lines={3} opacity={clamp01(s.get(S.stuff) * 6 - i) * 0.9} rot={(i - 2.5) * 7} />
                      ))
                    : null}
                </Drum>
                <Label x={s.get(S.dbx)} y={s.get(S.dby) + h / 2 + rx * 0.28 + 26} text="database" size={lerp(26, 30, clamp01((s.get(S.dbr) - 78) / 62))} color={TEAL} weight={700} opacity={op} />
              </g>
            );
          })()
        : null}
      {s.get(S.noTwo) > 0.01 ? <KeyIcon x={s.get(S.dbx) - 8} y={s.get(S.dby) + 14} s={30} opacity={s.get(S.noTwo) * s.get(S.check)} /> : null}
      <Label x={640} y={456} text="link → path" size={32} family={mono} color={SOFT} opacity={s.get(S.hashLab)} />
      {/* the stuffing: cards flying from the paste into the drum */}
      {s.get(S.stuff) > 0.01 && s.get(S.stuff) < 0.999
        ? Array.from({ length: 6 }, (_, i) => {
            const u = clamp01(s.get(S.stuff) * 1.6 - i * 0.12);
            if (u <= 0 || u >= 1) return null;
            return <PasteCard key={i} uid={UID} x={lerp(1040, 640, smooth(u))} y={lerp(330, 250, smooth(u)) - bump(u) * 80} w={lerp(70, 40, u)} h={lerp(90, 52, u)} tag={false} lines={3} />;
          })
        : null}
      <Label x={330} y={250} text="slow" size={44} color={RED} weight={800} opacity={s.get(S.bloat) * (0.75 + 0.25 * Math.sin(clock * 6))} />

      {/* ── the object store ── */}
      {storeOp > 0.01 ? (
        <g>
          <ObjectStore uid={UID} x={stX} y={stY} w={stW} h={stH} cards={4 + (sink > 0.99 ? 1 : 0) + (s.get(S.newCard) > 0.5 ? 1 : 0)} opacity={storeOp} />
          <Label x={stX} y={stY + stH / 2 + 34} text="object store" size={32} color={BLUE_LIT} weight={700} opacity={s.get(S.storeLab) * storeOp} />
          <Label x={STORE.x - STORE.w / 2 - 24} y={STORE.y + 10} text="like Amazon S3" size={28} color={SOFT} anchor="end" opacity={s.get(S.s3) * storeOp} />
        </g>
      ) : null}
      {/* no file servers to babysit */}
      {s.get(S.noFile) > 0.01 ? (
        <g opacity={s.get(S.noFile)}>
          <Machine uid={UID} x={1160} y={300} w={110} h={130} stroke="#6b7fa3">
            {[0, 1, 2].map((i) => (
              <rect key={i} x={1120} y={258 + i * 32} width={80} height={18} rx={4} fill="#0a0f1a" stroke="#6b7fa3" strokeOpacity={0.6} />
            ))}
          </Machine>
          <Cross x={1160} y={300} s={56} draw={s.get(S.noFileX)} />
          <Label x={1160} y={396} text="no file" size={28} color={SOFT} />
          <Label x={1160} y={430} text="servers" size={28} color={SOFT} />
        </g>
      ) : null}

      {/* ── the thread: the path ties the two homes ── */}
      {thread > 0.001 && threadOp > 0.01
        ? (() => {
            const y0 = ROW_Y + 32;
            const y1 = STORE.y - 10;
            const path = `M${PATH_X},${y0} C${PATH_X},${y0 + 120} ${STORE.x + 40},${y1 - 140} ${STORE.x + 40},${y1}`;
            return (
              <g opacity={threadOp}>
                <path d={path} fill="none" stroke={TEAL} strokeWidth={10} strokeOpacity={0.2} pathLength={1} strokeDasharray={`${thread} 1`} />
                <path d={path} fill="none" stroke="#b8fff3" strokeWidth={3} pathLength={1} strokeDasharray={`${thread} 1`} />
                {thread > 0.99 ? <circle cx={lerp(PATH_X, STORE.x + 40, smooth(frac(clock * 0.35)))} cy={lerp(y0, y1, frac(clock * 0.35))} r={5} fill="#e6fffb" opacity={0.8} /> : null}
                <Label x={(PATH_X + STORE.x + 40) / 2 - 40} y={(y0 + y1) / 2 - 10} text="path" size={32} anchor="end" color={TEAL} weight={800} opacity={s.get(S.threadLab)} />
              </g>
            );
          })()
        : null}
      {/* the row's pointer, before the thread exists */}
      {s.get(S.points) > 0.01 && thread < 0.05 ? (
        <g opacity={1 - clamp01(thread * 20)}>
          <line x1={PATH_X} y1={ROW_Y + 34} x2={PATH_X} y2={ROW_Y + 34 + 110 * s.get(S.points)} stroke={TEAL} strokeWidth={4} strokeDasharray="8 7" />
          <path d={`M${PATH_X - 12},${ROW_Y + 130 * s.get(S.points)} L${PATH_X + 12},${ROW_Y + 130 * s.get(S.points)} L${PATH_X},${ROW_Y + 150 * s.get(S.points)} Z`} fill={TEAL} opacity={clamp01(s.get(S.points) * 3 - 2)} />
        </g>
      ) : null}

      {/* ── line 6: the wall of 360,000,000 rows ── */}
      {wall > 0.01 && wallOff < 0.999 ? (
        <g opacity={1 - wallOff}>
          {Array.from({ length: WALL_LINES }, (_, i) => {
            const y = WALL.y0 + (i / (WALL_LINES - 1)) * (WALL.y1 - WALL.y0);
            if ((y - WALL.y0) / (WALL.y1 - WALL.y0) > wall) return null;
            const scanned = s.get(S.crawl) * (WALL.y1 - WALL.y0) + WALL.y0 > y;
            return <line key={i} x1={WALL.x0} y1={y} x2={WALL.x1} y2={y} stroke={scanned ? AMBER : '#3e5f70'} strokeOpacity={scanned ? 0.7 : 0.55} strokeWidth={1.2} />;
          })}
          {/* the crawler */}
          {s.get(S.crawl) > 0.001 ? <circle cx={WALL.x0 - 18} cy={WALL.y0 + s.get(S.crawl) * (WALL.y1 - WALL.y0)} r={10} fill={AMBER} /> : null}
          {s.get(S.crawl) > 0.001 ? <line x1={WALL.x0} y1={WALL.y0 + s.get(S.crawl) * (WALL.y1 - WALL.y0)} x2={WALL.x1} y2={WALL.y0 + s.get(S.crawl) * (WALL.y1 - WALL.y0)} stroke={AMBER} strokeWidth={3} opacity={0.9} /> : null}
          {/* the index: a few big jumps */}
          {s.get(S.jump) > 0.001
            ? (() => {
                const j = s.get(S.jump) * (JUMPS.length - 1);
                const i = Math.min(Math.floor(j), JUMPS.length - 2);
                const u = smooth(j - i);
                const y = lerp(JUMPS[i], JUMPS[i + 1], u);
                const arcs: ReactElement[] = [];
                for (let a = 0; a < Math.min(i + 1, JUMPS.length - 1); a++) {
                  const y0 = JUMPS[a];
                  const y1 = a === i ? y : JUMPS[a + 1];
                  const bulge = 24 + Math.abs(JUMPS[a + 1] - JUMPS[a]) * 0.35;
                  arcs.push(<path key={a} d={`M${WALL.x1 + 18},${y0} Q${WALL.x1 + 18 + bulge},${(y0 + y1) / 2} ${WALL.x1 + 18},${y1}`} fill="none" stroke={GREEN_LIT} strokeWidth={2.5} strokeOpacity={0.7} />);
                }
                const landed = s.get(S.jump) >= 0.999;
                return (
                  <g>
                    {arcs}
                    <circle cx={WALL.x1 + 18} cy={y} r={11} fill={GREEN_LIT} />
                    {landed ? <Glow uid={UID} kind="gGreen" x={WALL.x1 + 18} y={TARGET_Y} r={50 + 6 * Math.sin(clock * 5)} /> : null}
                  </g>
                );
              })()
            : null}
          <Label x={WALL.x0 - 44} y={WALL.y0 + 110} text="scan:" size={30} color={AMBER} weight={700} anchor="end" opacity={s.get(S.scanLab)} />
          <Label x={WALL.x0 - 44} y={WALL.y0 + 148} text="every row" size={30} color={AMBER} weight={700} anchor="end" opacity={s.get(S.scanLab)} />
          <Label x={WALL.x1 + 120} y={250} text="index:" size={30} color={GREEN_LIT} weight={700} anchor="start" opacity={s.get(S.idxLab)} />
          <Label x={WALL.x1 + 120} y={290} text="logarithmic" size={30} color={GREEN_LIT} weight={700} anchor="start" opacity={s.get(S.idxLab)} />
          <Label x={WALL.x1 + 120} y={328} text="time" size={30} color={GREEN_LIT} weight={700} anchor="start" opacity={s.get(S.idxLab)} />
          <Label x={WALL.x1 + 120} y={372} text="a few tree levels" size={24} color={SOFT} weight={600} anchor="start" opacity={s.get(S.idxLab)} />
          <Label x={(WALL.x0 + WALL.x1) / 2} y={150} text="360,000,000 rows" size={44} family={mono} weight={800} opacity={s.get(S.count)} />
        </g>
      ) : null}

      {/* ── the row ── */}
      {rowOn ? <Row uid={UID} x={rowX} y={rowY} h={rowH} cells={rowCells} glow={0.25 + 0.3 * bump(clamp01((trip - 0.6) * 1.2))} /> : null}
      <Label x={(ROW_X + ROW_END) / 2} y={ROW_Y - 62} text="light: the row" size={30} color={TEAL} weight={700} opacity={s.get(S.light) * (1 - sinkRow)} />
      <Label x={cellMid(0)} y={ROW_Y + 56} text="7 bytes · primary key" size={24} color={AMBER} weight={600} opacity={s.get(S.key) * (1 - sinkRow)} />
      <Label x={PATH_X - 20} y={ROW_Y + 56} text="up to 255 bytes" size={24} color={SOFT} weight={600} anchor="end" opacity={s.get(S.bytes) * (1 - sinkRow)} />

      {/* ── the card and its halves ── */}
      {s.get(S.card) > 0.01 && cut < 0.001 ? <PasteCard uid={UID} x={cX} y={cY + Math.sin(clock * 1.2) * 3} w={cW} h={cH} opacity={s.get(S.card)} tag={cW > 100} /> : null}
      {cut > 0.001 && cellsP[0] < 0.5 ? <rect x={strip.x - strip.w / 2} y={strip.y - strip.h / 2} width={strip.w} height={strip.h} rx={5} fill={mix('#ffffff', TEAL, cut)} opacity={1 - clamp01((cellsP[0] - 0.1) * 3)} /> : null}
      {cut > 0.001 && sink < 0.999 ? <PasteCard uid={UID} x={slab.x} y={slab.y} w={slab.w} h={slab.h} tag={slab.w > 100} lines={6} /> : null}
      <Label x={slab.x - 90} y={STORE.y - 150} text="heavy: the content" size={30} weight={700} anchor="end" opacity={s.get(S.heavy) * (1 - sink)} />

      {/* ── the plate ── */}
      <LinkPlate uid={UID} x={pX} y={pY} slot={pS} drops={drops} opacity={s.get(S.plate) * clamp01((pS - 25) / 4)} glow={0.6 + 0.15 * Math.sin(clock * 1.7)} />

      {/* ── line 7: the round trip ── */}
      {s.get(S.client2) > 0.01 ? (
        <g opacity={s.get(S.client2)}>
          <Laptop x={C2.x} y={C2.y} s={0.9} />
          <Label x={C2.x} y={C2.y + 76} text="1 request" size={30} weight={700} opacity={s.get(S.l1)} />
          {trip > 2.001 ? (
            <path
              d={`M${STORE.x + 40},${STORE.y - 30} Q${(STORE.x + 40 + C2.x) / 2},${(STORE.y - 30 + C2.y) / 2 - 120} ${C2.x},${C2.y}`}
              fill="none"
              stroke={GREEN_LIT}
              strokeWidth={3}
              pathLength={1}
              strokeDasharray={`${smooth(clamp01(trip - 2))} 1`}
              opacity={0.7}
            />
          ) : null}
          {trip > 0.01 && trip < 2.99 ? (
            trip > 2 ? <LinkPlate uid={UID} x={tripPt.x} y={tripPt.y - 30} slot={25} glow={0.6} /> : <Dot2 x={tripPt.x} y={tripPt.y} />
          ) : null}
          {s.get(S.resp) > 0.01 ? (
            <g opacity={s.get(S.resp)}>
              <rect x={40} y={300} width={410} height={58} rx={10} fill="#0d1a12" stroke={GREEN_LIT} strokeWidth={2} />
              <Label x={245} y={330} text={'"shortlink": "dSUUsvo"'} size={26} family={mono} weight={700} color={GREEN_LIT} />
            </g>
          ) : null}
        </g>
      ) : null}
      <Label x={ROW_END + 20} y={ROW_Y} text="1 row" size={30} weight={700} anchor="start" opacity={s.get(S.l2)} />
      <Label x={STORE.x + STORE.w / 2 + 60} y={STORE.y + 10} text="1 object" size={30} weight={700} anchor="start" opacity={s.get(S.l3)} />
      {s.get(S.newCard) > 0.01 && s.get(S.newCard) < 0.999 ? <PasteCard uid={UID} x={STORE.x + 40} y={lerp(STORE.y - 90, STORE.y, smooth(s.get(S.newCard)))} w={44} h={60} tag={false} lines={4} /> : null}

      {/* ── line 8: the pace, the master and its standby ── */}
      {pace > 0.01 ? (
        <g opacity={pace}>
          <Label x={(ROW_X + ROW_END) / 2} y={ROW_Y - 62} text="4 writes / second on average" size={32} weight={800} />
          <Label x={ROW_END + 16} y={ROW_Y - 62} text="peak: higher" size={24} color={RED} weight={700} anchor="start" />
          {/* the writes, four a second, arriving at the row */}
          {Array.from({ length: 6 }, (_, i) => {
            const t0 = Math.floor(clock * 4) / 4 - i * 0.25;
            const u = (clock - t0) / 0.9;
            if (u < 0 || u > 1) return null;
            return <circle key={i} cx={cellMid(0) - 40} cy={lerp(46, ROW_Y - 34, u)} r={7} fill={AMBER} opacity={clamp01(Math.min(u * 6, (1 - u) * 6))} />;
          })}
        </g>
      ) : null}
      {master > 0.01 ? (
        <g>
          <Drum uid={UID} x={DB.x} y={DB.y} rx={DB.rx} h={DB.h} glow={0.3 * s.get(S.calm)} opacity={1} />
          <Label x={DB.x} y={DB.y + DB.h / 2 + 48} text="write master" size={26} color={TEAL} weight={700} opacity={master} />
          <Drum uid={UID} x={DB.x} y={DB.y + 230} rx={DB.rx * 0.85} h={DB.h * 0.85} opacity={standby} />
          <Label x={DB.x} y={DB.y + 230 + DB.h * 0.42 + 46} text="standby replica" size={26} color={SOFT} weight={700} opacity={standby} />
          {standby > 0.01 ? <line x1={DB.x} y1={DB.y + DB.h / 2 + 70} x2={DB.x} y2={DB.y + 230 - DB.h * 0.42 - 26} stroke={TEAL} strokeWidth={3} strokeDasharray="6 6" strokeDashoffset={-clock * 12} opacity={standby} /> : null}
          <Tick x={DB.x - 112} y={DB.y - 10} s={20} draw={s.get(S.calm)} />
        </g>
      ) : null}
      {s.get(S.next) > 0.01 ? (
        <g opacity={clamp01(s.get(S.next) * 2)}>
          <path d={`M${1100},${270} L${1100 + 100 * s.get(S.next)},${270}`} stroke={AMBER} strokeWidth={16} strokeLinecap="round" />
          <path d={`M${1196},${246} L${1234},${270} L${1196},${294} Z`} fill={AMBER} opacity={clamp01(s.get(S.next) * 3 - 2)} />
          <Label x={1160} y={222} text="next:" size={28} color={AMBER} weight={700} />
          <Label x={1150} y={318} text="the read path" size={28} color={AMBER} weight={700} />
        </g>
      ) : null}
    </Camera>
  );
}

function Dot2({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={26} fill={AMBER} opacity={0.18} />
      <circle cx={x} cy={y} r={11} fill={AMBER} />
    </g>
  );
}

export const vizScene = () => scene;
