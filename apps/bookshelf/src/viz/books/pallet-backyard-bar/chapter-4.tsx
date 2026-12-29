// The Pallet Bar, chapter 4: a cut-away block of pallet wood takes three coats
// of stain, a water ring, and a Varathane film; then the bar moves off the lawn
// onto level patio stones, gets its stools, and a warning about upkeep.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER_TEXT,
  KEEP,
  Motes,
  Plank,
  REJECT,
  Solids,
  Stool,
  Tick,
  Txt,
  WATER,
  WOOD_TOP,
  WoodDefs,
  boxFaces,
  clamp01,
  frontPallet,
  lerp,
  proj,
  rot,
  shelfFaces,
  smooth,
  span,
  stag,
  wingFaces,
} from './cast';
import type { Face, V3, View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'pallet-backyard-bar-4';

function centerOn(yaw: number, tilt: number, k: number, p: V3, sx: number, sy: number): View {
  const r = rot({ yaw, tilt, k: 1, cx: 0, cy: 0 }, p);
  return { yaw, tilt, k, cx: sx - k * r[0], cy: sy + k * r[1] };
}
const VIEW = centerOn(30, 22, 8.4, [0, 22, -3], 600, 330);
const STAIN = '#5c2f14';
const BARE = '#b39a7a';
const STAINED_FRONT = '#6e4424';
const STAINED_SIDE = '#7a4b27';

// ---------------------------------------------------------------------------
// The wood block: a top face in perspective and a cut-away front full of pores
// ---------------------------------------------------------------------------
const PORES = (() => {
  const r = mulberry32(808);
  const n = 30;
  return Array.from({ length: n }, (_, i) => ({
    u: (i + 0.5 + (r() - 0.5) * 0.6) / n,
    w: 7 + r() * 9,
    d: 0.35 + r() * 0.6,
    j: 0.8 + r() * 0.4,
  }));
})();
const SPECKS = (() => {
  const r = mulberry32(909);
  return Array.from({ length: 70 }, () => ({ u: r(), v: r(), s: 0.6 + r() * 1.2 }));
})();
const PATCHES = (() => {
  const r = mulberry32(1001);
  return Array.from({ length: 16 }, () => ({ u: r(), v: r(), rx: 0.05 + r() * 0.08, ry: 0.15 + r() * 0.3, o: r() }));
})();
const GRASS = (() => {
  const r = mulberry32(1212);
  return Array.from({ length: 150 }, () => ({ x: -110 + r() * 220, z: -70 + r() * 110, h: 1.5 + r() * 2.5, l: (r() - 0.5) * 1.6 }));
})();

interface BlockLook {
  x: number;
  w: number;
  y: number;
  tone: string;
  /** pore fill from the bottom, 0..1 */
  fill: number;
  /** stain colour on the surface, 0..1 */
  surf: number;
  /** evenness of that colour, 0..1 */
  even: number;
  /** stain flowing down the pores, 0..1 (a pulse) */
  flow: number;
  /** wet band from the brush: x reached (0..1) and how wet */
  brushU: number;
  wet: number;
  /** water down the pores under the glass */
  water: number;
  waterU: number;
  /** the film on top, 0..1 */
  film: number;
  /** a pale ring, 0..1 */
  ring: number;
  ringU: number;
  bid: string;
  o: number;
}
const DEPTH = 120;
const SKEW = 64;
const CUT_H = 190;

function Block(b: BlockLook) {
  if (b.o <= 0.002) return null;
  const { x, w, y } = b;
  const top = `${x},${y} ${x + w},${y} ${x + w + SKEW},${y - DEPTH} ${x + SKEW},${y - DEPTH}`;
  const side = `${x + w},${y} ${x + w + SKEW},${y - DEPTH} ${x + w + SKEW},${y - DEPTH + CUT_H} ${x + w},${y + CUT_H}`;
  const tp = (u: number, v: number): [number, number] => [x + u * w + v * SKEW, y - v * DEPTH];
  const clip = `${ID}-top-${b.bid}`;
  const cutClip = `${ID}-cut-${b.bid}`;
  return (
    <g opacity={b.o}>
      <defs>
        <clipPath id={clip}>
          <polygon points={top} />
        </clipPath>
        <clipPath id={cutClip}>
          <rect x={x} y={y} width={w} height={CUT_H} />
        </clipPath>
      </defs>
      {/* side face */}
      <polygon points={side} fill={b.tone} />
      <polygon points={side} fill="#000" opacity={0.45} />
      {/* top face */}
      <polygon points={top} fill={b.tone} />
      <g clipPath={`url(#${clip})`}>
        {Array.from({ length: 9 }, (_, i) => {
          const v = (i + 0.5) / 9;
          const a = tp(0, v);
          const c = tp(1, v);
          return <line key={i} x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} stroke="#5a4028" strokeWidth={1.6} opacity={0.35} />;
        })}
        {SPECKS.map((sp, i) => {
          const q = tp(sp.u, sp.v);
          return <ellipse key={i} cx={q[0]} cy={q[1]} rx={sp.s * 3} ry={sp.s * 1.3} fill="#3a2614" opacity={0.6} />;
        })}
        {/* stain on the surface: thin and patchy, then even */}
        {b.surf > 0.002 && <polygon points={top} fill={STAIN} opacity={b.surf * (0.25 + 0.6 * b.even)} />}
        {b.surf > 0.002 &&
          PATCHES.map((p, i) => {
            const q = tp(p.u, p.v);
            return <ellipse key={i} cx={q[0]} cy={q[1]} rx={p.rx * w} ry={p.ry * DEPTH} fill={i % 3 ? STAIN : b.tone} opacity={b.surf * (1 - b.even) * (0.2 + 0.5 * p.o)} />;
          })}
        {/* the wet brush band */}
        {b.wet > 0.002 && (
          <polygon
            points={[tp(0, 0.15), tp(b.brushU, 0.15), tp(b.brushU, 0.85), tp(0, 0.85)].map((p) => p.join(',')).join(' ')}
            fill="#4a220c"
            opacity={b.wet * 0.85}
          />
        )}
        {b.wet > 0.002 && (
          <polygon
            points={[tp(0, 0.6), tp(b.brushU, 0.6), tp(b.brushU, 0.7), tp(0, 0.7)].map((p) => p.join(',')).join(' ')}
            fill="#fff"
            opacity={b.wet * 0.22}
          />
        )}
        {b.ring > 0.002 &&
          (() => {
            const q = tp(b.ringU, 0.45);
            return <ellipse cx={q[0]} cy={q[1]} rx={52} ry={20} fill="none" stroke="#efe4cf" strokeWidth={8} opacity={b.ring * 0.75} />;
          })()}
      </g>
      <polygon points={top} fill="none" stroke="#fff" strokeOpacity={0.18} strokeWidth={2} />
      {/* the cut-away: inside the wood */}
      <rect x={x} y={y} width={w} height={CUT_H} fill={b.tone} />
      <rect x={x} y={y} width={w} height={CUT_H} fill="#000" opacity={0.28} />
      <g clipPath={`url(#${cutClip})`}>
        {Array.from({ length: 22 }, (_, i) => {
          const xx = x + ((i + 0.3) / 22) * w;
          return <line key={i} x1={xx} y1={y} x2={xx + 3} y2={y + CUT_H} stroke="#e8cfa8" strokeWidth={1.2} opacity={0.18} />;
        })}
        {PORES.map((p, i) => {
          const px = x + p.u * w;
          const pw = p.w * (w / 900 + 0.35) * 0.8;
          const depth = p.d * CUT_H * 0.92;
          const lvl = clamp01(b.fill * p.j);
          const fh = depth * lvl;
          const underGlass = b.water > 0.002 && Math.abs(p.u - b.waterU) < 0.07;
          const wd = underGlass ? depth * 0.55 * b.water : 0;
          return (
            <g key={i}>
              <rect x={px - pw / 2} y={y - 2} width={pw} height={depth + 2} rx={pw / 2} fill="#20130a" />
              {fh > 0.5 && <rect x={px - pw / 2} y={y + depth - fh} width={pw} height={fh} rx={pw / 2} fill={STAIN} />}
              {fh > 0.5 && <rect x={px - pw / 2 + 1.5} y={y + depth - fh + 2} width={pw * 0.3} height={Math.max(0, fh - 4)} rx={1} fill="#c07a44" opacity={0.35} />}
              {b.flow > 0.01 && b.flow < 0.99 && (
                <rect x={px - 1.5} y={y} width={3} height={depth * Math.min(1, b.flow * 1.6)} fill="#8a4a20" opacity={0.8 * Math.sin(b.flow * Math.PI)} />
              )}
              {wd > 0.5 && <rect x={px - pw / 2} y={y} width={pw} height={wd} rx={pw / 2} fill={WATER} opacity={0.85} />}
            </g>
          );
        })}
      </g>
      {/* a thin line of stain colour near the surface after the third coat */}
      {b.surf > 0.6 && b.fill > 0.9 && <rect x={x} y={y} width={w} height={6} fill={STAIN} opacity={(b.surf - 0.6) * 2} />}
      {/* the film that sits on top */}
      {b.film > 0.002 && (
        <g opacity={b.film}>
          <polygon
            points={`${x},${y - 12} ${x + w},${y - 12} ${x + w + SKEW},${y - DEPTH - 12} ${x + SKEW},${y - DEPTH - 12}`}
            fill="#e9f6ff"
            opacity={0.22}
            stroke="#f5fbff"
            strokeWidth={3}
          />
          <rect x={x} y={y - 12} width={w} height={12} fill="#e9f6ff" opacity={0.45} />
          <line x1={x + 20} y1={y - 9} x2={x + w * 0.6} y2={y - 9} stroke="#fff" strokeWidth={2} opacity={0.8} />
        </g>
      )}
      <rect x={x} y={y} width={w} height={CUT_H} fill="none" stroke="#000" strokeOpacity={0.3} />
    </g>
  );
}

function Brush({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(-22)`} opacity={o}>
      <rect x={-8} y={-190} width={16} height={130} rx={8} fill="#8a5a32" />
      <rect x={-34} y={-64} width={68} height={26} rx={5} fill="#c8ccd2" />
      <rect x={-36} y={-40} width={72} height={46} rx={6} fill="#3a2410" />
      <rect x={-36} y={-6} width={72} height={12} rx={5} fill={STAIN} />
    </g>
  );
}

function Glass({ x, y, o, water = 1 }: { x: number; y: number; o: number; water?: number }) {
  if (o <= 0.002) return null;
  const rx = 50;
  const ry = 18;
  const h = 150;
  return (
    <g opacity={o}>
      <ellipse cx={x} cy={y} rx={rx + 8} ry={ry + 4} fill={WATER} opacity={0.35 * water} />
      <path d={`M${x - rx},${y} L${x - rx * 1.12},${y - h} A${rx * 1.12},${ry} 0 0 0 ${x + rx * 1.12},${y - h} L${x + rx},${y} A${rx},${ry} 0 0 1 ${x - rx},${y}`} fill="#dff1ff" opacity={0.2} stroke="#eef8ff" strokeWidth={3} />
      <path d={`M${x - rx * 1.02},${y - 20} L${x - rx * 1.08},${y - h * 0.65} A${rx * 1.08},${ry} 0 0 0 ${x + rx * 1.08},${y - h * 0.65} L${x + rx * 1.02},${y - 20} A${rx},${ry} 0 0 1 ${x - rx * 1.02},${y - 20}`} fill={WATER} opacity={0.4} />
      <ellipse cx={x} cy={y - h} rx={rx * 1.12} ry={ry} fill="none" stroke="#eef8ff" strokeWidth={3} />
      <line x1={x - rx * 0.6} y1={y - 16} x2={x - rx * 0.66} y2={y - h + 14} stroke="#fff" strokeWidth={6} opacity={0.35} strokeLinecap="round" />
    </g>
  );
}

function Cloth({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(-8)`} opacity={o}>
      <path d="M-60,-30 Q-20,-46 60,-30 Q70,0 56,26 Q0,40 -56,26 Q-70,0 -60,-30 Z" fill="#d9e6f2" />
      <path d="M-40,-20 Q0,-10 40,-22 M-44,4 Q0,14 44,2" stroke="#9fb4c8" strokeWidth={3} fill="none" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: weather; dive into the wood
  const weather = ch('weather');
  up(weather, voice.on(0, 'weather') - 0.1, 0.5, 1, ease.pop);
  up(weather, voice.on(0, 'come'), 0.5, 0);
  const pFront = proj(VIEW, [6, 24, 6]);
  tl.tween(cam, { x: pFront[0], y: pFront[1], k: 7 }, { at: voice.on(0, 'come'), dur: 2.4, ease: ease.move });
  const block = ch('block');
  up(block, voice.on(0, 'surface') - 0.3, 0.9, 1, ease.move);
  const surfLbl = ch('surfLbl');
  up(surfLbl, voice.on(0, 'surface') + 0.2, 0.6);
  up(surfLbl, voice.at(3) - 0.2, 0.5, 0);
  const inside = ch('inside');
  up(inside, voice.on(0, 'argument'), 0.6);
  up(inside, voice.end(5) + 0.2, 0.5, 0);

  // line 1: coat 1
  const brush1 = ch('brush1');
  up(brush1, voice.on(1, 'goes on') - 0.2, 1.6, 1, ease.move);
  const wet = ch('wet');
  up(wet, voice.on(1, 'goes on'), 0.4);
  up(wet, voice.on(1, 'mostly'), 1.4, 0, ease.move);
  const fill = ch('fill');
  up(fill, voice.on(1, 'mostly'), 2.4, 0.45, ease.move);
  const flow1 = ch('flow1');
  up(flow1, voice.on(1, 'mostly'), 2.2, 1, ease.linear);
  const surf = ch('surf');
  up(surf, voice.on(1, 'mostly') + 0.4, 1.2, 0.35, ease.move);
  const even = ch('even');
  const coat = ch('coat');
  up(coat, voice.on(1, 'first coat'), 0.5, 1);
  const thin = ch('thin');
  up(thin, voice.on(1, 'thin'), 0.5);
  up(thin, voice.on(2, 'second') - 0.2, 0.4, 0);

  // line 2: coats 2 and 3
  const brush2 = ch('brush2');
  up(brush2, voice.on(2, 'second') - 0.3, 1.2, 1, ease.move);
  const brush3 = ch('brush3');
  up(brush3, voice.on(2, 'third') - 0.3, 1.2, 1, ease.move);
  up(coat, voice.on(2, 'second'), 0.3, 2, ease.linear);
  up(coat, voice.on(2, 'third'), 0.3, 3, ease.linear);
  const wet2 = ch('wet2');
  up(wet2, voice.on(2, 'second') - 0.2, 0.3);
  up(wet2, voice.on(2, 'third') - 0.4, 0.4, 0);
  const wet3 = ch('wet3');
  up(wet3, voice.on(2, 'third') - 0.2, 0.3);
  up(wet3, voice.on(2, 'less'), 1.6, 0, ease.move);
  tl.tween(fill, 0.75, { at: voice.on(2, 'second') + 0.5, dur: 1.6, ease: ease.move });
  tl.tween(fill, 1, { at: voice.on(2, 'less'), dur: 3.2, ease: ease.move });
  const flow2 = ch('flow2');
  up(flow2, voice.on(2, 'second') + 0.4, 1.8, 1, ease.linear);
  tl.tween(surf, 0.65, { at: voice.on(2, 'second') + 0.8, dur: 1.2, ease: ease.move });
  tl.tween(surf, 1, { at: voice.on(2, 'stays'), dur: 1.6, ease: ease.move });
  up(even, voice.on(2, 'stays'), 1.2, 0.5, ease.move);
  up(even, voice.on(2, 'evens'), 1.0, 1, ease.move);
  const evenLbl = ch('evenLbl');
  up(evenLbl, voice.on(2, 'evens'), 0.5);
  up(evenLbl, voice.end(2) + 0.3, 0.5, 0);
  const coatOut = ch('coatOut');
  up(coatOut, voice.end(3) + 0.3, 0.5);

  // line 3: colour, not armour; a ring
  const armour = ch('armour');
  up(armour, voice.on(3, 'stain'), 0.6);
  up(armour, voice.end(3) + 0.3, 0.5, 0);
  const glass = ch('glass');
  up(glass, voice.on(3, 'wet glass') - 0.2, 0.8, 1, ease.move);
  const water = ch('water');
  up(water, voice.on(3, 'water into'), 2.2, 1, ease.move);
  const lift = ch('lift');
  up(lift, voice.on(3, 'leaving') - 0.2, 0.8, 1, ease.move);
  const ring = ch('ring');
  up(ring, voice.on(3, 'leaving'), 0.6);
  const wipe = ch('wipe');
  up(wipe, voice.after(3, 'ring') + 0.1, 1.1, 1, ease.move);
  const ringLbl = ch('ringLbl');
  up(ringLbl, voice.on(3, 'ring'), 0.5);
  up(ringLbl, voice.end(3) + 0.3, 0.5, 0);

  // line 4: Varathane on the bar top only
  const two = ch('two');
  up(two, voice.on(4, 'bar top') - 0.3, 1.2, 1, ease.move);
  const sidesLbl = ch('sidesLbl');
  up(sidesLbl, voice.on(4, 'sides'), 0.5);
  const brushV = ch('brushV');
  up(brushV, voice.on(4, 'coat of') - 0.2, 1.4, 1, ease.move);
  const film = ch('film');
  up(film, voice.on(4, 'cures'), 1.0, 1, ease.move);
  const onTop = ch('onTop');
  up(onTop, voice.on(4, 'sits on top'), 0.5);
  up(onTop, voice.end(4) + 0.3, 0.5, 0);
  const washable = ch('washable');
  up(washable, voice.on(4, 'washable'), 0.5);
  up(washable, voice.end(4) + 0.3, 0.5, 0);

  // line 5: the same spill beads and wipes clean
  const glass2 = ch('glass2');
  up(glass2, voice.on(5, 'same spill') - 0.3, 0.8, 1, ease.move);
  const bead = ch('bead');
  up(bead, voice.on(5, 'nowhere'), 0.8, 1, ease.move);
  const lift2 = ch('lift2');
  up(lift2, voice.on(5, 'nowhere') + 0.2, 0.8, 1, ease.move);
  const beadsLbl = ch('beadsLbl');
  up(beadsLbl, voice.on(5, 'beads'), 0.5, 1, ease.pop);
  const wipe2 = ch('wipe2');
  up(wipe2, voice.on(5, 'leaves') - 0.2, 1.2, 1, ease.move);
  const clean = ch('clean');
  up(clean, voice.on(5, 'cloth'), 0.5);
  const ringStays = ch('ringStays');
  up(ringStays, voice.on(5, 'whole reason'), 0.5);
  const l5Out = ch('l5Out');
  up(l5Out, voice.end(5) + 0.2, 0.5);

  // line 6: pull back; the lawn
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6), dur: 2.2, ease: ease.move });
  tl.tween(block, 0, { at: voice.at(6), dur: 0.8, ease: ease.move });
  const lawnLbl = ch('lawnLbl');
  up(lawnLbl, voice.on(6, 'lawn'), 0.5);
  up(lawnLbl, voice.end(6) + 0.3, 0.5, 0);
  const sink = ch('sink');
  up(sink, voice.on(6, 'sinks'), 0.8, 1, ease.move);
  const rock = ch('rock');
  up(rock, voice.on(6, 'rocks'), 0.4);
  up(rock, voice.end(6) + 0.3, 0.6, 0);
  const wick = ch('wick');
  up(wick, voice.on(6, 'wicks'), 2.2, 1, ease.move);

  // line 7: sod out, ground levelled, stones down
  const barUp = ch('barUp');
  up(barUp, voice.on(7, 'sod') - 0.2, 0.9, 1, ease.move);
  tl.tween(sink, 0, { at: voice.on(7, 'sod') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(wick, 0, { at: voice.on(7, 'sod'), dur: 0.9, ease: ease.move });
  const sod = ch('sod');
  up(sod, voice.on(7, 'sod'), 1.0, 1, ease.move);
  const level = ch('level');
  up(level, voice.on(7, 'ground'), 1.2, 1, ease.move);
  const stones = ch('stones');
  up(stones, voice.on(7, 'patio stones'), 1.6, 1, ease.linear);
  tl.tween(barUp, 0, { at: voice.on(7, 'bar will') - 0.1, dur: 0.9, ease: ease.move });
  const dry = ch('dry');
  up(dry, voice.on(7, 'dry'), 0.5, 1, ease.pop);
  const flat = ch('flat');
  up(flat, voice.on(7, 'flat'), 0.5, 1, ease.pop);
  const firm = ch('firm');
  up(firm, voice.on(7, 'firm'), 0.5, 1, ease.pop);
  const l7Out = ch('l7Out');
  up(l7Out, voice.end(7) + 0.3, 0.5);

  // line 8: stools, a bottle opener: project → bar
  const stools = ch('stools');
  up(stools, voice.on(8, 'two bar') - 0.1, 2.1, 1, ease.move);
  const opener = ch('opener');
  up(opener, voice.on(8, 'bottle') - 0.1, 0.6, 1, ease.pop);
  const cap = ch('cap');
  up(cap, voice.on(8, 'front') - 0.2, 0.9, 1, ease.linear);
  const project = ch('project');
  up(project, voice.on(8, 'project') - 0.1, 0.5);
  const barWord = ch('barWord');
  up(barWord, voice.on(8, 'bar.'), 0.5, 1, ease.pop);
  const l8Out = ch('l8Out');
  up(l8Out, voice.end(8) + 0.4, 0.5);

  // line 9: upkeep; epoxy yellows; UV topcoat
  const strip = ch('strip');
  up(strip, voice.on(9, 'subscription'), 1.0, 1, ease.draw);
  const recoat = ch('recoat');
  up(recoat, voice.on(9, 'Look it'), 1.8, 1, ease.linear);
  const recoatLbl = ch('recoatLbl');
  up(recoatLbl, voice.on(9, 'Look it'), 0.5);
  const epoxy = ch('epoxy');
  up(epoxy, voice.on(9, 'epoxy'), 0.9, 1, ease.move);
  const sun = ch('sun');
  up(sun, voice.on(9, 'in the sun') - 0.1, 1.8, 1, ease.move);
  const yellow = ch('yellow');
  up(yellow, voice.on(9, 'yellows') - 0.2, 1.0, 1, ease.move);
  const uv = ch('uv');
  up(uv, voice.on(9, 'topcoat') - 0.3, 0.9, 1, ease.move);
  tl.tween(yellow, 0, { at: voice.on(9, 'topcoat') + 0.2, dur: 0.8, ease: ease.move });
  const years = ch('years');
  up(years, voice.on(9, 'one to three'), 0.5);
  const l9Out = ch('l9Out');
  up(l9Out, voice.end(9) + 0.3, 0.5);

  // line 10: the recap
  const r1 = ch('r1');
  up(r1, voice.on(10, 'three pallets'), 0.5);
  const r2 = ch('r2');
  up(r2, voice.on(10, 'one shelf'), 0.5);
  const r3 = ch('r3');
  up(r3, voice.on(10, 'one bought'), 0.5);
  const r4 = ch('r4');
  up(r4, voice.on(10, 'three coats'), 0.5);
  const hiOut = ch('hiOut');
  up(hiOut, voice.on(10, 'next') - 0.2, 0.6);
  const next = ch('next');
  up(next, voice.on(10, 'joinery') - 0.1, 0.8, 1, ease.draw);

  return {
    tl, life, cam, weather, block, surfLbl, inside, brush1, wet, fill, flow1, surf, even, coat, thin, brush2, brush3,
    wet2, wet3, flow2, evenLbl, coatOut, armour, glass, water, lift, ring, wipe, ringLbl, two, sidesLbl, brushV, film,
    onTop, washable, glass2, bead, lift2, beadsLbl, wipe2, clean, ringStays, l5Out, lawnLbl, sink, rock, wick, barUp,
    sod, level, stones, dry, flat, firm, l7Out, stools, opener, cap, project, barWord, l8Out, strip, recoat, recoatLbl,
    epoxy, sun, yellow, uv, years, l9Out, r1, r2, r3, r4, hiOut, next,
  };
}
const scene = buildScene();

const SIDE_TOP = (side: number): V3 => [side * 26.5 - 4.75, 40, -21];
const pts = (vs: V3[], v: View) => vs.map((p) => proj(v, p)).map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

function plankBox(key: string, o: V3, size: V3, tone = '#e6c993'): Face[] {
  const top = (w: number, h: number) => <Plank w={w} h={h} tone={tone} seed={key.length * 7} />;
  const edge = (w: number, h: number) => <rect width={w} height={h} fill="#c9a46a" />;
  return boxFaces({ key, o, size, topNear: 14, draw: { top, bottom: top, front: edge, back: edge, left: edge, right: edge } });
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const blockO = s.get(S.block);
  const camS = s.get(S.cam);

  // ---------------- the bar (3D) ----------------
  const stained = blockO > 0.5 || s.get(S.l5Out) > 0.5;
  const barUp = s.get(S.barUp);
  const dy = barUp * 18;
  const lift = (f: Face[]): Face[] => f.map((x) => ({ ...x, o: [x.o[0], x.o[1] + dy, x.o[2]] as V3 }));
  const front = stained ? STAINED_FRONT : undefined;
  const faces: Face[] = lift([
    ...frontPallet(ID, 90, 1, front),
    ...[-1, 1].flatMap((side) => wingFaces(ID, { key: `w${side}`, side, a: 0, b: 24, rawB: true, psi: 180 * side, tone: stained ? STAINED_SIDE : undefined })),
    ...shelfFaces(0, 1, 0),
    ...plankBox('stL', SIDE_TOP(-1), [9.5, 1.25, 17.5]),
    ...plankBox('stR', SIDE_TOP(1), [9.5, 1.25, 17.5]),
  ]);
  const view = VIEW;
  const P = (x: number, y: number, z: number) => proj(view, [x, y, z]);

  // lawn, sod, levelled ground, stones
  const sod = s.get(S.sod);
  const level = s.get(S.level);
  const stones = s.get(S.stones);
  const floor = pts(
    [
      [-260, 0, -260],
      [260, 0, -260],
      [260, 0, 140],
      [-260, 0, 140],
    ],
    view,
  );
  const pad = { x0: -46, x1: 46, z0: -32, z1: 22 };
  const padPoly = pts(
    [
      [pad.x0, 0, pad.z0],
      [pad.x1, 0, pad.z0],
      [pad.x1, 0, pad.z1],
      [pad.x0, 0, pad.z1],
    ],
    view,
  );
  const tiles: { poly: string; i: number }[] = [];
  const TW = 92 / 6;
  const TD = 54 / 4;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      const x0 = pad.x0 + c * TW + 0.5;
      const z0 = pad.z1 - (r + 1) * TD + 0.5;
      tiles.push({
        poly: pts(
          [
            [x0, 0.3, z0],
            [x0 + TW - 1, 0.3, z0],
            [x0 + TW - 1, 0.3, z0 + TD - 1],
            [x0, 0.3, z0 + TD - 1],
          ],
          view,
        ),
        i: r * 6 + c,
      });
    }

  const sink = s.get(S.sink);
  const rock = s.get(S.rock);
  const base = P(-29.5, 0, 6);
  const tiltDeg = sink * 3.2 + rock * Math.sin(life * 4.2) * 1.8;
  const wick = s.get(S.wick);

  // stools, opener
  const stoolsP = s.get(S.stools);
  const opener = s.get(S.opener);
  const cap = s.get(S.cap);

  // epoxy and sun
  const epoxy = s.get(S.epoxy) * (1 - s.get(S.l9Out));
  const yellow = s.get(S.yellow);
  const uv = s.get(S.uv) * (1 - s.get(S.l9Out));
  const shelfTop = pts(
    [
      [-32.5, 41.4, -3.5],
      [32.5, 41.4, -3.5],
      [32.5, 41.4, 14],
      [-32.5, 41.4, 14],
    ],
    view,
  );

  // recap highlights
  const hiOut = s.get(S.hiOut);
  const r1 = s.get(S.r1);
  const r2 = s.get(S.r2);
  const r3 = s.get(S.r3);
  const r4 = s.get(S.r4);

  // ---------------- the wood block ----------------
  const two = s.get(S.two);
  const coatV = s.get(S.coat);
  const brush1 = s.get(S.brush1);
  const brush2 = s.get(S.brush2);
  const brush3 = s.get(S.brush3);
  const wet = s.get(S.wet);
  const wet2 = s.get(S.wet2);
  const wet3 = s.get(S.wet3);
  const brushU = brush3 > 0.001 ? brush3 : brush2 > 0.001 ? brush2 : brush1;
  const flow = Math.max(s.get(S.flow1) < 0.999 ? s.get(S.flow1) : 0, s.get(S.flow2) < 0.999 ? s.get(S.flow2) : 0);
  const glassP = s.get(S.glass);
  const liftP = s.get(S.lift);
  const wipe = s.get(S.wipe);
  const A: BlockLook = {
    bid: 'a',
    x: lerp(170, 100, two),
    w: lerp(900, 500, two),
    y: 330,
    tone: BARE,
    fill: s.get(S.fill),
    surf: s.get(S.surf),
    even: s.get(S.even),
    flow,
    brushU,
    wet: Math.max(wet, wet2, wet3),
    water: s.get(S.water),
    waterU: 0.62,
    film: 0,
    ring: s.get(S.ring),
    ringU: 0.62,
    o: blockO,
  };
  const B: BlockLook = {
    bid: 'b',
    x: lerp(760, 690, two),
    w: 500,
    y: 330,
    tone: WOOD_TOP,
    fill: 0,
    surf: 0,
    even: 1,
    flow: 0,
    brushU: s.get(S.brushV),
    wet: s.get(S.brushV) > 0.001 && s.get(S.film) < 0.6 ? 0 : 0,
    water: 0,
    waterU: 0.55,
    film: s.get(S.film),
    ring: 0,
    ringU: 0.55,
    o: blockO * smooth(two * 1.5),
  };
  const topPt = (b: BlockLook, u: number, v: number): [number, number] => [b.x + u * b.w + v * SKEW, b.y - v * DEPTH];
  const brushPt = (b: BlockLook, u: number) => topPt(b, u, 0.5);

  return (
    <g>
      <WoodDefs id={ID} />
      <defs>
        <radialGradient id={`${ID}-lawn`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#355a2c" stopOpacity={0.75} />
          <stop offset="1" stopColor="#355a2c" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${ID}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe08a" stopOpacity={0.9} />
          <stop offset="0.4" stopColor="#ffd060" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffd060" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={640} cy={330} rx={620} ry={340} fill={`url(#${ID}-pool)`} />

      {/* ================= the bar, on its ground ================= */}
      <g opacity={1 - smooth(span(blockO, 0.4, 1))}>
        <Camera {...camS}>
          <polygon points={floor} fill={`url(#${ID}-lawn)`} />
          {GRASS.map((g, i) => {
            const inPad = g.x > pad.x0 && g.x < pad.x1 && g.z > pad.z0 && g.z < pad.z1;
            const o = inPad ? 1 - sod : 1;
            if (o <= 0.01) return null;
            const q = P(g.x, 0, g.z);
            return (
              <path
                key={i}
                d={`M${q[0]},${q[1]} l${g.l * 3},${-g.h * 4} M${q[0] + 3},${q[1]} l${g.l * 2 + 2},${-g.h * 3.2}`}
                stroke="#5f9a4c"
                strokeWidth={2}
                opacity={0.7 * o}
                strokeLinecap="round"
              />
            );
          })}
          {sod > 0.002 && (
            <polygon points={padPoly} fill="#4a3320" opacity={smooth(sod)} stroke={level > 0.5 ? '#8a6a48' : 'none'} strokeWidth={2} />
          )}
          {level > 0.002 && level < 0.999 && (
            (() => {
              const a = P(lerp(pad.x0, pad.x1, level), 0, pad.z0);
              const b = P(lerp(pad.x0, pad.x1, level), 0, pad.z1);
              return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#d8b98a" strokeWidth={6} strokeLinecap="round" />;
            })()
          )}
          {level > 0.002 && <polygon points={padPoly} fill="#7a5c3c" opacity={smooth(level) * 0.6} />}
          {tiles.map((t) => {
            const p = stag(stones, t.i, 24, 3);
            if (p <= 0.002) return null;
            return <polygon key={t.i} points={t.poly} fill="#8d8a84" stroke="#bdb8ae" strokeWidth={2} opacity={p} />;
          })}
          <g transform={`rotate(${tiltDeg} ${base[0]} ${base[1]}) translate(0 ${sink * 10})`}>
            <Solids view={view} faces={faces} />
            {/* water wicking up the feet */}
            {wick > 0.002 &&
              [-21, -12, -4, 5, 13, 21].map((x, i) => {
                const h = wick * (9 + (i % 3) * 3);
                const a = P(x, 0, 6.2);
                const b = P(x + 0.6, h, 6.2);
                return <path key={i} d={`M${a[0]},${a[1]} Q${a[0] + 6},${(a[1] + b[1]) / 2} ${b[0]},${b[1]}`} stroke={WATER} strokeWidth={4} fill="none" opacity={0.85} strokeLinecap="round" />;
              })}
            {wick > 0.002 &&
              [-1, 1].map((side) => {
                const a = P(side * 29.6, 0, 0);
                const b = P(side * 29.6, wick * 11, -2);
                return <line key={side} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={WATER} strokeWidth={4} opacity={0.8} strokeLinecap="round" />;
              })}
            {/* epoxy, yellowing, the UV topcoat */}
            {epoxy > 0.002 && (
              <g>
                <polygon points={shelfTop} fill={yellow > 0.01 ? '#e8c24a' : '#eaf6ff'} opacity={0.2 + 0.25 * yellow} />
                <polygon points={shelfTop} fill="#eaf6ff" opacity={0.25 * epoxy * (1 - yellow)} stroke="#fff" strokeWidth={3} strokeOpacity={0.7 * epoxy} />
              </g>
            )}
            {uv > 0.002 && <polygon points={shelfTop} fill="none" stroke="#b9e3ff" strokeWidth={6} opacity={uv} />}
            {/* recap highlights */}
            {r1 > 0.002 && hiOut < 0.999 && (
              <g opacity={r1 * (1 - hiOut)}>
                {(() => {
                  const q = P(0, 18, 6.2);
                  return <ellipse cx={q[0]} cy={q[1]} rx={200} ry={90} fill={AMBER_TEXT} opacity={0.14} />;
                })()}
              </g>
            )}
            {r2 > 0.002 && hiOut < 0.999 && <polygon points={shelfTop} fill={AMBER_TEXT} opacity={0.3 * r2 * (1 - hiOut)} />}
            {r3 > 0.002 &&
              hiOut < 0.999 &&
              [-1, 1].map((side) => {
                const o = SIDE_TOP(side);
                return (
                  <polygon
                    key={side}
                    points={pts(
                      [
                        [o[0], 41.4, o[2]],
                        [o[0] + 9.5, 41.4, o[2]],
                        [o[0] + 9.5, 41.4, o[2] + 17.5],
                        [o[0], 41.4, o[2] + 17.5],
                      ],
                      view,
                    )}
                    fill={AMBER_TEXT}
                    opacity={0.45 * r3 * (1 - hiOut)}
                  />
                );
              })}
            {/* bottle opener on the front */}
            {opener > 0.002 &&
              (() => {
                const q = P(5, 27, 6.3);
                return (
                  <g opacity={smooth(opener * 2)}>
                    <rect x={q[0] - 12} y={q[1] - 30 * opener} width={24} height={44} rx={6} fill="#c9ced6" stroke="#fff" strokeWidth={2} />
                    <rect x={q[0] - 6} y={q[1] - 30 * opener + 10} width={12} height={10} rx={3} fill="#3a3f48" />
                    {cap > 0.01 && cap < 0.99 && (
                      <circle cx={q[0] + 60 * cap} cy={q[1] - 40 - 120 * cap + 160 * cap * cap} r={9} fill="#e0b043" stroke="#fff" strokeWidth={2} opacity={1 - cap * 0.5} />
                    )}
                  </g>
                );
              })()}
          </g>
          {/* stools tucked under the overhang */}
          {stoolsP > 0.002 &&
            [-1, 1].map((side) => {
              const e = clamp01(stoolsP * 1.15 - (side > 0 ? 0.15 : 0));
              const x = side * lerp(80, 13, smooth(e));
              const z = lerp(40, 15, smooth(span(e, 0.5, 1)));
              const q = P(x, 0, z);
              return <Stool key={side} x={q[0]} y={q[1]} k={view.k} seat={29} o={smooth(e * 3)} />;
            })}
        </Camera>
      </g>

      <Motes t={life} o={0.6} />

      {/* ================= the wood, close up ================= */}
      {blockO > 0.002 && (
        <g>
          <Block {...A} />
          <Block {...B} />
          {/* brush passes */}
          {[brush1, brush2, brush3].map((p, i) =>
            p > 0.002 && p < 0.999 ? (
              (() => {
                const q = brushPt(A, p);
                return <Brush key={i} x={q[0]} y={q[1]} o={smooth(Math.min(p, 1 - p) * 8)} />;
              })()
            ) : null,
          )}
          {(() => {
            const p = s.get(S.brushV);
            if (p <= 0.002 || p >= 0.999) return null;
            const q = brushPt(B, p);
            return (
              <g>
                <polygon
                  points={[topPt(B, 0, 0.15), topPt(B, p, 0.15), topPt(B, p, 0.85), topPt(B, 0, 0.85)].map((a) => a.join(',')).join(' ')}
                  fill="#eef8ff"
                  opacity={0.35}
                />
                <Brush x={q[0]} y={q[1]} o={smooth(Math.min(p, 1 - p) * 8)} />
              </g>
            );
          })()}
          {/* glass on the stained board */}
          {glassP > 0.002 &&
            (() => {
              const q = topPt(A, 0.62, 0.45);
              return <Glass x={q[0]} y={q[1] - liftP * 160 - (1 - glassP) * 120} o={smooth(glassP * 2) * (1 - smooth(span(liftP, 0.4, 1)))} />;
            })()}
          {wipe > 0.002 && wipe < 0.999 && (() => {
            const q = topPt(A, lerp(0.4, 0.85, wipe), 0.45);
            return <Cloth x={q[0]} y={q[1] + Math.sin(wipe * 18) * 6} o={smooth(Math.min(wipe, 1 - wipe) * 6)} />;
          })()}
          {/* the same spill on the varnished board */}
          {(() => {
            const g2 = s.get(S.glass2);
            const l2 = s.get(S.lift2);
            const bd = s.get(S.bead);
            const w2 = s.get(S.wipe2);
            const q = topPt(B, 0.55, 0.45);
            const beadO = bd * (1 - smooth(span(w2, 0.4, 0.6)));
            return (
              <g>
                {beadO > 0.002 && (
                  <g opacity={beadO}>
                    <ellipse cx={q[0]} cy={q[1] - 22} rx={lerp(56, 40, bd)} ry={lerp(10, 22, bd)} fill={WATER} opacity={0.85} />
                    <ellipse cx={q[0] - 12} cy={q[1] - 32} rx={12} ry={6} fill="#fff" opacity={0.75} />
                  </g>
                )}
                <Glass x={q[0]} y={q[1] - 12 - l2 * 170 - (1 - g2) * 120} o={smooth(g2 * 2) * (1 - smooth(span(l2, 0.4, 1)))} water={1 - l2} />
                {w2 > 0.002 && w2 < 0.999 && <Cloth x={lerp(q[0] - 160, q[0] + 160, w2)} y={q[1] - 20} o={smooth(Math.min(w2, 1 - w2) * 6)} />}
                {s.get(S.clean) > 0.01 && (
                  <g opacity={s.get(S.clean) * (1 - s.get(S.l5Out))} stroke="#fff" strokeWidth={4} strokeLinecap="round">
                    <line x1={q[0] - 14} y1={q[1] - 30} x2={q[0] + 14} y2={q[1] - 30} />
                    <line x1={q[0]} y1={q[1] - 44} x2={q[0]} y2={q[1] - 16} />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ================= labels ================= */}
      <Txt x={640} y={110} size={110} weight={800} color="#cfe6ff" o={s.get(S.weather)}>
        Weather
      </Txt>
      <Txt x={640} y={98} size={34} color="#efe3c8" o={s.get(S.surfLbl) * blockO}>
        the surface of the wood
      </Txt>
      <Txt x={A.x + A.w - 14} y={A.y + CUT_H - 26} size={28} anchor="end" color="#efe3c8" o={s.get(S.inside) * blockO}>
        inside the wood
      </Txt>
      {(() => {
        const c = s.get(S.coat);
        const o = smooth(clamp01(c * 2)) * (1 - s.get(S.coatOut)) * blockO;
        if (o <= 0.002) return null;
        const n = c < 1.5 ? 1 : c < 2.5 ? 2 : 3;
        return (
          <g opacity={o}>
            <Txt x={230} y={160} size={52} weight={800} color={AMBER_TEXT}>{`Coat ${n}`}</Txt>
            {[1, 2, 3].map((i) => (
              <circle key={i} cx={176 + (i - 1) * 54} cy={210} r={13} fill={i <= n ? AMBER_TEXT : 'none'} stroke={AMBER_TEXT} strokeWidth={3} />
            ))}
          </g>
        );
      })()}
      <Txt x={1030} y={160} size={36} weight={700} color="#e8c6b8" o={s.get(S.thin) * blockO}>
        thin and uneven
      </Txt>
      <Txt x={1030} y={160} size={38} weight={800} color={KEEP} o={s.get(S.evenLbl) * blockO}>
        even colour
      </Txt>
      <Txt x={640} y={98} size={44} weight={800} color={AMBER_TEXT} o={s.get(S.armour) * blockO}>
        Plain stain is colour, not armour
      </Txt>
      {(() => {
        const o = s.get(S.ringLbl) * blockO;
        const q = topPt(A, 0.62, 0.45);
        return (
          <Txt x={q[0] + 60} y={q[1] - 120} size={32} anchor="start" o={o}>
            a ring in the grain
          </Txt>
        );
      })()}
      {(() => {
        const o = s.get(S.sidesLbl) * (1 - s.get(S.l5Out)) * blockO;
        if (o <= 0.002) return null;
        const rs = s.get(S.ringStays);
        return (
          <g opacity={o}>
            <Txt x={A.x + A.w / 2 + 30} y={130} size={36} weight={700}>Sides: stain only</Txt>
            <Txt x={A.x + A.w / 2 + 30} y={172} size={32} color="#e8c6b8" o={rs}>ring stays</Txt>
            <Txt x={B.x + B.w / 2 + 30} y={130} size={36} weight={700} color="#d8efff">Bar top: Varathane</Txt>
          </g>
        );
      })()}
      <Txt x={B.x + B.w / 2 + 30} y={172} size={32} color="#d8efff" o={s.get(S.onTop) * blockO}>
        a film on top of the wood
      </Txt>
      <Txt x={B.x + B.w - 14} y={A.y + CUT_H - 26} size={28} anchor="end" color="#efe3c8" o={s.get(S.onTop) * (1 - s.get(S.washable)) * blockO}>
        empty pores
      </Txt>
      <Txt x={B.x + B.w / 2 + 30} y={B.y + CUT_H + 30 > 500 ? 470 : B.y + CUT_H + 30} size={30} color="#d8efff" o={s.get(S.washable) * blockO}>
        washable
      </Txt>
      {(() => {
        const q = topPt(B, 0.55, 0.45);
        const o = (1 - s.get(S.l5Out)) * blockO;
        return (
          <g opacity={o}>
            <Txt x={q[0]} y={q[1] - 90} size={36} weight={800} color={WATER} o={s.get(S.beadsLbl) * (1 - s.get(S.clean))}>
              beads up
            </Txt>
            <Txt x={q[0]} y={q[1] - 90} size={36} weight={800} color={KEEP} o={s.get(S.clean)}>
              wipes clean
            </Txt>
          </g>
        );
      })()}

      <g opacity={1 - blockO}>
        <Txt x={1060} y={150} size={34} o={s.get(S.lawnLbl)}>Lawn:</Txt>
        <Txt x={1060} y={192} size={34} color="#e8c6b8" o={s.get(S.lawnLbl)}>soft, uneven, wet</Txt>
        {(() => {
          const o = 1 - s.get(S.l7Out);
          const items: [string, number][] = [
            ['Dry', s.get(S.dry)],
            ['Flat', s.get(S.flat)],
            ['Firm', s.get(S.firm)],
          ];
          return (
            <g opacity={o}>
              {items.map(([w, p], i) => (
                <g key={w}>
                  <Txt x={1080} y={150 + i * 74} size={56} weight={800} anchor="start" o={p}>{w}</Txt>
                  <Tick x={1050} y={150 + i * 74} s={1.3} p={p} />
                </g>
              ))}
            </g>
          );
        })()}
        {(() => {
          const pj = s.get(S.project);
          const bw = s.get(S.barWord);
          const o = 1 - s.get(S.l8Out);
          return (
            <g opacity={o}>
              <Txt x={1000} y={170} size={44} weight={700} color="#cfc4b6" o={pj}>project</Txt>
              {bw > 0.01 && <line x1={930} y1={172} x2={lerp(930, 1070, bw)} y2={172} stroke={REJECT} strokeWidth={5} opacity={pj} />}
              <Txt x={1000} y={240} size={72} weight={800} color={AMBER_TEXT} o={bw}>bar</Txt>
            </g>
          );
        })()}
        {/* the calendar strip: recoat regularly */}
        {(() => {
          const st = s.get(S.strip);
          const o = 1 - s.get(S.l9Out);
          if (st <= 0.002 || o <= 0.002) return null;
          const x0 = 170;
          const x1 = 1110;
          const y = 78;
          const rc = s.get(S.recoat);
          const n = 8;
          return (
            <g opacity={o}>
              <line x1={x0} y1={y} x2={lerp(x0, x1, st)} y2={y} stroke="#cfc4b6" strokeWidth={4} strokeLinecap="round" />
              {Array.from({ length: 25 }, (_, i) => {
                const x = x0 + (i / 24) * (x1 - x0);
                if (x > lerp(x0, x1, st)) return null;
                return <line key={i} x1={x} y1={y - 8} x2={x} y2={y + 8} stroke="#cfc4b6" strokeWidth={2} opacity={0.6} />;
              })}
              {Array.from({ length: n }, (_, i) => {
                const p = clamp01(rc * n - i);
                if (p <= 0.01) return null;
                const x = x0 + ((i + 0.5) / n) * (x1 - x0);
                return <rect key={i} x={x - 18} y={y - 14} width={36} height={28} rx={8} fill={STAIN} stroke={AMBER_TEXT} strokeWidth={3} opacity={p} />;
              })}
              <Txt x={180} y={130} size={34} anchor="start" o={s.get(S.recoatLbl)}>Look it over each year, recoat</Txt>
            </g>
          );
        })()}
        {(() => {
          const sp = s.get(S.sun);
          const o = 1 - s.get(S.l9Out);
          if (sp <= 0.002 || o <= 0.002) return null;
          const a = lerp(Math.PI * 0.95, Math.PI * 0.42, sp);
          const cx = 640 + Math.cos(a) * 520;
          const cy = 460 - Math.sin(a) * 300;
          return (
            <g opacity={o * smooth(sp * 4)}>
              <circle cx={cx} cy={cy} r={90} fill={`url(#${ID}-sun)`} />
              <circle cx={cx} cy={cy} r={30} fill="#ffe08a" />
            </g>
          );
        })()}
        {(() => {
          const o = 1 - s.get(S.l9Out);
          const ep = s.get(S.epoxy);
          if (ep <= 0.002 || o <= 0.002) return null;
          return (
            <g opacity={o}>
              <Txt x={1060} y={220} size={34} color="#efd77a" o={smooth(span(s.get(S.yellow), 0.2, 0.8)) + (s.get(S.uv) > 0.5 ? 1 : 0)}>
                Epoxy yellows in sun
              </Txt>
              <Txt x={1060} y={290} size={34} color="#b9e3ff" o={s.get(S.uv)}>epoxy: UV topcoat</Txt>
              <Txt x={1060} y={336} size={40} weight={800} color="#b9e3ff" o={s.get(S.years)}>every 1 to 3 years</Txt>
            </g>
          );
        })()}
        {/* the topcoat interval stays while the recap runs */}
        {(() => {
          const o = s.get(S.l9Out) * s.get(S.years);
          if (o <= 0.002) return null;
          return (
            <g opacity={o}>
              <Txt x={210} y={110} size={28} color="#b9e3ff">on epoxy, a UV topcoat</Txt>
              <Txt x={210} y={146} size={30} weight={700} color="#b9e3ff">every 1 to 3 years</Txt>
            </g>
          );
        })()}
        {/* the recap list */}
        {(() => {
          const items: [string, number][] = [
            ['3 pallets', r1],
            ['1 shelf', r2],
            ['1 bought board', r3],
            ['3 coats of stain', r4],
          ];
          return (
            <g>
              {items.map(([w, p], i) => (
                <Txt key={w} x={1210} y={140 + i * 58} size={40} weight={800} anchor="end" color={i === 3 ? AMBER_TEXT : '#f3ece2'} o={p}>
                  {w}
                </Txt>
              ))}
              {(() => {
                const n = s.get(S.next);
                if (n <= 0.002) return null;
                const x0 = 840;
                const x1 = 1240;
                return (
                  <g>
                    <line x1={x0} y1={430} x2={lerp(x0, x1, n)} y2={430} stroke="#cfc4b6" strokeWidth={4} strokeDasharray="4 10" strokeLinecap="round" />
                    <Txt x={1030} y={395} size={32} color="#cfc4b6" o={smooth(span(n, 0.4, 1))}>
                      next: joinery →
                    </Txt>
                  </g>
                );
              })()}
            </g>
          );
        })()}
      </g>
    </g>
  );
}


export const vizScene = () => scene;
