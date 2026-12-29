// The Side Table, chapter 2: four narrow boards, seen end-on from a little above, glued into one wide panel. Side
// pressure bows it up like a drawbridge, cauls press it flat, pads save the edges, and the squeeze-out comes off.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  BAD_LIT,
  Cross,
  DIM,
  Defs,
  END,
  GLUE,
  GOOD_LIT,
  GRAIN,
  INK,
  Label,
  RIM,
  STAIN,
  Spot,
  Tenon,
  Tick,
  clamp,
  lerp,
  smooth,
  stag,
} from './cast';
import type { Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'kitchen-side-table-2';

// ---------------------------------------------------------------------------------------------------------------
// Geometry. A board's end is W by T; its length runs away from us along D.
// ---------------------------------------------------------------------------------------------------------------
const N = 4;
const W = 190;
const T = 26;
const D: Pt = [96, -176];
const BASE = 440;
const CX = 600; // centre of the front of the flat panel
const GAP0 = 5; // seams before the clamps close them
const PAD = 20;

interface BoardGeo {
  bl: Pt;
  br: Pt;
  tl: Pt;
  tr: Pt;
  a: number; // radians, positive = rising to the right
}
const add = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k];

/** The four boards as a chain hinged at their bottom corners, bowed by theta, with seams of `gap`. */
function layout(theta: number, gap: number, dx: number[], dy: number[]): BoardGeo[] {
  const angs = [theta, theta / 3, -theta / 3, -theta];
  const span = angs.reduce((s, a) => s + W * Math.cos(a), 0) + gap * (N - 1);
  let p: Pt = [CX - span / 2, BASE];
  return angs.map((a, k) => {
    const u: Pt = [Math.cos(a), -Math.sin(a)];
    const n: Pt = [-Math.sin(a), -Math.cos(a)];
    const bl: Pt = [p[0] + dx[k], p[1] + dy[k]];
    const br = add(bl, u, W);
    const g = { bl, br, tl: add(bl, n, T), tr: add(br, n, T), a };
    p = add(add(p, u, W), [gap, 0]);
    return g;
  });
}
const poly = (pts: Pt[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('') + 'Z';

// Growth rings on an end, in the board's own frame (origin bottom-left, x along the board, y down).
const RINGS = [70, 100, 132, 166].map((r) => {
  const c = 44;
  const h = Math.sqrt(r * r - c * c);
  return `M${(W / 2 - h).toFixed(1)},0 A${r},${r} 0 0 1 ${(W / 2 + h).toFixed(1)},0`;
});

const CAM_WIDE: CameraState = { x: 640, y: 330, k: 1 };
const CAM_SEAM: CameraState = { x: CX + 40, y: 360, k: 2.1 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = c('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0
  const one = c('one');
  tl.tween(one, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const outline = c('outline');
  tl.tween(outline, 1, { at: voice.on(0, 'top') - 0.05, dur: 0.9, ease: ease.draw });
  const bottoms = c('bottoms');
  tl.tween(bottoms, 1, { at: voice.on(0, 'bottoms'), dur: 0.5, ease: ease.enter });
  const wider = c('wider');
  tl.tween(wider, 1, { at: voice.on(0, 'wider'), dur: 0.8, ease: ease.draw });
  const buy = c('buy');
  tl.tween(buy, 1, { at: voice.on(0, 'not') - 0.1, dur: 0.5, ease: ease.enter });
  const buyX = c('buyX');
  tl.tween(buyX, 1, { at: voice.on(0, 'bought'), dur: 0.4, ease: ease.pop });
  const buyOut = c('buyOut');
  tl.tween(buyOut, 1, { at: voice.on(0, 'made') - 0.2, dur: 0.5, ease: ease.move });
  const fill = c('fill');
  tl.tween(fill, 1, { at: voice.on(0, 'made'), dur: 4.0, ease: ease.linear });
  const l0Out = c('l0Out');
  tl.tween(l0Out, 1, { at: voice.at(1) - 0.2, dur: 0.6, ease: ease.move });

  // line 1: one joint, close up
  tl.tween(cam, CAM_SEAM, { at: voice.at(1), dur: 1.3, ease: ease.move });
  const open = c('open');
  tl.tween(open, 1, { at: voice.at(1), dur: 0.8, ease: ease.move });
  const glueFilm = c('glueFilm');
  tl.tween(glueFilm, 1, { at: voice.on(1, 'glue'), dur: 1.0, ease: ease.draw });
  const longLbl = c('longLbl');
  tl.tween(longLbl, 1, { at: voice.on(1, 'long-grain'), dur: 0.4, ease: ease.enter });
  tl.tween(open, 0, { at: voice.on(1, 'enough') - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(longLbl, 0, { at: voice.on(1, 'properly'), dur: 0.4, ease: ease.move });
  const pull = c('pull');
  tl.tween(pull, 1, { at: voice.on(1, 'stronger') - 0.6, dur: 0.6, ease: ease.enter });
  const crack = c('crack');
  tl.tween(crack, 1, { at: voice.on(1, 'stronger'), dur: 0.5, ease: ease.draw });
  const pullOut = c('pullOut');
  tl.tween(pullOut, 1, { at: voice.end(1) - 2.0, dur: 0.6, ease: ease.move });
  const slide = c('slide');
  tl.tween(slide, 1, { at: voice.on(1, 'not') - 0.1, dur: 0.7, ease: ease.move });
  const slideLbl = c('slideLbl');
  tl.tween(slideLbl, 1, { at: voice.on(1, 'self-aligning'), dur: 0.4, ease: ease.enter });

  // line 2: clamps and the drawbridge
  tl.tween(cam, CAM_WIDE, { at: voice.at(2) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(slide, 0, { at: voice.at(2) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(slideLbl, 0, { at: voice.at(2), dur: 0.4, ease: ease.move });
  const clampIn = c('clampIn');
  tl.tween(clampIn, 1, { at: voice.at(2), dur: 0.9, ease: ease.move });
  const squeeze = c('squeeze');
  tl.tween(squeeze, 1, { at: voice.on(2, 'pull'), dur: 1.6, ease: ease.move });
  const sideArrows = c('sideArrows');
  tl.tween(sideArrows, 1, { at: voice.on(2, 'from'), dur: 0.5, ease: ease.enter });
  const upArrow = c('upArrow');
  tl.tween(upArrow, 1, { at: voice.on(2, 'side#2'), dur: 0.8, ease: ease.draw });
  const bow = c('bow');
  tl.tween(bow, 1, { at: voice.on(2, 'lifts') - 0.1, dur: 1.4, ease: ease.move });
  const cupLbl = c('cupLbl');
  tl.tween(cupLbl, 1, { at: voice.on(2, 'lifts'), dur: 0.5, ease: ease.enter });
  const turn = c('turn');
  tl.tween(turn, 1, { at: voice.on(2, 'Push'), dur: 3.6, ease: ease.linear });

  // line 3: cauls
  tl.tween(sideArrows, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(upArrow, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  const caulIn = c('caulIn');
  tl.tween(caulIn, 1, { at: voice.on(3, 'stiff') - 0.1, dur: 1.0, ease: ease.move });
  const caulLbl = c('caulLbl');
  tl.tween(caulLbl, 1, { at: voice.on(3, 'Cauls'), dur: 0.5, ease: ease.enter });
  const caulPress = c('caulPress');
  tl.tween(caulPress, 1, { at: voice.on(3, 'clamped'), dur: 1.0, ease: ease.move });
  tl.tween(bow, 0, { at: voice.on(3, 'keep') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(cupLbl, 0, { at: voice.on(3, 'keep') - 0.2, dur: 0.5, ease: ease.move });
  const flatLbl = c('flatLbl');
  tl.tween(flatLbl, 1, { at: voice.on(3, 'flat'), dur: 0.5, ease: ease.enter });
  const close = c('close');
  tl.tween(close, 1, { at: voice.on(3, 'close') - 0.1, dur: 0.6, ease: ease.move });
  const closeGlow = c('closeGlow');
  tl.tween(closeGlow, 1, { at: voice.on(3, 'close'), dur: 0.4, ease: ease.enter });
  tl.tween(closeGlow, 0, { at: voice.end(3) + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(turn, 2, { at: voice.on(3, 'while'), dur: 1.6, ease: ease.linear });

  // line 4: pads, and the dent without one
  tl.tween(caulLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(flatLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  const pads = c('pads');
  tl.tween(pads, 1, { at: voice.on(4, 'Scrap') - 0.1, dur: 1.3, ease: ease.move });
  const padLbl = c('padLbl');
  tl.tween(padLbl, 1, { at: voice.on(4, 'pads'), dur: 0.4, ease: ease.enter });
  const CAM_JAW: CameraState = { x: 1010, y: 320, k: 2.2 };
  tl.tween(cam, CAM_JAW, { at: voice.on(4, 'softwood') - 0.3, dur: 1.2, ease: ease.move });
  const padOff = c('padOff');
  tl.tween(padOff, 1, { at: voice.on(4, 'steel') - 0.2, dur: 0.7, ease: ease.move });
  const dent = c('dent');
  tl.tween(dent, 1, { at: voice.on(4, 'pressed'), dur: 1.6, ease: ease.move });
  const dentLbl = c('dentLbl');
  tl.tween(dentLbl, 1, { at: voice.on(4, 'dent'), dur: 0.4, ease: ease.enter });
  const steam = c('steam');
  tl.tween(steam, 1, { at: voice.on(4, 'steaming'), dur: 1.6, ease: ease.linear });
  tl.tween(dent, 0, { at: voice.on(4, 'later') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(padOff, 0, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(padLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(dentLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.move });
  tl.tween(cam, CAM_WIDE, { at: voice.at(5) - 0.4, dur: 1.2, ease: ease.move });

  // line 5: squeeze-out
  tl.tween(turn, 3, { at: voice.at(5), dur: 1.4, ease: ease.linear });
  const beads = c('beads');
  tl.tween(beads, 1, { at: voice.on(5, 'glue') - 0.1, dur: 1.8, ease: ease.linear });
  const fullLbl = c('fullLbl');
  tl.tween(fullLbl, 1, { at: voice.on(5, 'good'), dur: 0.5, ease: ease.pop });
  tl.tween(fullLbl, 0, { at: voice.on(5, 'ruin') - 0.1, dur: 0.4, ease: ease.move });
  const stain = c('stain');
  tl.tween(stain, 1, { at: voice.on(5, 'ruin'), dur: 1.0, ease: ease.move });
  tl.tween(stain, 0, { at: voice.at(6), dur: 0.7, ease: ease.move });

  // line 6: skin over, chisel and scrape; a damp cloth is often advised, but a wet smear sinks into the pores
  const skin = c('skin');
  tl.tween(skin, 1, { at: voice.on(6, 'skin'), dur: 0.7, ease: ease.move });
  const chisel = c('chisel');
  tl.tween(chisel, 1, { at: voice.on(6, 'chisel') - 0.1, dur: 1.0, ease: ease.move });
  const scrape = c('scrape');
  tl.tween(scrape, 1, { at: voice.on(6, 'scrape') - 0.1, dur: 1.0, ease: ease.move });
  const offLbl = c('offLbl');
  tl.tween(offLbl, 1, { at: voice.on(6, 'chisel'), dur: 0.4, ease: ease.enter });
  const rag = c('rag');
  tl.tween(rag, 1, { at: voice.on(6, 'damp') - 0.2, dur: 0.6, ease: ease.move });
  const ragLbl = c('ragLbl');
  tl.tween(ragLbl, 1, { at: voice.on(6, 'advise'), dur: 0.4, ease: ease.enter });
  tl.tween(ragLbl, 0, { at: voice.on(6, 'smearing') - 0.1, dur: 0.4, ease: ease.move });
  const wipe = c('wipe');
  tl.tween(wipe, 1, { at: voice.on(6, 'smearing'), dur: 1.6, ease: ease.move });
  const smearX = c('smearX');
  tl.tween(smearX, 1, { at: voice.on(6, 'push'), dur: 0.4, ease: ease.pop });

  // line 7: out of the clamps, one flat panel
  const drop = c('drop');
  tl.tween(drop, 1, { at: voice.on(7, 'comes') - 0.1, dur: 1.2, ease: ease.move });
  const panelLbl = c('panelLbl');
  tl.tween(panelLbl, 1, { at: voice.on(7, 'single'), dur: 0.5, ease: ease.enter });
  const topLbl = c('topLbl');
  tl.tween(topLbl, 1, { at: voice.on(7, 'table'), dur: 0.5, ease: ease.enter });
  const widths = c('widths');
  tl.tween(widths, 1, { at: voice.on(7, 'made'), dur: 2.2, ease: ease.linear });

  // line 8: next, joints
  const next = c('next');
  tl.tween(next, 1, { at: voice.on(8, 'joints') - 0.1, dur: 0.7, ease: ease.enter });

  return {
    tl,
    cam,
    ch: {
      life, one, outline, bottoms, wider, buy, buyX, buyOut, fill, l0Out, open, glueFilm, longLbl, pull, crack, pullOut, slide,
      slideLbl, clampIn, squeeze, sideArrows, upArrow, bow, cupLbl, turn, caulIn, caulLbl, caulPress, flatLbl, close, closeGlow,
      pads, padLbl, padOff, dent, dentLbl, steam, beads, fullLbl, stain, skin, chisel, scrape, offLbl, rag, ragLbl, wipe, smearX, drop,
      panelLbl, topLbl, widths, next,
    },
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
function Board({ g, k, glueSide = 0, dentAmt = 0, stain = 0, seamGlow = 0 }: { g: BoardGeo; k: number; glueSide?: number; dentAmt?: number; stain?: number; seamGlow?: number }) {
  const top = [g.tl, g.tr, add(g.tr, D), add(g.tl, D)];
  const side = [g.br, add(g.br, D), add(g.tr, D), g.tr];
  const deg = (-g.a * 180) / Math.PI;
  return (
    <g>
      <path d={poly(side)} fill={`url(#${ID}-side)`} stroke={RIM} strokeWidth={1.5} strokeLinejoin="round" />
      {glueSide > 0 && (
        <path d={poly([g.br, add(g.br, D, glueSide), add(g.tr, D, glueSide), g.tr])} fill={GLUE} opacity={0.92} />
      )}
      <path d={poly(top)} fill={`url(#${ID}-face)`} stroke={RIM} strokeWidth={1.5} strokeLinejoin="round" />
      {[0.18, 0.37, 0.58, 0.8].map((f, i) => {
        const a: Pt = [lerp(g.tl[0], g.tr[0], f), lerp(g.tl[1], g.tr[1], f)];
        const wob = (i % 2 ? 1 : -1) * 6;
        const b = add(a, D);
        return (
          <path
            key={i}
            d={`M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${(a[0] + D[0] / 2 + wob).toFixed(1)},${(a[1] + D[1] / 2).toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`}
            fill="none"
            stroke={GRAIN}
            strokeWidth={i === 1 ? 2 : 1.3}
            opacity={0.55}
          />
        );
      })}
      {stain > 0.01 && <path d={poly(top)} fill={STAIN} opacity={0.72 * stain} />}
      {/* the end, with growth rings */}
      <g transform={`translate(${g.bl[0].toFixed(1)},${g.bl[1].toFixed(1)}) rotate(${deg.toFixed(2)})`}>
        <rect x={0} y={-T} width={W} height={T} fill={`url(#${ID}-end)`} stroke={RIM} strokeWidth={1.8} />
        <g clipPath={`url(#${ID}-endclip)`}>
          {RINGS.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#b98a52" strokeWidth={1.4} opacity={0.75} transform={`translate(0,${44 - 2 + k * 3})`} />
          ))}
        </g>
      </g>
      {dentAmt > 0.01 && (() => {
        const m = add(add(g.br, D, 0.55), [-T * Math.sin(g.a) * 0.5, -T * 0.5]);
        return (
          <g>
            <ellipse cx={m[0] + 3} cy={m[1]} rx={7 * dentAmt} ry={14 * dentAmt} fill="#4a2c12" transform={`rotate(-28 ${m[0]} ${m[1]})`} />
            <ellipse cx={m[0] + 3} cy={m[1]} rx={9 * dentAmt + 2} ry={16 * dentAmt + 2} fill="none" stroke={BAD_LIT} strokeWidth={2.5} transform={`rotate(-28 ${m[0]} ${m[1]})`} />
          </g>
        );
      })()}
      {seamGlow > 0.01 && <circle cx={g.tr[0]} cy={g.tr[1] + T / 2} r={26} fill={`url(#${ID}-glowG)`} opacity={seamGlow} />}
    </g>
  );
}

function Arrow({ x1, y1, x2, y2, color = INK, w = 7, o = 1, p = 1 }: { x1: number; y1: number; x2: number; y2: number; color?: string; w?: number; o?: number; p?: number }) {
  if (o <= 0.01 || p <= 0.01) return null;
  const ex = lerp(x1, x2, p);
  const ey = lerp(y1, y2, p);
  const a = Math.atan2(ey - y1, ex - x1);
  const h = w * 2.6;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={ex - Math.cos(a) * h * 0.6} y2={ey - Math.sin(a) * h * 0.6} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${ex},${ey} L${ex - Math.cos(a - 0.5) * h},${ey - Math.sin(a - 0.5) * h} L${ex - Math.cos(a + 0.5) * h},${ey - Math.sin(a + 0.5) * h} Z`} fill={color} />
    </g>
  );
}

/** A bar clamp seen in this view, at depth fraction `dz` along the boards. Bar drawn separately (behind the panel). */
function clampGeo(geo: BoardGeo[], dz: number, padGap: number) {
  const off: Pt = [D[0] * dz, D[1] * dz];
  const left = Math.min(geo[0].bl[0], geo[0].tl[0]) + off[0] - padGap;
  const right = Math.max(geo[N - 1].br[0], geo[N - 1].tr[0]) + off[0] + padGap;
  const y = BASE + off[1];
  return { left, right, y };
}

export function Render({ s }: { s: SceneState }) {
  const ch = scene.ch;
  const v = <T,>(c: ChannelRef<T>): T => s.get(c);
  const cam = s.get(scene.cam);
  const life = v(ch.life);
  const fill = v(ch.fill);
  const open = v(ch.open);
  const slide = v(ch.slide);
  const bowV = v(ch.bow);
  const close = v(ch.close);
  const pads = v(ch.pads);
  const padOff = v(ch.padOff);
  const dent = v(ch.dent);
  const drop = v(ch.drop);
  const clampIn = v(ch.clampIn) * (1 - drop);
  const squeeze = v(ch.squeeze);
  const caulIn = v(ch.caulIn);
  const caulPress = v(ch.caulPress);
  const turn = v(ch.turn);
  const beads = v(ch.beads);
  const skin = v(ch.skin);
  const chisel = v(ch.chisel);
  const scrape = v(ch.scrape);
  const wipe = v(ch.wipe);
  const stain = v(ch.stain);

  // boards: board 0 is there from the start; 1..3 slide in from the right, one after another
  const enter = [1, stag(fill, 0, 3, 1.2), stag(fill, 1, 3, 1.2), stag(fill, 2, 3, 1.2)].map(smooth);
  const dx = [0, 1, 2, 3].map((k) => (1 - enter[k]) * 760 + (k >= 2 ? open * 70 : 0));
  const dy = [0, 0, -slide * (T / 2), -slide * (T / 2)];
  const theta = (bowV * 11 * Math.PI) / 180;
  const gap = GAP0 * (1 - close);
  const geo = layout(theta, gap, dx, dy);
  const flat = layout(0, GAP0, [0, 0, 0, 0], [0, 0, 0, 0]);
  const panelL = flat[0].bl[0];
  const panelR = flat[N - 1].br[0];

  // clamp jaws follow the outer edges; pads push them out
  const padIn = pads * (1 - padOff);
  const jawGap = PAD * pads;
  const dentPush = dent * 7;
  const cg = clampGeo(geo, 0.55, jawGap);
  const closeIn = (1 - clampIn) * 120;
  const squeezeIn = squeeze * 0 - dentPush;
  const clampDrop = drop * 260;

  // cauls
  const apexTop = Math.min(...geo.map((g) => Math.min(g.tl[1], g.tr[1])));
  const caulGap = (1 - caulIn) * 140 + (1 - caulPress) * 20;
  const topCaulY = apexTop - 26 - caulGap + drop * 300;
  const botCaulY = BASE + 2 + caulGap + drop * 300;
  const caulO = smooth(caulIn * 2) * (1 - drop);
  const caulL = panelL - 110;
  const caulR = panelR + 110;

  // seams for glue
  const seams = [0, 1, 2].map((j) => {
    const a = geo[j].tr;
    const b = geo[j + 1].tl;
    return [(a[0] + b[0]) / 2, Math.min(a[1], b[1])] as Pt;
  });

  const toScreen = (p: Pt): Pt => [640 + (p[0] - cam.x) * cam.k, 360 + (p[1] - cam.y) * cam.k];
  const sway = Math.sin(life * Math.PI * 2 * 6);

  // the wet wipe drags seam 3's bead to the right
  const smear = clamp(wipe * 1.2);
  const beadOf = (j: number) => {
    const grow = stag(beads, j, 3, 1.4);
    let from = 0;
    if (j === 0) from = chisel;
    if (j === 1) from = scrape;
    return { grow, from };
  };
  const beadColor = skin > 0.5 ? '#d9bb4c' : GLUE;

  const seam1 = toScreen([(geo[1].tr[0] + geo[2].tl[0]) / 2, geo[1].tr[1]]);

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <clipPath id={`${ID}-endclip`}>
          <rect x={0} y={-T} width={W} height={T} />
        </clipPath>
      </defs>
      <Spot id={ID} cx={640 + sway * 50} cy={320} />
      <Camera {...cam}>
        {/* the panel the top has to be, dashed */}
        {v(ch.outline) > 0.01 && v(ch.l0Out) < 1 && (
          <path
            d={poly([flat[0].bl, flat[N - 1].br, add(flat[N - 1].br, D), add(flat[N - 1].tr, D), add(flat[0].tl, D), flat[0].tl])}
            fill="#ffe2b0"
            fillOpacity={0.04}
            stroke={INK}
            strokeWidth={3.5}
            strokeDasharray="16 11"
            opacity={smooth(v(ch.outline)) * (1 - v(ch.l0Out))}
          />
        )}
        {/* clamp bars, behind the panel */}
        {clampIn > 0.01 && (
          <g opacity={smooth(clampIn * 1.5)} transform={`translate(0,${closeIn + clampDrop})`}>
            <rect x={panelL - 90 + D[0] * 0.55} y={cg.y + 18} width={panelR - panelL + 300} height={14} rx={3} fill={`url(#${ID}-steel)`} stroke="#4a5156" strokeWidth={1.5} />
          </g>
        )}
        {/* the single wide board you cannot buy */}
        {v(ch.buy) > 0.01 && v(ch.buyOut) < 1 && (
          <g opacity={v(ch.buy) * (1 - v(ch.buyOut))} transform={`translate(0,${-(1 - v(ch.buy)) * 40})`}>
            <path d={poly([flat[0].tl, flat[N - 1].tr, add(flat[N - 1].tr, D), add(flat[0].tl, D)])} fill={`url(#${ID}-face)`} opacity={0.5} stroke={RIM} strokeWidth={2} />
            <rect x={panelL} y={BASE - T} width={panelR - panelL} height={T} fill={`url(#${ID}-end)`} opacity={0.5} stroke={RIM} strokeWidth={2} />
          </g>
        )}
        {/* the boards */}
        {geo.map((g, k) => (enter[k] > 0.001 ? (
          <g key={k} opacity={k === 0 ? v(ch.one) : smooth(enter[k] * 1.5)}>
            <Board
              g={g}
              k={k}
              glueSide={k === 1 ? v(ch.glueFilm) * (1 - drop) : 0}
              dentAmt={k === N - 1 ? dent : 0}
              stain={stain}
              seamGlow={k < N - 1 ? v(ch.closeGlow) : 0}
            />
          </g>
        ) : null))}
        {/* blotches where the beads were, under the stain */}
        {stain > 0.01 &&
          seams.map((p, j) => (
            <g key={j} opacity={stain}>
              <path d={`M${p[0]},${p[1]} L${p[0] + D[0]},${p[1] + D[1]}`} stroke="#e9cf9c" strokeWidth={16} strokeLinecap="round" opacity={0.85} />
              {[0.2, 0.5, 0.8].map((f) => (
                <ellipse key={f} cx={p[0] + D[0] * f + 6} cy={p[1] + D[1] * f} rx={15} ry={9} fill="#f0dcae" opacity={0.85} />
              ))}
            </g>
          ))}
        {/* glue beads along the seams */}
        {beads > 0 && stain < 0.99 &&
          seams.map((p, j) => {
            const { grow, from } = beadOf(j);
            if (grow <= 0 || from >= 1) return null;
            const a = add(p, D, from);
            const b = add(p, D, Math.max(from, grow));
            const smearing = j === 2 ? smear : 0;
            return (
              <g key={j} opacity={1 - stain}>
                <g opacity={1 - smearing}>
                <path d={`M${a[0]},${a[1] - 4} L${b[0]},${b[1] - 4}`} stroke={j === 2 ? GLUE : beadColor} strokeWidth={13 * (1 - smearing * 0.5)} strokeLinecap="round" />
                {skin < 0.5 && <path d={`M${a[0] - 3},${a[1] - 8} L${b[0] - 3},${b[1] - 8}`} stroke="#fff8d0" strokeWidth={3} strokeLinecap="round" opacity={0.7} />}
                {skin >= 0.5 && <path d={`M${a[0] - 2},${a[1] - 9} L${b[0] - 2},${b[1] - 9}`} stroke="#f2e6b8" strokeWidth={2} strokeLinecap="round" opacity={0.55 * skin} />}
                {from <= 0.02 && <ellipse cx={p[0]} cy={p[1] - 3} rx={10 * grow} ry={7 * grow} fill={beadColor} />}
                </g>
                {smearing > 0.01 && (
                  <g opacity={smearing * (1 - drop)}>
                    <path
                      d={poly([add(p, [0, -6]), add(p, [70 * smearing, -6]), add(add(p, D), [70 * smearing, -6]), add(add(p, D), [0, -6])])}
                      fill={GLUE}
                      opacity={0.45}
                    />
                    {Array.from({ length: 14 }, (_, i) => {
                      const f = (i % 7) / 7 + 0.05;
                      const off = (Math.floor(i / 7) * 0.5 + 0.25) * 70 * smearing;
                      return <circle key={i} cx={p[0] + D[0] * f + off} cy={p[1] + D[1] * f - 6} r={3.2} fill="#c9a52a" />;
                    })}
                  </g>
                )}
              </g>
            );
          })}
        {/* the chisel lifting seam 1's bead, the scraper on seam 2 */}
        {chisel > 0.01 && chisel < 0.99 && (
          <g transform={`translate(${seams[0][0] + D[0] * chisel},${seams[0][1] + D[1] * chisel - 10})`}>
            <path d="M-6,0 L6,0 L10,-46 L-10,-46 Z" fill={`url(#${ID}-steelV)`} stroke="#3b4146" strokeWidth={1.5} />
            <rect x={-11} y={-110} width={22} height={66} rx={6} fill="#9a5b2e" stroke="#5c3416" strokeWidth={1.5} />
            <path d={`M4,-4 q18,-6 16,-22 q-2,-10 -12,-6`} fill="none" stroke={beadColor} strokeWidth={7} strokeLinecap="round" />
          </g>
        )}
        {scrape > 0.01 && scrape < 0.99 && (
          <g transform={`translate(${seams[1][0] + D[0] * scrape},${seams[1][1] + D[1] * scrape - 8}) rotate(-12)`}>
            <path d="M-38,0 L38,0 L50,-34 L-26,-34 Z" fill={`url(#${ID}-steelV)`} stroke="#3b4146" strokeWidth={1.5} />
            <path d={`M10,-4 q16,-4 14,-18`} fill="none" stroke={beadColor} strokeWidth={6} strokeLinecap="round" />
          </g>
        )}
        {/* the wet rag */}
        {v(ch.rag) > 0.01 && wipe < 0.98 && (
          <g transform={`translate(${seams[2][0] + D[0] * 0.45 + 70 * smear},${seams[2][1] + D[1] * 0.45 - 14 - 46 * (1 - v(ch.rag))})`} opacity={smooth(v(ch.rag)) * (1 - smooth((wipe - 0.85) / 0.13))}>
            <path d="M-38,-6 Q-30,-30 0,-28 Q34,-34 40,-8 Q30,12 0,8 Q-30,14 -38,-6 Z" fill="#7d93a8" stroke="#43566a" strokeWidth={2} />
            <path d="M-20,-14 Q0,-20 22,-12" fill="none" stroke="#a9bccd" strokeWidth={3} />
          </g>
        )}
        {/* cauls and their clamps */}
        {caulO > 0.01 && (
          <g opacity={caulO}>
            {[topCaulY, botCaulY].map((y, i) => (
              <g key={i}>
                <rect x={caulL} y={y} width={caulR - caulL} height={26} rx={3} fill="#8a6a46" stroke="#4b3520" strokeWidth={2} />
                <rect x={caulL} y={y} width={caulR - caulL} height={8} rx={3} fill="#a7845a" />
              </g>
            ))}
            {[caulL + 34, caulR - 34].map((x, i) => (
              <g key={i}>
                <rect x={x - 6} y={topCaulY - 22} width={12} height={botCaulY + 48 - topCaulY} fill={`url(#${ID}-steelV)`} stroke="#3b4146" strokeWidth={1.5} />
                <rect x={x - 22} y={topCaulY - 30} width={44} height={10} rx={3} fill="#5f676d" />
                <rect x={x - 22} y={botCaulY + 40} width={44} height={12} rx={4} fill={`url(#${ID}-handle)`} />
              </g>
            ))}
          </g>
        )}
        {/* clamp jaws, pads and handle, beside the panel */}
        {clampIn > 0.01 && (
          <g opacity={smooth(clampIn * 1.5)} transform={`translate(0,${closeIn + clampDrop})`}>
            {(() => {
              const off: Pt = [D[0] * 0.55, D[1] * 0.55];
              const jawTop = BASE + off[1] - T - 14;
              const jh = cg.y + 40 - jawTop;
              const lx = cg.left - (1 - squeeze) * 30;
              const rx = cg.right + (1 - squeeze) * 30 + squeezeIn;
              const hx = rx + 70;
              const sq = Math.cos(turn * 6.28 * 2) * 0.35 + 0.65;
              return (
                <g>
                  <rect x={lx - 30} y={jawTop} width={30} height={jh} rx={4} fill={`url(#${ID}-steelV)`} stroke="#4a5156" strokeWidth={1.5} />
                  <rect x={rx} y={jawTop} width={30} height={jh} rx={4} fill={`url(#${ID}-steelV)`} stroke="#4a5156" strokeWidth={1.5} />
                  <line x1={rx + 30} y1={jawTop + 22} x2={hx} y2={jawTop + 22} stroke="#b9c0c5" strokeWidth={7} />
                  <rect x={hx} y={jawTop + 22 - 17 * sq} width={60} height={34 * sq} rx={12 * sq} fill={`url(#${ID}-handle)`} stroke="#6e1f1a" strokeWidth={1.5} />
                  {padIn > 0.01 &&
                    [lx, rx - PAD].map((x, i) => (
                      <rect key={i} x={x} y={jawTop + 4 - (1 - padIn) * 90} width={PAD} height={T + 16} rx={2} fill={END} stroke={RIM} strokeWidth={1.5} opacity={smooth(padIn * 1.4)} />
                    ))}
                </g>
              );
            })()}
          </g>
        )}
        {/* steam off the dent */}
        {v(ch.steam) > 0.01 && v(ch.steam) < 1 &&
          [0, 1, 2, 3, 4].map((i) => {
            const t = clamp(v(ch.steam) * 1.6 - i * 0.15);
            if (t <= 0 || t >= 1) return null;
            const g = geo[N - 1];
            const m = add(g.br, D, 0.55);
            return <circle key={i} cx={m[0] - 14 + Math.sin(t * 6 + i) * 6} cy={m[1] - T / 2 - 10 - t * 70} r={5 + t * 9} fill="#e8eef2" opacity={0.55 * (1 - t)} />;
          })}
        {/* side pressure arrows and where it goes */}
        <Arrow x1={panelL - 150} y1={BASE - T / 2} x2={panelL - 40} y2={BASE - T / 2} o={v(ch.sideArrows)} color={INK} />
        <Arrow x1={panelR + 150} y1={BASE - T / 2} x2={panelR + 40} y2={BASE - T / 2} o={v(ch.sideArrows)} color={INK} />
        <Arrow x1={CX} y1={BASE - T - 14} x2={CX} y2={BASE - T - 120} o={v(ch.upArrow) > 0 ? 1 : 0} p={v(ch.upArrow)} color={BAD_LIT} />
        {/* the board widths adding up */}
        {v(ch.widths) > 0.01 &&
          [0, 1, 2, 3].map((k) => {
            const p = stag(v(ch.widths), k, 5, 1.3);
            if (p <= 0) return null;
            const g = geo[k];
            const y = BASE + 26;
            return (
              <g key={k} opacity={smooth(p * 2)}>
                <Arrow x1={g.bl[0] + W / 2} y1={y} x2={g.bl[0] + 6} y2={y} w={4} p={p} color={DIM} />
                <Arrow x1={g.bl[0] + W / 2} y1={y} x2={g.br[0] - 6} y2={y} w={4} p={p} color={DIM} />
              </g>
            );
          })}
        {(() => {
          const p = stag(v(ch.widths), 4, 5, 1.3);
          if (p <= 0) return null;
          const y = BASE + 56;
          return (
            <g opacity={smooth(p * 2)}>
              <Arrow x1={CX} y1={y} x2={panelL} y2={y} w={5} p={p} color={INK} />
              <Arrow x1={CX} y1={y} x2={panelR} y2={y} w={5} p={p} color={INK} />
            </g>
          );
        })()}
        {/* width of one board against the top */}
        {v(ch.wider) > 0.01 && v(ch.l0Out) < 1 && (
          <g opacity={1 - v(ch.l0Out)}>
            <Arrow x1={panelL + W / 2} y1={BASE + 30} x2={panelL + 4} y2={BASE + 30} w={5} p={v(ch.wider)} color={DIM} />
            <Arrow x1={panelL + W / 2} y1={BASE + 30} x2={panelL + W - 4} y2={BASE + 30} w={5} p={v(ch.wider)} color={DIM} />
          </g>
        )}
      </Camera>

      {/* ---------------- words, in stage space ---------------- */}
      {(() => {
        const o = v(ch.one) * (1 - v(ch.l0Out));
        const p = toScreen([panelL + W / 2, BASE - T - 18]);
        return (
          <Label x={p[0]} y={p[1]} size={34} opacity={o}>
            1×8
          </Label>
        );
      })()}
      <Label x={760} y={186} size={36} opacity={smooth(v(ch.outline)) * (1 - v(ch.l0Out))}>
        table top
      </Label>
      <Label x={640} y={520} size={30} color={DIM} opacity={v(ch.bottoms) * (1 - v(ch.l0Out))}>
        + both compartment bottoms
      </Label>
      {v(ch.buy) > 0.01 && v(ch.buyOut) < 1 && (
        <g opacity={v(ch.buy) * (1 - v(ch.buyOut))}>
          <Label x={720} y={300} size={36} color={INK}>
            buy it wide
          </Label>
          <Cross x={900} y={288} s={1.4} opacity={v(ch.buyX)} />
        </g>
      )}
      <Label x={640} y={96} size={34} opacity={v(ch.longLbl)}>
        long grain to long grain
      </Label>
      {v(ch.pull) > 0.01 && v(ch.pullOut) < 1 && (
        <g opacity={v(ch.pull) * (1 - v(ch.pullOut))}>
          <Arrow x1={seam1[0] - 120} y1={seam1[1] + 30} x2={seam1[0] - 250} y2={seam1[1] + 30} w={8} color={INK} />
          <Arrow x1={seam1[0] + 120} y1={seam1[1] + 30} x2={seam1[0] + 250} y2={seam1[1] + 30} w={8} color={INK} />
          {/* the wood tears beside the glue line, not along it */}
          {(() => {
            const q = toScreen([geo[1].br[0] - 46, geo[1].br[1]]);
            const pts: Pt[] = [
              [0, 0],
              [-6, -12],
              [5, -24],
              [-4, -36],
              [7, -46],
              [-2, -58],
            ];
            const n = Math.max(1, Math.round(pts.length * v(ch.crack)));
            const d = pts
              .slice(0, n)
              .map((p, i) => `${i ? 'L' : 'M'}${q[0] + p[0]},${q[1] + p[1] * (cam.k / 2.1)}`)
              .join('');
            return <path d={d} fill="none" stroke="#2a1606" strokeWidth={6} strokeLinejoin="round" />;
          })()}
          <Label x={640} y={96} size={38} opacity={v(ch.crack)}>
            glue ≥ wood
          </Label>
        </g>
      )}
      <Label x={640} y={96} size={38} opacity={v(ch.slideLbl)}>
        can slide
      </Label>
      <Label x={CX + 26} y={BASE - T - 150} size={32} anchor="start" opacity={v(ch.upArrow) * (1 - v(ch.cupLbl))}>
        side pressure goes up
      </Label>
      <Label x={640} y={150} size={38} color={BAD_LIT} opacity={v(ch.cupLbl)}>
        cupped panel
      </Label>
      <Label x={1200} y={92} size={22} anchor="end" color={DIM} weight={600} opacity={v(ch.cupLbl)}>
        bow exaggerated
      </Label>
      <Label x={640} y={150} size={36} opacity={v(ch.caulLbl) * (1 - v(ch.cupLbl))}>
        caul = stiff bar
      </Label>
      <Label x={640} y={200} size={36} color={GOOD_LIT} opacity={v(ch.flatLbl)}>
        flat
      </Label>
      {(() => {
        const p = toScreen([panelR + 70, BASE + D[1] * 0.55 - T - 40]);
        return (
          <Label x={Math.min(p[0] + 40, 1130)} y={Math.max(p[1] - 10, 80)} size={32} opacity={v(ch.padLbl) * (1 - smooth(padOff * 2)) * (cam.k < 1.2 ? 1 : 0)}>
            scrap pad
          </Label>
        );
      })()}
      <Label x={880} y={120} size={36} color={BAD_LIT} opacity={v(ch.dentLbl)}>
        no pad = dent
      </Label>
      <Label x={880} y={166} size={30} color={DIM} weight={600} opacity={v(ch.steam) > 0 ? v(ch.dentLbl) : 0}>
        steamed out later
      </Label>
      {(() => {
        const o = v(ch.fullLbl);
        if (o <= 0.01) return null;
        return (
          <g>
            <Tick x={seams[1][0] + D[0] * 0.5 + 40} y={seams[1][1] + D[1] * 0.5 - 6} s={1.2} opacity={o} />
            <Label x={640} y={170} size={36} color={GOOD_LIT} opacity={o}>
              bead = full joint
            </Label>
          </g>
        );
      })()}
      <Label x={640} y={170} size={36} color={BAD_LIT} opacity={stain}>
        blotches under stain
      </Label>
      <Label x={640} y={150} size={34} opacity={v(ch.offLbl) * (1 - drop)}>
        skins over → chisel or scrape
      </Label>
      <Label x={1000} y={214} size={30} opacity={v(ch.ragLbl) * (1 - drop)}>
        damp cloth: often advised
      </Label>
      <Label x={1000} y={214} size={30} color={BAD_LIT} opacity={v(ch.smearX) * (1 - drop)}>
        but a smear sinks into the pores
      </Label>
      <Cross x={seams[2][0] + D[0] * 0.75 + 110} y={seams[2][1] + D[1] * 0.75 - 30} s={1.1} opacity={v(ch.smearX) * (1 - drop)} />
      <Label x={640} y={160} size={38} opacity={v(ch.panelLbl)}>
        one flat panel
      </Label>
      <Label x={CX + D[0] / 2} y={BASE - T + D[1] / 2 + 14} size={44} weight={800} opacity={v(ch.topLbl)}>
        table top
      </Label>
      {v(ch.next) > 0.01 && (
        <g opacity={v(ch.next)}>
          <Tenon x={1060} y={120} w={110} h={40} angle={-8 + 6 * Math.sin(life * 40)} />
          <Label x={1060} y={196} size={34}>
            next: joints
          </Label>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
