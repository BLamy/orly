// The Query Cache, chapter 1: one query falls out of a rain of millions, rides the serving path, is parsed into a
// key, costs the heavy machinery a full search, and leaves us with a small box of memory beside a tower of data.
import type { ReactNode } from 'react';
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AnswerCard,
  CachePanel,
  CastDefs,
  ClockRing,
  GREEN,
  GREEN_LIT,
  Glow,
  HEAT,
  KeyIcon,
  Label,
  Machinery,
  MUTED,
  PAPER_GREY,
  PAPER_INK,
  QueryCard,
  RED,
  RED_LIT,
  SLATE,
  SLATE_LIT,
  STEEL_RIM,
  textWidth,
  ui,
  Slot,
  TEXT,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  win,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'sds-query-cache-1';
const W = 1280;

// ── the rain of queries (line 0) that becomes the stream through the gate (line 1) ──
const RAIN_N = 44;
const rain = (() => {
  const r = mulberry32(71);
  return Array.from({ length: RAIN_N }, (_, i) => ({
    x: 60 + ((i * 0.6180339 + r() * 0.3) % 1) * 1160,
    speed: 70 + r() * 70,
    phase: r() * 860,
    s: 0.75 + r() * 0.45,
    sx: r() * 1460,
    sy: (r() - 0.5) * 74,
    w: 0.45 + r() * 0.45,
  }));
})();

// ── the serving path ──
const PIPE_Y = 400;
const PIPE_H = 120;
const PIPE_X0 = 60;
const PIPE_X1 = 1220;
const WEB_X = 235;
const API_X = 490;
const CACHE_X = 720;
const MACH = { x: 920, y: 290, w: 270, h: 220 };

// ── the parsed card: where its words sit at each stage, worked out from their widths ──
const FS = 40; // font size of the big card
const EM = FS;
const UPPER = ['New', 'York'];
const LOWER = ['new', 'york'];
interface Lay {
  x: number[]; // left edge of each of the four words
  w: number[]; // their widths
  total: number;
  tags: number[]; // left edges of <b> and </b>
  ands: number[]; // left edges of the three ANDs
}
function layout(words: string[], gap: number, withTags = false, withAnds = false): Lay {
  const w = words.map((t) => textWidth(t, FS));
  const tagW = [textWidth('<b>', FS), textWidth('</b>', FS)];
  const andW = textWidth('AND', FS);
  const x: number[] = [];
  const tags: number[] = [0, 0];
  const ands: number[] = [0, 0, 0];
  let at = 0;
  words.forEach((_, i) => {
    if (i > 0) {
      at += gap;
      if (withAnds) {
        ands[i - 1] = at;
        at += andW + gap;
      }
    }
    if (withTags && i === 0) {
      tags[0] = at;
      at += tagW[0] + 0.1 * EM;
    }
    x.push(at);
    at += w[i];
    if (withTags && i === 0) {
      at += 0.1 * EM;
      tags[1] = at;
      at += tagW[1];
    }
  });
  const half = at / 2;
  return { x: x.map((v) => v - half), w, total: at, tags: tags.map((v) => v - half), ands: ands.map((v) => v - half) };
}
const L_RAW = layout(['WETHER', 'in', 'New', 'York'], 0.32 * EM, true);
const L_STRIP = layout(['WETHER', 'in', 'New', 'York'], 0.32 * EM);
const L_SPLIT = layout(['WETHER', 'in', 'New', 'York'], 1.5 * EM);
const L_TYPO = layout(['WEATHER', 'in', 'New', 'York'], 1.5 * EM);
const L_LOWER = layout(['weather', 'in', 'new', 'york'], 1.5 * EM);
const L_KEY = layout(['weather', 'in', 'new', 'york'], 0.32 * EM, false, true);
const lerpArr = (a: number[], b: number[], u: number) => a.map((v, i) => lerp(v, b[i], u));
function layAt(st: number, sp: number, ty: number, lo: number, jo: number): { x: number[]; w: number[]; total: number } {
  const steps: [Lay, number][] = [
    [L_STRIP, st],
    [L_SPLIT, sp],
    [L_TYPO, ty],
    [L_LOWER, lo],
    [L_KEY, jo],
  ];
  let x = L_RAW.x;
  let w = L_RAW.w;
  let total = L_RAW.total;
  for (const [l, u] of steps) {
    x = lerpArr(x, l.x, u);
    w = lerpArr(w, l.w, u);
    total = lerp(total, l.total, u);
  }
  return { x, w, total };
}

// ── the race: reading one megabyte, every block the same 250 µs ──
const BLOCK = 42;
const PITCH = 48;
const RACE_X = 270;
const ROW_MEM = 150;
const ROW_SSD = 246;
const ROW_DISK = 316;
const DISK_COLS = 20;
const BLOCK_SECS = 0.035; // every row fills at the same rate, one block per 0.035 s

// ── popularity (made up): a few tall bars, many tiny ones ──
const BARS = Array.from({ length: 18 }, (_, i) => 330 / Math.pow(i + 1, 1.15));
const BAR_X0 = 190;
const BAR_STEP = 52;
const BAR_BASE = 450;

// ── the entry: query 50 B, title 20 B, snippet 200 B ──
const BYTE_PX = 3;
const PARTS = [
  { name: 'query', bytes: 50, color: SLATE },
  { name: 'title', bytes: 20, color: PAPER_INK },
  { name: 'snippet', bytes: 200, color: PAPER_GREY },
];
const ENTRY_W = 270 * BYTE_PX;
const ENTRY_X0 = 640 - ENTRY_W / 2;
const ENTRY_Y = 175;

// ── the tower of every unique entry ──
const TOWER_X = 790;
const TOWER_W = 170;
const TOWER_BASE = 470;
const TOWER_PITCH = 18;

// ── the little cache box at the end ──
const BOX = { x: 180, y: 330, w: 260, h: 150 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string) => tl.channel(name, 0);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const heroIn = ch('heroIn');
  const serviceLbl = ch('serviceLbl');
  const million = ch('million');
  const rainAmt = ch('rain');
  tl.tween(heroIn, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(rainAmt, 0.18, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(serviceLbl, 1, { at: voice.on(0, 'search service'), dur: 0.5, ease: ease.enter });
  tl.tween(million, 1, { at: voice.on(0, 'Ten million'), dur: 0.6, ease: ease.pop });
  tl.tween(rainAmt, 0.4, { at: voice.on(0, 'typing'), dur: 1.2, ease: ease.enter });
  tl.tween(rainAmt, 1, { at: voice.on(0, 'never stop falling'), dur: 0.9, ease: ease.enter });

  // line 1
  const stream = ch('stream');
  const heroOut = ch('heroOut');
  const billion = ch('billion');
  const millionSmall = ch('millionSmall');
  const divide = ch('divide');
  const fourK = ch('fourK');
  const sun = ch('sun');
  tl.tween(stream, 1, { at: voice.on(1, 'ten billion'), dur: 1.6, ease: ease.move });
  tl.tween(heroOut, 1, { at: voice.on(1, 'ten billion'), dur: 0.9, ease: ease.move });
  tl.tween(billion, 1, { at: voice.on(1, 'ten billion'), dur: 0.6, ease: ease.pop });
  tl.tween(millionSmall, 1, { at: voice.on(1, 'ten billion'), dur: 0.8, ease: ease.move });
  tl.tween(divide, 1, { at: voice.on(1, 'works out'), dur: 0.5, ease: ease.enter });
  tl.tween(fourK, 1, { at: voice.on(1, 'four thousand'), dur: 0.6, ease: ease.pop });
  tl.tween(sun, 1, { at: voice.on(1, 'around the clock'), dur: 0.5, ease: ease.enter });
  const millionOut = ch('millionOut');
  tl.tween(millionOut, 1, { at: voice.end(1) + 0.1, dur: 0.5, ease: ease.move });

  // line 2
  const follow = ch('follow');
  const numsTop = ch('numsTop');
  const numsOut = ch('numsOut');
  const pipeDraw = ch('pipeDraw');
  const pipeVis = ch('pipeVis');
  const web = ch('web');
  const toWeb = ch('toWeb');
  const api = ch('api');
  const toApi = ch('toApi');
  const stationLbl = ch('stationLbl');
  tl.tween(follow, 1, { at: voice.on(2, 'Follow'), dur: 1.4, ease: ease.move });
  tl.tween(numsTop, 1, { at: voice.on(2, 'Follow'), dur: 0.9, ease: ease.move });
  tl.tween(numsOut, 1, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.move });
  tl.tween(pipeDraw, 1, { at: voice.on(2, 'Follow') + 0.2, dur: 1.3, ease: ease.draw });
  tl.tween(pipeVis, 1, { at: voice.on(2, 'Follow') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(web, 1, { at: voice.on(2, 'lands') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(toWeb, 1, { at: voice.on(2, 'lands'), dur: 0.8, ease: ease.move });
  tl.tween(api, 1, { at: voice.on(2, 'hands'), dur: 0.6, ease: ease.pop });
  tl.tween(toApi, 1, { at: voice.on(2, 'hands'), dur: 1.0, ease: ease.move });
  tl.tween(stationLbl, 1, { at: voice.on(2, 'web server'), dur: 0.5, ease: ease.enter });
  tl.tween(stationLbl, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3
  const rise = ch('rise');
  const strip = ch('strip');
  const split = ch('split');
  const typo = ch('typo');
  const lower = ch('lower');
  tl.tween(rise, 1, { at: voice.at(3), dur: 1.2, ease: ease.move });
  tl.tween(strip, 1, { at: voice.on(3, 'Markup') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(3, 'the text breaks') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(typo, 1, { at: voice.on(3, 'typos') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(lower, 1, { at: voice.on(3, 'capitalization') - 0.15, dur: 0.8, ease: ease.move });

  // line 4
  const join = ch('join');
  const keyStamp = ch('keyStamp');
  const second = ch('second');
  const secondMorph = ch('secondMorph');
  const converge = ch('converge');
  tl.tween(join, 1, { at: voice.on(4, 'boolean') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(keyStamp, 1, { at: voice.on(4, 'canonical key') - 0.3, dur: 0.6, ease: ease.pop });
  tl.tween(second, 1, { at: voice.on(4, 'Two people'), dur: 0.8, ease: ease.move });
  tl.tween(secondMorph, 1, { at: voice.on(4, 'different ways'), dur: 1.0, ease: ease.move });
  tl.tween(converge, 1, { at: voice.on(4, 'hit the same answer') - 0.1, dur: 0.9, ease: ease.move });

  // line 5
  const toPipe = ch('toPipe');
  const ride = ch('ride');
  const mach = ch('mach');
  const heat = ch('heat');
  const riLbl = ch('riLbl');
  const pages = ch('pages');
  const rank = ch('rank');
  const top = ch('top');
  const docLbl = ch('docLbl');
  const titles = ch('titles');
  tl.tween(toPipe, 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  tl.tween(mach, 1, { at: voice.at(5), dur: 0.6, ease: ease.pop });
  tl.tween(ride, 1, { at: voice.at(5) + 0.7, dur: 1.2, ease: ease.move });
  tl.tween(heat, 1, { at: voice.on(5, 'expensive'), dur: 0.8, ease: ease.enter });
  tl.tween(riLbl, 1, { at: voice.on(5, 'reverse index'), dur: 0.5, ease: ease.enter });
  tl.tween(pages, 1, { at: voice.on(5, 'finds') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(rank, 1, { at: voice.on(5, 'ranks'), dur: 1.1, ease: ease.move });
  tl.tween(top, 1, { at: voice.on(5, 'returns the top'), dur: 1.0, ease: ease.move });
  tl.tween(docLbl, 1, { at: voice.on(5, 'document service'), dur: 0.5, ease: ease.enter });
  tl.tween(titles, 1, { at: voice.on(5, 'fetches titles'), dur: 1.0, ease: ease.move });

  // line 6: the pipe leaves; three answer cards fold into one 1 MB block
  const pipeOut1 = voice.end(5) + 0.2;
  tl.tween(pipeVis, 0, { at: pipeOut1, dur: 0.6, ease: ease.move });
  const fold = ch('fold');
  const memLbl = ch('memLbl');
  const memNum = ch('memNum');
  const ssd = ch('ssd');
  const ssdLbl = ch('ssdLbl');
  const disk = ch('disk');
  const diskLbl = ch('diskLbl');
  const raceOut = ch('raceOut');
  const zoomS = ch('zoomS');
  const zoomD = ch('zoomD');
  tl.tween(zoomS, 1, { at: voice.on(6, 'Solid state') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(zoomD, 1, { at: voice.on(6, 'Disk') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fold, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  tl.tween(memLbl, 1, { at: voice.on(6, 'memory'), dur: 0.5, ease: ease.enter });
  tl.tween(memNum, 1, { at: voice.on(6, 'two hundred fifty'), dur: 0.6, ease: ease.pop });
  tl.tween(ssdLbl, 1, { at: voice.on(6, 'Solid state'), dur: 0.5, ease: ease.enter });
  tl.tween(ssd, 4, { at: voice.on(6, 'Solid state'), dur: 4 * BLOCK_SECS, ease: ease.linear });
  tl.tween(diskLbl, 1, { at: voice.on(6, 'Disk'), dur: 0.5, ease: ease.enter });
  tl.tween(disk, 80, { at: voice.on(6, 'Disk'), dur: 80 * BLOCK_SECS, ease: ease.linear });
  tl.tween(raceOut, 1, { at: voice.at(7) + 0.1, dur: 0.5, ease: ease.move });

  // line 7
  const bars = ch('bars');
  const popular = ch('popular');
  const barsOut = ch('barsOut');
  const cacheDrop = ch('cacheDrop');
  const apiLbl2 = ch('apiLbl2');
  const machLbl = ch('machLbl');
  const loop = ch('loop');
  const idle = ch('idle');
  tl.tween(bars, 1, { at: voice.on(7, 'not evenly'), dur: 1.0, ease: ease.move });
  tl.tween(popular, 1, { at: voice.on(7, 'Popular'), dur: 0.6, ease: ease.enter });
  tl.tween(barsOut, 1, { at: voice.on(7, 'so we put'), dur: 0.5, ease: ease.move });
  tl.tween(pipeVis, 1, { at: voice.on(7, 'so we put') + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cacheDrop, 1, { at: voice.on(7, 'memory cache') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(apiLbl2, 1, { at: voice.on(7, 'query service'), dur: 0.5, ease: ease.enter });
  tl.tween(machLbl, 1, { at: voice.on(7, 'heavy machinery'), dur: 0.5, ease: ease.enter });
  tl.tween(loop, 1, { at: voice.on(7, 'serve repeats') - 1.1, dur: 0.01, ease: ease.linear });
  tl.tween(idle, 1, { at: voice.on(7, 'straight from memory'), dur: 0.8, ease: ease.move });

  // line 8
  const out8 = ch('out8');
  const cacheMove = ch('cacheMove');
  const entryRise = ch('entryRise');
  const partQ = ch('partQ');
  const partT = ch('partT');
  const partS = ch('partS');
  const sum = ch('sum');
  const tower = ch('tower');
  const tb = ch('tb');
  const limited = ch('limited');
  tl.tween(out8, 1, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(pipeVis, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(cacheMove, 1, { at: voice.at(8), dur: 1.1, ease: ease.move });
  tl.tween(entryRise, 1, { at: voice.at(8) + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(partQ, 1, { at: voice.on(8, 'the query'), dur: 0.6, ease: ease.move });
  tl.tween(partT, 1, { at: voice.on(8, 'a title'), dur: 0.6, ease: ease.move });
  tl.tween(partS, 1, { at: voice.on(8, 'a snippet'), dur: 0.8, ease: ease.move });
  tl.tween(sum, 1, { at: voice.on(8, 'two hundred seventy'), dur: 0.6, ease: ease.pop });
  tl.tween(tower, 1, { at: voice.on(8, 'ten billion'), dur: 3.2, ease: ease.linear });
  tl.tween(tb, 1, { at: voice.on(8, 'three terabytes') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(limited, 1, { at: voice.on(8, 'memory is limited'), dur: 0.5, ease: ease.enter });

  // line 9
  const q1 = ch('q1');
  const q2 = ch('q2');
  const q3 = ch('q3');
  tl.tween(q1, 1, { at: voice.on(9, 'what to keep'), dur: 0.7, ease: ease.move });
  tl.tween(q2, 1, { at: voice.on(9, 'what to evict'), dur: 0.9, ease: ease.move });
  tl.tween(q3, 1, { at: voice.on(9, 'when to stop'), dur: 1.0, ease: ease.move });

  return {
    tl,
    times: { follow: voice.on(2, 'Follow'), loop: voice.on(7, 'serve repeats') - 1.1, q3: voice.on(9, 'when to stop'), sun: voice.on(1, 'around the clock') },
    life, heroIn, serviceLbl, million, rainAmt, stream, heroOut, billion, millionSmall, divide, fourK, sun, millionOut,
    follow, numsTop, numsOut, pipeDraw, pipeVis, web, toWeb, api, toApi, stationLbl,
    rise, strip, split, typo, lower, join, keyStamp, second, secondMorph, converge,
    toPipe, ride, mach, heat, riLbl, pages, rank, top, docLbl, titles,
    fold, memLbl, memNum, ssd, ssdLbl, disk, diskLbl, raceOut, zoomS, zoomD,
    bars, popular, barsOut, cacheDrop, apiLbl2, machLbl, loop, idle,
    out8, cacheMove, entryRise, partQ, partT, partS, sum, tower, tb, limited, q1, q2, q3,
  };
}
const scene = buildScene();
type Scene = typeof scene;

// ── pieces ──

function SmallCard({ x, y, s, o, lit }: { x: number; y: number; s: number; o: number; lit: number }) {
  if (o <= 0.01) return null;
  const w = 84 * s;
  const h = 28 * s;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={7 * s} fill={lit > 0.01 ? '#5a7ea3' : SLATE} />
      <rect x={x - w / 2 + 10 * s} y={y - 3 * s} width={(w - 20 * s) * 0.8} height={6 * s} rx={3 * s} fill="#ffffff" opacity={0.75} />
    </g>
  );
}

/** The search box of line 0: a big query card with a magnifier and a caret. */
function SearchHero({ s }: { s: SceneState }) {
  const inn = s.get(scene.heroIn);
  const out = s.get(scene.heroOut);
  const t = s.get(scene.life);
  if (inn <= 0 || out >= 1) return null;
  const sc = lerp(0.94 + 0.06 * inn, 0.14, smooth(out));
  const y = lerp(330, 430, smooth(out));
  const caret = Math.sin(t * Math.PI * 1.6) > -0.2 ? 1 : 0;
  return (
    <g opacity={inn * (1 - smooth(win(out, 0.6, 1)))}>
      <QueryCard uid={UID} x={640} y={y} w={780} h={132} scale={sc} glow={SLATE_LIT} glowOpacity={0.5}>
        <circle cx={-318} cy={-8} r={22} fill="none" stroke="#ffffff" strokeWidth={7} />
        <line x1={-302} y1={8} x2={-284} y2={27} stroke="#ffffff" strokeWidth={8} strokeLinecap="round" />
        <Word x={-250} len={19} size={52}>
          weather in new york
        </Word>
        <rect x={-250 + textWidth('weather in new york', 52) + 8} y={-30} width={5} height={60} fill="#ffffff" opacity={caret} />
      </QueryCard>
    </g>
  );
}

/** Rain of queries, which becomes the stream through the gate. */
function Rain({ s }: { s: SceneState }) {
  const amt = s.get(scene.rainAmt);
  const st = s.get(scene.stream);
  const t = s.get(scene.life);
  const fol = s.get(scene.follow);
  if (amt <= 0.001 || fol >= 1) return null;
  const fade = 1 - smooth(win(fol, 0, 0.5));
  return (
    <g>
      {rain.map((d, i) => {
        const show = clamp01(amt * RAIN_N * 1.05 - i);
        if (show <= 0) return null;
        const ry = ((d.phase + t * d.speed) % 860) - 70;
        const sx = ((d.sx + t * 260) % 1460) - 90;
        const sy = 430 + d.sy;
        const u = smooth(clamp01(st * 1.6 - d.w * 0.6));
        const x = lerp(d.x, sx, u);
        const y = lerp(ry, sy, u);
        const near = st > 0.9 && s.get(scene.fourK) > 0 ? clamp01(1 - Math.abs(sx - 640) / 50) : 0;
        const base = lerp(0.42, 0.85, u);
        return <SmallCard key={i} x={x} y={y} s={d.s * lerp(1, 0.9, u)} o={show * base * fade} lit={near} />;
      })}
    </g>
  );
}

function Gate({ s }: { s: SceneState }) {
  const g = s.get(scene.fourK);
  const fol = s.get(scene.follow);
  const t = s.get(scene.life);
  if (g <= 0 || fol >= 1) return null;
  const o = smooth(g) * (1 - smooth(win(fol, 0, 0.5)));
  const pulse = 0.5 + 0.5 * Math.sin(t * Math.PI * 4);
  return (
    <g opacity={o}>
      <Glow x={640} y={430} r={110} color={SLATE_LIT} opacity={0.6 + 0.3 * pulse} />
      <ellipse cx={640} cy={430} rx={22} ry={72} fill="none" stroke={SLATE_LIT} strokeWidth={6} />
      <ellipse cx={640} cy={430} rx={14} ry={62} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
    </g>
  );
}

function SunMoon({ s }: { s: SceneState }) {
  const su = s.get(scene.sun);
  const fol = s.get(scene.follow);
  const t = s.get(scene.life);
  if (su <= 0 || fol >= 1) return null;
  const o = su * (1 - smooth(win(fol, 0, 0.5)));
  const a = Math.PI * 0.92 - (t - scene.times.sun) * 1.35;
  const R = 150;
  const cx = 640;
  const cy = 430;
  const sunP = [cx + Math.cos(a) * R, cy - Math.sin(a) * R];
  const moonP = [cx + Math.cos(a + Math.PI) * R, cy - Math.sin(a + Math.PI) * R];
  const sunO = clamp01(Math.sin(a) * 4);
  const moonO = clamp01(Math.sin(a + Math.PI) * 4);
  return (
    <g opacity={o}>
      <path d={`M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy}`} fill="none" stroke="#ffffff" strokeOpacity={0.14} strokeWidth={2} strokeDasharray="4 8" />
      {sunO > 0 && (
        <g opacity={sunO}>
          <Glow x={sunP[0]} y={sunP[1]} r={46} color={HEAT} />
          <circle cx={sunP[0]} cy={sunP[1]} r={17} fill={HEAT} />
        </g>
      )}
      {moonO > 0 && (
        <g opacity={moonO}>
          <circle cx={moonP[0]} cy={moonP[1]} r={15} fill="#dfe7f2" />
          <circle cx={moonP[0] + 7} cy={moonP[1] - 4} r={13} fill="#1a2332" />
        </g>
      )}
    </g>
  );
}

/** The numbers of lines 0 to 2. */
function Numbers({ s }: { s: SceneState }) {
  const m = s.get(scene.million);
  const ms = smooth(s.get(scene.millionSmall));
  const mo = s.get(scene.millionOut);
  const b = s.get(scene.billion);
  const d = s.get(scene.divide);
  const f = s.get(scene.fourK);
  const top = smooth(s.get(scene.numsTop));
  const out = s.get(scene.numsOut);
  const fold = 1 - smooth(out);
  return (
    <g>
      {m > 0 && mo < 1 && (
        <g opacity={clamp01(m * 1.5) * (1 - mo)}>
          <Label x={lerp(640, 90, ms)} y={lerp(140, 80, ms)} size={lerp(84, 40, ms)} weight={800} anchor={ms > 0.5 ? 'start' : 'middle'}>
            {ms > 0.5 ? '10 million users' : '10 million'}
          </Label>
          {ms <= 0.5 && (
            <Label x={640} y={205} size={32} color={MUTED} opacity={1 - ms * 2}>
              users
            </Label>
          )}
        </g>
      )}
      {b > 0 && out < 1 && (
        <g opacity={clamp01(b * 1.5) * fold}>
          <Label x={lerp(300, 330, top)} y={lerp(225, 82, top)} size={lerp(84, 44, top)} weight={800}>
            10 billion
          </Label>
          <Label x={lerp(300, 330, top)} y={lerp(292, 122, top)} size={lerp(30, 24, top)} color={MUTED}>
            queries a month
          </Label>
        </g>
      )}
      {d > 0 && top < 1 && (
        <g opacity={d * (1 - top)}>
          <Label x={640} y={218} size={26} color={MUTED} weight={500}>
            ÷ 2.5 million seconds
          </Label>
          <line x1={548} y1={248} x2={722} y2={248} stroke={MUTED} strokeWidth={3} />
          <path d="M722,240 L736,248 L722,256 Z" fill={MUTED} />
        </g>
      )}
      {f > 0 && out < 1 && (
        <g opacity={clamp01(f * 1.5) * fold}>
          <Label x={lerp(985, 950, top)} y={lerp(222, 82, top)} size={lerp(110, 48, top)} weight={800} color={SLATE_LIT}>
            4,000
          </Label>
          <Label x={lerp(985, 950, top)} y={lerp(296, 122, top)} size={lerp(30, 24, top)} color={MUTED}>
            requests every second
          </Label>
        </g>
      )}
    </g>
  );
}

/** The serving path: a glassy pipe with its stations. */
function Pipe({ s }: { s: SceneState }) {
  const vis = s.get(scene.pipeVis);
  const draw = s.get(scene.pipeDraw);
  const t = s.get(scene.life);
  if (vis <= 0.003 || draw <= 0) return null;
  const x1 = lerp(PIPE_X0, PIPE_X1, draw);
  const top = PIPE_Y - PIPE_H / 2;
  // flow marks running along the pipe
  const marks = [];
  for (let i = 0; i < 26; i++) {
    const x = PIPE_X0 + ((i * 47 + t * 60) % (PIPE_X1 - PIPE_X0));
    if (x > x1 - 6) continue;
    marks.push(<rect key={i} x={x} y={PIPE_Y - 2} width={18} height={4} rx={2} fill={SLATE_LIT} opacity={0.18} />);
  }
  return (
    <g opacity={vis}>
      <rect x={PIPE_X0} y={top} width={x1 - PIPE_X0} height={PIPE_H} rx={PIPE_H / 2} fill={`url(#${UID}-pipe)`} />
      <line x1={PIPE_X0 + 40} y1={top + 4} x2={x1 - 40} y2={top + 4} stroke={STEEL_RIM} strokeWidth={3} strokeOpacity={0.6} />
      <line x1={PIPE_X0 + 40} y1={top + PIPE_H - 4} x2={x1 - 40} y2={top + PIPE_H - 4} stroke={STEEL_RIM} strokeWidth={2} strokeOpacity={0.35} />
      {marks}
    </g>
  );
}

function Station({ x, u, kind }: { x: number; u: number; kind: 'web' | 'api' }) {
  if (u <= 0.003) return null;
  const h = kind === 'web' ? 190 : 170;
  const w = kind === 'web' ? 96 : 140;
  const y = PIPE_Y - h / 2;
  return (
    <g opacity={clamp01(u * 2)} transform={`translate(${x},${PIPE_Y}) scale(${0.7 + 0.3 * u}) translate(${-x},${-PIPE_Y})`}>
      <rect x={x - w / 2 + 4} y={y + 8} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={14} fill="#22344a" stroke={STEEL_RIM} strokeWidth={4} />
      {kind === 'web' ? (
        <>
          <rect x={x - 26} y={PIPE_Y - 50} width={52} height={100} rx={26} fill="#0e1622" stroke={SLATE_LIT} strokeOpacity={0.5} strokeWidth={2} />
          <circle cx={x + 14} cy={PIPE_Y + 4} r={4} fill={SLATE_LIT} />
        </>
      ) : (
        <>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={x - 46} y={PIPE_Y - 50 + i * 34} width={92} height={18} rx={9} fill="#0e1622" stroke={SLATE_LIT} strokeOpacity={0.45} strokeWidth={2} />
          ))}
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={x - 34 + ((i * 29) % 70)} cy={PIPE_Y - 41 + i * 34} r={5} fill={SLATE_LIT} />
          ))}
        </>
      )}
    </g>
  );
}

/** One word of the query card. `flip` squashes it to a line, for a word changing into another. */
function Word({
  x,
  len,
  children,
  color = '#ffffff',
  opacity = 1,
  flip = 1,
  dy = 0,
  size = FS,
}: {
  x: number;
  len: number;
  children: ReactNode;
  color?: string;
  opacity?: number;
  flip?: number;
  dy?: number;
  size?: number;
}) {
  if (opacity <= 0.003 || flip <= 0.003) return null;
  return (
    <g transform={`translate(0,${dy}) scale(1,${flip})`} opacity={opacity}>
      <text x={x} y={2} fontSize={size} fontFamily={ui} fontWeight={600} fill={color} dominantBaseline="central" data-len={len}>
        {children}
      </text>
    </g>
  );
}
/** Which of two states to show while flipping from a to b, and how open it is. */
const flipOf = (u: number): [boolean, number] => (u < 0.5 ? [false, 1 - u * 2] : [true, u * 2 - 1]);

/** The query card of lines 2 to 5, morphing from raw text to the canonical key. */
function ParseCard({ s, cx, cy, sc, o }: { s: SceneState; cx: number; cy: number; sc: number; o: number }) {
  if (o <= 0.003 || sc <= 0.001) return null;
  const st = smooth(s.get(scene.strip));
  const sp = smooth(s.get(scene.split));
  const ty = smooth(s.get(scene.typo));
  const lo = smooth(s.get(scene.lower));
  const jo = smooth(s.get(scene.join));
  const lay = layAt(st, sp, ty, lo, jo);
  const wholeO = clamp01(1 - sp + jo);
  const tileO = sp * (1 - jo);
  const H = 100;
  const cardW = lay.total + 80;
  const flashTypo = bump(ty);
  const w0 = lay.x[0];
  const [tyB, tyFlip] = flipOf(ty);
  const [loB, loFlip] = flipOf(lo);
  const weather = (
    <>
      WE<tspan fill={GREEN_LIT}>A</tspan>THER
    </>
  );
  let w0Node: ReactNode = tyB ? weather : 'WETHER';
  let w0Len = tyB ? 7 : 6;
  let w0Flip = ty > 0 && ty < 1 ? tyFlip : 1;
  if (lo > 0) {
    w0Node = loB ? 'weather' : weather;
    w0Len = 7;
    w0Flip = lo < 1 ? loFlip : 1;
  }
  return (
    <g transform={`translate(${cx},${cy}) scale(${sc})`} opacity={o}>
      {wholeO > 0.003 && (
        <g opacity={wholeO}>
          <rect x={-cardW / 2 + 4} y={-H / 2 + 8} width={cardW} height={H} rx={20} fill="#000" opacity={0.35} />
          <rect x={-cardW / 2} y={-H / 2} width={cardW} height={H} rx={20} fill={`url(#${UID}-slate)`} />
          <rect x={-cardW / 2 + 2} y={-H / 2 + 2} width={cardW - 4} height={H - 4} rx={18} fill="none" stroke={SLATE_LIT} strokeOpacity={0.55} strokeWidth={2.5} />
        </g>
      )}
      {tileO > 0.003 &&
        lay.x.map((p, i) => (
          <g key={i} opacity={tileO}>
            <rect x={p - 16} y={-40} width={lay.w[i] + 32} height={80} rx={16} fill={`url(#${UID}-slate)`} />
            <rect x={p - 15} y={-39} width={lay.w[i] + 30} height={78} rx={15} fill="none" stroke={i === 0 ? mixGreen(flashTypo) : SLATE_LIT} strokeOpacity={0.6 + 0.4 * flashTypo * (i === 0 ? 1 : 0)} strokeWidth={i === 0 ? 2 + 3 * flashTypo : 2} />
          </g>
        ))}
      {/* the markup tags peel away */}
      <Word x={L_RAW.tags[0] + (lay.x[0] - L_RAW.x[0])} len={3} color={RED_LIT} opacity={1 - win(st, 0, 0.5)} dy={-90 * smooth(win(st, 0, 0.5))}>
        {'<b>'}
      </Word>
      <Word x={L_RAW.tags[1] + (lay.x[0] - L_RAW.x[0])} len={4} color={RED_LIT} opacity={1 - win(st, 0, 0.5)} dy={-90 * smooth(win(st, 0, 0.5))}>
        {'</b>'}
      </Word>
      {/* word 0: WETHER → WEATHER → weather */}
      <Word x={w0} len={w0Len} flip={w0Flip}>
        {w0Node}
      </Word>
      <Word x={lay.x[1]} len={2}>
        in
      </Word>
      {[0, 1].map((k) => (
        <Word key={k} x={lay.x[2 + k]} len={UPPER[k].length} flip={loFlip}>
          {loB ? LOWER[k] : UPPER[k]}
        </Word>
      ))}
      {L_KEY.ands.map((a, k) => (
        <Word key={`and${k}`} x={a} len={3} color="#ffd27a" opacity={jo}>
          AND
        </Word>
      ))}
    </g>
  );
}
const mixGreen = (u: number) => (u > 0.02 ? GREEN_LIT : SLATE_LIT);

const RAW2 = 'WEATHER in <i>new</i> york';
const KEY2 = 'weather AND in AND new AND york';

/** The second, messier card of line 4, which comes out with the same key. */
function SecondCard({ s, cx, cy, sc, o }: { s: SceneState; cx: number; cy: number; sc: number; o: number }) {
  if (o <= 0.003) return null;
  const m = smooth(s.get(scene.secondMorph));
  const raw = RAW2;
  const key = KEY2;
  const rawW = textWidth(raw, FS);
  const keyW = textWidth(key, FS);
  const cardW = lerp(rawW, keyW, m) + 80;
  const H = 100;
  const sweep = -cardW / 2 + cardW * m;
  return (
    <g transform={`translate(${cx},${cy}) scale(${sc})`} opacity={o}>
      <rect x={-cardW / 2 + 4} y={-H / 2 + 8} width={cardW} height={H} rx={20} fill="#000" opacity={0.35} />
      <rect x={-cardW / 2} y={-H / 2} width={cardW} height={H} rx={20} fill={`url(#${UID}-slate)`} />
      <rect x={-cardW / 2 + 2} y={-H / 2 + 2} width={cardW - 4} height={H - 4} rx={18} fill="none" stroke={SLATE_LIT} strokeOpacity={0.55} strokeWidth={2.5} />
      <Word x={-rawW / 2} len={raw.length} flip={m < 0.5 ? 1 - m * 2 : 0}>
        WEATHER in <tspan fill={RED_LIT}>{'<i>'}</tspan>new<tspan fill={RED_LIT}>{'</i>'}</tspan> york
      </Word>
      <Word x={-keyW / 2} len={key.length} flip={m >= 0.5 ? m * 2 - 1 : 0}>
        weather <tspan fill="#ffd27a">AND</tspan> in <tspan fill="#ffd27a">AND</tspan> new <tspan fill="#ffd27a">AND</tspan> york
      </Word>
      {m > 0.01 && m < 0.99 && <rect x={sweep - 3} y={-H / 2 - 6} width={6} height={H + 12} rx={3} fill={GREEN_LIT} opacity={0.9} />}
    </g>
  );
}

/** The doc pages of line 5: a crowd, then a ranked line, then the top three walk out and become answer cards. */
function Pages({ s }: { s: SceneState }) {
  const p = s.get(scene.pages);
  if (p <= 0) return null;
  const rk = smooth(s.get(scene.rank));
  const tp = smooth(s.get(scene.top));
  const ti = smooth(s.get(scene.titles));
  const pv = s.get(scene.pipeVis);
  const fold = smooth(s.get(scene.fold));
  if (fold >= 1) return null;
  const t = s.get(scene.life);
  const r = mulberry32(5);
  const items = [];
  for (let i = 0; i < 8; i++) {
    const sx = 760 + r() * 420;
    const sy = 110 + r() * 120;
    const rot = (r() - 0.5) * 40;
    const show = stag(p, i, 8, 3);
    if (show <= 0) continue;
    // crowd → ranked line → top three walk left
    const lx = 735 + i * 62;
    const ly = 170;
    let x = lerp(sx, lx, rk);
    let y = lerp(sy - 60 * (1 - show), ly, rk);
    const rr = lerp(rot, 0, rk);
    let o = show;
    if (i < 3) {
      x = lerp(x, 470 + i * 150, tp);
      y = lerp(y, 190, tp);
    } else {
      y += tp * 120;
      o *= 1 - smooth(tp);
    }
    if (o <= 0.003) continue;
    const bob = Math.sin(t * 2 + i) * 3 * (1 - rk);
    const isTop = i < 3;
    const grow = isTop ? ti : 0;
    if (isTop && grow > 0.01) {
      // the page becomes an answer card
      const tx = lerp(x, 640, fold);
      const ty = lerp(y, 330, fold);
      items.push(
        <AnswerCard key={i} uid={UID} x={tx} y={ty} w={lerp(46, 130, grow) * lerp(1, 0.3, fold)} h={lerp(60, 92, grow) * lerp(1, 0.4, fold)} title={grow} snippet={grow} opacity={o * pv + (1 - pv) * (1 - fold)} />,
      );
      continue;
    }
    items.push(
      <g key={i} transform={`translate(${x},${y + bob}) rotate(${rr})`} opacity={o * pv}>
        <rect x={-23} y={-30} width={46} height={60} rx={4} fill="#e8e3d6" stroke="#2b2b31" strokeWidth={1.5} />
        <rect x={-15} y={-18} width={30} height={4} rx={2} fill="#9a948a" />
        <rect x={-15} y={-8} width={24} height={4} rx={2} fill="#9a948a" />
        {rk > 0.05 && (
          <text x={0} y={12} fontSize={22} fontFamily={ui} fontWeight={800} fill={isTop ? GREEN : '#555'} textAnchor="middle" dominantBaseline="central" opacity={rk}>
            {i + 1}
          </text>
        )}
      </g>,
    );
  }
  return <g>{items}</g>;
}

/** The race: one megabyte read from memory, SSD and disk, each block 250 µs. */
function Race({ s }: { s: SceneState }) {
  const fold = s.get(scene.fold);
  const out = s.get(scene.raceOut);
  if (fold <= 0 || out >= 1) return null;
  const o = 1 - smooth(out);
  const ml = s.get(scene.memLbl);
  const mn = s.get(scene.memNum);
  const ssd = s.get(scene.ssd);
  const sl = s.get(scene.ssdLbl);
  const disk = s.get(scene.disk);
  const dl = s.get(scene.diskLbl);
  const t = s.get(scene.life);
  const block = (x: number, y: number, fill: number, key: string | number, color: string) => {
    if (fill <= 0) return null;
    const f = clamp01(fill);
    return (
      <g key={key} opacity={f}>
        <rect x={x} y={y} width={BLOCK} height={BLOCK} rx={6} fill={color} transform={`translate(${x + BLOCK / 2},${y + BLOCK / 2}) scale(${0.5 + 0.5 * f}) translate(${-x - BLOCK / 2},${-y - BLOCK / 2})`} />
        <rect x={x + 4} y={y + 4} width={BLOCK - 8} height={5} rx={2.5} fill="#ffffff" opacity={0.25 * f} />
      </g>
    );
  };
  const fs = smooth(fold);
  const mp = smooth(ml);
  // the first block arrives folded from the three answer cards, big, then takes its place in the memory row
  // the view starts close on the memory row and pulls back as slower media arrive
  const zs = s.get(scene.zoomS);
  const zd = s.get(scene.zoomD);
  const z = lerp(lerp(1.8, 1.45, zs), 1, zd);
  const offX = lerp(lerp(-110, -12, zs), 0, zd);
  const offY = lerp(lerp(-8, -18, zs), 0, zd);
  const mcx = lerp((640 - offX) / z, RACE_X + BLOCK / 2, mp);
  const mcy = lerp((330 - offY) / z, ROW_MEM + BLOCK / 2, mp);
  const mw = lerp(640 / z, BLOCK, mp) * lerp(0.3, 1, fs);
  const mh = lerp(230 / z, BLOCK, mp) * lerp(0.3, 1, fs);
  const msz = Math.max(mw, mh);
  const tiles = [];
  if (mp < 0.999 && fs > 0.01) {
    const nc = 24;
    const nr = 8;
    const tw = mw / nc;
    const th = mh / nr;
    for (let i = 0; i < nc * nr; i++) {
      const c = i % nc;
      const r = Math.floor(i / nc);
      const g = 0.5 + 0.5 * Math.sin(t * 2.2 - c * 0.5 + r * 0.45);
      tiles.push(<rect key={i} x={mcx - mw / 2 + c * tw + tw * 0.12} y={mcy - mh / 2 + r * th + th * 0.12} width={tw * 0.76} height={th * 0.76} rx={Math.min(tw, th) * 0.15} fill="#dbe9f8" opacity={(0.1 + 0.28 * g) * (1 - mp)} />);
    }
  }
  const shimmer = 0.85 + 0.15 * Math.sin(t * 3);
  const diskBlocks = [];
  for (let i = 0; i < 80; i++) {
    const c = i % DISK_COLS;
    const r = Math.floor(i / DISK_COLS);
    diskBlocks.push(block(RACE_X + c * PITCH, ROW_DISK + r * PITCH, disk - i, `d${i}`, '#8a6a5a'));
  }
  return (
    <g opacity={o}>
      <Label x={640} y={lerp(170, 70, mp)} size={34} color={TEXT} opacity={clamp01(fold * 2 - 0.5)}>
        Reading 1 MB
      </Label>
      <g transform={`translate(${offX},${offY}) scale(${z})`}>
      <Glow x={mcx} y={mcy} r={msz * 0.62} color={SLATE_LIT} opacity={0.6 * fs * (1 - mp)} />
      <rect x={mcx - mw / 2} y={mcy - mh / 2} width={mw} height={mh} rx={6 + 14 * (1 - mp)} fill={SLATE_LIT} opacity={shimmer * fs} />
      {tiles}
 <Label x={mcx} y={mcy + 4} size={72 / z} weight={800} color="#0f1a28" opacity={fs * (1 - smooth(win(ml, 0, 0.4)))}>
        1 MB
      </Label>
      <Label x={RACE_X - 40} y={ROW_MEM + BLOCK / 2} size={34} anchor="end" opacity={ml}>
        memory
      </Label>
      {mn > 0 && (
        <Label x={RACE_X + PITCH + 30} y={ROW_MEM + BLOCK / 2 + 4} size={72} weight={800} anchor="start" opacity={clamp01(mn * 1.5)} color={SLATE_LIT}>
          250 µs
        </Label>
      )}
      <Label x={RACE_X - 40} y={ROW_SSD + BLOCK / 2} size={34} anchor="end" opacity={sl}>
        SSD
      </Label>
      {[0, 1, 2, 3].map((i) => block(RACE_X + i * PITCH, ROW_SSD, ssd - i, `s${i}`, '#a58a5c'))}
      {sl > 0 && (
        <Label x={RACE_X + 4 * PITCH + 24} y={ROW_SSD + BLOCK / 2} size={34} weight={700} anchor="start" opacity={clamp01((ssd - 3.5) * 2)}>
          4× slower
        </Label>
      )}
      <Label x={RACE_X - 40} y={ROW_DISK + BLOCK / 2} size={34} anchor="end" opacity={dl}>
        disk
      </Label>
      {dl > 0 && (
        <Label x={RACE_X - 40} y={ROW_DISK + BLOCK / 2 + 46} size={34} weight={700} anchor="end" color={RED_LIT} opacity={clamp01(disk / 6)}>
          80× slower
        </Label>
      )}
      {diskBlocks}
      </g>
    </g>
  );
}

/** Popularity: a few tall bars and many tiny ones, made up. */
function Popularity({ s }: { s: SceneState }) {
  const b = s.get(scene.bars);
  const out = s.get(scene.barsOut);
  const pop = s.get(scene.popular);
  const t = s.get(scene.life);
  if (b <= 0 || out >= 1) return null;
  const o = 1 - smooth(out);
  return (
    <g opacity={o}>
      <line x1={BAR_X0 - 30} y1={BAR_BASE} x2={BAR_X0 + BARS.length * BAR_STEP} y2={BAR_BASE} stroke={MUTED} strokeWidth={2} opacity={0.6} />
      {BARS.map((h, i) => {
        const u = smooth(stag(b, i, BARS.length, 6));
        const hh = h * u;
        const hot = i < 3 ? pop : 0;
        const x = BAR_X0 + i * BAR_STEP;
        return (
          <g key={i}>
            <rect x={x} y={BAR_BASE - hh} width={38} height={hh} rx={6} fill={hot > 0 ? '#5a7ea3' : SLATE} />
            {hot > 0 && <rect x={x} y={BAR_BASE - hh} width={38} height={hh} rx={6} fill="none" stroke={SLATE_LIT} strokeWidth={3} opacity={hot} />}
          </g>
        );
      })}
      {/* the same popular query comes back again and again */}
      {pop > 0 &&
        [0, 1, 2].flatMap((i) =>
          [0, 1].map((k) => {
            const ph = (t * 0.9 + i * 0.37 + k * 0.5) % 1;
            const x = BAR_X0 + i * BAR_STEP + 19;
            const y = BAR_BASE - BARS[i] - 20 - ph * 70;
            return <SmallCard key={`${i}-${k}`} x={x} y={y} s={0.55} o={pop * bump(ph)} lit={1} />;
          }),
        )}
      <Label x={BAR_X0 + 3 * BAR_STEP + 20} y={BAR_BASE - BARS[0] + 30} size={30} anchor="start" opacity={pop}>
        popular queries repeat
      </Label>
      <Label x={BAR_X0 + BARS.length * BAR_STEP} y={BAR_BASE + 34} size={22} anchor="end" color={MUTED} weight={500} opacity={b}>
        made-up popularity
      </Label>
    </g>
  );
}

/** The memory cache: drops into the pipe in line 7, steps aside as the small box in lines 8 and 9. */
function Cache({ s }: { s: SceneState }) {
  const d = s.get(scene.cacheDrop);
  if (d <= 0) return null;
  const mv = smooth(s.get(scene.cacheMove));
  const t = s.get(scene.life);
  const w = lerp(200, BOX.w, mv);
  const h = lerp(150, BOX.h, mv);
  const x = lerp(CACHE_X - 100, BOX.x, mv);
  const yDrop = lerp(-200, PIPE_Y - 75, d);
  const y = lerp(yDrop, BOX.y, mv);
  const q1 = s.get(scene.q1);
  const q2 = s.get(scene.q2);
  const q3 = s.get(scene.q3);
  const lbl = s.get(scene.cacheDrop) * (1 - mv);
  const lim = s.get(scene.limited);
  const slots = [0, 1, 2, 3];
  const sw = (w - 40) / 4 - 8;
  const sh = h - 54;
  const q3t = Math.max(0, t - scene.times.q3);
  return (
    <g>
      <CachePanel uid={UID} x={x} y={y} w={w} h={h} glow={0.6} />
      {slots.map((i) => {
        const cx = x + 24 + sw / 2 + i * (sw + 8);
        const cy = y + h / 2 + 4;
        // line 9: keep glows the first, evict drops the last, trust puts a clock on the second
        const evict = i === 3 ? smooth(q2) : 0;
        const keep = i === 0 ? q1 : 0;
        return (
          <g key={i}>
            <Slot uid={UID} x={cx} y={cy} w={sw} h={sh} />
            {mv > 0.2 && (
              <AnswerCard
                uid={UID}
                x={cx}
                y={cy + evict * 220}
                w={sw - 10}
                h={sh - 14}
                rotate={evict * 24}
                opacity={smooth(win(mv, 0.2, 1)) * (1 - smooth(win(evict, 0.5, 1)))}
                glow={keep > 0 ? SLATE_LIT : evict > 0 ? RED : undefined}
                glowOpacity={keep > 0 ? keep : evict}
              />
            )}
            {i === 1 && q3 > 0 && <ClockRing x={cx} y={cy - sh / 2 - 26} r={18} left={1 - clamp01(q3t / 3.2)} color={HEAT} opacity={q3} width={6} />}
          </g>
        );
      })}
      <Label x={x + w / 2} y={y - 58} size={30} opacity={lbl}>
        memory cache
      </Label>
      <Label x={x + w / 2} y={y - 26} size={22} color={MUTED} weight={500} opacity={lbl}>
        Redis or Memcached
      </Label>
      <Label x={x + w / 2} y={y - 34} size={30} color={RED_LIT} opacity={lim}>
        memory is limited
      </Label>
    </g>
  );
}

/** Line 7: repeat queries turn at the cache and go straight back. */
function Repeats({ s }: { s: SceneState }) {
  const lp = s.get(scene.loop);
  const pv = s.get(scene.pipeVis);
  if (lp <= 0 || pv <= 0.01 || s.get(scene.out8) >= 1) return null;
  const t = s.get(scene.life) - scene.times.loop;
  const cards = [];
  for (let k = 0; k < 5; k++) {
    const tt = t - k * 0.75;
    if (tt < 0) continue;
    const ph = (tt % 3.0) / 3.0; // 3 s round trip
    let x: number;
    let y: number;
    let flash = 0;
    if (ph < 0.5) {
      x = lerp(PIPE_X0 + 20, CACHE_X - 120, smooth(ph / 0.5));
      y = PIPE_Y - 22;
    } else if (ph < 0.6) {
      const a = (ph - 0.5) / 0.1;
      x = CACHE_X - 120 + Math.sin(a * Math.PI) * 26;
      y = PIPE_Y - 22 + a * 44;
      flash = bump(a);
    } else {
      x = lerp(CACHE_X - 120, PIPE_X0 + 20, smooth((ph - 0.6) / 0.4));
      y = PIPE_Y + 22;
    }
    const o = clamp01(Math.min(ph * 12, (1 - ph) * 12)) * pv;
    cards.push(
      <g key={k}>
        {flash > 0.01 && <Glow x={CACHE_X - 100} y={PIPE_Y} r={90} color={GREEN} opacity={flash} />}
        {ph < 0.55 ? <SmallCard x={x} y={y} s={0.8} o={o} lit={0} /> : <AnswerCard uid={UID} x={x} y={y} w={56} h={30} opacity={o} />}
      </g>,
    );
  }
  return <g>{cards}</g>;
}

/** Line 8: the entry split into its parts, then copied ten billion times into a tower. */
function Entry({ s }: { s: SceneState }) {
  const er = s.get(scene.entryRise);
  if (er <= 0) return null;
  const pq = smooth(s.get(scene.partQ));
  const pt = smooth(s.get(scene.partT));
  const ps = smooth(s.get(scene.partS));
  const sm = s.get(scene.sum);
  const tw = s.get(scene.tower);
  const tb = s.get(scene.tb);
  const t = s.get(scene.life);
  const ers = smooth(er);
  const parts = [pq, pt, ps];
  // the answer card rises from the cache, then opens into three bars drawn to scale
  const collapse = smooth(win(tw, 0, 0.15));
  const out: JSX.Element[] = [];
  const cardO = (1 - pq) * ers;
  if (cardO > 0.003) {
    out.push(<AnswerCard key="card" uid={UID} x={lerp(BOX.x + BOX.w / 2, 640, ers)} y={lerp(BOX.y + 70, ENTRY_Y, ers)} w={lerp(50, 300, ers)} h={lerp(40, 170, ers)} opacity={cardO} />);
  }
  let xx = ENTRY_X0;
  PARTS.forEach((p, i) => {
    const u = parts[i];
    const w = p.bytes * BYTE_PX;
    if (u > 0.003 && collapse < 1) {
      const x = lerp(lerp(640 - 150, ENTRY_X0, 1), xx, 1);
      const bw = w * u;
      const y = ENTRY_Y - 30;
      const tx = lerp(x, TOWER_X - TOWER_W / 2 + (xx - ENTRY_X0) * (TOWER_W / ENTRY_W), collapse);
      const ty = lerp(y, TOWER_BASE - 8, collapse);
      const th = lerp(60, 14, collapse);
      out.push(
        <g key={p.name} opacity={1 - collapse * 0.2}>
          <rect x={tx} y={ty} width={lerp(bw, bw * (TOWER_W / ENTRY_W), collapse)} height={th} rx={6} fill={p.color} stroke={i === 2 ? '#d9d4c7' : 'none'} strokeWidth={i === 2 ? 2 : 0} />
          <Label x={xx + w / 2} y={i === 1 ? ENTRY_Y + 66 : ENTRY_Y - 66} size={28} opacity={u * (1 - collapse)} anchor="middle">
            {`${p.name} ${p.bytes}`}
          </Label>
        </g>,
      );
    }
    xx += w;
  });
  // "= 270 bytes", which becomes "270 B × 10 billion" beside the tower
  if (sm > 0) {
    const m = smooth(win(tw, 0, 0.25));
    out.push(
      <g key="sum">
        <Label x={lerp(640, 1060, m)} y={lerp(305, 170, m)} size={lerp(76, 30, m)} weight={800} opacity={clamp01(sm * 1.5)} color={TEXT}>
          {m < 0.5 ? '= 270 bytes' : '270 B × 10 billion'}
        </Label>
      </g>,
    );
  }
  // the tower climbs off the top of the stage and keeps climbing
  if (tw > 0.05) {
    const n = Math.floor(lerp(0, 34, smooth(win(tw, 0.1, 1))));
    const scroll = tw >= 1 ? (t * 22) % TOWER_PITCH : 0;
    for (let i = 0; i < n; i++) {
      const y = TOWER_BASE - 8 - i * TOWER_PITCH - scroll;
      if (y < -20) break;
      out.push(
        <g key={`t${i}`}>
          <rect x={TOWER_X - TOWER_W / 2} y={y} width={TOWER_W} height={14} rx={4} fill="#e9dfc8" />
          <rect x={TOWER_X - TOWER_W / 2} y={y} width={TOWER_W * (50 / 270)} height={14} rx={4} fill={SLATE} />
        </g>,
      );
    }
  }
  if (tb > 0) {
    out.push(
      <g key="tb" opacity={clamp01(tb * 1.5)}>
        <Label x={1060} y={255} size={96} weight={800} color={HEAT}>
          2.7 TB
        </Label>
        <Label x={1060} y={322} size={30} color={TEXT}>
          a month
        </Label>
        <Label x={1060} y={368} size={22} color={MUTED} weight={500}>
          if every query is unique
        </Label>
      </g>,
    );
  }
  return <g>{out}</g>;
}

function Questions({ s }: { s: SceneState }) {
  const qs = [
    { u: s.get(scene.q1), text: 'Keep what?', color: TEXT },
    { u: s.get(scene.q2), text: 'Evict what?', color: RED_LIT },
    { u: s.get(scene.q3), text: 'Trust for how long?', color: HEAT },
  ];
  return (
    <g>
      {qs.map((q, i) =>
        q.u > 0 ? (
          <Label key={i} x={BOX.x - 20 + 0 * i} y={110 + i * 58} size={38} weight={700} anchor="start" color={q.color} opacity={clamp01(q.u * 2)}>
            {q.text}
          </Label>
        ) : null,
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const sc: Scene = scene;
  const t = s.get(sc.life);
  // the query card's journey, lines 2 to 5
  const fol = smooth(s.get(sc.follow));
  const tw = smooth(s.get(sc.toWeb));
  const ta = smooth(s.get(sc.toApi));
  const ri = smooth(s.get(sc.rise));
  const cv = smooth(s.get(sc.converge));
  const tp = smooth(s.get(sc.toPipe));
  const rd = smooth(s.get(sc.ride));
  const pv = s.get(sc.pipeVis);
  let cx = lerp(640, 160, fol);
  let cy = lerp(430, PIPE_Y, fol);
  let csc = lerp(0.12, 0.5, fol);
  cx = lerp(cx, WEB_X + 60, tw);
  cx = lerp(cx, API_X, ta);
  cx = lerp(cx, 640, ri);
  cy = lerp(cy, 160, ri);
  csc = lerp(csc, 1, ri);
  // line 4: shrink beside the one answer card
  cx = lerp(cx, 660, cv);
  cy = lerp(cy, 165, cv);
  csc = lerp(csc, 0.5, cv);
  // line 5: drop into the pipe and ride to the machinery
  cx = lerp(cx, API_X, tp);
  cy = lerp(cy, PIPE_Y, tp);
  csc = lerp(csc, 0.5, tp);
  cx = lerp(cx, MACH.x + 120, rd);
  const cardO = s.get(sc.follow) > 0 ? clamp01(s.get(sc.follow) * 3) * (1 - smooth(win(rd, 0.75, 1))) : 0;

  const sec = s.get(sc.second);
  const secO = smooth(sec) * (1 - smooth(tp));
  const secX = lerp(640, 660, cv);
  const secY = lerp(lerp(620, 300, smooth(sec)), 275, cv);
  const secS = lerp(1, 0.5, cv);

  const st = s.get(sc.strip);
  const sp = s.get(sc.split);
  const ty = s.get(sc.typo);
  const lo = s.get(sc.lower);
  const jo = s.get(sc.join);
  const ks = s.get(sc.keyStamp);
  const stepOps = [
    clamp01(st * 3) * (1 - clamp01(sp * 3)),
    clamp01(sp * 3) * (1 - clamp01(ty * 3)),
    clamp01(ty * 3) * (1 - clamp01(lo * 3)),
    clamp01(lo * 3) * (1 - clamp01(jo * 3)),
    clamp01(jo * 3) * (1 - smooth(sec)),
  ];
  const stepText = ['strip markup', 'break into terms', 'fix typos', 'normalize capitals', 'boolean expression'];
  const cardHalf = (layAt(smooth(st), smooth(sp), smooth(ty), smooth(lo), smooth(jo)).total + 80) / 2;
  const exampleO = s.get(sc.follow) > 0 ? clamp01(s.get(sc.follow) * 2) * (1 - smooth(win(rd, 0.2, 0.5))) : 0;

  const web = s.get(sc.web) * pv;
  const api = s.get(sc.api) * pv;
  const lbl = s.get(sc.stationLbl) * pv;
  const machO = s.get(sc.mach) * pv;
  const heat = s.get(sc.heat) * (1 - s.get(sc.idle));
  const gearSpeed = 40 + 160 * s.get(sc.heat) * (1 - s.get(sc.idle));
  const out8 = 1 - s.get(sc.out8);

  return (
    <g>
      <CastDefs uid={UID} />
      <Rain s={s} />
      <Gate s={s} />
      <SunMoon s={s} />
      <SearchHero s={s} />
      <Label x={640} y={236} size={30} color={MUTED} opacity={s.get(sc.serviceLbl) * (1 - s.get(sc.heroOut))}>
        a search service
      </Label>
      <Label x={1030} y={424} size={22} color={MUTED} weight={500} anchor="end" opacity={s.get(sc.heroIn) * (1 - s.get(sc.heroOut))}>
        example query
      </Label>
      <Numbers s={s} />

      <Pipe s={s} />
      <Station x={WEB_X} u={web} kind="web" />
      <Station x={API_X} u={api} kind="api" />
      <Label x={WEB_X} y={232} size={30} opacity={lbl}>
        web server
      </Label>
      <Label x={WEB_X} y={266} size={22} color={MUTED} weight={500} opacity={lbl}>
        a reverse proxy:
      </Label>
      <Label x={WEB_X} y={292} size={22} color={MUTED} weight={500} opacity={lbl}>
        passes requests on
      </Label>
      <Label x={API_X} y={282} size={30} opacity={Math.max(lbl * s.get(sc.api), s.get(sc.apiLbl2) * pv * out8)}>
        query API
      </Label>
      <Machinery uid={UID} x={MACH.x} y={MACH.y} w={MACH.w} h={MACH.h} turn={t * gearSpeed} opacity={machO} heat={heat} dim={s.get(sc.idle)} />
      <Label x={MACH.x + MACH.w / 2} y={MACH.y - 34} size={30} opacity={s.get(sc.riLbl) * pv * (1 - s.get(sc.fold))}>
        reverse index
      </Label>
      <Label x={MACH.x + MACH.w / 2} y={MACH.y - 34} size={30} opacity={s.get(sc.machLbl) * pv * out8}>
        heavy machinery
      </Label>
      <Pages s={s} />
      <Label x={620} y={92} size={30} opacity={s.get(sc.docLbl) * pv * (1 - s.get(sc.fold))}>
        document service
      </Label>
      <Label x={620} y={128} size={22} color={MUTED} weight={500} opacity={s.get(sc.titles) * pv * (1 - s.get(sc.fold))}>
        titles and snippets
      </Label>

      {/* the parse bench */}
      {stepOps.map((o, i) => (
        <Label key={i} x={640} y={66} size={34} weight={700} color={i === 2 ? GREEN_LIT : TEXT} opacity={o}>
          {stepText[i]}
        </Label>
      ))}
      <ParseCard s={s} cx={cx} cy={cy} sc={csc} o={cardO} />
      {ks > 0 && (
        <g opacity={clamp01(ks * 2) * (1 - smooth(tp))}>
          <g transform={`translate(${lerp(196, 418, cv)},${lerp(160, 165, cv)}) scale(${lerp(1.5, 0.9, cv) * (0.6 + 0.4 * ks)})`}>
            <KeyIcon x={0} y={0} />
          </g>
          <Label x={640} y={274} size={28} color={HEAT} opacity={1 - smooth(sec)}>
            canonical key: one standard form
          </Label>
        </g>
      )}
      <SecondCard s={s} cx={secX} cy={secY} sc={secS} o={secO} />
      <Label x={640} y={66} size={34} weight={700} opacity={smooth(win(s.get(sc.secondMorph), 0.5, 1)) * (1 - smooth(tp))}>
        two spellings, one key
      </Label>
      {cv > 0 && (
        <g opacity={cv * (1 - smooth(tp))}>
          <path d={`M${660 + 206},165 C930,165 930,215 980,215`} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={0.8} />
          <path d={`M${660 + 206},275 C930,275 930,215 980,215`} fill="none" stroke={GREEN_LIT} strokeWidth={4} opacity={0.8} />
          <AnswerCard uid={UID} x={1070} y={215} w={170} h={130} glow={GREEN} glowOpacity={0.6} />
        </g>
      )}
      <Label x={Math.min(1220, cx + cardHalf * csc)} y={cy + 50 * csc + 24} size={22} color={MUTED} weight={500} anchor="end" opacity={exampleO * (1 - smooth(cv))}>
        made-up example
      </Label>
      <Label x={1220} y={330} size={22} color={MUTED} weight={500} anchor="end" opacity={exampleO * smooth(cv)}>
        made-up example
      </Label>

      <Race s={s} />
      <Popularity s={s} />
      <Repeats s={s} />
      <Cache s={s} />
      <Entry s={s} />
      <Questions s={s} />
    </g>
  );
}
export const vizScene = () => scene;
