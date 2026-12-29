// Effect, chapter 1: a plain function lets an exception fly out sideways; its type grows an error slot, and a two-lane
// track carries failure as cargo on the coral rail until catchTag lifts it back to success and E drains to never.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_TXT,
  Backdrop,
  Bolt,
  Capsule,
  CastDefs,
  Cues,
  DEFECT,
  DIM,
  ERR,
  ERR_TXT,
  INK,
  Label,
  MONO,
  NEVER,
  OK,
  OK_TXT,
  REQ,
  REQ_TXT,
  TypeStrip,
  capW,
  clamp,
  lerp,
  mix,
  mw,
  pulse,
  slotPoint,
  slotW,
  smooth,
  span,
} from './cast';
import type { SlotSpec, Tone } from './cast';

const voice = voiceTrack(recording);
const ID = 'effect-good-parts-2-1';

// ───────────── layout ─────────────
const BOX = { x: 640, y: 250, w: 560, h: 200 };
const SIG_Y = 424;
const SIG_FS = 52;
const SIG_A = 'string → ';
const SIG_B = 'number';
const SIG_X0 = 640 - mw(SIG_A + SIG_B, SIG_FS) / 2;
const NUM_X = SIG_X0 + mw(SIG_A, SIG_FS) + mw(SIG_B, SIG_FS) / 2;

const MID = { x: 640, y: 290, k: 1.08 };
const TOP = { x: 640, y: 84, k: 0.8 };

const Y_OK = 262;
const Y_ERR = 398;
const Y_DEF = 482;
const X0 = 90;
const X1 = 1190;
const GATE = 380;
const DROP = 560;
const STATION = 900;
const PARK = 1100;
const CURVE = { p0: [GATE, Y_OK], p1: [GATE + 100, Y_OK], p2: [DROP - 90, Y_ERR], p3: [DROP, Y_ERR] } as const;
const CURVE_D = `M ${GATE} ${Y_OK} C ${GATE + 100} ${Y_OK}, ${DROP - 90} ${Y_ERR}, ${DROP} ${Y_ERR}`;

const E_FULL = 'ParseError | ReservedPortError';
const W_A = slotW('number', 28);
const W_E_FULL = slotW(E_FULL, 28);
const W_E_ONE = slotW('ParseError', 28);
const W_NEVER = slotW('never', 28);

// error capsules (chapter's line 3)
const CAP1 = { x: 350, y: 350, name: 'ParseError', field: 'input: string', value: 'input: "abc"' };
const CAP2 = { x: 920, y: 350, name: 'ReservedPortError', field: 'port: number', value: 'port: 80' };
const CAP_W = capW('ReservedPortError', '', 38) + 30;

// the run: one parameter walks the capsule along the track
function bez(u: number) {
  const { p0, p1, p2, p3 } = CURVE;
  const a = (1 - u) ** 3;
  const b = 3 * (1 - u) ** 2 * u;
  const c = 3 * (1 - u) * u * u;
  const d = u ** 3;
  return { x: a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], y: a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1] };
}
function railAt(r: number): { x: number; y: number } {
  if (r <= 1) return { x: lerp(150, GATE, r), y: Y_OK };
  if (r <= 2) return bez(smooth(r - 1));
  if (r <= 3) return { x: lerp(DROP, 610, r - 2), y: Y_ERR };
  if (r <= 4) return { x: lerp(610, STATION, r - 3), y: Y_ERR };
  if (r <= 5) return { x: STATION, y: lerp(Y_ERR, Y_OK, smooth(r - 4)) };
  return { x: lerp(STATION, PARK, r - 5), y: Y_OK };
}

// ───────────── timeline ─────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cue = new Cues(tl);
  const life = cue.ch('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: the plain function
  cue.in('box', 0, 0.6);
  cue.to('sig', 1, voice.on(0, 'promise'), 1.0, ease.linear);
  cue.in('promiseLbl', voice.on(0, 'in its type'), 0.6);
  cue.to('str', 1, voice.on(0, 'string') - 0.1, 0.9, ease.move);
  cue.to('str', 2, voice.on(0, 'into'), 0.5, ease.move);
  cue.to('num', 1, voice.on(0, 'number') - 0.1, 1.0, ease.move);
  cue.out('num', voice.at(1), 0.5);

  // line 1: "abc" goes in, an exception flies out sideways
  cue.out('promiseLbl', voice.at(1), 0.4);
  cue.to('abc', 1, voice.on(1, 'feed'), 1.0, ease.move);
  cue.to('abc', 2, voice.on(1, 'bad') + 0.1, 0.5, ease.move);
  cue.to('shake', 1, voice.on(1, 'and'), 0.3);
  cue.to('shake', 0, voice.on(1, 'flies') + 0.1, 0.3);
  cue.to('bolt', 1, voice.on(1, 'flies') - 0.05, 1.4, ease.draw);
  cue.in('excLbl', voice.on(1, 'flies'), 0.5);
  cue.in('scan', voice.on(1, 'signature'), 0.9, ease.draw);
  cue.in('catchLbl', voice.on(1, 'nothing#2'), 0.6);

  // line 2: the box becomes the type, failure gets a slot
  const L2 = voice.at(2);
  cue.out('excLbl', L2, 0.5);
  cue.out('catchLbl', L2, 0.5);
  cue.out('scan', L2, 0.5);
  cue.to('trailO', 1, 0, 0.01);
  cue.out('trailO', L2, 0.5);
  cue.to('morph', 1, L2, 1.2, ease.move);
  cue.in('eOpen', voice.on(2, 'failure'), 0.9, ease.move);
  cue.in('aLit', voice.on(2, 'succeeds'), 0.5);
  cue.in('eNames', voice.on(2, 'fails'), 0.7);
  cue.to('eRing', 1, voice.on(2, 'error channel'), 0.9, ease.draw);

  // line 3: the strip goes up, the two errors come out as values
  const L3 = voice.at(3);
  cue.out('aLit', L3, 0.6);
  cue.out('eRing', L3, 0.5);
  cue.move('up', 1, L3, 1.2);
  cue.to('caps', 1, voice.on(3, 'errors'), 1.3, ease.move);
  cue.in('tag', voice.on(3, 'tag'), 0.5, ease.pop);
  cue.in('data', voice.on(3, 'real data'), 0.7, ease.move);
  cue.in('f1', voice.on(3, 'input'), 0.4);
  cue.in('f2', voice.on(3, 'port'), 0.4);

  // line 4: the track; loadPort("80") drops onto the error rail
  const L4 = voice.at(4);
  cue.to('caps', 0, L4, 0.9, ease.move);
  cue.out('tag', L4, 0.4);
  cue.to('track', 1, L4 + 0.3, 1.3, ease.draw);
  const R = 'run';
  cue.to(R, 1, voice.on(4, 'eighty') - 0.12, 1.3, ease.move);
  cue.to(R, 2, voice.on(4, 'drops'), 1.1, ease.linear);
  cue.to(R, 3, voice.on(4, 'drops') + 1.1, 4.5, ease.enter);
  cue.in('valueLbl', voice.on(4, 'No throw'), 0.6);

  // line 5: catchTag lifts it back to success with 3000
  cue.out('valueLbl', voice.on(5, 'station'), 0.5);
  cue.in('station', voice.on(5, 'station'), 0.9, ease.move);
  cue.in('stLbl', voice.on(5, 'Catch'), 0.6);
  cue.to(R, 4, voice.on(5, 'rolls'), 1.0, ease.move);
  cue.to(R, 5, voice.on(5, 'lifts'), 1.1, ease.linear);
  cue.in('e1', voice.on(5, 'lifts'), 0.9, ease.move);
  cue.to(R, 6, voice.on(5, 'success'), 1.1, ease.move);
  cue.in('n3000', voice.on(5, 'three') - 0.1, 0.5, ease.pop);

  // line 6: a list of tags; ParseError is lifted too; E drains to never
  cue.in('stList', voice.on(6, 'list'), 0.7, ease.move);
  const R2 = 'run2';
  cue.to(R2, 4, voice.on(6, 'Handle'), 1.5, ease.linear);
  cue.to(R2, 6, voice.on(6, 'Handle') + 1.5, 1.6, ease.move);
  cue.in('e2', voice.on(6, 'drains'), 1.0, ease.move);
  cue.in('errDim', voice.on(6, 'drains'), 1.0);
  cue.in('leftLbl', voice.on(6, 'no typed'), 0.6);

  // line 7: defects live under everything
  const L7 = voice.at(7);
  cue.out('leftLbl', L7 + 0.4, 0.5);
  cue.out('stLbl', voice.on(7, 'defect') - 0.3, 0.5);
  cue.to('vis', 1, voice.on(7, 'visible'), 0.4);
  cue.to('vis', 0, voice.on(7, 'catchable'), 0.6);
  cue.to('cat', 1, voice.on(7, 'catchable'), 0.4);
  cue.to('cat', 0, voice.on(7, 'gone'), 0.6);
  cue.to('gone', 1, voice.on(7, 'gone'), 0.4);
  cue.to('gone', 0, voice.on(7, 'handled') + 0.6, 0.6);
  cue.to('defLane', 1, voice.on(7, 'defect'), 1.0, ease.draw);
  cue.in('bugLbl', voice.on(7, 'defect'), 0.6);
  cue.to('boltRun', 1, voice.on(7, 'defect') + 0.2, voice.on(7, 'it can') - voice.on(7, 'defect') - 0.2, ease.linear);
  cue.in('stop', voice.on(7, 'it can'), 0.7);
  cue.in('crashLbl', voice.on(7, 'still'), 0.6);

  // line 8: an error inside an error
  const L8 = voice.at(8);
  cue.in('trackOut', L8, 0.9, ease.move);
  cue.in('nest', L8 + 0.2, 0.8, ease.pop);
  cue.in('glass', voice.on(8, 'one error'), 0.9, ease.move);
  cue.in('nestLbl', voice.on(8, 'wrapping'), 0.6);
  cue.to('crack', 1, voice.on(8, 'Cracking'), 1.0, ease.draw);
  return { tl, cue, life };
}
const scene = buildScene();

// ───────────── drawing ─────────────
function Lane({ y, color, x1, o, t, dash = false, label, labelO = 1 }: { y: number; color: string; x1: number; o: number; t: number; dash?: boolean; label?: string; labelO?: number }) {
  if (o <= 0.01 || x1 <= X0 + 1) return null;
  return (
    <g opacity={o}>
      {!dash && <line x1={X0} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={30} strokeOpacity={0.08} strokeLinecap="round" />}
      <line x1={X0} x2={x1} y1={y} y2={y} stroke={color} strokeWidth={dash ? 3 : 10} strokeOpacity={dash ? 0.9 : 0.55} strokeLinecap="round" strokeDasharray={dash ? '14 12' : undefined} strokeDashoffset={dash ? -t * 30 : undefined} />
      {!dash && <line x1={X0} x2={x1} y1={y} y2={y} stroke="#ffffff" strokeWidth={3} strokeOpacity={0.35} strokeDasharray="16 26" strokeDashoffset={-t * 46} />}
      {label && <Label x={X0 + 4} y={y - 30} text={label} fs={26} color={color} anchor="start" o={labelO} />}
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const v = scene.cue.reader(s);
  const t = s.get(scene.life);

  // strip
  const morph = v('morph');
  const up = smooth(v('up'));
  const sx = lerp(MID.x, TOP.x, up);
  const sy = lerp(MID.y, TOP.y, up);
  const sk = lerp(MID.k, TOP.k, up);
  const e1 = v('e1');
  const e2 = v('e2');
  const eW = lerp(lerp(W_E_FULL, W_E_ONE, smooth(e1)), W_NEVER, smooth(e2));
  const eNames = v('eNames');
  const vis = v('vis');
  const gone = v('gone');
  const slots: SlotSpec[] = [
    { letter: 'A', color: OK, txt: OK_TXT, w: W_A, items: [{ text: 'number', o: clamp((morph - 0.75) * 4) }], lit: v('aLit') },
    {
      letter: 'E',
      color: mix(ERR, NEVER, smooth(e2)),
      txt: ERR_TXT,
      w: eW,
      open: v('eOpen'),
      lit: 0.25 * pulse(t, 1.6) * (1 - eNames) + 0.8 * vis + 0.5 * gone,
      ring: v('eRing'),
      items: [
        { text: 'failure', o: clamp(v('eOpen') * 2 - 1) * (1 - eNames), color: ERR_TXT, dy: lerp(0, 30, eNames) },
        { text: E_FULL, o: eNames * (1 - e1 * 2), dy: lerp(-50, 0, smooth(eNames)) + e1 * 30 },
        { text: 'ParseError', o: clamp(e1 * 2 - 1) * (1 - clamp(e2 * 2)), dy: e2 * 30 },
        { text: 'never', o: clamp(e2 * 2 - 1), color: DIM },
      ],
    },
    { letter: 'R', color: REQ, txt: REQ_TXT, w: W_NEVER, dim: 1, items: [{ text: 'never', color: DIM }] },
  ];
  const eSlot = slotPoint('Effect', slots, 1, sx, sy, sk);
  const aSlot = slotPoint('Effect', slots, 0, sx, sy, sk);

  // box (lines 0-1)
  const boxIn = v('box');
  const boxO = boxIn * (1 - smooth(morph * 1.4));
  const shake = v('shake');
  const jx = shake * Math.sin(t * 70) * 6;
  const jy = shake * Math.cos(t * 53) * 3;
  const sig = v('sig');
  const sigChars = Math.round(sig * (SIG_A + SIG_B).length);
  const sigO = 1 - smooth(morph * 2);

  // the escaping exception
  const bolt = v('bolt');
  const trailO = v('trailO');
  const bp = (u: number) => {
    const a = (1 - u) ** 2;
    const b = 2 * (1 - u) * u;
    const c = u * u;
    return { x: a * 925 + b * 1170 + c * 1250, y: a * 228 + b * 240 + c * -80 };
  };
  const bh = bp(bolt);
  const trailPts = Array.from({ length: 24 }, (_, i) => bp((i / 23) * bolt));
  const trailD = trailPts.map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  // error capsules (line 3)
  const caps = v('caps');
  const capU = smooth(caps);
  const data = smooth(v('data'));
  const capH = lerp(110, 160, data);
  const tag = v('tag');

  // track
  const track = v('track');
  const trackOut = smooth(v('trackOut'));
  const trackO = 1 - trackOut;
  const trackX = lerp(X0, X1, smooth(track));
  const errDim = v('errDim');
  const station = smooth(v('station'));
  const run = v('run');
  const run2 = v('run2');

  const capsuleAt = (r: number, tone: Tone, h: number) => {
    const p = railAt(r);
    return { x: p.x, y: p.y - h / 2 - 7, tone };
  };

  const stopU = v('stop');
  const defLane = v('defLane');
  const boltRun = v('boltRun');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-dark`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#05070d" stopOpacity="0" />
          <stop offset="1" stopColor="#05070d" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={`${ID}-box`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2f0e" />
          <stop offset="1" stopColor="#1a1505" />
        </linearGradient>
      </defs>
      <Backdrop id={ID} t={t} />

      {/* ── the plain function ── */}
      {boxO > 0.01 && (
        <g opacity={boxO} transform={`translate(${BOX.x + jx} ${BOX.y + jy}) scale(${lerp(0.92, 1, smooth(boxIn)) * lerp(1, 1.3, morph)} ${lerp(0.92, 1, smooth(boxIn)) * lerp(1, 0.45, morph)})`}>
          <rect x={-BOX.w / 2 - 18} y={-BOX.h / 2 - 18} width={BOX.w + 36} height={BOX.h + 36} rx={44} fill={AMBER} opacity={0.08 + 0.05 * pulse(t, 3)} />
          <rect x={-BOX.w / 2} y={-BOX.h / 2} width={BOX.w} height={BOX.h} rx={30} fill={`url(#${ID}-box)`} stroke={AMBER} strokeWidth={4} />
          <rect x={-BOX.w / 2 + 20} y={-BOX.h / 2 + 5} width={BOX.w - 40} height={40} rx={18} fill={`url(#${ID}-shine)`} opacity={0.14} />
          {/* ports */}
          <rect x={-BOX.w / 2 - 10} y={-22} width={20} height={44} rx={6} fill="#1a1505" stroke={AMBER} strokeWidth={3} />
          <rect x={BOX.w / 2 - 10} y={-22} width={20} height={44} rx={6} fill="#1a1505" stroke={AMBER} strokeWidth={3} />
          <text x={0} y={-22} fill={INK} fontSize={48} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central">
            loadPort
          </text>
          {/* data flowing through */}
          {[0, 1, 2, 3, 4].map((i) => {
            const u = (t * 0.35 + i / 5) % 1;
            return <path key={i} d="M -8 -10 L 4 0 L -8 10" transform={`translate(${-150 + u * 300} 44)`} fill="none" stroke={AMBER_TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.6 * Math.sin(u * Math.PI)} />;
          })}
        </g>
      )}

      {/* signature */}
      {sigO > 0.01 && sigChars > 0 && (
        <g opacity={sigO}>
          <text x={SIG_X0} y={SIG_Y} fill={INK} fontSize={SIG_FS} fontFamily={MONO} fontWeight={700} dominantBaseline="central">
            {(SIG_A + SIG_B).slice(0, sigChars).slice(0, SIG_A.length)}
            <tspan fill={OK_TXT}>{sigChars > SIG_A.length ? SIG_B.slice(0, sigChars - SIG_A.length) : ''}</tspan>
          </text>
          {v('scan') > 0.01 && (
            <g opacity={v('scan')}>
              <rect x={SIG_X0 - 24} y={SIG_Y - 40} width={mw(SIG_A + SIG_B, SIG_FS) + 48} height={80} rx={20} fill="none" stroke={INK} strokeOpacity={0.45} strokeWidth={2.5} pathLength={1} strokeDasharray={`${v('scan')} 1`} />
              <Label x={640} y={SIG_Y + 66} text="no error in it" fs={26} color={DIM} weight={500} />
            </g>
          )}
        </g>
      )}
      <Label x={640} y={SIG_Y + 62} text="a promise in its type" fs={26} color={DIM} weight={500} o={v('promiseLbl')} />
      {/* "number" flying into the A slot */}
      {morph > 0.01 && morph < 0.99 && (
        <text
          x={lerp(NUM_X, aSlot.x, smooth(morph))}
          y={lerp(SIG_Y, sy, smooth(morph))}
          fill={OK_TXT}
          fontSize={lerp(SIG_FS, 28 * sk, smooth(morph))}
          fontFamily={MONO}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="central"
          opacity={1 - clamp((morph - 0.8) * 5)}
        >
          number
        </text>
      )}

      {/* input chips */}
      {(() => {
        const st = v('str');
        if (st <= 0.01 || st >= 1.99) return null;
        const x = st <= 1 ? lerp(170, BOX.x - BOX.w / 2 - 70, smooth(st)) : lerp(BOX.x - BOX.w / 2 - 70, BOX.x - BOX.w / 2 + 40, st - 1);
        const o = clamp(st * 3) * (st > 1 ? 1 - (st - 1) : 1);
        return <Capsule id={ID} x={x} y={BOX.y} w={170} h={72} tone="slate" name="string" nameFs={32} o={o} />;
      })()}
      {(() => {
        const nm = v('num');
        if (nm <= 0.01) return null;
        const x = lerp(BOX.x + BOX.w / 2, 1090, smooth(clamp(nm)));
        return <Capsule id={ID} x={x} y={BOX.y} w={180} h={72} tone="green" name="number" nameFs={32} o={clamp(nm * 3) * boxO} />;
      })()}
      {(() => {
        const ab = v('abc');
        if (ab <= 0.01 || ab >= 1.99) return null;
        const x = ab <= 1 ? lerp(170, BOX.x - BOX.w / 2 - 70, smooth(ab)) : lerp(BOX.x - BOX.w / 2 - 70, BOX.x - BOX.w / 2 + 40, ab - 1);
        const o = clamp(ab * 3) * (ab > 1 ? 1 - (ab - 1) : 1);
        return (
          <g opacity={o}>
            <Capsule id={ID} x={x} y={BOX.y} w={150} h={72} tone="slate" name={'"abc"'} nameFs={32} />
            <Label x={x} y={BOX.y - 66} text="an example" fs={24} color={DIM} weight={500} />
          </g>
        );
      })()}

      {/* the exception */}
      {bolt > 0.01 && trailO > 0.01 && (
        <g opacity={trailO}>
          <path d={trailD} fill="none" stroke={DEFECT} strokeWidth={4} strokeDasharray="10 9" strokeOpacity={0.75} strokeLinecap="round" />
          {bolt < 0.999 && <Bolt x={bh.x} y={bh.y} k={1.6} rot={-30 + bolt * 40} />}
          <Label x={1060} y={330} text="exception" fs={32} color={DEFECT} o={v('excLbl')} weight={700} />
          <Label x={950} y={104} text="strict: catch (e): unknown" fs={30} mono color={INK} o={v('catchLbl')} weight={700} />
        </g>
      )}

      {/* ── the track ── */}
      {track > 0.01 && trackO > 0.01 && (
        <g opacity={trackO}>
          <Lane y={Y_OK} color={OK} x1={trackX} o={1} t={t} label="success" labelO={clamp(track * 2 - 0.6)} />
          <Lane y={Y_ERR} color={ERR} x1={trackX} o={1 - 0.6 * errDim} t={t} label="error" labelO={clamp(track * 2 - 0.6)} />
          <path d={CURVE_D} fill="none" stroke={ERR} strokeWidth={8} strokeOpacity={0.5 * (1 - 0.6 * errDim)} pathLength={1} strokeDasharray={`${clamp(track * 1.5 - 0.3)} 1`} strokeLinecap="round" />
          <Lane y={Y_DEF} color={DEFECT} x1={lerp(X0, X1, smooth(defLane))} o={defLane > 0.01 ? 1 : 0} t={t} dash label="defect: a bug nobody planned for" labelO={v('bugLbl')} />

          {/* catchTag station */}
          {station > 0.01 && (
            <g opacity={clamp(station * 2)}>
              {(() => {
                const topY = lerp(Y_ERR, Y_OK - 88, station);
                const glow = v('cat');
                return (
                  <g>
                    <rect x={STATION - 76} y={topY - 8} width={152} height={Y_ERR - topY + 26} rx={20} fill={OK} opacity={0.06 + 0.16 * glow} />
                    <rect x={STATION - 72} y={topY} width={14} height={Y_ERR - topY + 14} rx={5} fill={AMBER} />
                    <rect x={STATION + 58} y={topY} width={14} height={Y_ERR - topY + 14} rx={5} fill={AMBER} />
                    <rect x={STATION - 80} y={topY - 8} width={160} height={14} rx={6} fill={AMBER_TXT} />
                    {/* lift arrows */}
                    {[0, 1, 2].map((i) => {
                      const u = (t * 0.5 + i / 3) % 1;
                      const y = lerp(Y_ERR - 30, Y_OK + 30, u);
                      if (y < topY + 20) return null;
                      return <path key={i} d={`M ${STATION - 16} ${y + 8} L ${STATION} ${y - 8} L ${STATION + 16} ${y + 8}`} fill="none" stroke={OK_TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.45 * Math.sin(u * Math.PI)} />;
                    })}
                  </g>
                );
              })()}
            </g>
          )}
          {(() => {
            const list = smooth(v('stList'));
            const o = v('stLbl');
            if (o <= 0.01) return null;
            return (
              <g opacity={o}>
                <Label x={STATION} y={Y_ERR + 44} text={'catchTag("ReservedPortError")'} fs={26} mono color={INK} weight={700} o={1 - list} />
                <Label x={STATION - 90} y={Y_ERR + 44} text={'catchTag(["ParseError", "ReservedPortError"])'} fs={24} mono color={INK} weight={700} o={list} />
              </g>
            );
          })()}

          {/* the 3000 parked on success */}
          {(() => {
            if (run < 5.001) return null;
            const p = capsuleAt(run, 'green', 104);
            const n = v('n3000');
            const wobble = run2 > 5.5 && run2 < 6.2 ? 1 + 0.06 * Math.sin((run2 - 5.5) * Math.PI / 0.7) : 1;
            return (
              <Capsule id={ID} x={p.x} y={p.y} w={lerp(150, 224, n)} h={104} tone="green" k={wobble}>
                <text x={0} y={2} fill="#ffffff" fontSize={64} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central" opacity={n}>
                  3000
                </text>
                <path d="M -18 0 L -5 13 L 20 -14" fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={1 - n} />
              </Capsule>
            );
          })()}

          {/* the first run: loadPort("80") → ReservedPortError → lifted */}
          {(() => {
            if (run <= 0.01 || run >= 5) return null;
            const drop = clamp(run - 1);
            const flip = clamp(run - 4);
            const h = lerp(lerp(80, 104, drop), 104, flip);
            const p = capsuleAt(run, 'amber', h);
            const o = clamp(run * 4);
            const wA = capW('loadPort("80")', '', 30);
            const wE = capW('ReservedPortError', 'port: 80', 30);
            const bob = Math.sin(t * 3) * 1.5;
            return (
              <g opacity={o}>
                <Capsule id={ID} x={p.x} y={p.y + bob} w={lerp(wA, wE, smooth(drop))} h={h} tone="amber" name={'loadPort("80")'} o={1 - smooth(drop * 2.2)} />
                <Capsule id={ID} x={p.x} y={p.y + bob} w={lerp(lerp(wA, wE, smooth(drop)), 150, flip)} h={h} tone="coral" name="ReservedPortError" field="port: 80" o={smooth(drop * 2.2 - 1.1) * (1 - flip)} />
                <Capsule id={ID} x={p.x} y={p.y} w={150} h={104} tone="green" o={flip} />
              </g>
            );
          })()}
          <Label x={610} y={Y_ERR + 48} text="a value, not a throw" fs={28} color={ERR_TXT} o={v('valueLbl')} />

          {/* the second run: ParseError, lifted too */}
          {(() => {
            if (run2 <= 0.01 || run2 >= 5.98) return null;
            const r = 1 + (run2 / 4) * 3;
            const rr = run2 <= 4 ? r : run2;
            const flip = clamp(rr - 4);
            const p = capsuleAt(rr, 'coral', 84);
            const o = clamp(run2 * 3) * (1 - clamp((run2 - 5.6) * 3));
            return (
              <g opacity={o}>
                <Capsule id={ID} x={p.x} y={p.y} w={capW('ParseError', '', 30)} h={84} tone="coral" name="ParseError" o={1 - flip} />
                <Capsule id={ID} x={p.x} y={p.y} w={150} h={84} tone="green" o={flip} />
              </g>
            );
          })()}
          {v('leftLbl') > 0.01 && <Label x={420} y={Y_ERR - 40} text="no typed error left" fs={30} color={INK} o={v('leftLbl')} />}

          {/* the defect runs under everything and stops the program */}
          {boltRun > 0.01 && <Bolt x={lerp(X0 + 20, X1 - 30, boltRun)} y={Y_DEF} k={1.1} rot={Math.sin(t * 9) * 8} />}
          {stopU > 0.01 && (
            <g>
              <rect x={940} y={Y_OK - 150} width={X1 + 40 - 940} height={Y_DEF - Y_OK + 180} fill={`url(#${ID}-dark)`} opacity={stopU} />
              <g transform={`translate(${X1 - 20} ${(Y_OK + Y_ERR) / 2}) scale(${lerp(0.6, 1, smooth(stopU))})`} opacity={stopU}>
                <polygon points={Array.from({ length: 8 }, (_, i) => `${(46 * Math.cos(((i + 0.5) * Math.PI) / 4)).toFixed(1)},${(46 * Math.sin(((i + 0.5) * Math.PI) / 4)).toFixed(1)}`).join(' ')} fill={DEFECT} stroke="#ffd2b8" strokeWidth={3} />
                <rect x={-24} y={-6} width={48} height={12} rx={3} fill="#ffffff" />
              </g>
              <Label x={X1 - 20} y={Y_OK - 140} text="never ≠ no crash" fs={28} color={DEFECT} o={v('crashLbl')} weight={700} anchor="end" />
            </g>
          )}
        </g>
      )}

      {/* ── error capsules out of E ── */}
      {caps > 0.01 &&
        [CAP1, CAP2].map((c, i) => {
          const x = lerp(eSlot.x + (i ? 60 : -60), c.x, capU);
          const y = lerp(eSlot.y, c.y, capU);
          const k = lerp(0.25, 1, capU);
          const hot = i ? v('f2') : v('f1');
          return (
            <g key={c.name}>
              <Capsule id={ID} x={x} y={y} w={CAP_W} h={capH} tone="coral" k={k} o={clamp(caps * 3)}>
                <text x={0} y={lerp(0, -capH * 0.2, data)} fill="#ffffff" fontSize={38} fontFamily={MONO} fontWeight={800} textAnchor="middle" dominantBaseline="central">
                  {c.name}
                </text>
                <g opacity={data}>
                  <rect x={-mw(c.field, 30) / 2 - 16} y={capH * 0.2 - 23} width={mw(c.field, 30) + 32} height={46} rx={14} fill="#ffffff" fillOpacity={0.08 + 0.22 * hot} />
                  {/* the declared field, then the value this error really carries */}
                  <text x={0} y={capH * 0.2 + 1} fill="#ffffff" fontSize={30} fontFamily={MONO} fontWeight={600} textAnchor="middle" dominantBaseline="central" opacity={1 - clamp(hot * 2.5)}>
                    {c.field}
                  </text>
                  <text x={0} y={capH * 0.2 + 1} fill="#ffffff" fontSize={30} fontFamily={MONO} fontWeight={700} textAnchor="middle" dominantBaseline="central" opacity={clamp(hot * 2.5 - 1.5)}>
                    {c.value}
                  </text>
                </g>
              </Capsule>
            </g>
          );
        })}
      {tag > 0.01 && caps > 0.5 && (
        <g opacity={clamp(tag) * clamp(caps * 2 - 1)}>
          <Label x={CAP1.x} y={CAP1.y - capH / 2 - 44} text="tag = names what went wrong" fs={26} color={ERR_TXT} />
          <path d={`M ${CAP1.x} ${CAP1.y - capH / 2 - 26} L ${CAP1.x} ${CAP1.y - capH / 2 - 4}`} stroke={ERR_TXT} strokeWidth={3} />
        </g>
      )}

      {/* ── strip ── */}
      <TypeStrip id={ID} x={sx} y={sy} k={sk * lerp(0.6, 1, smooth(morph))} slots={slots} o={smooth(clamp(morph * 1.5))} />
      {/* labels under the slots while the strip is in the middle */}
      <Label x={aSlot.x} y={sy + 118} text="A = success" fs={30} color={OK_TXT} o={v('aLit') * (1 - up)} />
      <Label x={eSlot.x} y={sy + 118} text="E = error channel" fs={30} color={ERR_TXT} o={v('eRing') * (1 - up)} />

      {/* ── an error inside an error ── */}
      {(() => {
        const n = v('nest');
        if (n <= 0.01) return null;
        const g = smooth(v('glass'));
        const cr = v('crack');
        const cx = 640;
        const cy = 330 + Math.sin(t * 0.8) * 4;
        const W = 660;
        const H = 260;
        const crackD = 'M 200 -128 L 214 -84 L 192 -50 L 226 -8 L 204 30 L 232 72 L 214 128';
        return (
          <g>
            <Capsule id={ID} x={cx} y={cy} w={W} h={H} tone="coral" k={lerp(0.3, 1, n)} glass={g * 0.85} o={clamp(n * 2)}>
              {g > 0.01 && (
                <g opacity={g} transform={`translate(${Math.sin(t * 1.1) * 6} ${22 + Math.cos(t * 0.9) * 3}) scale(${lerp(0.6, 1, g)})`}>
                  <rect x={-180} y={-56} width={360} height={112} rx={56} fill={`url(#${ID}-cap-coral)`} stroke="#f58a76" strokeWidth={2.5} />
                  <rect x={-148} y={-51} width={296} height={36} rx={18} fill={`url(#${ID}-shine)`} opacity={0.5} />
                  <Label x={0} y={2} text="a deeper reason" fs={34} color="#ffffff" weight={700} o={v('nestLbl')} />
                </g>
              )}
              <Label x={0} y={lerp(0, -84, g)} text="an error" fs={lerp(48, 36, g)} color="#ffffff" weight={800} />
              {cr > 0.01 && (
                <g>
                  <path d={crackD} fill="none" stroke="#ffd2c8" strokeWidth={12} strokeOpacity={0.25} strokeLinejoin="round" pathLength={1} strokeDasharray={`${cr} 1`} />
                  <path d={crackD} fill="none" stroke="#ffffff" strokeWidth={4} strokeLinejoin="round" pathLength={1} strokeDasharray={`${cr} 1`} />
                  <path d="M 214 -84 L 250 -96 M 204 30 L 172 44 M 232 72 L 262 80" fill="none" stroke="#ffffff" strokeWidth={2.5} opacity={clamp(cr * 2 - 1)} />
                </g>
              )}
            </Capsule>
          </g>
        );
      })()}
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
