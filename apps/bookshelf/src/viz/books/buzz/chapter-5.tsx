// Buzz, chapter 5: every signed event pours into one relay; equal members ring it; it is yours, early, and one community.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  Avatar,
  AvatarDefs,
  CRIMSON_HI,
  CRIMSON_LIT,
  CardDefs,
  Check,
  EventCard,
  GOOD,
  KeyGlyph,
  LATER,
  Label,
  Motes,
  Padlock,
  RelayDefs,
  RelayHub,
  SOFT,
  Seal,
  Server,
  TONES,
  bump,
  clamp01,
  lerp,
  moteTable,
  smooth,
  stag,
  ui,
} from './cast';
import type { Who } from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const P = 'buzz-5';

// ── layout ─────────────────────────────────────────────────────────────────
const HUB = { x: 640, y: 290 };
const RING = { rx: 460, ry: 182 };
const M_R = 36;
const DEG = Math.PI / 180;
type Member = { ang: number; who: Who; name?: string; role: string };
const MEMBERS: Member[] = [
  { ang: 202.5, who: 'maya', name: 'Maya', role: 'person' },
  { ang: 337.5, who: 'goose', name: 'Goose', role: 'agent' },
  { ang: 247.5, who: 'ci', role: 'agent' },
  { ang: 292.5, who: 'sam', role: 'person' },
  { ang: 22.5, who: 'sam', role: 'person' },
  { ang: 67.5, who: 'ci', role: 'agent' },
  { ang: 112.5, who: 'sam', role: 'person' },
  { ang: 157.5, who: 'ci', role: 'agent' },
];
const memberAt = (m: Member, rx: number, ry: number) => ({ x: HUB.x + Math.cos(m.ang * DEG) * rx, y: HUB.y + Math.sin(m.ang * DEG) * ry });

// the four kinds of signed event, and a stream of more
const KINDS: { who: Who; text: string; from: [number, number]; hold: [number, number] }[] = [
  { who: 'maya', text: 'message', from: [-160, 40], hold: [300, 150] },
  { who: 'goose', text: 'patch', from: [1440, 40], hold: [980, 150] },
  { who: 'sam', text: 'review', from: [-160, 560], hold: [300, 410] },
  { who: 'ci', text: 'workflow step', from: [1440, 560], hold: [980, 410] },
];
const rand = mulberry32(55);
const STREAM = Array.from({ length: 14 }, (_, i) => {
  const a = rand() * Math.PI * 2;
  return { x: HUB.x + Math.cos(a) * 760, y: HUB.y + Math.sin(a) * 430, d: i / 14, who: (['maya', 'goose', 'sam', 'ci'] as Who[])[i % 4] };
});
const WORKS = ['channels', 'threads', 'direct messages', 'canvases', 'media', 'search', 'audit log', 'workflows', 'git hosting', 'desktop app'];
const COMING = ['mobile', 'push', 'finer approval gates'];
const DOMAIN = 'relay.ourteam.dev';
const MOTES = moteTable(mulberry32(5), 30);

// ── timing ─────────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const kinds = tl.channel('kinds', 0);
  const kSeal = tl.channel('kSeal', 0);
  const pour = tl.channel('pour', 0);
  const stream = tl.channel('stream', 0);
  const hub = tl.channel('hub', 0);
  const oneLbl = tl.channel('oneLbl', 0);
  const host = tl.channel('host', 0);
  const join = tl.channel('join', 0);
  const ring = tl.channel('ring', 0);
  const ringOp = tl.channel('ringOp', 1);
  const sameLbl = tl.channel('sameLbl', 0);
  const sameRings = tl.channel('sameRings', 0);
  const keysLbl = tl.channel('keysLbl', 0);
  const keyGlow = tl.channel('keyGlow', 0);
  const traffic = tl.channel('traffic', 0);
  const yours = tl.channel('yours', 0);
  const server = tl.channel('server', 0);
  const domain = tl.channel('domain', 0);
  const data = tl.channel('data', 0);
  const carry = tl.channel('carry', 0);
  const hub2 = tl.channel('hub2', 0);
  const carryLbl = tl.channel('carryLbl', 0);
  const lock = tl.channel('lock', 0);
  const board = tl.channel('board', 0);
  const works = tl.channel('works', 0);
  const worksHead = tl.channel('worksHead', 0);
  const coming = tl.channel('coming', 0);
  const comingHead = tl.channel('comingHead', 0);
  const one = tl.channel('one', 0);
  const community = tl.channel('community', 0);
  const tight = tl.channel('tight', 0);
  const equalLbl = tl.channel('equalLbl', 0);
  const recordLbl = tl.channel('recordLbl', 0);
  const ledger = tl.channel('ledger', 0);
  const post = tl.channel('post', 0);
  const postLbl = tl.channel('postLbl', 0);
  const exTag = tl.channel('exTag', 0);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: signed events pour into one relay; host it or join one
  const kAt = [voice.on(0, 'Messages'), voice.on(0, 'patches'), voice.on(0, 'reviews'), voice.on(0, 'workflow')];
  tl.tween(kinds, 0.6, { at: 0, dur: 0.5, ease: ease.enter });
  kAt.forEach((t, i) => tl.tween(kinds, i + 1, { at: Math.max(0.3, t - 0.1), dur: 0.7, ease: ease.move }));
  tl.tween(kSeal, 1, { at: voice.on(0, 'signed events') - 0.1, dur: 0.8, ease: ease.linear });
  tl.tween(stream, 1, { at: voice.on(0, 'signed events'), dur: 2.6, ease: ease.linear });
  tl.tween(pour, 1, { at: voice.on(0, 'all of it') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(hub, 1, { at: voice.on(0, 'one relay') - 0.15, dur: 0.8, ease: ease.pop });
  tl.tween(oneLbl, 1, { at: voice.on(0, 'one relay') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(host, 1, { at: voice.on(0, 'host') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(join, 1, { at: voice.on(0, 'join') - 0.1, dur: 0.8, ease: ease.move });

  // line 1: the members, same size, each with its own keys, all reading and writing
  const l1 = voice.at(1);
  tl.tween(oneLbl, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(host, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(join, 0, { at: l1, dur: 0.5, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(1, 'members') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(exTag, 1, { at: voice.on(1, 'members') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(sameRings, 1, { at: voice.on(1, 'same size') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(sameLbl, 1, { at: voice.on(1, 'same size') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sameLbl, 0, { at: voice.on(1, 'Each one') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(keysLbl, 1, { at: voice.on(1, 'own keys') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(keyGlow, 1, { at: voice.on(1, 'own keys') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(keyGlow, 0, { at: voice.on(1, 'reads') + 0.4, dur: 0.8, ease: ease.move });
  tl.tween(traffic, 1, { at: voice.on(1, 'reads') - 0.1, dur: 0.8, ease: ease.enter });

  // line 2: yours: your relay, your domain, your data, your keys anywhere
  const l2 = voice.at(2);
  tl.tween(keysLbl, 0, { at: l2, dur: 0.5, ease: ease.move });
  tl.tween(yours, 1, { at: voice.on(2, 'run your own') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(server, 1, { at: voice.on(2, 'run your own') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(domain, 1, { at: voice.on(2, 'domain') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(data, 1, { at: voice.on(2, 'data') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(cam, { x: 800, y: 290, k: 0.84 }, { at: voice.on(2, 'carry') - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(hub2, 1, { at: voice.on(2, 'carry') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(carry, 1, { at: voice.on(2, 'carry') - 0.1, dur: 1.6, ease: ease.move });
  tl.tween(carryLbl, 1, { at: voice.on(2, 'carry') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(2, 'locked') - 0.1, dur: 0.8, ease: ease.move });

  // line 3: what works today and what is still coming
  const l3 = voice.at(3);
  tl.tween(cam, CAMERA_HOME, { at: l3, dur: 1.0, ease: ease.move });
  tl.tween(ringOp, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(exTag, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(hub2, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(carryLbl, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(lock, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(server, 0, { at: l3, dur: 0.5, ease: ease.move });
  tl.tween(domain, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(data, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.tween(traffic, 0, { at: l3, dur: 0.4, ease: ease.move });
  tl.set(carry, 0, l3 + 0.6);
  tl.tween(board, 1, { at: l3 + 0.3, dur: 1.2, ease: ease.move });
  const wAt = [
    voice.on(3, 'Channels'), voice.on(3, 'threads'), voice.on(3, 'direct'), voice.on(3, 'canvases'), voice.on(3, 'media'),
    voice.on(3, 'search'), voice.on(3, 'audit'), voice.on(3, 'workflows'), voice.on(3, 'git'), voice.on(3, 'desktop'),
  ];
  wAt.forEach((t, i) => tl.tween(works, i + 1, { at: t - 0.1, dur: 0.45, ease: ease.enter }));
  tl.tween(worksHead, 1, { at: voice.on(3, 'work today') - 0.1, dur: 0.5, ease: ease.enter });
  const cAt = [voice.on(3, 'Mobile'), voice.on(3, 'push'), voice.on(3, 'finer')];
  cAt.forEach((t, i) => tl.tween(coming, i + 1, { at: t - 0.1, dur: 0.45, ease: ease.enter }));
  tl.tween(comingHead, 1, { at: voice.on(3, 'still coming') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4: one relay, one community
  const l4 = voice.at(4);
  tl.tween(board, 0, { at: l4, dur: 1.0, ease: ease.move });
  tl.tween(ringOp, 1, { at: l4 + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(exTag, 1, { at: l4 + 0.4, dur: 0.7, ease: ease.move });
  tl.tween(traffic, 1, { at: l4 + 0.6, dur: 0.6, ease: ease.move });
  tl.tween(one, 1, { at: voice.on(4, 'single relay') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(community, 1, { at: voice.on(4, 'one community') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: the bet: equal members on a signed record you host; the post written in a Buzz channel
  tl.tween(tight, 1, { at: voice.at(5), dur: 2.0, ease: ease.move });
  tl.tween(equalLbl, 1, { at: voice.on(5, 'equal members') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(recordLbl, 1, { at: voice.on(5, 'signed record') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(ledger, 1, { at: voice.on(5, 'signed record') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(server, 1, { at: voice.on(5, 'host yourself') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cam, { x: 740, y: 290, k: 0.95 }, { at: voice.on(5, 'Block') - 0.4, dur: 1.2, ease: ease.move });
  tl.tween(post, 1, { at: voice.on(5, 'Block') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(postLbl, 1, { at: voice.on(5, 'Buzz channel') - 0.1, dur: 0.5, ease: ease.enter });

  return {
    tl, cam, life, kinds, kSeal, pour, stream, hub, oneLbl, host, join, ring, ringOp, sameLbl, sameRings, keysLbl, keyGlow,
    traffic, yours, server, domain, data, carry, hub2, carryLbl, lock, board, works, worksHead, coming, comingHead, one,
    community, tight, equalLbl, recordLbl, ledger, post, postLbl, exTag,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────
function spokeEnd(x: number, y: number, hw: number, hh: number) {
  const dx = x - HUB.x;
  const dy = y - HUB.y;
  const k = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
  return { x: HUB.x + dx * k, y: HUB.y + dy * k };
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const kinds = s.get(S.kinds);
  const kSeal = s.get(S.kSeal);
  const pour = smooth(s.get(S.pour));
  const stream = s.get(S.stream);
  const hubA = s.get(S.hub);
  const ring = s.get(S.ring);
  const ringOp = s.get(S.ringOp);
  const traffic = s.get(S.traffic);
  const yours = s.get(S.yours);
  const carry = smooth(s.get(S.carry));
  const board = smooth(s.get(S.board));
  const works = s.get(S.works);
  const coming = s.get(S.coming);
  const one = s.get(S.one);
  const tight = smooth(s.get(S.tight));
  const ledger = s.get(S.ledger);
  const post = smooth(s.get(S.post));
  const sameRings = s.get(S.sameRings);

  const hubW = lerp(lerp(300, 340, yours), 860, board);
  const hubH = lerp(240, 380, board);
  const hubY = lerp(HUB.y, 290, board);
  const rx = lerp(RING.rx, 440, tight);
  const ry = lerp(RING.ry, 178, tight);
  const pulse = 0.15 + 0.15 * Math.sin(t * 1.6);

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <AvatarDefs p={P} />
        <CardDefs p={P} />
        <RelayDefs p={P} />
      </defs>
      <Motes table={MOTES} t={t} />

      {/* spokes and the traffic on them */}
      {ring > 0.004 && ringOp > 0.004 &&
        MEMBERS.map((m, i) => {
          const u = smooth(stag(ring, i, 8, 1.5));
          if (u <= 0.004) return null;
          const p = memberAt(m, rx, ry);
          const e = spokeEnd(p.x, p.y, hubW / 2 + 8, hubH / 2 + 8);
          const sx = lerp(e.x, p.x, 0.12);
          const sy = lerp(e.y, p.y, 0.12);
          const ex = lerp(p.x, e.x, 1 - M_R / Math.hypot(p.x - e.x, p.y - e.y));
          const ey = lerp(p.y, e.y, 1 - M_R / Math.hypot(p.x - e.x, p.y - e.y));
          const isCarried = i === 1 && carry > 0.01;
          return (
            <g key={`s${i}`} opacity={u * ringOp * (isCarried ? 1 - carry : 1)}>
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={TONES[m.who].c} strokeWidth={2} strokeOpacity={0.35} />
              {traffic > 0.01 &&
                [0, 1].map((dir) => {
                  const ph = (t * 0.35 + i * 0.13 + dir * 0.5) % 1;
                  const q = dir === 0 ? ph : 1 - ph;
                  const x = lerp(ex, sx, q);
                  const y = lerp(ey, sy, q);
                  return <rect key={dir} x={x - 7} y={y - 5} width={14} height={10} rx={3} fill={dir === 0 ? TONES[m.who].c : CRIMSON_HI} opacity={traffic * bump(ph) * 0.95} />;
                })}
            </g>
          );
        })}

      {/* the stream of events poured in */}
      {stream > 0.004 && stream < 0.999 &&
        STREAM.map((c, i) => {
          const u = clamp01((stream - c.d * 0.7) / 0.3);
          if (u <= 0 || u >= 1) return null;
          const k = smooth(u);
          return (
            <g key={`st${i}`} opacity={bump(u) * 1.2}>
              <rect x={lerp(c.x, HUB.x, k) - 26} y={lerp(c.y, HUB.y, k) - 9} width={52} height={18} rx={4} fill="#1d2433" stroke={TONES[c.who].c} strokeWidth={1.5} />
              <rect x={lerp(c.x, HUB.x, k) - 26} y={lerp(c.y, HUB.y, k) - 9} width={6} height={18} rx={2} fill={TONES[c.who].c} />
            </g>
          );
        })}

      {/* the relay */}
      {hubA > 0.004 && (
        <g transform={`translate(${HUB.x},${hubY}) scale(${lerp(0.55, 1, hubA)}) translate(${-HUB.x},${-hubY})`}>
          <RelayHub
            p={P}
            x={HUB.x}
            y={hubY}
            w={hubW}
            h={hubH}
            opacity={clamp01(hubA * 1.5)}
            word=""
            pulse={pulse + bump(clamp01(one * 1.2)) * 0.5}
          >
            {/* the word: relay, your relay, or 1 relay */}
            {board < 0.5 && (
              <g opacity={1 - board * 2}>
                {one > 0.01 ? (
                  <g>
                    <text x={HUB.x - 40} y={hubY + 44} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={lerp(60, 130, smooth(Math.min(1, one)))} fill="#fff5f7">
                      1
                    </text>
                    <text x={HUB.x + 50} y={hubY + 20} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={38} fill="#fff5f7">
                      relay
                    </text>
                  </g>
                ) : (
                  <text x={HUB.x} y={hubY - hubH / 2 + 62} textAnchor="middle" fontFamily={ui} fontWeight={800} fontSize={40} fill="#fff5f7">
                    {yours > 0.5 ? 'your relay' : 'relay'}
                  </text>
                )}
                {s.get(S.domain) > 0.01 && one < 0.01 && (
                  <g opacity={s.get(S.domain)}>
                    <text x={HUB.x} y={hubY + 18} textAnchor="middle" fontFamily={ui} fontWeight={700} fontSize={30} fill="#ffe4ea">
                      {DOMAIN}
                    </text>
                    <text x={HUB.x} y={hubY + 58} textAnchor="middle" fontFamily={ui} fontWeight={600} fontSize={26} fill="#ffc9d5" opacity={s.get(S.data)}>
                      your data
                    </text>
                    <text x={HUB.x} y={hubY + 96} textAnchor="middle" fontFamily={ui} fontStyle="italic" fontWeight={500} fontSize={25} fill="#ffd9e2">
                      an example domain
                    </text>
                  </g>
                )}
                {/* the sealed record inside */}
                {ledger > 0.01 &&
                  [0, 1, 2, 3].map((i) => {
                    const u = stag(ledger, i, 4, 1);
                    const who = (['maya', 'goose', 'goose', 'maya'] as Who[])[i];
                    const y = hubY + 64;
                    const x = HUB.x - 112 + i * 58;
                    return (
                      <g key={i} opacity={smooth(u * 2)} transform={`translate(0,${(1 - smooth(u)) * 18})`}>
                        <rect x={x} y={y} width={50} height={24} rx={5} fill="#1d2433" stroke={TONES[who].c} strokeWidth={1.5} />
                        <rect x={x} y={y} width={6} height={24} rx={2} fill={TONES[who].c} />
                        <Seal x={x + 36} y={y + 12} r={8} color={TONES[who].c} deep={TONES[who].deep} press={u} />
                      </g>
                    );
                  })}
              </g>
            )}
            {/* the board: works today, still coming */}
            {board > 0.5 && (
              <g opacity={board * 2 - 1}>
                <line x1={HUB.x + 122} y1={hubY - hubH / 2 + 40} x2={HUB.x + 122} y2={hubY + hubH / 2 - 40} stroke="#ffb8c8" strokeOpacity={0.35} strokeWidth={2} />
                <Label x={250} y={160} text="works today" size={30} color={GOOD} weight={800} anchor="start" opacity={s.get(S.worksHead)} />
                {WORKS.map((w, i) => {
                  const u = clamp01(works - i);
                  if (u <= 0.004) return null;
                  const col = Math.floor(i / 5);
                  const row = i % 5;
                  const x = 250 + col * 262;
                  const y = 216 + row * 54;
                  return (
                    <g key={w} opacity={smooth(u * 1.5)} transform={`translate(${(1 - smooth(u)) * 16},0)`}>
                      <Check x={x + 6} y={y - 8} s={22} u={u} color={GOOD} />
                      <text x={x + 30} y={y} fontFamily={ui} fontSize={26} fontWeight={600} fill="#fff1f4">
                        {w}
                      </text>
                    </g>
                  );
                })}
                <Label x={786} y={160} text="still coming" size={30} color={LATER} weight={800} anchor="start" opacity={s.get(S.comingHead)} />
                {COMING.map((w, i) => {
                  const u = clamp01(coming - i);
                  if (u <= 0.004) return null;
                  const y = 190 + i * 64;
                  return (
                    <g key={w} opacity={smooth(u * 1.5)} transform={`translate(${(1 - smooth(u)) * 16},0)`}>
                      <rect x={782} y={y} width={270} height={46} rx={10} fill="#3a1216" stroke={LATER} strokeWidth={2} strokeDasharray="7 6" />
                      <text x={798} y={y + 32} fontFamily={ui} fontSize={26} fontWeight={600} fill={LATER}>
                        {w}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </RelayHub>
        </g>
      )}

      {/* line 0: the four kinds of signed event, held, sealed, then poured in */}
      {kinds > 0.004 && pour < 0.999 &&
        KINDS.map((k, i) => {
          const u = i === 0 ? Math.max(clamp01(kinds - i), 0) : clamp01(kinds - i);
          if (u <= 0.004) return null;
          const a = smooth(u);
          const x = lerp(lerp(k.from[0], k.hold[0], a), HUB.x, pour);
          const y = lerp(lerp(k.from[1], k.hold[1], a), HUB.y, pour);
          const sc = lerp(1, 0.3, pour);
          const w = 268;
          const h = 58;
          return (
            <g key={k.text} transform={`translate(${x},${y}) scale(${sc})`} opacity={1 - smooth(clamp01(pour * 1.4 - 0.4))}>
              <EventCard p={P} who={k.who} x={-w / 2} y={-h / 2} w={w} h={h} text={k.text} size={26} seal={stag(kSeal, i, 4, 1)} />
            </g>
          );
        })}
      <Label x={640} y={98} text="one relay" size={34} weight={800} color={SOFT} opacity={s.get(S.oneLbl)} />

      {/* host it yourself, or join one someone else runs */}
      {s.get(S.host) > 0.004 && (
        <g opacity={s.get(S.host)}>
          <Server x={HUB.x} y={HUB.y + 132} w={110} blink={t} />
          <Label x={HUB.x - 76} y={HUB.y + 172} text="host it yourself" size={28} color={SOFT} anchor="end" />
        </g>
      )}
      {s.get(S.join) > 0.004 && (
        <g opacity={clamp01(s.get(S.join) * 2)}>
          <path d={`M${HUB.x + 160} ${HUB.y} H${lerp(HUB.x + 170, 1022, s.get(S.join))}`} stroke={CRIMSON_LIT} strokeWidth={3} strokeDasharray="8 8" />
          <path d={`M1022 ${HUB.y - 9} l14 9 l-14 9 Z`} fill={CRIMSON_LIT} opacity={s.get(S.join)} />
          <RelayHub p={P} x={1110} y={HUB.y} w={150} h={110} word="relay" wordSize={26} />
          <Label x={1110} y={HUB.y + 94} text="or join one" size={26} color={SOFT} />
          <Label x={1110} y={HUB.y + 126} text="someone else runs" size={26} color={SOFT} />
        </g>
      )}

      {/* line 2: your server under the hub */}
      {s.get(S.server) > 0.004 && (
        <g opacity={s.get(S.server) * (1 - board)}>
          <path d={`M${HUB.x - hubW / 2} ${HUB.y + 60} H${380}`} stroke={CRIMSON_LIT} strokeWidth={3} strokeOpacity={0.6} />
          <Server x={370} y={HUB.y + 30} w={104} blink={t} />
        </g>
      )}

      {/* line 2: the second relay far away, where the same key works */}
      {s.get(S.hub2) > 0.004 && (
        <g opacity={s.get(S.hub2)}>
          <RelayHub p={P} x={1400} y={HUB.y + 20} w={150} h={120} word="relay" wordSize={28} />
          {carry > 0.9 && <Check x={1400} y={HUB.y + 46} s={30} u={(carry - 0.9) * 10} color={GOOD} />}
          <Label x={1330} y={HUB.y - 96} text="your keys go with you" size={32} color={SOFT} opacity={s.get(S.carryLbl)} />
          {s.get(S.lock) > 0.004 && <Padlock x={1110} y={HUB.y - 60} s={60} color={GOOD} open={s.get(S.lock)} />}
        </g>
      )}

      {/* the ring of members */}
      {ring > 0.004 && ringOp > 0.004 &&
        MEMBERS.map((m, i) => {
          const u = smooth(stag(ring, i, 8, 1.5));
          if (u <= 0.004) return null;
          let p = memberAt(m, rx, ry);
          if (i === 1 && carry > 0.001) p = { x: lerp(p.x, 1240, carry), y: lerp(p.y, HUB.y + 30, carry) - bump(carry) * 40 };
          const glowK = s.get(S.keyGlow);
          const sr = bump(clamp01(sameRings * 1.4 - i * 0.05));
          return (
            <g key={`m${i}`} opacity={u * ringOp}>
              {sr > 0.01 && <circle cx={p.x} cy={p.y} r={M_R + 10} fill="none" stroke={SOFT} strokeWidth={2} strokeDasharray="5 5" opacity={sr} />}
              <Avatar p={P} who={m.who} x={p.x} y={p.y + Math.sin(t * 1.1 + i) * 2} r={M_R * lerp(0.6, 1, u)} keyGlow={glowK} />
              {m.name && (
                <text x={p.x} y={p.y + M_R + 30} textAnchor="middle" fontFamily={ui} fontSize={24} fontWeight={700} stroke="#05070c" strokeWidth={4} strokeOpacity={0.8} paintOrder="stroke">
                  <tspan fill={TONES[m.who].c}>{m.name}</tspan>
                  <tspan fill={SOFT} fontWeight={500}>{` · ${m.role}`}</tspan>
                </text>
              )}
              {i === 1 && carry > 0.01 && carry < 0.999 && <KeyGlyph x={p.x - 10} y={p.y - M_R - 22} s={40} color={TONES.goose.lit} />}
            </g>
          );
        })}
      <Label x={HUB.x} y={HUB.y + 194} text="example members" size={25} color="#9aa8bd" weight={500} italic opacity={s.get(S.exTag) * ringOp} />

      {/* words in the gap above the hub */}
      <Label x={640} y={118} text="same size" size={30} color={SOFT} opacity={s.get(S.sameLbl)} />
      <Label x={640} y={118} text="each its own keys" size={28} color={SOFT} opacity={s.get(S.keysLbl)} />
      <Label x={640} y={HUB.y + 160} text="1 community" size={30} weight={700} color={SOFT} opacity={s.get(S.community)} />
      <Label x={640} y={98} text="equal members" size={30} weight={700} color={SOFT} opacity={s.get(S.equalLbl)} />
      <Label x={640} y={134} text="one signed record" size={28} color={CRIMSON_HI} opacity={s.get(S.recordLbl)} />

      {/* the post, written in a Buzz channel, lifts out of the hub */}
      {post > 0.004 && (
        <g opacity={clamp01(post * 2)} transform={`translate(${lerp(HUB.x, 1250, post)},${lerp(HUB.y, 230, post)}) scale(${lerp(0.3, 1, post)})`}>
          <rect x={-96} y={-116} width={192} height={232} rx={10} fill="#000" opacity={0.35} transform="translate(0,6)" />
          <path d="M-96 -116 H66 L96 -86 V116 H-96 Z" fill="#eef1f6" />
          <path d="M66 -116 V-86 H96" fill="#c9d0dc" />
          <text x={-78} y={-74} fontFamily={ui} fontSize={22} fontWeight={800} fill="#1b2130">
            the
          </text>
          <text x={-78} y={-46} fontFamily={ui} fontSize={22} fontWeight={800} fill="#1b2130">
            announcement
          </text>
          <text x={-78} y={-18} fontFamily={ui} fontSize={22} fontWeight={800} fill="#1b2130">
            post
          </text>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={-78} y={4 + i * 18} width={120 + ((i * 29) % 36)} height={7} rx={3} fill="#9aa3b5" />
          ))}
          <rect x={-96} y={-116} width={8} height={232} fill={CRIMSON_LIT} />
        </g>
      )}
      <Label x={1250} y={384} text="written in a" size={26} color={SOFT} opacity={s.get(S.postLbl)} />
      <Label x={1250} y={416} text="Buzz channel" size={26} color={SOFT} opacity={s.get(S.postLbl)} />
    </Camera>
  );
}

export const vizScene = () => scene;
