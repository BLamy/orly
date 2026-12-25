// Electric Stream Protocol, chapter 4: a fork peels off the main tape at offset 4, shares its prefix, and stands on its own.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  BLUE,
  BLUE_LIT,
  Backdrop,
  Brace,
  CORAL,
  Cell,
  DARK,
  Defs,
  GREEN_LIT,
  FileIcon,
  Glow,
  INK,
  MONO,
  Pen,
  Reader,
  SOFT,
  Slot,
  Strike,
  Tag,
  TapeBand,
  TEAL,
  TROUBLE,
  Txt,
  clamp,
  lerp,
  smooth,
  wave,
} from './cast';

const ID = 'electric-stream-protocol-4';
const voice = voiceTrack(recording);

const MY = 290; // main lane
const FY = 450; // fork lane
const S = 90;
const cx = (i: number) => 200 + i * 104;
const TEAL_DEEP = '#0f766e';
const CARD_X = 1100;
const CARD_W = 136;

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

  const cellsIn = ch('cellsIn');
  go(cellsIn, 1, 0.1, 1.8, ease.linear);
  const git = span('git', 0.4, voice.end(0) + 0.2, 0.6, 0.5);
  const commits = ch('commits');
  go(commits, 1, voice.on(0, 'commits'), 1.0, ease.linear);
  const branch = ch('branch');
  go(branch, 1, voice.on(0, 'branch'), 0.5, ease.pop);
  const fork = ch('fork');
  go(fork, 1, voice.on(0, 'called a fork'), 1.1, ease.draw);
  const forkName = span('forkName', voice.on(0, 'fork'), voice.at(2) - 0.1, 0.5, 0.4);

  // line 1: two views
  const files = span('files', voice.on(1, 'shared filesystem'), voice.end(1) + 0.2, 0.6, 0.5);
  const kv = span('kv', voice.on(1, 'key-value'), voice.end(1) + 0.2, 0.6, 0.5);
  const note = span('note', voice.on(1, 'same ordered'), voice.end(1) + 0.2, 0.5, 0.5);

  // line 2: shared prefix, second suffix
  const names = ch('names');
  go(names, 1, voice.on(2, 'main'), 0.5);
  const shared = span('shared', voice.on(2, 'share the same prefix'), voice.at(3) - 0.2, 0.6, 0.5);
  const suffix = ch('suffix');
  go(suffix, 1, voice.on(2, 'second suffix'), 1.1, ease.linear);
  const notCopied = span('notCopied', voice.on(2, 'copied'), voice.end(2) + 0.3, 0.5, 0.5);

  // line 3: the fork writes
  const write = ch('write');
  go(write, 1, voice.on(3, 'writes'), 0.9, ease.move);
  const pen = span('pen', voice.on(3, 'feature') + 0.1, voice.on(3, 'shared objects'), 0.4, 0.5);
  const fileName = span('fileName', voice.on(3, 'server code'), voice.end(3) + 0.3, 0.5, 0.5);
  const grey = span('grey', voice.on(3, 'shared objects'), voice.end(3) + 0.3, 0.6, 0.5);
  const pulseF = ch('pulseF');
  go(pulseF, 1, voice.on(3, 'only the feature suffix'), 1.2, ease.linear);
  const tree = ch('tree');
  go(tree, 1, voice.on(3, 'derived tree'), 0.6, ease.move);

  // line 4: conflict
  const main8 = ch('main8');
  go(main8, 1, voice.on(4, 'main changes'), 0.8, ease.move);
  const conflict = span('conflict', voice.on(4, 'conflict'), voice.end(4) + 0.3, 0.4, 0.5);
  const keep = span('keep', voice.on(4, 'keep both'), voice.end(4) + 0.3, 0.8, 0.5);
  const shut = ch('shut');
  go(shut, 1, voice.end(4) + 0.3, 0.6, ease.move);
  const design = span('design', voice.on(4, 'design choice'), voice.end(4) + 0.3, 0.5, 0.5);

  // line 5: a stream of its own
  const gitOnline = span('gitOnline', voice.on(5, 'git but online'), voice.on(5, 'a fork') - 0.1, 0.4, 0.5);
  const gitCross = ch('gitCross');
  go(gitCross, 1, voice.on(5, 'online') + 0.1, 0.5, ease.draw);
  const detach = ch('detach');
  go(detach, 1, voice.on(5, 'stream of its own'), 0.9, ease.move);
  go(detach, 0, voice.at(6) + 0.1, 1.0, ease.move);
  const address = ch('address');
  go(address, 1, voice.on(5, 'own address'), 0.5, ease.pop);
  const ownName = span('ownName', voice.on(5, 'own address'), voice.at(6) - 0.1, 0.5, 0.4);
  const outlive = ch('outlive');
  go(outlive, 1, voice.on(5, 'outlive'), 0.9, ease.move);
  go(outlive, 0, voice.at(6) + 0.1, 1.0, ease.move);

  // line 6: Git at the edge, stream at the centre
  const gitBox = ch('gitBox');
  go(gitBox, 1, voice.on(6, 'exchanging code'), 0.6, ease.pop);
  const glow = ch('glow');
  go(glow, 1, voice.on(6, 'live collaboration'), 0.8);
  const sweep = ch('sweep');
  go(sweep, 1, voice.on(6, 'replay'), 2.6, ease.linear);
  const sameWords = ch('sameWords');
  go(sameWords, 1, voice.on(6, 'replay'), 0.5);

  return {
    tl, life, cellsIn, git, commits, branch, fork, forkName, files, kv, note, names, shared, suffix, notCopied, write, pen, grey,
    pulseF, tree, fileName, main8, shut, conflict, keep, design, gitOnline, gitCross, detach, address, ownName, outlive, gitBox, glow, sweep,
    sameWords,
  };
}
const scene = buildScene();

/** A small card at the end of a lane: its name, and later the file it holds. */
function Card({ y, name, color, version, open, opacity, alarm = 0 }: { y: number; name: string; color: string; version: string; open: number; opacity: number; alarm?: number }) {
  if (opacity <= 0.01) return null;
  const h = lerp(52, 112, smooth(open));
  const edge = alarm > 0 ? TROUBLE : color;
  return (
    <g opacity={opacity}>
      <rect x={CARD_X} y={y - h / 2} width={CARD_W} height={h} rx={12} fill="#111a33" stroke={edge} strokeWidth={2.5 + alarm * 2} />
      <text x={CARD_X + CARD_W / 2} y={y - h / 2 + 35} fontSize={30} fill={color} textAnchor="middle" fontWeight={800}>
        {name}
        {open > 0.05 && (
          <tspan x={CARD_X + 88} y={y + 34} fontSize={32} fill={INK} fontFamily={MONO} fontWeight={800} opacity={clamp(open * 2 - 0.6)}>
            {version}
          </tspan>
        )}
      </text>
      {open > 0.05 && <FileIcon x={CARD_X + 40} y={y + 22} s={0.42} color={SOFT} opacity={clamp(open * 2 - 0.6)} />}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = g(scene.life);
  const breath = wave(t, 2.2);

  const cellsIn = g(scene.cellsIn);
  const fork = g(scene.fork);
  const shared = g(scene.shared);
  const suffix = g(scene.suffix);
  const write = g(scene.write);
  const grey = g(scene.grey);
  const pulseF = g(scene.pulseF);
  const main8 = g(scene.main8);
  const conflict = g(scene.conflict);
  const keep = g(scene.keep);
  const detach = g(scene.detach);
  const outlive = g(scene.outlive);
  const glow = g(scene.glow);
  const sweep = g(scene.sweep);

  // where the fork lane is: its own lane, pushed apart when detached, raised into the main row when main is gone
  const up = smooth(outlive);
  const fy = lerp(FY + 24 * smooth(detach), MY, up);
  const mainOp = 1 - up;

  // main lane cells
  const mainCells: ReactNode[] = [];
  for (let i = 0; i <= 8; i++) {
    const x = cx(i);
    if (i === 8) {
      mainCells.push(<Slot key="s8" x={x} y={MY} size={S} opacity={(1 - main8) * mainOp} />);
      if (main8 <= 0) continue;
    }
    const u = i === 8 ? main8 : clamp(cellsIn * 9 - i);
    if (u <= 0) continue;
    const isShared = i <= 3;
    let color = BLUE;
    if (isShared && grey > 0.5) color = '#5a6884';
    const lift = isShared ? shared * 6 * breath : 0;
    const alarm = i === 8 ? conflict : 0;
    const op = isShared ? 1 : mainOp;
    const seenMain = sweep > 0 ? clamp(sweep * 10 - i) : 0;
    mainCells.push(
      <Cell
        key={i}
        id={ID}
        x={x}
        y={(i === 8 ? lerp(MY - 80, MY, smooth(main8)) : MY) - lift}
        size={S}
        label={i === 8 ? '8' : String(i)}
        textSize={38}
        color={alarm > 0.5 ? '#9b2c48' : seenMain > 0.5 && glow > 0 ? '#4c7be0' : color}
        rim={alarm > 0 ? TROUBLE : isShared && shared > 0 ? '#ffffff' : BLUE_LIT}
        opacity={clamp(u * 2) * op}
        scale={lerp(0.7, 1, smooth(u))}
      />,
    );
  }

  // fork lane cells 4', 5', 6', then 7' (v2)
  const forkCells: ReactNode[] = [];
  for (let k = 0; k < 4; k++) {
    const i = k + 4;
    const u = k < 3 ? clamp(suffix * 3.4 - k) : write;
    if (u <= 0) continue;
    const pulse = pulseF > 0 && pulseF < 1 ? clamp(1 - Math.abs(pulseF * 5 - k) / 1.1) : 0;
    const alarm = k === 3 ? conflict : 0;
    const seenFork = sweep > 0 ? clamp(sweep * 10 - i) : 0;
    forkCells.push(
      <Cell
        key={k}
        id={ID}
        x={cx(i)}
        y={(k === 3 ? lerp(fy - 80, fy, smooth(write)) : fy) - pulse * 10}
        size={S}
        label={`${i}′`}
        textSize={36}
        color={alarm > 0.5 ? '#9b2c48' : seenFork > 0.5 && glow > 0 ? '#14b8a6' : TEAL_DEEP}
        rim={alarm > 0 ? TROUBLE : TEAL}
        opacity={clamp(u * 2)}
        scale={lerp(0.7, 1, smooth(u))}
      />,
    );
  }

  // the branch connector from cell 3 down to the fork lane
  const connOp = fork * (1 - smooth(detach)) * (1 - up);
  const conn = `M${cx(3) + 30} ${MY + S / 2 + 4}C${cx(3) + 70} ${MY + 110} ${cx(4) - 90} ${fy} ${cx(4) - 58} ${fy}`;

  // reader cursors in the final sweep
  const sx = (lane: 'main' | 'fork') => {
    const last = lane === 'main' ? 8 : 7;
    const p = clamp(sweep * 1.15) * last;
    return { x: cx(0) + p * 104, y: lane === 'main' ? MY - S / 2 - 30 : p > 3.5 ? fy + S / 2 + 30 : MY + S / 2 + 30 };
  };

  const files = g(scene.files);
  const kv = g(scene.kv);
  const tree = g(scene.tree);
  const address = g(scene.address);

  return (
    <g>
      <Defs id={ID} />
      <Backdrop id={ID} cy={340} />

      {/* Git: a small commit graph */}
      {g(scene.git) > 0.01 && (
        <g opacity={g(scene.git)}>
          <Txt x={420} y={120} size={30} anchor="end" color={SOFT}>
            Git
          </Txt>
          {[0, 1, 2].map((k) => {
            const u = clamp(g(scene.commits) * 3 - k);
            return (
              <g key={k}>
                {k > 0 && <line x1={470 + (k - 1) * 100} x2={lerp(470 + (k - 1) * 100, 470 + k * 100, u)} y1={110} y2={110} stroke={SOFT} strokeWidth={4} />}
                {u > 0 && <circle cx={470 + k * 100} cy={110} r={16 * smooth(u)} fill={DARK} stroke={INK} strokeWidth={4} />}
              </g>
            );
          })}
          {g(scene.branch) > 0.01 && (
            <g opacity={g(scene.branch)}>
              <path d="M670 92l0 -14" stroke={CORAL} strokeWidth={3} />
              <rect x={694} y={90} width={90} height={40} rx={20} fill={CORAL} />
              <text x={739} y={118} fontSize={24} fill="#2a0d08" textAnchor="middle" fontWeight={800}>
                main
              </text>
              <Txt x={800} y={120} size={28} anchor="start" color={INK}>
                a branch is a name
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* main tape */}
      <TapeBand id={ID} x0={140} x1={1086} y={MY} h={S + 40} lit={1} phase={t} shine={0.3 + 0.7 * glow} opacity={mainOp} />
      {mainOp < 1 && <TapeBand id={ID} x0={140} x1={cx(3) + 60} y={MY} h={S + 40} lit={1} phase={t} opacity={1 - mainOp} />}

      {/* fork lane */}
      {fork > 0.01 && (
        <g>
          <path d={conn} fill="none" stroke="#0c1430" strokeWidth={46} strokeLinecap="round" opacity={connOp} />
          <path d={conn} fill="none" stroke={TEAL} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${fork} 1`} opacity={connOp} />
          <g opacity={clamp(fork * 2 - 1)}>
            <TapeBand id={ID} x0={cx(4) - 60} x1={cx(4) - 10 + 104 * Math.max(clamp(suffix * 3.4) * 0.4, Math.min(3, suffix * 3.4) + write)} y={fy} h={S + 40} lit={1} phase={t * 1.3} rail={TEAL} shine={0.3 + 0.7 * glow} />
          </g>
        </g>
      )}
      {shared > 0.01 && (
        <g opacity={shared}>
          <line x1={cx(0) - 45} x2={cx(3) + 30} y1={MY + S / 2 + 10} y2={MY + S / 2 + 10} stroke={TEAL} strokeWidth={5} strokeLinecap="round" />
          <Brace x0={cx(0) - 46} x1={cx(3) + 46} y={MY - S / 2 - 30} down={false} color={INK} />
          <Txt x={(cx(0) + cx(3)) / 2} y={MY - S / 2 - 64} size={30} color={INK}>
            shared prefix
          </Txt>
        </g>
      )}
      {mainCells}
      {forkCells}

      {/* names */}
      <Txt x={cx(4) - 80} y={FY + 50} size={30} anchor="end" color={TEAL} opacity={g(scene.forkName)}>
        fork at 4
      </Txt>
      <Card y={MY} name="main" color={BLUE_LIT} version="v3" open={main8 * (1 - g(scene.shut))} opacity={g(scene.names) * mainOp} alarm={conflict} />
      <Card y={fy} name="feature" color={TEAL} version="v2" open={tree * (1 - g(scene.shut))} opacity={g(scene.names)} alarm={conflict} />
      <Txt x={cx(4) - 80} y={FY + 50} size={28} anchor="end" color={SOFT} opacity={g(scene.notCopied)}>
        inherited, not copied
      </Txt>

      {/* line 1: two views */}
      {files > 0.01 && (
        <g opacity={files} transform={`translate(0 ${(1 - files) * 20})`}>
          <line x1={320} y1={176} x2={cx(1)} y2={MY - S / 2 - 4} stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="6 7" strokeDashoffset={-t * 25} />
          <line x1={320} y1={176} x2={cx(3)} y2={MY - S / 2 - 4} stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="6 7" strokeDashoffset={-t * 25} />
          <rect x={180} y={50} width={280} height={126} rx={14} fill="#111a33" stroke={BLUE_LIT} strokeOpacity={0.6} strokeWidth={2} />
          <text x={320} y={84} fontSize={28} fill={INK} textAnchor="middle" fontWeight={800}>
            files
          </text>
          <text x={206} y={124} fontSize={23} fill={SOFT} fontFamily={MONO}>
            src/
          </text>
          <text x={236} y={156} fontSize={23} fill={INK} fontFamily={MONO} fontWeight={700}>
            server.ts
          </text>
        </g>
      )}
      {kv > 0.01 && (
        <g opacity={kv} transform={`translate(0 ${(1 - kv) * 20})`}>
          <line x1={960} y1={176} x2={cx(2)} y2={MY - S / 2 - 4} stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="6 7" strokeDashoffset={-t * 25} />
          <line x1={960} y1={176} x2={cx(3)} y2={MY - S / 2 - 4} stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="6 7" strokeDashoffset={-t * 25} />
          <rect x={820} y={50} width={280} height={126} rx={14} fill="#111a33" stroke={BLUE_LIT} strokeOpacity={0.6} strokeWidth={2} />
          <text x={960} y={84} fontSize={28} fill={INK} textAnchor="middle" fontWeight={800}>
            key → value
          </text>
          <text x={960} y={140} fontSize={23} fill={INK} textAnchor="middle" fontFamily={MONO} fontWeight={700}>
            server.ts → v1
          </text>
        </g>
      )}
      <Txt x={640} y={124} size={28} color={INK} opacity={g(scene.note)}>
        same events, not copies
      </Txt>

      {/* line 3: the fork's pen */}
      <Txt x={cx(7)} y={fy + S / 2 + 36} size={26} mono color={SOFT} opacity={g(scene.fileName) * (1 - up)}>
        server.ts
      </Txt>
      <Pen x={cx(7) + 10} y={fy - 60 + Math.sin(t * 2) * 4} angle={-20} opacity={g(scene.pen)} />

      {/* line 4: conflict */}
      {conflict > 0.01 && (
        <g opacity={conflict}>
          <path d={`M${cx(8)} ${MY + S / 2 + 6}L${cx(8) - 20} ${(MY + fy) / 2 - 6}L${cx(8) - 50} ${(MY + fy) / 2 + 8}L${cx(7) + 10} ${fy - S / 2 - 6}`} fill="none" stroke={TROUBLE} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          <Glow id={ID} x={(cx(8) + cx(7)) / 2} y={(MY + fy) / 2} r={110} color="red" opacity={0.5 + 0.5 * breath} />
          <Txt x={cx(7) - 70} y={(MY + fy) / 2 + 10} size={30} anchor="end" color={TROUBLE} weight={800}>
            conflict
          </Txt>
        </g>
      )}
      {keep > 0.01 && (
        <g opacity={keep}>
          <Txt x={CARD_X + CARD_W / 2} y={(MY + FY) / 2 + 10} size={26} color={INK}>
            both kept
          </Txt>
        </g>
      )}
      <Tag x={60} y={FY + 50} anchor="start" text="a design choice, not the protocol" opacity={g(scene.design)} />

      {/* line 5: a stream of its own */}
      {g(scene.gitOnline) > 0.01 && (
        <g opacity={g(scene.gitOnline)}>
          <rect x={500} y={70} width={280} height={70} rx={14} fill={DARK} stroke={SOFT} strokeWidth={2.5} />
          <Txt x={640} y={116} size={30} color={SOFT}>
            Git, but online
          </Txt>
          <Strike x0={520} x1={760} y={106} p={g(scene.gitCross)} />
        </g>
      )}
      {address > 0.01 && (
        <g opacity={address} transform={`translate(${lerp(373, cx(4) + 125, up)} ${lerp(fy, MY + S / 2 + 46, up)})`}>
          <rect x={-175} y={-24} width={350} height={48} rx={24} fill="#0d2b2a" stroke={TEAL} strokeWidth={2.5} />
          <text x={0} y={9} fontSize={25} fill="#ccfbf1" textAnchor="middle" fontFamily={MONO} fontWeight={700}>
            /v1/stream/my-fork
          </text>
        </g>
      )}
      <Txt x={lerp(373, cx(4) + 125, up)} y={lerp(fy - 44, MY + S / 2 + 106, up)} size={28} color={TEAL} opacity={g(scene.ownName)}>
        its own address
      </Txt>

      {/* line 6 */}
      {g(scene.gitBox) > 0.01 && (
        <g opacity={g(scene.gitBox)}>
          <rect x={60} y={60} width={300} height={78} rx={14} fill={DARK} stroke={SOFT} strokeWidth={2.5} />
          <Txt x={210} y={110} size={28} color={INK}>
            Git: exchange code
          </Txt>
        </g>
      )}
      <Txt x={760} y={110} size={30} color={GREEN_LIT} anchor="middle" opacity={g(scene.sameWords)}>
        stream: replay the same history
      </Txt>
      {sweep > 0 && (
        <g>
          <Reader id={ID} x={sx('main').x} y={sx('main').y} r={14} breath={breath} />
          <Reader id={ID} x={sx('fork').x} y={sx('fork').y} r={14} breath={breath} />
        </g>
      )}
      {grey > 0.01 && (
        <Txt x={(cx(0) + cx(3)) / 2} y={MY - S / 2 - 30} size={28} color={SOFT} opacity={grey}>
          shared, unchanged
        </Txt>
      )}
    </g>
  );
}

export const vizScene = () => scene;
