// Speaking in Coordinates, chapter 3: a reading head checks the answer strip; good strips pass, None is valid,
// <1000> and a missing stop signal are rejected, and the passed coordinates fly back to the picture as a box.
import { CAMERA_HOME, Camera, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_LIT,
  ANSWER,
  BAD,
  BLUE_BOX,
  BOX_LIT,
  BoxOutline,
  CHIP_H,
  Check,
  Chip,
  CornerTick,
  Cross,
  DIM,
  EmbeddingBar,
  GOOD,
  INK,
  Label,
  NONE_ANSWER,
  RED_BOX,
  SOFT,
  StreetPicture,
  bump,
  chipWidth,
  clamp01,
  coordTok,
  gridRect,
  gx,
  gy,
  lerp,
  mono,
  rowLayout,
  smooth,
  stag,
} from './cast';
import type { Frame, Tok } from './cast';

const voice = voiceTrack(recording);
const UID = 'groundingpi-speaking-in-coordinates-3';

// ── layout ─────────────────────────────────────────────────────────────────
const P3: Frame = { x: 100, y: 84, w: 480, h: 288 };
const PR: Frame = { x: 700, y: 84, w: 500, h: 300 };
const PL: Frame = { x: 60, y: 84, w: 260, h: 156 };
const STRIP_Y = 492;
const LAB_Y = 412;
const BAD_ANSWER: Tok[] = ANSWER.map((t, i) => (i === 6 ? coordTok(1000) : t));
const STRIPS: Tok[][] = [ANSWER, NONE_ANSWER, BAD_ANSWER];
const LAYOUT = STRIPS.map((toks) => rowLayout(toks, 640, 6, 1, 2, 18));
const MARKERS = [0, 2, 3];
const markerIdx = (mode: number) => [...MARKERS, mode === 1 ? 5 : 8];
const HEAD_X0 = 46;
const HEAD_X1 = 1234;
const TRAY = { x: 700, y: 76, w: 500, h: 96 };
const GAUGE = { x0: 730, x1: 1170, y: 262 };
const gaugeX = (v: number) => GAUGE.x0 + (v / 999) * (GAUGE.x1 - GAUGE.x0);
const SUMS = ['100 ÷ 999 × 999 = 100', '200 ÷ 999 × 599 = 119.92', '650 ÷ 999 × 599 = 389.74'];
const WORD_TOKS: Tok[] = ['the', 'red', 'car'].map((w) => ({ kind: 'phrase', text: w }));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const tw = (c: ChannelRef<number>, to: number, at: number, dur: number, e = ease.move) => tl.tween(c, to, { at, dur, ease: e });
  const life = ch('life');
  tw(life, 1, 0, D, ease.linear);

  const pic = ch('pic');
  const stripA = ch('stripA');
  const mode = ch('mode');
  const head = ch('head', HEAD_X0);
  const headA = ch('headA');
  const checksA = ch('checksA');
  const endTick = ch('endTick');

  // 0 — still text; the client checks before it trusts
  const justText = ch('justText');
  const gate = ch('gate');
  const tray = ch('tray');
  const trust = ch('trust');
  tw(pic, 1, 0, 0.6, ease.enter);
  tw(stripA, 1, 0.1, 1.2, ease.move);
  tw(justText, 1, voice.on(0, 'still'), 0.5, ease.enter);
  tw(gate, 1, voice.on(0, 'checks'), 0.9, ease.draw);
  tw(tray, 1, voice.on(0, 'before'), 0.6, ease.enter);
  tw(trust, 1, voice.on(0, 'treating'), 0.5, ease.enter);

  // 1 — the head reads the whole response
  const markLab = ch('markLab');
  const endLab = ch('endLab');
  tw(justText, 0, voice.at(1), 0.4);
  tw(trust, 0, voice.at(1), 0.4);
  tw(headA, 1, voice.at(1) + 0.3, 0.4, ease.enter);
  tw(checksA, 1, voice.at(1), 0.3);
  tw(head, HEAD_X1, voice.on(1, 'reads'), voice.on(1, 'places') - voice.on(1, 'reads'), ease.linear);
  tw(markLab, 1, voice.on(1, 'boundaries'), 0.5, ease.enter);
  tw(endTick, 1, voice.on(1, 'places'), 0.4, ease.pop);
  tw(endLab, 1, voice.on(1, 'places'), 0.4, ease.enter);
  tw(headA, 0, voice.end(1) + 0.1, 0.4);

  // 2 — four coordinates inside the grid, corners with positive width and height
  const band = ch('band');
  const gaugeA = ch('gaugeA');
  const dots = ch('dots');
  const corners = ch('corners');
  const wh = ch('wh');
  tw(markLab, 0, voice.at(2), 0.4);
  tw(endLab, 0, voice.at(2), 0.4);
  tw(band, 1, voice.on(2, 'four'), 0.5, ease.enter);
  tw(gaugeA, 1, voice.on(2, 'must'), 0.5, ease.enter);
  tw(dots, 1, voice.on(2, 'within'), 1.2, ease.linear);
  tw(corners, 1, voice.on(2, 'corners'), 0.6, ease.move);
  tw(wh, 1, voice.on(2, 'positive'), 0.6, ease.enter);

  // 3 — None is a valid answer with nothing to draw
  const noneFly = ch('noneFly');
  const nothing = ch('nothing');
  const l2Out = ch('l2Out');
  tw(l2Out, 1, voice.at(3), 0.4);
  tw(stripA, 0, voice.at(3), 0.35);
  tw(checksA, 0, voice.at(3), 0.3);
  tw(endTick, 0, voice.at(3), 0.3);
  tl.set(mode, 1, voice.at(3) + 0.36);
  tl.set(head, HEAD_X0, voice.at(3) + 0.36);
  tw(stripA, 1, voice.at(3) + 0.36, 0.45, ease.enter);
  tw(checksA, 1, voice.at(3) + 0.5, 0.2);
  tw(headA, 1, voice.on(3, 'target'), 0.3, ease.enter);
  tw(head, HEAD_X1, voice.on(3, 'target'), voice.on(3, 'valid') - voice.on(3, 'target'), ease.linear);
  tw(endTick, 1, voice.on(3, 'valid') - 0.1, 0.4, ease.pop);
  tw(headA, 0, voice.on(3, 'valid') + 0.2, 0.3);
  tw(noneFly, 1, voice.on(3, 'valid'), 0.9);
  tw(nothing, 1, voice.on(3, 'no box'), 0.5, ease.enter);

  // 4 — <1000> stops the parse; no predictions
  const bad = ch('bad');
  const stopX = ch('stopX');
  const grey = ch('grey');
  const cleared = ch('cleared');
  tw(stripA, 0, voice.end(3) + 0.6, 0.3);
  tw(checksA, 0, voice.end(3) + 0.6, 0.25);
  tw(endTick, 0, voice.end(3) + 0.6, 0.25);
  tw(noneFly, 2, voice.end(3) + 0.9, 0.4);
  tl.set(mode, 2, voice.end(3) + 0.92);
  tl.set(head, HEAD_X0, voice.end(3) + 0.92);
  tw(stripA, 1, voice.end(3) + 0.92, 0.35, ease.enter);
  tw(checksA, 1, voice.end(3) + 1.0, 0.2);
  tw(nothing, 0, voice.on(4, 'coordinate'), 0.4);
  tw(bad, 1, voice.on(4, 'out-of-range'), 0.5, ease.enter);
  tw(headA, 1, voice.on(4, 'out-of-range'), 0.3, ease.enter);
  const badX = LAYOUT[2][6] - chipWidth(BAD_ANSWER[6]) / 2 - 8;
  tw(head, badX, voice.on(4, 'out-of-range') + 0.1, voice.on(4, 'stops') - voice.on(4, 'out-of-range') - 0.1, ease.enter);
  tw(stopX, 1, voice.on(4, 'stops'), 0.35, ease.pop);
  tw(grey, 1, voice.on(4, 'parse'), 0.5);
  tw(cleared, 1, voice.on(4, 'clears'), 0.5, ease.enter);

  // 5 — well formed, but no stop signal: rejected
  const swap5 = voice.at(5) - 0.15;
  const formed = ch('formed');
  const noStop = ch('noStop');
  const rejected = ch('rejected');
  tw(stripA, 0, swap5, 0.3);
  tw(checksA, 0, swap5, 0.25);
  tw(headA, 0, swap5, 0.25);
  tw(stopX, 0, swap5, 0.25);
  tw(bad, 0, swap5, 0.3);
  tw(grey, 0, swap5 + 0.3, 0.01);
  tw(cleared, 0, swap5, 0.3);
  tl.set(mode, 0, swap5 + 0.31);
  tl.set(head, HEAD_X0, swap5 + 0.31);
  tw(stripA, 1, swap5 + 0.31, 0.35, ease.enter);
  tw(checksA, 1, swap5 + 0.35, 0.2);
  tw(headA, 1, swap5 + 0.35, 0.2);
  tw(head, HEAD_X1, swap5 + 0.4, voice.on(5, 'well-formed') - swap5 - 0.1, ease.linear);
  tw(headA, 0, voice.on(5, 'well-formed') + 0.4, 0.3);
  tw(formed, 1, voice.on(5, 'well-formed') + 0.2, 0.45, ease.pop);
  tw(noStop, 1, voice.on(5, 'ends'), 0.6, ease.enter);
  tw(rejected, 1, voice.on(5, 'stop'), 0.45, ease.pop);

  // 6 — accepted: coordinates scale back to pixels
  const swap6 = voice.at(6) - 0.05;
  const rulers = ch('rulers');
  const fly = ch('fly');
  const sums = ch('sums');
  const size = ch('size');
  tw(formed, 0, swap6, 0.3);
  tw(noStop, 0, swap6, 0.3);
  tw(rejected, 0, swap6, 0.3);
  tw(tray, 0, swap6, 0.4);
  tw(stripA, 0.0, swap6, 0.25);
  tw(checksA, 0, swap6, 0.2);
  tl.set(head, HEAD_X0, swap6 + 0.26);
  tw(stripA, 1, swap6 + 0.26, 0.3, ease.enter);
  tw(checksA, 1, swap6 + 0.3, 0.2);
  tw(headA, 1, swap6 + 0.3, 0.2);
  tw(head, HEAD_X1, swap6 + 0.3, 0.8, ease.linear);
  tw(endTick, 1, swap6 + 1.0, 0.3, ease.pop);
  tw(headA, 0, swap6 + 1.2, 0.3);
  tw(rulers, 1, voice.on(6, 'scale'), 0.6, ease.draw);
  tw(fly, 1, voice.on(6, 'scale'), 1.0);
  tw(sums, 1, voice.on(6, 'divide') - 0.1, 2.6, ease.linear);
  tw(size, 1, voice.on(6, 'width'), 0.5, ease.enter);

  // 7 — the visualizer draws the box
  const boxDraw = ch('boxDraw');
  const drawnLab = ch('drawnLab');
  tw(boxDraw, 1, voice.on(7, 'draws'), 1.1, ease.draw);
  tw(rulers, 0, voice.on(7, 'box'), 0.5);
  tw(sums, 0, voice.on(7, 'box'), 0.5);
  tw(size, 0, voice.on(7, 'box'), 0.5);
  tw(drawnLab, 1, voice.on(7, 'onto') + 0.1, 0.5, ease.enter);

  // 8 — well formed and complete, but is it the right object?
  const okForm = ch('okForm');
  const okDone = ch('okDone');
  const right = ch('right');
  const wrong = ch('wrong');
  const iou = ch('iou');
  tw(drawnLab, 0, voice.at(8), 0.4);
  tw(okForm, 1, voice.on(8, 'well'), 0.45, ease.pop);
  tw(okDone, 1, voice.on(8, 'complete'), 0.45, ease.pop);
  tw(right, 1, voice.on(8, 'not'), 0.5, ease.enter);
  tw(wrong, 1, voice.on(8, 'object'), 0.8, ease.draw);
  tw(iou, 1, voice.on(8, 'overlap') - 0.1, 0.5, ease.enter);

  // 9 — the whole journey
  const clear9 = ch('clear9');
  const move = ch('move');
  const words = ch('words');
  const emb = ch('emb');
  const pass = ch('pass');
  const back = ch('back');
  const box9 = ch('box9');
  tw(clear9, 1, voice.at(9), 0.5);
  tw(endTick, 0, voice.at(9), 0.3);
  tw(checksA, 0, voice.at(9), 0.3);
  tw(move, 1, voice.at(9) + 0.1, 1.0);
  tw(words, 1, voice.on(9, 'becomes'), 0.8);
  tw(emb, 1, voice.on(9, 'becomes#2'), 0.9);
  tl.set(head, HEAD_X0, voice.on(9, 'answer'));
  tw(checksA, 1, voice.on(9, 'answer'), 0.2);
  tw(headA, 1, voice.on(9, 'answer'), 0.2);
  tw(head, HEAD_X1, voice.on(9, 'pass'), 0.9, ease.linear);
  tw(pass, 1, voice.on(9, 'pass'), 0.9);
  tw(endTick, 1, voice.on(9, 'pass') + 0.9, 0.3, ease.pop);
  tw(headA, 0, voice.on(9, 'parser') + 0.4, 0.3);
  tw(back, 1, voice.on(9, 'return'), 0.9);
  tw(box9, 1, voice.on(9, 'return') + 0.6, 0.9, ease.draw);

  return {
    tl, life, pic, stripA, mode, head, headA, checksA, endTick, justText, gate, tray, trust, markLab, endLab, band, gaugeA, dots, corners, wh,
    noneFly, nothing, l2Out, bad, stopX, grey, cleared, formed, noStop, rejected, rulers, fly, sums, size, boxDraw, drawnLab, okForm, okDone,
    right, wrong, iou, clear9, move, words, emb, pass, back, box9,
  };
}
const scene = buildScene();

function Stamp({ x, y, text, color, u, size = 40, rot = -6 }: { x: number; y: number; text: string; color: string; u: number; size?: number; rot?: number }) {
  if (u <= 0.001) return null;
  const w = text.length * size * 0.62 + 40;
  const h = size * 1.6;
  const k = lerp(1.6, 1, clamp01(u));
  return (
    <g opacity={clamp01(u * 2)} transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#0b1020" fillOpacity={0.86} stroke={color} strokeWidth={4} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={size} fill={color}>
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(S.life);
  const T = life * voice.duration;
  const mode = Math.round(v(S.mode));
  const toks = STRIPS[mode];
  const xs = LAYOUT[mode];
  const head = v(S.head);
  const headA = v(S.headA);
  const checksA = v(S.checksA);
  const stripA = v(S.stripA);
  const grey = v(S.grey);
  const move = smooth(v(S.move));
  const clear9 = v(S.clear9);

  // the main picture moves right in the last line
  const pf: Frame = { x: lerp(P3.x, PR.x, move), y: lerp(P3.y, PR.y, move), w: lerp(P3.w, PR.w, move), h: lerp(P3.h, PR.h, move) };
  const rb = gridRect(pf, RED_BOX);
  const bb = gridRect(P3, BLUE_BOX);
  const rbP3 = gridRect(P3, RED_BOX);

  // strip chips arrive from the left on the first entry, in place afterwards
  const firstIn = T < 2;
  const badIdx = mode === 2 ? 6 : -1;
  const stopAt = mode === 2 && v(S.stopX) > 0 ? head : Infinity;

  const gaugeA = v(S.gaugeA) * (1 - v(S.l2Out));
  const dots = v(S.dots);
  const corners = v(S.corners) * (1 - v(S.l2Out));
  const wh = v(S.wh) * (1 - v(S.l2Out));
  const bad = v(S.bad);
  const fly = v(S.fly);
  const sums = v(S.sums);
  const rulers = v(S.rulers);
  const boxDraw = v(S.boxDraw);
  const back = v(S.back);

  return (
    <Camera {...CAMERA_HOME}>
      {/* ── the picture ── */}
      <StreetPicture uid={UID} f={pf} opacity={v(S.pic)} light={life * 6} />
      <BoxOutline x={rbP3.x} y={rbP3.y} w={rbP3.w} h={rbP3.h} draw={boxDraw} opacity={boxDraw > 0 ? 1 - clear9 : 0} />
      <BoxOutline x={rb.x} y={rb.y} w={rb.w} h={rb.h} draw={v(S.box9)} opacity={v(S.box9) > 0 ? 1 : 0} />

      {/* L2: the two corners on the picture, and width / height */}
      {corners > 0.001 && (
        <g>
          <CornerTick x={rbP3.x} y={rbP3.y} sx={1} sy={1} opacity={corners} />
          <CornerTick x={rbP3.x + rbP3.w} y={rbP3.y + rbP3.h} sx={-1} sy={-1} opacity={corners} />
          {wh > 0 && (
            <g opacity={wh} stroke={GOOD} strokeWidth={3}>
              <line x1={rbP3.x} y1={rbP3.y - 14} x2={rbP3.x + rbP3.w * smooth(wh)} y2={rbP3.y - 14} />
              <line x1={rbP3.x - 14} y1={rbP3.y} x2={rbP3.x - 14} y2={rbP3.y + rbP3.h * smooth(wh)} />
            </g>
          )}
        </g>
      )}
      <Label x={(rbP3.x + rbP3.x + rbP3.w) / 2} y={rbP3.y - 24} size={22} color={GOOD} halo opacity={wh}>
        width above 0
      </Label>
      {wh > 0.001 && (
        <g opacity={wh} transform={`translate(${rbP3.x - 26},${rbP3.y + rbP3.h / 2}) rotate(-90)`}>
          <Label x={0} y={0} size={22} color={GOOD} halo>
            height above 0
          </Label>
        </g>
      )}

      {/* L3: nothing to draw */}
      <Label x={P3.x + P3.w / 2} y={P3.y + P3.h - 24} size={32} color={INK} weight={700} halo opacity={v(S.nothing)}>
        nothing to draw
      </Label>

      {/* L6: pixel rulers, picture size */}
      {rulers > 0.001 && (
        <g opacity={rulers}>
          <rect x={P3.x} y={P3.y - 24} width={P3.w * smooth(rulers)} height={20} rx={4} fill="#1a2336" stroke="#4d5f80" />
          <rect x={P3.x - 24} y={P3.y} width={20} height={P3.h * smooth(rulers)} rx={4} fill="#1a2336" stroke="#4d5f80" />
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`t${i}`} x1={gx(P3, i * 99.9)} y1={P3.y - 4} x2={gx(P3, i * 99.9)} y2={P3.y - (i % 5 === 0 ? 18 : 11)} stroke={SOFT} strokeWidth={1.5} />
          ))}
          {Array.from({ length: 7 }, (_, i) => {
            const y = P3.y + ((i * 100) / 599) * P3.h;
            return i * 100 <= 599 ? <line key={`l${i}`} x1={P3.x - 4} y1={y} x2={P3.x - 15} y2={y} stroke={SOFT} strokeWidth={1.5} /> : null;
          })}
</g>
      )}
      <Label x={P3.x + P3.w - 14} y={P3.y + P3.h - 16} size={24} anchor="end" color={INK} weight={700} halo opacity={v(S.size)}>
        1000 × 600 example
      </Label>
      {/* the four coordinates fly onto the rulers and become pixels */}
      {fly > 0 && rulers > 0.001 &&
        [0, 1, 2, 3].map((i) => {
          const u = stag(fly, i, 4, 1.5);
          if (u <= 0) return null;
          const from = { x: LAYOUT[0][4 + i], y: STRIP_Y };
          const isX = i % 2 === 0;
          const to = isX ? { x: gx(P3, RED_BOX[i]), y: P3.y - 14 } : { x: P3.x - 14, y: gy(P3, RED_BOX[i]) };
          const e = smooth(u);
          const p = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) - 60 * bump(u) };
          const land = clamp01((u - 0.85) / 0.15);
          return (
            <g key={i} opacity={rulers}>
              <Chip t={ANSWER[4 + i]} x={p.x} y={p.y} scale={lerp(1, 0.7, e)} opacity={1 - land} glow={bump(u)} />
              {land > 0 && (
                <g opacity={land}>
                  <circle cx={to.x} cy={to.y} r={6} fill={AMBER} />

                </g>
              )}
            </g>
          );
        })}
      {sums > 0.001 &&
        SUMS.map((t, i) => (
          <Label key={i} x={720} y={160 + i * 50} size={26} anchor="start" family={mono} color={INK} opacity={clamp01(sums * 3 - i)}>
            <tspan fill={AMBER_LIT}>{t.split(' ')[0]}</tspan>
            {t.slice(t.indexOf(' '))}
          </Label>
        ))}
      <Label x={950} y={210} size={28} color={INK} weight={700} opacity={v(S.drawnLab)}>
        the box is drawn on
      </Label>
      <Label x={950} y={248} size={28} color={INK} weight={700} opacity={v(S.drawnLab)}>
        the original image
      </Label>

      {/* L8: well formed, complete — but the right object? */}
      {v(S.okForm) > 0.001 && clear9 < 1 && (
        <g opacity={1 - clear9}>
          <Check x={740} y={132} opacity={v(S.okForm)} s={lerp(1.5, 1.2, v(S.okForm))} />
          <Label x={770} y={142} size={28} anchor="start" color={INK} weight={700} opacity={v(S.okForm)}>
            well formed
          </Label>
          <Check x={740} y={186} opacity={v(S.okDone)} s={lerp(1.5, 1.2, v(S.okDone))} />
          <Label x={770} y={196} size={28} anchor="start" color={INK} weight={700} opacity={v(S.okDone)}>
            complete
          </Label>
          <g opacity={v(S.right)}>
            <circle cx={740} cy={240} r={18} fill="#56627a" opacity={0.5} />
            <Label x={740} y={250} size={28} color={INK} weight={800}>
              ?
            </Label>
            <Label x={770} y={250} size={28} anchor="start" color={DIM} weight={700}>
              right object? not checked here
            </Label>
          </g>
          <Label x={720} y={330} size={24} anchor="start" color={SOFT} opacity={v(S.iou)}>
            overlap (IoU) =
          </Label>
          <Label x={900} y={330} size={24} anchor="start" color={AMBER_LIT} opacity={v(S.iou)}>
            shared area ÷
          </Label>
          <Label x={720} y={362} size={24} anchor="start" color={SOFT} opacity={v(S.iou)}>
            the area both boxes cover
          </Label>
          <g opacity={v(S.iou)}>
            <path d="M1090 302 h96 v22 h44 v58 h-96 v-22 h-44 z" fill={SOFT} fillOpacity={0.16} stroke={SOFT} strokeWidth={2.5} />
            <rect x={1134} y={324} width={52} height={36} fill={AMBER} />
          </g>
          {v(S.wrong) > 0.001 && (
            <g>
              <BoxOutline x={bb.x} y={bb.y} w={bb.w} h={bb.h} draw={v(S.wrong)} color={BAD} width={3.5} />
              <Check x={bb.x + bb.w - 34} y={bb.y - 22} s={0.9} opacity={clamp01(v(S.wrong) * 2 - 1)} />
              <Check x={bb.x + bb.w - 2} y={bb.y - 22} s={0.9} opacity={clamp01(v(S.wrong) * 2 - 1)} />
              <Label x={(bb.x + bb.x + bb.w) / 2 - 40} y={LAB_Y} size={22} color="#fda4af" opacity={clamp01(v(S.wrong) * 2)}>
                an example of a wrong box
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── the prediction tray ── */}
      {v(S.tray) > 0.001 && (
        <g opacity={v(S.tray)}>
          <rect x={TRAY.x} y={TRAY.y} width={TRAY.w} height={TRAY.h} rx={16} fill="#0f1626" stroke="#6b7fa3" strokeWidth={2} strokeDasharray="9 7" />
          <Label x={TRAY.x + 18} y={TRAY.y + 32} size={22} anchor="start" color={DIM}>
            prediction
          </Label>
        </g>
      )}
      <Label x={TRAY.x + TRAY.w / 2} y={TRAY.y + TRAY.h + 40} size={24} color={SOFT} opacity={v(S.trust)}>
        check first, then trust
      </Label>
      {/* None flies into the tray */}
      {v(S.noneFly) > 0 && v(S.noneFly) < 2 && (() => {
        const u = Math.min(1, v(S.noneFly));
        const out = clamp01(v(S.noneFly) - 1);
        const from = { x: LAYOUT[1][4], y: STRIP_Y };
        const to = { x: TRAY.x + 210, y: TRAY.y + 58 };
        const e = smooth(u);
        return (
          <g opacity={1 - out}>
            <Chip t={NONE_ANSWER[4]} x={lerp(from.x, to.x, e)} y={lerp(from.y, to.y, e) - 50 * bump(u)} glow={bump(u)} />
            <Label x={to.x + 50} y={to.y + 9} size={28} anchor="start" color={INK} weight={700} opacity={clamp01(u * 3 - 2)}>
              = valid
            </Label>
            <Check x={to.x + 190} y={to.y} s={1.2} opacity={clamp01(u * 3 - 2)} />
          </g>
        );
      })()}
      <Label x={TRAY.x + TRAY.w / 2 + 40} y={TRAY.y + 66} size={26} color="#fda4af" weight={700} opacity={v(S.cleared) * v(S.tray)}>
        parse stops · no prediction
      </Label>
      <Label x={TRAY.x + TRAY.w / 2 + 40} y={TRAY.y + 66} size={26} color="#fda4af" weight={700} opacity={v(S.rejected) * v(S.tray)}>
        no prediction
      </Label>

      {/* L2 / L4: the 0..999 gauge */}
      {(gaugeA > 0.001 || bad > 0.001) && (
        <g opacity={Math.max(gaugeA, bad)}>
          <Label x={(GAUGE.x0 + GAUGE.x1) / 2} y={GAUGE.y - 42} size={26} color={bad > 0.5 ? '#fda4af' : INK} weight={700}>
            {bad > 0.5 ? 'outside 0 to 999' : 'each one: 0 to 999'}
          </Label>
          <rect x={GAUGE.x0} y={GAUGE.y - 7} width={GAUGE.x1 - GAUGE.x0} height={14} rx={7} fill="#26324a" stroke={bad > 0.5 ? BAD : '#6b7fa3'} strokeWidth={2} />
          <Label x={GAUGE.x0} y={GAUGE.y + 40} size={22} family={mono} color={SOFT}>
            0
          </Label>
          <Label x={GAUGE.x1} y={GAUGE.y + 40} size={22} family={mono} color={SOFT}>
            999
          </Label>
          {bad < 0.5 &&
            RED_BOX.map((val, i) => {
              const u = stag(dots, i, 4, 1);
              if (u <= 0) return null;
              return (
                <g key={i} opacity={clamp01(u * 2)}>
                  <circle cx={gaugeX(val)} cy={GAUGE.y} r={10} fill={u >= 1 ? GOOD : AMBER} stroke="#0b1020" strokeWidth={2} />
                </g>
              );
            })}
          {bad > 0.5 && (
            <g>
              <circle cx={gaugeX(1000) + 26} cy={GAUGE.y} r={10} fill={BAD} />
              <Label x={gaugeX(1000) + 26} y={GAUGE.y - 18} size={22} family={mono} color="#fda4af" weight={700}>
                1000
              </Label>
            </g>
          )}
          {gaugeA > 0.001 && (
            <g opacity={wh}>
              <Label x={GAUGE.x0 - 10} y={GAUGE.y + 92} size={26} anchor="start" family={mono} color={GOOD}>
                100 &lt; 500 · 200 &lt; 650
              </Label>
            </g>
          )}
        </g>
      )}

      {/* ── the strip ── */}
      {v(S.gate) > 0.001 && (
        <g opacity={v(S.gate)}>
          <rect
            x={HEAD_X0 - 14}
            y={STRIP_Y - CHIP_H / 2 - 16}
            width={HEAD_X1 - HEAD_X0 + 28}
            height={CHIP_H + 32}
            rx={18}
            fill="none"
            stroke={v(S.pass) > 0 ? (v(S.pass) > 0.95 ? GOOD : '#8ea6d4') : '#8ea6d4'}
            strokeWidth={2.5}
            pathLength={1}
            strokeDasharray={`${v(S.gate)} 1`}
          />
          <rect x={HEAD_X0 - 2} y={STRIP_Y - CHIP_H / 2 - 30} width={96} height={28} rx={8} fill="#0b1020" />
          <Label x={HEAD_X0 + 46} y={STRIP_Y - CHIP_H / 2 - 9} size={22} color={SOFT} weight={700}>
            client
          </Label>
        </g>
      )}
      {stripA > 0.001 &&
        toks.map((t, i) => {
          const arrive = firstIn ? stag(stripA, 8 - i, 9, 3) : stripA;
          const x = firstIn ? lerp(xs[i] - 900, xs[i], smooth(arrive)) : xs[i];
          const afterStop = xs[i] > stopAt + 4;
          const state = i === badIdx && bad > 0 ? 'bad' : afterStop && grey > 0.5 ? 'grey' : 'normal';
          return <Chip key={`${mode}-${i}`} t={t} x={x} y={STRIP_Y} opacity={firstIn ? clamp01(arrive * 1.5) : stripA} state={state} glow={i === badIdx ? bad * (1 - v(S.stopX) * 0.5) : 0} />;
        })}
      {/* marker checks */}
      {checksA > 0.001 && stripA > 0.001 &&
        markerIdx(mode).map((i) => {
          const x = xs[i];
          const passed = head > x && x < stopAt;
          if (!passed) return null;
          return <Check key={`${mode}-${i}`} x={x} y={STRIP_Y - CHIP_H / 2 - 22} s={1} opacity={checksA * stripA} />;
        })}
      {/* coordinate band and checks (L2) */}
      {v(S.band) > 0.001 && (
        <g opacity={v(S.band) * (1 - v(S.l2Out))}>
          <rect x={LAYOUT[0][4] - 56} y={STRIP_Y - CHIP_H / 2 - 8} width={LAYOUT[0][7] - LAYOUT[0][4] + 112} height={CHIP_H + 16} rx={14} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
          {[0, 1, 2, 3].map((i) => (
            <Check key={i} x={LAYOUT[0][4 + i]} y={STRIP_Y + CHIP_H / 2 + 24} opacity={stag(dots, i, 4, 1) >= 1 ? 1 : 0} />
          ))}
        </g>
      )}
      {/* the reading head */}
      {headA > 0.001 && (
        <g opacity={headA}>
          <rect x={head - 14} y={STRIP_Y - CHIP_H / 2 - 12} width={28} height={CHIP_H + 24} rx={8} fill={mode === 2 && v(S.stopX) > 0 ? BAD : '#e8f1ff'} opacity={0.14} />
          <rect x={head - 2.5} y={STRIP_Y - CHIP_H / 2 - 14} width={5} height={CHIP_H + 28} rx={2.5} fill={mode === 2 && v(S.stopX) > 0 ? BAD : '#f4f8ff'} />
        </g>
      )}
      {/* end of the response */}
      <Check x={HEAD_X1 - 6} y={STRIP_Y - CHIP_H / 2 - 22} s={1.1} opacity={v(S.endTick) * stripA} />
      <Label x={HEAD_X1 - 34} y={LAB_Y} size={24} anchor="end" color={GOOD} opacity={v(S.endLab)}>
        reads to the very end
      </Label>
      <Label x={HEAD_X0} y={LAB_Y} size={24} anchor="start" color={GOOD} opacity={v(S.markLab)}>
        every marker in its place
      </Label>
      <Label x={640} y={LAB_Y - 6} size={26} color={DIM} weight={700} opacity={v(S.justText)}>
        just text
      </Label>

      {/* L4: the out-of-range example */}
      <Label x={LAYOUT[2][6] + 40} y={LAB_Y - 20} size={24} color="#fda4af" weight={700} opacity={bad * (mode === 2 ? 1 : 0)}>
        an example: &lt;1000&gt;
      </Label>
      {mode === 2 && <Cross x={badX() - chipWidth(BAD_ANSWER[6]) / 2 - 8} y={STRIP_Y - CHIP_H / 2 - 26} s={lerp(1.8, 1.2, v(S.stopX))} opacity={v(S.stopX)} />}

      {/* L5: stamps */}
      <Stamp x={300} y={LAB_Y - 18} text="well formed" color={GOOD} u={v(S.formed)} size={30} rot={-5} />
      {v(S.noStop) > 0.001 && (
        <g opacity={v(S.noStop)}>
          <rect x={HEAD_X1 - 96} y={LAB_Y - 46} width={96} height={CHIP_H} rx={10} fill="none" stroke={BAD} strokeWidth={2.5} strokeDasharray="7 6" />
          <Label x={HEAD_X1 - 48} y={LAB_Y - 14} size={22} family={mono} color="#fda4af">
            stop
          </Label>
          <Label x={HEAD_X1 - 112} y={LAB_Y - 14} size={26} anchor="end" color="#fda4af" weight={700}>
            no stop signal
          </Label>
        </g>
      )}
      <Stamp x={690} y={LAB_Y - 22} text="rejected" color={BAD} u={v(S.rejected)} size={44} rot={-6} />

      {/* ── 9: the phrase becomes tokens, the image becomes embeddings ── */}
      {move > 0.001 && (
        <g opacity={move}>
          <StreetPicture uid={`${UID}-in`} f={PL} light={life * 6} opacity={1 - smooth(v(S.emb))} />
          {v(S.emb) > 0 &&
            Array.from({ length: 15 }, (_, k) => {
              const u = stag(v(S.emb), k, 15, 5);
              const cx = PL.x + 12 + k * ((PL.w - 24) / 14);
              return <EmbeddingBar key={k} x={cx} y={PL.y + PL.h / 2} w={12} h={lerp(20, 130, smooth(u))} seed={k} opacity={clamp01(u * 2)} />;
            })}
          <Label x={PL.x + PL.w / 2} y={PL.y + PL.h + 40} size={26} color="#c3baff" weight={700} opacity={smooth(v(S.emb))}>
            image → embeddings
          </Label>
          {v(S.words) <= 0.02 ? (
            <Chip t={ANSWER[1]} x={PL.x + PL.w / 2} y={PL.y + PL.h + 104} />
          ) : (
            WORD_TOKS.map((t, i) => {
              const w = chipWidth(t);
              const tx = PL.x + PL.w / 2 + (i - 1) * (w + 14);
              const e = smooth(v(S.words));
              return <Chip key={i} t={t} x={lerp(PL.x + PL.w / 2, tx, e)} y={PL.y + PL.h + 104} />;
            })
          )}
          <Label x={PL.x + PL.w / 2} y={PL.y + PL.h + 166} size={26} color="#ddd0ff" weight={700} opacity={smooth(v(S.words))}>
            phrase → tokens
          </Label>
        </g>
      )}
      <Label x={510} y={LAB_Y} size={28} color={INK} weight={700} opacity={v(S.pass)}>
        tokens → parser → box
      </Label>
      {back > 0 &&
        [0, 1, 2, 3].map((i) => {
          const u = stag(back, i, 4, 1.5);
          if (u <= 0 || u >= 1) return null;
          const from = { x: LAYOUT[0][4 + i], y: STRIP_Y };
          const to = i < 2 ? { x: rb.x, y: rb.y } : { x: rb.x + rb.w, y: rb.y + rb.h };
          const e = smooth(u);
          return <Chip key={i} t={ANSWER[4 + i]} x={lerp(from.x, to.x, e)} y={lerp(from.y, to.y, e) - 50 * bump(u)} scale={lerp(1, 0.6, e)} opacity={1 - clamp01((u - 0.8) / 0.2)} glow={bump(u)} />;
        })}
      {back > 0.3 && v(S.box9) < 1 && (
        <g>
          <CornerTick x={rb.x} y={rb.y} sx={1} sy={1} opacity={clamp01((back - 0.4) * 3) * (1 - v(S.box9))} />
          <CornerTick x={rb.x + rb.w} y={rb.y + rb.h} sx={-1} sy={-1} opacity={clamp01((back - 0.7) * 3) * (1 - v(S.box9))} />
        </g>
      )}
    </Camera>
  );
}

function badX() {
  return LAYOUT[2][6];
}
export const vizScene = () => scene;
