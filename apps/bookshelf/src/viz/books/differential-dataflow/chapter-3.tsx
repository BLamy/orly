// Differential Dataflow, chapter 3: one shelf on a time ruler is the trace. Updates are staged ahead of the magenta
// frontier, sealed into slate bricks keyed A, B, C, merged, shared by three readers, compacted, and looked up at once.
import type { ReactNode } from "react";
import {
  CAMERA_HOME,
  Camera,
  Timeline,
  cameraInterp,
  ease,
  voiceTrack,
} from "../../core";
import type { CameraState, ChannelRef, SceneState } from "../../core";
import {
  CastDefs,
  Chip,
  FrontierDefs,
  FrontierLine,
  Glow,
  INK,
  Label,
  MAGENTA_LIT,
  MINUS_LIT,
  MiniChip,
  PLUS_LIT,
  Padlock,
  SLATE_LIT,
  SOFT,
  Tag,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
  ui,
  vis,
} from "./cast";
import recording from "./chapter-3.voice.json";

const voice = voiceTrack(recording);
const UID = "differential-dataflow-3";

// ── the example updates (two waves of four) ──
type Up = { k: "A" | "B" | "C"; t: number; d: number };
const W1: Up[] = [
  { k: "B", t: 0, d: 1 },
  { k: "A", t: 0, d: 1 },
  { k: "C", t: 1, d: 1 },
  { k: "A", t: 1, d: -1 },
];
const W2: Up[] = [
  { k: "C", t: 2, d: 1 },
  { k: "B", t: 2, d: -1 },
  { k: "A", t: 3, d: 1 },
  { k: "B", t: 3, d: 1 },
];
const LANES = ["A", "B", "C"] as const;
const laneOf = (k: string) => LANES.indexOf(k as "A");
const SUMS = LANES.map((k) =>
  [...W1, ...W2].filter((u) => u.k === k).reduce((a, u) => a + u.d, 0),
); // A +1, B +1, C +2

// ── geometry: a time ruler ──
const X = (t: number) => 130 + t * 190;
const SHELF_Y = 478;
const BRICK_TOP = 246;
const laneY = (l: number) => 296 + l * 62;
const tileX = (t: number) => X(Math.floor(t / 2) * 2) + 95 + (t % 2) * 190;
const TILE_S = 1.2;
const STAGE_OFF = [-48, 40, -26, 52];
const RIGHT_X = 1070;

// stream of old updates (lines 0–1)
const STREAM = Array.from({ length: 17 }, (_, i) => ({
  x: 76 + i * 46,
  k: "ABCBACBBCAABCBACB"[i],
}));
const STREAM_Y = 400;
const JOIN = { x: 1030, y: 400, r: 92 };

// geometric merge of many batches (line 7): group sizes shrink toward the new end
const SLIVERS = 40;
const SL_X0 = 300;
const SL_W = (1160 - SL_X0) / SLIVERS;
const GROUPS = [16, 8, 8, 4, 2, 1, 1];
const groupOf: number[] = [];
const groupFirst: boolean[] = [];
const groupLast: boolean[] = [];
GROUPS.forEach((n, gi) => {
  for (let j = 0; j < n; j++) {
    groupOf.push(gi);
    groupFirst.push(j === 0);
    groupLast.push(j === n - 1);
  }
});

// the readers
const READERS = [
  { name: "join", x: 300, y: 100, at: "Join" },
  { name: "count", x: 660, y: 94, at: "count" },
  { name: "distinct", x: 1040, y: 100, at: "distinct" },
];
const HANDLE_T = [0.7, 1.9, 3.1];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel("life", 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>("cam", CAMERA_HOME, cameraInterp);

  // line 0: a join asks about B
  const streamIn = tl.channel("streamIn", 0);
  tl.tween(streamIn, 1, { at: 0, dur: 0.9, ease: ease.linear });
  tl.tween(streamIn, 2, {
    at: voice.on(2, "builds") - 0.6,
    dur: 0.9,
    ease: ease.move,
  });
  const joinIn = vis(tl, "joinIn", 0.05, voice.on(2, "builds") - 0.6, 0.5, 0.7);
  const chip1 = tl.channel("chip1", 0);
  tl.tween(chip1, 1, {
    at: voice.on(0, "fresh") - 0.1,
    dur: 1.0,
    ease: ease.move,
  });
  tl.tween(chip1, 2, { at: voice.at(1) - 0.3, dur: 0.7, ease: ease.move });
  const keyB = vis(
    tl,
    "keyB",
    voice.on(0, "key") - 0.05,
    voice.at(1) - 0.3,
    0.4,
    0.4,
  );
  const ask = vis(tl, "ask", voice.on(0, "what") - 0.05, voice.at(1), 0.5, 0.4);
  const pastB = vis(
    tl,
    "pastB",
    voice.on(0, "everything") - 0.05,
    voice.at(1),
    0.5,
    0.4,
  );

  // line 1: re-read everything for every difference
  const scan = tl.channel("scan", 0);
  tl.tween(scan, 1, { at: voice.at(1) - 0.05, dur: 1.7, ease: ease.linear });
  tl.tween(scan, 2, {
    at: voice.on(1, "arriving") - 0.1,
    dur: 1.4,
    ease: ease.linear,
  });
  const chip2 = tl.channel("chip2", 0);
  tl.tween(chip2, 1, {
    at: voice.on(1, "every") - 0.3,
    dur: 0.6,
    ease: ease.move,
  });
  tl.tween(chip2, 2, {
    at: voice.on(2, "builds") - 0.6,
    dur: 0.6,
    ease: ease.move,
  });
  const reread = vis(
    tl,
    "reread",
    voice.on(1, "Re-reading") - 0.05,
    voice.on(2, "builds") - 0.6,
    0.5,
    0.5,
  );
  const batchLand = vis(
    tl,
    "batchLand",
    voice.on(1, "batch") - 0.05,
    voice.on(2, "builds") - 0.6,
    0.4,
    0.5,
  );

  // line 2: build the index once; stage and file
  const shelf = tl.channel("shelf", 0);
  tl.tween(shelf, 1, {
    at: voice.on(2, "index") - 0.1,
    dur: 1.2,
    ease: ease.draw,
  });
  const tray1 = vis(
    tl,
    "tray1",
    voice.on(2, "index") + 0.4,
    voice.on(3, "seals"),
    0.5,
    0.6,
  );
  const arrLbl = vis(
    tl,
    "arrLbl",
    voice.on(2, "arrange") - 0.05,
    voice.on(3, "seals"),
    0.45,
    0.5,
  );
  const stage1 = tl.channel("stage1", 0);
  tl.tween(stage1, 1, {
    at: voice.on(2, "stages") - 0.05,
    dur: 1.8,
    ease: ease.linear,
  });
  const staged = vis(
    tl,
    "staged",
    voice.on(2, "stages") - 0.05,
    voice.on(2, "files") - 0.1,
    0.4,
    0.3,
  );
  const file1 = tl.channel("file1", 0);
  tl.tween(file1, 1, {
    at: voice.on(2, "files") - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const filed = vis(
    tl,
    "filed",
    voice.on(2, "files") - 0.05,
    voice.on(3, "seals"),
    0.45,
    0.4,
  );
  const lanes = vis(tl, "lanes", voice.on(2, "files") - 0.05, undefined, 0.6);

  // line 3: the frontier advances, a batch seals
  const fOn = vis(tl, "fOn", voice.at(3) - 0.05, undefined, 0.4);
  const front = tl.channel("front", 0);
  tl.tween(front, 2, {
    at: voice.on(3, "advances") - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const fLbl1 = vis(
    tl,
    "fLbl1",
    voice.on(3, "frontier") - 0.05,
    voice.at(4) - 0.2,
    0.4,
    0.4,
  );
  const seal1 = tl.channel("seal1", 0);
  tl.tween(seal1, 1, {
    at: voice.on(3, "seals") - 0.05,
    dur: 0.8,
    ease: ease.move,
  });
  const b1Lbl = vis(
    tl,
    "b1Lbl",
    voice.on(3, "exactly") - 0.05,
    voice.on(7, "thousand") - 0.2,
    0.5,
    0.4,
  );
  const lock = vis(tl, "lock", voice.on(3, "Sorted") - 0.05, undefined, 0.4);
  const sortedLbl = vis(
    tl,
    "sortedLbl",
    voice.on(3, "Sorted") - 0.05,
    voice.at(4) - 0.2,
    0.45,
    0.4,
  );

  // line 4: look inside — an index
  tl.tween(
    cam,
    { x: 300, y: 385, k: 1.5 },
    { at: voice.on(4, "Look") - 0.05, dur: 1.2, ease: ease.move },
  );
  tl.tween(cam, CAMERA_HOME, {
    at: voice.at(5) - 0.1,
    dur: 1.2,
    ease: ease.move,
  });
  const notLog = vis(
    tl,
    "notLog",
    voice.on(4, "not") - 0.05,
    voice.at(5) - 0.2,
    0.4,
    0.4,
  );
  const logStrike = tl.channel("logStrike", 0);
  tl.tween(logStrike, 1, {
    at: voice.on(4, "log") - 0.05,
    dur: 0.4,
    ease: ease.enter,
  });
  const isIndex = vis(
    tl,
    "isIndex",
    voice.on(4, "index") - 0.05,
    voice.at(5) - 0.2,
    0.4,
    0.4,
  );
  const keyLit = ["A", "B", "C"].map((k, i) => {
    const ch = tl.channel(`keyLit${i}`, 0);
    tl.tween(ch, 1, {
      at: voice.on(4, `key ${k}`) - 0.05,
      dur: 0.4,
      ease: ease.enter,
    });
    tl.tween(ch, 0.35, {
      at: voice.on(4, `key ${k}`) + 1.0,
      dur: 0.5,
      ease: ease.move,
    });
    tl.tween(ch, 0, { at: voice.at(5) - 0.2, dur: 0.4, ease: ease.move });
    return ch;
  });

  // line 5: a second batch begins exactly where the first ended
  const tray2 = vis(
    tl,
    "tray2",
    voice.on(5, "updates") - 0.1,
    voice.on(5, "seals"),
    0.5,
    0.6,
  );
  const stage2 = tl.channel("stage2", 0);
  tl.tween(stage2, 1, {
    at: voice.on(5, "updates") - 0.1,
    dur: 1.4,
    ease: ease.linear,
  });
  tl.tween(front, 4, {
    at: voice.on(5, "advances") - 0.05,
    dur: 1.0,
    ease: ease.move,
  });
  const fLbl2 = vis(
    tl,
    "fLbl2",
    voice.on(5, "frontier") - 0.05,
    voice.on(5, "beginning") - 0.1,
    0.4,
    0.4,
  );
  const file2 = tl.channel("file2", 0);
  tl.tween(file2, 1, {
    at: voice.on(5, "second") - 0.1,
    dur: 0.7,
    ease: ease.move,
  });
  const seal2 = tl.channel("seal2", 0);
  tl.tween(seal2, 1, {
    at: voice.on(5, "seals") - 0.05,
    dur: 0.8,
    ease: ease.move,
  });
  const b2Lbl = vis(
    tl,
    "b2Lbl",
    voice.on(5, "batch") - 0.05,
    voice.on(7, "thousand") - 0.2,
    0.5,
    0.4,
  );
  const seam = vis(
    tl,
    "seam",
    voice.on(5, "beginning") - 0.05,
    voice.at(6) - 0.1,
    0.5,
    0.5,
  );
  const gap = tl.channel("gap", 0);
  tl.tween(gap, 1, {
    at: voice.on(5, "writer") - 0.3,
    dur: 0.6,
    ease: ease.move,
  });
  tl.tween(gap, 2, { at: voice.on(5, "refuses"), dur: 0.5, ease: ease.linear });
  tl.tween(gap, 3, { at: voice.end(5) + 0.3, dur: 0.6, ease: ease.move });

  // line 6: the trace
  const trace = vis(
    tl,
    "trace",
    voice.on(6, "trace") - 0.05,
    voice.on(7, "thousand") - 0.2,
    0.5,
    0.4,
  );
  const order = vis(
    tl,
    "order",
    voice.on(6, "committed") - 0.05,
    voice.on(7, "thousand") - 0.2,
    0.5,
    0.4,
  );

  // line 7: a thousand batches merge into a few
  const comp = tl.channel("comp", 0);
  tl.tween(comp, 1, {
    at: voice.on(7, "thousand") - 0.1,
    dur: 1.0,
    ease: ease.move,
  });
  tl.tween(comp, 0, { at: voice.at(8) - 0.1, dur: 1.0, ease: ease.move });
  const slivers = tl.channel("slivers", 0);
  tl.tween(slivers, 1, {
    at: voice.on(7, "thousand") + 0.1,
    dur: 1.3,
    ease: ease.linear,
  });
  tl.tween(slivers, 0, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.move });
  const thousand = vis(
    tl,
    "thousand",
    voice.on(7, "thousand") - 0.05,
    voice.at(8) - 0.1,
    0.5,
    0.5,
  );
  const merge = tl.channel("merge", 0);
  tl.tween(merge, 1, {
    at: voice.on(7, "merges") - 0.05,
    dur: 3.4,
    ease: ease.linear,
  });
  const mergeLbl = vis(
    tl,
    "mergeLbl",
    voice.on(7, "merges") - 0.05,
    voice.at(8) - 0.1,
    0.5,
    0.5,
  );
  const few = vis(
    tl,
    "few",
    voice.on(7, "few") - 0.05,
    voice.at(8) - 0.1,
    0.4,
    0.5,
  );

  // line 8: shared by three readers
  const readerIn = READERS.map((r, i) =>
    vis(tl, `reader${i}`, voice.on(8, r.at) - 0.05, undefined, 0.5),
  );
  const handles = tl.channel("handles", 0);
  tl.tween(handles, 1, {
    at: voice.on(8, "reads") - 0.05,
    dur: 1.0,
    ease: ease.draw,
  });
  const sharedTags = ["communication", "computation", "memory"].map((w, i) =>
    vis(tl, `tag${i}`, voice.on(8, w) - 0.05, voice.at(9) - 0.1, 0.4, 0.4),
  );
  const once = vis(
    tl,
    "once",
    voice.on(8, "spent") - 0.05,
    voice.at(9) - 0.1,
    0.4,
    0.4,
  );

  // line 9: readers agree; the trace compacts
  const advance = tl.channel("advance", 0);
  tl.tween(advance, 1, {
    at: voice.on(9, "every") - 0.05,
    dur: 1.4,
    ease: ease.move,
  });
  const mergeB = tl.channel("mergeB", 0);
  tl.tween(mergeB, 1, {
    at: voice.on(9, "merges") - 0.05,
    dur: 0.8,
    ease: ease.move,
  });
  const compact = tl.channel("compact", 0);
  tl.tween(compact, 1, {
    at: voice.on(9, "merges") + 0.3,
    dur: 1.4,
    ease: ease.move,
  });
  const eight = vis(
    tl,
    "eight",
    voice.on(9, "compacts") - 0.4,
    voice.at(10) - 0.1,
    0.5,
    0.4,
  );
  const example = vis(tl, "example", voice.on(2, "stages"), undefined, 0.5);

  // line 10: one lookup instead of one replay
  const flowIn = tl.channel("flowIn", 0);
  tl.tween(flowIn, 1, {
    at: voice.on(10, "stream") - 0.1,
    dur: 2.2,
    ease: ease.linear,
  });
  const indexGlow = tl.channel("indexGlow", 0);
  tl.tween(indexGlow, 1, {
    at: voice.on(10, "index") - 0.1,
    dur: 1.2,
    ease: ease.linear,
  });
  const chip3 = tl.channel("chip3", 0);
  tl.tween(chip3, 1, {
    at: voice.on(10, "next") - 0.2,
    dur: 0.8,
    ease: ease.move,
  });
  const lookup = tl.channel("lookup", 0);
  tl.tween(lookup, 1, {
    at: voice.on(10, "finds") - 0.05,
    dur: 0.6,
    ease: ease.draw,
  });
  const back = tl.channel("back", 0);
  tl.tween(back, 1, {
    at: voice.on(10, "past") - 0.1,
    dur: 0.7,
    ease: ease.move,
  });
  const oneLookup = vis(
    tl,
    "oneLookup",
    voice.on(10, "one") - 0.05,
    undefined,
    0.45,
  );
  const noReplay = vis(
    tl,
    "noReplay",
    voice.on(10, "instead") - 0.05,
    undefined,
    0.45,
  );
  const replayStrike = tl.channel("replayStrike", 0);
  tl.tween(replayStrike, 1, {
    at: voice.on(10, "replay") - 0.05,
    dur: 0.4,
    ease: ease.enter,
  });

  return {
    tl,
    life,
    cam,
    streamIn,
    joinIn,
    chip1,
    keyB,
    ask,
    pastB,
    scan,
    chip2,
    reread,
    batchLand,
    shelf,
    tray1,
    arrLbl,
    stage1,
    staged,
    file1,
    filed,
    lanes,
    fOn,
    front,
    fLbl1,
    seal1,
    b1Lbl,
    lock,
    sortedLbl,
    notLog,
    logStrike,
    isIndex,
    keyLit,
    tray2,
    stage2,
    fLbl2,
    file2,
    seal2,
    b2Lbl,
    seam,
    gap,
    trace,
    order,
    comp,
    slivers,
    thousand,
    merge,
    mergeLbl,
    few,
    readerIn,
    handles,
    sharedTags,
    once,
    advance,
    mergeB,
    compact,
    eight,
    example,
    flowIn,
    indexGlow,
    chip3,
    lookup,
    back,
    oneLookup,
    noReplay,
    replayStrike,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const S = scene;
  const life = g(S.life);
  const comp = g(S.comp);
  const mergeB = g(S.mergeB);
  const compact = g(S.compact);
  const keyLit = S.keyLit.map((c) => g(c));
  const zoomed = g(S.cam).k > 1.05 ? clamp01((g(S.cam).k - 1) / 0.5) : 0;
  // during line 7 the real shelf squeezes to the left so many batches fit
  const sqx = (x: number) =>
    lerp(x, X(0) + (x - X(0)) * (150 / (X(4) - X(0))), smooth(comp));
  const tileOp = 1 - smooth(comp * 1.5);

  // ── lines 0–1: the stream and the join ──
  const streamIn = g(S.streamIn);
  const scan = g(S.scan);
  const pastB = g(S.pastB);
  const scanX =
    scan > 0 && scan < 1
      ? lerp(50, 840, scan)
      : scan > 1 && scan < 2
        ? lerp(50, 840, scan - 1)
        : -100;
  const streamEls: ReactNode[] = [];
  if (streamIn > 0.01 && streamIn < 2) {
    const leave = clamp01(streamIn - 1);
    STREAM.forEach((t, i) => {
      const u =
        streamIn <= 1
          ? stag(streamIn, STREAM.length - 1 - i, STREAM.length, 6)
          : 1;
      if (u <= 0.01) return;
      const lit = clamp01(1 - Math.abs(t.x - scanX) / 50);
      const isB = t.k === "B" ? pastB : 0;
      const op = u * (1 - leave);
      const y = STREAM_Y + leave * 70 + Math.sin(life * 1.3 + i * 0.7) * 3;
      streamEls.push(
        <rect
          key={i}
          x={t.x - 20}
          y={y - 20}
          width={40}
          height={40}
          rx={9}
          fill={mix("#4a5366", "#e6edf6", lit)}
          stroke={isB > 0.01 ? MAGENTA_LIT : "#6b7487"}
          strokeWidth={isB > 0.01 ? 3 : 1.5}
          opacity={op}
        />,
      );
    });
    const leaveAll = clamp01(streamIn - 1);
    streamEls.push(
      <text
        key="letters"
        fontSize={24}
        fontWeight={800}
        fontFamily={ui}
        textAnchor="middle"
        dominantBaseline="middle"
        opacity={1 - leaveAll}
      >
        {STREAM.map((t, i) => {
          const u =
            streamIn <= 1
              ? stag(streamIn, STREAM.length - 1 - i, STREAM.length, 6)
              : 1;
          const lit = clamp01(1 - Math.abs(t.x - scanX) / 50);
          const isB = t.k === "B" ? pastB : 0;
          return (
            <tspan
              key={i}
              x={t.x}
              y={
                STREAM_Y +
                1 +
                leaveAll * 70 +
                Math.sin(life * 1.3 + i * 0.7) * 3
              }
              fill={lit > 0.5 ? "#1b2232" : mix("#c5ccd8", MAGENTA_LIT, isB)}
              fillOpacity={u}
            >
              {t.k}
            </tspan>
          );
        })}
      </text>,
    );
  }
  const joinIn = g(S.joinIn);
  const chip1 = g(S.chip1);
  const chip2 = g(S.chip2);
  const joinEl =
    joinIn > 0.01 ? (
      <g opacity={joinIn}>
        <Glow
          uid={UID}
          id="gMag"
          x={JOIN.x}
          y={JOIN.y}
          r={JOIN.r * 1.8}
          opacity={
            0.35 +
            0.5 *
              Math.max(
                bump(chip1 - 1),
                bump(chip2 - 1),
                clamp01(1 - Math.abs(scanX - 840) / 60),
              )
          }
        />
        <circle
          cx={JOIN.x}
          cy={JOIN.y}
          r={JOIN.r}
          fill="#1f2738"
          stroke={MAGENTA_LIT}
          strokeWidth={4}
        />
        <text
          x={JOIN.x}
          y={JOIN.y + 2}
          fontSize={36}
          fontWeight={800}
          fontFamily={ui}
          fill={INK}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          join
        </text>
        <line
          x1={850}
          y1={STREAM_Y}
          x2={JOIN.x - JOIN.r}
          y2={STREAM_Y}
          stroke="#6b7487"
          strokeWidth={3}
          strokeDasharray="4 6"
        />
      </g>
    ) : null;
  const incoming = (p: number, data: string, key: string) => {
    if (p <= 0.01 || p >= 2) return null;
    const u = Math.min(p, 1);
    const v = clamp01(p - 1);
    const y = lerp(-40, 250, smooth(u)) + v * 120;
    const sc = 1.0 * (1 - v * 0.7);
    return (
      <Chip
        key={key}
        uid={UID}
        x={JOIN.x}
        y={y}
        s={sc}
        data={data}
        time="t"
        diff={1}
        opacity={clamp01(u * 2) * (1 - v)}
        lit={0.4}
      />
    );
  };

  // ── the shelf ──
  const shelf = g(S.shelf);
  const front = g(S.front);
  const fOn = g(S.fOn);
  const lanes = g(S.lanes);
  const shelfEl =
    shelf > 0.01 ? (
      <g>
        <line
          x1={X(0) - 20}
          y1={SHELF_Y}
          x2={X(0) - 20 + (1180 - X(0)) * shelf}
          y2={SHELF_Y}
          stroke={SOFT}
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.75}
        />
        {[0, 2, 4].map((t) => (
          <line
            key={t}
            x1={X(t)}
            y1={SHELF_Y}
            x2={X(t)}
            y2={SHELF_Y + 12}
            stroke={SOFT}
            strokeWidth={3}
            opacity={clamp01(shelf * 2 - t / 4) * (1 - smooth(comp))}
          />
        ))}
        <text
          fontSize={24}
          fontWeight={700}
          fontFamily={ui}
          fill={SOFT}
          textAnchor="middle"
          dominantBaseline="middle"
          opacity={(1 - smooth(comp)) * clamp01(shelf * 2) * (1 - zoomed)}
        >
          {[0, 2, 4].map((t) => (
            <tspan key={t} x={X(t)} y={SHELF_Y + 32}>
              {t}
            </tspan>
          ))}
        </text>
        <text
          x={100}
          fontSize={28}
          fontWeight={800}
          fontFamily={ui}
          fill={SOFT}
          textAnchor="middle"
          dominantBaseline="middle"
          opacity={lanes * (1 - zoomed) * tileOp}
        >
          {LANES.map((k, l) => (
            <tspan key={k} x={100} y={laneY(l) + 1}>
              {k}
            </tspan>
          ))}
        </text>
      </g>
    ) : null;

  // ── bricks ──
  const seal1 = g(S.seal1);
  const seal2 = g(S.seal2);
  const tray1 = g(S.tray1);
  const tray2 = g(S.tray2);
  const brick = (
    key: string,
    x0: number,
    x1: number,
    seal: number,
    tray: number,
    op = 1,
  ) => {
    if (op <= 0.01 || (seal <= 0.01 && tray <= 0.01)) return null;
    const a = sqx(x0) + 4;
    const b = sqx(x1) - 4;
    return (
      <g key={key} opacity={op}>
        {tray > 0.01 && (
          <rect
            x={a}
            y={BRICK_TOP}
            width={b - a}
            height={SHELF_Y - 8 - BRICK_TOP}
            rx={16}
            fill={MAGENTA_LIT}
            fillOpacity={0.05 * tray}
            stroke={SOFT}
            strokeWidth={2.5}
            strokeDasharray="10 8"
            opacity={tray * (1 - seal)}
          />
        )}
        {seal > 0.01 && (
          <g opacity={seal}>
            <rect
              x={a + 3}
              y={BRICK_TOP + 8}
              width={b - a}
              height={SHELF_Y - 8 - BRICK_TOP}
              rx={16}
              fill="#000"
              opacity={0.35}
            />
            <rect
              x={a}
              y={BRICK_TOP}
              width={b - a}
              height={SHELF_Y - 8 - BRICK_TOP}
              rx={16}
              fill={`url(#${UID}-slate)`}
              stroke={SLATE_LIT}
              strokeWidth={2.5}
            />
            <rect
              x={a + 8}
              y={BRICK_TOP + 6}
              width={b - a - 16}
              height={18}
              rx={9}
              fill="#fff"
              opacity={0.07}
            />
          </g>
        )}
      </g>
    );
  };
  const brickEls = [
    brick("b1", X(0), X(2), seal1 * (1 - smooth(mergeB)), tray1),
    brick("b2", X(2), X(4), seal2 * (1 - smooth(mergeB)), tray2),
    brick("b12", X(0), X(4), smooth(mergeB), 0),
  ];

  // ── tiles ──
  const stage1 = g(S.stage1);
  const stage2 = g(S.stage2);
  const file1 = g(S.file1);
  const file2 = g(S.file2);
  const advance = g(S.advance);
  const lookup = g(S.lookup);
  const tileEls: ReactNode[] = [];
  const wave = (
    W: Up[],
    lo: number,
    stage: number,
    file: number,
    tag: string,
  ) => {
    W.forEach((u, k) => {
      const p = smooth(stag(stage, k, 4, 1.4));
      if (p <= 0.01) return;
      const sx = X(lo) + 190 + STAGE_OFF[k] * 1.2;
      const sy = 282 + k * 52;
      const tx = tileX(u.t);
      const ty = laneY(laneOf(u.k));
      const f = smooth(file);
      let x = lerp(sx, tx, f);
      let y = lerp(lerp(-40, sy, p), ty, f);
      const rot = (1 - f) * [-5, 4, -3, 6][k];
      // compaction: the lane's tiles slide together into one
      const cu = smooth(compact);
      x = lerp(x, X(2), cu);
      y = lerp(y, laneY(laneOf(u.k)), cu);
      const op = clamp01(p * 2) * (1 - smooth((compact - 0.55) / 0.3)) * tileOp;
      const lit = keyLit[laneOf(u.k)];
      tileEls.push(
        <MiniChip
          key={`${tag}${k}`}
          x={sqx(x)}
          y={y}
          s={TILE_S}
          k={u.k}
          time={`t${u.t}`}
          diff={u.d}
          rot={rot}
          opacity={op}
          lit={lit}
        />,
      );
    });
  };
  wave(W1, 0, stage1, file1, "w1");
  wave(W2, 2, stage2, file2, "w2");
  if (compact > 0.5) {
    LANES.forEach((k, l) => {
      const op = smooth((compact - 0.55) / 0.3);
      const isB = k === "B";
      tileEls.push(
        <MiniChip
          key={`c${k}`}
          x={X(2)}
          y={laneY(l)}
          s={1.3}
          k={k}
          diff={SUMS[l]}
          opacity={op}
          lit={
            isB
              ? Math.max(bump(lookup), g(S.back) > 0 && g(S.back) < 1 ? 1 : 0) +
                g(S.indexGlow) * 0.3
              : g(S.indexGlow) * 0.3
          }
        />,
      );
    });
  }

  // ── many batches (line 7) ──
  const slivers = g(S.slivers);
  const merge = g(S.merge);
  const sliverEls: ReactNode[] = [];
  if (slivers > 0.01) {
    for (let i = 0; i < SLIVERS; i++) {
      const u = stag(slivers, i, SLIVERS, 8);
      if (u <= 0.01) continue;
      const gi = groupOf[i];
      const thr = gi / GROUPS.length;
      const mu = smooth((merge - thr * 0.75) / 0.22);
      const inner = lerp(2.5, 0, mu);
      const l = SL_X0 + i * SL_W + (groupFirst[i] ? 4 : inner);
      const r = SL_X0 + (i + 1) * SL_W - (groupLast[i] ? 4 : inner);
      sliverEls.push(
        <rect
          key={i}
          x={l}
          y={BRICK_TOP + (1 - u) * 60}
          width={Math.max(1, r - l)}
          height={SHELF_Y - 8 - BRICK_TOP - (1 - u) * 60}
          rx={groupFirst[i] || groupLast[i] ? 8 : 0}
          fill={mix("#556377", "#3d4a5c", mu)}
          stroke={SLATE_LIT}
          strokeWidth={1}
          strokeOpacity={0.5}
          opacity={u * slivers}
        />,
      );
    }
  }

  // ── the gap brick that is refused ──
  const gap = g(S.gap);
  const gapEl =
    gap > 0.01 && gap < 3
      ? (() => {
          const enter = smooth(Math.min(gap, 1));
          const shake =
            gap > 1 && gap < 2 ? Math.sin((gap - 1) * Math.PI * 6) * 8 : 0;
          const leave = clamp01(gap - 2);
          const x0 = X(4.3) + (1 - enter) * 220 + leave * 160 + shake;
          const x1 = X(5.6) + (1 - enter) * 220 + leave * 160 + shake;
          const op = enter * (1 - leave);
          return (
            <g opacity={op}>
              <rect
                x={x0}
                y={BRICK_TOP}
                width={x1 - x0}
                height={SHELF_Y - 8 - BRICK_TOP}
                rx={16}
                fill={MINUS_LIT}
                fillOpacity={0.1}
                stroke={MINUS_LIT}
                strokeWidth={3}
                strokeDasharray="10 7"
              />
              <g
                transform={`translate(${(X(4) + x0) / 2} ${laneY(1)})`}
                opacity={clamp01((gap - 0.8) * 3)}
              >
                <line
                  x1={-18}
                  y1={-18}
                  x2={18}
                  y2={18}
                  stroke={MINUS_LIT}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <line
                  x1={18}
                  y1={-18}
                  x2={-18}
                  y2={18}
                  stroke={MINUS_LIT}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              </g>
              <Label
                x={(x0 + x1) / 2}
                y={222}
                text="gap: refused"
                size={30}
                weight={800}
                color={MINUS_LIT}
              />
            </g>
          );
        })()
      : null;

  // ── readers ──
  const handles = g(S.handles);
  const readerEls = READERS.map((r, i) => {
    const v = g(S.readerIn[i]);
    if (v <= 0.01) return null;
    const bob = Math.sin(life * 1.1 + i * 2) * 3;
    const hx = lerp(X(HANDLE_T[i]), X(4) - 14 + i * 14, smooth(advance));
    const hy = BRICK_TOP - 4;
    const h = clamp01(handles);
    const sy = r.y + 60 + bob;
    const ex = lerp(r.x, hx, h);
    const ey = lerp(sy, hy, h);
    return (
      <g key={r.name} opacity={v}>
        {h > 0.01 && (
          <>
            <path
              d={`M${r.x},${sy} C${r.x},${(sy + ey) / 2 + 30} ${ex},${(sy + ey) / 2 - 30} ${ex},${ey}`}
              fill="none"
              stroke={MAGENTA_LIT}
              strokeWidth={3}
              opacity={0.85}
            />
            <circle cx={ex} cy={ey} r={7} fill={MAGENTA_LIT} />
          </>
        )}
        <circle
          cx={r.x}
          cy={r.y + bob}
          r={60}
          fill="#1f2738"
          stroke={MAGENTA_LIT}
          strokeWidth={3}
        />
        <text
          x={r.x}
          y={r.y + bob + 2}
          fontSize={29}
          fontWeight={800}
          fontFamily={ui}
          fill={INK}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {r.name}
        </text>
      </g>
    );
  });

  // ── the frontier ──
  const fx = sqx(X(front));
  const frontierEl = (
    <FrontierLine
      uid={UID}
      x={fx}
      y0={212}
      y1={SHELF_Y + 14}
      phase={life * 2.2}
      amp={5}
      opacity={fOn * (1 - smooth(comp)) * (1 - zoomed * 0.6)}
    />
  );

  // ── line 10: the fresh difference and its lookup ──
  const chip3 = g(S.chip3);
  const back = g(S.back);
  const flowIn = g(S.flowIn);
  const flowEls: ReactNode[] = [];
  if (flowIn > 0 && flowIn < 1) {
    for (let i = 0; i < 10; i++) {
      const u = clamp01(flowIn * 1.6 - i * 0.06);
      if (u <= 0 || u >= 1) continue;
      const x = lerp(1180, X(3.5), u);
      const y = laneY(i % 3);
      flowEls.push(
        <circle
          key={i}
          cx={x}
          cy={y}
          r={6}
          fill={i % 4 === 1 ? MINUS_LIT : PLUS_LIT}
          opacity={bump(u)}
        />,
      );
    }
  }
  const lookupEl =
    chip3 > 0.01 ? (
      <g>
        <Chip
          uid={UID}
          x={lerp(1300, RIGHT_X, chip3)}
          y={laneY(1)}
          s={0.72}
          data="B"
          time="t"
          diff={1}
          opacity={clamp01(chip3 * 2)}
          lit={0.4}
        />
        {lookup > 0.01 && (
          <g>
            <line
              x1={RIGHT_X - 134}
              y1={laneY(1)}
              x2={lerp(RIGHT_X - 134, X(2) + 72, lookup)}
              y2={laneY(1)}
              stroke={MAGENTA_LIT}
              strokeWidth={4}
            />
            <path
              d={`M${lerp(RIGHT_X - 134, X(2) + 72, lookup)},${laneY(1)} l16,-11 l0,22 Z`}
              fill={MAGENTA_LIT}
            />
          </g>
        )}
        {back > 0.01 && (
          <MiniChip
            x={lerp(X(2), RIGHT_X, smooth(back))}
            y={laneY(1) + lerp(0, 64, smooth(back))}
            s={1.2}
            k="B"
            diff={1}
            opacity={clamp01(back * 3)}
          />
        )}
      </g>
    ) : null;
  const noReplay = g(S.noReplay);
  const replayStrike = g(S.replayStrike);

  const sortedU = g(S.sortedLbl);
  const camS = g(S.cam);

  return (
    <g>
      <CastDefs uid={UID} />
      <FrontierDefs uid={UID} />
      <Camera {...camS}>
        <Glow uid={UID} id="gPaper" x={640} y={360} r={720} opacity={0.5} />
        {streamEls}
        {scanX > 0 && (
          <g>
            <rect
              x={scanX - 16}
              y={STREAM_Y - 46}
              width={32}
              height={92}
              rx={16}
              fill={INK}
              opacity={0.18}
            />
            <line
              x1={scanX}
              y1={STREAM_Y - 42}
              x2={scanX}
              y2={STREAM_Y + 42}
              stroke={INK}
              strokeWidth={3}
            />
          </g>
        )}
        {joinEl}
        {incoming(chip1, "B", "c1")}
        {incoming(chip2, "C", "c2")}
        <Label
          x={JOIN.x}
          y={176}
          text="key B"
          size={34}
          weight={800}
          color={MAGENTA_LIT}
          opacity={g(S.keyB)}
        />
        <Label
          x={440}
          y={270}
          text="what has B matched before?"
          size={42}
          weight={800}
          color={INK}
          opacity={g(S.ask)}
        />
        <Label
          x={440}
          y={326}
          text="everything it has ever seen about B"
          size={26}
          weight={600}
          color={MAGENTA_LIT}
          opacity={g(S.pastB)}
        />
        <Label
          x={440}
          y={482}
          text="re-read it all, every time"
          size={34}
          weight={700}
          color={INK}
          opacity={g(S.reread)}
        />
        {g(S.batchLand) > 0.01 && (
          <g opacity={g(S.batchLand)} transform="rotate(-5 440 270)">
            <rect
              x={290}
              y={234}
              width={300}
              height={72}
              rx={12}
              fill="none"
              stroke="#9aa3b2"
              strokeWidth={4}
            />
            <text
              x={440}
              y={272}
              fontSize={42}
              fontWeight={800}
              fontFamily={ui}
              fill="#b7bfcc"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              batch land
            </text>
          </g>
        )}
        {shelfEl}
        {brickEls}
        {sliverEls}
        {gapEl}
        {tileEls}
        {frontierEl}
        {flowEls}
        <Padlock
          x={sqx(X(2)) - 28}
          y={BRICK_TOP - 6}
          s={0.9}
          color="#e6edf6"
          opacity={g(S.lock) * (1 - smooth(comp)) * (1 - smooth(mergeB))}
        />
        <Padlock
          x={X(4) - 28}
          y={BRICK_TOP - 6}
          s={0.9}
          color="#e6edf6"
          opacity={smooth(seal2) * (1 - smooth(comp)) * (1 - smooth(mergeB))}
        />
        <Label
          x={X(0)}
          y={222}
          text="arrange"
          size={30}
          weight={800}
          anchor="start"
          color={MAGENTA_LIT}
          opacity={g(S.arrLbl)}
        />
        <Label
          x={X(2) + 24}
          y={300}
          text="staged on arrival"
          size={28}
          weight={600}
          anchor="start"
          color={SOFT}
          opacity={g(S.staged)}
        />
        <Label
          x={X(2) + 24}
          y={300}
          text="then filed by key"
          size={28}
          weight={600}
          anchor="start"
          color={SOFT}
          opacity={g(S.filed) * (1 - seal1)}
        />
        <Label
          x={fx + 14}
          y={186}
          text="frontier moves 0 → 2"
          size={28}
          weight={700}
          anchor="start"
          color={MAGENTA_LIT}
          opacity={g(S.fLbl1)}
        />
        <Label
          x={fx + 14}
          y={186}
          text="frontier moves 2 → 4"
          size={28}
          weight={700}
          anchor="start"
          color={MAGENTA_LIT}
          opacity={g(S.fLbl2)}
        />
        <Label
          x={sqx(X(1))}
          y={222}
          text="batch 0 to 2"
          size={30}
          weight={800}
          color={INK}
          opacity={g(S.b1Lbl) * (1 - zoomed)}
        />
        <Label
          x={X(3)}
          y={222}
          text="batch 2 to 4"
          size={30}
          weight={800}
          color={INK}
          opacity={g(S.b2Lbl)}
        />
        <Label
          x={X(2) + 30}
          y={300}
          text="sorted · immutable"
          size={30}
          weight={700}
          anchor="start"
          color={INK}
          opacity={sortedU * (1 - zoomed)}
        />
        {/* line 4, seen through the zoomed camera (stage units are scaled 1.7×) */}
        {g(S.notLog) > 0.01 && (
          <g opacity={g(S.notLog)}>
            <text
              x={230}
              y={224}
              fontSize={22}
              fontWeight={700}
              fontFamily={ui}
              fill={SOFT}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              a log
            </text>
            <line
              x1={203}
              y1={225}
              x2={203 + 54 * g(S.logStrike)}
              y2={225}
              stroke={MINUS_LIT}
              strokeWidth={3}
            />
          </g>
        )}
        {g(S.isIndex) > 0.01 && (
          <g opacity={g(S.isIndex)}>
            <text
              x={390}
              y={224}
              fontSize={24}
              fontWeight={800}
              fontFamily={ui}
              fill={PLUS_LIT}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              an index
            </text>
            <ellipse
              cx={390}
              cy={224}
              rx={58}
              ry={18}
              fill="none"
              stroke={PLUS_LIT}
              strokeWidth={2.5}
            />
          </g>
        )}
        <text
          x={124}
          fontSize={20}
          fontWeight={800}
          fontFamily={ui}
          textAnchor="end"
          dominantBaseline="middle"
          opacity={zoomed}
        >
          {LANES.map((k, l) => (
            <tspan
              key={k}
              x={124}
              y={laneY(l) + 1}
              fill={mix("#b7c2d3", MAGENTA_LIT, keyLit[l])}
            >
              {`key ${k}`}
            </tspan>
          ))}
        </text>
        {g(S.seam) > 0.01 && (
          <g opacity={g(S.seam)}>
            <rect
              x={X(2) - 5}
              y={BRICK_TOP - 10}
              width={10}
              height={SHELF_Y - BRICK_TOP + 6}
              rx={5}
              fill={PLUS_LIT}
              opacity={0.75 + 0.25 * Math.sin(life * 5)}
            />
            <Label
              x={X(2)}
              y={186}
              text="starts exactly where 0 to 2 ends"
              size={28}
              weight={700}
              color={PLUS_LIT}
            />
          </g>
        )}
        <Label
          x={X(2)}
          y={176}
          text="the trace"
          size={48}
          weight={800}
          color={INK}
          opacity={g(S.trace)}
        />
        <Label
          x={X(2)}
          y={536}
          text="committed order →"
          size={24}
          weight={600}
          color={SOFT}
          opacity={g(S.order)}
        />
        <text
          x={640}
          y={170}
          fontSize={30}
          fontFamily={ui}
          fontWeight={800}
          textAnchor="middle"
          dominantBaseline="middle"
          opacity={g(S.thousand)}
        >
          <tspan fontSize={60} fill={INK}>
            1,000 batches
          </tspan>
          <tspan fontSize={60} fill={PLUS_LIT} fillOpacity={g(S.few)}>
            {" → a few"}
          </tspan>
        </text>
        <Label
          x={640}
          y={222}
          text="merge neighbours"
          size={28}
          weight={700}
          color={SOFT}
          opacity={g(S.mergeLbl)}
        />
        {readerEls}
        {g(S.once) > 0.01 && (
          <Label
            x={RIGHT_X}
            y={270}
            text="spent only once"
            size={36}
            weight={800}
            color={PLUS_LIT}
            opacity={g(S.once)}
          />
        )}
        {g(S.sharedTags[0]) > 0.01 && (
          <text
            fontSize={26}
            fontWeight={600}
            fontFamily={ui}
            fill={SOFT}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {S.sharedTags.map((c, i) => (
              <tspan key={i} x={RIGHT_X} y={318 + i * 38} fillOpacity={g(c)}>
                {["communication", "computation", "memory"][i]}
              </tspan>
            ))}
          </text>
        )}
        <Label
          x={RIGHT_X}
          y={300}
          text="8 updates → 3 rows"
          size={34}
          weight={800}
          color={INK}
          opacity={g(S.eight)}
        />
        {lookupEl}
        <Label
          x={RIGHT_X}
          y={232}
          text="one lookup"
          size={46}
          weight={800}
          color={MAGENTA_LIT}
          opacity={g(S.oneLookup)}
        />
        {noReplay > 0.01 && (
          <g opacity={noReplay}>
            <Label
              x={RIGHT_X}
              y={286}
              text="not one replay"
              size={28}
              weight={700}
              color={SOFT}
            />
            <line
              x1={RIGHT_X - 30}
              y1={288}
              x2={RIGHT_X - 30 + 130 * replayStrike}
              y2={288}
              stroke={MINUS_LIT}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        )}
        <Tag
          x={1200}
          y={536}
          anchor="end"
          text="an example"
          opacity={g(S.example) * (1 - zoomed)}
        />
      </Camera>
    </g>
  );
}

export const vizScene = () => scene;
