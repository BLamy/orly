// Distributed Systems, chapter 3: two phones keep a likes counter with no server between them. Each keeps a tally
// sheet, they go offline, tap, mail their whole sheets and merge by keeping the bigger number in every slot; then a
// "title" register settles a clash by its clock.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import { DIM, INK, LOST, MSG, Message, OWNER, RIGHT, SOFT, Struck, Tick, Txt, bump, clamp01, lerp, mix, mono, smooth, ui as colorsUi } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-distributed-3';

// ── the phones ───────────────────────────────────────────────────────────
const PW = 290;
const PH = 520;
const MID_Y = 312; // phones scale about their middles
const HOME_X = [300, 980];
const SMALL_X = [205, 1075];
const SMALL_K = 0.8;
const LINK_LY = 188; // where the link meets a phone, in phone units from its top
const COLOR = [OWNER.A, OWNER.B];
const NAME = ['A', 'B'];

// merges, worked out: each slot keeps the bigger number
const merge = (a: number[], b: number[]) => a.map((x, i) => Math.max(x, b[i]));
const SHEET_A = [2, 0];
const SHEET_B = [0, 3];
const MERGED = merge(SHEET_A, SHEET_B);
if (MERGED.join() !== '2,3' || merge(SHEET_B, SHEET_A).join() !== '2,3' || merge(MERGED, SHEET_B).join() !== '2,3') {
  throw new Error('merge drifted');
}
const sum = (s: number[]) => s.reduce((a, b) => a + b, 0);
if (sum(MERGED) !== 5) throw new Error('likes should be 5');

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const label = (name: string, at: number, out?: number, dur = 0.5) => {
    const ch = c(name);
    tl.tween(ch, 1, { at, dur, ease: ease.enter });
    if (out !== undefined) tl.tween(ch, 0, { at: out, dur: 0.5, ease: ease.move });
    return ch;
  };

  const phones = c('phones');
  tl.tween(phones, 1, { at: 0.05, dur: 0.8, ease: ease.enter });
  const link = c('link');
  tl.tween(link, 1, { at: 0.6, dur: 0.9, ease: ease.draw });
  const sheet = c('sheet');
  tl.tween(sheet, 1, { at: voice.on(1, 'per-device'), dur: 0.7, ease: ease.enter });

  // offline: the plane takes off and the link snaps
  const plane = c('plane');
  tl.tween(plane, 1, { at: voice.on(2, 'plane'), dur: 1.6, ease: ease.move });
  tl.tween(link, 0, { at: voice.on(2, 'off'), dur: 0.7, ease: ease.move });
  const offline = c('offline');
  tl.tween(offline, 1, { at: voice.on(2, 'No'), dur: 0.4, ease: ease.enter });
  // taps
  const aA = c('aA');
  const bB = c('bB');
  const tapA = c('tapA');
  const tapB = c('tapB');
  const tapsA = [voice.on(3, 'tap'), voice.on(3, 'twice')];
  const tapsB = [voice.on(3, 'taps'), voice.on(3, 'three'), voice.on(3, 'times')];
  tapsA.forEach((t, i) => {
    tl.set(aA, i + 1, t);
    tl.set(tapA, 0, t);
    tl.tween(tapA, 1, { at: t, dur: 0.45, ease: ease.linear });
  });
  tapsB.forEach((t, i) => {
    tl.set(bB, i + 1, t);
    tl.set(tapB, 0, t);
    tl.tween(tapB, 1, { at: t, dur: 0.3, ease: ease.linear });
  });
  const saysA = c('saysA');
  const saysB = c('saysB');
  tl.tween(saysA, 1, { at: voice.on(4, 'says'), dur: 0.8, ease: ease.linear });
  tl.tween(saysB, 1, { at: voice.on(4, 'says#2'), dur: 0.8, ease: ease.linear });
  const ticks = label('ticks', voice.on(4, 'Both'), voice.at(5));
  const own = label('own', voice.on(4, 'right#2'), voice.at(5));

  // back online: the whole sheet is mailed both ways
  tl.tween(plane, 2, { at: voice.at(5), dur: 1.4, ease: ease.move });
  tl.tween(link, 1, { at: voice.at(5), dur: 0.8, ease: ease.draw });
  tl.tween(offline, 0, { at: voice.on(5, 'online'), dur: 0.4, ease: ease.move });
  const mail = c('mail');
  tl.tween(mail, 1, { at: voice.on(5, 'mails') - 0.1, dur: 1.5, ease: ease.move });
  // merge: the incoming sheet slides under, the bigger in each slot wins
  const under = c('under');
  tl.tween(under, 1, { at: voice.on(6, 'merge'), dur: 0.7, ease: ease.move });
  const bigger = c('bigger');
  tl.tween(bigger, 1, { at: voice.on(6, 'keep'), dur: 0.5, ease: ease.enter });
  const rise = c('rise');
  tl.tween(rise, 1, { at: voice.at(7) - 0.3, dur: 0.6, ease: ease.move });
  const total5 = c('total5');
  tl.tween(total5, 1, { at: voice.on(7, '5') - 0.1, dur: 0.4, ease: ease.move });

  // replay: three merges in a strip
  const shrink = c('shrink');
  tl.tween(shrink, 1, { at: voice.on(8, 'Replay'), dur: 0.9, ease: ease.move });
  tl.tween(shrink, 0, { at: voice.at(10), dur: 0.9, ease: ease.move });
  const row1 = label('row1', voice.on(8, 'Replay'), voice.on(9, 'The'));
  const row2 = label('row2', voice.on(8, 'Swap'), voice.on(9, 'The'));
  const row3 = label('row3', voice.on(8, 'Merge'), voice.on(9, 'The'));
  const rowGlow = c('rowGlow');
  tl.tween(rowGlow, 1, { at: voice.at(9), dur: 1.0, ease: ease.linear });
  const w1 = label('w1', voice.on(9, 'commutative'), voice.at(10));
  const w2 = label('w2', voice.on(9, 'associative'), voice.at(10));
  const w3 = label('w3', voice.on(9, 'idempotent'), voice.at(10));

  // the register
  const reg = c('reg');
  tl.tween(reg, 1, { at: voice.on(10, 'register'), dur: 0.8, ease: ease.move });
  const plane2 = c('plane2');
  tl.tween(plane2, 1, { at: voice.at(11), dur: 1.6, ease: ease.move });
  tl.tween(link, 0, { at: voice.at(11) + 0.2, dur: 0.6, ease: ease.move });
  const offline2 = c('offline2');
  tl.tween(offline2, 1, { at: voice.at(11) + 0.2, dur: 0.4, ease: ease.enter });
  const draft = c('draft');
  tl.tween(draft, 1, { at: voice.on(11, 'Draft'), dur: 0.45, ease: ease.linear });
  const stampA = label('stampA', voice.on(11, 't=10'));
  const fin = c('fin');
  tl.tween(fin, 1, { at: voice.on(11, 'Final'), dur: 0.45, ease: ease.linear });
  const stampB = label('stampB', voice.on(11, 't=12'));
  tl.tween(plane2, 2, { at: voice.at(12), dur: 1.4, ease: ease.move });
  tl.tween(link, 1, { at: voice.at(12), dur: 0.7, ease: ease.draw });
  tl.tween(offline2, 0, { at: voice.at(12), dur: 0.4, ease: ease.move });
  const mail2 = c('mail2');
  tl.tween(mail2, 1, { at: voice.at(12) + 0.15, dur: 1.2, ease: ease.move });
  const cmp = label('cmp', voice.on(12, 't=12'));
  const bow = c('bow');
  tl.tween(bow, 1, { at: voice.on(12, 'Draft'), dur: 1.0, ease: ease.move });
  const strike = c('strike');
  tl.tween(strike, 1, { at: voice.on(12, 'dashed'), dur: 0.6, ease: ease.move });

  // middle words
  const L = {
    noServer: label('noServer', voice.on(0, 'no'), voice.end(1)),
    sumLbl: label('sumLbl', voice.on(1, 'score'), voice.at(5)),
    noSync: label('noSync', voice.on(2, 'sync'), voice.at(4)),
    example: label('example', voice.at(3), voice.at(8)),
    bothRight: label('bothRight', voice.on(4, 'Both'), voice.at(5)),
    plusA: label('plusA', voice.on(3, 'tap'), voice.on(4, 'Both'), 0.3),
    plusB: label('plusB', voice.on(3, 'taps'), voice.on(4, 'Both'), 0.3),
    whole: label('whole', voice.on(5, 'mails'), voice.at(6) + 0.8),
    rule: label('rule', voice.on(6, 'keep'), voice.at(7) + 1.0),
    meeting: label('meeting', voice.on(7, 'nobody'), voice.at(8)),
    lww: label('lww', voice.on(10, 'last'), voice.at(12)),
    bargain: label('bargain', voice.on(13, 'edit')),
    rarely: label('rarely', voice.on(13, 'price')),
  };

  return {
    tl,
    ch: {
      life, phones, link, sheet, plane, offline, aA, bB, tapA, tapB, saysA, saysB, ticks, own, mail, under, bigger, rise,
      total5, shrink, row1, row2, row3, rowGlow, w1, w2, w3, reg, plane2, offline2, draft, stampA, fin, stampB, mail2, cmp,
      bow, strike, ...L,
    },
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type V = { [K in keyof Ch]: number };

/** a phone's place on the stage */
function place(i: number, v: V) {
  const k = lerp(1, SMALL_K, smooth(v.shrink));
  const x = lerp(HOME_X[i], SMALL_X[i], smooth(v.shrink));
  const bob = Math.sin(v.life * 0.9 + i * 2) * 3;
  return { x, k, y: bob };
}
const toStage = (i: number, v: V, lx: number, ly: number) => {
  const p = place(i, v);
  return { x: p.x + lx * p.k, y: MID_Y + p.y + (ly - PH / 2) * p.k };
};

/** the sheet a phone holds right now: [its A slot, its B slot] */
function sheetOf(i: number, v: V): number[] {
  if (i === 0) return [Math.round(v.aA), v.rise > 0.5 ? 3 : 0];
  return [v.rise > 0.5 ? 2 : 0, Math.round(v.bB)];
}

function Slot({ x, y, letter, value, color, glow = 0, dim = 0, strike = 0 }: { x: number; y: number; letter: string; value: number | string; color: string; glow?: number; dim?: number; strike?: number }) {
  return (
    <g opacity={1 - dim * 0.65}>
      {glow > 0.01 && <rect x={x - 58} y={y - 41} width={116} height={82} rx={18} fill={RIGHT} opacity={0.25 * glow} />}
      <rect x={x - 52} y={y - 35} width={104} height={70} rx={14} fill="#0e1626" stroke={mix('#3a4a68', RIGHT, glow)} strokeWidth={2.5} />
      <text x={x - 40} y={y + 14} fontSize={26} fontWeight={800} fontFamily={mono} fill={color}>
        {letter}
        <tspan x={x + 18} fontSize={44} fill={INK} textAnchor="middle">
          {value}
        </tspan>
      </text>
      {strike > 0 && <line x1={x - 44} y1={y} x2={x - 44 + 88 * strike} y2={y} stroke={LOST} strokeWidth={4} />}
    </g>
  );
}

function Phone({ i, v }: { i: number; v: V }) {
  const p = place(i, v);
  const showIn = smooth(v.phones);
  if (showIn <= 0) return null;
  const sh = sheetOf(i, v);
  const total = v.total5 > 0.5 ? 5 : sum(sh);
  const shownTotal = v.rise > 0.5 && v.total5 < 0.5 ? (i === 0 ? 2 : 3) : total;
  const off = Math.max(v.offline, v.offline2);
  const tap = i === 0 ? v.tapA : v.tapB;
  const says = bump(i === 0 ? v.saysA : v.saysB) + bump(clamp01((v.life - voice.on(7, '5')) / 0.9)) * v.total5;
  const reg = smooth(v.reg);
  const sheetOp = v.sheet * (1 - reg);
  // the incoming sheet, under the phone's own
  const incoming = i === 0 ? SHEET_B : SHEET_A;
  const underOp = v.under * (1 - v.rise);
  const title = i === 0 ? (v.bow > 0.5 ? 'Final' : 'Draft'.slice(0, Math.round(v.draft * 5))) : 'Final'.slice(0, Math.round(v.fin * 5));
  const stamp = i === 0 ? (v.bow > 0.5 ? 't=12' : 't=10') : 't=12';
  const stampOp = i === 0 ? v.stampA : v.stampB;
  return (
    <g transform={`translate(${p.x} ${MID_Y + p.y}) scale(${p.k}) translate(0 ${-PH / 2})`} opacity={showIn}>
      <ellipse cx={0} cy={PH / 2} rx={PW * 0.75} ry={PH * 0.58} fill={COLOR[i]} opacity={0.05} />
      <ellipse cx={0} cy={PH / 2} rx={PW * 0.62} ry={PH * 0.52} fill={COLOR[i]} opacity={0.05} />
      <rect x={-PW / 2} y={8} width={PW} height={PH} rx={48} fill="#000000" opacity={0.45} />
      <rect x={-PW / 2} y={0} width={PW} height={PH} rx={48} fill={`url(#${ID}-body)`} stroke="#5b6b86" strokeWidth={2} />
      <rect x={-PW / 2 + 13} y={13} width={PW - 26} height={PH - 26} rx={36} fill={`url(#${ID}-screen)`} />
      <rect x={-42} y={26} width={84} height={18} rx={9} fill="#05080f" />
      <rect x={-PW / 2 + 13} y={13} width={PW - 26} height={PH - 26} rx={36} fill="none" stroke={COLOR[i]} strokeOpacity={0.25} strokeWidth={2} />
      {/* name and status */}
      <Txt x={-100} y={92} size={38} weight={800} color={COLOR[i]}>
        {NAME[i]}
      </Txt>
      {off > 0.01 && (
        <g opacity={off}>
          <rect x={-2} y={64} width={104} height={36} rx={18} fill="#3b1218" stroke={LOST} strokeWidth={2} />
          <text x={50} y={89} fontSize={22} fontWeight={700} fontFamily={mono} textAnchor="middle" fill={LOST}>
            offline
          </text>
        </g>
      )}
      {/* likes */}
      {tap > 0 && tap < 1 && <circle cx={0} cy={240} r={30 + tap * 90} fill="none" stroke={INK} strokeWidth={4} opacity={(1 - tap) * 0.7} />}
      <Txt x={0} y={160} size={28} anchor="middle" color={DIM} weight={600}>
        likes
        <tspan x={0} dy={136} fontSize={150 + says * 12} fontWeight={800} fill={INK}>
          {shownTotal}
        </tspan>
      </Txt>
      <Tick x={100} y={250} s={1.1} u={v.ticks} />
      {/* tally sheet */}
      {sheetOp > 0.01 && (
        <g opacity={sheetOp}>
          {[0, 1].map((k) => {
            const isOwn = k === i;
            const upFrom = v.rise > 0 && v.rise < 1 && incoming[k] > (i === 0 ? SHEET_A : SHEET_B)[k];
            return (
              <Slot
                key={k}
                x={k === 0 ? -58 : 58}
                y={372}
                letter={NAME[k]}
                value={upFrom ? (i === 0 ? SHEET_A : SHEET_B)[k] : sh[k]}
                color={COLOR[k]}
                glow={isOwn ? v.own : 0}
              />
            );
          })}
          {underOp > 0.01 &&
            [0, 1].map((k) => {
              const wins = incoming[k] > (i === 0 ? SHEET_A : SHEET_B)[k];
              const y = lerp(500, 454, smooth(v.under)) - (wins ? smooth(v.rise) * 82 : 0);
              return (
                <g key={`in${k}`} opacity={wins ? 1 : underOp}>
                  <Slot x={k === 0 ? -58 : 58} y={y} letter={NAME[k]} value={incoming[k]} color={COLOR[k]} glow={wins ? v.bigger : 0} dim={wins ? 0 : v.bigger} />
                </g>
              );
            })}
        </g>
      )}
      {/* the register */}
      {reg > 0.01 && (
        <g opacity={reg}>
          <text x={-110} y={352} fontSize={22} fontWeight={700} fontFamily={mono} fill={DIM}>
            title
          </text>
          <rect x={-112} y={364} width={224} height={74} rx={14} fill="#0e1626" stroke="#3a4a68" strokeWidth={2.5} />
          <Txt x={0} y={414} size={42} anchor="middle" weight={800}>
            {title || ' '}
          </Txt>
          {stampOp > 0.01 && (
            <g opacity={stampOp}>
              <circle cx={-34} cy={470} r={13} fill="none" stroke={SOFT} strokeWidth={3} />
              <path d={`M-34 470 v-8 M-34 470 l6 4`} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
              <text x={-12} y={479} fontSize={28} fontWeight={700} fontFamily={mono} fill={SOFT}>
                {stamp}
              </text>
            </g>
          )}
        </g>
      )}
    </g>
  );
}

function Plane({ u, life }: { u: number; life: number }) {
  if (u <= 0 || u >= 2) return null;
  // 0..1 take off from the left phone into the sky; 1..2 land on the right and go
  const up = smooth(Math.min(u, 1));
  const down = smooth(Math.max(0, u - 1));
  const x = u <= 1 ? lerp(470, 640, up) : lerp(640, 860, down);
  const y = (u <= 1 ? lerp(250, 120, up) : lerp(120, 240, down)) + Math.sin(life * 1.4) * 4 * (u > 0.9 && u < 1.1 ? 1 : 0.5);
  const tilt = u <= 1 ? -18 * (1 - up) : 14 * down;
  const op = u <= 1 ? clamp01(u * 4) : clamp01((2 - u) * 3);
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`} opacity={op}>
      <path d="M-34 0 Q-30 -6 -18 -6 L26 -6 Q38 -4 40 0 Q38 4 26 6 L-18 6 Q-30 6 -34 0 Z" fill={INK} />
      <path d="M2 -5 L-14 -34 L-4 -34 L18 -5 Z M2 5 L-14 34 L-4 34 L18 5 Z" fill={SOFT} />
      <path d="M-28 -4 L-36 -18 L-30 -18 L-20 -4 Z" fill={SOFT} />
    </g>
  );
}

function Link({ v }: { v: V }) {
  if (v.link <= 0.01) return null;
  const a = toStage(0, v, PW / 2, LINK_LY);
  const b = toStage(1, v, -PW / 2, LINK_LY);
  const mid = (a.x + b.x) / 2;
  const half = (b.x - a.x) / 2;
  const u = smooth(v.link);
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={a.x + half * u} y2={a.y} stroke="#56688c" strokeWidth={4} strokeDasharray="12 9" strokeDashoffset={-v.life * 30} strokeLinecap="round" />
      <line x1={b.x} y1={b.y} x2={b.x - half * u} y2={b.y} stroke="#56688c" strokeWidth={4} strokeDasharray="12 9" strokeDashoffset={v.life * 30} strokeLinecap="round" />
      {u >= 0.999 && <circle cx={mid} cy={a.y} r={3} fill="#56688c" />}
    </g>
  );
}

/** a message carrying a copy of a whole sheet, or a title and its stamp */
function Mail({ v, u, from, payload }: { v: V; u: number; from: number; payload: string }) {
  if (u <= 0 || u >= 1) return null;
  const a = toStage(from, v, from === 0 ? PW / 2 : -PW / 2, LINK_LY);
  const b = toStage(1 - from, v, from === 0 ? -PW / 2 : PW / 2, LINK_LY);
  const x = lerp(a.x, b.x, u);
  const w = payload.length * 17 + 28;
  return (
    <g>
      <Message x1={a.x} y1={a.y} x2={b.x} y2={b.y} u={u} r={11} />
      <g transform={`translate(${x} ${a.y - (from === 0 ? 46 : -46)})`}>
        <rect x={-w / 2} y={-22} width={w} height={44} rx={12} fill="#2a1022" stroke={MSG} strokeWidth={2.5} />
        <text x={0} y={10} fontSize={28} fontWeight={800} fontFamily={mono} textAnchor="middle" fill={INK}>
          {payload}
        </text>
      </g>
    </g>
  );
}

function Middle({ v }: { v: V }) {
  const out: ReactElement[] = [];
  const m = (key: string, el: ReactElement | null) => el && out.push(<g key={key}>{el}</g>);
  if (v.noServer > 0.01)
    m(
      'cloud',
      <g opacity={v.noServer}>
        <path d="M590 190 q-30 0 -30 -28 q0 -28 32 -28 q8 -30 46 -30 q38 0 48 32 q30 -2 30 26 q0 28 -30 28 Z" fill="#1b2436" stroke="#4b5d80" strokeWidth={3} />
        <line x1={590} y1={110} x2={690} y2={186} stroke={LOST} strokeWidth={6} strokeLinecap="round" />
        <line x1={690} y1={110} x2={590} y2={186} stroke={LOST} strokeWidth={6} strokeLinecap="round" />
        <Txt x={640} y={330} size={28} anchor="middle" color={SOFT}>
          no server in the middle
        </Txt>
      </g>,
    );
  m('sum', <Txt x={640} y={410} size={34} anchor="middle" weight={700} opacity={v.sumLbl}>
    likes = <tspan fill={OWNER.A}>A</tspan> + <tspan fill={OWNER.B}>B</tspan>
  </Txt>);
  m('nosync', <Txt x={640} y={300} size={30} anchor="middle" color={LOST} weight={700} opacity={v.noSync}>
    no sync
  </Txt>);
  m('example', <Txt x={640} y={500} size={24} anchor="middle" color={DIM} opacity={v.example}>
    taps: an example
  </Txt>);
  m('plus', <Txt x={500} y={170} size={40} anchor="middle" weight={800} color={OWNER.A} opacity={v.plusA}>
    +{Math.round(v.aA)}
  </Txt>);
  m('plusB', <Txt x={780} y={170} size={40} anchor="middle" weight={800} color={OWNER.B} opacity={v.plusB}>
    +{Math.round(v.bB)}
  </Txt>);
  m('both', <Txt x={640} y={210} size={40} anchor="middle" weight={800} color={RIGHT} opacity={v.bothRight}>
    both right
  </Txt>);
  m('whole', <Txt x={640} y={410} size={28} anchor="middle" color={SOFT} opacity={v.whole}>
    send the whole sheet
  </Txt>);
  m('rule', <Txt x={640} y={360} size={64} anchor="middle" weight={800} family={mono} color="#fbbf24" opacity={v.rule}>
    max
    <tspan x={640} dy={46} fontSize={28} fontFamily={colorsUi} fill={INK} fontWeight={700}>
      each slot:
    </tspan>
    <tspan x={640} dy={36} fontSize={28} fontFamily={colorsUi} fill={INK} fontWeight={700}>
      keep the bigger
    </tspan>
  </Txt>);
  if (v.meeting > 0.01)
    m(
      'meeting',
      <g opacity={v.meeting}>
        <ellipse cx={640} cy={150} rx={58} ry={26} fill="#1b2436" stroke="#4b5d80" strokeWidth={3} />
        {[-70, -24, 24, 70].map((dx, k) => (
          <circle key={k} cx={640 + dx} cy={k === 0 || k === 3 ? 150 : 112} r={11} fill="#1b2436" stroke="#4b5d80" strokeWidth={3} />
        ))}
        <line x1={580} y1={100} x2={700} y2={196} stroke={LOST} strokeWidth={6} strokeLinecap="round" />
        <Txt x={640} y={410} size={28} anchor="middle" color={SOFT}>
          CRDT = data that
          <tspan x={640} dy={36}>
            merges itself
          </tspan>
        </Txt>
      </g>,
    );
  // the replay strip
  const rows = [
    { u: v.row1, a: '(2,0)', b: '(0,3)', note: '' },
    { u: v.row2, a: '(0,3)', b: '(2,0)', note: 'swap' },
    { u: v.row3, a: '(2,3)', b: '(0,3)', note: 'twice' },
  ];
  rows.forEach((r, k) => {
    if (r.u <= 0.01) return;
    const y = [170, 330, 450][k];
    const glow = bump(clamp01(v.rowGlow * 1.6 - k * 0.3));
    m(
      `row${k}`,
      <g opacity={r.u}>
        {glow > 0.01 && <rect x={360} y={y - 44} width={560} height={64} rx={16} fill={RIGHT} opacity={0.18 * glow} />}
        <Txt x={372} y={y} size={30} family={mono} weight={700}>
          {r.a} <tspan fill={DIM}>merge</tspan> {r.b} <tspan fill={DIM}>=</tspan> <tspan fill={RIGHT}>(2,3)</tspan>
        </Txt>
        <Tick x={895} y={y - 12} s={0.9} u={clamp01(r.u * 1.5 - 0.3)} />
        {r.note && (
          <Txt x={372} y={y + 34} size={22} color={DIM}>
            {r.note === 'swap' ? 'the other way round' : 'the same sheet again'}
          </Txt>
        )}
      </g>,
    );
  });
  const words = [
    { u: v.w1, w: 'commutative', p: "order doesn't matter" },
    { u: v.w2, w: 'associative', p: "grouping doesn't matter" },
    { u: v.w3, w: 'idempotent', p: 'twice is the same as once' },
  ];
  words.forEach((wd, k) => {
    if (wd.u <= 0.01) return;
    const y = [150, 320, 440][k];
    m(
      `w${k}`,
      <g opacity={wd.u}>
        <Txt x={640} y={y} size={42} anchor="middle" weight={800}>
          {wd.w}
          <tspan x={640} dy={36} fontSize={26} fontWeight={600} fill={SOFT}>
            {wd.p}
          </tspan>
        </Txt>
      </g>,
    );
  });
  m('lww', <Txt x={640} y={420} size={30} anchor="middle" weight={700} color="#fbbf24" opacity={v.lww}>
    last write wins
  </Txt>);
  m('cmp', <Txt x={640} y={210} size={76} anchor="middle" weight={800} family={mono} opacity={v.cmp}>
    12 <tspan fill="#fbbf24">&gt;</tspan> 10
  </Txt>);
  // "Draft" bows out to the middle, struck through
  if (v.bow > 0.01) {
    const from = toStage(0, v, 0, 414);
    const x = lerp(from.x, 640, smooth(v.bow));
    const y = lerp(from.y - 12, 470, smooth(v.bow));
    m(
      'draft',
      <g>
        <Txt x={x} y={y} size={40} anchor="middle" weight={800} color={mix(INK, LOST, v.strike)}>
          Draft
        </Txt>
        <Struck x={x} y={y - 14} w={150} h={62} u={v.strike} />
        <Txt x={640} y={530} size={24} anchor="middle" color={LOST} opacity={v.strike * (1 - v.bargain)}>
          dropped
        </Txt>
        <Txt x={640} y={530} size={24} anchor="middle" color={LOST} opacity={v.bargain}>
          the cost: “Draft” dropped
        </Txt>
      </g>,
    );
  }
  m('bargain', <Txt x={640} y={318} size={24} anchor="middle" color={DIM} opacity={v.bargain}>
    local-first
    <tspan x={640} dy={38} fontSize={32} fontWeight={800} fill={INK}>
      edit anywhere,
    </tspan>
    <tspan x={640} dy={38} fontSize={32} fontWeight={800} fill={INK}>
      sync whenever
    </tspan>
  </Txt>);
  return <g>{out}</g>;
}

export function Render({ s }: { s: SceneState }) {
  const v = {} as V;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) v[k] = s.get(scene.ch[k]);
  return (
    <g>
      <defs>
        <linearGradient id={`${ID}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4558" />
          <stop offset="0.5" stopColor="#1c2433" />
          <stop offset="1" stopColor="#2c3546" />
        </linearGradient>
        <linearGradient id={`${ID}-screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#111a2e" />
          <stop offset="1" stopColor="#0a0f1c" />
        </linearGradient>
      </defs>
      <Link v={v} />
      <Phone i={0} v={v} />
      <Phone i={1} v={v} />
      <Plane u={v.plane < 2 ? v.plane : v.plane2} life={v.life} />
      <Mail v={v} u={v.mail} from={0} payload="2 0" />
      <Mail v={v} u={v.mail} from={1} payload="0 3" />
      <Mail v={v} u={v.mail2} from={0} payload="Draft t=10" />
      <Mail v={v} u={v.mail2} from={1} payload="Final t=12" />
      <Middle v={v} />
    </g>
  );
}
export const vizScene = () => scene;
