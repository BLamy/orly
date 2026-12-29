// Who You Are, chapter 1: the key counts its 32 bytes, signs three human cards, they merge into one kind-0 event card
// whose content string unfolds into a profile; a newer card replaces it in a relay; it shrinks into the gold coat.
import { Camera, CAMERA_HOME, Player, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Arrow,
  BAD,
  Card,
  CastDefs,
  Coats,
  DIM,
  Drift,
  Example,
  GOLD,
  GOOD,
  INK,
  KEY,
  KEY_RIM,
  KeyBar,
  MONO,
  PAPER_DIM,
  PAPER_INK,
  Person,
  Relay,
  Seal,
  Strike,
  T,
  TEAL,
  bump,
  clamp,
  keyBox,
  lerp,
  mix,
  mw,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'nips-who-you-are-1';
const v = voice;

// ───────────── geometry ─────────────
type Rect = { x: number; y: number; w: number; h: number };
const lr = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });
const CLOSED: Rect = { x: 250, y: 110, w: 680, h: 300 };
const OPEN: Rect = { x: 250, y: 40, w: 680, h: 520 };
const COMPACT: Rect = { x: 380, y: 245, w: 520, h: 280 };
const BAR_BIG = { x: 640, y: 300, s: 1 };
const BAR_LOW = { x: 640, y: 505, s: 0.62 };
const BAR_END = { x: 640, y: 320, s: 0.82 };
const PILL_S = 0.7;
const pillS = (r: Rect) => lerp(0.55, PILL_S, clamp((r.w - 520) / 160));
const pillAt = (r: Rect) => ({ x: r.x + r.w - 36 - (440 * pillS(r)) / 2, y: r.y + 62 });
// The three human cards of line 0.
const SMALL = [0, 1, 2].map((i) => ({ x: 130 + i * 270, y: 92, w: 230, h: 230 }));
const SMALL_NAMES = ['name', 'face', 'bio'];
const DECK = (i: number): Rect => ({ x: 525 + i * 14, y: 110 + i * 14, w: 230, h: 230 });
// The profile document.
const DOC_FS = 28;
const ROWS = [
  { k: 'name', v: '"bob"' },
  { k: 'display_name', v: '"Bob the Builder"' },
  { k: 'about', v: '"builds things"' },
  { k: 'website', v: '"bob.example"' },
  { k: 'banner', v: '"https://…"' },
  { k: 'bot', v: 'true' },
];
const rowText = (i: number) => `"${ROWS[i].k}": ${ROWS[i].v}`;
const STRING = '{"name":"bob","display_name":"Bob th…';
// The coat the card becomes.
const COAT_BOX = keyBox(BAR_END.s);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const life = ch('life');
  const keyIn = ch('keyIn');
  const lit = ch('lit');
  const pk = ch('pk');
  const down = ch('down');
  const c0 = ch('c0');
  const c1 = ch('c1');
  const c2 = ch('c2');
  const signed = ch('signed');
  const stack = ch('stack');
  const merge = ch('merge');
  const evGloss = ch('evGloss');
  const sealOn = ch('sealOn');
  const kindHi = ch('kindHi');
  const contentHi = ch('contentHi');
  const l1Out = ch('l1Out');
  const unfold = ch('unfold');
  const rowsOn = ch('rowsOn');
  const dispGloss = ch('dispGloss');
  const docLift = ch('docLift');
  const pulse = ch('pulse');
  const nip24 = ch('nip24');
  const hiDisp = ch('hiDisp');
  const hiWeb = ch('hiWeb');
  const banner = ch('banner');
  const bot = ch('bot');
  const l3Out = ch('l3Out');
  const oldRows = ch('oldRows');
  const strike1 = ch('strike1');
  const strike2 = ch('strike2');
  const depTag = ch('depTag');
  const merge2 = ch('merge2');
  const interop = ch('interop');
  const keysHi = ch('keysHi');
  const fold = ch('fold');
  const relay = ch('relay');
  const repl = ch('repl');
  const newCard = ch('newCard');
  const keepNew = ch('keepNew');
  const oldGone = ch('oldGone');
  const noEdit = ch('noEdit');
  const onlyRepl = ch('onlyRepl');
  const l5Out = ch('l5Out');
  const back = ch('back');
  const coat = ch('coat');
  const claim = ch('claim');
  const sealGlow = ch('sealGlow');
  const circ = ch('circ');
  const keyPulse = ch('keyPulse');
  const never = ch('never');
  const next = ch('next');

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0 — the key, its 32 bytes counted; it moves down; name, face, bio, signed; they stack.
  tl.tween(keyIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(lit, 32, { at: v.on(0, 'thirty-two') - 0.05, dur: 2.4, ease: ease.linear });
  tl.tween(pk, 1, { at: v.on(0, 'public') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(down, 1, { at: v.on(0, 'human'), dur: 1.2, ease: ease.move });
  tl.tween(c0, 1, { at: v.on(0, 'name') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c1, 1, { at: v.on(0, 'face') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c2, 1, { at: v.on(0, 'bio') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(signed, 1, { at: v.on(0, 'signed') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(stack, 1, { at: v.on(0, 'layers') - 0.1, dur: 0.9, ease: ease.move });

  // 1 — one event card; the key stamped into it; signed, kind 0, one string.
  tl.tween(merge, 1, { at: v.at(1), dur: 1.2, ease: ease.move });
  tl.tween(evGloss, 1, { at: v.on(1, 'ordinary') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sealOn, 1, { at: v.on(1, 'signed') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(kindHi, 1, { at: v.on(1, 'kind') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(contentHi, 1, { at: v.on(1, 'content') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(l1Out, 1, { at: v.end(1) + 0.15, dur: 0.6, ease: ease.move });

  // 2 — the string unfolds into the profile document.
  tl.tween(unfold, 1, { at: v.on(2, 'unfold') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(rowsOn, 1, { at: v.on(2, 'short name'), dur: 0.45, ease: ease.enter });
  tl.tween(rowsOn, 2, { at: v.on(2, 'display'), dur: 0.45, ease: ease.enter });
  tl.tween(dispGloss, 1, { at: v.on(2, 'display'), dur: 0.5, ease: ease.enter });
  tl.tween(rowsOn, 3, { at: v.on(2, 'about'), dur: 0.45, ease: ease.enter });
  tl.tween(rowsOn, 4, { at: v.on(2, 'website'), dur: 0.45, ease: ease.enter });
  tl.tween(pulse, 1, { at: v.on(2, 'A document') - 0.05, dur: 1.0, ease: ease.linear });
  tl.tween(docLift, 1, { at: v.on(2, 'hiding'), dur: 0.8, ease: ease.move });
  tl.tween(dispGloss, 0, { at: v.end(2) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(docLift, 0, { at: v.end(2) + 0.2, dur: 0.6, ease: ease.move });

  // 3 — NIP-24: display name, website, a banner, a bot flag.
  tl.tween(nip24, 1, { at: v.on(3, 'nip') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(hiDisp, 1, { at: v.on(3, 'richer'), dur: 0.5, ease: ease.enter });
  tl.tween(hiWeb, 1, { at: v.on(3, 'website'), dur: 0.5, ease: ease.enter });
  tl.tween(banner, 1, { at: v.on(3, 'wide') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bot, 1, { at: v.on(3, 'bot') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(l3Out, 1, { at: v.end(3) + 0.2, dur: 0.6, ease: ease.move });

  // 4 — two old spellings, crossed and carried to their twins.
  tl.tween(oldRows, 1, { at: v.on(4, 'two spellings') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(strike1, 1, { at: v.on(4, 'camel'), dur: 0.8, ease: ease.draw });
  tl.tween(strike2, 1, { at: v.on(4, 'username') - 0.05, dur: 0.6, ease: ease.draw });
  tl.tween(depTag, 1, { at: v.on(4, 'deprecated') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(merge2, 1, { at: v.after(4, 'older coats') + 0.3, dur: 0.9, ease: ease.move });
  tl.tween(interop, 1, { at: v.on(4, 'interoperability') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(keysHi, 1, { at: v.on(4, 'key names') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(interop, 0, { at: v.end(4) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(keysHi, 0, { at: v.end(4) + 0.4, dur: 0.6, ease: ease.move });

  // 5 — kind 0 is replaceable: a newer card takes the relay's one slot.
  tl.tween(fold, 1, { at: v.at(5), dur: 1.3, ease: ease.move });
  tl.tween(relay, 1, { at: v.at(5) + 0.3, dur: 1.1, ease: ease.move });
  tl.tween(repl, 1, { at: v.on(5, 'replaceable') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(newCard, 1, { at: v.on(5, 'publish') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(keepNew, 1, { at: v.on(5, 'relays') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(oldGone, 1, { at: v.on(5, 'keep') + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(noEdit, 1, { at: v.on(5, 'No') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(onlyRepl, 1, { at: v.on(5, 'only') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(l5Out, 1, { at: v.end(5) + 0.4, dur: 0.7, ease: ease.move });

  // 6 — the card shrinks into a gold coat round the key, which has come back to the centre.
  tl.tween(back, 1, { at: v.at(6), dur: 1.4, ease: ease.move });
  tl.tween(coat, 1, { at: v.on(6, 'profile') - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(claim, 1, { at: v.on(6, 'claim') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sealGlow, 1, { at: v.on(6, 'signed') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sealGlow, 0.25, { at: v.on(6, 'replaceable'), dur: 0.8, ease: ease.move });
  tl.tween(circ, 1, { at: v.on(6, 'replaceable') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(keyPulse, 1, { at: v.on(6, 'the key underneath'), dur: 2.4, ease: ease.linear });
  tl.tween(never, 1, { at: v.on(6, 'never') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(next, 1, { at: v.on(6, 'next') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, keyIn, lit, pk, down, c0, c1, c2, signed, stack, merge, evGloss, sealOn, kindHi, contentHi, l1Out, unfold,
    rowsOn, dispGloss, docLift, pulse, nip24, hiDisp, hiWeb, banner, bot, l3Out, oldRows, strike1, strike2, depTag,
    merge2, interop, keysHi, fold, relay, repl, newCard, keepNew, oldGone, noEdit, onlyRepl, l5Out, back, coat, claim,
    sealGlow, circ, keyPulse, never, next,
  };
}
const scene = buildScene();

/** The kind-0 card: header, the key pill, the content (string or document). */
function EventFace({
  r,
  o,
  kindHi,
  contentHi,
  unfold,
  rowsOn,
  fold,
  banner,
  bot,
  hiDisp,
  hiWeb,
  hiName = 0,
  keysHi,
  lift,
  about = '"builds things"',
  aboutHi = 0,
}: {
  r: Rect;
  o: number;
  kindHi: number;
  contentHi: number;
  unfold: number;
  rowsOn: number;
  fold: number;
  banner: number;
  bot: number;
  hiDisp: number;
  hiWeb: number;
  hiName?: number;
  keysHi: number;
  lift: number;
  about?: string;
  aboutHi?: number;
}) {
  if (o <= 0.005) return null;
  const x = r.x + 40;
  // Row baselines: open document (rows shift down for nothing; banner and bot append), or compact (about only).
  const openY = (i: number) => r.y + 240 + i * 50;
  const compactY = r.y + 172;
  const strO = 1 - clamp(unfold * 2.5);
  const docO = clamp(unfold * 1.6 - 0.3);
  const shown = (i: number) => (i < 4 ? clamp(rowsOn - i) : i === 4 ? banner : bot);
  return (
    <g opacity={o}>
      {/* header */}
      <T x={x} y={r.y + 82} size={lerp(64, 52, fold)} weight={800} color={mix(PAPER_INK, KEY, kindHi)}>
        kind 0
      </T>
      {kindHi > 0.01 && <rect x={x - 12} y={r.y + 22} width={236} height={78} rx={14} fill={KEY} opacity={0.12 * kindHi} />}
      <T x={r.x + r.w - 36 - 440 * pillS(r) - 10} y={r.y + 69} size={20} color={PAPER_DIM} anchor="end" weight={600} o={1 - fold}>
        pubkey
      </T>
      {/* content */}
      <T x={x} y={r.y + 150} size={22} color={mix(PAPER_DIM, KEY, contentHi * (1 - unfold))} weight={700} o={1 - fold}>
        content
      </T>
      {contentHi > 0.01 && strO > 0.01 && <rect x={x - 12} y={r.y + 166} width={r.w - 56} height={44} rx={10} fill={GOLD} opacity={0.22 * contentHi * strO} />}
      <text x={x} y={r.y + 196} fontSize={22} fontFamily={MONO} fill="#8a8f98" opacity={strO}>
        {STRING}
      </text>
      {docO > 0.01 && (
        <g opacity={docO} transform={`translate(${-6 * lift},${-8 * lift})`}>
          {lift > 0.01 && <rect x={x - 20} y={r.y + 168} width={r.w - 40} height={Math.min(r.h - 190, 230 + 50 * (banner + bot))} rx={14} fill="#000" opacity={0.12 * lift} transform="translate(10,12)" />}
          <rect x={x - 20} y={r.y + 168} width={r.w - 40} height={Math.max(20, Math.min(r.h - 190, 230 + 50 * (banner + bot)))} rx={14} fill="#ece6d9" stroke={lift > 0.01 ? KEY : '#d9d1c0'} strokeWidth={1.5 + lift * 1.5} opacity={1 - fold} />
          {ROWS.map((row, i) => {
            const isAbout = i === 2;
            const drop0 = clamp(unfold * 1.4 - 0.2 - i * 0.08);
            const s = (i < 4 ? Math.max(drop0, shown(i)) : shown(i)) * (isAbout ? 1 : 1 - clamp(fold * 3));
            if (s <= 0.01) return null;
            const y = isAbout ? lerp(openY(i), compactY, fold) : openY(i);
            // the string's pieces drop into their rows as it unfolds
            const drop = clamp(unfold * 1.4 - 0.2 - i * 0.08);
            const yy = lerp(r.y + 196, y, i < 4 ? drop : 1);
            const hi = i === 0 ? hiName : i === 1 ? hiDisp : i === 3 ? hiWeb : isAbout ? aboutHi : 0;
            const ink = i < 4 ? mix('#9aa0aa', PAPER_INK, clamp(rowsOn - i)) : PAPER_INK;
            const txt = isAbout ? `"about": ${about}` : rowText(i);
            const slide = i >= 4 ? (1 - s) * 40 : 0;
            return (
              <g key={i} opacity={i < 4 ? Math.max(drop, clamp(rowsOn - i)) * (isAbout ? 1 : 1 - clamp(fold * 3)) : s} transform={`translate(${slide},0)`}>
                {hi > 0.01 && <rect x={x - 10} y={yy - 32} width={mw(txt, DOC_FS) + 20} height={44} rx={9} fill={GOLD} opacity={0.35 * hi} />}
                <text x={x} y={yy} fontSize={DOC_FS} fontFamily={MONO} fontWeight={600} fill={ink}>
                  <tspan fill={keysHi > 0.01 ? mix(ink, KEY, keysHi) : ink}>{`"${row.k}"`}</tspan>
                  {`: ${isAbout ? about : row.v}`}
                </text>
                {i === 5 && <Robot x={x + mw(txt, DOC_FS) + 34} y={yy - 10} />}
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
}

function Robot({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <line x1={0} y1={-24} x2={0} y2={-16} stroke={PAPER_INK} strokeWidth={3} />
      <circle cx={0} cy={-26} r={4} fill={KEY} />
      <rect x={-18} y={-16} width={36} height={30} rx={8} fill={PAPER_INK} />
      <circle cx={-7} cy={-2} r={4} fill={TEAL} />
      <circle cx={7} cy={-2} r={4} fill={TEAL} />
    </g>
  );
}

/** the three human cards: a name, a face, a bio */
function HumanCard({ r, i, o, sealO, inner }: { r: Rect; i: number; o: number; sealO: number; inner: number }) {
  if (o <= 0.005) return null;
  const cx = r.x + r.w / 2;
  return (
    <Card id={ID} x={r.x} y={r.y} w={r.w} h={r.h} o={o}>
      <g opacity={inner}>
      <T x={cx} y={r.y + 54} size={34} weight={800} color={PAPER_INK} anchor="middle">
        {SMALL_NAMES[i]}
      </T>
      {i === 0 && (
        <T x={cx} y={r.y + 140} size={64} weight={700} color={PAPER_DIM} anchor="middle">
          Aa
        </T>
      )}
      {i === 1 && <Person x={cx} y={r.y + 128} s={1.35} color={PAPER_DIM} fill="#d9d2c4" />}
      {i === 2 &&
        [0, 1, 2].map((k) => <rect key={k} x={r.x + 40} y={r.y + 92 + k * 26} width={[150, 120, 136][k]} height={10} rx={5} fill={PAPER_DIM} opacity={0.7} />)}
      <Seal x={r.x + r.w - 44} y={r.y + r.h - 40} r={26} o={sealO} label="" />
      </g>
    </Card>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g = <K,>(c: ChannelRef<K>) => s.get(c);
  const t = g(scene.life);
  const down = g(scene.down);
  const merge = g(scene.merge);
  const unfold = g(scene.unfold);
  const fold = g(scene.fold);
  const back = g(scene.back);
  const coat = g(scene.coat);
  const l1Out = g(scene.l1Out);
  const l3Out = g(scene.l3Out);
  const l5Out = g(scene.l5Out);
  const relayU = g(scene.relay);
  const newCard = g(scene.newCard);
  const oldGone = g(scene.oldGone);
  const banner = g(scene.banner);
  const bot = g(scene.bot);
  const pulse = g(scene.pulse);
  const lit = g(scene.lit);
  const signed = g(scene.signed);
  const stack = g(scene.stack);
  const keyPulse = g(scene.keyPulse);
  const sheen = ((t % 7) / 7) * 1.8 - 0.4;

  // ── the card's rectangle through the chapter ──
  let card = lr(CLOSED, OPEN, unfold);
  card = lr(card, COMPACT, fold);
  const float = Math.sin(t * 0.7) * 3;
  card = { ...card, y: card.y + float * (1 - back) };
  // the newest card (line 5 on) and where the coat will be
  const coatI = keyBox(BAR_END.s);
  const coatOuter: Rect = { x: BAR_END.x - coatI.w / 2 - 54, y: BAR_END.y - coatI.h / 2 - 54, w: coatI.w + 108, h: coatI.h + 108 };
  const slideX = lerp(1320, 0, newCard);
  let newR: Rect = { ...COMPACT, x: COMPACT.x + slideX, y: COMPACT.y + float };
  newR = lr(newR, coatOuter, back);
  const oldR: Rect = { ...card, y: card.y + oldGone * 260 };

  // ── the key: big, then low, then stamped into the card, then back to the centre ──
  const keyIn = g(scene.keyIn);
  const lowX = lerp(BAR_BIG.x, BAR_LOW.x, down);
  const lowY = lerp(BAR_BIG.y, BAR_LOW.y, down);
  const lowS = lerp(BAR_BIG.s, BAR_LOW.s, down);
  const holder = newCard > 0.5 ? newR : card;
  const pill = pillAt(newCard > 0.5 && back < 0.01 ? { ...COMPACT, y: COMPACT.y + float } : holder);
  const pillAtOld = pillAt(card);
  const pillPos = newCard > 0 ? { x: lerp(pillAtOld.x, pillAt({ ...COMPACT, y: COMPACT.y + float }).x, newCard), y: lerp(pillAtOld.y, pill.y, newCard) } : pillAtOld;
  let kx = lerp(lowX, pillPos.x, merge);
  let ky = lerp(lowY, pillPos.y, merge);
  let ks = lerp(lowS, pillS(newCard > 0.5 ? newR : card), merge);
  let short = merge;
  kx = lerp(kx, BAR_END.x, back);
  ky = lerp(ky, BAR_END.y, back);
  ks = lerp(ks, BAR_END.s, back);
  short = lerp(short, 0, back);

  const merge2 = g(scene.merge2);
  // the card body is drawn for the open card (line 1 to 4), for the old card (line 5), the new card (5, 6)
  const cardO = merge * (1 - oldGone);
  const faceProps = {
    kindHi: g(scene.kindHi) * (1 - l1Out),
    contentHi: g(scene.contentHi) * (1 - l1Out),
    unfold,
    rowsOn: g(scene.rowsOn),
    fold,
    banner: banner * (1 - fold),
    bot: bot * (1 - fold),
    hiDisp: Math.max(g(scene.hiDisp) * (1 - l3Out), g(scene.strike1) * (1 - merge2)),
    hiName: g(scene.strike2) * (1 - merge2),
    hiWeb: g(scene.hiWeb) * (1 - l3Out),
    keysHi: g(scene.keysHi),
    lift: g(scene.docLift),
  };
  const pulseO = bump(pulse);

  // deprecated rows (line 4)
  const oldRows = g(scene.oldRows);
  const depY = [card.y + 240 + 50 * 1, card.y + 240];
  const depRowY = [card.y + 296, card.y + 372];
  const depX = lerp(1300, 975, oldRows);

  // line 6 coat
  const coatWrap = coat;
  const claim = g(scene.claim);
  const newFaceO = (1 - coat) * clamp(newCard * 3);
  const relayY = lerp(260, 0, relayU);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <Drift t={t} />

      {/* ── line 0: the three human cards, their threads to the key ── */}
      {[scene.c0, scene.c1, scene.c2].map((c, i) => {
        const u = g(c);
        if (u <= 0.005 || merge >= 0.999) return null;
        let r: Rect = { ...SMALL[i], y: SMALL[i].y + (1 - u) * 30 };
        r = lr(r, DECK(i), stack);
        r = lr(r, CLOSED, merge);
        const threadO = signed * (1 - stack) * u;
        const ax = r.x + r.w / 2;
        return (
          <g key={i}>
            {threadO > 0.01 && (
              <path
                d={`M${lowX + (i - 1) * 180},${lowY - keyBox(lowS).h / 2} C${lowX + (i - 1) * 180},${lowY - 110} ${ax},${r.y + r.h + 60} ${ax},${r.y + r.h}`}
                fill="none"
                stroke={KEY_RIM}
                strokeWidth={3}
                strokeDasharray="1 1"
                pathLength={1}
                strokeDashoffset={1 - signed}
                opacity={0.8 * threadO}
              />
            )}
            <HumanCard r={r} i={i} o={u * (1 - merge)} sealO={signed} inner={i < 2 ? 1 - clamp(stack * 2) : 1 - clamp(merge * 2)} />
          </g>
        );
      })}

      <T x={950} y={200} size={30} weight={700} color={KEY_RIM} o={signed * (1 - stack)}>
        signed by
      </T>
      <T x={950} y={236} size={30} weight={700} color={KEY_RIM} o={signed * (1 - stack)}>
        the key
      </T>
      {/* ── the relay (line 5) ── */}
      {relayU > 0.01 && (
        <g transform={`translate(0,${relayY})`} opacity={1 - l5Out}>
          <Relay id={ID} x={320} y={190} w={640} h={380} o={relayU} lit={g(scene.keepNew)} label="relay" />
          <rect x={360} y={236} width={560} height={300} rx={22} fill="none" stroke="#6b7280" strokeWidth={2} strokeDasharray="8 8" opacity={relayU} />
        </g>
      )}

      {/* ── the kind-0 event card ── */}
      {cardO > 0.005 && (
        <g>
          {pulseO > 0.01 && <rect x={card.x - 8} y={card.y - 8} width={card.w + 16} height={card.h + 16} rx={26} fill="none" stroke={KEY_RIM} strokeWidth={4} opacity={pulseO} />}
          <Card id={ID} x={oldR.x} y={oldR.y} w={oldR.w} h={oldR.h} o={cardO}>
            <EventFace r={oldR} o={1 - clamp((newCard - 0.35) * 3)} {...faceProps} />
            <Seal x={oldR.x + oldR.w - 64} y={oldR.y + oldR.h - lerp(56, 46, fold)} r={lerp(40, 34, fold)} o={g(scene.sealOn) * (1 - clamp((newCard - 0.35) * 3))} />
          </Card>
        </g>
      )}
      {/* NIP-24 tag on the card's corner, and the banner it describes */}
      <g opacity={g(scene.nip24) * (1 - l3Out)}>
        {g(scene.nip24) * (1 - l3Out) > 0.01 && (
          <>
            <rect x={card.x - 150} y={card.y + 30} width={136} height={50} rx={25} fill="#1d2433" stroke={GOLD} strokeWidth={2.5} />
            <T x={card.x - 82} y={card.y + 64} size={28} weight={800} color={GOLD} anchor="middle">
              NIP-24
            </T>
          </>
        )}
      </g>
      {banner * (1 - l3Out) > 0.01 && (
        <g opacity={banner * (1 - l3Out)} transform={`translate(0,${(1 - banner) * -40})`}>
          {/* a wide picture, 4:3 as the spec says, beside the row that holds it */}
          <T x={975} y={card.y + 140} size={28} weight={800} color={INK}>
            banner
          </T>
          <rect x={975} y={card.y + 160} width={240} height={180} rx={12} fill="#24324d" stroke={INK} strokeWidth={2} />
          <path d={`M975,${card.y + 308} L1045,${card.y + 238} L1100,${card.y + 288} L1150,${card.y + 250} L1215,${card.y + 308} L1215,${card.y + 328} Q1215,${card.y + 340} 1203,${card.y + 340} L987,${card.y + 340} Q975,${card.y + 340} 975,${card.y + 328} Z`} fill="#3f5a86" />
          <circle cx={1160} cy={card.y + 204} r={18} fill={GOLD} opacity={0.85} />
          <T x={975} y={card.y + 376} size={24} color={DIM} weight={600}>
            wide, about 1024x768
          </T>
          <Arrow a={[968, card.y + 300]} b={[card.x + 40 + mw(rowText(4), DOC_FS) + 16, card.y + 240 + 4 * 50 - 10]} color={DIM} w={2.5} head={12} bend={-20} />
        </g>
      )}
      {bot * (1 - l3Out) > 0.01 && (
        <g opacity={clamp(bot * 2 - 1) * (1 - l3Out)}>
          <T x={975} y={card.y + 240 + 5 * 50 - 30} size={26} color={TEAL} weight={700}>
            = says it is
          </T>
          <T x={975} y={card.y + 240 + 5 * 50} size={26} color={TEAL} weight={700}>
            automated
          </T>
        </g>
      )}

      {/* the newer card (line 5) and the coat it becomes (line 6) */}
      {newCard > 0.005 && newFaceO > 0.005 && (
        <Card id={ID} x={newR.x} y={newR.y} w={newR.w} h={newR.h} o={newFaceO} tint={back}>
          <EventFace r={newR} o={1 - clamp(back * 3)} {...faceProps} unfold={1} rowsOn={4} fold={1} banner={0} bot={0} hiDisp={0} hiWeb={0} hiName={0} keysHi={0} lift={0} kindHi={0} contentHi={0} about={'"builds bridges"'} aboutHi={g(scene.keepNew) * (1 - l5Out)} />
          <Seal x={newR.x + newR.w - 64} y={newR.y + newR.h - 46} r={34} o={1 - clamp(back * 3)} />
        </Card>
      )}
      {g(scene.repl) * (1 - back) > 0.01 && (
        <g opacity={g(scene.repl) * (1 - clamp(back * 3))}>
          <rect x={COMPACT.x + COMPACT.w - 190} y={COMPACT.y - 22 + float} width={180} height={44} rx={22} fill="#1d2433" stroke={GOLD} strokeWidth={2.5} />
          <T x={COMPACT.x + COMPACT.w - 100} y={COMPACT.y + 9 + float} size={26} weight={800} color={GOLD} anchor="middle">
            replaceable
          </T>
        </g>
      )}

      {/* the gold coat */}
      {coatWrap > 0.005 && (
        <Coats
          id={ID}
          x={BAR_END.x}
          y={BAR_END.y}
          box={COAT_BOX}
          coats={[{ color: GOLD, label: claim > 0.5 ? 'profile = a claim' : 'profile', wrap: coatWrap, glow: g(scene.sealGlow) * 0.8, labelO: 1 }]}
          band={40}
          gap={14}
          labelSize={26}
        />
      )}
      {coatWrap > 0.5 && (
        <g>
          <Seal x={BAR_END.x} y={BAR_END.y + COAT_BOX.h / 2 + 34} r={30} o={clamp(coatWrap * 2 - 1)} glow={g(scene.sealGlow)} />
          {g(scene.circ) > 0.01 && (
            <g transform={`translate(${BAR_END.x + COAT_BOX.w / 2 + 34},${BAR_END.y}) rotate(${g(scene.circ) * 360}) scale(1.5)`} opacity={clamp(g(scene.circ) * 3)}>
              <path d="M0,-15 A15,15 0 1 1 -14,5" fill="none" stroke="#0c1120" strokeWidth={4.5} strokeLinecap="round" />
              <path d="M-21,-1 L-14,7 L-6,0" fill="none" stroke="#0c1120" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>
      )}

      {/* ── the key ── */}
      <KeyBar id={ID} x={kx} y={ky} s={ks} o={keyIn} short={short} lit={merge > 0 ? undefined : lit} sheen={short > 0.5 ? -1 : sheen} glow={bump(keyPulse) + bump(clamp((lit - 31) / 1))} />

      {/* labels of line 0 and 1 */}
      {(() => {
        const bigO = keyIn * clamp(lit) * (1 - clamp(down * 2));
        const sumO = clamp(down * 2 - 1) * (1 - merge) + merge * (1 - l1Out);
        const rx = merge > 0 ? card.x + card.w + 26 : 980;
        const ry = merge > 0 ? card.y + 50 : lowY - 8;
        return (
          <>
            {bigO > 0.01 && (
              <g opacity={bigO}>
                <T x={640} y={175} size={110} weight={800} color={INK} anchor="end">
                  {Math.min(32, Math.ceil(lit))}
                </T>
                <T x={660} y={175} size={44} weight={700} color={DIM}>
                  bytes
                </T>
                <T x={640} y={480} size={30} weight={600} color={DIM} anchor="middle" o={clamp(lit - 31)}>
                  32 bytes = 64 hex characters
                </T>
              </g>
            )}
            {sumO > 0.01 && (
              <g opacity={sumO}>
                <T x={rx} y={ry} size={34} weight={800} color={INK}>
                  32 bytes
                </T>
                <T x={rx} y={ry + 34} size={24} weight={600} color={DIM}>
                  = 64 hex characters
                </T>
              </g>
            )}
            <T x={lerp(730, BAR_LOW.x - keyBox(BAR_LOW.s).w / 2 - 20, down)} y={lerp(428, BAR_LOW.y + 12, down)} size={36} weight={700} color={KEY_RIM} anchor="end" o={g(scene.pk) * (1 - merge)}>
              public key
            </T>
          </>
        );
      })()}
      {/* line 1 glosses */}
      <g opacity={1 - l1Out}>
        <T x={card.x + card.w + 26} y={card.y + 190} size={28} weight={700} color={INK} o={g(scene.evGloss)}>
          event =
        </T>
        <T x={card.x + card.w + 26} y={card.y + 224} size={26} weight={500} color={DIM} o={g(scene.evGloss)}>
          one signed
        </T>
        <T x={card.x + card.w + 26} y={card.y + 256} size={26} weight={500} color={DIM} o={g(scene.evGloss)}>
          message
        </T>
        <T x={card.x - 22} y={card.y + 60} size={28} weight={700} color={KEY_RIM} anchor="end" o={g(scene.kindHi)}>
          kind =
        </T>
        <T x={card.x - 22} y={card.y + 92} size={24} weight={500} color={DIM} anchor="end" o={g(scene.kindHi)}>
          what sort
        </T>
        <T x={card.x - 22} y={card.y + 120} size={24} weight={500} color={DIM} anchor="end" o={g(scene.kindHi)}>
          of event
        </T>
        <T x={card.x - 22} y={card.y + 190} size={26} weight={700} color={GOLD} anchor="end" o={g(scene.contentHi)}>
          content =
        </T>
        <T x={card.x - 22} y={card.y + 220} size={24} weight={500} color={DIM} anchor="end" o={g(scene.contentHi)}>
          one string
        </T>
      </g>
      {/* line 2: made-up values, display_name gloss */}
      <Example x={lerp(card.x - 22, 300, fold)} y={lerp(card.y + 300, 400, fold)} anchor="end" o={clamp(g(scene.rowsOn)) * (1 - fold) + fold * (1 - l5Out)}>
        made-up
      </Example>
      <Example x={lerp(card.x - 22, 300, fold)} y={lerp(card.y + 328, 428, fold)} anchor="end" o={clamp(g(scene.rowsOn)) * (1 - fold) + fold * (1 - l5Out)}>
        example
      </Example>
      <T x={card.x + card.w + 22} y={card.y + 300} size={26} weight={600} color={GOLD} o={g(scene.dispGloss)}>
        = a bigger name
      </T>

      {/* line 4: the old spellings */}
      {oldRows > 0.01 && (
        <g opacity={oldRows * (1 - merge2)}>
          <T x={975} y={card.y + 150} size={26} weight={800} color={BAD} o={g(scene.depTag)}>
            deprecated =
          </T>
          <T x={975} y={card.y + 182} size={26} weight={600} color={BAD} o={g(scene.depTag)}>
            ignore it
          </T>
          {[0, 1].map((k) => {
            const name = k === 0 ? 'displayName' : 'username';
            const st = k === 0 ? g(scene.strike1) : g(scene.strike2);
            const x0 = lerp(depX, card.x + 40, merge2);
            const y0 = lerp(depRowY[k], depY[k], merge2);
            return (
              <g key={k}>
                <text x={x0} y={y0} fontSize={28} fontFamily={MONO} fontWeight={600} fill="#8a8f98">
                  {name}
                </text>
                <Strike x1={x0 - 4} x2={x0 + mw(name, 28) + 4} y={y0 - 9} p={st} />
                <Arrow a={[depX - 10, depRowY[k] - 10]} b={[card.x + card.w - 14, depY[k] - 10]} p={st * (1 - merge2)} color={BAD} w={3} head={13} bend={k === 0 ? 0 : 30} />
              </g>
            );
          })}
        </g>
      )}
      {g(scene.interop) > 0.01 && (
        <g opacity={g(scene.interop)}>
          <T x={975} y={card.y + 250} size={28} weight={800} color={INK}>
            everyone agrees
          </T>
          <T x={975} y={card.y + 284} size={26} weight={600} color={DIM}>
            what each
          </T>
          <T x={975} y={card.y + 316} size={26} weight={600} color={DIM}>
            name means
          </T>
        </g>
      )}

      {/* line 5: no edit, only replacement */}
      <g opacity={1 - l5Out}>
        <T x={985} y={220} size={28} weight={800} color={INK} o={g(scene.keepNew)}>
          relays must keep
        </T>
        <T x={985} y={254} size={28} weight={800} color={INK} o={g(scene.keepNew)}>
          the newest
        </T>
        <T x={1000} y={330} size={40} weight={800} color={DIM} o={g(scene.noEdit)}>
          edit
        </T>
        <Strike x1={994} x2={1086} y={316} p={g(scene.noEdit)} w={5} />
        <T x={1000} y={390} size={34} weight={800} color={GOOD} o={g(scene.onlyRepl)}>
          only
        </T>
        <T x={1000} y={430} size={34} weight={800} color={GOOD} o={g(scene.onlyRepl)}>
          replacement
        </T>
      </g>

      {/* line 6 */}
      <T x={640} y={518} size={32} weight={700} color={INK} anchor="middle" o={g(scene.never)}>
        the key never changes
      </T>
      <T x={640} y={128} size={34} weight={800} color={TEAL} anchor="middle" o={g(scene.next)}>
        next: npub
      </T>
    </Camera>
  );
}

export function Chapter1() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={scene.tl} loop>
        {(s) => <Render s={s} />}
      </Player>
    </div>
  );
}
export const vizScene = () => scene;
