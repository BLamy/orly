// Distributed Systems, chapter 2: a Bloom filter as one big grid of 24 bits. Words throw three hash arrows into it
// and light cells; queries only look; fox finds a dark bit, cow finds three lit ones it never earned.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import { DIM, INK, ITEM, Item, LOST, RIGHT, SLATE, SOFT, Struck, Txt, bump, clamp01, lerp, mix, mono, smooth } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-2';

// ── the filter ────────────────────────────────────────────────────────────
const M = 24;
const COLS = 6;
const CS = 96;
const GAP = 12;
const GX = 580;
const GY = 72;
const cellX = (i: number) => GX + (i % COLS) * (CS + GAP);
const cellY = (i: number) => GY + Math.floor(i / COLS) * (CS + GAP);
const cx = (i: number) => cellX(i) + CS / 2;
const cy = (i: number) => cellY(i) + CS / 2;

const WORD = { cat: '#60a5fa', dog: '#fbbf24', fish: '#c084fc' } as const;
const BITS = { cat: [2, 9, 17], dog: [5, 9, 20], fish: [0, 13, 22], fox: [4, 11, 17], cow: [2, 5, 13] };
const LIT_AFTER = [...new Set([...BITS.cat, ...BITS.dog, ...BITS.fish])].sort((a, b) => a - b);
if (LIT_AFTER.join() !== '0,2,5,9,13,17,20,22') throw new Error('lit bits drifted');
if (!BITS.cow.every((b) => LIT_AFTER.includes(b))) throw new Error('cow should be a false positive');
// leak with k = 3, m = 24, n = 8 words (3 bits a word), and with 8 bits a word and k = 5
const LEAK3 = Math.pow(1 - Math.exp((-3 * 8) / 24), 3); // 0.253
const LEAK8 = Math.pow(1 - Math.exp(-5 / 8), 5); // 0.0217
if (Math.round(LEAK3 * 100) !== 25 || Math.round(LEAK8 * 100) !== 2) throw new Error('leak figures drifted');

const CHIP_X = 300;

interface Throw {
  word: string;
  color: string;
  y: number;
  bits: number[];
  query: boolean;
  chip: ChannelRef<number>;
  arrows: ChannelRef<number>;
  out: ChannelRef<number>;
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  /** a label that fades in at `at` and out at `out` */
  const label = (name: string, at: number, out?: number, dur = 0.5) => {
    const ch = c(name);
    tl.tween(ch, 1, { at, dur, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.move });
    return ch;
  };

  const build = c('build');
  tl.tween(build, 1, { at: 0.05, dur: 1.1, ease: ease.linear });
  const L = {
    db: label('db', 0.25, voice.at(1)),
    seen: label('seen', voice.on(0, 'have'), voice.at(1)),
    hashTag: label('hashTag', voice.on(1, 'hash'), voice.at(2)),
    h123: label('h123', voice.on(1, 'hash'), voice.on(2, 'No')),
    three: label('three', voice.at(2), voice.at(3), 0.6),
    notKept: label('notKept', voice.on(2, 'copy'), voice.at(3)),
    watch9: label('watch9', voice.on(3, 'bit'), voice.at(4)),
    shared: label('shared', voice.on(4, 'shared'), voice.at(5), 0.6),
    bit9: label('bit9', voice.on(4, '9'), voice.at(5)),
    look: label('look', voice.on(5, 'run'), voice.at(6)),
    all3: label('all3', voice.at(6), voice.at(7)),
    probably: label('probably', voice.on(6, 'probably'), voice.at(7)),
    lit17: label('lit17', voice.on(7, 'checks'), voice.at(8)),
    dark: label('dark', voice.on(7, 'bits'), voice.at(8)),
    proof: label('proof', voice.on(8, 'dark'), voice.at(9), 0.6),
    noFalse: label('noFalse', voice.on(8, 'never#2'), voice.at(9)),
    cowYes: label('cowYes', voice.on(9, 'all'), voice.on(11, 'tune')),
    never: label('never', voice.on(9, 'Nobody'), voice.at(10)),
    falsePos: label('falsePos', voice.on(10, 'false'), voice.on(11, 'tune')),
    mk: label('mk', voice.on(11, 'tune')),
    row3: label('row3', voice.on(11, 'm'), undefined, 0.9),
    row8: label('row8', voice.on(11, 'Eight'), undefined, 0.9),
    certain: label('certain', voice.on(11, 'no') - 0.1),
  };

  // the words and queries, each a chip with three arrows
  const mk = (word: string, color: string, y: number, bits: number[], query: boolean, at: number, arrowsAt: number, outAt: number, arrowDur = 1.1) => {
    const chip = c(`${word}-chip`);
    const arrows = c(`${word}-arrows`);
    const out = c(`${word}-out`);
    tl.tween(chip, 1, { at, dur: 0.55, ease: ease.pop });
    tl.tween(arrows, 1, { at: arrowsAt, dur: arrowDur, ease: ease.linear });
    tl.tween(out, 1, { at: outAt, dur: 0.6, ease: ease.move });
    return { word, color, y, bits, query, chip, arrows, out } satisfies Throw;
  };
  const cat = mk('cat', WORD.cat, 260, BITS.cat, false, voice.on(1, 'cat'), voice.on(1, 'three'), voice.after(2, 'anywhere') + 0.3, 2.6);
  const dog = mk('dog', WORD.dog, 200, BITS.dog, false, voice.on(3, 'dog'), voice.on(3, 'dog') + 0.25, voice.at(4), 0.9);
  const fish = mk('fish', WORD.fish, 370, BITS.fish, false, voice.on(3, 'fish'), voice.on(3, 'fish') + 0.35, voice.at(4), 0.9);
  const catQ = mk('catq', WORD.cat, 260, BITS.cat, true, voice.on(5, 'Query'), voice.on(5, 'run'), voice.at(7));
  const fox = mk('fox', ITEM, 260, BITS.fox, true, voice.on(7, 'Query'), voice.on(7, 'fox'), voice.at(9));
  const cow = mk('cow', ITEM, 260, BITS.cow, true, voice.on(9, 'Query'), voice.on(9, '2') - 0.35, voice.on(11, 'tune'), 1.25);
  const throws = [cat, dog, fish, catQ, fox, cow];

  // cells lighting up as inserts land
  const litCat = c('litCat');
  const litDog = c('litDog');
  const litFish = c('litFish');
  tl.tween(litCat, 1, { at: voice.on(1, 'Flip'), dur: 0.8, ease: ease.linear });
  tl.tween(litDog, 1, { at: voice.on(3, 'dog') + 1.0, dur: 0.5, ease: ease.linear });
  tl.tween(litFish, 1, { at: voice.on(3, 'fish') + 1.1, dur: 0.5, ease: ease.linear });
  const struckCat = c('struckCat');
  tl.tween(struckCat, 1, { at: voice.on(2, 'No'), dur: 0.8, ease: ease.move });

  // rings and badges on cells
  const ring9 = label('ring9', voice.on(3, 'bit'), voice.at(5));
  const badgeDog = label('badgeDog', voice.on(4, 'dog'), voice.at(5));
  const badgeCat = label('badgeCat', voice.on(4, 'cat'), voice.at(5));
  const lookRing = label('lookRing', voice.on(5, 'look'), voice.at(7));
  const catGreen = c('catGreen');
  tl.tween(catGreen, 1, { at: voice.at(6), dur: 0.9, ease: ease.linear });
  const probPulse = c('probPulse');
  tl.tween(probPulse, 1, { at: voice.on(6, 'probably#2'), dur: 0.9, ease: ease.linear });
  const foxGreen = label('foxGreen', voice.on(7, '17'), voice.at(9));
  const foxRed = label('foxRed', voice.on(7, 'bits') - 0.05, voice.at(9));
  const foxStruck = c('foxStruck');
  tl.tween(foxStruck, 1, { at: voice.on(8, 'fox'), dur: 0.8, ease: ease.move });
  const cowGreen = c('cowGreen');
  tl.tween(cowGreen, 1, { at: voice.on(9, 'all'), dur: 0.5, ease: ease.linear });
  const cowRed = c('cowRed');
  tl.tween(cowRed, 1, { at: voice.on(10, 'false'), dur: 0.6, ease: ease.move });
  const blame = c('blame');
  tl.tween(blame, 1, { at: voice.on(10, 'cat'), dur: 1.3, ease: ease.linear });
  const blameOut = c('blameOut');
  tl.tween(blameOut, 1, { at: voice.on(11, 'tune'), dur: 0.5, ease: ease.move });

  return {
    tl,
    throws,
    ch: {
      life, build, litCat, litDog, litFish, struckCat, ring9, badgeDog, badgeCat, lookRing, catGreen, probPulse, foxGreen,
      foxRed, foxStruck, cowGreen, cowRed, blame, blameOut, ...L,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** how lit each cell is right now, 0..1 */
function litOf(i: number, v: V) {
  let lit = 0;
  const k = BITS.cat.indexOf(i);
  if (k >= 0) lit = Math.max(lit, clamp01(v.litCat * 2.2 - k * 0.6));
  if (BITS.dog.includes(i)) lit = Math.max(lit, v.litDog);
  if (BITS.fish.includes(i)) lit = Math.max(lit, v.litFish);
  return lit;
}

/** the "1" in a lit cell makes way for the badges of the words that lit it */
const oneLift = (i: number, v: V) => (i === 9 ? Math.max(v.badgeCat, v.badgeDog) : 0);
const oneOp = (i: number, v: V) => {
  const k = BITS.cow.indexOf(i);
  return k < 0 ? 1 : 1 - clamp01(v.blame * 3.2 - k * 1.1) * (1 - v.blameOut);
};

/** a point on the curved arrow from the chip to a cell */
function arrowPts(x0: number, y0: number, i: number) {
  const x1 = cx(i);
  const y1 = cy(i);
  const mx = (x0 + x1) / 2;
  const my = Math.min(y0, y1) - 70 - Math.abs(x1 - x0) * 0.06;
  const pts: { x: number; y: number }[] = [];
  for (let k = 0; k <= 28; k++) {
    const t = k / 28;
    pts.push({ x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1 });
  }
  // stop at the cell's edge
  const inside = (p: { x: number; y: number }) => Math.abs(p.x - x1) < CS / 2 + 4 && Math.abs(p.y - y1) < CS / 2 + 4;
  const cut = pts.findIndex(inside);
  return cut > 0 ? pts.slice(0, cut + 1) : pts;
}

function Arrow({ pts, u, color, dashed, op, part }: { pts: { x: number; y: number }[]; u: number; color: string; dashed: boolean; op: number; part: 'line' | 'head' }) {
  if (u <= 0 || op <= 0.01) return null;
  const n = Math.max(2, Math.ceil(pts.length * clamp01(u)));
  const some = pts.slice(0, n);
  const d = some.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  const a = some[some.length - 2];
  const b = some[some.length - 1];
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (part === 'line')
    return (
      <g opacity={op}>
        <path d={d} fill="none" stroke="#05080f" strokeWidth={10} strokeLinecap="round" opacity={0.7} />
        <path d={d} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={dashed ? '10 8' : undefined} />
      </g>
    );
  return <path d="M-14 -10 L6 0 L-14 10 Z" fill={color} stroke="#05080f" strokeWidth={2} opacity={op} transform={`translate(${b.x} ${b.y}) rotate(${deg})`} />;
}

function Grid({ v }: { v: V }) {
  const out: ReactElement[] = [];
  const shimmer = v.life * 1.3;
  for (let i = 0; i < M; i++) {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    const b = clamp01(v.build * 4.2 - row * 1.05 - col * 0.06);
    if (b <= 0) continue;
    const lit = litOf(i, v);
    const x = cellX(i);
    const y = cellY(i);
    const s = 0.7 + 0.3 * smooth(b);
    const sh = 0.5 + 0.5 * Math.sin(shimmer - (row + col) * 0.7);
    const flip = bump(lit) * 0.12;
    out.push(
      <g key={i} opacity={b} transform={`translate(${x + CS / 2} ${y + CS / 2}) scale(${s} ${s * (1 - flip)}) translate(${-CS / 2} ${-CS / 2})`}>
        <rect x={0} y={4} width={CS} height={CS} rx={16} fill="#000000" opacity={0.35} />
        <rect x={0} y={0} width={CS} height={CS} rx={16} fill={mix(SLATE, '#0f5a43', lit)} stroke={mix('#3b4a66', RIGHT, lit)} strokeWidth={2.5} />
        {lit > 0.01 && <rect x={0} y={0} width={CS} height={CS} rx={16} fill={`url(#${ID}-lit)`} opacity={lit * (0.75 + 0.25 * sh)} />}
        <rect x={8} y={6} width={CS - 16} height={20} rx={10} fill="#ffffff" opacity={0.05 + 0.08 * lit} />
        {lit > 0.5 && oneOp(i, v) > 0.01 && (
          <text x={CS / 2 + 4} y={CS / 2 + 22 - oneLift(i, v) * 12} fontSize={52 - oneLift(i, v) * 8} fontWeight={800} fontFamily={mono} textAnchor="middle" fill="#062a1f" opacity={clamp01(lit * 2 - 1) * oneOp(i, v)}>
            1
          </text>
        )}
      </g>,
    );
  }
  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-lit`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#10b981" />
        </radialGradient>
      </defs>
      {out}
      {/* the bit numbers, one row of them at a time */}
      {[0, 1, 2, 3].map((row) => (
        <text key={row} fontSize={22} fontWeight={700} fontFamily={mono} opacity={clamp01(v.build * 4.2 - row * 1.05)}>
          {[0, 1, 2, 3, 4, 5].map((col) => {
            const i = row * COLS + col;
            const lit = litOf(i, v);
            return (
              <tspan key={col} x={cellX(i) + 12} y={cellY(i) + 30} fill={lit > 0.5 ? '#053d2c' : DIM}>
                {i}
              </tspan>
            );
          })}
        </text>
      ))}
    </g>
  );
}

/** the memory chip the bits live on */
function Board({ v }: { v: V }) {
  const w = COLS * CS + (COLS - 1) * GAP;
  const h = 4 * CS + 3 * GAP;
  const b = smooth(v.build * 1.6);
  if (b <= 0) return null;
  return (
    <g opacity={b}>
      <defs>
        <linearGradient id={`${ID}-board`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2840" />
          <stop offset="1" stopColor="#0c1220" />
        </linearGradient>
      </defs>
      <rect x={GX - 22} y={GY - 22} width={w + 44} height={h + 44} rx={26} fill="#000000" opacity={0.4} transform="translate(0 8)" />
      <rect x={GX - 22} y={GY - 22} width={w + 44} height={h + 44} rx={26} fill={`url(#${ID}-board)`} stroke="#3a4b6c" strokeWidth={2.5} />
      <rect x={GX - 14} y={GY - 14} width={w + 28} height={h + 28} rx={20} fill="none" stroke="#ffffff" strokeOpacity={0.05} strokeWidth={2} />
    </g>
  );
}

function CellRing({ i, color, op, wobble = 0, width = 5 }: { i: number; color: string; op: number; wobble?: number; width?: number }) {
  if (op <= 0.01) return null;
  return (
    <rect
      x={cellX(i) - 7 + wobble}
      y={cellY(i) - 7}
      width={CS + 14}
      height={CS + 14}
      rx={20}
      fill="none"
      stroke={color}
      strokeWidth={width}
      opacity={op}
    />
  );
}

function Badge({ x, y, word, color, op }: { x: number; y: number; word: string; color: string; op: number }) {
  if (op <= 0.01) return null;
  const w = word.length * 12 + 18;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - 15} width={w} height={30} rx={15} fill={color} stroke="#0b1020" strokeWidth={2} />
      <text x={x} y={y + 7} fontSize={20} fontWeight={800} fontFamily={mono} textAnchor="middle" fill="#0b1020">
        {word}
      </text>
    </g>
  );
}

function Throws({ v, s, part }: { v: V; s: SceneState; part: 'line' | 'top' }) {
  const out: ReactElement[] = [];
  for (const th of scene.throws) {
    const chip = s.get(th.chip);
    const gone = s.get(th.out);
    if (chip <= 0 || gone >= 1) continue;
    const u = s.get(th.arrows);
    const op = 1 - gone;
    const bob = Math.sin(v.life * 1.6 + th.y) * 3;
    const y = th.y + bob - (1 - smooth(chip)) * 40;
    const r = 62;
    th.bits.forEach((b, k) => {
      const each = clamp01(u * (th.bits.length + 0.6) - k * 1) / 1;
      const pts = arrowPts(CHIP_X + r - 6, y, b);
      out.push(<Arrow key={`${th.word}-a${k}`} pts={pts} u={each} color={th.color} dashed={th.query} op={op * (th.word === 'cat' ? 1 - v.struckCat : 1)} part={part === 'line' ? 'line' : 'head'} />);
      if (part === 'top' && th.word === 'cat' && v.h123 > 0) {
        const mid = pts[Math.floor(pts.length * 0.22)];
        out.push(
          <Txt key={`h${k}`} x={mid.x} y={mid.y - 12} size={24} anchor="middle" family={mono} color={th.color} opacity={v.h123 * clamp01(each * 3)}>
            {`h${k + 1}`}
          </Txt>,
        );
      }
    });
    const struck = th.word === 'cat' ? v.struckCat : th.word === 'fox' ? v.foxStruck : 0;
    if (part === 'line') continue;
    out.push(
      <g key={th.word} opacity={op * clamp01(chip * 2)}>
        <Item x={CHIP_X} y={y} r={r * (0.6 + 0.4 * smooth(chip))} color={th.color} dashed={th.query} textColor={th.query ? th.color : '#0b1020'} textSize={34}>
          {th.query ? `${th.word === 'catq' ? 'cat' : th.word}?` : th.word}
        </Item>
        <Struck x={CHIP_X} y={y} w={r * 2 + 24} h={r * 2 + 24} u={struck} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  const foxWob = Math.sin(v.life * 18) * 4 * bump(clamp01((v.life - voice.on(7, 'bits')) / 1.2));
  const blameAt = (k: number) => clamp01(v.blame * 3.2 - k * 1.1);
  const ringBlame = 1 - v.blameOut;
  return (
    <g>
      <Board v={v} />
      <Throws v={v} s={s} part="line" />
      <Grid v={v} />
      {/* rings */}
      <CellRing i={9} color="#fbbf24" op={v.ring9} width={6} />
      {BITS.cat.map((b, k) => (
        <CellRing key={`c${b}`} i={b} color={mix(INK, RIGHT, clamp01(v.catGreen * 3 - k))} op={v.lookRing} />
      ))}
      <CellRing i={17} color={RIGHT} op={v.foxGreen} />
      <CellRing i={4} color={LOST} op={v.foxRed} wobble={foxWob} width={6} />
      <CellRing i={11} color={LOST} op={v.foxRed} wobble={-foxWob} width={6} />
      {BITS.cow.map((b, k) => (
        <CellRing key={`w${b}`} i={b} color={RIGHT} op={clamp01(v.cowGreen * 3 - k)} />
      ))}
      {/* bit 9 is shared */}
      <Badge x={cx(9) - 22} y={cellY(9) + CS - 18} word="cat" color={WORD.cat} op={v.badgeCat} />
      <Badge x={cx(9) + 24} y={cellY(9) + CS - 18} word="dog" color={WORD.dog} op={v.badgeDog} />
      {/* cow's bits were lit by three other words */}
      {(['cat', 'dog', 'fish'] as const).map((w, k) => {
        const p = blameAt(k);
        if (p <= 0) return null;
        const b = BITS.cow[k];
        const e = smooth(p);
        const x = lerp(CHIP_X - 120 + k * 120, cx(b), e);
        const y = lerp(470, cellY(b) + CS - 18, e) - Math.sin(Math.PI * e) * 60;
        return <Badge key={w} x={x} y={y} word={w} color={WORD[w]} op={clamp01(p * 3) * ringBlame} />;
      })}
      <Throws v={v} s={s} part="top" />

      {/* words on the left */}
      <Txt x={300} y={116} size={34} anchor="middle" weight={800} opacity={v.db}>
        24 bits
        <tspan x={300} dy={40} fontSize={30} fontWeight={600} fill={SOFT}>
          = the whole database
        </tspan>
        <tspan x={300} dy={34} fontSize={24} fontWeight={600} fill={DIM}>
          all 0, an example size
        </tspan>
      </Txt>
      {v.seen > 0.01 && (
        <g opacity={v.seen}>
          <rect x={150} y={300} width={300} height={76} rx={38} fill="#1b2436" stroke="#4b5d80" strokeWidth={2.5} />
          <path d="M260 374 l-14 26 l34 -26 Z" fill="#1b2436" stroke="#4b5d80" strokeWidth={2.5} strokeLinejoin="round" />
          <rect x={244} y={368} width={40} height={8} fill="#1b2436" />
          <Txt x={300} y={349} size={32} anchor="middle">
            have I seen this?
          </Txt>
        </g>
      )}
      <Txt x={300} y={420} size={24} anchor="middle" color={DIM} opacity={v.hashTag}>
        hash = scramble a word
        <tspan x={300} dy={30}>
          into a bit number
        </tspan>
      </Txt>
      <Txt x={300} y={440} size={44} anchor="middle" weight={800} opacity={v.three}>
        3 hashes → 3 bits
      </Txt>
      <Txt x={300} y={128} size={28} anchor="middle" color={LOST} opacity={v.notKept}>
        the word itself is not kept
      </Txt>
      <Txt x={300} y={500} size={30} anchor="middle" color="#fbbf24" weight={700} opacity={v.watch9}>
        watch bit 9
      </Txt>
      <Txt x={300} y={200} size={34} anchor="middle" weight={700} color="#fbbf24" opacity={v.bit9}>
        bit 9: cat and dog
      </Txt>
      <Txt x={300} y={290} size={52} anchor="middle" weight={800} opacity={v.shared}>
        2 words, 1 bit
        <tspan x={300} dy={46} fontSize={28} fontWeight={600} fill={SOFT}>
          bit 9 is shared, still just 1
        </tspan>
      </Txt>
      <Txt x={300} y={140} size={28} anchor="middle" color={SOFT} opacity={v.look}>
        same hashes, just look
      </Txt>
      <Txt x={300} y={392} size={30} anchor="middle" color={RIGHT} weight={700} opacity={v.all3}>
        all 3 lit
      </Txt>
      {v.probably > 0.01 && (
        <Txt x={300} y={466} size={56 + 8 * bump(v.probPulse)} anchor="middle" weight={800} color={RIGHT} opacity={v.probably}>
          probably <tspan fontSize={36} fill={INK}>yes</tspan>
        </Txt>
      )}
      <Txt x={300} y={400} size={34} anchor="middle" color={RIGHT} weight={700} opacity={v.lit17}>
        17 lit
      </Txt>
      <Txt x={300} y={452} size={34} anchor="middle" color={LOST} weight={700} opacity={v.dark}>
        4 and 11 dark
      </Txt>
      <Txt x={300} y={420} size={40} anchor="middle" weight={800} color={LOST} opacity={v.proof}>
        1 dark bit
        <tspan x={300} dy={50}>
          = definitely not
        </tspan>
      </Txt>
      <Txt x={300} y={140} size={30} anchor="middle" weight={700} color={INK} opacity={v.noFalse}>
        never a false “no”
      </Txt>
      <Txt x={300} y={140} size={24} anchor="middle" color={DIM} opacity={clamp01((v.life - voice.on(7, 'Query')) / 0.5) * (1 - clamp01((v.life - voice.on(8, 'never#2')) / 0.4))}>
        fox: an example word
      </Txt>
      <Txt x={300} y={140} size={24} anchor="middle" color={DIM} opacity={clamp01((v.life - voice.on(9, 'Query')) / 0.5) * (1 - clamp01((v.life - voice.on(11, 'tune')) / 0.4))}>
        cow: an example word
      </Txt>
      {v.cowYes > 0.01 && (
        <g opacity={v.cowYes}>
          <Txt x={300} y={420} size={48} anchor="middle" weight={800} color={mix(RIGHT, LOST, v.cowRed)}>
            probably <tspan fontSize={34} fill={INK}>yes</tspan>
          </Txt>
          {v.cowRed > 0 && <line x1={150} y1={404} x2={150 + 300 * v.cowRed} y2={404} stroke={LOST} strokeWidth={6} strokeLinecap="round" />}
        </g>
      )}
      <Txt x={300} y={482} size={30} anchor="middle" color={LOST} weight={700} opacity={v.never * (1 - v.falsePos)}>
        nobody inserted cow
      </Txt>
      <Txt x={300} y={482} size={30} anchor="middle" color={LOST} weight={700} opacity={v.falsePos}>
        false positive
      </Txt>
      <Leak v={v} />
    </g>
  );
}

/** the two leak figures, drawn to scale */
function Leak({ v }: { v: V }) {
  if (v.mk <= 0.01) return null;
  const W = 360 / 0.3; // px for 100 %
  const rows = [
    { name: '3 bits per word', sub: '8 words in 24 bits', leak: LEAK3, txt: '25%', color: LOST, u: v.row3, y: 200 },
    { name: '8 bits per word', sub: '', leak: LEAK8, txt: '2%', color: RIGHT, u: v.row8, y: 340 },
  ];
  return (
    <g>
      <Txt x={70} y={100} size={30} color={SOFT} opacity={v.mk}>
        m = bits, k = hashes
      </Txt>
      {rows.map((r) =>
        r.u > 0.01 ? (
          <g key={r.name} opacity={clamp01(r.u * 2)}>
            <Txt x={70} y={r.y} size={30} weight={700}>
              {r.name}
              {r.sub && (
                <tspan fontSize={22} fill={DIM} dx={12}>
                  {r.sub}
                </tspan>
              )}
            </Txt>
            <rect x={70} y={r.y + 18} width={Math.max(4, W * r.leak * smooth(r.u))} height={54} rx={8} fill={r.color} />
            <Txt x={70 + W * r.leak * smooth(r.u) + 18} y={r.y + 66} size={r.txt === '2%' ? 80 : 64} weight={800} color={r.color}>
              {r.txt}
            </Txt>
          </g>
        ) : null,
      )}
      <Txt x={70} y={480} size={34} weight={800} color={RIGHT} opacity={v.certain}>
        “no” stays certain
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
