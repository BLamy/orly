// The Next Useful Action, chapter 2: 66 violet dots grow into a fan of everything a model could write, fold into a
// pool, and pour over four menu tiles lifted off the page; the same dots re-pour for the task, for a legal but wrong
// top pick, for an unsure tile and for a missing target, and settle heaped on tile B beside a small escape tile.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  BAD,
  Cross,
  DIM,
  DOTS,
  Dot,
  ExampleTag,
  GOOD,
  Glow,
  INK,
  NotYet,
  PAGE_H,
  PAGE_W,
  PROMISE,
  ProfilePage,
  SKY,
  SOFT,
  Shelf,
  TILES,
  TRAY,
  Tile,
  Txt,
  UnsureText,
  VIOLET,
  clamp01,
  ctrlRect,
  heap,
  heapTop,
  lerp,
  mono,
  pour,
  span,
  ui,
  win,
} from './cast';
import type { Place } from './cast';

const voice = voiceTrack(recording);
const UID = 'next-useful-action-2';
const D = voice.duration;

// ── the words ──────────────────────────────────────────────────────────────
const tWrite = voice.on(0, 'write');
const tParticular = voice.on(0, 'particular');
const tPage0 = voice.on(0, 'page');
const tSmaller0 = voice.on(0, 'much smaller');
const tUseful0 = voice.on(0, 'useful moves');
const tTurn = voice.on(1, 'turn');
const tMenu1 = voice.on(1, 'menu');
const tLegal = voice.on(1, 'legal');
const tRank = voice.on(1, 'rank');
const tL2 = voice.at(2);
const tOpening = voice.on(2, 'opening');
const tFocusing = voice.on(2, 'focusing');
const tDisabled = voice.on(2, 'disabled');
const tMasq = voice.on(2, 'masquerade');
const tL3 = voice.at(3);
const tPageCard = voice.on(3, 'page');
const tRecent = voice.on(3, 'recent');
const tExplicit = voice.on(3, 'explicit');
const tChange = voice.on(3, 'change');
const tButtons = voice.on(3, 'buttons');
const tL4 = voice.at(4);
const tSmaller = voice.on(4, 'smaller');
const tAnswer = voice.on(4, 'answer');
const tWhether = voice.on(4, 'Whether');
const tFaster = voice.on(4, 'faster');
const tL5 = voice.at(5);
const tPerfectly = voice.on(5, 'perfectly');
const tWrong = voice.on(5, 'wrong');
const tValid = voice.on(5, 'valid');
const tRight = voice.on(5, 'right');
const tL6 = voice.at(6);
const tSay = voice.on(6, 'say');
const tUnsure = voice.on(6, 'unsure');
const tUsefulAct = voice.on(6, 'useful');
const tL7 = voice.at(7);
const tShorter = voice.on(7, 'shorter');
const tEscape = voice.on(7, 'escape');

// ── geometry ───────────────────────────────────────────────────────────────
const PAGE: Place = { x: 70, y: 150, s: 1 };
const { tileW: TILE_W, tileH: TILE_H, tileY: TILE_Y, baseY: BASE_Y } = TRAY;
const POOL = { x: 870, y: 250 };

// the scores, out of 66 (made-up)
const PAGE_ONLY = [18, 14, 14, 20, 0];
const WITH_TASK = [8, 44, 6, 8, 0];
const NEAR_TIE = [6, 22, 6, 22, 10];
const MISSING = [10, 0, 8, 10, 38];
const PROMISE5 = PROMISE;

// the fan of everything it could write: 66 nodes in five generations, the root at the bottom
const LEVELS = [1, 3, 8, 18, 36];
const RADII = [0, 105, 205, 295, 380];
const FAN_ROOT = { x: 640, y: 492 };
const LEVEL_OF: number[] = [];
const PARENT: number[] = [];
{
  let start = 0;
  LEVELS.forEach((n, L) => {
    for (let k = 0; k < n; k++) {
      LEVEL_OF.push(L);
      if (L === 0) PARENT.push(-1);
      else {
        const prevStart = start - LEVELS[L - 1];
        PARENT.push(prevStart + Math.floor((k * LEVELS[L - 1]) / n));
      }
    }
    start += n;
  });
}
const ANGLE: number[] = new Array(DOTS).fill(0);
{
  const leaves0 = DOTS - LEVELS[4];
  for (let k = 0; k < LEVELS[4]; k++) ANGLE[leaves0 + k] = ((-82 + (164 * k) / (LEVELS[4] - 1)) * Math.PI) / 180;
  for (let i = leaves0 - 1; i >= 0; i--) {
    const kids = PARENT.map((p, j) => (p === i ? j : -1)).filter((j) => j >= 0);
    ANGLE[i] = kids.length ? kids.reduce((a, j) => a + ANGLE[j], 0) / kids.length : 0;
  }
}
const FAN_BIG: [number, number][] = Array.from({ length: DOTS }, (_, i) => {
  const r = RADII[LEVEL_OF[i]];
  return [FAN_ROOT.x + r * Math.sin(ANGLE[i]), FAN_ROOT.y - r * Math.cos(ANGLE[i])];
});
const FAN_SMALL: [number, number][] = FAN_BIG.map(([x, y]) => [870 + (x - 640) * 0.62, 300 + (y - 280) * 0.62]);
// the pool: a tight round cluster
const POOL_AT: [number, number][] = Array.from({ length: DOTS }, (_, i) => {
  const a = i * 2.39996;
  const r = 10.5 * Math.sqrt(i + 0.5);
  return [POOL.x + r * Math.cos(a), POOL.y + r * Math.sin(a) * 0.85];
});

/** the slot centres: four tiles, then five once the unsure tile has arrived, then all five in the middle */
const tSlide = tSay - 0.5;
const tCentre = tL7 + 0.2;
function slotsAt(T: number): number[] {
  const u = win(T, tSlide, 0.8, ease.move);
  const c = win(T, tCentre, 1.2, ease.move);
  return TRAY.slots5.map((x5, i) => lerp(lerp(TRAY.slots4[i] ?? x5 + 170, x5, u), TRAY.centred5[i], c));
}

// where the dots are: a chain of arrangements, each poured from the one before
type Arr = (T: number) => [number, number][];
const heapAt = (counts: number[]) => (T: number) => heap(counts, slotsAt(T), BASE_Y);
const STEPS: { at: number; dur: number; to: Arr; lift: number; counts?: number[] }[] = [
  { at: tParticular, dur: 1.0, to: () => FAN_SMALL, lift: 0 },
  { at: tUseful0 - 0.2, dur: 1.4, to: () => POOL_AT, lift: 0 },
  { at: tRank - 0.05, dur: 1.6, to: heapAt(PAGE_ONLY), lift: 70, counts: PAGE_ONLY },
  { at: tChange, dur: 1.6, to: heapAt(WITH_TASK), lift: 70, counts: WITH_TASK },
  { at: tL5 + 0.2, dur: 1.6, to: heapAt(PAGE_ONLY), lift: 70, counts: PAGE_ONLY },
  { at: tUnsure - 0.9, dur: 1.5, to: heapAt(NEAR_TIE), lift: 70, counts: NEAR_TIE },
  { at: tUsefulAct + 0.3, dur: 1.5, to: heapAt(MISSING), lift: 70, counts: MISSING },
  { at: tShorter - 0.1, dur: 1.6, to: heapAt(PROMISE5), lift: 70, counts: PROMISE5 },
];
function dotsAt(T: number): [number, number][] {
  let pos: [number, number][] = FAN_BIG;
  for (const st of STEPS) {
    if (T < st.at) break;
    const to = st.to(T);
    const u = clamp01((T - st.at) / st.dur);
    pos =
      st.lift === 0
        ? pos.map(([x, y], i) => {
            const k = ease.move(clamp01(u * 1.4 - (i / DOTS) * 0.4));
            return [lerp(x, to[i][0], k), lerp(y, to[i][1], k)];
          })
        : pour(pos, to, u, st.lift);
  }
  return pos;
}
/** the counts the heaps show at T: they change once the pour has mostly landed */
function countsAt(T: number): number[] | null {
  let c: number[] | null = null;
  for (const st of STEPS) if (st.counts && T >= st.at + st.dur * 0.75) c = st.counts;
  return c;
}
/** the counts step aside while the dots are in the air */
function countsOp(T: number): number {
  let op = 1;
  for (const st of STEPS) {
    if (!st.counts) continue;
    op = Math.min(op, 1 - span(T, st.at, st.at + st.dur * 0.75, 0.2, 0.25));
  }
  return op;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const LONG = ['click the Display name', 'text box in the', 'profile form'];
const LONG_N = LONG.join('').length;

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const slots = slotsAt(T);
  const dots = dotsAt(T);
  const counts = countsAt(T);
  const cOp = countsOp(T);

  // ── the page: here until line 4 ──
  const pageGone = win(T, tL3, 0.7, ease.move);
  const pageOp = win(T, tPage0 - 0.35, 0.6) * (1 - pageGone);
  const place: Place = { x: PAGE.x - pageGone * 60, y: PAGE.y + Math.sin(T * 0.8) * 2, s: 1 };
  const fourGlow = span(T, tSmaller0, tTurn, 0.4, 0.5);
  const glowA = span(T, tOpening, tFocusing, 0.3, 0.4);
  const glowB = span(T, tFocusing, tDisabled, 0.3, 0.4);
  const glow = { menu: Math.max(fourGlow, glowA), name: Math.max(fourGlow, glowB), email: fourGlow, signout: fourGlow };

  // ── the fan ──
  const edgesOp = (1 - win(T, tUseful0 - 0.3, 0.6)) * 0.5;
  const grown = (i: number) => win(T, LEVEL_OF[i] * 0.38, 0.45);
  const anyOp = span(T, tWrite - 0.1, tUseful0 + 0.2, 0.5, 0.5);
  const toSmall = win(T, tParticular, 1.0, ease.move);

  // ── the tiles ──
  const lift = (i: number) => win(T, tTurn + i * 0.22, 1.0, ease.move);
  const unsureIn = win(T, tSay - 0.1, 0.7, ease.move);
  const missingB = span(T, tUsefulAct - 0.1, tL7 + 0.2, 0.5, 0.6);
  const chosenB = Math.max(glowB, win(T, tShorter + 0.4, 0.6));
  const goodB = span(T, tRight - 0.1, tL6, 0.4, 0.5);
  const badD = span(T, tPerfectly - 0.1, tL6, 0.4, 0.5);
  const glowTile = [glowA, Math.max(glowB, goodB), 0, badD * 0.6];
  const shelfOp = win(T, tTurn + 0.4, 0.8);

  // ── Save, which is not on the menu ──
  const ghostOp = span(T, tDisabled - 0.1, tMasq + 1.2, 0.3, 0.4);
  const ghostGo = win(T, tDisabled, 1.3, ease.move);
  const ghostFall = win(T, tMasq + 0.35, 0.9, ease.move);
  const crossU = win(T, tMasq - 0.1, 0.45);

  // ── context cards (line 3) ──
  const cardOp = (k: number) => win(T, [tPageCard, tRecent, tExplicit][k] - 0.1, 0.5) * (1 - win(T, tL4, 0.5));

  // ── line 4: the long way to say it, one code, and someone else's stopwatch ──
  const longOp = span(T, tSmaller - 0.1, tWhether - 0.2, 0.4, 0.5);
  const typedN = Math.floor(clamp01((T - tSmaller) / 2.7) * LONG_N);
  const oneOp = span(T, tAnswer - 0.1, tWhether - 0.2, 0.5, 0.5);
  const watchOp = span(T, tWhether - 0.1, tL5 + 1.0, 0.5, 0.5);
  const watchFill = clamp01((T - tWhether) / (tFaster - tWhether));
  const numOp = (k: number) => win(T, tFaster + k * 0.55, 0.5) * (1 - win(T, tL5 + 1.0, 0.5));

  // ── line 5: legal and wrong ──
  const taskOp = span(T, tValid - 0.2, tL6, 0.5, 0.5);
  const wrongOp = win(T, tWrong - 0.1, 0.4);
  const aloneOp = span(T, tL5 + 1.6, tL6, 0.5, 0.5);

  // ── line 6: unsure, and a missing target ──
  const rankOp = span(T, tUnsure - 0.7, tL7, 0.5, 0.5);
  const webOp = span(T, tUnsure, tL7, 0.5, 0.5);
  // ── line 7 ──
  const shortOp = win(T, tShorter + 0.6, 0.6);
  const escOp = win(T, tEscape - 0.1, 0.6);

  return (
    <g>
      {/* the fan of everything it could write */}
      {edgesOp > 0.01 ? (
        <g opacity={edgesOp}>
          {dots.map(([x, y], i) => {
            const p = PARENT[i];
            if (p < 0 || grown(i) <= 0.01) return null;
            const [px, py] = dots[p];
            const ax = Math.sin(ANGLE[i]);
            const ay = -Math.cos(ANGLE[i]);
            const k = 40 * lerp(1, 0.62, toSmall);
            return (
              <path key={`e${i}`} d={`M ${px} ${py} C ${px + ax * k} ${py + ay * k} ${x - ax * k} ${y - ay * k} ${x} ${y}`} fill="none" stroke={VIOLET} strokeWidth={1.5} opacity={grown(i)} />
            );
          })}
        </g>
      ) : null}
      <Txt x={lerp(640, 870, toSmall)} y={lerp(60, 128, toSmall)} size={32} weight={700} color="#ddd6fe" opacity={anyOp}>
        anything it could write
      </Txt>

      {/* the page */}
      <ProfilePage uid={UID} p={place} opacity={pageOp} glow={glow} />
      {pageOp > 0.01
        ? TILES.map((t, i) => {
            const u = lift(i);
            if (u <= 0.01) return null;
            const [x, y, w, h] = ctrlRect(t.ctrl, place);
            return <rect key={`on${i}`} x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={12} fill="none" stroke={SKY} strokeWidth={2} strokeDasharray="6 5" opacity={Math.min(1, u * 1.5) * pageOp * 0.9} />;
          })
        : null}
      <ExampleTag x={PAGE.x + PAGE_W / 2} y={PAGE.y - 18} anchor="middle" opacity={pageOp}>
        an example page
      </ExampleTag>
      <Txt x={PAGE.x + PAGE_W / 2} y={PAGE.y + PAGE_H + 44} size={28} weight={700} color={SKY} opacity={span(T, tSmaller0 - 0.1, tTurn, 0.5, 0.4)}>
        this page: 4 moves
      </Txt>
      <Txt x={PAGE.x + PAGE_W / 2} y={PAGE.y + PAGE_H + 44} size={24} weight={600} color={SOFT} opacity={span(T, tLegal - 0.1, tOpening - 0.3, 0.5, 0.4)}>
        legal = allowed on this page now
      </Txt>
      <Txt x={PAGE.x + PAGE_W / 2} y={PAGE.y + PAGE_H + 44} size={24} weight={600} color={BAD} opacity={span(T, tMasq, tL3, 0.4, 0.5)}>
        Save is disabled: not on the menu
      </Txt>
      <Txt x={70} y={400} size={26} anchor="start" weight={600} color={SOFT} opacity={span(T, tButtons - 0.1, tL4, 0.4, 0.5)}>
        same page, same buttons
      </Txt>

      {/* the shelf and the tiles lifted off the page */}
      <Shelf uid={UID} x0={slots[0] - 80} x1={slots[unsureIn > 0.5 ? 4 : 3] + 80} y={TILE_Y + TILE_H + 8} opacity={shelfOp} />
      {TILES.map((t, i) => {
        const u = lift(i);
        if (u <= 0.01) return null;
        const [cx, cy, cw, ch] = ctrlRect(t.ctrl, { ...PAGE, y: PAGE.y });
        const x = lerp(cx, slots[i] - TILE_W / 2, u);
        const y = lerp(cy, TILE_Y, u) - Math.sin(Math.PI * u) * 60;
        const w = lerp(cw, TILE_W, u);
        const h = lerp(ch, TILE_H, u);
        const dark = t.code === 'B' ? missingB : 0;
        const edge = t.code === 'B' && goodB > 0.01 ? GOOD : t.code === 'D' && badD > 0.01 ? BAD : SKY;
        return (
          <g key={t.code}>
            <Tile x={x} y={y} w={w} h={h} code={t.code} name={u > 0.85 ? t.name : undefined} codeSize={lerp(22, 38, u)} chosen={t.code === 'B' ? chosenB : 0} glow={glowTile[i]} dark={dark} color={edge} dashed={t.code === 'D' && badD > 0.5} />
            {t.code === 'B' && missingB > 0.01 ? <Cross x={slots[1]} y={TILE_Y + 44} r={28} u={win(T, tUsefulAct, 0.5)} opacity={missingB} /> : null}
          </g>
        );
      })}
      {unsureIn > 0.01 ? (
        <g opacity={unsureIn}>
          <NotYet x={slots[4] - TILE_W / 2} y={TILE_Y} w={TILE_W} h={TILE_H} phase={T * 12}>
            <UnsureText x={slots[4]} y={TILE_Y} />
          </NotYet>
        </g>
      ) : null}
      <Txt x={slots[0] - 82} y={TILE_Y + 62} size={28} weight={700} anchor="end" color={SOFT} opacity={span(T, tMenu1, tL2 + 0.5, 0.5, 0.5)}>
        menu
      </Txt>

      {/* Save tries to join, and is refused */}
      {ghostOp > 0.01
        ? (() => {
            const [sx, sy, sw, sh] = ctrlRect('save', PAGE);
            const x = lerp(sx, 478, ghostGo) + ghostFall * 20;
            const y = lerp(sy, TILE_Y, ghostGo) - Math.sin(Math.PI * ghostGo) * 50 + ghostFall * 70;
            const w = lerp(sw, 104, ghostGo);
            const h = lerp(sh, TILE_H, ghostGo);
            return (
              <g opacity={ghostOp * (1 - ghostFall)}>
                <rect x={x} y={y} width={w} height={h} rx={12} fill="#141a24" stroke="#64748b" strokeWidth={2.5} strokeDasharray="8 7" />
                <text x={x + w / 2} y={y + h / 2 + 8} fontSize={22} textAnchor="middle" fill="#7b8798" fontFamily={ui} fontWeight={700}>
                  Save
                </text>
                <Cross x={x + w / 2} y={y - 10} r={22} u={crossU} />
              </g>
            );
          })()
        : null}

      {/* the score dots */}
      {dots.map(([x, y], i) => {
        const a = T < tUseful0 + 1.2 ? grown(i) : 1;
        if (a <= 0.01) return null;
        return <Dot key={i} x={x + Math.sin(T * 1.3 + i * 1.7) * 1.2} y={y + Math.cos(T * 1.1 + i * 2.3) * 1.2} r={7.5} opacity={a} />;
      })}
      {counts
        ? counts.map((n, k) => {
            if (n === 0 && (k === 4 || k === 1)) return null;
            const isB = k === 1 && (counts === WITH_TASK || counts === PROMISE5);
            return (
              <Txt key={`c${k}`} x={slots[k]} y={heapTop(n, BASE_Y) - 24} size={isB ? 36 : 30} weight={800} color={k === 4 ? AMBER : '#ede9fe'} opacity={cOp}>
                {isB ? `${n} of 66 points` : String(n)}
              </Txt>
            );
          })
        : null}
      <ExampleTag x={(slots[0] + slots[unsureIn > 0.5 ? 4 : 3]) / 2} y={TILE_Y + TILE_H + 46} anchor="middle" opacity={win(T, tRank, 0.5)}>
        made-up scores, not probabilities
      </ExampleTag>

      {/* line 3: the context the model is given */}
      {[
        { y: 150, w: 200, text: 'page text' },
        { y: 222, w: 220, text: 'last action' },
        { y: 294, w: 430, text: 'task: set display name to Brett' },
      ].map((c, k) => {
        const u = cardOp(k);
        if (u <= 0.01) return null;
        return (
          <g key={c.text} opacity={u} transform={`translate(${(1 - u) * -40} 0)`}>
            <rect x={70} y={c.y} width={c.w} height={58} rx={14} fill={k === 2 ? '#1d1838' : '#111a29'} stroke={k === 2 ? VIOLET : '#64748b'} strokeWidth={2} />
            <Txt x={70 + c.w / 2} y={c.y + 38} size={26} weight={k === 2 ? 700 : 600} color={k === 2 ? '#ede9fe' : SOFT}>
              {c.text}
            </Txt>
          </g>
        );
      })}

      {/* line 4: the long way to say it, and one code */}
      {longOp > 0.01 ? (
        <g opacity={longOp}>
          <rect x={70} y={136} width={420} height={150} rx={16} fill="#111a29" stroke="#475569" strokeWidth={1.5} />
          {(() => {
            let left = typedN;
            return LONG.map((line, k) => {
              const shown = line.slice(0, Math.max(0, left));
              left -= line.length;
              return shown ? (
                <Txt key={k} x={92} y={182 + k * 38} size={26} anchor="start" font={mono} weight={500} color="#a5b4c8">
                  {shown}
                </Txt>
              ) : null;
            });
          })()}
          <ExampleTag x={92} y={316} opacity={win(T, tSmaller + 0.4, 0.4)}>
            an example
          </ExampleTag>
        </g>
      ) : null}
      {oneOp > 0.01 ? (
        <g opacity={oneOp}>
          <Tile x={92} y={346} w={76} h={76} code="B" codeSize={38} chosen={1} glow={0.6} />
          <Txt x={190} y={396} size={30} anchor="start" weight={700} color="#ddd6fe">
            one code
          </Txt>
        </g>
      ) : null}
      {/* … and one public project's stopwatch */}
      {watchOp > 0.01 ? (
        <g opacity={watchOp}>
          <circle cx={118} cy={176} r={42} fill="#0f1726" stroke="#94a3b8" strokeWidth={3} />
          <rect x={111} y={124} width={14} height={11} rx={3} fill="#94a3b8" />
          {watchFill > 0.005 ? (
            <path
              d={`M 118 176 L 118 140 A 36 36 0 ${watchFill > 0.5 ? 1 : 0} 1 ${118 + 36 * Math.sin(Math.min(0.9999, watchFill) * 2 * Math.PI)} ${176 - 36 * Math.cos(Math.min(0.9999, watchFill) * 2 * Math.PI)} Z`}
              fill={SKY}
              opacity={0.8}
            />
          ) : null}
          <Txt x={180} y={166} size={22} anchor="start" weight={600} color={SOFT}>
            one public project
          </Txt>
          <Txt x={180} y={200} size={30} anchor="start" weight={800} color={INK}>
            fast-browser-use
          </Txt>
        </g>
      ) : null}
      {[
        { y: 290, big: '30.091 s', small: 'whole task', dx: 250 },
        { y: 362, big: '5,663 ms', small: 'per decision', dx: 250 },
        { y: 434, big: '4', small: 'decisions, one short code each', dx: 46 },
      ].map((n, k) => {
        const u = numOp(k);
        if (u <= 0.01) return null;
        return (
          <g key={n.big} opacity={u}>
            <Txt x={70} y={n.y} size={50} anchor="start" weight={800} color={INK}>
              {n.big}
            </Txt>
            <Txt x={70 + n.dx} y={n.y - 4} size={24} anchor="start" weight={600} color={SOFT}>
              {n.small}
            </Txt>
          </g>
        );
      })}

      {numOp(2) > 0.01 ? (
        <g opacity={numOp(2)}>
          <Txt x={70} y={482} size={22} anchor="start" weight={600} color={SOFT}>
            Qwen3.5-9B, 4-bit, run locally:
          </Txt>
          <Txt x={70} y={510} size={22} anchor="start" weight={600} color={SOFT}>
            the middle of three runs
          </Txt>
        </g>
      ) : null}

      {/* line 5: legal, enabled, ranked first, and wrong */}
      {taskOp > 0.01 ? (
        <g opacity={taskOp}>
          <rect x={70} y={150} width={420} height={60} rx={14} fill="#1d1838" stroke={VIOLET} strokeWidth={2} />
          <Txt x={280} y={189} size={26} weight={700} color="#ede9fe">
            task: set display name to Brett
          </Txt>
        </g>
      ) : null}
      <Txt x={70} y={300} size={22} anchor="start" weight={600} color={SOFT} opacity={aloneOp}>
        scores from the page alone, without the task
      </Txt>
      {badD > 0.01 ? (
        <g opacity={badD}>
          <Txt x={1190} y={196} size={24} anchor="end" weight={700} color="#fecaca">
            Sign out: legal, enabled, ranked first
          </Txt>
          <Txt x={1190} y={244} size={40} anchor="end" weight={800} color={BAD} opacity={wrongOp}>
            wrong
          </Txt>
        </g>
      ) : null}
      {goodB > 0.01 ? (
        <Txt x={slots[1]} y={heapTop(14, BASE_Y) - 66} size={28} weight={700} color={GOOD} opacity={goodB}>
          the useful move
        </Txt>
      ) : null}

      {/* line 6: a score is not a chance; saying unsure has a price */}
      {rankOp > 0.01 ? (
        <g opacity={rankOp}>
          <Txt x={70} y={168} size={34} anchor="start" weight={700}>
            a score ranks;
          </Txt>
          <Txt x={70} y={210} size={34} anchor="start" weight={700}>
            it is not a chance
          </Txt>
        </g>
      ) : null}
      {webOp > 0.01 ? (
        <g opacity={webOp}>
          <Txt x={70} y={258} size={24} anchor="start" weight={700}>
            the price: giving up too often
          </Txt>
          <Txt x={70} y={318} size={64} anchor="start" weight={800} color={AMBER}>
            54.9%
          </Txt>
          <Txt x={70} y={354} size={24} anchor="start" weight={600} color={SOFT}>
            of doable tasks called impossible
          </Txt>
          <Txt x={70} y={398} size={21} anchor="start" weight={500} color={DIM}>
            WebArena (web tasks): GPT-4,
          </Txt>
          <Txt x={70} y={426} size={21} anchor="start" weight={500} color={DIM}>
            told it may stop
          </Txt>
        </g>
      ) : null}
      {missingB > 0.01 ? (
        <g opacity={missingB}>
          <Txt x={slots[1]} y={BASE_Y - 44} size={24} weight={700} color={BAD}>
            not in
          </Txt>
          <Txt x={slots[1]} y={BASE_Y - 16} size={24} weight={700} color={BAD}>
            the menu
          </Txt>
        </g>
      ) : null}

      {/* line 7: the short path and the escape route */}
      {shortOp > 0.01 ? (
        <g opacity={shortOp}>
          <Glow x={slots[1]} y={heapTop(42, BASE_Y) + 70} r={130} color={VIOLET} opacity={0.5 + 0.15 * Math.sin(T * 2)} />
          <Txt x={slots[1]} y={heapTop(42, BASE_Y) - 70} size={32} weight={800} color="#ddd6fe">
            short path
          </Txt>
        </g>
      ) : null}
      {escOp > 0.01 ? (
        <g opacity={escOp}>
          <Txt x={slots[4]} y={heapTop(7, BASE_Y) - 86} size={30} weight={800} color={AMBER}>
            escape route
          </Txt>
          <Txt x={slots[4]} y={heapTop(7, BASE_Y) - 56} size={22} weight={600} color={SOFT}>
            ask the person
          </Txt>
        </g>
      ) : null}
    </g>
  );
}

export const vizScene = () => scene;
