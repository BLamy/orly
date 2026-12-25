// The Shared Map, chapter 4: the scores stand as bars on the sphere's horizon, all from zero; the staircase is a grey
// 75.7 block on the same 0–80 scale with the four steps as thin bright slivers on top; WeChat's own tasks; the limits; the recipe; and the close: one sphere where the
// sentence, the photo, the video and the article touch, with the wrong answers kept farther out.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ArticleCard,
  DocPage,
  Example,
  GOLD,
  GREY,
  Globe,
  GlobeDefs,
  GlobeDot,
  Label,
  MUTE,
  Model,
  OTHER,
  PINK,
  Padlock,
  PhotoCard,
  Ribbon,
  Speaker,
  TEAL,
  TXT,
  VideoStrip,
  WECHAT,
  bump,
  clamp,
  glide,
  lerp,
  lerpP,
  mix,
  offset,
  onGlobe,
  ringPath,
  stag,
  view,
} from './cast';
import type { P, View } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'shared-map-4';
const RATE = 0.3;

// ── bars standing on the horizon, from zero, one scale
const FLOOR = 420;
const PX = 3.3; // per point
const barH = (v: number) => v * PX;
const AXIS_X = 200;
const TICKS = [0, 20, 40, 60, 80];

// ── the staircase, on the same zero-based 0–80 scale as the 77.9 bar (marks at 0 and 80 only)
const stY = (v: number) => FLOOR - barH(v);
const ST_TICKS = [0, 80];
const LEDGE_X = 300;
const LEDGE_W = 120;
const STEP_X0 = LEDGE_X + LEDGE_W;
const STEP_W = 145;
const stepX = (i: number) => STEP_X0 + i * STEP_W;
const BLOCK_END = stepX(4);
const ST_BASE = 75.7;
const STEPS = [
  { from: 75.7, to: 76.6, name: 'curated data: +0.9' },
  { from: 76.6, to: 76.7, name: 're-ranker: +0.1' },
  { from: 76.7, to: 77.6, name: 'teacher: 9B, +0.9' },
  { from: 77.6, to: 77.9, name: 'sharper input: +0.3' },
];
const ST_ROW = [136, 98, 136, 98]; // the step names, above the block, in two rows so neighbours never touch
const CODE = 'code: github.com/Tencent/WeMM-Embedding';

// ── WeChat: the main pair on the shared axis, five group pairs beside it (WeMM above Qwen)
const WC_W = 76;
const WC_X = [290, 390];
const GROUPS = [
  { name: 'classification', w: 72.6, q: 60.1 },
  { name: 'search', w: 65.5, q: 51.9 },
  { name: 'cross-domain matching', w: 73.7, q: 55.5 },
  { name: 'article relevance', w: 86.4, q: 75.5 },
  { name: 'video relevance', w: 68.8, q: 64.9 },
];
const GX = 660; // the groups' zero
const GPX = 5; // per point
const GY0 = 150; // first group's name
const GROW = 56;

// ── the recipe and the close
const SV = { x: 900, y: 350, r: 185 }; // the small sphere during the recipe
const TV = { x: 990, y: 330, r: 235 }; // the teacher behind it
const STACK_X = 640;
const STACK_Y = 350;
const ITEM_Y = [250, 350, 450];
const TARGET: P = [-27, 10];
const at = (deg: number, d = 6.6): P => offset(TARGET, d * Math.cos((deg * Math.PI) / 180), d * Math.sin((deg * Math.PI) / 180));
// touching the gold sentence: photo upper right, video left, article lower right
const TOUCH: P[] = [TARGET, at(50), at(192), at(-50)];
const NEAR: P[] = [TARGET, at(38, 15), at(200, 14), at(-40, 15)];
const COLORS = [GOLD, TEAL, PINK, GOLD];
const NAMES = ['sentence', 'photo', 'video', 'article'];
const RING: number[] = Array.from({ length: 12 }, (_, i) => (i / 12) * 360 + 14);
const ringAt = (i: number, d: number): P => at(RING[i], d + (i % 3) * 1.2);
const MERGE_FROM: P[] = [
  [330, 320],
  [1110, 320],
  [720, 120],
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const spin = tl.channel('spin', 0);
  const g = tl.channel('g', { x: 350, y: 370, r: 190 });
  const floorO = tl.channel('floorO', 0);
  const testLbl = tl.channel('testLbl', 0);
  const icons = tl.channel('icons', 0);
  const axis = tl.channel('axis', 0);
  const higher = tl.channel('higher', 0);
  const small = tl.channel('small', 0);
  const foot = tl.channel('foot', 0);
  const qwen = tl.channel('qwen', 0);
  const barsOut = tl.channel('barsOut', 0);
  const stairs = tl.channel('stairs', 0);
  const climb = tl.channel('climb', 0);
  const climberOut = tl.channel('climberOut', 0);
  const bracket = tl.channel('bracket', 0);
  const lit = [0, 1, 2, 3].map((i) => tl.channel(`lit${i}`, 0));
  const nameC = [0, 1, 2, 3].map((i) => tl.channel(`name${i}`, 0));
  const some = tl.channel('some', 0);
  const stOut = tl.channel('stOut', 0);
  const big = tl.channel('big', 0);
  const closed = tl.channel('closed', 0);
  const bigOut = tl.channel('bigOut', 0);
  const green = tl.channel('green', 0);
  const shortFloor = tl.channel('shortFloor', 0);
  const wcTag = tl.channel('wcTag', 0);
  const wcW = tl.channel('wcW', 0);
  const wcQ = tl.channel('wcQ', 0);
  const brk = tl.channel('brk', 0);
  const groups = tl.channel('groups', 0);
  const glowAV = tl.channel('glowAV', 0);
  const pairLbl = tl.channel('pairLbl', 0);
  const groupNote = tl.channel('groupNote', 0);
  const tagCorner = tl.channel('tagCorner', 0);
  const wcOut = tl.channel('wcOut', 0);
  const speaker = tl.channel('speaker', 0);
  const cross = tl.channel('cross', 0);
  const zero = tl.channel('zero', 0);
  const audioOut = tl.channel('audioOut', 0);
  const lim = tl.channel('lim', 0);
  const noTeacher = tl.channel('noTeacher', 0);
  const merge = tl.channel('merge', 0);
  const mergeLbl = tl.channel('mergeLbl', 0);
  const limOut = tl.channel('limOut', 0);
  const rec = [0, 1, 2].map((i) => tl.channel(`rec${i}`, 0));
  const stack = tl.channel('stack', 0);
  const stackDim = tl.channel('stackDim', 0);
  const items = [0, 1, 2].map((i) => tl.channel(`item${i}`, 0));
  const pull = tl.channel('pull', 0);
  const ringIn = tl.channel('ringIn', 0);
  const push = tl.channel('push', 0);
  const fence = tl.channel('fence', 0);
  const teacher = tl.channel('teacher', 0);
  const threads = tl.channel('threads', 0);
  const recOut = tl.channel('recOut', 0);
  const away = tl.channel('away', 0);
  const fin = tl.channel('fin', 0);
  const arrive = [1, 2, 3].map((i) => tl.channel(`arrive${i}`, 0));
  const far = tl.channel('far', 0);
  const flash = tl.channel('flash', 0);
  const code = tl.channel('code', 0);

  tl.tween(spin, RATE * D, { at: 0, dur: D, ease: ease.linear });

  // 0 · the public test; the sphere sinks to become the horizon
  tl.tween(g, { x: 640, y: 1060, r: 640 }, { at: 0, dur: 1.6, ease: ease.move });
  tl.tween(floorO, 1, { at: 0.8, dur: 0.8, ease: ease.enter });
  tl.tween(testLbl, 1, { at: voice.on(0, 'public test'), dur: 0.5, ease: ease.enter });
  tl.tween(icons, 3, { at: voice.on(0, 'images') - 0.1, dur: 1.8, ease: ease.linear });
  tl.tween(axis, 1, { at: voice.on(0, 'Higher'), dur: 0.6, ease: ease.enter });
  tl.tween(higher, 1, { at: voice.on(0, 'Higher'), dur: 0.6, ease: ease.enter });

  // 1 · 77.9 against 77.8, from zero
  tl.tween(icons, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  tl.tween(testLbl, 0, { at: voice.at(1), dur: 0.4, ease: ease.enter });
  tl.tween(small, 1, { at: voice.on(1, '77.9') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(foot, 1, { at: voice.on(1, 'four times'), dur: 0.6, ease: ease.enter });
  tl.tween(qwen, 1, { at: voice.on(1, '77.8') - 0.1, dur: 0.9, ease: ease.move });

  // 2 · the bars leave; the staircase has the stage, on its own axis
  tl.tween(barsOut, 1, { at: voice.at(2), dur: 0.6, ease: ease.enter });
  tl.tween(axis, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(higher, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(stairs, 1, { at: voice.on(2, 'second-stage'), dur: 0.7, ease: ease.enter });
  tl.tween(climb, 4, { at: voice.on(2, 'one at a time'), dur: 1.6, ease: ease.linear });
  tl.tween(bracket, 1, { at: voice.on(2, 'a little over two points'), dur: 0.7, ease: ease.draw });

  // 3 · cleaner data +0.9; the re-ranker +0.1, used on only some tasks
  tl.tween(climberOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(bracket, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(lit[0], 1, { at: voice.on(3, 'curated data'), dur: 0.5, ease: ease.enter });
  tl.tween(nameC[0], 1, { at: voice.on(3, 'curated data'), dur: 0.5, ease: ease.enter });
  tl.tween(lit[1], 1, { at: voice.on(3, 'second model'), dur: 0.5, ease: ease.enter });
  tl.tween(nameC[1], 1, { at: voice.on(3, 'a tenth of a point'), dur: 0.5, ease: ease.enter });
  tl.tween(some, 1, { at: voice.on(3, 'only on some tasks'), dur: 0.6, ease: ease.enter });

  // 4 · teacher +0.9; sharper input +0.3; everything held to the end of the line
  tl.tween(some, 0, { at: voice.on(4, 'teacher') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lit[2], 1, { at: voice.on(4, 'closeness scores'), dur: 0.5, ease: ease.enter });
  tl.tween(nameC[2], 1, { at: voice.on(4, 'closeness scores'), dur: 0.5, ease: ease.enter });
  tl.tween(lit[3], 1, { at: voice.on(4, 'sharper images'), dur: 0.5, ease: ease.enter });
  tl.tween(nameC[3], 1, { at: voice.on(4, 'sharper images'), dur: 0.5, ease: ease.enter });

  // 5 · back to the zero-based axis: first on the public ranking, ahead of a closed entry
  tl.tween(stOut, 1, { at: voice.at(5), dur: 0.6, ease: ease.enter });
  tl.tween(axis, 1, { at: voice.at(5) + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(big, 1, { at: voice.on(5, 'ranked first') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(closed, 1, { at: voice.on(5, 'closed entry') - 0.1, dur: 0.9, ease: ease.move });

  // 6 · WeChat's own 26 tasks, filled from the start of the line
  tl.tween(bigOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(axis, 0, { at: voice.at(6), dur: 0.5, ease: ease.enter });
  tl.tween(green, 1, { at: voice.at(6), dur: 0.8, ease: ease.enter });
  tl.tween(shortFloor, 1, { at: voice.at(6), dur: 0.8, ease: ease.move });
  tl.tween(wcTag, 1, { at: voice.on(6, '26 WeChat tasks'), dur: 0.5, ease: ease.enter });
  tl.tween(wcW, 1, { at: voice.on(6, '26 WeChat tasks') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(wcQ, 1, { at: voice.on(6, '26 WeChat tasks') + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(pairLbl, 1, { at: voice.on(6, '26 WeChat tasks') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(brk, 1, { at: voice.on(6, 'about 11 points'), dur: 0.6, ease: ease.draw });
  tl.tween(groups, 1, { at: voice.on(6, 'every task group') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(groupNote, 1, { at: voice.on(6, 'every task group'), dur: 0.5, ease: ease.enter });
  tl.tween(glowAV, 1, { at: voice.on(6, 'articles and videos'), dur: 0.6, ease: ease.enter });
  tl.tween(tagCorner, 1, { at: voice.on(6, 'articles and videos'), dur: 0.8, ease: ease.move });

  // 7 · the limits
  tl.tween(wcOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(floorO, 0, { at: voice.at(7), dur: 0.6, ease: ease.enter });
  tl.tween(g, { x: 720, y: 320, r: 180 }, { at: voice.on(7, 'limits'), dur: 1.4, ease: ease.move });
  tl.tween(speaker, 1, { at: voice.on(7, 'no audio'), dur: 0.4, ease: ease.enter });
  tl.tween(cross, 1, { at: voice.on(7, 'audio') + 0.1, dur: 0.5, ease: ease.draw });
  tl.tween(zero, 1, { at: voice.on(7, 'count as zero') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(audioOut, 1, { at: voice.on(7, 'combined') - 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(lim, 1, { at: voice.on(7, 'biggest'), dur: 0.5, ease: ease.enter });
  tl.tween(noTeacher, 1, { at: voice.on(7, 'bigger teacher'), dur: 0.5, ease: ease.enter });
  tl.tween(noTeacher, 0, { at: voice.on(7, 'makers'), dur: 0.5, ease: ease.enter });
  tl.tween(merge, 1, { at: voice.on(7, 'combined') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(lim, 0, { at: voice.on(7, 'combined'), dur: 0.4, ease: ease.enter });
  tl.tween(mergeLbl, 1, { at: voice.on(7, 'combined'), dur: 0.5, ease: ease.enter });

  // 8 · the recipe
  tl.tween(limOut, 1, { at: voice.at(8), dur: 0.5, ease: ease.enter });
  tl.tween(g, { x: SV.x, y: SV.y, r: SV.r }, { at: voice.at(8), dur: 1.2, ease: ease.move });
  tl.tween(rec[0], 1, { at: voice.on(8, 'Start'), dur: 0.5, ease: ease.enter });
  tl.tween(stack, 1, { at: voice.on(8, 'language model') - 0.1, dur: 0.6, ease: ease.enter });
  items.forEach((ch, i) => tl.tween(ch, 1, { at: voice.on(8, 'all three kinds') - 0.1 + i * 0.2, dur: 1.2, ease: ease.linear }));
  tl.tween(rec[1], 1, { at: voice.on(8, 'Pull'), dur: 0.5, ease: ease.enter });
  tl.tween(stackDim, 1, { at: voice.on(8, 'Pull'), dur: 0.6, ease: ease.enter });
  tl.tween(pull, 1, { at: voice.on(8, 'Pull'), dur: 1.0, ease: ease.move });
  tl.tween(ringIn, 1, { at: voice.on(8, 'Pull') + 0.2, dur: 0.7, ease: ease.linear });
  tl.tween(push, 1, { at: voice.on(8, 'push the rest'), dur: 1.1, ease: ease.move });
  tl.tween(fence, 1, { at: voice.on(8, 'each batch from one task'), dur: 0.9, ease: ease.draw });
  tl.tween(stack, 0, { at: voice.on(8, 'copy') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(rec[2], 1, { at: voice.on(8, 'copy'), dur: 0.5, ease: ease.enter });
  tl.tween(teacher, 1, { at: voice.on(8, 'copy'), dur: 0.7, ease: ease.enter });
  tl.tween(threads, 1, { at: voice.on(8, 'bigger model'), dur: 0.8, ease: ease.draw });

  // 9 · one sphere: the rabbit's photo, video and article touch the sentence; the wrong answers stay out
  tl.tween(recOut, 1, { at: voice.at(9), dur: 0.6, ease: ease.enter });
  tl.tween(away, 1, { at: voice.at(9), dur: 0.5, ease: ease.enter });
  tl.tween(g, { x: 640, y: 302, r: 250 }, { at: voice.at(9), dur: 1.2, ease: ease.move });
  tl.tween(far, 1, { at: voice.at(9), dur: 1.2, ease: ease.move });
  tl.tween(fin, 1, { at: voice.on(9, 'rabbit search'), dur: 0.5, ease: ease.enter });
  ['photo', 'video', 'article'].forEach((w, i) => tl.tween(arrive[i], 1, { at: voice.on(9, w) - 0.05, dur: 0.7, ease: ease.move }));
  tl.tween(flash, 1, { at: voice.on(9, 'pushed away') - 0.1, dur: 0.8, ease: ease.linear });
  // the code line types itself out and is complete on the last word
  const codeEnd = voice.after(9, 'away');
  tl.tween(code, 1, { at: codeEnd - 1.6, dur: 1.6, ease: ease.linear });

  return {
    tl, spin, g, floorO, testLbl, icons, axis, higher, small, foot, qwen, barsOut, stairs, climb, climberOut, bracket, lit,
    nameC, some, stOut, big, closed, bigOut, green, shortFloor, wcTag, wcW, wcQ, brk, groups, glowAV, pairLbl, groupNote, tagCorner, wcOut, speaker,
    cross, zero, audioOut, lim, noTeacher, merge, mergeLbl, limOut, rec, stack, stackDim, items, pull, ringIn, push, fence,
    teacher, threads, recOut, away, fin, arrive, far, flash, code,
  };
}
const scene = buildScene();

/** a bar standing on the floor, drawn from zero */
function Bar({ x, w, v, u, color, hollow = false, o = 1 }: { x: number; w: number; v: number; u: number; color: string; hollow?: boolean; o?: number }) {
  if (u <= 0.001 || o <= 0.001) return null;
  const h = barH(v) * u;
  return (
    <g opacity={o}>
      {hollow ? (
        <rect x={x - w / 2} y={FLOOR - h} width={w} height={h} rx={4} fill={color} fillOpacity={0.08} stroke={color} strokeWidth={3} strokeDasharray="8 6" />
      ) : (
        <>
          <rect x={x - w / 2} y={FLOOR - h} width={w} height={h} rx={4} fill={color} opacity={0.9} />
          <rect x={x - w / 2} y={FLOOR - h} width={Math.min(10, w * 0.25)} height={h} rx={3} fill="#ffffff" opacity={0.18} />
          <rect x={x - w / 2} y={FLOOR - h} width={w} height={5} rx={2} fill="#ffffff" opacity={0.45} />
        </>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const spin = s.get(S.spin);
  const g = s.get(S.g);
  const v: View = view(g.x, g.y, g.r, spin);
  const floorO = s.get(S.floorO);
  const green = s.get(S.green) * (1 - s.get(S.wcOut));
  const floorColor = mix(TEAL, WECHAT, green);
  const floorR = lerp(1120, 560, s.get(S.shortFloor) * (1 - s.get(S.wcOut)));
  const axisO = s.get(S.axis);

  // line 1
  const barsO = 1 - s.get(S.barsOut);
  const smallU = s.get(S.small);
  const qwenU = s.get(S.qwen);
  const foot = s.get(S.foot);
  // the staircase
  const stairs = s.get(S.stairs) * (1 - s.get(S.stOut));
  const climb = s.get(S.climb);

  // the recipe and the close
  const recOut = s.get(S.recOut);
  const pull = s.get(S.pull);
  const away = s.get(S.away);
  const far = s.get(S.far);
  const teacher = s.get(S.teacher) * (1 - recOut);
  const vt: View = view(TV.x, TV.y, TV.r, spin);
  const fin = s.get(S.fin);
  const arrive = [fin, ...S.arrive.map((c) => s.get(c))];
  /** where each of the four sits, and how visible it is */
  const dotOf = (i: number): { at: P; o: number } => {
    if (i === 0) return { at: TARGET, o: Math.max(clamp((s.get(S.items[0]) - 0.95) / 0.05), fin) };
    const a = arrive[i];
    if (a > 0.001) return { at: glide(NEAR[i], TOUCH[i], a), o: clamp(a * 2) };
    if (i === 3) return { at: TOUCH[i], o: 0 };
    const landed = clamp((s.get(S.items[i]) - 0.95) / 0.05);
    return { at: glide(NEAR[i], TOUCH[i], pull), o: landed * (1 - away) };
  };
  const ringD = lerp(lerp(11, 19, s.get(S.push)), 24, far);

  return (
    <g>
      <GlobeDefs id={ID} />
      {teacher > 0.001 && <Globe id={ID} v={vt} ghost o={teacher * 0.9} />}

      {/* 8 · the language model, behind the small sphere */}
      <Model id={ID} x={STACK_X} y={STACK_Y} h={300} gap={24} lit={1 - s.get(S.stackDim)} o={s.get(S.stack) * (1 - 0.55 * s.get(S.stackDim)) * (1 - recOut)} />

      <Globe id={ID} v={v} />

      {/* the horizon the bars stand on */}
      {floorO > 0.001 && (
        <g opacity={floorO}>
          <rect x={160} y={FLOOR - 1} width={floorR - 160} height={3} rx={1.5} fill={floorColor} opacity={0.9} />
          <ellipse cx={(160 + floorR) / 2} cy={FLOOR + 2} rx={(floorR - 160) / 2} ry={10} fill={floorColor} opacity={0.12 + 0.12 * green} />
        </g>
      )}

      {/* the zero-based axis shared by lines 1, 5 and 6 */}
      {axisO > 0.001 && (
        <g opacity={axisO}>
          <line x1={AXIS_X} y1={FLOOR} x2={AXIS_X} y2={140} stroke={TXT} strokeWidth={2} opacity={0.55} />
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={AXIS_X - 8} y1={FLOOR - barH(t)} x2={AXIS_X} y2={FLOOR - barH(t)} stroke={TXT} strokeWidth={2} opacity={0.55} />
              <Label x={AXIS_X - 14} y={FLOOR - barH(t)} anchor="end" size={20} color={MUTE} weight={500}>
                {t}
              </Label>
            </g>
          ))}
        </g>
      )}
      {s.get(S.higher) > 0.001 && (
        <g opacity={s.get(S.higher)}>
          <path d={`M${AXIS_X - 11},${142} L${AXIS_X},${120} L${AXIS_X + 11},${142} Z`} fill={TXT} />
          <Label x={AXIS_X - 14} y={58} anchor="start" size={22}>
            higher is better · points = units of the score
          </Label>
        </g>
      )}

      {/* 0 · the public test covers images, video and visual documents */}
      <Label x={640} y={120} size={34} weight={700} o={s.get(S.testLbl)}>
        public test
      </Label>
      {(() => {
        const ic = s.get(S.icons);
        const a = [clamp(ic), clamp(ic - 1), clamp(ic - 2)];
        return (
          <g>
            <PhotoCard id={`${ID}-ic0`} x={430} y={290} s={0.9} o={a[0]} />
            <VideoStrip id={`${ID}-ic1`} x={640} y={290} s={0.55} o={a[1]} />
            <DocPage x={850} y={290} s={1.0} o={a[2]} />
            <Label x={430} y={380} size={26} o={a[0]}>
              images
            </Label>
            <Label x={640} y={380} size={26} o={a[1]}>
              video
            </Label>
            <Label x={850} y={380} size={26} o={a[2]}>
              documents
            </Label>
          </g>
        );
      })()}

      {/* 1 · the smallest version against a model four times its size */}
      {barsO > 0.001 && smallU > 0.001 && (
        <g opacity={barsO}>
          <Bar x={500} w={44} v={77.9} u={smallU} color={TEAL} />
          <Label x={500} y={FLOOR - barH(77.9) - 46} size={72} weight={800} o={clamp(smallU * 2 - 1)}>
            77.9
          </Label>
          <Label x={500} y={FLOOR + 34} size={26} color={TEAL} o={clamp(smallU * 2)}>
            WeMM 2B
          </Label>
          {foot > 0.001 && (
            <g>
              <rect x={765 - 88} y={FLOOR - 6} width={176} height={6} fill={OTHER} opacity={0.8 * foot} />
              <Bar x={765} w={176} v={77.8} u={qwenU} color={OTHER} />
              <Label x={765} y={FLOOR - barH(77.8) - 46} size={72} weight={800} color="#e3ebf4" o={clamp(qwenU * 2 - 1)}>
                77.8
              </Label>
              <Label x={765} y={FLOOR + 70} size={26} color={OTHER} o={foot}>
                Qwen3-VL-Embedding 8B
              </Label>
              <Label x={765} y={FLOOR + 100} size={22} color={OTHER} weight={500} o={foot}>
                four times the size
              </Label>
            </g>
          )}
        </g>
      )}

      {/* 2–4 · the staircase on the same 0–80 scale: a grey 75.7 block, each step a bright sliver on top */}
      {stairs > 0.001 && (
        <g opacity={stairs}>
          <line x1={AXIS_X} y1={FLOOR} x2={AXIS_X} y2={stY(80) - 14} stroke={TXT} strokeWidth={2} opacity={0.55} />
          {ST_TICKS.map((t) => (
            <g key={t}>
              <line x1={AXIS_X - 8} y1={stY(t)} x2={AXIS_X} y2={stY(t)} stroke={TXT} strokeWidth={2} opacity={0.55} />
              <Label x={AXIS_X - 14} y={stY(t)} anchor="end" size={20} color={MUTE} weight={500}>
                {t}
              </Label>
            </g>
          ))}

          {/* the starting score, drawn from zero */}
          <rect x={LEDGE_X} y={stY(ST_BASE)} width={BLOCK_END - LEDGE_X} height={barH(ST_BASE)} rx={3} fill={GREY} opacity={0.32} />
          <rect x={LEDGE_X} y={stY(ST_BASE)} width={BLOCK_END - LEDGE_X} height={2} fill="#c9d1d4" opacity={0.5} />
          <Label x={LEDGE_X + LEDGE_W / 2} y={FLOOR - barH(ST_BASE) / 2} size={44} weight={800}>
            75.7
          </Label>
          {STEPS.map((st, i) => {
            const fill = clamp(climb - i);
            const top = stY(st.to);
            const prev = stY(st.from);
            const h = (prev - top) * fill;
            const l = s.get(S.lit[i]);
            const x = stepX(i);
            const n = s.get(S.nameC[i]);
            const cx = x + STEP_W / 2;
            return (
              <g key={i}>
                {/* the earlier steps under this one, dim */}
                {prev < stY(ST_BASE) && <rect x={x} y={prev} width={STEP_W} height={stY(ST_BASE) - prev} fill={TEAL} opacity={0.45 * clamp(fill * 4)} />}
                {l > 0.01 && <rect x={x - 2} y={prev - h - 6} width={STEP_W + 4} height={h + 12} rx={4} fill="#e9fffb" opacity={0.16 * l} />}
                {h > 0.01 && <rect x={x} y={prev - h} width={STEP_W} height={Math.max(h, 0.6)} fill={l > 0.01 ? '#e9fffb' : TEAL} opacity={0.75 + 0.25 * l} />}
                {n > 0.01 && (
                  <line x1={cx} y1={ST_ROW[i] + 15} x2={cx} y2={top - 7} stroke="#cfe9e5" strokeWidth={1.5} opacity={0.6 * n} />
                )}
                <Label x={cx} y={ST_ROW[i]} size={24} weight={700} color={mix('#9fc9c3', '#f2fffd', l)} o={n}>
                  {st.name}
                </Label>
              </g>
            );
          })}
          <Label x={stepX(3) + STEP_W / 2} y={FLOOR - barH(ST_BASE) / 2} size={44} weight={800} o={clamp(climb - 3)}>
            77.9
          </Label>
          {/* the small model climbing */}
          {(() => {
            const i = Math.min(3, Math.floor(climb));
            const f = climb - Math.floor(climb);
            const lvl = climb <= 0 ? ST_BASE : climb >= 4 ? 77.9 : lerp(STEPS[i].from, STEPS[i].to, clamp(f * 2));
            const x = climb >= 4 ? stepX(3) + STEP_W * 0.5 : climb <= 0 ? LEDGE_X + LEDGE_W / 2 : stepX(i) + STEP_W * (0.15 + 0.6 * f);
            const hop = climb > 0 && climb < 4 ? Math.sin(f * Math.PI) * 18 : 0;
            return (
              <g opacity={1 - s.get(S.climberOut)}>
                <circle cx={x} cy={stY(lvl) - 16 - hop} r={26} fill={TEAL} opacity={0.12} />
                <circle cx={x} cy={stY(lvl) - 16 - hop} r={13} fill="#1d3a3e" stroke={TEAL} strokeWidth={3} />
              </g>
            );
          })()}
          {/* a little over two points: a bracket over the slivers, a thin slice of the whole height */}
          {s.get(S.bracket) > 0.001 && (
            <g>
              <path
                d={`M${BLOCK_END + 6},${stY(ST_BASE)} L${BLOCK_END + 18},${stY(ST_BASE)} L${BLOCK_END + 18},${stY(77.9)} L${BLOCK_END + 6},${stY(77.9)}`}
                fill="none"
                stroke={TXT}
                strokeWidth={3}
                pathLength={1}
                strokeDasharray={`${s.get(S.bracket)} 1`}
              />
              <line x1={BLOCK_END + 18} y1={stY(77.9) - 4} x2={BLOCK_END + 18} y2={stY(77.9) - 46} stroke={TXT} strokeWidth={1.5} opacity={0.6 * s.get(S.bracket)} />
              <Label x={BLOCK_END + 30} y={stY(77.9) - 62} anchor="end" size={28} weight={800} o={s.get(S.bracket)}>
                75.7 → 77.9: +2.2, same 0–80 scale
              </Label>
            </g>
          )}
          {/* the re-ranker was used on only some tasks */}
          <Label x={stepX(1) + STEP_W / 2} y={62} size={22} weight={600} color="#cfe9e5" o={s.get(S.some)}>
            used on only some tasks
          </Label>
        </g>
      )}

      {/* 5 · the biggest version, first; a closed entry a hair below */}
      {(() => {
        const o = 1 - s.get(S.bigOut);
        const bu = s.get(S.big);
        const cu = s.get(S.closed);
        if (o <= 0.001 || (bu <= 0 && cu <= 0)) return null;
        return (
          <g opacity={o}>
            <Bar x={520} w={110} v={80.6} u={bu} color={TEAL} />
            <Label x={520} y={FLOOR - barH(80.6) - 46} size={72} weight={800} o={clamp(bu * 2 - 1)}>
              80.6
            </Label>
            <Label x={520} y={FLOOR - barH(80.6) / 2} size={30} weight={800} color="#06302c" o={clamp(bu * 2 - 1)}>
              1st
            </Label>
            <Label x={520} y={FLOOR + 34} size={26} color={TEAL} o={bu}>
              WeMM 9B
            </Label>
            <Bar x={760} w={110} v={80.2} u={cu} color={OTHER} hollow />
            <Padlock x={760} y={FLOOR - barH(80.2) / 2} s={1.4} o={cu} />
            <Label x={760} y={FLOOR - barH(80.2) - 46} size={60} weight={800} color="#e3ebf4" o={clamp(cu * 2 - 1)}>
              80.2
            </Label>
            <Label x={760} y={FLOOR + 34} size={26} color={OTHER} o={cu}>
              closed entry
            </Label>
          </g>
        );
      })()}

      {/* 6 · WeChat's own 26 tasks: one pair of bars from zero, then five unnamed group pairs */}
      {(() => {
        const o = 1 - s.get(S.wcOut);
        if (o <= 0.001 || s.get(S.green) <= 0.001) return null;
        const a = s.get(S.wcW);
        const b = s.get(S.wcQ);
        const br = s.get(S.brk);
        const gp = s.get(S.groups);
        const glow = s.get(S.glowAV);
        const tc = s.get(S.tagCorner);
        const yW = FLOOR - barH(72.0);
        const yQ = FLOOR - barH(60.9);
        return (
          <g opacity={o}>
            <Label x={lerp(178, 60, tc)} y={lerp(76, 56, tc)} anchor="start" size={lerp(30, 22, tc)} weight={700} color="#c9f5da" o={s.get(S.wcTag)}>
              WeChat's own 26 tasks
            </Label>
            <Label x={340} y={124} size={26} weight={700} o={s.get(S.pairLbl)}>
              <tspan fill={TEAL}>WeMM 2B 72.0</tspan>
              <tspan fill={MUTE}>{' vs '}</tspan>
              <tspan fill="#d5dfea">Qwen 2B 60.9</tspan>
            </Label>
            <Bar x={WC_X[0]} w={WC_W} v={72.0} u={a} color={TEAL} />
            <Bar x={WC_X[1]} w={WC_W} v={60.9} u={b} color={OTHER} />
            {br > 0.001 && (
              <g>
                <path d={`M448,${yW} L462,${yW} L462,${yQ} L448,${yQ}`} fill="none" stroke={TXT} strokeWidth={3} pathLength={1} strokeDasharray={`${br} 1`} />
                <Label x={474} y={(yW + yQ) / 2} anchor="start" size={28} weight={800} o={br}>
                  11 points
                </Label>
              </g>
            )}
            {/* every task group, WeMM above Qwen; the first three are named, articles and videos glow at the end */}
            {gp > 0.001 && (
              <g>
                <Label x={GX} y={GY0 - 34} anchor="start" size={26} weight={700} color="#c9f5da" o={s.get(S.groupNote)}>
                  ahead in all 5 groups
                </Label>
                <line x1={GX} y1={GY0 - 12} x2={GX} y2={GY0 + 4 * GROW + 34} stroke={TXT} strokeWidth={1.5} opacity={0.4 * clamp(gp * 3)} />
                {GROUPS.map((gr, k) => {
                  const u = stag(gp, k, GROUPS.length, 0.45);
                  const y = GY0 + k * GROW;
                  const hl = k >= 3 ? glow : 0;
                  return (
                    <g key={k} opacity={clamp(u * 3)}>
                      {hl > 0.01 && <rect x={GX - 14} y={y - 8} width={540} height={GROW - 10} rx={10} fill={k === 3 ? GOLD : PINK} opacity={0.12 * hl} />}
                      <rect x={GX} y={y + 2} width={gr.w * GPX * u} height={13} rx={3} fill={TEAL} opacity={0.9} />
                      <rect x={GX} y={y + 18} width={gr.q * GPX * u} height={13} rx={3} fill={OTHER} opacity={0.85} />
                      {k < 3 &&
                        (gr.name === 'cross-domain matching' ? ['cross-domain', 'matching'] : [gr.name]).map((t, j, all) => (
                          <Label key={t} x={GX + gr.w * GPX + 16} y={y + 24 + (j - (all.length - 1) / 2) * 22 - (all.length - 1) * 6} anchor="start" size={22} weight={600} color="#d4dfe1" o={clamp(u * 3 - 2)}>
                            {t}
                          </Label>
                        ))}
                    </g>
                  );
                })}
                <ArticleCard id={`${ID}-art`} x={GX + 86.4 * GPX + 44} y={GY0 + 3 * GROW + 16} s={0.2} o={glow} />
                <VideoStrip id={`${ID}-vid`} x={GX + 68.8 * GPX + 48} y={GY0 + 4 * GROW + 16} s={0.2} o={glow} />
                <Label x={GX} y={GY0 + 4 * GROW + 70} anchor="start" size={24} weight={700} o={glow}>
                  articles 86.4 vs 75.5 · videos 68.8 vs 64.9
                </Label>
              </g>
            )}
          </g>
        );
      })()}

      {/* 7 · no audio: scored 0 on 11 audio tasks */}
      {s.get(S.speaker) > 0.001 && s.get(S.audioOut) < 1 && (
        <g opacity={1 - s.get(S.audioOut)}>
          <Speaker x={250} y={210} s={1.3} o={s.get(S.speaker)} cross={s.get(S.cross)} />
          <Label x={250} y={306} size={32} weight={700} o={s.get(S.cross)}>
            no audio
          </Label>
          <g opacity={s.get(S.zero)}>
            <rect x={160} y={418} width={180} height={3} rx={1.5} fill={TXT} opacity={0.8} />
            <rect x={225} y={414} width={50} height={4} rx={2} fill={TEAL} />
            <Label x={250} y={386} size={50} weight={800}>
              0
            </Label>
            <Label x={250} y={452} size={24} color="#d4dfe1">
              counted as 0 on 11 audio tasks
            </Label>
          </g>
        </g>
      )}
      {/* the biggest has no bigger teacher, so several versions were combined */}
      {(() => {
        const o = 1 - s.get(S.limOut);
        if (o <= 0.001) return null;
        const nt = s.get(S.noTeacher);
        return (
          <g opacity={o}>
            {nt > 0.001 && <circle cx={v.cx + 80} cy={v.cy + 24} r={v.r * 1.15} fill="none" stroke={TXT} strokeWidth={2} strokeDasharray="6 10" opacity={0.6 * nt} />}
            <Label x={v.cx} y={v.cy - v.r - 42} size={30} weight={700} o={s.get(S.lim)}>
              9B: no bigger teacher
            </Label>
            <Label x={v.cx} y={v.cy - v.r - 42} size={30} weight={700} o={s.get(S.mergeLbl)}>
              9B: several versions combined
            </Label>
          </g>
        );
      })()}
      {s.get(S.merge) > 0.001 &&
        s.get(S.merge) < 1 &&
        MERGE_FROM.map((p, i) => {
          const u = s.get(S.merge);
          const q = lerpP(p, [v.cx, v.cy], u);
          const r = lerp(60, v.r * 0.9, u);
          return <Globe key={i} id={ID} v={view(q[0], q[1], r, spin + i * 40)} o={clamp(u * 4) * (1 - clamp((u - 0.75) / 0.25))} skin={0.5} />;
        })}

      {/* 8 · three kinds go into the language model and come out as points on the map */}
      {S.items.map((ch, i) => {
        const u = s.get(ch);
        if (u <= 0.001 || u >= 1) return null;
        const itemO = clamp(u / 0.12) * (1 - clamp((u - 0.42) / 0.14));
        const fly = clamp((u - 0.5) / 0.5);
        const sp = onGlobe(v, NEAR[i][0], NEAR[i][1]);
        const p = lerpP([STACK_X, ITEM_Y[i]], [sp.x, sp.y], fly * fly * (3 - 2 * fly));
        return (
          <g key={i}>
            {i === 0 && <Ribbon x={STACK_X} y={ITEM_Y[0]} text="a rabbit in the grass" size={20} o={itemO} />}
            {i === 1 && <PhotoCard id={`${ID}-it1`} x={STACK_X} y={ITEM_Y[1]} s={0.7} o={itemO} />}
            {i === 2 && <VideoStrip id={`${ID}-it2`} x={STACK_X} y={ITEM_Y[2]} s={0.42} o={itemO} />}
            {u > 0.42 && <circle cx={p[0]} cy={p[1]} r={9} fill={COLORS[i]} opacity={clamp((u - 0.42) / 0.1)} />}
          </g>
        );
      })}

      {/* the rest of the batch, and later the near-misses: grey, pushed out */}
      {RING.map((_, i) => {
        const u = stag(s.get(S.ringIn), i, RING.length, 0.4);
        const flash = bump(s.get(S.flash));
        return <GlobeDot key={i} v={v} at={ringAt(i, ringD)} r={7} color={GREY} o={u * (0.85 - 0.3 * far + 0.45 * flash)} glow={0.4 + 1.4 * flash} />;
      })}
      {s.get(S.push) > 0.01 && s.get(S.push) < 0.99 &&
        [0, 3, 6, 9].map((i) => {
          const a = onGlobe(v, ...ringAt(i, ringD - 3.5));
          const b = onGlobe(v, ...ringAt(i, ringD + 0.5));
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={TXT} strokeWidth={2} strokeLinecap="round" opacity={0.7 * bump(s.get(S.push)) * a.a} />;
        })}
      {s.get(S.fence) > 0.001 && (
        <path d={ringPath(v, TARGET, 29)} fill="none" stroke={TXT} strokeWidth={2} strokeDasharray="5 7" opacity={0.5 * s.get(S.fence) * (1 - recOut)} />
      )}

      {/* the four */}
      {[0, 1, 2, 3].map((i) => {
        const d = dotOf(i);
        if (d.o <= 0.001) return null;
        return <GlobeDot key={i} v={v} at={d.at} r={13.5} color={COLORS[i]} half={i === 3 ? TEAL : undefined} o={d.o} glow={0.5 + 0.25 * arrive[i]} />;
      })}
      {/* their names, on the close, spaced apart */}
      {[0, 1, 2, 3].map((i) => {
        const l = arrive[i];
        if (l <= 0.001) return null;
        const sp = onGlobe(v, ...dotOf(i).at);
        const place = [
          { dx: -24, dy: -40, anchor: 'end' as const },
          { dx: 26, dy: -20, anchor: 'start' as const },
          { dx: -28, dy: 26, anchor: 'end' as const },
          { dx: 26, dy: 26, anchor: 'start' as const },
        ][i];
        return (
          <Label key={i} x={sp.x + place.dx} y={sp.y + place.dy} anchor={place.anchor} size={26} color={COLORS[i]} o={clamp(l * 2 - 0.6)}>
            {NAMES[i]}
          </Label>
        );
      })}

      {/* the teacher's scores run to the small sphere */}
      {teacher > 0.001 && (
        <g>
          <Label x={TV.x + 40} y={TV.y - TV.r - 24} size={28} weight={700} o={teacher}>
            teacher: 9B
          </Label>
          {[0, 1, 2].map((i) => {
            const from: P = [TV.x + TV.r * 0.78, TV.y - TV.r * 0.5 + i * TV.r * 0.5];
            const to = onGlobe(v, ...dotOf(i).at);
            const mid: P = [(from[0] + to.x) / 2 + 30, Math.min(from[1], to.y) - 40];
            return (
              <path
                key={i}
                d={`M${from[0]},${from[1]} Q${mid[0]},${mid[1]} ${to.x},${to.y}`}
                fill="none"
                stroke="#f6d9a0"
                strokeWidth={2.5}
                pathLength={1}
                strokeDasharray={`${s.get(S.threads)} 1`}
                opacity={0.8 * teacher}
              />
            );
          })}
        </g>
      )}

      {/* the points are an example */}
      <Example x={v.cx + v.r * 0.62} y={v.cy + v.r * 0.9} anchor="start" o={clamp(s.get(S.items[0]) * 3)} />

      {/* the code, typed out by the last word */}
      {s.get(S.code) > 0.001 && (
        <Label x={640 - CODE.length * 6.6} y={590} anchor="start" size={22} mono weight={500} color="#c7d3d6">
          {CODE.slice(0, Math.round(s.get(S.code) * CODE.length))}
        </Label>
      )}

      {/* what the recipe is, each on its phrase */}
      {(['start from a language model', 'pull matches, push the rest away', "copy a bigger model's scores"] as const).map((t, i) => (
        <Label key={i} x={70} y={200 + i * 100} anchor="start" size={28} weight={700} o={s.get(S.rec[i]) * (1 - recOut)}>
          {t}
        </Label>
      ))}
    </g>
  );
}

export const vizScene = () => scene;
