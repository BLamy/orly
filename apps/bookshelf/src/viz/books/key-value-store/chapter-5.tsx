// Death Mid-Write: hinted handoff
//
// Grounding: the failure story of the primer's cited key-value-store design
// (README.md "Design a key-value store like Redis" → the Dynamo paper,
// amazon-dynamo-sosp2007.pdf §4.6: sloppy quorum + hinted handoff — writes
// route to the next healthy node with a hint naming the intended owner, and
// are handed back when it recovers), told with the README's own vocabulary:
// CAP (#cap-theorem), eventual consistency (#eventual-consistency), and the
// replication warning in #availability-patterns.
//
// Centerpiece: a W = 3 write frozen mid-flight when one of its three targets
// dies, so a strict quorum is stuck at 2/3. The packet bounces off the
// corpse, walks clockwise past D (which already holds its own copy) to E
// wearing a hint tag, lives in E's side pocket, and goes home when C
// reboots stale. Ends with the whole book retraced in five chips.
import {
  CAMERA_HOME,
  Camera,
  STAGE_H,
  STAGE_W,
  Timeline,
  cameraInterp,
  colors,
  ease,
} from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Packet } from '../../primitives';

const TAU = Math.PI * 2;
const clamp01 = (u: number): number => (u < 0 ? 0 : u > 1 ? 1 : u);

// ---------------------------------------------------------------------------
// The ring — same geometry and cast as chapters 2 and 3.
// ---------------------------------------------------------------------------

const RC = { x: 640, y: 353 } as const;
const R = 185;

const ringPt = (s: number, off = 0): { x: number; y: number } => {
  const psi = (s - 0.5) * TAU;
  return { x: RC.x + (R - off) * Math.sin(psi), y: RC.y - (R - off) * Math.cos(psi) };
};

function walkD(s1: number, s2: number, t: number, off: number): string {
  const span = ((s2 - s1) % 1 + 1) % 1;
  const n = 48;
  const upto = Math.max(1, Math.round(n * clamp01(t)));
  const parts: string[] = [];
  for (let i = 0; i <= upto; i++) {
    const p = ringPt((s1 + span * (i / n)) % 1, off);
    parts.push(`${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return parts.join('');
}

/** Point at fraction t of the clockwise walk s1 → s2. */
const walkPt = (s1: number, s2: number, t: number, off: number): { x: number; y: number } =>
  ringPt((s1 + (((s2 - s1) % 1 + 1) % 1) * clamp01(t)) % 1, off);

type NodeId = 'A' | 'B' | 'C' | 'D' | 'E';
const NODE_S: Record<NodeId, number> = { A: 0.055, B: 0.35, C: 0.615, D: 0.845, E: 0.945 };
const NODE_COLOR: Record<NodeId, string> = {
  A: colors.ACCENT,
  B: colors.SECONDARY,
  C: colors.POSITIVE,
  D: colors.TEAL,
  E: colors.WARM,
};
const NODES: NodeId[] = ['A', 'B', 'C', 'D', 'E'];

const COORD = { x: 150, y: 112 } as const;
const P_B = ringPt(NODE_S.B);
const P_C = ringPt(NODE_S.C);
const P_D = ringPt(NODE_S.D);
const P_E = ringPt(NODE_S.E);
const POCKET = { x: 880, y: 500, w: 150, h: 60 } as const;
// the doomed copy's walk runs inside the ring, clear of the node labels outside it
const WALK_OFF = 30;

// the recap rail
const CHIP_W = 196;
const CHIP_GAP = 22;
const CHIP_Y = 320;
const chipX = (i: number): number => 640 + (i - 2) * (CHIP_W + CHIP_GAP) - CHIP_W / 2;
const RECAP = [
  { title: 'a hash table', sub: 'set · get · O(1)' },
  { title: 'the ring', sub: 'growth moves one arc' },
  { title: 'N = 3 copies', sub: 'the next two clockwise' },
  { title: 'W + R > N:', sub: 'overlap, while', sub2: 'quorums are strict' },
  { title: 'hinted handoff', sub: 'route around the corpse' },
] as const;

// camera marks
// both marks keep the whole ring, the coordinator and the pocket inside the stage
const CAM_C: CameraState = { x: 460, y: 354, k: 1.2 };
const CAM_E: CameraState = { x: 550, y: 354, k: 1.2 };

// ---------------------------------------------------------------------------
// Timeline (~82s, twelve beats).
// ---------------------------------------------------------------------------

export function buildScene() {
  const tl = new Timeline();
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);

  const ringU = tl.channel('ringU', 0); // ring + cast + coordinator panel
  const writeU = tl.channel('writeU', 0); // fan-out packets
  const wSetU = tl.channel('wSetU', 0); // panel reads W = 3
  const countU = tl.channel('countU', 0); // panel switches to the ack count
  const markU = tl.channel('markU', 0); // B, C and D marked as the three that must confirm
  const ack1U = tl.channel('ack1U', 0); // B's ack (1/3)
  const ackDU = tl.channel('ackDU', 0); // D's ack (2/3)
  const errU = tl.channel('errU', 0); // the strict answer: stuck at 2/3 → error
  const dLitU = tl.channel('dLitU', 0); // D lit as the walk passes it
  const ownU = tl.channel('ownU', 0); // D's "has its own copy" label
  const staleU = tl.channel('staleU', 0); // C's old value tagged stale
  const cDieU = tl.channel('cDieU', 0); // C goes dark
  const bounceU = tl.channel('bounceU', 0); // the packet thuds off C
  const choiceU = tl.channel('choiceU', 0); // both option cards
  const chooseU = tl.channel('chooseU', 0); // sloppy quorum wins
  const rerouteU = tl.channel('rerouteU', 0); // walk C → E, 0..1
  const hintU = tl.channel('hintU', 0); // the hint tag
  const pocketU = tl.channel('pocketU', 0); // E's side pocket receives
  const ack2U = tl.channel('ack2U', 0); // E's ack (3/3)
  const okU = tl.channel('okU', 0); // write OK stamp
  const reviveU = tl.channel('reviveU', 0); // C reboots
  const handU = tl.channel('handU', 0); // E → C handoff
  const agreeU = tl.channel('agreeU', 0); // replicas agree (pulses)
  const dimU = tl.channel('dimU', 0); // ring quiets for the recap
  const recapU = tl.channel('recapU', 0); // chips 1..5, staggered
  const keyRunU = tl.channel('keyRunU', 0); // the key rides the recap rail

  // — beat 1 · the question —
  tl.caption({
    at: 0.5,
    dur: 5.8,
    text: 'One more scenario, because the interviewer will ask it: what happens when a node dies while your write is still in the air?',
  });
  tl.tween(ringU, 1, { at: 0.6, dur: 1.2, ease: ease.draw });

  // — beat 2 · the write fans out —
  tl.caption({
    at: 6.8,
    dur: 5.8,
    text: 'Here it comes. The write fans out to the preference list: B, C, and D. This time W is three, so the coordinator needs all three to confirm.',
  });
  tl.tween(writeU, 1, { at: 7.4, dur: 1.8, ease: ease.linear });
  tl.tween(wSetU, 1, { at: 10.1, dur: 0.4, ease: ease.pop }); // "W is three"
  tl.tween(countU, 1, { at: 11.0, dur: 0.4, ease: ease.enter }); // acks 0/3
  tl.tween(markU, 1, { at: 11.7, dur: 0.5, ease: ease.pop }); // "all three"
  tl.tween(ack1U, 1, { at: 12.0, dur: 0.9, ease: ease.linear }); // B confirms: 1/3

  // — beat 3 · C dies mid-flight —
  tl.caption({
    at: 13.2,
    dur: 5.6,
    text: 'And right now, mid-flight, node C dies. The copy aimed at it thuds into a dead machine.',
  });
  tl.tween(markU, 0, { at: 13.3, dur: 0.5, ease: ease.enter });
  tl.tween(cam, CAM_C, { at: 13.4, dur: 1.2, ease: ease.move });
  tl.tween(cDieU, 1, { at: 14.2, dur: 0.8, ease: ease.move });
  tl.tween(bounceU, 1, { at: 15.2, dur: 1.0, ease: ease.move });
  tl.tween(ackDU, 1, { at: 16.6, dur: 1.0, ease: ease.linear }); // D confirms: 2/3, and no third is coming

  // — beat 4 · the strict answer —
  tl.caption({
    at: 19.4,
    dur: 6.2,
    text: 'The strict move is to give up and return an error. Consistency protected, availability sacrificed — one corner of the C-A-P trade.',
  });
  tl.tween(cam, CAMERA_HOME, { at: 19.6, dur: 1.3, ease: ease.move });
  tl.tween(choiceU, 1, { at: 20.4, dur: 0.8, ease: ease.enter });
  tl.tween(errU, 1, { at: 21.2, dur: 0.4, ease: ease.pop }); // "return an error", count stuck at 2/3

  // — beat 5 · Dynamo picks the other corner —
  tl.caption({
    at: 26.2,
    dur: 6.2,
    text: 'Dynamo — the paper the primer points to for this exact design — takes the other corner. Stay available. Bend the quorum. They call it a sloppy quorum.',
  });
  tl.tween(chooseU, 1, { at: 27.2, dur: 0.9, ease: ease.pop });
  tl.tween(errU, 0, { at: 27.4, dur: 0.4, ease: ease.enter });

  // — beat 6 · walk past the corpse, and past D —
  tl.caption({
    at: 33.0,
    dur: 6.4,
    text: "The dying copy doesn't vanish. It keeps walking clockwise, past the dead machine, and past D, which has a copy of its own, to the next healthy node: node E.",
  });
  tl.tween(choiceU, 0, { at: 33.2, dur: 0.7, ease: ease.enter });
  // C → D is 0.7 of the walk; it reaches D as "past D" is said, then goes on to E
  tl.tween(rerouteU, 0.7, { at: 34.2, dur: 2.6, ease: ease.linear });
  tl.tween(dLitU, 1, { at: 36.4, dur: 0.5, ease: ease.pop }); // "past D"
  tl.tween(ownU, 1, { at: 37.3, dur: 0.4, ease: ease.enter }); // "a copy of its own"
  tl.tween(rerouteU, 1, { at: 36.8, dur: 2.3, ease: ease.linear }); // lands on E with "node E"
  tl.tween(dLitU, 0, { at: 39.3, dur: 0.6, ease: ease.enter });
  tl.tween(ownU, 0, { at: 39.3, dur: 0.5, ease: ease.enter });

  // — beat 7 · the hint —
  tl.caption({
    at: 40.0,
    dur: 6.2,
    text: "But E isn't pretending to be C. The write carries a hint — a sticky note that says: this really belongs to C. E keeps it in a side pocket.",
  });
  tl.tween(cam, CAM_E, { at: 40.2, dur: 1.3, ease: ease.move });
  tl.tween(hintU, 1, { at: 40.8, dur: 0.6, ease: ease.pop });
  tl.tween(pocketU, 1, { at: 42.4, dur: 1.2, ease: ease.move });

  // — beat 8 · the write succeeds during the failure —
  tl.caption({
    at: 46.8,
    dur: 5.4,
    text: 'E acknowledges, the count reaches three, and the write succeeds, right in the middle of the failure. Availability held.',
  });
  tl.tween(cam, CAMERA_HOME, { at: 46.8, dur: 1.2, ease: ease.move }); // pull back BEFORE the ack lands — the coordinator must be on screen for 3/3 → OK
  tl.tween(ack2U, 1, { at: 47.8, dur: 1.1, ease: ease.linear });
  tl.tween(okU, 1, { at: 49.2, dur: 0.5, ease: ease.pop });

  // — beat 9 · C comes home —
  tl.caption({
    at: 52.8,
    dur: 5.8,
    text: 'When C comes back, it has missed the write, so a read there can be stale. Then E hands the hinted write home, and the side pocket empties.',
  });
  tl.tween(reviveU, 1, { at: 53.4, dur: 0.9, ease: ease.move }); // C back, holding its old value
  tl.tween(staleU, 1, { at: 55.8, dur: 0.4, ease: ease.pop }); // "stale"
  tl.tween(handU, 1, { at: 56.7, dur: 1.4, ease: ease.linear }); // "hands the hinted write home"
  tl.tween(staleU, 0, { at: 57.7, dur: 0.4, ease: ease.enter }); // the tag goes as the write lands
  tl.tween(pocketU, 0, { at: 58.1, dur: 0.7, ease: ease.enter }); // "the side pocket empties"

  // — beat 10 · agreement again —
  tl.caption({
    at: 59.2,
    dur: 5.6,
    text: "Every replica of our key agrees again. That's eventual consistency doing what the name promises — with hinted handoff as the courier.",
  });
  tl.tween(agreeU, 3, { at: 59.8, dur: 2.6, ease: ease.linear });

  // — beat 11 · the recap begins —
  tl.caption({
    at: 65.4,
    dur: 7.0,
    text: 'And that is the interview answer, end to end. A key becomes a point on a ring; the ring gives it a home and two understudies; two dials decide how much certainty each read and write buys.',
  });
  tl.tween(dimU, 1, { at: 65.8, dur: 1.4, ease: ease.move });
  tl.tween(recapU, 0.8, { at: 66.6, dur: 4.0, ease: ease.linear });
  tl.tween(keyRunU, 0.78, { at: 67.0, dur: 5.0, ease: ease.linear });

  // — beat 12 · survive, then go design one —
  tl.caption({
    at: 73.2,
    dur: 6.8,
    text: 'And when a machine dies holding your write, a hint walks the data around the corpse and back. Partition, replicate, tune, survive — now go design a key-value store.',
  });
  tl.tween(recapU, 1, { at: 73.8, dur: 1.2, ease: ease.linear });
  tl.tween(keyRunU, 1, { at: 74.4, dur: 2.2, ease: ease.linear });
  tl.hold(80.0, 1.8);

  return {
    tl,
    cam,
    ringU,
    writeU,
    wSetU,
    countU,
    markU,
    ack1U,
    ackDU,
    errU,
    dLitU,
    ownU,
    staleU,
    cDieU,
    bounceU,
    choiceU,
    chooseU,
    rerouteU,
    hintU,
    pocketU,
    ack2U,
    okU,
    reviveU,
    handU,
    agreeU,
    dimU,
    recapU,
    keyRunU,
  };
}

const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export function Render({ s }: { s: SceneState }) {
  const cam = s.get(scene.cam);
  const ringU = s.get(scene.ringU);
  const writeU = s.get(scene.writeU);
  const wSetU = s.get(scene.wSetU);
  const countU = s.get(scene.countU);
  const markU = s.get(scene.markU);
  const ack1U = s.get(scene.ack1U);
  const ackDU = s.get(scene.ackDU);
  const errU = s.get(scene.errU);
  const dLitU = s.get(scene.dLitU);
  const ownU = s.get(scene.ownU);
  const staleU = s.get(scene.staleU);
  const cDieU = s.get(scene.cDieU);
  const bounceU = s.get(scene.bounceU);
  const choiceU = s.get(scene.choiceU);
  const chooseU = s.get(scene.chooseU);
  const rerouteU = s.get(scene.rerouteU);
  const hintU = s.get(scene.hintU);
  const pocketU = s.get(scene.pocketU);
  const ack2U = s.get(scene.ack2U);
  const okU = s.get(scene.okU);
  const reviveU = s.get(scene.reviveU);
  const handU = s.get(scene.handU);
  const agreeU = s.get(scene.agreeU);
  const dimU = s.get(scene.dimU);
  const recapU = s.get(scene.recapU);
  const keyRunU = s.get(scene.keyRunU);

  const cDead = cDieU * (1 - reviveU);
  const stage = 1 - 0.88 * dimU;
  // W = 3: B and D confirm, C is dead, so the strict count stops at 2/3 until E stands in
  const acks = ack2U >= 1 ? 3 : ackDU >= 1 ? 2 : ack1U >= 1 ? 1 : 0;
  const counterText =
    countU > 0.5
      ? `acks ${acks}/3${okU > 0.5 ? ' → OK' : errU > 0.5 ? ' → error' : ''}`
      : wSetU > 0.05
        ? 'W = 3'
        : '';
  const counterColor = okU > 0.5 ? colors.POSITIVE : errU > 0.5 ? colors.NEGATIVE : colors.MUTED;
  const counterOpacity = countU > 0.5 ? clamp01(countU * 2 - 1) : wSetU * (1 - clamp01(countU * 2));
  const agreePulse = Math.abs(Math.sin(Math.PI * agreeU));

  // the doomed packet: coordinator → C, then the bounce, then the reroute walk
  const doomedU = clamp01(writeU * 1.05);
  const doomed = (() => {
    if (rerouteU > 0) return walkPt(NODE_S.C, NODE_S.E, rerouteU, WALK_OFF);
    const base = {
      x: COORD.x + (P_C.x - COORD.x) * Math.min(doomedU, 0.88),
      y: COORD.y + (P_C.y - COORD.y) * Math.min(doomedU, 0.88),
    };
    if (bounceU > 0) {
      return { x: base.x - 26 * bounceU, y: base.y + 44 * bounceU * bounceU };
    }
    return base;
  })();
  // once the hinted write leaves the pocket for C, its copy is gone from E
  const doomedVisible = writeU > 0.05 && !(rerouteU >= 1 && (pocketU > 0.5 || handU > 0));

  // the key dot riding the recap rail
  const railP = { x: chipX(0) + 10 + (chipX(4) + CHIP_W - 20 - chipX(0) - 10) * keyRunU, y: CHIP_Y - 26 };

  return (
    <>
      <rect width={STAGE_W} height={STAGE_H} fill={colors.BG} />
      <Camera {...cam}>
        <g opacity={ringU * stage}>
          {/* the ring */}
          <circle cx={RC.x} cy={RC.y} r={R} fill="none" stroke={colors.GRID} strokeWidth={2.5} />

          {/* nodes */}
          {NODES.map((nd) => {
            const p = ringPt(NODE_S[nd]);
            const lp = ringPt(NODE_S[nd], -30);
            const dead = nd === 'C' ? cDead : 0;
            const isReplica = nd === 'B' || nd === 'C' || nd === 'D';
            return (
              <g key={nd} opacity={1 - 0.7 * dead}>
                <rect
                  x={p.x - 13}
                  y={p.y - 13}
                  width={26}
                  height={26}
                  rx={7}
                  fill={dead > 0.5 ? colors.BG : NODE_COLOR[nd]}
                  stroke={dead > 0.5 ? colors.NEGATIVE : colors.BG}
                  strokeWidth={2}
                  transform={`rotate(45 ${p.x} ${p.y})`}
                />
                <text x={lp.x} y={lp.y + 5} textAnchor="middle" fill={NODE_COLOR[nd]} fontSize={17} fontWeight={700}>
                  {nd}
                </text>
                {dead > 0.5 && (
                  <text x={p.x} y={p.y + 6} textAnchor="middle" fill={colors.NEGATIVE} fontSize={16} fontWeight={700}>
                    ✕
                  </text>
                )}
                {/* "all three": the replicas that must confirm a W = 3 write */}
                {isReplica && markU > 0.01 && (
                  <circle cx={p.x} cy={p.y} r={19} fill={colors.WARM} fillOpacity={0.28} stroke={colors.WARM} strokeWidth={1} opacity={markU} />
                )}
                {/* D lit as the walk passes it: it already holds its own copy */}
                {nd === 'D' && dLitU > 0.01 && (
                  <circle cx={p.x} cy={p.y} r={19} fill={NODE_COLOR.D} fillOpacity={0.25} stroke={NODE_COLOR.D} strokeWidth={1.5} opacity={dLitU} />
                )}
                {nd === 'C' && reviveU > 0.05 && (
                  <circle cx={p.x} cy={p.y} r={22} fill="none" stroke={NODE_COLOR.C} strokeWidth={1.5} opacity={reviveU * 0.8} strokeDasharray="3 4" />
                )}
                {/* C back with its old value (grey) until the hinted write lands (warm) */}
                {nd === 'C' && reviveU > 0.05 && agreeU === 0 && (
                  <circle cx={ringPt(NODE_S.C, 34).x} cy={ringPt(NODE_S.C, 34).y} r={6} fill={handU >= 1 ? colors.WARM : colors.MUTED} opacity={reviveU} />
                )}
                {/* the copies agreeing at the end */}
                {isReplica && agreeU > 0 && (
                  <circle cx={ringPt(NODE_S[nd], 34).x} cy={ringPt(NODE_S[nd], 34).y} r={6 + 3 * agreePulse} fill={colors.WARM} opacity={0.9} />
                )}
              </g>
            );
          })}

          {/* coordinator + the ack counter */}
          <rect x={COORD.x - 100} y={COORD.y - 32} width={200} height={66} rx={12} fill={colors.PANEL} stroke={colors.GRID} />
          <text x={COORD.x} y={COORD.y - 8} textAnchor="middle" fill={colors.TEXT} fontSize={14}>
            coordinator
          </text>
          {counterText && (
            <text x={COORD.x} y={COORD.y + 21} textAnchor="middle" fill={counterColor} fontSize={18} fontFamily={MONO} opacity={counterOpacity}>
              {counterText}
            </text>
          )}

          {/* the two healthy write packets */}
          {writeU > 0 && writeU < 1 && (
            <g>
              <Packet from={COORD} to={P_B} u={clamp01(writeU * 1.3)} r={6.5} color={colors.WARM} label={writeU < 0.5 ? 'set user:42' : undefined} />
              <Packet from={COORD} to={P_D} u={clamp01(writeU * 1.1)} r={6.5} color={colors.WARM} opacity={0.8} />
            </g>
          )}
          {/* D's ack, also leaving from just beside its node */}
          {ackDU > 0 && ackDU < 1 && (
            <Packet
              from={{ x: P_D.x + (COORD.x - P_D.x) * 0.06, y: P_D.y + (COORD.y - P_D.y) * 0.06 }}
              to={COORD}
              u={ackDU}
              r={5}
              color={colors.TEAL}
            />
          )}

          {/* D's own copy, named as the walk passes it */}
          {ownU > 0.01 && (
            <text x={P_D.x + 45} y={P_D.y + 6} fill={colors.TEAL} fontSize={18} opacity={ownU} stroke={colors.BG} strokeWidth={5} paintOrder="stroke">
              has its own copy
            </text>
          )}

          {/* C's old value, tagged stale until the hinted write lands */}
          {staleU > 0.01 && (
            <g opacity={staleU}>
              <rect x={ringPt(NODE_S.C, 34).x - 84} y={ringPt(NODE_S.C, 34).y - 14} width={64} height={28} rx={7} fill={colors.BG} stroke={colors.NEGATIVE} strokeWidth={1.4} />
              <text x={ringPt(NODE_S.C, 34).x - 52} y={ringPt(NODE_S.C, 34).y + 6} textAnchor="middle" fill={colors.NEGATIVE} fontSize={18} fontFamily={MONO}>
                stale
              </text>
            </g>
          )}
          {/* B's ack, leaving from just beside B so it does not sit on the node */}
          {ack1U > 0 && ack1U < 1 && (
            <Packet
              from={{ x: P_B.x + (COORD.x - P_B.x) * 0.14, y: P_B.y + (COORD.y - P_B.y) * 0.14 }}
              to={COORD}
              u={ack1U}
              r={5}
              color={colors.SECONDARY}
            />
          )}

          {/* the doomed copy: flight, thud, reroute — one continuous life */}
          {doomedVisible && (
            <g>
              {rerouteU > 0 && rerouteU < 1 && (
                <path d={walkD(NODE_S.C, NODE_S.E, rerouteU, WALK_OFF)} fill="none" stroke={colors.WARM} strokeWidth={1.8} strokeDasharray="2 5" opacity={0.7} />
              )}
              <circle cx={doomed.x} cy={doomed.y} r={6.5} fill={colors.WARM} stroke={colors.BG} strokeWidth={1.2} opacity={bounceU > 0 && rerouteU === 0 ? 1 - 0.4 * bounceU : 1} />
              {hintU > 0 && rerouteU > 0 && (
                <g opacity={hintU}>
                  <rect x={doomed.x + 10} y={doomed.y - 28} width={120} height={26} rx={6} fill={colors.BG} stroke={colors.WARM} />
                  <text x={doomed.x + 70} y={doomed.y - 10} textAnchor="middle" fill={colors.WARM} fontSize={14} fontFamily={MONO}>
                    hint: for C
                  </text>
                </g>
              )}
            </g>
          )}

          {/* E's side pocket */}
          {pocketU > 0.01 && (
            <g opacity={pocketU}>
              <line x1={P_E.x + 12} y1={P_E.y + 8} x2={POCKET.x} y2={POCKET.y + 18} stroke={colors.GRID} strokeWidth={1.2} strokeDasharray="3 4" />
              <rect x={POCKET.x} y={POCKET.y} width={POCKET.w} height={POCKET.h} rx={10} fill={colors.PANEL} stroke={colors.WARM} strokeWidth={1.4} strokeDasharray="6 4" />
              <text x={POCKET.x + POCKET.w / 2} y={POCKET.y + 24} textAnchor="middle" fill={colors.MUTED} fontSize={14} fontStyle="italic">
                side pocket
              </text>
              <g opacity={clamp01(pocketU * 2 - 1)}>
                <circle cx={POCKET.x + 36} cy={POCKET.y + 42} r={6} fill={colors.WARM} />
                <text x={POCKET.x + 52} y={POCKET.y + 47} fill={colors.WARM} fontSize={14} fontFamily={MONO}>
                  for C
                </text>
              </g>
            </g>
          )}

          {/* E's ack, the third */}
          {ack2U > 0 && ack2U < 1 && <Packet from={P_E} to={COORD} u={ack2U} r={5} color={colors.WARM} />}

          {/* the handoff home: E → C (counter-clockwise chord, dashed) */}
          {handU > 0 && handU < 1 && (
            <g>
              <line x1={P_E.x} y1={P_E.y} x2={P_C.x} y2={P_C.y} stroke={colors.POSITIVE} strokeWidth={1.4} strokeDasharray="5 5" opacity={0.5} />
              <Packet from={P_E} to={P_C} u={handU} r={6.5} color={colors.WARM} />
              <text
                x={P_E.x + (P_C.x - P_E.x) * handU + 14}
                y={P_E.y + (P_C.y - P_E.y) * handU - 12}
                fill={colors.WARM}
                fontSize={14}
                fontFamily={MONO}
                stroke={colors.BG}
                strokeWidth={5}
                paintOrder="stroke"
              >
                going home
              </text>
            </g>
          )}

          {/* the choice cards */}
          {choiceU > 0.01 && (
            <g opacity={choiceU}>
              <g opacity={1 - 0.6 * chooseU}>
                <rect x={40} y={230} width={252} height={104} rx={14} fill={colors.PANEL} stroke={colors.NEGATIVE} strokeWidth={1.4} />
                <text x={62} y={262} fill={colors.NEGATIVE} fontSize={15} fontWeight={700}>
                  fail the write
                </text>
                <text x={62} y={288} fill={colors.TEXT} fontSize={14}>
                  consistency kept,
                </text>
                <text x={62} y={308} fill={colors.TEXT} fontSize={14}>
                  availability lost
                </text>
              </g>
              <g>
                <rect x={40} y={356} width={252} height={104} rx={14} fill={colors.PANEL} stroke={colors.POSITIVE} strokeWidth={1.4 + 1.6 * chooseU} />
                <text x={62} y={388} fill={colors.POSITIVE} fontSize={15} fontWeight={700}>
                  sloppy quorum
                </text>
                <text x={62} y={414} fill={colors.TEXT} fontSize={14}>
                  stay available, repair
                </text>
                <text x={62} y={434} fill={colors.TEXT} fontSize={14}>
                  the copies later
                </text>
                {chooseU > 0.5 && (
                  <text x={272} y={390} textAnchor="end" fill={colors.POSITIVE} fontSize={16} fontWeight={700}>
                    ✓
                  </text>
                )}
              </g>
            </g>
          )}
        </g>

        {/* ------------------------- the recap rail ------------------------- */}
        {recapU > 0.01 && (
          <g>
            {RECAP.map((c, i) => {
              const u = clamp01(recapU * (5 + 1.5) - i * 1.15);
              if (u <= 0) return null;
              const x = chipX(i);
              return (
                <g key={i} opacity={u}>
                  <rect x={x} y={CHIP_Y} width={CHIP_W} height={104} rx={14} fill={colors.PANEL} stroke={colors.GRID} strokeWidth={1.5} />
                  {'sub2' in c ? (
                    // the W + R > N chip: overlap holds only while quorums are strict
                    <>
                      <text x={x + CHIP_W / 2} y={CHIP_Y + 32} textAnchor="middle" fill={colors.TEXT} fontSize={18} fontWeight={700}>
                        {c.title}
                      </text>
                      <text x={x + CHIP_W / 2} y={CHIP_Y + 60} textAnchor="middle" fill={colors.MUTED} fontSize={18}>
                        {c.sub}
                      </text>
                      <text x={x + CHIP_W / 2} y={CHIP_Y + 86} textAnchor="middle" fill={colors.MUTED} fontSize={18}>
                        {c.sub2}
                      </text>
                    </>
                  ) : (
                    <>
                      <text x={x + CHIP_W / 2} y={CHIP_Y + 40} textAnchor="middle" fill={colors.TEXT} fontSize={15} fontWeight={700}>
                        {c.title}
                      </text>
                      <text x={x + CHIP_W / 2} y={CHIP_Y + 70} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
                        {c.sub}
                      </text>
                    </>
                  )}
                  <text x={x + CHIP_W / 2} y={CHIP_Y + 128} textAnchor="middle" fill={colors.MUTED} fontSize={14}>
                    {i + 1}
                  </text>
                </g>
              );
            })}
            {/* our key rides across its whole story */}
            {keyRunU > 0 && (
              <g>
                <circle cx={railP.x} cy={railP.y} r={7.5} fill={colors.WARM} stroke={colors.BG} strokeWidth={1.5} />
                <text x={railP.x} y={railP.y - 14} textAnchor="middle" fill={colors.WARM} fontSize={14} fontFamily={MONO}>
                  user:42
                </text>
              </g>
            )}
            <g opacity={clamp01(recapU * 3 - 2)}>
              <text x={640} y={196} textAnchor="middle" fill={colors.TEXT} fontSize={19} fontFamily="Georgia, 'Times New Roman', serif">
                partition → replicate → W + R &gt; N → survive
              </text>
            </g>
          </g>
        )}
      </Camera>
    </>
  );
}

export const vizScene = () => scene;
