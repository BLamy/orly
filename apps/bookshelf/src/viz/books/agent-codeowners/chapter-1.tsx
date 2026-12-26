// Agent CODEOWNERS, chapter 1: one changed file is scanned down a CODEOWNERS page; the last matching line wins and
// splits at its hash mark into a human owner the platform assigns and an agent a workflow reads.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_HI,
  AgentBadge,
  BLUE,
  BLUE_HI,
  CH,
  CastDefs,
  Chip,
  Code,
  Cross,
  DIM,
  Example,
  GREEN,
  GREY,
  Halo,
  INK,
  NIGHT,
  PersonBadge,
  RobotIcon,
  T,
  TEAL,
  TEAL_HI,
  Tick,
  Wire,
  agentBadgeWidth,
  clamp,
  lerp,
  mix,
  personBadgeWidth,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'agent-codeowners-1';

// ───────────── data (example names, from the plan) ─────────────
const ROWS = [
  { pattern: '*', owner: '@our-org/engineering' },
  { pattern: '/db/**', owner: '@our-org/database' },
  { pattern: '/prisma/**', owner: '@our-org/database' },
  { pattern: '/migrations/**', owner: '@our-org/database' },
  { pattern: '**/*.sql', owner: '@our-org/database' },
];
const DIR_LEN = 'prisma/migrations/20260820_add_event_status/'.length;
const COMMENT = 'agents:@claude/db-review';
const HASH_COL = 27; // '#' in "**/*.sql @our-org/database # agents:@claude/db-review"
const COMMENT_COL = 29;

// ───────────── layout ─────────────
const PAGE = { x: 100, y: 140, w: 760, h: 385 };
const ROW_FS = 30;
const PAT_X = 134;
const OWN_COL = 15;
const MARK_X = 818;
const NOTE_X = 892;
const rowY = (i: number) => 252 + i * 58;

// The pull request: a big card (line 0), then docked as a strip across the top.
const CARD = { x: 160, y: 170, w: 960, h: 300 };
const STRIP = { x: 60, y: 44, w: 1160, h: 68 };
const PATH_BIG = { x: 205, y: 318, fs: 30 };
const FILE_BIG = { x: 205, y: 392, fs: 62 };
const PATH_STRIP = { x: 296, y: 78, fs: 24 };

// The lifted winning line: big and centred while only its left part exists, then smaller to make room.
const BIG = { fs: 50, x: 640 - (28 * 50 * CH) / 2, y: 252 };
const SMALL = { fs: 34, x: 100, y: 246 };
const BADGE_Y = 378;
const LABEL_Y = 462;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const card = tl.channel('card', 0);
  const fileHi = tl.channel('fileHi', 0);
  const dock = tl.channel('dock', 0);
  const page = tl.channel('page', 0);
  const base = tl.channel('base', 0);
  const beamO = tl.channel('beamO', 0);
  const beamY = tl.channel('beamY', 0);
  const rows = tl.channel('rows', 0);
  const marks = [0, 1, 2, 3, 4].map((i) => tl.channel(`mark${i}`, 0));
  const notes = [0, 1, 2, 3, 4].map((i) => tl.channel(`note${i}`, 0));
  const noMatch1 = tl.channel('noMatch1', 0);
  const noMatch3 = tl.channel('noMatch3', 0);
  const nested = tl.channel('nested', 0);
  const hiPrisma = tl.channel('hiPrisma', 0);
  const hiSql = tl.channel('hiSql', 0);
  const answer = tl.channel('answer', 0);
  const lastWin = tl.channel('lastWin', 0);
  const lastWords = tl.channel('lastWords', 0);
  const lift = tl.channel('lift', 0);
  const shrink = tl.channel('shrink', 0);
  const pageGone = tl.channel('pageGone', 0);
  const hash = tl.channel('hash', 0);
  const leftGlow = tl.channel('leftGlow', 0);
  const sees = tl.channel('sees', 0);
  const human = tl.channel('human', 0);
  const comment = tl.channel('comment', 0);
  const ignored = tl.channel('ignored', 0);
  const workflow = tl.channel('workflow', 0);
  const tealLight = tl.channel('tealLight', 0);
  const agent = tl.channel('agent', 0);
  const finale = tl.channel('finale', 0);
  const assigns = tl.channel('assigns', 0);
  const reads = tl.channel('reads', 0);

  const D = voice.duration;
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 — the pull request drops in; its file name pulses.
  tl.tween(card, 1, { at: 0.05, dur: 0.7, ease: ease.enter });
  tl.tween(fileHi, 1, { at: voice.on(0, 'migration') - 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(fileHi, 0, { at: voice.end(0) + 0.2, dur: 0.6, ease: ease.move });

  // 1 — the page rises, the card docks as a strip; read from the base; the scan begins.
  tl.tween(dock, 1, { at: voice.at(1), dur: 1.1, ease: ease.move });
  tl.tween(page, 1, { at: voice.on(1, 'ownership'), dur: 1.1, ease: ease.move });
  tl.tween(rows, 2, { at: voice.on(1, 'ownership') + 0.5, dur: 0.8, ease: ease.enter });
  tl.tween(base, 1, { at: voice.on(1, 'base branch') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(beamO, 1, { at: voice.on(1, 'checks') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(marks[0], 1, { at: voice.on(1, 'pattern'), dur: 0.5, ease: ease.enter });
  tl.tween(notes[0], 1, { at: voice.on(1, 'pattern'), dur: 0.4, ease: ease.enter });
  tl.tween(notes[0], 0, { at: voice.end(1) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(beamY, 1, { at: voice.on(1, 'in file order'), dur: 0.9, ease: ease.move });

  // 2 — /db/** : the pattern wants a top-level db/, the file starts with prisma/.
  tl.tween(notes[1], 1, { at: voice.on(2, 'database folder') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(marks[1], 1, { at: voice.on(2, "doesn't match"), dur: 0.5, ease: ease.enter });
  tl.tween(noMatch1, 1, { at: voice.on(2, "doesn't match"), dur: 0.4, ease: ease.enter });
  tl.tween(notes[1], 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(noMatch1, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.move });

  // 3 — /prisma/** matches: prisma/ lights green, an answer appears for a moment.
  tl.tween(rows, 3, { at: voice.at(3) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(beamY, 2, { at: voice.at(3), dur: 0.7, ease: ease.move });
  tl.tween(notes[2], 1, { at: voice.on(3, 'prisma folder'), dur: 0.5, ease: ease.enter });
  tl.tween(hiPrisma, 1, { at: voice.on(3, 'does match'), dur: 0.4, ease: ease.enter });
  tl.tween(marks[2], 1, { at: voice.on(3, 'does match'), dur: 0.5, ease: ease.enter });
  tl.tween(answer, 1, { at: voice.on(3, 'database review') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(answer, 0, { at: voice.end(3) + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(notes[2], 0, { at: voice.end(3) + 0.15, dur: 0.4, ease: ease.move });
  tl.tween(hiPrisma, 0, { at: voice.end(3) + 0.15, dur: 0.5, ease: ease.move });

  // 4 — /migrations/** doesn't match: the file's migrations/ is nested inside prisma/.
  tl.tween(rows, 4, { at: voice.at(4) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(beamY, 3, { at: voice.at(4), dur: 0.7, ease: ease.move });
  tl.tween(marks[3], 1, { at: voice.on(4, "doesn't match"), dur: 0.5, ease: ease.enter });
  tl.tween(noMatch3, 1, { at: voice.on(4, "doesn't match"), dur: 0.4, ease: ease.enter });
  tl.tween(nested, 1, { at: voice.on(4, 'nested') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(noMatch3, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(nested, 0, { at: voice.end(4) + 0.1, dur: 0.4, ease: ease.move });

  // 5 — **/*.sql matches too; the last matching line wins.
  tl.tween(rows, 5, { at: voice.at(5) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(beamY, 4, { at: voice.at(5), dur: 0.7, ease: ease.move });
  tl.tween(hiSql, 1, { at: voice.on(5, 'dot sql') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(marks[4], 1, { at: voice.on(5, 'matches'), dur: 0.5, ease: ease.enter });
  tl.tween(notes[4], 1, { at: voice.on(5, 'matches'), dur: 0.4, ease: ease.enter });
  tl.tween(lastWin, 1, { at: voice.on(5, 'last matching') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lastWords, 1, { at: voice.on(5, 'last matching') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — the winning line lifts out, big; before the '#', the platform sees a human owner.
  const t6 = voice.on(6, 'this line wins');
  tl.tween(lastWords, 0, { at: t6 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(notes[4], 0, { at: t6 - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(beamO, 0, { at: t6, dur: 0.5, ease: ease.move });
  tl.tween(pageGone, 1, { at: t6, dur: 0.8, ease: ease.move });
  tl.tween(lift, 1, { at: t6, dur: 1.3, ease: ease.move });
  tl.tween(leftGlow, 1, { at: voice.on(6, 'before'), dur: 0.6, ease: ease.enter });
  tl.tween(hash, 1, { at: voice.on(6, 'hash mark') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(sees, 1, { at: voice.on(6, 'what the platform'), dur: 0.5, ease: ease.enter });
  tl.tween(human, 1, { at: voice.on(6, 'human owner') - 0.1, dur: 0.8, ease: ease.move });

  // 7 — the line makes room; after the '#': a comment the platform ignores, which a workflow reads.
  tl.tween(shrink, 1, { at: voice.at(7) - 0.15, dur: 1.0, ease: ease.move });
  tl.tween(comment, 1, { at: voice.at(7) + 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(ignored, 1, { at: voice.on(7, 'ignores') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(workflow, 1, { at: voice.on(7, 'automated') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(tealLight, 1, { at: voice.on(7, 'workflow'), dur: 0.7, ease: ease.move });
  tl.tween(agent, 1, { at: voice.on(7, 'watching') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ignored, 0, { at: voice.end(7) + 0.15, dur: 0.5, ease: ease.move });

  // 8 — one line, two readers.
  tl.tween(finale, 1, { at: voice.on(8, 'two readers') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(assigns, 1, { at: voice.on(8, 'platform assigns') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reads, 1, { at: voice.on(8, 'workflow reads') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, card, fileHi, dock, page, base, beamO, beamY, rows, marks, notes, noMatch1, noMatch3, nested,
    hiPrisma, hiSql, answer, lastWin, lastWords, lift, shrink, pageGone, hash, leftGlow, sees, human, comment,
    ignored, workflow, tealLight, agent, finale, assigns, reads,
  };
}
const scene = buildScene();

/** A dashed rounded outline around a run of monospace characters. */
function Outline({ x, y, fs, n, color, o = 1, dash = '7 6' }: { x: number; y: number; fs: number; n: number; color: string; o?: number; dash?: string }) {
  if (o <= 0.01) return null;
  return <rect x={x - 6} y={y - fs * 0.72} width={n * fs * CH + 12} height={fs * 1.44} rx={8} fill="none" stroke={color} strokeWidth={2.5} strokeDasharray={dash} opacity={o} />;
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const t = life * voice.duration;
  const card = s.get(scene.card);
  const fileHi = s.get(scene.fileHi);
  const dock = smooth(s.get(scene.dock));
  const page = s.get(scene.page);
  const base = s.get(scene.base);
  const beamO = s.get(scene.beamO);
  const beamY = s.get(scene.beamY);
  const rows = s.get(scene.rows);
  const marks = scene.marks.map((c) => s.get(c));
  const notes = scene.notes.map((c) => s.get(c));
  const noMatch1 = s.get(scene.noMatch1);
  const noMatch3 = s.get(scene.noMatch3);
  const nested = s.get(scene.nested);
  const hiPrisma = s.get(scene.hiPrisma);
  const hiSql = s.get(scene.hiSql);
  const answer = s.get(scene.answer);
  const lastWin = s.get(scene.lastWin);
  const lastWords = s.get(scene.lastWords);
  const L = smooth(s.get(scene.lift));
  const S = s.get(scene.shrink);
  const pageGone = s.get(scene.pageGone);
  const hash = s.get(scene.hash);
  const leftGlow = s.get(scene.leftGlow);
  const sees = s.get(scene.sees);
  const human = s.get(scene.human);
  const comment = s.get(scene.comment);
  const ignored = s.get(scene.ignored);
  const workflow = s.get(scene.workflow);
  const tealLight = s.get(scene.tealLight);
  const agent = s.get(scene.agent);
  const finale = s.get(scene.finale);
  const assigns = s.get(scene.assigns);
  const reads = s.get(scene.reads);

  // ── the pull request: big card → strip ──
  const stripO = card * (1 - pageGone);
  const drop = (1 - card) * -60;
  const cx = lerp(CARD.x, STRIP.x, dock);
  const cy = lerp(CARD.y, STRIP.y, dock) + drop;
  const cw = lerp(CARD.w, STRIP.w, dock);
  const chh = lerp(CARD.h, STRIP.h, dock);
  const pfs = lerp(PATH_BIG.fs, PATH_STRIP.fs, dock);
  const px = lerp(PATH_BIG.x, PATH_STRIP.x, dock);
  const py = lerp(PATH_BIG.y, PATH_STRIP.y, dock) + drop;
  const ffs = lerp(FILE_BIG.fs, PATH_STRIP.fs, dock);
  const fx = lerp(FILE_BIG.x, PATH_STRIP.x + DIR_LEN * PATH_STRIP.fs * CH, dock);
  const fy = lerp(FILE_BIG.y, PATH_STRIP.y, dock) + drop;
  const pulse = fileHi * (0.6 + 0.4 * Math.sin(t * 7));
  const segX = (i: number) => px + i * pfs * CH;
  const fileX = (i: number) => fx + i * ffs * CH;
  const fileColor = mix(AMBER_HI, '#fff1d6', pulse);

  // ── the page ──
  const pageY = (1 - smooth(page)) * 420;
  const pageO = clamp(page * 1.6) * (1 - pageGone);
  const breathe = Math.sin(t * 1.3);
  const bY = rowY(beamY) + pageY + breathe * 1.5;

  // ── the winning line: row → big → small ──
  const lfs = lerp(lerp(ROW_FS, BIG.fs, L), SMALL.fs, S);
  const lx0 = lerp(lerp(PAT_X, BIG.x, L), SMALL.x, S);
  const ly = lerp(lerp(rowY(4) + pageY + breathe * 1.5, BIG.y, L), SMALL.y, S);
  const ownCol = lerp(OWN_COL, 9, L);
  const col = (c: number) => lx0 + c * lfs * CH;
  const leftCx = col(13);
  const rightCx = col(COMMENT_COL + COMMENT.length / 2);
  const hashX = col(HASH_COL) + lfs * CH * 0.5;

  const humanW = personBadgeWidth('@our-org/database', 28);
  const agentW = agentBadgeWidth('@claude/db-review', 28);
  const hY = lerp(ly + 20, BADGE_Y, smooth(human));
  const aY = lerp(ly + 20, BADGE_Y, smooth(agent));
  const wfW = lerp(230, 340, reads);
  const wfCx = lerp(1460, rightCx, smooth(workflow));
  const commentChars = Math.round(comment * COMMENT.length);
  const commentColor = mix(GREY, TEAL_HI, tealLight);
  const wireO = 0.6 + 0.4 * finale;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-beam`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={AMBER} stopOpacity="0.42" />
          <stop offset="0.35" stopColor={AMBER} stopOpacity="0.16" />
          <stop offset="1" stopColor={AMBER} stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* ───────── the page ───────── */}
      {pageO > 0.01 && (
        <g opacity={pageO} transform={`translate(0, ${pageY + breathe * 1.5})`}>
          <Halo id={ID} tone="teal" x={PAGE.x + PAGE.w / 2} y={PAGE.y + PAGE.h / 2} rx={PAGE.w * 0.75} ry={PAGE.h * 0.8} o={0.55} />
          <rect x={PAGE.x + 8} y={PAGE.y + 10} width={PAGE.w} height={PAGE.h} rx={18} fill="#000" opacity={0.35} />
          <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={18} fill={`url(#${ID}-page)`} stroke={TEAL} strokeOpacity={0.55} strokeWidth={2} />
          <rect x={PAGE.x} y={PAGE.y + 14} width={7} height={PAGE.h - 28} rx={3} fill={TEAL} />
          <T x={PAT_X} y={PAGE.y + 42} size={28} mono weight={700} color={TEAL_HI}>
            .github/CODEOWNERS
          </T>
          <line x1={PAGE.x + 24} x2={PAGE.x + PAGE.w - 24} y1={PAGE.y + 74} y2={PAGE.y + 74} stroke={TEAL} strokeOpacity={0.35} strokeWidth={2} />
          {ROWS.map((_, i) => (
            <line key={i} x1={PAGE.x + 24} x2={PAGE.x + PAGE.w - 24} y1={rowY(i) + 29} y2={rowY(i) + 29} stroke={TEAL} strokeOpacity={0.1} strokeWidth={1.5} />
          ))}
        </g>
      )}

      {/* base-branch badge pinned on the page's top edge */}
      {base > 0.01 && pageO > 0.01 && (
        <g opacity={pageO} transform={`translate(${PAGE.x + PAGE.w - 30}, ${PAGE.y + pageY}) scale(${0.6 + 0.4 * base})`}>
          <Chip x={0} y={0} text="read from the base branch" color={TEAL_HI} fill="#0f3a38" size={22} anchor="end" o={clamp(base * 2)} />
        </g>
      )}

      {/* the scanning beam: the changed file being tested against one row */}
      {beamO * pageO > 0.01 && (
        <g opacity={beamO * pageO}>
          <rect x={PAGE.x + 14} y={bY - 27} width={PAGE.w - 28} height={54} rx={12} fill={`url(#${ID}-beam)`} stroke={AMBER} strokeOpacity={0.55 + 0.25 * breathe} strokeWidth={2} />
          <path d={`M${PAGE.x - 26},${bY - 16} L${PAGE.x - 2},${bY} L${PAGE.x - 26},${bY + 16} Z`} fill={AMBER} />
        </g>
      )}

      {/* rows 1–4 (row 5 is drawn below, as the line that wins) */}
      {ROWS.slice(0, 4).map((r, i) => {
        const appear = clamp(rows - i);
        const o = appear * pageO;
        if (o <= 0.01) return null;
        const y = rowY(i) + pageY + breathe * 1.5;
        const markO = i === 2 || i === 0 ? 1 - 0.65 * lastWin : 1;
        return (
          <g key={i} opacity={o} transform={`translate(${(1 - appear) * 24}, 0)`}>
            <Code x={PAT_X} y={y} size={ROW_FS} runs={[{ text: r.pattern, color: INK }, { text: r.owner, color: BLUE_HI, col: OWN_COL }]} />
            {i === 1 || i === 3 ? <Cross x={MARK_X} y={y} s={26} color={GREY} u={marks[i]} w={6} o={markO} /> : <Tick x={MARK_X} y={y} s={32} color={GREEN} u={marks[i]} w={6.5} o={markO} />}
          </g>
        );
      })}

      {/* row 5: framed when it wins, then lifted out */}
      {clamp(rows - 4) > 0.01 && (
        <g opacity={clamp(rows - 4)} transform={`translate(${(1 - clamp(rows - 4)) * 24}, 0)`}>
          {lastWin > 0.01 && L < 0.99 && (
            <rect x={PAGE.x + 12} y={ly - 28} width={PAGE.w - 24} height={56} rx={12} fill={GREEN} fillOpacity={0.08 * lastWin} stroke={GREEN} strokeWidth={4.5} opacity={lastWin * (1 - L) * pageO} />
          )}
          <Tick x={MARK_X} y={ly} s={32} color={GREEN} u={marks[4]} w={6.5} o={1 - L} />
          {leftGlow > 0.01 && (
            <g opacity={leftGlow}>
              <Halo id={ID} tone="blue" x={leftCx} y={ly} rx={lfs * 9} ry={lfs * 2.2} o={0.75 + 0.25 * breathe} />
              <rect x={lx0 - 16} y={ly - lfs * 0.95} width={col(HASH_COL - 1) - lx0 + 32} height={lfs * 1.9} rx={14} fill={BLUE} fillOpacity={0.16} stroke={BLUE} strokeWidth={2.5} />
            </g>
          )}
          {tealLight > 0.01 && (
            <g opacity={tealLight}>
              <Halo id={ID} tone="teal" x={rightCx} y={ly} rx={300} ry={70} o={0.75 - 0.25 * breathe} />
              <rect x={col(COMMENT_COL) - 12} y={ly - lfs * 0.95} width={COMMENT.length * lfs * CH + 24} height={lfs * 1.9} rx={14} fill={TEAL} fillOpacity={0.14} stroke={TEAL} strokeWidth={2.5} />
            </g>
          )}
          <Code
            x={lx0}
            y={ly}
            size={lfs}
            runs={[
              { text: ROWS[4].pattern, color: INK },
              { text: ROWS[4].owner, color: mix(BLUE_HI, '#dbe6ff', leftGlow), col: ownCol },
              ...(L > 0.5 ? [{ text: '#', color: mix(DIM, INK, hash), col: HASH_COL }] : []),
              ...(commentChars > 0 ? [{ text: COMMENT.slice(0, commentChars), color: commentColor, col: COMMENT_COL }] : []),
            ]}
          />
        </g>
      )}

      {/* the hash mark divides the line */}
      {hash > 0.01 && <line x1={hashX} x2={hashX} y1={ly - 70} y2={ly - 70 + 330 * hash} stroke={INK} strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="8 8" />}

      {/* last match: a thick arrow down the gutter, from the first line to the last */}
      {lastWin > 0.01 && pageO > 0.01 && (
        <g opacity={pageO}>
          <Wire a={[66, rowY(0) + pageY]} b={[66, rowY(4) + pageY - 18]} u={lastWin} color={GREEN} w={7} />
          {lastWin > 0.85 && <path d={`M52,${rowY(4) + pageY - 24} L66,${rowY(4) + pageY - 2} L80,${rowY(4) + pageY - 24} Z`} fill={GREEN} opacity={(lastWin - 0.85) / 0.15} />}
        </g>
      )}

      {/* ───────── notes beside the rows ───────── */}
      <T x={NOTE_X} y={rowY(0) + pageY} size={26} color={GREEN} weight={600} o={notes[0] * pageO}>
        matches every file
      </T>
      {notes[1] * pageO > 0.01 && (
        <g opacity={notes[1] * pageO}>
          <Outline x={NOTE_X + 6} y={rowY(1) - 22} fs={28} n={3} color={DIM} />
          <T x={NOTE_X + 6} y={rowY(1) - 22} size={28} mono weight={600} color={INK}>
            db/
          </T>
          <T x={NOTE_X + 90} y={rowY(1) - 22} size={24} color={DIM}>
            at the top of the repo
          </T>
        </g>
      )}
      <T x={NOTE_X + 6} y={rowY(1) + 24} size={28} color={GREY} weight={700} o={noMatch1 * pageO}>
        no match
      </T>
      <T x={NOTE_X} y={rowY(2) - 26} size={25} color={GREEN} weight={600} o={notes[2] * pageO}>
        everything inside prisma/
      </T>
      {answer > 0.01 && pageO > 0.01 && (
        <g transform={`translate(${NOTE_X + 28}, ${rowY(2) + 30}) scale(${0.7 + 0.3 * Math.min(1, answer)})`}>
          <PersonBadge id={ID} x={0} y={0} name="@our-org/database" size={22} o={clamp(answer) * pageO} />
        </g>
      )}
      <T x={NOTE_X + 6} y={rowY(3) - 24} size={28} color={GREY} weight={700} o={noMatch3 * pageO}>
        no match
      </T>
      <T x={NOTE_X + 6} y={rowY(3) + 20} size={24} color={DIM} o={clamp(nested * 2) * pageO}>
        migrations/ is inside prisma/
      </T>
      <T x={NOTE_X} y={rowY(4) - 44} size={25} color={GREEN} weight={600} o={notes[4] * pageO}>
        ends in .sql: match
      </T>
      <T x={NOTE_X} y={rowY(4) + 2} size={34} color={GREEN} weight={800} o={lastWords * pageO}>
        last match wins
      </T>

      {/* ───────── the pull request ───────── */}
      {stripO > 0.01 && (
        <g opacity={stripO}>
          <Halo id={ID} tone="amber" x={cx + cw / 2} y={cy + chh / 2} rx={cw * 0.62} ry={chh * 1.1 + 20} o={0.55 + pulse * 0.4} />
          <rect x={cx} y={cy} width={cw} height={chh} rx={lerp(22, 16, dock)} fill={`url(#${ID}-amber)`} stroke={AMBER} strokeWidth={3} />
          <Chip x={lerp(CARD.x + 40, STRIP.x + 22, dock)} y={lerp(CARD.y + 52, STRIP.y + STRIP.h / 2, dock) + drop} text="pull request" color={AMBER_HI} fill="#5a3b12" size={lerp(26, 21, dock)} />
          <T x={CARD.x + CARD.w - 40} y={CARD.y + 52 + drop} size={26} anchor="end" color={DIM} o={1 - clamp(dock * 2.5)}>
            1 file changed
          </T>
          <Code
            x={px}
            y={py}
            size={pfs}
            runs={[
              { text: 'prisma/', color: mix(INK, GREEN, hiPrisma) },
              { text: 'migrations/', color: INK },
              { text: '20260820_add_event_status/', color: mix(INK, DIM, dock) },
            ]}
          />
          {hiPrisma > 0.01 && <rect x={segX(0)} y={py + pfs * 0.66} width={7 * pfs * CH} height={4} rx={2} fill={GREEN} opacity={hiPrisma} />}
          <Outline x={segX(7)} y={py} fs={pfs} n={11} color={GREY} o={nested} dash="5 5" />
          {nested > 0.01 && (
            <g opacity={nested}>
              <path d={`M${segX(0)},${py + 24} V${py + 36} H${segX(7) - 8}`} fill="none" stroke={GREY} strokeWidth={2.5} />
              <path d={`M${segX(7) - 16},${py + 30} L${segX(7) - 6},${py + 36} L${segX(7) - 16},${py + 42}`} fill="none" stroke={GREY} strokeWidth={2.5} />
            </g>
          )}
          <Code x={fx} y={fy} size={ffs} weight={700} runs={[{ text: 'migration', color: fileColor }, { text: '.sql', color: mix(fileColor, GREEN, hiSql) }]} />
          {hiSql > 0.01 && <rect x={fileX(9)} y={fy + ffs * 0.66} width={4 * ffs * CH} height={4} rx={2} fill={GREEN} opacity={hiSql} />}
          {pulse > 0.01 && <rect x={fileX(0) - 12} y={fy - ffs * 0.72} width={13 * ffs * CH + 24} height={ffs * 1.44} rx={12} fill="none" stroke={AMBER_HI} strokeWidth={3} opacity={pulse} />}
        </g>
      )}
      <Example x={STRIP.x + STRIP.w} y={lerp(CARD.y + CARD.h + 34, STRIP.y + STRIP.h + 22, dock) + drop} anchor="end" o={card * (1 - pageGone)} />
      <Example x={SMALL.x} y={172} o={clamp(pageGone * 2 - 1)} />

      {/* "the platform ignores this" stamp over the comment */}
      {ignored > 0.01 && (
        <g opacity={clamp(ignored)} transform={`translate(${rightCx}, ${ly - 76}) rotate(-4) scale(${1.3 - 0.3 * Math.min(1, ignored)})`}>
          <rect x={-210} y={-24} width={420} height={48} rx={10} fill="none" stroke={GREY} strokeWidth={3} />
          <T x={0} y={1} size={26} anchor="middle" weight={700} color={GREY}>
            the platform ignores this
          </T>
        </g>
      )}

      {/* wires from the line to its readers (behind the badges) */}
      {human > 0.3 && <Wire a={[leftCx, ly + lfs]} b={[leftCx, hY - 34]} color={BLUE} w={3} o={wireO} dash={finale > 0.5 ? undefined : '6 6'} />}
      {agent > 0.3 && <Wire a={[rightCx, ly + lfs]} b={[rightCx, aY - 32]} color={TEAL} w={3} o={wireO} dash={finale > 0.5 ? undefined : '6 6'} />}
      {workflow > 0.01 && tealLight > 0.01 && tealLight < 0.999 && (
        <path d={`M${wfCx - 60},${LABEL_Y - 30} L${col(COMMENT_COL)},${ly + 34} L${col(53)},${ly + 34} L${wfCx + 60},${LABEL_Y - 30} Z`} fill={TEAL} opacity={0.2 * Math.sin(tealLight * Math.PI)} />
      )}

      {/* left reader: the human owner, and what reads it */}
      <PersonBadge id={ID} x={leftCx - humanW / 2 + 32} y={hY} name="@our-org/database" size={28} o={clamp(human * 2)} glow={finale} />
      <T x={leftCx} y={LABEL_Y} size={28} anchor="middle" color={BLUE_HI} weight={600} o={sees * (1 - assigns)}>
        what the platform sees
      </T>
      <T x={leftCx} y={LABEL_Y} size={30} anchor="middle" color={BLUE_HI} weight={700} o={assigns}>
        the platform assigns
      </T>

      {/* right reader: the agent, and the workflow that reads it */}
      <AgentBadge id={ID} x={rightCx - agentW / 2 + 29} y={aY} name="@claude/db-review" size={28} o={clamp(agent * 2)} glow={finale} />
      {workflow > 0.01 && (
        <g opacity={clamp(workflow * 1.5)}>
          <rect x={wfCx - wfW / 2} y={LABEL_Y - 30} width={wfW} height={60} rx={12} fill="#0f3a38" stroke={TEAL} strokeWidth={3} />
          <rect x={wfCx - wfW / 2 + 8} y={LABEL_Y - 22} width={44} height={44} rx={8} fill={TEAL} />
          <RobotIcon x={wfCx - wfW / 2 + 30} y={LABEL_Y + 2} s={34} color={NIGHT} eye={TEAL} />
          <T x={wfCx - wfW / 2 + 66} y={LABEL_Y + 1} size={28} weight={700} color={TEAL_HI} o={1 - reads}>
            workflow
          </T>
          <T x={wfCx - wfW / 2 + 66} y={LABEL_Y + 1} size={28} weight={700} color={TEAL_HI} o={reads}>
            the workflow reads
          </T>
        </g>
      )}
      <T x={640} y={124} size={36} anchor="middle" weight={700} color={INK} o={finale}>
        one line, two readers
      </T>
    </Camera>
  );
}
export const vizScene = () => scene;
