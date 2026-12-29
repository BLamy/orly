// Zaps, chapter 1: a lightning address on a profile cracks at the @ and unfolds into a web address, which the
// wallet server answers with a menu that gains the two zap fields and the receipt key.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  Arc, Band, Bolt, Card, CastDefs, DIM, Envelope, GREEN, INK, KEY_SHORT, KeyIcon, ORANGE, Pill, RED, RIGHT, ReceiptKey,
  RECIPIENT_SHORT, Row, SKY, SLATE_LIT, SatToken, Tick, Txt, WalletServer, YELLOW, arcAt, bump, clamp, lerp, monoW,
  smooth, typed,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
// The profile card
const PC = { x: 250, y: 140, w: 680, h: 310 };
const ROW_X = PC.x + 40;
const ROW_KW = 170;
const ROW_Y = [305, 360, 412];
// The receipt slot from the first line, and the bolt it waits for
const SLOT = { x: 975, y: 228, w: 220, h: 100 };
const BOLT = { x: 125, y: 300 };

// The address in its states. cw(size) is the width of one monospace character; every part is fitted to it.
const cw = (size: number) => monoW(size, 1);
type Place = { x: number; y: number; size: number };
const ROWV: Place = { x: ROW_X + ROW_KW + cw(26) * 7, y: ROW_Y[2], size: 26 }; // after `lud16: `
const BIG: Place = { x: 640 - cw(80) * 10, y: 272, size: 80 };
const L1: Place = { x: 110, y: 250, size: 56 };
const L2: Place = { x: 110, y: 345, size: 56 };
const C1: Place = { x: 80, y: 250, size: 46 };
const C2: Place = { x: 80, y: 330, size: 46 };
const TOP: Place = { x: 60, y: 92, size: 30 };
const at = (p: Place, chars: number): Place => ({ x: p.x + cw(p.size) * chars, y: p.y, size: p.size });
const mix = (a: Place, b: Place, u: number): Place => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), size: lerp(a.size, b.size, u) });

// The menu card from the wallet server
const MENU = { x: 90, y: 150, w: 810, h: 345 };
const MENU_SMALL = { x: 90, y: 150, w: 540, h: 205 };
const MENU_END = { x: 90, y: 215, w: 540, h: 205 };
const MROW_X = 130;
const MROW_KW = 230;
const MROW_Y = [262, 314, 366, 418, 470];

const SERVER = { x: 1110, y: 330, s: 0.9 };
const DOCK = { x: 86, y: 70 };
const PAY = { x: 760, y: 250 };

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

  // line 0: the profile card, the bolt, the arc back to the receipt slot
  const card = ch('card');
  const pTitle = ch('pTitle');
  const bolt = ch('bolt');
  const arc = ch('arc');
  const slot = ch('slot');
  const profileHi = ch('profileHi');
  const ludHi = ch('ludHi');
  const payLabel = ch('payLabel');
  show(card, 0, 0.7);
  tl.tween(bolt, 1, { at: voice.on(0, 'lightning') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(arc, 1, { at: voice.on(0, 'comes back'), dur: 1.4, ease: ease.draw });
  show(slot, voice.on(0, 'receipt') - 0.1, 0.5);
  show(profileHi, voice.on(0, 'profile event'), 0.6);
  show(pTitle, voice.on(0, 'profile event') - 0.05, 0.5);
  show(ludHi, voice.on(0, 'payment address'), 0.6);
  show(payLabel, voice.on(0, 'payment address'), 0.6);
  hide(bolt, voice.end(0) + 0.15, 0.6);
  hide(arc, voice.end(0) + 0.15, 0.6);
  hide(slot, voice.end(0) + 0.15, 0.6);
  hide(profileHi, voice.end(0) + 0.15, 0.6);

  // line 1: lud16 lifts out and grows; an inbox? no: a recipe
  const ludKey = ch('ludKey');
  const lift = ch('lift');
  const lblName = ch('lblName');
  const lblAt = ch('lblAt');
  const lblDomain = ch('lblDomain');
  const inbox = ch('inbox');
  const strike = ch('strike');
  const recipe = ch('recipe');
  tl.tween(ludKey, 1, { at: voice.on(1, 'lud') - 0.1, dur: 0.5, ease: ease.enter });
  const liftAt = voice.on(1, 'and it reads') - 0.2;
  tl.tween(lift, 1, { at: liftAt, dur: 1.2, ease: ease.move });
  hide(card, liftAt, 0.8);
  hide(payLabel, liftAt, 0.5);
  show(inbox, voice.on(1, 'email') - 0.1, 0.5);
  show(lblName, voice.on(1, 'name') - 0.05, 0.45);
  show(lblAt, voice.on(1, 'at sign') - 0.05, 0.45);
  show(lblDomain, voice.on(1, 'domain') - 0.05, 0.45);
  tl.tween(strike, 1, { at: voice.on(1, 'not an inbox'), dur: 0.5, ease: ease.draw });
  tl.tween(recipe, 1, { at: voice.on(1, 'recipe') - 0.1, dur: 0.8, ease: ease.move });
  hide(inbox, voice.end(1) + 0.1, 0.6);

  // line 2: split at the @, the halves recombine into a web address
  const split = ch('split');
  const domainGo = ch('domainGo');
  const scheme = ch('scheme');
  const nameGo = ch('nameGo');
  const path = ch('path');
  const srv = ch('srv');
  const srvLit = ch('srvLit');
  const wire = ch('wire');
  const lnurlp = ch('lnurlp');
  const frame = ch('frame');
  tl.tween(split, 1, { at: voice.on(2, 'split'), dur: 1.2, ease: ease.move });
  hide(lblAt, voice.on(2, 'split'), 0.4);
  const domAt = voice.on(2, 'domain becomes') - 0.05;
  hide(lblDomain, domAt, 0.4);
  tl.tween(domainGo, 1, { at: domAt, dur: 1.0, ease: ease.move });
  tl.tween(scheme, 1, { at: domAt + 0.5, dur: 0.6, ease: ease.linear });
  show(srv, voice.on(2, 'server') - 0.4, 0.6);
  tl.tween(srvLit, 1, { at: voice.on(2, 'server'), dur: 0.4, ease: ease.enter });
  tl.tween(srvLit, 0.25, { at: voice.on(2, 'server') + 1.2, dur: 0.8, ease: ease.move });
  show(wire, voice.on(2, 'server'), 0.6);
  const nameAt = voice.on(2, 'name becomes') - 0.05;
  hide(lblName, nameAt, 0.4);
  tl.tween(nameGo, 1, { at: nameAt, dur: 1.0, ease: ease.move });
  tl.tween(path, 1, { at: voice.on(2, 'path'), dur: 1.3, ease: ease.linear });
  show(lnurlp, voice.on(2, 'l-n-u-r-l-p') - 0.05, 0.5);
  tl.tween(frame, 1, { at: voice.on(2, 'folded'), dur: 1.4, ease: ease.draw });

  // line 3: the client calls the address with a plain GET; the server answers with a menu
  const call = ch('call');
  const shrink = ch('shrink');
  const get = ch('get');
  const getLbl = ch('getLbl');
  const noNostr = ch('noNostr');
  const menu = ch('menu');
  const mrow = [ch('m0'), ch('m1'), ch('m2'), ch('m3'), ch('m4')];
  const calls = voice.on(3, 'calls') - 0.1;
  tl.tween(call, 1, { at: calls, dur: 0.9, ease: ease.move });
  hide(lnurlp, calls, 0.4);
  hide(wire, calls, 0.4);
  hide(frame, calls, 0.4);
  tl.tween(get, 1, { at: voice.on(3, 'ordinary') - 0.1, dur: 0.8, ease: ease.draw });
  show(getLbl, voice.on(3, 'get') - 0.15, 0.4);
  show(noNostr, voice.on(3, 'no nostr'), 0.5);
  tl.tween(srvLit, 1, { at: voice.on(3, 'wallet server') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(srvLit, 0.25, { at: voice.on(3, 'menu') + 0.6, dur: 0.8, ease: ease.move });
  const menuAt = voice.on(3, 'small structured') - 0.3;
  tl.tween(shrink, 1, { at: menuAt, dur: 1.1, ease: ease.move });
  tl.tween(menu, 1, { at: menuAt + 0.1, dur: 1.1, ease: ease.move });
  // the rows arrive with the card; each plain-word gloss lands on its word
  show(mrow[0], menuAt + 0.6, 0.5);
  show(mrow[1], menuAt + 0.75, 0.5);
  show(mrow[2], menuAt + 0.9, 0.5);
  const gloss = [ch('g0'), ch('g1'), ch('g2')];
  show(gloss[0], voice.on(3, 'where to request') - 0.05, 0.4);
  show(gloss[1], voice.on(3, 'minimum') - 0.05, 0.4);
  show(gloss[2], voice.on(3, 'maximum') - 0.05, 0.4);
  const l3done = voice.end(3) + 0.15;
  hide(get, l3done, 0.5);
  hide(getLbl, l3done, 0.5);
  hide(noNostr, l3done, 0.5);
  const urlGone = ch('urlGone');
  show(urlGone, l3done, 0.5, ease.move);

  // line 4: the two zap fields; the key is saved
  const slots = ch('slots');
  const hMenu = ch('hMenu');
  const hJar = ch('hJar');
  const hZap = ch('hZap');
  const bubble = ch('bubble');
  const signLbl = ch('signLbl');
  const dock = ch('dock'); // 0..1 the key's flight to the dock
  const dockOn = ch('dockOn');
  const dockGlow = ch('dockGlow');
  tl.set(hMenu, 1, 0);
  show(slots, voice.on(4, 'two fields') - 0.1, 0.5);
  hide(hMenu, voice.on(4, 'tip jar') - 0.1, 0.4);
  show(hJar, voice.on(4, 'tip jar') - 0.1, 0.4);
  hide(hJar, voice.on(4, 'zap endpoint') - 0.1, 0.4);
  show(hZap, voice.on(4, 'zap endpoint') - 0.1, 0.5);
  show(mrow[3], voice.on(4, 'allows nostr') - 0.05, 0.6);
  show(bubble, voice.on(4, 'zap request') - 0.15, 0.5);
  hide(bubble, voice.on(4, 'and nostr pubkey') - 0.3, 0.4);
  show(mrow[4], voice.on(4, 'nostr pubkey') - 0.05, 0.6);
  show(signLbl, voice.on(4, 'sign the receipt'), 0.5);
  tl.tween(dock, 1, { at: voice.on(4, 'remember'), dur: 1.0, ease: ease.move });
  tl.set(dockOn, 1, voice.on(4, 'remember'));
  tl.tween(dockGlow, 1, { at: voice.on(4, 'remember') + 0.8, dur: 0.3, ease: ease.enter });
  tl.tween(dockGlow, 0, { at: voice.on(4, 'remember') + 1.2, dur: 0.6, ease: ease.move });
  hide(signLbl, voice.end(4) + 0.1, 0.4);

  // line 5: without the fields, sats arrive and no receipt comes back
  const missing = ch('missing');
  const cond = ch('cond');
  const pay = ch('pay');
  const token = ch('token');
  const arrive = ch('arrive');
  const empty = ch('empty');
  tl.tween(missing, 1, { at: voice.on(5, 'if those fields'), dur: 0.8, ease: ease.move });
  hide(dockOn, voice.on(5, 'if those fields'), 0.6);
  hide(hZap, voice.on(5, 'missing') - 0.1, 0.4);
  show(hMenu, voice.on(5, 'missing') - 0.1, 0.4);
  tl.tween(cond, 1, { at: voice.on(5, 'everything'), dur: 1.0, ease: ease.move });
  show(pay, voice.on(5, 'pay the invoice') - 0.35, 0.45, ease.pop);
  tl.tween(token, 1, { at: voice.on(5, 'pay the invoice'), dur: 1.3, ease: ease.move });
  show(arrive, voice.on(5, 'sats arrive') - 0.05, 0.5);
  tl.tween(srvLit, 1, { at: voice.on(5, 'sats arrive') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(srvLit, 0.25, { at: voice.on(5, 'sats arrive') + 0.8, dur: 0.8, ease: ease.move });
  show(empty, voice.on(5, 'nothing ever') - 0.1, 0.6);
  const l5done = voice.end(5) + 0.1;
  hide(pay, l5done, 0.5);
  hide(arrive, l5done, 0.5);
  hide(empty, l5done, 0.5);

  // line 6: settled. The card comes back lit, the steps as chips, the next envelope waits
  const settle = ch('settle');
  const chips = [ch('c0'), ch('c1'), ch('c2')];
  const env = ch('env');
  const relayTag = ch('relayTag');
  tl.tween(missing, 0, { at: voice.at(6), dur: 0.9, ease: ease.move });
  hide(hMenu, voice.at(6), 0.4);
  show(hZap, voice.at(6), 0.5);
  tl.tween(settle, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  show(chips[0], voice.on(6, 'name on a profile') - 0.1, 0.5);
  show(chips[1], voice.on(6, 'wallet server') - 0.1, 0.5);
  show(chips[2], voice.on(6, 'speaks nostr') - 0.1, 0.5);
  tl.tween(dockOn, 1, { at: voice.on(6, 'receipt key') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(dockGlow, 1, { at: voice.on(6, 'saved') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(dockGlow, 0.45, { at: voice.on(6, 'saved') + 0.6, dur: 0.8, ease: ease.move });
  hide(srv, voice.on(6, 'next') - 0.3, 0.6);
  tl.tween(env, 1, { at: voice.on(6, 'payment request') - 0.2, dur: 1.1, ease: ease.move });
  show(relayTag, voice.on(6, 'never touches') - 0.1, 0.5);

  return {
    tl, cam, life, card, pTitle, bolt, arc, slot, profileHi, ludHi, payLabel, ludKey, lift, lblName, lblAt, lblDomain,
    inbox, strike, recipe, split, domainGo, scheme, nameGo, path, srv, srvLit, wire, lnurlp, frame, call, shrink, get,
    getLbl, noNostr, menu, mrow, gloss, urlGone, slots, hMenu, hJar, hZap, bubble, signLbl, dock, dockOn, dockGlow, missing,
    cond, pay, token, arrive, empty, settle, chips, env, relayTag,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function InboxIcon({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s},1)`}>
      <path d="M-46,-8 L-30,-34 L30,-34 L46,-8 L46,30 L-46,30 Z" fill="#1a2230" stroke={SLATE_LIT} strokeWidth={3} strokeLinejoin="round" />
      <path d="M-46,-8 L-18,-8 L-12,6 L12,6 L18,-8 L46,-8" fill="none" stroke={SLATE_LIT} strokeWidth={3} strokeLinejoin="round" />
    </g>
  );
}
function RecipeIcon({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s},1)`}>
      <rect x={-44} y={-36} width={88} height={68} rx={8} fill="#2a2210" stroke={YELLOW} strokeWidth={3} />
      <path d="M-30,-16 L30,-16 M-30,0 L22,0 M-30,16 L12,16" stroke={YELLOW} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

/** One run of the address, fitted to its monospace cells. */
function Part({ p, text, color, weight = 700, halo = true, rot = 0 }: { p: Place; text: string; color: string; weight?: number; halo?: boolean; rot?: number }) {
  const n = Array.from(text).length;
  if (n === 0) return null;
  const w = cw(p.size) * n;
  const body = (
    <Txt x={p.x} y={p.y} size={p.size} mono anchor="start" color={color} weight={weight} halo={halo} fit={w}>
      {text}
    </Txt>
  );
  if (Math.abs(rot) < 0.01) return body;
  return <g transform={`rotate(${rot},${p.x + w / 2},${p.y - p.size * 0.35})`}>{body}</g>;
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const march = life * 18;
  const float = Math.sin(life * 0.9) * 3;

  // ----- line 0 -----
  const card = g(scene.card);
  const bolt = g(scene.bolt);
  const arcU = g(scene.arc);
  const slot = g(scene.slot);
  const profileHi = g(scene.profileHi);
  const ludHi = g(scene.ludHi);
  const payLabel = g(scene.payLabel);
  const ludKey = g(scene.ludKey);

  // ----- the address, through all its states -----
  const lift = g(scene.lift);
  const split = g(scene.split);
  const domainGo = g(scene.domainGo);
  const nameGo = g(scene.nameGo);
  const schemeU = g(scene.scheme);
  const pathU = g(scene.path);
  const call = g(scene.call);
  const shrink = g(scene.shrink);
  const urlOp = 1 - g(scene.urlGone);

  const liftF = (chars: number) => mix(at(ROWV, chars), at(BIG, chars), lift);
  const spread = 70 * smooth(split);
  // the two-line web address: L1/L2, then smaller for the call (C1/C2), then one line at the top
  const line1 = (chars: number) => mix(mix(at(L1, chars), at(C1, chars), call), at(TOP, chars), shrink);
  const line2 = (chars: number, topChars: number) => mix(mix(at(L2, chars), at(C2, chars), call), at(TOP, topChars), shrink);
  const nameBig = liftF(0);
  const domBig = liftF(6);
  const nameP = mix({ ...nameBig, x: nameBig.x - spread * 0.4, y: nameBig.y + 110 * smooth(split) }, line2(20, 42), nameGo);
  const atP = liftF(5);
  const domP = mix({ ...domBig, x: domBig.x + spread, y: domBig.y - 24 * smooth(split) }, line1(8), domainGo);
  const schP = line1(0);
  const pathP = line2(0, 22);
  const nameRot = -5 * smooth(split) * (1 - nameGo);
  const domRot = 3 * smooth(split) * (1 - domainGo);
  const inCard = lift < 0.01;
  const addrOp = inCard ? card : 1;
  const nameColor = inCard && ludHi > 0.01 ? YELLOW : INK;

  // ----- the server -----
  const srv = g(scene.srv);
  const srvLit = g(scene.srvLit);
  const wire = g(scene.wire);

  // ----- the GET arrow, from beside the big address to the top line -----
  const get = g(scene.get);
  const ga = {
    x1: lerp(lerp(990, 800, call), cw(30) * 47 + 74, shrink),
    y1: lerp(300, 82, shrink),
    cx: lerp(915, SERVER.x, shrink),
    cy: lerp(300, 82, shrink),
    x2: lerp(1032, SERVER.x, shrink),
    y2: lerp(300, SERVER.y - 112, shrink),
  };

  // ----- the menu -----
  const menu = g(scene.menu);
  const cond = g(scene.cond);
  const settle = g(scene.settle);
  const missing = g(scene.missing);
  const slots = g(scene.slots);
  const mrow = scene.mrow.map(g);
  const gloss = scene.gloss.map(g);
  const box = {
    x: lerp(lerp(MENU.x, MENU_SMALL.x, cond), MENU_END.x, settle),
    y: lerp(lerp(MENU.y, MENU_SMALL.y, cond), MENU_END.y, settle),
    w: lerp(lerp(MENU.w, MENU_SMALL.w, cond), MENU_END.w, settle),
    h: lerp(lerp(MENU.h - 105 * (1 - slots), MENU_SMALL.h, cond), MENU_END.h, settle),
  };
  const mu = smooth(menu);
  const mScale = lerp(0.12, 1, mu);
  const mcx = lerp(SERVER.x, box.x + box.w / 2, mu);
  const mcy = lerp(SERVER.y, box.y + box.h / 2, mu);
  const dy = box.y - MENU.y;
  const zRowY = (i: number) => lerp(MROW_Y[i], MROW_Y[i - 3], cond) + dy;
  const hMenu = g(scene.hMenu);
  const hJar = g(scene.hJar);
  const hZap = g(scene.hZap);

  const dock = g(scene.dock);
  const dockOn = g(scene.dockOn);
  const dockGlow = g(scene.dockGlow);
  const keyRowX = MROW_X + MROW_KW + 26;
  const fieldsOn = 1 - missing;

  const pay = g(scene.pay);
  const token = g(scene.token);
  const arrive = g(scene.arrive);
  const empty = g(scene.empty);
  const chips = scene.chips.map(g);
  const env = g(scene.env);
  const relayTag = g(scene.relayTag);

  const tokArc = [PAY.x + 40, PAY.y, 950, 110, SERVER.x - 20, SERVER.y - 50] as const;
  const [tx, ty] = arcAt(...tokArc, smooth(token));

  const lblName = g(scene.lblName);
  const lblAt = g(scene.lblAt);
  const lblDomain = g(scene.lblDomain);
  const frameU = g(scene.frame);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ================= line 0: profile card, bolt, receipt slot ================= */}
      {card > 0.01 && (
        <g opacity={card} transform={`translate(${PC.x + PC.w / 2},${PC.y + PC.h / 2 + float}) scale(${0.94 + 0.06 * smooth(card)}) translate(${-(PC.x + PC.w / 2)},${-(PC.y + PC.h / 2)})`}>
          <Card x={PC.x} y={PC.y} w={PC.w} h={PC.h} tone="green" glow={profileHi} />
          <Txt x={PC.x + 40} y={PC.y + 76} size={60} color={GREEN} anchor="start" mono weight={800}>
            kind 0
          </Txt>
          <Txt x={PC.x + 280} y={PC.y + 72} size={30} anchor="start" weight={600} opacity={g(scene.pTitle)}>
            profile event
          </Txt>
          <Txt x={PC.x + PC.w - 30} y={PC.y + 40} size={22} color={DIM} anchor="end" weight={500}>
            made-up example
          </Txt>
          <line x1={PC.x + 24} x2={PC.x + PC.w - 24} y1={PC.y + 112} y2={PC.y + 112} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
          <Band x={ROW_X - 14} y={ROW_Y[1] - 36} w={PC.w - 52} h={100} color={GREEN} opacity={profileHi * (1 - ludHi * 0.6)} />
          <Band x={ROW_X + ROW_KW - 10} y={ROW_Y[2] - 34} w={PC.w - ROW_KW - 50} h={48} color={YELLOW} opacity={ludHi} />
          <Row x={ROW_X} y={ROW_Y[0]} kw={ROW_KW} k="pubkey" v={RECIPIENT_SHORT} />
          <Row x={ROW_X} y={ROW_Y[1]} kw={ROW_KW} k="content" v="name: derek" />
          <Txt x={ROW_X + ROW_KW} y={ROW_Y[2]} size={26} mono anchor="start" weight={600} halo={false} color={ludKey > 0.01 ? YELLOW : INK}>
            lud16:
          </Txt>
        </g>
      )}
      {payLabel > 0.01 && (
        <g opacity={payLabel}>
          <path d={`M970,${ROW_Y[2] - 9} L944,${ROW_Y[2] - 9} M953,${ROW_Y[2] - 17} L944,${ROW_Y[2] - 9} L953,${ROW_Y[2] - 1}`} stroke={YELLOW} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Txt x={980} y={ROW_Y[2]} size={28} color={YELLOW} anchor="start">
            payment address
          </Txt>
        </g>
      )}

      {bolt > 0.01 && (
        <g opacity={clamp(bolt)}>
          <Bolt x={BOLT.x} y={BOLT.y + float} h={110 * (0.6 + 0.4 * bolt)} color={YELLOW} />
          <Txt x={BOLT.x} y={BOLT.y + 96} size={26} color={YELLOW}>
            lightning
          </Txt>
          <Txt x={BOLT.x} y={BOLT.y + 128} size={26} color={YELLOW}>
            payment
          </Txt>
        </g>
      )}
      <Arc x1={BOLT.x} y1={BOLT.y - 90} cx={640} cy={-140} x2={SLOT.x + SLOT.w / 2} y2={SLOT.y - 8} u={arcU} color={YELLOW} width={4} opacity={Math.min(bolt, 1)} dash="2 10" march={march} />
      {slot > 0.01 && (
        <g opacity={slot}>
          <Card x={SLOT.x} y={SLOT.y} w={SLOT.w} h={SLOT.h} tone="green" dashed march={march} r={18} />
          <Txt x={SLOT.x + SLOT.w / 2} y={SLOT.y + 60} size={30} color={GREEN}>
            receipt
          </Txt>
        </g>
      )}

      {/* ================= line 1: an inbox? no, a recipe ================= */}
      <Line1Props s={s} />

      {/* ================= the wallet server ================= */}
      <WalletServer x={SERVER.x} y={SERVER.y} s={SERVER.s} lit={srvLit} life={life} opacity={srv} />
      {wire > 0.01 && (
        <line x1={domP.x + cw(domP.size) * 14 + 14} y1={domP.y - domP.size * 0.3} x2={SERVER.x - 80} y2={SERVER.y - 30} stroke={SKY} strokeWidth={2.5} strokeDasharray="3 8" strokeDashoffset={-march} opacity={wire * 0.9} />
      )}

      {/* ================= the address / the web address ================= */}
      {(lift > 0.01 || card > 0.01) && urlOp > 0.01 && (
        <g opacity={addrOp * urlOp} transform={`translate(0,${!inCard && shrink < 0.01 && nameGo < 0.01 ? float * lift : 0})`}>
          {frameU > 0.01 && (
            <rect x={L1.x - 34} y={L1.y - 74} width={cw(56) * 25 + 68} height={L2.y - L1.y + 110} rx={26} fill={YELLOW} fillOpacity={0.04 * frameU} stroke={YELLOW} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - frameU} opacity={0.85} />
          )}
          {shrink > 0.999 ? (
            <Txt x={TOP.x} y={TOP.y} size={30} mono anchor="start" weight={700} fit={cw(30) * 47}>
              <tspan fill={SLATE_LIT}>https://</tspan>
              <tspan fill={SKY}>wallet.example</tspan>
              <tspan fill={INK}>/.well-known/</tspan>
              <tspan fill={ORANGE}>lnurlp</tspan>
              <tspan fill={INK}>/derek</tspan>
            </Txt>
          ) : (
            <>
              <Part p={schP} text={typed('https://', schemeU)} color={SLATE_LIT} weight={600} />
              <Part p={domP} text="wallet.example" color={inCard ? nameColor : SKY} halo={!inCard} rot={domRot} />
              {split < 0.999 && (
                <g opacity={1 - smooth(split)} transform={`translate(${atP.x + cw(atP.size) / 2},${atP.y - atP.size * 0.35}) rotate(${split * 50}) scale(${1 + split * 0.8}) translate(${-(atP.x + cw(atP.size) / 2)},${-(atP.y - atP.size * 0.35)})`}>
                  <Txt x={atP.x} y={atP.y} size={atP.size} mono anchor="start" color={inCard ? nameColor : YELLOW} weight={800} halo={!inCard} fit={cw(atP.size)}>
                    @
                  </Txt>
                </g>
              )}
              {pathU > 0.01 && (
                <>
                  <Part p={pathP} text={typed('/.well-known/', pathU * 1.54)} color={INK} weight={600} />
                  <Part p={{ ...pathP, x: pathP.x + cw(pathP.size) * 13 }} text={typed('lnurlp', (pathU - 0.65) / 0.3)} color={ORANGE} weight={700} />
                  <Part p={{ ...pathP, x: pathP.x + cw(pathP.size) * 19 }} text={pathU > 0.97 ? '/' : ''} color={INK} weight={600} />
                </>
              )}
              <Part p={nameP} text="derek" color={nameColor} halo={!inCard} rot={nameRot} />
            </>
          )}
          {split > 0.01 && split < 0.999 && (
            <g opacity={bump(split)}>
              <path
                d={`M${atP.x + cw(80) / 2},${atP.y - 110} l-14,40 l22,24 l-18,36 l16,28 l-10,30`}
                stroke={YELLOW}
                strokeWidth={4}
                fill="none"
                strokeLinejoin="round"
              />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const a = (i / 8) * Math.PI * 2 + 0.3;
                const r = 20 + 110 * split;
                const cx0 = atP.x + cw(atP.size) / 2;
                const cy0 = atP.y - atP.size * 0.35;
                return <circle key={i} cx={cx0 + Math.cos(a) * r} cy={cy0 + Math.sin(a) * r} r={5 * (1 - split) + 1.5} fill={YELLOW} />;
              })}
            </g>
          )}
        </g>
      )}
      {/* name / at sign / domain, beside their parts */}
      <Txt x={nameP.x + cw(nameP.size) * 2.5} y={nameP.y + 62} size={28} opacity={lblName}>
        name
      </Txt>
      <Txt x={atP.x + cw(atP.size) * 0.5} y={BIG.y + 66} size={28} color={YELLOW} opacity={lblAt}>
        at sign
      </Txt>
      <Txt x={domP.x + cw(domP.size) * 7} y={domP.y + 74} size={28} color={SKY} opacity={lblDomain}>
        domain
      </Txt>
      {g(scene.lnurlp) > 0.01 && (
        <Txt x={L2.x + cw(56) * 16} y={L2.y + 62} size={28} color={ORANGE} opacity={g(scene.lnurlp)}>
          lnurlp = lightning pay request
        </Txt>
      )}

      {/* ================= line 3: GET ================= */}
      <Arc x1={ga.x1} y1={ga.y1} cx={ga.cx} cy={ga.cy} x2={ga.x2} y2={ga.y2} u={get} color={INK} width={4} />
      {g(scene.getLbl) > 0.01 && (
        <Txt x={lerp(915, 1000, shrink)} y={lerp(282, 64, shrink)} size={30} weight={800} opacity={g(scene.getLbl)}>
          HTTP GET
        </Txt>
      )}
      {g(scene.noNostr) > 0.01 && (
        <Txt x={lerp(880, 915, shrink)} y={lerp(362, 130, shrink)} size={22} color={DIM} weight={600} opacity={g(scene.noNostr)}>
          no nostr in this request
        </Txt>
      )}

      {/* ================= the menu card ================= */}
      {menu > 0.01 && (
        <g opacity={clamp(menu * 3)} transform={`translate(${mcx},${mcy + float * (1 - settle * 0.5)}) scale(${mScale}) translate(${-(box.x + box.w / 2)},${-(box.y + box.h / 2)})`}>
          <Card x={box.x} y={box.y} w={box.w} h={box.h} tone="orange" glow={hZap * fieldsOn} />
          <Txt x={box.x + 40} y={box.y + 58} size={36} anchor="start" weight={700} color={ORANGE} opacity={hMenu}>
            the menu
          </Txt>
          <Txt x={box.x + 40} y={box.y + 58} size={36} anchor="start" weight={700} color={ORANGE} opacity={hJar}>
            tip jar
          </Txt>
          {hZap > 0.01 && (
            <g opacity={hZap}>
              <Bolt x={box.x + 56} y={box.y + 46} h={40} color={YELLOW} />
              <Txt x={box.x + 84} y={box.y + 58} size={36} anchor="start" weight={800} color={YELLOW}>
                zap endpoint
              </Txt>
            </g>
          )}
          {cond < 0.99 && (
            <Txt x={box.x + box.w - 30} y={box.y + 52} size={22} anchor="end" color={DIM} weight={500} opacity={1 - cond}>
              example values
            </Txt>
          )}
          <line x1={box.x + 24} x2={box.x + box.w - 24} y1={box.y + 84} y2={box.y + 84} stroke={ORANGE} strokeOpacity={0.35} strokeWidth={1.5} />
          {cond < 0.99 &&
            [
              { k: 'callback', v: '…/lnurlp/derek/cb', gloss: 'where to ask' },
              { k: 'minSendable', v: '1000 msat', gloss: 'min' },
              { k: 'maxSendable', v: '100000000 msat', gloss: 'max' },
            ].map((r, i) => (
              <g key={r.k} opacity={smooth(mrow[i]) * (1 - clamp(cond * 2))} transform={`translate(${(1 - smooth(mrow[i])) * 24},0)`}>
                <Band x={MROW_X - 14} y={MROW_Y[i] + dy - 34} w={box.w - 52} h={48} color={ORANGE} opacity={bump(gloss[i]) * 0.8} />
                <Row x={MROW_X} y={MROW_Y[i] + dy} kw={MROW_KW} k={r.k} v={r.v} />
                <Txt x={box.x + box.w - 30} y={MROW_Y[i] + dy} size={24} anchor="end" color={ORANGE} weight={600} halo={false} opacity={gloss[i]}>
                  {r.gloss}
                </Txt>
              </g>
            ))}
          {[3, 4].map((i) => {
            const y = zRowY(i);
            const filled = smooth(mrow[i]) * fieldsOn;
            const shown = Math.max(slots, filled);
            return (
              <g key={i} opacity={shown}>
                <rect x={MROW_X - 14} y={y - 34} width={box.w - 52} height={48} rx={10} fill={YELLOW} fillOpacity={0.1 * filled} stroke={YELLOW} strokeWidth={2} strokeDasharray={filled > 0.95 ? undefined : '8 7'} strokeDashoffset={-march} strokeOpacity={0.4 + 0.5 * filled} />
                <Txt x={MROW_X} y={y} size={26} mono anchor="start" weight={600} halo={false} color={YELLOW} opacity={0.4 + 0.6 * filled}>
                  {i === 3 ? 'allowsNostr' : 'nostrPubkey'}
                </Txt>
                {filled > 0.01 && (
                  <g opacity={filled}>
                    {i === 3 ? (
                      <Txt x={MROW_X + MROW_KW} y={y} size={26} mono anchor="start" weight={700} halo={false} color={YELLOW}>
                        true
                      </Txt>
                    ) : (
                      <>
                        <KeyIcon x={keyRowX} y={y - 9} s={0.55} />
                        <Txt x={keyRowX + 34} y={y} size={26} mono anchor="start" weight={700} halo={false} color={YELLOW}>
                          {KEY_SHORT}
                        </Txt>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}
          {g(scene.signLbl) > 0.01 && (
            <Txt x={box.x + box.w - 30} y={zRowY(4)} size={24} anchor="end" color={YELLOW} weight={600} halo={false} opacity={g(scene.signLbl)}>
              will sign the receipt
            </Txt>
          )}
        </g>
      )}

      {/* the bubble: send me a zap request */}
      {g(scene.bubble) > 0.01 && (
        <g opacity={g(scene.bubble)} transform={`translate(0,${(1 - smooth(g(scene.bubble))) * 12})`}>
          <rect x={960} y={112} width={280} height={86} rx={20} fill="#2a2410" stroke={YELLOW} strokeWidth={2.5} />
          <path d="M1100,197 L1112,226 L1124,197" fill="#2a2410" stroke={YELLOW} strokeWidth={2.5} strokeLinejoin="round" />
          <Txt x={1100} y={148} size={26} color={YELLOW} halo={false}>
            send me a
          </Txt>
          <Txt x={1100} y={180} size={26} color={YELLOW} halo={false}>
            zap request
          </Txt>
        </g>
      )}

      {/* the key flies to its dock, top left */}
      {dockOn > 0.01 && (
        <g opacity={dockOn}>
          {(() => {
            const u = smooth(dock);
            const x = lerp(keyRowX, DOCK.x, u);
            const y = lerp(zRowY(4) - 9, DOCK.y, u) - Math.sin(u * Math.PI) * 60;
            return (
              <>
                <ReceiptKey x={x} y={y} s={lerp(0.55, 0.8, u)} size={26} glow={dockGlow} hex={u > 0.98} />
                {u > 0.98 && (
                  <Txt x={DOCK.x + 196} y={DOCK.y + 9} size={24} color={DIM} anchor="start" weight={600}>
                    saved
                  </Txt>
                )}
              </>
            );
          })()}
        </g>
      )}

      {/* ================= line 5: pay without the fields ================= */}
      {pay > 0.01 && (
        <g opacity={clamp(pay)} transform={`translate(${PAY.x},${PAY.y}) scale(${0.7 + 0.3 * pay})`}>
          <rect x={-70} y={-30} width={140} height={60} rx={30} fill="#3a2210" stroke={ORANGE} strokeWidth={3} />
          <Bolt x={-32} y={0} h={30} color={ORANGE} />
          <Txt x={14} y={10} size={28} color={ORANGE} weight={700} halo={false}>
            pay
          </Txt>
        </g>
      )}
      {token > 0.01 && pay > 0.01 && (
        <g opacity={clamp(pay)}>
          <Arc x1={tokArc[0]} y1={tokArc[1]} cx={tokArc[2]} cy={tokArc[3]} x2={tokArc[4]} y2={tokArc[5]} u={smooth(token)} color={ORANGE} width={3} dash="2 9" head={false} march={march} />
          <SatToken x={tx} y={ty} r={18 * (1 - 0.35 * smooth((token - 0.85) / 0.15))} />
        </g>
      )}
      {arrive > 0.01 && (
        <g opacity={arrive}>
          <Tick x={SERVER.x - 70} y={SERVER.y - 160} u={arrive} s={0.9} />
          <Txt x={SERVER.x - 40} y={SERVER.y - 150} size={28} anchor="start" color={RIGHT}>
            sats arrive
          </Txt>
        </g>
      )}
      {empty > 0.01 && (
        <g opacity={empty}>
          <Card x={90} y={398} w={540} h={86} tone="green" dashed march={march} r={18} glow={0.4 + 0.4 * Math.sin(life * 2.2)} />
          <Txt x={360} y={451} size={28} color={GREEN}>
            no receipt on nostr
          </Txt>
        </g>
      )}

      {/* ================= line 6: the chips and the next envelope ================= */}
      {chips.some((c) => c > 0.01) &&
        [
          { t: 'derek@wallet.example', x: 60 },
          { t: '/.well-known/lnurlp/derek', x: 400 },
          { t: 'allowsNostr + key', x: 806 },
        ].map((c, i) => {
          const w = monoW(22, c.t.length) + 30;
          const u = chips[i];
          if (u <= 0.01) return null;
          return (
            <g key={c.t} opacity={u} transform={`translate(0,${(1 - smooth(u)) * -14})`}>
              <Pill x={c.x + w / 2} y={150} text={c.t} size={22} mono edge={i === 2 ? YELLOW : i === 1 ? ORANGE : GREEN} color={i === 2 ? YELLOW : INK} />
              {i > 0 && <path d={`M${c.x - 34},150 L${c.x - 12},150 M${c.x - 20},143 L${c.x - 12},150 L${c.x - 20},157`} stroke={DIM} strokeWidth={2.5} fill="none" strokeLinecap="round" />}
            </g>
          );
        })}
      {env > 0.01 && (
        <g opacity={clamp(env * 2)}>
          <Envelope x={lerp(1340, 1000, smooth(env))} y={320 + float} w={230} h={150} />
          <Txt x={lerp(1340, 1000, smooth(env))} y={438} size={30} color={GREEN} weight={700}>
            zap request
          </Txt>
          {relayTag > 0.01 && <Pill x={1000} y={490} text="never goes to a relay" size={22} color={INK} edge={GREEN} opacity={relayTag} />}
        </g>
      )}
    </Camera>
  );
}

/** The inbox that is not an inbox, and the recipe it turns into. */
function Line1Props({ s }: { s: SceneState }) {
  const inbox = s.get(scene.inbox);
  const strike = s.get(scene.strike);
  const recipe = s.get(scene.recipe);
  if (inbox <= 0.01) return null;
  const flip = recipe < 0.5 ? 1 - recipe * 2 : (recipe - 0.5) * 2;
  const x = 520;
  const y = 440;
  const isRecipe = recipe >= 0.5;
  return (
    <g opacity={inbox}>
      {isRecipe ? <RecipeIcon x={x} y={y} s={flip} /> : <InboxIcon x={x} y={y} s={flip} />}
      {!isRecipe && strike > 0.01 && (
        <line x1={x - 60} y1={y + 40} x2={x - 60 + 120 * strike} y2={y + 40 - 86 * strike} stroke={RED} strokeWidth={6} strokeLinecap="round" />
      )}
      <Txt x={x + 80} y={y + 11} size={30} anchor="start" color={isRecipe ? YELLOW : strike > 0.5 ? RED : SLATE_LIT} opacity={1 - bump(recipe)}>
        {isRecipe ? 'a recipe for a web address' : strike > 0.5 ? 'not an inbox' : 'inbox?'}
      </Txt>
    </g>
  );
}

export const vizScene = () => scene;
