// The Procedural Anchor, chapter 4: a field of 8,135 trial dots spills out of one flat score, narrows to a ring of
// 240 labelled trials (two rejected), folds into twelve modes in three columns, shows where a procedure fits and where
// it breaks, retraces the book along four stops, and ends on one card split into "fits" and "breaks".
import { CAMERA_HOME, Camera, CanvasLayer, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  ACTION,
  AMBER,
  CARD,
  CARD_HI,
  CastDefs,
  DIM,
  FAIL,
  GREEN,
  INK,
  Label,
  OBS,
  ProcedureCard,
  RAW,
  Seg,
  SkillDot,
  Stamp,
  UI,
  WM,
  clamp,
  lerp,
  poolDisc,
  smooth,
  span,
  stag,
} from './cast';
import type { CardRow } from './cast';

const voice = voiceTrack(recording);
const ID = 'skills-procedural-anchor-4';
const ORANGE = '#ffa94d';

// ───────────── the 8,135 trial records ─────────────
const N = 8135;
const HUES = ['#5b9dff', '#34d399', '#ff7a59', '#fbbf24', '#a78bfa', '#9fb3cf'];
const rand = mulberry32(42);
const BAR0 = { x0: 140, x1: 1140, y0: 236, y1: 376 };
const BAR1 = { x0: 80, x1: 1200, y0: 134, y1: 170 };
const FIELD = { x0: 84, y0: 196, rows: 44, dx: 6.04, dy: 6.6 };
const BLOCK = { x0: 72, y0: 162, cols: 90, d: 3.6 };
const hue = new Uint8Array(N);
const ax = new Float32Array(N);
const ay = new Float32Array(N);
for (let i = 0; i < N; i++) {
  hue[i] = Math.floor(rand() * HUES.length);
  ax[i] = BAR0.x0 + 6 + rand() * (BAR0.x1 - BAR0.x0 - 12);
  ay[i] = BAR0.y0 + 5 + rand() * (BAR0.y1 - BAR0.y0 - 10);
}
const fieldX = (i: number) => FIELD.x0 + Math.floor(i / FIELD.rows) * FIELD.dx;
const fieldY = (i: number) => FIELD.y0 + (i % FIELD.rows) * FIELD.dy;
const blockX = (i: number) => BLOCK.x0 + (i % BLOCK.cols) * BLOCK.d;
const blockY = (i: number) => BLOCK.y0 + Math.floor(i / BLOCK.cols) * BLOCK.d;

// the 240 sampled trials and their ring
const NS = 240;
const SAMPLE = Array.from({ length: NS }, (_, k) => k * 33 + 7);
const IS_SAMPLE = new Uint8Array(N);
SAMPLE.forEach((i) => (IS_SAMPLE[i] = 1));
const RING = { x: 700, y: 318, R: 168 };
const ringAt = (k: number, extra = 0) => {
  const a = -Math.PI / 2 + (k / NS) * Math.PI * 2;
  return { x: RING.x + Math.cos(a) * (RING.R + extra), y: RING.y + Math.sin(a) * (RING.R + extra), a };
};
const REJECT = [57, 171];

// the 528 paired sets of three
const NT = 528;
const TRI = { x0: 960, y0: 196, cols: 22, dx: 11.8, dy: 12.4 };

// twelve modes in three columns
const COLS = [
  { x: 100, n: 3, color: GREEN, head: ['succeeds with or', 'without an anchor'] },
  { x: 500, n: 6, color: FAIL, head: ['execution failures'] },
  { x: 900, n: 3, color: ORANGE, head: ['guidance and limits'] },
];
const CHIP_W = 280;
const CHIP_H = 40;
const chipY = (r: number) => 214 + r * 50;
const chipOf = (m: number) => {
  // mode m (0..11) → column and row
  if (m < 3) return { c: 0, r: m };
  if (m < 9) return { c: 1, r: m - 3 };
  return { c: 2, r: m - 9 };
};

// the four stops of the book
const STOP_X = [200, 493, 787, 1080];
const STOP_Y = 262;
const MINI_POOL = poolDisc(19, 48, 3);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const clock = ch('clock');
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const up = (c: ReturnType<typeof ch>, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });

  // line 0
  const barIn = ch('barIn');
  up(barIn, 0, 0.5);
  const reveal = ch('reveal');
  up(reveal, voice.on(0, 'hide') - 0.05, 0.8);
  const hideLab = ch('hideLab');
  up(hideLab, voice.on(0, 'mechanism') - 0.05, 0.6);
  const norm = ch('norm');
  up(norm, voice.on(0, 'normalizes') - 0.05, 1.6, ease.linear);
  const count = ch('count');
  up(count, voice.on(0, 'eight thousand') - 0.05, 0.6);
  const line0Out = ch('line0Out');
  up(line0Out, voice.at(1), 0.6);

  // line 1
  const compress = ch('compress');
  up(compress, voice.at(1), 1.2, ease.move);
  const fly = ch('fly');
  up(fly, voice.on(1, 'two hundred') - 0.05, 1.4, ease.linear);
  const tag = ch('tag');
  up(tag, voice.on(1, 'one at') - 0.6, 2.0, ease.linear);
  const check = ch('check');
  up(check, voice.on(1, 'person') - 0.1, 2.0, ease.linear);
  const tri = ch('tri');
  up(tri, voice.on(1, 'paired') - 0.05, 2.6, ease.linear);
  const triHead = ch('triHead');
  up(triHead, voice.on(1, 'five hundred') - 0.05, 0.6);
  const fieldOut = ch('fieldOut');
  up(fieldOut, voice.at(2), 0.7);

  // line 2
  const reject = ch('reject');
  up(reject, voice.on(2, 'fail') - 0.05, 1.3, ease.linear);
  const valid = ch('valid');
  up(valid, voice.on(2, 'two hundred') - 0.05, 0.6);
  const triOut = ch('triOut');
  up(triOut, voice.at(3), 0.6);

  // line 3
  const consolidate = ch('consolidate');
  up(consolidate, voice.on(3, 'consolidate') - 0.05, 1.2, ease.move);
  const twelve = ch('twelve');
  up(twelve, voice.on(3, 'twelve') - 0.05, 0.6);
  const three = ch('three');
  up(three, voice.on(3, 'three') - 0.05, 0.6);
  const colsOut = ch('colsOut');
  up(colsOut, voice.at(4), 0.7);

  // line 4
  const cardL = ch('cardL');
  up(cardL, voice.on(4, 'procedure') - 0.2, 0.9, ease.move);
  const rowOrder = ch('rowOrder');
  up(rowOrder, voice.on(4, 'tool') - 0.05, 0.6);
  const rowVerify = ch('rowVerify');
  up(rowVerify, voice.on(4, 'verification') - 0.05, 0.6);
  const cardR = ch('cardR');
  up(cardR, voice.on(4, 'other') - 0.05, 0.9, ease.move);
  const rowAssume = ch('rowAssume');
  up(rowAssume, voice.on(4, 'context') - 0.05, 0.6);
  const crack = ch('crack');
  up(crack, voice.on(4, 'violates') - 0.05, 0.8, ease.draw);

  // line 5
  const shift = ch('shift');
  up(shift, voice.at(5), 1.0, ease.move);
  const chip = ch('chip');
  up(chip, voice.at(5) + 0.1, 0.9, ease.move);
  const skillBar = ch('skillBar');
  up(skillBar, voice.on(5, 'creates') - 0.05, 0.9, ease.move);
  const fence = ch('fence');
  up(fence, voice.on(5, 'boundary') - 0.1, 0.9, ease.draw);
  const rawBar = ch('rawBar');
  up(rawBar, voice.on(5, 'raw') - 0.05, 0.7, ease.move);
  const line5Out = ch('line5Out');
  up(line5Out, voice.at(6), 0.6);

  // line 6: the four stops
  const stops = [
    voice.on(6, 'trajectory'),
    voice.on(6, 'procedure'),
    voice.on(6, 'retrieval'),
    voice.on(6, 'paired'),
  ].map((at, k) => {
    const c = ch(`stop${k}`);
    up(c, at - 0.05, 0.7, ease.move);
    return c;
  });

  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.set(cam, { x: 420, y: 320, k: 1.55 }, voice.at(6));
  tl.tween(cam, { x: 790, y: 320, k: 1.45 }, { at: voice.on(6, 'retrieval') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.on(6, 'paired') - 0.1, dur: 1.2, ease: ease.move });

  // line 7: one card, fits and breaks
  const fold = ch('fold');
  up(fold, voice.at(7), 1.2, ease.move);
  const fits = ch('fits');
  up(fits, voice.on(7, 'procedure') - 0.05, 0.7);
  const brk = ch('brk');
  up(brk, voice.on(7, 'brittle') - 0.05, 0.9, ease.move);
  const head = ch('head');
  up(head, voice.on(7, 'meet') - 0.05, 0.6);

  return {
    tl, clock, barIn, reveal, hideLab, norm, count, line0Out, compress, fly, tag, check, tri, triHead, fieldOut, reject,
    valid, triOut, consolidate, twelve, three, colsOut, cardL, rowOrder, rowVerify, cardR, rowAssume, crack, shift,
    chip, skillBar, fence, rawBar, line5Out, stops, fold, fits, brk, head, cam,
  };
}
const scene = buildScene();
const S = scene;

// ───────────── canvas: the field and the paired sets ─────────────
function drawField(ctx: CanvasRenderingContext2D, s: SceneState) {
  const reveal = s.get(S.reveal);
  const norm = s.get(S.norm);
  const compress = smooth(s.get(S.compress));
  const fly = s.get(S.fly);
  const fieldOut = s.get(S.fieldOut);
  const tri = s.get(S.tri);
  const triOut = s.get(S.triOut);
  const tt = s.get(S.clock);
  if (reveal > 0.01 && fieldOut < 0.999) {
    const r = lerp(2.3, 1.45, compress);
    ctx.globalAlpha = reveal * (1 - fieldOut);
    const shiftX = -fieldOut * 80;
    for (let h = 0; h < HUES.length; h++) {
      ctx.fillStyle = HUES[h];
      for (let i = 0; i < N; i++) {
        if (hue[i] !== h) continue;
        if (IS_SAMPLE[i] && fly > 0) continue;
        const u = smooth(clamp(norm * 1.6 - (fieldX(i) - FIELD.x0) / 1120 * 0.6));
        let x = lerp(ax[i], fieldX(i), u);
        let y = lerp(ay[i], fieldY(i), u);
        if (compress > 0) {
          x = lerp(x, blockX(i), compress);
          y = lerp(y, blockY(i), compress);
        }
        y += Math.sin(x * 0.018 - tt * 1.8) * lerp(2.2, 1.2, compress) * u;
        ctx.fillRect(x - r + shiftX, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (tri > 0.001 && triOut < 0.999) {
    ctx.globalAlpha = 1 - triOut;
    const cols = [RAW, WM, CARD_HI];
    for (let k = 0; k < NT; k++) {
      const u = clamp(tri * (NT + 60) / 60 - k / 60);
      if (u <= 0) break;
      const cx = TRI.x0 + (k % TRI.cols) * TRI.dx;
      const cy = TRI.y0 + Math.floor(k / TRI.cols) * TRI.dy;
      const pts = [
        [cx, cy - 4.2],
        [cx - 4.4, cy + 3.4],
        [cx + 4.4, cy + 3.4],
      ];
      ctx.strokeStyle = 'rgba(200,210,225,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.stroke();
      for (let q = 0; q < 3; q++) {
        ctx.fillStyle = cols[q];
        ctx.beginPath();
        ctx.arc(pts[q][0], pts[q][1], 1.9 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function Lens({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={0} cy={0} r={20} fill="#ffffff" fillOpacity={0.08} stroke={color} strokeWidth={4} />
      <path d="M14,14 L28,28" stroke={color} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = (c: (typeof S)['clock']) => s.get(c);
  const t = g(S.clock);
  const norm = g(S.norm);
  const compress = smooth(g(S.compress));
  const line0Out = g(S.line0Out);
  const fly = g(S.fly);
  const fieldOut = g(S.fieldOut);
  const consolidate = g(S.consolidate);
  const colsOut = g(S.colsOut);
  const shift = smooth(g(S.shift));
  const line5Out = g(S.line5Out);
  const fold = smooth(g(S.fold));

  // the score bar: a slab in the middle that rises to the top of the field
  const bu = smooth(clamp(norm * 1.3));
  const bar = {
    x0: lerp(BAR0.x0, BAR1.x0, bu),
    x1: lerp(BAR0.x1, BAR1.x1, bu),
    y0: lerp(BAR0.y0, BAR1.y0, bu),
    y1: lerp(BAR0.y1, BAR1.y1, bu),
  };
  const reveal = g(S.reveal);

  // ring of 240
  const ringOn = fly > 0.001 && consolidate < 0.999;
  const rej = g(S.reject);

  const cardRows = (hot: boolean, u: number[], extra?: number): CardRow[] => {
    const rows: CardRow[] = [
      { label: hot ? 'tool order' : '', u: u[0], icon: 'order', color: hot ? GREEN : INK, hot: hot ? u[0] : 0 },
      { label: hot ? 'verification' : '', u: u[1], icon: 'verify', color: hot ? GREEN : INK, hot: hot ? u[1] : 0 },
    ];
    if (extra !== undefined) rows.push({ label: 'assumption no longer holds', u: extra, icon: 'warn', color: FAIL, hot: extra });
    return rows;
  };

  return (
    <g>
      <CastDefs id={ID} />
      <CanvasLayer state={s} draw={drawField} />

      {/* ───── line 0: one score, then 8,135 records ───── */}
      {line0Out < 0.999 && (
        <g opacity={g(S.barIn) * (1 - line0Out)}>
          <rect x={bar.x0} y={bar.y0} width={bar.x1 - bar.x0} height={bar.y1 - bar.y0} rx={(bar.y1 - bar.y0) / 2} fill="#5b6579" fillOpacity={lerp(1, 0.22, reveal)} stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
          <Label x={(bar.x0 + bar.x1) / 2} y={bar.y0 - 16} text="one score" size={32} weight={750} anchor="middle" o={(1 - bu) * (1 - g(S.hideLab))} />
          <Label x={(bar.x0 + bar.x1) / 2} y={(bar.y0 + bar.y1) / 2 + 9} text="one score hides what changed" size={26} weight={700} anchor="middle" o={g(S.hideLab) * bu} />
          <Label x={(bar.x0 + bar.x1) / 2} y={bar.y0 - 16} text="one score hides what changed" size={32} weight={750} anchor="middle" o={g(S.hideLab) * (1 - bu)} />
        </g>
      )}
      {g(S.count) > 0.01 && fieldOut < 0.999 && (
        <g opacity={g(S.count) * (1 - fieldOut)} transform={`translate(${-fieldOut * 80},0)`}>
          <Label x={lerp(80, 72, compress)} y={lerp(114, 140, compress)} text="8,135" size={lerp(64, 46, compress)} weight={800} />
          <Label x={lerp(290, 228, compress)} y={lerp(114, 140, compress)} text="trial records" size={lerp(30, 26, compress)} weight={600} />
          <Label x={1200} y={114} text="one record = one agent run" size={24} color={DIM} weight={500} anchor="end" o={1 - line0Out} />
        </g>
      )}

      {/* the field's frame: 8,135 records, then the same records packed into a block */}
      {norm > 0.3 && fieldOut < 0.999 && (() => {
        const f = { x0: FIELD.x0 - 12, y0: FIELD.y0 - 12, x1: FIELD.x0 + Math.ceil(N / FIELD.rows) * FIELD.dx + 8, y1: FIELD.y0 + FIELD.rows * FIELD.dy + 6 };
        const b = { x0: BLOCK.x0 - 10, y0: BLOCK.y0 - 10, x1: BLOCK.x0 + BLOCK.cols * BLOCK.d + 6, y1: BLOCK.y0 + Math.ceil(N / BLOCK.cols) * BLOCK.d + 6 };
        const x0 = lerp(f.x0, b.x0, compress) - fieldOut * 80;
        const x1 = lerp(f.x1, b.x1, compress) - fieldOut * 80;
        const y0 = lerp(f.y0, b.y0, compress);
        const y1 = lerp(f.y1, b.y1, compress);
        return <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={14} fill="#ffffff" fillOpacity={0.02} stroke={INK} strokeOpacity={0.28 * span(norm, 0.3, 1) * (1 - fieldOut)} strokeWidth={2} />;
      })()}

      {/* ───── line 1–2: the ring of 240 labelled trials ───── */}
      {ringOn && (
        <g opacity={1 - smooth(span(consolidate, 0.6, 1))}>
          {SAMPLE.map((i, k) => {
            const u = smooth(stag(fly, k, NS, 0.15));
            const from = { x: blockX(i), y: blockY(i) };
            const p = ringAt(k);
            let x = lerp(from.x, p.x, u);
            let y = lerp(from.y, p.y, u);
            const isRej = REJECT.includes(k);
            const drop = isRej ? span(rej, 0.35, 1) : 0;
            // consolidate: fly to its chip
            if (consolidate > 0 && !isRej) {
              const m = k % 12;
              const { c, r } = chipOf(m);
              const cx = COLS[c].x + 30 + ((k * 37) % (CHIP_W - 60));
              const cy = chipY(r) + CHIP_H / 2;
              const cu = smooth(stag(consolidate, k, NS, 0.25));
              x = lerp(x, cx, cu);
              y = lerp(y, cy, cu);
            }
            y += drop * drop * 220;
            const tagU = span(g(S.tag) * (NS + 8) - k, 0, 8);
            const checked = g(S.check) * NS > k ? 1 : 0;
            const col = isRej ? (rej > 0.05 ? FAIL : HUES[hue[i]]) : HUES[hue[i]];
            const tp1 = ringAt(k, 8);
            const tp2 = ringAt(k, 8 + 16 * tagU);
            const o = (isRej ? 1 - drop : 1) * (consolidate > 0 && !isRej ? 1 - span(stag(consolidate, k, NS, 0.25), 0.7, 1) : 1);
            if (o <= 0.01) return null;
            const glow = g(S.valid) * (isRej ? 0 : 1);
            return (
              <g key={k} opacity={o}>
                <circle cx={x} cy={y} r={isRej && rej > 0.05 ? 5 : 3.6} fill={col} />
                {tagU > 0.01 && consolidate < 0.05 && (
                  <path
                    d={`M${tp1.x + (x - ringAt(k).x)},${tp1.y + (y - ringAt(k).y)} L${tp2.x + (x - ringAt(k).x)},${tp2.y + (y - ringAt(k).y)}`}
                    stroke={col}
                    strokeWidth={isRej && rej > 0.05 ? 4 : 2.6}
                    strokeLinecap="round"
                    opacity={0.75 + 0.25 * checked + glow * 0.0}
                  />
                )}
              </g>
            );
          })}
          {g(S.valid) > 0.01 && consolidate < 0.05 && <circle cx={RING.x} cy={RING.y} r={RING.R + 16} fill="none" stroke={INK} strokeOpacity={0.25 * g(S.valid)} strokeWidth={22} />}
          {/* the person checking */}
          {g(S.check) > 0.001 && g(S.check) < 0.999 && (() => {
            const p = ringAt(g(S.check) * NS, 46);
            return <Lens x={p.x - 6} y={p.y - 6} s={1} color={INK} />;
          })()}
          {/* the words in the middle */}
          <g opacity={1 - span(consolidate, 0, 0.3)}>
            <Label x={RING.x} y={RING.y - 12} text={g(S.valid) > 0.5 ? '240 → 238' : '240 trials'} size={42} weight={800} anchor="middle" o={span(fly, 0.2, 0.6) * (g(S.valid) > 0.3 && g(S.valid) < 0.5 ? 0 : 1)} />
            <Label x={RING.x} y={RING.y + 22} text={g(S.valid) > 0.5 ? 'valid labels' : 'one label each, by a model'} size={22} anchor="middle" weight={600} o={span(g(S.tag), 0.05, 0.3) * (g(S.valid) > 0.3 && g(S.valid) < 0.5 ? 0 : 1)} />
            <Label x={RING.x} y={RING.y + 56} text="a person checked the labels" size={22} anchor="middle" weight={600} color={DIM} o={span(g(S.check), 0, 0.15) * (1 - span(rej, 0, 0.2))} />
            <Label x={RING.x} y={RING.y + 56} text="2 rejected" size={24} anchor="middle" weight={700} color={FAIL} o={span(rej, 0.2, 0.5)} />
          </g>
        </g>
      )}
      {/* the paired sets: heading */}
      {g(S.tri) > 0.01 && g(S.triOut) < 0.999 && (
        <g opacity={1 - g(S.triOut)}>
          <Label x={TRI.x0 - 6} y={150} text="528 sets of three" size={32} weight={800} o={g(S.triHead)} />
          {(
            [
              ['raw', RAW, 0],
              ['workflow', WM, 66],
              ['skill', CARD_HI, 196],
            ] as [string, string, number][]
          ).map(([name, c, dx]) => (
            <g key={name} opacity={span(g(S.tri), 0, 0.2)}>
              <circle cx={TRI.x0 + dx} cy={175} r={6} fill={c} />
              <Label x={TRI.x0 + dx + 12} y={182} text={name} size={20} color={c} weight={600} />
            </g>
          ))}
        </g>
      )}

      {/* ───── line 3: twelve modes, three columns ───── */}
      {consolidate > 0.01 && g(S.cardR) < 0.999 && (
        <g>
          <Label x={640} y={84} text={g(S.three) > 0.5 ? '12 modes, 3 categories' : '12 modes'} size={38} weight={800} anchor="middle" o={g(S.twelve) * (1 - colsOut) * (g(S.three) > 0.3 && g(S.three) < 0.5 ? 0 : 1)} />
          {COLS.map((col, c) => {
            const keep = c === 1 ? 1 - colsOut : c === 0 ? 1 - smooth(g(S.cardL)) : 1 - smooth(g(S.cardR));
            if (keep <= 0.01) return null;
            return (
              <g key={c} opacity={keep}>
                {col.head.map((h, k) => (
                  <Label key={k} x={col.x + CHIP_W / 2} y={150 + k * 30 + (col.head.length === 1 ? 16 : 0)} text={h} size={26} weight={700} color={col.color} anchor="middle" o={g(S.three) * (1 - colsOut)} />
                ))}
                {Array.from({ length: col.n }, (_, r) => {
                  const m = (c === 0 ? 0 : c === 1 ? 3 : 9) + r;
                  const u = smooth(span(consolidate, 0.15 + m * 0.04, 0.55 + m * 0.04));
                  return (
                    <g key={r} opacity={u}>
                      <rect x={col.x} y={chipY(r)} width={CHIP_W} height={CHIP_H} rx={12} fill={col.color} fillOpacity={0.16 + 0.12 * g(S.three)} stroke={col.color} strokeOpacity={0.8} strokeWidth={2} />
                      {Array.from({ length: 6 }, (_, q) => (
                        <circle key={q} cx={col.x + 22 + q * 14} cy={chipY(r) + CHIP_H / 2} r={3.4} fill={col.color} opacity={0.8} />
                      ))}
                      <rect x={col.x + 116} y={chipY(r) + 17} width={120 - (m % 4) * 18} height={6} rx={3} fill={col.color} opacity={0.5} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </g>
      )}

      {/* ───── line 4–5: where it fits, where it breaks ───── */}
      {g(S.cardL) > 0.01 && line5Out < 0.999 && (() => {
        const u = smooth(g(S.cardL));
        const out = shift;
        return (
          <g opacity={u * (1 - out)} transform={`translate(${-out * 120},0)`}>
            <ProcedureCard id={ID} x={lerp(COLS[0].x, 90, u)} y={lerp(200, 150, u) + Math.sin(t * 1.1) * 3} s={lerp(0.7, 1, u)} w={420} h={290} slots={3} title="fits" rows={cardRows(true, [g(S.rowOrder), g(S.rowVerify)])} titleSize={32} />
          </g>
        );
      })()}
      {g(S.cardR) > 0.01 && line5Out < 0.999 && (() => {
        const u = smooth(g(S.cardR));
        const x = lerp(lerp(COLS[2].x - 140, 770, u), 70, shift);
        const sc = lerp(lerp(0.7, 1, u), 0.8, shift);
        return (
          <g opacity={u * (1 - line5Out)}>
            <ProcedureCard
              id={ID}
              x={x}
              y={lerp(200, 150, u) + Math.sin(t * 1.1 + 1) * 3}
              s={sc}
              w={420}
              h={290}
              slots={3}
              title="breaks"
              rows={cardRows(false, [1, 1], g(S.rowAssume))}
              crack={g(S.crack)}
              titleSize={32}
              rowSize={lerp(25, 26, shift)}
            />
          </g>
        );
      })()}
      {/* the mode that grows out of it, and its two bars */}
      {g(S.chip) > 0.01 && line5Out < 0.999 && (() => {
        const u = smooth(g(S.chip));
        const sb = smooth(g(S.skillBar));
        const rb = smooth(g(S.rawBar));
        const fe = g(S.fence);
        const BASE = 470;
        const PXP = 24.8; // px per percentage point
        const skTop = BASE - 10.0 * PXP * sb;
        const rwTop = BASE - 0.8 * PXP * rb;
        return (
          <g opacity={1 - line5Out}>
            <g opacity={u} transform={`translate(${(1 - u) * -200},${(1 - u) * 200})`}>
              <rect x={520} y={92} width={660} height={56} rx={28} fill={FAIL} fillOpacity={0.16} stroke={FAIL} strokeWidth={2.5} />
              <Label x={850} y={131} text="guidance misapplied or ignored" size={32} weight={750} anchor="middle" color={INK} />
              <Label x={540} y={186} text="share of each arm's cases" size={22} color={DIM} weight={500} />
            </g>
            <path d={`M590,${BASE} L970,${BASE}`} stroke={INK} strokeOpacity={0.5 * u} strokeWidth={2} />
            {sb > 0.01 && (
              <g>
                <rect x={840} y={skTop} width={100} height={BASE - skTop} rx={6} fill={CARD} />
                <rect x={846} y={skTop + 4} width={10} height={Math.max(0, BASE - skTop - 8)} rx={5} fill="#ffffff" opacity={0.18} />
                <Label x={975} y={262} text="skill runs" size={26} color={CARD_HI} o={span(sb, 0.4, 1)} />
                <Label x={975} y={312} text="10.0%" size={50} weight={800} o={span(sb, 0.6, 1)} />
              </g>
            )}
            {fe > 0.01 && (
              <g>
                <rect x={822} y={204} width={136} height={BASE - 204 + 14} rx={16} fill="none" stroke={FAIL} strokeWidth={3} strokeDasharray="10 8" pathLength={1} strokeDashoffset={0} opacity={fe} />
                <Label x={975} y={380} text="a boundary raw" size={26} color={DIM} weight={600} o={span(fe, 0.4, 1)} />
                <Label x={975} y={412} text="runs rarely have" size={26} color={DIM} weight={600} o={span(fe, 0.4, 1)} />
              </g>
            )}
            {rb > 0.01 && (
              <g>
                <rect x={620} y={rwTop} width={100} height={BASE - rwTop} rx={4} fill={RAW} />
                <Label x={670} y={398} text="raw runs" size={26} color="#b8c0cc" anchor="middle" o={span(rb, 0.4, 1)} />
                <Label x={670} y={440} text="0.8%" size={44} weight={800} anchor="middle" o={span(rb, 0.6, 1)} />
              </g>
            )}
          </g>
        );
      })()}

      {/* ───── line 6: retrace the evidence ───── */}
      {g(S.stops[0]) > 0.01 && (
        <Camera {...s.get(S.cam)}>
        <g opacity={1 - fold}>
          {S.stops.map((c, k) => {
            const u = smooth(g(c));
            if (u <= 0.01) return null;
            const x = lerp(STOP_X[k], 640, fold);
            const prev = k > 0 ? STOP_X[k - 1] : null;
            return (
              <g key={k}>
                {prev !== null && (
                  <path d={`M${lerp(prev, 640, fold) + 104},${STOP_Y} L${lerp(prev + 104, x - 104, u)},${STOP_Y}`} stroke={INK} strokeOpacity={0.5} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" />
                )}
                <g transform={`translate(${x},${STOP_Y}) scale(${lerp(0.6, 1.3, u) * (1 - fold * 0.5)})`} opacity={u}>
                  <circle cx={0} cy={0} r={78} fill="#ffffff" fillOpacity={0.035} stroke={INK} strokeOpacity={0.2} strokeWidth={2} />
                  {k === 0 &&
                    [0, 1, 2, 3, 4, 5].map((q) => {
                      const kinds = [ACTION, OBS, ACTION, AMBER, OBS, ACTION];
                      return <Seg key={q} cx={-52 + q * 17} cy={Math.sin(q * 1.7 + t * 2) * 9} len={4} th={9} ang={Math.sin(q * 2.1 + t * 1.5) * 25} color={kinds[q]} />;
                    })}
                  {k === 0 && <Stamp x={52} y={0} r={15} kind="pass" />}
                  {k === 1 && <ProcedureCard id={ID} x={-56} y={-61} s={0.32} title="" rows={[0, 1, 2, 3].map((q) => ({ label: '', u: 1, icon: (['steps', 'pre', 'fail', 'verify'] as const)[q] }))} rowTextO={0} />}
                  {k === 2 &&
                    MINI_POOL.map((p, q) =>
                      q === 4 ? <SkillDot key={q} id={ID} x={p.x} y={p.y} r={7} gold /> : <circle key={q} cx={p.x} cy={p.y} r={7} fill={`url(#${ID}-dot)`} />,
                    )}
                  {k === 3 && (
                    <g>
                      <path d="M0,-34 L-38,30 L38,30 Z" fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={3} />
                      <circle cx={0} cy={-34} r={14} fill={RAW} />
                      <circle cx={-38} cy={30} r={14} fill={WM} />
                      <circle cx={38} cy={30} r={14} fill={CARD_HI} />
                    </g>
                  )}
                </g>
                <g opacity={u * (1 - fold)}>
                  <Label x={STOP_X[k]} y={STOP_Y + 140} text={['trajectory', 'procedure card', 'retrieval test', 'paired audit'][k]} size={30} anchor="middle" weight={700} />
                  {k === 0 && <Label x={STOP_X[k]} y={STOP_Y + 172} text="= one agent run" size={24} anchor="middle" color={DIM} weight={500} />}
                </g>
              </g>
            );
          })}
        </g>
        </Camera>
      )}

      {/* ───── line 7: one card, fits and breaks ───── */}
      {fold > 0.01 && (() => {
        const W = lerp(160, 700, fold);
        const H = lerp(170, 350, fold);
        const x0 = 640 - W / 2;
        const y0 = lerp(STOP_Y - 85, 125, fold) + Math.sin(t * 1.1) * 3;
        const fi = smooth(g(S.fits));
        const br = smooth(g(S.brk));
        const HEAD = 62;
        const mid = 640;
        const bodyTop = y0 + HEAD;
        const crackPts = [
          [mid + 150, bodyTop],
          [mid + 122, bodyTop + 42],
          [mid + 178, bodyTop + 84],
          [mid + 132, bodyTop + 116],
          [mid + 156, bodyTop + 132],
        ];
        const crackD = crackPts
          .slice(0, 1 + Math.floor(br * (crackPts.length - 1) + 0.0001))
          .map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`)
          .join(' ');
        return (
          <g>
            <Label x={640} y={86} text="the procedure must fit the world" size={36} weight={800} anchor="middle" o={g(S.head)} />
            <rect x={x0 + 8} y={y0 + 12} width={W} height={H} rx={24} fill="#000" opacity={0.35} />
            <rect x={x0} y={y0} width={W} height={H} rx={24} fill={`url(#${ID}-cardbody)`} stroke="#ffffff" strokeOpacity={0.16} strokeWidth={2} />
            <path d={`M${x0},${y0 + HEAD} L${x0},${y0 + 24} A24,24 0 0 1 ${x0 + 24},${y0} L${x0 + W - 24},${y0} A24,24 0 0 1 ${x0 + W},${y0 + 24} L${x0 + W},${y0 + HEAD} Z`} fill={`url(#${ID}-cardhead)`} />
            <text x={x0 + 26} y={y0 + 42} fontSize={32} fontWeight={750} fontFamily={UI} fill="#fff" opacity={span(fold, 0.6, 1)}>
              skill card
            </text>
            {fold > 0.9 && (
              <g>
                <path d={`M${mid},${bodyTop + 14} L${mid},${y0 + H - 14}`} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={2} />
                {/* left half: it fits, the run steadies */}
                <rect x={x0 + 10} y={bodyTop + 8} width={W / 2 - 16} height={H - HEAD - 18} rx={16} fill={GREEN} opacity={0.12 * fi} />
                {[0, 1, 2, 3, 4].map((q) => (
                  <Seg key={q} cx={mid - 270 + q * 54} cy={bodyTop + 80} len={22} th={26} rx={7} color={fi > 0.01 ? ACTION : '#4a5468'} glow={fi * 0.5} />
                ))}
                <Label x={mid - 166} y={bodyTop + 170} text="fits:" size={36} weight={800} color={GREEN} anchor="middle" o={fi} />
                <Label x={mid - 166} y={bodyTop + 214} text="execution steadies" size={30} weight={700} anchor="middle" o={fi} />
                {/* right half: a brittle assumption, it breaks */}
                <rect x={mid + 6} y={bodyTop + 8} width={W / 2 - 16} height={H - HEAD - 18} rx={16} fill={FAIL} opacity={0.12 * br} />
                {[0, 1, 2, 3, 4].map((q) => {
                  const j = br * (q % 2 ? 1 : -1);
                  return (
                    <Seg
                      key={q}
                      cx={mid + 62 + q * 54 + j * 6}
                      cy={bodyTop + 80 + j * (10 + q * 4) + br * Math.sin(t * 3 + q) * 3}
                      len={22}
                      th={26}
                      rx={7}
                      ang={j * (12 + q * 6)}
                      color={br > 0.01 ? (q === 3 ? FAIL : ACTION) : '#4a5468'}
                    />
                  );
                })}
                {br > 0.01 && (
                  <g>
                    <path d={crackD} fill="none" stroke="#05070d" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
                    <path d={crackD} fill="none" stroke={FAIL} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                )}
                <Label x={mid + 166} y={bodyTop + 170} text="brittle assumption:" size={30} weight={800} color={FAIL} anchor="middle" o={br} />
                <Label x={mid + 166} y={bodyTop + 214} text="it breaks" size={34} weight={800} anchor="middle" o={br} />
              </g>
            )}
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
