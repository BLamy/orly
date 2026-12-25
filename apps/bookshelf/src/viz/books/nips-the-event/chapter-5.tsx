// The Event, chapter 5: one band of kind numbers split into four ranges, the relay's shelf split into four bins
// beneath it; events drop into the bin of their range and each bin keeps them by its own rule.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import { DIM, FONT, GREEN, INK, Label, MONO, VIOLET, breathe, clamp, lerp, mix } from './cast';

const voice = voiceTrack(recording);
const on = voice.on;

// ───────────────────────── the four ranges (NIP-01 conventions) ─────────────────────────

const BAND = { x: 80, y: 100, w: 1120, h: 50 };
const KMAX = 40000;
const kx = (k: number) => BAND.x + (k / KMAX) * BAND.w;
const RANGES = [
  { name: 'regular', from: 0, to: 10000, label: '0–9999', color: '#38bdf8' },
  { name: 'replaceable', from: 10000, to: 20000, label: '10000–19999', color: '#2dd4bf' },
  { name: 'ephemeral', from: 20000, to: 30000, label: '20000–29999', color: '#cbd5e1' },
  { name: 'addressable', from: 30000, to: 40000, label: '30000–39999', color: '#f0abfc' },
];
const BIN_TOP = 206;
const BIN_BOT = 478;
const binX = (i: number) => kx(RANGES[i].from) + 12;
const BIN_W = (BAND.w / 4) - 24;
const binCx = (i: number) => binX(i) + BIN_W / 2;
const CARD_W = BIN_W - 24;
const CARD_H = 42;
const slotY = (i: number) => BIN_BOT - 12 - CARD_H / 2 - i * (CARD_H + 5);

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  // tie-break: look closely at the replaceable bin
  tl.tween(cam, { x: 560, y: 320, k: 1.55 }, { at: voice.at(3) - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 575, y: 318, k: 1.62 }, { at: voice.at(3) + 0.9, dur: voice.end(3) - voice.at(3) - 0.8, ease: ease.linear });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(3) + 0.2, dur: 1.1, ease: ease.move });
  // addresses: look closely at the addressable bin
  tl.tween(cam, { x: 850, y: 330, k: 1.5 }, { at: on(5, 'add') - 0.2, dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.end(6) + 0.15, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 640, y: 320, k: 1.03 }, { at: on(7, 'Four'), dur: 6, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

const win = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));
const flash = (t: number, at: number, dur = 0.8) => (t < at || t > at + dur ? 0 : Math.sin(((t - at) / dur) * Math.PI));

function Card({ x, y, l1, l2, color, opacity = 1, k = 1, glow = 0, ghost = 0 }: { x: number; y: number; l1: string; l2?: string; color: string; opacity?: number; k?: number; glow?: number; ghost?: number }) {
  if (opacity < 0.01) return null;
  if (ghost >= 1) {
    return <rect x={x - CARD_W / 2} y={y - CARD_H / 2} width={CARD_W} height={CARD_H} rx={9} fill="none" stroke={color} strokeWidth={1.6} strokeDasharray="5 5" opacity={opacity} />;
  }
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      {glow > 0.01 && <rect x={-CARD_W / 2 - 8} y={-CARD_H / 2 - 8} width={CARD_W + 16} height={CARD_H + 16} rx={14} fill={color} opacity={0.18 * glow} />}
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={9} fill={mix('#0d1526', color, 0.16)} stroke={color} strokeWidth={2.2} />
      <text x={-CARD_W / 2 + 12} y={l2 ? -3 : 7} fontFamily={MONO} fontSize={20} fontWeight={600} fill={INK}>
        {l1}
      </text>
      {l2 && (
        <text x={-CARD_W / 2 + 12} y={18} fontFamily={MONO} fontSize={20} fill={color}>
          {l2}
        </text>
      )}
    </g>
  );
}

/** a card that falls from its range on the band into a slot of its bin */
const drop = (t: number, at: number, bin: number, slot: number, fromK?: number, dur = 0.9) => {
  const u = win(t, at, dur);
  const x0 = fromK !== undefined ? kx(fromK) + 60 : binCx(bin);
  return { x: lerp(x0, binCx(bin), u), y: lerp(BAND.y + BAND.h + 10, slotY(slot), u), op: clamp((t - at) / 0.2), landed: u >= 1, u };
};

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── line 0 ──
  const kindIn = win(t, on(0, 'kind') - 0.1, 0.6, ease.pop);
  const unroll = win(t, on(0, 'numeric') - 0.1, 1.2);
  const split = win(t, on(0, 'range'), 0.9);
  const binsIn = win(t, on(0, 'how') - 0.1, 0.9, ease.enter);
  const note = win(t, on(0, 'range') + 0.6, 0.5, ease.enter);

  // ── line 7 ──
  const rule = (i: number) => win(t, on(7, ['Keep', 'Keep#2', 'Keep#3', 'Keep#4'][i]) - 0.1, 0.5);
  const rangesGlow = win(t, on(7, 'set') - 0.1, 0.6) * (1 - win(t, on(7, 'nip') - 0.2, 0.8) * 0.5);
  const nip = win(t, on(7, 'nip') - 0.1, 0.7, ease.enter);

  // which range is being talked about
  const focusRange = [
    Math.max(win(t, on(1, 'Regular') - 0.1, 0.5) * (1 - win(t, voice.end(1) + 0.1, 0.5)), rule(0) * (1 - rule(1))),
    Math.max(win(t, on(2, 'Replaceable') - 0.1, 0.5) * (1 - win(t, voice.end(3) + 0.1, 0.5)), rule(1) * (1 - rule(2))),
    Math.max(win(t, on(4, 'twenty') - 0.1, 0.5) * (1 - win(t, voice.end(4) + 0.1, 0.5)), rule(2) * (1 - rule(3))),
    Math.max(win(t, on(5, 'thirty') - 0.1, 0.5) * (1 - win(t, voice.end(6) + 0.1, 0.5)), rule(3) * (1 - win(t, on(7, 'Four'), 0.5))),
  ];

  // ── line 1: regular, keep every one ──
  const regCards = [
    { at: on(1, 'text') - 0.1, l1: 'k1 · note', k: 1 },
    { at: on(1, 'reposts') - 0.1, l1: 'k6 · repost', k: 6 },
    { at: on(1, 'notes#2') - 0.4, l1: 'k1 · note', k: 1 },
    { at: on(1, 'arrive') - 0.1, l1: 'k1 · note', k: 1 },
  ];
  const arrive = regCards.filter((c, i) => c.k === 1 && t >= c.at + 0.9 && i >= 0).length;
  const stay = win(t, on(1, 'stay'), 0.4, ease.enter);
  const history = win(t, on(1, 'History') - 0.1, 1.0, ease.draw);

  // ── line 2–3: replaceable, keep the latest ──
  const p1 = drop(t, on(2, 'zero') - 0.2, 1, 0, 0);
  const f1 = drop(t, on(2, 'three') - 0.2, 1, 1, 3);
  const p2 = drop(t, on(2, 'Publish') - 0.1, 1, 0, 0, 1.0);
  const vanish = win(t, on(2, 'allowed') - 0.1, 0.9);
  // tie: two with the very same timestamp
  const tieIn = win(t, on(3, 'very') - 0.2, 0.8, ease.enter);
  const tieWin = win(t, on(3, 'lowest') - 0.05, 0.7);
  const tieLand = win(t, on(3, 'wins') + 0.1, 0.9);
  const agree = win(t, on(3, 'every') - 0.1, 0.6, ease.enter);
  const tieOut = win(t, voice.end(3) + 0.1, 0.6);

  // ── line 4: ephemeral ──
  const ephFall = win(t, on(4, 'Ephemeral') - 0.05, 1.4);
  const ephCross = win(t, on(4, 'cross') - 0.1, 1.4, ease.linear);
  const ephGone = win(t, on(4, 'not#2') - 0.1, 0.6);
  const ephRule = win(t, on(4, 'not') - 0.1, 0.5, ease.enter);

  // ── line 5–6: addressable ──
  const a1 = drop(t, on(5, 'd') - 0.2, 3, 0, 30023);
  const coord = (w: string) => win(t, on(5, w) - 0.05, 0.4, ease.enter);
  const a2 = drop(t, on(5, 'edit') - 0.3, 3, 0, 30023, 0.9);
  const stable = win(t, on(5, 'stable') - 0.05, 0.5, ease.enter);
  const b1 = drop(t, on(6, 'different') - 0.1, 3, 1, 30023);
  const b2 = drop(t, on(6, 'history') - 0.4, 3, 1, 30023, 0.8);
  const bracket = win(t, on(6, 'Kind') - 0.1, 0.8, ease.draw);
  const living = win(t, on(6, 'name') - 0.1, 0.5, ease.enter);

  const ranges = RANGES.map((r, i) => {
    const x0 = lerp(640, kx(r.from), unroll);
    const x1 = lerp(640, kx(r.to), unroll);
    return { ...r, x0, x1, i };
  });

  return (
    <Camera {...s.get(scene.cam)}>
      <defs>
        {RANGES.map((r, i) => (
          <linearGradient key={i} id={`nips-the-event-5-bin-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={r.color} stopOpacity={0.02} />
            <stop offset="1" stopColor={r.color} stopOpacity={0.16} />
          </linearGradient>
        ))}
        <linearGradient id="nips-the-event-5-band" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.25} />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
        </linearGradient>
      </defs>

      {/* the band of kind numbers */}
      {unroll > 0.01 && (
        <g>
          {ranges.map((r) => {
            const lit = Math.max(focusRange[r.i], rangesGlow);
            const fill = mix('#1e293b', r.color, split * (0.45 + 0.4 * lit));
            return (
              <g key={r.name}>
                <rect x={r.x0 + 2} y={BAND.y} width={Math.max(0, r.x1 - r.x0 - 4)} height={BAND.h} rx={10} fill={fill} />
                <rect x={r.x0 + 2} y={BAND.y} width={Math.max(0, r.x1 - r.x0 - 4)} height={BAND.h} rx={10} fill="url(#nips-the-event-5-band)" />
                {lit > 0.01 && <rect x={r.x0 - 4} y={BAND.y - 6} width={r.x1 - r.x0 + 8} height={BAND.h + 12} rx={14} fill="none" stroke={r.color} strokeWidth={3} opacity={lit} />}
                <text x={(r.x0 + r.x1) / 2} y={BAND.y + 33} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={700} fill="#0b1220" opacity={split}>
                  {r.label}
                </text>
                <text x={(r.x0 + r.x1) / 2} y={BAND.y + BAND.h + 38} textAnchor="middle" fontFamily={FONT} fontSize={30} fontWeight={700} fill={r.color} opacity={split}>
                  {r.name}
                </text>
              </g>
            );
          })}
          {/* the exceptions at the left end: kinds 0 and 3 are replaceable */}
          <g opacity={note}>
            <rect x={BAND.x + 2} y={BAND.y - 4} width={6} height={BAND.h + 8} rx={2} fill={RANGES[1].color} />
            <Label x={BAND.x} y={BAND.y - 16} text="0 and 3 are replaceable" size={20} color={RANGES[1].color} anchor="start" weight={600} />
            <Label x={BAND.x + BAND.w} y={BAND.y - 16} text="a convention" size={20} color={DIM} anchor="end" weight={500} />
          </g>
        </g>
      )}
      {/* the kind, glowing, before the band unrolls out of it */}
      {kindIn > 0.01 && unroll < 1 && (
        <g opacity={kindIn * (1 - unroll)}>
          <circle cx={640} cy={BAND.y + 25} r={90} fill="#38bdf8" opacity={0.1} />
          <Label x={640} y={BAND.y + 44} text="kind" size={56} color="#ffffff" weight={800} />
        </g>
      )}
      {/* where kind lives: one field of an example event, lit, before the band takes over */}
      {(() => {
        const inn = win(t, on(0, 'kind') + 0.3, 0.7, ease.enter);
        const lit = win(t, on(0, 'event') - 0.1, 0.5);
        const out = win(t, on(0, 'numeric') - 0.1, 0.8);
        if (inn < 0.01 || out >= 1) return null;
        const y = 330 + 20 * (1 - inn) - 40 * out;
        const half = 72;
        return (
          <g opacity={inn * (1 - out)}>
            <path d={`M640,${y - 34} L640,${BAND.y + 25 + 92}`} stroke="#38bdf8" strokeWidth={2.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - lit} opacity={0.8} />
            <rect x={640 - half} y={y - 30} width={half * 2} height={42} rx={8} fill="#38bdf8" opacity={0.08 + 0.17 * lit + 0.05 * breathe(t, 1.4)} />
            <text x={640 - half - 8} y={y} fontFamily={MONO} fontSize={26} fill={DIM} textAnchor="end">{'{ "pubkey": "8e0d…",'}</text>
            <text x={640} y={y} fontFamily={MONO} fontSize={26} fill={mix(INK, '#38bdf8', lit)} fontWeight={700} textAnchor="middle">{'"kind": 1'}</text>
            <text x={640 + half + 8} y={y} fontFamily={MONO} fontSize={26} fill={DIM}>{', "content": "GM nostr" }'}</text>
            <Label x={640} y={y + 52} text="an example event" size={20} color={DIM} weight={500} opacity={lit} />
          </g>
        );
      })()}
      <Label x={640} y={72} text="NIP-01" size={40} color={INK} weight={800} opacity={nip} />

      {/* the relay's shelf and its four bins */}
      {binsIn > 0.01 && (
        <g opacity={binsIn}>
          <rect x={BAND.x - 10} y={BIN_BOT + 4} width={BAND.w + 20} height={10} rx={5} fill={VIOLET} opacity={0.7} />
          <Label x={BAND.x - 4} y={BIN_BOT + 44} text="relay" size={26} color={VIOLET} anchor="start" />
          <Label x={BAND.x + BAND.w} y={BIN_BOT + 42} text="example events" size={20} color={DIM} anchor="end" weight={500} opacity={win(t, on(1, 'text'), 0.5, ease.enter) * (1 - win(t, voice.at(3) - 0.4, 0.4) + win(t, voice.end(3) + 0.4, 0.5)) * (1 - win(t, on(5, 'add') - 0.4, 0.4) + win(t, voice.end(6) + 0.4, 0.5))} />
          {RANGES.map((r, i) => {
            const lit = focusRange[i];
            const x = binX(i);
            return (
              <g key={r.name} transform={`translate(0,${(1 - binsIn) * 20})`}>
                <path d={`M${x},${BIN_TOP} V${BIN_BOT} H${x + BIN_W} V${BIN_TOP}`} fill={`url(#nips-the-event-5-bin-${i})`} stroke={r.color} strokeWidth={2.5 + lit * 1.5} strokeOpacity={0.55 + 0.45 * lit} strokeLinejoin="round" />
              </g>
            );
          })}
        </g>
      )}

      {/* rule labels at the top of each bin */}
      {(() => {
        const rows = [
          { i: 0, a: 'keep every one', b: `${arrive} arrive${stay > 0.5 ? ` → ${arrive} stay` : ''}`, at: on(1, 'simply'), bAt: on(1, 'Three') },
          { i: 1, a: 'keep the latest', b: 'per author + kind', at: on(2, 'keep'), bAt: on(2, 'per') },
          { i: 2, a: 'keep none', b: 'not expected to be stored', at: on(4, 'not') - 0.1, bAt: on(4, 'expected') },
          { i: 3, a: 'keep the latest', b: 'per kind + pubkey + d', at: on(5, 'keeps'), bAt: on(5, 'per') },
        ];
        return rows.map((r) => {
          const a = Math.max(win(t, r.at - 0.05, 0.5, ease.enter), rule(r.i));
          const b = r.i === 0 ? (arrive > 0 && t >= r.bAt - 0.1 ? 1 : 0) * (1 - rule(0)) : win(t, r.bAt - 0.05, 0.5, ease.enter);
          const lit = Math.max(focusRange[r.i], rule(r.i) * (1 - win(t, on(7, 'Four'), 0.5)));
          return (
            <g key={r.i}>
              <Label x={binCx(r.i)} y={BIN_TOP + 32} text={r.a} size={24} color={mix(RANGES[r.i].color, '#ffffff', lit * 0.4)} weight={800} opacity={a} />
              {r.i !== 3 || coord('per') <= 0.01 ? (
                <Label x={binCx(r.i)} y={BIN_TOP + 60} text={r.b} size={r.i === 2 ? 20 : 22} color={INK} weight={500} opacity={b} />
              ) : (
                <Label x={binCx(r.i)} y={BIN_TOP + 60} size={22} color={INK} weight={500} opacity={b}>
                  {'per '}
                  <tspan opacity={coord('kind')}>kind</tspan>
                  <tspan opacity={coord('author')}>{' + pubkey'}</tspan>
                  <tspan opacity={coord('d#2')}>{' + d'}</tspan>
                </Label>
              )}
            </g>
          );
        });
      })()}

      {/* line 1: regular events pile up */}
      {regCards.map((c, i) => {
        const d = drop(t, c.at, 0, i, c.k * 1000 + 600);
        return <Card key={i} x={d.x} y={d.y} l1={c.l1} color={RANGES[0].color} opacity={d.op} glow={flash(t, c.at + 0.9, 0.7)} />;
      })}
      {history > 0.01 && (
        <g opacity={history * (1 - win(t, voice.end(1) + 0.3, 0.6))}>
          <path d={`M${binX(0) - 18},${slotY(0) + 20} V${slotY(3) - 26}`} stroke={RANGES[0].color} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - history} />
          <path d={`M${binX(0) - 26},${slotY(3) - 14} l8,-12 l8,12`} fill="none" stroke={RANGES[0].color} strokeWidth={3} opacity={history >= 0.99 ? 1 : 0} />
          <g transform={`translate(${binX(0) - 30},${(slotY(0) + slotY(3)) / 2}) rotate(-90)`}>
            <Label x={0} y={0} text="history" size={22} color={RANGES[0].color} />
          </g>
        </g>
      )}

      {/* line 2: profile and follow list, newest per author and kind */}
      {(() => {
        const c = RANGES[1].color;
        const oldOp = p1.op * (1 - vanish);
        const oldY = p1.y + vanish * 30;
        const tieLose = tieWin;
        return (
          <g>
            {t >= on(2, 'zero') - 0.2 && <Card x={p1.x + vanish * 40} y={oldY} l1="k0 · profile" l2="v1" color={c} opacity={oldOp} />}
            {t >= on(2, 'three') - 0.2 && <Card x={f1.x} y={f1.y} l1="k3 · follows" l2="v1" color={c} opacity={f1.op} glow={flash(t, on(2, 'three') + 0.7, 0.7)} />}
            {t >= on(2, 'Publish') - 0.1 && (
              <Card x={p2.x + tieLand * 40} y={p2.y + tieLand * 30} l1="k0 · profile" l2="v2" color={c} opacity={p2.op * (1 - tieLand)} glow={flash(t, on(2, 'Publish') + 0.9, 0.7)} />
            )}
            {/* two with the very same timestamp */}
            {tieIn > 0.01 && (
              <g>
                <Card x={lerp(binCx(1), binCx(1), tieLand)} y={lerp(slotY(2) - 20, slotY(0), tieLand)} l1="k0 · id 3f1a…" l2="1700000000" color={c} opacity={tieIn} glow={tieWin * (1 - tieLand)} />
                <Card x={binCx(1) + 250 + tieLose * 30} y={slotY(2) - 20} l1="k0 · id 9be0…" l2="1700000000" color={c} opacity={tieIn * (1 - tieLose)} />
                <Label x={binCx(1) + 125} y={slotY(2) - 50} text="same time" size={22} color={INK} weight={600} opacity={tieIn * (1 - tieOut)} />
                <Label x={binCx(1) + 270} y={slotY(1) + 4} size={24} color={c} weight={700} opacity={tieWin * (1 - tieOut)} mono>
                  {'3f1a… < 9be0…'}
                </Label>
                <Label x={binCx(1) + 270} y={slotY(1) + 34} text="lowest id wins" size={24} color={GREEN} weight={700} opacity={tieWin * (1 - tieOut)} />
              </g>
            )}
            {agree > 0.01 &&
              [0, 1, 2].map((j) => (
                <g key={j} opacity={agree * (1 - tieOut)} transform={`translate(${binCx(1) + 190},${BIN_TOP + 30 + j * 30})`}>
                  <rect x={0} y={-12} width={150} height={24} rx={12} fill={mix('#0b1220', VIOLET, 0.25)} stroke={VIOLET} strokeWidth={1.5} />
                  <text x={10} y={6} fontFamily={MONO} fontSize={20} fill={INK}>
                    {'relay ✓ 3f1a'}
                  </text>
                </g>
              ))}
          </g>
        );
      })()}

      {/* line 4: an ephemeral event crosses and is gone */}
      {ephFall > 0.01 && ephGone < 1 && (() => {
        const c = RANGES[2].color;
        const y = lerp(BIN_TOP + 96, BIN_TOP + 140, ephFall);
        const wireY = BIN_TOP + 140;
        const x = binCx(2) + lerp(-80, 120, ephCross);
        return (
          <g>
            <line x1={binX(2) - 20} x2={binX(2) + BIN_W + 20} y1={wireY} y2={wireY} stroke={c} strokeWidth={2} strokeDasharray="4 8" opacity={0.6 * ephFall * (1 - ephGone)} />
            <Card x={x} y={y} l1="k20001 · live" l2="an example" color={c} opacity={Math.min(1, ephFall * 3) * (1 - ephGone)} k={1 - 0.3 * ephGone} />
            {ephGone > 0.01 &&
              [0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
                <circle key={j} cx={x + Math.cos(j * 0.8) * 90 * ephGone} cy={y + Math.sin(j * 1.3) * 40 * ephGone} r={4} fill={c} opacity={1 - ephGone} />
              ))}
          </g>
        );
      })()}
      <Label x={binCx(2)} y={BIN_TOP + 120} text="empty" size={24} color={DIM} weight={500} opacity={win(t, on(4, 'not#2'), 0.5, ease.enter) * (0.6 + 0.4 * breathe(t, 3))} />

      {/* line 5–6: addressable articles, one slot per d */}
      {(() => {
        const c = RANGES[3].color;
        return (
          <g>
            {t >= on(5, 'd') - 0.2 && (
              <Card x={a1.x + 12 * win(t, on(5, 'edit') + 0.5, 0.5)} y={a1.y - 8 * win(t, on(5, 'edit') + 0.5, 0.5)} l1="k30023 · v1" l2="d = my-post" color={c} opacity={a1.op * (1 - 0.55 * win(t, on(5, 'edit') + 0.5, 0.5))} ghost={t > on(5, 'edit') + 0.6 ? 1 : 0} />
            )}
            {t >= on(5, 'edit') - 0.3 && <Card x={a2.x} y={a2.y} l1="k30023 · v2" l2="d = my-post" color={c} opacity={a2.op} glow={flash(t, on(5, 'edit') + 0.6, 0.8)} />}
            {t >= on(6, 'different') - 0.1 && (
              <Card x={b1.x + 12 * win(t, on(6, 'history') + 0.3, 0.5)} y={b1.y - 8 * win(t, on(6, 'history') + 0.3, 0.5)} l1="k30023 · v1" l2="d = other-post" color={c} opacity={b1.op * (1 - 0.55 * win(t, on(6, 'history') + 0.3, 0.5))} ghost={t > on(6, 'history') + 0.4 ? 1 : 0} />
            )}
            {t >= on(6, 'history') - 0.4 && <Card x={b2.x} y={b2.y} l1="k30023 · v2" l2="d = other-post" color={c} opacity={b2.op} glow={flash(t, on(6, 'history') + 0.4, 0.8)} />}
            <Label x={binX(3) - 14} y={slotY(0) + 8} text="stable address" size={22} color={c} anchor="end" weight={700} opacity={stable * (1 - win(t, voice.end(6) + 0.1, 0.5))} />
            <Label x={binX(3) - 14} y={slotY(0) - 26} text="a long-form article" size={20} color={DIM} anchor="end" weight={500} opacity={win(t, on(5, 'article') - 0.1, 0.5, ease.enter) * (1 - win(t, voice.end(5) + 0.1, 0.5))} />
            <Label x={binX(3) - 14} y={slotY(1) - 20} text="two addresses" size={22} color={c} anchor="end" weight={700} opacity={win(t, on(6, 'address'), 0.5, ease.enter) * (1 - win(t, voice.end(6) + 0.1, 0.5))} />
            {bracket > 0.01 && (
              <g opacity={1 - win(t, voice.end(6) + 0.1, 0.5)}>
                <path d={`M${binX(3) + 30},${BIN_TOP + 72} q0,14 14,14 H${binX(3) + BIN_W - 44} q14,0 14,-14`} fill="none" stroke={c} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - bracket} />
                <Label x={binCx(3)} y={BIN_TOP + 112} text="one address" size={22} color={c} weight={700} opacity={living} />
              </g>
            )}
          </g>
        );
      })()}
    </Camera>
  );
}

export function Chapter5() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
