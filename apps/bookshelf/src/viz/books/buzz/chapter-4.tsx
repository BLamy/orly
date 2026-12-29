// Buzz, chapter 4: Goose stops watching and works at the channel; every signed move lands in the audit log beside it.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Avatar,
  AvatarDefs,
  CardDefs,
  ChannelColumn,
  Check,
  DIM,
  ExampleTag,
  GOOD,
  GOOSE,
  GOOSE_LIT,
  LATER,
  Label,
  MAYA,
  Motes,
  Padlock,
  SOFT,
  Seal,
  TONES,
  bump,
  clamp01,
  lerp,
  mix,
  moteTable,
  smooth,
  stag,
  ui,
} from './cast';
import type { Who } from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const P = 'buzz-4';

// ── layout ─────────────────────────────────────────────────────────────────
const AV_R = 64;
const COL = { x: 420, y: 78, w: 384 };
const HEAD_H = 58;
const CARD_X = 436;
const CARD_W = 352;
const CARD_H = 58;
const STEP = 70;
const cardY = (i: number) => 150 + i * STEP;
const LED = { x: 840, w: 390 };
const AUD = { x: 840, w: 170 };
const NL = { x: 1030, w: 200 };
const CHECK_H = 48;
const checkY = (k: number) => 150 + k * 60;
const ghostY = (k: number) => 150 + k * 60;

type Card = { who: Who; text: string };
const CARDS: Card[] = [
  { who: 'maya', text: 'bug report' },
  { who: 'goose', text: 'patch 4a2f' },
  { who: 'goose', text: 'review of 4a2f' },
  { who: 'goose', text: 'workflow run' },
];
const ACTIONS = ['search history', 'read the file', 'send a patch', 'review it', 'run a workflow'];
const HARNESS = ['Goose', 'Codex', 'Claude Code'];

const rand = mulberry32(404);
const HISTORY = Array.from({ length: 9 }, (_, i) => ({ dx: (rand() - 0.5) * 30, w: 220 + rand() * 90, i }));
const MOTES = moteTable(mulberry32(17), 28);

// ── timing ─────────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const show = tl.channel('show', 0);
  const glowKeys = tl.channel('glowKeys', 0);
  const watchLbl = tl.channel('watchLbl', 0);
  const bino = tl.channel('bino', 0);
  const workLbl = tl.channel('workLbl', 0);
  const gx = tl.channel('gx', 130);
  const gy = tl.channel('gy', 370);
  const mx = tl.channel('mx', 180);
  const my = tl.channel('my', 150);
  const act = tl.channel('act', 0);
  const search = tl.channel('search', 0);
  const found = tl.channel('found', 0);
  const file = tl.channel('file', 0);
  const fileLine = tl.channel('fileLine', 0);
  const cards = tl.channel('cards', 1);
  const gear = tl.channel('gear', 0);
  const five = tl.channel('five', 0);
  const sealRows = tl.channel('sealRows', 0);
  const ghost = tl.channel('ghost', 0);
  const compress = tl.channel('compress', 0);
  const audit = tl.channel('audit', 0);
  const insert = tl.channel('insert', 0);
  const notLogged = tl.channel('notLogged', 0);
  const tele = tl.channel('tele', 0);
  const ghostOut = tl.channel('ghostOut', 0);
  const harness = tl.channel('harness', 0);
  const engine = tl.channel('engine', 0);
  const harnessDef = tl.channel('harnessDef', 0);
  const lock = tl.channel('lock', 0);
  const block = tl.channel('block', 0);
  const gate = tl.channel('gate', 0);
  const partly = tl.channel('partly', 0);
  const signoff = tl.channel('signoff', 0);
  const signLbl = tl.channel('signLbl', 0);
  const toLedger = tl.channel('toLedger', 0);
  const pulse = tl.channel('pulse', 0);
  const movesLbl = tl.channel('movesLbl', 0);
  const equal = tl.channel('equal', 0);
  const exTag = tl.channel('exTag', 1);
  const exLow = tl.channel('exLow', 0);
  const tagMode = tl.channel('tagMode', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  tl.tween(show, 1, { at: 0, dur: 0.5, ease: ease.enter });

  // line 0: the same key; from watching to working
  tl.tween(glowKeys, 1, { at: voice.on(0, 'same signed') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(glowKeys, 0, { at: voice.on(0, 'person') + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(watchLbl, 1, { at: voice.on(0, 'stuck watching') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(bino, 1, { at: voice.on(0, 'do the work') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(watchLbl, 0, { at: voice.on(0, 'do the work') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(workLbl, 1, { at: voice.on(0, 'do the work') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(gx, 180, { at: voice.on(0, 'do the work') - 0.1, dur: 0.9, ease: ease.move });

  // line 1: five ordinary actions
  const acts = [voice.on(1, 'searches'), voice.on(1, 'opens'), voice.on(1, 'sends'), voice.on(1, 'reviews'), voice.on(1, 'runs')];
  tl.tween(workLbl, 0, { at: acts[0] - 0.2, dur: 0.4, ease: ease.move });
  acts.forEach((t, i) => tl.tween(act, i + 1, { at: t - 0.1, dur: 0.5, ease: ease.enter }));
  tl.tween(search, 1, { at: acts[0] - 0.1, dur: 3.2, ease: ease.linear });
  tl.tween(found, 1, { at: voice.on(1, 'bug') - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(search, 2, { at: acts[1] - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(file, 1, { at: acts[1] - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(fileLine, 1, { at: voice.on(1, 'reads') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(file, 2, { at: acts[2] - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(cards, 2, { at: acts[2] - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cards, 3, { at: acts[3] - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(cards, 4, { at: acts[4] - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(gear, 1, { at: acts[4], dur: 1.6, ease: ease.linear });
  tl.tween(five, 1, { at: voice.on(1, 'Five') - 0.1, dur: 0.6, ease: ease.pop });

  // line 2: signed moves are in the audit log; searches, reads and telemetry are not
  tl.tween(sealRows, 1, { at: voice.on(2, 'signed') - 0.1, dur: 0.9, ease: ease.linear });
  tl.tween(ghost, 1, { at: voice.on(2, 'signed') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(compress, 1, { at: voice.on(2, 'audit log') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(audit, 1, { at: voice.on(2, 'audit log') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(insert, 1, { at: voice.on(2, 'everyone') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(notLogged, 1, { at: voice.on(2, 'not logged') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tele, 1, { at: voice.on(2, 'live telemetry') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(five, 0, { at: voice.end(2) + 0.2, dur: 0.5, ease: ease.move });

  // line 3: whichever model drives; no lock-in
  const l3 = voice.at(3);
  tl.tween(ghostOut, 1, { at: l3 + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(harness, 1, { at: voice.on(3, 'harnesses') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(harnessDef, 1, { at: voice.on(3, 'harnesses') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(engine, 1, { at: voice.on(3, 'Codex') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(engine, 2, { at: voice.on(3, 'Claude') - 0.15, dur: 0.5, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(3, 'no lock') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(block, 1, { at: voice.on(3, 'Block') - 0.1, dur: 0.6, ease: ease.enter });

  // line 4: approval gates are partly built; a human signs off, and that is a signed event too
  const l4 = voice.at(4);
  tl.tween(harness, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(harnessDef, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(lock, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(block, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(gate, 1, { at: voice.on(4, 'fine-grained') - 0.1, dur: 1.0, ease: ease.draw });
  tl.tween(partly, 1, { at: voice.on(4, 'partly') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(mx, 330, { at: voice.on(4, 'human') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(my, 300, { at: voice.on(4, 'human') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(gy, 380, { at: voice.on(4, 'human') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(gx, 120, { at: voice.on(4, 'human') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(exLow, 1, { at: voice.on(4, 'partly') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(signLbl, 1, { at: voice.on(4, 'sign-off') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(signoff, 1, { at: voice.on(4, 'sign-off') + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(toLedger, 1, { at: voice.on(4, 'just another') - 0.1, dur: 1.1, ease: ease.move });

  // line 5: equal members
  const l5 = voice.at(5);
  tl.tween(gate, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(partly, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(signLbl, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(mx, 120, { at: l5, dur: 1.1, ease: ease.move });
  tl.tween(my, 300, { at: l5, dur: 1.1, ease: ease.move });
  tl.tween(gx, 300, { at: l5, dur: 1.1, ease: ease.move });
  tl.tween(gy, 300, { at: l5, dur: 1.1, ease: ease.move });
  tl.tween(exLow, 0, { at: l5, dur: 0.5, ease: ease.move });
  tl.tween(pulse, 1, { at: voice.on(5, 'signed moves') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(movesLbl, 1, { at: voice.on(5, 'signed moves') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(equal, 1, { at: voice.on(5, 'equal members') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, show, glowKeys, watchLbl, bino, workLbl, gx, gy, mx, my, act, search, found, file, fileLine, cards, gear,
    five, sealRows, ghost, compress, audit, insert, notLogged, tele, ghostOut, harness, engine, harnessDef, lock, block,
    gate, partly, signoff, signLbl, toLedger, pulse, movesLbl, equal, exTag, exLow, tagMode,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────
function CardRow({ x, y, c, op = 1, children }: { x: number; y: number; c: Card; op?: number; children?: ReactNode }) {
  const T = TONES[c.who];
  if (op <= 0.004) return null;
  return (
    <g opacity={op}>
      <rect x={x} y={y + 4} width={CARD_W} height={CARD_H} rx={10} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={CARD_W} height={CARD_H} rx={10} fill={`url(#${P}-card)`} stroke={mix(T.c, '#1b2130', 0.5)} strokeWidth={1.5} />
      <rect x={x} y={y} width={9} height={CARD_H} rx={4} fill={T.c} />
      <text x={x + 26} y={y + CARD_H / 2 + 10} fontFamily={ui} fontSize={26} fontWeight={700} fill={SOFT}>
        {c.text}
      </text>
      <Seal x={x + CARD_W - 30} y={y + CARD_H / 2} r={17} color={T.c} deep={T.deep} press={1} />
      {children}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const gX = s.get(S.gx);
  const gY = s.get(S.gy);
  const mX = s.get(S.mx);
  const mY = s.get(S.my);
  const act = s.get(S.act);
  const search = s.get(S.search);
  const found = s.get(S.found);
  const file = s.get(S.file);
  const cards = s.get(S.cards);
  const gear = s.get(S.gear);
  const sealRows = s.get(S.sealRows);
  const ghost = s.get(S.ghost);
  const compress = smooth(s.get(S.compress));
  const audit = s.get(S.audit);
  const insert = smooth(s.get(S.insert));
  const ghostOut = s.get(S.ghostOut);
  const engine = s.get(S.engine);
  const gate = s.get(S.gate);
  const signoff = s.get(S.signoff);
  const toLedger = smooth(s.get(S.toLedger));
  const pulse = s.get(S.pulse);
  const glowKeys = s.get(S.glowKeys);
  const bino = s.get(S.bino);

  const nCards = clamp01(cards) + clamp01(cards - 1) + clamp01(cards - 2) + clamp01(cards - 3);
  const colH = HEAD_H + 18 + Math.max(1, nCards) * STEP;
  const bobG = Math.sin(t * 1.2) * 3;
  const bobM = Math.sin(t * 1.2 + 2) * 3;

  // ledger rows: the five actions, then the audit log
  const ledgerRows = Math.max(clamp01(act), 0);
  const harnessName = HARNESS[Math.round(engine) % 3];
  const engineSwap = bump(engine - Math.floor(engine));

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <AvatarDefs p={P} />
        <CardDefs p={P} />
      </defs>
      <Motes table={MOTES} t={t} />

      <g opacity={s.get(S.show)}>
        {/* the channel and its cards */}
        <ChannelColumn x={COL.x} y={COL.y} w={COL.w} h={colH} name="fix-auth-refresh" nameSize={27} />
        {CARDS.map((c, i) => {
          const u = i === 0 ? 1 : clamp01(cards - i);
          if (u <= 0.004) return null;
          const fromX = gX + 40;
          const fromY = gY - 20;
          const x = lerp(fromX, CARD_X, smooth(u));
          const y = lerp(fromY, cardY(i), smooth(u));
          const pl = i > 0 ? bump(clamp01(pulse * 6 - i)) : bump(clamp01(pulse * 6));
          return (
            <g key={i}>
              {pl > 0.01 && <rect x={x - 6} y={y - 6} width={CARD_W + 12} height={CARD_H + 12} rx={13} fill={TONES[c.who].c} opacity={0.22 * pl} />}
              <CardRow x={x} y={y} c={c} op={clamp01(u * 3)}>
                {i === 3 && gear < 0.999 && (
                  <g transform={`translate(${x + CARD_W - 70},${y + CARD_H / 2}) rotate(${gear * 540})`}>
                    <Gear r={14} color={GOOSE_LIT} />
                  </g>
                )}
                {i === 3 && gear > 0.6 && <Check x={x + 200} y={y + CARD_H / 2 - 4} s={20} u={(gear - 0.6) / 0.4} color={GOOD} />}
                {i === 3 && signoff > 0.004 && <Seal x={x + CARD_W - 64} y={y + CARD_H / 2} r={15} color={MAYA} deep={TONES.maya.deep} press={signoff} />}
              </CardRow>
            </g>
          );
        })}
        <ExampleTag x={COL.x + COL.w / 2} y={COL.y + colH + 32 + 36 * smooth(s.get(S.exLow))} text="an example thread" opacity={s.get(S.exTag)} />

        {/* line 1: searching the history */}
        {search > 0.004 && search < 1.999 && (
          <g opacity={clamp01(search * 4) * clamp01(2 - search) }>
            {HISTORY.map((h, i) => {
              const y = 266 + i * 26 - (search < 1 ? search * 60 : 60);
              return (
                <rect key={i} x={CARD_X + 20 + h.dx} y={y} width={h.w} height={18} rx={5} fill="#2a3346" stroke="#47536e" strokeWidth={1} opacity={i === 5 ? 1 - smooth(found) : 0.85} />
              );
            })}
            {(() => {
              const sweep = Math.min(1, search);
              const y = 230 + sweep * 150;
              const x = CARD_X + 120 + Math.sin(sweep * 9) * 70;
              return (
                <g transform={`translate(${x},${y})`}>
                  <circle r={30} fill={GOOSE} opacity={0.12} />
                  <circle r={30} fill="none" stroke={GOOSE_LIT} strokeWidth={5} />
                  <line x1={21} y1={21} x2={44} y2={44} stroke={GOOSE_LIT} strokeWidth={8} strokeLinecap="round" />
                </g>
              );
            })()}
            {found > 0.004 && (() => {
              const y0 = 266 + 5 * 26 - 60;
              const x = lerp(CARD_X + 20 + HISTORY[5].dx, gX + 70, smooth(found));
              const y = lerp(y0, gY - 70, smooth(found));
              return (
                <g opacity={1 - smooth(clamp01((search - 1) * 2))}>
                  <rect x={x - 4} y={y - 4} width={HISTORY[5].w * lerp(1, 0.7, found) + 8} height={26} rx={7} fill={LATER} opacity={0.25} />
                  <rect x={x} y={y} width={HISTORY[5].w * lerp(1, 0.7, found)} height={18} rx={5} fill="#3a4a66" stroke={LATER} strokeWidth={2} />
                </g>
              );
            })()}
          </g>
        )}
        {/* line 1: reading a file */}
        {file > 0.004 && file < 1.999 && (
          <g opacity={clamp01(file * 2) * clamp01(2 - file)} transform={`translate(0,${(1 - smooth(Math.min(1, file))) * 20})`}>
            <path d={`M${CARD_X + 60} 220 H${CARD_X + 250} L${CARD_X + 290} 260 V440 H${CARD_X + 60} Z`} fill="#e8edf5" />
            <path d={`M${CARD_X + 250} 220 V260 H${CARD_X + 290}`} fill="#c3ccda" />
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={CARD_X + 80 + (i % 3) * 14} y={274 + i * 18} width={110 + ((i * 37) % 70)} height={7} rx={3} fill="#7a869c" />
            ))}
            <rect x={CARD_X + 70} y={268 + 4 * 18} width={210} height={18} rx={4} fill={LATER} opacity={0.55 * s.get(S.fileLine)} />
          </g>
        )}

        {/* the ledger: first a checklist of what Goose does, then the audit log beside the cards */}
        {ledgerRows > 0.004 && (
          <g>
            <Label x={AUD.x} y={128} text="audit log" size={28} color={SOFT} weight={700} anchor="start" opacity={audit} />
            <Label x={NL.x} y={128} text="not logged" size={28} color={DIM} weight={700} anchor="start" opacity={s.get(S.notLogged) * (1 - smooth(ghostOut))} />
            {ACTIONS.map((a, k) => {
              const u = clamp01(act - k);
              if (u <= 0.004) return null;
              const signed = k >= 2;
              const move = signed ? compress : compress;
              const y = signed ? lerp(checkY(k), cardY(k - 1), move) : lerp(checkY(k), ghostY(k), move);
              const x = signed ? LED.x : lerp(LED.x, NL.x, move);
              const w = signed ? lerp(LED.w, AUD.w, move) : lerp(LED.w, NL.w, move);
              const h = signed ? lerp(CHECK_H, CARD_H, move) : CHECK_H;
              const op = smooth(u * 1.5) * (signed ? 1 : 1 - smooth(ghostOut));
              if (op <= 0.004) return null;
              const sl = signed ? stag(sealRows, k - 2, 3, 0.8) : 0;
              const dashed = signed ? 0 : ghost;
              const nameOn = signed ? audit : 0;
              const pl = signed ? bump(clamp01(pulse * 6 - (k - 1))) : 0;
              return (
                <g key={a} opacity={op} transform={`translate(${(1 - smooth(u)) * 30},0)`}>
                  {pl > 0.01 && <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={11} fill={GOOSE} opacity={0.2 * pl} />}
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={9}
                    fill={dashed > 0.5 ? 'none' : mix('#151b29', '#0f2a28', sl)}
                    stroke={dashed > 0.5 ? '#6b7a95' : mix('#3a4560', GOOSE, sl)}
                    strokeWidth={dashed > 0.5 ? 2 : 1.5}
                    strokeDasharray={dashed > 0.5 ? '7 6' : undefined}
                    strokeDashoffset={dashed > 0.5 ? -t * 6 : 0}
                  />
                  {signed && sl > 0.01 && <rect x={x} y={y} width={7} height={h} rx={3} fill={GOOSE} opacity={sl} />}
                  {nameOn < 0.99 && dashed < 0.5 && <circle cx={x + 26} cy={y + h / 2} r={7} fill={GOOSE} opacity={(1 - nameOn) * 0.8} />}
                  {nameOn > 0.01 && (
                    <text x={x + 22} y={y + h / 2 + 9} fontFamily={ui} fontSize={26} fontWeight={800} fill={GOOSE} opacity={nameOn}>
                      Goose
                    </text>
                  )}
                  {nameOn < 0.99 && (
                    <text x={x + (dashed > 0.5 ? 18 : 46)} y={y + h / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={600} fill={dashed > 0.5 ? DIM : SOFT} opacity={1 - nameOn}>
                      {a}
                    </text>
                  )}
                  {signed && <Seal x={x + w - 26} y={y + h / 2} r={15} color={GOOSE} deep={TONES.goose.deep} press={sl} />}
                </g>
              );
            })}
            {/* Maya's own row, between them */}
            {insert > 0.004 && <LedgerRow y={cardY(0)} who="maya" op={insert} slide={1 - insert} glow={bump(clamp01(pulse * 6))} />}
            {/* the sign-off, one more sealed row */}
            {toLedger > 0.004 && <LedgerRow y={cardY(4)} who="maya" op={clamp01(toLedger * 2)} slide={0} glow={bump(clamp01(pulse * 6 - 4)) + bump(toLedger)} />}
            {toLedger > 0.004 && toLedger < 0.999 && (
              <g transform={`translate(${lerp(CARD_X + CARD_W - 66, AUD.x + AUD.w - 26, toLedger)},${lerp(cardY(3) + CARD_H / 2, cardY(4) + CARD_H / 2, toLedger) - bump(toLedger) * 50})`}>
                <Seal x={0} y={0} r={18} color={MAYA} deep={TONES.maya.deep} press={1} />
              </g>
            )}

            {/* live telemetry streams past, never written down */}
            {s.get(S.tele) > 0.004 && (
              <g opacity={s.get(S.tele) * (1 - smooth(ghostOut))}>
                <rect x={NL.x} y={ghostY(2)} width={NL.w} height={CHECK_H} rx={9} fill="none" stroke="#6b7a95" strokeWidth={2} strokeDasharray="7 6" strokeDashoffset={-t * 6} />
                <text x={NL.x + 18} y={ghostY(2) + CHECK_H / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={600} fill={DIM}>
                  live telemetry
                </text>
                {Array.from({ length: 10 }, (_, i) => {
                  const u = (i / 10 + t * 0.45) % 1;
                  return <circle key={i} cx={NL.x + 8 + u * (NL.w - 16)} cy={ghostY(2) + CHECK_H + 12} r={3.5} fill={GOOSE_LIT} opacity={0.85 * bump(u)} />;
                })}
              </g>
            )}
          </g>
        )}

        {/* line 3: the harness plugged into Goose */}
        {s.get(S.harness) > 0.004 && (
          <g opacity={s.get(S.harness)}>
            <line x1={gX + AV_R} y1={gY} x2={gX + AV_R + 16} y2={gY} stroke={GOOSE_LIT} strokeWidth={4} />
            <rect x={gX + AV_R + 14} y={gY - 22 + engineSwap * 8} width={160} height={44} rx={12} fill="#10302d" stroke={GOOSE} strokeWidth={2} />
            <Label x={gX + AV_R + 94} y={gY - 34} text="harness" size={22} color={DIM} weight={500} />
            <text x={gX + AV_R + 94} y={gY + 8 + engineSwap * 8} textAnchor="middle" fontFamily={ui} fontSize={22} fontWeight={700} fill={GOOSE_LIT} opacity={1 - engineSwap}>
              {harnessName}
            </text>
          </g>
        )}
        {s.get(S.lock) > 0.004 && (
          <g opacity={clamp01(s.get(S.lock) * 2)}>
            <Padlock x={NL.x + 22} y={206} s={48} color={GOOD} open={s.get(S.lock)} />
            <Label x={NL.x + 56} y={218} text="no lock-in" size={28} color={SOFT} anchor="start" />
          </g>
        )}
        {s.get(S.block) > 0.004 && (
          <g opacity={s.get(S.block)}>
            <Label x={NL.x + 8} y={292} text="Block" size={28} color={SOFT} anchor="start" />
            <Chain x={NL.x + 128} y={282} />
          </g>
        )}

        {/* line 4: the half-built gate, the human sign-off */}
        {gate > 0.004 && (
          <g opacity={clamp01(gate * 3)}>
            <Gate x={CARD_X - 12} y={cardY(3) + CARD_H / 2 - 9} w={CARD_W + 24} u={gate} />
          </g>
        )}
        <Label x={CARD_X + CARD_W / 2} y={COL.y + colH + 34} text="approval gates: partly built" size={24} color={LATER} opacity={s.get(S.partly)} />
        <Label x={mX} y={mY - AV_R - 18} text="human sign-off" size={26} color={MAYA} opacity={s.get(S.signLbl)} />

        {/* line 5 */}
        <Label x={NL.x + NL.w / 2} y={214} text="signed moves" size={28} color={SOFT} opacity={s.get(S.movesLbl)} />
        <Label x={NL.x + NL.w / 2} y={250} text="on the record" size={28} color={SOFT} opacity={s.get(S.movesLbl)} />
        <Label x={210} y={186} text="equal members" size={40} weight={800} color={SOFT} opacity={s.get(S.equal)} />

        {/* the five */}
        {s.get(S.five) > 0.004 && (
          <text x={LED.x + LED.w / 2} y={92} textAnchor="middle" fontFamily={ui} fontSize={30} fontWeight={700} fill={SOFT} opacity={clamp01(s.get(S.five))} stroke="#05070c" strokeWidth={5} strokeOpacity={0.8} paintOrder="stroke">
            <tspan fontSize={48} fill={GOOSE_LIT}>5</tspan>
            <tspan dx={8}>actions</tspan>
          </text>
        )}

        {/* the members */}
        <Avatar p={P} who="maya" x={mX} y={mY + bobM} r={AV_R} keyGlow={glowKeys} />
        <Tag who="maya" x={mX} y={mY + AV_R + 34} two={s.get(S.tagMode) > 0.5} />
        <Avatar p={P} who="goose" x={gX} y={gY + bobG} r={AV_R} keyGlow={glowKeys} />
        <Tag who="goose" x={gX} y={gY + AV_R + 34} two={s.get(S.tagMode) > 0.5} />
        {bino < 0.999 && <Binoculars x={gX} y={gY - 8 + bino * 160} rot={bino * 70} op={1 - smooth(bino)} />}
        <Label x={gX + AV_R + 20} y={gY + 10} text="watching" size={30} color={DIM} anchor="start" opacity={s.get(S.watchLbl)} />
        <Label x={gX + AV_R + 20} y={gY + 10} text="working" size={30} color={GOOSE_LIT} anchor="start" opacity={s.get(S.workLbl)} />
      </g>
    </Camera>
  );
}

function Tag({ who, x, y, two }: { who: Who; x: number; y: number; two: boolean }) {
  const T = TONES[who];
  const role = who === 'maya' ? 'person' : 'agent';
  if (two) {
    return (
      <g>
        <Label x={x} y={y} text={T.name} size={28} color={T.c} weight={800} />
        <Label x={x} y={y + 30} text={role} size={24} color={SOFT} weight={500} />
      </g>
    );
  }
  return (
    <text x={x} y={y} textAnchor="middle" fontFamily={ui} fontSize={24} fontWeight={700} stroke="#05070c" strokeWidth={4} strokeOpacity={0.8} paintOrder="stroke">
      <tspan fill={T.c}>{T.name}</tspan>
      <tspan fill={SOFT} fontWeight={500}>{` · ${role}`}</tspan>
    </text>
  );
}

function LedgerRow({ y, who, op, slide, glow }: { y: number; who: Who; op: number; slide: number; glow: number }) {
  const T = TONES[who];
  return (
    <g opacity={op} transform={`translate(${slide * 40},0)`}>
      {glow > 0.01 && <rect x={AUD.x - 5} y={y - 5} width={AUD.w + 10} height={CARD_H + 10} rx={11} fill={T.c} opacity={0.2 * Math.min(1, glow)} />}
      <rect x={AUD.x} y={y} width={AUD.w} height={CARD_H} rx={9} fill="#21170f" stroke={T.c} strokeWidth={1.5} />
      <rect x={AUD.x} y={y} width={7} height={CARD_H} rx={3} fill={T.c} />
      <text x={AUD.x + 22} y={y + CARD_H / 2 + 9} fontFamily={ui} fontSize={26} fontWeight={800} fill={T.c}>
        {T.name}
      </text>
      <Seal x={AUD.x + AUD.w - 26} y={y + CARD_H / 2} r={15} color={T.c} deep={T.deep} press={1} />
    </g>
  );
}

function Gear({ r, color }: { r: number; color: string }) {
  const teeth = 8;
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.72;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return (
    <g>
      <path d={`M${pts.join('L')}Z`} fill={color} />
      <circle r={r * 0.32} fill="#10302d" />
    </g>
  );
}

function Binoculars({ x, y, rot, op }: { x: number; y: number; rot: number; op: number }) {
  if (op <= 0.004) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y}) rotate(${rot})`}>
      <rect x={-34} y={-14} width={28} height={36} rx={9} fill="#2b3446" stroke="#9fb0c8" strokeWidth={2} />
      <rect x={6} y={-14} width={28} height={36} rx={9} fill="#2b3446" stroke="#9fb0c8" strokeWidth={2} />
      <rect x={-8} y={-6} width={16} height={12} rx={3} fill="#9fb0c8" />
      <circle cx={-20} cy={18} r={9} fill="#0b0f18" stroke="#cbd5e1" strokeWidth={2} />
      <circle cx={20} cy={18} r={9} fill="#0b0f18" stroke="#cbd5e1" strokeWidth={2} />
    </g>
  );
}

function Gate({ x, y, w, u }: { x: number; y: number; w: number; u: number }) {
  // the left half is built: amber stripes; the right half is only scaffold
  const built = w * 0.55;
  const drawn = w * clamp01(u);
  const stripes = Math.floor(built / 22);
  return (
    <g>
      <clipPath id={`${P}-gate`}>
        <rect x={x} y={y - 4} width={Math.min(built, drawn)} height={26} />
      </clipPath>
      <rect x={x} y={y} width={built} height={18} rx={4} fill="#3a2a08" />
      <g clipPath={`url(#${P}-gate)`}>
        {Array.from({ length: stripes + 1 }, (_, i) => (
          <path key={i} d={`M${x + i * 22} ${y + 18} l12 -18 h11 l-12 18 Z`} fill={LATER} />
        ))}
      </g>
      {drawn > built && (
        <rect x={x + built} y={y} width={Math.min(w - built, drawn - built)} height={18} rx={4} fill="none" stroke={LATER} strokeWidth={2} strokeDasharray="6 6" />
      )}
      <rect x={x - 6} y={y - 22} width={10} height={62} rx={3} fill="#8a6a1c" />
      {drawn > w * 0.98 && <rect x={x + w - 4} y={y - 22} width={10} height={62} rx={3} fill="none" stroke="#8a6a1c" strokeWidth={2} strokeDasharray="5 5" />}
    </g>
  );
}

function Chain({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 26} y={y - 9} width={28} height={18} rx={9} fill="none" stroke={DIM} strokeWidth={4} />
      <rect x={x - 4} y={y - 9} width={28} height={18} rx={9} fill="none" stroke={DIM} strokeWidth={4} />
      <line x1={x - 30} y1={y + 16} x2={x + 28} y2={y - 16} stroke="#ef4444" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export const vizScene = () => scene;
