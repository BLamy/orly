// Proof of Work, chapter 4: the note itself, one big card with an empty signature slot. It leaves the
// phone unsigned, the provider grinds its nonce until its id has fourteen zero bits (the real chapter-2
// hash), it comes back with the same author and words, and only the phone can sign it.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { sha256Hex } from '../../primitives';
import recording from './chapter-4.voice.json';
import {
  BAD, CREATED_AT, CONTENT, CastDefs, DIM, GOOD, Gate, ID, ID_LIT, INK, IdGrid, Key, MINER_LIT, MONO, NOTE, UI,
  NOTE_LIT, NoteCard, Phone, Rack, SHEET, Tick, Txt, WIN_ID, WIN_NONCE, clamp, fmt, hexBits, lerp, minedSerial,
  smooth, zeroRun,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-proof-of-work-4';

// The same note as chapter 2, re-hashed here at load.
if (sha256Hex(minedSerial(WIN_NONCE)) !== WIN_ID) throw new Error('nonce 52,665 must reproduce the chapter-2 id');
const WIN_BITS = hexBits(WIN_ID);
if (zeroRun(WIN_BITS) !== 14) throw new Error('the mined id must have 14 zero bits');
const cache = new Map<number, number[]>();
const bitsFor = (n: number): number[] => {
  let b = cache.get(n);
  if (!b) {
    b = hexBits(sha256Hex(minedSerial(n)));
    if (cache.size > 300) cache.clear();
    cache.set(n, b);
  }
  return b;
};

// ---------------------------------------------------------------------------
// Layout (card in its own coordinates: 380 wide, rows from y 22, 50 each)
// ---------------------------------------------------------------------------
const CW = 380;
const ROWY = (i: number) => 22 + i * 50;
const SIG_Y = 22 + 6 * 50 + 6;
const CH = 22 + 6 * 50 + 60 + 16;
const CARD_C = { x: 450, y: 84, k: 1 };
const CARD_P = { x: 648, y: 128, k: 0.92 };
const CARD_H = { x: 470, y: 128, k: 0.92 };
const GRID_P = { x: 392, y: 178 };
const GRID_H = { x: 206, y: 178 };
const PITCH = 15;
const GW = 15 * PITCH + PITCH * 0.86;
const PHONE = { x: 112, y: 330 };
const RACK = { x: 1010, y: 190, w: 210, h: 250 };
const DOOR = { x: 1050, y: 200, w: 140, h: 260 };
const CHIP_X = [118, 202, 306];
const CHIP_W = [80, 98, 48];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string) => tl.channel(name, 0);
  const c = {
    phoneIn: ch('phoneIn'), doorIn: ch('doorIn'), count: ch('count'), drain: ch('drain'), countMove: ch('countMove'),
    cardIn: ch('cardIn'), rows: ch('rows'), bracket: ch('bracket'), sigPulse: ch('sigPulse'), doorOut: ch('doorOut'),
    key: ch('key'), unsigned: ch('unsigned'), rackIn: ch('rackIn'), ship: ch('ship'), fee: ch('fee'),
    spin: ch('spin'), heat: ch('heat'), gridIn: ch('gridIn'), power: ch('power'), landed: ch('landed'),
    back: ch('back'), sameA: ch('sameA'), sameW: ch('sameW'), newId: ch('newId'), newTag: ch('newTag'),
    noKey: ch('noKey'), l4Out: ch('l4Out'), turn: ch('turn'), stroke: ch('stroke'), sigLabel: ch('sigLabel'),
    rackOut: ch('rackOut'), gateIn: ch('gateIn'), open: ch('open'), authored: ch('authored'), gateOut: ch('gateOut'),
    rackBack: ch('rackBack'), work: ch('work'), author: ch('author'), feeOut: ch('feeOut'),
    doorLabel: ch('doorLabel'), phoneLabel: ch('phoneLabel'), battLabel: ch('battLabel'), noteLabel: ch('noteLabel'),
    labelsOut: ch('labelsOut'), doorLabelOut: ch('doorLabelOut'), readIt: ch('readIt'),
  };
  const v = voice;

  // line 0 — a relay wants twenty bits; a phone on a battery
  tl.tween(c.doorIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(c.doorLabel, 1, { at: v.on(0, 'relay') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.phoneIn, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  tl.tween(c.doorLabelOut, 1, { at: v.on(1, 'six things'), dur: 0.5, ease: ease.move });
  tl.tween(c.phoneLabel, 1, { at: v.on(0, 'phone'), dur: 0.4, ease: ease.enter });
  tl.tween(c.battLabel, 1, { at: v.on(0, 'battery'), dur: 0.4, ease: ease.enter });
  tl.tween(c.noteLabel, 1, { at: v.on(2, 'note'), dur: 0.5, ease: ease.enter });
  tl.tween(c.noteLabel, 0, { at: v.on(3, 'spin'), dur: 0.5, ease: ease.move });
  tl.tween(c.noteLabel, 1, { at: v.on(5, 'note'), dur: 0.5, ease: ease.enter });
  tl.tween(c.labelsOut, 1, { at: v.at(2), dur: 0.6, ease: ease.move });
  tl.tween(c.count, 1, { at: v.on(0, 'twenty'), dur: 1.6, ease: ease.move });
  tl.tween(c.drain, 1, { at: v.on(0, 'phone'), dur: 2.8, ease: ease.linear });

  // line 1 — the six hashed fields; the signature is not one of them
  tl.tween(c.countMove, 1, { at: v.at(1) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(c.cardIn, 1, { at: v.on(1, 'escape'), dur: 0.9, ease: ease.move });
  const rowWords = ['zero', 'author', 'timestamp', 'kind', 'tags', 'content'];
  rowWords.forEach((w, i) => tl.tween(c.rows, i + 1, { at: v.on(1, w) - 0.05, dur: 0.3, ease: ease.enter }));
  tl.tween(c.bracket, 1, { at: v.after(1, 'content'), dur: 0.6, ease: ease.draw });
  tl.tween(c.sigPulse, 1, { at: v.on(1, 'missing'), dur: 0.6, ease: ease.enter });

  // line 2 — unsigned draft shipped to a provider, key stays home
  tl.tween(c.doorOut, 1, { at: v.on(1, 'six things'), dur: 0.5, ease: ease.move });
  tl.tween(c.key, 1, { at: v.on(2, 'secret key'), dur: 0.5, ease: ease.pop });
  tl.tween(c.unsigned, 1, { at: v.on(2, 'unsigned'), dur: 0.5, ease: ease.enter });
  tl.tween(c.rackIn, 1, { at: v.on(2, 'ships') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(c.ship, 1, { at: v.on(2, 'ships'), dur: 1.3, ease: ease.move });
  tl.tween(c.fee, 1, { at: v.on(2, 'perhaps'), dur: 0.5, ease: ease.pop });

  // line 3 — the provider grinds: nonce up to 52,665, fourteen zero bits
  tl.tween(c.heat, 1, { at: v.on(3, 'spin'), dur: 0.8, ease: ease.enter });
  tl.tween(c.gridIn, 1, { at: v.on(3, 'spin'), dur: 0.6, ease: ease.enter });
  tl.tween(c.spin, 1, { at: v.on(3, 'spin'), dur: v.on(3, 'fourteen-bit') - v.on(3, 'spin'), ease: ease.linear });
  tl.tween(c.power, 1, { at: v.on(3, 'datacenter'), dur: 0.6, ease: ease.enter });
  tl.tween(c.landed, 1, { at: v.on(3, 'fourteen-bit'), dur: 0.6, ease: ease.pop });
  tl.tween(c.heat, 0.25, { at: v.on(3, 'fourteen-bit') + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(c.feeOut, 1, { at: v.at(3), dur: 0.5, ease: ease.move });

  // line 4 — back comes the draft: same author, same words, new nonce tag and heavy id
  tl.tween(c.back, 1, { at: v.on(4, 'back'), dur: 1.2, ease: ease.move });
  tl.tween(c.sameA, 1, { at: v.on(4, 'same'), dur: 0.4, ease: ease.pop });
  tl.tween(c.sameW, 1, { at: v.on(4, 'same#2'), dur: 0.4, ease: ease.pop });
  tl.tween(c.newId, 1, { at: v.on(4, 'heavy'), dur: 0.4, ease: ease.pop });
  tl.tween(c.newTag, 1, { at: v.on(4, 'nonce'), dur: 0.4, ease: ease.pop });
  tl.tween(c.noKey, 1, { at: v.on(4, 'never'), dur: 0.6, ease: ease.move });
  tl.tween(c.readIt, 1, { at: v.on(4, 'read'), dur: 0.5, ease: ease.enter });

  // line 5 — the phone signs; a relay asking fourteen bits opens
  tl.tween(c.l4Out, 1, { at: v.at(5), dur: 0.5, ease: ease.move });
  tl.tween(c.rackOut, 1, { at: v.at(5), dur: 0.6, ease: ease.move });
  tl.tween(c.turn, 1, { at: v.on(5, 'sign') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.stroke, 1, { at: v.on(5, 'sign') + 0.4, dur: 1.4, ease: ease.move });
  tl.tween(c.sigLabel, 1, { at: v.on(5, 'cheap'), dur: 0.5, ease: ease.enter });
  tl.tween(c.gateIn, 1, { at: v.on(5, 'heavy') - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(c.open, 1, { at: v.on(5, 'strict'), dur: 0.7, ease: ease.move });
  tl.tween(c.authored, 1, { at: v.on(5, 'authored'), dur: 0.5, ease: ease.enter });

  // line 6 — work can be hired; authorship cannot
  tl.tween(c.gateOut, 1, { at: v.at(6), dur: 0.5, ease: ease.move });
  tl.tween(c.rackBack, 1, { at: v.at(6) + 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.work, 1, { at: v.on(6, 'work'), dur: 0.6, ease: ease.enter });
  tl.tween(c.author, 1, { at: v.on(6, 'authorship'), dur: 0.6, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

function Padlock({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <path d="M-9,-2 v-8 a9,9 0 0 1 18,0 v8" fill="none" stroke={NOTE_LIT} strokeWidth={3.5} />
      <rect x={-13} y={-2} width={26} height={20} rx={4} fill={NOTE} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const t = s.t;

  // card placement
  const ship = smooth(g('ship'));
  const back = smooth(g('back'));
  const cin = smooth(g('cardIn'));
  const pos = {
    x: lerp(lerp(CARD_C.x, CARD_P.x, ship), CARD_H.x, back),
    y: lerp(lerp(CARD_C.y + 80 * (1 - cin), CARD_P.y, ship), CARD_H.y, back),
    k: lerp(lerp(CARD_C.k, CARD_P.k, ship), CARD_H.k, back),
  };
  pos.y += 4 * Math.sin(t * 1.3);
  const gridPos = { x: lerp(GRID_P.x, GRID_H.x, back), y: lerp(GRID_P.y, GRID_H.y, back) };

  // the nonce while grinding
  const spin = g('spin');
  const nonce = spin <= 0 ? 0 : spin >= 1 ? WIN_NONCE : Math.round(spin * WIN_NONCE);
  const bits = nonce === WIN_NONCE ? WIN_BITS : bitsFor(nonce);
  const landed = g('landed');
  const hasNonce = spin > 0;

  const rows = g('rows');
  const rowGlow = (i: number) => clamp(rows - i) * (1 - g('ship'));
  const sigFilled = g('stroke') >= 1;
  const sameA = g('sameA') * (1 - g('l4Out'));
  const sameW = g('sameW') * (1 - g('l4Out'));
  const work = g('work');
  const author = g('author');
  const authored = g('authored');

  // the tags row's chips
  const tagChips: ReactNode = (
    <g opacity={hasNonce ? 1 : 0}>
      {['nonce', String(nonce), '14'].map((v, i) => (
        <g key={i}>
          <rect x={CHIP_X[i]} y={ROWY(4) + 8} width={CHIP_W[i]} height={34} rx={6} fill={SHEET} stroke={i === 1 ? NOTE : i === 2 ? GOOD : ID} strokeWidth={1.5} />
          <text x={CHIP_X[i] + CHIP_W[i] / 2} y={ROWY(4) + 33} textAnchor="middle" fontSize={22} fontFamily={MONO} fontWeight={700} fill={i === 1 ? NOTE_LIT : i === 2 ? GOOD : ID_LIT}>
            {v}
          </text>
        </g>
      ))}
    </g>
  );

  const lo = 1 - g('labelsOut');
  const cardRows = [
    { label: '', value: '0', glow: rowGlow(0), glowColor: ID_LIT },
    { label: 'author', value: '8e0d3d3e…', glow: Math.max(rowGlow(1), authored * (1 - author), author), glowColor: author > 0 ? GOOD : ID_LIT },
    { label: 'time', value: String(CREATED_AT), glow: rowGlow(2), glowColor: ID_LIT, labelOpacity: lo },
    { label: 'kind', value: '1', glow: rowGlow(3), glowColor: ID_LIT, labelOpacity: lo },
    { label: 'tags', value: hasNonce ? '' : '[ ]', glow: Math.max(rowGlow(4), g('newTag') * (1 - g('l4Out')), work), glowColor: work > 0 ? MINER_LIT : g('newTag') > 0 ? NOTE_LIT : ID_LIT },
    { label: 'content', value: CONTENT, color: NOTE_LIT, glow: rowGlow(5), glowColor: ID_LIT, labelOpacity: lo },
  ];

  // phone, battery, key
  const battery = lerp(1, 0.15, g('drain'));
  const keyTurn = g('turn');
  const stroke = g('stroke');

  // L0 counter
  const count = g('count');
  const countMove = smooth(g('countMove'));
  const doorOp = g('doorIn') * (1 - g('doorOut'));
  const rackOp = g('rackIn') * (1 - g('rackOut')) + g('rackBack');
  const heat = g('heat');

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* ---- the phone ---- */}
      <Phone x={PHONE.x} y={PHONE.y} s={1} battery={battery} opacity={g('phoneIn')} glow={keyTurn * (1 - stroke)} />
      <Txt x={PHONE.x} y={PHONE.y - 108} size={26} color={MINER_LIT} opacity={g('phoneLabel') * (1 - work)}>
        a phone
      </Txt>
      <Txt x={PHONE.x + 40} y={PHONE.y + 130} size={24} color={battery < 0.3 ? BAD : INK} weight={500} opacity={g('battLabel') * (1 - g('key'))}>
        on a battery
      </Txt>
      {/* key, locked on the phone */}
      {g('key') > 0.01 && (
        <g opacity={g('key')}>
          <Key x={PHONE.x - 6} y={PHONE.y + 132} s={1.1} turn={keyTurn} color={NOTE_LIT} />
          <Padlock x={PHONE.x + 44} y={PHONE.y + 130} s={1} opacity={1 - keyTurn} />
          <Txt x={PHONE.x + 10} y={PHONE.y + 182} size={22} weight={500} color={NOTE_LIT} opacity={1 - clamp(g('spin') * 20)}>
            key stays here
          </Txt>
        </g>
      )}
      {/* the signing stroke, phone → signature slot */}
      {stroke > 0.01 && stroke < 1 && (
        <circle
          cx={lerp(PHONE.x + 40, pos.x + (CW / 2) * pos.k, smooth(stroke))}
          cy={lerp(PHONE.y + 132, pos.y + (SIG_Y + 24) * pos.k, smooth(stroke)) - Math.sin(Math.PI * stroke) * 90}
          r={9}
          fill={GOOD}
        />
      )}

      {/* ---- L0: the relay's demand ---- */}
      {doorOp > 0.01 && (
        <g>
          <Gate p={P} x={DOOR.x} y={DOOR.y} w={DOOR.w} h={DOOR.h} price="20" priceSize={64} label={g('doorLabel') > 0.5 && g('doorLabelOut') < 0.5 ? 'say a relay wants 20' : undefined} opacity={doorOp} />
        </g>
      )}
      {count > 0.01 && doorOp > 0.01 && (
        <g opacity={doorOp}>
          <Txt x={lerp(620, DOOR.x + DOOR.w / 2, countMove)} y={lerp(320, DOOR.y + DOOR.h + 50, countMove)} size={lerp(64, 26, countMove)} weight={800} mono color={INK}>
            <tspan fill={ID_LIT}>2²⁰</tspan>
            <tspan>{` ≈ ${fmt(count * 1048576)}`}</tspan>
            <tspan x={lerp(620, DOOR.x + DOOR.w / 2, countMove)} dy={lerp(52, 30, countMove)} fontSize={lerp(32, 22, countMove)} fill={DIM} fontWeight={500} fontFamily={UI}>
              hashes
            </tspan>
          </Txt>
        </g>
      )}

      {/* ---- the provider ---- */}
      {rackOp > 0.01 && (
        <g opacity={Math.min(1, rackOp)}>
          <Rack p={P} x={RACK.x} y={RACK.y} w={RACK.w} h={RACK.h} heat={heat} t={t} />
          <Txt x={RACK.x + RACK.w / 2} y={RACK.y - 20} size={26} color={MINER_LIT}>
            provider
          </Txt>
          {g('fee') > 0.01 && (
            <g opacity={clamp(g('fee') - g('feeOut'))}>
              <path d={`M${RACK.x + 10},${RACK.y - 96} h170 l16,20 l-16,20 h-170 Z`} fill={NOTE} opacity={0.92} />
              <Txt x={RACK.x + 95} y={RACK.y - 68} size={22} color="#1a1206" halo={false} weight={700}>
                perhaps for a fee
              </Txt>
            </g>
          )}
          <Txt x={RACK.x + RACK.w} y={RACK.y + RACK.h + 46} size={24} anchor="end" color={MINER_LIT} weight={600} opacity={g('power') * (1 - g('back'))}>
            datacenter power
          </Txt>
          {/* no key here */}
          {g('noKey') > 0.01 && (
            <g opacity={g('noKey') * (1 - g('rackOut'))}>
              <Key x={RACK.x + RACK.w / 2 + 8} y={RACK.y + RACK.h + 40} s={1.1} color={DIM} crossed={g('noKey')} />
              <Txt x={RACK.x + RACK.w / 2} y={RACK.y + RACK.h + 96} size={24} color={BAD}>
                never had the key
              </Txt>
            </g>
          )}
          {g('readIt') > 0.01 && (
            <g opacity={g('readIt') * (1 - g('l4Out'))}>
              <path d={`M${RACK.x - 22},${RACK.y - 66} Q${RACK.x - 4},${RACK.y - 84} ${RACK.x + 14},${RACK.y - 66} Q${RACK.x - 4},${RACK.y - 48} ${RACK.x - 22},${RACK.y - 66} Z`} fill="none" stroke={NOTE_LIT} strokeWidth={2.5} />
              <circle cx={RACK.x - 4} cy={RACK.y - 66} r={5} fill={NOTE_LIT} />
              <Txt x={RACK.x + 26} y={RACK.y - 58} size={24} anchor="start" color={NOTE_LIT}>
                read the draft
              </Txt>
            </g>
          )}
          <Txt x={RACK.x + RACK.w / 2} y={RACK.y + RACK.h + 46} size={28} color={MINER_LIT} weight={700} opacity={work}>
            work: can be hired
          </Txt>
        </g>
      )}

      {/* ---- the id grid (made at the provider) ---- */}
      {g('gridIn') > 0.01 && (
        <g>
          <IdGrid p={P} x={gridPos.x} y={gridPos.y} pitch={PITCH} bits={bits} t={t} run={zeroRun(bits)} tone={landed > 0.5 ? 'good' : 'lit'} opacity={g('gridIn')} shine={t} />
          <Txt x={gridPos.x + GW / 2} y={gridPos.y - 22} size={26} color={landed > 0.5 ? GOOD : ID_LIT} opacity={g('gridIn') * (1 - g('newId') * (1 - g('l4Out')))}>
            {landed > 0.5 ? '14 zero bits' : 'the id'}
          </Txt>
          <Txt x={gridPos.x + GW / 2} y={gridPos.y + GW + 40} size={26} color={NOTE_LIT} weight={700} opacity={landed * (1 - g('l4Out')) * (1 - g('newId'))}>
            {`nonce ${fmt(WIN_NONCE)}`}
          </Txt>
          {g('newId') > 0.01 && (
            <g opacity={g('newId') * (1 - g('l4Out'))}>
              <rect x={gridPos.x - 8} y={gridPos.y - 8} width={GW + 16} height={GW + 16} rx={8} fill="none" stroke={NOTE_LIT} strokeWidth={3} />
              <rect x={gridPos.x + GW - 46} y={gridPos.y - 62} width={58} height={30} rx={8} fill={NOTE_LIT} />
              <Txt x={gridPos.x + GW - 17} y={gridPos.y - 40} size={20} color="#1a1206" halo={false} weight={800}>
                new
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ---- the note ---- */}
      {g('cardIn') > 0.01 && (
        <g transform={`translate(${pos.x} ${pos.y}) scale(${pos.k})`} opacity={cin}>
          <NoteCard
            p={P}
            x={0}
            y={0}
            w={CW}
            labelW={104}
            size={24}
            rows={cardRows}
            sig={sigFilled ? 'filled' : 'empty'}
            sigGlow={g('sigPulse') * (0.6 + 0.4 * Math.sin(t * 4)) * (1 - g('ship'))}
          />
          {tagChips}
          <Txt x={CW / 2} y={-22} size={30} color={NOTE} opacity={g('noteLabel')}>
            the note
          </Txt>
          {/* the bracket over the six hashed rows */}
          {g('bracket') > 0.01 && (
            <g opacity={g('bracket') * (1 - g('ship'))}>
              <path d={`M${CW + 14},${ROWY(0) + 4} h14 V${ROWY(6) - 6} h-14`} fill="none" stroke={ID_LIT} strokeWidth={3} />
              <Txt x={CW + 44} y={ROWY(3) + 8} size={28} anchor="start" color={ID_LIT}>
                hashed → id
              </Txt>
              <Txt x={CW + 44} y={SIG_Y + 32} size={26} anchor="start" color={BAD} opacity={g('sigPulse')}>
                not in the hash
              </Txt>
            </g>
          )}
          {/* unsigned */}
          <Txt x={CW / 2} y={CH + 40} size={26} color={BAD} weight={700} opacity={g('unsigned') * (1 - g('back'))}>
            unsigned draft
          </Txt>
          {/* same / new marks */}
          <Tick x={CW + 28} y={ROWY(1) + 25} s={0.8} opacity={sameA} />
          <Tick x={CW + 28} y={ROWY(5) + 25} s={0.8} opacity={sameW} />
          <Txt x={CW + 54} y={ROWY(1) + 34} size={26} anchor="start" color={GOOD} opacity={sameA}>
            same
          </Txt>
          <g opacity={g('newTag') * (1 - g('l4Out'))}>
            <rect x={CW + 14} y={ROWY(4) + 10} width={58} height={30} rx={8} fill={NOTE_LIT} />
            <Txt x={CW + 43} y={ROWY(4) + 32} size={20} color="#1a1206" halo={false} weight={800}>
              new
            </Txt>
          </g>
          <Txt x={CW / 2} y={CH + 40} size={26} color={GOOD} weight={700} opacity={g('sigLabel') * (1 - author)}>
            one cheap signature
          </Txt>
          <Txt x={CW / 2} y={CH + 40} size={28} color={GOOD} weight={700} opacity={author}>
            authorship: cannot
          </Txt>
        </g>
      )}

      {/* ---- L5: a relay asking fourteen bits ---- */}
      {g('gateIn') > 0.01 && (
        <Gate p={P} x={DOOR.x} y={DOOR.y} w={DOOR.w} h={DOOR.h} price="14" priceSize={64} label="relay: 14 bits" open={g('open')} verdict={g('open')} opacity={g('gateIn') * (1 - g('gateOut'))} />
      )}
      {author > 0.01 && (
        <path
          d={`M${PHONE.x + 60},${PHONE.y + 132} Q${PHONE.x + 220},${PHONE.y + 190} ${pos.x + 30},${pos.y + (SIG_Y + 24) * pos.k}`}
          fill="none"
          stroke={GOOD}
          strokeWidth={3}
          strokeDasharray="7 6"
          opacity={author}
        />
      )}
      {work > 0.01 && (
        <path
          d={`M${RACK.x - 10},${RACK.y + 120} Q${(RACK.x + pos.x + CW * pos.k) / 2},${RACK.y + 160} ${pos.x + CW * pos.k + 8},${pos.y + (ROWY(4) + 25) * pos.k}`}
          fill="none"
          stroke={MINER_LIT}
          strokeWidth={3}
          strokeDasharray="7 6"
          opacity={work}
        />
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
