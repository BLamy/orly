// From Reset to Radio, chapter 4: a five-floor shaft, built by events, ridden down by one packet and up by a reply.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, colors, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { BLUE, Capsule, CRIMSON, EventToken, F, FlashIcon, GREY, LANE, LANE_EDGE, Label, QuestionTag, RIGHT, RailsIcon, SliverIcon, TASK, TubeIcon, clamp, lerp, smooth } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'esp32-reset-to-radio-4';

// ---- The shaft ----
const SX0 = 346;
const SX1 = 796;
const FLOOR_H = 80;
const FLOOR_GAP = 6;
const TOP = 70;
const FLOORS = ['your app', 'lwIP', 'esp-netif', 'Wi-Fi driver', 'radio'];
const floorY = (i: number) => TOP + i * (FLOOR_H + FLOOR_GAP);
const floorMid = (i: number) => floorY(i) + FLOOR_H / 2;
const between = (i: number) => floorY(i + 1) - FLOOR_GAP / 2; // boundary under floor i
const CAP_X = 686;

// Right column: the event loop.
const BOX = { x0: 830, y0: 92, x1: 1230, y1: 290 };
const BOX_SMALL = { x0: 830, y0: 92, x1: 1040, y1: 144 };
const TUBE = { x0: 850, x1: 1090, y: 176, h: 38 };
const LOOP_TASK = { x0: 1106, x1: 1218, y: 176 };
const HANDLER_Y = 258;
const AP = { x: 1150, y: 440 };

const T = {
  building: voice.on(0, 'building'),
  eventLoop: voice.on(0, 'event'),
  station: voice.on(0, 'station'),
  driver: voice.on(0, 'radio'),
  starting: voice.on(1, 'starting'),
  posts: voice.on(1, 'posts'),
  queue1: voice.on(1, 'queue'),
  loopTask: voice.on(1, 'dedicated'),
  removes: voice.on(1, 'removes'),
  calls: voice.on(1, 'calls'),
  connected: voice.on(2, 'station-connected'),
  up: voice.on(2, 'brings'),
  upWord: voice.on(2, 'up'),
  address: voice.on(2, 'address'),
  gotIp: voice.on(3, 'got-address'),
  boundary: voice.on(3, 'boundary'),
  association: voice.on(3, 'radio'),
  usable: voice.on(3, 'usable'),
  packet: voice.on(4, 'one outgoing'),
  stack: voice.on(4, 'network'),
  pbuf: voice.on(4, 'packet buffer'),
  lowers: voice.on(4, 'lowers'),
  calls5: voice.on(5, 'calls'),
  wrap: voice.on(5, 'transmit'),
  hands: voice.on(5, 'hands'),
  driver5: voice.on(5, 'wi-fi'),
  received: voice.on(6, 'received'),
  climbs: voice.on(6, 'climbs'),
  callback: voice.on(6, 'driver'),
  enters: voice.on(6, 'enters'),
  feeds: voice.on(6, 'feeds'),
  input: voice.on(6, 'stack'),
  that: voice.on(7, 'packet'),
  flash: voice.on(7, 'verified'),
  tasks: voice.on(7, 'scheduled'),
  irq: voice.on(7, 'short'),
  events: voice.on(7, 'queued'),
  layered: voice.on(7, 'layered'),
};

const TOKENS = [
  { name: 'WIFI_EVENT_STA_START', from: 3, post: T.posts - 0.1, inTube: T.queue1, take: T.removes, call: T.calls },
  { name: 'WIFI_EVENT_STA_CONNECTED', from: 3, post: T.connected - 0.2, inTube: T.connected + 0.5, take: T.connected + 1.1, call: T.up - 0.1 },
  { name: 'IP_EVENT_STA_GOT_IP', from: 2, post: T.gotIp - 0.5, inTube: T.gotIp + 0.2, take: T.gotIp + 0.8, call: T.boundary - 0.2 },
];

const RECAP = [
  { label: 'verified flash', at: T.flash, Icon: FlashIcon },
  { label: 'scheduled tasks', at: T.tasks, Icon: RailsIcon },
  { label: 'short interrupts', at: T.irq, Icon: SliverIcon },
  { label: 'queued events', at: T.events, Icon: TubeIcon },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);

  const frame = ch('frame');
  const rise = ch('rise');
  const lit = FLOORS.map((_, i) => ch(`lit${i}`));
  const loopBox = ch('loopBox');
  const grow = ch('grow');
  const staTag = ch('staTag');
  const drvTag = ch('drvTag');
  const tok = TOKENS.map((_, i) => ch(`tok${i}`)); // 0 posted → 1 in tube → 2 at loop task → 3 handled
  const handler = ch('handler');
  const upTag = ch('upTag');
  const dhcp = ch('dhcp');
  const divider = ch('divider');
  const dividerOk = ch('dividerOk');
  const below = ch('below');
  const above = ch('above');
  const green = ch('green');
  const greenY = tl.channel('greenY', floorMid(0) - 60);
  const pbuf = ch('pbuf');
  const pbufLbl = ch('pbufLbl');
  const lowLbl = ch('lowLbl');
  const wrapLbl = ch('wrapLbl');
  const toDriver = ch('toDriver');
  const waves = ch('waves');
  const blue = ch('blue');
  const blueY = tl.channel('blueY', floorMid(4));
  const recvLbl = ch('recvLbl');
  const cbLbl = ch('cbLbl');
  const inLbl = ch('inLbl');
  const shift = ch('shift');
  const recap = RECAP.map((_, i) => ch(`recap${i}`));
  const glow = ch('glow');
  const finale = ch('finale');

  // 0. Building the stack.
  tl.tween(frame, 1, { at: 0, dur: 0.45, ease: ease.enter });
  tl.tween(rise, 1, { at: T.building - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(loopBox, 1, { at: T.eventLoop - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lit[2], 0.6, { at: T.station - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(staTag, 1, { at: T.station - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lit[3], 1, { at: T.driver - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(drvTag, 1, { at: T.driver - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(staTag, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });
  tl.tween(drvTag, 0, { at: voice.at(1), dur: 0.4, ease: ease.move });

  // 1–3. Events through the queue.
  tl.tween(grow, 1, { at: T.starting, dur: 0.9, ease: ease.move });
  TOKENS.forEach((k, i) => {
    tl.tween(tok[i], 1, { at: k.post, dur: k.inTube - k.post, ease: ease.move });
    tl.tween(tok[i], 2, { at: k.inTube, dur: k.take - k.inTube, ease: ease.linear });
    tl.tween(tok[i], 3, { at: k.call, dur: 0.5, ease: ease.move });
  });
  tl.tween(handler, 1, { at: T.calls - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(lit[2], 1, { at: T.upWord - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(upTag, 1, { at: T.upWord - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(dhcp, 1, { at: T.address - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(upTag, 0, { at: voice.at(3), dur: 0.4, ease: ease.move });
  tl.tween(dhcp, 0, { at: voice.at(3) + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(divider, 1, { at: T.boundary - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(below, 1, { at: T.association - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(above, 1, { at: T.usable - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dividerOk, 1, { at: T.usable - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(lit[1], 1, { at: T.usable, dur: 0.6, ease: ease.move });
  tl.tween(lit[0], 1, { at: T.usable + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(grow, 2, { at: voice.at(4) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(below, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(above, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(divider, 0, { at: voice.at(4) - 0.2, dur: 0.4, ease: ease.move });

  // 4. One outgoing packet.
  tl.tween(green, 1, { at: T.packet - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(greenY, floorMid(0), { at: T.packet - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(greenY, floorMid(1), { at: T.stack - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(pbuf, 1, { at: T.pbuf - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(pbufLbl, 1, { at: T.pbuf - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pbufLbl, 0, { at: T.lowers + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(greenY, between(1), { at: T.lowers - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lowLbl, 1, { at: T.lowers + 0.3, dur: 0.5, ease: ease.enter });

  // 5. Through esp-netif into the driver.
  tl.tween(wrapLbl, 1, { at: T.wrap - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lowLbl, 0.35, { at: T.wrap, dur: 0.4, ease: ease.move });
  tl.tween(greenY, floorMid(2), { at: T.wrap + 0.6, dur: 0.9, ease: ease.move });
  tl.tween(greenY, floorMid(3), { at: T.hands - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(toDriver, 1, { at: T.driver5, dur: 0.5, ease: ease.enter });
  tl.tween(lowLbl, 0, { at: voice.end(5) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(wrapLbl, 0, { at: voice.end(5) + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(toDriver, 0, { at: voice.end(5) + 0.2, dur: 0.4, ease: ease.move });
  // the packet leaves by radio
  tl.tween(greenY, floorMid(4), { at: voice.end(5) + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(lit[4], 1, { at: voice.end(5) + 0.5, dur: 0.4, ease: ease.move });
  tl.tween(waves, 1, { at: voice.end(5) + 0.6, dur: 1.4, ease: ease.linear });
  tl.tween(green, 0, { at: voice.end(5) + 0.7, dur: 0.4, ease: ease.move });
  tl.set(pbuf, 0, voice.end(5) + 1.2);

  // 6. A received frame climbs back.
  tl.tween(blue, 1, { at: T.received - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(recvLbl, 1, { at: T.received - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(blueY, floorMid(3), { at: T.climbs - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(cbLbl, 1, { at: T.callback - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(blueY, floorMid(2), { at: T.enters - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(blueY, floorMid(1), { at: T.feeds - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(inLbl, 1, { at: T.input - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(recvLbl, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(cbLbl, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(inLbl, 0, { at: voice.end(6) + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(blueY, floorMid(0), { at: voice.end(6) + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(blue, 0, { at: voice.end(6) + 0.7, dur: 0.5, ease: ease.move });

  // 7. Everything we built.
  tl.tween(shift, 1, { at: voice.at(7) - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(green, 1, { at: T.that - 0.1, dur: 0.6, ease: ease.enter });
  tl.set(greenY, floorMid(2), T.that - 0.2);
  RECAP.forEach((r, i) => tl.tween(recap[i], 1, { at: r.at - 0.1, dur: 0.6, ease: ease.pop }));
  tl.tween(glow, 1, { at: T.layered - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(finale, 1, { at: T.layered + 0.4, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, frame, rise, lit, loopBox, grow, staTag, drvTag, tok, handler, upTag, dhcp, divider, dividerOk, below, above,
    green, greenY, pbuf, pbufLbl, lowLbl, wrapLbl, toDriver, waves, blue, blueY, recvLbl, cbLbl, inLbl, shift, recap, glow, finale,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const n = (c: { key: string }) => s.get(c as never) as number;
  const life = n(scene.life);
  const frame = n(scene.frame);
  const rise = n(scene.rise);
  const glow = n(scene.glow);
  const shiftX = smooth(n(scene.shift)) * 140;
  const grow = n(scene.grow);
  const growU = Math.min(1, grow);
  const boxOut = grow > 1 ? 2 - grow : 1;
  const box = {
    x0: BOX.x0,
    y0: BOX.y0,
    x1: lerp(BOX_SMALL.x1, BOX.x1, smooth(growU)),
    y1: lerp(BOX_SMALL.y1, BOX.y1, smooth(growU)),
  };
  const boxOn = n(scene.loopBox) * boxOut;

  // Where a token is: from its floor's wall, up into the tube, along it, into the loop task.
  const tokenAt = (k: (typeof TOKENS)[number], u: number) => {
    const wall = { x: SX1 + 12, y: floorMid(k.from) };
    const entry = { x: TUBE.x0 + 22, y: TUBE.y };
    const end = { x: TUBE.x1 - 18, y: TUBE.y };
    const task = { x: (LOOP_TASK.x0 + LOOP_TASK.x1) / 2, y: LOOP_TASK.y };
    if (u <= 1) {
      const e = smooth(u);
      return { x: lerp(wall.x, entry.x, e), y: lerp(wall.y, entry.y, e) - Math.sin(e * Math.PI) * 20 };
    }
    if (u <= 2) return { x: lerp(entry.x, end.x, u - 1), y: entry.y };
    return { x: lerp(end.x, task.x, smooth(u - 2)), y: TUBE.y };
  };

  const greenOn = n(scene.green);
  const blueOn = n(scene.blue);

  return (
    <Camera {...(s.get(scene.cam) as CameraState)}>
      <defs>
        <linearGradient id={`${ID}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b3550" />
          <stop offset="1" stopColor="#141a2a" />
        </linearGradient>
        <linearGradient id={`${ID}-lit`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a1a2b" />
          <stop offset="1" stopColor="#24101a" />
        </linearGradient>
        <linearGradient id={`${ID}-dark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2435" />
          <stop offset="1" stopColor="#121725" />
        </linearGradient>
        <radialGradient id={`${ID}-glow`}>
          <stop offset="0" stopColor={CRIMSON} stopOpacity="0.4" />
          <stop offset="1" stopColor={CRIMSON} stopOpacity="0" />
        </radialGradient>
      </defs>

      <QuestionTag opacity={frame} />

      {/* ---- The shaft ---- */}
      <g transform={`translate(${shiftX} 0)`}>
        {glow > 0 && <ellipse cx={(SX0 + SX1) / 2} cy={(TOP + floorY(4) + FLOOR_H) / 2} rx={330} ry={290} fill={`url(#${ID}-glow)`} opacity={glow * (0.8 + 0.2 * Math.sin(life * 2))} />}
        <g opacity={frame}>
          <rect x={SX0 - 14} y={TOP - 18} width={14} height={floorY(4) + FLOOR_H - TOP + 36} rx={5} fill={`url(#${ID}-wall)`} />
          <rect x={SX1} y={TOP - 18} width={14} height={floorY(4) + FLOOR_H - TOP + 36} rx={5} fill={`url(#${ID}-wall)`} />
          <line x1={CAP_X} y1={TOP - 18} x2={CAP_X} y2={floorY(4) + FLOOR_H + 18} stroke="#3a4560" strokeWidth={3} />
          {/* light running along the cable */}
          {Array.from({ length: 4 }, (_, i) => {
            const y = TOP - 18 + ((life * 70 + i * 110) % 440);
            return <circle key={i} cx={CAP_X} cy={y} r={3} fill="#ffd1dc" opacity={0.5} />;
          })}
        </g>
        {FLOORS.map((name, i) => {
          const u = clamp(rise * 5 - (4 - i) * 0.8);
          if (u <= 0) return null;
          const l = Math.max(n(scene.lit[i]), glow);
          const y = floorY(i) + (1 - smooth(u)) * 40;
          return (
            <g key={name} opacity={smooth(u)}>
              <rect x={SX0} y={y} width={SX1 - SX0} height={FLOOR_H} rx={8} fill={`url(#${ID}-dark)`} />
              <rect x={SX0} y={y} width={SX1 - SX0} height={FLOOR_H} rx={8} fill={`url(#${ID}-lit)`} opacity={l} />
              <rect x={SX0} y={y} width={SX1 - SX0} height={FLOOR_H} rx={8} fill="none" stroke={l > 0.05 ? CRIMSON : LANE_EDGE} strokeOpacity={0.35 + 0.65 * l} strokeWidth={2} />
              <line x1={SX0 + 8} y1={y + 2} x2={SX1 - 8} y2={y + 2} stroke="#ffffff" strokeOpacity={0.06 + 0.12 * l} strokeWidth={2} />
              <Label x={SX0 + 22} y={y + FLOOR_H / 2} anchor="start" size={28} weight={700} color={l > 0.3 ? colors.TEXT : colors.MUTED} halo={false}>
                {name}
              </Label>
            </g>
          );
        })}

        {/* radio waves */}
        {n(scene.waves) > 0 && n(scene.waves) < 1 &&
          [0, 1, 2].map((i) => {
            const w = clamp(n(scene.waves) * 1.6 - i * 0.3);
            if (w <= 0 || w >= 1) return null;
            return <path key={i} d={`M${SX1 + 30 + w * 140} ${floorMid(4) - 30 - w * 30} Q ${SX1 + 50 + w * 170} ${floorMid(4)} ${SX1 + 30 + w * 140} ${floorMid(4) + 30 + w * 30}`} fill="none" stroke={RIGHT} strokeWidth={4} opacity={1 - w} />;
          })}

        {/* divider: radio association below, usable networking above */}
        {n(scene.divider) > 0.001 && (() => {
          const d = n(scene.divider);
          const ok = n(scene.dividerOk);
          const y = between(1);
          const c = ok > 0.5 ? RIGHT : GREY;
          return (
            <g>
              <line x1={SX0 - 30} y1={y} x2={lerp(SX0 - 30, SX1 + 30, d)} y2={y} stroke={c} strokeWidth={5} strokeLinecap="round" />
              <Label x={SX0 - 30} y={y - 28} anchor="end" size={24} color={RIGHT} opacity={n(scene.above)}>
                ↑ usable networking
              </Label>
              <Label x={SX0 - 30} y={y + 28} anchor="end" size={24} color={colors.MUTED} opacity={n(scene.below)}>
                ↓ joined Wi-Fi network
              </Label>
            </g>
          );
        })()}

        {/* the outgoing packet */}
        {greenOn > 0.001 && (() => {
          const y = n(scene.greenY);
          const pb = n(scene.pbuf);
          return (
            <g opacity={greenOn}>
              {pb > 0.001 && (
                <g opacity={Math.min(1, pb)}>
                  <rect x={CAP_X - 92} y={y - 34} width={184} height={68} rx={12} fill="none" stroke="#e2e8f0" strokeWidth={2.5} strokeDasharray="7 5" />
                  <Label x={CAP_X - 84} y={y - 34} anchor="start" size={20} color="#e2e8f0">
                    pbuf
                  </Label>
                </g>
              )}
              <Capsule x={CAP_X} y={y + Math.sin(life * 3) * 2} w={130} h={44} color={RIGHT}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <rect key={i} x={-46 + i * 19} y={-8} width={14} height={16} rx={3} fill="#04140d" opacity={0.55} />
                ))}
              </Capsule>
            </g>
          );
        })()}

        {/* the received frame */}
        {blueOn > 0.001 && <Capsule x={CAP_X} y={n(scene.blueY) + Math.sin(life * 3) * 2} w={130} h={44} color={BLUE} opacity={blueOn} />}
      </g>

      {/* ---- Right column: the event loop ---- */}
      {boxOn > 0.001 && (
        <g opacity={boxOn}>
          <rect x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} rx={14} fill="#141a28" stroke={colors.WARM} strokeOpacity={0.7} strokeWidth={2} />
          <Label x={box.x0 + 18} y={box.y0 + 26} anchor="start" size={26} weight={700} color={colors.WARM} halo={false}>
            event loop
          </Label>
          {growU > 0.6 && (
            <g opacity={clamp((growU - 0.6) * 2.5)}>
              <rect x={TUBE.x0} y={TUBE.y - TUBE.h / 2} width={TUBE.x1 - TUBE.x0} height={TUBE.h} rx={TUBE.h / 2} fill={LANE} stroke={LANE_EDGE} strokeWidth={2} />
              <Label x={(TUBE.x0 + TUBE.x1) / 2} y={TUBE.y} size={22} color={colors.MUTED} weight={600} halo={false}>
                event queue
              </Label>
              <rect x={LOOP_TASK.x0} y={LOOP_TASK.y - 24} width={LOOP_TASK.x1 - LOOP_TASK.x0} height={48} rx={10} fill={TASK.loop} />
              <text x={(LOOP_TASK.x0 + LOOP_TASK.x1) / 2} y={LOOP_TASK.y - 9} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={20} fill="#1c1404">
                loop
              </text>
              <text x={(LOOP_TASK.x0 + LOOP_TASK.x1) / 2} y={LOOP_TASK.y + 11} textAnchor="middle" dominantBaseline="central" fontFamily={F.ui} fontWeight={700} fontSize={20} fill="#1c1404">
                task
              </text>
            </g>
          )}
          {/* handler registered earlier */}
          {n(scene.handler) > 0.001 && (() => {
            const active = TOKENS.some((k, i) => {
              const u = n(scene.tok[i]);
              return u > 2.5 && u < 3;
            });
            return (
              <g opacity={Math.min(1, n(scene.handler))}>
                <line x1={(LOOP_TASK.x0 + LOOP_TASK.x1) / 2} y1={LOOP_TASK.y + 24} x2={(LOOP_TASK.x0 + LOOP_TASK.x1) / 2} y2={HANDLER_Y - 18} stroke={colors.WARM} strokeWidth={2.5} />
                <rect x={916} y={HANDLER_Y - 18} width={302} height={36} rx={9} fill={active ? '#3a2a0a' : '#202838'} stroke={colors.WARM} strokeWidth={active ? 3 : 1.5} />
                <Label x={1067} y={HANDLER_Y} size={22} color={colors.TEXT} halo={false}>
                  handler registered earlier
                </Label>
              </g>
            );
          })()}
          {/* tokens */}
          {TOKENS.map((k, i) => {
            const u = n(scene.tok[i]);
            if (u <= 0.001 || u >= 3) return null;
            const p = tokenAt(k, u);
            const fade = u > 2.6 ? clamp((3 - u) / 0.4) : 1;
            return (
              <g key={k.name} opacity={fade}>
                <EventToken x={p.x} y={p.y} r={12} />
              </g>
            );
          })}
        </g>
      )}
      {/* token names, kept until the next one replaces them */}
      {TOKENS.map((k, i) => {
        const u = n(scene.tok[i]);
        const next = i < TOKENS.length - 1 ? n(scene.tok[i + 1]) : 0;
        const op = clamp(u * 3) * (1 - clamp(next * 3)) * boxOn;
        if (op <= 0.001) return null;
        return (
          <Label key={k.name} x={BOX.x0 + 20} y={TUBE.y + 40} anchor="start" size={22} mono color={colors.WARM} opacity={op}>
            {k.name}
          </Label>
        );
      })}

      {/* L0 tags */}
      <g transform={`translate(${shiftX} 0)`}>
        <Label x={SX1 + 30} y={floorMid(2) - 12} anchor="start" size={26} color="#ffc2cf" opacity={n(scene.staTag)}>
          station interface
        </Label>
        <Label x={SX1 + 30} y={floorMid(2) + 18} anchor="start" size={22} color={colors.MUTED} weight={500} opacity={n(scene.staTag)}>
          station = a Wi-Fi client
        </Label>
        <Label x={SX1 + 30} y={floorMid(3)} anchor="start" size={26} color="#ffc2cf" opacity={n(scene.drvTag)}>
          radio driver
        </Label>
        <Label x={SX1 + 30} y={floorMid(2) + 50} anchor="start" size={24} color={RIGHT} opacity={n(scene.upTag)}>
          interface up
        </Label>
      </g>

      {/* DHCP with the access point */}
      {n(scene.dhcp) > 0.001 && (() => {
        const d = n(scene.dhcp);
        const a = { x: SX1 + 20, y: floorMid(2) + 20 };
        const b = { x: AP.x - 30, y: AP.y - 10 };
        const ph = (life * 0.9) % 2;
        const u = ph < 1 ? ph : 2 - ph;
        const px = lerp(a.x, b.x, u);
        const py = lerp(a.y, b.y, u) - Math.sin(u * Math.PI) * 50;
        return (
          <g opacity={d}>
            <path d={`M${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 100} ${b.x} ${b.y}`} fill="none" stroke={GREY} strokeWidth={2} strokeDasharray="6 7" />
            <circle cx={px} cy={py} r={7} fill="#e2e8f0" />
            <g transform={`translate(${AP.x} ${AP.y})`}>
              <rect x={-24} y={6} width={48} height={22} rx={5} fill="#2a3245" stroke={GREY} strokeWidth={2} />
              <line x1={0} y1={6} x2={0} y2={-18} stroke={GREY} strokeWidth={3} />
              <path d="M-14 -24 Q0 -36 14 -24 M-22 -30 Q0 -48 22 -30" fill="none" stroke={GREY} strokeWidth={2.5} />
            </g>
            <Label x={AP.x} y={AP.y + 52} size={22} color={colors.MUTED}>
              access point
            </Label>
            <Label x={BOX.x0 + 20} y={366} anchor="start" size={24} color={colors.TEXT}>
              DHCP: asking for an address
            </Label>
          </g>
        );
      })()}

      {/* Call labels beside the shaft */}
      <g transform={`translate(${shiftX} 0)`}>
        <Label x={SX1 + 30} y={floorMid(1)} anchor="start" size={26} color="#e2e8f0" opacity={n(scene.pbufLbl)}>
          pbuf: the packet's bytes
        </Label>
        <Label x={SX1 + 30} y={between(1)} anchor="start" size={24} mono color={RIGHT} opacity={n(scene.lowLbl)}>
          low_level_output()
        </Label>
        <Label x={SX1 + 30} y={floorMid(2)} anchor="start" size={24} mono color={RIGHT} opacity={n(scene.wrapLbl)}>
          esp_netif_transmit_wrap()
        </Label>
        <Label x={SX1 + 30} y={floorMid(3)} anchor="start" size={26} color={RIGHT} opacity={n(scene.toDriver)}>
          bytes → Wi-Fi driver
        </Label>
        {n(scene.toDriver) > 0.001 && (
          <path d={`M${CAP_X} ${floorMid(3) + 26} L${CAP_X} ${floorMid(4) - 16}`} stroke={RIGHT} strokeWidth={3} strokeDasharray="5 6" opacity={0.6 * n(scene.toDriver)} />
        )}
        <Label x={SX1 + 30} y={floorMid(4)} anchor="start" size={26} color={BLUE} opacity={n(scene.recvLbl)}>
          received frame
        </Label>
        <Label x={SX1 + 30} y={between(2)} anchor="start" size={24} mono color={BLUE} opacity={n(scene.cbLbl)}>
          wlanif_input()
        </Label>
        <Label x={SX1 + 30} y={between(1)} anchor="start" size={24} mono color={BLUE} opacity={n(scene.inLbl)}>
          {'netif->input()'}
        </Label>
      </g>

      {/* ---- Recap: what the packet rides on ---- */}
      {RECAP.map((r, i) => {
        const u = n(scene.recap[i]);
        if (u <= 0.001) return null;
        const y = 132 + i * 92;
        const Icon = r.Icon;
        return (
          <g key={r.label} opacity={Math.min(1, u)}>
            <g transform={`translate(${110} ${y}) scale(${lerp(0.6, 1, Math.min(1, u))}) translate(-110 ${-y})`}>
              <Icon x={110} y={y} s={0.9} />
            </g>
            <Label x={180} y={y} anchor="start" size={26}>
              {r.label}
            </Label>
          </g>
        );
      })}
      <g opacity={n(scene.finale)}>
        <Label x={1086} y={250} size={42} weight={800}>
          From reset
        </Label>
        <Label x={1086} y={304} size={42} weight={800} color={CRIMSON}>
          to radio
        </Label>
      </g>
    </Camera>
  );
}
export const vizScene = () => scene;
