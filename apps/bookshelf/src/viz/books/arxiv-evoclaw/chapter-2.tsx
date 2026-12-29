// Skills From Their Own Runs, chapter 2: a toy input file is graded (3 of 5), forks into a general and a memorized
// skill card, and each arm of a seeded toy simulation becomes a 100-dot grid: 95, 74, 64.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  Dot,
  GREEN,
  GREY_M,
  Glow,
  INK,
  MONO,
  Mark,
  PURPLE_LIT,
  RED,
  SLATE_LIT,
  SkillCard,
  TEAL_M,
  Tag,
  Txt,
  UI,
  Workspace,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-evoclaw-2';

// ---------------------------------------------------------------------------
// The toy simulation (seed 5): baseline chance 0.7, general skill 0.9, memorized skill 0.92 where the fixture's
// assumptions hold (chance 0.6) and 0.3 where they break. It gives 74, 95 and 64 successes out of 100.
// ---------------------------------------------------------------------------
const rand = mulberry32(5);
const N = 100;
const BASE: boolean[] = [];
const GOOD: boolean[] = [];
const OVER: boolean[] = [];
const HOLD: boolean[] = [];
for (let i = 0; i < N; i++) {
  BASE.push(rand() < 0.7);
  GOOD.push(rand() < 0.9);
  const same = rand() < 0.6;
  HOLD.push(same);
  OVER.push(rand() < (same ? 0.92 : 0.3));
}
const prefix = (a: boolean[]) => {
  const out = [0];
  a.forEach((v, i) => out.push(out[i] + (v ? 1 : 0)));
  return out;
};
const BASE_C = prefix(BASE);
const GOOD_C = prefix(GOOD);
const OVER_C = prefix(OVER);
// BASE_C[N] = 74, GOOD_C[N] = 95, OVER_C[N] = 64

// ---------------------------------------------------------------------------
// The toy file: two preamble lines, the header on line 3, then data rows. 14 columns; row 812 is one short.
// Local frame 600 × 340, centred.
// ---------------------------------------------------------------------------
const COLS = 14;
const CW = 32;
const CG = 6;
const GX0 = -((COLS * (CW + CG) - CG) / 2);
const ROWS = [808, 809, 810, 811, 812, 813];
const BAD_ROW = 4; // 812
const lineY = (line: number) => -150 + (line - 1) * 34; // line 1 at the top
const COL_TONES = Array.from({ length: COLS }, (_, i) => mixHex('#cdbf9f', '#a9b6c9', ((i * 5) % 7) / 6));

// the two skills written from the same evidence (an example, made up)
const GENERAL = { title: 'parse-robustly', steps: ['sniff format', 'validate rows'] };
const FIXTURE = { title: 'parse-fixture-a', steps: ['14 columns', 'semicolons', 'header line 3'] };

// grids: general | no skill | memorized
const GRID = { pitch: 26, r: 10.5 };
const GRID_X = [250, 640, 1030];
const MODELS = ['GPT-5.4', 'Qwen3.6-Plus', 'DeepSeek-V4-Pro', 'MiniMax-M2.7', 'GPT-5.4 mini'];

type Pose = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  // line 0 — the file, five checks, the evidence bundle
  const file = tl.channel<Pose>('file', { x: 400, y: 300, k: 1 });
  const fileIn = tl.channel('fileIn', 0);
  const parse = tl.channel('parse', 0);
  const checks = tl.channel('checks', 0);
  const badRow = tl.channel('badRow', 0);
  const bundle = tl.channel('bundle', 0);
  const tabs = tl.channel('tabs', 0);
  tl.tween(fileIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(parse, 1, { at: voice.on(0, 'solves'), dur: voice.on(0, 'passes') - voice.on(0, 'solves'), ease: ease.linear });
  tl.tween(checks, 1, { at: voice.on(0, 'passes'), dur: voice.after(0, 'checks') - voice.on(0, 'passes'), ease: ease.linear });
  tl.tween(bundle, 1, { at: voice.on(0, 'compact'), dur: 0.9, ease: ease.move });
  tl.tween(tabs, 1, { at: voice.on(0, 'grade'), dur: 0.4, ease: ease.enter });
  tl.tween(tabs, 2, { at: voice.on(0, 'failing row'), dur: 0.4, ease: ease.enter });
  tl.tween(badRow, 1, { at: voice.on(0, 'failing row'), dur: 0.5, ease: ease.enter });
  tl.tween(tabs, 3, { at: voice.on(0, 'slice'), dur: 0.4, ease: ease.enter });

  // line 1 — two skills from the same evidence; the memorized one points at the file's accidents
  const split = tl.channel('split', 0);
  const gen = tl.channel('gen', 0);
  const fix = tl.channel('fix', 0);
  const l0out = tl.channel('l0out', 0);
  const hiCols = tl.channel('hiCols', 0);
  const hiSemi = tl.channel('hiSemi', 0);
  const hiHead = tl.channel('hiHead', 0);
  tl.tween(l0out, 1, { at: voice.at(1) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(file, { x: 640, y: 318, k: 0.72 }, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(1, 'two very'), dur: 1.1, ease: ease.move });
  tl.tween(gen, 1, { at: voice.on(1, 'general'), dur: 0.5, ease: ease.enter });
  tl.tween(gen, 2, { at: voice.on(1, 'sniff'), dur: 0.8, ease: ease.draw });
  tl.tween(gen, 3, { at: voice.on(1, 'validate'), dur: 0.8, ease: ease.draw });
  tl.tween(fix, 1, { at: voice.on(1, 'memorizes'), dur: 0.5, ease: ease.enter });
  tl.tween(fix, 2, { at: voice.on(1, 'fourteen'), dur: 0.7, ease: ease.draw });
  tl.tween(hiCols, 1, { at: voice.on(1, 'fourteen'), dur: 0.6, ease: ease.enter });
  tl.tween(fix, 3, { at: voice.on(1, 'semicolons'), dur: 0.7, ease: ease.draw });
  tl.tween(hiSemi, 1, { at: voice.on(1, 'semicolons'), dur: 0.5, ease: ease.enter });
  tl.tween(fix, 4, { at: voice.on(1, 'header'), dur: 0.7, ease: ease.draw });
  tl.tween(hiHead, 1, { at: voice.on(1, 'header'), dur: 0.5, ease: ease.enter });

  // line 2 — both look fine; a fresh workspace changes the file; one cracks
  const stick = tl.channel('stick', 0);
  const lens = tl.channel('lens', 0);
  const fresh = tl.channel('fresh', 0);
  const crack = tl.channel('crack', 0);
  tl.tween(stick, 1, { at: voice.on(2, 'look like'), dur: 0.5, ease: ease.pop });
  tl.tween(lens, 1, { at: voice.on(2, 'pass a glance'), dur: 1.8, ease: ease.move });
  tl.tween(hiCols, 0, { at: voice.on(2, 'only one') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(hiSemi, 0, { at: voice.on(2, 'only one') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(hiHead, 0, { at: voice.on(2, 'only one') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(fresh, 1, { at: voice.on(2, 'only one') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(2, 'survives'), dur: 0.8, ease: ease.draw });

  // line 3 — the three arms; baseline 74, general 95
  const fold = tl.channel('fold', 0);
  const seeds = tl.channel('seeds', 0);
  const fillB = tl.channel('fillB', 0);
  const fillG = tl.channel('fillG', 0);
  const upArrow = tl.channel('upArrow', 0);
  tl.tween(fold, 1, { at: voice.at(3), dur: 1.0, ease: ease.move });
  tl.tween(seeds, 1, { at: voice.on(3, 'three arms') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(fillB, 1, { at: voice.on(3, 'baseline'), dur: voice.on(3, 'seventy') - voice.on(3, 'baseline') + 0.3, ease: ease.linear });
  tl.tween(fillG, 1, { at: voice.on(3, 'with the'), dur: voice.on(3, 'ninety') - voice.on(3, 'with the') + 0.3, ease: ease.linear });
  tl.tween(upArrow, 1, { at: voice.on(3, 'compound') - 0.1, dur: 0.8, ease: ease.draw });

  // line 4 — the memorized skill: assumptions hold only some of the time; 64, worse than none
  const holdRings = tl.channel('holdRings', 0);
  const fillO = tl.channel('fillO', 0);
  const downArrow = tl.channel('downArrow', 0);
  const overLit = tl.channel('overLit', 0);
  tl.tween(overLit, 1, { at: voice.on(4, 'over'), dur: 0.6, ease: ease.enter });
  tl.tween(holdRings, 1, { at: voice.on(4, 'assumptions hold'), dur: voice.after(4, 'time') - voice.on(4, 'assumptions hold'), ease: ease.linear });
  tl.tween(fillO, 1, { at: voice.on(4, 'when they break'), dur: voice.on(4, 'sixty') - voice.on(4, 'when they break') + 0.3, ease: ease.linear });
  tl.tween(downArrow, 1, { at: voice.on(4, 'worse'), dur: 0.8, ease: ease.draw });

  // line 5 — the benchmark in miniature: same task rerun, new tasks untested
  const mini = tl.channel('mini', 0);
  const pulse = tl.channel('pulse', 0);
  const sameTask = tl.channel('sameTask', 0);
  const unseen = tl.channel('unseen', 0);
  tl.tween(mini, 1, { at: voice.at(5) + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(5, 'shows its worth'), dur: 1.6, ease: ease.linear });
  tl.tween(sameTask, 1, { at: voice.on(5, 'reruns'), dur: 0.6, ease: ease.enter });
  tl.tween(unseen, 1, { at: voice.on(5, 'new tasks'), dur: 0.6, ease: ease.enter });

  // line 6 — both endings; which do real agents pick
  const gridsOut = tl.channel('gridsOut', 0);
  const ends = tl.channel('ends', 0);
  const door = tl.channel('door', 0);
  const next = tl.channel('next', 0);
  tl.tween(gridsOut, 1, { at: voice.at(6) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ends, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(door, 1, { at: voice.on(6, 'frontier'), dur: 0.9, ease: ease.enter });
  tl.tween(next, 1, { at: voice.on(6, 'next chapter'), dur: 0.6, ease: ease.enter });

  return {
    tl, drift, file, fileIn, parse, checks, badRow, bundle, tabs,
    split, gen, fix, l0out, hiCols, hiSemi, hiHead,
    stick, lens, fresh, crack,
    fold, seeds, fillB, fillG, upArrow,
    holdRings, fillO, downArrow, overLit,
    mini, pulse, sameTask, unseen,
    gridsOut, ends, door, next,
  };
}
const scene = buildScene();
const T_L3 = voice.at(3);
const T_L6 = voice.at(6);

// ---------------------------------------------------------------------------
// The toy file, drawn in its local frame
// ---------------------------------------------------------------------------
function ToyFile({ u, parse, badRow, hiCols, hiSemi, hiHead, fresh, drift }: { u: number; parse: number; badRow: number; hiCols: number; hiSemi: number; hiHead: number; fresh: number; drift: number }) {
  if (u <= 0.01) return null;
  // in the fresh workspace the preamble is gone (header moves to line 1), and the last column is dropped
  const f = smooth(fresh);
  const headLine = lerp(3, 1, f);
  const cols = COLS;
  const sepColor = mixHex(mixHex('#6f6655', AMBER, hiSemi), TEAL_M, f);
  const rows = [{ line: headLine, header: true, n: cols }, ...ROWS.map((r, i) => ({ line: headLine + 1 + i, header: false, n: i === BAD_ROW ? cols - 1 : cols, row: r }))];
  const scanLine = 4 + parse * ROWS.length;
  return (
    <g opacity={Math.min(1, u)}>
      <rect x={-300} y={-178} width={600} height={356} rx={16} fill="#151c28" stroke={SLATE_LIT} strokeWidth={2.5} strokeDasharray="12 8" />
      {/* preamble: two long comment strips on lines 1 and 2 */}
      {[1, 2].map((ln) => (
        <rect key={ln} x={GX0} y={lineY(ln) - 9} width={(ln === 1 ? 320 : 240) * (1 - f)} height={14} rx={7} fill="#4c566a" opacity={1 - f} />
      ))}
      {rows.map((r, ri) => {
        const y = lineY(r.line);
        const isBad = !r.header && ri - 1 === BAD_ROW;
        const scanned = r.header || r.line + 0.5 < scanLine + (1 - parse) * 0 || parse >= 1;
        return (
          <g key={ri}>
            {r.header && hiHead > 0.01 && (
              <rect x={GX0 - 10} y={y - 17} width={-2 * GX0 + 20} height={34} rx={8} fill="none" stroke={AMBER} strokeWidth={3} opacity={hiHead} />
            )}
            {isBad && badRow > 0.01 && <rect x={GX0 - 10} y={y - 17} width={-2 * GX0 + 20} height={34} rx={8} fill={RED} opacity={0.25 * badRow + 0.1 * badRow * bump((drift * 40) % 1)} />}
            {Array.from({ length: r.n }, (_, ci) => {
              const x = GX0 + ci * (CW + CG);
              const fill = r.header ? '#8d6fc0' : isBad && badRow > 0.5 ? mixHex(COL_TONES[ci], RED, 0.55) : COL_TONES[ci];
              return <rect key={ci} x={x} y={y - 11} width={CW} height={22} rx={5} fill={fill} opacity={scanned ? 1 : 0.35} />;
            })}
            {Array.from({ length: r.n - 1 }, (_, ci) => (
              <rect key={`s${ci}`} x={GX0 + ci * (CW + CG) + CW + 1.5} y={y - 9} width={3} height={18} rx={1.5} fill={sepColor} opacity={scanned ? 1 : 0.4} />
            ))}
            {isBad && <rect x={GX0 + (COLS - 1) * (CW + CG)} y={y - 11} width={CW} height={22} rx={5} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="4 3" opacity={badRow} />}
          </g>
        );
      })}
      {/* the agent's read head moving down the rows */}
      {parse > 0.01 && parse < 0.99 && <rect x={-296} y={lineY(scanLine) - 3} width={8} height={22} rx={4} fill={PURPLE_LIT} />}
      {hiCols > 0.01 && (
        <g opacity={hiCols}>
          <path d={`M${GX0} ${-186} v-12 H${-GX0} v12`} fill="none" stroke={AMBER} strokeWidth={3} />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.t;
  const D = voice.duration;
  const drift = s.get(c.drift);
  const bob = Math.sin(drift * D * 1.0) * 3;

  const fp = s.get(c.file);
  const fold = s.get(c.fold);
  const fileU = s.get(c.fileIn) * (1 - fold);
  const parse = s.get(c.parse);
  const checks = s.get(c.checks);
  const bundle = s.get(c.bundle);
  const tabs = s.get(c.tabs);
  const l0out = s.get(c.l0out);
  const split = s.get(c.split);
  const gen = s.get(c.gen);
  const fix = s.get(c.fix);
  const hiCols = s.get(c.hiCols);
  const hiSemi = s.get(c.hiSemi);
  const hiHead = s.get(c.hiHead);
  const stick = s.get(c.stick);
  const lens = s.get(c.lens);
  const fresh = s.get(c.fresh);
  const crack = s.get(c.crack);
  const seeds = s.get(c.seeds);
  const fillB = s.get(c.fillB);
  const fillG = s.get(c.fillG);
  const fillO = s.get(c.fillO);
  const holdRings = s.get(c.holdRings);
  const upArrow = s.get(c.upArrow);
  const downArrow = s.get(c.downArrow);
  const mini = s.get(c.mini);
  const pulse = s.get(c.pulse);
  const sameTask = s.get(c.sameTask);
  const unseen = s.get(c.unseen);
  const gridsOut = s.get(c.gridsOut);
  const ends = s.get(c.ends);
  const door = s.get(c.door);
  const next = s.get(c.next);

  // file → screen
  const fx = (x: number) => fp.x + x * fp.k;
  const fy = (y: number) => fp.y + bob + y * fp.k;

  // the two cards: out of the bundle, to the sides; in line 3 they shrink into their grids; in line 6 they return
  const sp = smooth(split);
  const BUNDLE = { x: 1010, y: 370 };
  const cardsU = (t < T_L6 ? 1 - fold : 1) * clamp(split * 3);
  const gPose = t < T_L6
    ? { x: lerp(BUNDLE.x, 190, sp), y: lerp(BUNDLE.y, 318, sp) + bob, k: lerp(0.3, 0.8, sp) * (1 - 0.6 * fold) }
    : { x: lerp(GRID_X[0], 310, smooth(ends)), y: lerp(330, 296, smooth(ends)), k: lerp(0.2, 0.84, smooth(ends)) };
  const fPose = t < T_L6
    ? { x: lerp(BUNDLE.x, 1070, sp), y: lerp(BUNDLE.y, 318, sp) + bob, k: lerp(0.3, 0.8, sp) * (1 - 0.6 * fold) }
    : { x: lerp(GRID_X[2], 630, smooth(ends)), y: lerp(330, 296, smooth(ends)), k: lerp(0.2, 0.84, smooth(ends)) };
  if (t < T_L6 && fold > 0) {
    gPose.x = lerp(gPose.x, GRID_X[0], smooth(fold));
    fPose.x = lerp(fPose.x, GRID_X[2], smooth(fold));
  }
  const endsOp = t >= T_L6 ? clamp(ends * 2) : cardsU;

  // grids
  const gk = lerp(1, 0.66, smooth(mini));
  const gTop = 222;
  const countY = 196;
  const labelY = 112;
  const gridOp = (1 - gridsOut) * (t >= T_L3 ? 1 : 0);
  const gridsDx = [-1, 0, 1].map((d) => d * 160 * smooth(gridsOut));
  const cellPos = (g: number, i: number) => {
    const pitch = GRID.pitch * gk;
    return {
      x: GRID_X[g] + gridsDx[g] + ((i % 10) - 4.5) * pitch,
      y: gTop + (Math.floor(i / 10) + 0.5) * pitch,
    };
  };
  const nB = Math.floor(fillB * N);
  const nG = Math.floor(fillG * N);
  const nO = Math.floor(fillO * N);
  const shimmer = (i: number) => 1 + 0.06 * Math.sin(drift * D * 2.2 - i * 0.35);

  return (
    <g>
      <CastDefs id={ID} />

      {/* ================= lines 0–2: the toy file ================= */}
      {fileU > 0.01 && (
        <g>
          <Workspace id={ID} x={fx(-330)} y={fy(-205)} w={660 * fp.k} h={410 * fp.k} title="fresh run" opacity={smooth(fresh) * fileU} glow={smooth(fresh)} glowColor={TEAL_M} />
          <g transform={`translate(${fp.x} ${fp.y + bob}) scale(${fp.k})`}>
            <ToyFile u={fileU} parse={parse} badRow={s.get(c.badRow) * (1 - fresh)} hiCols={hiCols} hiSemi={hiSemi} hiHead={hiHead} fresh={fresh} drift={drift} />
          </g>
          <Tag x={fx(-300)} y={lerp(fy(-178) - 30, fy(178) + 32, clamp((1 - fp.k) / 0.28))} anchor="start" dashed opacity={fileU * (1 - fresh)}>
            toy agent, made up
          </Tag>
          {s.get(c.badRow) > 0.01 && (
            <Txt x={fx(300) + 14} y={fy(lineY(3 + 1 + BAD_ROW)) + 9} size={26} weight={750} anchor="start" color={RED} opacity={s.get(c.badRow) * (1 - l0out)}>
              row 812
            </Txt>
          )}
          {hiCols > 0.01 && (
            <Txt x={fp.x} y={fy(-206)} size={30} weight={800} color={AMBER} opacity={hiCols}>
              14 columns
            </Txt>
          )}
          {hiHead > 0.01 && (
            <Txt x={fx(-300) - 12} y={fy(lineY(3)) + 9} size={26} weight={750} anchor="end" color={AMBER} opacity={hiHead}>
              line 3
            </Txt>
          )}
        </g>
      )}

      {/* line 0: five checks, the grade, the evidence bundle */}
      {checks > 0.01 && l0out < 0.99 && (
        <g opacity={1 - l0out}>
          {[0, 1, 2, 3, 4].map((i) => {
            const u = stag(checks, i, 5, 0.8);
            return <Dot key={i} id={ID} x={860 + i * 66} y={170} r={24} pass={i < 3} u={u} />;
          })}
          <Txt x={992} y={250} size={34} weight={750} opacity={stag(checks, 4, 5, 0.8)}>
            3 of 5 checks pass
          </Txt>
        </g>
      )}
      {bundle > 0.01 && split < 0.99 && (
        <g opacity={(1 - clamp(split * 1.5)) * clamp(bundle * 2)} transform={`translate(0 ${-40 * (1 - smooth(bundle))})`}>
          <path d={`M850 ${300} q0 -10 10 -10 h70 l14 14 h216 q10 0 10 10 v150 q0 10 -10 10 h-300 q-10 0 -10 -10 z`} fill="#e9dcc0" stroke="#bfa676" strokeWidth={2} />
          <text x={872} y={334} fontSize={22} fontFamily={UI} fontWeight={700} fill="#6b5a3a">
            evidence
          </text>
          {[
            { text: 'grade 3/5', color: '#2f6b4f' },
            { text: 'row 812', color: '#a3332e' },
            { text: 'transcript', color: '#4a3b22' },
          ].map((row, i) => {
            const u = clamp(tabs - i);
            return u > 0.01 ? (
              <g key={row.text} opacity={u} transform={`translate(${16 * (1 - u)} 0)`}>
                <rect x={870} y={350 + i * 36} width={260} height={30} rx={6} fill="#f6efdf" />
                <text x={884} y={372 + i * 36} fontSize={22} fontFamily={MONO} fontWeight={700} fill={row.color}>
                  {row.text}
                </text>
              </g>
            ) : null;
          })}
        </g>
      )}

      {/* lines 1–2 and 6: the two skill cards */}
      {(t < T_L3 + 1.2 || t >= T_L6) && (
        <g opacity={endsOp}>
          {crack > 0.01 && t < T_L6 && <Glow id={ID} x={gPose.x} y={gPose.y} r={200} opacity={crack * 0.8} tone="g" />}
          <SkillCard
            id={ID}
            x={gPose.x}
            y={gPose.y}
            k={gPose.k}
            fs={t >= T_L6 ? 1 : 1.3}
            title={GENERAL.title}
            steps={GENERAL.steps}
            show={t >= T_L6 ? { title: 1, trigger: 1, steps: 1 } : { title: clamp(gen), trigger: clamp(gen), steps: clamp(gen - 1) }}
          />
          <SkillCard
            id={ID}
            x={fPose.x}
            y={fPose.y}
            k={fPose.k}
            fs={t >= T_L6 ? 1 : 1.3}
            title={FIXTURE.title}
            steps={FIXTURE.steps}
            show={t >= T_L6 ? { title: 1, trigger: 1, steps: 1 } : { title: clamp(fix), trigger: clamp(fix), steps: clamp(fix - 1) / 1 }}
            crack={t >= T_L6 ? 1 : crack}
            bad={t >= T_L6 ? 1 : crack}
          />
          {t < T_L6 && (
            <g opacity={1 - fold}>
              <Txt x={190} y={128} size={30} weight={750} color={mixHex('#e6edf6', GREEN, crack)} opacity={clamp(gen)}>
                general lesson
              </Txt>
              <Txt x={1070} y={128} size={30} weight={750} color={mixHex('#e6edf6', RED, crack)} opacity={clamp(fix)}>
                memorized the fixture
              </Txt>
              <Mark x={190 + 105} y={168} r={24} ok u={stick} />
              <Mark x={1070 + 105} y={168} r={24} ok={crack < 0.5} u={stick} />
              {lens > 0.01 && lens < 0.99 && (
                <g transform={`translate(${lerp(190, 1070, smooth(lens))} ${330 + Math.sin(lens * Math.PI * 3) * 30})`} opacity={bump(lens) * 1.4}>
                  <circle r={46} fill="#ffffff" fillOpacity={0.08} stroke="#e6edf6" strokeWidth={6} />
                  <line x1={33} y1={33} x2={70} y2={70} stroke="#e6edf6" strokeWidth={10} strokeLinecap="round" />
                </g>
              )}
            </g>
          )}
        </g>
      )}

      {/* ================= lines 3–5: three 100-dot grids ================= */}
      {gridOp > 0.01 && (
        <g opacity={gridOp}>
          <Tag x={640} y={58} dashed>
            toy simulation, not the paper
          </Tag>
          {[0, 1, 2].map((g) => {
            const label = g === 0 ? 'general skill' : g === 1 ? 'no skill' : 'memorized skill';
            const color = g === 0 ? GREEN : g === 1 ? INK : RED;
            const lab = stag(seeds, g === 1 ? 0 : g === 0 ? 1 : 2, 3, 1);
            const n = g === 0 ? nG : g === 1 ? nB : nO;
            const arr = g === 0 ? GOOD : g === 1 ? BASE : OVER;
            const cnt = g === 0 ? GOOD_C[n] : g === 1 ? BASE_C[n] : OVER_C[n];
            const fill = g === 0 ? fillG : g === 1 ? fillB : fillO;
            return (
              <g key={g}>
                <Txt x={GRID_X[g] + gridsDx[g]} y={labelY} size={28} weight={750} color={color} opacity={lab}>
                  {label}
                </Txt>
                {Array.from({ length: N }, (_, i) => {
                  const p = cellPos(g, i);
                  const appear = stag(seeds, i + (g === 1 ? 0 : g === 0 ? 30 : 60), 160, 20);
                  if (appear <= 0.01) return null;
                  const lit = i < n ? 1 : 0;
                  const r = GRID.r * gk * (0.4 + 0.6 * appear) * (lit ? shimmer(i) : 1);
                  return <Dot key={i} id={ID} x={p.x} y={p.y} r={r} pass={arr[i]} u={lit} opacity={appear} />;
                })}
                {g === 2 &&
                  holdRings > 0.01 &&
                  Array.from({ length: N }, (_, i) => {
                    const u = stag(holdRings, i, N, 10);
                    if (u <= 0.01 || !HOLD[i]) return null;
                    const p = cellPos(g, i);
                    return <circle key={`h${i}`} cx={p.x} cy={p.y} r={GRID.r * gk + 2.5} fill="none" stroke="#bdf5d6" strokeWidth={2} opacity={u * 0.9} />;
                  })}
                {fill > 0.01 && (
                  <Txt x={GRID_X[g] + gridsDx[g]} y={countY} size={76} weight={800} color={color}>
                    {cnt}
                  </Txt>
                )}
              </g>
            );
          })}
          {/* what a dot is */}
          {fillB > 0.01 && mini < 0.99 && (
            <g opacity={clamp(fillB * 6) * (1 - smooth(clamp(mini * 2)))}>
              <Txt x={470} y={563} size={22} weight={600} anchor="end" color={DIM}>
                each dot: one toy task
              </Txt>
              <Dot id={ID} x={520} y={556} r={11} pass />
              <Txt x={540} y={563} size={22} weight={700} anchor="start" color={GREEN}>
                passed
              </Txt>
              <Dot id={ID} x={650} y={556} r={11} pass={false} />
              <Txt x={670} y={563} size={22} weight={700} anchor="start" color={RED}>
                failed
              </Txt>
            </g>
          )}
          {/* the ring legend */}
          {holdRings > 0.01 && (
            <g opacity={clamp(holdRings * 3)} transform={`translate(${-6 * smooth(mini)} ${12 * smooth(mini)})`}>
              <circle cx={900} cy={505} r={11} fill="none" stroke="#bdf5d6" strokeWidth={2.5} />
              <Txt x={922} y={513} size={22} weight={600} anchor="start" color={DIM}>
                assumptions hold (60% chance)
              </Txt>
            </g>
          )}
          {/* 74 → 95: compounds;  74 → 64: worse than no skill */}
          {upArrow > 0.01 && (
            <g>
              <path d={`M575 ${countY - 26} H325`} fill="none" stroke={GREEN} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${upArrow} 1`} />
              <path d={`M325 ${countY - 26} l14 -10 M325 ${countY - 26} l14 10`} stroke={GREEN} strokeWidth={4} strokeLinecap="round" opacity={clamp(upArrow * 3 - 2)} />
              <Txt x={450} y={countY - 46} size={26} weight={750} color={GREEN} opacity={clamp(upArrow * 2 - 1)}>
                compounds
              </Txt>
            </g>
          )}
          {downArrow > 0.01 && (
            <g>
              <path d={`M705 ${countY - 26} H955`} fill="none" stroke={RED} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${downArrow} 1`} />
              <path d={`M955 ${countY - 26} l-14 -10 M955 ${countY - 26} l-14 10`} stroke={RED} strokeWidth={4} strokeLinecap="round" opacity={clamp(downArrow * 3 - 2)} />
              <Txt x={830} y={countY - 46} size={24} weight={750} color={RED} opacity={clamp(downArrow * 2 - 1)}>
                worse than no skill
              </Txt>
            </g>
          )}
          {/* line 5: the fresh run is where a skill shows its worth; the paper reruns the same task */}
          {pulse > 0.01 && pulse < 0.99 &&
            [0, 1, 2].map((g) => (
              <rect key={g} x={GRID_X[g] - 5.2 * GRID.pitch * gk} y={gTop - 8} width={10.4 * GRID.pitch * gk} height={10 * GRID.pitch * gk + 16} rx={14} fill="none" stroke={TEAL_M} strokeWidth={3} opacity={bump(pulse)} />
            ))}
          {sameTask > 0.01 && (
            <g opacity={sameTask}>
              <Workspace id={ID} x={290} y={418} w={320} h={70} glow={0.6} glowColor={TEAL_M}>
                <Txt x={450} y={463} size={28} weight={750} color={INK}>
                  paper: same task
                </Txt>
              </Workspace>
            </g>
          )}
          {unseen > 0.01 && (
            <g opacity={unseen}>
              <rect x={670} y={418} width={320} height={70} rx={20} fill="none" stroke={GREY_M} strokeWidth={2.5} strokeDasharray="10 8" />
              <Txt x={830} y={463} size={28} weight={750} color={GREY_M}>
                new tasks: untested
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================= line 6: both endings, and the door to the measured answer ================= */}
      {t >= T_L6 && (
        <g>
          <path d={`M180 ${120} v-14 H760 v14`} fill="none" stroke={INK} strokeWidth={3} opacity={clamp(ends * 2 - 1)} />
          <Txt x={470} y={90} size={34} weight={800} opacity={clamp(ends * 2 - 1)}>
            both endings
          </Txt>
          <Tag x={470} y={490} dashed opacity={clamp(ends * 2 - 1)}>
            toy example
          </Tag>
          {door > 0.01 && (
            <g opacity={door}>
              <path d="M880 470 V200 A150 150 0 0 1 1180 200 V470" fill="#121826" stroke={PURPLE_LIT} strokeWidth={3} />
              <path d="M880 470 V200 A150 150 0 0 1 1180 200 V470" fill="none" stroke={PURPLE_LIT} strokeWidth={14} opacity={0.12} />
              {MODELS.map((m, i) => (
                <Txt key={m} x={1030} y={208 + i * 50} size={24} weight={650} color={GREY_M} opacity={stag(door, i, 5, 2)}>
                  {m}
                </Txt>
              ))}
              <path d={`M780 300 h70`} stroke={PURPLE_LIT} strokeWidth={4} strokeLinecap="round" />
              <path d={`M850 300 l-14 -10 M850 300 l-14 10`} stroke={PURPLE_LIT} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {next > 0.01 && (
            <Txt x={1030} y={510} size={26} weight={750} color={PURPLE_LIT} opacity={next}>
              real agents: next chapter
            </Txt>
          )}
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
