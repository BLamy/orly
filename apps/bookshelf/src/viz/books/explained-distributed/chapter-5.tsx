// Distributed Systems, chapter 5: a five-page web drawn large, each page's circle as big as its rank. A random surfer
// counts visits, then all the probability is pushed down every link at once, a bored surfer teleports, and the damped
// ranks freeze into the share of the surfer's time.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, GOLD, INK, MSG, Message, RIGHT, SOFT, Txt, bump, clamp01, lerp, mix, mono, pathPoint, smooth } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-5';
const on = voice.on;

// ── the web ──────────────────────────────────────────────────────────────
const PAGES = ['home', 'docs', 'blog', 'shop', 'wiki'] as const;
type Page = (typeof PAGES)[number];
const POS: Record<Page, { x: number; y: number }> = {
  home: { x: 190, y: 290 },
  docs: { x: 480, y: 122 },
  blog: { x: 770, y: 270 },
  shop: { x: 650, y: 466 },
  wiki: { x: 370, y: 466 },
};
const LINKS: [Page, Page][] = [
  ['home', 'docs'],
  ['home', 'blog'],
  ['docs', 'blog'],
  ['blog', 'home'],
  ['blog', 'shop'],
  ['blog', 'wiki'],
  ['shop', 'home'],
  ['shop', 'wiki'],
  ['wiki', 'home'],
];
const OUT: Record<Page, Page[]> = { home: [], docs: [], blog: [], shop: [], wiki: [] };
LINKS.forEach(([a, b]) => OUT[a].push(b));
type Vec = Record<Page, number>;
const uniform = (): Vec => ({ home: 0.2, docs: 0.2, blog: 0.2, shop: 0.2, wiki: 0.2 });
/** one pass: every page splits its amount equally over its links; d is the share that follows links */
function pass(r: Vec, d: number): Vec {
  const n = {} as Vec;
  PAGES.forEach((p) => (n[p] = (1 - d) / PAGES.length));
  PAGES.forEach((p) => OUT[p].forEach((q) => (n[q] += (d * r[p]) / OUT[p].length)));
  return n;
}
const iterate = (start: Vec, d: number, n: number) => {
  const seq = [start];
  for (let i = 0; i < n; i++) seq.push(pass(seq[seq.length - 1], d));
  return seq;
};
const PLAIN = iterate(uniform(), 1, 14); // pass 0 .. 14, no damping
let LIMIT = PLAIN[PLAIN.length - 1];
for (let i = 0; i < 400; i++) LIMIT = pass(LIMIT, 1);
const DAMPED = iterate(LIMIT, 0.85, 14);
let FINAL = DAMPED[DAMPED.length - 1];
for (let i = 0; i < 400; i++) FINAL = pass(FINAL, 0.85);
DAMPED.push(FINAL);
const FROM_DOCS = iterate({ home: 0, docs: 1, blog: 0, shop: 0, wiki: 0 }, 0.85, 14);
FROM_DOCS.push(FINAL);
const FROM_EVEN = iterate(uniform(), 0.85, 14);
FROM_EVEN.push(FINAL);
const f2 = (x: number) => x.toFixed(2);
if (PAGES.map((p) => f2(PLAIN[1][p])).join() !== '0.37,0.10,0.30,0.07,0.17') throw new Error('pass 1 drifted');
if (PAGES.map((p) => f2(PLAIN[2][p])).join() !== '0.30,0.18,0.28,0.10,0.13') throw new Error('pass 2 drifted');
if (PAGES.map((p) => f2(FINAL[p])).join() !== '0.29,0.15,0.29,0.11,0.16') throw new Error('damped ranks drifted');
// the example walk, 16 stops from docs; every hop follows a real link
const WALK: Page[] = ['docs', 'blog', 'shop', 'home', 'blog', 'wiki', 'home', 'docs', 'blog', 'home', 'blog', 'shop', 'wiki', 'home', 'docs', 'blog'];
WALK.slice(1).forEach((p, i) => {
  if (!OUT[WALK[i]].includes(p)) throw new Error(`walk hop ${WALK[i]}→${p} is not a link`);
});
// the walk closes into a loop (blog → home → docs) so the eternal surfer can keep going at the end
const LOOP: Page[] = [...WALK, 'home'];
LOOP.forEach((p, i) => {
  if (!OUT[p].includes(LOOP[(i + 1) % LOOP.length])) throw new Error('loop is not made of links');
});
const visitsAfter = (k: number): Vec => {
  const v = { home: 0, docs: 0, blog: 0, shop: 0, wiki: 0 } as Vec;
  WALK.slice(0, k).forEach((p) => v[p]++);
  return v;
};
if (PAGES.map((p) => visitsAfter(16)[p]).join() !== '4,3,5,2,2') throw new Error('visits drifted');

const K = 175;
const ETERNAL_AT = on(9, 'Rank'); // circle radius = K × √share
const radius = (share: number) => K * Math.sqrt(Math.max(0.004, share));

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const label = (name: string, inAt: number, out?: number, dur = 0.5) => {
    const ch = c(name);
    tl.tween(ch, 1, { at: inAt, dur, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.move });
    return ch;
  };
  const pages = c('pages');
  tl.tween(pages, 1, { at: 0.05, dur: 0.9, ease: ease.linear });
  const links = c('links');
  tl.tween(links, 1, { at: on(0, 'nine') - 0.1, dur: 1.4, ease: ease.linear });
  const ask = c('ask');
  tl.tween(ask, 1, { at: on(0, 'ask'), dur: 1.2, ease: ease.linear });
  const votes = c('votes');
  tl.tween(votes, 1, { at: on(1, 'vote'), dur: 1.1, ease: ease.linear });
  const weigh = c('weigh');
  tl.tween(weigh, 1, { at: on(1, 'important'), dur: 0.6, ease: ease.move });
  tl.tween(weigh, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  // the surfer
  const surfer = label('surfer', on(2, 'page'), on(4, 'Ship'));
  const walk = c('walk');
  tl.tween(walk, WALK.length - 1, { at: on(2, 'click'), dur: 7.7, ease: ease.linear });
  const count = c('count');
  tl.tween(count, 1, { at: on(3, 'Count'), dur: 0.8, ease: ease.move });
  // all at once: reset to 0.2, then passes
  const reset = c('reset');
  tl.tween(reset, 1, { at: on(4, 'Ship'), dur: 0.9, ease: ease.move });
  const passes = c('passes');
  tl.tween(passes, 1, { at: on(4, 'every') + 0.2, dur: 1.4, ease: ease.move });
  tl.tween(passes, 2, { at: on(5, 'matrix'), dur: 1.0, ease: ease.move });
  tl.tween(passes, 14, { at: on(5, 'rank'), dur: 1.9, ease: ease.linear });
  const matrix = label('matrix', on(5, 'one'), voice.at(6));
  // the bored surfer
  const bored = c('bored');
  tl.tween(bored, 1, { at: on(6, 'bored'), dur: 1.0, ease: ease.move });
  const surfer2 = label('surfer2', on(6, 'surfer'), voice.at(7) + 0.5);
  const dial = label('dial', on(6, 'jumps'), on(7, '85/15'));
  const blend = label('blend', on(7, '85/15'), on(8, 'damping'));
  const working = label('working', on(7, 'teleport'), on(8, 'damping'));
  const trap = c('trap');
  tl.tween(trap, 1, { at: on(7, 'No'), dur: 1.4, ease: ease.linear });
  tl.tween(trap, 2, { at: voice.at(8) + 0.4, dur: 0.5, ease: ease.move });
  // damping, frozen
  const damp = c('damp');
  tl.tween(damp, 14, { at: on(8, 'damping'), dur: 1.0, ease: ease.linear });
  tl.tween(damp, 15, { at: on(8, 'bars') - 0.2, dur: 0.5, ease: ease.move });
  const frozen = label('frozen', on(8, 'freeze') - 0.1, voice.at(9) + 0.2);
  const locks = label('locks', on(8, 'freeze') - 0.1);
  const eternal = c('eternal');
  tl.tween(eternal, 1, { at: on(9, 'Rank'), dur: 0.6, ease: ease.move });
  const ghosts = c('ghosts');
  tl.tween(ghosts, 15, { at: on(9, 'Start') + 0.2, dur: 2.0, ease: ease.move });
  const ghostsOut = c('ghostsOut');
  tl.tween(ghostsOut, 1, { at: on(9, 'Rank') - 0.2, dur: 0.5, ease: ease.move });
  const pct = c('pct');
  tl.tween(pct, 1, { at: on(9, 'Rank'), dur: 0.6, ease: ease.move });

  const L = {
    nine: label('nine', on(0, 'Five') + 0.2, voice.at(1)),
    which: label('which', on(0, 'Which'), voice.at(1)),
    year: label('year', on(0, '1998'), voice.at(1)),
    vote: label('vote', on(1, 'link'), voice.at(2)),
    weighs: label('weighs', on(1, 'important'), voice.at(2)),
    circular: label('circular', on(1, 'Circular'), voice.at(2)),
    rs: label('rs', on(2, 'surfer'), voice.at(3)),
    visits: label('visits', on(3, 'Count'), voice.at(4)),
    start: label('start', on(4, 'Ship'), voice.at(5)),
    pushes: label('pushes', on(4, 'every'), voice.at(5)),
    passLbl: label('passLbl', on(4, 'every') + 1.0, voice.at(6)),
    stops: label('stops', on(5, 'until'), voice.at(6) + 1.0),
    boredLbl: label('boredLbl', on(6, 'bored'), voice.at(7)),
    stat: label('stat', on(8, 'stationary'), voice.at(9) + 0.2),
    same: label('same', on(9, 'land'), on(9, 'Rank') - 0.1),
    time: label('time', on(9, 'Rank')),
  };
  return { tl, ch: { life, pages, links, ask, votes, weigh, surfer, walk, count, reset, passes, matrix, bored, surfer2, dial, blend, working, trap, damp, frozen, locks, eternal, ghosts, ghostsOut, pct, ...L } };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** a value from a sequence of passes at fractional pass p */
const seqAt = (seq: Vec[], p: number): Vec => {
  const i = Math.max(0, Math.min(seq.length - 2, Math.floor(p)));
  const u = smooth(clamp01(p - i));
  const out = {} as Vec;
  PAGES.forEach((q) => (out[q] = lerp(seq[i][q], seq[i + 1][q], u)));
  return out;
};

/** each page's share now, and how to write it */
function shares(v: V): { s: Vec; text: (p: Page) => string } {
  const stop = Math.min(WALK.length, Math.floor(v.walk + 1e-6) + 1);
  if (v.reset <= 0) {
    const counts = visitsAfter(stop);
    const s = {} as Vec;
    PAGES.forEach((p) => (s[p] = lerp(0.2, counts[p] / stop, v.count)));
    return { s, text: (p) => (v.count > 0.3 ? String(counts[p]) : '') };
  }
  if (v.damp <= 0) {
    if (v.passes <= 0) {
      const counts = visitsAfter(WALK.length);
      const s = {} as Vec;
      PAGES.forEach((p) => (s[p] = lerp(counts[p] / WALK.length, 0.2, v.reset)));
      return { s, text: (p) => (v.reset > 0.5 ? '0.20' : String(counts[p])) };
    }
    const s = seqAt(PLAIN, v.passes);
    const shown = PLAIN[Math.round(v.passes)];
    return { s, text: (p) => f2(v.passes >= 13.9 ? LIMIT[p] : shown[p]) };
  }
  const s = seqAt(DAMPED, v.damp);
  const shown = DAMPED[Math.min(DAMPED.length - 1, Math.round(v.damp))];
  return { s, text: (p) => (v.pct > 0.5 ? `${Math.round(FINAL[p] * 100)}%` : f2(shown[p])) };
}

/** the curved link from a to b, trimmed to the circles */
function linkGeom(a: Page, b: Page, ra: number, rb: number) {
  const A = POS[a];
  const B = POS[b];
  const len = Math.hypot(B.x - A.x, B.y - A.y);
  const u0 = (ra + 6) / len;
  const u1 = 1 - (rb + 14) / len;
  const arc = 0.09;
  const pt = (u: number) => pathPoint(A.x, A.y, B.x, B.y, u, arc);
  return { pt, u0, u1, A, B, arc };
}

function Links({ v, s }: { v: V; s: Vec }) {
  const out: ReactElement[] = [];
  LINKS.forEach(([a, b], k) => {
    const draw = clamp01(v.links * 9.5 - k);
    if (draw <= 0) return;
    const g = linkGeom(a, b, radius(s[a]), radius(s[b]));
    const end = lerp(g.u0, g.u1, draw);
    let d = '';
    for (let j = 0; j <= 16; j++) {
      const p = g.pt(lerp(g.u0, end, j / 16));
      d += `${j ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    const tip = g.pt(end);
    const back = g.pt(end - 0.02);
    const deg = (Math.atan2(tip.y - back.y, tip.x - back.x) * 180) / Math.PI;
    const glow = bump(clamp01(v.ask * 1.6 - k * 0.07)) + bump(clamp01(v.votes * 1.6 - k * 0.07));
    const heavy = a === 'home' ? v.weigh : 0;
    const w = 3.5 + 6 * heavy;
    const color = mix('#56688c', '#9fb3d6', clamp01(glow + heavy));
    out.push(
      <g key={k}>
        <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
        <path d="M-15 -9 L5 0 L-15 9 Z" fill={color} transform={`translate(${tip.x} ${tip.y}) rotate(${deg})`} />
      </g>,
    );
  });
  return <g>{out}</g>;
}

function Pages({ v, s, text }: { v: V; s: Vec; text: (p: Page) => string }) {
  const stop = Math.min(WALK.length - 1, Math.floor(v.walk + 1e-6));
  return (
    <g>
      {PAGES.map((p, k) => {
        const show = clamp01(v.pages * 3 - k * 0.4);
        if (show <= 0) return null;
        const { x, y } = POS[p];
        const r = radius(s[p]) * (0.6 + 0.4 * smooth(show));
        const here = v.surfer > 0.5 && WALK[stop] === p ? 1 : 0;
        const homeGlow = p === 'home' ? v.weigh : 0;
        const val = text(p);
        const lock = v.locks;
        return (
          <g key={p} opacity={show}>
            <circle cx={x} cy={y} r={r * (1.22 + 0.06 * Math.sin(v.life * 1.7 + k * 1.3))} fill="#2dd4bf" opacity={0.05 + 0.08 * (here + homeGlow)} />
            <circle cx={x} cy={y} r={r * 1.12} fill="#2dd4bf" opacity={0.06} />
            <circle cx={x} cy={y} r={r} fill={`url(#${ID}-page)`} stroke={mix('#2dd4bf', MSG, here)} strokeWidth={3 + 2 * here} />
            <ellipse cx={x - r * 0.25} cy={y - r * 0.42} rx={r * 0.5} ry={r * 0.22} fill="#ffffff" opacity={0.08} />
            <text x={x} y={val ? y - 4 : y + 10} fontSize={28} fontWeight={800} textAnchor="middle" fill={INK} fontFamily="inherit">
              {p}
              {val && (
                <tspan x={x} dy={30} fontSize={26} fontFamily={mono} fill={v.pct > 0.5 ? GOLD : SOFT}>
                  {val}
                </tspan>
              )}
            </text>
            {lock > 0.01 && (
              <g opacity={lock} transform={`translate(${x + r * 0.72} ${y - r * 0.72})`}>
                <rect x={-11} y={-4} width={22} height={18} rx={4} fill={GOLD} />
                <path d="M-7 -4 v-5 a7 7 0 0 1 14 0 v5" fill="none" stroke={GOLD} strokeWidth={3.5} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** pink dots carrying each page's share down its links during a pass */
function Flow({ v, s }: { v: V; s: Vec }) {
  const out: ReactElement[] = [];
  const runs: { p: number; from: Vec }[] = [];
  if (v.passes > 0 && v.passes < 14 && v.damp <= 0) {
    const i = Math.floor(v.passes);
    runs.push({ p: v.passes - i, from: PLAIN[i] });
  }
  if (v.damp > 0 && v.damp < 14) {
    const i = Math.floor(v.damp);
    runs.push({ p: v.damp - i, from: DAMPED[i] });
  }
  runs.forEach(({ p, from }, j) => {
    if (p <= 0.02 || p >= 0.98) return;
    LINKS.forEach(([a, b], k) => {
      const g = linkGeom(a, b, radius(s[a]), radius(s[b]));
      const u = lerp(g.u0, g.u1, p);
      const q = g.pt(u);
      const amt = from[a] / OUT[a].length;
      out.push(<circle key={`${j}-${k}`} cx={q.x} cy={q.y} r={4 + 22 * Math.sqrt(amt * 0.6)} fill={MSG} opacity={0.85} />);
    });
  });
  return <g>{out}</g>;
}

function Surfer({ v, s }: { v: V; s: Vec }) {
  const out: ReactElement[] = [];
  if (v.surfer > 0.01) {
    const w = v.walk;
    const i = Math.min(WALK.length - 2, Math.floor(w));
    const u = w >= WALK.length - 1 ? 1 : clamp01((w - i) * 1.6 - 0.3);
    const a = WALK[i];
    const b = WALK[i + 1];
    // a faint trail of the last few hops
    for (let k = Math.max(0, i - 3); k < i; k++) {
      const g = linkGeom(WALK[k], WALK[k + 1], radius(s[WALK[k]]), radius(s[WALK[k + 1]]));
      let d = '';
      for (let j = 0; j <= 12; j++) {
        const p = g.pt(lerp(g.u0, g.u1, j / 12));
        d += `${j ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
      out.push(<path key={`t${k}`} d={d} fill="none" stroke={MSG} strokeWidth={4} opacity={0.18 + 0.12 * (k - i + 3)} strokeLinecap="round" />);
    }
    if (w <= 0 || u <= 0 || u >= 1) {
      const p = POS[u >= 1 && w > 0 ? b : a];
      const r = radius(s[u >= 1 && w > 0 ? b : a]);
      out.push(<circle key="dot" cx={p.x} cy={p.y - r - 16} r={12} fill={MSG} opacity={v.surfer} />);
    } else {
      const g = linkGeom(a, b, radius(s[a]), radius(s[b]));
      const A = g.pt(g.u0);
      const B = g.pt(g.u1);
      out.push(<Message key="dot" x1={A.x} y1={A.y} x2={B.x} y2={B.y} u={u} r={12} arc={g.arc} opacity={v.surfer} />);
    }
  }
  // the eternal surfer: keeps clicking round the loop until the end
  if (v.eternal > 0.01) {
    const hop = Math.max(0, (v.life - ETERNAL_AT) / 0.8);
    const i = Math.floor(hop) % LOOP.length;
    const a = LOOP[i];
    const b = LOOP[(i + 1) % LOOP.length];
    const u = smooth(clamp01((hop - Math.floor(hop)) * 1.5 - 0.25));
    const g = linkGeom(a, b, radius(s[a]), radius(s[b]));
    const A = g.pt(g.u0);
    const B = g.pt(g.u1);
    out.push(<Message key="eternal" x1={A.x} y1={A.y} x2={B.x} y2={B.y} u={u} r={11} arc={g.arc} opacity={v.eternal} />);
  }
  // the bored surfer: on wiki, about to click, then a dashed jump to docs
  if (v.surfer2 > 0.01) {
    const from = POS.wiki;
    const to = POS.docs;
    const rf = radius(s.wiki);
    const rt = radius(s.docs);
    const a = { x: from.x - rf * 0.2, y: from.y - rf - 14 };
    const b = { x: to.x - rt - 16, y: to.y + 10 };
    const u = smooth(v.bored);
    const pt = (t: number) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - Math.sin(Math.PI * t) * 70 });
    let d = '';
    for (let j = 0; j <= 24; j++) {
      const p = pt((u * j) / 24);
      d += `${j ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    const head = pt(u);
    out.push(
      <g key="bored" opacity={v.surfer2}>
        {u > 0 && <path d={d} fill="none" stroke={MSG} strokeWidth={4} strokeDasharray="10 8" />}
        <circle cx={head.x} cy={head.y} r={12} fill={MSG} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

/** the 5 × 5 grid of link shares: column = the page that links, row = the page linked to */
function Matrix({ v, passNo }: { v: V; passNo: number }) {
  if (v.matrix <= 0.01) return null;
  const x0 = 960;
  const y0 = 196;
  const cs = 46;
  const frac = (from: Page, to: Page) => (OUT[from].includes(to) ? (OUT[from].length === 1 ? '1' : OUT[from].length === 2 ? '½' : '⅓') : '·');
  return (
    <g opacity={v.matrix}>
      <Txt x={1075} y={128} size={44} anchor="middle" weight={800} family={mono}>
        {`pass ${passNo}`}
      </Txt>
      <rect x={x0 - 6} y={y0 - 6} width={cs * 5 + 12} height={cs * 5 + 12} rx={12} fill="#111a2c" stroke="#3b4a66" strokeWidth={2} />
      <text fontSize={22} fontWeight={700} fontFamily={mono} fill={DIM} textAnchor="middle">
        {PAGES.map((p, k) => (
          <tspan key={p} x={x0 + cs * k + cs / 2} y={y0 - 16}>
            {p[0]}
          </tspan>
        ))}
      </text>
      <text fontSize={22} fontWeight={700} fontFamily={mono} fill={DIM} textAnchor="middle">
        {PAGES.map((p, k) => (
          <tspan key={p} x={x0 - 24} y={y0 + cs * k + cs / 2 + 8}>
            {p[0]}
          </tspan>
        ))}
      </text>
      {PAGES.map((to, r) => (
        <text key={to} fontSize={26} fontWeight={800} fontFamily={mono} textAnchor="middle">
          {PAGES.map((from, k) => (
            <tspan key={from} x={x0 + cs * k + cs / 2} y={y0 + cs * r + cs / 2 + 9} fill={OUT[from].includes(to) ? INK : '#4b5a78'}>
              {frac(from, to)}
            </tspan>
          ))}
        </text>
      ))}
      <Txt x={1075} y={470} size={24} anchor="middle" color={SOFT}>
        one pass = one matrix multiply
      </Txt>
    </g>
  );
}

function Right({ v }: { v: V }) {
  const RX = 1070;
  const passNo = Math.max(1, Math.min(14, Math.round(v.passes)));
  return (
    <g>
      <Txt x={RX} y={180} size={40} anchor="middle" weight={800} opacity={v.nine}>
        5 pages, 9 links
      </Txt>
      <Txt x={RX} y={240} size={30} anchor="middle" color={SOFT} opacity={v.which}>
        which matters most?
      </Txt>
      <Txt x={RX} y={330} size={26} anchor="middle" color={DIM} opacity={v.year}>
        1998: Brin and Page
      </Txt>
      <Txt x={RX} y={200} size={40} anchor="middle" weight={800} opacity={v.vote}>
        link = vote
      </Txt>
      <Txt x={RX} y={256} size={28} anchor="middle" color={SOFT} opacity={v.weighs}>
        important pages
        <tspan x={RX} dy={34}>
          weigh more
        </tspan>
      </Txt>
      {v.circular > 0.01 && (
        <g opacity={v.circular}>
          <path d="M1040 370 a40 40 0 1 1 18 34" fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
          <path d="M1048 398 l12 8 l-2 -14" fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <Txt x={1110} y={386} size={32} weight={800} color={GOLD}>
            circular?
          </Txt>
        </g>
      )}
      <Txt x={RX} y={200} size={40} anchor="middle" weight={800} color={MSG} opacity={v.rs}>
        random surfer
        <tspan x={RX} dy={44} fontSize={28} fill={SOFT} fontWeight={600}>
          start: docs
        </tspan>
      </Txt>
      <Txt x={RX} y={200} size={34} anchor="middle" weight={800} opacity={v.visits}>
        visits in 16 stops
        <tspan x={RX} dy={40} fontSize={26} fill={DIM} fontWeight={600}>
          an example walk
        </tspan>
      </Txt>
      <Txt x={RX} y={180} size={30} anchor="middle" weight={700} opacity={v.start}>
        start: 1 ÷ 5 = 0.2 each
      </Txt>
      <Txt x={RX} y={240} size={28} anchor="middle" color={MSG} opacity={v.pushes}>
        every page pushes
        <tspan x={RX} dy={34}>
          its share down its links
        </tspan>
      </Txt>
      <Txt x={RX} y={380} size={52} anchor="middle" weight={800} family={mono} opacity={v.passLbl * (1 - v.matrix)}>
        pass 1
      </Txt>
      <Matrix v={v} passNo={passNo} />
      <Txt x={RX} y={516} size={26} anchor="middle" color={RIGHT} weight={700} opacity={v.stops * (v.matrix > 0.01 ? 1 : 0)}>
        until it stops changing
      </Txt>
      {v.dial > 0.01 && (
        <g opacity={v.dial}>
          <circle cx={RX} cy={300} r={70} fill="none" stroke="#2a3550" strokeWidth={16} />
          <path d={arc(RX, 300, 70, 0, 54)} fill="none" stroke={MSG} strokeWidth={16} strokeLinecap="round" />
          <Txt x={RX} y={316} size={44} anchor="middle" weight={800} color={MSG}>
            15%
          </Txt>
        </g>
      )}
      <Txt x={RX} y={180} size={30} anchor="middle" weight={700} color={MSG} opacity={v.boredLbl}>
        bored: jump anywhere
      </Txt>
      {v.blend > 0.01 && (
        <g opacity={v.blend}>
          <rect x={890} y={130} width={340 * 0.85 * smooth(v.blend)} height={56} rx={8} fill="#56688c" />
          <rect x={890 + 340 * 0.85} y={130} width={340 * 0.15 * smooth(v.blend)} height={56} rx={8} fill={MSG} />
          <Txt x={900} y={168} size={28} weight={800}>
            85% follow a link
          </Txt>
          <Txt x={1230} y={226} size={26} anchor="end" weight={800} color={MSG}>
            15% teleport
          </Txt>
        </g>
      )}
      <Txt x={RX} y={292} size={30} anchor="middle" family={mono} weight={700} opacity={v.working}>
        0.15 ÷ 5 = 0.03
        <tspan x={RX} dy={34} fontSize={24} fill={SOFT} fontFamily="inherit">
          + 0.85 × the links’ shares
        </tspan>
      </Txt>
      <Trap v={v} />
      <Txt x={RX} y={200} size={44} anchor="middle" weight={800} color={GOLD} opacity={v.frozen * (1 - v.time)}>
        frozen
      </Txt>
      <Txt x={RX} y={250} size={26} anchor="middle" color={SOFT} opacity={v.stat * (1 - v.time)}>
        stationary = no longer
        <tspan x={RX} dy={32}>
          changing
        </tspan>
      </Txt>
      <Txt x={RX} y={460} size={28} anchor="middle" color={SOFT} opacity={v.same}>
        same end
        <tspan x={RX} dy={34}>
          from any start
        </tspan>
      </Txt>
      <Txt x={RX} y={220} size={36} anchor="middle" weight={800} color={GOLD} opacity={v.time}>
        rank =
        <tspan x={RX} dy={44} fontSize={30} fill={INK}>
          share of the
        </tspan>
        <tspan x={RX} dy={38} fontSize={30} fill={INK}>
          surfer’s time
        </tspan>
      </Txt>
    </g>
  );
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const pt = (a: number) => {
    const rad = ((a - 90) * Math.PI) / 180;
    return `${(cx + r * Math.cos(rad)).toFixed(1)} ${(cy + r * Math.sin(rad)).toFixed(1)}`;
  };
  return `M${pt(a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1)}`;
}

/** a made-up trap: two pages that only link to each other, and the jump out of it */
function Trap({ v }: { v: V }) {
  if (v.trap <= 0 || v.trap >= 2) return null;
  const op = v.trap <= 1 ? clamp01(v.trap * 3) : 1 - clamp01(v.trap - 1);
  const u = clamp01(v.trap * 1.4 - 0.4);
  const a = { x: 980, y: 440 };
  const b = { x: 1100, y: 440 };
  const out = { x: 1200, y: 360 };
  const pt = (t: number) => ({ x: lerp(b.x, out.x, t), y: lerp(b.y, out.y, t) - Math.sin(Math.PI * t) * 50 });
  let d = '';
  for (let j = 0; j <= 16; j++) {
    const p = pt((u * j) / 16);
    d += `${j ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }
  return (
    <g opacity={op}>
      <path d={`M${a.x + 30} ${a.y - 10} Q${(a.x + b.x) / 2} ${a.y - 40} ${b.x - 30} ${b.y - 10}`} fill="none" stroke="#56688c" strokeWidth={3.5} />
      <path d={`M${b.x - 30} ${b.y + 10} Q${(a.x + b.x) / 2} ${a.y + 40} ${a.x + 30} ${a.y + 10}`} fill="none" stroke="#56688c" strokeWidth={3.5} />
      <circle cx={a.x} cy={a.y} r={28} fill={`url(#${ID}-page)`} stroke="#2dd4bf" strokeWidth={2.5} />
      <circle cx={b.x} cy={b.y} r={28} fill={`url(#${ID}-page)`} stroke="#2dd4bf" strokeWidth={2.5} />
      {u > 0 && <path d={d} fill="none" stroke={MSG} strokeWidth={4} strokeDasharray="9 7" />}
      <Txt x={1040} y={510} size={24} anchor="middle" color={DIM}>
        a made-up trap
      </Txt>
    </g>
  );
}

/** two runs from different starts, as rings that settle on the same sizes */
function Ghosts({ v }: { v: V }) {
  if (v.ghosts <= 0 || v.ghostsOut >= 1) return null;
  const A = seqAt(FROM_DOCS, v.ghosts);
  const B = seqAt(FROM_EVEN, v.ghosts);
  return (
    <g opacity={1 - v.ghostsOut}>
      {PAGES.map((p) => (
        <g key={p}>
          <circle cx={POS[p].x} cy={POS[p].y} r={radius(A[p])} fill="none" stroke={MSG} strokeWidth={3} strokeDasharray="8 6" />
          <circle cx={POS[p].x} cy={POS[p].y} r={radius(B[p])} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="3 6" />
        </g>
      ))}
      <Txt x={1070} y={330} size={26} anchor="middle" color={MSG}>
        start: all on docs
        <tspan x={1070} dy={36} fill={GOLD}>
          start: 0.2 each
        </tspan>
      </Txt>
    </g>
  );
}

export function Render({ s: state }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = state.get(scene.ch[k]);
  const { s, text } = shares(v);
  return (
    <g>
      <defs>
        <radialGradient id={`${ID}-page`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#1f5f63" />
          <stop offset="1" stopColor="#0f2a33" />
        </radialGradient>
      </defs>
      <Links v={v} s={s} />
      <Flow v={v} s={s} />
      <Pages v={v} s={s} text={text} />
      <Ghosts v={v} />
      <Surfer v={v} s={s} />
      <Right v={v} />
    </g>
  );
}
export const vizScene = () => scene;
