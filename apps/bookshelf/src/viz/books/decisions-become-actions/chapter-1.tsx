// Decisions Become Actions, chapter 1: the flight page is read, its controls peel off into a numbered menu held by
// violet threads, and after London is typed the menu is rebuilt with a row that did not exist before.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Backlight,
  MONO,
  UI,
  C,
  Eye,
  FlightPage,
  MenuRow,
  PW,
  Pill,
  T,
  Thread,
  clamp01,
  ctlBox,
  knot,
  lerp,
  pageGeom,
  pillW,
  seg,
  smooth,
  stag,
  tw,
} from './cast';
import type { Badge, Ctl } from './cast';

const voice = voiceTrack(recording);
const ID = 'decisions-become-actions-1';

// ------------------------------------------------------------------ layout
const PY = 96;
const PK_MID = 1.12;
const PX_MID = 640 - (PW * PK_MID) / 2;
const PX_LEFT = 50;
const MX = 640;
const MW = 580;
const CTLS: Ctl[] = ['from', 'to', 'ticket', 'search'];
const NAMES = ['From', 'To', 'Ticket type', 'Search'];
const VALUES: (string | undefined)[] = ['Zurich', '', 'Round trip', undefined];
const ROLES = ['combobox', 'combobox', 'combobox', 'button'];
/** row centres while the menu mirrors the page (4 rows) */
const ROW4 = CTLS.map((c) => PY + pageGeom()[c].y + 28);
/** after the rebuild: From, To, London (new), Ticket type, Search */
const ROW5 = [176, 246, 324, 402, 472];
const ROW5_H = [60, 60, 76, 60, 60];
/** sweep fraction at which each control is passed */
const PASS = CTLS.map((c) => (pageGeom()[c].y + 28 - 36) / (pageGeom().h - 36));

type Op = 'T' | 'C' | 'S';
const OPS: { row: number; text: string; op: Op }[] = [
  { row: 0, text: 'TYPE_TEXT', op: 'T' },
  { row: 0, text: 'CLICK', op: 'C' },
  { row: 1, text: 'TYPE_TEXT', op: 'T' },
  { row: 1, text: 'CLICK', op: 'C' },
  { row: 2, text: 'One way', op: 'S' },
  { row: 2, text: 'Multi-city', op: 'S' },
  { row: 3, text: 'CLICK', op: 'C' },
];
const SUPPORTS: Op[][] = [['T', 'C'], ['T', 'C'], ['S'], ['C']];
const badgeX = (row: number, j: number): number => {
  let x = MX + 100;
  OPS.filter((o) => o.row === row).forEach((o, k) => {
    if (k < j) x += tw(o.text, 20, true) + 30;
  });
  return x;
};
const TABS: { name: string; more: string; op: Op }[] = [
  { name: 'TYPE_TEXT', more: ' → text fields', op: 'T' },
  { name: 'CLICK', more: ' → clickable controls', op: 'C' },
  { name: 'SELECT', more: ' → pairs', op: 'S' },
];

// ------------------------------------------------------------------ timeline
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0 — the page, Jev, the goal, the first look
  const pageIn = ch('pageIn');
  tl.tween(pageIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const jevIn = ch('jevIn');
  tl.tween(jevIn, 1, { at: voice.on(0, 'Jev') - 0.1, dur: 0.5, ease: ease.enter });
  const goal = ch('goal');
  tl.tween(goal, 1, { at: voice.on(0, 'one goal'), dur: 0.6, ease: ease.enter });
  tl.tween(goal, 0, { at: voice.end(0) + 0.4, dur: 0.5, ease: ease.move });
  const look = ch('look');
  tl.tween(look, 1, { at: voice.on(0, 'it first reads'), dur: 0.5, ease: ease.move });
  const rim = ch('rim');
  tl.tween(rim, 1, { at: voice.on(0, 'it first reads'), dur: 1.7, ease: ease.draw });
  const rimO = ch('rimO', 1);
  tl.tween(rimO, 0, { at: voice.end(0) + 0.3, dur: 0.6, ease: ease.move });
  const dock = ch('dock');
  tl.tween(dock, 1, { at: voice.end(0) + 0.3, dur: 0.9, ease: ease.move });

  // line 1 — one page script reads the controls
  const sweep = ch('sweep', -1);
  const sweepO = ch('sweepO');
  const s1 = voice.on(1, 'one page script');
  const s2 = voice.on(1, 'visible controls');
  tl.set(sweep, 0, s1);
  tl.tween(sweepO, 1, { at: s1, dur: 0.25, ease: ease.enter });
  tl.tween(sweep, PASS[0] - 0.01, { at: s1, dur: s2 - s1, ease: ease.linear });
  tl.tween(sweep, 1, { at: s2, dur: 1.75, ease: ease.linear });
  tl.tween(sweepO, 0, { at: s2 + 1.75, dur: 0.35, ease: ease.move });
  const outline = ch('outline', 1);
  const labelGlow = ch('labelGlow');
  tl.tween(labelGlow, 1, { at: voice.on(1, 'labels'), dur: 0.4, ease: ease.enter });
  tl.tween(labelGlow, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });
  const valueGlow = ch('valueGlow');
  tl.tween(valueGlow, 1, { at: voice.on(1, 'current values'), dur: 0.4, ease: ease.enter });
  tl.tween(valueGlow, 0, { at: voice.end(1) + 0.3, dur: 0.5, ease: ease.move });
  const gloss = ch('gloss');
  tl.tween(gloss, 1, { at: s2 + 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 0, { at: voice.on(1, 'Screenshots') - 0.2, dur: 0.4, ease: ease.move });
  const strip = ch('strip');
  tl.tween(strip, 1, { at: voice.on(1, 'visible text'), dur: 1.0, ease: ease.move });
  const cam = ch('cam');
  tl.tween(cam, 1, { at: voice.on(1, 'Screenshots'), dur: 0.5, ease: ease.enter });
  const camOff = ch('camOff');
  tl.tween(camOff, 1, { at: voice.on(1, 'not the normal'), dur: 0.5, ease: ease.move });
  const leftO = ch('leftO', 1);
  tl.tween(leftO, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.move });

  // line 2 — references stay with the executor, descriptions go to the model
  const px = ch('px', PX_MID);
  tl.tween(px, PX_LEFT, { at: voice.at(2), dur: 1.2, ease: ease.move });
  const pk = ch('pk', PK_MID);
  tl.tween(pk, 1, { at: voice.at(2), dur: 1.2, ease: ease.move });
  const handles = ch('handles');
  tl.tween(handles, 1, { at: voice.on(2, 'references'), dur: 1.2, ease: ease.draw });
  const peel = ch('peel');
  tl.tween(peel, 1, { at: voice.on(2, 'numbered descriptions'), dur: 1.7, ease: ease.linear });
  tl.tween(outline, 0, { at: voice.on(2, 'numbered descriptions') + 1.2, dur: 0.6, ease: ease.move });
  const modelLbl = ch('modelLbl');
  tl.tween(modelLbl, 1, { at: voice.on(2, 'descriptions'), dur: 0.5, ease: ease.enter });
  const execLbl = ch('execLbl');
  tl.tween(execLbl, 1, { at: voice.on(2, 'executor'), dur: 0.5, ease: ease.enter });
  const retain = ch('retain');
  tl.tween(retain, 1, { at: voice.on(2, 'retains'), dur: 0.5, ease: ease.enter });
  tl.tween(retain, 0, { at: voice.end(2) + 0.5, dur: 0.8, ease: ease.move });
  tl.tween(modelLbl, 0, { at: voice.on(3, 'origin') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(execLbl, 0, { at: voice.on(3, 'origin') - 0.4, dur: 0.5, ease: ease.move });

  // line 3 — numbers for this observation
  const nums = ch('nums');
  const n4 = voice.on(3, 'three') + 0.65;
  [voice.on(3, 'one'), voice.on(3, 'two'), voice.on(3, 'three'), n4].forEach((at, i) =>
    tl.tween(nums, i + 1, { at, dur: 0.55, ease: ease.linear }),
  );
  const focus = ch('focus');
  const focusAmt = ch('focusAmt');
  tl.tween(focusAmt, 1, { at: voice.on(3, 'origin'), dur: 0.35, ease: ease.enter });
  tl.tween(focus, 1, { at: voice.on(3, 'empty destination'), dur: 0.45, ease: ease.move });
  tl.tween(focus, 2, { at: voice.on(3, 'ticket type'), dur: 0.45, ease: ease.move });
  tl.tween(focus, 3, { at: n4, dur: 0.45, ease: ease.move });
  tl.tween(focusAmt, 0, { at: voice.on(3, 'These') + 0.2, dur: 0.5, ease: ease.move });
  const shimmer = ch('shimmer');
  tl.tween(shimmer, 1, { at: voice.on(3, 'this observation'), dur: 1.4, ease: ease.linear });
  const idBanner = ch('idBanner');
  tl.tween(idBanner, 1, { at: voice.on(3, 'not permanent'), dur: 0.5, ease: ease.enter });
  tl.tween(idBanner, 0, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });

  // line 4 — actions grouped by element
  const ga = voice.on(4, 'groups actions');
  const rowH = ch('rowH', 60);
  tl.tween(rowH, 84, { at: ga + 0.2, dur: 0.7, ease: ease.move });
  const tiles = ch('tiles');
  tl.tween(tiles, 1, { at: ga, dur: 2.0, ease: ease.linear });
  const count1 = ch('count1');
  tl.tween(count1, 1, { at: ga, dur: 0.5, ease: ease.enter });
  const count2 = ch('count2');
  tl.tween(count2, 1, { at: voice.on(4, 'element') + 0.4, dur: 0.5, ease: ease.enter });
  const pair = ch('pair');
  tl.tween(pair, 1, { at: voice.on(4, 'One text field'), dur: 0.5, ease: ease.enter });
  tl.tween(pair, 0, { at: voice.end(4) + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(count1, 0, { at: voice.at(5) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(count2, 0, { at: voice.at(5) - 0.4, dur: 0.4, ease: ease.move });

  // line 5 — each operation, its compatible targets
  const tabs = ch('tabs');
  tl.tween(tabs, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });
  const mT = ch('mT');
  const mC = ch('mC');
  const mS = ch('mS');
  tl.tween(mT, 1, { at: voice.on(5, 'Typing'), dur: 0.35, ease: ease.move });
  tl.tween(mT, 0, { at: voice.on(5, 'clicking'), dur: 0.35, ease: ease.move });
  tl.tween(mC, 1, { at: voice.on(5, 'clicking'), dur: 0.35, ease: ease.move });
  tl.tween(mC, 0, { at: voice.on(5, 'native dropdown'), dur: 0.35, ease: ease.move });
  tl.tween(mS, 1, { at: voice.on(5, 'native dropdown'), dur: 0.35, ease: ease.move });
  const pairs = ch('pairs');
  tl.tween(pairs, 1, { at: voice.on(5, 'element-and-option'), dur: 0.5, ease: ease.enter });
  const off5 = voice.at(6) + 0.1;
  tl.tween(mS, 0, { at: off5, dur: 0.5, ease: ease.move });
  tl.tween(tabs, 0, { at: off5, dur: 0.5, ease: ease.move });
  const badgeO = ch('badgeO', 1);
  tl.tween(badgeO, 0, { at: off5, dur: 0.45, ease: ease.move });
  tl.tween(rowH, 60, { at: off5 + 0.2, dur: 0.7, ease: ease.move });

  // line 6 — the request
  const packet = ch('packet');
  tl.tween(packet, 1, { at: voice.on(6, 'request'), dur: 0.8, ease: ease.move });
  const cGoal = ch('cGoal');
  tl.tween(cGoal, 1, { at: voice.on(6, 'goal'), dur: 0.9, ease: ease.move });
  const cText = ch('cText');
  tl.tween(cText, 1, { at: voice.on(6, 'visible page text'), dur: 0.9, ease: ease.move });
  const cRecent = ch('cRecent');
  tl.tween(cRecent, 1, { at: voice.on(6, 'recent actions'), dur: 0.9, ease: ease.move });
  const vals = ch('vals');
  tl.tween(vals, 1, { at: voice.on(6, 'current field values'), dur: 0.5, ease: ease.enter });
  const off6 = voice.end(6) + 0.15;
  tl.tween(packet, 0, { at: off6, dur: 0.5, ease: ease.move });
  tl.tween(vals, 0, { at: off6, dur: 0.5, ease: ease.move });

  // line 7 — the page changes, Jev looks again, the menu is rebuilt
  const a7 = voice.at(7);
  const typed = ch('typed');
  tl.tween(typed, 6, { at: a7, dur: 0.95, ease: ease.linear });
  const act = ch('act');
  tl.tween(act, 1, { at: a7, dur: 0.3, ease: ease.enter });
  tl.tween(act, 0, { at: a7 + 1.4, dur: 0.6, ease: ease.move });
  const sug = ch('sug');
  tl.tween(sug, 1, { at: voice.on(7, 'changes the page') + 0.15, dur: 0.6, ease: ease.move });
  const stale = ch('stale');
  tl.tween(stale, 1, { at: a7 + 0.5, dur: 0.5, ease: ease.move });
  const sweep2 = ch('sweep2', -1);
  const sweep2O = ch('sweep2O');
  const j7 = voice.on(7, 'Jev');
  tl.set(sweep2, 0, j7);
  tl.tween(sweep2O, 1, { at: j7, dur: 0.2, ease: ease.enter });
  tl.tween(sweep2, 1, { at: j7, dur: 1.4, ease: ease.linear });
  tl.tween(sweep2O, 0, { at: j7 + 1.4, dur: 0.3, ease: ease.move });
  const blink = ch('blink');
  tl.tween(blink, 1, { at: j7 - 0.1, dur: 0.6, ease: ease.linear });
  const rebuild = ch('rebuild');
  const rb = voice.on(7, 'rebuilds');
  tl.tween(rebuild, 1, { at: rb, dur: 1.3, ease: ease.move });
  tl.tween(stale, 0, { at: rb, dur: 0.6, ease: ease.move });
  const newGlow = ch('newGlow');
  tl.tween(newGlow, 1, { at: rb + 0.9, dur: 0.6, ease: ease.enter });
  const newLbl = ch('newLbl');
  tl.tween(newLbl, 1, { at: voice.on(7, 'only after'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    c: {
      life, pageIn, jevIn, goal, look, rim, rimO, dock, sweep, sweepO, outline, labelGlow, valueGlow, gloss, strip, cam,
      camOff, leftO, px, pk, handles, peel, modelLbl, execLbl, retain, nums, focus, focusAmt, shimmer, idBanner, rowH, tiles,
      count1, count2, pair, tabs, mT, mC, mS, pairs, badgeO, packet, cGoal, cText, cRecent, vals, typed, act, sug, stale,
      sweep2, sweep2O, blink, rebuild, newGlow, newLbl,
    },
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ render
type Ch = typeof scene.c;
type Vals = { [K in keyof Ch]: number };

function sample(s: SceneState): Vals {
  const out = {} as Vals;
  (Object.keys(scene.c) as (keyof Ch)[]).forEach((k) => {
    out[k] = s.get(scene.c[k]) as number;
  });
  return out;
}

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const px = v.px;
  const pk = v.pk;
  const sugV = v.sug;
  const g = pageGeom(sugV);
  const rb = v.rebuild;
  const flow = v.life * 0.35;

  // which controls the sweep has passed
  const passed = CTLS.map((_, i) => seg(v.sweep, PASS[i] - 0.03, PASS[i] + 0.03));
  // operation lighting
  const modes: Record<Op, number> = { T: v.mT, C: v.mC, S: v.mS };
  const anyMode = Math.max(v.mT, v.mC, v.mS);
  const rowLit = SUPPORTS.map((ops) => Math.max(...ops.map((o) => modes[o])));
  const rowDim = rowLit.map((l) => 1 - 0.7 * Math.max(0, anyMode - l));
  const focusGlow = CTLS.map((_, i) => Math.max(0, 1 - Math.abs(v.focus - i)) * v.focusAmt);

  // row geometry, before and after the rebuild
  const rowsBefore = ROW4;
  const rowY = (i: number): number => {
    // i = original row 0..3 → 5-row slot
    const slot = i < 2 ? i : i + 1;
    return lerp(rowsBefore[i], ROW5[slot], rb);
  };
  const rowHt = (i: number): number => lerp(v.rowH, ROW5_H[i < 2 ? i : i + 1], rb);

  const nums: string[] = ['1', '2', '3', '4'];
  const rollTo: (string | undefined)[] = [undefined, undefined, '4', '5'];
  const numO = (i: number) => clamp01(v.nums - i);

  // page lit outlines
  const lit: Partial<Record<Ctl, number>> = {};
  CTLS.forEach((c, i) => {
    lit[c] = Math.max(passed[i] * v.outline, focusGlow[i], rowLit[i]);
  });
  lit.sug = v.newGlow * 0.6;

  const toText = 'London'.slice(0, Math.round(v.typed));
  const peelP = CTLS.map((_, i) => stag(v.peel, i, 4, 1.4));

  // Jev: free on the left in line 0, docked in the page's title bar after
  const dockX = px + (PW - 66) * pk;
  const dockY = PY + 18 * pk;
  const jx = lerp(205, dockX, smooth(v.dock));
  const jy = lerp(300, dockY, smooth(v.dock));
  const jr = lerp(28, 9 * pk, smooth(v.dock));
  const blinkK = v.blink > 0 && v.blink < 1 ? 1 + 0.5 * Math.sin(Math.PI * v.blink) : 1;

  const stripU = smooth(v.strip);

  return (
    <g>
      <Backlight id={`${ID}-a`} x={px + PW / 2 + 20 * Math.sin(v.life * 0.25)} y={PY + 220} r={460} />

      {/* example note, the whole chapter */}
      <T x={44} y={50} size={20} color={C.muted} o={v.pageIn * 0.95}>
        an example page
      </T>

      {/* the goal */}
      {v.goal > 0.01 && (
        <g opacity={v.goal} transform={`translate(0 ${(1 - v.goal) * -16})`}>
          <rect x={640 - 300} y={44} width={600} height={42} rx={21} fill="#0e1626" stroke="#e2e8f0" strokeOpacity={0.35} />
          <T x={640} y={73} size={26} anchor="middle" weight={600}>
            <tspan fill={C.muted}>goal: </tspan>one-way flight, Zurich → London
          </T>
        </g>
      )}

      {/* page text strip and camera, left of the centred page (line 1) */}
      {v.strip > 0.01 && (
        <g opacity={v.leftO * clamp01(v.strip * 3)}>
          <g transform={`translate(${lerp(px + 120, 70, stripU)} ${lerp(PY + 150, 168, stripU)})`}>
            <rect x={0} y={0} width={232} height={112} rx={12} fill="#141b27" stroke={C.muted} strokeOpacity={0.6} />
            {[0, 1, 2, 3].map((r) => (
              <rect key={r} x={18} y={18 + r * 21} width={[200, 150, 180, 110][r]} height={9} rx={4.5} fill={C.muted} opacity={0.55} />
            ))}
          </g>
          <T x={70} y={318} size={28} weight={650} o={stripU}>
            page text
          </T>
          <T x={70} y={346} size={21} color={C.muted} o={stripU}>
            stops at 6000 characters
          </T>
        </g>
      )}
      {v.cam > 0.01 && (
        <g opacity={v.cam * v.leftO}>
          <g transform="translate(70 392)" opacity={1 - 0.45 * v.camOff}>
            <rect x={0} y={10} width={84} height={58} rx={10} fill="none" stroke={C.muted} strokeWidth={2.2} strokeDasharray="7 5" />
            <rect x={26} y={0} width={32} height={12} rx={3} fill="none" stroke={C.muted} strokeWidth={2.2} strokeDasharray="5 4" />
            <circle cx={42} cy={39} r={16} fill="none" stroke={C.muted} strokeWidth={2.2} strokeDasharray="5 4" />
          </g>
          <T x={70} y={496} size={24} weight={600} color="#cbd5e1">
            screenshots: optional
          </T>
        </g>
      )}

      {/* the page */}
      <FlightPage
        id={`${ID}-page`}
        x={px}
        y={PY}
        k={pk}
        o={v.pageIn}
        to={toText}
        caret={v.typed > 0.01 && v.typed < 6.5 && rb < 0.01 ? 1 : 0}
        sug={sugV}
        lit={lit}
        rim={v.rim * v.rimO}
        sweep={v.sweep2 >= 0 ? v.sweep2 : v.sweep}
        sweepO={v.sweep2 >= 0 ? v.sweep2O : v.sweepO}
        labelGlow={v.labelGlow}
        valueGlow={v.valueGlow}
        valueColor={C.pageHi}
        toGlow={v.act}
        life={v.life}
      />

      {/* Jev */}
      {v.jevIn > 0.01 && (
        <g opacity={v.jevIn}>
          <Eye x={jx} y={jy} r={jr * blinkK} look={v.look} />
          <T x={jx + (v.dock > 0.5 ? jr * 1.9 : 0)} y={v.dock > 0.5 ? jy + 7 : jy + 74} size={v.dock > 0.5 ? 20 : 36} weight={750} color={C.jev} anchor={v.dock > 0.5 ? 'start' : 'middle'} o={Math.abs(v.dock - 0.5) * 2}>
            Jev
          </T>
          <T x={jx} y={jy + 108} size={24} color="#cbd5e1" anchor="middle" o={1 - v.dock * 2}>
            a browser agent
          </T>
        </g>
      )}

      {/* role tags beside each control as the sweep passes (line 1 → 2) */}
      {CTLS.map((c, i) => {
        const o = passed[i] * (1 - seg(peelP[i], 0, 0.35));
        if (o <= 0.01) return null;
        const [kx, ky] = knot(c, px, PY, pk);
        const chipX = px + PW * pk + 22;
        return (
          <g key={c} opacity={o}>
            {v.handles < 0.01 && <path d={`M${kx + 4} ${ky}H${chipX}`} stroke={C.pageHi} strokeOpacity={0.5} strokeWidth={1.5} />}
            <Pill x={chipX} y={ky} text={ROLES[i]} size={22} color={C.pageHi} stroke={C.page} />
          </g>
        );
      })}
      {v.gloss > 0.01 && (
        <g opacity={v.gloss}>
          <text x={PX_MID + PW * PK_MID + 22} y={140} fontSize={21} fontFamily={UI} fill={C.muted}>
            <tspan>combobox =</tspan>
            <tspan x={PX_MID + PW * PK_MID + 22} dy={26}>
              a field with choices
            </tspan>
          </text>
        </g>
      )}

      {/* threads: the executor's handles */}
      {CTLS.map((c, i) => {
        const h = stag(v.handles, i, 4, 1.2);
        if (h <= 0.002) return null;
        const [kx, ky] = knot(c, px, PY, pk, sugV);
        const pp = peelP[i];
        const chipX = px + PW * pk + 22;
        const tx = lerp(chipX, MX, smooth(pp));
        const ty = lerp(ky, rowY(i), smooth(pp));
        return <Thread key={c} x1={kx} y1={ky} x2={tx} y2={ty} p={h} flow={flow} bright={v.retain + v.act * (i === 1 ? 1 : 0)} />;
      })}
      {rb > 0.01 && (() => {
        const [kx, ky] = knot('sug', px, PY, 1, sugV);
        return <Thread x1={kx} y1={ky} x2={MX} y2={ROW5[2]} p={seg(rb, 0.3, 1)} flow={flow} bright={v.newGlow * 0.5} />;
      })()}

      {/* labels of line 2 */}
      <T x={px + PW / 2} y={78} size={24} anchor="middle" color={C.handle} weight={650} o={v.execLbl}>
        the executor keeps: the real controls
      </T>
      <T x={MX + MW / 2} y={78} size={24} anchor="middle" color={C.menu} weight={650} o={v.modelLbl}>
        the model gets: descriptions
      </T>
      <T x={MX + MW / 2} y={80} size={28} anchor="middle" color={C.gold} weight={700} o={v.idBanner}>
        numbers for this look only
      </T>
      {(v.count1 > 0.01 || v.count2 > 0.01) && (
        <g>
          <text x={MX + MW / 2} y={84} fontSize={32} fontWeight={750} fontFamily={UI} textAnchor="middle" opacity={v.count1}>
            <tspan fill={C.text}>7 actions </tspan>
            <tspan fill={C.menu} fillOpacity={v.count2}>
              → 4 rows
            </tspan>
          </text>
        </g>
      )}

      {/* operation tabs (line 5) */}
      {v.tabs > 0.01 && (() => {
        let x = MX;
        return (
          <g opacity={v.tabs}>
            {TABS.map((t) => {
              const m = modes[t.op];
              const wName = tw(t.name, 22, true) + 28;
              const wMore = tw(t.more, 21) * m;
              const x0 = x;
              x += wName + wMore + 12;
              return (
                <g key={t.name}>
                  <rect x={x0} y={94} width={wName + wMore} height={42} rx={21} fill={m > 0.05 ? '#0f2c25' : '#0b1220'} stroke={C.menu} strokeOpacity={0.35 + 0.65 * m} strokeWidth={1.6 + m} />
                  <text x={x0 + 14} y={123} fontSize={22} fontFamily={MONO} fontWeight={700} fill={m > 0.3 ? C.menu : '#cbd5e1'}>
                    {t.name}
                    {m > 0.3 && (
                      <tspan x={x0 + wName - 10} fontFamily={UI} fontSize={21} fontWeight={500} fill={C.text} fillOpacity={seg(m, 0.3, 1)}>
                        {t.more}
                      </tspan>
                    )}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* the request packet (line 6) */}
      {v.packet > 0.01 && (
        <g opacity={v.packet}>
          <rect x={MX - 12} y={lerp(150, 88, v.packet)} width={MW + 24} height={lerp(330, 432, v.packet)} rx={22} fill={C.req} opacity={0.06} />
          <rect x={MX - 12} y={lerp(150, 88, v.packet)} width={MW + 24} height={lerp(330, 432, v.packet)} rx={22} fill="none" stroke={C.req} strokeWidth={2.4} />
          <T x={MX + 4} y={78} size={26} weight={750} color={C.req}>
            request
          </T>
        </g>
      )}
      {[
        { u: v.cGoal, text: 'goal', from: [640, 60] },
        { u: v.cText, text: 'page text', from: [px + PW / 2, PY + 200] },
        { u: v.cRecent, text: 'recent actions: none yet', from: [dockX, dockY] },
      ].map((cc, i) => {
        if (cc.u <= 0.01) return null;
        const slotX = MX + 6 + [0, pillW('goal', 20) + 12, pillW('goal', 20) + pillW('page text', 20) + 24][i];
        const u = smooth(cc.u);
        const x = lerp(cc.from[0], slotX, u);
        const y = lerp(cc.from[1], 112, u);
        return <Pill key={cc.text} x={x} y={y} h={32} text={cc.text} size={20} color={C.req} fill="#2a1f0a" o={clamp01(cc.u * 3) * v.packet} />;
      })}
      {v.vals > 0.01 && (
        <Pill x={MX + MW - 6} y={149} h={32} text="current values" size={20} color={C.req} fill="#2a1f0a" anchor="end" o={v.vals * v.packet} />
      )}

      {/* the menu rows */}
      {CTLS.map((c, i) => {
        const pp = peelP[i];
        if (pp <= 0.002) return null;
        const b = ctlBox(c, px, PY, 1, sugV);
        const u = smooth(pp);
        const h = rowHt(i);
        const x = lerp(b.x, MX, u);
        const y = lerp(b.y + b.h / 2, rowY(i), u);
        const w = lerp(b.w, MW, u);
        const hh = lerp(b.h, h, u);
        const sh = v.shimmer > 0 && v.shimmer < 1 ? 1 - 0.55 * Math.sin(Math.PI * clamp01(v.shimmer * 2 - i * 0.25)) ** 2 : 1;
        const badges: Badge[] = OPS.map((o, k) => ({ o, k }))
          .filter(({ o }) => o.row === i)
          .map(({ o, k }) => ({
            text: o.text,
            o: (stag(v.tiles, k, 7, 2) >= 0.999 ? 1 : 0) * v.badgeO,
            glow: modes[o.op] + (i === 1 ? v.pair : 0),
            color: o.op === 'S' ? C.req : C.text,
            prefix: o.op === 'S' ? `3:${o.text === 'One way' ? 1 : 2} ` : undefined,
            prefixO: v.pairs,
          }));
        const value = i === 1 ? (rb > 0.5 ? 'London' : '') : VALUES[i];
        return (
          <MenuRow
            key={c}
            id={`${ID}-row${i}`}
            x={x}
            y={y}
            w={w}
            h={hh}
            num={numO(i) > 0 ? nums[i] : undefined}
            numO={numO(i) * sh}
            roll={rollTo[i] ? { to: rollTo[i] as string, u: seg(rb, 0.3, 0.8) } : undefined}
            name={NAMES[i]}
            value={value}
            o={clamp01(pp * 4) * rowDim[i] * (1 - 0.5 * v.stale)}
            glow={Math.max(focusGlow[i], rowLit[i], i === 1 ? v.pair : 0, (i === 1 ? 1 : 0) * seg(rb, 0.5, 1) * (1 - v.newGlow) * 0)}
            valueGlow={(i < 2 ? v.vals : 0) + (i === 1 ? seg(rb, 0.5, 0.9) * (1 - seg(rb, 0.9, 1)) : 0)}
            badges={badges}
            sub={i === 1 ? '1 row · 2 operations' : undefined}
            subO={0}
            shine={pp < 1 ? pp : 0}
          />
        );
      })}
      {/* "1 row · 2 operations" beside the To row's two badges */}
      {v.pair > 0.01 && (
        <T x={badgeX(1, 2) + 4} y={rowY(1) - rowHt(1) / 2 + 71} size={21} weight={650} color={C.menu} o={v.pair * v.badgeO}>
          1 row · 2 operations
        </T>
      )}
      {/* the new row: London, United Kingdom */}
      {rb > 0.01 && (() => {
        const sb = ctlBox('sug', px, PY, 1, sugV);
        const u = seg(rb, 0.25, 1);
        const su = smooth(u);
        return (
          <MenuRow
            id={`${ID}-rownew`}
            x={lerp(sb.x, MX, su)}
            y={lerp(sb.y + sb.h / 2 - 24, ROW5[2], su)}
            w={lerp(sb.w, MW, su)}
            h={lerp(sb.h, ROW5_H[2], su)}
            num="3"
            numO={seg(rb, 0.55, 1)}
            name="London, United Kingdom"
            o={clamp01(u * 3)}
            glow={v.newGlow}
            sub="did not exist before"
            subO={v.newLbl}
            shine={u < 1 ? u : 0}
          />
        );
      })()}

      {/* tiles flying from the controls into their rows (line 4) */}
      {OPS.map((o, k) => {
        const u = stag(v.tiles, k, 7, 2);
        if (u <= 0.002 || u >= 0.999) return null;
        const c = CTLS[o.row];
        const [kx, ky] = knot(c, px, PY);
        const j = OPS.filter((q, qi) => q.row === o.row && qi < k).length;
        const tx = badgeX(o.row, j);
        const ty = ROW4[o.row] - 42 + 64;
        const pop = seg(u, 0, 0.3);
        const fly = smooth(seg(u, 0.3, 1));
        const x = lerp(kx - 120 + j * 30, tx, fly);
        const y = lerp(ky - 34, ty, fly) - Math.sin(Math.PI * fly) * 40;
        return <Pill key={k} x={x} y={y} text={o.text} size={20} color={o.op === 'S' ? C.req : C.text} stroke={o.op === 'S' ? C.req : '#cbd5e1'} o={clamp01(pop * 2)} />;
      })}
    </g>
  );
}

export const vizScene = () => scene;
