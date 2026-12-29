// Sealed and Wrapped, chapter 4: one big plot of true length against the size an observer sees. A plain diagonal
// (length leaks) turns into the padding staircase drawn from the spec's own calc_padded_len; a message is typed up
// it, 24 example messages collapse into 11 sizes, and the 99-byte floor is priced out.
import { Player, Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  ALICE,
  AUTH,
  BLUR,
  BOB,
  CastDefs,
  DIM,
  EventCard,
  GREEN,
  Halo,
  INK,
  Label,
  Lens,
  MONO,
  NONCE,
  RED,
  UI,
  clamp,
  lerp,
  mix,
  smooth,
  span,
  stag,
} from './cast';
import type { CardRow } from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-sealed-and-wrapped-4';

// ───────────── calc_padded_len, as the spec writes it ─────────────
function calcPaddedLen(len: number): number {
  if (len <= 32) return 32;
  const nextPower = 1 << (Math.floor(Math.log2(len - 1)) + 1);
  const chunk = nextPower <= 256 ? 32 : nextPower / 8;
  return chunk * (Math.floor((len - 1) / chunk) + 1);
}
if (calcPaddedLen(1) !== 32 || calcPaddedLen(32) !== 32 || calcPaddedLen(33) !== 64 || calcPaddedLen(257) !== 320) {
  throw new Error('calc_padded_len self-test failed');
}

// ───────────── data ─────────────
const TYPED = 'meet me at the old bridge at midnight, bring the key';
const LENS = [3, 9, 14, 20, 26, 31, 33, 41, 47, 58, 64, 70, 88, 96, 120, 130, 150, 190, 220, 260, 300, 340, 420, 500];
const BUCKETS = [...new Set(LENS.map(calcPaddedLen))].sort((a, b) => a - b);
const COUNTS = BUCKETS.map((b) => LENS.filter((l) => calcPaddedLen(l) === b).length);
const RANK = LENS.map((l, i) => LENS.slice(0, i).filter((m) => calcPaddedLen(m) === calcPaddedLen(l)).length);
if (LENS.length !== 24 || BUCKETS.length !== 11 || COUNTS.join() !== '6,5,3,1,2,1,1,2,1,1,1') throw new Error('bucket counts are wrong');
const STEP_LABELS = [32, 64, 96, 128, 160, 192, 224, 256, 320, 384, 448, 512];

// ───────────── plot ─────────────
const PL = { x: 170, y: 70, w: 820, h: 440 };
const HIST_X = 1030;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const axes = tl.channel('axes', 0);
  const diag = tl.channel('diag', 0);
  const keeps = tl.channel('keeps', 0);
  const yes = tl.channel('yes', 0);
  const never = tl.channel('never', 0);
  const lens = tl.channel('lens', 0);
  const lensO = tl.channel('lensO', 0);
  const stair = tl.channel('stair', 0);
  const spec = tl.channel('spec', 0);
  const lift = tl.channel('lift', 0);
  const floorO = tl.channel('floorO', 1);
  const pairO = tl.channel('pairO', 1);
  const typed = tl.channel('typed', 0); // characters typed
  const typeO = tl.channel('typeO', 0);
  const jump = tl.channel('jump', 0);
  const l2b = tl.channel('l2b', 0);
  const glow = tl.channel('glow', 0);
  const zoom = tl.channel('zoom', 0);
  const dom = tl.channel('dom', 0);
  const steps = tl.channel('steps', 0); // how many step labels
  const plus32 = tl.channel('plus32', 0);
  const bigger = tl.channel('bigger', 0);
  const drops = tl.channel('drops', 0);
  const exampleO = tl.channel('exampleO', 0);
  const collapse = tl.channel('collapse', 0);
  const counts = tl.channel('counts', 0);
  const camo = tl.channel('camo', 0);
  const histO = tl.channel('histO', 1);
  const plot = tl.channel('plot', { x: PL.x, y: PL.y, k: 1 });
  const ver = tl.channel('ver', 0);
  const nonce = tl.channel('nonce', 0);
  const mac = tl.channel('mac', 0);
  const bucket = tl.channel('bucket', 0);
  const sum = tl.channel('sum', 0);
  const b64 = tl.channel('b64', 0);
  const floorBar = tl.channel('floorBar', 1);
  const quote = tl.channel('quote', 0);
  const novel = tl.channel('novel', 0);
  const ayes = tl.channel('ayes', 0);
  const card = tl.channel('card', 0);
  const still = tl.channel('still', 0);
  const hFrom = tl.channel('hFrom', 0);
  const hTo = tl.channel('hTo', 0);
  const hWhen = tl.channel('hWhen', 0);
  const nSender = tl.channel('nSender', 0);
  const nTime = tl.channel('nTime', 0);
  const nRecip = tl.channel('nRecip', 0);

  // line 0: a cipher alone keeps the length
  tl.tween(axes, 1, { at: 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(diag, 1, { at: 0.3, dur: 1.4, ease: ease.draw });
  tl.tween(keeps, 1, { at: voice.on(0, 'its size') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(yes, 1, { at: voice.on(0, 'Yes') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(never, 1, { at: voice.on(0, 'I never') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(lensO, 1, { at: voice.on(0, 'patient') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lens, 1, { at: voice.on(0, 'tell them apart') - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(lensO, 0, { at: voice.at(1) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(keeps, 0, { at: voice.at(1) + 0.6, dur: 0.5, ease: ease.move });

  // line 1: the staircase from the spec; everything rounds up
  tl.tween(dom, 1, { at: voice.on(1, 'never sends') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(stair, 1, { at: voice.on(1, 'staircase') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(spec, 1, { at: voice.on(1, 'actual padding') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lift, 1, { at: voice.on(1, 'rounded up') - 0.1, dur: 1.0, ease: ease.move });

  // line 2: typing up the first step, then a jump
  const l2 = voice.at(2);
  tl.tween(pairO, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(spec, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(typeO, 1, { at: l2 + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(typed, 32, { at: voice.on(2, 'being typed'), dur: voice.after(2, 'nothing changes') - voice.on(2, 'being typed'), ease: ease.linear });
  tl.set(typed, 33, voice.on(2, 'one more'));
  tl.tween(jump, 1, { at: voice.on(2, 'character') - 0.2, dur: 0.7, ease: ease.pop });
  tl.tween(l2b, 1, { at: voice.on(2, 'character') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(glow, 1, { at: voice.on(2, 'sixty-four') - 0.1, dur: 0.4, ease: ease.enter });

  // line 3: only the steps; zoom out; the steps get bigger
  const l3 = voice.at(3);
  tl.tween(typeO, 0, { at: l3 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(glow, 0, { at: l3 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(floorO, 0, { at: voice.on(3, 'never sees') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(zoom, 1, { at: voice.on(3, 'Up to') - 0.2, dur: 1.5, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(3, 'thirty-two#2') - 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(steps, 2, { at: voice.on(3, 'sixty-four') - 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(steps, 3, { at: voice.on(3, 'ninety-six') - 0.1, dur: 0.3, ease: ease.linear });
  tl.tween(steps, 8, { at: voice.after(3, 'ninety-six'), dur: 0.9, ease: ease.linear });
  tl.tween(plus32, 1, { at: voice.on(3, 'climb by') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bigger, 1, { at: voice.on(3, 'steps get bigger') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(steps, 12, { at: voice.on(3, 'steps get bigger') - 0.1, dur: 0.8, ease: ease.linear });

  // line 4: 24 messages collapse into 11 sizes
  const l4 = voice.at(4);
  tl.tween(plus32, 0, { at: l4 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(bigger, 0, { at: l4 + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(exampleO, 1, { at: voice.on(4, 'twenty-four') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(drops, 1, { at: voice.on(4, 'twenty-four'), dur: 3.0, ease: ease.linear });
  tl.tween(collapse, 1, { at: voice.on(4, 'collapse') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(counts, 1, { at: voice.on(4, 'eleven') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(camo, 1, { at: voice.on(4, 'crowd') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5: the floor price
  const l5 = voice.at(5);
  tl.tween(histO, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(exampleO, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(plot, { x: 120, y: 60, k: 0.5 }, { at: l5 + 0.1, dur: 1.1, ease: ease.move });
  tl.tween(ver, 1, { at: voice.on(5, 'version') - 0.1, dur: 0.4, ease: ease.pop });
  tl.tween(nonce, 1, { at: voice.on(5, 'nonce') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mac, 1, { at: voice.on(5, 'mac') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bucket, 1, { at: voice.on(5, 'smallest bucket') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(5, 'ninety-nine') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(b64, 1, { at: voice.on(5, 'one hundred') - 0.1, dur: 0.6, ease: ease.enter });

  // line 6: a novel still looks bigger than a yes
  const l6 = voice.at(6);
  tl.tween(floorBar, 0, { at: l6 + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(plot, { x: PL.x, y: PL.y, k: 1 }, { at: l6 + 0.7, dur: 1.1, ease: ease.move });
  tl.tween(quote, 1, { at: voice.on(6, 'padding only') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(novel, 1, { at: voice.on(6, 'novel') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(ayes, 1, { at: voice.on(6, 'yes') - 0.2, dur: 0.5, ease: ease.pop });

  // line 7: the envelope still talks
  const l7 = voice.at(7);
  tl.tween(quote, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(novel, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(ayes, 0, { at: l7, dur: 0.5, ease: ease.move });
  tl.tween(plot, { x: 110, y: 64, k: 0.3 }, { at: l7, dur: 1.1, ease: ease.move });
  tl.tween(card, 1, { at: voice.on(7, 'sealed') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(still, 1, { at: voice.on(7, 'envelope') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hFrom, 1, { at: voice.on(7, 'sender') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hTo, 1, { at: voice.on(7, 'recipient') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hWhen, 1, { at: voice.on(7, 'time') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nSender, 1, { at: voice.on(7, 'hides the sender') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nTime, 1, { at: voice.on(7, 'blurs the time') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nRecip, 1, { at: voice.on(7, 'not the recipient') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, life, dom, axes, diag, keeps, yes, never, lens, lensO, stair, spec, lift, floorO, pairO, typed, typeO, jump, l2b, glow,
    zoom, steps, plus32, bigger, drops, exampleO, collapse, counts, camo, histO, plot, ver, nonce, mac, bucket, sum, b64,
    floorBar, quote, novel, ayes, card, still, hFrom, hTo, hWhen, nSender, nTime, nRecip,
  };
}
const scene = buildScene();

function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life) * voice.duration;
  const axes = s.get(scene.axes);
  const diag = s.get(scene.diag);
  const keeps = s.get(scene.keeps);
  const yes = s.get(scene.yes);
  const never = s.get(scene.never);
  const lens = smooth(s.get(scene.lens));
  const lensO = s.get(scene.lensO);
  const stair = smooth(s.get(scene.stair));
  const spec = s.get(scene.spec);
  const lift = smooth(s.get(scene.lift));
  const floorO = s.get(scene.floorO);
  const pairO = s.get(scene.pairO);
  const typed = s.get(scene.typed);
  const typeO = s.get(scene.typeO);
  const jump = s.get(scene.jump);
  const l2b = s.get(scene.l2b);
  const glow = s.get(scene.glow);
  const zoom = smooth(s.get(scene.zoom));
  const dom = smooth(s.get(scene.dom));
  const steps = s.get(scene.steps);
  const plus32 = s.get(scene.plus32);
  const bigger = s.get(scene.bigger);
  const drops = s.get(scene.drops);
  const exampleO = s.get(scene.exampleO);
  const collapse = smooth(s.get(scene.collapse));
  const counts = s.get(scene.counts);
  const camo = s.get(scene.camo);
  const histO = s.get(scene.histO);
  const plot = s.get(scene.plot);
  const ver = s.get(scene.ver);
  const nonce = s.get(scene.nonce);
  const mac = s.get(scene.mac);
  const bucket = smooth(s.get(scene.bucket));
  const sum = s.get(scene.sum);
  const b64 = s.get(scene.b64);
  const floorBar = s.get(scene.floorBar);
  const quote = s.get(scene.quote);
  const novel = smooth(s.get(scene.novel));
  const ayes = s.get(scene.ayes);
  const cardU = smooth(s.get(scene.card));
  const still = s.get(scene.still);
  const hFrom = s.get(scene.hFrom);
  const hTo = s.get(scene.hTo);
  const hWhen = s.get(scene.hWhen);
  const nSender = s.get(scene.nSender);
  const nTime = s.get(scene.nTime);
  const nRecip = s.get(scene.nRecip);
  const breathe = 0.5 + 0.5 * Math.sin(t * 2);

  const xMax = lerp(lerp(24, 72, dom), 540, zoom);
  const yMax = lerp(lerp(30, 104, dom), 560, zoom);
  const sx = (len: number) => PL.x + (len / xMax) * PL.w;
  const sy = (v: number) => PL.y + PL.h - (v / yMax) * PL.h;
  const yOf = (len: number) => lerp(len, calcPaddedLen(Math.max(1, Math.ceil(len - 1e-9))), stair);
  const big = plot.k > 0.9; // labels only while the plot is full size
  const labelO = clamp((plot.k - 0.9) * 10);

  // the staircase (or diagonal), sampled at every byte, risers included
  const pts: string[] = [];
  const nMax = Math.min(512, Math.ceil(xMax)); // the last step drawn is the 512 one: the next would leave the plot
  pts.push(`${sx(0).toFixed(1)},${sy(lerp(0, 32, stair)).toFixed(1)}`);
  for (let n = 1; n <= nMax; n++) {
    const a = n - 1 + 0.001;
    pts.push(`${sx(a).toFixed(1)},${sy(lerp(a, calcPaddedLen(n), stair)).toFixed(1)}`);
    pts.push(`${sx(n).toFixed(1)},${sy(lerp(n, calcPaddedLen(n), stair)).toFixed(1)}`);
  }
  const curveD = 'M' + pts.join(' L');

  // the typed message
  const nTyped = Math.floor(typed);
  const dotLen = Math.max(1, nTyped);
  const dotY = nTyped >= 33 ? lerp(32, 64, clamp(jump)) : 32;
  const tf = `translate(${plot.x},${plot.y}) scale(${plot.k}) translate(${-PL.x},${-PL.y})`;

  // the floor-price bar
  const FB = { x: 140, y: 420, w: 1000, h: 64 };
  const bw = FB.w / 99;
  const seg = (a: number, n: number) => ({ x: FB.x + a * bw, w: n * bw });
  const fbO = floorBar;

  const cardRows: CardRow[] = [
    { label: 'pubkey', value: '82f1…b7d9', hot: hFrom },
    { label: 'tags', value: '[["p","6b0d…8e2f"]]', hot: hTo },
    { label: 'created_at', value: '1700003340', hot: hWhen },
    { label: 'content', value: 'Av72GFAMX9E+yAuEp', locked: 1, n: 18, lock: 1 },
    { label: 'sig', value: 'aa91…' },
  ];
  const CARD = { x: 400, y: 130, w: 600 };
  const rowY = (i: number) => CARD.y + 64 + 28 + i * 56;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── the plot ── */}
      <g transform={tf}>
        {/* axes */}
        <line x1={PL.x} y1={PL.y + PL.h} x2={lerp(PL.x, PL.x + PL.w + 20, axes)} y2={PL.y + PL.h} stroke="#6b7586" strokeWidth={2.5} />
        <line x1={PL.x} y1={PL.y + PL.h} x2={PL.x} y2={lerp(PL.y + PL.h, PL.y - 10, axes)} stroke="#6b7586" strokeWidth={2.5} />
        {/* the true-length floor (the old diagonal) */}
        {stair > 0.01 && floorO > 0.01 && (
          <line x1={sx(0)} y1={sy(0)} x2={sx(Math.min(xMax, yMax))} y2={sy(Math.min(xMax, yMax))} stroke={DIM} strokeWidth={2} strokeDasharray="4 7" opacity={0.7 * floorO} />
        )}
        {/* the line itself */}
        <path d={curveD} fill="none" stroke={BLUR} strokeOpacity={0.18 + 0.1 * glow} strokeWidth={18} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - diag} />
        <path d={curveD} fill="none" stroke={mix(INK, BLUR, stair)} strokeWidth={4} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - diag} />
        {/* the 64 step lights up */}
        {glow > 0.01 && <line x1={sx(32)} y1={sy(64)} x2={sx(64)} y2={sy(64)} stroke="#ffd2a8" strokeWidth={8} strokeLinecap="round" opacity={glow * (0.7 + 0.3 * breathe)} />}
        {/* a light running up the steps: always alive */}
        {stair > 0.5 && big && (() => {
          const f = (t * 0.07) % 1;
          const len = 1 + f * (xMax - 1);
          return <circle cx={sx(len)} cy={sy(yOf(len))} r={5} fill="#fff4e6" opacity={0.7 * labelO} />;
        })()}
      </g>
      {/* axis names */}
      <Label x={PL.x + PL.w + 10} y={PL.y + PL.h - 16} text="true length" color={DIM} fs={26} anchor="end" o={axes * labelO * (1 - cardU)} />
      <Label x={PL.x + 16} y={PL.y + 4} text="size the observer sees" color={DIM} fs={26} o={axes * labelO * (1 - cardU)} />
      <Label x={sx(7)} y={sy(19)} text="a cipher alone keeps the length" color={INK} fs={28} anchor="middle" o={keeps} />

      {/* the pair: "Yes" and "I never loved you" */}
      {big && pairO > 0.01 && (
        <g opacity={pairO * labelO}>
          {[
            { len: 3, u: yes, text: dom > 0.3 ? '“Yes” = 3' : '“Yes” = 3 bytes', dy: -24 },
            { len: 17, u: never, text: dom > 0.3 ? '“I never loved you” = 17' : '“I never loved you” = 17 bytes', dy: -24 },
          ].map((p, i) => {
            if (p.u <= 0.01) return null;
            const fromY = p.len;
            const y = lerp(yOf(fromY), 32, lift);
            const cx = sx(p.len);
            const cy = sy(y);
            return (
              <g key={i} opacity={clamp(p.u)}>
                <Halo id={ID} name="white" x={cx} y={cy} r={30} />
                <circle cx={cx} cy={cy} r={10} fill={INK} stroke={BLUR} strokeWidth={stair > 0.5 ? 3 : 0} />
                {lift < 0.99 && (
                  <text x={cx + 16} y={cy + p.dy} fill={INK} fontSize={28} fontWeight={600} fontFamily={UI} opacity={1 - lift}>
                    {p.text}
                  </text>
                )}
                {lift > 0.01 && (
                  <text
                    x={i === 0 ? cx + 14 : cx}
                    y={i === 0 ? cy + 46 : cy - 26}
                    textAnchor={i === 0 ? 'start' : 'middle'}
                    fill={INK}
                    fontSize={28}
                    fontWeight={600}
                    fontFamily={UI}
                    opacity={lift}
                  >
                    {p.text}
                  </text>
                )}
                {/* the observer reads the height */}
                {lens * lensO > 0.01 && (
                  <g opacity={lens * lensO}>
                    <line x1={PL.x} y1={cy} x2={cx - 12} y2={cy} stroke={RED} strokeWidth={2} strokeDasharray="5 5" />
                    <text x={PL.x - 12} y={cy + 8} textAnchor="end" fill={RED} fontSize={24} fontWeight={650} fontFamily={UI}>
                      {p.len}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
      <Lens id={ID} x={lerp(sx(12), PL.x + 70, lens)} y={lerp(sy(24), sy(10), lens)} r={44} glow={lens} o={lensO * pairO} />

      {/* the floor dots, lifted to their step */}
      {big && stair > 0.01 && pairO > 0.01 && (
        <g opacity={pairO * stair}>
          {Array.from({ length: 17 }, (_, k) => {
            const len = 4 * (k + 1) - 1;
            if (len === 3 || len === 17 || len > 70) return null;
            const u = smooth(stag(lift, k, 17, 0.4));
            return <circle key={k} cx={sx(len)} cy={sy(lerp(len, calcPaddedLen(len), u))} r={5} fill={DIM} opacity={0.9} />;
          })}
        </g>
      )}
      {spec > 0.01 && (
        <g opacity={spec}>
          <rect x={PL.x + 30} y={PL.y + 40} width={430} height={56} rx={12} fill="#1b1611" stroke={BLUR} strokeWidth={2} />
          <text x={PL.x + 50} y={PL.y + 77} fill={BLUR} fontSize={26} fontFamily={MONO}>
            calc_padded_len, from the spec
          </text>
        </g>
      )}
      <Label x={sx(36)} y={sy(50)} text="rounded up to the next step" color={BLUR} fs={28} o={lift * pairO} />

      {/* ── line 2: typing ── */}
      {typeO > 0.01 && (
        <g opacity={typeO}>
          <text x={PL.x + 34} y={PL.y + 64} fontSize={30} fontFamily={MONO}>
            <tspan fill={INK}>{TYPED.slice(0, Math.min(32, nTyped))}</tspan>
            {nTyped >= 33 && <tspan fill={BLUR} fontWeight={700}>{TYPED[32]}</tspan>}
            <tspan fill={INK} opacity={Math.sin(t * 8) > 0 ? 0.9 : 0.15}>▏</tspan>
          </text>
          <Label x={PL.x + 34} y={PL.y + 104} text="an example message" color={DIM} fs={22} weight={400} />
          {nTyped > 0 && (
            <g>
              <Halo id={ID} name="blur" x={sx(dotLen)} y={sy(dotY)} r={44} />
              <circle cx={sx(dotLen)} cy={sy(dotY)} r={11} fill="#ffffff" stroke={BLUR} strokeWidth={3} />
              <line x1={sx(dotLen)} y1={sy(dotY) + 14} x2={sx(dotLen)} y2={PL.y + PL.h} stroke={DIM} strokeWidth={1.5} strokeDasharray="3 5" />
            </g>
          )}
          {nTyped > 0 && (
            <text x={sx(16)} y={sy(32) - 26} textAnchor="middle" fill={INK} fontSize={30} fontWeight={650} fontFamily={UI}>
              {Math.min(32, nTyped)} bytes → 32
            </text>
          )}
          <text x={sx(52)} y={sy(64) - 30} textAnchor="middle" fill={BLUR} fontSize={30} fontWeight={700} fontFamily={UI} opacity={l2b}>
            32 + 1 = 33 bytes → 64
          </text>
        </g>
      )}

      {/* ── line 3: the steps, labelled ── */}
      {big && steps > 0.01 && (
        <g opacity={labelO * (1 - collapse)}>
          {STEP_LABELS.map((v, i) => {
            const u = clamp(steps - i);
            if (u <= 0.01) return null;
            const lo = i === 0 ? 0 : STEP_LABELS[i - 1];
            const cx = sx((lo + v) / 2);
            return (
              <text key={v} x={cx} y={sy(v) - 12} textAnchor="middle" fill={i >= 8 ? '#ffd2a8' : INK} fontSize={22} fontWeight={650} fontFamily={UI} opacity={u}>
                {v}
              </text>
            );
          })}
        </g>
      )}
      <Label x={PL.x + 34} y={PL.y + 50} text="32, 64, 96 … 256: each step +32" color={INK} fs={28} o={plus32} />
      <Label x={PL.x + 34} y={PL.y + 92} text="above 256 the steps get bigger" color="#ffd2a8" fs={28} o={bigger} />

      {/* ── line 4: 24 messages ── */}
      {drops > 0.01 && histO > 0.01 && (
        <g opacity={histO}>
          {BUCKETS.map((b, k) => {
            const n = COUNTS[k];
            const w = n * 17 + 12;
            return (
              <g key={b} opacity={collapse}>
                <rect x={HIST_X - 12} y={sy(b) - 10} width={w} height={20} rx={10} fill={BLUR} opacity={0.18 + (n >= 3 ? 0.3 * camo * (0.7 + 0.3 * breathe) : 0)} />
                {n >= 3 && camo > 0.01 && <Halo id={ID} name="blur" x={HIST_X + w / 2 - 12} y={sy(b)} r={w * 0.8} o={camo * 0.6} />}
                <text x={HIST_X + w + 6} y={sy(b) + 7} fill={INK} fontSize={20} fontWeight={600} fontFamily={UI} opacity={counts}>
                  {b} ×{n}
                </text>
              </g>
            );
          })}
          {LENS.map((len, i) => {
            const u = stag(drops, i, 24, 0.3);
            if (u <= 0.01) return null;
            const fall = smooth(u);
            const x = lerp(sx(len), HIST_X + RANK[i] * 17, collapse);
            const y = lerp(lerp(PL.y - 30, sy(len), clamp(fall * 1.6)), sy(calcPaddedLen(len)), clamp(fall * 1.6 - 0.6) / 1);
            return <circle key={i} cx={x} cy={y} r={7} fill="#ffffff" stroke={BLUR} strokeWidth={2.5} opacity={clamp(u * 3)} />;
          })}
          <Label x={HIST_X - 12} y={PL.y + PL.h + 36} text="what the observer sees" color={DIM} fs={22} weight={400} o={collapse * 0} />
        </g>
      )}
      <Label x={PL.x + 34} y={PL.y + 50} text="example lengths, not measured" color={DIM} fs={22} weight={400} o={exampleO * (1 - counts)} />
      {counts > 0.01 && (
        <g opacity={counts * histO}>
          <text x={PL.x + 34} y={PL.y + 56} fontSize={32} fontFamily={UI}>
            <tspan fill={INK} fontWeight={700}>24 messages → 11 observed sizes</tspan>
          </text>
          <Label x={PL.x + 34} y={PL.y + 92} text="example lengths, not measured" color={DIM} fs={22} weight={400} />
        </g>
      )}

      {/* ── line 5: the floor price ── */}
      {ver > 0.01 && fbO > 0.01 && (
        <g opacity={fbO}>
          {/* the smallest step glows in the small plot */}
          <line x1={plot.x + 0} y1={plot.y + (PL.h - (32 / yMax) * PL.h) * plot.k} x2={plot.x + (32 / xMax) * PL.w * plot.k} y2={plot.y + (PL.h - (32 / yMax) * PL.h) * plot.k} stroke="#ffd2a8" strokeWidth={6} strokeLinecap="round" opacity={bucket > 0 ? 1 - bucket : 0.9} />
          <rect x={seg(0, 1).x} y={FB.y} width={seg(0, 1).w + 2} height={FB.h} rx={2} fill="#e2e8f0" opacity={ver} />
          <rect x={seg(1, 32).x + 2} y={FB.y} width={seg(1, 32).w - 3} height={FB.h} rx={8} fill={mix('#141826', NONCE, 0.65)} opacity={nonce} />
          <rect x={seg(67, 32).x + 2} y={FB.y} width={seg(67, 32).w - 2} height={FB.h} rx={8} fill={mix('#141826', AUTH, 0.65)} opacity={mac} />
          {bucket > 0.01 && (() => {
            const fromX = plot.x;
            const fromY = plot.y + (PL.h - (32 / yMax) * PL.h) * plot.k;
            const fromW = (32 / xMax) * PL.w * plot.k;
            const x = lerp(fromX, seg(33, 34).x + 2, bucket);
            const y = lerp(fromY - 4, FB.y, bucket);
            const w = lerp(fromW, seg(33, 34).w - 3, bucket);
            const h = lerp(8, FB.h, bucket);
            return <rect x={x} y={y} width={w} height={h} rx={8} fill={mix('#141826', BLUR, 0.7)} />;
          })()}
          {bucket > 0.99 && <rect x={FB.x + ((t * 0.3) % 1) * FB.w - 30} y={FB.y - 3} width={60} height={FB.h + 6} rx={10} fill="#ffffff" opacity={0.16} />}
          <text x={FB.x} y={FB.y - 16} fontSize={24} fontFamily={UI} opacity={ver}>
            <tspan fill={INK} fontWeight={650}>version 02 · 1 byte</tspan>
          </text>
          <Label x={seg(1, 32).x + seg(1, 32).w / 2} y={FB.y + FB.h + 36} text="nonce 32" color={NONCE} fs={26} anchor="middle" o={nonce} />
          <Label x={seg(33, 34).x + seg(33, 34).w / 2} y={FB.y + FB.h + 36} text="smallest bucket 32 + 2" color={BLUR} fs={26} anchor="middle" o={span(bucket, 0.6, 1)} />
          <Label x={seg(67, 32).x + seg(67, 32).w / 2} y={FB.y + FB.h + 36} text="mac 32" color={AUTH} fs={26} anchor="middle" o={mac} />
          <text x={900} y={136} textAnchor="middle" fontSize={40} fontFamily={UI} opacity={sum}>
            <tspan fill={INK}>1 + 32 + 34 + 32 =</tspan>
          </text>
          <text x={900} y={262} textAnchor="middle" fontSize={40} fontFamily={UI} opacity={sum}>
            <tspan fill={INK} fontSize={110} fontWeight={700}>99</tspan>
            <tspan fill={DIM} fontSize={36}> bytes</tspan>
          </text>
          <text x={900} y={322} textAnchor="middle" fontSize={32} fontFamily={UI} opacity={b64}>
            <tspan fill={DIM}>= </tspan>
            <tspan fill={GREEN} fontWeight={700}>132</tspan>
            <tspan fill={DIM}> base64 characters</tspan>
          </text>
        </g>
      )}

      {/* ── line 6: a yes, a novel ── */}
      {quote > 0.01 && (
        <text x={PL.x + 34} y={PL.y + 56} fontSize={28} fontStyle="italic" fontFamily={UI} fill={INK} opacity={quote}>
          <tspan x={PL.x + 34}>“padding only partially obscures</tspan>
          <tspan x={PL.x + 34} dy={38}>true message length”</tspan>
        </text>
      )}
      {ayes > 0.01 && big && (
        <g opacity={ayes}>
          <circle cx={sx(3)} cy={sy(32)} r={11} fill="#ffffff" stroke={BLUR} strokeWidth={3} />
          <Label x={sx(3) + 20} y={sy(32) - 18} text="a yes → 32" color={INK} fs={28} />
        </g>
      )}
      {novel > 0.01 && big && (
        <g opacity={clamp(novel * 3)}>
          {(() => {
            const x = sx(500);
            const y = lerp(sy(512), PL.y - 14, novel) - 6 * breathe;
            return (
              <g>
                <line x1={x} y1={sy(512)} x2={x} y2={y + 14} stroke={BLUR} strokeWidth={3} strokeDasharray="6 6" />
                <circle cx={x} cy={y} r={11} fill="#ffffff" stroke={BLUR} strokeWidth={3} />
                <path d={`M${x - 10},${y - 22} L${x},${y - 36} L${x + 10},${y - 22}`} fill="none" stroke={BLUR} strokeWidth={3} strokeLinejoin="round" />
                <Label x={x - 22} y={y + 8} text="a novel → far higher" color={INK} fs={28} anchor="end" />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 7: the card ── */}
      {cardU > 0.01 && (
        <g transform={`translate(${(1 - cardU) * 300},0)`} opacity={cardU}>
          <Halo id={ID} name="blur" x={CARD.x + 380} y={rowY(3)} r={260} o={0.35} />
          <EventCard id={ID} x={CARD.x} y={CARD.y} w={CARD.w} rows={cardRows} t={t} rowH={56} head={64} fs={28} labelW={200} title="an example event, made-up keys" />
          <Label x={CARD.x + CARD.w / 2} y={CARD.y - 22} text="still readable: sender, recipient, time" color={RED} fs={28} anchor="middle" o={still} />
          {hFrom > 0.01 && (
            <g opacity={hFrom}>
              <circle cx={CARD.x + CARD.w + 32} cy={rowY(0)} r={12} fill={ALICE} />
              <text x={CARD.x + CARD.w + 54} y={rowY(0) + 9} fontSize={26} fontFamily={UI}>
                <tspan fill={DIM}>from: </tspan>
                <tspan fill={ALICE} fontWeight={650}>Alice</tspan>
              </text>
            </g>
          )}
          {hTo > 0.01 && (
            <g opacity={hTo}>
              <circle cx={CARD.x + CARD.w + 32} cy={rowY(1)} r={12} fill={BOB} />
              <text x={CARD.x + CARD.w + 54} y={rowY(1) + 9} fontSize={26} fontFamily={UI}>
                <tspan fill={DIM}>to: </tspan>
                <tspan fill={BOB} fontWeight={650}>Bob</tspan>
              </text>
            </g>
          )}
          {hWhen > 0.01 && (
            <text x={CARD.x + CARD.w + 20} y={rowY(2) + 9} fontSize={26} fontFamily={UI} opacity={hWhen}>
              <tspan fill={DIM}>when: </tspan>
              <tspan fill={INK} fontWeight={650}>Tue 23:09</tspan>
            </text>
          )}
          <Label x={CARD.x - 20} y={rowY(0) + 9} text="next: hidden" color={GREEN} fs={26} anchor="end" o={nSender} />
          <Label x={CARD.x - 20} y={rowY(2) + 9} text="next: blurred" color={BLUR} fs={26} anchor="end" o={nTime} />
          <Label x={CARD.x - 20} y={rowY(1) + 9} text="still shown" color={RED} fs={26} anchor="end" o={nRecip} />
        </g>
      )}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;

export function Chapter4() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(st) => <Render s={st} />}
      </Player>
    </div>
  );
}
