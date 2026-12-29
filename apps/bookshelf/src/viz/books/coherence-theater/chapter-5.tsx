// Coherence Theater, chapter 5: inject one correction into a workflow ring and watch whether it travels.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  ARROW_HEAD,
  Backdrop,
  CornerTag,
  DIM,
  EMBER,
  GREEN,
  GREEN_DEEP,
  Label,
  Person,
  RED,
  RED_DEEP,
  SOFT,
  Stamp,
  SummaryCard,
  WHITE,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  ui,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'coherence-theater-5';

interface RingGeom {
  x: number;
  y: number;
  rx: number;
  ry: number;
}
const BIG: RingGeom = { x: 640, y: 292, rx: 300, ry: 152 };
const SIDE: RingGeom = { x: 290, y: 300, rx: 170, ry: 115 };
const END: RingGeom = { x: 432, y: 300, rx: 240, ry: 150 };
const NODES = ['flawed output', 'workflow', 'review', 'policy'];
// a point on the ring, `u` in laps from the top, clockwise
const onRing = (g: RingGeom, u: number): [number, number] => {
  const a = (u * 360 - 90) * (Math.PI / 180);
  return [g.x + g.rx * Math.cos(a), g.y + g.ry * Math.sin(a)];
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const to = (c: ChannelRef<number>, v: number, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  const geom = tl.channel<RingGeom>('geom', BIG);
  const ringIn = ch('ringIn');
  to(ringIn, 1, 0, 0.6);

  // the pulse: where it is on the ring (laps), how visible, how red
  const pu = ch('pu', 0);
  const puOn = ch('puOn');
  const puRed = ch('puRed');
  const reviewDark = ch('reviewDark');

  // line 0: a healthy loop that carries every ordinary flaw, until review is priced out
  to(puOn, 1, 0.2, 0.5);
  const tStop = voice.on(0, 'priced out');
  tl.tween(pu, 4.25, { at: 0.3, dur: tStop - 1.3, ease: ease.linear });
  tl.tween(pu, 4.5, { at: tStop - 1.0, dur: 1.2, ease: ease.enter });
  to(reviewDark, 1, tStop - 0.1, 0.8, ease.move);
  const flaws = ['error', 'bias', 'hierarchy', 'hallucinating', 'over-optimized'].map((w, k) => {
    const c = ch(`flaw${k}`);
    to(c, 1, voice.on(0, w) - 0.1, 0.5, ease.pop);
    return c;
  });
  const flawsOut = ch('flawsOut');
  to(flawsOut, 1, voice.on(0, 'The regime is') - 0.3, 0.6, ease.move);
  const each = ch('each');
  to(each, 1, voice.on(0, 'each can') - 0.1, 0.6);
  to(each, 0, voice.on(0, 'The regime is') - 0.3, 0.5, ease.move);
  const regime0 = ch('regime0');
  to(regime0, 1, voice.on(0, 'The regime is') - 0.1, 0.6);
  to(regime0, 0, voice.at(1) + 1.6, 0.5, ease.move);
  to(puOn, 0, voice.at(1) + 1.0, 0.5, ease.move);

  // line 1: the field test
  tl.tween(geom, SIDE, { at: voice.on(1, 'field test') - 0.2, dur: 1.2, ease: ease.move });
  const rail = ch('rail');
  to(rail, 1, voice.on(1, 'five questions') - 0.1, 0.6);
  const operated = ch('operated');
  to(operated, 1, voice.on(1, 'as operated') - 0.1, 0.6);
  const qWords = ['correction channels', 'dissent', 'outputs', 'evaluators'];
  const q = qWords.map((w, k) => {
    const c = ch(`q${k}`);
    to(c, 1, voice.on(1, w) - 0.15, 0.5);
    return c;
  });

  // line 2: the fifth question, and the injection
  const q5 = ch('q5');
  to(q5, 1, voice.on(2, 'fifth') - 0.1, 0.6, ease.pop);
  const railOut = ch('railOut');
  to(railOut, 1, voice.on(2, 'Inject') - 0.3, 0.7, ease.move);
  tl.tween(geom, BIG, { at: voice.on(2, 'Inject') - 0.3, dur: 1.2, ease: ease.move });
  to(reviewDark, 0, voice.on(2, 'Inject') - 0.3, 0.8, ease.move);
  tl.set(pu, 0, voice.on(2, 'Inject') - 0.3);
  to(puOn, 1, voice.on(2, 'principled') - 0.1, 0.6, ease.pop);
  const inject = ch('inject');
  to(inject, 1, voice.on(2, 'principled') - 0.1, 0.9, ease.move);
  const chips = ['Forces', 'vectors', 'thresholds'].map((w, k) => {
    const c = ch(`chip${k}`);
    to(c, 1, voice.on(2, w) - 0.1, 0.6, ease.move);
    return c;
  });
  const merge = ch('merge');
  to(merge, 1, voice.on(2, 'one observation') - 0.3, 0.8, ease.move);
  to(merge, 2, voice.at(3) + 1.2, 0.6, ease.move); // 2 = gone

  // line 3: below threshold
  const run1 = ch('run1');
  to(run1, 1, voice.at(3) - 0.1, 0.6);
  const blob = ch('blob');
  to(blob, 0.55, voice.at(3) + 0.3, 1.0);
  const s1 = ['challenged', 'travels', 'review actually', 'record is revised'].map((w, k) => {
    const c = ch(`s1-${k}`);
    to(c, 1, voice.on(3, w) - 0.1, 0.5);
    return c;
  });
  tl.tween(pu, 0.25, { at: voice.on(3, 'travels') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(pu, 0.5, { at: voice.on(3, 'review actually') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(pu, 0.75, { at: voice.on(3, 'record') - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(pu, 1.0, { at: voice.on(3, 'propagates') - 0.5, dur: 0.8, ease: ease.move });
  const source = ch('source');
  to(source, 1, voice.on(3, 'engages the source') - 0.1, 0.5, ease.pop);
  const spread = ch('spread');
  tl.tween(spread, 1, { at: voice.on(3, 'propagates') - 0.05, dur: 2.2, ease: ease.linear });
  const distLabel = ch('distLabel');
  to(distLabel, 1, voice.on(3, 'Distortion') - 0.1, 0.5);
  to(blob, 0, voice.on(3, 'metabolized') - 0.1, 1.4, ease.move);
  to(distLabel, 0, voice.on(3, 'metabolized') + 0.6, 0.5, ease.move);
  const live = ch('live');
  to(live, 1, voice.on(3, 'live and scalable') - 0.2, 0.6);
  const run1Out = ch('run1Out');
  to(run1Out, 1, voice.at(4) + 0.5, 0.6, ease.move);
  to(puOn, 0, voice.at(4) + 0.3, 0.4, ease.move);

  // line 4: under the regime
  const run2 = ch('run2');
  to(run2, 1, voice.on(4, 'under the regime') - 0.1, 0.6);
  tl.set(pu, 0, voice.at(4) + 1.0);
  to(blob, 0.5, voice.on(4, 'regime') - 0.1, 0.9);
  to(puOn, 1, voice.on(4, 'The correction') - 0.1, 0.5, ease.pop);
  const s2 = ['received', 'documented', 'overridden', 'as policy'].map((w, k) => {
    const c = ch(`s2-${k}`);
    to(c, 1, voice.on(4, w) - 0.1, 0.5);
    return c;
  });
  tl.tween(pu, 0.25, { at: voice.on(4, 'It is documented') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(pu, 0.5, { at: voice.on(4, 'Then it is') - 0.1, dur: 0.8, ease: ease.move });
  to(puRed, 1, voice.on(4, 'overridden') - 0.1, 0.4);
  const thanks = ch('thanks');
  to(thanks, 1, voice.on(4, 'politely') - 0.2, 0.5);
  const over = ch('over');
  to(over, 1, voice.on(4, 'overridden') - 0.05, 0.5);
  tl.tween(pu, 0.75, { at: voice.on(4, 'override travels') - 0.1, dur: 2.4, ease: ease.move });
  tl.tween(pu, 1.0, { at: voice.on(4, 'coming back') - 0.1, dur: 1.2, ease: ease.move });
  const policyCard = ch('policyCard');
  to(policyCard, 1, voice.on(4, 'as policy') - 0.1, 0.6, ease.pop);
  to(blob, 1, voice.on(4, 'absorbed') - 0.1, 1.6, ease.move);
  const absorbed = ch('absorbed');
  to(absorbed, 1, voice.on(4, 'absorbed') - 0.1, 0.6);
  const fiction = ch('fiction');
  to(fiction, 1, voice.on(4, 'fiction') - 0.1, 0.6, ease.pop);
  const run2Out = ch('run2Out');
  to(run2Out, 1, voice.at(5) + 1.0, 0.6, ease.move);

  // line 5: Table 2, the two rings at its sides
  const sides = ch('sides');
  to(sides, 1, voice.on(5, 'tabulates') - 0.1, 1.1, ease.move);
  const table = ch('table');
  to(table, 1, voice.on(5, 'second table') - 0.1, 0.6);
  const rowWords = ['Challenged', 'Biased', 'Dashboard', 'unchallenged', 'audit', 'correction returned'];
  const rows = rowWords.map((w, k) => {
    const c = ch(`row${k}`);
    to(c, 1, voice.on(5, w) - 0.1, 0.5);
    return c;
  });
  const stateWords = ['below threshold', 'below threshold#2', 'transitional', 'those are'];
  const states = stateWords.map((w, k) => {
    const c = ch(`state${k}`);
    to(c, 1, voice.on(5, w) - 0.1, 0.5);
    return c;
  });
  const tableOut = ch('tableOut');
  to(tableOut, 1, voice.at(6) + 0.4, 0.7, ease.move);

  // line 6: the race
  const race = ch('race');
  to(race, 1, voice.at(6) + 0.6, 0.7);
  const runA = ch('runA');
  tl.tween(runA, 1, { at: voice.on(6, 'distorted outputs') - 0.1, dur: 10.4, ease: (u: number) => u * u * (1.6 - 0.6 * u) });
  const raceLbl = ch('raceLbl');
  to(raceLbl, 1, voice.on(6, 'distorted outputs') - 0.1, 0.5);
  const auth = ch('auth');
  to(auth, 1, voice.on(6, 'acquire authority') - 0.1, 0.6, ease.pop);
  const runB = ch('runB');
  tl.tween(runB, 0.62, { at: voice.on(6, 'revise them') - 0.1, dur: 8.0, ease: ease.linear });
  const notErr = ch('notErr');
  to(notErr, 1, voice.on(6, 'people err') - 0.1, 0.5);
  const notHal = ch('notHal');
  to(notHal, 1, voice.on(6, 'models hallucinate') - 0.1, 0.5);
  const loses = ch('loses');
  to(loses, 1, voice.on(6, 'loses the race') - 0.1, 0.6, ease.pop);
  const raceOut = ch('raceOut');
  to(raceOut, 1, voice.at(7) + 0.4, 0.7, ease.move);

  // line 7: the discipline, and the curtain
  const final = ch('final');
  to(final, 1, voice.at(7) + 0.5, 1.0, ease.move);
  tl.set(geom, END, voice.at(7));
  tl.set(pu, 0, voice.at(7));
  tl.set(puRed, 0, voice.at(7));
  tl.set(reviewDark, 0, voice.at(7));
  const band = ch('band');
  to(band, 1, voice.on(7, 'Do not ask') - 0.1, 0.8);
  const notQ = ch('notQ');
  to(notQ, 1, voice.on(7, 'Do not ask') - 0.1, 0.5);
  const strike = ch('strike');
  to(strike, 1, voice.on(7, 'looks coherent') + 0.2, 0.6, ease.draw);
  const glowBand = ch('glowBand');
  to(glowBand, 1, voice.on(7, 'what it does best') - 0.3, 0.8);
  const butQ = ch('butQ');
  to(butQ, 1, voice.on(7, 'Ask whether') - 0.1, 0.5);
  const person = ch('person');
  to(person, 1, voice.on(7, 'someone inside') - 0.1, 0.6);
  to(puOn, 1, voice.on(7, 'someone inside') + 0.2, 0.5, ease.pop);
  tl.tween(pu, 0.25, { at: voice.on(7, 'make a correction') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(pu, 0.5, { at: voice.on(7, 'travel') - 0.05, dur: 0.8, ease: ease.move });
  const dark = ch('dark');
  to(dark, 1, voice.on(7, 'answer is no') - 0.1, 0.8, ease.move);
  to(reviewDark, 1, voice.on(7, 'answer is no') - 0.1, 0.8, ease.move);
  to(puRed, 1, voice.on(7, 'answer is no') - 0.1, 0.8, ease.move);
  const curtain = ch('curtain');
  to(curtain, 1, voice.on(7, 'the show') - 0.1, 1.2, ease.move);
  const showQ = ch('showQ');
  to(showQ, 1, voice.on(7, 'the show') - 0.1, 0.6);

  return {
    tl, cam, clock, geom, ringIn, pu, puOn, puRed, reviewDark, flaws, flawsOut, each, regime0, rail, operated, q, q5,
    railOut, inject, chips, merge, run1, blob, s1, source, spread, distLabel, live, run1Out, run2, s2, thanks, over,
    policyCard, absorbed, fiction, run2Out, sides, table, rows, states, tableOut, race, raceLbl, runA, auth, runB, notErr, notHal, loses,
    raceOut, final, band, notQ, strike, glowBand, butQ, person, dark, curtain, showQ,
  };
}
const scene = buildScene();
type G = (c: ChannelRef<number>) => number;

// node label placement relative to each node: [dx, dy, anchor]
const NODE_LABEL: [number, number, 'start' | 'middle' | 'end'][] = [
  [0, -48, 'middle'],
  [48, 9, 'start'],
  [0, 66, 'middle'],
  [-48, 9, 'end'],
];
// where each node's state tag sits
const TAG_AT: [number, number, 'start' | 'middle' | 'end'][] = [
  [52, -14, 'start'],
  [0, 66, 'middle'],
  [52, 26, 'start'],
  [0, 66, 'middle'],
];

function Ring({
  geom,
  t,
  o,
  pu,
  puOn,
  puRed,
  reviewDark,
  labels = true,
  tags,
  tagColor,
  big = true,
}: {
  geom: RingGeom;
  t: number;
  o: number;
  pu: number;
  puOn: number;
  puRed: number;
  reviewDark: number;
  labels?: boolean;
  tags?: [string, number][];
  tagColor?: string;
  big?: boolean;
}) {
  if (o <= 0.001) return null;
  const path = `M${geom.x - geom.rx},${geom.y} A${geom.rx},${geom.ry} 0 1 1 ${geom.x + geom.rx},${geom.y} A${geom.rx},${geom.ry} 0 1 1 ${geom.x - geom.rx},${geom.y}`;
  const [px, py] = onRing(geom, pu);
  const pcol = mix(GREEN, RED, puRed);
  const nr = big ? 30 : 20;
  return (
    <g opacity={o}>
      <path d={path} fill="none" stroke="#1e2a3f" strokeWidth={big ? 26 : 16} />
      <path d={path} fill="none" stroke="#56688a" strokeWidth={3} strokeDasharray="2 10" strokeDashoffset={-t * 18} strokeLinecap="round" />
      {/* direction arrows between nodes */}
      {[0.125, 0.375, 0.625, 0.875].map((u) => {
        const [x, y] = onRing(geom, u);
        const [x2, y2] = onRing(geom, u + 0.01);
        return <path key={u} d={ARROW_HEAD} transform={`translate(${x},${y}) rotate(${(Math.atan2(y2 - y, x2 - x) * 180) / Math.PI}) scale(${big ? 1.1 : 0.8})`} fill="#7d8ba3" />;
      })}
      {NODES.map((name, k) => {
        const [x, y] = onRing(geom, k / 4);
        const darkK = k === 2 ? reviewDark : 0;
        const col = mix('#c8d2e2', '#3a4254', darkK);
        return (
          <g key={name}>
            <circle cx={x} cy={y} r={nr + 10} fill={darkK > 0.5 ? '#000' : '#c8d2e2'} opacity={0.08} />
            <circle cx={x} cy={y} r={nr} fill={mix('#18233a', '#0a0d14', darkK)} stroke={col} strokeWidth={3} />
            {labels && (
              <Label
                x={big ? x + NODE_LABEL[k][0] : x}
                y={big ? y + NODE_LABEL[k][1] : y + (k === 0 ? -34 : 52)}
                text={name}
                size={big ? 28 : 24}
                anchor={big ? NODE_LABEL[k][2] : 'middle'}
                color={mix(SOFT, '#6c7891', darkK)}
              />
            )}
            {tags && tags[k] && tags[k][1] > 0.001 && (
              <Label x={x + TAG_AT[k][0]} y={y + TAG_AT[k][1]} text={tags[k][0]} size={24} anchor={TAG_AT[k][2]} color={tagColor ?? GREEN} opacity={tags[k][1]} />
            )}
          </g>
        );
      })}
      {puOn > 0.001 && (
        <g opacity={puOn}>
          <circle cx={px} cy={py} r={big ? 30 : 20} fill={pcol} opacity={0.18} />
          <circle cx={px} cy={py} r={big ? 14 : 10} fill={mix('#eafff5', '#ffe1e1', puRed)} stroke={pcol} strokeWidth={4} />
        </g>
      )}
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const g: G = (c) => s.get(c);
  const t = g(scene.clock);
  const geom = s.get(scene.geom);
  const sides = smooth(g(scene.sides));
  const raceOut = g(scene.raceOut);
  const final = g(scene.final);
  // the main ring leaves for Table 2 and the race, and returns at the end
  const mainO = g(scene.ringIn) * (1 - sides) + final * raceOut;
  const run1 = g(scene.run1) * (1 - g(scene.run1Out));
  const run2 = g(scene.run2) * (1 - g(scene.run2Out));
  const s1 = scene.s1.map((c) => g(c) * run1);
  const s2 = scene.s2.map((c) => g(c) * run2);
  const tags: [string, number][] | undefined =
    run1 > 0.001
      ? [
          ['challenged', s1[0]],
          ['routes it', s1[1]],
          ['reads the source', s1[2]],
          ['record revised', s1[3]],
        ]
      : run2 > 0.001
        ? [
            ['received', s2[0]],
            ['documented', s2[1]],
            ['overridden', s2[2]],
            ['as policy', s2[3]],
          ]
        : undefined;
  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        <radialGradient id={`${ID}-blob`} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor={AMBER_LIT} stopOpacity={0.95} />
          <stop offset="0.6" stopColor={AMBER} stopOpacity={0.7} />
          <stop offset="1" stopColor={EMBER} stopOpacity={0.15} />
        </radialGradient>
        <linearGradient id={`${ID}-curtain`} x1="0" x2="1" y1="0" y2="0">
          {Array.from({ length: 13 }, (_, k) => (
            <stop key={k} offset={k / 12} stopColor={k % 2 ? '#5a0f18' : '#9b1c2c'} />
          ))}
        </linearGradient>
        <linearGradient id={`${ID}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffcf86" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffcf86" stopOpacity={0} />
        </linearGradient>
      </defs>
      <Backdrop id={ID} />
      <Center g={g} t={t} geom={geom} />
      <Ring
        geom={geom}
        t={t}
        o={mainO}
        pu={g(scene.pu)}
        puOn={g(scene.puOn)}
        puRed={g(scene.puRed)}
        reviewDark={g(scene.reviewDark)}
        tags={tags}
        tagColor={run2 > 0.001 ? '#ffc2c2' : '#a8f0cf'}
        big={geom.rx > 220}
      />
      <Flaws g={g} geom={geom} t={t} />
      <Rail g={g} />
      <Runs g={g} t={t} geom={geom} />
      <Table2 g={g} t={t} />
      <Race g={g} t={t} />
      <Finale g={g} t={t} geom={geom} />
    </Camera>
  );
}

function Center({ g, t, geom }: { g: G; t: number; geom: RingGeom }) {
  const blob = g(scene.blob);
  const each = g(scene.each);
  const reg = g(scene.regime0);
  const merge = g(scene.merge);
  const chips = scene.chips.map((c) => g(c));
  const sides = g(scene.sides);
  const r = 70 * blob;
  return (
    <g opacity={1 - sides}>
      {r > 1 && (
        <g>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * Math.PI * 2 + t * 0.4;
            const rr = r * (0.9 + 0.12 * Math.sin(t * 2 + k));
            return <circle key={k} cx={geom.x + Math.cos(a) * r * 0.25} cy={geom.y + Math.sin(a) * r * 0.18} r={rr * 0.8} fill={`url(#${ID}-blob)`} opacity={0.5} />;
          })}
          <circle cx={geom.x} cy={geom.y} r={r * 0.7} fill={`url(#${ID}-blob)`} />
        </g>
      )}
      <Label x={geom.x} y={geom.y - 6} text="each can exist where" size={26} color={SOFT} opacity={each} />
      <Label x={geom.x} y={geom.y + 26} text="correction still works" size={26} color="#a8f0cf" opacity={each} />
      <Label x={geom.x} y={geom.y - 6} text="the regime =" size={28} color={SOFT} opacity={reg} />
      <Label x={geom.x} y={geom.y + 30} text="correction priced out" size={30} color={RED} weight={700} opacity={reg} />
      {/* forces, vectors, thresholds: three chips that merge into one observation */}
      {merge < 1.999 &&
        ['forces', 'vectors', 'thresholds'].map((n, k) => {
          const u = smooth(chips[k]);
          if (u <= 0.001) return null;
          const m = smooth(Math.min(1, merge));
          const x0 = geom.x + (k - 1) * 170;
          const x = lerp(lerp(1300, x0, u), geom.x, m);
          const y = lerp(geom.y - 10, geom.y - 10, m);
          return (
            <g key={n} opacity={u * (1 - m)}>
              <rect x={x - 72} y={y - 24} width={144} height={48} rx={24} fill="#1a2234" stroke="#8da2be" strokeWidth={2} />
              <Label x={x} y={y + 9} text={n} size={24} color={SOFT} />
            </g>
          );
        })}
      {merge > 0.001 && merge < 1.999 && (
        <g opacity={clamp01(merge * 2) * (1 - clamp01(merge - 1))}>
          <circle cx={geom.x} cy={geom.y - 10} r={18} fill={WHITE} />
          <circle cx={geom.x} cy={geom.y - 10} r={34 + 4 * Math.sin(t * 3)} fill="none" stroke={WHITE} strokeWidth={2} opacity={0.6} />
          <Label x={geom.x} y={geom.y + 54} text="one observation" size={28} color={WHITE} weight={700} />
        </g>
      )}
    </g>
  );
}

const FLAW_U = [0.1, 0.36, 0.63, 0.84, 0.95];
const FLAW_NAMES = ['error', 'bias', 'hierarchy', 'hallucination', 'over-optimized metric'];

function Flaws({ g, geom, t }: { g: G; geom: RingGeom; t: number }) {
  const out = g(scene.flawsOut);
  if (out >= 0.999) return null;
  const pu = g(scene.pu);
  return (
    <g opacity={1 - out}>
      {FLAW_NAMES.map((n, k) => {
        const a = g(scene.flaws[k]);
        if (a <= 0.001) return null;
        const [x, y] = onRing(geom, FLAW_U[k]);
        // light up as the pulse passes straight through
        const d = Math.abs(((pu - FLAW_U[k]) % 1 + 1) % 1);
        const hit = d < 0.06 ? 1 - d / 0.06 : 0;
        const ox = x - geom.x;
        const oy = y - geom.y;
        const len = Math.hypot(ox / geom.rx, oy / geom.ry) || 1;
        const lx = geom.x + (ox / len) * 1.32;
        const ly = geom.y + (oy / len) * 1.42;
        return (
          <g key={n} opacity={clamp01(a * 2)}>
            <circle cx={x} cy={y} r={lerp(4, 12, smooth(a)) + 4 * hit} fill={AMBER} stroke="#2a1d08" strokeWidth={2} />
            <Label x={lx} y={ly + 8 + Math.sin(t + k) * 2} text={n} size={26} color={AMBER_LIT} anchor={ox > 30 ? 'start' : ox < -30 ? 'end' : 'middle'} />
          </g>
        );
      })}
    </g>
  );
}

function Rail({ g }: { g: G }) {
  const rail = g(scene.rail);
  const out = smooth(g(scene.railOut));
  if (rail <= 0.001 || out >= 0.999) return null;
  const q = scene.q.map((c) => g(c));
  const q5 = g(scene.q5);
  const QS = ['Channels usable in practice?', 'Dissent carries a local cost?', 'Authority gained by routing?', 'Evaluators read signals it shaped?'];
  const X0 = 600;
  const W = 620;
  return (
    <g opacity={rail * (1 - out)}>
      <Label x={X0} y={96} text="as operated," size={28} anchor="start" color={WHITE} weight={700} opacity={g(scene.operated)} />
      <Label x={X0 + 184} y={96} text="not as chartered" size={28} anchor="start" color={DIM} weight={500} opacity={g(scene.operated)} />
      {[...QS, 'Would a correction be absorbed?'].map((txt, k) => {
        const lit = k < 4 ? q[k] : q5;
        const y = 150 + k * 72;
        const isFive = k === 4;
        return (
          <g key={k} transform={isFive ? `translate(${X0 + W / 2},${y}) scale(${lerp(1, 1.06, smooth(q5))}) translate(${-(X0 + W / 2)},${-y})` : undefined}>
            <rect x={X0} y={y - 28} width={W} height={56} rx={12} fill={mix('#0f1624', isFive ? '#3a2a10' : '#1a2438', lit)} stroke={mix('#2a3650', isFive ? AMBER : '#8da2be', lit)} strokeWidth={2} />
            <text x={X0 + 22} y={y + 9} fontSize={26} fontWeight={800} fontFamily={ui} fill={mix('#56627a', isFive ? AMBER_LIT : WHITE, lit)}>
              {k + 1}
            </text>
            <Label x={X0 + 52} y={y + 9} text={txt} size={26} anchor="start" color={isFive ? AMBER_LIT : SOFT} weight={600} opacity={clamp01(lit * 1.5)} />
          </g>
        );
      })}
    </g>
  );
}

function Runs({ g, t, geom }: { g: G; t: number; geom: RingGeom }) {
  const q5 = g(scene.q5) * smooth(g(scene.railOut)) * (1 - g(scene.sides));
  const run1 = g(scene.run1) * (1 - g(scene.run1Out));
  const run2 = g(scene.run2) * (1 - g(scene.run2Out));
  const inject = g(scene.inject);
  const source = g(scene.source) * run1;
  const spread = g(scene.spread) * (run1 > 0 ? 1 : 0);
  const distL = g(scene.distLabel) * run1;
  const live = g(scene.live) * run1;
  const thanks = g(scene.thanks) * run2;
  const over = g(scene.over) * run2;
  const pcard = g(scene.policyCard) * run2;
  const absorbed = g(scene.absorbed) * run2;
  const [tx, ty] = onRing(geom, 0);
  const [rx, ry] = onRing(geom, 0.5);
  const [lx, ly] = onRing(geom, 0.75);
  return (
    <g>
      {/* the question this experiment answers stays at the top left */}
      <Label x={60} y={70} text="5 · would a correction be absorbed?" size={26} anchor="start" color={AMBER_LIT} opacity={q5} />
      {/* the injection: a bright ring closing in on the top node */}
      {inject > 0.001 && inject < 0.999 && <circle cx={tx} cy={ty} r={lerp(90, 16, smooth(inject))} fill="none" stroke={WHITE} strokeWidth={3} opacity={1 - inject} />}
      <Label x={tx + 52} y={ty - 2} text="one principled correction" size={24} anchor="start" color={WHITE} opacity={clamp01(inject * 2) * (1 - g(scene.run1)) * (1 - g(scene.sides))} />
      {/* run 1 */}
      <Label x={1220} y={70} text="below threshold" size={30} anchor="end" color={GREEN} weight={700} opacity={run1} />
      {source > 0.001 && (
        <g transform={`translate(${rx - 110},${ry - 16}) rotate(-6)`} opacity={source}>
          <rect x={-30} y={-38} width={60} height={76} rx={4} fill="#e9e4d8" />
          {[0, 1, 2, 3].map((k) => (
            <line key={k} x1={-20} x2={k === 3 ? 4 : 20} y1={-22 + k * 14} y2={-22 + k * 14} stroke="#8b8574" strokeWidth={3} />
          ))}
        </g>
      )}
      {spread > 0.001 && spread < 0.999 && (
        <g>
          {Array.from({ length: 16 }, (_, k) => {
            const a = (k / 16) * Math.PI * 2;
            const d = lerp(geom.rx * 0.95, geom.rx * 1.5, spread);
            return <circle key={k} cx={geom.x + Math.cos(a) * d} cy={geom.y + Math.sin(a) * d * (geom.ry / geom.rx)} r={6} fill={GREEN} opacity={bump(spread)} />;
          })}
        </g>
      )}
      <Label x={geom.x} y={geom.y + 8} text="distortion" size={28} color={WHITE} weight={800} opacity={distL * clamp01(g(scene.blob) * 3)} />
      <Label x={geom.x} y={geom.y - 4} text="correction:" size={26} color={SOFT} opacity={live} />
      <Label x={geom.x} y={geom.y + 30} text="live and scalable" size={30} color={GREEN} weight={700} opacity={live} />
      {/* run 2 */}
      <Label x={1220} y={70} text="under the regime" size={30} anchor="end" color={RED} weight={700} opacity={run2} />
      {thanks > 0.001 && (
        <g transform={`translate(${tx - 120},${ty + 6}) rotate(-8)`} opacity={thanks * (1 - over)}>
          <rect x={-70} y={-20} width={140} height={40} rx={8} fill="#123528" stroke={GREEN} strokeWidth={2} />
          <text y={8} textAnchor="middle" fontSize={22} fontWeight={700} fontFamily={ui} fill="#a8f0cf">
            thank you
          </text>
        </g>
      )}
      <Stamp x={rx - 150} y={ry - 4} text="overridden" color={RED} u={over} size={26} rotate={-8} />
      {pcard > 0.001 && (
        <g opacity={pcard} transform={`translate(${lx - 30},${ly - 70}) scale(${lerp(0.5, 1, smooth(pcard))})`}>
          <rect x={-30} y={-38} width={60} height={76} rx={4} fill="#e9e4d8" />
          {[0, 1, 2].map((k) => (
            <line key={k} x1={-20} x2={20} y1={-24 + k * 13} y2={-24 + k * 13} stroke="#8b8574" strokeWidth={3} />
          ))}
          <circle cx={10} cy={20} r={12} fill={RED} stroke={RED_DEEP} strokeWidth={2} />
        </g>
      )}
      <Label x={geom.x} y={geom.y + 10} text="the fiction" size={30} color={WHITE} weight={800} opacity={run2 * g(scene.fiction)} />
      <Label x={1220} y={110} text="absorbed, not lost" size={28} anchor="end" color={AMBER_LIT} opacity={absorbed} />
    </g>
  );
}

const T2: { cfg: string; state: number }[] = [
  { cfg: 'Challenged and corrected', state: 0 },
  { cfg: 'Biased, dissent protected', state: 0 },
  { cfg: 'Dashboard gaming, escalation intact', state: 1 },
  { cfg: 'Fluent summary unchallenged', state: 2 },
  { cfg: 'Audit certifies own proxies', state: 2 },
  { cfg: 'Correction returned as policy', state: 2 },
];
const STATE_TXT = ['Below threshold', 'Transitional risk', 'AEI-consistent'];
const STATE_COL = [GREEN, AMBER, RED];

function Table2({ g, t }: { g: G; t: number }) {
  const sides = smooth(g(scene.sides));
  const out = smooth(g(scene.tableOut));
  if (sides <= 0.001 || out >= 0.999) return null;
  const table = g(scene.table);
  const rows = scene.rows.map((c) => g(c));
  const st = scene.states.map((c) => g(c));
  const stateShown = (k: number) => (k === 0 ? st[0] : k === 1 ? st[1] : k === 2 ? st[2] : st[3]);
  const left: RingGeom = { x: lerp(640, 135, sides), y: 300, rx: lerp(300, 78, sides), ry: lerp(152, 60, sides) };
  const right: RingGeom = { x: lerp(640, 1145, sides), y: 300, rx: lerp(300, 78, sides), ry: lerp(152, 60, sides) };
  const lapL = (t * 0.35) % 1;
  const lapR = Math.min(0.5, (t * 0.35) % 1);
  return (
    <g opacity={1 - out}>
      <Ring geom={left} t={t} o={sides} pu={lapL} puOn={1} puRed={0} reviewDark={0} labels={false} big={false} />
      <Ring geom={right} t={t} o={sides} pu={lapR} puOn={1} puRed={1} reviewDark={1} labels={false} big={false} />
      <g opacity={table}>
        <Label x={260} y={110} text="observed configuration" size={24} anchor="start" color={DIM} weight={500} />
        <Label x={790} y={110} text="regime state" size={24} anchor="start" color={DIM} weight={500} />
        <line x1={250} x2={1030} y1={124} y2={124} stroke="#3a4963" strokeWidth={1.5} />
        {T2.map((r, k) => {
          const a = rows[k];
          if (a <= 0.001) return null;
          const y = 166 + k * 58;
          const sOn = stateShown(Math.min(3, k < 3 ? k : 3));
          const col = STATE_COL[r.state];
          return (
            <g key={k} opacity={a} transform={`translate(${lerp(-16, 0, smooth(a))},0)`}>
              <rect x={250} y={y - 26} width={780} height={50} rx={8} fill={mix('#121a2a', r.state === 2 ? RED_DEEP : r.state === 1 ? '#2a1d08' : GREEN_DEEP, sOn * 0.8)} />
              <rect x={250} y={y - 26} width={8} height={50} rx={3} fill={col} opacity={sOn} />
              <Label x={274} y={y + 9} text={r.cfg} size={26} anchor="start" color={SOFT} />
              <Label x={790} y={y + 9} text={STATE_TXT[r.state]} size={26} anchor="start" color={col} weight={700} opacity={sOn} />
            </g>
          );
        })}
        <Label x={640} y={530} text="AEI-consistent = the regime" size={26} color="#ffc2c2" opacity={st[3]} />
      </g>
      <CornerTag text="the paper’s Table 2, abridged" x={1236} y={562} opacity={table} />
    </g>
  );
}

function Race({ g, t }: { g: G; t: number }) {
  const race = g(scene.race);
  const out = g(scene.raceOut);
  if (race <= 0.001 || out >= 0.999) return null;
  const a = g(scene.runA);
  const b = g(scene.runB);
  const auth = g(scene.auth);
  const X0 = 170;
  const X1 = 1120;
  const yA = 230;
  const yB = 380;
  const xa = lerp(X0, X1, a);
  const xb = lerp(X0, X1, b);
  return (
    <g opacity={race * (1 - out)}>
      {[yA, yB].map((y) => (
        <g key={y}>
          <rect x={X0 - 30} y={y - 44} width={X1 - X0 + 80} height={88} rx={44} fill="#101828" stroke="#2a3650" strokeWidth={2} />
          <line x1={X0} x2={X1 + 20} y1={y} y2={y} stroke="#2a3650" strokeWidth={2} strokeDasharray="10 12" strokeDashoffset={-t * 30} />
        </g>
      ))}
      {/* the finish */}
      <line x1={X1} x2={X1} y1={yA - 60} y2={yB + 60} stroke={WHITE} strokeWidth={4} strokeDasharray="8 8" />
      <path d={`M${X1},${yA - 60} l40,12 l-40,12 Z`} fill={WHITE} />
      {/* authority + persistence: a long solid trail */}
      {a > 0.001 && (
        <g>
          <line x1={X0} x2={xa} y1={yA} y2={yA} stroke={EMBER} strokeWidth={14} strokeLinecap="round" opacity={0.55} />
          <SummaryCard x={xa} y={yA} w={120} h={70} label="" glow={0.6} settled={clamp01(a * 1.5)} />
          {auth > 0.001 && (
            <g transform={`translate(${xa + 52},${yA - 30}) scale(${lerp(0.3, 1, smooth(auth))})`} opacity={clamp01(auth * 2)}>
              <circle r={18} fill="#d4a017" />
              <path d="M0,-9 L2.6,-3 L9,-3 L4,1 L6,7.5 L0,4 L-6,7.5 L-4,1 L-9,-3 L-2.6,-3 Z" fill="#7a5a08" />
            </g>
          )}
        </g>
      )}
      <Label x={X0} y={yA - 60} text="distorted output: authority + persistence" size={26} anchor="start" color={AMBER_LIT} opacity={g(scene.raceLbl)} />
      {/* revision, always behind */}
      <circle cx={xb} cy={yB} r={18} fill={GREEN} opacity={b > 0 ? 1 : 0.4} />
      <circle cx={xb} cy={yB} r={32} fill={GREEN} opacity={0.15} />
      <Label x={X0} y={yB + 72} text="revision" size={28} anchor="start" color={GREEN} weight={700} />
      {/* not these */}
      <Label x={760} y={yB + 72} text="people err" size={26} color={DIM} strike={clamp01(g(scene.notErr) * 1.5 - 0.3)} opacity={g(scene.notErr)} />
      <Label x={1010} y={yB + 72} text="models hallucinate" size={26} color={DIM} strike={clamp01(g(scene.notHal) * 1.5 - 0.3)} opacity={g(scene.notHal)} />
      <Label x={640} y={116} text="revision loses the race" size={40} color={WHITE} weight={800} opacity={g(scene.loses)} />
    </g>
  );
}

function Finale({ g, t, geom }: { g: G; t: number; geom: RingGeom }) {
  const final = g(scene.final);
  if (final <= 0.001) return null;
  const band = g(scene.band);
  const glow = g(scene.glowBand);
  const person = g(scene.person);
  const curtain = smooth(g(scene.curtain));
  const dark = g(scene.dark);
  const top = geom.y - geom.ry;
  const X = 890;
  return (
    <g>
      {/* the polished top band: what the audience sees */}
      {band > 0.001 && (
        <g opacity={band}>
          <rect x={geom.x - geom.rx - 30} y={top - 70} width={2 * geom.rx + 60} height={50} rx={12} fill="#2a2010" stroke={mix('#5a4422', AMBER_LIT, glow)} strokeWidth={2} />
          <rect x={geom.x - geom.rx - 30} y={top - 20} width={2 * geom.rx + 60} height={120} fill={`url(#${ID}-band)`} opacity={0.4 + 0.6 * glow} />
          {Array.from({ length: 7 }, (_, k) => {
            const x = geom.x - geom.rx + ((k * ((2 * geom.rx) / 7) + t * 40) % (2 * geom.rx));
            return <rect key={k} x={x - 26} y={top - 60} width={52} height={30} rx={5} fill="#1b2433" stroke="#53647f" />;
          })}
        </g>
      )}
      {/* the person inside, holding a correction */}
      {person > 0.001 && (
        <g opacity={person}>
          <Person x={geom.x} y={geom.y + 60} s={0.9} color="#a8f0cf" />
          <Label x={geom.x} y={geom.y + 96} text="someone inside" size={24} color="#a8f0cf" />
        </g>
      )}
      {dark > 0.001 && (
        <g opacity={dark}>
          <Label x={geom.x - 50} y={geom.y + geom.ry + 9} anchor="end" text="stops here" size={26} color="#ffc2c2" />
        </g>
      )}
      {/* the curtain comes down over the show */}
      {curtain > 0.001 && (
        <g>
          {[0, 1].map((side) => {
            const w = geom.rx + 40;
            const x = side === 0 ? geom.x - w : geom.x;
            const h = lerp(0, top + 70 - 40, curtain);
            return (
              <g key={side}>
                <rect x={x} y={40} width={w} height={h} fill={`url(#${ID}-curtain)`} />
                <path d={`M${x},${40 + h} q${w / 6},16 ${w / 3},0 q${w / 6},16 ${w / 3},0 q${w / 6},16 ${w / 3},0`} fill="#7a1420" />
              </g>
            );
          })}
          <rect x={geom.x - geom.rx - 40} y={34} width={2 * geom.rx + 80} height={16} rx={4} fill="#c49a3a" />
        </g>
      )}
      <Label x={X} y={190} text="Not: does it look coherent?" size={28} anchor="start" color={SOFT} strike={g(scene.strike)} opacity={g(scene.notQ)} />
      <Label x={X} y={270} text="But: can a correction" size={30} anchor="start" color="#a8f0cf" weight={700} opacity={g(scene.butQ)} />
      <Label x={X} y={306} text="still travel?" size={30} anchor="start" color="#a8f0cf" weight={700} opacity={g(scene.butQ)} />
      <Label x={X} y={392} text="If not: the show" size={30} anchor="start" color="#ffc2c2" weight={700} opacity={g(scene.showQ)} />
      <Label x={X} y={428} text="is already running" size={30} anchor="start" color="#ffc2c2" weight={700} opacity={g(scene.showQ)} />
    </g>
  );
}

export const vizScene = () => scene;
