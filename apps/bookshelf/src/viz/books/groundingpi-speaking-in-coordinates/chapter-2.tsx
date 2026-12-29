// Speaking in Coordinates, chapter 2: the street picture is cut into a mosaic of features, merged in 2 × 2 groups,
// turned into violet embeddings beside the query's words, and the decoder writes the answer one token at a time.
import { CAMERA_HOME, Camera, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  ANSWER,
  BOX_LIT,
  Bracket,
  BoxOutline,
  Chip,
  DIM,
  EMB_VALUES,
  EmbeddingBar,
  INK,
  LILAC,
  LILAC_LIT,
  Label,
  RED_BOX,
  SOFT,
  StreetPicture,
  TEAL,
  TEAL_LIT,
  VIOLET,
  VIOLET_LIT,
  bump,
  chipWidth,
  clamp01,
  gridRect,
  lerp,
  mix,
  rowLayout,
  smooth,
  stag,
  tileColor,
} from './cast';
import type { Frame, Tok } from './cast';

const voice = voiceTrack(recording);
const UID = 'groundingpi-speaking-in-coordinates-2';

// ── frames ─────────────────────────────────────────────────────────────────
const F1: Frame = { x: 340, y: 84, w: 600, h: 360 }; // where chapter 1 left it
const FP: Frame = { x: 690, y: 176, w: 460, h: 276 }; // inside the model service panel
const FB: Frame = { x: 236, y: 70, w: 720, h: 432 }; // big, for the mosaic
const GL: Frame = { x: 40, y: 160, w: 440, h: 264 }; // the grouped mosaic, at the left
const FS: Frame = { x: 50, y: 160, w: 360, h: 216 }; // small picture for the last two lines
const PARK = { x: 124, y: 112 };
const PH_START = { x: 165, y: 264 };
const PANEL = { x: 620, y: 100, w: 600, h: 390 };
const lerpF = (a: Frame, b: Frame, u: number): Frame => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

// ── the mosaic: 10 × 6 tiles, 5 × 3 groups of 2 × 2 ────────────────────────
const COLS = 10;
const ROWS = 6;
const TILE = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => tileColor(c * 100, r * 100, 100, 100)));
const avg4 = (a: string, b: string, c: string, d: string) => mix(mix(a, b, 0.5), mix(c, d, 0.5), 0.5);
const GROUP = Array.from({ length: 3 }, (_, gr) =>
  Array.from({ length: 5 }, (_, gc) => avg4(TILE[gr * 2][gc * 2], TILE[gr * 2][gc * 2 + 1], TILE[gr * 2 + 1][gc * 2], TILE[gr * 2 + 1][gc * 2 + 1])),
);
const LEAD = { gc: 1, gr: 1 }; // the group over the red car's body
const LEAD_K = LEAD.gr * 5 + LEAD.gc;
const ORDER = Array.from({ length: 15 }, (_, k) => k).filter((k) => k !== LEAD_K);

// ── the projector: two plates, then a row of embedding bars ────────────────
const PLATE_X = [600, 740];
const MID_Y = 292;
const BAR_X = (k: number) => 840 + k * 25;
const BAR_H = 190;

// ── the input row ──────────────────────────────────────────────────────────
const WORD_TOKS: Tok[] = ['the', 'red', 'car'].map((w) => ({ kind: 'phrase', text: w }));
const IN_S = 1.2;
const IN_BAR = (k: number) => 268 + k * 31;
const IN_BAR_H = 170;
const IN_WORDS = (() => {
  const x0 = IN_BAR(14) + 12 + 30;
  const out: number[] = [];
  let x = x0;
  for (const t of WORD_TOKS) {
    const w = chipWidth(t, IN_S);
    out.push(x + w / 2);
    x += w + 10;
  }
  return out;
})();
const IN_Y0 = 320;
const IN_Y1 = 160;

// ── the decoder and the answer row ─────────────────────────────────────────
const OUT = rowLayout(ANSWER, 640, 6, 1, 2, 18);
const DEC_A = [300, 262, 680, 104];
const DEC_B = [300, 160, 680, 104];
const DEC_C = [50, 226, 210, 116];
const OUT_Y0 = 440;
const OUT_Y1 = 350;

// ── worked-example cards (a sketch) ────────────────────────────────────────
const CARD_W = 440;
const CARD_H = 300;
const CARDS = [
  { car: '#e08a48', cx: 0.62, cw: 0.3 },
  { car: '#4f7fbf', cx: 0.12, cw: 0.36 },
  { car: '#e0484f', cx: 0.4, cw: 0.42 },
];
const PILLS = (() => {
  const ws = ANSWER.map((t) => chipWidth(t));
  const total = ws.reduce((a, b) => a + b, 0) + 8 * 6;
  const k = 400 / total;
  let x = 20;
  return ANSWER.map((t, i) => {
    const w = ws[i] * k;
    const p = { x, w, kind: t.kind };
    x += w + 6 * k;
    return p;
  });
})();

// ── eight sampled answers, scored (schematic) ──────────────────────────────
const TRIES = [
  { s: [0.55, 0.7, 0.9], flaw: -1 },
  { s: [0.95, 0.9, 1.0], flaw: -1 },
  { s: [0.3, 0.5, 0.45], flaw: 3 },
  { s: [0.7, 0.4, 0.85], flaw: -1 },
  { s: [0.2, 0.35, 0.3], flaw: 6 },
  { s: [0.9, 0.95, 0.95], flaw: -1 },
  { s: [0.45, 0.6, 0.55], flaw: 8 },
  { s: [0.6, 0.3, 0.75], flaw: -1 },
];
const BEST = [1, 5];
const TRY_Y = (i: number) => 150 + i * 46;
const SEG = 120;
const PLACE_C = BOX_LIT;
const COVER_C = LILAC;
const FORMAT_C = TEAL;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const tw = (c: ChannelRef<number>, to: number, at: number, dur: number, e = ease.move) => tl.tween(c, to, { at, dur, ease: e });
  const life = ch('life');
  tw(life, 1, 0, D, ease.linear);

  // 0 — the client sends image and phrase together
  const clear1 = ch('clear1');
  const phIn = ch('phIn');
  const client = ch('client');
  const send = ch('send');
  const panel = ch('panel');
  const pairLab = ch('pairLab');
  tw(clear1, 1, 0.2, 0.6);
  tw(client, 1, voice.on(0, 'client') - 0.1, 0.5, ease.enter);
  tw(phIn, 1, voice.on(0, 'image') - 0.1, 0.5, ease.pop);
  tw(pairLab, 1, voice.on(0, 'phrase'), 0.5, ease.enter);
  tw(send, 1, voice.on(0, 'together'), 1.0);
  tw(panel, 1, voice.on(0, 'together') + 0.3, 0.7, ease.draw);

  // 1 — a vision encoder makes a grid of features
  const back = ch('back');
  const grid = ch('grid');
  const sweep = ch('sweep');
  const encLab = ch('encLab');
  const feat = ch('feat');
  const note = ch('note');
  tw(panel, 0, voice.at(1), 0.5);
  tw(client, 0, voice.at(1), 0.5);
  tw(pairLab, 0, voice.at(1), 0.4);
  tw(back, 1, voice.at(1), 1.0);
  tw(grid, 1, voice.on(1, 'vision'), 0.6, ease.draw);
  tw(encLab, 1, voice.on(1, 'encoder'), 0.5, ease.enter);
  tw(sweep, 1, voice.on(1, 'encoder') + 0.2, 1.8, ease.linear);
  tw(note, 1, voice.on(1, 'grid'), 0.5, ease.enter);
  tw(feat, 1, voice.on(1, 'visual'), 0.7, ease.enter);

  // 2 — the projector groups 2 × 2
  const projLab = ch('projLab');
  const outline = ch('outline');
  const gap = ch('gap');
  const fold = ch('fold');
  const lift = ch('lift');
  const liftFold = ch('liftFold');
  const twoLab = ch('twoLab');
  tw(encLab, 0, voice.at(2), 0.4);
  tw(projLab, 1, voice.on(2, 'projector'), 0.5, ease.enter);
  tw(outline, 1, voice.on(2, 'groups'), 0.6, ease.draw);
  tw(gap, 1, voice.on(2, 'features'), 0.7);
  tw(fold, 1, voice.on(2, 'squares'), 0.8);
  tw(lift, 1, voice.on(2, 'squares'), 0.8);
  tw(liftFold, 1, voice.on(2, 'two'), 0.7);
  tw(twoLab, 1, voice.on(2, 'two'), 0.5, ease.enter);

  // 3 — two learned layers turn each group into an embedding
  const shrink = ch('shrink');
  const plates = ch('plates');
  const lead = ch('lead');
  const rest = ch('rest');
  const embLab = ch('embLab');
  tw(projLab, 0, voice.at(3), 0.4);
  tw(twoLab, 0, voice.at(3), 0.4);
  tw(shrink, 1, voice.at(3), 1.0);
  tw(plates, 1, voice.on(3, 'learned'), 0.6, ease.pop);
  tw(lead, 0.25, voice.on(3, 'layers'), 0.5);
  tw(lead, 0.5, voice.on(3, 'transform'), 0.8);
  tw(lead, 0.75, voice.on(3, 'merged'), 0.8);
  tw(lead, 1, voice.on(3, 'language'), 0.9);
  tw(embLab, 1, voice.on(3, 'embedding'), 0.5, ease.enter);
  tw(rest, 1, voice.on(3, 'embedding'), 2.2, ease.linear);

  // 4 — embeddings fill image positions, beside the query's words
  const plOut = ch('plOut');
  const fill = ch('fill');
  const words = ch('words');
  const brImg = ch('brImg');
  const brQ = ch('brQ');
  tw(plOut, 1, voice.at(4) + 0.3, 0.5);
  tw(embLab, 0, voice.on(4, 'fill') - 0.2, 0.4);
  tw(note, 0, voice.on(4, 'fill') - 0.2, 0.4);
  tw(fill, 1, voice.on(4, 'fill'), 1.6);
  tw(brImg, 1, voice.on(4, 'image'), 0.6, ease.draw);
  tw(words, 1, voice.on(4, 'alongside'), 0.9);
  tw(brQ, 1, voice.on(4, 'words'), 0.6, ease.draw);

  // 5 — the decoder writes one token at a time
  const up = ch('up');
  const dec = tl.channel('dec', [...DEC_A]);
  const decIn = ch('decIn');
  const cursor = ch('cursor');
  const gen = ch('gen');
  tw(brImg, 0, voice.at(5), 0.4);
  tw(brQ, 0, voice.at(5), 0.4);
  tw(up, 1, voice.at(5), 0.9);
  tw(decIn, 1, voice.on(5, 'decoder'), 0.6, ease.enter);
  tw(cursor, 1, voice.on(5, 'predicts'), 0.3, ease.enter);
  const g0 = voice.on(5, 'next');
  const g1 = voice.on(6, 'labels') - 0.35;
  tw(gen, 9, g0, g1 - g0, ease.linear);

  // 6 — words, markers, coordinates: one vocabulary
  const inOut = ch('inOut');
  const raise = ch('raise');
  const bW = ch('bW');
  const bM = ch('bM');
  const bC = ch('bC');
  const bAll = ch('bAll');
  tw(inOut, 1, voice.at(6), 0.5);
  tw(raise, 1, voice.at(6), 0.8);
  tl.tween(dec, [...DEC_B], { at: voice.at(6), dur: 0.8, ease: ease.move });
  tw(bW, 1, voice.on(6, 'labels'), 0.5, ease.draw);
  tw(bM, 1, voice.on(6, 'boundary'), 0.6, ease.draw);
  tw(bC, 1, voice.on(6, 'coordinates'), 0.5, ease.draw);
  tw(bAll, 1, voice.on(6, 'same'), 0.7, ease.draw);

  // 7 — supervised stage: worked examples
  const outRowOut = ch('outRowOut');
  const cards = ch('cards');
  const feed = ch('feed');
  const sftLab = ch('sftLab');
  const match = ch('match');
  const format = ch('format');
  tw(outRowOut, 1, voice.at(7), 0.5);
  tl.tween(dec, [...DEC_C], { at: voice.at(7), dur: 0.9, ease: ease.move });
  tw(cards, 1, voice.at(7) + 0.2, 0.9);
  tw(sftLab, 1, voice.on(7, 'supervised'), 0.5, ease.enter);
  tw(feed, 1, voice.on(7, 'stage'), 0.8);
  tw(feed, 2, voice.on(7, 'examples'), 0.8);
  tw(match, 1, voice.on(7, 'match'), 0.5, ease.enter);
  tw(format, 1, voice.on(7, 'follow'), 0.5, ease.enter);

  // 8 — reinforcement: eight tries, scored three ways
  const cardsOut = ch('cardsOut');
  const pic8 = ch('pic8');
  const fan = ch('fan');
  const segP = ch('segP');
  const segC = ch('segC');
  const segF = ch('segF');
  const rlLab = ch('rlLab');
  const best = ch('best');
  tw(cardsOut, 1, voice.at(8), 0.5);
  tw(sftLab, 0, voice.at(8), 0.4);
  tw(pic8, 1, voice.at(8) + 0.2, 0.8);
  tw(rlLab, 1, voice.on(8, 'reinforcement'), 0.5, ease.enter);
  tw(fan, 1, voice.on(8, 'sampled'), 1.0);
  tw(segP, 1, voice.on(8, 'localization'), 0.7);
  tw(segC, 1, voice.on(8, 'target'), 0.7);
  tw(segF, 1, voice.on(8, 'structured'), 0.7);
  tw(best, 1, voice.end(8) - 0.2, 0.9);

  // 9 — the released path: image and phrase in, answer text out
  const rlOut = ch('rlOut');
  const weights = ch('weights');
  const arrow1 = ch('arrow1');
  const arrow2 = ch('arrow2');
  const write = ch('write');
  const finLab = ch('finLab');
  tw(rlOut, 1, voice.at(9), 0.5);
  tw(weights, 1, voice.on(9, 'inference'), 0.6, ease.pop);
  tw(arrow1, 1, voice.on(9, 'path'), 0.6, ease.draw);
  tw(finLab, 1, voice.on(9, 'uses'), 0.5, ease.enter);
  tw(arrow2, 1, voice.on(9, 'generate'), 0.5, ease.draw);
  tw(write, 1, voice.on(9, 'generate') + 0.3, 1.8, ease.linear);

  return {
    tl, life, clear1, phIn, client, send, panel, pairLab, back, grid, sweep, encLab, feat, note, projLab, outline, gap, fold, lift, liftFold, twoLab,
    shrink, plates, lead, rest, embLab, plOut, fill, words, brImg, brQ, up, dec, decIn, cursor, gen, inOut, raise, bW, bM, bC, bAll,
    outRowOut, cards, feed, sftLab, match, format, cardsOut, pic8, fan, segP, segC, segF, rlLab, best, rlOut, weights, arrow1, arrow2, write, finLab,
  };
}
const scene = buildScene();

// a group on its way from the mosaic through both plates to its bar
function travelGroup(k: number, u: number, start: { x: number; y: number; s: number }, color: string, life: number) {
  // u: 0 at the mosaic, .25 at plate 1, .5 between plates, .75 past plate 2, 1 at its bar
  const pts = [
    { x: start.x, y: start.y },
    { x: PLATE_X[0] - 50, y: MID_Y },
    { x: (PLATE_X[0] + PLATE_X[1]) / 2, y: MID_Y },
    { x: PLATE_X[1] + 50, y: MID_Y },
    { x: BAR_X(k), y: MID_Y },
  ];
  const seg = Math.min(3, Math.floor(u * 4));
  const f = smooth(u * 4 - seg);
  const x = lerp(pts[seg].x, pts[seg + 1].x, f);
  const y = lerp(pts[seg].y, pts[seg + 1].y, f) - (seg === 0 ? 30 * bump(f) : 0);
  // shape and colour change only inside the plates
  const m = clamp01((u - 0.25) / 0.5);
  const w = lerp(start.s, 18, smooth(m));
  const h = lerp(start.s, BAR_H, smooth(m));
  const vals = EMB_VALUES[k % EMB_VALUES.length];
  const n = 14;
  const sh = h / n;
  const shimmer = 0.04 * Math.sin(life * 40 + k);
  return (
    <g key={k}>
      {vals.map((v, i) => {
        const photo = mix(mix(color, '#000000', 0.35), mix(color, '#ffffff', 0.35), (v + i / n) / 2);
        const emb = mix('#3a2f8f', '#d6ceff', clamp01(v + shimmer));
        return <rect key={i} x={x - w / 2} y={y - h / 2 + i * sh} width={w} height={sh + 0.3} fill={mix(photo, emb, smooth(m))} />;
      })}
      <rect x={x - w / 2 - 1.5} y={y - h / 2 - 1.5} width={w + 3} height={h + 3} rx={3} fill="none" stroke={m > 0.5 ? VIOLET : '#c8d3e6'} strokeWidth={1.5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(S.life);
  const T = life * voice.duration;

  // ── the picture: chapter 1's frame → the panel → big → (mosaic covers it) ──
  const send = smooth(v(S.send));
  const back = smooth(v(S.back));
  let pf = lerpF(F1, FP, send);
  if (back > 0) pf = lerpF(FP, FB, back);
  const sweep = v(S.sweep);
  const mosaicDone = sweep >= 1;
  const picA = mosaicDone ? 0 : 1;
  const clear1 = v(S.clear1);
  const rb = gridRect(pf, RED_BOX);

  // phrase chip
  const phTok = ANSWER[1];
  const phIn = v(S.phIn);
  const phInPanel = { x: FP.x + FP.w - 86, y: FP.y - 40 };
  let ph = { x: lerp(PH_START.x, phInPanel.x, send), y: lerp(PH_START.y, phInPanel.y, send) - 40 * bump(v(S.send)) };
  if (back > 0) ph = { x: lerp(phInPanel.x, PARK.x, back), y: lerp(phInPanel.y, PARK.y, back) };
  const words = v(S.words);

  // ── mosaic geometry ──
  const shrink = smooth(v(S.shrink));
  const mf = lerpF(FB, GL, shrink);
  const tw = mf.w / COLS;
  const th = mf.h / ROWS;
  const gapPx = 12 * smooth(v(S.gap)) * (mf.w / FB.w);
  const fold = smooth(v(S.fold));
  const groupRect = (gc: number, gr: number) => {
    const x = mf.x + gc * 2 * tw + (gc - 2) * gapPx;
    const y = mf.y + gr * 2 * th + (gr - 1) * gapPx;
    return { x, y, w: 2 * tw, h: 2 * th };
  };
  const gridA = v(S.grid);
  const lead = v(S.lead);
  const rest = v(S.rest);
  const restU = (j: number) => stag(rest, j, ORDER.length, 4);
  const plOut = v(S.plOut);
  const fill = v(S.fill);
  const lift = smooth(v(S.lift));
  const liftFold = smooth(v(S.liftFold));
  const LIFT = { x: 1105, y: 300, s: 120 };

  // ── input row / decoder / output ──
  const up = smooth(v(S.up));
  const inY = lerp(IN_Y0, IN_Y1, up);
  const inScale = lerp(1, 0.78, up);
  const inA = 1 - v(S.inOut);
  const dec = s.get(S.dec);
  const decA = v(S.decIn) * (1 - v(S.rlOut)) * (1 - smooth(v(S.cardsOut)));
  const gen = v(S.gen);
  const outY = lerp(OUT_Y0, OUT_Y1, smooth(v(S.raise)));
  const outA = 1 - v(S.outRowOut);

  const feat = v(S.feat);

  return (
    <Camera {...CAMERA_HOME}>
      <defs>
        <linearGradient id={`${UID}-dec`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3a5c" />
          <stop offset="1" stopColor="#141d31" />
        </linearGradient>
      </defs>
      {/* ── 0: the client and the model service ── */}
      {v(S.panel) > 0.001 && (
        <g opacity={v(S.panel)}>
          <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={22} fill="#101a2c" stroke="#5d7396" strokeWidth={2} strokeDasharray={`${v(S.panel) * 2000} 2000`} />
          <Label x={PANEL.x + 28} y={PANEL.y + 46} size={30} anchor="start" color={INK}>
            model service
          </Label>
        </g>
      )}
      {v(S.client) > 0.001 && (
        <g opacity={v(S.client)}>
          <rect x={70} y={430} width={170} height={64} rx={14} fill="#121b2d" stroke="#5d7396" strokeWidth={2} />
          <Label x={155} y={472} size={28} color={INK}>
            client
          </Label>
          {send > 0.01 && (
            <path d={`M240 462 C 420 470, 520 ${lerp(462, 300, send)}, ${lerp(240, PANEL.x, send)} ${lerp(462, 300, send)}`} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 8" strokeDashoffset={-T * 30} opacity={0.7} />
          )}
        </g>
      )}

      {/* ── the street picture ── */}
      <StreetPicture uid={UID} f={pf} opacity={picA * (1 - v(S.pic8))} light={life * 6} />
      <BoxOutline x={rb.x} y={rb.y} w={rb.w} h={rb.h} opacity={1 - clear1} />
      {clear1 < 1 &&
        ANSWER.map((t, i) => <Chip key={i} t={t} x={OUT[i]} y={520 + clear1 * 18} opacity={1 - clear1} />)}
      <Label x={FP.x + FP.w / 2} y={FP.y + FP.h + 32} size={24} color={SOFT} opacity={v(S.pairLab) * send * (1 - back)}>
        image + 'the red car'
      </Label>

      {/* ── 1–3: the mosaic ── */}
      {gridA > 0.001 && fill < 1 && (
        <g>
          {Array.from({ length: 3 }, (_, gr) =>
            Array.from({ length: 5 }, (_, gc) => {
              const k = gr * 5 + gc;
              const isLead = k === LEAD_K;
              if (isLead && lift > 0) return null;
              const j = ORDER.indexOf(k);
              if (!isLead && restU(j) > 0) return null;
              const g = groupRect(gc, gr);
              return (
                <g key={k}>
                  {[0, 1].map((dr) =>
                    [0, 1].map((dc) => {
                      const c = gc * 2 + dc;
                      const r = gr * 2 + dr;
                      // reveal behind the sweeping encoder
                      const rev = clamp01((sweep * (COLS + 2) - c) / 2);
                      const inset = lerp(1.5, 0, fold);
                      const x = g.x + dc * tw + inset;
                      const y = g.y + dr * th + inset;
                      const col = mix(TILE[r][c], GROUP[gr][gc], fold);
                      const vals = EMB_VALUES[(r * 10 + c) % EMB_VALUES.length];
                      return (
                        <g key={dc}>
                          <rect x={x} y={y} width={tw - inset * 2} height={th - inset * 2} fill="none" stroke="#8fa3c4" strokeOpacity={0.6 * gridA * (1 - rev)} strokeWidth={1.2} />
                          {rev > 0 && <rect x={x} y={y} width={tw - inset * 2} height={th - inset * 2} rx={2} fill={col} opacity={rev} />}
                          {feat > 0 && fold < 1 &&
                            [0, 1, 2, 3].map((q) => (
                              <rect
                                key={q}
                                x={x + tw * 0.14}
                                y={y + th * (0.18 + q * 0.17)}
                                width={(tw * 0.72 - inset) * vals[q] * smooth(feat)}
                                height={th * 0.09}
                                rx={1}
                                fill={mix(col, '#ffffff', 0.55)}
                                opacity={0.85 * (1 - fold)}
                              />
                            ))}
                        </g>
                      );
                    }),
                  )}
                  {v(S.outline) > 0 && (
                    <rect x={g.x} y={g.y} width={g.w} height={g.h} fill="none" stroke={VIOLET_LIT} strokeWidth={3.5} strokeDasharray={`${v(S.outline) * 4 * g.w} ${4 * g.w}`} rx={3} />
                  )}
                </g>
              );
            }),
          )}
          {/* the encoder's sweep */}
          {sweep > 0 && sweep < 1 && (
            <g>
              <rect x={lerp(FB.x - 30, FB.x + FB.w, sweep) - 26} y={FB.y - 10} width={52} height={FB.h + 20} rx={10} fill={VIOLET} opacity={0.22} />
              <rect x={lerp(FB.x - 30, FB.x + FB.w, sweep) - 4} y={FB.y - 10} width={8} height={FB.h + 20} rx={4} fill={VIOLET_LIT} opacity={0.9} />
            </g>
          )}
        </g>
      )}
      <Label x={mf.x + mf.w / 2} y={mf.y + mf.h + 36} size={22} color={DIM} opacity={v(S.note) * (1 - fold)}>
        an example 10 × 6 grid, not real counts
      </Label>
      <Label x={mf.x + mf.w / 2} y={mf.y + mf.h + 36} size={22} color={DIM} opacity={v(S.note) * fold}>
        an example, not real counts
      </Label>
      {v(S.encLab) > 0.001 && (
        <g opacity={v(S.encLab)}>
          <Label x={1105} y={150} size={24} color={SOFT}>
            encoder:
          </Label>
          <Label x={1105} y={186} size={30} color={VIOLET_LIT} weight={700}>
            MoonViT-V2
          </Label>
          <g opacity={feat}>
            <Label x={1105} y={300} size={32} color={INK} weight={700}>
              features
            </Label>
            <Label x={1105} y={336} size={22} color={SOFT}>
              = a list of numbers
            </Label>
            <Label x={1105} y={362} size={22} color={SOFT}>
              about one patch
            </Label>
          </g>
        </g>
      )}

      {/* ── 2: the lifted group ── */}
      {lift > 0 && lead <= 0 && (
        <g>
          {(() => {
            const g = groupRect(LEAD.gc, LEAD.gr);
            const cx = lerp(g.x + g.w / 2, LIFT.x, lift);
            const cy = lerp(g.y + g.h / 2, LIFT.y, lift) - 40 * bump(v(S.lift));
            const size = lerp(g.w, LIFT.s, lift);
            const half = size / 2;
            const sep = lerp(6, 0, liftFold);
            return (
              <g>
                {[0, 1].map((dr) =>
                  [0, 1].map((dc) => {
                    const col = mix(TILE[LEAD.gr * 2 + dr][LEAD.gc * 2 + dc], GROUP[LEAD.gr][LEAD.gc], liftFold);
                    const x = cx - half + dc * half + (dc ? sep : -sep) * lift;
                    const y = cy - half + dr * half + (dr ? sep : -sep) * lift;
                    return <rect key={`${dr}${dc}`} x={x} y={y} width={half} height={half} fill={col} stroke="#0b1020" strokeWidth={1.5 * (1 - liftFold)} />;
                  }),
                )}
                <rect x={cx - half - 4} y={cy - half - 4} width={size + 8} height={size + 8} rx={4} fill="none" stroke={VIOLET_LIT} strokeWidth={3.5} />
              </g>
            );
          })()}
        </g>
      )}
      {v(S.projLab) > 0.001 && (
        <g opacity={v(S.projLab)}>
          <Label x={1105} y={150} size={28} color={VIOLET_LIT} weight={700}>
            projector
          </Label>
          <Label x={1105} y={182} size={22} color={SOFT}>
            = bridge to language
          </Label>
        </g>
      )}
      <Label x={1105} y={410} size={24} color={INK} weight={700} opacity={v(S.twoLab)}>
        2 × 2 = 4 features
      </Label>
      <Label x={1105} y={444} size={26} color={VIOLET_LIT} weight={700} opacity={v(S.twoLab)}>
        → 1 group
      </Label>

      {/* ── 3: plates and the embeddings they make ── */}
      {v(S.plates) > 0.001 && plOut < 1 && (
        <g opacity={(1 - plOut) * clamp01(v(S.plates))}>
          {PLATE_X.map((x, i) => {
            const flash = i === 0 ? bump((lead - 0.25) * 4) : bump((lead - 0.5) * 4);
            const sc = lerp(0.6, 1, v(S.plates));
            return (
              <g key={i} transform={`translate(${x},${MID_Y}) scale(${sc}) translate(${-x},${-MID_Y})`}>
                <path d={`M${x - 12} ${MID_Y - 140} L${x + 24} ${MID_Y - 165} L${x + 24} ${MID_Y + 140} L${x - 12} ${MID_Y + 165} Z`} fill={VIOLET} opacity={0.16 + 0.3 * flash} stroke={VIOLET_LIT} strokeWidth={2} />
                <path d={`M${x - 12} ${MID_Y - 140} L${x + 24} ${MID_Y - 165}`} stroke="#ffffff" strokeOpacity={0.6} strokeWidth={2} />
                <Label x={x + 6} y={MID_Y - 184} size={28} color={INK}>
                  layer {i + 1}
                </Label>
              </g>
            );
          })}
        </g>
      )}
      {lead > 0 && fill < 1 && travelGroup(LEAD_K, lead, { x: LIFT.x, y: LIFT.y, s: LIFT.s }, GROUP[LEAD.gr][LEAD.gc], life)}
      {rest > 0 && fill < 1 &&
        ORDER.map((k, j) => {
          const u = restU(j);
          if (u <= 0) return null;
          const gc = k % 5;
          const gr = Math.floor(k / 5);
          const g = groupRect(gc, gr);
          return travelGroup(k, u, { x: g.x + g.w / 2, y: g.y + g.h / 2, s: g.w }, GROUP[gr][gc], life);
        })}
      <Label x={(BAR_X(0) + BAR_X(14)) / 2} y={MID_Y + BAR_H / 2 + 44} size={24} color={VIOLET_LIT} opacity={v(S.embLab)}>
        embedding = a list of numbers
      </Label>

      {/* ── 4–5: the input row ── */}
      {fill > 0 && inA > 0.001 && (
        <g opacity={inA}>
          {Array.from({ length: 15 }, (_, k) => {
            const u = stag(fill, k, 15, 4);
            const x = lerp(BAR_X(k), IN_BAR(k), smooth(u));
            const y0 = lerp(MID_Y, IN_Y0, smooth(u)) - 50 * bump(u);
            const y = lerp(y0, inY, up);
            const cx = 640 + (x - 640) * inScale;
            const w = lerp(18, 22, smooth(u)) * inScale;
            const h = lerp(BAR_H, IN_BAR_H, smooth(u)) * inScale;
            return <EmbeddingBar key={k} x={cx} y={y} w={w} h={h} seed={k} glow={bump(u)} />;
          })}
          {words > 0 &&
            WORD_TOKS.map((t, i) => {
              const u = stag(words, i, 3, 2);
              const x = lerp(PARK.x, IN_WORDS[i], smooth(u));
              const y = lerp(PARK.y, IN_Y0, smooth(u)) - 60 * bump(u);
              const yy = lerp(y, inY, up);
              const cx = 640 + (x - 640) * inScale;
              return <Chip key={i} t={t} x={cx} y={yy} scale={inScale * lerp(1, IN_S, smooth(u))} />;
            })}
          <Bracket x1={IN_BAR(0) - 12} x2={IN_BAR(14) + 12} y={IN_Y0 - IN_BAR_H / 2 - 12} dir={-1} draw={v(S.brImg)} opacity={v(S.brImg)} color={VIOLET_LIT} />
          <Label x={(IN_BAR(0) + IN_BAR(14)) / 2} y={IN_Y0 - IN_BAR_H / 2 - 42} size={26} color={VIOLET_LIT} opacity={v(S.brImg)}>
            image slots (embeddings)
          </Label>
          <Bracket x1={IN_WORDS[0] - 40} x2={IN_WORDS[2] + 40} y={IN_Y0 - 40} dir={-1} draw={v(S.brQ)} opacity={v(S.brQ)} color={LILAC_LIT} />
          <Label x={IN_WORDS[1]} y={IN_Y0 - 70} size={26} color={LILAC_LIT} opacity={v(S.brQ)}>
            query slots (words)
          </Label>
        </g>
      )}
      {/* the phrase chip, until it splits into words */}
      {phIn > 0 && words < 0.05 && (
        <Chip t={phTok} x={ph.x} y={ph.y} scale={lerp(0.6, 1, phIn)} opacity={clamp01(phIn * 2) * (1 - words * 20)} />
      )}

      {/* ── 7: worked examples ── */}
      {v(S.cards) > 0.001 && v(S.cardsOut) < 1 && (
        <g opacity={1 - v(S.cardsOut)}>
          {[2, 1, 0].map((i) => {
            const feed = v(S.feed);
            const f = clamp01(feed - i);
            if (f >= 1) return null;
            const depth = Math.max(0, i - feed);
            const slide = smooth(v(S.cards));
            const x0 = 500 + depth * 20 + (1 - slide) * 700;
            const y0 = 160 - depth * 20;
            const target = { x: (DEC_C[0] + DEC_C[2] / 2) - CARD_W / 2, y: DEC_C[1] + DEC_C[3] / 2 - CARD_H / 2 };
            const e = smooth(f);
            const x = lerp(x0, target.x, e);
            const y = lerp(y0, target.y, e);
            const sc = lerp(1.15, 0.2, e);
            const card = CARDS[i];
            const front = i === 2;
            const mA = front ? v(S.match) : 0;
            const fA = front ? v(S.format) : 0;
            const carX = 20 + card.cx * 400;
            const carW = card.cw * 400;
            return (
              <g key={i} transform={`translate(${x + CARD_W / 2},${y + CARD_H / 2}) scale(${sc}) translate(${-CARD_W / 2},${-CARD_H / 2})`} opacity={1 - clamp01((f - 0.7) / 0.3)}>
                <rect x={0} y={0} width={CARD_W} height={CARD_H} rx={16} fill="#131b2c" stroke="#4a5c7e" strokeWidth={2} />
                <rect x={20} y={20} width={400} height={130} rx={6} fill="#1a2846" />
                <rect x={20} y={150} width={400} height={70} rx={6} fill="#343a46" />
                <rect x={carX} y={112} width={carW} height={58} rx={16} fill={card.car} />
                <rect x={carX + carW * 0.25} y={84} width={carW * 0.55} height={40} rx={10} fill={card.car} />
                <circle cx={carX + carW * 0.22} cy={172} r={13} fill="#0d1017" />
                <circle cx={carX + carW * 0.78} cy={172} r={13} fill="#0d1017" />
                <rect x={carX - 6} y={78} width={carW + 12} height={110} fill="none" stroke={BOX_LIT} strokeWidth={3 + 3 * mA} rx={2} />
                {mA > 0 && <rect x={carX - 12} y={72} width={carW + 24} height={122} fill="none" stroke={BOX_LIT} strokeOpacity={0.35 * mA} strokeWidth={8} rx={4} />}
                {PILLS.map((p, k) => {
                  const col = p.kind === 'coord' ? AMBER : p.kind === 'marker' ? TEAL : LILAC;
                  const lit = (p.kind === 'coord' ? mA : 0) + (p.kind === 'marker' ? fA : 0);
                  return (
                    <g key={k}>
                      {lit > 0 && <rect x={p.x - 4} y={244} width={p.w + 8} height={34} rx={10} fill={col} opacity={0.3 * lit} />}
                      <rect x={p.x} y={248} width={p.w} height={26} rx={p.kind === 'marker' ? 5 : 13} fill={col} fillOpacity={0.3 + 0.5 * lit} stroke={col} strokeWidth={2} />
                    </g>
                  );
                })}
                {mA > 0 && (
                  <path d={`M${carX + carW / 2} 190 L${(PILLS[4].x + PILLS[7].x + PILLS[7].w) / 2} 242`} stroke={BOX_LIT} strokeWidth={2.5} strokeDasharray="5 5" opacity={mA} />
                )}
              </g>
            );
          })}
        </g>
      )}
      {/* ── 5–7: the decoder ── */}
      {decA > 0.001 && (
        <g opacity={decA}>
          {inA > 0.01 &&
            [0, 1, 2, 3, 4].map((i) => {
              const x = 640 + (lerp(IN_BAR(0), IN_WORDS[2], i / 4) - 640) * 0.8;
              const off = (T * 40 + i * 13) % 26;
              return (
                <line key={i} x1={x} y1={IN_Y1 + 70} x2={lerp(x, dec[0] + dec[2] * (0.15 + i * 0.175), 1)} y2={dec[1]} stroke={VIOLET_LIT} strokeWidth={2} strokeDasharray="6 7" strokeDashoffset={-off} opacity={0.5 * inA} />
              );
            })}
          <rect x={dec[0] - 6} y={dec[1] - 6} width={dec[2] + 12} height={dec[3] + 12} rx={22} fill="#7aa2ff" opacity={0.08 + 0.05 * Math.sin(T * 3)} />
          <rect x={dec[0]} y={dec[1]} width={dec[2]} height={dec[3]} rx={18} fill={`url(#${UID}-dec)`} stroke="#8ea6d4" strokeWidth={2} />
          <rect x={dec[0] + 6} y={dec[1] + 5} width={dec[2] - 12} height={dec[3] * 0.3} rx={12} fill="#ffffff" opacity={0.06} />
          <Label x={dec[0] + dec[2] / 2} y={dec[1] + (dec[2] > 400 ? 46 : dec[3] / 2 + 11)} size={dec[2] > 400 ? 34 : 30} color={INK} weight={700}>
            decoder
          </Label>
          <Label x={dec[0] + dec[2] / 2} y={dec[1] + 80} size={24} color={SOFT} opacity={clamp01((dec[2] - 400) / 200) * v(S.cursor)}>
            next token, one at a time
          </Label>
        </g>
      )}
      {/* the output row */}
      {v(S.cursor) > 0.001 && outA > 0.001 && (
        <g opacity={outA}>
          {ANSWER.map((t, k) => {
            const local = gen - k;
            if (local <= 0) return null;
            const u = clamp01(local / 0.45);
            const y = lerp(dec[1] + dec[3] - 20, outY, smooth(u));
            const x = lerp(dec[0] + dec[2] / 2, OUT[k], smooth(u));
            return <Chip key={k} t={t} x={x} y={y} scale={lerp(0.5, 1, smooth(u))} opacity={clamp01(u * 3)} glow={1 - u} />;
          })}
          {/* each written token loops back into the decoder */}
          {ANSWER.map((_, k) => {
            const local = gen - k;
            if (local < 0.5 || local > 1.05 || k >= 8) return null;
            const p = clamp01((local - 0.5) / 0.35);
            const fade = 1 - clamp01((local - 0.85) / 0.2);
            const x1 = OUT[k];
            const tx = dec[0] + dec[2] * 0.5 + (x1 - 640) * 0.35;
            const d = `M${x1} ${outY - 26} Q ${(x1 + tx) / 2 - 40} ${outY - 70}, ${tx} ${dec[1] + dec[3]}`;
            return <path key={k} d={d} fill="none" stroke={SOFT} strokeWidth={2.5} pathLength={1} strokeDasharray={`${p} 1`} opacity={0.75 * fade} />;
          })}
          {gen < 9 && (
            <rect x={(OUT[Math.min(8, Math.floor(gen))] ?? OUT[0]) - 3 - chipWidth(ANSWER[Math.min(8, Math.floor(gen))]) / 2 - 8} y={outY - 26} width={5} height={52} rx={2} fill={INK} opacity={Math.sin(T * 10) > 0 ? 0.9 : 0.15} />
          )}
          {/* brackets: words, markers, coordinates — one vocabulary */}
          <Bracket x1={OUT[1] - chipWidth(ANSWER[1]) / 2} x2={OUT[1] + chipWidth(ANSWER[1]) / 2} y={outY + 32} draw={v(S.bW)} opacity={v(S.bW)} color={LILAC} />
          <Label x={OUT[1]} y={outY + 72} size={26} color={LILAC_LIT} opacity={v(S.bW)}>
            words
          </Label>
          {[0, 2, 3, 8].map((k) => (
            <Bracket key={k} x1={OUT[k] - chipWidth(ANSWER[k]) / 2} x2={OUT[k] + chipWidth(ANSWER[k]) / 2} y={outY + 32} draw={v(S.bM)} opacity={v(S.bM)} color={TEAL} />
          ))}
          <Label x={(OUT[2] + OUT[3]) / 2} y={outY + 72} size={26} color={TEAL_LIT} opacity={v(S.bM)}>
            markers
          </Label>
          <Bracket x1={OUT[4] - 50} x2={OUT[7] + 50} y={outY + 32} draw={v(S.bC)} opacity={v(S.bC)} color={AMBER} />
          <Label x={(OUT[4] + OUT[7]) / 2} y={outY + 72} size={26} color="#ffd88a" opacity={v(S.bC)}>
            coordinates
          </Label>
          <Bracket x1={OUT[0] - 80} x2={OUT[8] + 50} y={outY + 92} draw={v(S.bAll)} opacity={v(S.bAll)} color={INK} depth={12} />
          <Label x={640} y={outY + 140} size={32} color={INK} weight={700} opacity={v(S.bAll)}>
            one output vocabulary
          </Label>
        </g>
      )}

      <Label x={720} y={100} size={30} color={INK} weight={700} opacity={v(S.sftLab)}>
        step 1: learn from worked examples
      </Label>
      <Label x={720} y={540} size={22} color={DIM} opacity={v(S.sftLab)}>
        a sketch of training, not real data
      </Label>

      {/* ── 8–9: the small picture and its phrase ── */}
      {v(S.pic8) > 0.001 && (
        <g opacity={v(S.pic8)}>
          <StreetPicture uid={`${UID}-s`} f={FS} light={life * 6} />
          <Chip t={phTok} x={FS.x + FS.w / 2} y={FS.y + FS.h + 44} />
        </g>
      )}

      {/* ── 8: eight tries, scored ── */}
      {v(S.fan) > 0.001 && v(S.rlOut) < 1 && (
        <g opacity={1 - v(S.rlOut)}>
          {TRIES.map((tr, i) => {
            const u = stag(v(S.fan), i, 8, 3);
            if (u <= 0) return null;
            const y = lerp(FS.y + FS.h / 2, TRY_Y(i), smooth(u));
            const x0 = lerp(FS.x + FS.w, 446, smooth(u));
            const isBest = BEST.includes(i);
            const b = v(S.best);
            const k = isBest ? lerp(1, 1.12, b) : lerp(1, 0.6, b);
            const dim = isBest ? 1 : lerp(1, 0.55, b);
            const segs = [
              { c: PLACE_C, w: tr.s[0] * SEG * smooth(v(S.segP)) },
              { c: COVER_C, w: tr.s[1] * SEG * smooth(v(S.segC)) },
              { c: FORMAT_C, w: tr.s[2] * SEG * smooth(v(S.segF)) },
            ];
            let bx = 800;
            return (
              <g key={i} opacity={clamp01(u * 2) * dim}>
                {PILLS.map((p, pk) => {
                  const col = pk === tr.flaw ? '#fb7185' : p.kind === 'coord' ? AMBER : p.kind === 'marker' ? TEAL : LILAC;
                  return <rect key={pk} x={x0 + (p.x - 20) * 0.8} y={y - 11} width={p.w * 0.8} height={22} rx={p.kind === 'marker' ? 4 : 11} fill={col} fillOpacity={0.35} stroke={col} strokeWidth={1.5} />;
                })}
                {segs.map((sg, si) => {
                  const w = sg.w * k;
                  const r = <rect key={si} x={bx} y={y - 12} width={Math.max(0, w)} height={24} fill={sg.c} opacity={0.9} />;
                  bx += w;
                  return r;
                })}
                {isBest && b > 0 && <rect x={796} y={y - 16} width={bx - 792} height={32} rx={6} fill="none" stroke="#34d399" strokeWidth={2.5} opacity={b} />}
              </g>
            );
          })}
          <Label x={FS.x + FS.w / 2} y={FS.y + FS.h + 112} size={26} color={INK} opacity={clamp01(v(S.fan) * 2)}>
            8 tries per picture
          </Label>
          <Label x={800} y={112} size={24} anchor="start" color={SOFT} opacity={v(S.segP)}>
            scored on: <tspan fill={PLACE_C}>place</tspan>
            <tspan fill={COVER_C} opacity={v(S.segC)}> · coverage</tspan>
            <tspan fill={FORMAT_C} opacity={v(S.segF)}> · format</tspan>
          </Label>
          <Label x={990} y={540} size={22} color={DIM} opacity={v(S.segP)}>
            schematic bars, not real scores
          </Label>
        </g>
      )}
      <Label x={FS.x} y={112} size={28} anchor="start" color={INK} weight={700} opacity={v(S.rlLab) * (1 - v(S.rlOut))}>
        step 2: try, get scored, improve
      </Label>

      {/* ── 9: image + phrase → learned weights → answer text ── */}
      {v(S.weights) > 0.001 && (
        <g>
          <path d={`M${FS.x + FS.w + 14} 266 L${500 - 14} 266`} stroke={INK} strokeWidth={4} pathLength={1} strokeDasharray={`${v(S.arrow1)} 1`} />
          {v(S.arrow1) > 0.95 && <path d="M486 266 l-14 -9 l0 18 z" fill={INK} />}
          <g opacity={v(S.weights)} transform={`translate(610,266) scale(${lerp(0.7, 1, v(S.weights))}) translate(-610,-266)`}>
            <rect x={496} y={186} width={228} height={160} rx={22} fill="#7aa2ff" opacity={0.1 + 0.04 * Math.sin(T * 3)} />
            <rect x={502} y={192} width={216} height={148} rx={18} fill={`url(#${UID}-dec)`} stroke="#8ea6d4" strokeWidth={2} />
            <Label x={610} y={258} size={30} color={INK} weight={700}>
              learned
            </Label>
            <Label x={610} y={294} size={30} color={INK} weight={700}>
              weights
            </Label>
          </g>
          <path d="M610 346 L610 430" stroke={INK} strokeWidth={4} pathLength={1} strokeDasharray={`${v(S.arrow2)} 1`} />
          {v(S.arrow2) > 0.95 && <path d="M610 444 l-9 -14 l18 0 z" fill={INK} />}
          {ANSWER.map((t, k) => {
            const u = stag(v(S.write), k, 9, 2);
            if (u <= 0) return null;
            return <Chip key={k} t={t} x={OUT[k]} y={480 - 16 * (1 - smooth(u))} opacity={clamp01(u * 2)} glow={bump(u)} />;
          })}
          <Label x={1000} y={276} size={30} color={INK} weight={700} opacity={v(S.finLab)}>
            image + phrase → answer text
          </Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
