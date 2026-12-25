// Electric Stream Protocol, chapter 1: one long tape fills with numbered cells; readers ride it, leave, and resume.
import type { ReactNode } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  Backdrop,
  CORAL,
  Cell,
  Cross,
  Db,
  Defs,
  DIM,
  FileIcon,
  Flag,
  GREEN,
  GREEN_LIT,
  Glow,
  INK,
  MessageIcon,
  Pen,
  Reader,
  SaveIcon,
  ScreenIcon,
  ServerIcon,
  SOFT,
  STEEL,
  Slot,
  Tag,
  TapeBand,
  Txt,
  clamp,
  lerp,
  off,
  smooth,
  wave,
} from './cast';

const ID = 'electric-stream-protocol-1';
const voice = voiceTrack(recording);

// Geometry
const TY = 330; // tape centre
const S = 86; // cell size
const P = 96; // cell pitch
const X0 = 214; // centre of cell 0001
const N = 11;
const cellX = (i: number) => X0 + (i - 1) * P; // i from 1
const BAND0 = 148;
const BAND1 = 1234;
const DBX = 88;
const R1Y = 408; // reader 1 lane
const R2Y = 462; // reader 2 lane
const ROW1 = 424; // final copies
const ROW2 = 478;
const CLIENTS = [
  { x: 1040, y: 160 },
  { x: 1160, y: 160 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const go = <T,>(c: ChannelRef<T>, to: T, at: number, dur = 0.6, e = ease.enter) => tl.tween(c, to, { at, dur, ease: e });
  /** 0 → 1 at `at`, back to 0 at `out` */
  const span = (name: string, at: number, out: number, dIn = 0.5, dOut = 0.5) => {
    const c = ch(name);
    go(c, 1, at, dIn);
    go(c, 0, out, dOut, ease.move);
    return c;
  };

  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // The tape itself
  const tapeLit = ch('tapeLit', 0.2);
  go(tapeLit, 1, voice.on(2, 'durable stream'), 0.8);
  const count = ch('count');
  go(count, 1, voice.on(2, 'appends'), 0.7, ease.move);
  go(count, 8, voice.on(3, 'append'), 2.4, ease.linear);
  go(count, 11, voice.on(5, 'keeps appending'), 2.0, ease.linear);
  const streamName = span('streamName', voice.on(2, 'durable stream'), voice.on(3, 'prefix') - 0.6);
  const exampleTag = ch('exampleTag');
  go(exampleTag, 1, voice.on(2, 'appends') + 0.3, 0.5);

  // Line 0: three example changes feed the pen; a question over the tape
  const icon0 = span('icon0', voice.on(0, 'message'), voice.end(0) + 0.15);
  const icon1 = span('icon1', voice.on(0, 'file'), voice.end(0) + 0.15);
  const icon2 = span('icon2', voice.on(0, 'save'), voice.end(0) + 0.15);
  const blob0 = ch('blob0');
  go(blob0, 1, voice.on(0, 'message') + 0.4, 0.9, ease.move);
  const blob1 = ch('blob1');
  go(blob1, 1, voice.on(0, 'file') + 0.4, 0.9, ease.move);
  const blob2 = ch('blob2');
  go(blob2, 1, voice.on(0, 'save') + 0.3, 0.9, ease.move);
  const question = span('question', voice.on(0, 'becomes real'), voice.at(1) + 0.1, 0.5, 0.5);

  // Line 1: request → response → gone
  const conn = span('conn', voice.at(1), voice.end(1) + 0.2, 0.6, 0.6);
  const req = ch('req');
  go(req, 1, voice.on(1, 'request'), 0.9, ease.move);
  const res = ch('res');
  go(res, 1, voice.on(1, 'response'), 0.9, ease.move);
  const snap = ch('snap');
  go(snap, 1, voice.on(1, 'connection'), 1.2, ease.move);
  const gone = ch('gone');
  go(gone, 1, voice.on(1, 'disappears'), 0.5);

  // Line 2: offset, database, clients
  const offsetName = span('offsetName', voice.on(2, 'offset'), voice.on(3, 'prefix') - 0.6);
  const db = ch('db');
  go(db, 1, voice.on(2, 'database'), 0.6, ease.pop);
  const dbFlow = ch('dbFlow');
  go(dbFlow, 1, voice.on(2, 'database write'), 1.0, ease.move);
  const dbGlow = ch('dbGlow');
  go(dbGlow, 1, voice.on(2, 'database write'), 0.4);
  go(dbGlow, 0, voice.after(2, 'first') + 0.4, 0.8, ease.move);
  go(dbGlow, 1, voice.on(7, 'stays upstream'), 0.4);
  go(dbGlow, 0.35, voice.on(7, 'stays upstream') + 1.2, 0.7, ease.move);
  const dbFlow2 = ch('dbFlow2');
  go(dbFlow2, 1, voice.on(7, 'stays upstream'), 1.0, ease.move);
  const clients = ch('clients');
  go(clients, 1, voice.on(2, 'stream#2'), 0.5);
  const carry = ch('carry');
  go(carry, 1, voice.on(2, 'carries'), 2.0, ease.linear);
  const feed = ch('feed');
  go(feed, 1, voice.on(4, 'feed'), 1.8, ease.linear);

  // Line 3: bookmark, prefix, suffix
  const flag = span('flag', voice.on(3, 'bookmark'), voice.end(3) + 0.25, 0.6, 0.5);
  const seen = span('seen', voice.on(3, 'prefix'), voice.end(3) + 0.25, 0.6, 0.6);
  const toRead = span('toRead', voice.on(3, 'suffix'), voice.end(3) + 0.25, 0.6, 0.6);
  const askArrow = span('askArrow', voice.on(3, 'ask'), voice.end(3) + 0.25, 0.8, 0.5);

  // Line 4: two readers
  const r1Fly = ch('r1Fly');
  go(r1Fly, 1, voice.on(4, 'first reader'), 1.0, ease.move);
  const r1Live = span('r1Live', voice.on(4, 'live edge'), voice.at(7) + 1.2, 0.5, 0.6);
  const r2Fly = ch('r2Fly');
  go(r2Fly, 1, voice.on(4, 'arrive'), 0.9, ease.move);
  const sweep = ch('sweep'); // reader two's position, in cells
  tl.set(sweep, 1, 0);
  go(sweep, 8, voice.on(4, 'replay'), 2.5, ease.linear);
  const replayWord = span('replayWord', voice.on(4, 'replay'), voice.end(4) + 0.2, 0.4, 0.5);
  const idle = span('idle', voice.on(4, 'without asking'), voice.at(5) + 0.4, 0.4, 0.4);

  // Line 5: reader two is gone; the writer keeps going
  const poof = ch('poof');
  go(poof, 1, voice.on(5, 'gone'), 0.9, ease.enter);
  const back = ch('back');
  go(back, 1, voice.on(6, 'returns'), 0.6, ease.pop);
  const viewLine = span('viewLine', voice.on(5, 'a view'), voice.end(5) + 0.3, 0.6, 0.5);

  // Line 6: resume after 0008
  const flag8 = span('flag8', voice.on(6, 'presents'), voice.on(6, 'no duplicate') - 0.3, 0.6, 0.5);
  const missing = ch('missing'); // 0..3 cells replayed
  go(missing, 3, voice.on(6, 'missing'), 1.4, ease.linear);
  go(sweep, 11, voice.on(6, 'missing'), 1.4, ease.linear);
  const dimOld = span('dimOld', voice.on(6, 'only'), voice.end(6) + 0.3, 0.6, 0.6);
  const lock = ch('lock');
  go(lock, 1, voice.on(6, 'catch'), 0.6, ease.pop);
  const noDup = span('noDup', voice.on(6, 'duplicate'), voice.end(6) + 0.3, 0.5, 0.5);
  const noDupCross = ch('noDupCross');
  go(noDupCross, 1, voice.on(6, 'duplicate') + 0.2, 0.6, ease.draw);
  const noDupWords = ch('noDupWords');
  go(noDupWords, 1, voice.on(6, 'second request'), 0.5);

  // Line 7: the same history for every reader
  const toRows = ch('toRows');
  go(toRows, 1, voice.on(7, 'every reader'), 1.2, ease.move);
  const rows = ch('rows');
  go(rows, 1, voice.on(7, 'same ordered'), 1.6, ease.linear);
  const sameWords = ch('sameWords');
  go(sameWords, 1, voice.on(7, 'same ordered'), 0.6);
  const anyFlag = ch('anyFlag');
  go(anyFlag, 1, voice.on(7, 'resume'), 0.5, ease.enter);
  const anyAt = ch('anyAt', 3);
  go(anyAt, 9, voice.on(7, 'resume') + 0.4, 2.2, ease.move);

  return {
    tl, life, tapeLit, count, streamName, exampleTag, icon0, icon1, icon2, blob0, blob1, blob2, question, conn, req, res, snap, gone,
    offsetName, db, dbFlow, dbGlow, dbFlow2, clients, carry, feed, flag, seen, toRead, askArrow, r1Fly, r1Live, r2Fly, sweep,
    replayWord, idle, poof, back, viewLine, flag8, missing, dimOld, lock, noDup, noDupCross, noDupWords, toRows, rows, sameWords,
    anyFlag, anyAt,
  };
}
const scene = buildScene();

const mixHex = (a: string, b: string, u: number): string => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(u))).toString(16).padStart(2, '0')).join('')}`;
};

/** A point along a quadratic arc from a to b that rises by `lift`. */
const arc = (ax: number, ay: number, bx: number, by: number, lift: number, u: number) => {
  const cx = (ax + bx) / 2;
  const cy = Math.min(ay, by) - lift;
  const x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx;
  const y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
  return { x, y };
};

export function Render({ s }: { s: SceneState }) {
  const g = <T,>(c: ChannelRef<T>) => s.get(c);
  const t = g(scene.life);
  const count = g(scene.count);
  const lit = g(scene.tapeLit);
  const breath = wave(t, 2.2);

  // The pen hovers over the newest cell.
  const penCell = Math.max(1, count);
  const penX = cellX(penCell);
  const penY = TY - 58 + Math.sin(t * 1.6) * 3 * (1 - g(scene.idle));
  const nib = { x: penX, y: penY };

  // Readers
  const r1Fly = g(scene.r1Fly);
  const r2Fly = g(scene.r2Fly);
  const poof = g(scene.poof);
  const back = g(scene.back);
  const toRows = g(scene.toRows);
  const sweep = g(scene.sweep);
  const r1Home = { x: cellX(Math.max(8, count)), y: R1Y };
  const r2Home = { x: cellX(sweep), y: R2Y };
  const r1 = {
    x: lerp(lerp(CLIENTS[0].x, r1Home.x, smooth(r1Fly)), 140, toRows),
    y: lerp(lerp(CLIENTS[0].y, r1Home.y, r1Fly), ROW1, toRows),
  };
  const r2 = {
    x: lerp(lerp(CLIENTS[1].x, r2Home.x, smooth(r2Fly)), 140, toRows),
    y: lerp(lerp(CLIENTS[1].y, r2Home.y, r2Fly), ROW2, toRows),
  };
  const r2Gone = poof > 0 && back < 1;

  // Cell colours
  const seen = g(scene.seen);
  const toRead = g(scene.toRead);
  const missing = g(scene.missing);
  const dimOld = g(scene.dimOld);
  const r2Tint = r2Fly >= 1 && toRows < 1 ? 1 - (poof > 0 && back <= 0 ? poof : 0) : 0;
  const cells: ReactNode[] = [];
  const slots: ReactNode[] = [];
  for (let i = 1; i <= N; i++) {
    const x = cellX(i);
    const u = clamp(count - (i - 1));
    slots.push(<Slot key={i} x={x} y={TY} size={S} opacity={1 - u} />);
    if (u <= 0) continue;
    const drop = smooth(clamp(u * 1.25));
    let col = BLUE;
    let rim = BLUE_LIT;
    if (i <= 5) col = mixHex(col, '#2b4790', seen);
    if (i > 5 && i <= 8) {
      col = mixHex(col, '#7aa2ff', toRead * (0.6 + 0.4 * breath));
      rim = mixHex(BLUE_LIT, '#ffffff', toRead);
    }
    // reader two's reading lights cells green as it passes (before it leaves)
    const passed = clamp(sweep - i + 1) * r2Tint * (back > 0 ? 0 : 1);
    col = mixHex(col, GREEN, passed * 0.85);
    // after it returns: only the missing suffix lights
    if (i > 8) col = mixHex(col, GREEN, clamp(missing - (i - 9)) * 0.9 * (1 - toRows));
    if (i <= 8) col = mixHex(col, '#34406a', dimOld * 0.85);
    cells.push(
      <Cell key={i} id={ID} x={x} y={lerp(TY - 70, TY, drop)} size={S} label={off(i)} color={col} rim={rim} opacity={clamp(u * 3)} scale={lerp(0.6, 1, drop)} textSize={26} />,
    );
  }

  // The copies in the final rows
  const rowsP = g(scene.rows);
  const rowCells: ReactNode[] = [];
  if (rowsP > 0) {
    for (let i = 1; i <= N; i++) {
      const u = smooth(clamp(rowsP * (N + 3) - (i - 1), 0, 3) / 3);
      if (u <= 0) continue;
      [ROW1, ROW2].forEach((ry, k) => {
        rowCells.push(
          <g key={`${i}-${k}`} opacity={clamp(u * 2)}>
            <rect x={cellX(i) - 36} y={lerp(TY, ry, u) - 18} width={72} height={36} rx={8} fill="#25784a" stroke={GREEN_LIT} strokeWidth={1.5} />
            <rect x={cellX(i) - 36} y={lerp(TY, ry, u) - 18} width={72} height={14} rx={7} fill="#fff" opacity={0.15} />
          </g>,
        );
      });
    }
  }

  // Line 0 blobs
  const iconPos = [
    { x: 560, y: 150 },
    { x: 760, y: 150 },
    { x: 960, y: 150 },
  ];
  const icons = [g(scene.icon0), g(scene.icon1), g(scene.icon2)];
  const blobs = [g(scene.blob0), g(scene.blob1), g(scene.blob2)];
  const lastBlobHit = Math.max(...blobs.map((b, i) => (b >= 1 ? i + 1 : 0)));
  const penFlash = blobs.reduce((m, b) => (b > 0.85 && b < 1 ? Math.max(m, 1) : m), 0);

  // Line 1
  const conn = g(scene.conn);
  const req = g(scene.req);
  const res = g(scene.res);
  const snap = g(scene.snap);
  const gone = g(scene.gone);
  const CL = { x: 420, y: 160 };
  const SV = { x: 860, y: 160 };

  // Line 2 dots
  const carry = g(scene.carry);
  const feed = g(scene.feed);
  const clients = g(scene.clients) * (1 - r2Fly);
  const dots: ReactNode[] = [];
  const flow = (p: number, key: string) => {
    if (p <= 0 || p >= 1) return;
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < 3; j++) {
        const u = clamp(p * 1.6 - j * 0.2);
        if (u <= 0 || u >= 1) continue;
        const src = { x: cellX(Math.max(1, Math.floor(count))), y: TY - S / 2 };
        const target = k === 0 ? { x: lerp(CLIENTS[0].x, r1Home.x, r1Fly), y: lerp(CLIENTS[0].y, R1Y, r1Fly) } : CLIENTS[1];
        const pt = arc(src.x, src.y, target.x, target.y + 30, 120, smooth(u));
        dots.push(<circle key={`${key}${k}${j}`} cx={pt.x} cy={pt.y} r={8} fill={BLUE_LIT} opacity={Math.sin(u * Math.PI)} />);
      }
    }
  };
  flow(carry, 'c');
  flow(feed, 'f');

  // Line 3
  const flag = g(scene.flag);
  const askArrow = g(scene.askArrow);

  // Labels near the pen
  const idle = g(scene.idle);
  const writerLabel = idle > 0.5 ? 'writer: idle' : 'writer';

  // Final flag
  const anyFlag = g(scene.anyFlag);
  const anyAt = g(scene.anyAt);
  const anyCell = Math.round(anyAt);

  const db = g(scene.db);
  const dbFlow = g(scene.dbFlow);
  const dbFlow2 = g(scene.dbFlow2);
  const dbGlow = g(scene.dbGlow);
  const pulseX = (p: number) => lerp(DBX + 40, cellX(1), p);

  return (
    <g>
      <Defs id={ID} />
      <Backdrop id={ID} cy={TY} />

      {/* the tape */}
      <TapeBand id={ID} x0={BAND0} x1={BAND1} y={TY} h={S + 40} lit={lit} phase={t} shine={lit * 0.8} />
      {slots}
      {cells}

      {/* database feeding the tape from the left */}
      {db > 0.01 && (
        <g opacity={db}>
          <rect x={DBX + 30} y={TY - 7} width={BAND0 - DBX - 26} height={14} rx={7} fill="#3a4a6e" />
          <rect x={DBX + 30} y={TY - 7} width={BAND0 - DBX - 26} height={14} rx={7} fill={BLUE_LIT} opacity={dbGlow * 0.9} />
          {dbFlow > 0 && dbFlow < 1 && <circle cx={pulseX(dbFlow)} cy={TY} r={12} fill="#fff" opacity={Math.sin(dbFlow * Math.PI)} />}
          {dbFlow2 > 0 && dbFlow2 < 1 && <circle cx={pulseX(dbFlow2)} cy={TY} r={12} fill="#fff" opacity={Math.sin(dbFlow2 * Math.PI)} />}
          <Db id={ID} x={DBX} y={TY + 6} w={74} h={96} lit={dbGlow} />
          <Txt x={46} y={TY - 82} size={26} anchor="start" color={SOFT}>
            database
          </Txt>
        </g>
      )}

      {/* names on the tape */}
      <Txt x={600} y={TY + 102} size={30} color={BLUE_LIT} opacity={g(scene.streamName)}>
        durable stream
      </Txt>
      {g(scene.offsetName) > 0.01 && (
        <g opacity={g(scene.offsetName)}>
          <line x1={cellX(1)} x2={cellX(1)} y1={TY + 50} y2={TY + 70} stroke={AMBER} strokeWidth={3} />
          <Txt x={cellX(1)} y={TY + 100} size={28} color={AMBER_LIT}>
            offset
          </Txt>
        </g>
      )}
      <Tag x={1236} y={74} anchor="end" text="example offsets" opacity={g(scene.exampleTag)} />

      {/* line 0: three example changes */}
      {icons.map((o, i) => {
        if (o <= 0.01) return null;
        const p = iconPos[i];
        const Icon = i === 0 ? MessageIcon : i === 1 ? FileIcon : SaveIcon;
        return (
          <g key={i} opacity={o}>
            <Icon x={p.x} y={p.y - 10 + (1 - o) * 14} s={0.95} />
            <Txt x={p.x} y={p.y + 62} size={26} color={SOFT}>
              {['message', 'file', 'save'][i]}
            </Txt>
          </g>
        );
      })}
      {blobs.map((b, i) => {
        if (b <= 0 || b >= 1) return null;
        const pt = arc(iconPos[i].x, iconPos[i].y, nib.x + 30, nib.y - 60, 60, b);
        return (
          <g key={i}>
            <Glow id={ID} x={pt.x} y={pt.y} r={34} color="coral" />
            <circle cx={pt.x} cy={pt.y} r={9} fill="#ffd6cf" />
          </g>
        );
      })}
      <Tag x={760} y={70} text="three example changes" opacity={icons[0]} />
      {g(scene.question) > 0.01 && (
        <Txt x={700} y={TY + 48 + Math.sin(t * 3) * 3} size={140 + 10 * wave(t, 1.2)} weight={800} color={INK} opacity={g(scene.question)}>
          ?
        </Txt>
      )}

      {/* line 1: request, response, gone */}
      {conn > 0.01 && (
        <g opacity={conn}>
          <ScreenIcon x={CL.x} y={CL.y} s={1.05} />
          <ServerIcon x={SV.x} y={SV.y} s={1.05} />
          <Txt x={CL.x} y={CL.y - 60} size={26} color={SOFT}>
            client
          </Txt>
          <Txt x={SV.x} y={SV.y - 60} size={26} color={SOFT}>
            server
          </Txt>
          {/* the connection: whole, then snapped in two halves that drop away */}
          {snap <= 0 ? (
            <line x1={CL.x + 52} x2={SV.x - 56} y1={CL.y} y2={CL.y} stroke={STEEL} strokeWidth={4} />
          ) : (
            <g opacity={1 - snap}>
              <line x1={CL.x + 52} y1={CL.y} x2={lerp(640, 620, snap)} y2={CL.y + 60 * snap} stroke={STEEL} strokeWidth={4} />
              <line x1={SV.x - 56} y1={CL.y} x2={lerp(640, 660, snap)} y2={CL.y + 60 * snap} stroke={STEEL} strokeWidth={4} />
            </g>
          )}
          {gone > 0.01 && (
            <g opacity={gone}>
              <line x1={CL.x + 52} x2={SV.x - 56} y1={CL.y} y2={CL.y} stroke={DIM} strokeWidth={3} strokeDasharray="8 10" />
              <Txt x={640} y={CL.y + 70} size={30} color={DIM}>
                gone
              </Txt>
            </g>
          )}
          {req > 0 && (
            <g opacity={req < 1 ? 1 : 1 - snap}>
              <path d={`M${CL.x + 52} ${CL.y - 22}L${lerp(CL.x + 52, SV.x - 66, req)} ${CL.y - 22}`} stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <path d={`M${lerp(CL.x + 52, SV.x - 66, req) + 2} ${CL.y - 22}l-14 -9v18z`} fill={INK} />
              <Txt x={640} y={CL.y - 38} size={26} color={INK}>
                request
              </Txt>
            </g>
          )}
          {res > 0 && (
            <g opacity={res < 1 ? 1 : 1 - snap}>
              <path d={`M${SV.x - 56} ${CL.y + 22}L${lerp(SV.x - 56, CL.x + 62, res)} ${CL.y + 22}`} stroke={BLUE_LIT} strokeWidth={4} strokeLinecap="round" />
              <path d={`M${lerp(SV.x - 56, CL.x + 62, res) - 2} ${CL.y + 22}l14 -9v18z`} fill={BLUE_LIT} />
              <Txt x={640} y={CL.y + 56} size={26} color={BLUE_LIT} opacity={1 - gone}>
                response
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* line 2: clients receiving the result */}
      {clients > 0.01 && (
        <g opacity={clients}>
          {CLIENTS.map((c, i) => (
            <ScreenIcon key={i} x={c.x} y={c.y} s={0.9} color={GREEN_LIT} lit={0.3 + 0.3 * breath} />
          ))}
          <Txt x={1100} y={232} size={26} color={GREEN_LIT}>
            clients
          </Txt>
        </g>
      )}
      {r1Fly > 0 && r1Fly < 1 && <ScreenIcon x={r1.x} y={r1.y} s={0.9 * (1 - r1Fly)} color={GREEN_LIT} opacity={1 - r1Fly} />}
      {r2Fly > 0 && r2Fly < 1 && <ScreenIcon x={r2.x} y={r2.y} s={0.9 * (1 - r2Fly)} color={GREEN_LIT} opacity={1 - r2Fly} />}
      {dots}

      {/* line 3: the bookmark */}
      {flag > 0.01 && (
        <g>
          <Flag id={ID} x={cellX(5)} y={TY - S / 2 - lerp(60, 0, smooth(flag))} h={110} label="0005" opacity={flag} flutter={t} />
          <Txt x={cellX(5) - 16} y={TY - 120} size={28} anchor="end" color={AMBER_LIT} opacity={flag}>
            bookmark
          </Txt>
        </g>
      )}
      {seen > 0.01 && (
        <g opacity={seen}>
          <path d={`M${cellX(1) - 40} ${TY + 60}v12H${cellX(5) + 40}v-12`} fill="none" stroke={SOFT} strokeWidth={3} />
          <Txt x={(cellX(1) + cellX(5)) / 2} y={TY + 108} size={30} color={SOFT}>
            seen
          </Txt>
        </g>
      )}
      {toRead > 0.01 && (
        <g opacity={toRead}>
          <path d={`M${cellX(6) - 40} ${TY + 60}v12H${cellX(8) + 40}v-12`} fill="none" stroke={BLUE_LIT} strokeWidth={3} />
          <Txt x={cellX(7)} y={TY + 108} size={30} color={BLUE_LIT}>
            still to read
          </Txt>
        </g>
      )}
      {askArrow > 0.01 && (
        <g opacity={Math.min(1, askArrow * 3)}>
          <path d={`M${cellX(5) + 70} ${TY - 70}H${lerp(cellX(5) + 70, cellX(8) - 40, askArrow)}`} stroke={AMBER} strokeWidth={5} strokeLinecap="round" />
          <path d={`M${lerp(cellX(5) + 70, cellX(8) - 40, askArrow) + 4} ${TY - 70}l-16 -10v20z`} fill={AMBER} />
        </g>
      )}

      {/* the writer */}
      {lastBlobHit > 0 && count < 1 && <Glow id={ID} x={nib.x} y={nib.y - 30} r={70} color="coral" opacity={0.5 + 0.5 * penFlash} />}
      <Pen x={nib.x} y={nib.y} angle={-20} opacity={1} />
      <Txt x={nib.x - 30} y={nib.y - 140} size={28} color={CORAL} anchor="end">
        {writerLabel}
      </Txt>

      {/* line 5 / 6: the reader is gone, then comes back */}
      {g(scene.viewLine) > 0.01 && (
        <Txt x={600} y={124} size={36} weight={700} opacity={g(scene.viewLine)}>
          a reader is a view, not the owner
        </Txt>
      )}
      {g(scene.flag8) > 0.01 && (
        <g>
          <Flag id={ID} x={cellX(8)} y={TY - S / 2 - lerp(50, 0, smooth(g(scene.flag8)))} h={110} label="0008" opacity={g(scene.flag8)} flutter={t} />
          <Txt x={cellX(8) - 16} y={TY - 120} size={28} anchor="end" color={AMBER_LIT} opacity={g(scene.flag8)}>
            resume after
          </Txt>
        </g>
      )}
      {g(scene.noDup) > 0.01 && (
        <g opacity={g(scene.noDup)}>
          <path d={`M300 96H${cellX(11) - 210}`} stroke={CORAL} strokeWidth={4} strokeDasharray="12 10" strokeLinecap="round" />
          <path d={`M${cellX(11) - 200} 96l-18 -11v22z`} fill={CORAL} />
          <Cross x={640} y={96} r={26} p={g(scene.noDupCross)} />
          <Txt x={640} y={164} size={30} color={INK} opacity={g(scene.noDupWords)}>
            no duplicate, no second request
          </Txt>
        </g>
      )}

      {/* readers */}
      {r1Fly >= 1 && <Reader id={ID} x={r1.x} y={r1.y} r={toRows > 0.5 ? 18 : 17} breath={breath} label={toRows > 0.5 ? '1' : undefined} />}
      {r1Fly >= 1 && (
        <Txt x={r1.x - 34} y={r1.y + 10} size={26} anchor="end" color={GREEN_LIT} opacity={1 - toRows}>
          {g(scene.r1Live) > 0.5 ? 'reader 1 · live edge' : 'reader 1'}
        </Txt>
      )}
      {r2Fly >= 1 && !r2Gone && (
        <>
          {back > 0 && back < 1 && <Glow id={ID} x={r2.x} y={r2.y} r={60} color="green" opacity={1 - back} />}
          <Reader id={ID} x={r2.x} y={r2.y} r={17 + (toRows > 0.5 ? 1 : 0)} breath={breath} label={toRows > 0.5 ? '2' : undefined} opacity={back > 0 ? back : 1} />
          {g(scene.lock) > 0 && g(scene.lock) < 1 && <circle cx={r2.x} cy={r2.y} r={20 + 40 * g(scene.lock)} fill="none" stroke={GREEN_LIT} strokeWidth={3} opacity={1 - g(scene.lock)} />}
        </>
      )}
      {r2Fly >= 1 && poof > 0 && back < 1 && (
        <g>
          {poof < 1 &&
            Array.from({ length: 10 }, (_, k) => {
              const a = (k / 10) * Math.PI * 2;
              return <circle key={k} cx={r2.x + Math.cos(a) * 50 * poof} cy={r2.y + Math.sin(a) * 34 * poof} r={5 * (1 - poof) + 1} fill={GREEN_LIT} opacity={1 - poof} />;
            })}
          <Reader id={ID} x={r2.x} y={r2.y} r={17} ghost opacity={clamp(poof * 2) * (1 - back)} />
        </g>
      )}
      {r2Fly >= 1 && (
        <Txt x={r2.x - 34} y={r2.y + 10} size={26} anchor="end" color={r2Gone && back <= 0 ? DIM : GREEN_LIT} opacity={1 - toRows}>
          {r2Gone && back <= 0 ? 'reader 2 · gone' : g(scene.lock) > 0.5 ? 'reader 2 · live edge' : 'reader 2'}
        </Txt>
      )}
      {g(scene.replayWord) > 0.01 && (
        <Txt x={r2.x + 34} y={r2.y + 10} size={26} anchor="start" color={GREEN_LIT} opacity={g(scene.replayWord)}>
          replays ▸
        </Txt>
      )}

      {/* line 7 */}
      {rowCells}
      <Txt x={640} y={130} size={36} weight={700} opacity={g(scene.sameWords)}>
        same cells, same order
      </Txt>
      {anyFlag > 0.01 && (
        <Flag id={ID} x={cellX(anyAt)} y={TY - S / 2} h={104} label={off(anyCell)} opacity={anyFlag} flutter={t} />
      )}
    </g>
  );
}

export const vizScene = () => scene;
