// Sealed and Wrapped, chapter 1: one big kind-4 event card; its letter is locked green, but its envelope (from, to,
// when) stays readable, a grey lens reads it, envelopes add up to a social graph, and the card splits in two.
import { Player, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ALICE,
  BOB,
  CH,
  CastDefs,
  DIM,
  EventCard,
  GREEN,
  Halo,
  INK,
  KeyBlock,
  Label,
  Lens,
  Lock,
  MONO,
  Mono,
  Person,
  RED,
  Tick,
  UI,
  VIOLET,
  clamp,
  glyphs,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import type { CardRow } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-sealed-and-wrapped-1';

// ───────────── the card (local coordinates; placed with a transform) ─────────────
const CW = 700;
const ENV_W = 540;
const HEAD = 64;
const ROW_H = 56;
const FS = 28;
const LABEL_W = 200;
const CHW = FS * CH;
const rowLocal = (slot: number) => HEAD + ROW_H / 2 + slot * ROW_H;
const cardH = (slots: number) => HEAD + slots * ROW_H + 16;
const CARD_H = cardH(5);
const CONTENT_SLOT = 3;
const PLAIN = 'see you at 7?';
const N_CIPHER = 13;
const N_IV = 6;
const IV_AT = 15; // where '?iv=' starts, in character widths
const N_CONTENT = IV_AT + 4 + N_IV;

// placements of the card
const MID = { x: 290, y: 130 };
const LEFT = { x: 100, y: 130 };
const ENV = { x: 670, y: 144 };
const GRAPH_MID = { x: 520, y: 260 };
const rowStage = (slot: number) => LEFT.y + rowLocal(slot);

// right-hand column while the card sits LEFT
const RX = 850;

// ───────────── the social graph (made-up people) ─────────────
const PEOPLE = [
  { name: 'Alice', color: ALICE, x: 240, y: 260, label: 'left' as const },
  { name: 'Bob', color: BOB, x: 800, y: 260, label: 'right' as const },
  { name: 'Carol', color: '#cbd5e1', x: 520, y: 96, label: 'right' as const },
  { name: 'Dave', color: '#cbd5e1', x: 1060, y: 440, label: 'below' as const },
];
// [from, to, thickness, packets]: thickness only, no counts
const EDGES: [number, number, number, number][] = [
  [0, 1, 18, 5],
  [0, 2, 6, 2],
  [2, 1, 4, 1],
  [1, 3, 7, 2],
];
const CLOCK = { x: 520, y: 412, r: 70 };
const ENV_START = [
  { x: -120, y: 120 },
  { x: 1400, y: 80 },
  { x: 1400, y: 560 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  const cardIn = tl.channel('cardIn', 0);
  const toLeft = tl.channel('toLeft', 0);
  const kindTag = tl.channel('kindTag', 0);
  const example = tl.channel('example', 0);
  const lockU = tl.channel('lockU', 0);
  const check = tl.channel('check', 0);
  const aes = tl.channel('aes', 0);
  const keyIn = tl.channel('keyIn', 0);
  const keyGlow = tl.channel('keyGlow', 0);
  const ivBox = tl.channel('ivBox', 0);
  const ivBolt = tl.channel('ivBolt', 0);
  const dimContent = tl.channel('dimContent', 0);
  const hotFrom = tl.channel('hotFrom', 0);
  const hotTo = tl.channel('hotTo', 0);
  const hotWhen = tl.channel('hotWhen', 0);
  const relays = tl.channel('relays', 0);
  const copies = tl.channel('copies', 0);
  const lens = tl.channel('lens', { x: 1420, y: 230 });
  const lensO = tl.channel('lensO', 0);
  const lensGlow = tl.channel('lensGlow', 0);
  const never = tl.channel('never', 0);
  const list = tl.channel('list', 0);
  const rightO = tl.channel('rightO', 1);
  const toGraph = tl.channel('toGraph', 0);
  const envFly = tl.channel('envFly', 0);
  const people = tl.channel('people', 0);
  const edges = tl.channel('edges', 0);
  const often = tl.channel('often', 0);
  const clock = tl.channel('clock', 0);
  const story = tl.channel('story', 0);
  const words = tl.channel('words', 0);
  const graphO = tl.channel('graphO', 1);
  const back = tl.channel('back', 0);
  const warn = tl.channel('warn', 0);
  const stamp1 = tl.channel('stamp1', 0);
  const stamp2 = tl.channel('stamp2', 0);
  const stampO = tl.channel('stampO', 1);
  const lift = tl.channel('lift', 0);
  const envLit = tl.channel('envLit', 0);
  const layers = tl.channel('layers', 0);

  // line 0: here is one; its text is encrypted; it looks private
  tl.tween(cardIn, 1, { at: 0.05, dur: 0.9, ease: ease.enter });
  const relayNote = tl.channel('relayNote', 0);
  tl.tween(relayNote, 1, { at: voice.on(0, 'relays') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(kindTag, 1, { at: voice.on(0, 'kind four') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(example, 1, { at: voice.on(0, 'Here is one'), dur: 0.5, ease: ease.enter });
  tl.tween(lockU, 1, { at: voice.on(0, 'encrypted') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(check, 1, { at: voice.on(0, 'at first glance'), dur: 0.7, ease: ease.enter });
  tl.tween(check, 0, { at: voice.end(0) + 0.4, dur: 0.5, ease: ease.move });

  // line 1: the dated cipher
  tl.tween(toLeft, 1, { at: voice.at(1), dur: 1.2, ease: ease.move });
  tl.tween(aes, 1, { at: voice.on(1, 'AES') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(keyIn, 1, { at: voice.on(1, 'keyed'), dur: 0.6, ease: ease.enter });
  tl.tween(keyGlow, 1, { at: voice.on(1, 'raw'), dur: 0.5, ease: ease.enter });
  tl.tween(keyGlow, 0.35, { at: voice.after(1, 'shared point') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(ivBox, 1, { at: voice.on(1, 'initialization vector') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(ivBolt, 1, { at: voice.on(1, 'bolted'), dur: 0.9, ease: ease.linear });
  const l1out = voice.end(1) + 0.3;
  for (const c of [aes, keyIn, ivBox]) tl.tween(c, 0, { at: l1out, dur: 0.5, ease: ease.move });

  // line 2: the envelope talks
  tl.tween(dimContent, 1, { at: voice.on(2, 'not encrypted'), dur: 0.7, ease: ease.move });
  tl.tween(hotFrom, 1, { at: voice.on(2, 'who wrote it') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hotTo, 1, { at: voice.on(2, 'who it is for') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hotWhen, 1, { at: voice.on(2, 'exactly when') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(relays, 1, { at: voice.on(2, 'in public') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(copies, 1, { at: voice.on(2, 'public'), dur: 1.8, ease: ease.linear });
  tl.tween(relays, 0, { at: voice.end(2) + 0.6, dur: 0.5, ease: ease.move });

  // line 3: the eavesdropper reads the outside
  tl.tween(lensO, 1, { at: voice.at(3), dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: 470, y: rowStage(CONTENT_SLOT) }, { at: voice.at(3), dur: 1.1, ease: ease.move });
  tl.tween(never, 1, { at: voice.on(3, 'break the cipher'), dur: 0.5, ease: ease.enter });
  tl.tween(lens, { x: 430, y: rowStage(0) }, { at: voice.on(3, 'read the outside') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(lensGlow, 1, { at: voice.on(3, 'read the outside') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(lens, { x: 560, y: rowStage(2) }, { at: voice.on(3, 'envelope') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(list, 1, { at: voice.on(3, 'mailing list') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lens, { x: 640, y: rowStage(1) }, { at: voice.on(3, 'mailing list'), dur: 1.2, ease: ease.move });
  tl.tween(lensO, 0, { at: voice.end(3) + 0.3, dur: 0.5, ease: ease.move });

  // line 4: envelopes become a social graph
  const g0 = voice.on(4, 'Collect');
  tl.tween(toGraph, 1, { at: g0, dur: 0.9, ease: ease.move });
  tl.tween(rightO, 0, { at: g0, dur: 0.4, ease: ease.move });
  tl.tween(envFly, 1, { at: g0 + 0.15, dur: 1.0, ease: ease.move });
  tl.tween(people, 1, { at: voice.on(4, 'social') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(edges, 1, { at: voice.on(4, 'graph'), dur: 1.1, ease: ease.draw });
  tl.tween(often, 1, { at: voice.on(4, 'how often') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(clock, 1, { at: voice.on(4, 'what hour') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(story, 1, { at: voice.on(4, 'Metadata'), dur: 0.8, ease: ease.enter });
  tl.tween(words, 1, { at: voice.on(4, 'without'), dur: 0.7, ease: ease.pop });
  tl.tween(graphO, 0, { at: voice.end(4) + 0.5, dur: 0.6, ease: ease.move });

  // line 5: the warning label
  tl.tween(back, 1, { at: voice.end(4) + 0.7, dur: 0.9, ease: ease.move });
  tl.tween(warn, 1, { at: voice.on(5, 'warning label') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(stamp1, 1, { at: voice.on(5, 'leaks') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(stamp2, 1, { at: voice.on(5, 'deprecated') - 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(stampO, 0, { at: voice.end(5) + 0.9, dur: 0.5, ease: ease.move });

  // line 6: the letter is the easy part, the envelope the real work
  tl.tween(lift, 1, { at: voice.on(6, 'encrypting') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(envLit, 1, { at: voice.on(6, 'Hiding') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(layers, 1, { at: voice.on(6, 'next four'), dur: voice.after(6, 'time') - voice.on(6, 'next four'), ease: ease.linear });

  return {
    tl, life, cardIn, toLeft, kindTag, relayNote, example, lockU, check, aes, keyIn, keyGlow, ivBox, ivBolt, dimContent, hotFrom,
    hotTo, hotWhen, relays, copies, lens, lensO, lensGlow, never, list, rightO, toGraph, envFly, people, edges, often,
    clock, story, words, graphO, back, warn, stamp1, stamp2, stampO, lift, envLit, layers,
  };
}
const scene = buildScene();

/** The content value: plain words turning, left to right, into scrambled cipher text, then '?iv=' and the iv. */
function ContentValue({ vx, cy, t, u, ivShift, ivHi }: { vx: number; cy: number; t: number; u: number; ivShift: number; ivHi: number }) {
  const cipher = glyphs(41, N_CIPHER, t);
  const cut = Math.round(span(u, 0, 0.7) * N_CIPHER);
  const rest = PLAIN.slice(Math.min(PLAIN.length, cut));
  const y = cy + FS * 0.35;
  const ivO = span(u, 0.6, 1);
  const ix = vx + IV_AT * CHW + ivShift;
  return (
    <g>
      <text x={vx} y={y} fontSize={FS} fontFamily={MONO}>
        {cut > 0 && <tspan fill={GREEN}>{cipher.slice(0, cut)}</tspan>}
        {rest && <tspan fill={INK}>{rest}</tspan>}
      </text>
      {ivO > 0.01 && (
        <text x={ix} y={y} fontSize={FS} fontFamily={MONO} opacity={ivO}>
          <tspan fill={mix(INK, '#ffffff', ivHi)} fontWeight={ivHi > 0.5 ? 700 : 400}>?iv=</tspan>
          <tspan fill={GREEN}>{glyphs(97, N_IV, t)}</tspan>
        </text>
      )}
    </g>
  );
}

function Relay({ x, y, o, fill }: { x: number; y: number; o: number; fill: number }) {
  if (o <= 0.01) return null;
  const w = 74;
  const h = 54;
  return (
    <g opacity={o}>
      <path d={`M${x - w / 2},${y - h / 2} v${h} a${w / 2},10 0 0 0 ${w},0 v${-h}`} fill="#1b2230" stroke="#6b7586" strokeWidth={2} />
      <ellipse cx={x} cy={y - h / 2} rx={w / 2} ry={10} fill="#273044" stroke="#6b7586" strokeWidth={2} />
      <path d={`M${x - w / 2},${y} a${w / 2},10 0 0 0 ${w},0`} fill="none" stroke="#6b7586" strokeWidth={1.5} />
      {fill > 0.01 && <rect x={x - 18} y={y - 12} width={36} height={24} rx={4} fill="#202836" stroke={RED} strokeWidth={2} opacity={fill} />}
    </g>
  );
}

/** A small envelope card: three red rows (from, to, when) and one green locked row. */
function MiniCard({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      <rect x={-60} y={-44} width={120} height={88} rx={12} fill="#1a202b" stroke="#5b6577" strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-46} y={-32 + i * 17} width={92} height={10} rx={4} fill={RED} opacity={0.85} />
      ))}
      <rect x={-46} y={20} width={92} height={10} rx={4} fill={GREEN} opacity={0.9} />
    </g>
  );
}

/** "from ● Alice": one text, one dot. */
function Who({ y, word, name, color, o }: { y: number; word: string; name: string; color: string; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o} transform={`translate(${(1 - o) * -16},0)`}>
      <Halo id={ID} name={color === ALICE ? 'alice' : 'bob'} x={RX + 92} y={y} r={36} o={0.6} />
      <circle cx={RX + 92} cy={y} r={13} fill={color} />
      <text x={RX} y={y + 10} fontSize={26} fontFamily={UI}>
        <tspan fill={DIM}>{word}</tspan>
        <tspan x={RX + 118} fill={color} fontSize={30} fontWeight={650}>{name}</tspan>
      </text>
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const cardIn = s.get(scene.cardIn);
  const toLeft = smooth(s.get(scene.toLeft));
  const kindTag = s.get(scene.kindTag);
  const example = s.get(scene.example);
  const lockU = s.get(scene.lockU);
  const check = s.get(scene.check);
  const aes = s.get(scene.aes);
  const keyIn = s.get(scene.keyIn);
  const keyGlow = s.get(scene.keyGlow);
  const ivBox = s.get(scene.ivBox);
  const ivBolt = s.get(scene.ivBolt);
  const dimContent = s.get(scene.dimContent);
  const hotFrom = s.get(scene.hotFrom);
  const hotTo = s.get(scene.hotTo);
  const hotWhen = s.get(scene.hotWhen);
  const relays = s.get(scene.relays);
  const copies = s.get(scene.copies);
  const lens = s.get(scene.lens);
  const lensO = s.get(scene.lensO);
  const lensGlow = s.get(scene.lensGlow);
  const never = s.get(scene.never);
  const list = s.get(scene.list);
  const rightO = s.get(scene.rightO);
  const toGraph = s.get(scene.toGraph);
  const envFly = s.get(scene.envFly);
  const people = s.get(scene.people);
  const edges = s.get(scene.edges);
  const often = s.get(scene.often);
  const clockU = s.get(scene.clock);
  const story = s.get(scene.story);
  const words = s.get(scene.words);
  const graphO = s.get(scene.graphO);
  const back = s.get(scene.back);
  const warn = s.get(scene.warn);
  const stamp1 = s.get(scene.stamp1);
  const stamp2 = s.get(scene.stamp2);
  const stampO = s.get(scene.stampO);
  const lift = smooth(s.get(scene.lift));
  const envLit = s.get(scene.envLit);
  const layers = s.get(scene.layers);

  // ── where the card is ──
  let px = lerp(MID.x, LEFT.x, toLeft);
  let py = MID.y + (1 - cardIn) * 80;
  let sc = 1;
  let cardO = cardIn;
  let w = CW;
  if (toGraph > 0 && back <= 0) {
    const u = smooth(toGraph);
    sc = lerp(1, 0.16, u);
    px = lerp(LEFT.x, GRAPH_MID.x - (CW * 0.16) / 2, u);
    py = lerp(LEFT.y, GRAPH_MID.y - (CARD_H * 0.16) / 2, u);
    cardO = 1 - span(toGraph, 0.6, 1);
  }
  if (back > 0) {
    const u = smooth(back);
    px = MID.x + (1 - u) * 30;
    py = MID.y + (1 - u) * 24;
    sc = lerp(0.92, 1, u);
    cardO = u;
  }
  if (lift > 0) {
    px = lerp(MID.x, ENV.x, lift);
    py = lerp(MID.y, ENV.y, lift);
    w = lerp(CW, ENV_W, lift);
  }

  const ivHi = ivBox * (0.6 + 0.4 * Math.sin(Math.PI * clamp(ivBolt * 2)));
  const boltOut = ivBolt < 0.72 ? Math.sin(Math.PI * clamp(ivBolt * 1.4)) * 30 : 0;
  const under = stamp1 * stampO; // the outer rows sit under the opaque stamp

  const rows: CardRow[] = [
    { label: 'pubkey', value: '82f1…b7d9', hot: Math.max(hotFrom, envLit), o: 1 - under },
    { label: 'tags', value: '[["p","6b0d…8e2f"]]', hot: Math.max(hotTo, envLit), o: 1 - under },
    { label: 'created_at', value: '1700003340', hot: Math.max(hotWhen, envLit), o: 1 - under },
    {
      label: 'content',
      value: '',
      lock: lockU,
      dim: dimContent * 0.5 * (1 - never),
      o: lift > 0 ? 0 : 1,
      custom: (vx, cy) => <ContentValue vx={vx} cy={cy} t={t} u={lockU} ivShift={boltOut} ivHi={ivHi} />,
    },
    { label: 'sig', value: 'aa91…', pos: lerp(4, 3, lift) },
  ];
  const slots = lerp(5, 4, lift);
  const warnRim = warn * stampO;
  const envH = cardH(4);

  return (
    <g>
      <CastDefs id={ID} />

      {/* the four layers to come, stacked behind the envelope */}
      {layers > 0.001 &&
        [3, 2, 1, 0].map((k) => {
          const u = stag(layers, k, 4, 0.6);
          if (u <= 0.01) return null;
          const off = (k + 1) * 10;
          return (
            <rect
              key={k}
              x={ENV.x + off * 0.6 * u}
              y={ENV.y - off * u}
              width={ENV_W}
              height={envH}
              rx={22}
              fill="#121722"
              stroke={RED}
              strokeOpacity={0.3 + 0.4 * u}
              strokeWidth={2}
              opacity={u}
            />
          );
        })}

      {/* the card */}
      {cardO > 0.01 && (
        <g transform={`translate(${px},${py}) scale(${sc})`}>
          <EventCard
            id={ID}
            x={0}
            y={0}
            w={w}
            rows={rows}
            t={t}
            rowH={ROW_H}
            head={HEAD}
            fs={FS}
            labelW={LABEL_W}
            o={cardO}
            slots={slots}
            rim={mix('#5b6577', RED, Math.max(warnRim, envLit))}
            rimGlow={Math.max(warnRim, envLit * 0.6)}
            title={kindTag > 0.01 ? 'kind 4 · NIP-04' : undefined}
            titleColor={mix(DIM, INK, kindTag)}
          >
            {check > 0.01 && (
              <g opacity={check}>
                <Halo id={ID} name="green" x={CW - 70} y={-4} r={90} o={0.8} />
                <circle cx={CW - 70} cy={-4} r={34} fill="#0e1d18" stroke={GREEN} strokeWidth={3} />
                <Tick x={CW - 70} y={-4} s={1.15} u={check} />
                <text x={CW - 120} y={6} textAnchor="end" fill={GREEN} fontSize={28} fontWeight={600} fontFamily={UI}>
                  looks private
                </text>
              </g>
            )}
            {ivBox > 0.01 && (
              <rect
                x={LABEL_W + IV_AT * CHW - 6 + boltOut}
                y={rowLocal(CONTENT_SLOT) - 21}
                width={(4 + N_IV) * CHW + 12}
                height={42}
                rx={8}
                fill={VIOLET}
                fillOpacity={0.14 * ivHi}
                stroke={INK}
                strokeWidth={2.5}
                strokeDasharray={ivBolt > 0.05 ? undefined : '7 6'}
                opacity={ivBox}
              />
            )}
            {warnRim > 0.01 && (
              <g transform={`translate(${w - 6},${-4}) scale(${0.6 + 0.4 * warn})`} opacity={warnRim}>
                <Halo id={ID} name="red" x={0} y={0} r={80} />
                <path d="M0,-34 L32,24 L-32,24 Z" fill="#2a1416" stroke={RED} strokeWidth={4} strokeLinejoin="round" />
                <text x={0} y={16} textAnchor="middle" fill={RED} fontSize={34} fontWeight={800} fontFamily={UI}>
                  !
                </text>
              </g>
            )}
          </EventCard>
        </g>
      )}

      {/* what a relay is, while the card stands alone */}
      <Label x={px + 24} y={MID.y + CARD_H + 74} text="relay = a public message server" color={INK} fs={24} weight={600} o={s.get(scene.relayNote) * (1 - toLeft)} />
      {/* the example tag */}
      {example > 0.01 && toGraph < 1 && lift <= 0 && (
        <Label x={px + 24} y={MID.y + CARD_H + 36} text="an example event, made-up keys" color={DIM} fs={22} weight={400} o={example * (1 - toGraph) * (back > 0 ? back : 1)} />
      )}
      {lift > 0.01 && <Label x={90} y={216} text="an example event, made-up keys" color={DIM} fs={22} weight={400} o={span(lift, 0.5, 1)} />}

      {/* ── line 1: the cipher's parts ── */}
      {aes > 0.01 && (
        <g opacity={aes}>
          <line x1={LEFT.x + CW + 4} y1={rowStage(CONTENT_SLOT)} x2={RX - 10} y2={rowStage(CONTENT_SLOT)} stroke={GREEN} strokeWidth={2} strokeOpacity={0.7} />
          <Mono x={RX} y={rowStage(CONTENT_SLOT) + 11} text="aes-256-cbc" fs={32} color={GREEN} weight={600} />
        </g>
      )}
      {keyIn > 0.01 && (
        <g transform={`translate(0,${(1 - keyIn) * 16})`}>
          <KeyBlock id={ID} x={1040} y={rowStage(1) + 4} w={380} h={76} name="shared x coordinate" bytes="used as the key, not hashed" fs={24} o={keyIn} glow={keyGlow} />
        </g>
      )}
      {ivBox > 0.01 && (
        <g opacity={ivBox}>
          <path
            d={`M${LEFT.x + LABEL_W + N_CONTENT * CHW + 10},${rowStage(CONTENT_SLOT) + 22} Q${RX - 30},${rowStage(CONTENT_SLOT) + 40} ${RX - 8},${rowStage(CONTENT_SLOT) + 62}`}
            fill="none"
            stroke={INK}
            strokeOpacity={0.6}
            strokeWidth={2}
          />
          <text x={RX} y={rowStage(CONTENT_SLOT) + 70} fontSize={26} fontFamily={UI} fill={INK}>
            <tspan fontFamily={MONO} fontWeight={700}>?iv=</tspan>
            <tspan fill={DIM}> : the cipher's</tspan>
            <tspan x={RX} dy={32} fill={DIM}>starting value</tspan>
          </text>
        </g>
      )}

      {/* ── line 2: from, to, when ── */}
      {rightO > 0.01 && back <= 0 && (
        <g opacity={rightO}>
          <Who y={rowStage(0)} word="from" name="Alice" color={ALICE} o={hotFrom} />
          <Who y={rowStage(1)} word="to" name="Bob" color={BOB} o={hotTo} />
          {hotWhen > 0.01 && (
            <text x={RX} y={rowStage(2) + 10} fontSize={26} fontFamily={UI} opacity={hotWhen}>
              <tspan fill={DIM}>when</tspan>
              <tspan x={RX + 79} fill={INK} fontSize={30} fontWeight={650}>Tue 23:09 UTC</tspan>
            </text>
          )}
          {list > 0.01 && (
            <g opacity={list}>
              <rect x={RX - 22} y={rowStage(0) - 40} width={1240 - (RX - 22)} height={rowStage(2) - rowStage(0) + 80} rx={16} fill={RED} fillOpacity={0.07} stroke={RED} strokeWidth={2.5} />
              <text x={RX - 4} y={rowStage(0) - 56} fill={RED} fontSize={27} fontWeight={650} fontFamily={UI}>
                readable: from · to · when
              </text>
            </g>
          )}
          <Label x={RX} y={rowStage(CONTENT_SLOT) + 10} text="cipher: never broken" color={GREEN} fs={30} o={never} />
          {relays > 0.01 &&
            [0, 1, 2].map((i) => {
              const u = stag(copies, i, 3, 0.5);
              const rx = 920 + i * 120;
              const ry = 96;
              const fx = lerp(LEFT.x + CW / 2, rx, smooth(u));
              const fy = lerp(LEFT.y + CARD_H / 2, ry, smooth(u)) - Math.sin(Math.PI * u) * 60;
              return (
                <g key={i}>
                  <Relay x={rx} y={ry} o={relays} fill={u >= 1 ? 1 : 0} />
                  {u > 0 && u < 1 && <MiniCard x={fx} y={fy} s={lerp(0.9, 0.3, u)} o={relays} />}
                </g>
              );
            })}
          {relays > 0.01 && <Label x={1040} y={172} text="every relay · anyone can read" color={RED} fs={24} anchor="middle" o={relays * span(copies, 0.3, 0.6)} />}
        </g>
      )}

      {/* ── line 3: the lens ── */}
      <Lens id={ID} x={lens.x} y={lens.y} r={66} glow={lensGlow} o={lensO} />

      {/* ── line 4: the social graph ── */}
      {envFly > 0.01 && people < 1 &&
        ENV_START.map((p0, i) => {
          const e = EDGES[i + 1];
          const a = PEOPLE[e[0]];
          const b = PEOPLE[e[1]];
          const u = smooth(stag(envFly, i, 3, 0.6));
          const shrink = 1 - people;
          return <MiniCard key={i} x={lerp(p0.x, (a.x + b.x) / 2, u)} y={lerp(p0.y, (a.y + b.y) / 2, u)} s={0.8 * shrink + 0.05} o={shrink} />;
        })}
      {toGraph > 0.5 && people < 1 && <MiniCard x={GRAPH_MID.x} y={GRAPH_MID.y} s={0.8 * (1 - people) + 0.05} o={span(toGraph, 0.5, 0.9) * (1 - people)} />}
      {people > 0.01 && graphO > 0.01 && (
        <g opacity={graphO}>
          {EDGES.map(([ai, bi, ew, n], k) => {
            const a = PEOPLE[ai];
            const b = PEOPLE[bi];
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const width = lerp(2.5, ew, often) * (1 + 0.25 * story);
            const x0 = lerp(mx, a.x, edges);
            const y0 = lerp(my, a.y, edges);
            const x1 = lerp(mx, b.x, edges);
            const y1 = lerp(my, b.y, edges);
            const packets = Math.round(lerp(1, n, often));
            return (
              <g key={k}>
                {story > 0.01 && <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={RED} strokeWidth={width + 20} strokeOpacity={0.12 * story} strokeLinecap="round" />}
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={RED} strokeWidth={width} strokeLinecap="round" opacity={0.9} />
                {edges > 0.98 &&
                  Array.from({ length: packets }, (_, j) => {
                    let f = (t * 0.16 + j / packets + k * 0.13) % 2;
                    if (f > 1) f = 2 - f;
                    const ppx = lerp(a.x, b.x, 0.08 + 0.84 * f);
                    const ppy = lerp(a.y, b.y, 0.08 + 0.84 * f);
                    const pulse = 1 + 0.5 * Math.sin(Math.PI * clamp(words));
                    return (
                      <g key={j} transform={`translate(${ppx},${ppy}) scale(${(1 + 0.3 * words) * pulse})`}>
                        <rect x={-14} y={-10} width={28} height={20} rx={4} fill="#0f1f1a" stroke={GREEN} strokeWidth={2} />
                        <Lock x={0} y={1} s={0.45} />
                      </g>
                    );
                  })}
              </g>
            );
          })}
          {PEOPLE.map((p, i) => (
            <Person key={i} id={ID} x={p.x} y={p.y} name={p.name} color={p.color} r={22} o={clamp(people * 1.2 - i * 0.05)} label={p.label} fs={32} />
          ))}
          {clockU > 0.01 && (
            <g opacity={clamp(clockU * 3)}>
              <line x1={CLOCK.x} y1={PEOPLE[0].y + 16} x2={CLOCK.x} y2={CLOCK.y - CLOCK.r - 16} stroke={RED} strokeWidth={2} strokeDasharray="4 6" opacity={0.6} />
              <circle cx={CLOCK.x} cy={CLOCK.y} r={CLOCK.r} fill="#141821" stroke="#4b5566" strokeWidth={3} />
              {Array.from({ length: 24 }, (_, h) => {
                const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
                const r0 = CLOCK.r - (h % 6 === 0 ? 15 : 8);
                return (
                  <line
                    key={h}
                    x1={CLOCK.x + Math.cos(a) * r0}
                    y1={CLOCK.y + Math.sin(a) * r0}
                    x2={CLOCK.x + Math.cos(a) * (CLOCK.r - 3)}
                    y2={CLOCK.y + Math.sin(a) * (CLOCK.r - 3)}
                    stroke={DIM}
                    strokeWidth={h % 6 === 0 ? 3 : 1.5}
                  />
                );
              })}
              {(() => {
                // the late hours, 22:00 to 03:00, filled as the line says it
                const a0 = (22 / 24) * Math.PI * 2 - Math.PI / 2;
                const a1 = a0 + (5 / 24) * Math.PI * 2 * clamp(clockU);
                const r = CLOCK.r + 10;
                return (
                  <path
                    d={`M${CLOCK.x + Math.cos(a0) * r},${CLOCK.y + Math.sin(a0) * r} A${r},${r} 0 0 1 ${CLOCK.x + Math.cos(a1) * r},${CLOCK.y + Math.sin(a1) * r}`}
                    fill="none"
                    stroke={RED}
                    strokeWidth={10}
                    strokeLinecap="round"
                  />
                );
              })()}
              {/* the moon: night */}
              <path d={`M${CLOCK.x + 6},${CLOCK.y - 24} a24,24 0 1 0 18,40 a19,19 0 1 1 -18,-40 Z`} fill="#e2e8f0" opacity={0.9} />
            </g>
          )}
          <Label x={1040} y={150} text="made-up people, an example" color={DIM} fs={22} weight={400} anchor="middle" o={people} />
        </g>
      )}

      {/* ── line 5: the stamp ── */}
      {under > 0.01 && (
        <g transform={`translate(640,${MID.y + rowLocal(1)}) rotate(-2) scale(${lerp(1.35, 1, stamp1)})`} opacity={under}>
          <rect x={-330} y={-80} width={660} height={160} rx={18} fill="#1f1013" stroke={RED} strokeWidth={6} />
          <rect x={-318} y={-68} width={636} height={136} rx={12} fill="none" stroke={RED} strokeWidth={2} strokeOpacity={0.6} />
          <text x={0} y={stamp2 > 0.01 ? -24 : 11} textAnchor="middle" fill="#ffd9d9" fontSize={31} fontStyle="italic" fontFamily={UI}>
            “it leaks metadata in the events”
          </text>
          {stamp2 > 0.01 && (
            <text x={0} y={46} textAnchor="middle" fill={RED} fontSize={42} fontWeight={800} fontFamily={UI} opacity={stamp2}>
              deprecated → NIP-17
            </text>
          )}
        </g>
      )}

      {/* ── line 6: the letter, lifted out ── */}
      {lift > 0.01 && <Letter t={t} u={lift} />}
      <Label x={300} y={492} text="letter: the easy part" color={GREEN} fs={32} anchor="middle" o={span(lift, 0.55, 1)} />
      <Label x={ENV.x + ENV_W / 2} y={492} text="envelope: the real work" color={RED} fs={32} anchor="middle" o={envLit} />
    </g>
  );
}

/** The content row, lifted out of the card and turned into a sealed letter on the left. */
function Letter({ t, u }: { t: number; u: number }) {
  const x0 = MID.x + 14;
  const y0 = MID.y + rowLocal(CONTENT_SLOT) - ROW_H / 2 + 5;
  const x = lerp(x0, 90, u);
  const y = lerp(y0, 264, u);
  const w = lerp(CW - 28, 420, u);
  const h = lerp(ROW_H - 10, 160, u);
  const lines = [glyphs(41, 15, t), glyphs(97, 15, t), glyphs(131, 11, t)];
  return (
    <g>
      <Halo id={ID} name="green" x={x + w / 2} y={y + h / 2} r={w * 0.7} o={u * 0.7} />
      <rect x={x} y={y} width={w} height={h} rx={lerp(12, 18, u)} fill="#0f1c18" stroke={GREEN} strokeWidth={2.5} />
      {u < 0.5 ? (
        <Mono x={x + LABEL_W - 14} y={y + h / 2 + 10} text={lines[0]} fs={28} color={GREEN} o={1 - u * 2} />
      ) : (
        lines.map((l, i) => <Mono key={i} x={x + 30} y={y + 48 + i * 40} text={l} fs={30} color={GREEN} o={(u - 0.5) * 2} />)
      )}
      <Lock x={x + w - 40} y={y + 36} s={1.4} o={u} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

export function Chapter1() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(st) => <Render s={st} />}
      </Player>
    </div>
  );
}
