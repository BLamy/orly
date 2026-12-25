// Proof of Work, chapter 1: the 256-bit id as a big grid, flipped like coins, its leading zeros counted,
// the 002f trap unfolded, and the spec's 36-zero id stamped as a receipt.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { sha256Hex } from '../../primitives';
import recording from './chapter-1.voice.json';
import {
  Bolt, CREATED_AT, CONTENT, CastDefs, Coin, Cross, DIM, GOOD, ID, ID_LIT, INK, IdGrid, MONO, NOTE,
  NOTE_LIT, NoteCard, PUBKEY, Pickaxe, RUN, SPEC_ID, SpanBracket, Tick, Txt, clamp, fmt, hash01,
  hexBits, lerp, seg, smooth, zeroRun,
} from './cast';

const voice = voiceTrack(recording);

const P = 'nips-proof-of-work-1';

// ---------------------------------------------------------------------------
// Real data: the plain note's id (SHA-256 of its NIP-01 serialization), the spec's 002f and 36-bit ids.
// ---------------------------------------------------------------------------
const SERIAL = JSON.stringify([0, PUBKEY, CREATED_AT, 1, [], CONTENT]);
const PLAIN_ID = sha256Hex(SERIAL);
const PLAIN_BITS = hexBits(PLAIN_ID);
const PLAIN_DIFF = zeroRun(PLAIN_BITS);
const TRAP_BITS = hexBits('002f');
if (zeroRun(TRAP_BITS) !== 10) throw new Error('002f must have 10 leading zero bits');
const SPEC_BITS = hexBits(SPEC_ID);
if (zeroRun(SPEC_BITS) !== 36) throw new Error('the spec id must have 36 leading zero bits');
const hexLines = (h: string) => [0, 1, 2, 3].map((g) => h.slice(g * 16, g * 16 + 16));
const PLAIN_HEX = hexLines(PLAIN_ID);
const SPEC_HEX = hexLines(SPEC_ID);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PITCH = 28;
const CELL = PITCH * 0.86;
const GX0 = 418; // grid centred
const GX1 = 762; // grid on the right (odds and receipt)
const GY = 112;
const GW = 15 * PITCH + CELL;
const BOX = { x: 700, y: 330 };
const CARD = { x: 60, y: 156, w: 400 };
const HEX_X = 900;
const hexY = (g: number) => GY + (g * 4 + 2) * PITCH - 3;
// the 002f strip
const SP = 66;
const SC = SP * 0.86;
const SX = 640 - (15 * SP + SC) / 2;
const SY = 300;
const digitX = (g: number, squeeze: number) => {
  const spread = SX + g * 4 * SP + (3 * SP + SC) / 2;
  const tight = 640 + (g - 1.5) * 124;
  return lerp(spread, tight, squeeze);
};
const TRAP_FROM = ['e', 'c', '9', 'a'];
const TRAP_TO = ['0', '0', '2', 'f'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string) => tl.channel(name, 0);
  const c = {
    cardIn: ch('cardIn'), squash: ch('squash'), suck: ch('suck'), boxIn: ch('boxIn'), burst: ch('burst'),
    boxOut: ch('boxOut'), l256: ch('l256'), scaleIn: ch('scaleIn'), scaleOut: ch('scaleOut'),
    hexIn: ch('hexIn'), hexOut: ch('hexOut'), coinIn: ch('coinIn'), settleP: ch('settleP'), noMem: ch('noMem'),
    cursor: ch('cursor'), firstOne: ch('firstOne'), diff: ch('diff'), diffLabel: ch('diffLabel'), l2Out: ch('l2Out'),
    fold: ch('fold'), hexLab: ch('hexLab'), foldUp: ch('foldUp'), morph: ch('morph'), squeeze: ch('squeeze'),
    zeros2: ch('zeros2'), unfold: ch('unfold'), trapRun: ch('trapRun'), ten: ch('ten'), trapOut: ch('trapOut'),
    reflip: ch('reflip'), hex2In: ch('hex2In'), specRun: ch('specRun'), big36: ch('big36'), nine: ch('nine'),
    hex2Out: ch('hex2Out'), move: ch('move'), barIn: ch('barIn'), halve: ch('halve'), billion: ch('billion'),
    churn: ch('churn'), stamp: ch('stamp'), bolt: ch('bolt'), checkArrow: ch('checkArrow'), tick: ch('tick'),
    checkLabel: ch('checkLabel'), pick: ch('pick'), life: ch('life'), evLab: ch('evLab'),
  };
  const v = voice;
  tl.tween(c.life, 1, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — serialize, hash, 256 bits fall out
  tl.tween(c.cardIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(c.evLab, 1, { at: v.on(0, 'event') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.squash, 1, { at: v.on(0, 'serialize') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(c.boxIn, 1, { at: 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(c.suck, 1, { at: v.on(0, 'hash'), dur: 0.8, ease: ease.move });
  tl.tween(c.burst, 1, { at: v.on(0, 'two hundred') - 0.12, dur: 1.3, ease: ease.linear });
  tl.tween(c.boxOut, 1, { at: v.on(0, 'two hundred') + 1.2, dur: 0.6, ease: ease.move });
  tl.tween(c.l256, 1, { at: v.on(0, 'bits'), dur: 0.5, ease: ease.enter });
  tl.tween(c.scaleIn, 1, { at: v.on(0, 'how much'), dur: 0.6, ease: ease.enter });
  tl.tween(c.scaleOut, 1, { at: v.end(0) + 0.3, dur: 0.5, ease: ease.move });

  // line 1 — the actual digest; 256 coin flips settle on it
  tl.tween(c.hexIn, 1, { at: v.on(1, 'here'), dur: 1.8, ease: ease.linear });
  tl.tween(c.coinIn, 1, { at: v.on(1, 'coin'), dur: 0.5, ease: ease.enter });
  tl.tween(c.settleP, 1, { at: v.on(1, 'flipped'), dur: 3.9, ease: ease.linear });
  tl.tween(c.noMem, 1, { at: v.on(1, 'no memory'), dur: 0.4, ease: ease.enter });
  tl.tween(c.hexOut, 1, { at: v.end(1) + 0.5, dur: 0.5, ease: ease.move });

  // line 2 — read from the top left, count zeros before the first one
  tl.tween(c.cursor, 1, { at: v.on(2, 'read'), dur: 1.4, ease: ease.move });
  tl.tween(c.firstOne, 1, { at: v.on(2, 'first'), dur: 0.4, ease: ease.pop });
  tl.tween(c.diff, 1, { at: v.on(2, 'that count'), dur: 0.5, ease: ease.pop });
  tl.tween(c.diffLabel, 1, { at: v.on(2, 'difficulty'), dur: 0.4, ease: ease.enter });
  tl.tween(c.l2Out, 1, { at: v.at(3), dur: 0.5, ease: ease.move });

  // line 3 — the hex trap
  tl.tween(c.fold, 1, { at: v.on(3, 'count bits'), dur: 1.3, ease: ease.move });
  tl.tween(c.hexLab, 1, { at: v.on(3, 'count bits') + 1.0, dur: 0.5, ease: ease.enter });
  tl.tween(c.foldUp, 1, { at: v.on(3, 'the digits'), dur: 0.6, ease: ease.move });
  tl.tween(c.morph, 1, { at: v.on(3, 'zero') - 0.05, dur: 0.22, ease: ease.move });
  tl.tween(c.morph, 2, { at: v.on(3, 'zero#2') - 0.05, dur: 0.22, ease: ease.move });
  tl.tween(c.morph, 3, { at: v.on(3, 'two') - 0.05, dur: 0.22, ease: ease.move });
  tl.tween(c.morph, 4, { at: v.on(3, 'f') - 0.05, dur: 0.22, ease: ease.move });
  tl.tween(c.squeeze, 1, { at: v.on(3, 'look') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.zeros2, 1, { at: v.on(3, 'look'), dur: 0.4, ease: ease.enter });
  tl.tween(c.squeeze, 0, { at: v.on(3, 'unfold'), dur: 0.6, ease: ease.move });
  tl.tween(c.zeros2, 0, { at: v.on(3, 'unfold'), dur: 0.4, ease: ease.move });
  tl.tween(c.unfold, 1, { at: v.on(3, 'unfold') + 0.2, dur: 1.8, ease: ease.linear });
  tl.tween(c.trapRun, 10, { at: v.on(3, 'true run'), dur: 0.9, ease: ease.linear });
  tl.tween(c.ten, 1, { at: v.on(3, 'ten'), dur: 0.5, ease: ease.pop });

  // line 4 — the spec's own id: 36 zeros
  tl.tween(c.trapOut, 1, { at: v.at(4), dur: 0.5, ease: ease.move });
  tl.tween(c.fold, 0, { at: v.at(4) + 0.2, dur: 1.3, ease: ease.move });
  tl.tween(c.reflip, 1, { at: v.at(4) + 0.2, dur: 2.2, ease: ease.linear });
  tl.tween(c.hex2In, 1, { at: v.on(4, 'spec'), dur: 1.2, ease: ease.linear });
  tl.tween(c.specRun, 36, { at: v.on(4, 'thirty'), dur: 1.3, ease: ease.linear });
  tl.tween(c.big36, 1, { at: v.on(4, 'six'), dur: 0.5, ease: ease.pop });
  tl.tween(c.nine, 1, { at: v.on(4, 'nine'), dur: 0.6, ease: ease.enter });

  // line 5 — each zero halves the chance; 1 in 68,719,476,736
  tl.tween(c.hex2Out, 1, { at: v.at(5), dur: 0.5, ease: ease.move });
  tl.tween(c.move, 1, { at: v.at(5), dur: 1.1, ease: ease.move });
  tl.tween(c.barIn, 1, { at: v.on(5, 'extra'), dur: 0.5, ease: ease.enter });
  tl.tween(c.halve, 36, { at: v.on(5, 'halves'), dur: 3.0, ease: ease.linear });
  tl.tween(c.billion, 1, { at: v.on(5, 'sixty'), dur: 0.5, ease: ease.pop });
  tl.tween(c.churn, 1, { at: v.on(5, 'hashed'), dur: 0.25, ease: ease.enter });
  tl.tween(c.churn, 0, { at: v.on(5, 'again') - 0.1, dur: 0.6, ease: ease.move });

  // line 6 — a receipt, checked in one hash
  tl.tween(c.stamp, 1, { at: v.on(6, 'receipt'), dur: 0.45, ease: ease.pop });
  tl.tween(c.bolt, 1, { at: v.on(6, 'electricity'), dur: 0.4, ease: ease.pop });
  tl.tween(c.checkArrow, 1, { at: v.on(6, 'checkable'), dur: 0.6, ease: ease.draw });
  tl.tween(c.tick, 1, { at: v.on(6, 'checkable') + 0.55, dur: 0.4, ease: ease.pop });
  tl.tween(c.checkLabel, 1, { at: v.on(6, 'microseconds') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.pick, 1, { at: v.on(6, 'mining') - 0.1, dur: 0.6, ease: ease.pop });
  return { tl, cam, c };
}
const scene = buildScene();

// times used by Render to pick which bits are showing
const T_TRAP_BITS = voice.on(3, 'the digits') + 0.3; // strip switches to 002f once folded into digits
const T_SPEC = voice.at(4) + 0.2;
const HASHED = [voice.on(5, 'hashed'), voice.on(5, 'hashed#2'), voice.on(5, 'hashed#3')];

function Scale({ x, y, t, opacity }: { x: number; y: number; t: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const a = 9 * Math.sin(t * 1.4);
  const rad = (a * Math.PI) / 180;
  const L = 92;
  const lx = x - L * Math.cos(rad);
  const ly = y - L * Math.sin(rad);
  const rx = x + L * Math.cos(rad);
  const ry = y + L * Math.sin(rad);
  const pan = (px: number, py: number, child: ReactNode) => (
    <g>
      <path d={`M${px},${py} L${px - 34},${py + 66} M${px},${py} L${px + 34},${py + 66}`} stroke={DIM} strokeWidth={2} />
      <path d={`M${px - 44},${py + 66} Q${px},${py + 92} ${px + 44},${py + 66} Z`} fill="#2a3444" stroke={INK} strokeWidth={2} />
      {child}
    </g>
  );
  return (
    <g opacity={opacity}>
      <path d={`M${x},${y} L${x},${y + 180} M${x - 50},${y + 184} H${x + 50}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <path d={`M${lx},${ly} L${rx},${ry}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={y} r={8} fill={NOTE_LIT} />
      {pan(lx, ly, <rect x={lx - 20} y={ly + 30} width={40} height={40} rx={6} fill={`url(#${P}-lit)`} />)}
      {pan(rx, ry, <Txt x={rx} y={ry + 66} size={56} color={NOTE_LIT} weight={800}>?</Txt>)}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const t = s.t;

  // --- which bits, which settle ---
  const isSpec = t >= T_SPEC;
  const bits = isSpec ? SPEC_BITS : PLAIN_BITS;
  const settleP = g('settleP');
  const reflip = g('reflip');
  const churn = g('churn');
  const settle = (i: number): number => {
    if (isSpec) {
      const r = clamp((reflip * (256 + 40) - i) / 40);
      return Math.min(r, 1 - churn * (0.6 + 0.4 * hash01(i, 9)));
    }
    return clamp((settleP * (256 + 40) - i) / 40);
  };

  // grid position
  const move = g('move');
  const gx = lerp(GX0, GX1, move);
  const fold = g('fold');
  const burst = g('burst');
  const arrive = (i: number) => clamp(burst * 1.6 - hash01(i, 1) * 0.6);

  // run outline on the grid
  const specRun = g('specRun');
  const runShown = isSpec ? specRun * (1 - churn) : 0;

  // L2 cursor
  const cursor = g('cursor');
  const l2Out = g('l2Out');

  // L5 halvings
  const halve = g('halve');
  const k = Math.floor(halve + 1e-6);
  const markOp = 0.85 * (1 - g('billion'));
  const mark = (i: number) => (isSpec && i < k && churn < 0.5 ? markOp : 0);

  // labels
  const l256 = g('l256') * (1 - l2Out);
  const hexOp = g('hexIn') > 0 ? 1 - g('hexOut') : 0;
  const hex2Op = g('hex2In') > 0 ? 1 - g('hex2Out') : 0;

  // coin
  const coinOp = g('coinIn') * (1 - g('hexOut'));
  const settledCount = Math.min(256, Math.max(0, Math.floor(settleP * (256 + 40) - 40 + 1)));
  const lastBit = settledCount > 0 ? PLAIN_BITS[settledCount - 1] : 1;

  // L0 card → line → box
  const squash = g('squash');
  const suck = g('suck');
  const boxOp = g('boxIn') * (1 - g('boxOut'));

  // grid render (normal, or morphing into the 002f strip)
  let gridNode: ReactNode = null;
  if (fold <= 0.001) {
    gridNode = (
      <IdGrid
        p={P}
        x={gx}
        y={GY}
        pitch={PITCH}
        bits={bits}
        t={t}
        settle={settle}
        run={runShown}
        arrive={burst < 1 ? arrive : undefined}
        from={BOX}
        mark={mark}
        shine={t}
      />
    );
  } else {
    gridNode = <StripMorph s={s} fold={fold} gx={gx} settle={settle} bits={bits} isSpec={isSpec} />;
  }

  // hex characters typed in
  const typed = (lines: string[], u: number) => {
    const n = Math.floor(u * 64 + 1e-6);
    return lines.map((ln, gI) => ln.slice(0, clamp(n - gI * 16, 0, 16)));
  };

  // stamp
  const stamp = g('stamp');

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs p={P} />

      {/* ---- line 0: the note, its serialization, the hash box ---- */}
      {squash < 1 && (
        <g transform={`translate(0 ${BOX.y}) scale(1 ${lerp(1, 0.06, smooth(squash))}) translate(0 ${-BOX.y})`}>
          <NoteCard
            p={P}
            x={CARD.x}
            y={CARD.y}
            w={CARD.w}
            labelW={112}
            size={26}
            opacity={g('cardIn') * (1 - seg(squash, 0.6, 1))}
            rows={[
              { label: 'author', value: '8e0d3d3e…' },
              { label: 'time', value: String(CREATED_AT) },
              { label: 'kind', value: '1' },
              { label: 'tags', value: '[ ]' },
              { label: 'content', value: CONTENT, color: NOTE_LIT },
            ]}
          />
          <Txt x={CARD.x + CARD.w / 2} y={CARD.y - 22} size={30} color={NOTE} opacity={g('evLab') * (1 - squash)}>
            the event
          </Txt>
        </g>
      )}
      {squash > 0.3 && suck < 1 && (
        <g
          opacity={seg(squash, 0.3, 0.8) * (1 - seg(suck, 0.7, 1))}
          transform={`translate(${BOX.x} 0) scale(${lerp(1, 0.02, smooth(suck))} 1) translate(${-BOX.x} 0)`}
        >
          <Txt x={40} y={BOX.y + 8} size={20} anchor="start" mono color={NOTE_LIT} weight={500}>
            {'[0,"8e0d…",1700000000,1,[],"pow on nostr"]'}
          </Txt>
        </g>
      )}
      {boxOp > 0.01 && (
        <g opacity={boxOp} transform={`translate(${BOX.x} ${BOX.y}) scale(${1 + 0.08 * Math.sin(t * 9) * suck * (1 - burst)})`}>
          <circle r={170} fill={ID} opacity={0.06} />
          <circle r={135} fill={ID} opacity={0.08} />
          <rect x={-120} y={-120} width={240} height={240} rx={34} fill="#0c1b1d" stroke={ID_LIT} strokeWidth={3} />
          <rect x={-104} y={-104} width={208} height={208} rx={26} fill="none" stroke={ID} strokeWidth={2.5} strokeDasharray="10 10" opacity={1 - suck} transform={`rotate(${t * 25})`} />
          <Txt x={0} y={12 + 150 * suck} size={36} color={ID_LIT} mono weight={700}>
            hash
          </Txt>
        </g>
      )}
      {suck > 0.01 && burst < 1 && (
        <IdGrid p={P} x={BOX.x - 95} y={BOX.y - 95} pitch={12} bits={PLAIN_BITS} t={t} settle={() => 0} opacity={suck * (1 - burst)} />
      )}

      {/* ---- the hero: the id grid ---- */}
      {burst > 0 && gridNode}

      <Txt x={gx + GW / 2} y={GY - 26} size={32} color={ID_LIT} opacity={l256}>
        256 bits
      </Txt>
      <Scale x={1090} y={250} t={t} opacity={g('scaleIn') * (1 - g('scaleOut'))} />
      <Txt x={1090} y={510} size={28} opacity={g('scaleIn') * (1 - g('scaleOut'))}>
        how much does
      </Txt>
      <Txt x={1090} y={546} size={28} opacity={g('scaleIn') * (1 - g('scaleOut'))}>
        it weigh?
      </Txt>

      {/* ---- line 1: hex digest beside its rows, and the coin ---- */}
      {hexOp > 0.01 && (
        <g opacity={hexOp}>
          <Txt x={HEX_X} y={GY - 26} size={22} color={DIM} anchor="start" weight={500}>
            digest, hashed just now
          </Txt>
          {typed(PLAIN_HEX, g('hexIn')).map((ln, gI) => (
            <Txt key={gI} x={HEX_X} y={hexY(gI)} size={24} mono anchor="start" color={ID_LIT} weight={600}>
              {ln}
            </Txt>
          ))}
        </g>
      )}
      {coinOp > 0.01 && (
        <g opacity={coinOp}>
          <Coin p={P} x={250} y={260} r={62} spin={settleP > 0 && settleP < 1 ? t * 2.2 : 0} face={lastBit ? 'H' : 'T'} />
          <Txt x={250} y={380} size={26} color={INK}>
            {settleP > 0 ? `flip ${Math.max(1, settledCount)} of 256` : 'one coin flip'}
          </Txt>
          <Txt x={250} y={418} size={22} color={DIM} weight={500}>
            H = lit, T = dark
          </Txt>
          <Txt x={250} y={470} size={26} color={NOTE_LIT} opacity={g('noMem')}>
            no memory
          </Txt>
        </g>
      )}

      {/* ---- line 2: the cursor stops at the first one ---- */}
      {cursor > 0 && l2Out < 1 && (
        <g opacity={1 - l2Out}>
          {(() => {
            const cx = lerp(gx - 70, gx + CELL / 2, smooth(cursor));
            const cy = GY + CELL / 2;
            const fo = g('firstOne');
            return (
              <g>
                <circle cx={cx} cy={cy} r={22 + 3 * Math.sin(t * 6)} fill="none" stroke={RUN} strokeWidth={3} />
                {fo > 0.01 && (
                  <g opacity={fo}>
                    <path d={`M${gx + CELL / 2},${GY - 16} L${gx + CELL / 2},${GY - 46}`} stroke={RUN} strokeWidth={3} />
                    <Txt x={gx - 6} y={GY - 54} size={26} anchor="start">
                      first 1
                    </Txt>
                  </g>
                )}
              </g>
            );
          })()}
          <Txt x={250} y={330} size={130} weight={800} color={RUN} opacity={g('diff')} mono>
            {String(PLAIN_DIFF)}
          </Txt>
          <Txt x={250} y={390} size={32} color={ID_LIT} opacity={g('diffLabel')}>
            difficulty
          </Txt>
          <Txt x={250} y={428} size={24} color={DIM} weight={500} opacity={g('diffLabel')}>
            leading zero bits
          </Txt>
        </g>
      )}

      {/* ---- line 3: 002f ---- */}
      {fold > 0.001 && !isSpec && <TrapOverlay s={s} />}

      {/* ---- line 4: the spec id, 36 zeros ---- */}
      {hex2Op > 0.01 && (
        <g opacity={hex2Op}>
          <Txt x={HEX_X} y={GY - 26} size={22} color={DIM} anchor="start" weight={500}>
            the spec’s example id
          </Txt>
          {typed(SPEC_HEX, g('hex2In')).map((ln, gI) => (
            <Txt key={gI} x={HEX_X} y={hexY(gI)} size={24} mono anchor="start" color={gI === 0 ? INK : ID_LIT} weight={600}>
              {ln}
            </Txt>
          ))}
          {g('nine') > 0.01 && (
            <g opacity={g('nine')}>
              <SpanBracket x1={HEX_X} x2={HEX_X + 9 * 14.45} y={hexY(0) + 14} color={RUN} />
              <Txt x={HEX_X + 65} y={hexY(0) + 62} size={28} color={RUN}>
                9 hex zeros
              </Txt>
            </g>
          )}
        </g>
      )}
      {g('big36') > 0.01 && (
        <g>
          <Txt x={250} y={300} size={130} weight={800} mono color={RUN} opacity={g('big36') * (1 - move)}>
            36
          </Txt>
          <Txt x={250} y={350} size={30} color={ID_LIT} opacity={g('big36') * (1 - move)}>
            zeros in a row
          </Txt>
          {/* in the run itself once the grid has moved */}
          <Txt x={gx + GW / 2} y={GY + PITCH + 2} size={38} weight={800} color={RUN} opacity={move * (1 - churn)}>
            36 zeros
          </Txt>
        </g>
      )}

      {/* ---- line 5: halvings and the odds ---- */}
      {g('barIn') > 0.01 && (
        <g opacity={g('barIn')}>
          <Txt x={90} y={132} size={26} anchor="start" color={DIM} weight={500}>
            chance per try
          </Txt>
          <rect x={90} y={150} width={560} height={34} rx={6} fill="none" stroke={ID} strokeWidth={2} strokeOpacity={0.6} />
          <rect x={90} y={150} width={Math.max(2, 560 / Math.pow(2, halve))} height={34} rx={6} fill={`url(#${P}-lit)`} />
          <Txt x={90} y={246} size={30} anchor="start" color={INK} weight={600}>
            {halve < 0.05 ? 'each zero: ×½' : `${k} zeros: 1 in`}
          </Txt>
          <Txt x={90} y={306} size={50} anchor="start" mono weight={700} color={k >= 36 ? RUN : ID_LIT} opacity={halve > 0.05 ? 1 : 0}>
            {fmt(Math.pow(2, Math.max(1, k)))}
          </Txt>
          <Txt x={90} y={392} size={72} anchor="start" weight={800} color={NOTE_LIT} opacity={g('billion')}>
            ≈ 69 billion
          </Txt>
        </g>
      )}
      {HASHED.map((h, i) => {
        const u = seg(t, h, h + 0.25) * (1 - seg(t, h + 0.9, h + 1.2));
        return <Cross key={i} x={gx + GW + 0} y={GY - 40 + 0 * i} s={1.2} opacity={u} />;
      })}

      {/* ---- line 6: receipt, one-hash check ---- */}
      {stamp > 0.01 && (
        <g opacity={clamp(stamp * 1.5)} transform={`translate(${gx + GW / 2} ${GY + GW / 2 + 40}) rotate(-12) scale(${lerp(1.5, 1, clamp(stamp))})`}>
          <rect x={-190} y={-52} width={380} height={104} rx={14} fill="rgba(10,14,20,0.82)" stroke={NOTE_LIT} strokeWidth={5} />
          <rect x={-180} y={-42} width={360} height={84} rx={10} fill="none" stroke={NOTE_LIT} strokeWidth={2} />
          <text x={g('bolt') > 0 ? 20 : 0} y={20} textAnchor="middle" fontSize={56} fontWeight={800} fontFamily={MONO} fill={NOTE_LIT} letterSpacing={4}>
            RECEIPT
          </text>
          <Bolt x={-150} y={0} s={1.4 * g('bolt')} opacity={g('bolt')} />
        </g>
      )}
      {g('checkArrow') > 0.01 && (
        <g>
          <path
            d={`M${gx - 14},460 L${lerp(gx - 14, 676, g('checkArrow'))},460`}
            stroke={GOOD}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Tick x={650} y={460} s={1.3 * g('tick')} opacity={g('tick')} />
          <Txt x={604} y={470} size={30} anchor="end" color={GOOD} opacity={g('checkLabel')}>
            check: 1 hash ≈ 2 µs
          </Txt>
          <Txt x={604} y={506} size={22} anchor="end" color={DIM} weight={500} opacity={g('checkLabel')}>
            Hashcash’s SHA-1 figure, 1 GHz machine
          </Txt>
        </g>
      )}
      <Pickaxe x={gx + GW - 40} y={GY - 52} s={1.0 * g('pick')} opacity={g('pick')} />
    </Camera>
  );
}

/** Line 3: the grid folds into its top row, which becomes a strip of 16 big cells under four hex digits. */
function StripMorph({ s, fold, gx, settle, bits, isSpec }: { s: SceneState; fold: number; gx: number; settle: (i: number) => number; bits: number[]; isSpec: boolean }) {
  const c = scene.c;
  const t = s.t;
  const foldUp = s.get(c.foldUp);
  const unfold = s.get(c.unfold);
  const e = smooth(fold);
  const useTrap = t >= T_TRAP_BITS && !isSpec;
  const out: ReactNode[] = [];
  for (let i = 0; i < 256; i++) {
    const row = Math.floor(i / 16);
    const col = i % 16;
    if (row > 0) {
      const op = 1 - clamp(e * 1.6);
      if (op <= 0.01) continue;
      const x = lerp(gx + col * PITCH, SX + col * SP, e);
      const y = lerp(GY + row * PITCH, SY, e);
      const cc = lerp(CELL, SC, e);
      const lit = bits[i] === 1;
      out.push(
        <rect key={i} x={x} y={y} width={cc} height={cc} rx={4} opacity={op} fill={lit ? `url(#${P}-lit)` : `url(#${P}-well)`} stroke={lit ? 'none' : ID} strokeOpacity={0.4} />,
      );
      continue;
    }
    const x = lerp(gx + col * PITCH, SX + col * SP, e);
    const y = lerp(GY, SY, e);
    const cc = lerp(CELL, SC, e);
    // height: folds up into the digit (foldUp), then unfolds downward again (unfold), digit by digit
    let h = 1;
    let b = bits[i];
    if (useTrap) {
      const o = clamp((unfold * (16 + 5) - col) / 5);
      b = o > 0.35 ? TRAP_BITS[col] : 0; // a closed bar shows no bit until it opens
      h = 0.16 + 0.84 * o;
    } else if (!isSpec) {
      h = 1 - 0.84 * foldUp;
      if (foldUp > 0.5) b = 0;
    } else {
      b = bits[i];
      h = 1;
    }
    if (isSpec && settle(i) < 1) {
      // re-flipping as the spec id arrives
      const ph = t * 5.5 + hash01(i, 3) * 7;
      const k = Math.floor(ph);
      if (settle(i) < 0.5) b = hash01(i, k) > 0.5 ? 1 : 0;
    }
    if (h <= 0.01) continue;
    const lit = b === 1;
    out.push(
      <rect
        key={i}
        x={x}
        y={y}
        width={cc}
        height={cc * h}
        rx={Math.min(6, cc * h * 0.3)}
        fill={lit ? `url(#${P}-lit)` : `url(#${P}-well)`}
        stroke={lit ? 'none' : ID}
        strokeOpacity={0.55}
        strokeWidth={1.5}
      />,
    );
  }
  return <g>{out}</g>;
}

/** Line 3's words and marks: the hex digits over the strip, the "two zeros" look, the ten-bit run. */
function TrapOverlay({ s }: { s: SceneState }) {
  const c = scene.c;
  const t = s.t;
  const g = (k: keyof typeof c) => s.get(c[k]);
  const fold = g('fold');
  const out = g('trapOut');
  const op = seg(fold, 0.7, 1) * (1 - out);
  if (op <= 0.01) return null;
  const hexLab = g('hexLab');
  const morph = g('morph');
  const squeeze = g('squeeze');
  const zeros2 = g('zeros2');
  const trapRun = g('trapRun');
  const ten = g('ten');
  return (
    <g opacity={op}>
      {[0, 1, 2, 3].map((gI) => {
        const m = clamp(morph - gI);
        const x = digitX(gI, smooth(squeeze));
        const glowZero = gI < 2 ? zeros2 : 0;
        return (
          <g key={gI} opacity={hexLab}>
            {glowZero > 0.01 && <circle cx={x} cy={SY - 80} r={70} fill={NOTE_LIT} opacity={0.14 * glowZero} />}
            <Txt x={x} y={SY - 30} size={140 + 36 * smooth(squeeze)} mono weight={700} color={m > 0.5 ? (glowZero > 0.5 ? NOTE_LIT : INK) : ID_LIT} opacity={m > 0 && m < 1 ? Math.abs(m - 0.5) * 2 : 1}>
              {m > 0.5 ? TRAP_TO[gI] : TRAP_FROM[gI]}
            </Txt>
          </g>
        );
      })}
      <Txt x={640} y={84} size={28} color={DIM} weight={500} opacity={clamp(morph - 0.5)}>
        an example digest, from the spec
      </Txt>
      <Txt x={640} y={SY + 120} size={34} color={NOTE_LIT} opacity={zeros2}>
        looks like 2 zeros
      </Txt>
      {trapRun > 0 && (
        <path
          d={`M${SX - 5},${SY - 5} H${SX + trapRun * SP - (trapRun >= 1 ? SP - SC : 0) + 5} V${SY + SC + 5} H${SX - 5} Z`}
          fill="none"
          stroke={RUN}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      )}
      {ten > 0.01 && (
        <g opacity={ten}>
          <Txt x={SX + 5 * SP - 4} y={SY + 210} size={110} weight={800} mono color={RUN}>
            10
          </Txt>
          <Txt x={SX + 5 * SP + 86} y={SY + 182} size={34} anchor="start" color={RUN}>
            zero bits, not 2
          </Txt>
        </g>
      )}
      {/* each cell, read as a bit */}
      {t >= T_TRAP_BITS &&
        [0, 1, 2, 3].map((gI) => {
          const h = clamp((g('unfold') * (16 + 5) - (gI * 4 + 3)) / 5);
          return (
            <Txt key={gI} x={digitX(gI, 0)} y={SY + SC + 44} size={32} mono weight={600} color={DIM} opacity={h}>
              {TRAP_BITS.slice(gI * 4, gI * 4 + 4).join('')}
            </Txt>
          );
        })}
    </g>
  );
}

export const vizScene = () => scene;
