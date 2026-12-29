// React Server Components, chapter 5: the wire runs backwards — one big Counter inside a loop. Server on the left,
// browser on the right; the top lane carries the tape rightwards, the bottom lane carries the call leftwards.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import { Arch, C, CastDefs, CounterButton, Cross, Cursor, Database, FileCard, FlightText, FONT, Padlock, Pill, Ripple, TEXT, Txt, clamp01, lerp, monoW, seg } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'react-server-components-5';

// --- layout ---------------------------------------------------------------------------------------------------------
const SRV = { x: 60, y: 110, w: 280, h: 360 };
const BRW = { x: 940, y: 110, w: 280, h: 360 };
const L0 = SRV.x + SRV.w; // 340: where the lanes leave the server
const L1 = BRW.x; // 940: where the lanes enter the browser
const TOP = 150;
const BOT = 430;
const HOME = { x: 640, y: 290, s: 1.5 };
const SIDE = { x: 680, y: 225, s: 1.05 };
const PILL = { x: 875, y: 222 };
const PHONE = { x: 875, y: 300 };
const CARD = { x: 200, y: 270, w: 240, h: 170 };
const FN = { x: 92, y: 282, w: 216, h: 50 };
const MAN = { x: 452, y: 262, w: 210, h: 120 };
const DB = { x: 200, y: 418 };
const ARCH = { x: 600, foot: 470, w: 170, h: 180 };
const ROW0 = '0:["$","div",null,{…["$","$L2",null,{"n":"$@5"}],"$L1"]}]';
const TAPE9 = { x: 110, y: 262, w: 1060, h: 92 };

// --- timeline -------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const to = (c: ReturnType<typeof ch>, v: number, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, v, { at, dur, ease: e });

  // the hero is there at once
  const hero = ch('hero');
  to(hero, 1, 0, 0.45);

  // the counter's place: home in the middle, aside while the gate and the server are busy
  const cx = ch('cx', HOME.x);
  const cy = ch('cy', HOME.y);
  const cs = ch('cs', HOME.s);
  const moveCounter = (p: { x: number; y: number; s: number }, at: number) => {
    to(cx, p.x, at, 1.0, ease.move);
    to(cy, p.y, at, 1.0, ease.move);
    to(cs, p.s, at, 1.0, ease.move);
  };

  // line 0: everything so far flowed right; then the interface talks back
  const topLit = ch('topLit');
  to(topLit, 1, voice.on(0, 'flowed') - 0.1, 0.6);
  const s2cO = ch('s2cO');
  to(s2cO, 1, voice.on(0, 'server to client'), 0.5);
  const pulses = ch('pulses');
  to(pulses, 1, voice.on(0, 'described') - 0.1, voice.on(0, 'woken') + 0.4 - (voice.on(0, 'described') - 0.1), ease.linear);
  const woke = ch('woke');
  to(woke, 1, voice.on(0, 'woken'), 0.5);
  const tap0 = ch('tap0');
  to(tap0, 1, voice.on(0, 'interfaces') - 0.6, 0.6, ease.move);
  to(tap0, 2, voice.on(0, 'talk back'), 0.3, ease.linear);
  to(tap0, 3, voice.on(0, 'talk back') + 0.3, 0.9, ease.linear);
  to(tap0, 4, voice.at(1) - 0.2, 0.5, ease.enter);
  const bend = ch('bend');
  to(bend, 1, voice.on(0, 'talk back'), 1.6, ease.draw);
  const c2sO = ch('c2sO');
  to(c2sO, 1, voice.on(0, 'consequences'), 0.5);
  const qO = ch('qO');
  to(qO, 1, voice.on(0, 'on the server'), 0.4, ease.pop);
  [s2cO, c2sO].forEach((c) => to(c, 0, voice.at(1) - 0.2));
  to(bend, 0, voice.at(1) + 0.2);

  // line 1: the actions file, 'use server', a locked function, and a stamped reference that crosses instead
  const cardO = ch('cardO');
  to(cardO, 1, voice.on(1, 'file of actions'), 0.6);
  to(qO, 0, voice.on(1, 'file of actions'), 0.4);
  const useO = ch('useO');
  to(useO, 1, voice.on(1, 'use server'), 0.5, ease.pop);
  const fnO = ch('fnO');
  to(fnO, 1, voice.on(1, 'increment function'), 0.5);
  const lock = ch('lock');
  to(lock, 1, voice.on(1, 'never leaves'), 0.6, ease.pop);
  const pillX = ch('pillX', L0);
  const pillY = ch('pillY', TOP);
  const pillO = ch('pillO');
  to(pillO, 1, voice.on(1, 'stamped reference') - 0.1, 0.4);
  to(pillX, PILL.x, voice.on(1, 'stamped reference'), voice.on(1, 'body') - voice.on(1, 'stamped reference'), ease.move);
  const nameO = ch('nameO');
  to(nameO, 1, voice.on(1, 'a name'), 0.5);
  to(nameO, 0, voice.at(2) - 0.1);
  const exO = ch('exO');
  to(exO, 1, voice.on(1, 'stamped reference'), 0.5);

  // line 2: a marker and a number — a phone number for a function; calling the stub phones the server
  to(pillY, PILL.y, voice.on(2, 'gets'), 0.8, ease.move);
  const dollar = ch('dollar');
  to(dollar, 1, voice.on(2, 'marker'), 0.3);
  to(dollar, 2, voice.on(2, 'number'), 0.3);
  to(dollar, 3, voice.on(2, 'phone number') - 0.1, 0.3);
  const phoneO = ch('phoneO');
  to(phoneO, 1, voice.on(2, 'phone number'), 0.5, ease.pop);
  const phoneLbl = ch('phoneLbl');
  to(phoneLbl, 1, voice.on(2, 'phone number'), 0.5);
  to(phoneLbl, 0, voice.at(3) - 0.1);
  const ring = ch('ring');
  to(ring, 1, voice.on(2, 'calling the stub'), 0.4);
  const waves = ch('waves');
  to(waves, 2, voice.on(2, 'calling the stub'), 2.4, ease.linear);
  const line2 = ch('line2');
  to(line2, 1, voice.on(2, 'phones the server'), 1.4, ease.draw);
  const callO = ch('callO');
  to(callO, 1, voice.on(2, 'phones the server'), 0.5);
  [ring, line2, callO].forEach((c) => to(c, 0, voice.end(2) + 0.2));

  // line 3: click; the stub gathers its arguments and dials; a tiny packet leaves; no route handler
  const tap3 = ch('tap3');
  to(tap3, 1, voice.on(3, 'click') - 0.5, 0.5, ease.move);
  to(tap3, 2, voice.on(3, 'counter'), 0.3, ease.linear);
  to(tap3, 3, voice.on(3, 'counter') + 0.3, 0.9, ease.linear);
  to(tap3, 4, voice.on(3, 'gathers') + 0.3, 0.5);
  const gather = ch('gather');
  to(gather, 1, voice.on(3, 'gathers'), 0.8, ease.move);
  to(waves, 4, voice.on(3, 'dials'), 2.0, ease.linear);
  to(ring, 1, voice.on(3, 'dials'), 0.3);
  to(ring, 0, voice.on(3, 'leaves') + 0.8);
  const pk = ch('pk', L1 - 20);
  const pkO = ch('pkO');
  to(pkO, 1, voice.on(3, 'leaves') - 0.1, 0.4);
  to(pk, 770, voice.on(3, 'leaves'), 1.8, ease.move);
  const idG = ch('idG');
  to(idG, 1, voice.on(3, 'an id'), 0.4);
  const argG = ch('argG');
  to(argG, 1, voice.on(3, 'payload'), 0.4);
  const pkLbl = ch('pkLbl');
  to(pkLbl, 1, voice.on(3, 'an id') - 0.1, 0.5);
  const routeO = ch('routeO');
  to(routeO, 1, voice.on(3, 'no route') - 0.1, 0.4);
  const routeX = ch('routeX');
  to(routeX, 1, voice.on(3, 'route handler'), 0.6, ease.draw);
  [pkLbl, routeO, idG, argG].forEach((c) => to(c, 0, voice.end(3) + 0.2));

  // line 4: the same gate, in reverse; data by value; a client function refused
  moveCounter(SIDE, voice.at(4) - 0.2);
  const archO = ch('archO');
  to(archO, 1, voice.on(4, 'customs gate') - 0.1, 0.6, ease.pop);
  const archS = ch('archS');
  to(pk, ARCH.x + 100, voice.on(4, 'walk'), 1.2, ease.move);
  const rev = ch('rev');
  to(rev, 1, voice.on(4, 'reverse'), 0.5);
  to(pk, 420, voice.on(4, 'by value') - 0.3, 1.4, ease.move);
  to(archS, 1, voice.on(4, 'by value') - 0.1, 0.3);
  const valO = ch('valO');
  to(valO, 1, voice.on(4, 'by value'), 0.5);
  const items = ['a number', 'a form', 'a file'].map((w, k) => {
    const c = ch(`item${k}`);
    to(c, 1, voice.on(4, w), 1.4, ease.linear);
    return c;
  });
  to(archS, 0, voice.on(4, 'smuggle'), 0.3);
  to(valO, 0, voice.on(4, 'smuggle'), 0.4);
  const fx = ch('fx', 880);
  const fO = ch('fO');
  to(fO, 1, voice.on(4, 'smuggle') - 0.1, 0.4);
  to(fx, ARCH.x + 98, voice.on(4, 'smuggle'), voice.on(4, 'call') - voice.on(4, 'smuggle') + 0.2, ease.move);
  to(archS, -1, voice.on(4, 'refuses'), 0.25);
  to(fx, 830, voice.on(4, 'refuses'), 0.6, ease.move);
  const errO = ch('errO');
  to(errO, 1, voice.on(4, 'refuses'), 0.5, ease.pop);
  [archO, errO, fO, rev].forEach((c) => to(c, 0, voice.end(4) + 0.2));
  to(archS, 0, voice.end(4) + 0.2);

  // line 5: on the server — decoded, looked up in a manifest, increment runs next to the data, 43
  tl.tween(cam, { x: 640, y: 320, k: 1.04 }, { at: voice.at(5) - 0.2, dur: 1.2, ease: ease.move });
  to(exO, 0, voice.at(5) - 0.2, 0.4);
  const decO = ch('decO');
  to(decO, 1, voice.on(5, 'decoded'), 0.5);
  const dec = ch('dec');
  to(dec, 1, voice.on(5, 'decoded') + 0.2, 0.9, ease.move);
  const manO = ch('manO');
  to(manO, 1, voice.on(5, 'looked up') - 0.1, 0.5, ease.pop);
  const look = ch('look');
  to(look, 1, voice.on(5, 'manifest'), 0.6, ease.move);
  const run = ch('run');
  to(run, 1, voice.on(5, 'real increment'), 0.9, ease.move);
  to(lock, 0, voice.on(5, 'real increment'), 0.5);
  const runs = ch('runs');
  to(runs, 1, voice.on(5, 'runs'), 0.4);
  const dbO = ch('dbO');
  to(dbO, 1, voice.on(5, 'data') - 0.1, 0.5, ease.pop);
  const closure = ch('closure');
  to(closure, 1, voice.on(5, 'closures'), 0.7, ease.draw);
  const resO = ch('resO');
  to(resO, 1, voice.on(5, 'forty three') - 0.1, 0.5, ease.pop);
  [decO, manO, resO, closure, runs].forEach((c) => to(c, 0, voice.end(5) + 0.3));
  to(dbO, 0, voice.end(5) + 0.3);
  to(lock, 1, voice.end(5) + 0.3, 0.5);
  to(exO, 1, voice.at(6) + 0.6, 0.4);

  // line 6: another Flight stream comes back — return value and a fresh root — its own table, swapped in
  tl.tween(cam, CAMERA_HOME, { at: voice.at(6) - 0.2, dur: 1.2, ease: ease.move });
  moveCounter(HOME, voice.at(6) - 0.2);
  const tape6 = ch('tape6');
  to(tape6, 1, voice.on(6, 'response'), 2.6, ease.linear);
  const flightO = ch('flightO');
  to(flightO, 1, voice.on(6, 'another flight stream'), 0.5);
  const retX = ch('retX');
  to(retX, 1, voice.on(6, 'return value') - 0.1, 1.8, ease.move);
  const rootX = ch('rootX');
  to(rootX, 1, voice.on(6, 'freshly') - 0.1, 1.6, ease.move);
  const tableO = ch('tableO');
  to(tableO, 1, voice.on(6, 'its own'), 0.8, ease.linear);
  const swap = ch('swap');
  to(swap, 1, voice.on(6, 'swapped') - 0.1, 0.8, ease.move);
  const count = ch('count');
  to(count, 1, voice.on(6, 'into the tree') - 0.1, 0.5, ease.pop);
  [flightO, tableO].forEach((c) => to(c, 0, voice.end(6) + 0.3));
  to(tape6, 2, voice.end(6) + 0.3, 1.0);

  // line 7: scripting off — the form still posts; a hidden field names the action; the page re-renders
  const jsOff = ch('jsOff');
  to(jsOff, 1, voice.on(7, 'scripting off') - 0.1, 0.5, ease.move);
  const formX = ch('formX');
  to(formX, 1, voice.on(7, 'form still posts'), 1.6, ease.move);
  const hidO = ch('hidO');
  to(hidO, 1, voice.on(7, 'hidden field'), 0.5);
  const hidRing = ch('hidRing');
  to(hidRing, 1, voice.on(7, 'action id'), 0.6, ease.draw);
  to(formX, 2, voice.on(7, 'server finds') - 0.1, 0.8, ease.move);
  const find = ch('find');
  to(find, 1, voice.on(7, 'finds the function'), 0.6, ease.pop);
  const rerender = ch('rerender');
  const tRe = to(rerender, 1, voice.on(7, 'page re-renders') - 0.2, 1.2, ease.move);
  const landR = ch('landR');
  to(landR, 1, tRe, 0.7, ease.move);
  const newPage = ch('newPage');
  to(newPage, 1, tRe + 0.5, 0.3);
  to(newPage, 0, voice.end(7) + 0.3);
  const worksO = ch('worksO');
  to(worksO, 1, voice.on(7, 'nothing needs'), 0.5);
  [jsOff, hidO, hidRing, find, worksO].forEach((c) => to(c, 0, voice.end(7) + 0.3));
  to(exO, 0, voice.end(7) + 0.3);

  // line 8: step back — the whole contract on the loop
  tl.tween(cam, { x: 640, y: 330, k: 0.97 }, { at: voice.on(8, 'step'), dur: 1.6, ease: ease.move });
  const oneO = ch('oneO');
  to(oneO, 1, voice.on(8, 'one program'), 0.6);
  to(oneO, 0, voice.on(8, 'descriptions') - 0.3, 0.6);
  const twoO = ch('twoO');
  to(twoO, 1, voice.on(8, 'two computers'), 0.5);
  to(twoO, 0, voice.on(8, 'descriptions') - 0.3, 0.6);
  const descO = ch('descO');
  to(descO, 1, voice.on(8, 'descriptions'), 0.5);
  const codeO = ch('codeO');
  to(codeO, 1, voice.on(8, 'code travels'), 0.5);
  const callsO = ch('callsO');
  to(callsO, 1, voice.on(8, 'calls travel'), 0.5);
  const band = ch('band');
  to(band, 1, voice.on(8, 'nothing crosses'), 0.6);
  to(band, 0.4, voice.on(8, 'nothing crosses') + 1.2, 1.0);

  // line 9: the loop folds into one row of real tape, a contract, read the tape
  const fold = ch('fold');
  to(fold, 1, voice.on(9, 'react') - 0.1, 1.3, ease.move);
  tl.tween(cam, CAMERA_HOME, { at: voice.on(9, 'react') - 0.1, dur: 1.3, ease: ease.move });
  const tape9 = ch('tape9');
  to(tape9, 1, voice.on(9, 'two computers') - 0.4, 0.8, ease.move);
  const type9 = ch('type9');
  to(type9, ROW0.length, voice.on(9, 'two computers'), 1.8, ease.linear);
  const docO = ch('docO');
  to(docO, 1, voice.on(9, 'serialization') - 0.1, 0.6, ease.pop);
  const sign = ch('sign');
  to(sign, 1, voice.on(9, 'contract'), 0.8, ease.draw);
  const readO = ch('readO');
  to(readO, 1, voice.on(9, 'read the tape') - 0.1, 0.5);
  const head = ch('head');
  to(head, 1, voice.on(9, 'read the tape') - 0.1, Math.min(2.0, voice.duration - 0.9 - (voice.on(9, 'read the tape') - 0.1)), ease.move);

  return {
    tl, cam, life, hero, cx, cy, cs, topLit, s2cO, pulses, woke, tap0, bend, c2sO, qO, cardO, useO, fnO, lock, pillX, pillY, pillO, nameO, exO,
    dollar, phoneO, phoneLbl, ring, waves, line2, callO, tap3, gather, pk, pkO, idG, argG, pkLbl, routeO, routeX, archO, archS, rev, valO, items,
    fx, fO, errO, decO, dec, manO, look, run, runs, dbO, closure, resO, tape6, flightO, retX, rootX, tableO, swap, count, jsOff, formX, hidO,
    hidRing, find, rerender, landR, newPage, worksO, oneO, twoO, descO, codeO, callsO, band, fold, tape9, type9, docO, sign, readO, head,
  };
}
const scene = buildScene();

// --- render ---------------------------------------------------------------------------------------------------------

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const g = (c: (typeof S)['hero']) => s.get(c);
  const t = g(S.life) * voice.duration;
  const hero = g(S.hero);
  const fold = g(S.fold);
  const jsOff = g(S.jsOff);
  const topLit = g(S.topLit);
  const callsLit = Math.max(g(S.pkO) * (1 - g(S.dec)), clamp01(g(S.formX)) * (g(S.formX) < 2 ? 1 : 0), g(S.callsO), g(S.bend) * 0.6);
  const band = g(S.band);
  const cx = g(S.cx);
  const cy = g(S.cy);
  const cs = g(S.cs);
  const bodyO = hero * (1 - fold);

  // the counter's press, from both taps
  const tapPress = (v: number) => (v > 2 && v < 3 ? Math.sin((v - 2) * Math.PI) : 0);
  const press = Math.max(tapPress(g(S.tap0)), tapPress(g(S.tap3)));
  const countPop = 1 + 0.12 * Math.sin(Math.PI * g(S.count));
  const hidden = g(S.hidO);

  return (
    <Camera {...s.get(S.cam)}>
      <CastDefs id={ID} />

      <g opacity={bodyO} transform={`translate(640 300) scale(${1 - 0.25 * fold} ${1 - 0.85 * fold}) translate(-640 -300)`}>
        {/* the lanes */}
        <Lane y={TOP} dir={1} lit={Math.max(topLit, band)} t={t} color={C.tapeHi} white={band} />
        <Lane y={BOT} dir={-1} lit={Math.max(callsLit, band)} t={t} color={C.browserHi} white={band} />

        {/* line 0: pages flowing right, then a click bending back */}
        {[0, 1, 2].map((k) => {
          const u = seg(g(S.pulses), k * 0.27, k * 0.27 + 0.45);
          if (u <= 0.01 || u >= 0.99) return null;
          return <rect key={k} x={lerp(L0, L1 - 50, u)} y={TOP - 13} width={50} height={26} rx={6} fill={C.tape} stroke={C.tapeHi} strokeWidth={2} />;
        })}
        {g(S.bend) > 0.01 && (
          <g opacity={g(S.bend)}>
            <path d={`M${L1 - 10} ${PHONE.y + 40} C ${L1 - 10} ${BOT} ${L1 - 40} ${BOT} ${L1 - 80} ${BOT} H ${lerp(L1 - 80, 600, g(S.bend))}`} fill="none" stroke={C.browserHi} strokeWidth={5} strokeLinecap="round" strokeDasharray="12 9" strokeDashoffset={t * 30} />
            <path d={`M${lerp(L1 - 80, 600, g(S.bend)) + 16} ${BOT - 12} l-16 12 l16 12`} fill="none" stroke={C.browserHi} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        <Txt x={640} y={TOP - 46} text="server → client" size={30} weight={800} color={C.tapeHi} o={g(S.s2cO)} />
        <Txt x={640} y={BOT + 56} text="client → server?" size={30} weight={800} color={C.browserHi} o={g(S.c2sO)} />

        {/* the server */}
        <ServerBox t={t} lit={g(S.twoO) + band * 0.5} />
        <Txt x={SRV.x + SRV.w / 2} y={SRV.y + 240} text="?" size={96} weight={800} color={C.markerHi} o={g(S.qO)} />
        {g(S.cardO) > 0.01 && (
          <g opacity={g(S.cardO)}>
            <FileCard x={CARD.x} y={CARD.y} w={CARD.w} h={CARD.h} color={C.serverHi} />
            <Txt x={CARD.x - CARD.w / 2 + 18} y={CARD.y - 52} text="actions.js" size={22} weight={700} anchor="start" color={C.muted} />
            <Txt x={CARD.x} y={CARD.y - 14} text="'use server'" size={26} mono weight={800} color={C.markerHi} o={g(S.useO)} />
            <g opacity={g(S.fnO)}>
              <rect x={FN.x} y={FN.y} width={FN.w} height={FN.h} rx={10} fill={g(S.runs) > 0.5 ? '#14324a' : '#18222f'} stroke={g(S.runs) > 0.01 ? C.serverHi : '#6c7d93'} strokeWidth={2 + 2 * g(S.runs) + 2 * g(S.find)} />
              {(g(S.runs) > 0.01 || g(S.find) > 0.01) && <ellipse cx={FN.x + FN.w / 2} cy={FN.y + FN.h / 2} rx={150} ry={70} fill={`url(#${ID}-gS)`} opacity={Math.max(g(S.runs), g(S.find))} />}
              <Txt x={FN.x + 12} y={FN.y + 33} text="increment(n)" size={22} mono weight={700} anchor="start" color="#e7eef8" />
              <Padlock x={FN.x + FN.w - 22} y={FN.y + 22} s={0.62} closed={g(S.lock)} />
            </g>
          </g>
        )}
        {g(S.find) > 0.01 && (
          <g opacity={g(S.find)}>
            <rect x={FN.x - 8 - 6 * (1 - g(S.find))} y={FN.y - 8 - 6 * (1 - g(S.find))} width={FN.w + 16 + 12 * (1 - g(S.find))} height={FN.h + 16 + 12 * (1 - g(S.find))} rx={14} fill="none" stroke={C.markerHi} strokeWidth={4} />
          </g>
        )}
        <Database id={ID} x={DB.x} y={DB.y} s={0.62} o={g(S.dbO)} glow={g(S.closure)} />
        {g(S.closure) > 0.01 && (
          <path d={`M${FN.x + FN.w / 2} ${FN.y + FN.h} V${DB.y - 26}`} stroke={C.serverHi} strokeWidth={4} pathLength={1} strokeDasharray={`${g(S.closure)} 1`} />
        )}

        {/* the browser: a small page, lit once woken; scripting switch; its own new table */}
        <BrowserBox t={t} woke={g(S.woke)} lit={g(S.twoO) + band * 0.5} jsOff={jsOff} />
        {g(S.tableO) > 0.01 &&
          [0, 1, 2, 3].map((k) => {
            const u = clamp01(g(S.tableO) * 5 - k);
            return (
              <g key={k} opacity={u} transform={`translate(${BRW.x + 46 + k * 62} ${BRW.y + 300}) scale(${0.7 + 0.3 * u})`}>
                <rect x={-24} y={-24} width={48} height={48} rx={9} fill="#0f3527" stroke={C.tapeHi} strokeWidth={2.5} />
                <path d="M-9 1 l6 6 l12 -13" fill="none" stroke={C.tapeHi} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        <Txt x={BRW.x + BRW.w / 2} y={BRW.y + BRW.h + 40} text="new table, new root" size={26} weight={800} color={C.tapeHi} o={g(S.tableO)} />
        <Txt x={BRW.x + BRW.w / 2} y={BRW.y + BRW.h + 40} text="JavaScript: off" size={28} weight={800} color={C.errorHi} o={jsOff} />

        {/* the counter, big, inside the loop */}
        <ellipse cx={cx} cy={cy + 6} rx={220 * cs / 1.5} ry={120 * cs / 1.5} fill={`url(#${ID}-gB)`} opacity={0.55 + 0.3 * Math.sin(Math.PI * g(S.count))} />
        <CounterButton id={ID} x={cx} y={cy} s={cs * countPop} count={g(S.count) > 0.5 ? 43 : 42} press={press} />
        {/* the hidden field under the form */}
        {hidden > 0.01 && (
          <g opacity={hidden}>
            <rect x={cx - 104} y={cy + 78} width={208} height={36} rx={8} fill="#141b26" stroke={C.markerHi} strokeWidth={2} strokeDasharray="7 6" />
            <text x={cx - 92} y={cy + 103} fontSize={22} fontWeight={700} fill={C.markerHi} style={{ fontFamily: FONT.mono }}>
              $ACTION_ID_…
            </text>
            <Txt x={cx - 132} y={cy + 103} text="hidden field:" size={26} weight={800} anchor="end" color={TEXT} />
            <ellipse cx={cx} cy={cy + 96} rx={118} ry={27} fill="none" stroke={C.markerHi} strokeWidth={3} pathLength={1} strokeDasharray={`${g(S.hidRing)} 1`} />
          </g>
        )}
        <Txt x={640} y={594} text="$h4 and 42 are examples" size={22} weight={600} color={C.muted} o={g(S.exO) * clamp01(g(S.pillO) * 2)} />
        <Txt x={640} y={594} text="42 is an example" size={22} weight={600} color={C.muted} o={hero * (1 - g(S.pillO))} />

        {/* the stub: a handset tied to the counter, and the reference pill */}
        {g(S.phoneO) > 0.01 && (
          <g opacity={g(S.phoneO) * (1 - 0.6 * jsOff)}>
            <path d={`M${cx + 110 * cs} ${cy + 4} C ${cx + 130 * cs} ${cy + 30} ${PHONE.x - 50} ${PHONE.y + 30} ${PHONE.x - 26} ${PHONE.y + 8}`} fill="none" stroke={C.browserHi} strokeWidth={3} strokeOpacity={0.7} />
            <Handset x={PHONE.x} y={PHONE.y} s={1} ring={g(S.ring)} t={t} off={jsOff} />
            {[0, 1, 2].map((k) => {
              const w = g(S.waves);
              const u = w > 0 && w < 4 ? (w * 1.5 - k * 0.33) % 1 : -1;
              if (u <= 0 || w >= 4 || jsOff > 0.5) return null;
              return <path key={k} d={arcPath(PHONE.x, PHONE.y, 34 + 40 * u, -0.9, 0.9)} fill="none" stroke={C.markerHi} strokeWidth={4} opacity={(1 - u) * 0.9} />;
            })}
          </g>
        )}
        {g(S.line2) > 0.01 && (
          <path d={`M${PHONE.x} ${PHONE.y + 36} V${BOT - 26} Q${PHONE.x} ${BOT - 12} ${PHONE.x - 20} ${BOT - 12} H${L0 + 10}`} fill="none" stroke={C.markerHi} strokeWidth={3} pathLength={1} strokeDasharray={`${g(S.line2)} 1`} opacity={0.85} />
        )}
        <Pill x={g(S.pillX)} y={g(S.pillY) + 10} text="$h4" size={30} anchor="middle" glow={g(S.dollar) > 0.5 ? 1 : 0} o={g(S.pillO) * (1 - 0.6 * jsOff) * (1 - g(S.descO))} />
        {g(S.dollar) > 0.5 && g(S.dollar) < 3 && (
          <rect x={g(S.pillX) - monoW(3, 30) / 2 - 4 + (g(S.dollar) > 1.5 ? monoW(2, 30) : 0)} y={g(S.pillY) - 22} width={monoW(1, 30) + 8} height={40} rx={8} fill="none" stroke="#fff3d0" strokeWidth={3} />
        )}
        <Txt x={640} y={TOP - 46} text="a name, not a body" size={30} weight={800} color={C.markerHi} o={g(S.nameO)} />
        <Txt x={640} y={TOP - 46} text="$h4 = a phone number" size={30} weight={800} color={C.markerHi} o={g(S.phoneLbl)} />
        <Txt x={640} y={BOT + 56} text="call(id, args)" size={28} mono weight={800} color={C.markerHi} o={g(S.callO)} />

        {/* the gathered argument, flying from the counter to the stub */}
        {g(S.gather) > 0.01 && g(S.gather) < 0.99 && (
          <Txt x={lerp(cx + 70, PHONE.x, g(S.gather))} y={lerp(cy + 12, PHONE.y - 40, g(S.gather)) - Math.sin(Math.PI * g(S.gather)) * 50} text="42" size={30} mono weight={800} color={C.markerHi} />
        )}

        {/* the packet: an id and a payload */}
        {g(S.pkO) > 0.01 && <Packet x={g(S.pk)} dec={g(S.dec)} look={g(S.look)} run={g(S.run)} o={g(S.pkO)} idG={g(S.idG)} argG={g(S.argG)} />}
        <Txt x={770} y={BOT + 56} text="id + [42]" size={28} mono weight={800} color={C.browserHi} o={g(S.pkLbl)} />
        {g(S.routeO) > 0.01 && (
          <g opacity={g(S.routeO)}>
            <rect x={360} y={BOT + 30} width={210} height={50} rx={10} fill="#141b26" stroke={C.muted} strokeWidth={2} strokeDasharray="8 6" />
            <Txt x={465} y={BOT + 64} text="route handler" size={24} weight={700} color={C.muted} />
            <Cross x={465} y={BOT + 55} r={24} u={g(S.routeX)} />
          </g>
        )}

        {/* line 4: the gate lying across the bottom lane */}
        <Arch id={ID} x={ARCH.x} y={ARCH.foot} w={ARCH.w} h={ARCH.h} o={g(S.archO)} state={g(S.archS)} />
        {g(S.rev) > 0.01 &&
          [0, 1, 2].map((k) => (
            <path key={k} d={`M${ARCH.x + 22 - k * 22} ${BOT - 66} l-14 12 l14 12`} fill="none" stroke={C.tapeHi} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={g(S.rev) * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 6 - k)))} />
          ))}
        {S.items.map((c, k) => {
          const u = g(c);
          if (u <= 0.01 || u >= 0.99) return null;
          const x = lerp(800, 480, u);
          return (
            <g key={k} opacity={clamp01(u * 6) * clamp01((1 - u) * 5)}>
              <ValueIcon kind={k} x={x} y={BOT} />
            </g>
          );
        })}
        <Txt x={ARCH.x} y={BOT + 76} text="data: by value" size={28} weight={800} color={C.tapeHi} o={g(S.valO)} />
        {g(S.fO) > 0.01 && (
          <g opacity={g(S.fO)}>
            <circle cx={g(S.fx)} cy={BOT} r={24} fill={C.browserDeep} stroke={C.browserHi} strokeWidth={3} />
            <Txt x={g(S.fx)} y={BOT + 11} text="ƒ" size={32} weight={800} color={C.browserHi} />
            <Cross x={g(S.fx)} y={BOT} r={20} u={g(S.errO)} />
          </g>
        )}
        {g(S.errO) > 0.01 && (
          <g opacity={g(S.errO)}>
            <rect x={ARCH.x - 250} y={BOT + 46} width={500} height={92} rx={14} fill="#2a1312" stroke={C.errorHi} strokeWidth={2.5} />
            <Txt x={ARCH.x} y={BOT + 82} text="Client Functions cannot be" size={24} weight={700} color="#ffd9d4" />
            <Txt x={ARCH.x} y={BOT + 116} text="passed directly to Server Functions." size={24} weight={700} color="#ffd9d4" />
          </g>
        )}

        {/* line 5: decode, manifest, result */}
        <Txt x={420} y={BOT + 60} text="decodeReply" size={26} mono weight={800} color={C.serverHi} o={g(S.decO)} />
        {g(S.manO) > 0.01 && (
          <g opacity={g(S.manO)} transform={`translate(${MAN.x} ${MAN.y}) scale(${0.9 + 0.1 * Math.min(1.1, g(S.manO))}) translate(${-MAN.x} ${-MAN.y})`}>
            <rect x={MAN.x - MAN.w / 2} y={MAN.y - MAN.h / 2 + 6} width={MAN.w} height={MAN.h} rx={12} fill="#000" opacity={0.35} />
            <rect x={MAN.x - MAN.w / 2} y={MAN.y - MAN.h / 2} width={MAN.w} height={MAN.h} rx={12} fill="#16202d" stroke={C.serverHi} strokeWidth={2.5} />
            <Txt x={MAN.x - MAN.w / 2 + 14} y={MAN.y - 30} text="manifest" size={22} weight={800} anchor="start" color={C.serverHi} />
            <rect x={MAN.x - MAN.w / 2 + 8} y={MAN.y - 8} width={MAN.w - 16} height={32} rx={6} fill={C.serverHi} opacity={0.18 * g(S.look)} />
            <text x={MAN.x - MAN.w / 2 + 14} y={MAN.y + 15} fontSize={20} fontWeight={700} fill="#e7eef8" style={{ fontFamily: FONT.mono }}>
              $h4 → increment
            </text>
            <Txt x={MAN.x - MAN.w / 2 + 14} y={MAN.y + 46} text="…" size={22} weight={700} anchor="start" color={C.muted} />
          </g>
        )}
        {g(S.look) > 0.01 && g(S.manO) > 0.01 && (
          <path d={`M${MAN.x - MAN.w / 2} ${MAN.y + 8} C ${MAN.x - MAN.w / 2 - 40} ${MAN.y + 8} ${FN.x + FN.w + 30} ${FN.y + 25} ${FN.x + FN.w} ${FN.y + 25}`} fill="none" stroke={C.serverHi} strokeWidth={3.5} pathLength={1} strokeDasharray={`${g(S.look)} 1`} opacity={g(S.manO)} />
        )}
        <Txt x={352} y={BOT - 54} text="increment(42) = 43" size={26} mono weight={800} anchor="start" color={C.tapeHi} o={g(S.resO)} />
        <Txt x={352} y={BOT - 26} text="42, 43: examples" size={20} weight={600} anchor="start" color={C.muted} o={g(S.resO)} />

        {/* line 6: the reply is another Flight stream */}
        {g(S.tape6) > 0.01 && g(S.tape6) < 2 && (
          <g opacity={g(S.tape6) <= 1 ? 1 : 2 - g(S.tape6)}>
            <rect x={L0} y={TOP - 18} width={(L1 - L0) * Math.min(1, g(S.tape6))} height={36} rx={8} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeWidth={2} />
            {Array.from({ length: 14 }, (_, k) => {
              const x = L0 + 20 + k * 42 + ((t * 40) % 42);
              if (x > L0 + (L1 - L0) * Math.min(1, g(S.tape6)) - 14) return null;
              return <circle key={k} cx={x} cy={TOP - 10} r={2.5} fill={C.tapeHi} opacity={0.6} />;
            })}
          </g>
        )}
        <Txt x={640} y={TOP - 46} text="a new Flight stream" size={30} weight={800} color={C.tapeHi} o={g(S.flightO)} />
        {g(S.retX) > 0.01 && g(S.retX) < 0.99 && (
          <g transform={`translate(${lerp(L0 + 110, L1 - 20, g(S.retX))} ${TOP})`} opacity={clamp01((1 - g(S.retX)) * 8)}>
            <rect x={-112} y={-20} width={224} height={40} rx={10} fill="#0f3527" stroke={C.tapeHi} strokeWidth={2.5} />
            <Txt x={0} y={8} text="return value: 43" size={24} weight={800} color="#e9fff5" />
          </g>
        )}
        {g(S.rootX) > 0.01 && g(S.rootX) < 0.99 && <MiniPage x={lerp(L0 + 40, L1 - 20, g(S.rootX))} y={TOP} s={0.8} o={clamp01((1 - g(S.rootX)) * 8)} />}
        {g(S.swap) > 0.01 && g(S.swap) < 0.99 && (
          <MiniPage x={lerp(BRW.x + BRW.w / 2, cx, g(S.swap))} y={lerp(BRW.y + 210, cy, g(S.swap)) - Math.sin(Math.PI * g(S.swap)) * 70} s={0.8 + 1.2 * g(S.swap)} o={clamp01((1 - g(S.swap)) * 4)} />
        )}

        {/* line 7: the form posts with scripting off; the page comes back */}
        {g(S.formX) > 0.01 && g(S.formX) < 1.99 && (
          <g transform={`translate(${g(S.formX) <= 1 ? lerp(L1 - 30, 720, g(S.formX)) : lerp(720, L0 + 30, g(S.formX) - 1)} ${BOT})`} opacity={g(S.formX) < 1.8 ? 1 : (2 - g(S.formX)) * 5}>
            <ValueIcon kind={1} x={0} y={0} />
          </g>
        )}
        {g(S.rerender) > 0.01 && g(S.landR) < 0.99 && (
          <MiniPage
            x={lerp(lerp(L0 + 40, L1 - 20, g(S.rerender)), BRW.x + BRW.w / 2, g(S.landR))}
            y={lerp(TOP, BRW.y + 150, g(S.landR))}
            s={0.8 + 1.8 * g(S.landR)}
            o={1 - seg(g(S.landR), 0.6, 1)}
          />
        )}
        {g(S.newPage) > 0.01 && (
          <rect x={BRW.x + 6} y={BRW.y + 6} width={BRW.w - 12} height={BRW.h - 12} rx={18} fill={C.tapeHi} fillOpacity={0.08 * g(S.newPage)} stroke={C.tapeHi} strokeWidth={3} opacity={g(S.newPage)} />
        )}
        <Txt x={640} y={TOP - 46} text="the form still works" size={30} weight={800} color={C.tapeHi} o={g(S.worksO)} />

        {/* line 8: the contract on the loop */}
        <Txt x={640} y={TOP - 46} text="one program" size={30} weight={800} color={TEXT} o={g(S.oneO)} />
        <Txt x={640} y={TOP - 46} text="right: descriptions, by value" size={30} weight={800} color={C.tapeHi} o={g(S.descO)} />
        <Txt x={640} y={TOP + 50} text="right: code, by reference" size={28} weight={800} color={C.tapeHi} o={g(S.codeO)} />
        <Txt x={640} y={BOT + 56} text="left: calls, by reference" size={30} weight={800} color={C.browserHi} o={g(S.callsO)} />
        <Txt x={SRV.x + SRV.w / 2} y={SRV.y + SRV.h + 40} text="two computers" size={26} weight={800} color={TEXT} o={g(S.twoO)} />
        {g(S.descO) > 0.01 && <Rider x={ride(t, voice.on(8, 'descriptions'), 1)} y={TOP} o={g(S.descO)} kind="desc" />}
        {g(S.codeO) > 0.01 && <Rider x={ride(t, voice.on(8, 'code travels'), 1)} y={TOP} o={g(S.codeO)} kind="code" />}
        {g(S.callsO) > 0.01 && <Rider x={ride(t, voice.on(8, 'calls travel'), -1)} y={BOT} o={g(S.callsO)} kind="call" />}
      </g>

      {/* the cursor */}
      <Tapper v={g(S.tap0)} cx={cx} cy={cy} />
      <Tapper v={g(S.tap3)} cx={cx} cy={cy} />
      <Ripple x={cx + 20} y={cy} u={g(S.tap0) > 2 ? clamp01(g(S.tap0) - 2) : 0} color={C.browserHi} r={110} />
      <Ripple x={cx + 20} y={cy} u={g(S.tap3) > 2 ? clamp01(g(S.tap3) - 2) : 0} color={C.browserHi} r={110} />

      {/* line 9: one row of real tape */}
      {g(S.tape9) > 0.01 && (
        <g>
          <ellipse cx={640} cy={TAPE9.y + TAPE9.h / 2} rx={640 * g(S.tape9)} ry={120} fill={`url(#${ID}-gT)`} opacity={0.5} />
          <rect x={640 - (TAPE9.w / 2) * g(S.tape9)} y={TAPE9.y + 8} width={TAPE9.w * g(S.tape9)} height={TAPE9.h} rx={14} fill="#000" opacity={0.4} />
          <rect x={640 - (TAPE9.w / 2) * g(S.tape9)} y={TAPE9.y} width={TAPE9.w * g(S.tape9)} height={TAPE9.h} rx={14} fill={`url(#${ID}-paper)`} stroke={C.tapeHi} strokeWidth={2.5} />
          {Array.from({ length: 24 }, (_, k) => {
            const x = TAPE9.x + 22 + k * 44;
            if (Math.abs(x - 640) > (TAPE9.w / 2) * g(S.tape9) - 12) return null;
            return (
              <g key={k}>
                <circle cx={x} cy={TAPE9.y + 12} r={3} fill={C.tapeHi} opacity={0.45} />
                <circle cx={x} cy={TAPE9.y + TAPE9.h - 12} r={3} fill={C.tapeHi} opacity={0.45} />
              </g>
            );
          })}
          <FlightText x={640 - monoW(ROW0.length, 30) / 2} y={TAPE9.y + 57} text={ROW0} size={30} chars={g(S.type9)} />
          {g(S.head) > 0.01 && (
            <rect x={640 - monoW(ROW0.length, 30) / 2 - 10 + monoW(ROW0.length, 30) * g(S.head)} y={TAPE9.y - 14} width={6} height={TAPE9.h + 28} rx={3} fill="#e9fff5" opacity={0.85 * (1 - seg(g(S.head), 0.8, 1))} />
          )}
          <Txt x={640} y={TAPE9.y - 30} text="row 0 of the example page" size={24} weight={700} color={C.muted} o={clamp01(g(S.type9) / 10) * (1 - g(S.readO))} />
          <Txt x={640} y={TAPE9.y - 30} text="read the tape" size={34} weight={800} color={C.tapeHi} o={g(S.readO)} />
        </g>
      )}
      {g(S.docO) > 0.01 && (
        <g opacity={g(S.docO)} transform={`translate(520 ${TAPE9.y + TAPE9.h + 100}) scale(${0.85 + 0.15 * Math.min(1.1, g(S.docO))})`}>
          <FileCard x={0} y={0} w={110} h={130} color={C.paper} />
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={-38} y={-40 + k * 16} width={k === 3 ? 44 : 70} height={6} rx={3} fill={C.paper} opacity={0.5} />
          ))}
          <path d="M-36 42 c10 -18 18 10 28 -6 s14 -14 20 4 s10 8 22 -8" fill="none" stroke={C.tapeHi} strokeWidth={3.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${g(S.sign)} 1`} />
        </g>
      )}
      <Txt x={600} y={TAPE9.y + TAPE9.h + 112} text="a serialization contract" size={32} weight={800} anchor="start" color={TEXT} o={g(S.docO)} />
    </Camera>
  );
}

/** Where a rider sits on a lane at time t, looping every pass. dir 1: rightwards on the top lane. */
function ride(t: number, t0: number, dir: number): number {
  const span = L1 - L0 - 120;
  const u = ((Math.max(0, t - t0) * 110) % span) / span;
  return dir > 0 ? L0 + 60 + span * u : L1 - 60 - span * u;
}

function Lane({ y, dir, lit, t, color, white }: { y: number; dir: number; lit: number; t: number; color: string; white: number }) {
  const n = 12;
  const step = (L1 - L0) / n;
  return (
    <g>
      <rect x={L0 - 10} y={y - 16} width={L1 - L0 + 20} height={44} rx={22} fill="#000" opacity={0.35} />
      {lit > 0.01 && <rect x={L0 - 10} y={y - 34} width={L1 - L0 + 20} height={68} rx={34} fill={color} opacity={0.07 * lit} />}
      <rect x={L0 - 10} y={y - 22} width={L1 - L0 + 20} height={44} rx={22} fill="#0d141e" stroke={color} strokeOpacity={0.3 + 0.55 * lit} strokeWidth={2.5} />
      <path d={`M${L0 + 12} ${y - 19} H${L1 - 12}`} stroke="#ffffff" strokeOpacity={0.12} strokeWidth={2} strokeLinecap="round" />
      <rect x={L0} y={y - 5} width={L1 - L0} height={10} rx={5} fill={color} opacity={0.12 + 0.3 * lit} />
      {white > 0.01 && <rect x={L0} y={y - 2} width={L1 - L0} height={4} rx={2} fill="#ffffff" opacity={0.6 * white} />}
      {lit > 0.01 &&
        Array.from({ length: n }, (_, k) => {
          const off = ((t * 60) % step) * dir;
          const x = L0 + k * step + step / 2 + off;
          if (x < L0 + 14 || x > L1 - 14) return null;
          return <path key={k} d={`M${x - 6 * dir} ${y - 10} l${12 * dir} 10 l${-12 * dir} 10`} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={lit * 0.9} />;
        })}
    </g>
  );
}

function ServerBox({ t, lit }: { t: number; lit: number }) {
  const { x, y, w, h } = SRV;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.75} ry={h * 0.6} fill={`url(#${ID}-gS)`} opacity={0.35 + 0.4 * clamp01(lit)} />
      <rect x={x} y={y + 10} width={w} height={h} rx={24} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={24} fill={`url(#${ID}-srvPanel)`} stroke={C.serverHi} strokeWidth={2.5} strokeOpacity={0.6 + 0.4 * clamp01(lit)} />
      <path d={`M${x + 24} ${y + 1.5} H${x + w - 24}`} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2} strokeLinecap="round" />
      {Array.from({ length: 6 }, (_, i) => {
        const on = 0.5 + 0.5 * Math.sin(t * (1.3 + i * 0.37) + i * 2.1);
        return <circle key={i} cx={x + 18} cy={y + 78 + i * 46} r={3.2} fill={i % 3 === 0 ? C.tapeHi : C.serverHi} opacity={0.25 + 0.6 * on} />;
      })}
      <Txt x={x + w / 2} y={y + 42} text="SERVER" size={28} weight={800} color={C.serverHi} spacing={4} />
    </g>
  );
}

function BrowserBox({ t, woke, lit, jsOff }: { t: number; woke: number; lit: number; jsOff: number }) {
  const { x, y, w, h } = BRW;
  const sweep = (t * 0.4) % 1;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.75} ry={h * 0.6} fill={`url(#${ID}-gB)`} opacity={0.3 + 0.3 * woke + 0.3 * clamp01(lit)} />
      <rect x={x} y={y + 10} width={w} height={h} rx={24} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={w} height={h} rx={24} fill={`url(#${ID}-brwPanel)`} stroke={C.browserHi} strokeWidth={2.5} strokeOpacity={0.6 + 0.4 * clamp01(lit)} />
      <path d={`M${x + 1} ${y + 62} H${x + w - 1}`} stroke={C.browserHi} strokeOpacity={0.4} strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 26 + i * 20} cy={y + 31} r={6} fill={C.browserHi} opacity={0.55} />
      ))}
      <Txt x={x + w / 2 + 34} y={y + 42} text="BROWSER" size={26} weight={800} color={C.browserHi} spacing={3} />
      {/* a small page */}
      <g opacity={0.55 + 0.45 * woke}>
        {[0, 1, 2].map((k) => (
          <rect key={k} x={x + 28} y={y + 90 + k * 30} width={[200, 160, 120][k]} height={14} rx={7} fill={woke > 0.5 ? '#c9b49a' : '#5b6272'} opacity={0.55} />
        ))}
        {woke < 0.99 && <rect x={x + 28 + 150 * sweep} y={y + 90} width={50} height={14} rx={7} fill="#e6ecf3" opacity={0.3 * (1 - woke)} />}
        <rect x={x + 28} y={y + 186} width={120} height={40} rx={10} fill={woke > 0.5 ? C.browserDeep : '#2d323a'} stroke={C.browserHi} strokeWidth={2} strokeOpacity={0.4 + 0.6 * woke} />
      </g>
      {/* the scripting switch */}
      {jsOff > 0.01 && (
        <g opacity={clamp01(jsOff * 3)}>
          <rect x={x + w - 104} y={y + 190} width={72} height={34} rx={17} fill={jsOff > 0.5 ? '#3a1816' : '#183a2c'} stroke={jsOff > 0.5 ? C.errorHi : C.tapeHi} strokeWidth={2.5} />
          <circle cx={lerp(x + w - 50, x + w - 86, jsOff)} cy={y + 207} r={12} fill={jsOff > 0.5 ? C.errorHi : C.tapeHi} />
        </g>
      )}
    </g>
  );
}

function Handset({ x, y, s, ring, t, off }: { x: number; y: number; s: number; ring: number; t: number; off: number }) {
  const wob = ring > 0.01 && off < 0.5 ? Math.sin(t * 40) * 6 * ring : 0;
  const col = off > 0.5 ? '#8a94a3' : C.markerHi;
  return (
    <g transform={`translate(${x} ${y}) rotate(${-20 + wob}) scale(${s})`}>
      {ring > 0.01 && off < 0.5 && <circle cx={0} cy={0} r={46} fill={`url(#${ID}-gA)`} opacity={ring} />}
      <path
        d="M-28 -16 C -34 -26 -26 -34 -16 -32 L -8 -30 L -6 -14 L -14 -10 C -12 0 -4 8 6 10 L 10 2 L 26 4 L 28 12 C 30 22 22 30 12 26 C -8 20 -22 6 -28 -16 Z"
        fill={off > 0.5 ? '#3a404a' : '#3b2a0e'}
        stroke={col}
        strokeWidth={3}
        strokeLinejoin="round"
      />
    </g>
  );
}

function Packet({ x, dec, look, run, o, idG, argG }: { x: number; dec: number; look: number; run: number; o: number; idG: number; argG: number }) {
  // box 1 ($h4) goes up to the manifest on decode; box 2 ([42]) goes into the function when it runs
  const ax = lerp(x - 38, MAN.x - MAN.w / 2 + 40, dec);
  const ay = lerp(BOT, MAN.y + 8, dec);
  const bx = lerp(x + 42, FN.x + FN.w / 2 + 40, run);
  const by = lerp(BOT, FN.y + FN.h / 2, run) - Math.sin(Math.PI * run) * 40;
  const aO = o * (1 - seg(dec, 0.7, 1)) * (1 - look);
  const bO = o * (1 - seg(run, 0.8, 1));
  return (
    <g>
      {aO > 0.01 && (
        <g opacity={aO}>
          {idG > 0.01 && <rect x={ax - 40} y={ay - 28} width={80} height={56} rx={14} fill={C.marker} opacity={0.3 * idG} />}
          <rect x={ax - 32} y={ay - 20} width={64} height={40} rx={10} fill="#2b2210" stroke={C.marker} strokeWidth={2.5} />
          <text x={ax} y={ay + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill={C.markerHi} style={{ fontFamily: FONT.mono }}>
            $h4
          </text>
        </g>
      )}
      {bO > 0.01 && (
        <g opacity={bO}>
          {argG > 0.01 && <rect x={bx - 48} y={by - 28} width={96} height={56} rx={14} fill={C.browserHi} opacity={0.3 * argG} />}
          <rect x={bx - 40} y={by - 20} width={80} height={40} rx={10} fill="#2b1d10" stroke={C.browserHi} strokeWidth={2.5} />
          <text x={bx} y={by + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#fff1df" style={{ fontFamily: FONT.mono }}>
            [42]
          </text>
        </g>
      )}
    </g>
  );
}

/** A value crossing by value: 0 a number, 1 a form, 2 a file. */
function ValueIcon({ kind, x, y }: { kind: number; x: number; y: number }) {
  if (kind === 0)
    return (
      <g>
        <rect x={x - 28} y={y - 20} width={56} height={40} rx={10} fill="#1b2a22" stroke={C.tapeHi} strokeWidth={2.5} />
        <text x={x} y={y + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#e9fff5" style={{ fontFamily: FONT.mono }}>
          42
        </text>
      </g>
    );
  if (kind === 1)
    return (
      <g>
        <rect x={x - 26} y={y - 24} width={52} height={48} rx={7} fill="#1b2a22" stroke={C.tapeHi} strokeWidth={2.5} />
        {[0, 1].map((k) => (
          <rect key={k} x={x - 18} y={y - 14 + k * 14} width={36} height={8} rx={2} fill="none" stroke={C.tapeHi} strokeWidth={2} />
        ))}
        <rect x={x - 18} y={y + 12} width={18} height={7} rx={3} fill={C.tapeHi} />
      </g>
    );
  return (
    <g>
      <path d={`M${x - 20} ${y - 26} H${x + 8} L${x + 20} ${y - 14} V${y + 26} H${x - 20} Z`} fill="#1b2a22" stroke={C.tapeHi} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${x + 8} ${y - 26} V${y - 14} H${x + 20}`} fill="none" stroke={C.tapeHi} strokeWidth={2.5} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={x - 12} y={y - 6 + k * 9} width={24} height={4} rx={2} fill={C.tapeHi} opacity={0.6} />
      ))}
    </g>
  );
}

/** A freshly rendered page: a tiny window with a tree of lines and an orange button. Centered on (x, y). */
function MiniPage({ x, y, s, o }: { x: number; y: number; s: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp01(o)}>
      <rect x={-30} y={-34} width={60} height={68} rx={8} fill="#1b140d" stroke={C.tapeHi} strokeWidth={2.5} />
      <rect x={-20} y={-24} width={34} height={6} rx={3} fill="#c9b49a" opacity={0.7} />
      <rect x={-20} y={-12} width={26} height={6} rx={3} fill="#c9b49a" opacity={0.5} />
      <rect x={-20} y={6} width={40} height={18} rx={5} fill={C.browserDeep} stroke={C.browserHi} strokeWidth={2} />
    </g>
  );
}

/** A thing riding a lane in the last line: a description card, a code reference, a call. */
function Rider({ x, y, o, kind }: { x: number; y: number; o: number; kind: 'desc' | 'code' | 'call' }) {
  const edge = clamp01(Math.min(x - L0 - 20, L1 - 20 - x) / 40);
  const a = o * edge;
  if (a <= 0.01) return null;
  if (kind === 'desc')
    return (
      <g opacity={a}>
        <rect x={x - 54} y={y - 20} width={108} height={40} rx={8} fill="#0f3527" stroke={C.tapeHi} strokeWidth={2.5} />
        <text x={x} y={y + 8} textAnchor="middle" fontSize={22} fontWeight={800} fill="#e9fff5" style={{ fontFamily: FONT.mono }}>
          {'<div>'}
        </text>
      </g>
    );
  return (
    <g opacity={a}>
      <rect x={x - 36} y={y - 18} width={72} height={36} rx={18} fill="#1a1407" />
      <Pill x={x} y={y + 9} text={kind === 'code' ? '$L2' : '$h4'} size={24} anchor="middle" />
    </g>
  );
}

function Tapper({ v, cx, cy }: { v: number; cx: number; cy: number }) {
  if (v <= 0.01 || v >= 3.99) return null;
  const tx = cx + 30;
  const ty = cy + 2;
  const u = Math.min(1, v);
  const x = lerp(tx + 160, tx, u);
  const y = lerp(ty + 180, ty, u) + (v > 2 && v < 3 ? Math.sin((v - 2) * Math.PI) * 6 : 0);
  const o = v < 1 ? u : v > 3 ? 4 - v : 1;
  return <Cursor x={x} y={y} o={o} s={1.1} />;
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  return `M${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} A${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r}`;
}

export const vizScene = () => scene;
