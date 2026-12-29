// Looping the Slack Clone with Replay, chapter 3: a ledger of recordings, a before/after diff, a gate of two, and the receipt
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  Avatar,
  Backdrop,
  Browser,
  CastDefs,
  Check,
  Cloud,
  GOOD,
  Glow,
  MUTED,
  TEXT,
  TROUBLE,
  Txt,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  span,
  whoColor,
  whoLight,
  win,
} from './cast';
import type { Who } from './cast';

const voice = voiceTrack(recording);
const ID = 'slack-clone-replay-loop-3';
const on = voice.on;

const t = {
  quiet: on(0, 'quiet'),
  passes: on(0, 'test passes'),
  grab: on(0, 'grab'),
  lastWeek: on(0, 'last week'),
  stale: on(0, 'stale'),
  convinces: on(0, 'convinces'),
  l1: voice.at(1),
  lists: on(1, 'lists'),
  remembers: on(1, 'remembers'),
  beforeSet: on(1, 'before set'),
  l2: voice.at(2),
  chapterTwo: on(2, 'chapter two'),
  witnesses: on(2, 'two witnesses'),
  exit: on(2, 'workers exit'),
  grown: on(2, 'ledger has grown'),
  l3: voice.at(3),
  holds: on(3, 'holds'),
  against: on(3, 'against'),
  anything: on(3, 'anything'),
  oldNews: on(3, 'old news'),
  noMatch: on(3, 'no match'),
  created: on(3, 'created'),
  l4: voice.at(4),
  gate: on(4, 'gate'),
  atLeast: on(4, 'at least'),
  throws: on(4, 'or the whole'),
  oneWitness: on(4, 'one witness'),
  zero: on(4, 'zero'),
  l5: voice.at(5),
  clears: on(5, 'clears'),
  fresh: on(5, 'two fresh'),
  perSeat: on(5, 'one per seat'),
  born: on(5, 'born'),
  l6: voice.at(6),
  reporter: on(6, 'reporter'),
  notUpload: on(6, 'not to upload'),
  itself: on(6, 'the script'),
  oneAtATime: on(6, 'one recording'),
  unless: on(6, 'nothing ships'),
  gatePassed: on(6, 'gate'),
  l7: voice.at(7),
  shareable: on(7, 'shareable'),
  summary: on(7, 'summary file'),
  room: on(7, 'the room'),
  endpoints: on(7, 'emulator endpoints'),
  links: on(7, 'both recording'),
  film: on(7, 'path to the film'),
  l8: voice.at(8),
  receipt: on(8, 'receipt'),
  doubts: on(8, 'whoever'),
  author: on(8, 'needn'),
  team: on(8, 'went to a team'),
  linksLead: on(8, 'links lead'),
  end: voice.duration,
};

// ── the ledger ─────────────────────────────────────────────────────────────
const IDS = ['9f21…', '4be0…', 'c58a…', 'a7d3…', '61f9…'];
const SEAT: (Who | null)[] = [null, null, null, 'ada', 'linus'];
const L_X0 = 110;
const L_X1 = 770;
const L_TOP = 80;
const rowY = (i: number) => 172 + i * 68;
const ROW_H = 56;
const ID_X = 196;
const TAG_X = 560; // status tags column (centre 650)
// the before set: a card on the right whose ids sit level with rows 0..2
const BS_X = 880;
const BS_W = 250;
const STENCIL_DX = ID_X - 24 - BS_X - 6;

const UP_T = [t.itself, t.oneAtATime]; // the two uploads
const CLOUD = { x: 1030, y: 250 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function Reel({ x, y, r, color, spin = 0 }: { x: number; y: number; r: number; color: string; spin?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#0d1119" stroke={color} strokeWidth={2.5} />
      {[0, 1, 2].map((k) => {
        const a = spin * Math.PI * 2 + (k * Math.PI * 2) / 3;
        return <circle key={k} cx={x + Math.cos(a) * r * 0.52} cy={y + Math.sin(a) * r * 0.52} r={r * 0.2} fill={color} />;
      })}
    </g>
  );
}

function Pill({ x, y, w, text, color, fill, opacity = 1, size = 22 }: { x: number; y: number; w: number; text: string; color: string; fill: string; opacity?: number; size?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - 18} width={w} height={36} rx={18} fill={fill} stroke={color} strokeWidth={2} />
      <Txt x={x} y={y + 1} size={size} color={color} halo={false} weight={700}>
        {text}
      </Txt>
    </g>
  );
}

function LinkIcon({ x, y, color, s = 1 }: { x: number; y: number; color: string; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s}) rotate(-35)`} fill="none" stroke={color} strokeWidth={3.2}>
      <rect x={-15} y={-6} width={16} height={12} rx={6} />
      <rect x={-1} y={-6} width={16} height={12} rx={6} />
    </g>
  );
}

function Lock({ x, y, open, color }: { x: number; y: number; open: number; color: string }) {
  return (
    <g>
      <path d={`M${x - 11},${y - 4} V${y - 14} A11,11 0 0 1 ${x + 11},${y - 14} V${y - 4 - 10 * open}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" />
      <rect x={x - 17} y={y - 4} width={34} height={26} rx={5} fill={color} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);

  // ── line 0 ──
  const ledgerIn = win(T, 0, 0.5, ease.move);
  const staleRow = win(T, 0.15, 0.6, ease.move);
  const passed = span(T, t.passes, t.l1, 0.6, 0.6);
  const grab = win(T, t.grab, 0.6, ease.move) * (1 - win(T, t.l1, 0.6, ease.move));
  const staleText = win(T, t.lastWeek, 0.5) * (1 - win(T, t.lists, 0.5, ease.move));
  const staleStamp = span(T, t.lastWeek + 0.3, t.l1, 0.5, 0.6);
  const convinces = span(T, t.stale, t.l1 + 1.0, 0.5, 0.6);

  // ── line 1: list, remember, before set ──
  const listP = clamp01((T - t.lists) / 1.4);
  const staleMoved = win(T, t.lists, 0.9, ease.move);
  const madeUp = win(T, t.lists, 0.5) * (1 - win(T, t.l8, 0.6, ease.move));
  const bsCopy = clamp01((T - t.remembers) / 1.2);
  const bsName = win(T, t.beforeSet, 0.5);

  // ── line 2: the run adds two ──
  const browsers = span(T, t.chapterTwo, t.exit, 0.6, 0.7);
  const bubbles = win(T, t.witnesses + 0.6, 1.2, ease.linear);
  const newRowsP = clamp01((T - t.exit) / 1.4);
  const count5 = win(T, t.grown, 0.4);

  // ── line 3: the stencil ──
  const stencil = win(T, t.holds, 1.3, ease.move);
  const matchFlash = bump(T, t.against + 0.4, 1.0);
  const bsGone = win(T, t.oldNews, 0.6, ease.move);
  const old = win(T, t.anything, 0.8, ease.move);
  const oldTag = win(T, t.oldNews, 0.5);
  const isNew = win(T, t.noMatch, 0.6);
  const createdTag = win(T, t.created - 0.1, 0.5) * (1 - win(T, t.perSeat, 0.5, ease.move));

  // ── line 4/5: the gate ──
  const gateIn = win(T, t.gate, 0.7, ease.move);
  const gateRule = win(T, t.atLeast, 0.5);
  const throwRows = win(T, t.throws, 0.5);
  const hi1 = Math.max(bump(T, t.oneWitness, 1.4), 0);
  const hi0 = Math.max(bump(T, t.zero, 1.4), 0);
  const witnessTag = span(T, t.oneWitness, t.l5, 0.5, 0.5);
  const cleared = win(T, t.clears, 0.7, ease.pop);
  const seats = win(T, t.perSeat, 0.6);
  const bornGlow = bump(T, t.born, 1.4);

  // ── line 6: upload, deliberately ──
  const tidy = win(T, t.l6, 1.0, ease.move); // old rows leave, the gate shrinks to a badge
  const reporter = win(T, t.reporter, 0.6, ease.move) * (1 - win(T, t.l7, 0.6, ease.move));
  const switchOff = win(T, t.notUpload, 0.5);
  const cloudIn = win(T, t.l6 + 0.4, 0.8, ease.move) * (1 - win(T, t.summary - 0.6, 0.7, ease.move));
  const lockOpen = win(T, t.unless, 0.6, ease.move);
  const gateFirst = span(T, t.gatePassed, t.summary - 0.6, 0.5, 0.6);
  const oneAtATimeLabel = span(T, t.oneAtATime, t.l7 + 0.5, 0.5, 0.6);

  // ── line 7: links, summary ──
  const linksBack = [0, 1].map((k) => win(T, t.shareable + 0.25 * k, 0.8, ease.move));
  const summaryIn = win(T, t.summary, 0.8, ease.move);
  const sumRows = [t.room, t.endpoints, t.links, t.film].map((at) => win(T, at, 0.5, ease.enter));

  // ── line 8: the receipt ──
  const center = win(T, t.l8, 1.1, ease.move);
  const stamp = win(T, t.receipt, 0.5, ease.pop);
  const doubter = win(T, t.doubts, 0.6, ease.move);
  const openLink = win(T, t.author, 0.8, ease.draw);
  const teamTag = win(T, t.team, 0.6, ease.pop);

  const ledgerOut = win(T, t.l8, 0.7, ease.move);
  const zk = lerp(1.3, 1, win(T, t.l1, 0.9, ease.move)); // line 0: the one row, larger
  const zoomT = `translate(${L_X0},${L_TOP}) scale(${zk}) translate(${-L_X0},${-L_TOP})`;

  // rows: where each sits, how visible it is
  const rows = IDS.map((id, i) => {
    let y = rowY(i);
    let op = 0;
    if (i === 2) {
      y = lerp(rowY(0), rowY(2), staleMoved);
      op = staleRow;
    } else if (i < 2) {
      op = clamp01(listP * 3 - i * 0.6 - 0.2);
    } else {
      op = clamp01(newRowsP * 2 - (i - 3) * 0.6);
    }
    if (i < 3) op *= 1 - tidy;
    if (i >= 3) y = lerp(rowY(i), rowY(i - 3), tidy);
    op *= 1 - ledgerOut;
    return { id, i, y, op };
  });
  const visibleRows = T < t.lists ? 1 : T < t.exit ? lerp(1, 3, staleMoved) : lerp(3, 5, clamp01(newRowsP * 1.5));
  const nRows = lerp(visibleRows, 2, tidy);
  const ledgerBottom = rowY(0) + (nRows - 1) * 68 + ROW_H / 2 + 26;
  const countText = T < t.grown ? '3 rows' : '5 rows';
  const countOp = win(T, t.l2, 0.5) * (1 - win(T, t.l3 + 2.0, 0.6, ease.move));

  // gate geometry: a card that shrinks into a badge
  const gh = lerp(250, 380, cleared);
  const G = {
    x: lerp(1020, 1030, tidy),
    y: lerp(110 + gh / 2, 92, tidy),
    w: lerp(350, 210, tidy),
    h: lerp(gh, 46, tidy),
  };
  const gTop = G.y - G.h / 2;

  // summary card: right of the ledger, then centred and larger
  const S = { x: lerp(1000, 700, center), y: lerp(300, 262, center), w: lerp(380, 500, center), h: 330 };
  const sumScale = lerp(1, 1.15, center);

  return (
    <g>
      <CastDefs id={ID} />
      <Backdrop id={ID} />

      {/* ── the ledger ── */}
      <g transform={zoomT}>
      {ledgerIn * (1 - ledgerOut) > 0.01 && (
        <g opacity={ledgerIn * (1 - ledgerOut)}>
          <rect x={L_X0 + 4} y={L_TOP + 12} width={L_X1 - L_X0} height={ledgerBottom - L_TOP} rx={22} fill="#04060a" opacity={0.6} />
          <rect x={L_X0} y={L_TOP} width={L_X1 - L_X0} height={ledgerBottom - L_TOP} rx={22} fill={`url(#${ID}-panel)`} stroke="#5b6b88" strokeWidth={2} />
          <line x1={L_X0 + 20} y1={L_TOP + 52} x2={L_X1 - 20} y2={L_TOP + 52} stroke="#3a4560" strokeWidth={1.5} />
          <Txt x={L_X0 + 28} y={L_TOP + 27} size={26} anchor="start" color={MUTED} weight={700}>
            recordings on this machine
          </Txt>
          <Txt x={L_X1 - 28} y={L_TOP + 27} size={26} anchor="end" color={TEXT} weight={700} opacity={countOp}>
            {countText}
          </Txt>
        </g>
      )}
      <Txt x={L_X0 + 28} y={ledgerBottom + 30} size={22} anchor="start" color={MUTED} opacity={madeUp * ledgerIn}>
        made-up ids
      </Txt>

      {rows.map(({ id, i, y, op }) => {
        if (op <= 0.003) return null;
        const seat = SEAT[i];
        const grey = i < 3 ? old : 0;
        const glowNew = i >= 3 ? isNew : 0;
        const lift = i === 2 ? -6 * grab : 0;
        const baseCol = seat ? whoColor(seat) : '#7c8aa6';
        const idColor = mix('#eef2f8', '#6b7488', grey);
        const showId = 1;
        const pulse = i >= 3 ? Math.max(bornGlow, bump(T, t.fresh, 1.2)) : 0;
        const hiMatch = i < 3 ? matchFlash : 0;
        const k = i - 3;
        const linkP = i >= 3 ? linksBack[k] : 0;
        return (
          <g key={id} opacity={op} transform={`translate(0, ${lift})`}>
            {(glowNew > 0.01 || pulse > 0.01) && (
              <rect x={L_X0 + 8} y={y - ROW_H / 2 - 6} width={L_X1 - L_X0 - 16} height={ROW_H + 12} rx={18} fill={GOOD} opacity={0.08 * glowNew + 0.16 * pulse} />
            )}
            <rect
              x={L_X0 + 18}
              y={y - ROW_H / 2}
              width={L_X1 - L_X0 - 36}
              height={ROW_H}
              rx={14}
              fill={mix('#1e2536', '#151922', grey)}
              stroke={glowNew > 0.01 ? mix('#46516a', GOOD, glowNew) : i === 2 && grab > 0.01 ? mix('#46516a', '#ffffff', grab) : '#46516a'}
              strokeWidth={2 + glowNew + grab * (i === 2 ? 1 : 0)}
            />
            <Reel x={L_X0 + 50} y={y} r={17} color={mix(baseCol, '#4a5266', grey)} spin={i >= 3 ? T * 0.15 : 0} />
            <Txt x={ID_X} y={y + 1} size={34} anchor="start" font={mono} weight={700} color={idColor} opacity={showId}>
              {id}
            </Txt>
            {hiMatch > 0.01 && <rect x={ID_X - 10} y={y - 22} width={128} height={44} rx={10} fill="none" stroke="#ffffff" strokeWidth={3} opacity={hiMatch} />}
            {i === 2 && staleText > 0.01 && (
              <Txt x={ID_X + 130} y={y + 1} size={28} anchor="start" weight={700} color={TROUBLE} opacity={staleText}>
                last week's
              </Txt>
            )}
            {i === 2 && staleStamp > 0.01 && (
              <g opacity={staleStamp} transform={`translate(${TAG_X + 110}, ${y}) rotate(-6) scale(${0.8 + 0.2 * staleStamp})`}>
                <rect x={-58} y={-22} width={116} height={44} rx={8} fill="none" stroke={TROUBLE} strokeWidth={3.5} />
                <Txt x={0} y={1} size={28} weight={800} color={TROUBLE} halo={false} spacing={2}>
                  STALE
                </Txt>
              </g>
            )}
            {seat && seats > 0.01 && (
              <g opacity={seats}>
                <Avatar id={ID} who={seat} x={ID_X + 150} y={y} r={17} />
                <Txt x={ID_X + 176} y={y + 1} size={26} anchor="start" color={whoLight(seat)} weight={700}>
                  {seat === 'ada' ? "Ada's seat" : "Linus's seat"}
                </Txt>
              </g>
            )}
            {linkP > 0.01 && (
              <g opacity={linkP}>
                <rect x={TAG_X + 70} y={y - 18} width={100} height={36} rx={18} fill="#13233a" stroke="#82bcf2" strokeWidth={2} />
                <LinkIcon x={TAG_X + 96} y={y} color="#82bcf2" s={0.8} />
                <Txt x={TAG_X + 138} y={y + 1} size={22} color="#cfe5ff" halo={false} weight={700}>
                  link
                </Txt>
              </g>
            )}
          </g>
        );
      })}

        {/* one label per group: the three old rows, the two new ones */}
        {[
          { from: 0, to: 2, text: 'old news', color: '#9aa3b5', fill: '#191d27', op: oldTag * (1 - win(T, t.clears, 0.6, ease.move)) },
          { from: 3, to: 4, text: 'created', color: GOOD, fill: '#0f2f25', op: createdTag },
        ].map((g) => {
          if (g.op <= 0.01) return null;
          const y0 = rowY(g.from) - ROW_H / 2 + 6;
          const y1 = rowY(g.to) + ROW_H / 2 - 6;
          const x = TAG_X - 4;
          return (
            <g key={g.text} opacity={g.op}>
              <path d={`M${x + 10},${y0} H${x} V${y1} H${x + 10}`} fill="none" stroke={g.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              <Pill x={TAG_X + 96} y={(y0 + y1) / 2} w={160} text={g.text} color={g.color} fill={g.fill} size={24} />
            </g>
          );
        })}
      </g>
      {/* line 0: the test passed, and it points at the stale recording */}
      {passed > 0.01 && (
        <g opacity={passed}>
          <Check x={1060} y={200} r={62} p={win(T, t.passes, 0.7, ease.draw)} />
          <Txt x={1060} y={300} size={34} weight={700} color={GOOD}>
            test passed
          </Txt>
          {grab > 0.01 && (
            <path
              d={`M${960},${240} Q${960},${L_TOP + (rowY(0) - L_TOP) * zk} ${L_X0 + (L_X1 + 8 - L_X0) * zk},${L_TOP + (rowY(0) - L_TOP) * zk}`}
              fill="none"
              stroke={GOOD}
              strokeWidth={3}
              strokeDasharray="8 7"
              pathLength={1}
              opacity={grab}
            />
          )}
        </g>
      )}
      <Txt x={1060} y={390} size={30} weight={700} color={TROUBLE} opacity={convinces}>
        stale evidence
      </Txt>
      <Txt x={1060} y={428} size={30} weight={700} color={TROUBLE} opacity={convinces}>
        convinces you
      </Txt>

      {/* line 1 → 3: the before set */}
      {bsCopy > 0 && bsGone < 1 && (
        <g opacity={(1 - bsGone) * (1 - ledgerOut)}>
          {/* ids flying from the rows into the card */}
          {[0, 1, 2].map((k) => {
            const u = clamp01(bsCopy * 1.6 - k * 0.3);
            if (u >= 1 || u <= 0) return null;
            const x = lerp(ID_X, BS_X + 24, ease.move(u));
            return (
              <Txt key={k} x={x} y={rowY(k) + 1 - Math.sin(Math.PI * u) * 24} size={30} anchor="start" font={mono} color="#ffe6a8" opacity={0.9}>
                {IDS[k]}
              </Txt>
            );
          })}
          <g transform={`translate(${STENCIL_DX * stencil}, 0)`}>
            <rect
              x={BS_X}
              y={rowY(0) - ROW_H / 2 - 10}
              width={BS_W}
              height={rowY(2) - rowY(0) + ROW_H + 20}
              rx={16}
              fill={mix('#2a2410', '#2a2410', 0)}
              fillOpacity={0.5 * (1 - stencil * 0.7)}
              stroke="#f7c65e"
              strokeWidth={3}
              strokeDasharray={stencil > 0.02 ? '10 6' : undefined}
              opacity={clamp01(bsCopy * 2)}
            />
            {[0, 1, 2].map((k) => {
              const u = clamp01(bsCopy * 1.6 - k * 0.3);
              return (
                <Txt key={k} x={BS_X + 24 + 6} y={rowY(k) + 1} size={34} anchor="start" font={mono} weight={700} color="#ffe6a8" opacity={u >= 1 ? 1 - stencil : 0}>
                  {IDS[k]}
                </Txt>
              );
            })}
            <Txt x={BS_X + BS_W / 2} y={lerp(rowY(0) - ROW_H / 2 - 34, 52, stencil)} size={30} weight={700} color="#f7c65e" opacity={bsName}>
              before set
            </Txt>
            <Txt x={BS_X + BS_W / 2} y={rowY(0) - ROW_H / 2 - 34} size={26} weight={700} color="#f7c65e" opacity={clamp01(bsCopy * 2) * (1 - bsName)}>
              remembered ids
            </Txt>
          </g>
        </g>
      )}

      {/* line 2: chapter two happens beside the ledger */}
      {browsers > 0.01 &&
        (['ada', 'linus'] as const).map((who, k) => {
          const b = { x: 940 + k * 175, y: 452, w: 160, h: 110 };
          const sc = 0.7 + 0.3 * browsers;
          return (
            <g key={who} opacity={browsers} transform={`translate(${b.x},${b.y}) scale(${sc}) translate(${-b.x},${-b.y})`}>
              <Browser id={ID} b={b} who={who} rec={1} />
              {[0, 1].map((m) => {
                const p = clamp01(bubbles * 2 - m);
                if (p <= 0) return null;
                const mine = (m === 0) === (who === 'ada');
                const c = m === 0 ? whoColor('ada') : whoColor('linus');
                return <rect key={m} x={m === 0 ? b.x - 66 : b.x - 6} y={b.y - 14 + m * 30} width={72 * p} height={18} rx={9} fill={c} opacity={mine ? 1 : 0.85} />;
              })}
            </g>
          );
        })}
      {[3, 4].map((i) => {
        const u = clamp01(newRowsP * 1.6 - (i - 3) * 0.5);
        if (u <= 0 || u >= 1) return null;
        const x0 = 940 + (i - 3) * 175;
        const x = lerp(x0, ID_X + 50, ease.move(u));
        const y = lerp(452, rowY(i), ease.move(u)) - Math.sin(Math.PI * u) * 40;
        return (
          <g key={i}>
            <Glow x={x} y={y} r={30} color={whoColor(SEAT[i] as Who)} />
            <Reel x={x} y={y} r={16} color={whoColor(SEAT[i] as Who)} />
          </g>
        );
      })}

      {/* lines 4 to 6: the gate */}
      {gateIn > 0.01 && ledgerOut < 1 && (
        <g opacity={gateIn * (1 - ledgerOut) * (1 - win(T, t.summary, 0.6, ease.move))} transform={`translate(0, ${30 * (1 - gateIn)})`}>
          <rect x={G.x - G.w / 2 + 4} y={G.y - G.h / 2 + 10} width={G.w} height={G.h} rx={Math.min(22, G.h / 2)} fill="#04060a" opacity={0.6} />
          <rect
            x={G.x - G.w / 2}
            y={G.y - G.h / 2}
            width={G.w}
            height={G.h}
            rx={Math.min(22, G.h / 2)}
            fill={mix('#1a1f2c', '#0f2f25', cleared)}
            stroke={mix('#7c8aa6', GOOD, cleared)}
            strokeWidth={3}
          />
          <g opacity={1 - tidy}>
            <Txt x={G.x} y={G.y - G.h / 2 + 40} size={32} weight={800} color={TEXT} opacity={gateRule}>
              at least 2 new
            </Txt>
            {cleared > 0.01 && (
              <g opacity={cleared}>
                <Txt x={G.x - 30} y={gTop + 300} size={120} weight={800} color={GOOD} font={mono}>
                  2
                </Txt>
                <Txt x={G.x + 48} y={gTop + 314} size={40} weight={700} color={GOOD} anchor="start">
                  of 2
                </Txt>
              </g>
            )}
            {[
              { n: 0, text: '0 → throw', hi: hi0, y: gTop + 100, color: TROUBLE, op: throwRows },
              { n: 1, text: '1 → throw', hi: hi1, y: gTop + 148, color: TROUBLE, op: throwRows },
              { n: 2, text: '2 → pass', hi: cleared, y: gTop + 196, color: GOOD, op: throwRows },
            ].map((r) => (
              <g key={r.n} opacity={r.op * (r.n < 2 ? 1 - 0.55 * cleared : 1)}>
                {r.hi > 0.01 && <rect x={G.x - G.w / 2 + 16} y={r.y - 22} width={G.w - 32} height={44} rx={12} fill={r.color} opacity={0.16 * r.hi} />}
                <Txt x={G.x - G.w / 2 + 40} y={r.y + 1} size={30} anchor="start" font={mono} weight={700} color={mix('#c3cad6', r.color, Math.max(r.hi, r.n === 2 ? cleared : 0.6))}>
                  {r.text}
                </Txt>
              </g>
            ))}
            <Txt x={G.x + G.w / 2 - 24} y={gTop + 149} size={24} anchor="end" color={TROUBLE} weight={700} opacity={witnessTag}>
              one witness
            </Txt>
          </g>
          <g opacity={tidy}>
            <Check x={G.x - G.w / 2 + 26} y={G.y} r={14} p={tidy} />
            <Txt x={G.x + 14} y={G.y + 1} size={24} weight={700} color={GOOD} halo={false}>
              gate passed
            </Txt>
          </g>
        </g>
      )}

      {/* line 6: the reporter does not upload; the script does, one at a time */}
      {reporter > 0.01 && (
        <g opacity={reporter} transform={`translate(0, ${20 * (1 - reporter)})`}>
          <rect x={L_X0 + 4} y={352} width={420} height={92} rx={18} fill="#04060a" opacity={0.6} />
          <rect x={L_X0} y={342} width={420} height={92} rx={18} fill={`url(#${ID}-panel)`} stroke="#5b6b88" strokeWidth={2} />
          <Txt x={L_X0 + 26} y={388} size={28} anchor="start" weight={700} color={TEXT}>
            reporter: upload
          </Txt>
          {/* the switch */}
          {(() => {
            const sx = L_X0 + 300;
            const on01 = 1 - switchOff;
            return (
              <g>
                <rect x={sx} y={372} width={64} height={32} rx={16} fill={mix('#3a4256', GOOD, on01)} />
                <circle cx={sx + 16 + 32 * on01} cy={388} r={12} fill="#eef2f8" />
                <Txt x={sx + 84} y={389} size={26} anchor="start" weight={800} color={mix(GOOD, TROUBLE, switchOff)}>
                  {switchOff > 0.5 ? 'off' : 'on'}
                </Txt>
              </g>
            );
          })()}
          <Txt x={L_X0 + 26} y={470} size={22} anchor="start" color={MUTED}>
            reporter = Replay's Playwright add-on
          </Txt>
        </g>
      )}
      {cloudIn > 0.01 && (
        <g opacity={cloudIn}>
          <Cloud x={CLOUD.x} y={CLOUD.y + 10} s={1.25} color="#82bcf2" />
          <Txt x={CLOUD.x} y={CLOUD.y} size={34} weight={800} color="#e6f1ff">
            Replay
          </Txt>
          <g opacity={lockOpen}>
            <Lock x={CLOUD.x - 110} y={CLOUD.y + 50} open={lockOpen} color={GOOD} />
          </g>
          <Txt x={CLOUD.x - 110} y={CLOUD.y + 100} size={24} weight={700} color={GOOD} opacity={gateFirst}>
            gate first
          </Txt>
        </g>
      )}
      {UP_T.map((at, k) => {
        const u = clamp01((T - at) / 1.3);
        if (u <= 0 || u >= 1) return null;
        const y0 = rowY(k);
        const x = lerp(L_X1 - 30, CLOUD.x - 30, ease.move(u));
        const y = lerp(y0, CLOUD.y, ease.move(u)) - Math.sin(Math.PI * u) * 60;
        const seat = SEAT[k + 3] as Who;
        return (
          <g key={k} opacity={Math.min(1, (1 - u) * 4)}>
            <rect x={x - 60} y={y - 20} width={120} height={40} rx={12} fill="#1e2536" stroke={whoColor(seat)} strokeWidth={2.5} />
            <Txt x={x} y={y + 1} size={24} font={mono} weight={700} color={TEXT} halo={false}>
              {IDS[k + 3]}
            </Txt>
          </g>
        );
      })}
      <Txt x={CLOUD.x} y={392} size={26} weight={700} color={TEXT} opacity={oneAtATimeLabel}>
        script uploads, one at a time
      </Txt>
      {/* line 7: the shareable addresses come back */}
      {[0, 1].map((k) => {
        const u = clamp01((T - (t.shareable + 0.25 * k)) / 0.8);
        if (u <= 0 || u >= 1) return null;
        const x = lerp(CLOUD.x - 40, TAG_X + 120, ease.move(u));
        const y = lerp(CLOUD.y, rowY(k), ease.move(u)) - Math.sin(Math.PI * u) * 40;
        return (
          <g key={k}>
            <Glow x={x} y={y} r={24} color="#82bcf2" />
            <LinkIcon x={x} y={y} color="#cfe5ff" />
          </g>
        );
      })}

      {/* lines 7 and 8: the summary file, which becomes the receipt */}
      {summaryIn > 0.01 && (
        <g opacity={summaryIn} transform={`translate(${S.x},${S.y}) scale(${sumScale}) translate(${-S.x},${-S.y})`}>
          {(() => {
            const L = S.x - S.w / 2;
            const Tp = S.y - S.h / 2;
            const hh = S.h * summaryIn;
            const labels = ['the room', 'emulator endpoints', '2 recording links', 'path to the film'];
            return (
              <g>
                <clipPath id={`${ID}-sum-clip`}>
                  <rect x={L - 20} y={Tp - 20} width={S.w + 40} height={hh + 40} />
                </clipPath>
                <g clipPath={`url(#${ID}-sum-clip)`}>
                  <rect x={L + 4} y={Tp + 12} width={S.w} height={S.h} rx={18} fill="#04060a" opacity={0.6} />
                  <rect x={L} y={Tp} width={S.w} height={S.h} rx={18} fill="#eef1f6" />
                  <rect x={L} y={Tp} width={S.w} height={58} rx={18} fill="#dfe4ec" />
                  <Txt x={L + 26} y={Tp + 30} size={28} anchor="start" weight={800} color="#1b2233" halo={false}>
                    summary file
                  </Txt>
                  {labels.map((lab, k) => {
                    const p = sumRows[k];
                    if (p <= 0.003) return null;
                    const y = Tp + 104 + k * 62;
                    const isLinks = k === 2;
                    const hi = isLinks ? openLink * (1 - 0) : 0;
                    return (
                      <g key={k} opacity={p} transform={`translate(${-20 * (1 - p)}, 0)`}>
                        {hi > 0.01 && <rect x={L + 14} y={y - 24} width={S.w - 28} height={48} rx={10} fill="#82bcf2" opacity={0.25 * hi} />}
                        <circle cx={L + 38} cy={y} r={8} fill={['#7c8aa6', '#3b82c4', '#2f6fb0', '#a01f3c'][k]} />
                        <Txt x={L + 60} y={y + 1} size={28} anchor="start" weight={700} color="#1b2233" halo={false}>
                          {lab}
                        </Txt>
                        {isLinks && (
                          <g>
                            <LinkIcon x={L + S.w - 70} y={y} color="#2f6fb0" s={0.9} />
                            <LinkIcon x={L + S.w - 36} y={y} color="#2f6fb0" s={0.9} />
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })()}
          {stamp > 0.01 && (
            <g opacity={stamp} transform={`translate(${S.x + S.w / 2 - 90}, ${S.y - S.h / 2 + 30}) rotate(10) scale(${1.4 - 0.4 * stamp})`}>
              <rect x={-82} y={-26} width={164} height={52} rx={8} fill="#0f2f25" fillOpacity={0.9} stroke={GOOD} strokeWidth={4} />
              <Txt x={0} y={1} size={30} weight={800} color={GOOD} halo={false} spacing={3}>
                RECEIPT
              </Txt>
            </g>
          )}
          {teamTag > 0.01 && (
            <g opacity={teamTag} transform={`translate(${S.x}, ${S.y + S.h / 2 + 30})`}>
              <rect x={-150} y={-22} width={300} height={44} rx={22} fill="#13233a" stroke="#82bcf2" strokeWidth={2.5} />
              <Txt x={0} y={1} size={26} weight={700} color="#cfe5ff" halo={false}>
                uploaded to a team
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 8: a doubter opens the links instead of asking */}
      {doubter > 0.01 && (
        <g opacity={doubter} transform={`translate(${-40 * (1 - doubter)}, 0)`}>
          {(() => {
            const x = 190;
            const y = 300;
            const linkY = S.y + (-S.h / 2 + 104 + 2 * 62) * sumScale;
            const linkX = S.x + (-S.w / 2 + 14) * sumScale;
            return (
              <g>
                <circle cx={x} cy={y - 60} r={34} fill="#3a4256" stroke="#a3b1c6" strokeWidth={3} />
                <path d={`M${x - 62},${y + 70} Q${x - 62},${y - 18} ${x},${y - 18} Q${x + 62},${y - 18} ${x + 62},${y + 70} Z`} fill="#3a4256" stroke="#a3b1c6" strokeWidth={3} />
                <Txt x={x + 52} y={y - 104} size={44} weight={800} color="#f7c65e">
                  ?
                </Txt>
                {openLink > 0.01 && (
                  <path
                    d={`M${x + 70},${y} Q${(x + linkX) / 2},${linkY - 10} ${linkX},${linkY}`}
                    fill="none"
                    stroke="#82bcf2"
                    strokeWidth={4}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - openLink}
                  />
                )}
                <Txt x={x} y={y + 108} size={28} weight={700} color="#cfe5ff" opacity={openLink}>
                  open the links
                </Txt>
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
