// Electric Internals, chapter 5: StreamFS grows a file tree from one metadata tape and a content tape per
// file; a second agent watches, a stale write bounces, and the whole machine steps back into a tower of
// five layers standing on one tape.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BOOK,
  CastDefs,
  Cell,
  Cross,
  DIM,
  ExampleTag,
  Head,
  Lines,
  MONO,
  PROD,
  Playhead,
  Pool,
  READ,
  READ_LIT,
  RIGHT,
  Rail,
  Shine,
  Stamp,
  TAPE,
  TAPE_LIT,
  TROUBLE,
  Txt,
  UI,
  DARK,
  clamp,
  lerp,
  smooth,
  vis,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'electric-internals-5';
const VIOLET = '#a78bfa';

// --- the metadata log (from the plan; content ids are made up) ------------------
const META = [
  { op: 'add', path: '/notes.md', color: RIGHT },
  { op: 'addDir', path: '/docs', color: RIGHT },
  { op: 'add', path: '/docs/spec.md', color: RIGHT },
  { op: 'change', path: '/notes.md', color: BOOK },
  { op: 'change (retry)', path: '/notes.md', color: VIOLET },
];
const MX0 = 150;
const MP = 196;
const MW = 186;
const MCH = 80;
const MTY = 46;
const MTCY = MTY + MCH / 2;
const mX = (i: number) => MX0 + i * MP;

// --- the tree ---------------------------------------------------------------------
const NODES = [
  { name: '/', x: 290, y: 222, dir: true },
  { name: 'notes.md', x: 330, y: 290, dir: false },
  { name: 'docs/', x: 330, y: 358, dir: true },
  { name: 'spec.md', x: 370, y: 426, dir: false },
];
const PARENT = [-1, 0, 0, 2];
const CONTENT = [
  { node: 1, x0: 590, y: 290, id: '/_content/a1f4' },
  { node: 3, x0: 630, y: 426, id: '/_content/c9d2' },
];
const CCH = 44;
const CP = 60;
const CW = 52;

// --- agents -----------------------------------------------------------------------
const AX = 95;
const AY = 300;
const BX = 1168;
const BY = 250;
const CXa = 95;
const CYa = 470;

// --- the tower --------------------------------------------------------------------
const TW_W = 660;
const SLAB_H = 80;
const SLAB_GAP = 16;
const slabY = (i: number) => 462 - i * (SLAB_H + SLAB_GAP);
const SLABS = [
  { name: '', said: '', sub: '', color: TAPE },
  { name: 'Durable Proxy', said: 'the proxy', sub: 'pipes endpoints onto it', color: '#56657e' },
  { name: 'Durable State', said: 'the state protocol', sub: 'types its cells', color: '#4d78b0' },
  { name: 'StreamDB', said: 'the database', sub: 'folds and queries them', color: '#4c8a68' },
  { name: 'StreamFS', said: 'the filesystem', sub: 'grows trees out of them', color: '#7460b0' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = <T,>(name: string, v: T) => tl.channel<T>(name, v);
  const up = (name: string, at: number, dur = 0.5, e = ease.enter) => {
    const c = ch(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = ch('life', 0);
  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // Line 0: agents, a workspace, built from streams.
  const agents = up('agents', 0, 0.6);
  const needW = up('needW', voice.on(0, 'files'), 0.4);
  const folder = up('folder', voice.on(0, 'workspace'), 0.7);
  const fsName = up('fsName', voice.on(0, 'stream'), 0.4);
  const strips = up('strips', voice.on(0, 'nothing'), 1.2, ease.move);
  const builtW = up('builtW', voice.on(0, 'streams'), 0.4);
  const l0Out = up('l0Out', voice.end(0) + 0.3, 0.5, ease.move);

  // Line 1: the two kinds of tape.
  const metaW = up('metaW', voice.on(1, 'metadata'), 0.5);
  const contW = up('contW', voice.on(1, 'content'), 0.5);
  const l1Out = up('l1Out', voice.end(1) + 0.3, 0.5, ease.move);

  // Line 2: create a file; both tapes move; fold into the tree.
  const aPulse = ch('aPulse', 0);
  const pulseA = (at: number) => {
    tl.tween(aPulse, 1, { at, dur: 0.25, ease: ease.enter });
    tl.tween(aPulse, 0, { at: at + 0.35, dur: 0.7, ease: ease.move });
  };
  pulseA(voice.on(2, 'create'));
  const bytes1 = ch('bytes1', 0);
  tl.tween(bytes1, 4, { at: voice.on(2, 'bytes'), dur: 1.6, ease: ease.linear });
  const id1 = up('id1', voice.on(2, 'content'), 0.4);
  const meta = ch('meta', 0);
  tl.tween(meta, 1, { at: voice.on(2, 'metadata'), dur: 0.5, ease: ease.enter });
  tl.tween(meta, 2, { at: voice.on(2, 'announces'), dur: 0.5, ease: ease.enter });
  tl.tween(meta, 3, { at: voice.on(2, 'path'), dur: 0.5, ease: ease.enter });
  const bytes2 = ch('bytes2', 0);
  tl.tween(bytes2, 3, { at: voice.on(2, 'path'), dur: 1.0, ease: ease.linear });
  const id2 = up('id2', voice.on(2, 'path'), 0.4);
  const fold = ch('fold', 0);
  const ph = ch('ph', 0);
  const phOn = ch('phOn', 0);
  tl.tween(phOn, 1, { at: voice.on(2, 'fold'), dur: 0.3, ease: ease.enter });
  tl.tween(ph, 2, { at: voice.on(2, 'fold') + 0.2, dur: 2.0, ease: ease.linear });
  tl.tween(fold, 4, { at: voice.on(2, 'fold') + 0.15, dur: 2.4, ease: ease.linear });
  tl.tween(phOn, 0, { at: voice.end(2) + 0.2, dur: 0.4, ease: ease.move });
  const treeW = up('treeW', voice.on(2, 'directory'), 0.4);
  const l2Out = up('l2Out', voice.end(2) + 0.3, 0.5, ease.move);

  // Line 3: agent B watches.
  const bWatch = up('bWatch', voice.on(3, 'subscribes'), 0.7, ease.draw);
  const kAdd = up('kAdd', voice.on(3, 'add'), 0.3);
  const kChange = up('kChange', voice.on(3, 'change'), 0.3);
  const kUnlink = up('kUnlink', voice.on(3, 'unlink'), 0.3);
  tl.tween(meta, 4, { at: voice.on(3, 'change'), dur: 0.5, ease: ease.enter });
  pulseA(voice.on(3, 'change') - 0.3);
  tl.tween(bytes1, 5, { at: voice.on(3, 'change') - 0.2, dur: 0.4, ease: ease.enter });
  const bFlash = ch('bFlash', 0);
  const flashB = (at: number) => {
    tl.tween(bFlash, 1, { at, dur: 0.2, ease: ease.enter });
    tl.tween(bFlash, 0, { at: at + 0.3, dur: 0.6, ease: ease.move });
  };
  flashB(voice.on(3, 'add') - 0.05);
  flashB(voice.on(3, 'change') + 0.3);
  flashB(voice.on(3, 'unlink'));
  const l3Out = up('l3Out', voice.end(3) + 0.3, 0.5, ease.move);

  // Line 4: two writers, a stale write, re-read and retry.
  const cOn = up('cOn', voice.on(4, 'two'), 0.5);
  const reach = up('reach', voice.on(4, 'writers'), 0.6, ease.draw);
  const twoW = up('twoW', voice.on(4, 'two'), 0.4);
  const twoOut = up('twoOut', voice.on(4, 'stale') - 0.3, 0.3, ease.move);
  const cardOut = ch('cardOut', 0);
  tl.tween(cardOut, 0.62, { at: voice.on(4, 'filesystem'), dur: voice.on(4, 'stale') - voice.on(4, 'filesystem'), ease: ease.move });
  const stale = up('stale', voice.on(4, 'stale'), 0.4, ease.pop);
  const bounce = up('bounce', voice.on(4, 'rejects'), 0.8, ease.enter);
  const pfe = up('pfe', voice.on(4, 'precondition'), 0.45, ease.pop);
  const reread = up('reread', voice.on(4, 're-reads'), 0.5, ease.draw);
  const retry = ch('retry', 0);
  tl.tween(retry, 1, { at: voice.on(4, 'retries'), dur: 1.0, ease: ease.move });
  tl.tween(meta, 5, { at: voice.on(4, 'retries') + 0.95, dur: 0.45, ease: ease.enter });
  const consistent = ch('consistent', 0);
  tl.tween(consistent, 1, { at: voice.on(4, 'tape'), dur: 0.3, ease: ease.enter });
  tl.tween(consistent, 0, { at: voice.end(4) + 0.2, dur: 0.6, ease: ease.move });
  const l4Out = up('l4Out', voice.end(4) + 0.3, 0.5, ease.move);

  // Line 5: B replays the same tape into the same tree.
  const disk = up('disk', voice.on(5, 'polling') - 0.2, 0.4);
  const diskX = up('diskX', voice.on(5, 'disk'), 0.4);
  const diskOut = up('diskOut', voice.on(5, 'replays'), 0.4, ease.move);
  const ph2On = ch('ph2On', 0);
  tl.tween(ph2On, 1, { at: voice.on(5, 'replays'), dur: 0.3, ease: ease.enter });
  const ph2 = ch('ph2', 0);
  tl.tween(ph2, 4, { at: voice.on(5, 'replays') + 0.1, dur: 1.2, ease: ease.linear });
  const bTree = up('bTree', voice.on(5, 'holds'), 0.6);
  const lands = ch('lands', 0);
  tl.tween(lands, 1, { at: voice.on(5, 'sees'), dur: 2.0, ease: ease.linear });
  const ecW = up('ecW', voice.on(5, 'shortly'), 0.4);
  const l5Out = up('l5Out', voice.end(5) + 0.3, 0.5, ease.move);
  tl.tween(ph2On, 0, { at: voice.end(5) + 0.3, dur: 0.4, ease: ease.move });

  // Line 6: step back.
  tl.tween(cam, { x: 640, y: 300, k: 0.92 }, { at: voice.on(6, 'step'), dur: 1.6, ease: ease.move });
  const wholeW = up('wholeW', voice.on(6, 'whole'), 0.5);

  // Line 7: the tower, one slab per sentence.
  const machineOut = up('machineOut', voice.at(7), 0.8, ease.move);
  const slabAt = [voice.on(7, 'durable'), voice.on(7, 'proxy'), voice.on(7, 'state'), voice.on(7, 'database'), voice.on(7, 'filesystem')];
  const slabs = slabAt.map((at, i) => up(`slab${i}`, at - 0.05, 0.7, ease.move));
  const subOut = up('subOut', voice.end(7) + 0.3, 0.5, ease.move);

  // Line 8: the four light up; a band of readers and writers runs through them.
  const litAt = [voice.on(8, 'durable'), voice.on(8, 'durable#2'), voice.on(8, 'stream'), voice.on(8, 'stream#2')];
  const lits = litAt.map((at, i) => up(`lit${i}`, at, 0.4));
  const fourW = up('fourW', voice.on(8, 'four'), 0.5);
  const slide = up('slide', voice.at(8), 1.0, ease.move);
  const band = up('band', voice.on(8, 'readers'), 0.8, ease.draw);
  const l8Out = up('l8Out', voice.at(9) + 0.1, 0.5, ease.move);

  // Line 9: get the tape right.
  const getW = up('getW', voice.on(9, 'get'), 0.5);
  const tapeGlow = up('tapeGlow', voice.on(9, 'tape'), 0.6);
  const restW = up('restW', voice.on(9, 'rest'), 0.5);

  return {
    tl, cam, life, agents, needW, folder, fsName, strips, builtW, l0Out, metaW, contW, l1Out, aPulse, bytes1, id1, meta,
    bytes2, id2, fold, ph, phOn, treeW, l2Out, bWatch, kAdd, kChange, kUnlink, bFlash, l3Out, cOn, reach, twoW, twoOut, cardOut,
    stale, bounce, pfe, reread, retry, consistent, l4Out, disk, diskX, diskOut, ph2On, ph2, bTree, lands, ecW, l5Out,
    wholeW, machineOut, slabs, subOut, lits, fourW, slide, band, l8Out, getW, tapeGlow, restW,
  };
}
const scene = buildScene();

function Agent({ x, y, color, name, glow = 0, opacity = 1, labelRight = false }: { x: number; y: number; color: string; name: string; glow?: number; opacity?: number; labelRight?: boolean }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <circle cx={x} cy={y} r={80} fill={`url(#${ID}-glow)`} opacity={glow} />}
      <line x1={x} y1={y - 48} x2={x} y2={y - 62} stroke={color} strokeWidth={4} />
      <circle cx={x} cy={y - 66} r={6} fill={color} />
      <rect x={x - 52} y={y - 46} width={104} height={88} rx={22} fill={color} />
      <rect x={x - 52} y={y - 46} width={104} height={88} rx={22} fill={`url(#${ID}-shade)`} />
      <rect x={x - 38} y={y - 28} width={76} height={40} rx={12} fill={DARK} opacity={0.85} />
      <circle cx={x - 16} cy={y - 8} r={6} fill={color} />
      <circle cx={x + 16} cy={y - 8} r={6} fill={color} />
      <Txt x={labelRight ? x + 66 : x} y={labelRight ? y + 8 : y + 76} size={24} anchor={labelRight ? 'start' : 'middle'} color={color}>
        {name}
      </Txt>
    </g>
  );
}

function FileIcon({ x, y, dir }: { x: number; y: number; dir: boolean }) {
  return dir ? (
    <path d={`M${x} ${y - 10}h9l4 4h13v18h-26z`} fill={TAPE_LIT} opacity={0.85} />
  ) : (
    <path d={`M${x + 2} ${y - 12}h14l7 7v19h-21z`} fill="#e8eef8" opacity={0.85} />
  );
}

/** One slab of the tower, drawn as a block with a lit top face. */
function Slab({ i, p, lit, glow, x0: TW_X0 }: { i: number; p: number; lit: number; glow: number; x0: number }) {
  if (p <= 0.01) return null;
  const sl = SLABS[i];
  const y = slabY(i) - (1 - smooth(p)) * 60;
  const dx = 26;
  const dy = 16;
  const x0 = TW_X0;
  const x1 = TW_X0 + TW_W;
  return (
    <g opacity={clamp(p * 2)}>
      {glow > 0.01 && <ellipse cx={(x0 + x1) / 2} cy={y + SLAB_H / 2} rx={TW_W * 0.62} ry={70} fill={`url(#${ID}-glow)`} opacity={glow} />}
      <path d={`M${x0} ${y}L${x0 + dx} ${y - dy}H${x1 + dx}L${x1} ${y}Z`} fill={sl.color} />
      <path d={`M${x0} ${y}L${x0 + dx} ${y - dy}H${x1 + dx}L${x1} ${y}Z`} fill="#fff" opacity={0.28 + 0.15 * lit} />
      <path d={`M${x1} ${y}L${x1 + dx} ${y - dy}V${y + SLAB_H - dy}L${x1} ${y + SLAB_H}Z`} fill={sl.color} />
      <path d={`M${x1} ${y}L${x1 + dx} ${y - dy}V${y + SLAB_H - dy}L${x1} ${y + SLAB_H}Z`} fill="#000" opacity={0.35} />
      <rect x={x0} y={y} width={TW_W} height={SLAB_H} fill={sl.color} />
      <rect x={x0} y={y} width={TW_W} height={SLAB_H} fill={`url(#${ID}-shade)`} />
      {lit > 0.01 && <rect x={x0} y={y} width={TW_W} height={SLAB_H} fill="#fff" opacity={0.16 * lit} />}
      <rect x={x0} y={y} width={TW_W} height={SLAB_H} fill="none" stroke="#fff" strokeOpacity={0.25 + 0.5 * lit} strokeWidth={1.5} />
      {i === 0 &&
        Array.from({ length: 10 }, (_, k) => (
          <rect key={k} x={x0 + 12 + k * 64.6} y={y + 12} width={56} height={SLAB_H - 24} rx={7} fill="#7ea4cc" opacity={0.45} stroke="#cfe3ff" strokeOpacity={0.5} />
        ))}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const T = s.get(S.life) * voice.duration;
  const pulse = 0.5 + 0.5 * Math.sin(T * 2.6);
  const agents = s.get(S.agents);
  const strips = s.get(S.strips);
  const meta = s.get(S.meta);
  const fold = s.get(S.fold);
  const machineOut = s.get(S.machineOut);
  const cOn = s.get(S.cOn);
  const bTree = s.get(S.bTree);
  const lands = s.get(S.lands);

  // metadata tape extent
  const mEnd = meta > 0 ? mX(Math.ceil(meta - 0.001) - 1) + MW * clamp(meta - Math.ceil(meta - 0.001) + 1) : MX0;
  const mRailX1 = lerp(lerp(640, 1130, smooth(strips)), Math.max(1130, mEnd + 22), clamp(meta));

  // The flash on notes.md when the last change lands (line 5), and B's copy a beat later.
  const landMain = Math.sin(Math.PI * clamp(lands * 3));
  const landB = Math.sin(Math.PI * clamp(lands * 3 - 0.9));

  // C's write: up the left, along above the tree, to the next free slot on the metadata tape.
  const slot4x = mX(4) + MW / 2;
  const cardPath = (u: number) => {
    const pts: [number, number][] = [
      [CXa + 60, CYa - 10],
      [210, CYa - 10],
      [210, 176],
      [slot4x, 176],
      [slot4x, MTY + MCH + 18],
    ];
    const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const total = lens.reduce((a, b) => a + b, 0);
    let d = clamp(u) * total;
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i]) return { x: lerp(pts[i][0], pts[i + 1][0], d / lens[i]), y: lerp(pts[i][1], pts[i + 1][1], d / lens[i]) };
      d -= lens[i];
    }
    return { x: pts[4][0], y: pts[4][1] };
  };
  const cardOut = s.get(S.cardOut);
  const bounce = s.get(S.bounce);
  const retry = s.get(S.retry);
  let card = { x: 0, y: 0, o: 0, fresh: false };
  if (retry > 0.01) {
    const p = cardPath(lerp(0, 1, retry));
    card = { x: p.x, y: p.y, o: retry < 0.95 ? 1 : (1 - retry) * 20, fresh: true };
  } else if (cardOut > 0.01) {
    const p = cardPath(cardOut / 0.62 * 0.98);
    card = { x: p.x, y: p.y + bounce * 70, o: 1 - clamp(bounce * 1.3 - 0.3), fresh: false };
  }

  const ph2 = s.get(S.ph2);
  const TW_X0 = lerp(300, 540, s.get(S.slide));

  return (
    <g>
      <CastDefs id={ID} />
      <Camera {...s.get(S.cam)}>
        <g opacity={1 - machineOut}>
          <Pool id={ID} x={640} y={300} rx={700} ry={330} />

          {/* line 0: the shared folder */}
          {s.get(S.folder) > 0.01 && (
            <g opacity={vis(s.get(S.folder), strips)}>
              <path d="M250 150h190l26 30h564v350h-780z" fill="#0d1726" stroke={TAPE_LIT} strokeWidth={4} strokeLinejoin="round" />
              <Txt x={640} y={380} size={36} color={TAPE_LIT}>
                shared files
              </Txt>
              <Txt x={345} y={175} size={28} weight={800} opacity={s.get(S.fsName)} halo={false}>
                StreamFS
              </Txt>
            </g>
          )}
          <Txt x={640} y={100} size={34} opacity={vis(s.get(S.needW), strips)}>
            agents need files
          </Txt>
          <Txt x={640} y={560} size={30} color={TAPE_LIT} opacity={vis(s.get(S.builtW), s.get(S.l0Out))}>
            built only from streams
          </Txt>

          {/* the metadata tape */}
          {strips > 0.01 && (
            <g>
              <Rail x0={lerp(640, MX0 - 14, smooth(strips))} x1={mRailX1} y={MTCY} h={lerp(6, MCH + 24, smooth(strips))} stroke={s.get(S.consistent) > 0.01 ? '#e8eef8' : TAPE} />
              {META.map((m, i) => {
                const a = clamp(meta - i);
                if (a <= 0.01) return null;
                const lit = Math.max(s.get(S.phOn) * clamp(1 - Math.abs(s.get(S.ph) - i)), s.get(S.ph2On) * clamp(1 - Math.abs(ph2 - i)), i === 4 ? landMain : 0);
                return (
                  <Cell key={i} id={ID} x={mX(i)} y={MTY - (1 - smooth(a)) * 50} w={MW} h={MCH} marks={false} lit={lit} litColor={READ_LIT} opacity={clamp(a * 2)}>
                    <text fontSize={22} fontWeight={800} fontFamily={UI} fill={m.color}>
                      <tspan x={14} y={30}>
                        {m.op}
                      </tspan>
                      <tspan x={14} y={60} fontFamily={MONO} fontWeight={700} fill="#e8eef8">
                        {m.path}
                      </tspan>
                    </text>
                  </Cell>
                );
              })}
              <Shine id={ID} x0={MX0 - 14} x1={mRailX1} y={MTCY} h={MCH + 14} phase={T / 7} opacity={clamp(strips)} />
              <Head id={ID} x={mRailX1 - 16} y={MTCY} h={MCH} pulse={pulse} opacity={clamp(strips)} />
              <Playhead x={lerp(mX(0), mX(4), s.get(S.ph) / 4)} y={MTY} w={MW} h={MCH} opacity={s.get(S.phOn)} />
              <Playhead x={lerp(mX(0), mX(4), ph2 / 4)} y={MTY} w={MW} h={MCH} opacity={s.get(S.ph2On)} />
            </g>
          )}
          <Txt x={MX0} y={MTY + MCH + 44} size={24} anchor="start" color={TAPE_LIT} opacity={vis(s.get(S.metaW), s.get(S.l1Out))}>
            metadata tape: one, every file event
          </Txt>
          <Txt x={MX0} y={MTY + MCH + 44} size={22} anchor="start" color={TAPE_LIT} opacity={s.get(S.l1Out) * (1 - s.get(S.cOn))} mono>
            /_metadata
          </Txt>

          {/* the content tapes */}
          {CONTENT.map((c, k) => {
            const n = k === 0 ? s.get(S.bytes1) : s.get(S.bytes2);
            const o = smooth(strips);
            if (o <= 0.01) return null;
            const end = c.x0 + Math.max(0.6, n) * CP;
            return (
              <g key={k} opacity={o}>
                <Rail x0={c.x0 - 10} x1={end + 14} y={c.y} h={CCH + 18} />
                {Array.from({ length: Math.ceil(n) }, (_, i) => {
                  const a = clamp(n - i);
                  return <Cell key={i} id={ID} x={c.x0 + i * CP} y={c.y - CCH / 2 - (1 - smooth(a)) * 40} w={CW} h={CCH} seed={i + k * 7} opacity={clamp(a * 2)} />;
                })}
                <Head id={ID} x={end + 4} y={c.y} h={CCH} pulse={pulse} />
                <Txt x={c.x0 + 120} y={c.y + 54} size={22} mono color={TAPE_LIT} opacity={k === 0 ? s.get(S.id1) : s.get(S.id2)}>
                  {c.id}
                </Txt>
              </g>
            );
          })}
          <Txt x={760} y={366} size={24} color={TAPE_LIT} opacity={vis(s.get(S.contW), s.get(S.l1Out))}>
            content tapes: one per file, the bytes
          </Txt>
          <ExampleTag x={760} y={512} text="example ids" opacity={s.get(S.id1)} />

          {/* the tree, grown by the fold */}
          {NODES.map((n, i) => {
            const a = clamp(fold - i);
            if (a <= 0.01) return null;
            const p = PARENT[i];
            const flash = i === 1 ? Math.max(landMain, s.get(S.reach) * (1 - s.get(S.l4Out)) * 0.5) : 0;
            return (
              <g key={i} opacity={clamp(a * 2)}>
                {p >= 0 && (
                  <path d={`M${NODES[p].x + 12} ${NODES[p].y + 10}V${n.y - 6}H${n.x - 6}`} fill="none" stroke={TAPE_LIT} strokeWidth={2.5} opacity={0.7} />
                )}
                {flash > 0.01 && <rect x={n.x - 10} y={n.y - 24} width={190} height={40} rx={10} fill={BOOK} opacity={0.3 * flash} />}
                <FileIcon x={n.x} y={n.y - 4} dir={n.dir} />
                <Txt x={n.x + 34} y={n.y + 6} size={30} anchor="start" weight={700}>
                  {n.name}
                </Txt>
                {(i === 1 || i === 3) && <line x1={n.x + 34 + n.name.length * 16} y1={n.y - 4} x2={CONTENT[i === 1 ? 0 : 1].x0 - 14} y2={n.y - 4} stroke={TAPE_LIT} strokeWidth={2} strokeDasharray="3 6" opacity={0.6} />}
              </g>
            );
          })}
          <Txt x={150} y={560} size={26} color={TAPE_LIT} anchor="start" opacity={vis(s.get(S.treeW), s.get(S.l2Out))}>
            fold the metadata → the tree
          </Txt>

          {/* agent B watching */}
          {s.get(S.bWatch) > 0.01 && (
            <g opacity={1}>
              <path
                d={`M${BX} ${BY - 70}C${BX} ${MTY + MCH + 40} ${mX(4) + MW - 20} ${MTY + MCH + 50} ${mX(4) + MW - 30} ${MTY + MCH + 14}`}
                fill="none"
                stroke={READ_LIT}
                strokeWidth={4}
                strokeDasharray="4 8"
                pathLength={1}
                style={{ strokeDasharray: `${s.get(S.bWatch)} 1` }}
              />
              <Txt x={BX - 70} y={BY - 84} size={26} anchor="end" color={READ_LIT} opacity={s.get(S.bWatch) * (1 - s.get(S.l3Out))}>
                watch
              </Txt>
            </g>
          )}
          {s.get(S.kAdd) > 0.01 && (
            <g opacity={1 - s.get(S.l3Out)}>
              {[s.get(S.kAdd), s.get(S.kChange), s.get(S.kUnlink)].map((p, i) => (
                <rect key={i} x={BX - 62} y={BY + 120 + i * 44 - 18} width={124} height={36} rx={10} fill={[RIGHT, BOOK, TROUBLE][i]} opacity={clamp(p * 2)} />
              ))}
              <text fontSize={24} fontWeight={800} fontFamily={UI} textAnchor="middle" fill={DARK}>
                {['add', 'change', 'unlink'].map((w, i) => (
                  <tspan key={w} x={BX} y={BY + 128 + i * 44} fillOpacity={clamp([s.get(S.kAdd), s.get(S.kChange), s.get(S.kUnlink)][i] * 2)}>
                    {w}
                  </tspan>
                ))}
              </text>
            </g>
          )}

          {/* line 4: two writers */}
          {s.get(S.reach) > 0.01 && (
            <g opacity={1 - s.get(S.l4Out)}>
              <path d={`M${AX + 56} ${AY - 6}Q${250} ${290} ${NODES[1].x - 12} ${NODES[1].y - 4}`} fill="none" stroke={PROD} strokeWidth={3.5} strokeDasharray="4 7" pathLength={1} style={{ strokeDasharray: `${s.get(S.reach)} 1` }} />
              <path d={`M${CXa + 56} ${CYa - 20}Q${250} ${380} ${NODES[1].x - 12} ${NODES[1].y + 4}`} fill="none" stroke={VIOLET} strokeWidth={3.5} strokeDasharray="4 7" pathLength={1} style={{ strokeDasharray: `${s.get(S.reach)} 1` }} />
              <Txt x={700} y={215} size={28} opacity={vis(s.get(S.twoW), s.get(S.twoOut))}>
                two writers, one file
              </Txt>
            </g>
          )}
          {card.o > 0.01 && (
            <g opacity={card.o} transform={`rotate(${bounce * (1 - retry) * 14},${card.x},${card.y})`}>
              <rect x={card.x - 70} y={card.y - 20} width={140} height={40} rx={10} fill="#191630" stroke={card.fresh ? RIGHT : VIOLET} strokeWidth={3} />
              <text x={card.x} y={card.y + 8} fontSize={21} fontWeight={700} fontFamily={UI} textAnchor="middle" fill="#e8eef8">
                {card.fresh ? 'fresh copy' : 'old copy'}
              </text>
            </g>
          )}
          <g opacity={1 - s.get(S.l4Out)}>
            <Stamp x={700} y={192} text="stale write: rejected" p={s.get(S.stale)} size={24} rotate={-3} />
            <Txt x={700} y={238} size={24} mono color={TROUBLE} opacity={s.get(S.pfe)}>
              PreconditionFailedError
            </Txt>
            {s.get(S.reread) > 0.01 && (
              <path d={`M${NODES[1].x - 12} ${NODES[1].y + 12}Q${200} ${400} ${CXa + 40} ${CYa - 50}`} fill="none" stroke={RIGHT} strokeWidth={3.5} pathLength={1} style={{ strokeDasharray: `${s.get(S.reread)} 1` }} />
            )}
            <Txt x={CXa + 66} y={CYa + 44} size={24} anchor="start" color={RIGHT} opacity={s.get(S.reread)}>
              re-read, then retry
            </Txt>
          </g>

          {/* line 5: not polling; same tape; same tree */}
          {s.get(S.disk) > 0.01 && (
            <g opacity={vis(s.get(S.disk), s.get(S.diskOut))}>
              <ellipse cx={BX} cy={BY + 120} rx={44} ry={14} fill="#1a2433" stroke="#9aa6b8" strokeWidth={3} />
              <path d={`M${BX - 44} ${BY + 120}v40a44 14 0 0 0 88 0v-40`} fill="#1a2433" stroke="#9aa6b8" strokeWidth={3} />
              <path d={`M${BX + 60} ${BY + 110}a28 28 0 1 1 -10 -22`} fill="none" stroke="#9aa6b8" strokeWidth={3} />
              <Cross x={BX} y={BY + 138} r={40} p={s.get(S.diskX)} />
              <Txt x={BX} y={BY + 210} size={26} color={TROUBLE} opacity={s.get(S.diskX)}>
                not polling
              </Txt>
            </g>
          )}
          {bTree > 0.01 && (
            <g opacity={bTree * (1 - s.get(S.l5Out) * 0)}>
              <rect x={968} y={BY + 84} width={254} height={176} rx={14} fill="#0c1420" stroke={READ_LIT} strokeWidth={2.5} />
              {landB > 0.01 && <rect x={984} y={BY + 140} width={210} height={34} rx={8} fill={BOOK} opacity={0.35 * landB} />}
              <text fontSize={24} fontWeight={700} fontFamily={UI} fill="#e8eef8">
                <tspan x={990} y={BY + 122} fill={READ_LIT}>
                  same tree
                </tspan>
                <tspan x={1000} y={BY + 165}>
                  / notes.md
                </tspan>
                <tspan x={1000} y={BY + 200}>
                  / docs/
                </tspan>
                <tspan x={1030} y={BY + 235}>
                  spec.md
                </tspan>
              </text>
            </g>
          )}
          <Txt x={BX - 70} y={BY - 84} size={26} anchor="end" color={READ_LIT} opacity={vis(s.get(S.ph2On), s.get(S.l5Out)) * (1 - s.get(S.ecW))}>
            same tape
          </Txt>
          <Txt x={BX - 70} y={BY - 84} size={26} anchor="end" color={READ_LIT} opacity={vis(s.get(S.ecW), s.get(S.l5Out))}>
            eventually consistent
          </Txt>

          {/* the agents */}
          <Agent x={AX} y={AY} color={PROD} name="agent A" glow={s.get(S.aPulse)} opacity={agents} />
          <Agent x={BX} y={BY} color={READ} name="agent B" glow={s.get(S.bFlash)} opacity={agents} />
          <Agent x={CXa} y={CYa} color={VIOLET} name="agent C" opacity={cOn} labelRight />
        </g>
      </Camera>

      <Txt x={640} y={96} size={40} weight={700} opacity={vis(s.get(S.wholeW), machineOut)}>
        the whole machine
      </Txt>

      {/* the tower */}
      {S.slabs.map((c, i) => (
        <Slab key={i} i={i} x0={TW_X0} p={s.get(c)} lit={i === 0 ? 0.4 * s.get(S.tapeGlow) : s.get(S.lits[i - 1])} glow={i === 0 ? s.get(S.tapeGlow) : 0} />
      ))}
      {/* names and what each does */}
      {S.slabs.map((c, i) => {
        if (i === 0) return null;
        const p = s.get(c);
        if (p <= 0.01) return null;
        const y = slabY(i) - (1 - smooth(p)) * 60 + SLAB_H / 2 + 11;
        return (
          <g key={i} opacity={clamp(p * 2)}>
            <Txt x={TW_X0 + 22} y={y} size={32} anchor="start" weight={800} halo={false}>
              {s.get(S.lits[i - 1]) > 0.5 ? SLABS[i].name : SLABS[i].said}
            </Txt>
            <Txt x={TW_X0 + TW_W - 20} y={y - 1} size={22} anchor="end" color="#dbe5f3" opacity={1 - s.get(S.subOut)} halo={false}>
              {SLABS[i].sub}
            </Txt>
          </g>
        );
      })}
      <Txt x={TW_X0 - 24} y={slabY(0) + SLAB_H / 2 + 10} size={28} anchor="end" color={TAPE_LIT} opacity={s.get(S.slabs[0])}>
        durable tape
      </Txt>
      {/* readers and writers: threads through every layer */}
      {s.get(S.band) > 0.01 &&
        [0, 1, 2].map((k) => {
          const x = TW_X0 + 350 + k * 125;
          const top = slabY(4) - 30;
          const bot = slabY(0) + SLAB_H / 2;
          const y1 = lerp(bot, top, s.get(S.band));
          const dot = (T * 0.35 + k * 0.37) % 1;
          return (
            <g key={k}>
              <line x1={x} y1={bot} x2={x} y2={y1} stroke="#ffe7b0" strokeWidth={5} strokeLinecap="round" opacity={0.75} />
              <circle cx={x} cy={lerp(bot, top, k % 2 ? dot : 1 - dot)} r={8} fill="#ffe7b0" opacity={s.get(S.band) >= 0.99 ? 1 : 0} />
            </g>
          );
        })}
      <g opacity={1 - s.get(S.l8Out)}>
        <Lines x={60} y={250} lines={['four blocks,', 'one primitive']} size={42} anchor="start" weight={800} opacity={s.get(S.fourW)} />
        <Lines x={60} y={400} lines={['readers and writers', 'of the tape']} size={30} anchor="start" color="#ffe7b0" opacity={s.get(S.band)} />
      </g>
      <Lines x={60} y={250} lines={['get the', 'tape right']} size={64} anchor="start" weight={800} opacity={s.get(S.getW)} />
      <Txt x={60} y={420} size={32} anchor="start" color={DIM} opacity={s.get(S.restW)}>
        the rest is composition
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
