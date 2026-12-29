// Looping the Slack Clone with Replay, chapter 4: two films welded side by side, one playhead, two audiences
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Backdrop,
  CastDefs,
  CommandChip,
  FilmFrame,
  GOOD,
  Glow,
  MUTED,
  REC,
  RecordingCard,
  TEXT,
  TROUBLE,
  Txt,
  bump,
  clamp01,
  filmInner,
  lerp,
  lerpBox,
  mix,
  mono,
  span,
  whoColor,
  whoLight,
  win,
  Avatar,
} from './cast';
import type { Box, Who } from './cast';

const voice = voiceTrack(recording);
const ID = 'slack-clone-replay-loop-4';
const on = voice.on;

const t = {
  recordings: on(0, 'recordings'),
  deep: on(0, 'deep evidence'),
  glance: on(0, 'cannot glance'),
  interrogation: on(0, 'interrogation'),
  notWatching: on(0, 'not for watching'),
  films: on(0, 'so the loop'),
  l1: voice.at(1),
  video: on(1, 'video on'),
  everyWorker: on(1, 'every worker'),
  size: on(1, 'twelve eighty'),
  twoFilms: on(1, 'two browsers'),
  simultaneously: on(1, 'simultaneously'),
  l2: voice.at(2),
  sideBySide: on(2, 'side by side'),
  halves: on(2, 'two halves'),
  cursor: on(2, 'cursor'),
  send: on(2, 'hits send'),
  blooms: on(2, 'blooms'),
  l3: voice.at(3),
  hunts: on(3, 'hunts'),
  welder: on(3, 'video welder'),
  instruction: on(3, 'one instruction'),
  sameHeight: on(3, 'same height'),
  stack: on(3, 'stack them'),
  l4: voice.at(4),
  slide: on(4, 'slide together'),
  wide: on(4, 'wide frame'),
  adaSeat: on(4, 'ada'),
  linusSeat: on(4, 'linus'),
  clock: on(4, 'sharing one clock'),
  l5: voice.at(5),
  playhead: on(5, 'playhead'),
  stagger: on(5, 'stagger'),
  crossing: on(5, 'crossing'),
  arrival: on(5, 'arrival'),
  l6: voice.at(6),
  audiences: on(6, 'two audiences'),
  critic: on(6, 'the critic'),
  hop: on(6, 'every network'),
  millisecond: on(6, 'millisecond'),
  human: on(6, 'the human'),
  l7: voice.at(7),
  query: on(7, 'proof you can query'),
  watch: on(7, 'proof you can watch'),
  earlier: on(7, 'earlier'),
  command: on(7, 'single command'),
  end: voice.duration,
};

// ── frames ────────────────────────────────────────────────────────────────
const BLANK: Box = { x: 920, y: 262, w: 500, h: 200 };
const SEP: Record<Who, Box> = { ada: { x: 365, y: 270, w: 480, h: 270 }, linus: { x: 915, y: 270, w: 480, h: 270 } };
const APART: Record<Who, Box> = { ada: { x: 235, y: 280, w: 370, h: 208 }, linus: { x: 1045, y: 280, w: 370, h: 208 } };
const WIDE_L = 100;
const WIDE_W = 1080;
const WIDE: Record<Who, Box> = {
  ada: { x: WIDE_L + WIDE_W / 4, y: 288, w: WIDE_W / 2, h: 304 },
  linus: { x: WIDE_L + (WIDE_W * 3) / 4, y: 288, w: WIDE_W / 2, h: 304 },
};
const SMALL_L = 680;
const SMALL_W = 560;
const SMALL: Record<Who, Box> = {
  ada: { x: SMALL_L + SMALL_W / 4, y: 250, w: SMALL_W / 2, h: 158 },
  linus: { x: SMALL_L + (SMALL_W * 3) / 4, y: 250, w: SMALL_W / 2, h: 158 },
};
const CLOCK_Y = 478;
const CARDS_BIG = { x: 640, y: 250, w: 420, h: 264 };
const CARDS = { x: 330, y: 262 };
const CARDS_SPLIT = { x: 300, y: 236 };

// the playhead's sweep, and where its three events fall on it
const SWEEP_AT = on(5, 'sweeps');
const SWEEP_DUR = 5.2;
const fAt = (time: number) => clamp01((time - SWEEP_AT) / SWEEP_DUR);
const F_STAGGER = fAt(t.stagger);
const F_CROSS = fAt(t.crossing);
const F_ARRIVE = fAt(t.arrival);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

/** One browser's screen, drawn inside a film frame. */
function Screen({
  b,
  who,
  mine,
  theirs,
  reply,
  cursor,
  press,
  live,
}: {
  b: Box;
  who: Who;
  /** 0..1 this seat's own first message */
  mine: number;
  /** 0..1 the other seat's first message, arriving */
  theirs: number;
  /** 0..1 a later reply from Linus, in both screens */
  reply: number;
  /** cursor position 0..1 toward the send button, or -1 for none */
  cursor: number;
  press: number;
  live: number;
}) {
  const i = filmInner(b);
  const L = i.x - i.w / 2;
  const Tp = i.y - i.h / 2;
  const bar = i.h * 0.16;
  const bh = i.h * 0.12;
  const bw = i.w * 0.42;
  const rows = [Tp + bar + i.h * 0.16, Tp + bar + i.h * 0.34];
  const inputY = Tp + i.h - i.h * 0.15;
  const sendX = L + i.w - i.w * 0.13;
  const bubble = (from: Who, row: number, p: number) => {
    if (p <= 0.003) return null;
    const x = from === 'ada' ? L + i.w * 0.05 : L + i.w * 0.95 - bw * p;
    return <rect x={x} y={rows[row] - bh / 2} width={bw * p} height={bh} rx={bh / 2} fill={whoColor(from)} opacity={clamp01(p * 1.6)} />;
  };
  return (
    <g>
      <rect x={L} y={Tp} width={i.w} height={bar} fill={mix(whoColor(who), '#151a27', 0.55)} />
      <circle cx={L + bar * 0.7} cy={Tp + bar / 2} r={bar * 0.3} fill={whoColor(who)} />
      {live > 0.01 && <circle cx={L + i.w - bar * 0.6} cy={Tp + bar / 2} r={bar * 0.2} fill={REC} opacity={live} />}
      {who === 'ada' ? bubble('ada', 0, mine) : bubble('ada', 0, theirs)}
      {bubble('linus', 1, reply)}
      {/* input bar and send button */}
      <rect x={L + i.w * 0.05} y={inputY - bh / 2} width={i.w * 0.7} height={bh} rx={bh / 2} fill="#0e121c" stroke="#3a4560" strokeWidth={1.5} />
      <rect x={sendX - i.w * 0.07} y={inputY - bh / 2} width={i.w * 0.14} height={bh} rx={bh / 2} fill={mix(whoColor(who), '#ffffff', press * 0.6)} opacity={0.9} />
      {press > 0.01 && <Glow x={sendX} y={inputY} r={i.h * 0.18} color="#ffffff" opacity={press} />}
      {cursor >= 0 && (() => {
        const cx = lerp(L + i.w * 0.4, sendX, ease.move(cursor));
        const cy = lerp(Tp + i.h * 0.55, inputY + 2, ease.move(cursor));
        const k = i.h / 220;
        return (
          <path
            d={`M${cx},${cy} l${0},${26 * k} l${7 * k},${-7 * k} l${6 * k},${12 * k} l${5 * k},${-2 * k} l${-6 * k},${-12 * k} l${10 * k},${0} Z`}
            fill="#ffffff"
            stroke="#0b0e16"
            strokeWidth={1.5}
          />
        );
      })()}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0: the recordings, and a blank film ──
  const cardsIn = win(T, 0, 0.6, ease.move);
  const cardsAway = win(T, t.l1, 0.7, ease.move);
  const cardsBack = win(T, t.audiences, 1.0, ease.move);
  const cardsOp = cardsIn * (1 - cardsAway) + cardsBack;
  const aside = win(T, t.films, 0.9, ease.move);
  const cardsPos = T < t.audiences ? { x: lerp(CARDS_BIG.x, CARDS.x, aside), y: lerp(CARDS_BIG.y, CARDS.y, aside) } : CARDS_SPLIT;
  const cw = T < t.audiences ? lerp(CARDS_BIG.w, 310, aside) : 310;
  const ch = T < t.audiences ? lerp(CARDS_BIG.h, 196, aside) : 196;
  const roll = T * 0.6;
  const deep = span(T, t.deep, t.l1, 0.5, 0.6);
  const noPlay = span(T, t.glance, t.l1, 0.5, 0.6);
  const interro = span(T, t.interrogation, t.l1, 0.5, 0.6);
  const blank = win(T, t.films, 0.8, ease.move);
  const filmsLabel = span(T, t.films, t.video, 0.5, 0.5);

  // ── line 1: two frames ──
  const split = win(T, t.video, 1.0, ease.move);
  const workers = span(T, t.everyWorker, t.l2, 0.5, 0.6);
  const sizeLabel = span(T, t.size, t.l3, 0.5, 0.6);
  const simul = T > t.simultaneously ? 0.5 + 0.5 * Math.sin((T - t.simultaneously) * 5) : 0;
  const recLive = win(T, t.video, 0.5) * (1 - win(T, t.l3, 0.6));

  // ── line 2: one event, two halves ──
  const halves = span(T, t.halves, t.l3 + 0.4, 0.5, 0.6);
  const cursorP = T < t.cursor ? -1 : clamp01((T - t.cursor) / (t.send + 0.15 - t.cursor));
  const press = bump(T, t.send + 0.1, 0.6);
  const sentL = win(T, t.send + 0.15, 0.4, ease.pop);
  const bloomR = win(T, t.blooms, 0.6, ease.pop);
  const join = win(T, t.blooms, 0.8, ease.draw) * (1 - win(T, t.l3 + 0.4, 0.6, ease.move));
  const sketch = span(T, t.cursor, t.l3 + 0.4, 0.5, 0.6);

  // ── line 3: the welder ──
  const apart = win(T, t.hunts, 1.0, ease.move);
  const welder = span(T, t.welder, t.slide + 0.2, 0.7, 0.6);
  const instr1 = win(T, t.sameHeight, 0.5);
  const instr2 = win(T, t.stack, 0.5);
  const guides = span(T, t.sameHeight, t.slide, 0.6, 0.5);

  // ── line 4: welded ──
  const weld = win(T, t.slide, 1.3, ease.move);
  const seatA = win(T, t.adaSeat, 0.5, ease.pop);
  const seatL = win(T, t.linusSeat, 0.5, ease.pop);
  const clockIn = win(T, t.clock, 0.8, ease.draw);
  const widthLabel = span(T, t.wide, t.playhead, 0.6, 0.6);

  // ── line 5: one playhead ──
  const f = fAt(T);
  const playOn = win(T, SWEEP_AT - 0.3, 0.4) * (1 - win(T, t.l6, 0.5, ease.move));
  const markers = [
    { f: F_STAGGER, text: 'the stagger', at: t.stagger, y: 96 },
    { f: F_CROSS, text: 'the crossing', at: t.crossing, y: 62 },
    { f: F_ARRIVE, text: 'the arrival', at: t.arrival, y: 96 },
  ];
  const markersOn = 1 - win(T, t.l6, 0.6, ease.move);

  // ── lines 6, 7: two audiences ──
  const shrink = win(T, t.audiences, 1.2, ease.move);
  const criticLabel = win(T, t.critic, 0.5);
  const hop = clamp01((T - t.hop) / 3.0);
  const ms = win(T, t.millisecond, 0.5, ease.pop);
  const humanLabel = win(T, t.human, 0.5);
  const proofQ = win(T, t.query, 0.6, ease.move);
  const proofW = win(T, t.watch, 0.6, ease.move);
  const both = bump(T, t.earlier + 0.6, 2.4);
  const chip = win(T, t.command, 0.7, ease.pop);
  const feed = win(T, t.command + 0.3, 0.8, ease.draw);
  // the film keeps playing for the human
  const f2 = clamp01((T - (t.audiences + 1.2)) / 9.0);

  // where each frame sits
  const frameBox = (who: Who): Box => {
    let b = lerpBox({ ...BLANK, w: BLANK.w / 2, x: BLANK.x + (who === 'ada' ? -BLANK.w / 4 : BLANK.w / 4) }, SEP[who], split);
    b = lerpBox(b, APART[who], apart);
    b = lerpBox(b, WIDE[who], weld);
    b = lerpBox(b, SMALL[who], shrink);
    return b;
  };

  // what each screen shows
  const screenState = (who: Who) => {
    if (T >= t.audiences + 1.2) {
      return {
        mine: who === 'ada' ? (f2 > 0.25 ? 1 : 0) : 0,
        theirs: who === 'linus' ? win(f2, 0.5, 0.06, ease.pop) : 0,
        reply: win(f2, who === 'linus' ? 0.72 : 0.88, 0.06, ease.pop),
        cursor: who === 'ada' && f2 > 0.05 && f2 < 0.3 ? clamp01((f2 - 0.05) / 0.2) : -1,
        press: who === 'ada' ? bump(f2, 0.25, 0.08) : 0,
      };
    }
    if (T >= SWEEP_AT - 0.3) {
      return {
        mine: who === 'ada' ? win(f, F_STAGGER, 0.05, ease.pop) : 0,
        theirs: who === 'linus' ? win(f, F_ARRIVE, 0.06, ease.pop) : 0,
        reply: win(f, who === 'linus' ? 0.86 : 0.96, 0.04, ease.pop),
        cursor: who === 'ada' && f < F_STAGGER + 0.02 && f > 0.1 ? clamp01((f - 0.1) / (F_STAGGER - 0.1)) : -1,
        press: who === 'ada' ? bump(f, F_STAGGER - 0.01, 0.06) : 0,
      };
    }
    if (T >= t.slide) return { mine: 0, theirs: 0, reply: 0, cursor: -1, press: 0 };
    const fade = 1 - win(T, t.slide - 0.6, 0.5);
    return {
      mine: who === 'ada' ? sentL * fade : 0,
      theirs: who === 'linus' ? bloomR * fade : 0,
      reply: 0,
      cursor: who === 'ada' && T < t.l3 ? cursorP : -1,
      press: who === 'ada' ? press : 0,
    };
  };

  const framesOn = blank;
  const ada = frameBox('ada');
  const linus = frameBox('linus');
  const seam = weld > 0.99 ? 1 : 0;

  // the crossing, seen on the film
  const crossU = T >= SWEEP_AT - 0.3 && T < t.audiences ? clamp01((f - (F_CROSS - 0.08)) / (F_ARRIVE - F_CROSS + 0.08)) : -1;
  const crossU2 = T >= t.audiences + 1.2 ? clamp01((f2 - 0.3) / 0.2) : -1;

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />

      {/* the recordings: deep evidence, for interrogation */}
      {cardsOp > 0.01 && (
        <g opacity={clamp01(cardsOp)}>
          <RecordingCard x={cardsPos.x - cw * 0.08} y={cardsPos.y - ch * 0.1} w={cw} h={ch} who="ada" spin={T * 0.12} />
          <RecordingCard x={cardsPos.x + cw * 0.08} y={cardsPos.y + ch * 0.1} w={cw} h={ch} who="linus" spin={T * 0.12 + 0.2} />
          {/* no play button: it isn't for glancing at */}
          {noPlay > 0.01 && (
            <g opacity={noPlay}>
              <circle cx={cardsPos.x + 24} cy={cardsPos.y + 20} r={40} fill="#0b0e16" opacity={0.75} />
              <path d={`M${cardsPos.x + 10},${cardsPos.y} L${cardsPos.x + 44},${cardsPos.y + 20} L${cardsPos.x + 10},${cardsPos.y + 40} Z`} fill="#c3cad6" />
              <line x1={cardsPos.x - 8} y1={cardsPos.y + 54} x2={cardsPos.x + 56} y2={cardsPos.y - 14} stroke={TROUBLE} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
          {/* the magnifier: interrogation */}
          {(interro > 0.01 || cardsBack > 0.01) && (() => {
            const sweep = T < t.audiences ? (T - t.interrogation) * 0.9 : (T - t.critic) * 0.9;
            const mx = cardsPos.x + 70 + Math.sin(sweep) * 40;
            const my = cardsPos.y - 30 + Math.cos(sweep * 0.8) * 18;
            const op = T < t.audiences ? interro : criticLabel;
            return (
              <g opacity={op}>
                <circle cx={mx} cy={my} r={44} fill="#cfe5ff" opacity={0.12} stroke="#eef2f8" strokeWidth={6} />
                <line x1={mx + 32} y1={my + 32} x2={mx + 70} y2={my + 70} stroke="#eef2f8" strokeWidth={11} strokeLinecap="round" />
              </g>
            );
          })()}
        </g>
      )}
      <Txt x={cardsPos.x} y={cardsPos.y + ch * 0.6 + 34} size={32} weight={700} color={TEXT} opacity={deep}>
        two recordings
      </Txt>
      <Txt x={cardsPos.x} y={cardsPos.y + ch * 0.6 + 76} size={28} weight={700} color="#cfe5ff" opacity={interro}>
        for interrogation
      </Txt>
      <Txt x={cardsPos.x} y={cardsPos.y + ch * 0.6 + 110} size={22} color={MUTED} opacity={interro}>
        opens in DevTools or MCP
      </Txt>

      {/* the film: a blank strip that splits into two frames */}
      {framesOn > 0.01 && (
        <g opacity={framesOn} transform={`translate(0, ${30 * (1 - blank)})`}>
          {split < 0.02 ? (
            <FilmFrame id={ID} b={BLANK} roll={roll} />
          ) : (
            (['ada', 'linus'] as const).map((who) => {
              const b = who === 'ada' ? ada : linus;
              const st = screenState(who);
              return (
                <g key={who}>
                  <FilmFrame id={ID} b={b} roll={roll}>
                    <Screen b={b} who={who} {...st} live={recLive * (0.6 + 0.4 * simul)} />
                  </FilmFrame>
                </g>
              );
            })
          )}
          {seam > 0 && <line x1={WIDE_L + WIDE_W / 2} y1={WIDE.ada.y - WIDE.ada.h / 2} x2={WIDE_L + WIDE_W / 2} y2={WIDE.ada.y + WIDE.ada.h / 2} stroke="#8a93a6" strokeWidth={2} opacity={1 - shrink} />}
        </g>
      )}
      <Txt x={BLANK.x} y={BLANK.y + BLANK.h / 2 + 46} size={30} weight={700} color={TEXT} opacity={filmsLabel}>
        the loop also films itself
      </Txt>

      {/* line 1: worker tags and the size */}
      {(['ada', 'linus'] as const).map((who, k) => {
        const b = SEP[who];
        return (
          <g key={who}>
            <g opacity={workers} transform={`translate(0, ${-40 * apart})`}>
              <rect x={b.x - b.w / 2} y={b.y - b.h / 2 - 50} width={120} height={34} rx={17} fill="#0c1018" stroke={whoLight(who)} strokeWidth={2} />
              <Txt x={b.x - b.w / 2 + 60} y={b.y - b.h / 2 - 32} size={20} font={mono} color={whoLight(who)} halo={false}>
                {`worker ${k + 1}`}
              </Txt>
              <circle cx={b.x + b.w / 2 - 14} cy={b.y - b.h / 2 - 33} r={8} fill={REC} opacity={0.6 + 0.4 * simul} />
            </g>
            <Txt x={b.x} y={b.y + b.h / 2 + 34} size={30} font={mono} weight={700} color={TEXT} opacity={sizeLabel * (1 - apart)}>
              1280 × 720
            </Txt>
          </g>
        );
      })}

      {/* line 2: one event, two halves */}
      <Txt x={640} y={86} size={30} weight={700} color={TEXT} opacity={halves}>
        two halves of one event
      </Txt>
      {join > 0.01 && (() => {
        const ia = filmInner(SEP.ada);
        const il = filmInner(SEP.linus);
        const x0 = ia.x + ia.w / 2 - ia.w * 0.13;
        const y0 = ia.y + ia.h / 2 - ia.h * 0.15;
        const x1 = il.x - il.w / 2 + il.w * 0.25;
        const y1 = il.y - il.h / 2 + il.h * 0.16 + il.h * 0.16;
        return (
          <g opacity={join}>
            <path d={`M${x0},${y0} C${x0 + 120},${y0 + 90} ${x1 - 160},${y1 - 120} ${x1},${y1}`} fill="none" stroke="#ffffff" strokeWidth={3.5} strokeDasharray="2 8" strokeLinecap="round" />
            <circle cx={x0} cy={y0} r={7} fill="#ffffff" />
            <circle cx={x1} cy={y1} r={7} fill="#ffffff" />
          </g>
        );
      })()}
      <Txt x={640} y={478} size={22} color={MUTED} opacity={sketch * (1 - apart)}>
        a sketch, not a screen capture
      </Txt>

      {/* line 3: the welder */}
      {guides > 0.01 &&
        [APART.ada.y - APART.ada.h / 2, APART.ada.y + APART.ada.h / 2].map((y) => (
          <line key={y} x1={50} y1={y} x2={1230} y2={y} stroke={GOOD} strokeWidth={2} strokeDasharray="10 8" opacity={0.8 * guides} />
        ))}
      {welder > 0.01 && (
        <g opacity={welder} transform={`translate(0, ${30 * (1 - welder)})`}>
          <rect x={640 - 150 + 4} y={280 - 104 + 10} width={300} height={208} rx={20} fill="#04060a" opacity={0.6} />
          <rect x={640 - 150} y={280 - 104} width={300} height={208} rx={20} fill="#1d2232" stroke="#f7c65e" strokeWidth={3} />
          {/* sparks at the seam */}
          {[0, 1, 2, 3, 4].map((k) => {
            const a = T * 3 + k * 1.3;
            return <circle key={k} cx={640 + Math.cos(a) * (30 + k * 6)} cy={180 + Math.sin(a * 1.3) * 10 - 20} r={3} fill="#f7c65e" opacity={0.5 + 0.5 * Math.sin(a * 2)} />;
          })}
          <Txt x={640} y={228} size={40} weight={800} font={mono} color="#f7c65e">
            ffmpeg
          </Txt>
          <Txt x={640} y={292} size={28} weight={700} color={TEXT} opacity={instr1}>
            same height
          </Txt>
          <Txt x={640} y={340} size={28} weight={700} font={mono} color={TEXT} opacity={instr2}>
            hstack
          </Txt>
        </g>
      )}
      <Txt x={640} y={432} size={24} color={MUTED} opacity={instr2 * welder}>
        hstack = side by side
      </Txt>

      {/* line 4: the wide frame */}
      {widthLabel > 0.01 && (
        <g opacity={widthLabel}>
          <line x1={WIDE_L} y1={108} x2={WIDE_L + WIDE_W} y2={108} stroke={MUTED} strokeWidth={2} />
          <line x1={WIDE_L} y1={98} x2={WIDE_L} y2={118} stroke={MUTED} strokeWidth={2} />
          <line x1={WIDE_L + WIDE_W} y1={98} x2={WIDE_L + WIDE_W} y2={118} stroke={MUTED} strokeWidth={2} />
          <rect x={640 - 200} y={86} width={400} height={44} rx={10} fill="#0b0e16" />
          <Txt x={640} y={108} size={30} weight={700} font={mono} color={TEXT}>
            1280 + 1280 = 2560 wide
          </Txt>
        </g>
      )}
      {(['ada', 'linus'] as const).map((who) => {
        const p = who === 'ada' ? seatA : seatL;
        const b = frameBox(who);
        const op = p * (1 - shrink) * weld;
        if (op <= 0.01) return null;
        const i = filmInner(b);
        const bar = i.h * 0.16;
        return (
          <g key={who} opacity={op}>
            <Avatar id={ID} who={who} x={i.x - i.w / 2 + bar * 0.7} y={i.y - i.h / 2 + bar / 2} r={bar * 0.42} />
            <Txt x={i.x - i.w / 2 + bar * 1.4} y={i.y - i.h / 2 + bar / 2 + 1} size={28} weight={800} anchor="start" color="#ffffff">
              {who === 'ada' ? "Ada's seat" : "Linus's seat"}
            </Txt>
          </g>
        );
      })}

      {/* the clock line and the playhead */}
      {clockIn > 0.01 && shrink < 0.99 && (
        <g opacity={1 - shrink}>
          <line x1={WIDE_L} y1={CLOCK_Y} x2={WIDE_L + WIDE_W * clockIn} y2={CLOCK_Y} stroke="#c9d3e6" strokeWidth={3} />
          {Array.from({ length: 28 }, (_, k) => {
            const x = WIDE_L + (k / 27) * WIDE_W;
            if (x > WIDE_L + WIDE_W * clockIn) return null;
            return <line key={k} x1={x} y1={CLOCK_Y - (k % 3 === 0 ? 10 : 5)} x2={x} y2={CLOCK_Y} stroke="#c9d3e6" strokeWidth={2} />;
          })}
          <Txt x={WIDE_L + WIDE_W + 0} y={CLOCK_Y + 30} size={24} anchor="end" color={MUTED} opacity={clockIn * (1 - playOn * 0)}>
            one clock
          </Txt>
        </g>
      )}
      {/* while the clock waits for the playhead, a slow tick runs along it */}
      {clockIn > 0.5 && T < SWEEP_AT && (
        <circle cx={WIDE_L + (((T - t.clock) * 0.12) % 1) * WIDE_W} cy={CLOCK_Y} r={5} fill="#c9d3e6" opacity={0.8} />
      )}
      {playOn > 0.01 && (
        <g opacity={playOn}>
          {markers.map((m, k) => {
            const x = WIDE_L + m.f * WIDE_W;
            const p = win(T, m.at, 0.4, ease.pop) * markersOn;
            if (p <= 0.01) return null;
            return (
              <g key={k} opacity={p}>
                <line x1={x} y1={m.y + 16} x2={x} y2={WIDE.ada.y - WIDE.ada.h / 2} stroke="#ffd28a" strokeWidth={2} strokeDasharray="4 5" />
                <circle cx={x} cy={CLOCK_Y} r={8} fill="#ffd28a" />
                <Txt x={x} y={m.y} size={28} weight={800} color="#ffd28a">
                  {m.text}
                </Txt>
              </g>
            );
          })}
          {(() => {
            const x = WIDE_L + f * WIDE_W;
            return (
              <g>
                <line x1={x} y1={WIDE.ada.y - WIDE.ada.h / 2 - 10} x2={x} y2={CLOCK_Y} stroke={REC} strokeWidth={4} />
                <path d={`M${x - 11},${WIDE.ada.y - WIDE.ada.h / 2 - 22} H${x + 11} L${x},${WIDE.ada.y - WIDE.ada.h / 2 - 8} Z`} fill={REC} />
                <circle cx={x} cy={CLOCK_Y} r={10} fill={REC} />
                <Glow x={x} y={CLOCK_Y} r={26} color={REC} />
              </g>
            );
          })()}
        </g>
      )}
      {/* the crossing, watched on the film */}
      {[crossU, crossU2].map((u, k) => {
        if (u <= 0 || u >= 1) return null;
        const A = frameBox('ada');
        const B = frameBox('linus');
        const ia = filmInner(A);
        const ib = filmInner(B);
        const x0 = ia.x - ia.w / 2 + ia.w * 0.3;
        const y0 = ia.y - ia.h / 2 + ia.h * 0.32;
        const x1 = ib.x - ib.w / 2 + ib.w * 0.25;
        const y1 = y0;
        const x = lerp(x0, x1, ease.move(u));
        const y = y0 - Math.sin(Math.PI * u) * ia.h * 0.25;
        return (
          <g key={k}>
            <Glow x={x} y={y} r={ia.h * 0.12} color="#e0a030" />
            <rect x={x - ia.h * 0.06} y={y - ia.h * 0.03} width={ia.h * 0.12} height={ia.h * 0.06} rx={ia.h * 0.03} fill="#f7c65e" />
          </g>
        );
      })}

      {/* lines 6, 7: the critic queries, the human watches */}
      {shrink > 0.01 && (
        <g>
          {/* the recordings are addressable: a fine time ruler with a pointer that lands on one moment */}
          {hop > 0.01 && (
            <g opacity={win(T, t.hop, 0.5) * (1 - 0)}>
              {Array.from({ length: 41 }, (_, k) => {
                const x = 150 + k * 7.5;
                return <line key={k} x1={x} y1={392} x2={x} y2={k % 5 === 0 ? 378 : 384} stroke="#82bcf2" strokeWidth={2} opacity={clamp01(hop * 41 - k)} />;
              })}
              {(() => {
                const target = 150 + 27 * 7.5;
                const x = lerp(150, target, ease.move(clamp01(hop * 1.4)));
                return (
                  <g>
                    <path d={`M${x - 8},${364} H${x + 8} L${x},${376} Z`} fill={GOOD} />
                    <Txt x={x} y={420} size={22} weight={700} color={GOOD} opacity={ms}>
                      to the millisecond
                    </Txt>
                  </g>
                );
              })()}
            </g>
          )}
        </g>
      )}
      {(() => {
        const qx = CARDS_SPLIT.x;
        const wx = SMALL_L + SMALL_W / 2;
        return (
          <g>
            <g opacity={criticLabel * (1 - proofQ) * shrink}>
              <Txt x={qx} y={464} size={32} weight={800} color="#cfe5ff">
                the critic: query
              </Txt>
            </g>
            <g opacity={proofQ}>
              <Txt x={qx} y={464} size={34} weight={800} color="#cfe5ff">
                proof you can query
              </Txt>
            </g>
            <g opacity={humanLabel * (1 - proofW) * shrink}>
              <Txt x={wx} y={384} size={32} weight={800} color={TEXT}>
                the human: watch
              </Txt>
            </g>
            <g opacity={proofW}>
              <Txt x={wx} y={384} size={34} weight={800} color={TEXT}>
                proof you can watch
              </Txt>
            </g>
            {both > 0.01 && (
              <g opacity={both}>
                <Glow x={qx} y={262} r={240} color="#82bcf2" opacity={0.6} />
                <Glow x={wx} y={270} r={280} color="#e6ebf3" opacity={0.4} />
              </g>
            )}
            {chip > 0.01 && (
              <g>
                <CommandChip x={640} y={86} opacity={chip} glow={chip} size={28} />
                {feed > 0.01 &&
                  [
                    [qx + 40, 112],
                    [wx, 166],
                  ].map(([x, y], k) => (
                    <path
                      key={k}
                      d={`M${640 + (k === 0 ? -190 : 190)},${86} Q${x},${86} ${x},${y}`}
                      fill="none"
                      stroke={GOOD}
                      strokeWidth={3}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - feed}
                      opacity={0.8}
                    />
                  ))}
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}

export const vizScene = () => scene;
