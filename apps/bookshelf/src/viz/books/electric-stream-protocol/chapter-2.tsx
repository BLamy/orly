// Electric Stream Protocol, chapter 2: one event passes a gate, becomes cell 0043, and three views grow out of it.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  Backdrop,
  Cell,
  Cross,
  DARK,
  Defs,
  Door,
  GREEN_LIT,
  Glow,
  INK,
  MONO,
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

const ID = 'electric-stream-protocol-2';
const voice = voiceTrack(recording);

const TY = 450;
const S = 96;
const P = 110;
const cellX = (n: number) => 640 + (n - 43) * P; // n is the offset
const FIRST = 39;
const LAST_SLOT = 47;
const DOOR = { x: 640, y: 196 };
const CARD_W = 200;
const CARD_H = 116;
const VIEWS = [
  { x: 250, kind: 'screen' as const, name: 'screen' },
  { x: 640, kind: 'audit' as const, name: 'audit trail' },
  { x: 1030, kind: 'replay' as const, name: 'replay' },
];
const PANEL_W = 300;
const PANEL_H = 210;
const PANEL_Y = 215;
const AUDIT_ROWS = ['0041 created', '0042 edited', '0043 message'];
const STATE_ROWS = ['title: Draft', 'status: open', 'owner: Ana'];

// fragments for the crumbling panel
const FRAGS = Array.from({ length: 24 }, (_, i) => {
  const cx = (i % 6) - 2.5;
  const cy = Math.floor(i / 6) - 1.5;
  const h = Math.sin(i * 12.9898) * 43758.5453;
  const r = h - Math.floor(h);
  return { cx, cy, r };
});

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

  // the event card: x position and stamp
  const cardX = ch('cardX', -140);
  go(cardX, 330, 0.2, 2.2, ease.move);
  go(cardX, 470, voice.on(0, 'enters'), 1.0, ease.move);
  go(cardX, 880, voice.on(1, 'accept'), 1.1, ease.move);
  const stamp = ch('stamp');
  go(stamp, 1, voice.on(0, 'gets a name'), 0.5, ease.pop);
  const doorOn = ch('doorOn', 0.35);
  go(doorOn, 1, voice.on(0, 'dispatch door'), 0.5);
  go(doorOn, 0, voice.at(2) + 0.6, 0.6, ease.move);
  const doorName = ch('doorName');
  go(doorName, 1, voice.on(0, 'dispatch door'), 0.5);
  go(doorName, 0, voice.at(2) + 0.6, 0.5, ease.move);
  const exampleTag = ch('exampleTag');
  go(exampleTag, 1, voice.on(0, 'example'), 0.5);
  go(exampleTag, 0, voice.at(2) + 0.6, 0.5, ease.move);
  const scanOn = ch('scanOn');
  go(scanOn, 1, voice.at(1), 0.5);
  go(scanOn, 0, voice.at(2) + 0.4, 0.4);
  const accept = ch('accept');
  go(accept, 1, voice.on(1, 'accept'), 0.5, ease.pop);
  const acceptName = span('acceptName', voice.on(1, 'accept'), voice.on(2, 'appended') - 0.1, 0.4, 0.4);
  const bad = ch('bad'); // 0 → 1 the rejected copy flies in, 1 → 2 bounces back
  go(bad, 1, voice.on(1, 'reject') - 0.5, 0.75, ease.move);
  go(bad, 2, voice.on(1, 'reject') + 0.3, 0.9, ease.enter);
  const badOut = ch('badOut');
  go(badOut, 1, voice.end(1) + 0.2, 0.6, ease.move);
  const badCross = ch('badCross');
  go(badCross, 1, voice.on(1, 'reject') + 0.2, 0.5, ease.draw);

  // line 2: into the tape
  const land = ch('land');
  go(land, 1, voice.on(2, 'appended'), 1.0, ease.move);
  const session = span('session', voice.on(2, 'once'), voice.end(2) + 0.3, 0.5, 0.5);
  const record = span('record', voice.on(2, 'offset'), voice.end(2) + 0.3, 0.6, 0.5);
  const bytes = ch('bytes');
  go(bytes, 1, voice.on(2, 'bytes'), 0.9, ease.linear);
  const ring = ch('ring');
  go(ring, 1, voice.on(2, 'durable record'), 0.6);
  const rays = ch('rays');
  go(rays, 1, voice.on(2, 'reads that record'), 0.9, ease.draw);
  go(rays, 0, voice.at(3) + 0.2, 0.5, ease.move);

  // line 3: three views
  const defn = span('defn', voice.on(3, 'projection'), voice.end(4) + 0.3, 0.5, 0.5);
  const v0 = ch('v0');
  go(v0, 1, voice.on(3, 'current screen'), 0.8, ease.move);
  const v1 = ch('v1');
  go(v1, 1, voice.on(3, 'audit trail'), 0.8, ease.move);
  const v2 = ch('v2');
  go(v2, 1, voice.on(3, 'replay'), 0.8, ease.move);
  const replayFill = ch('replayFill');
  go(replayFill, 1, voice.on(3, 'replay') + 0.6, 1.8, ease.linear);
  const viewsOut = ch('viewsOut');
  go(viewsOut, 1, voice.end(4) + 0.3, 0.6, ease.move);

  // line 4: delete, rebuild, retention
  const crumble = ch('crumble');
  go(crumble, 1, voice.on(4, 'deleted'), 1.0, ease.enter);
  const rebuild = ch('rebuild');
  go(rebuild, 1, voice.on(4, 'rebuild'), 1.0, ease.linear);
  const clock = ch('clock');
  go(clock, 1, voice.on(4, 'retention'), 0.5, ease.pop);
  go(clock, 0, voice.end(4) + 0.3, 0.5, ease.move);
  const clockHand = ch('clockHand');
  go(clockHand, 1, voice.on(4, 'retention'), 2.6, ease.linear);
  const dropped = ch('dropped');
  go(dropped, 1, voice.on(4, 'dropped') - 0.6, 0.9, ease.move);
  const dropCross = span('dropCross', voice.on(4, 'dropped'), voice.end(4) + 0.3, 0.5, 0.5);

  // line 5: two runs
  const runs = span('runs', voice.on(5, 'test'), voice.end(5) + 0.3, 0.9, 0.6);
  const runFill = ch('runFill'); // 0..3 events applied
  go(runFill, 3, voice.on(5, 'apply'), 2.2, ease.linear);
  const equal = span('equal', voice.on(5, 'same state'), voice.end(5) + 0.3, 0.5, 0.6);
  const runTag = span('runTag', voice.on(5, 'apply'), voice.end(5) + 0.3, 0.5, 0.6);

  // line 6: the final shape
  const fin = ch('fin');
  go(fin, 1, voice.at(6) + 0.1, 0.9, ease.move);
  const w0 = ch('w0');
  go(w0, 1, voice.on(6, 'append once'), 0.5);
  const w1 = ch('w1');
  go(w1, 1, voice.on(6, 'derive'), 0.5);
  const w2 = ch('w2');
  go(w2, 1, voice.on(6, 'prove'), 0.5);
  const shot = ch('shot');
  go(shot, 1, voice.on(6, 'screenshot'), 0.5, ease.pop);
  go(shot, 0, voice.on(6, 'history'), 0.6, ease.move);
  const shotCross = ch('shotCross');
  go(shotCross, 1, voice.on(6, 'not a') + 0.2, 0.5, ease.draw);
  const history = ch('history');
  go(history, 1, voice.on(6, 'history'), 1.3, ease.move);

  return {
    tl, life, cardX, stamp, doorOn, doorName, exampleTag, scanOn, accept, acceptName, bad, badOut, badCross, land, session, record,
    bytes, ring, rays, defn, v0, v1, v2, replayFill, viewsOut, crumble, rebuild, clock, clockHand, dropped, dropCross, runs, runFill,
    equal, runTag, fin, w0, w1, w2, shot, shotCross, history,
  };
}
const scene = buildScene();

/** The event card: a big white-edged card, blank until it is named. */
function EventCard({ x, y, w = CARD_W, h = CARD_H, stamp, opacity = 1, wrong = false }: { x: number; y: number; w?: number; h?: number; stamp: number; opacity?: number; wrong?: boolean }) {
  if (opacity <= 0.01) return null;
  const edge = wrong ? TROUBLE : BLUE_LIT;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={y - h / 2 + 6} width={w} height={h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={14} fill="#1b2a52" stroke={edge} strokeWidth={3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h * 0.4} rx={14} fill="#fff" opacity={0.07} />
      {stamp < 1 && (
        <g opacity={1 - stamp}>
          {[-22, 0, 22].map((dy, i) => (
            <rect key={dy} x={x - w / 2 + 22} y={y + dy - 4} width={(w - 44) * (i === 2 ? 0.55 : 1)} height={8} rx={4} fill={SOFT} opacity={0.35} />
          ))}
        </g>
      )}
      {stamp > 0 && (
        <g opacity={clamp(stamp * 1.5)} transform={`translate(${x} ${y}) scale(${lerp(1.25, 1, clamp(stamp))})`}>
          <text x={0} y={-4} fontSize={36} fill="#fff" textAnchor="middle" fontFamily={MONO} fontWeight={800}>
            evt-43
          </text>
          <text x={0} y={32} fontSize={22} fill={wrong ? TROUBLE : BLUE_LIT} textAnchor="middle" fontFamily={MONO} fontWeight={600}>
            {wrong ? 'type: ???' : 'type: message'}
          </text>
        </g>
      )}
    </g>
  );
}

/** One view panel; `grow` 0..1 rises it out of the tape. */
function Panel({ x, y, kind, name, grow, opacity = 1, scale = 1, t, replayFill, rows = 3, header }: { x: number; y: number; kind: 'screen' | 'audit' | 'replay'; name: string; grow: number; opacity?: number; scale?: number; t: number; replayFill: number; rows?: number; header?: { text: string; color: string } }) {
  if (grow <= 0.01 || opacity <= 0.01) return null;
  const w = PANEL_W;
  const h = PANEL_H;
  const u = smooth(grow);
  const body: ReactNode[] = [];
  if (kind === 'screen') {
    body.push(<rect key="b1" x={-120} y={-44} width={150} height={36} rx={18} fill="#2a3b66" />);
    body.push(<rect key="b2" x={-30} y={4} width={150} height={36} rx={18} fill={BLUE} opacity={0.5 + 0.5 * clamp(grow * 2 - 1)} />);
    body.push(
      <text key="t2" x={45} y={30} fontSize={22} fill="#fff" textAnchor="middle" fontFamily={MONO} fontWeight={700} opacity={clamp(grow * 2 - 1)}>
        evt-43
      </text>,
    );
    body.push(<circle key="c" cx={-120} cy={70} r={6} fill={GREEN_LIT} opacity={0.5 + 0.5 * wave(t, 1.6)} />);
  } else if (kind === 'audit') {
    for (let i = 0; i < rows; i++) {
      body.push(
        <text key={i} x={-124} y={-34 + i * 40} fontSize={23} fill={i === 2 ? '#fff' : SOFT} fontFamily={MONO} fontWeight={i === 2 ? 700 : 500}>
          {AUDIT_ROWS[i]}
        </text>,
      );
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const lit = clamp(replayFill * 5 - i);
      body.push(<rect key={`m${i}`} x={-125 + i * 52} y={-50} width={44} height={34} rx={6} fill={BLUE} opacity={0.35 + 0.65 * lit} stroke={BLUE_LIT} strokeWidth={1.2} />);
    }
    body.push(<rect key="st" x={-125} y={2} width={252} height={70} rx={10} fill="none" stroke={SOFT} strokeOpacity={0.6} strokeWidth={2} />);
    body.push(<rect key="sf" x={-117} y={10} width={236 * replayFill} height={54} rx={7} fill={GREEN_LIT} opacity={0.6} />);
    body.push(
      <text key="sl" x={0} y={46} fontSize={22} fill="#fff" textAnchor="middle" fontFamily={MONO} fontWeight={700} style={{ paintOrder: 'stroke', stroke: DARK, strokeWidth: 4 }}>
        fresh state
      </text>,
    );
  }
  return (
    <g transform={`translate(${x} ${lerp(TY, y, u)}) scale(${scale * lerp(0.3, 1, u)})`} opacity={opacity * clamp(grow * 2)}>
      <rect x={-w / 2} y={-h / 2 + 6} width={w} height={h} rx={16} fill="#000" opacity={0.35} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill="#121c38" stroke={BLUE_LIT} strokeOpacity={0.55} strokeWidth={2} />
      <rect x={-w / 2} y={-h / 2} width={w} height={44} rx={16} fill="#1f2d55" />
      <text x={0} y={-h / 2 + 31} fontSize={26} fill={header?.color ?? INK} textAnchor="middle" fontFamily="inherit" fontWeight={700}>
        {header?.text ?? name}
      </text>
      <g transform="translate(0 18)">{body}</g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = g(scene.life);
  const breath = wave(t, 2.2);

  const land = g(scene.land);
  const dropped = g(scene.dropped);
  const history = g(scene.history);
  const fin = g(scene.fin);

  // tape cells
  const cells: ReactNode[] = [];
  for (let n = FIRST; n <= LAST_SLOT; n++) {
    const x = cellX(n);
    if (n > 43 || (n === 43 && land < 1)) {
      cells.push(<Slot key={`s${n}`} x={x} y={TY} size={S} opacity={n === 43 ? 1 - land : 1} />);
      if (n > 43) continue;
    }
    if (n === 43) continue; // drawn with the card
    const gone = n <= 40 ? dropped : 0;
    if (gone > 0) cells.push(<Slot key={`d${n}`} x={x} y={TY} size={S} opacity={gone} color={SOFT} />);
    const wavePulse = history > 0 && history < 1 ? clamp(1 - Math.abs(history * 6 - (n - FIRST)) / 1.2) : 0;
    cells.push(<Cell key={n} id={ID} x={x} y={TY - wavePulse * 8} size={S} label={off(n)} opacity={1 - gone} textSize={28} color={BLUE} />);
  }

  // the card's path: through the door, then down into 0043
  const cardX = g(scene.cardX);
  const stamp = g(scene.stamp);
  const accept = g(scene.accept);
  const ul = smooth(land);
  const cX = lerp(cardX, cellX(43), ul);
  const cY = lerp(DOOR.y, TY, ul) - Math.sin(ul * Math.PI) * 40;
  const cW = lerp(CARD_W, S, ul);
  const cH = lerp(CARD_H, S, ul);
  const ring = g(scene.ring);
  const rays = g(scene.rays);
  const hist = history > 0 && history < 1 ? clamp(1 - Math.abs(history * 6 - 4) / 1.2) : 0;

  // the rejected copy
  const bad = g(scene.bad);
  const badX = bad <= 1 ? lerp(-140, 470, smooth(bad)) : lerp(470, 290, smooth(bad - 1));
  const badOp = (bad > 0 ? 1 : 0) * (1 - g(scene.badOut));

  // views
  const vOut = g(scene.viewsOut);
  const v = [g(scene.v0), g(scene.v1), g(scene.v2)];
  const crumble = g(scene.crumble);
  const rebuild = g(scene.rebuild);
  const replayFill = g(scene.replayFill);
  const finY = PANEL_Y - 10;

  // line 5: runs
  const runs = g(scene.runs);
  const runFill = g(scene.runFill);

  const doorOn = g(scene.doorOn);
  const scanOn = g(scene.scanOn);
  const doorLight = accept > 0 && bad < 1.0 ? 'green' : bad >= 0.95 && bad < 2 ? 'red' : 'blue';

  return (
    <g>
      <Defs id={ID} />
      <Backdrop id={ID} cy={300} />

      <TapeBand id={ID} x0={120} x1={1180} y={TY} h={S + 40} lit={1} phase={t} shine={0.4 + 0.6 * history} />
      {cells}

      {/* the dispatch door */}
      <Door id={ID} x={DOOR.x} y={DOOR.y} w={224} h={196} opacity={doorOn} scan={t * 0.5 * scanOn} light={scanOn > 0 ? 1 : doorOn * 0.4} lightColor={doorLight} />
      <Txt x={DOOR.x} y={DOOR.y + 140} size={28} color={SOFT} opacity={g(scene.doorName)}>
        dispatch door
      </Txt>
      <Tag x={DOOR.x + 120} y={DOOR.y + 138} anchor="start" text="our example design" opacity={g(scene.exampleTag)} />

      {/* rejected copy */}
      {badOp > 0.01 && (
        <g>
          <EventCard x={badX} y={DOOR.y} stamp={1} wrong opacity={badOp} />
          <Cross x={badX} y={DOOR.y} r={30} p={g(scene.badCross)} opacity={badOp} />
          <Txt x={Math.max(250, badX)} y={DOOR.y - 82} size={28} color={TROUBLE} opacity={badOp * clamp(g(scene.badCross) * 2)}>
            reject: wrong content type
          </Txt>
        </g>
      )}

      {/* durable record glow and rays */}
      {land >= 1 && <Glow id={ID} x={cellX(43)} y={TY} r={110 + 14 * breath} color="blue" opacity={ring * (1 - fin * 0.4)} />}
      {rays > 0.01 &&
        Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI + (i / 8) * Math.PI;
          const L = 90 + 380 * rays;
          return <line key={i} x1={cellX(43) + Math.cos(a) * 64} y1={TY + Math.sin(a) * 64} x2={cellX(43) + Math.cos(a) * L} y2={TY + Math.sin(a) * L * 0.75} stroke={BLUE_LIT} strokeWidth={2.5} opacity={0.7 * (1 - rays * 0.5)} strokeDasharray="6 8" />;
        })}

      {/* the event: card, then cell 0043 */}
      {land < 1 ? (
        <g>
          <EventCard x={cX} y={cY} w={cW} h={cH} stamp={stamp * (1 - ul)} />
          {land > 0 && <Cell id={ID} x={cX} y={cY} size={S} label="0043" opacity={ul} scale={cW / S} textSize={28} />}
          <Tick x={cX + cW / 2 - 6} y={cY - cH / 2 + 4} r={22} p={accept} opacity={1 - ul} />
          <Txt x={880} y={DOOR.y - 82} size={30} color={RIGHT} opacity={g(scene.acceptName)}>
            accept
          </Txt>
        </g>
      ) : (
        <Cell id={ID} x={cellX(43)} y={TY - hist * 8} size={S} label="0043" textSize={28} color={BLUE} rim={ring > 0 ? '#ffffff' : BLUE_LIT} />
      )}

      {/* once per writer session; offset and bytes */}
      <Txt x={cellX(43)} y={TY - 72} size={28} color={AMBER_LIT} opacity={g(scene.session)}>
        once per writer session
      </Txt>
      {g(scene.record) > 0.01 && (
        <g opacity={g(scene.record)}>
          <Txt x={560} y={186} size={30} anchor="end" color={SOFT}>
            offset
          </Txt>
          <Txt x={590} y={200} size={92} anchor="start" weight={800} mono color={INK}>
            0043
          </Txt>
          <Txt x={560} y={278} size={30} anchor="end" color={SOFT} opacity={clamp(g(scene.bytes) * 4)}>
            bytes
          </Txt>
          <Txt x={590} y={280} size={30} anchor="start" mono color={BLUE_LIT} opacity={clamp(g(scene.bytes) * 4)}>
            {'7b 22 74 65 78 74 22 7d'.slice(0, Math.round(23 * g(scene.bytes)))}
          </Txt>
          <Tag x={1100} y={190} text="example values" />
        </g>
      )}

      {/* views grow out of the tape */}
      <Txt x={640} y={78} size={28} color={SOFT} opacity={g(scene.defn)}>
        projection = a view built from events
      </Txt>
      {VIEWS.map((vw, i) => {
        const grow = v[i];
        if (grow <= 0.01 || vOut >= 1) return null;
        const feed = (
          <line key={`f${i}`} x1={cellX(43)} y1={TY - S / 2} x2={vw.x} y2={PANEL_Y + PANEL_H / 2} stroke={BLUE_LIT} strokeWidth={2.5} strokeDasharray="6 8" strokeDashoffset={-t * 30} opacity={0.75 * clamp(grow * 2) * (1 - vOut)} />
        );
        if (vw.kind === 'audit' && crumble > 0) {
          const regrow = rebuild;
          return (
            <g key={i}>
              {feed}
              {crumble < 1 &&
                FRAGS.map((f, k) => (
                  <rect key={k} x={vw.x + f.cx * 50 - 22} y={PANEL_Y + f.cy * 52 - 22 + crumble * crumble * (160 + 120 * f.r)} width={44} height={46} rx={4} fill="#1f2d55" stroke={BLUE_LIT} strokeOpacity={0.4} transform={`rotate(${crumble * (f.r - 0.5) * 70} ${vw.x + f.cx * 50} ${PANEL_Y + f.cy * 52})`} opacity={1 - crumble} />
                ))}
              {crumble > 0.3 && regrow <= 0 && (
                <Txt x={vw.x} y={PANEL_Y + 10} size={30} color={TROUBLE} opacity={clamp((crumble - 0.3) * 3)}>
                  deleted
                </Txt>
              )}
              {regrow > 0 && (
                <Panel x={vw.x} y={PANEL_Y} kind="audit" name={vw.name} grow={1} t={t} replayFill={0} rows={Math.min(3, Math.floor(regrow * 3.2))} header={{ text: 'rebuilt', color: GREEN_LIT }} opacity={(1 - vOut) * clamp(regrow * 3)} />
              )}
              {regrow > 0 && regrow < 1 && <path d={`M${vw.x} ${TY - S / 2 - 6}V${lerp(TY - S / 2 - 6, PANEL_Y + PANEL_H / 2 + 8, regrow)}`} stroke={GREEN_LIT} strokeWidth={5} strokeLinecap="round" />}
            </g>
          );
        }
        return (
          <g key={i}>
            {feed}
            <Panel x={vw.x} y={PANEL_Y} kind={vw.kind} name={vw.name} grow={grow} t={t} replayFill={replayFill} opacity={1 - vOut} />
          </g>
        );
      })}
      {g(scene.clock) > 0.01 && (
        <g opacity={g(scene.clock)}>
          <circle cx={cellX(39) + 6} cy={TY - 96} r={22} fill={DARK} stroke={SOFT} strokeWidth={3} />
          <line x1={cellX(39) + 6} y1={TY - 96} x2={cellX(39) + 6 + Math.sin(g(scene.clockHand) * Math.PI * 4) * 15} y2={TY - 96 - Math.cos(g(scene.clockHand) * Math.PI * 4) * 15} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <Txt x={cellX(39) + 40} y={TY - 86} size={28} anchor="start" color={SOFT}>
            retention
          </Txt>
        </g>
      )}
      <Cross x={640} y={PANEL_Y + PANEL_H / 2 + 50} r={22} p={g(scene.dropCross)} />
      {g(scene.dropCross) > 0.01 && (
        <Txt x={680} y={PANEL_Y + PANEL_H / 2 + 60} size={26} anchor="start" color={TROUBLE} opacity={g(scene.dropCross)}>
          events dropped
        </Txt>
      )}

      {/* line 5: two runs, same events, same state */}
      {runs > 0.01 &&
        [350, 930].map((cx, k) => {
          const lift = smooth(runs);
          return (
            <g key={k} opacity={clamp(runs * 2)}>

              {[41, 42, 43].map((n, j) => {
                const applied = clamp(runFill - j);
                const fromX = cellX(n);
                const x = lerp(fromX, cx + (j - 1) * 92, lift);
                const y = lerp(TY, 120, lift) + applied * 50;
                return <Cell key={n} id={ID} x={x} y={y} size={72} label={off(n)} textSize={20} opacity={1 - clamp(applied * 2.2)} />;
              })}
              <rect x={cx - 160} y={186} width={320} height={176} rx={14} fill="#121c38" stroke={GREEN_LIT} strokeOpacity={0.6} strokeWidth={2} />
              <rect x={cx - 160} y={186} width={320} height={42} rx={14} fill="#1f3a34" />
              <text x={cx} y={216} fontSize={27} fill={INK} textAnchor="middle" fontWeight={800}>
                {k === 0 ? 'run 1 state' : 'run 2 state'}
              </text>
              {STATE_ROWS.map((row, j) => (
                <text key={row} x={cx - 136} y={264 + j * 36} fontSize={24} fill="#eafff1" fontFamily={MONO} fontWeight={600} opacity={clamp((runFill - j) * 2 - 0.6)}>
                  {row}
                </text>
              ))}
            </g>
          );
        })}
      {g(scene.equal) > 0.01 && (
        <g opacity={g(scene.equal)}>
          <rect x={600} y={268} width={80} height={16} rx={8} fill={RIGHT} />
          <rect x={600} y={294} width={80} height={16} rx={8} fill={RIGHT} />
          <Txt x={640} y={220} size={30} color={RIGHT}>
            same state
          </Txt>
        </g>
      )}
      <Tag x={640} y={350} text="made-up rows" opacity={g(scene.runTag)} />

      {/* line 6: the shape of the product */}
      {fin > 0.01 &&
        VIEWS.map((vw, i) => (
          <g key={`fin${i}`}>
            <line x1={cellX(43)} y1={TY - S / 2} x2={vw.x} y2={finY + PANEL_H / 2} stroke={BLUE_LIT} strokeWidth={2} strokeDasharray="6 8" strokeDashoffset={-t * 30} opacity={0.6 * fin} />
            <Panel x={vw.x} y={finY} kind={vw.kind} name={vw.name} grow={fin} scale={1} t={t} replayFill={1} opacity={1} />
          </g>
        ))}
      {fin > 0.01 && (
        <g>
          <Txt x={250} y={358} size={34} weight={800} color={BLUE_LIT} opacity={g(scene.w0)}>
            append once
          </Txt>
          <Txt x={640} y={358} size={34} weight={800} color={INK} opacity={g(scene.w1)}>
            derive many times
          </Txt>
          <Txt x={1030} y={358} size={34} weight={800} color={RIGHT} opacity={g(scene.w2)}>
            prove the derivation
          </Txt>
        </g>
      )}
      {g(scene.shot) > 0.01 && (
        <g opacity={g(scene.shot)} transform={`translate(1060 ${TY - 8}) scale(${lerp(0.5, 0.8, g(scene.shot))})`}>
          <rect x={-44} y={-76} width={88} height={152} rx={14} fill={DARK} stroke={SOFT} strokeWidth={3} />
          <rect x={-34} y={-60} width={68} height={112} rx={4} fill="#2a3b66" />
          <path d="M-34 30l22 -26l16 16l12 -12l18 22v22h-68z" fill={BLUE} opacity={0.8} />
          <Cross x={0} y={0} r={36} p={g(scene.shotCross)} />
          <Txt x={-70} y={10} size={36} anchor="end" color={SOFT}>
            screenshot
          </Txt>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
