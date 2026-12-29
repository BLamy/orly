// Reading Between the Dots, chapter 5: one question, two lanes to the same 76 — written steps anyone can audit, and
// ten dots behind a wall; the lens thins the wall, the trace is a recording, a closed box bounces the lens, and a
// window is cut for good.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_HI,
  AnswerSlot,
  CastDefs,
  Check,
  Chip,
  Dot,
  ExampleTag,
  Eye,
  GREEN_HI,
  GREY_HI,
  Label,
  Lens,
  Padlock,
  QuestionCard,
  RED,
  SOFT,
  TEAL_HI,
  UI,
  clamp01,
  lerp,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-filler-tokens-5';

// ── layout ──────────────────────────────────────────────────────────────
const TOP = 200;
const BOT = 400;
const CARD = { x: 160, y: 300, w: 232, h: 236 };
const SLOT = { x: 1150, w: 150, h: 86 };
const LANE_X0 = CARD.x + CARD.w / 2;
const LANE_X1 = SLOT.x - SLOT.w / 2;
const N = 10;
const DOT_X = Array.from({ length: N }, (_, i) => 336 + (i * 670) / (N - 1));
const R = 24;
const WALL = { x0: 300, x1: 1042, y0: BOT - 62, y1: BOT + 62 };
const WIN = { cx: 671, w: 290 };
const STEP1 = 470;
const STEP2 = 820;
// numbers seen through the thinned wall (an example, not decoded values)
const SEEN: [number, string][] = [
  [1, '14'],
  [8, '76'],
];
// the closed box of line 5
const BOX = { x0: 790, x1: 1180, y0: 100, y1: 292 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — the top lane writes it out
  const setIn = tl.channel('setIn', 0);
  tl.tween(setIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const topLane = tl.channel('topLane', 0);
  tl.tween(topLane, 1, { at: voice.on(0, 'top lane') - 0.1, dur: 1.0, ease: ease.draw });
  const s1 = tl.channel('s1', 0);
  const s2 = tl.channel('s2', 0);
  const s3 = tl.channel('s3', 0);
  tl.tween(s1, 1, { at: voice.on(0, 'silicon') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(s2, 1, { at: voice.on(0, 'fourteen plus') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(s3, 1, { at: voice.on(0, 'seventy six') - 0.1, dur: 0.5, ease: ease.enter });
  const topAns = tl.channel('topAns', 0);
  tl.tween(topAns, 1, { at: voice.on(0, 'seventy six') + 0.2, dur: 0.9, ease: ease.move });
  const eye = tl.channel('eye', 0);
  tl.tween(eye, 1, { at: voice.on(0, 'Anyone') - 0.1, dur: 1.4, ease: ease.linear });

  // line 1 — the bottom lane: ten dots, the same 76, then a wall
  const botLane = tl.channel('botLane', 0);
  tl.tween(botLane, 1, { at: voice.on(1, 'bottom lane') - 0.1, dur: 0.9, ease: ease.draw });
  const dots = tl.channel('dots', 0);
  tl.tween(dots, 1, { at: voice.on(1, 'ten identical') - 0.1, dur: 1.2, ease: ease.linear });
  const tenLbl = tl.channel('tenLbl', 0);
  tl.tween(tenLbl, 1, { at: voice.on(1, 'ten identical'), dur: 0.5, ease: ease.enter });
  const botAns = tl.channel('botAns', 0);
  tl.tween(botAns, 1, { at: voice.on(1, 'same answer') - 0.1, dur: 0.9, ease: ease.move });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(1, 'nothing to audit') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(tenLbl, 0, { at: voice.on(1, 'nothing to audit') - 0.1, dur: 0.4, ease: ease.enter });

  // line 2 — the top lane steps aside; two claims, cheap and expensive
  const l2 = voice.at(2);
  const topAway = tl.channel('topAway', 0);
  tl.tween(topAway, 1, { at: l2 + 0.2, dur: 0.8, ease: ease.move });
  const c1 = tl.channel('c1', 0);
  tl.tween(c1, 1, { at: voice.on(2, 'claim of failure') - 0.1, dur: 0.6, ease: ease.enter });
  const look = tl.channel('look', 0);
  tl.tween(look, 1, { at: voice.on(2, 'you look') - 0.1, dur: 0.5, ease: ease.enter });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 1, { at: voice.on(2, 'broken') - 0.1, dur: 0.5, ease: ease.draw });
  const c2 = tl.channel('c2', 0);
  tl.tween(c2, 1, { at: voice.on(2, 'claim that') - 0.1, dur: 0.6, ease: ease.enter });
  const qm = tl.channel('qm', 0);
  tl.tween(qm, 1, { at: voice.on(2, 'behind a wall') - 0.1, dur: 0.7, ease: ease.pop });
  const evid = tl.channel('evid', 0);
  tl.tween(evid, 1, { at: voice.on(2, 'needs evidence') - 0.1, dur: 0.6, ease: ease.enter });

  // line 3 — the lens thins the wall; 8–9 in 10
  const l3 = voice.at(3);
  tl.tween(c1, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(c2, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(qm, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(evid, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(look, 0, { at: l3, dur: 0.5, ease: ease.enter });
  tl.tween(tick, 0, { at: l3, dur: 0.5, ease: ease.enter });
  const lensIn = tl.channel('lensIn', 0);
  const lensX = tl.channel('lensX', 180);
  const lensY = tl.channel('lensY', BOT);
  tl.tween(lensIn, 1, { at: voice.on(3, 'wall') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lensX, DOT_X[N - 1], { at: voice.on(3, 'wall') - 0.1, dur: 3.2, ease: ease.move });
  const thin = tl.channel('thin', 0);
  tl.tween(thin, 1, { at: voice.on(3, 'thinner') - 0.1, dur: 2.6, ease: ease.linear });
  const seen = tl.channel('seen', 0);
  tl.tween(seen, 1, { at: voice.on(3, 'thinner') + 0.4, dur: 2.2, ease: ease.linear });
  const weights = tl.channel('weights', 0);
  tl.tween(weights, 1, { at: voice.on(3, 'hold the weights') - 0.1, dur: 0.5, ease: ease.enter });
  const pips = tl.channel('pips', 0);
  tl.tween(pips, 1, { at: voice.on(3, 'With the lens') - 0.1, dur: 0.6, ease: ease.enter });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.on(3, 'eight or nine') - 0.1, dur: 1.4, ease: ease.linear });
  const corr = tl.channel('corr', 0);
  tl.tween(corr, 1, { at: voice.on(3, 'correct answers') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lensX, DOT_X[2], { at: voice.on(3, 'With the lens') - 0.1, dur: 1.6, ease: ease.move });

  // line 4 — not claims, not behavior: the recording
  const l4 = voice.at(4);
  tl.tween(pips, 0, { at: voice.on(4, 'not the model') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(fill, 0, { at: voice.on(4, 'not the model') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(corr, 0, { at: voice.on(4, 'not the model') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(weights, 0, { at: voice.on(4, 'not the model') - 0.3, dur: 0.5, ease: ease.enter });
  const notClaims = tl.channel('notClaims', 0);
  const notBeh = tl.channel('notBeh', 0);
  tl.tween(notClaims, 1, { at: voice.on(4, 'not the model') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(notBeh, 1, { at: voice.on(4, 'not its visible') - 0.1, dur: 0.7, ease: ease.enter });
  const film = tl.channel('film', 0);
  tl.tween(film, 1, { at: voice.on(4, 'recording') - 0.1, dur: 1.3, ease: ease.move });
  const recLbl = tl.channel('recLbl', 0);
  tl.tween(recLbl, 1, { at: voice.on(4, 'recording') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lensX, DOT_X[N - 1], { at: voice.on(4, 'recording') + 0.2, dur: 3.4, ease: ease.move });
  tl.tween(notClaims, 0, { at: voice.on(4, 'Oversight') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(notBeh, 0, { at: voice.on(4, 'Oversight') - 0.3, dur: 0.4, ease: ease.enter });
  const access = tl.channel('access', 0);
  tl.tween(access, 1, { at: voice.on(4, 'full trace') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(recLbl, 0, { at: voice.on(4, 'full trace') - 0.1, dur: 0.4, ease: ease.enter });
  void l4;

  // line 5 — the closed box; the lens bounces off
  const l5 = voice.at(5);
  tl.tween(notClaims, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(notBeh, 0, { at: l5, dur: 0.5, ease: ease.enter });
  tl.tween(access, 0, { at: l5, dur: 0.5, ease: ease.enter });
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(5, 'closed model') - 0.3, dur: 0.9, ease: ease.move });
  const hitAt = voice.on(5, 'No');
  tl.tween(lensX, (BOX.x0 + BOX.x1) / 2 - 150, { at: voice.on(5, 'closed model'), dur: hitAt - voice.on(5, 'closed model') - 0.05, ease: ease.move });
  tl.tween(lensY, (BOX.y0 + BOX.y1) / 2 + 10, { at: voice.on(5, 'closed model'), dur: hitAt - voice.on(5, 'closed model') - 0.05, ease: ease.move });
  tl.tween(lensX, (BOX.x0 + BOX.x1) / 2 - 330, { at: hitAt, dur: 0.6, ease: ease.enter });
  tl.tween(lensY, 250, { at: hitAt, dur: 0.6, ease: ease.enter });
  const shake = tl.channel('shake', 0);
  tl.tween(shake, 1, { at: hitAt - 0.05, dur: 0.5, ease: ease.linear });
  const names = tl.channel('names', 0);
  tl.tween(names, 1, { at: voice.on(5, 'Claude') - 0.1, dur: 1.6, ease: ease.linear });
  const nohs = tl.channel('nohs', 0);
  tl.tween(nohs, 1, { at: voice.on(5, 'full hidden states') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6 — back to two lanes; a window and a key; the closing words
  const l6 = voice.at(6);
  tl.tween(box, 0, { at: l6, dur: 0.8, ease: ease.move });
  tl.tween(nohs, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(names, 0, { at: l6, dur: 0.5, ease: ease.enter });
  tl.tween(lensIn, 0, { at: l6, dur: 0.6, ease: ease.enter });
  tl.tween(film, 0, { at: l6 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(thin, 0, { at: l6 + 0.2, dur: 1.0, ease: ease.move });
  tl.tween(seen, 0, { at: l6 + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(topAway, 0, { at: l6 + 0.4, dur: 1.0, ease: ease.move });
  const legible = tl.channel('legible', 0);
  tl.tween(legible, 1, { at: voice.on(6, 'legibility') - 0.1, dur: 1.0, ease: ease.linear });
  const win = tl.channel('win', 0);
  tl.tween(win, 1, { at: voice.on(6, 'keep the traces') - 0.1, dur: 1.0, ease: ease.move });
  const key = tl.channel('key', 0);
  tl.tween(key, 1, { at: voice.on(6, 'keep the access') - 0.1, dur: 0.8, ease: ease.pop });
  const words = tl.channel('words', 0);
  tl.tween(words, 1, { at: voice.on(6, 'you cannot verify') - 0.1, dur: voice.after(6, 'see') - voice.on(6, 'you cannot verify') + 0.1, ease: ease.linear });

  return {
    tl,
    life,
    setIn,
    topLane,
    s1,
    s2,
    s3,
    topAns,
    eye,
    botLane,
    dots,
    tenLbl,
    botAns,
    wall,
    topAway,
    c1,
    look,
    tick,
    c2,
    qm,
    evid,
    lensIn,
    lensX,
    lensY,
    thin,
    seen,
    weights,
    pips,
    fill,
    corr,
    notClaims,
    notBeh,
    film,
    recLbl,
    access,
    box,
    shake,
    names,
    nohs,
    legible,
    win,
    key,
    words,
  };
}
const scene = buildScene();

const TICKS: number[][] = Array.from({ length: N }, (_, s) =>
  Array.from({ length: 6 }, (_, k) => 0.3 + 0.65 * Math.abs(Math.sin(s * 7.31 + k * 3.17))),
);
const CLOSING = ['you', 'cannot', 'verify', 'what', 'you', 'cannot', 'see'];

function Pill({ x, y, children, op, w }: { x: number; y: number; children: ReactElement | string; op: number; w: number }): ReactElement | null {
  if (op <= 0.003) return null;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - 26} width={w} height={52} rx={14} fill="#111827" stroke="#9cc6f5" strokeOpacity={0.55} strokeWidth={2} />
      <Label x={x} y={y + 1} size={30} weight={700}>
        {children}
      </Label>
    </g>
  );
}

export function Render({ s }: { s: SceneState }): ReactElement {
  const t = s.get(scene.life);
  const setIn = s.get(scene.setIn);
  const topAway = s.get(scene.topAway);
  const topOp = 1 - topAway;
  const wall = s.get(scene.wall);
  const thin = s.get(scene.thin);
  const film = s.get(scene.film);
  const win = s.get(scene.win);
  const dotsP = s.get(scene.dots);
  const lx = s.get(scene.lensX);
  const ly = s.get(scene.lensY);
  const shake = s.get(scene.shake);
  const boxP = s.get(scene.box);
  const legible = s.get(scene.legible);

  // the wall: drops in, thins under the lens, gets a window
  const wallDy = (1 - wall) * -260;
  const wallOp = wall * (1 - 0.78 * thin) * (1 - film);
  const winW = WIN.w * win;
  const wallPath = (() => {
    const { x0, x1, y0, y1 } = WALL;
    const outer = `M ${x0 + 14} ${y0} H ${x1 - 14} Q ${x1} ${y0} ${x1} ${y0 + 14} V ${y1 - 14} Q ${x1} ${y1} ${x1 - 14} ${y1} H ${x0 + 14} Q ${x0} ${y1} ${x0} ${y1 - 14} V ${y0 + 14} Q ${x0} ${y0} ${x0 + 14} ${y0} Z`;
    if (winW < 2) return outer;
    const a = WIN.cx - winW / 2;
    const b = WIN.cx + winW / 2;
    return `${outer} M ${a} ${y0 + 12} H ${b} V ${y1 - 12} H ${a} Z`;
  })();

  const boxShake = Math.sin(shake * Math.PI * 6) * (1 - shake) * 8;

  return (
    <g>
      <CastDefs id={ID} />

      {/* lanes */}
      <line
        x1={LANE_X0}
        x2={LANE_X0 + (LANE_X1 - LANE_X0) * Math.max(0.0001, s.get(scene.topLane))}
        y1={TOP}
        y2={TOP}
        stroke={legible > 0 ? TEAL_HI : '#9cc6f5'}
        strokeOpacity={(0.5 + 0.4 * legible) * topOp}
        strokeWidth={3 + 2 * legible}
      />
      <line x1={LANE_X0} x2={LANE_X1} y1={TOP} y2={TOP} stroke="#9cc6f5" strokeOpacity={0.15 * setIn * topOp} strokeWidth={2} strokeDasharray="6 8" />
      <line
        x1={LANE_X0}
        x2={LANE_X0 + (LANE_X1 - LANE_X0) * Math.max(0.0001, s.get(scene.botLane))}
        y1={BOT}
        y2={BOT}
        stroke="#9d6fe0"
        strokeOpacity={0.55}
        strokeWidth={3}
      />
      <line x1={LANE_X0} x2={LANE_X1} y1={BOT} y2={BOT} stroke="#9d6fe0" strokeOpacity={0.15 * setIn} strokeWidth={2} strokeDasharray="6 8" />

      <QuestionCard
        id={ID}
        x={CARD.x}
        y={CARD.y}
        w={CARD.w}
        h={CARD.h}
        lines={['What is the', 'atomic number', 'of silicon', 'plus 62?']}
        size={26}
        op={setIn}
      />
      <AnswerSlot id={ID} x={SLOT.x} y={TOP} w={SLOT.w} h={SLOT.h} op={setIn * topOp} value="76" fill={s.get(scene.topAns) >= 1 ? 1 : 0} size={50} />
      <AnswerSlot id={ID} x={SLOT.x} y={BOT} w={SLOT.w} h={SLOT.h} op={clamp01(s.get(scene.botLane) * 2)} value="76" fill={s.get(scene.botAns) >= 1 ? 1 : 0} size={50} />

      {/* top lane: the steps, written out */}
      <g opacity={topOp}>
        <Pill x={STEP1} y={TOP} op={s.get(scene.s1)} w={230}>
          silicon = 14
        </Pill>
        <Pill x={STEP2} y={TOP} op={s.get(scene.s2)} w={lerp(170, 260, s.get(scene.s3))}>
          <tspan>
            14 + 62<tspan fillOpacity={s.get(scene.s3)}>{s.get(scene.s3) > 0.01 ? ' = 76' : ''}</tspan>
          </tspan>
        </Pill>
        {s.get(scene.topAns) > 0 && s.get(scene.topAns) < 1 && (
          <Chip id={ID} x={lerp(STEP2 + 90, SLOT.x, s.get(scene.topAns))} y={TOP - Math.sin(Math.PI * s.get(scene.topAns)) * 50} text="76" size={34} />
        )}
        {s.get(scene.eye) > 0 &&
          (() => {
            const e = s.get(scene.eye);
            const x = lerp(STEP1, SLOT.x, e);
            return (
              <g>
                <Eye x={x} y={TOP - 70} s={0.9} color={TEAL_HI} />
                <Check x={STEP1} y={TOP - 46} p={clamp01(e * 4)} color={GREEN_HI} />
                <Check x={STEP2} y={TOP - 46} p={clamp01(e * 4 - 1.7)} color={GREEN_HI} />
                <Check x={SLOT.x} y={TOP - 66} p={clamp01(e * 4 - 3)} color={GREEN_HI} />
                <Label x={STEP1 - 130} y={TOP - 70} size={24} anchor="end" color={TEAL_HI} op={clamp01(e * 3)}>
                  anyone can check
                </Label>
              </g>
            );
          })()}
      </g>

      {/* bottom lane: ten identical dots (or, later, frames of a recording) */}
      {DOT_X.map((x, i) => {
        const u = stag(dotsP, i, N, 3);
        if (u <= 0) return null;
        const e = 1 - (1 - u) * (1 - u);
        const y = BOT - (1 - e) * 80 + Math.sin(t * 1.4 + i * 0.7) * 2;
        return (
          <g key={i}>
            {film < 0.99 && <Dot id={ID} x={x} y={y} r={R} op={e * (1 - film)} glow={0.25 + 0.1 * Math.sin(t * 2 + i)} seed={i} />}
            {film > 0.01 && (
              <g opacity={film}>
                <rect x={x - 32} y={BOT - 50} width={64} height={100} rx={6} fill="#170d29" stroke="#9d6fe0" strokeWidth={2} />
                {TICKS[i].map((len, k) => (
                  <line
                    key={k}
                    x1={x - 22 * len}
                    x2={x + 22 * len}
                    y1={BOT - 30 + k * 12}
                    y2={BOT - 30 + k * 12}
                    stroke="#e2d3ff"
                    strokeOpacity={0.75}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                ))}
              </g>
            )}
          </g>
        );
      })}
      {film > 0.01 && (
        <g opacity={film}>
          <rect x={WALL.x0} y={BOT - 64} width={WALL.x1 - WALL.x0} height={128} rx={10} fill="none" stroke="#8d96aa" strokeWidth={2} />
          {Array.from({ length: 24 }, (_, k) => (
            <g key={k}>
              <rect x={WALL.x0 + 14 + k * 30.5} y={BOT - 60} width={14} height={7} rx={2} fill="#8d96aa" opacity={0.7} />
              <rect x={WALL.x0 + 14 + k * 30.5} y={BOT + 53} width={14} height={7} rx={2} fill="#8d96aa" opacity={0.7} />
            </g>
          ))}
        </g>
      )}
      <Label x={671} y={BOT + 52} size={24} color={SOFT} op={s.get(scene.tenLbl)}>
        ten dots
      </Label>
      {s.get(scene.botAns) > 0 && s.get(scene.botAns) < 1 && (
        <Chip id={ID} x={lerp(DOT_X[N - 1], SLOT.x, s.get(scene.botAns))} y={BOT - Math.sin(Math.PI * s.get(scene.botAns)) * 50} text="76" size={34} />
      )}

      {/* numbers seen through the thinned wall (an example) */}
      {s.get(scene.seen) > 0 &&
        SEEN.map(([i, v], k) => (
          <Chip key={v} id={ID} x={DOT_X[i] + (k === 0 ? 0 : 0)} y={BOT} text={v} size={28} op={stag(s.get(scene.seen), k, 2, 1.2)} />
        ))}
      <ExampleTag x={(DOT_X[1] + DOT_X[8]) / 2} y={BOT + 92} op={s.get(scene.seen) * (1 - film)} />

      {/* the wall */}
      {wallOp > 0.003 && (
        <g transform={`translate(0 ${wallDy})`} opacity={wallOp}>
          <path d={wallPath} fill={`url(#${ID}-wall)`} fillRule="evenodd" stroke="#8d96aa" strokeWidth={2} />
          {[0, 1, 2, 3].map((r) => (
            <line key={`h${r}`} x1={WALL.x0 + 4} x2={WALL.x1 - 4} y1={WALL.y0 + (r + 1) * 24.8} y2={WALL.y0 + (r + 1) * 24.8} stroke="#262b36" strokeWidth={2} opacity={1 - win * 0} />
          ))}
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 13 }, (_, c) => {
              const x = WALL.x0 + (c + (r % 2) * 0.5) * 58;
              if (x <= WALL.x0 + 4 || x >= WALL.x1 - 4) return null;
              if (winW > 2 && Math.abs(x - WIN.cx) < winW / 2 + 2) return null;
              return <line key={`v${r}-${c}`} x1={x} x2={x} y1={WALL.y0 + r * 24.8 + 2} y2={WALL.y0 + (r + 1) * 24.8 - 2} stroke="#262b36" strokeWidth={2} />;
            }),
          )}
          <Eye x={WALL.x0 + 70} y={BOT} s={0.9} cross={1} op={1 - thin} />
          <Label x={WALL.x1 - 26} y={BOT} size={26} anchor="end" weight={700} color="#dfe5ee" op={(1 - thin) * (1 - win)}>
            nothing to read
          </Label>
        </g>
      )}
      {win > 0 && (
        <g>
          <rect x={WIN.cx - winW / 2} y={WALL.y0 + 12} width={winW} height={WALL.y1 - WALL.y0 - 24} rx={6} fill="none" stroke={TEAL_HI} strokeWidth={4} />
          <rect x={WIN.cx - winW / 2 - 8} y={WALL.y0 + 4} width={winW + 16} height={WALL.y1 - WALL.y0 - 8} rx={10} fill="none" stroke={TEAL_HI} strokeOpacity={0.3} strokeWidth={8} />
          <Label x={WIN.cx} y={WALL.y1 + 30} size={26} weight={700} color={TEAL_HI} op={win}>
            keep the traces
          </Label>
          {/* inside the window the dots show their work */}
          {DOT_X.map((x, i) =>
            Math.abs(x - WIN.cx) < winW / 2 - 10 ? (
              <g key={i}>
                <circle cx={x} cy={BOT} r={R * 1.6} fill={`url(#${ID}-tglow)`} opacity={win} />
                <Dot id={ID} x={x} y={BOT} r={R} open={win} glow={0.4} seed={i} />
              </g>
            ) : null,
          )}
        </g>
      )}
      {s.get(scene.key) > 0 &&
        (() => {
          const u = s.get(scene.key);
          const x = WALL.x1 - 70;
          const y = WALL.y0 - 34 + Math.sin(t * 2) * 3;
          return (
            <g opacity={clamp01(u * 2)} transform={`translate(${x} ${y}) rotate(${-20 + 20 * u}) scale(${0.6 + 0.4 * u})`}>
              <circle cx={-26} cy={0} r={15} fill="none" stroke={AMBER_HI} strokeWidth={6} />
              <line x1={-11} y1={0} x2={34} y2={0} stroke={AMBER_HI} strokeWidth={6} strokeLinecap="round" />
              <line x1={22} y1={0} x2={22} y2={12} stroke={AMBER_HI} strokeWidth={6} strokeLinecap="round" />
              <line x1={32} y1={0} x2={32} y2={10} stroke={AMBER_HI} strokeWidth={6} strokeLinecap="round" />
            </g>
          );
        })()}
      <Label x={WALL.x1 - 120} y={WALL.y0 - 34} size={26} weight={700} anchor="end" color={AMBER_HI} op={s.get(scene.key)}>
        keep the access
      </Label>

      {/* line 2: two claims */}
      {s.get(scene.c1) > 0 && (
        <g opacity={s.get(scene.c1)}>
          <rect x={330} y={110} width={300} height={150} rx={18} fill="#0f1522" stroke={GREEN_HI} strokeOpacity={0.7} strokeWidth={2.5} />
          <Label x={480} y={150} size={32} weight={800}>
            “it failed”
          </Label>
          <Eye x={440} y={212} s={0.8} op={s.get(scene.look)} color={TEAL_HI} />
          <Label x={500} y={212} size={24} anchor="start" color={TEAL_HI} op={s.get(scene.look)}>
            look
          </Label>
          <Check x={590} y={210} s={1.1} p={s.get(scene.tick)} />
          <Label x={480} y={290} size={24} color={GREEN_HI} op={s.get(scene.tick)}>
            cheap to check
          </Label>
        </g>
      )}
      {s.get(scene.c2) > 0 && (
        <g opacity={s.get(scene.c2)}>
          <rect x={700} y={110} width={300} height={150} rx={18} fill="#0f1522" stroke={RED} strokeOpacity={0.7} strokeWidth={2.5} />
          <Label x={850} y={150} size={32} weight={800}>
            “it was fine”
          </Label>
          <g opacity={s.get(scene.evid)}>
            <rect x={760} y={190} width={180} height={46} rx={10} fill="none" stroke={RED} strokeWidth={3} />
            <Label x={850} y={214} size={28} weight={800} color={RED}>
              needs evidence
            </Label>
          </g>
        </g>
      )}
      <Label x={590} y={BOT + 4} size={120 * (0.6 + 0.4 * s.get(scene.qm))} weight={800} color={RED} op={s.get(scene.qm)}>
        ?
      </Label>

      {/* line 3: the lens and how often it reads */}
      <Lens id={ID} x={lx + boxShake} y={ly} r={58} op={s.get(scene.lensIn)} />
      <Label x={180} y={BOT + 100} size={24} color={TEAL_HI} op={s.get(scene.weights)} anchor="start">
        needs the weights
      </Label>
      {s.get(scene.pips) > 0 && (
        <g opacity={s.get(scene.pips)}>
          <Label x={671} y={136} size={32} weight={800} color={TEAL_HI}>
            lens + judge: 8–9 in 10
          </Label>
          {Array.from({ length: 10 }, (_, i) => {
            const x = 671 + (i - 4.5) * 50;
            const f = clamp01(s.get(scene.fill) * 8.5 - i);
            return (
              <g key={i}>
                <circle cx={x} cy={200} r={18} fill="none" stroke={TEAL_HI} strokeWidth={2.5} />
                {f > 0 && (
                  <path
                    d={f >= 1 ? `M ${x - 18} 200 A 18 18 0 1 1 ${x + 18} 200 A 18 18 0 1 1 ${x - 18} 200 Z` : `M ${x} 182 A 18 18 0 0 1 ${x} 218 Z`}
                    fill={TEAL_HI}
                    opacity={0.9}
                  />
                )}
              </g>
            );
          })}
          <Label x={671} y={252} size={22} color={SOFT} op={s.get(scene.corr)} italic>
            correct answers only
          </Label>
        </g>
      )}

      {/* line 4: what did not carry the audit, and what did */}
      {s.get(scene.notClaims) > 0 && (
        <g opacity={s.get(scene.notClaims)}>
          <path d="M 380 150 h 120 a 14 14 0 0 1 14 14 v 46 a 14 14 0 0 1 -14 14 h -70 l -22 20 v -20 h -28 a 14 14 0 0 1 -14 -14 v -46 a 14 14 0 0 1 14 -14 z" fill="none" stroke="#dfe7f2" strokeWidth={3} />
          <line x1={370} y1={142} x2={526} y2={246} stroke={RED} strokeWidth={6} strokeLinecap="round" />
          <Label x={446} y={282} size={26} color="#dfe7f2">
            not its claims
          </Label>
        </g>
      )}
      {s.get(scene.notBeh) > 0 && (
        <g opacity={s.get(scene.notBeh)}>
          <Eye x={896} y={196} s={1.3} cross={1} />
          <Label x={896} y={282} size={26} color="#dfe7f2">
            not its behavior
          </Label>
        </g>
      )}
      <Label x={671} y={BOT - 96} size={30} weight={800} color={TEAL_HI} op={s.get(scene.recLbl)}>
        the recording of its computation
      </Label>
      <Label x={671} y={210} size={36} weight={800} color={TEAL_HI} op={s.get(scene.access)}>
        oversight follows the full trace
      </Label>

      {/* line 5: the closed box */}
      {boxP > 0 && (
        <g opacity={clamp01(boxP * 2)} transform={`translate(${(1 - boxP) * 200 + boxShake * 0.5} 0)`}>
          <rect x={BOX.x0} y={BOX.y0} width={BOX.x1 - BOX.x0} height={BOX.y1 - BOX.y0} rx={18} fill="#04060b" stroke="#6b7487" strokeWidth={3} />
          <Padlock x={BOX.x0 + 64} y={(BOX.y0 + BOX.y1) / 2} s={1.6} />
          <Label x={(BOX.x0 + BOX.x1) / 2 + 40} y={BOX.y0 + 40} size={28} weight={800}>
            closed model
          </Label>
          {['Claude', 'Gemini', 'GPT'].map((n, k) => (
            <Label key={n} x={(BOX.x0 + BOX.x1) / 2 + 40} y={BOX.y0 + 88 + k * 36} size={26} color={GREY_HI} op={stag(s.get(scene.names), k, 3, 1.3)}>
              {n}
            </Label>
          ))}
        </g>
      )}
      <Label x={(BOX.x0 + BOX.x1) / 2} y={BOX.y1 + 30} size={26} weight={700} color={RED} op={s.get(scene.nohs)}>
        no hidden states → no reading
      </Label>

      {/* line 6: the closing words */}
      {s.get(scene.words) > 0 && (
        <text x={671} y={62} fontSize={38} fontWeight={800} textAnchor="middle" dominantBaseline="middle" fontFamily={UI} fill="#f1f5fb">
          {CLOSING.map((w, k) => (
            <tspan key={k} fillOpacity={clamp01(s.get(scene.words) * (CLOSING.length + 1) - k)} fill={k === 2 || k === 6 ? TEAL_HI : '#f1f5fb'}>
              {k ? ' ' : ''}
              {w}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

export const vizScene = () => scene;
