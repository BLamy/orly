// The Masked Mechanism, chapter 3: one 8×8 slab of cells; blanks are cut into it in turn, and each blank is a question.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  C, COL, CastDefs, Check, Cross, CurveArrow, Label, Pool, Strip, TaskSlots, Tile, Arrow, bump, clamp, lerp, mix, smooth, stag,
  tokenHeights, MONO,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'limix-2-contextual-mechanism-3';

const N = 8;
const NCTX = 5;
const HUES = [COL.age, COL.income, COL.city, COL.balance, COL.visits, '#f472b6', '#a3e635', '#94a3b8'];
const TW = 80;
const TH = 38;
const SX = 90;
const SY = 47;
const QG = 16;
const W = N * TW + (N - 1) * (SX - TW);
const H = N * TH + (N - 1) * (SY - TH) + QG;
const HOME = { x: 130 + W / 2, y: 120 + H / 2, s: 1 };
const TOK = Array.from({ length: N * N }, (_, i) => tokenHeights(14, 300 + i));

// made-up reconstructed values (an example)
const COL_VALS = ['4', '7', '2']; // column 5, query rows 5–7
const BLOCK = [[5, 2], [5, 3], [5, 4], [6, 2], [6, 3], [6, 4]] as const;
const BLOCK_VALS = ['3', '8', '5', '6', '1', '9'];
const ANSWERS = ['4', '9', '1'];
const CENTER: [number, number] = [3, 4];

interface Tab { x: number; y: number; s: number }

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const tab = tl.channel<Tab>('tab', HOME);
  const life = ch('life');
  const appear = ch('appear');
  const example = ch('example');
  const fixedQ = ch('fixedQ');
  const qcol = ch('qcol', 7); // which column the question points at
  const changeLbl = ch('changeLbl');
  const divide = ch('divide');
  const ctxOn = ch('ctxOn');
  const qryOn = ch('qryOn');
  const hideE = ch('hideE');
  const badgeE = ch('badgeE');
  const hideC = ch('hideC');
  const arrowsC = ch('arrowsC');
  const fillC = ch('fillC');
  const hideB = ch('hideB');
  const thumbs = ch('thumbs');
  const repeatX = ch('repeatX');
  const layers = ch('layers');
  const shallow = ch('shallow');
  const fillB = ch('fillB');
  const target = ch('target');
  const slotsGlow = ch('slotsGlow');
  const maskT = ch('maskT');
  const tags = ch('tags');
  const heads = ch('heads');
  const gate = ch('gate');
  const ctxArrows = ch('ctxArrows');
  const answers = ch('answers');
  const newRow = ch('newRow');
  const same = ch('same');
  const iface = ch('iface');
  const out1 = ch('out1');
  const out2 = ch('out2');
  const out3 = ch('out3');
  const noUpd = ch('noUpd');
  const center = ch('center');
  const rays = ch('rays');
  const fill9 = ch('fill9');
  const finalLbl = ch('finalLbl');
  const lbl = {
    fixed: ch('lFixed'), ctx: ch('lCtx'), qry: ch('lQry'), one: ch('lOne'), col: ch('lCol'),
    mixed: ch('lMixed'), early: ch('lEarly'), same: ch('lSame'), tag: ch('lTag'), only: ch('lOnly'),
  };

  tl.tween(life, D * 0.3, { at: 0, dur: D, ease: ease.linear });

  // 0 — one fixed question, then the question keeps changing
  tl.tween(appear, 1, { at: 0, dur: 0.9, ease: ease.enter });
  tl.tween(example, 1, { at: 0.5, dur: 0.5 });
  tl.tween(fixedQ, 1, { at: voice.on(0, 'one') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(lbl.fixed, 1, { at: voice.on(0, 'one'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl.fixed, 0, { at: voice.on(0, 'keeps') - 0.3, dur: 0.3 });
  const k0 = voice.on(0, 'keeps');
  tl.tween(qcol, 0, { at: k0, dur: 0.45, ease: ease.move });
  tl.tween(qcol, 4, { at: k0 + 0.55, dur: 0.4, ease: ease.move });
  tl.tween(qcol, 2, { at: k0 + 1.05, dur: 0.35, ease: ease.move });
  tl.tween(qcol, 6, { at: k0 + 1.5, dur: 0.4, ease: ease.move });
  tl.tween(changeLbl, 1, { at: k0, dur: 0.5, ease: ease.enter });
  const e0 = voice.end(0);
  tl.tween(fixedQ, 0, { at: e0 + 0.25, dur: 0.5 });
  tl.tween(changeLbl, 0, { at: e0 + 0.25, dur: 0.4 });

  // 1 — context rows and query rows
  tl.tween(divide, 1, { at: voice.on(1, 'divides') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(ctxOn, 1, { at: voice.on(1, 'context'), dur: 0.6, ease: ease.enter });
  tl.tween(lbl.ctx, 1, { at: voice.on(1, 'context'), dur: 0.5, ease: ease.enter });
  tl.tween(qryOn, 1, { at: voice.on(1, 'query'), dur: 0.6, ease: ease.enter });
  tl.tween(lbl.qry, 1, { at: voice.on(1, 'query'), dur: 0.5, ease: ease.enter });
  const e1 = voice.end(1);
  tl.tween(lbl.ctx, 0, { at: e1 + 0.25, dur: 0.4 });
  tl.tween(lbl.qry, 0, { at: e1 + 0.25, dur: 0.4 });

  // 2 — hide one entry; its column badge stays
  tl.tween(hideE, 1, { at: voice.on(2, 'hide'), dur: 0.7, ease: ease.move });
  tl.tween(lbl.one, 1, { at: voice.on(2, 'hide'), dur: 0.5, ease: ease.enter });
  tl.tween(badgeE, 1, { at: voice.on(2, 'column') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lbl.col, 1, { at: voice.on(2, 'column'), dur: 0.5, ease: ease.enter });
  const e2 = voice.end(2);
  tl.tween(lbl.one, 0, { at: e2 + 0.2, dur: 0.4 });
  tl.tween(lbl.col, 0, { at: e2 + 0.2, dur: 0.4 });
  tl.tween(badgeE, 0, { at: e2 + 0.3, dur: 0.5 });
  tl.tween(hideE, 0, { at: voice.at(3) - 0.2, dur: 0.6, ease: ease.move });

  // 3 — hide a whole query column; evidence comes from the row and the context; every blank refills
  tl.tween(hideC, 1, { at: voice.on(3, 'entire') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(arrowsC, 1, { at: voice.on(3, 'remaining'), dur: 0.9, ease: ease.draw });
  tl.tween(arrowsC, 2, { at: voice.on(3, 'context'), dur: 0.9, ease: ease.draw });
  tl.tween(fillC, 1, { at: voice.on(3, 'reconstruct'), dur: 0.9, ease: ease.move });
  const e3 = voice.end(3);
  tl.tween(arrowsC, 3, { at: e3 + 0.2, dur: 0.5 });
  tl.tween(hideC, 0, { at: voice.at(4) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(fillC, 0, { at: voice.at(4) - 0.1, dur: 0.6, ease: ease.move });

  // 4 — hide a block; three mask patterns, mixed; one repeated pattern is crossed out
  tl.tween(hideB, 1, { at: voice.on(4, 'hide') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(thumbs, 1, { at: voice.on(4, 'entry'), dur: 0.5, ease: ease.enter });
  tl.tween(thumbs, 2, { at: voice.on(4, 'column'), dur: 0.5, ease: ease.enter });
  tl.tween(thumbs, 3, { at: voice.on(4, 'block#2'), dur: 0.5, ease: ease.enter });
  tl.tween(lbl.mixed, 1, { at: voice.on(4, 'prevents'), dur: 0.5, ease: ease.enter });
  tl.tween(repeatX, 1, { at: voice.on(4, 'one') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(repeatX, 2, { at: voice.on(4, 'easy'), dur: 0.4, ease: ease.pop });
  const e4 = voice.end(4);
  tl.tween(thumbs, 0, { at: e4 + 0.25, dur: 0.5 });
  tl.tween(repeatX, 0, { at: e4 + 0.25, dur: 0.5 });
  tl.tween(lbl.mixed, 0, { at: e4 + 0.25, dur: 0.4 });

  // 5 — a shallow layer feeds reconstruction; the block returns as one patch
  tl.tween(layers, 1, { at: voice.at(5), dur: 0.9, ease: ease.enter });
  tl.tween(shallow, 1, { at: voice.on(5, 'shallow') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(lbl.early, 1, { at: voice.on(5, 'shallow'), dur: 0.5, ease: ease.enter });
  tl.tween(fillB, 1, { at: voice.on(5, 'return') - 0.1, dur: 0.8, ease: ease.move });
  const e5 = voice.end(5);
  tl.tween(layers, 0, { at: e5 + 0.2, dur: 0.5 });
  tl.tween(shallow, 0, { at: e5 + 0.2, dur: 0.4 });
  tl.tween(lbl.early, 0, { at: e5 + 0.2, dur: 0.4 });
  tl.tween(hideB, 0, { at: e5 + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(fillB, 0, { at: e5 + 0.3, dur: 0.6, ease: ease.move });

  // 6 — the target column; both tasks mask the query target; a tag and its own head
  const a6 = voice.at(6);
  tl.tween(tab, { x: 270, y: 330, s: 0.6 }, { at: a6 - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(target, 1, { at: a6 + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(slotsGlow, 1, { at: voice.on(6, 'final'), dur: 0.5, ease: ease.enter });
  tl.tween(slotsGlow, 0, { at: voice.on(6, 'classification'), dur: 0.5 });
  tl.tween(maskT, 1, { at: voice.on(6, 'mask'), dur: 0.6, ease: ease.move });
  tl.tween(lbl.same, 1, { at: voice.on(6, 'mask') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(6, 'task#2') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(lbl.tag, 1, { at: voice.on(6, 'tag'), dur: 0.5, ease: ease.enter });
  tl.tween(heads, 1, { at: voice.on(6, 'own') - 0.1, dur: 0.6, ease: ease.enter });
  const e6 = voice.end(6);
  for (const c of [tags, heads, lbl.same, lbl.tag, target, maskT]) tl.tween(c, 0, { at: e6 + 0.2, dur: 0.5 });
  tl.tween(tab, HOME, { at: e6 + 0.3, dur: 1.0, ease: ease.move });

  // 7 — query rows never talk to each other; answers stay when a query enters or leaves
  tl.tween(answers, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(gate, 1, { at: voice.on(7, 'never') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(lbl.only, 1, { at: voice.on(7, 'never'), dur: 0.5, ease: ease.enter });
  tl.tween(ctxArrows, 1, { at: voice.on(7, 'fixed'), dur: 0.9, ease: ease.draw });
  tl.tween(same, 1, { at: voice.on(7, 'unchanged'), dur: 0.5, ease: ease.enter });
  tl.tween(newRow, 1, { at: voice.on(7, 'enter') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(newRow, 2, { at: voice.on(7, 'leave') - 0.05, dur: 0.5, ease: ease.move });
  const e7 = voice.end(7);
  for (const c of [answers, gate, lbl.only, ctxArrows, same]) tl.tween(c, 0, { at: e7 + 0.2, dur: 0.5 });

  // 8 — one conditional interface, three outputs
  tl.tween(tab, { x: 230, y: 320, s: 0.5 }, { at: e7 + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(iface, 1, { at: voice.on(8, 'one') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(out1, 1, { at: voice.on(8, 'class'), dur: 0.7, ease: ease.move });
  tl.tween(out2, 1, { at: voice.on(8, 'numeric'), dur: 0.7, ease: ease.move });
  tl.tween(out3, 1, { at: voice.on(8, 'missing-value'), dur: 0.7, ease: ease.move });
  tl.tween(noUpd, 1, { at: voice.on(8, 'without'), dur: 0.5, ease: ease.enter });
  const e8 = voice.end(8);
  for (const c of [iface, out1, out2, out3, noUpd]) tl.tween(c, 0, { at: e8 + 0.15, dur: 0.5 });
  tl.tween(tab, HOME, { at: e8 + 0.2, dur: 0.9, ease: ease.move });

  // 9 — one blank at the centre is a question; every other cell answers it
  tl.tween(center, 1, { at: voice.at(9), dur: 0.6, ease: ease.move });
  tl.tween(rays, 1, { at: voice.on(9, 'question') - 0.1, dur: 1.6, ease: ease.draw });
  tl.tween(finalLbl, 1, { at: voice.on(9, 'question'), dur: 0.6, ease: ease.enter });
  tl.tween(fill9, 1, { at: voice.on(9, 'generated'), dur: 0.8, ease: ease.move });

  return {
    tl, cam, tab, life, appear, example, fixedQ, qcol, changeLbl, divide, ctxOn, qryOn, hideE, badgeE, hideC, arrowsC, fillC,
    hideB, thumbs, repeatX, layers, shallow, fillB, target, slotsGlow, maskT, tags, heads, gate, ctxArrows, answers, newRow,
    same, iface, out1, out2, out3, noUpd, center, rays, fill9, finalLbl, lbl,
  };
}
const scene = buildScene();

function cellBox(r: number, c: number, t: Tab) {
  const x = t.x - (W * t.s) / 2 + c * SX * t.s;
  const y = t.y - (H * t.s) / 2 + (r * SY + (r >= NCTX ? QG : 0)) * t.s;
  return { x, y, w: TW * t.s, h: TH * t.s };
}

/** A tiny 8×8 grid with its masked cells in amber. */
function Thumb({ x, y, size, mask, opacity }: { x: number; y: number; size: number; mask: (r: number, c: number) => boolean; opacity: number }) {
  if (opacity <= 0.001) return null;
  const cell = size / N;
  const rects: JSX.Element[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const m = mask(r, c);
      rects.push(<rect key={r * N + c} x={x + c * cell + 1} y={y + r * cell + (r >= NCTX ? 4 : 0) + 1} width={cell - 2} height={cell - 2} rx={1.5} fill={m ? C.amber : r < NCTX ? '#3b4658' : '#2b3342'} />);
    }
  }
  return <g opacity={opacity}>{rects}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>): T => s.get(c);
  const t = g(scene.tab);
  const life = g(scene.life);
  const appear = g(scene.appear);
  const hideE = g(scene.hideE);
  const hideC = g(scene.hideC);
  const fillC = g(scene.fillC);
  const hideB = g(scene.hideB);
  const fillB = g(scene.fillB);
  const center = g(scene.center);
  const fill9 = g(scene.fill9);
  const ctxOn = g(scene.ctxOn);
  const qryOn = g(scene.qryOn);
  const qcol = g(scene.qcol);
  const fixedQ = g(scene.fixedQ);
  const arrowsC = g(scene.arrowsC);
  const badgeE = g(scene.badgeE);
  const newRow = g(scene.newRow);
  const rays = g(scene.rays);

  const band = ((life * 0.6) % 2.6) - 0.8;
  const tiles: JSX.Element[] = [];
  const strips: JSX.Element[] = [];
  const nums: JSX.Element[] = [];
  const numFont = 26 * t.s;

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const b = cellBox(r, c, t);
      const a = stag(appear, r + c, 2 * N - 1, 4);
      let blank = 0;
      let num = '';
      let numO = 0;
      if (r === 5 && c === 3) blank = Math.max(blank, hideE);
      if (c === 5 && r >= 5) {
        const h = stag(hideC, r - 5, 3, 2);
        const f = stag(fillC, r - 5, 3, 1);
        blank = Math.max(blank, h * (1 - f));
        if (f > 0) { num = COL_VALS[r - 5]; numO = Math.min(h, f); }
      }
      const bi = BLOCK.findIndex(([br, bc]) => br === r && bc === c);
      if (bi >= 0) {
        blank = Math.max(blank, hideB * (1 - fillB));
        if (fillB > 0) { num = BLOCK_VALS[bi]; numO = Math.min(hideB, fillB); }
      }
      const isCenter = r === CENTER[0] && c === CENTER[1] && center > 0.01;
      if (isCenter) continue;
      const u = (c / 7) * 0.6 + (r / 7) * 0.4;
      const sheen = Math.max(0, 1 - Math.abs(u - band) * 3.5);
      // the column the question points at (line 0)
      const qOn = fixedQ > 0 ? fixedQ * clamp(1 - Math.abs(c - qcol)) : 0;
      let glow = qOn * 0.8;
      let glowColor: string = C.amber;
      if (numO > 0.01) { glow = Math.max(glow, numO); glowColor = C.good; }
      const rim = r < NCTX ? mix(C.red, C.teal, ctxOn * 0.0) : C.red;
      const hue = HUES[c];
      const isE = r === 5 && c === 3;
      tiles.push(
        <Tile key={`${r}-${c}`} id={ID} x={b.x} y={b.y + 6 * (1 - a)} w={b.w} h={b.h} hue={hue} blank={blank} opacity={a}
          glow={glow} glowColor={glowColor} sheen={sheen} rim={rim} dim={Math.max(r >= NCTX ? qryOn * 0.25 : 0, rays * 0.55)}
          badge={isE && badgeE > 0.3 ? 'col 4' : undefined} badgeSize={isE && badgeE > 0.3 ? 18 : undefined} />,
      );
      const so = a * (1 - blank) * (1 - numO) * (r >= NCTX ? 1 - qryOn * 0.35 : 1);
      if (so > 0.01 && b.w > 30) {
        strips.push(<Strip key={`s${r}-${c}`} x={b.x + 10 * t.s} y={b.y + 6 * (1 - a) + b.h / 2} w={b.w - 20 * t.s} h={b.h * 0.55} heights={TOK[r * N + c]} color={mix(hue, '#ffffff', 0.3)} opacity={so * 0.7} />);
      }
      if (numO > 0.01) {
        nums.push(<Label key={`n${r}-${c}`} x={b.x + b.w / 2} y={b.y + b.h / 2 + numFont * 0.36} size={numFont} anchor="middle" mono weight={700} opacity={numO}>{num}</Label>);
      }
    }
  }

  const top = cellBox(0, 0, t);
  const bot = cellBox(N - 1, 0, t);
  const left = top.x;
  const right = cellBox(0, N - 1, t).x + TW * t.s;
  const plate = { x: left - 18 * t.s, y: top.y - 18 * t.s, w: right - left + 36 * t.s, h: bot.y + TH * t.s - top.y + 36 * t.s };
  const divY = (cellBox(NCTX - 1, 0, t).y + TH * t.s + cellBox(NCTX, 0, t).y) / 2;

  // line 0: arrows from every other column into the question column
  const qx = cellBox(0, 0, t).x + qcol * SX * t.s + (TW * t.s) / 2;
  const qArrows = fixedQ > 0.01 ? Array.from({ length: N }, (_, c) => {
    const x1 = cellBox(0, c, t).x + (TW * t.s) / 2;
    if (Math.abs(x1 - qx) < 30) return null;
    const y1 = top.y - 14;
    return <CurveArrow key={c} x1={x1} y1={y1} cx={(x1 + qx) / 2} cy={y1 - 30 - Math.abs(x1 - qx) * 0.12} x2={qx + (x1 < qx ? -10 : 10)} y2={y1 - 4} p={fixedQ} color={C.amber} width={2.6} head={10} opacity={0.9} />;
  }) : null;

  // line 3: evidence arrows into the hidden column
  const colArrows: JSX.Element[] = [];
  if (arrowsC > 0.01) {
    const rowP = clamp(arrowsC);
    const ctxP = clamp(arrowsC - 1);
    const fade = arrowsC > 2 ? 3 - arrowsC : 1;
    for (let r = 5; r < N; r++) {
      const b = cellBox(r, 5, t);
      const a0 = cellBox(r, 2, t);
      colArrows.push(<Arrow key={`ra${r}`} x1={a0.x + a0.w / 2} y1={b.y + b.h / 2} x2={b.x - 4} y2={b.y + b.h / 2} p={rowP} color={C.ink} width={3} head={11} opacity={fade * 0.9} />);
    }
    const c0 = cellBox(1, 5, t);
    const c1 = cellBox(5, 5, t);
    colArrows.push(<Arrow key="ca" x1={c0.x + c0.w / 2} y1={c0.y + 6} x2={c1.x + c1.w / 2} y2={c1.y - 4} p={ctxP} color={C.teal} width={5} head={16} opacity={fade} />);
  }

  // line 5: the layer stack beside the table
  const layers = g(scene.layers);
  const shallowP = g(scene.shallow);
  const stackX = 930;
  const stackEls: JSX.Element[] = [];
  if (layers > 0.01) {
    for (let k = 0; k < 24; k++) {
      const y = 500 - k * 15;
      const a = stag(layers, k, 24, 6);
      const lit = k === 2 ? shallowP : 0;
      stackEls.push(
        <path key={k} d={`M${stackX},${y} L${stackX + 200},${y} L${stackX + 240},${y - 10} L${stackX + 40},${y - 10} Z`}
          fill={mix('#232c3e', C.good, lit * 0.8)} stroke={mix('#46536b', C.good, lit)} strokeWidth={1.2} opacity={a} />,
      );
    }
  }

  // line 6: the target column and its two tagged copies
  const target = g(scene.target);
  const maskT = g(scene.maskT);
  const tags = smooth(g(scene.tags));
  const headsA = g(scene.heads);
  const tgx = right + 14 * t.s;
  const tgw = 96 * t.s;

  // line 7: the gate between query rows, the context arrows, the answers
  const gateA = g(scene.gate);
  const ctxA = g(scene.ctxArrows);
  const ansA = g(scene.answers);
  const sameA = g(scene.same);

  // line 8: interface
  const iface = g(scene.iface);
  const o1 = g(scene.out1);
  const o2 = g(scene.out2);
  const o3 = g(scene.out3);
  const box = { x: 520, y: 250, w: 220, h: 140 };

  // line 9: rays from every other cell into the centre
  const cb = cellBox(CENTER[0], CENTER[1], t);
  const ccx = cb.x + cb.w / 2;
  const ccy = cb.y + cb.h / 2;
  const rayEls: JSX.Element[] = [];
  const dots: JSX.Element[] = [];
  if (rays > 0.01) {
    let k = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (r === CENTER[0] && c === CENTER[1]) continue;
        const b = cellBox(r, c, t);
        const x1 = b.x + b.w / 2;
        const y1 = b.y + b.h / 2;
        const d = Math.hypot(x1 - ccx, y1 - ccy);
        const p = clamp(rays * 1.6 - d / 700);
        const ex = lerp(x1, ccx, p);
        const ey = lerp(y1, ccy, p);
        rayEls.push(<line key={`r${k}`} x1={x1} y1={y1} x2={ex} y2={ey} stroke={mix(C.amber, '#ffffff', 0.35)} strokeWidth={1.6} opacity={0.5 * (1 - fill9 * 0.3)} />);
        if (p >= 1) {
          const ph = (life * 1.2 + k * 0.137) % 1;
          dots.push(<circle key={`d${k}`} cx={lerp(x1, ccx, ph)} cy={lerp(y1, ccy, ph)} r={2.6} fill={C.amber} opacity={0.9 * (1 - ph * 0.5)} />);
        }
        k++;
      }
    }
  }

  const ex = g(scene.example);
  const L = scene.lbl;

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs id={ID} />
      <Pool id={ID} x={t.x} y={t.y} rx={W * t.s * 0.8} ry={H * t.s * 0.9} opacity={0.85 + 0.15 * Math.sin(life * 0.8)} />
      {/* the slab */}
      <g opacity={appear}>
        <rect x={plate.x + 8} y={plate.y + 10} width={plate.w} height={plate.h} rx={16 * t.s} fill="#080b12" />
        <rect x={plate.x} y={plate.y} width={plate.w} height={plate.h} rx={16 * t.s} fill="#151b29" stroke="#3a465c" strokeWidth={2} />
      </g>
      {ctxOn > 0.01 && <rect x={plate.x + 6 * t.s} y={top.y - 10 * t.s} width={plate.w - 12 * t.s} height={divY - top.y + 4 * t.s} rx={10} fill="none" stroke={C.teal} strokeWidth={2.5} opacity={ctxOn} />}
      {qryOn > 0.01 && <rect x={plate.x + 6 * t.s} y={divY + 4 * t.s} width={plate.w - 12 * t.s} height={bot.y + TH * t.s + 10 * t.s - divY - 4 * t.s} rx={10} fill="none" stroke={C.amber} strokeWidth={2.5} opacity={qryOn} />}
      {g(scene.divide) > 0.01 && (
        <line x1={plate.x - 10} y1={divY} x2={lerp(plate.x - 10, plate.x + plate.w + 10, g(scene.divide))} y2={divY} stroke={C.ink} strokeWidth={2.5} strokeDasharray="8 6" opacity={1 - Math.max(ctxOn, qryOn) * 0.6} />
      )}
      {tiles}
      {strips}
      {nums}
      {rayEls}
      {dots}
      {center > 0.01 && (() => {
        const u = smooth(center);
        const w = lerp(cb.w, 128, u);
        const h = lerp(cb.h, 64, u);
        const x = ccx - w / 2;
        const y = ccy - h / 2;
        return (
          <g>
            <ellipse cx={ccx} cy={ccy} rx={w * 1.1} ry={h * 1.3} fill={`url(#${ID}-amberglow)`} opacity={u * (0.7 + 0.3 * Math.sin(life * 5))} />
            <Tile id={ID} x={x} y={y} w={w} h={h} hue={HUES[CENTER[1]]} blank={1 - clamp(fill9 * 2)} glow={Math.max(u * 0.7, fill9)} glowColor={mix(C.amber, C.good, fill9)} fontSize={34} badgeSize={18} />
            {fill9 > 0.5 && <Label x={ccx} y={ccy + 13} size={36} anchor="middle" mono weight={800} opacity={clamp(fill9 * 2 - 1)}>6</Label>}
          </g>
        );
      })()}

      {/* line 0 */}
      {qArrows}
      {fixedQ > 0.01 && (
        <g opacity={fixedQ}>
          <rect x={qx - 22} y={top.y - 88} width={44} height={40} rx={10} fill="#3a2a06" stroke={C.amber} strokeWidth={2.5} />
          <Label x={qx} y={top.y - 58} size={28} anchor="middle" color={C.amber} weight={800}>?</Label>
        </g>
      )}

      {colArrows}

      {/* line 4: three mask patterns, and one repeated pattern crossed out */}
      {(() => {
        const th = g(scene.thumbs);
        const rx = g(scene.repeatX);
        if (th <= 0.01 && rx <= 0.01) return null;
        const masks = [
          (r: number, c: number) => r === 6 && c === 1,
          (r: number, c: number) => c === 5 && r >= 5,
          (r: number, c: number) => r >= 5 && r <= 6 && c >= 2 && c <= 4,
        ];
        const names = ['entry', 'column', 'block'];
        const sz = 96;
        const rep = rx <= 1 ? rx : rx <= 2 ? 1 : 1;
        return (
          <g>
            {masks.map((m, i) => {
              const o = th <= 3 ? clamp(th - i) : 1;
              const x = 900 + i * 116;
              return (
                <g key={i}>
                  <Thumb x={x} y={150} size={sz} mask={m} opacity={o} />
                  <Label x={x + sz / 2} y={150 + sz + 38} size={24} anchor="middle" weight={700} opacity={o}>{names[i]}</Label>
                </g>
              );
            })}
            {[0, 1, 2].map((i) => (
              <Thumb key={`r${i}`} x={900 + i * 116} y={364} size={sz} mask={masks[0]} opacity={rep * 0.8} />
            ))}
            <Cross x={900 + 116 + sz / 2} y={364 + sz / 2 + 4} s={34} width={8} opacity={rx > 1 ? clamp(rx - 1) : 0} />
          </g>
        );
      })()}

      {/* line 5 */}
      {stackEls}
      {shallowP > 0.01 && (() => {
        const b = cellBox(5, 4, t);
        const y0 = 500 - 2 * 15 - 5;
        return <CurveArrow x1={stackX + 10} y1={y0} cx={stackX - 40} cy={y0 - 10} x2={b.x + b.w + 8} y2={b.y + b.h} p={shallowP} color={C.good} width={4} head={14} />;
      })()}

      {/* line 6: target column */}
      {target > 0.01 && (
        <g opacity={target}>
          <Label x={tgx + tgw / 2} y={top.y - 16} size={24} anchor="middle" color={C.violet} weight={700}>target</Label>
          {Array.from({ length: N }, (_, r) => {
            const b = cellBox(r, 0, t);
            if (r < NCTX) return <TaskSlots key={r} x={tgx} y={b.y} w={tgw} h={b.h} join={0} fill={0.55 + 0.45 * g(scene.slotsGlow)} glow={g(scene.slotsGlow)} />;
            return <Tile key={r} id={ID} x={tgx} y={b.y} w={tgw} h={b.h} blank={maskT} hue={C.violet} rim={C.violet} fontSize={20} />;
          })}
        </g>
      )}
      {tags > 0.01 && ['cls', 'reg'].map((tag, k) => {
        const y = 196 + k * 190;
        const x0 = 600;
        return (
          <g key={tag}>
            {[0, 1, 2].map((r) => {
              const src = cellBox(5 + r, 0, t);
              const bx = lerp(tgx, x0 + 92 + r * 66, tags);
              const by = lerp(src.y, y, tags);
              return <Tile key={r} id={ID} x={bx} y={by} w={lerp(tgw, 58, tags)} h={lerp(src.h, 50, tags)} blank={1} hue={C.violet} rim={C.violet} fontSize={26} opacity={tags} />;
            })}
            <g opacity={g(L.tag)}>
              <rect x={x0} y={y + 6} width={74} height={38} rx={19} fill={k ? '#123a35' : '#2a1d45'} stroke={k ? C.teal : C.violet} strokeWidth={2.5} />
              <Label x={x0 + 37} y={y + 34} size={24} anchor="middle" weight={700} color={k ? C.teal : C.violet}>{tag}</Label>
            </g>
            {headsA > 0.01 && (
              <g opacity={headsA}>
                <Arrow x1={x0 + 290} y1={y + 25} x2={x0 + 336} y2={y + 25} color={C.ink} width={3} head={11} />
                <rect x={x0 + 342} y={y - 10} width={260} height={70} rx={14} fill="#1c2434" stroke={C.ink} strokeWidth={2} />
                <Label x={x0 + 472} y={y + 34} size={26} anchor="middle" weight={700}>{k ? 'a number' : 'class probabilities'}</Label>
              </g>
            )}
          </g>
        );
      })}
      {g(L.same) > 0.01 && <Label x={tgx + tgw / 2} y={bot.y + TH * t.s + 44} size={26} anchor="middle" color={C.amber} weight={700} opacity={g(L.same)}>same blank target</Label>}
      {g(L.tag) > 0.01 && <Label x={600} y={150} size={26} color={C.dim} weight={600} opacity={g(L.tag)}>tag: cls or reg, own head</Label>}

      {/* line 7 */}
      {ansA > 0.01 && [5, 6, 7].map((r, k) => {
        const b = cellBox(r, 0, t);
        return (
          <g key={r} opacity={ansA}>
            <Arrow x1={right + 8} y1={b.y + b.h / 2} x2={right + 40} y2={b.y + b.h / 2} color={C.dim} width={2.5} head={9} />
            <rect x={right + 46} y={b.y - 2} width={56} height={b.h + 4} rx={10} fill="#1d2a24" stroke={mix(C.good, '#ffffff', 0.2 * bump(clamp((newRow > 1 ? newRow - 1 : newRow))))} strokeWidth={2.5} />
            <Label x={right + 74} y={b.y + b.h / 2 + 9} size={26} anchor="middle" mono weight={700}>{ANSWERS[k]}</Label>
          </g>
        );
      })}
      {newRow > 0.01 && newRow < 1.99 && (() => {
        const u = newRow <= 1 ? smooth(newRow) : 1 - smooth(newRow - 1);
        const y = cellBox(7, 0, t).y + SY * t.s + 6;
        return (
          <g opacity={u}>
            {Array.from({ length: N }, (_, c) => {
              const b = cellBox(7, c, t);
              return <Tile key={c} id={ID} x={b.x + (1 - u) * 60} y={y} w={b.w} h={b.h} hue={HUES[c]} />;
            })}
          </g>
        );
      })()}
      {gateA > 0.01 && (() => {
        const b5 = cellBox(5, 0, t);
        const b6 = cellBox(6, 0, t);
        const x = left - 30;
        return (
          <g opacity={gateA}>
            <CurveArrow x1={x + 6} y1={b5.y + b5.h / 2} cx={x - 34} cy={(b5.y + b6.y + b6.h) / 2} x2={x + 2} y2={b6.y + b6.h / 2} p={1} color={C.bad} width={3} head={10} />
            <Cross x={x - 18} y={(b5.y + b6.y + b6.h) / 2} s={10} width={5} />
          </g>
        );
      })()}
      {ctxA > 0.01 && [5, 6, 7].map((r, k) => {
        const b = cellBox(r, 0, t);
        const from = cellBox(2, 0, t);
        const x = left - 20;
        return <CurveArrow key={r} x1={x} y1={from.y + from.h / 2 + k * 8} cx={x - 70 - k * 14} cy={(from.y + b.y) / 2 + 30} x2={x + 2} y2={b.y + b.h / 2} p={ctxA} color={C.teal} width={3} head={11} opacity={0.95} />;
      })}

      {/* line 8: interface */}
      {iface > 0.01 && (
        <g opacity={iface}>
          <Arrow x1={cellBox(0, N - 1, t).x + TW * t.s + 18} y1={320} x2={box.x - 8} y2={320} color={C.dim} width={3} head={12} />
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={20} fill="#1a2234" stroke={C.ink} strokeWidth={2.5} />
          <Label x={box.x + box.w / 2} y={box.y + 62} size={26} anchor="middle" weight={700}>one conditional</Label>
          <Label x={box.x + box.w / 2} y={box.y + 96} size={26} anchor="middle" weight={700}>interface</Label>
          <Label x={box.x + box.w / 2} y={box.y + box.h + 40} size={24} anchor="middle" color={C.good} weight={700} opacity={g(scene.noUpd)}>no task-specific update</Label>
        </g>
      )}
      {o1 > 0.01 && (
        <g opacity={o1}>
          <CurveArrow x1={box.x + box.w + 6} y1={box.y + 30} cx={box.x + box.w + 60} cy={170} x2={850} y2={165} p={o1} color={C.dim} width={2.5} head={10} />
          {[0.62, 0.25, 0.13].map((v, i) => (
            <rect key={i} x={866 + i * 34} y={190 - 110 * v * smooth(o1)} width={26} height={110 * v * smooth(o1)} rx={3} fill={C.violet} />
          ))}
          <Label x={980} y={176} size={26} weight={700}>probabilities</Label>
        </g>
      )}
      {o2 > 0.01 && (
        <g opacity={o2}>
          <Arrow x1={box.x + box.w + 6} y1={320} x2={850} y2={320} p={o2} color={C.dim} width={2.5} head={10} />
          <path d={`M866,342 A40,40 0 0 1 946,342`} fill="none" stroke="#3a465c" strokeWidth={8} strokeLinecap="round" />
          <line x1={906} y1={342} x2={906 + 34 * Math.cos(Math.PI * (1 - 0.35 * smooth(o2)))} y2={342 - 34 * Math.sin(Math.PI * (1 - 0.35 * smooth(o2)))} stroke={C.teal} strokeWidth={4} strokeLinecap="round" />
          <Label x={980} y={334} size={26} weight={700}>a number</Label>
        </g>
      )}
      {o3 > 0.01 && (
        <g opacity={o3}>
          <CurveArrow x1={box.x + box.w + 6} y1={box.y + box.h - 30} cx={box.x + box.w + 60} cy={470} x2={850} y2={475} p={o3} color={C.dim} width={2.5} head={10} />
          {[0, 1, 2].map((i) => (
            <Tile key={i} id={ID} x={862 + i * 36} y={458} w={32} h={32} hue={null} glow={smooth(o3)} glowColor={C.good} />
          ))}
          <Label x={980} y={484} size={26} weight={700}>filled cells</Label>
        </g>
      )}

      {/* words on the right */}
      {ex > 0.01 && <Label x={1238} y={58} size={22} anchor="end" color={C.dim} weight={500} opacity={ex}>an example table</Label>}
      {g(L.fixed) > 0.01 && (
        <g opacity={g(L.fixed)}>
          <Label x={900} y={230} size={30} weight={700} color={C.amber}>one fixed question:</Label>
          <Label x={900} y={270} size={30} weight={700}>features → label</Label>
        </g>
      )}
      {g(scene.changeLbl) > 0.01 && (
        <g opacity={g(scene.changeLbl)}>
          <Label x={900} y={230} size={30} weight={700} color={C.amber}>the question</Label>
          <Label x={900} y={270} size={30} weight={700} color={C.amber}>keeps changing</Label>
        </g>
      )}
      {g(L.ctx) > 0.01 && (
        <g opacity={g(L.ctx)}>
          <Label x={900} y={220} size={30} weight={700} color={C.teal}>context rows:</Label>
          <Label x={900} y={258} size={30} weight={700}>values visible</Label>
        </g>
      )}
      {g(L.qry) > 0.01 && (
        <g opacity={g(L.qry)}>
          <Label x={900} y={420} size={30} weight={700} color={C.amber}>query rows:</Label>
          <Label x={900} y={458} size={30} weight={700}>infer what is hidden</Label>
        </g>
      )}
      {g(L.one) > 0.01 && <Label x={900} y={420} size={30} weight={700} color={C.amber} opacity={g(L.one)}>one cell hidden</Label>}
      {g(L.col) > 0.01 && <Label x={900} y={466} size={30} weight={700} color={HUES[3]} opacity={g(L.col)}>column badge stays</Label>}
      {g(scene.hideC) > 0.01 && arrowsC < 3 && (
        <g opacity={Math.min(hideC, s.t < voice.end(3) + 0.25 ? 1 : 0)}>
          <Label x={900} y={420} size={30} weight={700} color={C.amber}>a whole query</Label>
          <Label x={900} y={458} size={30} weight={700} color={C.amber}>column hidden</Label>
        </g>
      )}
      {g(L.mixed) > 0.01 && (
        <g opacity={g(L.mixed)}>
          <Label x={900} y={340} size={26} weight={700} color={C.dim}>mixed, so no easy shortcut</Label>
        </g>
      )}
      {g(L.early) > 0.01 && (
        <g opacity={g(L.early)}>
          <Label x={1180} y={468} size={24} weight={700} color={C.good}>early</Label>
          <Label x={1180} y={494} size={24} weight={700} color={C.good}>layer</Label>
          <Label x={930} y={130} size={26} weight={700}>cell detail still sharp</Label>
        </g>
      )}
      {g(L.only) > 0.01 && (
        <g opacity={g(L.only)}>
          <Label x={970} y={404} size={28} weight={700} color={C.teal}>query → context</Label>
          <Label x={970} y={438} size={28} weight={700} color={C.teal}>only</Label>
        </g>
      )}
      {sameA > 0.01 && (
        <g opacity={sameA}>
          <Check x={984} y={488} s={13} />
          <Label x={1008} y={498} size={28} weight={700} color={C.good}>answers stay</Label>
          <Label x={1008} y={532} size={28} weight={700} color={C.good}>the same</Label>
        </g>
      )}
      {g(scene.finalLbl) > 0.01 && (
        <g opacity={g(scene.finalLbl)}>
          <Label x={900} y={260} size={44} weight={800} color={C.amber}>a blank is</Label>
          <Label x={900} y={316} size={44} weight={800} color={C.amber}>a question</Label>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
