// The Event, chapter 4: the filter rises out of a request and becomes a sieve of four gates; seven example events
// fall through it, four die at the gate they fail, three land in the tray; then a second sieve pours into the same tray.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import { AMBER, DIM, FONT, GREEN, INK, Label, MONO, RED, SKY, SKY_HI, WireFrame, breathe, clamp, lerp, mix, smooth } from './cast';

const voice = voiceTrack(recording);
const on = voice.on;

// ───────────────────────── the filter and the candidates (example values) ─────────────────────────

interface Ev {
  kind: number;
  author: string;
  t: string | null;
  at: number;
}
const FILTER = { kinds: [1], authors: ['8e0d…', 'b2f1…'], tag: ['nostr'], since: 1700000000, limit: 3 };
const FILTER2 = { kinds: [0], authors: ['8e0d…'] };
type GateKey = 'kinds' | 'authors' | '#t' | 'since';
const GATES: GateKey[] = ['kinds', 'authors', '#t', 'since'];
/** which gate an event fails first, or -1 if it passes all four: set membership and a clock */
const firstFail = (e: Ev): number => {
  if (!FILTER.kinds.includes(e.kind)) return 0;
  if (!FILTER.authors.includes(e.author)) return 1;
  if (!e.t || !FILTER.tag.includes(e.t)) return 2;
  if (e.at < FILTER.since) return 3;
  return -1;
};
const CANDS: Ev[] = [
  { kind: 1, author: '8e0d…', t: 'nostr', at: 1700000500 },
  { kind: 7, author: '8e0d…', t: 'nostr', at: 1700000400 },
  { kind: 1, author: '77aa…', t: 'nostr', at: 1700000300 },
  { kind: 1, author: 'b2f1…', t: null, at: 1700000600 },
  { kind: 1, author: 'b2f1…', t: 'nostr', at: 1699999000 },
  { kind: 1, author: '8e0d…', t: 'nostr', at: 1700000900 },
  { kind: 1, author: 'b2f1…', t: 'nostr', at: 1700000700 },
];
const FATE = CANDS.map(firstFail);
const REASON = ['reaction: k7', 'stranger: 77aa…', 'no tag', 'too old'];
const SURVIVORS = CANDS.map((_, i) => i).filter((i) => FATE[i] < 0);
const NEWEST_FIRST = [...SURVIVORS].sort((a, b) => CANDS[b].at - CANDS[a].at);
const LIVE: Ev = { kind: 1, author: '8e0d…', t: 'nostr', at: 1700001000 };
const PROFILE: Ev = { kind: 0, author: '8e0d…', t: null, at: 1700000800 };
const passes2 = (e: Ev) => FILTER2.kinds.includes(e.kind) && FILTER2.authors.includes(e.author);

// ───────────────────────── geometry ─────────────────────────

const GATE_Y = [122, 188, 254, 320];
const DOOR = 260;
const CARD_W = 240;
const CARD_H = 54;
const TRAY_Y = 440;
const SLOT_X = [250, 510, 770, 1030];
const TOP_Y = 56;
const FALL = 200; // px per second

// when each candidate starts to fall: failing ones hit their gate on the word that says so
const HIT_WORD: Record<number, number> = {
  0: on(3, 'dies'),
  1: on(3, 'dies#2'),
  2: on(3, 'dies#3'),
  3: on(3, 'dies#4'),
};
const START = CANDS.map((_, i) => {
  const f = FATE[i];
  if (f >= 0) return HIT_WORD[f] - (GATE_Y[f] - CARD_H / 2 - TOP_Y) / FALL;
  return [on(3, 'seven') + 0.1, 0, 0, 0, 0, on(3, 'untagged') + 1.3, on(3, 'since') + 0.1][i];
});
const LAND_T = (start: number) => start + (TRAY_Y - TOP_Y) / FALL;

// ───────────────────────── timeline ─────────────────────────

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 630, y: 290, k: 1.05 }, { at: voice.at(1) + 1.2, dur: 1.6, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 640, y: 330, k: 1.04 }, { at: voice.at(7) + 1, dur: 10, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────

const win = (t: number, at: number, dur: number, e: (u: number) => number = ease.move) => e(clamp((t - at) / dur));
const flash = (t: number, at: number, dur = 0.8) => (t < at || t > at + dur ? 0 : Math.sin(((t - at) / dur) * Math.PI));

const lineA = (e: Ev) => `k${e.kind} · ${e.author}`;
const lineB = (e: Ev) => `${e.t ? '#' + e.t : 'no tag'} ${e.at}`;

function Card({ x, y, e, state = 0, reason, k = 1, opacity = 1, failField = -1 }: { x: number; y: number; e: Ev; state?: number; reason?: string; k?: number; opacity?: number; failField?: number }) {
  if (opacity < 0.01) return null;
  const red = clamp(state);
  const green = clamp(-state);
  const stroke = red > 0 ? mix(SKY, RED, red) : mix(SKY, GREEN, green);
  const fill = red > 0 ? mix('#122136', '#3a1420', red) : mix('#122136', '#0f2e1f', green);
  const a = reason && red > 0.5 ? reason : lineA(e);
  const bad = (field: number) => failField === field && red > 0.3;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      {green > 0.01 && <rect x={-CARD_W / 2 - 8} y={-CARD_H / 2 - 8} width={CARD_W + 16} height={CARD_H + 16} rx={14} fill={GREEN} opacity={0.12 * green} />}
      <rect x={-CARD_W / 2} y={-CARD_H / 2} width={CARD_W} height={CARD_H} rx={10} fill={fill} stroke={stroke} strokeWidth={2.4} />
      <text x={-CARD_W / 2 + 12} y={-4} fontFamily={MONO} fontSize={20} fontWeight={reason && red > 0.5 ? 700 : 500} fill={reason && red > 0.5 ? RED : INK}>
        {reason && red > 0.5 ? a : (
          <>
            <tspan fill={bad(0) ? RED : INK}>{`k${e.kind}`}</tspan>
            {' · '}
            <tspan fill={bad(1) ? RED : INK}>{e.author}</tspan>
          </>
        )}
      </text>
      <text x={-CARD_W / 2 + 12} y={20} fontFamily={MONO} fontSize={20} fill={DIM}>
        <tspan fill={bad(2) ? RED : SKY_HI}>{e.t ? '#' + e.t : 'no tag'}</tspan>
        {' '}
        <tspan fill={bad(3) ? RED : DIM}>{e.at}</tspan>
      </text>
    </g>
  );
}

function Gate({ cx, y, w, label, value, lit = 0, hit = 0, opacity = 1, slots = 0, showValue = 1, door = DOOR }: { cx: number; y: number; w: number; label: string; value: string; lit?: number; hit?: number; opacity?: number; slots?: number; showValue?: number; door?: number }) {
  if (opacity < 0.01) return null;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const d0 = cx - door / 2;
  const d1 = cx + door / 2;
  const col = hit > 0.01 ? mix('#cbd5e1', RED, hit) : mix('#94a3b8', SKY_HI, lit);
  return (
    <g opacity={opacity}>
      {/* bars with a little thickness */}
      {[
        [x0, d0],
        [d1, x1],
      ].map(([a, b], i) => (
        <g key={i}>
          <rect x={a} y={y - 2} width={b - a} height={12} rx={4} fill="#050a14" opacity={0.7} />
          <rect x={a} y={y - 7} width={b - a} height={14} rx={5} fill={mix('#1e293b', col, 0.35)} stroke={col} strokeWidth={2} />
        </g>
      ))}
      {/* door posts */}
      <rect x={d0 - 5} y={y - 16} width={8} height={32} rx={3} fill={col} />
      <rect x={d1 - 3} y={y - 16} width={8} height={32} rx={3} fill={col} />
      {slots > 0.01 && <rect x={cx - 3} y={y - 16 * slots} width={6} height={32 * slots} rx={3} fill={col} />}
      {lit > 0.01 && <rect x={d0} y={y - 3} width={door} height={6} fill={SKY} opacity={0.25 * lit} />}
      <text x={x0 - 18} y={y + 10} textAnchor="end" fontFamily={MONO} fontSize={28} fontWeight={700} fill={SKY}>
        {label}
        {showValue > 0.5 && (
          <tspan fill={INK} fontWeight={500} fontSize={24} opacity={(showValue - 0.5) * 2}>
            {' ' + value}
          </tspan>
        )}
      </text>
    </g>
  );
}

const JSON_ROWS: { key: string; val: string; cond: GateKey | 'ids' | 'limit' }[] = [
  { key: '"ids"', val: ' —', cond: 'ids' },
  { key: '"kinds"', val: ': [1],', cond: 'kinds' },
  { key: '"authors"', val: ': ["8e0d…","b2f1…"],', cond: 'authors' },
  { key: '"#t"', val: ': ["nostr"],', cond: '#t' },
  { key: '"since"', val: ': 1700000000,', cond: 'since' },
  { key: '"limit"', val: ': 3', cond: 'limit' },
];
const LIT_WORD: Record<string, string> = { ids: 'ids', authors: 'authors', kinds: 'kinds#2', '#t': 'single', since: 'time' };

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.clock);

  // ── line 0: the request frame opens and the filter rises ──
  const reqIn = win(t, 0.2, 0.6, ease.enter);
  const rise = win(t, on(0, 'filter') - 0.1, 1.0);
  const reqOut = win(t, on(0, 'nostr'), 0.6);
  const five = win(t, on(0, 'Five'), 0.5, ease.enter);
  const lit = (c: string) => (c === 'limit' ? 0 : win(t, on(0, LIT_WORD[c]) - 0.05, 0.4, ease.enter));
  const count = Math.round(clamp((t - on(0, 'four')) / 0.6) * 4);
  const countOp = win(t, on(0, 'four') - 0.05, 0.4, ease.enter);

  // ── line 1: rows become gates ──
  const toGate = win(t, on(1, 'each') - 0.05, 1.2);
  const jsonOp = rise * (1 - toGate);
  const sign = win(t, on(1, 'every'), 0.5, ease.enter);

  // ── line 2: one gate, two slots; arrays widen, conditions add ──
  const fwd = win(t, on(2, 'list') - 0.2, 0.7) * (1 - win(t, voice.end(2) + 0.1, 0.6));
  const slots = win(t, on(2, 'authors') - 0.1, 0.6);
  const widen = win(t, on(2, 'Arrays'), 0.8) * (1 - win(t, voice.end(2) + 0.1, 0.6));
  const extra = win(t, on(2, 'extra'), 0.8) * (1 - win(t, voice.end(2) + 0.1, 0.6));
  const anyOf = win(t, on(2, 'any'), 0.5, ease.enter) * (1 - win(t, voice.end(2) + 0.1, 0.5));
  const slotsShown = slots * (1 - win(t, voice.end(2) + 0.1, 0.6));

  // ── line 6: the sieve doubles ──
  const dbl = win(t, on(6, 'several') - 0.4, 1.2);
  const cx1 = lerp(640, 430, dbl);
  const gw1 = lerp(480, 340, dbl);
  const cx2 = 1000;
  const sieve2 = win(t, on(6, 'several') + 0.3, 0.8, ease.enter);

  // ── line 7: collapse ──
  const fin = win(t, voice.at(7) - 0.6, 1.0);
  const sieveOp = 1 - fin;

  // gate states
  const gateLit = (g: number) => (toGate >= 1 ? 0.3 + 0.3 * breathe(t + g * 0.4, 3) : 0);
  const gateHit = (g: number) =>
    Math.max(
      ...CANDS.map((_, i) => (FATE[i] === g ? flash(t, HIT_WORD[g], 0.9) : 0)),
      g === 0 ? flash(t, on(6, 'any') - 0.6, 0.9) * dbl : 0,
    );

  // ── tray ──
  const trayIn = win(t, LAND_T(START[0]) - 0.4, 0.5, ease.enter) * sieveOp * (1 - win(t, voice.at(6) - 0.4, 0.7));
  const glow = win(t, on(4, 'Three') - 0.05, 0.6);
  const reorder = win(t, on(5, 'newest') - 0.05, 1.0);
  const cap = win(t, on(5, 'limit') - 0.05, 0.6, ease.enter);
  const capNote = win(t, on(5, 'caps'), 0.5, ease.enter);
  const liveStart = on(5, 'stays') - 1.6;
  const liveLand = LAND_T(liveStart);
  const stillArrive = win(t, on(5, 'stays'), 0.5, ease.enter);
  const failedOut = win(t, voice.end(4) + 0.1, 0.6);
  const batchOut = win(t, voice.at(6) - 0.4, 0.7);
  const survive = win(t, on(4, 'Three') - 0.05, 0.5, ease.enter) * (1 - batchOut);
  const clock_ = win(t, on(4, 'membership') - 0.1, 0.5, ease.enter) * (1 - batchOut);

  // positions of a falling card at time t
  const fallY = (start: number) => TOP_Y + Math.max(0, t - start) * FALL;

  return (
    <Camera {...s.get(scene.cam)}>
      {/* line 0: the request frame */}
      <WireFrame x={640} y={lerp(300, 70, rise)} text={'["REQ", "sub1", {…}]'} color={AMBER} size={lerp(40, 26, rise)} opacity={reqIn * (1 - reqOut)} hi={[16, 19]} hiAmt={rise} hiColor={AMBER} />
      <Label x={640} y={92} text="5 kinds of condition" size={28} color={INK} opacity={five * (1 - toGate)} />

      {/* the filter as JSON, rising out of the request */}
      {jsonOp > 0.01 && (
        <g opacity={jsonOp} transform={`translate(0,${(1 - rise) * -60})`}>
          <rect x={300} y={118} width={640} height={350} rx={18} fill="#0f1b2d" stroke={AMBER} strokeOpacity={0.6} strokeWidth={2} />
          <text x={324} y={156} fontFamily={MONO} fontSize={28} fill={AMBER}>
            {'{'}
          </text>
          {JSON_ROWS.map((r, i) => {
            const l = lit(r.cond);
            const y = 200 + i * 46;
            const dim = r.cond === 'ids' || r.cond === 'limit';
            return (
              <g key={r.key} opacity={r.cond === 'ids' ? 0.35 + 0.25 * l : 1}>
                {l > 0.01 && !dim && <rect x={330} y={y - 30} width={590} height={40} rx={8} fill={SKY} opacity={0.14 * l} />}
                <text x={350} y={y} fontFamily={MONO} fontSize={28} fill={INK}>
                  <tspan fill={dim ? DIM : mix('#7dd3fc', '#ffffff', l)} fontWeight={700}>
                    {r.key}
                  </tspan>
                  <tspan fill={dim ? DIM : INK}>{r.val}</tspan>
                </text>
              </g>
            );
          })}
          <text x={324} y={200 + 6 * 46 - 6} fontFamily={MONO} fontSize={28} fill={AMBER}>
            {'}'}
          </text>
          <Label x={930} y={500} text="example values" size={22} color={DIM} weight={500} anchor="end" />
        </g>
      )}
      {countOp > 0.01 && (
        <g opacity={countOp * (1 - toGate)}>
          <Label x={1080} y={300} text={count} size={120} color={SKY} weight={800} />
          <Label x={1080} y={350} text="questions" size={30} color={INK} />
        </g>
      )}

      {/* the chute that frames the sieve */}
      {toGate > 0.01 && sieveOp > 0.01 && (
        <g opacity={toGate * sieveOp * 0.5}>
          {[-1, 1].map((sg) => (
            <path key={sg} d={`M${cx1 + sg * 170},${TOP_Y - 14} L${cx1 + sg * (DOOR / 2 + 1)},${GATE_Y[0] - 40} V${GATE_Y[3] + 30}`} fill="none" stroke={SKY} strokeWidth={2} strokeOpacity={0.6} />
          ))}
          <rect x={cx1 - DOOR / 2} y={GATE_Y[0] - 40} width={DOOR} height={GATE_Y[3] - GATE_Y[0] + 70} fill={SKY} opacity={0.04 + 0.03 * breathe(t, 3)} />
        </g>
      )}
      {sieve2 > 0.01 && sieveOp > 0.01 && (
        <g opacity={sieve2 * sieveOp * 0.5}>
          {[-1, 1].map((sg) => (
            <path key={sg} d={`M${cx2 + sg * 170},${TOP_Y - 14} L${cx2 + sg * (DOOR / 2 + 1)},${GATE_Y[0] - 40} V${GATE_Y[1] + 30}`} fill="none" stroke={AMBER} strokeWidth={2} strokeOpacity={0.6} />
          ))}
        </g>
      )}
      {/* the sieve: four gates */}
      {toGate > 0.01 && sieveOp > 0.01 &&
        GATES.map((g, i) => {
          const row = JSON_ROWS.findIndex((r) => r.cond === g);
          const fromY = 200 + row * 46 - 10;
          const y = lerp(fromY, GATE_Y[i], toGate);
          const isAuth = g === 'authors';
          const k = isAuth ? 1 + 0.06 * fwd : 1;
          const w = gw1 + (isAuth ? 80 * widen : 0);
          const val = g === 'kinds' ? '[1]' : g === 'authors' ? '8e0d… b2f1…' : g === '#t' ? 'nostr' : '1700000000';
          return (
            <g key={g} opacity={toGate * (fwd > 0.01 && !isAuth ? 1 - 0.6 * fwd : 1)} transform={`translate(${cx1},${y}) scale(${k}) translate(${-cx1},${-y})`}>
              <Gate cx={cx1} y={y} w={w} door={DOOR + (isAuth ? 80 * widen : 0)} label={g} value={val} lit={gateLit(i)} hit={gateHit(i)} slots={isAuth ? slotsShown : 0} showValue={1 - dbl} />
            </g>
          );
        })}
      <Label x={cx1} y={84} text="pass every gate to survive" size={28} color={INK} opacity={sign * sieveOp * (1 - dbl) * (1 - survive)} />
      <Label x={cx1} y={GATE_Y[3] + 56} text="filter 1" size={30} color={SKY} opacity={dbl * sieveOp} />

      {/* line 2: two slots in one door */}
      {slotsShown > 0.01 && (
        <g opacity={slotsShown}>
          <Label x={cx1 - DOOR / 4} y={GATE_Y[1] - 26} text="8e0d…" size={20} mono color={SKY_HI} weight={600} />
          <Label x={cx1 + DOOR / 4} y={GATE_Y[1] - 26} text="b2f1…" size={20} mono color={SKY_HI} weight={600} />
          {[0, 1].map((j) => {
            const st = on(2, j === 0 ? 'matching' : 'either') - 0.6;
            const u = clamp((t - st) / 1.1);
            if (u <= 0.01 || u >= 1) return null;
            const y = lerp(GATE_Y[1] - 110, GATE_Y[1] + 60, u);
            return (
              <g key={j} opacity={u < 0.8 ? 1 : (1 - u) * 5}>
                <rect x={cx1 + (j ? 8 : -DOOR / 2 + 8)} y={y - 16} width={DOOR / 2 - 16} height={32} rx={8} fill="#0f2e1f" stroke={GREEN} strokeWidth={2} />
                <text x={cx1 + (j ? DOOR / 4 : -DOOR / 4)} y={y + 7} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={INK}>
                  {j ? 'b2f1…' : '8e0d…'}
                </text>
              </g>
            );
          })}
        </g>
      )}
      <Label x={cx1 + gw1 / 2 + 110} y={GATE_Y[1] + 9} text="list = any of these" size={28} color={SKY_HI} anchor="start" opacity={anyOf} />
      {extra > 0.01 && (
        <g opacity={extra}>
          <g transform={`translate(0,${(1 - extra) * 30})`}>
            <rect x={cx1 - gw1 / 2} y={GATE_Y[3] + 64} width={(gw1 - DOOR) / 2} height={14} rx={5} fill="none" stroke={SKY_HI} strokeWidth={2} strokeDasharray="6 5" />
            <rect x={cx1 + DOOR / 2} y={GATE_Y[3] + 64} width={(gw1 - DOOR) / 2} height={14} rx={5} fill="none" stroke={SKY_HI} strokeWidth={2} strokeDasharray="6 5" />
          </g>
          <Label x={cx1} y={GATE_Y[3] + 118} text="more conditions = more gates" size={26} color={SKY_HI} />
        </g>
      )}

      {/* the tray */}
      {trayIn > 0.01 && (
        <g opacity={trayIn}>
          <rect x={SLOT_X[0] - 140} y={TRAY_Y - 40} width={SLOT_X[3] - SLOT_X[0] + 280} height={80} rx={16} fill="#0b1626" stroke={DIM} strokeOpacity={0.5} strokeWidth={2} />
        </g>
      )}

      {/* line 3: seven candidates */}
      {CANDS.map((e, i) => {
        const st = START[i];
        if (t < st) return null;
        const f = FATE[i];
        const appear = clamp((t - st) / 0.25);
        if (f >= 0) {
          const hitT = HIT_WORD[f];
          const yStop = GATE_Y[f] - CARD_H / 2 - 4;
          const y = t < hitT ? fallY(st) : yStop - Math.sin(clamp((t - hitT) / 0.4) * Math.PI) * 10;
          const park = win(t, hitT + 0.35, 0.7);
          const x = lerp(cx1, cx1 + gw1 / 2 + 160, park);
          const yPark = lerp(Math.min(y, yStop), GATE_Y[f], park);
          const red = clamp((t - hitT) / 0.25);
          const op = appear * (1 - failedOut) * (1 - 0.25 * park);
          return <Card key={i} x={x} y={yPark} e={e} state={red} reason={REASON[f]} failField={f} k={1 - 0.1 * park} opacity={op} />;
        }
        // survivors
        const land = LAND_T(st);
        const y = Math.min(fallY(st), TRAY_Y);
        const arrival = SURVIVORS.indexOf(i);
        const order = NEWEST_FIRST.indexOf(i);
        const slide = win(t, land, 0.5);
        const x = lerp(cx1, lerp(SLOT_X[arrival], SLOT_X[order], reorder), slide);
        return <Card key={i} x={x} y={y} e={e} state={-glow} opacity={appear * (1 - batchOut)} />;
      })}

      {/* line 4 */}
      <Label x={620} y={86} text="3 of 7 survive" size={34} color={GREEN} weight={800} anchor="end" opacity={survive} />
      <Label x={660} y={86} text="membership + a clock" size={30} color={SKY_HI} anchor="start" opacity={clock_} />

      {/* line 5: limit caps only the first batch; the subscription stays open */}
      {cap > 0.01 && (
        <g opacity={cap * (1 - batchOut)}>
          <path d={`M${SLOT_X[0] - 120},${TRAY_Y - 48} v-10 H${SLOT_X[2] + 120} v10`} fill="none" stroke={AMBER} strokeWidth={3} />
          <Label x={SLOT_X[1]} y={TRAY_Y - 66} text="limit 3" size={26} color={AMBER} weight={700}>
            <tspan fill={INK} fontWeight={500} opacity={capNote}>
              {': first batch only'}
            </tspan>
          </Label>
        </g>
      )}
      {t > liveStart && (
        <Card
          x={lerp(cx1, SLOT_X[3], win(t, liveLand, 0.5))}
          y={Math.min(fallY(liveStart), TRAY_Y)}
          e={LIVE}
          state={-win(t, liveLand, 0.4)}
          opacity={clamp((t - liveStart) / 0.25) * (1 - batchOut)}
        />
      )}
      <Label x={SLOT_X[3]} y={TRAY_Y - 66} text="new notes still arrive" size={24} color={GREEN} weight={600} opacity={stillArrive * (1 - batchOut)} />

      {/* line 6: a second filter, its own sieve, the same tray */}
      {sieve2 > 0.01 && sieveOp > 0.01 && (
        <g opacity={sieve2 * sieveOp}>
          <Label x={cx2} y={GATE_Y[1] + 56} text="filter 2" size={30} color={AMBER} />
          <Gate cx={cx2} y={GATE_Y[0]} w={340} label="kinds" value="[0]" lit={0.4} />
          <Gate cx={cx2} y={GATE_Y[1]} w={340} label="authors" value="8e0d…" lit={0.4} />
        </g>
      )}
      {(() => {
        // a profile: kind 0 by 8e0d. Filter 1 refuses it at kinds; filter 2 lets it through.
        const st = on(6, 'any') - 0.9;
        if (t < st || sieveOp < 0.01) return null;
        const f1 = firstFail(PROFILE);
        const ok2 = passes2(PROFILE);
        const hitT = st + (GATE_Y[f1] - CARD_H / 2 - TOP_Y) / FALL;
        const y1 = t < hitT ? fallY(st) : GATE_Y[f1] - CARD_H / 2 - 4;
        const red = clamp((t - hitT) / 0.25);
        const land = LAND_T(st);
        const y2 = Math.min(fallY(st), TRAY_Y);
        const slide = win(t, land, 0.5);
        const ap = clamp((t - st) / 0.25) * sieveOp;
        return (
          <g>
            <Card x={cx1} y={y1} e={PROFILE} state={red} reason="k0: not [1]" failField={0} opacity={ap * (1 - win(t, voice.end(6) + 0.1, 0.5))} />
            {ok2 && <Card x={lerp(cx2, 640, slide)} y={y2} e={PROFILE} state={-win(t, land, 0.4)} opacity={ap} />}
          </g>
        );
      })()}
      {sieve2 > 0.01 && (
        <g opacity={sieveOp}>
          <rect x={360} y={TRAY_Y - 40} width={560} height={80} rx={16} fill="none" stroke={DIM} strokeOpacity={0.5 * sieve2} strokeWidth={2} />
          <Label x={640} y={TRAY_Y + 72} text="any one matching is enough" size={26} color={GREEN} weight={600} opacity={win(t, on(6, 'any'), 0.5, ease.enter)} />
          <Label x={640} y={TRAY_Y - 60} text="one subscription" size={22} color={DIM} weight={500} opacity={win(t, on(6, 'parallel'), 0.5, ease.enter)} />
          {win(t, on(6, 'parallel'), 0.5) > 0.01 && (
            <g opacity={win(t, on(6, 'parallel'), 0.5)}>
              <path d={`M${cx1},${GATE_Y[3] + 30} Q${cx1},${TRAY_Y - 60} ${560},${TRAY_Y - 42}`} fill="none" stroke={SKY} strokeWidth={2.5} strokeDasharray="6 6" strokeDashoffset={-t * 30} />
              <path d={`M${cx2},${GATE_Y[1] + 30} Q${cx2},${TRAY_Y - 60} ${720},${TRAY_Y - 42}`} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="6 6" strokeDashoffset={-t * 30} />
            </g>
          )}
        </g>
      )}

      {/* line 7: three rules, each its own symbol */}
      {fin > 0.01 &&
        [
          { at: on(7, 'Every'), text: 'conditions: all must hold', op: 'AND', col: SKY, y: 170 },
          { at: on(7, 'Any'), text: 'lists: any entry', op: 'OR', col: SKY_HI, y: 300 },
          { at: on(7, 'Any#2'), text: 'filters: any one', op: 'OR', col: AMBER, y: 430 },
        ].map((r, i) => {
          const u = win(t, r.at - 0.1, 0.7, ease.enter);
          if (u <= 0.01) return null;
          const sx = 330;
          return (
            <g key={i} opacity={u} transform={`translate(${(1 - u) * -20},0)`}>
              {i === 0 && [0, 1, 2].map((j) => (
                <g key={j}>
                  <rect x={sx - 90} y={r.y - 46 + j * 30} width={60} height={9} rx={3} fill={SKY} opacity={0.8} />
                  <rect x={sx + 30} y={r.y - 46 + j * 30} width={60} height={9} rx={3} fill={SKY} opacity={0.8} />
                </g>
              ))}
              {i === 1 && (
                <g>
                  <rect x={sx - 100} y={r.y - 6} width={60} height={12} rx={4} fill={SKY_HI} />
                  <rect x={sx + 40} y={r.y - 6} width={60} height={12} rx={4} fill={SKY_HI} />
                  <rect x={sx - 3} y={r.y - 16} width={6} height={32} rx={3} fill={SKY_HI} />
                </g>
              )}
              {i === 2 && [-60, 60].map((dx, j) => (
                <g key={j}>
                  {[0, 1].map((k) => (
                    <g key={k}>
                      <rect x={sx + dx - 44} y={r.y - 22 + k * 26} width={28} height={8} rx={3} fill={j ? AMBER : SKY} />
                      <rect x={sx + dx + 16} y={r.y - 22 + k * 26} width={28} height={8} rx={3} fill={j ? AMBER : SKY} />
                    </g>
                  ))}
                </g>
              ))}
              <text x={sx} y={i === 0 ? r.y + 50 : i === 1 ? r.y + 52 : r.y + 52} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={r.col}>
                {r.op}
              </text>
              <Label x={500} y={r.y + 12} text={r.text} size={40} color={INK} anchor="start" weight={700} />
            </g>
          );
        })}
    </Camera>
  );
}

export function Chapter4() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
