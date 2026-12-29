// Awakening Static Worlds, chapter 1: a frozen world stops teaching, and a red membrane grows around its interface.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { ReactElement } from 'react';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  ACT,
  AMBER,
  ActionToken,
  CastDefs,
  Chip,
  DIM,
  FAIL,
  FROST,
  GREEN_LIT,
  Glow,
  INK,
  Learner,
  Membrane,
  OBS,
  ObsToken,
  Port,
  RED_LIT,
  Txt,
  UI,
  Verifier,
  WORLD_LIT,
  World,
  clamp,
  lerp,
  mixHex,
  smooth,
  span,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry, worked out once.
// ---------------------------------------------------------------------------
const WX = 720; // the world
const WY = 285;
const WS = 240;
const R1 = WS + 60; // ring 1 centre-line size
const R2 = WS + 144; // ring 2
const BAND = 22;
const LX = 200; // the learner
const LY = 285;
const VX = 1130; // the verifier
const VY = 285;

/** the four ports on the side facing the learner, then evaluate on the far side */
const PORTS = [
  { name: 'reset', y: 187, side: -1, labelDy: 8 },
  { name: 'step', y: 247, side: -1, labelDy: -16 },
  { name: 'observe', y: 323, side: -1, labelDy: 34 },
  { name: 'state', y: 383, side: -1, labelDy: 30 },
  { name: 'evaluate', y: 285, side: 1, labelDy: -16 },
] as const;
const CHIPS = ['ALFWorld', 'WebArena', 'SWE-bench Verified', 'SpreadsheetBench', 'OfficeQA'];

const portX = (side: number, out: number): number => WX + side * lerp(R1 / 2, R2 / 2, out);

// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 565, y: 300, k: 1.22 }, cameraInterp);
  tl.tween(cam, CAMERA_HOME, { at: voice.end(1) + 0.15, dur: 1.4, ease: ease.move });
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const ch = (name: string, v = 0) => tl.channel(name, v);
  const on = (c: ReturnType<typeof ch>, at: number, dur = 0.5, to = 1, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });

  // line 0: lessons flow, then run dry
  const worldIn = ch('worldIn');
  const learnerIn = ch('learnerIn');
  on(worldIn, 0, 0.45);
  on(learnerIn, 0.1, 0.45);
  const worldLab = ch('worldLab');
  on(worldLab, 0.3);
  on(worldLab, 27.4, 0.5, 0);
  const learnerLab = ch('learnerLab');
  on(learnerLab, 0.3);
  const flow = ch('flow');
  on(flow, voice.on(0, 'learns'), 0.7);
  on(flow, voice.on(0, 'nothing new'), 1.1, 0, ease.move);
  const bright = ch('bright', 0.1);
  tl.tween(bright, 0.85, { at: voice.on(0, 'learns') + 0.3, dur: 6.0, ease: ease.linear });
  const lessonsLab = ch('lessonsLab');
  on(lessonsLab, voice.on(0, 'learns') + 0.1);
  on(lessonsLab, voice.on(0, 'nothing new') + 0.5, 0.4, 0);
  const dim = ch('dim');
  on(dim, voice.on(0, 'nothing new'), 1.0, 1, ease.move);
  on(dim, voice.on(2, 'wraps'), 1.4, 0, ease.move);
  const nothingLab = ch('nothingLab');
  on(nothingLab, voice.on(0, 'nothing new'));
  on(nothingLab, voice.on(1, 'static') - 0.4, 0.4, 0);
  const stopLab = ch('stopLab');
  on(stopLab, voice.on(0, 'stops helping'));
  on(stopLab, voice.at(1) + 1.0, 0.4, 0);

  // line 1: static; the same card, dealt again and again; the learner changes
  const frost = ch('frost');
  on(frost, voice.on(1, 'static'), 0.9, 1, ease.move);
  const staticLab = ch('staticLab');
  on(staticLab, voice.on(1, 'static'));
  on(staticLab, voice.at(2) - 0.1, 0.4, 0);
  const deal = ch('deal');
  tl.tween(deal, 3, { at: voice.on(1, 'repeats'), dur: 3.3, ease: ease.linear });
  const cardLab = ch('cardLab');
  on(cardLab, voice.on(1, 'repeats'));
  on(cardLab, voice.at(2) + 0.3, 0.4, 0);
  const cardOut = ch('cardOut');
  on(cardOut, voice.at(2) + 0.3, 0.7, 1, ease.move);
  const grow = ch('grow');
  on(grow, voice.on(1, 'learner changes'), 0.9, 1, ease.move);

  // line 2: the membrane
  const ehLab = ch('ehLab');
  on(ehLab, voice.on(2, 'Environment Harness') + 0.1);
  on(ehLab, voice.on(5, 'wrapper'), 0.4, 0);
  const stay = ch('stay');
  on(stay, voice.on(2, 'leaves'), 0.4);
  on(stay, voice.after(2, 'in place') + 0.3, 0.6, 0);
  const ring1 = ch('ring1');
  tl.tween(ring1, 1, { at: voice.on(2, 'wraps'), dur: 1.5, ease: ease.draw });
  const memLab = ch('memLab');
  on(memLab, voice.on(2, 'membrane'));
  on(memLab, voice.on(5, 'itself'), 0.4, 0);
  const edge = ch('edge');
  on(edge, voice.on(2, 'interface'), 0.5);
  on(edge, voice.at(3) + 0.8, 0.5, 0);
  const ifaceLab = ch('ifaceLab');
  on(ifaceLab, voice.on(2, 'interface'));
  on(ifaceLab, voice.at(3) + 0.8, 0.4, 0);

  // line 3: the five ports
  const portWords = ['Reset', 'step', 'observe', 'state', 'evaluate'];
  const ports = portWords.map((w, i) => {
    const c = ch(`port${i}`);
    on(c, voice.on(3, w) - 0.05, 0.45, 1, ease.pop);
    return c;
  });
  const portLabOut = ch('portLabOut');
  on(portLabOut, voice.at(8) - 0.2, 0.4);
  const rim = ch('rim');
  on(rim, voice.on(3, 'shared boundary'), 0.6);
  on(rim, voice.end(3) + 0.6, 0.9, 0.25, ease.move);

  // line 4 onward: actions in, observations out, a cycle of 3 s
  const CYC = 3.0;
  const cycStart = voice.on(4, 'action');
  const CYCLES = 11;
  const cyc = ch('cyc');
  tl.tween(cyc, CYCLES, { at: cycStart, dur: CYC * CYCLES, ease: ease.linear });
  const tokLab = ch('tokLab');
  on(tokLab, cycStart);
  on(tokLab, voice.end(4) + 0.4, 0.4, 0);
  const policyLab = ch('policyLab');
  on(policyLab, voice.on(4, 'policy'));
  on(policyLab, voice.on(5, 'without') - 0.3, 0.4, 0);

  // line 5: the wrapper is itself an environment; a second layer
  const block1 = ch('block1');
  on(block1, voice.on(5, 'actionable'), 0.5);
  on(block1, voice.on(5, 'another') + 0.3, 0.6, 0);
  const layer1Lab = ch('layer1Lab');
  on(layer1Lab, voice.on(5, 'itself'));
  const ring2 = ch('ring2');
  tl.tween(ring2, 1, { at: voice.on(5, 'another layer'), dur: 1.3, ease: ease.draw });
  const layer2Lab = ch('layer2Lab');
  on(layer2Lab, voice.on(5, 'layer'));
  on(layer1Lab, voice.at(8) - 0.1, 0.4, 0);
  on(layer2Lab, voice.at(8) - 0.1, 0.4, 0);
  const portOut = ch('portOut');
  on(portOut, voice.on(5, 'layer') + 0.3, 0.9, 1, ease.move);
  const sameLab = ch('sameLab');
  on(sameLab, voice.on(5, 'without'));
  on(sameLab, voice.end(6) + 0.3, 0.4, 0);

  // line 6: frozen inside, reshaped in transit
  const freeze = ch('freeze');
  on(freeze, voice.on(6, 'frozen') - 0.1, 0.8, 1, ease.move);
  const frozenLab = ch('frozenLab');
  on(frozenLab, voice.on(6, 'frozen'));
  on(frozenLab, voice.at(8) - 0.1, 0.4, 0);
  const reshape = ch('reshape');
  on(reshape, voice.on(6, 'reshapes'), 0.3);
  const reshLab = ch('reshLab');
  on(reshLab, voice.on(6, 'reshapes'));
  on(reshLab, voice.at(7) + 1.8, 0.4, 0);

  // line 7: the verifier, the start, and no swapping
  const vline = ch('vline');
  tl.tween(vline, 1, { at: voice.on(7, 'Evaluation'), dur: 1.6, ease: ease.draw });
  const ver = ch('ver');
  on(ver, voice.on(7, 'original') - 0.1, 0.5, 1, ease.pop);
  const verLab = ch('verLab');
  on(verLab, voice.on(7, 'original'));
  const judge = ch('judge');
  on(judge, voice.on(7, 'judges'), 0.35);
  on(judge, voice.after(7, 'final state'), 0.7, 0, ease.move);
  const goal = ch('goal');
  on(goal, voice.on(7, 'final'), 0.5);
  on(goal, voice.at(8) - 0.3, 0.5, 0);
  const startIn = ch('startIn');
  on(startIn, voice.on(7, 'A wrapper'), 0.4);
  const startMove = ch('startMove');
  on(startMove, voice.on(7, 'change the start'), 1.1, 1, ease.move);
  const ghost = ch('ghost');
  tl.tween(ghost, 1, { at: voice.on(7, 'cannot'), dur: 0.8, ease: ease.move });
  tl.tween(ghost, 2, { at: voice.on(7, 'another') + 0.1, dur: 0.8, ease: ease.move });
  const vlock = ch('vlock');
  on(vlock, voice.on(7, 'cannot') + 0.3, 0.5, 1, ease.pop);
  const swapLab = ch('swapLab');
  on(swapLab, voice.on(7, 'cannot swap'));
  on(swapLab, voice.on(8, 'benchmarks'), 0.4, 0);

  // line 8: five benchmarks dock; the frozen card becomes this learner's card
  const chips = ch('chips');
  tl.tween(chips, 5, { at: voice.on(8, 'Five'), dur: 2.6, ease: ease.linear });
  const card2 = ch('card2');
  on(card2, voice.on(8, 'One frozen'), 0.6);
  const shaped = ch('shaped');
  on(shaped, voice.on(8, 'shaped'), 0.9, 1, ease.move);

  return {
    tl, cam, life, worldIn, learnerIn, worldLab, learnerLab, flow, bright, lessonsLab, dim, nothingLab, stopLab,
    frost, staticLab, deal, cardLab, cardOut, grow, ehLab, stay, ring1, memLab, edge, ifaceLab, ports, portLabOut, rim,
    cyc, tokLab, policyLab, block1, layer1Lab, ring2, layer2Lab, portOut, sameLab, freeze, frozenLab, reshape, reshLab,
    vline, ver, verLab, judge, goal, startIn, startMove, ghost, vlock, swapLab, chips, card2, shaped, CYCLES,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function TaskCard({ x, y, k = 1, opacity = 1, shaped = 0 }: { x: number; y: number; k?: number; opacity?: number; shaped?: number }) {
  if (opacity <= 0.01) return null;
  const w = 214;
  const h = 88;
  const edgeCol = mixHex('#cfe6f7', AMBER, shaped);
  const fill = mixHex('#1a2b3c', '#3a2a0e', shaped);
  return (
    <g opacity={opacity} transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-w / 2 + 4} y={-h / 2 + 6} width={w} height={h} rx={12 + 20 * shaped} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12 + 20 * shaped} fill={fill} stroke={edgeCol} strokeWidth={2.4} />
      {shaped < 0.99 && (
        <g opacity={1 - shaped}>
          <line x1={-w / 2 + 10} y1={-h / 2 + 4} x2={-w / 2 + 34} y2={-h / 2 + 4} stroke={FROST} strokeWidth={3} strokeLinecap="round" />
          <line x1={w / 2 - 30} y1={h / 2 - 4} x2={w / 2 - 10} y2={h / 2 - 4} stroke={FROST} strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      {shaped > 0.01 && <circle cx={w / 2 - 16} cy={-h / 2 + 16} r={7} fill={AMBER} opacity={shaped} />}
      <text x={0} y={-6} fontSize={23} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={INK}>
        put a clean mug
      </text>
      <text x={0} y={24} fontSize={23} fontFamily={UI} fontWeight={600} textAnchor="middle" fill={INK}>
        on the desk
      </text>
    </g>
  );
}

function Flag({ x, y, opacity }: { x: number; y: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <line x1={x} y1={y + 18} x2={x} y2={y - 22} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${x} ${y - 22} L${x + 26} ${y - 14} L${x} ${y - 6} Z`} fill={GREEN_LIT} />
    </g>
  );
}

// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>): number => s.get(c);
  const life = g(scene.life);
  const worldIn = g(scene.worldIn);
  const grow = g(scene.grow);
  const lr = 40 + 12 * grow;
  const bright = g(scene.bright) + 0.5 * grow;
  const ring1 = g(scene.ring1);
  const ring2 = g(scene.ring2);
  const portOut = g(scene.portOut);
  const reshape = g(scene.reshape);
  const freeze = g(scene.freeze);
  const portLabOut = g(scene.portLabOut);
  const chips = g(scene.chips);

  // ring geometry right now
  const xOuter = WX - (ring2 > 0.5 ? R2 / 2 + BAND / 2 : R1 / 2 + BAND / 2);
  const xInner = WX - R1 / 2 + BAND / 2;

  // --- the lesson stream (line 0)
  const flow = g(scene.flow);
  const stream: ReactElement[] = [];
  const N = 16;
  if (flow > 0.01) {
    for (let i = 0; i < N; i++) {
      if (i / N > flow) continue;
      const u = (life * 0.42 + i / N) % 1;
      const x = lerp(WX - WS / 2 - 6, LX + lr + 6, u);
      const y = LY + Math.sin(u * Math.PI * 2 + i) * 22 * Math.sin(u * Math.PI);
      const a = Math.sin(u * Math.PI);
      stream.push(<circle key={i} cx={x} cy={y} r={5.5} fill={WORLD_LIT} opacity={0.9 * a} />);
      stream.push(<circle key={`h${i}`} cx={x} cy={y} r={12} fill={WORLD_LIT} opacity={0.12 * a} />);
    }
  }

  // --- the dealt cards (line 1)
  const deal = g(scene.deal);
  const cardOut = g(scene.cardOut);
  const CARD_X = 405;
  const cards: ReactElement[] = [];
  const behind: ReactElement[] = [];
  if (deal > 0 && cardOut < 1) {
    const k = Math.min(2, Math.floor(deal));
    const u = deal >= 3 ? 1 : smooth((deal - k) / 0.75);
    const settled = deal >= 1 || u >= 1;
    const outX = lerp(CARD_X, WX - WS / 2 + 30, cardOut);
    const outK = lerp(1, 0.8, cardOut);
    const outA = 1 - cardOut;
    if (deal >= 1) cards.push(<TaskCard key="base" x={outX} y={LY} k={outK} opacity={outA} />);
    if (deal < 3) {
      const x = lerp(WX - WS / 2 + 20, CARD_X, u);
      const kk = lerp(0.8, 1, u);
      (u < 0.55 ? behind : cards).push(<TaskCard key="moving" x={x} y={LY - 6 * Math.sin(u * Math.PI)} k={kk} opacity={clamp(u * 2.5)} />);
    }
    void settled;
  }

  // --- the token exchange (lines 4–7)
  const cyc = g(scene.cyc);
  const tokens: ReactElement[] = [];
  if (cyc > 0 && cyc < scene.CYCLES) {
    const ph = cyc % 1;
    const stepP: [number, number] = [portX(-1, portOut), PORTS[1].y];
    const obsP: [number, number] = [portX(-1, portOut), PORTS[2].y];
    if (ph < 0.45) {
      const u = ph / 0.45;
      // learner → step port → into the world
      const a: [number, number] = [LX + lr + 8, LY];
      let x: number;
      let y: number;
      if (u < 0.62) {
        const v = smooth(u / 0.62);
        x = lerp(a[0], stepP[0], v);
        y = lerp(a[1], stepP[1], v);
      } else {
        const v = (u - 0.62) / 0.38;
        x = lerp(stepP[0], WX - 40, v);
        y = lerp(stepP[1], WY - 10, v);
      }
      const morph = reshape * span(x, xOuter, xInner);
      const fadeIn = clamp((WX - 40 - x) / 50);
      tokens.push(<ActionToken key="a" x={x} y={y} morph={morph} opacity={fadeIn} />);
      if (g(scene.tokLab) > 0.01 && x < stepP[0] - 70)
        tokens.push(
          <Txt key="al" x={x} y={y - 26} size={24} color={ACT} opacity={g(scene.tokLab)}>
            action
          </Txt>,
        );
    } else if (ph > 0.55) {
      const u = (ph - 0.55) / 0.45;
      let x: number;
      let y: number;
      if (u < 0.38) {
        const v = u / 0.38;
        x = lerp(WX - 40, obsP[0], v);
        y = lerp(WY + 10, obsP[1], v);
      } else {
        const v = smooth((u - 0.38) / 0.62);
        x = lerp(obsP[0], LX + lr + 10, v);
        y = lerp(obsP[1], LY, v);
      }
      const trim = reshape * span(xInner - x, 0, xInner - xOuter);
      const fadeIn = clamp((WX - 40 - x) / 50);
      tokens.push(<ObsToken key="o" x={x} y={y} trim={trim} opacity={fadeIn} />);
      if (g(scene.tokLab) > 0.01 && x < obsP[0] - 70)
        tokens.push(
          <Txt key="ol" x={x} y={y - 24} size={24} color={OBS} opacity={g(scene.tokLab)}>
            observation
          </Txt>,
        );
    }
  }

  // --- the verdict line, start and goal (line 7)
  const vline = g(scene.vline);
  const ver = g(scene.ver);
  const judge = g(scene.judge);
  const goal = g(scene.goal);
  const startIn = g(scene.startIn) * goal;
  const startMove = g(scene.startMove);
  const S0: [number, number] = [WX - 72, WY + 72];
  const G: [number, number] = [WX + 62, WY - 52];
  const S1: [number, number] = [WX + 18, WY - 6];
  const sx = lerp(S0[0], S1[0], startMove);
  const sy = lerp(S0[1], S1[1], startMove);
  const ghost = g(scene.ghost);

  const rimGlow = g(scene.rim);
  const block1 = g(scene.block1);
  const stay = g(scene.stay);
  const vlx0 = WX + WS / 2;
  const vlx1 = VX - 42;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      {behind}
      {/* the world */}
      <g opacity={worldIn} transform={`translate(${WX} ${WY}) scale(${0.92 + 0.08 * worldIn}) translate(${-WX} ${-WY})`}>
        <World
          cx={WX}
          cy={WY}
          size={WS}
          frost={g(scene.frost) * (1 + 0.6 * freeze)}
          lock={g(scene.frost)}
          dim={g(scene.dim)}
          shimmer={life}
        >
          {/* start and goal, inside the world (line 7) */}
          {goal > 0.01 && (
            <g>
              <path
                d={`M${sx} ${sy} L${G[0]} ${G[1] + 10}`}
                stroke={INK}
                strokeWidth={2.5}
                strokeDasharray="2 8"
                strokeLinecap="round"
                opacity={0.8 * startIn}
              />
              {startMove > 0.01 && (
                <circle cx={S0[0]} cy={S0[1]} r={13} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="4 4" opacity={0.6 * startMove * startIn} />
              )}
              <Flag x={G[0]} y={G[1]} opacity={goal} />
              <circle cx={sx} cy={sy} r={13} fill={AMBER} opacity={startIn} stroke="#fff3d0" strokeWidth={2} />
              <Txt x={G[0]} y={G[1] + 46} size={22} color={INK} opacity={goal}>
                goal
              </Txt>
              <Txt x={sx} y={sy + 40} size={22} color={AMBER} opacity={startIn}>
                start
              </Txt>
            </g>
          )}
        </World>
        {freeze > 0.01 && <Glow x={WX + WS / 2 - 30} y={WY - WS / 2 + 30} r={60} color={FROST} opacity={freeze * 0.8} />}
        {stay > 0.01 && (
          <rect x={WX - WS / 2 - 8} y={WY - WS / 2 - 8} width={WS + 16} height={WS + 16} rx={38} fill="none" stroke={FROST} strokeWidth={2} strokeDasharray="6 6" opacity={stay} />
        )}
      </g>

      {/* the stream of lessons */}
      {stream}

      {/* membranes */}
      <Membrane id="r2" cx={WX} cy={WY} w={R2} h={R2} r={100} draw={ring2} band={BAND} glow={rimGlow} />
      <Membrane id="r1" cx={WX} cy={WY} w={R1} h={R1} r={62} draw={ring1} band={BAND} glow={rimGlow} edge={g(scene.edge)} />
      {block1 > 0.01 && (
        <rect
          x={WX - R1 / 2 - BAND / 2 - 6}
          y={WY - R1 / 2 - BAND / 2 - 6}
          width={R1 + BAND + 12}
          height={R1 + BAND + 12}
          rx={80}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2.5}
          opacity={block1}
        />
      )}

      {/* ports and their names */}
      {PORTS.map((p, i) => {
        const u = g(scene.ports[i]);
        if (u <= 0.01) return null;
        const x = portX(p.side, portOut);
        const x1 = portX(p.side, 0);
        const lit = clamp(u + rimGlow);
        const labA = Math.min(1, u * 2) * (1 - portLabOut);
        const lx = x + p.side * 24;
        return (
          <g key={p.name}>
            {portOut > 0.01 && <Port x={x1} y={p.y} r={5} lit={lit * 0.5} />}
            <g transform={`translate(${x} ${p.y}) scale(${u}) translate(${-x} ${-p.y})`}>
              <Port x={x} y={p.y} r={8.5} lit={lit} />
            </g>
            <Txt x={lx} y={p.y + p.labelDy} size={24} color={RED_LIT} anchor={p.side < 0 ? 'end' : 'start'} opacity={labA}>
              {p.name}
            </Txt>
          </g>
        );
      })}

      {/* the verdict line and the verifier */}
      {vline > 0.01 && (
        <g>
          <line x1={vlx0} y1={VY} x2={lerp(vlx0, vlx1, vline)} y2={VY} stroke={GREEN_LIT} strokeWidth={3} opacity={0.85} />
          {vline >= 1 && (
            <circle cx={lerp(vlx0, vlx1, (life * 0.5) % 1)} cy={VY} r={5} fill={GREEN_LIT} opacity={0.9} />
          )}
        </g>
      )}
      {ghost > 0.01 && ghost < 1.99 && (
        <g
          opacity={ghost < 1 ? ghost : 2 - ghost}
          transform={`translate(${ghost < 1 ? lerp(1190, 1150, ghost) : lerp(1150, 1195, ghost - 1)} ${ghost < 1 ? lerp(120, 178, ghost) : lerp(178, 112, ghost - 1)})`}
        >
          <circle r={26} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="5 5" />
          <text y={9} fontSize={26} fontFamily={UI} fontWeight={700} textAnchor="middle" fill={DIM}>
            ?
          </text>
          {ghost > 1 && (
            <path d="M-14 -14 L14 14 M14 -14 L-14 14" stroke={FAIL} strokeWidth={4} strokeLinecap="round" opacity={clamp((ghost - 1) * 4)} />
          )}
        </g>
      )}
      <g transform={`translate(${VX} ${VY}) scale(${1 + 0.14 * judge}) translate(${-VX} ${-VY})`}>
        <Verifier x={VX} y={VY} r={40} opacity={ver} lit={0.6 + 0.4 * judge + 0.2 * ver} lock={g(scene.vlock)} />
      </g>
      <Txt x={VX} y={VY + 80} size={26} color={GREEN_LIT} opacity={g(scene.verLab)}>
        original verifier
      </Txt>
      <Txt x={VX} y={VY + 112} size={22} color={INK} opacity={g(scene.swapLab)}>
        can't be swapped
      </Txt>

      {/* the dealt cards */}
      {cards}
      <Txt x={CARD_X} y={LY - 60} size={21} color={DIM} weight={500} opacity={g(scene.cardLab)}>
        an example task
      </Txt>
      <Txt x={CARD_X} y={LY + 80} size={23} color={INK} opacity={g(scene.cardLab) * clamp(deal - 1)}>
        same card, every time
      </Txt>

      {/* the learner */}
      <Learner x={LX} y={LY} r={lr} glow={bright} opacity={g(scene.learnerIn)} />
      <Txt x={LX} y={LY + lr + 34} size={28} color={AMBER} opacity={g(scene.learnerLab)}>
        learner
      </Txt>
      <Txt x={LX} y={LY + lr + 64} size={22} color={DIM} opacity={g(scene.stopLab)}>
        stops improving
      </Txt>
      <Txt x={LX} y={LY + lr + 64} size={22} color={INK} opacity={g(scene.policyLab)}>
        its policy
      </Txt>
      <Txt x={LX} y={LY + lr + 64} size={22} color={INK} opacity={g(scene.sameLab)}>
        unchanged
      </Txt>

      {/* tokens */}
      {tokens}

      {/* names */}
      <Txt x={WX} y={lerp(WY - WS / 2 - 22, WY - R1 / 2 - BAND / 2 - 18, smooth(ring1))} size={30} color={WORLD_LIT} opacity={g(scene.worldLab)}>
        world
      </Txt>
      <Txt x={405} y={LY - 34} size={24} color={WORLD_LIT} opacity={g(scene.lessonsLab)}>
        lessons
      </Txt>
      <Txt x={WX + WS / 2 + 26} y={WY + 9} size={28} color={INK} anchor="start" opacity={g(scene.nothingLab)}>
        nothing new
      </Txt>
      <Txt x={WX + WS / 2 + 26} y={WY + 9} size={28} color={FROST} anchor="start" opacity={g(scene.staticLab)}>
        static
      </Txt>
      <Txt x={950} y={139} size={30} color={RED_LIT} anchor="start" opacity={g(scene.ehLab)}>
        Environment Harness
      </Txt>
      <Txt x={950} y={177} size={24} color={INK} anchor="start" opacity={g(scene.memLab)}>
        membrane
      </Txt>
      {g(scene.ifaceLab) > 0.01 && (
        <g opacity={g(scene.ifaceLab)}>
          <line x1={455} y1={151} x2={WX - R1 / 2 - BAND / 2 - 6} y2={183} stroke="#ffd0d2" strokeWidth={1.6} />
          <Txt x={445} y={145} size={26} color="#ffd0d2" anchor="end">
            interface
          </Txt>
        </g>
      )}
      <Txt x={380} y={372} size={24} color={RED_LIT} opacity={g(scene.reshLab)}>
        reshaped
      </Txt>
      {g(scene.layer1Lab) > 0.01 && (
        <g opacity={g(scene.layer1Lab)}>
          <line x1={WX + R1 / 2 + BAND / 2 + 4} y1={173} x2={942} y2={173} stroke={RED_LIT} strokeWidth={1.6} opacity={0.8} />
          <Txt x={950} y={181} size={26} color={RED_LIT} anchor="start">
            layer 1
          </Txt>
        </g>
      )}
      {g(scene.layer2Lab) > 0.01 && (
        <Txt x={950} y={125} size={26} color={RED_LIT} anchor="start" opacity={g(scene.layer2Lab) * ring2}>
          layer 2
        </Txt>
      )}
      {g(scene.frozenLab) > 0.01 && (
        <g opacity={g(scene.frozenLab)}>
          <line x1={WX + WS / 2 - 10} y1={WY + WS / 2 - 10} x2={940} y2={WY + 150} stroke={FROST} strokeWidth={1.6} opacity={0.7} />
          <Txt x={950} y={WY + 159} size={26} color={FROST} anchor="start">
            frozen rules
          </Txt>
        </g>
      )}

      {/* five benchmarks dock on the ports */}
      {CHIPS.map((name, i) => {
        const u = smooth(clamp(chips - i));
        if (u <= 0.01) return null;
        const p = PORTS[i];
        const px = portX(p.side, 1);
        const x = px + p.side * (18 + 60 * (1 - u));
        const y = p.side > 0 ? p.y - 38 : p.y;
        return (
          <Chip
            key={name}
            x={x}
            y={y}
            text={name}
            size={22}
            anchor={p.side < 0 ? 'end' : 'start'}
            opacity={u}
            stroke={RED_LIT}
            fill="#2a0d10"
          />
        );
      })}

      {/* the frozen card becomes this learner's card */}
      <TaskCard x={LX} y={470} k={0.85 + 0.15 * g(scene.card2)} opacity={g(scene.card2)} shaped={g(scene.shaped)} />
      <Txt x={LX} y={538} size={22} color={AMBER} opacity={g(scene.shaped)}>
        shaped for this learner
      </Txt>
    </Camera>
  );
}
export const vizScene = () => scene;
