// Hybrid Attention, chapter 3: a 48-layer stack, one dial, and the cache bill that follows it; then the published ratios.
import type { ReactNode } from 'react';
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_LIT,
  BLUE,
  BLUE_LIT,
  CastDefs,
  DIM,
  FAINT,
  GOLD,
  GOLD_LIT,
  INK,
  KVTile,
  Label,
  RIGHT,
  SOFT,
  Slab,
  TROUBLE,
  Vignette,
  bump,
  clamp01,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'explained-hybrid-attention-3';

// ── the example model ──────────────────────────────────────────────────────
const L = 48;
const KB_PER_TOKEN = 4; // 8 KV heads x 128 dims x 2 bytes, key + value
const CTX = 131072;
const gbAt = (nAttn: number) => (nAttn * KB_PER_TOKEN * 1024 * CTX) / 2 ** 30; // 48 → 24, 24 → 12, 6 → 3
const attnAt = (lv: number) => L / 2 ** lv;
/** the dial level at which layer i stops being attention: every 2nd, then 4th, then 8th stays */
const offLevel = (i: number) => {
  for (let k = 1; k <= 3; k++) if (i % 2 ** k !== 2 ** k - 1) return k;
  return 4;
};

// ── layout ─────────────────────────────────────────────────────────────────
const SX = 100;
const SW = 260;
const SBOT = 510;
const SP = 8.6;
const SH = 6.6;
const slabY = (i: number) => SBOT - SH - i * SP;
const STACK_CX = SX + SW / 2;
const STACK_CY = (SBOT + slabY(L - 1)) / 2;
const DIAL_BIG = { x: 880, y: 280, r: 140 };
const DIAL_SMALL = { x: 1120, y: 108, r: 52 };
const G = { x: 1040, w: 70, bot: 490, k: 12 };
const AX0 = 140;
const AX1 = 1140;
const AXY = 400;
const ax = (f: number) => AX0 + f * (AX1 - AX0);
const HYBRIDS = [
  { name: 'Nemotron-H: about 8%', f: 0.08, dy: 0, row: 120, lead: 220 },
  { name: 'MiniMax-Text-01: 1/8 softmax', f: 0.125, dy: -28, row: 165, lead: 265 },
  { name: 'Jamba: 1 attention in 8 layers', f: 0.125, dy: 0, row: 210, lead: 320 },
  { name: 'Kimi Linear: 1 in 4 (3:1)', f: 0.25, dy: 0, row: 255, lead: 390 },
];
const ROW_X = 470;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fade = (c: ChannelRef<number>, at: number, to = 1, dur = 0.5) => tl.tween(c, to, { at, dur, ease: ease.enter });
  const out = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0
  const build = ch('build');
  tl.tween(build, 1, { at: 0.05, dur: 2.0, ease: ease.linear });
  const glowAll = ch('glowAll');
  fade(glowAll, voice.on(0, 'every') - 0.1, 1, 0.7);
  tl.tween(glowAll, 0, { at: voice.on(1, 'turn') + 0.2, dur: 0.8 });
  const cntLbl = ch('cntLbl');
  fade(cntLbl, voice.on(0, 'forty') - 0.1);
  const exLbl = ch('exLbl');
  fade(exLbl, voice.on(0, 'every'));
  out(exLbl, voice.on(1, 'half') - 0.2, 0.3);
  const dialIn = ch('dialIn');
  tl.tween(dialIn, 1, { at: voice.on(0, 'one') - 0.1, dur: 0.8, ease: ease.pop });
  const dialLbl = ch('dialLbl');
  fade(dialLbl, voice.on(0, 'what'));

  // line 1: turn it down
  const lv = ch('lv');
  tl.tween(lv, 1, { at: voice.on(1, 'half') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(lv, 2, { at: voice.on(1, 'quarter') - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(lv, 3, { at: voice.on(1, 'one') - 0.1, dur: 0.9, ease: ease.move });
  const fracLbl = ch('fracLbl');
  fade(fracLbl, voice.on(1, 'half') - 0.1);
  const evenLbl = ch('evenLbl');
  fade(evenLbl, voice.on(1, 'spread') - 0.1);
  out(evenLbl, voice.at(2) + 0.2, 0.4);

  // line 2: the bill
  const dialSmall = ch('dialSmall');
  tl.tween(dialSmall, 1, { at: voice.at(2) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(lv, 0, { at: voice.on(2, 'tracks') - 0.1, dur: 1.2, ease: ease.move });
  out(dialLbl, voice.at(2) - 0.1, 0.4);
  const ribbon = ch('ribbon');
  tl.tween(ribbon, 1, { at: voice.on(2, 'one') - 0.1, dur: 1.8, ease: ease.draw });
  const slot = ch('slot');
  tl.tween(slot, 1, { at: voice.on(2, 'four') - 0.2, dur: 0.8, ease: ease.move });
  const perLayer = ch('perLayer');
  fade(perLayer, voice.on(2, 'per#2') - 0.1);

  // line 3: the gauge
  const gauge = ch('gauge');
  tl.tween(gauge, 1, { at: voice.on(3, 'twenty') - 0.1, dur: 0.9, ease: ease.move });
  const sumLbl = ch('sumLbl');
  fade(sumLbl, voice.on(3, 'twenty') - 0.1);
  tl.tween(lv, 1, { at: voice.on(3, 'half') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(lv, 3, { at: voice.on(3, 'one layer') - 0.1, dur: 1.4, ease: ease.move });
  const m24 = ch('m24');
  fade(m24, voice.on(3, 'half') + 0.2);
  const m12 = ch('m12');
  fade(m12, voice.on(3, 'one layer') + 0.2);
  const hair = ch('hair');
  fade(hair, voice.on(3, 'forty') - 0.1, 1, 0.5);
  const run = ch('run');
  tl.tween(run, 1, { at: voice.on(3, 'no') - 0.1, dur: 1.8, ease: ease.linear });
  const calloutOut = ch('calloutOut');
  tl.tween(calloutOut, 1, { at: voice.on(3, 'twenty') - 0.15, dur: 0.6, ease: ease.move });
  const sumOut = ch('sumOut');
  tl.tween(sumOut, 1, { at: voice.at(4) - 0.1, dur: 0.5, ease: ease.move });

  // line 4: compute
  const tok = ch('tok');
  tl.tween(tok, 1, { at: voice.on(4, 're-reads') - 0.3, dur: 3.0, ease: ease.linear });
  const readLbl = ch('readLbl');
  fade(readLbl, voice.on(4, 're-reads') - 0.1);
  const cut = ch('cut');
  tl.tween(cut, 1, { at: voice.on(4, 'cutting') - 0.1, dur: 1.6, ease: ease.move });

  // line 5: lie down into an axis
  const lie = ch('lie');
  tl.tween(lie, 1, { at: voice.at(5) - 0.1, dur: 1.4, ease: ease.move });
  const pubLbl = ch('pubLbl');
  fade(pubLbl, voice.on(5, 'published') - 0.1);
  const dots = ch('dots');
  tl.tween(dots, 1, { at: voice.on(5, 'four') - 0.1, dur: 2.2, ease: ease.linear });

  // line 6: cluster
  const pulse = ch('pulse');
  tl.tween(pulse, 1, { at: voice.on(6, 'sit') - 0.1, dur: 1.2, ease: ease.linear });
  const bracket = ch('bracket');
  tl.tween(bracket, 1, { at: voice.on(6, 'roughly') - 0.1, dur: 0.8, ease: ease.draw });
  const half = ch('half');
  fade(half, voice.on(6, 'half') - 0.1, 1, 0.6);
  const kimiTag = ch('kimiTag');
  fade(kimiTag, voice.on(6, 'tried') - 0.1);

  // line 7: straight line, Kimi and Jamba
  const l6Out = ch('l6Out');
  tl.tween(l6Out, 1, { at: voice.at(7) - 0.1, dur: 0.6, ease: ease.move });
  const mline = ch('mline');
  tl.tween(mline, 1, { at: voice.at(7), dur: 1.7, ease: ease.draw });
  const kimiMarks = ch('kimiMarks');
  fade(kimiMarks, voice.on(7, 'significantly') - 0.15, 1, 0.5);
  const kimiPick = ch('kimiPick');
  fade(kimiPick, voice.on(7, 'one#3') - 0.1, 1, 0.5);
  const jamba = ch('jamba');
  fade(jamba, voice.on(7, 'jamba') - 0.1);
  const ablLbl = ch('ablLbl');
  fade(ablLbl, voice.on(7, 'ablations') - 0.1);

  // line 8: stand back up, early or late
  const stand = ch('stand');
  tl.tween(stand, 1, { at: voice.at(8) - 0.05, dur: 1.4, ease: ease.move });
  const tray = ch('tray');
  tl.tween(tray, 1, { at: voice.on(8, 'whole') - 0.1, dur: 1.2, ease: ease.move });
  const sameLbl = ch('sameLbl');
  fade(sameLbl, voice.on(8, 'same') - 0.1);
  const early = ch('early');
  tl.tween(early, 1, { at: voice.on(8, 'early') - 0.1, dur: 0.8, ease: ease.move });
  const late = ch('late');
  tl.tween(late, 1, { at: voice.on(8, 'late') - 0.1, dur: 1.0, ease: ease.move });
  const qm = ch('qm');
  fade(qm, voice.on(8, 'placement') - 0.1, 1, 0.6);

  return {
    tl, cam, life, build, glowAll, cntLbl, exLbl, dialIn, dialLbl, lv, fracLbl, evenLbl, dialSmall, ribbon, slot, perLayer, gauge,
    sumLbl, m24, m12, hair, run, calloutOut, sumOut, tok, readLbl, cut, lie, pubLbl, dots, pulse, bracket, half, kimiTag, l6Out, mline,
    kimiMarks, kimiPick, jamba, ablLbl, stand, tray, sameLbl, early, late, qm,
  };
}
const scene = buildScene();

const fracText = (lv: number) => ['100%', '50%', '25%', '12.5%'][Math.max(0, Math.min(3, Math.round(lv)))];
const countText = (lv: number) => ['all 48', '1/2 of 48', '1/4 of 48', '1/8 of 48'][Math.max(0, Math.min(3, Math.round(lv)))];

function Dial({ x, y, r, f, op, big }: { x: number; y: number; r: number; f: number; op: number; big: boolean }) {
  if (op <= 0.01) return null;
  const th = (u: number) => ((225 - 270 * u) * Math.PI) / 180;
  const pt = (u: number, rr: number) => [x + rr * Math.cos(th(u)), y - rr * Math.sin(th(u))];
  const arc = (u0: number, u1: number, rr: number) => {
    const [x0, y0] = pt(u0, rr);
    const [x1, y1] = pt(u1, rr);
    const large = (u1 - u0) * 270 > 180 ? 1 : 0;
    return `M${x0},${y0} A${rr},${rr} 0 ${large} 1 ${x1},${y1}`;
  };
  const [nx, ny] = pt(f, r * 0.78);
  const sw = r * 0.14;
  return (
    <g opacity={op}>
      <circle cx={x} cy={y} r={r * 1.08} fill="#0d1427" stroke={FAINT} strokeWidth={2} />
      <path d={arc(0, 1, r * 0.9)} fill="none" stroke="#25304a" strokeWidth={sw} strokeLinecap="round" />
      {f > 0.002 && <path d={arc(0, f, r * 0.9)} fill="none" stroke={BLUE} strokeWidth={sw} strokeLinecap="round" />}
      {[0.125, 0.25, 0.5, 1].map((u) => {
        const [a, b] = pt(u, r * 0.72);
        const [c, d] = pt(u, r * 0.64);
        return <line key={u} x1={a} y1={b} x2={c} y2={d} stroke={SOFT} strokeWidth={2} />;
      })}
      <line x1={x} y1={y} x2={nx} y2={ny} stroke={GOLD} strokeWidth={big ? 6 : 4} strokeLinecap="round" />
      <circle cx={x} cy={y} r={r * 0.1} fill={GOLD} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const life = v(scene.life);
  const lvRaw = v(scene.lv);
  const lie = v(scene.lie);
  const stand = v(scene.stand);
  const els: ReactNode[] = [];
  const top: ReactNode[] = [];

  // ── the stack ──
  const build = v(scene.build);
  const early = v(scene.early);
  const late = v(scene.late);
  const inL8 = stand > 0;
  const blueOf = (i: number) => {
    if (inL8) {
      if (i % 8 === 7 && v(scene.tray) <= 0.001) return 1;
      if (i < 6 && early >= 0.999 && late <= 0.001) return 1;
      if (i >= 42 && late >= 0.999) return 1;
      return 0;
    }
    const k = offLevel(i);
    return 1 - clamp01((lvRaw - (k - 1)) * 2.5 - (i / 47) * 1.4);
  };
  const glowAll = v(scene.glowAll);
  const tok = v(scene.tok);
  const tokI = (1 - tok) * (L + 2) - 1; // the new token descends from the top
  const stackOp = inL8 ? smooth(stand) : 1 - smooth(clamp01(lie * 1.6 - 0.6));
  const rot = inL8 ? 90 * (1 - smooth(stand)) : 90 * smooth(lie);
  if (stackOp > 0.01) {
    const slabs: ReactNode[] = [];
    for (let i = L - 1; i >= 0; i--) {
      const u = clamp01(build * (L + 6) - i);
      if (u <= 0) continue;
      const b = blueOf(i);
      const pass = tok > 0 && tok < 1 ? clamp01(1 - Math.abs(i - tokI) / 1.5) : 0;
      slabs.push(
        <Slab key={i} id={ID} x={SX} y={slabY(i) - (1 - smooth(u)) * 30} w={SW} h={SH} d={9} color={mix(AMBER, BLUE, b)} lit={mix(AMBER_LIT, BLUE_LIT, b)} glow={b * pass} op={smooth(u)} />,
      );
    }
    const band = (life * 38) % 1;
    const bandY = lerp(SBOT - 20, slabY(L - 1) + 20, band);
    els.push(
      <g key="stack" opacity={stackOp} transform={`rotate(${rot},${STACK_CX},${STACK_CY})`}>
        {glowAll > 0.01 && <rect x={SX - 18} y={slabY(L - 1) - 24} width={SW + 44} height={SBOT - slabY(L - 1) + 40} rx={18} fill={BLUE_LIT} opacity={0.12 * glowAll} />}
        {slabs}
        <rect x={SX} y={bandY - 20} width={SW + 6} height={40} fill={`url(#${ID}-band)`} opacity={clamp01(build * 2 - 1) * bump(band)} />
      </g>,
    );
    if (tok > 0 && tok < 1 && !inL8) {
      const ty = slabY(Math.max(-1, Math.min(L, tokI))) + SH / 2;
      els.push(<circle key="tok" cx={SX - 26} cy={ty} r={9} fill={GOLD} stroke={GOLD_LIT} strokeWidth={2} />);
      els.push(<line key="tokl" x1={SX - 26} y1={slabY(L - 1) - 30} x2={SX - 26} y2={ty} stroke={GOLD} strokeWidth={2} strokeDasharray="4 5" opacity={0.6} />);
    }
  }
  const lieOut = clamp01(lie * 3);
  const sideOp = (1 - lieOut) * (inL8 ? 0 : 1);

  // ── the count beside the stack ──
  const nAttn = Math.round(attnAt(Math.round(lvRaw)));
  if (sideOp > 0.01) {
    const c = v(scene.cntLbl);
    const fl = v(scene.fracLbl);
    const co = 1 - v(scene.calloutOut) * 0;
    els.push(
      <g key="count" opacity={sideOp * co}>
        <Label x={SX + SW + 50} y={190} size={96} anchor="start" fill={lvRaw < 0.5 ? BLUE_LIT : INK} weight={800} op={c}>
          {String(nAttn)}
        </Label>
        <Label x={SX + SW + 50} y={232} size={28} anchor="start" fill={BLUE_LIT} op={c}>
          {lvRaw < 0.5 && fl < 0.5 ? 'layers, all attention' : 'attention layers'}
        </Label>
        <Label x={SX + SW + 50} y={272} size={28} anchor="start" fill={SOFT} op={fl * (1 - v(scene.dialSmall))}>
          {`${countText(lvRaw)} = ${nAttn}`}
        </Label>
        <Label x={SX + SW + 50} y={272} size={24} anchor="start" fill={DIM} weight={500} op={v(scene.exLbl)}>
          an example model
        </Label>
        <Label x={SX + SW + 50} y={312} size={26} anchor="start" fill={AMBER_LIT} op={v(scene.evenLbl)}>
          spread evenly
        </Label>
      </g>,
    );
  }

  // ── the dial ──
  const ds = smooth(v(scene.dialSmall));
  const dial = {
    x: lerp(DIAL_BIG.x, DIAL_SMALL.x, ds),
    y: lerp(DIAL_BIG.y, DIAL_SMALL.y, ds),
    r: lerp(DIAL_BIG.r, DIAL_SMALL.r, ds),
  };
  const f = 2 ** -lvRaw;
  const dialIn = v(scene.dialIn);
  const dialOp = clamp01(dialIn * 1.5) * sideOp;
  if (dialOp > 0.01) {
    top.push(<Dial key="dial" x={dial.x} y={dial.y} r={dial.r * (0.7 + 0.3 * dialIn)} f={f} op={dialOp} big={ds < 0.5} />);
    top.push(
      <Label key="dialv" x={dial.x} y={dial.y + dial.r * 0.62} size={lerp(56, 26, ds)} fill={INK} weight={700} op={dialOp}>
        {fracText(lvRaw)}
      </Label>,
    );
    top.push(
      <Label key="diall" x={dial.x} y={dial.y + dial.r + 56} size={28} fill={SOFT} op={dialOp * v(scene.dialLbl)}>
        share of layers that keep a cache
      </Label>,
    );
  }

  // ── line 2: ribbon of 128K tokens and one slot opened ──
  const ribbon = v(scene.ribbon);
  const co = 1 - v(scene.calloutOut);
  const RIB_I = 23;
  const ry = slabY(RIB_I) + SH / 2;
  if (ribbon > 0.01 && sideOp > 0.01) {
    const x0 = SX + SW + 14;
    const xEnd = lerp(x0, 1240, smooth(ribbon));
    const xr = Math.min(xEnd, v(scene.gauge) > 0 ? lerp(1240, 1030, smooth(v(scene.gauge))) : 1240);
    const n = Math.floor((xr - x0) / 7);
    const rib: ReactNode[] = [];
    for (let k = 0; k < n; k++) rib.push(<rect key={k} x={x0 + k * 7} y={ry - 7} width={5} height={14} rx={1.5} fill={k % 2 ? BLUE : BLUE_LIT} opacity={0.85} />);
    const runX = x0 + v(scene.run) * (xr - x0 + 200);
    els.push(
      <g key="rib" opacity={sideOp}>
        {rib}
        {v(scene.run) > 0 && v(scene.run) < 1 && <rect x={runX - 40} y={ry - 10} width={40} height={20} rx={6} fill="#ffffff" opacity={0.5} />}
        <Label x={x0 + 4} y={ry - 22} size={28} anchor="start" fill={BLUE_LIT} op={clamp01(ribbon * 3)}>
          128K tokens of context
        </Label>
      </g>,
    );
    // one slot, magnified
    const sl = v(scene.slot);
    if (sl > 0.01 && co > 0.01) {
      const e = smooth(sl);
      const tx = lerp(x0, 450, e);
      const ty = lerp(ry - 7, 360, e);
      const tw = lerp(5, 170, e);
      const th = lerp(14, 92, e);
      els.push(
        <g key="slot" opacity={co * sideOp}>
          <line x1={x0 + 2} y1={ry + 8} x2={tx + tw / 2} y2={ty} stroke={BLUE_LIT} strokeWidth={1.5} strokeDasharray="4 4" opacity={e} />
          <KVTile x={tx} y={ty} w={tw} h={th} keyFill={BLUE_LIT} valFill={BLUE} />
          <Label x={tx + tw * 0.25} y={ty + th / 2 + 10} size={26} fill="#0a1a3a" weight={700} halo={false} op={clamp01(e * 2 - 1)}>
            key
          </Label>
          <Label x={tx + tw * 0.75} y={ty + th / 2 + 10} size={26} fill={INK} weight={700} halo={false} op={clamp01(e * 2 - 1)}>
            value
          </Label>
          <Label x={tx + tw * 0.25} y={ty + th + 34} size={26} fill={SOFT} op={clamp01(e * 2 - 1)}>
            2 KB
          </Label>
          <Label x={tx + tw * 0.75} y={ty + th + 34} size={26} fill={SOFT} op={clamp01(e * 2 - 1)}>
            2 KB
          </Label>
          <Label x={tx + tw + 30} y={ty + 58} size={56} anchor="start" fill={INK} weight={800} op={clamp01(e * 2 - 1)}>
            = 4 KB
          </Label>
          <Label x={tx + tw + 30} y={ty + 94} size={24} anchor="start" fill={SOFT} weight={500} op={0}>
            per token
          </Label>
          <Label x={tx + tw + 30} y={ty + 94} size={24} anchor="start" fill={SOFT} weight={500} op={clamp01(e * 2 - 1)}>
            per token, per attention layer
          </Label>
        </g>,
      );
    }
  }

  // ── line 3: the gauge ──
  const gauge = v(scene.gauge);
  if (gauge > 0.01 && sideOp > 0.01) {
    const gb = gbAt(attnAt(lvRaw));
    const hgt = gb * G.k * smooth(gauge);
    const topY = G.bot - hgt;
    const gEls: ReactNode[] = [];
    gEls.push(<rect key="frame" x={G.x - 4} y={G.bot - 24 * G.k - 4} width={G.w + 8} height={24 * G.k + 8} rx={8} fill="#0d1427" stroke={FAINT} strokeWidth={2} />);
    gEls.push(<rect key="fill" x={G.x} y={topY} width={G.w} height={hgt} rx={4} fill={BLUE} />);
    gEls.push(<rect key="sheen" x={G.x} y={topY} width={G.w * 0.35} height={hgt} rx={4} fill="#ffffff" opacity={0.12} />);
    const hair = v(scene.hair);
    if (hair > 0.01) gEls.push(<rect key="hair" x={G.x - 6} y={topY - 3} width={G.w + 12} height={3} fill={AMBER_LIT} opacity={hair} />);
    gEls.push(
      <Label key="gn" x={G.x + G.w / 2} y={G.bot + 34} size={24} fill={SOFT} weight={500}>
        cache, one sequence
      </Label>,
    );
    for (const [val, ch] of [
      [24, v(scene.m24)],
      [12, v(scene.m12)],
    ] as const) {
      if (ch <= 0.01) continue;
      const yy = G.bot - val * G.k;
      gEls.push(<line key={`m${val}`} x1={G.x + G.w + 6} y1={yy} x2={G.x + G.w + 22} y2={yy} stroke={SOFT} strokeWidth={2} opacity={ch} />);
      gEls.push(
        <Label key={`ml${val}`} x={G.x + G.w + 28} y={yy + 9} size={24} anchor="start" fill={SOFT} op={ch}>
          {String(val)}
        </Label>,
      );
    }
    const gbTxt = Math.abs(gb - Math.round(gb)) < 0.05 ? `${Math.round(gb)} GB` : `${gb.toFixed(0)} GB`;
    gEls.push(
      <Label key="big" x={G.x - 18} y={Math.min(G.bot - 8, topY + 24)} size={64} anchor="end" fill={INK} weight={800} op={smooth(gauge)}>
        {gbTxt}
      </Label>,
    );
    if (hair > 0.01) {
      gEls.push(
        <Label key="hl1" x={G.x + G.w + 14} y={topY - 8} size={26} anchor="start" fill={AMBER_LIT} op={hair}>
          + 42 MB
        </Label>,
      );
      gEls.push(
        <Label key="hl2" x={G.x + G.w + 14} y={topY + 20} size={22} anchor="start" fill={AMBER_LIT} weight={500} op={hair}>
          state
        </Label>,
      );
    }
    els.push(
      <g key="gauge" opacity={sideOp * clamp01(gauge * 2)}>
        {gEls}
      </g>,
    );
    // the sum, from the digits shown
    const sumOp = v(scene.sumLbl) * (1 - v(scene.sumOut));
    if (sumOp > 0.01) {
      els.push(
        <g key="sum" opacity={sumOp * sideOp}>
          <Label x={420} y={350} size={30} anchor="start" fill={INK}>
            {`${Math.round(attnAt(Math.round(lvRaw)))} × 4 KB × 128K = ${Math.round(gbAt(attnAt(Math.round(lvRaw))))} GB`}
          </Label>
          <Label x={420} y={390} size={26} anchor="start" fill={AMBER_LIT} op={v(scene.hair)}>
            fixed state: 42 × 1 MB = 42 MB (assumed)
          </Label>
          <Label x={420} y={424} size={22} anchor="start" fill={DIM} weight={500}>
            1 GB = 1,073,741,824 bytes in these sums
          </Label>
        </g>,
      );
    }
  }

  // ── line 4: reads per token ──
  const readLbl = v(scene.readLbl);
  if (tok > 0 && tok < 1 && sideOp > 0.01) {
    // each blue slab sweeps its cache as the token passes
    for (let i = 0; i < L; i++) {
      const b = blueOf(i);
      if (b < 0.5) continue;
      const u = clamp01((i - tokI) / 6);
      if (u <= 0 || u >= 1) continue;
      const yy = slabY(i) + SH / 2;
      const len = 640 * smooth(u * 1.6);
      els.push(<rect key={`sw${i}`} x={SX + SW + 14} y={yy - 3} width={len} height={6} rx={3} fill={BLUE_LIT} opacity={0.9 * (1 - u)} />);
    }
  }
  if (readLbl > 0.01 && sideOp > 0.01) {
    const cut = v(scene.cut);
    const wFull = 400;
    els.push(
      <g key="reads" opacity={sideOp * readLbl}>
        <Label x={450} y={376} size={28} anchor="start" fill={SOFT} op={1 - smooth(cut * 2)}>
          each token re-reads every attention cache
        </Label>
        <Label x={450} y={376} size={28} anchor="start" fill={INK} op={smooth(cut * 2 - 0.4)}>
          1/8 of the layers = 1/8 of the reads
        </Label>
        {cut > 0.01 && (
          <g opacity={clamp01(cut * 2)}>
            <rect x={450} y={398} width={wFull} height={22} rx={5} fill={BLUE} opacity={0.35} />
            <Label x={450 + wFull + 14} y={417} size={24} anchor="start" fill={SOFT}>
              48 × 128K
            </Label>
            <rect x={450} y={432} width={lerp(wFull, wFull / 8, smooth(clamp01(cut * 1.5 - 0.3)))} height={22} rx={5} fill={BLUE_LIT} />
            <Label x={450 + lerp(wFull, wFull / 8, smooth(clamp01(cut * 1.5 - 0.3))) + 14} y={451} size={24} anchor="start" fill={INK}>
              6 × 128K
            </Label>
          </g>
        )}
      </g>,
    );
  }

  // ── lines 5-7: the axis of published ratios ──
  const axOp = clamp01(lie * 2 - 0.6) * (1 - smooth(stand * 2));
  if (axOp > 0.01) {
    const a: ReactNode[] = [];
    const l6o = 1 - v(scene.l6Out);
    a.push(<line key="axl" x1={AX0} y1={AXY} x2={ax(smooth(clamp01(lie * 2 - 0.6)))} y2={AXY} stroke={SOFT} strokeWidth={3} />);
    for (const [fv, t] of [
      [0, '0'],
      [0.25, '1/4'],
      [0.5, '1/2'],
      [1, '1'],
    ] as const) {
      a.push(<line key={`t${fv}`} x1={ax(fv)} y1={AXY - 8} x2={ax(fv)} y2={AXY + 8} stroke={SOFT} strokeWidth={2} />);
      a.push(
        <Label key={`tl${fv}`} x={ax(fv)} y={AXY + 36} size={24} fill={SOFT} weight={500}>
          {t}
        </Label>,
      );
    }
    a.push(
      <Label key="axt" x={AX1} y={AXY + 72} size={24} anchor="end" fill={DIM} weight={500}>
        share of layers that are attention
      </Label>,
    );
    a.push(
      <Label key="pub" x={AX0} y={92} size={30} anchor="start" fill={INK} op={v(scene.pubLbl) * (1 - v(scene.pulse))}>
        as published
      </Label>,
    );
    // the straight line of memory and compute (line 7)
    const ml = v(scene.mline);
    if (ml > 0.01) {
      const yTop = AXY - 230;
      a.push(<line key="ml" x1={ax(1)} y1={yTop} x2={lerp(ax(1), ax(0), ml)} y2={lerp(yTop, AXY, ml)} stroke={BLUE_LIT} strokeWidth={4} strokeDasharray="10 6" />);
      if (ml >= 1) {
        const g = (life * 25) % 1;
        a.push(<circle key="mlg" cx={lerp(ax(0), ax(1), g)} cy={lerp(AXY, yTop, g)} r={6} fill="#ffffff" opacity={0.7} />);
      }
      a.push(
        <Label key="mll" x={ax(1)} y={yTop - 18} size={28} anchor="end" fill={BLUE_LIT} op={ml}>
          memory and compute
        </Label>,
      );
    }
    // dots
    const dots = v(scene.dots);
    const pulse = v(scene.pulse);
    HYBRIDS.forEach((h, i) => {
      const u = stag(dots, i, 4, 1);
      if (u <= 0) return;
      const keep = i === 0 || i === 1 ? l6o : 1;
      const e = smooth(u);
      const dx = ax(h.f);
      const dy = AXY + h.dy - (1 - e) * 120;
      const pr = 11 + 5 * bump(pulse * 2 - i * 0.2) + 1.5 * Math.sin(life * 200 + i * 1.3);
      const rowOp = clamp01(u * 2 - 0.6) * l6o;
      a.push(<circle key={`dg${i}`} cx={dx} cy={dy} r={pr + 8} fill={GOLD} opacity={0.2 * e * keep} />);
      a.push(<circle key={`d${i}`} cx={dx} cy={dy} r={pr} fill={GOLD} stroke="#ffffff" strokeWidth={2} opacity={e * keep} />);
      if (rowOp > 0.01) {
        const path = i === 2 ? `M${dx + 10},${dy - 7} L${h.lead},${dy - 34} L${h.lead},${h.row} L${ROW_X - 10},${h.row}` : `M${dx},${dy - pr} L${h.lead},${h.row} L${ROW_X - 10},${h.row}`;
        a.push(<path key={`lp${i}`} d={i === 2 ? path : `M${dx},${dy - pr} L${dx},${h.row} L${ROW_X - 10},${h.row}`} fill="none" stroke={SOFT} strokeWidth={1.5} opacity={rowOp * 0.7} />);
        a.push(
          <Label key={`ll${i}`} x={ROW_X} y={h.row + 10} size={28} anchor="start" fill={INK} op={rowOp}>
            {h.name}
          </Label>,
        );
      }
    });
    // line 6: bracket and the empty middle
    const br = v(scene.bracket) * l6o;
    if (br > 0.01) {
      const x0 = ax(0.08);
      const x1 = lerp(x0, ax(0.25), br);
      a.push(<path key="br" d={`M${x0},${AXY + 52} L${x0},${AXY + 60} L${x1},${AXY + 60} L${x1},${AXY + 52}`} fill="none" stroke={GOLD_LIT} strokeWidth={2.5} />);
      a.push(
        <Label key="brl" x={ax(0.08)} y={AXY + 96} size={28} anchor="start" fill={GOLD_LIT} op={br}>
          all four: 8% to 25%
        </Label>,
      );
    }
    const hf = v(scene.half) * l6o;
    if (hf > 0.01) {
      a.push(<rect key="hz" x={ax(0.42)} y={AXY - 52} width={ax(0.58) - ax(0.42)} height={52} rx={10} fill="none" stroke={DIM} strokeWidth={2} strokeDasharray="6 6" opacity={hf} />);
      a.push(
        <Label key="hzl" x={ax(0.5)} y={AXY - 70} size={28} fill={SOFT} op={hf}>
          half and half: none of these
        </Label>,
      );
    }
    const kt = v(scene.kimiTag) * l6o;
    if (kt > 0.01)
      a.push(
        <Label key="kt" x={ax(0.5)} y={AXY + 130} size={24} anchor="middle" fill={DIM} weight={500} op={kt}>
          Kimi tested 1:1: similar loss, costlier to run
        </Label>,
      );
    // line 7: Kimi's marks, Jamba's tag
    const km = v(scene.kimiMarks);
    const kp = v(scene.kimiPick);
    if (km > 0.01 || kp > 0.01) {
      a.push(<path key="x8" d={`M${ax(0.125) - 9},${AXY + 46} l18,18 m0,-18 l-18,18`} stroke={TROUBLE} strokeWidth={4} opacity={km} />);
      a.push(
        <Label key="x8l" x={AX0} y={AXY + 100} size={26} anchor="start" fill={TROUBLE} op={km}>
          Kimi: 1 in 8 significantly worse than 1 in 4
        </Label>,
      );
      a.push(<path key="v4" d={`M${ax(0.25) - 10},${AXY + 56} l7,8 l14,-16`} fill="none" stroke={RIGHT} strokeWidth={4} opacity={kp} />);
      a.push(
        <Label key="v4l" x={ax(0.25) + 22} y={AXY + 64} size={26} anchor="start" fill={RIGHT} op={kp}>
          Kimi's pick
        </Label>,
      );
    }
    const jb = v(scene.jamba);
    if (jb > 0.01) {
      a.push(<line key="jl" x1={ax(0.125)} y1={AXY - 46} x2={ax(0.125)} y2={AXY - 206} stroke={GOLD_LIT} strokeWidth={1.5} opacity={jb} />);
      a.push(
        <Label key="jt" x={ax(0.125) - 6} y={AXY - 216} size={28} anchor="start" fill={GOLD_LIT} op={jb}>
          Jamba: picked 1 in 8
        </Label>,
      );
      a.push(
        <Label key="jt2" x={ax(0.125) - 6} y={AXY - 252} size={24} anchor="start" fill={SOFT} weight={500} op={v(scene.ablLbl)}>
          from its own ablations (tests varying one choice)
        </Label>,
      );
    }
    els.push(
      <g key="axis" opacity={axOp}>
        {a}
      </g>,
    );
  }

  // ── line 8: the six blue slabs lift out to a tray, drop in early, then late ──
  const tray = v(scene.tray);
  if (inL8) {
    const t: ReactNode[] = [];
    const landedEarly = early >= 0.999 && late <= 0.001;
    for (let k = 0; k < 6; k++) {
      const src = 8 * k + 7;
      const home = { x: 560, y: 250 - k * 17, w: 220, h: 10 };
      const atSlot = (i: number) => ({ x: SX, y: slabY(i), w: SW, h: SH });
      let p = atSlot(src);
      let moving = tray > 0.001;
      if (late > 0.001) {
        const u = smooth(clamp01(late * 1.4 - k * 0.07));
        const a0 = atSlot(k);
        const a1 = atSlot(42 + k);
        p = { x: a0.x, y: lerp(a0.y, a1.y, u) - 50 * bump(u), w: SW, h: SH };
        moving = late < 0.999;
      } else if (early > 0.001) {
        const u = smooth(clamp01(early * 1.4 - k * 0.07));
        const a1 = atSlot(k);
        p = { x: lerp(home.x, a1.x, u), y: lerp(home.y, a1.y, u) - 30 * bump(u), w: lerp(home.w, a1.w, u), h: lerp(home.h, a1.h, u) };
        moving = !landedEarly;
      } else if (tray > 0.001) {
        const u = smooth(clamp01(tray * 1.3 - k * 0.05));
        const a0 = atSlot(src);
        p = { x: lerp(a0.x, home.x, u), y: lerp(a0.y, home.y, u) - 40 * bump(u), w: lerp(a0.w, home.w, u), h: lerp(a0.h, home.h, u) };
      }
      if (moving) t.push(<Slab key={k} id={ID} x={p.x} y={p.y} w={p.w} h={p.h} d={9} color={BLUE} lit={BLUE_LIT} glow={0.5} />);
    }
    els.push(<g key="tray" opacity={smooth(stand)}>{t}</g>);
    els.push(
      <g key="l8l">
        <Label x={560} y={320} size={28} anchor="start" fill={BLUE_LIT} op={v(scene.sameLbl)}>
          same 6 attention layers, two places
        </Label>
        <Label x={SX + SW + 40} y={slabY(3) + 10} size={30} anchor="start" fill={INK} op={smooth(clamp01(early * 2 - 1)) * (1 - smooth(late * 2))}>
          early
        </Label>
        <Label x={SX + SW + 40} y={slabY(45) + 14} size={30} anchor="start" fill={INK} op={smooth(clamp01(late * 2 - 1))}>
          late
        </Label>
        <Label x={820} y={220} size={110} fill={GOLD} weight={800} op={v(scene.qm)}>
          ?
        </Label>
        <Label x={560} y={420} size={36} anchor="start" fill={INK} weight={700} op={v(scene.qm)}>
          early or late?
        </Label>
      </g>,
    );
  }

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />
      <defs>
        <linearGradient id={`${ID}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="50%" stopColor="#ffffff" stopOpacity={0.16} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <Vignette id={ID} />
      {els}
      {top}
    </Camera>
  );
}

export const vizScene = () => scene;
