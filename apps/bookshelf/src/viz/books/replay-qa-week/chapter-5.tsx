// A Week With Replay QA, chapter 5: Monday's field a month on. Week by week the trails add up until the
// dark corners are the exception, every lit dot has a movie behind it, and an eye hangs over the map.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AddressBar,
  BAR,
  COLS,
  DIM,
  DOT_UV,
  EDGE,
  Eye,
  Field,
  FieldDefs,
  FilmIcon,
  Hand,
  INK,
  MINT,
  MONDAY_TRAILS,
  N_DOTS,
  ROWS,
  SHEET,
  TRAIL_A,
  Tape,
  TrailLine,
  Txt,
  UI,
  YouCard,
  clamp,
  dotAt,
  idx,
  lerp,
  lightTrail,
  smooth,
  trailPath,
  walk,
} from './cast';
import type { FieldView } from './cast';

const voice = voiceTrack(recording);
const ID = 'replay-qa-week-5';

// ---------------------------------------------------------------------------
// The map (an example): Monday's trails, four named ones, then week two's and week three's
// ---------------------------------------------------------------------------
/** corners that stay dark: no exploration reaches them in this example */
const dark = (i: number, j: number) =>
  (i <= 4 && j <= 3) || (i >= 21 && j <= 2) || (i >= 22 && j >= 6 && j <= 10) || (i <= 3 && j >= 11) || (i >= 11 && i <= 13 && j <= 1);
const SIGN = walk(101, 7, 2, 9, [1, 0.2], dark);
const SEARCH = walk(131, 16, 6, 8, [1, -0.6], dark);
const PAY = walk(151, 5, 12, 9, [1, 0.1], dark);
const BACK = [idx(15, 10), idx(16, 10), idx(17, 10), idx(18, 10), idx(17, 11), idx(16, 11), idx(15, 11), idx(16, 12), idx(17, 12), idx(18, 12), idx(19, 12)];
const NAMED = [
  { trail: SIGN, tag: 'sign in' },
  { trail: SEARCH, tag: 'search' },
  { trail: PAY, tag: 'pay' },
  { trail: BACK, tag: 'back button' },
];

function branches(seed: number, count: number, len: number, from: number[][]): number[][] {
  const out: number[][] = [];
  const pool = from.flat();
  for (let n = 0; n < count; n++) {
    const start = pool[(seed * 7 + n * 13) % pool.length];
    const ang = ((seed + n * 2.399) % (Math.PI * 2));
    const tr = walk(seed + n * 17, start % COLS, Math.floor(start / COLS), len, [Math.cos(ang), Math.sin(ang)], dark);
    out.push(tr);
    pool.push(...tr);
  }
  return out;
}
const BASE = [...MONDAY_TRAILS, SIGN, SEARCH, PAY, BACK];
const WEEK2 = branches(211, 6, 9, BASE);
const WEEK3 = branches(307, 26, 9, [...BASE, ...WEEK2]);
const ALL = [...BASE, ...WEEK2, ...WEEK3];
/** the one dot looked at closely, and the trail it is on */
const NOTE_TRAIL = SIGN;
const NOTE_DOT = SIGN[4];
const OPEN_TRAIL = TRAIL_A;

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const CAL = { x: 472, y: 50, tw: 76, th: 46, gap: 10 };
const YOU = { x: 52, y: 44 };
const AG = { x: 1008, y: 44, w: 220, h: 104 };
const SHIP = { x: 1080, y: 250 };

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

  // line 0: a month in; you work, it walks
  const field = tl.channel('field', 0);
  const cal = tl.channel('cal', 0);
  const week = tl.channel('week', 4);
  const monthL = tl.channel('monthL', 0);
  const you = tl.channel('you', 0);
  const agent = tl.channel('agent', 0);
  tl.tween(field, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(cal, 1, { at: voice.on(0, 'month') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(monthL, 1, { at: voice.on(0, 'month') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(you, 1, { at: voice.on(0, 'You') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(0, 'It') - 0.1, dur: 0.6, ease: ease.enter });

  // line 1: every day a few more paths: sign in, search, pay, the back button dance
  const adds = tl.channel('adds', 0);
  const named = NAMED.map((_, i) => tl.channel(`named${i}`, -1));
  const tags = NAMED.map((_, i) => tl.channel(`tag${i}`, 0));
  tl.tween(monthL, 0, { at: voice.at(1) - 0.1, dur: 0.4, ease: ease.linear });
  tl.tween(adds, 1, { at: voice.on(1, 'Every'), dur: 0.5, ease: ease.enter });
  const words = ['Signing', 'Searching', 'Paying', 'back'];
  words.forEach((w, i) => {
    const at = voice.on(1, w) - 0.1;
    tl.tween(named[i], NAMED[i].trail.length - 1, { at: at - 0.6, dur: 1.0, ease: ease.draw });
    tl.tween(tags[i], 1, { at, dur: 0.45, ease: ease.pop });
  });
  for (const ch of tags) tl.tween(ch, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(adds, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.linear });

  // line 2: new explorations don't throw a learned path away; what it saved as a journey, it walks again, on a fresh movie
  const solid = tl.channel('solid', 0);
  const journey = tl.channel('journey', 0);
  const oldFilm = tl.channel('oldFilm', 0);
  const again = tl.channel('again', 0);
  const newFilm = tl.channel('newFilm', 0);
  const fresh = tl.channel('fresh', 0);
  tl.tween(solid, 1, { at: voice.on(2, 'path') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(journey, 1, { at: voice.on(2, 'path') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(oldFilm, 1, { at: voice.on(2, 'saved'), dur: 0.5, ease: ease.pop });
  tl.tween(again, 1, { at: voice.on(2, 'walk'), dur: 1.4, ease: ease.linear });
  tl.tween(newFilm, 1, { at: voice.on(2, 'fresh') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(fresh, 1, { at: voice.on(2, 'fresh') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(journey, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(fresh, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(oldFilm, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(newFilm, 0, { at: voice.end(2) + 0.3, dur: 0.5, ease: ease.linear });

  // line 3: the map never resets; week two
  const stay = tl.channel('stay', 0);
  const stayL = tl.channel('stayL', 0);
  const w2 = tl.channel('w2', 0);
  const w2L = tl.channel('w2L', 0);
  tl.set(week, 1, 0);
  tl.tween(stay, 1, { at: voice.on(3, 'never'), dur: 1.0, ease: ease.linear });
  tl.tween(stayL, 1, { at: voice.on(3, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(w2, 1, { at: voice.on(3, 'compounds') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(w2L, 1, { at: voice.on(3, 'compounds'), dur: 0.5, ease: ease.enter });
  tl.tween(week, 2, { at: voice.on(3, 'Week'), dur: 0.5, ease: ease.move });
  for (const ch of [stayL, w2L]) tl.tween(ch, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.linear });

  // line 4: week three; the dark corners are the exception
  const w3 = tl.channel('w3', 0);
  const exL = tl.channel('exL', 0);
  const yoursL = tl.channel('yoursL', 0);
  tl.tween(exL, 1, { at: voice.on(4, 'example') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(week, 3, { at: voice.on(4, 'week'), dur: 0.5, ease: ease.move });
  tl.tween(w3, 1, { at: voice.on(4, 'week') + 0.2, dur: 2.6, ease: ease.linear });
  tl.tween(yoursL, 1, { at: voice.on(4, 'Yours') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(exL, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(yoursL, 0, { at: voice.end(4) + 0.3, dur: 0.5, ease: ease.linear });

  // line 5: one honest note, about one lit dot
  const at5 = voice.on(5, 'One');
  const noteAt = dotAt(NOTE_DOT, { cx: 640, cy: 420, k: 0.96, yaw: lerp(0.13, -0.11, (at5 + 1) / D) });
  tl.tween(cam, { x: noteAt.x + 160, y: noteAt.y + 40, k: 1.7 }, { at: at5 - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6) - 0.1, dur: 1.4, ease: ease.move });
  const caution = tl.channel('caution', 0);
  const doubt = tl.channel('doubt', 0);
  const worked = tl.channel('worked', 0);
  const its = tl.channel('its', 0);
  tl.tween(caution, 1, { at: voice.on(5, 'One'), dur: 0.5, ease: ease.pop });
  tl.tween(doubt, 1, { at: voice.on(5, "doesn't"), dur: 0.6, ease: ease.enter });
  tl.tween(worked, 1, { at: voice.on(5, 'last'), dur: 0.6, ease: ease.enter });
  tl.tween(its, 1, { at: voice.on(5, 'movie') - 0.1, dur: 0.8, ease: ease.move });
  for (const ch of [caution, doubt, worked, its]) tl.tween(ch, 0, { at: voice.end(5) + 0.25, dur: 0.6, ease: ease.linear });

  // line 6: Friday afternoon; ship?
  const friday = tl.channel('friday', 0);
  const ship = tl.channel('ship', 0);
  const shake = tl.channel('shake', 0);
  tl.tween(week, 4, { at: voice.on(6, 'Friday') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(friday, 1, { at: voice.on(6, 'Friday') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(ship, 1, { at: voice.on(6, 'about'), dur: 0.6, ease: ease.enter });
  tl.tween(shake, 1, { at: voice.on(6, 'little'), dur: 1.0, ease: ease.linear });
  for (const ch of [friday, ship]) tl.tween(ch, 0, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.linear });

  // line 7: behind every lit dot, a movie you could open
  const rings = tl.channel('rings', 0);
  const icons = tl.channel('icons', 0);
  const open = tl.channel('open', 0);
  const play = tl.channel('play', 0);
  const glow = tl.channel('glow', 0);
  tl.tween(rings, 1, { at: voice.on(7, 'behind'), dur: 1.8, ease: ease.linear });
  tl.tween(icons, 1, { at: voice.on(7, 'behind'), dur: 1.4, ease: ease.linear });
  tl.tween(open, 1, { at: voice.on(7, 'movie') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(play, 1, { at: voice.on(7, 'movie') + 0.3, dur: 2.2, ease: ease.linear });
  tl.tween(open, 0, { at: voice.on(7, 'never'), dur: 0.7, ease: ease.move });
  tl.tween(glow, 1, { at: voice.on(7, 'Knowing'), dur: 1.2, ease: ease.move });

  // line 8: a month ago, a link
  const link = tl.channel('link', 0);
  const pulse = tl.channel('pulse', 0);
  const answers = tl.channel('answers', 0);
  for (const ch of [cal, you, agent]) tl.tween(ch, 0, { at: voice.at(8) - 0.3, dur: 0.5, ease: ease.linear });
  tl.tween(link, 1, { at: voice.on(8, 'month') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pulse, 1, { at: voice.on(8, 'paste'), dur: 0.7, ease: ease.linear });
  tl.tween(answers, 1, { at: voice.on(8, 'link'), dur: 0.5, ease: ease.enter });
  tl.tween(link, 0, { at: voice.end(8) + 0.25, dur: 0.5, ease: ease.linear });
  tl.tween(answers, 0, { at: voice.end(8) + 0.25, dur: 0.5, ease: ease.linear });

  // line 9: not a tester; a witness
  const tester = tl.channel('tester', 0);
  const witness = tl.channel('witness', 0);
  const witnessL = tl.channel('witnessL', 0);
  tl.tween(tester, 1, { at: voice.on(9, "didn't") - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tester, 0, { at: voice.after(9, 'tester') + 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(witness, 1, { at: voice.on(9, 'hired') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(witnessL, 1, { at: voice.on(9, 'witness'), dur: 0.6, ease: ease.enter });

  // the camera
  tl.tween(cam, { x: 640, y: 372, k: 1.02 }, { at: voice.at(1), dur: 3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(4) - 0.5, dur: 1.5, ease: ease.move });

  return { tl, cam, life, field, cal, week, monthL, you, agent, adds, named, tags, solid, journey, oldFilm, again, newFilm, fresh, stay, stayL, w2, w2L, w3, exL, yoursL, caution, doubt, worked, its, friday, ship, shake, rings, icons, open, play, glow, link, pulse, answers, tester, witness, witnessL };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function AgentCard({ t, opacity }: { t: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const spots = [0, 1, 2, 3];
  const ph = (t * 1.3) % 4;
  const at = Math.floor(ph);
  const f = smooth(ph % 1);
  const x0 = AG.x + 30 + at * 44;
  const x1 = AG.x + 30 + ((at + 1) % 4) * 44;
  const hx = at === 3 ? lerp(x0, AG.x + 30, f) : lerp(x0, x1, f);
  const hy = AG.y + 72 - Math.sin(f * Math.PI) * 16;
  return (
    <g opacity={opacity}>
      <rect x={AG.x} y={AG.y} width={AG.w} height={AG.h} rx={18} fill={SHEET} stroke={EDGE} strokeWidth={2} />
      <text x={AG.x + 20} y={AG.y + 40} fontSize={30} fontWeight={700} fontFamily={UI} fill={AMBER}>
        agent
      </text>
      {spots.map((i) => (
        <circle key={i} cx={AG.x + 30 + i * 44} cy={AG.y + 78} r={5} fill={i < at + (f > 0.5 ? 1 : 0) ? MINT : BAR} />
      ))}
      <circle cx={hx} cy={hy} r={9} fill={AMBER} />
      <circle cx={hx} cy={hy} r={15} fill="none" stroke={AMBER} strokeWidth={2} opacity={0.6} />
    </g>
  );
}

/** A plain person, drawn faint: the tester nobody hired. */
function Tester({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} fill="none" stroke={DIM} strokeWidth={4} strokeDasharray="8 6">
      <circle cx={x} cy={y - 40} r={24} />
      <path d={`M${x - 46} ${y + 50} Q${x - 46} ${y - 6} ${x} ${y - 6} Q${x + 46} ${y - 6} ${x + 46} ${y + 50}`} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const D = voice.duration;
  const view: FieldView = { cx: 640, cy: 420, k: 0.96, yaw: lerp(0.13, -0.11, t / D) };
  const camS = s.get(scene.cam);
  const solid = s.get(scene.solid);

  // light
  const lit = new Float32Array(N_DOTS);
  for (const tr of MONDAY_TRAILS) lightTrail(lit, tr, tr.length - 1);
  const namedP = scene.named.map((ch) => s.get(ch));
  NAMED.forEach((n, i) => lightTrail(lit, n.trail, namedP[i]));
  const w2 = s.get(scene.w2);
  const w3 = s.get(scene.w3);
  const prog = (u: number, len: number) => (u <= 0 ? -1 : clamp(u) * (len - 1));
  const w2P = WEEK2.map((tr, i) => prog(w2 * (WEEK2.length + 2) - i, tr.length));
  const w3P = WEEK3.map((tr, i) => prog(w3 * 1.6 - (i / WEEK3.length) * 0.6, tr.length));
  WEEK2.forEach((tr, i) => lightTrail(lit, tr, w2P[i]));
  WEEK3.forEach((tr, i) => lightTrail(lit, tr, w3P[i]));

  // the camera, for overlays drawn at screen size
  const toScreen = (p: { x: number; y: number }) => ({ x: 640 + (p.x - camS.x) * camS.k, y: 360 + (p.y - camS.y) * camS.k });
  const stay = s.get(scene.stay);
  const stayPulse = stay > 0 && stay < 1 ? Math.sin(stay * Math.PI) : 0;
  const again = s.get(scene.again);
  const rings = s.get(scene.rings);
  const icons = s.get(scene.icons);
  const glow = s.get(scene.glow);
  const open = s.get(scene.open);
  const witness = s.get(scene.witness);

  const week = s.get(scene.week);
  const tileX = (i: number) => CAL.x + i * (CAL.tw + CAL.gap);
  const note = dotAt(NOTE_DOT, view);
  const noteS = toScreen(note);
  const openEnd = dotAt(OPEN_TRAIL[OPEN_TRAIL.length - 1], view);
  const trailW = 1 + 0.35 * solid;

  return (
    <g>
      <FieldDefs id={ID} />
      <Camera {...camS}>
        <ellipse cx={640} cy={432} rx={560} ry={200} fill={`url(#${ID}-floor)`} opacity={0.5} />
        <Field id={ID} view={view} bright={1} lit={lit} />
        {MONDAY_TRAILS.map((tr, i) => (
          <TrailLine key={`m${i}`} d={trailPath(tr, tr.length - 1, view)} width={trailW} opacity={0.75 + 0.25 * stayPulse} />
        ))}
        {NAMED.map((n, i) => (
          <TrailLine key={`n${i}`} d={trailPath(n.trail, namedP[i], view)} width={trailW} />
        ))}
        {WEEK2.map((tr, i) => (
          <TrailLine key={`w2${i}`} d={trailPath(tr, w2P[i], view)} width={trailW} opacity={0.85} />
        ))}
        {WEEK3.map((tr, i) => (
          <TrailLine key={`w3${i}`} d={trailPath(tr, w3P[i], view)} width={trailW} opacity={0.8} />
        ))}
        {/* last week's path, walked again */}
        {again > 0 && again < 1 && (() => {
          const p = again * (NOTE_TRAIL.length - 1);
          const head = trailPath(NOTE_TRAIL, p, view);
          return <path d={head} fill="none" stroke="#ecfdf5" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />;
        })()}
        {/* rings behind every lit dot */}
        {rings > 0 && rings < 1 &&
          Array.from({ length: N_DOTS }, (_, k) => {
            if (lit[k] < 0.5) return null;
            const p = dotAt(k, view);
            const u = clamp(rings * 1.6 - (DOT_UV[k].u / COLS) * 0.6);
            if (u <= 0 || u >= 1) return null;
            return <circle key={`r${k}`} cx={p.x} cy={p.y} r={5 + 16 * u * p.s} fill="none" stroke={MINT_RING} strokeWidth={2} opacity={1 - u} />;
          })}
        {/* a movie at the end of every trail */}
        {icons > 0.01 &&
          ALL.map((tr, i) => {
            const u = clamp(icons * 1.5 - (i / ALL.length) * 0.5);
            if (u <= 0) return null;
            const e = dotAt(tr[tr.length - 1], view);
            return <FilmIcon key={`f${i}`} x={e.x} y={e.y - 22} s={(0.72 + 0.12 * glow * (0.5 + 0.5 * Math.sin(t * 3 + i))) * u} opacity={clamp(u * 2) * (0.85 + 0.15 * glow)} />;
          })}
        {open > 0.01 && (
          <Tape id={`${ID}-open`} x={openEnd.x - 150} y={openEnd.y - 130} w={300} h={70} n={6} reveal={open} playhead={0.08 + 0.84 * s.get(scene.play)} playOpacity={clamp(open * 2 - 1)} />
        )}
      </Camera>

      {/* overlays at screen size */}
      {/* the calendar */}
      {s.get(scene.cal) > 0.01 && (
        <g opacity={s.get(scene.cal)} transform={`translate(0,${(1 - s.get(scene.cal)) * -20})`}>
          <Txt x={CAL.x - 16} y={CAL.y + 32} size={26} anchor="end" color={DIM} weight={600}>
            week
          </Txt>
          {[0, 1, 2, 3].map((i) => {
            const on = clamp(1 - Math.abs(week - (i + 1)));
            return (
              <g key={i}>
                <rect x={tileX(i)} y={CAL.y} width={CAL.tw} height={CAL.th} rx={10} fill={on > 0.5 ? MINT : SHEET} fillOpacity={on > 0.5 ? 0.2 + 0.7 * on : 1} stroke={on > 0.2 ? MINT : EDGE} strokeWidth={2} />
                <text x={tileX(i) + CAL.tw / 2} y={CAL.y + 32} fontSize={24} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={on > 0.5 ? '#0b1020' : INK}>
                  {i + 1}
                </text>
              </g>
            );
          })}
        </g>
      )}
      <Txt x={640} y={CAL.y + 88} size={28} opacity={s.get(scene.monthL)}>
        a month in
      </Txt>
      <Txt x={640} y={CAL.y + 88} size={28} color={MINT} opacity={s.get(scene.adds)}>
        each exploration adds paths
      </Txt>
      <Txt x={640} y={CAL.y + 88} size={28} color={MINT} opacity={s.get(scene.stayL)}>
        week one's trails stay
      </Txt>
      <Txt x={640} y={CAL.y + 128} size={28} color={MINT} opacity={s.get(scene.w2L)}>
        explorations add to the map
      </Txt>
      {s.get(scene.exL) > 0.01 && (
        <g opacity={s.get(scene.exL)}>
          <Txt x={640} y={CAL.y + 88} size={28}>
            an example map
          </Txt>
          <Txt x={640} y={CAL.y + 124} size={24} color={DIM} weight={500} opacity={s.get(scene.yoursL)}>
            yours depends on how many explorations
          </Txt>
        </g>
      )}
      {/* corner cards */}
      <YouCard x={YOU.x} y={YOU.y} t={t} opacity={s.get(scene.you)} />
      <Txt x={YOU.x + 110} y={YOU.y + 140} size={24} opacity={s.get(scene.you)}>
        your work
      </Txt>
      <AgentCard t={t} opacity={s.get(scene.agent)} />
      <Txt x={AG.x + AG.w / 2} y={AG.y + 140} size={24} color={AMBER} opacity={s.get(scene.agent)}>
        walking
      </Txt>

      {/* line 1's tags */}
      {NAMED.map((n, i) => {
        const a = s.get(scene.tags[i]);
        if (a <= 0.01) return null;
        const e = toScreen(dotAt(n.trail[n.trail.length - 1], view));
        return (
          <g key={n.tag} opacity={a}>
            <circle cx={e.x} cy={e.y} r={12} fill="none" stroke={INK} strokeWidth={2.5} />
            <Txt x={e.x} y={e.y - 24 - (1 - a) * 10} size={28}>
              {n.tag}
            </Txt>
          </g>
        );
      })}
      {/* line 2: saved as a journey; a new movie each walk */}
      {(() => {
        const e = toScreen(dotAt(NOTE_TRAIL[NOTE_TRAIL.length - 1], view));
        return (
          <g>
            <Txt x={e.x} y={e.y + 44} size={28} color={MINT} opacity={s.get(scene.journey)}>
              saved as a journey
            </Txt>
            <FilmIcon x={e.x - 22} y={e.y - 30} s={1.1 * s.get(scene.oldFilm)} opacity={s.get(scene.oldFilm) * 0.6} color={DIM} />
            <FilmIcon x={e.x + 22} y={e.y - 30} s={1.1 * s.get(scene.newFilm)} opacity={s.get(scene.newFilm)} />
            <Txt x={e.x} y={e.y - 62} size={28} color={MINT} opacity={s.get(scene.fresh)}>
              a new movie each walk
            </Txt>
          </g>
        );
      })()}

      {/* line 5: one honest note */}
      {s.get(scene.caution) > 0.01 && (
        <g opacity={s.get(scene.caution)}>
          <defs>
            <radialGradient id={`${ID}-vig`} cx={noteS.x / 1280} cy={noteS.y / 720} r="0.75" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="#02040c" stopOpacity="0" />
              <stop offset="0.12" stopColor="#02040c" stopOpacity="0.35" />
              <stop offset="0.5" stopColor="#02040c" stopOpacity="0.78" />
            </radialGradient>
          </defs>
          <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vig)`} />
        </g>
      )}
      {s.get(scene.caution) > 0.01 && (
        <g>
          <circle cx={noteS.x} cy={noteS.y} r={30} fill="none" stroke={INK} strokeWidth={3} opacity={s.get(scene.caution)} />
          <g transform={`translate(${noteS.x - 60},${noteS.y - 60}) scale(${0.8 + 0.2 * s.get(scene.caution)})`} opacity={clamp(s.get(scene.caution) * 2)}>
            <path d="M0 -22 L22 16 L-22 16 Z" fill="#0b1020" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <text y={11} fontSize={24} fontWeight={900} fontFamily={UI} textAnchor="middle" fill={INK}>
              !
            </text>
          </g>
        </g>
      )}
      {s.get(scene.doubt) > 0.01 && (
        <g opacity={s.get(scene.doubt) * (1 - 0.6 * s.get(scene.worked)) * (0.75 + 0.25 * Math.sin(t * 9))}>
          <path d={`M${noteS.x + 6} ${noteS.y - 26} L${noteS.x - 4} ${noteS.y - 8} L${noteS.x + 8} ${noteS.y + 4} L${noteS.x - 2} ${noteS.y + 24}`} fill="none" stroke={DIM} strokeWidth={3} />
          <Txt x={noteS.x + 44} y={noteS.y - 30} size={40} color={DIM} weight={800}>
            ?
          </Txt>
        </g>
      )}
      <Txt x={noteS.x + 60} y={noteS.y + 10} size={28} anchor="start" opacity={s.get(scene.doubt)}>
        not a promise nothing can break
      </Txt>
      <Txt x={noteS.x + 60} y={noteS.y - 34} size={30} anchor="start" color={MINT} opacity={s.get(scene.worked)}>
        lit = the last walk worked
      </Txt>
      {s.get(scene.its) > 0.01 && (
        <g>
          <Tape id={`${ID}-its`} x={noteS.x - 30} y={noteS.y + 44} w={300} h={70} n={6} reveal={s.get(scene.its)} playhead={0.1 + 0.8 * clamp((t - 50) / 2)} playOpacity={s.get(scene.its)} />
          <Txt x={noteS.x + 290} y={noteS.y + 90} size={28} anchor="start" color={MINT} opacity={s.get(scene.its)}>
            its movie
          </Txt>
        </g>
      )}

      {/* line 6: Friday afternoon; ship? */}
      {s.get(scene.friday) > 0.01 && (
        <g opacity={s.get(scene.friday)}>
          <rect x={tileX(3) - 70} y={CAL.y + 58} width={CAL.tw + 140} height={40} rx={10} fill={SHEET} stroke={INK} strokeWidth={2} />
          <text x={tileX(3) + CAL.tw / 2} y={CAL.y + 86} fontSize={24} fontWeight={700} fontFamily={UI} textAnchor="middle" fill={INK}>
            Friday afternoon
          </text>
        </g>
      )}
      {s.get(scene.ship) > 0.01 && (() => {
        const sh = s.get(scene.shake);
        const jig = sh > 0 && sh < 1 ? Math.sin(sh * 40) * 5 * (1 - sh * 0.5) : 0;
        return (
          <g opacity={s.get(scene.ship)}>
            <rect x={SHIP.x - 80} y={SHIP.y - 30} width={160} height={60} rx={14} fill={MINT} opacity={0.18} />
            <rect x={SHIP.x - 74} y={SHIP.y - 26} width={148} height={52} rx={12} fill="#0d1220" stroke={MINT} strokeWidth={3} />
            <text x={SHIP.x} y={SHIP.y + 10} fontSize={30} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={MINT}>
              ship?
            </text>
            <Hand x={SHIP.x + 30 + jig} y={SHIP.y + 70 - 10 * s.get(scene.ship)} s={1.1} />
          </g>
        );
      })()}

      {/* line 7 */}
      {open > 0.01 && (() => {
        const e = toScreen(openEnd);
        return (
          <Txt x={e.x} y={e.y - 150} size={28} color={MINT} opacity={open}>
            a movie you could open
          </Txt>
        );
      })()}

      {/* line 8: the link */}
      <AddressBar x={420} y={56} w={440} h={56} text="shop.example.com" typed={1} enter={s.get(scene.pulse)} opacity={s.get(scene.link)} size={28} />
      <Txt x={640} y={152} size={26} opacity={s.get(scene.answers)}>
        and a few answers
      </Txt>

      {/* line 9: the witness */}
      <Tester x={640} y={130} opacity={s.get(scene.tester) * 0.8} />
      <Eye x={640} y={112} w={lerp(140, 190, witness)} open={witness} opacity={witness} color={MINT} />
      <Txt x={640} y={196} size={32} color={MINT} opacity={s.get(scene.witnessL)}>
        a witness: every walk on record
      </Txt>
    </g>
  );
}

const MINT_RING = '#a7f3d0';

export const vizScene = () => scene;
