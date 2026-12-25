// Skip the Giant Model, chapter 2: two camera photos are cut into blue patch tokens above a row of amber word tokens; threads of attention run both ways, each token keeps what it had plus an update, the layer stacks six deep, and the ablation bars rise beside it.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AMBER, AMBER_HI, BLUE, BLUE_HI, BenchPhoto, FONT, GREEN, Label, SOFT, WordPill, benchTiles, clamp, lerp, mix, pictureInk, pillW, stag,
} from './cast';
import type { View } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'turbovla-2';

// ── the field, in its home layout ──
const TS = 36;
const COLS = 8;
const ROWS = 6;
const GW = TS * COLS;
const GH = TS * ROWS;
const GY = 100;
const MAIN_X = [352, 300];
const WRIST_X = [640, 692];
const TILES: Record<View, number[]> = { main: benchTiles('main', COLS, ROWS), wrist: benchTiles('wrist', COLS, ROWS) };
const TAG: Record<View, string> = { main: '#2dd4bf', wrist: '#f1f5f9' };
const WORDS = ['pick', 'up', 'the', 'black', 'bowl', 'and', 'put', 'it', 'on', 'the', 'plate'];
const WSIZE = 24;
const WY = 404;
const WX = (() => {
  const ws = WORDS.map((w) => pillW(w, WSIZE));
  const total = ws.reduce((a, b) => a + b, 0) + (WORDS.length - 1) * 8;
  let x = 640 - total / 2;
  return ws.map((w) => {
    const c = x + w / 2;
    x += w + 8;
    return c;
  });
})();
const FRAME = { x: 120, y: 48, w: 1040, h: 428 };

// what each word and each patch is about (a sketch, for drawing the threads)
type Obj = 'bowl' | 'plate' | 'grip' | null;
const OBJ_AT: Record<View, Record<'bowl' | 'plate' | 'grip', [number, number]>> = {
  main: { bowl: [0.34, 0.6], plate: [0.67, 0.72], grip: [0.34, 0.22] },
  wrist: { bowl: [0.46, 0.5], plate: [0.88, 0.9], grip: [0.46, 0.06] },
};
const WORD_OBJ: Obj[] = ['grip', 'grip', null, 'bowl', 'bowl', null, 'grip', 'bowl', 'plate', null, 'plate'];
const WORD_OF: Record<'bowl' | 'plate' | 'grip', number> = { bowl: 4, plate: 10, grip: 0 };
const tileUV = (i: number): [number, number] => [((i % COLS) + 0.5) / COLS, (Math.floor(i / COLS) + 0.5) / ROWS];
const nearest = (view: View, i: number): { obj: 'bowl' | 'plate' | 'grip'; d: number } => {
  const [u, v] = tileUV(i);
  let best: { obj: 'bowl' | 'plate' | 'grip'; d: number } = { obj: 'bowl', d: 9 };
  (['bowl', 'plate', 'grip'] as const).forEach((o) => {
    const [a, b] = OBJ_AT[view][o];
    const d = Math.hypot(u - a, (v - b) * 0.8);
    if (d < best.d) best = { obj: o, d };
  });
  return best;
};
// relevance of each patch to the task (bowl and plate glow amber)
const RELEVANT: Record<View, number[]> = {
  main: TILES.main.map((_, i) => {
    const n = nearest('main', i);
    return n.obj === 'grip' ? 0 : clamp(1 - n.d / 0.2);
  }),
  wrist: TILES.wrist.map((_, i) => {
    const n = nearest('wrist', i);
    return n.obj === 'grip' ? 0 : clamp(1 - n.d / 0.3);
  }),
};
const rand = mulberry32(2207);
interface Thread { w: number; view: View; tile: number; weight: number }
// words → patches: 3 threads per word, heavier for words that name a thing
const UP: Thread[] = WORDS.flatMap((_, w) => {
  const obj = WORD_OBJ[w];
  return [0, 1, 2].map((k) => {
    const view: View = k < 2 ? 'main' : 'wrist';
    let tile: number;
    if (obj) {
      const ranked = TILES[view].map((_, i) => ({ i, d: Math.hypot(tileUV(i)[0] - OBJ_AT[view][obj][0], tileUV(i)[1] - OBJ_AT[view][obj][1]) })).sort((a, b) => a.d - b.d);
      tile = ranked[k === 1 ? 1 + Math.floor(rand() * 3) : Math.floor(rand() * 2)].i;
    } else tile = Math.floor(rand() * COLS * ROWS);
    return { w, view, tile, weight: obj ? 3.2 + rand() * 1.6 : 1.2 + rand() * 0.6 };
  });
});
// patches → words: one thread from every patch, to the word for what it shows
const DOWN: Thread[] = (['main', 'wrist'] as const).flatMap((view) =>
  TILES[view].map((_, tile) => {
    const n = nearest(view, tile);
    const close = n.d < (view === 'main' ? 0.18 : 0.28);
    return { w: close ? WORD_OF[n.obj] : Math.floor(rand() * WORDS.length), view, tile, weight: close ? 2.2 : 1 };
  }),
);

// the patch and the word followed into the residual add
const PICK_TILE = 3 * COLS + 2; // main view, on the bowl
const PICK_WORD = 4; // "bowl"

// ablation (Table 5, LIBERO average); axis from 95 to 98
const ABL = [
  { v: 96.3, name: ['glued', 'together'], wire: 'none' as const, color: SOFT },
  { v: 96.8, name: ['words', '→ image'], wire: 'up' as const, color: AMBER },
  { v: 97.2, name: ['image', '→ words'], wire: 'down' as const, color: BLUE },
  { v: 97.6, name: ['both', 'ways'], wire: 'both' as const, color: GREEN },
];
const AX_X = 712;
const BASE_Y = 392;
const PX_PT = 96; // pixels per percentage point
const BAR_X0 = 790;
const BAR_PITCH = 126;
const BAR_W = 84;

// the field's place once it moves aside: scaled about the origin
const ASIDE = { k: 0.5, x: 302 - 640 * 0.5, y: 268 - 262 * 0.5 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const cam = tl.channel<CameraState>('cam', { x: 640, y: 214, k: 1.3 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.at(1) - 0.3, dur: 1.4, ease: ease.move });

  // line 0
  const photo = tl.channel('photo', 0);
  const cut = tl.channel('cut', 0);
  const tok = tl.channel('tok', 0);
  const tags = tl.channel('tags', 0);
  const sep = tl.channel('sep', 0);
  tl.tween(photo, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(cut, 1, { at: voice.on(0, 'spatial'), dur: 0.6, ease: ease.draw });
  tl.tween(tok, 1, { at: voice.on(0, 'patch'), dur: 0.8, ease: ease.move });
  tl.tween(tags, 1, { at: voice.on(0, 'learned'), dur: 0.9, ease: ease.linear });
  tl.tween(sep, 1, { at: voice.on(0, 'keeps'), dur: 1.3, ease: ease.move });

  // line 1
  const words = tl.channel('words', 0);
  const bObj = tl.channel('bObj', 0);
  const bAttr = tl.channel('bAttr', 0);
  const bRel = tl.channel('bRel', 0);
  const brackets = tl.channel('brackets', 1);
  tl.tween(words, 1, { at: voice.on(1, 'complete') - 0.05, dur: voice.after(1, 'tokens') - voice.on(1, 'complete'), ease: ease.linear });
  tl.tween(bObj, 1, { at: voice.on(1, 'objects') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bAttr, 1, { at: voice.on(1, 'attributes') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(bRel, 1, { at: voice.on(1, 'spatial') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(brackets, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.linear });

  // line 2
  const frame = tl.channel('frame', 0);
  const up = tl.channel('up', 0);
  const wTint = tl.channel('wTint', 0);
  tl.tween(frame, 1, { at: voice.on(2, 'each') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(up, 1, { at: voice.on(2, 'look'), dur: 1.3, ease: ease.draw });
  tl.tween(wTint, 1, { at: voice.on(2, 'every'), dur: 1.8, ease: ease.move });

  // line 3
  const down = tl.channel('down', 0);
  const pTint = tl.channel('pTint', 0);
  tl.tween(down, 1, { at: voice.on(3, 'image') - 0.05, dur: 1.3, ease: ease.draw });
  tl.tween(pTint, 1, { at: voice.on(3, 'take'), dur: 1.4, ease: ease.move });
  const threads = tl.channel('threads', 1);
  tl.tween(threads, 0, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.linear });

  // line 4: aside, and the residual add
  const aside = tl.channel('aside', 0);
  const res = tl.channel('res', 0);
  const slice = tl.channel('slice', 0);
  const keep = tl.channel('keep', 0);
  tl.tween(aside, 1, { at: voice.at(4) - 0.05, dur: 1.1, ease: ease.move });
  tl.tween(res, 1, { at: voice.on(4, 'adds'), dur: 0.9, ease: ease.move });
  tl.tween(slice, 1, { at: voice.on(4, 'updates back') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(keep, 1, { at: voice.on(4, 'without') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(res, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.linear });

  // line 5: six layers, each followed by a text encoder layer (self-attention, then feed-forward)
  const stack = tl.channel('stack', 0);
  const ff = tl.channel('ff', 0);
  const txtLayer = tl.channel('txtLayer', 0);
  const selfAtt = tl.channel('selfAtt', 0);
  tl.tween(txtLayer, 1, { at: voice.on(5, 'text encoder') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(selfAtt, 1, { at: voice.on(5, 'self-attention') - 0.05, dur: 1.0, ease: ease.draw });
  const count = tl.channel('count', 0);
  tl.tween(stack, 1, { at: voice.on(5, 'repeats') - 0.1, dur: voice.after(5, 'layers') - voice.on(5, 'repeats'), ease: ease.linear });
  tl.tween(ff, 1, { at: voice.on(5, 'feed-forward') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(count, 1, { at: voice.on(5, 'repeats') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(count, 0, { at: voice.end(5) + 0.2, dur: 0.5, ease: ease.linear });

  // line 6, 7: the ablation bars
  const bars = [0, 1, 2, 3].map((i) => tl.channel(`bar${i}`, 0));
  const ax = tl.channel('ax', 0);
  tl.tween(ax, 1, { at: voice.on(6, 'concatenation') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(bars[0], 1, { at: voice.on(6, 'concatenation'), dur: voice.after(6, 'three') - voice.on(6, 'concatenation'), ease: ease.move });
  tl.tween(bars[1], 1, { at: voice.on(6, 'one-way'), dur: voice.after(6, 'eight') - voice.on(6, 'one-way'), ease: ease.move });
  tl.tween(bars[2], 1, { at: voice.on(6, 'and ninety') , dur: voice.after(6, 'two') - voice.on(6, 'and ninety'), ease: ease.move });
  tl.tween(bars[3], 1, { at: voice.on(7, 'bidirectional'), dur: voice.after(7, 'percent') - voice.on(7, 'bidirectional'), ease: ease.move });
  const names = [0, 1, 2, 3].map((i) => tl.channel(`name${i}`, 0));
  tl.tween(names[0], 1, { at: voice.on(6, 'concatenation') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(names[1], 1, { at: voice.on(6, 'words to image') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(names[2], 1, { at: voice.on(6, 'image to words') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(names[3], 1, { at: voice.on(7, 'bidirectional') + 0.2, dur: 0.5, ease: ease.enter });
  const tagName = tl.channel('tagName', 0);
  tl.tween(tagName, 1, { at: voice.on(0, 'view embedding') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tagName, 0, { at: voice.end(0) + 0.2, dur: 0.5, ease: ease.linear });
  const knowsTask = tl.channel('knowsTask', 0);
  const knowsScene = tl.channel('knowsScene', 0);
  tl.tween(knowsTask, 1, { at: voice.on(7, 'vision') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(knowsScene, 1, { at: voice.on(7, 'language') - 0.05, dur: 0.6, ease: ease.enter });

  return { tl, cam, life, photo, cut, tok, tags, sep, words, bObj, bAttr, bRel, brackets, frame, up, wTint, down, pTint, threads, aside, res, slice, keep, stack, ff, count, bars, ax, knowsTask, knowsScene, txtLayer, selfAtt, names, tagName };
}
const scene = buildScene();

const tileXY = (view: View, i: number, sep: number): [number, number] => {
  const x0 = lerp(view === 'main' ? MAIN_X[0] : WRIST_X[0], view === 'main' ? MAIN_X[1] : WRIST_X[1], sep);
  return [x0 + ((i % COLS) + 0.5) * TS, GY + (Math.floor(i / COLS) + 0.5) * TS];
};
const thread = (x1: number, y1: number, x2: number, y2: number) => `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`;

function Wire({ x, y, kind, color }: { x: number; y: number; kind: 'none' | 'up' | 'down' | 'both'; color: string }) {
  // a tiny picture of the wiring: picture block on top, word strip under it
  return (
    <g>
      <rect x={x - 26} y={y} width={52} height={14} rx={3} fill={BLUE} />
      <rect x={x - 26} y={y + 30} width={52} height={12} rx={6} fill={AMBER} />
      {(kind === 'up' || kind === 'both') && <path d={`M${x - 10},${y + 28} L${x - 10},${y + 17} M${x - 15},${y + 21} L${x - 10},${y + 16} L${x - 5},${y + 21}`} stroke={color === SOFT ? AMBER : color === GREEN ? AMBER : color} strokeWidth={2.5} fill="none" />}
      {(kind === 'down' || kind === 'both') && <path d={`M${x + 10},${y + 16} L${x + 10},${y + 27} M${x + 5},${y + 23} L${x + 10},${y + 28} L${x + 15},${y + 23}`} stroke={BLUE_HI} strokeWidth={2.5} fill="none" />}
      {kind === 'none' && <line x1={x - 26} y1={y + 22} x2={x + 26} y2={y + 22} stroke={SOFT} strokeWidth={2} strokeDasharray="3 4" />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const photo = s.get(scene.photo);
  const cut = s.get(scene.cut);
  const tok = s.get(scene.tok);
  const tags = s.get(scene.tags);
  const sep = s.get(scene.sep);
  const words = s.get(scene.words);
  const bObj = s.get(scene.bObj);
  const bAttr = s.get(scene.bAttr);
  const bRel = s.get(scene.bRel);
  const brackets = s.get(scene.brackets);
  const frame = s.get(scene.frame);
  const up = s.get(scene.up);
  const wTint = s.get(scene.wTint);
  const down = s.get(scene.down);
  const pTint = s.get(scene.pTint);
  const threads = s.get(scene.threads);
  const aside = s.get(scene.aside);
  const res = s.get(scene.res);
  const slice = s.get(scene.slice);
  const keep = s.get(scene.keep);
  const stack = s.get(scene.stack);
  const ff = s.get(scene.ff);
  const count = s.get(scene.count);
  const bars = scene.bars.map((b) => s.get(b));
  const ax = s.get(scene.ax);
  const knowsTask = s.get(scene.knowsTask);
  const knowsScene = s.get(scene.knowsScene);
  const txtLayer = s.get(scene.txtLayer);
  const selfAtt = s.get(scene.selfAtt);
  const names = scene.names.map((n) => s.get(n));
  const tagName = s.get(scene.tagName);

  const k = lerp(1, ASIDE.k, aside);
  const tx = lerp(0, ASIDE.x, aside);
  const ty = lerp(0, ASIDE.y, aside);
  const small = clamp((k - 0.8) / 0.2); // text inside the field only while it is full size
  const breathe = 1 + 0.008 * Math.sin(life * 1.1);
  const nLayers = Math.min(6, 1 + Math.floor(stack * 5.999));
  const ffPulse = ff > 0 && ff < 1 ? Math.max(0, Math.sin(ff * Math.PI * 6)) : 0;

  // ── one layer of the field ──
  const grids = (['main', 'wrist'] as const).map((view) => {
    const x0 = lerp(view === 'main' ? MAIN_X[0] : WRIST_X[0], view === 'main' ? MAIN_X[1] : WRIST_X[1], sep);
    const gap = 5 * tok;
    return (
      <g key={view}>
        <BenchPhoto id={`${ID}-${view}`} x={x0} y={GY} w={GW} h={GH} view={view} opacity={photo * (1 - tok)} />
        {tok > 0 &&
          TILES[view].map((b, i) => {
            const c = i % COLS;
            const r = Math.floor(i / COLS);
            const tint = pTint * RELEVANT[view][i];
            const fill = mix(pictureInk(b), AMBER, tint * 0.6);
            return (
              <g key={i} opacity={tok}>
                <rect x={x0 + c * TS + gap / 2} y={GY + r * TS + gap / 2} width={TS - gap} height={TS - gap} rx={7 * tok} fill={fill}
                  stroke={mix(BLUE, AMBER_HI, tint)} strokeWidth={1.2 + tint * 1.5} />
                {tags > 0 && (
                  <circle cx={x0 + c * TS + gap / 2 + 6} cy={GY + r * TS + gap / 2 + 6} r={4.6 * stag(tags, (view === 'main' ? 0 : 48) + i, 96, 12)} fill={TAG[view]} />
                )}
              </g>
            );
          })}
        {cut > 0 && tok < 1 && (
          <g stroke="#0a0e1a" strokeWidth={2} opacity={1 - tok}>
            {Array.from({ length: COLS - 1 }, (_, c) => <line key={`c${c}`} x1={x0 + (c + 1) * TS} y1={GY} x2={x0 + (c + 1) * TS} y2={GY + GH * cut} />)}
            {Array.from({ length: ROWS - 1 }, (_, r) => <line key={`r${r}`} x1={x0} y1={GY + (r + 1) * TS} x2={x0 + GW * cut} y2={GY + (r + 1) * TS} />)}
          </g>
        )}
        <Label x={x0 + GW / 2} y={GY - 18} text={view === 'main' ? 'main view' : 'wrist view'} size={28} color={TAG[view]} opacity={photo * small} />
        {tagName > 0.001 && (
          <g opacity={tagName}>
            <circle cx={x0 + GW / 2 - 82} cy={GY + GH + 34} r={7} fill={TAG[view]} />
            <Label x={x0 + GW / 2 - 68} y={GY + GH + 42} anchor="start" text={view === 'main' ? 'main-view tag' : 'wrist-view tag'} size={22} color={TAG[view]} />
          </g>
        )}
        {sep > 0 && <rect x={x0 - 8} y={GY - 8} width={GW + 16} height={GH + 16} rx={12} fill="none" stroke={TAG[view]} strokeOpacity={0.45 * sep} strokeWidth={2} />}
      </g>
    );
  });

  const wordRow = WORDS.map((w, i) => {
    const p = stag(words, i, WORDS.length, 2);
    const glow = ffPulse;
    return (
      <g key={i} opacity={p}>
        {small > 0.01 ? (
          <WordPill x={WX[i]} y={WY + (1 - p) * 10} text={w} size={WSIZE} tint={wTint} glow={glow} />
        ) : null}
        {small < 0.99 && (
          <rect x={WX[i] - pillW(w, WSIZE) / 2} y={WY - 18} width={pillW(w, WSIZE)} height={37} rx={18} fill={mix('#7a4f12', '#2a5f96', wTint * 0.7)} stroke={AMBER} strokeWidth={2.5} opacity={1 - small} />
        )}
        {small < 0.99 && glow > 0 && <rect x={WX[i] - pillW(w, WSIZE) / 2 - 8} y={WY - 26} width={pillW(w, WSIZE) + 16} height={53} rx={26} fill={AMBER} opacity={0.35 * glow} />}
      </g>
    );
  });

  // threads
  const upPaths = threads > 0 && up > 0
    ? UP.map((t, i) => {
        const [px, py] = tileXY(t.view, t.tile, sep);
        const p = clamp(up * 1.4 - (i % 11) * 0.04);
        return <path key={`u${i}`} d={thread(WX[t.w], WY - 20, px, py + 10)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={AMBER} strokeWidth={t.weight} strokeOpacity={0.55 - 0.3 * clamp(down * 2)} fill="none" strokeLinecap="round" />;
      })
    : null;
  const downPaths = threads > 0 && down > 0
    ? DOWN.map((t, i) => {
        const [px, py] = tileXY(t.view, t.tile, sep);
        const p = clamp(down * 1.3 - (i % 16) * 0.02);
        return <path key={`d${i}`} d={thread(px, py + 10, WX[t.w], WY - 20)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={BLUE_HI} strokeWidth={t.weight} strokeOpacity={t.weight > 1.5 ? 0.42 : 0.1} fill="none" strokeLinecap="round" />;
      })
    : null;

  // brackets for line 1
  const bracket = (x1: number, x2: number, yy: number, dir: 1 | -1, label: string, o: number, key: string) =>
    o > 0.001 ? (
      <g key={key} opacity={o * brackets}>
        <path d={`M${x1},${yy} L${x1},${yy + 8 * dir} L${x2},${yy + 8 * dir} L${x2},${yy}`} stroke={AMBER_HI} strokeWidth={2.5} fill="none" />
        <Label x={(x1 + x2) / 2} y={yy + (dir > 0 ? 38 : -14)} text={label} size={24} color={AMBER_HI} />
      </g>
    ) : null;
  const wEdge = (i: number) => [WX[i] - pillW(WORDS[i], WSIZE) / 2, WX[i] + pillW(WORDS[i], WSIZE) / 2];

  const layer = (
    <g>
      {frame > 0 && (
        <g opacity={frame}>
          <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx={22} fill={stack > 0 ? '#121a2a' : '#ffffff'} fillOpacity={stack > 0 ? 1 : 0.025} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2.5}
            pathLength={1} strokeDasharray={`${frame} 1`} />
          <Label x={FRAME.x + 24} y={FRAME.y + 36} anchor="start" text="fusion layer" size={26} color={SOFT} opacity={small} />
        </g>
      )}
      {upPaths}
      {downPaths}
      {grids}
      {wordRow}
      {bracket(wEdge(4)[0], wEdge(4)[1], WY + 24, 1, 'object', bObj, 'o1')}
      {bracket(wEdge(10)[0], wEdge(10)[1], WY + 24, 1, 'object', bObj, 'o2')}
      {bracket(wEdge(3)[0], wEdge(3)[1], WY - 24, -1, 'attribute', bAttr, 'a')}
      {bracket(wEdge(8)[0], wEdge(8)[1], WY - 24, -1, 'spatial relation', bRel, 'r')}
      <Label x={WX[0] - pillW(WORDS[0], WSIZE) / 2} y={WY + 58} anchor="start" text="an example instruction" size={20} color={AMBER} italic weight={500} opacity={clamp(words * 3 - 2) * small} />
    </g>
  );

  // copies behind, for the stack of six
  const copies: JSX.Element[] = [];
  for (let c = 5; c >= 1; c--) {
    const p = clamp(stack * 5 - (c - 1));
    if (p <= 0) continue;
    const ox = c * 17 * p;
    const oy = -c * 15 * p;
    copies.push(
      <g key={c} transform={`translate(${ox / k},${oy / k})`} opacity={p * 0.92}>
        <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx={22} fill="#141b2b" stroke={SOFT} strokeOpacity={0.45} strokeWidth={3} />
        <rect x={MAIN_X[1]} y={GY} width={GW} height={GH} rx={10} fill={mix('#2a5f96', AMBER, 0.25 * pTint)} opacity={0.8} />
        <rect x={WRIST_X[1]} y={GY} width={GW} height={GH} rx={10} fill={mix('#2a5f96', AMBER, 0.25 * pTint)} opacity={0.8} />
        <rect x={WX[0] - 40} y={WY - 18} width={WX[10] - WX[0] + 80} height={36} rx={18} fill={mix('#7a4f12', '#2a5f96', 0.5 * wTint)} stroke={AMBER} strokeWidth={2.5} opacity={0.9} />
      </g>,
    );
  }

  // the residual add, to the right
  const [tpx, tpy] = tileXY('main', PICK_TILE, sep);
  const fieldToStage = (x: number, y: number): [number, number] => [tx + x * k, ty + y * k];
  const [spx, spy] = fieldToStage(tpx, tpy);
  const [swx, swy] = fieldToStage(WX[PICK_WORD], WY);
  const R_PATCH = { x: 724, y: 200 };
  const R_WORD = { x: 724, y: 336 };
  const SOLID = 230;
  const SLICE = 56;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <linearGradient id={`${ID}-pbar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE_HI} />
          <stop offset="1" stopColor="#2c6db0" />
        </linearGradient>
        <linearGradient id={`${ID}-wbar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={AMBER_HI} />
          <stop offset="1" stopColor="#b8741a" />
        </linearGradient>
      </defs>

      <g transform={`translate(${tx},${ty}) scale(${k})`}>
        <g transform={`translate(640,262) scale(${breathe}) translate(-640,-262)`}>
          {copies}
          {layer}
        </g>
      </g>

      {/* the residual add: keep what you had, plus the update */}
      {res > 0.001 && (
        <g opacity={clamp(res * 1.5)}>
          <path d={`M${spx + 10},${spy} C${spx + 140},${spy} ${R_PATCH.x - 140},${R_PATCH.y} ${R_PATCH.x - 36},${R_PATCH.y}`} stroke={BLUE_HI} strokeWidth={2} strokeDasharray="5 6" fill="none" opacity={0.7} />
          <path d={`M${swx + 20},${swy} C${swx + 160},${swy} ${R_WORD.x - 140},${R_WORD.y} ${R_WORD.x - 44},${R_WORD.y}`} stroke={AMBER_HI} strokeWidth={2} strokeDasharray="5 6" fill="none" opacity={0.7} />
          <circle cx={spx} cy={spy} r={13} fill="none" stroke={BLUE_HI} strokeWidth={2.5} />
          {/* one patch */}
          <rect x={R_PATCH.x - 30} y={R_PATCH.y - 30} width={60} height={60} rx={12} fill={pictureInk(TILES.main[PICK_TILE])} stroke={BLUE_HI} strokeWidth={3} />
          <Label x={R_PATCH.x} y={R_PATCH.y - 46} text="one patch" size={24} color={BLUE_HI} />
          <rect x={R_PATCH.x + 44} y={R_PATCH.y - 20} width={SOLID * res} height={40} rx={6} fill={`url(#${ID}-pbar)`} />
          {slice > 0 && <rect x={lerp(1220, R_PATCH.x + 44 + SOLID + 4, slice)} y={R_PATCH.y - 20} width={SLICE} height={40} rx={6} fill={AMBER} opacity={clamp(slice * 2)} />}
          {/* one word */}
          <WordPill x={R_WORD.x} y={R_WORD.y} text="bowl" size={30} tint={wTint} />
          <rect x={R_WORD.x + 44} y={R_WORD.y - 20} width={SOLID * res} height={40} rx={6} fill={`url(#${ID}-wbar)`} />
          {slice > 0 && <rect x={lerp(1220, R_WORD.x + 44 + SOLID + 4, slice)} y={R_WORD.y - 20} width={SLICE} height={40} rx={6} fill={BLUE} opacity={clamp(slice * 2)} />}
          {/* names for the two parts */}
          <g opacity={slice}>
            <path d={`M${R_PATCH.x + 48 + SOLID + SLICE / 2},${R_PATCH.y - 26} L${R_PATCH.x + 48 + SOLID + SLICE / 2},${R_PATCH.y - 46}`} stroke={SOFT} strokeWidth={2} />
            <Label x={R_PATCH.x + 48 + SOLID + SLICE / 2} y={R_PATCH.y - 56} text="+ what it just learned" size={26} color={SOFT} />
          </g>
          <g opacity={keep}>
            <path d={`M${R_WORD.x + 44},${R_WORD.y + 32} L${R_WORD.x + 44},${R_WORD.y + 40} L${R_WORD.x + 44 + SOLID},${R_WORD.y + 40} L${R_WORD.x + 44 + SOLID},${R_WORD.y + 32}`} stroke={SOFT} strokeWidth={2} fill="none" />
            <Label x={R_WORD.x + 44 + SOLID / 2} y={R_WORD.y + 74} text="keep what you had" size={26} color={SOFT} />
          </g>
        </g>
      )}

      {/* attention names */}
      <g opacity={threads * (1 - aside)}>
        <text x={144} y={196} fontFamily={FONT} fontSize={24} fontWeight={600} fill={AMBER} opacity={clamp(up * 3)}>
          <tspan x={144}>words look</tspan>
          <tspan x={144} dy={30}>at the image</tspan>
        </text>
        <text x={1138} y={196} textAnchor="end" fontFamily={FONT} fontSize={24} fontWeight={600} fill={BLUE_HI} opacity={clamp(down * 3)}>
          <tspan x={1138}>image looks</tspan>
          <tspan x={1138} dy={30}>at words</tspan>
        </text>
        <Label x={FRAME.x + FRAME.w - 24} y={FRAME.y + FRAME.h - 20} anchor="end" text="a sketch, not measured weights" size={20} color={SOFT} italic weight={500} opacity={clamp(up * 3)} />
      </g>

      {/* six layers */}
      {count > 0.001 && (
        <g opacity={count}>
          <Label x={760} y={300} anchor="start" text={`× ${nLayers}`} size={110} color={SOFT} weight={700} />
          <Label x={772} y={348} anchor="start" text="fusion layers" size={30} color={SOFT} />
          <Label x={300} y={452} text="then a text layer:" size={24} color={AMBER} opacity={txtLayer} />
          <Label x={300} y={484} text="self-attention, then feed-forward" size={22} color={AMBER_HI} opacity={clamp(selfAtt * 2)} />
          {selfAtt > 0.001 && WORDS.slice(0, -1).map((_, i) => {
            const j = Math.min(WORDS.length - 1, i + 1 + (i % 3));
            const [x1, y1] = fieldToStage(WX[i], WY + 20);
            const [x2] = fieldToStage(WX[j], WY + 20);
            const p = clamp(selfAtt * 1.6 - i * 0.06);
            return <path key={`sa${i}`} d={`M${x1},${y1} Q${(x1 + x2) / 2},${y1 + 18 + (x2 - x1) * 0.25} ${x2},${y1}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={AMBER_HI} strokeWidth={2} strokeOpacity={0.75} fill="none" />;
          })}
        </g>
      )}

      {/* the ablation */}
      {ax > 0.001 && (
        <g opacity={ax}>
          <line x1={AX_X} y1={BASE_Y} x2={AX_X} y2={BASE_Y - 3 * PX_PT - 8} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
          <line x1={AX_X} y1={BASE_Y} x2={BAR_X0 + 3 * BAR_PITCH + BAR_W / 2 + 14} y2={BASE_Y} stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
          {[95, 96, 97, 98].map((v) => (
            <g key={v}>
              <line x1={AX_X - 6} y1={BASE_Y - (v - 95) * PX_PT} x2={AX_X} y2={BASE_Y - (v - 95) * PX_PT} stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />
              {v > 95 && <line x1={AX_X} y1={BASE_Y - (v - 95) * PX_PT} x2={BAR_X0 + 3 * BAR_PITCH + BAR_W / 2 + 14} y2={BASE_Y - (v - 95) * PX_PT} stroke={SOFT} strokeOpacity={0.08} strokeWidth={1.5} />}
              <Label x={AX_X - 12} y={BASE_Y - (v - 95) * PX_PT + 7} anchor="end" text={`${v}`} size={20} color={SOFT} weight={500} />
            </g>
          ))}
          <path d={`M${AX_X - 10},${BASE_Y - 14} L${AX_X + 10},${BASE_Y - 20} M${AX_X - 10},${BASE_Y - 24} L${AX_X + 10},${BASE_Y - 30}`} stroke={SOFT} strokeWidth={2.5} />
          <Label x={AX_X - 12} y={BASE_Y + 34} anchor="end" text="axis starts at 95%" size={22} color="#eef2f8" weight={600} />
        </g>
      )}
      {ABL.map((b, i) => {
        const p = bars[i];
        if (p <= 0.001) return null;
        const cx = BAR_X0 + i * BAR_PITCH;
        const v = 95 + (b.v - 95) * p;
        const h = (v - 95) * PX_PT;
        return (
          <g key={i}>
            <rect x={cx - BAR_W / 2} y={BASE_Y - h} width={BAR_W} height={h} rx={6} fill={b.color} opacity={i === 3 ? 1 : 0.85} />
            <rect x={cx - BAR_W / 2 + 6} y={BASE_Y - h + 4} width={BAR_W * 0.25} height={Math.max(0, h - 8)} rx={4} fill="#fff" opacity={0.15} />
            <Label x={cx} y={BASE_Y - h - 14} text={`${b.v.toFixed(1)}%`} size={i === 3 ? 34 : 30} color={i === 3 ? GREEN : '#eef2f8'} weight={700} opacity={clamp((p - 0.75) / 0.25)} />
            <g opacity={clamp(p * 3)}>
              <Wire x={cx} y={BASE_Y + 12} kind={b.wire} color={b.color} />
              <text textAnchor="middle" fontFamily={FONT} fontSize={22} fontWeight={600} fill={SOFT} opacity={names[i]}>
                <tspan x={cx} y={BASE_Y + 82}>{b.name[0]}</tspan>
                <tspan x={cx} y={BASE_Y + 106}>{b.name[1]}</tspan>
              </text>
            </g>
          </g>
        );
      })}

      {/* what the two streams know at the end */}
      <Label x={300} y={78} text="image knows the task" size={26} color={BLUE_HI} opacity={knowsTask} />
      <Label x={300} y={470} text="words know the scene" size={26} color={AMBER_HI} opacity={knowsScene} />
    </Camera>
  );
}
export const vizScene = () => scene;
