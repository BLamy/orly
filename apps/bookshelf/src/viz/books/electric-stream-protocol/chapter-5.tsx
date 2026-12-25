// Electric Stream Protocol, chapter 5: a Git working tree joins the stream through a bridge; Git snapshots become mirrors.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  Backdrop,
  BrowserIcon,
  Cell,
  CloudIcon,
  DARK,
  Defs,
  Door,
  FileIcon,
  Flag,
  FolderShape,
  GREEN_LIT,
  GearIcon,
  Glow,
  INK,
  MONO,
  Pen,
  RIGHT,
  Reader,
  SOFT,
  STEEL,
  ScreenIcon,
  Slot,
  Strike,
  Tag,
  TapeBand,
  Tick,
  Txt,
  clamp,
  lerp,
  off,
  smooth,
  wave,
} from './cast';

const ID = 'electric-stream-protocol-5';
const voice = voiceTrack(recording);

const TY = 322;
const S = 100;
const cellX = (n: number) => 640 + (n - 40) * 116;
const FOLDER = { x: 220, y: 327, w: 260, h: 210 };
const DOOR_X = 512;
const BRIDGE_A = FOLDER.x + FOLDER.w / 2 - 6;
const BRIDGE_B = 566;
const PEERS = [
  { x: 900, y: 120, name: 'peer A' },
  { x: 1110, y: 120, name: 'peer B' },
];
const DEST = [
  { x: 110, name: 'code host' },
  { x: 292, name: 'review tool' },
  { x: 480, name: 'Git-only tool' },
];
const DEST_Y = 100;
const FILES = [
  { x: 150, y: 352 },
  { x: 220, y: 352 },
  { x: 290, y: 352 },
];
const CLONE = 'git clone';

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

  // line 0: git clone
  const term = span('term', 0.1, voice.end(1) + 0.3, 0.4, 0.5);
  const typed = ch('typed');
  go(typed, 1, 0.3, 2.2, ease.linear);
  const same = span('same', voice.on(0, 'git'), voice.at(1) - 0.1, 0.5, 0.4);
  const folder = ch('folder');
  go(folder, 1, voice.on(0, 'clone'), 0.8, ease.pop);
  const filesIn = ch('filesIn');
  go(filesIn, 1, voice.on(0, 'open'), 1.0, ease.linear);
  const work = span('work', voice.on(0, 'start working'), voice.on(2, 'git-origin') + 0.2, 0.5, 0.4);
  const treeName = ch('treeName');
  go(treeName, 1, voice.on(0, 'working tree'), 0.5);
  go(treeName, 0, voice.on(6, 'keep the git commands') - 0.3, 0.4, ease.move);
  const tapeLit = ch('tapeLit', 0.25);
  go(tapeLit, 1, voice.on(1, 'live participant'), 0.8);
  const streamName = ch('streamName');
  go(streamName, 1, 0.3, 0.6);

  // line 1: setup, bridge, live
  const setup = span('setup', voice.on(1, 'small setup step'), voice.end(1) + 0.3, 0.6, 0.5);
  const probe = ch('probe');
  go(probe, 1, voice.on(1, 'finds'), 0.9, ease.draw);
  go(probe, 0, voice.on(1, 'installs') + 0.6, 0.4, ease.move);
  const bridge = ch('bridge');
  go(bridge, 1, voice.on(1, 'installs'), 1.1, ease.draw);
  const bridgeName = span('bridgeName', voice.on(1, 'local bridge'), voice.end(2) + 0.3, 0.5, 0.5);
  const hook = ch('hook');
  go(hook, 1, voice.on(1, 'chooses'), 0.4, ease.pop);
  const hand = ch('hand');
  go(hand, 1, voice.on(1, 'started'), 0.4, ease.pop);
  const live = ch('live');
  go(live, 1, voice.on(1, 'live participant'), 0.5, ease.pop);

  // line 2: through the same door
  const door = ch('door');
  go(door, 1, voice.at(2), 0.6);
  const ride = ch('ride'); // 0 folder → 1 at the door → 2 in slot 0044
  go(ride, 1, voice.on(2, 'git-origin'), 1.2, ease.move);
  go(ride, 2, voice.on(2, 'same validated'), 1.0, ease.move);
  const doorLight = span('doorLight', voice.on(2, 'validated'), voice.on(2, 'validated') + 1.2, 0.3, 0.5);
  const gitChange = span('gitChange', voice.on(2, 'git-origin'), voice.on(2, 'same validated') + 0.2, 0.4, 0.4);
  const others = ch('others');
  go(others, 1, voice.on(2, 'every other writer'), 1.3, ease.move);
  const sameDoor = span('sameDoor', voice.on(2, 'every other writer'), voice.end(2) + 0.5, 0.5, 0.5);

  // line 3: peers
  const peers = span('peers', voice.on(3, 'peers'), voice.end(4) + 0.3, 0.6, 0.6);
  const latest = span('latest', voice.on(3, 'mysterious'), voice.on(3, 'they'), 0.4, 0.5);
  const latestStrike = ch('latestStrike');
  go(latestStrike, 1, voice.on(3, 'latest') + 0.2, 0.5, ease.draw);
  const receive = ch('receive');
  go(receive, 1, voice.on(3, 'receive'), 1.0, ease.move);
  const apply = ch('apply');
  go(apply, 1, voice.on(3, 'apply'), 0.7);
  const showOff = ch('showOff');
  go(showOff, 1, voice.on(3, 'show'), 0.5, ease.pop);

  // line 4: exports
  const ex0 = ch('ex0');
  go(ex0, 1, voice.on(4, 'export'), 1.2, ease.move);
  const ex1 = ch('ex1');
  go(ex1, 1, voice.on(4, 'mirror'), 1.2, ease.move);
  const ex2 = ch('ex2');
  go(ex2, 1, voice.on(4, 'hand'), 1.2, ease.move);
  const d0 = ch('d0');
  go(d0, 1, voice.on(4, 'code host') - 0.2, 0.5, ease.pop);
  const d1 = ch('d1');
  go(d1, 1, voice.on(4, 'review') - 0.3, 0.5, ease.pop);
  const d2 = ch('d2');
  go(d2, 1, voice.on(4, 'only understands') - 0.2, 0.5, ease.pop);

  // line 5: mirrors, not the authority
  const mirror = ch('mirror');
  go(mirror, 1, voice.on(5, 'mirrors'), 0.6);
  const keeps = span('keeps', voice.on(5, 'stream keeps'), voice.end(5) + 0.4, 0.6, 0.5);
  const k0 = span('k0', voice.on(5, 'mutation history'), voice.end(5) + 0.4, 0.6, 0.5);
  const k1 = span('k1', voice.on(5, 'evidence'), voice.end(5) + 0.4, 0.6, 0.5);
  const k2 = span('k2', voice.on(5, 'convergence'), voice.end(5) + 0.4, 0.6, 0.5);
  const moving = ch('moving');
  go(moving, 1, voice.on(5, 'snapshot'), 1.6, ease.move);
  const glowTape = span('glowTape', voice.on(5, 'stream keeps'), voice.end(5) + 0.4, 0.6, 0.6);

  // line 6: the practical compromise
  const cmds = ch('cmds');
  go(cmds, 1, voice.on(6, 'keep the git commands'), 0.6);
  const w0 = ch('w0');
  go(w0, 1, voice.on(6, 'live readers'), 0.5, ease.pop);
  const w1 = ch('w1');
  go(w1, 1, voice.on(6, 'resumable'), 0.5, ease.pop);
  const w2 = ch('w2');
  go(w2, 1, voice.on(6, 'replayable'), 0.5, ease.pop);

  return {
    tl, life, term, typed, same, folder, filesIn, work, treeName, tapeLit, streamName, setup, probe, bridge, bridgeName, hook, hand,
    live, door, ride, doorLight, gitChange, others, sameDoor, peers, latest, latestStrike, receive, apply, showOff, ex0, ex1, ex2,
    d0, d1, d2, mirror, keeps, k0, k1, k2, moving, glowTape, cmds, w0, w1, w2,
  };
}
const scene = buildScene();

/** A small snapshot box: a Git copy of the working tree. */
function Snapshot({ x, y, opacity = 1, dashed = false }: { x: number; y: number; opacity?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - 26} y={y - 20} width={52} height={40} rx={7} fill="#3b4f7a" stroke={dashed ? SOFT : '#8ea6d8'} strokeWidth={2.5} strokeDasharray={dashed ? '4 4' : undefined} />
      <circle cx={x - 10} cy={y} r={5} fill={AMBER_LIT} />
      <circle cx={x + 10} cy={y} r={5} fill={AMBER_LIT} />
      <line x1={x - 5} x2={x + 5} y1={y} y2={y} stroke={AMBER_LIT} strokeWidth={3} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = g(scene.life);
  const breath = wave(t, 2.2);

  const folder = g(scene.folder);
  const filesIn = g(scene.filesIn);
  const bridge = g(scene.bridge);
  const ride = g(scene.ride);
  const live = g(scene.live);
  const mirror = g(scene.mirror);
  const glowTape = g(scene.glowTape);

  // the tape: 0040..0043 already there, 0044 arrives in line 2
  const cells: ReactNode[] = [];
  for (let n = 40; n <= 44; n++) {
    if (n === 44) {
      cells.push(<Slot key="s" x={cellX(44)} y={TY} size={S} opacity={1 - clamp(ride - 1)} />);
      continue;
    }
    cells.push(<Cell key={n} id={ID} x={cellX(n)} y={TY} size={S} label={off(n)} textSize={28} opacity={lerp(0.55, 1, g(scene.tapeLit))} />);
  }

  // the Git-origin change: a file, then a cell, across the bridge, through the door, into 0044
  let changeX = FILES[2].x;
  let changeY = FILES[2].y;
  if (ride <= 1) {
    const u = smooth(ride);
    changeX = lerp(FILES[2].x, DOOR_X - 70, u);
    changeY = lerp(FILES[2].y, TY, u) - Math.sin(u * Math.PI) * 40;
  } else {
    const u = smooth(ride - 1);
    changeX = lerp(DOOR_X - 70, cellX(44), u);
    changeY = TY - Math.sin(u * Math.PI) * 30;
  }
  const asCell = clamp(ride * 2.5 - 0.3);

  // copies of 0044 flying to the peers
  const receive = g(scene.receive);

  const bridgePath = `M${BRIDGE_A} ${TY + 20}Q${(BRIDGE_A + BRIDGE_B) / 2} ${TY - 50} ${BRIDGE_B} ${TY + 20}`;
  const typed = g(scene.typed);

  const exports = [g(scene.ex0), g(scene.ex1), g(scene.ex2)];
  const dests = [g(scene.d0), g(scene.d1), g(scene.d2)];
  const keeps = [g(scene.k0), g(scene.k1), g(scene.k2)];
  const words = [g(scene.w0), g(scene.w1), g(scene.w2)];
  const moving = g(scene.moving);

  return (
    <g>
      <Defs id={ID} />
      <Backdrop id={ID} cx={700} cy={TY} />

      {/* the stream */}
      <TapeBand id={ID} x0={560} x1={1184} y={TY} h={S + 40} lit={g(scene.tapeLit)} phase={t} shine={g(scene.tapeLit) * 0.5 + glowTape * 0.5} />
      {glowTape > 0.01 && <Glow id={ID} x={870} y={TY} r={360} color="blue" opacity={glowTape * (0.5 + 0.3 * breath)} />}
      {cells}
      {ride >= 2 && <Cell id={ID} x={cellX(44)} y={TY} size={S} label="0044" textSize={28} rim="#ffffff" />}
      <Txt x={872} y={TY + S / 2 + 64} size={30} color={BLUE_LIT} opacity={g(scene.streamName) * (1 - g(scene.sameDoor)) * (1 - g(scene.keeps))}>
        stream
      </Txt>
      <Tag x={1184} y={TY + S / 2 + 52} anchor="end" text="example offsets" opacity={g(scene.streamName) * (1 - g(scene.peers))} />

      {/* terminal */}
      {g(scene.term) > 0.01 && (
        <g opacity={g(scene.term)}>
          <text x={92} y={170} fontSize={34} fill={GREEN_LIT} fontFamily={MONO} fontWeight={700}>
            {'$ ' + CLONE.slice(0, Math.round(CLONE.length * typed))}
            <tspan fill={INK} opacity={wave(t, 1) > 0.5 ? 1 : 0}>
              ▌
            </tspan>
          </text>
        </g>
      )}
      <Txt x={92} y={118} size={26} anchor="start" color={SOFT} opacity={g(scene.same)}>
        same commands as always
      </Txt>

      {/* the working tree */}
      {folder > 0.01 && (
        <g transform={`translate(${FOLDER.x} ${FOLDER.y}) scale(${lerp(0.6, 1, folder)}) translate(${-FOLDER.x} ${-FOLDER.y})`} opacity={clamp(folder * 2)}>
          {live > 0 && <Glow id={ID} x={FOLDER.x} y={FOLDER.y} r={190} color="green" opacity={live * (0.5 + 0.3 * breath)} />}
          <FolderShape x={FOLDER.x} y={FOLDER.y} w={FOLDER.w} h={FOLDER.h} lit={live} />
          {FILES.map((f, k) => {
            const u = clamp(filesIn * 3.2 - k);
            if (u <= 0) return null;
            return <FileIcon key={k} x={f.x} y={lerp(f.y - 60, f.y, smooth(u))} s={0.85} opacity={clamp(u * 2)} fill="#24345a" color="#e6edf6" />;
          })}
          {live > 0.01 && (
            <g opacity={live}>
              <circle cx={FOLDER.x + FOLDER.w / 2 - 26} cy={FOLDER.y - FOLDER.h / 2 + 50} r={11} fill={RIGHT} />
              <circle cx={FOLDER.x + FOLDER.w / 2 - 26} cy={FOLDER.y - FOLDER.h / 2 + 50} r={11 + 8 * breath} fill="none" stroke={RIGHT} strokeWidth={2} opacity={1 - breath} />
            </g>
          )}
        </g>
      )}
      <Pen x={FILES[2].x + 6 + Math.sin(t * 6) * 6} y={FILES[2].y - 14 + Math.cos(t * 5) * 3} angle={-18} scale={0.8} opacity={g(scene.work)} />
      <Txt x={FOLDER.x} y={FOLDER.y + FOLDER.h / 2 + 46} size={30} color={INK} opacity={g(scene.treeName)}>
        working tree
      </Txt>
      <Txt x={FOLDER.x} y={FOLDER.y + FOLDER.h / 2 + 46} size={30} color={INK} opacity={g(scene.cmds)}>
        Git commands you know
      </Txt>
      {live > 0.01 && (
        <Txt x={FOLDER.x + FOLDER.w / 2 - 48} y={FOLDER.y - FOLDER.h / 2 + 60} size={28} anchor="end" color={RIGHT} opacity={live * (1 - g(scene.cmds))}>
          live
        </Txt>
      )}

      {/* bridge */}
      {bridge > 0.01 && (
        <g>
          <path d={bridgePath} fill="none" stroke="#1c2a52" strokeWidth={30} strokeLinecap="round" pathLength={1} strokeDasharray={`${bridge} 1`} />
          <path d={bridgePath} fill="none" stroke={live > 0 ? GREEN_LIT : BLUE_LIT} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${bridge} 1`} transform="translate(0 -15)" />
          <path d={bridgePath} fill="none" stroke={live > 0 ? GREEN_LIT : BLUE_LIT} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={`${bridge} 1`} transform="translate(0 15)" />
        </g>
      )}
      <Txt x={400} y={TY + 100} size={28} color={live > 0 ? GREEN_LIT : BLUE_LIT} opacity={g(scene.bridgeName)}>
        bridge
      </Txt>

      {/* setup card */}
      {g(scene.setup) > 0.01 && (
        <g opacity={g(scene.setup)} transform={`translate(0 ${(1 - smooth(g(scene.setup))) * -30})`}>
          {g(scene.probe) > 0.01 && (
            <path d={`M560 142Q760 124 ${cellX(41)} ${TY - S / 2 - 20}`} fill="none" stroke={AMBER} strokeWidth={3} strokeDasharray="7 7" pathLength={1} opacity={g(scene.probe)} />
          )}
          {g(scene.probe) > 0.6 && (
            <Txt x={cellX(41) + 20} y={TY - S / 2 - 34} size={26} anchor="start" color={AMBER_LIT} opacity={g(scene.probe)}>
              address
            </Txt>
          )}
          <rect x={350} y={74} width={210} height={150} rx={14} fill="#111a33" stroke={STEEL} strokeWidth={2.5} />
          <text x={455} y={110} fontSize={28} fill={INK} textAnchor="middle" fontWeight={800}>
            setup
          </text>
          {[
            { y: 154, name: 'Git hook', on: g(scene.hook) },
            { y: 200, name: 'by hand', on: g(scene.hand) },
          ].map((r) => (
            <g key={r.name}>
              <rect x={370} y={r.y - 20} width={44} height={24} rx={12} fill={r.on > 0.5 ? RIGHT : '#2b3555'} />
              <circle cx={lerp(382, 402, r.on)} cy={r.y - 8} r={9} fill="#fff" />
              <text x={426} y={r.y} fontSize={23} fill={r.on > 0.5 ? INK : SOFT} fontWeight={600}>
                {r.name}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* the door */}
      <Door id={ID} x={DOOR_X} y={TY} w={104} h={150} opacity={g(scene.door)} scan={t * 0.5} light={g(scene.doorLight)} lightColor={g(scene.doorLight) > 0.1 ? 'green' : 'blue'} />
      <Txt x={DOOR_X} y={TY + 128} size={26} color={SOFT} opacity={g(scene.door) * (1 - g(scene.sameDoor))}>
        dispatch door
      </Txt>
      <Txt x={DOOR_X} y={TY + 128} size={28} color={INK} opacity={g(scene.sameDoor)}>
        same door for every writer
      </Txt>

      {/* the travelling change */}
      {ride > 0 && ride < 2 && (
        <g>
          <FileIcon x={changeX} y={changeY} s={0.85} opacity={1 - asCell} fill="#24345a" color="#e6edf6" />
          <Cell id={ID} x={changeX} y={changeY} size={lerp(60, S, clamp(ride - 1))} label="0044" textSize={lerp(18, 28, clamp(ride - 1)) < 20 ? 20 : lerp(18, 28, clamp(ride - 1))} opacity={asCell} />
        </g>
      )}
      <Txt x={DOOR_X - 70} y={TY - 70} size={26} color={AMBER_LIT} opacity={g(scene.gitChange)}>
        Git change
      </Txt>
      {g(scene.others) > 0 && g(scene.others) < 1 && (
        <g>
          <BrowserIcon x={lerp(640, DOOR_X + 6, smooth(g(scene.others)))} y={lerp(120, TY - 20, smooth(g(scene.others)))} s={lerp(0.9, 0.4, g(scene.others))} opacity={1 - clamp((g(scene.others) - 0.75) * 4)} />
          <GearIcon x={lerp(800, DOOR_X + 6, smooth(clamp(g(scene.others) * 1.2 - 0.2)))} y={lerp(120, TY + 10, smooth(clamp(g(scene.others) * 1.2 - 0.2)))} s={lerp(0.9, 0.4, g(scene.others))} turn={t * 60} opacity={1 - clamp((g(scene.others) - 0.8) * 5)} />
          <Txt x={640} y={76} size={26} color={SOFT} opacity={1 - clamp((g(scene.others) - 0.5) * 3)}>
            browser
          </Txt>
          <Txt x={800} y={76} size={26} color={SOFT} opacity={1 - clamp((g(scene.others) - 0.5) * 3)}>
            worker
          </Txt>
        </g>
      )}

      {/* peers */}
      {g(scene.peers) > 0.01 && (
        <g opacity={g(scene.peers)}>
          {PEERS.map((p, k) => (
            <g key={k}>
              <ScreenIcon x={p.x} y={p.y} s={1.05} color={GREEN_LIT} lit={g(scene.apply) * (0.6 + 0.4 * breath)} />
              <Txt x={p.x} y={p.y + 78} size={26} color={GREEN_LIT}>
                {g(scene.showOff) > 0.5 ? `${p.name} · 0044` : p.name}
              </Txt>
              {g(scene.apply) > 0.01 && <Tick x={p.x} y={p.y - 4} r={14} p={g(scene.apply)} />}
            </g>
          ))}
          <Tag x={1005} y={236} text="example values" opacity={g(scene.showOff)} />
        </g>
      )}
      {receive > 0 && receive < 1 &&
        PEERS.map((p, k) => {
          const u = smooth(clamp(receive * 1.2 - k * 0.15));
          return <Cell key={k} id={ID} x={lerp(cellX(44), p.x, u)} y={lerp(TY, p.y, u)} size={lerp(S, 40, u)} label={u < 0.5 ? '0044' : undefined} textSize={28} opacity={1 - clamp((u - 0.85) * 6)} />;
        })}
      {g(scene.latest) > 0.01 && (
        <g opacity={g(scene.latest)}>
          <rect x={590} y={88} width={210} height={64} rx={12} fill={DARK} stroke={SOFT} strokeWidth={2.5} strokeDasharray="6 5" />
          <Txt x={695} y={130} size={28} color={SOFT}>
            latest branch
          </Txt>
          <Strike x0={606} x1={784} y={120} p={g(scene.latestStrike)} />
        </g>
      )}

      {/* exports to the Git world */}
      {DEST.map((d, k) => {
        const u = dests[k];
        if (u <= 0.01) return null;
        const Icon = k === 0 ? CloudIcon : k === 1 ? ScreenIcon : GearIcon;
        return (
          <g key={k} opacity={u}>
            <Icon x={d.x} y={DEST_Y} s={0.8} color={SOFT} />
            <Txt x={d.x} y={DEST_Y + 66} size={26} color={SOFT}>
              {d.name}
            </Txt>
          </g>
        );
      })}
      {exports.map((u, k) => {
        if (u <= 0) return null;
        const from = { x: FOLDER.x, y: FOLDER.y - FOLDER.h / 2 + 30 };
        const to = { x: DEST[k].x + 46, y: DEST_Y + 20 };
        const uu = smooth(u);
        const x = lerp(from.x, to.x, uu);
        const y = lerp(from.y, to.y, uu) - Math.sin(uu * Math.PI) * 40;
        const k2 = k === 0 && moving > 0 ? 1 : 0;
        if (k2) {
          const mx = lerp(to.x, DEST[1].x + 46, smooth(moving));
          return <Snapshot key={k} x={mx} y={to.y - Math.sin(moving * Math.PI) * 30} dashed={mirror > 0.5} />;
        }
        return <Snapshot key={k} x={x} y={y} dashed={mirror > 0.5 && u >= 1} />;
      })}
      {mirror > 0.01 && (
        <g opacity={mirror}>
          <rect x={44} y={46} width={520} height={136} rx={16} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="8 7" />
          <Txt x={584} y={108} size={28} anchor="start" color={SOFT}>
            mirrors = copies
          </Txt>
        </g>
      )}

      {/* what the stream keeps */}
      {keeps.map((u, k) => {
        if (u <= 0.01) return null;
        const x = [700, 872, 1044][k];
        const y = TY - S / 2 - 72 - smooth(u) * 10;
        const name = ['history', 'evidence', 'convergence'][k];
        return (
          <g key={k} opacity={u}>
            {k === 0 && [0, 1, 2].map((j) => <rect key={j} x={x - 34 + j * 24} y={y - 12} width={20} height={20} rx={4} fill={BLUE} stroke={BLUE_LIT} />)}
            {k === 1 && <Tick x={x} y={y} r={18} p={1} />}
            {k === 2 && (
              <g stroke={AMBER_LIT} strokeWidth={4} strokeLinecap="round" fill="none">
                <path d={`M${x - 26} ${y - 12}L${x - 4} ${y}M${x - 26} ${y + 12}L${x - 4} ${y}`} />
                <circle cx={x + 6} cy={y} r={8} fill={AMBER} stroke="none" />
              </g>
            )}
            <Txt x={x} y={y - 30} size={26} color={INK}>
              {name}
            </Txt>
          </g>
        );
      })}
      <Txt x={872} y={TY + S / 2 + 104} size={30} color={BLUE_LIT} opacity={g(scene.keeps)}>
        the stream keeps the history
      </Txt>

      {/* final words */}
      {words.map((u, k) => {
        if (u <= 0.01) return null;
        const y = 118 + k * 52;
        const name = ['live readers', 'resumable reads', 'replayable history'][k];
        return (
          <g key={k} opacity={u} transform={`translate(${(1 - u) * 20} 0)`}>
            {k === 0 && <Reader id={ID} x={880} y={y - 10} r={13} breath={breath} />}
            {k === 1 && <Flag id={ID} x={873} y={y + 6} h={34} w={26} flutter={t} />}
            {k === 2 && (
              <g transform={`translate(880 ${y - 10}) rotate(${-t * 40})`}>
                <path d="M-12 -6a13 13 0 1 1 0 12" fill="none" stroke={GREEN_LIT} strokeWidth={4} strokeLinecap="round" />
                <path d="M-16 -14l4 9l9 -4" fill="none" stroke={GREEN_LIT} strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
            <Txt x={910} y={y} size={32} anchor="start" weight={800} color={INK}>
              {name}
            </Txt>
          </g>
        );
      })}
    </g>
  );
}

export const vizScene = () => scene;
