// Skills From Their Own Runs, chapter 5: one skill card and one large gate, the verifier. The card's upside
// (+3.53) and its cost, its downside (77.77 → 4.80), the gate's three tests, a short retrace of the book, two
// claims made cheap by a verifier, and the card walking through the gate to be frozen and signed.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CastDefs,
  DIM,
  GREEN,
  GREEN_DEEP,
  GREY_M,
  INK,
  Lock,
  ModeBar,
  Mark,
  PURPLE_LIT,
  RED,
  SLATE_LIT,
  SkillCard,
  TEAL_M,
  Tag,
  Txt,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  stag,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'arxiv-evoclaw-5';

// the gate: an arch, centred at gx; inner opening 200 wide
const GATE_Y = 470; // ground line
const GATE_TOP = 150;
const gatePath = (cx: number, w: number, top: number) => {
  const r = w / 2;
  return `M${cx - r} ${GATE_Y} V${top + r} A${r} ${r} 0 0 1 ${cx + r} ${top + r} V${GATE_Y}`;
};

type Pose = { x: number; y: number; k: number; rot: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const drift = tl.channel('drift', 0);
  tl.tween(drift, 1, { at: 0, dur: D, ease: ease.linear });

  const card = tl.channel<Pose>('card', { x: 330, y: 300, k: 0.78, rot: 0 });
  const cardIn = tl.channel('cardIn', 0);
  tl.tween(cardIn, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // line 0 — can compound: +3.53; but reuse wasn't cheaper
  const can = tl.channel('can', 0);
  const loop = tl.channel('loop', 0);
  tl.tween(loop, 1, { at: 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(loop, 0, { at: voice.on(1, 'wreck'), dur: 0.7, ease: ease.move });
  const rise = tl.channel('rise', 0);
  const cost = tl.channel('cost', 0);
  const notCheap = tl.channel('notCheap', 0);
  tl.tween(can, 1, { at: voice.on(0, 'can compound'), dur: 0.6, ease: ease.enter });
  tl.tween(rise, 1, { at: voice.on(0, 'one model'), dur: voice.after(0, 'points') - voice.on(0, 'one model'), ease: ease.move });
  tl.tween(cost, 1, { at: voice.on(0, 'twelve'), dur: 0.9, ease: ease.move });
  tl.tween(notCheap, 1, { at: voice.on(0, 'not cheaper'), dur: 0.5, ease: ease.pop });

  // line 1 — the other way: 77.77 → 4.80
  const knock = tl.channel('knock', 0);
  const fallBar = tl.channel('fallBar', 0);
  const sink = tl.channel('sink', 0);
  const once = tl.channel('once', 0);
  tl.tween(knock, 1, { at: voice.on(1, 'wreck'), dur: 0.9, ease: ease.move });
  tl.tween(card, { x: 300, y: 330, k: 0.7, rot: -6 }, { at: voice.on(1, 'fell'), dur: 1.6, ease: ease.move });
  tl.tween(fallBar, 1, { at: voice.on(1, 'deepseek'), dur: 0.7, ease: ease.enter });
  tl.tween(sink, 1, { at: voice.on(1, 'fell'), dur: voice.after(1, 'five') - voice.on(1, 'fell'), ease: ease.move });
  tl.tween(once, 1, { at: voice.on(1, 'each task'), dur: 0.6, ease: ease.enter });

  // line 2 — the gate: not intelligence, verification; three tests
  const l1out = tl.channel('l1out', 0);
  const gate = tl.channel('gate', 0);
  const notInt = tl.channel('notInt', 0);
  const verif = tl.channel('verif', 0);
  const tests = tl.channel('tests', 0);
  const bounce = tl.channel('bounce', 0);
  const bias = tl.channel('bias', 0);
  tl.tween(l1out, 1, { at: voice.at(2) - 0.3, dur: 0.7, ease: ease.move });
  tl.tween(card, { x: 250, y: 300, k: 0.66, rot: 0 }, { at: voice.at(2) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(gate, 1, { at: voice.on(2, 'advises'), dur: 1.2, ease: ease.move });
  tl.tween(notInt, 1, { at: voice.on(2, 'intelligence') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(notInt, 2, { at: voice.after(2, 'intelligence') - 0.2, dur: 0.4, ease: ease.draw });
  tl.tween(verif, 1, { at: voice.on(2, 'verification'), dur: 0.6, ease: ease.enter });
  tl.tween(bounce, 1, { at: voice.on(2, 'survives'), dur: 1.6, ease: ease.linear });
  tl.tween(tests, 1, { at: voice.on(2, 'fresh workspace'), dur: 0.4, ease: ease.enter });
  tl.tween(tests, 2, { at: voice.on(2, 'frozen'), dur: 0.4, ease: ease.enter });
  tl.tween(tests, 3, { at: voice.on(2, 'graded'), dur: 0.4, ease: ease.enter });
  tl.tween(bias, 1, { at: voice.on(2, 'memory'), dur: voice.after(2, 'bias') - voice.on(2, 'memory') + 0.3, ease: ease.linear });

  // line 3 — retrace the book: four objects along one line
  const l2out = tl.channel('l2out', 0);
  const beads = tl.channel('beads', 0);
  tl.tween(l2out, 1, { at: voice.at(3) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(card, { x: 190, y: 300, k: 0.0, rot: 0 }, { at: voice.at(3) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(beads, 1, { at: voice.on(3, 'frozen'), dur: 0.6, ease: ease.enter });
  tl.tween(beads, 2, { at: voice.on(3, 'toy'), dur: 0.6, ease: ease.enter });
  tl.tween(beads, 3, { at: voice.on(3, 'measured'), dur: 0.6, ease: ease.enter });
  tl.tween(beads, 4, { at: voice.on(3, 'two bars'), dur: 0.6, ease: ease.enter });
  const tile2 = tl.channel('tile2', 0);
  tl.tween(tile2, 1, { at: voice.on(3, 'general'), dur: 0.5, ease: ease.enter });
  tl.tween(tile2, 2, { at: voice.on(3, 'memorized'), dur: 0.5, ease: ease.enter });
  const tile3 = tl.channel('tile3', 0);
  tl.tween(tile3, 1, { at: voice.on(3, 'under one'), dur: 0.5, ease: ease.enter });
  tl.tween(tile3, 2, { at: voice.on(3, 'ninety'), dur: 0.7, ease: ease.move });

  // line 4 — two expensive claims, made cheap by a verifier
  const l3out = tl.channel('l3out', 0);
  const gate2 = tl.channel('gate2', 0);
  const claimL = tl.channel('claimL', 0);
  const claimR = tl.channel('claimR', 0);
  const cheap = tl.channel('cheap', 0);
  const signs = tl.channel('signs', 0);
  tl.tween(l3out, 1, { at: voice.at(4) - 0.2, dur: 0.7, ease: ease.move });
  tl.tween(gate2, 1, { at: voice.at(4), dur: 1.0, ease: ease.move });
  tl.tween(claimL, 1, { at: voice.on(4, 'agents book'), dur: 0.6, ease: ease.enter });
  tl.tween(claimL, 2, { at: voice.on(4, 'it works'), dur: 0.5, ease: ease.pop });
  tl.tween(claimR, 1, { at: voice.on(4, 'here'), dur: 0.5, ease: ease.enter });
  tl.tween(claimR, 2, { at: voice.on(4, 'i learned'), dur: 0.5, ease: ease.pop });
  tl.tween(cheap, 1, { at: voice.on(4, 'verifier') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(signs, 1, { at: voice.on(4, 'not the agent'), dur: 0.6, ease: ease.enter });

  // line 5 — the card walks through, is tested, frozen, signed
  const l4out = tl.channel('l4out', 0);
  const walk = tl.channel('walk', 0);
  const st = tl.channel('st', 0);
  const lock = tl.channel('lock', 0);
  const sign = tl.channel('sign', 0);
  const free = tl.channel('free', 0);
  const note = tl.channel('note', 0);
  tl.tween(l4out, 1, { at: voice.at(5) - 0.2, dur: 0.7, ease: ease.move });
  tl.set(card, { x: 230, y: 300, k: 0.0, rot: 0 }, voice.at(5) - 0.3);
  tl.tween(card, { x: 230, y: 300, k: 0.62, rot: 0 }, { at: voice.at(5), dur: 0.9, ease: ease.move });
  tl.tween(walk, 1, { at: voice.on(5, 'earn'), dur: voice.on(5, 'freeze') - voice.on(5, 'earn'), ease: ease.move });
  tl.tween(st, 1, { at: voice.on(5, 'transfers'), dur: 0.5, ease: ease.pop });
  tl.tween(st, 2, { at: voice.on(5, 'amortizes'), dur: 0.5, ease: ease.pop });
  tl.tween(lock, 1, { at: voice.on(5, 'freeze'), dur: 0.6, ease: ease.pop });
  tl.tween(st, 3, { at: voice.on(5, 'freeze'), dur: 0.5, ease: ease.pop });
  tl.tween(sign, 1, { at: voice.on(5, 'once it'), dur: 1.0, ease: ease.draw });
  tl.tween(free, 1, { at: voice.on(5, 'compounding'), dur: 0.6, ease: ease.enter });
  tl.tween(note, 1, { at: voice.on(5, 'never'), dur: 0.5, ease: ease.enter });

  return {
    tl, drift, card, cardIn, loop, can, rise, cost, notCheap,
    knock, fallBar, sink, once,
    l1out, gate, notInt, verif, tests, bounce, bias,
    l2out, beads, tile2, tile3,
    l3out, gate2, claimL, claimR, cheap, signs,
    l4out, walk, st, lock, sign, free, note,
  };
}
const scene = buildScene();
const T_L2 = voice.at(2);
const T_L3 = voice.at(3);
const T_L4 = voice.at(4);
const T_L5 = voice.at(5);

// ---------------------------------------------------------------------------
// The gate
// ---------------------------------------------------------------------------
function Gate({ cx, u, lit, w = 320 }: { cx: number; u: number; lit: number; w?: number }) {
  if (u <= 0.01) return null;
  const top = lerp(GATE_Y, GATE_TOP, smooth(u));
  const rim = mixHex('#4a5a70', GREEN, lit);
  return (
    <g opacity={clamp(u * 2)}>
      <path d={gatePath(cx, w + 70, top - 30)} fill="none" stroke="#0e141f" strokeWidth={0} />
      {/* thick stone arch: outer and inner outlines filled between */}
      <path
        d={`${gatePath(cx, w + 80, top - 40)} H${cx + w / 2} V${top + w / 2} A${w / 2} ${w / 2} 0 0 0 ${cx - w / 2} ${top + w / 2} V${GATE_Y} Z`}
        fill="#1b2433"
        stroke={rim}
        strokeWidth={3}
      />
      <path d={gatePath(cx, w, top)} fill={GREEN} fillOpacity={0.05 + 0.08 * lit} stroke={rim} strokeWidth={2} opacity={0.9} />
      <line x1={cx - w / 2 - 120} x2={cx + w / 2 + 120} y1={GATE_Y} y2={GATE_Y} stroke={SLATE_LIT} strokeWidth={2} />
      <Txt x={cx} y={GATE_Y + 34} size={26} weight={800} color={mixHex('#9aa0aa', GREEN, lit)}>
        verifier
      </Txt>
    </g>
  );
}

/** a price tag hanging from a string */
function PriceTag({ x, y, text, k, op, stamp, textOp = 1 }: { x: number; y: number; text: string; k: number; op: number; stamp: number; textOp?: number }) {
  if (op <= 0.01) return null;
  const w = Math.max(8, text.length) * 22 + 80;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={Math.min(1, op)}>
      <line x1={0} y1={-110} x2={-w / 2 + 30} y2={-28} stroke="#cdbf9f" strokeWidth={2} />
      <path d={`M${-w / 2} 0 L${-w / 2 + 30} -34 H${w / 2} V34 H${-w / 2 + 30} Z`} fill="#efe3c4" stroke="#a88f5c" strokeWidth={2.5} />
      <circle cx={-w / 2 + 30} cy={0} r={7} fill="#1b2433" />
      <text x={22} y={14} fontSize={40} fontFamily="Georgia, serif" fontWeight={700} fill="#3b2c12" textAnchor="middle" opacity={textOp}>
        {text}
      </text>
      {stamp > 0.01 && (
        <g transform={`translate(${w / 2 - 40} -30) rotate(-12) scale(${lerp(1.6, 1, clamp(stamp))})`} opacity={clamp(stamp * 2)}>
          <circle r={30} fill={GREEN_DEEP} stroke={GREEN} strokeWidth={3} />
          <path d="M-13 0 L-4 10 L14 -10" fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene;
  const t = s.t;
  const D = voice.duration;
  const g = (ch: (typeof c)['drift']) => s.get(ch);
  const drift = g(c.drift);
  const bob = Math.sin(drift * D * 1.0) * 3;

  const pose = s.get(c.card);
  const knock = g(c.knock);
  const l1out = g(c.l1out);
  const l2out = g(c.l2out);
  const l3out = g(c.l3out);
  const l4out = g(c.l4out);
  const walk = smooth(g(c.walk));
  const lockU = g(c.lock);

  // where the card is: its pose, and in line 5 walking into the gate
  const cardX = t >= T_L5 ? lerp(pose.x, 640, walk) : pose.x;
  const cardY = pose.y + bob;

  // line 0: +3.53, a climb from 90.97 to 94.50 (a 0–100 scale, 4 px per point, base at y 300)
  const rise = g(c.rise);
  const riseOp = (1 - knock) * (t < T_L2 ? 1 : 0);
  const cost = g(c.cost);
  const costOp = t < T_L2 ? 1 - knock : 0;

  // line 1: DeepSeek, 0–100 scale, 3 px per point
  const fallBar = g(c.fallBar);
  const sink = smooth(g(c.sink));
  const ddY = 460;
  const PXV = 3;
  const deep = lerp(77.77, 4.8, sink);

  // gate in lines 2 and 4–5
  const gateU = t < T_L3 ? g(c.gate) * (1 - l2out) : t < T_L4 ? 0 : t < T_L5 ? g(c.gate2) : 1;
  const tests = g(c.tests);
  const gateLit = t < T_L3 ? clamp(tests / 3) : t >= T_L5 ? clamp(g(c.st) / 3) : g(c.cheap);
  const gateX = t < T_L3 ? 700 : 640;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ================= the gate ================= */}
      <Gate cx={gateX} u={gateU} lit={gateLit} />

      {/* ================= line 0: the upside and its bill ================= */}
      {g(c.loop) > 0.01 && t < T_L2 && (() => {
        const a0 = drift * D * 1.2;
        const pts = Array.from({ length: 40 }, (_, i) => {
          const a = a0 + (i / 40) * Math.PI * 1.6;
          return `${330 + Math.cos(a) * 190},${300 + Math.sin(a) * 200}`;
        });
        const ae = a0 + Math.PI * 1.6;
        const hx = 330 + Math.cos(ae) * 190;
        const hy = 300 + Math.sin(ae) * 200;
        const tx = -Math.sin(ae);
        const ty = Math.cos(ae);
        return (
          <g opacity={g(c.loop) * 0.9}>
            <polyline points={pts.join(' ')} fill="none" stroke={PURPLE_LIT} strokeWidth={4} strokeLinecap="round" opacity={0.7} />
            <path d={`M${hx + tx * 14} ${hy + ty * 14} L${hx - ty * 10} ${hy + tx * 10} L${hx + ty * 10} ${hy - tx * 10} Z`} fill={PURPLE_LIT} />
          </g>
        );
      })()}
      {g(c.can) > 0.01 && t < T_L2 && (
        <Txt x={330} y={76} size={40} weight={850} color={GREEN} opacity={g(c.can) * (1 - knock)}>
          can compound
        </Txt>
      )}
      {rise > 0.01 && riseOp > 0.01 && (
        <g opacity={riseOp} transform={`translate(${60 * knock} ${120 * knock * knock}) rotate(${25 * knock} 820 300)`}>
          <Txt x={680} y={128} size={26} weight={750} anchor="start" color={INK}>
            MiniMax-M2.7 · nanobot
          </Txt>
          <ModeBar id={ID} mode="base" x={680} y={200} len={90.97 * 2.8 * clamp(rise * 2)} h={30} />
          <ModeBar id={ID} mode="post" x={680} y={244} len={94.5 * 2.8 * clamp(rise * 2 - 0.4)} h={30} />
          <Txt x={680 + 90.97 * 2.8 + 10} y={209} size={24} weight={750} anchor="start" color={GREY_M} opacity={clamp(rise * 2)}>
            90.97
          </Txt>
          <Txt x={680 + 94.5 * 2.8 + 10} y={253} size={24} weight={750} anchor="start" color={PURPLE_LIT} opacity={clamp(rise * 2 - 0.4)}>
            94.50
          </Txt>
          <Txt x={1200} y={140} size={56} weight={850} anchor="end" color={PURPLE_LIT} opacity={clamp(rise * 2 - 1)}>
            +3.53
          </Txt>
          <line x1={680} x2={680} y1={176} y2={268} stroke={INK} strokeWidth={2} opacity={0.5} />
        </g>
      )}
      {cost > 0.01 && costOp > 0.01 && (
        <g opacity={costOp * clamp(cost * 2)}>
          <line x1={680} x2={1200} y1={296} y2={296} stroke={INK} strokeWidth={2} opacity={0.35} />
          <Tag x={680} y={336} anchor="start" color={INK}>
            GPT-5.4 mini · OpenClaw · 12 tasks
          </Tag>
          <Txt x={1030} y={400} size={24} weight={650} anchor="start" color={DIM}>
            cost per run
          </Txt>
          {[
            { name: 'direct', color: GREY_M },
            { name: 'reuse', color: RED },
          ].map((b, i) => (
            <g key={b.name}>
              <Txt x={760} y={400 + i * 50} size={26} weight={700} anchor="end" color={b.color}>
                {b.name}
              </Txt>
              <rect x={776} y={382 + i * 50} width={240 * smooth(cost)} height={30} rx={6} fill={b.color} opacity={0.85} />
            </g>
          ))}
          {g(c.notCheap) > 0.01 && (
            <Txt x={1030} y={450} size={28} weight={800} anchor="start" color={RED} opacity={g(c.notCheap)}>
              not cheaper
            </Txt>
          )}
        </g>
      )}

      {/* ================= line 1: the other way ================= */}
      {fallBar > 0.01 && l1out < 0.99 && (
        <g opacity={fallBar * (1 - l1out)}>
          <Txt x={700} y={118} size={30} weight={800} anchor="start" color={INK}>
            DeepSeek-V4-Pro
          </Txt>
          <line x1={680} x2={940} y1={ddY} y2={ddY} stroke={INK} strokeWidth={2} opacity={0.5} />
          <rect x={720} y={ddY - 77.77 * PXV} width={70} height={77.77 * PXV} rx={8} fill={`url(#${ID}-bar-base)`} />
          <Txt x={755} y={ddY - 77.77 * PXV - 14} size={28} weight={800} color={GREY_M}>
            77.77
          </Txt>
          {sink > 0.001 && <rect x={830} y={ddY - deep * PXV} width={70} height={deep * PXV} rx={8} fill={`url(#${ID}-bar-pre)`} />}
          {sink > 0.3 && sink < 1 && <circle cx={865} cy={ddY - 10} r={30 + 50 * sink} fill={RED} opacity={0.35 * bump(sink)} />}
          {sink > 0.97 && (
            <Txt x={865} y={ddY - deep * PXV - 14} size={36} weight={850} color={RED} opacity={clamp((sink - 0.97) * 33)}>
              4.80
            </Txt>
          )}
          <Txt x={755} y={ddY + 32} size={22} weight={700} color={GREY_M}>
            Baseline
          </Txt>
          <Txt x={865} y={ddY + 32} size={22} weight={700} color={TEAL_M}>
            Pre skill
          </Txt>
          {sink > 0.5 && (
            <Txt x={918} y={ddY - 14} size={24} weight={700} anchor="start" color={TEAL_M} opacity={clamp(sink * 2 - 1)}>
              wrote 27 skills first
            </Txt>
          )}
          {g(c.once) > 0.01 && (
            <g opacity={g(c.once)}>
              <Tag x={1090} y={250} color={AMBER} size={24}>
                each task ran once
              </Tag>
              <Txt x={1090} y={312} size={26} weight={750} color={INK} opacity={clamp((t - voice.on(1, 'isolate')) / 0.4)}>
                cause not isolated
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================= line 2: verification ================= */}
      {t >= T_L2 - 0.5 && t < T_L3 + 0.8 && (
        <g opacity={1 - l2out}>
          {g(c.notInt) > 0.01 && (
            <g opacity={clamp(g(c.notInt))}>
              <Txt x={700} y={78} size={30} weight={700} color={DIM}>
                intelligence
              </Txt>
              <line x1={612} x2={612 + 176 * clamp(g(c.notInt) - 1)} y1={68} y2={68} stroke={RED} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
          {g(c.verif) > 0.01 && (
            <Txt x={700} y={308} size={40} weight={850} color={GREEN} opacity={g(c.verif)}>
              verification
            </Txt>
          )}
          {/* three tests, lit as named */}
          {['fresh workspace', 'frozen files', 'graded checks'].map((w, i) => {
            const u = clamp(tests - i);
            if (u <= 0.01) return null;
            const y = 210 + i * 90;
            return (
              <g key={w} opacity={u} transform={`translate(${16 * (1 - u)} 0)`}>
                <circle cx={950} cy={y - 8} r={22 + 5 * bump((g(c.bias) * 3 + i * 0.33) % 1)} fill={GREEN_DEEP} stroke={GREEN} strokeWidth={3} />
                {i === 0 && <rect x={938} y={y - 18} width={24} height={20} rx={4} fill="none" stroke="#ffffff" strokeWidth={2.5} />}
                {i === 1 && <Lock id={ID} x={950} y={y - 12} s={0.36} />}
                {i === 2 && [0, 1, 2].map((d) => <circle key={d} cx={942 + d * 8} cy={y - 8} r={3} fill="#ffffff" />)}
                <Txt x={984} y={y} size={28} weight={750} anchor="start" color={GREEN}>
                  {w}
                </Txt>
              </g>
            );
          })}
          {g(c.bounce) > 0.01 && (
            <Txt x={700} y={360} size={24} weight={700} color={INK} opacity={clamp(g(c.bounce) * 4) * (1 - l2out)}>
              a test it could fail
            </Txt>
          )}
          {/* a weak skill tries the gate and is bounced back */}
          {g(c.bounce) > 0.01 && g(c.bounce) < 0.99 && (() => {
            const u = g(c.bounce);
            const x = u < 0.5 ? lerp(380, 560, smooth(u * 2)) : lerp(560, 400, smooth((u - 0.5) * 2));
            return (
              <g opacity={bump(u) * 1.5}>
                <SkillCard id={ID} x={x} y={400} k={0.22} crack={u > 0.5 ? 1 : 0} bad={u > 0.5 ? 1 : 0} />
                {u > 0.48 && u < 0.7 && <Mark x={560} y={340} r={20} ok={false} />}
              </g>
            );
          })()}
        </g>
      )}

      {/* ================= line 3: retrace the book ================= */}
      {t >= T_L3 - 0.2 && t < T_L4 + 0.6 && (
        <g opacity={1 - l3out}>
          <line x1={110} x2={110 + 1060 * clamp(g(c.beads) / 4 + 0.08)} y1={420} y2={420} stroke={INK} strokeWidth={2} opacity={0.4} />
          {[0, 1, 2, 3].map((i) => {
            const u = clamp(g(c.beads) - i);
            const x = 200 + i * 290;
            if (u <= 0.01) return null;
            return (
              <g key={i} opacity={u} transform={`translate(0 ${20 * (1 - u)})`}>
                <circle cx={x} cy={420} r={8} fill={PURPLE_LIT} />
                {i === 0 && (
                  <g>
                    <SkillCard id={ID} x={x} y={290} k={0.56} title="skill" steps={['x', 'x']} show={{ title: 1, steps: 1 }} />
                    <Lock id={ID} x={x + 56} y={180} s={0.66} />
                    <Txt x={x} y={466} size={26} weight={750}>
                      frozen file
                    </Txt>
                  </g>
                )}
                {i === 1 && (
                  <g>
                    <SkillCard id={ID} x={x - 64} y={295} k={0.4} opacity={clamp(g(c.tile2))} />
                    <SkillCard id={ID} x={x + 64} y={295} k={0.4} crack={clamp(g(c.tile2) - 1)} bad={clamp(g(c.tile2) - 1)} opacity={clamp(g(c.tile2) - 1)} />
                    <Txt x={x} y={466} size={26} weight={750}>
                      general vs memorized
                    </Txt>
                    <Tag x={x} y={196} dashed size={20}>
                      toy example
                    </Tag>
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <ModeBar id={ID} mode="post" x={x - 110} y={270} len={0.99 * 2.3} h={36} />
                    <ModeBar id={ID} mode="post" x={x - 110} y={330} len={96.17 * 2.3 * smooth(clamp(g(c.tile3) - 1))} h={36} />
                    <line x1={x - 110} x2={x - 110} y1={246} y2={354} stroke={INK} strokeWidth={2} opacity={0.5} />
                    <Txt x={x - 96} y={279} size={26} weight={800} anchor="start" color={PURPLE_LIT} opacity={clamp(g(c.tile3))}>
                      0.99
                    </Txt>
                    <Txt x={x - 110 + 96.17 * 2.3 * smooth(clamp(g(c.tile3) - 1)) - 6} y={312} size={26} weight={800} anchor="end" color={PURPLE_LIT} opacity={clamp(g(c.tile3) - 1)}>
                      96.17
                    </Txt>
                    <Txt x={x} y={466} size={26} weight={750}>
                      the spread
                    </Txt>
                  </g>
                )}
                {i === 3 && (
                  <g>
                    {[GREEN, AMBER].map((col, j) => (
                      <path key={j} d={`M${x - 100 + j * 110} 400 V270 A45 45 0 0 1 ${x - 10 + j * 110} 270 V400`} fill={col} fillOpacity={0.1} stroke={col} strokeWidth={5} />
                    ))}
                    <Txt x={x} y={466} size={26} weight={750}>
                      quality + cost
                    </Txt>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* ================= line 4: two claims ================= */}
      {t >= T_L4 - 0.2 && t < T_L5 + 0.8 && (
        <g opacity={1 - l4out}>
          {(['L', 'R'] as const).map((side) => {
            const u = side === 'L' ? g(c.claimL) : g(c.claimR);
            const cheap = smooth(g(c.cheap));
            const x = side === 'L' ? 250 : 1030;
            const head = side === 'L' ? 'the agents book' : 'this book';
            const text = side === 'L' ? '“it works”' : '“I learned something”';
            const k = lerp(1, 0.75, cheap) * (side === 'R' ? 0.7 : 0.9);
            return (
              <g key={side}>
                <Txt x={x} y={140} size={26} weight={700} color={DIM} opacity={clamp(u)}>
                  {head}
                </Txt>
                <g transform={`rotate(${Math.sin(drift * D * 1.1 + (side === 'L' ? 0 : 2)) * 3} ${x} 190)`}>
                  <PriceTag x={x} y={300} text={u > 1.02 ? text : ''} k={k} op={clamp(u)} stamp={g(c.cheap)} textOp={clamp(u - 1)} />
                </g>
              </g>
            );
          })}
          {g(c.signs) > 0.01 && (
            <Txt x={640} y={74} size={30} weight={800} color={GREEN} opacity={g(c.signs)}>
              the verifier signs off, not the agent
            </Txt>
          )}
        </g>
      )}

      {/* ================= line 5: stamps, the lock, the signature ================= */}
      {t >= T_L5 && (
        <g>
          {['prove it transfers', 'prove it pays back', 'freeze it'].map((w, i) => {
            const u = clamp(g(c.st) - i);
            if (u <= 0.01) return null;
            const y = 210 + i * 80;
            return (
              <g key={w} transform={`translate(${900} ${y}) scale(${lerp(1.3, 1, u)})`} opacity={clamp(u * 2)}>
                <Mark x={20} y={-8} r={20} ok />
                <Txt x={52} y={2} size={28} weight={800} anchor="start" color={i === 2 ? AMBER : GREEN}>
                  {w}
                </Txt>
              </g>
            );
          })}
          {g(c.sign) > 0.01 && (
            <g>
              <path d="M900 450 c14 -26 24 -26 22 -4 c-2 18 10 18 20 -6 c8 -18 16 -16 16 2 c0 14 12 14 24 -2 c8 -10 18 -10 30 -2" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray={`${g(c.sign)} 1`} />
              <Txt x={1030} y={452} size={24} weight={700} anchor="start" color={DIM} opacity={g(c.sign)}>
                human review
              </Txt>
            </g>
          )}
          {g(c.free) > 0.01 && (
            <Txt x={640} y={78} size={38} weight={850} color={AMBER} opacity={g(c.free)}>
              compounding is never free
            </Txt>
          )}
          {g(c.note) > 0.01 && (
            <g opacity={g(c.note)}>
              <Txt x={250} y={300} size={22} weight={650} color={DIM}>
                a research benchmark,
              </Txt>
              <Txt x={250} y={330} size={22} weight={650} color={DIM}>
                not a deployment recipe
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ================= the card ================= */}
      {pose.k > 0.01 && (
        <g>
          <SkillCard id={ID} x={cardX} y={cardY} k={pose.k} rot={pose.rot} opacity={g(c.cardIn)} title="a skill" steps={['x', 'x', 'x']} show={{ title: 1, steps: 1 }} ruled />
          <Lock id={ID} x={cardX + 100 * pose.k} y={cardY - 194 * pose.k} s={1.1 * pose.k} shut={lockU} opacity={lockU} />
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
