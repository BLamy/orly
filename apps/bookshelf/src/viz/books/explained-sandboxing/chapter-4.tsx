// The Sandbox, chapter 4: the hatch as a toll gate. A price tag hangs on it, two runtimes stand either side of the
// wall, and every crossing is shown paying: the whole filesystem copied, a promise against a sixty-second clock, a log
// line re-posted. It ends on a toll board with three prices and a stream of messages paying them.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  CastDefs,
  Cross,
  DIM,
  Envelope,
  FileTree,
  GOLD,
  Glow,
  INK,
  MONO,
  MSG_LIT,
  Motes,
  OK,
  SAND_LIT,
  SNIP_LIT,
  SandboxFrame,
  Snippet,
  TAB_TEXT,
  Tab,
  Tag,
  Txt,
  Wall,
  arc,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  snippetH,
  stag,
  typed,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const LW = { x: 60, y: 130, w: 440, h: 360 };
const RW = { x: 780, y: 130, w: 440, h: 360 };
const LCX = LW.x + LW.w / 2;
const RCX = RW.x + RW.w / 2;
const WALL_X = 640;
const HY = 340; // the hatch
const TREE = ['/index.ts', '/package.json', '/src/main.ts'];
const TREE_L = { x: 92, y: 236 };
const TREE_R = { x: 812, y: 236 };
const GEAR_L = { x: 420, y: 268 };
const RING = { x: 392, y: HY, r: 50 };

const SNIP_CODE = ['// untrusted', 'const t = document.cookie;', 'console.log("hello");', 'run(agentCode);'];
const SNIP_W = 130;
const SNIP_SIZE = 12;
const SNIP_H = snippetH(SNIP_CODE.length, SNIP_SIZE);
const CODE_C = { x: RCX + 40, y: 300 };

const BOARD = { x: 740, y: 140, w: 450, h: 350 };
const PRICES = ['latency', 'asynchrony', 'copies'];
const STREAM_T = 1.7; // seconds between two paying messages at the end

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel('cam', { x: 640, y: 396, k: 1.55 });
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: the tag on the hatch, then two runtimes
  const stageIn = ch('stageIn');
  up(stageIn, 0, 0.6);
  const flip = ch('flip');
  tl.tween(flip, 1, { at: voice.on(0, 'not free') - 0.1, dur: 0.6, ease: ease.move });
  const splitTag = ch('splitTag');
  tl.tween(splitTag, 1, { at: voice.on(0, 'ergonomic') - 0.05, dur: 0.8, ease: ease.move });
  const tagsOut = ch('tagsOut');
  up(tagsOut, voice.at(1), 0.6, ease.move);
  const runtimes = ch('runtimes');
  up(runtimes, voice.on(0, 'two runtimes') - 0.05, 0.7, ease.move);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(0, 'written plainly'), dur: 1.6, ease: ease.move });
  const namesOut = ch('namesOut');
  up(namesOut, voice.at(5), 0.6, ease.move);

  // line 1: the filesystem
  const treeL = ch('treeL');
  up(treeL, voice.on(1, 'the filesystem') - 0.05, 0.8);
  down(treeL, voice.at(2), 0.5);
  const pointer = ch('pointer');
  tl.tween(pointer, 1, { at: voice.on(1, 'one object') - 0.05, dur: 0.6, ease: ease.draw });
  down(pointer, voice.at(2), 0.5);
  const trustedLabel = ch('trustedLabel');
  up(trustedLabel, voice.on(1, 'trusted path') - 0.05, 0.5);
  down(trustedLabel, voice.at(2), 0.5);
  const copy = ch('copy'); // 0..1 the photocopy flash, 1..2 the copy travels through the hatch
  tl.tween(copy, 1, { at: voice.on(1, 'snapshotted') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(copy, 2, { at: voice.on(1, 'mailed over') - 0.1, dur: 1.3, ease: ease.move });
  down(copy, voice.at(2), 0.5);
  const copyLabel = ch('copyLabel');
  up(copyLabel, voice.on(1, 'snapshotted') - 0.05, 0.5);
  down(copyLabel, voice.at(2), 0.5);
  const writes = ch('writes');
  tl.tween(writes, 1, { at: voice.on(1, 'every write') - 0.05, dur: 2.9, ease: ease.linear });
  const writeLabel = ch('writeLabel');
  up(writeLabel, voice.on(1, 'every write') - 0.05, 0.5);
  down(writeLabel, voice.at(2), 0.5);

  // line 2: a plain call against a promise and its clock
  const syncChip = ch('syncChip');
  up(syncChip, voice.on(2, 'trusted run') - 0.05, 0.5, ease.pop);
  const syncRet = ch('syncRet');
  tl.tween(syncRet, 1, { at: voice.on(2, 'plain synchronous') - 0.05, dur: 0.5, ease: ease.pop });
  const asyncChip = ch('asyncChip');
  up(asyncChip, voice.on(2, 'sandboxed run') - 0.05, 0.5, ease.pop);
  const promise = ch('promise');
  up(promise, voice.on(2, 'promise') - 0.05, 0.5, ease.pop);
  const reqOut = ch('reqOut');
  tl.tween(reqOut, 1, { at: voice.on(2, 'request goes out') - 0.1, dur: 1.3, ease: ease.linear });
  const running = ch('running');
  up(running, voice.on(2, 'goes out') + 0.3, 0.5, ease.pop);
  down(running, voice.at(4), 0.5);
  const wait = ch('wait');
  tl.tween(wait, 0.08, { at: voice.on(2, 'wait for a reply') - 0.05, dur: 2.4, ease: ease.linear });
  tl.tween(wait, 1, { at: voice.on(2, 'sixty seconds') - 0.05, dur: 2.1, ease: ease.linear });
  const sixty = ch('sixty');
  up(sixty, voice.on(2, 'sixty seconds') - 0.05, 0.4);
  const reject = ch('reject');
  up(reject, voice.on(2, 'rejected') - 0.05, 0.4, ease.pop);
  const keeps = ch('keeps');
  up(keeps, voice.on(2, 'Simple code') - 0.05, 0.5);
  const l2Out = ch('l2Out');
  up(l2Out, voice.at(3), 0.6, ease.move);

  // line 3: a log line pays
  const handset = ch('handset');
  up(handset, voice.on(3, 'function callback') - 0.1, 0.5, ease.pop);
  const bounce = ch('bounce');
  tl.tween(bounce, 1, { at: voice.on(3, 'cannot be copied') - 0.35, dur: 1.5, ease: ease.linear });
  const fnLabel = ch('fnLabel');
  up(fnLabel, voice.on(3, 'cannot be copied') + 0.1, 0.5);
  const logMsg = ch('logMsg');
  tl.tween(logMsg, 1, { at: voice.on(3, 'packages each log') - 0.1, dur: 1.5, ease: ease.linear });
  const eachLabel = ch('eachLabel');
  up(eachLabel, voice.on(3, 'packages each log'), 0.5);
  const reemit = ch('reemit');
  tl.tween(reemit, 1, { at: voice.on(3, 're-emits') - 0.25, dur: 0.6, ease: ease.move });
  const l3Out = ch('l3Out');
  up(l3Out, voice.at(4), 0.6, ease.move);

  // line 4: two lanes, and the word said out loud
  const lanes = ch('lanes');
  up(lanes, voice.on(4, 'unsafe path') - 0.05, 0.8);
  const ownCode = ch('ownCode');
  up(ownCode, voice.on(4, 'Your own code') - 0.05, 0.5);
  const noToll = ch('noToll');
  up(noToll, voice.on(4, 'no toll') - 0.05, 0.4, ease.pop);
  const flag = ch('flag');
  tl.tween(flag, 1, { at: voice.on(4, 'choose it out loud') - 0.05, dur: 1.1, ease: ease.linear });
  const outLoud = ch('outLoud');
  up(outLoud, voice.on(4, 'out loud') - 0.05, 0.5);
  const l4Out = ch('l4Out');
  up(l4Out, voice.at(5), 0.6, ease.move);

  // line 5: the toll board
  tl.tween(cam, { x: 790, y: 330, k: 1.08 }, { at: voice.at(5), dur: 1.4, ease: ease.move });
  const board = ch('board');
  up(board, voice.on(5, 'boundary costs') - 0.05, 0.7, ease.move);
  const prices = ch('prices');
  tl.tween(prices, 1, { at: voice.on(5, 'latency') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(prices, 2, { at: voice.on(5, 'asynchrony') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(prices, 3, { at: voice.on(5, 'copies') - 0.05, dur: 0.5, ease: ease.pop });
  const stamp = ch('stamp');
  up(stamp, voice.on(5, 'on every crossing') - 0.05, 0.45, ease.pop);
  const stream = ch('stream');
  const s0 = voice.on(5, 'on every crossing') - 0.3;
  tl.tween(stream, (D - s0) / STREAM_T, { at: s0, dur: D - s0, ease: ease.linear });

  return {
    tl, cam, drift, stageIn, flip, splitTag, tagsOut, runtimes, namesOut, treeL, pointer, trustedLabel, copy, copyLabel,
    writes, writeLabel, syncChip, syncRet, asyncChip, promise, reqOut, running, wait, sixty, reject, keeps, l2Out, handset,
    bounce, fnLabel, logMsg, eachLabel, reemit, l3Out, lanes, ownCode, noToll, flag, outLoud, l4Out, board, prices, stamp,
    stream,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Gear({ cx, cy, r, turn, color, opacity = 1 }: { cx: number; cy: number; r: number; turn: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${cx} ${cy}) rotate(${turn})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={-r * 0.16} y={-r * 1.18} width={r * 0.32} height={r * 0.4} rx={2} fill={color} transform={`rotate(${i * 45})`} />
      ))}
      <circle r={r} fill={color} />
      <circle r={r * 0.42} fill="#120a12" />
    </g>
  );
}

function PriceTag({ x, y, text, w, rot, scaleX = 1, color = GOLD, opacity = 1 }: { x: number; y: number; text: string; w: number; rot: number; scaleX?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const h = 46;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) rotate(${rot}) scale(${Math.max(0.02, Math.abs(scaleX))} 1)`}>
      <path d={`M ${-w / 2 + 16} ${-h / 2} L ${w / 2} ${-h / 2} L ${w / 2} ${h / 2} L ${-w / 2 + 16} ${h / 2} L ${-w / 2} 0 Z`} fill="#2a2110" stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={-w / 2 + 16} cy={0} r={5} fill="#0a0e1a" stroke={color} strokeWidth={2} />
      <text x={8} y={9} fontSize={26} fontWeight={700} textAnchor="middle" fill={color}>
        {text}
      </text>
    </g>
  );
}

/** the console callback: a function, which a message cannot carry. (x, y) is its right-middle edge. */
function FnCard({ x, y, rot, color = '#c7d2e3' }: { x: number; y: number; rot: number; color?: string }) {
  const w = 150;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-22} width={w} height={44} rx={10} fill="#1a1d26" stroke={color} strokeWidth={2.5} />
      <text x={-w / 2 + 14} y={10} fontSize={30} fontStyle="italic" fontFamily="Georgia, 'Times New Roman', serif" fontWeight={700} fill={color}>
        ƒ
      </text>
      <text x={-w / 2 + 38} y={7} fontSize={20} fontFamily={MONO} fontWeight={700} fill={color}>
        onConsole
      </text>
    </g>
  );
}

function CoinIcon({ x, y, r, color = GOLD, opacity = 1 }: { x: number; y: number; r: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill={mixHex(color, '#000000', 0.3)} stroke={color} strokeWidth={2.5} />
      <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={color} strokeWidth={1.5} opacity={0.7} />
    </g>
  );
}

/** the small picture beside each price on the board */
function PriceIcon({ i, x, y, color }: { i: number; x: number; y: number; color: string }) {
  if (i === 0)
    return (
      <g>
        <circle cx={x} cy={y} r={22} fill="none" stroke={color} strokeWidth={4} />
        <path d={`M ${x} ${y - 13} V ${y} L ${x + 10} ${y + 6}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  if (i === 1)
    return (
      <g>
        <circle cx={x} cy={y} r={22} fill="none" stroke={color} strokeWidth={4} strokeDasharray="10 7" />
        <circle cx={x} cy={y} r={6} fill={color} />
      </g>
    );
  return (
    <g>
      <rect x={x - 22} y={y - 22} width={30} height={38} rx={4} fill="#1a1d26" stroke={color} strokeWidth={3.5} />
      <rect x={x - 8} y={y - 14} width={30} height={38} rx={4} fill="#1a1d26" stroke={color} strokeWidth={3.5} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>): number => s.get(c);
  const drift = n(scene.drift);
  const runtimes = smooth(n(scene.runtimes));
  const namesOut = n(scene.namesOut);
  const winOp = runtimes * (1 - namesOut);
  const flip = n(scene.flip);
  const splitTag = smooth(n(scene.splitTag));
  const tagsOut = n(scene.tagsOut);
  const copy = n(scene.copy);
  const writes = n(scene.writes);
  const wait = n(scene.wait);
  const reject = n(scene.reject);
  const l2Out = n(scene.l2Out);
  const l3Out = n(scene.l3Out);
  const l4Out = n(scene.l4Out);
  const lanes = n(scene.lanes);
  const board = smooth(n(scene.board));
  const prices = n(scene.prices);
  const stream = n(scene.stream);

  const swing = Math.sin(drift * 1.3) * 5;

  // which message is in the hatch right now (to light it)
  const inFlight: number[] = [];
  const mid = (u: number) => (u > 0 && u < 1 ? bump(clamp((u - 0.3) / 0.4)) : 0);
  inFlight.push(copy > 1 ? mid(copy - 1) : 0);
  for (let i = 0; i < 3; i++) inFlight.push(mid(stag(writes, i, 3, 1.2)));
  inFlight.push(mid(n(scene.reqOut)), mid(n(scene.logMsg)));
  const streamPhase = stream - Math.floor(stream);
  if (stream > 0) inFlight.push(bump(clamp((streamPhase - 0.45) / 0.3)));
  const hatchLit = Math.max(...inFlight);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <Motes t={drift} n={30} seed={4} color={GOLD} opacity={0.5} />

      {/* the two runtimes */}
      <Tab id="ch4-left" x={LW.x} y={LW.y} w={LW.w} h={LW.h} opacity={winOp} sheen={(drift % 10) / 10} />
      <SandboxFrame x={RW.x} y={RW.y} w={RW.w} h={RW.h} opacity={winOp} />
      <g opacity={winOp}>
        <Txt x={LCX} y={100} size={26} weight={700}>
          <tspan fontFamily={MONO}>Runtime</tspan>: same origin, no wall
        </Txt>
        <Txt x={RCX - 6} y={100} size={26} weight={700} color={SAND_LIT}>
          <tspan fontFamily={MONO}>SandboxRuntime</tspan>: behind the wall
        </Txt>
      </g>

      {/* the wall and its hatch, the toll gate */}
      <Wall x={WALL_X} y0={70} y1={520} grow={n(scene.stageIn)} hatchY={HY} hatchR={lerp(36, 44, board)} hatch={1} hatchLit={hatchLit} hatchColor={hatchLit > 0.01 ? MSG_LIT : GOLD} />
      <Glow x={WALL_X} y={HY} r={110} color={GOLD} opacity={(1 - tagsOut) * 0.8 + board * 0.6} />

      {/* line 0: the price tag, flipped, then split in two */}
      {tagsOut < 0.99 && (
        <g opacity={1 - tagsOut}>
          <line x1={WALL_X} y1={HY + 36} x2={WALL_X + Math.sin((swing * Math.PI) / 180) * 50} y2={HY + 62} stroke={GOLD} strokeWidth={2} />
          <PriceTag
            x={WALL_X + Math.sin((swing * Math.PI) / 180) * 70}
            y={HY + 86}
            w={lerp(flip > 0.5 ? 150 : 76, 210, splitTag)}
            rot={swing}
            scaleX={Math.cos(flip * Math.PI)}
            text={splitTag > 0.5 ? 'ergonomic tax' : flip > 0.5 ? 'not free' : '?'}
          />
          {splitTag > 0.01 && (
            <>
              <line x1={WALL_X + Math.sin((swing * Math.PI) / 180) * 70} y1={HY + 109} x2={WALL_X + Math.sin((-swing * Math.PI) / 180) * 70} y2={HY + 86 + 58 * splitTag - 23} stroke={GOLD} strokeWidth={2} opacity={splitTag} />
              <PriceTag x={WALL_X + Math.sin((-swing * Math.PI) / 180) * 70} y={HY + 86 + 58 * splitTag} w={234} rot={-swing} text="performance tax" opacity={splitTag} />
            </>
          )}
        </g>
      )}

      {/* line 1: the filesystem — shared on the left, copied on the right */}
      <FileTree x={TREE_L.x} y={TREE_L.y} files={TREE} shown={n(scene.treeL)} opacity={Math.min(1, n(scene.treeL) * 2)} accent={TAB_TEXT} />
      {(() => {
        const u = n(scene.pointer);
        if (u <= 0.01) return null;
        const len = 150;
        return (
          <g opacity={Math.min(1, u * 2)}>
            <Gear cx={GEAR_L.x} cy={GEAR_L.y} r={22} turn={drift * 50} color={TAB_TEXT} />
            <path d={`M ${GEAR_L.x - 32} ${GEAR_L.y} Q ${GEAR_L.x - 70} ${GEAR_L.y - 30} ${TREE_L.x + 230} ${TREE_L.y + 4}`} fill="none" stroke={TAB_TEXT} strokeWidth={4} strokeDasharray={len} strokeDashoffset={len * (1 - u)} />
            <path d={`M ${TREE_L.x + 230} ${TREE_L.y + 4} l 14 -9 m -14 9 l 15 7`} stroke={TAB_TEXT} strokeWidth={4} strokeLinecap="round" opacity={u > 0.95 ? 1 : 0} />
          </g>
        );
      })()}
      <g opacity={n(scene.trustedLabel)}>
        <Txt x={LCX} y={404} size={26} weight={700} color={TAB_TEXT}>
          trusted: one object, shared
        </Txt>
      </g>
      {copy > 0.01 && (() => {
        const flash = copy <= 1 ? bump(copy) : 0;
        const travel = smooth(clamp(copy - 1));
        const [cx, cy] = arc(TREE_L.x, TREE_L.y, TREE_R.x, TREE_R.y, -60, travel);
        const viaHatchY = cy + (HY - 40 - TREE_L.y) * Math.sin(travel * Math.PI);
        return (
          <g opacity={n(scene.copyLabel)}>
            {flash > 0.01 && <rect x={TREE_L.x - 16} y={TREE_L.y - 34} width={250} height={112} rx={10} fill="#ffffff" opacity={0.25 * flash} />}
            {copy > 1 && <FileTree x={cx} y={viaHatchY} files={TREE} shown={1} accent={SAND_LIT} opacity={1} />}
          </g>
        );
      })()}
      <g opacity={n(scene.copyLabel)}>
        <Txt x={RCX} y={404} size={26} weight={700} color={SAND_LIT}>
          sandboxed:
        </Txt>
        <Txt x={RCX} y={436} size={24} weight={600} color={INK}>
          whole filesystem copied once
        </Txt>
      </g>
      {[0, 1, 2].map((i) => {
        const u = stag(writes, i, 3, 1.2);
        if (u <= 0.001 || u >= 0.999 || n(scene.writeLabel) < 0.01) return null;
        const x = lerp(LW.x + LW.w - 70, RW.x + 60, smooth(u));
        return (
          <g key={i}>
            <rect x={TREE_L.x + 24} y={TREE_L.y + 2 * 35 - 22} width={200} height={30} rx={6} fill={MSG_LIT} opacity={0.25 * bump(clamp(u * 4))} />
            <Envelope cx={x} cy={HY} w={104} label="change" size={20} opacity={clamp(u * 8) * clamp((1 - u) * 8)} />
          </g>
        );
      })}
      <g opacity={n(scene.writeLabel)}>
        <Txt x={RCX} y={470} size={22} weight={600} color={MSG_LIT}>
          every write outside .git = a message
        </Txt>
        <Tag x={LCX} y={448} text="an example: /src/main.ts" />
      </g>

      {/* line 2: the shape of a call */}
      {l2Out < 0.99 && (
        <g opacity={1 - l2Out}>
          {/* a plain call, top lane */}
          {n(scene.syncChip) > 0.01 && (
            <g opacity={n(scene.syncChip)}>
              <rect x={LW.x + 26} y={196} width={290} height={44} rx={10} fill="#1c0f1a" stroke={TAB_TEXT} strokeWidth={2.5} />
              <text x={LW.x + 171} y={225} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={INK}>
                container.execute(code)
              </text>
            </g>
          )}
          {n(scene.syncRet) > 0.01 && (
            <g opacity={Math.min(1, n(scene.syncRet))}>
              <path d={`M ${LW.x + 324} 218 h 28`} stroke={OK} strokeWidth={4} strokeLinecap="round" />
              <path d={`M ${LW.x + 342} 210 l 10 8 l -10 8`} fill="none" stroke={OK} strokeWidth={4} strokeLinecap="round" />
              <rect x={LW.x + 358} y={198} width={74} height={40} rx={20} fill="#0c2a1c" stroke={OK} strokeWidth={2.5} transform={`translate(${(1 - Math.min(1, n(scene.syncRet))) * -30} 0)`} />
              <text x={LW.x + 395} y={225} fontSize={22} fontWeight={700} textAnchor="middle" fill={OK}>
                value
              </text>
              <Txt x={LCX} y={272} size={24} weight={600} color={INK}>
                a plain call, returns a value
              </Txt>
            </g>
          )}
          {/* a promise, bottom lane */}
          {n(scene.asyncChip) > 0.01 && (
            <g opacity={n(scene.asyncChip)}>
              <rect x={LW.x + 26} y={HY - 22} width={236} height={44} rx={10} fill="#1c0f1a" stroke={TAB_TEXT} strokeWidth={2.5} />
              <text x={LW.x + 144} y={HY + 7} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={INK}>
                await execute(code)
              </text>
            </g>
          )}
          {n(scene.promise) > 0.01 && (() => {
            const p = Math.min(1, n(scene.promise));
            const c = mixHex(SAND_LIT, SNIP_LIT, reject);
            const circ = 2 * Math.PI * RING.r;
            return (
              <g opacity={p}>
                <circle cx={RING.x} cy={RING.y} r={RING.r} fill="#0d1620" stroke={c} strokeOpacity={0.25} strokeWidth={8} />
                <circle
                  cx={RING.x}
                  cy={RING.y}
                  r={RING.r}
                  fill="none"
                  stroke={c}
                  strokeWidth={8}
                  strokeDasharray={`${circ * wait} ${circ}`}
                  transform={`rotate(-90 ${RING.x} ${RING.y})`}
                  strokeLinecap="round"
                />
                <text x={RING.x} y={RING.y + 12} fontSize={34} fontWeight={800} textAnchor="middle" fill={reject > 0.5 ? SNIP_LIT : INK}>
                  {reject > 0.5 ? '✗' : `${Math.round(wait * 60)}`}
                </text>
                <Txt x={LCX} y={424} size={24} weight={600} color={INK}>
                  sandboxed run: await a promise
                </Txt>
              </g>
            );
          })()}
          <g opacity={n(scene.sixty)}>
            <Txt x={LCX} y={466} size={28} weight={700} color={INK}>
              60 seconds
              <tspan fill={SNIP_LIT} fontWeight={800} opacity={reject}>
                {' → rejected'}
              </tspan>
            </Txt>
            <Txt x={RING.x + 62} y={RING.y - 46} size={20} weight={500} color={DIM} anchor="start" opacity={1 - reject}>
              sped up
            </Txt>
          </g>
          {/* the request out through the hatch */}
          {(() => {
            const u = n(scene.reqOut);
            if (u <= 0.001 || u >= 0.999) return null;
            return <Envelope cx={lerp(RING.x + 60, CODE_C.x - 70, smooth(u))} cy={HY} w={116} label="execute" size={20} opacity={clamp(u * 8) * clamp((1 - u) * 8)} />;
          })()}
        </g>
      )}
      {/* the sandboxed code: runs on (lines 2 and 3) */}
      {n(scene.running) > 0.01 && (
        <g opacity={Math.min(1, n(scene.running))}>
          <g transform={`translate(${CODE_C.x - SNIP_W / 2} ${CODE_C.y - SNIP_H / 2})`}>
            <Snippet x={0} y={0} w={SNIP_W} lines={SNIP_CODE} size={SNIP_SIZE} bars glow={0.5 + 0.4 * Math.sin(drift * 3)} />
          </g>
          <circle cx={CODE_C.x + SNIP_W / 2 + 24} cy={CODE_C.y - SNIP_H / 2 + 6} r={14} fill="none" stroke={SNIP_LIT} strokeWidth={4} strokeDasharray="22 66" transform={`rotate(${drift * 300} ${CODE_C.x + SNIP_W / 2 + 24} ${CODE_C.y - SNIP_H / 2 + 6})`} />
        </g>
      )}
      <g opacity={n(scene.keeps) * (1 - l2Out)}>
        <Txt x={RCX} y={428} size={24} weight={600} color={INK}>
          code keeps running;
        </Txt>
        <Txt x={RCX} y={460} size={24} weight={600} color={INK}>
          <tspan fontFamily={MONO}>terminate()</tspan> ends it
        </Txt>
      </g>

      {/* line 3: a log line pays */}
      {l3Out < 0.99 && (
        <g opacity={1 - l3Out}>
          {n(scene.handset) > 0.01 && (() => {
            const u = n(scene.bounce);
            const hit = 0.4;
            const a = clamp(u / hit);
            const b = clamp((u - hit) / (1 - hit));
            const x = b > 0 ? lerp(WALL_X - 40, LW.x + 210, smooth(b)) : lerp(LW.x + 210, WALL_X - 40, a * a);
            const y = 212 - (b > 0 ? 40 * Math.sin(b * Math.PI) : 0);
            return (
              <g opacity={Math.min(1, n(scene.handset))}>
                <FnCard x={x - 70} y={y} rot={b * -14} />
                {a >= 1 && <Cross cx={WALL_X} cy={212} r={16} opacity={1 - clamp(n(scene.logMsg) * 6)} />}
                {a >= 1 && b < 0.6 && <circle cx={WALL_X} cy={212} r={20 + b * 60} fill="none" stroke={SNIP_LIT} strokeWidth={3} opacity={1 - b / 0.6} />}
              </g>
            );
          })()}
          <g opacity={n(scene.fnLabel)}>
            <Txt x={LCX} y={278} size={26} weight={700} color={SNIP_LIT}>
              a function can't be
            </Txt>
            <Txt x={LCX} y={310} size={26} weight={700} color={SNIP_LIT}>
              copied across
            </Txt>
          </g>
          {/* the console panel on your side */}
          {n(scene.logMsg) > 0.01 && (
            <g>
              <rect x={LW.x + 26} y={376} width={LW.w - 52} height={56} rx={10} fill="#07090d" stroke="#3a4150" strokeWidth={2} />
              <text x={LW.x + 44} y={412} fontSize={22} fontFamily={MONO} fill={DIM}>
                {'>'}
              </text>
              <text x={LW.x + 70} y={412} fontSize={22} fontFamily={MONO} fontWeight={700} fill={MSG_LIT}>
                {typed('log: hello', n(scene.reemit))}
              </text>
              {n(scene.reemit) > 0.01 && <rect x={LW.x + 26} y={376} width={LW.w - 52} height={56} rx={10} fill={MSG_LIT} opacity={0.15 * bump(n(scene.reemit))} />}
              <Tag x={LW.x + LW.w - 100} y={404} text="an example" opacity={n(scene.reemit)} />
              <Txt x={LCX} y={470} size={24} weight={600} color={INK} opacity={n(scene.reemit)}>
                re-emitted on your side
              </Txt>
            </g>
          )}
          {(() => {
            const u = n(scene.logMsg);
            if (u <= 0.001 || u >= 0.999) return null;
            const x = lerp(CODE_C.x - 60, LW.x + LW.w - 60, smooth(u));
            return (
              <g opacity={clamp(u * 8) * clamp((1 - u) * 8)}>
                <Envelope cx={x} cy={HY} w={118} label="console" size={20} />
                <rect x={x - 70} y={HY - 76} width={140} height={32} rx={6} fill="#07090d" stroke={MSG_LIT} strokeWidth={1.5} />
                <text x={x} y={HY - 53} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={MSG_LIT}>
                  log: hello
                </text>
              </g>
            );
          })()}
          <Txt x={RCX} y={440} size={24} weight={600} color={MSG_LIT} opacity={n(scene.eachLabel)}>
            each log line = one message
          </Txt>
        </g>
      )}

      {/* line 4: no toll for your own code; a toll at the wall for untrusted code */}
      {lanes > 0.01 && l4Out < 0.99 && (
        <g opacity={Math.min(1, lanes) * (1 - l4Out)}>
          {/* green lane, left side only */}
          <line x1={LW.x + 30} x2={LW.x + LW.w - 30} y1={246} y2={246} stroke={OK} strokeWidth={14} strokeLinecap="round" opacity={0.18} />
          {Array.from({ length: 7 }, (_, i) => {
            const f = (drift * 0.6 + i / 7) % 1;
            return <circle key={i} cx={LW.x + 40 + f * (LW.w - 80)} cy={246} r={6} fill={OK} opacity={Math.sin(f * Math.PI)} />;
          })}
          <rect x={LW.x + 160} y={226} width={120} height={40} rx={10} fill="#0c2a1c" stroke={OK} strokeWidth={2.5} />
          <text x={LW.x + 220} y={252} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={OK}>
            Runtime
          </text>
          <Txt x={LCX} y={206} size={26} weight={700} color={OK} opacity={n(scene.ownCode)}>
            your own code: <tspan opacity={n(scene.noToll)}>no toll</tspan>
          </Txt>
          {/* red lane: through the hatch, paying */}
          <line x1={LW.x + LW.w - 40} x2={RW.x + RW.w - 40} y1={HY} y2={HY} stroke={SNIP_LIT} strokeWidth={14} strokeLinecap="round" opacity={0.14} />
          {Array.from({ length: 7 }, (_, i) => {
            const f = (drift * 0.22 + i / 7) % 1;
            // slow down through the hatch: the toll
            const g = f < 0.3 ? (f / 0.3) * 0.22 : f < 0.6 ? 0.22 + ((f - 0.3) / 0.3) * 0.06 : 0.28 + ((f - 0.6) / 0.4) * 0.72;
            const x = lerp(LW.x + LW.w - 30, RW.x + RW.w - 50, g);
            return <circle key={i} cx={x} cy={HY} r={6} fill={SNIP_LIT} opacity={Math.sin(f * Math.PI)} />;
          })}
          {Array.from({ length: 3 }, (_, i) => {
            const f = (drift * 0.5 + i / 3) % 1;
            return <CoinIcon key={i} x={WALL_X + 6} y={HY + 44 + f * 60} r={9} opacity={(1 - f) * 0.9} />;
          })}
          <Txt x={RCX} y={404} size={24} weight={700} color={SNIP_LIT} opacity={n(scene.noToll)}>
            untrusted code: pays at the wall
          </Txt>
          {/* the flag, typed in before the green lane opens */}
          {n(scene.flag) > 0.01 && (
            <g>
              <rect x={LW.x + 26} y={278} width={LW.w - 52} height={40} rx={8} fill="#1a0c0e" stroke={SNIP_LIT} strokeWidth={2.5} />
              <text x={LW.x + 40} y={305} fontSize={20} fontFamily={MONO} fontWeight={700} fill="#f0d6d6" xmlSpace="preserve">
                {typed('dangerouslyAllowSameOrigin: true', n(scene.flag))}
              </text>
            </g>
          )}
          <Txt x={LCX} y={440} size={26} weight={700} color={INK} opacity={n(scene.outLoud)}>
            you must say it out loud
          </Txt>
        </g>
      )}

      {/* line 5: the toll board, and every crossing paying */}
      {board > 0.01 && (
        <g opacity={board} transform={`translate(${(1 - board) * 60} 0)`}>
          <rect x={BOARD.x + 6} y={BOARD.y + 12} width={BOARD.w} height={BOARD.h} rx={22} fill="#000" opacity={0.35} />
          <rect x={BOARD.x} y={BOARD.y} width={BOARD.w} height={BOARD.h} rx={22} fill="#15130d" stroke={GOLD} strokeWidth={4} />
          <rect x={BOARD.x + 10} y={BOARD.y + 10} width={BOARD.w - 20} height={BOARD.h - 20} rx={14} fill="none" stroke={GOLD} strokeOpacity={0.3} strokeWidth={1.5} />
          {PRICES.map((p, i) => {
            const u = clamp(prices - i, 0, 1.2);
            if (u <= 0.01) return null;
            const y = BOARD.y + 74 + i * 82;
            const paid = stream > 0 ? bump(clamp(((streamPhase + 1 - 0.62 - i * 0.05) % 1) / 0.18)) : 0;
            const c = mixHex(GOLD, '#fff3c4', paid);
            return (
              <g key={p} opacity={Math.min(1, u)} transform={`translate(${(1 - Math.min(1, u)) * 30} 0)`}>
                <PriceIcon i={i} x={BOARD.x + 62} y={y} color={c} />
                <text x={BOARD.x + 112} y={y + 15} fontSize={44} fontWeight={800} fill={c}>
                  {p}
                </text>
              </g>
            );
          })}
          {n(scene.stamp) > 0.01 && (
            <g opacity={Math.min(1, n(scene.stamp))} transform={`translate(${BOARD.x + BOARD.w / 2} ${BOARD.y + BOARD.h - 46}) rotate(-4) scale(${lerp(1.6, 1, Math.min(1, n(scene.stamp)))})`}>
              <rect x={-196} y={-26} width={392} height={52} rx={8} fill="#15130d" stroke={SNIP_LIT} strokeWidth={4} />
              <text y={10} fontSize={28} fontWeight={800} textAnchor="middle" fill={SNIP_LIT}>
                paid on every crossing
              </text>
            </g>
          )}
        </g>
      )}
      {stream > 0 && (() => {
        // one message every STREAM_T seconds: in from the left, through the hatch, and a coin up to the board
        const f = streamPhase;
        const x = lerp(90, WALL_X + 70, smooth(clamp(f / 0.7)));
        const coin = clamp((f - 0.55) / 0.35);
        const [cx, cy] = arc(WALL_X, HY - 30, BOARD.x + 40, BOARD.y + 170, 60, smooth(coin));
        return (
          <g>
            <Envelope cx={x} cy={HY} w={96} opacity={clamp(f * 8) * clamp((0.72 - f) * 10)} />
            {coin > 0 && coin < 1 && <CoinIcon x={cx} y={cy} r={11} opacity={Math.sin(coin * Math.PI) + 0.2} />}
          </g>
        );
      })()}
    </Camera>
  );
}

export const vizScene = () => scene;
