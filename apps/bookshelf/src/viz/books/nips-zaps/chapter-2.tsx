// Zaps, chapter 2: the zap request, kind 9734. A big green card is composed field by field, condenses to its
// kind number and seal while its tags are read out, is turned away from a relay, is stringified and URL-encoded
// into a GET to the wallet server, is baked into an invoice, and ends folded into an envelope beside the empty
// invoice that comes back.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Arc, Band, Bolt, Card, CastDefs, Cross, DESC_BITS, DIM, DigestGrid, Envelope, HASH_SHORT, GREEN, INK, NOTE_SHORT, ORANGE, Person, Pill, RECIPIENT_SHORT,
  MONO, RED, REQUEST_JSON, RIGHT, Relay, Row, SENDER_SHORT, SLATE, SLATE_LIT, Seal, Tick, Txt, WalletServer, YELLOW, arcAt,
  bump, clamp, lerp, monoW, smooth, typed,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry and data
// ---------------------------------------------------------------------------
// the full card (line 0)
const CARD = { x: 390, y: 60, w: 500, h: 425 };
const NUM_X = CARD.x + 34;
const KEY_X = CARD.x + 62;
const VAL_X = CARD.x + 232;
const ROW_Y = [218, 258, 298, 338, 378, 418, 458];
const ROWS: { k: string; v: string }[] = [
  { k: 'id', v: 'a41c…09de' },
  { k: 'pubkey', v: SENDER_SHORT },
  { k: 'created_at', v: '1700003600' },
  { k: 'kind', v: '9734' },
  { k: 'tags', v: '[ 4 tags ]' },
  { k: 'content', v: '"great note ⚡"' },
  { k: 'sig', v: '5d02…c7f1' },
];
const SEAL = { x: CARD.x + CARD.w - 50, y: ROW_Y[6] - 9 };

// the compact card: kind number, name, seal
const CW = 300;
const CH = 160;
type Pos = { x: number; y: number; k: number };
const AT_TAGS: Pos = { x: 50, y: 200, k: 1 };
const AT_RELAY: Pos = { x: 70, y: 210, k: 1 };
const AT_TOP: Pos = { x: 60, y: 40, k: 0.8 };
const AT_WHY: Pos = { x: 120, y: 190, k: 1.25 };

// the tags drawer
const DR = { x: 410, y: 80, w: 820, h: 430 };
const TAG_Y = [190, 280, 370, 455];
const TAG_KX = DR.x + 36;
const TAG_VX = DR.x + 190;

// the relay and the road to it (line 2)
const RELAY = { x: 1010, y: 290 };
const BLOCK_X = 690;

// the stringified request (line 3): three lines of the real JSON, then of its URL encoding
// The first three lines are broken where a JSON token ends, so nothing is cut mid-word; the rest is shortened.
const ENCODED = encodeURIComponent(REQUEST_JSON);
const CUTS = [0, REQUEST_JSON.indexOf('"b1a6'), REQUEST_JSON.indexOf('"created_at'), REQUEST_JSON.indexOf('["relays')];
const JSON_LINES = [0, 1, 2].map((i) => REQUEST_JSON.slice(CUTS[i], CUTS[i + 1]));
const ENC_LINES = JSON_LINES.map((l) => encodeURIComponent(l));
const LINE_FROM = [0, JSON_LINES[0].length, JSON_LINES[0].length + JSON_LINES[1].length];
const JSON_TOTAL = LINE_FROM[2] + JSON_LINES[2].length;
const BLOCK_SIZE = 26;
const BLOCK_X0 = 60;
const BLOCK_Y = [290, 340, 390];
const URL_SIZE = 32;
const URL1 = 'GET https://wallet.example/lnurlp/derek/cb';
const QUERY = '?amount=21000&nostr=';
const URL_X = 60;
const URL_Y1 = 262;
const URL_Y2 = 326;

// the wallet server and the invoice it makes
const SERVER = { x: 1110, y: 330, s: 0.9 };
const INV = { x: 560, y: 150, w: 390, h: 320 };
const SLOT: Pos = { x: 605, y: 232, k: 1 };

// line 5
const ENV = { x: 320, y: 300, w: 470, h: 300 };
const INV2 = { x: 790, y: 160, w: 420, h: 290 };
// the description-hash box, and the fingerprint that lands in it
const DH = { x: INV2.x + 30, y: INV2.y + 134, w: INV2.w - 60, h: 80 };
const FP_CELL = 3.6;
const FP_GAP = 0.8;
const FP_AT = { x: DH.x + 12, y: DH.y + 6 };
const FP_FROM = { x: ENV.x + ENV.w / 2 - 40, y: ENV.y - 10 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const show = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const hide = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: compose, kind 9734, seven fields, a signature, tags
  const cardIn = ch('cardIn');
  const compose = ch('compose');
  const kindDigits = ch('kindDigits');
  const zapName = ch('zapName');
  const nums = ch('nums');
  const seal = ch('seal');
  const condense = ch('condense'); // full card → compact card
  const cc = tl.channel<Pos>('cc', AT_TAGS);
  const drawer = ch('drawer');
  show(cardIn, 0, 0.6);
  tl.tween(compose, 1, { at: 0.3, dur: voice.after(0, 'event') - 0.3, ease: ease.linear });
  tl.set(kindDigits, 1, voice.on(0, 'nine') - 0.05);
  tl.set(kindDigits, 2, voice.on(0, 'seven') - 0.05);
  tl.set(kindDigits, 3, voice.on(0, 'three') - 0.05);
  tl.set(kindDigits, 4, voice.on(0, 'four') - 0.05);
  show(zapName, voice.on(0, 'zap request') - 0.1, 0.5);
  tl.tween(nums, 1, { at: voice.on(0, 'seven fields') - 0.1, dur: 1.3, ease: ease.linear });
  tl.tween(seal, 1, { at: voice.on(0, 'signature') - 0.1, dur: 0.6, ease: ease.pop });
  const tagsAt = voice.on(0, 'tags') - 0.15;
  tl.tween(condense, 1, { at: tagsAt, dur: 1.0, ease: ease.move });
  tl.tween(drawer, 1, { at: tagsAt + 0.2, dur: 0.9, ease: ease.move });
  const relaysLit = ch('relaysLit');
  const amountLit = ch('amountLit');
  show(relaysLit, voice.on(0, 'where the receipt') - 0.05, 0.4);
  show(amountLit, voice.on(0, 'how much') - 0.05, 0.4);
  hide(relaysLit, voice.end(0) + 0.2, 0.4);
  hide(amountLit, voice.end(0) + 0.2, 0.4);

  // line 1: the checklist
  const tagHi = [ch('t0'), ch('t1'), ch('t2'), ch('t3')];
  const callout = [ch('c0'), ch('c1'), ch('c2'), ch('c3')];
  const sum = ch('sum');
  const delivery = ch('delivery');
  const tagWords = ['relays', 'amount', 'p:', 'e:'];
  const calloutWords = ['publish my', 'twenty one thousand', 'the person', 'the exact note'];
  tagWords.forEach((w, i) => {
    const on = voice.on(1, w) - 0.05;
    tl.tween(tagHi[i], 1, { at: on, dur: 0.35, ease: ease.enter });
    tl.tween(tagHi[i], 0, { at: on + 2.2, dur: 0.6, ease: ease.move });
    show(callout[i], voice.on(1, calloutWords[i]) - 0.1, 0.45);
  });
  show(sum, voice.on(1, 'millisats') - 0.1, 0.5);
  show(delivery, voice.on(1, 'delivery') - 0.1, 0.6);

  // line 2: the relay; a note goes in; this one must not
  const relay = ch('relay');
  const road = ch('road');
  const note = ch('note');
  const tryGo = ch('tryGo');
  const block = ch('block');
  const never = ch('never');
  const eyes = ch('eyes');
  tl.tween(drawer, 0, { at: voice.end(1) + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(cc, AT_RELAY, { at: voice.end(1) + 0.3, dur: 0.8, ease: ease.move });
  show(relay, voice.on(2, 'every event') - 0.2, 0.6);
  tl.tween(road, 1, { at: voice.on(2, 'every event'), dur: 0.7, ease: ease.draw });
  tl.tween(note, 1, { at: voice.on(2, 'went to') - 0.4, dur: 1.0, ease: ease.move });
  tl.tween(tryGo, 1, { at: voice.on(2, 'this one'), dur: 0.6, ease: ease.move });
  tl.tween(block, 1, { at: voice.on(2, 'must not') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(tryGo, 0, { at: voice.on(2, 'must not') + 0.3, dur: 0.7, ease: ease.move });
  show(never, voice.on(2, 'must not'), 0.5);
  show(eyes, voice.on(2, 'told the whole') - 0.1, 0.8);
  const l2done = voice.end(2) + 0.15;
  hide(eyes, l2done, 0.6);
  // the relay and the barrier stay through "Instead," and leave as the event is stringified
  const relayGone = voice.on(3, 'signed event') - 0.1;
  hide(relay, relayGone, 0.6);
  hide(road, relayGone, 0.6);
  hide(block, relayGone, 0.6);
  hide(never, relayGone, 0.6);

  // line 3: stringified, URL encoded, tucked into a GET, riding to the wallet server
  const unroll = ch('unroll');
  const enc = ch('enc');
  const tuck = ch('tuck');
  const url1 = ch('url1');
  const cbLbl = ch('cbLbl');
  const srv = ch('srv');
  const srvLit = ch('srvLit');
  const ride = ch('ride');
  const nostrLit = ch('nostrLit');
  tl.tween(cc, AT_TOP, { at: voice.at(3), dur: 0.9, ease: ease.move });
  tl.tween(unroll, 1, { at: voice.on(3, 'stringified') - 0.15, dur: 1.2, ease: ease.linear });
  tl.tween(enc, 1, { at: voice.on(3, 'u-r-l') - 0.05, dur: 1.5, ease: ease.linear });
  tl.tween(tuck, 1, { at: voice.on(3, 'tucked') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(url1, 1, { at: voice.on(3, 'get request') - 0.1, dur: 1.2, ease: ease.linear });
  show(cbLbl, voice.on(3, 'callback') - 0.05, 0.5);
  show(srv, voice.on(3, 'get request'), 0.6);
  tl.tween(ride, 1, { at: voice.on(3, 'riding') - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(srvLit, 1, { at: voice.on(3, 'wallet server') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(srvLit, 0.3, { at: voice.on(3, 'wallet server') + 1.2, dur: 0.8, ease: ease.move });
  show(nostrLit, voice.on(3, 'named nostr') - 0.05, 0.5);
  const urlGone = ch('urlGone');
  const l3done = voice.end(3) + 0.1;
  show(urlGone, l3done, 0.6, ease.move);

  // line 4: why sign? the request is baked into the invoice; anyone can check the seal later
  const sealGlow = ch('sealGlow');
  const inv = ch('inv');
  const anyone = ch('anyone');
  const lens = ch('lens');
  const check = ch('check');
  tl.tween(cc, AT_WHY, { at: l3done + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(sealGlow, 1, { at: voice.on(4, 'why sign') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(sealGlow, 0.35, { at: voice.on(4, 'why sign') + 1.6, dur: 0.8, ease: ease.move });
  tl.tween(srvLit, 1, { at: voice.on(4, 'wallet server') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(srvLit, 0.3, { at: voice.on(4, 'wallet server') + 1.0, dur: 0.8, ease: ease.move });
  tl.tween(inv, 1, { at: voice.on(4, 'bake') - 0.3, dur: 0.8, ease: ease.move });
  tl.tween(cc, SLOT, { at: voice.on(4, 'this exact') - 0.1, dur: 1.3, ease: ease.move });
  show(anyone, voice.on(4, 'anyone') - 0.1, 0.5);
  tl.tween(lens, 1, { at: voice.on(4, 'want proof') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(check, 1, { at: voice.on(4, 'really asked') - 0.05, dur: 0.6, ease: ease.enter });
  const l4done = voice.end(4) + 0.15;
  hide(anyone, l4done, 0.5);
  hide(lens, l4done, 0.5);
  hide(check, l4done, 0.5);
  hide(inv, l4done, 0.6);

  // line 5: a letter of intent; three stamps; the empty invoice comes back
  const envelope = ch('envelope');
  const stamps = [ch('s0'), ch('s1'), ch('s2')];
  const back = ch('back');
  const prTag = ch('prTag');
  tl.tween(envelope, 1, { at: voice.on(5, 'letter') - 0.3, dur: 1.1, ease: ease.move });
  tl.tween(stamps[0], 1, { at: voice.on(5, 'signed like') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(stamps[1], 1, { at: voice.on(5, 'addressed') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(stamps[2], 1, { at: voice.on(5, 'delivered') - 0.05, dur: 0.45, ease: ease.pop });
  tl.tween(back, 1, { at: voice.on(5, 'comes back') - 0.1, dur: 1.3, ease: ease.move });
  hide(srv, voice.on(5, 'comes back') + 0.6, 0.7);
  show(prTag, voice.on(5, 'an invoice') - 0.05, 0.5);
  // "this event" leaves the envelope as its JSON, is pressed into its fingerprint on "fingerprinted", lands in the box
  const fp = ch('fp');
  tl.tween(fp, 1, { at: voice.on(5, 'event') - 0.05, dur: 1.6, ease: ease.move });

  return {
    tl, cam, life, cardIn, compose, kindDigits, zapName, nums, seal, condense, cc, drawer, tagHi, relaysLit, amountLit,
    callout, sum, delivery, relay, road, note, tryGo, block, never, eyes, unroll, enc, tuck, url1, cbLbl, srv, srvLit,
    ride, nostrLit, urlGone, sealGlow, inv, anyone, lens, check, envelope, stamps, back, prTag, fp,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Eye({ x, y, s, open }: { x: number; y: number; s: number; open: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M-22,0 Q0,${-16 * open - 2} 22,0 Q0,${16 * open + 2} -22,0 Z`} fill="#1c2431" stroke={SLATE_LIT} strokeWidth={2.5} />
      <circle cx={0} cy={0} r={6.5 * open} fill={SLATE_LIT} />
    </g>
  );
}

/** The compact form of the request: kind number, name and seal, at (x, y) top-left with scale k. */
function CompactCard({ p, opacity = 1, sealGlow = 0, glow = 0 }: { p: Pos; opacity?: number; sealGlow?: number; glow?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${p.x},${p.y}) scale(${p.k})`}>
      <Card x={0} y={0} w={CW} h={CH} tone="green" r={18} glow={glow} />
      <Txt x={26} y={78} size={60} mono anchor="start" color={GREEN} weight={800}>
        9734
      </Txt>
      <Txt x={28} y={126} size={26} anchor="start" weight={600}>
        zap request
      </Txt>
      <Seal x={CW - 54} y={CH / 2} r={30 * (1 + 0.2 * bump(sealGlow))} glow={sealGlow} />
    </g>
  );
}

function Lens({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <circle cx={0} cy={0} r={46} fill="rgba(186,230,253,0.08)" stroke={SLATE_LIT} strokeWidth={6} />
      <line x1={33} y1={33} x2={72} y2={72} stroke={SLATE_LIT} strokeWidth={11} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const march = life * 18;
  const float = Math.sin(life * 0.9) * 3;

  const cardIn = g(scene.cardIn);
  const compose = g(scene.compose);
  const digits = Math.round(g(scene.kindDigits));
  const zapName = g(scene.zapName);
  const nums = g(scene.nums);
  const seal = g(scene.seal);
  const condense = g(scene.condense);
  const cc = s.get(scene.cc);
  const drawer = g(scene.drawer);
  const tagHi = scene.tagHi.map(g);
  const callout = scene.callout.map(g);
  const relaysLit = g(scene.relaysLit);
  const amountLit = g(scene.amountLit);

  const relay = g(scene.relay);
  const road = g(scene.road);
  const note = g(scene.note);
  const tryGo = g(scene.tryGo);
  const block = g(scene.block);
  const never = g(scene.never);
  const eyes = g(scene.eyes);

  const unroll = g(scene.unroll);
  const enc = g(scene.enc);
  const tuck = g(scene.tuck);
  const url1 = g(scene.url1);
  const srv = g(scene.srv);
  const srvLit = g(scene.srvLit);
  const ride = g(scene.ride);
  const nostrLit = g(scene.nostrLit);
  const urlOp = 1 - g(scene.urlGone);

  const sealGlow = g(scene.sealGlow);
  const inv = g(scene.inv);
  const anyone = g(scene.anyone);
  const lens = g(scene.lens);
  const check = g(scene.check);
  const envelope = g(scene.envelope);
  const stamps = scene.stamps.map(g);
  const back = g(scene.back);
  const prTag = g(scene.prTag);
  const fp = g(scene.fp);
  const landed = clamp((fp - 0.85) / 0.15);

  // the card: full until it condenses, then the compact card at cc
  const cu = smooth(condense);
  const tryDx = 110 * smooth(tryGo) - 24 * bump(block) * (tryGo > 0.01 ? 1 : 0);
  const ccp: Pos = { x: cc.x + tryDx, y: cc.y + float, k: cc.k };
  const frame = {
    x: lerp(CARD.x, ccp.x, cu),
    y: lerp(CARD.y, ccp.y, cu),
    w: lerp(CARD.w, CW * ccp.k, cu),
    h: lerp(CARD.h, CH * ccp.k, cu),
  };
  const fullOp = 1 - clamp(cu * 2.2);
  const compactOp = clamp((cu - 0.5) * 2.5) * (1 - clamp(smooth(envelope) * 1.6));

  // the stringified block
  const encChars = Math.round(enc * JSON_TOTAL);
  const tu = smooth(tuck);
  const encX = lerp(BLOCK_X0, URL_X + monoW(URL_SIZE, QUERY.length), tu);
  const encY = lerp(BLOCK_Y[0], URL_Y2, tu);
  const encSize = lerp(BLOCK_SIZE, URL_SIZE, tu);
  const encShown = Math.round(lerp(ENC_LINES[0].length, 20, tu));
  const shortenedOp = clamp(unroll * 3 - 2) * (1 - clamp(tu * 3));

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ============ line 0: the full card ============ */}
      {cu < 0.999 && cardIn > 0.01 && (
        <g opacity={cardIn} transform={`translate(0,${float * (1 - cu)})`}>
          <Card x={frame.x} y={frame.y} w={frame.w} h={frame.h} tone="green" glow={0.3} />
          {fullOp > 0.01 && (
            <g opacity={fullOp}>
              <Txt x={CARD.x + CARD.w - 26} y={CARD.y + 38} size={22} anchor="end" color={DIM} weight={500}>
                made-up example
              </Txt>
              {digits > 0 && (
                <Txt x={CARD.x + 32} y={CARD.y + 112} size={84} mono anchor="start" color={GREEN} weight={800}>
                  {'9734'.slice(0, digits)}
                </Txt>
              )}
              <Txt x={CARD.x + 260} y={CARD.y + 106} size={30} anchor="start" weight={700} opacity={zapName}>
                zap request
              </Txt>
              <line x1={CARD.x + 24} x2={CARD.x + CARD.w - 24} y1={CARD.y + 132} y2={CARD.y + 132} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
              {ROWS.map((r, i) => {
                const u = clamp(compose * 7.6 - i);
                if (u <= 0) return null;
                const nu = clamp(nums * 8 - i);
                const isKind = i === 3;
                return (
                  <g key={r.k}>
                    {nu > 0.01 && <circle cx={NUM_X} cy={ROW_Y[i] - 9} r={15 * (0.6 + 0.4 * smooth(nu))} fill="none" stroke={GREEN} strokeWidth={2} opacity={nu} />}
                    <text y={ROW_Y[i]} fontFamily={MONO} fontSize={26} opacity={clamp(u * 3)}>
                      {nu > 0.01 && (
                        <tspan x={NUM_X} y={ROW_Y[i] - 2} textAnchor="middle" fontSize={21} fontWeight={700} fill={GREEN} fillOpacity={nu}>
                          {String(i + 1)}
                        </tspan>
                      )}
                      <tspan x={KEY_X} y={ROW_Y[i]} textAnchor="start" fontSize={26} fontWeight={500} fill={DIM}>
                        {r.k}
                      </tspan>
                    </text>
                    <Txt x={VAL_X} y={ROW_Y[i]} size={26} mono anchor="start" weight={600} halo={false} color={isKind ? GREEN : INK} opacity={clamp(u * 3)}>
                      {isKind ? '9734'.slice(0, digits) : typed(r.v, u)}
                    </Txt>
                  </g>
                );
              })}
              <Seal x={SEAL.x} y={SEAL.y} r={20 * (0.5 + 0.5 * smooth(seal))} opacity={clamp(seal * 2)} glow={bump(seal) * 0.8} />
            </g>
          )}
        </g>
      )}

      {/* ============ line 2: the relay, the road, the eyes ============ */}
      {relay > 0.01 && (
        <g>
          <Arc x1={AT_RELAY.x + CW + 14} y1={RELAY.y} cx={800} cy={RELAY.y} x2={RELAY.x - 80} y2={RELAY.y} u={road} color={SLATE} width={3} opacity={relay} />
          {eyes > 0.01 &&
            Array.from({ length: 9 }, (_, i) => {
              const a = (i / 9) * Math.PI * 2 - Math.PI / 2 + 0.35;
              const r = 165;
              const blink = 0.75 + 0.25 * Math.sin(life * 3 + i * 1.7);
              return (
                <g key={i} opacity={eyes}>
                  <Eye x={RELAY.x + Math.cos(a) * r} y={RELAY.y + Math.sin(a) * r * 0.92} s={1.05} open={smooth(eyes) * blink} />
                </g>
              );
            })}
          <Relay x={RELAY.x} y={RELAY.y} s={1.2} opacity={relay} lit={0.3 + 0.7 * bump(note) + eyes * 0.5} life={life} label="relay" labelSize={28} />
          {note > 0.01 && note < 0.99 && (
            <g opacity={clamp(bump(note) * 1.6)}>
              {(() => {
                const x = lerp(AT_RELAY.x + CW + 60, RELAY.x - 40, smooth(note));
                return (
                  <g>
                    <rect x={x - 46} y={RELAY.y - 72} width={92} height={56} rx={10} fill="#1f2937" stroke={SLATE} strokeWidth={2.5} />
                    <Txt x={x} y={RELAY.y - 36} size={22} color={SLATE_LIT} halo={false}>
                      note
                    </Txt>
                  </g>
                );
              })()}
            </g>
          )}
          {block > 0.01 && (
            <g opacity={block}>
              <rect x={BLOCK_X - 4} y={RELAY.y - 70} width={8} height={140} rx={4} fill={RED} opacity={0.8} />
              <Cross x={BLOCK_X} y={RELAY.y - 110} s={1.3} u={block} />
            </g>
          )}
          {never > 0.01 && (
            <Txt x={BLOCK_X} y={RELAY.y + 112} size={30} color={RED} opacity={never} weight={700}>
              never published
            </Txt>
          )}
          {eyes > 0.01 && (
            <g opacity={eyes}>
              <Pill x={RELAY.x} y={RELAY.y - 98} text="amount 21000" size={24} mono color={YELLOW} edge={YELLOW} fill="#2a2410" />
              <Txt x={RELAY.x} y={84} size={26} color={SLATE_LIT} weight={600}>
                what publishing would reveal
              </Txt>
            </g>
          )}
        </g>
      )}

      {/* ============ the tags drawer ============ */}
      {drawer > 0.01 && (
        <g opacity={clamp(drawer * 2)}>
          <path d={`M${AT_TAGS.x + CW},${AT_TAGS.y + CH / 2} L${DR.x},${DR.y + DR.h / 2}`} stroke={GREEN} strokeWidth={2.5} strokeOpacity={0.6} strokeDasharray="4 6" strokeDashoffset={-march} />
          <g transform={`translate(${DR.x},${DR.y + DR.h / 2 + float}) scale(${lerp(0.2, 1, smooth(drawer))}) translate(${-DR.x},${-(DR.y + DR.h / 2)})`}>
            <Card x={DR.x} y={DR.y} w={DR.w} h={DR.h} tone="green" />
            <Txt x={DR.x + 36} y={DR.y + 52} size={32} anchor="start" color={GREEN} weight={700} mono>
              tags
            </Txt>
            <Txt x={DR.x + DR.w - 30} y={DR.y + 46} size={22} anchor="end" color={DIM} weight={500}>
              made-up example
            </Txt>
            {[
              { k: 'relays', v: 'relay.damus.io  nos.lol', c: 'publish my receipt here' },
              { k: 'amount', v: '"21000"', c: '21000 msat' },
              { k: 'p', v: RECIPIENT_SHORT, c: 'the person being zapped' },
              { k: 'e', v: NOTE_SHORT, c: 'the note that earned it' },
            ].map((t, i) => {
              const lit = Math.max(tagHi[i], i === 0 ? relaysLit : i === 1 ? amountLit : 0);
              const y = TAG_Y[i];
              const color = i < 2 ? YELLOW : GREEN;
              const text = i === 1 && g(scene.sum) > 0.5 ? '21000 msat ÷ 1000 = 21 sats' : t.c;
              return (
                <g key={t.k}>
                  <Band x={TAG_KX - 16} y={y - 34} w={DR.w - 40} h={callout[i] > 0.01 ? 80 : 46} color={color} opacity={lit} />
                  <Row x={TAG_KX} y={y} kw={TAG_VX - TAG_KX} k={t.k} v={t.v} kColor={lit > 0.3 ? color : DIM} size={30} />
                  {callout[i] > 0.01 && (
                    <Txt x={TAG_VX} y={y + 36} size={26} anchor="start" color={color} weight={600} opacity={callout[i]} halo={false}>
                      {text}
                    </Txt>
                  )}
                </g>
              );
            })}
            {g(scene.delivery) > 0.01 && (
              <g opacity={g(scene.delivery)}>
                <rect x={TAG_KX - 24} y={TAG_Y[0] - 44} width={DR.w - 24} height={TAG_Y[1] - TAG_Y[0] + 92} rx={14} fill="none" stroke={YELLOW} strokeWidth={3} />
                <Pill x={DR.x + DR.w - 180} y={TAG_Y[1] + 48} text="delivery instructions" size={24} color={YELLOW} edge={YELLOW} fill="#1c1806" />
              </g>
            )}
          </g>
        </g>
      )}

      {/* ============ the compact card ============ */}
      <CompactCard p={ccp} opacity={compactOp} sealGlow={Math.max(sealGlow, check)} glow={0.3 + 0.7 * Math.max(relaysLit, amountLit)} />

      {/* ============ line 3: the stringified block, then the URL ============ */}
      {unroll > 0.01 && urlOp > 0.01 && (
        <g opacity={urlOp}>
          {tuck < 0.999 &&
            [0, 1, 2].map((i) => {
              const u = clamp(unroll * 3 - i);
              if (u <= 0) return null;
              const encHere = clamp(encChars - LINE_FROM[i], 0, JSON_LINES[i].length);
              const json = typed(JSON_LINES[i], u) + (i === 2 && u >= 1 ? '…' : '');
              const encT = encodeURIComponent(JSON_LINES[i].slice(0, encHere));
              const rest = json.slice(encHere);
              const n = Array.from(encT).length + Array.from(rest).length;
              if (i === 0 && tuck > 0.001) return null;
              return (
                <g key={i} opacity={i > 0 ? 1 - clamp(tu * 2.5) : 1} transform={`translate(0,${i > 0 ? -tu * 40 : 0})`}>
                  <Txt x={BLOCK_X0} y={BLOCK_Y[i]} size={BLOCK_SIZE} mono anchor="start" weight={600} fit={monoW(BLOCK_SIZE, n)}>
                    <tspan fill={YELLOW}>{encT}</tspan>
                    <tspan fill={GREEN}>{rest}</tspan>
                  </Txt>
                </g>
              );
            })}
          {shortenedOp > 0.01 && (
            <Txt x={BLOCK_X0} y={BLOCK_Y[2] + 52} size={24} anchor="start" color={DIM} weight={500} opacity={shortenedOp}>
              the whole request, shortened here
            </Txt>
          )}
          {unroll > 0.01 && tuck < 0.999 && (
            <path d={`M${ccp.x + CW * ccp.k * 0.5},${ccp.y + CH * ccp.k + 6} L${BLOCK_X0 + 120},${BLOCK_Y[0] - 36}`} stroke={GREEN} strokeWidth={2} strokeDasharray="3 7" opacity={0.6 * (1 - tu)} />
          )}
          {tuck > 0.001 && (
            <>
              <Txt x={encX} y={encY} size={encSize} mono anchor="start" weight={700} color={YELLOW} fit={monoW(encSize, encShown + 1)}>
                {`${ENCODED.slice(0, encShown)}…`}
              </Txt>
              <Txt x={URL_X} y={URL_Y2} size={URL_SIZE} mono anchor="start" weight={700} opacity={tu} fit={monoW(URL_SIZE, QUERY.length)}>
                <tspan fill={INK}>?amount=21000&amp;</tspan>
                <tspan fill={nostrLit > 0.5 ? YELLOW : INK}>nostr</tspan>
                <tspan fill={INK}>=</tspan>
              </Txt>
              {url1 > 0.01 && (
                <Txt x={URL_X} y={URL_Y1} size={URL_SIZE} mono anchor="start" weight={700} color={INK} fit={monoW(URL_SIZE, Array.from(typed(URL1, url1)).length)}>
                  {typed(URL1, url1)}
                </Txt>
              )}
              {nostrLit > 0.01 && (
                <g opacity={nostrLit}>
                  <rect x={URL_X + monoW(URL_SIZE, 14) - 3} y={URL_Y2 - 31} width={monoW(URL_SIZE, 5) + 8} height={44} rx={8} fill="none" stroke={YELLOW} strokeWidth={3} />
                  <Txt x={URL_X + monoW(URL_SIZE, 16.5)} y={URL_Y2 + 52} size={26} color={YELLOW} weight={600}>
                    the signed zap request, shortened
                  </Txt>
                </g>
              )}
            </>
          )}
          {g(scene.cbLbl) > 0.01 && (
            <Txt x={URL_X} y={URL_Y1 - 50} size={26} anchor="start" color={ORANGE} weight={600} opacity={g(scene.cbLbl)}>
              the callback from chapter 1
            </Txt>
          )}
          {ride > 0.01 && (
            <g>
              <Arc x1={URL_X + monoW(URL_SIZE, 41) + 20} y1={URL_Y2 - 10} cx={1000} cy={URL_Y2 - 20} x2={SERVER.x - 90} y2={SERVER.y - 10} u={smooth(ride)} color={GREEN} width={3} dash="3 8" march={march} />
              {(() => {
                const [px, py] = arcAt(URL_X + monoW(URL_SIZE, 41) + 20, URL_Y2 - 10, 1000, URL_Y2 - 20, SERVER.x - 90, SERVER.y - 10, smooth(ride));
                return ride < 0.97 ? <Envelope x={px} y={py} w={64} h={42} seal={false} /> : null;
              })()}
            </g>
          )}
        </g>
      )}

      {/* ============ the wallet server ============ */}
      <WalletServer x={SERVER.x} y={SERVER.y} s={SERVER.s} lit={srvLit} life={life} opacity={srv} />

      {/* ============ line 4: the invoice with its slot; anyone, later ============ */}
      {inv > 0.01 && (
        <g opacity={clamp(inv * 2)} transform={`translate(${lerp(SERVER.x - INV.x - INV.w / 2, 0, smooth(inv))},0) `}>
          <g transform={`translate(${INV.x + INV.w / 2},${INV.y + INV.h / 2}) scale(${lerp(0.3, 1, smooth(inv))}) translate(${-(INV.x + INV.w / 2)},${-(INV.y + INV.h / 2)})`}>
            <Card x={INV.x} y={INV.y} w={INV.w} h={INV.h} tone="orange" dashed march={march} />
            <Bolt x={INV.x + 40} y={INV.y + 40} h={38} color={ORANGE} />
            <Txt x={INV.x + 66} y={INV.y + 52} size={30} anchor="start" color={ORANGE} weight={700}>
              invoice
            </Txt>
            <rect x={SLOT.x - 10} y={SLOT.y - 10} width={CW + 20} height={CH + 20} rx={22} fill="none" stroke={ORANGE} strokeWidth={2} strokeDasharray="8 7" strokeDashoffset={march} opacity={0.8} />
            <Txt x={INV.x + INV.w / 2} y={INV.y + INV.h - 22} size={24} color={ORANGE} weight={600}>
              this request, nothing else
            </Txt>
          </g>
        </g>
      )}
      {anyone > 0.01 && (
        <g opacity={anyone}>
          <Person x={230} y={300} s={1.5} />
          <Txt x={230} y={420} size={30} weight={600}>
            anyone, later
          </Txt>
        </g>
      )}
      {lens > 0.01 && (
        <g opacity={clamp(lens * 3)}>
          {(() => {
            const u = smooth(lens);
            const sx = SLOT.x + CW - 54;
            const sy = SLOT.y + CH / 2;
            return <Lens x={lerp(310, sx, u)} y={lerp(280, sy, u) - Math.sin(u * Math.PI) * 50} />;
          })()}
        </g>
      )}
      {check > 0.01 && (
        <g opacity={check}>
          <Tick x={INV.x + 4} y={110} u={check} />
          <Txt x={INV.x + 34} y={120} size={28} anchor="start" color={RIGHT}>
            the signature proves the sender asked
          </Txt>
        </g>
      )}

      {/* ============ line 5: the letter of intent and the invoice that comes back ============ */}
      {envelope > 0.01 && (
        <g>
          {(() => {
            const u = smooth(envelope);
            const x = lerp(SLOT.x + CW / 2, ENV.x, u);
            const y = lerp(SLOT.y + CH / 2, ENV.y, u);
            const w = lerp(CW, ENV.w, u);
            const h = lerp(CH, ENV.h, u);
            return <Envelope x={x} y={y + float} w={w} h={h} opacity={clamp(u * 2)} flap={u} />;
          })()}
          {[
            { t: 'signed like a note', x: ENV.x - 30, y: ENV.y - 100, r: -5 },
            { t: 'addressed like a receipt', x: ENV.x + 36, y: ENV.y + 8, r: 3 },
            { t: 'delivered like a web request', x: ENV.x - 4, y: ENV.y + 112, r: -2 },
          ].map((st, i) => {
            const u = stamps[i];
            if (u <= 0.01) return null;
            const c = i === 0 ? GREEN : i === 1 ? YELLOW : SLATE_LIT;
            return (
              <g key={st.t} opacity={clamp(u)} transform={`translate(${st.x},${st.y + float}) rotate(${st.r}) scale(${lerp(1.4, 1, clamp(u))})`}>
                <Pill x={0} y={0} text={st.t} size={26} color={c} edge={c} fill="#0b1210" />
              </g>
            );
          })}
        </g>
      )}
      {back > 0.01 && (
        <g>
          {(() => {
            const u = smooth(back);
            const cx = lerp(SERVER.x, INV2.x + INV2.w / 2, u);
            const cy = lerp(SERVER.y, INV2.y + INV2.h / 2, u);
            const k = lerp(0.2, 1, u);
            return (
              <g opacity={clamp(back * 3)} transform={`translate(${cx},${cy + float}) scale(${k}) translate(${-(INV2.x + INV2.w / 2)},${-(INV2.y + INV2.h / 2)})`}>
                <Card x={INV2.x} y={INV2.y} w={INV2.w} h={INV2.h} tone="orange" />
                <Bolt x={INV2.x + 44} y={INV2.y + 46} h={42} color={ORANGE} />
                <Txt x={INV2.x + 74} y={INV2.y + 60} size={34} anchor="start" color={ORANGE} weight={800}>
                  invoice
                </Txt>
                <Txt x={INV2.x + 36} y={DH.y - 16} size={28} anchor="start" color={DIM} mono weight={500}>
                  description hash
                </Txt>
                <rect x={DH.x} y={DH.y} width={DH.w} height={DH.h} rx={10} fill={landed > 0.01 ? 'rgba(250,204,21,0.06)' : 'none'} stroke={YELLOW} strokeWidth={2.5} strokeDasharray={landed > 0.5 ? undefined : '9 7'} strokeDashoffset={-march} />
                {landed > 0.01 && (
                  <g opacity={landed}>
                    <DigestGrid x={FP_AT.x} y={FP_AT.y} cell={FP_CELL} gap={FP_GAP} bits={DESC_BITS} frame={false} />
                    <Txt x={FP_AT.x + 86} y={DH.y + DH.h / 2 + 8} size={22} anchor="start" mono color={YELLOW} weight={700} halo={false}>
                      {HASH_SHORT}
                    </Txt>
                  </g>
                )}
                {prTag > 0.01 && <Pill x={INV2.x + INV2.w / 2} y={INV2.y + 252} text="pr = the invoice to pay" size={24} color={ORANGE} edge={ORANGE} opacity={prTag} />}
              </g>
            );
          })()}
          <Arc x1={ENV.x + ENV.w / 2 + 16} y1={ENV.y} cx={(ENV.x + ENV.w / 2 + INV2.x) / 2} cy={ENV.y - 40} x2={INV2.x - 14} y2={ENV.y} u={clamp((back - 0.6) * 2.5)} color={SLATE_LIT} width={4} />
        </g>
      )}
      {fp > 0.01 && landed < 0.99 && (() => {
        // the request's JSON leaves the envelope, is pressed into a 16 by 16 grid on the way, and drops into the box
        const u = smooth(fp);
        const x = lerp(FP_FROM.x, FP_AT.x, u);
        const y = lerp(FP_FROM.y, FP_AT.y + float, u) - Math.sin(u * Math.PI) * 70;
        const press = clamp((fp - 0.15) / 0.35);
        return (
          <g opacity={(1 - landed) * clamp(fp * 6)}>
            {press < 0.99 && (
              <g transform={`translate(${x},${y + 30}) scale(${1 - 0.8 * press},1)`} opacity={1 - press}>
                <Txt x={0} y={0} size={24} anchor="start" mono color={GREEN} weight={700}>
                  {'{"kind":9734,…}'}
                </Txt>
              </g>
            )}
            <DigestGrid x={x} y={y - 40 * bump(u)} cell={FP_CELL * (1 + 0.9 * bump(u))} gap={FP_GAP} bits={DESC_BITS} reveal={press} frame={false} />
          </g>
        );
      })()}
    </Camera>
  );
}

export const vizScene = () => scene;
