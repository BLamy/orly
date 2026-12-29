// Effect, chapter 3: R is what a program needs; a key is a shaped hole on a typed map, yielding it puts Database in R,
// a live plug fills the socket and R drains to never, a test map swaps in without touching the program, a reference
// brings its own default, and dozens of maps wired by hand give way to one Layer.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  AMBER,
  AMBER_TXT,
  Backdrop,
  Board,
  CastDefs,
  Cues,
  DIM,
  ERR,
  ERR_TXT,
  INK,
  Label,
  LayerBlock,
  MONO,
  NEVER,
  OK,
  OK_TXT,
  REQ,
  REQ_TXT,
  TypeStrip,
  boardH,
  boardSocket,
  clamp,
  fillOf,
  lerp,
  mix,
  mw,
  pulse,
  slotPoint,
  slotW,
  smooth,
} from './cast';
import type { BoardRow, SlotSpec } from './cast';

const voice = voiceTrack(recording);
const ID = 'effect-good-parts-2-3';

const MID = { x: 640, y: 290, k: 1.45 };
const TOP = { x: 640, y: 84, k: 0.8 };
const BW = 720;
const B1 = { x: 640, y: 262 };
const B2 = { x: 870, y: 290 };
const CARD = { x: 252, y: 290, w: 424, h: 170 };
const CODE = ['Effect.gen(function* () {', 'const db = yield* Database', '})'];
const CODE_FS = 24;
const TOKEN_X = CARD.x - CARD.w / 2 + 24 + mw('const db = yield* ', CODE_FS) + mw('Database', CODE_FS) / 2;
const TOKEN_Y = CARD.y;
const W_GEN = 64;
const W_NEVER = slotW('never', 28);
const W_DB = slotW('Database', 28);

// dozens of maps (line 7): three rows of small boards; the middle row holds the three named ones
const PROG = { x: 852, y: 520, w: 600, s0: -26 };
const MINI_W = 130;
const MINI_H = 80;
const NAMED = [
  { name: 'repository', x: 300, y: 335 },
  { name: 'client', x: 640, y: 335 },
  { name: 'config', x: 980, y: 335 },
];
const MINIS = (() => {
  const out: { x: number; y: number; d: number }[] = [];
  for (const y of [200, 470])
    for (let c = 0; c < 7; c++) {
      const x = 130 + c * 170;
      out.push({ x, y, d: Math.hypot(x - 640, y - 335) });
    }
  out.push({ x: 108, y: 335, d: 532 }, { x: 1172, y: 335, d: 532 });
  return out;
})();
const TANGLE = Array.from({ length: 14 }, (_, i) => {
  const a = MINIS[(i * 5) % MINIS.length];
  const b = MINIS[(i * 11 + 3) % MINIS.length];
  const mx = (a.x + b.x) / 2 + Math.sin(i * 2.7) * 160;
  const my = (a.y + b.y) / 2 + Math.cos(i * 1.9) * 120;
  return `M ${a.x.toFixed(0)} ${a.y.toFixed(0)} Q ${mx.toFixed(0)} ${my.toFixed(0)} ${b.x.toFixed(0)} ${b.y.toFixed(0)}`;
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cue = new Cues(tl);
  const life = cue.ch('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: R, the third slot
  cue.in('strip', 0, 0.5);
  cue.in('ends', voice.on(0, 'how a program'), 0.7);
  cue.in('rBig', voice.on(0, 'what it needs'), 0.9, ease.move);
  cue.in('rLbl', voice.on(0, 'what it needs') + 0.3, 0.6);
  const wait = voice.on(0, 'before');
  cue.in('prog', wait, 0.7, ease.move);
  cue.in('s1', wait + 0.4, 0.5, ease.pop);
  cue.in('s2', wait + 0.8, 0.5, ease.pop);
  cue.in('s3', wait + 1.2, 0.5, ease.pop);
  cue.to('gather', 1, voice.on(0, 'set of requirements'), 0.9, ease.draw);
  cue.to('glow', 1, voice.on(0, 'lives'), 0.5);
  cue.to('glow', 0, voice.end(0) + 0.6, 0.6);

  // line 1: a key, a shaped hole
  const L1 = voice.at(1);
  cue.out('ends', L1, 0.5);
  cue.out('rLbl', L1, 0.5);
  cue.out('prog', L1, 0.5);
  cue.move('up', 1, L1, 1.2);
  cue.to('rBig', 0, L1, 1.2, ease.move);
  cue.in('toNever', L1, 1.0, ease.move);
  cue.in('board', voice.on(1, 'service starts'), 0.8, ease.move);
  cue.to('keyDrop', 1, voice.on(1, 'key') - 0.1, 0.7, ease.pop);
  cue.in('sub', voice.on(1, 'identifier'), 0.6);
  cue.in('iface', voice.on(1, 'one query'), 0.7, ease.move);
  cue.in('rowsLine', voice.on(1, 'rows'), 0.6);
  cue.in('note', voice.on(1, 'No implementation'), 0.6);
  cue.to('hole', 1, voice.on(1, 'shaped'), 0.5);
  cue.to('hole', 0, voice.end(1) + 0.4, 0.6);

  // line 2: yield the key, R says Database
  const L2 = voice.at(2);
  cue.out('iface', L2, 0.5);
  cue.move('side', 1, L2 + 0.1, 1.1);
  cue.in('card', L2 + 0.4, 0.7, ease.move);
  cue.in('genNote', voice.on(2, 'generator'), 0.6);
  cue.to('fly', 1, voice.on(2, 'yield'), 1.1, ease.move);
  cue.in('rDb', voice.on(2, 'requirement'), 0.9, ease.move);

  // line 3: a Context is a typed map; the fiber carries it
  const L3 = voice.at(3);
  cue.out('genNote', L3, 0.5);
  cue.in('title', voice.on(3, 'Context'), 0.6, ease.move);
  cue.in('heads', voice.on(3, 'typed map'), 0.6);
  cue.out('sub', L3, 0.6);
  cue.in('trim', L3, 0.6);
  cue.to('titleHot', 1, voice.on(3, 'records'), 0.4);
  cue.to('titleHot', 0, voice.after(3, 'present') + 0.3, 0.6);
  cue.to('fiber', 1, voice.on(3, 'Effects run'), 1.2, ease.draw);
  cue.in('fiberLbl', voice.on(3, 'fiber'), 0.6);

  // line 4: build, put, provide; R drains to never; now it can run
  const L4 = voice.at(4);
  cue.out('fiberLbl', L4 + 0.3, 0.5);
  cue.out('fiberO', L4 + 0.3, 0.6);
  cue.set('fiberO', 1, 0);
  cue.in('build', voice.on(4, 'Build'), 0.8, ease.pop);
  cue.to('headsO', 0, L4, 0.6);
  cue.set('headsO', 1, 0);
  cue.in('seat', voice.on(4, 'put it'), 0.9, ease.move);
  cue.to('provide', 1, voice.on(4, 'provide'), 0.9, ease.draw);
  cue.in('solid', voice.on(4, 'socket fills'), 0.4);
  cue.to('fillGlow', 1, voice.on(4, 'socket fills'), 0.4);
  cue.to('fillGlow', 0, voice.on(4, 'socket fills') + 1.0, 0.8);
  cue.in('drain', voice.on(4, 'drains'), 0.9, ease.move);
  cue.in('run', voice.on(4, 'only now'), 0.6);

  // line 5: hand it a different map
  const L5 = voice.at(5);
  cue.out('provide', L5, 0.5);
  cue.out('runLbl', L5 + 0.5, 0.5);
  cue.set('runLbl', 1, 0);
  cue.to('tokenHot', 1, voice.on(5, 'only the key'), 0.4);
  cue.to('tokenHot', 0, voice.on(5, 'Hand'), 0.5);
  cue.in('liveTag', voice.on(5, 'concrete'), 0.5);
  cue.in('swap', voice.on(5, 'different map'), 1.3, ease.move);
  cue.in('stubRows', voice.on(5, 'stand-in'), 0.6, ease.pop);
  cue.in('same', voice.on(5, 'nothing else'), 0.5);
  cue.to('mapGlow', 1, voice.on(5, 'types'), 0.4);
  cue.to('mapGlow', 0, voice.after(5, 'map#2') + 0.4, 0.6);

  // line 6: a reference brings its own default
  const L6 = voice.at(6);
  cue.out('same', L6, 0.5);
  cue.out('stubRows', L6 + 1.2, 0.5);
  cue.out('run', L6, 0.5);
  cue.move('row2', 1, voice.on(6, 'defaults') - 0.3, 0.9);
  cue.to('read', 1, voice.on(6, 'always be read'), 1.3, ease.move);
  cue.in('forgot', voice.on(6, 'always be read'), 0.6);
  cue.to('rRing', 1, voice.on(6, 'never shows'), 0.8, ease.draw);

  // line 7: dozens of maps, wired by hand; Layers
  const L7 = voice.at(7);
  cue.out('forgot', L7, 0.5);
  cue.out('rRing', L7, 0.5);
  cue.in('generic', L7, 0.8, ease.move);
  cue.to('dozens', 1, voice.on(7, 'dozens'), 1.4, ease.move);
  cue.in('need', voice.on(7, 'need each'), 0.6);
  cue.to('arrow1', 1, voice.on(7, 'repository'), 0.8, ease.draw);
  cue.to('arrow2', 1, voice.on(7, 'client needs'), 0.8, ease.draw);
  cue.to('tangle', 1, voice.on(7, 'by hand'), 1.2, ease.draw);
  cue.in('layer', voice.on(7, 'Layers'), 0.9, ease.move);
  return { tl, cue, life };
}
const scene = buildScene();

function Render({ s }: { s: SceneState }) {
  const v = scene.cue.reader(s);
  const t = s.get(scene.life);

  // ── strip ──
  const up = smooth(v('up'));
  const rBig = smooth(v('rBig'));
  const toNever = smooth(v('toNever'));
  const rDb = smooth(v('rDb'));
  const drain = smooth(v('drain'));
  const generic = smooth(v('generic'));
  let rW = lerp(W_GEN, 150, rBig);
  rW = lerp(rW, W_NEVER, toNever);
  rW = lerp(rW, W_DB, rDb);
  rW = lerp(rW, W_NEVER, drain);
  rW = lerp(rW, W_GEN, generic);
  const neverO = toNever * (1 - rDb) + drain * (1 - generic);
  const slots: SlotSpec[] = [
    { letter: 'A', color: OK, txt: OK_TXT, w: W_GEN, dim: 0.6 * v('ends') + 0.5 * up * (1 - generic), items: [{ text: 'A', color: DIM }] },
    { letter: 'E', color: ERR, txt: ERR_TXT, w: W_GEN, dim: 0.6 * v('ends') + 0.5 * up * (1 - generic), items: [{ text: 'E', color: DIM }] },
    {
      letter: 'R',
      color: mix(REQ, NEVER, neverO),
      txt: REQ_TXT,
      w: rW,
      h: lerp(58, 80, rBig),
      lit: 0.5 + 0.5 * rBig + 0.4 * rDb * (1 - drain) + 0.3 * v('glow'),
      ring: v('rRing'),
      items: [
        { text: 'R', o: Math.max(1 - toNever, generic), color: REQ_TXT, fs: lerp(28, 44, rBig) },
        { text: 'never', o: neverO, color: DIM },
        { text: 'Database', o: rDb * (1 - drain), color: REQ_TXT, dy: lerp(-40, 0, rDb) + drain * 34 },
      ],
    },
  ];
  const sx = lerp(MID.x, TOP.x, up);
  const sy = lerp(MID.y, TOP.y, up);
  const sk = lerp(MID.k, TOP.k, up);
  const aP = slotPoint('Effect', slots, 0, sx, sy, sk);
  const eP = slotPoint('Effect', slots, 1, sx, sy, sk);
  const rP = slotPoint('Effect', slots, 2, sx, sy, sk);

  // ── board ──
  const board = smooth(v('board'));
  const side = smooth(v('side'));
  const swap = smooth(v('swap'));
  const row2 = smooth(v('row2'));
  const bx = lerp(B1.x, B2.x, side);
  const by = lerp(B1.y, B2.y, side) + row2 * 30;
  const titled = Math.max(v('title') * 0.75, v('heads') * v('headsO'));
  const headsShown = v('heads') * v('headsO');
  const rowsShown = 1 + row2;
  const so = boardSocket(BW, rowsShown, titled, 0);
  const sockX = bx + so.x;
  const sockY = by + so.y;
  const build = v('build');
  const seat = v('seat');
  const rowsLive: BoardRow[] = [
    {
      key: 'Database',
      sub: '"myapp/db/Database"',
      subO: v('sub'),
      keyO: clamp(v('keyDrop') * 2),
      keyDrop: 1 - v('keyDrop'),
      plug: 'live',
      plugTone: 'blue',
      seat: seat,
      solid: v('solid'),
      note: 'no implementation yet',
      noteO: v('note'),
      hot: v('hole') + v('fillGlow'),
    },
    { key: 'FeatureFlag', plug: 'default: false', plugTone: 'slate', seat: row2, solid: 0, o: row2 },
  ];
  const rowsTest: BoardRow[] = [
    { key: 'Database', plug: 'test', plugTone: 'slate', seat: 1, solid: 1 },
    { key: 'FeatureFlag', plug: 'default: false', plugTone: 'slate', seat: row2, solid: 0, o: row2 },
  ];
  const bh = boardH(rowsShown, titled);
  const dozens = v('dozens');
  const dz = smooth(dozens);
  const mainO = 1 - smooth(clamp(dozens * 2));
  const layer = smooth(v('layer'));

  // ── code card ──
  const card = smooth(v('card'));
  const cardH = lerp(CARD.h, 96, smooth(v('trim')));
  const fly = v('fly');
  const tokenOn = clamp(fly * 3 - 2);
  const run = v('run');
  const keyPos = { x: bx + so.keyX, y: sockY };

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-card`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a2e0c" />
          <stop offset="1" stopColor="#1a1505" />
        </linearGradient>
      </defs>
      <Backdrop id={ID} t={t} />

      {/* ── line 0 labels ── */}
      {v('ends') > 0.01 && (
        <g opacity={v('ends')}>
          <path d={`M ${aP.x - 40 * sk} ${sy - 52 * sk} L ${aP.x - 40 * sk} ${sy - 66 * sk} L ${eP.x + 40 * sk} ${sy - 66 * sk} L ${eP.x + 40 * sk} ${sy - 52 * sk}`} fill="none" stroke={DIM} strokeWidth={3} />
          <Label x={(aP.x + eP.x) / 2} y={sy - 66 * sk - 30} text="how a program ends" fs={30} color={DIM} />
        </g>
      )}
      <Label x={rP.x} y={sy + 80 * sk} text="R = what the program needs to start" fs={32} color={REQ_TXT} o={v('rLbl')} />
      {/* the program that cannot start yet: three needs, three empty sockets */}
      {v('prog') > 0.01 && (
        <g opacity={v('prog')} transform={`translate(${PROG.x} ${PROG.y + (1 - smooth(v('prog'))) * 24})`}>
          <rect x={-PROG.w / 2} y={-44} width={PROG.w} height={88} rx={20} fill={`url(#${ID}-card)`} stroke={AMBER} strokeWidth={3} />
          <path d={`M ${-PROG.w / 2 + 34} -15 L ${-PROG.w / 2 + 34} 15 L ${-PROG.w / 2 + 60} 0 Z`} fill="#4a4433" stroke="#7a6f4d" strokeWidth={2.5} strokeLinejoin="round" />
          <Label x={-PROG.w / 2 + 78} y={1} text="program" fs={30} color={INK} anchor="start" weight={700} />
          {['s1', 's2', 's3'].map((key, i) => {
            const u = v(key);
            const hot = 0.35 + 0.65 * v('gather') * (0.6 + 0.4 * pulse(t - i * 0.25, 1.6));
            return (
              <g key={key} opacity={clamp(u * 2)} transform={`translate(${PROG.s0 + i * 124} 0) scale(${lerp(0.5, 1, u)})`}>
                <rect x={-52} y={-25} width={104} height={50} rx={12} fill="#0b1424" stroke={REQ_TXT} strokeWidth={2.5} strokeDasharray="9 7" />
                <rect x={-44} y={-17} width={88} height={34} rx={8} fill={REQ} opacity={0.22 * hot} />
              </g>
            );
          })}
          {v('gather') > 0.01 && (
            <path d={`M ${PROG.s0 - 52} -58 L ${PROG.s0 - 52} -72 L ${PROG.s0 + 300} -72 L ${PROG.s0 + 300} -58`} fill="none" stroke={REQ_TXT} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${v('gather')} 1`} />
          )}
        </g>
      )}

      {/* ── the fiber thread (behind) ── */}
      {v('fiber') > 0.01 && v('fiberO') > 0.01 && mainO > 0.01 && (
        <g opacity={v('fiberO') * mainO}>
          {(() => {
            const f = smooth(v('fiber'));
            const x0 = 60;
            const x1 = lerp(x0, 1220, f);
            const pts: string[] = [];
            for (let x = x0; x <= x1; x += 12) pts.push(`${x === x0 ? 'M' : 'L'} ${x} ${(440 + Math.sin(x / 70 + t * 1.5) * 9).toFixed(1)}`);
            return (
              <g>
                <path d={pts.join(' ')} fill="none" stroke={AMBER} strokeWidth={14} strokeOpacity={0.15} />
                <path d={pts.join(' ')} fill="none" stroke={AMBER_TXT} strokeWidth={4} />
                {[0, 1, 2, 3].map((i) => {
                  const x = x0 + (((t * 120 + i * 290) % 1160) + 1160) % 1160;
                  if (x > x1) return null;
                  return <circle key={i} cx={x} cy={440 + Math.sin(x / 70 + t * 1.5) * 9} r={8} fill={AMBER_TXT} />;
                })}
                <Label x={640} y={482} text="fiber = one running program" fs={28} color={AMBER_TXT} o={v('fiberLbl')} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── boards ── */}
      {board > 0.01 && mainO > 0.01 && (
        <g opacity={mainO}>
          {/* the live map, lifted away for the test one */}
          <Board
            id={ID}
            x={bx + swap * 420}
            y={by}
            w={BW}
            k={lerp(0.85, 1, board) * lerp(1, 0.8, swap)}
            o={board * (1 - swap)}
            rows={rowsLive}
            rowsShown={rowsShown}
            title="Context<Database>"
            titleO={v('title')}
            titleHot={v('titleHot')}
            heads={headsShown}
            glow={v('mapGlow')}
          />
          {swap > 0.01 && (
            <Board id={ID} x={bx} y={by + (1 - swap) * 260} w={BW} o={swap} rows={rowsTest} rowsShown={rowsShown} title="Context<Database>" titleO={1} heads={headsShown} glow={v('mapGlow')} />
          )}
          {/* map names */}
          <Label x={bx + swap * 420} y={by - bh / 2 - 26} text="live map" fs={28} color={REQ_TXT} o={v('liveTag') * (1 - swap)} />
          <Label x={bx} y={by + (1 - swap) * 260 - bh / 2 - 26} text="test map" fs={28} color={INK} o={swap * (1 - v('row2'))} />
          {/* the plug being built, before it goes in */}
          {build > 0.01 && seat <= 0.01 && (
            <g transform={`translate(${sockX} ${sockY + 150}) scale(${lerp(0.4, 1, smooth(build))})`} opacity={clamp(build * 2)}>
              <rect x={-(so.w - 26) / 2} y={-26} width={so.w - 26} height={52} rx={13} fill={fillOf(ID, 'blue')} stroke="#82adff" strokeWidth={2} />
              <Label x={0} y={1} text="live" fs={26} mono weight={700} color="#ffffff" />
            </g>
          )}
          {/* the test's stand-in: rows kept in memory, as the docs' test layer (TodoRepo.layerTest) does with a Ref */}
          {v('stubRows') > 0.01 && (
            <g opacity={v('stubRows')}>
              <g transform={`translate(${sockX} ${sockY + 98}) scale(${lerp(0.6, 1, smooth(v('stubRows')))})`}>
                <rect x={-150} y={-25} width={300} height={50} rx={12} fill="#2a3346" stroke="#8a97b2" strokeWidth={2} />
                <Label x={0} y={1} text="rows kept in memory" fs={26} color={INK} weight={700} />
              </g>
              <Label x={sockX} y={sockY + 150} text="as the docs' test layer does" fs={24} color={DIM} />
            </g>
          )}
        </g>
      )}

      {/* ── interface card (line 1) ── */}
      {v('iface') > 0.01 && (
        <g opacity={v('iface')} transform={`translate(640 ${lerp(410, 452, smooth(v('iface')))})`}>
          <rect x={-250} y={-52} width={500} height={104} rx={18} fill="#101a30" stroke={REQ_TXT} strokeWidth={2} strokeDasharray="10 8" />
          <text x={-226} y={-20} fill={INK} fontSize={28} fontFamily={MONO} fontWeight={700} dominantBaseline="central">
            query(sql: string)
          </text>
          <text x={-226} y={22} fill={DIM} fontSize={28} fontFamily={MONO} fontWeight={700} dominantBaseline="central" opacity={v('rowsLine')}>
            {'→ rows, or '}
            <tspan fill={ERR_TXT}>DatabaseError</tspan>
          </text>
        </g>
      )}

      {/* ── code card ── */}
      {card > 0.01 && mainO > 0.01 && (
        <g opacity={card * mainO}>
          {run > 0.01 && <rect x={CARD.x - CARD.w / 2 - 14} y={CARD.y - cardH / 2 - 14} width={CARD.w + 28} height={cardH + 28} rx={30} fill={OK} opacity={0.14 * run * (0.7 + 0.3 * pulse(t, 1.6))} />}
          <rect x={CARD.x - CARD.w / 2} y={CARD.y - cardH / 2} width={CARD.w} height={cardH} rx={20} fill={`url(#${ID}-card)`} stroke={AMBER} strokeWidth={3} />
          {v('tokenHot') > 0.01 && <rect x={TOKEN_X - 66} y={TOKEN_Y - 20} width={132} height={40} rx={10} fill={REQ} opacity={0.35 * v('tokenHot')} />}
          {CODE.map((line, i) => {
            const y = CARD.y + (i - 1) * 44;
            if (i !== 1 && v('trim') > 0.99) return null;
            if (i !== 1)
              return (
                <text key={i} x={CARD.x - CARD.w / 2 + 24} y={y} fill={DIM} fontSize={CODE_FS} fontFamily={MONO} fontWeight={600} dominantBaseline="central" opacity={1 - v('trim')}>
                  {line}
                </text>
              );
            return (
              <text key={i} x={CARD.x - CARD.w / 2 + 24} y={y} fill={INK} fontSize={CODE_FS} fontFamily={MONO} fontWeight={700} dominantBaseline="central" xmlSpace="preserve">
                {'const db = '}
                <tspan fill={AMBER_TXT}>yield*</tspan>
                {' '}
                <tspan fill={tokenOn > 0.5 ? REQ_TXT : INK}>Database</tspan>
              </text>
            );
          })}
          {/* run light */}
          <circle cx={CARD.x + CARD.w / 2 - 26} cy={CARD.y - cardH / 2 + 24} r={10} fill={run > 0.01 ? OK : '#3a3f4a'} stroke={run > 0.01 ? '#bff5da' : '#5d6a80'} strokeWidth={2} />
          <Label x={CARD.x} y={CARD.y - cardH / 2 - 30} text="now it can run" fs={30} color={OK_TXT} o={run * v('runLbl')} />
          <Label x={CARD.x} y={CARD.y - cardH / 2 - 30} text="same program" fs={30} color={INK} o={v('same')} />
          <Label x={CARD.x} y={CARD.y + cardH / 2 + 34} text="generator = a function" fs={26} color={DIM} o={v('genNote')} />
          <Label x={CARD.x} y={CARD.y + cardH / 2 + 66} text="that can pause and resume" fs={26} color={DIM} o={v('genNote')} />
          <Label x={CARD.x} y={CARD.y + cardH / 2 + 36} text="forgot it? you get false," fs={26} color={INK} o={v('forgot')} />
          <Label x={CARD.x} y={CARD.y + cardH / 2 + 68} text="no error" fs={26} color={INK} o={v('forgot')} />
        </g>
      )}

      {/* the key flying into the code */}
      {fly > 0.01 && fly < 0.999 && (
        <g transform={`translate(${lerp(keyPos.x, TOKEN_X, smooth(fly))} ${lerp(keyPos.y, TOKEN_Y, smooth(fly)) - Math.sin(fly * Math.PI) * 60}) scale(${lerp(1, 0.6, fly)})`} opacity={1 - clamp((fly - 0.85) * 7)}>
          <rect x={-90} y={-26} width={180} height={52} rx={12} fill={`url(#${ID}-key)`} stroke={REQ_TXT} strokeWidth={2} />
          <Label x={0} y={1} text="Database" fs={28} mono color={INK} weight={800} />
        </g>
      )}

      {/* provide arrow */}
      {v('provide') > 0.01 && (
        <g opacity={clamp(v('provide') * 3)}>
          <path d={`M ${bx - BW / 2 + 40} ${by + 108} Q ${(bx - BW / 2 + CARD.x) / 2} ${by + 190} ${CARD.x + 40} ${CARD.y + cardH / 2 + 6}`} fill="none" stroke={REQ_TXT} strokeWidth={5} pathLength={1} strokeDasharray={`${v('provide')} 1`} strokeLinecap="round" />
          {v('provide') > 0.95 && <path d={`M ${CARD.x + 40} ${CARD.y + cardH / 2 + 6} l -4 22 M ${CARD.x + 40} ${CARD.y + cardH / 2 + 6} l 20 12`} stroke={REQ_TXT} strokeWidth={5} strokeLinecap="round" />}
          <Label x={(bx - BW / 2 + CARD.x) / 2 + 30} y={by + 172} text="provide" fs={30} mono color={REQ_TXT} weight={700} />
        </g>
      )}

      {/* reading the reference */}
      {v('read') > 0.01 && v('read') < 0.999 && (
        <g transform={`translate(${lerp(sockX, CARD.x + 120, smooth(v('read')))} ${lerp(sockY + 100, CARD.y + 44, smooth(v('read'))) - Math.sin(v('read') * Math.PI) * 70})`} opacity={1 - clamp((v('read') - 0.85) * 7)}>
          <rect x={-56} y={-24} width={112} height={48} rx={12} fill={fillOf(ID, 'slate')} stroke="#8a97b2" strokeWidth={2} />
          <Label x={0} y={1} text="false" fs={26} mono color={INK} weight={700} />
        </g>
      )}

      {/* ── line 7: dozens of maps ── */}
      {dozens > 0.01 && layer < 0.99 && (
        <g opacity={1 - layer}>
          {MINIS.map((m, i) => {
            const u = smooth(clamp(dz * 1.6 - m.d / 900));
            if (u <= 0.01) return null;
            const x = lerp(640, m.x, u);
            const y = lerp(335, m.y, u);
            const k = lerp(0.3, 1, u) * (1 - layer * 0.6);
            const cx = lerp(x, 640, layer);
            const cy = lerp(y, 335, layer);
            return (
              <g key={i} transform={`translate(${cx} ${cy + Math.sin(t * 0.9 + i) * 3}) scale(${k})`} opacity={u}>
                <rect x={-MINI_W / 2} y={-MINI_H / 2} width={MINI_W} height={MINI_H} rx={12} fill={`url(#${ID}-board)`} stroke={REQ} strokeWidth={2} />
                <rect x={-MINI_W / 2 + 12} y={-22} width={52} height={16} rx={5} fill="#2a3f72" />
                <rect x={8} y={-22} width={50} height={16} rx={5} fill="none" stroke={REQ_TXT} strokeWidth={1.5} strokeDasharray="4 3" />
                <rect x={-MINI_W / 2 + 12} y={6} width={52} height={16} rx={5} fill="#2a3f72" />
                <rect x={8} y={6} width={50} height={16} rx={5} fill={i % 3 ? '#4f8cff' : 'none'} stroke={REQ_TXT} strokeWidth={1.5} strokeDasharray={i % 3 ? undefined : '4 3'} />
              </g>
            );
          })}
          {v('tangle') > 0.01 &&
            TANGLE.map((d, i) => (
              <path key={i} d={d} fill="none" stroke={DIM} strokeWidth={2.5} opacity={0.6} pathLength={1} strokeDasharray={`${clamp(v('tangle') * 1.5 - i * 0.03)} 1`} />
            ))}
          {NAMED.map((n, i) => {
            const u = smooth(clamp(dz * 1.4 - 0.1));
            const x = lerp(640, n.x, u);
            const cx = lerp(x, 640, layer);
            return (
              <g key={n.name} transform={`translate(${cx} ${n.y})`} opacity={u}>
                <rect x={-100} y={-44} width={200} height={88} rx={14} fill={`url(#${ID}-board)`} stroke={REQ_TXT} strokeWidth={3} />
                <Label x={0} y={1} text={n.name} fs={28} mono color={INK} weight={800} />
                {i < 2 && (
                  <g opacity={v(i ? 'arrow2' : 'arrow1') > 0.01 ? 1 : 0}>
                    <path d={`M ${108} 0 L ${340 - 108 - 10} 0`} stroke={REQ_TXT} strokeWidth={5} pathLength={1} strokeDasharray={`${v(i ? 'arrow2' : 'arrow1')} 1`} />
                    {v(i ? 'arrow2' : 'arrow1') > 0.9 && <path d={`M ${340 - 118} -12 L ${340 - 104} 0 L ${340 - 118} 12`} fill="none" stroke={REQ_TXT} strokeWidth={5} strokeLinejoin="round" />}
                    <Label x={170} y={-30} text="needs" fs={24} color={REQ_TXT} o={clamp(v(i ? 'arrow2' : 'arrow1') * 2 - 1)} />
                  </g>
                )}
              </g>
            );
          })}
          <Label x={640} y={540} text="by hand" fs={30} color={DIM} o={v('tangle') * (1 - layer)} />
        </g>
      )}
      {layer > 0.01 && (
        <g>
          <LayerBlock id={ID} x={640} y={360} w={520} h={200} k={lerp(0.4, 1, layer)} o={layer} title="Layer" studs={[{ label: '', n: 4 }]} lit={0.6 + 0.4 * pulse(t, 2)} />
        </g>
      )}

      {/* ── strip ── */}
      <TypeStrip id={ID} x={sx} y={sy} k={sk} slots={slots} o={v('strip')} glow={v('glow')} letters={0} />
      <Label x={rP.x + rP.w / 2 + 60} y={sy} text="R stays never" fs={28} color={REQ_TXT} anchor="start" o={v('rRing') * (1 - generic)} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
