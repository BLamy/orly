// Effect Internals, chapter 4: fiber 2 asks fiber 1 to stop. The interrupt is a red failure card injected into the
// machine's slot; a teal shield (one flag plus a restore frame) makes it wait in a latch until the boundary.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  CastDefs,
  base,
  Card,
  Column,
  Cross,
  Cues,
  DIM,
  ExitToken,
  FrameTab,
  INK,
  LEAF_H,
  LEAF_W,
  MONO,
  MachinePanel,
  Shield,
  Slot,
  Switch,
  T,
  Wheel,
  bright,
  clamp,
  lerp,
  mix,
  qbez,
  smooth,
  wave,
} from './cast';
import type { Tone } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'effect-internals-4';

const P = { x: 450, y: 120, w: 720, h: 440 };
const SLOT = { x: 484, y: 196, w: 360, h: 330 };
const COL = { x: 884, y: 196, w: 240, h: 330 };
const SW = { x: 820, y: P.y };
const SC = { x: SLOT.x + SLOT.w / 2, y: SLOT.y + SLOT.h / 2 + 6 };
const FX = COL.x + COL.w / 2;
const FW = 212;
const FH = 62;
const frameY = (i: number) => COL.y + COL.h - 18 - FH / 2 - i * 76;
const CS = 0.86;
const F2: [number, number] = [210, 170];
const WAIT: [number, number] = [230, 372];
const TRAY: [number, number] = [300, 474];
const LATCH = { x: 70, y: 370, w: 340, h: 132 };

/** the machine's place: full, small at top right (line 7), small at right (line 9) */
const POSES = [
  { tx: 0, ty: 0, k: 1 },
  { tx: 790 - P.x * 0.55, ty: 64 - P.y * 0.55, k: 0.55 },
  { tx: 800 - P.x * 0.56, ty: 150 - P.y * 0.56, k: 0.56 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  c.to('spin', D * 0.2, 0, D, ease.linear);
  c.in('open', 0, 1.2, ease.move);
  c.in('f2', 0.4, 0.6);

  // ── line 0: mid program; fiber 2 asks
  c.in('bubble', on(0, 'decides') - 0.1, 0.5);
  c.in('askArrow', on(0, 'asks'), 0.8, ease.draw);
  c.in('q', on(0, 'What'), 0.6, ease.pop);
  c.in('example', 0.8, 0.6);
  const l1 = voice.at(1);
  c.out('bubble', l1, 0.5);
  c.out('q', l1, 0.5);

  // ── line 1: an interrupt is a cause
  c.in('icard', on(1, 'interrupt'), 1.0, ease.move);
  c.in('gloss', on(1, 'cause'), 0.6);
  c.in('byLit', on(1, 'records'), 0.5);
  c.in('toEdge', on(1, 'handed'), 0.9, ease.move);
  c.out('gloss', voice.at(2) + 0.6, 0.5);

  // ── line 2: injected as the current instruction
  c.in('swGlow', on(2, 'interruptible'), 0.4);
  c.out('swGlow', on(2, 'interruptible') + 1.6, 0.6);
  c.in('inject', on(2, 'injects'), 1.0, ease.move);
  c.in('failing', on(2, 'starts'), 0.6);
  c.in('curLbl', on(2, 'current'), 0.6);
  c.out('askArrow', on(2, 'injects'), 0.5);

  // ── line 3: the failure walk skips the catch too
  const l3 = voice.at(3);
  c.out('curLbl', l3 + 0.8, 0.5);
  c.in('catchIn', l3, 0.7, ease.move);
  c.in('kill', on(3, 'kill'), 0.5);
  c.in('killX', on(3, 'switch'), 0.4, ease.draw);
  c.out('kill', on(3, 'reuses') + 1.6, 0.5);
  c.to('ring', 1, on(3, 'reuses'), 0.6, ease.move);
  c.in('gone2', on(3, 'failure') + 0.1, 0.6, ease.move);
  c.to('ring', 2, on(3, 'failure') + 0.1, 0.5, ease.move);
  c.in('gone1', on(3, 'walk'), 0.6, ease.move);
  c.to('ring', 3, on(3, 'walk'), 0.5, ease.move);
  c.in('catchX', on(3, 'catch') , 0.4, ease.draw);
  c.in('catchTag', on(3, 'catch'), 0.5);
  c.in('swGlow2', on(3, 'never'), 0.4);
  c.in('noCatch', on(3, 'never'), 0.6);
  c.in('toExit', on(3, 'interruptible') + 0.1, 0.9, ease.move);

  // ── line 4: a new run; the mask
  const l4 = voice.at(4);
  for (const k of ['catchTag', 'noCatch', 'swGlow2', 'failing']) c.out(k, l4, 0.4);
  c.out('run1', l4, 0.4);
  c.set('run1', 1, 0);
  c.set('run2', 1, l4 + 0.4);
  c.in('run2In', l4 + 0.4, 0.6);
  c.in('bold', on(4, 'cut'), 0.5);
  c.in('shield', on(4, 'Marking'), 0.9, ease.move);
  c.to('sw', 0, on(4, 'flips'), 0.4, ease.move);
  c.set('sw', 1, 0);
  c.in('restore', on(4, 'pushes'), 0.8, ease.move);
  c.in('maskLbl', on(4, 'pushes'), 0.6);

  // ── line 5: the same pulse bounces and is latched
  const l5 = voice.at(5);
  c.out('maskLbl', l5, 0.5);
  c.in('pulse', on(5, 'same'), 1.1, ease.move);
  c.in('bounce', on(5, 'bounces') - 0.1, 0.6, ease.move);
  c.in('toLatch', on(5, 'cause'), 1.0, ease.move);
  c.in('latch', on(5, 'cause'), 0.6);
  c.in('lock', on(5, 'latched'), 0.4, ease.pop);
  c.in('latchLbl', on(5, 'latched'), 0.6);
  c.in('waitLbl', on(5, 'waiting'), 0.6);

  // ── line 6: the boundary
  const l6 = voice.at(6);
  c.out('waitLbl', l6 + 0.5, 0.4);
  c.out('latchLbl', l6 + 0.5, 0.4);
  c.in('done', on(6, 'finishes'), 0.7, ease.move);
  c.in('popRestore', on(6, 'restore'), 0.8, ease.move);
  c.to('sw', 1, on(6, 'flag'), 0.4, ease.move);
  c.out('shield', on(6, 'flips') , 0.8);
  c.in('fire', on(6, 'latched'), 0.9, ease.move);
  c.out('lock', on(6, 'latched'), 0.3);
  c.out('latch', on(6, 'fires') + 0.6, 0.5);
  c.in('fireLbl', on(6, 'boundary') - 0.3, 0.6);

  // ── line 7: only where declared safe
  const l7 = voice.at(7);
  c.out('fireLbl', l7, 0.4);
  c.out('f2', l7, 0.4);
  c.out('example', l7, 0.4);
  c.to('pose', 1, l7, 1.0, ease.move);
  c.in('strip', on(7, 'interrupt'), 0.8, ease.draw);
  c.in('stripPulse', on(7, 'lands') - 0.3, 1.6, ease.move);
  c.in('i0', on(7, 'boolean') - 0.3, 0.5);
  c.in('i1', on(7, 'restore'), 0.5);
  c.in('i2', on(7, 'latch'), 0.5);

  // ── line 8: fiber 2 waits for the reply
  const l8 = voice.at(8);
  for (const k of ['strip', 'stripPulse', 'sched', 'schedX', 'i0', 'i1', 'i2']) c.out(k, l8, 0.5);
  c.to('pose', 0, l8, 1.0, ease.move);
  c.in('f2', l8 + 0.2, 0.6);
  c.in('big2', on(8, 'fiber'), 0.8, ease.move);
  c.in('hourglass', on(8, 'moved'), 0.5);
  c.in('reply', on(8, 'exit'), 1.2, ease.move);
  c.in('twoWay', on(8, 'conversation'), 0.6);
  c.in('void', on(8, 'signal'), 0.6);

  // ── line 9: one loose end
  const l9 = voice.at(9);
  for (const k of ['hourglass', 'twoWay', 'void', 'f2', 'reply']) c.out(k, l9, 0.5);
  c.in('conn', on(9, 'loose'), 1.0, ease.move);
  c.in('link', on(9, 'opened'), 0.8, ease.draw);
  c.in('who', on(9, 'somebody'), 0.6);
  c.in('next', on(9, 'final') - 0.3, 0.6);

  return { tl, c };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const run2 = v('run2') > 0.5;
  const open = v('open');

  // machine pose
  const pv = v('pose');
  const a = POSES[Math.min(1, Math.floor(pv))];
  const b = POSES[Math.min(2, Math.floor(pv) + 1)];
  const pu = smooth(pv - Math.floor(pv));
  const pose = pv >= 2 ? POSES[2] : { tx: lerp(a.tx, b.tx, pu), ty: lerp(a.ty, b.ty, pu), k: lerp(a.k, b.k, pu) };
  const k0 = lerp(0.3, 1, open);
  const openT = `translate(${lerp(640 - SC.x * 0.3, 0, open)},${lerp(290 - SC.y * 0.3, 0, open)}) scale(${k0})`;
  const machT = `translate(${pose.tx},${pose.ty}) scale(${pose.k})`;
  const det = clamp((pose.k - 0.75) / 0.2);
  const toStage = (x: number, y: number): [number, number] => [pose.tx + x * pose.k, pose.ty + y * pose.k];

  // interrupt card in flight (line 1, 2)
  const icard = v('icard');
  const toEdge = v('toEdge');
  const inject = v('inject');
  const failing = v('failing');
  const swOn = v('sw');
  const shield = v('shield');
  const red = run2 ? v('fire') : failing;
  const wheelColor = mix('#c4cedc', '#ff8086', red);

  // stack frames, run 1: catch (0), OnSuccess (1), OnSuccess (2)
  const catchIn = v('catchIn');
  const gone2 = v('gone2');
  const gone1 = v('gone1');
  const ringV = v('ring');

  const curTone: Tone = run2 ? (v('fire') > 0.5 ? 'red' : v('done') > 0.5 ? 'green' : 'amber') : inject > 0.5 ? 'red' : 'amber';

  const big2 = v('big2');
  const f2s = lerp(1, 1.35, big2);
  const f2pos: [number, number] = [lerp(F2[0], 230, big2), lerp(F2[1], 236, big2)];

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>

      <g transform={openT} opacity={clamp(open * 3)}>
        <g transform={machT}>
          <MachinePanel id={ID} x={P.x} y={P.y} w={P.w} h={P.h} glow={0}>
            <T x={P.x + 34} y={P.y + 48} size={Math.max(32, 30 / pose.k)} weight={800} anchor="start">
              fiber 1
            </T>
          </MachinePanel>
          {det < 1 && (
            <g opacity={1 - det}>
              <rect x={SLOT.x + 20} y={SC.y - 90} width={SLOT.w - 40} height={180} rx={24} fill={mix(base('red'), '#0b0f17', 0.3)} stroke={bright('red')} strokeWidth={3 / pose.k} />
              <T x={SC.x} y={SC.y + 18} size={30 / pose.k} weight={800}>
                Failure
              </T>
            </g>
          )}
          <g opacity={det}>
          <Slot x={SLOT.x} y={SLOT.y} w={SLOT.w} h={SLOT.h} solid={1} color={mix('#8da2be', bright(curTone), 0.4)} />
          <Column id={ID} x={COL.x} y={COL.y} w={COL.w} h={COL.h} />
          <Wheel x={SLOT.x - 12} y={SLOT.y - 12} w={SLOT.w + 24} h={SLOT.h + 24} r={32} phase={v('spin')} color={wheelColor} />

          {/* stack frames */}
          {!run2 &&
            [0, 1, 2].map((i) => {
              const isCatch = i === 0;
              if (isCatch && catchIn <= 0) return null;
              // before the catch arrives, the two blue frames sit at the bottom
              const slotIdx = isCatch ? 0 : catchIn > 0 ? i : i - 1;
              const prev = isCatch ? 0 : i - 1;
              let y = lerp(frameY(prev), frameY(slotIdx), isCatch ? 1 : smooth(catchIn));
              let x = FX;
              let o = isCatch ? smooth(catchIn) : 1;
              if (isCatch) x = lerp(FX - 280, FX, smooth(catchIn));
              const g = i === 2 ? gone2 : i === 1 ? gone1 : 0;
              if (g > 0) {
                x += g * 200;
                y -= g * 40;
                o *= 1 - smooth(clamp((g - 0.4) / 0.6));
              }
              if (isCatch) o *= 1 - smooth(clamp((v('toExit') - 0.3) / 0.5));
              o *= v('run1');
              if (o <= 0.002) return null;
              return (
                <g key={i}>
                  <FrameTab
                    x={x}
                    y={y}
                    w={FW}
                    h={FH}
                    tone={isCatch ? 'violet' : 'blue'}
                    name={isCatch ? 'catch' : 'OnSuccess'}
                    okDot={!isCatch}
                    errDot={isCatch}
                    o={o}
                    errLit={isCatch ? v('catchTag') : 0}
                  />
                  {g > 0 && <Cross x={x + FW / 2 + 10} y={y} r={14} p={clamp(g * 2)} o={o} w={6} />}
                  {isCatch && <Cross x={x + FW / 2 + 22} y={y} r={14} p={v('catchX')} o={o} w={6} />}
                </g>
              );
            })}
          {run2 && (
            <g opacity={v('run2In')}>
              <FrameTab x={FX} y={frameY(0)} w={FW} h={FH} tone="blue" name="OnSuccess" okDot errDot={false} />
              {v('restore') > 0 && (() => {
                const u = v('restore');
                const pr = v('popRestore');
                const y = lerp(COL.y - 60, frameY(1), smooth(u)) - pr * 120;
                const o = clamp(u * 2) * (1 - smooth(clamp(pr * 1.4)));
                if (o <= 0.002) return null;
                return (
                  <g>
                    <FrameTab x={FX} y={y} w={FW} h={FH} tone="teal" name="restore" okDot errDot o={o} />
                    <T x={FX} y={y - 44} size={24} weight={700} color={bright('teal')} o={o * (1 - pr) * (1 - v('latch'))}>
                      back to true
                    </T>
                  </g>
                );
              })()}
            </g>
          )}

          {/* the card in the slot */}
          {(() => {
            if (!run2) {
              const wc = 1 - smooth(inject);
              return (
                <g>
                  <Card evalText={false} id={ID} x={SC.x} y={SC.y + inject * 160} w={LEAF_W} h={LEAF_H} s={CS * (1 - 0.4 * inject)} tone="amber" op='op: "Sync"' arg="write chunk" o={wc * v('run1')} />
                  {wc > 0.02 && (
                    <g opacity={wc * v('run1')}>
                      <rect x={SC.x - 140} y={SC.y + 86} width={280} height={10} rx={5} fill="#141b28" />
                      <rect x={SC.x - 140} y={SC.y + 86} width={280 * (0.25 + 0.5 * ((t * 0.04) % 1))} height={10} rx={5} fill={bright('amber')} />
                    </g>
                  )}
                </g>
              );
            }
            const done = v('done');
            const fire = v('fire');
            return (
              <g opacity={v('run2In')}>
                <Card evalText={false} id={ID} x={SC.x} y={SC.y} w={LEAF_W} h={LEAF_H} s={CS} tone="amber" op='op: "Sync"' arg="commit write" o={(1 - done) * (1 - fire)} glow={v('bold') * 0.4} />
                <Card evalText={false} id={ID} x={SC.x} y={SC.y} w={LEAF_W} h={LEAF_H} s={CS} tone="green" op="commit write ✓" arg="done" o={done * (1 - smooth(fire))} />
                {v('bold') > 0 && (1 - fire) > 0.01 && (
                  <rect x={SC.x - (LEAF_W * CS) / 2 - 8} y={SC.y - (LEAF_H * CS) / 2 - 8} width={LEAF_W * CS + 16} height={LEAF_H * CS + 16} rx={22} fill="none" stroke={INK} strokeWidth={4} opacity={v('bold') * (1 - fire)} />
                )}
                {/* the 'conn open' tag the critical work leaves behind */}
                <g opacity={(1 - smooth(v('conn'))) * 1}>
                  <rect x={SC.x + 40} y={SC.y - (LEAF_H * CS) / 2 - 46} width={140} height={36} rx={18} fill="#3a2a14" stroke="#f8cd72" strokeWidth={2} />
                  <T x={SC.x + 110} y={SC.y - (LEAF_H * CS) / 2 - 20} size={22} weight={700} color="#f8cd72">
                    conn open
                  </T>
                </g>
              </g>
            );
          })()}
          {/* the interrupt as the current instruction */}
          {!run2 && inject > 0 && (
            <Card
              evalText={false}
              id={ID}
              x={lerp(P.x - 30, SC.x, smooth(inject))}
              y={SC.y}
              w={LEAF_W}
              h={LEAF_H}
              s={CS}
              tone="red"
              op={failing > 0.5 ? 'op: "Failure"' : 'Interrupt'}
              arg={failing > 0.5 ? 'Interrupt · by fiber 2' : 'by: fiber 2'}
              argLit={1}
              o={v('run1') * (1 - smooth(clamp((v('toExit') - 0.1) / 0.5)))}
              glow={0.4 * failing}
            />
          )}
          {run2 && v('fire') > 0.5 && (
            <Card evalText={false} id={ID} x={SC.x} y={SC.y} w={LEAF_W} h={LEAF_H} s={CS} tone="red" op='op: "Failure"' arg="Interrupt · by fiber 2" argLit={1} o={smooth((v('fire') - 0.5) * 2)} glow={0.4} />
          )}

          {/* the walk */}
          {!run2 && ringV > 0 && v('toExit') < 0.5 && (() => {
            const seg = Math.min(2, Math.floor(ringV));
            const u = smooth(ringV - seg);
            const y = ringV < 1 ? lerp(SC.y, frameY(2), u) : lerp(frameY(3 - seg), frameY(2 - seg), u);
            const x = ringV < 1 ? lerp(SC.x + 160, FX - FW / 2 - 16, u) : FX - FW / 2 - 16;
            return (
              <g>
                <circle cx={x} cy={y} r={20} fill="none" stroke="#ff8086" strokeWidth={5} />
                <circle cx={x} cy={y} r={30 + 5 * wave(t, 0.8)} fill="none" stroke="#ff8086" strokeWidth={2} opacity={0.5} />
              </g>
            );
          })()}
          <T x={FX - FW / 2 - 40} y={frameY(0) - 46} size={24} weight={700} anchor="start" color="#ff8086" o={v('catchTag') * v('run1')}>
            catch skipped
          </T>

          {/* the shield */}
          <Shield id={ID} x={SLOT.x + 8} y={SLOT.y + SLOT.h - 6} w={SLOT.w - 16} h={SLOT.h - 30} drop={shield} />

          {/* the interruptible switch */}
          <T x={SW.x} y={SW.y - 36} size={26} mono color={swOn > 0.5 ? INK : bright('teal')}>
            {swOn > 0.5 ? 'interruptible: true' : 'interruptible: false'}
          </T>
          </g>
          <Switch x={SW.x} y={SW.y} on={swOn} glow={Math.max(v('swGlow'), v('swGlow2'))} />
        </g>
      </g>

      {/* fiber 2 */}
      {v('f2') > 0 && (
        <g opacity={v('f2')} transform={`translate(${f2pos[0]},${f2pos[1]}) scale(${f2s})`}>
          <rect x={-100} y={-34} width={200} height={68} rx={16} fill={`url(#${ID}-steel)`} stroke="#c4cedc" strokeWidth={2.5} />
          <T x={-80} y={10} size={28} weight={800} anchor="start">
            fiber 2
          </T>
          {[0, 1, 2].map((k) => (
            <rect key={k} x={70} y={18 - k * 12} width={16} height={8} rx={2} fill="#95c6f6" opacity={0.55} />
          ))}
          {v('hourglass') > 0 && (
            <g opacity={v('hourglass')} transform="translate(0,58)">
              <path d="M-14,-18 H14 L2,0 L14,18 H-14 L-2,0 Z" fill="none" stroke="#f8cd72" strokeWidth={3} strokeLinejoin="round" />
              {(() => {
                const r = v('reply');
                const sand = r >= 1 ? 1 : 0.35 + 0.25 * wave(t, 3);
                return <path d={`M-8,${18 - 12 * sand} H8 L12,16 H-12 Z`} fill="#f8cd72" />;
              })()}
            </g>
          )}
        </g>
      )}
      {v('bubble') > 0 && (
        <g opacity={v('bubble')}>
          <rect x={248} y={58} width={184} height={50} rx={16} fill="#e6edf6" />
          <path d="M262,104 L250,128 L284,106 Z" fill="#e6edf6" />
          <text x={340} y={92} textAnchor="middle" fontFamily={MONO} fontSize={24} fontWeight={700} fill="#0b0f17">
            stop fiber 1
          </text>
        </g>
      )}
      {v('askArrow') > 0 && (
        <path
          d={`M${F2[0] + 104},${F2[1] + 6} C ${F2[0] + 180},${F2[1] + 4} ${P.x - 60},${SC.y - 60} ${P.x - 6},${SC.y - 30}`}
          fill="none"
          stroke={INK}
          strokeWidth={3}
          strokeDasharray="4 10"
          strokeLinecap="round"
          opacity={clamp(v('askArrow') * 2)}
          strokeDashoffset={-t * 14}
        />
      )}
      <T x={SC.x} y={SC.y - 74} size={140} weight={900} color="#ff4d57" o={v('q')}>
        ?
      </T>
      <T x={SLOT.x + 18} y={SLOT.y + SLOT.h - 16} size={22} anchor="start" color={DIM} o={v('example')}>
        an example
      </T>

      {/* line 1: the interrupt card, travelling from fiber 2 */}
      {icard > 0 && inject <= 0 && (() => {
        const u = icard;
        const [x0, y0] = qbez([F2[0], F2[1]], [WAIT[0] - 40, F2[1] + 60], WAIT, u);
        const x = lerp(x0, P.x - 30, smooth(toEdge));
        const y = lerp(y0, SC.y, smooth(toEdge));
        return (
          <Card evalText={false} id={ID} x={x} y={y} w={LEAF_W} h={LEAF_H} s={lerp(0.6, 0.8, u)} tone="red" op="Interrupt" arg="by: fiber 2" argLit={v('byLit')} o={clamp(u * 3)} glow={0.3} />
        );
      })()}
      <T x={WAIT[0]} y={WAIT[1] + 106} size={26} weight={700} color={bright('red')} o={v('gloss')}>
        cause = the record
      </T>
      <T x={WAIT[0]} y={WAIT[1] + 138} size={26} weight={700} color={bright('red')} o={v('gloss')}>
        of why it failed
      </T>
      <T x={60} y={330} size={28} weight={750} anchor="start" o={v('curLbl')} color={bright('red')}>
        current =
      </T>
      <T x={60} y={366} size={28} weight={750} anchor="start" o={v('curLbl')} color={bright('red')}>
        Failure(Interrupt)
      </T>

      {/* line 3 */}
      {v('kill') > 0 && (
        <g opacity={v('kill')}>
          <circle cx={150} cy={340} r={32} fill="#d6202b" stroke="#ff8086" strokeWidth={3} />
          <T x={200} y={350} size={28} weight={750} anchor="start">
            kill switch
          </T>
          {v('killX') > 0 && <line x1={104} y1={366} x2={104 + 260 * v('killX')} y2={366 - 52 * v('killX')} stroke="#ff4d57" strokeWidth={6} strokeLinecap="round" />}
        </g>
      )}
      <T x={60} y={330} size={28} weight={750} anchor="start" o={v('noCatch')}>
        switch is on, so
      </T>
      <T x={60} y={366} size={28} weight={750} anchor="start" o={v('noCatch')} color={bright('red')}>
        catch doesn't run
      </T>
      {v('toExit') > 0 && (
        <g opacity={v('run1')}>
          <circle cx={TRAY[0]} cy={TRAY[1]} r={56} fill="#090d15" stroke="#5b6b85" strokeWidth={2} strokeDasharray="6 6" />
          {(() => {
            const u = v('toExit');
            const [sx, sy] = toStage(SC.x, SC.y);
            const [x, y] = qbez([sx, sy], [380, 300], TRAY, u);
            return <ExitToken id={ID} x={x} y={y} r={48} kind="interrupt" label="Interrupt" s={lerp(0.85, 1, u)} o={clamp(u * 3)} />;
          })()}
          <T x={TRAY[0]} y={TRAY[1] - 72} size={24} weight={700} color={DIM} o={smooth(clamp((v('toExit') - 0.6) / 0.4))}>
            exit
          </T>
        </g>
      )}

      {/* line 4 */}
      <T x={60} y={330} size={28} weight={750} anchor="start" color={bright('teal')} o={v('maskLbl')}>
        mask = flag
      </T>
      <T x={60} y={366} size={28} weight={750} anchor="start" color={bright('teal')} o={v('maskLbl')}>
        + restore frame
      </T>

      {v('latch') > 0 && (
        <g opacity={v('latch')}>
          <rect x={LATCH.x} y={LATCH.y} width={LATCH.w} height={LATCH.h} rx={20} fill="#0b1019" stroke="#c4cedc" strokeWidth={2.5} />
          <T x={LATCH.x + 20} y={LATCH.y - 14} size={28} weight={800} anchor="start">
            latch
          </T>
          <rect x={LATCH.x + 20} y={LATCH.y + 34} width={226} height={64} rx={14} fill={mix(base('red'), '#0b0f17', 0.4)} stroke={bright('red')} strokeWidth={2} opacity={smooth(clamp((v('toLatch') - 0.7) / 0.3)) * (1 - smooth(v('fire') * 3))} />
          <T x={LATCH.x + 133} y={LATCH.y + 75} size={24} weight={750} o={smooth(clamp((v('toLatch') - 0.7) / 0.3)) * (1 - smooth(v('fire') * 3))}>
            Interrupt · fiber 2
          </T>
          {/* padlock */}
          <g transform={`translate(${LATCH.x + LATCH.w - 44},${LATCH.y + 50})`} opacity={v('lock')}>
            <path d={`M-12,0 V${-14 + 6 * (1 - v('lock'))} A12,12 0 0 1 12,-14 V0`} fill="none" stroke="#f8cd72" strokeWidth={4} />
            <rect x={-17} y={-2} width={34} height={26} rx={5} fill="#f8cd72" />
          </g>
          {/* clock */}
          <g transform={`translate(${LATCH.x + LATCH.w - 44},${LATCH.y + 102})`} opacity={v('waitLbl') > 0 ? 1 : 0.0}>
            <circle r={16} fill="none" stroke="#c4cedc" strokeWidth={2.5} />
            <line x1={0} y1={0} x2={11 * Math.sin(t * 1.2)} y2={-11 * Math.cos(t * 1.2)} stroke="#c4cedc" strokeWidth={2.5} strokeLinecap="round" />
          </g>
        </g>
      )}
      {/* line 5: the pulse bounces off the shield and is latched */}
      {v('pulse') > 0 && v('fire') < 1 && (() => {
        const p = v('pulse');
        const bo = v('bounce');
        const tl2 = v('toLatch');
        const fire = v('fire');
        let x = lerp(F2[0], SLOT.x - 4, smooth(p));
        let y = lerp(F2[1], SC.y - 30, smooth(p));
        let sc = lerp(0.25, 0.5, p);
        if (bo > 0) {
          x = lerp(SLOT.x - 4, 380, smooth(bo));
          y = lerp(SC.y - 30, 300, smooth(bo));
        }
        if (tl2 > 0) {
          x = lerp(380, LATCH.x + 100, smooth(tl2));
          y = lerp(300, LATCH.y + 66, smooth(tl2));
          sc = lerp(0.5, 0.36, tl2);
        }
        if (fire > 0) {
          x = lerp(LATCH.x + 100, SC.x, smooth(fire));
          y = lerp(LATCH.y + 66, SC.y, smooth(fire));
          sc = lerp(0.36, CS, smooth(fire));
        }
        const inBox = tl2 >= 1 && fire <= 0;
        if (inBox) return null;
        void sc;
        const o = (tl2 > 0.7 && fire <= 0 ? 1 - smooth((tl2 - 0.7) / 0.3) : 1) * (1 - smooth(clamp((fire - 0.6) / 0.4)));
        return (
          <g opacity={o}>
            <rect x={x - 113} y={y - 32} width={226} height={64} rx={14} fill={mix(base('red'), '#0b0f17', 0.25)} stroke={bright('red')} strokeWidth={2.5} />
            <T x={x} y={y + 9} size={24} weight={750}>
              Interrupt · fiber 2
            </T>
          </g>
        );
      })()}
      <T x={LATCH.x} y={LATCH.y + LATCH.h + 36} size={24} anchor="start" color={DIM} o={v('latchLbl')}>
        = a remembered interrupt
      </T>
      <T x={LATCH.x} y={LATCH.y + LATCH.h + 68} size={24} anchor="start" color={DIM} o={v('waitLbl')}>
        waiting for the shield to drop
      </T>
      <T x={60} y={330} size={28} weight={750} anchor="start" color={bright('red')} o={v('fireLbl')}>
        latch fires
      </T>
      <T x={60} y={366} size={28} weight={750} anchor="start" color={bright('red')} o={v('fireLbl')}>
        at the boundary
      </T>

      {/* line 7: the strip of steps, and the three pieces */}
      {v('strip') > 0 && (() => {
        const steps = ['write chunk', 'commit write', 'next'];
        const x0 = 90;
        const ws = [330, 420, 300];
        const xs = [x0, x0 + ws[0] + 16, x0 + ws[0] + ws[1] + 32];
        const y = 420;
        const sp = v('stripPulse');
        // the pulse slides along and lands on the boundary after 'commit write'
        const target = xs[2] - 8;
        const px = lerp(x0, target, smooth(sp));
        return (
          <g opacity={clamp(v('strip') * 2)}>
            {steps.map((st, i) => (
              <g key={st} opacity={clamp(v('strip') * 3 - i)}>
                <rect x={xs[i]} y={y} width={ws[i]} height={64} rx={14} fill={i === 1 ? '#06403f' : '#141b28'} stroke={i === 1 ? bright('teal') : '#7a8aa6'} strokeWidth={2.5} />
                <T x={xs[i] + ws[i] / 2} y={y + 42} size={28} weight={750}>
                  {st}
                </T>
              </g>
            ))}
            {[xs[1] - 8, xs[2] - 8].map((bx, i) => (
              <line key={i} x1={bx} x2={bx} y1={y - 16} y2={y + 80} stroke="#c4cedc" strokeWidth={3} />
            ))}
            {sp > 0 && (
              <g>
                <circle cx={px} cy={y - 34} r={14} fill="#d6202b" stroke="#ff8086" strokeWidth={3} />
                <path d={`M${px},${y - 18} V${y - 4}`} stroke="#ff8086" strokeWidth={3} />
              </g>
            )}
          </g>
        );
      })()}
      {v('sched') > 0 && (
        <g opacity={v('sched')}>
          <rect x={90} y={90} width={200} height={54} rx={14} fill="#141b28" stroke="#7a8aa6" strokeWidth={2} />
          <T x={190} y={126} size={28} weight={750} color={DIM}>
            scheduler
          </T>
          {v('schedX') > 0 && <line x1={80} y1={152} x2={80 + 220 * v('schedX')} y2={152 - 70 * v('schedX')} stroke="#ff4d57" strokeWidth={6} strokeLinecap="round" />}
        </g>
      )}
      {(
        [
          ['one flag', 'i0', 150],
          ['one restore frame', 'i1', 390],
          ['one latch', 'i2', 630],
        ] as const
      ).map(([lbl, k, x]) => {
        const o = v(k);
        if (o <= 0) return null;
        return (
          <g key={k} opacity={o}>
            {k === 'i0' && <Switch x={x} y={250} on={1} />}
            {k === 'i1' && <FrameTab x={x} y={250} w={200} h={56} tone="teal" name="restore" okDot={false} errDot={false} />}
            {k === 'i2' && (
              <g transform={`translate(${x},250)`}>
                <path d="M-14,0 V-14 A14,14 0 0 1 14,-14 V0" fill="none" stroke="#f8cd72" strokeWidth={5} />
                <rect x={-20} y={-2} width={40} height={30} rx={6} fill="#f8cd72" />
              </g>
            )}
            <T x={x} y={320} size={28} weight={750}>
              {lbl}
            </T>
          </g>
        );
      })}

      {/* line 8: request out, reply back */}
      {v('f2') > 0 && v('big2') > 0 && (
        <g opacity={v('f2') * v('big2')}>
          <path d={`M${f2pos[0] + 140},${f2pos[1] - 24} Q 420,${f2pos[1] - 90} ${P.x + 30},${P.y + 30}`} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="6 8" />
          <path d={`M${P.x + 30},${P.y + 30} l-18,-4 l8,16 Z`} fill={INK} />
        </g>
      )}
      {v('reply') > 0 && (() => {
        const u = v('reply');
        const from: [number, number] = [SLOT.x + 20, SC.y + 60];
        const to: [number, number] = [f2pos[0], 412];
        const [x, y] = qbez(from, [380, 470], to, smooth(u));
        return (
          <g opacity={v('f2')}>
            <path d={`M${from[0]},${from[1]} Q380,470 ${to[0] + 60},${to[1] + 10}`} fill="none" stroke="#ff8086" strokeWidth={3} strokeDasharray="6 8" opacity={clamp(u * 3)} />
            <ExitToken id={ID} x={x} y={y} r={56} kind="interrupt" label="Exit" sub="Interrupt" s={lerp(0.92, 1, smooth(u))} />
          </g>
        );
      })()}
      <T x={f2pos[0]} y={160} size={26} weight={700} mono o={v('hourglass') * v('f2')}>
        Fiber.interrupt waits
      </T>
      {v('twoWay') > 0 && (
        <T x={60} y={96} size={28} weight={750} anchor="start" o={v('twoWay')}>
          request → reply
        </T>
      )}
      {v('void') > 0 && (
        <g opacity={v('void')}>
          <line x1={312} y1={86} x2={410} y2={86} stroke="#7a8aa6" strokeWidth={3} strokeDasharray="6 6" />
          <path d="M410,78 L426,86 L410,94 Z" fill="#7a8aa6" />
          <line x1={306} y1={104} x2={430} y2={68} stroke="#ff4d57" strokeWidth={5} strokeLinecap="round" />
        </g>
      )}

      {/* line 9: the open connection */}
      {v('conn') > 0 && (() => {
        const u = smooth(v('conn'));
        const [sx, sy] = toStage(SC.x + 110, SC.y - (LEAF_H * CS) / 2 - 28);
        const x = lerp(sx, 245, u);
        const y = lerp(sy, 300, u);
        const w = lerp(140, 380, u);
        const h = lerp(36, 120, u);
        const glow = 0.5 + 0.5 * wave(t, 2.2);
        return (
          <g>
            <rect x={x - w / 2 - 22} y={y - h / 2 - 22} width={w + 44} height={h + 44} rx={38} fill="#e0a030" opacity={0.14 * glow * u} />
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={lerp(18, 28, u)} fill="#3a2a14" stroke="#f8cd72" strokeWidth={lerp(2, 4, u)} />
            <T x={x} y={y + lerp(8, 15, u)} size={lerp(22, 42, u)} weight={800} color="#f8cd72">
              {u > 0.5 ? 'conn: still open' : 'conn open'}
            </T>
          </g>
        );
      })()}
      {v('link') > 0 && (
        <g opacity={v('link')}>
          <path d={`M${245 + 190},300 L${SLOT.x + 20},${SC.y - 40}`} stroke="#f8cd72" strokeWidth={2.5} strokeDasharray="5 7" />
          <T x={245} y={398} size={24} color="#f8cd72">
            opened in commit write
          </T>
        </g>
      )}
      <T x={245} y={470} size={42} weight={800} o={v('who')}>
        who closes it?
      </T>
      {v('next') > 0 && (
        <g opacity={v('next')}>
          <rect x={60} y={62} width={440} height={52} rx={26} fill="#141b28" stroke="#4fe6e0" strokeWidth={2} />
          <T x={280} y={97} size={26} weight={700}>
            next: the promise to clean up
          </T>
        </g>
      )}
    </g>
  );
}
export const vizScene = () => scene;
