// Sovereign Agent Mesh, chapter 2: the router's door checks the Biscuit, opens for the node, relays its request, and becomes three doors.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD,
  Backdrop,
  CP_LIT,
  CastDefs,
  Cross,
  FlowPath,
  GOLD,
  GOLD_LIT,
  GREY,
  Gate,
  Glow,
  INK,
  KeyIcon,
  Label,
  Lens,
  MiniTicket,
  NODE_LIT,
  NodeBox,
  OK,
  PROV_LIT,
  ProviderBox,
  ROUTER_LIT,
  RouterHub,
  SILVER,
  SOFT,
  Seal,
  Stranger,
  Strike,
  Tick,
  clamp01,
  lerp,
  lerpPt,
  mono,
  quad,
  smooth,
  ticketPath,
  ui,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const UID = 'sam-sovereign-agent-mesh-2';

// ── geometry ──────────────────────────────────────────────────────────────
const HUB_A = { x: 780, y: 320, r: 200 };
const HUB_B = { x: 640, y: 190, r: 96 };
const NODE_A = { x: 130, y: 320, size: 140 };
const NODE_B = { x: 150, y: 410, size: 130 };
const PROV_P = { x: 1130, y: 410, size: 130 };
const TICKET_S = 2.4; // the Biscuit drawn as a MiniTicket at this scale (134 × 182)
const doorOf = (h: { x: number; y: number; r: number }) => {
  const dw = h.r * 0.62;
  const dh = h.r * 0.98;
  return { l: h.x - dw / 2, r: h.x + dw / 2, top: h.y - dh * 0.48, bottom: h.y + dh * 0.52, cy: h.y + dh * 0.02 };
};
const DOOR_A = doorOf(HUB_A);
const LEDGER = { x: 1030, y: 130, w: 200, h: 230 };
// the circuit: node → router door → remote peer
const C0: Pt = [NODE_B.x + 70, NODE_B.y - 20];
const C1: Pt = [HUB_B.x, doorOf(HUB_B).cy];
const C2: Pt = [PROV_P.x - 70, PROV_P.y - 20];
const C0c: Pt = [330, 160];
const C2c: Pt = [950, 160];
const circuitAt = (u: number): Pt => (u < 0.5 ? quad(C0, C0c, C1, u * 2) : quad(C1, C2c, C2, u * 2 - 1));
const CIRCUIT_D = `M ${C0[0]} ${C0[1]} Q ${C0c[0]} ${C0c[1]} ${C1[0]} ${C1[1]} Q ${C2c[0]} ${C2c[1]} ${C2[0]} ${C2[1]}`;
// three gates at the end
const GATE_W = 170;
const GATE_H = 270;
const GATE_Y = 440;
const TRAFFIC_N = 14;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const enter = tl.channel('enter', 0);
  tl.tween(enter, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // line 0: not a free pass; it has to open a door
  const ghost = tl.channel('ghost', 0);
  tl.tween(ghost, 1, { at: voice.on(0, 'free') - 0.3, dur: 0.4, ease: ease.enter });
  const ghostX = tl.channel('ghostX', 0);
  tl.tween(ghostX, 1, { at: voice.on(0, 'pass') - 0.05, dur: 0.5, ease: ease.draw });
  tl.tween(ghost, 0, { at: voice.on(1, 'opens') - 0.1, dur: 0.5, ease: ease.move });
  const keyhole = tl.channel('keyhole', 0);
  tl.tween(keyhole, 1, { at: voice.on(0, 'open') - 0.1, dur: 0.6, ease: ease.enter });

  // line 1: an auth stream opens and the Biscuit rides it to the door, inside an auth frame
  const stream = tl.channel('stream', 0);
  tl.tween(stream, 1, { at: voice.on(1, 'opens') - 0.1, dur: 1.0, ease: ease.draw });
  const streamLbl = tl.channel('streamLbl', 0);
  tl.tween(streamLbl, 1, { at: voice.on(1, 'authentication') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(streamLbl, 0, { at: voice.at(3) - 0.2, dur: 0.4, ease: ease.move });
  const tk = tl.channel('tk', { x: 330, y: 320, s: TICKET_S, o: 1 });
  tl.tween(tk, { x: 620, y: 320, s: TICKET_S, o: 1 }, { at: voice.on(1, 'presents') - 0.1, dur: 1.0, ease: ease.move });
  const frame = tl.channel('frame', 0);
  tl.tween(frame, 1, { at: voice.on(1, 'presents') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(frame, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });

  // line 2: the seal is held to the control plane's key on the door; the trusted keys line up
  const plate = tl.channel('plate', 0);
  tl.tween(plate, 1, { at: voice.on(2, 'router') - 0.1, dur: 0.5, ease: ease.enter });
  const sealCopy = tl.channel('sealCopy', 0);
  tl.tween(sealCopy, 1, { at: voice.on(2, 'checks') - 0.05, dur: 0.9, ease: ease.move });
  const keys = tl.channel('keys', 0);
  tl.tween(keys, 1, { at: voice.on(2, 'trusted') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(keys, 0, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  const keysSeen = tl.channel('keysSeen', 0);
  tl.tween(keysSeen, 1, { at: voice.on(2, 'trusted') - 0.1, dur: 0.4, ease: ease.move });

  // line 3: the check passes, the door opens, the router writes the peer into its set
  const pass = tl.channel('pass', 0);
  tl.tween(pass, 1, { at: voice.on(3, 'passes') - 0.15, dur: 0.6, ease: ease.linear });
  const open = tl.channel('open', 0);
  tl.tween(open, 1, { at: voice.on(3, 'passes') + 0.3, dur: 0.9, ease: ease.move });
  const ledger = tl.channel('ledger', 0);
  tl.tween(ledger, 1, { at: voice.on(3, 'remembers') - 0.1, dur: 0.6, ease: ease.enter });
  const entry = tl.channel('entry', 0);
  tl.tween(entry, 1, { at: voice.on(3, 'this peer') - 0.05, dur: 0.8, ease: ease.linear });

  // line 4: the router answers with its own (silver) Biscuit; both sides check
  const silver = tl.channel('silver', 0);
  tl.tween(silver, 1, { at: voice.on(4, 'answer') - 0.1, dur: 1.2, ease: ease.move });
  const silverLbl = tl.channel('silverLbl', 0);
  tl.tween(silverLbl, 1, { at: voice.on(4, "router's") - 0.1, dur: 0.5, ease: ease.enter });
  const lens = tl.channel('lens', { x: NODE_A.x, y: NODE_A.y, o: 0 });
  tl.tween(lens, { x: 470, y: 300, o: 1 }, { at: voice.on(4, 'both') - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(lens, { x: 470, y: 300, o: 0 }, { at: voice.end(4) + 0.2, dur: 0.4, ease: ease.move });
  const both = tl.channel('both', 0);
  tl.tween(both, 1, { at: voice.on(4, 'inspect') - 0.1, dur: 0.7, ease: ease.linear });
  const l4out = tl.channel('l4out', 0);
  tl.tween(l4out, 1, { at: voice.at(5) - 0.05, dur: 0.7, ease: ease.move });

  // line 5: a relay passes traffic along; a spot only for authenticated peers; a stranger is stopped
  const relayLbl = tl.channel('relayLbl', 0);
  tl.tween(relayLbl, 1, { at: voice.on(5, 'relay') - 0.1, dur: 0.5, ease: ease.enter });
  const traffic = tl.channel('traffic', 0);
  tl.tween(traffic, 1, { at: voice.on(5, 'passes') - 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(traffic, 0, { at: voice.at(6) - 0.1, dur: 0.5, ease: ease.move });
  const spot = tl.channel('spot', 0);
  tl.tween(spot, 1, { at: voice.on(5, 'saves') - 0.1, dur: 0.6, ease: ease.enter });
  const spotLbl = tl.channel('spotLbl', 0);
  tl.tween(spotLbl, 1, { at: voice.on(5, 'authenticated') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(spotLbl, 0, { at: voice.on(5, 'unknown') - 0.2, dur: 0.3, ease: ease.move });
  const stranger = tl.channel('stranger', 0);
  tl.tween(stranger, 1, { at: voice.on(5, 'unknown') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(stranger, 1.35, { at: voice.on(5, 'gate') + 0.2, dur: 0.6, ease: ease.move });
  const stop = tl.channel('stop', 0);
  tl.tween(stop, 1, { at: voice.on(5, 'stops') - 0.1, dur: 0.6, ease: ease.linear });
  const l5out = tl.channel('l5out', 0);
  tl.tween(l5out, 1, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.move });

  // line 6: pull back; the direct path fails, a circuit through the router is built
  const zoom = tl.channel('zoom', 0);
  tl.tween(zoom, 1, { at: voice.at(6) - 0.05, dur: 1.2, ease: ease.move });
  const direct = tl.channel('direct', 0);
  tl.tween(direct, 1, { at: voice.at(6) + 0.3, dur: 0.8, ease: ease.draw });
  const fail = tl.channel('fail', 0);
  tl.tween(fail, 1, { at: voice.on(6, 'drops') - 0.05, dur: 0.6, ease: ease.move });
  const circuit = tl.channel('circuit', 0);
  tl.tween(circuit, 1, { at: voice.on(6, 'builds') - 0.1, dur: 1.3, ease: ease.draw });
  const circuitLbl = tl.channel('circuitLbl', 0);
  tl.tween(circuitLbl, 1, { at: voice.on(6, 'through') - 0.1, dur: 0.5, ease: ease.enter });
  const directOut = tl.channel('directOut', 0);
  tl.tween(directOut, 1, { at: voice.at(7) + 0.4, dur: 0.5, ease: ease.move });

  // line 7: the request crosses the relay, reaches the remote peer, and returns
  const req = tl.channel('req', 0);
  tl.tween(req, 0.5, { at: voice.at(7) + 0.3, dur: voice.on(7, 'relay') + 0.1 - voice.at(7) - 0.3, ease: ease.move });
  tl.tween(req, 1, { at: voice.on(7, 'relay') + 0.2, dur: voice.on(7, 'peer') - voice.on(7, 'relay') - 0.1, ease: ease.move });
  const reqLbl = tl.channel('reqLbl', 0);
  tl.tween(reqLbl, 1, { at: voice.at(7) + 0.3, dur: 0.4, ease: ease.enter });
  const rep = tl.channel('rep', 0);
  tl.tween(rep, 1, { at: voice.on(7, 'returns') - 0.1, dur: 1.2, ease: ease.move });
  const remote = tl.channel('remote', 0);
  tl.tween(remote, 1, { at: voice.on(7, 'remote') - 0.1, dur: 0.4, ease: ease.move });
  const repLbl = tl.channel('repLbl', 0);
  tl.tween(repLbl, 1, { at: voice.on(7, 'returns') - 0.1, dur: 0.4, ease: ease.enter });

  // line 8: three doors — connect is open (bans refused); relay spot and tool call need a Biscuit
  const l7out = tl.channel('l7out', 0);
  tl.tween(l7out, 1, { at: voice.at(8) - 0.1, dur: 0.6, ease: ease.move });
  const g1 = tl.channel('g1', 0);
  tl.tween(g1, 1, { at: voice.at(8) + 0.1, dur: 0.9, ease: ease.move });
  const g1x = tl.channel('g1x', 640);
  tl.tween(g1x, 280, { at: voice.on(8, 'Only') + 1.0, dur: 1.0, ease: ease.move });
  const g1open = tl.channel('g1open', 0);
  tl.tween(g1open, 1, { at: voice.on(8, 'open') - 0.3, dur: 0.7, ease: ease.move });
  const walker = tl.channel('walker', 0);
  tl.tween(walker, 1, { at: voice.on(8, 'stranger') - 0.1, dur: 1.6, ease: ease.move });
  const banned = tl.channel('banned', 0);
  tl.tween(banned, 1, { at: voice.on(8, 'banned') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(banned, 1.4, { at: voice.on(8, 'refused') + 0.1, dur: 0.5, ease: ease.move });
  const refused = tl.channel('refused', 0);
  tl.tween(refused, 1, { at: voice.on(8, 'refused') - 0.1, dur: 0.6, ease: ease.linear });
  const g2 = tl.channel('g2', 0);
  tl.tween(g2, 1, { at: voice.on(8, 'relay') - 0.1, dur: 0.7, ease: ease.enter });
  const g3 = tl.channel('g3', 0);
  tl.tween(g3, 1, { at: voice.on(8, 'tool') - 0.25, dur: 0.7, ease: ease.enter });
  const need = tl.channel('need', 0);
  tl.tween(need, 1, { at: voice.on(8, 'need') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, enter, ghost, ghostX, keyhole, stream, streamLbl, tk, frame, plate, sealCopy, keys, keysSeen, pass, open, ledger,
    entry, silver, silverLbl, lens, both, l4out, relayLbl, traffic, spot, spotLbl, stranger, stop, l5out, zoom, direct,
    fail, circuit, circuitLbl, directOut, req, reqLbl, rep, remote, repLbl, l7out, g1, g1x, g1open, walker, banned, refused, g2,
    g3, need,
  };
}
const scene = buildScene();

function FreePass({ x, y, o, strike }: { x: number; y: number; o: number; strike: number }) {
  if (o <= 0.001) return null;
  const w = 150;
  const h = 200;
  return (
    <g opacity={o}>
      <path d={ticketPath(w, h, -h / 2 + 40, 14, 10)} transform={`translate(${x} ${y})`} fill="rgba(141,155,176,0.08)" stroke={GREY} strokeWidth={3} strokeDasharray="8 7" />
      <Label x={x} y={y - 8} text="free" size={30} color={SOFT} />
      <Label x={x} y={y + 28} text="pass" size={30} color={SOFT} />
      <Strike x1={x - w / 2 - 12} y1={y + h / 2 + 4} x2={x + w / 2 + 12} y2={y - h / 2 - 4} u={strike} w={7} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const breathe = 0.5 + 0.5 * Math.sin(t * 1.7);
  const enter = s.get(scene.enter);
  const zoom = smooth(s.get(scene.zoom));
  const l7out = s.get(scene.l7out);
  const hub = { x: lerp(HUB_A.x, HUB_B.x, zoom), y: lerp(HUB_A.y, HUB_B.y, zoom), r: lerp(HUB_A.r, HUB_B.r, zoom) };
  const door = doorOf(hub);
  const node = { x: lerp(NODE_A.x, NODE_B.x, zoom), y: lerp(NODE_A.y, NODE_B.y, zoom), size: lerp(NODE_A.size, NODE_B.size, zoom) };
  const sceneO = 1 - l7out;
  const tk = s.get(scene.tk);
  const open = s.get(scene.open);
  const pass = s.get(scene.pass);
  const l4out = s.get(scene.l4out);
  const l5out = s.get(scene.l5out);
  const silver = s.get(scene.silver);
  const sealCopy = s.get(scene.sealCopy);
  const plate = s.get(scene.plate);
  const keys = s.get(scene.keys);
  const traffic = s.get(scene.traffic);
  const stranger = s.get(scene.stranger);
  const stop = s.get(scene.stop);

  // the Biscuit: rides to the door on line 1, goes back to the node on line 5, then into the node
  const tkBack = l4out;
  const tkPos = lerpPt([tk.x, tk.y], [node.x + 150, node.y], smooth(tkBack));
  const tkS = lerp(tk.s, 1.3, smooth(tkBack));
  const tkO = 1 - clamp01((zoom - 0.1) * 3);
  const sealOnTicket: Pt = [tkPos[0], tkPos[1] + 24 * tkS];
  const plateP: Pt = [HUB_A.x, DOOR_A.cy + 18];
  const sealP = lerpPt(sealOnTicket, plateP, smooth(sealCopy));
  // silver Biscuit: out of the door, to the left
  const silverP = quad([HUB_A.x, DOOR_A.cy], [640, 470], [440, 320], smooth(silver));
  const silverO = clamp01(silver * 4) * (1 - l4out);

  // traffic through the open door: dots from the node, through the door, out the far side
  const trafficDots = Array.from({ length: TRAFFIC_N }, (_, i) => {
    const u = (((t * 0.16 + i / TRAFFIC_N) % 1) + 1) % 1;
    const x = lerp(node.x + 80, 1250, u);
    const y = DOOR_A.cy + 40;
    return { x, y, inDoor: x > door.l + 6 && x < door.r - 6, behind: x > hub.x - hub.r && x < hub.x + hub.r };
  });

  // the stranger: from the left, bumps at the door, bounces back
  const strX = stranger <= 1 ? lerp(-80, 560, smooth(stranger)) : lerp(560, 420, clamp01((stranger - 1) / 0.35));
  const strO = clamp01(stranger * 3) * (1 - l5out);

  // the circuit and the packets
  const direct = s.get(scene.direct);
  const fail = s.get(scene.fail);
  const directOut = s.get(scene.directOut);
  const circuit = s.get(scene.circuit);
  const req = s.get(scene.req);
  const rep = s.get(scene.rep);
  const reqP = circuitAt(req);
  const repP = circuitAt(1 - rep);

  // the gates at the end
  const g1 = s.get(scene.g1);
  const g1x = s.get(scene.g1x);
  const g2 = s.get(scene.g2);
  const g3 = s.get(scene.g3);
  const need = s.get(scene.need);
  const walker = s.get(scene.walker);
  const banned = s.get(scene.banned);
  const refused = s.get(scene.refused);
  const g1y = lerp(doorOf(HUB_B).bottom, GATE_Y, smooth(g1));
  const g1w = lerp(60, GATE_W, smooth(g1));
  const g1h = lerp(92, GATE_H, smooth(g1));

  return (
    <g>
      <CastDefs uid={UID} />
      <Backdrop uid={UID} x={700} y={320} />

      {/* the ledger of authenticated peers, hung on the router's right */}
      {s.get(scene.ledger) > 0.001 ? (
        <g opacity={s.get(scene.ledger) * (1 - l5out)} transform={`translate(${(1 - smooth(s.get(scene.ledger))) * 40} 0)`}>
          <rect x={LEDGER.x} y={LEDGER.y} width={LEDGER.w} height={LEDGER.h} rx={16} fill="#162230" stroke={ROUTER_LIT} strokeWidth={3} />
          <Label x={LEDGER.x + LEDGER.w / 2} y={LEDGER.y + 36} text="authenticated" size={26} color={ROUTER_LIT} />
          <Label x={LEDGER.x + LEDGER.w / 2} y={LEDGER.y + 68} text="peers" size={26} color={ROUTER_LIT} />
          <line x1={LEDGER.x + 20} x2={LEDGER.x + LEDGER.w - 20} y1={LEDGER.y + 94} y2={LEDGER.y + 94} stroke={ROUTER_LIT} strokeOpacity={0.4} strokeWidth={2} />
          <clipPath id={`${UID}-entry`}>
            <rect x={LEDGER.x} y={LEDGER.y + 100} width={LEDGER.w * s.get(scene.entry)} height={60} />
          </clipPath>
          <g clipPath={`url(#${UID}-entry)`}>
            <rect x={LEDGER.x + 14} y={LEDGER.y + 108} width={LEDGER.w - 28} height={46} rx={10} fill="rgba(52,211,153,0.12)" stroke={OK} strokeOpacity={0.4 + 0.6 * s.get(scene.spot)} strokeWidth={2 + 2 * s.get(scene.spot)} />
            <Label x={LEDGER.x + 30} y={LEDGER.y + 132} text="node-7" size={28} family={mono} anchor="start" color={INK} />
          </g>
          <Tick x={LEDGER.x + LEDGER.w - 34} y={LEDGER.y + 131} r={15} u={s.get(scene.entry)} />
          <Label x={LEDGER.x + LEDGER.w / 2} y={LEDGER.y + 190} text="an example" size={22} color={SOFT} weight={500} o={s.get(scene.entry)} />
        </g>
      ) : null}

      {/* the direct path, which fails */}
      {direct > 0.001 && directOut < 1 ? (
        <g opacity={1 - directOut}>
          <line x1={node.x + 72} y1={NODE_B.y} x2={lerp(node.x + 72, PROV_P.x - 72, direct)} y2={NODE_B.y} stroke={fail > 0.3 ? BAD : SOFT} strokeWidth={4} strokeDasharray="10 10" opacity={lerp(0.9, 0.8, fail)} />
          <Cross x={640} y={NODE_B.y} r={24} u={fail} />
          <Label x={640} y={NODE_B.y + 50} text="direct path: failed" size={28} color={BAD} o={fail} />
        </g>
      ) : null}

      {/* traffic behind the hub body */}
      {traffic > 0.001 && open > 0.5
        ? trafficDots.filter((d) => !d.inDoor).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={7} fill={GOLD_LIT} opacity={traffic * (d.behind ? 0 : 0.9)} />)
        : null}

      {/* the router hub and its door */}
      <RouterHub
        uid={UID}
        x={hub.x}
        y={hub.y}
        r={hub.r}
        o={enter * sceneO}
        open={open * (1 - zoom) + zoom * 0.8}
        glow={0.35 + 0.15 * breathe + 0.2 * s.get(scene.keyhole) * (1 - open)}
        keyhole={s.get(scene.keyhole) * (1 - plate)}
        doorTint={Math.max(pass * (1 - open), 0.6 * stop * (1 - l5out))}
        doorTintColor={stop > 0.01 ? BAD : OK}
        spin={t * 0.05}
      />
      <Label x={hub.x} y={hub.y - hub.r - 26} text="router" size={30} color={ROUTER_LIT} o={enter * sceneO * zoom} />
      <Label x={hub.x} y={hub.y - hub.r - 30} text="router" size={30} color={ROUTER_LIT} o={enter * (1 - zoom) * (1 - s.get(scene.keysSeen))} />

      {/* traffic inside the door, in front */}
      {traffic > 0.001 && open > 0.5 ? trafficDots.filter((d) => d.inDoor).map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={7} fill={GOLD_LIT} opacity={traffic} />) : null}
      {/* the reserved spot inside the door */}
      {s.get(scene.spot) > 0.001 ? (
        <g opacity={s.get(scene.spot) * (1 - l5out)}>
          <rect x={door.l + 10} y={door.cy - 40} width={door.r - door.l - 20} height={44} rx={10} fill="rgba(52,211,153,0.25)" stroke={OK} strokeWidth={3} />
          <Label x={hub.x} y={door.cy - 18} text="node-7" size={24} family={mono} color={INK} />
        </g>
      ) : null}
      <Label x={hub.x} y={HUB_A.y + HUB_A.r + 36} text="spot reserved" size={28} color={OK} o={s.get(scene.spotLbl) * (1 - l5out)} />

      {/* the plate with the control plane's public key, and the trusted keys above the door */}
      {plate > 0.001 ? (
        <g opacity={plate * (1 - clamp01(open * 2))}>
          <rect x={plateP[0] - 46} y={plateP[1] - 34} width={92} height={68} rx={12} fill="#14284a" stroke={CP_LIT} strokeWidth={3} />
          <KeyIcon x={plateP[0] + 4} y={plateP[1]} s={0.52} color={CP_LIT} />
          <Glow uid={UID} x={plateP[0]} y={plateP[1]} r={90} tone="ok" o={pass} />
        </g>
      ) : null}
      {keys > 0.001
        ? [-1, 0, 1].map((k) => (
            <g key={k} opacity={keys * (k === 0 ? 1 : 0.75)}>
              <KeyIcon x={HUB_A.x + k * 84 + 6} y={HUB_A.y - 142} s={0.6} color={CP_LIT} rot={k * 10} />
              {k === 0 ? <Glow uid={UID} x={HUB_A.x} y={HUB_A.y - 142} r={60} tone="cp" o={0.8} /> : null}
            </g>
          ))
        : null}
      <Label x={HUB_A.x} y={HUB_A.y - HUB_A.r - 34} text="trusted public keys" size={30} color={CP_LIT} o={keys} />
      <Tick x={plateP[0]} y={plateP[1] - 70} r={28} u={pass} o={1 - clamp01(open * 1.5 - 0.5)} />

      {/* the auth stream from the node to the door */}
      <FlowPath d={`M ${node.x + 74} ${NODE_A.y} L ${DOOR_A.l} ${NODE_A.y}`} u={s.get(scene.stream)} flow={t * 60} color={CP_LIT} w={4} o={(1 - l4out) * (1 - zoom)} len={600} />
      <Label x={492} y={NODE_A.y - 44} text="auth stream" size={28} color={CP_LIT} o={s.get(scene.streamLbl)} />

      {/* the node */}
      <NodeBox uid={UID} x={node.x} y={node.y} size={node.size} o={enter * sceneO} glow={0.4 + 0.2 * breathe}>
        <KeyIcon x={node.x} y={node.y} s={node.size / 160} />
      </NodeBox>
      <Label x={node.x} y={node.y - node.size / 2 - 28} text="node" size={30} color={NODE_LIT} o={enter * sceneO} />

      {/* the remote peer */}
      <ProviderBox uid={UID} x={PROV_P.x} y={PROV_P.y} size={PROV_P.size} o={zoom * sceneO} glow={0.4} />
      <Label x={PROV_P.x} y={PROV_P.y - PROV_P.size / 2 - 28} text="peer" size={30} color={PROV_LIT} o={zoom * sceneO * (1 - s.get(scene.remote))} />
      <Label x={PROV_P.x} y={PROV_P.y - PROV_P.size / 2 - 28} text="remote peer" size={30} color={PROV_LIT} o={zoom * sceneO * s.get(scene.remote)} />

      {/* free pass: struck */}
      <FreePass x={480} y={320} o={s.get(scene.ghost)} strike={s.get(scene.ghostX)} />

      {/* the Biscuit and its auth frame */}
      {tkO > 0.001 ? (
        <g opacity={enter * tkO}>
          <Glow uid={UID} x={tkPos[0]} y={tkPos[1]} r={150 * tkS / TICKET_S} tone="gold" o={0.4 + 0.2 * breathe} />
          <MiniTicket uid={UID} x={tkPos[0]} y={tkPos[1]} s={tkS} />
          <Label x={tkPos[0]} y={tkPos[1] - 38 * tkS - 30} text="Biscuit" size={30} color={GOLD_LIT} o={Math.max(1 - s.get(scene.stream) * 2, l4out)} />
          {s.get(scene.frame) > 0.001 ? (
            <g opacity={s.get(scene.frame)}>
              <rect x={tkPos[0] - 92} y={tkPos[1] - 118} width={184} height={236} rx={16} fill="none" stroke={CP_LIT} strokeWidth={3} strokeDasharray="10 8" />
              <Label x={tkPos[0]} y={tkPos[1] + 150} text="auth frame" size={28} color={CP_LIT} />
            </g>
          ) : null}
        </g>
      ) : null}
      {/* a copy of the seal held against the plate */}
      {sealCopy > 0.001 && open < 0.5 ? <Seal uid={UID} x={sealP[0]} y={sealP[1]} r={lerp(9 * tkS, 26, smooth(sealCopy))} o={(1 - clamp01(open * 2)) * clamp01(sealCopy * 3)} /> : null}

      {/* the router's own Biscuit, in silver */}
      {silverO > 0.001 ? (
        <g opacity={silverO}>
          <Glow uid={UID} x={silverP[0]} y={silverP[1]} r={150} tone="silver" o={0.4} />
          <MiniTicket uid={UID} x={silverP[0]} y={silverP[1]} s={TICKET_S} silver />
          <Label x={440} y={320 + 130} text="router's own Biscuit" size={28} color={SILVER} o={s.get(scene.silverLbl)} />
        </g>
      ) : null}
      <Tick x={440 + 70} y={320 - 92} r={24} u={s.get(scene.both)} o={1 - l4out} />
      <Tick x={620 + 70} y={320 - 92} r={24} u={clamp01(s.get(scene.both) * 1.3)} o={1 - l4out} />
      <Label x={530} y={88} text="both sides check" size={32} o={clamp01(s.get(scene.both) * 2) * (1 - l4out)} />
      <Lens x={s.get(scene.lens).x} y={s.get(scene.lens).y} r={34} o={s.get(scene.lens).o} color={NODE_LIT} />

      {/* relay */}
      <Label x={640} y={78} text="relay = a peer that passes traffic along" size={32} o={s.get(scene.relayLbl) * (1 - l5out)} />

      {/* the stranger with no Biscuit */}
      {strO > 0.001 ? (
        <g>
          <Stranger x={strX} y={DOOR_A.cy + 50} size={84} o={strO} />
          <Cross x={door.l - 4} y={DOOR_A.cy + 50} r={26} u={stop} o={1 - l5out} />
          <Label x={420} y={HUB_A.y + HUB_A.r + 36} text="no Biscuit: stopped" size={28} color={BAD} o={stop * (1 - l5out)} />
        </g>
      ) : null}

      {/* the circuit through the router, and the request and reply on it */}
      <FlowPath d={CIRCUIT_D} u={circuit} flow={t * 50} color={OK} w={5} o={sceneO} len={1300} />
      <Label x={640} y={330} text="through the router" size={28} color={OK} o={s.get(scene.circuitLbl) * sceneO} />
      {req > 0.001 && req < 0.999 ? (
        <g>
          <Glow uid={UID} x={reqP[0]} y={reqP[1]} r={60} tone="gold" o={0.9} />
          <MiniTicket uid={UID} x={reqP[0]} y={reqP[1]} s={0.6} />
        </g>
      ) : null}
      <Label x={420} y={332} text="request →" size={28} color={GOLD_LIT} o={s.get(scene.reqLbl) * sceneO} />
      {rep > 0.001 && rep < 0.999 ? (
        <g>
          <Glow uid={UID} x={repP[0]} y={repP[1]} r={50} tone="ok" o={0.9} />
          <circle cx={repP[0]} cy={repP[1]} r={13} fill={OK} stroke="#eafff6" strokeWidth={3} />
        </g>
      ) : null}
      <Label x={862} y={332} text="← reply" size={28} color={OK} o={s.get(scene.repLbl) * sceneO} />

      {/* the three doors */}
      {g1 > 0.001 ? (
        <g>
          <Gate uid={UID} id="connect" x={g1x} y={g1y} w={g1w} h={g1h} o={clamp01(g1 * 2)} open={s.get(scene.g1open)} />
          <Label x={g1x} y={GATE_Y - GATE_H - 74} text="connect" size={34} color={INK} o={clamp01(g1 * 2 - 1)} />
          {walker > 0.001 && walker < 0.999 ? <Stranger x={lerp(g1x - 220, g1x, smooth(walker))} y={GATE_Y - 50} size={lerp(80, 50, smooth(walker))} o={1 - clamp01((walker - 0.7) / 0.3)} /> : null}
          {banned > 0.001 ? (
            <g>
              <Stranger x={banned <= 1 ? lerp(g1x - 260, g1x - 110, smooth(banned)) : lerp(g1x - 110, g1x - 180, clamp01((banned - 1) / 0.4))} y={GATE_Y - 50} size={70} o={clamp01(banned * 3)} banned={clamp01(banned * 2 - 0.4)} />
              <Label x={g1x} y={GATE_Y + 40} text="banned peers refused" size={26} color={BAD} o={refused} />
            </g>
          ) : null}
        </g>
      ) : null}
      {g2 > 0.001 ? (
        <g transform={`translate(0 ${(1 - smooth(g2)) * 30})`}>
          <Gate uid={UID} id="relay" x={640} y={GATE_Y} w={GATE_W} h={GATE_H} o={g2} keyhole={1} keyGlow={need * (0.6 + 0.4 * breathe)} />
          <Label x={640} y={GATE_Y - GATE_H - 74} text="relay spot" size={34} o={g2} />
        </g>
      ) : null}
      {g3 > 0.001 ? (
        <g transform={`translate(0 ${(1 - smooth(g3)) * 30})`}>
          <Gate uid={UID} id="tool" x={1000} y={GATE_Y} w={GATE_W} h={GATE_H} o={g3} keyhole={1} keyGlow={need * (0.6 + 0.4 * breathe)} />
          <Label x={1000} y={GATE_Y - GATE_H - 74} text="tool call" size={34} o={g3} />
        </g>
      ) : null}
      {need > 0.001 ? (
        <g opacity={need}>
          <MiniTicket uid={UID} x={706} y={GATE_Y + 42} s={0.55} />
          <Label x={732} y={GATE_Y + 42} text="Biscuit needed for both" size={28} anchor="start" color={GOLD_LIT} />
        </g>
      ) : null}
    </g>
  );
}
export const vizScene = () => scene;
