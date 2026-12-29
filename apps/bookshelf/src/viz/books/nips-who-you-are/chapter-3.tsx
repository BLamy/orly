// Who You Are, chapter 3: the name bob@bob.example splits, its pieces fly into one well-known URL, the domain answers
// with a tiny document holding the key in raw hex, the two keys are compared byte by byte, and the name swings to
// another key while ours stays put.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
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
  GOOD,
  INK,
  KEY_RIM,
  KeyBar,
  MONO,
  PAPER_DIM,
  PAPER_INK,
  Person,
  T,
  TEAL,
  Tick,
  UI,
  bump,
  clamp,
  keyBox,
  lerp,
  mix,
  span,
} from './cast';

const voice = voiceTrack(recording);
const v = voice;
const ID = 'nips-who-you-are-3';
const GREY = '#8a8f98';

// ───────────── layout ─────────────
const NAME_FS = 110;
// widths of the big name's pieces (bold UI font, measured as share of the size)
const W = { bob: 0.62 * 3, at: 0.95, dom: 0.56 * 11 };
const nameW = (fs: number) => (W.bob + W.at + W.dom) * fs * 0.98;
// the URL, monospace, 34px
const URL_FS = 34;
const UCH = URL_FS * 0.6;
const URL = { pre: 'https://', host: 'bob.example', path: '/.well-known/nostr.json', q: '?name=', name: 'bob' };
const URL_LEN = 51;
const UX0 = 640 - (URL_LEN * UCH) / 2;
const ux = (i: number) => UX0 + i * UCH;
const URL_Y = 262;
const HOST_X = ux(8);
const PATH_X = ux(19);
const Q_X = ux(42);
const QNAME_X = ux(48);
const CLIENT = { x: 190, y: 450 };
const DOMAIN = { x: 1085, y: 450 };
// the document
const DOC = { x: 190, y: 104, w: 900, h: 380 };
// line 3 bars
const BAR_S = 0.8;
const TOP_Y = 236;
const BOT_Y = 424;
const MID_Y = 372;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const life = ch('life');
  const keyIn = ch('keyIn');
  const npubGlow = ch('npubGlow');
  const shrink = ch('shrink');
  const keyFade = ch('keyFade');
  const type = ch('type');
  const colorSplit = ch('colorSplit');
  const nameLbl = ch('nameLbl');
  const domLbl = ch('domLbl');
  const nip = ch('nip');
  const mail = ch('mail');
  const server = ch('server');
  const l0Out = ch('l0Out');
  const client = ch('client');
  const apart = ch('apart');
  const walk = ch('walk');
  const url = ch('url');
  const hiPath = ch('hiPath');
  const hiHost = ch('hiHost');
  const hiFile = ch('hiFile');
  const gloss = ch('gloss');
  const query = ch('query');
  const get = ch('get');
  const l1Out = ch('l1Out');
  const doc = ch('doc');
  const names = ch('names');
  const keys = ch('keys');
  const rawHex = ch('rawHex');
  const npubTry = ch('npubTry');
  const relays = ch('relays');
  const l2Out = ch('l2Out');
  const bars = ch('bars');
  const together = ch('together');
  const hiTop = ch('hiTop');
  const hiBot = ch('hiBot');
  const cmp = ch('cmp');
  const match = ch('match');
  const merge = ch('merge');
  const point = ch('point');
  const who = ch('who');
  const l3Out = ch('l3Out');
  const under = ch('under');
  const building = ch('building');
  const bare = ch('bare');
  const asPerson = ch('asPerson');
  const l4Out = ch('l4Out');
  const two = ch('two');
  const swing = ch('swing');
  const moves = ch('moves');
  const track = ch('track');
  const decor = ch('decor');
  const l5Out = ch('l5Out');
  const c1 = ch('c1');
  const c2 = ch('c2');
  const c3 = ch('c3');
  const g1 = ch('g1');
  const g2 = ch('g2');
  const g3 = ch('g3');
  const out = ch('out');
  const next = ch('next');

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — npub, barely speakable; bob@bob.example; name and domain; NIP-05; like email, no mail servers.
  tl.tween(keyIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(npubGlow, 1, { at: v.on(0, 'speakable') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(shrink, 1, { at: v.on(0, 'what people'), dur: 1.2, ease: ease.move });
  tl.tween(keyFade, 1, { at: v.on(0, 'bob'), dur: 0.8, ease: ease.move });
  tl.tween(type, 1, { at: v.on(0, 'bob') - 0.05, dur: 1.5, ease: ease.linear });
  tl.tween(colorSplit, 1, { at: v.on(0, 'name at') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(nameLbl, 1, { at: v.on(0, 'name at') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(domLbl, 1, { at: v.on(0, 'domain') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(nip, 1, { at: v.on(0, 'nip') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(mail, 1, { at: v.on(0, 'email') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(server, 1, { at: v.on(0, 'without') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l0Out, 1, { at: v.at(1) - 0.1, dur: 0.6, ease: ease.move });

  // 1 — split, walk to the domain, build the well-known URL, GET.
  tl.tween(client, 1, { at: v.on(1, 'client') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(apart, 1, { at: v.on(1, 'splits') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(walk, 1, { at: v.on(1, 'walks') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(url, 1, { at: v.on(1, 'asks') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(hiPath, 1, { at: v.on(1, 'well-known') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(hiPath, 0, { at: v.on(1, 'that domain') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(hiHost, 1, { at: v.on(1, 'that domain') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(hiHost, 0, { at: v.on(1, 'nostr file') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(hiFile, 1, { at: v.on(1, 'nostr file') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(gloss, 1, { at: v.on(1, 'every host') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(hiFile, 0, { at: v.on(1, 'with the name') - 0.05, dur: 0.4, ease: ease.move });
  tl.tween(query, 1, { at: v.on(1, 'with the name') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(get, 1, { at: v.on(1, 'plain') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(l1Out, 1, { at: v.end(1) + 0.2, dur: 0.6, ease: ease.move });

  // 2 — the answer: names → raw hex key; never an npub; a recommended relays map.
  tl.tween(doc, 1, { at: v.on(2, 'tiny') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(names, 1, { at: v.on(2, 'names map') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(keys, 1, { at: v.on(2, 'keys') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(rawHex, 1, { at: v.on(2, 'raw hex') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(npubTry, 1, { at: v.on(2, 'never') - 0.3, dur: 1.8, ease: ease.linear });
  tl.tween(relays, 1, { at: v.on(2, 'kind') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(l2Out, 1, { at: v.end(2) + 0.25, dur: 0.6, ease: ease.move });

  // 3 — one comparison, byte by byte; a match; the name points at the key; who runs it is not shown.
  tl.tween(bars, 1, { at: v.at(3) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(together, 1, { at: v.on(3, 'one comparison') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(hiTop, 1, { at: v.on(3, "domain's key") - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(hiBot, 1, { at: v.on(3, 'signing key') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(cmp, 32, { at: v.on(3, 'signing key') + 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(match, 1, { at: v.on(3, 'a match') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(merge, 1, { at: v.on(3, 'name points') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(point, 1, { at: v.on(3, 'name points') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(who, 1, { at: v.on(3, 'not that') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(l3Out, 1, { at: v.end(3) + 0.3, dur: 0.6, ease: ease.move });

  // 4 — the underscore: _@bob.example shows as just bob.example; a domain as a person.
  tl.tween(under, 1, { at: v.on(4, 'underscore') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(building, 1, { at: v.on(4, 'domain itself') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(bare, 1, { at: v.on(4, 'displays') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(asPerson, 1, { at: v.on(4, 'a domain as') - 0.05, dur: 0.8, ease: ease.move });
  tl.tween(l4Out, 1, { at: v.end(4) + 0.3, dur: 0.6, ease: ease.move });

  // 5 — the name can move to another key; track the key; the name is decoration.
  tl.tween(two, 1, { at: v.at(5) - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(swing, 1, { at: v.on(5, 'point that name') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(moves, 1, { at: v.on(5, 'claim that can move') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(track, 1, { at: v.on(5, 'track') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(decor, 1, { at: v.on(5, 'decoration') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(l5Out, 1, { at: v.at(6) - 0.2, dur: 0.9, ease: ease.move });

  // 6 — three coats; outward.
  tl.tween(c1, 1, { at: v.on(6, 'profile') - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(c2, 1, { at: v.on(6, 'alphabet') - 0.15, dur: 0.7, ease: ease.move });
  tl.tween(c3, 1, { at: v.on(6, 'name at a') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(g1, 1, { at: v.on(6, 'profile') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(g2, 1, { at: v.on(6, 'alphabet') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(g3, 1, { at: v.on(6, 'name at a') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(out, 1, { at: v.on(6, 'turns outward') - 0.05, dur: 1.0, ease: ease.draw });
  tl.tween(next, 1, { at: v.on(6, 'follow list') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, keyIn, npubGlow, shrink, keyFade, type, colorSplit, nameLbl, domLbl, nip, mail, server, l0Out, client, apart, walk,
    url, hiPath, hiHost, hiFile, gloss, query, get, l1Out, doc, names, keys, rawHex, npubTry, relays, l2Out, bars, together,
    hiTop, hiBot, cmp, match, merge, point, who, l3Out, under, building, bare, asPerson, l4Out, two, swing, moves, track,
    decor, l5Out, c1, c2, c3, g1, g2, g3, out, next,
  };
}
const scene = buildScene();

function Building({ x, y, s = 1, o = 1, color = BLUE }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-34,34 L-34,-14 L0,-38 L34,-14 L34,34 Z" fill="none" stroke={color} strokeWidth={4} strokeLinejoin="round" />
      {[-18, 0, 18].map((dx) => (
        <rect key={dx} x={dx - 5} y={-6} width={10} height={30} rx={2} fill={color} />
      ))}
    </g>
  );
}
function Server({ x, y, s = 1, o = 1, color = GREY }: { x: number; y: number; s?: number; o?: number; color?: string }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      {[-30, 0, 30].map((dy) => (
        <g key={dy}>
          <rect x={-46} y={dy - 12} width={92} height={24} rx={6} fill="#262b35" stroke={color} strokeWidth={2.5} />
          <circle cx={30} cy={dy} r={4} fill={color} />
        </g>
      ))}
    </g>
  );
}
function Envelope({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-40} y={-27} width={80} height={54} rx={7} fill="#1d2433" stroke={INK} strokeWidth={3} />
      <path d="M-40,-24 L0,6 L40,-24" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}
function Laptop({ x, y, o = 1 }: { x: number; y: number; o?: number }) {
  if (o <= 0.005) return null;
  return (
    <g opacity={clamp(o)} transform={`translate(${x},${y})`}>
      <rect x={-56} y={-44} width={112} height={72} rx={8} fill="#1d2433" stroke={INK} strokeWidth={3} />
      <path d="M-72,36 L72,36 L62,26 L-62,26 Z" fill={INK} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K,>(c: ChannelRef<K>) => s.get(c);
  const t = g(scene.life);
  const sheen = ((t % 7) / 7) * 1.8 - 0.4;
  const shrink = g(scene.shrink);
  const l0Out = g(scene.l0Out);
  const apart = g(scene.apart);
  const url = g(scene.url);
  const query = g(scene.query);
  const l1Out = g(scene.l1Out);
  const doc = g(scene.doc);
  const l2Out = g(scene.l2Out);
  const bars = g(scene.bars);
  const together = g(scene.together);
  const merge = g(scene.merge);
  const l3Out = g(scene.l3Out);
  const under = g(scene.under);
  const bare = g(scene.bare);
  const asPerson = g(scene.asPerson);
  const l4Out = g(scene.l4Out);
  const two = g(scene.two);
  const swing = g(scene.swing);
  const decor = g(scene.decor);
  const l5Out = g(scene.l5Out);
  const walk = g(scene.walk);
  const cmp = g(scene.cmp);

  // ── line 0: the key with two coats, shrinking to the bottom ──
  const k0 = { x: 640, y: 330, s: 0.82 };
  const box0 = keyBox(k0.s);
  const sc = lerp(1, 0.7, shrink);
  const ky = lerp(k0.y, 480, shrink);
  const keyGroupO = g(scene.keyIn) * (1 - g(scene.keyFade));

  // ── the big name (lines 0, 1) ──
  const typed = g(scene.type);
  const nFs = NAME_FS;
  const nX0 = 640 - nameW(nFs) / 2;
  const bobW = W.bob * nFs;
  const atW = W.at * nFs;
  const pieces = 'bob@bob.example';
  const shown = Math.floor(typed * pieces.length + 0.001);
  const nameY = 290;
  // after the split: bob to the left, the domain to the right; then into the URL
  const bobX = lerp(lerp(nX0, 150, apart), QNAME_X, query);
  const bobY = lerp(lerp(nameY, 160, apart), URL_Y, query);
  const bobFs = lerp(lerp(nFs, 60, apart), URL_FS, query);
  const domX = lerp(lerp(nX0 + bobW + atW, 900, apart), lerp(DOMAIN.x - 90, HOST_X, url), walk);
  const domY = lerp(lerp(nameY, 160, apart), lerp(DOMAIN.y - 72, URL_Y, url), walk);
  const domFs = lerp(lerp(nFs, 60, apart), lerp(30, URL_FS, url), walk);
  const nameO = (1 - l1Out) * (typed > 0 ? 1 : 0);
  const split = g(scene.colorSplit);

  // ── line 2: the document ──
  const docR = {
    x: lerp(DOMAIN.x - 80, DOC.x, doc),
    y: lerp(DOMAIN.y - 60, DOC.y, doc),
    w: lerp(160, DOC.w, doc),
    h: lerp(120, DOC.h, doc),
  };
  const docO = clamp(doc * 3) * (1 - l2Out);
  const contentO = clamp(doc * 2 - 1);
  const npubTry = g(scene.npubTry);
  const tryX = npubTry < 0.5 ? lerp(1300, 760, npubTry * 2) : lerp(760, 1300, (npubTry - 0.5) * 2);
  const namesPill = { x: 700, y: 236 };

  // ── line 3: the two keys ──
  const topY = lerp(TOP_Y, TOP_Y + 26, together);
  const botY = lerp(BOT_Y, BOT_Y - 26, together);
  const mTop = lerp(topY, MID_Y, merge);
  const mBot = lerp(botY, MID_Y, merge);
  const pairGreen = (i: number) => (cmp > i ? GOOD : undefined);
  const topFromPill = bars;

  // ── lines 4–5 ──
  const keyL4 = { x: 640, y: MID_Y, s: BAR_S };
  const keyA = { x: 330, y: 400 };
  const keyB = { x: 950, y: 400 };

  // ── line 6 ──
  const k6 = { x: 640, y: 330, s: 0.7 };
  const box6 = keyBox(k6.s);

  // the persistent key from line 3 on: top bar → merged bar → line 5 pill A → line 6 bar
  let kx = 640;
  let kyy = mTop;
  let ks = BAR_S;
  let kshort = 0;
  if (bars < 1) {
    kx = lerp(namesPill.x, 640, topFromPill);
    kyy = lerp(namesPill.y, mTop, topFromPill);
    ks = lerp(0.62, BAR_S, topFromPill);
    kshort = 1 - topFromPill;
  }
  if (two > 0) {
    kx = lerp(keyL4.x, keyA.x, two);
    kyy = lerp(keyL4.y, keyA.y, two);
    ks = lerp(BAR_S, 0.85, two);
    kshort = two;
  }
  if (l5Out > 0) {
    kx = lerp(keyA.x, k6.x, l5Out);
    kyy = lerp(keyA.y, k6.y, l5Out);
    ks = lerp(0.85, k6.s, l5Out);
    kshort = 1 - l5Out;
  }
  const mainKeyO = (bars > 0 ? 1 : g(scene.keys) * docO) * (l5Out > 0 ? 0 : 1);

  // name over the key, lines 3–5
  const l3Name = g(scene.point);
  const exampleO = (typed > 0 ? 1 : 0) * (1 - l5Out);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Drift t={t} color={BLUE} />

      {/* ═════ line 0 ═════ */}
      {keyGroupO > 0.01 && (
        <g opacity={keyGroupO} transform={`translate(640,${ky}) scale(${sc}) translate(-640,${-k0.y})`}>
          <Coats
            id={ID}
            x={k0.x}
            y={k0.y}
            box={box0}
            coats={[
              { color: GOLD, label: 'profile', wrap: 1 },
              { color: TEAL, label: 'alphabet', wrap: 1, glow: bump(g(scene.npubGlow)) },
            ]}
            band={40}
            gap={14}
            labelSize={26}
          />
          <KeyBar id={ID} x={k0.x} y={k0.y} s={k0.s} sheen={sheen} />
        </g>
      )}
      {/* the big name */}
      {nameO > 0.01 && (
        <g opacity={nameO}>
          {walk < 1 || url < 0.999 ? (
            <text x={domX} y={domY} fontSize={domFs} fontFamily={walk > 0.5 ? MONO : UI} fontWeight={800} fill={mix(INK, BLUE, split)} textLength={walk > 0.5 && shown >= 15 ? 11 * domFs * 0.6 : undefined} lengthAdjust="spacingAndGlyphs">
              {pieces.slice(4, Math.max(4, shown))}
            </text>
          ) : null}
          {query < 1 && (
            <text x={bobX} y={bobY} fontSize={bobFs} fontFamily={query > 0.5 ? MONO : UI} fontWeight={800} fill={INK} textLength={query > 0.5 ? 3 * bobFs * 0.6 : undefined} lengthAdjust="spacingAndGlyphs">
              {pieces.slice(0, Math.min(3, shown))}
            </text>
          )}
          <text x={nX0 + bobW} y={nameY} fontSize={nFs} fontFamily={UI} fontWeight={800} fill={mix(INK, DIM, split)} opacity={1 - clamp(apart * 3)}>
            {shown > 3 ? '@' : ''}
          </text>
        </g>
      )}
      <T x={nX0 + bobW / 2} y={nameY + 66} size={30} weight={700} color={INK} anchor="middle" o={g(scene.nameLbl) * (1 - clamp(apart * 3))}>
        name
      </T>
      <T x={nX0 + bobW + atW + (W.dom * nFs) / 2} y={nameY + 66} size={30} weight={700} color={BLUE} anchor="middle" o={g(scene.domLbl) * (1 - clamp(apart * 3))}>
        domain
      </T>
      <g opacity={g(scene.nip) * (1 - l0Out)}>
        <rect x={568} y={88} width={144} height={52} rx={26} fill="#13274a" stroke={BLUE} strokeWidth={2.5} />
        <T x={640} y={124} size={30} weight={800} color={BLUE} anchor="middle">
          NIP-05
        </T>
      </g>
      <g opacity={(1 - l0Out)}>
        <Envelope x={190} y={112} o={g(scene.mail)} />
        <T x={250} y={122} size={28} weight={700} color={INK} o={g(scene.mail)}>
          looks like email
        </T>
        {g(scene.server) > 0.01 && (
          <g transform={`translate(${lerp(1320, 1150, clamp(g(scene.server) * 1.5))},0)`}>
            <Server x={0} y={112} s={0.8} />
            <Cross x={0} y={112} s={1.1} p={clamp(g(scene.server) * 2 - 0.6)} />
          </g>
        )}
        <T x={1080} y={122} size={28} weight={700} color={BAD} anchor="end" o={clamp(g(scene.server) * 2 - 0.6)}>
          no email servers
        </T>
      </g>

      {/* ═════ line 1 ═════ */}
      {l1Out < 0.999 && (
        <g opacity={1 - l1Out}>
          <Laptop x={CLIENT.x} y={CLIENT.y} o={g(scene.client)} />
          <T x={CLIENT.x} y={CLIENT.y + 80} size={28} weight={700} color={INK} anchor="middle" o={g(scene.client)}>
            client
          </T>
          {walk > 0.01 && (
            <g opacity={clamp(walk * 2)}>
              <Server x={DOMAIN.x} y={DOMAIN.y - 4} s={1} color={BLUE} />
              <T x={DOMAIN.x} y={DOMAIN.y + 80} size={28} weight={700} color={BLUE} anchor="middle">
                web server
              </T>
            </g>
          )}
          {url > 0.01 && (
            <text x={UX0} y={URL_Y} fontSize={URL_FS} fontFamily={MONO} fontWeight={700} fill={DIM} opacity={clamp(url * 2)} textLength={8 * UCH} lengthAdjust="spacingAndGlyphs">
              {URL.pre}
            </text>
          )}
          {url > 0.999 && (
            <text x={HOST_X} y={URL_Y} fontSize={URL_FS} fontFamily={MONO} fontWeight={800} fill={BLUE} textLength={11 * UCH} lengthAdjust="spacingAndGlyphs">
              {URL.host}
            </text>
          )}
          {url > 0.01 && (
            <>
              {g(scene.hiHost) > 0.01 && <rect x={HOST_X - 6} y={URL_Y - 34} width={URL.host.length * UCH + 12} height={46} rx={8} fill={BLUE} opacity={0.25 * g(scene.hiHost)} />}
              {g(scene.hiPath) > 0.01 && <rect x={PATH_X - 6} y={URL_Y - 34} width={URL.path.length * UCH + 12} height={46} rx={8} fill={GOLD} opacity={0.25 * g(scene.hiPath)} />}
              {g(scene.hiFile) > 0.01 && <rect x={PATH_X + 13 * UCH - 6} y={URL_Y - 34} width={10 * UCH + 12} height={46} rx={8} fill={GOLD} opacity={0.3 * g(scene.hiFile)} />}
              <text x={PATH_X} y={URL_Y} fontSize={URL_FS} fontFamily={MONO} fontWeight={700} fill={INK} opacity={clamp(url * 2 - 0.6)} textLength={23 * UCH} lengthAdjust="spacingAndGlyphs">
                {URL.path}
              </text>
              <text x={Q_X} y={URL_Y} fontSize={URL_FS} fontFamily={MONO} fontWeight={700} fill={GOLD} opacity={query} textLength={6 * UCH} lengthAdjust="spacingAndGlyphs">
                {URL.q}
              </text>
            </>
          )}
          {query > 0.999 && (
            <text x={QNAME_X} y={URL_Y} fontSize={URL_FS} fontFamily={MONO} fontWeight={800} fill={INK} textLength={3 * UCH} lengthAdjust="spacingAndGlyphs">
              {URL.name}
            </text>
          )}
          <T x={PATH_X + (URL.path.length * UCH) / 2} y={URL_Y + 56} size={28} weight={600} color={GOLD} anchor="middle" o={g(scene.gloss)}>
            a fixed place for a file on any site
          </T>
          {g(scene.get) > 0.01 && (
            <>
              <Arrow a={[CLIENT.x + 90, CLIENT.y]} b={[DOMAIN.x - 70, DOMAIN.y]} p={g(scene.get)} color={INK} w={4} head={18} />
              <T x={(CLIENT.x + DOMAIN.x) / 2} y={CLIENT.y - 22} size={34} weight={800} color={INK} anchor="middle" o={clamp(g(scene.get) * 2)}>
                GET
              </T>
              <T x={(CLIENT.x + DOMAIN.x) / 2} y={CLIENT.y + 50} size={26} weight={600} color={DIM} anchor="middle" o={clamp(g(scene.get) * 2 - 1)}>
                a plain web request
              </T>
            </>
          )}
        </g>
      )}

      {/* ═════ line 2: the document ═════ */}
      {docO > 0.01 && (
        <Card id={ID} x={docR.x} y={docR.y} w={docR.w} h={docR.h} o={docO}>
          <g opacity={contentO}>
            <text x={DOC.x + 32} y={DOC.y + 52} fontSize={30} fontFamily={MONO} fontWeight={800} fill={PAPER_INK}>
              nostr.json
            </text>
            <T x={DOC.x + 32} y={DOC.y + 144} size={26} weight={800} color={PAPER_DIM} o={g(scene.names)}>
              names
            </T>
            <text x={DOC.x + 170} y={DOC.y + 145} fontSize={36} fontFamily={MONO} fontWeight={800} fill={PAPER_INK} opacity={g(scene.names)}>
              bob
            </text>
            <Arrow a={[DOC.x + 250, DOC.y + 132]} b={[DOC.x + 350, DOC.y + 132]} p={g(scene.keys)} color={PAPER_INK} w={3.5} head={14} />
            <T x={namesPill.x + 150} y={DOC.y + 206} size={26} weight={800} color="#b0277a" anchor="end" o={g(scene.rawHex)}>
              raw hex only
            </T>
            <T x={DOC.x + 32} y={DOC.y + 290} size={26} weight={800} color={PAPER_DIM} o={g(scene.relays)}>
              relays
            </T>
            <text x={DOC.x + 480} y={DOC.y + 291} fontSize={26} fontFamily={MONO} fontWeight={700} fill={PAPER_INK} opacity={g(scene.relays)}>
              {'→ wss://relay.example.com'}
            </text>
            <T x={DOC.x + DOC.w - 30} y={DOC.y + 52} size={24} weight={700} color="#a16207" anchor="end" o={g(scene.relays)}>
              relays: recommended, not required
            </T>
            <T x={DOC.x + 480} y={DOC.y + 330} size={24} weight={600} color={PAPER_DIM} o={g(scene.relays)}>
              where this key publishes
            </T>
            <T x={DOC.x + DOC.w - 30} y={DOC.y + 364} size={22} weight={500} color={PAPER_DIM} anchor="end" o={g(scene.relays)}>
              an example relay
            </T>
          </g>
        </Card>
      )}
      {docO > 0.01 && g(scene.relays) > 0.01 && <KeyBar id={ID} x={DOC.x + 320} y={DOC.y + 280} s={0.5} short={1} o={g(scene.relays) * docO} />}
      {/* the npub that tries to sit in the names map */}
      {npubTry > 0.01 && npubTry < 0.999 && docO > 0.01 && (
        <g transform={`translate(${tryX},${namesPill.y - 2})`}>
          <rect x={-130} y={-30} width={260} height={60} rx={30} fill="#14625a" stroke={TEAL} strokeWidth={2.5} />
          <text x={0} y={10} fontSize={26} fontFamily={MONO} fontWeight={700} fill="#e6fffb" textAnchor="middle">
            npub180cvv0…
          </text>
          <Cross x={-150} y={-36} s={0.8} o={clamp((npubTry - 0.35) * 6) * (1 - clamp((npubTry - 0.85) * 8))} />
        </g>
      )}

      {/* ═════ line 3: two keys, one comparison ═════ */}
      {bars > 0.01 && l3Out < 0.999 && (
        <g opacity={1 - l3Out}>
          <KeyBar id={ID} x={640} y={lerp(700, mBot, bars)} s={BAR_S} o={(1 - merge) * clamp(bars * 2)} pairColor={pairGreen} glow={bump(g(scene.hiBot))} />
          <T x={640 - keyBox(BAR_S).w / 2} y={topY - 76} size={28} weight={700} color={mix(DIM, INK, g(scene.hiTop) > 0 ? 1 : 0)} o={clamp(bars * 2 - 1) * (1 - merge)}>
            key from the domain
          </T>
          <T x={640 - keyBox(BAR_S).w / 2} y={botY + 100} size={28} weight={700} color={mix(DIM, INK, g(scene.hiBot) > 0 ? 1 : 0)} o={clamp(bars * 2 - 1) * (1 - merge)}>
            key that signed the profile
          </T>
          <Tick x={640 + keyBox(BAR_S).w / 2 + 52} y={lerp((topY + botY) / 2, MID_Y, merge)} s={1.1} p={g(scene.match) * 1.5} />
          <T x={640 + keyBox(BAR_S).w / 2 + 52} y={lerp((topY + botY) / 2, MID_Y, merge) + 66} size={28} weight={800} color={GOOD} anchor="middle" o={g(scene.match)}>
            match
          </T>
        </g>
      )}
      {/* the name over the key (lines 3–5) */}
      {(l3Name > 0.01 || two > 0) && (() => {
        const o = clamp(l3Name * 2) * (1 - l5Out);
        const nameX = 640;
        const nY = lerp(150, 150, two);
        const undO = under;
        const atX = nameX;
        const label = bare > 0.5 && l4Out < 0.5 ? 'bob.example' : undefined;
        const fs = 64;
        const tip: [number, number] = two > 0 ? [lerp(lerp(640, keyA.x, two), keyB.x, swing), keyA.y - 54] : [640, MID_Y - keyBox(BAR_S).h / 2 - 12];
        const nameColorO = 1 - decor;
        return (
          <g opacity={o}>
            {/* the identifier */}
            <text x={atX} y={nY} fontSize={fs} fontFamily={UI} fontWeight={800} textAnchor="middle" fill={nameColorO > 0.5 ? INK : 'none'} stroke={decor > 0.01 ? DIM : 'none'} strokeWidth={decor > 0.01 ? 2 : 0} opacity={two > 0 ? lerp(1, 0.9, swing) : 1}>
              {label ? (
                <tspan fill={nameColorO > 0.5 ? BLUE : 'none'}>{label}</tspan>
              ) : (
                <>
                  <tspan fill={nameColorO > 0.5 ? mix(INK, GOLD, undO * (1 - l4Out)) : 'none'}>{undO > 0.5 && l4Out < 0.5 ? '_' : 'bob'}</tspan>
                  <tspan fill={nameColorO > 0.5 ? DIM : 'none'}>@</tspan>
                  <tspan fill={nameColorO > 0.5 ? BLUE : 'none'}>bob.example</tspan>
                </>
              )}
            </text>
            <Arrow a={[640, nY + 22]} b={tip} p={clamp(l3Name * 1.3)} color={decor > 0.5 ? DIM : INK} w={4} head={16} dash={decor > 0.5 ? '8 8' : undefined} />
          </g>
        );
      })()}
      <T x={700} y={MID_Y - 120} size={28} weight={700} color={INK} o={g(scene.point) * (1 - l3Out)}>
        the name points at this key
      </T>
      {g(scene.who) > 0.01 && (
        <g opacity={g(scene.who) * (1 - l3Out)}>
          <Person x={1080} y={124} s={1.1} color={GREY} />
          <T x={1120} y={110} size={44} weight={800} color={GREY}>
            ?
          </T>
          <T x={1080} y={192} size={24} weight={600} color={DIM} anchor="middle">
            who runs it? not shown
          </T>
        </g>
      )}

      {/* the key itself */}
      <KeyBar id={ID} x={kx} y={kyy} s={ks} short={kshort} o={mainKeyO} pairColor={l3Out < 1 && two === 0 ? pairGreen : undefined} sheen={kshort > 0.5 ? -1 : sheen} glow={bump(g(scene.hiTop)) + bump(span(asPerson, 0.3, 1)) * 1.2} />

      {/* ═════ line 4 ═════ */}
      {l3Out > 0.5 && l4Out < 0.999 && (
        <g opacity={1 - l4Out}>
          <T x={668} y={240} size={30} weight={700} color={GOLD} o={g(scene.building) * (1 - bare)}>
            _ = the domain itself
          </T>
          <T x={668} y={240} size={30} weight={700} color={INK} o={bare}>
            _@bob.example → bob.example
          </T>
          <Building x={260} y={140} s={1.1} o={g(scene.building) * (1 - asPerson)} />
          <Person x={260} y={140} s={1.2} color={BLUE} o={asPerson} />
          <T x={260} y={214} size={24} weight={700} color={BLUE} anchor="middle" o={asPerson}>
            a domain as a person
          </T>
        </g>
      )}

      {/* ═════ line 5: the name can move ═════ */}
      {two > 0.01 && l5Out < 0.999 && (
        <g opacity={1 - l5Out}>
          <KeyBar id={ID} x={keyB.x} y={keyB.y} s={0.85} short={1} alt text="9d2f…a8b2" o={swing} />
          <Example x={keyB.x} y={keyB.y + 82} anchor="middle" o={swing}>
            a made-up key
          </Example>
          <T x={890} y={236} size={30} weight={700} color={BAD} o={g(scene.moves)}>
            the name can move
          </T>
          {g(scene.track) > 0.01 && (
            <g opacity={g(scene.track)}>
              <path d={`M${keyA.x - 210},${keyA.y - 40} L${keyA.x - 226},${keyA.y - 40} L${keyA.x - 226},${keyA.y + 40} L${keyA.x - 210},${keyA.y + 40}`} fill="none" stroke={GOOD} strokeWidth={4} />
              <path d={`M${keyA.x + 210},${keyA.y - 40} L${keyA.x + 226},${keyA.y - 40} L${keyA.x + 226},${keyA.y + 40} L${keyA.x + 210},${keyA.y + 40}`} fill="none" stroke={GOOD} strokeWidth={4} />
              <T x={keyA.x} y={keyA.y + 90} size={28} weight={800} color={GOOD} anchor="middle">
                follow the key, not the name
              </T>
            </g>
          )}
        </g>
      )}

      {/* example names, while they are on the stage */}
      <Example x={1240} y={56} anchor="end" o={exampleO}>
        bob, bob.example: example names
      </Example>

      {/* ═════ line 6: three coats ═════ */}
      {l5Out > 0.01 && (
        <Coats
          id={ID}
          x={k6.x}
          y={k6.y}
          box={box6}
          coats={[
            { color: GOLD, label: 'profile', wrap: g(scene.c1), glow: bump(g(scene.g1)) },
            { color: TEAL, label: 'alphabet', wrap: g(scene.c2), glow: bump(g(scene.g2)) },
            { color: BLUE, label: 'name at a domain', wrap: g(scene.c3), glow: bump(g(scene.g3)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 0, o: l5Out * (1 - g(scene.c1)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 1, o: l5Out * (1 - g(scene.c2)) },
            { color: DIM, label: '', wrap: 0, empty: true, layer: 2, o: l5Out * (1 - g(scene.c3)) },
          ]}
          band={40}
          gap={14}
          labelSize={26}
        />
      )}
      {l5Out > 0.01 && <KeyBar id={ID} x={kx} y={kyy} s={ks} short={kshort} sheen={sheen} />}
      {g(scene.out) > 0.01 && (
        <>
          <Arrow a={[1105, 222]} b={[1228, 150]} p={g(scene.out)} color={GREEN_NEXT} w={4} head={16} dash="2 10" />
          <T x={1236} y={112} size={30} weight={800} color={GREEN_NEXT} anchor="end" o={g(scene.next)}>
            next: who you follow
          </T>
        </>
      )}
    </Camera>
  );
}
const GREEN_NEXT = '#34d399';

export function Chapter3() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
