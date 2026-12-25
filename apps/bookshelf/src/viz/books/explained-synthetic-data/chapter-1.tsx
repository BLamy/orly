// Synthetic Data, chapter 1: one big model curve; a ring of samples loops around it, then the curve
// becomes a bell on a number line, drops fifty real samples and refits narrower: spread 1.00 to 0.89.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  BOOK,
  Bell,
  CastDefs,
  Dot,
  INK,
  MODEL,
  NumberLine,
  QUIET,
  RAW,
  SAMPLE,
  SAMPLES1,
  TRUTH,
  Tag,
  Txt,
  bellSlice,
  clamp,
  dotStack,
  gauss,
  lerp,
  seg,
  smooth,
} from './cast';

const voice = voiceTrack(recording);
const CH = 1;
const id = (s: string) => `${BOOK}-${CH}-${s}`;

// The stage of the bell: value -3..3 across the middle, density up.
const BASE = 470;
const UNIT = 146.7;
const X = (v: number) => 640 + v * UNIT;
const Y = (d: number) => BASE - d * 650;
const BIN = 0.25;
const R = 8;
const PITCH = 17;
const stackY = (k: number) => BASE - R - 2 - k * PITCH;

// The fifty real draws of the first lap, and the fifty of the second, as dot plots.
const PILE1 = dotStack(SAMPLES1, BIN);
const PILE2 = dotStack(RAW[2].samples, BIN);
const FIT = { mu: RAW[1].mu, sd: RAW[1].sd }; // 0.176, 0.890

// An example of "data" for the moment the model is said to be fitted to data: evenly spread quantiles.
const EXAMPLE = (() => {
  const q = [-1.5, -1.1, -0.85, -0.6, -0.45, -0.3, -0.15, -0.05, 0.05, 0.15, 0.3, 0.45, 0.6, 0.85, 1.1, 1.5];
  return dotStack(q, BIN);
})();

// The ring around the model: an ellipse, angle 0 at the top, clockwise.
const RC = { x: 640, y: 290, rx: 430, ry: 185 };
const ringPt = (a: number) => ({ x: RC.x + RC.rx * Math.sin(a), y: RC.y - RC.ry * Math.cos(a) });
const STATIONS = [
  { word: 'model', a: 0 },
  { word: 'generate', a: Math.PI / 2 },
  { word: 'dataset', a: Math.PI },
  { word: 'retrain', a: (3 * Math.PI) / 2 },
];
const ringPath = (() => {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const p = ringPt((i / 120) * Math.PI * 2);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return `${d}Z`;
})();

// The wall of text at the opening: rows of word-shaped bars.
const WALL = (() => {
  const rand = mulberry32(11);
  const out: { x: number; y: number; w: number }[] = [];
  for (let y = 78; y <= 560; y += 37) {
    let x = 60 + rand() * 30;
    while (x < 1200) {
      const w = 18 + rand() * 80;
      if (x + w > 1220) break;
      out.push({ x, y, w });
      x += w + 12;
    }
  }
  return out;
})();

// Samples that loop around the ring in the opening (spawn times in seconds).
const LAP = 1.45;
const SPAWNS: number[] = (() => {
  const t: number[] = [];
  const burst = (at: number, n: number, gap: number) => {
    for (let i = 0; i < n; i++) t.push(at + i * gap);
  };
  burst(voice.on(0, 'generate'), 9, 0.12);
  burst(voice.on(0, 'generate#2'), 9, 0.12);
  // the perpetual stream: one every 0.22 s until the ring fades
  for (let s = voice.on(0, 'perpetual'); s < voice.at(2) - 0.4; s += 0.22) t.push(s);
  return t;
})();

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const T = tl.channel('T', 0);
  tl.tween(T, D, { at: 0, dur: D, ease: ease.linear });

  const n = (name: string, v = 0) => tl.channel(name, v);

  // line 0
  const hero = n('hero');
  tl.tween(hero, 1, { at: 0, dur: 0.5, ease: ease.enter });
  const wall = n('wall', 0.75);
  const wallGrey = n('wallGrey');
  tl.tween(wallGrey, 1, { at: voice.on(0, 'read') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(wall, 0, { at: voice.on(0, 'obvious'), dur: 1.6, ease: ease.move });
  const glow = n('glow');
  const pulseGlow = (at: number) => {
    tl.tween(glow, 1, { at, dur: 0.25, ease: ease.enter });
    tl.tween(glow, 0, { at: at + 0.3, dur: 0.8, ease: ease.move });
  };
  pulseGlow(voice.on(0, 'train'));
  pulseGlow(voice.on(0, 'generate#2') + LAP);
  const ring = n('ring');
  tl.tween(ring, 1, { at: voice.on(0, 'perpetual'), dur: 1.2, ease: ease.draw });
  const modelName = n('modelName');
  tl.tween(modelName, 1, { at: voice.on(0, 'model') - 0.1, dur: 0.5, ease: ease.enter });
  const ask = n('ask');
  tl.tween(ask, 1, { at: voice.on(0, 'when'), dur: 0.5, ease: ease.pop });
  tl.tween(ask, 0, { at: voice.end(0) + 0.3, dur: 0.4, ease: ease.move });

  // line 1: the ring's four stations
  const cs = n('cs', 1);
  tl.tween(cs, 0.55, { at: voice.at(1) - 0.6, dur: 1.0, ease: ease.move });
  const st = STATIONS.map((_, i) => n(`st${i}`));
  tl.tween(st[0], 1, { at: voice.on(1, 'model'), dur: 0.4, ease: ease.enter });
  tl.tween(st[1], 1, { at: voice.on(1, 'generate'), dur: 0.4, ease: ease.enter });
  tl.tween(st[2], 1, { at: voice.on(1, 'dataset'), dur: 0.4, ease: ease.enter });
  tl.tween(st[3], 1, { at: voice.on(1, 'retrain'), dur: 0.4, ease: ease.enter });
  pulseGlow(voice.on(1, 'model'));
  pulseGlow(voice.on(1, 'retrain'));
  const pile0 = n('pile0');
  tl.tween(pile0, 1, { at: voice.on(1, 'dataset'), dur: 1.0, ease: ease.linear });
  const common = n('common');
  tl.tween(common, 1, { at: voice.on(1, 'pipeline'), dur: 0.5, ease: ease.enter });
  const survive = n('survive');
  tl.tween(survive, 1, { at: voice.on(1, 'what'), dur: 0.5, ease: ease.pop });
  const ringOut = n('ringOut');
  tl.tween(ringOut, 1, { at: voice.end(1) + 0.3, dur: 0.7, ease: ease.move });

  // line 2: a bell on a number line, the true world
  tl.tween(cs, 1, { at: voice.end(1) + 0.3, dur: 1.3, ease: ease.move });
  const axis = n('axis');
  tl.tween(axis, 1, { at: voice.on(2, 'shrink'), dur: 1.0, ease: ease.enter });
  const ex = n('ex');
  tl.tween(ex, 1, { at: voice.on(2, 'bell'), dur: 1.0, ease: ease.linear });
  tl.tween(ex, 2, { at: voice.on(2, 'generating'), dur: 0.6, ease: ease.move });
  const truth = n('truth');
  tl.tween(truth, 1, { at: voice.on(2, 'true'), dur: 1.2, ease: ease.draw });
  const brace = n('brace');
  tl.tween(brace, 1, { at: voice.on(2, 'centered'), dur: 0.8, ease: ease.enter });
  tl.tween(brace, 0, { at: voice.on(3, 'two') - 0.45, dur: 0.4, ease: ease.move });

  // line 2 end and line 3: the fifty draws fall
  const drops = n('drops');
  tl.tween(drops, 1, { at: voice.on(2, 'sampling'), dur: 0.05, ease: ease.linear });
  const dropsAt = voice.on(3, 'draw');
  tl.tween(drops, 50, { at: dropsAt, dur: voice.on(3, 'land#2') - dropsAt, ease: ease.linear });
  const count = n('count');
  tl.tween(count, 1, { at: dropsAt, dur: 0.4, ease: ease.enter });
  tl.tween(count, 0, { at: voice.on(4, 'zero#2') - 0.6, dur: 0.5, ease: ease.move });
  const zones = n('zones');
  tl.tween(zones, 1, { at: voice.on(3, 'not#2'), dur: 0.6, ease: ease.enter });
  const tailName = n('tailName');
  tl.tween(tailName, 1, { at: voice.on(3, 'not#2'), dur: 0.6, ease: ease.enter });
  tl.tween(tailName, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  const marks = n('marks');
  tl.tween(marks, 1, { at: voice.on(3, 'two') - 0.05, dur: 0.6, ease: ease.enter });

  // line 4: the refit
  const fit = n('fit');
  tl.tween(fit, 1, { at: voice.on(4, 'fit'), dur: 1.4, ease: ease.move });
  const spread = n('spread');
  tl.tween(spread, 1, { at: voice.on(4, 'zero') - 0.05, dur: 0.6, ease: ease.enter });
  const center = n('center');
  tl.tween(center, 1, { at: voice.on(4, 'zero#2') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(center, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.move });
  const flash = n('flash');
  const tailsAt = voice.on(4, 'thin');
  tl.tween(flash, 1, { at: tailsAt, dur: 0.25, ease: ease.enter });
  tl.tween(flash, 0, { at: tailsAt + 0.35, dur: 0.5, ease: ease.move });
  tl.tween(flash, 1, { at: tailsAt + 0.9, dur: 0.25, ease: ease.enter });
  tl.tween(flash, 0, { at: tailsAt + 1.25, dur: 0.6, ease: ease.move });
  const thin = n('thin');
  tl.tween(thin, 1, { at: tailsAt, dur: 0.5, ease: ease.enter });
  tl.tween(zones, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(marks, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.move });

  // line 5: the next lap starts from the narrowed curve
  const pile1Out = n('pile1Out');
  tl.tween(pile1Out, 1, { at: voice.on(5, 'narrowed'), dur: 0.6, ease: ease.move });
  const nextLab = n('nextLab');
  tl.tween(nextLab, 1, { at: voice.on(5, 'narrowed'), dur: 0.5, ease: ease.enter });
  tl.tween(nextLab, 0, { at: voice.end(5) + 0.3, dur: 0.4, ease: ease.move });
  const drops2 = n('drops2');
  tl.tween(drops2, 50, { at: voice.on(5, 'narrowed') + 0.3, dur: 2.6, ease: ease.linear });
  const slivers = n('slivers');
  tl.tween(slivers, 1, { at: voice.on(5, 'rarer'), dur: 0.7, ease: ease.enter });

  // line 6: the tails go first
  const tails = n('tails');
  tl.tween(tails, 1, { at: voice.on(6, 'tails'), dur: 0.5, ease: ease.enter });
  const feed = n('feed');
  tl.tween(feed, 1, { at: voice.on(6, 'feed'), dur: 1.0, ease: ease.draw });
  tl.tween(feed, 0, { at: voice.on(6, 'sampling') - 0.2, dur: 0.4, ease: ease.move });
  const lose = n('lose');
  tl.tween(lose, 1, { at: voice.on(6, 'sampling'), dur: 1.0, ease: ease.move });
  const goFirst = n('goFirst');
  tl.tween(goFirst, 1, { at: voice.on(6, 'loses'), dur: 0.5, ease: ease.enter });
  tl.tween(goFirst, 0, { at: voice.end(6) + 0.4, dur: 0.5, ease: ease.move });
  const pile2Out = n('pile2Out');
  tl.tween(pile2Out, 1, { at: voice.end(6) + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(slivers, 0, { at: voice.end(6) + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(tails, 0, { at: voice.end(6) + 0.4, dur: 0.5, ease: ease.move });

  // line 7: thirty laps, and the name
  const ring2 = n('ring2');
  tl.tween(ring2, 1, { at: voice.on(7, 'crank'), dur: 1.0, ease: ease.draw });
  const laps = n('laps');
  tl.tween(laps, 1, { at: voice.on(7, 'thirty'), dur: 0.5, ease: ease.pop });
  // the packet: laps travelled (speeds up at "thirty times")
  const packet = n('packet');
  const p0 = voice.on(7, 'crank');
  const p1 = voice.on(7, 'thirty');
  const pEnd = voice.on(7, 'model') + 0.2;
  tl.tween(packet, (p1 - p0) / 2.4, { at: p0, dur: p1 - p0, ease: ease.linear });
  tl.tween(packet, (p1 - p0) / 2.4 + (pEnd - p1) / 0.9, { at: p1, dur: pEnd - p1, ease: ease.linear });
  tl.tween(packet, (p1 - p0) / 2.4 + (pEnd - p1) / 0.9 + (voice.duration - pEnd) / 3, { at: pEnd, dur: voice.duration - pEnd, ease: ease.linear });
  const dies = n('dies');
  tl.tween(dies, 1, { at: voice.on(7, 'dies') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(dies, 0, { at: voice.on(7, 'dies') + 0.5, dur: 0.8, ease: ease.move });
  const name = n('name');
  tl.tween(name, 1, { at: voice.on(7, 'model'), dur: 1.0, ease: ease.enter });

  return {
    tl, T, hero, wall, wallGrey, glow, ring, ask, cs, st, pile0, common, survive, ringOut, axis, ex, truth, brace,
    drops, zones, marks, fit, spread, center, flash, thin, pile1Out, nextLab, drops2, slivers, tails, feed, lose,
    goFirst, pile2Out, ring2, laps, packet, dies, name, modelName, count, tailName,
  };
}
const scene = buildScene();

/** A sample's fall from the curve onto its place in the pile: 0 = at the curve, 1 = landed. */
function fall(v: number, k: number, u: number, mu: number, sd: number) {
  const x = X(Math.floor(v / BIN) * BIN + BIN / 2);
  const y0 = Y(gauss(v, mu, sd));
  const y1 = stackY(k);
  const e = u * u; // gravity
  return { x: lerp(X(v), x, smooth(u)), y: lerp(y0, y1, e) };
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.T);
  const hero = s.get(scene.hero);
  const cs = s.get(scene.cs);
  const fit = s.get(scene.fit);
  const mu = lerp(0, FIT.mu, fit);
  const sd = lerp(1, FIT.sd, fit);
  const glow = s.get(scene.glow);
  const ringA = s.get(scene.ring) * (1 - s.get(scene.ringOut));
  const stA = scene.st.map((c) => s.get(c));
  const axis = s.get(scene.axis);
  const truth = s.get(scene.truth);
  const drops = s.get(scene.drops);
  const drops2 = s.get(scene.drops2);
  const pile1Out = s.get(scene.pile1Out);
  const pile2Out = s.get(scene.pile2Out);
  const lose = s.get(scene.lose);
  const zones = s.get(scene.zones);
  const flash = s.get(scene.flash);
  const marks = s.get(scene.marks);
  const slivers = Math.max(s.get(scene.slivers), s.get(scene.dies));
  const tails = s.get(scene.tails);
  const ring2 = s.get(scene.ring2);
  const name = s.get(scene.name);
  const dies = s.get(scene.dies);

  // the curve's own frame: scaled about (640, 400) while the ring is up
  const ox = 640;
  const oy = 400;
  const sx = (x: number) => ox + (x - ox) * cs;
  const sy = (y: number) => oy + (y - oy) * cs;
  const peak = { x: sx(X(0)), y: sy(Y(gauss(0, 0, 1))) };

  // samples looping the ring in the opening
  const loopDots = SPAWNS.map((at, i) => {
    const age = t - at;
    if (age < 0 || age > LAP + 0.35) return null;
    let x: number;
    let y: number;
    const top = ringPt(0);
    if (age < 0.2) {
      const u = smooth(age / 0.2);
      x = lerp(peak.x, top.x, u);
      y = lerp(peak.y, top.y, u);
    } else if (age < 0.2 + LAP - 0.35) {
      const u = (age - 0.2) / (LAP - 0.35);
      const p = ringPt(u * Math.PI * 2);
      x = p.x;
      y = p.y;
    } else {
      const u = smooth((age - 0.2 - (LAP - 0.35)) / 0.5);
      x = lerp(top.x, peak.x, u);
      y = lerp(top.y, peak.y, u);
    }
    const fade = clamp((LAP + 0.35 - age) / 0.3) * clamp(age / 0.1) * (1 - s.get(scene.ringOut));
    return <Dot key={`l${i}`} x={x} y={y} r={8} ch={CH} opacity={fade} />;
  });

  const pile0 = s.get(scene.pile0) * (1 - s.get(scene.ringOut));
  const bottom = ringPt(Math.PI);

  const exA = s.get(scene.ex);
  const brace = s.get(scene.brace);
  const spreadA = s.get(scene.spread);
  const centerA = s.get(scene.center);
  const thin = s.get(scene.thin);

  const modelFill = `url(#${id('model')})`;
  const sheen = (t / 5.5) % 1;

  // the red tail zones past two spreads
  const zoneTop = 345;
  const zoneA = zones * (0.55 + 0.45 * flash + 0.3 * dies);

  return (
    <g>
      <CastDefs ch={CH} />

      {/* the wall of text that has been read */}
      {s.get(scene.wall) > 0.01 && (
        <g opacity={s.get(scene.wall)}>
          {WALL.map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width={w.w} height={11} rx={5.5} fill={s.get(scene.wallGrey) > 0.5 ? '#7c8598' : '#d7dde8'} opacity={lerp(0.34, 0.2, s.get(scene.wallGrey))} />
          ))}
        </g>
      )}

      {/* the ring */}
      {ringA > 0.01 && (
        <g opacity={ringA}>
          <path d={ringPath} fill="none" stroke={QUIET} strokeOpacity={0.4} strokeWidth={3} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - clamp(s.get(scene.ring) * 1.02)} />
          {/* arrowheads that turn with the wheel */}
          {[0, 1, 2, 3].map((i) => {
            const a = ((t * 0.5 + i / 4) % 1) * Math.PI * 2;
            const p = ringPt(a);
            const q = ringPt(a + 0.01);
            const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
            return <path key={i} d="M-11 -9 L6 0 L-11 9" fill="none" stroke={INK} strokeOpacity={0.75} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${p.x} ${p.y}) rotate(${ang})`} />;
          })}
          {STATIONS.map((stn, i) => {
            const p = ringPt(stn.a);
            const on = stA[i];
            if (on <= 0.01) return null;
            return (
              <g key={stn.word} opacity={on}>
                <circle cx={p.x} cy={p.y} r={20} fill={SAMPLE} opacity={0.18} />
                <circle cx={p.x} cy={p.y} r={8} fill={SAMPLE} />
                <Txt x={p.x} y={i === 0 ? p.y - 26 : i === 2 ? p.y + 40 : p.y - 26} size={32} color={INK}>
                  {stn.word}
                </Txt>
              </g>
            );
          })}
          <Txt x={1010} y={128} size={26} weight={500} italic color={QUIET} opacity={s.get(scene.common)}>
            a common shape
          </Txt>
        </g>
      )}

      {loopDots}

      {/* the dataset pile at the bottom station */}
      {pile0 > 0.01 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const u = clamp(pile0 * 6 - i);
          const px = bottom.x - 40 + (i % 3) * 18 + (i >= 3 ? 9 : 0) + 30;
          const py = bottom.y - 30 - (i >= 3 ? 16 : 0);
          return <Dot key={`p${i}`} x={px - 30} y={py} r={8} ch={CH} opacity={u * (1 - s.get(scene.ringOut))} />;
        })}

      {/* the number line */}
      <NumberLine X={X} y={BASE} opacity={axis} only={[-2, 0, 2]} size={24} />

      {/* the tail zones past two spreads */}
      {zoneA > 0.01 && (
        <g>
          {[-1, 1].map((side) => {
            const x0 = side > 0 ? X(2) : X(-3.3);
            return <rect key={side} x={x0} y={zoneTop} width={X(3.3) - X(2)} height={BASE - zoneTop} fill={MODEL} opacity={0.16 * zoneA} rx={6} />;
          })}
          {[-1, 1].map((side) => (
            <Txt key={`t${side}`} x={X(side * 2.62)} y={438} size={76} weight={800} color={MODEL} opacity={zones}>
              0
            </Txt>
          ))}
          {[-1, 1].map((side) => (
            <Txt key={`n${side}`} x={X(side * 2.62)} y={BASE + 36} size={24} weight={600} color={MODEL} opacity={s.get(scene.tailName)}>
              tail
            </Txt>
          ))}
        </g>
      )}
      {marks > 0.01 &&
        [-2, 2].map((v) => (
          <g key={v} opacity={marks}>
            <line x1={X(v)} x2={X(v)} y1={BASE + 6} y2={zoneTop - 6} stroke={INK} strokeWidth={5} strokeLinecap="round" />
            {v > 0 && (
              <Txt x={X(v) + 6} y={zoneTop - 18} size={28} weight={600} opacity={1 - s.get(scene.thin)}>
                2 spreads
              </Txt>
            )}
          </g>
        ))}
      {thin > 0.01 && (
        <Txt x={X(2.62)} y={zoneTop - 18} size={30} weight={700} color={MODEL} opacity={thin * zones}>
          thin tails
        </Txt>
      )}

      {/* the true world, as a filled teal halo beneath once it differs from the model */}

      {/* the model: the hero */}
      <g transform={`translate(${ox} ${oy}) scale(${cs}) translate(${-ox} ${-oy})`} opacity={hero}>
        {glow > 0.01 && <Bell mu={mu} sd={sd} X={X} Y={Y} color={SAMPLE} width={9} opacity={glow * 0.8} />}
        <Bell mu={mu} sd={sd} X={X} Y={Y} color={MODEL} fill={modelFill} width={6} sheen={sheen} />
      </g>

      {/* tail slivers under each curve past two spreads */}
      {slivers > 0.01 && (
        <g opacity={slivers}>
          {[
            [-3.4, -2],
            [2, 3.4],
          ].map(([a, b]) => (
            <g key={a}>
              <path d={bellSlice(0, 1, X, Y, a, b)} fill={TRUTH} opacity={0.35} />
              <path d={bellSlice(FIT.mu, FIT.sd, X, Y, a, b)} fill={MODEL} opacity={0.95} />
            </g>
          ))}
          <Txt x={X(2.75)} y={408} size={30} weight={700} color={INK} opacity={s.get(scene.slivers)}>
            rarer, not gone
          </Txt>
        </g>
      )}

      {/* the true world */}
      {truth > 0.01 && (
        <g>
          <path
            d={(() => {
              let d = '';
              for (let i = 0; i <= 140; i++) {
                const v = -3.4 + (6.8 * i) / 140;
                d += `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(gauss(v, 0, 1)).toFixed(1)}`;
              }
              return d;
            })()}
            fill="none"
            stroke={TRUTH}
            strokeWidth={5}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - truth}
          />
          <Txt x={330} y={250} size={32} color={TRUTH} anchor="middle" opacity={clamp(truth * 4)}>
            the true world
          </Txt>
        </g>
      )}

      {/* the model's name */}
      <Txt x={950} y={250} size={32} color={MODEL} anchor="middle" opacity={s.get(scene.modelName) * clamp((cs - 0.9) / 0.1) * (1 - s.get(scene.name))}>
        the model
      </Txt>

      {/* the brace across mean 0, spread 1 */}
      {brace > 0.01 && (
        <g opacity={brace}>
          <line x1={X(0)} x2={X(0)} y1={BASE} y2={Y(gauss(0, 0, 1)) + 4} stroke={TRUTH} strokeWidth={3} strokeDasharray="8 7" />
          <line x1={X(0)} x2={X(1)} y1={Y(gauss(1, 0, 1))} y2={Y(gauss(1, 0, 1))} stroke={INK} strokeWidth={4} />
          <Txt x={X(1) + 16} y={Y(gauss(1, 0, 1)) + 9} size={24} weight={600} anchor="start">
            1 spread
          </Txt>
          {[0, 1].map((v) => (
            <line key={v} x1={X(v)} x2={X(v)} y1={Y(gauss(1, 0, 1)) - 14} y2={Y(gauss(1, 0, 1)) + 14} stroke={INK} strokeWidth={4} strokeLinecap="round" />
          ))}
          <Txt x={330} y={290} size={28} weight={500} color={TRUTH} anchor="middle">
            mean 0 · spread 1
          </Txt>
        </g>
      )}

      {/* example data the model was fitted to */}
      {exA > 0.01 && exA < 2 && (
        <g opacity={exA <= 1 ? 1 : 2 - exA}>
          {EXAMPLE.map((d, i) => (
            <circle key={i} cx={X(d.bin)} cy={stackY(d.k)} r={R} fill="#aab4c4" opacity={clamp(exA * EXAMPLE.length - i)} />
          ))}
          <Tag x={X(0)} y={BASE + 62} opacity={clamp(exA * 2)}>
            data: an example
          </Tag>
        </g>
      )}

      {/* the fifty draws of lap one */}
      {drops > 0 &&
        pile1Out < 1 &&
        PILE1.map((d, i) => {
          const u = clamp((drops - i) / 1);
          if (u <= 0) return null;
          // fall in 0.5 s at the steady rate; drops channel runs ~9.5 per second
          const p = fall(d.v, d.k, clamp(u * 2.2), 0, 1);
          const out = pile1Out;
          return <Dot key={`a${i}`} x={p.x} y={p.y + out * 30} r={R} ch={CH} opacity={1 - out} />;
        })}

      {/* the fifty draws of lap two, from the narrowed curve */}
      {drops2 > 0 &&
        pile2Out < 1 &&
        PILE2.map((d, i) => {
          const u = clamp((drops2 - i) / 2.5);
          if (u <= 0) return null;
          const p = fall(d.v, d.k, u, FIT.mu, FIT.sd);
          const far = Math.abs(d.bin) > 1.4;
          const gone = far ? lose : 0;
          const lit = far ? tails : 0;
          return (
            <g key={`b${i}`} opacity={(1 - pile2Out) * (1 - gone)}>
              {lit > 0.01 && <circle cx={p.x} cy={p.y + gone * 90} r={R + 7} fill={MODEL} opacity={0.5 * lit} />}
              <Dot x={p.x} y={p.y + gone * 90} r={R} ch={CH} />
            </g>
          );
        })}
      {s.get(scene.feed) > 0.01 &&
        [-1, 1].map((side) => {
          const f = s.get(scene.feed);
          const x0 = X(side * 1.62);
          const y0 = BASE - 34;
          const x1 = X(side * 1.15);
          const y1 = Y(gauss(side * 1.15, FIT.mu, FIT.sd)) - 16;
          const cx = X(side * 2.15);
          const cy = 340;
          const ang = (Math.atan2(y1 - cy, x1 - cx) * 180) / Math.PI;
          return (
            <g key={side}>
              <path d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={SAMPLE} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - f} />
              {f > 0.95 && <path d="M-16 -12 L0 0 L-16 12" fill="none" stroke={SAMPLE} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${x1} ${y1}) rotate(${ang})`} />}
            </g>
          );
        })}
      <Txt x={X(0)} y={Y(0.5) - 2} size={36} weight={700} color={MODEL} opacity={s.get(scene.goFirst)}>
        tails go first
      </Txt>

      {/* lap two starts here */}
      <Txt x={950} y={290} size={28} weight={500} color={INK} anchor="middle" opacity={s.get(scene.nextLab)}>
        next lap starts here
      </Txt>

      {/* the refit's numbers */}
      {spreadA > 0.01 && (
        <g opacity={spreadA}>
          <Txt x={300} y={86} size={28} weight={500} color={QUIET}>
            spread
          </Txt>
          <Txt x={190} y={160} size={72} weight={700} color={TRUTH} anchor="middle">
            1.00
          </Txt>
          <Txt x={300} y={152} size={44} weight={500} color={QUIET}>
            →
          </Txt>
          <Txt x={412} y={160} size={72} weight={700} color={MODEL} anchor="middle">
            0.89
          </Txt>
          <Tag x={300} y={200} opacity={1 - name}>
            one run of a toy
          </Tag>
        </g>
      )}
      {centerA > 0.01 && (
        <g opacity={centerA}>
          <line x1={X(0)} x2={X(0)} y1={BASE} y2={Y(gauss(0, 0, 1)) + 4} stroke={TRUTH} strokeWidth={3} strokeDasharray="8 7" />
          <line x1={X(FIT.mu)} x2={X(FIT.mu)} y1={BASE} y2={Y(gauss(FIT.mu, FIT.mu, FIT.sd)) + 4} stroke={MODEL} strokeWidth={4} />
          <Txt x={980} y={86} size={28} weight={500} color={QUIET}>
            center
          </Txt>
          <Txt x={895} y={160} size={72} weight={700} color={TRUTH} anchor="middle">
            0
          </Txt>
          <Txt x={975} y={152} size={44} weight={500} color={QUIET}>
            →
          </Txt>
          <Txt x={1075} y={160} size={72} weight={700} color={MODEL} anchor="middle">
            0.18
          </Txt>
        </g>
      )}

      {/* the question */}
      <Txt x={640} y={178} size={46} weight={700} color={INK} opacity={s.get(scene.ask)}>
        Does it work?
      </Txt>
      {s.get(scene.survive) > 0.01 && ringA > 0.01 && (
        <Txt x={640} y={250} size={40} weight={700} color={INK} opacity={s.get(scene.survive) * ringA}>
          what survives?
        </Txt>
      )}

      {/* thirty laps: a small wheel with a packet going round */}
      {ring2 > 0.01 && (
        <g opacity={ring2}>
          <circle cx={1010} cy={150} r={70} fill="none" stroke={QUIET} strokeOpacity={0.5} strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - clamp(ring2 * 1.02)} />
          {(() => {
            const a = (s.get(scene.packet) % 1) * Math.PI * 2;
            const px = 1010 + 70 * Math.sin(a);
            const py = 150 - 70 * Math.cos(a);
            return (
              <g>
                <circle cx={px} cy={py} r={20} fill={SAMPLE} opacity={0.22} />
                <circle cx={px} cy={py} r={10} fill={SAMPLE} />
              </g>
            );
          })()}
          <Txt x={1010} y={178} size={26} weight={500} color={QUIET} opacity={s.get(scene.laps)}>
            laps
          </Txt>
          <Txt x={1010} y={128} size={44} weight={800} color={INK} opacity={s.get(scene.laps)}>
            30
          </Txt>
        </g>
      )}
      {/* the sample counter */}
      {s.get(scene.count) > 0.01 && (
        <g opacity={s.get(scene.count)}>
          <Txt x={1000} y={86} size={28} weight={500} color={QUIET}>
            samples
          </Txt>
          <Txt x={1000} y={160} size={72} weight={700} color={SAMPLE}>
            {Math.min(50, Math.floor(drops + 0.0001))}
          </Txt>
        </g>
      )}

      {/* the name */}
      {name > 0.01 && (
        <g opacity={name}>
          <Txt x={1065} y={318 - (1 - name) * 20} size={60} weight={800} color={MODEL} spacing={1}>
            model
          </Txt>
          <Txt x={1065} y={382 - (1 - name) * 20} size={60} weight={800} color={MODEL} spacing={1}>
            collapse
          </Txt>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
