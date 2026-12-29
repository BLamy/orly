// WAL on S3, chapter 2: one message rides into a batch, hardens into fragment #7, lands unlisted in the bucket, and
// becomes durable only when a draft manifest wins the If-Match check; a second writer holding the old tag bounces off.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BAD,
  Badge,
  BucketBack,
  BucketFront,
  Card,
  CastDefs,
  CHECKSUM,
  Cross,
  Example,
  GOOD,
  INK,
  NAVY,
  SOFT,
  TILE,
  Ticket,
  Tick,
  Tile,
  Txt,
  WRITER,
  WRITER2,
  Writer,
  blip,
  cardRowY,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  stag,
  ui,
  win,
  wireLength,
  wirePath,
} from './cast';
import type { BucketGeo, CardRow } from './cast';

const voice = voiceTrack(recording);
const UID = 'wal-on-s3-2';
const D = voice.duration;
const WARM = '#fbbf24';

// ── the words ──────────────────────────────────────────────────────────────
const tMsg = voice.on(0, 'one message');
const tNotYet = voice.on(0, 'not durable');
const tBatch = voice.on(1, 'batch manager');
const tNeigh = voice.on(1, 'with its');
const tPerAppend = voice.on(1, 'one file per append');
const tTrade = voice.on(1, 'trades');
const tBig = voice.on(2, 'big enough');
const tWaited = voice.on(2, 'waited');
const tHarden = voice.on(2, 'hardens');
const tRange = voice.on(2, 'range');
const tStorage = voice.on(3, 'goes to storage');
const tAbsent = voice.on(3, 'write-if-absent');
const tSeq = voice.on(3, 'sequence number');
const tNobody = voice.on(3, 'nobody can');
const tL4 = voice.at(4);
const tPoints = voice.on(4, 'nobody points');
const tBegins = voice.on(4, 'Durability begins');
const tL5 = voice.at(5);
const tFolds = voice.on(5, 'manifest manager');
const tPointer = voice.on(5, 'appends the pointer');
const tAdds = voice.on(5, 'adds');
const tOneCond = voice.on(6, 'only on one condition');
const tStill = voice.on(6, 'still');
const tMatch = voice.on(6, 'Match');
const tL7 = voice.at(7);
const tSecond = voice.on(7, 'second writer');
const tOlder = voice.on(7, 'still holding');
const tReject = voice.on(8, 'rejected');
const tNoLonger = voice.on(8, 'no longer matches');
const tContention = voice.on(8, 'contention error');
const tL9 = voice.at(9);
const tElection = voice.on(9, 'leader election');
const tAtMost = voice.on(9, 'at most one');
const tNever = voice.on(9, 'never depended');
const tL10 = voice.at(10);
const t2000 = voice.on(10, '2,000');
const tFive = voice.on(10, 'five-sevenths');
const tTenth = voice.on(10, 'tenth of a second');

// ── geometry ───────────────────────────────────────────────────────────────
const G: BucketGeo = { cx: 430, rimY: 450, rx: 380, ry: 24, depth: 128, rb: 350 };
const TW = 66;
const TGAP = 12;
const TX0 = 124;
const TY = 468;
const TH = 106;
const tileX = (i: number) => TX0 + i * (TW + TGAP);
const tileCX = (i: number) => tileX(i) + TW / 2;
const RANGES = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79'];

const CARD = { x: 850, y: 100, w: 300 };
const TAG_HOME = { x: CARD.x + CARD.w - 40, y: CARD.y - 24 };
const DRAFT = { x: 470, y: 66 };
const STATUS = { x: 1000, y: 478 };

const TRAY = { cx: 430, cy: 236, w: 220, h: 100 };
const dotHome = (k: number) => ({ x: TRAY.cx - 80 + (k % 5) * 40, y: TRAY.cy - 20 + Math.floor(k / 5) * 40 });
const TIP = { x: 150, y: 236 };
const GATE = { x: 703, y: 448 };
const HOVER = { x: tileX(7), y: 328 };
const WALL_X = 815;

// ── the timeline ───────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Ring({ cx, cy, r, p, op, color }: { cx: number; cy: number; r: number; p: number; op: number; color: string }) {
  if (op <= 0.01) return null;
  const c = 2 * Math.PI * r;
  return (
    <g opacity={op}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={rgba(SOFT, 0.18)} strokeWidth={8} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${c * clamp01(p)} ${c}`} transform={`rotate(-90 ${cx} ${cy})`} />
      <line x1={cx} y1={cy - r - 14} x2={cx} y2={cy - r + 14} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

function Crown({ x, y, op, dotted }: { x: number; y: number; op: number; dotted: boolean }) {
  if (op <= 0.01) return null;
  return (
    <g opacity={op} transform={`translate(${x} ${y}) scale(1.5)`}>
      <path d="M -26 14 L -30 -12 L -14 0 L 0 -18 L 14 0 L 30 -12 L 26 14 Z" fill={rgba(WARM, 0.18)} stroke={WARM} strokeWidth={3.5} strokeDasharray={dotted ? '4 4' : undefined} strokeLinejoin="round" />
    </g>
  );
}

// ── the picture ────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const sheen = ((T / 7) % 1.4) / 1.4 * 1.2 - 0.1;
  const open = win(T, 0, 0.45);

  // line 0: one message
  const wIn = win(T, tMsg - 0.5, 0.6, ease.move);
  const wOut = win(T, tHarden + 0.2, 0.7, ease.move);
  const msgIn = win(T, tMsg, 0.5, ease.pop);
  const msgLabel = span(T, tMsg, tBatch, 0.4, 0.4);
  const notYet = span(T, tNotYet, tBatch - 0.2, 0.4, 0.4);

  // line 1: the batch
  const trayOn = span(T, tBatch - 0.2, tHarden + 0.3, 0.5, 0.5);
  const dotIn = (k: number) => (k === 0 ? win(T, tBatch, 0.7, ease.move) : win(T, tNeigh + (k - 1) * 0.17, 0.5, ease.move));
  const ghosts = span(T, tPerAppend, tPerAppend + 2.6, 0.4, 0.6);
  const ghostX = win(T, tPerAppend + 0.5, 0.4, ease.pop);
  const ringOn = span(T, tTrade, tHarden + 0.3, 0.4, 0.5);
  const ringP = lerp(0, 0.55, clamp01((T - tTrade) / (tWaited - tTrade))) + (T > tWaited ? 0.45 * win(T, tWaited, 0.9, ease.move) : 0);
  const sizeOn = span(T, tTrade, tHarden + 0.3, 0.4, 0.5);
  const sizeP = lerp(0.45, 1, win(T, tBig, 0.9, ease.move));
  const harden = win(T, tHarden, 0.6, ease.move);
  const tileOn = win(T, tHarden + 0.45, 0.4, ease.pop);
  const tenLabel = span(T, tHarden + 0.4, tStorage, 0.4, 0.4);
  const rangeLabel = span(T, tRange, tStorage, 0.4, 0.4);

  // line 3: to storage, through the gate
  const fly = win(T, tStorage, 1.0, ease.move);
  const gateTick = span(T, tAbsent + 0.3, tNobody + 2.6, 0.4, 0.5);
  const gateOpen = Math.min(win(T, tAbsent + 1.2, 0.4, ease.move), 1 - win(T, tAbsent + 2.2, 0.4, ease.move));
  const drop = win(T, tAbsent + 1.4, 0.6, ease.move);
  const landed = T >= tAbsent + 2.0;
  const absentLabel = span(T, tAbsent, voice.end(3) + 0.4, 0.4, 0.5);
  const nameLabel = span(T, tAbsent + 0.2, voice.end(3) + 0.4, 0.4, 0.5);
  const digits = span(T, tSeq, tNobody + 1.0, 0.3, 0.4);
  const ghostU = clamp01((T - tNobody) / 1.8);

  // line 4: nothing points at it
  const wires = Math.max(span(T, tL4 + 0.1, tFolds, 1.4, 0.6), span(T, tMatch + 0.9, tL7 + 0.2, 0.9, 0.6));
  const qMark = span(T, tPoints, tBegins + 0.3, 0.4, 0.4);
  const nothingLabel = span(T, tPoints, tL5 + 0.9, 0.4, 0.5);
  const begins = span(T, tBegins, tFolds + 0.2, 0.6, 0.4);

  // line 5: the draft
  const lift = win(T, tFolds, 1.0, ease.move);
  const back = win(T, tMatch, 0.8, ease.move);
  const swapped = T >= tMatch + 0.8;
  const row7 = win(T, tPointer, 0.6, ease.move);
  const draftWire = Math.min(win(T, tPointer + 0.4, 0.8, ease.draw), 1 - win(T, tMatch, 0.3));
  const sumOn = span(T, tAdds - 0.3, tMatch, 0.5, 0.4);
  const chip = clamp01((T - tAdds) / 1.3);
  const sumPulse = blip(T, tAdds + 1.2, 0.8);
  const sumLabels = span(T, tAdds, tMatch, 0.5, 0.4);

  // line 6: If-Match
  const cmp = win(T, tOneCond, 0.8, ease.move);
  const cmpOk = win(T, tStill, 0.5);
  const cmpOut = win(T, tMatch, 0.6);
  const flip8 = win(T, tMatch + 0.8, 0.5, ease.move);
  const wire7 = Math.min(win(T, tMatch + 0.9, 0.8, ease.draw), 1 - win(T, tL7 + 0.2, 0.6));
  const tile7Solid = win(T, tMatch + 1.0, 0.5);
  const durable = span(T, tMatch + 0.9, tL7 + 0.6, 0.4, 0.5);
  const cardGlow = Math.max(blip(T, tMatch + 0.8, 1.4), blip(T, tNever, 1.6) * 0.8);

  // lines 7–8: the second writer
  const cIn = win(T, tSecond, 0.8, ease.move);
  const cOut = win(T, tL9 + 0.1, 0.6, ease.move);
  const cmp2 = span(T, tOlder, tL9 - 0.2, 0.7, 0.5);
  const push = (() => {
    const u = (T - tReject + 0.4) / 1.6;
    if (u <= 0 || u >= 1) return 0;
    return u < 0.35 ? ease.move(u / 0.35) : 1 - ease.move((u - 0.35) / 0.65);
  })();
  const wallOn = span(T, tReject - 0.2, tL10 + 0.2, 0.3, 0.5);
  const wallHit = blip(T, tReject + 0.15, 0.6);
  const noMatch = span(T, tNoLonger, tL9 - 0.2, 0.4, 0.5);
  const contention = span(T, tContention, tL9 + 0.6, 0.4, 0.5);

  // line 9: two crowns
  const pair = span(T, tL9 + 0.3, tL10, 0.8, 0.6);
  const crowns = span(T, tElection, tNever + 0.2, 0.5, 0.8);
  const bestEffort = span(T, tElection, tL10, 0.4, 0.5);
  const atMost = span(T, tAtMost, tL10 + 0.2, 0.4, 0.5);
  const push2 = (() => {
    const u = (T - tAtMost) / 1.4;
    if (u <= 0 || u >= 1) return 0;
    return u < 0.35 ? ease.move(u / 0.35) : 1 - ease.move((u - 0.35) / 0.65);
  })();
  const wallLit = win(T, tNever, 0.6);
  const reach = win(T, tAtMost - 0.2, 0.5, ease.move);
  const greenX = lerp(620, WALL_X - 12, reach);
  const coralX = lerp(620, WALL_X - 12, push2);

  // line 10: the speed limit
  const barOn = win(T, tL10 + 0.6, 0.6);
  const fill5 = win(T, t2000, 1.0, ease.move);
  const sevenths = win(T, tFive, 0.6);
  const clk = win(T, tTenth - 0.6, 0.5);
  const clkP = win(T, tTenth, 0.9, ease.move);

  // ── the stored card's rows ──
  const rows: CardRow[] = RANGES.slice(0, 7).map((r, i) => ({ a: `#${i}`, b: r }));
  rows.push({ a: '#7', b: '70-79', op: swapped ? 1 : 0, hi: blip(T, tMatch + 0.8, 1.6) + blip(T, tAtMost + 0.3, 1.4) });
  const draftRows: CardRow[] = RANGES.slice(0, 7).map((r, i) => ({ a: `#${i}`, b: r }));
  draftRows.push({ a: '#7', b: '70-79', op: row7, dashed: 1 });
  draftRows.forEach((r, i) => {
    if (i < 7) r.bar = true;
  });

  const draftPos = { x: lerp(lerp(CARD.x, DRAFT.x, lift), CARD.x, back), y: lerp(lerp(CARD.y, DRAFT.y, lift), CARD.y, back) };
  const draftOn = T >= tFolds && !swapped;
  const draftTagHome = { x: draftPos.x + CARD.w - 40, y: draftPos.y - 24 };
  const draftTag = { x: lerp(draftTagHome.x, TAG_HOME.x - 112, cmp), y: lerp(draftTagHome.y, TAG_HOME.y, cmp) };

  // where is the new fragment?
  const tilePos = (() => {
    if (T < tStorage) return { x: TRAY.cx - TW / 2, y: TRAY.cy - TH / 2 };
    if (!landed) {
      const a = { x: lerp(TRAY.cx - TW / 2, HOVER.x, fly), y: lerp(TRAY.cy - TH / 2, HOVER.y, fly) - Math.sin(Math.PI * fly) * 40 };
      return { x: a.x, y: lerp(a.y, TY, drop) };
    }
    return { x: tileX(7), y: TY };
  })();

  // second writer's copy
  const copy = { x: lerp(-280, 220, cIn) + 300 * push, y: 150, w: 230 };
  const copyTagHome = { x: copy.x + copy.w - 40, y: copy.y - 22 };
  const copyTag = { x: lerp(copyTagHome.x, 600, cmp2), y: lerp(copyTagHome.y, 72, cmp2) };

  const cardRowsY = (i: number) => cardRowY(CARD.y, i);
  const ghostTile = (() => {
    if (ghostU <= 0 || ghostU >= 1) return null;
    const inU = ease.move(clamp01(ghostU / 0.4));
    const outU = ease.move(clamp01((ghostU - 0.45) / 0.55));
    const x = lerp(lerp(470, HOVER.x, inU), 470, outU);
    const y = lerp(lerp(120, HOVER.y + 6, inU), 120, outU);
    return { x, y, op: 1 - clamp01((ghostU - 0.75) / 0.25) };
  })();

  return (
    <g>
      <CastDefs uid={UID} />
      <BucketBack g={G} uid={UID} opacity={open} />
      {/* the stored fragments */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Tile key={i} x={tileX(i)} y={TY} w={TW} h={TH} uid={UID} seed={i} marks={6} opacity={open} />
      ))}
      {/* the new fragment, once it is in the bucket */}
      {landed && <Tile x={tileX(7)} y={TY} w={TW} h={TH} uid={UID} label="#7" size={22} seed={7} marks={4} dashed={1 - tile7Solid} glow={blip(T, tMatch + 1.0, 1.0)} />}
      <BucketFront g={G} uid={UID} opacity={open} sheen={sheen} />

      {/* the gate over slot 7 */}
      {(T > tStorage + 0.5 && T < voice.end(3) + 0.9) && (
        <g opacity={span(T, tStorage + 0.5, voice.end(3) + 0.4, 0.4, 0.5)}>
          <rect x={GATE.x - 52} y={GATE.y - 18} width={10} height={30} rx={3} fill={SOFT} />
          <rect x={GATE.x + 42} y={GATE.y - 18} width={10} height={30} rx={3} fill={SOFT} />
          <g transform={`rotate(${-80 * gateOpen} ${GATE.x - 47} ${GATE.y - 12})`}>
            <rect x={GATE.x - 47} y={GATE.y - 16} width={94} height={9} rx={4} fill={mix(SOFT, GOOD, gateTick)} />
          </g>
        </g>
      )}

      {/* wires from the stored card */}
      {wires > 0.01 &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const y0 = cardRowsY(i);
          const L = wireLength(CARD.x, y0, tileCX(i), TY);
          const p = T > tMatch ? wires : stag(wires, i, 7, 2.5);
          return <path key={i} d={wirePath(CARD.x, y0, tileCX(i), TY - 4)} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray={`${L * p} ${L}`} opacity={Math.min(1, wires * 3)} />;
        })}
      {qMark > 0.01 && (
        <g opacity={qMark}>
          <path d={wirePath(CARD.x, cardRowsY(7), tileCX(7), TY - 4)} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="6 8" opacity={0.8} />
          <circle cx={tileCX(7)} cy={cardRowsY(7)} r={24} fill={NAVY} stroke={BAD} strokeWidth={3} />
          <Txt x={tileCX(7)} y={cardRowsY(7) + 1} size={30} weight={800} color={BAD}>
            ?
          </Txt>
        </g>
      )}
      {begins > 0.01 && (
        <g opacity={begins * 0.8}>
          <path d={`M ${tileCX(7)} ${TY - 10} V ${cardRowsY(7) + 14} Q ${tileCX(7)} ${cardRowsY(7)} ${tileCX(7) + 14} ${cardRowsY(7)} H ${CARD.x - 16}`} fill="none" stroke={AMBER_LIT} strokeWidth={4} strokeLinecap="round" />
          <path d={`M ${CARD.x - 4} ${cardRowsY(7)} l -18 -11 v 22 Z`} fill={AMBER_LIT} />
        </g>
      )}
      {wire7 > 0.01 && (
        <path d={wirePath(CARD.x, cardRowsY(7), tileCX(7), TY - 4)} fill="none" stroke={AMBER_LIT} strokeWidth={4} strokeDasharray={`${wireLength(CARD.x, cardRowsY(7), tileCX(7), TY) * wire7} 2000`} />
      )}

      {/* the stored card */}
      <Card x={CARD.x} y={CARD.y} w={CARD.w} rows={rows} uid={UID} size={24} glow={cardGlow + wallLit * 0.5} opacity={open} note="an example" />
      <Ticket x={TAG_HOME.x} y={TAG_HOME.y} from="v7" to="v8" flip={flip8} uid={UID} opacity={open} glow={cmpOk * (1 - cmpOut) + blip(T, tMatch + 0.8, 1.0) + blip(T, tOlder, 1.4)} />

      {/* line 0: the writer and its message */}
      <Writer x={lerp(-200, TIP.x, wIn) - wOut * 380} y={TIP.y} color={WRITER} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
        if (T >= tHarden + 0.6) return null;
        const p = dotIn(k);
        if (k > 0 && p <= 0) return null;
        const start = k === 0 ? { x: lerp(TIP.x + 20, 230, msgIn), y: TIP.y } : { x: TIP.x + 20, y: TIP.y };
        const home = dotHome(k);
        let x = lerp(start.x, home.x, p);
        let y = lerp(start.y, home.y, p) - Math.sin(Math.PI * p) * 50;
        const wob = Math.sin(T * 2.4 + k * 1.3) * 2.5 * (p >= 1 ? 1 : 0);
        x = lerp(x, TRAY.cx, harden);
        y = lerp(y + wob, TRAY.cy, harden);
        const r = k === 0 ? lerp(18, 14, p) : 14;
        return (
          <g key={k} opacity={k === 0 ? msgIn : 1}>
            <circle cx={x} cy={y} r={r + 8} fill={rgba(WRITER, 0.22)} />
            <circle cx={x} cy={y} r={r} fill={mix(WRITER, '#ffffff', 0.25)} />
          </g>
        );
      })}
      <Txt x={230} y={186} size={30} color={WRITER} opacity={msgLabel}>
        1 message
      </Txt>
      <Badge x={230} y={292} text="not durable yet" size={22} color={WARM} opacity={notYet} />

      {/* line 1: the tray, the clock, the size bar */}
      {trayOn > 0.01 && (
        <g opacity={trayOn}>
          <path d={`M ${TRAY.cx - TRAY.w / 2} ${TRAY.cy - TRAY.h / 2} V ${TRAY.cy + TRAY.h / 2 - 14} Q ${TRAY.cx - TRAY.w / 2} ${TRAY.cy + TRAY.h / 2} ${TRAY.cx - TRAY.w / 2 + 14} ${TRAY.cy + TRAY.h / 2} H ${TRAY.cx + TRAY.w / 2 - 14} Q ${TRAY.cx + TRAY.w / 2} ${TRAY.cy + TRAY.h / 2} ${TRAY.cx + TRAY.w / 2} ${TRAY.cy + TRAY.h / 2 - 14} V ${TRAY.cy - TRAY.h / 2}`} fill={rgba(SOFT, 0.06)} stroke={SOFT} strokeWidth={4} strokeLinecap="round" />
          <Txt x={TRAY.cx} y={TRAY.cy - TRAY.h / 2 - 30} size={28} color={SOFT}>
            batch manager
          </Txt>
        </g>
      )}
      <Ring cx={TRAY.cx} cy={TRAY.cy} r={168} p={ringP} op={ringOn} color={WARM} />
      <Txt x={TRAY.cx + 150} y={TRAY.cy - 168} size={26} color={WARM} anchor="start" opacity={ringOn}>
        waits up to 100 ms
      </Txt>
      {sizeOn > 0.01 && (
        <g opacity={sizeOn}>
          <rect x={TRAY.cx + 130} y={TRAY.cy - 50} width={20} height={100} rx={6} fill="none" stroke={SOFT} strokeWidth={2.5} />
          <rect x={TRAY.cx + 133} y={TRAY.cy + 47 - 94 * sizeP} width={14} height={94 * sizeP} rx={4} fill={TILE} />
          <line x1={TRAY.cx + 122} x2={TRAY.cx + 158} y1={TRAY.cy - 50} y2={TRAY.cy - 50} stroke={INK} strokeWidth={3} />
        </g>
      )}
      {ghosts > 0.01 && (
        <g opacity={ghosts}>
          {Array.from({ length: 10 }, (_, k) => (
            <rect key={k} x={TRAY.cx - 155 + k * 32} y={350} width={24} height={34} rx={4} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="4 3" />
          ))}
          <Cross x={TRAY.cx} y={367} r={60} p={ghostX} />
        </g>
      )}

      {/* line 2: the batch hardens into #7 */}
      {tileOn > 0.01 && !landed && (
        <Tile x={tilePos.x} y={tilePos.y} w={TW} h={TH} uid={UID} label="#7" size={22} seed={7} marks={4} opacity={tileOn} glow={blip(T, tHarden + 0.45, 0.7)} />
      )}
      <Txt x={TRAY.cx} y={TRAY.cy + 100} size={28} opacity={tenLabel}>
        10 messages, 1 file
      </Txt>
      <Txt x={TRAY.cx + 54} y={TRAY.cy - 18} size={28} anchor="start" opacity={rangeLabel}>
        #7: positions 70-79
      </Txt>
      <Example x={TRAY.cx + 54} y={TRAY.cy + 20} anchor="start" opacity={Math.max(rangeLabel, tenLabel)} />

      {/* line 3: write-if-absent */}
      <Tick x={GATE.x + 80} y={HOVER.y + 40} r={24} p={gateTick} opacity={gateTick} />
      <Txt x={HOVER.x - 24} y={HOVER.y + 10} size={28} anchor="end" opacity={absentLabel}>
        only if the name is free
      </Txt>
      {nameLabel > 0.01 && (
        <text x={HOVER.x - 24} y={HOVER.y + 56} fontSize={24} fontFamily={mono} fontWeight={700} textAnchor="end" dominantBaseline="middle" fill={TILE} opacity={nameLabel}>
          FragmentSeqNo=…<tspan fill={mix(TILE, AMBER_LIT, digits)}>0007</tspan>.parquet
        </text>
      )}
      {ghostTile && (
        <g opacity={ghostTile.op}>
          <Tile x={ghostTile.x} y={ghostTile.y} w={TW} h={TH} uid={UID} label="#7" size={22} dashed={1} tint={WRITER2} />
          <Cross x={GATE.x} y={HOVER.y - 20} r={34} p={clamp01((ghostU - 0.38) * 5)} opacity={1 - clamp01((ghostU - 0.7) / 0.3)} />
        </g>
      )}

      {/* line 4 */}
      <Txt x={STATUS.x} y={STATUS.y} size={28} color={BAD} opacity={nothingLabel}>
        nothing points at it yet
      </Txt>

      {/* line 5: the draft manifest */}
      {draftOn && (
        <g>
          {draftWire > 0.01 && (
            <line x1={tileCX(7)} y1={draftPos.y + 44 + 8 * 34 + 14} x2={tileCX(7)} y2={lerp(draftPos.y + 44 + 8 * 34 + 14, TY - 4, draftWire)} stroke={AMBER_LIT} strokeWidth={3} strokeDasharray="7 6" />
          )}
          <Card x={draftPos.x} y={draftPos.y} w={CARD.w} rows={draftRows} uid={UID} size={24} draft={1} title="draft" minRows={7} />
          <Ticket x={draftTag.x} y={draftTag.y} from="v7" uid={UID} opacity={1 - cmpOut} glow={cmpOk} />
        </g>
      )}
      {sumOn > 0.01 && (
        <g opacity={sumOn}>
          <circle cx={300} cy={250} r={56 + 6 * sumPulse} fill={rgba(CHECKSUM, 0.06 + 0.12 * sumPulse)} stroke={CHECKSUM} strokeWidth={3} />
          <Txt x={300} y={252} size={26} color={CHECKSUM} weight={800}>
            setsum
          </Txt>
        </g>
      )}
      {chip > 0 && chip < 1 && (
        <g opacity={1 - clamp01((chip - 0.85) / 0.15)}>
          <Badge x={lerp(tileCX(7), 300, ease.move(chip))} y={lerp(TY - 20, 250, ease.move(chip)) - Math.sin(Math.PI * chip) * 90} text="+" size={26} />
        </g>
      )}
      {sumLabels > 0.01 && (
        <text textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={26} opacity={sumLabels} dominantBaseline="middle">
          <tspan x={300} y={340} fill={INK}>setsum =</tspan>
          <tspan x={300} y={372} fill={INK}>a checksum of the whole log</tspan>
        </text>
      )}
      <Txt x={300} y={160} size={26} color={CHECKSUM} opacity={sumLabels * win(T, tAdds + 0.2, 0.4)}>
        + this fragment's checksum
      </Txt>

      {/* line 6: If-Match */}
      {cmp > 0.01 && (
        <g opacity={cmp * (1 - cmpOut)}>
          <g stroke={mix('#e6edf6', GOOD, cmpOk)} strokeWidth={5} strokeLinecap="round">
            <line x1={TAG_HOME.x - 66} x2={TAG_HOME.x - 48} y1={TAG_HOME.y - 3} y2={TAG_HOME.y - 3} />
            <line x1={TAG_HOME.x - 66} x2={TAG_HOME.x - 48} y1={TAG_HOME.y + 7} y2={TAG_HOME.y + 7} />
          </g>
          <Txt x={TAG_HOME.x - 162} y={TAG_HOME.y + 2} size={28} anchor="end" color={mix('#e6edf6', GOOD, cmpOk)}>
            If-Match
          </Txt>
        </g>
      )}
      <Txt x={STATUS.x} y={STATUS.y} size={30} weight={700} color={GOOD} opacity={durable}>
        now durable
      </Txt>

      {/* lines 7–8: the second writer */}
      {cIn > 0.01 && cOut < 1 && (
        <g opacity={1 - cOut}>
          <Card x={copy.x} y={copy.y} w={copy.w} rows={RANGES.slice(0, 7).map((r, i) => ({ a: `#${i}`, b: r, bar: true }))} uid={UID} rowH={30} size={20} title="its copy" draft={1} />
          {push > 0.01 && <rect x={copy.x - 6} y={copy.y - 6} width={copy.w + 12} height={44 + 7 * 30 + 26} rx={14} fill="none" stroke={BAD} strokeWidth={5} opacity={clamp01(wallHit * 2)} />}
          <Writer x={copy.x - 4} y={copy.y + 134} color={WRITER2} />
          <Ticket x={copyTag.x} y={copyTag.y} from="v7" uid={UID} glow={blip(T, tOlder, 1.4)} />
        </g>
      )}
      {cmp2 > 0.01 && (
        <g opacity={cmp2}>
          <Ticket x={lerp(TAG_HOME.x, 740, cmp2)} y={lerp(TAG_HOME.y, 72, cmp2)} from="v8" uid={UID} />
          <g stroke={BAD} strokeWidth={5} strokeLinecap="round">
            <line x1={660} x2={680} y1={68} y2={68} />
            <line x1={660} x2={680} y1={78} y2={78} />
            <line x1={664} x2={676} y1={86} y2={60} />
          </g>
          <g opacity={1 - noMatch}>
            <Txt x={600} y={122} size={26} color={WRITER2}>
              its tag
            </Txt>
            <Txt x={744} y={122} size={26} color={AMBER_LIT}>
              stored tag
            </Txt>
          </g>
        </g>
      )}
      <Txt x={650} y={122} size={28} color={BAD} opacity={noMatch}>
        v7 does not match v8
      </Txt>
      {wallOn > 0.01 && (
        <g opacity={wallOn}>
          <rect x={WALL_X - 7} y={110} width={14} height={326} rx={7} fill={mix(mix(SOFT, BAD, wallHit + blip(T, tAtMost + 0.45, 0.6)), AMBER_LIT, wallLit)} opacity={0.9} />
          {wallLit > 0.01 && <rect x={WALL_X - 18} y={100} width={36} height={346} rx={18} fill={rgba(AMBER_LIT, 0.22 * wallLit)} />}
        </g>
      )}
      <Txt x={60} y={72} size={28} color={WRITER2} anchor="start" opacity={contention}>
        contention error, not an overwrite
      </Txt>

      {/* line 9: two leaders */}
      {pair > 0.01 && (
        <g opacity={pair}>
          <Writer x={coralX} y={210} color={WRITER2} />
          <Writer x={greenX} y={350} color={WRITER} />
          <Crown x={coralX - 80} y={150} op={crowns} dotted />
          <Crown x={greenX - 80} y={290} op={crowns} dotted />
          <Cross x={coralX - 80} y={262} r={30} p={win(T, tAtMost + 0.5, 0.4)} opacity={atMost} />
          <Tick x={greenX - 80} y={402} r={24} p={win(T, tAtMost + 0.5, 0.5)} opacity={atMost} />
        </g>
      )}
      <Txt x={300} y={110} size={28} color={WARM} opacity={bestEffort}>
        election: best effort
      </Txt>
      <Txt x={WALL_X} y={74} size={28} opacity={atMost}>
        at most one wins
      </Txt>

      {/* line 10: the speed limit */}
      {barOn > 0.01 && (
        <g opacity={barOn}>
          {Array.from({ length: 7 }, (_, k) => {
            const x = 90 + k * 100;
            const f = clamp01(fill5 * 5 - k);
            return (
              <g key={k}>
                <rect x={x + 3} y={230} width={94} height={52} rx={8} fill={rgba(SOFT, 0.07)} stroke={rgba(SOFT, 0.55)} strokeWidth={2} />
                {k < 5 && f > 0 && <rect x={x + 3} y={230} width={94 * f} height={52} rx={8} fill={WRITER} />}
              </g>
            );
          })}
        </g>
      )}
      <Txt x={340} y={150} size={80} weight={800} color={INK} opacity={win(T, t2000, 0.5)}>
        2,000
      </Txt>
      <Txt x={340} y={204} size={26} opacity={win(T, t2000 + 0.3, 0.5)}>
        operations a second, default
      </Txt>
      {sevenths > 0.01 && (
        <g opacity={sevenths}>
          <path d={`M 93 300 V 312 H 787 V 300`} fill="none" stroke={SOFT} strokeWidth={3} />
          <Txt x={440} y={344} size={28}>
            5/7 of what S3 allows
          </Txt>
        </g>
      )}
      <Ring cx={140} cy={395} r={34} p={clkP} op={clk} color={WARM} />
      <Txt x={196} y={396} size={28} anchor="start" color={WARM} opacity={clk}>
        each batch waits up to 100 ms
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
