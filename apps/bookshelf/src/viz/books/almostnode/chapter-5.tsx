// almostnode, chapter 5: the doorman. The service worker is a big amber gate in the middle of the stage, the preview
// iframe on its left, the bridge on its right, a thick message pipe between gate and bridge. Requests are checked,
// relayed, bounced and stamped; then the browser stops the gate, the pipe snaps, an alarm brings it back, and a time
// axis shows the heartbeat and the two waits. It ends on the four layers with one request running through them.
import { ease, Timeline, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  BridgeMap,
  CastDefs,
  Check,
  Chip,
  Cloud,
  Cross,
  DIM,
  Envelope,
  Example,
  GATE,
  GATE_LIT,
  Gate,
  INK,
  Iframe,
  LayerStack,
  REQ_LIT,
  SOFT,
  TAB_RIM,
  Txt,
  along,
  bandMidY,
  blip,
  lerp,
  mix,
  mono,
  rgba,
  span,
  ui,
  win,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const UID = 'almostnode-5';
const D = voice.duration;
const v = voice;

// ── layout ─────────────────────────────────────────────────────────────────
const GX = 600;
const GY = 110;
const GH = 290;
const GW = 190;
const LANE = 300;
const PIPE = { x1: GX + GW / 2 + 26, x2: 960, y: GY + GH / 2 };
const SOCK: [number, number] = [GX + GW / 2 + 11, GY + GH / 2];
const IF = { x: 60, y: 170, w: 260, h: 220 };
const MAP = { x: 960, y: PIPE.y - 76, w: 260 };
const CLOUD: [number, number] = [860, 98];
const LA = 440;
const LB = 486;
const AX = { x0: 160, y: 450, px: 25 };
const STACK = { cx: 640, cy: 280, w: 720, bandH: 66, gap: 12 };

const t = {
  question: v.on(0, 'how does'),
  fetch0: v.on(0, 'ordinary fetch'),
  inside: v.on(0, 'end up inside'),
  code: v.on(0, 'your own code'),
  meet: v.on(0, 'Meet the doorman'),
  L1: v.at(1),
  sw: v.on(1, 'service worker'),
  world: v.on(1, 'the world'),
  every: v.on(1, 'Every request'),
  page: v.on(1, 'every page'),
  script: v.on(1, 'script'),
  image: v.on(1, 'image'),
  call: v.on(1, 'call'),
  listener: v.on(1, 'fetch listener'),
  L2: v.at(2),
  check: v.on(2, 'First check'),
  vport: v.on(2, 'virtual port'),
  regex: v.on(2, 'regular expression'),
  decides: v.on(2, 'decides'),
  relayed: v.on(2, 'relayed'),
  bridge2: v.on(2, 'the bridge'),
  L3: v.at(3),
  pkg: v.on(3, 'Package requests'),
  gone: v.on(3, 'is gone'),
  referrer: v.on(3, 'reads the referrer'),
  recover: v.on(3, 'recover'),
  belongs: v.on(3, 'belongs'),
  L4: v.at(4),
  link: v.on(4, 'link click'),
  walk: v.on(4, 'walk straight out'),
  bounced: v.on(4, 'bounced'),
  redirect: v.on(4, 'redirect'),
  same: v.on(4, 'same path'),
  restored: v.on(4, 'virtual prefix restored'),
  L5: v.at(5),
  ordinary: v.on(5, 'Ordinary addresses'),
  real: v.on(5, 'real network'),
  unless: v.on(5, 'unless'),
  virt5: v.on(5, 'Virtual addresses'),
  answered: v.on(5, 'answered'),
  L6: v.at(6),
  back: v.on(6, 'way back in'),
  stamped: v.on(6, 'stamped'),
  header: v.on(6, 'the header that blocks'),
  struck: v.on(6, 'struck out'),
  L7: v.at(7),
  load: v.on(7, 'load inside'),
  pageSets: v.on(7, 'a page that sets'),
  rule: v.on(7, 'embedding rule'),
  coep: v.on(7, 'called COEP'),
  only: v.on(7, 'touch only'),
  own: v.on(7, "page's own headers"),
  L8: v.at(8),
  catch_: v.on(8, 'the catch'),
  stop: v.on(8, 'stop an idle worker'),
  dies: v.on(8, 'dies'),
  next: v.on(8, 'next request'),
  stalls: v.on(8, 'stalls'),
  L9: v.at(9),
  alarm: v.on(9, 'alarm clock'),
  wakes: v.on(9, 'wakes'),
  broadcasts: v.on(9, 'broadcasts'),
  hands: v.on(9, 'hands over'),
  fresh: v.on(9, 'fresh port'),
  L10: v.at(10),
  pings: v.on(10, 'pings'),
  twenty: v.on(10, 'twenty seconds'),
  heartbeat: v.on(10, 'heartbeat'),
  L11: v.at(11),
  waits: v.on(11, 'waits'),
  five: v.on(11, 'five seconds'),
  gives: v.on(11, 'gives up'),
  sent: v.on(11, 'A request sent'),
  timesOut: v.on(11, 'times out'),
  thirty: v.on(11, 'thirty seconds'),
  L12: v.at(12),
  one: v.on(12, 'One request'),
  four: v.on(12, 'four layers'),
  zero: v.on(12, 'zero servers'),
  tab: v.on(12, 'One tab'),
  almost: v.on(12, 'Almost Node'),
};

// the heartbeat sweep: 0 s when the bridge starts pinging, 20 s on "twenty"
const SWEEP0 = t.pings + 0.05;
const SWEEP_RATE = 20 / (t.twenty - SWEEP0);
const pingAt = (s: number) => SWEEP0 + s / SWEEP_RATE;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  return { tl, clock };
}
const scene = buildScene();

// routes
const IN: [number, number][] = [
  [IF.x + IF.w - 10, LANE],
  [GX, LANE],
];
const TO_SOCK: [number, number][] = [
  [GX, LANE],
  [SOCK[0] - 10, SOCK[1] + 10],
];
const OUT_UP: [number, number][] = [
  [IF.x + IF.w - 10, LANE],
  [GX, LANE],
  [GX + 90, 210],
  [CLOUD[0] - 20, CLOUD[1] + 10],
];
const quad = (p0: [number, number], c: [number, number], p2: [number, number], n = 16): [number, number][] => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    pts.push([(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1]]);
  }
  return pts;
};
const BOUNCE = quad([GX + 90, 214], [520, 70], [270, 250]);
const NEEDS = quad([GX, 205], [860, 60], [1090, 112]);

/** where a request token is at time T: it comes in, waits in the doorway, then goes into the socket */
function inbound(T: number, a: number, arrive: number, leave: number) {
  if (T < leave) {
    const [x, y] = along(IN, win(T, a, arrive - a, ease.move));
    return { x, y, s: 1, op: win(T, a - 0.05, 0.3) };
  }
  const u = win(T, leave, 0.55, ease.move);
  const [x, y] = along(TO_SOCK, u);
  return { x, y, s: lerp(1, 0.85, u), op: 1 - win(T, leave + 0.05, 0.3) };
}
/** a small glowing packet riding the pipe; dir 1 is gate → bridge */
function packet(T: number, a: number, dur: number, dir: 1 | -1) {
  const u = (T - a) / dur;
  if (u <= 0 || u >= 1) return null;
  const e = ease.move(u);
  const x = dir > 0 ? lerp(PIPE.x1, PIPE.x2, e) : lerp(PIPE.x2, PIPE.x1, e);
  return { x, op: Math.min(1, u * 6, (1 - u) * 6) };
}

export function Render({ s: st }: { s: SceneState }) {
  const T = st.get(scene.clock);
  const bob = Math.sin(T * 2.3) * 3;
  const flow = T * 0.35;

  // ── the hero, and its shrink for the time axis, and its exit for the layers ──
  const shrink = win(T, t.L10, 1.0, ease.move);
  const heroOut = win(T, t.L12 - 0.15, 0.7);
  const k = lerp(1, 0.78, shrink);
  const heroOp = 1 - heroOut;

  const gateIn = win(T, 0.1, 1.1, ease.move);
  const dead = win(T, t.stop - 0.05, 0.8) * (1 - win(T, t.wakes - 0.1, 0.6));
  const flicker = blip(T, t.catch_, 0.5) * 0.6;
  const pingsLit = [0, 20, 40].reduce((m, sec) => Math.max(m, blip(T, pingAt(sec) + 0.5, 0.8)), 0);
  const gateLit =
    0.15 +
    0.08 * Math.sin(T * 1.7) +
    Math.max(
      blip(T, t.meet - 0.05, 1.4),
      blip(T, t.listener - 0.05, 1.2),
      blip(T, t.decides - 0.05, 1.0),
      blip(T, t.recover - 0.05, 1.0),
      blip(T, t.bounced - 0.05, 1.0),
      blip(T, t.stamped - 0.05, 1.0),
      blip(T, t.wakes - 0.05, 1.4),
      pingsLit,
    ) -
    flicker;

  // the pipe: whole, then snapped and dead, then a fresh one grows from the bridge
  const pipeIn = win(T, 1.0, 1.0, ease.draw);
  const snap = win(T, t.dies - 0.1, 0.5, ease.pop);
  const oldPipeOp = 1 - win(T, t.hands - 0.3, 0.4);
  const freshGrow = win(T, t.hands - 0.05, 1.0, ease.draw);

  // the bridge and its map row
  const rowLit = Math.max(
    blip(T, t.bridge2 - 0.1, 1.4),
    blip(T, t.belongs - 0.2, 1.4),
    blip(T, t.answered + 0.4, 1.4),
    blip(T, t.fresh + 1.4, 1.2),
  );
  const mapLit = Math.max(rowLit * 0.6, blip(T, t.code - 0.1, 1.6), blip(T, t.broadcasts + 1.6, 1.0));

  // ── line 0 ──
  const question = span(T, t.question - 0.1, t.meet - 0.3, 0.5, 0.35);
  const f0 = win(T, t.fetch0 - 0.2, t.inside - t.fetch0 + 0.2, ease.move);
  const f0op = Math.min(win(T, t.fetch0 - 0.2, 0.3), 1 - win(T, t.L1 + 0.1, 0.4));
  const qMark = span(T, t.inside, t.L1 + 0.2);
  const doormanLbl = win(T, t.meet - 0.1, 0.5);

  // ── line 1 ──
  const swLbl = span(T, t.sw - 0.1, t.page - 0.3);
  const cloudOp = Math.min(win(T, t.world - 0.1, 0.6), 1 - win(T, t.L6 + 0.2, 0.6));
  const ifPulse = blip(T, t.every - 0.05, 1.2);
  const kinds = [
    { label: 'page', at: t.page },
    { label: 'script', at: t.script },
    { label: 'image', at: t.image },
    { label: 'call', at: t.call },
  ];
  const listener = span(T, t.listener - 0.1, t.L2 + 0.8);
  const slot = Math.max(span(T, t.page - 0.2, t.L2 + 0.8), 0);

  // ── line 2 ──
  const vq = span(T, t.vport - 0.1, t.L3 + 0.1);
  const yes = win(T, t.decides - 0.05, 0.4);
  const regexChip = span(T, t.regex - 0.1, t.L3 + 0.1);

  // ── line 3 ──
  const noPrefix = span(T, t.gone - 0.1, t.recover);
  const refChip = span(T, t.referrer - 0.15, t.L4 + 0.3);
  const scan = blip(T, t.referrer + 0.2, 1.0);
  const recovered = win(T, t.recover - 0.05, 0.4, ease.pop);
  const recLbl = span(T, t.recover + 0.1, t.L4 + 0.5);

  // ── line 4 ──
  const linkLbl = span(T, t.link - 0.1, t.bounced - 0.2);
  const arc = win(T, t.bounced - 0.15, 0.8, ease.draw) * (1 - win(T, t.L5 + 0.3, 0.5));
  const redirectChip = span(T, t.redirect - 0.15, t.L5 + 0.3);
  const sameLbl = span(T, t.same - 0.1, t.ordinary + 1.0);

  // ── line 5 ──
  const ordLbl = span(T, t.real - 0.1, t.virt5 - 0.2);
  const unlessLbl = span(T, t.unless - 0.1, t.virt5);
  const virtLbl = span(T, t.answered - 0.15, t.L6 + 0.6);
  const ordEx = span(T, t.ordinary + 0.2, t.virt5 + 0.4);

  // ── line 6 ──
  const card = span(T, t.stamped - 0.1, t.coep - 0.2, 0.35, 0.5);
  const cardPop = win(T, t.stamped - 0.1, 0.35, ease.pop);
  const xfo = win(T, t.header - 0.1, 0.4);
  const xfoStruck = win(T, t.struck - 0.1, 0.4);
  const seal = win(T, t.stamped - 0.05, 0.35, ease.pop);

  // ── line 7 ──
  const frame = Math.min(win(T, t.pageSets - 0.15, 0.6, ease.draw), 1 - win(T, t.L8 + 0.2, 0.6));
  const paint = win(T, t.load - 0.1, 0.9) * (1 - win(T, t.L8 + 0.2, 0.6));
  const matches = span(T, t.rule - 0.1, t.L8 + 0.4);
  const coepLbl = span(T, t.coep - 0.1, t.only - 0.2);
  const onlyLbl = span(T, t.only - 0.1, t.L8 + 0.3);
  const isoLbl = span(T, t.own - 0.15, t.L8 + 0.6);

  // ── line 8 ──
  const stoppedLbl = span(T, t.stop - 0.05, t.L9 + 0.2);
  const portDead = span(T, t.dies - 0.05, t.hands - 0.2);
  const stalledLbl = span(T, t.stalls - 0.1, t.wakes);

  // ── line 9 ──
  const clockOp = span(T, t.alarm - 0.4, t.wakes + 1.0, 0.35, 0.5);
  const ringU = (T - (t.alarm - 0.1)) / 2.0;
  const ring = ringU > 0 && ringU < 1 ? Math.sin(ringU * Math.PI * 14) * 12 * (1 - ringU) : 0;
  const needs = win(T, t.broadcasts - 0.1, 1.5, ease.move);
  const needsOp = span(T, t.broadcasts - 0.1, t.hands + 0.6, 0.3, 0.5);
  const freshLbl = span(T, t.fresh - 0.1, t.L10 + 1.2);

  // ── lines 10, 11: the time axis ──
  const axis = Math.min(win(T, t.L10 + 0.2, 0.9, ease.draw), 1 - heroOut);
  const sweepS = Math.max(0, Math.min(40, (T - SWEEP0) * SWEEP_RATE));
  const pingLbl = span(T, t.twenty - 0.1, t.L11 - 0.1, 0.5, 0.4);
  const beatLbl = span(T, t.heartbeat - 0.1, t.L11 - 0.1, 0.5, 0.4);
  const bar1 = win(T, t.waits - 0.1, t.five + 0.3 - t.waits, ease.linear);
  const bar1Op = Math.min(win(T, t.waits - 0.15, 0.2), 1 - heroOut);
  const gaveUp = win(T, t.gives - 0.05, 0.4);
  const bar2 = win(T, t.sent - 0.05, t.thirty - t.sent + 0.1, ease.linear);
  const bar2Op = Math.min(win(T, t.sent - 0.1, 0.2), 1 - heroOut);
  const timedOut = win(T, t.thirty + 0.35, 0.4);

  // ── line 12 ──
  const rise = [0, 1, 2, 3].map((i) => win(T, t.L12 + 0.1 + i * 0.3, 0.6, ease.move));
  const stackOp = [0, 1, 2, 3].map((i) => win(T, t.L12 + 0.05 + i * 0.3, 0.4));
  const runDown = win(T, t.four - 0.05, 1.5, ease.move);
  const runUp = win(T, t.zero + 0.4, 1.0, ease.move);
  const runY = lerp(lerp(bandMidY(STACK.cy, 3, STACK.bandH, STACK.gap), bandMidY(STACK.cy, 0, STACK.bandH, STACK.gap), runDown), bandMidY(STACK.cy, 3, STACK.bandH, STACK.gap), runUp);
  const runOp = Math.min(win(T, t.one - 0.1, 0.4), 1);
  const bandLit = [0, 1, 2, 3].map((i) => {
    const my = bandMidY(STACK.cy, i, STACK.bandH, STACK.gap);
    const near = Math.max(0, 1 - Math.abs(runY - my) / (STACK.bandH * 0.8));
    return Math.max(near * (runDown > 0 ? 1 : 0), blip(T, t.tab + 0.1, 1.2) * 0.8);
  });
  const outline = win(T, t.tab - 0.05, 0.9, ease.draw);
  const phrase = [t.one, t.four, t.zero].map((at) => win(T, at - 0.1, 0.4));
  const almost = win(T, t.almost - 0.1, 0.5, ease.pop);

  // the stalled request in lines 8, 9
  const stallTok = (() => {
    const a = t.next - 0.2;
    if (T < a) return null;
    const leave = t.fresh + 0.2;
    const p = inbound(T, a, t.stalls - 0.1, leave);
    const shake = T > t.stalls - 0.1 && T < t.wakes ? Math.sin(T * 38) * 3 : 0;
    return { ...p, x: p.x + shake, tint: dead > 0.4 ? '#4a3036' : undefined };
  })();

  return (
    <g>
      <CastDefs uid={UID} />

      {/* ── the hero group: iframe, gate, pipe, bridge ── */}
      <g opacity={heroOp} transform={`translate(${640 * (1 - k)} ${40 * (1 - k)}) scale(${k})`}>
        {/* the parent page around the preview (line 7) */}
        {frame > 0.01 && (
          <g opacity={Math.min(1, frame * 1.5)}>
            <rect x={40} y={128} width={300} height={318} rx={18} fill="rgba(255,255,255,0.025)" stroke={mix(TAB_RIM, GATE_LIT, 0.4)} strokeWidth={2.5} strokeDasharray={1240} strokeDashoffset={1240 * (1 - frame)} />
            <text x={44} y={104} fontSize={22} fontFamily={mono} fontWeight={700} fill={INK} dominantBaseline="middle" opacity={frame}>
              <tspan>parent page: </tspan>
              <tspan fill={GATE_LIT}>COEP: credentialless</tspan>
            </text>
          </g>
        )}
        <Iframe x={IF.x} y={IF.y} w={IF.w} h={IF.h} paint={paint} opacity={win(T, 0, 0.5)} accent={REQ_LIT}>
          {ifPulse > 0.01 && <rect x={IF.x} y={IF.y} width={IF.w} height={IF.h} rx={14} fill="none" stroke={REQ_LIT} strokeWidth={4} opacity={ifPulse} />}
        </Iframe>
        <g opacity={matches}>
          <Check x={110} y={474} s={1} />
          <Txt x={136} y={474} size={26} color={REQ_LIT} weight={700} anchor="start">stamp matches</Txt>
        </g>

        {/* the real network */}
        <g opacity={cloudOp}>
          <Cloud x={CLOUD[0]} y={CLOUD[1]} s={1} color={DIM} fill={rgba('#8da2be', 0.1 + 0.15 * blip(T, t.real + 0.2, 1.2))} />
          <Txt x={CLOUD[0] - 6} y={CLOUD[1] + 52} size={24} color={SOFT} weight={600}>the real network</Txt>
        </g>
        <Example x={CLOUD[0] + 110} y={CLOUD[1] - 10} anchor="start" opacity={ordEx}>
          an example
        </Example>

        {/* the pipe */}
        {oldPipeOp > 0.01 && pipeIn > 0.01 && (
          <PipeLocal x1={PIPE.x1} x2={PIPE.x2} y={PIPE.y} grow={pipeIn} gap={snap} dead={snap} flow={flow} opacity={oldPipeOp} />
        )}
        {freshGrow > 0.01 && <PipeLocal x1={PIPE.x2} x2={PIPE.x1} y={PIPE.y} grow={freshGrow} gap={0} dead={0} flow={flow} opacity={1} />}
        <Txt x={(PIPE.x1 + PIPE.x2) / 2} y={PIPE.y - 42} size={26} color={BAD} weight={700} opacity={portDead}>port dead</Txt>
        <Txt x={(PIPE.x1 + PIPE.x2) / 2} y={PIPE.y - 42} size={26} color={REQ_LIT} weight={700} opacity={freshLbl}>fresh port</Txt>

        {/* the bridge */}
        <BridgeMap x={MAP.x} y={MAP.y} w={MAP.w} rows={[{ port: '3000', server: 'server', lit: rowLit }]} opacity={win(T, 0.3, 0.6)} lit={mapLit} />
        <Txt x={MAP.x + MAP.w / 2} y={MAP.y - 30} size={28} color={INK} weight={700} opacity={win(T, 0.3, 0.6)}>the bridge</Txt>

        {/* the gate */}
        {gateIn > 0.01 && (
          <g transform={`translate(0 ${(1 - gateIn) * 40})`} opacity={gateIn}>
            <Gate x={GX} y={GY} h={GH} w={GW} uid={UID} lit={Math.max(0, gateLit)} dead={dead} label="the doorman" labelOpacity={doormanLbl} labelSize={30} />
            {/* the one listener: a slot across the doorway */}
            {slot > 0.01 && (
              <rect x={GX - GW / 2 + 40} y={LANE + 36} width={GW - 80} height={10} rx={5} fill={mix(GATE, '#ffffff', blip(T, t.listener, 1.0) * 0.6)} opacity={slot * (1 - dead)} />
            )}
          </g>
        )}

        {/* line 0: a fetch walks up to the gate */}
        {f0op > 0.01 && (() => {
          const [x, y] = along(IN, f0 * 0.62);
          return <Envelope x={x} y={y + bob} label="fetch" uid={UID} opacity={f0op} />;
        })()}
        <Txt x={GX} y={LANE - 4} size={64} color={GATE_LIT} weight={800} opacity={qMark}>?</Txt>

        {/* line 1: page, script, image, call fall into the one listener */}
        {kinds.map((kd, i) => {
          const a = kd.at - 0.45;
          const u = win(T, a, 0.8, ease.move);
          const drop = win(T, a + 0.8, 0.45, ease.enter);
          const op = Math.min(win(T, a - 0.05, 0.2), 1 - win(T, a + 1.05, 0.25));
          if (op <= 0.01) return null;
          const [x, y] = along(IN, u);
          return <Envelope key={kd.label} x={x} y={y + drop * 40 + (i % 2) * 2} label={kd.label} uid={UID} opacity={op} scale={lerp(1, 0.6, drop)} />;
        })}

        {/* line 2: the virtual request is checked and relayed */}
        {(() => {
          const a = t.L2 - 0.1;
          if (T < a || T > t.relayed + 1) return null;
          const p = inbound(T, a, t.check + 0.4, t.relayed - 0.1);
          return <Envelope x={p.x} y={p.y + bob} label="/__virtual__/3000/…" uid={UID} opacity={p.op} scale={p.s} glow={yes * 0.5} />;
        })()}
        {/* line 3: a package request without its prefix */}
        {(() => {
          const a = t.pkg - 0.1;
          if (T < a || T > t.L4 + 0.5) return null;
          const p = inbound(T, a, t.pkg + 1.1, t.belongs - 0.5);
          const label = recovered > 0.5 ? '/__virtual__/3000/dep.js' : '/dep.js';
          return (
            <>
              <Envelope x={p.x} y={p.y + bob} label={label} uid={UID} opacity={p.op} scale={p.s * lerp(1, 1.08, blip(T, t.recover, 0.5))} glow={recovered * 0.4} />
              <Example x={GX - 92} y={LANE + 4} anchor="end" opacity={span(T, t.pkg + 1.1, t.recover, 0.4, 0.3)}>
                an example
              </Example>
            </>
          );
        })()}
        {/* line 4: a link click heads out, and is bounced back with the prefix */}
        {(() => {
          const a = t.link - 0.3;
          if (T < a || T > t.L5 + 1) return null;
          let x: number;
          let y: number;
          if (T < t.bounced - 0.15) {
            [x, y] = along(OUT_UP, win(T, a, t.walk + 0.9 - a, ease.move) * 0.62);
          } else {
            [x, y] = along(BOUNCE, win(T, t.bounced - 0.15, 1.2, ease.move));
          }
          const label = T > t.restored - 0.4 ? '/__virtual__/3000/about' : '/about';
          const op = Math.min(win(T, a, 0.3), 1 - win(T, t.L5 + 0.4, 0.5));
          return <Envelope x={x} y={y + bob} label={label} uid={UID} opacity={op} glow={blip(T, t.restored - 0.4, 0.8)} />;
        })()}
        {arc > 0.01 && (
          <path
            d={`M ${BOUNCE[0][0]} ${BOUNCE[0][1]} Q 520 70 270 250`}
            fill="none"
            stroke={GATE_LIT}
            strokeWidth={5}
            strokeDasharray="14 10"
            opacity={Math.min(1, arc * 1.4) * 0.85}
            strokeDashoffset={-T * 30}
          />
        )}
        <Chip x={500} y={144} text="302 redirect" size={26} rim={GATE_LIT} color={GATE_LIT} opacity={redirectChip} weight={800} />
        <Example x={IF.x + IF.w / 2} y={IF.y - 26} opacity={span(T, t.link, t.bounced, 0.3, 0.3)}>
          an example
        </Example>

        {/* line 5: ordinary addresses go out as they are; the virtual one goes in */}
        {[0, 1].map((i) => {
          const a = t.ordinary - 0.2 + i * 0.75;
          const u = win(T, a, 1.6, ease.move);
          const op = Math.min(win(T, a, 0.3), 1 - win(T, a + 1.45, 0.3));
          if (op <= 0.01) return null;
          const [x, y] = along(OUT_UP, u);
          return <Envelope key={i} x={x} y={y + bob} label={i === 0 ? 'example.com/a.png' : 'example.com/b.js'} uid={UID} opacity={op} scale={lerp(1, 0.85, win(T, a + 1.0, 0.6))} />;
        })}
        {(() => {
          const a = t.virt5 - 0.3;
          if (T < a || T > t.answered + 1.5) return null;
          const p = inbound(T, a, t.virt5 + 0.6, t.answered - 0.1);
          return <Envelope x={p.x} y={p.y + bob} label="/__virtual__/3000/" uid={UID} opacity={p.op} scale={p.s} />;
        })()}

        {/* line 6: the response comes back and is stamped */}
        {(() => {
          const a = t.back - 0.2;
          if (T < a || T > t.load + 1.2) return null;
          const grow = win(T, a + 0.5, 0.4, ease.move);
          const toIf = win(T, t.struck + 0.8, t.load - t.struck - 0.6, ease.move);
          const x = lerp(lerp(SOCK[0], GX, grow), IF.x + IF.w / 2 + 10, toIf);
          const y = lerp(lerp(SOCK[1], LANE, grow), LANE, toIf);
          const op = Math.min(win(T, a + 0.45, 0.3), 1 - win(T, t.load + 0.3, 0.5));
          return (
            <g>
              <Envelope x={x} y={y + bob} label="Response" uid={UID} opacity={op} scale={lerp(0.4, 1, grow)} />
              {seal > 0.01 && (
                <g opacity={op} transform={`translate(${x + 62} ${y + bob - 24}) rotate(-12) scale(${lerp(1.6, 1, seal)})`}>
                  <circle r={17} fill={GATE} stroke="#fff3c4" strokeWidth={2} opacity={seal} />
                  <circle r={10} fill="none" stroke="#5a3d05" strokeWidth={2} opacity={seal} />
                </g>
              )}
            </g>
          );
        })()}

        {/* lines 8, 9: the stalled request, and the alarm clock */}
        {stallTok && stallTok.op > 0.01 && (
          <Envelope x={stallTok.x} y={stallTok.y + bob} label="/__virtual__/3000/" uid={UID} opacity={stallTok.op} scale={stallTok.s} tint={stallTok.tint} />
        )}
        {clockOp > 0.01 && (
          <g opacity={clockOp} transform={`translate(${GX} ${GY + 112}) rotate(${ring}) scale(${lerp(0.6, 1, win(T, t.alarm - 0.4, 0.35, ease.pop))})`}>
            <circle cx={-22} cy={-24} r={11} fill={GATE_LIT} />
            <circle cx={22} cy={-24} r={11} fill={GATE_LIT} />
            <circle r={30} fill="#1c1608" stroke={GATE_LIT} strokeWidth={5} />
            <line x1={0} y1={0} x2={0} y2={-18} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={0} x2={13} y2={6} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />
            <line x1={-18} y1={30} x2={-24} y2={40} stroke={GATE_LIT} strokeWidth={4} strokeLinecap="round" />
            <line x1={18} y1={30} x2={24} y2={40} stroke={GATE_LIT} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
        {needsOp > 0.01 && (() => {
          const [x, y] = along(NEEDS, needs);
          return <Chip x={x} y={y} text="sw-needs-init" size={24} rim={GATE_LIT} color={GATE_LIT} opacity={needsOp} weight={700} />;
        })()}

        {/* packets in the pipe */}
        {[
          packet(T, t.relayed + 0.4, 1.6, 1),
          packet(T, t.belongs - 0.05, 1.1, 1),
          packet(T, t.answered + 0.35, 1.0, 1),
          packet(T, t.back - 0.3, 0.8, -1),
          packet(T, t.fresh + 0.7, 1.1, 1),
          ...[0, 20, 40].map((sec) => packet(T, pingAt(sec), 0.55, -1)),
        ].map((p, i) =>
          p ? (
            <g key={i} opacity={p.op}>
              <circle cx={p.x} cy={PIPE.y} r={20} fill={rgba(REQ_LIT, 0.25)} />
              <circle cx={p.x} cy={PIPE.y} r={10} fill="#eaffea" />
            </g>
          ) : null,
        )}
      </g>

      {/* ── the line under the gate: what the doorman decided ── */}
      <g opacity={heroOp}>
        <Txt x={GX} y={LA} size={30} color={GATE_LIT} weight={700} opacity={swLbl}>service worker</Txt>
        <Txt x={GX} y={LA} size={30} color={GATE_LIT} weight={700} opacity={listener}>one fetch listener</Txt>
        <Chip x={GX} y={LA} text={'/^\\/__virtual__\\/(\\d+)(\\/.*)?$/'} size={22} rim={GATE} opacity={regexChip} />
        {vq > 0.01 && (
          <g opacity={vq}>
            <text x={GX + 14} y={LB} fontSize={28} fontWeight={700} fontFamily={ui} fill={INK} textAnchor="middle" dominantBaseline="middle">
              <tspan>virtual port? </tspan>
              <tspan fill={REQ_LIT} fillOpacity={yes}>yes</tspan>
            </text>
            <Check x={GX - 140} y={LB} s={0.9} u={yes} />
          </g>
        )}
        <Txt x={GX} y={LA} size={30} color={BAD} weight={700} opacity={noPrefix}>no prefix</Txt>
        <Txt x={GX} y={LA} size={30} color={REQ_LIT} weight={700} opacity={recLbl}>prefix recovered</Txt>
        {refChip > 0.01 && (
          <g opacity={refChip}>
            <Chip x={GX} y={LB + 4} text="referrer: …/__virtual__/3000/" size={22} rim={mix(GATE, '#ffffff', scan * 0.6)} />
            {scan > 0.01 && <line x1={GX} y1={LANE + 40} x2={GX} y2={LB - 16} stroke={GATE_LIT} strokeWidth={3} strokeDasharray="5 6" opacity={scan} />}
          </g>
        )}
        <Txt x={GX} y={LA} size={30} color={INK} weight={700} opacity={linkLbl}>link click</Txt>
        <Txt x={GX} y={LA} size={30} color={REQ_LIT} weight={700} opacity={sameLbl}>same path, prefix restored</Txt>
        <Txt x={GX} y={LA} size={28} color={SOFT} weight={700} opacity={ordLbl}>ordinary → real network, as it is</Txt>
        <Txt x={GX} y={LB} size={24} color={DIM} weight={600} opacity={unlessLbl}>unless a preview page asked</Txt>
        <Txt x={GX} y={LA} size={28} color={REQ_LIT} weight={700} opacity={virtLbl}>virtual → answered by the worker</Txt>
        {card > 0.01 && (
          <g opacity={card} transform={`translate(${GX} ${(LA + LB) / 2}) scale(${lerp(1.15, 1, cardPop)}) translate(${-GX} ${-(LA + LB) / 2})`}>
            <rect x={GX - 270} y={LA - 26} width={540} height={LB - LA + 52} rx={14} fill="#1b1508" stroke={GATE_LIT} strokeWidth={2.5} />
            <Txt x={GX} y={LA} size={22} color={GATE_LIT} font={mono} weight={700}>Cross-Origin-Embedder-Policy: credentialless</Txt>
            {xfo > 0.01 && (
              <text x={GX} y={LB} fontSize={22} fontFamily={mono} fontWeight={700} textAnchor="middle" dominantBaseline="middle" opacity={xfo}>
                <tspan fill={mix(INK, '#8b93a0', xfoStruck)} textDecoration={xfoStruck > 0.5 ? 'line-through' : undefined}>X-Frame-Options</tspan>
                <tspan fill={BAD} fillOpacity={xfoStruck}>{'  removed'}</tspan>
              </text>
            )}
          </g>
        )}
        <Txt x={GX + 50} y={LA} size={26} color={INK} weight={700} opacity={coepLbl}>COEP = a rule about embedding other sites</Txt>
        <Txt x={GX} y={LA} size={28} color={GATE_LIT} weight={700} opacity={onlyLbl}>only virtual responses</Txt>
        {isoLbl > 0.01 && (
          <g opacity={isoLbl}>
            <Cross x={GX - 232} y={LB + 2} s={0.7} />
            <Txt x={GX + 12} y={LB + 2} size={24} color={SOFT} weight={600}>not made isolated: its host sets that</Txt>
          </g>
        )}
        <Txt x={GX} y={LA} size={28} color={SOFT} weight={700} opacity={stoppedLbl}>worker stopped by the browser</Txt>
        <Txt x={GX} y={LB} size={28} color={BAD} weight={800} opacity={stalledLbl}>request stalled</Txt>
      </g>

      {/* line 0: the question across the top */}
      <Txt x={640} y={52} size={34} color={INK} weight={700} opacity={question}>
        an ordinary fetch → your code?
      </Txt>

      {/* ── lines 10, 11: the time axis ── */}
      {axis > 0.01 && (
        <g>
          <line x1={AX.x0} y1={AX.y} x2={AX.x0 + 40 * AX.px * axis} y2={AX.y} stroke="#6b7484" strokeWidth={3} />
          {[0, 5, 20, 30, 40].map((sec) => {
            const shown = sec === 0 ? axis : sec === 5 ? win(T, t.five - 0.1, 0.4) : sec === 30 ? win(T, t.thirty - 0.1, 0.4) : win(T, pingAt(sec) - 0.05, 0.3);
            const op = Math.min(shown, 1 - heroOut);
            if (op <= 0.01) return null;
            const x = AX.x0 + sec * AX.px;
            return (
              <g key={sec} opacity={op}>
                <line x1={x} y1={AX.y - 8} x2={x} y2={AX.y + 8} stroke="#8b95a5" strokeWidth={2} />
                <Txt x={x} y={AX.y + 32} size={22} color={SOFT} weight={600}>{`${sec} s`}</Txt>
              </g>
            );
          })}
          {/* the sweep and the pings */}
          {T > SWEEP0 - 0.1 && T < t.L11 + 0.3 && sweepS < 40 && (
            <circle cx={AX.x0 + sweepS * AX.px} cy={AX.y} r={6} fill={REQ_LIT} opacity={1 - win(T, t.L11, 0.3)} />
          )}
          {[0, 20, 40].map((sec) => {
            const on = win(T, pingAt(sec) - 0.05, 0.3, ease.pop) * (1 - win(T, t.L11 - 0.2, 0.4));
            if (on <= 0.01) return null;
            const x = AX.x0 + sec * AX.px;
            const pulse = blip(T, pingAt(sec), 1.0);
            return (
              <g key={sec} opacity={on}>
                <circle cx={x} cy={AX.y} r={14 + pulse * 18} fill="none" stroke={REQ_LIT} strokeWidth={3} opacity={0.3 + pulse * 0.6} />
                <circle cx={x} cy={AX.y} r={10} fill={REQ_LIT} />
              </g>
            );
          })}
          <Txt x={AX.x0 + 10 * AX.px} y={AX.y - 38} size={28} color={REQ_LIT} weight={700} opacity={pingLbl}>ping every 20 s</Txt>
          <Txt x={AX.x0 + 30 * AX.px} y={AX.y - 38} size={28} color={INK} weight={700} opacity={beatLbl}>a heartbeat</Txt>

          {/* the two waits, to scale on the same axis */}
          {bar1Op > 0.01 && (
            <g opacity={bar1Op}>
              <rect x={AX.x0} y={AX.y - 66} width={Math.max(2, 5 * AX.px * bar1)} height={16} rx={8} fill={mix(GATE, BAD, gaveUp)} />
              <Txt x={AX.x0 + 5 * AX.px + 30} y={AX.y - 58} size={24} color={SOFT} weight={600} anchor="start" opacity={1 - gaveUp}>
                up to 5 s: wait for a new channel
              </Txt>
              <Txt x={AX.x0 + 5 * AX.px + 30} y={AX.y - 58} size={24} color={BAD} weight={700} anchor="start" opacity={gaveUp}>
                5 s, still no channel: gives up
              </Txt>
              {gaveUp > 0.01 && <Cross x={AX.x0 + 5 * AX.px} y={AX.y - 58} s={0.6} u={gaveUp} />}
            </g>
          )}
          {bar2Op > 0.01 && (
            <g opacity={bar2Op}>
              <rect x={AX.x0} y={AX.y - 34} width={Math.max(2, 30 * AX.px * bar2)} height={16} rx={8} fill={mix(REQ_LIT, BAD, timedOut)} />
              <Txt x={AX.x0 + 30 * AX.px + 18} y={AX.y - 26} size={24} color={BAD} weight={700} anchor="start" opacity={timedOut}>
                timeout at 30 s
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ── line 12: the four layers, one request through them ── */}
      {T > t.L12 - 0.2 && (
        <g>
          {outline > 0.01 && (
            <rect
              x={STACK.cx - STACK.w / 2 - 22}
              y={118}
              width={STACK.w + 44}
              height={326}
              rx={24}
              fill="none"
              stroke={TAB_RIM}
              strokeWidth={3}
              strokeDasharray={2200}
              strokeDashoffset={2200 * (1 - outline)}
            />
          )}
          <LayerStack
            cx={STACK.cx}
            cy={STACK.cy}
            w={STACK.w}
            bandH={STACK.bandH}
            gap={STACK.gap}
            lit={bandLit}
            op={stackOp}
            rise={rise}
            pieces={['maps', 'shims', 'no port', 'stamps']}
            nameSize={30}
          />
          <Envelope x={STACK.cx + 60} y={runY} label="request" uid={UID} opacity={runOp} scale={0.85} size={24} glow={0.3} />
          <text x={640} y={480} fontSize={30} fontFamily={ui} fontWeight={700} fill={INK} textAnchor="middle" dominantBaseline="middle">
            <tspan fillOpacity={phrase[0]}>one request</tspan>
            <tspan fill={DIM} fillOpacity={phrase[1]}>{'  ·  '}</tspan>
            <tspan fillOpacity={phrase[1]}>four layers</tspan>
            <tspan fill={DIM} fillOpacity={phrase[2]}>{'  ·  '}</tspan>
            <tspan fill={REQ_LIT} fillOpacity={phrase[2]}>zero servers</tspan>
          </text>
          <g opacity={almost} transform={`translate(640 72) scale(${lerp(1.2, 1, almost)})`}>
            <Txt x={0} y={0} size={58} color="#ffffff" weight={800}>Almost Node</Txt>
          </g>
        </g>
      )}
    </g>
  );
}

/** the message pipe, drawn locally so a fresh one can grow from the bridge end */
function PipeLocal({ x1, x2, y, grow, gap, dead, flow, opacity }: { x1: number; x2: number; y: number; grow: number; gap: number; dead: number; flow: number; opacity: number }) {
  if (opacity <= 0.01 || grow <= 0.01) return null;
  const xe = lerp(x1, x2, grow);
  const mid = (x1 + x2) / 2;
  const half = gap * 30;
  const lo0 = Math.min(x1, xe);
  const hi0 = Math.max(x1, xe);
  const segs: [number, number][] = gap > 0.01 && lo0 < mid && hi0 > mid ? [[lo0, mid - half], [mid + half, hi0]] : [[lo0, hi0]];
  const thick = 26;
  const deadC = dead > 0.5;
  return (
    <g opacity={opacity}>
      {segs.map(([a, b], i) => (
        <g key={i}>
          <rect x={a} y={y - thick / 2 + 5} width={Math.max(0, b - a)} height={thick} rx={thick / 2} fill="rgba(0,0,0,0.4)" />
          <rect x={a} y={y - thick / 2} width={Math.max(0, b - a)} height={thick} rx={thick / 2} fill={deadC ? '#3a3f47' : `url(#${UID}-pipe)`} stroke={deadC ? '#5a606a' : rgba(REQ_LIT, 0.7)} strokeWidth={1.5} />
          <rect x={a + 6} y={y - thick / 2 + 4} width={Math.max(0, b - a - 12)} height={thick * 0.18} rx={2} fill="rgba(255,255,255,0.25)" />
        </g>
      ))}
      {!deadC &&
        gap < 0.01 &&
        [0, 1, 2, 3].map((i) => {
          const u = (flow + i / 4) % 1;
          const px = lerp(lo0, hi0, u);
          return <circle key={i} cx={px} cy={y} r={4} fill="#d9ffd9" opacity={0.55 * Math.sin(Math.PI * u)} />;
        })}
    </g>
  );
}

export const vizScene = () => scene;
