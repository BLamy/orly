// One Read, Many Decisions, chapter 4: two answers that start with the same piece fold into one tree; continuation
// walks it, an answer that ends early needs an end mark, greedy and whole-answer scores disagree, and the public
// code's uncounted calls, silent first-choice fallback and 0.75 confidence floor are shown, then the fix.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER_LIT, Backdrop, CastDefs, Chip, Cross, DIM, GREEN, GREY, INK, Label, RED, SOFT, VIOLET_LIT, Warning, bump, clamp01,
  lerp, life, mix, mono, prog,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-read-many-decisions-4';
const on = voice.on;
const pr = prog;

const T = {
  same: on(0, 'same'),
  fold: on(0, 'token'),
  looking: on(0, 'Looking'),
  cannot: on(0, 'cannot'),
  cont: on(1, 'continue'),
  paths: on(1, 'paths'),
  resolved: on(1, 'resolved'),
  ends: on(1, 'ends'),
  explicit: on(1, 'explicit'),
  greedy: on(2, 'Greedy'),
  taking: on(2, 'taking'),
  best: on(2, 'best'),
  step: on(2, 'step'),
  whole: on(2, 'whole'),
  complete: on(2, 'complete'),
  l3: voice.at(3),
  work: on(3, 'extra'),
  reports: on(3, 'reports'),
  noMatch: on(3, 'no'),
  matches: on(3, 'matches'),
  quietly: on(3, 'quietly'),
  first: on(3, 'first'),
  l4: voice.at(4),
  confidence: on(4, 'confidence'),
  floor: on(4, '0.75'),
  whatever: on(4, 'whatever'),
  say: on(4, 'say'),
  fix: on(4, 'fix'),
  constrained: on(4, 'constrained'),
  inside: on(4, 'each'),
  answers: on(4, 'answers#2'),
};

// ── the tree (made-up piece numbers and log-scores) ─────────────────────
interface Node {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
}
const NODES: Record<string, Node> = {
  start: { id: 'start', text: '', x: 120, y: 316, w: 0 },
  n17: { id: 'n17', text: '17', x: 330, y: 316, w: 116 },
  end: { id: 'end', text: '■ end', x: 640, y: 166, w: 156 },
  n42: { id: 'n42', text: '42', x: 640, y: 316, w: 116 },
  n5: { id: 'n5', text: '5', x: 930, y: 316, w: 100 },
  n91: { id: 'n91', text: '91', x: 640, y: 456, w: 116 },
};
const NH = 82;
const NFS = 40;
const RAIL_C = 456;
const EDGES = [
  { from: 'start', to: 'n17', score: -0.4 },
  { from: 'n17', to: 'end', score: -1.6 },
  { from: 'n17', to: 'n42', score: -0.9 },
  { from: 'n17', to: 'n91', score: -1.2 },
  { from: 'n42', to: 'n5', score: -2.3 },
];
const fmt = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(1)}` : v.toFixed(1));
const total = (path: number[]) => path.reduce((a, b) => a + b, 0);
const ANSWERS = [
  { name: 'A', leaf: 'end', path: [-0.4, -1.6] },
  { name: 'B', leaf: 'n5', path: [-0.4, -0.9, -2.3] },
  { name: 'C', leaf: 'n91', path: [-0.4, -1.2] },
];
const sumText = (a: (typeof ANSWERS)[number]) => `${a.name}  ${fmt(total(a.path))}`;
const BEST = ANSWERS.reduce((b, a) => (total(a.path) > total(b.path) ? a : b));
// the out-of-list continuation that matches nothing
const NOMATCH = { x: 930, y: 404 };
// grey stubs: pieces that are not allowed at each node (sprout, then cut by constrained continuation)
const STUBS: { from: string; dx: number; dy: number }[] = [
  { from: 'n17', dx: 120, dy: -60 },
  { from: 'n17', dx: 110, dy: 70 },
  { from: 'n42', dx: 120, dy: -52 },
  { from: 'n42', dx: 110, dy: 58 },
  { from: 'n17', dx: 140, dy: 0 },
  { from: 'start', dx: 90, dy: -70 },
  { from: 'start', dx: 90, dy: 70 },
];

// ledger and gauge on the right
const LX = 990;
const GAUGE = { x: 1110, y: 322, r: 96 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const out: ReactNode[] = [];
  out.push(<Backdrop key="bd" id={ID} cx={600} cy={300} />);

  // the tree shrinks to the left for the ledger and gauge, then comes back for the fix
  const shrink = pr(t, T.l3, 1.0) * (1 - pr(t, T.fix + 0.5, 1.0));
  const SC = lerp(1, 0.72, shrink);
  const OX = 90;
  const OY = 316;
  const X = (x: number) => OX + (x - OX) * SC;
  const Y = (y: number) => OY + (y - OY) * SC;

  // the fold: C's first piece joins B's
  const fold = pr(t, T.fold, 0.9);
  const shake = pr(t, T.whatever, 0.3, ease.linear) * (1 - pr(t, T.say + 0.4, 0.4, ease.linear));
  const pos = (id: string, rail = false) => {
    const n = NODES[id];
    let x = n.x;
    let y = n.y;
    if (rail && id === 'n17') y = lerp(RAIL_C, NODES.n17.y, fold);
    const j = shake * 5;
    return { x: X(x) + j * Math.sin(t * 31 + n.x), y: Y(y) + j * Math.cos(t * 27 + n.y) };
  };

  // which parts exist
  const endIn = pr(t, T.ends, 0.6, ease.pop);
  const endSolid = pr(t, T.explicit, 0.5);
  const scoresIn = pr(t, T.greedy, 0.8, ease.linear) * (1 - pr(t, T.l3, 0.5));
  const greedyEdge = (i: number) => (i === 0 ? pr(t, T.taking, 0.4) : i === 2 ? pr(t, T.best, 0.5) : i === 4 ? pr(t, T.step, 0.5) : 0);
  const greedyOut = 1 - pr(t, T.l3, 0.5);
  const constrainedLit = pr(t, T.inside, 0.7);
  const fallbackOff = pr(t, T.fix, 0.6);

  // ── stubs (line 4): not-allowed pieces sprout at every node, then are cut ──
  const sprout = pr(t, T.constrained, 0.6, ease.enter);
  const cut = pr(t, T.inside, 0.7);
  if (sprout > 0.01 && cut < 0.99) {
    STUBS.forEach((st, i) => {
      const a = pos(st.from);
      const ax = a.x + (NODES[st.from].w / 2) * SC;
      const len = sprout * (1 - cut);
      const bx = ax + st.dx * SC * len;
      const by = a.y + st.dy * SC * len;
      out.push(
        <g key={`stub${i}`} opacity={1 - cut * 0.6}>
          <line x1={ax} y1={a.y} x2={bx} y2={by} stroke={GREY} strokeWidth={3} strokeDasharray="6 6" />
          <circle cx={bx} cy={by} r={7 * SC} fill="#334155" stroke={GREY} strokeWidth={2} />
        </g>,
      );
    });
  }

  // ── edges ──
  EDGES.forEach((e, i) => {
    const isC = e.to === 'n91';
    const isEnd = e.to === 'end';
    const a = pos(e.from, isC);
    const b = pos(e.to);
    let op = pr(t, 0, 0.5, ease.enter);
    if (isEnd) op = endIn;
    if (e.from === 'start') op = pr(t, T.looking, 0.5, ease.enter);
    if (op <= 0.01) return;
    const ax = a.x + (NODES[e.from].w / 2) * SC + 4;
    const bx = b.x - (NODES[e.to].w / 2) * SC - 4;
    const mx = (ax + bx) / 2;
    const d = `M ${ax} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${bx} ${b.y}`;
    const g = greedyEdge(i) * greedyOut;
    const onBest = BEST.leaf === e.to || e.from === 'start' || (BEST.leaf === 'n91' && e.to === 'n91');
    const best = onBest ? pr(t, T.complete, 0.6) : 0;
    const lit = constrainedLit;
    const stroke = best > 0.5 && e.from !== 'start' ? mix(SOFT, GREEN, best) : g > 0.5 ? INK : mix('#5b6b85', '#cbd5e1', lit);
    // continuation pulses travel the edges after the shared piece (line 1)
    const call1 = pr(t, T.cont, 0.8, ease.move);
    const call2 = pr(t, T.paths + 0.4, 0.8, ease.move);
    const pulse = e.from === 'n17' && e.to !== 'end' ? call1 : e.from === 'n42' ? call2 : -1;
    out.push(
      <g key={`e${i}`} opacity={op}>
        <path d={d} fill="none" stroke={stroke} strokeWidth={3 + 4 * Math.max(g, best * 0.8, lit * 0.5)} strokeLinecap="round" strokeDasharray={isEnd && endSolid < 0.5 ? '8 8' : undefined} />
        {pulse > 0 && pulse < 1 && (
          <circle cx={lerp(ax, bx, pulse)} cy={lerp(a.y, b.y, ease.move(pulse))} r={11} fill={VIOLET_LIT} opacity={bump(pulse) * 0.9 + 0.1} />
        )}
      </g>,
    );
    // the edge's score
    const sOp = scoresIn * clamp01(scoresIn * 5 - i * 0.6);
    if (sOp > 0.01) {
      out.push(
        <Label key={`sc${i}`} x={mx} y={(a.y + b.y) / 2 - 14} size={26} fill={g > 0.5 ? INK : SOFT} weight={700} op={sOp}>
          {fmt(e.score)}
        </Label>,
      );
    }
  });

  // ── nodes ──
  const rootDashed = t >= T.looking && t < T.resolved;
  // while it is undecided, the shared piece sends out slow rings: which way?
  const undecided = life(t, T.same, T.resolved, 0.5, 0.6);
  const rootPulse = undecided * (0.25 + 0.25 * Math.sin(t * 2.4));
  if (undecided > 0.01) {
    const p = pos('n17');
    for (let k = 0; k < 2; k++) {
      const ph = ((t * 0.6 + k * 0.5) % 1 + 1) % 1;
      out.push(<ellipse key={`ring${k}`} cx={p.x} cy={p.y} rx={70 + ph * 90} ry={50 + ph * 60} fill="none" stroke={INK} strokeWidth={2} opacity={undecided * (1 - ph) * 0.35} />);
    }
  }
  const railOp = pr(t, 0, 0.5, ease.enter);
  ['n17', 'n42', 'n5', 'n91'].forEach((id) => {
    const n = NODES[id];
    const p = pos(id);
    out.push(<Chip key={id} id={ID} x={p.x} y={p.y} w={n.w * SC} h={NH * SC} text={n.text} fs={NFS * SC} op={railOp} dashed={id === 'n17' && rootDashed} glow={id === 'n17' ? rootPulse : 0} />);
  });
  // C's own first piece, until it folds into the shared one
  if (fold < 0.999) {
    const p = pos('n17', true);
    out.push(<Chip key="c17" id={ID} x={p.x} y={p.y} w={92 * SC} h={NH * SC} text="17" fs={NFS * SC} op={railOp * (1 - clamp01((fold - 0.85) / 0.15))} />);
  }
  // the end leaf
  if (endIn > 0.01) {
    const p = pos('end');
    out.push(<Chip key="end" id={ID} x={p.x} y={p.y} w={NODES.end.w * SC} h={NH * SC} text="■ end" fs={32 * SC} op={clamp01(endIn)} dashed={endSolid < 0.5} />);
  }
  // the start of the decision
  const st = pos('start');
  const stOp = pr(t, T.looking, 0.5, ease.enter);
  if (stOp > 0.01) {
    out.push(
      <g key="start" opacity={stOp}>
        <circle cx={st.x} cy={st.y} r={12} fill={INK} />
        <Label x={st.x} y={st.y + 44} size={22} fill={DIM} op={1 - pr(t, T.l3, 0.5)}>
          start
        </Label>
      </g>,
    );
  }
  // the root's question
  const q = life(t, T.cannot, T.cont, 0.5, 0.5);
  if (q > 0.01) {
    const p = pos('n17');
    out.push(
      <g key="q" opacity={q}>
        <Label x={p.x} y={p.y - 56} size={64} fill={INK} weight={700}>
          ?
        </Label>
        <Label x={p.x} y={p.y - 128} size={28} fill={INK}>
          which answer?
        </Label>
      </g>,
    );
  }

  // ── answer names: on the rails at first, then at their leaves; their sums in line 2 ──
  const sumsIn = (name: string) => (name === 'B' ? pr(t, T.step + 0.3, 0.5, ease.enter) : pr(t, T.whole, 0.6, ease.enter));
  ANSWERS.forEach((a) => {
    const leaf = pos(a.leaf);
    const lw = (NODES[a.leaf].w / 2) * SC;
    let x = leaf.x + lw + 18;
    let y = leaf.y + 10;
    let op = 1;
    if (a.name === 'A') op = endIn;
    else {
      // before the fold the name sits at the left of its rail
      const railY = a.name === 'B' ? NODES.n17.y : RAIL_C;
      x = lerp(250, x, fold);
      y = lerp(railY + 10, y, fold);
      op = railOp;
    }
    if (op <= 0.01) return;
    const showSum = sumsIn(a.name);
    const isBest = a === BEST;
    const bestOn = isBest ? pr(t, T.complete, 0.6) : 0;
    const red = a.name === 'A' ? pr(t, T.first, 0.5) * (1 - fallbackOff) : 0;
    const fill = red > 0.5 ? RED : bestOn > 0.5 ? GREEN : INK;
    const size = 38 * Math.max(SC, 0.8);
    out.push(
      <Label key={`nm${a.name}`} x={x} y={y} anchor={fold < 0.5 && a.name !== 'A' ? 'end' : 'start'} size={size} fill={fill} weight={700} op={op}>
        {showSum > 0.5 ? sumText(a) : a.name}
      </Label>,
    );
  });
  out.push(
    <Label key="greedyL" x={(NODES.n42.x + NODES.n5.x) / 2} y={NODES.n42.y - 64} size={26} fill={INK} op={pr(t, T.step, 0.5, ease.enter) * greedyOut}>
      greedy picks B
    </Label>,
  );
  {
    const c = pos('n91');
    out.push(
      <Label key="bestL" x={c.x + 76 * SC} y={c.y + 46 * SC} anchor="start" size={26} fill={GREEN} op={life(t, T.complete, T.l3, 0.6, 0.5)}>
        best total
      </Label>,
    );
  }

  // ── line 1 labels ──
  out.push(
    <Label key="contL" x={560} y={102} size={30} fill={VIOLET_LIT} op={life(t, T.cont, T.ends, 0.5, 0.5)}>
      continue = one more model call
    </Label>,
    <Label key="endL" x={X(NODES.end.x)} y={Y(NODES.end.y) - 60} size={28} fill={INK} op={life(t, T.explicit, T.greedy, 0.5, 0.5)}>
      ■ end = explicit end rule
    </Label>,
  );

  // ── line 3: the ledger ──
  const ledgerOp = pr(t, T.work, 0.5, ease.enter) * (1 - pr(t, T.l4, 0.5));
  if (ledgerOp > 0.01) {
    const rows = [
      { label: 'prefill', n: 1, y: 168 },
      { label: 'batch', n: 1, y: 226 },
    ];
    const boxes: ReactNode[] = [];
    rows.forEach((r) => {
      boxes.push(
        <Label key={r.label} x={LX} y={r.y} anchor="start" size={28} fill={INK}>
          {`${r.label} × 1`}
        </Label>,
      );
    });
    boxes.push(
      <Label key="cont" x={LX} y={284} anchor="start" size={28} fill={VIOLET_LIT}>
        continuation, up to 4
      </Label>,
    );
    for (let k = 0; k < 4; k++) {
      const u = pr(t, T.work + 0.4 + k * 0.45, 0.35, ease.pop);
      boxes.push(<rect key={`b${k}`} x={LX + k * 52} y={302} width={42} height={42} rx={8} fill={mix('#1e1b3a', '#a78bfa', 0.75 * clamp01(u))} stroke={VIOLET_LIT} strokeWidth={2} opacity={0.4 + 0.6 * clamp01(u)} />);
    }
    out.push(<g key="ledger" opacity={ledgerOp}>{boxes}</g>);
    const stamp = pr(t, T.reports, 0.4, ease.pop);
    if (stamp > 0.01) {
      out.push(
        <g key="stamp" opacity={ledgerOp} transform={`rotate(-5 ${LX + 110} 400) translate(${LX + 110} 400) scale(${0.7 + 0.3 * stamp}) translate(${-(LX + 110)} -400)`}>
          <Warning x={LX + 110} y={400} text="reported: 1 pass" size={24} op={clamp01(stamp)} />
        </g>,
      );
    }
  }

  // ── line 3: no match, so the first choice ──
  const nm = pr(t, T.noMatch, 0.8, ease.move);
  const nmOp = nm > 0 ? 1 - fallbackOff : 0;
  if (nmOp > 0.01) {
    const a = pos('n42');
    const bx = X(NOMATCH.x);
    const by = Y(NOMATCH.y);
    const ax = a.x + (NODES.n42.w / 2) * SC;
    const dot = clamp01(nm);
    const chipIn = pr(t, T.matches, 0.4, ease.pop);
    out.push(
      <g key="nomatch" opacity={nmOp}>
        <path d={`M ${ax} ${a.y} C ${ax + 60} ${a.y}, ${bx - 80} ${by}, ${bx - 40 * SC} ${by}`} fill="none" stroke={GREY} strokeWidth={3} strokeDasharray="6 6" />
        {dot < 1 && <circle cx={lerp(ax, bx - 40 * SC, dot)} cy={lerp(a.y, by, ease.move(dot))} r={10} fill={VIOLET_LIT} />}
        {chipIn > 0.01 && (
          <g opacity={clamp01(chipIn)}>
            <rect x={bx - 40 * SC} y={by - 24} width={150} height={48} rx={12} fill="#2a0f14" stroke={RED} strokeWidth={3} />
            <text x={bx - 40 * SC + 75} y={by + 9} fontSize={26} fontWeight={800} fill="#fecaca" textAnchor="middle">
              no match
            </text>
          </g>
        )}
      </g>,
    );
    // the jump to the first choice in the list
    const jump = pr(t, T.quietly, 0.8, ease.draw);
    if (jump > 0.01) {
      const A = pos('end');
      // into the right end of A's label, round the outside of the tree
      const tx = A.x + (NODES.end.w / 2) * SC + 18 + 38 * Math.max(SC, 0.8) * 0.6 * 6 + 10;
      const ty = A.y;
      const sx0 = bx - 40 * SC + 150;
      const sy0 = by;
      const d = `M ${sx0} ${sy0} C ${sx0 + 150} ${sy0}, ${tx + 200} ${ty}, ${tx} ${ty}`;
      out.push(
        <g key="jump" opacity={nmOp}>
          <path d={d} fill="none" stroke={RED} strokeWidth={4} pathLength={1} strokeDasharray={`${jump} 1`} strokeLinecap="round" />
          {jump > 0.97 && <path d={`M ${tx + 14} ${ty - 10} L ${tx} ${ty} L ${tx + 14} ${ty + 10}`} fill="none" stroke={RED} strokeWidth={4} strokeLinejoin="round" />}
          <Label x={X(NODES.end.x)} y={Y(NODES.end.y) - 52} size={26} fill={AMBER_LIT} font={mono} op={life(t, T.first, T.l4 + 0.4, 0.5, 0.5)}>
            matched = first choice → A
          </Label>
        </g>,
      );
      out.push(<Cross key="jumpX" x={(sx0 + tx) / 2 + 110} y={(sy0 + ty) / 2} r={22} draw={pr(t, T.fix, 0.5, ease.draw)} color={INK} width={5} op={1} />);
    }
  }

  // ── line 4: a confidence floor ──
  const gaugeOp = pr(t, T.confidence, 0.5, ease.enter) * (1 - pr(t, T.fix + 0.4, 0.6));
  if (gaugeOp > 0.01) {
    const { x, y, r } = GAUGE;
    const arc = (a0: number, a1: number) => {
      const p0 = [x - r * Math.cos(a0 * Math.PI), y - r * Math.sin(a0 * Math.PI)];
      const p1 = [x - r * Math.cos(a1 * Math.PI), y - r * Math.sin(a1 * Math.PI)];
      return `M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 1 ${p1[0]} ${p1[1]}`;
    };
    const floorIn = pr(t, T.floor, 0.6);
    const needle = lerp(0.5, 0.75, floorIn) + 0.012 * Math.sin(t * 2);
    const na = needle * Math.PI;
    out.push(
      <g key="gauge" opacity={gaugeOp}>
        <Label x={x} y={196} size={28} fill={INK}>
          shown confidence
        </Label>
        <path d={arc(0, 1)} fill="none" stroke="#334155" strokeWidth={22} strokeLinecap="round" />
        <path d={arc(0, 0.75)} fill="none" stroke={RED} strokeWidth={22} strokeOpacity={0.35 * floorIn} />
        <path d={arc(0.75, 1)} fill="none" stroke={SOFT} strokeWidth={22} strokeOpacity={0.6} />
        <line x1={x} y1={y} x2={x - (r - 8) * Math.cos(na)} y2={y - (r - 8) * Math.sin(na)} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <circle cx={x} cy={y} r={9} fill={INK} />
        <Label x={x} y={y + 74} size={60} fill={INK} weight={700} op={floorIn}>
          ≥ 0.75
        </Label>
        <Label x={x} y={y + 112} size={22} fill={AMBER_LIT} font={mono} op={floorIn}>
          max(…, 0.75)
        </Label>
      </g>,
    );
    out.push(
      <g key="floorTag" opacity={gaugeOp}>
        <Warning x={1238} y={480} anchor="end" text="a floor, not a measurement" size={24} op={pr(t, T.say, 0.5, ease.enter)} />
      </g>,
    );
  }

  // ── line 4: the fix ──
  out.push(
    <Label key="inside" x={560} y={102} size={30} fill={INK} op={pr(t, T.inside, 0.6, ease.enter)}>
      each step inside the allowed answers
    </Label>,
    <Label key="noDefault" x={1070} y={NODES.n91.y + 10} size={30} fill={GREEN} op={pr(t, T.answers, 0.5, ease.enter)}>
      no silent default
    </Label>,
  );

  // the made-up label
  const l2 = pr(t, T.greedy, 0.4, ease.enter);
  out.push(
    <Label key="ex1" x={1210} y={72} anchor="end" size={24} fill={DIM} weight={500} op={pr(t, 0.1, 0.5, ease.enter) * (1 - l2)}>
      made-up piece numbers
    </Label>,
    <Label key="ex2" x={1210} y={72} anchor="end" size={24} fill={DIM} weight={500} op={l2}>
      made-up pieces and scores
    </Label>,
  );

  return (
    <g>
      <CastDefs id={ID} />
      {out}
    </g>
  );
}

export const vizScene = () => scene;
