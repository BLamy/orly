// The Masked Mechanism, chapter 1: one 5×5 table of thick tiles; each cell keeps its value, its column badge and its place.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  C, COL, MONO, CastDefs, Check, Cross, Label, Pool, Strip, Tile, Arrow, bump, clamp, lerp, mix, smooth, stag, tokenHeights,
} from './cast';
import type { ColName } from './cast';

const voice = voiceTrack(recording);
const ID = 'limix-2-contextual-mechanism-1';

// ───────────── the example table (made-up values, from the plan) ─────────────
const COLS: ColName[] = ['age', 'income', 'city', 'balance', 'visits'];
const ROWS = [
  ['34', '52k', 'Oslo', '1.2k', '3'],
  ['41', '38k', 'Rome', '0.4k', '7'],
  ['29', '61k', 'Oslo', '2.8k', '2'],
  ['55', '47k', 'Lima', '0.9k', '5'],
  ['23', '29k', 'Rome', '0.1k', '9'],
];
const TW = 150;
const TH = 64;
const GX = 18;
const GY = 22;
const W = 5 * TW + 4 * GX;
const H = 5 * TH + 4 * GY;

const H256 = tokenHeights(256, 7);
const H64 = tokenHeights(64, 31);

// workspace on the right while the table sits small on the left
const SRC = { x: 668, y: 262, w: 92, h: 56 }; // the 52k source tile beside its strip
const S256 = { x: 782, y: 290, w: 448, h: 92 };
const S64 = { x: 782, y: 402, w: 112, h: 40 };
const TOKEN = { x: 880, y: 444, w: 120, h: 84 };

interface Tab { x: number; y: number; s: number }

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const tab = tl.channel<Tab>('tab', { x: 640, y: 320, s: 1 });
  const appear = tl.channel('appear', 0);
  const depth = tl.channel('depth', 0);
  const example = tl.channel('example', 0);
  const lift = tl.channel('lift', 0);
  const qValue = tl.channel('qValue', 0);
  const qCol = tl.channel('qCol', 0);
  const squash = tl.channel('squash', 0);
  const vecLbl = tl.channel('vecLbl', 0);
  const cellGlow = tl.channel('cellGlow', 0);
  const cellLbl = tl.channel('cellLbl', 0);
  const focus = tl.channel('focus', 0);
  const fly = tl.channel('fly', 0);
  const strip = tl.channel('strip', 0);
  const n256 = tl.channel('n256', 0);
  const wsOut = tl.channel('wsOut', 0);
  const blankA = tl.channel('blankA', 0);
  const blankB = tl.channel('blankB', 0);
  const token = tl.channel('token', 0);
  const links = tl.channel('links', 0);
  const noName = tl.channel('noName', 0);
  const noNameB = tl.channel('noNameB', 0);
  const unknownLbl = tl.channel('unknownLbl', 0);
  const blankLbl = tl.channel('blankLbl', 0);
  const badgeLbl = tl.channel('badgeLbl', 0);
  const code64 = tl.channel('code64', 0);
  const quarter = tl.channel('quarter', 0);
  const project = tl.channel('project', 0);
  const plus = tl.channel('plus', 0);
  const merge = tl.channel('merge', 0);
  const land = tl.channel('land', 0);
  const placeLbl = tl.channel('placeLbl', 0);
  const neigh = tl.channel('neigh', 0);
  const swap = tl.channel('swap', 0);
  const travelLbl = tl.channel('travelLbl', 0);
  const rowSweep = tl.channel('rowSweep', 0);
  const colSweep = tl.channel('colSweep', 0);
  const axisLbl = tl.channel('axisLbl', 0);
  const valPulse = tl.channel('valPulse', 0);
  const badgePulse = tl.channel('badgePulse', 0);
  const route = tl.channel('route', 0);
  const finalLbl = tl.channel('finalLbl', 0);

  tl.tween(life, D * 0.32, { at: 0, dur: D, ease: ease.linear });

  // 0 — the table looks flat; one tile lifts and asks two questions
  tl.tween(appear, 1, { at: 0, dur: 0.9, ease: ease.enter });
  tl.tween(example, 1, { at: 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(depth, 1, { at: voice.on(0, 'but'), dur: 0.9, ease: ease.move });
  tl.tween(tab, { x: 770, y: 320, s: 1 }, { at: voice.on(0, 'every'), dur: 1.0, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(0, 'cell'), dur: 1.1, ease: ease.move });
  tl.tween(qValue, 1, { at: voice.on(0, 'what'), dur: 0.5, ease: ease.enter });
  tl.tween(qCol, 1, { at: voice.on(0, 'which'), dur: 0.5, ease: ease.enter });
  const e0 = voice.end(0);
  tl.tween(qValue, 0, { at: e0 + 0.15, dur: 0.4 });
  tl.tween(qCol, 0, { at: e0 + 0.15, dur: 0.4 });
  tl.tween(lift, 0, { at: e0 + 0.35, dur: 0.9, ease: ease.move });
  tl.tween(tab, { x: 640, y: 320, s: 1 }, { at: e0 + 0.4, dur: 1.0, ease: ease.move });

  // 1 — row 2 is crushed into one vector, refuses, every cell glows
  tl.tween(squash, 1, { at: voice.on(1, 'compress'), dur: 1.0, ease: ease.move });
  tl.tween(vecLbl, 1, { at: voice.on(1, 'compress') + 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(squash, 0, { at: voice.on(1, 'refuses'), dur: 0.7, ease: ease.pop });
  tl.tween(vecLbl, 0, { at: voice.on(1, 'refuses'), dur: 0.35 });
  tl.tween(cellGlow, 1, { at: voice.on(1, 'one'), dur: 1.1, ease: ease.linear });
  tl.tween(cellLbl, 1, { at: voice.on(1, 'one'), dur: 0.5, ease: ease.enter });
  const e1 = voice.end(1);
  tl.tween(cellLbl, 0, { at: e1 + 0.3, dur: 0.5 });
  tl.tween(cellGlow, 0, { at: e1 + 0.3, dur: 0.8 });

  // 2 — the table steps aside; the 52k tile unfolds into 256 numbers
  const a2 = voice.at(2);
  tl.tween(tab, { x: 340, y: 370, s: 0.7 }, { at: a2 - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(focus, 1, { at: a2 - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(2, 'maps') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(strip, 1, { at: voice.on(2, 'maps') + 0.5, dur: 1.6, ease: ease.draw });
  tl.tween(n256, 1, { at: voice.on(2, 'two-hundred-fifty-six-dimensional'), dur: 0.5, ease: ease.enter });

  // 3 — two values vanish into one shared blank; the blanks have no column name
  tl.tween(blankA, 1, { at: voice.on(3, 'vanish'), dur: 0.8, ease: ease.move });
  tl.tween(blankB, 1, { at: voice.on(3, 'one'), dur: 0.6, ease: ease.move });
  tl.tween(token, 1, { at: voice.on(3, 'shared'), dur: 0.6, ease: ease.pop });
  tl.tween(links, 1, { at: voice.on(3, 'shared'), dur: 0.8, ease: ease.draw });
  tl.tween(noName, 1, { at: voice.on(3, 'carries'), dur: 0.6, ease: ease.move });
  tl.tween(noNameB, 1, { at: voice.on(3, 'carries'), dur: 0.6, ease: ease.move });
  tl.tween(unknownLbl, 1, { at: voice.on(3, 'carries'), dur: 0.5, ease: ease.enter });
  const e3 = voice.end(3);
  tl.tween(links, 0, { at: e3 + 0.3, dur: 0.6 });
  tl.tween(blankB, 0, { at: e3 + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(noNameB, 0, { at: e3 + 0.4, dur: 0.7 });
  tl.tween(unknownLbl, 0, { at: e3 + 0.3, dur: 0.4 });
  tl.tween(blankLbl, 1, { at: e3 + 0.3, dur: 0.4 });

  // 4 — a compact column code: a quarter of the token, projected up to full width
  tl.tween(badgeLbl, 1, { at: voice.on(4, 'discriminative'), dur: 0.6, ease: ease.enter });
  tl.tween(code64, 1, { at: voice.on(4, 'compact'), dur: 0.8, ease: ease.draw });
  tl.tween(quarter, 1, { at: voice.on(4, 'quarter') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(quarter, 0, { at: voice.on(4, 'projected'), dur: 0.4 });
  tl.tween(project, 1, { at: voice.on(4, 'projected'), dur: 1.1, ease: ease.move });

  // 5 — blank + column code slide together, and the cell drops into its place
  const a5 = voice.at(5);
  tl.tween(wsOut, 1, { at: a5, dur: 0.6 });
  tl.tween(badgeLbl, 0, { at: a5, dur: 0.4 });
  tl.tween(plus, 1, { at: voice.on(5, 'plus'), dur: 0.4, ease: ease.pop });
  tl.tween(merge, 1, { at: voice.on(5, 'column'), dur: 1.1, ease: ease.move });
  tl.tween(plus, 0, { at: voice.on(5, 'column') + 0.6, dur: 0.4 });
  const landAt = voice.on(5, 'place') - 0.4;
  tl.tween(land, 1, { at: landAt, dur: 1.0, ease: ease.move });
  tl.set(noName, 0, landAt + 1.0);
  tl.tween(placeLbl, 1, { at: voice.on(5, 'place'), dur: 0.5, ease: ease.enter });
  const e5 = voice.end(5);
  tl.tween(placeLbl, 0, { at: e5 + 0.2, dur: 0.4 });

  tl.tween(focus, 0, { at: e5 + 0.25, dur: 1.0 });
  // 6 — back to the whole table; neighbours mean nothing; income and balance swap with their badges
  tl.tween(tab, { x: 640, y: 320, s: 1 }, { at: e5 + 0.25, dur: 1.3, ease: ease.move });
  tl.tween(neigh, 1, { at: voice.on(6, 'neighboring'), dur: 0.6, ease: ease.enter });
  tl.tween(neigh, 2, { at: voice.on(6, 'neighbors'), dur: 0.7, ease: ease.move });
  tl.tween(swap, 1, { at: voice.on(6, 'permute'), dur: 1.9, ease: ease.move });
  tl.tween(travelLbl, 1, { at: voice.on(6, 'identity'), dur: 0.5, ease: ease.enter });
  tl.tween(travelLbl, 0, { at: voice.end(6) + 0.3, dur: 0.4 });

  // 7 — a band across a row, a band down a column; nothing is crushed
  tl.tween(rowSweep, 1, { at: voice.on(7, 'within'), dur: 1.3, ease: ease.linear });
  tl.tween(axisLbl, 1, { at: voice.on(7, 'within'), dur: 0.5, ease: ease.enter });
  tl.tween(colSweep, 1, { at: voice.on(7, 'down'), dur: 1.3, ease: ease.linear });
  tl.tween(axisLbl, 2, { at: voice.on(7, 'down'), dur: 0.5, ease: ease.enter });
  const e7 = voice.end(7);
  tl.tween(rowSweep, 2, { at: e7 + 0.2, dur: 0.6 });
  tl.tween(colSweep, 2, { at: e7 + 0.2, dur: 0.6 });
  tl.tween(axisLbl, 3, { at: e7 + 0.2, dur: 0.5 });

  // 8 — value, column, route into context
  tl.tween(tab, { x: 640, y: 296, s: 0.9 }, { at: voice.at(8), dur: 1.0, ease: ease.move });
  tl.tween(finalLbl, 1, { at: voice.on(8, 'every'), dur: 0.5, ease: ease.enter });
  tl.tween(valPulse, 1, { at: voice.on(8, 'value'), dur: 1.0, ease: ease.linear });
  tl.tween(badgePulse, 1, { at: voice.on(8, 'column'), dur: 1.0, ease: ease.linear });
  tl.tween(route, 1, { at: voice.on(8, 'route') - 0.1, dur: 0.8, ease: ease.draw });

  return {
    tl, cam, life, tab, appear, depth, example, lift, qValue, qCol, squash, vecLbl, cellGlow, cellLbl, focus, fly, strip,
    n256, wsOut, blankLbl, blankA, blankB, token, links, noName, noNameB, unknownLbl, badgeLbl, code64, quarter, project, plus,
    merge, land, placeLbl, neigh, swap, travelLbl, rowSweep, colSweep, axisLbl, valPulse, badgePulse, route, finalLbl,
  };
}
const scene = buildScene();

/** Where a cell sits, given the table's centre and scale and how far income and balance have swapped. */
function cellBox(r: number, c: number, t: Tab, sw: number) {
  const w = TW * t.s;
  const h = TH * t.s;
  let slot = c;
  let dy = 0;
  if (c === 1) { slot = lerp(1, 3, sw); dy = -58 * bump(sw); }
  if (c === 3) { slot = lerp(3, 1, sw); dy = 58 * bump(sw); }
  const x = t.x - (W * t.s) / 2 + slot * (TW + GX) * t.s;
  const y = t.y - (H * t.s) / 2 + r * (TH + GY) * t.s + dy * t.s;
  return { x, y, w, h };
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(ch: ChannelRef<T>): T => s.get(ch);
  const life = g(scene.life);
  const t = g(scene.tab);
  const appear = g(scene.appear);
  const depth = g(scene.depth);
  const lift = g(scene.lift);
  const squash = g(scene.squash);
  const cellGlow = g(scene.cellGlow);
  const focus = g(scene.focus);
  const fly = g(scene.fly);
  const stripP = g(scene.strip);
  const wsOut = g(scene.wsOut);
  const blankA = g(scene.blankA);
  const blankB = g(scene.blankB);
  const token = g(scene.token);
  const links = g(scene.links);
  const noName = g(scene.noName);
  const noNameB = g(scene.noNameB);
  const code64 = g(scene.code64);
  const quarter = g(scene.quarter);
  const project = g(scene.project);
  const plus = g(scene.plus);
  const merge = g(scene.merge);
  const land = g(scene.land);
  const neigh = g(scene.neigh);
  const sw = g(scene.swap);
  const rowSweep = g(scene.rowSweep);
  const colSweep = g(scene.colSweep);
  const axisLbl = g(scene.axisLbl);
  const valPulse = g(scene.valPulse);
  const badgePulse = g(scene.badgePulse);
  const route = g(scene.route);

  const valueFont = Math.max(21, 34 * t.s);
  const headFont = Math.max(22, 26 * t.s);
  const phase2 = s.t < voice.at(3);
  const band = ((life * 0.55) % 2.4) - 0.7; // the sheen's position, slowly crossing the table

  const top = cellBox(0, 0, t, 0).y;
  const tableLeft = t.x - (W * t.s) / 2;
  const tableRight = t.x + (W * t.s) / 2;
  const tableBottom = cellBox(4, 0, t, 0).y + TH * t.s;

  // row 2 (index 1) squashed into one bar
  const barW = 330;
  const barX0 = 640 - 90 - barW / 2;

  const tiles: JSX.Element[] = [];
  const rowText: { x: number; y: number; v: string; o: number; amber?: boolean }[][] = [[], [], [], [], []];
  const routes: JSX.Element[] = [];
  for (let c = 0; c < 5; c++) {
    for (let r = 0; r < 5; r++) {
      let { x, y, w, h } = cellBox(r, c, t, sw);
      const i = r * 5 + c;
      const a = stag(appear, r + c, 9, 3);
      if (r === 1 && squash > 0) {
        const tx = barX0 + c * (barW / 5);
        x = lerp(x, tx, squash);
        w = lerp(w, barW / 5, squash);
      }
      if (r === 0 && c === 0 && lift > 0.01) {
        // the lifted tile is drawn on its own; leave a dashed ghost in its slot
        tiles.push(
          <rect key={`ghost`} x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={C.dim} strokeDasharray="6 6" strokeWidth={2} opacity={0.5 * smooth(clamp(lift * 3))} />,
        );
        if (lift > 0.02) continue;
      }
      const u = (c / 4) * 0.6 + (r / 4) * 0.4;
      const sheen = Math.max(0, 1 - Math.abs(u - band) * 3.5);
      let dim = 0;
      const keep = phase2 ? r === 0 && c === 1 : (r === 1 && c === 1) || (r === 3 && c === 4);
      if (focus > 0 && !keep) dim = focus * 0.75;
      // the hidden cells
      let blank = 0;
      let hue: string = COL[COLS[c]];
      let badge: string | undefined;
      let badgeSize: number | undefined;
      if (r === 1 && c === 1) {
        blank = blankA;
        hue = mix(COL.income, C.grey, noName);
        if (noName > 0.5) { badge = '?'; badgeSize = 18; }
      }
      if (r === 3 && c === 4) {
        blank = blankB;
        hue = mix(COL.visits, C.grey, noNameB);
        if (noNameB > 0.5) { badge = '?'; badgeSize = 18; }
      }
      // the merged blank is still flying to this slot: show the slot as it was
      let glow = stag(cellGlow, i, 25, 6) * (cellGlow < 1 ? 1 : 1);
      let glowColor: string = C.red;
      const rs = rowSweep <= 1 ? bump(clamp(rowSweep * 1.6 - c * 0.15)) * (r === 2 ? 1 : 0) : 0;
      const rowHold = r === 2 ? (rowSweep <= 1 ? clamp(rowSweep * 1.6 - c * 0.15) : 2 - rowSweep) : 0;
      const colHold = c === 2 ? (colSweep <= 1 ? clamp(colSweep * 1.6 - r * 0.15) : 2 - colSweep) : 0;
      if (rowHold > 0 || colHold > 0) { glow = Math.max(glow, rowHold, colHold); glowColor = C.ink; }
      const vp = bump(clamp(valPulse * 1.8 - (r + c) * 0.1));
      const bp = bump(clamp(badgePulse * 1.8 - (r + c) * 0.1));
      if (bp > 0.01) { glow = Math.max(glow, bp); glowColor = hue; }
      if (r === 1 && c === 1 && land > 0.99) { glow = Math.max(glow, 0.6 + 0.4 * Math.sin(life * 6)); glowColor = C.amber; }
      const squashGrey = r === 1 ? clamp(squash * 1.6) : 0;
      const yy = y - 8 * (1 - a) - vp * 4;
      const op = a * (1 - squashGrey);
      tiles.push(
        <Tile
          key={i} id={ID} x={x} y={yy} w={w} h={h + rs * 0} hue={hue}
          badge={badge} badgeSize={badgeSize} blank={blank} noMark glow={glow} glowColor={glowColor} opacity={op}
          depth={depth} dim={dim} sheen={sheen}
        />,
      );
      const f = valueFont;
      const vo = op * (1 - blank) * (1 - dim / 0.75);
      if (vo > 0.01) rowText[r].push({ x: x + w / 2, y: yy + h / 2 + f * 0.36, v: ROWS[r][c], o: vo });
      if (blank > 0.01) rowText[r].push({ x: x + w / 2, y: yy + h / 2 + f * 0.36, v: '?', o: op * blank * (1 - dim / 0.75 * 0), amber: true });
      if (route > 0 && r === 0) {
        const cx = x + w / 2;
        const y0 = y + h;
        const y1 = lerp(y0, tableBottom + 34, route);
        routes.push(<line key={`rt${c}`} x1={cx} y1={y0} x2={cx} y2={y1} stroke={C.teal} strokeWidth={3} opacity={0.9} />);
        for (let rr = 0; rr < 5; rr++) {
          const by = cellBox(rr, c, t, sw).y + h + 6;
          if (by < y1) routes.push(<circle key={`rd${c}${rr}`} cx={cx} cy={by} r={4.5} fill={C.teal} />);
        }
      }
    }
  }

  // column names above the table, travelling with their columns
  const heads = COLS.map((name, c) => {
    const b = cellBox(0, c, t, sw);
    const a = stag(appear, c, 5, 2);
    const dimmed = focus > 0 && !(c === 1 || (!phase2 && c === 4)) ? 1 - focus * 0.55 : 1;
    return (
      <Label key={name} x={b.x + b.w / 2} y={b.y - 22 * Math.max(t.s, 0.8)} size={headFont} color={COL[name]} anchor="middle" opacity={a * dimmed} weight={700}>{name}</Label>
    );
  });

  // dotted "neighbour" links between adjacent column names, which then break apart
  const neighOp = neigh <= 1 ? neigh : 2 - neigh;
  const neighbours = neighOp > 0.01
    ? [0, 1, 2, 3].map((c) => {
        const a = cellBox(0, c, t, sw);
        const b = cellBox(0, c + 1, t, sw);
        const y = a.y - 54;
        const x1 = a.x + a.w / 2 + 40;
        const x2 = b.x + b.w / 2 - 40;
        const brk = neigh > 1 ? (neigh - 1) * 16 : 0;
        const mx = (x1 + x2) / 2;
        return (
          <g key={c} opacity={neighOp} stroke={C.dim} strokeWidth={3} strokeDasharray="3 7" strokeLinecap="round">
            <line x1={x1} y1={y} x2={mx - brk} y2={y - brk * 0.4} />
            <line x1={mx + brk} y1={y - brk * 0.4} x2={x2} y2={y} />
          </g>
        );
      })
    : null;

  // the lifted 34
  const slot = cellBox(0, 0, t, 0);
  const L = { x: 72, y: 250, w: 250, h: 106 };
  const lu = smooth(lift);
  const lifted = lift > 0.01 ? (
    <Tile
      id={ID} x={lerp(slot.x, L.x, lu)} y={lerp(slot.y, L.y, lu) - 30 * bump(lift)} w={lerp(slot.w, L.w, lu)} h={lerp(slot.h, L.h, lu)}
      value="34" hue={COL.age} badge={lu > 0.6 ? 'age' : undefined} badgeSize={22} depth={depth} glow={lu} glowColor={C.ink}
      fontSize={lerp(valueFont, 56, lu)}
    />
  ) : null;
  const qV = g(scene.qValue);
  const qC = g(scene.qCol);

  // the 52k tile flying out to the workspace
  const src = cellBox(0, 1, t, sw);
  const fu = smooth(fly);
  const wsA = 1 - wsOut;
  const flyTile = fly > 0.01 && wsA > 0.01 ? (
    <Tile
      id={ID} x={lerp(src.x, SRC.x, fu)} y={lerp(src.y, SRC.y, fu)} w={lerp(src.w, SRC.w, fu)} h={lerp(src.h, SRC.h, fu)}
      value="52k" hue={COL.income} depth={1} fontSize={lerp(valueFont, 28, fu)} opacity={wsA} glow={0.5} glowColor={C.ink}
    />
  ) : null;

  // the shared blank token, then merged with its column code, then flown into the table
  const tA = token;
  const slotA = cellBox(1, 1, t, sw);
  const lu2 = smooth(land);
  const tokX = lerp(TOKEN.x, slotA.x, lu2);
  const tokY = lerp(TOKEN.y, slotA.y, lu2) - 40 * bump(land);
  const tokW = lerp(TOKEN.w, slotA.w, lu2);
  const tokH = lerp(TOKEN.h, slotA.h, lu2);
  const merged = merge > 0.6;
  const tokenTile = tA > 0.01 && land < 0.999 ? (
    <g>
      <ellipse cx={tokX + tokW / 2} cy={tokY + tokH / 2} rx={tokW} ry={tokH} fill={`url(#${ID}-amberglow)`} opacity={0.6 * (1 - lu2)} />
      <Tile
        id={ID} x={tokX} y={tokY} w={tokW} h={tokH} blank={1} hue={merged ? COL.income : null} badge={merged ? 'income' : undefined}
        badgeSize={lerp(20, 16, lu2)} depth={1} opacity={Math.min(1, tA * 1.4)} fontSize={lerp(44, valueFont, lu2)}
        glow={merged ? 1 : 0} glowColor={COL.income}
      />
    </g>
  ) : null;
  const linkEls = links > 0.01 ? [cellBox(1, 1, t, sw), cellBox(3, 4, t, sw)].map((b, k) => (
    <Arrow key={k} x1={b.x + b.w} y1={b.y + b.h / 2} x2={TOKEN.x - 6} y2={TOKEN.y + TOKEN.h / 2 + (k ? 14 : -14)} p={links} color={C.amber} width={3} dash="2 7" opacity={links} head={12} />
  )) : null;

  // column code: 64 bars, then projected to the token's width, then condensed into the income badge
  const pu = smooth(project);
  const mu = smooth(merge);
  const codeW = lerp(lerp(S64.w, S256.w, pu), 74, mu);
  const codeX = lerp(S64.x, TOKEN.x + 10, mu);
  const codeY = lerp(S64.y, TOKEN.y - 2, mu);
  const codeH = lerp(S64.h, 12, mu);
  const codeOp = code64 * (merge > 0.9 ? 1 - (merge - 0.9) * 10 : 1);

  const axis1 = axisLbl <= 1 ? axisLbl : axisLbl <= 2 ? 1 : 3 - axisLbl;
  const axis2 = axisLbl <= 1 ? 0 : axisLbl <= 2 ? axisLbl - 1 : 3 - axisLbl;
  const row2 = cellBox(2, 0, t, sw);
  const city = cellBox(0, 2, t, sw);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Pool id={ID} x={t.x} y={t.y} rx={W * t.s * 0.75} ry={H * t.s * 0.85} opacity={0.8 + 0.2 * Math.sin(life * 0.9)} />
      {neighbours}
      {routes}
      {route > 0.01 && (
        <g opacity={clamp(route * 2)}>
          <rect x={tableLeft} y={tableBottom + 30} width={(tableRight - tableLeft) * clamp(route * 1.4)} height={12} rx={6} fill={C.teal} />
          <Label x={tableRight + 14} y={tableBottom + 44} size={24} color={C.teal} weight={700} opacity={clamp(route * 2 - 1)}>context</Label>
        </g>
      )}
      {tiles}
      {rowText.map((row, r) => row.length ? (
        <text key={`v${r}`} fontFamily={MONO} fontWeight={600} fill={C.ink} textAnchor="middle" fontSize={valueFont}>
          {row.map((v, k) => <tspan key={k} x={v.x.toFixed(1)} y={v.y.toFixed(1)} fillOpacity={v.o} fill={v.amber ? C.amber : undefined} fontWeight={v.amber ? 800 : undefined}>{v.v}</tspan>)}
        </text>
      ) : null)}
      {heads}

      {/* row 2 crushed into one vector */}
      {squash > 0.3 && (() => {
        const b = cellBox(1, 0, t, 0);
        const o = clamp((squash - 0.3) / 0.5);
        return (
          <g opacity={o}>
            <rect x={barX0} y={b.y + 8} width={barW} height={b.h - 16} rx={8} fill="#4a5262" stroke="#7b8597" strokeWidth={2} />
            <Cross x={barX0 + barW / 2} y={b.y + b.h / 2} s={18} opacity={g(scene.vecLbl)} />
            <Label x={barX0 + barW + 22} y={b.y + b.h / 2 + 10} size={28} color={C.bad} opacity={g(scene.vecLbl)}>one vector per row</Label>
          </g>
        );
      })()}

      {/* the lifted tile and its two questions */}
      {lifted}
      {qC > 0.01 && (
        <g opacity={qC}>
          <Label x={L.x + 12} y={L.y - 62} size={30} color={COL.age} weight={700}>which column?</Label>
          <Arrow x1={L.x + 40} y1={L.y - 50} x2={L.x + 42} y2={L.y - 22} color={COL.age} width={3} head={11} />
        </g>
      )}
      {qV > 0.01 && (
        <g opacity={qV}>
          <Arrow x1={L.x + L.w / 2} y1={L.y + L.h + 56} x2={L.x + L.w / 2} y2={L.y + L.h + 18} color={C.ink} width={3} head={11} />
          <Label x={L.x + L.w / 2} y={L.y + L.h + 92} size={30} anchor="middle" weight={700}>what value?</Label>
        </g>
      )}

      {/* the token strip of the 52k cell */}
      {flyTile}
      {wsA > 0.01 && stripP > 0 && (
        <g opacity={wsA}>
          <Arrow x1={SRC.x + SRC.w + 4} y1={S256.y} x2={S256.x - 6} y2={S256.y} p={clamp(stripP * 4)} color={C.dim} width={3} head={10} />
          <rect x={S256.x - 6} y={S256.y - S256.h / 2 - 8} width={(S256.w + 12) * clamp(stripP * 1.05)} height={S256.h + 16} rx={8} fill="#141a28" stroke="#2c3548" strokeWidth={1.5} />
          <Strip x={S256.x} y={S256.y} w={S256.w} h={S256.h} heights={H256} color={C.ink} progress={stripP} opacity={0.92} />
          {quarter > 0.01 && [1, 2, 3].map((k) => (
            <line key={k} x1={S256.x + (S256.w * k) / 4} y1={S256.y - S256.h / 2 - 6} x2={S256.x + (S256.w * k) / 4} y2={S64.y - S64.h / 2 - 4} stroke={C.amber} strokeWidth={2.5} strokeDasharray="5 5" opacity={quarter} />
          ))}
          {quarter > 0.01 && <Label x={S256.x + S256.w / 8} y={S64.y - S64.h / 2 - 8} size={24} color={C.amber} anchor="middle" weight={700} opacity={quarter}>¼</Label>}
        </g>
      )}
      {wsA > 0.01 && (
        <g opacity={wsA * g(scene.n256)}>
          <Label x={S256.x} y={220} size={96} weight={800} mono>256</Label>
          <Label x={S256.x + 186} y={190} size={28} color={C.dim}>numbers for</Label>
          <Label x={S256.x + 186} y={222} size={28} color={C.dim}>this one cell</Label>
        </g>
      )}

      {/* the column code */}
      {codeOp > 0.01 && (
        <g opacity={codeOp}>
          <Strip x={codeX} y={codeY} w={codeW} h={codeH} heights={pu > 0.02 ? H256 : H64} count={pu > 0.02 ? Math.round(lerp(64, 256, pu)) : 64} color={COL.income} progress={merge > 0 ? 1 : code64} />
          {mu < 0.05 && (
            <Label x={lerp(S64.x + S64.w + 22, S256.x + S256.w + 16, pu)} y={S64.y + 10} size={26} color={COL.income} weight={700} opacity={pu < 0.5 ? code64 * (1 - pu * 2) : 0}>
              column code: 64 numbers
            </Label>
          )}
          {mu < 0.05 && pu > 0.5 && <Label x={S256.x - 14} y={S64.y + 9} size={26} color={COL.income} weight={700} anchor="end" opacity={(pu - 0.5) * 2}>→ 256</Label>}
        </g>
      )}

      {/* blank links and the shared token */}
      {linkEls}
      {tokenTile}
      {tA > 0.01 && land < 0.05 && (
        <g opacity={tA * (1 - land * 20)}>
          <Label x={TOKEN.x + TOKEN.w + 22} y={TOKEN.y + 34} size={26} color={C.amber} weight={700} opacity={1 - g(scene.blankLbl)}>every blank is</Label>
          <Label x={TOKEN.x + TOKEN.w + 22} y={TOKEN.y + 66} size={26} color={C.amber} weight={700} opacity={1 - g(scene.blankLbl)}>the same token</Label>
          <Label x={TOKEN.x + TOKEN.w + 22} y={TOKEN.y + 50} size={26} color={C.ink} weight={700} opacity={merge}>blank + column code</Label>
        </g>
      )}
      {plus > 0.01 && <Label x={TOKEN.x + TOKEN.w / 2} y={TOKEN.y - 24} size={44} anchor="middle" weight={800} color={C.ink} opacity={plus}>+</Label>}

      {/* labels over the table */}
      {g(scene.unknownLbl) > 0.01 && (() => {
        const b = cellBox(1, 1, t, sw);
        return (
          <g opacity={g(scene.unknownLbl)}>
            <Label x={340} y={140} size={28} color={C.dim} anchor="middle" weight={700}>which column? unknown</Label>
            <Arrow x1={b.x + 28} y1={150} x2={b.x + 26} y2={b.y - 14} color={C.dim} width={3} head={11} />
          </g>
        );
      })()}
      {g(scene.badgeLbl) > 0.01 && (() => {
        const b = cellBox(1, 1, t, sw);
        return (
          <g opacity={g(scene.badgeLbl)}>
            <Label x={340} y={132} size={28} color={COL.income} anchor="middle" weight={700}>an ID badge for the column</Label>
            <Label x={340} y={164} size={22} color={C.dim} anchor="middle" weight={600}>DFE</Label>
            <Arrow x1={b.x + 28} y1={172} x2={b.x + 26} y2={b.y - 14} color={COL.income} width={3} head={11} />
          </g>
        );
      })()}
      {g(scene.placeLbl) > 0.01 && (
        <g opacity={g(scene.placeLbl)}>
          <Label x={340} y={150} size={30} color={C.amber} anchor="middle" weight={700}>a cell in its place</Label>
        </g>
      )}

      {/* line-level words */}
      {g(scene.example) > 0.01 && (
        <Label x={1238} y={58} size={22} color={C.dim} anchor="end" opacity={g(scene.example)} weight={500}>an example table</Label>
      )}
      {g(scene.cellLbl) > 0.01 && (
        <g opacity={g(scene.cellLbl)}>
          <Label x={640} y={56} size={30} color={C.good} anchor="middle" weight={700}>one token per cell</Label>
          <Check x={808} y={46} s={13} />
        </g>
      )}
      {g(scene.travelLbl) > 0.01 && (
        <Label x={640} y={56} size={30} anchor="middle" weight={700} opacity={g(scene.travelLbl)}>the badge travels with its column</Label>
      )}
      {axis1 > 0.01 && (
        <Label x={row2.x - 22} y={row2.y + row2.h / 2 + 10} size={28} anchor="end" weight={700} opacity={axis1}>across a row</Label>
      )}
      {axis2 > 0.01 && (
        <Label x={city.x + city.w / 2} y={52} size={28} anchor="middle" weight={700} opacity={axis2}>down a column ↓</Label>
      )}
      {g(scene.finalLbl) > 0.01 && (
        <Label x={640} y={40 + 12} size={28} anchor="middle" weight={700} opacity={g(scene.finalLbl)}>value · column · route into context</Label>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
