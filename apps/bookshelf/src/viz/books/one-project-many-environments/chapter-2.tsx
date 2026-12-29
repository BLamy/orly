// One Project, Many Environments, chapter 2: the blue defaults slab as a floor, with glass environment sheets laid over it that show only what they override.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE_LIT,
  Cross,
  DIM,
  GREY,
  JOURNEYS,
  JourneyTile,
  Label,
  OK,
  PREV,
  PREV_LIT,
  PROD,
  PROD_LIT,
  RED,
  RunToken,
  SOFT,
  STAGE,
  STAGE_LIT,
  Sheet,
  Slab,
  Slot,
  TILE_W,
  Tick,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  proj,
  stag,
  textWidth,
  ui,
} from './cast';
import type { View } from './cast';

const voice = voiceTrack(recording);
const UID = 'one-project-many-environments-2';

// ── geometry ───────────────────────────────────────────────────────────────
const SW = 720;
const SD = 300;
const COLS = [-235, 0, 235];
const SLOTS = COLS.map((c) => ({ x: c - 100, y: -108, w: 200, h: 188 }));
const COL_NAMES = ['URL', 'instructions', 'variables'];
const NEUTRAL = '#cbd5e1';

type Lay = { h: number; du: number; o: number };
const OFF_RIGHT: Lay = { h: 150, du: 1100, o: 0 };

// the run table (line 6)
const RUN_ROWS = [
  { tag: 'production', color: PROD },
  { tag: 'staging', color: STAGE },
  { tag: 'PR 421', color: PREV },
  { tag: '', color: GREY },
  { tag: '', color: GREY },
  { tag: '', color: GREY },
];
const RUN_X = 746;
const RUN_COL_X = 812;
const RUN_Y0 = 168;
const RUN_DY = 54;
// compact row of runs under the journey grid (lines 7 and 8)
const MINI_X0 = 930;
const MINI_DX = 72;
const MINI_Y = 478;

// the journey exclusions grid
const GRID_TILE_X = 802;
const GRID_COLS = [952, 1062, 1172];
const GRID_ROWS = [214, 276, 338, 400];
const ENV_NAMES = ['production', 'staging', 'preview'];
const ENV_COLORS = [PROD, STAGE, PREV];
const ENV_LIT = [PROD_LIT, STAGE_LIT, PREV_LIT];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  const view = tl.channel<View>('view', { cx: 640, cy: 470, k: 1, tilt: 0.35 });
  const slabO = tl.channel('slabO', 0);
  tl.tween(slabO, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(view, { cx: 640, cy: 350, k: 1, tilt: 0.35 }, { at: 0, dur: 1.1, ease: ease.enter });

  // line 0: three slots fill; the banner
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.on(0, 'target URL') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fill, 2, { at: voice.on(0, 'test instructions') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fill, 3, { at: voice.on(0, 'global variables') - 0.1, dur: 0.6, ease: ease.enter });
  const banner = tl.channel('banner', 0);
  tl.tween(banner, 1, { at: voice.on(0, 'the project wide defaults') - 0.1, dur: 0.8, ease: ease.enter });

  // line 1: one sheet slides over the slab; header; three dashed fields
  const at1 = voice.at(1);
  tl.tween(banner, 0, { at: at1 - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(view, { cx: 640, cy: 392, k: 0.9, tilt: 0.9 }, { at: at1 - 0.1, dur: 1.4, ease: ease.move });
  const sN = tl.channel<Lay>('sN', OFF_RIGHT);
  tl.tween(sN, { h: 150, du: 0, o: 1 }, { at: at1, dur: 1.6, ease: ease.move });
  const hdr = tl.channel('hdr', 0);
  tl.tween(hdr, 1, { at: voice.on(1, 'name') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hdr, 2, { at: voice.on(1, 'kind') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(hdr, 3, { at: voice.on(1, 'trigger') - 0.1, dur: 0.4, ease: ease.enter });
  const fields = tl.channel('fields', 0);
  tl.tween(fields, 1, { at: voice.on(1, 'three optional fields') - 0.1, dur: 0.9, ease: ease.enter });
  const shadow = tl.channel('shadow', 0);
  tl.tween(shadow, 1, { at: voice.on(1, 'shadow') - 0.1, dur: 0.8, ease: ease.draw });

  // line 2: the foreign key; one project, many environments
  const fk = tl.channel('fk', 0);
  tl.tween(fk, 1, { at: voice.on(2, 'foreign key') - 0.1, dur: 0.9, ease: ease.draw });
  const l1Out = tl.channel('l1Out', 0);
  tl.tween(l1Out, 1, { at: voice.on(2, 'foreign key') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(shadow, 0, { at: voice.on(2, 'foreign key') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(view, { cx: 640, cy: 396, k: 0.82, tilt: 0.9 }, { at: voice.on(2, 'one project') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(sN, { h: 90, du: 0, o: 1 }, { at: voice.on(2, 'one project') - 0.1, dur: 1.2, ease: ease.move });
  const oneP = tl.channel('oneP', 0);
  tl.tween(oneP, 1, { at: voice.on(2, 'one project') - 0.1, dur: 0.6, ease: ease.enter });
  const many = tl.channel('many', 0);
  tl.tween(many, 1, { at: voice.on(2, 'many environments') - 0.1, dur: 0.6, ease: ease.enter });
  const prodC = tl.channel('prodC', 0);
  tl.tween(prodC, 1, { at: voice.on(2, 'production') - 0.1, dur: 0.6, ease: ease.enter });
  const sS = tl.channel<Lay>('sS', { h: 90, du: 0, o: 0 });
  tl.tween(sS, { h: 180, du: 0, o: 1 }, { at: voice.on(2, 'many environments') - 0.1, dur: 1.0, ease: ease.move });
  const stageC = tl.channel('stageC', 0);
  tl.tween(stageC, 1, { at: voice.on(2, 'staging') - 0.1, dur: 0.6, ease: ease.enter });
  const sP = tl.channel<Lay>('sP', { h: 90, du: 0, o: 0 });
  tl.tween(sP, { h: 270, du: 0, o: 1 }, { at: voice.on(2, 'many environments') + 0.1, dur: 1.0, ease: ease.move });
  const prevC = tl.channel('prevC', 0);
  tl.tween(prevC, 1, { at: voice.on(2, 'preview') - 0.1, dur: 0.6, ease: ease.enter });
  const copies = tl.channel('copies', 0);
  tl.tween(copies, 1, { at: voice.on(2, 'every pull request') - 0.1, dur: 0.9, ease: ease.move });
  const stand = tl.channel('stand', 0);
  tl.tween(stand, 1, { at: voice.on(2, 'all standing') - 0.1, dur: 1.6, ease: ease.linear });
  const fkLbl = tl.channel('fkLbl', 0);
  tl.tween(fkLbl, 1, { at: voice.on(2, 'foreign key') - 0.1, dur: 0.6, ease: ease.enter });
  const at3 = voice.at(3);
  tl.tween(fkLbl, 0, { at: at3 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(oneP, 0, { at: at3 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(many, 0, { at: at3 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(fk, 0, { at: at3 - 0.3, dur: 0.5, ease: ease.move });

  // line 3: zoom on staging; a beam reads variables (stops at the sheet) and instructions (falls through to the slab)
  tl.tween(sN, { h: 90, du: -1150, o: 0 }, { at: at3, dur: 1.2, ease: ease.move });
  tl.tween(sP, { h: 270, du: 1150, o: 0 }, { at: at3, dur: 1.2, ease: ease.move });
  tl.tween(copies, 0, { at: at3, dur: 0.6, ease: ease.move });
  tl.tween(sS, { h: 150, du: 0, o: 1 }, { at: at3, dur: 1.4, ease: ease.move });
  tl.tween(view, { cx: 640, cy: 396, k: 0.95, tilt: 0.9 }, { at: at3, dur: 1.4, ease: ease.move });
  const beam1 = tl.channel('beam1', 0);
  tl.tween(beam1, 1, { at: voice.on(3, 'If the environment') - 0.1, dur: 1.1, ease: ease.draw });
  const win = tl.channel('win', 0);
  tl.tween(win, 1, { at: voice.on(3, 'it wins') - 0.1, dur: 0.6, ease: ease.enter });
  const beam2 = tl.channel('beam2', 0);
  tl.tween(beam2, 1, { at: voice.on(3, 'If it does not') - 0.1, dur: 1.4, ease: ease.draw });
  const inh = tl.channel('inh', 0);
  tl.tween(inh, 1, { at: voice.on(3, 'inherits') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4: staging overrides only the login; a preview only the URL
  const lblS = tl.channel('lblS', 0);
  tl.tween(lblS, 1, { at: voice.on(4, 'override just the login') - 0.1, dur: 0.6, ease: ease.enter });
  const pv = voice.on(4, 'preview');
  tl.tween(beam1, 0, { at: pv - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(beam2, 0, { at: pv - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(win, 0, { at: pv - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(inh, 0, { at: pv - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(view, { cx: 640, cy: 420, k: 0.86, tilt: 0.9 }, { at: pv - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(sP, { h: 270, du: 0, o: 1 }, { at: pv - 0.1, dur: 1.1, ease: ease.move });
  const lblP = tl.channel('lblP', 0);
  tl.tween(lblP, 1, { at: voice.on(4, 'override just the URL') - 0.1, dur: 0.6, ease: ease.enter });
  const onlyDiff = tl.channel('onlyDiff', 0);
  tl.tween(onlyDiff, 1, { at: voice.on(4, 'only what') - 0.1, dur: 0.7, ease: ease.enter });

  // line 5: no environments; runs read the defaults; no rows touched
  const at5 = voice.at(5);
  tl.tween(onlyDiff, 0, { at: at5 - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(lblS, 0, { at: voice.on(5, 'no environments') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(lblP, 0, { at: voice.on(5, 'no environments') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(sS, { h: 420, du: 0, o: 0 }, { at: voice.on(5, 'no environments') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(sP, { h: 560, du: 0, o: 0 }, { at: voice.on(5, 'no environments') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(view, { cx: 640, cy: 352, k: 1, tilt: 0.55 }, { at: voice.on(5, 'no environments') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(l1Out, 0, { at: voice.on(5, 'no environments') - 0.1, dur: 0.8, ease: ease.move });
  const noEnv = tl.channel('noEnv', 0);
  tl.tween(noEnv, 1, { at: voice.on(5, 'no environments') - 0.1, dur: 0.6, ease: ease.enter });
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(5, 'resolves') - 0.1, dur: voice.after(5, 'defaults') - voice.on(5, 'resolves') + 0.1, ease: ease.move });
  tl.tween(pass, 3, { at: voice.on(5, 'Existing') - 0.1, dur: voice.on(5, 'without') - voice.on(5, 'Existing') - 0.1, ease: ease.linear });
  const tick = tl.channel('tick', 0);
  tl.tween(tick, 1, { at: voice.on(5, 'without touching') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(noEnv, 0, { at: voice.on(5, 'without touching') - 0.1, dur: 0.4, ease: ease.move });
  const l5Out = tl.channel('l5Out', 0);
  tl.tween(l5Out, 1, { at: voice.end(5) + 0.5, dur: 0.6, ease: ease.move });

  // line 6: the stack moves left and fills again; runs record their environment in one nullable column
  const at6 = voice.at(6);
  tl.tween(view, { cx: 330, cy: 336, k: 0.6, tilt: 0.9 }, { at: at6 - 0.1, dur: 1.3, ease: ease.move });
  tl.set(sN, { h: 90, du: -1150, o: 0 }, at6 - 0.2);
  tl.set(prodC, 1, at6 - 0.2);
  tl.set(sS, { h: 180, du: -1150, o: 0 }, at6 - 0.2);
  tl.set(sP, { h: 270, du: -1150, o: 0 }, at6 - 0.2);
  tl.tween(sN, { h: 90, du: 0, o: 1 }, { at: at6 - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(sS, { h: 180, du: 0, o: 1 }, { at: at6 + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(sP, { h: 270, du: 0, o: 1 }, { at: at6 + 0.3, dur: 1.3, ease: ease.move });
  tl.tween(copies, 1, { at: at6 + 0.8, dur: 0.8, ease: ease.move });
  tl.set(stageC, 1, at6 - 0.2);
  tl.set(prevC, 1, at6 - 0.2);
  const names = tl.channel('names', 1);
  tl.tween(names, 0, { at: at6 - 0.2, dur: 0.4, ease: ease.move });
  const runs = tl.channel('runs', 0);
  tl.tween(runs, 1, { at: at6, dur: 0.9, ease: ease.linear });
  const tags = tl.channel('tags', 0);
  tl.tween(tags, 1, { at: voice.on(6, 'record') - 0.1, dur: 0.9, ease: ease.linear });
  const col = tl.channel('col', 0);
  tl.tween(col, 1, { at: voice.on(6, 'one nullable column') - 0.1, dur: 0.8, ease: ease.move });
  const nulls = tl.channel('nulls', 0);
  tl.tween(nulls, 1, { at: voice.on(6, 'Null means') - 0.1, dur: 0.7, ease: ease.enter });

  // line 7: the runs fold into a small row; a journey grid; every cell lit; one exclusion
  const at7 = voice.at(7);
  const compact = tl.channel('compact', 0);
  tl.tween(compact, 1, { at: voice.end(6) + 0.3, dur: 1.1, ease: ease.move });
  const grid = tl.channel('grid', 0);
  tl.tween(grid, 1, { at: at7 - 0.05, dur: 1.2, ease: ease.linear });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(7, 'Empty means') - 0.1, dur: 1.2, ease: ease.linear });
  const excl = tl.channel('excl', 0);
  tl.tween(excl, 1, { at: voice.on(7, 'One row') - 0.1, dur: 0.7, ease: ease.move });
  const card = tl.channel('card', 0);
  tl.tween(card, 1, { at: voice.on(7, 'stripe checkout') - 0.1, dur: 0.6, ease: ease.enter });

  // line 8: two new tables, one nullable column, the floor
  const new2 = tl.channel('new2', 0);
  tl.tween(new2, 1, { at: voice.on(8, 'Two new tables') - 0.1, dur: 0.7, ease: ease.enter });
  const nullCol = tl.channel('nullCol', 0);
  tl.tween(nullCol, 1, { at: voice.on(8, 'one nullable column') - 0.1, dur: 0.7, ease: ease.enter });
  const floor = tl.channel('floor', 0);
  tl.tween(floor, 1, { at: voice.on(8, 'floor') - 0.1, dur: 0.8, ease: ease.enter });

  return { tl, drift, view, slabO, fill, banner, sN, hdr, fields, shadow, fk, l1Out, oneP, many, prodC, stageC, prevC, sS, sP, copies, stand, fkLbl, beam1, win, beam2, inh, lblS, lblP, onlyDiff, noEnv, pass, tick, l5Out, names, runs, tags, col, nulls, compact, grid, lit, excl, card, new2, nullCol, floor };
}
const scene = buildScene();

// ── drawing parts ──────────────────────────────────────────────────────────
function Beam({ x, y0, y1, u, color, through }: { x: number; y0: number; y1: number; u: number; color: string; through?: number }) {
  if (u <= 0.01) return null;
  const y = lerp(y0, y1, clamp01(u));
  return (
    <g>
      <line x1={x} y1={y0} x2={x} y2={y} stroke={color} strokeOpacity={0.22} strokeWidth={16} strokeLinecap="round" />
      <line x1={x} y1={y0} x2={x} y2={y} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <path d={`M ${x - 11} ${y - 14} L ${x} ${y} L ${x + 11} ${y - 14}`} fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      {through !== undefined && u > 0.4 && <ellipse cx={x} cy={through} rx={22} ry={8} fill="none" stroke={color} strokeOpacity={0.8} strokeWidth={2.5} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.drift) * voice.duration;
  const v0 = s.get(S.view);
  const view: View = { ...v0, cy: v0.cy + Math.sin(t * 0.6) * 3 };
  const slabO = s.get(S.slabO);
  const fill = s.get(S.fill);
  const banner = s.get(S.banner);
  const sN = s.get(S.sN);
  const hdr = s.get(S.hdr);
  const fields = s.get(S.fields);
  const shadow = s.get(S.shadow);
  const fk = s.get(S.fk);
  const l1Out = s.get(S.l1Out);
  const oneP = s.get(S.oneP);
  const many = s.get(S.many);
  const prodC = s.get(S.prodC);
  const stageC = s.get(S.stageC);
  const prevC = s.get(S.prevC);
  const sS = s.get(S.sS);
  const sP = s.get(S.sP);
  const copies = s.get(S.copies);
  const stand = s.get(S.stand);
  const fkLbl = s.get(S.fkLbl);
  const beam1 = s.get(S.beam1);
  const win = s.get(S.win);
  const beam2 = s.get(S.beam2);
  const inh = s.get(S.inh);
  const lblS = s.get(S.lblS);
  const lblP = s.get(S.lblP);
  const onlyDiff = s.get(S.onlyDiff);
  const noEnv = s.get(S.noEnv);
  const pass = s.get(S.pass);
  const tick = s.get(S.tick);
  const l5Out = s.get(S.l5Out);
  const names = s.get(S.names);
  const runs = s.get(S.runs);
  const tags = s.get(S.tags);
  const col = s.get(S.col);
  const nulls = s.get(S.nulls);
  const compact = s.get(S.compact);
  const grid = s.get(S.grid);
  const lit = s.get(S.lit);
  const excl = s.get(S.excl);
  const card = s.get(S.card);
  const new2 = s.get(S.new2);
  const nullCol = s.get(S.nullCol);
  const floor = s.get(S.floor);

  const k = view.k;
  const bob = (i: number) => Math.sin(t * 0.9 + i * 1.7) * 4;

  // which slot is being read right now
  const passX = (i: number) => lerp(170, 1110, clamp01(pass - i));
  const slotLit = COLS.map((c, ci) => {
    const [sx] = proj(view, c, 0);
    let m = 0;
    for (let i = 0; i < 3; i++) {
      const p = pass - i;
      if (p > 0 && p < 1) m = Math.max(m, clamp01(1 - Math.abs(passX(i) - sx) / 110));
    }
    if (ci === 1) m = Math.max(m, clamp01(inh * 1.2) * (1 - l5Out));
    return Math.max(m, floor * 0.6);
  });

  // values in the slots: shown alone on the slab, hidden while sheets crowd above it
  const valO = (i: number) => clamp01(fill - i) * (1 - Math.max(sS.o, sP.o, l1Out)) * (1 - l5Out) * (1 - compact);
  const instrO = Math.max(valO(1), inh * (1 - clamp01(lblP * 2)));

  const sheetColorN = mix(NEUTRAL, PROD, prodC);
  const colLabelO = slabO * clamp01(fill) * (1 - compact) * (1 - clamp01((0.75 - view.k) * 8));

  // the stack's sheets, bottom first
  const sheetList = [
    { key: 'n', lay: sN, color: sheetColorN, fill: [0, 0, 0], name: prodC > 0.5 ? 'production' : '' },
    { key: 's', lay: sS, color: mix(NEUTRAL, STAGE, stageC), fill: [0, 0, stageC], name: stageC > 0.5 ? 'staging' : '' },
    { key: 'p', lay: sP, color: mix(NEUTRAL, PREV, prevC), fill: [prevC, 0, 0], name: prevC > 0.5 ? 'preview' : '' },
  ];

  const leftOf = (h: number, du: number) => {
    const [x, y] = proj(view, -SW / 2 + du, 20, h);
    return [x - 22, y + 10] as [number, number];
  };

  // run table → compact row
  const runPos = (i: number): [number, number] => {
    const full: [number, number] = [RUN_X, RUN_Y0 + i * RUN_DY];
    const mini: [number, number] = [MINI_X0 + Math.min(i, 3) * MINI_DX, MINI_Y];
    return [lerp(full[0], mini[0], compact), lerp(full[1], mini[1], compact)];
  };

  const gridO = clamp01(grid * 2);

  return (
    <g>
      {/* the defaults slab */}
      <Slab view={view} w={SW} d={SD} uid={UID} opacity={slabO} glow={floor + bump(stand) * 0.5}>
        {SLOTS.map((r, i) => (
          <Slot key={i} {...r} lit={Math.max(slotLit[i], bump((fill - i) * 1.2) * 0.8)} empty={fill < i + 0.2} />
        ))}
      </Slab>

      {/* column names on the slab's front strip */}
      {COLS.map((c, i) => {
        const [x, y] = proj(view, c, 120, 0);
        return <Label key={i} x={x} y={y + 9} text={COL_NAMES[i]} size={26} color="#d6ebff" weight={700} opacity={colLabelO * clamp01((fill - i) * 2)} />;
      })}

      {/* the values on the slab */}
      {(() => {
        const [ux, uy] = proj(view, COLS[0], -14);
        const [ix, iy] = proj(view, COLS[1], -14);
        const [vx, vy] = proj(view, COLS[2], -14);
        return (
          <g>
            <Label x={ux} y={uy + 8} text="app.example.com" size={21} family={mono} color="#eaf5ff" weight={500} opacity={valO(0)} />
            <Label x={ix} y={iy - 4} text="check the" size={24} color="#eaf5ff" weight={600} opacity={instrO} />
            <Label x={ix} y={iy + 24} text="main flows" size={24} color="#eaf5ff" weight={600} opacity={instrO} />
            <Label x={vx} y={vy - 4} text="login_email =" size={20} family={mono} color="#eaf5ff" weight={500} opacity={valO(2)} />
            <Label x={vx} y={vy + 22} text="qa@example.com" size={20} family={mono} color="#eaf5ff" weight={500} opacity={valO(2)} />
          </g>
        );
      })()}
      <Label x={view.cx + (SW / 2) * k + 26} y={view.cy + 70} text="an example" size={22} color={DIM} anchor="start" opacity={clamp01(fill) * (1 - clamp01(sN.o * 3)) * (view.k > 0.95 ? 1 : 0) * (1 - l5Out)} weight={500} />
      <Label x={640} y={view.cy - SD * 0.5 * k * 0.84 - 46} text="project-wide defaults" size={36} color={BLUE_LIT} opacity={banner} weight={750} />

      {/* threads: each sheet's link down into the project (foreign key), and the drop lines that shadow the slots */}
      {sheetList.map((sh, i) => {
        if (sh.lay.o <= 0.01) return null;
        const u = -SW / 2 + 26 + i * 18 + sh.lay.du;
        const [x1, y1] = proj(view, u, SD / 2 - 24, sh.lay.h + bob(i));
        const [x2, y2] = proj(view, u, SD / 2 - 24, 0);
        const o = Math.max(fk, bump(stand * 1.6 - i * 0.25)) * sh.lay.o;
        if (o <= 0.01) return null;
        return (
          <g key={sh.key} opacity={o}>
            <line x1={x1} y1={y1} x2={lerp(x1, x2, i === 0 ? fk : 1)} y2={lerp(y1, y2, i === 0 ? fk : 1)} stroke={mix(sh.color, '#ffffff', 0.4)} strokeWidth={3} />
            <circle cx={x2} cy={y2} r={6} fill={BLUE_LIT} />
          </g>
        );
      })}
      {shadow > 0.01 &&
        COLS.map((c, i) => {
          const [x1, y1] = proj(view, c, -14, sN.h + bob(0));
          const [, y2] = proj(view, c, -14, 0);
          return <line key={i} x1={x1} y1={y1 + 46 * k * 0.6} x2={x1} y2={lerp(y1 + 46 * k * 0.6, y2, shadow)} stroke="#e2e8f0" strokeOpacity={0.7 * Math.min(1, shadow * 2)} strokeWidth={2.5} strokeDasharray="5 7" />;
        })}

      {/* the sheets */}
      {sheetList.map((sh, i) => {
        const n = sh.key === 'p' ? 3 : 1;
        return Array.from({ length: n }, (_, j) => {
          const cu = j === 0 ? 1 : clamp01(copies * 2 - (j - 1) * 0.6);
          if (j > 0 && cu <= 0.01) return null;
          const h = sh.lay.h + bob(i) + j * 16 * cu;
          return (
            <Sheet
              key={`${sh.key}${j}`}
              view={view}
              w={SW}
              d={SD}
              h={h}
              du={sh.lay.du + j * 14 * cu}
              color={sh.color}
              fields={SLOTS}
              fill={sh.key === 'n' ? [0, 0, 0] : sh.fill}
              dash={sh.key === 'n' ? fields * (1 - prodC * 0.5) : 0.6}
              opacity={sh.lay.o * (j === 0 ? 1 : cu * 0.9)}
              lit={sh.key === 's' ? beam1 : 0}
            />
          );
        }).reverse();
      })}

      {/* the field names on the first sheet */}
      {fields > 0.01 &&
        prodC < 0.99 &&
        COLS.map((c, i) => {
          const [x, y] = proj(view, c, -14, sN.h + bob(0));
          return <Label key={i} x={x} y={y + 9} text={COL_NAMES[i]} size={26} color={SOFT} weight={650} opacity={fields * (1 - l1Out) * sN.o} />;
        })}

      {/* the sheet's header: name · kind · trigger */}
      {(() => {
        if (sN.o <= 0.01 || prodC > 0.99) return null;
        const [x, y] = leftOf(sN.h + bob(0), sN.du);
        const parts = ['name', 'kind', 'trigger'];
        const shown = parts.filter((_, i) => hdr > i + 0.05);
        if (!shown.length) return null;
        return <Label x={x} y={y} text={shown.join(' · ')} size={28} color={SOFT} anchor="end" weight={700} opacity={(1 - l1Out) * clamp01(hdr * 3)} />;
      })()}

      {/* sheet names */}
      {sheetList.map((sh, i) => {
        if (sh.lay.o <= 0.01 || !sh.name) return null;
        const [x, y] = leftOf(sh.lay.h + bob(i), sh.lay.du);
        let text = sh.name;
        if (sh.key === 's' && lblS > 0.5) text = 'staging: login only';
        if (sh.key === 'p' && lblP > 0.5) text = 'preview: URL only';
        if (sh.key === 'p' && copies > 0.5 && lblP < 0.5) text = 'preview × every PR';
        const o = sh.lay.o * names * [prodC, stageC, prevC][i];
        return <Label key={sh.key} x={x} y={y} text={text} size={28} color={mix(sh.color, '#ffffff', 0.45)} anchor="end" weight={750} opacity={o} />;
      })}

      {/* foreign key, one project, many environments */}
      {(() => {
        const [x, y] = proj(view, -SW / 2 + 26, SD / 2 - 24, sN.h * 0.45);
        return (
          <g opacity={fkLbl}>
            <Label x={x - 24} y={y + 34} text="foreign key" size={28} color={SOFT} anchor="end" weight={750} />
            <Label x={x - 24} y={y + 62} text="a link to the project" size={22} color={DIM} anchor="end" weight={550} />
          </g>
        );
      })()}
      {(() => {
        const [x1, y1] = proj(view, SW / 2, 40, 0);
        const [x2, y2] = proj(view, SW / 2, 0, 250);
        return (
          <g>
            <Label x={x1 + 26} y={y1 + 18} text="one project" size={30} color={BLUE_LIT} anchor="start" weight={750} opacity={oneP} />
            <Label x={x2 + 56} y={y2 + 10} text="many environments" size={30} color={SOFT} anchor="start" weight={750} opacity={many} />
          </g>
        );
      })()}

      {/* the fallback chain: two beams read two fields */}
      {(() => {
        const [vx, vy] = proj(view, COLS[2], -14, sS.h + bob(1));
        const [ix, iy] = proj(view, COLS[1], -14, 0);
        const [, iyS] = proj(view, COLS[1], -14, sS.h + bob(1));
        return (
          <g>
            <Beam x={vx} y0={92} y1={vy - 20} u={beam1} color={STAGE_LIT} />
            {sS.o > 0.3 && <Label x={vx} y={vy + 9} text="login" size={26} color="#2a1a02" weight={800} opacity={sS.o * stageC * (sS.h < 300 ? 1 : 0)} />}
            <Label x={vx + 24} y={112} text="environment wins" size={30} color={STAGE_LIT} anchor="start" weight={750} opacity={win} />
            <Beam x={ix} y0={92} y1={iy - 48} u={beam2} color="#9fd2ff" through={iyS} />
            <Label x={ix - 24} y={112} text="empty: default shows through" size={28} color="#9fd2ff" anchor="end" weight={750} opacity={inh} />
          </g>
        );
      })()}
      <Label x={640} y={88} text="only what is different" size={36} color={SOFT} opacity={onlyDiff} weight={750} />

      {/* a project with no environments: runs read the defaults */}
      <Label x={640} y={112} text="no environments" size={34} color={SOFT} opacity={noEnv} weight={750} />
      {[0, 1, 2].map((i) => {
        const p = pass - i;
        if (p <= 0) return null;
        const next = pass - (i + 1);
        const o = clamp01(p * 6) * (i < 2 ? 1 - clamp01(next * 4) : 1) * (1 - l5Out);
        const tagged = clamp01((p - 0.75) * 5);
        return <RunToken key={i} x={passX(i)} y={178} r={19} tag="project defaults" color={GREY} opacity={o} tagSide="up" tagOpacity={tagged} />;
      })}
      {tick > 0.01 && (
        <g opacity={clamp01(tick * 2) * (1 - l5Out)}>
          <Tick x={448} y={104} s={1.3 * tick} color={OK} width={6} />
          <Label x={484} y={116} text="no rows touched" size={34} color={OK} anchor="start" weight={750} />
        </g>
      )}

      {/* runs record their environment */}
      {RUN_ROWS.map((r, i) => {
        const u = stag(runs, i, RUN_ROWS.length, 2);
        if (u <= 0.01) return null;
        const [x, y] = runPos(i);
        const o = u * (i >= 4 ? 1 - compact : 1);
        if (o <= 0.01) return null;
        const isNull = !r.tag;
        const tagU = isNull ? 0 : stag(tags, i, 3, 1);
        const nullU = isNull ? nulls : 0;
        const textO = 1 - compact;
        const pillW = lerp(isNull ? 200 : textWidth(r.tag, 24, 700) + 30, 24, compact);
        const px = lerp(RUN_COL_X, x + 20, compact);
        const color = isNull ? GREY : r.color;
        const glow = nullCol;
        return (
          <g key={i} opacity={o}>
            <RunToken x={x} y={y} r={lerp(16, 15, compact)} />
            {isNull && col > 0.01 && nullU < 0.99 && (
              <rect x={px} y={y - 17} width={pillW} height={34} rx={17} fill="none" stroke={GREY} strokeOpacity={col * (1 - nullU)} strokeWidth={2} strokeDasharray="6 6" />
            )}
            {(tagU > 0.01 || nullU > 0.01) && (
              <g opacity={Math.max(tagU, nullU)}>
                <rect x={px} y={y - 17} width={pillW} height={34} rx={17} fill={mix(color, '#0b1220', 0.5)} stroke={mix(color, '#ffffff', glow * 0.6)} strokeWidth={2.5 + glow * 1.5} />
                <Label x={px + pillW / 2} y={y + 8} text={isNull ? 'project defaults' : r.tag} size={22} color={mix(color, '#ffffff', 0.6)} weight={700} opacity={textO} />
              </g>
            )}
          </g>
        );
      })}
      {col > 0.01 && compact < 0.99 && (
        <g opacity={col * (1 - compact)}>
          <rect x={RUN_COL_X - 14} y={RUN_Y0 - 82 + (1 - col) * 20} width={400} height={RUN_DY * 6 + 72} rx={18} fill="none" stroke="#e2e8f0" strokeOpacity={0.55} strokeWidth={2.5} />
          <Label x={RUN_COL_X} y={RUN_Y0 - 44} text="environment_id" size={28} family={mono} color={SOFT} anchor="start" weight={600} />
          <Label x={RUN_COL_X + 268} y={RUN_Y0 - 44} text="nullable" size={22} color={DIM} anchor="start" weight={600} />
        </g>
      )}
      <Label x={RUN_X} y={RUN_Y0 - 44} text="runs" size={26} color={DIM} opacity={clamp01(runs * 3) * (1 - compact)} weight={650} />

      {/* journey exclusions */}
      {gridO > 0.01 && (
        <g>
          <Label x={(GRID_TILE_X + GRID_COLS[2]) / 2} y={96} text="journey exclusions" size={32} color={SOFT} opacity={gridO} weight={750} />
          <Label x={(GRID_TILE_X + GRID_COLS[2]) / 2} y={132} text={excl > 0.5 ? '1 row: checkout × production' : 'empty = runs everywhere'} size={24} color={excl > 0.5 ? RED : DIM} opacity={excl > 0.5 ? clamp01((excl - 0.5) * 4) : lit} weight={650} />
          {ENV_NAMES.map((n, ci) => (
            <Label key={n} x={GRID_COLS[ci]} y={176} text={n} size={22} color={mix(ENV_COLORS[ci], '#ffffff', 0.4)} weight={700} opacity={stag(grid, ci, 3, 2)} />
          ))}
          {JOURNEYS.map((j, ri) => {
            const u = stag(grid, ri, 4, 2);
            return (
              <g key={j}>
                <JourneyTile x={GRID_TILE_X - (1 - u) * 30} y={GRID_ROWS[ri]} name={j} opacity={u} card={j === 'checkout' ? card : 0} />
                {GRID_COLS.map((cx, ci) => {
                  const cl = stag(lit, ri * 3 + ci, 12, 3);
                  const isEx = ri === 2 && ci === 0;
                  const ex = isEx ? excl : 0;
                  const base = mix('#1e293b', ENV_COLORS[ci], 0.55 * cl);
                  return (
                    <g key={ci} opacity={u}>
                      <rect x={cx - 48} y={GRID_ROWS[ri] - 25} width={96} height={50} rx={12} fill={mix(base, '#4c0d1a', ex)} stroke={mix(mix('#334155', ENV_LIT[ci], cl), RED, ex)} strokeWidth={2 + ex} />
                      <Tick x={cx + 1} y={GRID_ROWS[ri] + 1} s={0.8} color="#f1f5f9" opacity={cl * (1 - ex)} width={4} />
                      <Cross x={cx} y={GRID_ROWS[ri]} s={0.9 * (0.6 + 0.4 * ex)} color={RED} opacity={ex} width={5} />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {new2 > 0.01 && (
            <rect x={GRID_TILE_X - TILE_W / 2 - 16} y={GRID_ROWS[0] - 70} width={GRID_COLS[2] + 64 - (GRID_TILE_X - TILE_W / 2)} height={GRID_ROWS[3] - GRID_ROWS[0] + 110} rx={20} fill="none" stroke={BLUE_LIT} strokeOpacity={new2} strokeWidth={3} />
          )}
        </g>
      )}

      {/* line 8: what changed */}
      {new2 > 0.01 && (
        <g opacity={new2}>
          {(() => {
            const [x0, y0] = proj(view, -SW / 2 - 20, -SD / 2 - 20, 270 + 60);
            const [x1, y1] = proj(view, SW / 2 + 20, SD / 2 + 20, 80);
            return <rect x={Math.min(x0, x1) - 10} y={Math.min(y0, y1) - 10} width={Math.abs(x1 - x0) + 20} height={Math.abs(y1 - y0) + 10} rx={20} fill="none" stroke={BLUE_LIT} strokeWidth={3} />;
          })()}
          <Label x={640} y={62} text="2 new tables" size={36} color={BLUE_LIT} weight={800} />
        </g>
      )}
      <Label x={MINI_X0 - 40} y={MINI_Y + 10} text="1 nullable column" size={28} color={SOFT} anchor="end" opacity={nullCol} weight={750} />
      <Label x={view.cx} y={view.cy + 112} text="defaults = the floor" size={30} color={BLUE_LIT} opacity={floor} weight={750} />
    </g>
  );
}

export const vizScene = () => scene;
