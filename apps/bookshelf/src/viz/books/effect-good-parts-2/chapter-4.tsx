// Effect, chapter 4: construction gets its own type, a layer block with studs (builds), a failure band (can fail) and
// notches (needs); the client layer reads config and connects, the repository plugs onto it, provide hides the client
// and provideMerge keeps it exposed, unwrap picks a store at boot, the app closes and launches, and a scope wraps it.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER_TXT,
  Backdrop,
  CastDefs,
  Cues,
  DIM,
  ERR,
  ERR_TXT,
  INK,
  Label,
  LayerBlock,
  MONO,
  OK,
  OK_TXT,
  REQ,
  REQ_TXT,
  SCOPE,
  SCOPE_TXT,
  TypeStrip,
  clamp,
  lerp,
  pulse,
  smooth,
  stripFrom,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'effect-good-parts-2-4';

const BASE = [
  { letter: 'ROut', color: OK, txt: OK_TXT },
  { letter: 'E', color: ERR, txt: ERR_TXT },
  { letter: 'RIn', color: REQ, txt: REQ_TXT },
];
const STATES = [
  ['ROut', 'E', 'RIn'],
  ['SqlClient', 'ConfigError | SqlError', 'never'],
  ['UserRepository', 'E', 'RIn'],
  ['UserRepository', 'never', 'SqlClient'],
  ['UserRepository', 'ConfigError | SqlError', 'never'],
  ['UserRepository', 'ConfigError | SqlError', 'never'],
  ['UserRepository | SqlClient', 'ConfigError | SqlError', 'never'],
  ['ROut', 'E', 'RIn'],
  ['ROut', 'E', 'never'],
];
const TOP = { x: 640, y: 84, k: 0.8 };

// a pile of hand-built maps (line 0)
const PILE = Array.from({ length: 9 }, (_, i) => ({
  x: 150 + (i % 3) * 82 + Math.sin(i * 2.1) * 14,
  y: 250 + Math.floor(i / 3) * 74 + Math.cos(i * 1.7) * 10,
  r: Math.sin(i * 3.3) * 9,
}));
const PILE_LINES = Array.from({ length: 8 }, (_, i) => {
  const a = PILE[i];
  const b = PILE[(i * 4 + 3) % PILE.length];
  return `M ${a.x.toFixed(0)} ${a.y.toFixed(0)} Q ${(a.x + b.x) / 2 + Math.sin(i) * 60} ${(a.y + b.y) / 2 + Math.cos(i * 2) * 50} ${b.x.toFixed(0)} ${b.y.toFixed(0)}`;
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cue = new Cues(tl);
  const life = cue.ch('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const st = cue.ch('st');
  const step = (n: number, at: number) => tl.tween(st, n, { at, dur: 0.8, ease: ease.move });

  // line 0: by hand, then construction gets its own type
  cue.in('pile', 0, 0.5);
  cue.in('block', voice.on(0, 'construction'), 0.9, ease.move);
  cue.in('fail', voice.on(0, 'can fail'), 0.5, ease.pop);
  cue.in('needCfg', voice.on(0, 'needs config'), 0.5, ease.pop);
  cue.in('needSvc', voice.on(0, 'needs other'), 0.5, ease.pop);
  cue.in('strip', voice.on(0, 'its own type'), 0.8, ease.move);

  // line 1: three parts
  const L1 = voice.at(1);
  cue.out('pile', L1, 0.6);
  cue.in('lOut', voice.on(1, 'what it builds'), 0.6);
  cue.in('lE', voice.on(1, 'how the building'), 0.6);
  cue.in('lIn', voice.on(1, 'what it needs'), 0.6);

  // line 2: the client layer from config
  const L2 = voice.at(2);
  cue.out('lOut', L2, 0.5);
  cue.out('lE', L2, 0.5);
  cue.out('lIn', L2, 0.5);
  cue.out('fail', L2, 0.5);
  cue.out('needCfg', L2, 0.5);
  cue.out('needSvc', L2, 0.5);
  cue.move('center', 1, L2, 1.0);
  cue.in('client', voice.on(2, 'database client'), 0.7);
  cue.to('url', 1, voice.on(2, 'reads'), 0.9, ease.move);
  cue.to('probe', 1, voice.on(2, 'connects'), 1.4, ease.linear);
  cue.in('errs', voice.on(2, 'it can fail'), 0.6, ease.pop);
  step(1, voice.on(2, 'right in its type'));

  // line 3: the repository on top
  const L3 = voice.at(3);
  cue.out('url', L3, 0.5);
  cue.out('db', L3, 0.5);
  cue.set('db', 1, 0);
  cue.move('stack', 1, L3, 1.1);
  step(2, voice.on(3, 'user repository'));
  cue.to('thread', 1, voice.on(3, 'yields'), 0.9, ease.draw);
  cue.in('wrapA', voice.on(3, 'wraps'), 0.5);
  cue.in('wrapB', voice.on(3, 'mapping'), 0.7, ease.move);
  cue.in('needHot', voice.on(3, 'bottom edge'), 0.5);
  step(3, voice.on(3, 'bottom edge'));

  // line 4: Layer.provide hides the client
  const L4 = voice.at(4);
  cue.in('opProvide', voice.on(4, 'Layer.provide'), 0.5);
  cue.out('wrapA', L4, 0.5);
  cue.out('wrapB', L4, 0.5);
  cue.out('thread', L4 + 0.2, 0.5);
  cue.out('needHot', L4, 0.5);
  cue.to('inside', 1, voice.on(4, 'client slides'), 1.1, ease.move);
  cue.move('merge', 1, voice.on(4, 'only the repository') - 0.2, 1.0);
  cue.in('closed', voice.on(4, 'need is gone'), 0.7, ease.move);
  step(4, voice.on(4, 'need is gone'));
  cue.in('absorb', voice.on(4, 'absorbed'), 0.9, ease.move);
  step(5, voice.on(4, 'absorbed'));

  // line 5: Layer.provideMerge keeps both surfaces
  const L5 = voice.at(5);
  cue.out('opProvide', L5, 0.4);
  cue.in('opMerge', L5, 0.5);
  cue.to('wire', 1, voice.on(5, 'same wiring'), 0.4);
  cue.to('wire', 0, voice.on(5, 'same wiring') + 0.9, 0.6);
  cue.in('both', voice.on(5, 'both surfaces'), 0.6, ease.pop);
  step(6, voice.on(5, 'both surfaces'));
  cue.in('compare', voice.on(5, 'choose'), 0.6);

  // line 6: Layer.unwrap picks a store at boot
  const L6 = voice.at(6);
  cue.out('opMerge', L6, 0.5);
  cue.out('compare', L6, 0.5);
  cue.out('mainO', L6, 0.7);
  cue.set('mainO', 1, 0);
  step(7, L6);
  cue.in('socket', L6 + 0.25, 0.7, ease.move);
  cue.in('cands', L6 + 0.45, 0.7, ease.move);
  cue.in('candRem', L6 + 0.75, 0.6, ease.move);
  cue.in('unwrapName', voice.on(6, 'Unwrap'), 0.6);
  cue.in('flag', voice.on(6, 'reads config'), 0.7, ease.move);
  cue.in('flagTrue', voice.on(6, 'in-memory') - 0.1, 0.4);
  cue.to('pick', 1, voice.on(6, 'in-memory') + 0.1, 0.9, ease.move);
  cue.out('flagTrue', voice.on(6, 'remote') - 0.3, 0.3);
  cue.in('flagFalse', voice.on(6, 'remote') - 0.05, 0.4);
  cue.to('pick', 2, voice.on(6, 'remote') + 0.1, 1.2, ease.move);
  cue.in('seam', voice.on(6, 'Consumers'), 0.6);

  // line 7: compose, launch; built once; Layer.fresh
  const L7 = voice.at(7);
  cue.out('unwrapO', L7, 0.6);
  cue.set('unwrapO', 1, 0);
  cue.in('app', L7 + 0.2, 1.0, ease.move);
  cue.in('unmet', voice.on(7, 'nothing is unmet'), 0.6);
  step(8, voice.on(7, 'nothing is unmet'));
  cue.in('launch', voice.on(7, 'launch'), 0.5, ease.pop);
  cue.in('share', voice.on(7, 'two services'), 0.8, ease.move);
  cue.in('once', voice.on(7, 'built once'), 0.5);
  cue.in('fresh', voice.on(7, 'Layer.fresh'), 1.0, ease.move);

  // line 8: a scope around it all
  const L8 = voice.at(8);
  cue.out('memoLbl', L8 + 0.3, 0.6);
  cue.set('memoLbl', 1, 0);
  cue.in('bubble', voice.on(8, 'one more promise'), 1.2, ease.move);
  cue.in('back', voice.on(8, 'closed again'), 0.8);
  cue.in('scopeLbl', voice.on(8, 'a scope'), 0.6, ease.pop);
  return { tl, cue, life, st };
}
const scene = buildScene();

function Cylinder({ x, y, o }: { x: number; y: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <path d="M -60 -50 L -60 50 A 60 18 0 0 0 60 50 L 60 -50" fill="#1a2238" stroke={DIM} strokeWidth={3} />
      <ellipse cx={0} cy={-50} rx={60} ry={18} fill="#2a3550" stroke={DIM} strokeWidth={3} />
      <path d="M -60 -10 A 60 18 0 0 0 60 -10 M -60 25 A 60 18 0 0 0 60 25" fill="none" stroke={DIM} strokeWidth={2} opacity={0.6} />
      <Label x={0} y={92} text="database" fs={24} color={DIM} />
    </g>
  );
}

function Render({ s }: { s: SceneState }) {
  const v = scene.cue.reader(s);
  const t = s.get(scene.life);
  const st = s.get(scene.st);
  const slots = stripFrom(STATES, st, BASE);
  const bob = Math.sin(t * 0.9) * 3;

  // ── geometry ──
  const center = smooth(v('center'));
  const stack = smooth(v('stack'));
  const inside = smooth(v('inside'));
  const merge = smooth(v('merge'));
  const mainO = v('mainO');
  // the first block / client block
  const cx = lerp(720, 640, center);
  let cy = 330;
  let cw = 520;
  let ch = 200;
  cy = lerp(cy, 452, stack);
  cw = lerp(cw, 440, stack);
  ch = lerp(ch, 118, stack);
  // repository block
  const repoDrop = stack;
  let ry = lerp(60, 236, repoDrop);
  let rw = 520;
  let rh = 140;
  ry = lerp(ry, 322, merge);
  rw = lerp(rw, 580, merge);
  rh = lerp(rh, 170, merge);
  const repoTop = ry - rh / 2;
  const repoBot = ry + rh / 2;
  // client slides up into the repository (and back out for provideMerge)
  const insideY = lerp(cy, ry + 10, inside);
  const insideK = lerp(1, 0.55, inside);
  const clientO = (1 - clamp(inside * 1.6 - 0.6)) * mainO;
  const both = v('both');

  const failO = v('fail');
  const lE = v('lE');
  const errs = v('errs');
  const absorb = smooth(v('absorb'));
  const closed = v('closed');
  const pick = v('pick');

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <radialGradient id={`${ID}-bubble`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.6" stopColor={SCOPE} stopOpacity="0.02" />
          <stop offset="1" stopColor={SCOPE} stopOpacity="0.16" />
        </radialGradient>
      </defs>
      <Backdrop id={ID} t={t} />

      {/* ── line 0: built by hand ── */}
      {v('pile') > 0.01 && (
        <g opacity={v('pile')}>
          {PILE_LINES.map((d, i) => (
            <path key={i} d={d} fill="none" stroke={DIM} strokeWidth={2} opacity={0.55} />
          ))}
          {PILE.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y + Math.sin(t + i) * 2}) rotate(${p.r})`}>
              <rect x={-38} y={-24} width={76} height={48} rx={8} fill={`url(#${ID}-board)`} stroke={REQ} strokeWidth={2} />
              <rect x={-30} y={-12} width={26} height={9} rx={3} fill="#2a3f72" />
              <rect x={4} y={-12} width={26} height={9} rx={3} fill="none" stroke={REQ_TXT} strokeWidth={1.2} strokeDasharray="3 2" />
              <rect x={-30} y={4} width={26} height={9} rx={3} fill="#2a3f72" />
              <rect x={4} y={4} width={26} height={9} rx={3} fill={REQ} />
            </g>
          ))}
          <Label x={232} y={470} text="by hand" fs={30} color={DIM} />
        </g>
      )}

      {/* ── the SELECT 1 probe and the database ── */}
      <Cylinder x={1184} y={330 + bob * (1 - stack)} o={v('client') * v('db') * (1 - stack)} />
      {v('probe') > 0.01 && stack < 0.5 && (
        <line x1={cx + cw / 2 + 20} x2={1120} y1={330} y2={330} stroke={DIM} strokeWidth={3} strokeDasharray="9 7" strokeDashoffset={-t * 26} opacity={0.7 * clamp(v('probe') * 5) * (1 - stack * 2)} />
      )}
      {v('probe') > 0.01 && v('probe') < 0.999 && (
        <g>
          {(() => {
            const p = v('probe');
            const u = p < 0.5 ? smooth(p * 2) : smooth((1 - p) * 2);
            const x = lerp(cx + cw / 2 + 88, 1052, u);
            return (
              <g transform={`translate(${x} ${p < 0.5 ? 300 : 360})`}>
                <rect x={-62} y={-22} width={124} height={44} rx={10} fill="#20283c" stroke={p < 0.5 ? INK : OK_TXT} strokeWidth={2} />
                <Label x={0} y={1} text={p < 0.5 ? 'SELECT 1' : 'ok'} fs={24} mono color={p < 0.5 ? INK : OK_TXT} weight={700} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── the config tag ── */}
      {v('url') > 0.01 && (
        <g opacity={clamp(v('url') * 2)} transform={`translate(${lerp(40, 232, smooth(v('url')))} 330)`}>
          <rect x={-132} y={-46} width={264} height={92} rx={14} fill="#1a2238" stroke={AMBER_TXT} strokeWidth={2.5} />
          <circle cx={-110} cy={0} r={6} fill={AMBER_TXT} />
          <text x={-94} y={-17} fill={DIM} fontSize={24} fontFamily={MONO} fontWeight={600} dominantBaseline="central">
            Config.redacted(
          </text>
          <text x={-94} y={17} fill={AMBER_TXT} fontSize={24} fontFamily={MONO} fontWeight={700} dominantBaseline="central">
            "DATABASE_URL")
          </text>
          <path d={`M 136 0 L ${cx - cw / 2 - lerp(40, 232, smooth(v('url'))) - 10} 0`} stroke={AMBER_TXT} strokeWidth={4} strokeDasharray="8 6" strokeDashoffset={-t * 30} />
        </g>
      )}

      {/* ── the client block (hidden inside when provided) ── */}
      {mainO > 0.01 && clientO > 0.01 && (
        <LayerBlock
          id={ID}
          x={cx}
          y={insideY + bob * (1 - stack)}
          w={cw}
          h={ch}
          k={lerp(0.85, 1, smooth(v('block'))) * insideK}
          o={v('block') * clientO}
          title={v('client') > 0.01 ? 'database client' : undefined}
          titleUi
          titleFs={lerp(32, 26, stack)}
          titleO={v('client')}
          studs={[{ label: v('client') > 0.01 ? 'SqlClient' : '', n: 4, o: 1 }]}
          studSide={stack > 0.5}
          band={[
            { text: 'can fail', o: failO * (1 - v('client')) },
            { text: 'ConfigError | SqlError', o: errs * (1 - absorb) },
          ]}
          bandO={Math.max(failO, errs)}
          notches={
            v('client') > 0.01
              ? []
              : [
                  { label: 'needs config', o: v('needCfg'), hot: v('lIn') },
                  { label: 'needs other services', o: v('needSvc'), hot: v('lIn') },
                ]
          }
          lit={0.3 * lE}
        />
      )}

      {/* the thread from the repository's notch down to the client */}
      {v('thread') > 0.01 && mainO > 0.01 && (
        <path d={`M 640 ${repoBot - 4} L 640 ${lerp(repoBot, cy - ch / 2 - 30, smooth(v('thread')))}`} stroke={REQ_TXT} strokeWidth={5} strokeDasharray="10 7" strokeDashoffset={-t * 30} opacity={v('thread')} />
      )}

      {/* ── the repository block ── */}
      {stack > 0.01 && mainO > 0.01 && (
        <LayerBlock
          id={ID}
          x={640}
          y={ry}
          w={rw}
          h={rh}
          o={clamp(stack * 2) * mainO}
          title="user repository"
          titleUi
          titleFs={30}
          studs={[
            { label: 'UserRepository', n: 3 },
            { label: 'SqlClient', n: 2, o: both, color: OK_TXT },
          ]}
          studSide={merge < 0.5}
          band={[
            { text: 'SqlError', o: v('wrapA') * (1 - clamp(v('wrapB') * 2.4)) },
            { text: 'SqlError → UserRepositoryError', o: clamp(v('wrapB') * 2.4 - 1.4) },
            { text: 'ConfigError | SqlError', o: absorb },
          ]}
          bandO={Math.max(v('wrapA'), absorb)}
          notches={[{ label: closed > 0.5 ? 'needs: nothing' : 'needs: SqlClient', o: 1, closed: closed * 0.999, hot: v('needHot') }]}
          notchSide={merge < 0.5}
          lit={0.4 * v('needHot') + 0.5 * v('wire')}
        />
      )}
      {/* errors rising from the hidden client */}
      {absorb > 0.01 && absorb < 0.99 && (
        <Label x={640} y={lerp(repoBot - 6, ry + 33, absorb)} text="ConfigError | SqlError" fs={26} mono color={ERR_TXT} weight={700} o={1 - absorb} />
      )}

      {/* operation names */}
      <Label x={36} y={172} text="Layer.provide" fs={30} mono color={AMBER_TXT} weight={700} anchor="start" o={v('opProvide')} />
      <Label x={36} y={172} text="Layer.provideMerge" fs={30} mono color={AMBER_TXT} weight={700} anchor="start" o={v('opMerge')} />
      {v('compare') > 0.01 && (
        <g opacity={v('compare')}>
          <Label x={52} y={300} text="provide: one surface" fs={24} mono color={DIM} weight={700} anchor="start" />
          <rect x={36} y={330} width={278} height={44} rx={12} fill={OK} opacity={0.16} />
          <Label x={52} y={352} text="provideMerge: two" fs={24} mono color={OK_TXT} weight={700} anchor="start" />
        </g>
      )}

      {/* the three parts (line 1) */}
      {(() => {
        const bx = cx - cw / 2 - 30;
        const top = cy - ch / 2;
        return (
          <g>
            <Label x={bx} y={top - 26} text="ROut = builds" fs={28} color={OK_TXT} anchor="end" o={v('lOut')} />
            <Label x={bx} y={cy + 33} text="E = can fail" fs={28} color={ERR_TXT} anchor="end" o={lE} />
            <Label x={bx} y={cy + ch / 2 + 44} text="RIn = needs" fs={28} color={REQ_TXT} anchor="end" o={v('lIn')} />
          </g>
        );
      })()}

      {/* ── line 6: Layer.unwrap ── */}
      {v('socket') > 0.01 && v('unwrapO') > 0.01 && (
        <g opacity={v('unwrapO')}>
          {(() => {
            const so = smooth(v('socket'));
            const sx = 680;
            const sy = 300;
            const pickIn = clamp(pick);
            const pickRemote = clamp(pick - 1);
            // each store has its own place: the picked one plugs in, and goes back there when the other is picked
            const back = smooth(clamp(pickRemote * 1.8));
            const goes = smooth(clamp(pickRemote * 1.8 - 0.8));
            const memX = lerp(lerp(222, sx, smooth(pickIn)), 222, back);
            const memY = lerp(lerp(450, sy, smooth(pickIn)), 450, back);
            const remX = lerp(1098, sx, goes);
            const remY = lerp(450, sy, goes);
            const cands = v('cands');
            return (
              <g>
                <rect x={sx - 240} y={sy - 94} width={480} height={188} rx={22} fill="none" stroke={AMBER_TXT} strokeWidth={3} strokeDasharray="12 9" opacity={so} />
                <Label x={sx} y={sy - 124} text="Layer.unwrap" fs={32} mono color={AMBER_TXT} weight={700} o={v('unwrapName') * (1 - v('seam'))} />
                <Label x={sx} y={sy - 124} text="consumers see one shape" fs={28} color={INK} o={v('seam')} />
                {/* config flag */}
                {v('flag') > 0.01 && (
                  <g opacity={v('flag')} transform={`translate(${lerp(-100, 230, smooth(v('flag')))} 170)`}>
                    <rect x={-186} y={-26} width={372} height={52} rx={12} fill="#1a2238" stroke={AMBER_TXT} strokeWidth={2.5} />
                    <Label x={0} y={1} text="MESSAGE_STORE_IN_MEMORY" fs={22} mono color={AMBER_TXT} weight={700} />
                    <Label x={0} y={52} text="= true" fs={28} mono color={INK} weight={700} o={v('flagTrue')} />
                    <Label x={0} y={52} text="= false" fs={28} mono color={INK} weight={700} o={v('flagFalse')} />
                  </g>
                )}
                {cands > 0.01 && (
                  <g opacity={cands}>
                    <LayerBlock id={ID} x={memX} y={memY} w={400} h={120} k={lerp(0.7, 1, smooth(pickIn) * (1 - back))} title="in-memory store" titleUi titleFs={32} studs={[{ label: '', n: 4 }]} lit={0.5 * pickIn * (1 - back)} />
                    <LayerBlock id={ID} x={remX} y={remY} w={400} h={120} k={lerp(0.7, 1, goes)} o={v('candRem')} title="remote store" titleUi titleFs={32} studs={[{ label: '', n: 4 }]} lit={0.5 * goes} />
                    <Label x={memX} y={lerp(memY + 80, sy + 124, smooth(pickIn) * (1 - back))} text="test" fs={28} color={DIM} />
                    <Label x={remX} y={lerp(remY + 80, sy + 124, goes)} text="production" fs={28} color={DIM} o={v('candRem')} />
                  </g>
                )}
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 7: the closed app; built once; fresh ── */}
      {v('app') > 0.01 && (
        <g>
          {(() => {
            const a = smooth(v('app'));
            const share = smooth(v('share'));
            const fresh = smooth(v('fresh'));
            const memo = v('memoLbl');
            const ax = 640;
            const ay = 330 + bob;
            const W = 700;
            const H = 250;
            return (
              <g>
                <LayerBlock id={ID} x={ax} y={ay} w={W} h={H} k={lerp(0.6, 1, a)} o={a} title={share > 0.5 ? undefined : 'app'} titleUi titleFs={40} studs={[{ label: '', n: 6 }]} lit={0.3 + 0.3 * v('launch')}>
                  {share > 0.01 && (
                    <g opacity={share}>
                      {[-140, 140].map((dx, i) => (
                        <g key={i}>
                          <rect x={dx - 110} y={-90} width={220} height={66} rx={12} fill="#2a2108" stroke={AMBER_TXT} strokeWidth={2} />
                          <Label x={dx} y={-57} text="service" fs={26} color={INK} />
                          <line x1={dx} x2={dx} y1={-24} y2={lerp(20, 20, fresh)} stroke={REQ_TXT} strokeWidth={4} />
                        </g>
                      ))}
                      {/* the shared Counter, splitting in two under Layer.fresh */}
                      {[-1, 1].map((sgn) => (
                        <g key={sgn} transform={`translate(${sgn * 140 * fresh} 0)`} opacity={sgn < 0 ? 1 : fresh > 0.01 ? 1 : 0}>
                          <rect x={lerp(-200, -110, fresh)} y={22} width={lerp(400, 220, fresh)} height={62} rx={12} fill={`url(#${ID}-cap-slate)`} stroke={DIM} strokeWidth={2} />
                          <Label x={0} y={53} text="Counter" fs={28} mono color={INK} weight={700} />
                        </g>
                      ))}
                    </g>
                  )}
                </LayerBlock>
                {/* launch light */}
                {v('launch') > 0.01 && (
                  <g transform={`translate(${ax + W / 2 - 36} ${ay - H / 2 + 34})`} opacity={v('launch')}>
                    <circle r={34} fill={OK} opacity={0.18 + 0.1 * pulse(t, 1.4)} />
                    <circle r={16} fill={OK} stroke="#c8f7df" strokeWidth={3} />
                  </g>
                )}
                <Label x={ax + W / 2 - 36} y={ay - H / 2 - 50} text="launch" fs={28} color={OK_TXT} o={v('launch') * (1 - share)} />
                <Label x={ax} y={ay + H / 2 + 44} text="no open notches" fs={28} color={REQ_TXT} o={v('unmet') * (1 - share)} />
                <Label x={ax} y={ay + H / 2 + 44} text="built once · same Counter: true" fs={34} mono color={INK} weight={700} o={v('once') * (1 - fresh) * memo} />
                <Label x={ax} y={ay + H / 2 + 44} text="Layer.fresh → same Counter: false" fs={34} mono color={AMBER_TXT} weight={700} o={fresh * memo} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── line 8: the scope ── */}
      {v('bubble') > 0.01 && (
        <g>
          {(() => {
            const b = smooth(v('bubble'));
            const rx = lerp(380, 480, b);
            const ryy = lerp(150, 200, b);
            const back = v('back');
            return (
              <g opacity={b}>
                <ellipse cx={640} cy={330} rx={rx} ry={ryy} fill={`url(#${ID}-bubble)`} stroke={SCOPE} strokeWidth={4} />
                <ellipse cx={640} cy={330} rx={rx} ry={ryy} fill="none" stroke={SCOPE_TXT} strokeWidth={4} strokeDasharray="26 30" strokeDashoffset={t * 40} opacity={back} />
                {back > 0.01 &&
                  [0, 1, 2, 3].map((i) => {
                    const a = -((t * 0.35 + i / 4) % 1) * Math.PI * 2;
                    const px = 640 + rx * Math.cos(a);
                    const py = 330 + ryy * Math.sin(a);
                    const tx = -rx * Math.sin(a);
                    const ty = ryy * Math.cos(a);
                    const ang = (Math.atan2(-ty, -tx) * 180) / Math.PI;
                    return <path key={i} d="M -12 -10 L 6 0 L -12 10" transform={`translate(${px} ${py}) rotate(${ang})`} fill="none" stroke={SCOPE_TXT} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={back} />;
                  })}
                <Label x={640 - rx * 0.78} y={330 - ryy * 0.78 - 20} text="scope" fs={44} color={SCOPE_TXT} weight={800} o={v('scopeLbl')} />
              </g>
            );
          })()}
        </g>
      )}

      {/* ── strip ── */}
      <TypeStrip id={ID} x={TOP.x} y={lerp(64, TOP.y, smooth(v('strip')))} k={TOP.k} head="Layer" slots={slots} o={v('strip')} letters={0} />
    </g>
  );
}

export { Render };
export const vizScene = () => scene;
