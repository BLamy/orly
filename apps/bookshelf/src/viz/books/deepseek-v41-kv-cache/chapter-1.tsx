// A Token to Remember, chapter 1: token 143 fills a 128-slot amber window ring, overwrites slot 15, and gains an
// indigo global-memory strip that reaches back past the ring.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  Bead,
  CastDefs,
  Entry,
  Glow,
  INDIGO,
  INDIGO_LIT,
  INK,
  Label,
  PINK,
  PINK_LIT,
  Query,
  Ring,
  SOFT,
  StageLight,
  Tray,
  TOKEN_LIT,
  TROUBLE,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  slotPoint,
  smooth,
  vis,
  wave,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'deepseek-v41-kv-cache-1';

// ── the real ring arithmetic: W = 128 slots, slot = position % 128 ──
const W = 128;
const OUR = 143;
const OUR_SLOT = OUR % W; // 15
/** the position that ends up in each slot just before 143 arrives (15 … 142) */
const holderOf = (slot: number) => (slot < OUR_SLOT ? slot + W : slot);

// tape: positions laid left to right
const TY = 320;
const tx = (p: number) => 70 + p * 4.9;

// global memory: one entry per completed pair of tokens, 0 … 71 kept, 72 … 75 not yet written
const ENTRIES = 76;
const KEPT = 72;
const PICKS = [4, 9, 15, 22]; // an example
const SOURCE_LAYERS_SHARE = [2, 3, 4, 5, 6, 7];

// the 40-layer ruler
const LAYERS = 40;
const lx = (i: number) => 380 + i * 20;
const CELL_W = 16;

interface RingPos {
  x: number;
  y: number;
  r: number;
}
interface StripPos {
  x0: number;
  y: number;
  p: number;
  s: number;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', { x: 800, y: 330, k: 1.42 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(2, 'Nearby') - 0.1, dur: 1.6, ease: ease.move });

  // line 0: the token arrives and leaves a memory
  const beadIn = tl.channel('beadIn', 0);
  tl.tween(beadIn, 1, { at: voice.on(0, 'Follow'), dur: 1.3, ease: ease.move });
  const ourLbl = vis(tl, 'ourLbl', voice.on(0, 'token'), voice.at(1) - 0.1);
  const mem = vis(tl, 'mem', voice.on(0, 'leaves'), voice.end(0) + 0.15);
  const later = tl.channel('later', 0);
  tl.tween(later, 1, { at: voice.on(0, 'later'), dur: 0.9, ease: ease.draw });
  tl.tween(later, 0, { at: voice.end(0) + 0.15, dur: 0.5, ease: ease.move });

  // line 1: the layer builds its own query
  const slab = vis(tl, 'slab', voice.on(1, 'Each'), voice.end(1) + 0.1, 0.6, 0.6);
  const q = vis(tl, 'q', voice.on(1, 'asks'), voice.end(5) + 0.25, 0.5, 0.6);
  const ask = tl.channel('ask', 1);
  tl.tween(ask, 0, { at: voice.on(5, 'reads#2'), dur: 0.4, ease: ease.move });
  const qMove = tl.channel('qMove', 0);
  tl.tween(qMove, 1, { at: voice.on(1, 'built'), dur: 1.4, ease: ease.move });
  const hidden = vis(tl, 'hidden', voice.on(1, "layer's"), voice.end(1) + 0.1);
  const qLbl = vis(tl, 'qLbl', voice.on(1, 'asks'), voice.on(5, 'one') - 0.3, 0.5, 0.3);

  // line 2: the window draws itself and tokens 15 … 142 drop into it
  const track = tl.channel('track', 0);
  tl.tween(track, 1, { at: voice.on(2, 'Nearby'), dur: 1.3, ease: ease.draw });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(2, 'history'), dur: 2.8, ease: ease.linear });
  const winLbl = vis(tl, 'winLbl', voice.on(2, 'sliding'));
  const num = vis(tl, 'num', voice.on(2, 'one'), undefined, 0.45);
  const slotsLbl = vis(tl, 'slotsLbl', voice.on(2, 'one'), voice.on(3, 'stops') - 0.05, 0.45, 0.3);

  // line 3: the ring is full; 143 overwrites slot 15; the ring stops growing while the tape goes on
  const fillPulse = tl.channel('fillPulse', 0);
  tl.tween(fillPulse, 1, { at: voice.on(3, 'ring'), dur: 1.1, ease: ease.linear });
  const ow = tl.channel('ow', 0);
  tl.tween(ow, 1, { at: voice.on(3, 'overwrites') - 0.05, dur: 1.6, ease: ease.move });
  const modLbl = vis(tl, 'modLbl', voice.on(3, 'overwrites'), voice.end(3) + 0.3);
  const fixedLbl = vis(tl, 'fixedLbl', voice.on(3, 'stops'), voice.at(6) - 0.4, 0.4);
  const growth = tl.channel('growth', 0);
  tl.tween(growth, 14, { at: voice.on(3, 'stops'), dur: 1.6, ease: ease.enter });
  tl.tween(growth, 56, { at: voice.on(3, 'stops') + 1.6, dur: 14, ease: ease.linear });

  // line 4: older history greys; the global strip unrolls back past the ring
  const old = tl.channel('old', 0);
  tl.tween(old, 1, { at: voice.on(4, 'Older'), dur: 1.0, ease: ease.move });
  const oldLbl = vis(tl, 'oldLbl', voice.on(4, 'Older'), voice.end(4) + 0.4);
  const unroll = tl.channel('unroll', 0);
  tl.tween(unroll, 1, { at: voice.on(4, 'global'), dur: 2.3, ease: ease.move });
  const gLong = vis(tl, 'gLong', voice.on(4, 'beyond'), voice.at(5) - 0.2, 0.5, 0.35);
  const gShort = vis(tl, 'gShort', voice.on(4, 'global'));

  // line 5: the query reads picked entries and the whole window in one operation
  const attnLbl = vis(tl, 'attnLbl', voice.on(5, 'Attention'), voice.on(5, 'selected') - 0.1, 0.5, 0.4);
  const picks = tl.channel('picks', 0);
  tl.tween(picks, 1, { at: voice.on(5, 'selected'), dur: 1.1, ease: ease.draw });
  const beam = tl.channel('beam', 0);
  tl.tween(beam, 1, { at: voice.on(5, 'local'), dur: 0.9, ease: ease.draw });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(5, 'one'), dur: 1.3, ease: ease.move });
  const readOut = tl.channel('readOut', 1);
  tl.tween(readOut, 0, { at: voice.end(5) + 0.25, dur: 0.6, ease: ease.move });
  const picksLbl = vis(tl, 'picksLbl', voice.on(5, 'selected'), voice.end(5) + 0.25);
  const beamLbl = vis(tl, 'beamLbl', voice.on(5, 'local'), voice.end(5) + 0.25);
  const oneLbl = vis(tl, 'oneLbl', voice.on(5, 'one'), voice.end(5) + 0.25, 0.4);

  // tape leaves; the ring shrinks to the left for the layer ruler
  const tapeOut = tl.channel('tapeOut', 1);
  tl.tween(tapeOut, 0, { at: voice.end(5) + 0.3, dur: 0.7, ease: ease.move });
  const ring = tl.channel<RingPos>('ring', { x: 450, y: TY, r: 160 });
  tl.tween(ring, { x: 200, y: 330, r: 100 }, { at: voice.at(6) - 0.2, dur: 1.1, ease: ease.move });
  tl.tween(ring, { x: 230, y: 330, r: 118 }, { at: voice.end(7) + 0.2, dur: 1.1, ease: ease.move });

  // line 6: layers 0 and 1 window only; 2 … 39 add global
  const a01 = tl.channel('a01', 0);
  tl.tween(a01, 1, { at: voice.on(6, 'first'), dur: 0.6, ease: ease.pop });
  const aRest = tl.channel('aRest', 0);
  tl.tween(aRest, 1, { at: voice.on(6, 'Later'), dur: 1.0, ease: ease.linear });
  const gRest = tl.channel('gRest', 0);
  tl.tween(gRest, 1, { at: voice.on(6, 'add'), dur: 1.1, ease: ease.linear });
  const lbl01 = vis(tl, 'lbl01', voice.on(6, 'first'), voice.at(7) + 0.2);
  const lbl239 = vis(tl, 'lbl239', voice.on(6, 'Later'), voice.at(7) + 0.2);
  const rulerOut = tl.channel('rulerOut', 1);
  tl.tween(rulerOut, 0, { at: voice.end(7) + 0.15, dur: 0.6, ease: ease.move });

  // line 7: every layer its own window; layers 2 … 7 share one global memory
  const minis = tl.channel('minis', 0);
  tl.tween(minis, 1, { at: voice.on(7, 'own'), dur: 1.0, ease: ease.linear });
  const miniLbl = vis(tl, 'miniLbl', voice.on(7, 'own'));
  const share = tl.channel('share', 0);
  tl.tween(share, 1, { at: voice.on(7, 'share'), dur: 1.0, ease: ease.draw });
  const shareLbl = vis(tl, 'shareLbl', voice.on(7, 'share'));

  // the strip comes down beside the ring
  const strip = tl.channel<StripPos>('strip', { x0: 70, y: 96, p: 14, s: 12 });
  tl.tween(strip, { x0: 420, y: 325.5, p: 10.6, s: 9 }, { at: voice.end(7) + 0.2, dur: 1.2, ease: ease.move });

  // line 8: the token splits into a window part and a global part
  const lift = tl.channel('lift', 0);
  tl.tween(lift, 1, { at: voice.on(8, 'Our'), dur: 0.9, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(8, 'two') - 0.05, dur: 0.7, ease: ease.move });
  const chipA = tl.channel('chipA', 0);
  tl.tween(chipA, 1, { at: voice.on(8, 'nearby'), dur: 1.0, ease: ease.move });
  const chipB = tl.channel('chipB', 0);
  tl.tween(chipB, 1, { at: voice.on(8, 'contribution') - 0.1, dur: 1.1, ease: ease.move });
  const nearLbl = vis(tl, 'nearLbl', voice.on(8, 'nearby'), voice.at(9) - 0.5, 0.5, 0.4);
  const longLbl = vis(tl, 'longLbl', voice.on(8, 'longer'), voice.on(9, 'shrink') - 0.6, 0.5, 0.45);

  // line 9: the window stays small; the global strip is squeezed
  const smallLbl = vis(tl, 'smallLbl', voice.on(9, 'Keep'));
  const pulse = tl.channel('pulse', 0);
  tl.tween(pulse, 1, { at: voice.on(9, 'Keep'), dur: 1.1, ease: ease.linear });
  const squeeze = tl.channel('squeeze', 0);
  tl.tween(squeeze, 1, { at: voice.on(9, 'shrink'), dur: 1.5, ease: ease.move });
  const sqLbl = vis(tl, 'sqLbl', voice.on(9, 'shrink'));
  const winInner = tl.channel('winInner', 1);
  tl.tween(winInner, 0, { at: voice.on(8, 'nearby') - 0.2, dur: 0.4, ease: ease.move });

  return {
    tl, life, cam, beadIn, ourLbl, mem, later, slab, q, ask, qMove, hidden, qLbl, track, fly, winLbl, num, slotsLbl,
    fillPulse, ow, modLbl, fixedLbl, growth, old, oldLbl, unroll, gLong, gShort, picks, beam, merge, readOut,
    picksLbl, beamLbl, oneLbl, attnLbl, tapeOut, ring, a01, aRest, gRest, lbl01, lbl239, rulerOut, minis, miniLbl, share,
    shareLbl, strip, lift, split, chipA, chipB, nearLbl, longLbl, smallLbl, pulse, squeeze, sqLbl, winInner,
  };
}
const scene = buildScene();

/** progress of each tape position flying into the ring (positions 15 … 142) */
const flyU = (fly: number, p: number) => (p < 15 || p > 142 ? 0 : smooth(wave(fly, p - 15, 128, 0.28)));

function Chip({ uid, x, y, color, opacity = 1 }: { uid: string; x: number; y: number; color: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={clamp01(opacity)}>
      <Glow uid={uid} kind={color === AMBER ? 'gAmber' : 'gIndigo'} x={x} y={y} r={34} />
      <rect x={x - 14} y={y - 14} width={28} height={28} rx={5} fill={color === AMBER ? `url(#${uid}-slot)` : `url(#${uid}-entry)`} />
      <rect x={x - 14} y={y - 14} width={28} height={28} rx={5} fill="none" stroke="#fff" strokeOpacity={0.5} />
    </g>
  );
}

function Arrow({ x, y, dir, opacity }: { x: number; y: number; dir: 1 | -1; opacity: number }) {
  if (opacity <= 0.01) return null;
  const L = 34;
  return (
    <g opacity={clamp01(opacity)} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
      <path d={`M${-L},0 L-6,0`} stroke={INDIGO_LIT} strokeWidth={5} strokeLinecap="round" />
      <path d="M-14,-11 L2,0 L-14,11 Z" fill={INDIGO_LIT} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g<number>(S.life);
  const rp = g<RingPos>(S.ring);
  const sp = g<StripPos>(S.strip);
  const fly = g<number>(S.fly);
  const ow = g<number>(S.ow);
  const old = g<number>(S.old);
  const tapeOut = g<number>(S.tapeOut);
  const growth = g<number>(S.growth);
  const unroll = g<number>(S.unroll);
  const squeeze = g<number>(S.squeeze);
  const lift = g<number>(S.lift);
  const split = g<number>(S.split);
  const chipA = g<number>(S.chipA);
  const chipB = g<number>(S.chipB);
  const pulse = g<number>(S.pulse);
  const rulerOut = g<number>(S.rulerOut);
  const bob = Math.sin(life * 1.7) * 2.5;

  const ringW = rp.r * 0.15;
  const ringScale = 1 + 0.06 * bump(pulse);
  const R = rp.r * ringScale;
  const slot15 = slotPoint(rp.x, rp.y, R, OUR_SLOT);
  const rimR = R + ringW / 2 + 24;
  const rim15 = slotPoint(rp.x, rp.y, rimR, OUR_SLOT);

  // the strip, squeezed about its middle at the end
  const pEff = sp.p * (1 - 0.15 * squeeze);
  const mid = sp.x0 + ((ENTRIES - 1) / 2) * sp.p;
  const x0 = mid - ((ENTRIES - 1) / 2) * pEff;
  const ex = (e: number) => x0 + e * pEff;
  const ecx = (e: number) => ex(e) + sp.s / 2;
  const ecy = sp.y + sp.s / 2;

  const out: ReactNode[] = [];
  const ejected: ReactNode[] = [];

  // ── tape of positions ──
  if (tapeOut > 0.01) {
    const g2 = growth;
    const last = OUR + Math.floor(g2);
    out.push(
      <rect key="tapeline" x={56} y={TY - 11} width={tx(last) + 10 - 56} height={22} rx={11} fill="#dfe8ff" opacity={0.05 * tapeOut} />,
    );
    const dots: ReactNode[] = [];
    for (let p = 0; p <= 142; p++) {
      const u = flyU(fly, p);
      if (p === 15 && ow > 0.3) continue; // drawn as the ejected dot
      if (u >= 1) continue;
      const isOld = p < 15;
      const x = lerp(tx(p), 0, 0);
      const drop = isOld ? 14 * old : 0;
      const col = isOld ? mix('#b4bfd0', '#4a5468', old) : SOFT;
      if (u <= 0) {
        dots.push(<circle key={p} cx={x} cy={TY + drop} r={2.7} fill={col} opacity={0.8 * tapeOut} />);
      } else {
        const sl = slotPoint(rp.x, rp.y, R, p % W);
        const fx = lerp(tx(p), sl.x, u);
        const fy = lerp(TY, sl.y, u) - 46 * bump(u);
        dots.push(<circle key={p} cx={fx} cy={fy} r={lerp(2.7, 5, u)} fill={mix('#b4bfd0', AMBER_LIT, u)} opacity={0.9} />);
      }
    }
    // the old occupant, position 15: a grey bead that rises out of slot 15 as 143 comes in, then drops back to the tape
    if (ow > 0.01) {
      const from = slotPoint(rp.x, rp.y, R, OUR_SLOT);
      const pop = smooth(ow / 0.3);
      const u = smooth((ow - 0.42) / 0.58);
      const away = slotPoint(rp.x, rp.y, R + 74, OUR_SLOT - 6);
      const px = lerp(from.x, away.x, smooth((ow - 0.15) / 0.3));
      const py = lerp(from.y, away.y, smooth((ow - 0.15) / 0.3));
      const xx = lerp(px, tx(15), u);
      const yy = lerp(py, TY, u) - 50 * bump(u) + 14 * old;
      if (u < 0.75) {
        ejected.push(
          <g key="ej">
            <Bead uid={UID} x={xx} y={yy} r={lerp(30 * pop, 8, u)} label="15" other opacity={tapeOut * (1 - smooth((u - 0.55) / 0.2))} />
          </g>,
        );
      }
      if (u > 0.55) dots.push(<circle key="ejd" cx={xx} cy={yy} r={2.7} fill={mix('#b4bfd0', '#4a5468', old)} opacity={0.8 * tapeOut * smooth((u - 0.55) / 0.2)} />);
    }
    for (let k = 1; k <= Math.ceil(g2); k++) {
      const a = clamp01(g2 - (k - 1));
      dots.push(<circle key={`n${k}`} cx={tx(OUR + k)} cy={TY} r={2.7} fill={SOFT} opacity={0.8 * a * tapeOut} />);
    }
    out.push(<g key="dots">{dots}</g>);
  }

  // ── line 0: memory square, later tokens ──
  const mem = g<number>(S.mem);
  const later = g<number>(S.later);
  const beadIn = g<number>(S.beadIn);
  const memX = 728;
  const memY = 384;
  if (mem > 0.01) {
    out.push(
      <g key="mem" opacity={mem}>
        <Glow uid={UID} kind="gToken" x={memX} y={memY} r={44} />
        <rect x={memX - 13} y={memY - 13} width={26} height={26} rx={5} fill={TOKEN_LIT} />
        <rect x={memX - 13} y={memY - 13} width={26} height={26} rx={5} fill="none" stroke="#e6fffd" strokeOpacity={0.7} />
      </g>,
      <Label key="memL" x={memX} y={memY + 44} text="its memory" size={26} color={TOKEN_LIT} opacity={mem} />,
    );
  }
  if (later > 0.01) {
    const xs = [880, 940, 1000];
    out.push(
      <g key="later" opacity={clamp01(later * 2)}>
        {xs.map((x, i) => {
          const d = `M${x},${TY + 14} C${x},${memY + 30} ${memX + 40},${memY + 34} ${memX + 15},${memY + 4}`;
          return (
            <g key={i}>
              <path d={d} fill="none" stroke={TOKEN_LIT} strokeWidth={2} strokeDasharray="1" pathLength={1} strokeDashoffset={1 - clamp01(later * 1.3 - i * 0.15)} opacity={0.75} />
              <circle cx={x} cy={TY} r={13} fill="#0b1018" stroke={SOFT} strokeWidth={2.5} />
            </g>
          );
        })}
      </g>,
      <Label key="laterL" x={940} y={TY - 44} text="later tokens" size={26} color={SOFT} opacity={clamp01(later * 2)} />,
    );
  }

  // ── line 1: the layer slab and the query's path ──
  const slab = g<number>(S.slab);
  const qMove = g<number>(S.qMove);
  const bead0x = lerp(-50, tx(OUR), beadIn);
  const STEPS = [
    { x: 935, name: 'project down', up: true },
    { x: 1015, name: 'normalise', up: false },
    { x: 1095, name: 'project up', up: true },
  ];
  const qx0 = 860;
  const qx1 = 1150;
  const qX = lerp(qx0, qx1, qMove);
  if (slab > 0.01) {
    out.push(
      <g key="slab" opacity={slab}>
        <rect x={bead0x - 62} y={TY - 108} width={124} height={216} rx={16} fill="#dfe8ff" fillOpacity={0.05} stroke="#dfe8ff" strokeOpacity={0.35} strokeWidth={2} />
        <line x1={qx0} y1={TY} x2={qx1 - 30} y2={TY} stroke={PINK} strokeOpacity={0.35} strokeWidth={2} strokeDasharray="4 6" />
        {STEPS.map((st) => {
          const lit = clamp01((qX - st.x + 10) / 20);
          return (
            <g key={st.x}>
              <circle cx={st.x} cy={TY} r={11} fill={mix('#1a1420', PINK, lit)} stroke={PINK_LIT} strokeWidth={2} />
              <Label x={st.x} y={st.up ? TY - 38 : TY + 40} text={st.name} size={22} color={mix('#8a93a6', PINK_LIT, lit)} weight={600} />
            </g>
          );
        })}
      </g>,
      <Label key="slabL" x={bead0x} y={TY - 152} text="layer 5" size={30} opacity={slab} />,
      <Label key="slabL2" x={bead0x} y={TY - 124} text="an example" size={22} color={SOFT} opacity={slab} weight={500} />,
    );
  }
  const hidden = g<number>(S.hidden);
  out.push(<Label key="hid" x={bead0x} y={TY + 136} text="its hidden state" size={24} color={TOKEN_LIT} opacity={hidden} />);

  // ── the window ring ──
  const track = g<number>(S.track);
  const fillPulse = g<number>(S.fillPulse);
  const chipLanded = chipA >= 0.98;
  const ringLit = (i: number) => {
    if (i === OUR_SLOT) {
      if (lift > 0.01 && !chipLanded) return lerp(1, 0.12, lift);
      if (ow > 0.01) return 1;
    }
    return flyU(fly, holderOf(i)) >= 0.97 ? 1 : 0;
  };
  const ringColor = (i: number) => {
    if (i !== OUR_SLOT) return AMBER;
    if (chipLanded) return AMBER_LIT;
    if (lift > 0.01) return mix(TOKEN_LIT, AMBER, lift);
    if (ow < 0.01) return AMBER;
    if (ow < 0.55) return mix(AMBER, TROUBLE, clamp01(ow / 0.3));
    return mix(TROUBLE, TOKEN_LIT, clamp01((ow - 0.55) / 0.3));
  };
  if (track > 0.01) {
    out.push(
      <Ring key="ring" uid={UID} cx={rp.x} cy={rp.y} r={R} w={ringW} lit={ringLit} color={ringColor} track={track} sheen={(life * 0.05) % 1} glow={0.8 + 0.6 * bump(pulse)} />,
    );
    if (fillPulse > 0.01 && fillPulse < 1) {
      const circ = 2 * Math.PI * R;
      out.push(
        <circle
          key="fp"
          cx={rp.x}
          cy={rp.y}
          r={R}
          fill="none"
          stroke="#fff3cf"
          strokeWidth={ringW + 4}
          strokeOpacity={0.55 * bump(fillPulse)}
          strokeDasharray={`${circ * 0.18} ${circ}`}
          strokeDashoffset={-circ * fillPulse}
          transform={`rotate(-90 ${rp.x} ${rp.y})`}
        />,
      );
    }
    if (chipLanded) {
      out.push(<Glow key="s15g" uid={UID} kind="gAmber" x={slot15.x} y={slot15.y} r={38} opacity={0.9} />);
    }
    // centre text
    const num = g<number>(S.num);
    const winLbl = g<number>(S.winLbl) * g<number>(S.winInner);
    const big = rp.r >= 140;
    const ns = rp.r * (big ? 0.68 : 0.66);
    out.push(
      <Label key="w" x={rp.x} y={rp.y - (big ? 80 : rp.r * 0.48)} text="window" size={big ? 32 : 24} color={AMBER_LIT} opacity={winLbl} />,
      <Label key="n" x={rp.x} y={rp.y + (big ? 2 : rp.r * 0.06)} text="128" size={ns * ringScale} weight={700} opacity={num} />,
      <Label key="sl" x={rp.x} y={rp.y + 74} text="slots" size={26} color={SOFT} opacity={g<number>(S.slotsLbl)} />,
      <Label key="fx" x={rp.x} y={rp.y + 74} text="slots, fixed" size={26} color={SOFT} opacity={g<number>(S.fixedLbl) * (big ? 1 : 0)} />,
    );
  }
  out.push(...ejected);
  out.push(
    <Label key="mod" x={rim15.x + 36} y={rim15.y - 34} text="143 mod 128 = 15" size={30} family={mono} anchor="start" color={INK} opacity={g<number>(S.modLbl)} weight={600} />,
  );
  out.push(<Label key="old" x={118} y={TY - 40} text="older history" size={26} color={SOFT} opacity={g<number>(S.oldLbl)} />);

  // ── global memory strip ──
  const stripOn = unroll > 0.001;
  if (stripOn) {
    const ents: ReactNode[] = [];
    const picks = g<number>(S.picks);
    const readOut = g<number>(S.readOut);
    const sh = (life * 7) % 120 - 20;
    for (let e = 0; e < ENTRIES; e++) {
      const a = wave(unroll, ENTRIES - 1 - e, ENTRIES, 0.14);
      if (a <= 0.01) continue;
      const isPick = PICKS.includes(e);
      let hl = Math.max(0, 1 - Math.abs(e - sh) / 4) * 0.25;
      if (isPick) hl = Math.max(hl, clamp01(picks * 3) * readOut);
      if (e === 71 && chipB > 0.98) hl = Math.max(hl, 0.9 * g<number>(S.longLbl) + 0.25);
      hl = Math.max(hl, 0.35 * squeeze * (1 - squeeze) * 4 * 0.6 + 0.3 * squeeze);
      const grow = isPick ? 1 + 0.9 * clamp01(picks * 3) * readOut : 1;
      const ss = sp.s * grow;
      ents.push(
        <Entry key={e} uid={UID} x={ex(e) + sp.s / 2 - ss / 2} y={sp.y + sp.s / 2 - ss / 2 + (1 - a) * -14} s={ss} fill={e < KEPT ? 1 : 0} hl={hl} opacity={a} />,
      );
    }
    const firstShown = Math.max(0, Math.floor(ENTRIES - 1 - (unroll * (ENTRIES - 1)) / 0.86));
    out.push(
      <Tray key="tray" x0={ex(Math.min(ENTRIES - 1, firstShown))} x1={ex(ENTRIES - 1) + sp.s} y={sp.y} h={sp.s} opacity={clamp01(unroll * 3)} />,
      <g key="strip">{ents}</g>,
    );
    const gx = lerp(70, 420, clamp01((sp.y - 96) / 229.5));
    const gy = sp.y - 38;
    out.push(
      <Label key="gl" x={70} y={sp.y + sp.s + 30} text="all the way back" size={26} anchor="start" color={INDIGO_LIT} opacity={g<number>(S.gLong)} />,
      <Label key="gs" x={gx} y={gy} text="global memory" size={28} anchor="start" color={INDIGO_LIT} opacity={g<number>(S.gShort)} />,
    );
  }

  // ── line 5: the read ──
  const q = g<number>(S.q);
  const picks = g<number>(S.picks);
  const beam = g<number>(S.beam);
  const merge = g<number>(S.merge);
  const readOut = g<number>(S.readOut);
  const qY = TY + bob * (q > 0 ? 1 : 0);
  const qEnd = { x: qx1 - 26, y: qY - 8 };
  if (picks > 0.01 && readOut > 0.01) {
    const curves: [number, number, number, number, number, number][] = PICKS.map((e) => [ecx(e), ecy + 6, 700, 120, qEnd.x, qEnd.y]);
    const b0x = rp.x + (R + ringW / 2) * Math.sin(1.22);
    const b0y = rp.y - (R + ringW / 2) * Math.cos(1.22);
    const beamC: [number, number, number, number, number, number] = [b0x, b0y, 870, 220, qEnd.x - 4, qEnd.y + 6];
    const dOf = (c: number[]) => `M${c[0]},${c[1]} Q${c[2]},${c[3]} ${c[4]},${c[5]}`;
    const at = (c: number[], t: number) => ({
      x: (1 - t) * (1 - t) * c[0] + 2 * t * (1 - t) * c[2] + t * t * c[4],
      y: (1 - t) * (1 - t) * c[1] + 2 * t * (1 - t) * c[3] + t * t * c[5],
    });
    out.push(
      <g key="read" opacity={readOut}>
        {curves.map((c, i) => (
          <path key={i} d={dOf(c)} fill="none" stroke={INDIGO_LIT} strokeWidth={2.5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - clamp01(picks * 1.25 - i * 0.08)} opacity={0.85} />
        ))}
        {beam > 0.01 ? <path d={dOf(beamC)} fill="none" stroke={AMBER} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - beam} opacity={0.7} /> : null}
        {merge > 0.01 && merge < 0.98
          ? [...curves, beamC].map((c, i) => {
              const p = at(c, merge);
              return <circle key={`m${i}`} cx={p.x} cy={p.y} r={i === 4 ? 9 : 6} fill={i === 4 ? AMBER_LIT : '#e3e7ff'} />;
            })
          : null}
      </g>,
    );
    if (merge > 0.6) {
      const u = clamp01((merge - 0.6) / 0.4);
      out.push(<circle key="burst" cx={qx1} cy={qY} r={26 + 40 * u} fill="none" stroke={PINK_LIT} strokeWidth={3} opacity={(1 - u) * readOut} />);
    }
  }
  if (q > 0.01) {
    out.push(<Query key="q" uid={UID} x={qX} y={qY} r={26} opacity={q} ask={g<number>(S.ask)} dir={180} glow={1 + bump(merge)} />);
    out.push(<Label key="qL" x={qX} y={qY + 58} text="query" size={28} color={PINK_LIT} opacity={g<number>(S.qLbl)} />);
  }
  out.push(
    <Label key="attn" x={1232} y={TY + 112} text="attention: a query reads memory" size={28} anchor="end" color={PINK_LIT} opacity={g<number>(S.attnLbl)} />,
    <Label key="pk" x={80} y={150} text="picks: an example" size={24} anchor="start" color={INDIGO_LIT} opacity={g<number>(S.picksLbl)} />,
    <Label key="bm" x={740} y={208} text="+ local window" size={26} color={AMBER_LIT} opacity={g<number>(S.beamLbl)} />,
    <Label key="one" x={1232} y={TY + 58} text="one sparse attention" size={28} anchor="end" color={PINK_LIT} opacity={g<number>(S.oneLbl)} />,
  );

  // ── lines 6–7: the layer ruler ──
  const a01 = g<number>(S.a01);
  if (a01 > 0.01 && rulerOut > 0.01) {
    const aRest = g<number>(S.aRest);
    const gRest = g<number>(S.gRest);
    const minis = g<number>(S.minis);
    const share = g<number>(S.share);
    const cells: ReactNode[] = [];
    for (let i = 0; i < LAYERS; i++) {
      const a = i < 2 ? clamp01(a01) : smooth(wave(aRest, i - 2, LAYERS - 2, 0.25));
      const gg = i < 2 ? 0 : smooth(wave(gRest, i - 2, LAYERS - 2, 0.25));
      const x = lx(i);
      if (a > 0.01) cells.push(<rect key={`a${i}`} x={x} y={380 - 40 * a} width={CELL_W} height={40 * a} rx={3} fill={`url(#${UID}-slot)`} />);
      if (gg > 0.01) cells.push(<rect key={`g${i}`} x={x} y={336 - 40 * gg} width={CELL_W} height={40 * gg} rx={3} fill={`url(#${UID}-entry)`} />);
      const m = smooth(wave(minis, i, LAYERS, 0.2));
      if (m > 0.01) cells.push(<circle key={`m${i}`} cx={x + CELL_W / 2} cy={262} r={7 * m} fill="none" stroke={AMBER} strokeWidth={3.5} />);
    }
    if (share > 0.01) {
      const tx2 = ecx(5);
      SOURCE_LAYERS_SHARE.forEach((i, k) => {
        const x = lx(i) + CELL_W / 2;
        const d = `M${x},${296 - 2} C${x},${200} ${tx2},${200} ${tx2},${ecy + 8}`;
        cells.push(
          <path key={`sh${i}`} d={d} fill="none" stroke={INDIGO_LIT} strokeWidth={k === 0 ? 3.5 : 2.5} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - clamp01(share * 1.3 - k * 0.06)} opacity={0.9} />,
        );
      });
      cells.push(<Glow key="shg" uid={UID} kind="gIndigo" x={tx2} y={ecy} r={70} opacity={share} />);
    }
    out.push(
      <g key="ruler" opacity={rulerOut}>
        {cells}
      </g>,
      <Label key="l01" x={lx(0)} y={424} text="layers 0 and 1: window only" size={26} anchor="start" color={AMBER_LIT} opacity={g<number>(S.lbl01) * rulerOut} />,
      <Label key="l239" x={lx(39) + CELL_W} y={424} text="layers 2 to 39: window + global" size={26} anchor="end" color={INDIGO_LIT} opacity={g<number>(S.lbl239) * rulerOut} />,
      <Label key="mini" x={lx(20)} y={222} text="every layer: its own window" size={28} color={AMBER_LIT} opacity={g<number>(S.miniLbl) * rulerOut} />,
      <Label key="shL" x={560} y={160} text="shared: one global memory" size={28} anchor="start" color={INDIGO_LIT} opacity={g<number>(S.shareLbl) * rulerOut} />,
    );
  }

  // ── our token bead ──
  const beadVisible = beadIn > 0.001 && split < 1;
  if (beadVisible) {
    const p0 = { x: bead0x, y: TY + bob };
    let bx = p0.x;
    let by = p0.y;
    let br = 34;
    if (ow > 0) {
      const u = smooth((ow - 0.2) / 0.8);
      bx = lerp(p0.x, slot15.x, u);
      by = lerp(p0.y, slot15.y, u) - 90 * bump(u);
      br = lerp(34, 30 * (rp.r / 160), u);
    }
    const liftTo = { x: 420, y: 200 + bob };
    if (lift > 0) {
      bx = lerp(bx, liftTo.x, lift);
      by = lerp(by, liftTo.y, lift);
      br = lerp(br, 34, lift);
    }
    out.push(<Bead key="bead" uid={UID} x={bx} y={by} r={br * (1 - 0.4 * split)} opacity={1 - split} label="143" />);
    out.push(<Label key="ourL" x={bx} y={by - 62} text="our token" size={28} color={TOKEN_LIT} opacity={g<number>(S.ourLbl)} />);
  }
  // the two chips
  if (split > 0.01) {
    const c0 = { x: 420, y: 200 + bob };
    const aStart = { x: c0.x - 34 * split, y: c0.y };
    const bStart = { x: c0.x + 34 * split, y: c0.y };
    const aPos = { x: lerp(aStart.x, slot15.x, smooth(chipA)), y: lerp(aStart.y, slot15.y, smooth(chipA)) };
    const bPos = { x: lerp(bStart.x, ecx(71), smooth(chipB)), y: lerp(bStart.y, ecy, smooth(chipB)) - 70 * bump(chipB) };
    out.push(
      <Chip key="ca" uid={UID} x={aPos.x} y={aPos.y} color={AMBER} opacity={clamp01(split * 2) * (1 - clamp01((chipA - 0.9) * 10))} />,
      <Chip key="cb" uid={UID} x={bPos.x} y={bPos.y} color={INDIGO} opacity={clamp01(split * 2) * (1 - clamp01((chipB - 0.9) * 10))} />,
    );
  }
  out.push(
    <Label key="near" x={rp.x} y={rp.y - R - 44} text="window: nearby detail" size={28} color={AMBER_LIT} opacity={g<number>(S.nearLbl)} />,
    <Label key="small" x={rp.x} y={rp.y - rp.r - 44} text="window: 128, kept small" size={28} color={AMBER_LIT} opacity={g<number>(S.smallLbl)} />,
  );
  const longLbl = g<number>(S.longLbl);
  if (longLbl > 0.01) {
    out.push(
      <g key="long" opacity={longLbl}>
        <line x1={ecx(71)} y1={ecy - 12} x2={ecx(71)} y2={ecy - 34} stroke={INDIGO_LIT} strokeWidth={2} />
      </g>,
      <Label key="longL" x={1215} y={ecy - 54} text="global: kept 72 hours or more" size={28} anchor="end" color={INDIGO_LIT} opacity={longLbl} />,
    );
  }
  // squeeze arrows
  const sq = g<number>(S.sqLbl);
  if (squeeze > 0.01) {
    const left = ex(0) - 14 + 8 * (1 - squeeze);
    const right = ex(ENTRIES - 1) + sp.s + 14 - 8 * (1 - squeeze);
    out.push(
      <Arrow key="al" x={left} y={ecy} dir={1} opacity={squeeze} />,
      <Arrow key="ar" x={right} y={ecy} dir={-1} opacity={squeeze} />,
    );
  }
  out.push(<Label key="sq" x={mid} y={ecy + 52} text="next: squeeze the global memory" size={28} color={INK} opacity={sq} />);

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={560} y={330} rx={620} ry={330} />
      <Camera {...g<CameraState>(S.cam)}>{out}</Camera>
    </g>
  );
}
export const vizScene = () => scene;
