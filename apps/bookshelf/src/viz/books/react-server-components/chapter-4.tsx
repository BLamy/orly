// React Server Components, chapter 4: chunks that wake up — a big table of seven cells (one promise per row id) under
// the browser page; rows pour in from the tape, cells change state in place, and each one fills its patch of the page.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { C, CastDefs, CounterButton, Cursor, FONT, FileCard, FlightText, Ripple, TEXT, Txt, clamp01, lerp, monoW, seg } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'react-server-components-4';

// --- layout ---------------------------------------------------------------------------------------------------------
const PAGE = { x: 330, y: 56, w: 620, h: 262 };
const CELL = { y: 386, w: 140, h: 112, gap: 18 };
const IDS = [2, 0, 1, 3, 4, 5, 6];
const cellX = (i: number) => 96 + CELL.w / 2 + i * (CELL.w + CELL.gap);
const C2 = 0;
const C0 = 1;
const C1 = 2;
const C3 = 3;
const C4 = 4;
const C5 = 5;
const C6 = 6;
const ROWS = ['2:I[…]', '0:[…]', '1:[…]', '3:T11,…', '4:{…}', '5:42', '6:E{…}'];
const RAW = ['I["./src…', '["$","div"…', '["$","sec…', 'T11,Hello…', '{"user":…', '42', 'E{…}'];
const STRIP = { x: 40, y: 92, w: 262, step: 27 };
/** Baseline of the k-th row still waiting on the strip. */
const stripY = (k: number) => STRIP.y + 60 + k * STRIP.step;

// patches of the page
const P_SEC = { x: 360, y: 158, w: 262, h: 66 };
const P_CNT = { x: 642, y: 158, w: 280, h: 66 };
const P_ERR = { x: 360, y: 238, w: 562, h: 64 };
const SCRIPT = { x: 1120, y: 196 };

// which patch each cell feeds, for the last line
const FEEDS: { x: number; y: number }[] = [
  { x: P_CNT.x + P_CNT.w / 2, y: P_CNT.y + P_CNT.h },
  { x: PAGE.x + 14, y: PAGE.y + 130 },
  { x: P_SEC.x + 70, y: P_SEC.y + P_SEC.h },
  { x: P_SEC.x + 190, y: P_SEC.y + P_SEC.h },
  { x: P_SEC.x + 240, y: P_SEC.y + P_SEC.h },
  { x: P_CNT.x + P_CNT.w - 40, y: P_CNT.y + P_CNT.h },
  { x: P_ERR.x + P_ERR.w - 60, y: P_ERR.y + P_ERR.h },
];

// cell states
const PENDING = 0;
const MODEL = 1;
const MODULE = 2;
const DONE = 3;
const REJECTED = 4;
const STATE_NAME = ['pending', 'resolved_model', 'resolved_module', 'fulfilled', 'rejected'];

// --- timeline -------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const fly = IDS.map((id) => tl.channel(`fly${id}`, 0));
  const st = IDS.map((id) => tl.channel(`st${id}`, PENDING));
  const setState = (i: number, v: number, at: number) => tl.tween(st[i], v, { at, dur: 0.35, ease: ease.enter });
  const land = (i: number, at: number, dur = 0.9) => tl.tween(fly[i], 1, { at, dur, ease: ease.move });

  // line 0: the tape pours in; the page does not wait
  const strip = tl.channel('strip', 0);
  tl.tween(strip, 1, { at: 0, dur: voice.on(0, 'end'), ease: ease.linear });
  // how many rows have reached the browser, in tape order (2, 0, 1 first; 3 and 4 later; 5 last; then the E row)
  const onTape = tl.channel('onTape', 0);
  tl.tween(onTape, 1, { at: 0, dur: 0.35, ease: ease.linear });
  tl.tween(onTape, 3, { at: 0.35, dur: voice.on(0, 'first bytes') + 0.05, ease: ease.linear });
  const tapeLbl = tl.channel('tapeLbl', 1);
  tl.tween(tapeLbl, 0, { at: voice.at(2) - 0.4, dur: 0.5, ease: ease.enter });
  const pageO = tl.channel('pageO', 0);
  tl.tween(pageO, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  const pageLit = tl.channel('pageLit', 0);
  tl.tween(pageLit, 1, { at: voice.on(0, 'first bytes'), dur: 0.5, ease: ease.enter });
  const buildO = tl.channel('buildO', 0);
  tl.tween(buildO, 1, { at: voice.on(0, 'starts building'), dur: 0.5, ease: ease.enter });
  const bytes = tl.channel('bytes', 0);
  tl.tween(bytes, 1, { at: voice.on(0, 'first bytes') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(buildO, 0, { at: voice.at(1), dur: 0.5, ease: ease.enter });
  const skel = tl.channel('skel', 0);
  tl.tween(skel, 1, { at: voice.at(1) - 0.3, dur: 0.6, ease: ease.enter });

  // line 1: a cell for every address — chunks, promises, a table
  const cells = tl.channel('cells', 0);
  tl.tween(cells, 1, { at: voice.on(1, 'a cell'), dur: 1.0, ease: ease.linear });
  const chunksO = tl.channel('chunksO', 0);
  tl.tween(chunksO, 1, { at: voice.on(1, 'chunks'), dur: 0.5, ease: ease.enter });
  const promO = tl.channel('promO', 0);
  tl.tween(promO, 1, { at: voice.on(1, 'real promise'), dur: 0.5, ease: ease.enter });
  const pendO = tl.channel('pendO', 0);
  tl.tween(pendO, 1, { at: voice.on(1, 'extra states'), dur: 0.5, ease: ease.enter });
  const tableO = tl.channel('tableO', 0);
  tl.tween(tableO, 1, { at: voice.on(1, 'table'), dur: 0.9, ease: ease.draw });
  [promO, pendO, chunksO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(1) + 0.2, dur: 0.5, ease: ease.enter }));

  // line 2: a row lands as raw text — resolved_model — parsed only when read
  land(C2, voice.on(2, 'when a row') - 0.1);
  setState(C2, MODEL, voice.on(2, 'when a row') + 0.8);
  land(C0, voice.on(2, 'lands'));
  setState(C0, MODEL, voice.on(2, 'lands') + 0.9);
  const focus0 = tl.channel('focus0', 0);
  tl.tween(focus0, 1, { at: voice.on(2, 'raw text'), dur: 0.4, ease: ease.enter });
  const modelO = tl.channel('modelO', 0);
  tl.tween(modelO, 1, { at: voice.on(2, 'resolved model'), dur: 0.4, ease: ease.enter });
  const rawO = tl.channel('rawO', 0);
  tl.tween(rawO, 1, { at: voice.on(2, 'nothing is parsed'), dur: 0.4, ease: ease.enter });
  const reach = tl.channel('reach', 0);
  tl.tween(reach, 1, { at: voice.on(2, 'somebody reads') - 0.2, dur: 0.8, ease: ease.move });
  const readO = tl.channel('readO', 0);
  tl.tween(readO, 1, { at: voice.on(2, 'reads it'), dur: 0.4, ease: ease.enter });
  [modelO, rawO, readO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.enter }));

  // line 3: React reads cell zero — the page stands up with holes
  setState(C0, DONE, voice.on(3, 'reads cell zero'));
  tl.tween(reach, 2, { at: voice.on(3, 'reads cell zero'), dur: 0.8, ease: ease.move });
  const up = tl.channel('up', 0);
  tl.tween(up, 1, { at: voice.on(3, 'page stands up'), dur: 0.9, ease: ease.pop });
  const holes = tl.channel('holes', 0);
  tl.tween(holes, 1, { at: voice.on(3, 'holes'), dur: 0.4, ease: ease.enter });
  tl.tween(holes, 0.5, { at: voice.on(3, 'holes') + 0.5, dur: 0.6, ease: ease.enter });
  const fbO = tl.channel('fbO', 0);
  tl.tween(fbO, 1, { at: voice.on(3, 'fallback'), dur: 0.5, ease: ease.enter });
  tl.tween(fbO, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(focus0, 0, { at: voice.end(3) + 0.2, dur: 0.5, ease: ease.enter });

  // line 4: the section row arrives and its corner pops in
  tl.tween(onTape, 5, { at: voice.on(4, 'keep landing') - 0.2, dur: 0.6, ease: ease.linear });
  land(C1, voice.on(4, 'section row') - 0.2);
  land(C3, voice.on(4, 'arrives') - 0.1);
  land(C4, voice.on(4, 'arrives') + 0.3);
  setState(C1, DONE, voice.on(4, 'its cell settles'));
  setState(C3, DONE, voice.on(4, 'its cell settles') + 0.25);
  setState(C4, DONE, voice.on(4, 'its cell settles') + 0.5);
  const settleO = tl.channel('settleO', 0);
  tl.tween(settleO, 1, { at: voice.on(4, 'settles'), dur: 0.4, ease: ease.enter });
  const secPop = tl.channel('secPop', 0);
  tl.tween(secPop, 1, { at: voice.on(4, 'pops in'), dur: 0.7, ease: ease.pop });
  const noRefO = tl.channel('noRefO', 0);
  tl.tween(noRefO, 1, { at: voice.on(4, 'no refetch'), dur: 0.4, ease: ease.enter });
  [settleO, noRefO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(4) + 0.2, dur: 0.5, ease: ease.enter }));

  // line 5: the import cell began downloading at once
  const focus2 = tl.channel('focus2', 0);
  tl.tween(focus2, 1, { at: voice.on(5, 'import cell'), dur: 0.5, ease: ease.enter });
  setState(C2, MODULE, voice.on(5, 'began downloading'));
  const dl = tl.channel('dl', 0);
  tl.tween(dl, 1, { at: voice.on(5, 'began downloading'), dur: voice.on(6, 'arrives') - voice.on(5, 'began downloading'), ease: ease.linear });
  const scriptO = tl.channel('scriptO', 0);
  tl.tween(scriptO, 1, { at: voice.on(5, 'downloading') - 0.1, dur: 0.5, ease: ease.enter });
  const preO = tl.channel('preO', 0);
  tl.tween(preO, 1, { at: voice.on(5, 'preloads'), dur: 0.4, ease: ease.enter });
  const betO = tl.channel('betO', 0);
  tl.tween(betO, 1, { at: voice.on(5, 'betting'), dur: 0.4, ease: ease.enter });
  [preO, betO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(5) + 0.3, dur: 0.5, ease: ease.enter }));

  // line 6: the script arrives — the reference becomes the real counter, alive
  const arrive = tl.channel('arrive', 0);
  tl.tween(arrive, 1, { at: voice.on(6, 'arrives') - 0.3, dur: 0.9, ease: ease.move });
  setState(C2, DONE, voice.on(6, 'becomes a function'));
  tl.tween(focus2, 0, { at: voice.on(6, 'real counter'), dur: 0.5, ease: ease.enter });
  const alive = tl.channel('alive', 0);
  tl.tween(alive, 1, { at: voice.on(6, 'real counter'), dur: 0.8, ease: ease.pop });
  const click = tl.channel('click', 0);
  tl.tween(click, 1, { at: voice.on(6, 'mounts alive'), dur: 1.0, ease: ease.linear });
  const gifts = tl.channel('gifts', 0);
  tl.tween(gifts, 1, { at: voice.on(6, 'state'), dur: 0.4, ease: ease.enter });
  tl.tween(gifts, 2, { at: voice.on(6, 'clicks'), dur: 0.4, ease: ease.enter });
  tl.tween(gifts, 3, { at: voice.on(6, 'effects'), dur: 0.4, ease: ease.enter });
  tl.tween(gifts, 0, { at: voice.end(6) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(click, 2, { at: voice.on(6, 'clicks') + 0.1, dur: 1.0, ease: ease.linear });

  // line 7: row five arrives last; its value threads into the counter's props
  const focus5 = tl.channel('focus5', 0);
  tl.tween(focus5, 1, { at: voice.on(7, 'promise'), dur: 0.5, ease: ease.enter });
  tl.tween(onTape, 6, { at: voice.on(7, 'its row') - 0.2, dur: 0.4, ease: ease.linear });
  land(C5, voice.on(7, 'arrives last'));
  setState(C5, DONE, voice.on(7, 'its cell settles'));
  const thread = tl.channel('thread', 0);
  tl.tween(thread, 1, { at: voice.on(7, 'threads'), dur: 0.9, ease: ease.draw });
  const nO = tl.channel('nO', 0);
  tl.tween(nO, 1, { at: voice.on(7, 'props'), dur: 0.5, ease: ease.enter });
  const kept = tl.channel('kept', 0);
  tl.tween(kept, 1, { at: voice.on(7, 'kept'), dur: 0.5, ease: ease.pop });
  [focus5, thread, kept].forEach((ch) => tl.tween(ch, 0, { at: voice.end(7) + 0.3, dur: 0.5, ease: ease.enter }));
  const nGone = tl.channel('nGone', 0);
  tl.tween(nGone, 1, { at: voice.at(8) - 0.3, dur: 0.5, ease: ease.enter });

  // line 8: an E row lands — the cell rejects — the nearest error boundary catches it
  tl.tween(onTape, 7, { at: voice.on(8, 'an e row') - 0.5, dur: 0.4, ease: ease.linear });
  land(C6, voice.on(8, 'lands'));
  setState(C6, REJECTED, voice.on(8, 'rejects'));
  const rejO = tl.channel('rejO', 0);
  tl.tween(rejO, 1, { at: voice.on(8, 'rejects'), dur: 0.4, ease: ease.enter });
  const boundary = tl.channel('boundary', 0);
  tl.tween(boundary, 1, { at: voice.on(8, 'error boundary'), dur: 0.7, ease: ease.draw });
  const digO = tl.channel('digO', 0);
  tl.tween(digO, 1, { at: voice.on(8, 'digest'), dur: 0.4, ease: ease.enter });
  const logsO = tl.channel('logsO', 0);
  tl.tween(logsO, 1, { at: voice.on(8, 'server logs'), dur: 0.4, ease: ease.enter });
  [rejO, logsO].forEach((ch) => tl.tween(ch, 0, { at: voice.end(8) + 0.3, dur: 0.5, ease: ease.enter }));

  // line 9: every row found its cell, every cell fed its patch; the trip back
  const feeds = tl.channel('feeds', 0);
  tl.tween(feeds, 1, { at: voice.on(9, 'every row'), dur: 2.4, ease: ease.linear });
  const wake = tl.channel('wake', 0);
  tl.tween(wake, 1, { at: voice.on(9, 'woke up'), dur: 0.8, ease: ease.enter });
  const everyO = tl.channel('everyO', 0);
  tl.tween(everyO, 1, { at: voice.on(9, 'every row'), dur: 0.5, ease: ease.enter });
  const everyO2 = tl.channel('everyO2', 0);
  tl.tween(everyO2, 1, { at: voice.on(9, 'every cell'), dur: 0.5, ease: ease.enter });
  const back = tl.channel('back', 0);
  tl.tween(back, 1, { at: voice.on(9, 'one direction') - 0.1, dur: 1.2, ease: ease.draw });
  const backO = tl.channel('backO', 0);
  tl.tween(backO, 1, { at: voice.on(9, 'trip back') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl,
    cam,
    life,
    fly,
    st,
    strip,
    onTape,
    pageO,
    pageLit,
    buildO,
    bytes,
    cells,
    chunksO,
    promO,
    pendO,
    tableO,
    focus0,
    modelO,
    rawO,
    reach,
    readO,
    up,
    holes,
    fbO,
    settleO,
    secPop,
    noRefO,
    focus2,
    dl,
    scriptO,
    preO,
    betO,
    arrive,
    alive,
    click,
    gifts,
    focus5,
    thread,
    nO,
    kept,
    rejO,
    boundary,
    digO,
    logsO,
    feeds,
    wake,
    everyO,
    everyO2,
    tapeLbl,
    skel,
    nGone,
    back,
    backO,
  };
}
const scene = buildScene();

// --- render ---------------------------------------------------------------------------------------------------------

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const t = life * voice.duration;
  const cells = s.get(S.cells);
  const up = s.get(S.up);
  const alive = s.get(S.alive);
  const nO = s.get(S.nO);
  const boundary = s.get(S.boundary);
  const wake = s.get(S.wake);
  const feeds = s.get(S.feeds);
  const strip = s.get(S.strip);
  const pageO = s.get(S.pageO);
  const pageLit = s.get(S.pageLit);
  const reach = s.get(S.reach);
  const secPop = s.get(S.secPop);
  const holes = s.get(S.holes);
  const arrive = s.get(S.arrive);
  const dl = s.get(S.dl);
  const click = s.get(S.click);
  const gifts = s.get(S.gifts);
  const thread = s.get(S.thread);

  const state = (i: number) => s.get(S.st[i]);
  const fly = (i: number) => s.get(S.fly[i]);
  const focus = [s.get(S.focus2), s.get(S.focus0), 0, 0, 0, s.get(S.focus5), 0];
  const cellsShown = (i: number) => clamp01(cells * 9 - i * 1.1);
  /** How many rows ahead of row i have already left the strip (fractional while flying). */
  const gone = (i: number) => IDS.slice(0, i).reduce((a, _id, j) => a + fly(j), 0);
  const onTape = s.get(S.onTape);
  const stripLeft = onTape - gone(IDS.length);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />

      {/* line 9: every cell feeds its patch — drawn under the page, so each thread disappears into it */}
      {feeds > 0.01 &&
        IDS.map((id, i) => {
          const u = clamp01(feeds * 1.6 - i * 0.1);
          if (u <= 0.01) return null;
          const f = FEEDS[i];
          const col = i === C6 ? C.errorHi : C.tapeHi;
          return (
            <path
              key={id}
              d={`M${cellX(i)} ${CELL.y - 6} C ${cellX(i)} ${CELL.y - 50} ${f.x} ${PAGE.y + PAGE.h + 50} ${f.x} ${PAGE.y + PAGE.h - 4}`}
              fill="none"
              stroke={col}
              strokeWidth={3.5}
              opacity={0.9}
              pathLength={1}
              strokeDasharray={`${u} 1`}
            />
          );
        })}
      {/* the browser page */}
      {pageO > 0.01 && (
        <g opacity={pageO}>
          <ellipse cx={PAGE.x + PAGE.w / 2} cy={PAGE.y + PAGE.h / 2} rx={420} ry={200} fill={`url(#${ID}-gB)`} opacity={0.25 + 0.35 * pageLit + 0.4 * wake} />
          <rect x={PAGE.x} y={PAGE.y + 8} width={PAGE.w} height={PAGE.h} rx={20} fill="#000" opacity={0.35} />
          <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={20} fill="#1b140d" stroke={C.browserHi} strokeWidth={2.5} strokeOpacity={0.5 + 0.5 * pageLit} strokeDasharray={pageLit > 0.5 ? undefined : '10 8'} />
          <path d={`M${PAGE.x} ${PAGE.y + 44} H${PAGE.x + PAGE.w}`} stroke={C.browserHi} strokeOpacity={0.45} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={PAGE.x + 24 + k * 20} cy={PAGE.y + 22} r={6} fill={C.browserHi} opacity={0.6} />
          ))}
          <Txt x={PAGE.x + PAGE.w - 20} y={PAGE.y + 31} text="BROWSER" size={24} weight={800} anchor="end" color={C.browserHi} spacing={2} />
          {up < 0.01 && <Txt x={PAGE.x + PAGE.w / 2} y={PAGE.y + 160} text={pageLit > 0.5 ? 'building…' : 'waiting…'} size={28} weight={600} color={C.muted} o={1 - s.get(S.skel)} />}
          {up < 0.99 && s.get(S.skel) > 0.01 && (
            <g opacity={s.get(S.skel) * (1 - up)}>
              {[0, 1, 2].map((k) => {
                const w = [380, 520, 300][k];
                const sweep = (t * 0.45 + k * 0.2) % 1;
                return (
                  <g key={k}>
                    <rect x={PAGE.x + 40} y={PAGE.y + 90 + k * 52} width={w} height={22} rx={11} fill="#5b6272" opacity={0.35} />
                    <rect x={PAGE.x + 40 + (w - 80) * sweep} y={PAGE.y + 90 + k * 52} width={80} height={22} rx={11} fill="#c3ccd8" opacity={0.25} />
                  </g>
                );
              })}
            </g>
          )}
        </g>
      )}
      <Txt x={PAGE.x + PAGE.w / 2} y={PAGE.y + PAGE.h + 40} text="first bytes land → build" size={28} weight={800} color={C.browserHi} o={s.get(S.buildO)} />

      {/* the page standing up: heading and three holes */}
      {up > 0.01 && (
        <g opacity={clamp01(up * 2)} transform={`translate(${PAGE.x + PAGE.w / 2} ${PAGE.y + 160}) scale(${0.94 + 0.06 * Math.min(1.1, up)}) translate(${-(PAGE.x + PAGE.w / 2)} ${-(PAGE.y + 160)})`}>
          {/* section */}
          <Hole r={P_SEC} t={t} o={1 - secPop} pulse={holes} />
          {secPop > 0.01 && (
            <g opacity={clamp01(secPop)}>
              <rect x={P_SEC.x} y={P_SEC.y} width={P_SEC.w} height={P_SEC.h} rx={12} fill="#2a1f13" stroke={C.browserHi} strokeWidth={2} />
              <Txt x={P_SEC.x + 18} y={P_SEC.y + 42} text="Hello from server" size={26} weight={700} anchor="start" color="#fff1df" />
            </g>
          )}
          {/* counter */}
          <Hole r={P_CNT} t={t} o={1 - alive} pulse={holes} />
          {alive > 0.01 && (
            <g>
              <CounterButton
                id={ID}
                x={P_CNT.x + P_CNT.w / 2}
                y={P_CNT.y + P_CNT.h / 2 - 2}
                s={0.82 * (0.9 + 0.1 * Math.min(1.1, alive))}
                o={clamp01(alive * 2)}
                count={nO > 0.5 ? '42' : '…'}
                press={(click % 1) > 0 && (click % 1) < 0.25 ? Math.sin(((click % 1) / 0.25) * Math.PI) : 0}
              />
              <Ripple x={P_CNT.x + P_CNT.w / 2 + 40} y={P_CNT.y + 40} u={click % 1} color={C.browserHi} r={70} />
              <Cursor x={P_CNT.x + P_CNT.w / 2 + 40 + ((click % 1) < 0.25 ? 0 : 6)} y={P_CNT.y + 44} o={click > 0.01 && click < 1.99 ? clamp01(alive) * clamp01(Math.min(click * 5, (2 - click) * 5)) : 0} />
            </g>
          )}
          {/* the third patch: an error boundary when its row fails */}
          <Hole r={P_ERR} t={t} o={1 - clamp01(boundary * 2)} pulse={holes} />
          {boundary > 0.01 && (
            <g>
              <rect x={P_ERR.x} y={P_ERR.y} width={P_ERR.w} height={P_ERR.h} rx={12} fill="#2a1312" fillOpacity={clamp01(boundary)} stroke={C.errorHi} strokeWidth={3} pathLength={1} strokeDasharray={`${boundary} 1`} />
              <Txt x={P_ERR.x + 18} y={P_ERR.y + 41} text="error boundary" size={26} weight={800} anchor="start" color={C.errorHi} o={seg(boundary, 0.5, 1)} />
              <Txt x={P_ERR.x + P_ERR.w - 18} y={P_ERR.y + 41} text="digest 1f8a" size={26} mono weight={700} anchor="end" color="#ffd9d4" o={s.get(S.digO)} />
            </g>
          )}
        </g>
      )}
      <Txt x={P_SEC.x + P_SEC.w / 2 + 140} y={PAGE.y + PAGE.h + 40} text="fallback until it settles" size={28} weight={800} color={C.muted} o={s.get(S.fbO)} />
      <Txt x={P_ERR.x + P_ERR.w - 18} y={PAGE.y + PAGE.h + 36} text="(an example)" size={22} weight={600} anchor="end" color={C.muted} o={s.get(S.digO)} />
      <Txt x={P_ERR.x} y={PAGE.y + PAGE.h + 40} text="details stay in server logs" size={28} weight={800} anchor="start" color={C.errorHi} o={s.get(S.logsO)} />

      {/* the tape strip feeding in from the left; rows leave from the top and the rest move up */}
      {strip > 0.01 && stripLeft > 0.01 && (
        <g opacity={clamp01(stripLeft)}>
          <rect x={STRIP.x} y={STRIP.y} width={STRIP.w} height={44 + stripLeft * STRIP.step + 6} rx={14} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeOpacity={0.6} strokeWidth={2} opacity={clamp01(strip * 3)} />
          <Txt x={STRIP.x + 18} y={STRIP.y + 30} text="the tape" size={24} weight={800} anchor="start" color={C.tapeHi} o={clamp01(strip * 3) * s.get(S.tapeLbl)} />
          {IDS.map((id, i) => {
            const arrived = clamp01(onTape - i);
            if (fly(i) > 0.001 || arrived <= 0.01) return null;
            return (
              <g key={id} opacity={arrived} transform={`translate(${(1 - arrived) * -60} 0)`}>
                <FlightText x={STRIP.x + 22} y={stripY(i - gone(i))} text={ROWS[i]} size={24} idColor={i === C6 ? C.errorHi : C.tapeHi} />
              </g>
            );
          })}
        </g>
      )}
      {/* the first bytes reaching the page */}
      {s.get(S.bytes) > 0.01 && s.get(S.bytes) < 1 && (
        <circle cx={lerp(STRIP.x + STRIP.w, PAGE.x + 20, s.get(S.bytes))} cy={stripY(0) - 8} r={9} fill={C.tapeHi} />
      )}

      {/* the table of chunks */}
      <Txt x={96} y={CELL.y - 24} text="chunks" size={30} weight={800} anchor="start" color={C.tapeHi} o={s.get(S.chunksO) * (1 - s.get(S.promO))} />
      <Txt x={96} y={CELL.y - 24} text="a chunk = a promise" size={30} weight={800} anchor="start" color={C.tapeHi} o={s.get(S.promO)} />
      {s.get(S.tableO) > 0.01 && (
        <rect x={80} y={CELL.y - 12} width={1120} height={CELL.h + 24} rx={20} fill="none" stroke={C.tapeHi} strokeWidth={2} strokeOpacity={0.6} pathLength={1} strokeDasharray={`${s.get(S.tableO)} 1`} />
      )}
      {IDS.map((id, i) => (
        <Cell key={id} i={i} id={id} o={cellsShown(i)} v={state(i)} t={t} focus={focus[i]} dl={i === C2 ? dl : 0} wake={wake} />
      ))}
      <Txt x={cellX(C6)} y={CELL.y + CELL.h + 36} text="pending" size={24} weight={700} color={C.muted} o={s.get(S.pendO)} />

      {/* rows flying from the tape into their cells */}
      {IDS.map((id, i) => {
        const u = fly(i);
        if (u <= 0.001 || u >= 0.999) return null;
        const x = lerp(STRIP.x + 22, cellX(i) - monoW(ROWS[i].length, 24) / 2, u);
        const y = lerp(stripY(i - gone(i)), CELL.y + 64, u) - Math.sin(Math.PI * u) * 40;
        return (
          <g key={id}>
            <rect x={x - 8} y={y - 24} width={monoW(ROWS[i].length, 24) + 16} height={34} rx={8} fill="#0f3527" stroke={i === C6 ? C.errorHi : C.tapeHi} strokeWidth={2} />
            <FlightText x={x} y={y} text={ROWS[i]} size={24} idColor={i === C6 ? C.errorHi : C.tapeHi} />
          </g>
        );
      })}

      {/* line 2: labels on cell 0, and the reader */}
      <Txt x={cellX(C0)} y={CELL.y - 24} text="resolved_model" size={26} mono weight={700} color={C.markerHi} o={s.get(S.modelO)} />
      <Txt x={cellX(C1) + 110} y={CELL.y - 24} text="raw text, not parsed" size={26} weight={700} anchor="start" color={TEXT} o={s.get(S.rawO) * (1 - s.get(S.readO))} />
      <Txt x={cellX(C1) + 110} y={CELL.y - 24} text="parsed when read" size={26} weight={700} anchor="start" color={C.tapeHi} o={s.get(S.readO)} />
      {reach > 0.01 && reach < 2 && (
        <g opacity={reach <= 1 ? clamp01(reach * 2) : clamp01((2 - reach) * 2)}>
          <path
            d={`M${P_SEC.x + 20} ${PAGE.y + PAGE.h} C ${P_SEC.x + 10} ${CELL.y - 40} ${cellX(C0)} ${PAGE.y + PAGE.h + 30} ${cellX(C0)} ${CELL.y - 8}`}
            fill="none"
            stroke={C.browserHi}
            strokeWidth={3.5}
            pathLength={1}
            strokeDasharray={`${Math.min(1, reach)} 1`}
          />
        </g>
      )}

      {/* line 4 */}
      <Txt x={cellX(C1)} y={CELL.y - 24} text="section (row 1) settles" size={28} weight={800} color={C.tapeHi} o={s.get(S.settleO)} />
      <Txt x={cellX(C4) + 40} y={CELL.y - 24} text="no refetch" size={28} weight={800} color={TEXT} o={s.get(S.noRefO)} />

      {/* line 5: the import cell downloads the counter's script */}
      <Txt x={cellX(C2) + 4} y={CELL.y - 24} text="cell 2: import" size={28} weight={800} anchor="start" color={C.browserHi} o={s.get(S.focus2) * (1 - s.get(S.alive))} />
      {s.get(S.scriptO) > 0.01 && arrive < 1 && (
        <g>
          {arrive <= 0.01 && (
            <path
              d={`M${cellX(C2) + 60} ${CELL.y + 20} C ${700} ${CELL.y - 60} ${SCRIPT.x - 60} ${SCRIPT.y + 120} ${SCRIPT.x} ${SCRIPT.y + 46}`}
              fill="none"
              stroke={C.browserHi}
              strokeWidth={3}
              strokeDasharray="8 8"
              strokeDashoffset={-t * 40}
              opacity={s.get(S.scriptO) * 0.8}
            />
          )}
          <g transform={`translate(${lerp(SCRIPT.x, cellX(C2), arrive)} ${lerp(SCRIPT.y, CELL.y + 50, arrive)}) scale(${1 - 0.5 * arrive})`} opacity={s.get(S.scriptO) * (1 - seg(arrive, 0.8, 1))}>
            <FileCard x={0} y={0} w={200} h={86} color={C.browserHi}>
              <Txt x={0} y={-6} text="chunk-c3.js" size={22} mono weight={700} color={C.browserHi} />
              <rect x={-60} y={14} width={120} height={10} rx={5} fill="#3a2a1a" />
              <rect x={-60} y={14} width={120 * dl} height={10} rx={5} fill={C.browserHi} />
            </FileCard>
          </g>
        </g>
      )}
      <Txt x={SCRIPT.x} y={SCRIPT.y + 92} text="preload now" size={28} weight={800} color={C.browserHi} o={s.get(S.preO)} />
      <Txt x={SCRIPT.x} y={SCRIPT.y + 128} text="a bet it will be needed" size={24} weight={700} color={C.muted} o={s.get(S.betO)} />
      <Txt x={SCRIPT.x} y={SCRIPT.y - 64} text="file name: an example" size={22} weight={600} color={C.muted} o={s.get(S.scriptO) * (1 - seg(arrive, 0, 0.5))} />

      {/* line 6: what a server component had to give up */}
      {['state', 'clicks', 'effects'].map((g, k) => (
        <Txt key={g} x={PAGE.x + PAGE.w + 34} y={P_CNT.y + 8 + k * 40} text={g} size={30} weight={800} anchor="start" color={C.browserHi} o={clamp01(gifts - k)} />
      ))}

      {/* line 7: the late value threads into the counter's props */}
      {thread > 0.01 && (
        <path
          d={`M${cellX(C5)} ${CELL.y - 8} C ${cellX(C5)} ${CELL.y - 70} ${P_CNT.x + P_CNT.w - 60} ${PAGE.y + PAGE.h + 40} ${P_CNT.x + P_CNT.w - 60} ${P_CNT.y + P_CNT.h}`}
          fill="none"
          stroke={C.tapeHi}
          strokeWidth={4}
          pathLength={1}
          strokeDasharray={`${thread} 1`}
        />
      )}
      <Txt x={PAGE.x + PAGE.w + 34} y={P_CNT.y + 48} text="n = 42" size={34} mono weight={800} anchor="start" color={C.tapeHi} o={nO * (1 - s.get(S.nGone))} />
      <Txt x={PAGE.x + PAGE.w + 34} y={P_CNT.y + 82} text="(example)" size={22} weight={600} anchor="start" color={C.muted} o={nO * (1 - s.get(S.nGone))} />
      <Txt x={cellX(C5)} y={CELL.y - 24} text="$@5" size={30} mono weight={800} color={C.markerHi} o={s.get(S.focus5) * (1 - seg(fly(C5), 0.6, 1))} />
      <Txt x={cellX(C5)} y={CELL.y - 24} text="5:42" size={28} mono weight={800} color={C.tapeHi} o={s.get(S.focus5) * seg(fly(C5), 0.6, 1)} />

      {/* line 8 */}
      <Txt x={cellX(C6)} y={CELL.y - 24} text="rejected" size={28} weight={800} color={C.errorHi} o={s.get(S.rejO)} />

      <Txt x={PAGE.x + PAGE.w + 34} y={P_CNT.y + 20} text="row → cell" size={30} weight={800} anchor="start" color={C.tapeHi} o={s.get(S.everyO)} />
      <Txt x={PAGE.x + PAGE.w + 34} y={P_CNT.y + 62} text="cell → patch" size={30} weight={800} anchor="start" color={C.browserHi} o={s.get(S.everyO2)} />
      {s.get(S.back) > 0.01 && (
        <g>
          <path d={`M1160 ${CELL.y + CELL.h + 30} C 900 ${CELL.y + CELL.h + 70} 400 ${CELL.y + CELL.h + 70} 140 ${CELL.y + CELL.h + 34}`} fill="none" stroke={C.serverHi} strokeWidth={4} pathLength={1} strokeDasharray={`${s.get(S.back)} 1`} />
          {s.get(S.back) > 0.95 && <path d={`M158 ${CELL.y + CELL.h + 22} L140 ${CELL.y + CELL.h + 34} L160 ${CELL.y + CELL.h + 44}`} fill="none" stroke={C.serverHi} strokeWidth={4} strokeLinejoin="round" />}
          <Txt x={640} y={CELL.y + CELL.h + 96} text="the trip back" size={28} weight={800} color={C.serverHi} o={s.get(S.backO)} />
        </g>
      )}
    </Camera>
  );
}

/** A hole in the page: a dashed box with a grey fallback shimmer. */
function Hole({ r, t, o, pulse }: { r: { x: number; y: number; w: number; h: number }; t: number; o: number; pulse: number }) {
  if (o <= 0.01) return null;
  const sweep = (t * 0.6) % 1;
  return (
    <g opacity={o}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill={C.markerHi} fillOpacity={0.05 + 0.12 * pulse} stroke={C.markerHi} strokeWidth={2.5} strokeDasharray="9 7" />
      <rect x={r.x + 16} y={r.y + r.h / 2 - 8} width={r.w - 32} height={16} rx={8} fill="#5b6272" opacity={0.5} />
      <rect x={r.x + 16 + (r.w - 92) * sweep} y={r.y + r.h / 2 - 8} width={60} height={16} rx={8} fill="#c3ccd8" opacity={0.35} />
    </g>
  );
}

/** One chunk: its id, and its state drawn in place. */
function Cell({ i, id, o, v, t, focus, dl, wake }: { i: number; id: number; o: number; v: number; t: number; focus: number; dl: number; wake: number }) {
  if (o <= 0.01) return null;
  const x = cellX(i);
  const y = CELL.y;
  const st = Math.round(v);
  const pop = 1 + 0.08 * Math.sin(Math.PI * clamp01(Math.abs(v - st) * 2));
  const col = st === DONE ? C.tapeHi : st === REJECTED ? C.errorHi : st === MODULE ? C.browserHi : st === MODEL ? C.markerHi : C.neutral;
  const fill = st === DONE ? '#0f3527' : st === REJECTED ? '#2a1312' : st === MODULE ? '#2b1d10' : '#141b26';
  const cx = x;
  const cy = y + 70;
  return (
    <g opacity={o} transform={`translate(${x} ${y + CELL.h / 2}) scale(${pop}) translate(${-x} ${-(y + CELL.h / 2)})`}>
      {(focus > 0.01 || (wake > 0 && st === DONE)) && <ellipse cx={x} cy={y + CELL.h / 2} rx={110} ry={90} fill={`url(#${ID}-g${st === DONE ? 'T' : st === MODULE ? 'B' : 'A'})`} opacity={Math.max(focus, wake * 0.5)} />}
      <rect x={x - CELL.w / 2} y={y + 7} width={CELL.w} height={CELL.h} rx={16} fill="#000" opacity={0.35} />
      <rect x={x - CELL.w / 2} y={y} width={CELL.w} height={CELL.h} rx={16} fill={fill} stroke={col} strokeWidth={2.5 + 1.5 * focus} />
      <text x={x - CELL.w / 2 + 14} y={y + 38} fontSize={30} fontWeight={800} fill={col} style={{ fontFamily: FONT.mono }}>
        {id.toString(16)}
      </text>
      {st === PENDING && (
        <g>
          <circle cx={cx + 24} cy={cy - 4} r={20} fill="none" stroke={C.neutral} strokeOpacity={0.25} strokeWidth={5} />
          <path d={arc(cx + 24, cy - 4, 20, t * 4 + i, t * 4 + i + 1.6)} fill="none" stroke={C.neutral} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
      {st === MODEL && <Txt x={x - CELL.w / 2 + 14} y={cy + 20} text={RAW[i]} size={20} mono weight={600} anchor="start" color={C.muted} />}
      {st === MODEL && <rect x={x - CELL.w / 2 + 14} y={cy - 12} width={CELL.w - 28} height={8} rx={4} fill={C.markerHi} opacity={0.4} />}
      {st === MODULE && (
        <g>
          <circle cx={cx + 24} cy={cy - 4} r={20} fill="none" stroke={C.browserHi} strokeOpacity={0.25} strokeWidth={5} />
          <path d={arc(cx + 24, cy - 4, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, dl))} fill="none" stroke={C.browserHi} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${cx + 24} ${cy - 14} v16 m-7 -7 l7 7 l7 -7`} fill="none" stroke={C.browserHi} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {st === DONE && <path d={`M${cx + 8} ${cy - 4} l11 11 l22 -24`} fill="none" stroke={C.tapeHi} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />}
      {st === REJECTED && (
        <g stroke={C.errorHi} strokeWidth={6} strokeLinecap="round">
          <path d={`M${cx + 10} ${cy - 20} l26 26 M${cx + 36} ${cy - 20} l-26 26`} />
        </g>
      )}
      {i === C2 && st === DONE && <Txt x={x - CELL.w / 2 + 22} y={cy + 14} text="ƒ" size={34} weight={800} anchor="start" color={C.browserHi} />}
    </g>
  );
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + Math.cos(a0) * r;
  const y0 = cy + Math.sin(a0) * r;
  const x1 = cx + Math.cos(a1) * r;
  const y1 = cy + Math.sin(a1) * r;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

export const vizScene = () => scene;
