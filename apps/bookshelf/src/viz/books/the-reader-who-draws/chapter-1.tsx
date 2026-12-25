// The Reader Who Draws, chapter 1: a glowing stack that reads a street photo is asked to draw; a bolted-on painter
// lays a picture down in brush strokes, then drops away and the picture sinks back into static. A brush grown from
// the stack's own plates costs it reading: six named score cards sink, HallusionBench most, and pour into one
// falling average, until Beers keeps the reader's own eyes and language model.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ReactNode } from 'react';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD,
  Beam,
  CARD,
  DIM,
  DRAW6,
  FONT,
  HB6,
  HEAD,
  INK,
  Label,
  OTHER,
  PAINTER_NOZZLE,
  PIX,
  Painter,
  PixelCanvas,
  QUESTION,
  QUESTION_Y,
  READ6,
  READER,
  Reader,
  SIGN,
  ScoreCard,
  TESTS6,
  Vial,
  cardX,
  clamp,
  frac,
  lerp,
  mix,
  smooth,
  span,
  stackTop,
  stag,
  strokeHead,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-reader-who-draws-1';

// layout
const SX = 360;
const SB = 505;
const RS = 1.12;
const TOP = stackTop(SB, RS);
const CV = { x: 760, y: 150, size: 300 };
// where the canvas waits, small, at the brush's tip, once the cards need the room
const PCV = { x: 600, y: 92, size: 84 };
const signX = CV.x + (((SIGN.x0 + SIGN.x1) / 2) / PIX) * CV.size;
const signY = CV.y + ((SIGN.y0 - 1) / PIX) * CV.size;
// the painter: top-left of its front face
const MX = 585;
const MY = 300;
// the average tank (the six cards pour into it); its own, taller scale so a 0.075 fall can be seen
const TANK = { x: 716, base: 470, w: 260, h: 380, per: 520 };
const tankY = (v: number) => TANK.base - v * TANK.per;
const AVG_READ = 0.604;
const AVG_DRAW = 0.529;
// brush grown from the top plate
const BR0: [number, number] = [SX + 40, TOP - 16];
const BR1: [number, number] = [SX + 165, TOP - 50];
// the plates that dim further when the cost is named (several, never all)
const COST_PLATES = new Set([2, 3, 6, 9, 10]);
// the chips under the card row: centred on the row; HallusionBench's line sits under its card, kept off the edge
const CHIP_X = (cardX(0) + cardX(5)) / 2;
const HB_WHAT_X = 1030;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the reader rises, reads a street photo
  const rise = ch('rise');
  const photoIn = ch('photoIn');
  const ask = ch('ask');
  const pulse = ch('pulse', -9);
  const bubble = ch('bubble');
  const readerLbl = ch('readerLbl');
  tl.tween(rise, 1, { at: V.on(0, 'read') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(photoIn, 1, { at: V.on(0, 'photo'), dur: 0.9, ease: ease.move });
  tl.tween(ask, 1, { at: V.on(0, 'ask'), dur: 0.6, ease: ease.draw });
  tl.set(pulse, -0.1, V.on(0, 'ask') + 0.3);
  tl.tween(pulse, 1.15, { at: V.on(0, 'ask') + 0.3, dur: 1.1, ease: ease.linear });
  tl.tween(bubble, 1, { at: V.on(0, 'sign'), dur: 0.5, ease: ease.pop });
  tl.tween(ask, 0, { at: V.on(0, 'tells'), dur: 0.6, ease: ease.enter });
  tl.tween(readerLbl, 1, { at: V.on(0, 'the#2'), dur: 0.6, ease: ease.enter });

  // 1 — asked to draw: the photo is taken in; a canvas of static, and the plates search in vain
  const photoGone = ch('photoGone');
  const frame = ch('frame');
  const search = ch('search');
  tl.tween(bubble, 0, { at: V.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(photoGone, 1, { at: V.at(1), dur: 0.8, ease: ease.move });
  tl.set(pulse, -0.1, V.at(1) + 0.4);
  tl.tween(pulse, 1.15, { at: V.at(1) + 0.4, dur: 0.9, ease: ease.linear });
  tl.tween(frame, 1, { at: V.on(1, 'draw') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(search, 1, { at: V.on(1, 'draw') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(readerLbl, 0, { at: V.on(1, 'different'), dur: 0.5, ease: ease.enter });
  tl.tween(search, 0, { at: V.at(2) - 0.2, dur: 0.6, ease: ease.enter });

  // 2 — a painter is bolted on, takes guidance, and lays the picture down in strokes
  const machine = ch('machine');
  const clampOn = ch('clampOn');
  const painterL = ch('painterL');
  const guide = ch('guide');
  const strokes = ch('strokes');
  const sharp = ch('sharp', 0.2);
  const clear = ch('clear', 1);
  tl.tween(machine, 1, { at: V.on(2, 'bolt'), dur: 0.8, ease: ease.move });
  tl.tween(clampOn, 1, { at: V.on(2, 'bolt') + 0.75, dur: 0.35, ease: ease.pop });
  tl.tween(painterL, 1, { at: V.on(2, 'second'), dur: 0.5, ease: ease.enter });
  tl.tween(guide, 1, { at: V.on(2, 'guidance'), dur: 0.7, ease: ease.draw });
  tl.tween(strokes, 1, { at: V.on(2, 'paints') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(sharp, 3, { at: V.on(2, 'paints') + 0.2, dur: 1.3, ease: ease.move });

  // 3 — the painter drops away; its picture sinks back into static; the question
  const drop = ch('drop');
  const q = ch('q');
  tl.tween(drop, 1, { at: V.on(3, 'question'), dur: 1.1, ease: ease.move });
  tl.tween(guide, 0, { at: V.on(3, 'question'), dur: 0.3, ease: ease.enter });
  tl.tween(painterL, 0, { at: V.on(3, 'question'), dur: 0.4, ease: ease.enter });
  tl.tween(clear, 0, { at: V.on(3, 'question') + 0.15, dur: 1.2, ease: ease.move });
  tl.tween(q, 5, { at: V.on(3, 'reads'), dur: 0.35, ease: ease.linear });
  tl.tween(q, 11, { at: V.on(3, 'draw'), dur: 0.35, ease: ease.linear });
  tl.tween(q, QUESTION.length, { at: V.on(3, 'without'), dur: 1.0, ease: ease.linear });

  // 4 — one model for both: a brush grows from the top plate and tries a few rough strokes; then the cards rise
  const brush = ch('brush');
  const brushL = ch('brushL');
  const stroke = ch('stroke');
  const park = ch('park');
  const cards = ch('cards');
  tl.tween(brush, 1, { at: V.on(4, 'train'), dur: 1.0, ease: ease.move });
  tl.tween(brushL, 1, { at: V.on(4, 'one model'), dur: 0.5, ease: ease.enter });
  tl.tween(stroke, 1, { at: V.on(4, 'draw'), dur: 0.5, ease: ease.draw });
  tl.set(strokes, 0, V.on(4, 'draw'));
  tl.set(sharp, 0, V.on(4, 'draw'));
  tl.set(clear, 1, V.on(4, 'draw'));
  tl.tween(strokes, 0.45, { at: V.on(4, 'draw') + 0.3, dur: 1.4, ease: ease.linear });
  tl.tween(stroke, 0, { at: V.on(4, 'bolted'), dur: 0.5, ease: ease.enter });
  tl.tween(clear, 0, { at: V.on(4, 'but'), dur: 0.8, ease: ease.move });
  tl.tween(park, 1, { at: V.on(4, 'but'), dur: 0.9, ease: ease.move });
  tl.tween(cards, 1, { at: V.on(4, 'measured'), dur: 1.0, ease: ease.linear });

  // 5 — six reading tests, all lower
  const sink = ch('sink');
  const dim = ch('dim');
  tl.tween(sink, 1, { at: V.on(5, 'lower'), dur: 0.9, ease: ease.move });
  tl.tween(dim, 0.25, { at: V.on(5, 'lower'), dur: 1.0, ease: ease.move });
  // when they were measured and on what scale, as one line
  const stepsTag = ch('stepsTag');
  tl.tween(stepsTag, 1, { at: V.on(5, 'after 10,000'), dur: 0.5, ease: ease.enter });
  // what the six tests are; "one model" has done its work and makes room
  const testsChip = ch('testsChip');
  tl.tween(testsChip, 1, { at: V.on(5, 'six reading tests'), dur: 0.5, ease: ease.enter });
  tl.tween(brushL, 0, { at: V.on(5, 'six reading tests'), dur: 0.5, ease: ease.enter });
  // the chip makes way for the key to the dashes and red bands, which come in with them; the key stays until Beers
  const key = ch('key');
  tl.tween(testsChip, 0, { at: V.on(5, 'lower') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(key, 1, { at: V.on(5, 'lower') + 0.1, dur: 0.5, ease: ease.enter });

  // 6 — the biggest drop lifts out: HallusionBench, 0.39 → 0.21
  const lift = ch('lift');
  const hbVal = ch('hbVal', DRAW6[HB6]);
  const n39 = ch('n39');
  const n21 = ch('n21');
  tl.tween(lift, 1, { at: V.on(6, 'biggest'), dur: 0.8, ease: ease.move });
  tl.tween(n39, 1, { at: V.on(6, '0.39'), dur: 0.4, ease: ease.enter });
  tl.tween(hbVal, READ6[HB6], { at: V.on(6, '0.39'), dur: 0.4, ease: ease.move });
  tl.tween(hbVal, DRAW6[HB6], { at: V.on(6, 'to') + 0.05, dur: 0.9, ease: ease.move });
  tl.tween(n21, 1, { at: V.on(6, '0.21'), dur: 0.45, ease: ease.enter });
  // what HallusionBench tests, in the place the general chip held
  const hbWhat = ch('hbWhat');
  // the steps line makes room for what HallusionBench tests, in the same row
  tl.tween(stepsTag, 0, { at: V.on(6, 'biggest'), dur: 0.5, ease: ease.enter });
  tl.tween(hbWhat, 1, { at: V.on(6, 'HallusionBench'), dur: 0.5, ease: ease.enter });

  // 7 — the six pour into one average: 0.60 → 0.53; several plates dim
  const merge = ch('merge');
  const n60 = ch('n60');
  const n53 = ch('n53');
  const dim2 = ch('dim2');
  tl.tween(lift, 0, { at: V.at(7), dur: 0.6, ease: ease.move });
  tl.tween(n39, 0, { at: V.at(7), dur: 0.3, ease: ease.enter });
  tl.tween(n21, 0, { at: V.at(7), dur: 0.3, ease: ease.enter });
  tl.tween(hbWhat, 0, { at: V.at(7), dur: 0.3, ease: ease.enter });
  tl.tween(merge, 1, { at: V.on(7, 'average'), dur: 1.1, ease: ease.move });
  tl.tween(n60, 1, { at: V.on(7, '0.60'), dur: 0.4, ease: ease.enter });
  tl.tween(n53, 1, { at: V.on(7, '0.53'), dur: 0.45, ease: ease.enter });
  tl.tween(dim2, 1, { at: V.on(7, 'cost'), dur: 1.2, ease: ease.move });

  // 8 — Beers keeps the reader's own eyes and language model
  const barOut = ch('barOut');
  const baidu = ch('baidu');
  const beers = ch('beers');
  tl.tween(barOut, 1, { at: V.at(8) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(key, 0, { at: V.at(8) - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(baidu, 1, { at: V.on(8, 'Baidu'), dur: 0.6, ease: ease.enter });
  tl.tween(beers, 1, { at: V.on(8, 'Beers'), dur: 0.6, ease: ease.pop });
  const paperTitle = ch('paperTitle');
  tl.tween(paperTitle, 1, { at: V.on(8, 'Beers') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(brush, 0, { at: V.on(8, 'keep#2'), dur: 0.8, ease: ease.move });
  tl.tween(brushL, 0, { at: V.on(8, 'keep#2'), dur: 0.4, ease: ease.enter });
  tl.tween(dim, 0, { at: V.on(8, 'keep#2'), dur: 1.6, ease: ease.move });
  tl.tween(dim2, 0, { at: V.on(8, 'keep#2'), dur: 1.6, ease: ease.move });
  tl.set(pulse, -0.1, V.on(8, 'keep#2'));
  tl.tween(pulse, 1.2, { at: V.on(8, 'keep#2'), dur: 1.4, ease: ease.linear });

  return {
    tl, life, rise, photoIn, ask, pulse, bubble, readerLbl, photoGone, frame, search, machine, clampOn, painterL, guide,
    strokes, sharp, clear, drop, q, brush, brushL, stroke, park, cards, sink, dim, lift, hbVal, n39, n21, merge, n60, n53,
    dim2, barOut, baidu, beers, stepsTag, testsChip, key, hbWhat, paperTitle,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const flow = life * 0.35;
  const shimmer = life * 9;
  const dim = g(scene.dim);
  const dim2 = g(scene.dim2);
  const search = g(scene.search);

  // the stack's glow: dims a little everywhere, then more on several plates; flickers while searching
  const glow = (i: number) => {
    const d = dim * (0.7 + 0.3 * (((i * 7) % 5) / 4)) + (COST_PLATES.has(i) ? 0.38 * dim2 : 0);
    const f = search * 0.6 * (0.5 + 0.5 * Math.sin(life * 11 + i * 1.9)) * (0.5 + 0.5 * Math.sin(life * 3.1 - i * 0.7));
    return 1 - d - f;
  };
  let pulse = g(scene.pulse);
  if (search > 0.05) pulse = 0.5 + 0.55 * Math.sin(life * 4.2);

  // photo
  const photoIn = g(scene.photoIn);
  const photoGone = g(scene.photoGone);
  const pk = lerp(1, 0.12, smooth(photoGone));
  const px = lerp(CV.x + 220 * (1 - photoIn), SX + 40 - (CV.size * pk) / 2, smooth(photoGone));
  const py = lerp(CV.y, TOP + 130 - (CV.size * pk) / 2, smooth(photoGone));
  const photoO = photoIn * (1 - span(photoGone, 0.6, 1));

  // the canvas: static from the moment it appears; later it waits, small, at the brush's tip
  const frame = g(scene.frame);
  const park = smooth(g(scene.park));
  const fx = lerp(CV.x, PCV.x, park);
  const fy = lerp(CV.y, PCV.y, park);
  const fsize = lerp(CV.size, PCV.size, park);
  const strokesV = g(scene.strokes);
  const clearV = g(scene.clear);

  // painter
  const machine = g(scene.machine);
  const drop = g(scene.drop);
  const my = MY + 260 * (1 - smooth(machine)) + 330 * drop * drop;
  const painterO = smooth(machine) * (1 - span(drop, 0.5, 1));
  const head = strokeHead(strokesV);
  const brush = g(scene.brush);
  const painting = machine > 0.5 && drop < 0.05 && brush < 0.001 && head !== null && strokesV < 0.999;
  const brushPainting = brush > 0.9 && head !== null && strokesV > 0.001 && strokesV < 0.449 && clearV > 0.99;

  // brush
  const bt: [number, number] = [lerp(BR0[0], BR1[0], brush), lerp(BR0[1], BR1[1], brush)];
  const bAng = (Math.atan2(BR1[1] - BR0[1], BR1[0] - BR0[0]) * 180) / Math.PI;

  // cards
  const cardsP = g(scene.cards);
  const sink = g(scene.sink);
  const lift = smooth(g(scene.lift));
  const merge = g(scene.merge);
  const barOut = g(scene.barOut);
  const hbVal = g(scene.hbVal);
  const n39 = g(scene.n39);
  const n21 = g(scene.n21);
  const n60 = g(scene.n60);
  const n53 = g(scene.n53);
  const qn = g(scene.q);
  const beers = g(scene.beers);

  const cardEls: ReactNode[] = [];
  let hbEl: ReactNode = null;
  if (cardsP > 0 && merge < 0.999) {
    for (let k = 0; k < 6; k++) {
      const up = smooth(stag(cardsP, k, 6, 2));
      if (up <= 0.001) continue;
      const isHB = k === HB6;
      const value = isHB && lift > 0 ? hbVal : lerp(READ6[k], DRAW6[k], sink);
      if (merge <= 0.001) {
        const el = (
          <ScoreCard
            key={k}
            id={`${ID}-c${k}`}
            x={cardX(k)}
            base={CARD.base + (1 - up) * 40}
            value={value * up}
            mark={sink > 0.001 ? READ6[k] : 0}
            markO={sink}
            name={TESTS6[k]}
            row={k % 2}
            nameO={up}
            nameSize={isHB ? lerp(21, 27, lift) : 21}
            nameColor={isHB ? mix(INK, HEAD, lift) : INK}
            opacity={up * (isHB ? 1 : 1 - 0.62 * lift)}
            hot={isHB ? lift : 0}
            widen={isHB ? 1 + 0.3 * lift : 1}
            wave={life * 0.6 + k * 0.3}
          />
        );
        if (isHB) hbEl = el;
        else cardEls.push(el);
      } else {
        // pouring into the tank: each card slides into its sixth of it and takes the tank's scale
        const m = smooth(clamp(merge * 1.3 - k * 0.06));
        const w = lerp(CARD.w, TANK.w / 6 + 0.6, m);
        const x = lerp(cardX(k) - CARD.w / 2, TANK.x + (k * TANK.w) / 6, m);
        const base = lerp(CARD.base, TANK.base, m);
        const fill = lerp(DRAW6[k] * CARD.per, AVG_DRAW * TANK.per, m) * (1 - smooth(barOut));
        const was = lerp(READ6[k] * CARD.per, AVG_READ * TANK.per, m);
        cardEls.push(
          <g key={k}>
            <Vial id={`${ID}-m${k}`} x={x} base={base} w={w} h={lerp(CARD.h, TANK.h, m)} fill={fill} was={m < 0.6 ? was : 0} flat={m > 0.5} glass={1 - m} wave={life * 0.6 + k * 0.3} />
            <Label x={cardX(k)} y={CARD.base + 34 + (k % 2) * 27} size={21} weight={600} color={INK} opacity={1 - span(merge, 0, 0.45)}>
              {TESTS6[k]}
            </Label>
          </g>,
        );
      }
    }
  }
  const tankO = merge > 0 ? span(merge, 0.7, 1) * (1 - smooth(barOut)) : 0;
  const hbx = cardX(HB6);

  return (
    <g>
      {/* the question, once asked, for the rest of the book */}
      <Label x={640} y={QUESTION_Y} size={34} weight={600} color={INK} typed={qn / QUESTION.length}>
        {QUESTION}
      </Label>

      {/* the painter, behind the stack */}
      <Painter id={ID} x={MX} y={my} o={painterO} clampOn={g(scene.clampOn)} rot={drop * 14} />
      <Label x={MX + 72} y={MY + 160} size={30} color={OTHER} opacity={g(scene.painterL) * painterO}>
        painter
      </Label>
      <Beam from={[SX + 130, TOP + 70]} to={[MX + 70, my - 14]} bend={-40} draw={g(scene.guide)} flow={life * 0.9} color={OTHER} width={2.5} marks={6} />

      {/* reader */}
      <Reader id={`${ID}-r`} x={SX} base={SB} scale={RS} rise={g(scene.rise)} glow={glow} pulse={pulse} flow={flow} />
      <Label x={230} y={TOP + 186} size={32} anchor="end" color={READER} opacity={g(scene.readerLbl)}>
        The reader
      </Label>

      {/* searching: sparks reach for the canvas and fall short */}
      {search > 0.01 &&
        [0, 1, 2].map((k) => {
          const c = frac(life * 0.55 + k / 3);
          const reach = Math.sin(c * Math.PI) * 0.55;
          return (
            <Beam
              key={k}
              from={[SX + 150, TOP + 90 + k * 70]}
              to={[CV.x + 20, CV.y + 70 + k * 80]}
              bend={(k - 1) * 40}
              draw={reach}
              flow={life * 0.8}
              color={DIM}
              width={2}
              marks={4}
              mark={2.5}
              opacity={search * (1 - c * 0.6)}
            />
          );
        })}

      {/* the brush, grown from the top plate */}
      {brush > 0.001 && (
        <g>
          <line x1={BR0[0]} y1={BR0[1]} x2={bt[0]} y2={bt[1]} stroke={READER} strokeWidth={22} strokeLinecap="round" opacity={0.18} />
          <line x1={BR0[0]} y1={BR0[1]} x2={bt[0]} y2={bt[1]} stroke={READER} strokeWidth={10} strokeLinecap="round" />
          <line x1={BR0[0]} y1={BR0[1] - 2} x2={bt[0]} y2={bt[1] - 2} stroke="#eafffd" strokeWidth={2.5} strokeLinecap="round" opacity={0.75} />
          <g transform={`translate(${bt[0]},${bt[1]}) rotate(${bAng}) scale(${1.4 * smooth(span(brush, 0.4, 1))})`}>
            <rect x={-8} y={-8} width={16} height={16} rx={3} fill="#d7e0ea" />
            <path d="M8,-9 C24,-10 38,-4 48,0 C38,4 24,10 8,9 Z" fill="#eafffd" />
            <path d="M8,-9 C24,-10 38,-4 48,0 C38,4 24,10 8,9 Z" fill={READER} opacity={0.4} />
            <circle cx={46} cy={0} r={11} fill="#eafffd" opacity={0.3 + 0.2 * Math.sin(life * 5)} />
          </g>
        </g>
      )}
      <Label x={318} y={114} size={28} color={READER} opacity={g(scene.brushL) * smooth(span(brush, 0.5, 1))}>
        one model
      </Label>
      <Beam
        from={[bt[0] + 60, bt[1] - 10]}
        to={brushPainting && head ? [CV.x + head[0] * CV.size, CV.y + head[1] * CV.size] : [CV.x + 40, CV.y + 50]}
        bend={-50}
        draw={g(scene.stroke)}
        flow={life * 1.1}
        color={READER}
        width={3}
        marks={8}
      />

      {/* the photo (an example) */}
      {photoO > 0.001 && <PixelCanvas s={s} id={`${ID}-photo`} x={px} y={py} size={CV.size * pk} clear={1} opacity={photoO} />}
      <Label x={CV.x + CV.size / 2} y={CV.y + CV.size + 36} size={22} weight={500} color={DIM} opacity={photoIn * (1 - photoGone)}>
        an example
      </Label>
      <Beam from={[CV.x - 10, CV.y + 150]} to={[SX + 150, TOP + 130]} bend={30} draw={g(scene.ask) * photoIn * (1 - photoGone)} flow={-life * 0.9} color="#dfe8f5" width={2.5} marks={8} />
      {g(scene.bubble) > 0.001 && (
        <g transform={`translate(${signX + 20},${signY - 46}) scale(${g(scene.bubble)})`} opacity={clamp(g(scene.bubble) * 2)}>
          <path d="M-40,26 L-58,48 L-20,26 Z" fill="#f4f7fb" />
          <rect x={-72} y={-30} width={144} height={58} rx={18} fill="#f4f7fb" />
          <text x={0} y={12} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={700} fill="#141a26">
            Open
          </text>
        </g>
      )}

      {/* the canvas: never empty — static until something paints on it */}
      {frame > 0.001 && (
        <g>
          <PixelCanvas
            s={s}
            id={`${ID}-art`}
            x={fx}
            y={fy}
            size={fsize}
            clear={clearV}
            strokes={strokesV}
            sharp={g(scene.sharp)}
            shimmer={shimmer}
            opacity={clamp(frame * 1.6)}
            frame={0}
            glow={0.5}
          />
          <rect x={fx - 1.5} y={fy - 1.5} width={fsize + 3} height={fsize + 3} rx={4} fill="none" stroke="#c4ccd9" strokeWidth={3} strokeDasharray="1 1" pathLength={1} strokeDashoffset={1 - frame} />
        </g>
      )}
      {/* the painter's spray, following the stroke being laid */}
      {painting &&
        head &&
        Array.from({ length: 12 }, (_, k) => {
          const t = frac(k / 12 + life * 1.8);
          const ax = MX + PAINTER_NOZZLE[0];
          const ay = my + PAINTER_NOZZLE[1];
          const bx = CV.x + head[0] * CV.size;
          const by = CV.y + head[1] * CV.size;
          return <circle key={k} cx={lerp(ax, bx, t)} cy={lerp(ay, by, t) + Math.sin(k * 2.3) * 14 * t} r={3.2} fill="#e5dcff" opacity={0.9 * (1 - t * 0.6)} />;
        })}
      {(painting || brushPainting) && head && (
        <circle cx={CV.x + head[0] * CV.size} cy={CV.y + head[1] * CV.size} r={9} fill={painting ? '#f1ecff' : '#eafffd'} opacity={0.75 + 0.25 * Math.sin(life * 20)} />
      )}

      {/* six named score cards, then the average they pour into */}
      {cardEls}
      {hbEl}
      {lift > 0.001 && (
        <g>
          <Label x={hbx - 112} y={146} size={lerp(60, 46, n21)} anchor="end" weight={700} color={mix(INK, DIM, n21)} opacity={n39 * lift}>
            0.39
          </Label>
          <Label x={hbx - 90} y={140} size={36} weight={600} color={DIM} opacity={n21 * lift}>
            →
          </Label>
          <Label x={hbx - 68} y={146} size={84} anchor="start" weight={800} color={BAD} opacity={n21 * lift}>
            0.21
          </Label>
        </g>
      )}
      {tankO > 0.001 && (
        <g opacity={tankO}>
          <Vial id={`${ID}-tank`} x={TANK.x} base={TANK.base} w={TANK.w} h={TANK.h} fill={AVG_DRAW * TANK.per} was={AVG_READ * TANK.per} wave={life * 0.6} />
          <Label x={TANK.x + TANK.w + 30} y={tankY(AVG_READ) + 14} size={lerp(72, 46, n53)} anchor="start" weight={700} color={mix(INK, DIM, n53)} opacity={n60}>
            0.60
          </Label>
          <Label x={TANK.x + TANK.w + 30} y={tankY(AVG_DRAW) + 88} size={96} anchor="start" weight={800} color={BAD} opacity={n53}>
            0.53
          </Label>
          <Label x={TANK.x + TANK.w + 34} y={tankY(AVG_DRAW) + 136} size={24} anchor="start" weight={500} color={DIM}>
            average of
          </Label>
          <Label x={TANK.x + TANK.w + 34} y={tankY(AVG_DRAW) + 166} size={24} anchor="start" weight={500} color={DIM}>
            the six tests
          </Label>
        </g>
      )}

      {/* what the six are (then what HallusionBench is), when they were measured, and their scale */}
      {cardsP > 0 && (
        <g opacity={1 - span(merge, 0, 0.45)}>
          {g(scene.testsChip) > 0.001 && (
            <g opacity={g(scene.testsChip)}>
              <rect x={CHIP_X - 222} y={CARD.base + 74} width={444} height={36} rx={18} fill="#16202c" stroke={DIM} strokeOpacity={0.5} strokeWidth={1.5} />
              <Label x={CHIP_X} y={CARD.base + 99} size={21} weight={600} color={INK}>
                6 reading tests: questions about pictures
              </Label>
            </g>
          )}
          <Label x={HB_WHAT_X} y={CARD.base + 140} size={22} weight={500} color={DIM} opacity={g(scene.hbWhat) * lift}>
            tests for made-up details and illusions
          </Label>
          <Label x={CHIP_X} y={CARD.base + 140} size={22} weight={500} color={DIM} opacity={g(scene.stepsTag)}>
            after 10,000 steps
          </Label>
        </g>
      )}
      {/* the key to the dashes and red bands, on the cards and then on the tank, until Beers */}
      {g(scene.key) > 0.001 && (
        <g opacity={g(scene.key)}>
          <line x1={CHIP_X - 292} x2={CHIP_X - 260} y1={CARD.base + 92} y2={CARD.base + 92} stroke={INK} strokeWidth={2.5} strokeDasharray="7 6" opacity={0.85} />
          <Label x={CHIP_X - 250} y={CARD.base + 100} size={24} anchor="start" weight={600} color={INK}>
            dashed: reading only
          </Label>
          <Label x={CHIP_X + 18} y={CARD.base + 100} size={24} weight={600} color={DIM}>
            ·
          </Label>
          <rect x={CHIP_X + 38} y={CARD.base + 80} width={22} height={24} rx={3} fill={BAD} opacity={0.55} />
          <Label x={CHIP_X + 68} y={CARD.base + 100} size={24} anchor="start" weight={600} color={INK}>
            red: lost to drawing
          </Label>
        </g>
      )}

      {/* Beers */}
      <Label x={850} y={338} size={124} weight={800} color={INK} opacity={clamp(beers * 1.5)} spacing={2}>
        Beers
      </Label>
      {beers > 0 && beers < 1 && <rect x={850 - 190 * beers} y={360} width={380 * beers} height={6} rx={3} fill={READER} opacity={0.8 * (1 - beers)} />}
      <Label x={850} y={398} size={30} weight={500} color={DIM} opacity={g(scene.baidu)}>
        Baidu ERNIE team
      </Label>
      <Label x={850} y={432} size={22} weight={500} color={DIM} opacity={g(scene.baidu)}>
        arXiv 2612.03216
      </Label>
      {/* the paper's title, so "Beers" reads as the name of a paper */}
      <Label x={850} y={486} size={22} weight={600} color={INK} opacity={g(scene.paperTitle)}>
        Beers: Unlocking Pixel-Space Generation
      </Label>
      <Label x={850} y={516} size={22} weight={600} color={INK} opacity={g(scene.paperTitle)}>
        in Pretrained Vision-Language Model
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
