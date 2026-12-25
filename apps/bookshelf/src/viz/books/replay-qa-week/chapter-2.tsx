// A Week With Replay QA, chapter 2: one bug in a short ranked list opens into a large report, its four
// steps down the side and its recording unrolled beneath, with a red break you can slide to and watch.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAR,
  Bubble,
  CheckMark,
  CheckoutScreen,
  Chip,
  DIM,
  EDGE,
  Eye,
  INK,
  MINT,
  RED,
  SHEET,
  SHEET_TOP,
  Tape,
  Txt,
  UI,
  clamp,
  lerp,
  smooth,
  tapeFrameX,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'replay-qa-week-2';

// ---------------------------------------------------------------------------
// Geometry and data (the bugs are made-up examples)
// ---------------------------------------------------------------------------
const SEV = [
  { name: 'critical', color: RED },
  { name: 'high', color: '#fb923c' },
  { name: 'medium', color: '#facc15' },
  { name: 'low', color: '#94a3b8' },
];
const BUGS = [
  { title: 'Search flashes empty', sev: 2 },
  { title: 'Checkout errors', sev: 0 },
  { title: 'Photo never saves', sev: 3 },
];
const SLOT_BEFORE = [0, 1, 2];
const SLOT_AFTER = [1, 0, 2];
const LIST = { x: 200, y: 150, w: 700, h: 92, gap: 114 };
const SCALE_X = 1090;
const CARD = { x: 100, y: 52, w: 1080, h: 456 };
const STEPS = ['open the store', 'add a jacket', 'go to checkout', 'pay'];
const STEP_Y = (i: number) => 196 + i * 50;
const TAPE = { x: 300, y: 404, w: 830, h: 84, n: 12 };
const TICKS = [1, 4, 7, 10];
const BREAK = 10;
const fx = (f: number) => tapeFrameX(TAPE.x, TAPE.w, TAPE.n, f);
const frac = (f: number) => (fx(f) - TAPE.x - 8) / (TAPE.w - 16);
const SCREEN = { x: 650, y: 86, s: 1.05 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0: a short list of confirmed problems
  const list = tl.channel('list', 0);
  const confirmed = tl.channel('confirmed', 0);
  tl.tween(list, 1, { at: 0.1, dur: 1.4, ease: ease.enter });
  tl.tween(confirmed, 1, { at: voice.on(0, 'real') - 0.05, dur: 0.9, ease: ease.enter });

  // line 1: ranked by how much it hurts
  const scale = tl.channel('scale', 0);
  const rank = tl.channel('rank', 0);
  const sort = tl.channel('sort', 0);
  tl.tween(scale, 1, { at: voice.on(1, 'ranked'), dur: 0.7, ease: ease.enter });
  tl.tween(rank, 1, { at: voice.on(1, 'how'), dur: 0.9, ease: ease.enter });
  tl.tween(sort, 1, { at: voice.on(1, 'worst'), dur: 1.0, ease: ease.move });

  // line 2: open the first one; its four steps, in order
  const open = tl.channel('open', 0);
  const steps = tl.channel('steps', 0);
  const order = tl.channel('order', 0);
  tl.tween(scale, 0, { at: voice.at(2), dur: 0.5, ease: ease.linear });
  tl.tween(open, 1, { at: voice.on(2, 'Open'), dur: 1.1, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(2, 'exact') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(order, 1, { at: voice.on(2, 'in'), dur: 0.8, ease: ease.draw });

  // line 3: the movie unrolls; recording; the end goes red
  const reveal = tl.channel('reveal', 0);
  const recLabel = tl.channel('recLabel', 0);
  const red = tl.channel('red', 0);
  tl.tween(reveal, 1, { at: voice.on(3, 'movie') - 0.1, dur: 1.8, ease: ease.draw });
  tl.tween(recLabel, 1, { at: voice.on(3, 'full'), dur: 0.5, ease: ease.enter });
  tl.tween(red, 1, { at: voice.on(3, 'went'), dur: 0.6, ease: ease.enter });

  // line 4: slide to the exact moment it broke
  const play = tl.channel('play', -1);
  const brk = tl.channel('brk', 0);
  const stepLabel = tl.channel('stepLabel', 0);
  tl.set(play, 0, voice.on(4, 'slide') - 0.3);
  tl.tween(play, frac(BREAK), { at: voice.on(4, 'slide'), dur: voice.on(4, 'moment') - voice.on(4, 'slide'), ease: ease.move });
  tl.tween(brk, 1, { at: voice.on(4, 'it') - 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(stepLabel, 1, { at: voice.on(4, 'it'), dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 690, y: 320, k: 1.06 }, { at: voice.on(4, 'exact'), dur: 1.4, ease: ease.move });

  // line 5: watch it happen: the click, the pause, the page giving up
  const grow = tl.channel('grow', 0);
  const click = tl.channel('click', 0);
  const clickL = tl.channel('clickL', 0);
  const spin = tl.channel('spin', 0);
  const spinA = tl.channel('spinA', 0);
  const err = tl.channel('err', 0);
  tl.tween(stepLabel, 0, { at: voice.at(5), dur: 0.4, ease: ease.linear });
  tl.tween(grow, 1, { at: voice.on(5, 'watch') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(click, 1, { at: voice.on(5, 'click'), dur: 0.7, ease: ease.linear });
  tl.tween(clickL, 1, { at: voice.on(5, 'click'), dur: 0.4, ease: ease.enter });
  tl.tween(spin, 1, { at: voice.on(5, 'pause'), dur: 0.3, ease: ease.enter });
  tl.tween(spinA, 900, { at: voice.on(5, 'pause'), dur: 1.4, ease: ease.linear });
  tl.tween(err, 1, { at: voice.on(5, 'page') - 0.05, dur: 0.6, ease: ease.move });
  // the error holds until the line has been said, and a beat more, then shrinks back before the stamp
  const back = voice.at(6) - 0.25;
  tl.tween(grow, 0, { at: back, dur: 0.7, ease: ease.move });
  tl.tween(clickL, 0, { at: back, dur: 0.4, ease: ease.linear });
  tl.tween(cam, CAMERA_HOME, { at: back, dur: 1.2, ease: ease.move });

  // line 6: the old stamp
  const stamp = tl.channel('stamp', 0);
  const ink = tl.channel('ink', 0);
  const jira = tl.channel('jira', 0);
  tl.tween(jira, 1, { at: voice.on(6, 'Jira') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(stamp, 1, { at: voice.on(6, 'stamp') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(ink, 1, { at: voice.on(6, 'cannot') - 0.05, dur: 0.6, ease: ease.enter });

  // line 7: not here; the tape is the reproduction
  const crack = tl.channel('crack', 0);
  const glow = tl.channel('glow', 0);
  const same = tl.channel('same', 0);
  const bubbles = tl.channel('bubbles', 0);
  const burst = tl.channel('burst', 0);
  tl.tween(crack, 1, { at: voice.on(7, 'Not'), dur: 1.0, ease: ease.move });
  tl.tween(glow, 1, { at: voice.on(7, 'tape') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(play, 1, { at: voice.on(7, 'tape'), dur: 1.8, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(7, 'reproduction'), dur: 0.5, ease: ease.enter });
  tl.tween(bubbles, 1, { at: voice.on(7, 'Nobody') - 0.05, dur: 0.4, ease: ease.pop });
  tl.tween(burst, 1, { at: voice.on(7, 'tester'), dur: 0.6, ease: ease.enter });
  tl.tween(same, 0, { at: voice.end(7) + 0.15, dur: 0.4, ease: ease.linear });
  tl.tween(glow, 0, { at: voice.end(7) + 0.15, dur: 0.6, ease: ease.linear });

  // line 8: it says a page broke; you can just look
  const said = tl.channel('said', 0);
  const arrow = tl.channel('arrow', 0);
  const eye = tl.channel('eye', 0);
  tl.tween(said, 1, { at: voice.on(8, 'a') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(arrow, 1, { at: voice.on(8, 'trust') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(eye, 1, { at: voice.on(8, 'You') , dur: 0.7, ease: ease.enter });
  tl.tween(play, frac(BREAK), { at: voice.on(8, 'You'), dur: 1.0, ease: ease.move });
  const clear = voice.end(8) + 0.25;
  for (const ch of [said, arrow, eye]) tl.tween(ch, 0, { at: clear, dur: 0.6, ease: ease.linear });

  // line 9: bad news carries its own proof
  const tie = tl.channel('tie', 0);
  const proof = tl.channel('proof', 0);
  tl.tween(tie, 1, { at: voice.on(9, 'carrying') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(proof, 1, { at: voice.on(9, 'carrying'), dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 290, k: 1.04 }, { at: voice.at(9), dur: 3, ease: ease.move });

  return { tl, cam, life, list, confirmed, scale, rank, sort, open, steps, order, reveal, recLabel, red, play, brk, stepLabel, grow, click, clickL, spin, spinA, err, stamp, ink, jira, crack, glow, same, bubbles, burst, said, arrow, eye, tie, proof };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Shot({ x, y, lit, color }: { x: number; y: number; lit: number; color: string }) {
  return (
    <g>
      <rect x={x} y={y - 17} width={48} height={34} rx={5} fill="#202a3d" stroke={lit > 0.5 ? color : '#3b4862'} strokeWidth={2} />
      <rect x={x + 6} y={y - 11} width={36} height={5} rx={2.5} fill={BAR} />
      <rect x={x + 6} y={y - 1} width={24} height={4} rx={2} fill={BAR} opacity={0.7} />
      <rect x={x + 6} y={y + 7} width={30} height={4} rx={2} fill={BAR} opacity={0.6} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const list = s.get(scene.list);
  const confirmed = s.get(scene.confirmed);
  const scale = s.get(scene.scale);
  const rank = s.get(scene.rank);
  const sort = smooth(s.get(scene.sort));
  const open = smooth(s.get(scene.open));
  const steps = s.get(scene.steps);
  const reveal = s.get(scene.reveal);
  const play = s.get(scene.play);
  const grow = smooth(s.get(scene.grow));
  const crack = s.get(scene.crack);
  const stamp = s.get(scene.stamp);
  const tie = s.get(scene.tie);

  const playFrame = play < 0 ? -1 : (play * (TAPE.w - 16)) / ((TAPE.w - 16) / TAPE.n) - 0.5;
  const tickLit = play < 0 ? 0 : TICKS.filter((f) => f <= playFrame + 0.4).length;

  // the opened card's rectangle, grown out of the top slot
  const top = { x: LIST.x, y: LIST.y, w: LIST.w, h: LIST.h };
  const R = {
    x: lerp(top.x, CARD.x, open),
    y: lerp(top.y, CARD.y, open),
    w: lerp(top.w, CARD.w, open),
    h: lerp(top.h, CARD.h, open),
  };
  const sx = SCREEN.x;
  const sy = SCREEN.y;
  const fromX = fx(BREAK) - 30;
  const fromY = TAPE.y + 22;
  const scr = {
    x: lerp(fromX, sx, grow),
    y: lerp(fromY, sy, grow),
    s: lerp(0.15, SCREEN.s, grow),
  };
  const breathe = 0.5 + 0.5 * Math.sin(t * 2.4);

  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-sheet`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SHEET_TOP} />
          <stop offset="1" stopColor={SHEET} />
        </linearGradient>
        <linearGradient id={`${ID}-rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.09" />
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Camera {...s.get(scene.cam)}>
        {/* the list: the other two cards */}
        {BUGS.map((b, i) => {
          if (i === 1) return null;
          const slot = lerp(SLOT_BEFORE[i], SLOT_AFTER[i], sort);
          const a = clamp(list * 3 - i * 0.6) * (1 - open);
          if (a <= 0.01) return null;
          const y = LIST.y + slot * LIST.gap + open * 160;
          const sevC = SEV[b.sev].color;
          return (
            <g key={i} opacity={a} transform={`translate(${(1 - clamp(list * 3 - i * 0.6)) * -80},0)`}>
              <rect x={LIST.x} y={y} width={LIST.w} height={LIST.h} rx={16} fill={`url(#${ID}-sheet)`} stroke={EDGE} strokeWidth={2} />
              <rect x={LIST.x} y={y} width={10} height={LIST.h} rx={5} fill={rank > 0.01 ? sevC : '#475569'} opacity={0.4 + 0.6 * rank} />
              <Txt x={LIST.x + 40} y={y + 58} size={32} anchor="start" halo={false}>
                {b.title}
              </Txt>
              <CheckMark x={LIST.x + LIST.w - 50} y={y + 46} r={18} p={clamp(confirmed * 2 - i * 0.3)} />
              <circle cx={LIST.x + LIST.w - 110} cy={y + 46} r={11} fill={sevC} opacity={rank} />
            </g>
          );
        })}

        {/* the checkout card, which opens into the report */}
        {list > 0.01 && (() => {
          const slot = lerp(SLOT_BEFORE[1], SLOT_AFTER[1], sort);
          const y = lerp(LIST.y + slot * LIST.gap, R.y, open);
          const a = clamp(list * 3 - 0.6);
          const titleX = lerp(LIST.x + 40, CARD.x + 50, open);
          const titleY = lerp(y + 58, CARD.y + 62, open);
          const titleS = lerp(32, 38, open);
          return (
            <g opacity={a} transform={`translate(${(1 - a) * -80},0)`}>
              <rect x={R.x - 2} y={y - 2} width={R.w + 4} height={R.h + 4} rx={20} fill="#000" opacity={0.25 * open} transform="translate(0,10)" />
              <rect x={R.x} y={y} width={R.w} height={R.h} rx={lerp(16, 24, open)} fill={`url(#${ID}-sheet)`} stroke={tie > 0.95 ? MINT : EDGE} strokeOpacity={tie > 0.95 ? 0.7 : 1} strokeWidth={2} />
              <rect x={R.x} y={y} width={R.w} height={R.h} rx={lerp(16, 24, open)} fill={`url(#${ID}-rim)`} />
              <rect x={R.x} y={y} width={lerp(10, 12, open)} height={R.h} rx={5} fill={rank > 0.01 ? RED : '#475569'} opacity={0.4 + 0.6 * rank} />
              <text x={titleX} y={titleY} fontSize={titleS} fontWeight={700} fontFamily={UI} fill={INK}>
                Checkout errors
              </text>
              <CheckMark x={LIST.x + LIST.w - 50} y={y + 46} r={18} p={clamp(confirmed * 2 - 0.3)} opacity={1 - open} />
              {rank > 0.01 && (
                <g>
                  <circle cx={lerp(LIST.x + LIST.w - 92, CARD.x + 390, open)} cy={lerp(y + 42, CARD.y + 50, open)} r={0} />
                  <Chip
                    x={lerp(LIST.x + LIST.w - 92, CARD.x + 360, open)}
                    y={lerp(y + 46, CARD.y + 50, open)}
                    text="critical"
                    color={RED}
                    size={lerp(22, 26, open)}
                    anchor={open > 0.5 ? 'start' : 'end'}
                    opacity={rank}
                    filled={open > 0.5}
                    scale={1 + 0.06 * breathe * open}
                  />
                </g>
              )}
            </g>
          );
        })()}

        {/* list headings */}
        <Txt x={LIST.x} y={LIST.y - 34} size={30} anchor="start" opacity={confirmed * (1 - open)} color={MINT}>
          confirmed problems
        </Txt>
        <Txt x={LIST.x + LIST.w} y={LIST.y - 34} size={22} anchor="end" color={DIM} weight={500} opacity={list * (1 - open)}>
          an example
        </Txt>
        {scale > 0.01 && (
          <g opacity={scale} transform={`translate(${(1 - scale) * 60},0)`}>
            <Txt x={SCALE_X + 40} y={LIST.y + 4} size={26} color={INK}>
              grouped by severity
            </Txt>
            {SEV.map((v, i) => (
              <Chip key={v.name} x={SCALE_X + 40} y={LIST.y + 54 + i * 58} text={v.name} color={v.color} size={26} filled={i === 0 && rank > 0.5} />
            ))}
            <path d={`M${SCALE_X - 70} ${LIST.y + 40} L${SCALE_X - 70} ${LIST.y + 240}`} stroke={DIM} strokeWidth={3} markerEnd="" />
            <path d={`M${SCALE_X - 80} ${LIST.y + 226} L${SCALE_X - 70} ${LIST.y + 244} L${SCALE_X - 60} ${LIST.y + 226}`} fill="none" stroke={DIM} strokeWidth={3} />
          </g>
        )}

        {/* inside the report: the example label and the four steps */}
        <Txt x={CARD.x + 50} y={CARD.y + 100} size={22} anchor="start" color={DIM} weight={500} opacity={clamp(open * 2 - 1)}>
          an example
        </Txt>
        {STEPS.map((txt, i) => {
          const a = clamp(steps * 4.6 - i);
          if (a <= 0.01) return null;
          const y = STEP_Y(i);
          const hot = i === 3 && s.get(scene.brk) > 0.3;
          const lit = tickLit > i ? 1 : 0;
          return (
            <g key={i} opacity={a} transform={`translate(${(1 - a) * -30},0)`}>
              <Shot x={CARD.x + 50} y={y} lit={lit} color={hot ? RED : MINT} />
              <text x={CARD.x + 120} y={y + 10} fontSize={28} fontWeight={700} fontFamily={UI} fill={hot ? RED : INK}>
                <tspan fill={hot ? RED : lit ? MINT : DIM}>{i + 1}</tspan>
                <tspan dx={12}>{txt}</tspan>
              </text>
            </g>
          );
        })}
        {s.get(scene.order) > 0.01 && (
          <path
            d={`M${CARD.x + 36} ${STEP_Y(0)} L${CARD.x + 36} ${STEP_Y(3)}`}
            stroke={INK}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={`${s.get(scene.order)} 1`}
            strokeLinecap="round"
            opacity={0.8}
          />
        )}
        {s.get(scene.order) > 0.95 && (
          <path d={`M${CARD.x + 28} ${STEP_Y(3) - 12} L${CARD.x + 36} ${STEP_Y(3)} L${CARD.x + 44} ${STEP_Y(3) - 12}`} fill="none" stroke={INK} strokeWidth={3} opacity={0.8} />
        )}

        {/* the tape */}
        <Txt x={TAPE.x - 24} y={TAPE.y + TAPE.h / 2 + 10} size={28} anchor="end" color={MINT} opacity={s.get(scene.recLabel)}>
          recording
        </Txt>
        <Tape
          id={`${ID}-tape`}
          x={TAPE.x}
          y={TAPE.y}
          w={TAPE.w}
          h={TAPE.h}
          n={TAPE.n}
          reveal={reveal}
          ticks={TICKS}
          tickShow={TICKS.filter((f) => frac(f) < reveal + 0.02).length + 0.0001}
          tickLit={tickLit}
          redFrom={BREAK}
          redP={s.get(scene.red)}
          breakFrame={BREAK}
          breakP={s.get(scene.brk)}
          playhead={play >= 0 ? play : undefined}
          playOpacity={clamp((play + 0.05) * 20)}
          glow={s.get(scene.glow)}
        />
        <Txt x={fx(BREAK)} y={TAPE.y - 58} size={28} color={RED} opacity={s.get(scene.stepLabel)}>
          step 4: pay
        </Txt>

        {/* the moment, grown out of its frame */}
        {grow > 0.01 && (
          <CheckoutScreen
            x={scr.x}
            y={scr.y}
            scale={scr.s}
            opacity={clamp(grow * 3)}
            click={s.get(scene.click)}
            spin={s.get(scene.spin) * (1 - s.get(scene.err))}
            spinAngle={s.get(scene.spinA)}
            error={s.get(scene.err)}
          />
        )}
        {[
          { w: 'click', y: 214, a: s.get(scene.clickL) },
          { w: 'pause', y: 274, a: s.get(scene.clickL) * clamp(s.get(scene.spin) * 3) },
          { w: 'error', y: 334, a: s.get(scene.clickL) * clamp(s.get(scene.err) * 2) },
        ].map((l) => (
          <Txt key={l.w} x={SCREEN.x - 30} y={l.y} size={30} anchor="end" color={l.w === 'error' ? RED : INK} opacity={l.a}>
            {l.w}
          </Txt>
        ))}

        {/* the old stamp */}
        {stamp > 0.01 && crack < 0.99 && (
          <g opacity={clamp(stamp * 2) * (1 - crack)}>
            {(crack > 0.01 ? [-1, 1] : [0]).map((side) => (
              <g key={side} transform={`translate(${side * crack * 90},${crack * 50}) rotate(${side * crack * 10}, 760, 240)`}>
                <defs>
                  <clipPath id={`${ID}-half${side}`}>
                    <path d={side < 0 ? 'M0 0 L750 0 L780 230 L740 520 L0 520 Z' : 'M750 0 L1280 0 L1280 520 L740 520 L780 230 Z'} />
                  </clipPath>
                </defs>
                <g clipPath={side ? `url(#${ID}-half${side})` : undefined}>
                  <g transform={`translate(760,240) rotate(-8) scale(${lerp(1.4, 1, clamp(stamp))})`}>
                    <rect x={-280} y={-66} width={560} height={132} rx={14} fill="#0d1220" fillOpacity={0.85} stroke="#a3acbd" strokeWidth={5} strokeDasharray="18 10" />
                    <text x={0} y={17} fontSize={46} fontWeight={900} fontFamily={UI} textAnchor="middle" fill="#a3acbd" opacity={s.get(scene.ink)} letterSpacing={3}>
                      CANNOT REPRODUCE
                    </text>
                  </g>
                </g>
              </g>
            ))}
            <Txt x={840} y={340} size={26} color={DIM} anchor="start" opacity={1 - crack}>
              an old stamp
              <tspan fill={INK} fillOpacity={s.get(scene.jira)}>, still in Jira</tspan>
            </Txt>
          </g>
        )}
        <Txt x={860} y={330} size={30} color={MINT} opacity={s.get(scene.same)}>
          replays the same every time
        </Txt>
        {s.get(scene.bubbles) > 0.01 && (
          <g opacity={1 - s.get(scene.burst)}>
            <Bubble x={760} y={190} text="?" size={40} scale={s.get(scene.bubbles) * (1 + s.get(scene.burst) * 0.5)} tail="left" color={DIM} />
            <Bubble x={940} y={160} text="…?" size={40} scale={s.get(scene.bubbles) * (1 + s.get(scene.burst) * 0.5)} tail="right" color={DIM} />
          </g>
        )}

        {/* line 8: a claim, an arrow to the tape, an eye */}
        <Bubble x={730} y={170} text="a page broke" size={32} scale={s.get(scene.said)} opacity={clamp(s.get(scene.said) * 2)} tail="right" />
        {s.get(scene.arrow) > 0.01 && (
          <g opacity={clamp(s.get(scene.arrow) * 3)}>
            <path
              d={`M${790} ${214} C ${830} ${300}, ${940} ${310}, ${fx(BREAK) - 8} ${TAPE.y - 48}`}
              fill="none"
              stroke={INK}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${s.get(scene.arrow)} 1`}
            />
            {s.get(scene.arrow) > 0.95 && (
              <path d={`M${fx(BREAK) - 24} ${TAPE.y - 62} L${fx(BREAK) - 8} ${TAPE.y - 46} L${fx(BREAK) - 4} ${TAPE.y - 68}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            )}
          </g>
        )}
        <Eye x={fx(BREAK) + 10} y={232} w={130} open={s.get(scene.eye)} opacity={clamp(s.get(scene.eye) * 3)} />
        <Txt x={fx(BREAK) + 10} y={164} size={30} color={MINT} opacity={s.get(scene.eye)}>
          look at the tape
        </Txt>

        {/* line 9: the tape tied to the card */}
        {tie > 0.01 && (
          <g>
            <path
              d={`M${TAPE.x + 4} ${TAPE.y + TAPE.h - 14} C ${TAPE.x - 60} ${CARD.y + CARD.h + 10}, ${CARD.x + 10} ${CARD.y + CARD.h + 20}, ${CARD.x - 2} ${CARD.y + 380} S ${CARD.x - 8} ${CARD.y + 300}, ${CARD.x} ${CARD.y + 250}`}
              fill="none"
              stroke={MINT}
              strokeWidth={9}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={`${tie} 1`}
              opacity={0.9}
            />
            {tie > 0.9 && (
              <g transform={`translate(${CARD.x},${CARD.y + 250})`} opacity={clamp((tie - 0.9) * 10)}>
                <path d="M0 0 C -40 -30, -46 18, 0 0 C 40 -30, 46 18, 0 0" fill={MINT} fillOpacity={0.25} stroke={MINT} strokeWidth={5} />
                <circle r={7} fill={MINT} />
              </g>
            )}
          </g>
        )}
        <Txt x={860} y={250} size={32} color={MINT} opacity={s.get(scene.proof)}>
          every bug comes with its recording
        </Txt>
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;
