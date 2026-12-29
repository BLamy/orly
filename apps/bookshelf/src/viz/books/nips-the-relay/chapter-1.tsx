// The Relay, chapter 1: a rose door is asked the other way, hands out its information document, and the document
// splits into identity, a menu of NIPs and house rules before shrinking back into the sign on the door.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-1.voice.json';
import {
  CastDefs,
  Card,
  Chip,
  Client,
  DIM,
  Door,
  ExampleTag,
  Glow,
  INKD,
  Label,
  NO,
  ROSE,
  ROSE_LIT,
  SKY,
  SKY_LIT,
  SOFT,
  Stamp,
  bump,
  clamp01,
  doorWidth,
  lerp,
  mix,
  mono,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'nips-the-relay-1';

// ── layout ─────────────────────────────────────────────────────────────────
type DoorPos = { x: number; h: number; b: number };
const DOOR_A: DoorPos = { x: 640, h: 370, b: 565 }; // alone in the middle
const DOOR_B: DoorPos = { x: 320, h: 340, b: 545 }; // docked left, beside its document
const DOOR_C: DoorPos = { x: 520, h: 400, b: 555 }; // back in front, with its sign
const DOOR_D: DoorPos = { x: 640, h: 400, b: 555 }; // the last frame
const SHEET = { x: 495, y: 64, w: 725, h: 480 };
const ROW_X = SHEET.x + 34;
const isIdRow = (i: number) => i <= 2;
const ROW_Y0 = 190;
const ROW_DY = 47;
const ROW_SIZE = 25;
const CH = ROW_SIZE * 0.6; // mono advance

const ROWS: { key: string; value: string }[] = [
  { key: '"name"', value: '"nest"' },
  { key: '"description"', value: '"a public nostr relay"' },
  { key: '"pubkey"', value: '"9f2b6d0e…c8f2b"' },
  { key: '"supported_nips"', value: '[1,9,11,40,42,45,50,65]' },
  { key: '"software"', value: '"git.example/nestrelay"' },
  { key: '"version"', value: '"1.4.2"' },
  { key: '"limitation"', value: '{ … }' },
];
const NIPS = [1, 9, 11, 40, 42, 45, 50, 65];
// at "table of contents" the chips re-sort into the chapters that cover them
const SLOT = [0, 6, 1, 5, 2, 3, 4, 7]; // NIPS[i] goes to slot SLOT[i]
const SLOT_GROUP = [0, 1, 2, 3, 3, 4, 4, 5];
const GROUP_LABEL = ['base', 'ch 1', 'ch 2', 'ch 3', 'ch 4', 'ch 5'];
// where each number sits in the inline array text, in characters
const NIP_COL: number[] = (() => {
  const v = ROWS[3].value;
  const out: number[] = [];
  let from = 0;
  for (const n of NIPS) {
    const at = v.indexOf(String(n), from);
    out.push(at + String(n).length / 2);
    from = at + String(n).length;
  }
  return out;
})();
const CHIP_W = 68;
const CHIP_GAP = 12;
const CHIP_Y = 300;
const NUM_X = SHEET.x + 236;
const GAUGE_X = SHEET.x + 455;
const chipX = (i: number) => SHEET.x + SHEET.w / 2 + (i - 3.5) * (CHIP_W + CHIP_GAP);
const TOC_X: number[] = (() => {
  const xs: number[] = [];
  let x = 0;
  for (let k = 0; k < 8; k++) {
    if (k > 0) x += SLOT_GROUP[k] === SLOT_GROUP[k - 1] ? 6 : 24;
    xs.push(x + CHIP_W / 2);
    x += CHIP_W;
  }
  const mid = SHEET.x + SHEET.w / 2 - x / 2;
  return xs.map((v) => v + mid);
})();
const groupX = (gi: number) => {
  const xs = TOC_X.filter((_, k) => SLOT_GROUP[k] === gi);
  return (xs[0] + xs[xs.length - 1]) / 2;
};

// the far doors of the last line
const FAR = [
  { x: 150, b: 400, h: 150 },
  { x: 290, b: 360, h: 120 },
  { x: 1000, b: 380, h: 140 },
  { x: 1130, b: 410, h: 170 },
  { x: 880, b: 330, h: 100 },
  { x: 420, b: 320, h: 90 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const door = tl.channel<DoorPos>('door', { ...DOOR_A });
  const doorIn = tl.channel('doorIn', 0);
  const addr = tl.channel('addr', 0);
  const addrOut = tl.channel('addrOut', 0);
  const clientTag = tl.channel('clientTag', 1);
  const client = tl.channel('client', { x: -40, y: 420 });
  const knock = tl.channel('knock', 0);
  const narrowOpen = tl.channel('narrowOpen', 0);
  const pin = tl.channel('pin', 0);
  const badge = tl.channel('badge', 0);
  const flip = tl.channel('flip', 0);
  const header = tl.channel('header', 0);
  const headerOut = tl.channel('headerOut', 0);
  const sheet = tl.channel('sheet', 0);
  const title = tl.channel('title', 0);
  const keys = tl.channel('keys', 0);
  const plug = tl.channel('plug', 0);
  const idFocus = tl.channel('idFocus', 0);
  const idVals = tl.channel('idVals', 0);
  const dm = tl.channel('dm', 0);
  const noReply = tl.channel('noReply', 0);
  const others = tl.channel('others', 0);
  const nips = tl.channel('nips', 0);
  const toc = tl.channel('toc', 0);
  const sort = tl.channel('sort', 0);
  const lim = tl.channel('lim', 0);
  const g20 = tl.channel('g20', 0);
  const g5k = tl.channel('g5k', 0);
  const g131 = tl.channel('g131', 0);
  const auth = tl.channel('auth', 0);
  const pay = tl.channel('pay', 0);
  const stamp = tl.channel('stamp', 0);
  const shrink = tl.channel('shrink', 0);
  const contract = tl.channel('contract', 0);
  const strike = tl.channel('strike', 0);
  const contractOut = tl.channel('contractOut', 0);
  const gaze = tl.channel('gaze', 0);
  const ajar = tl.channel('ajar', 0);
  const bubbles = tl.channel('bubbles', 0);
  const far = tl.channel('far', 0);
  const which = tl.channel('which', 0);

  tl.tween(life, 1, { at: 0, dur: D, ease: ease.linear });

  // 0 · a websocket address; the client knocks a different way
  tl.tween(doorIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(addr, 1, { at: voice.on(0, 'websocket') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(client, { x: 330, y: 420 }, { at: voice.on(0, 'careful client'), dur: 0.8, ease: ease.move });
  tl.tween(knock, 1, { at: voice.on(0, 'knocks'), dur: 1.0, ease: ease.linear });
  tl.tween(narrowOpen, 0.75, { at: voice.on(0, 'different way'), dur: 0.9, ease: ease.move });
  tl.tween(pin, 1, { at: voice.on(0, 'introduce'), dur: 0.8, ease: ease.move });

  // 1 · NIP-11: same address, plain web, one header; a document comes back
  tl.tween(badge, 1, { at: voice.on(1, 'eleventh'), dur: 0.5, ease: ease.pop });
  tl.tween(flip, 1, { at: voice.on(1, 'plain web'), dur: 0.6, ease: ease.move });
  tl.tween(header, 1, { at: voice.on(1, 'extra header'), dur: 0.9, ease: ease.move });
  const answers = voice.on(1, 'answers');
  tl.tween(door, { ...DOOR_B }, { at: answers - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(client, { x: 100, y: 400 }, { at: answers - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(sheet, 1, { at: answers, dur: 1.3, ease: ease.move });
  tl.tween(narrowOpen, 0.2, { at: answers + 0.6, dur: 0.8, ease: ease.move });
  tl.tween(headerOut, 1, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.move });

  // 2 · the relay information document
  tl.tween(title, 1, { at: voice.on(2, 'relay information'), dur: 0.7, ease: ease.enter });
  tl.tween(keys, 1, { at: voice.on(2, 'describing'), dur: 1.4, ease: ease.move });
  tl.tween(plug, 1, { at: voice.on(2, 'before you commit') - 0.05, dur: 0.6, ease: ease.enter });

  // 3 · identity: name, description, admin key; DM it, no reply promised
  tl.tween(addrOut, 1, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(clientTag, 0, { at: voice.at(3), dur: 0.6, ease: ease.move });
  tl.tween(clientTag, 1, { at: voice.at(6), dur: 0.6, ease: ease.move });
  tl.tween(plug, 0, { at: voice.at(3) + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(idFocus, 1, { at: voice.on(3, 'identity'), dur: 0.6, ease: ease.move });
  tl.tween(idVals, 1, { at: voice.on(3, 'name'), dur: 0.4, ease: ease.enter });
  tl.tween(idVals, 2, { at: voice.on(3, 'description'), dur: 0.4, ease: ease.enter });
  tl.tween(idVals, 3, { at: voice.on(3, 'administrator'), dur: 0.6, ease: ease.enter });
  tl.tween(dm, 1, { at: voice.on(3, 'message'), dur: 0.5, ease: ease.pop });
  tl.tween(noReply, 1, { at: voice.on(3, "needn't") - 0.05, dur: 0.5, ease: ease.enter });

  // 4 · supported_nips becomes a menu, and the menu is this book
  tl.tween(idFocus, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(dm, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(noReply, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  tl.tween(others, 1, { at: voice.on(4, 'menu'), dur: 0.6, ease: ease.move });
  tl.tween(nips, 1, { at: voice.on(4, 'menu'), dur: 1.1, ease: ease.move });
  tl.tween(sort, 1, { at: voice.on(4, 'table of contents') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(toc, 1, { at: voice.on(4, 'table of contents') + 0.3, dur: 1.0, ease: ease.linear });

  // 5 · limitation: house rules
  const limAt = voice.on(5, 'limitation');
  tl.tween(nips, 0, { at: limAt, dur: 0.8, ease: ease.move });
  tl.tween(toc, 0, { at: limAt, dur: 0.4, ease: ease.move });
  tl.tween(lim, 1, { at: limAt + 0.3, dur: 1.0, ease: ease.move });
  tl.tween(g20, 1, { at: voice.on(5, 'twenty'), dur: 1.1, ease: ease.linear });
  tl.tween(g5k, 1, { at: voice.on(5, 'five thousand'), dur: 0.9, ease: ease.linear });
  tl.tween(g131, 1, { at: voice.on(5, 'hundred thirty'), dur: 1.0, ease: ease.move });
  tl.tween(auth, 1, { at: voice.on(5, 'authentication'), dur: 0.5, ease: ease.pop });
  tl.tween(pay, 1, { at: voice.on(5, 'payment'), dur: 0.5, ease: ease.pop });

  // 6 · self-reported; it shrinks into the sign; not a contract
  const back = voice.at(6);
  tl.tween(lim, 0, { at: back, dur: 0.8, ease: ease.move });
  tl.tween(others, 0, { at: back + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(stamp, 1, { at: voice.on(6, 'self-reported') - 0.05, dur: 0.45, ease: ease.enter });
  const signAt = voice.on(6, 'sign');
  tl.tween(shrink, 1, { at: signAt - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(door, { ...DOOR_C }, { at: signAt - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(client, { x: 210, y: 420 }, { at: signAt - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(contract, 1, { at: voice.on(6, 'not a contract') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(6, 'not a contract') + 0.2, dur: 0.45, ease: ease.draw });

  // 7 · read the sign; the door opens a crack; which relay?
  const readAt = voice.on(7, 'read the sign');
  tl.tween(gaze, 1, { at: readAt, dur: 0.6, ease: ease.draw });
  tl.tween(contractOut, 1, { at: voice.on(7, 'before'), dur: 0.6, ease: ease.move });
  tl.tween(door, { ...DOOR_D }, { at: voice.on(7, 'walk in') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(client, { x: 330, y: 420 }, { at: voice.on(7, 'walk in') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(ajar, 1, { at: voice.on(7, 'walk in'), dur: 1.4, ease: ease.move });
  tl.tween(bubbles, 1, { at: voice.on(7, 'conversation'), dur: 1.0, ease: ease.enter });
  tl.tween(bubbles, 2, { at: voice.on(7, 'conversations'), dur: 0.8, ease: ease.enter });
  tl.tween(far, 1, { at: voice.on(7, 'the document'), dur: 1.2, ease: ease.enter });
  tl.tween(cam, { x: 640, y: 340, k: 0.94 }, { at: voice.on(7, 'the document'), dur: 1.6, ease: ease.move });
  tl.tween(which, 1, { at: voice.on(7, 'which'), dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, door, doorIn, addr, addrOut, clientTag, client, knock, narrowOpen, pin, badge, flip, header, headerOut, sheet, title, keys,
    plug, idFocus, idVals, dm, noReply, others, nips, toc, sort, lim, g20, g5k, g131, auth, pay, stamp, shrink, contract,
    strike, contractOut, gaze, ajar, bubbles, far, which,
  };
}
const scene = buildScene();

// ── pieces ─────────────────────────────────────────────────────────────────
function signRect(d: DoorPos) {
  const w = doorWidth(d.h);
  const top = d.b - d.h;
  return { x: d.x - w * 0.31, y: top + d.h * 0.06, w: w * 0.62, h: w * 0.3 };
}

function Envelope({ x, y, p }: { x: number; y: number; p: number }) {
  if (p <= 0.004) return null;
  const k = 0.6 + 0.4 * p;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={clamp01(p * 1.5)}>
      <rect x={-24} y={-16} width={48} height={32} rx={4} fill="#0e1a24" stroke={SKY} strokeWidth={2.5} />
      <polyline points="-24,-16 0,4 24,-16" fill="none" stroke={SKY} strokeWidth={2.5} />
    </g>
  );
}

function Toggle({ x, y, label, p }: { x: number; y: number; label: string; p: number }) {
  if (p <= 0.004) return null;
  return (
    <g opacity={clamp01(p * 1.4)} transform={`translate(${x},${y}) scale(${0.7 + 0.3 * p})`}>
      <Label x={0} y={9} text={label} size={28} color={SOFT} anchor="end" />
      <rect x={14} y={-17} width={62} height={34} rx={17} fill="#1d2433" stroke="#64748b" strokeWidth={2} />
      <circle cx={31} cy={0} r={12} fill="#cbd5e1" />
      <Label x={88} y={10} text="no" size={28} color={SOFT} anchor="start" weight={700} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const g: SceneState['get'] = (c) => s.get(c);
  const life = g(scene.life);
  const t = life * voice.duration;
  const d = g(scene.door);
  const doorIn = g(scene.doorIn);
  const w = doorWidth(d.h);
  const top = d.b - d.h;
  const cl = g(scene.client);
  const knock = g(scene.knock);
  const narrowOpen = g(scene.narrowOpen);
  const pin = g(scene.pin);
  const badge = g(scene.badge);
  const flip = g(scene.flip);
  const header = g(scene.header) * (1 - g(scene.headerOut));
  const sheetU = g(scene.sheet);
  const title = g(scene.title);
  const keys = g(scene.keys);
  const plug = g(scene.plug);
  const idFocus = g(scene.idFocus);
  const idVals = g(scene.idVals);
  const dm = g(scene.dm);
  const noReply = g(scene.noReply);
  const others = g(scene.others);
  const nips = g(scene.nips);
  const toc = g(scene.toc);
  const sortU = g(scene.sort);
  const lim = g(scene.lim);
  const shrink = g(scene.shrink);
  const stampU = g(scene.stamp);
  const contract = g(scene.contract) * (1 - g(scene.contractOut));
  const strike = g(scene.strike);
  const gaze = g(scene.gaze);
  const ajar = g(scene.ajar);
  const bubbles = g(scene.bubbles);
  const far = g(scene.far);
  const which = g(scene.which);

  const sway = Math.sin(t * 1.3) * 0.035 + (knock > 0 && knock < 1 ? Math.sin(knock * 30) * 0.05 * (1 - knock) : 0);
  const breathe = 0.55 + 0.12 * Math.sin(t * 0.9);

  // the pinned card → the sheet → the sign
  const narrowX = d.x + w / 2 - w * 0.15;
  const pinFrom = { x: narrowX - 20, y: top + d.h * 0.45, w: 40, h: 54 };
  const pinTo = { x: d.x - w * 0.36, y: top + d.h * 0.3, w: 64, h: 84 };
  const pinned = {
    x: lerp(pinFrom.x, pinTo.x, pin),
    y: lerp(pinFrom.y, pinTo.y, pin),
    w: lerp(pinFrom.w, pinTo.w, pin),
    h: lerp(pinFrom.h, pinTo.h, pin),
  };
  const sr = signRect(d);
  const sheetUs = smooth(sheetU);
  const rect = {
    x: lerp(lerp(pinned.x, SHEET.x, sheetUs), sr.x, shrink),
    y: lerp(lerp(pinned.y, SHEET.y, sheetUs), sr.y, shrink),
    w: lerp(lerp(pinned.w, SHEET.w, sheetUs), sr.w, shrink),
    h: lerp(lerp(pinned.h, SHEET.h, sheetUs), sr.h, shrink),
  };
  const sheetShown = pin > 0.001 && shrink < 0.999;
  const content = clamp01(sheetU * 2 - 1) * (1 - clamp01(shrink * 2.5));
  const signShown = badge > 0;

  // address over the door
  const addrSize = d.h * 0.084;
  const host = 'nest.example';
  const hostW = host.length * addrSize * 0.6;
  const addrY = top - d.h * 0.25;
  const prefixOld = 'wss://';
  const prefixNew = 'https://';
  const flipSq = Math.abs(Math.cos(Math.PI * flip));
  const prefix = flip < 0.5 ? prefixOld : prefixNew;
  const totalW = (prefixNew.length * flip + prefixOld.length * (1 - flip)) * addrSize * 0.6 + hostW;
  const hostX = d.x - totalW / 2 + (totalW - hostW);
  const addrOp = g(scene.addr) * (1 - g(scene.addrOut));

  // the header strip: it leaves the client and settles under the address
  const hU = smooth(g(scene.header));
  const hx = lerp(cl.x + 40, d.x, hU);
  const hy = lerp(cl.y - 30, top - d.h * 0.105, hU);
  const hSize = d.h * 0.058;
  const hText = 'Accept: application/nostr+json';

  // row visibility
  const rowOp = (i: number) => {
    const isId = i <= 2;
    const focusDim = isId ? 1 : 1 - 0.35 * idFocus;
    return content * focusDim * (1 - others);
  };

  // limitation gauges
  const g20 = g(scene.g20);
  const g5k = g(scene.g5k);
  const g131 = g(scene.g131);
  const authU = g(scene.auth);
  const payU = g(scene.pay);
  const limOp = clamp01(lim * 1.6 - 0.5) * content;

  const farOp = far;
  const flowPhase = t * 0.35;

  return (
    <Camera {...g(scene.cam)}>
      <CastDefs uid={UID} />
      {/* far doors, the question over them */}
      {farOp > 0.004 &&
        FAR.map((f, i) => (
          <Door key={i} uid={UID} x={f.x} bottom={f.b} h={f.h * lerp(0.8, 1, farOp)} opacity={stag(farOp, i, FAR.length, 2) * 0.5} dim={0.55} glow={0.3} />
        ))}
      <Label x={640} y={90} text="Which relay?" size={44} color={SOFT} weight={700} opacity={which} />

      {/* the relay */}
      <g opacity={doorIn} transform={`translate(${d.x},${d.b}) scale(${lerp(0.92, 1, doorIn)}) translate(${-d.x},${-d.b})`}>
        <Door
          uid={UID}
          x={d.x}
          bottom={d.b}
          h={d.h}
          narrow={0.3}
          narrowOpen={narrowOpen}
          open={ajar * 0.55}
          glow={breathe + bump(knock) * 0.3}
          sign={signShown ? 'NIP-11' : undefined}
          signOpacity={badge}
          swing={sway}
        />
      </g>
      {/* knocks: three rings on the main leaf */}
      {knock > 0 &&
        knock < 1 &&
        [0, 1, 2].map((k) => {
          const u = clamp01((knock - k * 0.25) / 0.45);
          if (u <= 0 || u >= 1) return null;
          return <circle key={k} cx={d.x - w * 0.2} cy={top + d.h * 0.5} r={8 + u * 46} fill="none" stroke="#fff1f2" strokeWidth={4} opacity={(1 - u) * 0.95} />;
        })}

      {/* conversations waiting behind the door */}
      {bubbles > 0.004 &&
        [0, 1, 2, 3, 4].map((i) => {
          const u = clamp01(bubbles * 2.5 - i * 0.45);
          if (u <= 0) return null;
          const bx = d.x + w * 0.1 + (i % 2 ? 14 : -14) + Math.sin(t * 0.8 + i) * 4;
          const by = top + d.h * (0.3 + 0.12 * i) + Math.cos(t * 0.7 + i * 2) * 4;
          const c = i % 2 === 0 ? SKY : ROSE;
          return (
            <g key={i} opacity={u * 0.95}>
              <rect x={bx - 22} y={by - 14} width={44} height={28} rx={12} fill={mix(c, '#ffffff', 0.55)} />
              <polygon points={`${bx - 8},${by + 13} ${bx - 14},${by + 24} ${bx + 2},${by + 13}`} fill={mix(c, '#ffffff', 0.55)} />
              {[-9, 0, 9].map((dx) => (
                <circle key={dx} cx={bx + dx} cy={by} r={2.6} fill={mix(c, '#000000', 0.5)} />
              ))}
            </g>
          );
        })}

      {/* the address over the door */}
      {addrOp > 0.004 && (
        <g opacity={addrOp}>
          <text
            x={hostX}
            y={addrY}
            textAnchor="end"
            fontFamily={mono}
            fontSize={addrSize}
            fontWeight={700}
            fill={flip < 0.5 ? ROSE_LIT : SKY_LIT}
            transform={`translate(0,${addrY}) scale(1,${Math.max(0.02, flipSq)}) translate(0,${-addrY})`}
            stroke="#070a10"
            strokeWidth={5}
            paintOrder="stroke"
          >
            {prefix}
          </text>
          <text x={hostX} y={addrY} fontFamily={mono} fontSize={addrSize} fontWeight={700} fill={SOFT} stroke="#070a10" strokeWidth={5} paintOrder="stroke">
            {host}
          </text>
          <ExampleTag x={d.x} y={addrY - addrSize * 1.15} text="an example relay" opacity={1 - sheetUs} />
        </g>
      )}

      {/* NIP-11 is named on the sign; say so the first time */}
      <Label x={d.x + w / 2 + 34} y={top + d.h * 0.06 + w * 0.2} text="the eleventh proposal" size={24} color={ROSE_LIT} anchor="start" weight={500} opacity={badge * (1 - clamp01((t - voice.on(1, 'relay description')) / 0.5))} />

      {/* the header strip */}
      {header > 0.004 && (
        <g opacity={header}>
          <rect
            x={hx - (hText.length * hSize * 0.6) / 2 - 14}
            y={hy - hSize * 0.95}
            width={hText.length * hSize * 0.6 + 28}
            height={hSize * 1.5}
            rx={hSize * 0.4}
            fill="#0d1b26"
            stroke={SKY}
            strokeWidth={2}
          />
          <text x={hx} y={hy} textAnchor="middle" fontFamily={mono} fontSize={hSize} fill={SKY_LIT}>
            {hText}
          </text>
        </g>
      )}

      {/* client and the wire it asks along */}
      {cl.x > -30 && (
        <g>
          <line x1={cl.x + 18} y1={cl.y} x2={d.x - w / 2 - d.h * 0.05} y2={cl.y} stroke={SKY} strokeWidth={2} opacity={0.35 * (1 - plug)} strokeDasharray="6 8" strokeDashoffset={-flowPhase * 40} />
          {/* not plugged in yet */}
          {plug > 0.004 && (
            <g opacity={plug}>
              <line x1={cl.x + 18} y1={cl.y} x2={cl.x + 52} y2={cl.y} stroke={SKY} strokeWidth={4} />
              <rect x={cl.x + 52} y={cl.y - 9} width={16} height={18} rx={3} fill={SKY} />
              <line x1={cl.x + 68} y1={cl.y - 5} x2={cl.x + 76} y2={cl.y - 5} stroke={SKY} strokeWidth={3} />
              <line x1={cl.x + 68} y1={cl.y + 5} x2={cl.x + 76} y2={cl.y + 5} stroke={SKY} strokeWidth={3} />
              <Label x={cl.x} y={cl.y + 82} text="not yet" size={22} color={SKY_LIT} weight={500} />
              <Label x={cl.x} y={cl.y + 108} text="connected" size={22} color={SKY_LIT} weight={500} />
            </g>
          )}
          <Client uid={UID} x={cl.x} y={cl.y + Math.sin(t * 1.1) * 3} pulse={bump(knock)} nameOpacity={g(scene.clientTag)} />
        </g>
      )}

      {/* the gaze: the client reads the sign */}
      {gaze > 0.004 && (
        <line
          x1={cl.x + 20}
          y1={cl.y - 12}
          x2={lerp(cl.x + 20, sr.x + sr.w * 0.1, gaze)}
          y2={lerp(cl.y - 12, sr.y + sr.h * 0.5, gaze)}
          stroke={SKY}
          strokeWidth={2.5}
          strokeDasharray="3 7"
          opacity={0.9}
        />
      )}

      {/* the card / the information document */}
      {sheetShown && (
        <g>
          {sheetUs > 0.02 && <Glow uid={UID} x={rect.x + rect.w / 2} y={rect.y + rect.h / 2} r={rect.w * 0.75} opacity={0.35 * sheetUs * (1 - shrink)} />}
          <Card uid={UID} x={rect.x} y={rect.y} w={rect.w} h={rect.h} tone={sheetUs > 0.5 ? 'rose' : 'paper'} opacity={1 - clamp01((shrink - 0.85) * 7)}>
            {sheetUs < 0.5 &&
              [0, 1, 2, 3].map((k) => (
                <rect key={k} x={rect.x + rect.w * 0.15} y={rect.y + rect.h * (0.2 + k * 0.17)} width={rect.w * (k === 3 ? 0.4 : 0.7)} height={rect.h * 0.06} rx={2} fill="#9ca3af" opacity={0.6} />
              ))}
          </Card>
        </g>
      )}
      {content > 0.004 && (
        <g opacity={content}>
          <Label x={SHEET.x + 34} y={124} text="Relay Information Document" size={34} color={ROSE_LIT} anchor="start" weight={700} opacity={title} />
          <ExampleTag x={SHEET.x + SHEET.w - 30} y={124} anchor="end" opacity={title} />
          <line x1={SHEET.x + 30} y1={146} x2={SHEET.x + SHEET.w - 30} y2={146} stroke={ROSE} strokeWidth={1.5} opacity={0.45 * title} />
          {ROWS.map((r, i) => {
            const op = rowOp(i);
            if (op <= 0.004) return null;
            const y = ROW_Y0 + i * ROW_DY + (i > 2 ? 42 * smooth(idFocus) : 0);
            const k = clamp01(keys * (ROWS.length + 2) - i);
            const keyW = (r.key.length + 2) * CH;
            const kk = isIdRow(i) ? k : k * (1 - idFocus);
            const isId = i <= 2;
            const valShown = isId ? clamp01(idVals - i) : 0;
            const valW = r.value.length * CH;
            const hl = isId ? idFocus * (valShown > 0 ? 1 : 0.4) : 0;
            return (
              <g key={i} opacity={op}>
                {hl > 0.01 && <rect x={ROW_X - 14} y={y - 30} width={keyW + valW * valShown + 28} height={42} rx={8} fill={ROSE} opacity={0.1 * hl} />}
                {/* the key: a bar until it resolves into words */}
                <rect x={ROW_X} y={y - 16} width={keyW - CH * 2} height={14} rx={4} fill={ROSE} opacity={0.35 * (1 - kk)} />
                <text x={ROW_X} y={y} fontFamily={mono} fontSize={ROW_SIZE} fill={ROSE_LIT} opacity={kk} fontWeight={600}>
                  {r.key}:
                </text>
                {/* the value */}
                {i !== 3 && <rect x={ROW_X + keyW} y={y - 15} width={valW} height={12} rx={4} fill="#e2e8f0" opacity={0.16 * (1 - valShown)} />}
                {valShown > 0.004 && (
                  <text x={ROW_X + keyW} y={y} fontFamily={mono} fontSize={ROW_SIZE} fill={SOFT} opacity={valShown}>
                    {r.value}
                  </text>
                )}
                {/* the array keeps its numbers until they lift out */}
                {i === 3 && k > 0.5 && (
                  <text x={ROW_X + keyW} y={y} fontFamily={mono} fontSize={ROW_SIZE} fill={SOFT} opacity={(k - 0.5) * 2 * (1 - smooth(nips * 4)) * (1 - idFocus)}>
                    {r.value}
                  </text>
                )}
              </g>
            );
          })}
          {/* identity, named once */}
          <Label x={SHEET.x + SHEET.w - 30} y={ROW_Y0 + ROW_DY * 0.55} text="identity" size={30} color={ROSE} anchor="end" weight={700} opacity={idFocus} />
          <Envelope x={ROW_X + (ROWS[2].key.length + 2 + ROWS[2].value.length) * CH + 46} y={ROW_Y0 + 2 * ROW_DY - 8} p={dm} />
          <Label x={ROW_X + (ROWS[2].key.length + 2 + ROWS[2].value.length) * CH + 80} y={ROW_Y0 + 2 * ROW_DY} text="DM" size={26} color={SKY_LIT} anchor="start" weight={700} opacity={dm} />
          <Label x={SHEET.x + SHEET.w - 30} y={ROW_Y0 + 3 * ROW_DY + 2} text="no reply promised" size={26} color={SKY_LIT} anchor="end" weight={500} opacity={noReply * idFocus} />

          {/* supported_nips → a menu of chips */}
          {nips > 0.004 && (
            <g>
              <Label
                x={lerp(ROW_X, SHEET.x + SHEET.w / 2, smooth(nips))}
                y={lerp(ROW_Y0 + 3 * ROW_DY, 222, smooth(nips))}
                text={'supported_nips'}
                size={lerp(ROW_SIZE, 32, smooth(nips))}
                family={mono}
                color={ROSE_LIT}
                anchor={nips > 0.5 ? 'middle' : 'start'}
                opacity={(nips > 0.5 ? (nips - 0.5) * 2 : 0) * (1 - clamp01(sortU * 2))}
              />
              <Label x={SHEET.x + SHEET.w / 2} y={222} text="the chapters of this book" size={32} color={ROSE_LIT} opacity={clamp01(sortU * 2 - 1) * nips} />
              {NIPS.map((n, i) => {
                const u = smooth(clamp01(nips * 1.4 - i * 0.05));
                const fromX = ROW_X + (ROWS[3].key.length + 2 + NIP_COL[i]) * CH;
                const fromY = ROW_Y0 + 3 * ROW_DY - 8;
                const x = lerp(fromX, lerp(chipX(i), TOC_X[SLOT[i]], smooth(sortU)), u);
                const y = lerp(fromY, CHIP_Y, u);
                const cw = lerp(26, CHIP_W, u);
                const chh = lerp(26, 70, u);
                const isBase = i === 0;
                const c = isBase ? '#94a3b8' : ROSE;
                return (
                  <g key={n}>
                    <rect x={x - cw / 2} y={y - chh / 2} width={cw} height={chh} rx={12 * u} fill={mix(c, '#12060a', 0.75)} stroke={c} strokeWidth={2.5} opacity={u} />
                    <text x={x} y={y + lerp(8, 14, u)} textAnchor="middle" fontFamily={mono} fontWeight={700} fontSize={lerp(ROW_SIZE, 38, u)} fill={isBase ? SOFT : ROSE_LIT}>
                      {n}
                    </text>
                  </g>
                );
              })}
              {GROUP_LABEL.map((lab, gi) =>
                gi === 0 ? null : (
                  <Label key={lab} x={groupX(gi)} y={CHIP_Y + 78} text={lab} size={28} color={SOFT} weight={700} opacity={clamp01(toc * 7 - gi) * nips} />
                ),
              )}
              <text x={groupX(0)} y={CHIP_Y + 78} textAnchor="middle" fontFamily={ui} fontSize={24} fontWeight={500} fill={DIM} opacity={clamp01(toc * 7) * nips}>
                base
                <tspan x={groupX(0)} dy={28}>
                  protocol
                </tspan>
              </text>
            </g>
          )}

          {/* limitation → house rules */}
          {limOp > 0.004 && (
            <g opacity={limOp}>
              <Label x={SHEET.x + 34} y={200} text={'"limitation": house rules'} size={30} family={mono} color={ROSE_LIT} anchor="start" />
              {/* 20 subscription slots */}
              <g opacity={clamp01(g20 * 4)}>
                <Label x={NUM_X} y={264} text={`≤ ${Math.max(1, Math.round(g20 * 20))}`} size={60} color={SOFT} anchor="end" weight={800} />
                <Label x={NUM_X + 22} y={256} text="subscriptions" size={26} color={SOFT} anchor="start" weight={500} />
                {Array.from({ length: 20 }, (_, i) => {
                  const on = clamp01(g20 * 20 - i);
                  return <rect key={i} x={GAUGE_X + i * 12} y={230} width={8} height={34} rx={2.5} fill={on > 0.5 ? ROSE : '#2a1a22'} stroke={ROSE} strokeWidth={1} opacity={0.3 + 0.7 * on} />;
                })}
              </g>
              {/* limit clamped at 5000: a bar meets a ceiling */}
              <g opacity={clamp01(g5k * 4)}>
                <Label x={NUM_X} y={338} text="5000" size={60} color={SOFT} anchor="end" weight={800} />
                <Label x={NUM_X + 22} y={330} text="limit clamped" size={26} color={SOFT} anchor="start" weight={500} />
                {(() => {
                  const wall = GAUGE_X + 236;
                  const want = lerp(0, 330, g5k);
                  const reach = Math.min(want, wall - GAUGE_X);
                  const over = want - (wall - GAUGE_X);
                  return (
                    <g>
                      <rect x={GAUGE_X} y={306} width={reach} height={26} rx={5} fill={ROSE} opacity={0.85} />
                      <line x1={wall + 3} y1={294} x2={wall + 3} y2={344} stroke={SOFT} strokeWidth={5} strokeLinecap="round" />
                      {over > 0 && <rect x={wall - 8} y={304 - 4 * bump(over / 94)} width={8} height={30} fill="#fff1f2" opacity={0.8} />}
                    </g>
                  );
                })()}
              </g>
              {/* 131 KB a message */}
              <g opacity={clamp01(g131 * 4)}>
                <Label x={NUM_X} y={412} text="131 KB" size={56} color={SOFT} anchor="end" weight={800} />
                <Label x={NUM_X + 22} y={396} text="per message" size={24} color={SOFT} anchor="start" weight={500} />
                <Label x={NUM_X + 22} y={424} text="131072 bytes" size={22} color={DIM} anchor="start" weight={500} family={mono} />
                <rect x={GAUGE_X} y={382} width={236} height={26} rx={5} fill="none" stroke="#64748b" strokeWidth={2} />
                <rect x={GAUGE_X} y={382} width={236 * g131} height={26} rx={5} fill={ROSE} opacity={0.85} />
                <line x1={GAUGE_X + 239} y1={372} x2={GAUGE_X + 239} y2={418} stroke={SOFT} strokeWidth={5} strokeLinecap="round" />
              </g>
            </g>
          )}
        </g>
      )}
      {/* the two booleans sit below the sheet's last row, inside it */}
      {limOp > 0.004 && (
        <g opacity={limOp}>
          <Toggle x={SHEET.x + 190} y={484} label="auth" p={authU} />
          <Toggle x={SHEET.x + 520} y={484} label="payment" p={payU} />
        </g>
      )}

      {/* self-reported: across the document, then over the sign */}
      {stampU > 0.004 && (
        <Stamp
          x={lerp(SHEET.x + SHEET.w - 190, sr.x + sr.w / 2 + 6, smooth(shrink))}
          y={lerp(SHEET.y + SHEET.h - 44, sr.y + sr.h + 34, smooth(shrink))}
          text="self-reported"
          p={stampU}
          size={lerp(44, 30, smooth(shrink))}
          color={SOFT}
          rot={-9}
          opacity={1 - g(scene.contractOut)}
        />
      )}

      {/* not a contract */}
      {contract > 0.004 && (
        <g opacity={contract} transform={`translate(${lerp(30, 0, contract)},0)`}>
          <Card uid={UID} x={850} y={200} w={220} h={250}>
            <text x={960} y={250} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={32} fill={INKD}>
              contract
            </text>
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={880} y={280 + k * 28} width={k === 3 ? 90 : 160} height={8} rx={3} fill="#9ca3af" />
            ))}
            <path d="M 890 420 q 20 -18 40 0 t 40 0" fill="none" stroke={INKD} strokeWidth={2} />
          </Card>
          {strike > 0 && (
            <line x1={835} y1={440} x2={lerp(835, 1085, strike)} y2={lerp(440, 210, strike)} stroke={NO} strokeWidth={8} strokeLinecap="round" />
          )}
          <Label x={960} y={505} text="a sign, not a contract" size={30} color={SOFT} weight={700} />
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
