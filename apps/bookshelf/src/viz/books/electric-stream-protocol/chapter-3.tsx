// Electric Stream Protocol, chapter 3: five client flags on one tape; four converge at 0043, one catches up along an arc.
import type { ReactNode } from 'react';
import { Camera, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE_LIT,
  Backdrop,
  Brace,
  Cell,
  Cross,
  DARK,
  Defs,
  DigestChip,
  Flag,
  GREY,
  Glow,
  INK,
  RIGHT,
  SOFT,
  Slot,
  Tag,
  TapeBand,
  Tick,
  TROUBLE,
  Txt,
  clamp,
  lerp,
  off,
  smooth,
  wave,
} from './cast';

const ID = 'electric-stream-protocol-3';
const voice = voiceTrack(recording);

const TY = 380;
const S = 120;
const P = 150;
const cellX = (n: number) => 230 + (n - 38) * P;
const TOP = TY - S / 2;
const LEANS = [-36, -18, 0, 18, 36];
const HEIGHTS = [150, 170, 184, 170, 150];
// leaning of the four that converge on 0043, and of client five when it joins them
const GROUP = [-6, 8, 22, 36, -22];
const COORD = { x: 640, y: 96 };
const CHIP = { x: 1100, y: 86 };

// the catch-up arc, from 0038 to 0043, over the tape
const ARC_A = { x: cellX(38), y: TOP };
const ARC_B = { x: cellX(43), y: TOP };
const ARC_C = { x: (ARC_A.x + ARC_B.x) / 2, y: TOP - 190 };
const arcAt = (u: number) => ({
  x: (1 - u) * (1 - u) * ARC_A.x + 2 * (1 - u) * u * ARC_C.x + u * u * ARC_B.x,
  y: (1 - u) * (1 - u) * ARC_A.y + 2 * (1 - u) * u * ARC_C.y + u * u * ARC_B.y,
});
const STONES = [
  { u: 0.2, name: 'read' },
  { u: 0.4, name: 'apply' },
  { u: 0.6, name: 'compare' },
  { u: 0.8, name: 'rejoin' },
];

const STONE_AT = [voice.on(6, 'read'), voice.on(6, 'apply'), voice.on(6, 'compare'), voice.on(6, 'rejoin')];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const go = <T,>(c: ChannelRef<T>, to: T, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  const span = (name: string, at: number, out: number, dIn = 0.5, dOut = 0.5) => {
    const c = ch(name);
    go(c, 1, at, dIn);
    go(c, 0, out, dOut, ease.move);
    return c;
  };

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const exampleTag = ch('exampleTag');
  go(exampleTag, 1, voice.on(0, 'made-up'), 0.5);
  const flagsIn = ch('flagsIn');
  go(flagsIn, 1, 0.1, 0.8, ease.enter);
  const pulse5 = ch('pulse5'); // 0..5, each client pulses in turn
  go(pulse5, 5, voice.on(0, 'five clients'), 1.2, ease.linear);
  const clientsName = span('clientsName', voice.on(0, 'five clients'), voice.end(1) + 0.2, 0.5, 0.5);
  const coord = ch('coord');
  go(coord, 1, voice.on(0, 'coordinator'), 0.6, ease.pop);
  go(coord, 0, voice.at(3) - 0.2, 0.6, ease.move);

  // line 1: prepare
  const prep = ch('prep'); // 0..5 ticks
  go(prep, 5, voice.on(1, 'every participant'), 1.6, ease.linear);
  go(prep, 0, voice.end(1) + 0.3, 0.5, ease.move);
  const prepWords = span('prepWords', voice.on(1, 'preparation'), voice.end(1) + 0.3, 0.5, 0.5);

  // line 2: commit broadcast
  const commit = ch('commit');
  go(commit, 1, voice.on(2, 'broadcasts'), 1.2, ease.move);
  const magic = span('magic', voice.on(2, 'machine'), voice.on(2, 'the point#2'), 0.4, 0.5);
  const magicCross = ch('magicCross');
  go(magicCross, 1, voice.on(2, 'magically'), 0.6, ease.draw);
  const sameGlow = span('sameGlow', voice.on(2, 'same ordered'), voice.end(2) + 0.3, 0.6, 0.6);

  // line 3: the quorum gauge
  const gauge = span('gauge', voice.at(3), voice.end(3) + 0.3, 0.6, 0.6);
  const ready = ch('ready');
  go(ready, 4, voice.on(3, 'four of five'), 1.0, ease.linear);
  const quorum = ch('quorum');
  go(quorum, 1, voice.on(3, 'quorum'), 0.5, ease.pop);
  const offline = ch('offline');
  go(offline, 1, voice.on(3, 'offline'), 0.6);
  go(offline, 0, voice.on(5, 'reconnects'), 0.6);
  const offlineName = span('offlineName', voice.on(3, 'offline'), voice.on(5, 'reconnects'), 0.5, 0.5);

  // line 4: converge
  const conv = ch('conv');
  go(conv, 1, voice.on(4, 'converge'), 1.3, ease.move);
  const chip = ch('chip');
  go(chip, 1, voice.on(4, 'forty-three'), 0.5, ease.pop);
  const convNames = span('convNames', voice.on(4, 'converge'), voice.end(4) + 0.3, 0.5, 0.5);
  const oldMark = span('oldMark', voice.on(4, 'old bookmark'), voice.on(5, 'presents') - 0.5, 0.5, 0.5);
  const gap = span('gap', voice.on(4, 'old bookmark'), voice.end(5) + 0.3, 0.6, 0.5);

  // line 5: reconnect
  const ask = span('ask', voice.on(5, 'presents'), voice.end(5) + 0.3, 0.6, 0.5);
  const rebuild = span('rebuild', voice.on(5, 'reconstruct'), voice.on(5, 'presents') - 0.2, 0.4, 0.5);
  const rebuildCross = ch('rebuildCross');
  go(rebuildCross, 1, voice.on(5, 'reconstruct') + 0.2, 0.5, ease.draw);
  const peel = ch('peel');
  go(peel, 1, voice.on(5, 'replays'), 1.8, ease.linear);

  // line 6: read → apply → compare → rejoin
  const arc = span('arc', voice.at(6), voice.end(6) + 0.4, 0.8, 0.6);
  const ride = ch('ride'); // flag 5 along the arc, 0..1
  go(ride, STONES[0].u, voice.on(6, 'read'), 0.7, ease.move);
  go(ride, STONES[1].u, voice.on(6, 'apply'), 0.7, ease.move);
  go(ride, STONES[2].u, voice.on(6, 'compare'), 0.7, ease.move);
  go(ride, STONES[3].u, voice.on(6, 'rejoin'), 0.6, ease.move);
  go(ride, 1, voice.on(6, 'rejoin') + 0.6, 0.6, ease.move);
  const compare = span('compare', voice.on(6, 'compare'), voice.on(6, 'rejoin') + 0.2, 0.5, 0.5);
  const joined = ch('joined');
  go(joined, 1, voice.on(6, 'rejoin') + 0.6, 0.6, ease.pop);

  // line 7: the state you can interrogate
  const q = ch('q');
  go(q, 1, voice.on(7, 'quorum'), 0.5);
  const o = ch('o');
  go(o, 1, voice.on(7, 'offset'), 0.5);
  const os = ch('os');
  go(os, 1, voice.on(7, 'offline state'), 0.5);
  const dg = ch('dg');
  go(dg, 1, voice.on(7, 'digest'), 0.5);
  const interrogate = ch('interrogate');
  go(interrogate, 1, voice.on(7, 'interrogate'), 0.5);

  return {
    tl, life, exampleTag, flagsIn, pulse5, clientsName, coord, prep, prepWords, commit, magic, magicCross, sameGlow, gauge, ready,
    quorum, offline, offlineName, conv, chip, convNames, oldMark, gap, ask, rebuild, rebuildCross, peel, arc, ride, compare, joined,
    q, o, os, dg, interrogate,
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = g(scene.life);
  const breath = wave(t, 2.2);

  const commit = g(scene.commit);
  const conv = g(scene.conv);
  const ride = g(scene.ride);
  const joined = g(scene.joined);
  const offline = g(scene.offline);
  const peel = g(scene.peel);
  const sameGlow = g(scene.sameGlow);

  // tape
  const cells: ReactNode[] = [];
  for (let n = 38; n <= 43; n++) {
    const x = cellX(n);
    if (n === 43) {
      cells.push(<Slot key="s43" x={x} y={TY} size={S} opacity={1 - clamp(commit * 3 - 2)} />);
      if (commit < 1) continue;
    }
    const inGap = n >= 39 && n <= 43;
    const gapLit = inGap ? g(scene.gap) : 0;
    cells.push(<Cell key={n} id={ID} x={x} y={TY} size={S} label={off(n)} textSize={30} rim={gapLit > 0.5 ? AMBER_LIT : BLUE_LIT} />);
  }

  // where each client flag stands
  const flags: ReactNode[] = [];
  const prep = g(scene.prep);
  const pulse5 = g(scene.pulse5);
  for (let i = 0; i < 5; i++) {
    let x = cellX(38);
    let lean = LEANS[i];
    let footY = TOP;
    let color: string | undefined;
    let glow = 0;
    if (i < 4) {
      lean = lerp(LEANS[i], GROUP[i], smooth(conv));
      x = lerp(cellX(38), cellX(43), smooth(conv));
      footY = TOP - Math.sin(conv * Math.PI) * 40;
      glow = conv >= 1 ? 1 : 0;
    } else {
      // client five: stands alone, goes grey, then rides the arc and rejoins
      lean = lerp(LEANS[4], 0, smooth(conv));
      if (ride > 0) {
        const p = arcAt(ride);
        x = p.x;
        footY = p.y;
        lean = lerp(0, GROUP[4], smooth(clamp((ride - STONES[3].u) / (1 - STONES[3].u))));
      }
      color = offline > 0.5 ? GREY : undefined;
      glow = joined;
    }
    const pop = clamp(1 - Math.abs(pulse5 - i - 0.5) * 2);
    const h = HEIGHTS[i] + pop * 16;
    const rad = (lean * Math.PI) / 180;
    const clothX = x + Math.sin(rad) * h;
    const clothY = footY - Math.cos(rad) * h;
    if (glow > 0) flags.push(<Glow key={`g${i}`} id={ID} x={clothX + 24} y={clothY + 22} r={56} color="amber" opacity={0.6 * glow * (0.7 + 0.3 * breath)} />);
    flags.push(<Flag key={i} id={ID} x={x} y={footY} h={h} lean={lean} label={String(i + 1)} w={62} opacity={g(scene.flagsIn)} flutter={t + i} color={color} textColor={color ? '#1a1d24' : undefined} />);
    const tick = clamp(prep - i);
    if (tick > 0) flags.push(<Tick key={`t${i}`} x={clothX + 22} y={clothY - 26} r={16} p={tick} />);
  }

  // coordinator
  const coord = g(scene.coord);
  const flyCell = (tx: number, ty: number, u: number, key: string, size: number) => (
    <Cell key={key} id={ID} x={lerp(COORD.x, tx, smooth(u))} y={lerp(COORD.y + 82, ty, smooth(u)) - Math.sin(u * Math.PI) * 30} size={lerp(66, size, u)} label="0043" textSize={lerp(20, size * 0.27, u)} opacity={u < 1 ? 1 : 0} />
  );
  const copies: ReactNode[] = [];
  if (commit > 0 && commit < 1) {
    copies.push(flyCell(cellX(43), TY, commit, 'main', S));
    for (let i = 0; i < 5; i++) {
      const u = clamp(commit * 1.3 - i * 0.07);
      const rad = (LEANS[i] * Math.PI) / 180;
      const tx = cellX(38) + Math.sin(rad) * HEIGHTS[i] + 28;
      const ty = TOP - Math.cos(rad) * HEIGHTS[i] + 22;
      copies.push(<g key={`c${i}`} opacity={1 - clamp((u - 0.85) * 6.6)}>{flyCell(tx, ty, Math.min(u, 0.999), `c${i}`, 44)}</g>);
    }
  }

  // the gauge (grows where the coordinator was)
  const gauge = g(scene.gauge);
  const ready = g(scene.ready);
  const quorum = g(scene.quorum);
  const slotX = (k: number) => 470 + k * 76;

  // peeled copies flying back to client five
  const peeled: ReactNode[] = [];
  if (peel > 0 && peel < 1) {
    for (let n = 39; n <= 43; n++) {
      const k = n - 39;
      const u = clamp(peel * 2.2 - k * 0.25);
      if (u <= 0 || u >= 1) continue;
      const x = lerp(cellX(n), cellX(38) + 20, smooth(u));
      const y = TY - Math.sin(u * Math.PI) * 120 - u * 40;
      peeled.push(<Cell key={n} id={ID} x={x} y={y} size={lerp(S, 50, u)} label={u < 0.35 ? off(n) : undefined} textSize={30} color={AMBER} rim={AMBER_LIT} textColor="#2a1700" opacity={1 - clamp((u - 0.8) * 5)} />);
    }
  }

  const arcOp = g(scene.arc);
  const arcPath = `M${ARC_A.x} ${ARC_A.y}Q${ARC_C.x} ${ARC_C.y} ${ARC_B.x} ${ARC_B.y}`;
  const chip = g(scene.chip);

  const col = [g(scene.q), g(scene.o), g(scene.os), g(scene.dg)];

  return (
    <Camera x={620} y={320} k={1.1}>
      <Defs id={ID} />
      <Backdrop id={ID} cy={TY - 40} />
      <Tag x={86} y={62} anchor="start" text="made-up example, not Electric's protocol" opacity={g(scene.exampleTag)} />

      <TapeBand id={ID} x0={140} x1={1070} y={TY} h={S + 40} lit={1} phase={t} shine={0.35 + 0.65 * sameGlow} />
      {sameGlow > 0.01 && <rect x={140} y={TY - S / 2 - 20} width={930} height={S + 40} rx={18} fill="none" stroke={BLUE_LIT} strokeWidth={4} opacity={sameGlow * (0.5 + 0.5 * breath)} />}
      {cells}

      {/* the gap the offline client missed */}
      {g(scene.gap) > 0.01 && (
        <g opacity={g(scene.gap)}>
          <Brace x0={cellX(39) - S / 2 + 8} x1={cellX(43) + S / 2} y={TY + S / 2 + 12} down color={AMBER_LIT} />
          <Txt x={(cellX(39) + cellX(43)) / 2} y={TY + S / 2 + 64} size={30} color={AMBER_LIT}>
            5 cells missed
          </Txt>
        </g>
      )}

      {/* catch-up arc with its stepping stones */}
      {arcOp > 0.01 && (
        <g opacity={arcOp}>
          <path d={arcPath} fill="none" stroke={AMBER} strokeWidth={4} strokeDasharray="10 10" strokeDashoffset={-t * 20} opacity={0.8} />
          {STONES.map((st, k) => {
            const p = arcAt(st.u);
            const reached = ride >= st.u - 0.01;
            const said = t >= STONE_AT[k] - 0.1;
            return (
              <g key={k}>
                <ellipse cx={p.x} cy={p.y} rx={34} ry={11} fill={reached ? AMBER : '#3a4058'} stroke={AMBER_LIT} strokeWidth={2} />
                <Txt x={p.x} y={p.y + 46} size={28} color={reached ? AMBER_LIT : SOFT} opacity={said ? 1 : 0}>
                  {st.name}
                </Txt>
              </g>
            );
          })}
        </g>
      )}

      {peeled}
      {flags}
      {copies}

      {/* labels about the clients */}
      <Txt x={cellX(38) + 150} y={TOP - 110} size={30} anchor="start" color={AMBER_LIT} opacity={g(scene.clientsName)}>
        5 clients
      </Txt>
      <Txt x={640} y={TY + S / 2 + 48} size={30} color={INK} opacity={g(scene.prepWords)}>
        prepared = seen it, ready to apply
      </Txt>
      <Txt x={640} y={TY + S / 2 + 48} size={30} color={BLUE_LIT} opacity={sameGlow}>
        same event, same order, same stream
      </Txt>

      {/* coordinator */}
      {coord > 0.01 && (
        <g opacity={coord}>
          <Glow id={ID} x={COORD.x} y={COORD.y + 82} r={70} color="blue" opacity={commit < 1 ? 0.8 : 0} />
          <rect x={COORD.x - 120} y={COORD.y - 30} width={240} height={56} rx={28} fill="#1c2a52" stroke={BLUE_LIT} strokeWidth={2.5} />
          <text x={COORD.x} y={COORD.y + 8} fontSize={28} fill={INK} textAnchor="middle" fontWeight={700}>
            coordinator
          </text>
          {commit <= 0 && <Cell id={ID} x={COORD.x} y={COORD.y + 82} size={66} label="0043" textSize={20} />}
        </g>
      )}
      {g(scene.magic) > 0.01 && (
        <g opacity={g(scene.magic)}>
          <rect x={830} y={150} width={150} height={74} rx={12} fill={DARK} stroke={SOFT} strokeWidth={2.5} />
          <text x={905} y={200} fontSize={34} fill={AMBER_LIT} textAnchor="middle">
            ✦ ✦
          </text>
          <Cross x={905} y={187} r={30} p={g(scene.magicCross)} />
          <Txt x={905} y={136} size={24} color={SOFT}>
            one magic machine
          </Txt>
        </g>
      )}

      {/* the quorum gauge */}
      {gauge > 0.01 && (
        <g opacity={gauge} transform={`translate(640 0) scale(${lerp(0.7, 1, smooth(gauge))}) translate(-640 0)`}>
          <Txt x={450} y={146} size={28} anchor="end" color={SOFT}>
            ready
          </Txt>
          {[0, 1, 2, 3, 4].map((k) => {
            const f = clamp(ready - k);
            return (
              <g key={k}>
                <rect x={slotX(k)} y={110} width={66} height={50} rx={10} fill="#1a2240" stroke={SOFT} strokeOpacity={0.5} strokeWidth={2} />
                {f > 0 && <rect x={slotX(k)} y={110} width={66} height={50} rx={10} fill={RIGHT} opacity={0.85 * f} />}
                {f > 0 && <Tick x={slotX(k) + 33} y={135} r={14} p={f} color="#0b2a17" />}
              </g>
            );
          })}
          {quorum > 0.01 && (
            <g opacity={quorum}>
              <line x1={slotX(4) - 5} x2={slotX(4) - 5} y1={94} y2={176} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
              <Txt x={slotX(4) - 5} y={206} size={26} color={AMBER_LIT}>
                quorum needed: 4
              </Txt>
            </g>
          )}
          <Txt x={870} y={164} size={88} anchor="start" weight={800} color={INK} opacity={clamp(ready * 2)}>
            {`${Math.round(ready)} / 5`}
          </Txt>
        </g>
      )}
      {g(scene.offlineName) > 0.01 && (
        <Txt x={cellX(38)} y={TY + S / 2 + 40} size={30} anchor="middle" color={TROUBLE} opacity={g(scene.offlineName)}>
          offline
        </Txt>
      )}

      {/* convergence */}
      {g(scene.convNames) > 0.01 && (
        <Txt x={cellX(43) - 40} y={TOP - 120} size={28} anchor="end" color={AMBER_LIT} opacity={g(scene.convNames)}>
          4 clients at 0043
        </Txt>
      )}
      {g(scene.oldMark) > 0.01 && (
        <Txt x={cellX(38) + 30} y={TOP - 170} size={28} color={SOFT} opacity={g(scene.oldMark)}>
          old bookmark
        </Txt>
      )}
      <DigestChip x={CHIP.x} y={CHIP.y} opacity={chip} scale={lerp(0.6, 1, chip)} />

      {/* reconnect */}
      {g(scene.rebuild) > 0.01 && (
        <g opacity={g(scene.rebuild)}>
          <rect x={460} y={96} width={360} height={60} rx={12} fill={DARK} stroke={SOFT} strokeWidth={2.5} strokeDasharray="8 6" />
          <Txt x={640} y={136} size={28} color={SOFT}>
            rebuild the transaction
          </Txt>
          <Cross x={640} y={126} r={30} p={g(scene.rebuildCross)} />
        </g>
      )}
      {g(scene.ask) > 0.01 && (
        <g opacity={g(scene.ask)} transform={`translate(0 ${-14 * smooth(g(scene.ask))})`}>
          <rect x={cellX(38) - 130} y={TOP - 222} width={260} height={50} rx={25} fill={AMBER} />
          <text x={cellX(38)} y={TOP - 188} fontSize={26} fill="#2a1700" textAnchor="middle" fontWeight={800}>
            resume after 0038
          </text>
        </g>
      )}
      {g(scene.compare) > 0.01 && (
        <g opacity={g(scene.compare)}>
          <DigestChip x={CHIP.x - 196} y={CHIP.y} caption={null} />
          <rect x={CHIP.x - 116} y={CHIP.y - 12} width={36} height={8} rx={4} fill={RIGHT} />
          <rect x={CHIP.x - 116} y={CHIP.y + 4} width={36} height={8} rx={4} fill={RIGHT} />
        </g>
      )}

      {/* the state you can interrogate */}
      {col.map((u, k) => {
        if (u <= 0.01) return null;
        const y = 140 + k * 50;
        const [name, value] = [
          ['quorum', '4 / 5'],
          ['offset', '0043'],
          ['offline', 'client 5'],
          ['digest', '7a19'],
        ][k];
        const vColor = k === 3 ? '#c3b1ff' : k === 2 ? GREY : k === 0 ? RIGHT : AMBER_LIT;
        return (
          <g key={k} opacity={u} transform={`translate(${(1 - u) * -20} 0)`}>
            <text x={104} y={y} fontSize={30} fill={SOFT} fontWeight={600} style={{ paintOrder: 'stroke', stroke: 'var(--bp-bg, #0a0e1a)', strokeWidth: 5 }}>
              {name}
              <tspan dx={14} fontSize={34} fontWeight={800} fill={vColor} fontFamily={k !== 2 ? 'ui-monospace, Menlo, monospace' : undefined}>
                {value}
              </tspan>
            </text>
          </g>
        );
      })}

    </Camera>
  );
}

export const vizScene = () => scene;
