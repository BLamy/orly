// KTransformers, chapter 4: the server as one box with a door at localhost:30000/v1. Three clients knock on the same
// door, a streamed reply comes back in chunks, the base address swaps, and a corridor of next doors opens.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  CARD,
  CARD_LIT,
  CPU,
  CPU_LIT,
  CastDefs,
  Glow,
  INK,
  Label,
  RIGHT,
  SOFT,
  StageLight,
  TokenDot,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  vis,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'kt-first-token-4';

// ── the server box ──
const BX = 660;
const BY = 130;
const BW = 520;
const BH = 320;
const DEPTH = { x: 36, y: -30 };
const WIN = { x: 690, y: 166, w: 460, h: 66 };
const PLATE = { x: 680, y: 244, w: 480, h: 42 };
const DOOR = { x: 860, y: 300, w: 120, h: 150 };
const DOOR_IN = { x: DOOR.x, y: DOOR.y + DOOR.h * 0.6 };

// ── clients ──
const CL_W = 330;
const CL_H = 60;
const CLIENTS = ['curl', 'OpenAI Python client', 'kt chat'];
const COL_Y = [160, 260, 360];
const ROW_Y = 440; // where the other two wait while curl talks

// an example reply, streamed in chunks (made up for the picture)
const CHUNKS = ['Hello', '!', ' I', ' can', ' help', ' with', ' that', '.'];
const URL = 'localhost:30000/v1';
const HOSTED = { x: 560, y: 70 }; // a hosted service, drawn as a small cloud
const PATH = '/chat/completions';

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // L0: the cross-section closes into a humming box with a door on port 30000
  const shrink = tl.channel('shrink', 0);
  tl.tween(shrink, 1, { at: voice.on(0, 'model'), dur: voice.on(0, 'contraption') - voice.on(0, 'model') + 0.4, ease: ease.move });
  const boxX = tl.channel('boxX', -250);
  tl.tween(boxX, 0, { at: voice.at(2), dur: 1.2, ease: ease.move });
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(0, 'whole'), dur: 1.0, ease: ease.enter });
  const door = tl.channel('door', 0);
  tl.tween(door, 1, { at: voice.on(0, 'network'), dur: 0.7, ease: ease.enter });
  const port = tl.channel('port', 0);
  tl.tween(port, 1, { at: voice.on(0, 'thirty'), dur: 0.5, ease: ease.pop });

  // L1: the address, and the interface it speaks
  const url = tl.channel('url', 0);
  tl.tween(url, 1, { at: voice.on(1, 'door'), dur: 1.0, ease: ease.linear });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: voice.on(1, 'Open'), dur: 0.5, ease: ease.pop });
  const path = tl.channel('path', 0);
  tl.tween(path, 1, { at: voice.on(1, 'chat'), dur: 0.9, ease: ease.linear });

  // L2: three clients walk up; one rule
  const rule = tl.channel('rule', 0);
  tl.tween(rule, 1, { at: voice.on(2, 'just works'), dur: 0.6, ease: ease.enter });
  const c0 = tl.channel('c0', 0);
  tl.tween(c0, 1, { at: voice.on(2, 'curl') - 0.1, dur: 0.8, ease: ease.move });
  const c1 = tl.channel('c1', 0);
  tl.tween(c1, 1, { at: voice.on(2, 'standard') - 0.1, dur: 0.8, ease: ease.move });
  const c2 = tl.channel('c2', 0);
  tl.tween(c2, 1, { at: voice.on(2, 'built-in') - 0.1, dur: 0.8, ease: ease.move });

  // L3: the curl request, opened up
  const aside = tl.channel('aside', 0);
  tl.tween(aside, 1, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const req = tl.channel('req', 0);
  tl.tween(req, 1, { at: voice.on(3, 'request'), dur: 0.8, ease: ease.move });
  const post = tl.channel('post', 0);
  tl.tween(post, 1, { at: voice.on(3, 'plain'), dur: 0.6, ease: ease.enter });
  const msgs = tl.channel('msgs', 0);
  tl.tween(msgs, 1, { at: voice.on(3, 'messages'), dur: 0.6, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(3, 'streaming'), dur: 0.5, ease: ease.move });
  const send = tl.channel('send', 0);
  tl.tween(send, 1, { at: voice.after(3, 'on') + 0.15, dur: 1.1, ease: ease.move });

  // L4: the reply streams back in chunks
  const chunks = tl.channel('chunks', 0);
  tl.tween(chunks, CHUNKS.length, { at: voice.on(4, 'stream'), dur: voice.after(4, 'token') - voice.on(4, 'stream'), ease: ease.linear });
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: voice.on(4, 'one burst'), dur: 0.6, ease: ease.enter });
  const replyOut = tl.channel('replyOut', 0);
  tl.tween(replyOut, 1, { at: voice.after(4, 'chapter') + 0.2, dur: 0.6, ease: ease.enter });

  // L5: the other two come forward; three lines, one door
  const forward = tl.channel('forward', 0);
  tl.tween(forward, 1, { at: voice.on(5, 'Python') - 0.1, dur: 1.0, ease: ease.move });
  const base = tl.channel('base', 0);
  tl.tween(base, 1, { at: voice.on(5, 'exact'), dur: 0.6, ease: ease.enter });
  const wires = tl.channel('wires', 0);
  tl.tween(wires, 1, { at: voice.on(5, 'Three'), dur: 1.0, ease: ease.draw });

  // L6: swap one base address
  const hosted = tl.channel('hosted', 0);
  tl.tween(hosted, 1, { at: voice.on(6, 'hosted'), dur: 0.8, ease: ease.move });
  const swap = tl.channel('swap', 0);
  tl.tween(swap, 1, { at: voice.on(6, 'swap'), dur: 1.0, ease: ease.move });
  const swapM = tl.channel('swapM', 0);
  tl.tween(swapM, 1, { at: voice.on(6, 'model#2') - 0.1, dur: 0.8, ease: ease.move });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(6, 'no rewrite'), dur: 0.9, ease: ease.linear });

  // L7: the first act, as a path to the door
  const inDoor = tl.channel('inDoor', 0);
  tl.tween(inDoor, 1, { at: voice.at(7), dur: 1.0, ease: ease.move });
  const r1 = tl.channel('r1', 0);
  tl.tween(r1, 1, { at: voice.on(7, 'model'), dur: 0.6, ease: ease.enter });
  const r2 = tl.channel('r2', 0);
  tl.tween(r2, 1, { at: voice.on(7, 'split'), dur: 0.6, ease: ease.enter });
  const r3 = tl.channel('r3', 0);
  tl.tween(r3, 1, { at: voice.on(7, 'booted'), dur: 0.6, ease: ease.enter });
  const r4 = tl.channel('r4', 0);
  tl.tween(r4, 1, { at: voice.on(7, 'answering'), dur: 0.6, ease: ease.enter });

  // L8: a corridor of next doors
  const recapOut = tl.channel('recapOut', 0);
  tl.tween(recapOut, 1, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.enter });
  const corridor = tl.channel('corridor', 0);
  tl.tween(corridor, 1, { at: voice.at(8), dur: 1.4, ease: ease.move });
  const d1 = tl.channel('d1', 0);
  tl.tween(d1, 1, { at: voice.on(8, 'which'), dur: 0.7, ease: ease.enter });
  const d2 = tl.channel('d2', 0);
  tl.tween(d2, 1, { at: voice.on(8, 'what'), dur: 0.7, ease: ease.enter });
  const d3 = tl.channel('d3', 0);
  tl.tween(d3, 1, { at: voice.on(8, 'how') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl, life, shrink, boxX, box, door, port, url, stamp, path, rule, c0, c1, c2, aside, req, post, msgs, stream, send, chunks, loop,
    replyOut, forward, base, wires, hosted, swap, swapM, same, inDoor, r1, r2, r3, r4, recapOut, corridor, d1, d2, d3,
  };
}
const scene = buildScene();

const typed = (str: string, p: number) => str.slice(0, Math.round(str.length * clamp01(p)));

/** a client: a rounded badge with a name */
function Client({ x, y, name, opacity = 1, ring = 0, k = 1 }: { x: number; y: number; name: string; opacity?: number; ring?: number; k?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})`}>
      <rect x={x + 5} y={y + 7} width={CL_W} height={CL_H} rx={14} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={CL_W} height={CL_H} rx={14} fill="url(#kt-first-token-4-plate)" stroke={mix('#7b8ba3', RIGHT, ring)} strokeWidth={2 + ring} />
      <circle cx={x + 30} cy={y + CL_H / 2} r={8} fill={mix('#cfe3ff', RIGHT, ring)} />
      <Label x={x + 52} y={y + CL_H / 2 + 10} text={name} size={26} anchor="start" weight={700} halo={false} />
    </g>
  );
}

/** a doorway; `open` lets light out of it */
function Doorway({ x, y, w, h, open = 0, glow = 0, opacity = 1 }: { x: number; y: number; w: number; h: number; open?: number; glow?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const r = w / 2;
  const d = `M ${x} ${y + h} V ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} V ${y + h} Z`;
  return (
    <g opacity={opacity}>
      <ellipse cx={x + w / 2} cy={y + h} rx={w * (0.9 + open)} ry={10 + 8 * open} fill="#fff3d6" opacity={0.12 + 0.25 * open} />
      <path d={d} fill="#05080f" />
      <path d={d} fill="#ffe6b0" opacity={0.12 + 0.55 * open + 0.2 * glow} />
      <path d={d} fill="none" stroke={mix('#cfe3ff', '#ffe6b0', open)} strokeWidth={3} />
      <circle cx={x + w * 0.78} cy={y + h * 0.62} r={4} fill="#cfe3ff" opacity={1 - open} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const shrink = g(S.shrink);
  const box = g(S.box);
  const door = g(S.door);
  const corridor = g(S.corridor);
  const recapOut = g(S.recapOut);
  const inDoor = g(S.inDoor);
  const hum = 0.5 + 0.5 * Math.sin(life * 3);

  // the whole box shrinks to the left for the corridor
  const off = g(S.boxX);
  const bk = lerp(1, 0.75, corridor);
  const boxT = `translate(${lerp(off, 60 - BX * 0.75, corridor)} ${lerp(0, 150 - BY * 0.75, corridor)}) scale(${bk})`;

  // ── the big cross-section at the start, closing into the window ──
  const xs = smooth(shrink, 0, 1);
  const zone = (x: number, w: number) => ({ x: lerp(x, off + WIN.x + ((x - 60) / 1160) * WIN.w, xs), w: lerp(w, (w / 1160) * WIN.w, xs) });
  const zc = zone(60, 460);
  const zp = zone(760, 460);
  const zy = lerp(92, WIN.y, xs);
  const zh = lerp(308, WIN.h, xs);

  // the address plate
  const urlK = g(S.url);
  const portK = g(S.port);
  const pathK = g(S.path);
  const plateText = urlK > 0 ? typed(URL, urlK) + typed(PATH, pathK) : ':30000';

  // clients
  const aside = g(S.aside);
  const forward = g(S.forward);
  const down = aside * (1 - forward); // the other two wait below
  const cIn = [g(S.c0), g(S.c1), g(S.c2)];
  const clientPos = (i: number) => {
    const xIn = lerp(-320, 90, cIn[i]);
    if (i === 0) return { x: xIn, y: COL_Y[0], k: 1 };
    const rowX = i === 1 ? 90 : 90 + CL_W * 0.8 + 16;
    return { x: lerp(xIn, rowX, down), y: lerp(COL_Y[i], ROW_Y, down), k: lerp(1, 0.8, down) };
  };
  const clientsOp = 1 - inDoor;

  // the request card, opened from curl
  const req = g(S.req);
  const send = g(S.send);
  const cardOp = req * (1 - smooth(send, 0, 0.35));
  const RC = { x: 90, y: 228, w: 560, h: 184 };
  const sendX = lerp(RC.x + RC.w / 2, DOOR_IN.x + 20, smooth(send, 0.2, 1));
  const sendY = lerp(RC.y + RC.h / 2, DOOR_IN.y, smooth(send, 0.2, 1));

  // chunks
  const ch = g(S.chunks);
  const replyOut = g(S.replyOut);
  const RX = 110;
  const RY = 312;
  let cx = RX;
  const chunkNodes: ReactNode[] = [];
  CHUNKS.forEach((c, i) => {
    const p = clamp01(ch - i);
    if (p <= 0) {
      cx += c.length * 15 + 8;
      return;
    }
    const e = smooth(p, 0, 1);
    const x = lerp(DOOR_IN.x, cx, e);
    const y = lerp(DOOR_IN.y, RY, e) - Math.sin(Math.PI * e) * 40;
    const w = c.length * 15 + 14;
    chunkNodes.push(
      <g key={i} opacity={(1 - replyOut) * Math.min(1, p * 3)}>
        <rect x={x - 4} y={y - 30} width={w} height={42} rx={8} fill="#13243a" stroke={CARD_LIT} strokeWidth={1.5} />
        <text x={x + 3} y={y} fontFamily={mono} fontSize={26} fill={INK} xmlSpace="preserve">
          {c.trim()}
        </text>
      </g>,
    );
    cx += w + 6;
  });

  // wires from the three clients to the door
  const wires = g(S.wires);
  const hosted = g(S.hosted);
  const swap = g(S.swap);
  const swapM = g(S.swapM);
  const same = g(S.same);
  const away = hosted * (1 - swap); // the lines point to a hosted service off to the top right
  const wireNodes: ReactNode[] = [];
  if (wires > 0 && inDoor < 1) {
    [0, 1, 2].forEach((i) => {
      const p = clientPos(i);
      const x0 = p.x + CL_W;
      const y0 = p.y + CL_H / 2;
      const tx = lerp(DOOR.x + 6, HOSTED.x, away);
      const ty = lerp(DOOR_IN.y, HOSTED.y, away);
      const mx = lerp(x0, tx, 0.55);
      // toward the hosted cloud (up and to the right) the second handle comes from below the target, so the curve never doubles back
      const d = `M ${x0} ${y0} C ${mx} ${y0}, ${lerp(mx, tx, away)} ${lerp(ty, (ty + y0) / 2, away)}, ${tx} ${ty}`;
      wireNodes.push(
        <path key={i} d={d} fill="none" stroke={mix('#cfe3ff', RIGHT, bump(same))} strokeWidth={2.5} opacity={0.85 * (1 - inDoor)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(wires)} />,
      );
    });
  }
  const sentPacket = wires >= 1 && inDoor < 1 ? (life * 0.6) % 1 : -1;

  // recap emblems
  const r = [g(S.r1), g(S.r2), g(S.r3), g(S.r4)];
  const RE = [
    { x: 150, y: 170 },
    { x: 150, y: 280 },
    { x: 150, y: 390 },
  ];

  const doorOpen = Math.max(bump(clamp01(send * 1.3 - 0.3)), clamp01(ch) * (1 - clamp01(ch - CHUNKS.length + 0.5)) * 0.8, 0.6 * bump(g(S.port)));
  const doorGlow = r[3];

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={760} y={290} rx={760} ry={420} />

      {/* the cross-section from the last chapter, closing into the box */}
      {shrink < 1 && (
        <g opacity={1 - smooth(shrink, 0.85, 1)}>
          <rect x={zc.x} y={zy} width={zc.w} height={zh} rx={lerp(22, 6, xs)} fill={`url(#${UID}-zoneCard)`} stroke={CARD} strokeWidth={2.5} />
          <rect x={zp.x} y={zy} width={zp.w} height={zh} rx={lerp(22, 6, xs)} fill={`url(#${UID}-zoneCpu)`} stroke={CPU} strokeWidth={2.5} />
          <rect x={zc.x + zc.w} y={zy + zh * 0.42} width={zp.x - zc.x - zc.w} height={zh * 0.16} fill="#101827" stroke="#7b8ba3" />
          <Label x={zc.x + 26 * (1 - xs)} y={zy + 38} text="card" size={30} color={CARD_LIT} anchor="start" opacity={1 - xs} weight={800} />
          <Label x={zp.x + 26 * (1 - xs)} y={zy + 38} text="memory" size={30} color={CPU_LIT} anchor="start" opacity={1 - xs} weight={800} />
        </g>
      )}

      {/* ── the server box ── */}
      <g transform={boxT}>
        {box > 0.01 && (
          <g opacity={box}>
            <Glow uid={UID} kind="gCard" x={BX + BW * 0.3} y={BY + 120} r={320} opacity={0.25 + 0.1 * hum} />
            <Glow uid={UID} kind="gCpu" x={BX + BW * 0.75} y={BY + 120} r={320} opacity={0.22 + 0.1 * hum} />
            <rect x={BX + 14} y={BY + 18} width={BW} height={BH} rx={10} fill="#000" opacity={0.45} />
            <path d={`M ${BX} ${BY} l ${DEPTH.x} ${DEPTH.y} h ${BW} l ${-DEPTH.x} ${-DEPTH.y} Z`} fill="#2a3850" />
            <path d={`M ${BX + BW} ${BY} l ${DEPTH.x} ${DEPTH.y} v ${BH} l ${-DEPTH.x} ${-DEPTH.y} Z`} fill="#121a28" />
            <rect x={BX} y={BY} width={BW} height={BH} rx={6} fill={`url(#${UID}-plate)`} stroke="#6f86a8" strokeWidth={2} />
            <rect x={BX + 10} y={BY + 2} width={BW - 20} height={2} fill="#cfe3ff" opacity={0.4} />
            <Label x={BX + 22} y={BY + 30} text="your server" size={26} color={SOFT} anchor="start" weight={700} halo={false} />
          </g>
        )}
        {/* the window into the box: the split model, humming */}
        {shrink > 0.85 && (
          <g opacity={smooth(shrink, 0.85, 1)}>
            <rect x={WIN.x - 4} y={WIN.y - 4} width={WIN.w + 8} height={WIN.h + 8} rx={8} fill="#05080f" />
            <rect x={WIN.x} y={WIN.y} width={WIN.w * 0.396} height={WIN.h} rx={5} fill={`url(#${UID}-zoneCard)`} stroke={CARD} strokeWidth={2} />
            <rect x={WIN.x + WIN.w * 0.604} y={WIN.y} width={WIN.w * 0.396} height={WIN.h} rx={5} fill={`url(#${UID}-zoneCpu)`} stroke={CPU} strokeWidth={2} />
            <rect x={WIN.x + WIN.w * 0.396} y={WIN.y + WIN.h * 0.42} width={WIN.w * 0.208} height={WIN.h * 0.16} fill="#101827" stroke="#7b8ba3" />
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x={WIN.x + WIN.w * 0.63 + (i % 6) * 26} y={WIN.y + 12 + Math.floor(i / 6) * 24} width={20} height={16} rx={2} fill={CPU} opacity={0.4 + 0.5 * Math.max(0, Math.sin(life * 2.4 + i * 1.7))} />
            ))}
            {Array.from({ length: 4 }, (_, i) => (
              <rect key={i} x={WIN.x + 18 + i * 40} y={WIN.y + 36} width={30} height={16} rx={2} fill={CARD} opacity={0.4 + 0.5 * Math.max(0, Math.sin(life * 2.1 + i * 2.3))} />
            ))}
            <circle cx={WIN.x + WIN.w * (0.396 + 0.208 * ((life * 0.7) % 1))} cy={WIN.y + WIN.h / 2} r={4} fill="#fff" />
          </g>
        )}
        {/* the address plate */}
        {door > 0.01 && (
          <g opacity={door}>
            <rect x={PLATE.x} y={PLATE.y} width={PLATE.w} height={PLATE.h} rx={8} fill="#0b1220" stroke={mix('#6f86a8', RIGHT, portK)} strokeWidth={2} />
            <text x={PLATE.x + PLATE.w / 2} y={PLATE.y + 28} textAnchor="middle" fontFamily={mono} fontSize={urlK > 0 ? 25 : 30} fontWeight={700} fill={RIGHT} opacity={portK}>
              {plateText}
            </text>
          </g>
        )}
        <Doorway {...DOOR} open={doorOpen} glow={doorGlow} opacity={door} />
      </g>
      <Label x={off + DOOR.x + DOOR.w / 2} y={BY + BH + 44} text="OpenAI-compatible" size={28} color={RIGHT} opacity={vis(g(S.stamp), g(S.aside))} weight={700} />

      {/* L2: the rule over the door */}
      <Label x={BX + BW / 2} y={78} text="works if it speaks the OpenAI chat API" size={26} color={INK} opacity={vis(g(S.rule), g(S.aside))} weight={600} />

      {/* a hosted service, while the app still points at it */}
      {away > 0.01 && (
        <g opacity={away * (1 - inDoor)}>
          <path d={`M ${HOSTED.x - 34} ${HOSTED.y + 14} a 16 16 0 0 1 8 -28 a 22 22 0 0 1 40 -6 a 16 16 0 0 1 22 30 Z`} fill="#1a2436" stroke="#a9b8cc" strokeWidth={2} strokeDasharray="5 4" />
        </g>
      )}
      {/* wires and clients */}
      {wireNodes}
      {sentPacket >= 0 &&
        [0, 1, 2].map((i) => {
          const p = clientPos(i);
          const x0 = p.x + CL_W;
          const y0 = p.y + CL_H / 2;
          const tx = lerp(DOOR.x + 6, HOSTED.x, away);
          const ty = lerp(DOOR_IN.y, HOSTED.y, away);
          const t = (sentPacket + i * 0.33) % 1;
          const mx = lerp(x0, tx, 0.55);
          // a point on the cubic
          const u = 1 - t;
          const c2x = lerp(mx, tx, away);
          const c2y = lerp(ty, (ty + y0) / 2, away);
          const px = u * u * u * x0 + 3 * u * u * t * mx + 3 * u * t * t * c2x + t * t * t * tx;
          const py = u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * c2y + t * t * t * ty;
          return <TokenDot key={i} uid={UID} x={px} y={py} r={5} opacity={(1 - inDoor) * 0.9} />;
        })}
      {CLIENTS.map((name, i) => {
        const p = clientPos(i);
        const intoDoor = smooth(inDoor, 0, 1);
        return <Client key={name} x={lerp(p.x, DOOR.x, intoDoor)} y={lerp(p.y, DOOR_IN.y - 30, intoDoor)} name={name} opacity={cIn[i] * clientsOp} ring={bump(same)} k={p.k} />;
      })}

      {/* L3: the request, opened up */}
      {cardOp > 0.01 && (
        <g opacity={cardOp}>
          <rect x={RC.x + 6} y={RC.y + 8} width={RC.w} height={RC.h * req} rx={14} fill="#000" opacity={0.35} />
          <rect x={RC.x} y={RC.y} width={RC.w} height={RC.h * req} rx={14} fill={`url(#${UID}-plate)`} stroke="#cfe3ff" strokeWidth={1.8} />
          <text x={RC.x + 24} y={RC.y + 38} fontFamily={mono} fontSize={22} fontWeight={700} fill={INK} opacity={smooth(req, 0.5, 1)}>
            <tspan fill={RIGHT}>$ </tspan>
            {'curl localhost:30000/v1/chat/completions'}
          </text>
          <text x={RC.x + 48} y={RC.y + 72} fontFamily={mono} fontSize={26} fontWeight={800} fill={INK} opacity={g(S.post)}>
            -X POST
          </text>
          <text fontFamily={mono} fontSize={21} fill={SOFT} opacity={g(S.msgs)}>
            <tspan x={RC.x + 48} y={RC.y + 104}>
              {'-d messages: [{ role: "user",'}
            </tspan>
            <tspan x={RC.x + 72} y={RC.y + 130}>
              {'content: "Hello! What can you help me with?" }]'}
            </tspan>
          </text>
          <text x={RC.x + 48} y={RC.y + 166} fontFamily={mono} fontSize={26} fontWeight={700} fill={g(S.stream) > 0.5 ? RIGHT : SOFT} opacity={g(S.stream) > 0 ? 1 : 0}>
            {g(S.stream) > 0.5 ? 'stream: true' : 'stream: false'}
          </text>
          <g opacity={g(S.stream) > 0 ? 1 : 0}>
            <rect x={RC.x + 284} y={RC.y + 142} width={62} height={32} rx={16} fill={mix('#1b2230', '#0d2a20', g(S.stream))} stroke={mix('#8da2be', RIGHT, g(S.stream))} strokeWidth={2.5} />
            <circle cx={RC.x + 300 + 30 * g(S.stream)} cy={RC.y + 158} r={11} fill={mix('#8da2be', RIGHT, g(S.stream))} />
          </g>
        </g>
      )}
      <Packet x={sendX} y={sendY} opacity={send > 0.2 && send < 1 ? 1 : 0} />

      {/* L4: chunks */}
      {chunkNodes}
      <Label x={RX} y={RY + 56} text="chunks, read as they arrive" size={26} color={CARD_LIT} anchor="start" opacity={vis(g(S.loop), replyOut)} weight={700} />
      <Label x={RX} y={RY - 50} text="an example reply" size={22} color={SOFT} anchor="start" opacity={vis(clamp01(ch), replyOut)} weight={500} />

      {/* L5/L6: the base address, and the model name */}
      <g opacity={1 - inDoor}>
        <text x={90} y={98} fontFamily={mono} fontSize={26} fontWeight={700} fill={RIGHT} opacity={g(S.base) * (1 - smooth(hosted, 0, 0.3))}>
          base_url = http://localhost:30000/v1
        </text>
        {hosted > 0.01 && (
          <g>
            <text x={90} y={98} fontFamily={mono} fontSize={26} fontWeight={700} opacity={smooth(hosted, 0.3, 1)}>
              <tspan fill={SOFT}>base_url: </tspan>
              <tspan fill={swap < 0.5 ? '#a9b8cc' : RIGHT} fillOpacity={smooth(hosted, 0.3, 1) * (swap < 0.5 ? 1 - smooth(swap, 0.1, 0.5) : smooth(swap, 0.5, 0.9))}>
                {swap < 0.5 ? 'a hosted API' : 'your server'}
              </tspan>
            </text>
            <text x={90} y={134} fontFamily={mono} fontSize={26} fontWeight={700} opacity={smooth(hosted, 0.3, 1)}>
              <tspan fill={SOFT}>model: </tspan>
              <tspan fill={swapM < 0.5 ? '#a9b8cc' : RIGHT} fillOpacity={smooth(hosted, 0.3, 1) * (swapM < 0.5 ? 1 - smooth(swapM, 0.1, 0.5) : smooth(swapM, 0.5, 0.9))}>
                {swapM < 0.5 ? 'a hosted model' : "your model's name"}
              </tspan>
            </text>
          </g>
        )}
      </g>

      {/* L7: the first act, as a path to the door */}
      {r[0] + r[1] + r[2] > 0 && recapOut < 1 && (
        <g opacity={1 - recapOut}>
          <path d={`M ${RE[0].x} ${RE[0].y + 34} L ${RE[1].x} ${RE[1].y - 34} M ${RE[1].x} ${RE[1].y + 34} L ${RE[2].x} ${RE[2].y - 34} M 470 ${RE[2].y} C 560 ${RE[2].y}, 700 ${DOOR_IN.y}, ${DOOR.x - 10} ${DOOR_IN.y}`} fill="none" stroke="#7b8ba3" strokeWidth={2} strokeDasharray="6 8" opacity={Math.min(1, r[2] + r[3])} />
          {/* 1: too big */}
          <g opacity={r[0]}>
            <rect x={RE[0].x - 60} y={RE[0].y - 26} width={92} height={42} rx={3} fill="#2b3f57" stroke="#7fa3c6" strokeWidth={1.5} />
            {Array.from({ length: 5 }, (_, j) => (
              <line key={j} x1={RE[0].x - 58} x2={RE[0].x + 30} y1={RE[0].y - 20 + j * 8} y2={RE[0].y - 20 + j * 8} stroke="#7fa3c6" strokeOpacity={0.5} />
            ))}
            <rect x={RE[0].x + 40} y={RE[0].y + 2} width={10} height={14} rx={2} fill={CARD} />
            <Label x={RE[0].x + 80} y={RE[0].y + 8} text="too big for one card" size={28} anchor="start" />
          </g>
          {/* 2: split */}
          <g opacity={r[1]}>
            <rect x={RE[1].x - 60} y={RE[1].y - 16} width={14} height={34} rx={3} fill={CARD} />
            <rect x={RE[1].x - 38} y={RE[1].y - 10} width={86} height={28} rx={3} fill={CPU} />
            <Label x={RE[1].x + 80} y={RE[1].y + 8} text="split across two memories" size={28} anchor="start" />
          </g>
          {/* 3: two words */}
          <g opacity={r[2]}>
            <rect x={RE[2].x - 60} y={RE[2].y - 22} width={110} height={40} rx={6} fill="#0b1220" stroke="#6f86a8" />
            <text x={RE[2].x - 50} y={RE[2].y + 6} fontFamily={mono} fontSize={20} fontWeight={700} fill={RIGHT}>
              $ <tspan fill={INK}>kt run</tspan>
            </text>
            <Label x={RE[2].x + 80} y={RE[2].y + 8} text="booted with two words" size={28} anchor="start" />
          </g>
        </g>
      )}
      <Label x={off + BX + BW / 2} y={78} text="an OpenAI-compatible door" size={30} color={RIGHT} opacity={vis(r[3], recapOut)} weight={700} />

      {/* L8: the corridor */}
      {corridor > 0.01 && <Corridor k={corridor} d={[g(S.d1), g(S.d2), g(S.d3)]} life={life} />}
    </g>
  );
}

function Packet({ x, y, opacity = 1 }: { x: number; y: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={26} fill={`url(#${UID}-gToken)`} />
      <rect x={x - 9} y={y - 9} width={18} height={18} rx={3} fill="#fff" />
    </g>
  );
}

const NEXT = [
  { x: 610, s: 1.0, a: 'which experts get', b: 'a seat on the card', color: CARD_LIT },
  { x: 845, s: 0.9, a: 'what precision', b: 'buys', color: INK },
  { x: 1060, s: 0.8, a: 'fine-tuning on', b: 'the same rig', color: CPU_LIT },
];

function Corridor({ k, d, life }: { k: number; d: number[]; life: number }) {
  const floorY = 420;
  return (
    <g opacity={smooth(k, 0.3, 1)}>
      <path d={`M 470 ${floorY} L 1220 ${floorY - 60}`} stroke="#5d7fa8" strokeOpacity={0.5} strokeWidth={2} />
      <path d={`M 470 ${floorY + 40} L 1220 ${floorY + 10}`} stroke="#5d7fa8" strokeOpacity={0.25} strokeWidth={1.5} />
      {NEXT.map((n, i) => {
        const w = 110 * n.s;
        const h = 150 * n.s;
        const base = floorY - (n.x - 470) * (60 / 750);
        const x = n.x - w / 2;
        const y = base - h;
        const o = d[i];
        return (
          <g key={i} opacity={o}>
            <Doorway x={x} y={y + 10 * (1 - o)} w={w} h={h} open={0.35 + 0.15 * Math.sin(life * 1.5 + i)} />
            <Label x={n.x} y={base + 40} text={n.a} size={26} color={n.color} weight={700} />
            <Label x={n.x} y={base + 72} text={n.b} size={26} color={n.color} weight={700} />
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
