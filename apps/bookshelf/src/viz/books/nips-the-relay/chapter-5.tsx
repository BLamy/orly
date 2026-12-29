// The Relay, chapter 5: Alice's relay list, a kind 10002 event with three r tags. It unfolds into her three doors,
// routes reads to her outboxes and replies to her inbox, folds back into three lines, and ends as one card among
// many, weaving doors into a web with no center.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  CastDefs,
  Card,
  Chip,
  Client,
  Cross,
  DIM,
  Door,
  Glow,
  INKD,
  KeyIcon,
  Label,
  ROSE,
  SKY,
  SKY_LIT,
  SOFT,
  bump,
  clamp01,
  lerp,
  mix,
  mono,
  smooth,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'nips-the-relay-5';
const WRITE = '#2dd4bf'; // outbox: where she writes
const READ = '#a78bfa'; // inbox: where she reads

// ── layout ─────────────────────────────────────────────────────────────────
type Rect = { x: number; y: number; w: number; h: number };
const CARD_SMALL: Rect = { x: 380, y: 170, w: 520, h: 250 };
const CARD_BIG: Rect = { x: 190, y: 110, w: 900, h: 340 };
const CARD_CHIP: Rect = { x: 60, y: 58, w: 300, h: 132 };
const CARD_MID: Rect = { x: 330, y: 130, w: 620, h: 270 };
const TAGS = [
  { url: 'nest.example', m: 'write' },
  { url: 'reef.example', m: 'write' },
  { url: 'inbox.example', m: 'read' },
];
const NET = [
  { x: 800, name: 'nest.example', sign: 'outbox' },
  { x: 970, name: 'reef.example', sign: 'outbox' },
  { x: 1140, name: 'inbox.example', sign: 'inbox' },
];
const NET_B = 390;
const NET_H = 220;
const YOU = { x: 560, y: 300 };
const SHARED = { x: 560, b: 492, h: 100 };
const YOURS = [
  { x: 200, b: 470, h: 150 },
  { x: 340, b: 470, h: 150 },
];

// the web: doors on a jittered grid, cards linking three nearby doors
const wr = mulberry32(65);
const WEB_DOORS = Array.from({ length: 18 }, (_, i) => {
  const c = i % 6;
  const r = Math.floor(i / 6);
  return { x: 150 + c * 196 + (wr() - 0.5) * 60, b: 236 + r * 120 + (wr() - 0.5) * 24 };
});
const WEB_CARDS = Array.from({ length: 15 }, (_, i) => {
  const c = i % 5;
  const r = Math.floor(i / 5);
  const x = 245 + c * 197 + (wr() - 0.5) * 60;
  const y = 196 + r * 120 + (wr() - 0.5) * 30;
  const near = WEB_DOORS.map((d, k) => ({ k, d: Math.hypot(d.x - x, d.b - 40 - y) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map((n) => n.k);
  return { x, y, near };
});
const ALICE_NODE = 7; // the web card Alice's list becomes
// extra relays the list spreads to, outside the stage until the camera pulls back
const SPREAD = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + ((i + 0.5) / 10) * Math.PI * 2;
  return { x: 560 + Math.cos(a) * 470, b: 300 + Math.sin(a) * 170 + 45, got: i % 5 !== 2 && i % 5 !== 4 };
});

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const intro = tl.channel('intro', 0);
  const which = tl.channel('which', 0);
  const dimOut = tl.channel('dimOut', 0);
  const card = tl.channel<Rect>('card', { ...CARD_SMALL });
  const cardIn = tl.channel('cardIn', 0);
  const skel = tl.channel('skel', 0);
  const rows = tl.channel('rows', 0);
  const kindPulse = tl.channel('kindPulse', 0);
  const marks = tl.channel('marks', 0); // 1 write marked, 2 read marked
  const outbox = tl.channel('outbox', 0);
  const inbox = tl.channel('inbox', 0);
  const both = tl.channel('both', 0);
  const unfold = tl.channel('unfold', 0);
  const signs = tl.channel('signs', 0);
  const alice = tl.channel('alice', 0);
  const you = tl.channel('you', 0);
  const rule1 = tl.channel('rule1', 0);
  const reads = tl.channel('reads', 0);
  const flowBack = tl.channel('flowBack', 0);
  const shared = tl.channel('shared', 0);
  const rule1Out = tl.channel('rule1Out', 0);
  const rule2 = tl.channel('rule2', 0);
  const reply = tl.channel('reply', 0);
  const fly = tl.channel('fly', 0);
  const eye = tl.channel('eye', 0);
  const rule2Out = tl.channel('rule2Out', 0);
  const fan = tl.channel('fan', 0);
  const yours = tl.channel('yours', 0);
  const toYours = tl.channel('toYours', 0);
  const toInbox = tl.channel('toInbox', 0);
  const listCard = tl.channel('listCard', 0);
  const pubOut = tl.channel('pubOut', 0);
  const netHide = tl.channel('netHide', 0);
  const spread = tl.channel('spread', 0);
  const l5Out = tl.channel('l5Out', 0);
  const longList = tl.channel('longList', 0);
  const shrink = tl.channel('shrink', 0);
  const twoFour = tl.channel('twoFour', 0);
  const short = tl.channel('short', 0);
  const longOut = tl.channel('longOut', 0);
  const fold = tl.channel('fold', 0);
  const home = tl.channel('home', 0);
  const homeGone = tl.channel('homeGone', 0);
  const indexers = tl.channel('indexers', 0);
  const three = tl.channel('three', 0);
  const l7Out = tl.channel('l7Out', 0);
  const web = tl.channel('web', 0);
  const webSigns = tl.channel('webSigns', 0);
  const webKey = tl.channel('webKey', 0);
  const webVerbs = tl.channel('webVerbs', 0);
  const smart = tl.channel('smart', 0);
  const noCenter = tl.channel('noCenter', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });
  tl.tween(intro, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 330, k: 1.05 }, { at: 0.6, dur: voice.at(1) - 0.6, ease: ease.linear });
  tl.tween(cam, { ...CAMERA_HOME }, { at: voice.at(1), dur: 1.0, ease: ease.move });

  // 0 · which relay? the sixty-fifth proposal, three tags
  tl.tween(which, 1, { at: voice.on(0, 'which relay') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(cardIn, 1, { at: voice.on(0, 'sixty-fifth') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(skel, 1, { at: voice.on(0, 'three tags') - 0.05, dur: 0.6, ease: ease.linear });

  // 1 · Alice's list, kind 10002; each r tag a relay, write or read; outbox, inbox
  tl.tween(which, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(dimOut, 1, { at: voice.at(1), dur: 0.7, ease: ease.move });
  tl.tween(card, { ...CARD_BIG }, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(kindPulse, 1, { at: voice.on(1, 'kind ten'), dur: 1.0, ease: ease.linear });
  tl.tween(rows, 1, { at: voice.on(1, 'r tag') - 0.1, dur: 1.1, ease: ease.linear });
  tl.tween(marks, 1, { at: voice.on(1, 'write') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(marks, 2, { at: voice.on(1, 'read') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(outbox, 1, { at: voice.on(1, 'outbox') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(inbox, 1, { at: voice.on(1, 'inbox') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(both, 1, { at: voice.on(1, 'listens') - 0.3, dur: 0.5, ease: ease.enter });

  // 2 · unfold: two outboxes, one inbox, Alice's name on all three
  const unfoldAt = voice.on(2, 'Unfold');
  tl.tween(both, 0, { at: unfoldAt, dur: 0.4, ease: ease.move });
  tl.tween(unfold, 1, { at: unfoldAt, dur: 1.5, ease: ease.move });
  tl.tween(card, { ...CARD_CHIP }, { at: unfoldAt, dur: 1.5, ease: ease.move });
  tl.tween(signs, 1, { at: voice.on(2, 'two outboxes') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(signs, 2, { at: voice.on(2, 'one inbox') - 0.05, dur: 0.4, ease: ease.linear });
  tl.tween(alice, 1, { at: voice.on(2, "Alice's name") - 0.05, dur: 0.9, ease: ease.linear });

  // 3 · rule one: read Alice where she writes
  tl.tween(you, 1, { at: voice.on(3, 'routing'), dur: 0.6, ease: ease.enter });
  tl.tween(rule1, 1, { at: voice.on(3, 'Rule one') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(reads, 1, { at: voice.on(3, 'go where') - 0.05, dur: 0.8, ease: ease.draw });
  tl.tween(flowBack, 1, { at: voice.on(3, 'fetches'), dur: voice.end(4) - voice.on(3, 'fetches'), ease: ease.linear });
  tl.tween(shared, 1, { at: voice.on(3, 'not from') - 0.5, dur: 0.5, ease: ease.enter });
  tl.tween(shared, 2, { at: voice.on(3, 'some relay'), dur: 0.5, ease: ease.linear });

  // 4 · rule two: reach Alice where she reads
  tl.tween(rule1Out, 1, { at: voice.at(4) - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(rule2, 1, { at: voice.on(4, 'Rule two') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(reply, 1, { at: voice.on(4, 'reply') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(fly, 1, { at: voice.on(4, 'reply') + 0.5, dur: voice.on(4, 'delivered') + 0.3 - voice.on(4, 'reply') - 0.5, ease: ease.move });
  tl.tween(eye, 1, { at: voice.on(4, 'door') - 0.1, dur: 0.6, ease: ease.enter });

  // 5 · fan out: your write relays, her read relay; the list goes to as many as viable
  tl.tween(rule2Out, 1, { at: voice.at(5) + 0.4, dur: 0.5, ease: ease.move });
  tl.tween(fan, 1, { at: voice.on(5, 'fan out') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(yours, 1, { at: voice.on(5, 'fan out') + 0.4, dur: 0.6, ease: ease.enter });
  tl.tween(toYours, 1, { at: voice.on(5, 'your own') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(toInbox, 1, { at: voice.on(5, 'mentioned') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(listCard, 1, { at: voice.on(5, 'relay list event') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(pubOut, 1, { at: voice.on(5, 'relay list event') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(netHide, 1, { at: voice.on(5, 'relay list event') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(spread, 1, { at: voice.on(5, 'travels'), dur: 2.0, ease: ease.linear });

  // 6 · keep the list small: two to four per category; a short, current answer
  const l6 = voice.at(6);
  tl.tween(l5Out, 1, { at: l6 - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(longList, 1, { at: voice.on(6, 'piece'), dur: 1.0, ease: ease.move });
  tl.tween(shrink, 1, { at: voice.on(6, 'small') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(twoFour, 1, { at: voice.on(6, 'two to four') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(short, 1, { at: voice.on(6, 'short') - 0.05, dur: 0.6, ease: ease.enter });

  // 7 · fold back: no home server, no directory; three tags
  const foldAt = voice.on(7, 'Fold');
  tl.tween(longOut, 1, { at: foldAt - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(netHide, 0, { at: foldAt - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(fold, 1, { at: foldAt, dur: 1.4, ease: ease.move });
  tl.tween(card, { ...CARD_MID }, { at: foldAt, dur: 1.4, ease: ease.move });
  tl.tween(home, 1, { at: voice.on(7, 'no home') - 1.0, dur: 0.4, ease: ease.enter });
  tl.tween(homeGone, 1, { at: voice.on(7, 'no home') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(indexers, 1, { at: voice.on(7, 'directory') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(three, 1, { at: voice.on(7, 'Three tags') - 0.05, dur: 1.0, ease: ease.linear });

  // 8 · the web: dumb pipes, signs, a handshake, honest verbs, no center
  const l8 = voice.at(8);
  tl.tween(l7Out, 1, { at: l8, dur: 0.6, ease: ease.move });
  const node = WEB_CARDS[ALICE_NODE];
  tl.tween(card, { x: node.x - 34, y: node.y - 22, w: 68, h: 44 }, { at: l8 + 0.3, dur: 1.4, ease: ease.move });
  tl.tween(web, 1, { at: l8 + 0.4, dur: 2.4, ease: ease.linear });
  tl.tween(webSigns, 1, { at: voice.on(8, 'sign') - 0.05, dur: 0.8, ease: ease.linear });
  tl.tween(webKey, 1, { at: voice.on(8, 'auth') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(webVerbs, 1, { at: voice.on(8, 'honest verbs') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(smart, 1, { at: voice.on(8, 'smart clients') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(noCenter, 1, { at: voice.on(8, 'no center') - 0.05, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, intro, which, dimOut, card, cardIn, skel, rows, kindPulse, marks, outbox, inbox, both, unfold, signs,
    alice, you, rule1, reads, flowBack, shared, rule1Out, rule2, reply, fly, eye, rule2Out, fan, yours, toYours, toInbox,
    listCard, pubOut, netHide, spread, l5Out, longList, shrink, twoFour, short, longOut, fold, home, homeGone, indexers, three, l7Out, web,
    webSigns, webKey, webVerbs, smart, noCenter,
  };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function Eye({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.004) return null;
  return (
    <g opacity={p} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * p})`}>
      <path d="M -24 0 Q 0 -18 24 0 Q 0 18 -24 0 Z" fill="none" stroke={READ} strokeWidth={3} />
      <circle r={7} fill={READ} />
    </g>
  );
}

function Mini({ x, y, color = '#f4f4f5', w = 44, h = 30, op = 1 }: { x: number; y: number; color?: string; w?: number; h?: number; op?: number }) {
  if (op <= 0.004) return null;
  return (
    <g opacity={op}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={5} fill={color} />
      <rect x={x - w / 2 + 6} y={y - h / 2 + 8} width={w * 0.55} height={4} rx={2} fill="#475569" />
      <rect x={x - w / 2 + 6} y={y - h / 2 + 16} width={w * 0.35} height={4} rx={2} fill="#475569" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (c) => s.get(c);
  const t = g(scene.life) * voice.duration;
  const intro = g(scene.intro);
  const which = g(scene.which);
  const C = g(scene.card);
  const cardIn = g(scene.cardIn);
  const skel = g(scene.skel);
  const rowsU = g(scene.rows);
  const kindPulse = g(scene.kindPulse);
  const marks = g(scene.marks);
  const unfold = g(scene.unfold);
  const fold = g(scene.fold);
  const outbox = g(scene.outbox) * (1 - unfold);
  const inbox = g(scene.inbox) * (1 - unfold);
  const both = g(scene.both);
  const signs = g(scene.signs);
  const alice = g(scene.alice);
  const l5Out = g(scene.l5Out);
  const youOp = g(scene.you) * (1 - l5Out);
  const rule1 = g(scene.rule1) * (1 - g(scene.rule1Out));
  const reads = g(scene.reads) * (1 - g(scene.rule1Out));
  const flowBack = g(scene.flowBack);
  const sharedU = g(scene.shared) * (1 - g(scene.rule1Out));
  const rule2 = g(scene.rule2) * (1 - g(scene.rule2Out));
  const reply = g(scene.reply) * (1 - g(scene.rule2Out));
  const fly = g(scene.fly);
  const eye = g(scene.eye) * (1 - l5Out);
  const fan = g(scene.fan);
  const pubOut = g(scene.pubOut);
  const netHide = g(scene.netHide);
  const yours = g(scene.yours) * (1 - pubOut);
  const toYours = g(scene.toYours);
  const toInbox = g(scene.toInbox);
  const listCard = g(scene.listCard) * (1 - l5Out);
  const spread = g(scene.spread) * (1 - l5Out);
  const longOut = g(scene.longOut);
  const longList = g(scene.longList) * (1 - longOut);
  const shrinkU = g(scene.shrink);
  const twoFour = g(scene.twoFour) * (1 - longOut);
  const short = g(scene.short) * (1 - longOut);
  const l7Out = g(scene.l7Out);
  const home = g(scene.home);
  const homeGone = g(scene.homeGone);
  const indexers = g(scene.indexers) * (1 - l7Out);
  const three = g(scene.three);
  const web = g(scene.web);
  const webSigns = g(scene.webSigns);
  const webKey = g(scene.webKey);
  const webVerbs = g(scene.webVerbs);
  const smart = g(scene.smart);
  const noCenter = g(scene.noCenter);

  // the network exists between unfold and fold
  const netU = smooth(unfold) * (1 - smooth(fold));
  const netOp = clamp01(unfold * 3) * (1 - clamp01(fold * 1.6 - 0.6)) * (1 - netHide);

  // card modes: full rows (big), bars (chip), rows again (mid), node (web)
  const cardOp = intro * cardIn * (1 - netHide);
  const isChip = C.w < 420;
  const isNode = C.w < 120;
  const rowSize = Math.min(30, C.w * 0.034);
  const rowY = (i: number) => C.y + C.h * (0.42 + i * 0.19);
  const rowX = C.x + C.w * 0.06;

  // where each tag row is, for doors to unfold from
  const rowAnchor = (i: number) => ({ x: C.x + C.w * 0.5, y: rowY(i) });

  const flow = t * 0.5;

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />

      {/* the dim doors of the question, which become the web at the end */}
      {WEB_DOORS.map((d, i) => {
        const dimOp = intro * (1 - g(scene.dimOut)) * 0.5;
        const wu = clamp01(web * 2.2 - Math.hypot(d.x - 640, d.b - 330) / 420);
        const op = Math.max(dimOp, wu);
        if (op <= 0.004) return null;
        const signed = i % 4 === 0 ? clamp01(webSigns * 3 - i / 8) : 0;
        return (
          <Door
            key={i}
            uid={UID}
            x={d.x}
            bottom={d.b}
            h={84}
            opacity={op}
            dim={wu > 0 ? 0 : 0.5}
            glow={0.18}
            sign={signed > 0.01 ? 'NIP-11' : undefined}
            signOpacity={signed}
            swing={Math.sin(t * 0.9 + i) * 0.04}
          />
        );
      })}
      <Label x={640} y={96} text="Which relay?" size={46} color={SOFT} weight={800} opacity={which} />

      {/* the web: cards linking doors */}
      {web > 0.004 &&
        WEB_CARDS.map((c, i) => {
          const u = clamp01(web * 2.2 - Math.hypot(c.x - 640, c.y - 330) / 420 - 0.2);
          if (u <= 0.004) return null;
          return (
            <g key={i} opacity={u}>
              {c.near.map((k) => {
                const d = WEB_DOORS[k];
                return <line key={k} x1={c.x} y1={c.y} x2={lerp(c.x, d.x, u)} y2={lerp(c.y, d.b - 42, u)} stroke={SKY} strokeWidth={2} opacity={0.55} strokeDasharray="5 5" strokeDashoffset={-flow * 20} />;
              })}
              {i !== ALICE_NODE && <Mini x={c.x} y={c.y} w={68} h={44} />}
            </g>
          );
        })}
      {web > 0.004 && (
        <g>
          {[
            [WEB_CARDS[0].x - 50, WEB_CARDS[0].y + 34],
            [WEB_CARDS[9].x + 52, WEB_CARDS[9].y - 30],
            [WEB_CARDS[11].x - 52, WEB_CARDS[11].y - 30],
          ].map(([x, y], i) => (
            <Client key={i} uid={UID} x={x} y={y} r={9} name="" opacity={clamp01(web * 2 - 0.6 - i * 0.2)} />
          ))}
          <KeyIcon uid={UID} x={WEB_CARDS[0].x - 50} y={WEB_CARDS[0].y + 6} s={0.8} opacity={webKey} glow={0.5} />
          {webVerbs > 0.004 && (
            <g opacity={webVerbs}>
              <Chip x={WEB_CARDS[9].x + 52} y={WEB_CARDS[9].y - 62} text="COUNT" size={20} color={ROSE} padX={10} />
              <g transform={`translate(${WEB_CARDS[11].x - 52},${WEB_CARDS[11].y - 66})`}>
                <circle r={12} fill="none" stroke={SOFT} strokeWidth={4} />
                <line x1={9} y1={9} x2={20} y2={20} stroke={SOFT} strokeWidth={5} strokeLinecap="round" />
              </g>
            </g>
          )}
          <Label x={640} y={88} text="no center" size={50} color="#ffffff" weight={800} opacity={noCenter} />
          <Label x={640} y={540} text="smart clients, dumb pipes" size={32} color={SKY_LIT} weight={700} opacity={smart} />
        </g>
      )}

      {/* the long list and its trimming */}
      {longList > 0.004 && <LongList p={longList} shrink={shrinkU} twoFour={twoFour} short={short} t={t} />}

      {/* you, and the routing */}
      {youOp > 0.004 && (
        <g opacity={youOp}>
          {/* rule 1: reads go to her write relays, notes flow back */}
          {[0, 1].map((i) => {
            const d = NET[i];
            const tx = d.x - 20;
            const ty = NET_B - NET_H * (i === 0 ? 0.62 : 0.36);
            return (
              <g key={i} opacity={reads}>
                <line x1={YOU.x + 20} y1={YOU.y} x2={lerp(YOU.x + 20, tx, reads)} y2={lerp(YOU.y, ty, reads)} stroke={WRITE} strokeWidth={3} />
                {flowBack > 0 &&
                  [0, 1, 2].map((k) => {
                    const u = (((flow * 0.8 + k / 3 + i * 0.17) % 1) + 1) % 1;
                    return <Mini key={k} x={lerp(tx, YOU.x + 30, u)} y={lerp(ty, YOU.y, u)} w={30} h={20} op={bump(u) * clamp01(flowBack * 20)} />;
                  })}
              </g>
            );
          })}
          <Client uid={UID} x={YOU.x} y={YOU.y + Math.sin(t * 1.3) * 2} name="you" />
        </g>
      )}
      {/* Alice's three doors */}
      {netOp > 0.004 &&
        NET.map((n, i) => {
          const a = rowAnchor(i);
          const u = smooth(clamp01(netU * 1.25 - i * 0.12));
          const k = lerp(0.3, 1, u);
          const x = lerp(a.x, n.x, u);
          const b = lerp(a.y + 30, NET_B, u);
          const isWrite = i < 2;
          const col = isWrite ? WRITE : READ;
          const signU = clamp01(signs - (isWrite ? 0 : 1));
          return (
            <g key={i} opacity={netOp}>
              <Door uid={UID} x={x} bottom={b} h={NET_H * k} swing={Math.sin(t + i) * 0.03} glow={0.35 + 0.4 * signU * (0.5 + 0.5 * Math.sin(t * 2 + i))} open={i === 2 ? 0.18 * bump(fly) : 0.08} />
              <Label x={x} y={b + 34} text={n.name} size={22} color={col === WRITE ? '#99f6e4' : '#ddd6fe'} weight={600} opacity={clamp01(u * 2 - 1)} />
              <Label x={x} y={b - NET_H * k - 36} text="Alice" size={26} color={SOFT} weight={800} opacity={clamp01(alice * 3 - i)} />
            </g>
          );
        })}
      {netOp > 0.004 &&
        [
          { x0: 718, x1: 1046, text: 'outbox', col: WRITE, on: clamp01(signs) },
          { x0: 1058, x1: 1226, text: 'inbox', col: READ, on: clamp01(signs - 1) },
        ].map((gr, i) => (
          <g key={i} opacity={netOp * gr.on * clamp01(netU * 2 - 1)}>
            <rect x={gr.x0} y={NET_B - NET_H - 14} width={gr.x1 - gr.x0} height={NET_H + 70} rx={16} fill="none" stroke={gr.col} strokeWidth={3} />
            <Label x={(gr.x0 + gr.x1) / 2} y={NET_B + 92} text={gr.text} size={30} color={gr.col} weight={800} />
          </g>
        ))}
      <Eye x={NET[2].x + 60} y={NET_B - NET_H - 44} p={eye * (1 - netHide)} />

      {sharedU > 0.004 && (
        <g opacity={clamp01(sharedU)}>
          <Door uid={UID} x={SHARED.x} bottom={SHARED.b} h={SHARED.h} dim={0.6} glow={0.15} />
          <Label x={SHARED.x - 46} y={SHARED.b - 40} text="not the relay you both share" size={24} color={DIM} anchor="end" weight={600} />
          <Cross x={SHARED.x} y={SHARED.b - SHARED.h / 2} s={24} p={clamp01(sharedU - 1)} width={6} />
        </g>
      )}
      <Label x={400} y={92} text="Rule 1: read Alice → her write relays" size={30} color={WRITE} anchor="start" weight={700} opacity={rule1} />
      <Label x={400} y={92} text="Rule 2: reach Alice → her read relay" size={30} color={READ} anchor="start" weight={700} opacity={rule2} />

      {/* rule 2: a reply that mentions Alice flies to her inbox */}
      {reply > 0.004 && (
        <g opacity={reply}>
          {(() => {
            const u = smooth(fly);
            const x0 = YOU.x + 40;
            const y0 = YOU.y - 70;
            const x1 = NET[2].x;
            const y1 = NET_B - NET_H * 0.5;
            const x = lerp(x0, x1, u);
            const y = lerp(y0, y1, u) - Math.sin(Math.PI * u) * 120;
            const k = lerp(1, 0.75, u);
            return (
              <g transform={`translate(${x},${y}) scale(${k})`}>
                <Card uid={UID} x={-100} y={-48} w={200} h={96} />
                <text x={-82} y={-10} fontFamily={ui} fontWeight={700} fontSize={26} fill={INKD}>
                  reply
                </text>
                <text x={-82} y={28} fontFamily={mono} fontWeight={800} fontSize={26} fill="#6d28d9">
                  @Alice
                </text>
              </g>
            );
          })()}
          <Label x={YOU.x + 40} y={YOU.y - 130} text="your reply mentions Alice" size={24} color={SOFT} weight={600} opacity={1 - clamp01(fly * 3)} />
        </g>
      )}

      {/* publishing fans out */}
      {g(scene.fan) > 0.004 && pubOut < 1 && (
        <g opacity={1 - pubOut}>
          {YOURS.map((d, i) => (
            <g key={i} opacity={yours}>
              <rect x={d.x - d.h / 4 - 16} y={d.b - d.h - 16} width={d.h / 2 + 32} height={d.h + 22} rx={12} fill="none" stroke={SKY} strokeWidth={2.5} />
              <Door uid={UID} x={d.x} bottom={d.b} h={d.h} glow={0.25} />
            </g>
          ))}
          <Label x={270} y={YOURS[0].b - YOURS[0].h - 34} text="your write relays" size={24} color={SKY_LIT} weight={700} opacity={yours} />
          <Mini x={YOU.x + 34} y={YOU.y - 40} w={56} h={38} op={fan} />
          {YOURS.map((d, i) => (
            <Mini key={i} x={lerp(YOU.x + 34, d.x, smooth(toYours))} y={lerp(YOU.y - 40, d.b - d.h * 0.45, smooth(toYours)) - bump(toYours) * 50} w={44} h={30} op={clamp01(toYours * 4)} />
          ))}
          <Mini x={lerp(YOU.x + 34, NET[2].x, smooth(toInbox))} y={lerp(YOU.y - 40, NET_B - NET_H * 0.45, smooth(toInbox)) - bump(toInbox) * 110} w={44} h={30} op={clamp01(toInbox * 4)} />
          <Label x={400} y={92} text="+ each mentioned person's read relay" size={28} color={READ} anchor="start" weight={700} opacity={clamp01(toInbox * 2 - 1)} />
        </g>
      )}
      {/* your relay list spreads to as many relays as viable */}
      {listCard > 0.004 && (
        <g>
          {SPREAD.map((d, i) => {
            const u = clamp01(spread * 1.6 - i * 0.06);
            const land = d.got ? clamp01(spread * 2.4 - 0.4 - i * 0.12) : 0;
            return (
              <g key={i} opacity={clamp01(u * 3) * (1 - l5Out)}>
                <Door uid={UID} x={d.x} bottom={d.b} h={100} glow={d.got ? 0.2 + 0.5 * clamp01(spread * 2.4 - 0.8 - i * 0.12) : 0.15} dim={d.got ? 0 : 0.45} swing={Math.sin(t * 1.1 + i) * 0.04} />
                {land > 0.004 && (
                  <rect
                    x={lerp(YOU.x - 22, d.x - 22, smooth(land))}
                    y={lerp(YOU.y - 78, d.b - 70, smooth(land))}
                    width={44}
                    height={30}
                    rx={5}
                    fill="#e0f2fe"
                    stroke={SKY}
                    strokeWidth={2}
                  />
                )}
              </g>
            );
          })}
          <g opacity={listCard} transform={`translate(${YOU.x - 60},${YOU.y - 92})`}>
            <rect x={0} y={0} width={120} height={56} rx={8} fill="#e0f2fe" stroke={SKY} strokeWidth={2.5} />
            <text x={60} y={36} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={22} fill="#075985">
              10002
            </text>
          </g>
          <Label x={YOU.x} y={392} text="your list → as many relays as viable" size={30} color={SKY_LIT} weight={700} opacity={clamp01(spread * 3)} />
        </g>
      )}

      {/* no home server; indexers help */}
      {home > 0.004 && homeGone < 1 && (
        <g>
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const r = 70 + (i % 5) * 8;
            const bx = 165 + Math.cos(a) * 80 * (i % 2 ? 1 : 0.6);
            const by = 270 + Math.sin(a) * 56;
            const x = lerp(bx, bx + Math.cos(a) * r, homeGone);
            const y = lerp(by, by + Math.sin(a) * r - homeGone * 40, homeGone);
            return <circle key={i} cx={x} cy={y} r={3} fill={DIM} opacity={home * (1 - homeGone) * (homeGone > 0 ? 1 : 0)} />;
          })}
          <g opacity={home * (1 - clamp01(homeGone * 1.8))}>
            <rect x={75} y={210} width={180} height={120} rx={12} fill="none" stroke={DIM} strokeWidth={3} strokeDasharray="9 7" />
            <Label x={165} y={280} text="home server" size={26} color={DIM} weight={700} />
          </g>
        </g>
      )}
      <Label x={165} y={280} text="no home server" size={28} color={SOFT} weight={700} opacity={clamp01(homeGone * 2 - 0.8) * (1 - l7Out)} />
      {indexers > 0.004 && (
        <g opacity={indexers}>
          <Label x={1110} y={256} text="indexers help," size={26} color={SOFT} weight={700} />
          <Label x={1110} y={290} text="none required" size={26} color={SOFT} weight={700} />
        </g>
      )}

      {/* Alice's card */}
      {cardOp > 0.004 && (
        <g opacity={cardOp} transform={`translate(0,${(1 - smooth(cardIn)) * 40})`}>
          {!isNode && <Glow uid={UID} x={C.x + C.w / 2} y={C.y + C.h / 2} r={C.w * 0.7} tone="white" opacity={0.45} />}
          <Card uid={UID} x={C.x} y={C.y} w={C.w} h={C.h} shadow={!isNode}>
            {isNode ? (
              <g>
                <rect x={C.x + 8} y={C.y + 10} width={C.w * 0.5} height={4} rx={2} fill={WRITE} />
                <rect x={C.x + 8} y={C.y + 18} width={C.w * 0.5} height={4} rx={2} fill={WRITE} />
                <rect x={C.x + 8} y={C.y + 26} width={C.w * 0.5} height={4} rx={2} fill={READ} />
              </g>
            ) : isChip ? (
              <g>
                <text x={C.x + 18} y={C.y + 40} fontFamily={ui} fontWeight={800} fontSize={24} fill={INKD}>
                  Alice
                  <tspan dx={10} fontFamily={mono} fontWeight={700} fill="#475569">
                    10002
                  </tspan>
                </text>
                {TAGS.map((tg, i) => (
                  <rect key={i} x={C.x + 18} y={C.y + 60 + i * 20} width={C.w * 0.62} height={10} rx={5} fill={tg.m === 'write' ? WRITE : READ} />
                ))}
              </g>
            ) : (
              <g>
                <text x={C.x + C.w * 0.06} y={C.y + C.h * 0.2} fontFamily={mono} fontWeight={800} fontSize={Math.min(36, C.w * 0.055)} fill={INKD}>
                  kind
                  <tspan dx={12} fill={mix('#1c2130', '#be123c', bump(kindPulse))}>
                    10002
                  </tspan>
                </text>
                {TAGS.map((tg, i) => {
                  const sk = clamp01(skel * 3 - i);
                  const ru = clamp01(rowsU * 3 - i);
                  const markOn = tg.m === 'write' ? clamp01(marks) : clamp01(marks - 1);
                  const col = tg.m === 'write' ? WRITE : READ;
                  const fullW = 34 * rowSize * 0.6;
                  const glowRow = three > 0 ? bump(clamp01(three * 3 - i)) : 0;
                  return (
                    <g key={i} opacity={sk * (1 - clamp01(netU * 3 - i * 0.3))}>
                      <rect x={rowX - 12} y={rowY(i) - rowSize * 1.05} width={fullW + 24} height={rowSize * 1.5} rx={rowSize * 0.5} fill={col} opacity={0.12 * markOn + 0.25 * glowRow} />
                      {ru < 0.5 && <rect x={rowX} y={rowY(i) - rowSize * 0.6} width={fullW * 0.9} height={rowSize * 0.5} rx={4} fill="#94a3b8" opacity={0.6 * (1 - ru * 2)} />}
                      <text x={rowX} y={rowY(i)} fontFamily={mono} fontWeight={700} fontSize={rowSize} fill={INKD} opacity={clamp01(ru * 2 - 0.4)}>
                        {'["r", "wss://'}
                        {tg.url}
                        {'", '}
                        <tspan fill={markOn > 0.5 ? mix(col, '#000000', 0.35) : INKD} fontWeight={800}>
                          {`"${tg.m}"`}
                        </tspan>
                        {']'}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </Card>
          {!isChip && !isNode && (
            <g>
              <Chip x={C.x + C.w - 90} y={C.y} text="NIP-65" color={ROSE} size={24} filled opacity={cardIn} />
              <text x={C.x + C.w - 24} y={C.y + C.h * 0.2} textAnchor="end" fontFamily={ui} fontStyle="italic" fontWeight={500} fontSize={22} fill="#64748b" opacity={clamp01((C.w - 560) / 200)}>
                Alice&apos;s list, an example
              </text>
            </g>
          )}
          {/* outbox / inbox brackets on the big card */}
          {!isChip && !isNode && (
            <g>
              <g opacity={outbox}>
                <path d={`M ${C.x + C.w - 150} ${rowY(0) - 24} h 14 v ${rowY(1) - rowY(0) + 10} h -14`} fill="none" stroke={WRITE} strokeWidth={3} />
                <Label x={C.x + C.w - 128} y={(rowY(0) + rowY(1)) / 2 - 2} text="outbox" size={28} color={WRITE} anchor="start" weight={800} halo={false} />
              </g>
              <Label x={C.x + C.w - 128} y={rowY(2) - 4} text="inbox" size={28} color={READ} anchor="start" weight={800} halo={false} opacity={inbox} />
              <Label x={C.x + C.w / 2} y={C.y + C.h + 40} text="no marker = both" size={24} color={DIM} weight={600} opacity={both} />
            </g>
          )}
        </g>
      )}
    </Camera>
  );
}

function LongList({ p, shrink, twoFour, short, t }: { p: number; shrink: number; twoFour: number; short: number; t: number }) {
  const X = 70;
  const Y = 64;
  const W = 560;
  const rowsAll = Array.from({ length: 10 }, (_, i) => ({ m: i < 5 ? 'write' : 'read', i: i < 5 ? i : i - 5 }));
  const H = lerp(420, 400, shrink);
  return (
    <g opacity={p} transform={`translate(${(1 - smooth(p)) * -40},0)`}>
      <Card uid={UID} x={X} y={Y} w={W} h={H} />
      <text x={X + 24} y={Y + 40} fontFamily={ui} fontWeight={800} fontSize={24} fill={INKD}>
        a long list
        <tspan dx={10} fontStyle="italic" fontWeight={500} fill="#64748b" fontSize={20}>
          made-up
        </tspan>
      </text>
      {rowsAll.map((r, k) => {
        const keep = r.i < 2;
        const gone = keep ? 0 : smooth(clamp01(shrink * 1.6 - (4 - r.i) * 0.15));
        // long: one row every 33px; short: groups with room for up to four
        const longY = Y + 78 + k * 32;
        const groupTop = r.m === 'write' ? Y + 96 : Y + 262;
        const shortY = groupTop + r.i * 34;
        const y = lerp(longY, shortY, smooth(shrink));
        const col = r.m === 'write' ? WRITE : READ;
        return (
          <g key={k} opacity={1 - gone}>
            <text x={X + 30} y={y} fontFamily={mono} fontWeight={700} fontSize={22} fill={INKD}>
              {`["r", "r${k + 1}.example", `}
              <tspan fontWeight={800} fill={mix(col, '#000000', 0.35)}>{`"${r.m}"]`}</tspan>
            </text>
          </g>
        );
      })}
      {/* the short list: groups with two to four slots */}
      {[0, 1].map((gi) => {
        const top = gi === 0 ? Y + 96 : Y + 262;
        const col = gi === 0 ? WRITE : READ;
        return (
          <g key={gi} opacity={twoFour}>
            {[2, 3].map((j) => (
              <rect key={j} x={X + 24} y={top + j * 34 - 20} width={420} height={26} rx={6} fill="none" stroke={col} strokeWidth={1.8} strokeDasharray="6 6" strokeDashoffset={-t * 8} />
            ))}
            <rect x={X + 10} y={top - 26} width={5} height={4 * 34} rx={2} fill={col} opacity={0.7 + 0.3 * Math.sin(t * 2 + gi)} />
            <text x={X + W - 24} y={top + 30} textAnchor="end" fontFamily={ui} fontWeight={800} fontSize={24} fill={mix(col, '#000000', 0.35)}>
              {gi === 0 ? 'outbox' : 'inbox'}
            </text>
            <text x={X + W - 24} y={top + 60} textAnchor="end" fontFamily={ui} fontWeight={700} fontSize={22} fill="#475569">
              2–4
            </text>
          </g>
        );
      })}
      <Label x={X + W + 40} y={Y + 200} text="2–4 relays" size={34} color={SOFT} anchor="start" weight={800} opacity={twoFour} />
      <Label x={X + W + 40} y={Y + 240} text="per category" size={30} color={SOFT} anchor="start" weight={700} opacity={twoFour} />
      <Label x={X + W + 40} y={Y + 320} text="a short, current answer" size={30} color={SKY_LIT} anchor="start" weight={700} opacity={short} />
    </g>
  );
}
export const vizScene = () => scene;
