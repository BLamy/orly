// No Foreman Needed, chapter 1: one film strip of the half-built video program, replayed for three teams; only the
// team whose worker could hire fills its two gaps.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  BAND_Y,
  FONT,
  FilmStrip,
  Flag,
  INK,
  LEAD,
  Label,
  Lead,
  PIC_GAP,
  QUIET,
  RUST,
  SND_GAP,
  Worker,
  clamp,
  lerp,
  span,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const RUN_AT = voice.on(9, 'bet');

type Pose = { x: number; y: number; s: number; o: number };

// where the strip sits
const HOME: Pose = { x: 640, y: 320, s: 1, o: 1 };
const STACK: Pose[] = [
  { x: 600, y: 165, s: 0.5, o: 1 },
  { x: 600, y: 305, s: 0.5, o: 1 },
  { x: 600, y: 445, s: 0.5, o: 1 },
];
// one team at a time: a little to the right, so its name fits on the left
const FOCUS: Pose[] = [
  { x: 740, y: 330, s: 0.85, o: 1 },
  { x: 740, y: 368, s: 0.82, o: 1 },
  { x: 740, y: 330, s: 0.85, o: 1 },
];
// the end: the third team large, the other two small and dark on the right
// the other two each about a third of the stage wide, so their two gaps can be counted
const MAIN: Pose = { x: 380, y: 392, s: 0.6, o: 1 };
const CORNER: Pose[] = [
  { x: 1000, y: 302, s: 0.45, o: 1 },
  { x: 1000, y: 466, s: 0.45, o: 1 },
];
const gone = (p: Pose, dy: number): Pose => ({ x: p.x, y: p.y + dy, s: p.s * 0.9, o: 0 });

// each team's workers, standing on the band between the tracks
const TEAM1 = [-380, -290, -40, 75, 300, 395];
const FLAG1 = 3; // beside the picture gap
const TEAM2 = [-385, -80, 40, 290, 390];
const FLAG2 = 1; // beside the sound gap
const TEAM3 = [-380, 0, 300, 390];
const SPOT = 1; // between both gaps
const LEAD_ABOVE = { x: 0, y: -232 };
const LEAD_LEFT = { x: -500, y: 0 };

// hidden tests: twelve checks along the strip, four of them pass
const TICKS = Array.from({ length: 12 }, (_, i) => ({ x: 640 - 412 + i * 75, pass: [1, 4, 6, 10].includes(i) }));
const QUESTION = ['Who decides a team', 'needs one more worker?'];
const TEAM_NAMES = ['fixed-size team', 'orchestrator team', 'third team'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // ── line 0: the agents, the strip in outline, building begins
  const agents = tl.channel('agents', 0);
  tl.tween(agents, 1, { at: voice.on(0, 'agents') - 0.1, dur: 0.6, ease: ease.enter });
  const slide = tl.channel('slide', -1500);
  tl.tween(slide, 0, { at: voice.on(0, 'rebuild'), dur: 1.3, ease: ease.move });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(0, 'FFmpeg'), dur: 1.1, ease: ease.move });
  const title = tl.channel('title', 0);
  tl.tween(title, 1, { at: voice.on(0, 'rebuild') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(title, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const solid = tl.channel('solid', 0);
  tl.tween(solid, 1, { at: voice.on(0, 'writes code'), dur: 1.2, ease: ease.enter });
  const built = tl.channel('built', 0);
  tl.tween(built, 1, { at: voice.on(0, 'code'), dur: voice.on(2, 'needs') - voice.on(0, 'code'), ease: ease.linear });

  // ── line 1: manual only, no internet, hidden tests
  const manual = tl.channel('manual', 0);
  tl.tween(manual, 1, { at: voice.on(1, 'manual'), dur: 0.6, ease: ease.enter });
  const globe = tl.channel('globe', 0);
  tl.tween(globe, 1, { at: voice.on(1, 'No internet') - 0.1, dur: 0.5, ease: ease.enter });
  const cross = tl.channel('cross', 0);
  tl.tween(cross, 1, { at: voice.on(1, 'internet'), dur: 0.5, ease: ease.draw });
  const icons = tl.channel('icons', 1);
  tl.tween(icons, 0, { at: voice.on(1, 'Afterward'), dur: 0.5, ease: ease.enter });
  const ticks = tl.channel('ticks', 0);
  tl.tween(ticks, 1, { at: voice.on(1, 'hidden tests'), dur: 1.8, ease: ease.linear });
  const ticksOut = tl.channel('ticksOut', 1);
  tl.tween(ticksOut, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });

  // ── line 2: the builders spread out, two gaps open
  const settle = tl.channel('settle', 0);
  tl.tween(settle, 1, { at: voice.on(2, 'needs'), dur: 1.4, ease: ease.move });
  const gapP = tl.channel('gapP', 0);
  tl.tween(gapP, 1, { at: voice.on(2, 'MPEG-4'), dur: 0.7, ease: ease.enter });
  const gapS = tl.channel('gapS', 0);
  tl.tween(gapS, 1, { at: voice.on(2, 'AAC'), dur: 0.7, ease: ease.enter });
  const nameP = tl.channel('nameP', 0);
  tl.tween(nameP, 1, { at: voice.on(2, 'MPEG-4'), dur: 0.5, ease: ease.enter });
  const nameS = tl.channel('nameS', 0);
  tl.tween(nameS, 1, { at: voice.on(2, 'AAC'), dur: 0.5, ease: ease.enter });
  tl.tween(nameP, 0, { at: voice.on(3, 'three teams') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nameS, 0, { at: voice.on(3, 'three teams') - 0.1, dur: 0.4, ease: ease.enter });

  // ── poses of the three strips
  const pose = [0, 1, 2].map((i) =>
    tl.channel<Pose>(`pose${i}`, i === 0 ? HOME : { ...HOME, o: 0 }),
  );
  // line 3: three teams
  const three = voice.on(3, 'three teams');
  pose.forEach((p, i) => tl.tween(p, STACK[i], { at: three + i * 0.08, dur: 0.9, ease: ease.move }));
  // the name comes in once the strips have settled, above the top one
  const teamsLbl = tl.channel('teamsLbl', 0);
  tl.tween(teamsLbl, 1, { at: three + 2 * 0.08 + 0.9, dur: 0.4, ease: ease.enter });
  tl.tween(teamsLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.enter });
  const noticed = tl.channel('noticed', 0);
  tl.tween(noticed, 1, { at: voice.on(3, 'spotted'), dur: 0.5, ease: ease.pop });
  tl.tween(noticed, 0, { at: voice.on(3, 'only one'), dur: 0.5, ease: ease.enter });
  // only one built both: that strip's gaps light once, then go dark again until line 6
  const once = tl.channel('once', 0);
  tl.tween(once, 1, { at: voice.on(3, 'only one'), dur: 0.5, ease: ease.enter });
  tl.tween(once, 0, { at: voice.after(3, 'both') + 0.1, dur: 0.6, ease: ease.enter });

  // line 4: the fixed-size team
  const t4 = voice.on(4, 'first');
  tl.tween(pose[0], FOCUS[0], { at: t4, dur: 1.2, ease: ease.move });
  tl.tween(pose[1], gone(STACK[1], 40), { at: t4, dur: 0.8, ease: ease.move });
  tl.tween(pose[2], gone(STACK[2], 40), { at: t4, dur: 0.8, ease: ease.move });
  const lbl1 = tl.channel('lbl1', 0);
  tl.tween(lbl1, 1, { at: voice.on(4, 'size') - 0.1, dur: 0.4, ease: ease.enter });
  const busy = tl.channel('busy', 0);
  tl.tween(busy, 1, { at: voice.on(4, 'everyone'), dur: 0.6, ease: ease.enter });
  const flag1 = tl.channel('flag1', 0);
  tl.tween(flag1, 1, { at: voice.on(4, 'reports'), dur: 0.6, ease: ease.pop });
  const warn1 = tl.channel('warn1', 0);
  tl.tween(warn1, 1, { at: voice.on(4, 'Nobody'), dur: 1.4, ease: ease.linear });

  // line 5: the orchestrator team
  const t5 = voice.on(5, 'second');
  tl.tween(pose[0], gone(FOCUS[0], -60), { at: t5, dur: 0.8, ease: ease.move });
  tl.tween(pose[1], { ...STACK[1], o: 0.0 }, { at: t5 - 0.01, dur: 0.01 });
  tl.tween(pose[1], FOCUS[1], { at: t5, dur: 1.2, ease: ease.move });
  const lead = tl.channel('lead', 0);
  tl.tween(lead, 1, { at: voice.on(5, 'lead agent'), dur: 0.6, ease: ease.pop });
  const wires = tl.channel('wires', 0);
  tl.tween(wires, 1, { at: voice.on(5, 'hands out'), dur: 1.0, ease: ease.draw });
  const lbl2 = tl.channel('lbl2', 0);
  tl.tween(lbl2, 1, { at: voice.on(5, 'orchestrator') - 0.1, dur: 0.4, ease: ease.enter });
  const leadLbl = tl.channel('leadLbl', 0);
  tl.tween(leadLbl, 1, { at: voice.on(5, 'lead agent') + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(leadLbl, 0, { at: voice.on(6, 'third'), dur: 0.4, ease: ease.enter });
  const flag2 = tl.channel('flag2', 0);
  tl.tween(flag2, 1, { at: voice.on(5, 'reports'), dur: 0.6, ease: ease.pop });
  const warn2 = tl.channel('warn2', 0);
  tl.tween(warn2, 1, { at: voice.on(5, 'never'), dur: 1.4, ease: ease.linear });

  // line 6: the third team
  const t6 = voice.on(6, 'third');
  tl.tween(pose[1], gone(FOCUS[1], -60), { at: t6, dur: 0.8, ease: ease.move });
  tl.tween(pose[2], { ...STACK[2], o: 0 }, { at: t6 - 0.01, dur: 0.01 });
  tl.tween(pose[2], FOCUS[2], { at: t6, dur: 1.2, ease: ease.move });
  const spot = tl.channel('spot', 0);
  tl.tween(spot, 1, { at: voice.on(6, 'spotted'), dur: 0.6, ease: ease.pop });
  const bud = tl.channel('bud', 0);
  tl.tween(bud, 1, { at: voice.on(6, 'added two teammates'), dur: 0.7, ease: ease.pop });
  const name3 = tl.channel('name3', 0);
  tl.tween(name3, 1, { at: t6 - 0.05, dur: 0.4, ease: ease.enter });
  const lbl3 = tl.channel('lbl3', 0);
  tl.tween(lbl3, 1, { at: voice.on(6, 'added'), dur: 0.5, ease: ease.enter });
  const go = tl.channel('go', 0);
  tl.tween(go, 1, { at: voice.on(6, 'built'), dur: 1.0, ease: ease.move });
  const fill = tl.channel('fill', 0);
  tl.tween(fill, 1, { at: voice.on(6, 'side by side'), dur: 0.8, ease: ease.enter });
  const glow = tl.channel('glow', 0);
  tl.tween(glow, 1, { at: voice.on(6, 'side by side') + 0.3, dur: 1.0, ease: ease.enter });

  // line 7: the three side by side
  const t7 = voice.at(7);
  tl.tween(lbl3, 0, { at: t7, dur: 0.4, ease: ease.enter });
  tl.tween(pose[0], { ...STACK[0], o: 0 }, { at: t7 - 0.01, dur: 0.01 });
  tl.tween(pose[1], { ...STACK[1], o: 0 }, { at: t7 - 0.01, dur: 0.01 });
  tl.tween(pose[0], STACK[0], { at: t7, dur: 1.0, ease: ease.move });
  tl.tween(pose[1], STACK[1], { at: t7 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(pose[2], STACK[2], { at: t7, dur: 1.2, ease: ease.move });
  const leadSide = tl.channel('leadSide', 0);
  tl.set(leadSide, 1, t7);
  const noAdd = tl.channel('noAdd', 0);
  tl.tween(noAdd, 1, { at: voice.on(7, "couldn't add"), dur: 0.9, ease: ease.draw });
  const why1 = tl.channel('why1', 0);
  tl.tween(why1, 1, { at: voice.on(7, "couldn't add"), dur: 0.5, ease: ease.enter });
  const leadLit = tl.channel('leadLit', 0);
  tl.tween(leadLit, 1, { at: voice.on(7, 'could add'), dur: 0.6, ease: ease.enter });
  const warn3 = tl.channel('warn3', 0);
  tl.tween(warn3, 1, { at: voice.on(7, 'never assigned'), dur: 1.4, ease: ease.linear });
  const why2 = tl.channel('why2', 0);
  tl.tween(why2, 1, { at: voice.on(7, 'never assigned'), dur: 0.5, ease: ease.enter });

  // line 8: the question
  const t8 = voice.at(8);
  tl.tween(why1, 0, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(why2, 0, { at: t8, dur: 0.5, ease: ease.enter });
  tl.tween(noAdd, 0, { at: t8, dur: 0.4, ease: ease.enter });
  tl.tween(pose[0], CORNER[0], { at: t8, dur: 1.3, ease: ease.move });
  tl.tween(pose[1], CORNER[1], { at: t8 + 0.1, dur: 1.3, ease: ease.move });
  tl.tween(pose[2], MAIN, { at: t8 + 0.3, dur: 1.2, ease: ease.move });
  // the tags move above the strips, and the other two strips go dark
  const tagsUp = tl.channel('tagsUp', 0);
  tl.tween(tagsUp, 1, { at: t8, dur: 1.3, ease: ease.move });
  const darkSide = tl.channel('darkSide', 0);
  tl.tween(darkSide, 1, { at: t8 + 0.4, dur: 1.2, ease: ease.move });
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: t8 + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(glow, 0.25, { at: t8 + 0.4, dur: 1.4, ease: ease.move });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(8, 'who should'), dur: voice.on(8, 'one more') - voice.on(8, 'who should'), ease: ease.linear });
  const askOut = tl.channel('askOut', 1);
  tl.tween(askOut, 0, { at: voice.on(9, 'That is') - 0.4, dur: 0.4, ease: ease.enter });

  // line 9: the rule
  const called = voice.on(9, 'called');
  const smatName = tl.channel('smatName', 0);
  tl.tween(smatName, 1, { at: voice.on(9, 'SMAT') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dim, 0, { at: called, dur: 1.2, ease: ease.move });
  tl.tween(glow, 1, { at: called, dur: 1.2, ease: ease.move });
  const rule = tl.channel('rule', 0);
  tl.tween(rule, 1, { at: voice.on(9, "the paper's bet") - 0.05, dur: 0.6, ease: ease.enter });
  const rest = tl.channel('rest', 0);
  tl.tween(rest, 1, { at: voice.on(9, 'act on it'), dur: 1.0, ease: ease.move });
  // the film runs, whole, under the rest of the line
  const run = tl.channel('run', 0);
  tl.tween(run, 1, { at: voice.on(9, 'bet'), dur: 0.8, ease: ease.enter });

  return {
    tl, life, agents, slide, drop, title, solid, built, manual, globe, cross, icons, ticks, ticksOut, settle, gapP,
    gapS, nameP, nameS, pose, teamsLbl, noticed, once, lbl1, busy, flag1, warn1, lead, wires, lbl2, leadLbl, flag2,
    warn2, spot, bud, name3, lbl3, go, fill, glow, leadSide, noAdd, why1, leadLit, warn3, why2, tagsUp, darkSide, dim, ask, askOut,
    smatName, rule, rest, run,
  };
}
const scene = buildScene();

/** A rust ring that swells out of a gap and fades: the job nobody took. */
function Warn({ g, u }: { g: { x0: number; x1: number; cy: number }; u: number }) {
  if (u <= 0 || u >= 1) return null;
  const k = 1 + u * 0.5;
  const w = (g.x1 - g.x0) * k;
  const h = (g.x1 - g.x0) * 0.9 * k;
  const cx = (g.x0 + g.x1) / 2;
  return (
    <rect x={cx - w / 2} y={g.cy - h / 2} width={w} height={h} rx={12} fill="none" stroke={RUST} strokeWidth={4} opacity={Math.sin(Math.PI * u) * 0.9} />
  );
}

/**
 * A team's number and name, on the left of its strip while the strip is large, and centred above it once the strip
 * is small. `alt` crossfades in a new name (anchored on the right, so the number stays beside the strip).
 */
function TeamTag({ p, n, text, alt, altU = 0, o, extra = 0, up = 0, muted = 0 }: { p: Pose; n: number; text: string; alt?: string; altU?: number; o: number; extra?: number; up?: number; muted?: number }) {
  if (o <= 0.01) return null;
  const left = span(p.s, 0.27, 0.45) * (1 - up);
  const size = p.s >= 0.45 ? lerp(26, 30, span(p.s, 0.5, 0.85)) : lerp(22, 26, span(p.s, 0.24, 0.45));
  const w = (text.length + 2.2) * size * 0.52;
  const x = lerp(p.x + w / 2, p.x - 450 * p.s - 18 - extra, left);
  const y = lerp(p.y - 120 * p.s - 18, p.y, left);
  const small = Math.max(1 - span(p.s, 0.3, 0.45), muted);
  const name = (t: string, op: number) =>
    op > 0.01 && (
      <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={700} textAnchor="end" dominantBaseline="middle" opacity={op}>
        <tspan fill={AMBER} fontWeight={800}>{n}</tspan>
        <tspan dx={size * 0.45} fill={small > 0.5 ? QUIET : INK}>{t}</tspan>
      </text>
    );
  return (
    <g opacity={clamp(o) * clamp(p.o * 1.4)}>
      {name(text, 1 - altU)}
      {alt && name(alt, altU)}
    </g>
  );
}

const PG = { x0: PIC_GAP.x0, x1: PIC_GAP.x1, cy: PIC_GAP.cy };
const SG = { x0: SND_GAP.x0, x1: SND_GAP.x1, cy: SND_GAP.cy };

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const poses = scene.pose.map((p) => s.get(p));
  const built = s.get(scene.built);
  const gapOpen: [number, number] = [s.get(scene.gapP), s.get(scene.gapS)];
  const solid = s.get(scene.solid);
  const settle = s.get(scene.settle);
  const drop = s.get(scene.drop);
  const agents = s.get(scene.agents);
  const noticed = s.get(scene.noticed);
  const once = s.get(scene.once);
  const busy = s.get(scene.busy);

  // the builders on strip 0, chasing the edge of what is built, then settling on their own patches
  const frontier = -450 + built * 900;
  const team1 = TEAM1.map((rx, k) => {
    const jx = Math.sin(life * 1.3 + k * 2.1) * 9;
    const restX = rx + jx * (0.4 + busy * 0.6);
    if (k >= 4) return { x: restX, y: BAND_Y, o: settle };
    const hover = { x: -90 + k * 60, y: -190 + Math.sin(life * 2 + k) * 5 };
    const work = {
      x: clamp(frontier - 34 - k * 62, -420, 420) + Math.sin(life * 4 + k * 1.7) * 6,
      y: k % 2 === 0 ? -34 + Math.sin(life * 3 + k) * 18 : 58 + Math.sin(life * 3.4 + k) * 8,
    };
    const atWork = { x: lerp(hover.x, work.x, drop), y: lerp(hover.y, work.y, drop) };
    return { x: lerp(atWork.x, restX, settle), y: lerp(atWork.y, BAND_Y, settle), o: agents };
  });

  const flagPulse = (u: number) => u;
  const flagsAtGaps = (n: number) =>
    n > 0.01 && (
      <g>
        <Flag x={PIC_GAP.x1 - 6} y={-86} up={n} s={1.6} />
        <Flag x={SND_GAP.x1 - 6} y={30} up={n} s={1.6} />
      </g>
    );

  // team 2's lead and the lines to the workers it hands jobs to
  const wires = s.get(scene.wires);
  const leadO = s.get(scene.lead);
  const leadLit = s.get(scene.leadLit);
  const warn3 = s.get(scene.warn3);
  const side = s.get(scene.leadSide);
  const LEAD_AT = { x: lerp(LEAD_ABOVE.x, LEAD_LEFT.x, side), y: lerp(LEAD_ABOVE.y, LEAD_LEFT.y, side) };
  const team2 = TEAM2.map((rx, k) => ({ x: rx + Math.sin(life * 1.2 + k * 1.9) * 8, y: BAND_Y }));

  // team 3: the worker who saw both gaps, and its two recruits
  const bud = s.get(scene.bud);
  const go = s.get(scene.go);
  const fill = s.get(scene.fill);
  const rest = s.get(scene.rest);
  const spotter = { x: 0, y: BAND_Y };
  const recruits = [
    { from: { x: 44, y: BAND_Y - 40 }, to: { x: PIC_GAP.cx, y: BAND_Y }, end: { x: 70, y: BAND_Y } },
    { from: { x: -44, y: BAND_Y - 40 }, to: { x: SND_GAP.cx, y: BAND_Y }, end: { x: -70, y: BAND_Y } },
  ];
  const team3 = TEAM3.map((rx, k) => ({ x: rx + (k === SPOT ? 0 : Math.sin(life * 1.1 + k * 2.3) * 8), y: BAND_Y }));

  const ask = s.get(scene.ask);
  const askOut = s.get(scene.askOut);
  let left = ask * QUESTION.join('').length;
  const typed = QUESTION.map((q) => {
    const n = Math.max(0, Math.min(q.length, Math.round(left)));
    left -= q.length;
    return q.slice(0, n);
  });

  const icons = s.get(scene.icons);
  const manual = s.get(scene.manual) * icons;
  const globe = s.get(scene.globe) * icons;
  const cross = s.get(scene.cross);
  const ticks = s.get(scene.ticks);
  const ticksOut = s.get(scene.ticksOut);

  return (
    <g>
      {/* ── the three strips */}
      {[0, 1, 2].map((i) => {
        const p = poses[i];
        const isThird = i === 2;
        return (
          <FilmStrip
            key={i}
            id={`no-foreman-needed-1-s${i}`}
            x={p.x}
            y={p.y}
            s={p.s}
            opacity={p.o}
            built={built}
            gapOpen={gapOpen}
            gapFill={isThird ? [Math.max(fill, once), Math.max(fill, once)] : [0, 0]}
            glow={isThird ? s.get(scene.glow) : 0}
            dim={isThird ? s.get(scene.dim) : 0.75 * s.get(scene.darkSide)}
            focusGap={isThird ? s.get(scene.dim) : 0}
            phase={life}
            bodyDx={i === 0 ? s.get(scene.slide) : 0}
            outline={1 - solid}
          >
            {flagsAtGaps(noticed)}
            {i === 0 && (
              <g>
                {team1.map((w, k) => (
                  <Worker key={k} x={w.x} y={w.y} r={11} opacity={w.o} lit={1} phase={life} />
                ))}
                <Flag x={team1[FLAG1].x + 4} y={BAND_Y - 14} up={flagPulse(s.get(scene.flag1))} s={1.6} />
                <Warn g={PG} u={s.get(scene.warn1)} />
                {/* line 7: a line that reaches for a teammate who can't come */}
                {s.get(scene.noAdd) > 0.01 && (
                  <g>
                    <line
                      x1={team1[FLAG1].x}
                      y1={BAND_Y - 50}
                      x2={team1[FLAG1].x}
                      y2={lerp(BAND_Y - 50, -190, s.get(scene.noAdd))}
                      stroke={INK}
                      strokeWidth={4}
                      strokeDasharray="8 8"
                      opacity={0.8}
                    />
                    <circle cx={team1[FLAG1].x} cy={-214} r={24} fill="none" stroke={RUST} strokeWidth={4} strokeDasharray="6 6" opacity={span(s.get(scene.noAdd), 0.6, 1)} />
                  </g>
                )}
              </g>
            )}
            {i === 1 && (
              <g>
                {wires > 0.01 &&
                  team2.map((w, k) =>
                    k === FLAG2 ? null : (
                      <g key={k}>
                        <line
                          x1={LEAD_AT.x}
                          y1={LEAD_AT.y}
                          x2={lerp(LEAD_AT.x, w.x, wires)}
                          y2={lerp(LEAD_AT.y, w.y, wires)}
                          stroke={LEAD}
                          strokeWidth={2 + leadLit * 1.5}
                          opacity={0.55 + 0.35 * leadLit}
                        />
                        {wires > 0.99 &&
                          [0, 0.5].map((off) => {
                            const u = (life * 0.45 + k * 0.23 + off + warn3 * 0.8) % 1;
                            return <circle key={off} cx={lerp(LEAD_AT.x, w.x, u)} cy={lerp(LEAD_AT.y, w.y, u)} r={5} fill={LEAD} />;
                          })}
                      </g>
                    ),
                  )}
                {team2.map((w, k) => (
                  <Worker key={k} x={w.x} y={w.y} r={11} phase={life} />
                ))}
                <Lead x={LEAD_AT.x} y={LEAD_AT.y} opacity={leadO} glow={0.5 + leadLit * 0.5} />
                <Label x={LEAD_AT.x + 44} y={LEAD_AT.y + 2} text="lead" size={34} weight={700} color={LEAD} anchor="start" opacity={s.get(scene.leadLbl)} />
                <Flag x={team2[FLAG2].x + 4} y={BAND_Y - 14} up={s.get(scene.flag2)} s={1.6} />
                <Warn g={SG} u={s.get(scene.warn2)} />
                <Warn g={SG} u={warn3} />
              </g>
            )}
            {i === 2 && (
              <g>
                {team3.map((w, k) => (
                  <Worker key={k} x={w.x} y={w.y} phase={life} glow={k === SPOT ? s.get(scene.spot) * 0.6 + rest * 0.6 : 0} r={k === SPOT ? 11 + 2 * s.get(scene.spot) : 11} />
                ))}
                {s.get(scene.spot) > 0.01 && go < 0.5 && (
                  <g opacity={1 - span(go, 0, 0.5)}>
                    <Flag x={spotter.x - 8} y={BAND_Y - 16} up={s.get(scene.spot)} s={1.5} />
                    <Flag x={spotter.x + 8} y={BAND_Y - 16} up={s.get(scene.spot)} s={1.5} />
                  </g>
                )}
                {/* the film runs: a soft light passing along the whole strip */}
                {s.get(scene.run) > 0.01 && (
                  <rect x={-450 + (((life - RUN_AT) * 0.32) % 1) * 820} y={-120} width={80} height={240} rx={10} fill="#fff3d0" opacity={0.09 * s.get(scene.run)} />
                )}
                {recruits.map((r, k) => {
                  if (bud <= 0.01) return null;
                  const bx = lerp(spotter.x, r.from.x, bud);
                  const by = lerp(spotter.y, r.from.y, bud);
                  const gx = lerp(bx, r.to.x, go);
                  const gy = lerp(by, r.to.y, go);
                  return <Worker key={k} x={lerp(gx, r.end.x, rest)} y={gy} r={13 * Math.min(1, bud)} phase={life} glow={fill * 0.5 + rest * 0.6} />;
                })}
              </g>
            )}
          </FilmStrip>
        );
      })}

      {/* ── line 0 */}
      <Label x={640} y={120} text="Rebuild FFmpeg" size={48} weight={700} opacity={s.get(scene.title)} />

      {/* ── line 1: the manual, no internet, hidden tests */}
      {manual > 0.01 && (
        <g opacity={manual} transform={`translate(${lerp(300, 330, manual)},120)`}>
          <rect x={-24} y={-32} width={48} height={64} rx={4} fill="#efe3c8" />
          <rect x={-24} y={-32} width={8} height={64} rx={2} fill="#b98d4a" />
          {[-14, -4, 6, 16].map((ly) => (
            <line key={ly} x1={-8} x2={16} y1={ly} y2={ly} stroke="#6b5a3e" strokeWidth={2.5} strokeLinecap="round" />
          ))}
          <Label x={44} y={2} text="manual only" size={32} anchor="start" />
        </g>
      )}
      {globe > 0.01 && (
        <g opacity={globe} transform="translate(770,120)">
          <circle r={30} fill="none" stroke={QUIET} strokeWidth={2.5} />
          <ellipse rx={13} ry={30} fill="none" stroke={QUIET} strokeWidth={2} />
          <line x1={-30} x2={30} y1={0} y2={0} stroke={QUIET} strokeWidth={2} />
          <path d="M-26,-14 Q0,-8 26,-14 M-26,14 Q0,8 26,14" fill="none" stroke={QUIET} strokeWidth={2} />
          <line x1={-34} y1={34} x2={lerp(-34, 34, cross)} y2={lerp(34, -34, cross)} stroke={RUST} strokeWidth={6} strokeLinecap="round" />
          <Label x={52} y={2} text="no internet" size={32} anchor="start" />
        </g>
      )}
      {ticks > 0.01 && ticksOut > 0.01 && (
        <g opacity={ticksOut}>
          {TICKS.map((t, i) => {
            const u = clamp(ticks * 14 - i);
            if (u <= 0) return null;
            const flash = u < 1 ? 1 - u : 0;
            const c = t.pass ? AMBER : '#5d5446';
            return (
              <g key={i} transform={`translate(${t.x},168)`} opacity={Math.min(1, u * 3)}>
                <circle r={20} fill={c} opacity={0.12 + flash * 0.4} />
                <path d="M-9,1 L-3,8 L10,-8" fill="none" stroke={flash > 0.2 ? INK : c} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </g>
      )}

      {/* ── line 2: names of the gaps */}
      {s.get(scene.nameP) > 0.01 && (
        <text x={HOME.x + PIC_GAP.cx} y={HOME.y - 150} fontFamily={FONT} fontSize={32} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={s.get(scene.nameP)}>
          <tspan fill={INK}>picture encoder: </tspan>
          <tspan fill={AMBER}>MPEG-4</tspan>
        </text>
      )}
      {s.get(scene.nameS) > 0.01 && (
        <text x={HOME.x + SND_GAP.cx} y={HOME.y + 152} fontFamily={FONT} fontSize={32} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={s.get(scene.nameS)}>
          <tspan fill={INK}>sound encoder: </tspan>
          <tspan fill={AMBER}>AAC</tspan>
        </text>
      )}

      {/* ── line 3 to the end: each team's number and name, beside its strip */}
      <Label x={STACK[0].x} y={STACK[0].y - 120 * STACK[0].s - 34} text="3 teams, same task" size={36} weight={700} opacity={s.get(scene.teamsLbl)} />
      <TeamTag p={poses[0]} n={1} text={TEAM_NAMES[0]} o={s.get(scene.lbl1)} up={s.get(scene.tagsUp)} muted={s.get(scene.darkSide)} />
      <TeamTag p={poses[1]} n={2} text={TEAM_NAMES[1]} o={s.get(scene.lbl2)} extra={side * 72 * poses[1].s} up={s.get(scene.tagsUp)} muted={s.get(scene.darkSide)} />
      <TeamTag p={poses[2]} n={3} text={TEAM_NAMES[2]} alt="SMAT" altU={s.get(scene.smatName)} o={s.get(scene.name3)} up={s.get(scene.tagsUp)} />
      <Label x={FOCUS[2].x} y={168} text="worker hires two" size={36} weight={700} color={AMBER} opacity={s.get(scene.lbl3)} />
      <Label x={860} y={STACK[0].y} text="saw it, couldn't act" size={30} anchor="start" opacity={s.get(scene.why1)} />
      <Label x={860} y={STACK[1].y} text="could act, didn't assign" size={30} anchor="start" opacity={s.get(scene.why2)} />

      {/* ── line 8: the question */}
      {askOut > 0.01 && (
        <g opacity={askOut}>
          <Label x={640} y={104} text={typed[0]} size={48} weight={700} />
          <Label x={640} y={166} text={typed[1]} size={48} weight={700} />
        </g>
      )}
      {/* ── line 9: the rule */}
      {s.get(scene.rule) > 0.01 && (
        <text x={640} y={132} fontFamily={FONT} fontSize={44} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={s.get(scene.rule)}>
          <tspan fill={INK}>the paper's bet: </tspan>
          <tspan fill={AMBER}>whoever sees the gap decides</tspan>
        </text>
      )}
    </g>
  );
}
export const vizScene = () => scene;
