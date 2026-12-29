// React Server Components, chapter 2: the Flight tape — one big printed strip of rows, each with a hex address,
// opened under a lens, its $ markers stitched into a graph, read by the browser while it is still being written.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Arch, C, CastDefs, CodeIcon, Cross, FONT, FlightText, Pill, TEXT, Txt, charX, clamp01, lerp, monoW, seg } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'react-server-components-2';

// --- the tape -------------------------------------------------------------------------------------------------------
const TAPE = { x0: 56, x1: 1224, top: 92 };
const TX = 162; // where row text starts
const FS = 28; // row font size
const ROW0_Y = 196;
const STEP = 52;

// rows in the order they sit on the tape (an example page)
const ROWS = [
  { id: 2, text: '2:I["./src/Counter.js",["c3","chunk-c3.js"],"Counter"]' },
  { id: 0, text: '0:["$","div",null,{…["$","$L2",null,{"n":"$@5"}],"$L1"]}]' },
  { id: 1, text: '1:["$","section",null,{"children":"$3"}]' },
  { id: 3, text: '3:T11,Hello from server' },
  { id: 4, text: '4:{"user":"seb"}' },
  { id: 5, text: '5:42' },
  { id: 6, text: '6:["$","$L2",null,{"who":"$4"}]' },
];
const R2 = 0;
const R0 = 1;
const R1 = 2;
const R3 = 3;
const R4 = 4;
const R5 = 5;
const R6 = 6;
const R0_BODY = ROWS[R0].text.slice(2);
const SLOT_W = 40;

const idx = (row: number, s: string, nth = 1): number => {
  let at = -1;
  for (let k = 0; k < nth; k++) at = ROWS[row].text.indexOf(s, at + 1);
  return at;
};

// the four parts of the element in row 0's body
const PARTS4 = [
  { s: '"$"', label: 'marker' },
  { s: '"div"', label: 'type' },
  { s: 'null', label: 'key' },
  { s: '{…["$","$L2",null,{"n":"$@5"}],"$L1"]}', label: 'props' },
].map((p) => ({ ...p, at: idx(R0, p.s) }));

// the three parts of the import row
const PARTS3 = [
  { s: '"./src/Counter.js"', label: 'module address' },
  { s: '["c3","chunk-c3.js"]', label: 'script files' },
  { s: '"Counter"', label: 'export name' },
].map((p) => ({ ...p, at: idx(R2, p.s, p.s === '"Counter"' ? 1 : 1) }));
PARTS3[2].at = ROWS[R2].text.lastIndexOf('"Counter"');

// references: from a marker in one row to the row it names
const REFS = [
  { from: R0, marker: '$L2', to: R2 },
  { from: R0, marker: '$@5', to: R5 },
  { from: R0, marker: '$L1', to: R1 },
  { from: R1, marker: '$3', to: R3 },
];

const LETTERS = [
  { big: 'T', label: 'text', sample: '3:T11,Hello…', col: C.tapeHi },
  { big: 'E', label: 'error, in production', sample: 'E{"digest":"…"}', col: C.errorHi },
  { big: 'H', label: 'hint: preload', sample: ':HL[…]', col: C.serverHi },
  { big: 'R  C', label: 'R open, C close', sample: 'R … C', col: C.markerHi },
];
const KINDS = ['elements', 'text', 'promises', 'errors', 'streams'];
const PAGE = { x: 1030, y0: 274, holeDx: 146 };

// --- timeline -------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: no markup — rows, each with an address; Flight
  const tapeIn = tl.channel('tapeIn', 0);
  tl.tween(tapeIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const ghostO = tl.channel('ghostO', 0);
  const ghostX = tl.channel('ghostX', 0);
  tl.tween(ghostO, 1, { at: voice.on(0, 'not find markup') - 0.6, dur: 0.4, ease: ease.enter });
  tl.tween(ghostX, 1, { at: voice.on(0, 'markup'), dur: 0.5, ease: ease.draw });
  tl.tween(ghostO, 0, { at: voice.on(0, 'rows') - 0.4, dur: 0.4, ease: ease.enter });
  const print = tl.channel('print', 0);
  tl.tween(print, 5, { at: voice.on(0, 'rows'), dur: 2.3, ease: ease.linear });
  const idGlow = tl.channel('idGlow', 0);
  tl.tween(idGlow, 1, { at: voice.on(0, 'address'), dur: 0.3, ease: ease.enter });
  tl.tween(idGlow, 0, { at: voice.after(0, 'address') + 0.5, dur: 0.6, ease: ease.enter });
  const flightO = tl.channel('flightO', 0);
  tl.tween(flightO, 1, { at: voice.on(0, 'flight'), dur: 0.5, ease: ease.pop });

  // line 1: the counter, hex ids, colon, body, row zero
  const dialO = tl.channel('dialO', 0);
  const dialV = tl.channel('dialV', 0);
  tl.tween(dialO, 1, { at: voice.on(1, 'counter'), dur: 0.5, ease: ease.enter });
  // one tick per row on the tape (rows 0 to 4), then it stands at 5, the next free id
  tl.tween(dialV, 5, { at: voice.on(1, 'next free number'), dur: 1.5, ease: ease.linear });
  const hexO = tl.channel('hexO', 0);
  tl.tween(hexO, 1, { at: voice.on(1, 'hex'), dur: 0.4, ease: ease.enter });
  const colonG = tl.channel('colonG', 0);
  tl.tween(colonG, 1, { at: voice.on(1, 'colon'), dur: 0.3, ease: ease.enter });
  tl.tween(colonG, 0, { at: voice.on(1, 'body') - 0.1, dur: 0.4, ease: ease.enter });
  const bodyG = tl.channel('bodyG', 0);
  tl.tween(bodyG, 1, { at: voice.on(1, 'body'), dur: 0.3, ease: ease.enter });
  tl.tween(bodyG, 0, { at: voice.on(1, 'row zero') - 0.1, dur: 0.4, ease: ease.enter });
  const gaps = tl.channel<number[]>('gaps', [0, 0, 0, 0, 0, 0, 0]);
  const rootO = tl.channel('rootO', 0);
  tl.tween(gaps, [0, 64, 0, 0, 0, 0, 0], { at: voice.on(1, 'row zero'), dur: 0.7, ease: ease.move });
  tl.tween(rootO, 1, { at: voice.on(1, 'row zero') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(dialO, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(hexO, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter });

  // line 2: row zero under the lens
  tl.tween(rootO, 0, { at: voice.on(2, 'an address') - 0.4, dur: 0.4, ease: ease.enter });
  const lens = tl.channel('lens', 0);
  tl.tween(lens, 1, { at: voice.on(2, 'lens') - 0.5, dur: 0.9, ease: ease.move });
  const addrO = tl.channel('addrO', 0);
  tl.tween(addrO, 1, { at: voice.on(2, 'an address'), dur: 0.4, ease: ease.enter });
  const slot = tl.channel('slot', 0);
  tl.tween(slot, 1, { at: voice.on(2, 'optional'), dur: 0.8, ease: ease.move });
  const bodyO = tl.channel('bodyO', 0);
  tl.tween(bodyO, 1, { at: voice.on(2, 'a body'), dur: 0.6, ease: ease.draw });
  const nlO = tl.channel('nlO', 0);
  tl.tween(nlO, 1, { at: voice.on(2, 'newline'), dur: 0.4, ease: ease.pop });
  const lenO = tl.channel('lenO', 0);
  tl.tween(gaps, [0, 64, 0, 56, 0, 0, 0], { at: voice.on(2, 'long text') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lenO, 1, { at: voice.on(2, 'their length'), dur: 0.5, ease: ease.enter });
  const t3 = voice.at(3);
  tl.tween(lens, 0, { at: voice.end(2) + 0.1, dur: 0.6, ease: ease.enter });
  [addrO, bodyO, nlO, lenO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(2) + 0.1, dur: 0.4, ease: ease.enter }));
  tl.tween(slot, 0, { at: voice.end(2) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(gaps, [0, 64, 0, 0, 0, 0, 0], { at: t3 - 0.3, dur: 0.6, ease: ease.move });

  // line 3: an element is an array of four
  const four = tl.channel('four', 0);
  tl.tween(four, 0.6, { at: voice.on(3, 'array of four'), dur: 0.5, ease: ease.enter });
  tl.tween(four, 1.6, { at: voice.on(3, 'dollar sign marker'), dur: 0.4, ease: ease.enter });
  tl.tween(four, 2.6, { at: voice.on(3, 'a type'), dur: 0.4, ease: ease.enter });
  tl.tween(four, 3.6, { at: voice.on(3, 'a key'), dur: 0.4, ease: ease.enter });
  tl.tween(four, 4.6, { at: voice.on(3, 'the props'), dur: 0.4, ease: ease.enter });
  const divO = tl.channel('divO', 0);
  tl.tween(divO, 1, { at: voice.on(3, 'a div'), dur: 0.9, ease: ease.draw });
  const dataO = tl.channel('dataO', 0);
  tl.tween(dataO, 1, { at: voice.on(3, 'spelled'), dur: 0.5, ease: ease.enter });
  tl.tween(four, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(divO, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dataO, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gaps, [0, 0, 0, 0, 0, 0, 0], { at: voice.end(3) + 0.3, dur: 0.6, ease: ease.move });

  // line 4: $ strings are special; holes, promises; a graph
  const pillG = tl.channel('pillG', 0);
  tl.tween(pillG, 1, { at: voice.on(4, 'dollar sign'), dur: 0.5, ease: ease.enter });
  const specialO = tl.channel('specialO', 0);
  tl.tween(specialO, 1, { at: voice.on(4, 'special'), dur: 0.5, ease: ease.enter });
  const arcs = tl.channel('arcs', 0);
  const slot5 = tl.channel('slot5', 0);
  tl.tween(arcs, 1, { at: voice.on(4, 'lazy hole'), dur: 0.9, ease: ease.draw });
  const holeLab = tl.channel('holeLab', 0);
  tl.tween(holeLab, 1, { at: voice.on(4, 'lazy hole'), dur: 0.5, ease: ease.enter });
  tl.tween(slot5, 1, { at: voice.on(4, 'another is') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(arcs, 2, { at: voice.on(4, 'promise'), dur: 0.9, ease: ease.draw });
  const promLab = tl.channel('promLab', 0);
  tl.tween(promLab, 1, { at: voice.on(4, 'promise'), dur: 0.5, ease: ease.enter });
  tl.tween(arcs, 4, { at: voice.on(4, 'graph') - 0.4, dur: 1.0, ease: ease.draw });
  tl.tween(pillG, 0.35, { at: voice.end(4) + 0.3, dur: 0.6, ease: ease.enter });
  [specialO, holeLab, promLab].forEach((ch) => tl.tween(ch, 0, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.enter }));

  // line 5: row two, the import
  const r2G = tl.channel('r2G', 0);
  tl.tween(r2G, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  tl.tween(gaps, [62, 0, 0, 0, 0, 0, 0], { at: voice.on(5, 'import') - 0.4, dur: 0.6, ease: ease.move });
  const parts = tl.channel('parts', 0);
  tl.tween(parts, 1, { at: voice.on(5, 'module address'), dur: 0.5, ease: ease.enter });
  tl.tween(parts, 2, { at: voice.on(5, 'script files'), dur: 0.5, ease: ease.enter });
  tl.tween(parts, 3, { at: voice.on(5, 'export name'), dur: 0.5, ease: ease.enter });
  const exO = tl.channel('exO', 0);
  tl.tween(exO, 1, { at: voice.on(5, 'module address') + 0.3, dur: 0.5, ease: ease.enter });
  const noCode = tl.channel('noCode', 0);
  tl.tween(noCode, 1, { at: voice.on(5, 'code never'), dur: 0.4, ease: ease.enter });
  const noCodeX = tl.channel('noCodeX', 0);
  tl.tween(noCodeX, 1, { at: voice.on(5, 'never rides'), dur: 0.6, ease: ease.draw });
  [r2G, parts, exO, noCode, noCodeX].forEach((ch) => tl.tween(ch, 0, { at: voice.end(5) + 0.15, dur: 0.5, ease: ease.enter }));
  tl.tween(gaps, [0, 0, 0, 0, 0, 0, 0], { at: voice.end(5) + 0.3, dur: 0.6, ease: ease.move });

  // line 6: the letters
  const plate = tl.channel('plate', 0);
  const letter = tl.channel('letter', 0);
  tl.tween(plate, 1, { at: voice.on(6, 'letters'), dur: 0.5, ease: ease.enter });
  tl.tween(letter, 1, { at: voice.on(6, 'T carries') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(letter, 2, { at: voice.on(6, 'E carries') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(letter, 3, { at: voice.on(6, 'H tells') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(letter, 4, { at: voice.on(6, 'R and C') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(plate, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the browser reads while the tape is still being written
  const page = tl.channel('page', 0);
  tl.tween(page, 1, { at: voice.at(7) + 0.2, dur: 0.6, ease: ease.enter });
  const head = tl.channel('head', 0);
  tl.tween(head, 1, { at: voice.on(7, 'never waits'), dur: 0.5, ease: ease.enter });
  tl.tween(head, 2, { at: voice.on(7, 'the tree') - 0.1, dur: 0.5, ease: ease.move });
  const pageUp = tl.channel('pageUp', 0);
  tl.tween(pageUp, 1, { at: voice.on(7, 'stands up'), dur: 0.8, ease: ease.pop });
  const upO = tl.channel('upO', 0);
  tl.tween(upO, 1, { at: voice.on(7, 'stands up') + 0.2, dur: 0.4, ease: ease.enter });
  const r0Read = tl.channel('r0Read', 0);
  tl.tween(r0Read, 1, { at: voice.on(7, 'stands up') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(r0Read, 0, { at: voice.after(7, 'lands') + 0.3, dur: 0.6, ease: ease.enter });
  const print5 = tl.channel('print5', 0);
  tl.tween(print5, 1, { at: voice.on(7, 'late rows'), dur: 0.5, ease: ease.linear });
  tl.tween(head, 6, { at: voice.on(7, 'late rows'), dur: 0.7, ease: ease.move });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.on(7, 'drop'), dur: 0.9, ease: ease.move });
  const lateO = tl.channel('lateO', 0);
  tl.tween(lateO, 1, { at: voice.on(7, 'late rows'), dur: 0.5, ease: ease.enter });
  [page, upO, lateO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(7) + 0.15, dur: 0.5, ease: ease.enter }));
  tl.tween(head, 7, { at: voice.end(7) + 0.15, dur: 0.5, ease: ease.enter });

  // line 8: an object shared in two places crosses once
  const obj = tl.channel('obj', 0);
  tl.tween(obj, 1, { at: voice.on(8, 'remembers'), dur: 0.6, ease: ease.enter });
  const two = tl.channel('two', 0);
  tl.tween(two, 1, { at: voice.on(8, 'two places'), dur: 0.8, ease: ease.draw });
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(8, 'crosses exactly once'), dur: 0.9, ease: ease.move });
  const print6 = tl.channel('print6', 0);
  tl.tween(print6, 1, { at: voice.on(8, 'every other mention'), dur: 0.6, ease: ease.linear });
  const arc6 = tl.channel('arc6', 0);
  tl.tween(arc6, 1, { at: voice.on(8, 'just its address'), dur: 0.7, ease: ease.draw });
  const mentionO = tl.channel('mentionO', 0);
  tl.tween(mentionO, 1, { at: voice.on(8, 'just its address'), dur: 0.5, ease: ease.enter });
  [obj, two, mentionO, arc6].forEach((ch) => tl.tween(ch, 0, { at: voice.end(8) + 0.15, dur: 0.5, ease: ease.enter }));
  tl.tween(print6, 2, { at: voice.end(8) + 0.15, dur: 0.5, ease: ease.enter });

  // line 9: what the tape can carry; the gate
  const kinds = tl.channel('kinds', 0);
  const kindAt = ['elements', 'text', 'promises', 'errors', 'even streams'].map((w) => voice.on(9, w));
  kindAt.forEach((at, k) => tl.tween(kinds, k + 1, { at, dur: 0.4, ease: ease.enter }));
  const gateO = tl.channel('gateO', 0);
  tl.tween(gateO, 1, { at: voice.on(9, 'the gate') - 0.1, dur: 0.8, ease: ease.enter });
  const pillsFinal = tl.channel('pillsFinal', 0);
  tl.tween(pillsFinal, 1, { at: voice.on(9, 'cannot carry'), dur: 0.6, ease: ease.enter });

  return {
    tl,
    cam,
    life,
    tapeIn,
    ghostO,
    ghostX,
    print,
    idGlow,
    flightO,
    dialO,
    dialV,
    hexO,
    colonG,
    bodyG,
    gaps,
    rootO,
    lens,
    addrO,
    slot,
    bodyO,
    nlO,
    lenO,
    four,
    divO,
    dataO,
    pillG,
    specialO,
    arcs,
    slot5,
    holeLab,
    promLab,
    r2G,
    parts,
    exO,
    noCode,
    noCodeX,
    plate,
    letter,
    page,
    head,
    pageUp,
    r0Read,
    upO,
    print5,
    fill,
    lateO,
    obj,
    two,
    once,
    print6,
    arc6,
    mentionO,
    kinds,
    gateO,
    pillsFinal,
  };
}
const scene = buildScene();

// --- render ---------------------------------------------------------------------------------------------------------

const cx = (row: number, i: number) => charX(TX, i, FS);

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const t = life * voice.duration;
  const gaps = s.get(S.gaps);
  const slot5 = s.get(S.slot5);
  const print6 = s.get(S.print6);
  const sample = print6 <= 1 ? clamp01(print6 * 4) : clamp01(2 - print6);
  const rowY = (i: number) => {
    let y = ROW0_Y + i * STEP;
    for (let k = 0; k < i; k++) y += gaps[k];
    if (i === R6) y -= STEP * (1 - slot5);
    return y;
  };
  const tapeIn = s.get(S.tapeIn);
  const bottom = rowY(R4) + 44 + STEP * slot5 + STEP * sample;
  const print = s.get(S.print);
  const charsOf = (i: number) => (i <= R4 ? clamp01(print - i) * ROWS[i].text.length : ROWS[i].text.length);
  const idGlow = s.get(S.idGlow);
  const dialV = s.get(S.dialV);
  const dialO = s.get(S.dialO);
  const firstTicks = dialO > 0.5 && dialV < 5 && dialV > 0.01;
  const colonG = s.get(S.colonG);
  const bodyG = s.get(S.bodyG);
  const slot = s.get(S.slot);
  const pillG = s.get(S.pillG);
  const arcs = s.get(S.arcs);
  const r2G = s.get(S.r2G);
  const parts = s.get(S.parts);
  const four = s.get(S.four);
  const head = s.get(S.head);
  const print5 = s.get(S.print5);
  const fill = s.get(S.fill);
  const pageUp = s.get(S.pageUp);
  const page = s.get(S.page);
  const once = s.get(S.once);
  const kinds = s.get(S.kinds);
  const gateO = s.get(S.gateO);
  const pills = 0.55 + 0.45 * Math.max(pillG, s.get(S.pillsFinal));
  const printing = (print > 0 && print < 5) || (print5 > 0 && print5 < 1) || (print6 > 0 && print6 < 1) ? 1 : 0;

  // which rows are glowing now
  const glowOf = (i: number): number => {
    let g = 0;
    if (firstTicks && Math.floor(dialV) === ROWS[i].id) g = 1;
    if (i === R0) g = Math.max(g, s.get(S.rootO), s.get(S.lens) * 0.6, four > 0 ? 0.5 : 0, s.get(S.r0Read));
    if (i === R2) g = Math.max(g, r2G);
    if (i === R3) g = Math.max(g, s.get(S.lenO), s.get(S.letter) > 0.5 && s.get(S.letter) < 1.5 ? s.get(S.plate) : 0);
    if (i === R4) g = Math.max(g, once > 0 && once < 1.4 ? Math.sin(Math.PI * clamp01(once)) : 0, s.get(S.arc6) * 0.6);
    if (i === R5) g = Math.max(g, print5 > 0 && print5 < 1 ? 1 : 0, fill > 0 && fill < 1 ? 0.8 : 0);
    return g;
  };

  const rowsShown = [R2, R0, R1, R3, R4];
  const tapeW = TAPE.x1 - TAPE.x0;

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />

      {/* the paper strip */}
      <g opacity={tapeIn} transform={`translate(0 ${(1 - tapeIn) * 20})`}>
        <ellipse cx={640} cy={(TAPE.top + bottom) / 2} rx={640} ry={(bottom - TAPE.top) * 0.75} fill={`url(#${ID}-gT)`} opacity={0.35} />
        <rect x={TAPE.x0} y={TAPE.top + 8} width={tapeW} height={bottom - TAPE.top} rx={14} fill="#000" opacity={0.4} />
        <rect x={TAPE.x0} y={TAPE.top} width={tapeW} height={bottom - TAPE.top} rx={14} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeOpacity={0.55} strokeWidth={2} />
        {Array.from({ length: Math.floor((bottom - TAPE.top - 20) / 26) }, (_, k) => (
          <g key={k}>
            <circle cx={TAPE.x0 + 16} cy={TAPE.top + 22 + k * 26} r={4.5} fill="#05140e" stroke={C.tapeHi} strokeOpacity={0.25} />
            <circle cx={TAPE.x1 - 16} cy={TAPE.top + 22 + k * 26} r={4.5} fill="#05140e" stroke={C.tapeHi} strokeOpacity={0.25} />
          </g>
        ))}
        <rect x={TAPE.x0 - 14} y={TAPE.top - 22} width={tapeW + 28} height={30} rx={10} fill={`url(#${ID}-steel)`} stroke={C.serverHi} strokeWidth={2} />
        <rect x={TAPE.x0 + 30} y={TAPE.top + 4} width={tapeW - 60} height={4} rx={2} fill={C.tapeHi} opacity={0.3 + 0.7 * printing} />
        <Txt x={TAPE.x1 - 30} y={142} text="SERVER" size={24} weight={800} anchor="end" color={C.serverHi} spacing={2} o={s.get(S.flightO)} />
        <Txt x={TX} y={142} text="Flight" size={36} weight={800} anchor="start" color={C.tapeHi} o={s.get(S.flightO)} />
        <Txt x={TX} y={142} text="response" size={26} weight={600} anchor="start" color={C.muted} o={1 - s.get(S.flightO)} />
      </g>

      {/* line 0: where markup would be */}
      {s.get(S.ghostO) > 0.01 && (
        <g opacity={s.get(S.ghostO)}>
          <Txt x={TX} y={ROW0_Y + 30} text="<html><body><div>…" size={34} mono weight={600} anchor="start" color={C.neutral} />
          <path d={`M${TX - 10} ${ROW0_Y + 18} L${TX - 10 + 400 * s.get(S.ghostX)} ${ROW0_Y + 18}`} stroke={C.errorHi} strokeWidth={6} strokeLinecap="round" />
          <Txt x={TX + 420} y={ROW0_Y + 30} text="no markup" size={30} weight={700} anchor="start" color={C.errorHi} o={s.get(S.ghostX)} />
        </g>
      )}

      {/* references between rows, on the left margin */}
      {REFS.map((r, k) => {
        const u = clamp01(arcs - k);
        if (u <= 0.01) return null;
        const y1 = rowY(r.from) - 9;
        const y2 = rowY(r.to) - 9;
        const bulge = 28 + Math.min(54, Math.abs(y2 - y1) * 0.22) + k * 6;
        const x = TX - 10;
        const late = r.to === R5;
        return (
          <g key={k}>
            <path
              d={`M${x} ${y1} C${x - bulge} ${y1} ${x - bulge} ${y2} ${x - 4} ${y2}`}
              fill="none"
              stroke={C.markerHi}
              strokeWidth={3}
              strokeDasharray={late ? '6 6' : `${u} 1`}
              pathLength={late ? undefined : 1}
              opacity={late ? u : 0.9}
            />
            {u > 0.9 && <path d={`M${x - 12} ${y2 - 6} L${x - 2} ${y2} L${x - 12} ${y2 + 6}`} fill="none" stroke={C.markerHi} strokeWidth={3} strokeLinejoin="round" />}
          </g>
        );
      })}
      {s.get(S.arc6) > 0.01 && (
        <path
          d={`M${TX - 10} ${rowY(R6) - 9} C${TX - 70} ${rowY(R6) - 9} ${TX - 70} ${rowY(R4) - 9} ${TX - 4} ${rowY(R4) - 9}`}
          fill="none"
          stroke={C.markerHi}
          strokeWidth={3}
          pathLength={1}
          strokeDasharray={`${s.get(S.arc6)} 1`}
        />
      )}

      {/* the rows */}
      {rowsShown.map((i) => {
        const y = rowY(i);
        const g = glowOf(i);
        const n = charsOf(i);
        if (n <= 0) return null;
        const text = ROWS[i].text;
        return (
          <g key={i}>
            {g > 0.01 && <rect x={TX - 14} y={y - 34} width={monoW(text.length, FS) + 28 + (i === R0 ? SLOT_W * slot : 0)} height={46} rx={10} fill={C.tapeHi} opacity={0.14 * g} />}
            {i === R0 ? (
              <>
                <FlightText x={TX} y={y} text="0:" size={FS} chars={n} />
                <FlightText x={TX + monoW(2, FS) + SLOT_W * slot} y={y} text={R0_BODY} size={FS} chars={n - 2} withId={false} pills={pills} color={bodyG > 0.1 ? '#ffffff' : '#dfe9e4'} />
              </>
            ) : (
              <FlightText x={TX} y={y} text={text} size={FS} chars={n} pills={pills} color={bodyG > 0.1 ? '#ffffff' : '#dfe9e4'} />
            )}
            {/* glowing ids and colons */}
            {idGlow > 0.01 && <rect x={TX - 6} y={y - 30} width={monoW(1, FS) + 12} height={40} rx={8} fill="none" stroke={C.tapeHi} strokeWidth={3} opacity={idGlow} />}
            {colonG > 0.01 && <rect x={cx(i, 1) - 3} y={y - 30} width={monoW(1, FS) + 6} height={40} rx={6} fill={C.markerHi} opacity={0.35 * colonG} />}
          </g>
        );
      })}

      {/* the late row 5, and the example row 6 */}
      {slot5 > 0.01 && (
        <g opacity={slot5}>
          {print5 <= 0.01 ? (
            <>
              <Txt x={TX} y={rowY(R5)} text="5:" size={FS} mono weight={800} anchor="start" color={C.tapeHi} />
              <rect x={TX + monoW(2.4, FS)} y={rowY(R5) - 30} width={150} height={40} rx={8} fill="none" stroke={C.markerHi} strokeWidth={2.5} strokeDasharray="8 7" />
            </>
          ) : (
            <>
              {glowOf(R5) > 0.01 && <rect x={TX - 14} y={rowY(R5) - 34} width={monoW(4, FS) + 28} height={46} rx={10} fill={C.tapeHi} opacity={0.2 * glowOf(R5)} />}
              <FlightText x={TX} y={rowY(R5)} text={ROWS[R5].text} size={FS} chars={2 + print5 * 2} />
            </>
          )}
        </g>
      )}
      {sample > 0.01 && (
        <g opacity={sample}>
          <FlightText x={TX} y={rowY(R6)} text={ROWS[R6].text} size={FS} chars={print6 <= 1 ? print6 * ROWS[R6].text.length : 99} pills={1} />
        </g>
      )}

      {/* line 1: the counter of ids */}
      {dialO > 0.01 && <Dial v={dialV} o={dialO} hexO={s.get(S.hexO)} />}
      <Txt x={TX + monoW(1, FS) / 2} y={rowY(R0) + 52} text="row 0 = the root" size={28} weight={700} anchor="start" color={C.tapeHi} o={s.get(S.rootO)} />

      {/* line 2: the lens */}
      {s.get(S.lens) > 0.01 && (
        <g opacity={clamp01(s.get(S.lens) * 2)}>
          <circle cx={lerp(560, TX + 22, s.get(S.lens))} cy={rowY(R0) - 10} r={40} fill="#ffffff" fillOpacity={0.05} stroke={TEXT} strokeWidth={4} />
          <path d={`M${lerp(560, TX + 22, s.get(S.lens)) - 38} ${rowY(R0) + 4} l-36 14`} stroke={TEXT} strokeWidth={9} strokeLinecap="round" />
        </g>
      )}
      <Txt x={TX + 16} y={rowY(R0) + 50} text="address" size={26} weight={700} color={C.tapeHi} o={s.get(S.addrO)} anchor="end" />
      {slot > 0.01 && (
        <g opacity={slot}>
          <rect x={TX + monoW(2, FS) + 4} y={rowY(R0) - 30} width={SLOT_W - 8} height={40} rx={7} fill="none" stroke={C.markerHi} strokeWidth={2.5} strokeDasharray="6 5" />
          <Txt x={TX + monoW(2, FS) + 6} y={rowY(R0) + 50} text="tag (optional)" size={26} weight={700} anchor="start" color={C.markerHi} />
        </g>
      )}
      {s.get(S.bodyO) > 0.01 && (
        <g opacity={s.get(S.bodyO)}>
          <path
            d={`M${TX + monoW(2, FS) + SLOT_W * slot} ${rowY(R0) + 14} v8 H${TX + monoW(ROWS[R0].text.length, FS) + SLOT_W * slot} v-8`}
            fill="none"
            stroke={TEXT}
            strokeWidth={2.5}
            pathLength={1}
            strokeDasharray={`${s.get(S.bodyO)} 1`}
          />
          <Txt x={TX + monoW(30, FS)} y={rowY(R0) + 50} text="body" size={26} weight={700} />
        </g>
      )}
      {s.get(S.nlO) > 0.01 && (
        <g opacity={s.get(S.nlO)}>
          <Txt x={TX + monoW(ROWS[R0].text.length, FS) + SLOT_W * slot + 8} y={rowY(R0)} text="↵" size={32} weight={800} anchor="start" color={C.markerHi} />
          <Txt x={TX + monoW(ROWS[R0].text.length, FS) + SLOT_W * slot - 10} y={rowY(R0) + 50} text="newline" size={26} weight={700} anchor="end" color={C.markerHi} />
        </g>
      )}
      {s.get(S.lenO) > 0.01 && (
        <g opacity={s.get(S.lenO)}>
          <rect x={cx(R3, 2) - 4} y={rowY(R3) - 30} width={monoW(3, FS) + 8} height={40} rx={8} fill="none" stroke={C.markerHi} strokeWidth={2.5} />
          <Txt x={cx(R3, 2)} y={rowY(R3) + 46} text="example: T11 = 17 bytes, in hex" size={26} weight={700} anchor="start" color={C.markerHi} />
        </g>
      )}

      {/* line 3: an array of four */}
      {four > 0.01 && (
        <g>
          {PARTS4.map((p, k) => {
            const u = clamp01(four - k - 0.6 + 1) * (k === 0 ? 1 : 1);
            const v = clamp01(four - (k + 1));
            const x0 = cx(R0, p.at) - 4;
            const w = monoW(p.s.length, FS) + 8;
            return (
              <g key={k}>
                <rect x={x0} y={rowY(R0) - 31} width={w} height={42} rx={8} fill="none" stroke={TEXT} strokeWidth={2.5} opacity={clamp01(four * 2) * (0.5 + 0.5 * v)} />
                <Txt x={x0 + Math.min(w, 120) / 2} y={rowY(R0) + 50} text={p.label} size={26} weight={700} color={k === 0 ? C.markerHi : TEXT} o={v} />
                {void u}
              </g>
            );
          })}
        </g>
      )}
      {s.get(S.divO) > 0.01 && (
        <g opacity={clamp01(s.get(S.divO) * 2)}>
          <Txt x={1040} y={rowY(R1) + 30} text="<div>" size={40} mono weight={700} color={TEXT} />
          <path
            d={`M1040 ${rowY(R1) - 8} V${rowY(R0) + 22}`}
            fill="none"
            stroke={TEXT}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={`${s.get(S.divO)} 1`}
          />
          {s.get(S.divO) > 0.95 && <path d={`M1030 ${rowY(R0) + 34} L1040 ${rowY(R0) + 20} L1050 ${rowY(R0) + 34}`} fill="none" stroke={TEXT} strokeWidth={3} />}
          <Txt x={1040} y={rowY(R1) + 70} text="spelled as data" size={28} weight={700} color={C.tapeHi} o={s.get(S.dataO)} />
        </g>
      )}

      {/* line 4: what the markers mean */}
      <g>
        <Pill x={880} y={rowY(R1) + 4} text="$L2" size={28} o={s.get(S.holeLab)} />
        <Txt x={960} y={rowY(R1) + 4} text="= hole, row 2" size={28} weight={700} anchor="start" o={s.get(S.holeLab)} />
        <Pill x={880} y={rowY(R1) + 58} text="$@5" size={28} o={s.get(S.promLab)} />
        <Txt x={960} y={rowY(R1) + 58} text="= promise, row 5" size={28} weight={700} anchor="start" o={s.get(S.promLab)} />
        <Pill x={880} y={rowY(R1) + 112} text="$$" size={28} o={s.get(S.specialO)} />
        <Txt x={940} y={rowY(R1) + 112} text="= a real $ string" size={28} weight={700} anchor="start" o={s.get(S.specialO)} />
      </g>

      {/* line 5: the parts of the import row */}
      {PARTS3.map((p, k) => {
        const u = clamp01(parts - k);
        if (u <= 0.01) return null;
        const x0 = cx(R2, p.at) - 6;
        const w = monoW(p.s.length, FS) + 12;
        return (
          <g key={k} opacity={u}>
            <rect x={x0} y={rowY(R2) - 33} width={w} height={46} rx={12} fill="none" stroke={C.browserHi} strokeWidth={3} />
            <Txt x={x0 + w / 2} y={rowY(R2) + 50} text={p.label} size={26} weight={700} color={C.browserHi} />
          </g>
        );
      })}
      <Txt x={640} y={142} text="file names: an example" size={22} weight={600} color={C.muted} o={s.get(S.exO)} />
      {s.get(S.noCode) > 0.01 && (
        <g opacity={s.get(S.noCode)}>
          <CodeIcon x={1060} y={rowY(R3) + 10} s={1.1} color={C.neutral} />
          <Cross x={1060} y={rowY(R3) + 10} r={46} u={s.get(S.noCodeX)} />
          <Txt x={1060} y={rowY(R3) + 92} text="no code" size={26} weight={700} color={C.errorHi} o={s.get(S.noCodeX)} />
        </g>
      )}

      {/* line 6: the letter plate */}
      {s.get(S.plate) > 0.01 && <LetterPlate x={1010} y={rowY(R3) + 20} u={s.get(S.letter)} o={s.get(S.plate)} />}

      {/* line 7: the browser page standing up while rows still arrive */}
      {head > 0.01 && head < 7 && (
        <g opacity={clamp01(head) * clamp01(7 - head)}>
          {(() => {
            const at = head <= 1 ? R2 : head <= 2 ? lerp(R2, R0, head - 1) : lerp(R0, R5, (head - 2) / 4);
            const y = lerp(rowY(Math.floor(at)), rowY(Math.min(R5, Math.ceil(at))), at - Math.floor(at)) - 10;
            return <path d={`M${TAPE.x1 - 6} ${y} l-26 -16 v32 Z`} fill={C.browserHi} />;
          })()}
        </g>
      )}
      {page > 0.01 && <PageWindow o={page} up={pageUp} fill={fill} upO={s.get(S.upO)} lateO={s.get(S.lateO)} />}
      {fill > 0.01 && fill < 0.75 && (
        <Txt
          x={lerp(cx(R5, 2) + 20, PAGE.x - 150 + PAGE.holeDx + 40, seg(fill, 0, 0.75))}
          y={lerp(rowY(R5), PAGE.y0 + 139, seg(fill, 0, 0.75)) - Math.sin(Math.PI * seg(fill, 0, 0.75)) * 60}
          text="42"
          size={30}
          mono
          weight={800}
          color={C.tapeHi}
        />
      )}

      {/* line 8: one object, two places, one row */}
      {s.get(S.obj) > 0.01 && (
        <g opacity={s.get(S.obj) * (1 - seg(once, 0.6, 1))}>
          {(() => {
            const ox = lerp(1010, cx(R4, 2) + 120, seg(once, 0, 1));
            const oy = lerp(rowY(R1) + 40, rowY(R4) - 10, seg(once, 0, 1));
            const sc = lerp(1, 0.6, seg(once, 0, 1));
            return (
              <g transform={`translate(${ox} ${oy}) scale(${sc})`}>
                <rect x={-150} y={-46} width={300} height={92} rx={16} fill="#1a2230" stroke={TEXT} strokeWidth={2.5} />
                <Txt x={0} y={12} text={'{"user":"seb"}'} size={30} mono weight={700} />
              </g>
            );
          })()}
          {s.get(S.two) > 0.01 && (
            <g opacity={1 - seg(once, 0, 0.3)}>
              {[-1, 1].map((side) => (
                <path
                  key={side}
                  d={`M${1010 + side * 80} ${rowY(R1) + 86} q ${side * 20} 60 ${side * 70} 70`}
                  fill="none"
                  stroke={TEXT}
                  strokeWidth={3}
                  pathLength={1}
                  strokeDasharray={`${s.get(S.two)} 1`}
                />
              ))}
              <Txt x={1010} y={rowY(R1) + 196} text="used in two places" size={26} weight={700} o={s.get(S.two)} />
            </g>
          )}
          <Txt x={1010} y={rowY(R1) - 22} text="made-up name" size={22} weight={600} color={C.muted} o={1 - seg(once, 0, 0.5)} />
        </g>
      )}
      <Txt x={cx(R4, 16) + 30} y={rowY(R4)} text="crosses once" size={26} weight={700} anchor="start" color={C.tapeHi} o={once > 0.5 ? s.get(S.obj) : 0} />
      <Txt x={cx(R6, ROWS[R6].text.length) + 28} y={rowY(R6)} text={'every other mention: "$4"'} size={26} weight={700} anchor="start" color={C.markerHi} o={s.get(S.mentionO)} />
      <Txt x={cx(R6, ROWS[R6].text.length) + 28} y={rowY(R6) + 34} text="made-up name" size={22} weight={600} anchor="start" color={C.muted} o={s.get(S.mentionO)} />

      {/* line 9: what the tape carries, and the gate at its end */}
      {KINDS.map((k, i) => (
        <Txt key={k} x={900} y={rowY(R1) + 34 + i * 34} text={k} size={28} weight={700} anchor="start" color={i === 3 ? C.errorHi : i === 2 ? C.markerHi : TEXT} o={clamp01(kinds - i)} />
      ))}
      {gateO > 0.01 && (
        <g opacity={gateO}>
          <Arch id={ID} x={1118} y={bottom - 4} w={140} h={190} state={0} color={C.serverHi} />
          <rect x={1118 - 36} y={bottom - 120} width={72} height={116} rx={6} fill={C.serverHi} opacity={0.22} />
          <path d={`M${1118 - 36} ${bottom - 62} h72`} stroke={C.serverHi} strokeWidth={3} />
          <Txt x={1118} y={bottom - 210} text="the gate" size={28} weight={800} color={C.serverHi} />
        </g>
      )}
      {void t}
    </Camera>
  );
}

const HEX_STRIP = ['9', 'a', 'b', '…', 'f', '10'];
/** The server's id counter: a drum that rolls to the next free id. */
function Dial({ v, o, hexO }: { v: number; o: number; hexO: number }) {
  const n = Math.floor(v);
  const roll = clamp01((v - n - 0.55) / 0.45);
  const x = 1040;
  const y = 390;
  return (
    <g opacity={o}>
      <Txt x={x} y={y - 92} text="next id" size={28} weight={700} color={C.tapeHi} />
      <rect x={x - 95} y={y - 66} width={190} height={130} rx={18} fill="#08160f" stroke={C.tapeHi} strokeWidth={3} />
      <clipPath id={`${ID}-dial`}>
        <rect x={x - 90} y={y - 61} width={180} height={120} rx={14} />
      </clipPath>
      <g clipPath={`url(#${ID}-dial)`}>
        <text x={x} y={y + 34 - roll * 30} opacity={1 - roll} textAnchor="middle" fontSize={100} fontWeight={800} style={{ fontFamily: FONT.mono }} fill="#ffffff">
          {n.toString(16)}
        </text>
        {roll > 0.01 && (
          <text x={x} y={y + 64 - roll * 30} opacity={roll} textAnchor="middle" fontSize={100} fontWeight={800} style={{ fontFamily: FONT.mono }} fill="#ffffff">
            {(n + 1).toString(16)}
          </text>
        )}
      </g>
      <g opacity={hexO}>
        {HEX_STRIP.map((h, k) => (
          <Txt key={k} x={x - 125 + k * 50} y={y + 108} text={h} size={28} mono weight={700} color={h === '10' ? C.tapeHi : TEXT} />
        ))}
        <Txt x={x} y={y + 146} text="how ids go on, in hex" size={24} weight={700} color={C.muted} />
      </g>
    </g>
  );
}

function LetterPlate({ x, y, u, o }: { x: number; y: number; u: number; o: number }) {
  const k = Math.max(0, Math.min(LETTERS.length - 1, Math.round(u) - 1));
  const f = u - Math.floor(u);
  const flip = u > 0.5 ? 1 - Math.abs(Math.cos(Math.PI * Math.min(1, f < 0.5 ? 0 : 1))) : 0;
  const L = LETTERS[k];
  const show = u >= 0.6;
  void flip;
  return (
    <g opacity={o}>
      <rect x={x - 150} y={y - 110} width={300} height={250} rx={22} fill="#0c1a14" stroke={L.col} strokeWidth={3} opacity={show ? 1 : 0.6} />
      {show && (
        <>
          <text x={x} y={y + 6} textAnchor="middle" fontSize={110} fontWeight={800} style={{ fontFamily: FONT.mono }} fill={L.col}>
            {L.big}
          </text>
          <Txt x={x} y={y + 56} text={L.label} size={24} weight={700} color={L.col} />
          <Txt x={x} y={y + 104} text={L.sample} size={24} mono weight={600} color={C.muted} />
        </>
      )}
    </g>
  );
}

function PageWindow({ o, up, fill, upO, lateO }: { o: number; up: number; fill: number; upO: number; lateO: number }) {
  const x = PAGE.x;
  const w = 300;
  const h = 226;
  const x0 = x - w / 2;
  const y0 = PAGE.y0;
  const sc = 0.92 + 0.08 * clamp01(up);
  return (
    <g opacity={o}>
      <rect x={x0} y={y0} width={w} height={h} rx={18} fill="#1d150d" stroke={C.browserHi} strokeWidth={2.5} />
      <path d={`M${x0} ${y0 + 40} H${x0 + w}`} stroke={C.browserHi} strokeOpacity={0.5} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x0 + 20 + i * 17} cy={y0 + 20} r={5} fill={C.browserHi} opacity={0.6} />
      ))}
      <Txt x={x0 + w - 16} y={y0 + 29} text="browser" size={22} weight={700} anchor="end" color={C.browserHi} />
      {up > 0.01 ? (
        <g opacity={clamp01(up)} transform={`translate(${x} ${y0 + 120}) scale(${sc}) translate(${-x} ${-(y0 + 120)})`}>
          <Txt x={x0 + 22} y={y0 + 80} text="<div>" size={24} mono weight={700} anchor="start" color={C.muted} />
          <rect x={x0 + 22} y={y0 + 100} width={w - 44} height={56} rx={10} fill="none" stroke={C.markerHi} strokeWidth={2.5} strokeDasharray="8 6" />
          <Pill x={x0 + 40} y={y0 + 138} text="$L2" size={26} />
          {fill < 0.95 ? <Pill x={x0 + 150} y={y0 + 138} text="$@5" size={26} o={1 - fill} /> : null}
          <Txt x={x0 + PAGE.holeDx} y={y0 + 139} text="n = 42" size={26} mono weight={800} anchor="start" color={C.tapeHi} o={seg(fill, 0.7, 1)} />
        </g>
      ) : (
        <Txt x={x} y={y0 + 130} text="waiting…" size={26} weight={600} color={C.muted} />
      )}
      <Txt x={x} y={y0 + 200} text="page is up" size={28} weight={800} color={C.browserHi} o={upO * (1 - lateO)} />
      <Txt x={x} y={y0 + 200} text="row 5 arrives late" size={28} weight={800} color={C.tapeHi} o={lateO} />
    </g>
  );
}

export const vizScene = () => scene;
