// Sovereign Agent Mesh, chapter 4: one call card goes from the agent through the sidecar's door, behind an auth frame, into a tool, and ends stamped by every step.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BAD,
  Backdrop,
  CastDefs,
  FlowPath,
  GOLD,
  GOLD_LIT,
  GREY,
  GREY_DEEP,
  Glow,
  Hourglass,
  INK,
  KEY,
  KeyIcon,
  Label,
  Lens,
  MiniTicket,
  NODE_LIT,
  NodeBox,
  OK,
  PROV,
  PROV_LIT,
  ProviderBox,
  ROUTER_LIT,
  RouterHub,
  SILVER,
  SOFT,
  Strike,
  Tick,
  clamp01,
  lerp,
  mono,
  quad,
  smooth,
  textWidth,
  ui,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'sam-sovereign-agent-mesh-4';
const TEAL = '#2dd4bf';
const TEAL_LIT = '#99f6e4';
const AGENT = '#a78bfa';
const AGENT_LIT = '#d6c8ff';

// ── the call card ─────────────────────────────────────────────────────────
const CW = 560;
const CH = 420;
const BAND = 62;
const SLOT_Y = { peer: -112, tool: -22, args: 68, label: 152 };
const TOOL = 'mcp://code-reviewer/review_pr';
const CHAR = 30 * 0.535; // mono advance at 30px (ui-monospace)
const TOOL_X0 = -CW / 2 + 30;

// ── stages ────────────────────────────────────────────────────────────────
const PROV_B = { x: 1110, y: 290, size: 140 };
const PROV_C = { x: 1040, y: 290, size: 220 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const enter = tl.channel('enter', 0);
  tl.tween(enter, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // line 0: the agent, its sidecar, and one narrow door into the node
  const agent = tl.channel('agent', { x: 190, y: 300, s: 1.25, o: 1 });
  const side = tl.channel('side', { x: 420, y: 320, s: 1.1, o: 0 });
  tl.tween(side, { x: 420, y: 320, s: 1.1, o: 1 }, { at: voice.on(0, 'sidecar') - 0.1, dur: 0.6, ease: ease.pop });
  const sideLbl = tl.channel('sideLbl', 0);
  tl.tween(sideLbl, 1, { at: voice.on(0, 'small local server') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sideLbl, 0, { at: voice.at(1) + 0.1, dur: 0.4, ease: ease.move });
  const node = tl.channel('node', { x: 800, y: 290, size: 280, o: 0 });
  tl.tween(node, { x: 800, y: 290, size: 280, o: 1 }, { at: 0, dur: 0.7, ease: ease.enter });
  const nodeLbl = tl.channel('nodeLbl', 0);
  tl.tween(nodeLbl, 1, { at: voice.on(0, 'node') - 0.1, dur: 0.4, ease: ease.enter });
  const door = tl.channel('door', 0);
  tl.tween(door, 1, { at: voice.on(0, 'narrow door') - 0.1, dur: 0.6, ease: ease.enter });
  const doorLbl = tl.channel('doorLbl', 0);
  tl.tween(doorLbl, 1, { at: voice.on(0, 'narrow door') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(doorLbl, 0, { at: voice.at(1) + 0.4, dur: 0.4, ease: ease.move });

  // line 1: the call card comes through the door; its four slots fill
  tl.tween(agent, { x: 80, y: 320, s: 0.55, o: 1 }, { at: voice.at(1) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(side, { x: 180, y: 330, s: 0.7, o: 1 }, { at: voice.at(1) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(node, { x: 320, y: 290, size: 140, o: 1 }, { at: voice.at(1) - 0.1, dur: 1.0, ease: ease.move });
  const card = tl.channel('card', { x: 250, y: 290, k: 0.1, o: 0 });
  tl.tween(card, { x: 730, y: 280, k: 0.9, o: 1 }, { at: voice.on(1, 'call') - 0.1, dur: 1.1, ease: ease.move });
  const slot = [voice.on(1, 'peer'), voice.on(1, 'namespaced'), voice.on(1, 'structured'), voice.on(1, 'optional')].map((at, i) => {
    const ch = tl.channel(`slot${i}`, 0);
    tl.tween(ch, 1, { at: at - 0.1, dur: 0.5, ease: ease.enter });
    return ch;
  });

  // line 2: the tool name splits into service and tool; the stream starts but waits
  tl.tween(agent, { x: 80, y: 320, s: 0.55, o: 0 }, { at: voice.at(2) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(side, { x: 180, y: 330, s: 0.7, o: 0 }, { at: voice.at(2) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(node, { x: 150, y: 290, size: 130, o: 1 }, { at: voice.at(2) - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(card, { x: 560, y: 280, k: 0.85, o: 1 }, { at: voice.at(2) - 0.1, dur: 0.9, ease: ease.move });
  const split = tl.channel('split', 0);
  tl.tween(split, 1, { at: voice.on(2, 'splits') - 0.05, dur: 0.8, ease: ease.move });
  const tagSvc = tl.channel('tagSvc', 0);
  tl.tween(tagSvc, 1, { at: voice.on(2, 'service') - 0.1, dur: 0.4, ease: ease.enter });
  const tagTool = tl.channel('tagTool', 0);
  tl.tween(tagTool, 1, { at: voice.on(2, 'tool') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tagSvc, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(tagTool, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  const prov = tl.channel('prov', { ...PROV_B, o: 0 });
  tl.tween(prov, { ...PROV_B, o: 1 }, { at: voice.on(2, 'before') - 0.1, dur: 0.6, ease: ease.enter });
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 0.45, { at: voice.on(2, 'opens') - 0.1, dur: 0.9, ease: ease.draw });

  // line 3: the auth frame goes first; the call waits
  tl.tween(stream, 1, { at: voice.on(3, 'sends') - 0.1, dur: 0.6, ease: ease.draw });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: voice.on(3, 'authentication') - 0.1, dur: 1.3, ease: ease.move });
  const frameLbl = tl.channel('frameLbl', 0);
  tl.tween(frameLbl, 1, { at: voice.on(3, 'frame') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(frameLbl, 0, { at: voice.at(4) + 0.2, dur: 0.4, ease: ease.move });
  const wait = tl.channel('wait', 0);
  tl.tween(wait, 1, { at: voice.on(3, 'waits') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(wait, 0, { at: voice.on(5, 'Model') - 0.3, dur: 0.4, ease: ease.move });

  // line 4: the target checks the proof and the service, and sends back its own Biscuit
  tl.tween(prov, { ...PROV_C, o: 1 }, { at: voice.at(4) - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(card, { x: 480, y: 280, k: 0.8, o: 1 }, { at: voice.at(4) - 0.1, dur: 0.9, ease: ease.move });
  const lens = tl.channel('lens', { x: 860, y: 200, o: 0 });
  tl.tween(lens, { x: 860, y: 270, o: 1 }, { at: voice.on(4, 'verifies') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(lens, { x: 860, y: 270, o: 0 }, { at: voice.on(4, 'checks') - 0.1, dur: 0.3, ease: ease.move });
  const proof = tl.channel('proof', 0);
  tl.tween(proof, 1, { at: voice.on(4, 'proof') - 0.05, dur: 0.6, ease: ease.linear });
  const svcOk = tl.channel('svcOk', 0);
  tl.tween(svcOk, 1, { at: voice.on(4, 'checks') - 0.1, dur: 0.9, ease: ease.linear });
  const silver = tl.channel('silver', 0);
  tl.tween(silver, 1, { at: voice.on(4, 'returns') - 0.1, dur: 1.0, ease: ease.move });
  const silverOk = tl.channel('silverOk', 0);
  tl.tween(silverOk, 1, { at: voice.on(4, 'identity') - 0.05, dur: 0.6, ease: ease.linear });
  const l4out = tl.channel('l4out', 0);
  tl.tween(l4out, 1, { at: voice.at(5) + 0.1, dur: 0.5, ease: ease.move });

  // line 5: the MCP session hands the arguments to review_pr
  const session = tl.channel('session', 0);
  tl.tween(session, 1, { at: voice.on(5, 'Model') - 0.1, dur: 0.8, ease: ease.enter });
  const drawer = tl.channel('drawer', 0);
  tl.tween(drawer, 1, { at: voice.on(5, 'hand') - 0.3, dur: 0.6, ease: ease.move });
  const args = tl.channel('args', 0);
  tl.tween(args, 1, { at: voice.on(5, 'hand') - 0.05, dur: 1.4, ease: ease.move });
  const callLbl = tl.channel('callLbl', 0);
  tl.tween(callLbl, 1, { at: voice.on(5, 'hand') - 0.1, dur: 0.4, ease: ease.enter });

  // line 6: inside the target, the stream gate forks
  const zoom = tl.channel('zoom', 0);
  tl.tween(zoom, 1, { at: voice.at(6) - 0.15, dur: 1.0, ease: ease.move });
  const gateLbl = tl.channel('gateLbl', 0);
  tl.tween(gateLbl, 1, { at: voice.on(6, 'stream gate') - 0.1, dur: 0.5, ease: ease.enter });
  const pipe = tl.channel('pipe', 0);
  tl.tween(pipe, 1, { at: voice.on(6, 'passes') - 0.1, dur: 1.8, ease: ease.move });
  const pipeBox = tl.channel('pipeBox', 0);
  tl.tween(pipeBox, 1, { at: voice.on(6, 'registered') - 0.15, dur: 0.5, ease: ease.enter });
  const cat = tl.channel('cat', 0);
  tl.tween(cat, 1, { at: voice.on(6, 'serves') - 0.1, dur: 1.0, ease: ease.move });

  // line 7: an outbound web request is rewritten and given the mesh proof
  const l6out = tl.channel('l6out', 0);
  tl.tween(l6out, 1, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.move });
  tl.set(agent, { x: 160, y: 310, s: 0.9, o: 0 }, voice.at(7) - 0.3);
  tl.tween(agent, { x: 160, y: 310, s: 0.9, o: 1 }, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });
  tl.set(side, { x: 420, y: 320, s: 1.15, o: 0 }, voice.at(7) - 0.3);
  tl.tween(side, { x: 420, y: 320, s: 1.15, o: 1 }, { at: voice.at(7) - 0.1, dur: 0.5, ease: ease.enter });
  const web = tl.channel('web', 0);
  tl.tween(web, 1, { at: voice.on(7, 'web') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(web, 2, { at: voice.on(7, 'request') + 0.3, dur: 0.9, ease: ease.move });
  const rewrite = tl.channel('rewrite', 0);
  tl.tween(rewrite, 1, { at: voice.on(7, 'rewrites') - 0.1, dur: 1.0, ease: ease.move });
  const peerPath = tl.channel('peerPath', 0);
  tl.tween(peerPath, 1, { at: voice.on(7, 'peer') - 0.1, dur: 0.9, ease: ease.move });
  const proofChip = tl.channel('proofChip', 0);
  tl.tween(proofChip, 1, { at: voice.on(7, 'carries') - 0.1, dur: 0.7, ease: ease.move });
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: voice.on(7, 'carries') + 0.1, dur: 0.9, ease: ease.move });
  const l7out = tl.channel('l7out', 0);
  tl.tween(l7out, 1, { at: voice.at(8) - 0.15, dur: 0.5, ease: ease.move });

  // line 8: the call card alone, stamped by every step
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.at(8) - 0.1, dur: 1.0, ease: ease.move });
  const stamps = [voice.on(8, 'identity'), voice.on(8, 'route'), voice.on(8, 'discovery'), voice.on(8, 'tool call')].map((at, i) => {
    const ch = tl.channel(`stamp${i}`, 0);
    tl.tween(ch, 1, { at: at - 0.1, dur: 0.5, ease: ease.pop });
    return ch;
  });
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(8, 'each') - 0.1, dur: 1.4, ease: ease.draw });

  return {
    tl, life, enter, agent, side, sideLbl, node, nodeLbl, door, doorLbl, card, slot, split, tagSvc, tagTool, prov, stream, frame,
    frameLbl, wait, lens, proof, svcOk, silver, silverOk, l4out, session, drawer, args, callLbl, zoom, gateLbl, pipe,
    pipeBox, cat, l6out, web, rewrite, peerPath, proofChip, strip, l7out, back, stamps, thread,
  };
}
const scene = buildScene();

function Agent({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <ellipse cx={0} cy={0} rx={110} ry={130} fill={AGENT} opacity={0.1} />
      <path d="M -70 100 Q -70 -10 0 -12 Q 70 -10 70 100 Z" fill="#5b3fa8" stroke={AGENT_LIT} strokeWidth={3} />
      <circle cx={0} cy={-62} r={40} fill="#7a5cd0" stroke={AGENT_LIT} strokeWidth={3} />
      <circle cx={-14} cy={-66} r={6} fill="#f3eeff" />
      <circle cx={14} cy={-66} r={6} fill="#f3eeff" />
      <path d="M -18 -46 Q 0 -36 18 -46" fill="none" stroke="#f3eeff" strokeWidth={3} strokeLinecap="round" />
      <line x1={0} y1={-102} x2={0} y2={-120} stroke={AGENT_LIT} strokeWidth={3} />
      <circle cx={0} cy={-124} r={6} fill={AGENT_LIT} />
    </g>
  );
}

function Sidecar({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <rect x={-56} y={-40} width={112} height={80} rx={14} fill="#0f2826" stroke={TEAL} strokeWidth={3} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={-38} y={-24 + i * 18} width={58} height={8} rx={4} fill={TEAL} opacity={0.5} />
      ))}
      <circle cx={34} cy={-20} r={6} fill={TEAL_LIT} />
    </g>
  );
}

/** the call card: four slots, the tool name can split into service and tool */
function CallCard({ x, y, k, o, slots, split, tagSvc, tagTool, argsOut, title, stampsU, rowsO, thread, svcOk }: {
  x: number; y: number; k: number; o: number; slots: number[]; split: number; tagSvc: number; tagTool: number; argsOut: number; title: string; svcOk: number;
  stampsU: number[]; rowsO: number; thread: number;
}) {
  if (o <= 0.001) return null;
  const sp = smooth(split);
  // tool-name pieces: "mcp://" fades, the service and tool part move apart
  const svcX = lerp(TOOL_X0 + 6 * CHAR, TOOL_X0, sp);
  const toolX = lerp(TOOL_X0 + 20 * CHAR, TOOL_X0 + 13 * CHAR + 70, sp);
  const slashO = 1 - clamp01(sp * 2);
  const keyStyle = { size: 26, color: SOFT, anchor: 'start' as const, halo: false, weight: 600 };
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      <Glow uid={UID} x={0} y={0} r={420} tone="silver" o={0.12} />
      <rect x={-CW / 2} y={-CH / 2 + 8} width={CW} height={CH} rx={22} fill="#000" opacity={0.45} />
      <rect x={-CW / 2} y={-CH / 2} width={CW} height={CH} rx={22} fill="#101b20" stroke={TEAL} strokeWidth={4} />
      <path d={`M ${-CW / 2 + 22} ${-CH / 2} L ${CW / 2 - 22} ${-CH / 2} Q ${CW / 2} ${-CH / 2} ${CW / 2} ${-CH / 2 + 22} L ${CW / 2} ${-CH / 2 + BAND} L ${-CW / 2} ${-CH / 2 + BAND} L ${-CW / 2} ${-CH / 2 + 22} Q ${-CW / 2} ${-CH / 2} ${-CW / 2 + 22} ${-CH / 2} Z`} fill={TEAL} opacity={0.22} />
      <Label x={-CW / 2 + 28} y={-CH / 2 + BAND / 2 + 1} text={title} size={32} anchor="start" color={TEAL_LIT} halo={false} weight={800} />
      <g opacity={rowsO}>
        {/* peer */}
        <g opacity={slots[0]}>
          <Label x={-CW / 2 + 30} y={SLOT_Y.peer - 22} text="peer" {...keyStyle} />
          <Label x={-CW / 2 + 30} y={SLOT_Y.peer + 14} text="node-9" size={30} family={mono} anchor="start" color={INK} halo={false} />
        </g>
        {/* namespaced tool */}
        <g opacity={slots[1]}>
          <Label x={-CW / 2 + 30} y={SLOT_Y.tool - 22} text="tool" {...keyStyle} o={1 - clamp01(sp * 2)} />
          <Label x={TOOL_X0} y={SLOT_Y.tool + 14} text={TOOL} size={30} family={mono} anchor="start" color={INK} halo={false} o={split < 0.02 ? 1 : 0} />
          <Label x={TOOL_X0} y={SLOT_Y.tool + 14} text="mcp://" size={30} family={mono} anchor="start" color={INK} halo={false} o={split < 0.02 ? 0 : slashO} />
          <Label x={TOOL_X0 + 19 * CHAR} y={SLOT_Y.tool + 14} text="/" size={30} family={mono} anchor="start" color={INK} halo={false} o={split < 0.02 ? 0 : slashO} />
          {sp > 0.01 ? (
            <g opacity={clamp01(sp * 2)}>
              <rect x={svcX - 10} y={SLOT_Y.tool - 8} width={13 * CHAR + 20} height={44} rx={10} fill="rgba(217,119,43,0.16)" stroke={PROV_LIT} strokeWidth={2} />
              <rect x={toolX - 10} y={SLOT_Y.tool - 8} width={9 * CHAR + 20} height={44} rx={10} fill="rgba(224,168,48,0.16)" stroke={GOLD_LIT} strokeWidth={2} />
            </g>
          ) : null}
          <Label x={svcX} y={SLOT_Y.tool + 14} text="code-reviewer" size={30} family={mono} anchor="start" color={sp > 0.5 ? PROV_LIT : INK} halo={false} o={split < 0.02 ? 0 : 1} />
          <Label x={toolX} y={SLOT_Y.tool + 14} text="review_pr" size={30} family={mono} anchor="start" color={sp > 0.5 ? GOLD_LIT : INK} halo={false} o={split < 0.02 ? 0 : 1} />
          <Tick x={svcX + 13 * CHAR + 30} y={SLOT_Y.tool + 14} r={17} u={svcOk} />
          <Label x={svcX} y={SLOT_Y.tool - 24} text="service" {...keyStyle} color={PROV_LIT} o={tagSvc} />
          <Label x={toolX} y={SLOT_Y.tool - 24} text="tool" {...keyStyle} color={GOLD_LIT} o={tagTool} />
          {/* the cut */}
          {split > 0.02 && split < 0.7 ? <line x1={TOOL_X0 + 19.5 * CHAR} y1={SLOT_Y.tool - 20} x2={TOOL_X0 + 19.5 * CHAR} y2={SLOT_Y.tool + 46} stroke={BAD} strokeWidth={4} opacity={1 - split / 0.7} /> : null}
        </g>
        {/* arguments */}
        <g opacity={slots[2]}>
          <Label x={-CW / 2 + 30} y={SLOT_Y.args - 22} text="arguments" {...keyStyle} />
          <g opacity={1 - clamp01(argsOut * 4)}>
            <Label x={-CW / 2 + 30} y={SLOT_Y.args + 14} text="{ pr: 42 }" size={30} family={mono} anchor="start" color={INK} halo={false} />
          </g>
        </g>
        {/* optional label requirement */}
        <g opacity={slots[3]}>
          <Label x={-CW / 2 + 30} y={SLOT_Y.label - 22} text="needs label (optional)" {...keyStyle} />
          <rect x={-CW / 2 + 22} y={SLOT_Y.label - 6} width={textWidth('team = docs', 30, mono) + 20} height={42} rx={10} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="7 6" />
          <Label x={-CW / 2 + 32} y={SLOT_Y.label + 15} text="team = docs" size={30} family={mono} anchor="start" color={INK} halo={false} />
        </g>
        <Label x={CW / 2 - 26} y={SLOT_Y.peer + 14} text="an example" size={24} anchor="end" color={SOFT} weight={500} halo={false} o={slots[0]} />
      </g>
      {/* the stamps of every step */}
      {stampsU.some((u) => u > 0.001) ? (
        <g>
          <line x1={-CW / 2 + 76} y1={STAMP_Y[0]} x2={-CW / 2 + 76} y2={lerp(STAMP_Y[0], STAMP_Y[3], thread)} stroke={GOLD_LIT} strokeWidth={6} strokeLinecap="round" opacity={thread > 0.001 ? 1 : 0} />
          {STAMPS.map((st, i) => {
            const u = stampsU[i];
            if (u <= 0.001) return null;
            const lit = thread > i / 3 - 0.02 ? 1 : 0;
            return (
              <g key={st.name} opacity={clamp01(u * 2)}>
                <g transform={`translate(${-CW / 2 + 76} ${STAMP_Y[i]}) scale(${u})`}>
                  <Glow uid={UID} x={0} y={0} r={70} tone="gold" o={0.5 * lit} />
                  <circle r={34} fill="#14181e" stroke={st.color} strokeWidth={4} />
                  <StampIcon name={st.name} />
                </g>
                <Label x={-CW / 2 + 130} y={STAMP_Y[i] - 2} text={st.name} size={34} anchor="start" color={INK} halo={false} weight={700} />
                <Label x={CW / 2 - 28} y={STAMP_Y[i] - 2} text={st.note} size={24} anchor="end" color={st.color} halo={false} weight={600} />
              </g>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

const STAMP_Y = [-118, -30, 58, 146];
const STAMPS = [
  { name: 'identity', note: 'Biscuit', color: GOLD_LIT },
  { name: 'route', note: 'router let it in', color: ROUTER_LIT },
  { name: 'discovery', note: 'tool found', color: PROV_LIT },
  { name: 'tool call', note: 'proof checked', color: OK },
];

function StampIcon({ name }: { name: string }) {
  if (name === 'identity') return <MiniTicket uid={UID} x={0} y={0} s={0.55} />;
  if (name === 'route') return <RouterHub uid={UID} x={0} y={0} r={24} glow={0} />;
  if (name === 'discovery')
    return (
      <g>
        <circle r={22} fill="#152234" stroke={ROUTER_LIT} strokeWidth={2} />
        <ellipse rx={22} ry={9} fill="none" stroke={ROUTER_LIT} strokeOpacity={0.6} strokeWidth={1.5} />
        <ellipse rx={9} ry={22} fill="none" stroke={ROUTER_LIT} strokeOpacity={0.6} strokeWidth={1.5} />
        <rect x={2} y={-12} width={10} height={10} rx={2} fill={PROV} />
      </g>
    );
  return (
    <g>
      <rect x={-18} y={-18} width={36} height={36} rx={8} fill={PROV} />
      <rect x={-12} y={4} width={24} height={8} rx={2} fill="#f3d2b0" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.7);
  const enter = s.get(scene.enter);
  const agent = s.get(scene.agent);
  const side = s.get(scene.side);
  const node = s.get(scene.node);
  const card = s.get(scene.card);
  const prov = s.get(scene.prov);
  const zoom = smooth(s.get(scene.zoom));
  const l6out = s.get(scene.l6out);
  const l7out = s.get(scene.l7out);
  const back = smooth(s.get(scene.back));
  const l4out = s.get(scene.l4out);
  const stream = s.get(scene.stream);
  const frame = s.get(scene.frame);
  const silver = s.get(scene.silver);
  const args = s.get(scene.args);

  // the middle act (lines 1–5) fades when we go inside the target
  const midO = 1 - zoom;
  // the card: through the door on line 1, away on line 6, back alone on line 8
  const cardX = lerp(card.x, 640, back);
  const cardY = lerp(card.y, 276, back);
  const cardK = lerp(card.k, 1.06, back);
  const cardO = card.o * Math.max(1 - zoom, back);
  const cardR = (cardX + (CW / 2) * cardK);
  const provL = prov.x - prov.size / 2;
  const sy = 290;
  const streamD = `M ${cardR + 6} ${sy} L ${provL - 8} ${sy}`;
  const streamLen = Math.max(1, provL - 8 - cardR - 6);
  // the Biscuit in its auth frame, travelling first
  const bisFrom: Pt = [cardR + 40, sy];
  const bisTo: Pt = [provL - 62, sy];
  const bisP: Pt = [lerp(bisFrom[0], bisTo[0], smooth(frame)), sy];
  const bisO = clamp01(frame * 4) * (1 - l4out) * midO;
  const silverP: Pt = [lerp(provL - 20, cardR + 112, smooth(silver)), sy + 96];
  const argsFrom: Pt = [cardX + (-CW / 2 + 90) * cardK, cardY + (SLOT_Y.args + 14) * cardK];
  const drawerAt: Pt = [prov.x, prov.y + prov.size * 0.45 + 50];
  const argsP = quad(argsFrom, [(argsFrom[0] + drawerAt[0]) / 2, 520], drawerAt, smooth(args));
  const stampsU = scene.stamps.map((c) => s.get(c));

  // the fork of the stream gate
  const pipe = s.get(scene.pipe);
  const cat = s.get(scene.cat);
  const forkO = zoom * (1 - l6out);
  const J: Pt = [470, 300];
  const UP: Pt = [860, 170];
  const DN: Pt = [860, 420];
  const packetAt = (u: number, end: Pt): Pt => (u < 0.45 ? [lerp(90, J[0], u / 0.45), J[1]] : quad(J, [J[0] + 200, (J[1] + end[1]) / 2 + (end[1] < J[1] ? -60 : 60)], end, (u - 0.45) / 0.55));

  // the web request on line 7
  const web = s.get(scene.web);
  const rewrite = s.get(scene.rewrite);
  const peerPath = s.get(scene.peerPath);
  const proofChip = s.get(scene.proofChip);
  const strip = s.get(scene.strip);
  const webO = clamp01(web * 2) * (1 - l7out);
  const webX = web <= 1 ? 250 + 20 * web : lerp(270, 420, clamp01(web - 1));
  const reqX = lerp(webX, 830, smooth(peerPath));
  const reqY = 170;
  const urlA = 'http://service/path';
  const urlB = 'libp2p://peer/service/path';

  return (
    <g>
      <CastDefs uid={UID} />
      <Backdrop uid={UID} x={640} y={300} />

      {/* ── the agent, the sidecar, the node and its narrow door */}
      <Agent x={agent.x} y={agent.y} s={agent.s} o={agent.o * enter * (1 - l7out)} />
      <Label x={agent.x} y={agent.y + 140 * agent.s + 4} text="agent" size={30} color={AGENT_LIT} o={agent.o * enter * (1 - l7out) * clamp01((agent.s - 0.6) * 4)} />
      <Sidecar x={side.x} y={side.y} s={side.s} o={side.o * (1 - l7out)} />
      <Label x={side.x} y={side.y + 46 * side.s + 24} text="sidecar" size={30} color={TEAL_LIT} o={side.o * (1 - l7out) * clamp01((side.s - 0.75) * 4)} />
      <Label x={side.x} y={side.y + 46 * side.s + 60} text="small local server" size={26} color={TEAL_LIT} weight={500} o={s.get(scene.sideLbl)} />
      {node.o * midO * (1 - back) > 0.001 ? (
        <g>
          <NodeBox uid={UID} x={node.x} y={node.y} size={node.size} o={node.o * midO * (1 - back)} glow={0.4 + 0.2 * breathe}>
            <KeyIcon x={node.x + node.size * 0.06} y={node.y} s={node.size / 170} />
          </NodeBox>
          {/* the narrow door on its left edge */}
          <g opacity={node.o * midO * (1 - back)}>
            <Glow uid={UID} x={node.x - node.size / 2} y={node.y} r={node.size * 0.45} tone="key" o={s.get(scene.door) * (0.6 + 0.3 * breathe)} />
            <rect x={node.x - node.size / 2 - node.size * 0.03} y={node.y - node.size * 0.24} width={node.size * 0.1} height={node.size * 0.48} rx={node.size * 0.03} fill={KEY} opacity={0.25 + 0.75 * s.get(scene.door)} stroke="#fff8e6" strokeWidth={2} />
            <KeyIcon x={node.x - node.size / 2 - node.size * 0.12} y={node.y - node.size * 0.3} s={node.size / 900} color={TEAL_LIT} rot={70} o={s.get(scene.door)} />
          </g>
          <Label x={node.x + node.size * 0.1} y={node.y - node.size / 2 - 28} text="node" size={30} color={NODE_LIT} o={node.o * midO * (1 - back) * s.get(scene.nodeLbl)} />
          <Label x={node.x - node.size / 2} y={node.y + node.size / 2 + 36} text="one narrow door" size={30} color={KEY} o={s.get(scene.doorLbl)} />
          {/* the agent's way in: sidecar → door */}
          <FlowPath d={`M ${side.x + 56 * side.s} ${side.y} L ${node.x - node.size / 2 - 8} ${side.y}`} u={s.get(scene.door)} flow={t * 40} color={TEAL} w={3} o={side.o * (1 - clamp01((card.o - 0.5) * 2)) * midO} len={600} />
        </g>
      ) : null}

      {/* ── the target */}
      <ProviderBox uid={UID} x={prov.x} y={prov.y} size={prov.size} o={prov.o * midO} drawer={s.get(scene.drawer)} drawerText="review_pr" glow={0.4 + 0.15 * breathe} />
      <Label x={prov.x} y={prov.y - prov.size / 2 - 30} text="target" size={30} color={PROV_LIT} o={prov.o * midO} />
      {/* the requested service, checked against the target: a line from the card's service chip */}
      <FlowPath d={`M ${cardX + (TOOL_X0 + 13 * CHAR + 50) * cardK} ${cardY + (SLOT_Y.tool + 14) * cardK} Q ${(cardR + provL) / 2} ${prov.y - prov.size / 2 - 70} ${provL + 24} ${prov.y - prov.size / 2 + 22}`} u={s.get(scene.svcOk) * (1 - l4out)} color={OK} w={3} o={midO} len={700} />
      {/* ── the stream between the call and the target */}
      <FlowPath d={streamD} u={stream} flow={stream >= 0.99 ? t * 50 : 0} color={TEAL} w={5} o={card.o * midO * (1 - back)} len={streamLen} />
      {s.get(scene.session) > 0.001 ? (
        <g opacity={s.get(scene.session) * midO}>
          <rect x={cardR + 4} y={sy - 26} width={streamLen + 4} height={52} rx={26} fill={TEAL} opacity={0.12 + 0.06 * breathe} stroke={TEAL} strokeOpacity={0.6} strokeWidth={2} />
          <Label x={(cardR + provL) / 2} y={sy - 58} text="MCP session" size={30} color={TEAL_LIT} />
          <Label x={(cardR + provL) / 2} y={sy + 62} text="tools/call" size={26} family={mono} color={TEAL_LIT} o={s.get(scene.callLbl)} />
        </g>
      ) : null}

      {/* the Biscuit in its auth frame */}
      {bisO > 0.001 ? (
        <g opacity={bisO}>
          <Glow uid={UID} x={bisP[0]} y={bisP[1]} r={90} tone="gold" o={0.6} />
          <rect x={bisP[0] - 46} y={bisP[1] - 56} width={92} height={112} rx={12} fill="#10161f" stroke={TEAL_LIT} strokeWidth={3} strokeDasharray="8 6" />
          <MiniTicket uid={UID} x={bisP[0]} y={bisP[1]} s={1.15} />
          <Label x={bisP[0]} y={bisP[1] + 88} text="auth frame first" size={28} color={TEAL_LIT} o={s.get(scene.frameLbl)} />
          <Tick x={bisP[0] + 44} y={bisP[1] - 54} r={18} u={s.get(scene.proof)} />
          <Label x={bisP[0]} y={bisP[1] - 84} text="proof" size={28} color={OK} o={s.get(scene.proof)} />
        </g>
      ) : null}
      <Lens x={s.get(scene.lens).x} y={s.get(scene.lens).y} r={30} o={s.get(scene.lens).o * midO} color={OK} />
      {/* the call waits */}
      <Hourglass x={cardR - 34 * cardK} y={cardY - CH / 2 * cardK - 40} s={0.9} o={s.get(scene.wait) * midO} sand={clamp01((t - 25) / 9)} />
      <Label x={cardR - 80 * cardK} y={cardY - CH / 2 * cardK - 40} text="waits" size={28} anchor="end" color={SOFT} o={s.get(scene.wait) * midO} />
      {/* the target's own Biscuit, back to the caller */}
      {silver > 0.001 ? (
        <g opacity={clamp01(silver * 4) * (1 - l4out) * midO}>
          <MiniTicket uid={UID} x={silverP[0]} y={silverP[1]} s={1.0} silver />
          <Tick x={silverP[0] + 36} y={silverP[1] - 40} r={16} u={s.get(scene.silverOk)} />
          <Label x={silverP[0]} y={silverP[1] + 64} text="its own Biscuit" size={26} color={SILVER} />
        </g>
      ) : null}

      {/* ── the call card */}
      <CallCard
        x={cardX}
        y={cardY}
        k={cardK}
        o={cardO}
        slots={scene.slot.map((c) => Math.max(s.get(c), back))}
        split={s.get(scene.split)}
        tagSvc={s.get(scene.tagSvc) * (1 - back)}
        tagTool={s.get(scene.tagTool) * (1 - back)}
        argsOut={args * (1 - back)}
        title="the call"
        stampsU={stampsU}
        rowsO={1 - clamp01(back * 2)}
        thread={s.get(scene.thread)}
        svcOk={s.get(scene.svcOk) * (1 - back)}
      />
      {/* the arguments, handed to review_pr */}
      {args > 0.001 && args < 1 ? <Label x={argsP[0]} y={argsP[1]} text="{ pr: 42 }" size={28} family={mono} color={GOLD_LIT} /> : null}

      {/* ── inside the target: the stream gate */}
      {forkO > 0.001 ? (
        <g opacity={forkO}>
          <rect x={60} y={70} width={1160} height={420} rx={30} fill="#1a1006" stroke={PROV_LIT} strokeOpacity={0.5} strokeWidth={3} />
          <path d={`M 90 ${J[1]} L ${J[0]} ${J[1]}`} stroke={TEAL} strokeWidth={8} strokeLinecap="round" />
          <path d={`M ${J[0]} ${J[1]} Q ${J[0] + 200} ${(J[1] + UP[1]) / 2 - 60} ${UP[0]} ${UP[1]}`} fill="none" stroke={TEAL} strokeWidth={8} strokeLinecap="round" opacity={0.35 + 0.65 * s.get(scene.pipeBox)} />
          <path d={`M ${J[0]} ${J[1]} Q ${J[0] + 200} ${(J[1] + DN[1]) / 2 + 60} ${DN[0]} ${DN[1]}`} fill="none" stroke={TEAL} strokeWidth={8} strokeLinecap="round" opacity={0.35 + 0.65 * clamp01(cat * 2)} />
          <circle cx={J[0]} cy={J[1]} r={16} fill={TEAL} stroke={TEAL_LIT} strokeWidth={3} />
          <Label x={J[0] - 20} y={J[1] + 56} text="stream gate" size={32} color={TEAL_LIT} o={s.get(scene.gateLbl)} />
          {/* registered service */}
          <g opacity={s.get(scene.pipeBox)}>
            <rect x={UP[0] + 10} y={UP[1] - 46} width={300} height={92} rx={16} fill="rgba(217,119,43,0.2)" stroke={PROV_LIT} strokeWidth={3} />
            <Label x={UP[0] + 160} y={UP[1] - 12} text="registered" size={28} color={INK} halo={false} />
            <Label x={UP[0] + 160} y={UP[1] + 22} text="service" size={28} color={INK} halo={false} />
            <Label x={680} y={150} text="pipe through" size={28} color={TEAL_LIT} />
          </g>
          {/* local catalog */}
          <g opacity={clamp01(cat * 2)}>
            <g transform={`translate(${DN[0] + 70} ${DN[1]})`}>
              <path d="M -40 -34 L 0 -26 L 40 -34 L 40 30 L 0 38 L -40 30 Z" fill="#2a1a0a" stroke={PROV_LIT} strokeWidth={3} />
              <line x1={0} y1={-26} x2={0} y2={38} stroke={PROV_LIT} strokeWidth={2} />
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <line x1={-30} x2={-8} y1={-14 + i * 14} y2={-12 + i * 14} stroke={PROV_LIT} strokeWidth={2} opacity={0.6} />
                  <line x1={8} x2={30} y1={-12 + i * 14} y2={-14 + i * 14} stroke={PROV_LIT} strokeWidth={2} opacity={0.6} />
                </g>
              ))}
            </g>
            <Label x={DN[0] + 126} y={DN[1] - 8} text="local catalog" size={30} anchor="start" color={INK} />
            <Label x={660} y={466} text="no service named, or “catalog”" size={24} color={SOFT} weight={500} />
          </g>
          {pipe > 0.001 && pipe < 0.999 ? (() => {
            const p = packetAt(pipe, UP);
            return (
              <g>
                <Glow uid={UID} x={p[0]} y={p[1]} r={50} tone="silver" o={0.4} />
                <rect x={p[0] - 34} y={p[1] - 26} width={68} height={52} rx={8} fill="#101b20" stroke={TEAL_LIT} strokeWidth={3} />
                <rect x={p[0] - 34} y={p[1] - 26} width={68} height={12} rx={6} fill={TEAL} opacity={0.5} />
              </g>
            );
          })() : null}
          {cat > 0.001 && cat < 0.999 ? (() => {
            const p = packetAt(cat, DN);
            return <rect x={p[0] - 34} y={p[1] - 26} width={68} height={52} rx={8} fill="#101b20" stroke={GREY} strokeWidth={3} />;
          })() : null}
        </g>
      ) : null}

      {/* ── line 7: the outbound web request */}
      {webO > 0.001 ? (
        <g opacity={webO}>
          <Label x={webX + 120} y={reqY - 62} text="web request" size={28} color={SOFT} o={1 - smooth(peerPath)} />
          {(() => {
            const w = lerp(textWidth(urlA, 28, mono), textWidth(urlB, 28, mono), smooth(rewrite)) + 36;
            const x0 = reqX - (peerPath > 0 ? w / 2 : 0);
            return (
              <g>
                <rect x={x0} y={reqY - 26} width={w} height={52} rx={14} fill="#10161f" stroke={rewrite > 0.5 ? TEAL : SOFT} strokeWidth={3} />
                <Label x={x0 + 18} y={reqY + 1} text={urlA} size={28} family={mono} anchor="start" color={INK} halo={false} o={1 - clamp01(rewrite * 2)} />
                <Label x={x0 + 18} y={reqY + 1} text={urlB} size={28} family={mono} anchor="start" color={TEAL_LIT} halo={false} o={clamp01(rewrite * 2 - 1)} />
                {/* the local token header: stripped and dropped */}
                <g transform={`translate(${x0 + 18} ${reqY + 40 + 180 * smooth(strip)}) rotate(${12 * smooth(strip)})`} opacity={1 - clamp01((strip - 0.5) * 2)}>
                  <rect x={0} y={0} width={190} height={40} rx={10} fill={GREY_DEEP} stroke={GREY} strokeWidth={2} />
                  <Label x={95} y={21} text="local token" size={24} color={SOFT} halo={false} />
                </g>
                {/* the mesh proof header */}
                {proofChip > 0.001 ? (
                  <g transform={`translate(${x0 + w - 230} ${lerp(reqY - 140, reqY + 40, smooth(proofChip))})`} opacity={clamp01(proofChip * 2)}>
                    <rect x={0} y={0} width={230} height={42} rx={10} fill="#2a2010" stroke={GOLD} strokeWidth={2.5} />
                    <MiniTicket uid={UID} x={24} y={21} s={0.38} />
                    <Label x={128} y={22} text="X-Sam-Biscuit" size={24} family={mono} color={GOLD_LIT} halo={false} />
                  </g>
                ) : null}
              </g>
            );
          })()}
          <Label x={700} y={reqY + 236} text="local header stripped" size={26} color={BAD} o={clamp01(strip * 2 - 0.6)} />
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;
