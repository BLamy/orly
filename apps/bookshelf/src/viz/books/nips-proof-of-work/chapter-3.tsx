// Proof of Work, chapter 3: a spam operation mines 120 real notes to six bits; they pile into columns
// by the zero bits each one reached; three lucky ones reach thirteen, stroll up to a strict client's
// door, and bounce off it once the client reads the target they committed to: six.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BAD, CastDefs, Cross, DIM, GOOD, Gate, ID, ID_LIT, INK, MONO, NOTE, NOTE_LIT, NoteCard, RUN,
  Rack, SHEET, Tick, Txt, WELL, clamp, hash01, lerp, seg, smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-proof-of-work-3';

// ---------------------------------------------------------------------------
// The real mined population: 120 notes ("spam <i>", created_at 1700000000 + i), each mined to a
// committed target of 6, keeping the zero bits each one actually reached.
// ---------------------------------------------------------------------------
const ACHIEVED = [
  8, 6, 6, 6, 8, 6, 6, 6, 7, 8, 6, 7, 6, 8, 7, 7, 7, 6, 6, 7, 7, 6, 6, 13,
  8, 6, 6, 6, 7, 6, 6, 7, 6, 6, 6, 7, 6, 7, 13, 6, 7, 6, 6, 8, 7, 6, 10, 7,
  7, 9, 6, 8, 10, 6, 6, 13, 7, 7, 6, 8, 6, 6, 6, 8, 7, 6, 6, 7, 8, 6, 6, 7,
  8, 6, 6, 6, 9, 7, 6, 6, 6, 8, 6, 7, 6, 6, 6, 11, 7, 8, 6, 7, 6, 7, 7, 9,
  8, 8, 6, 6, 7, 6, 7, 6, 6, 6, 6, 7, 7, 7, 6, 7, 8, 9, 9, 6, 11, 6, 7, 6,
];
const N = ACHIEVED.length;
const COLS = [6, 7, 8, 9, 10, 11, 12, 13];
const COUNTS = COLS.map((d) => ACHIEVED.filter((a) => a === d).length);
if (N !== 120 || COUNTS.join() !== '59,33,16,5,2,2,0,3') throw new Error('the mined population must match the recorded run');
const LUCKY = ACHIEVED.map((d, i) => [d, i] as const).filter(([d]) => d === 13).map(([, i]) => i);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const BASE = 468;
const COL_X0 = 300;
const COL_DX = 104;
const PITCH = 15;
const DOT_R = 6.2;
const colX = (d: number) => COL_X0 + (d - 6) * COL_DX;
const slotOf: number[] = (() => {
  const seen = new Map<number, number>();
  return ACHIEVED.map((d) => {
    const k = seen.get(d) ?? 0;
    seen.set(d, k + 1);
    return k;
  });
})();
const dotPos = (i: number) => {
  const d = ACHIEVED[i];
  const k = slotOf[i];
  const row = Math.floor(k / 4);
  const inRow = Math.min(4, COUNTS[d - 6] - row * 4);
  const j = k - row * 4;
  return { x: colX(d) + (j - (inRow - 1) / 2) * PITCH, y: BASE - 10 - row * PITCH };
};
const RACK_BIG = { x: 110, y: 150, w: 250, h: 270 };
const RACK_SMALL = { x: 58, y: 58, w: 120, h: 130 };
const MOUTH = { x: 190, y: 130 };
const DOOR = { x: 1100, y: 200, w: 110, h: 250 };
const LIFT_Y = 300;
const luckyLift = (k: number) => ({ x: colX(13) - 40 + k * 40, y: LIFT_Y });
const luckyDoor = (k: number) => ({ x: DOOR.x - 36, y: DOOR.y + 70 + k * 62 });
const CARD = { x: 460, y: 170, w: 380 };
const CARD_END = { x: 380, y: 200 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string) => tl.channel(name, 0);
  const c = {
    rackIn: ch('rackIn'), six: ch('six'), sixtyFour: ch('sixtyFour'), coin: ch('coin'), stream: ch('stream'),
    shrink: ch('shrink'), rain: ch('rain'), counts: ch('counts'), hi67: ch('hi67'), tail: ch('tail'),
    lucky: ch('lucky'), got: ch('got'), aimed: ch('aimed'), x128: ch('x128'), tickets: ch('tickets'),
    doorIn: ch('doorIn'), stroll: ch('stroll'), pass: ch('pass'), tux: ch('tux'), stripsOut: ch('stripsOut'),
    cardIn: ch('cardIn'), slot6: ch('slot6'), confess: ch('confess'), judge: ch('judge'), committed: ch('committed'),
    required: ch('required'), bounce: ch('bounce'), nocommit: ch('nocommit'), refuse: ch('refuse'),
    pileOut: ch('pileOut'), endMove: ch('endMove'), declared: ch('declared'), publicU: ch('publicU'),
    rackOut: ch('rackOut'), rackGone: ch('rackGone'), honestIn: ch('honestIn'), pays: ch('pays'), paidTick: ch('paidTick'),
  };
  const v = voice;

  // line 0 — the spam operation, six bits a note
  tl.tween(c.rackIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(c.six, 1, { at: v.on(0, 'six'), dur: 0.6, ease: ease.enter });
  tl.tween(c.sixtyFour, 1, { at: v.on(0, 'sixty'), dur: 0.5, ease: ease.pop });
  tl.tween(c.coin, 1, { at: v.on(0, 'pocket'), dur: 0.5, ease: ease.pop });
  tl.tween(c.stream, 1, { at: v.on(0, 'every message') - 0.1, dur: 0.6, ease: ease.enter });

  // line 1 — 120 real notes fall into columns
  tl.tween(c.shrink, 1, { at: v.at(1) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(c.rain, 1, { at: v.on(1, 'one hundred'), dur: 4.6, ease: ease.linear });
  tl.tween(c.counts, 1, { at: v.on(1, 'most'), dur: 0.5, ease: ease.enter });
  tl.tween(c.hi67, 1, { at: v.on(1, 'six'), dur: 0.5, ease: ease.enter });
  tl.tween(c.hi67, 0, { at: v.on(1, 'but'), dur: 0.6, ease: ease.move });
  tl.tween(c.tail, 1, { at: v.on(1, 'tail'), dur: 0.6, ease: ease.enter });

  // line 2 — three lucky ones: aimed 6, got 13, × 128
  tl.tween(c.lucky, 1, { at: v.on(2, 'three'), dur: 0.9, ease: ease.move });
  tl.tween(c.got, 1, { at: v.on(2, 'thirteen'), dur: 0.6, ease: ease.enter });
  tl.tween(c.aimed, 1, { at: v.on(2, 'paid'), dur: 0.6, ease: ease.enter });
  tl.tween(c.x128, 1, { at: v.on(2, '128'), dur: 0.5, ease: ease.pop });
  tl.tween(c.tickets, 1, { at: v.on(2, 'tickets') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(c.tail, 0, { at: v.on(2, 'three'), dur: 0.5, ease: ease.move });

  // line 3 — the strict client; judged by hash alone, they stroll past
  tl.tween(c.doorIn, 1, { at: v.on(3, 'strict'), dur: 0.6, ease: ease.enter });
  tl.tween(c.stroll, 1, { at: v.on(3, 'those three') - 0.2, dur: 1.6, ease: ease.move });
  tl.tween(c.pass, 1, { at: v.on(3, 'stroll'), dur: 0.5, ease: ease.pop });
  tl.tween(c.tux, 1, { at: v.on(3, 'tuxedo') - 0.4, dur: 0.5, ease: ease.pop });
  tl.tween(c.stripsOut, 1, { at: v.at(3) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.rackGone, 1, { at: v.at(3), dur: 0.5, ease: ease.move });

  // line 4 — the third slot: six
  tl.tween(c.cardIn, 1, { at: v.on(4, 'third slot') - 0.4, dur: 0.8, ease: ease.move });
  tl.tween(c.slot6, 1, { at: v.on(4, 'six'), dur: 0.5, ease: ease.pop });
  tl.tween(c.confess, 1, { at: v.on(4, 'confession'), dur: 0.5, ease: ease.enter });
  tl.tween(c.judge, 1, { at: v.on(4, 'judge'), dur: 0.7, ease: ease.draw });

  // line 5 — committed 6 against required 13: all three bounce; no commitment, refused
  tl.tween(c.committed, 1, { at: v.on(5, 'committed'), dur: 0.5, ease: ease.pop });
  tl.tween(c.required, 1, { at: v.on(5, 'required'), dur: 0.5, ease: ease.pop });
  tl.tween(c.bounce, 1, { at: v.on(5, 'all three'), dur: 1.3, ease: ease.move });
  tl.tween(c.nocommit, 1, { at: v.on(5, 'note with') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(c.refuse, 1, { at: v.on(5, 'refused'), dur: 0.9, ease: ease.move });

  // line 6 — a declared price, paid in public
  tl.tween(c.pileOut, 1, { at: v.at(6), dur: 0.9, ease: ease.move });
  tl.tween(c.rackOut, 1, { at: v.at(6), dur: 0.9, ease: ease.move });
  tl.tween(c.endMove, 1, { at: v.at(6) + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(cam, { x: 610, y: 300, k: 1.15 }, { at: v.at(6) + 0.3, dur: 1.6, ease: ease.move });
  tl.tween(c.declared, 1, { at: v.on(6, 'declared'), dur: 0.5, ease: ease.enter });
  tl.tween(c.publicU, 1, { at: v.on(6, 'paid'), dur: 0.5, ease: ease.enter });
  // a spammer can declare thirteen — and then pays for all thirteen bits
  tl.tween(c.honestIn, 1, { at: v.on(6, 'can declare'), dur: 0.8, ease: ease.move });
  tl.tween(c.pays, 1, { at: v.on(6, 'pays'), dur: 1.4, ease: ease.linear });
  tl.tween(c.paidTick, 1, { at: v.on(6, 'pays') + 1.4, dur: 0.5, ease: ease.pop });
  return { tl, cam, c };
}
const scene = buildScene();

/** A small amber note glyph (for the stream). */
function MiniNote({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-14} y={-18} width={28} height={36} rx={5} fill={SHEET} stroke={NOTE} strokeWidth={2} />
      <path d="M-8,-8 h16 M-8,0 h12 M-8,8 h14" stroke={NOTE_LIT} strokeWidth={2} opacity={0.7} />
    </g>
  );
}

function Bowtie({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-14,-8 L0,0 L-14,8 Z M14,-8 L0,0 L14,8 Z" fill="#111" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle r={3} fill={INK} />
    </g>
  );
}

function Cells({ x, y, n, pitch = 30 }: { x: number; y: number; n: number; pitch?: number }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    out.push(<rect key={i} x={x + i * pitch} y={y} width={pitch * 0.84} height={pitch * 0.84} rx={4} fill={WELL} stroke={ID_LIT} strokeOpacity={0.6} strokeWidth={1.5} />);
  }
  return (
    <g>
      {out}
      <rect x={x - 4} y={y - 4} width={n * pitch - pitch * 0.16 + 8} height={pitch * 0.84 + 8} rx={6} fill="none" stroke={RUN} strokeWidth={2.5} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const t = s.t;

  const shrink = smooth(g('shrink'));
  const rackOp = g('rackIn') * (1 - g('rackOut')) * (1 - g('rackGone'));
  const rk = {
    x: lerp(RACK_BIG.x, RACK_SMALL.x, shrink),
    y: lerp(RACK_BIG.y, RACK_SMALL.y, shrink),
    w: lerp(RACK_BIG.w, RACK_SMALL.w, shrink),
    h: lerp(RACK_BIG.h, RACK_SMALL.h, shrink),
  };
  const l0Op = 1 - shrink;
  const rain = g('rain');
  const pileOp = 1 - g('pileOut');
  const lucky = g('lucky');
  const stroll = g('stroll');
  const bounce = g('bounce');
  const doorOp = g('doorIn');
  const endMove = smooth(g('endMove'));

  // landed count
  const landedU = (i: number) => clamp(rain * (N + 12) - i, 0, 12) / 12;
  let landed = 0;
  for (let i = 0; i < N; i++) if (landedU(i) >= 1) landed++;

  // ---- the dots ----
  const dots: ReactNode[] = [];
  if (rain > 0 && pileOp > 0.01) {
    for (let i = 0; i < N; i++) {
      const u = landedU(i);
      if (u <= 0) continue;
      const p = dotPos(i);
      const e = smooth(u);
      const x = lerp(MOUTH.x, p.x, e);
      const y = lerp(MOUTH.y, p.y, e) - Math.sin(Math.PI * e) * 60;
      const d = ACHIEVED[i];
      if (d === 13) continue; // the lucky three are drawn on top
      const fill = d <= 7 ? ID_LIT : ID;
      const r = DOT_R;
      const hi = d <= 7 ? g('hi67') : 0;
      dots.push(<circle key={i} cx={x} cy={y} r={r * (1 + 0.25 * hi)} fill={fill} opacity={d <= 7 ? 0.95 : 0.85} />);
    }
  }
  const luckyDots: ReactNode[] = [];
  if (rain > 0) {
    LUCKY.forEach((i, k) => {
      const u = landedU(i);
      if (u <= 0) return;
      const p = dotPos(i);
      const e = smooth(u);
      let x = lerp(MOUTH.x, p.x, e);
      let y = lerp(MOUTH.y, p.y, e) - Math.sin(Math.PI * e) * 60;
      const lu = smooth(lucky);
      const L = luckyLift(k);
      x = lerp(x, L.x, lu);
      y = lerp(y, L.y, lu);
      const D = luckyDoor(k);
      const su = smooth(clamp(stroll * 1.2 - k * 0.1));
      x = lerp(x, D.x, su);
      y = lerp(y, D.y, su);
      const bu = smooth(clamp(bounce * 1.15 - k * 0.07));
      x = lerp(x, p.x, bu);
      y = lerp(y, p.y, bu) - Math.sin(Math.PI * bu) * 90;
      // at the end the three gather beside the card
      const ex = x;
      const ey = y;
      const r = lerp(lerp(DOT_R, 13, lu), 8, bu);
      const bob = Math.sin(t * 2 + k) * 3 * lu;
      const op = 1 - g('pileOut');
      luckyDots.push(
        <g key={i} opacity={op}>
          {lu > 0.3 && <circle cx={ex} cy={ey + bob} r={r + 8} fill={NOTE_LIT} opacity={0.18} />}
          <circle cx={ex} cy={ey + bob} r={r} fill={lu > 0.3 ? NOTE_LIT : ID} />
          <Bowtie x={ex} y={ey + bob + r + 4} s={0.8} opacity={g('tux') * (1 - bu)} />
          <Tick x={ex - 40} y={ey + bob} s={0.75} opacity={g('pass') * (1 - bounce * 3)} />
        </g>,
      );
    });
  }

  const tailOp = g('tail');
  const countsOp = g('counts') * pileOp * (1 - lucky);
  const stripsOp = (1 - g('stripsOut'));
  const cardOp = g('cardIn');
  const cardX = lerp(CARD.x, CARD_END.x, endMove);
  const cardY = lerp(CARD.y, CARD_END.y, endMove);
  const doorX = lerp(DOOR.x, 820, endMove);
  const slot6 = g('slot6');
  const refuse = g('refuse');
  const nocommit = g('nocommit');

  // nonce chips drawn on the card's tag row
  const tagRowY = cardY + 22 + 1 * 50;
  const chipX = cardX + 22 + 84;
  const chipW = [86, 50, 46];
  const chipXs = [chipX, chipX + 92, chipX + 148];

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* ---- the spam operation ---- */}
      <Rack p={P} x={rk.x} y={rk.y} w={rk.w} h={rk.h} heat={0.8} t={t} opacity={rackOp} />
      <Txt x={rk.x + rk.w / 2} y={rk.y - 20} size={lerp(32, 24, shrink)} color={BAD} opacity={rackOp}>
        spam operation
      </Txt>
      {/* six bits, sixty four hashes */}
      {g('six') > 0.01 && l0Op > 0.01 && (
        <g opacity={g('six') * l0Op}>
          <Cells x={500} y={200} n={6} pitch={52} />
          <Txt x={500} y={176} size={30} anchor="start" color={INK}>
            6 bits per note
          </Txt>
          <Txt x={500} y={350} size={64} anchor="start" weight={800} mono color={NOTE_LIT} opacity={g('sixtyFour')}>
            2⁶ = 64
          </Txt>
          <Txt x={500} y={392} size={30} anchor="start" color={INK} opacity={g('sixtyFour')}>
            hashes a note
          </Txt>
        </g>
      )}
      {/* the stream of notes, pouring out */}
      {g('stream') > 0.01 && l0Op > 0.01 && (
        <g opacity={g('stream') * l0Op}>
          {Array.from({ length: 9 }, (_, k) => {
            const ph = (t * 0.45 + k / 9) % 1;
            const x = lerp(RACK_BIG.x + RACK_BIG.w + 20, 1220, ph);
            const y = 500 - Math.sin(ph * Math.PI) * 40 + hash01(k, 2) * 20;
            return <MiniNote key={k} x={x} y={y} s={0.9} opacity={Math.sin(ph * Math.PI)} />;
          })}
          {g('coin') > 0.01 && (
            <g opacity={g('coin')}>
              <circle cx={1010} cy={300} r={44} fill={`url(#${P}-coin)`} stroke="#fde68a" strokeWidth={2} transform={`translate(1010 300) scale(${Math.abs(Math.cos(t * 2))} 1) translate(-1010 -300)`} />
              <Txt x={1010} y={378} size={28} color={NOTE_LIT}>
                pocket change
              </Txt>
            </g>
          )}
        </g>
      )}
      {/* compact labels beside the small rack */}
      {shrink > 0.01 && (
        <g opacity={shrink * rackOp}>
          <Txt x={200} y={98} size={24} anchor="start" color={INK} weight={500}>
            aims for 6 bits
          </Txt>
          <Txt x={200} y={130} size={24} anchor="start" color={INK} weight={500}>
            ≈ 64 hashes a note
          </Txt>
          <Txt x={200} y={172} size={30} anchor="start" color={ID_LIT} weight={700} opacity={rain > 0 ? pileOp : 0}>
            {`${landed} notes`}
          </Txt>
        </g>
      )}

      {/* ---- the pile ---- */}
      {rain > 0 && pileOp > 0.01 && (
        <g opacity={pileOp}>
          <line x1={COL_X0 - 60} y1={BASE + 4} x2={colX(13) + 60} y2={BASE + 4} stroke={DIM} strokeWidth={2} />
          <text fontFamily={MONO} fontSize={26} fontWeight={600} fill={INK}>
            {COLS.map((d) => (
              <tspan key={d} x={colX(d)} y={BASE + 38} textAnchor="middle" fill={d === 13 && tailOp > 0 ? NOTE_LIT : INK}>
                {d}
              </tspan>
            ))}
          </text>
          <Txt x={colX(9.5)} y={BASE + 76} size={24} color={DIM} weight={500}>
            zero bits each note reached
          </Txt>
          {tailOp > 0.01 && (
            <rect x={colX(10) - 44} y={BASE - 90} width={colX(13) - colX(10) + 88} height={100} rx={20} fill={NOTE_LIT} opacity={0.08 * tailOp} stroke={NOTE_LIT} strokeOpacity={0.6 * tailOp} strokeWidth={2} strokeDasharray="8 6" />
          )}
          {dots}
          {countsOp > 0.01 && (
            <g>
              {COLS.map((d, j) => (
                <Txt key={d} x={colX(d)} y={BASE - 22 - Math.ceil(COUNTS[j] / 4) * PITCH} size={26} mono weight={700} color={j < 2 ? RUN : ID_LIT} opacity={countsOp}>
                  {String(COUNTS[j])}
                </Txt>
              ))}
            </g>
          )}
          <Txt x={1180} y={BASE + 76} size={22} anchor="end" color={DIM} weight={500} opacity={rain > 0.2 ? 1 : 0}>
            example notes, real hashes
          </Txt>
        </g>
      )}
      {luckyDots}
      {lucky > 0.01 && (
        <Txt x={colX(13)} y={LIFT_Y - 36} size={26} color={NOTE_LIT} opacity={lucky * (1 - doorOp)}>
          3 lucky notes
        </Txt>
      )}

      {/* ---- aimed vs got ---- */}
      {g('got') > 0.01 && stripsOp > 0.01 && (
        <g opacity={stripsOp}>
          <g opacity={g('aimed')}>
            <Txt x={600} y={118} size={26} anchor="end" color={INK}>
              aimed: 6
            </Txt>
            <Cells x={616} y={96} n={6} pitch={28} />
          </g>
          <g opacity={g('got')}>
            <Txt x={600} y={168} size={26} anchor="end" color={NOTE_LIT}>
              got: 13
            </Txt>
            <Cells x={616} y={146} n={13} pitch={28} />
          </g>
          <g opacity={g('x128')} transform={`translate(${1100} 142) scale(${0.7 + 0.3 * g('x128')})`}>
            <Txt x={0} y={0} size={56} weight={800} color={RUN} mono>
              ×128
            </Txt>
            <Txt x={0} y={40} size={28} color={DIM} weight={600}>
              = 2⁷ the work
            </Txt>
          </g>
        </g>
      )}

      {/* ---- the strict client's door ---- */}
      {doorOp > 0.01 && (
        <g>
          <Gate
            p={P}
            x={doorX}
            y={DOOR.y}
            w={DOOR.w}
            h={DOOR.h}
            price="13"
            priceSize={60}
            label={g('required') > 0.5 ? 'required: 13' : 'strict client'}
            open={0}
            verdict={Math.max(clamp(bounce * 3), refuse > 0 && refuse < 1 ? Math.sin(Math.PI * refuse) : 0) * (1 - endMove)}
            verdictKind="no"
            opacity={doorOp}
          />
          <Txt x={1230} y={DOOR.y - 72} size={24} anchor="end" color={GOOD} opacity={g('pass') * (1 - g('cardIn'))}>
            hash alone: all pass
          </Txt>
          <Txt x={1230} y={DOOR.y - 72} size={26} anchor="end" color={BAD} opacity={clamp(bounce * 3) * (1 - g('pileOut'))}>
            6 &lt; 13: rejected
          </Txt>
        </g>
      )}

      {/* ---- one lucky note, opened ---- */}
      {cardOp > 0.01 && (
        <g opacity={cardOp}>
          <NoteCard
            p={P}
            x={cardX}
            y={cardY}
            w={CARD.w}
            labelW={84}
            size={24}
            rows={[
              { label: 'content', value: 'spam 23', color: NOTE_LIT },
              { label: 'tags', value: '' },
            ]}
            sig="none"
          />
          {['nonce', 'n', '6'].map((v, i) => {
            const isSix = i === 2;
            const sc = isSix ? 1 + 0.35 * slot6 : 1;
            const cx = chipXs[i] + chipW[i] / 2;
            const cy = tagRowY + 25;
            return (
              <g key={i} transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})`}>
                <rect x={chipXs[i]} y={tagRowY + 8} width={chipW[i]} height={34} rx={6} fill={SHEET} stroke={isSix ? NOTE_LIT : i === 1 ? NOTE : ID} strokeWidth={isSix ? 2.5 : 1.5} />
                <text x={cx} y={tagRowY + 32} textAnchor="middle" fontSize={22} fontFamily={MONO} fontWeight={700} fill={isSix ? NOTE_LIT : i === 0 ? ID_LIT : INK}>
                  {v}
                </text>
              </g>
            );
          })}
          <Txt x={cardX + CARD.w / 2} y={cardY - 20} size={28} color={NOTE}>
            a lucky note
          </Txt>
          <Txt x={chipXs[2] + chipW[2] / 2} y={tagRowY + 92} size={26} color={NOTE_LIT} opacity={g('confess') * (1 - g('committed'))}>
            what it aimed for
          </Txt>
          <Txt x={chipXs[2] + chipW[2] / 2} y={tagRowY + 92} size={28} color={NOTE_LIT} weight={700} opacity={g('committed')}>
            committed: 6
          </Txt>
          {g('judge') > 0.01 && (
            <g opacity={1 - endMove}>
              <path
                d={`M${doorX - 16},${DOOR.y + 24} Q${(doorX + chipXs[2]) / 2 + 20},${DOOR.y - 30} ${lerp(doorX - 16, chipXs[2] + chipW[2] + 16, g('judge'))},${lerp(DOOR.y + 24, tagRowY + 20, g('judge'))}`}
                fill="none"
                stroke={GOOD}
                strokeWidth={3}
                strokeDasharray="8 6"
              />
              <Txt x={940} y={DOOR.y - 34} size={26} color={GOOD} opacity={seg(g('judge'), 0.6, 1)}>
                judge the aim
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ---- a note with no commitment ---- */}
      {nocommit > 0.01 && (
        <g opacity={clamp(nocommit * 3) * (1 - clamp((refuse - 0.6) * 2.5))}>
          {(() => {
            const back = refuse > 0.45 ? smooth((refuse - 0.45) / 0.55) : 0;
            const x = lerp(700, DOOR.x - 140, smooth(nocommit)) - back * 160;
            const y = 404;
            return (
              <g>
                <rect x={x - 110} y={y - 26} width={220} height={52} rx={10} fill={SHEET} stroke={NOTE} strokeWidth={2} />
                <rect x={x - 96} y={y - 16} width={70} height={32} rx={6} fill="none" stroke={ID} strokeWidth={1.5} />
                <text x={x - 61} y={y + 7} textAnchor="middle" fontSize={20} fontFamily={MONO} fill={ID_LIT} fontWeight={700}>
                  nonce
                </text>
                <rect x={x - 18} y={y - 16} width={40} height={32} rx={6} fill="none" stroke={NOTE} strokeWidth={1.5} />
                <text x={x + 2} y={y + 7} textAnchor="middle" fontSize={20} fontFamily={MONO} fill={INK} fontWeight={700}>
                  n
                </text>
                <rect x={x + 30} y={y - 16} width={64} height={32} rx={6} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="5 5" />
                <Txt x={x} y={y - 40} size={24} color={BAD}>
                  no commitment
                </Txt>
                <Cross x={x - 140} y={y} s={0.9} opacity={refuse > 0.1 ? 1 : 0} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ---- a note that declares 13, and pays for 13 bits ---- */}
      {g('honestIn') > 0.01 && (
        <g opacity={g('honestIn')}>
          {(() => {
            const x = lerp(260, 380, smooth(g('honestIn')));
            const y = 420;
            const pays = g('pays');
            return (
              <g>
                <rect x={x} y={y - 28} width={236} height={56} rx={10} fill={SHEET} stroke={NOTE} strokeWidth={2} />
                <rect x={x + 12} y={y - 17} width={78} height={34} rx={6} fill="none" stroke={ID} strokeWidth={1.5} />
                <text x={x + 51} y={y + 7} textAnchor="middle" fontSize={20} fontFamily={MONO} fill={ID_LIT} fontWeight={700}>
                  nonce
                </text>
                <rect x={x + 98} y={y - 17} width={40} height={34} rx={6} fill="none" stroke={NOTE} strokeWidth={1.5} />
                <text x={x + 118} y={y + 7} textAnchor="middle" fontSize={20} fontFamily={MONO} fill={INK} fontWeight={700}>
                  n
                </text>
                <rect x={x + 146} y={y - 17} width={78} height={34} rx={6} fill={SHEET} stroke={GOOD} strokeWidth={2.5} />
                <text x={x + 185} y={y + 8} textAnchor="middle" fontSize={24} fontFamily={MONO} fill={GOOD} fontWeight={800}>
                  13
                </text>
                <Txt x={x + 250} y={y + 9} size={26} anchor="start" color={GOOD}>
                  declares 13
                </Txt>
                {/* thirteen zero bits, paid one by one */}
                {Array.from({ length: 13 }, (_, i) => {
                  const u = clamp(pays * 13 - i);
                  if (u <= 0) return null;
                  return (
                    <rect key={i} x={x + i * 18.2} y={y + 42} width={15} height={15} rx={3} fill={WELL} stroke={ID_LIT} strokeOpacity={0.7} strokeWidth={1.5} opacity={u} />
                  );
                })}
                {g('paidTick') > 0.01 && (
                  <rect x={x - 4} y={y + 38} width={13 * 18.2 + 5} height={23} rx={5} fill="none" stroke={RUN} strokeWidth={2} opacity={g('paidTick')} />
                )}
                <Txt x={x + 250} y={y + 56} size={24} anchor="start" color={INK} opacity={clamp(pays * 3)}>
                  pays for 13
                </Txt>
                <Tick x={doorX + DOOR.w / 2} y={DOOR.y + DOOR.h - 36} s={0.9} opacity={g('paidTick')} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ---- the closing words ---- */}
      <Txt x={640} y={116} size={40} weight={800} color={INK} opacity={g('declared')}>
        <tspan>a declared price,</tspan>
        <tspan fill={NOTE_LIT} opacity={g('publicU')}>
          {' paid in public'}
        </tspan>
      </Txt>
      {g('tickets') > 0.01 && g('tickets') < 1 && (
        <circle cx={260} cy={160} r={30 + 40 * g('tickets')} fill="none" stroke={ID_LIT} strokeWidth={3} opacity={1 - g('tickets')} />
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
