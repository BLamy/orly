// Celld, chapter 2: three nodes over one bucket; room-7's owner card rises out of it, is claimed by one compare and
// swap, refused to the loser, fenced by a lease, and flipped to a new owner with the epoch ticked from 3 to 4.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  Arrow,
  Bucket,
  C,
  CastDefs,
  CellBox,
  Check,
  Cross,
  ExampleTag,
  FONT,
  Gate,
  Label,
  NodeSlab,
  OwnerCard,
  ReqDot,
  Strike,
  clamp01,
  lerp,
  mix,
  seg,
  smooth,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'celld-2';
const on = (l: number, p: string) => voice.on(l, p);

// --- layout ----------------------------------------------------------------------------------------------------
const SL = [
  { x: 70, name: 'node-a' },
  { x: 475, name: 'node-b' },
  { x: 880, name: 'node-c' },
].map((n) => ({ ...n, y: 80, w: 330, h: 76 }));
const slabMid = (k: number) => ({ x: SL[k].x + SL[k].w / 2, y: SL[k].y + SL[k].h });
const cellSlot = (k: number) => ({ x: SL[k].x + 250, y: SL[k].y + SL[k].h / 2 });
const BK = { x: 170, y: 300, w: 940, h: 260 };
const SHELF = [372, 440, 508];
const SHELF_NAMES = ['deployments', 'cell state', 'ownership records'];
const CARD_HOME = { cx: 760, cy: 486, w: 92, h: 50 };
const CARD_BIG = { cx: 640, cy: 352, w: 440, h: 226 };
const CARD_MID = { cx: 640, cy: 420, w: 360, h: 170 };
const CARD_END = { cx: 640, cy: 378, w: 460, h: 230 };
const LEASE = { x: 190, y: 384, w: 132, h: 52 };
const AGATE = { x: 330, y: 212, w: 84, h: 70 };
const REQ_A = { x: SL[0].x + 40, y: 56 };
const REQ_B = { x: SL[1].x + 40, y: 56 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const n = (name: string, v = 0) => tl.channel<number>(name, v);
  const up = (c: ChannelRef<number>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  const clock = n('clock');
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  // line 0
  const nodesIn = n('nodesIn');
  const crown = n('crown');
  const crownX = n('crownX');
  const list = n('list');
  const listX = n('listX');
  const bucket = n('bucket');
  const wires = n('wires');
  const peerArc = n('peerArc');
  const hop = n('hop');
  const answer0 = n('answer0');
  up(nodesIn, 0, 0.6);
  up(crown, on(0, 'no') - 0.1, 0.5);
  tl.tween(crownX, 1, { at: on(0, 'election'), dur: 0.5, ease: ease.draw });
  up(list, on(0, 'no#2') - 0.1, 0.5);
  tl.tween(listX, 1, { at: on(0, 'list'), dur: 0.5, ease: ease.draw });
  down(crown, on(0, 'nodes'), 0.5);
  down(list, on(0, 'nodes'), 0.5);
  tl.tween(bucket, 1, { at: on(0, 'share') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(wires, 1, { at: on(0, 'one') , dur: 0.7, ease: ease.draw });
  up(peerArc, on(0, 'send'), 0.5);
  tl.tween(hop, 1, { at: on(0, 'write'), dur: 1.0, ease: ease.move });
  tl.tween(answer0, 1, { at: on(0, 'answer') - 0.3, dur: 1.2, ease: ease.move });
  down(peerArc, voice.end(0) + 0.3, 0.5);

  // line 1
  const daemon = n('daemon');
  const thick = n('thick');
  const shelf0 = n('shelf0');
  const shelf1 = n('shelf1');
  const shelf2 = n('shelf2');
  const blank = n('blank');
  tl.tween(daemon, 1, { at: on(1, 'same') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(thick, 1, { at: on(1, 'points'), dur: 0.6, ease: ease.move });
  up(shelf0, on(1, 'deployments') - 0.1, 0.5);
  up(shelf1, on(1, 'cell') - 0.1, 0.5);
  up(shelf2, on(1, 'ownership') - 0.1, 0.5);
  up(blank, on(1, 'records') - 0.2, 0.5, ease.pop);

  // line 2
  const reqA = n('reqA');
  const lift = n('lift');
  const shelfOut = n('shelfOut');
  const aPulse = n('aPulse');
  const arrowA = n('arrowA');
  const oneWrite = n('oneWrite');
  const exCard = n('exCard');
  tl.tween(reqA, 1, { at: on(2, 'request') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(shelfOut, 1, { at: on(2, 'nobody') - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(lift, 1, { at: on(2, 'nobody') - 0.1, dur: 1.1, ease: ease.move });
  up(exCard, on(2, 'owns'), 0.5);
  tl.tween(aPulse, 1, { at: on(2, 'must'), dur: 1.4, ease: ease.linear });
  tl.tween(arrowA, 0.82, { at: on(2, 'one'), dur: 0.7, ease: ease.draw });
  up(oneWrite, on(2, 'one') + 0.1, 0.5);
  down(oneWrite, voice.end(2) + 0.3, 0.5);

  // line 3
  const reqB = n('reqB');
  const arrowB = n('arrowB');
  const rule = n('rule');
  const land = n('land');
  const bounce = n('bounce');
  tl.tween(reqB, 1, { at: on(3, 'two') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(arrowB, 0.82, { at: on(3, 'try') - 0.2, dur: 0.7, ease: ease.draw });
  up(rule, on(3, 'compare'), 0.5);
  tl.tween(arrowA, 1, { at: on(3, 'exactly'), dur: 0.35, ease: ease.enter });
  up(land, on(3, 'exactly') + 0.3, 0.4, ease.pop);
  tl.tween(bounce, 1, { at: on(3, 'write') - 0.1, dur: 0.8, ease: ease.linear });
  down(rule, voice.end(3) + 0.3, 0.5);

  // line 4
  const rejected = n('rejected');
  const readCopy = n('readCopy');
  const proxy = n('proxy');
  const answer4 = n('answer4');
  const vote = n('vote');
  const voteX = n('voteX');
  up(rejected, on(4, 'clean') - 0.1, 0.4, ease.pop);
  up(readCopy, on(4, 'reads'), 0.5);
  tl.tween(proxy, 1, { at: on(4, 'proxies'), dur: 1.4, ease: ease.move });
  tl.tween(answer4, 1, { at: on(4, 'instead') - 0.1, dur: 1.1, ease: ease.move });
  up(vote, on(4, 'no') - 0.1, 0.5);
  tl.tween(voteX, 1, { at: on(4, 'nobody'), dur: 0.5, ease: ease.draw });
  const l4out = n('l4out');
  tl.tween(l4out, 1, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.move });

  // line 5
  const hiOwner = n('hiOwner');
  const hiEpoch = n('hiEpoch');
  const ticks = n('ticks');
  tl.tween(cam, { x: CARD_BIG.cx, y: CARD_BIG.cy + 20, k: 1.62 }, { at: voice.at(5) - 0.3, dur: 1.3, ease: ease.move });
  up(hiOwner, on(5, 'which'), 0.5);
  up(hiEpoch, on(5, 'epoch'), 0.5);
  tl.tween(ticks, 1, { at: on(5, 'counts'), dur: 1.0, ease: ease.linear });
  down(hiOwner, voice.end(5) + 0.2, 0.4);
  down(hiEpoch, voice.end(5) + 0.2, 0.4);
  down(ticks, voice.end(5) + 0.2, 0.4);

  // line 6
  const toMid = n('toMid');
  const lease = n('lease');
  const beat = n('beat');
  const beatStop = n('beatStop');
  const ring = n('ring', 1);
  const expired = n('expired');
  const fenced = n('fenced');
  const lateWrite = n('lateWrite');
  const notAck = n('notAck');
  tl.tween(cam, CAMERA_HOME, { at: voice.end(5) + 0.3, dur: 1.1, ease: ease.move });
  tl.tween(toMid, 1, { at: voice.end(5) + 0.3, dur: 1.1, ease: ease.move });
  up(lease, on(6, 'lease') - 0.1, 0.5);
  tl.tween(beat, 1, { at: on(6, 'alive'), dur: on(6, 'renew') - on(6, 'alive'), ease: ease.linear });
  up(beatStop, on(6, 'renew'), 0.4);
  tl.tween(ring, 0, { at: on(6, 'renew'), dur: on(6, 'expires') - on(6, 'renew') + 0.3, ease: ease.linear });
  up(expired, on(6, 'expires'), 0.4);
  up(fenced, on(6, 'fences'), 0.6);
  tl.tween(lateWrite, 1, { at: on(6, 'stale'), dur: 1.4, ease: ease.move });
  up(notAck, on(6, 'acknowledged') - 0.2, 0.4, ease.pop);
  const l6out = n('l6out');
  tl.tween(l6out, 1, { at: voice.end(6) + 0.2, dur: 0.5, ease: ease.move });

  // line 7
  const dead = n('dead');
  const expLbl = n('expLbl');
  const arrowB2 = n('arrowB2');
  const flip = n('flip');
  const roll = n('roll');
  const move = n('move');
  tl.tween(dead, 1, { at: on(7, 'dies') - 0.1, dur: 0.7, ease: ease.move });
  up(expLbl, on(7, 'expires'), 0.4);
  tl.tween(arrowB2, 1, { at: on(7, 'another'), dur: 0.6, ease: ease.draw });
  tl.tween(flip, 1, { at: on(7, 'swaps'), dur: 0.9, ease: ease.move });
  tl.tween(roll, 1, { at: on(7, 'epoch'), dur: 0.7, ease: ease.move });
  tl.tween(move, 1, { at: on(7, 'cell') - 0.1, dur: 1.0, ease: ease.move });

  // line 8
  const toEnd = n('toEnd');
  const oneW = n('oneW');
  const onlyB = n('onlyB');
  const pills = n('pills');
  const peers = n('peers');
  tl.tween(toEnd, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  up(oneW, on(8, 'one') - 0.1, 0.5);
  up(onlyB, on(8, 'exactly'), 0.6);
  up(pills, on(8, 'leases') - 0.1, 0.5);
  up(peers, on(8, 'peer') - 0.1, 0.5);

  return {
    tl, clock, cam, nodesIn, crown, crownX, list, listX, bucket, wires, peerArc, hop, answer0, daemon, thick, shelf0, shelf1,
    shelf2, blank, reqA, lift, shelfOut, aPulse, arrowA, oneWrite, exCard, reqB, arrowB, rule, land, bounce, rejected,
    readCopy, proxy, answer4, vote, voteX, l4out, hiOwner, hiEpoch, ticks, toMid, lease, beat, beatStop, ring, expired,
    fenced, lateWrite, notAck, l6out, dead, expLbl, arrowB2, flip, roll, move, toEnd, oneW, onlyB, pills, peers,
  };
}
const scene = buildScene();

const lerpCard = (a: typeof CARD_BIG, b: typeof CARD_BIG, u: number) => ({
  cx: lerp(a.cx, b.cx, u),
  cy: lerp(a.cy, b.cy, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

function Crown({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <path d="M-70,40 L-80,-34 L-38,0 L0,-52 L38,0 L80,-34 L70,40 Z" fill="#fbbf24" />
      <rect x={-72} y={40} width={144} height={18} rx={5} fill="#f59e0b" />
      {[-80, 0, 80].map((cx, i) => (
        <circle key={i} cx={cx} cy={i === 1 ? -52 : -34} r={9} fill="#fde68a" />
      ))}
    </g>
  );
}
function RollCall({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <rect x={-62} y={-62} width={124} height={130} rx={10} fill="#e2e8f0" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle cx={-36} cy={-34 + i * 30} r={7} fill="#64748b" />
          <rect x={-20} y={-38 + i * 30} width={66} height={9} rx={4} fill="#94a3b8" />
        </g>
      ))}
    </g>
  );
}
function BallotBox({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <rect x={-34} y={-62} width={50} height={60} rx={4} fill="#f8fafc" transform="rotate(-8)" />
      <rect x={-64} y={-18} width={128} height={86} rx={10} fill="#94a3b8" />
      <rect x={-40} y={-24} width={80} height={10} rx={4} fill="#1e293b" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const k = scene;
  const t = g(k.clock);
  const cam = s.get(k.cam);

  const nodesIn = g(k.nodesIn);
  const bucketU = g(k.bucket);
  const bkY = BK.y + (1 - smooth(bucketU)) * 120;
  const wires = g(k.wires);
  const thick = g(k.thick);
  const dead = g(k.dead);
  const fenced = g(k.fenced);
  const onlyB = g(k.onlyB);

  // owner card
  const lift = g(k.lift);
  const toMid = g(k.toMid);
  const toEnd = g(k.toEnd);
  let card = lerpCard(CARD_HOME, CARD_BIG, lift);
  card = lerpCard(card, CARD_MID, toMid);
  card = lerpCard(card, CARD_END, toEnd);
  const cardO = g(k.blank);
  const land = g(k.land);
  const flip = g(k.flip);
  const flipSx = Math.cos(Math.PI * flip);
  const roll = g(k.roll);
  const owner = land < 0.5 ? 'owner: nobody' : flip < 0.5 ? 'owner: node-a' : 'owner: node-b';
  const ownerColor = land < 0.5 ? '#8a94a6' : C.ink;
  const fs = card.h * 0.2;
  const cardTop = card.cy - card.h / 2;
  const cardL = card.cx - card.w / 2;

  // arrows from nodes to the card
  const arrowA = g(k.arrowA);
  const arrowB = g(k.arrowB);
  const bounce = g(k.bounce);
  const l4out = g(k.l4out);
  const aFrom = { x: slabMid(0).x + 60, y: slabMid(0).y + 6 };
  const aTo = { x: CARD_BIG.cx - 150, y: CARD_BIG.cy - CARD_BIG.h / 2 - 6 };
  const bFrom = { x: slabMid(1).x + 60, y: slabMid(1).y + 6 };
  const bTo = { x: CARD_BIG.cx + 110, y: CARD_BIG.cy - CARD_BIG.h / 2 - 6 };
  const bBack = bounce < 0.4 ? arrowB + (1 - arrowB) * smooth(bounce / 0.4) : 1 - 0.45 * smooth(seg(bounce, 0.4, 1));
  const bColor = mix('#ffffff', C.stopHi, seg(bounce, 0.3, 0.6));
  const arrowsO = 1 - l4out;

  // request dots
  const reqA = g(k.reqA);
  const reqB = g(k.reqB);
  const proxy = g(k.proxy);
  const answer4 = g(k.answer4);
  const rA = { x: lerp(-30, REQ_A.x, smooth(reqA)), y: REQ_A.y };
  const bArc = smooth(proxy);
  const rB = {
    x: lerp(lerp(1310, REQ_B.x, smooth(reqB)), REQ_A.x + 60, bArc),
    y: REQ_B.y - Math.sin(Math.PI * bArc) * 8,
  };

  // room-7 the cell: appears on node-a when the write lands, moves to node-b
  const move = g(k.move);
  const cellA = cellSlot(0);
  const cellB = cellSlot(1);
  const mv = smooth(move);
  const cellPos = { x: lerp(cellA.x, cellB.x, mv), y: lerp(cellA.y, cellB.y, mv) - Math.sin(Math.PI * mv) * 70 };
  const stopped = seg(fenced, 0.6, 1) * (1 - seg(move, 0.6, 1));

  // lease
  const leaseO = g(k.lease) * (1 - toEnd);
  const beat = g(k.beat);
  const ring = g(k.ring);
  const expired = g(k.expired);
  const leaseTop = { x: SL[0].x + SL[0].w / 2, y: LEASE.y };
  const hb0 = { x: SL[0].x + SL[0].w / 2, y: SL[0].y + SL[0].h };

  const dark = (kk: number) => (kk === 0 ? dead : 0);

  return (
    <Camera {...cam}>
      <CastDefs id={ID} />

      {/* the bucket --------------------------------------------------------------------------------------- */}
      {bucketU > 0.01 && (
        <g>
          <Bucket id={ID} x={BK.x} y={bkY} w={BK.w} h={BK.h} o={smooth(bucketU)} glow={wires * (0.5 + 0.15 * Math.sin(t * 1.5)) + onlyB * 0.3} label={lift > 0.5 ? 'bucket' : 'bucket = object storage'} labelX={lift > 0.5 ? BK.x + 110 : undefined} labelO={Math.abs(lift - 0.5) * 2 * clamp01((1.3 - cam.k) / 0.3)} labelSize={26} />
          {SHELF.map((y, i) => {
            const shelfO = [g(k.shelf0), g(k.shelf1), g(k.shelf2)][i];
            return (
              <g key={i}>
                <line x1={BK.x + 50} y1={bkY + (y - BK.y) + 14} x2={BK.x + BK.w - 50} y2={bkY + (y - BK.y) + 14} stroke={C.bucketHi} strokeOpacity={0.35 * shelfO} strokeWidth={3} />
                <Label x={BK.x + 60} y={bkY + (y - BK.y)} text={SHELF_NAMES[i]} size={28} anchor="start" color="#c8f5f2" o={shelfO * (1 - g(k.shelfOut))} />
              </g>
            );
          })}
          {/* things on the shelves */}
          {g(k.shelf0) > 0.01 &&
            [0, 1, 2].map((j) => (
              <rect key={j} x={640 + j * 70} y={bkY + (SHELF[0] - BK.y) - 26} width={52} height={36} rx={6} fill="#a78bfa" opacity={0.75 * g(k.shelf0) * (1 - g(k.shelfOut))} />
            ))}
          {g(k.shelf1) > 0.01 &&
            [0, 1, 2, 3, 4].map((j) => (
              <rect key={j} x={640 + j * 50} y={bkY + (SHELF[1] - BK.y) - 30} width={36} height={42} rx={4} fill={C.drum} opacity={0.75 * g(k.shelf1) * (1 - g(k.shelfOut))} />
            ))}
          {g(k.shelf2) > 0.01 &&
            [0, 2, 3].map((j) => (
              <rect key={j} x={640 + j * 60} y={bkY + (SHELF[2] - BK.y) - 26} width={46} height={30} rx={4} fill="#ffffff" opacity={0.55 * g(k.shelf2) * (1 - g(k.shelfOut))} />
            ))}
        </g>
      )}

      {/* wires from each node into the bucket */}
      {wires > 0.01 &&
        SL.map((sl, i) => {
          const x = sl.x + sl.w / 2;
          const y0 = sl.y + sl.h;
          const y1 = lerp(y0, bkY - 16, wires);
          const o = i === 0 ? 1 - dead * 0.8 : 1;
          return <line key={i} x1={x} y1={y0} x2={x} y2={y1} stroke={C.bucketHi} strokeWidth={lerp(3, 7, thick)} strokeOpacity={0.6 * o * (1 - lift * 0.6)} />;
        })}

      {/* line 0: no crown, no roll call -------------------------------------------------------------------- */}
      <Crown x={440} y={300} o={g(k.crown)} />
      <Label x={440} y={420} text="no leader election" size={32} o={g(k.crown)} />
      {g(k.crown) > 0.01 && <g opacity={g(k.crown)}><Strike x1={340} y1={360} x2={540} y2={220} p={g(k.crownX)} width={9} /></g>}
      <RollCall x={840} y={296} o={g(k.list)} />
      <Label x={840} y={420} text="no membership list" size={32} o={g(k.list)} />
      {g(k.list) > 0.01 && <g opacity={g(k.list)}><Strike x1={750} y1={370} x2={930} y2={220} p={g(k.listX)} width={9} /></g>}

      {/* line 0: a write to a peer, then the answer */}
      {g(k.peerArc) > 0.01 && (
        <g opacity={g(k.peerArc)}>
          <path d={`M${SL[0].x + 270},${SL[0].y + SL[0].h + 4} Q${(SL[0].x + 270 + SL[1].x + 60) / 2},${250} ${SL[1].x + 60},${SL[1].y + SL[1].h + 4}`} fill="none" stroke={C.req} strokeWidth={3} strokeDasharray="8 8" />
          {(() => {
            const u = smooth(g(k.hop));
            const p0 = { x: SL[0].x + 270, y: SL[0].y + SL[0].h + 4 };
            const p2 = { x: SL[1].x + 60, y: SL[1].y + SL[1].h + 4 };
            const p1 = { x: (p0.x + p2.x) / 2, y: 250 };
            const x = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
            const y = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
            return <ReqDot id={ID} x={x} y={y} r={12} o={g(k.hop) > 0.01 ? 1 : 0} />;
          })()}
          <Check x={SL[1].x + 110} y={SL[1].y + SL[1].h + 30} r={14} p={seg(g(k.hop), 0.9, 1) * 1} width={6} />
          <Label x={440} y={250} text="write → peers" size={28} />
        </g>
      )}
      {(() => {
        const u = g(k.answer0);
        if (u <= 0.01 || u >= 0.999) return null;
        const x = lerp(SL[0].x + 20, -20, smooth(u));
        return (
          <g>
            <ReqDot id={ID} x={x} y={SL[0].y - 18} r={12} angle={Math.PI} tail={20} o={1 - seg(u, 0.8, 1)} />
            <Label x={SL[0].x + 40} y={SL[0].y - 10} text="answer" size={24} anchor="start" color={C.reqHi} o={Math.min(seg(u, 0, 0.2), 1 - seg(u, 0.75, 1))} />
          </g>
        );
      })()}

      {/* the nodes -------------------------------------------------------------------------------------- */}
      {SL.map((sl, i) => {
        const subO = smooth(clamp01(g(k.daemon) * 1.6 - i * 0.3));
        const pulse = i === 0 ? Math.sin(Math.PI * clamp01(g(k.aPulse) * 2 % 1)) * (g(k.aPulse) > 0 && g(k.aPulse) < 1 ? 1 : 0) : 0;
        const lit = i === 1 ? onlyB : pulse;
        return (
          <NodeSlab
            key={i}
            id={ID}
            x={sl.x}
            y={sl.y}
            w={sl.w}
            h={sl.h}
            name={sl.name}
            o={nodesIn * (onlyB > 0 && i !== 1 ? 1 - onlyB * 0.45 : 1)}
            leds={t * 0.9 + i * 0.31}
            lit={lit}
            dead={dark(i)}
            vents={false}
          />
        );
      })}
      <ExampleTag x={1060} y={SL[2].y + SL[2].h + 34} text="made-up names" o={nodesIn} />
      {(() => {
        const u = g(k.daemon) * (1 - g(k.shelfOut));
        if (u <= 0.01) return null;
        const y = 206;
        return (
          <g opacity={u}>
            <line x1={slabMid(0).x - 60} y1={y} x2={slabMid(2).x - 60} y2={y} stroke="#cbd5e1" strokeWidth={2} />
            {[0, 1, 2].map((j) => (
              <line key={j} x1={slabMid(j).x - 60} y1={y} x2={slabMid(j).x - 60} y2={SL[j].y + SL[j].h + 6} stroke="#cbd5e1" strokeWidth={2} />
            ))}
            <rect x={slabMid(1).x - 172} y={y - 2} width={224} height={44} rx={10} fill="#0d1321" />
            <Label x={slabMid(1).x - 60} y={y + 30} text="same daemon" size={28} />
          </g>
        );
      })()}

      {/* fenced band on node-a */}
      {fenced > 0.01 && (
        <g opacity={fenced * (1 - dead)}>
          <rect x={SL[0].x} y={SL[0].y + SL[0].h + 4} width={SL[0].w} height={40} rx={8} fill={C.stop} />
          <Label x={SL[0].x + SL[0].w / 2} y={SL[0].y + SL[0].h + 33} text="fenced: cells stopped" size={26} color="#ffffff" weight={700} />
        </g>
      )}

      {/* room-7 sitting in its owner's slab */}
      <CellBox id={ID} cx={cellPos.x} cy={cellPos.y} s={56} o={land} dim={stopped} glow={0.5 * (1 - stopped)} />
      <Label x={cellPos.x + 40} y={cellPos.y + 10} text="room-7" size={24} anchor="start" o={land * (1 - stopped) * 0} />

      {/* requests */}
      <ReqDot id={ID} x={rA.x} y={rA.y} r={14} label={reqB > 0.01 && proxy < 0.99 ? 'A' : undefined} o={reqA * (1 - g(k.lift) * 0) * (1 - seg(answer4, 0, 0.2))} angle={0} tail={reqA < 1 ? 22 : 0} />
      <ReqDot id={ID} x={rB.x} y={rB.y} r={14} label="B" o={reqB * (1 - seg(proxy, 0.85, 1))} angle={Math.PI} tail={reqB < 1 || (proxy > 0 && proxy < 1) ? 22 : 0} />
      {(() => {
        if (answer4 <= 0.01 || answer4 >= 0.999) return null;
        const x = lerp(REQ_A.x, -30, smooth(answer4));
        return <ReqDot id={ID} x={x} y={REQ_A.y} r={14} angle={Math.PI} tail={22} o={1 - seg(answer4, 0.85, 1)} />;
      })()}
      {proxy > 0.01 && proxy < 0.99 && (
        <line x1={REQ_B.x} y1={REQ_B.y} x2={REQ_A.x + 60} y2={REQ_A.y} stroke={C.req} strokeOpacity={0.5 * Math.sin(Math.PI * proxy)} strokeWidth={3} strokeDasharray="6 8" />
      )}

      {/* the owner card ------------------------------------------------------------------------------------ */}
      <OwnerCard
        id={ID}
        cx={card.cx}
        cy={card.cy}
        w={card.w}
        h={card.h}
        o={cardO}
        flip={flipSx}
        title={card.w > 200 ? 'room-7' : undefined}
        line1={card.w > 200 ? owner : undefined}
        line1Color={ownerColor}
        line2={card.w > 200 && land > 0.5 ? (roll < 0.5 ? 'epoch 3' : 'epoch 4') : undefined}
        line2O={roll > 0 && roll < 1 ? Math.abs(roll - 0.5) * 2 : land}
        size={fs}
      />
      {card.w > 200 && (
        <ExampleTag x={cardL - 14} y={card.cy + card.h / 2 - 8} text="an example" anchor="end" o={g(k.exCard)} />
      )}
      {/* highlights when the card fills the stage */}
      {g(k.hiOwner) > 0.01 && <rect x={cardL + card.w * 0.05} y={cardTop + card.h * 0.55 - fs * 0.95} width={card.w * 0.82} height={fs * 1.25} rx={8} fill={C.req} opacity={0.28 * g(k.hiOwner)} />}
      {g(k.hiEpoch) > 0.01 && <rect x={cardL + card.w * 0.05} y={cardTop + card.h * 0.85 - fs * 0.95} width={card.w * 0.5} height={fs * 1.25} rx={8} fill={C.req} opacity={0.28 * g(k.hiEpoch)} />}
      {g(k.ticks) > 0.01 &&
        [1, 2, 3].map((v, j) => {
          const u = seg(g(k.ticks), j * 0.3, j * 0.3 + 0.25);
          const x = cardL + card.w * 0.64 + j * 44;
          const y = cardTop + card.h * 0.85 - fs * 0.35;
          return (
            <g key={v} opacity={Math.max(0.25, u)}>
              <circle cx={x} cy={y} r={17} fill={u > 0.5 ? C.req : 'none'} stroke={C.req} strokeWidth={3} />
              <text x={x} y={y + 7} fontSize={20} textAnchor="middle" fill={u > 0.5 ? '#2a1a00' : C.req} fontFamily={FONT.ui} fontWeight={800}>
                {v}
              </text>
            </g>
          );
        })}

      {/* arrows from the nodes to the card */}
      {arrowsO > 0.01 && (
        <g>
          <Arrow x1={aFrom.x} y1={aFrom.y} x2={aTo.x} y2={aTo.y} p={arrowA} color="#ffffff" width={9} head={24} o={arrowsO * (1 - toMid)} />
          <Arrow x1={bFrom.x} y1={bFrom.y} x2={bTo.x} y2={bTo.y} p={bounce > 0 ? bBack : arrowB} color={bColor} width={9} head={24} o={arrowsO} />
        </g>
      )}
      <Label x={aFrom.x - 30} y={226} text="one write" size={30} anchor="end" o={g(k.oneWrite)} />
      <Label x={card.cx + card.w / 2 + 24} y={cardTop + 94} text="only if the" size={28} anchor="start" o={g(k.rule)} />
      <Label x={card.cx + card.w / 2 + 24} y={cardTop + 130} text="owner is empty" size={28} anchor="start" o={g(k.rule)} />
      {land > 0.01 && land < 0.99 && <rect x={cardL - 10} y={cardTop - 10} width={card.w + 20} height={card.h + 20} rx={16} fill="none" stroke={C.ok} strokeWidth={6} opacity={1 - land} />}

      {/* line 4 */}
      <g opacity={1 - l4out}>
        <g transform={`translate(${600},${222}) rotate(-8)`} opacity={g(k.rejected)}>
          {g(k.rejected) > 0.01 && (
            <>
              <rect x={-74} y={-28} width={148} height={42} rx={6} fill="none" stroke={C.stopHi} strokeWidth={4} />
              <text x={0} y={4} fontSize={28} textAnchor="middle" fill={C.stopHi} fontFamily={FONT.ui} fontWeight={800}>
                rejected
              </text>
            </>
          )}
        </g>
        {g(k.readCopy) > 0.01 && (
          <g opacity={g(k.readCopy)} transform={`translate(${780 + (1 - g(k.readCopy)) * -30},${178}) rotate(4)`}>
            <rect x={0} y={0} width={196} height={46} rx={6} fill="#f1f5f9" />
            <text x={14} y={32} fontSize={24} fill={C.ink} fontFamily={FONT.ui} fontWeight={700}>
              owner: node-a
            </text>
          </g>
        )}
        <BallotBox x={1000} y={400} o={g(k.vote)} />
        {g(k.vote) > 0.01 && <g opacity={g(k.vote)}><Cross x={1000} y={412} r={66} p={g(k.voteX)} width={10} /></g>}
        <Label x={1000} y={512} text="no vote" size={32} o={g(k.vote)} />
      </g>

      {/* line 6: lease and heartbeat */}
      {leaseO > 0.01 && (
        <g opacity={leaseO}>
          <line x1={hb0.x} y1={hb0.y + 44 * fenced} x2={leaseTop.x} y2={leaseTop.y} stroke={mix(C.ok, '#5a6577', g(k.beatStop))} strokeWidth={3} strokeDasharray={g(k.beatStop) > 0.5 ? '4 8' : undefined} />
          {beat > 0 && beat < 1 &&
            [0, 1, 2].map((j) => {
              const u = (beat * 4.2 + j / 3) % 1;
              return <circle key={j} cx={lerp(hb0.x, leaseTop.x, u)} cy={lerp(hb0.y, leaseTop.y, u)} r={7} fill={C.ok} />;
            })}
          <Label x={hb0.x + 14} y={250} text="heartbeat" size={26} anchor="start" color={C.okHi} o={1 - g(k.beatStop)} />
          <rect x={LEASE.x} y={LEASE.y} width={LEASE.w} height={LEASE.h} rx={10} fill={mix('#e2e8f0', C.stop, expired * (1 - g(k.expLbl)))} />
          {g(k.expLbl) > 0.01 && <rect x={LEASE.x} y={LEASE.y} width={LEASE.w} height={LEASE.h} rx={10} fill="#6b7280" opacity={g(k.expLbl)} />}
          <circle cx={LEASE.x + 28} cy={LEASE.y + LEASE.h / 2} r={14} fill="none" stroke="#1d2430" strokeOpacity={0.25} strokeWidth={5} />
          <circle
            cx={LEASE.x + 28}
            cy={LEASE.y + LEASE.h / 2}
            r={14}
            fill="none"
            stroke="#1d2430"
            strokeWidth={5}
            strokeDasharray={`${88 * ring} 88`}
            transform={`rotate(-90 ${LEASE.x + 28} ${LEASE.y + LEASE.h / 2})`}
          />
          <text x={LEASE.x + 52} y={LEASE.y + 35} fontSize={28} fill="#1d2430" fontFamily={FONT.ui} fontWeight={800}>
            lease
          </text>
          <Label x={LEASE.x + LEASE.w + 14} y={LEASE.y + 36} text="expired" size={26} anchor="start" color={C.stopHi} o={expired} />
        </g>
      )}
      {/* line 6: the stale owner's late write stopped at the gate */}
      <g opacity={g(k.lateWrite) > 0 ? 1 - g(k.l6out) : 0}>
        <Gate x={AGATE.x + AGATE.w / 2} y={AGATE.y - 6} h={AGATE.h + 6} open={0} thick={18} o={seg(g(k.lateWrite), 0, 0.25)} />
        {(() => {
          const u = g(k.lateWrite);
          if (u <= 0.01) return null;
          const shake = u > 0.75 ? Math.sin(u * 60) * 4 * (1 - u) * 4 : 0;
          const p = smooth(seg(u, 0.1, 0.75));
          return <ReqDot id={ID} x={lerp(SL[0].x + 270, AGATE.x + 14, p) + shake} y={lerp(SL[0].y + SL[0].h + 4, AGATE.y + 44, p)} r={12} />;
        })()}
        <Cross x={AGATE.x + AGATE.w / 2} y={AGATE.y + 36} r={24} p={g(k.notAck)} width={8} />
        <Label x={AGATE.x + AGATE.w + 16} y={AGATE.y + 50} text="write not acknowledged" size={28} anchor="start" color={C.stopHi} o={g(k.notAck)} />
      </g>

      {/* line 7: node-b reaches for the card */}
      {g(k.arrowB2) > 0.01 && (
        <Arrow x1={bFrom.x} y1={bFrom.y} x2={card.cx + 40} y2={card.cy - card.h / 2 - 8} p={g(k.arrowB2)} color="#ffffff" width={9} head={24} o={1} />
      )}
      <Label x={bFrom.x + 30} y={226} text="one write" size={30} anchor="start" o={g(k.oneW)} />
      <Label x={bFrom.x - 40} y={226} text="one owner at a time" size={30} anchor="end" color={C.okHi} o={onlyB} />

      {/* line 8: leases and peer copies */}
      {g(k.pills) > 0.01 && (
        <g opacity={g(k.pills)}>
          <line x1={cardL} y1={card.cy} x2={360} y2={card.cy} stroke="#e2e8f0" strokeOpacity={0.6} strokeWidth={3} />
          <rect x={196} y={card.cy - 28} width={164} height={56} rx={28} fill="#e2e8f0" />
          <text x={278} y={card.cy + 10} fontSize={28} textAnchor="middle" fill="#1d2430" fontFamily={FONT.ui} fontWeight={800}>
            leases
          </text>
        </g>
      )}
      {g(k.peers) > 0.01 && (
        <g opacity={g(k.peers)}>
          <line x1={cardL + card.w} y1={card.cy} x2={900} y2={card.cy} stroke={C.req} strokeOpacity={0.7} strokeWidth={3} />
          <rect x={900} y={card.cy - 28} width={196} height={56} rx={28} fill={C.req} />
          <text x={998} y={card.cy + 10} fontSize={28} textAnchor="middle" fill="#2a1a00" fontFamily={FONT.ui} fontWeight={800}>
            peer copies
          </text>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
