// The Relay, chapter 3: the answer pane. Its title bar is the question sent; inside is what comes back — a flood of
// 140 events, then one count, a big approximate count, a merged sketch, search matches, a ranked list, two answers.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  Card,
  Check,
  Chip,
  Client,
  DIM,
  Door,
  ExampleTag,
  GREEN,
  Glow,
  INKD,
  Label,
  NO,
  ROSE,
  ROSE_LIT,
  SKY,
  SKY_LIT,
  SOFT,
  Strike,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'nips-the-relay-3';

// ── layout ─────────────────────────────────────────────────────────────────
type Rect = { x: number; y: number; w: number; h: number };
const PANE_BIG: Rect = { x: 330, y: 64, w: 690, h: 430 };
const PANE_SMALL: Rect = { x: 450, y: 168, w: 450, h: 230 };
const BAR_H = 50;
const CLIENT = { x: 120, y: 420 };
const RELAY = { x: 1168, b: 430, h: 230 };
const NOTE = { x: 70, y: 168, w: 220, h: 150 };

// the flood: 140 tiny events in a 14 × 10 grid
const N = 140;
const COLS = 14;
const ROWS = 10;
const GRID_X0 = PANE_BIG.x + 44;
const GRID_DX = (PANE_BIG.w - 88) / (COLS - 1);
const GRID_Y0 = PANE_BIG.y + BAR_H + 34;
const GRID_DY = (PANE_BIG.h - BAR_H - 66) / (ROWS - 1);
const rnd = mulberry32(45);
const DOTS = Array.from({ length: N }, (_, i) => ({
  gx: GRID_X0 + (i % COLS) * GRID_DX,
  gy: GRID_Y0 + Math.floor(i / COLS) * GRID_DY,
  delay: rnd(),
  tilt: (rnd() - 0.5) * 40,
}));
// the heap they are thrown on: rows from the bottom
const HEAP_ROWS = [26, 24, 22, 20, 18, 14, 10, 6];
const HEAP: { x: number; y: number }[] = [];
HEAP_ROWS.forEach((n, r) => {
  for (let k = 0; k < n; k++) HEAP.push({ x: PANE_BIG.x + PANE_BIG.w / 2 + (k - (n - 1) / 2) * 23, y: PANE_BIG.y + PANE_BIG.h - 24 - r * 15 });
});

// three relays, two sketches of 256 registers (made-up)
const RELAYS = [
  { name: 'A', count: 2044, x: PANE_BIG.x + 120 },
  { name: 'B', count: 1567, x: PANE_BIG.x + 345 },
  { name: 'C', count: 901, x: PANE_BIG.x + 570 },
];
const SUM = RELAYS.reduce((a, r) => a + r.count, 0); // 4512
const MERGED = 3802;
const hrand = mulberry32(256);
const reg = () => Math.min(7, Math.floor(-Math.log2(1 - hrand() * 0.995)));
const SK_B = Array.from({ length: 256 }, reg);
const SK_C = Array.from({ length: 256 }, reg);
const SK_M = SK_B.map((v, i) => Math.max(v, SK_C[i]));

// search: a field of events, four of which match
const FIELD = Array.from({ length: 24 }, (_, i) => ({ c: i % 6, r: Math.floor(i / 6) }));
const MATCHES = [7, 2, 16, 21]; // which field cards match, in rank order
const RESULTS = [
  { t: 'the best nostr apps, ranked', s: 0.97 },
  { t: 'apps I actually use on nostr', s: 0.81 },
  { t: 'best clients? depends on the phone', s: 0.64 },
  { t: 'gm — new app day', s: 0.22 },
];
// two relays' lists for the extensions: language badges
const LANGS = ['en', 'de', 'en', 'es'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const pane = tl.channel<Rect>('pane', { ...PANE_BIG });
  const question = tl.channel('question', 0);
  const noteOut = tl.channel('noteOut', 0);
  const pour = tl.channel('pour', 0);
  const scan = tl.channel('scan', 0);
  const toss = tl.channel('toss', 0);
  const badge = tl.channel('badge', 0);
  const badgeOut = tl.channel('badgeOut', 0);
  const nip50Out = tl.channel('nip50Out', 0);
  const same = tl.channel('same', 0);
  const sameOut = tl.channel('sameOut', 0);
  const reply = tl.channel('reply', 0);
  const collapse = tl.channel('collapse', 0);
  const big = tl.channel('big', 0);
  const approx = tl.channel('approx', 0);
  const settle = tl.channel('settle', 0);
  const optional = tl.channel('optional', 0);
  const countOut = tl.channel('countOut', 0);
  const hll = tl.channel('hll', 0);
  const sketch = tl.channel('sketch', 0);
  const merge = tl.channel('merge', 0);
  const result = tl.channel('result', 0);
  const hllOut = tl.channel('hllOut', 0);
  const relayAway = tl.channel('relayAway', 0);
  const nip50 = tl.channel('nip50', 0);
  const field = tl.channel('field', 0);
  const match = tl.channel('match', 0);
  const lens = tl.channel('lens', 0);
  const rank = tl.channel('rank', 0);
  const notTime = tl.channel('notTime', 0);
  const cut = tl.channel('cut', 0);
  const drop = tl.channel('drop', 0);
  const best = tl.channel('best', 0);
  const rankOut = tl.channel('rankOut', 0);
  const ext1 = tl.channel('ext1', 0);
  const ext2 = tl.channel('ext2', 0);
  const cols = tl.channel('cols', 0);
  const applies = tl.channel('applies', 0);
  const ignores = tl.channel('ignores', 0);
  const fine = tl.channel('fine', 0);
  const extOut = tl.channel('extOut', 0);
  const verb = tl.channel('verb', 0);
  const word = tl.channel('word', 0);
  const answer = tl.channel('answer', 0);
  const raw = tl.channel('raw', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // 0 · how many reacted? subscribe, and the relay pours every event
  tl.tween(question, 1, { at: voice.on(0, 'How many') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(pour, 1, { at: voice.on(0, 'pour'), dur: 3.4, ease: ease.linear });

  // 1 · 140 downloaded, parsed, thrown away — to learn 140. NIP-45: COUNT
  tl.tween(scan, 1, { at: voice.on(1, 'hundred forty') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(toss, 1, { at: voice.on(1, 'thrown away'), dur: 1.1, ease: ease.move });
  tl.tween(badge, 1, { at: voice.on(1, 'forty-fifth'), dur: 0.6, ease: ease.pop });

  // 2 · COUNT takes the same filters; one small object; the downpour collapses
  tl.tween(badgeOut, 1, { at: voice.on(2, 'same filters'), dur: 0.5, ease: ease.move });
  tl.tween(same, 1, { at: voice.on(2, 'same filters'), dur: 0.6, ease: ease.enter });
  tl.tween(reply, 1, { at: voice.on(2, 'one small object') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sameOut, 1, { at: voice.on(2, 'flood'), dur: 0.5, ease: ease.move });
  tl.tween(collapse, 1, { at: voice.on(2, 'collapses') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(pane, { ...PANE_SMALL }, { at: voice.on(2, 'collapses') + 0.2, dur: 0.9, ease: ease.move });

  // 3 · big numbers: approximate: true; ninety-three million
  tl.tween(noteOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(big, 1, { at: voice.on(3, 'big numbers'), dur: 1.0, ease: ease.move });
  tl.tween(pane, { ...PANE_BIG }, { at: voice.on(3, 'big numbers'), dur: 1.0, ease: ease.move });
  tl.tween(approx, 1, { at: voice.on(3, 'approximate') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(settle, 1, { at: voice.on(3, 'ninety-three') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(optional, 1, { at: voice.on(3, 'may be') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 · sketches: B and C send 256 registers, merged by max; sum vs merged
  tl.tween(countOut, 1, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(relayAway, 1, { at: voice.at(4), dur: 0.6, ease: ease.move });
  tl.tween(hll, 1, { at: voice.on(4, 'across relays'), dur: 0.9, ease: ease.move });
  tl.tween(sketch, 1, { at: voice.on(4, 'small sketch'), dur: 0.9, ease: ease.move });
  tl.tween(merge, 1, { at: voice.on(4, 'merge') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(result, 1, { at: voice.on(4, 'without'), dur: 0.8, ease: ease.move });

  // 5 · NIP-50: search, matched against content: a search engine
  tl.tween(hllOut, 1, { at: voice.at(5) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(relayAway, 0, { at: voice.at(5) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(nip50, 1, { at: voice.on(5, 'fiftieth'), dur: 0.6, ease: ease.pop });
  tl.tween(field, 1, { at: voice.on(5, 'teaches'), dur: 1.2, ease: ease.move });
  tl.tween(match, 1, { at: voice.on(5, 'matched'), dur: 0.8, ease: ease.move });
  tl.tween(lens, 1, { at: voice.on(5, 'search engine') - 0.05, dur: 0.7, ease: ease.move });

  // 6 · ranked by relevance, not time; limit applied after scoring
  tl.tween(nip50Out, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(rank, 1, { at: voice.on(6, 'ranked') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(notTime, 1, { at: voice.on(6, 'not by time') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(cut, 1, { at: voice.on(6, 'the limit'), dur: 0.7, ease: ease.draw });
  tl.tween(drop, 1, { at: voice.on(6, 'after scoring'), dur: 0.9, ease: ease.move });
  tl.tween(best, 1, { at: voice.on(6, 'best matches'), dur: 0.6, ease: ease.enter });

  // 7 · key:value extensions; one relay applies, the other ignores; nothing breaks
  tl.tween(rankOut, 1, { at: voice.at(7) + 0.9, dur: 0.6, ease: ease.move });
  tl.tween(ext1, 1, { at: voice.on(7, 'key colon value') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(ext2, 1, { at: voice.on(7, 'spam'), dur: 0.6, ease: ease.pop });
  tl.tween(cols, 1, { at: voice.on(7, 'Relays that understand') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(applies, 1, { at: voice.on(7, 'apply'), dur: 0.9, ease: ease.move });
  tl.tween(ignores, 1, { at: voice.on(7, 'ignore'), dur: 0.7, ease: ease.move });
  tl.tween(fine, 1, { at: voice.on(7, 'Nothing breaks'), dur: 0.5, ease: ease.pop });

  // 8 · one verb, one filter word: the answer, not the raw material
  tl.tween(extOut, 1, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(verb, 1, { at: voice.on(8, 'small verb') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(word, 1, { at: voice.on(8, 'filter word') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(answer, 1, { at: voice.on(8, 'the answer'), dur: 0.6, ease: ease.enter });
  tl.tween(raw, 1, { at: voice.on(8, 'raw material') - 0.05, dur: 0.6, ease: ease.move });

  return {
    tl, cam, life, intro, pane, question, noteOut, pour, scan, toss, badge, badgeOut, nip50Out, same, sameOut, reply, collapse, big, approx,
    settle, optional, countOut, hll, sketch, merge, result, hllOut, relayAway, nip50, field, match, lens, rank, notTime,
    cut, drop, best, rankOut, ext1, ext2, cols, applies, ignores, fine, extOut, verb, word, answer, raw,
  };
}
const scene = buildScene();

const T = {
  sub: voice.on(0, 'subscribe'),
  count: voice.at(2),
  search: voice.on(5, 'search'),
  final: voice.at(8),
  hll: voice.at(4),
};

/** the title bar: the question this pane is the answer to */
function titleAt(t: number): { text: string; op: number }[] {
  const seg = (text: string, a: number, b: number) => ({ text, op: clamp01((t - a) / 0.4) * (1 - clamp01((t - b) / 0.4)) });
  return [
    seg('["REQ", "sub", {…}]', T.sub - 0.1, T.count - 0.2),
    seg('["COUNT", "howmany", {…}]', T.count, T.search - 0.6),
    seg('{"search": "best nostr apps"}', T.search - 0.1, T.final - 0.3),
  ];
}

function Paper({ x, y, w = 26, h = 18, rot = 0, color, opacity = 1 }: { x: number; y: number; w?: number; h?: number; rot?: number; color: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={color} />
      <rect x={-w / 2 + 4} y={-h / 2 + 5} width={w * 0.6} height={2.5} rx={1} fill="#000" opacity={0.3} />
      <rect x={-w / 2 + 4} y={-h / 2 + 10} width={w * 0.4} height={2.5} rx={1} fill="#000" opacity={0.3} />
    </g>
  );
}

function Strip({ x, y, w, h, vals, color, opacity = 1 }: { x: number; y: number; w: number; h: number; vals: number[]; color: string; opacity?: number }) {
  if (opacity <= 0.004) return null;
  const cw = w / vals.length;
  return (
    <g opacity={opacity}>
      <rect x={x - 3} y={y - h - 3} width={w + 6} height={h + 6} rx={4} fill="#0b0f18" stroke={color} strokeWidth={1.5} />
      <path
        d={vals.map((v, i) => `M${(x + i * cw + cw / 2).toFixed(1)} ${y} v${(-(v + 1) / 8) * h}`).join(' ')}
        stroke={color}
        strokeWidth={Math.max(1, cw * 0.8)}
        fill="none"
      />
    </g>
  );
}


export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (c) => s.get(c);
  const t = g(scene.life) * voice.duration;
  const intro = g(scene.intro);
  const P = g(scene.pane);
  const question = g(scene.question);
  const noteOp = intro * (1 - g(scene.noteOut));
  const pour = g(scene.pour);
  const scan = g(scene.scan);
  const toss = g(scene.toss);
  const badge = g(scene.badge) * (1 - g(scene.badgeOut));
  const same = g(scene.same) * (1 - g(scene.sameOut));
  const reply = g(scene.reply);
  const collapse = g(scene.collapse);
  const bigU = g(scene.big);
  const approx = g(scene.approx);
  const settle = g(scene.settle);
  const optional = g(scene.optional);
  const countOut = g(scene.countOut);
  const hll = g(scene.hll) * (1 - g(scene.hllOut));
  const sketch = g(scene.sketch);
  const merge = g(scene.merge);
  const result = g(scene.result);
  const relayOp = intro * (1 - g(scene.relayAway));
  const nip50 = g(scene.nip50) * (1 - g(scene.nip50Out));
  const field = g(scene.field);
  const match = g(scene.match);
  const lens = g(scene.lens);
  const rank = g(scene.rank);
  const notTime = g(scene.notTime) * (1 - g(scene.rankOut));
  const cut = g(scene.cut);
  const drop = g(scene.drop);
  const best = g(scene.best);
  const rankOut = g(scene.rankOut);
  const ext1 = g(scene.ext1) * (1 - g(scene.extOut));
  const ext2 = g(scene.ext2) * (1 - g(scene.extOut));
  const cols = g(scene.cols) * (1 - g(scene.extOut));
  const applies = g(scene.applies);
  const ignores = g(scene.ignores);
  const fine = g(scene.fine);
  const verb = g(scene.verb);
  const word = g(scene.word);
  const answer = g(scene.answer);
  const raw = g(scene.raw);

  const cx = P.x + P.w / 2;
  const inTop = P.y + BAR_H;
  const titles = titleAt(t);

  // count card: arrives small, takes the heap, grows big, leaves
  const cardOp = clamp01(reply * 2) * (1 - countOut);
  const smallC = { w: 330, h: 118 };
  const bigC = { w: 600, h: 340 };
  const cw = lerp(smallC.w, bigC.w, smooth(bigU));
  const ch = lerp(smallC.h, bigC.h, smooth(bigU));
  const ccx = lerp(RELAY.x - 40, cx, smooth(reply));
  const ccy = lerp(RELAY.b - RELAY.h / 2, lerp(PANE_SMALL.y + BAR_H + (PANE_SMALL.h - BAR_H) / 2, PANE_BIG.y + BAR_H + (PANE_BIG.h - BAR_H) / 2, smooth(bigU)), smooth(reply));
  // the count shown: 140, then a blur of digits, then 93412452
  const BIG = '93412452';
  const countText = '140';
  const numSize = 116;
  const digitW = numSize * 0.6;

  // the big "140 events" label of the flood
  const bigLabelOp = clamp01(scan * 3) * (1 - clamp01(reply * 2));
  const counted = Math.min(140, Math.round(scan * 140));

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />
      <g opacity={intro}>
        {/* client, relay */}
        <Client uid={UID} x={CLIENT.x} y={CLIENT.y + Math.sin(t * 1.2) * 2} />
        <g opacity={relayOp}>
          <Door uid={UID} x={RELAY.x} bottom={RELAY.b} h={RELAY.h} sign="relay" swing={Math.sin(t * 1.1) * 0.03} open={0.15 + 0.35 * bump(pour)} glow={0.45 + 0.1 * Math.sin(t)} />
        </g>

        {/* the note and the question */}
        {noteOp > 0.004 && (
          <g opacity={noteOp}>
            <Card uid={UID} x={NOTE.x} y={NOTE.y} w={NOTE.w} h={NOTE.h}>
              <text x={NOTE.x + 18} y={NOTE.y + 44} fontFamily={ui} fontWeight={700} fontSize={24} fill={INKD}>
                a note
              </text>
              <rect x={NOTE.x + 18} y={NOTE.y + 62} width={170} height={8} rx={3} fill="#9ca3af" />
              <rect x={NOTE.x + 18} y={NOTE.y + 80} width={120} height={8} rx={3} fill="#9ca3af" />
              <path d={`M ${NOTE.x + 34} ${NOTE.y + 126} l -12 -12 a 7 7 0 0 1 12 -9 a 7 7 0 0 1 12 9 z`} fill={ROSE} />
              <text x={NOTE.x + 56} y={NOTE.y + 126} fontFamily={ui} fontWeight={800} fontSize={24} fill={INKD}>
                ?
              </text>
            </Card>
            <ExampleTag x={NOTE.x + NOTE.w / 2} y={NOTE.y + NOTE.h + 30} text="a made-up note" />
            <Label x={NOTE.x + NOTE.w / 2} y={NOTE.y - 62} text="How many" size={34} color={SOFT} weight={800} opacity={question} />
            <Label x={NOTE.x + NOTE.w / 2} y={NOTE.y - 22} text="reacted?" size={34} color={SOFT} weight={800} opacity={question} />
          </g>
        )}
      </g>

      {/* the pane */}
      <g opacity={intro}>
        <Glow uid={UID} x={cx} y={P.y + P.h / 2} r={Math.max(P.w, P.h) * 0.62} tone="sky" opacity={0.28} />
        <rect x={P.x} y={P.y} width={P.w} height={P.h} rx={18} fill="#0b1220" stroke={mix(SKY, '#ffffff', 0.15)} strokeWidth={2.5} />
        <rect x={P.x} y={P.y} width={P.w} height={BAR_H} rx={18} fill="#13233a" />
        <rect x={P.x} y={P.y + BAR_H - 18} width={P.w} height={18} fill="#13233a" />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={P.x + 24 + k * 20} cy={P.y + BAR_H / 2} r={6} fill={k === 0 ? '#475569' : '#334155'} />
        ))}
        {titles.map((ti, k) =>
          ti.op > 0.004 ? (
            <text key={k} x={P.x + 92} y={P.y + BAR_H / 2 + 9} fontFamily={mono} fontWeight={700} fontSize={P.w < 520 ? 21 : 25} fill={SKY_LIT} opacity={ti.op}>
              {ti.text}
            </text>
          ) : null,
        )}
        {/* the filter is the same */}
        {same > 0.004 && (
          <g opacity={same}>
            <rect x={P.x + 92 + 20 * 0.6 * 25 - 6} y={P.y + 8} width={5 * 0.6 * 25 + 12} height={BAR_H - 16} rx={8} fill="none" stroke={SKY} strokeWidth={2.5} />
            <Label x={P.x + 92 + 22.5 * 0.6 * 25} y={P.y + BAR_H + 40} text="filter = which events to count" size={26} color={SKY_LIT} weight={600} />
          </g>
        )}
        {badge > 0.004 && <Chip x={P.x + P.w - 150} y={P.y} text="NIP-45 · COUNT" color={ROSE} size={24} opacity={badge} filled />}
        {nip50 > 0.004 && <Chip x={P.x + P.w - 120} y={P.y} text="NIP-50 · search" color={ROSE} size={24} opacity={nip50} filled />}
      </g>

      {/* the flood: events fly from the relay into the grid, are counted, thrown on a heap, collapse */}
      {pour > 0 && collapse < 1 && (
        <g>
          {DOTS.map((d, i) => {
            const start = (i / N) * 0.75 + d.delay * 0.12;
            const u = clamp01((pour - start) / 0.18);
            if (u <= 0) return null;
            const fromX = RELAY.x - 40;
            const fromY = RELAY.b - RELAY.h * 0.45;
            const gu = smooth(u);
            let x = lerp(fromX, d.gx, gu);
            let y = lerp(fromY, d.gy, gu) - bump(u) * 60;
            const tu = smooth(clamp01((toss - (i % 14) * 0.02) / 0.75));
            const h = HEAP[i];
            x = lerp(x, h.x, tu);
            y = lerp(y, h.y, tu);
            const cu = smooth(clamp01((collapse - (1 - i / N) * 0.3) / 0.7));
            x = lerp(x, cx, cu);
            y = lerp(y, ccy, cu);
            const lit = scan > 0 && i < counted ? 1 : 0;
            const color = tu > 0.5 ? '#64748b' : lit ? '#ffffff' : '#e2e8f0';
            return <Paper key={i} x={x} y={y} rot={d.tilt * tu} color={color} w={lerp(26, 20, tu)} h={lerp(18, 14, tu)} opacity={1 - cu} />;
          })}
        </g>
      )}
      {bigLabelOp > 0.004 && (
        <g opacity={bigLabelOp}>
          <rect x={cx - 170} y={inTop + 60} width={340} height={150} rx={20} fill="#0b1220" opacity={0.86 * (1 - toss) + 0.0} />
          <Label x={cx} y={inTop + 170} text={String(counted)} size={120} color="#ffffff" weight={800} halo={false} />
          <Label x={cx} y={inTop + 214} text="events" size={30} color={SOFT} weight={600} opacity={clamp01(scan * 4 - 3)} />
          <Label x={P.x + P.w - 24} y={P.y + P.h - 150} text="thrown away" size={26} color={DIM} anchor="end" weight={600} opacity={clamp01(toss * 2 - 1)} />
        </g>
      )}

      {/* the count object */}
      {cardOp > 0.004 && (
        <g opacity={cardOp}>
          <Card uid={UID} x={ccx - cw / 2} y={ccy - ch / 2} w={cw} h={ch} tone="rose">
            {bigU < 0.3 ? (
              <text x={ccx} y={ccy + 15} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={42} fill={ROSE_LIT} opacity={1 - bigU * 3}>
                {'{"count": '}
                <tspan fill="#ffffff">{countText}</tspan>
                {'}'}
              </text>
            ) : (
              <g opacity={clamp01(bigU * 3 - 0.9)}>
                <text x={ccx} y={ccy - 70} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={28} fill={ROSE_LIT}>
                  "count"
                </text>
                {BIG.split('').map((dg, i) => {
                  const x = ccx + (i - 3.5) * digitW;
                  const on = clamp01(settle * 12 - i * 1.1);
                  const shimmer = 0.35 + 0.25 * Math.sin(t * 6 + i * 0.9);
                  return (
                    <g key={i}>
                      <rect x={x - digitW * 0.42} y={ccy - 52} width={digitW * 0.84} height={96} rx={8} fill="#fda4af" opacity={shimmer * (1 - on) * 0.5} />
                      <text x={x} y={ccy + 32 + (1 - smooth(on)) * 30} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={numSize} fill="#ffffff" opacity={on}>
                        {dg}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </Card>
          {approx > 0.004 && (
            <g opacity={approx} transform={`translate(${(1 - smooth(approx)) * 40},0)`}>
              <rect x={ccx - 190} y={ccy + 70} width={380} height={52} rx={26} fill="#3b1220" stroke={ROSE} strokeWidth={2.5} />
              <text x={ccx} y={ccy + 106} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={28} fill={ROSE_LIT}>
                "approximate": true
              </text>
            </g>
          )}
          <Label x={ccx} y={ccy + 154} text="optional: a relay may add it" size={26} color={SOFT} weight={600} opacity={optional} />
        </g>
      )}

      {/* sketches across relays */}
      {hll > 0.004 && (
        <g opacity={hll}>
          {RELAYS.map((r, i) => {
            const u = clamp01(g(scene.hll) * 2.2 - i * 0.5);
            return (
              <g key={r.name} opacity={u} transform={`translate(0,${(1 - smooth(u)) * -20})`}>
                <Door uid={UID} x={r.x} bottom={inTop + 122} h={100} sign={r.name} glow={0.3} swing={Math.sin(t + i) * 0.03} />
                <Label x={r.x + 50} y={inTop + 86} text={String(r.count)} size={34} color={SOFT} anchor="start" weight={800} />
              </g>
            );
          })}
          {/* A has no sketch */}
          <Label x={RELAYS[0].x} y={inTop + 168} text="no sketch:" size={24} color={DIM} weight={600} opacity={sketch} />
          <Label x={RELAYS[0].x} y={inTop + 196} text="client counts it" size={24} color={DIM} weight={600} opacity={sketch} />
          {/* B and C send 256 registers each, then merge by the larger value */}
          {[SK_B, SK_C].map((vals, k) => {
            const r = RELAYS[k + 1];
            const sw = 210;
            const mu = smooth(merge);
            const x = lerp(r.x - sw / 2, cx - 110, mu);
            const y = lerp(inTop + 196, inTop + 236, mu);
            const w = lerp(sw, 320, mu);
            return <Strip key={k} x={x} y={y} w={w} h={44} vals={vals} color={k === 0 ? SKY : '#a78bfa'} opacity={clamp01(sketch * 2) * (1 - clamp01(merge * 2 - 1))} />;
          })}
          <Strip x={cx - 110} y={inTop + 236} w={320} h={44} vals={SK_M} color={SOFT} opacity={clamp01(merge * 2 - 1)} />
          <Label x={(RELAYS[1].x + RELAYS[2].x) / 2} y={inTop + 228} text="256 cells each" size={22} color={DIM} weight={500} opacity={clamp01(sketch * 2) * (1 - merge)} />
          <Label x={cx + 50} y={inTop + 266} text="max per cell" size={22} color={DIM} weight={500} opacity={clamp01(merge * 2 - 1)} />
          {/* results */}
          {result > 0.004 && (
            <g opacity={result}>
              <text x={P.x + 40} y={inTop + 306} fontFamily={mono} fontWeight={700} fontSize={26} fill={DIM}>
                {`${RELAYS[0].count} + ${RELAYS[1].count} + ${RELAYS[2].count} = ${SUM}`}
              </text>
              <Strike x1={P.x + 36} x2={P.x + 44 + 24 * 0.6 * 26} y={inTop + 297} p={clamp01(result * 2 - 0.4)} color={NO} width={4} />
              <Label x={P.x + 470} y={inTop + 306} text="double-counts" size={26} color={NO} anchor="start" weight={700} />
              <Label x={cx} y={inTop + 360} text={`merged ≈ ${MERGED}`} size={48} color={GREEN} weight={800} />
            </g>
          )}
          <ExampleTag x={P.x + P.w - 24} y={P.y + BAR_H / 2 + 8} text="made-up numbers" anchor="end" />
        </g>
      )}

      {/* search: a field of events; four match; a lens settles */}
      {field > 0.004 && rank < 1 && (
        <g opacity={1 - clamp01(rank * 1.5)}>
          {FIELD.map((f, i) => {
            const u = clamp01(field * 1.6 - (f.c + f.r) * 0.08);
            const x = P.x + 40 + f.c * 104;
            const y = inTop + 62 + f.r * 78;
            const mi = MATCHES.indexOf(i);
            const isMatch = mi >= 0;
            const glow = isMatch ? match : 0;
            return (
              <g key={i} opacity={u * (isMatch ? 1 : 1 - 0.6 * match)}>
                {glow > 0.01 && <rect x={x - 6} y={y - 6} width={102} height={64} rx={10} fill={ROSE} opacity={0.25 * glow} />}
                <rect x={x} y={y} width={90} height={52} rx={7} fill={isMatch ? mix('#e2e8f0', '#fff1f2', glow) : '#cbd5e1'} />
                <rect x={x + 8} y={y + 14} width={60} height={6} rx={2} fill={isMatch && glow > 0.3 ? ROSE : '#64748b'} />
                <rect x={x + 8} y={y + 30} width={44} height={6} rx={2} fill="#64748b" />
              </g>
            );
          })}
          <Label x={P.x + 40} y={inTop + 38} text="content matches" size={26} color={ROSE_LIT} anchor="start" weight={700} opacity={match} />
        </g>
      )}
      {lens > 0.004 && (
        <g opacity={lens * (1 - clamp01(g(scene.extOut) * 2))}>
          <circle cx={P.x + P.w} cy={P.y + P.h} r={lerp(80, 46, smooth(lens))} fill="none" stroke={SOFT} strokeWidth={8} opacity={0.9} />
          <line x1={P.x + P.w + 34} y1={P.y + P.h + 34} x2={P.x + P.w + 70} y2={P.y + P.h + 70} stroke={SOFT} strokeWidth={12} strokeLinecap="round" opacity={0.9} />
        </g>
      )}

      {/* ranked by relevance */}
      {rank > 0.004 && rankOut < 1 && (
        <g opacity={1 - rankOut}>
          <Label x={P.x + 40} y={inTop + 48} text="relevance, not time" size={28} color={ROSE_LIT} anchor="start" weight={700} opacity={clamp01(rank * 2 - 1)} />
          {RESULTS.map((r, i) => {
            const f = FIELD[MATCHES[i]];
            const fx = P.x + 40 + f.c * 104 + 45;
            const fy = inTop + 62 + f.r * 78 + 26;
            const ru = smooth(clamp01(rank * 1.4 - i * 0.12));
            const ry = inTop + 104 + i * 70 + (i === 3 ? smooth(drop) * 50 : 0);
            const x = lerp(fx, P.x + 40, ru);
            const y = lerp(fy, ry, ru);
            const out = i === 3 ? drop : 0;
            const kept = i < 3 ? best : 0;
            return (
              <g key={i} opacity={clamp01(ru * 2) * (1 - clamp01(out * 2 - 0.6))}>
                {kept > 0.01 && <rect x={P.x + 26} y={ry - 32} width={P.w - 52} height={60} rx={10} fill={GREEN} opacity={0.12 * kept} />}
                <text x={x} y={y} fontFamily={mono} fontWeight={800} fontSize={30} fill={i === 3 ? DIM : '#ffffff'}>
                  {r.s.toFixed(2)}
                </text>
                <text x={x + 100} y={y - 4} fontFamily={ui} fontWeight={600} fontSize={25} fill={SOFT} opacity={ru}>
                  {r.t}
                </text>
                <rect x={x + 100} y={y + 8} width={440 * r.s * ru} height={8} rx={4} fill={i === 3 ? '#64748b' : ROSE} />
              </g>
            );
          })}
          {/* the cut after scoring */}
          {cut > 0.004 && (
            <g>
              <line x1={P.x + 24} y1={inTop + 104 + 2 * 70 + 38} x2={lerp(P.x + 24, P.x + P.w - 24, cut)} y2={inTop + 104 + 2 * 70 + 38} stroke={ROSE} strokeWidth={3} strokeDasharray="10 7" />
              <Label x={P.x + P.w - 30} y={inTop + 104 + 2 * 70 + 68} text="limit 3 cuts after scoring" size={24} color={ROSE_LIT} anchor="end" weight={600} opacity={cut} />
            </g>
          )}
          <ExampleTag x={P.x + P.w - 30} y={inTop + 48} text="made-up results" anchor="end" opacity={clamp01(rank * 2 - 1)} />
        </g>
      )}
      {/* newest first, struck out */}
      {notTime > 0.004 && (
        <g opacity={notTime}>
          <line x1={210} y1={inTop + 90} x2={210} y2={inTop + 280} stroke={DIM} strokeWidth={4} />
          <polygon points={`200,${inTop + 276} 220,${inTop + 276} 210,${inTop + 296}`} fill={DIM} />
          <Label x={210} y={inTop + 70} text="newest first" size={26} color={DIM} weight={700} />
          <Strike x1={130} x2={290} y={inTop + 62} p={clamp01(notTime * 2 - 0.6)} color={NO} width={5} />
        </g>
      )}

      {/* extensions: key:value chips; one relay applies, the other ignores */}
      {(ext1 > 0.004 || cols > 0.004) && (
        <g>
          <Chip x={P.x + 130} y={inTop + 36} text="language:en" color={SKY} size={22} opacity={ext1} />
          <Chip x={P.x + 320} y={inTop + 36} text="include:spam" color={SKY} size={22} opacity={ext2} />
          {cols > 0.004 &&
            [0, 1].map((k) => {
              const x0 = P.x + 40 + k * (P.w / 2);
              const colW = P.w / 2 - 70;
              const head = k === 0 ? 'relay 1 applies' : 'relay 2 ignores';
              const headOp = k === 0 ? applies : ignores;
              const isApply = k === 0;
              return (
                <g key={k} opacity={cols}>
                  <Door uid={UID} x={x0 + 26} bottom={inTop + 150} h={78} glow={0.2} sign={String(k + 1)} />
                  <Label x={x0 + 70} y={inTop + 126} text={`relay ${k + 1}`} size={26} color={SOFT} anchor="start" weight={700} />
                  <Label x={x0 + 160} y={inTop + 126} text={head.split(' ')[2]} size={26} color={isApply ? SKY_LIT : DIM} anchor="start" weight={700} opacity={clamp01(headOp * 2)} />
                  {/* the chips this relay sees: greyed if ignored */}
                  {LANGS.map((lang, i) => {
                    const drops = isApply && lang !== 'en';
                    const du = drops ? smooth(applies) : 0;
                    // kept rows close up in relay 1
                    const keptIndex = isApply ? LANGS.slice(0, i).filter((l) => l === 'en').length : i;
                    const yy = inTop + 192 + lerp(i, isApply && !drops ? keptIndex : i, smooth(applies) * (isApply ? 1 : 0)) * 50 + du * 30;
                    return (
                      <g key={i} opacity={1 - du}>
                        <rect x={x0} y={yy - 16} width={colW - 64} height={30} rx={6} fill="#1e293b" />
                        <rect x={x0 + 10} y={yy - 5} width={(colW - 110) * (1 - i * 0.12)} height={8} rx={3} fill="#94a3b8" />
                        <Chip x={x0 + colW - 30} y={yy - 1} text={lang} color={lang === 'en' ? SKY : '#a78bfa'} size={20} padX={9} />
                      </g>
                    );
                  })}
                  {!isApply && <Check x={x0 + 290} y={inTop + 116} s={16} p={fine} />}
                </g>
              );
            })}
          <ExampleTag x={P.x + P.w - 30} y={inTop + 36} text="made-up lists" anchor="end" opacity={cols} />
        </g>
      )}

      {/* the end: two small answers, and the raw material behind */}
      {(verb > 0.004 || word > 0.004) && (
        <g>
          {raw > 0.004 &&
            HEAP.map((h, i) => (
              <Paper
                key={i}
                x={cx + (h.x - cx) * 0.72}
                y={PANE_BIG.y + PANE_BIG.h - 22 - (PANE_BIG.y + PANE_BIG.h - 24 - h.y) * 0.72 + (1 - smooth(raw)) * 30}
                rot={DOTS[i].tilt}
                color="#64748b"
                w={16}
                h={11}
                opacity={clamp01(raw * 2 - (i % 7) * 0.08)}
              />
            ))}
          <g opacity={verb} transform={`translate(0,${(1 - smooth(verb)) * 20})`}>
            <Label x={cx - 165} y={inTop + 62} text="COUNT: a verb" size={30} color={SOFT} weight={700} />
            <Card uid={UID} x={cx - 305} y={inTop + 88} w={280} h={110} tone="rose">
              <text x={cx - 165} y={inTop + 154} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={32} fill={ROSE_LIT}>
                {'{"count": '}
                <tspan fill="#ffffff">140</tspan>
                {'}'}
              </text>
            </Card>
          </g>
          <g opacity={word} transform={`translate(0,${(1 - smooth(word)) * 20})`}>
            <Label x={cx + 165} y={inTop + 62} text="search: a filter word" size={30} color={SOFT} weight={700} />
            <Card uid={UID} x={cx + 15} y={inTop + 88} w={300} h={110}>
              <text x={cx + 35} y={inTop + 130} fontFamily={mono} fontWeight={800} fontSize={26} fill={INKD}>
                0.97
              </text>
              <text x={cx + 35} y={inTop + 166} fontFamily={ui} fontWeight={600} fontSize={21} fill={INKD}>
                the best nostr apps, ranked
              </text>
            </Card>
          </g>
          <Label x={cx} y={inTop + 244} text="the answer, not the raw material" size={30} color={GREEN} weight={700} opacity={answer} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
