// The Shared Map, chapter 1: a search, a photo, a video and an article become points on one turning sphere; two
// specialist models split it in two and tear an article apart; one model that reads everything puts it all back.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ArticleCard,
  CHOICES,
  MUTE,
  RecipeCard,
  Dot,
  Example,
  GOLD,
  GREY,
  Globe,
  GlobeDefs,
  GlobeDot,
  Label,
  Model,
  NumberColumn,
  PINK,
  PhotoCard,
  Ribbon,
  TEAL,
  TXT,
  TextLines,
  Tile,
  VideoStrip,
  bump,
  clamp,
  glide,
  lerp,
  lerpP,
  offset,
  onGlobe,
  ringPath,
  span,
  stag,
  view,
} from './cast';
import type { P, TileKind } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'shared-map-1';
const RATE = 0.4; // degrees the map turns per second

// where things sit on the map (lon, lat)
const GOLD_AT: P = [-4, 12];
const PHOTO_AT: P = [-40, -14];
const VIDEO_AT: P = [44, 30];
const ARTICLE_AT: P = [36, -20];
const TOUCH: P = offset(GOLD_AT, 4.9, -0.8);
const MISMATCH: P = [-38, -16];
// the cards' first places on the stage, and their names' places
const PHOTO_HOME: P = [205, 285];
const VIDEO_HOME: P = [1070, 205];
const ARTICLE_HOME: P = [1070, 410];

// the stream of input pieces (an example), in reading order, the same row as chapter 2
const STREAM: { kind: TileKind; word?: string }[] = [
  { kind: 'word', word: 'a' },
  { kind: 'word', word: 'rabbit' },
  { kind: 'pic' },
  { kind: 'word', word: 'in' },
  { kind: 'word', word: 'the' },
  { kind: 'word', word: 'grass' },
  { kind: 'frame' },
];
const TS = 48;
const STREAM_W = (t: { kind: TileKind; word?: string }) =>
  t.kind === 'word' ? Math.max(TS, (t.word ?? '').length * TS * 0.32 + TS * 0.5) : TS;
const STREAM_X0 = 46;
const STREAM_X: number[] = (() => {
  const xs: number[] = [];
  let x = STREAM_X0;
  for (const t of STREAM) {
    const w = STREAM_W(t);
    xs.push(x + w / 2);
    x += w + 7;
  }
  return xs;
})();
const STREAM_END = STREAM_X[STREAM.length - 1] + TS / 2;
const MODEL_X = 700;
const MODEL_LEFT = MODEL_X - 3 * 26 - 23; // the first layer's left face
// the family in three sizes: radius grows with the square root of the size, so area follows it
const SIZES = [
  { name: 'WeMM 2B', x: 128, r: 30 },
  { name: 'WeMM 4B', x: 272, r: 42.4 },
  { name: 'WeMM 9B', x: 450, r: 63.6 },
];
const SIZES_Y = 300;
// the tray of training choices beside the map in the last line
const TRAY_X = 1055;
const TRAY_Y = [300, 366, 432];

// the question: three points far apart, drifting toward one place
const TARGET: P = [-32, 8];
const ASK_FROM: P[] = [
  [-86, 22],
  [6, 34],
  [12, -14],
];
const ASK_NEAR: P[] = [offset(TARGET, -9, 3), offset(TARGET, 7, 8), offset(TARGET, 4, -9)];
const ASK_TOUCH: P[] = [offset(TARGET, -3.6, 1.7), offset(TARGET, 3.6, 1.9), offset(TARGET, 0.1, -3.9)];
const ASK_COLOR = [GOLD, TEAL, PINK];
const ASK_NAME = ['sentence', 'photo', 'video'];
const RING: P[] = Array.from({ length: 13 }, (_, i) => {
  const b = (i / 13) * 2 * Math.PI + 0.3;
  const d = 17 + (i % 3) * 2;
  return offset(TARGET, d * Math.cos(b), d * Math.sin(b));
});

// four things handed to the model, and where their points land on the map at the right
const HAND_AT: P[] = [
  [-44, 22],
  [-18, 6],
  [-40, -10],
  [-12, 28],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const spin = tl.channel('spin', 0);
  const tick = tl.channel('tick', 0);
  const g = tl.channel('g', { x: 640, y: 330, r: 240 });
  const gIn = tl.channel('gIn', 0);
  const rib = tl.channel('rib', 0);
  const cond = tl.channel('cond', 0);
  const photo = tl.channel('photo', 0);
  const video = tl.channel('video', 0);
  const article = tl.channel('article', 0);
  const land = tl.channel('land', 0);
  const nums = tl.channel('nums', 0);
  const close = tl.channel('close', 0);
  const emb = tl.channel('emb', 0);
  const dotLbl = tl.channel('dotLbl', 1);
  const others = tl.channel('others', 1);
  const split = tl.channel('split', 0);
  const lblW = tl.channel('lblW', 0);
  const lblP = tl.channel('lblP', 0);
  const align = tl.channel('align', 0);
  const merge = tl.channel('merge', 0);
  const pair = tl.channel('pair', 1);
  const art = tl.channel('art', 0);
  const artLbl = tl.channel('artLbl', 0);
  const tear = tl.channel('tear', 0);
  const artOut = tl.channel('artOut', 0);
  const vid = tl.channel('vid', 0);
  const vidLbl = tl.channel('vidLbl', 0);
  const trLbl = tl.channel('trLbl', 0);
  const vsplit = tl.channel('vsplit', 0);
  const vOut = tl.channel('vOut', 0);
  const model = tl.channel('model', 0);
  const flow = tl.channel('flow', 0);
  const stream = tl.channel('stream', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const sweep = tl.channel('sweep', -1);
  const slide = tl.channel('slide', 0);
  const lmLbl = tl.channel('lmLbl', 0);
  const lit = tl.channel('lit', 0);
  const sizes = tl.channel('sizes', 0);
  const sizesIn = tl.channel('sizesIn', 0);
  const name = tl.channel('name', 0);
  const tag0 = tl.channel('tag0', 1);
  const cardsIn = tl.channel('cardsIn', 0);
  const card0 = tl.channel('card0', 0);
  const hand = [0, 1, 2, 3].map((i) => tl.channel(`hand${i}`, 0));
  const one = tl.channel('one', 0);
  const modelOut = tl.channel('modelOut', 0);
  const ask = tl.channel('ask', 0);
  const askIn = tl.channel('askIn', 0);
  const askGlow = [0, 1, 2].map((i) => tl.channel(`askGlow${i}`, 0));
  const target = tl.channel('target', 0);
  const settle = tl.channel('settle', 0);
  const ring = tl.channel('ring', 0);
  const ringHi = tl.channel('ringHi', 0);
  const askLblOut = tl.channel('askLblOut', 0);

  tl.tween(spin, RATE * D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(tick, D * 7, { at: 0, dur: D, ease: ease.linear });

  // 0 · a search, a photo, a video, an article
  tl.tween(gIn, 1, { at: 0, dur: 1.4, ease: ease.enter });
  tl.tween(rib, 1, { at: voice.on(0, 'rabbit') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(cond, 1, { at: voice.after(0, 'grass') + 0.15, dur: 0.8, ease: ease.move });
  tl.tween(photo, 1, { at: voice.on(0, 'photo'), dur: 0.9, ease: ease.enter });
  tl.tween(video, 1, { at: voice.on(0, 'video'), dur: 0.9, ease: ease.enter });
  tl.tween(article, 1, { at: voice.on(0, 'article'), dur: 0.9, ease: ease.enter });
  tl.tween(tag0, 0, { at: voice.on(1, 'list') - 0.45, dur: 0.4, ease: ease.enter });

  // 1 · each becomes a list of numbers: a point; matches sit close
  tl.tween(land, 1, { at: voice.on(1, 'compare'), dur: 2.6, ease: ease.linear });
  tl.tween(nums, 1, { at: voice.on(1, 'list of numbers') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nums, 0, { at: voice.on(1, 'things'), dur: 0.5, ease: ease.enter });
  tl.tween(close, 1, { at: voice.on(1, 'close together'), dur: 1.3, ease: ease.move });
  tl.tween(dotLbl, 0, { at: voice.on(1, 'That list'), dur: 0.5, ease: ease.enter });
  tl.tween(emb, 1, { at: voice.on(1, 'embedding'), dur: 0.6, ease: ease.enter });

  // 2 · two specialists
  tl.tween(emb, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(others, 0, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(2, 'two specialists'), dur: 1.2, ease: ease.move });
  tl.tween(lblW, 1, { at: voice.on(2, 'words'), dur: 0.5, ease: ease.enter });
  tl.tween(lblP, 1, { at: voice.on(2, 'pictures'), dur: 0.5, ease: ease.enter });
  tl.tween(align, 1, { at: voice.on(2, 'lines the two up'), dur: 1.2, ease: ease.move });

  // 3 · back to one sphere; an article mixes both kinds, and tears
  tl.tween(merge, 1, { at: voice.at(3), dur: 1.2, ease: ease.move });
  tl.tween(lblW, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(lblP, 0, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(pair, 0, { at: voice.on(3, 'article') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(art, 1, { at: voice.on(3, 'article'), dur: 0.7, ease: ease.enter });
  tl.tween(artLbl, 1, { at: voice.on(3, 'mixes'), dur: 0.5, ease: ease.enter });
  tl.tween(tear, 1, { at: voice.on(3, "don't"), dur: 1.1, ease: ease.move });

  // 4 · a video with its transcript gives two separate points; each piece is named as it is said
  tl.tween(artOut, 1, { at: voice.at(4), dur: 0.8, ease: ease.move });
  tl.tween(artLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  tl.tween(vid, 1, { at: voice.on(4, 'a video') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(vidLbl, 1, { at: voice.on(4, 'a video'), dur: 0.5, ease: ease.enter });
  tl.tween(trLbl, 1, { at: voice.on(4, 'spoken transcript'), dur: 0.5, ease: ease.enter });
  tl.tween(vsplit, 1, { at: voice.on(4, 'two separate lists'), dur: 1.1, ease: ease.move });

  // 5 · a language model that reads one stream, in order
  tl.tween(vOut, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(vidLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(trLbl, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  tl.tween(g, { x: 1060, y: 330, r: 168 }, { at: voice.at(5), dur: 1.3, ease: ease.move });
  tl.tween(model, 1, { at: voice.on(5, 'language model'), dur: 0.8, ease: ease.enter });
  tl.tween(lmLbl, 1, { at: voice.on(5, 'language model'), dur: 0.6, ease: ease.enter });
  tl.tween(stream, 1, { at: voice.on(5, 'reads') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(flow, 1, { at: voice.on(5, 'reads') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(sweep, STREAM.length + 0.5, { at: voice.on(5, 'text'), dur: voice.after(5, 'frames') - voice.on(5, 'text'), ease: ease.linear });
  tl.tween(oneLbl, 1, { at: voice.on(5, 'single stream'), dur: 0.5, ease: ease.enter });
  tl.tween(slide, 1, { at: voice.on(5, 'single stream'), dur: 1.3, ease: ease.move });

  // 6 · one family for all of it, in three sizes
  tl.tween(oneLbl, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(stream, 0, { at: voice.at(6), dur: 0.3, ease: ease.enter });
  tl.tween(lmLbl, 0, { at: voice.on(6, 'built'), dur: 0.5, ease: ease.enter });
  tl.tween(lit, 1, { at: voice.on(6, 'one family'), dur: 0.8, ease: ease.enter });
  tl.tween(sizesIn, 1, { at: voice.on(6, 'three sizes') - 0.1, dur: 0.55, ease: ease.pop });
  tl.tween(sizes, 1, { at: voice.on(6, 'WeMM'), dur: 1.0, ease: ease.move });
  tl.tween(name, 1, { at: voice.on(6, 'WeMM') + 0.1, dur: 0.6, ease: ease.enter });
  const handWords = ['sentence', 'photo', 'video', 'mix'];
  hand.forEach((h, i) => tl.tween(h, 1, { at: voice.on(6, handWords[i]) - 0.1, dur: 1.3, ease: ease.linear }));
  tl.tween(one, 1, { at: voice.on(6, 'one list'), dur: 1.0, ease: ease.linear });

  // 7 · the question
  tl.tween(modelOut, 1, { at: voice.at(7), dur: 0.7, ease: ease.enter });
  tl.tween(g, { x: 640, y: 330, r: 300 }, { at: voice.at(7), dur: 1.4, ease: ease.move });
  tl.tween(askIn, 1, { at: voice.at(7) + 0.7, dur: 0.8, ease: ease.enter });
  tl.tween(ask, 1, { at: voice.on(7, 'teach'), dur: voice.after(7, 'place') - voice.on(7, 'teach'), ease: ease.move });
  ['sentence', 'photo', 'video'].forEach((w, i) =>
    tl.tween(askGlow[i], 1, { at: voice.on(7, w), dur: 0.5, ease: ease.enter }),
  );
  tl.tween(target, 1, { at: voice.on(7, 'same right place'), dur: 0.5, ease: ease.enter });

  // 8 · settle; the wrong answers around them
  tl.tween(settle, 1, { at: voice.on(8, 'map'), dur: 1.2, ease: ease.move });
  tl.tween(target, 0, { at: voice.on(8, 'learned'), dur: 0.6, ease: ease.enter });
  tl.tween(ring, 1, { at: voice.on(8, 'examples'), dur: 1.4, ease: ease.linear });
  tl.tween(g, { x: 510, y: 330, r: 262 }, { at: voice.on(8, 'In a small') - 0.6, dur: 2.6, ease: ease.move });
  tl.tween(askLblOut, 1, { at: voice.on(8, 'small test of three training choices'), dur: 0.6, ease: ease.enter });
  tl.tween(cardsIn, 1, { at: voice.on(8, 'small test of three training choices'), dur: 1.1, ease: ease.linear });
  tl.tween(card0, 1, { at: voice.on(8, 'mattered most'), dur: 0.6, ease: ease.enter });
  tl.tween(ringHi, 1, { at: voice.on(8, 'wrong answers'), dur: 0.7, ease: ease.enter });

  return {
    tl,
    spin,
    tick,
    g,
    gIn,
    rib,
    cond,
    photo,
    video,
    article,
    land,
    nums,
    close,
    emb,
    dotLbl,
    others,
    split,
    lblW,
    lblP,
    align,
    merge,
    pair,
    art,
    artLbl,
    tear,
    artOut,
    vid,
    vidLbl,
    trLbl,
    vsplit,
    vOut,
    model,
    flow,
    stream,
    oneLbl,
    sweep,
    slide,
    lmLbl,
    lit,
    sizes,
    sizesIn,
    name,
    tag0,
    cardsIn,
    card0,
    hand,
    one,
    modelOut,
    ask,
    askIn,
    askGlow,
    target,
    settle,
    ring,
    ringHi,
    askLblOut,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const spin = s.get(S.spin);
  const g = s.get(S.g);
  const gIn = s.get(S.gIn);
  const v = view(g.x, g.y, g.r, spin);

  // two specialists: the sphere splits in two
  const sp = clamp(s.get(S.split) - s.get(S.merge));
  const vL = view(lerp(g.x, 375, sp), g.y, lerp(g.r, 180, sp), spin);
  const vR = view(lerp(g.x, 905, sp), g.y, lerp(g.r, 180, sp), spin);

  // ── the first four things
  const rib = s.get(S.rib);
  const cond = s.get(S.cond);
  const land = s.get(S.land);
  const others = s.get(S.others);
  const goldSpot = onGlobe(vL, GOLD_AT[0], GOLD_AT[1]);
  const ribPos = lerpP([640, 170], [goldSpot.x, goldSpot.y], Math.min(1, rib * 0.85 + cond * 0.15));
  const goldO = s.get(S.pair) * clamp(cond * 1.4 - 0.3);

  // the photo point's place
  const close = s.get(S.close);
  const align = s.get(S.align);
  const merge = s.get(S.merge);
  let photoAt = glide(PHOTO_AT, TOUCH, close);
  if (merge > 0) photoAt = glide(GOLD_AT, TOUCH, merge);
  else if (s.get(S.split) > 0) photoAt = glide(glide(TOUCH, MISMATCH, s.get(S.split)), GOLD_AT, align);

  const cards = [
    { home: PHOTO_HOME, at: photoAt, color: TEAL, name: 'photo', ch: S.photo, side: -1 },
    { home: VIDEO_HOME, at: VIDEO_AT, color: PINK, name: 'video', ch: S.video, side: 1 },
    { home: ARTICLE_HOME, at: ARTICLE_AT, color: GOLD, name: 'article', ch: S.article, side: 1, half: TEAL },
  ];

  // ── the question
  const ask = s.get(S.ask);
  const settle = s.get(S.settle);
  const askIn = s.get(S.askIn);
  const askAt = (i: number): P => glide(glide(ASK_FROM[i], ASK_NEAR[i], ask), ASK_TOUCH[i], settle);
  const nums = s.get(S.nums);
  const emb = s.get(S.emb);
  const tick = s.get(S.tick);

  // ── the language model and its stream
  const model = s.get(S.model) * (1 - s.get(S.modelOut));
  const flow = s.get(S.flow);
  const stream = s.get(S.stream);
  const sizes = s.get(S.sizes);
  const one = s.get(S.one);

  const vid = s.get(S.vid);
  const vsplit = s.get(S.vsplit);
  const vOut = s.get(S.vOut);
  const vidPink: P = [-spin - 64, 8];
  const vidGold: P = [-spin + 58, -4];

  return (
    <g>
      <GlobeDefs id={ID} />
      {/* the map (or the two specialists' maps) */}
      {sp > 0.001 ? (
        <>
          <Globe id={ID} v={vL} o={gIn} />
          <Globe id={ID} v={vR} o={gIn} />
        </>
      ) : (
        <Globe id={ID} v={v} o={gIn} />
      )}

      {/* 1 · the four things become points */}
      {cards.map((c, i) => {
        const arrive = s.get(c.ch);
        const u = stag(land, i, 3, 0.5);
        const fly = u;
        const vv = i === 0 ? vR : v;
        const spot = onGlobe(vv, c.at[0], c.at[1]);
        const from: P = [c.home[0] + (c.side < 0 ? -320 : 320) * (1 - arrive), c.home[1]];
        const pos = lerpP(from, [spot.x, spot.y], fly);
        const k = 1 - fly;
        const cardO = arrive * (fly < 1 ? 1 : 0);
        const dotO = clamp((fly - 0.75) / 0.25) * (i === 0 ? s.get(S.pair) : others);
        const lblO = dotO * s.get(S.dotLbl) * (i === 0 ? 1 - sp : 1);
        const cardLbl = arrive * (1 - clamp(fly * 3));
        const sideX = c.side < 0 ? -22 : 22;
        const lx = i === 0 ? lerp(spot.x - 22, spot.x + 20, close) : spot.x + sideX;
        const ly = i === 0 ? lerp(spot.y, spot.y + 30, close) : spot.y;
        const la: 'start' | 'end' = i === 0 ? (close > 0.5 ? 'start' : 'end') : c.side < 0 ? 'end' : 'start';
        return (
          <g key={c.name}>
            {i === 0 && <PhotoCard id={`${ID}-photo`} x={pos[0]} y={pos[1]} s={1.15 * k} o={cardO} />}
            {i === 1 && <VideoStrip id={`${ID}-video`} x={pos[0]} y={pos[1]} s={0.66 * k} o={cardO} />}
            {i === 2 && <ArticleCard id={`${ID}-art0`} x={pos[0]} y={pos[1]} s={0.6 * k} o={cardO} />}
            <Label x={c.home[0]} y={c.home[1] + (i === 0 ? 92 : i === 1 ? 70 : 88)} o={cardLbl}>
              {c.name}
            </Label>
            <GlobeDot v={vv} at={c.at} color={c.color} half={c.half} o={dotO * (i === 0 ? 1 : 1)} />
            <Label
              x={lx}
              y={ly}
              anchor={la}
              o={lblO * spot.a}
              color={c.color === GOLD ? GOLD : c.color}
              size={26}
            >
              {c.name}
            </Label>
          </g>
        );
      })}

      {/* the sentence: a ribbon that becomes the gold point */}
      <Ribbon x={ribPos[0]} y={ribPos[1]} text="a rabbit in the grass" o={rib * (1 - cond)} k={1 - cond * 0.92} />
      <Example x={640} y={ribPos[1] + 52} o={rib * s.get(S.tag0)} />
      <GlobeDot v={vL} at={GOLD_AT} color={GOLD} o={goldO} glow={1 + bump(close) * 0.6} />
      <Label
        x={goldSpot.x + 22}
        y={goldSpot.y - 26}
        anchor="start"
        size={26}
        color={GOLD}
        o={goldO * s.get(S.dotLbl) * (1 - sp)}
      >
        sentence
      </Label>

      {/* a list of numbers, for a beat */}
      <NumberColumn x={goldSpot.x - 70} y={goldSpot.y} rows={5} size={21} tick={tick} o={nums} color={GOLD} seed={1} />
      <Label x={goldSpot.x - 70} y={goldSpot.y - 104} size={24} color={TXT} weight={600} o={nums}>
        a list of numbers
      </Label>
      <Example x={goldSpot.x - 70} y={goldSpot.y - 76} text="made-up digits" o={nums} />

      {/* each point is an embedding */}
      <Label x={goldSpot.x - 12} y={goldSpot.y - 104} anchor="middle" size={24} color={TXT} weight={500} o={emb}>
        each point is an
      </Label>
      <Label x={goldSpot.x - 12} y={goldSpot.y - 58} anchor="middle" size={40} color={TXT} weight={700} o={emb}>
        embedding
      </Label>

      {/* 2 · two specialists */}
      <Label x={vL.cx} y={vL.cy - vL.r - 34} size={30} o={s.get(S.lblW)}>
        model for words
      </Label>
      <Label x={vR.cx} y={vR.cy - vR.r - 34} size={30} o={s.get(S.lblP)}>
        model for pictures
      </Label>
      {align > 0.01 && sp > 0.5 && (() => {
        const a = onGlobe(vL, GOLD_AT[0], GOLD_AT[1]);
        const b = onGlobe(vR, photoAt[0], photoAt[1]);
        const u = clamp((align - 0.6) / 0.4) * clamp((sp - 0.5) * 2);
        return (
          <line
            x1={a.x + 16}
            y1={a.y}
            x2={lerp(a.x + 16, b.x - 16, u)}
            y2={lerp(a.y, b.y, u)}
            stroke={GOLD}
            strokeWidth={2}
            strokeDasharray="6 8"
            opacity={0.75}
          />
        );
      })()}
      {/* the two dots keep their names on the one sphere, until the article comes */}
      <Label x={650} y={352} size={26} anchor="end" color={GOLD} o={clamp(merge * 2 - 1) * s.get(S.pair) * (1 - clamp(s.get(S.art) * 4))}>
        sentence
      </Label>
      <Label x={726} y={352} size={26} anchor="start" color={TEAL} o={clamp(merge * 2 - 1) * s.get(S.pair) * (1 - clamp(s.get(S.art) * 4))}>
        photo
      </Label>
      {sp > 0.01 && (
        <>
          <Label x={vL.cx} y={vL.cy + vL.r + 34} size={24} color={GOLD} o={clamp(sp * 2 - 1) * s.get(S.lblW) * (1 - align)}>
            sentence
          </Label>
          <Label x={vR.cx} y={vR.cy + vR.r + 34} size={24} color={TEAL} o={clamp(sp * 2 - 1) * s.get(S.lblP) * (1 - align)}>
            photo
          </Label>
          <Label x={640} y={vL.cy + vL.r + 34} size={26} color={TXT} o={align * (1 - merge)}>
            lined up
          </Label>
        </>
      )}

      {/* 3 · the article that mixes both kinds, torn in two */}
      {(() => {
        const a = s.get(S.art);
        const out = s.get(S.artOut);
        const tear = s.get(S.tear) + out * 1.4;
        return (
          <>
            <ArticleCard id={`${ID}-art`} x={640} y={335} s={lerp(0.7, 1.15, a)} o={a * (1 - out)} tear={tear} />
            <Label x={640} y={170} size={30} o={s.get(S.artLbl)}>
              words + pictures, together
            </Label>
          </>
        );
      })()}

      {/* 4 · a video and its transcript → two separate points */}
      {(() => {
        const k = 1 - vsplit;
        const pinkS = onGlobe(v, vidPink[0], vidPink[1]);
        const goldS = onGlobe(v, vidGold[0], vidGold[1]);
        const sp1 = lerpP([640, 290], [pinkS.x, pinkS.y], vsplit);
        const sp2 = lerpP([640, 405], [goldS.x, goldS.y], vsplit);
        const dotsO = clamp((vsplit - 0.7) / 0.3) * (1 - vOut);
        return (
          <>
            <VideoStrip id={`${ID}-vid`} x={sp1[0]} y={sp1[1]} s={1.05 * k} o={vid * (vsplit < 1 ? 1 : 0)} />
            <g transform={`translate(${sp2[0]},${sp2[1]}) scale(${k})`} opacity={vid * (vsplit < 1 ? 1 : 0)}>
              <TextLines w={340} h={56} rows={2} seed={8} />
            </g>
            <Label x={sp1[0] - 196 * k} y={sp1[1] + 10} anchor="end" size={28} color={PINK} o={s.get(S.vidLbl) * clamp(1 - vsplit * 2.5)}>
              video
            </Label>
            <Label x={sp2[0] - 196 * k} y={sp2[1] + 10} anchor="end" size={28} color={GOLD} o={s.get(S.trLbl) * clamp(1 - vsplit * 2.5)}>
              transcript
            </Label>
            <Dot x={pinkS.x} y={pinkS.y} color={PINK} o={dotsO * pinkS.a} />
            <Dot x={goldS.x} y={goldS.y} color={GOLD} o={dotsO * goldS.a} />
            <Label x={pinkS.x - 24} y={pinkS.y} anchor="end" size={26} color={PINK} o={dotsO}>
              video
            </Label>
            <Label x={goldS.x + 24} y={goldS.y} anchor="start" size={26} color={GOLD} o={dotsO}>
              transcript
            </Label>
          </>
        );
      })()}

      {/* 5 · one stream into a language model, in reading order */}
      {stream > 0.001 &&
        STREAM.map((t, i) => {
          const sl = s.get(S.slide);
          const x = STREAM_X[i] - 40 * (1 - flow) + (MODEL_X - STREAM_X0) * sl;
          const into = clamp((x + STREAM_W(t) / 2 - MODEL_LEFT + 6) / 26);
          const o = stream * flow * (1 - into);
          if (o <= 0.01) return null;
          const sw = s.get(S.sweep);
          const hl = sw >= 0 ? clamp(1 - Math.abs(sw - i - 0.5) / 1.1) : 0;
          return (
            <g key={i}>
              {hl > 0.01 && (
                <rect x={x - STREAM_W(t) / 2 - 6} y={330 - TS / 2 - 6} width={STREAM_W(t) + 12} height={TS + 12} rx={11} fill="#ffffff" opacity={0.16 * hl * o} />
              )}
              <Tile id={`${ID}-st${i}`} x={x} y={330} kind={t.kind} word={t.word} s={TS} o={o} piece={1} />
            </g>
          );
        })}
      <Example x={STREAM_X0} y={330 - 52} anchor="start" o={stream * flow * (1 - s.get(S.slide))} />
      <Label x={(STREAM_X0 + STREAM_END) / 2} y={392} size={28} o={s.get(S.oneLbl) * (1 - clamp(s.get(S.slide) * 1.6))}>
        one stream in
      </Label>
      <Model id={ID} x={MODEL_X} y={330} h={330} o={model} lit={s.get(S.lit)} />
      <Label x={MODEL_X} y={330 - 165 - 50} size={28} o={model * s.get(S.lmLbl)}>
        layers of a language model
      </Label>
      <Label x={MODEL_X} y={330 - 165 - 50} size={38} weight={700} color={TEAL} o={model * s.get(S.name)}>
        WeMM-Embedding
      </Label>
      {/* one family, in three sizes, that become the one model under the name */}
      {s.get(S.sizesIn) > 0.001 && sizes < 1 &&
        SIZES.map((z, i) => {
          const k = s.get(S.sizesIn);
          const u = sizes;
          const cx = lerp(z.x, MODEL_X, u);
          const cy = lerp(SIZES_Y, 330, u);
          const r = Math.max(2, z.r * Math.min(1.15, k) * (1 - u * 0.85));
          return (
            <g key={i}>
              <Globe id={ID} v={view(cx, cy, r, spin * 3 + i * 50)} o={clamp(k * 1.4) * (1 - clamp((u - 0.6) / 0.4))} skin={0.7} />
              <Label x={z.x} y={SIZES_Y + 64 + 34} size={26} color={TEAL} o={clamp(k * 1.4) * (1 - clamp(u * 3))}>
                {z.name}
              </Label>
            </g>
          );
        })}

      {/* 6 · hand it anything, get back one point */}
      {S.hand.map((ch, i) => {
        const u = s.get(ch);
        if (u <= 0 || model <= 0.01) return null;
        const slide = clamp(u / 0.45);
        const out = clamp((u - 0.45) / 0.55);
        const x = lerp(150, MODEL_X - 60, slide);
        const itemO = clamp(slide * 4) * (1 - clamp((slide - 0.75) / 0.25));
        const spot = onGlobe(v, HAND_AT[i][0], HAND_AT[i][1]);
        const p = lerpP([MODEL_X + 100, 330], [spot.x, spot.y], out);
        const arc = Math.sin(out * Math.PI) * -40;
        const color = [GOLD, TEAL, PINK, GOLD][i];
        const glow = 1 + bump(one) * 1.2;
        return (
          <g key={i} opacity={model}>
            {i === 0 && <Ribbon x={x} y={330} text="rabbit" size={26} o={itemO} />}
            {i === 1 && <PhotoCard id={`${ID}-h1`} x={x} y={330} s={0.7} o={itemO} />}
            {i === 2 && <VideoStrip id={`${ID}-h2`} x={x} y={330} s={0.34} o={itemO} />}
            {i === 3 && <ArticleCard id={`${ID}-h3`} x={x} y={330} s={0.36} o={itemO} />}
            <Dot x={p[0]} y={p[1] + arc} r={9} color={color} half={i === 3 ? TEAL : undefined} o={clamp(out * 3) * (out < 1 ? 1 : spot.a)} glow={glow} />
          </g>
        );
      })}

      {/* 7 · three points, far apart, drift toward one place and stop short */}
      {askIn > 0.001 && (
        <>
          {s.get(S.target) > 0.01 && (
            <>
              <path d={ringPath(v, TARGET, 5)} fill="none" stroke={TXT} strokeWidth={2} strokeDasharray="5 7" opacity={0.7 * s.get(S.target)} />
              {(() => {
                const t = onGlobe(v, TARGET[0], TARGET[1]);
                return (
                  <Label x={t.x} y={t.y - 92} size={34} weight={700} o={s.get(S.target)}>
                    the same place?
                  </Label>
                );
              })()}
            </>
          )}
          {RING.map((r, i) => {
            const u = stag(s.get(S.ring), i, RING.length, 0.35);
            const hi = s.get(S.ringHi);
            return <GlobeDot key={i} v={v} at={r} r={7} color={GREY} o={u * (0.45 + 0.55 * hi)} glow={0.3 + hi * 0.9} />;
          })}
          {[0, 1, 2].map((i) => {
            const at = askAt(i);
            const sp2 = onGlobe(v, at[0], at[1]);
            const gl = s.get(S.askGlow[i]);
            const side = i === 0 ? -1 : 1;
            const dy = i === 2 ? 22 : -14;
            return (
              <g key={i}>
                <GlobeDot v={v} at={at} color={ASK_COLOR[i]} o={askIn} glow={0.5 + gl * 0.9} />
                <Label
                  x={sp2.x + side * 24}
                  y={sp2.y + dy}
                  anchor={side < 0 ? 'end' : 'start'}
                  size={26}
                  color={ASK_COLOR[i]}
                  o={gl * askIn * (1 - s.get(S.askLblOut))}
                >
                  {ASK_NAME[i]}
                </Label>
              </g>
            );
          })}
          {(() => {
            const hi = s.get(S.ringHi);
            const p = onGlobe(v, ...offset(TARGET, 22, 9));
            return (
              <>
                <Label x={p.x + 30} y={p.y - 30} anchor="start" size={32} weight={700} color="#d6dde0" o={hi}>
                  wrong answers
                </Label>
                <Example x={p.x + 30} y={p.y + 6} anchor="start" o={hi} />
              </>
            );
          })()}
        </>
      )}

      {/* 8 · the three training choices the authors tested; the first mattered most */}
      {s.get(S.cardsIn) > 0.001 && (
        <g>
          <Label x={TRAY_X} y={TRAY_Y[0] - 58} size={22} weight={500} color={MUTE} o={clamp(s.get(S.cardsIn) * 3)}>
            small test (2B) · 3 choices
          </Label>
          {CHOICES.map((c, i) => (
            <RecipeCard key={i} x={TRAY_X} y={TRAY_Y[i]} text={c} o={stag(s.get(S.cardsIn), i, 3, 0.5)} glow={i === 0 ? s.get(S.card0) : 0} />
          ))}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
