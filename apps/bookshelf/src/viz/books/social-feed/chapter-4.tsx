// The Social Feed, chapter 4: the celebrity problem. An ordinary account fans out to about ten followers at once; a
// celebrity's crowd is so large the delivery wave crawls for minutes and a reply lands first. The hybrid lets most
// accounts keep fanning out, keeps the celebrity's tweets in the search index, and merges the two at read time.
import type { ReactNode } from 'react';
import { CanvasLayer, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  AMBER_HI,
  BAD,
  CORAL,
  CORAL_HI,
  CastDefs,
  Celebrity,
  Chip,
  DIM,
  FOLLOWER,
  FONT,
  Follower,
  GOOD,
  INK,
  Label,
  MONO,
  Phone,
  Tag,
  TWEET,
  TWEET_HI,
  clamp,
  fmt,
  lerp,
  mix,
  span,
  stag,
} from './cast';
import recording from './chapter-4.voice.json';

const voice = voiceTrack(recording);
const ID = 'social-feed-4';

// ── the crowd: a sunflower disc of followers around the account, nearest first ──
const N = 2400;
const R = 240;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const CROWD = Array.from({ length: N }, (_, i) => {
  const fr = Math.sqrt((i + 0.5) / N);
  const a = i * GOLDEN;
  return { fr, c: Math.cos(a), s: Math.sin(a) };
});
const RING10 = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
  return { c: Math.cos(a), s: Math.sin(a) };
});
const FIELD = Array.from({ length: 10 }, (_, i) => ({ x: 120 + (i % 5) * 150, y: i < 5 ? 235 : 405, ph: (i * 0.37) % 1 }));
const rand = mulberry32(9);
const GHOSTS = Array.from({ length: 16 }, () => {
  const a = rand() * Math.PI * 2;
  const r = 60 + rand() * 160;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.9, rot: (rand() - 0.5) * 30 };
});
/** made-up times: your list (built in advance) and the stars you follow (looked up live), merged newest first */
const LISTED = ['09:52', '09:47', '09:44', '09:41'];
const STARS = ['09:50', '09:43'];
const MERGED = ['09:52', '09:50', '09:47', '09:44', '09:43', '09:41'];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const clock = tl.channel('clock', 0);
  tl.tween(clock, T, { at: 0, dur: T, ease: ease.linear });
  const ch = (name: string, at: number, dur = 0.6, e = ease.enter) => {
    const c = tl.channel(name, 0);
    tl.tween(c, 1, { at, dur, ease: e });
    return c;
  };
  const out = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.enter });

  // L0: ten followers, delivered at once
  const acct = ch('acct', 0.05, 0.6);
  // the account's small crowd is there from the start: it is what the opening line is about
  const ring = ch('ring', 0.15, 0.8);
  const send = ch('send', voice.on(0, 'cheap') - 0.05, 0.6, ease.linear);
  const ten = ch('ten', voice.on(0, 'ten') - 0.05, 0.5, ease.pop);
  const assume = ch('assume', voice.on(0, 'ten') + 0.1, 0.5);
  out(ten, voice.at(2), 0.5);
  // L1: a celebrity
  const celeb = ch('celeb', voice.on(1, 'celebrity') - 0.05, 0.8, ease.pop);
  const grow = ch('grow', voice.on(1, 'Millions') - 0.05, 1.3, ease.move);
  const wave = tl.channel('wave', 0);
  tl.tween(wave, 0.62, { at: voice.on(1, 'millions of inserts') - 0.05, dur: voice.end(2) - voice.on(1, 'millions of inserts'), ease: (u) => Math.sqrt(u) });
  const numbers = ch('numbers', voice.on(1, 'Millions') - 0.05, 0.6);
  const inserts = ch('inserts', voice.on(1, 'millions of inserts') - 0.05, 0.5);
  const timer = ch('timer', voice.on(1, 'minutes') - 0.05, 0.5, ease.pop);
  // L2: the reply lands first
  const phone = ch('phone', voice.on(2, 'break') - 0.05, 0.7);
  const reply = ch('reply', voice.on(2, 'reply') - 0.05, 0.9, ease.move);
  const missing = ch('missing', voice.on(2, 'original') - 0.05, 0.5);
  const noQ = ch('noQ', voice.on(2, 'answer') - 0.05, 0.5);
  const l2out = ch('l2out', voice.at(3) - 0.05, 0.6);
  // L3: the hybrid: most accounts keep fanning out
  const away = ch('away', voice.at(3) - 0.05, 1.1, ease.move);
  tl.set(wave, 0, voice.at(3) + 1.2);
  const hybrid = ch('hybrid', voice.on(3, 'hybrid') - 0.05, 0.5, ease.pop);
  const field = ch('field', voice.on(3, 'Most') - 0.05, 0.9, ease.linear);
  const small = ch('small', voice.on(3, 'small') - 0.05, 0.5);
  // L4: the celebrity skips the fan-out
  const comeback = ch('comeback', voice.at(4) - 0.05, 1.1, ease.move);
  const rays = ch('rays', voice.on(4, 'highly') - 0.05, 1.0, ease.draw);
  const cut = ch('cut', voice.on(4, 'skip') - 0.05, 0.6, ease.move);
  // the one place the tweets will stay arrives as the voice turns to it, empty, and fills on "one searchable place"
  const search = ch('search', voice.on(4, 'Their') - 0.1, 0.6);
  const stack = ch('stack', voice.on(4, 'one searchable') + 0.2, 1.0, ease.move);
  const ghosts = tl.channel('ghosts', 0);
  tl.tween(ghosts, 1, { at: voice.on(4, 'instead') - 0.05, dur: 0.5, ease: ease.enter });
  const strike = ch('strike', voice.on(4, 'millions') - 0.05, 0.4);
  // L5: merge at read time
  const l5 = ch('l5', voice.at(5) - 0.05, 0.9, ease.move);
  const tlName = ch('tlName', voice.on(5, 'timeline service') - 0.05, 0.5);
  const listed = ch('listed', voice.on(5, 'precomputed') - 0.05, 0.7, ease.move);
  const crowdOut = ch('crowdOut', voice.on(5, 'precomputed') - 0.1, 0.6);
  const phoneIn = ch('phoneIn', voice.on(5, 'live lookup') - 0.05, 0.6);
  const stars = ch('stars', voice.on(5, 'live lookup') - 0.05, 0.9, ease.move);
  const zip = ch('zip', voice.on(5, 're-ordered') - 0.05, 1.2, ease.move);
  // L6: everyone gets the part they need
  const l6 = ch('l6', voice.at(6) - 0.05, 0.5);
  const noWait = ch('noWait', voice.on(6, 'writes stop') - 0.05, 0.9, ease.move);
  const flat = ch('flat', voice.on(6, 'reads stay') - 0.05, 0.9, ease.draw);
  const most = ch('most', voice.on(6, 'most people') - 0.05, 0.5);
  const coral = ch('coral', voice.on(6, 'loudest voices') - 0.05, 0.6);
  // L7: the closing board
  const board = ch('board', voice.on(7, 'Written once') - 0.15, 1.0, ease.move);
  const title = ch('title', voice.on(7, 'Written once') - 0.05, 0.6);
  const p1 = ch('p1', voice.on(7, 'fan out') - 0.05, 0.5, ease.pop);
  const p2 = ch('p2', voice.on(7, 'cache active') - 0.05, 0.5, ease.pop);
  const p3 = ch('p3', voice.on(7, 'merge in') - 0.05, 0.5, ease.pop);
  const answer = ch('answer', voice.on(7, 'few') + 0.1, 0.6);

  return {
    tl, clock, acct, ring, send, ten, assume, celeb, grow, wave, numbers, inserts, timer, phone, reply, missing, noQ,
    l2out, away, hybrid, field, small, comeback, rays, cut, search, stack, ghosts, strike, l5, tlName, listed, stars,
    zip, crowdOut, phoneIn, l6, noWait, flat, most, coral, board, title, p1, p2, p3, answer,
  };
}
const scene = buildScene();

/** one entry of a feed: a time, the account's mark, and a line of text */
function TimeStrip({ x, y, w, h, time, star, glow = 0, opacity = 1 }: { x: number; y: number; w: number; h: number; time: string; star: boolean; glow?: number; opacity?: number }) {
  if (opacity < 0.01) return null;
  return (
    <g opacity={opacity}>
      {glow > 0.01 && <rect x={x - 6} y={y - 5} width={w + 12} height={h + 10} rx={12} fill={CORAL} opacity={0.28 * glow} />}
      <rect x={x} y={y} width={w} height={h} rx={9} fill={star ? '#2b1a2a' : '#2a2112'} stroke={star ? mix(TWEET_HI, CORAL_HI, glow) : AMBER} strokeWidth={star ? 2 + glow * 1.5 : 1.6} />
      <text x={x + 14} y={y + h / 2 + 9} fontFamily={MONO} fontSize={26} fontWeight={700} fill={INK}>
        {time}
      </text>
      <circle cx={x + 112} cy={y + h / 2} r={9} fill={FOLLOWER} />
      {star && <circle cx={x + 112} cy={y + h / 2} r={13} fill="none" stroke={CORAL} strokeWidth={3.5} />}
      <rect x={x + 134} y={y + h / 2 - 3.5} width={Math.max(10, w - 152)} height={7} rx={3.5} fill={INK} opacity={0.35} />
    </g>
  );
}

function Timer({ x, y, r, turn, opacity = 1, color = CORAL_HI }: { x: number; y: number; r: number; turn: number; opacity?: number; color?: string }) {
  if (opacity < 0.01) return null;
  const a = turn * Math.PI * 2 - Math.PI / 2;
  const large = turn % 1 > 0.5 ? 1 : 0;
  const f = turn % 1;
  const ex = x + Math.cos(-Math.PI / 2 + f * Math.PI * 2) * r;
  const ey = y + Math.sin(-Math.PI / 2 + f * Math.PI * 2) * r;
  return (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="#1a1d29" stroke="#8b93a8" strokeWidth={2.5} />
      {f > 0.002 && <path d={`M${x},${y} L${x},${y - r} A${r},${r} 0 ${large} 1 ${ex},${ey} Z`} fill={color} opacity={0.35} />}
      <line x1={x} y1={y} x2={x + Math.cos(a) * r * 0.85} y2={y + Math.sin(a) * r * 0.85} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <rect x={x - 6} y={y - r - 10} width={12} height={7} rx={2} fill="#8b93a8" />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = (c: ChannelRef<number>) => s.get(c);
  const t = v(scene.clock);

  // where the account and its crowd are
  const away = v(scene.away);
  const comeback = v(scene.comeback);
  const l5 = v(scene.l5);
  const cx = lerp(lerp(640, 1060, away), 480, comeback);
  const cy = 300;
  const ck = lerp(lerp(1, 0.42, away), 1, comeback);
  const celeb = v(scene.celeb);
  const grow = v(scene.grow);
  const wave = v(scene.wave);
  const crowdOut = v(scene.crowdOut);
  const crowdOp = (1 - crowdOut) * lerp(1, 0.55, away * (1 - comeback));
  const send = v(scene.send);

  // L5–L7: the feed on the phone
  const listed = v(scene.listed);
  const stars = v(scene.stars);
  const zip = v(scene.zip);
  const board = v(scene.board);
  const fk = lerp(1, 0.78, board);
  const bob = 3 * Math.sin(t * 0.9) * l5;
  const PH = { x: 640, y: lerp(310, 352, board) + bob, w: 320, h: 450 };
  const SW = 260;
  const SH = 46;
  const STEP = 56;
  const top = PH.y - (MERGED.length * STEP - 10) / 2;
  const mergedY = (time: string) => top + MERGED.indexOf(time) * STEP;

  return (
    <g>
      <CastDefs id={ID} />

      {/* ── the crowd ── */}
      {crowdOp > 0.01 && grow > 0.001 && (
        <CanvasLayer
          state={s}
          draw={(ctx) => {
            const reach = grow;
            for (let i = 0; i < N; i++) {
              const p = CROWD[i];
              if (p.fr > reach) break;
              const lit = p.fr < wave ? 1 : 0;
              const front = Math.max(0, 1 - Math.abs(p.fr - wave) / 0.025);
              const x = cx + p.c * p.fr * R * ck;
              const y = cy + p.s * p.fr * R * ck * 0.92;
              ctx.globalAlpha = crowdOp * (lit ? 0.95 : 0.55 + 0.3 * front) * clamp((reach - p.fr) * 20);
              ctx.fillStyle = lit ? '#b98cf2' : front > 0 ? '#e9dcff' : FOLLOWER;
              ctx.beginPath();
              ctx.arc(x, y, (lit ? 2.6 : 2.2) * Math.max(ck, 0.6) + front * 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = 1;
          }}
        />
      )}
      {/* the delivery front */}
      {wave > 0.01 && crowdOp > 0.01 && grow > 0.5 && (
        <ellipse cx={cx} cy={cy} rx={wave * R * ck} ry={wave * R * ck * 0.92} fill="none" stroke={TWEET_HI} strokeWidth={2.5} strokeOpacity={0.7 * crowdOp} />
      )}

      {/* the ordinary account and its ten */}
      {(() => {
        const o = v(scene.acct) * (1 - celeb);
        const rg = v(scene.ring) * (1 - grow);
        if (o < 0.01 && rg < 0.01) return null;
        const pulseR = send * 140;
        return (
          <g>
            {send > 0 && send < 1 && <circle cx={640} cy={300} r={pulseR * 1.3} fill="none" stroke={TWEET_HI} strokeWidth={4} opacity={(1 - send) * rg} />}
            {RING10.map((p, i) => {
              const x = 640 + p.c * 175;
              const y = 300 + p.s * 175;
              const lit = send > 0.9 ? 1 : 0;
              return (
                <g key={i}>
                  <Follower x={x} y={y} r={17} lit={0.5 + 0.5 * lit} opacity={rg} />
                  {lit > 0 && <rect x={x - 22} y={y + 24} width={44} height={13} rx={4} fill={TWEET} stroke={TWEET_HI} strokeWidth={1.5} opacity={rg} />}
                </g>
              );
            })}
            <Follower x={640} y={300} r={24} lit={1} opacity={o} />
            <Label x={640} y={84} text="an ordinary account" size={26} color={DIM} opacity={o * (1 - v(scene.ten))} />
          </g>
        );
      })()}
      <Celebrity id={ID} x={cx} y={cy} r={27 * Math.max(ck, 0.6)} opacity={celeb * (1 - crowdOut)} pulse={0.5 + 0.5 * Math.sin(t * 2)} />

      {/* 10 deliveries per tweet */}
      <g opacity={v(scene.ten)}>
        <Label x={1090} y={300} text="10" size={120} weight={800} />
        <Label x={1090} y={348} text="deliveries per tweet" size={28} weight={700} color={TWEET_HI} />
        <Tag x={1090} y={400} text="the design's assumption" opacity={v(scene.assume)} />
      </g>

      {/* the celebrity's numbers */}
      {(() => {
        const o = v(scene.numbers) * (1 - away);
        const ins = v(scene.inserts) * (1 - away);
        const tm = v(scene.timer) * (1 - away);
        const tStart = voice.on(1, 'minutes');
        return (
          <g>
            <Label x={195} y={110} text="celebrity" size={36} weight={800} color={CORAL_HI} opacity={celeb * (1 - away)} />
            <Label x={195} y={196} text="5,000,000" size={60} weight={800} opacity={o} />
            <Label x={195} y={232} text="followers" size={26} color={FOLLOWER} opacity={o} />
            <Tag x={195} y={274} text="an example" opacity={o} />
            <Label x={195} y={340} text="inserts so far" size={24} color={DIM} opacity={ins} />
            <Label x={195} y={392} text={fmt(5000000 * wave * wave)} size={50} weight={800} color={TWEET_HI} opacity={ins} />
            <Timer x={95} y={462} r={30} turn={Math.max(0, t - tStart) * 0.35} opacity={tm} />
            <Label x={140} y={455} text="minutes" size={28} weight={800} color={CORAL_HI} anchor="start" opacity={tm} />
            <Label x={140} y={483} text="to deliver" size={22} color={INK} anchor="start" opacity={tm} />
          </g>
        );
      })()}

      {/* ── L2: a follower's feed shows the reply first ── */}
      {(() => {
        const o = v(scene.phone) * (1 - v(scene.l2out));
        if (o < 0.01) return null;
        const px = 1090;
        const py = 310;
        const r = v(scene.reply);
        const edge: [number, number] = [cx + R * 0.98, cy];
        // the reply's own small account, fanning out at once
        const src: [number, number] = [925, 150];
        const rx = lerp(src[0], px, ease.move(r));
        const ry = lerp(src[1], py - 120, ease.move(r));
        return (
          <g opacity={o}>
            <line x1={edge[0]} y1={edge[1]} x2={px - 120} y2={py} stroke={FOLLOWER} strokeWidth={2} strokeDasharray="4 6" opacity={0.6} />
            <Phone id={ID} x={px} y={py} w={240} h={400} />
            <Label x={px} y={86} text="a follower's feed" size={24} color={DIM} opacity={1 - r} />
            <Follower x={src[0]} y={src[1]} r={10} lit={1} opacity={1 - r} />
            {r > 0.01 && (
              <g>
                <rect x={rx - 96} y={ry - 30} width={192} height={60} rx={12} fill="#24163a" stroke={TWEET_HI} strokeWidth={2.5} />
                <text x={rx - 80} y={ry + 9} fontFamily={FONT} fontSize={26} fontWeight={700} fill={INK}>
                  ↪ so true!
                </text>
              </g>
            )}
            <Label x={px} y={86} text="the reply arrives first" size={26} weight={800} color={INK} opacity={r} />
            {(() => {
              const m = v(scene.missing);
              if (m < 0.01) return null;
              return (
                <g opacity={m}>
                  <rect x={px - 96} y={py - 70} width={192} height={120} rx={12} fill="none" stroke={BAD} strokeWidth={2.5} strokeDasharray="8 7" />
                  <Label x={px} y={py - 18} text="original:" size={24} weight={700} color={BAD} />
                  <Label x={px} y={py + 14} text="still on its way" size={22} color={INK} />
                </g>
              );
            })()}
            <Label x={px} y={py + 110} text="no question" size={28} weight={800} color={BAD} opacity={v(scene.noQ)} />
            <Tag x={px} y={py + 160} text="made-up example" opacity={r} />
          </g>
        );
      })()}

      {/* ── L3: most accounts keep fanning out ── */}
      {(() => {
        const f = v(scene.field) * (1 - comeback);
        if (f < 0.01) return null;
        return (
          <g>
            {FIELD.map((a, i) => {
              const u = stag(f, i, FIELD.length, 0.4);
              if (u <= 0) return null;
              const cyc = (t * 0.55 + a.ph) % 1;
              const lit = cyc < 0.35 ? 1 - cyc / 0.35 : 0;
              return (
                <g key={i} opacity={u}>
                  <circle cx={a.x} cy={a.y} r={20 + cyc * 40} fill="none" stroke={TWEET_HI} strokeWidth={2} opacity={(1 - cyc) * 0.6} />
                  {Array.from({ length: 8 }, (_, k) => {
                    const ang = (k / 8) * Math.PI * 2;
                    return <Follower key={k} x={a.x + Math.cos(ang) * 46} y={a.y + Math.sin(ang) * 46} r={6.5} lit={0.4 + 0.6 * lit} />;
                  })}
                  <Follower x={a.x} y={a.y} r={11} lit={1} />
                </g>
              );
            })}
          </g>
        );
      })()}
      <Label x={420} y={96} text="one fix: a hybrid" size={44} weight={800} color={INK} opacity={v(scene.hybrid) * (1 - comeback)} />
      <Label x={420} y={140} text="most accounts: fan out on write" size={28} weight={700} color={TWEET_HI} opacity={clamp(v(scene.field) * 3) * (1 - comeback)} />
      <Label x={420} y={510} text="audiences: small enough" size={28} weight={700} color={INK} opacity={v(scene.small) * (1 - comeback)} />
      <Label x={1060} y={110} text="celebrity" size={30} weight={800} color={CORAL_HI} opacity={away * (1 - comeback)} />

      {/* ── L4: no fan-out; one place instead ── */}
      {(() => {
        const ry = v(scene.rays) * (1 - l5);
        const cut = v(scene.cut);
        if (ry < 0.01) return null;
        return (
          <g>
            {Array.from({ length: 16 }, (_, i) => {
              const a = (i / 16) * Math.PI * 2;
              const len = R * ck * lerp(ry * 0.95, 0.22, cut);
              const r0 = 40;
              const ex = cx + Math.cos(a) * (r0 + len);
              const ey = cy + Math.sin(a) * (r0 + len);
              const nx = -Math.sin(a) * 9;
              const ny = Math.cos(a) * 9;
              return (
                <g key={i}>
                  <line x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={ex} y2={ey} stroke={TWEET_HI} strokeWidth={3.5} strokeLinecap="round" opacity={0.85} />
                  {cut > 0.3 && <line x1={ex + Math.cos(a) * 8 - nx} y1={ey + Math.sin(a) * 8 - ny} x2={ex + Math.cos(a) * 8 + nx} y2={ey + Math.sin(a) * 8 + ny} stroke={CORAL_HI} strokeWidth={4} strokeLinecap="round" opacity={span(cut, 0.3, 1)} />}
                </g>
              );
            })}
            {cut > 0.01 && (
              <g opacity={cut}>
                <Chip x={cx} y={cy - R * ck * 0.92 - 16} text="celebrity: no fan-out" color={CORAL_HI} size={26} />
              </g>
            )}
          </g>
        );
      })()}
      {(() => {
        const g = v(scene.ghosts) * (1 - l5);
        if (g < 0.01) return null;
        const st = v(scene.strike);
        return (
          <g opacity={g}>
            {GHOSTS.map((p, i) => (
              <g key={i} transform={`translate(${cx + p.dx * ck},${cy + p.dy * ck}) rotate(${p.rot})`}>
                <rect x={-24} y={-8} width={48} height={16} rx={4} fill={TWEET} opacity={0.35} stroke={TWEET_HI} strokeOpacity={0.4} />
                <line x1={-28 * st} y1={0} x2={28 * st} y2={0} stroke={BAD} strokeWidth={3} strokeLinecap="round" />
              </g>
            ))}
            <Label x={cx} y={cy + R * ck + 36} text="not copied millions of times" size={32} weight={800} color="#fda4af" />
          </g>
        );
      })()}

      {/* the search index column, which becomes the "looked up live" column */}
      {(() => {
        const sOp = v(scene.search) * (1 - zip);
        const colX = lerp(1010, 930, l5);
        const colY = 300;
        return (
          <g>
            <g opacity={sOp}>
              <rect x={colX - 115} y={colY - 150} width={230} height={300} rx={16} fill="#151a26" stroke="#8b93a8" strokeWidth={2.5} />
              <Label x={colX} y={colY - 172} text={stars > 0.3 ? 'stars you follow' : 'search index'} size={30} weight={800} />
              <Label x={colX} y={colY + 188} text={stars > 0.3 ? 'looked up live' : 'one place'} size={26} color={stars > 0.3 ? CORAL_HI : DIM} opacity={stars > 0.3 ? 1 : clamp(v(scene.stack) * 4)} />
            </g>
          </g>
        );
      })()}

      {/* ── L5–L7: the merged feed ── */}
      {(() => {
        const ph = v(scene.phoneIn);
        if (ph < 0.01) return null;
        return (
          <g>
            <g transform={`translate(${PH.x},${PH.y}) scale(${fk}) translate(${-PH.x},${-PH.y})`}>
              <Phone id={ID} x={PH.x} y={PH.y} w={PH.w} h={PH.h} opacity={ph} />
            </g>
          </g>
        );
      })()}
      {(() => {
        // the strips: your list from the left, the stars from the search index on the right, then zipped
        const st = v(scene.stack);
        const out: ReactNode[] = [];
        const colX = lerp(1010, 930, l5);
        const zipE = zip;
        const coral = v(scene.coral) * (0.75 + 0.25 * Math.sin(t * 2.4));
        const toPhone = (x: number, y: number): [number, number] => [PH.x + (x - PH.x) * fk, PH.y + (y - PH.y) * fk];
        STARS.forEach((time, i) => {
          const u = stag(st, i, 2, 0.6);
          if (u <= 0) return;
          const restX = colX - (SW - 30) / 2;
          const restY = 300 - 120 + i * STEP;
          const [zx, zy] = toPhone(PH.x - SW / 2, mergedY(time));
          const x = lerp(lerp(cx - 30, restX, ease.move(u)), zx, zipE);
          const y = lerp(lerp(cy, restY, ease.move(u)), zy, zipE);
          const w = lerp(lerp(60, SW - 30, u), SW * fk, zipE);
          out.push(<TimeStrip key={`s${time}`} x={x} y={y} w={w} h={SH * lerp(1, fk, zipE)} time={time} star glow={coral} opacity={clamp(u * 3) * (u > 0 ? 1 : 0)} />);
        });
        const lo = v(scene.listed);
        LISTED.forEach((time, i) => {
          const u = stag(lo, i, 4, 0.5);
          if (u <= 0) return;
          const restX = 360 - (SW - 30) / 2;
          const restY = 300 - 150 + i * STEP;
          const [zx, zy] = toPhone(PH.x - SW / 2, mergedY(time));
          const x = lerp(lerp(restX - 60, restX, u), zx, zipE);
          const y = lerp(restY, zy, zipE);
          const w = lerp(SW - 30, SW * fk, zipE);
          out.push(<TimeStrip key={`l${time}`} x={x} y={y} w={w} h={SH * lerp(1, fk, zipE)} time={time} star={false} opacity={u} />);
        });
        return <g>{out}</g>;
      })()}
      {(() => {
        const lo = v(scene.listed) * (1 - zip);
        return (
          <g opacity={lo}>
            <rect x={360 - 115} y={150} width={230} height={4 * STEP + 40} rx={16} fill="none" stroke={AMBER} strokeWidth={2.5} strokeDasharray="0" opacity={0.7} />
            <Label x={360} y={128} text="your list" size={30} weight={800} color={AMBER_HI} />
            <Label x={360} y={150 + 4 * STEP + 76} text="built in advance" size={26} color={INK} />
          </g>
        );
      })()}
      <Label x={640} y={58} text="the timeline service merges" size={30} weight={800} opacity={v(scene.tlName) * (1 - board)} />
      <Label x={640} y={PH.y + PH.h / 2 + 32} text="re-ordered at serve time" size={26} weight={700} color={INK} opacity={zip * (1 - v(scene.l6))} />
      <Tag x={1236} y={560} anchor="end" text="made-up times" opacity={v(scene.listed) * (1 - board)} />

      {/* ── L6: who waits, who pays ── */}
      {(() => {
        const o = v(scene.l6) * (1 - board);
        if (o < 0.01) return null;
        const nw = v(scene.noWait);
        const fl = v(scene.flat);
        const co = v(scene.coral);
        return (
          <g opacity={o}>
            <Label x={210} y={134} text="minutes to deliver" size={22} color={CORAL_HI} opacity={1 - nw} />
            <Timer x={210} y={200} r={lerp(46, 0.1, nw)} turn={0.55} opacity={1 - nw} />
            <Label x={210} y={300} text="writes:" size={30} weight={800} color={TWEET_HI} />
            <Label x={210} y={336} text="no waiting on" size={26} color={INK} opacity={nw} />
            <Label x={210} y={366} text="celebrities" size={26} color={INK} opacity={nw} />
            {fl > 0.01 && <line x1={950} y1={230} x2={lerp(950, 1210, fl)} y2={230} stroke={GOOD} strokeWidth={5} strokeLinecap="round" />}
            <line x1={950} y1={250} x2={1210} y2={250} stroke="#8b93a8" strokeWidth={2} opacity={fl} />
            <Label x={1080} y={300} text="reads:" size={30} weight={800} color={GOOD} opacity={fl} />
            <Label x={1080} y={336} text="near constant" size={26} color={INK} opacity={fl} />
            <Label x={1080} y={366} text="for most people" size={26} color={INK} opacity={v(scene.most)} />
            <Label x={1080} y={430} text="merge at read time:" size={26} weight={700} color={CORAL_HI} opacity={co} />
            <Label x={1080} y={462} text="only the loudest voices" size={26} weight={700} color={CORAL_HI} opacity={co} />
          </g>
        );
      })()}

      {/* ── L7: the board ── */}
      {(() => {
        const o = board;
        if (o < 0.01) return null;
        const parts = [
          { x: 230, c: scene.p1, a: 'fan out', b: 'most accounts, on write', col: TWEET_HI },
          { x: 640, c: scene.p2, a: 'cache', b: 'active feeds', col: AMBER_HI },
          { x: 1050, c: scene.p3, a: 'merge', b: 'the few, on read', col: CORAL_HI },
        ];
        return (
          <g>
            <Label x={640} y={64} text="Written once, read relentlessly" size={40} weight={800} opacity={v(scene.title)} />
            {parts.map((p) => (
              <g key={p.a} opacity={v(p.c)}>
                <Label x={p.x} y={122} text={p.a} size={32} weight={800} color={p.col} />
                <Label x={p.x} y={152} text={p.b} size={24} color={INK} />
              </g>
            ))}
            <Label x={250} y={340} text="who does the work?" size={30} weight={700} color={INK} opacity={v(scene.answer)} />
            <Label x={1030} y={348} text="both, split" size={44} weight={800} color={GOOD} opacity={v(scene.answer)} />
          </g>
        );
      })()}
    </g>
  );
}
export const vizScene = () => scene;
