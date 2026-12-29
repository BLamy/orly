// ORLY Loop, chapter 1: one big Issue card fills in as a form, turns into an issue, passes the gate, and a run answers it.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  BAD,
  Book,
  Cross,
  DIM,
  GOOD,
  Gate,
  Glow,
  Human,
  INK,
  IssueCard,
  PAPER_INK,
  Person,
  Pill,
  SLATE_HI,
  Sheet,
  Snake,
  StationRing,
  Strike,
  T,
  TEAL,
  TEAL_GLOW,
  TEAL_HI,
  clamp01,
  lerp,
  pillWidth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'the-orly-loop-1';

// ───────── geometry ─────────
const CARD_W = 440;
const CARD_H = 478;
/** card position before and after it steps aside for the gate */
const POS_A = { x: 420, y: 44, s: 1 };
const POS_B = { x: 70, y: 80, s: 0.85 };
const ROW_Y0 = 76;
const ROW_P = 48;
const ROW_H = 38;
const SUBMIT = { y: 418, h: 44 };

interface Row {
  label?: string;
  value?: string;
}
// The real form's seven fields; only three are written out, the others are plain grey bars.
const ROWS: Row[] = [
  { label: 'Repo or source', value: 'acme/queue' },
  { label: 'What to explain', value: 'retries' },
  { value: 'Try Again' },
  {},
  { label: 'Cover animal', value: 'snake' },
  {},
  {},
];

const GATE_X = 650;
const COL_X = 548;
const PASS_X = 760;
const BADGE_Y = [175, 250, 325, 400];
const BADGE_NAMES = ['Owner', 'Member', 'Collaborator'];

const RUN = { x: 730, y: 170, w: 450, h: 250 };
const RUN_ROW = (i: number) => RUN.y + 62 + i * 96;

/** where a point in card space lands on the stage once the card sits at POS_B */
const cardB = (cx: number, cy: number) => ({ x: POS_B.x + cx * POS_B.s, y: POS_B.y + cy * POS_B.s });
const BUBBLE = { x0: 88, x1: 424, y0: 304, y1: 372 };

const typed = (text: string, u: number) => text.slice(0, Math.round(text.length * clamp01(u)));

// ───────── timeline ─────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the blank card, the crossed-out file, the form's rows, the submit button
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0, dur: 1.0, ease: ease.enter });
  const file = tl.channel('file', 0);
  tl.tween(file, 1, { at: 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(file, 0, { at: voice.at(1) - 0.2, dur: 0.5, ease: ease.move });
  const fileX = tl.channel('fileX', 0);
  tl.tween(fileX, 1, { at: voice.on(0, 'edits'), dur: 0.5, ease: ease.draw });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(0, 'form'), dur: 0.5, ease: ease.linear });
  const rows = tl.channel('rows', 0);
  tl.tween(rows, 1, { at: voice.on(0, 'few') - 0.1, dur: 0.9, ease: ease.linear });
  const submit = tl.channel('submit', 0);
  tl.tween(submit, 1, { at: voice.on(0, 'submit'), dur: 0.5, ease: ease.pop });

  // line 1: example values type themselves in
  const tRepo = tl.channel('tRepo', 0);
  tl.tween(tRepo, 1, { at: voice.on(1, 'repo'), dur: 0.7, ease: ease.linear });
  const tExpl = tl.channel('tExpl', 0);
  tl.tween(tExpl, 1, { at: voice.on(1, 'explain'), dur: 0.5, ease: ease.linear });
  const tTitle = tl.channel('tTitle', 0);
  tl.tween(tTitle, 1, { at: voice.on(1, 'title'), dur: 0.6, ease: ease.linear });
  const tAnimal = tl.channel('tAnimal', 0);
  tl.tween(tAnimal, 1, { at: voice.on(1, 'animal'), dur: 0.45, ease: ease.linear });
  const animalLabel = tl.channel('animalLabel', 0);
  tl.tween(animalLabel, 1, { at: voice.on(1, 'cover animal'), dur: 0.4, ease: ease.enter });
  const snake = tl.channel('snake', 0);
  tl.tween(snake, 1, { at: voice.on(1, 'animal') + 0.2, dur: 0.6, ease: ease.pop });
  const model = tl.channel('model', 0);
  tl.tween(model, 1, { at: voice.on(1, 'last field'), dur: 0.6, ease: ease.enter });
  const tPlan = tl.channel('tPlan', 0);
  tl.tween(tPlan, 1, { at: voice.on(1, 'one plans'), dur: 0.5, ease: ease.linear });
  const tAnim = tl.channel('tAnim', 0);
  tl.tween(tAnim, 1, { at: voice.on(1, 'another'), dur: 0.6, ease: ease.linear });
  const example = tl.channel('example', 0);
  tl.tween(example, 1, { at: voice.on(1, 'repo'), dur: 0.5, ease: ease.enter });

  // line 2: submit, flip into an issue, the label, no human edits
  const press = tl.channel('press', 0);
  tl.tween(press, 1, { at: voice.on(2, 'submit') - 0.05, dur: 0.18, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(2, 'submit') + 0.25, dur: 0.35, ease: ease.move });
  const flip = tl.channel('flip', 0);
  tl.tween(flip, 1, { at: voice.on(2, 'becomes') - 0.3, dur: 0.9, ease: ease.move });
  const pill = tl.channel('pill', 0);
  tl.tween(pill, 1, { at: voice.on(2, 'label'), dur: 0.45, ease: ease.enter });
  const human = tl.channel('human', 0);
  tl.tween(human, 1, { at: voice.on(2, 'no human'), dur: 0.5, ease: ease.pop });
  tl.tween(human, 0, { at: voice.at(3) - 0.15, dur: 0.5, ease: ease.move });
  const humanX = tl.channel('humanX', 0);
  tl.tween(humanX, 1, { at: voice.on(2, 'edits'), dur: 0.45, ease: ease.pop });

  // line 3: the card steps aside, the gate, who may start a run
  const phase = tl.channel('phase', 0);
  tl.tween(phase, 1, { at: voice.on(3, 'anyone') - 0.1, dur: 1.0, ease: ease.move });
  const gate = tl.channel('gate', 0);
  tl.tween(gate, 1, { at: voice.on(3, 'anyone'), dur: 0.7, ease: ease.enter });
  const badges = tl.channel('badges', 0);
  tl.tween(badges, 1, { at: voice.on(3, 'anyone') + 0.3, dur: 0.7, ease: ease.enter });
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: voice.on(3, 'owner') - 0.1, dur: 0.75, ease: ease.move });
  tl.tween(walk, 2, { at: voice.on(3, 'member') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(walk, 3, { at: voice.on(3, 'collaborator') - 0.05, dur: 0.75, ease: ease.move });
  const tryGo = tl.channel('tryGo', 0);
  tl.tween(tryGo, 1, { at: voice.on(3, 'start a run'), dur: 0.35, ease: ease.move });
  tl.tween(tryGo, 0, { at: voice.on(3, 'start a run') + 0.45, dur: 0.5, ease: ease.move });
  const stop = tl.channel('stop', 0);
  tl.tween(stop, 1, { at: voice.on(3, 'start a run') + 0.25, dur: 0.3, ease: ease.enter });
  const scan = tl.channel('scan', 0);
  tl.tween(scan, 1, { at: voice.on(3, 'read'), dur: 1.4, ease: ease.move });
  const note = tl.channel('note', 0);
  tl.tween(note, 1, { at: voice.on(3, 'not as commands'), dur: 0.5, ease: ease.enter });
  tl.tween(note, 0, { at: voice.end(3) + 1.6, dur: 0.5, ease: ease.move });
  const passedOut = tl.channel('passedOut', 0);
  tl.tween(passedOut, 1, { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });

  // line 4: the stranger's issue waits; the build label is the approval
  const park = tl.channel('park', 0);
  tl.tween(park, 1, { at: voice.on(4, 'stranger'), dur: 0.9, ease: ease.move });
  const waiting = tl.channel('waiting', 0);
  tl.tween(waiting, 1, { at: voice.on(4, 'waits'), dur: 0.4, ease: ease.enter });
  tl.tween(waiting, 0, { at: voice.on(4, 'build') + 0.5, dur: 0.4, ease: ease.move });
  const human4 = tl.channel('human4', 0);
  tl.tween(human4, 1, { at: voice.on(4, 'someone'), dur: 0.5, ease: ease.pop });
  tl.tween(human4, 0, { at: voice.end(4) + 0.4, dur: 0.5, ease: ease.move });
  const access = tl.channel('access', 0);
  tl.tween(access, 1, { at: voice.on(4, 'label issues'), dur: 0.5, ease: ease.enter });
  tl.tween(access, 0, { at: voice.end(4) + 0.4, dur: 0.5, ease: ease.move });
  const buildPill = tl.channel('buildPill', 0);
  tl.tween(buildPill, 1, { at: voice.on(4, 'small label'), dur: 0.45, ease: ease.pop });
  const press4 = tl.channel('press4', 0);
  tl.tween(press4, 1, { at: voice.on(4, 'build') - 0.1, dur: 0.6, ease: ease.move });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(4, 'approval'), dur: 0.4, ease: ease.enter });
  tl.tween(stop, 0, { at: voice.on(4, 'approval'), dur: 0.3, ease: ease.move });
  const through = tl.channel('through', 0);
  tl.tween(through, 1, { at: voice.on(4, 'same machinery'), dur: 1.0, ease: ease.move });

  // line 5: the run panel opens; relabeling cancels the old run
  const flow = tl.channel('flow', 0);
  tl.tween(flow, 1, { at: voice.on(5, 'other side'), dur: 1.3, ease: ease.move });
  const run = tl.channel('run', 0);
  tl.tween(run, 1, { at: voice.on(5, 'workflow'), dur: 0.7, ease: ease.enter });
  const server = tl.channel('server', 0);
  tl.tween(server, 1, { at: voice.on(5, 'continuous'), dur: 0.5, ease: ease.enter });
  const oneRun = tl.channel('oneRun', 0);
  tl.tween(oneRun, 1, { at: voice.on(5, 'one run'), dur: 0.5, ease: ease.enter });
  tl.tween(oneRun, 0, { at: voice.end(5) + 1.6, dur: 0.5, ease: ease.move });
  const run2 = tl.channel('run2', 0);
  tl.tween(run2, 1, { at: voice.on(5, 'relabeling'), dur: 0.5, ease: ease.enter });
  const cancel = tl.channel('cancel', 0);
  tl.tween(cancel, 1, { at: voice.on(5, 'cancels'), dur: 0.45, ease: ease.draw });
  const run1Out = tl.channel('run1Out', 0);
  tl.tween(run1Out, 1, { at: voice.on(5, 'and starts') - 0.4, dur: 0.6, ease: ease.move });
  const run2Up = tl.channel('run2Up', 0);
  tl.tween(run2Up, 1, { at: voice.on(5, 'starts fresh'), dur: 0.6, ease: ease.move });
  const fresh = tl.channel('fresh', 0);
  tl.tween(fresh, 1, { at: voice.on(5, 'fresh'), dur: 0.4, ease: ease.enter });

  // line 6: the comment flies back to the issue; live
  const bubble = tl.channel('bubble', 0);
  tl.tween(bubble, 1, { at: voice.on(6, 'answers'), dur: 0.5, ease: ease.pop });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(6, 'comment'), dur: 1.1, ease: ease.move });
  const live = tl.channel('live', 0);
  tl.tween(live, 1, { at: voice.on(6, 'watch'), dur: 0.4, ease: ease.enter });

  // line 7: station one; the book is about to travel
  const clear = tl.channel('clear', 0);
  tl.tween(clear, 1, { at: voice.on(7, 'form'), dur: 0.8, ease: ease.move });
  const ring = tl.channel('ring', 0);
  tl.tween(ring, 1, { at: voice.on(7, 'form') + 0.3, dur: 0.6, ease: ease.enter });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(7, 'station'), dur: 0.6, ease: ease.enter });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(7, 'book'), dur: 0.5, ease: ease.pop });
  const arrow = tl.channel('arrow', 0);
  tl.tween(arrow, 1, { at: voice.on(7, 'travel'), dur: 1.2, ease: ease.draw });
  const travel = tl.channel('travel', 0);
  tl.tween(travel, 1, { at: voice.on(7, 'travel'), dur: 2.0, ease: ease.move });
  const next = tl.channel('next', 0);
  tl.tween(next, 1, { at: voice.on(7, 'every station'), dur: 0.5, ease: ease.enter });
  const shimmer = tl.channel('shimmer', 0);
  tl.tween(shimmer, 1, { at: voice.on(7, 'machine'), dur: 1.0, ease: ease.linear });

  return {
    tl, cam, life, cardIn, file, fileX, title, rows, submit, tRepo, tExpl, tTitle, tAnimal, animalLabel, snake, model, tPlan, tAnim,
    example, press, flip, pill, human, humanX, phase, gate, badges, walk, tryGo, stop, scan, note, passedOut, park,
    waiting, human4, access, buildPill, press4, pass, through, flow, run, server, oneRun, run2, cancel, run1Out, run2Up,
    fresh, bubble, fly, live, clear, ring, lit, book, arrow, travel, next, shimmer,
  };
}
const scene = buildScene();

// ───────── pieces ─────────
function FormFace({ s }: { s: SceneState }) {
  const rows = s.get(scene.rows);
  const values = [s.get(scene.tRepo), s.get(scene.tExpl), s.get(scene.tTitle), 0, s.get(scene.tAnimal), 0, 0];
  const model = s.get(scene.model);
  const submit = s.get(scene.submit);
  const press = s.get(scene.press);
  const life = s.get(scene.life);
  return (
    <g>
      {ROWS.map((r, i) => {
        const u = clamp01(rows * 7.6 - i);
        if (u <= 0) return null;
        const y = ROW_Y0 + i * ROW_P + (1 - u) * 14;
        const isModel = i === 6;
        const mg = isModel ? model : 0;
        const val = r.value ? typed(r.value, values[i]) : '';
        return (
          <g key={i} opacity={u}>
            <rect x={20} y={y} width={CARD_W - 40} height={ROW_H} rx={9} fill={mg > 0 ? '#0f3a3d' : '#0d1a22'} stroke={mg > 0 ? TEAL_HI : '#3b4a5c'} strokeWidth={mg > 0 ? 2.5 : 1.5} />
            {mg > 0 && <rect x={14} y={y - 6} width={CARD_W - 28} height={ROW_H + 12} rx={13} fill={TEAL_HI} opacity={0.12 * mg} />}
            {r.label && (i !== 4 || s.get(scene.animalLabel) > 0) ? (
              <T x={34} y={y + 26} size={22} color={DIM} weight={500} opacity={i === 4 ? s.get(scene.animalLabel) : 1}>
                {r.label}
              </T>
            ) : isModel && mg > 0 ? (
              <T x={34} y={y + 26} size={22} color={TEAL_GLOW} weight={600} opacity={mg}>
                Model
              </T>
            ) : (
              <rect x={34} y={y + 14} width={i === 2 ? 96 : i === 3 ? 120 : 84} height={10} rx={5} fill="#3a4757" />
            )}
            {val && (
              <T x={i === 4 ? CARD_W - 64 : CARD_W - 34} y={y + 27} size={22} color={INK} weight={600} anchor="end" mono>
                {val}
              </T>
            )}
            {isModel && (
              <T x={CARD_W - 34} y={y + 26} size={22} color={INK} weight={600} anchor="end">
                {typed('one plans', s.get(scene.tPlan)) + (s.get(scene.tAnim) > 0 ? typed(' · one animates', s.get(scene.tAnim)) : '')}
              </T>
            )}
          </g>
        );
      })}
      {/* the cover animal: a small snake pops beside its value */}
      {s.get(scene.snake) > 0 && (
        <g transform={`translate(${CARD_W - 44} ${ROW_Y0 + 4 * ROW_P + ROW_H / 2}) scale(${s.get(scene.snake)})`}>
          <Snake cx={0} cy={0} r={10} width={5} id={`${ID}-form-snake`} a0={-Math.PI / 2 + life * 0.6} />
        </g>
      )}
      {submit > 0 && (
        <g transform={`translate(${CARD_W / 2} ${SUBMIT.y + SUBMIT.h / 2}) scale(${(0.7 + 0.3 * submit) * (1 - 0.06 * press)})`} opacity={clamp01(submit * 1.5)}>
          <rect x={-CARD_W / 2 + 20} y={-SUBMIT.h / 2 - 6} width={CARD_W - 40} height={SUBMIT.h + 12} rx={16} fill={TEAL_HI} opacity={0.1 + 0.06 * Math.sin(life * 3) + 0.4 * press} />
          <rect x={-CARD_W / 2 + 26} y={-SUBMIT.h / 2} width={CARD_W - 52} height={SUBMIT.h} rx={12} fill={press > 0.3 ? TEAL_HI : TEAL} />
          <T x={0} y={9} size={26} anchor="middle" weight={750} color="#ffffff">
            Submit
          </T>
        </g>
      )}
    </g>
  );
}

function IssueFace({ s }: { s: SceneState }) {
  const pill = s.get(scene.pill);
  const scan = s.get(scene.scan);
  const note = s.get(scene.note);
  const pw = pillWidth('new-book', 26);
  return (
    <g>
      {pill > 0 && <Pill x={24 + pw / 2} y={94} text="new-book" scale={1 + 0.6 * (1 - pill)} opacity={clamp01(pill * 1.6)} />}
      <Person x={50} y={158} r={24} color={TEAL_HI} />
      <rect x={88} y={130} width={CARD_W - 112} height={140} rx={12} fill="#0d1a22" stroke="#33485a" strokeWidth={1.5} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={108} y={152 + i * 22} width={[250, 200, 280, 170, 230][i]} height={9} rx={4.5} fill="#3f5366" />
      ))}
      {scan > 0 && scan < 1 && <rect x={92} y={134 + scan * 128} width={CARD_W - 120} height={6} rx={3} fill={TEAL_GLOW} opacity={0.7 * Math.sin(Math.PI * scan)} />}
      {note > 0 && (
        <g opacity={note} transform={`translate(0 ${(1 - note) * 10})`}>
          <rect x={20} y={290} width={CARD_W - 40} height={62} rx={14} fill="#123a3c" stroke={TEAL_HI} strokeWidth={2} />
          <T x={CARD_W / 2} y={330} size={26} anchor="middle" weight={650}>
            a request, not commands
          </T>
        </g>
      )}
    </g>
  );
}

function RunRow({ y, u, life, start, label, labelU, labelColor, struck, struckU }: { y: number; u: number; life: number; start: number; label?: string; labelU?: number; labelColor?: string; struck?: boolean; struckU?: number }) {
  if (u <= 0.001) return null;
  const x = RUN.x + 30;
  const prog = clamp01((life - start) / 14);
  const steps = 6;
  return (
    <g opacity={u}>
      <rect x={x - 10} y={y - 38} width={RUN.w - 40} height={76} rx={14} fill="#0f1c26" stroke="#2f4456" strokeWidth={1.5} />
      {/* the spinner */}
      <g transform={`translate(${x + 24} ${y}) rotate(${struck ? 0 : life * 220})`}>
        <circle r={16} fill="none" stroke="#2f4456" strokeWidth={5} />
        <path d="M0,-16 A16,16 0 0 1 16,0" fill="none" stroke={struck ? '#6b7888' : TEAL_HI} strokeWidth={5} strokeLinecap="round" />
      </g>
      {Array.from({ length: steps }, (_, i) => {
        const f = clamp01(prog * steps - i);
        return (
          <g key={i}>
            <rect x={x + 58 + i * 38} y={y - 9} width={32} height={18} rx={5} fill="#22323f" />
            <rect x={x + 58 + i * 38} y={y - 9} width={32 * f} height={18} rx={5} fill={struck ? '#6b7888' : TEAL} />
          </g>
        );
      })}
      {label && (labelU ?? 0) > 0 && (
        <T x={x + 292} y={y + 9} size={26} weight={700} color={labelColor} opacity={labelU}>
          {label}
        </T>
      )}
      {struck && (struckU ?? 0) > 0 && <Strike x0={x - 4} y0={y + 16} x1={x + 280} y1={y - 16} u={struckU} width={6} />}
    </g>
  );
}

// ───────── render ─────────
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const cardIn = s.get(scene.cardIn);
  const phase = s.get(scene.phase);
  const flip = s.get(scene.flip);
  const clear = s.get(scene.clear);

  const cx = lerp(POS_A.x, POS_B.x, phase);
  const cy = lerp(POS_A.y, POS_B.y, phase) + (1 - cardIn) * 70;
  const cs = lerp(POS_A.s, POS_B.s, phase);
  const face = flip < 0.5 ? 'form' : 'issue';
  const squash = Math.abs(Math.cos(Math.PI * flip));

  const titleU = s.get(scene.title);
  const cardTitle = face === 'form' ? typed('New book', titleU) : 'Try Again';

  // the crossed-out file (line 0)
  const file = s.get(scene.file);
  const fileX = s.get(scene.fileX);

  // the Human who edits no file (line 2)
  const human = s.get(scene.human);
  const humanX = s.get(scene.humanX);

  // gate and badges (lines 3–4)
  const gate = s.get(scene.gate) * (1 - clear);
  const badges = s.get(scene.badges);
  const walk = s.get(scene.walk);
  const tryGo = s.get(scene.tryGo);
  const passedOut = s.get(scene.passedOut);
  const park = s.get(scene.park);
  const pass = s.get(scene.pass);
  const stop = s.get(scene.stop);
  const through = s.get(scene.through);
  const human4 = s.get(scene.human4);
  const access = s.get(scene.access);
  const buildPill = s.get(scene.buildPill);
  const press4 = s.get(scene.press4);
  const waiting = s.get(scene.waiting);
  // gate flashes green while each allowed badge crosses it
  let crossing = 0;
  for (let i = 0; i < 3; i++) {
    const p = clamp01(walk - i);
    crossing = Math.max(crossing, Math.sin(Math.PI * p));
  }
  const gatePass = Math.max(pass, crossing > 0.35 ? 1 : 0);

  // the run (lines 5–6)
  const run = s.get(scene.run) * (1 - clear);
  const flow = s.get(scene.flow);
  const run2 = s.get(scene.run2);
  const cancel = s.get(scene.cancel);
  const run1Out = s.get(scene.run1Out);
  const run2Up = s.get(scene.run2Up);
  const runStart = voice.on(5, 'workflow');
  const run2Start = voice.on(5, 'relabeling');

  // the comment
  const bubble = s.get(scene.bubble);
  const fly = s.get(scene.fly);
  const live = s.get(scene.live);
  const bFrom = { x: RUN.x + RUN.w / 2, y: RUN_ROW(0) + 70, s: 1 };
  const bTo = { x: cardB((BUBBLE.x0 + BUBBLE.x1) / 2, 0).x, y: cardB(0, (BUBBLE.y0 + BUBBLE.y1) / 2).y, s: POS_B.s };
  const bx = lerp(bFrom.x, bTo.x, fly);
  const by = lerp(bFrom.y, bTo.y, fly) + Math.sin(Math.PI * fly) * 50;
  const bs = lerp(bFrom.s, bTo.s, fly);
  const BW = BUBBLE.x1 - BUBBLE.x0;
  const BH = BUBBLE.y1 - BUBBLE.y0;

  // the ending
  const ring = s.get(scene.ring);
  const lit = s.get(scene.lit);
  const book = s.get(scene.book);
  const arrow = s.get(scene.arrow);
  const travel = s.get(scene.travel);
  const next = s.get(scene.next);
  const shimmer = s.get(scene.shimmer);

  // "an example" rides beside the card
  const exU = s.get(scene.example);
  const exX = lerp(CARD_W + POS_A.x + 30, POS_B.x, phase);
  const exY = lerp(118, POS_B.y - 18, phase);

  const strangerX = COL_X + tryGo * 52;
  const parkedX = lerp(COL_X, PASS_X + 80, through);
  const pressU = clamp01(press4);
  const pillPos = {
    x: lerp(COL_X + 34, COL_X, pressU),
    y: lerp(166, 300 - 26, pressU),
  };

  const arrowY = cardB(0, 236).y;
  const arrowX0 = POS_B.x + CARD_W * POS_B.s + 26;
  const arrowX1 = 1196;

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <radialGradient id={`${ID}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={TEAL} stopOpacity={0.16} />
          <stop offset="1" stopColor={TEAL} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* a soft pool of light under the card */}
      <ellipse cx={cx + (CARD_W * cs) / 2} cy={cy + (CARD_H * cs) / 2} rx={CARD_W * cs * 0.95} ry={CARD_H * cs * 0.72} fill={`url(#${ID}-halo)`} opacity={cardIn * (0.85 + 0.15 * Math.sin(life * 1.3))} />

      {/* line 0: nobody edits files */}
      {file > 0 && (
        <g opacity={file}>
          <Sheet x={240} y={250} w={96} h={124} lines={5} />
          <Strike x0={182} y0={316} x1={298} y1={184} u={fileX} width={9} />
          <T x={240} y={366} size={28} anchor="middle" color={DIM} weight={600}>
            edit files
          </T>
        </g>
      )}

      {/* line 2: no human edits a single file */}
      {human > 0 && (
        <g opacity={human}>
          <Human x={210} y={250} r={40} scale={0.8 + 0.2 * human} />
          <Sheet x={300} y={262} w={58} h={74} lines={3} />
          <Cross x={300} y={262} r={22} u={humanX} />
          <T x={250} y={350} size={28} anchor="middle" weight={650}>
            no human edits
          </T>
        </g>
      )}

      {/* the gate */}
      {gate > 0 && (
        <g transform={`translate(0 ${(1 - s.get(scene.gate)) * -40})`}>
          <Gate x={GATE_X} y0={140} y1={460} pass={gatePass} stop={stop} opacity={gate} mark={walk >= 3 || walk <= 0 || pass > 0} />
        </g>
      )}

      {/* the four authors */}
      {badges > 0 && park < 1 &&
        BADGE_Y.map((y, i) => {
          if (i < 3) {
            const p = clamp01(walk - i);
            const x = lerp(COL_X, PASS_X, p);
            const o = badges * (1 - passedOut);
            if (o <= 0.001) return null;
            return (
              <g key={i} opacity={o}>
                <Person x={x} y={y} r={26} color={p > 0.5 ? TEAL_HI : SLATE_HI} ring={p > 0.5 ? '#0f3a3d' : '#0e151d'} />
                <T x={PASS_X + 42} y={y + 10} size={30} weight={700} opacity={clamp01(p * 2 - 1)}>
                  {BADGE_NAMES[i]}
                </T>
              </g>
            );
          }
          const o = badges * (1 - park);
          return (
            <g key={i} opacity={o}>
              <Person x={strangerX} y={y} r={26} />
              <T x={COL_X} y={y + 62} size={28} anchor="middle" color={DIM} weight={600}>
                stranger
              </T>
            </g>
          );
        })}

      {/* line 4: the stranger's issue parks, gets the build label, goes through */}
      {park > 0 && through < 1 && (
        <g opacity={park * (1 - clamp01((through - 0.75) * 4))}>
          <IssueCard x={parkedX - 80} y={lerp(380, 245, park)} w={160} h={110} bar={30} id={`${ID}-stranger`} grey={pass > 0.5 ? 0 : 1} scale={lerp(0.5, 1, park)}>
            <Person x={34} y={66} r={20} />
            <rect x={64} y={56} width={76} height={8} rx={4} fill="#5a6878" />
            <rect x={64} y={72} width={56} height={8} rx={4} fill="#5a6878" />
          </IssueCard>
          <T x={COL_X} y={400} size={28} anchor="middle" color={DIM} weight={600} opacity={waiting}>
            waiting
          </T>
        </g>
      )}
      {human4 > 0 && (
        <g opacity={human4}>
          <Human x={COL_X} y={166 - 34 * pressU * (1 - pressU) * 2} r={34} />
          <T x={COL_X - 30} y={106} size={26} anchor="start" color={AMBER} weight={650} opacity={access}>
            needs triage or write access
          </T>
        </g>
      )}
      {buildPill > 0 && through < 1 && (
        <g opacity={1 - clamp01((through - 0.75) * 4)}>
          <Pill x={pillPos.x + (parkedX - COL_X)} y={pillPos.y} text="build" size={24} scale={buildPill * (1 + 0.2 * Math.sin(Math.PI * pressU))} color={TEAL} />
        </g>
      )}

      {/* line 5: the run */}
      {flow > 0 && flow < 1 && run < 1.01 && (
        <g>
          <circle cx={lerp(POS_B.x + CARD_W * POS_B.s, RUN.x, flow)} cy={300} r={12} fill={TEAL_GLOW} opacity={Math.sin(Math.PI * flow)} />
          <circle cx={lerp(POS_B.x + CARD_W * POS_B.s, RUN.x, flow)} cy={300} r={26} fill={TEAL_GLOW} opacity={0.2 * Math.sin(Math.PI * flow)} />
        </g>
      )}
      {run > 0 && (
        <g opacity={run} transform={`translate(${(1 - s.get(scene.run)) * 40} 0)`}>
          <rect x={RUN.x} y={RUN.y} width={RUN.w} height={RUN.h} rx={20} fill="#0b141c" stroke="#3c5366" strokeWidth={2.5} />
          <rect x={RUN.x} y={RUN.y} width={RUN.w} height={14} rx={7} fill={TEAL} opacity={0.5} />
          <T x={RUN.x + RUN.w / 2} y={RUN.y - 22} size={26} anchor="middle" color={DIM} weight={600} opacity={s.get(scene.server)}>
            a server that runs the build
          </T>
          <RunRow
            y={lerp(RUN_ROW(0), RUN_ROW(0) - 30, run1Out)}
            u={1 - run1Out}
            life={life}
            start={runStart}
            label="cancelled"
            labelU={cancel}
            labelColor={BAD}
            struck={cancel > 0}
            struckU={cancel}
          />
          <RunRow y={lerp(RUN_ROW(1), RUN_ROW(0), run2Up)} u={run2} life={life} start={run2Start} label="fresh run" labelU={s.get(scene.fresh)} labelColor={GOOD} />
          <T x={RUN.x + RUN.w / 2} y={RUN.y + RUN.h - 26} size={28} anchor="middle" weight={700} opacity={s.get(scene.oneRun)}>
            one run per issue
          </T>
        </g>
      )}

      {/* the issue card itself */}
      <IssueCard
        x={cx}
        y={cy}
        w={CARD_W}
        h={CARD_H}
        scale={cs}
        flip={squash}
        opacity={clamp01(cardIn * 1.4)}
        title={cardTitle}
        id={`${ID}-card`}
      >
        {face === 'form' ? <FormFace s={s} /> : <IssueFace s={s} />}
      </IssueCard>
      <T x={exX} y={exY} size={24} color={DIM} italic weight={500} opacity={exU}>
        an example
      </T>

      {/* line 6: the comment */}
      {bubble > 0 && clear < 1 && (
        <g transform={`translate(${bx} ${by}) scale(${bs * (0.6 + 0.4 * bubble)})`} opacity={clamp01(bubble * 1.5) * (1 - clear)}>
          <rect x={-BW / 2} y={-BH / 2} width={BW} height={BH} rx={16} fill="#e9f3f3" />
          <path d={`M${-BW / 2 + 10},${-6} L${-BW / 2 - 14},${4} L${-BW / 2 + 10},${14} Z`} fill="#e9f3f3" />
          <T x={-BW / 2 + 16} y={9} size={25} color={PAPER_INK} weight={650}>
            On it — generating in CI
          </T>
          {fly >= 1 && (
            <g>
              <rect x={-BW / 2 - 58} y={-20} width={40} height={40} rx={10} fill={TEAL} />
              <circle cx={-BW / 2 - 45} cy={-3} r={4} fill="#ffffff" />
              <circle cx={-BW / 2 - 31} cy={-3} r={4} fill="#ffffff" />
            </g>
          )}
        </g>
      )}
      {live > 0 && clear < 1 && (
        <g opacity={live * (1 - clear)}>
          <circle cx={cardB(108, 0).x} cy={cardB(0, 410).y} r={9 + 5 * (0.5 + 0.5 * Math.sin(life * 5))} fill={BAD} opacity={0.3} />
          <circle cx={cardB(108, 0).x} cy={cardB(0, 410).y} r={8} fill={BAD} />
          <T x={cardB(128, 0).x} y={cardB(0, 410).y + 9} size={26} weight={700} color={INK}>
            live
          </T>
        </g>
      )}

      {/* line 7: station one, and the book about to travel */}
      {arrow > 0 && (
        <g>
          <path
            d={`M${arrowX0},${arrowY} H${lerp(arrowX0, arrowX1, arrow)}`}
            stroke={TEAL_HI}
            strokeWidth={5}
            strokeDasharray="4 14"
            strokeDashoffset={-life * 30}
            strokeLinecap="round"
          />
          {arrow > 0.95 && <path d={`M${arrowX1 - 20},${arrowY - 16} L${arrowX1 + 2},${arrowY} L${arrowX1 - 20},${arrowY + 16}`} fill="none" stroke={TEAL_HI} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          <T x={arrowX1} y={arrowY - 70} size={30} anchor="end" weight={700} color={TEAL_HI} opacity={next}>
            Station 2 →
          </T>
        </g>
      )}
      {book > 0 && (
        <g>
          <Glow x={lerp(arrowX0 + 40, 880, travel)} y={arrowY - 4} r={90} color={TEAL_HI} opacity={book} />
          <Book x={lerp(arrowX0 + 40, 880, travel)} y={arrowY - 4 + Math.sin(life * 2.2) * 4} s={0.95 * book} id={`${ID}-book`} />
          <T x={lerp(arrowX0 + 40, 880, travel)} y={arrowY + 92} size={28} anchor="middle" weight={650} opacity={book}>
            your book
          </T>
        </g>
      )}
      <StationRing
        lit={lit}
        opacity={ring}
        label="Station 1: the form"
        labelU={lit}
        pulse={shimmer > 0 && shimmer < 1 ? 1 + Math.min(3, Math.floor(shimmer * 4)) : -1}
        pulseU={shimmer > 0 && shimmer < 1 ? Math.sin(Math.PI * ((shimmer * 4) % 1)) : 0}
      />
    </Camera>
  );
}

export const vizScene = () => scene;
