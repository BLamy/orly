// The Relay, chapter 4: one note, "flash sale — one hour only", and its copies in two relays. An expiration ring runs
// out; relay A drops its copy, relay B keeps serving. A kind 5 deletion request follows; A deletes and keeps the
// request, B ignores it, and copies sit where no request can reach. Publishing was the permanent act.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER,
  CastDefs,
  Card,
  Client,
  Cross,
  DIM,
  Door,
  ExampleTag,
  GREEN,
  Glow,
  INKD,
  Label,
  NO,
  ROSE,
  ROSE_LIT,
  SKY,
  SKY_LIT,
  SOFT,
  Stamp,
  Strike,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'nips-the-relay-4';
const TEAL = '#2dd4bf'; // the expiration clock, only in this chapter
const VIOLET = '#a78bfa'; // someone else's key

// ── layout ─────────────────────────────────────────────────────────────────
type P3 = { x: number; y: number; k: number };
const NOTE_W = 500;
const NOTE_H = 220;
const K5_W = 430;
const K5_H = 250;
type DoorAt = { x: number; op: number };
const A0: DoorAt = { x: 165, op: 1 };
const B0: DoorAt = { x: 1115, op: 1 };
const A5: DoorAt = { x: 390, op: 1 };
const B5: DoorAt = { x: 1085, op: 1 };
const DOOR_B = 520;
const DOOR_H = 300;

// copies far away, for the honest ending
const FAR = [
  { x: 620, y: 120, kind: 'relay' },
  { x: 800, y: 150, kind: 'relay' },
  { x: 720, y: 410, kind: 'phone' },
  { x: 900, y: 360, kind: 'relay' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const note = tl.channel<P3>('note', { x: 640, y: 215, k: 1 });
  const relayA = tl.channel<DoorAt>('relayA', { ...A0 });
  const relayB = tl.channel<DoorAt>('relayB', { ...B0 });
  const copies = tl.channel('copies', 0);
  const buttons = tl.channel('buttons', 0);
  const slot = tl.channel('slot', 0);
  const slotOut = tl.channel('slotOut', 0);
  const tag = tl.channel('tag', 0);
  const stampTs = tl.channel('stampTs', 0);
  const ring = tl.channel('ring', 0); // 0 full … 1 run out
  const ringIn = tl.channel('ringIn', 0);
  const hourLabel = tl.channel('hourLabel', 0);
  const twoPulse = tl.channel('twoPulse', 0);
  const honors = tl.channel('honors', 0);
  const dropA = tl.channel('dropA', 0);
  const notServed = tl.channel('notServed', 0);
  const should = tl.channel('should', 0);
  const mustX = tl.channel('mustX', 0);
  const shouldOut = tl.channel('shouldOut', 0);
  const noNip = tl.channel('noNip', 0);
  const serve = tl.channel('serve', 0);
  const rules = tl.channel('rules', 0);
  const request = tl.channel('request', 0);
  const reset = tl.channel('reset', 0);
  const k5 = tl.channel<P3>('k5', { x: 1400, y: 330, k: 1 });
  const k5kind = tl.channel('k5kind', 0);
  const eRow = tl.channel('eRow', 0);
  const kRow = tl.channel('kRow', 0);
  const why = tl.channel('why', 0);
  const second = tl.channel('second', 0);
  const sameKey = tl.channel('sameKey', 0);
  const diffKey = tl.channel('diffKey', 0);
  const clientsCheck = tl.channel('clientsCheck', 0);
  const l5Out = tl.channel('l5Out', 0);
  const deleteA = tl.channel('deleteA', 0);
  const keep = tl.channel('keep', 0);
  const clientCopy = tl.channel('clientCopy', 0);
  const handOver = tl.channel('handOver', 0);
  const l6Out = tl.channel('l6Out', 0);
  const bKeeps = tl.channel('bKeeps', 0);
  const far = tl.channel('far', 0);
  const everywhere = tl.channel('everywhere', 0);
  const shot = tl.channel('shot', 0);
  const request2 = tl.channel('request2', 0);
  const finale = tl.channel('finale', 0);
  const fade = tl.channel('fade', 0);
  const regrets = tl.channel('regrets', 0);
  const published = tl.channel('published', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });

  // 0 · relays remember; two ways to ask them to forget; one word
  tl.tween(copies, 1, { at: voice.on(0, 'remember') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(buttons, 1, { at: voice.on(0, 'two ways') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(slot, 1, { at: voice.on(0, 'one word'), dur: 0.5, ease: ease.pop });

  // 1 · post with a death date: expiration, a unix timestamp
  tl.tween(slotOut, 1, { at: voice.at(1) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(ringIn, 1, { at: voice.on(1, 'death date') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(tag, 1, { at: voice.on(1, 'expiration') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(stampTs, 1, { at: voice.on(1, 'unix timestamp'), dur: 0.8, ease: ease.linear });
  tl.tween(hourLabel, 1, { at: voice.on(1, 'timestamp') + 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(ring, 0.72, { at: voice.on(1, 'unix timestamp') + 0.4, dur: voice.on(2, 'clock run out') - voice.on(1, 'unix timestamp') - 0.4, ease: ease.linear });

  // 2 · two copies; the clock runs out; A drops it; SHOULD, not MUST
  tl.tween(twoPulse, 1, { at: voice.on(2, 'Two relays'), dur: 1.4, ease: ease.linear });
  tl.tween(ring, 1, { at: voice.on(2, 'clock run out'), dur: 0.8, ease: ease.linear });
  tl.tween(honors, 1, { at: voice.on(2, 'honors'), dur: 0.5, ease: ease.enter });
  tl.tween(dropA, 1, { at: voice.on(2, 'drops'), dur: 0.9, ease: ease.move });
  tl.tween(notServed, 1, { at: voice.on(2, 'stops serving'), dur: 0.5, ease: ease.enter });
  tl.tween(should, 1, { at: voice.on(2, 'should') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(mustX, 1, { at: voice.on(2, 'must'), dur: 0.5, ease: ease.draw });

  // 3 · B never implemented NIP-40: keeps serving, within the rules; a request
  tl.tween(shouldOut, 1, { at: voice.end(2) + 2.0, dur: 0.5, ease: ease.move });
  tl.tween(noNip, 1, { at: voice.on(3, 'never implemented') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(serve, 1, { at: voice.on(3, 'keeps serving'), dur: 1.0, ease: ease.move });
  tl.tween(rules, 1, { at: voice.on(3, 'entirely'), dur: 0.45, ease: ease.enter });
  tl.tween(request, 1, { at: voice.on(3, 'request') - 0.05, dur: 0.5, ease: ease.enter });

  // 4 · the deletion request, kind 5: e tags, a k tag, a reason
  const l4 = voice.at(4);
  tl.tween(reset, 1, { at: l4, dur: 0.8, ease: ease.move });
  tl.tween(relayA, { ...A0, op: 0 }, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(relayB, { ...B0, op: 0 }, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(note, { x: 330, y: 160, k: 0.78 }, { at: voice.on(4, 'deletion request') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(k5, { x: 760, y: 330, k: 1 }, { at: voice.on(4, 'deletion request') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(k5kind, 1, { at: voice.on(4, 'kind five') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(eRow, 1, { at: voice.on(4, 'e tags') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(kRow, 1, { at: voice.on(4, 'k tag') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(why, 1, { at: voice.on(4, 'content'), dur: 1.6, ease: ease.linear });

  // 5 · relay A gets it: same key → should be deleted; clients must check
  const l5 = voice.at(5);
  tl.tween(relayA, { ...A5 }, { at: l5 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(relayB, { ...B5 }, { at: l5 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(note, { x: A5.x, y: 322, k: 0.3 }, { at: l5 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(k5, { x: 700, y: 128, k: 0.5 }, { at: l5 - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(second, 1, { at: l5 + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(sameKey, 1, { at: voice.on(5, 'should delete') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(diffKey, 1, { at: voice.on(5, 'same key') + 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(clientsCheck, 1, { at: voice.on(5, 'Clients must check') - 0.05, dur: 0.6, ease: ease.enter });

  // 6 · A deletes the note, keeps the request; clients may hold copies
  const l6 = voice.at(6);
  tl.tween(l5Out, 1, { at: l6, dur: 0.6, ease: ease.move });
  tl.tween(deleteA, 1, { at: voice.on(6, 'delete the note') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(k5, { x: A5.x, y: 322, k: 0.36 }, { at: voice.on(6, 'keep') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(keep, 1, { at: voice.on(6, 'keep'), dur: 0.6, ease: ease.enter });
  tl.tween(clientCopy, 1, { at: voice.on(6, 'Clients may') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(handOver, 1, { at: voice.on(6, 'hold copies'), dur: 1.0, ease: ease.move });

  // 7 · B ignores deletion too; copies no request reaches; a request
  const l7 = voice.at(7);
  tl.tween(l6Out, 1, { at: l7 + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(bKeeps, 1, { at: voice.on(7, 'ignores') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(far, 1, { at: voice.on(7, 'Nothing'), dur: 1.4, ease: ease.move });
  tl.tween(everywhere, 1, { at: voice.on(7, 'every database') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(shot, 1, { at: voice.on(7, 'screenshot') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(request2, 1, { at: voice.on(7, 'request') - 0.05, dur: 0.5, ease: ease.enter });

  // 8 · the truth: expiration to fade, deletion for regrets, publishing permanent
  const l8 = voice.at(8);
  tl.tween(finale, 1, { at: l8 - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(note, { x: 640, y: 228, k: 1 }, { at: l8 - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(k5, { x: 1030, y: 250, k: 0.5 }, { at: l8 - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(relayA, { x: A5.x, op: 0 }, { at: l8 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(relayB, { x: B5.x, op: 0 }, { at: l8 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fade, 1, { at: voice.on(8, 'expiration') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(regrets, 1, { at: voice.on(8, 'regrets') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(published, 1, { at: voice.on(8, 'publishing') - 0.05, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, intro, note, relayA, relayB, copies, buttons, slot, slotOut, tag, stampTs, ring, ringIn, hourLabel,
    twoPulse, honors, dropA, notServed, should, mustX, shouldOut, noNip, serve, rules, request, reset, k5, k5kind, eRow,
    kRow, why, second, sameKey, diffKey, clientsCheck, l5Out, deleteA, keep, clientCopy, handOver, l6Out, bKeeps, far,
    everywhere, shot, request2, finale, fade, regrets, published,
  };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Swatch({ x, y, color, s = 1 }: { x: number; y: number; color: string; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle cx={-6} cy={0} r={7} fill={color} />
      <circle cx={-6} cy={0} r={2.5} fill="#1a1206" />
      <rect x={0} y={-2.5} width={14} height={5} rx={1.5} fill={color} />
      <rect x={9} y={1} width={3} height={5} fill={color} />
    </g>
  );
}

/** a small copy of a note: a paper card with a short title */
function Copy({ uid, x, y, op = 1, title = 'copy', swatch = AMBER, w = 150, h = 82 }: { uid: string; x: number; y: number; op?: number; title?: string; swatch?: string; w?: number; h?: number }) {
  if (op <= 0.004) return null;
  return (
    <Card uid={uid} x={x - w / 2} y={y - h / 2} w={w} h={h} opacity={op}>
      <text x={x - w / 2 + 14} y={y - h / 2 + 34} fontFamily={ui} fontWeight={800} fontSize={22} fill={INKD}>
        {title}
      </text>
      <rect x={x - w / 2 + 14} y={y - h / 2 + 50} width={w * 0.5} height={6} rx={3} fill="#9ca3af" />
      <Swatch x={x + w / 2 - 22} y={y + h / 2 - 16} color={swatch} />
    </Card>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (c) => s.get(c);
  const t = g(scene.life) * voice.duration;
  const intro = g(scene.intro);
  const N = g(scene.note);
  const RA = g(scene.relayA);
  const RB = g(scene.relayB);
  const copies = g(scene.copies);
  const buttons = g(scene.buttons) * (1 - g(scene.slotOut));
  const slot = g(scene.slot) * (1 - g(scene.slotOut));
  const tag = g(scene.tag);
  const stampTs = g(scene.stampTs);
  const ringU = g(scene.ring);
  const reset = g(scene.reset);
  const ringIn = g(scene.ringIn) * (1 - reset);
  const hourLabel = g(scene.hourLabel) * (1 - reset);
  const twoPulse = g(scene.twoPulse);
  const honors = g(scene.honors) * (1 - reset);
  const dropA = g(scene.dropA) * (1 - reset);
  const notServed = g(scene.notServed) * (1 - reset);
  const shouldOut = g(scene.shouldOut);
  const should = g(scene.should) * (1 - shouldOut);
  const mustX = g(scene.mustX);
  const noNip = g(scene.noNip) * (1 - reset);
  const serve = g(scene.serve);
  const rules = g(scene.rules) * (1 - reset);
  const request = g(scene.request) * (1 - reset);
  const K = g(scene.k5);
  const k5kind = g(scene.k5kind);
  const eRow = g(scene.eRow);
  const kRow = g(scene.kRow);
  const why = g(scene.why);
  const l5Out = g(scene.l5Out);
  const second = g(scene.second) * (1 - l5Out);
  const sameKey = g(scene.sameKey) * (1 - l5Out);
  const diffKey = g(scene.diffKey) * (1 - l5Out);
  const clientsCheck = g(scene.clientsCheck) * (1 - l5Out);
  const deleteA = g(scene.deleteA);
  const l6Out = g(scene.l6Out);
  const keep = g(scene.keep) * (1 - l6Out);
  const clientCopy = g(scene.clientCopy);
  const handOver = g(scene.handOver);
  const bKeeps = g(scene.bKeeps);
  const finale = g(scene.finale);
  const far = g(scene.far) * (1 - finale);
  const everywhere = g(scene.everywhere) * (1 - finale);
  const shot = g(scene.shot) * (1 - finale);
  const request2 = g(scene.request2) * (1 - finale);
  const fade = g(scene.fade);
  const regrets = g(scene.regrets);
  const published = g(scene.published);

  // the hero note
  const nw = NOTE_W * N.k;
  const nh = NOTE_H * N.k;
  const nx = N.x - nw / 2;
  const ny = N.y - nh / 2;
  const compact = N.k < 0.55;
  // the note leaves relay A when A deletes it (only in the deletion story)
  const noteOp = intro * (1 - clamp01(deleteA * 1.4) * (1 - finale));

  // copies in front of each door, during the expiration story
  const copyY = DOOR_B - DOOR_H * 0.42;
  const copyAop = copies * (1 - dropA) * (1 - clamp01((N.k < 0.9 ? 1 : 0) * reset));
  const copyBX = lerp(RB.x, RB.x - 200, smooth(serve) * (1 - reset));
  const copyBop = copies * (RB.op > 0.01 ? 1 : 0) * RB.op;

  // expiration ring around the hero note
  const pad = 16;
  const rw = nw + pad * 2;
  const rh = nh + pad * 2;
  const perim = 2 * (rw + rh);
  const left = 1 - ringU;
  const ringColor = left > 0.02 ? TEAL : '#64748b';

  // the deletion request card
  const kw = K5_W * K.k;
  const kh = K5_H * K.k;
  const kx = K.x - kw / 2;
  const ky = K.y - kh / 2;
  const kCompact = K.k < 0.7;
  const reasonText = '“posted the wrong link”';
  const typed = reasonText.slice(0, Math.round(why * reasonText.length));

  const sway = Math.sin(t * 1.1) * 0.03;

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />

      {/* the two relays */}
      <g opacity={intro}>
        {RA.op > 0.004 && (
          <g opacity={RA.op}>
            <Door uid={UID} x={RA.x} bottom={DOOR_B} h={DOOR_H} sign="relay A" swing={sway} open={0.1} glow={0.45 + 0.2 * bump(twoPulse)} />
          </g>
        )}
        {RB.op > 0.004 && (
          <g opacity={RB.op}>
            <Door uid={UID} x={RB.x} bottom={DOOR_B} h={DOOR_H} sign="relay B" swing={-sway} open={0.1 + 0.25 * bump(serve)} glow={0.45 + 0.2 * bump(twoPulse)} />
          </g>
        )}
      </g>

      {/* expiration story: copies in each relay */}
      {reset < 1 && (
        <g opacity={1 - reset}>
          <Copy uid={UID} x={A0.x} y={copyY} op={copyAop} />
          <Copy uid={UID} x={copyBX} y={copyY} op={copyBop} />
          {/* A honours it */}
          <Label x={A0.x} y={DOOR_B - DOOR_H - 50} text="honors expiration" size={26} color={GREEN} weight={700} opacity={honors} />
          {notServed > 0.004 && (
            <g opacity={notServed}>
              <rect x={A0.x - 76} y={copyY - 22} width={152} height={44} rx={10} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
              <Label x={A0.x} y={copyY + 9} text="not served" size={24} color={SOFT} weight={700} halo={false} />
            </g>
          )}
          {/* B never implemented it */}
          <Label x={B0.x} y={DOOR_B - DOOR_H - 50} text="no NIP-40" size={26} color={SOFT} weight={700} opacity={noNip} />
          <Label x={copyBX} y={copyY + 74} text="still served" size={26} color={SKY_LIT} weight={700} opacity={clamp01(serve * 2 - 0.6) * (1 - reset)} />
          <Stamp x={B0.x - 20} y={DOOR_B - DOOR_H - 146} text="within the rules" p={rules} size={26} color={GREEN} rot={-6} />
        </g>
      )}

      {/* the two ways, and the one word */}
      {buttons > 0.004 && (
        <g>
          {['expire', 'delete'].map((b, i) => {
            const u = clamp01(buttons * 2 - i * 0.8);
            const x = 640 + (i === 0 ? -110 : 110);
            return (
              <g key={b} opacity={u} transform={`translate(0,${(1 - smooth(u)) * 16})`}>
                <rect x={x - 82} y={370} width={164} height={52} rx={26} fill={i === 0 ? mix(TEAL, '#0b0f18', 0.8) : mix(ROSE, '#0b0f18', 0.8)} stroke={i === 0 ? TEAL : ROSE} strokeWidth={2.5} />
                <Label x={x} y={405} text={b} size={28} color={i === 0 ? '#99f6e4' : ROSE_LIT} weight={700} halo={false} />
              </g>
            );
          })}
        </g>
      )}
      {slot > 0.004 && (
        <g opacity={slot}>
          <rect x={560} y={440} width={160} height={50} rx={10} fill="none" stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 6" />
          <Label x={640} y={476} text="?" size={34} color={SOFT} weight={800} halo={false} />
        </g>
      )}

      {/* SHOULD, not MUST */}
      {should > 0.004 && (
        <g opacity={should}>
          <Label x={620} y={470} text="SHOULD" size={76} color="#ffffff" weight={900} anchor="end" />
          <Label x={652} y={462} text="MUST" size={50} color={DIM} weight={800} anchor="start" />
          <Strike x1={644} x2={800} y={444} p={mustX} color={NO} width={7} />
        </g>
      )}
      <Label x={590} y={462} text="a request, not a command" size={34} color={SOFT} weight={700} opacity={request} />

      {/* the expiration ring around the note */}
      {ringIn > 0.004 && (
        <g opacity={ringIn}>
          <rect x={N.x - rw / 2} y={N.y - rh / 2} width={rw} height={rh} rx={26} fill="none" stroke="#1e293b" strokeWidth={10} />
          <rect
            x={N.x - rw / 2}
            y={N.y - rh / 2}
            width={rw}
            height={rh}
            rx={26}
            fill="none"
            stroke={ringColor}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={`${Math.max(0.01, left) * perim} ${perim}`}
          />
          {left > 0.02 && <Glow uid={UID} x={N.x} y={N.y - rh / 2} r={40} tone="green" opacity={0.6} />}
          <Label x={N.x} y={N.y + rh / 2 + 40} text={left > 0.01 ? 'one hour after posting (an example)' : 'expired'} size={26} color={left > 0.01 ? '#99f6e4' : SOFT} weight={600} opacity={hourLabel} />
        </g>
      )}

      {/* the hero note */}
      {noteOp > 0.004 && (
        <g opacity={noteOp}>
          <Glow uid={UID} x={N.x} y={N.y} r={nw * 0.75} tone="white" opacity={0.6 * (compact ? 0.3 : 1)} />
          <Card uid={UID} x={nx} y={ny} w={nw} h={nh}>
            {compact ? (
              <g>
                <text x={nx + 14} y={ny + 32} fontFamily={ui} fontWeight={800} fontSize={22} fill={INKD}>
                  flash sale
                </text>
                <rect x={nx + 14} y={ny + 48} width={nw * 0.5} height={6} rx={3} fill="#9ca3af" />
                <Swatch x={nx + nw - 22} y={ny + nh - 16} color={AMBER} />
              </g>
            ) : (
              <g transform={`translate(${nx},${ny}) scale(${N.k})`}>
                <text x={28} y={48} fontFamily={mono} fontWeight={700} fontSize={27} fill="#64748b">
                  kind 1
                </text>
                <text x={28} y={110} fontFamily={ui} fontWeight={800} fontSize={33} fill={INKD}>
                  flash sale — one hour only
                </text>
                <Swatch x={NOTE_W - 36} y={36} color={AMBER} s={1.4} />
                {/* the expiration tag */}
                {tag > 0.004 && (
                  <g opacity={tag * (1 - reset)} transform={`translate(${(1 - smooth(tag)) * 60},${(1 - smooth(tag)) * 120})`}>
                    <rect x={24} y={146} width={452} height={48} rx={24} fill={mix(TEAL, '#ffffff', 0.78)} stroke={TEAL} strokeWidth={2.5} />
                    <text x={44} y={179} fontFamily={mono} fontWeight={700} fontSize={23} fill="#115e59">
                      {'["expiration", "'}
                      <tspan fill={INKD}>{'1700003600'.slice(0, Math.round(stampTs * 10))}</tspan>
                      {stampTs > 0.99 ? '"]' : ''}
                    </text>
                  </g>
                )}
              </g>
            )}
          </Card>
          {!compact && reset < 0.5 && <ExampleTag x={N.x + nw / 2} y={ny - 14} text="a made-up note" anchor="end" opacity={1 - reset * 2} />}
        </g>
      )}

      {/* the deletion request: kind 5 */}
      {K.x < 1300 && (
        <g>
          <Card uid={UID} x={kx} y={ky} w={kw} h={kh} tone="paper">
            {kCompact ? (
              <g>
                <text x={kx + 14} y={ky + 36} fontFamily={mono} fontWeight={800} fontSize={24} fill="#9f1239">
                  kind 5
                </text>
                <Swatch x={kx + kw - 22} y={ky + kh - 18} color={AMBER} />
              </g>
            ) : (
              <g transform={`translate(${kx},${ky}) scale(${K.k})`}>
                <text x={24} y={52} fontFamily={mono} fontWeight={700} fontSize={26} fill="#64748b">
                  kind
                </text>
                <text x={104} y={56} fontFamily={mono} fontWeight={900} fontSize={44} fill="#9f1239" opacity={k5kind} transform={`translate(104,40) scale(${lerp(1.6, 1, smooth(k5kind))}) translate(-104,-40)`}>
                  5
                </text>
                <Swatch x={K5_W - 36} y={36} color={AMBER} s={1.4} />
                {[
                  { y: 104, k: 'e', v: '→ the note’s id', u: eRow },
                  { y: 156, k: 'k', v: '1, a text note', u: kRow },
                ].map((r) =>
                  r.u > 0.004 ? (
                    <g key={r.k} opacity={clamp01(r.u * 1.5)} transform={`translate(${(1 - smooth(r.u)) * 30},0)`}>
                      <rect x={20} y={r.y - 28} width={K5_W - 40} height={42} rx={21} fill={mix(ROSE, '#ffffff', 0.8)} stroke={ROSE} strokeWidth={2} />
                      <text x={40} y={r.y} fontFamily={mono} fontWeight={800} fontSize={24} fill="#9f1239">
                        {r.k}
                        <tspan dx={14} fontFamily={ui} fontWeight={600} fill={INKD}>
                          {r.v}
                        </tspan>
                      </text>
                    </g>
                  ) : null,
                )}
                <text x={28} y={218} fontFamily={ui} fontStyle="italic" fontWeight={600} fontSize={26} fill={INKD}>
                  {typed}
                </text>
              </g>
            )}
          </Card>
          {!kCompact && <ExampleTag x={kx + kw} y={ky + kh + 32} text="kind 5 · an example" anchor="end" />}
          {/* the e tag points at the note */}
          {eRow > 0.004 && !kCompact && !compact && (
            <path
              d={`M ${kx + 22} ${ky + 104 * K.k - 8} C ${kx - 80} ${ky + 40}, ${nx + nw * 0.6} ${ny + nh + 60}, ${nx + nw * 0.55} ${ny + nh + 4}`}
              fill="none"
              stroke={ROSE}
              strokeWidth={3}
              strokeDasharray={`${eRow * 400} 400`}
              opacity={1 - finale}
            />
          )}
        </g>
      )}

      {/* relay A checks the key: same key → should be deleted; a second note with a different key */}
      {second > 0.004 && (
        <g opacity={second}>
          <Copy uid={UID} x={A5.x} y={432} title="gm" swatch={VIOLET} />
          {/* matching swatches */}
          <line x1={K.x} y1={K.y + 60} x2={A5.x + 60} y2={322} stroke={AMBER} strokeWidth={2.5} strokeDasharray="5 6" opacity={sameKey} />
          <Label x={A5.x + 100} y={330} text="same key → should be deleted" size={26} color={SOFT} anchor="start" weight={700} opacity={sameKey} />
          <Label x={A5.x + 100} y={440} text="different key → not the relay's call" size={26} color={SOFT} anchor="start" weight={700} opacity={diffKey} />
        </g>
      )}
      {/* clients check too */}
      {clientsCheck > 0.004 && (
        <g opacity={clientsCheck}>
          <ellipse cx={120} cy={330} rx={26} ry={15} fill="none" stroke={SKY_LIT} strokeWidth={3} />
          <circle cx={120} cy={330} r={7} fill={SKY_LIT} />
          <Label x={120} y={270} text="clients" size={24} color={SKY_LIT} weight={700} />
          <Label x={120} y={296} text="check too" size={24} color={SKY_LIT} weight={700} />
        </g>
      )}

      {/* A keeps the request; the client holds its own copy */}
      {keep > 0.004 && <Label x={A5.x + 100} y={330} text="request: kept, indefinitely" size={26} color={ROSE_LIT} anchor="start" weight={700} opacity={keep} />}
      {deleteA > 0.004 && deleteA < 1 && (
        <Copy uid={UID} x={A5.x} y={322 + smooth(deleteA) * 90} op={1 - deleteA} title="flash sale" />
      )}
      <Label x={A5.x + 100} y={290} text="note: should be deleted" size={26} color={SOFT} anchor="start" weight={700} opacity={clamp01(deleteA * 2) * (1 - l6Out)} />

      {/* the client, its own copy (hidden once it learns of the request) */}
      <g opacity={intro * (RA.x > 300 ? clamp01((RA.x - 300) / 60) : 0) * (1 - finale)}>
        <Client uid={UID} x={120} y={440 + Math.sin(t * 1.2) * 2} />
      </g>
      {clientCopy > 0.004 && (
        <g opacity={clientCopy * (1 - finale)}>
          <Copy uid={UID} x={130} y={330} w={130} />
          {handOver > 0.004 && (
            <g>
              {handOver < 1 && <rect x={lerp(A5.x - 40, 120, smooth(handOver))} y={lerp(300, 290, smooth(handOver))} width={44} height={30} rx={5} fill="#fff1f2" stroke={ROSE} strokeWidth={2} />}
              <g opacity={clamp01(handOver * 2 - 1)}>
                <rect x={62} y={286} width={136} height={88} rx={12} fill="#0b0f18" opacity={0.55} />
                <ellipse cx={234} cy={330} rx={22} ry={12} fill="none" stroke={SOFT} strokeWidth={3} />
                <line x1={214} y1={346} x2={254} y2={314} stroke={SOFT} strokeWidth={3} />
              </g>
            </g>
          )}
          <Label x={130} y={248} text="still holds" size={24} color={SKY_LIT} weight={700} opacity={clamp01(clientCopy * 2) * (1 - l6Out)} />
          <Label x={130} y={274} text="a copy" size={24} color={SKY_LIT} weight={700} opacity={clamp01(clientCopy * 2) * (1 - l6Out)} />
        </g>
      )}

      {/* relay B: the note and an unheeded request */}
      {RB.op > 0.004 && RB.x < 1100 && (
        <g opacity={RB.op * clamp01((1100 - RB.x) / 10)}>
          <Copy uid={UID} x={B5.x} y={330} />
          {bKeeps > 0.004 && (
            <g opacity={bKeeps}>
              <g transform={`translate(${B5.x - 64},${380 + (1 - smooth(bKeeps)) * -40}) rotate(-8)`}>
                <rect x={0} y={0} width={96} height={56} rx={8} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2} opacity={0.9} />
                <text x={12} y={34} fontFamily={mono} fontWeight={800} fontSize={20} fill="#64748b">
                  kind 5
                </text>
              </g>
              <Cross x={B5.x - 16} y={406} s={20} p={clamp01(bKeeps * 2 - 0.8)} color={NO} width={5} />
              <Label x={B5.x} y={DOOR_B - DOOR_H - 50} text="relay B keeps it" size={26} color={SOFT} weight={700} />
            </g>
          )}
        </g>
      )}

      {/* copies out of every request's reach */}
      {far > 0.004 && (
        <g>
          {FAR.map((f, i) => {
            const u = clamp01(far * 2.2 - i * 0.35);
            if (u <= 0.004) return null;
            const isPhone = f.kind === 'phone';
            const pu = isPhone ? shot : u;
            return (
              <g key={i} opacity={pu} transform={`translate(${f.x},${f.y + (1 - smooth(pu)) * 20})`}>
                {isPhone ? (
                  <g>
                    <rect x={-42} y={-70} width={84} height={140} rx={14} fill="#111827" stroke="#cbd5e1" strokeWidth={3} />
                    <rect x={-32} y={-52} width={64} height={46} rx={5} fill="#f4f4f5" />
                    <rect x={-26} y={-42} width={44} height={5} rx={2} fill="#475569" />
                    <rect x={-26} y={-32} width={30} height={5} rx={2} fill="#475569" />
                    <Label x={0} y={98} text="a screenshot" size={24} color={SOFT} weight={700} />
                  </g>
                ) : (
                  <g>
                    <Door uid={UID} x={0} bottom={40} h={90} glow={0.15} dim={0.3} />
                    <rect x={-20} y={8} width={40} height={26} rx={4} fill="#f4f4f5" />
                  </g>
                )}
              </g>
            );
          })}
          {/* the request's reach stops short */}
          {[0, 1, 2, 3].map((i) => {
            const f = FAR[i];
            const sx = A5.x + 60;
            const sy = 322;
            const reach = 0.55 * clamp01(far * 2 - i * 0.2);
            return <line key={i} x1={sx} y1={sy} x2={lerp(sx, f.x, reach)} y2={lerp(sy, f.y, reach)} stroke={ROSE} strokeWidth={2.5} strokeDasharray="4 7" opacity={0.7 * (1 - finale)} />;
          })}
          <Label x={740} y={272} text="can't delete everywhere" size={30} color={SOFT} weight={700} opacity={everywhere} />
          <Label x={A5.x} y={DOOR_B - DOOR_H - 50} text="a request" size={30} color={ROSE_LIT} weight={800} opacity={request2} />
        </g>
      )}

      {/* the last frame: fade, regrets, published */}
      {finale > 0.004 && (
        <g>
          {/* a scatter of copies behind */}
          {[
            [110, 120],
            [340, 470],
            [1120, 470],
            [960, 96],
            [1170, 130],
            [110, 470],
          ].map(([x, y], i) => (
            <g key={i} opacity={clamp01(finale * 2 - i * 0.2) * 0.85}>
              <rect x={x - 32} y={y - 20} width={64} height={40} rx={6} fill="#cbd5e1" />
              <rect x={x - 22} y={y - 8} width={36} height={5} rx={2} fill="#64748b" />
            </g>
          ))}
          <g opacity={fade}>
            <circle cx={230} cy={250} r={62} fill="none" stroke="#1e293b" strokeWidth={10} />
            <circle
              cx={230}
              cy={250}
              r={62}
              fill="none"
              stroke={TEAL}
              strokeWidth={10}
              strokeLinecap="round"
              strokeDasharray={`${(0.35 + 0.15 * Math.sin(t * 0.8)) * 2 * Math.PI * 62} 999`}
              transform="rotate(-90,230,250)"
              opacity={0.85}
            />
            <Label x={230} y={350} text="expiration:" size={26} color="#99f6e4" weight={700} />
            <Label x={230} y={380} text="meant to fade" size={26} color="#99f6e4" weight={700} />
          </g>
          <g opacity={regrets}>
            <Label x={1030} y={350} text="deletion request:" size={26} color={ROSE_LIT} weight={700} />
            <Label x={1030} y={380} text="regrets" size={26} color={ROSE_LIT} weight={700} />
          </g>
          <Stamp x={640} y={N.y + 66} text="published" p={published} size={40} color={GREEN} rot={-6} />
          <Label x={640} y={420} text="publishing is the permanent act" size={34} color={SOFT} weight={700} opacity={published} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
