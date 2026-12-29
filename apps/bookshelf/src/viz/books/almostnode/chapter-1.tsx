// almostnode, chapter 1: one big browser tab; a green request leaves the preview iframe, is read by the doorman,
// slides down the message pipe to the bridge map and the dev server, comes back, and the tab folds into four layers.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  BAD,
  BridgeMap,
  CastDefs,
  Cross,
  DIM,
  Disk,
  Envelope,
  Example,
  GATE,
  GATE_LIT,
  Gate,
  INK,
  Iframe,
  LayerStack,
  Pipe,
  REQ,
  REQ_LIT,
  SOFT,
  Socket,
  Strike,
  TAB_RIM,
  TREE,
  Tab,
  Tile,
  Txt,
  blip,
  clamp01,
  lerp,
  mix,
  mono,
  rgba,
  span,
  win,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const UID = 'almostnode-1';
const D = voice.duration;
const v = voice;

// ── geometry ────────────────────────────────────────────────────────────────
const TB = { x: 60, y: 50, w: 1160, h: 540 };
const IF = { x: 90, y: 185, w: 260, h: 230 };
const LANE = 300;
const GX = 520;
const GY = 165;
const GH = 270;
const GW = 150;
const SOCK_X = GX + GW / 2 + 26;
const ZONE = { x: 760, y: 118, w: 430, h: 452 };
const MAP = { x: 840, y: 230, w: 320 };
const SPLIT = MAP.x + MAP.w * 0.36;
const ROW_Y = MAP.y + 46 + 4 + 26;
const DEV = { x: 880, y: 380, w: 260, h: 66 };
const MEM = { x: 870, y: 474, w: 280, h: 88 };
const STACK = { cx: 600, cy: 318, w: 640, bandH: 84, gap: 18 };
const STACK_TOTAL = 4 * STACK.bandH + 3 * STACK.gap;
const BAND1 = { x: STACK.cx - STACK.w / 2, y: STACK.cy + STACK_TOTAL / 2 - STACK.bandH, w: STACK.w, h: STACK.bandH };
const REQ_LABEL = 'GET /__virtual__/3000/';
const PIPE_TOK_X = 672;
const PIPE_S = 0.88;

// ── the moments, from the recording ─────────────────────────────────────────
const t = {
  noOS: v.on(0, 'No'),
  noDisk: v.on(0, 'no disk'),
  noSock: v.on(0, 'no network'),
  run: v.on(0, 'run'),
  L1: v.at(1),
  type: v.on(1, 'Type'),
  comes: v.on(1, 'comes up'),
  look: v.on(1, 'look'),
  notPort: v.on(1, 'not a port'),
  path: v.on(1, 'That is a path'),
  L2: v.at(2),
  main: v.on(2, 'main thread'),
  bridge: v.on(2, 'bridge'),
  sw: v.on(2, 'service worker'),
  iframe: v.on(2, 'preview iframe'),
  thinks: v.on(2, 'thinks'),
  L3: v.at(3),
  asks: v.on(3, 'asks'),
  fetch: v.on(3, 'plain fetch'),
  L4: v.at(4),
  intercepts: v.on(4, 'intercepts'),
  noNet: v.on(4, 'before any network'),
  regex: v.on(4, 'One regular expression'),
  port: v.on(4, 'port number'),
  L5: v.at(5),
  noNet2: v.on(5, 'no network'),
  relays: v.on(5, 'relays'),
  request: v.on(5, 'request'),
  channel: v.on(5, 'message channel'),
  pipe: v.on(5, 'private pipe'),
  L6: v.at(6),
  looks: v.on(6, 'looks up'),
  p3000: v.on(6, 'port three thousand'),
  map: v.on(6, 'plain map'),
  whoever: v.on(6, 'whoever registered'),
  L7: v.at(7),
  dev: v.on(7, 'dev server'),
  builds: v.on(7, 'builds'),
  fs: v.on(7, 'filesystem'),
  memory: v.on(7, 'lives entirely'),
  spins: v.on(7, 'Nothing spins'),
  listens: v.on(7, 'Nothing listens'),
  L8: v.at(8),
  retraces: v.on(8, 'retraces'),
  encoded: v.on(8, 'encoded'),
  worker: v.on(8, 'worker'),
  dresses: v.on(8, 'dresses'),
  L9: v.at(9),
  paints: v.on(9, 'paints'),
  price: v.on(9, 'price'),
  almost: v.on(9, 'almostnode'),
  play: v.on(9, 'playgrounds'),
  virt: v.on(9, 'virtual ports'),
  tiny: v.on(9, 'tiny'),
  instant: v.on(9, 'instant'),
  L10: v.at(10),
  four: v.on(10, 'four layers'),
  l1: v.on(10, 'filesystem'),
  l2: v.on(10, 'runtime'),
  l3: v.on(10, 'dev server'),
  l4: v.on(10, 'doorman'),
  one: v.on(10, 'This book'),
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, D, { at: 0, dur: D, ease: ease.linear });
  // a slow push in while the request travels, and back out for the price
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  tl.tween(cam, { x: 650, y: 318, k: 1.12 }, { at: t.L3, dur: 4, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: t.price, dur: 1.4, ease: ease.move });
  return { tl, clock, cam };
}
const scene = buildScene();

// ── the request's journey ───────────────────────────────────────────────────
interface Tok {
  x: number;
  y: number;
  s: number;
  op: number;
}
function request(T: number): Tok {
  let x = lerp(IF.x + IF.w - 60, 432, win(T, t.asks, 1.0, ease.move));
  let s = lerp(0.7, 1, win(T, t.asks, 0.6));
  x = lerp(x, GX, win(T, t.intercepts - 0.1, 0.8, ease.move));
  const inPipe = win(T, t.request, 1.5, ease.move);
  x = lerp(x, PIPE_TOK_X, inPipe);
  s = lerp(s, PIPE_S, inPipe);
  // into the map's row
  const drop = win(T, t.looks, 0.7, ease.move);
  x = lerp(x, (MAP.x + SPLIT) / 2 + 40, drop);
  const y = lerp(LANE, ROW_Y, drop);
  const op = Math.min(win(T, t.asks, 0.4), 1 - win(T, t.looks + 0.2, 0.4));
  return { x, y, s, op };
}

const rRow = t.retraces + 0.8;
const rPipe = rRow + 0.5;
const rGate = t.worker - 0.2;
const rLeave = t.dresses + 1.0;
const rIn = t.L9 - 0.1;
const DEV_C: [number, number] = [DEV.x + DEV.w / 2, DEV.y + DEV.h / 2];
function response(T: number): Tok & { label: string; badge: number } {
  let x = DEV_C[0];
  let y = DEV_C[1];
  let s = lerp(0.3, 0.9, win(T, t.retraces - 0.1, 0.45, ease.pop));
  const a = win(T, t.retraces + 0.2, rRow - t.retraces - 0.2, ease.move);
  x = lerp(x, MAP.x + MAP.w / 2, a);
  y = lerp(y, ROW_Y, a);
  const b = win(T, rRow, rPipe - rRow, ease.move);
  x = lerp(x, PIPE_TOK_X + 20, b);
  y = lerp(y, LANE, b);
  const c = win(T, rPipe, rGate - rPipe, ease.move);
  x = lerp(x, GX, c);
  s = lerp(s, 1, win(T, rGate - 0.4, 0.5));
  const d = win(T, rLeave, rIn - rLeave, ease.move);
  x = lerp(x, IF.x + IF.w / 2, d);
  s = lerp(s, 0.85, d);
  const op = Math.min(win(T, t.retraces - 0.1, 0.3), 1 - win(T, rIn - 0.1, 0.5));
  const encoded = T >= t.encoded && T < t.dresses;
  return { x, y, s, op, label: encoded ? 'PCFkb2N0eXBl…' : 'response', badge: win(T, t.dresses, 0.45, ease.pop) };
}

export function Render({ s }: { s: SceneState }) {
  const T = s.get(scene.clock);
  const camState = s.get(scene.cam);
  const bob = Math.sin(T * 2.2) * 3;

  // ── the tab, and at the end its fold into band 1 ──
  const tabDraw = win(T, 0, 1.1, ease.draw);
  const morph = win(T, t.L10 + 0.4, t.l1 - t.L10 - 0.4, ease.move);
  const tabOp = 1 - win(T, t.l1 - 0.15, 0.35);
  const tb = {
    x: lerp(TB.x, BAND1.x, morph),
    y: lerp(TB.y, BAND1.y, morph),
    w: lerp(TB.w, BAND1.w, morph),
    h: lerp(TB.h, BAND1.h, morph),
  };

  // ── line 0 ──
  const noWords = [
    { word: 'OS', at: t.noOS, x: 330 },
    { word: 'disk', at: t.noDisk, x: 640 },
    { word: 'sockets', at: t.noSock, x: 950 },
  ];
  const nwOut = 1 - win(T, t.L1, 0.5);
  const nwLift = win(T, t.run - 0.1, 0.8, ease.move);
  const badge = Math.min(win(T, t.run - 0.1, 0.6, ease.pop), nwOut);

  // ── line 1 ──
  const l1Out = 1 - win(T, t.L2, 0.5);
  const cmdChars = Math.round(13 * clamp01((T - t.type) / 0.9));
  const cmdOp = Math.min(win(T, t.type, 0.3), l1Out);
  const addrIn = win(T, t.comes, 0.5);
  const addrBig = win(T, t.look - 0.1, 0.9, ease.move);
  const toBar = win(T, t.main - 1.1, 0.9, ease.move);
  const notPort = Math.min(win(T, t.notPort, 0.4), l1Out);
  const isPath = Math.min(win(T, t.path - 0.1, 0.5), l1Out);
  const urlOp = win(T, t.main - 0.35, 0.3);

  // ── line 2: the three actors, then everything until the price ──
  const allOut = 1 - win(T, t.price, 0.7);
  const zoneOp = Math.min(win(T, t.main - 0.1, 0.6), allOut);
  const mapOp = Math.min(win(T, t.bridge - 0.1, 0.6), allOut);
  const gateOp = Math.min(win(T, t.sw - 0.1, 0.6), allOut);
  const gateRise = win(T, t.sw - 0.1, 0.9, ease.move);
  const ifOp = Math.min(win(T, t.iframe - 0.1, 0.6), 1 - win(T, t.L10 + 0.1, 0.5));
  const bubble = span(T, t.thinks - 0.1, t.L3 + 1.2);

  // ── line 3–5: the request and its labels ──
  const rq = request(T);
  const fetchTag = span(T, t.fetch - 0.1, t.L4 + 1.6);
  const regex = span(T, t.regex - 0.1, t.L5 + 1.2);
  const portLift = win(T, t.port - 0.05, 0.8, ease.move);
  const portOp = Math.min(win(T, t.port - 0.05, 0.3), 1 - win(T, t.looks + 0.5, 0.4));
  const noNet = Math.min(win(T, t.noNet - 0.1, 0.5), 1 - win(T, t.L6, 0.5));
  const noNetPulse = blip(T, t.noNet2, 0.9);
  const pipeGrow = win(T, t.relays - 0.1, 1.0, ease.draw);
  const pipeLbl = span(T, t.channel - 0.1, t.L6 + 1.0);
  const pipeLbl2 = span(T, t.pipe - 0.1, t.L6 + 1.0);

  // ── line 6–7 ──
  const rowLit = win(T, t.p3000 - 0.1, 0.4) * (1 - 0.6 * win(T, t.L7 + 1, 1)) + blip(T, rRow - 0.3, 0.8) * 0.6;
  const mapLit = blip(T, t.map - 0.1, 1.4);
  const serverName = win(T, t.whoever - 0.05, 0.5);
  const devLink = win(T, t.whoever, 0.7, ease.draw);
  const devOp = Math.min(win(T, t.whoever + 0.3, 0.5), allOut);
  const devLit = Math.max(blip(T, t.dev - 0.1, 1.6), 0.25 * win(T, t.dev, 0.5)) + blip(T, t.retraces - 0.2, 0.7) * 0.5;
  const memIn = win(T, t.builds - 0.1, 0.8, ease.move);
  const memOp = Math.min(memIn, allOut);
  const memLbl = win(T, t.memory - 0.1, 0.5);
  const doc = win(T, t.fs - 0.05, 1.0, ease.move);
  const docOp = Math.min(win(T, t.fs - 0.05, 0.3), 1 - win(T, t.retraces - 0.1, 0.3));
  const stampsOut = 1 - win(T, t.L8 + 0.9, 0.5);
  const spin = Math.min(win(T, t.spins - 0.1, 0.4, ease.pop), stampsOut);
  const listen = Math.min(win(T, t.listens - 0.1, 0.4, ease.pop), stampsOut);

  // ── line 8 ──
  const rs = response(T);
  const encLbl = span(T, t.encoded - 0.05, t.dresses + 1.4);
  const realLbl = span(T, t.dresses, t.L9 + 1.0);

  // ── line 9: paint and the price ──
  const paint = win(T, t.paints - 0.1, 1.1, ease.linear);
  const card = Math.min(win(T, t.price, 0.8, ease.move), 1 - win(T, t.L10 + 0.3, 0.6, ease.move));
  const cardX = lerp(260, 0, win(T, t.price, 0.8, ease.move)) + lerp(0, 260, win(T, t.L10 + 0.3, 0.6, ease.move));
  const rowA = (at: number) => win(T, at - 0.1, 0.5);
  const heads = win(T, t.almost - 0.1, 0.5);

  // ── line 10: four layers, growing out of the folded tab ──
  const words = [t.l1, t.l2, t.l3, t.l4];
  const bandOps = words.map((a, i) => (i === 0 ? win(T, a - 0.2, 0.3) : win(T, a - 0.1, 0.4)));
  const rise = words.map((a, i) => (i === 0 ? 1 : win(T, a - 0.1, 0.7, ease.move)));
  const lits = words.map((a, i) => {
    const next = i < 3 ? words[i + 1] : t.one;
    return win(T, a - 0.1, 0.35) * (1 - 0.5 * win(T, next, 0.6));
  });
  const stackTok = win(T, t.l4 + 0.5, 0.6);

  // a light that runs along the tab's top edge, all chapter long
  const sheenX = TB.x + 40 + ((T * 55) % (TB.w - 80));

  return (
    <Camera {...camState}>
      <CastDefs uid={UID} />
      {/* the tab, the one big object */}
      <Tab
        x={tb.x}
        y={tb.y}
        w={tb.w}
        h={tb.h}
        uid={UID}
        draw={tabDraw}
        opacity={tabOp}
        chrome={1 - morph}
        urlOpacity={urlOp}
        url={
          <>
            <tspan fill={DIM}>…</tspan>
            <tspan fill={INK}>/__virtual__/</tspan>
            <tspan fill={REQ_LIT}>3000</tspan>
          </>
        }
      >
        {morph < 0.02 && <rect x={sheenX - 40} y={TB.y - 1} width={80} height={3} rx={1.5} fill="rgba(255,255,255,0.35)" opacity={tabDraw} />}
      </Tab>

      {/* line 0: what the tab hasn't got */}
      {noWords.map((n) => {
        const a = win(T, n.at - 0.05, 0.4);
        const strike = win(T, n.at + 0.35, 0.45, ease.draw);
        const op = Math.min(a, nwOut);
        if (op <= 0.01) return null;
        const y = lerp(300, 200, nwLift);
        const size = lerp(66, 48, nwLift);
        const half = n.word.length * size * 0.29 + 14;
        return (
          <g key={n.word} opacity={op}>
            <Txt x={n.x} y={y} size={size} color={mix('#d5dde8', '#808a9a', strike)} weight={700}>
              {n.word}
            </Txt>
            <Strike x1={n.x - half} x2={n.x + half} y={y + 2} u={strike} width={6} />
          </g>
        );
      })}
      {badge > 0.01 && (
        <g opacity={badge} transform={`translate(640 ${lerp(400, 370, badge)})`}>
          <rect x={-200} y={-52} width={400} height={84} rx={42} fill={rgba(REQ, 0.32)} stroke={REQ_LIT} strokeWidth={3} />
          <circle cx={-158} cy={-10} r={11} fill={REQ_LIT} />
          <Txt x={14} y={-9} size={44} color="#ffffff" weight={800}>
            dev server
          </Txt>
          <Txt x={0} y={78} size={28} color={SOFT} weight={500}>
            its own Vite-style server
          </Txt>
        </g>
      )}

      {/* line 1: the command, and the address it prints */}
      {cmdOp > 0.01 && (
        <g opacity={cmdOp}>
          <Txt x={420} y={lerp(240, 200, addrBig)} size={36} color={SOFT} font={mono} anchor="start" weight={600}>
            {'❯ npm run dev'.slice(0, Math.max(1, cmdChars))}
          </Txt>
          <Example x={800} y={lerp(240, 200, addrBig)} anchor="start" opacity={win(T, t.type + 0.9, 0.4)} />
        </g>
      )}
      {addrIn > 0.01 && toBar < 0.99 && (
        <g opacity={addrIn * (1 - win(T, t.main - 0.4, 0.2))}>
          <text
            x={lerp(640, TB.x + 132 + 125, toBar)}
            y={lerp(lerp(300, 310, addrBig), TB.y + 26, toBar)}
            fontSize={lerp(lerp(34, 56, addrBig), 22, toBar)}
            fontFamily={mono}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            <tspan fill={DIM}>…</tspan>
            <tspan fill={INK}>/__virtual__/</tspan>
            <tspan fill={mix(INK, REQ_LIT, addrBig)}>3000</tspan>
          </text>
        </g>
      )}
      {isPath > 0.01 && (
        <line x1={640 - 8 * 33.6} y1={350} x2={lerp(640 - 8 * 33.6, 640 + 9 * 33.6, isPath)} y2={350} stroke={REQ_LIT} strokeWidth={6} strokeLinecap="round" opacity={isPath} />
      )}
      {notPort > 0.01 && (
        <g opacity={notPort}>
          <Txt x={450} y={432} size={40} color={BAD} weight={700}>
            port
          </Txt>
          <Strike x1={398} x2={502} y={434} u={win(T, t.notPort + 0.3, 0.4, ease.draw)} width={5} />
        </g>
      )}
      <Txt x={830} y={432} size={40} color={REQ_LIT} weight={800} opacity={isPath}>
        a path
      </Txt>

      {/* line 2: the main thread, the doorman, the preview */}
      {zoneOp > 0.01 && (
        <g opacity={zoneOp}>
          <rect x={ZONE.x} y={ZONE.y} width={ZONE.w} height={ZONE.h} rx={18} fill="rgba(58,139,58,0.06)" stroke={rgba(REQ_LIT, 0.45)} strokeWidth={2} strokeDasharray="10 8" />
          <Txt x={ZONE.x + ZONE.w / 2} y={ZONE.y + 34} size={30} color={INK} weight={700}>
            main thread
          </Txt>
        </g>
      )}
      <Txt x={MAP.x + MAP.w / 2} y={MAP.y - 26} size={26} color={REQ_LIT} weight={600} opacity={mapOp}>
        server bridge
      </Txt>
      <BridgeMap
        x={MAP.x}
        y={MAP.y}
        w={MAP.w}
        opacity={mapOp}
        lit={mapLit}
        rows={[{ port: '3000', server: serverName > 0.01 ? 'dev server' : '', lit: rowLit }]}
      />
      {devLink > 0.01 && allOut > 0.01 && (
        <line x1={MAP.x + MAP.w * 0.68} y1={ROW_Y + 26} x2={MAP.x + MAP.w * 0.68} y2={lerp(ROW_Y + 26, DEV.y, devLink)} stroke={REQ_LIT} strokeWidth={4} opacity={allOut} />
      )}
      {devOp > 0.01 && (
        <g opacity={devOp}>
          <rect x={DEV.x} y={DEV.y} width={DEV.w} height={DEV.h} rx={14} fill={mix('#17201a', '#24502a', clamp01(devLit))} stroke={mix(REQ, REQ_LIT, clamp01(devLit))} strokeWidth={2.5 + clamp01(devLit) * 2} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={DEV.x + 18} y={DEV.y + 14 + i * 14} width={34} height={9} rx={3} fill={rgba(REQ_LIT, 0.5 + clamp01(devLit) * 0.5)} />
          ))}
          <Txt x={DEV.x + DEV.w / 2 + 6} y={DEV.y + DEV.h / 2 + 1} size={30} color="#ffffff" weight={700}>
            dev server
          </Txt>
        </g>
      )}
      {memOp > 0.01 && (
        <g opacity={memOp} transform={`translate(0 ${lerp(40, 0, memIn)})`}>
          <rect x={MEM.x} y={MEM.y} width={MEM.w} height={MEM.h} rx={16} fill="rgba(74,144,217,0.10)" stroke={rgba(TREE, 0.8)} strokeWidth={2} />
          {[0, 1, 2].map((i) => (
            <Tile key={i} x={MEM.x + 40 + i * 50} y={MEM.y + MEM.h / 2} s={38} uid={UID} lit={i === 1 ? blip(T, t.fs - 0.1, 1.2) : 0} />
          ))}
          <Txt x={MEM.x + 218} y={MEM.y + MEM.h / 2 - 14} size={24} color={INK} weight={600} opacity={memLbl}>
            files in
          </Txt>
          <Txt x={MEM.x + 218} y={MEM.y + MEM.h / 2 + 16} size={24} color={INK} weight={600} opacity={memLbl}>
            memory
          </Txt>
        </g>
      )}
      {/* the response being built: a page lifted out of a file */}
      {docOp > 0.01 && allOut > 0.01 && (() => {
        const x = MEM.x + 90;
        const y = lerp(MEM.y + MEM.h / 2, DEV.y + DEV.h / 2, doc);
        const x2 = lerp(x, DEV.x + DEV.w - 24, doc);
        return (
          <g opacity={docOp} transform={`translate(${x2} ${y})`}>
            <rect x={-16} y={-22} width={32} height={44} rx={4} fill="#eef4fb" stroke={REQ_LIT} strokeWidth={2} />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={-10} y={-12 + i * 9} width={i === 2 ? 12 : 20} height={4} rx={1} fill="#7d8aa0" />
            ))}
          </g>
        );
      })()}
      <g opacity={listen}>
        <Socket x={668} y={194} s={0.6} />
        <Cross x={668} y={194} s={1.4} u={win(T, t.listens + 0.15, 0.4)} />
        <Txt x={668} y={250} size={26} color={INK}>
          no socket
        </Txt>
      </g>
      <g opacity={spin}>
        <Disk x={786} y={180} s={0.5} />
        <Cross x={786} y={196} s={1.4} u={win(T, t.spins + 0.15, 0.4)} />
        <Txt x={786} y={250} size={26} color={INK}>
          no disk
        </Txt>
      </g>

      {/* the doorman, and the network it never uses */}
      {noNet > 0.01 && allOut > 0.01 && (
        <g opacity={noNet * allOut}>
          <line x1={GX} y1={GY - 4} x2={GX} y2={TB.y + 58} stroke={DIM} strokeWidth={3} strokeDasharray="8 8" />
          <Cross x={GX} y={GY - 34} s={1 + noNetPulse * 0.4} u={win(T, t.noNet + 0.2, 0.4)} />
          <Txt x={GX + 32} y={GY - 34} size={28} color={BAD} weight={700} anchor="start">
            no network
          </Txt>
        </g>
      )}
      <Gate
        x={GX}
        y={lerp(GY + 60, GY, gateRise)}
        h={GH}
        w={GW}
        uid={UID}
        opacity={gateOp}
        lit={0.15 + 0.1 * Math.sin(T * 1.4) + blip(T, t.intercepts + 0.4, 1.2) + blip(T, t.dresses, 1.2)}
      />
      <Txt x={GX} y={GY + GH + 36} size={28} color={GATE_LIT} weight={700} opacity={gateOp}>
        service worker
      </Txt>
      <Pipe x1={SOCK_X + 12} x2={MAP.x} y={LANE} uid={UID} grow={pipeGrow} opacity={allOut} flow={(T * 0.5) % 1} />
      <Txt x={(SOCK_X + MAP.x) / 2 + 6} y={LANE + 58} size={28} color={INK} weight={700} opacity={pipeLbl}>
        message channel
      </Txt>
      <Txt x={(SOCK_X + MAP.x) / 2 + 6} y={LANE + 92} size={24} color={SOFT} weight={500} opacity={pipeLbl2}>
        a private pipe
      </Txt>

      {/* the preview iframe */}
      <Iframe x={IF.x} y={IF.y} w={IF.w} h={IF.h} paint={paint} opacity={ifOp} />
      {bubble > 0.01 && (
        <g opacity={bubble}>
          <ellipse cx={IF.x + 150} cy={IF.y - 52} rx={108} ry={36} fill="#1d232c" stroke="#8b96a6" strokeWidth={2} />
          <circle cx={IF.x + 92} cy={IF.y - 10} r={8} fill="#1d232c" stroke="#8b96a6" strokeWidth={2} />
          <Txt x={IF.x + 150} y={IF.y - 51} size={28} color={INK} italic weight={500}>
            a website?
          </Txt>
        </g>
      )}

      {/* the request */}
      <Envelope x={rq.x} y={rq.y + bob} label={REQ_LABEL} size={24} uid={UID} scale={rq.s} opacity={rq.op} glow={blip(T, t.port, 1)} />
      <Txt x={432} y={LANE - 62} size={26} color={INK} weight={600} opacity={fetchTag}>
        scripts and data: fetch
      </Txt>
      {regex > 0.01 && (
        <g opacity={regex}>
          <path d={`M ${GX - 150} ${LANE + 32} L ${GX - 150} ${LANE + 40} L ${GX + 150} ${LANE + 40} L ${GX + 150} ${LANE + 32}`} fill="none" stroke={GATE_LIT} strokeWidth={3} />
          <rect x={GX - 186} y={LANE + 52} width={372} height={50} rx={14} fill="#1b1508" stroke={GATE} strokeWidth={2} />
          <Txt x={GX} y={LANE + 78} size={28} color={GATE_LIT} font={mono} weight={700}>
            {'/__virtual__/(\\d+)/…'}
          </Txt>
        </g>
      )}
      {portOp > 0.01 && (() => {
        // the digits lift out of the path into a chip, which then rides on top of the request
        const ride = win(T, t.request, 1.5, ease.move);
        const drop = win(T, t.looks, 0.7, ease.move);
        let lx = lerp(GX + 110, GX + 150, portLift);
        let ly = lerp(LANE + 4, LANE - 92, portLift);
        lx = lerp(lx, PIPE_TOK_X, ride);
        ly = lerp(ly, LANE - 76, ride);
        lx = lerp(lx, (MAP.x + SPLIT) / 2, drop);
        ly = lerp(ly, ROW_Y, drop);
        const ks = lerp(1, 0.85, ride);
        return (
          <g opacity={portOp} transform={`translate(${lx} ${ly}) scale(${ks})`}>
            <rect x={-104} y={-30} width={208} height={60} rx={30} fill={rgba(REQ, 0.55)} stroke={REQ_LIT} strokeWidth={3} opacity={portLift} />
            <Txt x={0} y={2} size={lerp(24, 32, portLift)} color="#ffffff" font={mono} weight={800}>
              {portLift > 0.4 ? 'port = 3000' : '3000'}
            </Txt>
          </g>
        );
      })()}

      {/* the answer */}
      <Envelope x={rs.x} y={rs.y + bob} label={rs.label} size={24} uid={UID} scale={rs.s} opacity={rs.op} glow={rs.badge * 0.5} />
      {rs.badge > 0.01 && rs.op > 0.01 && (
        <g opacity={rs.op} transform={`translate(${rs.x + 70 * rs.s} ${rs.y - 40 * rs.s + bob}) scale(${rs.badge * rs.s})`}>
          <rect x={-70} y={-22} width={140} height={44} rx={22} fill={GATE} stroke={GATE_LIT} strokeWidth={2} />
          <Txt x={0} y={1} size={26} color="#1a1204" weight={800}>
            Response
          </Txt>
        </g>
      )}
      <Txt x={715} y={LANE - 56} size={26} color={INK} weight={600} opacity={encLbl}>
        plain text (base64)
      </Txt>
      <Txt x={GX} y={GY - 40} size={28} color={GATE_LIT} weight={700} opacity={realLbl}>
        looks like a real response
      </Txt>

      {/* line 9: the scorecard */}
      {card > 0.01 && (
        <g opacity={card} transform={`translate(${cardX} 0)`}>
          <rect x={430} y={128} width={760} height={420} rx={22} fill="#141920" stroke={TAB_RIM} strokeWidth={2} />
          <line x1={810} y1={150} x2={810} y2={528} stroke="#3a414c" strokeWidth={2} />
          <Txt x={620} y={176} size={32} color={REQ_LIT} weight={800} opacity={heads}>
            almostnode
          </Txt>
          <Txt x={1000} y={176} size={32} color={SOFT} weight={700} opacity={heads}>
            WebContainers
          </Txt>
          <g opacity={rowA(t.play)}>
            <Txt x={620} y={256} size={28} color={INK}>playgrounds, demos</Txt>
            <Txt x={1000} y={256} size={28} color={SOFT} weight={500}>full dev environments</Txt>
          </g>
          <g opacity={rowA(t.virt)}>
            <Txt x={620} y={330} size={28} color={INK}>virtual ports</Txt>
            <Txt x={1000} y={330} size={28} color={SOFT} weight={500}>real TCP/IP</Txt>
          </g>
          <g opacity={rowA(t.tiny)}>
            <Txt x={620} y={396} size={28} color={INK} font={mono}>~250KB gzipped</Txt>
            <Txt x={1000} y={396} size={28} color={SOFT} font={mono} weight={500}>~2MB</Txt>
            {/* to scale: 250 KB against 2 MB (2,000 KB) */}
            <rect x={470} y={424} width={Math.max(1, 300 * (250 / 2000) * win(T, t.tiny, 0.7, ease.move))} height={12} rx={6} fill={REQ_LIT} />
            <rect x={850} y={424} width={Math.max(1, 300 * win(T, t.tiny, 0.9, ease.move))} height={12} rx={6} fill="#7d8796" />
          </g>
          <g opacity={rowA(t.instant)}>
            <Txt x={620} y={488} size={32} color={REQ_LIT} weight={800}>instant</Txt>
            <Txt x={1000} y={488} size={28} color={SOFT} weight={500}>2-5 seconds</Txt>
          </g>
        </g>
      )}

      {/* line 10: four layers */}
      <LayerStack cx={STACK.cx} cy={STACK.cy} w={STACK.w} bandH={STACK.bandH} gap={STACK.gap} lit={lits} op={bandOps} rise={rise} nameSize={34} />
      {stackTok > 0.01 && (
        <g>
          <line x1={STACK.cx + STACK.w / 2 + 16} y1={STACK.cy} x2={968} y2={STACK.cy} stroke={rgba(REQ_LIT, 0.6)} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" opacity={stackTok} />
          <Envelope x={1066} y={STACK.cy + bob} label="request" size={24} uid={UID} opacity={stackTok} scale={lerp(0.8, 1, stackTok)} />
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
