// almostnode, chapter 4: one file, /src/App.tsx (an example), as a tall code card. It arrives raw, is rewritten by
// two stations (esbuild, then the hot-reload wrapper), ships back to the preview, and after a one-colour edit only its
// own module is swapped in, while the button keeps its count.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  Bell,
  Branch,
  CastDefs,
  Check,
  Chip,
  Cloud,
  DIM,
  Envelope,
  Example,
  GATE,
  GATE_LIT,
  Gate,
  Hub,
  INK,
  Iframe,
  REQ_LIT,
  SOFT,
  Strike,
  TREE_LIT,
  Tile,
  Txt,
  along,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  ui,
  span,
  stag,
  win,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const UID = 'almostnode-4';
const D = voice.duration;
const v = voice;
const VIOLET = '#a78bfa';
const BLUE = '#3b82f6';
const BTN_GREEN = '#22c55e';

// ── the file, line by line, in its three states ────────────────────────────
type Hl = 'type' | 'markup' | 'react' | 'App' | 'blue' | null;
type Seg = [string, Hl];
interface Line {
  id: string;
  raw?: Seg[];
  s1?: Seg[];
  /** where it sits in each state, or -1 when absent */
  at: [number, number, number];
  added?: boolean;
}
const s = (text: string, hl: Hl = null): Seg => [text, hl];
const LINES: Line[] = [
  { id: 'hot1', s1: [s('import.meta.hot =')], at: [-1, -1, 0], added: true },
  { id: 'hot2', s1: [s("  window.__vite_hot_context__('/src/App.tsx');")], at: [-1, -1, 1], added: true },
  { id: 'imp', raw: [s('import {useState} from '), s("'react'", 'react'), s(';')], at: [0, 0, 2] },
  { id: 'fn', raw: [s('export default function '), s('App', 'App'), s('() {')], at: [1, 1, 3] },
  {
    id: 'st',
    raw: [s('  const [count, setCount] = useState'), s('<number>', 'type'), s('(0);')],
    s1: [s('  const [count, setCount] = useState(0);')],
    at: [2, 2, 4],
  },
  {
    id: 'ret',
    raw: [s('  return '), s('<button style={{color:', 'markup'), s("'blue'", 'blue'), s('}}>', 'markup')],
    s1: [s("  return jsx('button', {")],
    at: [3, 3, 5],
  },
  {
    id: 'm1',
    raw: [s('    {count}</button>;', 'markup')],
    s1: [s('    style: {color:'), s("'blue'", 'blue'), s('}, children: count });')],
    at: [4, 4, 6],
  },
  { id: 'end', raw: [s('}')], at: [5, 5, 7] },
  { id: 'reg', s1: [s("$RefreshReg$(App, '/src/App.tsx App');")], at: [-1, -1, 8], added: true },
];
const segText = (segs: Seg[] | undefined) => (segs ?? []).map(([x]) => x).join('');
const CARD = { x: 240, w: 660, top: 84, head: 54, lh: 33, size: 22 };
const STYLE_RAW = ['button {', '  border-radius: 8px;', '}'];
const STYLE_JS = ["const css = '…';", 'style.textContent = css;', 'export default css;'];

// later layout: preview on the left, server side on the right
const IF = { x: 60, y: 130, w: 420, h: 290 };
const BTN = { x: IF.x + IF.w / 2, y: IF.y + 30 + (IF.h - 30) / 2 };
const GX = 590;
const LOOP = { x: 590, y: 300, r: 58 };
const MT: Record<string, [number, number]> = { root: [1010, 282], src: [930, 372], index: [1090, 372], main: [870, 452], app: [930, 452], style: [990, 452] };
const MT_PARENT: Record<string, string> = { src: 'root', index: 'root', main: 'src', app: 'src', style: 'src' };
const BELL: [number, number] = [800, 300];

const t = {
  asked: v.on(0, 'asked'),
  raw: v.on(0, 'Raw source'),
  types: v.on(0, 'types'),
  markup: v.on(0, 'markup'),
  bare: v.on(0, 'bare imports'),
  noBrowser: v.on(0, 'No browser'),
  L1: v.at(1),
  leaves: v.on(1, 'leaves the server'),
  two: v.on(1, 'two stations'),
  esbuild: v.on(1, 'esbuild'),
  wrapper: v.on(1, 'wrapper'),
  L2: v.at(2),
  compiled: v.on(2, 'compiled'),
  strips: v.on(2, 'strips the types'),
  turns: v.on(2, 'turns the markup'),
  L3: v.at(3),
  wires: v.on(3, 'wires'),
  hook: v.on(3, 'a hook at the top'),
  reg: v.on(3, 'a registration'),
  every: v.on(3, 'every component'),
  L4: v.at(4),
  bare4: v.on(4, 'Bare imports'),
  importMap: v.on(4, 'import map'),
  sends: v.on(4, 'sends React'),
  cdn: v.on(4, 'public CDN'),
  L5: v.at(5),
  served: v.on(5, 'served as'),
  injects: v.on(5, 'injects'),
  exports: v.on(5, 'exports'),
  L6: v.at(6),
  ships: v.on(6, 'ships back'),
  runs: v.on(6, 'page runs'),
  request: v.on(6, 'That was a request'),
  loop: v.on(6, 'Now for the loop'),
  L7: v.at(7),
  color: v.on(7, 'One color'),
  blue: v.on(7, 'blue to green'),
  saved: v.on(7, 'saved'),
  L8: v.at(8),
  write: v.on(8, 'a write'),
  bell: v.on(8, 'watcher bell'),
  rings: v.on(8, 'rings'),
  L9: v.at(9),
  posts: v.on(9, 'posts'),
  path: v.on(9, 'this one path'),
  swap: v.on(9, 'swap it hot'),
  L10: v.at(10),
  reimports: v.on(10, 're-imports'),
  repaints: v.on(10, 'repaints'),
  keeps: v.on(10, 'counter keeps'),
  nothing: v.on(10, 'Nothing reloads'),
  L11: v.at(11),
  noPort: v.on(11, 'no port'),
  noProc: v.on(11, 'no process'),
  noDisk: v.on(11, 'no disk'),
  instant: v.on(11, 'still instant'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

function hlColor(hl: Hl, T: number): { fill: string; weight: number; under: boolean } {
  const red = (at: number, until: number) => Math.min(win(T, at - 0.05, 0.3), 1 - win(T, until, 0.4));
  if (hl === 'type') {
    const u = red(t.types, t.strips + 0.2);
    return { fill: mix(INK, BAD, u), weight: u > 0.3 ? 800 : 600, under: u > 0.5 };
  }
  if (hl === 'markup') {
    const u = red(t.markup, t.turns + 0.2);
    return { fill: mix(INK, BAD, u), weight: 600, under: false };
  }
  if (hl === 'react') {
    const u = Math.max(red(t.bare, t.L1 + 1), red(t.bare4 - 0.1, t.L5));
    return { fill: mix(INK, GATE_LIT, u), weight: u > 0.3 ? 800 : 600, under: u > 0.5 };
  }
  if (hl === 'App') {
    const u = red(t.every - 0.1, t.L4);
    return { fill: mix(INK, REQ_LIT, u), weight: u > 0.3 ? 800 : 600, under: u > 0.5 };
  }
  if (hl === 'blue') return { fill: '#7fb0ff', weight: 700, under: false };
  return { fill: INK, weight: 600, under: false };
}

export function Render({ s: st }: { s: SceneState }) {
  const T = st.get(scene.clock);
  const bob = Math.sin(T * 2.2) * 3;

  // ── states of the card ──
  const toS1a = win(T, t.strips - 0.05, 0.6, ease.move); // types gone
  const toS1b = win(T, t.turns - 0.05, 0.9, ease.move); // markup → call
  const toS2 = win(T, t.hook - 0.1, 0.9, ease.move);
  const regIn = win(T, t.reg - 0.1, 0.6, ease.move);
  // the card's place: centre, then right (line 5), then folded into a request (line 6)
  const toRight = win(T, t.L5, 1.0, ease.move);
  const cardX = lerp(CARD.x, 560, toRight);
  const ship = win(T, t.ships - 0.2, 0.8, ease.move);
  const cardOp = Math.min(win(T, t.raw - 0.2, 0.5), 1 - ship);
  const nLines = lerp(6, 8, toS2) + regIn;
  // from line 4 the code the narration has moved past folds into plain bars; the import line follows in line 5
  const barsAll = win(T, t.L4 + 0.2, 0.8);
  const barsImp = win(T, t.L5, 0.8);
  const cardH = CARD.head + nLines * CARD.lh + 22;
  const openP = win(T, t.raw - 0.2, 0.7, ease.move);

  // the request that brought it
  const reqP = win(T, t.asked - 0.6, 1.4, ease.move);
  const reqOp = Math.min(win(T, 0, 0.4), 1 - win(T, t.raw - 0.1, 0.4));
  const if0 = Math.min(win(T, 0, 0.4), 1 - win(T, t.raw - 0.3, 0.4));

  // tags beside the card
  const tagX = CARD.x + CARD.w + 24;
  const tagTypes = span(T, t.types - 0.05, t.L1 + 0.8);
  const tagMarkup = span(T, t.markup - 0.05, t.L1 + 0.8);
  const tagBare = span(T, t.bare - 0.05, t.L1 + 0.8);
  const stamp = span(T, t.noBrowser - 0.1, t.L1 + 1.6, 0.35, 0.4);

  // stations
  const stations = Math.min(win(T, t.two - 0.4, 0.6), 1 - win(T, t.L4, 0.6));
  const st1 = Math.max(blip(T, t.esbuild - 0.05, 1.4), win(T, t.L2, 0.4) * (1 - win(T, t.L3, 0.4)));
  const st2 = Math.max(blip(T, t.wrapper - 0.05, 1.4), win(T, t.L3, 0.4) * (1 - win(T, t.L4, 0.4)));
  const wasm = span(T, t.compiled - 0.1, t.L3 + 0.8);
  const typesGone = span(T, t.strips + 0.3, t.L3 + 0.6);
  const callLbl = span(T, t.turns + 0.5, t.L3 + 1.0);
  const hookLbl = span(T, t.hook + 0.2, t.L4 + 0.6);
  const regLbl = span(T, t.reg + 0.3, t.L4 + 0.6);
  const upperLbl = span(T, t.every - 0.05, t.L4 + 0.8);

  // line 4: import map and esm.sh
  const leftAlone = span(T, t.bare4 - 0.05, t.L5 + 0.4);
  const mapChip = span(T, t.importMap - 0.1, t.L5 + 0.4);
  const toCdn = win(T, t.sends - 0.1, 1.0, ease.draw) * (1 - win(T, t.L5, 0.4));
  const cloud = span(T, t.sends + 0.4, t.L5 + 0.4);
  const cdnLbl = span(T, t.cdn - 0.1, t.L5 + 0.6);

  // line 5: the stylesheet card
  const styleIn = Math.min(win(T, t.L5 + 0.3, 0.8, ease.move), 1 - win(T, t.L6, 0.5));
  const fold = win(T, t.served - 0.1, 0.9, ease.move);
  const injLit = win(T, t.injects - 0.1, 0.4);
  const expLit = win(T, t.exports - 0.1, 0.4);

  // line 6: ship back, the page runs, the loop
  const gateOp = Math.min(win(T, t.ships - 0.3, 0.5), 1 - win(T, t.L7 + 0.5, 0.5));
  const ifOp = win(T, t.ships - 0.3, 0.6);
  const tok = win(T, t.ships + 0.4, 1.8, ease.move);
  const tokOp = Math.min(win(T, t.ships + 0.2, 0.3), 1 - win(T, t.runs - 0.1, 0.3));
  const runs = win(T, t.runs - 0.1, 0.5);
  const oneReq = span(T, t.request - 0.1, t.L7 + 0.8);
  const loopOn = win(T, t.loop - 0.1, 0.6);
  const loopSpin = T * 40;

  // line 7: the editor
  const editor = Math.min(win(T, t.L7 - 0.1, 0.6), 1 - win(T, t.L9 + 1.5, 0.5));
  const swapC = win(T, t.blue + 0.2, 0.5);
  const savedFlash = win(T, t.saved - 0.05, 0.3) * (1 - win(T, t.L8 + 1.2, 0.4));

  // line 8: write into the tree, the bell
  const treeIn = Math.min(win(T, t.L8 - 0.2, 1.0, ease.linear), 1 - win(T, t.L10 + 0.6, 0.5));
  const writeChip = win(T, t.write - 0.3, 0.9, ease.move);
  const writeOp = span(T, t.write - 0.3, t.L9 + 0.5, 0.3, 0.4);
  const appFlash = blip(T, t.write + 0.55, 1.0);
  const ringAt = t.rings - 0.3;
  const ringU = (T - ringAt) / 1.6;
  const ring = ringU > 0 && ringU < 1 ? Math.sin(ringU * Math.PI * 6) * 18 * (1 - ringU) : 0;
  const bellGlow = blip(T, ringAt, 1.6);
  const ringLbl = span(T, t.rings - 0.2, t.L9 + 1.2);
  const writeLbl = span(T, t.write, t.L9 + 0.8);

  // line 9: the update message
  const msg = win(T, t.posts - 0.1, 1.4, ease.move);
  const msgOp = Math.min(win(T, t.posts - 0.1, 0.3), 1 - win(T, t.L10 + 1.2, 0.4));
  const pathLit = win(T, t.path - 0.1, 0.4);

  // line 10: re-import, repaint, keep state
  const pull = win(T, t.reimports - 0.1, 1.3, ease.move);
  const pullOp = span(T, t.reimports - 0.1, t.reimports + 1.4, 0.2, 0.3);
  const green = win(T, t.repaints - 0.05, 0.5);
  const kept = win(T, t.keeps - 0.1, 0.5);
  const noReload = win(T, t.nothing - 0.1, 0.4, ease.pop);
  const table = Math.min(win(T, t.nothing - 0.5, 0.6), 1 - win(T, t.L11 + 1.0, 0.5));

  // line 11: the end
  const finalCard = win(T, t.L11 + 1.2, 0.8, ease.move);
  const words = [t.noPort, t.noProc, t.noDisk];
  const instant = win(T, t.instant - 0.1, 0.5, ease.pop);

  const lineY = (idx: number, top: number) => top + CARD.head + idx * CARD.lh + CARD.lh / 2 + 4;

  return (
    <g>
      <CastDefs uid={UID} />

      {/* line 0: the preview asks; the request opens into the card */}
      <Iframe x={60} y={150} w={200} h={160} opacity={if0} paint={0.3} />
      {reqOp > 0.01 && (
        <Envelope x={lerp(240, 570, reqP)} y={lerp(230, 300, reqP) + bob} label="GET /src/App.tsx" size={24} uid={UID} opacity={reqOp} scale={lerp(0.85, 1.05, reqP)} />
      )}

      {/* the card */}
      {cardOp > 0.01 && (() => {
        const top = CARD.top;
        const h = lerp(70, cardH, openP);
        const w = lerp(300, CARD.w, openP);
        const x = cardX + (CARD.w - w) / 2;
        return (
          <g opacity={cardOp}>
            <rect x={x - 4} y={top + 6} width={w + 8} height={h} rx={22} fill="rgba(0,0,0,0.45)" />
            <rect x={x} y={top} width={w} height={h} rx={20} fill={`url(#${UID}-card)`} stroke={mix('#4a515c', VIOLET, Math.max(st1, st2) * 0.9)} strokeWidth={2 + Math.max(st1, st2) * 2} />
            <path d={`M ${x} ${top + CARD.head} L ${x} ${top + 20} Q ${x} ${top} ${x + 20} ${top} L ${x + w - 20} ${top} Q ${x + w} ${top} ${x + w} ${top + 20} L ${x + w} ${top + CARD.head} Z`} fill="#222a35" />
            <Txt x={x + 24} y={top + CARD.head / 2 + 1} size={26} color="#ffffff" font={mono} weight={700} anchor="start" opacity={openP}>
              /src/App.tsx
            </Txt>
            <Example x={x + w - 22} y={top + CARD.head / 2 + 1} anchor="end" opacity={openP * (1 - toRight * 0)}>
              an example file
            </Example>
            {openP > 0.6 &&
              LINES.map((ln) => {
                // position: blend between the states
                const a0 = ln.at[0];
                const a1 = ln.at[1];
                const a2 = ln.at[2];
                const i01 = a0 >= 0 && a1 >= 0 ? lerp(a0, a1, toS1b) : a1 >= 0 ? a1 : a0;
                const idx = a2 >= 0 && i01 >= 0 ? lerp(i01, a2, toS2) : a2 >= 0 ? a2 : i01;
                const y = lineY(idx, top);
                const els: ReactElement[] = [];
                const bar = ln.id === 'imp' ? barsImp : barsAll;
                if (bar > 0.01) {
                  const len = segText(ln.s1 ?? ln.raw).length;
                  const lead = segText(ln.s1 ?? ln.raw).length - segText(ln.s1 ?? ln.raw).trimStart().length;
                  els.push(
                    <rect key="bar" x={x + 28 + lead * 11} y={y - 5} width={(len - lead) * 11} height={10} rx={4} fill={ln.added ? REQ_LIT : '#7f8a9b'} opacity={bar * (ln.added ? 0.9 : 0.75)} />,
                  );
                }
                const draw = (segs: Seg[], op0: number, key: string, tint = 0) => {
                  const op = op0 * (1 - bar);
                  if (op <= 0.01) return;
                  els.push(
                    <text key={key} x={x + 28} y={y} fontSize={CARD.size} fontFamily={mono} fontWeight={600} fill={INK} opacity={op * clamp01((openP - 0.6) / 0.4)} dominantBaseline="middle" xmlSpace="preserve">
                      {segs.map(([text, hl], k) => {
                        const c = hlColor(hl, T);
                        return (
                          <tspan key={k} fill={tint > 0 ? mix(c.fill, '#b8ffb8', tint) : c.fill} fontWeight={c.weight} textDecoration={c.under ? 'underline' : undefined}>
                            {text}
                          </tspan>
                        );
                      })}
                    </text>,
                  );
                };
                if (ln.added) {
                  const u = ln.id === 'reg' ? regIn : toS2;
                  draw(ln.s1 ?? [], u, 'a', 1 - 0.5 * win(T, t.L4 + 2, 1));
                  return <g key={ln.id}>{els}</g>;
                }
                if (!ln.s1) {
                  // unchanged lines (and the one that goes away)
                  const op = ln.at[1] < 0 ? 1 - toS1b : 1;
                  draw(ln.raw ?? [], op, 'r');
                  return <g key={ln.id}>{els}</g>;
                }
                const u = ln.id === 'st' ? toS1a : toS1b;
                draw(ln.raw ?? [], 1 - u, 'r');
                draw(ln.s1, u, 's', u * (1 - win(T, t.L3, 1.2)) * 0.7);
                return <g key={ln.id}>{els}</g>;
              })}
          </g>
        );
      })()}
      {/* tags */}
      <Txt x={tagX} y={lineY(2, CARD.top)} size={28} color={BAD} weight={700} anchor="start" opacity={tagTypes}>types</Txt>
      <Txt x={tagX} y={lineY(3.5, CARD.top)} size={28} color={BAD} weight={700} anchor="start" opacity={tagMarkup}>markup inside code</Txt>
      <Txt x={tagX} y={lineY(0, CARD.top)} size={28} color={GATE_LIT} weight={700} anchor="start" opacity={tagBare}>{"bare import: 'react'"}</Txt>
      {stamp > 0.01 && (
        <g opacity={stamp} transform={`translate(${CARD.x + CARD.w / 2} ${CARD.top + 250}) rotate(-5) scale(${lerp(1.25, 1, win(T, t.noBrowser - 0.1, 0.35))})`}>
          <rect x={-250} y={-36} width={500} height={72} rx={14} fill="rgba(30,10,14,0.88)" stroke={BAD} strokeWidth={4} />
          <Txt x={0} y={2} size={34} color={BAD} weight={800}>
            no browser can run this
          </Txt>
        </g>
      )}

      {/* the two stations */}
      {stations > 0.01 && (
        <g opacity={stations}>
          <line x1={CARD.x + 40} y1={40} x2={CARD.x + CARD.w - 40} y2={40} stroke="#3d4450" strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
          {[
            { n: '1', name: 'esbuild', x: CARD.x + 150, lit: st1 },
            { n: '2', name: 'hot-reload wrapper', x: CARD.x + 470, lit: st2 },
          ].map((sn) => (
            <g key={sn.n}>
              <rect x={sn.x - (sn.n === '1' ? 95 : 165)} y={16} width={sn.n === '1' ? 190 : 330} height={50} rx={25} fill={mix('#17151f', '#2b2347', sn.lit)} stroke={mix('#5b5670', VIOLET, sn.lit)} strokeWidth={2 + sn.lit * 2} />
              <circle cx={sn.x - (sn.n === '1' ? 68 : 138)} cy={41} r={9} fill={mix('#3a3550', VIOLET, sn.lit)} />
              <Txt x={sn.x + 10} y={42} size={26} color={mix(SOFT, '#ffffff', sn.lit)} weight={700}>{sn.name}</Txt>
            </g>
          ))}
        </g>
      )}
      <Txt x={tagX} y={150} size={26} color={VIOLET} weight={700} anchor="start" opacity={wasm}>esbuild-wasm:</Txt>
      <Txt x={tagX} y={182} size={24} color={SOFT} weight={500} anchor="start" opacity={wasm}>runs in the tab</Txt>
      <Txt x={tagX} y={lineY(2, CARD.top)} size={28} color={REQ_LIT} weight={700} anchor="start" opacity={typesGone * (1 - toS2)}>types gone</Txt>
      <Txt x={tagX} y={lineY(4, CARD.top)} size={28} color={REQ_LIT} weight={700} anchor="start" opacity={callLbl * (1 - toS2)}>markup → call</Txt>
      <Txt x={tagX} y={lineY(0.5, CARD.top)} size={28} color={REQ_LIT} weight={700} anchor="start" opacity={hookLbl}>hot hook</Txt>
      <Txt x={tagX} y={lineY(8, CARD.top)} size={28} color={REQ_LIT} weight={700} anchor="start" opacity={regLbl}>registration</Txt>
      <Txt x={tagX} y={lineY(3, CARD.top)} size={24} color={SOFT} weight={600} anchor="start" opacity={upperLbl}>uppercase = component</Txt>

      {/* line 4: react goes to a public CDN */}
      <Txt x={tagX} y={lineY(2, CARD.top)} size={28} color={GATE_LIT} weight={700} anchor="start" opacity={leftAlone}>{"'react' left alone"}</Txt>
      {toCdn > 0.01 && (
        <path
          d={`M ${tagX + 130} ${lineY(2, CARD.top) + 22} C ${tagX + 160} ${lineY(2, CARD.top) + 90} ${1100} ${380} ${1100} ${330}`}
          fill="none"
          stroke={GATE_LIT}
          strokeWidth={4}
          strokeDasharray={600}
          strokeDashoffset={600 * (1 - toCdn)}
        />
      )}
      {mapChip > 0.01 && (
        <Chip x={1065} y={300} text="import map: name → address" size={22} rim={GATE} font={ui} opacity={mapChip} />
      )}
      <g opacity={cloud}>
        <Cloud x={1080} y={430} s={1.25} color={GATE_LIT} fill="rgba(247,201,90,0.10)" />
        <Txt x={1080} y={432} size={30} color="#ffffff" weight={800} font={mono}>esm.sh</Txt>
      </g>
      <Txt x={1080} y={494} size={26} color={GATE_LIT} weight={700} opacity={cdnLbl}>a public CDN</Txt>

      {/* line 5: the stylesheet becomes a little script */}
      {styleIn > 0.01 && (
        <g opacity={styleIn} transform={`translate(${lerp(-120, 0, styleIn)} 0)`}>
          <rect x={60} y={150} width={460} height={230} rx={20} fill={`url(#${UID}-card)`} stroke={mix('#4a515c', VIOLET, fold)} strokeWidth={2.5} />
          <Txt x={84} y={182} size={26} color="#ffffff" font={mono} weight={700} anchor="start">
            {fold > 0.5 ? 'style.css → a script' : '/src/style.css'}
          </Txt>
          {STYLE_RAW.map((l, i) => (
            <Txt key={`r${i}`} x={88} y={240 + i * 40} size={24} color={INK} font={mono} anchor="start" opacity={1 - fold}>{l}</Txt>
          ))}
          {STYLE_JS.map((l, i) => {
            const lit = i === 1 ? injLit : i === 2 ? expLit : 0;
            return (
              <g key={`j${i}`} opacity={fold}>
                {lit > 0.01 && <rect x={76} y={240 + i * 40 - 18} width={428} height={36} rx={8} fill={rgba(REQ_LIT, 0.16 * lit)} stroke={rgba(REQ_LIT, 0.6 * lit)} />}
                <Txt x={88} y={240 + i * 40} size={24} color={mix(INK, '#b8ffb8', lit)} font={mono} weight={lit > 0.3 ? 800 : 600} anchor="start">{l}</Txt>
              </g>
            );
          })}
          <Example x={290} y={410}>an example stylesheet</Example>
        </g>
      )}

      {/* line 6 onwards: the preview */}
      <Iframe x={IF.x} y={IF.y} w={IF.w} h={IF.h} opacity={ifOp} label="preview iframe">
        {runs > 0.01 && (
          <g opacity={runs}>
            <rect x={BTN.x - 100} y={BTN.y - 46} width={200} height={92} rx={18} fill={mix(BLUE, BTN_GREEN, green)} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2} />
            <Txt x={BTN.x} y={BTN.y + 2} size={52} color="#ffffff" weight={800}>3</Txt>
          </g>
        )}
      </Iframe>
      <Txt x={IF.x + IF.w / 2} y={IF.y + IF.h + 70} size={24} color={SOFT} weight={600} opacity={runs * (1 - kept)}>
        count: 3 · an example
      </Txt>
      <Txt x={IF.x + IF.w / 2} y={IF.y + IF.h + 70} size={26} color={REQ_LIT} weight={700} opacity={kept}>
        count: 3 → 3, state kept
      </Txt>
      <Gate x={GX} y={170} h={230} w={130} uid={UID} opacity={gateOp} lit={0.2 + blip(T, t.ships + 1.1, 1.0)} />
      <Txt x={GX} y={432} size={26} color={GATE_LIT} weight={700} opacity={gateOp}>service worker</Txt>
      {tokOp > 0.01 && (() => {
        const pts: [number, number][] = [
          [cardX + CARD.w / 2, 300],
          [GX, 300],
          [IF.x + IF.w / 2, 300],
        ];
        const [x, y] = along(pts, tok);
        return <Envelope x={x} y={y + bob} label="App.tsx, rewritten" size={24} uid={UID} opacity={tokOp} />;
      })()}
      <g opacity={oneReq}>
        <Check x={GX - 70} y={110} s={1.1} />
        <Txt x={GX - 40} y={110} size={28} color={REQ_LIT} weight={700} anchor="start">one request done</Txt>
      </g>
      {loopOn > 0.01 && (
        <g opacity={loopOn} transform={`translate(${LOOP.x} ${LOOP.y})`}>
          <circle r={LOOP.r + 18} fill={rgba(REQ_LIT, 0.08 + 0.06 * Math.sin(T * 2))} />
          <g transform={`rotate(${loopSpin})`}>
            {[0, 180].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d={`M ${LOOP.r} 0 A ${LOOP.r} ${LOOP.r} 0 0 1 ${-LOOP.r * 0.5} ${LOOP.r * 0.866}`} fill="none" stroke={REQ_LIT} strokeWidth={9} strokeLinecap="round" />
                <path d={`M ${-LOOP.r * 0.5 - 14} ${LOOP.r * 0.866 - 14} L ${-LOOP.r * 0.5} ${LOOP.r * 0.866} L ${-LOOP.r * 0.5 + 18} ${LOOP.r * 0.866 - 8}`} fill="none" stroke={REQ_LIT} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))}
          </g>
        </g>
      )}
      {noReload > 0.01 && (
        <g opacity={noReload} transform={`translate(${LOOP.x} ${LOOP.y + 100}) rotate(-6) scale(${lerp(1.3, 1, noReload)})`}>
          <rect x={-96} y={-26} width={192} height={52} rx={12} fill="rgba(10,30,14,0.9)" stroke={REQ_LIT} strokeWidth={3} />
          <Txt x={0} y={2} size={28} color={REQ_LIT} weight={800}>no reload</Txt>
        </g>
      )}

      {/* line 7: the editor */}
      {editor > 0.01 && (
        <g opacity={editor} transform={`translate(${lerp(60, 0, editor)} 0)`}>
          <rect x={720} y={100} width={480} height={112} rx={18} fill="#151a22" stroke={mix('#4a515c', REQ_LIT, savedFlash)} strokeWidth={2.5} />
          <Txt x={744} y={128} size={22} color={DIM} weight={600} anchor="start">editor · App.tsx</Txt>
          <text x={744} y={176} fontSize={26} fontFamily={mono} fontWeight={700} fill={INK} dominantBaseline="middle" xmlSpace="preserve">
            <tspan>{'style={{ color: '}</tspan>
            <tspan fill={swapC > 0.5 ? '#6ee68a' : '#7fb0ff'}>{swapC > 0.5 ? "'green'" : "'blue'"}</tspan>
            <tspan>{' }}'}</tspan>
          </text>
          <g opacity={savedFlash}>
            <Check x={1150} y={128} s={0.8} />
            <Txt x={1128} y={128} size={22} color={REQ_LIT} weight={700} anchor="end">saved</Txt>
          </g>
        </g>
      )}
      <Txt x={960} y={250} size={28} color={INK} weight={700} opacity={span(T, t.blue - 0.1, t.L8 + 1.0)}>
        blue → green
      </Txt>

      {/* line 8: the write lands in the memory tree, and the bell rings */}
      {treeIn > 0.01 && (
        <g opacity={treeIn}>
          {Object.entries(MT_PARENT).map(([id, p], i) => (
            <Branch key={id} a={MT[p]} b={MT[id]} u={stag(treeIn, i + 1, 6, 1.5)} lit={id === 'app' || id === 'src' ? blip(T, ringAt - 0.5, 0.8) : 0} />
          ))}
          <Hub x={MT.root[0]} y={MT.root[1]} r={28} uid={UID} />
          <Hub x={MT.src[0]} y={MT.src[1]} r={26} uid={UID} label="src/" labelSize={20} />
          {(['index', 'main', 'style'] as const).map((id) => (
            <Tile key={id} x={MT[id][0]} y={MT[id][1]} s={42} uid={UID} />
          ))}
          <Tile x={MT.app[0]} y={MT.app[1]} s={46} uid={UID} flash={appFlash} label="App.tsx" labelSize={22} />
          <path d={`M ${BELL[0] + 28} ${BELL[1] + 52} Q ${BELL[0] + 70} ${BELL[1] + 90} ${MT.src[0] - 26} ${MT.src[1]}`} fill="none" stroke={GATE} strokeWidth={3} />
          <Bell x={BELL[0]} y={BELL[1]} s={0.8} uid={UID} ring={ring + Math.sin(T) * 1.2} glow={bellGlow} />
        </g>
      )}
      {writeOp > 0.01 && (
        <Chip
          x={lerp(960, MT.app[0], writeChip)}
          y={lerp(212, MT.app[1] - 46, writeChip)}
          text="writeFileSync('/src/App.tsx')"
          size={22}
          rim={TREE_LIT}
          opacity={writeOp * (1 - win(T, t.write + 0.7, 0.4) * 0.0)}
        />
      )}
      <Txt x={1060} y={530} size={26} color={TREE_LIT} weight={700} opacity={writeLbl}>write to the virtual disk</Txt>
      <Txt x={BELL[0]} y={BELL[1] - 30} size={28} color={GATE_LIT} weight={800} opacity={ringLbl}>bell rings</Txt>

      {/* line 9: the update message flies to the preview */}
      {msgOp > 0.01 && (() => {
        const pts: [number, number][] = [];
        for (let k = 0; k <= 20; k++) {
          const u = k / 20;
          pts.push([lerp(980, 330, u), lerp(220, 84, u) - Math.sin(u * Math.PI) * 30]);
        }
        const [x, y] = along(pts, msg);
        return (
          <g opacity={msgOp} transform={`translate(${x} ${y})`}>
            <rect x={-200} y={-40} width={400} height={80} rx={14} fill="#1b1508" stroke={GATE_LIT} strokeWidth={2.5} />
            <Txt x={0} y={-14} size={22} color={GATE_LIT} font={mono} weight={700}>{"type: 'update'"}</Txt>
            <Txt x={0} y={16} size={22} color={mix(INK, REQ_LIT, pathLit)} font={mono} weight={700}>{"path: '/src/App.tsx'"}</Txt>
          </g>
        );
      })()}
      <Txt x={550} y={84} size={26} color={REQ_LIT} weight={700} anchor="start" opacity={span(T, t.path - 0.1, t.L10 + 1.2)}>
        this one path changed
      </Txt>

      {/* line 10: just that module, pulled in again */}
      {pullOp > 0.01 && (() => {
        const x = lerp(MT.app[0], BTN.x + 150, pull);
        const y = lerp(MT.app[1], BTN.y - 60, pull);
        return (
          <g opacity={pullOp} transform={`translate(${x} ${y}) scale(${lerp(1, 0.8, pull)})`}>
            <rect x={-60} y={-40} width={120} height={80} rx={10} fill="#1b222c" stroke={REQ_LIT} strokeWidth={2.5} />
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={-44} y={-26 + k * 15} width={k === 3 ? 50 : 88} height={7} rx={3} fill={k === 0 ? REQ_LIT : '#8a96a8'} />
            ))}
          </g>
        );
      })()}
      {table > 0.01 && (
        <g opacity={table}>
          {[
            ['.jsx .tsx', 'state kept'],
            ['.js .ts', 'module reloads'],
            ['.css', 'style injected'],
            ['.json', 'full page reload'],
          ].map(([ext, what], i) => (
            <g key={ext}>
              <Txt x={860} y={150 + i * 56} size={26} color="#ffffff" font={mono} weight={700} anchor="end">{ext}</Txt>
              <Txt x={884} y={150 + i * 56} size={26} color={i === 0 ? REQ_LIT : SOFT} weight={600} anchor="start">{what}</Txt>
            </g>
          ))}
        </g>
      )}

      {/* line 11: the finished card beside the preview, and what it did without */}
      {finalCard > 0.01 && (
        <g opacity={finalCard} transform={`translate(${lerp(60, 0, finalCard)} 0)`}>
          <rect x={760} y={130} width={420} height={290} rx={20} fill={`url(#${UID}-card)`} stroke={rgba(REQ_LIT, 0.6)} strokeWidth={2.5} />
          <path d="M 760 184 L 760 150 Q 760 130 780 130 L 1160 130 Q 1180 130 1180 150 L 1180 184 Z" fill="#222a35" />
          <Txt x={784} y={158} size={26} color="#ffffff" font={mono} weight={700} anchor="start">/src/App.tsx</Txt>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => {
            const added = k < 2 || k === 8;
            return <rect key={k} x={786} y={204 + k * 23} width={[150, 330, 300, 200, 320, 260, 280, 240, 330][k]} height={10} rx={4} fill={added ? REQ_LIT : '#7f8a9b'} opacity={added ? 0.9 : 0.7} />;
          })}
        </g>
      )}
      {words.map((at, i) => {
        const op = win(T, at - 0.05, 0.4);
        if (op <= 0.01) return null;
        const word = ['port', 'process', 'disk'][i];
        const x = [330, 640, 950][i];
        const half = word.length * 9.5 + 12;
        return (
          <g key={word} opacity={op}>
            <Txt x={x} y={74} size={36} color={mix('#d5dde8', '#808a9a', win(T, at + 0.3, 0.4))} weight={700}>{word}</Txt>
            <Strike x1={x - half} x2={x + half} y={76} u={win(T, at + 0.3, 0.4, ease.draw)} />
          </g>
        );
      })}
      <Txt x={600} y={486} size={44} color={REQ_LIT} weight={800} opacity={instant}>
        still instant
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
