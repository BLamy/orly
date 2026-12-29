// One Read, Many Decisions, chapter 3: the two field questions travel through the model as one batch, are evened
// out with padding, scored over the allowed answers, and the winners are dropped into an object that code builds.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER, AMBER_LIT, Backdrop, CastDefs, Chip, Cross, DIM, GREY, GREY_TEXT, INK, Label, RED, SOFT, SharedBlock, Stack,
  TAPE_PIECES, TEAL, TEAL_LIT, TOPIC, URGENCY, VIOLET, VIOLET_LIT, blockH, blockW, bump, clamp01, hash, lerp, life, mono,
  prog, rowLayout,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'one-read-many-decisions-3';
const on = voice.on;
const pr = prog;

const T = {
  batch: on(0, 'real'),
  travel: on(0, 'travel'),
  together: on(0, 'together'),
  becoming: on(0, 'becoming'),
  chat: on(0, 'chat'),
  rows: on(1, 'Rows'),
  differ: on(1, 'differ'),
  filler: on(1, 'filler'),
  padding: on(1, 'padding'),
  attention: on(1, 'attention'),
  ignore: on(1, 'ignore'),
  positions: on(1, 'Positions'),
  keep: on(1, 'keep'),
  l2: voice.at(2),
  decision: on(2, 'decision'),
  model: on(2, 'model'),
  scores: on(2, 'scores'),
  permitted: on(2, 'permitted'),
  explicit: on(2, 'explicit'),
  scoring: on(2, 'scoring'),
  l3: voice.at(3),
  share: on(3, 'share'),
  piece: on(3, 'piece'),
  shortRow: on(3, 'short'),
  see: on(3, 'see'),
  keeps: on(3, 'keeps'),
  noMask: on(3, 'no'),
  hide: on(3, 'should'),
  l4: voice.at(4),
  ordinary: on(4, 'ordinary'),
  builds: on(4, 'builds'),
  fieldNames: on(4, 'field'),
  punctuation: on(4, 'punctuation'),
  labels: on(4, 'exact'),
  boolean: on(4, 'actual'),
  central: on(5, 'central'),
  modelComp: on(5, 'model'),
  selects: on(5, 'selects'),
  software: on(5, 'software'),
  structure: on(5, 'structure'),
  needNot: on(5, 'need'),
  parallel: on(6, 'Parallel'),
  sameCtx: on(6, 'same'),
  without: on(6, 'without'),
  newly: on(6, 'newly'),
  choosing: on(7, 'choosing'),
  changes: on(7, 'changes'),
  allowed: on(7, 'allowed'),
  represent: on(7, 'represent'),
  dependency: on(7, 'dependency'),
};

// ── the shared state, at the left ────────────────────────────────────────
const BLOCK = { x: 66, y: 262 };
const BW = blockW();
const BH = blockH();
const BLOCK_MID = BLOCK.y + BH / 2;

// ── the batch: two rows, five columns ────────────────────────────────────
const FS = 28;
const CH = 72;
const ROW_Y = [286, 368];
const ROWS = [
  ['"', 'topic', '":', '"', 'PAD'],
  ['"', 'urg', 'ency', '":', '"'],
];
const COL_W = [0, 1, 2, 3, 4].map((c) => Math.max(...ROWS.map((r) => rowLayout([r[c]], FS, 0, 0, 20).ws[0])));
const GAP = 10;
const COL_X: number[] = [];
{
  let x = 0;
  for (const w of COL_W) {
    COL_X.push(x);
    x += w + GAP;
  }
}
const MW = COL_X[4] + COL_W[4];
const colC = (mx: number, c: number) => mx + COL_X[c] + COL_W[c] / 2;
const MX0 = 282;
const MX1 = 772;
const MX2 = 496;
const WIN0 = { x: 728, y: 184, w: 484, h: 286 };
const WIN1 = { x: 300, y: 180, w: 810, h: 320 };
const WIN2 = { x: 66, y: 168, w: 270, h: 330 };
const DEC_COL = [3, 4]; // the last real piece of each row

// ── scores ───────────────────────────────────────────────────────────────
const NB = 30;
const SX0 = 452;
const SP = 25;
const SBW = 15;
const BASE = [268, 452];
const PERMIT = [4, 14, 24];
const RAW: number[][] = [0, 1].map((r) => Array.from({ length: NB }, (_, j) => 14 + 56 * hash(j, r + 11)));
// made-up scores; softmax over the three allowed answers
const LOGITS = [
  [0.3, 0.86, 0.22],
  [0.18, 0.52, 0.74],
];
const SHARES = LOGITS.map((l) => {
  const e = l.map(Math.exp);
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
});
LOGITS.forEach((l, r) => PERMIT.forEach((j, k) => (RAW[r][j] = 120 * l[k])));
const SHARE_H = 200;
const FIELDS = [TOPIC, URGENCY];

// ── the object, built by code: the same ten pieces as chapter 1's tape ──
const OBJ = rowLayout(TAPE_PIECES, 28, 12, 0, 20);
const OBJ_X0 = 640 - OBJ.width / 2;
const OBJ_Y = 300;
const objX = (k: number) => OBJ_X0 + OBJ.xs[k] + OBJ.ws[k] / 2;
const VALUE_IDX = [3, 8];
const NAME_IDX = [1, 5, 6];
const BRACE_IDX = [0, 9];
const PUNCT_IDX = [2, 4, 7];

// ── the last picture: two value slots fed by the shared state ───────────
const SLOT = [
  { x: 636, y: 218 },
  { x: 636, y: 414 },
];
const SLOT_W = 230;
const SLOT_H = 104;
const ANS_X0 = 800;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

const lerpBox = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, u: number) => ({
  x: lerp(a.x, b.x, u),
  y: lerp(a.y, b.y, u),
  w: lerp(a.w, b.w, u),
  h: lerp(a.h, b.h, u),
});

function Bubble({ x, y, w, text, op }: { x: number; y: number; w: number; text: string; op: number }) {
  if (op <= 0.01) return null;
  const h = 64;
  return (
    <g opacity={op}>
      <path d={`M ${x + 14} ${y} h ${w - 28} a 14 14 0 0 1 14 14 v ${h - 28} a 14 14 0 0 1 -14 14 h ${-w + 60} l -20 16 l 2 -16 h -10 a 14 14 0 0 1 -14 -14 v ${-h + 28} a 14 14 0 0 1 14 -14 z`} fill="#1c2436" stroke={SOFT} strokeWidth={2} />
      <text x={x + w / 2} y={y + 41} fontSize={28} fontWeight={600} fill={SOFT} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);
  const out: ReactNode[] = [];
  out.push(<Backdrop key="bd" id={ID} cx={640} cy={320} />);

  // ── phases ──
  const travel = pr(t, T.travel, 1.1);
  const center = pr(t, T.rows, 1.0);
  const collapse = pr(t, T.model, 0.9);
  const expand = pr(t, T.l3, 1.0); // back to the topic row in line 3
  const away = pr(t, T.l4, 0.7); // the model window leaves
  const mx = lerp(lerp(MX0, MX1, travel), MX2, center);

  // ── the shared state: there for lines 0–1 and again from line 6 ──
  const blockOp = Math.max(pr(t, 0, 0.4, ease.enter) * (1 - pr(t, T.l2, 0.6)), pr(t, T.sameCtx - 0.4, 0.6, ease.enter));
  const blockGlow = bump(pr(t, T.sameCtx, 1.2, ease.linear));
  out.push(<SharedBlock key="block" x={BLOCK.x} y={BLOCK.y} t={t} op={blockOp} glow={blockGlow} />);
  out.push(
    <Label key="blockL" x={BLOCK.x + BW / 2} y={BLOCK.y + BH + 40} size={24} fill={TEAL_LIT} op={blockOp}>
      shared state
    </Label>,
  );

  // ── the model window ──
  let win = lerpBox(WIN0, WIN1, center);
  win = lerpBox(win, WIN2, collapse * (1 - expand));
  if (expand > 0) win = lerpBox(lerpBox(WIN1, WIN2, collapse), { x: 300, y: 170, w: 810, h: 300 }, expand);
  const winOp = pr(t, on(0, 'model') - 0.1, 0.5, ease.enter) * (1 - away);
  const flash = bump(pr(t, T.travel + 0.5, 1.2, ease.linear));
  if (winOp > 0.01) {
    out.push(
      <g key="win" opacity={winOp}>
        <rect x={win.x} y={win.y} width={win.w} height={win.h} rx={28} fill="#0f1628" opacity={0.85} />
        <rect x={win.x} y={win.y} width={win.w} height={win.h} rx={28} fill={`url(#${ID}-sheen)`} opacity={0.5} />
        {[1, 2, 3, 4, 5].map((k) => (
          <line key={k} x1={win.x + 20} x2={win.x + win.w - 20} y1={win.y + (win.h * k) / 6} y2={win.y + (win.h * k) / 6} stroke="#94a3b8" strokeOpacity={0.06 + 0.25 * flash} strokeWidth={1} />
        ))}
        <rect x={win.x} y={win.y} width={win.w} height={win.h} rx={28} fill="none" stroke="#cbd5e1" strokeOpacity={0.45 + 0.55 * flash} strokeWidth={3 + 3 * flash} />
        <Label x={win.x + 6} y={win.y - 16} anchor="start" size={28} fill={SOFT}>
          model
        </Label>
      </g>,
    );
  }

  // ── the batch matrix ──
  const padIn = pr(t, T.filler, 0.6, ease.pop);
  const padVeil = pr(t, T.ignore, 0.5);
  const decGlow = pr(t, T.decision, 0.6);
  ROWS.forEach((row, r) => {
    // in line 3 only the topic row comes back
    const rowOp = r === 0 ? 1 - collapse * (1 - expand) : (1 - collapse) * (1 - expand);
    row.forEach((p, c) => {
      const isPad = p === 'PAD';
      let x = colC(mx, c);
      let y = ROW_Y[r];
      let w = COL_W[c];
      const cap = { x: 201, y: r === 0 ? 262 : 404 };
      x = lerp(x, cap.x, collapse * (1 - expand));
      y = lerp(y, cap.y, collapse * (1 - expand));
      w = lerp(w, w * 0.4, collapse * (1 - expand));
      if (r === 0 && expand > 0) {
        x = lerp(cap.x, colC(MX2, c), expand);
        y = lerp(cap.y, 262, expand);
        w = lerp(COL_W[c] * 0.4, COL_W[c], expand);
      }
      const yy = lerp(y, y - 40, away);
      let op = rowOp * pr(t, 0, 0.5, ease.enter) * (1 - away);
      if (isPad) op *= padIn;
      if (op <= 0.01) return;
      const v = DEC_COL[r] === c ? decGlow * (1 - collapse) : 0;
      out.push(
        <g key={`m${r}${c}`}>
          <Chip id={ID} x={x} y={yy} w={w} h={CH} text={isPad ? '' : p} fs={FS} g={isPad ? 1 : 0} v={v} op={op} textOp={1 - clamp01(collapse * (1 - expand) * 3)} dashed={isPad} />
          {isPad && (
            <text x={x} y={yy + 9} fontSize={24} fontWeight={800} fill={GREY_TEXT} textAnchor="middle" opacity={op * (1 - 0.5 * padVeil)}>
              PAD
            </text>
          )}
          {isPad && padVeil > 0.01 && <rect x={x - w / 2} y={yy - CH / 2} width={w} height={CH} rx={16} fill="#05070d" opacity={0.45 * padVeil * op} />}
        </g>,
      );
    });
  });
  // the gap before padding fills it
  const gapOp = life(t, T.differ, T.filler + 0.3, 0.3, 0.3);
  if (gapOp > 0.01) {
    const x = colC(mx, 4);
    out.push(
      <rect key="gap" x={x - COL_W[4] / 2} y={ROW_Y[0] - CH / 2} width={COL_W[4]} height={CH} rx={16} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="8 7" opacity={gapOp * (0.6 + 0.4 * Math.sin(t * 8))} />,
    );
  }

  // ── line 0: one batch, not two chats ──
  const frameOp = life(t, T.batch, T.rows, 0.5, 0.5);
  if (frameOp > 0.01) {
    out.push(
      <g key="frame" opacity={frameOp}>
        <rect x={mx - 14} y={ROW_Y[0] - CH / 2 - 14} width={MW + 28} height={ROW_Y[1] - ROW_Y[0] + CH + 28} rx={22} fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="10 8" />
        <Label x={mx + MW / 2} y={ROW_Y[0] - CH / 2 - 30} size={28} fill={INK}>
          one batch: 2 rows, 1 call
        </Label>
      </g>,
    );
  }
  const chatOp = life(t, T.becoming, T.rows, 0.4, 0.4);
  if (chatOp > 0.01) {
    const cr = pr(t, T.chat, 0.5, ease.draw);
    out.push(
      <g key="chats">
        <Bubble x={300} y={232} w={220} text="topic?" op={chatOp} />
        <Bubble x={360} y={330} w={250} text="urgency?" op={chatOp} />
        <Cross x={455} y={318} r={70} draw={cr} op={chatOp} color={INK} width={7} />
        <Label x={455} y={448} size={28} fill={INK} op={chatOp * cr}>
          not 2 separate chats
        </Label>
      </g>,
    );
  }

  // ── line 1: padding, mask, positions ──
  const l1Out = 1 - pr(t, T.l2, 0.5);
  const padL = pr(t, T.padding, 0.5, ease.enter) * l1Out;
  const legend = pr(t, T.ignore, 0.5, ease.enter) * l1Out;
  if (padL > 0.01) {
    out.push(
      <text key="legend" fontSize={24} fontWeight={700} stroke="#0a0e1a" strokeWidth={4} strokeOpacity={0.7} paintOrder="stroke">
        <tspan x={MX2 + MW + 22} y={ROW_Y[0] + 9} fill={GREY_TEXT} fillOpacity={padL} strokeOpacity={0.7 * padL}>
          PAD = filler
        </tspan>
        <tspan x={MX2 + MW + 22} y={446} fill={INK} fillOpacity={legend} strokeOpacity={0.7 * legend}>
          1 = look
        </tspan>
        <tspan x={MX2 + MW + 22} y={478} fill={GREY_TEXT} fillOpacity={legend} strokeOpacity={0.7 * legend}>
          0 = ignore
        </tspan>
      </text>,
    );
  }
  const maskIn = pr(t, T.attention, 0.9, ease.linear);
  if (maskIn > 0.01 && l1Out > 0.01) {
    const masks = [
      [1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
    ];
    out.push(
      <g key="mask" opacity={l1Out}>
        <text fontSize={26} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} textAnchor="middle">
          <tspan x={MX2 - 60} y={460} fill={INK} fillOpacity={maskIn} style={{ fontFamily: 'inherit' }}>
            mask
          </tspan>
          {masks.map((m, r) =>
            m.map((d, c) => (
              <tspan key={`${r}${c}`} x={colC(MX2, c)} y={444 + r * 34} fill={d ? INK : GREY} fillOpacity={clamp01(maskIn * 6 - c - r * 0.5)}>
                {d}
              </tspan>
            )),
          )}
        </text>
      </g>,
    );
  }
  const posIn = pr(t, T.positions, 0.8, ease.linear);
  if (posIn > 0.01 && l1Out > 0.01) {
    out.push(
      <g key="pos" opacity={l1Out}>
        <text y={236} fontSize={26} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} textAnchor="middle" fill={INK}>
          <tspan x={MX2 - 74} fill={DIM} fillOpacity={posIn} fontSize={24}>
            position
          </tspan>
          {[18, 19, 20, 21, 22].map((n, c) => (
            <tspan key={c} x={colC(MX2, c)} fillOpacity={clamp01(posIn * 6 - c)}>
              {n}
            </tspan>
          ))}
        </text>
        <Label x={BLOCK.x + BW / 2} y={BLOCK.y - 18} size={24} fill={TEAL_LIT} op={posIn}>
          0–17
        </Label>
      </g>,
    );
  }
  // each branch sees the shared state and its own row
  const sight = life(t, T.keep, T.l2, 0.6, 0.5);
  if (sight > 0.01) {
    out.push(
      <g key="sight" opacity={sight}>
        {[0, 1].map((r) => (
          <path key={r} d={`M ${MX2 - 10} ${ROW_Y[r]} C ${MX2 - 100} ${ROW_Y[r]}, ${BLOCK.x + BW + 90} ${BLOCK_MID}, ${BLOCK.x + BW + 8} ${BLOCK_MID}`} fill="none" stroke={TEAL_LIT} strokeWidth={3} strokeDasharray="8 10" strokeDashoffset={-t * 30} />
        ))}
      </g>,
    );
  }

  // ── line 2: capsules, scores over the next piece, the allowed three, and their shares ──
  const capOp = collapse * (1 - expand);
  FIELDS.forEach((f, r) => {
    if (capOp <= 0.01) return;
    const cy = r === 0 ? 262 : 404;
    out.push(<Chip key={`cap${r}`} id={ID} x={201} y={cy} w={196} h={CH} text={f.name} fs={28} v={0.6} op={clamp01(capOp * 2 - 0.6)} />);
  });
  const scoresOp = pr(t, T.scores, 0.3, ease.enter) * (1 - pr(t, T.l3, 0.5));
  const grow = pr(t, T.scores, 1.0);
  const permit = pr(t, T.permitted, 0.6);
  const toShare = pr(t, T.scoring, 1.0);
  if (scoresOp > 0.01) {
    [0, 1].forEach((r) => {
      const base = BASE[r];
      const bars: ReactNode[] = [];
      for (let j = 0; j < NB; j++) {
        const k = PERMIT.indexOf(j);
        const x = SX0 + j * SP + SBW / 2;
        const g = clamp01(grow * 1.6 - (j / NB) * 0.6);
        if (k < 0) {
          const op = lerp(0.85, 0.12, permit) * (1 - toShare);
          if (op > 0.01) bars.push(<rect key={j} x={x - SBW / 2} y={base - RAW[r][j] * g} width={SBW} height={RAW[r][j] * g} rx={3} fill={SOFT} opacity={op} />);
          continue;
        }
        const share = SHARES[r][k];
        const h = lerp(RAW[r][j] * g, share * SHARE_H, toShare);
        const w = lerp(SBW, 96, toShare);
        const win = share === Math.max(...SHARES[r]);
        const fill = permit > 0.5 ? (win && toShare > 0.5 ? VIOLET_LIT : VIOLET) : SOFT;
        bars.push(<rect key={j} x={x - w / 2} y={base - h} width={w} height={h} rx={4} fill={fill} opacity={0.85 + 0.15 * permit} />);
        bars.push(
          <Label key={`a${j}`} x={x} y={base + 30} size={24} fill={win && toShare > 0.5 ? VIOLET_LIT : INK} font={mono} op={permit}>
            {FIELDS[r].choices[k]}
          </Label>,
        );
        bars.push(
          <Label key={`s${j}`} x={x} y={base - h - 12} size={30} fill={INK} weight={700} op={pr(t, T.scoring + 0.6, 0.5, ease.enter)}>
            {share.toFixed(2)}
          </Label>,
        );
      }
      // from the question to its strip
      const ay = r === 0 ? 262 : 404;
      out.push(
        <g key={`strip${r}`} opacity={scoresOp}>
          <path d={`M 302 ${ay} C 360 ${ay}, 390 ${base - 30}, ${SX0 - 14} ${base - 30}`} fill="none" stroke={VIOLET} strokeWidth={3} opacity={0.7} />
          <line x1={SX0 - 8} x2={SX0 + NB * SP} y1={base + 1} y2={base + 1} stroke="#3b4a66" strokeWidth={2} />
          {bars}
        </g>,
      );
    });
    out.push(
      <Label key="rule" x={SX0 + (NB * SP) / 2} y={118} size={28} fill={INK} op={scoresOp * pr(t, T.explicit, 0.5, ease.enter)}>
        rule: softmax over the allowed answers
      </Label>,
    );
  }

  // ── line 3: the public code lets a continuation see the padding ──
  const l3Op = expand * (1 - away);
  if (l3Op > 0.01) {
    const padX = colC(MX2, 4);
    const contX = MX2 + MW + GAP + 40;
    const contIn = pr(t, T.piece, 0.5, ease.pop);
    const stackIn = pr(t, T.shortRow, 0.8, ease.linear);
    const eye = pr(t, T.see - 0.3, 0.7, ease.draw);
    const y = 262 - away * 40;
    const stTop = y + CH / 2 + 14;
    out.push(
      <g key="l3" opacity={l3Op}>
        {[0, 1, 2, 3, 4].map((c) => (
          <Stack key={c} x={colC(MX2, c)} top={stTop} w={COL_W[c] * 0.6} n={4} pitch={11} grow={clamp01(stackIn * 6 - c)} lit={c === 4 ? 0.3 + 0.7 * bump(pr(t, T.keeps, 1.2, ease.linear)) : 0} />
        ))}
        <Chip id={ID} x={contX} y={y} w={80} h={CH} text="…" fs={30} v={0.8} op={contIn} dashed />
        <Label x={contX} y={y - CH / 2 - 18} size={24} fill={VIOLET_LIT} op={contIn}>
          continuation
        </Label>
        {eye > 0.01 && (
          <g>
            <path d={`M ${contX} ${y + CH / 2 + 6} C ${contX} ${stTop + 60}, ${padX + 40} ${stTop + 50}, ${padX + 24} ${stTop + 26}`} fill="none" stroke={RED} strokeWidth={4} pathLength={1} strokeDasharray={`${eye} 1`} strokeLinecap="round" />
            {eye > 0.95 && <path d={`M ${padX + 22} ${stTop + 42} L ${padX + 22} ${stTop + 24} L ${padX + 40} ${stTop + 24}`} fill="none" stroke={RED} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />}
            <g transform={`translate(${contX + 34} ${y + CH / 2 + 30})`} opacity={eye}>
              <path d="M -18 0 Q 0 -14 18 0 Q 0 14 -18 0 Z" fill="#2a0f14" stroke={RED} strokeWidth={2.5} />
              <circle r={5} fill={RED} />
            </g>
          </g>
        )}
        <Label x={padX} y={stTop + 82} size={24} fill={GREY_TEXT} op={pr(t, T.keeps, 0.5, ease.enter)}>
          PAD kept
        </Label>
      </g>,
    );
    // the mask that should hide it, not passed
    const mIn = pr(t, T.noMask, 0.5, ease.enter);
    const strike = pr(t, T.noMask + 0.5, 0.5, ease.draw);
    if (mIn > 0.01) {
      out.push(
        <g key="nomask" opacity={l3Op}>
          <text y={stTop + 128} fontSize={26} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} textAnchor="middle" opacity={mIn}>
            {[1, 1, 1, 1, 0].map((d, c) => (
              <tspan key={c} x={colC(MX2, c)} fill={d ? INK : GREY_TEXT}>
                {d}
              </tspan>
            ))}
          </text>
          <Label x={MX2 - 18} y={stTop + 128} anchor="end" size={26} fill={INK} op={mIn}>
            mask
          </Label>
          <line x1={MX2 - 10} x2={lerp(MX2 - 10, MX2 + MW + 10, strike)} y1={stTop + 119} y2={stTop + 119} stroke={RED} strokeWidth={5} strokeLinecap="round" />
          <Label x={MX2 + MW + 26} y={stTop + 128} anchor="start" size={26} fill={RED} op={strike}>
            no mask passed
          </Label>
        </g>,
      );
    }
    const tagOp = pr(t, T.hide, 0.5, ease.enter) * (1 - away);
    if (tagOp > 0.01) {
      out.push(
        <g key="tag" opacity={tagOp}>
          <rect x={482} y={112} width={420} height={46} rx={23} fill="#2a0f14" stroke={RED} strokeWidth={3} />
          <text x={692} y={143} fontSize={26} fontWeight={700} fill="#fecaca" textAnchor="middle">
            public code: PAD is visible
          </text>
        </g>,
      );
    }
  }

  // ── lines 4–5: the object, built by code ──
  const panelIn = pr(t, T.ordinary, 0.6, ease.enter);
  const big = pr(t, T.central, 1.0);
  const toSlots = pr(t, T.parallel, 1.2);
  const S = lerp(1, 1.18, big);
  const sx = (x: number) => 640 + (x - 640) * S;
  if (panelIn > 0.01) {
    const pw = (OBJ.width + 56) * S;
    const ph = (CH + 56) * S;
    const panelOp = panelIn * (1 - toSlots);
    if (panelOp > 0.01)
      out.push(
        <g key="panel" opacity={panelOp}>
          <rect x={640 - pw / 2} y={OBJ_Y - ph / 2} width={pw} height={ph} rx={22} fill="#120d04" stroke={AMBER} strokeOpacity={0.5} strokeWidth={2} />
          <Label x={640 - pw / 2 + 4} y={OBJ_Y - ph / 2 - 16} anchor="start" size={26} fill={AMBER_LIT} op={1 - big}>
            written by code
          </Label>
        </g>,
      );
    TAPE_PIECES.forEach((p, k) => {
      const isVal = VALUE_IDX.includes(k);
      const at = BRACE_IDX.includes(k) ? T.builds + (k === 0 ? 0 : 0.3) : NAME_IDX.includes(k) ? T.fieldNames + NAME_IDX.indexOf(k) * 0.15 : PUNCT_IDX.includes(k) ? T.punctuation + PUNCT_IDX.indexOf(k) * 0.15 : T.labels + VALUE_IDX.indexOf(k) * 0.2;
      const u = pr(t, at, isVal ? 0.8 : 0.35, isVal ? ease.move : ease.enter);
      if (u <= 0.01) return;
      const x0 = sx(objX(k));
      let x = x0;
      let y = OBJ_Y - (1 - u) * (isVal ? 160 : 0);
      let w = OBJ.ws[k] * S;
      let h = CH * S;
      let fs = 28 * S;
      if (isVal) {
        const sl = SLOT[VALUE_IDX.indexOf(k)];
        x = lerp(x0, sl.x, toSlots);
        y = lerp(y, sl.y, toSlots);
        w = lerp(w, SLOT_W, toSlots);
        h = lerp(h, SLOT_H, toSlots);
        fs = lerp(fs, 40, toSlots);
        const breathe = 0.15 + 0.12 * Math.sin(t * 1.7 + k);
        out.push(<Chip key={`o${k}`} id={ID} x={x} y={y} w={w} h={h} text={p} fs={fs} v={1} op={u} glow={breathe} />);
      } else {
        const op = u * (1 - toSlots);
        if (op > 0.01) out.push(<Chip key={`o${k}`} id={ID} x={x} y={y - toSlots * 30} w={w} h={h} text={p} fs={fs} a={1} op={op} />);
      }
    });
  }
  // the boolean example
  const boolOp = life(t, T.boolean, T.central, 0.5, 0.5);
  if (boolOp > 0.01) {
    const turn = pr(t, T.boolean + 0.7, 0.8);
    const y = 440;
    out.push(
      <g key="bool" opacity={boolOp}>
        <text x={388} y={y + 10} fontSize={28} fontFamily={mono} style={{ fontFamily: mono }} fontWeight={700} fill={AMBER_LIT} textAnchor="end">
          needs_reply:
        </text>
        <Chip id={ID} x={460} y={y} w={120} h={56} text={'"true"'} fs={26} v={1} op={1} />
        <path d={`M 532 ${y} L ${lerp(532, 610, turn)} ${y}`} stroke={INK} strokeWidth={3} />
        {turn > 0.9 && <path d={`M 600 ${y - 9} L 612 ${y} L 600 ${y + 9}`} fill="none" stroke={INK} strokeWidth={3} />}
        <Chip id={ID} x={672} y={y} w={96} h={56} text="true" fs={26} a={1} op={turn} />
        <Label x={740} y={y + 9} anchor="start" size={24} fill={DIM} op={turn}>
          a real boolean (made-up field)
        </Label>
      </g>,
    );
  }
  // line 5: who made what
  const l5Out = 1 - pr(t, T.parallel, 0.5);
  const modelL = pr(t, T.modelComp, 0.5, ease.enter) * l5Out;
  const codeL = pr(t, T.software, 0.5, ease.enter) * l5Out;
  if (modelL > 0.01) {
    VALUE_IDX.forEach((k) =>
      out.push(
        <Label key={`ml${k}`} x={sx(objX(k))} y={OBJ_Y - (CH * S) / 2 - 20} size={28} fill={VIOLET} op={modelL}>
          model
        </Label>,
      ),
    );
  }
  if (codeL > 0.01) {
    const runs: [number, number][] = [[0, 2], [4, 7], [9, 9]];
    runs.forEach(([a, b]) => {
      const x1 = sx(OBJ_X0 + OBJ.xs[a]) + 4;
      const x2 = sx(OBJ_X0 + OBJ.xs[b] + OBJ.ws[b]) - 4;
      const yb = OBJ_Y - (CH * S) / 2 - 12;
      out.push(<path key={`cr${a}`} d={`M ${x1} ${yb + 8} L ${x1} ${yb} L ${x2} ${yb} L ${x2} ${yb + 8}`} fill="none" stroke={AMBER} strokeWidth={3} opacity={codeL} />);
    });
    out.push(
      <Label key="codeL" x={sx(OBJ_X0 + OBJ.xs[5] + (OBJ.xs[7] + OBJ.ws[7] - OBJ.xs[5]) / 2)} y={OBJ_Y - (CH * S) / 2 - 24} size={28} fill={AMBER_LIT} op={codeL}>
        code
      </Label>,
    );
  }
  const tallyV = pr(t, T.selects, 0.5, ease.enter) * l5Out;
  const tallyA = pr(t, T.structure, 0.5, ease.enter) * l5Out;
  out.push(
    <Label key="tv" x={430} y={470} size={88} fill={VIOLET} weight={700} op={tallyV}>
      2<tspan fontSize={30} dx={12}>values by the model</tspan>
    </Label>,
    <Label key="ta" x={900} y={470} size={88} fill={AMBER} weight={700} op={tallyA}>
      8<tspan fontSize={30} dx={12}>pieces by code</tspan>
    </Label>,
  );
  const typed = pr(t, T.needNot, 0.5, ease.enter) * l5Out;
  if (typed > 0.01) {
    const blink = 0.55 + 0.45 * Math.cos(t * 7);
    out.push(
      <g key="typed" opacity={typed}>
        <rect x={436} y={118} width={6} height={54} rx={2} fill={INK} opacity={blink} />
        <Cross x={439} y={145} r={30} draw={pr(t, T.needNot + 0.4, 0.5, ease.draw)} color={INK} width={5} />
        <Label x={486} y={156} anchor="start" size={30} fill={INK}>
          structure never typed
        </Label>
      </g>,
    );
  }

  // ── lines 6–7: two slots fed by the same context ──
  const slotsOp = toSlots;
  if (slotsOp > 0.01) {
    const feed = pr(t, T.sameCtx, 0.9, ease.draw);
    FIELDS.forEach((f, r) => {
      const sl = SLOT[r];
      // the arrow from the shared state
      if (feed > 0.01) {
        const d = `M ${BLOCK.x + BW + 10} ${BLOCK_MID + (r === 0 ? -16 : 16)} C ${BLOCK.x + BW + 140} ${BLOCK_MID + (r === 0 ? -16 : 16)}, ${sl.x - SLOT_W / 2 - 140} ${sl.y}, ${sl.x - SLOT_W / 2 - 14} ${sl.y}`;
        out.push(
          <g key={`feed${r}`}>
            <path d={d} fill="none" stroke={TEAL} strokeWidth={9} strokeLinecap="round" opacity={0.55} pathLength={1} strokeDasharray={`${feed} 1`} />
            {feed > 0.98 && <path d={d} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} strokeDasharray="8 12" strokeDashoffset={-t * 30} />}
          </g>,
        );
      }
      // the field's name and its allowed answers
      const nameOp = pr(t, T.parallel + 0.8 + r * 0.15, 0.5, ease.enter);
      out.push(
        <Label key={`fn${r}`} x={ANS_X0} y={sl.y - 26} anchor="start" size={32} fill={INK} font={mono} weight={700} op={nameOp}>
          {f.name}
        </Label>,
      );
      const row = rowLayout(f.choices, 22, 10, ANS_X0, 18);
      const morph = r === 1 ? pr(t, T.allowed, 0.8) : 0;
      f.choices.forEach((c, k) => {
        const picked = k === f.pick;
        out.push(
          <Chip key={`an${r}${k}`} id={ID} x={row.xs[k] + row.ws[k] / 2} y={sl.y + 22 + morph * 4 * Math.sin(t * 3 + k)} w={lerp(row.ws[k], 58, morph)} h={46} text={morph > 0.5 ? '?' : c} fs={22} v={picked ? 0.6 * (1 - morph) : 0} op={nameOp} dashed={morph > 0.5} textOp={morph > 0.5 ? clamp01(morph * 2 - 1) : 1 - morph * 2} />,
        );
      });
    });
    // line 6: no arrow between the two
    const noDep = life(t, T.without, T.choosing, 0.5, 0.5);
    const midX = SLOT[0].x;
    const y1 = SLOT[0].y + SLOT_H / 2 + 8;
    const y2 = SLOT[1].y - SLOT_H / 2 - 8;
    if (noDep > 0.01) {
      out.push(
        <g key="nodep" opacity={noDep}>
          <line x1={midX} y1={y1} x2={midX} y2={y2 - 10} stroke={GREY} strokeWidth={4} strokeDasharray="8 7" />
          <path d={`M ${midX - 9} ${y2 - 16} L ${midX} ${y2 - 4} L ${midX + 9} ${y2 - 16}`} fill="none" stroke={GREY} strokeWidth={4} />
          <Cross x={midX} y={(y1 + y2) / 2} r={18} draw={pr(t, T.without + 0.3, 0.5, ease.draw)} color={INK} width={5} />
          <Label x={midX + 36} y={(y1 + y2) / 2 + 10} anchor="start" size={28} fill={INK} op={pr(t, T.newly, 0.5, ease.enter)}>
            urgency doesn't wait for topic
          </Label>
        </g>,
      );
    }
    // line 7: a made-up dependency, drawn and then ordered
    const dep = pr(t, T.changes, 0.8, ease.draw);
    if (dep > 0.01) {
      const solid = pr(t, T.represent, 0.6);
      const yEnd = lerp(y1, y2 - 6, dep);
      out.push(
        <g key="dep">
          <line x1={midX} y1={y1} x2={midX} y2={yEnd} stroke={INK} strokeWidth={4 + 2 * solid} strokeDasharray={solid > 0.5 ? undefined : '10 8'} />
          {dep > 0.95 && <path d={`M ${midX - 11} ${y2 - 18} L ${midX} ${y2 - 4} L ${midX + 11} ${y2 - 18}`} fill="none" stroke={INK} strokeWidth={4 + 2 * solid} strokeLinejoin="round" />}
          <Label x={midX + 36} y={(y1 + y2) / 2 + 10} anchor="start" size={28} fill={INK} op={pr(t, T.changes + 0.4, 0.5, ease.enter)}>
            depends on it
          </Label>
          <Label x={ANS_X0} y={SLOT[1].y + 86} anchor="start" size={24} fill={DIM} op={pr(t, T.allowed + 0.4, 0.5, ease.enter)}>
            a made-up dependency
          </Label>
        </g>,
      );
      const order = pr(t, T.dependency, 0.5, ease.pop);
      if (order > 0.01) {
        SLOT.forEach((sl, r) =>
          out.push(
            <g key={`ord${r}`} opacity={clamp01(order)} transform={`translate(${sl.x - SLOT_W / 2 - 4} ${sl.y - SLOT_H / 2 - 4}) scale(${0.6 + 0.4 * order})`}>
              <circle r={24} fill={INK} />
              <text y={10} fontSize={28} fontWeight={800} fill="#0a0e1a" textAnchor="middle">
                {r + 1}
              </text>
            </g>,
          ),
        );
        out.push(
          <Label key="first" x={SLOT[0].x} y={110} size={30} fill={INK} op={pr(t, T.dependency + 0.5, 0.5, ease.enter)}>
            topic first, then urgency
          </Label>,
        );
      }
    }
  }

  // the made-up label: example values are always on the stage
  const scoresShown = life(t, T.scores, T.l3, 0.3, 0.3);
  out.push(
    <Label key="ex" x={1210} y={72} anchor="end" size={24} fill={DIM} weight={500} op={pr(t, 0.1, 0.5, ease.enter) * (1 - scoresShown)}>
      made-up example
    </Label>,
    <Label key="exS" x={1210} y={72} anchor="end" size={24} fill={DIM} weight={500} op={scoresShown}>
      made-up scores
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
