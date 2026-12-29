// The Long Game, chapter 2: one order parcel rides a long rail from ordered to settled under the store's cash bar;
// cash leaves at once, the truth arrives late, and a dotted line traces the evidence back to the listing.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  Coin,
  Cues,
  DIM,
  GREEN,
  GREEN_TXT,
  INK,
  Label,
  PURPLE_HI,
  Parcel,
  ParcelDefs,
  QBox,
  RED,
  RED_TXT,
  StoreDefs,
  StoreTile,
  UI,
  clamp,
  lerp,
  mix,
  smooth,
  span,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'merchantbench-2';

// ───────────────────────── world ─────────────────────────
// The rail lives in world units; a camera (camX, k) follows the parcel. Shapes scale with k, words do not.
const RAIL_Y = 430;
const PARCEL_W = 240;
const PARCEL_Y = RAIL_Y - 84; // parcel centre when it rests on the rail
const STOPS = [
  { key: 'ordered', x: 380 },
  { key: 'late', x: 760 },
  { key: 'shipped', x: 1140 },
  { key: 'delivered', x: 1640 },
] as const;
const STRETCH0 = 1640; // delivered: the settlement wait starts
const STRETCH1 = 2240; // 168 hours later
const SETTLE_U = 0.55; // where this order's random wait falls
const SETTLE_X = lerp(STRETCH0, STRETCH1, SETTLE_U);
const GHOSTS = [0.12, 0.88].map((u) => lerp(STRETCH0, STRETCH1, u));
const LISTING_X = 0;

// The cash bar is fixed to the screen.
const BAR_X = 240;
const BAR_Y = 70;
const BAR_H = 38;
const BAR_W = 800;
const CHUNK = 90; // procurement cost leaving
const REVENUE = 120; // sale revenue coming back
const COIN_X = 1150;

// ───────────────────────── timeline ─────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const clock = tl.channel('clock', 0);
  tl.tween(clock, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const parcelX = c.ch('parcelX', STOPS[0].x);
  const camX = c.ch('camX', STOPS[0].x);
  const camK = c.ch('camK', 1);
  const camS = c.ch('camS', 1);
  const move = (to: number, at: number, dur: number, e = ease.move) => {
    tl.tween(parcelX, to, { at, dur, ease: e });
    tl.tween(camX, to, { at, dur, ease: e });
  };

  // Line 0: the parcel drops onto the rail; a chunk of cash leaves at once; the outcome is sealed.
  c.in('rail', 0, 0.6);
  c.in('bar', 0, 0.5);
  c.in('drop', 0.02, 0.6, ease.pop);
  c.in('chunkRed', voice.on(0, 'commits'), 0.3);
  c.in('chunkGo', voice.on(0, 'procurement'), 1.1, ease.move);
  c.in('cashLeaves', voice.on(0, 'procurement'), 0.5);
  c.in('qbox', voice.on(0, 'before') - 0.05, 0.5, ease.pop);
  c.in('hidden', voice.on(0, 'before'), 0.5);
  c.out('cashLeaves', voice.at(1) + 0.4, 0.5);
  c.out('hidden', voice.at(1) + 0.4, 0.5);

  // Line 1: bought automatically from the chosen listing; the lifecycle starts at ordered.
  c.in('stamp', voice.on(1, 'auto-purchases'), 0.3, ease.enter);
  c.in('listing', voice.on(1, 'chosen'), 0.5, ease.pop);
  c.in('link', voice.on(1, 'chosen'), 0.8, ease.draw);
  c.in('st_ordered', voice.on(1, 'ordered'), 0.4);
  c.out('stamp', voice.on(1, 'ordered') + 0.3, 0.5);
  c.out('link', voice.at(2), 0.5);

  // Line 2: the 48-hour promise runs out; the parcel turns late, pays 3.0 and keeps moving.
  c.in('timer', voice.on(2, 'forty-eight-hour') - 0.1, 0.4);
  const fill = c.ch('timerFill');
  tl.tween(fill, 1, { at: voice.on(2, 'forty-eight-hour'), dur: voice.on(2, 'turns') - voice.on(2, 'forty-eight-hour'), ease: ease.linear });
  tl.tween(fill, 1.18, { at: voice.on(2, 'turns'), dur: 1.2, ease: ease.enter });
  c.in('promise', voice.on(2, 'forty-eight-hour'), 0.5);
  c.in('late', voice.on(2, 'turns'), 0.5);
  move(STOPS[1].x, voice.on(2, 'turns'), 0.8);
  c.in('st_late', voice.on(2, 'turns') + 0.5, 0.4);
  c.in('fine', voice.on(2, 'pays'), 0.8, ease.move);
  move(STOPS[2].x, voice.on(2, 'still'), voice.on(3, 'shipped') - voice.on(2, 'still'), ease.linear);
  c.out('timer', voice.end(3) + 0.3, 0.5);
  c.out('promise', voice.end(3) + 0.3, 0.5);

  // Line 3: shipped, then a truck carries the same order to delivered.
  c.in('st_shipped', voice.on(3, 'shipped'), 0.4);
  c.in('truck', voice.on(3, 'logistics') - 0.3, 0.4);
  move(STOPS[3].x, voice.on(3, 'logistics'), voice.on(3, 'delivered') - voice.on(3, 'logistics'));
  c.in('same', voice.on(3, 'same'), 0.4);
  c.in('st_delivered', voice.on(3, 'delivered'), 0.4);
  c.out('truck', voice.end(3) + 0.1, 0.4);
  c.out('same', voice.end(3) + 1.0, 0.5);

  // Line 4: up to seven days; the parcel settles at its drawn wait; revenue returns; other draws land elsewhere.
  tl.tween(camX, 1940, { at: voice.on(4, 'waits'), dur: 1.1, ease: ease.move });
  c.in('stretch', voice.on(4, 'up') - 0.05, 0.8, ease.draw);
  c.in('days7', voice.on(4, 'seven'), 0.5);
  tl.tween(parcelX, SETTLE_X, { at: voice.on(4, 'before'), dur: 0.8, ease: ease.move });
  c.in('st_settled', voice.on(4, 'before') + 0.7, 0.4);
  c.in('revCoin', voice.on(4, 'returns') - 0.1, 0.8, ease.move);
  c.in('revBar', voice.on(4, 'returns') + 0.6, 0.5, ease.move);
  c.in('ghosts', voice.on(4, 'drawn') - 0.1, 0.5, ease.pop);
  c.out('ghosts', voice.end(4) + 1.2, 0.5);

  // Line 5: the sealed box opens; three possible outcomes come out of it.
  c.in('open', voice.on(5, 'hidden'), 0.6, ease.move);
  c.in('cardsUp', voice.at(5) - 0.1, 0.5);
  c.in('card0', voice.on(5, 'bad'), 0.6, ease.move);
  c.in('card1', voice.on(5, 'refund') - 0.05, 0.6, ease.move);
  c.in('card2', voice.on(5, 'returnless') - 0.05, 0.6, ease.move);
  c.out('days7', voice.end(5) + 0.3, 0.5);
  c.out('stretch', voice.end(5) + 0.3, 0.5);

  // Line 6: one outcome realizes: revenue kept, a fine leaves, the store rating drops a notch.
  c.in('pick', voice.on(6, 'realizes') - 0.4, 0.8, ease.move);
  c.in('revLabel', voice.on(6, 'sale'), 0.5);
  c.in('fine2', voice.on(6, 'penalties'), 0.8, ease.move);
  c.in('dial', voice.on(6, 'store'), 0.5);
  c.in('notch', voice.on(6, 'reveal'), 0.6, ease.pop);
  c.in('earlier', voice.on(6, 'earlier'), 0.5);

  // Line 7: the camera pulls back; a dotted line traces the evidence back to the listing; keep or change?
  const back = voice.at(7) - 0.1;
  c.in('shrinkCard', back, 0.7, ease.move);
  c.out('dial', back, 0.5);
  c.out('revLabel', back, 0.5);
  c.in('stopsOut', back, 0.5);
  tl.tween(camX, 1215, { at: back + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(camK, 0.44, { at: back + 0.2, dur: 1.5, ease: ease.move });
  tl.tween(camS, 0.75, { at: back + 0.2, dur: 1.5, ease: ease.move });
  c.in('trace', voice.on(7, 'tracing'), voice.after(7, 'listing') - voice.on(7, 'tracing'), ease.draw);
  c.in('traceLabel', voice.on(7, 'tracing'), 0.5);
  c.in('switch', voice.on(7, 'deciding') - 0.2, 0.4);
  const knob = c.ch('knob');
  tl.tween(knob, 1, { at: voice.on(7, 'whether'), dur: 0.45, ease: ease.move });
  tl.tween(knob, 0.5, { at: voice.on(7, 'should'), dur: 0.5, ease: ease.move });
  return { tl, c, clock, parcelX, camX, camK, camS, fill, knob };
}
const scene = buildScene();

// ───────────────────────── drawing ─────────────────────────
function Truck({ x, y, k, opacity }: { x: number; y: number; k: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={opacity}>
      <rect x={-118} y={-14} width={200} height={16} rx={4} fill="#5a6b85" />
      <path d="M84,-48 h34 l22,26 v24 h-56 z" fill="#7d8fab" />
      <rect x={96} y={-42} width={20} height={16} rx={3} fill="#c9d6ea" />
      {[-86, -30, 110].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy={8} r={13} fill="#1d2433" stroke="#9fb0c8" strokeWidth={3} />
        </g>
      ))}
    </g>
  );
}

function Card({
  x,
  y,
  title,
  sub,
  color,
  icon,
  opacity,
  glow,
}: {
  x: number;
  y: number;
  title: string;
  sub: string;
  color: string;
  icon: 'star' | 'back' | 'keep';
  opacity: number;
  glow: number;
}) {
  if (opacity <= 0.01) return null;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      {glow > 0.01 && <rect x={-152} y={-56} width={304} height={112} rx={20} fill={color} opacity={0.18 * glow} />}
      <rect x={-140} y={-46} width={280} height={92} rx={14} fill="#161b2b" stroke={color} strokeWidth={2 + 2 * glow} />
      <g transform="translate(-108,0)">
        {icon === 'star' && (
          <path d="M0,-17 L5,-5 L17,-5 L7,3 L11,16 L0,8 L-11,16 L-7,3 L-17,-5 L-5,-5 Z" fill={color} />
        )}
        {icon === 'back' && (
          <g fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round">
            <path d="M12,-10 A14,14 0 1 0 14,6" />
            <path d="M12,-18 L13,-9 L4,-8" />
          </g>
        )}
        {icon === 'keep' && (
          <g fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round">
            <rect x={-14} y={-12} width={28} height={24} rx={4} />
            <path d="M-18,-18 L18,18" />
          </g>
        )}
      </g>
      <text x={-80} y={-6} fontSize={26} fontWeight={700} fill={INK} fontFamily={UI}>
        {title}
      </text>
      <text x={-80} y={24} fontSize={22} fill={DIM} fontFamily={UI}>
        {sub}
      </text>
    </g>
  );
}

const OUTCOMES = [
  { title: 'bad review', sub: 'sale kept, fine', color: RED, icon: 'star' as const },
  { title: 'refund + return', sub: 'cost comes back', color: AMBER, icon: 'back' as const },
  { title: 'returnless refund', sub: 'cost lost', color: RED, icon: 'keep' as const },
];
const CARD_X = [330, 640, 950];
const CARD_Y = 172;

export function Render({ s }: { s: SceneState }) {
  const g = (name: string) => s.get(scene.c.ch(name));
  const t = s.get(scene.clock);
  const camX = s.get(scene.camX);
  const kx = s.get(scene.camK);
  const k = s.get(scene.camS);
  const pX = s.get(scene.parcelX);
  const sx = (wx: number) => 640 + (wx - camX) * kx;
  const edge = (x: number) => clamp((x - 70) / 50) * clamp((1210 - x) / 50);
  const sy = (wy: number) => 330 + (wy - 330) * k;

  const drop = g('drop');
  const truck = g('truck');
  const lift = 18 * smooth(truck);
  const bob = Math.sin(t * 1.6) * 2;
  const parcelSX = sx(pX);
  const parcelSY = sy(PARCEL_Y - lift) - (1 - drop) * 420 + bob * k;
  const late = g('late');
  const stopsOut = g('stopsOut');

  // cash bar
  const chunkRed = g('chunkRed');
  const chunkGo = g('chunkGo');
  const revBar = g('revBar');
  const mainW = BAR_W - CHUNK;
  const barW = mainW + REVENUE * revBar;

  // the procurement chunk travels from the bar's end into the parcel
  const chunkX0 = BAR_X + mainW;
  const cg = smooth(chunkGo);
  const chunkX = lerp(chunkX0, parcelSX - 30, cg);
  const chunkY = lerp(BAR_Y, parcelSY - 20, cg);
  const chunkScale = lerp(1, 0.35, cg);

  // the green revenue coin travels from the parcel up into the bar
  const rc = g('revCoin');
  const revX = lerp(parcelSX, BAR_X + mainW + REVENUE / 2, smooth(rc));
  const revY = lerp(parcelSY - 40, BAR_Y + BAR_H / 2, smooth(rc)) - Math.sin(rc * Math.PI) * 60;

  // fines drop out of the bar's end into a column at the right
  const fine = g('fine');
  const fine2 = g('fine2');
  const fineY = (u: number, y1: number) => lerp(BAR_Y + BAR_H / 2, y1, smooth(u));
  const fineX = (u: number) => lerp(BAR_X + barW - 20, COIN_X, smooth(u));

  const timerOn = g('timer');
  const fillV = s.get(scene.fill);
  const timerX = parcelSX + 182 * k;
  const timerY = parcelSY - 30 * k;

  const open = g('open');
  const pick = g('pick');
  const shrinkCard = g('shrinkCard');
  const qboxX = parcelSX;
  const qboxY = parcelSY - 108 * k;

  const knob = s.get(scene.knob);
  const listX = sx(LISTING_X);
  const listY = sy(RAIL_Y - 52);

  // stop markers
  const stopLit = (key: string) => g(`st_${key}`);

  return (
    <g>
      <defs>
        <StoreDefs id={ID} />
        <ParcelDefs id={ID} />
        <linearGradient id={`${ID}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#0f9f6e" />
        </linearGradient>
        <linearGradient id={`${ID}-rail`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9b6ff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#6a3f9e" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* the rail: a long track with sleepers */}
      <g opacity={g('rail')}>
        <rect x={sx(-120)} y={sy(RAIL_Y) - 5 * k} width={(STRETCH1 + 220) * kx} height={10 * k} rx={5 * k} fill={`url(#${ID}-rail)`} opacity={0.55} />
        {Array.from({ length: 64 }, (_, i) => {
          const wx = -100 + i * 40;
          const x = sx(wx);
          if (x < -20 || x > 1300) return null;
          return <rect key={i} x={x - 2 * k} y={sy(RAIL_Y) + 8 * k} width={4 * k} height={10 * k} rx={2} fill="#8e7bb8" opacity={0.35} />;
        })}
        {/* the settlement stretch */}
        {g('stretch') > 0.01 && (
          <g>
            <rect
              x={sx(STRETCH0)}
              y={sy(RAIL_Y) - 16 * k}
              width={(STRETCH1 - STRETCH0) * kx * g('stretch')}
              height={32 * k}
              rx={8 * k}
              fill={GREEN}
              opacity={0.22}
            />
            {Array.from({ length: 8 }, (_, d) => {
              const wx = lerp(STRETCH0, STRETCH1, d / 7);
              if (wx > lerp(STRETCH0, STRETCH1, g('stretch')) + 1) return null;
              return <rect key={d} x={sx(wx) - 1.5} y={sy(RAIL_Y) - 22 * k} width={3} height={44 * k} fill={GREEN_TXT} opacity={d === 0 || d === 7 ? 0.95 : 0.45} />;
            })}
          </g>
        )}
        {STOPS.map((st) => {
          const lit = stopLit(st.key);
          return (
            <g key={st.key}>
              <circle cx={sx(st.x)} cy={sy(RAIL_Y)} r={15 * k} fill="#0f1220" stroke={mix('#5d5478', st.key === 'late' ? RED : PURPLE_HI, lit)} strokeWidth={4 * k} />
              {lit > 0.01 && <circle cx={sx(st.x)} cy={sy(RAIL_Y)} r={8 * k} fill={st.key === 'late' ? RED : PURPLE_HI} opacity={lit} />}
            </g>
          );
        })}
        {g('st_settled') > 0.01 && (
          <g opacity={g('st_settled')}>
            <circle cx={sx(SETTLE_X)} cy={sy(RAIL_Y)} r={15 * k} fill="#0f1220" stroke={GREEN} strokeWidth={4 * k} />
            <circle cx={sx(SETTLE_X)} cy={sy(RAIL_Y)} r={8 * k} fill={GREEN} />
          </g>
        )}
      </g>
      {/* stop names under the rail */}
      {STOPS.map((st) => (
        <Label key={st.key} x={sx(st.x)} y={sy(RAIL_Y) + 50} size={28} color={st.key === 'late' ? RED_TXT : PURPLE_HI} opacity={stopLit(st.key) * (1 - stopsOut) * (1 - g('cardsUp')) * edge(sx(st.x))}>
          {st.key}
        </Label>
      ))}
      <Label x={sx(SETTLE_X)} y={sy(RAIL_Y) + 50} size={28} color={GREEN_TXT} opacity={g('st_settled') * (1 - stopsOut) * (1 - g('cardsUp'))}>
        settled
      </Label>
      <Label x={sx(STRETCH1)} y={sy(RAIL_Y) + 50} anchor="end" size={28} color={GREEN_TXT} opacity={g('days7')}>
        up to 7 days
      </Label>
      <Label x={sx(STRETCH1) + 8} y={sy(RAIL_Y) - 34} anchor="middle" size={24} color={GREEN_TXT} opacity={g('days7') * (1 - g('cardsUp'))}>
        168 h
      </Label>

      {/* the listing at the start of the rail */}
      {g('listing') > 0.01 && (
        <g>
          <StoreTile id={ID} x={listX} y={listY} s={0.62 * k * g('listing')} glow={0.3 + 0.5 * g('switch')} />
          <Label x={listX} y={sy(RAIL_Y) + 50} size={28} color={PURPLE_HI} opacity={g('listing')}>
            listing
          </Label>
        </g>
      )}
      {g('link') > 0.01 && (
        <line
          x1={listX + 50 * k}
          y1={sy(RAIL_Y) - 26 * k}
          x2={lerp(listX + 50 * k, parcelSX - 100 * k, g('link'))}
          y2={sy(RAIL_Y) - 26 * k}
          stroke={PURPLE_HI}
          strokeWidth={3}
          strokeDasharray="2 8"
          strokeLinecap="round"
        />
      )}

      {/* the dotted line back to the listing */}
      {g('trace') > 0.01 && (
        <g>
          <path
            d={`M${parcelSX - 60 * k},${parcelSY - 30 * k} C${parcelSX - 200 * k},${sy(RAIL_Y) - 300 * k} ${listX + 300 * k},${sy(RAIL_Y) - 300 * k} ${listX + 30 * k},${listY - 50 * k}`}
            fill="none"
            stroke={AMBER}
            strokeWidth={4}
            strokeDasharray="3 10"
            strokeLinecap="round"
            opacity={0.95}
            mask={`url(#${ID}-tracemask)`}
          />
          <mask id={`${ID}-tracemask`}>
            <path
              d={`M${parcelSX - 60 * k},${parcelSY - 30 * k} C${parcelSX - 200 * k},${sy(RAIL_Y) - 300 * k} ${listX + 300 * k},${sy(RAIL_Y) - 300 * k} ${listX + 30 * k},${listY - 50 * k}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth={12}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - g('trace')}
            />
          </mask>
        </g>
      )}
      <Label x={600} y={sy(RAIL_Y) - 212} size={30} color={AMBER} opacity={g('traceLabel')}>
        trace it back
      </Label>

      {/* keep or change: a switch at the listing */}
      {g('switch') > 0.01 && (
        <g opacity={g('switch')}>
          <rect x={listX + 70} y={sy(RAIL_Y) - 200} width={96} height={44} rx={22} fill="#1a1f30" stroke={PURPLE_HI} strokeWidth={2.5} />
          <circle cx={listX + 92 + 52 * knob} cy={sy(RAIL_Y) - 178} r={17} fill={mix(GREEN, AMBER, knob)} />
          {knob > 0.3 && knob < 0.7 && (
            <text x={listX + 92 + 52 * knob} y={sy(RAIL_Y) - 170} textAnchor="middle" fontSize={22} fontWeight={800} fill="#151826">
              ?
            </text>
          )}
          <Label x={listX + 118} y={sy(RAIL_Y) - 222} size={28} color={INK}>
            keep or change?
          </Label>
        </g>
      )}

      {/* ghost parcels: other draws of the wait */}
      {g('ghosts') > 0.01 &&
        GHOSTS.map((gx, i) => (
          <g key={i}>
            <Parcel id={ID} x={sx(gx)} y={sy(RAIL_Y - 42)} w={110 * k * (0.6 + 0.4 * g('ghosts'))} ghost opacity={g('ghosts')} />
            <line x1={sx(gx)} y1={sy(RAIL_Y) - 6} x2={sx(gx)} y2={sy(RAIL_Y) + 6} stroke={AMBER} strokeWidth={3} opacity={g('ghosts')} />
          </g>
        ))}
      <Label x={sx(GHOSTS[1]) + 26} y={sy(RAIL_Y - 100)} size={24} color={AMBER} opacity={g('ghosts')}>
        example draws
      </Label>

      {/* the truck */}
      <Truck x={parcelSX} y={sy(RAIL_Y - 14)} k={k} opacity={truck} />
      <Label x={parcelSX - 190 * k} y={sy(RAIL_Y) + 50} size={26} color="#b8c6dc" opacity={truck}>
        logistics
      </Label>

      {/* the parcel, its sealed box, the stamp */}
      <Parcel id={ID} x={parcelSX} y={parcelSY} w={PARCEL_W * k} late={late} opacity={drop > 0.01 ? 1 : 0} tagGlow={g('same')} />
      <QBox id={ID} x={qboxX} y={qboxY} s={k * g('qbox')} open={open} opacity={g('qbox') * (1 - smooth(span(open, 0.6, 1)))} />
      {open > 0.01 && open < 1 && <circle cx={qboxX} cy={qboxY - 30} r={70 * open} fill={AMBER} opacity={0.2 * (1 - open)} />}
      {g('stamp') > 0.01 && (
        <g transform={`translate(${parcelSX},${parcelSY}) rotate(-9) scale(${lerp(1.6, 1, smooth(g('stamp')))})`} opacity={g('stamp')}>
          <rect x={-118} y={-26} width={236} height={52} rx={8} fill="#1b1f2e" fillOpacity={0.85} stroke={PURPLE_HI} strokeWidth={3} />
          <text x={0} y={10} textAnchor="middle" fontSize={28} fontWeight={800} fill={PURPLE_HI} letterSpacing={1} fontFamily={UI}>
            auto-purchased
          </text>
        </g>
      )}
      <Label x={qboxX + 52 * k} y={qboxY + 10} anchor="start" size={28} color={AMBER} opacity={g('hidden')}>
        outcome: hidden
      </Label>
      <Label x={parcelSX + 134 * k} y={parcelSY + 70 * k} anchor="start" size={26} color="#fff3c4" opacity={g('same')}>
        same order
      </Label>
      {shrinkCard > 0.01 && (
        <g transform={`translate(${parcelSX - 60 * k},${parcelSY - 30 * k})`} opacity={shrinkCard}>
          <circle r={20 * k} fill="#151826" stroke={RED} strokeWidth={2.5} />
          <path d="M0,-11 L3,-3 L11,-3 L5,2 L7,10 L0,5 L-7,10 L-5,2 L-11,-3 L-3,-3 Z" transform={`scale(${k * 1.3})`} fill={RED} />
        </g>
      )}

      {/* the 48-hour timer, riding with the parcel */}
      {timerOn > 0.01 && (
        <g opacity={timerOn}>
          <circle cx={timerX} cy={timerY} r={46} fill="#121624" stroke="#3a4157" strokeWidth={9} />
          <path
            d={arcD(timerX, timerY, 46, 0, Math.min(1, fillV))}
            fill="none"
            stroke={fillV >= 1 ? RED : AMBER}
            strokeWidth={9}
            strokeLinecap="round"
          />
          {fillV > 1 && <path d={arcD(timerX, timerY, 46, 0, fillV - 1)} fill="none" stroke={RED} strokeWidth={13} strokeLinecap="round" />}
          <line x1={timerX} y1={timerY - 62} x2={timerX} y2={timerY - 34} stroke="#ffffff" strokeWidth={3} strokeDasharray="4 3" />
          <text x={timerX} y={timerY + 9} textAnchor="middle" fontSize={26} fontWeight={800} fill={fillV >= 1 ? RED_TXT : INK} fontFamily={UI}>
            48 h
          </text>
        </g>
      )}
      <Label x={timerX + 60} y={timerY - 8} anchor="start" size={28} opacity={g('promise')}>
        48 hours to ship
      </Label>
      <Label x={timerX + 60} y={timerY + 26} anchor="start" size={28} color={RED_TXT} opacity={g('late') * g('promise')}>
        late
      </Label>

      {/* three possible outcomes */}
      {OUTCOMES.map((o, i) => {
        const u = g(`card${i}`);
        if (u <= 0.01 || shrinkCard > 0.99) return null;
        const chosen = i === 0;
        const leave = chosen ? 0 : smooth(span(pick, 0, 0.6));
        const toCenter = chosen ? smooth(pick) : 0;
        const x0 = lerp(qboxX, CARD_X[i], smooth(u));
        const y0 = lerp(qboxY, CARD_Y, smooth(u));
        const x = lerp(x0, 640, toCenter);
        const y = y0;
        const sh = chosen ? shrinkCard : 0;
        return (
          <g key={i}>
            {(1 - leave) * u * (1 - sh) > 0.01 && (
              <line x1={qboxX} y1={qboxY - 30} x2={x} y2={y + 46} stroke={o.color} strokeWidth={2} strokeDasharray="4 6" opacity={0.6 * u * (1 - leave) * (1 - pick)} />
            )}
            <g transform={sh > 0 ? `translate(${lerp(0, parcelSX - 60 * k - x, sh)},${lerp(0, parcelSY - 30 * k - y, sh)})` : undefined}>
              <g transform={sh > 0 ? `translate(${x},${y}) scale(${1 - sh}) translate(${-x},${-y})` : undefined}>
                <Card x={x} y={y} title={o.title} sub={o.sub} color={o.color} icon={o.icon} opacity={u * (1 - leave) * (1 - smooth(span(sh, 0, 0.35)))} glow={chosen ? pick : 0} />
              </g>
            </g>
          </g>
        );
      })}

      {/* the store rating dial */}
      {g('dial') > 0.01 && (
        <g opacity={g('dial')} transform="translate(250,250)">
          <path d="M-70,0 A70,70 0 0 1 70,0" fill="none" stroke="#2c3247" strokeWidth={16} strokeLinecap="round" />
          <path d={`M-70,0 A70,70 0 0 1 ${70 * Math.cos(Math.PI * (1 - lerp(0.72, 0.56, g('notch'))))},${-70 * Math.sin(Math.PI * (1 - lerp(0.72, 0.56, g('notch'))))}`} fill="none" stroke={PURPLE_HI} strokeWidth={16} strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = Math.PI * (1 - i / 5);
            return <line key={i} x1={86 * Math.cos(a)} y1={-86 * Math.sin(a)} x2={94 * Math.cos(a)} y2={-94 * Math.sin(a)} stroke="#6b7390" strokeWidth={3} />;
          })}
          <g transform={`rotate(${-90 + 180 * lerp(0.72, 0.56, g('notch'))})`}>
            <line x1={0} y1={0} x2={0} y2={-58} stroke={g('notch') > 0.05 ? RED : INK} strokeWidth={5} strokeLinecap="round" />
          </g>
          <circle r={8} fill={INK} />
          <text x={0} y={44} textAnchor="middle" fontSize={28} fontWeight={600} fill={PURPLE_HI} fontFamily={UI}>
            store rating
          </text>
        </g>
      )}

      {/* the cash bar */}
      <g opacity={g('bar')}>
        <Label x={BAR_X - 18} y={BAR_Y + 29} anchor="end" size={30} weight={700} color={GREEN_TXT}>
          cash
        </Label>
        <rect x={BAR_X} y={BAR_Y} width={BAR_W + REVENUE} height={BAR_H} rx={10} fill="#ffffff" opacity={0.04} />
        <rect x={BAR_X} y={BAR_Y} width={barW} height={BAR_H} rx={10} fill={`url(#${ID}-bar)`} />
        <rect x={BAR_X} y={BAR_Y} width={barW} height={9} rx={4} fill="#ffffff" opacity={0.25} />
        {revBar > 0.01 && (
          <rect x={BAR_X + mainW} y={BAR_Y} width={REVENUE * revBar} height={BAR_H} fill="#ffffff" opacity={0.25 * (1 - revBar) + 0.12 * g('revLabel') * (0.6 + 0.4 * Math.sin(t * 4))} />
        )}
        {chunkGo < 0.995 && (
          <g transform={`translate(${chunkX},${chunkY}) scale(${chunkScale})`}>
            <rect x={0} y={0} width={CHUNK} height={BAR_H} rx={8} fill={mix(GREEN, RED, chunkRed)} opacity={1 - smooth(span(chunkGo, 0.8, 1))} />
          </g>
        )}
      </g>
      <Label x={BAR_X + mainW + CHUNK / 2} y={BAR_Y + BAR_H + 36} size={26} color={RED_TXT} opacity={g('cashLeaves')}>
        cash leaves now
      </Label>
      <Label x={BAR_X + mainW + REVENUE / 2} y={BAR_Y + 28} size={22} weight={800} color="#05301f" opacity={g('revLabel')}>
        sale kept
      </Label>
      {rc > 0.01 && rc < 0.99 && <Coin x={revX} y={revY} r={22} color={GREEN} />}

      {/* fines */}
      {fine > 0.01 && <Coin x={fineX(fine)} y={fineY(fine, BAR_Y + 20)} r={28} color={RED} label="3.0" />}
      <Label x={COIN_X} y={BAR_Y + 84} size={24} color={RED_TXT} opacity={smooth(span(fine, 0.6, 1))}>
        late fine, RMB
      </Label>
      <Label x={COIN_X} y={BAR_Y + 112} size={22} color={DIM} opacity={g('earlier')}>
        paid earlier
      </Label>
      {fine2 > 0.01 && <Coin x={fineX(fine2)} y={fineY(fine2, BAR_Y + 166)} r={28} color={RED} />}
      <Label x={COIN_X} y={BAR_Y + 230} size={24} color={RED_TXT} opacity={smooth(span(fine2, 0.6, 1))}>
        outcome fine
      </Label>
    </g>
  );
}

/** An arc of a circle from fraction a to fraction b of a full turn, starting at the top, clockwise. */
function arcD(cx: number, cy: number, r: number, a: number, b: number): string {
  const f = clamp(b - a, 0, 0.9999);
  if (f <= 0.001) return '';
  const a0 = a * Math.PI * 2;
  const a1 = (a + f) * Math.PI * 2;
  const x0 = cx + r * Math.sin(a0);
  const y0 = cy - r * Math.cos(a0);
  const x1 = cx + r * Math.sin(a1);
  const y1 = cy - r * Math.cos(a1);
  return `M${x0},${y0} A${r},${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x1},${y1}`;
}
export const vizScene = () => scene;
