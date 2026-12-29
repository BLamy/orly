// The Sandbox, chapter 3: the cage as a machine. The app on the left, the wall down the middle, the far side on the
// right: three files fly over the wall, createRuntime refuses to run without a sandbox, a hidden credentialless iframe
// appears, messages cross the pinhole, a guard checks them on one side only, and a service worker answers fetches.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  CastDefs,
  CookieIcon,
  Cross,
  DIM,
  Envelope,
  FileTree,
  Glow,
  INK,
  MONO,
  MSG_LIT,
  Motes,
  OK,
  SAND_LIT,
  SNIP,
  SNIP_LIT,
  SandboxFrame,
  Snippet,
  TAB_BAR,
  TAB_LIT,
  TAB_TEXT,
  Tab,
  Tag,
  Txt,
  Wall,
  arc,
  bump,
  clamp,
  lerp,
  mixHex,
  smooth,
  snippetH,
  stag,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------
const LW = { x: 60, y: 120, w: 500, h: 380 };
const RW = { x: 720, y: 120, w: 500, h: 380 };
const LCX = LW.x + LW.w / 2;
const RCX = RW.x + RW.w / 2;
const WALL_X = 640;
const HATCH_Y = 310;

const FILES = [
  { name: 'index.html', role: 'host page' },
  { name: 'vercel.json', role: 'config' },
  { name: '__sw__.js', role: 'service worker' },
];
const CARD_W = 400;
const CARD_H = 62;
const cardY = (i: number) => 196 + i * 86;

const MACHINE = { x: LCX + 40, y: 312, w: 250, h: 116 };
const KEY_W = 176;
const TREE = ['/index.ts', '/package.json', '/src/main.ts'];
const TREE_L = { x: 96, y: 236 };
const TREE_R = { x: 744, y: 214 };

const SNIP_CODE = ['// untrusted', 'const t = document.cookie;', 'fetch(url, { body: t });', 'run(agentCode);'];
const SNIP_W = 130;
const SNIP_SIZE = 12;
const SNIP_H = snippetH(SNIP_CODE.length, SNIP_SIZE);

const WORKER = { x: 850, y: 352 };
const SERVER = { x: 1090, y: 352, w: 170, h: 84 };

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const drift = tl.channel('drift', 0);
  tl.tween(drift, D, { at: 0, dur: D, ease: ease.linear });
  const ch = (name: string) => tl.channel(name, 0);
  const up = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const down = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: the far side is built
  const stageIn = ch('stageIn');
  up(stageIn, 0, 0.6);
  const appTitle = ch('appTitle');
  up(appTitle, voice.on(1, 'your app') - 0.1, 0.5);
  const farSide = ch('farSide');
  up(farSide, voice.on(0, 'far side') - 0.05, 0.6);
  const badge = ch('badge');
  up(badge, voice.on(0, 'generate sandbox files') - 0.05, 0.5, ease.pop);
  down(badge, voice.at(1));
  const files = ch('files');
  tl.tween(files, 1, { at: voice.on(0, 'tiny host page') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(files, 2, { at: voice.on(0, 'cross-origin config') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(files, 3, { at: voice.on(0, 'service worker') - 0.1, dur: 1.1, ease: ease.move });
  const filesOut = ch('filesOut');
  up(filesOut, voice.at(2), 0.6, ease.move);
  const diffOrigin = ch('diffOrigin');
  up(diffOrigin, voice.on(0, 'different domain') - 0.05);
  const wallGlow = ch('wallGlow');
  tl.tween(wallGlow, 1, { at: voice.on(0, 'whole security boundary'), dur: 0.6, ease: ease.enter });
  tl.tween(wallGlow, 0, { at: voice.end(0) + 0.4, dur: 0.8, ease: ease.move });

  // line 1: createRuntime and its refusal
  const machine = ch('machine');
  up(machine, voice.on(1, 'create runtime') - 0.05, 0.6, ease.pop);
  down(machine, voice.at(3), 0.6);
  const key = ch('key'); // 0 out, 1 in
  tl.tween(key, 1, { at: voice.on(1, 'that sandbox URL') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(key, 0, { at: voice.on(1, 'no sandbox') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(key, 1, { at: voice.on(1, 'Safety is the default') - 0.05, dur: 0.8, ease: ease.move });
  const keyShow = ch('keyShow');
  up(keyShow, voice.on(1, 'hand it'), 0.5);
  const flag = ch('flag');
  up(flag, voice.on(1, 'dangerously-allow-same-origin') - 0.05, 0.5, ease.pop);
  down(flag, voice.at(2));
  const dangerWord = ch('dangerWord');
  up(dangerWord, voice.on(1, 'type the word dangerous'), 0.4);
  const throwsC = ch('throws');
  tl.tween(throwsC, 1, { at: voice.on(1, 'throws') - 0.05, dur: 0.35, ease: ease.enter });
  tl.tween(throwsC, 0, { at: voice.on(1, 'Safety is the default') - 0.05, dur: 0.5, ease: ease.move });
  const throwsLabel = ch('throwsLabel'); // the red word inside the factory, while it is red
  up(throwsLabel, voice.on(1, 'throws') - 0.05, 0.4);
  down(throwsLabel, voice.on(1, 'Safety is the default') - 0.05, 0.4);
  const throwsRule = ch('throwsRule'); // the rule stays to the end of the line
  up(throwsRule, voice.on(1, 'throws') - 0.05, 0.4);
  down(throwsRule, voice.at(2), 0.5);
  const safe = ch('safe');
  up(safe, voice.on(1, 'Safety is the default'), 0.5);
  down(safe, voice.at(3), 0.5);

  // line 2: the hidden, credentialless iframe
  const beam = ch('beam');
  tl.tween(beam, 1, { at: voice.on(2, 'builds a sandbox runtime') - 0.05, dur: 1.4, ease: ease.draw });
  down(beam, voice.at(3), 0.5);
  const iframe = ch('iframe');
  up(iframe, voice.on(2, 'hidden iframe') - 0.05, 0.9, ease.move);
  const credless = ch('credless');
  up(credless, voice.on(2, 'credentialless') - 0.05, 0.5);
  down(credless, voice.at(3), 0.5);
  const yourApp = ch('yourApp');
  up(yourApp, voice.on(2, 'Your app on the left') - 0.05, 0.6, ease.move);
  down(yourApp, voice.at(3), 0.5);
  const quarantined = ch('quarantined');
  up(quarantined, voice.on(2, 'quarantined runtime') - 0.1, 0.6, ease.move);
  down(quarantined, voice.at(3), 0.5);
  const wallMiddle = ch('wallMiddle');
  tl.tween(wallMiddle, 1, { at: voice.on(2, 'the wall down the middle'), dur: 0.5, ease: ease.enter });
  tl.tween(wallMiddle, 0, { at: voice.end(2) + 0.5, dur: 0.8, ease: ease.move });

  // line 3: messages through the pinhole
  const hatchOn = ch('hatchOn');
  up(hatchOn, voice.on(3, 'through the pinhole') - 0.05, 0.6, ease.pop);
  const treeL = ch('treeL');
  up(treeL, voice.at(3) + 0.4, 0.8);
  down(treeL, voice.at(4), 0.5);
  const exampleTag = ch('exampleTag');
  up(exampleTag, voice.at(3) + 0.8, 0.5);
  down(exampleTag, voice.at(4), 0.5);
  up(exampleTag, voice.on(5, 'answers them') - 0.05, 0.5);
  down(exampleTag, voice.at(6), 0.5);
  const initM = ch('initM');
  tl.tween(initM, 1, { at: voice.on(3, 'init') - 0.1, dur: 1.4, ease: ease.linear });
  const treeR = ch('treeR');
  up(treeR, voice.on(3, 'init') + 1.1, 0.7);
  down(treeR, voice.at(4), 0.5);
  up(treeR, voice.on(5, 'answers them') - 0.05, 0.5);
  down(treeR, voice.at(6), 0.6);
  const execM = ch('execM');
  tl.tween(execM, 1, { at: voice.on(3, 'execute') - 0.1, dur: 1.4, ease: ease.linear });
  const resM = ch('resM');
  tl.tween(resM, 1, { at: voice.on(3, 'results') - 0.1, dur: 1.3, ease: ease.linear });
  const conM = ch('conM');
  tl.tween(conM, 1, { at: voice.on(3, 'console callback') - 0.1, dur: 1.3, ease: ease.linear });
  const logs = ch('logs');
  tl.tween(logs, 1, { at: voice.on(3, 'relays every log line') - 0.05, dur: 2.4, ease: ease.linear });
  const mLabel = tl.channel('mLabel', 0); // which message label: 1 init, 2 execute, 3 result/console
  tl.tween(mLabel, 1, { at: voice.on(3, 'init'), dur: 0.01 });
  tl.tween(mLabel, 2, { at: voice.on(3, 'execute'), dur: 0.01 });
  tl.tween(mLabel, 3, { at: voice.on(3, 'results'), dur: 0.01 });
  tl.tween(mLabel, 4, { at: voice.at(4), dur: 0.01 });
  const mailed = ch('mailed');
  up(mailed, voice.on(3, 'copy') - 0.05, 0.5);
  down(mailed, voice.at(4), 0.5);

  // line 4: the guard
  const guard = ch('guard');
  up(guard, voice.on(4, 'guards the pinhole') - 0.05, 0.5, ease.pop);
  down(guard, voice.at(5), 0.5);
  const goodM = ch('goodM');
  tl.tween(goodM, 1, { at: voice.on(4, 'guards') + 0.1, dur: 1.2, ease: ease.linear });
  const rogue = ch('rogue');
  tl.tween(rogue, 1, { at: voice.on(4, 'drops any message') - 0.4, dur: 2.0, ease: ease.linear });
  const rogueLabel = ch('rogueLabel');
  up(rogueLabel, voice.on(4, 'drops any message'), 0.4);
  down(rogueLabel, voice.at(5), 0.5);
  const appRule = ch('appRule');
  up(appRule, voice.on(4, 'not from the sandbox origin') - 0.1, 0.5);
  down(appRule, voice.at(5), 0.5);
  const openDoor = ch('openDoor');
  up(openDoor, voice.on(4, 'checks no origin') - 0.1, 0.5, ease.pop);
  down(openDoor, voice.at(5), 0.5);
  const star = ch('star');
  tl.tween(star, 1, { at: voice.on(4, 'wildcard target') - 0.2, dur: 1.3, ease: ease.linear });
  const starLabel = ch('starLabel');
  up(starLabel, voice.on(4, 'wildcard target') - 0.05, 0.4);
  down(starLabel, voice.at(5), 0.5);
  const gap = ch('gap');
  up(gap, voice.on(4, 'wildcard target') + 0.6, 0.5);
  down(gap, voice.at(5), 0.5);

  // line 5: the service worker
  const worker = ch('worker');
  up(worker, voice.on(5, 'service worker') - 0.05, 0.6, ease.pop);
  down(worker, voice.at(6), 0.6);
  const server = ch('server');
  up(server, voice.on(5, 'wants to be a server') - 0.05, 0.6, ease.pop);
  const req = tl.channel('req', 0); // 0..1 a fetch arrives and is caught, 1..2 the answer comes from the files and goes back
  tl.tween(req, 1, { at: voice.on(5, 'intercepts') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(req, 2, { at: voice.on(5, 'answers them') - 0.05, dur: 1.8, ease: ease.linear });
  tl.tween(req, 3, { at: voice.on(5, 'entirely inside') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(req, 4, { at: voice.on(5, 'previous') - 0.1, dur: 1.8, ease: ease.linear });
  const devWord = ch('devWord'); // 'a server' becomes 'dev server' when it is said
  up(devWord, voice.on(5, 'dev server') - 0.05, 0.4);
  const answered = ch('answered');
  up(answered, voice.on(5, 'answers them') - 0.05, 0.5);
  down(answered, voice.at(6), 0.5);
  const noSocket = ch('noSocket');
  up(noSocket, voice.on(5, 'no socket') - 0.05, 0.5, ease.pop);
  const noPort = ch('noPort');
  up(noPort, voice.on(5, 'no port') - 0.05, 0.5, ease.pop);
  down(noSocket, voice.at(6), 0.5);
  down(noPort, voice.at(6), 0.5);
  down(server, voice.at(6), 0.5);

  // line 6: three features, assembled
  const litWall = ch('litWall');
  up(litWall, voice.on(6, 'A different origin gives the wall') - 0.05, 0.6);
  const litFrame = ch('litFrame');
  up(litFrame, voice.on(6, 'hidden credentialless iframe') - 0.05, 0.6);
  const litMsg = ch('litMsg');
  up(litMsg, voice.on(6, 'Messages are how') - 0.05, 0.6);
  const finalSnip = ch('finalSnip');
  up(finalSnip, voice.on(6, 'puts code behind it') - 0.05, 0.6, ease.pop);

  return {
    tl, cam, drift, stageIn, appTitle, farSide, badge, files, filesOut, diffOrigin, wallGlow, machine, key, keyShow, flag, dangerWord,
    throwsC, throwsLabel, throwsRule, safe, beam, iframe, credless, yourApp, quarantined, wallMiddle, hatchOn, treeL, exampleTag, initM,
    treeR, execM, resM, conM, logs, mLabel, mailed, guard, goodM, rogue, rogueLabel, appRule, openDoor, star, starLabel, gap,
    worker, server, req, answered, devWord, noSocket, noPort, litWall, litFrame, litMsg, finalSnip,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Gear({ cx, cy, r, turn, color }: { cx: number; cy: number; r: number; turn: number; color: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${turn})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={-r * 0.16} y={-r * 1.18} width={r * 0.32} height={r * 0.4} rx={2} fill={color} transform={`rotate(${i * 45})`} />
      ))}
      <circle r={r} fill={color} />
      <circle r={r * 0.42} fill="#120a12" />
    </g>
  );
}

function Shield({ cx, cy, s, color }: { cx: number; cy: number; s: number; color: string }) {
  const k = s / 60;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${k})`}>
      <path d="M 0 -32 L 26 -22 L 24 6 Q 18 26 0 34 Q -18 26 -24 6 L -26 -22 Z" fill="#1c2030" stroke={color} strokeWidth={4} strokeLinejoin="round" />
      <path d="M -10 0 L -3 8 L 12 -8" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** a message envelope crossing the hatch; dir 1 = to the far side, -1 = back to the app */
function Trip({ u, dir, label, w = 104, payload, color, stamp }: { u: number; dir: 1 | -1; label: string; w?: number; payload?: 'tree' | 'code'; color?: string; stamp?: string }) {
  if (u <= 0.001 || u >= 0.999) return null;
  const a = dir > 0 ? 440 : 840;
  const b = dir > 0 ? 840 : 440;
  const x = lerp(a, b, smooth(u));
  const y = HATCH_Y - 26 * Math.sin(u * Math.PI) + 26 * bump(clamp((u - 0.42) / 0.16)) * 0.6;
  const op = clamp(u * 7) * clamp((1 - u) * 7);
  return (
    <g opacity={op}>
      {payload === 'tree' && (
        <g transform={`translate(${x - 22} ${y - w * 0.58})`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={i === 2 ? 14 : 0} y={i * 11} width={34} height={8} rx={2} fill={TAB_TEXT} opacity={0.9} />
          ))}
        </g>
      )}
      {payload === 'code' && <rect x={x - 26} y={y - w * 0.6} width={52} height={30} rx={4} fill="#2a1416" stroke={SNIP} strokeWidth={2} />}
      <Envelope cx={x} cy={y} w={w} label={label} color={color} glow={bump(clamp((u - 0.4) / 0.2))} />
      {stamp && (
        <g transform={`translate(${x + w * 0.42} ${y - w * 0.3})`}>
          <circle r={17} fill="#1a1d26" stroke={SNIP_LIT} strokeWidth={3} />
          <text y={11} fontSize={30} fontWeight={800} textAnchor="middle" fill={SNIP_LIT} fontFamily={MONO}>
            *
          </text>
        </g>
      )}
    </g>
  );
}

function FileCard({ x, y, name, role, opacity = 1 }: { x: number; y: number; name: string; role: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity}>
      <rect x={x - CARD_W / 2 + 3} y={y - CARD_H / 2 + 6} width={CARD_W} height={CARD_H} rx={12} fill="#000" opacity={0.3} />
      <rect x={x - CARD_W / 2} y={y - CARD_H / 2} width={CARD_W} height={CARD_H} rx={12} fill="#0f2430" stroke={SAND_LIT} strokeWidth={2.5} />
      <path d={`M ${x - CARD_W / 2 + 18} ${y - 18} h 20 l 8 8 v 28 h -28 z`} fill="none" stroke={SAND_LIT} strokeWidth={2.5} strokeLinejoin="round" />
      <text x={x - CARD_W / 2 + 62} y={y + 8} fontSize={25} fontFamily={MONO} fontWeight={700} fill={INK}>
        {name}
      </text>
      <text x={x + CARD_W / 2 - 16} y={y + 8} fontSize={22} fontWeight={600} fill={SAND_LIT} textAnchor="end">
        {role}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const n = (c: ChannelRef<number>): number => s.get(c);
  const drift = n(scene.drift);
  const files = n(scene.files);
  const filesOut = n(scene.filesOut);
  const iframe = smooth(n(scene.iframe));
  const machine = n(scene.machine);
  const key = smooth(n(scene.key));
  const throwsC = n(scene.throwsC);
  const hatchOn = n(scene.hatchOn);
  const mLabel = n(scene.mLabel);
  const req = n(scene.req);
  const litWall = n(scene.litWall);
  const litFrame = n(scene.litFrame);
  const litMsg = n(scene.litMsg);
  const guard = n(scene.guard);

  const farSide = n(scene.farSide);
  const shake = throwsC > 0.01 && throwsC < 0.99 ? Math.sin(throwsC * 40) * 6 : 0;
  const mColor = mixHex(mixHex('#c7d2e3', OK, key), SNIP_LIT, throwsC);

  // any envelope in flight lights the hatch
  const flights = [n(scene.initM), n(scene.execM), n(scene.resM), n(scene.conM), n(scene.goodM), n(scene.star)];
  const hatchLit = Math.max(...flights.map((u) => (u > 0 && u < 1 ? bump(clamp((u - 0.3) / 0.4)) : 0)), litMsg * (0.75 + 0.25 * Math.sin(drift * 3)));

  // the request in the service worker (line 5)
  const reqFirst = req <= 1 || (req > 2 && req <= 3);
  const reqPhase = req <= 1 ? req : req <= 2 ? req - 1 : req <= 3 ? req - 2 : req - 3;
  const reqOn = req > 0.001 && req < 3.999 && !(req >= 1.995 && req <= 2.005);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <Motes t={drift} n={30} seed={3} color={SAND_LIT} opacity={0.6} />

      {/* the app */}
      <Tab id="ch3-app" x={LW.x} y={LW.y} w={LW.w} h={LW.h} opacity={n(scene.stageIn)} sheen={(drift % 11) / 11} glow={0} />
      <Txt x={LW.x + 104} y={LW.y + TAB_BAR / 2 + 9} size={26} anchor="start" opacity={n(scene.appTitle) * (1 - n(scene.yourApp))}>
        your app
      </Txt>

      {/* the far side: empty and dashed, then an origin of its own, then the hidden iframe */}
      <SandboxFrame
        x={RW.x}
        y={RW.y}
        w={RW.w}
        h={RW.h}
        dashed={iframe < 0.5}
        fill={iframe}
        lit={Math.max(litFrame * (0.7 + 0.3 * Math.sin(drift * 2.5)), n(scene.wallMiddle) * 0)}
        opacity={farSide}
      />
      <Txt x={RW.x + 104} y={RW.y + TAB_BAR / 2 + 9} size={26} anchor="start" color={SAND_LIT} opacity={n(scene.diffOrigin) * (1 - iframe)}>
        different origin
      </Txt>
      <Txt x={RCX} y={RW.y + RW.h - 26} size={24} color={DIM} weight={500} opacity={n(scene.diffOrigin) * (1 - iframe)}>
        domain, subdomain, port
      </Txt>
      <Txt x={RW.x + 104} y={RW.y + TAB_BAR / 2 + 9} size={26} anchor="start" color={SAND_LIT} opacity={iframe}>
        hidden iframe
      </Txt>

      {/* line 0: generateSandboxFiles() and the three files */}
      <g opacity={n(scene.badge)}>
        <rect x={LCX - 190} y={288} width={380} height={56} rx={28} fill="#1c0f1a" stroke={TAB_LIT} strokeWidth={3} />
        <text x={LCX} y={325} fontSize={25} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle">
          generateSandboxFiles()
        </text>
        <Glow x={LCX} y={316} r={200} color={TAB_LIT} opacity={0.6 + 0.3 * Math.sin(drift * 4)} />
      </g>
      {FILES.map((f, i) => {
        const u = clamp(files - i);
        if (u <= 0.001) return null;
        const [x, y] = arc(LCX, 316, RCX, cardY(i), 260 + i * 20, smooth(u));
        return <FileCard key={f.name} x={x} y={y} name={f.name} role={f.role} opacity={clamp(u * 4) * (1 - filesOut)} />;
      })}

      {/* the wall */}
      <Wall
        x={WALL_X}
        y0={100}
        y1={505}
        grow={n(scene.stageIn)}
        hatchY={HATCH_Y}
        hatch={hatchOn}
        hatchLit={hatchLit}
        lit={Math.max(n(scene.wallGlow), n(scene.wallMiddle), litWall) * (0.75 + 0.25 * Math.sin(drift * 3))}
      />

      {/* line 1: createRuntime */}
      {machine > 0.01 && (
        <g opacity={Math.min(1, machine)} transform={`translate(${shake} 0)`}>
          <text x={LCX} y={226} fontSize={20} fontFamily={MONO} fontWeight={700} fill={INK} textAnchor="middle">
            createRuntime(vfs, {'{'} sandbox: url {'}'})
          </text>
          {/* the beam from the factory to the hatch */}
          {n(scene.beam) > 0.01 && (
            <line x1={MACHINE.x + MACHINE.w / 2} x2={lerp(MACHINE.x + MACHINE.w / 2, WALL_X - 30, n(scene.beam))} y1={MACHINE.y} y2={MACHINE.y} stroke={OK} strokeWidth={5} strokeDasharray="12 9" strokeDashoffset={-drift * 40} strokeLinecap="round" />
          )}
          <rect x={MACHINE.x - MACHINE.w / 2} y={MACHINE.y - MACHINE.h / 2} width={MACHINE.w} height={MACHINE.h} rx={20} fill={mixHex('#1a1420', '#3a0d12', throwsC)} stroke={mColor} strokeWidth={4} />
          <Glow x={MACHINE.x} y={MACHINE.y} r={150} color={mColor} opacity={Math.max(key, throwsC) * 0.9} />
          <Gear cx={MACHINE.x + 30} cy={MACHINE.y} r={30} turn={drift * 60 * key * (1 - throwsC)} color={mColor} />
          {/* the slot, and the key that goes in it */}
          <rect x={MACHINE.x - MACHINE.w / 2 - 6} y={MACHINE.y - 22} width={14} height={44} rx={4} fill="#06070b" stroke={mColor} strokeWidth={2} />
          {n(scene.keyShow) > 0.01 && (
            <g opacity={n(scene.keyShow) * Math.max(0.35, clamp(key * 1.6))} transform={`translate(${lerp(-24, 0, key)} 0)`}>
              <rect x={MACHINE.x - MACHINE.w / 2 - KEY_W + 40} y={MACHINE.y - 24} width={KEY_W} height={48} rx={10} fill="#0c2a1c" stroke={OK} strokeWidth={3} opacity={key > 0.05 || n(scene.key) > 0 ? 1 : 1} />
              <text x={MACHINE.x - MACHINE.w / 2 - KEY_W / 2 + 16} y={MACHINE.y + 7} fontSize={20} fontFamily={MONO} fontWeight={700} fill={OK} textAnchor="middle">
                sandbox: url
              </text>
            </g>
          )}
          <Txt x={MACHINE.x - 40} y={MACHINE.y + 10} size={28} color={SNIP_LIT} weight={800} opacity={n(scene.throwsLabel)}>
            throws Error
          </Txt>
          <Txt x={LCX} y={410} size={24} color={SNIP_LIT} weight={600} opacity={n(scene.throwsRule)}>
            no sandbox, no flag → throws
          </Txt>
          <Txt x={LCX} y={198} size={30} color={OK} weight={700} opacity={n(scene.safe)}>
            safe by default
          </Txt>
          {/* the one other way: say 'dangerously' */}
          {n(scene.flag) > 0.01 && (
            <g opacity={n(scene.flag)}>
              <rect x={LCX - 205} y={430} width={410} height={44} rx={10} fill="#1a0c0e" stroke={SNIP_LIT} strokeWidth={2.5} strokeDasharray="8 6" />
              <text x={LCX - 190} y={459} fontSize={20} fontFamily={MONO} fontWeight={700} fill="#f0d6d6" xmlSpace="preserve">
                <tspan fill={mixHex('#f0d6d6', SNIP_LIT, n(scene.dangerWord))}>dangerously</tspan>AllowSameOrigin: true
              </text>
            </g>
          )}
        </g>
      )}

      {/* line 2: credentialless, and the two names */}
      {n(scene.credless) > 0.01 && (
        <g opacity={n(scene.credless)}>
          <g transform={`translate(${RCX - 150} 300)`}>
            <CookieIcon cx={0} cy={0} s={60} />
            <Cross cx={0} cy={0} r={34} />
          </g>
          <Txt x={RCX - 90} y={290} size={28} anchor="start" color={SAND_LIT} weight={700}>
            credentialless:
          </Txt>
          <Txt x={RCX - 90} y={326} size={24} anchor="start" color={INK} weight={600}>
            no cookies, no storage
          </Txt>
        </g>
      )}
      <Txt x={LCX} y={lerp(100, 84, n(scene.yourApp))} size={36} anchor="middle" weight={700} opacity={n(scene.yourApp)}>
        your app
      </Txt>
      <Txt x={RCX} y={lerp(100, 84, n(scene.quarantined))} size={36} color={SAND_LIT} weight={700} opacity={n(scene.quarantined)}>
        the quarantined runtime
      </Txt>

      {/* line 3: the filesystem and the messages */}
      <FileTree x={TREE_L.x} y={TREE_L.y} files={TREE} shown={n(scene.treeL)} opacity={Math.min(1, n(scene.treeL) * 2)} accent={TAB_TEXT} />
      <FileTree x={TREE_R.x} y={TREE_R.y} files={TREE} shown={n(scene.treeR)} opacity={Math.min(1, n(scene.treeR) * 2)} accent={SAND_LIT} />
      <Tag x={TREE_L.x + 110} y={TREE_L.y + 118} text="an example" opacity={n(scene.exampleTag) * n(scene.treeL)} />
       <Tag x={1092} y={TREE_R.y - 12} text="an example" opacity={n(scene.exampleTag) * (1 - n(scene.treeL)) * n(scene.treeR)} />
      <Trip u={n(scene.initM)} dir={1} label="init" payload="tree" />
      <Trip u={n(scene.execM)} dir={1} label="execute" w={124} payload="code" />
      <Trip u={n(scene.resM)} dir={-1} label="result" w={118} />
      <Trip u={n(scene.conM)} dir={-1} label="console" w={124} />
      {[0, 1, 2, 3].map((i) => (
        <Trip key={i} u={stag(n(scene.logs), i, 4, 2.2)} dir={-1} label="log" w={70} />
      ))}
      <g>
        <Txt x={WALL_X} y={396} size={26} color={MSG_LIT} opacity={mLabel >= 1 && mLabel < 2 ? 1 : 0}>
          init + filesystem snapshot
        </Txt>
        <Txt x={WALL_X} y={396} size={26} color={MSG_LIT} opacity={mLabel >= 2 && mLabel < 3 ? 1 : 0}>
          execute + code
        </Txt>
        <Txt x={WALL_X} y={396} size={26} color={MSG_LIT} opacity={mLabel >= 3 && mLabel < 4 ? 1 : 0}>
          result · console (one per log line)
        </Txt>
      </g>
      <g opacity={n(scene.mailed)}>
        <rect x={TREE_L.x - 14} y={TREE_L.y - 36} width={262} height={124} rx={14} fill="none" stroke={TAB_TEXT} strokeWidth={2.5} strokeDasharray="7 6" />
        <rect x={TREE_R.x - 14} y={TREE_R.y - 36} width={262} height={124} rx={14} fill="none" stroke={SAND_LIT} strokeWidth={2.5} strokeDasharray="7 6" />
        <Txt x={RCX + 120} y={TREE_R.y + 14} size={26} anchor="middle" color={INK}>
          a copy,
        </Txt>
        <Txt x={RCX + 120} y={TREE_R.y + 46} size={26} anchor="middle" color={INK}>
          not the same
        </Txt>
        <Txt x={RCX + 120} y={TREE_R.y + 78} size={26} anchor="middle" color={INK}>
          files
        </Txt>
      </g>

      {/* line 4: the guard on the app side only */}
      {guard > 0.01 && (
        <g opacity={Math.min(1, guard)}>
          <Glow x={WALL_X - 62} y={HATCH_Y} r={70} color={OK} opacity={0.7} />
          <Shield cx={WALL_X - 62} cy={HATCH_Y} s={64} color={OK} />
        </g>
      )}
      <Trip u={n(scene.goodM)} dir={-1} label="result" w={110} />
      {(() => {
        const u = n(scene.rogue);
        if (u <= 0.001 || u >= 0.999) return null;
        // down from above to the guard, then knocked away and falling
        const hit = 0.45;
        const a = clamp(u / hit);
        const b = clamp((u - hit) / (1 - hit));
        const x = b > 0 ? lerp(WALL_X - 96, 360, b) : lerp(WALL_X - 140, WALL_X - 96, a);
        const y = b > 0 ? lerp(HATCH_Y - 20, 640, b * b) - 90 * Math.sin(b * Math.PI) : lerp(40, HATCH_Y - 20, smooth(a));
        return (
          <g>
            <Envelope cx={x} cy={y} w={100} label="?" color={SNIP_LIT} rot={b * -160} opacity={1 - b * 0.6} />
            {b > 0 && b < 0.5 && <circle cx={WALL_X - 62} cy={HATCH_Y} r={40 + b * 80} fill="none" stroke={SNIP_LIT} strokeWidth={4} opacity={1 - b * 2} />}
          </g>
        );
      })()}
      <g opacity={n(scene.rogueLabel)}>
        <Txt x={300} y={262} size={28} color={SNIP_LIT} weight={700}>
          any other page ✗
        </Txt>
        <Txt x={300} y={296} size={26} color={SNIP_LIT} weight={600}>
          dropped
        </Txt>
      </g>
      <Txt x={LCX} y={452} size={24} color={OK} weight={600} opacity={n(scene.appRule)}>
        app: origin must be the sandbox's
      </Txt>
      {n(scene.openDoor) > 0.01 && (
        <g opacity={n(scene.openDoor)}>
          <rect x={WALL_X + 34} y={HATCH_Y - 34} width={42} height={68} rx={4} fill="none" stroke={SAND_LIT} strokeWidth={3} />
          <path d={`M ${WALL_X + 34} ${HATCH_Y - 34} L ${WALL_X + 64} ${HATCH_Y - 24} L ${WALL_X + 64} ${HATCH_Y + 44} L ${WALL_X + 34} ${HATCH_Y + 34} Z`} fill="#123040" stroke={SAND_LIT} strokeWidth={3} strokeLinejoin="round" />
          <Txt x={RCX + 20} y={392} size={26} color={SAND_LIT} weight={700}>
            sandbox: checks no origin
          </Txt>
        </g>
      )}
      <Trip u={n(scene.star)} dir={-1} label="result" w={110} stamp="*" />
      <Txt x={RCX + 20} y={428} size={24} color={SNIP_LIT} weight={600} opacity={n(scene.starLabel)}>
        replies to '*' (any target)
      </Txt>
      <Txt x={RCX + 20} y={468} size={22} color={INK} weight={500} opacity={n(scene.gap)}>
        any page that embeds it can send it code
      </Txt>

      {/* line 5: the service worker answers fetches from the copied files */}
      {n(scene.server) > 0.01 && (
        <g opacity={n(scene.server)}>
          <rect x={SERVER.x - SERVER.w / 2} y={SERVER.y - SERVER.h / 2} width={SERVER.w} height={SERVER.h} rx={14} fill="#0f2430" stroke={SAND_LIT} strokeWidth={2.5} strokeDasharray="8 5" />
          <Txt x={SERVER.x} y={SERVER.y - 6} size={24} color={INK} weight={600}>
            virtual
          </Txt>
          <Txt x={SERVER.x} y={SERVER.y + 24} size={24} color={INK} weight={600} opacity={1 - n(scene.devWord)}>
            server
          </Txt>
          <Txt x={SERVER.x} y={SERVER.y + 24} size={24} color={INK} weight={600} opacity={n(scene.devWord)}>
            dev server
          </Txt>
        </g>
      )}
      {n(scene.worker) > 0.01 && (
        <g opacity={n(scene.worker)}>
          <Glow x={WORKER.x} y={WORKER.y} r={80} color={MSG_LIT} opacity={0.6 + 0.4 * Math.sin(drift * 3)} />
          <circle cx={WORKER.x} cy={WORKER.y} r={36} fill="#0c2a1c" stroke={MSG_LIT} strokeWidth={4} />
          <Gear cx={WORKER.x} cy={WORKER.y} r={18} turn={drift * 40} color={MSG_LIT} />
          <Txt x={WORKER.x} y={430} size={23} color={MSG_LIT} weight={700}>
            service worker =
          </Txt>
          <Txt x={WORKER.x} y={458} size={23} color={MSG_LIT} weight={600}>
            intercepts fetches
          </Txt>
        </g>
      )}
      {reqOn && (() => {
        // phase 0..1: a fetch comes in from the page and is caught; 1..2: a file comes from the tree, the answer goes back
        const u = reqPhase;
        if (reqFirst) {
          const x = lerp(RW.x + 20, WORKER.x - 44, smooth(u));
          return (
            <g>
              <line x1={RW.x + 14} x2={x} y1={WORKER.y} y2={WORKER.y} stroke={SAND_LIT} strokeWidth={4} strokeDasharray="10 7" />
              <rect x={x - 54} y={WORKER.y - 18} width={58} height={36} rx={8} fill="#123040" stroke={SAND_LIT} strokeWidth={2.5} />
              <text x={x - 25} y={WORKER.y + 8} fontSize={20} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill={SAND_LIT}>
                GET
              </text>
            </g>
          );
        }
        const [fx, fy] = u < 0.5 ? arc(TREE_R.x + 90, TREE_R.y + 30, WORKER.x, WORKER.y - 30, 30, smooth(u * 2)) : [lerp(WORKER.x - 40, RW.x + 30, smooth((u - 0.5) * 2)), WORKER.y];
        return (
          <g>
            <rect x={fx - 16} y={fy - 20} width={32} height={40} rx={4} fill="#1d2a1f" stroke={MSG_LIT} strokeWidth={2.5} />
            <path d={`M ${fx - 8} ${fy - 6} h 16 M ${fx - 8} ${fy + 2} h 16 M ${fx - 8} ${fy + 10} h 10`} stroke={MSG_LIT} strokeWidth={2} />
          </g>
        );
      })()}
      <g opacity={n(scene.answered)}>
        <Txt x={1092} y={270} size={22} color={INK} weight={600}>
          answered from
        </Txt>
        <Txt x={1092} y={296} size={22} color={INK} weight={600}>
          the in-memory files
        </Txt>
      </g>
      <g opacity={n(scene.noSocket)}>
        <Txt x={SERVER.x - 44} y={436} size={26} color={DIM} weight={600}>
          socket
        </Txt>
        <line x1={SERVER.x - 92} x2={SERVER.x + 4} y1={427} y2={427} stroke={SNIP_LIT} strokeWidth={4} strokeLinecap="round" />
      </g>
      <g opacity={n(scene.noPort)}>
        <Txt x={SERVER.x + 60} y={436} size={26} color={DIM} weight={600}>
          port
        </Txt>
        <line x1={SERVER.x + 26} x2={SERVER.x + 94} y1={427} y2={427} stroke={SNIP_LIT} strokeWidth={4} strokeLinecap="round" />
      </g>

      {/* line 6: the three features, lit */}
      <Txt x={WALL_X} y={80} size={30} weight={700} opacity={litWall}>
        a different origin = the wall
      </Txt>
      {n(scene.finalSnip) > 0.01 && (
        <g opacity={Math.min(1, n(scene.finalSnip))} transform={`translate(${RCX} 380) scale(${lerp(0.6, 1, Math.min(1, n(scene.finalSnip)))}) translate(${-SNIP_W / 2} ${-SNIP_H / 2})`}>
          <Snippet x={0} y={0} w={SNIP_W} lines={SNIP_CODE} size={SNIP_SIZE} bars glow={0.5 + 0.4 * Math.sin(drift * 3)} />
        </g>
      )}
      <g opacity={litFrame}>
        <Txt x={RCX} y={238} size={28} color={SAND_LIT} weight={700}>
          credentialless iframe:
        </Txt>
        <Txt x={RCX} y={274} size={28} color={INK} weight={600}>
          code behind it
        </Txt>
      </g>
      {litMsg > 0.01 && <Envelope cx={548} cy={HATCH_Y} w={100} glow={litMsg * (0.7 + 0.3 * Math.sin(drift * 3))} opacity={litMsg} />}
      <g opacity={litMsg}>
        <Txt x={LCX - 30} y={300} size={28} color={MSG_LIT} weight={700}>
          messages:
        </Txt>
        <Txt x={LCX - 30} y={336} size={28} color={INK} weight={600}>
          the channel it uses
        </Txt>
      </g>
    </Camera>
  );
}

export const vizScene = () => scene;
