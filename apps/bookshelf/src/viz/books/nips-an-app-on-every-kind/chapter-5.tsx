// An App on Every Kind, chapter 5: the event card one last time. Ten books fold into it; its id, its
// signature and its kind are named, and two relays outside it carry it; id and sig lock, the kind stays
// open. A new kind is minted on the number line, is signed, reacted to and zapped on day one, a handler
// teaches clients to open it; anyone can propose a kind and maintainers keep the list; the open line fills
// with room for an app on every kind, and you pick, and can leave, your relay.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  AMBER, Arrow, BLUE, Bolt, CastDefs, Check, DIM, DISTRICTS, DocCard, EventCard, GREEN, Glow, Heart, INK, KeyStamp,
  KindBadge, LINE, MiniCard, NEW_KIND, NumberLine, Padlock, Phone, RED, ROWS, Relay, TEAL, TEAL_LIT, Txt, VIOLET,
  bump, clamp, colonies, kindX, lerp, seg,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
type Place = { x: number; y: number; s: number };
const P_HERO: Place = { x: 400, y: 290, s: 0.8 };
const P_MINT: Place = { x: 230, y: 178, s: 0.46 };
const P_BORN: Place = { x: 880, y: 196, s: 0.54 };
const P_FIN: Place = { x: 640, y: 192, s: 0.5 };
const X0 = 90;
const X1 = 1190;
const LY = 455;
const kx = (k: number) => kindX(k, X0, X1);
const NEW = { x: kx(NEW_KIND), y: LY };
const P_DOT: Place = { x: NEW.x, y: LY, s: 0.03 };
const COLONIES = colonies(X0, X1, LY);
const LABEL_X = 620;
const rowY = (p: Place, f: keyof typeof ROWS) => p.y + (ROWS[f].y + ROWS[f].h / 2 - 274) * p.s;
const BOOK_COLORS = [TEAL, VIOLET, AMBER, BLUE, RED, GREEN, '#f472b6', TEAL_LIT, '#94a3b8', '#fde68a'];
const BOOKS = BOOK_COLORS.map((col, i) => ({ x: 720 + i * 46, h: 150 + ((i * 37) % 5) * 12, col }));
// ten imagined apps, then one on every few thousand kinds (hollow: they could exist)
const TEN = [12500, 25500, 36500, 42000, 45000, 50000, 53000, 56000, 59000, 62500];
const SWEEP = Array.from({ length: 44 }, (_, i) => 700 + i * 1490);
const TAG_AT = kx(54500);

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const place = tl.channel<Place>('place', P_HERO);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), cardIn: ch('cardIn'), books: ch('books'), oneObj: ch('oneObj'), theEvent: ch('theEvent'), pulse: ch('pulse'),
    absorb: ch('absorb'), l0Out: ch('l0Out'),
    idLit: ch('idLit'), sigLit: ch('sigLit'), stamp: ch('stamp'), relays: ch('relays'), carry: ch('carry'), kindLit: ch('kindLit'),
    locks: ch('locks'), spec: ch('spec'), open: ch('open'), l2Out: ch('l2Out'),
    line: ch('line'), pick: ch('pick'), doc: ch('doc'), pr: ch('pr'), build: ch('build'), l3Out: ch('l3Out'),
    born: ch('born'), signed: ch('signed'), reacted: ch('reacted'), zapped: ch('zapped'), handler: ch('handler'), ground: ch('ground'), l4Out: ch('l4Out'),
    ten: ch('ten'), anyone: ch('anyone'), list: ch('list'), checkIn: ch('checkIn'), leave: ch('leave'), tag: ch('tag'), sweep: ch('sweep'), l5Out: ch('l5Out'),
    fin: ch('fin'), finLocks: ch('finLocks'), menu: ch('menu'), lineGlow: ch('lineGlow'), title: ch('title'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — ten books, one object: the event
  tl.tween(c.cardIn, 1, { at: 0, dur: 0.6, ease: ease.enter });
  tl.tween(c.books, 1, { at: v.on(0, 'ten') - 0.05, dur: 0.9, ease: ease.enter });
  tl.tween(c.oneObj, 1, { at: v.on(0, 'one object') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.theEvent, 1, { at: v.on(0, 'the event') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.pulse, 1, { at: v.on(0, 'the event') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(c.absorb, 1, { at: v.on(0, 'making') - 0.1, dur: v.after(0, 'reading it') - v.on(0, 'making') + 0.1, ease: ease.linear });
  tl.tween(c.l0Out, 1, { at: v.at(1) - 0.3, dur: 0.4, ease: ease.move });

  // line 1 — id, signature, kind; then the relays outside the card, which only carry it
  tl.tween(c.idLit, 1, { at: v.on(1, 'hash') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.sigLit, 1, { at: v.on(1, 'signature') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.stamp, 1, { at: v.on(1, 'secret key') - 0.3, dur: 1.2, ease: ease.linear });
  tl.tween(c.kindLit, 1, { at: v.on(1, 'its kind') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.relays, 1, { at: v.on(1, 'relays') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.carry, 1, { at: v.on(1, 'only carry') - 0.1, dur: 1.6, ease: ease.move });

  // line 2 — the core spec sets the first two (id, sig); the kind is open
  tl.tween(c.locks, 1, { at: v.on(2, 'sets the first') - 0.1, dur: v.after(2, 'client') - v.on(2, 'sets the first'), ease: ease.linear });
  tl.tween(c.spec, 1, { at: v.on(2, 'core spec') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.open, 1, { at: v.on(2, 'open') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.l2Out, 1, { at: v.end(2) + 0.3, dur: 0.6, ease: ease.move });

  // line 3 — mint one: an unused number, the agreement, a pull request, two clients and a relay
  tl.tween(place, P_MINT, { at: v.on(3, 'mint') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(c.line, 1, { at: v.on(3, 'mint') - 0.1, dur: 1.1, ease: ease.draw });
  tl.tween(c.pick, 1, { at: v.on(3, 'pick') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.doc, 1, { at: v.on(3, 'write') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(c.pr, 1, { at: v.on(3, 'open a pull') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(c.build, 1, { at: v.on(3, 'two clients') - 0.1, dur: v.after(3, 'relay') - v.on(3, 'two clients') + 0.1, ease: ease.linear });
  tl.tween(c.l3Out, 1, { at: v.end(3) + 0.3, dur: 0.6, ease: ease.move });

  // line 4 — born: signed, reacted to, zapped; a handler teaches clients to open it
  tl.tween(place, P_BORN, { at: v.at(4) - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(c.born, 1, { at: v.on(4, 'born') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c.signed, 1, { at: v.on(4, 'signed') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.reacted, 1, { at: v.on(4, 'reacted') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.zapped, 1, { at: v.on(4, 'zapped') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.handler, 1, { at: v.on(4, 'publishes') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.ground, 1, { at: v.on(4, 'never left') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(c.l4Out, 1, { at: v.end(4) + 0.2, dur: 0.6, ease: ease.move });

  // line 5 — not one app or ten: anyone can propose a kind, maintainers keep the list, cheap enough for an app on every kind
  tl.tween(place, P_DOT, { at: v.on(5, 'whole idea') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(c.ten, 1, { at: v.on(5, 'ten') - 0.15, dur: 0.8, ease: ease.linear });
  tl.tween(c.anyone, 1, { at: v.on(5, 'anyone can propose') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.list, 1, { at: v.on(5, 'maintainers') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.checkIn, 1, { at: v.on(5, 'keep the list') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(c.tag, 1, { at: v.on(5, 'cost') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c.tag, 2, { at: v.on(5, 'low enough') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.sweep, 1, { at: v.on(5, 'an app on') - 0.1, dur: v.after(5, 'every kind') - v.on(5, 'an app on') + 0.1, ease: ease.linear });
  tl.tween(c.l5Out, 1, { at: v.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6 — one little event, a key that is yours, relays you choose and can leave, an open number line
  tl.tween(place, P_FIN, { at: v.on(6, 'one little') - 0.1, dur: 1.3, ease: ease.move });
  tl.tween(c.fin, 1, { at: v.on(6, 'one little') - 0.1, dur: 1.0, ease: ease.enter });
  tl.tween(c.finLocks, 1, { at: v.on(6, 'a key') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.menu, 1, { at: v.on(6, 'relays') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.leave, 1, { at: v.on(6, 'can leave') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(c.lineGlow, 1, { at: v.on(6, 'open number') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(c.title, 1, { at: v.on(5, 'an app on') - 0.1, dur: 0.8, ease: ease.enter });

  return { tl, cam, place, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const c = scene.c;
  const g = (ref: (typeof c)[keyof typeof c]) => s.get(ref);
  const life = g(c.life);
  const pl = s.get(scene.place);

  const cardIn = g(c.cardIn);
  const books = g(c.books);
  const absorb = g(c.absorb);
  const l0Out = g(c.l0Out);
  const idLit = g(c.idLit);
  const sigLit = g(c.sigLit);
  const stamp = g(c.stamp);
  const relays = g(c.relays);
  const carry = g(c.carry);
  const kindLit = g(c.kindLit);
  const locks = g(c.locks);
  const spec = g(c.spec);
  const open = g(c.open);
  const l2Out = g(c.l2Out);
  const line = g(c.line);
  const pick = g(c.pick);
  const doc = g(c.doc);
  const pr = g(c.pr);
  const build = g(c.build);
  const l3Out = g(c.l3Out);
  const born = g(c.born);
  const signed = g(c.signed);
  const reacted = g(c.reacted);
  const zapped = g(c.zapped);
  const handler = g(c.handler);
  const ground = g(c.ground);
  const l4Out = g(c.l4Out);
  const ten = g(c.ten);
  const anyone = g(c.anyone);
  const tag = g(c.tag);
  const sweep = g(c.sweep);
  const l5Out = g(c.l5Out);
  const fin = g(c.fin);
  const finLocks = g(c.finLocks);
  const menu = g(c.menu);
  const leave = g(c.leave);
  const list = g(c.list);
  const checkIn = g(c.checkIn);
  const lineGlow = g(c.lineGlow);
  const title = g(c.title);

  const bob = Math.sin(life * 0.8) * 3 * (pl.s > 0.3 ? 1 : 0);
  const card: Place = { x: pl.x, y: pl.y + bob, s: pl.s };
  const inDot = seg(0.12 - pl.s, 0, 0.09); // 1 when the card is a dot on the line
  const kindStr = born > 0.5 ? String(NEW_KIND) : pick > 0.5 ? String(NEW_KIND) : '';
  const hollowKind = born < 0.5;
  const labelsOn = 1 - l2Out;
  const pulseKind = open * (1 - l2Out) * (0.6 + 0.4 * Math.sin(life * 3));
  const line3 = Math.max(line, 0);

  // right-hand labels (line 1 and 2)
  const parts = [
    { key: 'id', text: 'id: what was said', y: rowY(P_HERO, 'id'), color: TEAL_LIT, u: idLit, lock: clamp(locks * 2) },
    { key: 'kind', text: 'kind: how to read it', y: rowY(P_HERO, 'kind'), color: TEAL_LIT, u: kindLit, lock: -1 },
    { key: 'sig', text: 'sig: who said it', y: rowY(P_HERO, 'sig'), color: AMBER, u: sigLit, lock: clamp(locks * 2 - 1) },
  ];

  // the relays of line 1
  const RA = { x: 140, y: 170 };
  const RB = { x: 140, y: 420 };
  const tokenAt = (u: number) => {
    if (u < 0.5) {
      const k = u / 0.5;
      return { x: lerp(card.x - 160 * card.s, RA.x + 60, k), y: lerp(card.y - 40, RA.y, k) - Math.sin(k * Math.PI) * 30 };
    }
    const k = (u - 0.5) / 0.5;
    return { x: RA.x + 70 + Math.sin(k * Math.PI) * 50, y: lerp(RA.y, RB.y, k) };
  };

  // key stamp (line 1)
  const stDown = seg(stamp, 0, 0.35);
  const stUp = seg(stamp, 0.55, 1);
  const stampOn = stamp > 0.003 && stamp < 0.999;

  const finOp = fin;
  const sweepOp = 1 - l5Out * 0.55;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ---------------- the number line ---------------- */}
      <NumberLine x0={X0} x1={X1} y={LY} draw={line3} ticks={line3} glow={Math.max(ground * (1 - l4Out), anyone * (1 - l5Out), lineGlow)} ends={1} />
      {line3 > 0.003 &&
        DISTRICTS.map((d) => (
          <line key={d.name} x1={kx(d.lo) + 1} y1={LY} x2={kx(d.hi) - 1} y2={LY} stroke={d.color} strokeWidth={6} strokeLinecap="round" opacity={0.55 * seg(line3, 0.6, 1)} />
        ))}
      {lineGlow > 0.003 && (
        <line x1={X0} y1={LY} x2={lerp(X0, X1, lineGlow)} y2={LY} stroke={TEAL_LIT} strokeWidth={5} strokeLinecap="round" opacity={0.9} />
      )}
      {line3 > 0.003 &&
        COLONIES.map((col, ci) => (
          <g key={ci} opacity={seg(line3, 0.5, 1)}>
            <Glow x={col.cx} y={col.cy} r={col.r * 1.7 + 16} color={TEAL} opacity={0.6 + 0.2 * Math.sin(life * 1.1 + ci)} />
            {col.dots.map((d, j) => (
              <circle key={j} cx={d.x} cy={d.y} r={4.6} fill={TEAL_LIT} opacity={0.75 + 0.25 * Math.sin(life * 1.6 + (col.first + j) * 1.7)} />
            ))}
          </g>
        ))}

      {/* the new kind's place on the line */}
      {pick > 0.003 && (
        <g>
          <circle cx={NEW.x} cy={NEW.y} r={12 * Math.min(1, pick * 1.3)} fill={born > 0.5 ? TEAL : 'none'} stroke={TEAL_LIT} strokeWidth={3} strokeDasharray={born > 0.5 ? undefined : '5 4'} />
          <circle cx={NEW.x} cy={NEW.y} r={22 + 5 * Math.sin(life * 2.4)} fill="none" stroke={TEAL_LIT} strokeWidth={2} opacity={0.5 * Math.max(pick * (1 - l3Out), inDot, fin)} />
          <Txt x={NEW.x} y={NEW.y - 50} size={28} color={INK} weight={700} opacity={pick * (1 - pr)}>a free number</Txt>
          <Txt x={NEW.x} y={NEW.y + 46} size={22} color={DIM} weight={500} opacity={Math.min(1, pick * 2)}>an example</Txt>
        </g>
      )}
      {/* a tether from the card to its number */}
      {pick > 0.003 && pl.s > 0.1 && (
        <line x1={card.x} y1={card.y + 274 * card.s} x2={NEW.x} y2={NEW.y - 14} stroke={TEAL} strokeWidth={2} strokeDasharray="5 7" opacity={0.6 * Math.min(1, pick * 2) * (1 - fin)} />
      )}

      {/* line 5: ten imagined apps, a price tag, then room for one on every kind */}
      {ten > 0.003 &&
        TEN.map((k, i) => {
          const u = clamp(ten * 11 - i);
          if (u <= 0) return null;
          const x = kx(k);
          return (
            <g key={k} opacity={Math.min(1, u * 2) * sweepOp * (1 - sweep * 0.0)}>
              <rect x={x - 9} y={LY - 44 - 4 * Math.sin(life * 1.5 + i)} width={18} height={26} rx={4} fill="#0f1a2b" stroke={TEAL_LIT} strokeWidth={2} />
              <line x1={x} y1={LY - 18} x2={x} y2={LY - 4} stroke={TEAL} strokeWidth={1.5} opacity={0.6} />
            </g>
          );
        })}
      {sweep > 0.003 &&
        SWEEP.map((k, i) => {
          const u = clamp(sweep * (SWEEP.length + 6) - i);
          if (u <= 0) return null;
          const x = kx(k);
          return <circle key={k} cx={x} cy={LY} r={6 * Math.min(1, u * 1.5)} fill="none" stroke={TEAL_LIT} strokeWidth={2} opacity={sweepOp * (0.55 + 0.25 * Math.sin(life * 2 + i))} />;
        })}
      <Txt x={570} y={190} size={44} color={INK} weight={700} opacity={anyone * (1 - l5Out)}>anyone can propose</Txt>
      {/* maintainers keep the list: a proposed kind is checked in */}
      {list > 0.003 && l5Out < 0.999 && (() => {
        const bx = 240;
        const by = 236;
        const from = { x: kx(TEN[0]), y: LY - 44 };
        const to = { x: bx - 40, y: by + 36 };
        const fly = seg(checkIn, 0, 0.7);
        const fx = lerp(from.x, to.x, fly);
        const fy = lerp(from.y, to.y, fly) - Math.sin(fly * Math.PI) * 60;
        return (
          <g opacity={Math.min(1, list * 2) * (1 - l5Out)}>
            <rect x={bx - 90} y={by - 64} width={180} height={140} rx={14} fill="#151d2b" stroke={LINE} strokeWidth={2.5} />
            {[0, 1].map((r) => (
              <g key={r}>
                <circle cx={bx - 56} cy={by - 30 + r * 33} r={7} fill={TEAL_LIT} opacity={0.8} />
                <rect x={bx - 38} y={by - 35 + r * 33} width={96 - r * 20} height={10} rx={5} fill={INK} opacity={0.5} />
              </g>
            ))}
            {checkIn > 0.003 && <circle cx={fx} cy={fy} r={7} fill={TEAL_LIT} />}
            {checkIn > 0.7 && <rect x={bx - 38} y={by + 31} width={70} height={10} rx={5} fill={INK} opacity={0.5 * seg(checkIn, 0.7, 1)} />}
            <Check x={bx + 56} y={by + 36} r={13} width={5} draw={seg(checkIn, 0.7, 1)} />
            <Txt x={bx} y={by - 100} size={28} color={INK} weight={700}>maintainers keep the list</Txt>
          </g>
        );
      })()}
      {tag > 0.003 && (() => {
        const on = tag <= 1 ? tag : 1;
        const shrink = tag > 1 ? tag - 1 : 0;
        const sc = lerp(1.2, 0.8, shrink);
        return (
          <g opacity={Math.min(1, on * 2) * (1 - l5Out)}>
            <line x1={TAG_AT} y1={LY - 8} x2={TAG_AT} y2={LY - 70} stroke={INK} strokeWidth={2} opacity={0.6} />
            <g transform={`translate(${TAG_AT}, ${LY - 100}) scale(${sc}) rotate(-12)`}>
              <path d="M -46 -24 L 30 -24 L 52 0 L 30 24 L -46 24 Z" fill={AMBER} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} />
              <circle cx={30} cy={0} r={6} fill="#0a1220" />
              <text x={-8} y={9} fontSize={26} fontWeight={800} textAnchor="middle" fill="#3b2300" fontFamily="sans-serif">cost</text>
            </g>
          </g>
        );
      })()}

      {/* ---------------- line 0: ten books fold into the card ---------------- */}
      {books > 0.003 && absorb < 0.999 && (
        <g opacity={1 - l0Out}>
          <line x1={700} y1={442} x2={1180} y2={442} stroke={LINE} strokeWidth={4} strokeLinecap="round" opacity={0.6 * (1 - absorb)} />
          {BOOKS.map((b, i) => {
            const appear = clamp(books * 12 - i);
            const fly = clamp(absorb * 12 - i * 1.0);
            if (appear <= 0 || fly >= 1) return null;
            const x = lerp(b.x, card.x, fly * fly);
            const y = lerp(440 - b.h / 2, card.y, fly);
            const sc = lerp(1, 0.2, fly);
            return (
              <g key={i} opacity={Math.min(1, appear * 2) * (1 - seg(fly, 0.7, 1))} transform={`translate(${x}, ${y}) scale(${sc})`}>
                <rect x={-17} y={-b.h / 2} width={34} height={b.h} rx={5} fill={b.col} opacity={0.85} />
                <rect x={-17} y={-b.h / 2 + 16} width={34} height={6} fill="#0a1220" opacity={0.35} />
                <rect x={-17} y={b.h / 2 - 22} width={34} height={6} fill="#0a1220" opacity={0.35} />
              </g>
            );
          })}
          <Txt x={940} y={488} size={30} color={INK} weight={600} opacity={books * (1 - absorb)}>this series: ten books</Txt>
        </g>
      )}
      <g opacity={1 - l0Out}>
        <Txt x={940} y={150} size={52} color={INK} weight={700} opacity={g(c.oneObj)}>one object</Txt>
        <Txt x={940} y={214} size={44} color={TEAL_LIT} weight={700} opacity={g(c.theEvent)}>the event</Txt>
      </g>

      {/* ---------------- line 1: the relays ---------------- */}
      {relays > 0.003 && (
        <g opacity={Math.min(1, relays * 2) * labelsOn}>
          <Relay x={RA.x} y={RA.y} w={120} h={62} glow={bump(seg(carry, 0.4, 0.6)) * 0.8} />
          <Relay x={RB.x} y={RB.y} w={120} h={62} glow={bump(seg(carry, 0.85, 1)) * 0.8} />
          <Txt x={RA.x - 10} y={RA.y + (RB.y - RA.y) / 2 + 10} size={30} color={VIOLET} weight={700}>relays</Txt>
          {carry > 0.003 && carry < 0.999 && (() => {
            const p = tokenAt(carry);
            return <rect x={p.x - 14} y={p.y - 18} width={28} height={36} rx={6} fill="#0f1a2b" stroke={TEAL_LIT} strokeWidth={2.5} />;
          })()}
          {carry >= 0.999 &&
            [0, 1].map((k) => {
              const u = (life * 0.35 + k / 2) % 1;
              return <circle key={k} cx={RA.x + 70 + Math.sin(u * Math.PI) * 40} cy={lerp(RA.y + 30, RB.y - 30, u)} r={5} fill={VIOLET} opacity={bump(u)} />;
            })}
        </g>
      )}

      {/* ---------------- the event card ---------------- */}
      <EventCard
        x={card.x}
        y={card.y}
        s={card.s}
        opacity={cardIn * seg(pl.s, 0.2, 0.34)}
        labels={0}
        base={0.55}
        lit={{
          id: 0.55 + 0.45 * idLit * labelsOn + 0.45 * finLocks,
          sig: 0.55 + 0.45 * Math.max(sigLit * labelsOn, signed * (1 - l4Out), finLocks),
          kind: 0.6 + 0.4 * Math.max(kindLit, born),
        }}
        kind={kindStr}
        kindHollow={hollowKind && (open > 0.5 || pick > 0.5)}
        kindGlow={Math.max(pulseKind, kindLit * labelsOn * 0.6, bump(born) * 0.8, fin * (0.5 + 0.3 * Math.sin(life * 2.2)))}
        rim={Math.max(bump(g(c.pulse)), bump(seg(absorb, 0.6, 1)) * 0.6)}
      />
      {/* the key stamp of line 1 */}
      {stampOn && (
        <KeyStamp x={card.x + 110 * card.s + 40} y={rowY(P_HERO, 'sig') - 120 + 110 * stDown - 140 * stUp} r={42} rot={-18 + 18 * stDown} opacity={Math.min(1, stamp * 6) * (1 - stUp)} />
      )}

      {/* right-hand labels with padlocks */}
      {parts.map((p) => {
        if (p.u <= 0.003) return null;
        const kindOpen = p.key === 'kind' && open > 0.5;
        return (
          <g key={p.key} opacity={Math.min(1, p.u * 2) * labelsOn}>
            {<line x1={card.x + 160 * card.s + 6} y1={p.y} x2={LABEL_X - 50} y2={p.y} stroke={p.color} strokeWidth={2} opacity={0.5} />}
            {p.lock >= 0 && <Padlock x={LABEL_X - 26} y={p.y - 6} s={0.9} closed={p.lock} color={p.color} opacity={p.lock > 0 ? 1 : 0} />}
            {p.key === 'kind' && open > 0.003 && (
              <g transform={`translate(${LABEL_X - 26}, ${p.y - 6}) scale(${0.9 + 0.08 * Math.sin(life * 3)})`} opacity={open}>
                <Padlock x={0} y={0} s={1} closed={0} color={TEAL_LIT} />
              </g>
            )}
            <Txt x={LABEL_X} y={p.y + 10} size={30} color={p.color} weight={700} anchor="start" opacity={kindOpen ? 1 - open : 1}>{p.text}</Txt>
            {p.key === 'kind' && <Txt x={LABEL_X} y={p.y + 10} size={34} color={TEAL_LIT} weight={800} anchor="start" opacity={open}>kind: open</Txt>}
          </g>
        );
      })}
      <Txt x={LABEL_X - 44} y={58} size={26} color={DIM} weight={600} anchor="start" opacity={spec * labelsOn}>fixed by the core spec</Txt>

      {/* ---------------- line 3: the agreement, a pull request, two clients and a relay ---------------- */}
      {doc > 0.003 && l3Out < 0.999 && (() => {
        const dx = lerp(560, 930, pr);
        const dy = lerp(200, 180, pr);
        const ds = lerp(1, 0.62, pr);
        return (
          <g opacity={1 - l3Out}>
            {pr > 0.003 && (
              <g opacity={Math.min(1, pr * 2)}>
                <rect x={930 - 100} y={100} width={200} height={160} rx={16} fill="#151d2b" stroke={LINE} strokeWidth={2.5} />
                <Txt x={930} y={86} size={28} color={INK} weight={700}>registry</Txt>
              </g>
            )}
            <g transform={`translate(${dx}, ${dy}) scale(${ds}) translate(${-dx}, ${-dy})`}>
              <DocCard x={dx} y={dy} w={150} h={190} fill={doc} />
            </g>
            <Txt x={560} y={330} size={28} color={INK} weight={600} opacity={Math.min(1, doc * 3) * (1 - pr)}>what its tags mean</Txt>
            {pr > 0.003 && pr < 0.999 && <Arrow x1={650} y1={190} x2={820} y2={182} color={INK} width={4} draw={pr} />}
            <Txt x={735} y={160} size={24} color={DIM} weight={600} opacity={bump(pr) * 1.4 > 1 ? 1 : bump(pr) * 1.4}>pull request</Txt>
            {build > 0.003 && (
              <g>
                {[0, 1].map((k) => {
                  const u = clamp(build * 3 - k);
                  const px = 1130;
                  const py = 130 + k * 100;
                  return (
                    <g key={k} opacity={Math.min(1, u * 2)}>
                      <line x1={px - 26} y1={py} x2={1030} y2={py < 180 ? 160 : 200} stroke={TEAL} strokeWidth={2.5} strokeDasharray={`${120 * u} 120`} />
                      <Phone x={px} y={py} w={48} h={86} />
                    </g>
                  );
                })}
                <g opacity={clamp(build * 3 - 2)}>
                  <line x1={930} y1={260} x2={930} y2={296} stroke={VIOLET} strokeWidth={2.5} />
                  <Relay x={950} y={320} w={110} h={46} />
                </g>
                <Txt x={930} y={394} size={26} color={INK} weight={600} opacity={clamp(build * 3 - 2)}>2 clients + 1 relay</Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------------- line 4: day one ---------------- */}
      {(signed > 0.003 || reacted > 0.003 || zapped > 0.003) && l4Out < 0.999 && (
        <g opacity={1 - l4Out}>
          {[
            { u: signed, y: 110, text: 'signed', icon: 0 },
            { u: reacted, y: 195, text: 'reacted to', icon: 1 },
            { u: zapped, y: 280, text: 'zapped', icon: 2 },
          ].map((a) => {
            if (a.u <= 0.003) return null;
            const ix = lerp(1250, 1024, a.u);
            const iy = a.y - Math.sin(a.u * Math.PI) * 40;
            return (
              <g key={a.text}>
                {a.u >= 0.999 && <Glow x={1024} y={a.y} r={44} color={a.icon === 0 ? AMBER : a.icon === 1 ? RED : AMBER} opacity={0.5} />}
                {a.icon === 0 && <KeyStamp x={ix} y={iy} r={26} rot={Math.sin(life) * 6} />}
                {a.icon === 1 && <Heart x={ix} y={iy + 4} s={1.2} />}
                {a.icon === 2 && <Bolt x={ix} y={iy} s={1.1} />}
                <Txt x={1060} y={a.y + 10} size={32} color={INK} weight={700} anchor="start" opacity={a.u}>{a.text}</Txt>
              </g>
            );
          })}
        </g>
      )}
      {handler > 0.003 && l4Out < 0.999 && (
        <g opacity={Math.min(1, handler * 2) * (1 - l4Out)}>
          <MiniCard x={lerp(300, 560, handler)} y={196} w={210} h={150} kind="31990" rows={[{ k: '', v: <Txt x={-10} y={8} size={26} color={INK} weight={700} halo={false}>handler</Txt> }]} />
          <Arrow x1={lerp(300, 560, handler) + 110} y1={196} x2={card.x - 122} y2={196} color={TEAL_LIT} width={4} draw={seg(handler, 0.5, 1)} dash="9 7" />
          <Txt x={lerp(300, 560, handler)} y={100} size={24} color={DIM} weight={600}>teaches clients</Txt>
        </g>
      )}

      {/* ---------------- line 6: the final image ---------------- */}
      {fin > 0.003 && (
        <g opacity={finOp}>
          {/* padlocks on id and sig */}
          {[
            { y: P_FIN.y + (ROWS.id.y + ROWS.id.h / 2 - 274) * P_FIN.s, col: TEAL_LIT },
            { y: P_FIN.y + (ROWS.sig.y + ROWS.sig.h / 2 - 274) * P_FIN.s, col: AMBER },
          ].map((p, i) => (
            <Padlock key={i} x={P_FIN.x + 130} y={p.y - 4 + bob} s={0.9} closed={finLocks} color={p.col} opacity={finLocks} />
          ))}
          <g transform={`translate(${P_FIN.x + 130}, ${P_FIN.y + (ROWS.kind.y + ROWS.kind.h / 2 - 274) * P_FIN.s - 4 + bob}) scale(${0.95 + 0.08 * Math.sin(life * 3)})`} opacity={finLocks}>
            <Padlock x={0} y={0} s={0.9} closed={0} color={TEAL_LIT} />
          </g>
          {/* pick your relay */}
          {menu > 0.003 && (
            <g opacity={Math.min(1, menu * 2)}>
              {[0, 1, 2].map((k) => {
                const u = clamp(menu * 3 - k * 0.6);
                const chosen = k === 0 ? 1 - leave : k === 1 ? leave : 0;
                return (
                  <g key={k} transform={`translate(${(1 - u) * -40}, 0)`} opacity={u}>
                    <Relay x={260} y={140 + k * 62} w={130} h={46} glow={chosen * (0.6 + 0.2 * Math.sin(life * 2))} />
                  </g>
                );
              })}
              {/* the card's link to the relay you chose; on "can leave" it moves to another */}
              {(() => {
                const ry = 140 + 62 * leave;
                const u = clamp(menu * 2 - 0.6);
                const x1 = 340;
                const x0 = P_FIN.x - 108;
                return (
                  <g opacity={u}>
                    <path d={`M ${x0} ${P_FIN.y + bob} C ${x0 - 80} ${P_FIN.y + bob} ${x1 + 80} ${ry} ${x1} ${ry}`} fill="none" stroke={VIOLET} strokeWidth={4} strokeLinecap="round" opacity={0.85} />
                    <circle cx={x1} cy={ry} r={6} fill={VIOLET} />
                  </g>
                );
              })()}
              <Txt x={260} y={96} size={28} color={VIOLET} weight={700}>pick your relay</Txt>
            </g>
          )}
        </g>
      )}
      {title > 0.003 && (
        <g opacity={title}>
          <Txt x={1010} y={205 + (1 - title) * 14} size={56} color={INK} weight={800}>an app on</Txt>
          <Txt x={1010} y={272 + (1 - title) * 14} size={56} color={TEAL_LIT} weight={800}>every kind</Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
