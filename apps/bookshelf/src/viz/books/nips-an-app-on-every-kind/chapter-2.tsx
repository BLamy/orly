// An App on Every Kind, chapter 2: a friend's naddr link bounces off an app that only knows short notes;
// the client asks the network, finds a recommendation (kind 31989) whose d tag is 30023, follows its a tag
// to the handler card (kind 31990), drops the link into the template's bech32 blank, and the deep link
// opens the article. The chain ends as three events pointing one way.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  Arrow, Avatar, CastDefs, Cross, DIM, Glow, INK, KindBadge, LINE, MONO, Marks, Phone, Pin, RED, ROW_FILL, TEAL,
  TEAL_LIT, Txt, bump, clamp, lerp, seg,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PHONE = { x: 150, y: 290, w: 160, h: 290 };
const TOKEN = { x: 150, y: 100, w: 186, h: 56 };
const REC = { x: 450, y: 335, w: 250, h: 300 };
const HAND = { x: 925, y: 320, w: 520, h: 320 };
const HL = HAND.x - HAND.w / 2; // handler left
const HT = HAND.y - HAND.h / 2; // handler top
const CW = 13.25; // mono 22px advance
const URL_X = HL + 96;
const ROWS = [
  { plat: 'web', pre: 'https://app.example/a/', y: HT + 130 },
  { plat: 'web', pre: 'https://app.example/p/', y: HT + 196 },
  { plat: 'ios', pre: 'app-example://a/', y: HT + 262 },
];
const holeX = (i: number) => URL_X + ROWS[i].pre.length * CW;
const HOLE_W = 8 * CW + 10;
const REG_X = 1010; // the crossed-out central registry, clear of the deep link's arc
// rec card rows
const REC_TOP = REC.y - REC.h / 2;
const D_ROW = { y: REC_TOP + 104, h: 76 };
const A_ROW = { y: REC_TOP + 194, h: 76 };
// the ring of people you follow, around the recommendation
const RING_DEG = [-42, 42, 78, 112, 146, 200];
const RING = RING_DEG.map((d) => {
  const a = (d * Math.PI) / 180;
  return { x: REC.x + Math.cos(a) * 200, y: REC.y + Math.sin(a) * 185, a };
});
// the deep link's arc: from the filled address to the phone
const ARC = { x0: HL + 14, y0: ROWS[0].y, cx: 600, cy: -20, x1: PHONE.x + 30, y1: PHONE.y - PHONE.h / 2 - 6 };
const arcAt = (u: number) => {
  const a = 1 - u;
  return {
    x: a * a * ARC.x0 + 2 * a * u * ARC.cx + u * u * ARC.x1,
    y: a * a * ARC.y0 + 2 * a * u * ARC.cy + u * u * ARC.y1,
  };
};

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), phoneIn: ch('phoneIn'), token: ch('token'), unfold: ch('unfold'), kindLit: ch('kindLit'),
    yourApp: ch('yourApp'), notesOnly: ch('notesOnly'), bounce: ch('bounce'), puzzled: ch('puzzled'),
    fail: ch('fail'), ask: ch('ask'), who: ch('who'), rec: ch('rec'), recKind: ch('recKind'), dRow: ch('dRow'),
    snap: ch('snap'), aRow: ch('aRow'), arrow: ch('arrow'), hand: ch('hand'), byApp: ch('byApp'), pin: ch('pin'),
    rows: ch('rows'), holes: ch('holes'), word: ch('word'), deepOut: ch('deepOut'), bech: ch('bech'), must: ch('must'), aim: ch('aim'), drop: ch('drop'),
    others: ch('others'), solid: ch('solid'), beam: ch('beam'), article: ch('article'), opens: ch('opens'),
    registry: ch('registry'), friend: ch('friend'), social: ch('social'), numbers: ch('numbers'), oneWay: ch('oneWay'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — a link arrives; it names an article; the app only knows short notes
  tl.tween(c.phoneIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(c.token, 1, { at: v.on(0, 'nostr link') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.unfold, 1, { at: v.on(0, 'addresses') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(c.kindLit, 1, { at: v.on(0, 'kind') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.yourApp, 1, { at: v.on(0, 'the app') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.notesOnly, 1, { at: v.on(0, 'short notes') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.bounce, 1, { at: v.on(0, 'short notes') - 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(c.puzzled, 1, { at: v.on(0, 'notes') + 0.05, dur: 0.4, ease: ease.pop });

  // line 1 — a closed app would fail; this one asks who handles 30023, finds a recommendation
  tl.tween(c.fail, 1, { at: v.on(1, 'fail') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.fail, 0, { at: v.on(1, 'instead') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.unfold, 0, { at: v.on(1, 'instead') , dur: 0.7, ease: ease.move });
  tl.tween(c.ask, 1, { at: v.on(1, 'asks') - 0.1, dur: v.on(1, 'recommendation') + 0.6 - v.on(1, 'asks'), ease: ease.linear });
  tl.tween(c.who, 1, { at: v.on(1, 'who handles') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.rec, 1, { at: v.on(1, 'recommendation') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.recKind, 1, { at: v.on(1, '31989') - 0.1, dur: 0.45, ease: ease.move });
  tl.tween(c.dRow, 1, { at: v.on(1, 'identifier') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.snap, 1, { at: v.on(1, 'exactly') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(c.who, 0, { at: v.end(1) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(c.snap, 0, { at: v.end(1) + 0.3, dur: 0.5, ease: ease.move });

  // line 2 — the a tag points at a handler event, published by the app, at a lasting address
  tl.tween(c.aRow, 1, { at: v.on(2, 'address tag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.arrow, 1, { at: v.on(2, 'points') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(c.hand, 1, { at: v.on(2, 'handler') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(c.byApp, 1, { at: v.on(2, 'published') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.pin, 1, { at: v.on(2, 'lasting') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c.byApp, 0, { at: v.end(2) + 0.4, dur: 0.5, ease: ease.move });

  // line 3 — templates, one per platform, each with a bech32 hole the client must fill
  tl.tween(cam, { x: 905, y: 335, k: 1.28 }, { at: v.on(3, 'inside') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(cam, CAMERA_HOME, { at: v.end(3) - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(c.rows, 1, { at: v.on(3, 'one per') - 0.1, dur: v.after(3, 'link type') - v.on(3, 'one per') + 0.1, ease: ease.linear });
  tl.tween(c.holes, 1, { at: v.on(3, 'hole') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.bech, 1, { at: v.on(3, 'bech32') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(c.word, 1, { at: v.on(3, 'bech32') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.must, 1, { at: v.on(3, 'required') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.aim, 1, { at: v.on(3, 'exact entity') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(c.others, 1, { at: v.on(4, 'drops') - 0.1, dur: 0.6, ease: ease.move });

  // line 4 — the entity drops into the blank; a real address; a deep link onto the article
  tl.tween(c.drop, 1, { at: v.on(4, 'drops') - 0.1, dur: v.after(4, 'blank') - v.on(4, 'drops') + 0.1, ease: ease.move });
  tl.tween(c.aim, 0, { at: v.on(4, 'drops'), dur: 0.4, ease: ease.move });
  tl.tween(c.must, 0, { at: v.after(4, 'blank'), dur: 0.5, ease: ease.move });
  tl.tween(c.solid, 1, { at: v.on(4, 'real web address') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.beam, 1, { at: v.on(4, 'deep link') - 0.1, dur: v.on(4, 'lands') - v.on(4, 'deep link') + 0.4, ease: ease.move });
  tl.tween(c.article, 1, { at: v.on(4, 'lands') + 0.2, dur: 0.6, ease: ease.enter });

  // line 5 — the right app opens; no central registry matched them; recommended by someone you follow
  tl.tween(c.opens, 1, { at: v.on(5, 'the right app') - 0.1, dur: 0.8, ease: ease.pop });
  tl.tween(c.registry, 1, { at: v.on(5, 'no central') - 0.1, dur: v.after(5, 'them up') - v.on(5, 'no central') + 0.1, ease: ease.linear });
  tl.tween(c.registry, 2, { at: v.after(5, 'them up') + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(c.deepOut, 1, { at: v.on(5, 'no central') - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(c.friend, 1, { at: v.on(5, 'person you follow') - 0.1, dur: 0.6, ease: ease.pop });

  // line 6 — discovery can be social; three ordinary events (recommendation, handler, article) pointing one way
  tl.tween(c.social, 1, { at: v.on(6, 'discovery') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(c.numbers, 1, { at: v.on(6, 'three') - 0.15, dur: 0.9, ease: ease.linear });
  tl.tween(c.oneWay, 1, { at: v.on(6, 'pointing') - 0.1, dur: 0.6, ease: ease.enter });

  return { tl, cam, c };
}
const scene = buildScene();
const v6 = { askSpan: voice.on(1, 'recommendation') + 0.6 - voice.on(1, 'asks') };

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Token({ x, y, s = 1, opacity = 1, glow = 0, text = 'naddr1…' }: { x: number; y: number; s?: number; opacity?: number; glow?: number; text?: string }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      <Glow x={0} y={0} r={130} color={TEAL} opacity={0.5 + 0.5 * glow} />
      <rect x={-TOKEN.w / 2} y={-TOKEN.h / 2} width={TOKEN.w} height={TOKEN.h} rx={TOKEN.h / 2} fill="#0d3b3a" stroke={TEAL_LIT} strokeWidth={3} />
      <text x={0} y={9} fontSize={27} fontFamily={MONO} fontWeight={700} textAnchor="middle" fill="#e9fffb">{text}</text>
    </g>
  );
}

function CardBody({ x, y, w, h, opacity = 1, lit = 0 }: { x: number; y: number; w: number; h: number; opacity?: number; lit?: number }) {
  return (
    <g opacity={opacity}>
      {lit > 0.01 && <Glow x={x} y={y} r={Math.max(w, h) * 0.75} color={TEAL} opacity={lit} />}
      <rect x={x - w / 2} y={y - h / 2 + 8} width={w} height={h} rx={20} fill="#000" opacity={0.3} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={20} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeWidth={2.5} strokeOpacity={0.65 + 0.35 * lit} />
      <rect x={x - w / 2 + 3} y={y - h / 2 + 3} width={w - 6} height={h / 2} rx={18} fill="#fff" opacity={0.025} />
    </g>
  );
}

function NumberDisc({ x, y, n, u }: { x: number; y: number; n: number; u: number }) {
  if (u <= 0.003) return null;
  return (
    <g transform={`translate(${x}, ${y}) scale(${0.6 + 0.4 * Math.min(1, u)})`} opacity={Math.min(1, u * 2)}>
      <circle r={26} fill={TEAL} stroke="#e9fffb" strokeWidth={2.5} />
      <text y={11} fontSize={30} fontFamily={MONO} fontWeight={800} textAnchor="middle" fill="#04201d">{n}</text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);
  const camK = s.get(scene.cam).k;
  const breathe = Math.sin(life * 1.6);

  const phoneIn = g(c.phoneIn);
  const token = g(c.token);
  const unfold = g(c.unfold);
  const kindLit = g(c.kindLit);
  const bounce = g(c.bounce);
  const puzzled = g(c.puzzled);
  const fail = g(c.fail);
  const ask = g(c.ask);
  const who = g(c.who);
  const rec = g(c.rec);
  const recKind = g(c.recKind);
  const dRow = g(c.dRow);
  const snap = g(c.snap);
  const aRow = g(c.aRow);
  const arrow = g(c.arrow);
  const hand = g(c.hand);
  const byApp = g(c.byApp);
  const pin = g(c.pin);
  const rows = g(c.rows);
  const holes = g(c.holes);
  const bech = g(c.bech);
  const must = g(c.must);
  const aim = g(c.aim);
  const drop = g(c.drop);
  const others = g(c.others);
  const solid = g(c.solid);
  const beam = g(c.beam);
  const article = g(c.article);
  const opens = g(c.opens);
  const registry = g(c.registry);
  const friend = g(c.friend);
  const social = g(c.social);
  const numbers = g(c.numbers);
  const oneWay = g(c.oneWay);

  // the token: flies in, sits above the phone; dips toward the phone and bounces; later drops into the blank
  const bob = Math.sin(life * 1.3) * 4;
  const inX = lerp(560, TOKEN.x, token);
  const dip = 0;
  const tokHome = { x: inX, y: lerp(TOKEN.y - 30, TOKEN.y, token) + bob + dip * 90 };
  const dropTo = { x: holeX(0) + HOLE_W / 2 - 5, y: ROWS[0].y };
  const du = drop;
  const tokX = lerp(tokHome.x, dropTo.x, du);
  const tokY = lerp(tokHome.y, dropTo.y, du) - Math.sin(du * Math.PI) * 110;
  const tokS = lerp(1, 0.55, seg(du, 0.6, 1));
  const tokOp = Math.min(1, token * 2) * (1 - seg(du, 0.92, 1));

  // the three parts of the link
  const parts = [
    { x: 470, label: 'kind' },
    { x: 720, label: 'author' },
    { x: 960, label: 'name' },
  ];

  // rec card placement
  const recY = REC.y + (1 - rec) * 60;
  const recOp = Math.min(1, rec * 2);
  const recKindStr = recKind >= 0.5 ? '31989' : '';
  const recFlip = Math.abs(Math.cos(Math.PI * recKind));

  // handler card
  const handOp = Math.min(1, hand * 2);
  const handS = lerp(0.85, 1, hand);
  const holeGlow = holes * (0.6 + 0.4 * Math.sin(life * 3)) * (1 - solid);
  const bechPulse = bump(seg(bech, 0, 0.5)) + bump(seg(bech, 0.5, 1));

  // phone screen state
  const screen = article > 0 ? 2 : 1;
  const phoneS = 1 + 0.08 * opens;
  const regOn = registry <= 1 ? Math.min(1, registry * 4) : 1 - (registry - 1);

  const beamEnd = arcAt(beam);
  const arcPath = (u: number) => {
    const pts: string[] = [];
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const p = arcAt((i / n) * u);
      pts.push(`${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />
      <g transform="translate(0, 22)">

      {/* ---------------- the ring of people you follow ---------------- */}
      {social > 0.003 && (
        <g>
          <ellipse cx={REC.x} cy={REC.y} rx={200} ry={185} fill="none" stroke={TEAL} strokeWidth={2} strokeDasharray="4 10" opacity={0.6 * social} />
          {RING.map((p, i) => {
            const u = clamp(social * 7 - i);
            const a = p.a + (i === 5 ? 0 : (1 - Math.min(1, u)) * 0.6);
            const px = REC.x + Math.cos(a) * 200;
            const py = REC.y + Math.sin(a) * 185;
            return (
              <g key={i}>
                <Glow x={px} y={py} r={40} color={TEAL} opacity={u * (0.6 + 0.4 * Math.sin(life * 2 + i))} />
                <Avatar x={px} y={py} r={i === 5 ? 28 : 24} color={TEAL_LIT} opacity={i === 5 ? 1 : u} />
              </g>
            );
          })}
        </g>
      )}

      {/* ---------------- the network question ---------------- */}
      {ask > 0.003 && ask < 0.999 &&
        [0, 1, 2].map((i) => {
          const span = v6.askSpan;
          const ph = ask * span / 1.9 - i / 3;
          if (ph < 0) return null;
          const u = ph % 1;
          const fadeOut = 1 - seg(ask, 0.85, 1);
          const r = 40 + u * 520;
          return (
            <path
              key={i}
              d={`M ${PHONE.x + r * Math.cos(-0.7)} ${PHONE.y - 40 + r * Math.sin(-0.7)} A ${r} ${r} 0 0 1 ${PHONE.x + r * Math.cos(0.7)} ${PHONE.y - 40 + r * Math.sin(0.7)}`}
              fill="none"
              stroke={TEAL}
              strokeWidth={4}
              opacity={(1 - u) * 0.9 * fadeOut}
            />
          );
        })}
      <Txt x={560} y={112} size={36} color={INK} weight={700} opacity={who}>
        who handles <tspan fontFamily={MONO} fill={TEAL_LIT}>30023</tspan>?
      </Txt>

      {/* ---------------- the recommendation ---------------- */}
      {rec > 0.003 && (
        <g opacity={recOp * (1 - clamp((camK - 1) / 0.2))}>
          <CardBody x={REC.x} y={recY} w={REC.w} h={REC.h} lit={bump(seg(friend, 0, 1)) * 0.6 + social * 0.4} />
          <KindBadge x={REC.x} y={recY - REC.h / 2 + 46} w={REC.w - 36} h={62} kind={recKindStr} flip={recFlip} glow={0} />
          {/* d row */}
          <g opacity={0.45 + 0.55 * Math.max(dRow, 0.2)}>
            <rect x={REC.x - REC.w / 2 + 18} y={recY - REC.h / 2 + (D_ROW.y - REC_TOP)} width={REC.w - 36} height={D_ROW.h - 10} rx={10} fill={ROW_FILL} stroke={TEAL} strokeOpacity={dRow} strokeWidth={2} />
            <Txt x={REC.x - REC.w / 2 + 40} y={recY - REC.h / 2 + D_ROW.y - REC_TOP + 42} size={28} mono color={DIM} anchor="start" halo={false}>d</Txt>
            {dRow > 0.003 ? (
              <Txt x={REC.x + 22} y={recY - REC.h / 2 + D_ROW.y - REC_TOP + 44} size={34} mono color={TEAL_LIT} weight={700} halo={false} opacity={dRow}>30023</Txt>
            ) : (
              <Marks x={REC.x - 40} y={recY - REC.h / 2 + D_ROW.y - REC_TOP + 33} w={130} seed={7} />
            )}
          </g>
          {/* a row */}
          <g opacity={0.45 + 0.55 * Math.max(aRow, 0.2)}>
            <rect x={REC.x - REC.w / 2 + 18} y={recY - REC.h / 2 + (A_ROW.y - REC_TOP)} width={REC.w - 36} height={A_ROW.h - 10} rx={10} fill={ROW_FILL} stroke={TEAL} strokeOpacity={aRow} strokeWidth={2} />
            <Txt x={REC.x - REC.w / 2 + 40} y={recY - REC.h / 2 + A_ROW.y - REC_TOP + 42} size={28} mono color={DIM} anchor="start" halo={false}>a</Txt>
            {aRow > 0.003 ? (
              <g opacity={aRow}>
                <Txt x={REC.x - 20} y={recY - REC.h / 2 + A_ROW.y - REC_TOP + 44} size={30} mono color={TEAL_LIT} weight={700} halo={false} anchor="start">31990:…</Txt>
              </g>
            ) : (
              <Marks x={REC.x - 40} y={recY - REC.h / 2 + A_ROW.y - REC_TOP + 33} w={130} seed={17} />
            )}
          </g>
          <Txt x={REC.x} y={recY - REC.h / 2 - 22} size={30} color={INK} weight={700}>recommendation</Txt>
        </g>
      )}
      {/* the question snaps onto the d row */}
      {snap > 0.003 && (
        <Arrow x1={TOKEN.x + 60} y1={TOKEN.y + 30} x2={REC.x - REC.w / 2 + 14} y2={D_ROW.y + 33} color={TEAL_LIT} width={4} draw={snap} dash="10 8" />
      )}

      {/* the a tag points at the handler */}
      <Arrow
        x1={REC.x + REC.w / 2 - 8}
        y1={A_ROW.y + 33}
        x2={HL - 8}
        y2={A_ROW.y + 33}
        color={TEAL_LIT}
        width={5 + oneWay * 2}
        head={18 + oneWay * 6}
        draw={arrow}
      />

      {/* ---------------- the handler card ---------------- */}
      {hand > 0.003 && (
        <g opacity={handOp} transform={`translate(${HAND.x}, ${HAND.y}) scale(${handS}) translate(${-HAND.x}, ${-HAND.y})`}>
          <CardBody x={HAND.x} y={HT + lerp(HAND.h, 284, others) / 2} w={HAND.w} h={lerp(HAND.h, 284, others)} lit={bump(seg(solid, 0, 1)) * 0.5} />
          <KindBadge x={HL + 110} y={HT + 46} w={180} h={60} kind="31990" />
          <Txt x={HL + 222} y={HT + 58} size={34} color={INK} weight={700} anchor="start">handler</Txt>
          {/* template rows */}
          {ROWS.map((r, i) => {
            const u = clamp(rows * 3.3 - i * 1.1);
            const fade = i === 0 ? 1 : 1 - others;
            if (u <= 0.003 || fade <= 0.003) return null;
            const filled = i === 0 && drop >= 0.95;
            const hx = holeX(i);
            return (
              <g key={i} opacity={Math.min(1, u * 1.5) * fade} transform={`translate(${(1 - u) * 30}, 0)`}>
                <rect x={HL + 18} y={r.y - 26} width={HAND.w - 36} height={52} rx={10} fill={ROW_FILL} stroke={i === 0 ? TEAL : 'none'} strokeOpacity={solid} strokeWidth={2.5} />
                <rect x={HL + 28} y={r.y - 16} width={54} height={32} rx={8} fill="#22314a" opacity={1 - others} />
                <Txt x={HL + 55} y={r.y + 8} size={20} mono color={INK} weight={700} halo={false} opacity={1 - others}>{r.plat}</Txt>
                <text x={URL_X} y={r.y + 8} fontSize={22} fontFamily={MONO} fontWeight={500} fill={filled ? '#e9fffb' : INK} opacity={0.92}>
                  {r.pre}
                </text>
                {!filled && (
                  <g>
                    {holes > 0.003 && (
                      <rect x={hx - 5} y={r.y - 17} width={HOLE_W} height={34} rx={8} fill="#2a1f05" fillOpacity={0.0} stroke={TEAL_LIT} strokeWidth={2.5} strokeDasharray="6 5" opacity={holes} />
                    )}
                    {holeGlow > 0.01 && <rect x={hx - 9} y={r.y - 21} width={HOLE_W + 8} height={42} rx={10} fill={TEAL} opacity={0.12 * holeGlow} />}
                    {holes < 0.5 && <Marks x={hx + 4} y={r.y} w={HOLE_W - 18} h={9} seed={40 + i} color={INK} opacity={0.5 * (1 - holes * 2)} />}
                    <text opacity={g(c.word)} x={hx} y={r.y + 8} fontSize={22} fontFamily={MONO} fontWeight={700} fill={TEAL_LIT} transform={`translate(${hx + HOLE_W / 2 - 5}, ${r.y}) scale(${1 + 0.12 * bechPulse}) translate(${-(hx + HOLE_W / 2 - 5)}, ${-r.y})`}>
                      {'<bech32>'}
                    </text>
                  </g>
                )}
                {filled && (
                  <g>
                    {solid < 0.999 && <rect x={hx - 5} y={r.y - 17} width={HOLE_W} height={34} rx={8} fill="none" stroke={TEAL_LIT} strokeWidth={2.5} strokeDasharray="6 5" opacity={1 - solid} />}
                    <text x={hx} y={r.y + 8} fontSize={22} fontFamily={MONO} fontWeight={800} fill={TEAL_LIT}>naddr1…</text>
                  </g>
                )}
              </g>
            );
          })}
          <Txt x={HL + HAND.w - 22} y={HT + 56} size={22} color={DIM} weight={500} anchor="end">an example</Txt>
          <Pin x={HL + 6} y={HT + 4} s={1.1 * Math.min(1, pin * 1.3)} opacity={Math.min(1, pin * 2)} />
        </g>
      )}
      {/* published by the app */}
      {byApp > 0.003 && (
        <g opacity={byApp}>
          <rect x={HL + HAND.w - 80} y={HT - 84} width={60} height={60} rx={16} fill="#0d3b3a" stroke={TEAL_LIT} strokeWidth={3} />
          <path d={`M ${HL + HAND.w - 50} ${HT - 70} l 7 14 l 15 2 l -11 10 l 3 15 l -14 -7 l -14 7 l 3 -15 l -11 -10 l 15 -2 Z`} fill={TEAL_LIT} />
          <Txt x={HL + HAND.w - 96} y={HT - 44} size={28} color={INK} weight={600} anchor="end">published by the app</Txt>
        </g>
      )}
      <Txt x={HAND.x} y={HT - 34} size={30} color={TEAL_LIT} weight={700} opacity={must}>client MUST fill the blank</Txt>

      {/* the deep link */}
      {beam > 0.003 && (
        <g>
          <path d={arcPath(beam)} fill="none" stroke={TEAL} strokeWidth={14} opacity={0.18} strokeLinecap="round" />
          <path d={arcPath(beam)} fill="none" stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" />
          {beam < 0.999 && <circle cx={beamEnd.x} cy={beamEnd.y} r={10} fill="#e9fffb" />}
          {beam >= 0.999 &&
            [0, 1, 2].map((k) => {
              const u = (life * 0.45 + k / 3) % 1;
              const p = arcAt(u * 0.92);
              return <circle key={k} cx={p.x} cy={p.y} r={6} fill="#e9fffb" opacity={0.9 * bump(u)} />;
            })}
          {beam >= 0.999 && (
            <Arrow x1={arcAt(0.93).x} y1={arcAt(0.93).y} x2={ARC.x1} y2={ARC.y1} color={TEAL_LIT} width={5 + oneWay * 2} head={18 + oneWay * 6} />
          )}
          <Txt x={arcAt(0.5).x} y={arcAt(0.5).y - 18} size={32} color={TEAL_LIT} weight={700} opacity={seg(beam, 0.3, 0.6) * (1 - g(c.deepOut))}>deep link</Txt>
        </g>
      )}

      {/* ---------------- the phone ---------------- */}
      <g transform={`translate(${PHONE.x}, ${PHONE.y}) scale(${phoneS * lerp(0.9, 1, phoneIn)}) translate(${-PHONE.x}, ${-PHONE.y})`} opacity={phoneIn}>
        <Phone x={PHONE.x} y={PHONE.y} w={PHONE.w} h={PHONE.h} glow={bump(seg(beam, 0.85, 1)) + opens * 0.4}>
          {screen === 1 && (
            <g>
              {/* the app's shelf: short notes only */}
              <KindBadge x={0} y={-82} w={70} h={40} kind="1" />
              <Marks x={-56} y={-38} w={112} h={9} seed={3} color={INK} opacity={0.6} />
              <Marks x={-56} y={-18} w={80} h={9} seed={5} color={INK} opacity={0.6} />
              <Txt x={0} y={62} size={64} color={RED} weight={800} opacity={puzzled * (1 - fail)}>?</Txt>
              <Cross x={0} y={40} r={36} draw={Math.min(1, fail * 1.5)} opacity={fail} />
            </g>
          )}
          {screen === 2 && (
            <g opacity={article}>
              <KindBadge x={0} y={-104} w={124} h={38} kind="30023" opacity={Math.max(0.35, opens)} glow={clamp(numbers * 3 - 2) * 0.6} />
              <rect x={-58} y={-76} width={116} height={14} rx={7} fill={INK} />
              <Marks x={-58} y={-44} w={116} h={8} seed={21} color={INK} opacity={0.65} />
              <Marks x={-58} y={-26} w={116} h={8} seed={23} color={INK} opacity={0.65} />
              <Marks x={-58} y={-8} w={116} h={8} seed={25} color={INK} opacity={0.65} />
              <Marks x={-58} y={10} w={90} h={8} seed={27} color={INK} opacity={0.65} />
            </g>
          )}
        </Phone>
      </g>
      <Txt x={PHONE.x} y={PHONE.y + PHONE.h / 2 + 40} size={28} color={INK} weight={700} opacity={g(c.yourApp) * (1 - opens)}>your app</Txt>
      <Txt x={PHONE.x} y={PHONE.y + PHONE.h / 2 + 70} size={22} color={DIM} weight={500} opacity={g(c.notesOnly) * (1 - opens)}>short notes only</Txt>
      <Txt x={PHONE.x} y={PHONE.y + PHONE.h / 2 + 46} size={28} color={TEAL_LIT} weight={700} opacity={opens}>the right app</Txt>

      {/* the link's three parts, unfolded from the token */}
      {unfold > 0.003 && (
        <g>
          {parts.map((p, i) => {
            const u = clamp(unfold * 1.6 - i * 0.3);
            const hit = i === 0 ? bump(seg(bounce, 0, 0.6)) * 0.82 : 0;
            const px = lerp(lerp(tokHome.x, p.x, u), PHONE.x, hit);
            const py = lerp(lerp(tokHome.y, 240, u), PHONE.y - 10, hit);
            return (
              <g key={p.label} opacity={Math.min(1, u * 2)}>
                {i === 0 && <KindBadge x={px} y={py} w={210} h={80} kind="30023" glow={kindLit * 0.8} />}
                {i === 1 && <Avatar x={px} y={py} r={42} color={INK} />}
                {i === 2 && (
                  <g>
                    <rect x={px - 95} y={py - 38} width={190} height={76} rx={16} fill={ROW_FILL} stroke={LINE} strokeWidth={2} />
                    <Txt x={px - 66} y={py + 11} size={30} mono color={DIM} anchor="start" halo={false}>d</Txt>
                    <Marks x={px - 32} y={py} w={104} h={12} seed={9} color={INK} opacity={0.7} />
                  </g>
                )}
                <Txt x={px} y={py + 84} size={30} color={i === 0 ? TEAL_LIT : INK} weight={600} opacity={1 - Math.min(1, (i === 0 ? bump(seg(bounce, 0, 0.6)) : 0) * 3)}>{i === 0 ? 'article' : p.label}</Txt>
              </g>
            );
          })}
        </g>
      )}
      <Token x={tokX} y={tokY} s={tokS} opacity={tokOp} glow={aim * (0.6 + 0.4 * breathe) + kindLit * unfold} />

      {/* no central registry */}
      {regOn > 0.003 && (
        <g opacity={regOn}>
          <rect x={REG_X - 150} y={56} width={300} height={62} rx={12} fill="#1a2232" stroke={LINE} strokeWidth={2.5} />
          <Txt x={REG_X} y={97} size={28} color={DIM} weight={600} halo={false}>central registry</Txt>
          <Cross x={REG_X} y={87} r={26} width={7} draw={seg(registry, 0.2, 0.5)} />
        </g>
      )}
      {/* someone you follow vouched */}
      {friend > 0.003 && social < 0.999 && (
        <g opacity={Math.min(1, friend * 2) * (1 - social)}>
          <Avatar x={RING[5].x} y={RING[5].y} r={28} color={TEAL_LIT} />
        </g>
      )}
      <Txt x={REC.x + 40} y={74} size={28} color={TEAL_LIT} weight={600} opacity={friend * (1 - social)}>recommended by someone you follow</Txt>
      <Txt x={REC.x + 40} y={74} size={34} color={TEAL_LIT} weight={700} opacity={social}>discovery can be social</Txt>

      {/* three ordinary events */}
      <NumberDisc x={REC.x - REC.w / 2 + 6} y={REC.y - REC.h / 2 + 6} n={1} u={clamp(numbers * 3)} />
      <NumberDisc x={HL + HAND.w - 6} y={HT + 6} n={2} u={clamp(numbers * 3 - 1)} />
      {/* the third event is the article itself (kind 30023), open on the phone; the link that found it is not an event */}
      <NumberDisc x={PHONE.x + PHONE.w / 2 + 18} y={PHONE.y - 112} n={3} u={clamp(numbers * 3 - 2)} />
      </g>
    </Camera>
  );
}

export const vizScene = () => scene;
