// Koa.js, chapter 4: each request gets a fresh web stamped off the app's prototypes: ctx in the middle, its request
// and response wrappers either side, the raw req and res beneath, wired together, with ctx forwarding names outward.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { Backlight, Dot, K, MUTED, S200, S404, Stamp, TEXT, Txt, clamp01, font, lerp, seg } from './cast';

const voice = voiceTrack(recording);
const on = (l: number, w: string) => voice.on(l, w);

// ------------------------------------------------------------------ layout

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const CTX: Box = { x: 640, y: 200, w: 300, h: 150 };
const REQ: Box = { x: 262, y: 212, w: 250, h: 156 };
const RES: Box = { x: 1018, y: 212, w: 250, h: 156 };
const RAW_REQ = { x: 556, y: 414 };
const RAW_RES = { x: 724, y: 414 };
const APP = { x: 640, y: 66 };
const C_REQ = '#4f86c6';
const C_RES = '#d9774a';
const C_CTX = K.teal;
const plateOf = (b: Box) => ({ x: b.x - b.w / 2 - 14, y: b.y + b.h / 2 - 10, w: b.w + 28, h: 46 });

type Pt = [number, number];
/** a cubic from a to b with control points c1, c2, plus its length */
function cubic(a: Pt, c1: Pt, c2: Pt, b: Pt) {
  const at = (t: number): Pt => {
    const u = 1 - t;
    return [
      u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
      u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
    ];
  };
  let len = 0;
  let prev = a;
  for (let i = 1; i <= 24; i++) {
    const p = at(i / 24);
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return { d: `M${a[0]},${a[1]} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${b[0]},${b[1]}`, len, at };
}
const line = (a: Pt, b: Pt) => cubic(a, [lerp(a[0], b[0], 0.33), lerp(a[1], b[1], 0.33)], [lerp(a[0], b[0], 0.66), lerp(a[1], b[1], 0.66)], b);

const W = {
  ctxApp: line([CTX.x, CTX.y - CTX.h / 2], [APP.x, APP.y + 18]),
  ctxReq: cubic([CTX.x - 60, CTX.y + CTX.h / 2 + 36], [CTX.x - 70, 350], [RAW_REQ.x, 340], [RAW_REQ.x, RAW_REQ.y - 28]),
  ctxRes: cubic([CTX.x + 60, CTX.y + CTX.h / 2 + 36], [CTX.x + 70, 350], [RAW_RES.x, 340], [RAW_RES.x, RAW_RES.y - 28]),
  reqRes: cubic([REQ.x + REQ.w / 2 - 30, REQ.y - REQ.h / 2], [450, 86], [830, 86], [RES.x - RES.w / 2 + 30, RES.y - RES.h / 2]),
  reqCtx: line([REQ.x + REQ.w / 2, REQ.y], [CTX.x - CTX.w / 2, CTX.y + 8]),
  resCtx: line([RES.x - RES.w / 2, RES.y], [CTX.x + CTX.w / 2, CTX.y + 8]),
  reqRaw: cubic([REQ.x + 40, REQ.y + REQ.h / 2 + 36], [REQ.x + 60, 420], [RAW_REQ.x - 160, RAW_REQ.y], [RAW_REQ.x - 66, RAW_REQ.y]),
  resRaw: cubic([RES.x - 40, RES.y + RES.h / 2 + 36], [RES.x - 60, 420], [RAW_RES.x + 160, RAW_RES.y], [RAW_RES.x + 66, RAW_RES.y]),
};
type WireKey = keyof typeof W;

// the delegated names
const LEFT_TAGS = ['ctx.path', 'ctx.query', 'ctx.method'];
const RIGHT_TAGS = ['ctx.body', 'ctx.status', 'ctx.set()'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: the request arrives as two raw objects; friendlier shells grow over them
  const split = tl.channel('split', 0); // the dot becomes req and res
  const subReq = tl.channel('subReq', 0);
  const subRes = tl.channel('subRes', 0);
  const wrap = tl.channel('wrap', 0);
  const fresh = tl.channel('fresh', 0);
  tl.tween(split, 1, { at: on(0, 'two') - 0.15, dur: 1.0, ease: ease.move });
  tl.tween(subReq, 1, { at: on(0, 'incoming') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(subRes, 1, { at: on(0, 'server') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wrap, 1, { at: on(0, 'wrap') - 0.1, dur: 1.0, ease: ease.pop });
  tl.tween(fresh, 1, { at: on(0, 'fresh') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(fresh, 2, { at: voice.end(0) + 0.2, dur: 0.8, ease: ease.move });

  // line 1: createContext stamps three objects, each off a prototype
  const sink = tl.channel('sink', 0); // req and res move down to the tray
  tl.tween(sink, 1, { at: voice.at(1) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(subReq, 0, { at: voice.at(1) - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(subRes, 0, { at: voice.at(1) - 0.3, dur: 0.4, ease: ease.enter });
  const factory = tl.channel('factory', 0);
  tl.tween(factory, 1, { at: on(1, 'create') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(factory, 0, { at: voice.end(1) + 0.4, dur: 0.4, ease: ease.enter });
  const stamp = tl.channel('stamp', 0);
  tl.tween(stamp, 1, { at: on(1, 'stamps') - 0.1, dur: 0.6, ease: ease.pop });
  const plates = tl.channel('plates', 0);
  tl.tween(plates, 1, { at: on(1, 'prototype') - 0.1, dur: 0.8, ease: ease.move });
  const protoTag = tl.channel('protoTag', 0);
  tl.tween(protoTag, 1, { at: on(1, 'prototype'), dur: 0.5, ease: ease.enter });
  tl.tween(protoTag, 0, { at: voice.at(2) + 2.0, dur: 0.4, ease: ease.enter });
  const nm = [0, 1, 2].map((i) => tl.channel(`nm${i}`, 0));
  tl.tween(nm[0], 1, { at: on(1, 'context#2') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(nm[1], 1, { at: on(1, 'request#2') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(nm[2], 1, { at: on(1, 'response') - 0.1, dur: 0.4, ease: ease.pop });

  // line 2: empty shells; a lookup falls through to the prototype
  const copied = tl.channel('copied', 0);
  tl.tween(copied, 1, { at: on(2, 'Nothing') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(copied, 0, { at: voice.at(3) + 0.6, dur: 0.4, ease: ease.enter });
  const emptyTag = tl.channel('emptyTag', 0);
  tl.tween(emptyTag, 1, { at: on(2, 'empty') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(emptyTag, 0, { at: voice.at(3) + 0.6, dur: 0.4, ease: ease.enter });
  const look = tl.channel('look', 0); // 0..1 falls to the plate, 1..2 comes back with the answer
  tl.tween(look, 1, { at: on(2, 'lookups') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(look, 2, { at: on(2, 'underneath') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(look, 3, { at: voice.at(3) + 0.4, dur: 0.4, ease: ease.enter });

  // line 3: the wiring
  const wire = {} as Record<WireKey, ChannelRef<number>>;
  (Object.keys(W) as WireKey[]).forEach((k) => (wire[k] = tl.channel(`w-${k}`, 0)));
  const appU = tl.channel('appU', 0);
  tl.tween(appU, 1, { at: on(3, 'app') - 0.2, dur: 0.4, ease: ease.pop });
  tl.tween(wire.ctxApp, 1, { at: on(3, 'app') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(wire.ctxReq, 1, { at: on(3, 'both') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(wire.ctxRes, 1, { at: on(3, 'both') + 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(wire.reqRes, 1, { at: on(3, 'pointers') - 0.3, dur: 1.0, ease: ease.draw });
  tl.tween(wire.reqCtx, 1, { at: on(3, 'back') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(wire.resCtx, 1, { at: on(3, 'back') + 0.05, dur: 0.6, ease: ease.draw });

  // line 4: one hop; raw pair below with no way back; you hold ctx
  const hop = tl.channel('hop', 0);
  tl.tween(hop, 1, { at: on(4, 'one') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hop, 0, { at: on(4, 'Each#2') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(wire.reqRaw, 1, { at: on(4, 'Each#2') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(wire.resRaw, 1, { at: on(4, 'Each#2') + 0.1, dur: 0.8, ease: ease.draw });
  const rawTag = tl.channel('rawTag', 0);
  tl.tween(rawTag, 1, { at: on(4, 'raw') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rawTag, 0, { at: on(4, 'hold') - 0.4, dur: 0.3, ease: ease.enter });
  const noBack = tl.channel('noBack', 0);
  tl.tween(noBack, 1, { at: on(4, 'no') - 0.2, dur: 0.6, ease: ease.pop });
  const spot = tl.channel('spot', 0);
  tl.tween(spot, 1, { at: on(4, 'hold') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(noBack, 0, { at: voice.at(5) + 0.4, dur: 0.4, ease: ease.enter });
  tl.tween(spot, 0, { at: voice.at(5) + 0.4, dur: 0.6, ease: ease.move });

  // line 5: state and originalUrl
  const stateU = tl.channel('stateU', 0);
  tl.tween(stateU, 1, { at: on(5, 'blank') - 0.1, dur: 0.5, ease: ease.pop });
  const passU = tl.channel('passU', 0);
  tl.tween(passU, 1, { at: on(5, 'pass') - 0.2, dur: 0.8, ease: ease.draw });
  tl.tween(passU, 0, { at: voice.at(6) + 0.4, dur: 0.4, ease: ease.enter });
  const urlU = tl.channel('urlU', 0);
  tl.tween(urlU, 1, { at: on(5, 'original') - 0.1, dur: 0.5, ease: ease.pop });
  const urlTag = tl.channel('urlTag', 0);
  tl.tween(urlTag, 1, { at: on(5, 'saved') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(urlTag, 0, { at: voice.at(6) + 0.4, dur: 0.4, ease: ease.enter });

  // line 6: delegation
  const deleg = tl.channel('deleg', 0);
  tl.tween(deleg, 1, { at: on(6, 'delegation') - 0.2, dur: 0.8, ease: ease.move });
  const delegTag = tl.channel('delegTag', 0);
  tl.tween(delegTag, 1, { at: on(6, 'Most') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(delegTag, 0, { at: voice.at(8) - 0.3, dur: 0.4, ease: ease.enter });

  // lines 7 and 8: names slide to the request (left) and the response (right)
  const left = [0, 1, 2].map((i) => tl.channel(`left${i}`, 0));
  tl.tween(left[0], 1, { at: on(7, 'path') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(left[1], 1, { at: on(7, 'query') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(left[2], 1, { at: on(7, 'method') - 0.1, dur: 0.8, ease: ease.move });
  const toReq = tl.channel('toReq', 0);
  tl.tween(toReq, 1, { at: on(7, 'request') - 0.1, dur: 0.5, ease: ease.enter });
  const right = [0, 1, 2].map((i) => tl.channel(`right${i}`, 0));
  tl.tween(right[0], 1, { at: on(8, 'body') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(right[1], 1, { at: on(8, 'status') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(right[2], 1, { at: on(8, 'header') - 0.1, dur: 0.8, ease: ease.move });
  const toRes = tl.channel('toRes', 0);
  tl.tween(toRes, 1, { at: on(8, 'response') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(toReq, 0, { at: voice.at(9) - 0.2, dur: 0.4, ease: ease.enter });
  // plate labels and the app node step back once the switchboard fills
  const quiet = tl.channel('quiet', 0);
  tl.tween(quiet, 1, { at: on(6, 'delegation') - 0.2, dur: 0.6, ease: ease.enter });

  // line 9: ctx.body rides the wire; the setter flips 404 to 200
  const bodyU = tl.channel('bodyU', 0);
  tl.tween(bodyU, 1, { at: on(9, 'setting') - 0.1, dur: 0.6, ease: ease.enter });
  const stampU = tl.channel('stampU', 0);
  tl.tween(stampU, 1, { at: voice.at(9) + 0.2, dur: 0.5, ease: ease.pop });
  const ride = tl.channel('ride', 0);
  tl.tween(ride, 1, { at: on(9, 'rides') - 0.1, dur: 1.6, ease: ease.move });
  const setter = tl.channel('setter', 0);
  tl.tween(setter, 1, { at: on(9, 'setter') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(toRes, 0, { at: on(9, 'setter') - 0.3, dur: 0.3, ease: ease.enter });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: on(9, 'two') - 0.45, dur: 0.6, ease: ease.move });
  const l9Out = tl.channel('l9Out', 0);
  tl.tween(l9Out, 1, { at: voice.at(10) - 0.1, dur: 0.5, ease: ease.enter });

  // line 10: two webs share one app.context
  const twin = tl.channel('twin', 0);
  tl.tween(twin, 1, { at: on(10, 'Each') - 0.1, dur: 1.2, ease: ease.move });
  const tagsOut = tl.channel('tagsOut', 0);
  tl.tween(tagsOut, 1, { at: on(10, 'Each') - 0.1, dur: 0.6, ease: ease.enter });
  const msgU = tl.channel('msgU', 0);
  tl.tween(msgU, 1, { at: on(10, 'decorate') - 0.1, dur: 0.6, ease: ease.pop });
  const inherit = tl.channel('inherit', 0);
  tl.tween(inherit, 1, { at: on(10, 'inherits') - 0.4, dur: 0.6, ease: ease.enter });
  const sharedU = tl.channel('sharedU', 0);
  tl.tween(sharedU, 1, { at: on(10, 'object') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(twin, 0, { at: voice.at(11) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(inherit, 0, { at: voice.at(11) - 0.1, dur: 0.5, ease: ease.enter });

  // line 11: four handles; a crack
  const num = [0, 1, 2, 3].map((i) => tl.channel(`num${i}`, 0));
  tl.tween(num[0], 1, { at: on(11, 'context') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(num[1], 1, { at: on(11, 'two') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(num[2], 1, { at: on(11, 'wrappers') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(num[3], 1, { at: on(11, 'raw') - 0.1, dur: 0.4, ease: ease.pop });
  const handles = tl.channel('handles', 0);
  tl.tween(handles, 1, { at: voice.at(11) - 0.05, dur: 0.5, ease: ease.enter });
  const crack = tl.channel('crack', 0);
  tl.tween(crack, 1, { at: on(11, 'break') - 0.05, dur: 0.6, ease: ease.draw });

  return {
    tl, cam, life, split, subReq, subRes, wrap, fresh, sink, factory, stamp, plates, protoTag, nm, copied, emptyTag,
    look, wire, appU, hop, rawTag, quiet, tagsOut, noBack, spot, stateU, passU, urlU, urlTag, deleg, delegTag, left, toReq, right, toRes, bodyU,
    stampU, ride, setter, flip, l9Out, twin, msgU, inherit, sharedU, num, handles, crack,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ pieces

/** A slab with thickness: a top face and a darker front edge. */
function Slab({
  b,
  color,
  fill = 0.9,
  hollow = 0,
  opacity = 1,
  glow = 0,
  k = 1,
}: {
  b: Box;
  color: string;
  fill?: number;
  hollow?: number;
  opacity?: number;
  glow?: number;
  k?: number;
}) {
  if (opacity <= 0.001 || k <= 0.001) return null;
  const { x, y, w, h } = b;
  return (
    <g opacity={opacity} transform={k !== 1 ? `translate(${x},${y}) scale(${k}) translate(${-x},${-y})` : undefined}>
      {glow > 0.01 && <rect x={x - w / 2 - 16} y={y - h / 2 - 16} width={w + 32} height={h + 32} rx={30} fill={color} opacity={0.22 * glow} />}
      <rect x={x - w / 2} y={y - h / 2 + 10} width={w} height={h} rx={20} fill="#000" opacity={0.4} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill={color} opacity={fill * (1 - hollow * 0.82)} stroke={color} strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
      <rect x={x - w / 2 + 8} y={y - h / 2 + 6} width={w - 16} height={h * 0.28} rx={14} fill="#ffffff" opacity={0.1 * (1 - hollow)} />
      {hollow > 0.01 && (
        <rect x={x - w / 2 + 12} y={y - h / 2 + 12} width={w - 24} height={h - 24} rx={12} fill="none" stroke={color} strokeWidth={2} strokeDasharray="7 6" opacity={hollow} />
      )}
    </g>
  );
}

function Plate({ b, color, label, u, glow = 0, labelOpacity = 1 }: { b: Box; color: string; label: string; u: number; glow?: number; labelOpacity?: number }) {
  if (u <= 0.001) return null;
  const p = plateOf(b);
  const drop = (1 - u) * 40;
  return (
    <g opacity={u} transform={`translate(0,${drop})`}>
      {glow > 0.01 && <rect x={p.x - 10} y={p.y - 6} width={p.w + 20} height={p.h + 20} rx={14} fill={color} opacity={0.3 * glow} />}
      <rect x={p.x} y={p.y + 8} width={p.w} height={p.h} rx={10} fill="#000" opacity={0.45} />
      <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={10} fill="#1d2a33" stroke={color} strokeWidth={2.5} />
      <rect x={p.x} y={p.y + p.h - 10} width={p.w} height={10} rx={5} fill={color} opacity={0.5} />
      <text x={b.x} y={p.y + 30} fontSize={22} fontFamily={font.mono} fontWeight={700} fill="#dbe6ee" textAnchor="middle" opacity={labelOpacity}>
        {label}
      </text>
    </g>
  );
}

function Wire({ k, u, color, life, width = 4, glow = 0 }: { k: WireKey; u: number; color: string; life: number; width?: number; glow?: number }) {
  if (u <= 0.001) return null;
  const w = W[k];
  const len = w.len;
  const pulses = u >= 0.999 ? [0, 1, 2].map((i) => (life * 0.35 + i / 3 + (k.length % 5) * 0.13) % 1) : [];
  return (
    <g>
      {glow > 0.01 && <path d={w.d} fill="none" stroke={color} strokeWidth={width + 12} strokeOpacity={0.25 * glow} strokeLinecap="round" />}
      <path d={w.d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={(1 - u) * len} opacity={0.9} />
      {pulses.map((p, i) => {
        const [x, y] = w.at(p);
        return <circle key={i} cx={x} cy={y} r={width + 1.5} fill="#ffffff" opacity={0.55 * Math.sin(Math.PI * p)} />;
      })}
    </g>
  );
}

function Tag({ x, y, text, color, opacity = 1, size = 24 }: { x: number; y: number; text: string; color: string; opacity?: number; size?: number }) {
  if (opacity <= 0.001) return null;
  const w = text.length * size * 0.6 + 26;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - size * 0.95} width={w} height={size * 1.45} rx={9} fill="#0e1820" stroke={color} strokeWidth={2.5} />
      <text x={x} y={y + 1} fontSize={size} fontFamily={font.mono} fontWeight={700} fill="#eef5f8" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>) => s.get(c);
  const life = n(scene.life);
  const split = n(scene.split);
  const wrap = n(scene.wrap);
  const sink = n(scene.sink);
  const stamp = n(scene.stamp);
  const plates = n(scene.plates);
  const twin = n(scene.twin);
  const spot = n(scene.spot);
  const deleg = n(scene.deleg);
  const l9Out = n(scene.l9Out);
  const crack = n(scene.crack);
  const quiet = n(scene.quiet);
  const tagsOut = n(scene.tagsOut);
  const others = 1 - twin; // the wrappers and the raw pair step aside for the two-webs picture
  const dimOthers = 1 - spot * 0.6;
  const bob = Math.sin(life * 1.4) * 3;

  // ctx position: one in the middle, or two (A and B)
  const ctxA: Box = { ...CTX, x: lerp(CTX.x, 410, twin), y: CTX.y + bob };
  const ctxB: Box = { ...CTX, x: lerp(CTX.x, 870, twin), y: CTX.y + bob };

  // raw objects: from the dot, to the wrapper centres, down to the tray
  const rawPos = (which: 0 | 1) => {
    const wrapC = which === 0 ? REQ : RES;
    const tray = which === 0 ? RAW_REQ : RAW_RES;
    const x0 = lerp(CTX.x, wrapC.x, split);
    const y0 = lerp(CTX.y + 60, wrapC.y, split);
    return { x: lerp(x0, tray.x, sink), y: lerp(y0, tray.y, sink) };
  };
  const rq = rawPos(0);
  const rs = rawPos(1);
  const wires = scene.wire;
  const hop = n(scene.hop);
  const fresh = n(scene.fresh);
  const lookP = n(scene.look);

  const wrapperK = 0.55 + 0.45 * clamp01(wrap) + 0.06 * Math.sin(Math.PI * clamp01(stamp)) * (stamp < 0.999 ? 1 : 0);
  const reqBox: Box = { ...REQ, y: REQ.y + bob * 0.7 };
  const resBox: Box = { ...RES, y: RES.y + bob * 0.7 };

  return (
    <Camera {...s.get(scene.cam)}>
      <Backlight id="koa-4-back" cx={640} cy={240} r={620} color={K.teal} />

      {/* ghost copies: a fresh web for every request */}
      {fresh > 0.001 && fresh < 1.999 &&
        [3, 2, 1].map((k) => {
          const spread = fresh <= 1 ? clamp01(fresh) : 1 - clamp01(fresh - 1);
          const dx = k * 34 * spread;
          const dy = -k * 22 * spread;
          return (
            <g key={k} opacity={0.22 * spread} transform={`translate(${dx},${dy})`}>
              <Slab b={REQ} color={C_REQ} fill={0.5} />
              <Slab b={RES} color={C_RES} fill={0.5} />
            </g>
          );
        })}

      {/* the prototypes, under each object */}
      <g opacity={others}>
        <Plate b={REQ} color={C_REQ} label="app.request" u={plates} labelOpacity={1 - quiet} />
        <Plate b={RES} color={C_RES} label="app.response" u={plates} labelOpacity={1 - quiet} />
      </g>
      {(() => {
        // app.context widens under both webs in line 10
        if (plates <= 0.001) return null;
        const p = plateOf(CTX);
        const w = lerp(p.w, 820, twin);
        const glow = n(scene.inherit) + (lookP > 0.8 && lookP < 2 ? 1 - Math.abs(lookP - 1.1) * 2 : 0);
        return (
          <g opacity={plates}>
            {glow > 0.01 && <rect x={CTX.x - w / 2 - 10} y={p.y - 6} width={w + 20} height={p.h + 20} rx={14} fill={K.tealRim} opacity={0.3 * clamp01(glow)} />}
            <rect x={CTX.x - w / 2} y={p.y + 8} width={w} height={p.h} rx={10} fill="#000" opacity={0.45} />
            <rect x={CTX.x - w / 2} y={p.y} width={w} height={p.h} rx={10} fill="#1d2a33" stroke={K.tealRim} strokeWidth={2.5} />
            <rect x={CTX.x - w / 2} y={p.y + p.h - 10} width={w} height={10} rx={5} fill={K.tealRim} opacity={0.5} />
            <text x={CTX.x - w / 2 + 20 + (1 - twin) * (w / 2 - 20)} y={p.y + 30} fontSize={22} fontFamily={font.mono} fontWeight={700} fill="#dbe6ee" textAnchor={twin > 0.5 ? 'start' : 'middle'} opacity={Math.max(1 - quiet, twin)}>
              app.context
            </text>
          </g>
        );
      })()}

      {/* wires */}
      <g opacity={others}>
        <Wire k="reqRaw" u={n(wires.reqRaw)} color={C_REQ} life={life} width={3} />
        <Wire k="resRaw" u={n(wires.resRaw)} color={C_RES} life={life} width={3} />
        <Wire k="ctxReq" u={n(wires.ctxReq)} color={K.tealRim} life={life} width={3} />
        <Wire k="ctxRes" u={n(wires.ctxRes)} color={K.tealRim} life={life} width={3} />
        <Wire k="reqRes" u={n(wires.reqRes)} color="#c9b8e8" life={life} glow={hop} />
        <Wire k="reqCtx" u={n(wires.reqCtx)} color={C_REQ} life={life} glow={hop} width={5} />
        <Wire k="resCtx" u={n(wires.resCtx)} color={C_RES} life={life} glow={hop + n(scene.ride) * (1 - l9Out) * 1.5} width={5} />
        <Wire k="ctxApp" u={n(wires.ctxApp)} color={K.tealRim} life={life} width={3} />
      </g>
      {n(scene.appU) > 0.001 && (
        <g opacity={clamp01(n(scene.appU)) * others * (1 - quiet)}>
          <rect x={APP.x - 52} y={APP.y - 22} width={104} height={42} rx={10} fill="#22303a" stroke={K.cream} strokeWidth={2.5} />
          <Txt x={APP.x} y={APP.y + 8} size={24} mono weight={800} color={K.cream}>
            app
          </Txt>
        </g>
      )}
      <Txt x={640} y={478} size={28} weight={800} color={K.cream} opacity={hop}>
        one hop
      </Txt>

      {/* the raw pair */}
      <g opacity={(split > 0.001 ? 1 : 0) * others * dimOthers}>
        {[
          { p: rq, name: 'req', sub: 'incoming message', u: n(scene.subReq) },
          { p: rs, name: 'res', sub: 'server response', u: n(scene.subRes) },
        ].map((r) => (
          <g key={r.name}>
            <rect x={r.p.x - 64} y={r.p.y - 28 + 6} width={128} height={56} rx={10} fill="#000" opacity={0.35} />
            <rect x={r.p.x - 64} y={r.p.y - 28} width={128} height={56} rx={10} fill="#4b555f" stroke="#a7b1bb" strokeWidth={2.5} />
            <text x={r.p.x} y={r.p.y + 11} fontSize={30} fontFamily={font.mono} fontWeight={800} fill="#eef2f5" textAnchor="middle">
              {r.name}
            </text>
            <Txt x={r.p.x} y={r.p.y + 62} size={22} color="#c7d0d8" opacity={r.u}>
              {r.sub}
            </Txt>
          </g>
        ))}
        <Txt x={640} y={478} size={22} color={MUTED} opacity={n(scene.rawTag)}>
          the raw pair
        </Txt>
      </g>
      {/* no way back */}
      {n(scene.noBack) > 0.001 && (
        <g opacity={clamp01(n(scene.noBack))}>
          <line x1={830} y1={440} x2={830} y2={360} stroke={K.spark} strokeWidth={5} strokeLinecap="round" strokeDasharray="10 8" />
          <polygon points="830,346 818,366 842,366" fill={K.spark} />
          <line x1={814} y1={384} x2={846} y2={416} stroke={K.spark} strokeWidth={6} strokeLinecap="round" />
          <line x1={846} y1={384} x2={814} y2={416} stroke={K.spark} strokeWidth={6} strokeLinecap="round" />
          <Txt x={862} y={410} size={26} anchor="start" weight={700} color="#ff9b8f">
            no way back
          </Txt>
        </g>
      )}

      {/* the wrappers */}
      <g opacity={others * dimOthers}>
        <Slab b={reqBox} color={C_REQ} k={wrap > 0.001 ? wrapperK : 0} opacity={seg(wrap, 0, 0.3)} hollow={sink} />
        <Slab b={resBox} color={C_RES} k={wrap > 0.001 ? wrapperK : 0} opacity={seg(wrap, 0, 0.3)} hollow={sink} />
        <Txt x={REQ.x} y={REQ.y - REQ.h / 2 - 16} size={30} weight={800} color="#a9c8ee" opacity={seg(wrap, 0.4, 1)}>
          request
        </Txt>
        <Txt x={RES.x} y={RES.y - RES.h / 2 - 16} size={30} weight={800} color="#f2b08f" opacity={seg(wrap, 0.4, 1)}>
          response
        </Txt>
        {[n(scene.nm[1]), n(scene.nm[2])].map((u, i) => {
          if (u <= 0.001 || u >= 0.999) return null;
          const b = i === 0 ? REQ : RES;
          return <rect key={i} x={b.x - b.w / 2 - 8} y={b.y - b.h / 2 - 8} width={b.w + 16} height={b.h + 16} rx={26} fill="none" stroke="#ffffff" strokeWidth={4} opacity={Math.sin(Math.PI * u)} />;
        })}
      </g>

      {/* ctx (or the two of them) */}
      {[ctxA, ...(twin > 0.001 ? [ctxB] : [])].map((b, i) => (
        <g key={i}>
          <Slab b={b} color={C_CTX} k={stamp > 0.001 ? lerp(1.35, 1, clamp01(stamp)) : 0} opacity={seg(stamp, 0, 0.25) * (i === 1 ? twin : 1)} hollow={Math.max(sink * 0.4, deleg * 0.9)} glow={Math.max(spot, n(scene.inherit))} />
          {stamp > 0.001 && (
            <g opacity={seg(stamp, 0.2, 0.6) * (i === 1 ? twin : 1)}>
              <text x={b.x} y={lerp(b.y - 22, b.y - b.h / 2 + 36, deleg)} fontSize={lerp(44, 32, deleg)} fontFamily={font.mono} fontWeight={800} fill="#f3fffe" textAnchor="middle">
                {twin > 0.5 ? (i === 0 ? 'ctx A' : 'ctx B') : 'ctx'}
              </text>
              <Txt x={b.x} y={b.y + 18 - deleg * 52} size={24} color={K.tealLight} opacity={n(scene.nm[0]) * (1 - deleg) * (1 - n(scene.stateU))}>
                context
              </Txt>
            </g>
          )}
          {/* state shelf and originalUrl */}
          {n(scene.stateU) > 0.001 && (
            <g opacity={clamp01(n(scene.stateU)) * (1 - deleg + twin * deleg) * (i === 1 ? twin : 1)}>
              <rect x={b.x - 128} y={b.y + 4} width={124} height={40} rx={8} fill="#0e2a2a" stroke={K.tealLight} strokeWidth={2} />
              <text x={b.x - 66} y={b.y + 32} fontSize={22} fontFamily={font.mono} fontWeight={700} fill="#e8fffd" textAnchor="middle">
                {'state {}'}
              </text>
              {n(scene.urlU) > 0.001 && twin < 0.5 && (
                <g opacity={clamp01(n(scene.urlU))}>
                  <rect x={b.x + 6} y={b.y + 4} width={128} height={40} rx={8} fill="#0e2a2a" stroke={K.tealLight} strokeWidth={2} />
                  <text x={b.x + 76} y={b.y + 32} fontSize={20} fontFamily={font.mono} fontWeight={700} fill="#e8fffd" textAnchor="middle">
                    originalUrl
                  </text>
                  <rect x={b.x + 116} y={b.y - 6} width={20} height={16} rx={3} fill={K.warn} />
                  <path d={`M${b.x + 120},${b.y - 6} v-5 a6,6 0 0 1 12,0 v5`} fill="none" stroke={K.warn} strokeWidth={3} />
                </g>
              )}
            </g>
          )}
        </g>
      ))}
      {/* the delegated names sliding outward */}
      {[...LEFT_TAGS.map((t, i) => ({ t, i, u: n(scene.left[i]), side: -1 })), ...RIGHT_TAGS.map((t, i) => ({ t, i, u: n(scene.right[i]), side: 1 }))].map(
        ({ t, i, u, side }) => {
          if (deleg <= 0.001) return null;
          const home = { x: CTX.x + side * 50, y: CTX.y - 10 + i * 32 };
          const dest = side < 0 ? { x: REQ.x, y: REQ.y - 42 + i * 42 } : { x: RES.x, y: RES.y - 42 + i * 42 };
          const float = Math.sin(life * 1.7 + i + side) * 4 * (1 - u);
          const x = lerp(home.x + side * 26 * (1 - u), dest.x, u);
          const y = lerp(home.y, dest.y, u) + float + bob * 0.7;
          const o = deleg * (1 - l9Out * (t === 'ctx.body' ? 0 : 0)) * others;
          return <Tag key={t} x={x} y={y} text={t} color={side < 0 ? C_REQ : C_RES} opacity={(1 - tagsOut) * o * (u > 0.001 ? 1 : seg(deleg, 0.3, 1))} size={lerp(20, 22, u)} />;
        },
      )}

      {/* the probe that falls through to the prototype */}
      {lookP > 0.001 && lookP < 2.999 && (() => {
        const p = plateOf(CTX);
        const y0 = CTX.y + 20;
        const y1 = p.y + 22;
        const goingDown = lookP <= 1;
        const u = goingDown ? lookP : Math.min(1, lookP - 1);
        const y = goingDown ? lerp(y0, y1, u) : lerp(y1, y0 - 60, u);
        const o = lookP > 2 ? 1 - (lookP - 2) : 1;
        return (
          <g opacity={o}>
            <line x1={CTX.x + 100} y1={y0} x2={CTX.x + 100} y2={y1} stroke={K.cream} strokeWidth={3} strokeDasharray="6 6" opacity={0.7} />
            <circle cx={CTX.x + 100} cy={y} r={18} fill={goingDown ? '#22303a' : K.green} stroke={K.cream} strokeWidth={3} />
            <text x={CTX.x + 100} y={y + 8} fontSize={22} fontWeight={900} fill="#fff" textAnchor="middle" fontFamily={font.ui}>
              {goingDown ? '?' : '✓'}
            </text>
          </g>
        );
      })()}

      {/* words */}
      <Txt x={640} y={78} size={32} mono weight={800} color={K.cream} opacity={n(scene.factory)}>
        createContext(req, res)
      </Txt>
      <Txt x={640} y={478} size={24} color={MUTED} opacity={n(scene.protoTag)}>
        prototype: the shared template under each
      </Txt>
      <Txt x={640} y={478} size={26} weight={700} color={TEXT} opacity={n(scene.copied) * (1 - n(scene.protoTag))}>
        nothing copied
      </Txt>
      <Txt x={REQ.x} y={REQ.y + 8} size={26} weight={700} color="#cfe0f5" opacity={n(scene.emptyTag)}>
        empty shell
      </Txt>
      <Txt x={CTX.x + 130} y={CTX.y + CTX.h / 2 + 96} size={22} anchor="start" color={K.cream} opacity={lookP > 0.6 && lookP < 2.5 ? Math.min(1, (lookP - 0.6) * 3) * (lookP > 2 ? 1 - (lookP - 2) * 2 : 1) : 0}>
        lookup falls through
      </Txt>
      <Txt x={640} y={478} size={26} weight={800} color={K.tealLight} opacity={spot}>
        you hold one handle: ctx
      </Txt>
      {n(scene.passU) > 0.001 && (
        <g opacity={Math.min(1, n(scene.passU) * 2)}>
          <line x1={CTX.x - 66} y1={CTX.y + 50} x2={CTX.x - 66} y2={lerp(CTX.y + 50, 330, n(scene.passU))} stroke={K.tealLight} strokeWidth={4} />
          <polygon points={`${CTX.x - 66},${lerp(CTX.y + 50, 330, n(scene.passU)) + 14} ${CTX.x - 78},${lerp(CTX.y + 50, 330, n(scene.passU)) - 4} ${CTX.x - 54},${lerp(CTX.y + 50, 330, n(scene.passU)) - 4}`} fill={K.tealLight} />
          <Txt x={CTX.x - 90} y={350} size={24} anchor="end" color={K.tealLight} opacity={seg(n(scene.passU), 0.5, 1)} halo>
            pass things downstream
          </Txt>
        </g>
      )}
      <Txt x={CTX.x + 160} y={350} size={22} anchor="start" color={K.warn} opacity={n(scene.urlTag)} halo>
        saved copy of the url
      </Txt>
      <Txt x={640} y={478} size={26} weight={700} color={TEXT} opacity={n(scene.delegTag) * (1 - twin)}>
        47 forwarded names: 29 → request, 18 → response
      </Txt>
      <Txt x={REQ.x} y={REQ.y + REQ.h / 2 + 90} size={28} weight={800} color="#a9c8ee" opacity={n(scene.toReq) * others * (1 - l9Out)}>
        → request
      </Txt>
      <Txt x={RES.x} y={RES.y + RES.h / 2 + 90} size={28} weight={800} color="#f2b08f" opacity={n(scene.toRes) * others * (1 - l9Out)}>
        → response
      </Txt>

      {/* line 9: ctx.body rides the wire; the setter flips the stamp */}
      {(() => {
        const b = n(scene.bodyU) * (1 - l9Out);
        if (b <= 0.001 && n(scene.stampU) <= 0.001) return null;
        const r = n(scene.ride);
        const [px, py] = W.resCtx.at(1 - r);
        const st = n(scene.setter) * (1 - l9Out);
        return (
          <g>
            <Txt x={640} y={482} size={32} mono weight={800} color={K.cream} opacity={b}>
              ctx.body = 'Hello Koa'
            </Txt>
            {r > 0.001 && r < 0.999 && <circle cx={px} cy={py} r={12} fill={K.cream} opacity={b} />}
            {st > 0.001 && (
              <g opacity={clamp01(st)}>
                <rect x={RES.x - 96} y={RES.y + RES.h / 2 + 64} width={192} height={38} rx={8} fill="#2b1a10" stroke={C_RES} strokeWidth={2} />
                <Txt x={RES.x} y={RES.y + RES.h / 2 + 91} size={24} mono color="#f6d2bf" weight={700}>
                  body setter
                </Txt>
              </g>
            )}
            <Stamp x={RES.x + RES.w / 2 + 34} y={RES.y - RES.h / 2 + 30} a={S404} b={S200} flip={n(scene.flip)} w={104} h={60} rot={8 * (1 - n(scene.flip))} opacity={clamp01(n(scene.stampU)) * (1 - l9Out)} scale={1} />
          </g>
        );
      })()}

      {/* line 10: shared app.context */}
      {(() => {
        const m = n(scene.msgU) * twin;
        const sh = n(scene.sharedU) * twin;
        const p = plateOf(CTX);
        return (
          <g>
            {m > 0.001 && <Tag x={CTX.x + 250} y={p.y + 30} text="msg = 'hello'" color={K.warn} opacity={clamp01(m)} size={22} />}
            {sh > 0.001 && (
              <g opacity={Math.min(1, sh * 2)}>
                <rect x={CTX.x - 40} y={p.y + 4} width={80} height={38} rx={8} fill="#2b2306" stroke={K.warn} strokeWidth={2.5} />
                <text x={CTX.x} y={p.y + 31} fontSize={24} fontFamily={font.mono} fontWeight={800} fill={K.warn} textAnchor="middle">
                  {'{…}'}
                </text>
                {[ctxA, ctxB].map((b, i) => {
                  const x0 = b.x + (i === 0 ? 80 : -80);
                  const y0 = b.y + b.h / 2 + 4;
                  const x1 = CTX.x + (i === 0 ? -40 : 40);
                  const y1 = p.y + 22;
                  const d = `M${x0},${y0} C${x0},${y0 + 60} ${x1 + (i === 0 ? -60 : 60)},${y1} ${x1},${y1}`;
                  return <path key={i} d={d} fill="none" stroke={K.warn} strokeWidth={4} strokeDasharray="300 300" strokeDashoffset={300 * (1 - sh)} />;
                })}
                <Txt x={640} y={410} size={26} weight={700} color={K.warn} opacity={seg(sh, 0.5, 1)}>
                  stored on the template: shared by all
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* line 11: four handles */}
      {(() => {
        const items = [
          { x: CTX.x - CTX.w / 2 + 6, y: CTX.y - CTX.h / 2 + 6, label: '1' },
          { x: REQ.x - REQ.w / 2 + 6, y: REQ.y - REQ.h / 2 + 6, label: '2' },
          { x: RES.x - RES.w / 2 + 6, y: RES.y - RES.h / 2 + 6, label: '3' },
          { x: RAW_REQ.x - 90, y: RAW_REQ.y - 30, label: '4' },
        ];
        return items.map((it, i) => {
          const u = n(scene.num[i]);
          if (u <= 0.001) return null;
          return (
            <g key={i} opacity={clamp01(u)} transform={`translate(${it.x},${it.y + (i < 3 ? bob : 0)}) scale(${0.6 + 0.4 * clamp01(u)})`}>
              <circle r={24} fill={K.cream} />
              <text y={10} fontSize={30} fontWeight={900} fill={K.ink} textAnchor="middle" fontFamily={font.ui}>
                {it.label}
              </text>
            </g>
          );
        });
      })()}
      <Txt x={640} y={478} size={30} weight={800} color={K.cream} opacity={n(scene.handles)}>
        one request, four handles
      </Txt>
      {crack > 0.001 && (
        <path
          d="M200,120 L330,190 L300,230 L470,280 L450,320 L640,350 L620,390 L820,330 L800,290 L1000,250 L980,200 L1110,150"
          fill="none"
          stroke={K.spark}
          strokeWidth={5}
          strokeLinejoin="round"
          strokeDasharray="1400 1400"
          strokeDashoffset={1400 * (1 - crack)}
        />
      )}

      {/* the request dot that opens the chapter */}
      <Dot x={CTX.x} y={CTX.y + 60} r={20} opacity={1 - seg(split, 0, 0.4)} />
    </Camera>
  );
}

export const vizScene = () => scene;
