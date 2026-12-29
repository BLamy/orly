// Celld, chapter 3: one output gate holds each response until its write is safe. Pages run down the write-ahead log
// and its replica, ride to the bucket and to the peers' disks, and the first to land lifts the bar; the epoch in the
// path fences a stale owner, and a new owner gathers the tail and restores.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  Bucket,
  C,
  CastDefs,
  CellBox,
  Check,
  Drum,
  ExampleTag,
  FONT,
  Gate,
  Label,
  NodeSlab,
  ReqDot,
  Ticket,
  clamp01,
  lerp,
  mix,
  seg,
  smooth,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'celld-3';
const on = (l: number, p: string) => voice.on(l, p);

// --- layout ----------------------------------------------------------------------------------------------------
const GATE = { x: 640, y: 84, h: 316, thick: 46 };
const LANE = 356;
const WAIT = [580, 512, 444];
const EXIT_X = 870;
const CELL = { cx: 150, cy: 150, s: 150 };
const NODE_A = { x: 50, y: 240, w: 220, h: 56 };
const TAPE_X = 262;
const PITCH = 38;
const WAL_Y = 98;
const REP_Y = 178;
const TAPE_H = 34;
const LAMP = [
  { x: 750, y: 150, text: 'other nodes: on disk' },
  { x: 750, y: 206, text: 'bucket: upload landed' },
];
const PEERS = [
  { x: 990, y: 290, w: 240, h: 50, name: 'node-b' },
  { x: 990, y: 356, w: 240, h: 50, name: 'node-c' },
];
const peerDisk = (k: number) => ({ x: PEERS[k].x + 165, y: PEERS[k].y + 18 });
const BK = { x: 210, y: 452, w: 860, h: 118 };
const E3 = { x: 244, y: 470, w: 384, h: 82 };
const E4 = { x: 652, y: 470, w: 384, h: 82 };
const OWNER_SLOT_B = { x: 50, y: 240 };
const MID_SLOT = { x: 510, y: 300, w: 260, h: 60 };
const MID_CELL = { cx: 640, cy: 188, s: 190 };

// when each page is committed to the log; replica copies a beat later
const COMMITS = [13.4, 15.0, 16.6, 19.0];
const COMMIT_RESP = 21.9; // the response's own write, ticket #7
const COMMITS_L4 = [41.0, 41.6, 45.3]; // #8, #9, #10
const ALL_COMMITS = [...COMMITS, COMMIT_RESP, ...COMMITS_L4];
const SHADOW = 0.6;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, v = 0) => tl.channel<number>(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const clock = n('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0 -------------------------------------------------------------------------------------------------------
  const base = n('base');
  const gateOpen = n('gateOpen');
  const r0 = n('r0'); // response 0: 0 waiting, 1 out past the gate
  const promise = n('promise');
  const check0 = n('check0');
  const copies0 = n('copies0');
  const dies = n('dies');
  const msTag = n('msTag');
  const safe = n('safe');
  up(base, 0, 0.5);
  tl.tween(copies0, 1, { at: 0.4, dur: 1.6, ease: ease.move });
  up(promise, on(0, 'acknowledged') - 0.1, 0.5);
  tl.tween(gateOpen, 1, { at: on(0, 'acknowledged'), dur: 0.6, ease: ease.move });
  tl.tween(r0, 1, { at: on(0, 'acknowledged') + 0.3, dur: 1.1, ease: ease.move });
  up(check0, on(0, 'durable') - 0.1, 0.5, ease.pop);
  tl.tween(dies, 1, { at: on(0, 'dies'), dur: 0.5, ease: ease.move });
  up(msTag, on(0, 'one') - 0.05, 0.4);
  up(safe, on(0, 'data'), 0.6);
  // reset after the promise has been made
  const end0 = voice.end(0) + 0.15;
  down(promise, end0, 0.5);
  down(check0, end0, 0.5);
  down(msTag, end0, 0.5);
  down(safe, end0, 0.5);
  down(dies, end0, 0.6);
  down(copies0, end0, 0.5);
  tl.tween(gateOpen, 0, { at: end0, dur: 0.6, ease: ease.move });

  // line 1 -------------------------------------------------------------------------------------------------------
  const wal = n('wal');
  const walLbl = n('walLbl');
  const rep = n('rep');
  const repLbl = n('repLbl');
  const pbp = n('pbp');
  tl.tween(cam, { x: 420, y: 220, k: 1.35 }, { at: voice.at(1) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(wal, 1, { at: on(1, 'commit'), dur: 1.0, ease: ease.draw });
  up(walLbl, on(1, 'write-ahead') - 0.1, 0.5);
  tl.tween(rep, 1, { at: on(1, 'replica') - 0.1, dur: 0.9, ease: ease.draw });
  up(repLbl, on(1, 'replica'), 0.5);
  up(pbp, on(1, 'page') - 0.1, 0.5);
  tl.tween(cam, CAMERA_HOME, { at: voice.end(1) + 0.2, dur: 1.1, ease: ease.move });

  // line 2 -------------------------------------------------------------------------------------------------------
  const r7 = n('r7'); // response #7: 0 off, 1 at the gate
  const shake = n('shake');
  const ticket7 = n('ticket7');
  const gateLbl = n('gateLbl');
  tl.tween(r7, 1, { at: on(2, 'response') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(shake, 1, { at: on(2, 'not'), dur: 0.8, ease: ease.linear });
  up(ticket7, on(2, 'ticket') - 0.3, 0.5, ease.pop);
  up(gateLbl, on(2, 'output') - 0.1, 0.5);

  // line 3 -------------------------------------------------------------------------------------------------------
  const upload = n('upload');
  const lamps = n('lamps');
  const lamp2In = n('lamp2In');
  const peerCopy = n('peerCopy');
  const lampDisk = n('lampDisk');
  const lampUp = n('lampUp');
  const r7out = n('r7out');
  const first = n('first');
  tl.tween(upload, 1, { at: on(3, 'uploads'), dur: on(3, 'lands') - on(3, 'uploads'), ease: ease.move });
  up(lamps, on(3, 'leaves') - 0.1, 0.5);
  down(pbp, on(3, 'leaves') - 0.1, 0.5);
  up(lamp2In, on(3, 'upload#2') - 0.4, 0.4);
  tl.tween(peerCopy, 1, { at: on(3, 'response') - 0.2, dur: on(3, 'hold') - on(3, 'response') + 0.2, ease: ease.move });
  up(lampDisk, on(3, 'hold'), 0.3, ease.pop);
  tl.tween(gateOpen, 1, { at: on(3, 'hold') + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(r7out, 1, { at: on(3, 'hold') + 0.4, dur: 1.1, ease: ease.move });
  up(lampUp, on(3, 'lands'), 0.3, ease.pop);
  up(first, on(3, 'whichever'), 0.5);
  const end3 = voice.end(3) + 0.15;
  tl.tween(gateOpen, 0, { at: end3, dur: 0.5, ease: ease.move });
  down(lamps, end3, 0.5);
  down(first, end3, 0.5);
  down(lampDisk, end3, 0.4);
  down(lampUp, end3, 0.4);
  const r7gone = n('r7gone');
  up(r7gone, end3, 0.5);

  // line 4 -------------------------------------------------------------------------------------------------------
  const q8 = n('q8');
  const q9 = n('q9');
  const batch = n('batch');
  const batchLbl = n('batchLbl');
  const q89out = n('q89out');
  const q10 = n('q10');
  const nextSync = n('nextSync');
  tl.tween(q8, 1, { at: on(4, 'concurrent'), dur: 0.9, ease: ease.move });
  tl.tween(q9, 1, { at: on(4, 'concurrent') + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(batch, 1, { at: on(4, 'single') - 0.3, dur: on(4, 'upload') - on(4, 'single') + 0.6, ease: ease.move });
  up(batchLbl, on(4, 'batched'), 0.5);
  tl.tween(gateOpen, 1, { at: on(4, 'upload') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(q89out, 1, { at: on(4, 'upload') + 0.5, dur: 1.0, ease: ease.move });
  tl.tween(gateOpen, 0, { at: on(4, 'ticket') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(q10, 1, { at: on(4, 'ticket') - 0.2, dur: 1.0, ease: ease.move });
  up(nextSync, on(4, 'credited'), 0.5);
  const end4 = voice.end(4) + 0.15;
  down(batchLbl, end4, 0.5);
  down(nextSync, end4, 0.5);
  const q10gone = n('q10gone');
  up(q10gone, end4, 0.5);

  // line 5 -------------------------------------------------------------------------------------------------------
  const e3 = n('e3');
  const e3hi = n('e3hi');
  const partition = n('partition');
  const takeover = n('takeover');
  const e4 = n('e4');
  const stale = n('stale');
  const superseded = n('superseded');
  const fence = n('fence');
  const staleResp = n('staleResp');
  up(e3, on(5, 'path') - 0.2, 0.7);
  up(e3hi, on(5, 'epoch'), 0.5);
  up(partition, on(5, 'stale') - 0.3, 0.5);
  up(takeover, on(5, 'stale'), 0.8);
  up(e4, on(5, 'owner') , 0.7);
  tl.tween(stale, 1, { at: on(5, 'keeps'), dur: voice.end(5) - on(5, 'keeps') + 0.4, ease: ease.linear });
  tl.tween(staleResp, 1, { at: on(5, 'keeps'), dur: 1.0, ease: ease.move });
  up(superseded, on(5, 'dead') - 0.1, 0.4, ease.pop);
  up(fence, on(5, 'fenced'), 0.5);
  down(e3hi, voice.end(5) + 0.2, 0.4);

  // line 6 -------------------------------------------------------------------------------------------------------
  const aGone = n('aGone');
  const bHome = n('bHome');
  const tail = n('tail');
  const tailLbl = n('tailLbl');
  const restore = n('restore');
  const restoreLbl = n('restoreLbl');
  const resumes = n('resumes');
  const end5 = voice.end(5) + 0.2;
  up(aGone, end5, 0.6);
  down(partition, end5, 0.5);
  down(fence, end5, 0.5);
  tl.tween(bHome, 1, { at: on(6, 'wakes') - 0.2, dur: 1.2, ease: ease.move });
  const bLeft = n('bLeft');
  tl.tween(bLeft, 1, { at: voice.end(6) + 0.15, dur: 0.9, ease: ease.move });
  tl.tween(tail, 1, { at: on(6, 'gathers'), dur: 1.4, ease: ease.move });
  up(tailLbl, on(6, 'gathers'), 0.5);
  tl.tween(restore, 1, { at: on(6, 'restores') - 0.3, dur: 1.2, ease: ease.move });
  up(restoreLbl, on(6, 'restores') - 0.2, 0.5);
  up(resumes, on(6, 'there') - 0.3, 0.5, ease.pop);

  // line 7 -------------------------------------------------------------------------------------------------------
  const end6 = voice.end(6) + 0.15;
  const l6out = n('l6out');
  const gateBack = n('gateBack');
  const swap = n('swap');
  const truth = n('truth');
  const rf = n('rf'); // final response to the gate
  const peerCopy2 = n('peerCopy2');
  const upload2 = n('upload2');
  const lampDisk2 = n('lampDisk2');
  const rfOut = n('rfOut');
  const peerFirst = n('peerFirst');
  up(l6out, end6, 0.5);
  up(gateBack, end6 + 0.5, 0.7);
  up(swap, on(7, 'replaceable') - 0.2, 1.0, ease.move);
  up(truth, on(7, 'source') - 0.1, 0.6);
  tl.tween(rf, 1, { at: on(7, 'but') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(peerCopy2, 1, { at: on(7, 'write'), dur: on(7, 'nodes') - on(7, 'write'), ease: ease.move });
  tl.tween(upload2, 0.55, { at: on(7, 'write'), dur: voice.end(7) - on(7, 'write'), ease: ease.linear });
  up(lampDisk2, on(7, 'have') - 0.1, 0.3, ease.pop);
  tl.tween(gateOpen, 1, { at: on(7, 'have') + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(rfOut, 1, { at: on(7, 'have') + 0.3, dur: 1.0, ease: ease.move });
  up(peerFirst, on(7, 'before') - 0.1, 0.5);

  return {
    tl, clock, cam, base, gateOpen, r0, promise, check0, copies0, dies, msTag, safe, wal, walLbl, rep, repLbl, pbp, r7, shake,
    ticket7, gateLbl, upload, lamps, lamp2In, peerCopy, lampDisk, lampUp, r7out, first, r7gone, q8, q9, batch, batchLbl,
    q89out, q10, nextSync, q10gone, e3, e3hi, partition, takeover, e4, stale, superseded, fence, staleResp, aGone, bHome,
    tail, tailLbl, bLeft, restore, restoreLbl, resumes, l6out, gateBack, swap, truth, rf, peerCopy2, upload2, lampDisk2, rfOut,
    peerFirst,
  };
}
const scene = buildScene();

function Page({ x, y, o = 1, color = C.drum, w = 28 }: { x: number; y: number; o?: number; color?: string; w?: number }) {
  if (o <= 0.01) return null;
  const h = w * 0.86;
  return (
    <g opacity={clamp01(o)}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={4} fill={color} />
      <rect x={x - w * 0.3} y={y - h * 0.2} width={w * 0.6} height={3} fill="#000" opacity={0.25} />
      <rect x={x - w * 0.3} y={y + h * 0.08} width={w * 0.45} height={3} fill="#000" opacity={0.25} />
    </g>
  );
}

function Lamp({ x, y, on, o, text }: { x: number; y: number; on: number; o: number; text: string }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={clamp01(o)}>
      {on > 0.01 && <circle cx={x} cy={y} r={34} fill={`url(#${ID}-green)`} opacity={on} />}
      <circle cx={x} cy={y} r={15} fill={mix('#2b3240', C.ok, on)} stroke={mix('#6b7280', C.okHi, on)} strokeWidth={3} />
      <Label x={x + 28} y={y + 9} text={text} size={26} anchor="start" color={mix('#9aa8bd', '#ffffff', on)} />
    </g>
  );
}

const quad = (a: { x: number; y: number }, c: { x: number; y: number }, b: { x: number; y: number }, u: number) => ({
  x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
  y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
});

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const k = scene;
  const t = g(k.clock);
  const cam = s.get(k.cam);
  const base = g(k.base);
  const gateOpen = g(k.gateOpen);
  const aGone = g(k.aGone);
  const l6out = g(k.l6out);
  const gateO = base * (1 - aGone) + g(k.gateBack);
  const bHome = g(k.bHome);
  const aliveA = 1 - aGone;

  // --- the left: node-a with room-7, or node-b when it has taken over ------------------------------------------
  const dies = g(k.dies);
  const takeover = g(k.takeover);
  const partition = g(k.partition);

  // node-b travels from its peer slot to the owner slot in line 6
  const bLeft = g(k.bLeft);
  const nbX = lerp(lerp(PEERS[0].x, MID_SLOT.x, smooth(bHome)), OWNER_SLOT_B.x, bLeft);
  const nbY = lerp(lerp(PEERS[0].y, MID_SLOT.y, smooth(bHome)), OWNER_SLOT_B.y, bLeft);
  const nbW = lerp(lerp(PEERS[0].w, MID_SLOT.w, smooth(bHome)), NODE_A.w, bLeft);
  const nbH = lerp(lerp(PEERS[0].h, MID_SLOT.h, smooth(bHome)), NODE_A.h, bLeft);
  const nc = { cx: lerp(MID_CELL.cx, CELL.cx, bLeft), cy: lerp(MID_CELL.cy, CELL.cy, bLeft), s: lerp(MID_CELL.s, CELL.s, bLeft) };

  // --- tapes and pages ------------------------------------------------------------------------------------------
  const wal = g(k.wal) * aliveA;
  const rep = g(k.rep) * aliveA;
  const upload = g(k.upload);
  const batch = g(k.batch);
  const tapeEls: JSX.Element[] = [];
  const flyEls: JSX.Element[] = [];
  const tapeLen = (len: number) => (TAPE_X - 12) + len;
  if (wal > 0.01) {
    tapeEls.push(<rect key="walT" x={TAPE_X - 18} y={WAL_Y} width={(8 * PITCH + 12) * wal} height={TAPE_H} rx={6} fill="#1b2230" stroke="#3b4660" strokeWidth={2} />);
  }
  if (rep > 0.01) {
    tapeEls.push(<rect key="repT" x={TAPE_X - 18} y={REP_Y} width={(8 * PITCH + 12) * rep} height={TAPE_H} rx={6} fill="#1b2230" stroke="#3b4660" strokeWidth={2} strokeDasharray="7 5" />);
  }
  void tapeLen;
  ALL_COMMITS.forEach((at, i) => {
    const x = TAPE_X + i * PITCH;
    const d = seg(t, at, at + 0.4);
    if (d > 0 && wal > 0.5) {
      tapeEls.push(<Page key={`w${i}`} x={x} y={lerp(WAL_Y - 40, WAL_Y + TAPE_H / 2, smooth(d))} o={clamp01(d * 3) * aliveA} />);
    }
    // the replica copy: pages 0..4 are shipped in line 3; 5,6 in line 4's batch; 7 waits
    const rs = seg(t, at + SHADOW, at + SHADOW + 0.4);
    const slotR = i < 5 ? i : i - 5;
    const rx = TAPE_X + slotR * PITCH;
    if (rs > 0 && rep > 0.5) {
      const shipped = i < 5 ? upload : i < 7 ? batch : 0;
      if (shipped <= 0.001) {
        tapeEls.push(<Page key={`r${i}`} x={rx} y={lerp(WAL_Y + TAPE_H / 2, REP_Y + TAPE_H / 2, smooth(rs))} o={clamp01(rs * 3) * aliveA} />);
      }
    }
  });

  // uploaded pages: fly down into the bucket and settle on its floor
  const binX = (j: number) => 300 + j * 34;
  const binY = 522;
  const inE3 = smooth(g(k.e3));
  const restore = g(k.restore);
  const restoreDst = { x: MID_CELL.cx + 50, y: MID_CELL.cy + 50 };
  const bucketPage = (j: number, from: { x: number; y: number }, u: number, key: string) => {
    if (u <= 0.001) return;
    const home = { x: lerp(binX(j), E3.x + 30 + j * 34, inE3), y: lerp(binY, E3.y + 62, inE3) };
    const p = quad(from, { x: lerp(from.x, home.x, 0.5), y: from.y - 20 }, home, smooth(u));
    const ru = smooth(clamp01(restore * 1.5 - j * 0.07));
    const fin = ru > 0 ? quad(home, { x: home.x - 60, y: 300 }, restoreDst, ru) : p;
    flyEls.push(<Page key={key} x={fin.x} y={fin.y} o={ru > 0.95 ? 1 - seg(ru, 0.95, 1) : 1} />);
  };
  for (let i = 0; i < 5; i++) {
    const u = clamp01(upload * 1.25 - i * 0.06);
    bucketPage(i, { x: TAPE_X + i * PITCH, y: REP_Y + TAPE_H / 2 }, u, `u${i}`);
  }
  for (let i = 5; i < 7; i++) {
    const u = clamp01(batch * 1.1 - (i - 5) * 0.05);
    bucketPage(i, { x: TAPE_X + (i - 5) * PITCH, y: REP_Y + TAPE_H / 2 }, u, `u${i}`);
  }
  // the batch's outline: both pages in one bundle
  const batchFrame = batch > 0.02 && batch < 0.98;
  const bundle = batchFrame ? quad({ x: TAPE_X + PITCH / 2, y: REP_Y + TAPE_H / 2 }, { x: 420, y: 250 }, { x: binX(5) + 17, y: binY }, smooth(batch)) : null;

  // copies to the peers' disks (line 0, line 3, line 7)
  const copyPath = (u: number, k2: number, key: string, fromB = false) => {
    if (u <= 0.01) return;
    const a = fromB ? { x: OWNER_SLOT_B.x + 200, y: OWNER_SLOT_B.y + 28 } : { x: TAPE_X + 4 * PITCH, y: REP_Y + TAPE_H };
    const b = peerDisk(k2);
    const p = quad(a, { x: 790, y: 420 }, b, smooth(clamp01(u * 1.1 - k2 * 0.1)));
    if (u < 0.999) flyEls.push(<circle key={key} cx={p.x} cy={p.y} r={8} fill={C.req} />);
  };
  const copies0 = g(k.copies0);
  const peerCopy = g(k.peerCopy);
  const peerCopy2 = g(k.peerCopy2);
  copyPath(copies0, 0, 'c00');
  copyPath(copies0, 1, 'c01');
  copyPath(peerCopy, 0, 'c30');
  copyPath(peerCopy, 1, 'c31');
  copyPath(peerCopy2, 0, 'c70', true);
  copyPath(peerCopy2, 1, 'c71', true);
  const diskFull = Math.max(seg(copies0, 0.85, 1), seg(peerCopy, 0.85, 1), seg(peerCopy2, 0.85, 1));

  // the stale owner's pages keep going to e3 in line 5
  const stale = g(k.stale);
  if (stale > 0 && stale < 1 && aliveA > 0.01) {
    for (let j = 0; j < 4; j++) {
      const u = clamp01(stale * 4 - j * 0.9);
      if (u <= 0 || u >= 1) continue;
      const a = { x: TAPE_X + 7 * PITCH, y: REP_Y + TAPE_H / 2 };
      const b = { x: E3.x + 30 + (7 + j) * 34, y: E3.y + 62 };
      const p = quad(a, { x: 600, y: 300 }, b, smooth(u));
      flyEls.push(<Page key={`st${j}`} x={p.x} y={p.y} color="#f19aa0" o={aliveA} />);
    }
  }
  const staleLanded = stale > 0 ? Math.min(4, Math.floor(stale * 4 + 0.1)) : 0;

  // upload in line 7 stays in flight
  const upload2 = g(k.upload2);
  if (upload2 > 0.01) {
    const a = { x: OWNER_SLOT_B.x + 180, y: OWNER_SLOT_B.y + 56 };
    const b = { x: E4.x + 60, y: E4.y + 62 };
    const p = quad(a, { x: 400, y: 380 }, b, upload2);
    flyEls.push(<line key="u2line" x1={a.x} y1={a.y} x2={p.x} y2={p.y} stroke={C.drum} strokeOpacity={0.4} strokeWidth={3} strokeDasharray="5 7" />);
    flyEls.push(<Page key="u2page" x={p.x} y={p.y} />);
  }

  // --- responses -----------------------------------------------------------------------------------------------
  const resp: JSX.Element[] = [];
  const respAt = (x: number, key: string, o: number, ticket?: string, check = 0, sh = 0) => {
    if (o <= 0.01) return;
    const xx = x + sh;
    resp.push(
      <g key={key}>
        <ReqDot id={ID} x={xx} y={LANE} r={28} o={o} />
        {ticket && <Ticket x={xx} y={LANE - 58} n={ticket} o={o} w={92} h={44} color={mix(C.req, C.ok, check)} />}
        {check > 0.01 && !ticket && <Check x={xx + 2} y={LANE - 62} r={18} p={check} width={8} />}
      </g>,
    );
  };
  // line 0: a response that passes and is stamped
  const r0 = g(k.r0);
  respAt(lerp(WAIT[0], EXIT_X, smooth(r0)), 'r0', base * (1 - seg(t, voice.end(0), voice.end(0) + 0.5)), undefined, g(k.check0));
  // #7
  const r7 = g(k.r7);
  const r7out = g(k.r7out);
  const shakeU = g(k.shake);
  const sh = shakeU > 0 && shakeU < 1 ? Math.sin(shakeU * Math.PI * 8) * 7 * (1 - shakeU) : 0;
  const r7x = r7out > 0 ? lerp(WAIT[0], EXIT_X, smooth(r7out)) : lerp(300, WAIT[0], smooth(r7));
  respAt(r7x, 'r7', clamp01(r7 * 4) * (1 - g(k.r7gone)), g(k.ticket7) > 0.01 ? '#7' : undefined, seg(r7out, 0.7, 1), sh);
  // #8, #9, #10
  const q89out = g(k.q89out);
  const q8x = q89out > 0 ? lerp(WAIT[0], EXIT_X, smooth(q89out)) : lerp(300, WAIT[0], smooth(g(k.q8)));
  const q9x = q89out > 0 ? lerp(WAIT[1], EXIT_X - 60, smooth(q89out)) : lerp(300, WAIT[1], smooth(g(k.q9)));
  const qOut = 1 - seg(q89out, 0.8, 1);
  respAt(q9x, 'q9', clamp01(g(k.q9) * 4) * qOut, '#9');
  respAt(q8x, 'q8', clamp01(g(k.q8) * 4) * qOut, '#8');
  respAt(lerp(300, WAIT[0], smooth(g(k.q10))), 'q10', clamp01(g(k.q10) * 4) * (1 - g(k.q10gone)), '#10');
  // the stale owner's response waits forever
  const staleResp = g(k.staleResp);
  respAt(lerp(300, WAIT[0], smooth(staleResp)), 'sr', clamp01(staleResp * 4) * aliveA, undefined, 0, staleResp >= 1 ? Math.sin(t * 9) * 2 : 0);
  // line 7
  const rf = g(k.rf);
  const rfOut = g(k.rfOut);
  respAt(rfOut > 0 ? lerp(WAIT[0], EXIT_X, smooth(rfOut)) : lerp(300, WAIT[0], smooth(rf)), 'rf', clamp01(rf * 4), undefined, seg(rfOut, 0.7, 1));

  // --- lamps ---------------------------------------------------------------------------------------------------
  const lampsO = Math.max(g(k.lamps), g(k.gateBack));
  const lampDisk = Math.max(g(k.lampDisk), g(k.lampDisk2));
  const lampUp = g(k.lampUp);

  const e3 = g(k.e3);
  const e4 = g(k.e4);
  const sup = g(k.superseded);
  const resumes = g(k.resumes);
  const tail = g(k.tail);
  const swap = g(k.swap);

  return (
    <Camera {...cam}>
      <CastDefs id={ID} />

      {/* the bucket ---------------------------------------------------------------------------------------- */}
      <Bucket
        id={ID}
        x={BK.x}
        y={BK.y}
        w={BK.w}
        h={BK.h}
        o={base}
        glow={0.25 + g(k.truth) * (0.5 + 0.15 * Math.sin(t * 1.4))}
        label={g(k.truth) > 0.5 ? 'bucket: source of truth' : 'bucket'}
        labelO={(g(k.truth) > 0 && g(k.truth) < 1 ? Math.abs(g(k.truth) - 0.5) * 2 : 1) * clamp01((1.25 - cam.k) / 0.25)}
        labelSize={g(k.truth) > 0.5 ? 28 : 26}
        inset={0.04}
      />
      {/* the two prefixes */}
      {e3 > 0.01 && (
        <g opacity={e3}>
          <rect x={E3.x} y={E3.y} width={E3.w} height={E3.h} rx={10} fill="#0b2f2e" stroke={mix(C.bucketHi, C.stopHi, sup)} strokeWidth={3} opacity={1 - sup * 0.2} />
          {g(k.e3hi) > 0.01 && <rect x={E3.x + 152} y={E3.y + 12} width={56} height={40} rx={6} fill={C.req} opacity={0.45 * g(k.e3hi)} />}
          <text x={E3.x + 18} y={E3.y + 42} fontSize={30} fill={mix('#e6fffd', '#f6a5aa', sup)} fontFamily={FONT.mono} fontWeight={700}>
            room-7 / e3 /
          </text>
          {sup > 0.01 && (
            <g transform={`translate(${E3.x + E3.w - 100},${E3.y + 30}) rotate(-6)`} opacity={sup}>
              <rect x={-86} y={-24} width={172} height={40} rx={6} fill="#2a0f12" stroke={C.stopHi} strokeWidth={3} />
              <text x={0} y={6} fontSize={26} textAnchor="middle" fill={C.stopHi} fontFamily={FONT.ui} fontWeight={800}>
                superseded
              </text>
            </g>
          )}
        </g>
      )}
      {Array.from({ length: staleLanded }, (_, j) => (
        <Page key={`sl${j}`} x={E3.x + 30 + (7 + j) * 34} y={E3.y + 62} color="#f19aa0" o={e3 * (1 - l6out * 0)} />
      ))}
      {e4 > 0.01 && (
        <g opacity={e4}>
          <rect x={E4.x} y={E4.y} width={E4.w} height={E4.h} rx={10} fill="#0b2f2e" stroke={C.okHi} strokeWidth={3 + 2 * g(k.fence)} />
          <text x={E4.x + 18} y={E4.y + 42} fontSize={30} fill="#e6fffd" fontFamily={FONT.mono} fontWeight={700}>
            room-7 / e4 /
          </text>
          <rect x={E4.x + E4.w - 84} y={E4.y + 14} width={68} height={34} rx={17} fill={C.ok} />
          <text x={E4.x + E4.w - 50} y={E4.y + 38} fontSize={22} textAnchor="middle" fill="#04261a" fontFamily={FONT.ui} fontWeight={800}>
            live
          </text>
          {/* the chain between the prefixes, for restore */}
          {g(k.restore) > 0.01 && (
            <g opacity={seg(g(k.restore), 0, 0.2)}>
              <ellipse cx={E3.x + E3.w + 17} cy={E3.y + E3.h / 2} rx={16} ry={9} fill="none" stroke="#e6fffd" strokeWidth={4} />
              <ellipse cx={E3.x + E3.w + 17} cy={E3.y + E3.h / 2} rx={7} ry={14} fill="none" stroke="#e6fffd" strokeWidth={4} />
            </g>
          )}
        </g>
      )}
      {/* the gathered tail page lands in e4 */}
      {tail > 0.01 &&
        (() => {
          const a = peerDisk(1);
          const b = { x: E4.x + 40, y: E4.y + 62 };
          const p = quad(a, { x: 1100, y: 400 }, b, smooth(tail));
          const ru = smooth(clamp01(restore * 1.5 - 0.5));
          const fin = ru > 0 ? quad(b, { x: 700, y: 300 }, restoreDst, ru) : p;
          return <Page x={fin.x} y={fin.y} color={C.req} o={ru > 0.95 ? 1 - seg(ru, 0.95, 1) : 1} />;
        })()}
      <Label x={718} y={258} text="the path is the fence" size={32} anchor="start" color={C.okHi} weight={700} o={g(k.fence)} />
      <ExampleTag x={1070} y={430} text="an example" anchor="end" o={Math.max(e3, e4) * (1 - g(k.gateBack))} />

      {/* the gate ------------------------------------------------------------------------------------------ */}
      <Gate x={GATE.x} y={GATE.y} h={GATE.h} open={gateOpen} thick={GATE.thick} o={gateO} />
      <Label x={GATE.x} y={66} text="acknowledged = durable" size={34} weight={700} o={g(k.promise)} />
      {(() => {
        const o = g(k.gateLbl) * gateO;
        if (o <= 0.01) return null;
        const openNow = gateOpen > 0.5;
        return (
          <g opacity={o}>
            <text x={GATE.x} y={66} fontSize={32} textAnchor="middle" fontFamily={FONT.ui} fontWeight={700}>
              <tspan fill="#e6edf6">output gate: </tspan>
              <tspan fill={openNow ? C.okHi : C.stopHi}>{openNow ? 'open' : 'closed'}</tspan>
            </text>
          </g>
        );
      })()}
      <Lamp x={LAMP[0].x} y={LAMP[0].y} on={lampDisk} o={lampsO} text={LAMP[0].text} />
      <Lamp x={LAMP[1].x} y={LAMP[1].y} on={lampUp} o={Math.max(g(k.lamp2In) * g(k.lamps), g(k.gateBack))} text={LAMP[1].text} />
      <Label x={718} y={258} text="first one opens the gate" size={28} anchor="start" color={C.okHi} o={g(k.first)} />

      {/* the owner on the left ------------------------------------------------------------------------------ */}
      <g opacity={base * aliveA}>
        <CellBox id={ID} cx={CELL.cx} cy={CELL.cy} s={CELL.s} name="room-7" nameSize={28} dim={dies} glow={0.4 * (1 - dies)} />
        <NodeSlab id={ID} x={NODE_A.x} y={NODE_A.y} w={NODE_A.w} h={NODE_A.h} name="node-a" nameSize={26} leds={t} dead={dies} vents={false} />
      </g>
      <ExampleTag x={NODE_A.x} y={NODE_A.y + NODE_A.h + 38} text="made-up names" o={base * aliveA * (1 - g(k.msTag))} />
      <Label x={NODE_A.x} y={NODE_A.y + NODE_A.h + 38} text="1 ms later: node dies" size={26} anchor="start" color={C.stopHi} o={g(k.msTag)} />
      {/* the partition: node-a cut off */}
      {partition > 0.01 && aliveA > 0.01 && (
        <g opacity={partition * aliveA}>
          <polyline points="330,236 316,270 344,304 316,338 344,372 322,410" fill="none" stroke={C.stopHi} strokeWidth={6} strokeLinejoin="round" />
        </g>
      )}

      {/* tapes */}
      {tapeEls}
      <Label x={TAPE_X - 18} y={WAL_Y - 12} text="write-ahead log" size={26} anchor="start" o={g(k.walLbl) * aliveA} />
      <Label x={TAPE_X - 18} y={REP_Y - 12} text="replica" size={26} anchor="start" o={g(k.repLbl) * aliveA} />
      <Label x={TAPE_X + 120} y={REP_Y - 12} text="page by page" size={26} anchor="start" color={C.drum} o={g(k.pbp) * aliveA * (1 - g(k.lamps))} />

      {/* peers on the right */}
      {PEERS.map((p, i) => {
        const isB = i === 0;
        const x = isB ? nbX : p.x;
        const y = isB ? nbY : p.y;
        const w = isB ? nbW : p.w;
        const h = isB ? nbH : p.h;
        const lit = isB ? takeover : 0;
        return (
          <g key={i} opacity={base}>
            <NodeSlab id={ID} x={x} y={y} w={w} h={h} name={p.name} nameSize={26} leds={t + i * 0.4} vents={false} lit={lit} />
            {!(isB && bHome > 0.5) && (
              <Drum id={ID} cx={x + 150} cy={y + 14} rx={14} h={16} o={1} fill={diskFull > 0 && (i === 0 || i === 1) ? undefined : '#6b7280'} top={diskFull > 0.5 ? C.req : '#9ca3af'} band={false} />
            )}
          </g>
        );
      })}
      {/* the swap in line 7: a fresh node slides in under node-c */}
      {swap > 0.01 && (
        <g>
          <NodeSlab id={ID} x={PEERS[0].x + (1 - swap) * 300} y={PEERS[0].y} w={PEERS[0].w} h={PEERS[0].h} name="new node" nameSize={26} leds={t} vents={false} o={swap} />
          <Drum id={ID} cx={PEERS[0].x + (1 - swap) * 300 + 165} cy={PEERS[0].y + 14} rx={14} h={16} o={swap} fill={seg(peerCopy2, 0.85, 1) > 0 ? undefined : '#6b7280'} top={seg(peerCopy2, 0.85, 1) > 0.5 ? C.req : '#9ca3af'} band={false} />
          <g opacity={swap}>
            <path d={`M${PEERS[0].x - 26},${PEERS[0].y + 6} a 22 22 0 1 1 0 ${PEERS[0].h - 12}`} fill="none" stroke="#e2e8f0" strokeWidth={4} />
            <path d={`M${PEERS[0].x - 26},${PEERS[0].y + PEERS[0].h - 6} l 10 -8 l 0 16 z`} fill="#e2e8f0" />
          </g>
          <Label x={718} y={258} text="nodes: replaceable" size={30} anchor="start" o={swap * (1 - g(k.rf))} />
        </g>
      )}
      <Label x={1110} y={272} text="data still safe" size={28} color={C.okHi} weight={700} o={g(k.safe)} />
      <Label x={976} y={PEERS[1].y + 36} text="not in the bucket yet" size={26} anchor="end" color={C.reqHi} o={g(k.aGone) * (1 - g(k.tailLbl)) * (1 - l6out)} />
      {/* line 6 labels */}
      <Label x={976} y={PEERS[1].y + 36} text="gather the tail" size={28} anchor="end" color={C.reqHi} weight={700} o={g(k.tailLbl) * (1 - l6out)} />
      <Label x={560} y={424} text="then restore" size={28} anchor="end" color={C.drum} weight={700} o={g(k.restoreLbl) * (1 - l6out)} />

      {/* the new owner's room-7 */}
      {bHome > 0.01 && (
        <g>
          <CellBox id={ID} cx={nc.cx} cy={nc.cy} s={nc.s} name="room-7" nameSize={30} o={smooth(bHome)} dim={1 - resumes} glow={resumes * (0.5 + 0.1 * Math.sin(t * 2))} />
          <Label x={nc.cx + nc.s / 2 + 22} y={nc.cy + 10} text="room-7 resumes" size={30} anchor="start" color="#ffd1ea" weight={700} o={resumes * (1 - l6out)} />
        </g>
      )}
      {takeover > 0.01 && bHome < 0.01 && <CellBox id={ID} cx={PEERS[0].x + 110} cy={PEERS[0].y - 34} s={50} o={takeover} glow={0.4} />}

      {/* moving things */}
      {flyEls}
      {bundle && <rect x={bundle.x - 46} y={bundle.y - 22} width={92} height={44} rx={10} fill="none" stroke="#ffffff" strokeWidth={3} strokeDasharray="6 5" />}
      <Label x={300} y={432} text="#8 #9: one upload" size={28} anchor="start" color="#ffffff" o={g(k.batchLbl)} />
      <Label x={GATE.x + 90} y={LANE + 10} text="#10: next sync" size={28} anchor="start" color={C.reqHi} weight={700} o={g(k.nextSync)} />
      <ExampleTag x={570} y={432} text="an example" o={Math.max(g(k.ticket7) * (1 - g(k.r7gone)) * (1 - seg(r7out, 0, 0.3)), g(k.q8) * (1 - g(k.q10gone)) * (1 - seg(q89out, 0, 0.3)))} />
      {resp}

      {/* node-a dies, copies stay */}
      <Label x={718} y={258} text="acknowledged on a peer's disk first" size={28} anchor="start" color={C.okHi} weight={700} o={g(k.peerFirst)} />
    </Camera>
  );
}
export const vizScene = () => scene;
