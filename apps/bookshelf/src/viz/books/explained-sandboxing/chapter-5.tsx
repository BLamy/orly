// The Sandbox, chapter 5: the same shape everywhere. A spine of four bones — boundary, channel, deny by default, cost —
// wears the browser's names on one side and the operating system's on the other. Then a glass box over an agent: the
// containment that makes verification possible, and trust extended one revocable notch at a time.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  Agent,
  CastDefs,
  Check,
  DIM,
  GOLD,
  Glow,
  INK,
  Motes,
  OK,
  SNIP_LIT,
  TAB_TEXT,
  Tag,
  Txt,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const OS = '#5eead4';
const BONE = { w: 250, h: 70, gap: 88 };
const SPINE = { x: 640, y: 292 };
const ROW = (i: number) => SPINE.y + (i - 1.5) * BONE.gap;
const BONES = ['boundary', 'channel', 'deny by default', 'cost'];
const BROWSER = ['a different origin', 'app-checked postMessage', 'createRuntime throws', 'snapshots + waiting'];
const LX = 478; // browser names end here
const RX = 806; // operating-system names start here
const ALLOWED = new Set([1, 4, 8]);
const BOX = { x: 640, y: 300, w: 300, h: 240 };
const FINAL_BOX = { x: 640, y: 272 };
const YOU = { x: 1010, y: 360 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel('cam', CAMERA_HOME);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: the spine rises and its bones light
  const rise = ch('rise');
  tl.tween(rise, 1, { at: 0, dur: 2.2, ease: ease.move });
  const lit = ch('lit');
  tl.tween(lit, 1, { at: voice.on(0, 'a hard boundary') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 2, { at: voice.on(0, 'one narrow channel') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 3, { at: voice.on(0, 'deny-by-default') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 4, { at: voice.on(0, 'a measured cost') - 0.05, dur: 0.5, ease: ease.enter });
  const light = ch('light');
  up(light, voice.on(0, 'Hold that skeleton') - 0.05, 1.0, ease.move);

  // line 1: general pattern, the operating system
  const stamp = ch('stamp'); // 0..1 lands on the spine, 1..2 shrinks to a pill at the top
  tl.tween(stamp, 1, { at: voice.on(1, 'general pattern') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(stamp, 2, { at: voice.on(1, 'Move down') - 0.2, dur: 0.9, ease: ease.move });
  const heads = ch('heads');
  up(heads, voice.on(1, 'the browser') - 0.05, 0.5);
  const osHead = ch('osHead');
  up(osHead, voice.on(1, 'operating system') - 0.05, 0.6, ease.move);
  const reappear = ch('reappear');
  tl.tween(reappear, 1, { at: voice.on(1, 'four bones reappear') - 0.05, dur: 1.4, ease: ease.linear });

  // line 2: the operating system's names
  const proc = ch('proc');
  tl.tween(proc, 1, { at: voice.on(2, 'process') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(proc, 2, { at: voice.on(2, 'namespace') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(proc, 3, { at: voice.on(2, 'virtual machine') - 0.05, dur: 0.4, ease: ease.enter });
  const sys = ch('sys');
  up(sys, voice.on(2, 'system call surface') - 0.05, 0.5);
  const grid = ch('grid');
  up(grid, voice.on(2, 'filter it') - 0.05, 0.6);
  const allow = ch('allow');
  up(allow, voice.on(2, 'allowing a short list') - 0.05, 0.6);
  const refuse = ch('refuse');
  up(refuse, voice.on(2, 'refusing the rest') - 0.05, 0.6);
  const block = ch('block');
  up(block, voice.on(2, 'block the syscalls') - 0.05, 0.5, ease.pop);
  const net = ch('net');
  up(net, voice.on(2, 'cut off the network') - 0.05, 0.5, ease.pop);
  const note = ch('note');
  up(note, voice.on(2, 'explicitly opened') - 0.05, 0.5);
  down(note, voice.at(3) + 2.6, 0.5);
  const upper = ch('upper'); // the first three rows' side names leave when the cost is the subject
  up(upper, voice.at(3), 0.6, ease.move);

  // line 3: same trade, different currency
  const osCost = ch('osCost');
  up(osCost, voice.on(3, 'mode switches') - 0.05, 0.5);
  const gloss = ch('gloss');
  up(gloss, voice.on(3, 'cache pollution') + 0.2, 0.5);
  const browserCost = ch('browserCost');
  tl.tween(browserCost, 1, { at: voice.on(3, 'snapshots and waits') - 0.05, dur: 0.6, ease: ease.linear });
  const coins = ch('coins');
  up(coins, voice.on(3, 'Same trade') - 0.05, 0.6, ease.pop);
  const currency = ch('currency');
  up(currency, voice.on(3, 'Same trade') - 0.05, 0.5);

  // line 4: the asymmetry, and the glass box
  const toCorner = ch('toCorner');
  up(toCorner, voice.at(4), 1.2, ease.move);
  const idea = ch('idea');
  up(idea, voice.at(4) + 0.4, 0.5);
  const agent = ch('agent');
  up(agent, voice.on(4, 'about agents') - 0.1, 0.6, ease.pop);
  const scaleIn = ch('scaleIn');
  up(scaleIn, voice.on(4, 'one asymmetry') - 0.1, 0.8, ease.move);
  down(scaleIn, voice.on(4, 'A sandbox is') - 0.05, 0.5);
  const feather = ch('feather');
  up(feather, voice.on(4, 'cheap to make') - 0.05, 0.6, ease.move);
  const block2 = ch('block2');
  up(block2, voice.on(4, 'expensive to trust') - 0.05, 0.5, ease.enter);
  const tilt = ch('tilt');
  tl.tween(tilt, 1, { at: voice.on(4, 'expensive to trust') + 0.3, dur: 0.8, ease: ease.pop });
  const box = ch('box');
  tl.tween(box, 1, { at: voice.on(4, 'physical form') - 0.1, dur: 0.7, ease: ease.pop });
  const you = ch('you');
  up(you, voice.on(4, 'it act on you') - 0.4, 0.5);
  const actOn = ch('actOn');
  up(actOn, voice.on(4, 'act without') - 0.05, 0.5);
  down(actOn, voice.at(5), 0.5);
  const sparks = ch('sparks');
  tl.tween(sparks, 1, { at: voice.on(4, 'act without') - 0.05, dur: 1.6, ease: ease.linear });

  // line 5: run the work safely, three ways
  const card = ch('card');
  up(card, voice.on(5, "verify an agent's work") - 0.05, 0.6, ease.pop);
  const acts = ch('acts');
  tl.tween(acts, 1, { at: voice.on(5, 'replay its recording') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(acts, 2, { at: voice.on(5, 'rerun its tests') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(acts, 3, { at: voice.on(5, 'sabotage its code') - 0.05, dur: 0.5, ease: ease.enter });
  const recoil = ch('recoil');
  tl.tween(recoil, 1, { at: voice.on(5, 'without the work reaching') - 0.05, dur: 1.8, ease: ease.linear });
  const verified = ch('verified');
  up(verified, voice.on(5, 'Containment') - 0.05, 0.7, ease.pop);
  const l5Out = ch('l5Out');
  up(l5Out, voice.at(6), 0.7, ease.move);

  // line 6: the spine in the box, the sentence, the dial
  const home = ch('home');
  up(home, voice.at(6) + 0.1, 1.4, ease.move);
  const sentence = ch('sentence');
  up(sentence, voice.on(6, 'cannot contain') - 0.05, 0.6);
  const dial = ch('dial');
  up(dial, voice.on(6, 'extend trust') - 0.05, 0.6, ease.pop);
  const notch = ch('notch');
  tl.tween(notch, 1, { at: voice.on(6, 'one careful') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(notch, 0.55, { at: voice.on(6, 'revocable') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(notch, 1, { at: voice.on(6, 'inch') - 0.05, dur: 0.5, ease: ease.pop });
  const inch = ch('inch');
  up(inch, voice.on(6, 'revocable') - 0.1, 0.5);
  const inch2 = ch('inch2');
  up(inch2, voice.on(6, 'inch') - 0.05, 0.5);
  const loose = ch('loose'); // the agent nobody contains
  up(loose, voice.on(6, 'cannot contain') - 0.1, 0.6, ease.pop);
  const unknown = ch('unknown');
  up(unknown, voice.on(6, 'cannot verify') - 0.05, 0.5, ease.pop);

  return {
    tl, cam, drift, rise, lit, light, stamp, heads, osHead, reappear, proc, sys, grid, allow, refuse, block, net, note,
    osCost, gloss, upper, browserCost, coins, currency, toCorner, idea, agent, scaleIn, feather, block2, tilt, box, you, actOn,
    sparks, card, acts, recoil, verified, l5Out, home, sentence, dial, notch, inch, inch2, loose, unknown,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Bone({ cx, cy, name, lit, showText, rise }: { cx: number; cy: number; name: string; lit: number; showText: number; rise: number }) {
  const w = BONE.w;
  const h = BONE.h;
  const body = mixHex('#8d8676', '#efe6cf', lit);
  const edge = mixHex('#5d574a', '#fff6dc', lit);
  return (
    <g transform={`translate(0 ${(1 - rise) * 60})`} opacity={rise}>
      {lit > 0.01 && <ellipse cx={cx} cy={cy} rx={w * 0.75} ry={h * 1.1} fill="#fff1c9" opacity={0.08 * lit} />}
      {/* the wings */}
      <path d={`M ${cx - w / 2 + 10} ${cy - 10} L ${cx - w / 2 - 34} ${cy - 22} Q ${cx - w / 2 - 44} ${cy} ${cx - w / 2 - 34} ${cy + 18} L ${cx - w / 2 + 10} ${cy + 12} Z`} fill={body} stroke={edge} strokeWidth={2} opacity={0.9} />
      <path d={`M ${cx + w / 2 - 10} ${cy - 10} L ${cx + w / 2 + 34} ${cy - 22} Q ${cx + w / 2 + 44} ${cy} ${cx + w / 2 + 34} ${cy + 18} L ${cx + w / 2 - 10} ${cy + 12} Z`} fill={body} stroke={edge} strokeWidth={2} opacity={0.9} />
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2.4} fill={body} stroke={edge} strokeWidth={2.5} />
      <rect x={cx - w / 2 + 10} y={cy - h / 2 + 6} width={w - 20} height={h * 0.28} rx={h * 0.14} fill="#ffffff" opacity={0.18 + 0.12 * lit} />
      {showText > 0.01 && (
        <text x={cx} y={cy + 10} fontSize={29} fontWeight={800} textAnchor="middle" fill={mixHex('#3a352c', '#2a2418', lit)} opacity={showText}>
          {name}
        </text>
      )}
    </g>
  );
}

function Spine({ cx, cy, k, lit, light, showText, rise, extra }: { cx: number; cy: number; k: number; lit: number; light: number; showText: number; rise: number; extra?: (i: number, y: number) => JSX.Element | null }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${k}) translate(${-SPINE.x} ${-SPINE.y})`}>
      {light > 0.01 && (
        <>
          <Glow x={SPINE.x} y={SPINE.y} r={420} color="#fff1c9" opacity={light * 0.9} />
          <ellipse cx={SPINE.x} cy={SPINE.y} rx={200} ry={260} fill="#fff1c9" opacity={0.05 * light} />
        </>
      )}
      <line x1={SPINE.x} x2={SPINE.x} y1={ROW(0) - 60} y2={ROW(3) + 60} stroke="#cfc6ae" strokeWidth={10} strokeLinecap="round" opacity={0.35 * rise} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={SPINE.x} cy={(ROW(i) + ROW(i + 1)) / 2} rx={70} ry={8} fill="#b8ad92" opacity={0.6 * rise} />
      ))}
      {BONES.map((b, i) => (
        <g key={b}>
          <Bone cx={SPINE.x} cy={ROW(i)} name={b} lit={Math.max(clamp(lit - i), light * 0.8)} showText={showText} rise={clamp(rise * 1.6 - (3 - i) * 0.2)} />
          {extra ? extra(i, ROW(i)) : null}
        </g>
      ))}
    </g>
  );
}

function Feather({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M -44 10 Q -10 -30 44 -14 Q 10 18 -44 10 Z" fill="#e9eef7" opacity={0.92} />
      <path d="M -50 14 L 40 -12" stroke="#9aa6b8" strokeWidth={2.5} />
    </g>
  );
}

function Dial({ cx, cy, r, u, opacity }: { cx: number; cy: number; r: number; u: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a0 = -140;
  const step = 28;
  const ang = a0 + step * u;
  const rad = (d: number) => (d * Math.PI) / 180;
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r + 10} fill="#0d1a17" stroke={OK} strokeOpacity={0.35} strokeWidth={2} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = rad(a0 + i * step - 90 + 90);
        return <line key={i} x1={cx + Math.cos(a) * (r - 2)} y1={cy + Math.sin(a) * (r - 2)} x2={cx + Math.cos(a) * (r + 8)} y2={cy + Math.sin(a) * (r + 8)} stroke={i <= Math.round(u) ? OK : '#4b5563'} strokeWidth={4} strokeLinecap="round" />;
      })}
      <circle cx={cx} cy={cy} r={r * 0.7} fill="#16231f" stroke={OK} strokeWidth={3} />
      <line x1={cx} y1={cy} x2={cx + Math.cos(rad(ang)) * r * 0.62} y2={cy + Math.sin(rad(ang)) * r * 0.62} stroke={OK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={OK} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>): number => s.get(c);
  const drift = n(scene.drift);
  const rise = n(scene.rise);
  const lit = n(scene.lit);
  const light = n(scene.light);
  const stamp = n(scene.stamp);
  const toCorner = smooth(n(scene.toCorner));
  const home = smooth(n(scene.home));
  const l5Out = n(scene.l5Out);
  const box = n(scene.box);
  const proc = n(scene.proc);
  const allow = n(scene.allow);
  const refuse = n(scene.refuse);
  const blockU = n(scene.block);
  const tilt = n(scene.tilt);
  const upper = n(scene.upper);

  // the spine: centre, then a small icon in the corner, then inside the glass box
  const spineK = lerp(lerp(1, 0.28, toCorner), 0.6, home);
  const spineX = lerp(lerp(SPINE.x, 96, toCorner), FINAL_BOX.x, home);
  const spineY = lerp(lerp(SPINE.y, 150, toCorner), FINAL_BOX.y, home);
  const labelsOp = 1 - toCorner;
  const breath = 1 + 0.012 * Math.sin(drift * 1.4);

  // the glass box: drops in at line 4, slides to its final place at line 6
  const bx = lerp(BOX.x, FINAL_BOX.x, home);
  const by = lerp(BOX.y, FINAL_BOX.y, home) - (1 - Math.min(1, box)) * 420;
  const boxOp = clamp(box * 3);

  const procWords = ['process', 'namespace', 'VM'];

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <Motes t={drift} n={34} seed={5} color="#fff1c9" opacity={0.55} />

      {/* the spine */}
      <g transform={`translate(${spineX} ${spineY}) scale(${breath}) translate(${-spineX} ${-spineY})`} opacity={1 - toCorner * 0.15}>
        <Spine
          cx={spineX}
          cy={spineY}
          k={spineK}
          lit={lit}
          light={light * (1 - toCorner)}
          showText={1 - Math.max(toCorner, home)}
          rise={rise}
          extra={(i, y) => {
            if (i !== 3 || n(scene.coins) <= 0.01 || toCorner > 0.99) return null;
            const c = Math.min(1, n(scene.coins)) * labelsOp;
            const hx = SPINE.x + 96;
            return (
              <g opacity={c}>
                <circle cx={SPINE.x - 96} cy={y} r={20} fill="#3b2c0c" stroke={GOLD} strokeWidth={3.5} />
                <circle cx={SPINE.x - 96} cy={y} r={12} fill="none" stroke={GOLD} strokeWidth={1.5} />
                <polygon
                  points={Array.from({ length: 6 }, (_, k) => {
                    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
                    return `${hx + Math.cos(a) * 21},${y + Math.sin(a) * 21}`;
                  }).join(' ')}
                  fill="#0c2a27"
                  stroke={OS}
                  strokeWidth={3.5}
                />
              </g>
            );
          }}
        />
      </g>

      {/* the browser's names */}
      {BROWSER.map((t, i) => {
        // the browser's name slides into the bone and goes as its operating-system name comes out the other side
        const swap = i === 0 ? clamp(proc) : i === 1 ? n(scene.sys) : i === 2 ? Math.max(blockU, n(scene.net)) : 0;
        return (
          <Txt key={t} x={LX + 60 * smooth(swap)} y={ROW(i) + 9} size={26} anchor="end" color={TAB_TEXT} opacity={clamp(lit - i) * labelsOp * (i === 3 ? 1 - n(scene.browserCost) : (1 - upper) * (1 - smooth(swap)))}>
            {t}
          </Txt>
        );
      })}
      <Txt x={LX} y={ROW(3) + 9} size={26} anchor="end" color={TAB_TEXT} opacity={n(scene.browserCost) * labelsOp}>
        snapshots and waits
      </Txt>
      <Txt x={RX + 170} y={100} size={30} weight={700} color={OS} opacity={n(scene.osHead) * labelsOp}>
        the operating system
      </Txt>
      <Txt x={RX - 6} y={ROW(2) + 56} size={26} weight={700} anchor="start" color={GOLD} opacity={n(scene.note) * labelsOp}>
        a filter alone is not a sandbox
      </Txt>
      {/* the four bones flicker as they reappear in the new column */}
      {n(scene.reappear) > 0.01 && n(scene.reappear) < 0.99 &&
        BONES.map((_, i) => {
          const u = clamp(n(scene.reappear) * 5 - i);
          return <rect key={i} x={RX - 6} y={ROW(i) - 4} width={60 * bump(u)} height={8} rx={4} fill={OS} opacity={0.8 * bump(u)} />;
        })}

      {/* the operating system's names */}
      <g opacity={labelsOp}>
        <text x={RX} y={ROW(0) + 9} fontSize={26} fontWeight={600} fill={OS} opacity={1 - upper} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 5 }}>
          {procWords.map((w, k) => (
            <tspan key={w} opacity={clamp(proc - k)}>
              {(k > 0 ? ' · ' : '') + w}
            </tspan>
          ))}
        </text>
        <Txt x={RX} y={ROW(1) - 6} size={24} anchor="start" color={OS} opacity={n(scene.sys) * (1 - upper)}>
          syscalls = requests to the kernel
        </Txt>
        {n(scene.grid) > 0.01 &&
          Array.from({ length: 12 }, (_, i) => {
            const ok = ALLOWED.has(i);
            const c = ok ? mixHex('#4b5563', OK, allow) : mixHex('#4b5563', SNIP_LIT, refuse);
            const x = RX + i * 27;
            const y = ROW(1) + 10;
            const u = clamp(n(scene.grid) * 13 - i);
            const shake = !ok && blockU > 0 && blockU < 1 ? Math.sin(blockU * 30 + i) * 2 : 0;
            return (
              <g key={i} opacity={u * (1 - upper)}>
                <rect x={x + shake} y={y} width={22} height={22} rx={4} fill={c} opacity={0.9} />
                {!ok && blockU > 0.5 && (
                  <path d={`M ${x + 6} ${y + 6} l 10 10 m 0 -10 l -10 10`} stroke="#1a0a0c" strokeWidth={3} strokeLinecap="round" />
                )}
              </g>
            );
          })}
        {n(scene.net) > 0.01 && (
          <g opacity={Math.min(1, n(scene.net)) * (1 - upper)}>
            <rect x={RX - 12} y={ROW(2) - 24} width={378} height={46} rx={12} fill="#0c2a27" stroke={OS} strokeWidth={2} strokeDasharray="8 5" />
            <Txt x={RX + 6} y={ROW(2) + 9} size={26} anchor="start" color={OS}>
              network: its own namespace
            </Txt>
          </g>
        )}
        <Txt x={RX} y={ROW(3) + 4} size={26} anchor="start" color={OS} opacity={n(scene.osCost)}>
          mode switches, cache pollution
        </Txt>
        <Txt x={RX} y={ROW(3) + 34} size={20} anchor="start" color={DIM} weight={500} opacity={n(scene.gloss)}>
          cache pollution = useful data pushed out
        </Txt>
        <Txt x={SPINE.x} y={ROW(3) + 82} size={30} weight={700} color={GOLD} opacity={n(scene.currency)}>
          same trade, different currency
        </Txt>
      </g>

      {/* the stamp: lands on the spine, then becomes a pill at the top */}
      {stamp > 0.01 && (() => {
        const k = clamp(stamp - 1);
        const x = SPINE.x;
        const y = 52;
        const sc = lerp(lerp(1.1, 0.78, clamp(stamp)), 0.62, smooth(k));
        const rot = lerp(-4, 0, smooth(k));
        return (
          <g opacity={Math.min(1, stamp) * labelsOp} transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
            <rect x={-300} y={-36} width={600} height={72} rx={14} fill="#1a1410" fillOpacity={0.92} stroke={GOLD} strokeWidth={5} />
            <text y={13} fontSize={38} fontWeight={800} textAnchor="middle" fill={GOLD}>
              general pattern, not almostnode
            </text>
          </g>
        );
      })()}

      {/* line 4: the scale of claim and trust */}
      {n(scene.scaleIn) > 0.01 && (() => {
        const u = n(scene.scaleIn);
        const ang = lerp(0, 9, tilt);
        const rad = (ang * Math.PI) / 180;
        const px = 640;
        const py = 176;
        const L = 220;
        const lx = px - Math.cos(rad) * L;
        const ly = py - Math.sin(rad) * L;
        const rx = px + Math.cos(rad) * L;
        const ry = py + Math.sin(rad) * L;
        const fe = n(scene.feather);
        const bl = n(scene.block2);
        return (
          <g opacity={Math.min(1, u)}>
            <line x1={px} y1={py} x2={px} y2={py + 230} stroke="#9aa3b2" strokeWidth={6} />
            <path d={`M ${px - 60} ${py + 236} h 120`} stroke="#9aa3b2" strokeWidth={8} strokeLinecap="round" />
            <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#cfd5df" strokeWidth={7} strokeLinecap="round" />
            <circle cx={px} cy={py} r={9} fill="#cfd5df" />
            {[
              [lx, ly],
              [rx, ry],
            ].map(([x, y], k) => (
              <g key={k}>
                <line x1={x} y1={y} x2={x - 50} y2={y + 96} stroke="#9aa3b2" strokeWidth={2} />
                <line x1={x} y1={y} x2={x + 50} y2={y + 96} stroke="#9aa3b2" strokeWidth={2} />
                <path d={`M ${x - 70} ${y + 96} Q ${x} ${y + 130} ${x + 70} ${y + 96} Z`} fill="#2a2f3a" stroke="#cfd5df" strokeWidth={3} />
              </g>
            ))}
            {fe > 0.01 && (
              <g opacity={fe}>
                <Feather x={lx} y={ly + 78 - (1 - fe) * 40 + Math.sin(drift * 2) * 3} rot={-8 + Math.sin(drift * 1.7) * 6} />
                <Txt x={lx} y={ly + 168} size={28} color={INK}>
                  a claim is cheap
                </Txt>
              </g>
            )}
            {bl > 0.01 && (
              <g opacity={Math.min(1, bl * 2)}>
                <rect x={rx - 44} y={ry + 96 - 70 - (1 - bl) * 120} width={88} height={70} rx={8} fill="#5b6270" stroke="#cfd5df" strokeWidth={3} />
                <Txt x={rx} y={ry + 168} size={28} color={INK}>
                  trust is expensive
                </Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* the agent and the glass box */}
      {n(scene.agent) > 0.01 && (() => {
        const a = Math.min(1, n(scene.agent)) * (1 - home);
        const cd = smooth(n(scene.card));
        const agentX = lerp(640, BOX.x - 70, cd);
        const agentY = lerp(400, BOX.y + 30, clamp(box));
        const s = lerp(70, 120, clamp(box)) * lerp(1, 0.8, cd);
        const arm = n(scene.sparks) > 0 ? Math.sin(drift * 7) * 0.8 : 0;
        return <Agent cx={agentX} cy={agentY} s={s} arm={arm} opacity={a} />;
      })()}
      {/* the agent's work card inside the box */}
      {n(scene.card) > 0.01 && (
        <g opacity={Math.min(1, n(scene.card)) * (1 - home)} transform={`translate(${BOX.x + 58} ${BOX.y + 10})`}>
          {(() => {
            const flash = Math.max(...[0, 1, 2].map((i) => bump(clamp((n(scene.acts) - i) * 1.4))));
            return (
              <g>
                <rect x={-46} y={-60} width={92} height={120} rx={10} fill="#141a26" stroke={mixHex('#c7d2e3', '#ffffff', flash)} strokeWidth={3} />
                {[0, 1, 2, 3, 4].map((k) => (
                  <rect key={k} x={-32} y={-42 + k * 20} width={k % 2 ? 44 : 64} height={8} rx={4} fill="#9fb4c4" opacity={0.7} />
                ))}
                {flash > 0.01 && <rect x={-46} y={-60} width={92} height={120} rx={10} fill="#ffffff" opacity={0.18 * flash} />}
              </g>
            );
          })()}
        </g>
      )}
      {boxOp > 0.01 && (
        <g opacity={boxOp}>
          <rect x={bx - BOX.w / 2 - 8} y={by - BOX.h / 2 - 8} width={BOX.w + 16} height={BOX.h + 16} rx={22} fill="none" stroke="#bfe9ff" strokeWidth={14} opacity={0.06} />
          <rect x={bx - BOX.w / 2} y={by - BOX.h / 2} width={BOX.w} height={BOX.h} rx={18} fill="#bfe9ff" fillOpacity={0.06} stroke="#d6f1ff" strokeWidth={3.5} />
          <polygon points={`${bx - BOX.w / 2 + 20},${by - BOX.h / 2 + 10} ${bx - BOX.w / 2 + 80},${by - BOX.h / 2 + 10} ${bx - BOX.w / 2 + 20},${by + BOX.h / 2 - 40}`} fill="#ffffff" opacity={0.07} />
          {/* the glass catching what the work throws at it */}
          {[0, 1, 2, 3, 4].map((i) => {
            const sp = Math.max(n(scene.sparks) > 0 && n(scene.sparks) < 1 ? clamp(n(scene.sparks) * 3 - i * 0.4) : 0, n(scene.recoil) > 0 && n(scene.recoil) < 1 ? clamp(n(scene.recoil) * 3 - i * 0.4) : 0);
            if (sp <= 0 || sp >= 1) return null;
            const sy = by - 70 + i * 34;
            const sx = lerp(bx + 10, bx + BOX.w / 2 - 4, Math.min(1, sp * 1.6));
            const hit = sp > 0.62;
            return (
              <g key={i}>
                {!hit && <circle cx={sx} cy={sy} r={5} fill={SNIP_LIT} />}
                {hit && <circle cx={bx + BOX.w / 2} cy={sy} r={6 + (sp - 0.62) * 50} fill="none" stroke={SNIP_LIT} strokeWidth={3} opacity={1 - (sp - 0.62) / 0.38} />}
              </g>
            );
          })}
        </g>
      )}
      {/* you, outside */}
      {n(scene.you) > 0.01 && (
        <g opacity={Math.min(1, n(scene.you)) * (1 - l5Out)}>
          <circle cx={YOU.x} cy={YOU.y - 40} r={20} fill="none" stroke={INK} strokeWidth={4} />
          <path d={`M ${YOU.x - 34} ${YOU.y + 44} Q ${YOU.x - 32} ${YOU.y - 10} ${YOU.x} ${YOU.y - 12} Q ${YOU.x + 32} ${YOU.y - 10} ${YOU.x + 34} ${YOU.y + 44}`} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Txt x={YOU.x} y={YOU.y + 86} size={30} weight={700}>
            you
          </Txt>
        </g>
      )}
      <Txt x={640} y={130} size={30} weight={700} color={OK} opacity={n(scene.actOn)}>
        act without acting on you
      </Txt>
      <Tag x={1110} y={70} text="the book's own idea" opacity={n(scene.idea) * (1 - home)} />

      {/* line 5: three ways to run the work, from outside the glass */}
      {['replay its recording', 'rerun its tests', 'sabotage its code'].map((t, i) => {
        const u = clamp(n(scene.acts) - i);
        if (u <= 0.01) return null;
        const y = BOX.y - 70 + i * 70;
        const firing = bump(clamp((n(scene.acts) - i) * 1.4));
        return (
          <g key={t} opacity={Math.min(1, u) * (1 - l5Out)}>
            <Txt x={440} y={y + 9} size={26} anchor="end" color={INK}>
              {t}
            </Txt>
            <line x1={452} x2={lerp(452, BOX.x + 10, firing)} y1={y} y2={lerp(y, BOX.y + 10, firing)} stroke={GOLD} strokeWidth={4} strokeLinecap="round" opacity={firing} />
            <circle cx={452} cy={y} r={6} fill={GOLD} />
          </g>
        );
      })}
      <Check cx={bx + BOX.w / 2 + 70} cy={by - 40} r={34} u={n(scene.verified)} />
      <Txt x={BOX.x} y={BOX.y - BOX.h / 2 - 26} size={30} weight={700} color={OK} opacity={n(scene.verified) * (1 - l5Out)}>
        contained → verifiable
      </Txt>

      {/* line 6: the agent outside any box, with nothing to check it by */}
      {n(scene.loose) > 0.01 && (
        <g opacity={Math.min(1, n(scene.loose))}>
          <Agent cx={1010} cy={300} s={96} arm={Math.sin(drift * 5) * 0.6} />
          {[0, 1, 2, 3].map((i) => {
            const f = (drift * 0.5 + i / 4) % 1;
            const a = -0.6 + i * 0.45;
            return <circle key={i} cx={1010 + Math.cos(a) * (60 + f * 90)} cy={262 + Math.sin(a) * (60 + f * 90)} r={4} fill={SNIP_LIT} opacity={0.8 * (1 - f)} />;
          })}
          <text x={1010} y={196} fontSize={72} fontWeight={800} textAnchor="middle" fill={SNIP_LIT} opacity={n(scene.unknown)} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 10 }}>
            ?
          </text>
        </g>
      )}

      {/* line 6: the sentence and the dial */}
      <Txt x={640} y={470} size={36} weight={800} opacity={n(scene.sentence)}>
        cannot contain → cannot verify
      </Txt>
      <Dial cx={300} cy={FINAL_BOX.y} r={48} u={n(scene.notch)} opacity={n(scene.dial)} />
      <Txt x={300} y={FINAL_BOX.y + 96} size={24} weight={600} color={OK} opacity={n(scene.inch)}>
        trust, one revocable
      </Txt>
      <Txt x={300} y={FINAL_BOX.y + 126} size={24} weight={600} color={OK} opacity={n(scene.inch2)}>
        inch at a time
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
