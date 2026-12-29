// The Lowest Fifth, chapter 2: one worker's packed batch becomes one ribbon, sorted, cut at a fifth.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  BLUE_LIT,
  CORAL,
  CastDefs,
  DIM,
  ExampleBadge,
  Label,
  Motes,
  Pool,
  SOFT,
  TokenCard,
  clamp01,
  lerp,
  makeMotes,
  mono,
  neg,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'on-policy-self-adaptation-2';

// ── the batch: two answers, ten response tokens each (made-up log probabilities) ──
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'q', 'r', 's', 't', 'u'];
const LP = [-0.8, -2.7, -1.2, -3.8, -1.6, -2.1, -0.5, -2.7, -1.9, -0.9, -3.2, -1.1, -2.4, -0.7, -4.2, -1.4, -2.0, -0.6, -1.7, -2.2];
const NV = 20;
// a stable sort: equal values keep their original order (b before h)
const ORDER = LP.map((v, j) => ({ v, j })).sort((p, q) => p.v - q.v || p.j - q.j).map((e) => e.j);
const RANK: number[] = [];
ORDER.forEach((j, r) => (RANK[j] = r));
const K = Math.max(1, Math.floor(0.2 * NV)); // 4
const SEL = ORDER.slice(0, K); // o, d, k, b
const SHOW_NUM = new Set([...ORDER.slice(0, 5), ORDER[NV - 1]]);
// only the tokens the voice will name carry their letter
const NAMED = new Set(['o', 'd', 'k', 'b', 'h', 'g']);

// rows: 2 prompt + 10 response cards each
const RW = 78;
const RG = 12;
const RX0 = 640 - (12 * RW + 11 * RG) / 2;
const RTOP = [168, 338];
const RH = 130;
// the ribbon
const BW = 54;
const BG = 5;
const BX0 = 640 - (NV * BW + (NV - 1) * BG) / 2;
const BTOP = 190;
const BH = 210;
const ribX = (r: number) => BX0 + r * (BW + BG);
const CUT_X = ribX(K) - BG / 2;

type Cam = { x: number; y: number; k: number };
const HOME: Cam = { x: 640, y: 360, k: 1 };
const toS = (c: Cam, x: number, y: number): [number, number] => [640 + (x - c.x) * c.k, 360 + (y - c.y) * c.k];

const motes = makeMotes(mulberry32(72), 34);
const OTHER = Array.from({ length: NV }, (_, i) => 0.08 + ((i * 37) % 11) / 20);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<Cam>('cam', HOME);

  // line 0
  const draw = tl.channel('draw', 0);
  tl.tween(draw, 1, { at: 0.1, dur: 2.6, ease: ease.linear });
  const badge = tl.channel('badge', 0);
  tl.tween(badge, 1, { at: voice.on(0, 'worker') - 0.1, dur: 0.5, ease: ease.enter });
  const grey = tl.channel('grey', 0);
  tl.tween(grey, 1, { at: voice.on(0, 'prompt'), dur: 0.6, ease: ease.move });
  const greyLbl = tl.channel('greyLbl', 0);
  tl.tween(greyLbl, 1, { at: voice.on(0, 'prompt'), dur: 0.5, ease: ease.enter });
  const barLbl = tl.channel('barLbl', 0);
  tl.tween(barLbl, 1, { at: voice.on(0, 'sampled'), dur: 0.5, ease: ease.enter });
  const blueLbl = tl.channel('blueLbl', 0);
  tl.tween(blueLbl, 1, { at: voice.on(0, 'response tokens'), dur: 0.5, ease: ease.enter });

  // line 1: the original mask
  const mask = tl.channel('mask', 0);
  tl.tween(mask, 1, { at: voice.on(1, 'masks'), dur: 1.2, ease: ease.linear });
  const mask1 = tl.channel('mask1', 0);
  tl.tween(mask1, 1, { at: voice.on(1, 'valid response'), dur: 0.5, ease: ease.move });
  const sink = tl.channel('sink', 0);
  tl.tween(sink, 1, { at: voice.on(1, 'Prompt positions'), dur: 0.9, ease: ease.move });

  // line 2: one ribbon; each worker on its own
  tl.tween(badge, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(barLbl, 0, { at: voice.at(2) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(greyLbl, 0, { at: voice.on(2, 'concatenates') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(blueLbl, 0, { at: voice.on(2, 'concatenates') - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(mask, 0, { at: voice.on(2, 'concatenates') - 0.3, dur: 0.4, ease: ease.move });
  const rib = tl.channel('rib', 0);
  tl.tween(rib, 1, { at: voice.on(2, 'concatenates'), dur: 1.8, ease: ease.linear });
  const fall = tl.channel('fall', 0);
  tl.tween(fall, 1, { at: voice.on(2, 'concatenates'), dur: 1.0, ease: ease.move });
  const brace = tl.channel('brace', 0);
  tl.tween(brace, 1, { at: voice.on(2, 'every valid token'), dur: 0.5, ease: ease.enter });
  const other = tl.channel('other', 0);
  tl.tween(cam, { x: 640, y: 425, k: 1 }, { at: voice.on(2, 'data-parallel') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(other, 1, { at: voice.on(2, 'data-parallel'), dur: 0.8, ease: ease.enter });

  // line 3: sort, lowest first
  tl.tween(other, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(brace, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(3), dur: 0.9, ease: ease.move });
  const sort = tl.channel('sort', 0);
  tl.tween(sort, 1, { at: voice.on(3, 'ribbon') , dur: 2.4, ease: ease.linear });
  const actor = tl.channel('actor', 0);
  tl.tween(actor, 1, { at: voice.on(3, 'actor'), dur: 0.5, ease: ease.enter });
  const nums = tl.channel('nums', 0);
  tl.tween(nums, 1, { at: voice.on(3, 'log probability'), dur: 0.6, ease: ease.enter });
  const closer = tl.channel('closer', 0);
  tl.tween(closer, 1, { at: voice.on(3, 'probability') + 0.1, dur: 0.5, ease: ease.enter });
  const lowest = tl.channel('lowest', 0);
  tl.tween(lowest, 1, { at: voice.on(3, 'lowest first'), dur: 0.5, ease: ease.enter });

  // line 4: one fifth, the cut
  tl.tween(actor, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(closer, 0, { at: voice.at(4) + 0.6, dur: 0.4, ease: ease.move });
  tl.tween(lowest, 0, { at: voice.at(4) + 0.6, dur: 0.4, ease: ease.move });
  const fifth = tl.channel('fifth', 0);
  tl.tween(fifth, 1, { at: voice.on(4, 'one fifth'), dur: 0.6, ease: ease.pop });
  const cut = tl.channel('cut', 0);
  tl.tween(cut, 1, { at: voice.on(4, 'four'), dur: 0.7, ease: ease.draw });
  const sel = tl.channel('sel', 0);
  tl.tween(sel, 1, { at: voice.on(4, 'four') + 0.2, dur: 1.0, ease: ease.linear });
  const sum = tl.channel('sum', 0);
  tl.tween(sum, 1, { at: voice.on(4, 'twenty'), dur: 0.5, ease: ease.enter });

  // line 5: the floor, and at least one
  tl.tween(fifth, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(cam, { x: 640, y: 440, k: 0.86 }, { at: voice.at(5), dur: 1.0, ease: ease.move });
  tl.tween(sum, 0, { at: voice.on(5, 'floor') - 0.3, dur: 0.4, ease: ease.move });
  const floorF = tl.channel('floorF', 0);
  tl.tween(floorF, 1, { at: voice.on(5, 'floor'), dur: 0.6, ease: ease.enter });
  const tiny = tl.channel('tiny', 0);
  tl.tween(tiny, 1, { at: voice.on(5, 'any nonempty'), dur: 0.6, ease: ease.enter });
  const tinySel = tl.channel('tinySel', 0);
  tl.tween(tinySel, 1, { at: voice.on(5, 'at least one'), dur: 0.5, ease: ease.move });

  // line 6: the tie at −2.7
  tl.tween(floorF, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(tiny, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(cam, { x: 360, y: 320, k: 1.5 }, { at: voice.at(6) + 0.2, dur: 1.3, ease: ease.move });
  const tie = tl.channel('tie', 0);
  tl.tween(tie, 1, { at: voice.on(6, 'equal'), dur: 0.5, ease: ease.enter });
  const keep = tl.channel('keep', 0);
  tl.tween(keep, 1, { at: voice.on(6, 'keeps'), dur: 1.2, ease: ease.linear });
  const first = tl.channel('first', 0);
  tl.tween(first, 1, { at: voice.on(6, 'original order'), dur: 0.5, ease: ease.enter });
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: voice.on(6, 'making'), dur: 0.8, ease: ease.linear });
  tl.tween(tie, 0, { at: voice.on(6, 'original order') - 0.2, dur: 0.3, ease: ease.move });
  const same = tl.channel('same', 0);
  tl.tween(same, 1, { at: voice.on(6, 'deterministic'), dur: 0.4, ease: ease.pop });

  // line 7: the new mask
  tl.tween(first, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(same, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(cam, HOME, { at: voice.at(7), dur: 1.1, ease: ease.move });
  const numsOff = tl.channel('numsOff', 0);
  tl.tween(numsOff, 1, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const ones = tl.channel('ones', 0);
  tl.tween(ones, 1, { at: voice.on(7, 'ones'), dur: 0.6, ease: ease.linear });
  const newLbl = tl.channel('newLbl', 0);
  tl.tween(newLbl, 1, { at: voice.on(7, 'new training mask'), dur: 0.5, ease: ease.enter });
  const zeros = tl.channel('zeros', 0);
  tl.tween(zeros, 1, { at: voice.on(7, 'Every other'), dur: 1.8, ease: ease.linear });
  const zeroLbl = tl.channel('zeroLbl', 0);
  tl.tween(zeroLbl, 1, { at: voice.on(7, 'Every other'), dur: 0.5, ease: ease.enter });
  const count = tl.channel('count', 0);
  tl.tween(count, 1, { at: voice.on(7, 'receives zero'), dur: 0.5, ease: ease.enter });

  // line 8: where the four came from
  tl.tween(newLbl, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(zeroLbl, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(count, 0, { at: voice.at(8) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(cam, { x: 640, y: 525, k: 0.82 }, { at: voice.at(8), dur: 1.1, ease: ease.move });
  const ghosts = tl.channel('ghosts', 0);
  tl.tween(ghosts, 1, { at: voice.on(8, 'whole answers'), dur: 0.7, ease: ease.enter });
  const links = tl.channel('links', 0);
  tl.tween(links, 1, { at: voice.on(8, 'focuses'), dur: 1.4, ease: ease.linear });
  const each = tl.channel('each', 0);
  tl.tween(each, 1, { at: voice.on(8, 'packed batch'), dur: 0.5, ease: ease.enter });
  const fin = tl.channel('fin', 0);
  tl.tween(fin, 1, { at: voice.on(8, 'least expected'), dur: 0.6, ease: ease.enter });

  return {
    tl, life, cam, draw, badge, grey, greyLbl, blueLbl, mask, mask1, sink, rib, fall, brace, other, barLbl, sort,
    actor, nums, closer, lowest, fifth, cut, sel, sum, floorF, tiny, tinySel, tie, keep, first, settle, same, numsOff,
    ones, newLbl, zeros, zeroLbl, count, ghosts, links, each, fin,
  };
}
const scene = buildScene();

/** A row of digits, one under each card, as a single piece of text. */
function Digits({ x, y, pitch, text, color, opacity = 1, size = 28 }: { x: number; y: number; pitch: number; text: string; color: string; opacity?: number; size?: number }) {
  if (opacity <= 0.01 || !text) return null;
  const xs = Array.from(text, (_, i) => (x + i * pitch).toFixed(1)).join(' ');
  return (
    <text x={xs} y={y} fontSize={size} fontFamily={mono} fontWeight={800} fill={color} textAnchor="middle" opacity={opacity}>
      {text}
    </text>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const cam = s.get(scene.cam);
  const camT = `translate(640 360) scale(${cam.k}) translate(${-cam.x} ${-cam.y})`;
  const S = (x: number, y: number) => toS(cam, x, y);
  const draw = s.get(scene.draw);
  const grey = s.get(scene.grey);
  const mask = s.get(scene.mask);
  const sink = s.get(scene.sink);
  const rib = s.get(scene.rib);
  const fall = s.get(scene.fall);
  const sort = s.get(scene.sort);
  const nums = s.get(scene.nums) * (1 - s.get(scene.numsOff));
  const sel = s.get(scene.sel);
  const ones = s.get(scene.ones);
  const zeros = s.get(scene.zeros);
  const keep = s.get(scene.keep);
  const settle = s.get(scene.settle);
  const cut = s.get(scene.cut);
  const sweep = BX0 - 200 + ((t * 120) % 1700);

  // where response card j is now
  const place = (j: number) => {
    const a = j < 10 ? 0 : 1;
    const i = j % 10;
    const u1 = smooth(stag(rib, j, NV, 6));
    const u2 = smooth(stag(sort, RANK[j], NV, 8));
    const rx = RX0 + (i + 2) * (RW + RG);
    const ry = RTOP[a];
    const ux = ribX(j);
    const sx = ribX(RANK[j]);
    let x = lerp(lerp(rx, ux, u1), sx, u2);
    let y = lerp(ry, BTOP, u1);
    // moving left lifts a card, moving right dips it, so they pass each other
    y += Math.sin(Math.PI * u2) * (sx < ux ? -46 : 30) * Math.min(1, Math.abs(sx - ux) / 200);
    // the tie: h nudges toward b and is held back
    if (LETTERS[j] === 'h') x += Math.sin(Math.PI * clamp01(keep * 2)) * -14;
    const w = lerp(RW, BW, u1);
    const h = lerp(RH, BH, u1);
    return { x, y, w, h };
  };

  const isSel = (j: number) => SEL.includes(j);
  const selU = (j: number) => smooth(stag(sel, SEL.indexOf(j), K, 1));

  return (
    <g>
      <CastDefs id={ID} />
      <Motes pts={motes} t={t} />
      <g transform={camT}>
        <Pool id={ID} cx={640} cy={BTOP + BH / 2 + 10} rx={680} ry={230} />

        {/* prompt cards: grey, mask 0, they sink and fall away */}
        {[0, 1].map((a) =>
          [0, 1].map((i) => {
            const n = a * 2 + i;
            const x = RX0 + i * (RW + RG);
            const y = RTOP[a] + smooth(sink) * 18 + smooth(fall) * 160;
            const show = stag(draw, a * 12 + i, 24, 4) * (1 - smooth(fall));
            return (
              <g key={`p${n}`}>
                <TokenCard id={ID} x={x} y={y} w={RW} h={RH} text="" textSize={30} bar={[0.9, 0.82][i]} barGrow={show} grey={grey} show={show} bright={lerp(1, 0.4, smooth(sink))} sheen={(sweep - x) / RW} />
              </g>
            );
          }),
        )}

        {/* the second worker, alone */}
        {s.get(scene.other) > 0.01 && (
          <g opacity={s.get(scene.other)}>
            {OTHER.map((b, i) => (
              <TokenCard key={i} id={ID} x={ribX(i)} y={470} w={BW} h={100} text="" bar={b} barGrow={1} bright={0.45} textSize={16} />
            ))}
            <line x1={640} y1={404} x2={640} y2={458} stroke={DIM} strokeWidth={3} strokeDasharray="6 6" />
            <path d="M626,417 L654,445 M654,417 L626,445" stroke={CORAL} strokeWidth={5} strokeLinecap="round" />
          </g>
        )}

        {/* the response cards */}
        {LETTERS.map((L, j) => {
          const { x, y, w, h } = place(j);
          const a = j < 10 ? 0 : 1;
          const i = j % 10;
          const show = stag(draw, a * 12 + i + 2, 24, 4);
          const su = isSel(j) ? selU(j) : 0;
          const dim = isSel(j) ? 0 : smooth(stag(zeros, RANK[j] - K, NV - K, 4));
          const inRows = rib < 0.01;
          return (
            <g key={L}>
              <TokenCard
                id={ID}
                x={x}
                y={y}
                w={w}
                h={h}
                text={NAMED.has(L) ? L : ''}
                textSize={inRows ? 30 : 28}
                bar={Math.exp(LP[j])}
                barGrow={show}
                show={show}
                bright={lerp(1, 0.25, dim)}
                coral={su}
                glow={su * 0.9}
                sheen={(sweep - x) / w}
                textTop={1}
              />
              {SHOW_NUM.has(j) && nums > 0.01 && (
                <text
                  x={x + w / 2}
                  y={y - 12}
                  fontSize={LETTERS[j] === 'b' || LETTERS[j] === 'h' ? 24 + 0 : 24}
                  fontFamily={ui}
                  fontWeight={700}
                  textAnchor="middle"
                  fill={(LETTERS[j] === 'b' || LETTERS[j] === 'h') && s.get(scene.tie) + s.get(scene.first) > 0.01 ? AMBER : isSel(j) && su > 0.5 ? CORAL : SOFT}
                  opacity={nums * (s.get(scene.cam).k < 0.84 ? 0 : 1)}
                >
                  {neg(LP[j])}
                </text>
              )}
            </g>
          );
        })}

        {/* the original mask, one digit under each card */}
        {mask > 0.01 &&
          [0, 1].map((a) => {
            const y = RTOP[a] + RH + 31;
            const pitch = RW + RG;
            const yP = y + smooth(sink) * 18 + smooth(fall) * 160;
            return (
              <g key={a} opacity={smooth(mask)}>
                <Digits x={RX0 + RW / 2} y={yP} pitch={pitch} text="00" color={DIM} opacity={1 - smooth(fall)} />
                <Digits x={RX0 + 2 * pitch + RW / 2} y={y} pitch={pitch} text="1111111111" color={BLUE_LIT} opacity={1 - smooth(fall)} />
              </g>
            );
          })}
        {/* the new mask: ones under the four, zeros under the rest */}
        {ones > 0.01 && <Digits x={ribX(0) + BW / 2} y={BTOP + BH + 34} pitch={BW + BG} text={'1'.repeat(Math.min(K, Math.ceil(ones * K)))} color={CORAL} />}
        {zeros > 0.01 && <Digits x={ribX(K) + BW / 2} y={BTOP + BH + 34} pitch={BW + BG} text={'0'.repeat(Math.min(NV - K, Math.ceil(zeros * (NV - K))))} color={DIM} />}

        {/* the cut */}
        {cut > 0.01 && (
          <g>
            <line
              x1={CUT_X}
              y1={BTOP - 40}
              x2={CUT_X}
              y2={lerp(BTOP - 40, BTOP + BH + 40, smooth(cut))}
              stroke={AMBER}
              strokeWidth={3 + Math.sin(Math.PI * settle) * 3}
              strokeDasharray="10 7"
            />
          </g>
        )}
      </g>

      {/* ── labels, in stage coordinates ── */}
      {(() => {
        const u = s.get(scene.badge);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={RX0} y={78} text="one worker's batch" size={34} color={SOFT} anchor="start" weight={750} />
             <Label x={RX0} y={112} text="worker = one copy of the model" size={24} color={DIM} anchor="start" />
          </g>
        );
      })()}
      {(() => {
        const g = s.get(scene.greyLbl);
        const m = s.get(scene.mask1);
        const k0 = s.get(scene.sink);
        return (
          <g>
            <Label x={RX0} y={152} text="grey = prompt" size={26} color={DIM} anchor="start" opacity={g * (1 - k0)} />
            <Label x={RX0} y={152} text="mask 0: never selected" size={26} color={DIM} anchor="start" opacity={g * k0} />
            <Label x={RX0 + 12 * RW + 11 * RG} y={152} text="blue = response" size={26} color={BLUE_LIT} anchor="end" opacity={s.get(scene.blueLbl) * (1 - m)} />
            <Label x={RX0 + 12 * RW + 11 * RG} y={152} text="mask 1: can be selected" size={26} color={BLUE_LIT} anchor="end" opacity={s.get(scene.blueLbl) * m} />
          </g>
        );
      })()}

      {/* line 2: the brace over the ribbon, and the other worker */}
      {(() => {
        const u = s.get(scene.brace);
        if (u <= 0.01) return null;
        const [x1, y] = S(BX0, BTOP - 18);
        const [x2] = S(BX0 + NV * (BW + BG) - BG, BTOP);
        return (
          <g opacity={u}>
            <path d={`M${x1},${y + 8} q0,-12 12,-12 L${(x1 + x2) / 2 - 12},${y - 4} q12,0 12,-12 q0,12 12,12 L${x2 - 12},${y - 4} q12,0 12,12`} fill="none" stroke={SOFT} strokeWidth={2.5} opacity={0.8} />
            <Label x={(x1 + x2) / 2} y={y - 26} text="20 tokens, one ribbon" size={30} color={SOFT} />
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.other);
        if (u <= 0.01) return null;
        const [, y] = S(0, 432);
        return (
          <g opacity={u}>
            <Label x={680} y={y + 10} text="each worker does this alone" size={28} color={SOFT} anchor="start" />
            <Label x={600} y={y + 10} text="another worker" size={26} color={DIM} anchor="end" />
          </g>
        );
      })()}

      {/* line 3 */}
      <Label x={RX0 + 12 * RW + 11 * RG} y={124} text="bar = how likely" size={26} color={SOFT} anchor="end" opacity={s.get(scene.barLbl)} />
      <Label x={BX0} y={130} text="actor = the model being trained" size={26} color={DIM} anchor="start" opacity={s.get(scene.actor)} />
      <Label x={BX0} y={462} text="← lowest first" size={30} color={SOFT} anchor="start" opacity={s.get(scene.lowest)} />
      <Label x={BX0 + NV * (BW + BG) - BG} y={462} text="closer to 0 = more likely" size={26} color={DIM} anchor="end" opacity={s.get(scene.closer)} />

      {/* line 4 */}
      {(() => {
        const u = s.get(scene.fifth);
        if (u <= 0.01) return null;
        return (
          <g opacity={clamp01(u)} transform={`translate(${BX0 + 6} 140) scale(${lerp(0.7, 1, clamp01(u))})`}>
            <text x={0} y={0} fontSize={84} fontFamily={ui} fontWeight={800} fill={AMBER}>
              1/5
            </text>
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.sum);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={640} y={478} text="0.2 × 20 = 4" size={58} color={SOFT} weight={800} />
          </g>
        );
      })()}

      {/* line 5: the floor rule, and a batch of three */}
      {(() => {
        const u = s.get(scene.floorF);
        if (u <= 0.01) return null;
        return (
          <g opacity={u}>
            <Label x={330} y={410} text="count = floor(0.2 × N)" size={40} color={SOFT} weight={750} />
            <Label x={330} y={452} text="floor = round down" size={26} color={DIM} />
          </g>
        );
      })()}
      {(() => {
        const u = s.get(scene.tiny);
        if (u <= 0.01) return null;
        const tb = [0.25, 0.6, 0.45];
        const ts = s.get(scene.tinySel);
        return (
          <g opacity={u}>
            {tb.map((b, i) => (
              <TokenCard key={i} id={ID} x={850 + i * 72} y={336} w={60} h={96} text="" bar={b} barGrow={1} textSize={14} coral={i === 0 ? ts : 0} glow={i === 0 ? ts * 0.9 : 0} />
            ))}
            <Label x={958} y={476} text="floor(0.2 × 3) = 0 → 1" size={28} color={SOFT} />
          </g>
        );
      })()}

      {/* line 6: the tie */}
      {(() => {
        const u = s.get(scene.tie);
        const f = s.get(scene.first);
        const sm = s.get(scene.same);
        const [cx] = S(CUT_X, 0);
        const [, yb] = S(0, BTOP + BH);
        return (
          <g>
            <Label x={cx} y={88} text="tie at −2.7" size={36} color={AMBER} weight={800} opacity={u} />
            <Label x={cx} y={88} text="b came first, so b is in" size={34} color={SOFT} weight={700} opacity={f} />
            {sm > 0.01 && (
              <g transform={`translate(${cx} ${yb - 70}) rotate(-4) scale(${lerp(1.4, 1, clamp01(sm))})`} opacity={clamp01(sm)}>
                <rect x={-190} y={-30} width={380} height={50} rx={8} fill="rgba(20,14,2,0.6)" stroke={AMBER} strokeWidth={3} />
                <text x={0} y={8} fontSize={30} fontFamily={ui} fontWeight={800} fill={AMBER} textAnchor="middle">
                  same input, same cut
                </text>
              </g>
            )}
          </g>
        );
      })()}

      {/* line 7 */}
      <Label x={BX0} y={118} text="new mask: 1 = trained on" size={30} color={CORAL} anchor="start" opacity={s.get(scene.newLbl)} />
      <Label x={BX0} y={154} text="0 = ignored" size={26} color={DIM} anchor="start" opacity={s.get(scene.zeroLbl)} />
      <Label x={640} y={486} text="4 ones, 20 − 4 = 16 zeros" size={40} color={SOFT} weight={750} opacity={s.get(scene.count)} />

      {/* line 8: back to the two answers */}
      {(() => {
        const g = s.get(scene.ghosts);
        if (g <= 0.01) return null;
        const lk = s.get(scene.links);
        const gw = 50;
        const gg = 8;
        const gx0 = 640 - (10 * gw + 9 * gg) / 2;
        const gy = [318, 384];
        const gh = 52;
        return (
          <g opacity={g}>
            {[0, 1].map((a) => (
              <Label key={a} x={gx0 - 18} y={gy[a] + 36} text={`answer ${a + 1}`} size={26} color={DIM} anchor="end" />
            ))}
            {LETTERS.map((L, j) => {
              const a = j < 10 ? 0 : 1;
              const i = j % 10;
              const x = gx0 + i * (gw + gg);
              const lit = isSel(j) ? smooth(stag(lk, SEL.indexOf(j), K, 1)) : 0;
              return (
                <g key={L}>
                  <rect x={x} y={gy[a]} width={gw} height={gh} rx={10} fill={lit > 0 ? 'rgba(251,113,133,0.18)' : 'rgba(31,111,178,0.16)'} stroke={lit > 0.3 ? CORAL : 'rgba(98,180,240,0.5)'} strokeWidth={lit > 0.3 ? 3 : 1.5} />
                  {isSel(j) && (
                    <text x={x + gw / 2} y={gy[a] + 36} fontSize={26} fontFamily={ui} fontWeight={700} textAnchor="middle" fill={lit > 0.3 ? CORAL : DIM}>
                      {L}
                    </text>
                  )}
                </g>
              );
            })}
            {SEL.map((j, n) => {
              const u = smooth(stag(lk, n, K, 1));
              if (u <= 0.01) return null;
              const p = place(j);
              const [sx, sy] = S(p.x + p.w / 2, p.y + p.h + 44);
              const a = j < 10 ? 0 : 1;
              const ex = gx0 + (j % 10) * (gw + gg) + gw / 2;
              const ey = gy[a];
              return <line key={j} x1={sx} y1={sy} x2={lerp(sx, ex, u)} y2={lerp(sy, ey, u)} stroke={CORAL} strokeWidth={2.5} opacity={0.85} />;
            })}
            {s.get(scene.each) > 0.01 && (
              <text x={940} y={366} fontSize={28} fontFamily={ui} fontWeight={650} fill={SOFT} opacity={s.get(scene.each)}>
                <tspan x={940}>two from</tspan>
                <tspan x={940} dy={36}>each answer</tspan>
              </text>
            )}
            <Label x={640} y={478} text="the four least expected tokens in the batch" size={32} color={CORAL} weight={700} opacity={s.get(scene.fin)} />
          </g>
        );
      })()}

      <ExampleBadge opacity={clamp01(draw * 4)} x={1236} y={72} />
    </g>
  );
}

export const vizScene = () => scene;
