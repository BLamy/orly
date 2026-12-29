// Who You Are, chapter 4: the kind-3 follow list; its p tags lift out as arrows from you to the people you follow;
// a newer list replaces the whole old one; petnames chain into david.erin; a new phone gets the graph back from a relay
// only while the relay keeps it; four coats.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  Arrow,
  BAD,
  BLUE,
  Card,
  CastDefs,
  Coats,
  Cross,
  DIM,
  Drift,
  Example,
  GOLD,
  GREEN,
  GREY,
  INK,
  KEY,
  KEY_RIM,
  KeyBar,
  MONO,
  NIGHT,
  ORANGE,
  PAPER_DIM,
  PAPER_INK,
  Phone,
  Relay,
  Strike,
  T,
  TEAL,
  UI,
  bump,
  clamp,
  keyBox,
  lerp,
  mix,
} from './cast';
import type { Pt } from './cast';

const voice = voiceTrack(recording);
const v = voice;
const ID = 'nips-who-you-are-4';

// ───────────── the follow list (NIP-02's example rows; the third name is david in this book) ─────────────
const ROWS = [
  { key: '91cf9..4e5ca', relay: 'wss://alicerelay.com/', name: 'alice' },
  { key: '14aeb..8dad4', relay: 'wss://bobrelay.com/nostr', name: 'bob' },
  { key: '612ae..e610f', relay: 'ws://carolrelay.com/ws', name: 'david' },
];
// ───────────── layout ─────────────
const BIG = { x: 120, y: 70, w: 1040, h: 430 };
const COL = { p: 160, key: 210, relay: 450, name: 850 };
const rowY = (i: number) => BIG.y + 206 + i * 66;
type NodeName = 'you' | 'alice' | 'bob' | 'david' | 'frank' | 'erin';
const POS3: Record<string, Pt> = { you: [520, 300], alice: [800, 124], bob: [950, 300], david: [800, 476], frank: [940, 560], erin: [1000, 300] };
const POS4: Record<string, Pt> = { you: [520, 300], alice: [740, 122], bob: [930, 226], david: [930, 384], frank: [740, 488], erin: [1000, 300] };
const CHAIN: Record<string, Pt> = { you: [200, 300], alice: [800, 124], bob: [950, 300], david: [600, 300], frank: [740, 500], erin: [1000, 300] };
const R = 56;
const YOU_R = 66;
// the small card on the left
const SMALL = { x: 40, y: 118, w: 270 };
const smallH = (n: number) => 104 + n * 62;
const smallRowY = (i: number) => SMALL.y + 128 + i * 62;
// phone
const PHONE = { x: 1010, y: 300, w: 300, h: 440 };
const RELAY = { x: 330, y: 230, w: 300, h: 150 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const life = ch('life');
  const youIn = ch('youIn');
  const db = ch('db');
  const big = ch('big');
  const kind = ch('kind');
  const pub = ch('pub');
  const rows = ch('rows');
  const hiKey = ch('hiKey');
  const hiRelay = ch('hiRelay');
  const hiNick = ch('hiNick');
  const small = ch('small');
  const lift = ch('lift');
  const glowArrows = ch('glowArrows');
  const followLbl = ch('followLbl');
  const fourth = ch('fourth');
  const petLbl = ch('petLbl');
  const callPulse = ch('callPulse');
  const dave = ch('dave');
  const daveStrike = ch('daveStrike');
  const daveAway = ch('daveAway');
  const book = ch('book');
  const eye = ch('eye');
  const l2Out = ch('l2Out');
  const repl = ch('repl');
  const sharp = ch('sharp');
  const v2 = ch('v2');
  const four = ch('four');
  const overLbl = ch('overLbl');
  const carry = ch('carry');
  const v3 = ch('v3');
  const snap = ch('snap');
  const gone = ch('gone');
  const l3Out = ch('l3Out');
  const chain = ch('chain');
  const callDavid = ch('callDavid');
  const davidList = ch('davidList');
  const erin = ch('erin');
  const path1 = ch('path1');
  const path2 = ch('path2');
  const dotName = ch('dotName');
  const registry = ch('registry');
  const l4Out = ch('l4Out');
  const phone = ch('phone');
  const keyGlow = ch('keyGlow');
  const relay = ch('relay');
  const ask = ch('ask');
  const answer = ch('answer');
  const redraw = ch('redraw');
  const dropped = ch('dropped');
  const reset = ch('reset');
  const ask2 = ch('ask2');
  const nothing = ch('nothing');
  const l5Out = ch('l5Out');
  const c1 = ch('c1');
  const c2 = ch('c2');
  const c3 = ch('c3');
  const c4 = ch('c4');
  const signedLbl = ch('signedLbl');
  const leadLbl = ch('leadLbl');
  const fifth = ch('fifth');
  const next = ch('next');

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — not a company database: one public kind-3 event, p tags with key, relay hint, nickname.
  tl.tween(youIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(db, 1, { at: v.on(0, "company's") - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(big, 1, { at: v.on(0, 'one public') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(pub, 1, { at: v.on(0, 'public') - 0.05, dur: 0.5, ease: ease.pop });
  tl.tween(kind, 1, { at: v.on(0, 'kind') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rows, 3, { at: v.on(0, 'p tags') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(hiKey, 1, { at: v.on(0, 'key you follow') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hiRelay, 1, { at: v.on(0, 'relay hint') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hiNick, 1, { at: v.on(0, 'nickname') - 0.1, dur: 0.5, ease: ease.enter });

  // 1 — the card slides left; each p tag lifts out into an arrow from you.
  tl.tween(small, 1, { at: v.at(1), dur: 1.2, ease: ease.move });
  tl.tween(lift, 3, { at: v.on(1, 'each p tag') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(glowArrows, 1, { at: v.on(1, 'following') - 0.05, dur: 1.6, ease: ease.linear });
  tl.tween(followLbl, 1, { at: v.on(1, 'following') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(followLbl, 0, { at: v.on(2, 'petname') + 0.6, dur: 0.5, ease: ease.move });

  // 2 — the fourth slot is a petname; whatever their profile says; an address book anyone can read.
  tl.tween(fourth, 1, { at: v.on(2, 'fourth') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(petLbl, 1, { at: v.on(2, 'petname') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(callPulse, 1, { at: v.on(2, 'what you call') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(dave, 1, { at: v.on(2, 'what you call') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(daveStrike, 1, { at: v.on(2, 'whatever') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(daveAway, 1, { at: v.after(2, 'says') + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(book, 1, { at: v.on(2, 'address book') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(eye, 1, { at: v.on(2, 'readable') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(l2Out, 1, { at: v.end(2) + 0.3, dur: 0.6, ease: ease.move });

  // 3 — replaceable: a new list overwrites the whole old one; forget one and it is unfollowed.
  tl.tween(repl, 1, { at: v.on(3, 'replaceable') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(sharp, 1, { at: v.on(3, 'sharp') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(v2, 1, { at: v.on(3, 'a new list') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(four, 1, { at: v.on(3, 'a new list') + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(overLbl, 1, { at: v.on(3, 'overwrites') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(overLbl, 0, { at: v.on(3, 'carry') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(carry, 1, { at: v.on(3, 'carry') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(carry, 0, { at: v.on(3, 'forget') - 0.1, dur: 0.3, ease: ease.move });
  tl.tween(v3, 1, { at: v.on(3, 'forget') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(snap, 1, { at: v.on(3, 'forget') + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(gone, 1, { at: v.on(3, 'unfollowed') - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(four, 0, { at: v.on(3, 'unfollowed'), dur: 0.9, ease: ease.move });
  tl.tween(l3Out, 1, { at: v.end(3) + 0.5, dur: 0.6, ease: ease.move });

  // 4 — you → david, david → erin: david.erin.
  tl.tween(chain, 1, { at: v.at(4) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(callDavid, 1, { at: v.on(4, 'you call') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(davidList, 1, { at: v.on(4, "david's") - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(erin, 1, { at: v.on(4, 'calls her') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(path1, 1, { at: v.on(4, 'stranger') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(path2, 1, { at: v.on(4, 'david dot') - 0.1, dur: 0.6, ease: ease.linear });
  tl.tween(dotName, 1, { at: v.on(4, 'david dot') - 0.05, dur: 0.7, ease: ease.pop });
  tl.tween(registry, 1, { at: v.on(4, 'paths of trust') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l4Out, 1, { at: v.end(4) + 0.3, dur: 0.6, ease: ease.move });

  // 5 — a new device: your key and a relay; the latest kind 3 comes back, or nothing does.
  tl.tween(phone, 1, { at: v.on(5, 'new device') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(keyGlow, 1, { at: v.on(5, 'your key') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(relay, 1, { at: v.on(5, 'and a relay') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ask, 1, { at: v.on(5, 'ask') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(answer, 1, { at: v.on(5, 'latest') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(redraw, 3, { at: v.on(5, 'latest') + 0.7, dur: 0.9, ease: ease.linear });
  tl.tween(dropped, 1, { at: v.on(5, 'lasts') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(reset, 1, { at: v.on(5, 'only while') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(ask2, 1, { at: v.on(5, 'some relay') - 0.1, dur: 0.6, ease: ease.draw });
  tl.tween(nothing, 1, { at: v.on(5, 'keeps') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(l5Out, 1, { at: v.at(6) - 0.4, dur: 0.8, ease: ease.move });

  // 6 — four coats; signed and replaceable vs only leading to this key; a fifth, empty.
  tl.tween(c1, 1, { at: v.on(6, 'profile') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c2, 1, { at: v.on(6, 'alphabet') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c3, 1, { at: v.on(6, 'name') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(c4, 1, { at: v.on(6, 'graph') - 0.15, dur: 0.6, ease: ease.move });
  tl.tween(signedLbl, 1, { at: v.on(6, 'signed') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(leadLbl, 1, { at: v.on(6, 'lead') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(fifth, 1, { at: v.on(6, 'one kind') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(next, 1, { at: v.on(6, 'proving') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, youIn, db, big, kind, pub, rows, hiKey, hiRelay, hiNick, small, lift, glowArrows, followLbl, fourth,
    petLbl, callPulse, dave, daveStrike, daveAway, book, eye, l2Out, repl, sharp, v2, four, overLbl, carry, v3, snap, gone,
    l3Out, chain, callDavid, davidList, erin, path1, path2, dotName, registry, l4Out, phone, keyGlow, relay, ask, answer,
    redraw, dropped, reset, ask2, nothing, l5Out, c1, c2, c3, c4, signedLbl, leadLbl, fifth, next,
  };
}
const scene = buildScene();

const lerpPt = (a: Pt, b: Pt, u: number): Pt => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
/** an arrow between two circles, trimmed to their rims */
function edge(a: Pt, b: Pt, ra: number, rb: number): [Pt, Pt] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  return [
    [a[0] + (dx / d) * (ra + 6), a[1] + (dy / d) * (ra + 6)],
    [b[0] - (dx / d) * (rb + 8), b[1] - (dy / d) * (rb + 8)],
  ];
}

function PersonNode({ x, y, r = R, name, o = 1, glow = 0, dashed = false, color = INK }: { x: number; y: number; r?: number; name: string; o?: number; glow?: number; dashed?: boolean; color?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)}>
      {glow > 0.01 && <circle cx={x} cy={y} r={r + 14} fill={GREEN} opacity={0.25 * glow} />}
      <circle cx={x} cy={y} r={r} fill={dashed ? '#121826' : '#1f2b40'} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '8 6' : undefined} />
      <T x={x} y={y + 10} size={28} weight={800} color={color} anchor="middle">
        {name}
      </T>
    </g>
  );
}

/** the follow list, small: kind 3 and a row per nickname */
function SmallList({ x, y, names, o = 1, hiNick = 0, faded = 1, header = 'kind 3', tag }: { x: number; y: number; names: string[]; o?: number; hiNick?: number; faded?: number; header?: string; tag?: string }) {
  if (o <= 0.005) return null;
  const h = smallH(names.length);
  return (
    <Card id={ID} x={x} y={y} w={SMALL.w} h={h} o={o}>
      {faded > 0.01 && (
        <g opacity={faded}>
          <text x={x + 24} y={y + 58} fontSize={40} fontFamily={UI} fontWeight={800} fill={PAPER_INK}>
            {header}
            {tag && (
              <tspan fontSize={24} fill="#a16207" dx={10}>
                {tag}
              </tspan>
            )}
          </text>
          {names.map((n, i) => (
            <g key={n}>
              {hiNick > 0.01 && <rect x={x + 70} y={y + 128 + i * 62 - 34} width={150} height={46} rx={10} fill={GOLD} opacity={0.35 * hiNick} />}
              <text y={y + 128 + i * 62} fontSize={26} fontFamily={MONO} fontWeight={700} fill={PAPER_DIM}>
                <tspan x={x + 28}>p</tspan>
                <tspan x={x + 80} fontSize={30} fontWeight={800} fill={PAPER_INK} fontFamily={UI}>
                  {n}
                </tspan>
              </text>
            </g>
          ))}
        </g>
      )}
    </Card>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K,>(c: ChannelRef<K>) => s.get(c);
  const t = g(scene.life);
  const sheen = ((t % 7) / 7) * 1.8 - 0.4;
  const big = g(scene.big);
  const small = g(scene.small);
  const lift = g(scene.lift);
  const l2Out = g(scene.l2Out);
  const four = g(scene.four);
  const v2 = g(scene.v2);
  const v3 = g(scene.v3);
  const snap = g(scene.snap);
  const l3Out = g(scene.l3Out);
  const chain = g(scene.chain);
  const l4Out = g(scene.l4Out);
  const phone = g(scene.phone);
  const l5Out = g(scene.l5Out);
  const rowsU = g(scene.rows);

  // ── node positions ──
  const pos = (n: NodeName): Pt => {
    let p = lerpPt(POS3[n], POS4[n], four);
    p = lerpPt(p, CHAIN[n], chain);
    return p;
  };
  const you = pos('you');
  const graphO = (1 - l4Out) * clamp(small * 2);

  // ── the big card (line 0) → small card (line 1 on) ──
  const bigO = clamp(big * 2) * (1 - clamp(small * 1.5));
  const smallO = clamp(small * 2 - 0.6) * (1 - l3Out);
  // which list is on top in line 3
  const listNames = ['alice', 'bob', 'david'];
  const v2Names = ['alice', 'bob', 'david', 'frank'];

  // the you circle: centre in line 0, then the graph's hub
  const youO = g(scene.youIn) * (1 - clamp(big * 2)) + clamp(small * 2 - 0.5);
  const youPos: Pt = small > 0 ? lerpPt([640, 280], you, clamp(small * 1.2)) : [640, 280];
  const youShow = (1 - l4Out) * Math.min(1, youO);

  // each person: appears as its tag lifts out
  const personO = (i: number) => clamp(lift - i) * graphO;
  const frankO = clamp(v2 * 2 - 0.6) * (1 - g(scene.gone)) * graphO;
  const aliceBobO = (1 - chain) * graphO;
  const glowA = bump(g(scene.glowArrows));

  // ── line 5 ──
  const phoneX = PHONE.x;
  const phoneY = lerp(PHONE.y + 400, PHONE.y, phone);
  const redraw = g(scene.redraw);
  const reset = g(scene.reset);
  const miniO = clamp(g(scene.answer) * 2 - 1) * (1 - reset);

  // ── line 6 ──
  const kEnd = { x: 640, y: 322, s: 0.55 };
  const box6 = keyBox(kEnd.s);
  const BAND = 32;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Drift t={t} color={GREEN} />

      {/* ═════ line 0: you; no company database; the big kind-3 card ═════ */}
      {g(scene.db) * (1 - clamp(big * 2)) > 0.01 && (
        <g opacity={g(scene.db) * (1 - clamp(big * 2))}>
          <ellipse cx={980} cy={226} rx={70} ry={20} fill="#262b35" stroke={GREY} strokeWidth={3} />
          <path d="M910,226 L910,330 A70,20 0 0 0 1050,330 L1050,226" fill="#262b35" stroke={GREY} strokeWidth={3} />
          <path d="M910,262 A70,20 0 0 0 1050,262 M910,296 A70,20 0 0 0 1050,296" fill="none" stroke={GREY} strokeWidth={2} />
          <Cross x={980} y={280} s={1.6} />
          <T x={980} y={406} size={28} weight={700} color={BAD} anchor="middle">
            not a company database
          </T>
        </g>
      )}
      {bigO > 0.01 && (
        <g opacity={bigO}>
          {(() => {
            const r = {
              x: lerp(640 - 60, BIG.x, big),
              y: lerp(280 - 60, BIG.y, big),
              w: lerp(120, BIG.w, big),
              h: lerp(120, BIG.h, big),
            };
            return (
              <Card id={ID} x={r.x} y={r.y} w={r.w} h={r.h}>
                <g opacity={clamp(big * 2 - 1)}>
                  <text x={BIG.x + 40} y={BIG.y + 84} fontSize={64} fontFamily={UI} fontWeight={800} fill={PAPER_INK}>
                    <tspan fillOpacity={1}>kind</tspan>
                    <tspan fillOpacity={g(scene.kind)}>{' 3'}</tspan>
                    <tspan fontSize={34} fill={PAPER_DIM} fillOpacity={g(scene.kind)}>
                      {'  = follow list'}
                    </tspan>
                  </text>
                  {/* the public stamp */}
                  {g(scene.pub) > 0.01 && (
                    <g transform={`translate(${BIG.x + BIG.w - 170},${BIG.y + 62}) rotate(-8) scale(${lerp(1.4, 1, g(scene.pub))})`} opacity={g(scene.pub)}>
                      <rect x={-104} y={-32} width={208} height={64} rx={12} fill="none" stroke={GREEN} strokeWidth={4} />
                      <T x={0} y={12} size={34} weight={900} color="#0f8a5f" anchor="middle">
                        public
                      </T>
                    </g>
                  )}
                  {/* column headings */}
                  <T x={COL.key} y={BIG.y + 152} size={24} weight={800} color={mix(PAPER_DIM, KEY, g(scene.hiKey))} o={g(scene.hiKey)}>
                    key you follow
                  </T>
                  <T x={COL.relay} y={BIG.y + 152} size={24} weight={800} color={mix(PAPER_DIM, '#0e7490', g(scene.hiRelay))} o={g(scene.hiRelay)}>
                    relay hint
                  </T>
                  <T x={COL.name} y={BIG.y + 152} size={24} weight={800} color={mix(PAPER_DIM, '#a16207', g(scene.hiNick))} o={g(scene.hiNick)}>
                    nickname
                  </T>
                  {g(scene.hiKey) > 0.01 && <rect x={COL.key - 10} y={rowY(0) - 38} width={226} height={3 * 66 - 10} rx={12} fill={KEY} opacity={0.1 * g(scene.hiKey)} />}
                  {g(scene.hiRelay) > 0.01 && <rect x={COL.relay - 10} y={rowY(0) - 38} width={384} height={3 * 66 - 10} rx={12} fill="#0e7490" opacity={0.1 * g(scene.hiRelay)} />}
                  {g(scene.hiNick) > 0.01 && <rect x={COL.name - 10} y={rowY(0) - 38} width={140} height={3 * 66 - 10} rx={12} fill={GOLD} opacity={0.22 * g(scene.hiNick)} />}
                  {ROWS.map((row, i) => {
                    const u = clamp(rowsU - i);
                    if (u <= 0.01) return null;
                    const y = rowY(i);
                    return (
                      <g key={i} opacity={u} transform={`translate(${(1 - u) * 60},0)`}>
                        <text y={y} fontSize={26} fontFamily={MONO} fontWeight={700}>
                          <tspan x={COL.p} fill={PAPER_DIM} fontWeight={800}>
                            p
                          </tspan>
                          <tspan x={COL.key} fill={KEY}>
                            {row.key}
                          </tspan>
                          <tspan x={COL.relay} fill="#0e7490" fontSize={24} fontWeight={600}>
                            {row.relay}
                          </tspan>
                          <tspan x={COL.name} fill={PAPER_INK} fontSize={32} fontWeight={800} fontFamily={UI}>
                            {row.name}
                          </tspan>
                        </text>
                      </g>
                    );
                  })}
                  <text x={COL.p} y={BIG.y + BIG.h - 34} fontSize={24} fontFamily={MONO} fontWeight={600} fill={PAPER_DIM} opacity={clamp(rowsU - 2)}>
                    {'content: ""  (not used)'}
                  </text>
                  <Example x={BIG.x + BIG.w - 30} y={BIG.y + BIG.h - 34} anchor="end" o={clamp(rowsU - 2)}>
                    example names and keys
                  </Example>
                </g>
              </Card>
            );
          })()}
        </g>
      )}

      {/* ═════ lines 1–4: the graph ═════ */}
      {/* arrows from you */}
      {graphO > 0.01 &&
        (['alice', 'bob', 'david'] as const).map((n, i) => {
          const pr = personO(i) * (n === 'david' ? 1 : aliceBobO / Math.max(graphO, 0.001));
          if (pr <= 0.01) return null;
          const [a, b] = edge(you, pos(n), YOU_R, R);
          const hiD = n === 'david' ? g(scene.callDavid) * (1 - l4Out) : 0;
          return <Arrow key={n} a={a} b={b} p={clamp(lift - i)} o={graphO * (n === 'david' ? 1 : 1 - chain)} color={mix(GREEN, '#bbf7d0', glowA + hiD + bump(g(scene.path1)))} w={4 + glowA * 2 + hiD * 2} head={16} />;
        })}
      {frankO > 0.01 &&
        (() => {
          const [a, b] = edge(you, pos('frank'), YOU_R, R);
          const sn = snap;
          // the arrow snaps: it breaks in the middle and its two halves fall away
          if (sn <= 0.01) return <Arrow a={a} b={b} p={clamp(v2 * 2 - 0.6)} o={frankO} color={GREEN} w={4} head={16} />;
          const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          return (
            <g opacity={frankO * (1 - sn)}>
              <line x1={a[0]} y1={a[1] + sn * 30} x2={mid[0] - 10} y2={mid[1] + sn * 50} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
              <line x1={mid[0] + 10} y1={mid[1] + sn * 50} x2={b[0]} y2={b[1] + sn * 30} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
            </g>
          );
        })()}
      {/* people */}
      <PersonNode x={pos('alice')[0]} y={pos('alice')[1]} name="alice" o={personO(0) * (1 - chain)} glow={bump(g(scene.callPulse))} />
      <PersonNode x={pos('bob')[0]} y={pos('bob')[1]} name="bob" o={personO(1) * (1 - chain)} glow={bump(g(scene.callPulse))} />
      <PersonNode x={pos('david')[0]} y={pos('david')[1]} name="david" o={personO(2)} glow={bump(g(scene.callPulse)) + g(scene.callDavid) * (1 - l4Out) * 0.6} />
      <PersonNode x={pos('frank')[0]} y={pos('frank')[1]} name="frank" o={frankO} color={g(scene.snap) > 0.3 ? BAD : INK} />
      {/* the tags flying out of the card into people */}
      {lift > 0 && lift < 3 &&
        [0, 1, 2].map((i) => {
          const u = clamp(lift - i);
          if (u <= 0.02 || u >= 0.98) return null;
          const from: Pt = [SMALL.x + 140, smallRowY(i) - 10];
          const p = lerpPt(from, pos((['alice', 'bob', 'david'] as const)[i]), u);
          return (
            <g key={i} opacity={1 - u * 0.6}>
              <rect x={p[0] - 70} y={p[1] - 26} width={140} height={52} rx={26} fill={GOLD} opacity={0.9} />
              <T x={p[0]} y={p[1] + 10} size={28} weight={800} color={NIGHT} anchor="middle">
                {ROWS[i].name}
              </T>
            </g>
          );
        })}
      {/* you */}
      {youShow > 0.01 && (
        <g opacity={youShow}>
          <circle cx={youPos[0]} cy={youPos[1]} r={YOU_R + 16} fill={KEY} opacity={0.18} />
          <circle cx={youPos[0]} cy={youPos[1]} r={YOU_R} fill={KEY} stroke={KEY_RIM} strokeWidth={3} />
          <T x={youPos[0]} y={youPos[1] + 12} size={36} weight={800} color={INK} anchor="middle">
            you
          </T>
          <KeyBar id={ID} x={youPos[0]} y={youPos[1] + YOU_R + 44} s={0.48} short={1} />
        </g>
      )}
      <T x={640} y={60} size={32} weight={800} color={GREEN} anchor="middle" o={g(scene.followLbl)}>
        a follow = an arrow you publish
      </T>

      {/* the small list on the left (lines 1–3) */}
      {smallO > 0.01 && (
        <>
          <SmallList x={SMALL.x} y={SMALL.y} names={listNames} o={smallO * (1 - clamp((v2 - 0.8) * 5))} hiNick={bump(g(scene.fourth))} faded={1 - clamp((v2 - 0.4) * 3)} />
          {v2 > 0.01 && <SmallList x={SMALL.x} y={lerp(-420, SMALL.y, v2)} names={v2Names} o={smallO * clamp(v2 * 2) * (1 - clamp((v3 - 0.8) * 5))} faded={1 - clamp((v3 - 0.4) * 3)} tag="newer" />}
          {v3 > 0.01 && <SmallList x={SMALL.x} y={lerp(-420, SMALL.y, v3)} names={listNames} o={smallO * clamp(v3 * 2)} tag="newest" />}
          {g(scene.repl) > 0.01 && (
            <g opacity={g(scene.repl) * (1 - l3Out)}>
              <rect x={SMALL.x + 40} y={SMALL.y - 50} width={190} height={44} rx={22} fill="#1d2433" stroke={GOLD} strokeWidth={2.5} />
              <T x={SMALL.x + 135} y={SMALL.y - 18} size={26} weight={800} color={GOLD} anchor="middle">
                replaceable
              </T>
            </g>
          )}
          {g(scene.sharp) > 0.01 && (
            <g opacity={g(scene.sharp) * (1 - l3Out)} transform={`translate(${SMALL.x + SMALL.w + 6},${SMALL.y - 28}) scale(${lerp(1.5, 1, g(scene.sharp))})`}>
              <path d="M0,-26 L26,20 L-26,20 Z" fill={BAD} stroke="#fecdd3" strokeWidth={2} strokeLinejoin="round" />
              <T x={0} y={14} size={28} weight={900} color={NIGHT} anchor="middle">
                !
              </T>
            </g>
          )}
        </>
      )}
      {/* line 3 messages */}
      <T x={640} y={56} size={30} weight={800} color={INK} anchor="middle" o={g(scene.overLbl) * (1 - l3Out)}>
        new list replaces the whole old one
      </T>
      <T x={640} y={56} size={30} weight={800} color={INK} anchor="middle" o={g(scene.carry) * (1 - l3Out)}>
        so it must carry every follow
      </T>
      <T x={640} y={56} size={30} weight={800} color={BAD} anchor="middle" o={g(scene.gone) * (1 - l3Out)}>
        missing from the new list = unfollowed
      </T>
      <Example x={1240} y={600 - 12} anchor="end" o={graphO * (1 - chain) * (1 - l3Out * 0) * clamp(small * 2 - 1)}>
        example names
      </Example>

      {/* line 2: petnames, dave_s, the address book */}
      {g(scene.petLbl) * (1 - l2Out) > 0.01 && (
        <g opacity={g(scene.petLbl) * (1 - l2Out)}>
          <T x={520} y={490} size={28} weight={800} color={GOLD} anchor="middle">
            nickname (petname) =
          </T>
          <T x={520} y={524} size={28} weight={600} color={INK} anchor="middle">
            your own name for them
          </T>
        </g>
      )}
      {g(scene.dave) * (1 - g(scene.daveAway)) > 0.01 && (
        <g opacity={g(scene.dave) * (1 - g(scene.daveAway))} transform={`translate(${g(scene.daveAway) * 120},0)`}>
          <T x={POS3.david[0] + R + 22} y={POS3.david[1] - 6} size={24} weight={600} color={DIM}>
            their profile says:
          </T>
          <text x={POS3.david[0] + R + 22} y={POS3.david[1] + 26} fontSize={26} fontFamily={MONO} fontWeight={700} fill={GREY}>
            dave_s
          </text>
          <Strike x1={POS3.david[0] + R + 18} x2={POS3.david[0] + R + 26 + 94} y={POS3.david[1] + 17} p={g(scene.daveStrike)} color={GREY} w={3} />
          <Example x={POS3.david[0] + R + 22} y={POS3.david[1] + 56}>
            made-up
          </Example>
        </g>
      )}
      {g(scene.book) * (1 - l2Out) > 0.01 && (
        <g opacity={g(scene.book) * (1 - l2Out)}>
          <rect x={700} y={50} width={360} height={500} rx={24} fill="none" stroke={GOLD} strokeWidth={3} />
          <rect x={700} y={50} width={26} height={500} rx={12} fill={GOLD} opacity={0.6} />
          <rect x={790} y={26} width={250} height={48} rx={24} fill={NIGHT} stroke={GOLD} strokeWidth={2.5} />
          <T x={915} y={59} size={26} weight={800} color={GOLD} anchor="middle">
            your address book
          </T>
          {g(scene.eye) > 0.01 && (
            <g opacity={g(scene.eye)}>
              <g transform="translate(1118,120)">
                <path d="M-30,0 Q0,-26 30,0 Q0,26 -30,0 Z" fill="none" stroke={INK} strokeWidth={3} />
                <circle r={9} fill={INK} />
              </g>
              <T x={1118} y={176} size={24} weight={700} color={INK} anchor="middle">
                anyone
              </T>
              <T x={1118} y={204} size={24} weight={700} color={INK} anchor="middle">
                can read it
              </T>
            </g>
          )}
        </g>
      )}

      {/* ═════ line 4: the chain ═════ */}
      {chain > 0.01 && l4Out < 0.999 && (
        <g opacity={1 - l4Out}>
          {/* your nickname on the first arrow */}
          <T x={(CHAIN.you[0] + CHAIN.david[0]) / 2} y={CHAIN.you[1] - 22} size={30} weight={800} color={GOLD} anchor="middle" o={g(scene.callDavid)}>
            you → david
          </T>
          {/* david's list */}
          {g(scene.davidList) > 0.01 && (
            <g opacity={g(scene.davidList)}>
              <SmallList x={CHAIN.david[0] - 135} y={lerp(CHAIN.david[1] - 120, 60, g(scene.davidList))} names={['erin']} header="david's list" />
            </g>
          )}
          {g(scene.erin) > 0.01 && (
            <>
              {(() => {
                const [a, b] = edge(CHAIN.david, CHAIN.erin, R, R);
                return <Arrow a={a} b={b} p={g(scene.erin)} color={mix(GREEN, '#bbf7d0', bump(g(scene.path2)))} w={4 + bump(g(scene.path2)) * 2} head={16} dash="10 8" />;
              })()}
              <T x={(CHAIN.david[0] + CHAIN.erin[0]) / 2} y={CHAIN.david[1] - 22} size={30} weight={800} color={GOLD} anchor="middle" o={clamp(g(scene.erin) * 2 - 1)}>
                david → erin
              </T>
              <PersonNode x={CHAIN.erin[0]} y={CHAIN.erin[1]} name="erin" dashed o={g(scene.erin)} color={DIM} />
            </>
          )}
          <T x={CHAIN.erin[0]} y={CHAIN.erin[1] + R + 64} size={52} weight={800} color={GOLD} anchor="middle" o={g(scene.dotName)}>
            david.erin
          </T>
          {g(scene.registry) > 0.01 && (
            <g opacity={g(scene.registry)}>
              <T x={CHAIN.you[0] + 20} y={CHAIN.you[1] + 190} size={30} weight={700} color={INK}>
                a chain of follows, no registry
              </T>
              <g transform={`translate(${CHAIN.you[0] - 40},${CHAIN.you[1] + 180})`}>
                <rect x={-26} y={-32} width={52} height={64} rx={6} fill="#1d2433" stroke={DIM} strokeWidth={3} />
                <line x1={-14} y1={-14} x2={14} y2={-14} stroke={DIM} strokeWidth={3} />
                <line x1={-14} y1={0} x2={14} y2={0} stroke={DIM} strokeWidth={3} />
                <Cross x={0} y={0} s={1.1} />
              </g>
            </g>
          )}
          <Example x={1240} y={588} anchor="end">
            made-up names
          </Example>
        </g>
      )}

      {/* ═════ line 5: a new device ═════ */}
      {phone > 0.01 && l5Out < 0.999 && (
        <g opacity={1 - l5Out}>
          <T x={640} y={64} size={30} weight={800} color={INK} anchor="middle" o={phone}>
            new device: your key + a relay
          </T>
          <Phone x={phoneX} y={phoneY} w={PHONE.w} h={PHONE.h}>
            <KeyBar id={ID} x={phoneX} y={phoneY - 150} s={0.5} short={1} glow={bump(g(scene.keyGlow))} />
            {/* the graph, redrawn arrow by arrow */}
            {miniO > 0.01 && (
              <g opacity={miniO}>
                <circle cx={phoneX - 70} cy={phoneY + 40} r={30} fill={KEY} stroke={KEY_RIM} strokeWidth={2.5} />
                <T x={phoneX - 70} y={phoneY + 48} size={22} weight={800} color={INK} anchor="middle">
                  you
                </T>
                {['alice', 'bob', 'david'].map((n, i) => {
                  const y = phoneY - 50 + i * 90;
                  const u = clamp(redraw - i);
                  return (
                    <g key={n} opacity={u}>
                      <Arrow a={[phoneX - 36, phoneY + 40]} b={[phoneX + 22, y]} p={u} color={GREEN} w={3} head={10} />
                      <circle cx={phoneX + 34} cy={y} r={10} fill={GREEN} />
                      <T x={phoneX + 52} y={y + 8} size={22} weight={800} color={INK}>
                        {n}
                      </T>
                    </g>
                  );
                })}
              </g>
            )}
            {g(scene.nothing) > 0.01 && (
              <T x={phoneX} y={phoneY + 70} size={72} weight={800} color={DIM} anchor="middle" o={g(scene.nothing)}>
                ?
              </T>
            )}
          </Phone>
          <T x={phoneX} y={phoneY + PHONE.h / 2 + 40} size={26} weight={700} color={DIM} anchor="middle" o={reset}>
            another new device
          </T>
          <Relay id={ID} x={RELAY.x} y={RELAY.y + (1 - g(scene.relay)) * 40} w={RELAY.w} h={RELAY.h} o={g(scene.relay)} />
          {/* the latest kind 3, on the relay's shelf */}
          {(() => {
            const ans = g(scene.answer);
            const dr = g(scene.dropped);
            const shelf: Pt = [RELAY.x + RELAY.w / 2, RELAY.y + 84];
            const inPhone: Pt = [phoneX, phoneY + 40];
            const p = lerpPt(shelf, inPhone, ans);
            const o = g(scene.relay) * (ans < 1 ? 1 : 0);
            const shelfCopyO = ans >= 1 ? g(scene.relay) * (1 - dr) : 0;
            return (
              <>
                {o > 0.01 && (
                  <g opacity={o * (1 - clamp(ans * 3 - 2))}>
                    <rect x={p[0] - 60} y={p[1] - 26} width={120} height={52} rx={8} fill="#fdfbf6" />
                    <T x={p[0]} y={p[1] + 9} size={24} weight={800} color={PAPER_INK} anchor="middle">
                      kind 3
                    </T>
                  </g>
                )}
                {shelfCopyO > 0.01 && (
                  <g opacity={shelfCopyO} transform={`translate(0,${dr * 40})`}>
                    <rect x={shelf[0] - 60} y={shelf[1] - 26} width={120} height={52} rx={8} fill="#fdfbf6" />
                    <T x={shelf[0]} y={shelf[1] + 9} size={24} weight={800} color={PAPER_INK} anchor="middle">
                      kind 3
                    </T>
                  </g>
                )}
                {dr > 0.3 && (
                  <g opacity={clamp(dr * 2 - 0.6)}>
                    <rect x={shelf[0] - 66} y={shelf[1] - 22} width={132} height={44} rx={22} fill="#2a2f39" stroke={GREY} strokeWidth={2} />
                    <T x={shelf[0]} y={shelf[1] + 9} size={24} weight={800} color={DIM} anchor="middle">
                      dropped
                    </T>
                  </g>
                )}
              </>
            );
          })()}
          <Arrow a={[phoneX - PHONE.w / 2 - 12, 250]} b={[RELAY.x + RELAY.w + 12, 250]} p={g(scene.ask)} color={INK} w={3.5} head={14} o={1 - reset} />
          <T x={(phoneX - PHONE.w / 2 + RELAY.x + RELAY.w) / 2} y={228} size={24} weight={700} color={INK} anchor="middle" o={g(scene.ask) * (1 - reset)}>
            latest kind 3?
          </T>
          <Arrow a={[phoneX - PHONE.w / 2 - 12, 250]} b={[RELAY.x + RELAY.w + 12, 250]} p={g(scene.ask2)} color={INK} w={3.5} head={14} />
          <T x={(phoneX - PHONE.w / 2 + RELAY.x + RELAY.w) / 2} y={228} size={24} weight={700} color={INK} anchor="middle" o={g(scene.ask2)}>
            latest kind 3?
          </T>
          <T x={RELAY.x + RELAY.w / 2} y={RELAY.y + RELAY.h + 50} size={26} weight={700} color={GREEN} anchor="middle" o={clamp(redraw) * (1 - g(scene.dropped))}>
            relay still has it: graph returns
          </T>
          <T x={RELAY.x + RELAY.w / 2} y={RELAY.y + RELAY.h + 50} size={26} weight={700} color={BAD} anchor="middle" o={g(scene.nothing)}>
            relay dropped it: nothing returns
          </T>
        </g>
      )}

      {/* ═════ line 6: four coats ═════ */}
      {l5Out > 0.01 && (
        <>
          <Coats
            id={ID}
            x={kEnd.x}
            y={kEnd.y}
            box={box6}
            band={BAND}
            gap={12}
            labelSize={22}
            coats={[
              { color: GOLD, label: 'profile', wrap: g(scene.c1), glow: g(scene.signedLbl) > 0 && g(scene.leadLbl) === 0 ? 0.8 : 0 },
              { color: TEAL, label: 'alphabet', wrap: g(scene.c2), glow: g(scene.leadLbl) > 0 && g(scene.fifth) === 0 ? 0.8 : 0 },
              { color: BLUE, label: 'name', wrap: g(scene.c3), glow: g(scene.leadLbl) > 0 && g(scene.fifth) === 0 ? 0.8 : 0 },
              { color: GREEN, label: 'follows', wrap: g(scene.c4), glow: g(scene.signedLbl) > 0 && g(scene.leadLbl) === 0 ? 0.8 : 0 },
              { color: ORANGE, label: g(scene.next) > 0.5 ? 'proof on other sites?' : '?', wrap: 0, empty: true, o: g(scene.fifth) },
              { color: DIM, label: '', wrap: 0, empty: true, layer: 0, o: l5Out * (1 - g(scene.c1)) },
              { color: DIM, label: '', wrap: 0, empty: true, layer: 1, o: l5Out * (1 - g(scene.c2)) },
              { color: DIM, label: '', wrap: 0, empty: true, layer: 2, o: l5Out * (1 - g(scene.c3)) },
              { color: DIM, label: '', wrap: 0, empty: true, layer: 3, o: l5Out * (1 - g(scene.c4)) },
            ]}
          />
          <KeyBar id={ID} x={kEnd.x} y={kEnd.y} s={kEnd.s} o={l5Out} sheen={sheen} />
          {/* signed and replaceable: profile and follows */}
          {g(scene.signedLbl) > 0.01 && (
            <g opacity={g(scene.signedLbl)}>
              <T x={60} y={210} size={26} weight={800} color={INK}>
                signed,
              </T>
              <T x={60} y={242} size={26} weight={800} color={INK}>
                replaceable
              </T>
              <path d={`M222,236 L${kEnd.x - box6.w / 2 - 12 - BAND / 2},${kEnd.y}`} stroke={GOLD} strokeWidth={2.5} fill="none" />
              <path d={`M222,236 L${kEnd.x - box6.w / 2 - 12 - 3 * BAND - BAND / 2},${kEnd.y - 30}`} stroke={GREEN} strokeWidth={2.5} fill="none" />
            </g>
          )}
          {g(scene.leadLbl) > 0.01 && (
            <g opacity={g(scene.leadLbl)}>
              <T x={1220} y={210} size={26} weight={800} color={INK} anchor="end">
                only lead
              </T>
              <T x={1220} y={242} size={26} weight={800} color={INK} anchor="end">
                to this key
              </T>
              <path d={`M1062,236 L${kEnd.x + box6.w / 2 + 12 + BAND + BAND / 2},${kEnd.y}`} stroke={TEAL} strokeWidth={2.5} fill="none" />
              <path d={`M1062,236 L${kEnd.x + box6.w / 2 + 12 + 2 * BAND + BAND / 2},${kEnd.y - 30}`} stroke={BLUE} strokeWidth={2.5} fill="none" />
            </g>
          )}
        </>
      )}
    </Camera>
  );
}

export function Chapter4() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
