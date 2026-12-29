// Zaps, chapter 5: your wallet on a leash. Nostr Wallet Connect (NIP-47) makes the wallet itself a nostr service:
// a pairing string ties a client to a wallet service through a relay, a sealed kind 23194 request asks it to pay,
// a kind 23195 response answers with the preimage and a 4 msat fee, and the whole book closes into one loop.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER, Arc, Band, Bolt, Card, CastDefs, DIM, GREEN, Glow, INK, KeyIcon, MONO, ORANGE, RED, Relay, Row, SLATE, SLATE_LIT,
  SatToken, Tick, TrustMarker, Txt, YELLOW, arcAt, clamp, hash01, lerp, mixHex, monoW, smooth, typed,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
type Pos = { x: number; y: number; k: number; o: number };
const ROW_Y = 345;
const CLIENT_AT: Pos = { x: 200, y: ROW_Y, k: 0.9, o: 1 };
const RELAY_AT: Pos = { x: 640, y: ROW_Y, k: 0.8, o: 1 };
const WALLET_AT: Pos = { x: 1070, y: ROW_Y, k: 0.85, o: 1 };

// line 1: the pairing string, first on one line, then one part per row
const PARTS = [
  { t: 'nostr+walletconnect://', c: SLATE_LIT, label: 'scheme' },
  { t: 'a5f3…9c21', c: YELLOW, label: "the wallet service's public key" },
  { t: '?relay=wss://relay.getalby.com', c: GREEN, label: 'where it listens' },
  { t: '&secret=71c2…e0d4', c: RED, label: 'secret' },
];
const PART_LEN = PARTS.map((p) => Array.from(p.t).length);
const PART_OFF = PART_LEN.map((_, i) => PART_LEN.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL_LEN = PART_LEN.reduce((a, b) => a + b, 0);
const LINE = { x: 70, y: 110, size: 24 };
const ROWS = { x: 80, y: [170, 250, 330, 410], size: 34 };
const UNLIT = '#64748b';
const QR = { x: 1110, y: 430, size: 130 };

// line 3: the instruction card and the envelope
const INSTR = { x: 60, y: 60, w: 480, h: 140 };
const I_KW = 130;
const ENV_START = { x: 300, y: 160 };
const ENV_END = { x: 1040, y: 140 };
const ENV_CTRL = { x: 640, y: 420 };

// line 4
const REQ = { w: 340, h: 110, x: 230, y: 122 };
const RESP = { w: 560, h: 265, x: 340, y: 350 };
const R_KW = 190;
const LIGHTNING = { x: 1150, y: 110 };
const FEE_AT = { x: 800, y: 310, k: 1 };

// line 5: the ring
const RING = { cx: 640, cy: 290, rx: 400, ry: 180 };
const STATIONS = [
  { a: -2.45, label: 'profile address', color: GREEN },
  { a: -0.69, label: 'request bound into the invoice', color: ORANGE },
  { a: 0.69, label: 'wallet service on nostr pays', color: YELLOW },
  { a: 2.45, label: 'public receipt', color: GREEN },
];
const ringAt = (a: number): [number, number] => [RING.cx + Math.cos(a) * RING.rx, RING.cy + Math.sin(a) * RING.ry];

// line 6
const WORDS = [
  { t: 'events', x: 330 },
  { t: 'keys', x: 640 },
  { t: 'invoices', x: 950 },
];
const ARTICLE = { x: 960, y: 225, w: 240, h: 215 };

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
  const pos = (name: string, v: Pos) => tl.channel<Pos>(name, v);
  const show = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const hide = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });
  const moveTo = (c: ChannelRef<Pos>, v: Pos, at: number, dur = 0.9) => tl.tween(c, v, { at, dur, ease: ease.move });

  // the three actors
  const cli = pos('cli', { ...CLIENT_AT, o: 0 });
  const wal = pos('wal', { ...WALLET_AT, k: 1, o: 0 });
  const rel = pos('rel', { ...RELAY_AT, y: -120, o: 0 });
  const cliLabel = ch('cliLabel');
  const walLit = ch('walLit');
  const cliLit = ch('cliLit');
  const relLit = ch('relLit');

  // line 0: a client holding an invoice; which wallet?; a relay slides in; over nostr itself
  const invoice = ch('invoice');
  const invGlow = ch('invGlow');
  const ghost = ch('ghost');
  const ask = ch('ask');
  const join = ch('join');
  const nwc = ch('nwc');
  const overNostr = ch('overNostr');
  moveTo(cli, CLIENT_AT, 0, 0.6);
  show(invoice, 0.2, 0.6);
  const inHand = ch('inHand');
  tl.tween(inHand, 1, { at: voice.on(0, 'Which') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(invGlow, 1, { at: voice.on(0, 'pays') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(invGlow, 0, { at: voice.after(0, 'invoice') + 0.3, dur: 0.6, ease: ease.move });
  show(ghost, voice.on(0, 'wallet') - 0.1, 0.5);
  moveTo(wal, { ...WALLET_AT, k: 1, o: 1 }, voice.on(0, 'Which') - 0.1, 0.7);
  hide(ghost, voice.on(0, 'Which') + 0.2, 0.4);
  show(ask, voice.on(0, 'Which') - 0.05, 0.5, ease.pop);
  show(cliLabel, voice.on(0, 'client') - 0.1, 0.4);
  moveTo(wal, WALLET_AT, voice.on(0, 'client') - 0.1, 0.8);
  hide(ask, voice.on(0, 'nostr wallet connect') - 0.1, 0.4);
  moveTo(rel, RELAY_AT, voice.on(0, 'nostr wallet connect') - 0.15, 0.8);
  show(nwc, voice.on(0, 'nostr wallet connect') - 0.1, 0.5);
  tl.tween(join, 1, { at: voice.on(0, 'over nostr itself') - 0.1, dur: 0.9, ease: ease.draw });
  show(overNostr, voice.on(0, 'over nostr itself') - 0.05, 0.5);
  tl.tween(relLit, 1, { at: voice.on(0, 'over nostr itself') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1: the pairing string
  const l1 = voice.at(1);
  moveTo(cli, { ...CLIENT_AT, x: 120, o: 0 }, l1, 0.6);
  moveTo(rel, { ...RELAY_AT, y: 250, o: 0 }, l1, 0.6);
  moveTo(wal, { x: 1110, y: 230, k: 0.55, o: 1 }, l1, 0.9);
  hide(cliLabel, l1, 0.4);
  hide(invoice, l1, 0.4);
  hide(join, l1, 0.5);
  hide(nwc, l1, 0.5);
  hide(overNostr, l1, 0.5);
  hide(relLit, l1, 0.5);
  const str = ch('str');
  const qr = ch('qr');
  const split = ch('split');
  const parts = [ch('pt0'), ch('pt1'), ch('pt2'), ch('pt3')];
  const secretKey = ch('secretKey');
  const spend = ch('spend');
  const pass = ch('pass');
  const madeUp = ch('madeUp');
  tl.tween(str, 1, { at: voice.on(1, 'one string') - 0.1, dur: 1.0, ease: ease.linear });
  show(madeUp, voice.on(1, 'one string') + 0.3, 0.5);
  tl.tween(qr, 1, { at: voice.on(1, 'usually scanned') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(split, 1, { at: voice.on(1, 'Read it left') - 0.1, dur: 1.1, ease: ease.move });
  const partWords = ['a scheme', "wallet service's", 'relay where', 'and a secret'];
  partWords.forEach((w, i) => show(parts[i], voice.on(1, w) - 0.1, 0.5));
  tl.tween(secretKey, 1, { at: voice.on(1, 'a key') - 0.1, dur: 0.5, ease: ease.pop });
  show(spend, voice.on(1, 'whoever holds') - 0.1, 0.5);
  tl.tween(pass, 1, { at: voice.on(1, 'password') - 0.4, dur: 0.6, ease: ease.pop });

  // line 2: the string becomes a leash; client here, wallet there, a relay passing notes; the info event
  const l2 = voice.at(2);
  const leash = ch('leash');
  const rowsOut = ch('rowsOut');
  tl.tween(leash, 1, { at: l2 - 0.05, dur: 1.4, ease: ease.move });
  tl.tween(rowsOut, 1, { at: l2 - 0.05, dur: 0.85, ease: ease.move });
  hide(qr, l2, 0.5);
  hide(madeUp, l2, 0.5);
  hide(spend, l2, 0.5);
  hide(pass, l2, 0.5);
  hide(secretKey, l2, 0.5);
  moveTo(cli, CLIENT_AT, l2 + 0.3, 0.9);
  moveTo(rel, RELAY_AT, l2 + 0.3, 0.9);
  moveTo(wal, WALLET_AT, l2, 1.0);
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(2, 'previous book') - 0.1, dur: 1.2, ease: ease.move });
  show(cliLabel, voice.on(2, 'client here') - 0.1, 0.4);
  tl.tween(cliLit, 1, { at: voice.on(2, 'client here') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(cliLit, 0, { at: voice.on(2, 'client here') + 0.6, dur: 0.5, ease: ease.move });
  tl.tween(walLit, 1, { at: voice.on(2, 'wallet service there') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(walLit, 0, { at: voice.on(2, 'wallet service there') + 0.8, dur: 0.5, ease: ease.move });
  tl.tween(relLit, 1, { at: voice.on(2, 'relay passing') - 0.1, dur: 0.4, ease: ease.enter });
  const notes = ch('notes');
  tl.tween(notes, 1, { at: voice.on(2, 'passing notes') - 0.1, dur: 3.0, ease: ease.linear });
  const info = ch('info');
  const infoLit = ch('infoLit');
  const infoLabel = ch('infoLabel');
  tl.tween(info, 1, { at: voice.on(2, 'announces') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(infoLit, 1, { at: voice.on(2, 'capabilities event') - 0.1, dur: 0.5, ease: ease.enter });
  show(infoLabel, voice.on(2, 'capabilities event') - 0.1, 0.5);

  // line 3: the instruction, sealed, published as kind 23194
  const l3 = voice.at(3);
  hide(info, l3, 0.5);
  hide(infoLabel, l3, 0.5);
  hide(relLit, l3, 0.5);
  show(invoice, l3 - 0.2, 0.5);
  tl.tween(invGlow, 1, { at: voice.on(3, "chapter three's invoice") - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(invGlow, 0, { at: voice.after(3, "chapter three's invoice") + 0.3, dur: 0.5, ease: ease.move });
  const instr = ch('instr');
  const method = ch('method');
  const params = ch('params');
  const invFly = ch('invFly');
  const lock = ch('lock');
  const scramble = ch('scramble');
  const nip44 = ch('nip44');
  const env = ch('env');
  const digits = ch('digits');
  const ptag = ch('ptag');
  const fly = ch('fly');
  show(instr, voice.on(3, 'tiny instruction') - 0.1, 0.5);
  tl.tween(method, 1, { at: voice.on(3, 'method') - 0.1, dur: 1.4, ease: ease.linear });
  show(params, voice.on(3, 'params') - 0.1, 0.4);
  tl.tween(invFly, 1, { at: voice.on(3, 'params') + 0.3, dur: 1.2, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(3, 'seals') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(scramble, 1, { at: voice.on(3, 'encryption from') - 0.1, dur: 0.6, ease: ease.enter });
  show(nip44, voice.on(3, 'encryption from') - 0.1, 0.5);
  tl.tween(env, 1, { at: voice.on(3, 'publishes') - 0.1, dur: 0.6, ease: ease.move });
  const digitWords = ['two three', 'three one', 'one nine', 'nine four', 'four event'];
  digitWords.forEach((w, i) => tl.set(digits, i + 1, voice.on(3, w) - 0.05));
  show(ptag, voice.on(3, 'addressed') - 0.1, 0.4);
  tl.tween(fly, 1, { at: voice.on(3, 'addressed') + 0.1, dur: 1.5, ease: ease.move });
  hide(nip44, voice.on(3, 'addressed') + 0.1, 0.4);
  tl.tween(relLit, 1, { at: voice.on(3, 'addressed') + 0.6, dur: 0.3, ease: ease.enter });
  tl.tween(relLit, 0, { at: voice.on(3, 'addressed') + 1.1, dur: 0.4, ease: ease.move });

  // line 4: decrypt, pay over lightning, answer with kind 23195; four millisats
  const l4 = voice.at(4);
  moveTo(cli, { ...CLIENT_AT, x: 140, o: 0 }, l4, 0.6);
  moveTo(rel, { ...RELAY_AT, o: 0 }, l4, 0.6);
  moveTo(wal, { x: 1080, y: 330, k: 0.8, o: 1 }, l4, 0.8);
  hide(leash, l4, 0.6);
  hide(cliLabel, l4, 0.4);
  const unlock = ch('unlock');
  const req = pos('req', { x: ENV_END.x, y: ENV_END.y, k: 0.5, o: 0 });
  const light = ch('light');
  const sat = ch('sat');
  const resp = pos('resp', { x: 1080, y: 300, k: 0.2, o: 0 });
  const eArrow = ch('eArrow');
  const rows = [ch('rw0'), ch('rw1'), ch('rw2')];
  const fee = ch('fee');
  const feeMath = ch('feeMath');
  const feePos = tl.channel('feePos', FEE_AT);
  tl.tween(unlock, 1, { at: voice.on(4, 'decrypts') - 0.15, dur: 0.4, ease: ease.pop });
  tl.set(req, { x: ENV_END.x, y: ENV_END.y, k: 0.5, o: 0 }, voice.on(4, 'decrypts') + 0.25);
  moveTo(req, { x: REQ.x, y: REQ.y, k: 1, o: 1 }, voice.on(4, 'decrypts') + 0.25, 1.0);
  show(light, voice.on(4, 'pays over') - 0.05, 0.4);
  tl.tween(sat, 1, { at: voice.on(4, 'pays over') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(walLit, 1, { at: voice.on(4, 'response event') - 0.2, dur: 0.3, ease: ease.enter });
  tl.tween(walLit, 0, { at: voice.on(4, 'response event') + 0.6, dur: 0.5, ease: ease.move });
  moveTo(resp, { x: RESP.x, y: RESP.y, k: 1, o: 1 }, voice.on(4, 'response event') - 0.1, 1.0);
  tl.tween(eArrow, 1, { at: voice.on(4, 'pointing back') - 0.1, dur: 0.9, ease: ease.draw });
  show(rows[0], voice.on(4, 'result type') - 0.1, 0.4);
  show(rows[1], voice.on(4, 'preimage') - 0.1, 0.4);
  show(rows[2], voice.on(4, 'fee it cost') - 0.1, 0.4);
  tl.tween(fee, 1, { at: voice.on(4, 'Four millisats') - 0.1, dur: 0.5, ease: ease.pop });
  show(feeMath, voice.on(4, 'millisats') - 0.1, 0.5);

  // line 5: step back; one loop around the wallet
  const l5 = voice.at(5);
  const out4 = ch('out4', 1);
  hide(out4, l5, 0.6);
  hide(feeMath, l5, 0.5);
  hide(light, l5, 0.5);
  moveTo(wal, { x: RING.cx, y: 268, k: 0.45, o: 1 }, l5, 1.1);
  tl.tween(feePos, { x: RING.cx + 24, y: 368, k: 0.34 }, { at: l5, dur: 1.1, ease: ease.move });
  const ring = ch('ring');
  const st = [ch('st0'), ch('st1'), ch('st2'), ch('st3')];
  const marker = ch('marker');
  tl.tween(ring, 1, { at: l5 + 0.3, dur: 1.6, ease: ease.draw });
  const loopGlow = ch('loopGlow');
  tl.tween(loopGlow, 1, { at: voice.on(5, 'one loop') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(loopGlow, 0, { at: voice.on(5, 'one loop') + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(loopGlow, 1, { at: voice.on(6, 'money') - 0.1, dur: 0.4, ease: ease.enter });
  const stWords = ['discovery', 'request bound', 'payment by', 'public receipt'];
  stWords.forEach((w, i) => show(st[i], voice.on(5, w) - 0.1, 0.5, ease.pop));
  tl.tween(marker, 1, { at: voice.on(5, 'anyone') - 0.1, dur: 1.1, ease: ease.move });

  // line 6: events, keys, invoices; a custodial wallet; who runs it?; next
  const l6 = voice.at(6);
  hide(fee, l6 + 0.2, 0.5);
  hide(ring, voice.on(6, 'events') - 0.4, 0.7);
  st.forEach((c) => hide(c, voice.on(6, 'events') - 0.4, 0.6));
  moveTo(wal, { x: 330, y: 330, k: 0.75, o: 1 }, voice.on(6, 'events') - 0.3, 1.1);
  const words = [ch('w0'), ch('w1'), ch('w2')];
  ['events', 'keys', 'invoices'].forEach((w, i) => show(words[i], voice.on(6, w) - 0.1, 0.5, ease.pop));
  const agree = ch('agree');
  tl.tween(agree, 1, { at: voice.on(6, 'agreeing') - 0.1, dur: 0.8, ease: ease.draw });
  const custodial = ch('custodial');
  const balance = ch('balance');
  const trust = ch('trust');
  const article = ch('article');
  const nextLabel = ch('nextLabel');
  show(custodial, voice.on(6, 'custodial') - 0.1, 0.5);
  show(balance, voice.on(6, 'holds your balance') - 0.1, 0.5);
  tl.tween(trust, 1, { at: voice.on(6, 'check who') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(article, 1, { at: voice.on(6, 'Next') - 0.1, dur: 1.0, ease: ease.move });
  show(nextLabel, voice.on(6, 'long-form') - 0.1, 0.5);

  return {
    tl, cam, life, cli, wal, rel, cliLabel, walLit, cliLit, relLit, invoice, inHand, invGlow, ghost, ask, join, nwc, overNostr,
    str, qr, split, parts, secretKey, spend, pass, madeUp, leash, rowsOut, pulse, notes, info, infoLit, infoLabel,
    instr, method, params, invFly, lock, scramble, nip44, env, digits, ptag, fly,
    unlock, req, light, sat, resp, eArrow, rows, fee, feeMath, feePos, out4, ring, loopGlow, st, marker,
    words, agree, custodial, balance, trust, article, nextLabel,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces drawn only in this chapter
// ---------------------------------------------------------------------------
/** The wallet service: a big wallet with an orange bolt and a green nostr light on its clasp. (x, y) is its centre. */
function WalletBox({ x, y, k, opacity = 1, lit = 0, life = 0, label = true }: { x: number; y: number; k: number; opacity?: number; lit?: number; life?: number; label?: boolean }) {
  if (opacity <= 0.01) return null;
  const blink = 0.45 + 0.55 * (Math.sin(life * 2.3) > -0.2 ? 1 : 0.3);
  return (
    <g opacity={Math.min(1, opacity)}>
      <g transform={`translate(${x},${y}) scale(${k})`}>
        <Glow x={0} y={0} r={240} color={ORANGE} opacity={0.18 + 0.7 * lit} />
        <ellipse cx={10} cy={124} rx={160} ry={14} fill="#000" opacity={0.35} />
        {/* cards peeking out of the top */}
        <g transform="rotate(-7)">
          <rect x={-120} y={-132} width={150} height={60} rx={8} fill="url(#nips-zaps-orange)" stroke={ORANGE} strokeWidth={2.5} />
        </g>
        <g transform="rotate(6)">
          <rect x={-10} y={-136} width={130} height={60} rx={8} fill="url(#nips-zaps-green)" stroke={GREEN} strokeWidth={2.5} />
        </g>
        <rect x={-140} y={-105} width={280} height={210} rx={28} fill="url(#nips-zaps-slate)" stroke={mixHex(SLATE, '#fde68a', lit)} strokeWidth={3} />
        <path d="M-112,-102.5 L112,-102.5" stroke="#e2e8f0" strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />
        <rect x={52} y={-44} width={110} height={88} rx={22} fill="#1b2433" stroke={SLATE} strokeWidth={2.5} />
        <circle cx={100} cy={0} r={22} fill={GREEN} opacity={0.15 * blink} />
        <circle cx={100} cy={0} r={11} fill={GREEN} opacity={blink} />
        <Bolt x={-46} y={0} h={110} color={ORANGE} />
      </g>
      {label && (
        <Txt x={x} y={y + 146 * k} size={28} color={INK} weight={700}>
          wallet service
        </Txt>
      )}
    </g>
  );
}

/** The client: an app window. (x, y) is its centre. */
function ClientBox({ x, y, k, opacity = 1, lit = 0, label = 0 }: { x: number; y: number; k: number; opacity?: number; lit?: number; label?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)}>
      <g transform={`translate(${x},${y}) scale(${k})`}>
        <Glow x={0} y={0} r={190} color={GREEN} opacity={lit} />
        <rect x={-114} y={-71} width={236} height={166} rx={18} fill="#000" opacity={0.35} />
        <rect x={-120} y={-85} width={240} height={170} rx={18} fill="url(#nips-zaps-slate)" stroke={mixHex(SLATE, GREEN, lit)} strokeWidth={3} />
        <line x1={-120} x2={120} y1={-55} y2={-55} stroke={SLATE} strokeOpacity={0.5} strokeWidth={1.5} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={-98 + i * 16} cy={-70} r={4.5} fill={[RED, YELLOW, GREEN][i]} opacity={0.7} />
        ))}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle cx={-90} cy={-26 + i * 38} r={10} fill={GREEN} opacity={0.35} />
            <rect x={-70} y={-31 + i * 38} width={[150, 110, 130][i]} height={10} rx={5} fill={SLATE} opacity={0.35} />
          </g>
        ))}
      </g>
      <Txt x={x} y={y + 121 * k} size={28} color={GREEN} weight={700} opacity={label}>
        client
      </Txt>
    </g>
  );
}

/** Chapter three's invoice, small and orange. (x, y) is its centre. */
function MiniInvoice({ x, y, k = 1, opacity = 1, glow = 0, rot = -6 }: { x: number; y: number; k?: number; opacity?: number; glow?: number; rot?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`}>
      <Glow x={0} y={0} r={120} color={ORANGE} opacity={glow} />
      <Card x={-80} y={-46} w={160} h={92} tone="orange" r={12} glow={glow} />
      <Bolt x={-50} y={0} h={40} color={ORANGE} />
      {k > 0.7 && (
        <>
          <Txt x={-26} y={-6} size={22} anchor="start" color={ORANGE} weight={700} halo={false}>
            invoice
          </Txt>
          <Txt x={-26} y={24} size={22} anchor="start" color={INK} weight={700} halo={false}>
            21 sats
          </Txt>
        </>
      )}
    </g>
  );
}

/** A padlock; open lifts the shackle. (x, y) is the middle of its body. */
function Padlock({ x, y, s = 1, open = 0, color = GREEN, opacity = 1 }: { x: number; y: number; s?: number; open?: number; color?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lift = 12 * clamp(open);
  return (
    <g opacity={Math.min(1, opacity)} transform={`translate(${x},${y}) scale(${s})`}>
      <path d={`M-12,${-8 - lift} L-12,${-20 - lift} A12,12 0 0 1 12,${-20 - lift} L12,${-8 - lift * 0.2}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
      <rect x={-20} y={-10} width={40} height={32} rx={6} fill={color} />
      <circle cx={0} cy={4} r={4.5} fill="#0b1220" />
      <rect x={-1.8} y={4} width={3.6} height={10} rx={1.5} fill="#0b1220" />
    </g>
  );
}

/** A made-up QR code, drawn as one path. */
function QrCode({ x, y, size, opacity = 1 }: { x: number; y: number; size: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const n = 21;
  const m = size / n;
  const finder = (r: number, c: number) => {
    const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
    const ring = (r0: number, c0: number) => {
      const dr = r - r0;
      const dc = c - c0;
      return dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
    };
    if (inBox(0, 0)) return ring(0, 0) ? 1 : 0;
    if (inBox(0, n - 7)) return ring(0, n - 7) ? 1 : 0;
    if (inBox(n - 7, 0)) return ring(n - 7, 0) ? 1 : 0;
    return -1;
  };
  let d = '';
  const l = x - size / 2;
  const t = y - size / 2;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const f = finder(r, c);
      const on = f >= 0 ? f === 1 : hash01(r * 31 + c, 5) > 0.52;
      if (on) d += `M${(l + c * m).toFixed(1)},${(t + r * m).toFixed(1)}h${m.toFixed(1)}v${m.toFixed(1)}h${(-m).toFixed(1)}Z`;
    }
  }
  return (
    <g opacity={Math.min(1, opacity)}>
      <rect x={l - 12} y={t - 12} width={size + 24} height={size + 24} rx={10} fill="#e2e8f0" />
      <path d={d} fill="#0b1220" />
    </g>
  );
}

/** A small lightning network: three orange nodes. */
function Lightning({ x, y, opacity = 1, life = 0 }: { x: number; y: number; opacity?: number; life?: number }) {
  if (opacity <= 0.01) return null;
  const nodes: [number, number][] = [
    [x - 40, y - 26],
    [x + 44, y - 14],
    [x, y + 34],
  ];
  return (
    <g opacity={Math.min(1, opacity)}>
      <Glow x={x} y={y} r={110} color={ORANGE} opacity={0.6} />
      {[
        [0, 1],
        [1, 2],
        [2, 0],
      ].map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke={ORANGE} strokeWidth={3} strokeDasharray="5 6" strokeDashoffset={-life * 14} opacity={0.75} />
      ))}
      {nodes.map(([nx, ny], i) => (
        <g key={i}>
          <circle cx={nx} cy={ny} r={16} fill="#2a1a0c" stroke={ORANGE} strokeWidth={3} />
          <Bolt x={nx} y={ny} h={16} color={ORANGE} />
        </g>
      ))}
    </g>
  );
}

/** a deterministic scramble of a string, the same length, changing with a slow clock */
const SCRAMBLE = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789+/';
const scrambled = (s: string, seed: number, u: number): string =>
  Array.from(s)
    .map((ch, i) => (hash01(i, 13) < u * 1.2 ? SCRAMBLE[Math.floor(hash01(i, seed) * SCRAMBLE.length)] : ch))
    .join('');

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);
  const march = life * 18;
  const float = Math.sin(life * 0.9) * 3;

  const cli = s.get(scene.cli);
  const wal = s.get(scene.wal);
  const rel = s.get(scene.rel);
  const cliLit = g(scene.cliLit);
  const walLit = g(scene.walLit);
  const relLit = g(scene.relLit);

  const invoice = g(scene.invoice);
  const invGlow = g(scene.invGlow);
  const ghost = g(scene.ghost);
  const ask = g(scene.ask);
  const join = g(scene.join);

  const str = g(scene.str);
  const qr = g(scene.qr);
  const split = g(scene.split);
  const parts = scene.parts.map(g);
  const leash = g(scene.leash);
  const pulse = g(scene.pulse);
  const notes = g(scene.notes);
  const info = g(scene.info);
  const infoLit = g(scene.infoLit);

  const instr = g(scene.instr);
  const method = g(scene.method);
  const params = g(scene.params);
  const invFly = g(scene.invFly);
  const lock = g(scene.lock);
  const scramble = g(scene.scramble);
  const env = g(scene.env);
  const digits = Math.round(g(scene.digits));
  const ptag = g(scene.ptag);
  const fly = g(scene.fly);

  const unlock = g(scene.unlock);
  const req = s.get(scene.req);
  const light = g(scene.light);
  const sat = g(scene.sat);
  const resp = s.get(scene.resp);
  const eArrow = g(scene.eArrow);
  const rows = scene.rows.map(g);
  const fee = g(scene.fee);
  const feeMath = g(scene.feeMath);
  const feePos = s.get(scene.feePos);
  const out4 = g(scene.out4);

  const ring = g(scene.ring);
  const st = scene.st.map(g);
  const marker = g(scene.marker);

  const words = scene.words.map(g);
  const agree = g(scene.agree);
  const balance = g(scene.balance);
  const trust = g(scene.trust);
  const article = g(scene.article);

  // the leash runs from the client's right edge to the wallet's left edge, behind the relay
  const lx1 = cli.x + 120 * cli.k;
  const lx2 = wal.x - 140 * wal.k;
  const ly = ROW_Y;
  const leashU = smooth(clamp((leash - 0.25) / 0.75));
  const rowsGone = smooth(g(scene.rowsOut));

  // the envelope's path, client to relay to wallet
  const [ex, ey] = arcAt(ENV_START.x, ENV_START.y, ENV_CTRL.x, ENV_CTRL.y, ENV_END.x, ENV_END.y, smooth(fly));
  const envOp = clamp(env * 2 - 0.6) * (1 - clamp((req.o - 0.02) * 10));
  const cardOp = instr * (1 - smooth(clamp(env * 1.6)));
  const seed = Math.floor(life * 5);

  // the invoice in the client's hand, then flying into the params row
  const handX = cli.x + 92 * cli.k;
  const handY = cli.y + 4 * cli.k;
  const paramsX = INSTR.x + 24 + I_KW + monoW(26, 13);
  const paramsY = INSTR.y + 122 - 9;
  const fu = smooth(invFly);
  const hu = smooth(g(scene.inHand));
  const invX = lerp(lerp(640, handX, hu), paramsX, fu);
  const invY = lerp(lerp(300, handY, hu), paramsY, fu) - Math.sin(fu * Math.PI) * 60;
  const invK = lerp(lerp(2.6, 1, hu), 0.35, fu);
  const invOp = invoice * (hu < 1 ? 1 : cli.o) * (1 - clamp((invFly - 0.7) * 3.4));

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ============ the leash (line 2 onwards) and the green lines of line 0 ============ */}
      {join > 0.01 && (
        <g opacity={Math.min(1, join * 1.5) * Math.min(cli.o, rel.o)}>
          <line x1={cli.x + 120 * cli.k} y1={ly} x2={lerp(cli.x + 120 * cli.k, rel.x - 50, smooth(clamp(join * 2)))} y2={ly} stroke={GREEN} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-march} />
          {join > 0.5 && <line x1={rel.x + 50} y1={ly} x2={lerp(rel.x + 50, wal.x - 140 * wal.k, smooth(clamp(join * 2 - 1)))} y2={ly} stroke={GREEN} strokeWidth={4} strokeDasharray="10 8" strokeDashoffset={-march} />}
        </g>
      )}
      {leashU > 0.01 && (
        <g>
          {PARTS.map((p, i) => {
            const a = PART_OFF[i] / TOTAL_LEN;
            const b = (PART_OFF[i] + PART_LEN[i]) / TOTAL_LEN;
            const segEnd = Math.min(b, leashU);
            if (segEnd <= a) return null;
            return <line key={i} x1={lerp(lx1, lx2, a)} x2={lerp(lx1, lx2, segEnd)} y1={ly} y2={ly} stroke={p.c} strokeWidth={6} strokeLinecap="round" opacity={0.9} />;
          })}
          {pulse > 0.01 && pulse < 0.99 && <circle cx={lerp(lx1, lx2, pulse)} cy={ly} r={9} fill="#fff7cc" opacity={Math.sin(pulse * Math.PI)} />}
          {notes > 0.01 && notes < 0.999 &&
            [0, 1, 2].map((i) => {
              const u = (notes * 2 + i / 3) % 1;
              const fwd = i % 2 === 0;
              const nx = fwd ? lerp(lx1, lx2, u) : lerp(lx2, lx1, u);
              return <rect key={i} x={nx - 14} y={ly - 30} width={28} height={20} rx={4} fill="url(#nips-zaps-green)" stroke={GREEN} strokeWidth={2} opacity={Math.sin(u * Math.PI)} />;
            })}
        </g>
      )}

      {/* ============ the three actors ============ */}
      <Relay x={rel.x} y={rel.y} s={rel.k} lit={relLit} life={life} opacity={rel.o} label="relay" />
      <ClientBox x={cli.x} y={cli.y + float} k={cli.k} opacity={cli.o} lit={cliLit} label={g(scene.cliLabel)} />
      {ghost > 0.01 && <Card x={WALLET_AT.x - 140} y={ROW_Y - 105} w={280} h={210} tone="slate" dashed march={march} opacity={ghost} />}
      <WalletBox x={wal.x} y={wal.y - float} k={wal.k} opacity={wal.o} lit={walLit} life={life} />
      <MiniInvoice x={invX} y={invY + float} k={invK} opacity={invOp} glow={invGlow} rot={lerp(0, -6, hu)} />

      {/* ============ line 0 ============ */}
      {ask > 0.01 && (
        <Txt x={RELAY_AT.x} y={ROW_Y + 30 + Math.sin(life * 3) * 4} size={110} color={SLATE_LIT} weight={800} opacity={ask}>
          ?
        </Txt>
      )}
      <Txt x={640} y={128} size={40} color={GREEN} weight={800} opacity={g(scene.nwc)}>
        NWC = nostr wallet connect
      </Txt>
      <Txt x={640} y={176} size={28} color={INK} weight={600} opacity={g(scene.overNostr)}>
        the wallet talks over nostr
      </Txt>

      {/* ============ line 1: the pairing string ============ */}
      <QrCode x={QR.x} y={QR.y} size={QR.size * lerp(0.6, 1, smooth(qr))} opacity={qr} />
      {qr > 0.01 && (
        <line x1={QR.x} y1={wal.y + 90 * wal.k} x2={QR.x} y2={QR.y - QR.size / 2 - 14} stroke={SLATE} strokeWidth={2.5} strokeDasharray="4 6" strokeDashoffset={-march} opacity={qr * wal.o} />
      )}
      <Txt x={1240} y={66} size={22} anchor="end" color={DIM} weight={500} opacity={g(scene.madeUp)}>
        made-up values
      </Txt>
      {str > 0.01 && rowsGone < 0.99 && (
        <g opacity={1 - rowsGone}>
          {PARTS.map((p, i) => {
            const u = smooth(clamp(split * 1.5 - i * 0.17));
            const size = lerp(LINE.size, ROWS.size, u);
            const x = lerp(LINE.x + monoW(LINE.size, PART_OFF[i]), ROWS.x, u);
            const y = lerp(LINE.y, ROWS.y[i], u) + (ly - ROWS.y[i]) * rowsGone * 0.6;
            const shown = clamp(str * TOTAL_LEN - PART_OFF[i], 0, PART_LEN[i]) / PART_LEN[i];
            if (shown <= 0) return null;
            const lit = parts[i];
            const text = typed(p.t, shown);
            const n = Array.from(text).length;
            const w = monoW(size, PART_LEN[i]);
            return (
              <g key={i}>
                <Band x={x - 10} y={y - size * 0.95} w={w + 20} h={size * 1.35} color={p.c} opacity={i === 3 ? g(scene.secretKey) : lit * (1 - parts[i + 1])} />
                <Txt x={x} y={y} size={size} mono anchor="start" color={mixHex(UNLIT, p.c, lit)} weight={700} fit={monoW(size, n)}>
                  {text}
                </Txt>
                {split > 0.95 && (
                  <Txt x={ROWS.x + w + 24} y={y} size={26} anchor="start" color={p.c} weight={600} opacity={lit}>
                    {p.label}
                  </Txt>
                )}
              </g>
            );
          })}
          <Txt x={ROWS.x + monoW(ROWS.size, PART_LEN[3]) + 112} y={ROWS.y[3]} size={26} anchor="start" color={RED} weight={700} opacity={g(scene.secretKey)}>
            = a key
          </Txt>
          <KeyIcon x={ROWS.x + monoW(ROWS.size, PART_LEN[3]) + 250} y={ROWS.y[3] - 11} s={0.75 * smooth(g(scene.secretKey))} color={RED} opacity={g(scene.secretKey)} />
        </g>
      )}
      {g(scene.spend) > 0.01 && (
        <g opacity={g(scene.spend)}>
          <SatToken x={ROWS.x + 22} y={472 + float} r={18} />
          <Txt x={ROWS.x + 56} y={481} size={26} anchor="start" color={YELLOW} weight={600}>
            whoever holds it can spend
          </Txt>
        </g>
      )}
      {g(scene.pass) > 0.01 && (
        <g opacity={clamp(g(scene.pass))}>
          <Padlock x={560} y={468} s={0.9 * clamp(g(scene.pass))} color={AMBER} />
          <Txt x={596} y={481} size={26} anchor="start" color={AMBER} weight={600}>
            treat it like a password
          </Txt>
        </g>
      )}

      {/* ============ line 2: the info event ============ */}
      {info > 0.01 && (
        (() => {
          const u = smooth(clamp(info / 0.8));
          const cx = lerp(WALLET_AT.x - 60, 640, u);
          const cy = lerp(ROW_Y - 40, 140, u) + float;
          const k = lerp(0.3, 1, u);
          return (
            <g opacity={clamp(info * 3)}>
              <g transform={`translate(${cx},${cy}) scale(${k})`}>
                <Card x={-200} y={-70} w={400} h={140} tone="green" glow={0.3 + infoLit * 0.5} r={16} />
                {k > 0.85 && (
                  <>
                    <Txt x={-176} y={-22} size={36} mono anchor="start" color={GREEN} weight={800} halo={false}>
                      13194
                    </Txt>
                    <Txt x={-36} y={-24} size={26} anchor="start" color={INK} weight={700} halo={false}>
                      info
                    </Txt>
                    <Band x={-184} y={0} w={200} h={40} color={GREEN} opacity={infoLit} />
                    <Txt x={-172} y={30} size={24} mono anchor="start" color={infoLit > 0.5 ? GREEN : INK} weight={700} halo={false}>
                      pay_invoice
                    </Txt>
                    <Txt x={40} y={30} size={22} mono anchor="start" color={DIM} weight={500} halo={false}>
                      get_balance
                    </Txt>
                  </>
                )}
              </g>
            </g>
          );
        })()
      )}
      <Txt x={640} y={455} size={28} color={GREEN} weight={700} opacity={g(scene.infoLabel)}>
        kind 13194 = what this wallet can do
      </Txt>

      {/* ============ line 3: the instruction card, sealed into an envelope ============ */}
      {cardOp > 0.01 && (
        <g opacity={cardOp}>
          <Card x={INSTR.x} y={INSTR.y} w={INSTR.w} h={INSTR.h} tone="slate" r={16} glow={0.2} />
          <Txt x={INSTR.x + 24} y={INSTR.y + 36} size={22} anchor="start" color={DIM} weight={600} opacity={1 - scramble}>
            instruction
          </Txt>
          {method > 0.01 && (
            <Row x={INSTR.x + 24} y={INSTR.y + 80} kw={I_KW} k={scrambled('method', seed, scramble)} v={scrambled(typed('pay_invoice', method * 1.3), seed + 1, scramble)} kColor={scramble > 0.3 ? GREEN : DIM} vColor={scramble > 0.3 ? GREEN : INK} />
          )}
          {params > 0.01 && (
            <Row
              x={INSTR.x + 24}
              y={INSTR.y + 122}
              kw={I_KW}
              k={scrambled('params', seed + 2, scramble)}
              v={<tspan fillOpacity={clamp((invFly - 0.6) * 2.5)}>{scrambled('invoice lnbc210n1p…', seed + 3, scramble)}</tspan>}
              kColor={scramble > 0.3 ? GREEN : DIM}
              vColor={scramble > 0.3 ? GREEN : ORANGE}
              opacity={params}
            />
          )}
        </g>
      )}
      <Txt x={INSTR.x + INSTR.w + 30} y={INSTR.y + 90} size={26} anchor="start" color={GREEN} weight={600} opacity={g(scene.nip44)}>
        encrypted with NIP-44
      </Txt>
      {envOp > 0.01 && (
        <g opacity={envOp}>
          <g transform={`translate(${ex},${ey + float}) scale(${lerp(0.7, 1, smooth(clamp(env * 1.5)))})`}>
            {/* envelope drawn in its own frame */}
            <rect x={-94} y={-48} width={196} height={120} rx={10} fill="#000" opacity={0.35} />
            <rect x={-100} y={-60} width={200} height={120} rx={10} fill="url(#nips-zaps-green)" stroke={GREEN} strokeWidth={3} />
            <path d={`M-92,52 L0,0 L92,52`} stroke={GREEN} strokeWidth={1.5} fill="none" opacity={0.45} />
            <path d={`M-96,-56 L0,${-60 + 66 * (1 - unlock * 0.9)} L96,-56`} stroke={GREEN} strokeWidth={3} fill="none" strokeLinejoin="round" />
          </g>
          {digits > 0 && (
            <Txt x={ex} y={ey - 82} size={32} color={GREEN} weight={800}>
              <tspan fontFamily={MONO}>{`kind ${'23194'.slice(0, digits)}`}</tspan>
              <tspan fill={INK} fillOpacity={digits >= 5 ? 1 : 0}>
                {' = request'}
              </tspan>
            </Txt>
          )}
          {ptag > 0.01 && (
            <g opacity={ptag}>
              <rect x={ex - 92} y={ey + 46 + float} width={184} height={38} rx={19} fill="#1c1805" stroke={YELLOW} strokeWidth={2} />
              <Txt x={ex} y={ey + 73 + float} size={22} mono color={YELLOW} weight={700} halo={false}>
                p a5f3…9c21
              </Txt>
            </g>
          )}
        </g>
      )}

      {(cardOp > 0.01 || envOp > 0.01) && lock > 0.01 && (
        <Padlock
          x={lerp(INSTR.x + INSTR.w - 30, ex, smooth(clamp(env * 1.4)))}
          y={lerp(INSTR.y + 28 - (1 - lock) * 40, ey + 4, smooth(clamp(env * 1.4))) + float}
          s={1.05}
          open={unlock}
          opacity={clamp(lock * 2) * Math.max(cardOp, envOp)}
        />
      )}
      {/* ============ line 4: decrypted request, lightning, the response ============ */}
      {out4 > 0.01 && (
        <g opacity={out4}>
          {req.o > 0.01 && (
            <g opacity={req.o} transform={`translate(${req.x - (REQ.w / 2) * req.k},${req.y - (REQ.h / 2) * req.k + float}) scale(${req.k})`}>
              <Card x={0} y={0} w={REQ.w} h={REQ.h} tone="green" r={14} glow={0.3} />
              {req.k > 0.85 && (
                <>
                  <Txt x={22} y={48} size={36} mono anchor="start" color={GREEN} weight={800} halo={false}>
                    23194
                  </Txt>
                  <Txt x={150} y={46} size={26} anchor="start" color={INK} weight={700} halo={false}>
                    request
                  </Txt>
                  <Txt x={22} y={88} size={24} mono anchor="start" color={INK} weight={600} halo={false}>
                    pay_invoice
                  </Txt>
                  <Padlock x={300} y={60} s={0.75} open={1} />
                </>
              )}
            </g>
          )}
          <Lightning x={LIGHTNING.x} y={LIGHTNING.y} opacity={light} life={life} />
          <Txt x={LIGHTNING.x - 70} y={LIGHTNING.y + 8} size={26} anchor="end" color={ORANGE} weight={700} opacity={light}>
            lightning
          </Txt>
          {light > 0.01 && (
            <Arc x1={1050} y1={232} cx={1060} cy={150} x2={LIGHTNING.x - 6} y2={LIGHTNING.y + 50} u={light} color={ORANGE} width={3} dash="3 8" march={march} head={false} />
          )}
          {sat > 0.01 && sat < 0.99 && (() => {
            const [sx, sy] = arcAt(1050, 232, 1060, 150, LIGHTNING.x - 6, LIGHTNING.y + 50, sat);
            return <SatToken x={sx} y={sy} r={16} opacity={Math.min(1, Math.sin(sat * Math.PI) * 3)} />;
          })()}
          {resp.o > 0.01 && (
            <g opacity={resp.o} transform={`translate(${resp.x - (RESP.w / 2) * resp.k},${resp.y - (RESP.h / 2) * resp.k + float}) scale(${resp.k})`}>
              <Card x={0} y={0} w={RESP.w} h={RESP.h} tone="green" r={18} glow={0.4} />
              {resp.k > 0.85 && (
                <>
                  <Txt x={24} y={60} size={44} mono anchor="start" color={GREEN} weight={800} halo={false}>
                    23195
                  </Txt>
                  <Txt x={190} y={56} size={28} anchor="start" color={INK} weight={700} halo={false}>
                    response
                  </Txt>
                  <Txt x={RESP.w - 22} y={RESP.h - 18} size={20} anchor="end" color={DIM} weight={500} halo={false}>
                    made-up example
                  </Txt>
                  <line x1={20} x2={RESP.w - 20} y1={80} y2={80} stroke={GREEN} strokeOpacity={0.35} strokeWidth={1.5} />
                  <Row x={24} y={116} kw={R_KW} k="e" v={<tspan fillOpacity={clamp(eArrow * 3)}>→ request</tspan>} kColor={eArrow > 0.3 ? GREEN : DIM} vColor={GREEN} />
                  <Row x={24} y={158} kw={R_KW} k="result_type" v={<tspan fillOpacity={rows[0]}>pay_invoice</tspan>} />
                  <Row x={24} y={200} kw={R_KW} k="preimage" v={<tspan fillOpacity={rows[1]}>0f28…77aa</tspan>} vColor={YELLOW} />
                  <Band x={12} y={214} w={300} h={44} color={YELLOW} opacity={fee} />
                  <Row x={24} y={242} kw={R_KW} k="fees_paid" v={<tspan fillOpacity={rows[2]}>4</tspan>} vColor={YELLOW} weight={800} />
                </>
              )}
            </g>
          )}
          {eArrow > 0.01 && (
            <Arc x1={RESP.x - RESP.w / 2 + 24 + R_KW + monoW(26, 9) + 14} y1={RESP.y - RESP.h / 2 + 106 + float} cx={470} cy={200} x2={REQ.x + 60} y2={REQ.y + REQ.h / 2 + 12 + float} u={eArrow} color={GREEN} width={3.5} />
          )}
          <Txt x={FEE_AT.x} y={FEE_AT.y + 48} size={28} color={INK} weight={700} opacity={feeMath}>
            4 ÷ 1000 = 0.004 sat
          </Txt>
          <Txt x={FEE_AT.x} y={FEE_AT.y + 94} size={26} color={DIM} weight={600} opacity={feeMath}>
            payment: 21000 msat
          </Txt>
        </g>
      )}
      {fee > 0.01 && (
        <g opacity={clamp(fee * 1.5)}>
          <Txt x={feePos.x} y={feePos.y} size={88 * feePos.k} color={YELLOW} weight={900}>
            4 msat
          </Txt>
          <Txt x={feePos.x - 70} y={feePos.y} size={30} anchor="end" color={DIM} weight={600} opacity={clamp((0.6 - feePos.k) * 4)}>
            fee
          </Txt>
        </g>
      )}

      {/* ============ line 5: one loop ============ */}
      {ring > 0.01 && (
        <g>
          {(() => {
            const n = 96;
            const pts: string[] = [];
            const a0 = STATIONS[0].a;
            const total = Math.PI * 2 * clamp(ring);
            for (let i = 0; i <= n; i++) {
              const [x, y] = ringAt(a0 + (total * i) / n);
              pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
            }
            const closed = clamp((marker - 0.97) * 30);
            const lg = g(scene.loopGlow);
            return (
              <>
                {lg > 0.01 && <path d={`M${pts.join(' L')}`} fill="none" stroke={YELLOW} strokeWidth={16} opacity={0.18 * lg * ring} />}
                <path d={`M${pts.join(' L')}`} fill="none" stroke={mixHex(SLATE, YELLOW, closed)} strokeWidth={closed > 0.5 ? 4 : 3} strokeDasharray={closed > 0.5 ? undefined : '10 9'} strokeDashoffset={-march} opacity={ring} />
                {/* the lit trail behind the marker */}
                {marker > 0.01 && (
                  <path
                    d={`M${Array.from({ length: 49 }, (_, i) => ringAt(a0 + (Math.PI * 2 * marker * i) / 48).map((v) => v.toFixed(1)).join(',')).join(' L')}`}
                    fill="none"
                    stroke={YELLOW}
                    strokeWidth={5}
                    opacity={0.8 * ring}
                  />
                )}
              </>
            );
          })()}
          {STATIONS.map((stn, i) => {
            const [x, y] = ringAt(stn.a);
            const u = st[i];
            if (u <= 0.01) return null;
            const above = Math.sin(stn.a) < 0;
            return (
              <g key={i} opacity={Math.min(1, u * 1.5)}>
                <Glow x={x} y={y} r={80} color={stn.color} opacity={0.7} />
                <circle cx={x} cy={y} r={30 * smooth(u)} fill="#0d131d" stroke={stn.color} strokeWidth={3.5} />
                {i === 0 && (
                  <Txt x={x} y={y + 11} size={30} color={GREEN} weight={800} halo={false}>
                    @
                  </Txt>
                )}
                {i === 1 && <Bolt x={x} y={y} h={34} color={ORANGE} />}
                {i === 2 && <SatToken x={x} y={y} r={14} />}
                {i === 3 && <Tick x={x} y={y + 1} s={0.9} u={u} color={GREEN} />}
                <Txt x={above ? x : x - 44} y={above ? RING.cy - RING.ry - 12 : y + 9} size={26} anchor={above ? 'middle' : 'end'} color={stn.color} weight={700}>
                  {stn.label}
                </Txt>
                {/* two keys, two jobs: the wallet service's key pays, the endpoint's key signs the receipt */}
                {(i === 2 || i === 3) && (
                  <Txt x={i === 2 ? x + 44 : x - 44} y={i === 2 ? y + 8 : y + 42} size={22} anchor={i === 2 ? 'start' : 'end'} color={DIM} weight={600}>
                    {i === 2 ? 'its key ' : 'signed by '}
                    <tspan fontFamily={MONO} fill={YELLOW} fontWeight={700}>
                      {i === 2 ? 'a5f3…9c21' : '9630…8f31'}
                    </tspan>
                  </Txt>
                )}
              </g>
            );
          })}
          {marker > 0.01 && marker < 0.999 && (() => {
            const [x, y] = ringAt(STATIONS[0].a + marker * Math.PI * 2);
            return (
              <>
                <circle cx={x} cy={y} r={26} fill={YELLOW} opacity={0.22} />
                <circle cx={x} cy={y} r={11} fill={YELLOW} />
              </>
            );
          })()}
        </g>
      )}

      {/* ============ line 6: events, keys, invoices; the custodial wallet; next ============ */}
      {WORDS.map((w, i) => (
        <Txt key={w.t} x={w.x} y={140 - (1 - smooth(words[i])) * 20} size={56} color={YELLOW} weight={800} opacity={words[i]}>
          {w.t}
        </Txt>
      ))}
      {agree > 0.01 && (
        <line x1={WORDS[0].x - 90} x2={lerp(WORDS[0].x - 90, WORDS[2].x + 120, smooth(agree))} y1={168} y2={168} stroke={YELLOW} strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      )}
      <Txt x={520} y={362} size={26} anchor="start" color={INK} weight={600} opacity={g(scene.custodial)}>
        custodial: the service holds it
      </Txt>
      {balance > 0.01 && (
        <g opacity={balance}>
          <Txt x={520} y={282} size={30} mono anchor="start" color={YELLOW} weight={700}>
            balance: 10000 msat
          </Txt>
          <Txt x={520} y={314} size={20} anchor="start" color={DIM} weight={500}>
            made-up balance
          </Txt>
        </g>
      )}
      <TrustMarker x={wal.x - 132} y={wal.y - 124} w={264} h={250} u={trust} march={march} />
      <Txt x={520} y={430} size={30} anchor="start" color={AMBER} weight={800} opacity={clamp(trust * 1.6)}>
        who runs it?
      </Txt>
      {article > 0.01 && (
        <g transform={`translate(${lerp(420, 0, smooth(article))},${float})`} opacity={clamp(article * 2)}>
          <Card x={ARTICLE.x} y={ARTICLE.y} w={ARTICLE.w} h={ARTICLE.h} tone="slate" r={14} glow={0.25} />
          <rect x={ARTICLE.x} y={ARTICLE.y} width={22} height={ARTICLE.h} rx={8} fill={GREEN} opacity={0.75} />
          <rect x={ARTICLE.x + 44} y={ARTICLE.y + 34} width={150} height={16} rx={8} fill={INK} opacity={0.7} />
          <rect x={ARTICLE.x + 44} y={ARTICLE.y + 62} width={110} height={12} rx={6} fill={SLATE} opacity={0.6} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={ARTICLE.x + 44} y={ARTICLE.y + 98 + i * 20} width={[160, 150, 170, 120, 140][i]} height={8} rx={4} fill={SLATE} opacity={0.35} />
          ))}
        </g>
      )}
      <Txt x={ARTICLE.x + ARTICLE.w / 2} y={ARTICLE.y + ARTICLE.h + 46} size={28} color={GREEN} weight={700} opacity={g(scene.nextLabel)}>
        next: long-form
      </Txt>
    </Camera>
  );
}

export const vizScene = () => scene;
