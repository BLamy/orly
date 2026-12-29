// An App on Every Kind, chapter 4: one shared slab (identity, signatures, relays) with three colonies
// growing on it — a code forge, a calendar and a live stream, each a handful of kinds. The camera visits
// each; then a zap and a reaction, which point at any event, land in all three, a follow still points at a
// person, the three colonies light up together on one slab, and a fourth colony is founded on the same plumbing.
import type { ReactNode } from 'react';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  AMBER, Arrow, Avatar, Bolt, CastDefs, DIM, DocCard, Glow, Heart, INK, KeyStamp, KindBadge, LINE, MONO, Marks,
  Phone, Pin, RED, ROW_FILL, Relay, TEAL, TEAL_LIT, Txt, VIOLET, bump, clamp, lerp, seg,
} from './cast';

const voice = voiceTrack(recording);

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const SLAB = { x0: 40, x1: 1240, y: 436, band: 38 };
const LAYERS = [
  { name: 'identity', color: INK },
  { name: 'signatures', color: AMBER },
  { name: 'relays', color: VIOLET },
] as const;
const BASE_X = [230, 640, 1050];
const FIN_X = [170, 450, 730];
const NEW_X = 1050;
const FIN_S = 0.8;
const NAMES = ['code forge', 'calendar', 'live stream'];
const CAM_ZOOM = 1.45;
const camAt = (i: number): CameraState => ({ x: BASE_X[i], y: 262, k: CAM_ZOOM });

// local positions (relative to a colony's centre x, absolute y)
const FORGE = { repo: { x: 0, y: 191 }, patch: { x: -82, y: 306 }, issue: { x: 82, y: 306 } };
const CAL = { strip: { x: -150, y: 166, w: 300, h: 78 }, rsvp: { x: 0, y: 338 } };
const STREAM = { card: { x: -46, y: 248 }, river: { x: 118 } };
const STAMP_LOCAL = { x: 120, y: 138 };

/** a colony-local point on the stage, for colony i at shift u */
const colonyPoint = (i: number, lx: number, ly: number, u: number) => {
  const cx = lerp(BASE_X[i], FIN_X[i], u);
  const sc = lerp(1, FIN_S, u);
  return { x: cx + lx * sc, y: SLAB.y + (ly - SLAB.y) * sc };
};
// where the zap and reaction land, one target per colony (shift 0 in line 4)
// (on each card's edge, clear of its kind number)
const TARGETS = [
  { x: FORGE.issue.x + 74, y: FORGE.issue.y - 46 },
  { x: -150 + 60 + 34, y: 166 + 14 },
  { x: STREAM.river.x - 14, y: 176 + 42 }, // (the chat card's bottom edge, inside the stage)
];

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
    life: ch('life'), apps: ch('apps'), agree: ch('agree'), slab: ch('slab'), layers: ch('layers'), p0: ch('p0'), p1: ch('p1'), p2: ch('p2'),
    repo: ch('repo'), patch: ch('patch'), issue: ch('issue'), chips: ch('chips'), host: ch('host'),
    timed: ch('timed'), allDay: ch('allDay'), rsvp: ch('rsvp'), answers: ch('answers'), company: ch('company'), yours: ch('yours'),
    stream: ch('stream'), stage: ch('stage'), river: ch('river'), lift: ch('lift'),
    details: ch('details', 1), zr: ch('zr'), hit0: ch('hit0'), hit1: ch('hit1'), hit2: ch('hit2'), follow: ch('follow'), zrOut: ch('zrOut'),
    g0: ch('g0'), g1: ch('g1'), g2: ch('g2'), slabGlow: ch('slabGlow'), threads: ch('threads'), relayLit: ch('relayLit'), pins: ch('pins'), l5Out: ch('l5Out'),
    shift: ch('shift'), plot: ch('plot'), hollow: ch('hollow'), doc: ch('doc'), build: ch('build'), publish: ch('publish'),
    newGlow: ch('newGlow'), lay0: ch('lay0'), lay1: ch('lay1'), lay2: ch('lay2'), shared: ch('shared'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — the shared slab; three plots: a code forge, a calendar, a live stream
  tl.tween(c.slab, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(c.layers, 1, { at: 0.2, dur: v.after(0, 'agreement') + 0.2, ease: ease.linear });
  tl.tween(c.agree, 1, { at: 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(c.apps, 1, { at: v.on(0, 'categories') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.p0, 1, { at: v.on(0, 'code forge') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(c.p1, 1, { at: v.on(0, 'shared calendar') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(c.p2, 1, { at: v.on(0, 'live stream') - 0.1, dur: 0.7, ease: ease.pop });

  // line 1 — the forge: repository, patches and issues, PRs and status; hosted by anyone
  tl.tween(cam, camAt(0), { at: v.at(1) - 0.3, dur: 1.4, ease: ease.move });
  tl.tween(c.repo, 1, { at: v.on(1, 'repository') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.patch, 1, { at: v.on(1, 'patches') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.issue, 1, { at: v.on(1, 'issues') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.chips, 1, { at: v.on(1, 'pull requests') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.host, 1, { at: v.on(1, 'anyone') - 0.3, dur: 1.4, ease: ease.linear });

  // line 2 — the calendar: time-based, all-day, an RSVP; out of a company's servers, onto your key
  tl.tween(cam, camAt(1), { at: v.at(2) - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(c.timed, 1, { at: v.on(2, 'time-based') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.allDay, 1, { at: v.on(2, 'all-day') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.rsvp, 1, { at: v.on(2, 'reply') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(c.answers, 1, { at: v.on(2, 'accepted') - 0.05, dur: v.on(2, 'tentative') - v.on(2, 'accepted') + 0.5, ease: ease.linear });
  tl.tween(c.company, 1, { at: v.on(2, 'invitations') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.yours, 1, { at: v.on(2, 'start belonging') - 0.1, dur: 1.0, ease: ease.move });

  // line 3 — the stream: one event with the video and who is on stage; a river of chat events
  tl.tween(cam, camAt(2), { at: v.at(3) - 0.4, dur: 1.4, ease: ease.move });
  tl.tween(c.stream, 1, { at: v.on(3, 'one event') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.stage, 1, { at: v.on(3, 'who is on stage') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.river, 1, { at: v.on(3, 'running river') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(c.lift, 1, { at: v.on(3, 'its own') - 0.1, dur: 0.8, ease: ease.move });

  // line 4 — the same zap and reaction land on all three; a follow still targets a person
  tl.tween(cam, CAMERA_HOME, { at: v.at(4) - 0.4, dur: 1.5, ease: ease.move });
  tl.tween(c.details, 0, { at: v.at(4) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(c.zr, 1, { at: v.on(4, 'a zap') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.hit0, 1, { at: v.on(4, 'land') - 0.2, dur: v.on(4, 'git issue') - v.on(4, 'land') + 0.5, ease: ease.move });
  tl.tween(c.hit1, 1, { at: v.on(4, 'git issue') + 0.2, dur: v.on(4, 'calendar event') - v.on(4, 'git issue') + 0.1, ease: ease.move });
  tl.tween(c.hit2, 1, { at: v.on(4, 'calendar event') + 0.2, dur: v.on(4, 'live chat') - v.on(4, 'calendar event') + 0.2, ease: ease.move });
  tl.tween(c.zr, 0, { at: v.on(4, 'live chat') + 0.4, dur: 0.4, ease: ease.move });
  tl.tween(c.follow, 1, { at: v.on(4, 'a follow') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(c.zrOut, 1, { at: v.end(4) + 0.2, dur: 0.5, ease: ease.move });

  // line 5 — the forge, the calendar and the stream light up as named; one identity, shared relays, the same addresses
  tl.tween(c.g0, 1, { at: v.on(5, 'forge') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.g1, 1, { at: v.on(5, 'calendar') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.g2, 1, { at: v.on(5, 'stream') - 0.1, dur: 0.5, ease: ease.enter });
  [c.g0, c.g1, c.g2].forEach((gc) => tl.tween(gc, 0, { at: v.on(5, 'they interoperate') + 0.3, dur: 0.6, ease: ease.move }));
  tl.tween(c.slabGlow, 1, { at: v.on(5, 'they interoperate'), dur: 0.8, ease: ease.enter });
  tl.tween(c.threads, 1, { at: v.on(5, 'one identity') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(c.relayLit, 1, { at: v.on(5, 'shared relays') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.pins, 1, { at: v.on(5, 'addressed') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.l5Out, 1, { at: v.end(5) + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(c.slabGlow, 0, { at: v.end(5) + 0.2, dur: 0.6, ease: ease.move });

  // line 6 — a new colony: unused numbers, the agreement, two clients and a relay, publish
  tl.tween(c.shift, 1, { at: v.on(6, 'new colony') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(c.plot, 1, { at: v.on(6, 'costs little') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(c.hollow, 1, { at: v.on(6, 'pick unused') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(c.doc, 1, { at: v.on(6, 'write down') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(c.build, 1, { at: v.on(6, 'two clients') - 0.1, dur: v.after(6, 'build it') - v.on(6, 'two clients') + 0.1, ease: ease.linear });
  tl.tween(c.publish, 1, { at: v.on(6, 'publish') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(c.newGlow, 1, { at: v.on(6, 'app is new') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.lay0, 1, { at: v.on(6, 'identity') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.lay1, 1, { at: v.on(6, 'signatures') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.lay2, 1, { at: v.on(6, 'relays') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.shared, 1, { at: v.on(6, 'already') - 0.1, dur: 0.8, ease: ease.enter });

  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------
function Plot({ cx, u, glow, children }: { cx: number; u: number; glow: number; children?: ReactNode }) {
  if (u <= 0.003) return null;
  return (
    <g opacity={Math.min(1, u * 2)}>
      <ellipse cx={cx} cy={SLAB.y - 2} rx={170 * Math.min(1, u)} ry={16} fill={TEAL} opacity={0.12 + 0.2 * glow} />
      <ellipse cx={cx} cy={SLAB.y - 2} rx={170 * Math.min(1, u)} ry={16} fill="none" stroke={TEAL} strokeWidth={2} strokeDasharray="8 6" opacity={0.7} />
      {children}
    </g>
  );
}

function PlotIcon({ i, x, y, s = 1 }: { i: number; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} stroke={TEAL_LIT} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {i === 0 && (
        <g>
          <circle cx={-18} cy={-26} r={9} />
          <circle cx={-18} cy={28} r={9} />
          <circle cx={22} cy={-6} r={9} />
          <line x1={-18} y1={-17} x2={-18} y2={19} />
          <path d="M 22 3 Q 22 18 -10 22" />
        </g>
      )}
      {i === 1 && (
        <g>
          <rect x={-34} y={-30} width={68} height={62} rx={8} />
          <line x1={-34} y1={-12} x2={34} y2={-12} />
          <line x1={-18} y1={-40} x2={-18} y2={-24} />
          <line x1={18} y1={-40} x2={18} y2={-24} />
          <circle cx={-14} cy={8} r={2} fill={TEAL_LIT} />
          <circle cx={6} cy={8} r={2} fill={TEAL_LIT} />
          <circle cx={-14} cy={22} r={2} fill={TEAL_LIT} />
        </g>
      )}
      {i === 2 && (
        <g>
          <rect x={-38} y={-28} width={76} height={56} rx={10} />
          <path d="M -8 -12 L 14 0 L -8 12 Z" fill={TEAL_LIT} />
        </g>
      )}
    </g>
  );
}

function Badge({ x, y, kind, w, h = 40, opacity = 1, glow = 0 }: { x: number; y: number; kind: string; w?: number; h?: number; opacity?: number; glow?: number }) {
  return <KindBadge x={x} y={y} w={w ?? 26 + kind.length * 20} h={h} kind={kind} opacity={opacity} glow={glow} />;
}

function Chat({ x, y, s = 1, opacity = 1 }: { x: number; y: number; s?: number; opacity?: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      <rect x={-34} y={-14} width={68} height={28} rx={10} fill={ROW_FILL} stroke={TEAL} strokeWidth={1.5} />
      <rect x={-24} y={-4} width={44} height={8} rx={4} fill={INK} opacity={0.6} />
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
  const camState = s.get(scene.cam);

  const slab = g(c.slab);
  const layers = g(c.layers);
  const plots = [g(c.p0), g(c.p1), g(c.p2)];
  const details = g(c.details);
  const shift = g(c.shift);
  const sc = lerp(1, FIN_S, shift);
  const cx = (i: number) => lerp(BASE_X[i], FIN_X[i], shift);
  const zoomed = clamp((camState.k - 1) / (CAM_ZOOM - 1));
  /** fine labels show only while the camera is close */
  const fine = zoomed;
  const focusI = [0, 1, 2].reduce((b, i) => (Math.abs(BASE_X[i] - camState.x) < Math.abs(BASE_X[b] - camState.x) ? i : b), 0);
  const colOp = (i: number) => (i === focusI ? 1 : 1 - zoomed);
  const apps = g(c.apps);

  // forge
  const repo = g(c.repo);
  const patch = g(c.patch);
  const issue = g(c.issue);
  const chips = g(c.chips);
  const host = g(c.host);
  // calendar
  const timed = g(c.timed);
  const allDay = g(c.allDay);
  const rsvp = g(c.rsvp);
  const answers = g(c.answers);
  const company = g(c.company);
  const yours = g(c.yours);
  // stream
  const stream = g(c.stream);
  const stage = g(c.stage);
  const river = g(c.river);
  const lift = g(c.lift);
  // line 4–6
  const zr = g(c.zr);
  const hits = [g(c.hit0), g(c.hit1), g(c.hit2)];
  const follow = g(c.follow);
  const zrOut = g(c.zrOut);
  const named = [g(c.g0), g(c.g1), g(c.g2)];
  const slabGlow = g(c.slabGlow);
  const threads = g(c.threads);
  const relayLit = g(c.relayLit);
  const pins = g(c.pins);
  const l5Out = g(c.l5Out);
  const plot = g(c.plot);
  const hollow = g(c.hollow);
  const doc = g(c.doc);
  const build = g(c.build);
  const publish = g(c.publish);
  const newGlow = g(c.newGlow);
  const lays = [g(c.lay0), g(c.lay1), g(c.lay2)];
  const shared = g(c.shared);

  const layerLit = (i: number) =>
    Math.max(
      bump(clamp(layers * 3.4 - i * 1.1)) * 0.9,
      slabGlow * 0.6,
      i === 0 ? threads * (1 - l5Out) : 0,
      i === 2 ? relayLit * (1 - l5Out) : 0,
      lays[i] * (1 - shared * 0.3),
      shared * (0.6 + 0.2 * Math.sin(life * 2 + i)),
    );

  const ZR_HOME = { x: 640, y: SLAB.y + 56 };
  const heartAt = (i: number) => {
    const t = TARGETS[i];
    return colonyPoint(i, t.x, t.y, shift);
  };

  return (
    <Camera {...camState}>
      <CastDefs />

      {/* ---------------- the slab ---------------- */}
      <g opacity={slab} transform={`translate(0, ${(1 - slab) * 60})`}>
        {LAYERS.map((L, i) => {
          const y = SLAB.y + i * SLAB.band;
          const lit = layerLit(i);
          return (
            <g key={L.name}>
              <rect x={SLAB.x0} y={y} width={SLAB.x1 - SLAB.x0} height={SLAB.band - 3} rx={10} fill="url(#nips-an-app-on-every-kind-slab)" stroke={L.color} strokeOpacity={0.3 + 0.6 * lit} strokeWidth={2} />
              {lit > 0.01 && <rect x={SLAB.x0} y={y} width={SLAB.x1 - SLAB.x0} height={SLAB.band - 3} rx={10} fill={L.color} opacity={0.14 * lit} />}
              <Txt x={SLAB.x0 + 22} y={y + 27} size={24} anchor="start" color={L.color} weight={700} opacity={(0.7 + 0.3 * lit) * (1 - zoomed)}>{L.name}</Txt>
              {/* a texture of marks: keys, seals, relays */}
              {Array.from({ length: 22 }, (_, j) => {
                const mx = SLAB.x0 + 200 + j * 46 + ((life * (8 + i * 4)) % 46);
                if (mx > SLAB.x1 - 20) return null;
                return <circle key={j} cx={mx} cy={y + SLAB.band / 2 - 1.5} r={3} fill={L.color} opacity={0.18 + 0.3 * lit} />;
              })}
            </g>
          );
        })}
      </g>

      {/* a kind is just an agreement; it becomes three kinds of software */}
      {g(c.agree) > 0.003 && apps < 0.999 && (
        <g opacity={g(c.agree) * (1 - apps)} transform={`translate(0, ${Math.sin(life * 1.4) * 5})`}>
          <DocCard x={640} y={262} w={150} h={184} fill={Math.min(1, g(c.agree) * 1.2 + life * 0.3)} />
          <KindBadge x={640} y={150} w={140} h={48} kind="" />
          <Txt x={640} y={392} size={30} color={INK} weight={700}>an agreement</Txt>
        </g>
      )}

      {/* ---------------- the colonies ---------------- */}
      {[0, 1, 2].map((i) => {
        const x0 = cx(i);
        return (
          <g key={i} opacity={colOp(i)} transform={`translate(${x0}, ${SLAB.y}) scale(${sc}) translate(${-x0}, ${-SLAB.y})`}>
            {apps > 0.003 && plots[i] < 0.999 && (
              <g opacity={apps * (1 - plots[i])} transform={`translate(0, ${(1 - apps) * -40 + Math.sin(life * 1.2 + i) * 5})`}>
                <rect x={x0 - 50} y={226} width={100} height={100} rx={24} fill="#1b2433" stroke={LINE} strokeWidth={3} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={x0 - 28} y={252 + k * 18} width={k === 2 ? 34 : 56} height={8} rx={4} fill={LINE} opacity={0.7} />
                ))}
              </g>
            )}
            <Plot cx={x0} u={plots[i]} glow={Math.max(shared, named[i])}>
              <Txt x={x0} y={104} size={32} color={INK} weight={700} opacity={1}>{NAMES[i]}</Txt>
            </Plot>
          </g>
        );
      })}

      {/* threads into the identity layer */}
      {threads > 0.003 && l5Out < 0.999 && (
        <g opacity={1 - l5Out}>
          {[0, 1, 2].map((i) =>
            [-60, 0, 60].map((dx, j) => {
              const x = BASE_X[i] + dx;
              const top = 276;
              const bot = SLAB.y + 18;
              return <line key={`${i}-${j}`} x1={x} y1={top} x2={x} y2={lerp(top, bot, threads)} stroke={TEAL_LIT} strokeWidth={2.5} opacity={0.55} />;
            }),
          )}
        </g>
      )}

      {/* forge */}
      {(() => {
        const i = 0;
        const x0 = cx(i);
        const P = (lx: number, ly: number) => ({ x: x0 + lx, y: ly });
        const op = plots[0];
        if (op <= 0.003) return null;
        const r = P(FORGE.repo.x, FORGE.repo.y);
        const pa = P(FORGE.patch.x, FORGE.patch.y);
        const is = P(FORGE.issue.x, FORGE.issue.y);
        const iconOut = Math.max(repo, 0);
        return (
          <g opacity={op * colOp(i)} transform={`translate(${x0}, ${SLAB.y}) scale(${sc}) translate(${-x0}, ${-SLAB.y})`}>
            <g opacity={1 - seg(iconOut, 0, 0.35)}><PlotIcon i={0} x={x0} y={276} s={1.3} /></g>
            {repo > 0.003 && (
              <g opacity={Math.min(1, repo * 2)} transform={`translate(0, ${(1 - repo) * 30})`}>
                <rect x={r.x - 130} y={r.y - 46} width={260} height={92} rx={16} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeWidth={2.5} />
                <Badge x={r.x} y={r.y - 8} kind="30617" w={190} h={50} glow={pins * (1 - l5Out) * 0} />
                <Txt x={r.x} y={r.y + 32} size={20} color={INK} weight={600} opacity={fine} halo={false}>repository</Txt>
              </g>
            )}
            {[{ p: pa, k: '1617', name: 'patch', u: patch }, { p: is, k: '1621', name: 'issue', u: issue }].map((cd) =>
              cd.u > 0.003 ? (
                <g key={cd.k} opacity={Math.min(1, cd.u * 2)}>
                  <line x1={r.x + (cd.p.x - r.x) * 0.4} y1={r.y + 46} x2={cd.p.x} y2={cd.p.y - 34} stroke={TEAL} strokeWidth={2.5} strokeDasharray={`${80 * cd.u} 80`} />
                  <rect x={cd.p.x - 72} y={cd.p.y - 34} width={144} height={78} rx={14} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeWidth={2} />
                  <Badge x={cd.p.x} y={cd.p.y - 4} kind={cd.k} w={120} h={42} />
                  <Txt x={cd.p.x} y={cd.p.y + 34} size={20} color={INK} weight={600} opacity={fine} halo={false}>{cd.name}</Txt>
                </g>
              ) : null,
            )}
            {chips > 0.003 && (
              <g opacity={chips * Math.max(fine, 0)}>
                {[{ x: x0 - 108, w: 124, k: '1618', n: 'PR' }, { x: x0 + 92, w: 200, k: '1630–1633', n: 'status' }].map((cp) => (
                  <g key={cp.k}>
                    <rect x={cp.x - cp.w / 2} y={370} width={cp.w} height={34} rx={17} fill={ROW_FILL} stroke={TEAL} strokeWidth={1.5} />
                    <Txt x={cp.x} y={393} size={18} color={INK} weight={600} halo={false}>
                      <tspan fontFamily={MONO} fontWeight={700} fill={TEAL_LIT}>{cp.k}</tspan> {cp.n}
                    </Txt>
                  </g>
                ))}
              </g>
            )}
            {/* anyone can host: two relays take copies */}
            {host > 0.003 && (
              <g opacity={Math.min(1, host * 3) * details}>
                {[-1, 1].map((sd) => {
                  const rx = x0 + sd * 150;
                  const ry = 136;
                  return (
                    <g key={sd}>
                      <Relay x={rx} y={ry} w={70} h={36} glow={bump(seg(host, 0.4, 1)) * 0.6} />
                      {[0, 1].map((k) => {
                        const u = seg(host, 0.2 + k * 0.2, 0.6 + k * 0.2);
                        if (u <= 0 || u >= 1) return null;
                        const sx = k === 0 ? r.x : sd < 0 ? pa.x : is.x;
                        const sy = k === 0 ? r.y : pa.y;
                        return <circle key={k} cx={lerp(sx, rx, u)} cy={lerp(sy, ry, u)} r={6} fill={TEAL_LIT} />;
                      })}
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        );
      })()}

      {/* calendar */}
      {(() => {
        const i = 1;
        const x0 = cx(i);
        const op = plots[1];
        if (op <= 0.003) return null;
        const st = { x: x0 + CAL.strip.x, y: CAL.strip.y, w: CAL.strip.w, h: CAL.strip.h };
        const cw = st.w / 7;
        const rs = { x: x0 + CAL.rsvp.x, y: CAL.rsvp.y };
        const ans = ['accepted', 'declined', 'tentative'];
        const shown = timed > 0.003;
        const away = yours;
        return (
          <g opacity={op * colOp(i)} transform={`translate(${x0}, ${SLAB.y}) scale(${sc}) translate(${-x0}, ${-SLAB.y})`}>
            <g opacity={1 - seg(timed, 0, 0.35)}><PlotIcon i={1} x={x0} y={276} s={1.3} /></g>
            {/* company servers around the cards, then gone */}
            {company > 0.003 && (
              <g opacity={company * (1 - away)} transform={`translate(${away * 120}, 0)`}>
                <rect x={x0 - 178} y={118} width={356} height={268} rx={18} fill="#64748b" opacity={0.08} stroke={LINE} strokeWidth={3} strokeDasharray="12 8" />
                <Txt x={x0} y={414} size={22} color={DIM} weight={600} opacity={fine}>one company’s servers</Txt>
              </g>
            )}
            {shown && (
              <g opacity={Math.min(1, timed * 2)}>
                {Array.from({ length: 7 }, (_, d) => (
                  <rect key={d} x={st.x + d * cw + 2} y={st.y} width={cw - 4} height={st.h} rx={6} fill={ROW_FILL} stroke={LINE} strokeOpacity={0.3} />
                ))}
                {/* time-based event: start … end */}
                {(() => {
                  const a = st.x + cw * 0.5;
                  const b = lerp(a, st.x + cw * 2.6, timed);
                  return (
                    <g>
                      <rect x={a} y={st.y + 20} width={b - a} height={22} rx={11} fill={TEAL} opacity={0.85} />
                      <circle cx={a} cy={st.y + 31} r={7} fill="#e9fffb" />
                      <circle cx={b} cy={st.y + 31} r={7} fill="#e9fffb" />
                      <Badge x={(a + b) / 2 + 6} y={st.y - 26} kind="31923" w={130} h={40} />
                      <Txt x={(a + b) / 2 + 6} y={st.y + 66} size={18} color={INK} weight={600} opacity={fine} halo={false}>start → end</Txt>
                    </g>
                  );
                })()}
                {allDay > 0.003 && (
                  <g opacity={allDay}>
                    <rect x={st.x + cw * 5 + 2} y={st.y + st.h * (1 - allDay)} width={cw - 4} height={st.h * allDay} rx={6} fill={TEAL_LIT} opacity={0.75} />
                    <Badge x={st.x + cw * 5.5 + 12} y={st.y - 26} kind="31922" w={130} h={40} />
                    <Txt x={st.x + cw * 5.5} y={st.y + st.h + 26} size={18} color={INK} weight={600} opacity={fine} halo={false}>all day</Txt>
                  </g>
                )}
              </g>
            )}
            {rsvp > 0.003 && (
              <g opacity={Math.min(1, rsvp * 2)} transform={`translate(0, ${(1 - rsvp) * 24})`}>
                <rect x={rs.x - 160} y={rs.y - 62} width={320} height={124} rx={16} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeWidth={2.5} />
                <Badge x={rs.x - 70} y={rs.y - 30} kind="31925" w={130} h={40} />
                <Txt x={rs.x + 10} y={rs.y - 22} size={24} color={INK} weight={700} anchor="start" halo={false}>RSVP</Txt>
                {ans.map((a, k) => {
                  const on = bump(clamp(answers * 3.2 - k * 1.05)) * 0.8 + (answers >= 1 && k === 0 ? 0 : 0);
                  const bx = rs.x - 104 + k * 104;
                  const col = k === 0 ? '#34d399' : k === 1 ? RED : AMBER;
                  return (
                    <g key={a} opacity={fine > 0.01 ? 1 : 0.9}>
                      <rect x={bx - 48} y={rs.y + 8} width={96} height={38} rx={19} fill={col} fillOpacity={0.12 + 0.6 * on} stroke={col} strokeWidth={2} />
                      <Txt x={bx} y={rs.y + 33} size={17} color={on > 0.4 ? '#0a1220' : INK} weight={700} halo={false} opacity={Math.max(fine, 0)}>{a}</Txt>
                    </g>
                  );
                })}
              </g>
            )}
            {/* your key: the cards now rest on it */}
            {away > 0.003 && (
              <g opacity={Math.min(1, away * 2)}>
                <KeyStamp x={x0 + 192} y={268 + (1 - away) * 30} r={30} rot={Math.sin(life) * 6} />
                <Txt x={x0 + 192} y={226} size={22} color={AMBER} weight={700} opacity={fine}>yours</Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* live stream */}
      {(() => {
        const i = 2;
        const x0 = cx(i);
        const op = plots[2];
        if (op <= 0.003) return null;
        const cd = { x: x0 + STREAM.card.x, y: STREAM.card.y };
        const rx = x0 + STREAM.river.x;
        const n = 8;
        const liftU = lift;
        return (
          <g opacity={op * colOp(i)} transform={`translate(${x0}, ${SLAB.y}) scale(${sc}) translate(${-x0}, ${-SLAB.y})`}>
            <g opacity={1 - seg(stream, 0, 0.35)}><PlotIcon i={2} x={x0} y={276} s={1.3} /></g>
            {stream > 0.003 && (
              <g opacity={Math.min(1, stream * 2)} transform={`translate(0, ${(1 - stream) * 30})`}>
                <rect x={cd.x - 120} y={cd.y - 110} width={240} height={230} rx={18} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL} strokeWidth={2.5} />
                <Badge x={cd.x} y={cd.y - 76} kind="30311" w={160} h={46} />
                <rect x={cd.x - 100} y={cd.y - 42} width={200} height={124} rx={10} fill="#05080f" stroke={LINE} strokeOpacity={0.4} />
                <path d={`M ${cd.x - 14} ${cd.y - 6} L ${cd.x + 18} ${cd.y + 12} L ${cd.x - 14} ${cd.y + 30} Z`} fill={INK} opacity={0.75 + 0.25 * Math.sin(life * 3)} />
                {stage > 0.003 && (
                  <g opacity={Math.min(1, stage * 2)}>
                    <Avatar x={cd.x - 70} y={cd.y + 58} r={17 * Math.min(1, stage * 1.4)} color={TEAL_LIT} />
                    <Avatar x={cd.x - 30} y={cd.y + 58} r={17 * Math.min(1, stage * 1.4)} color={TEAL_LIT} />
                  </g>
                )}
              </g>
            )}
            {/* the river of chat messages */}
            {river > 0.003 && (
              <g opacity={river}>
                {Array.from({ length: n }, (_, k) => {
                  const ph = ((life * 0.16 + k / n) % 1 + 1) % 1;
                  const y = lerp(406, 116, ph);
                  const o = bump(ph) * (k === 3 ? 1 - Math.min(1, liftU * 3) : 1);
                  return <Chat key={k} x={rx + Math.sin(ph * 6 + k) * 6} y={y} opacity={o} />;
                })}
              </g>
            )}
            {lift > 0.003 && (
              <g opacity={Math.min(1, lift * 2)}>
                <rect x={rx - 70} y={176 - 32} width={140} height={74} rx={14} fill="url(#nips-an-app-on-every-kind-card)" stroke={TEAL_LIT} strokeWidth={2.5} />
                <Badge x={rx} y={176} kind="1311" w={110} h={40} />
                <Txt x={rx} y={238} size={20} color={INK} weight={600} opacity={fine}>one message</Txt>
              </g>
            )}
          </g>
        );
      })()}

      {/* ---------------- line 4: the same zap and reaction land everywhere ---------------- */}
      {[0, 1, 2].map((i) => {
        const h = hits[i];
        if (h <= 0.003) return null;
        const t = heartAt(i);
        const from = i === 0 ? ZR_HOME : heartAt(i - 1);
        const u = h;
        const x = lerp(from.x, t.x, u);
        const y = lerp(from.y, t.y, u) - Math.sin(u * Math.PI) * 90;
        const landed = u >= 0.999;
        return (
          <g key={i}>
            {!landed && (
              <g>
                <Heart x={x} y={y} s={1.1} />
                <Bolt x={x + 30} y={y} s={0.8} />
              </g>
            )}
            {landed && l5Out < 0.999 && (
              <g opacity={1 - l5Out}>
                <Glow x={t.x} y={t.y} r={36} color={RED} opacity={0.6 + 0.3 * Math.sin(life * 2.4 + i)} />
                <Heart x={t.x} y={t.y} s={0.95} />
                <Bolt x={t.x + 28} y={t.y} s={0.7} />
              </g>
            )}
          </g>
        );
      })}
      {zr > 0.003 && hits[0] < 0.02 && (
        <g transform={`translate(0, ${(1 - Math.min(1, zr)) * 30})`} opacity={Math.min(1, zr * 2)}>
          <Heart x={ZR_HOME.x - 22} y={ZR_HOME.y} s={1.3} />
          <Bolt x={ZR_HOME.x + 22} y={ZR_HOME.y} s={1.0} />
        </g>
      )}
      <Txt x={640} y={54} size={30} color={INK} weight={700} opacity={Math.min(1, zr * 2) * (1 - follow)}>
        <tspan fill={AMBER}>zap</tspan> + <tspan fill={RED}>reaction</tspan>: any event
      </Txt>
      {follow > 0.003 && (
        <g opacity={Math.min(1, follow * 2) * (1 - zrOut)}>
          <Avatar x={640} y={46} r={24} color={INK} />
          <Arrow x1={470} y1={46} x2={lerp(470, 606, follow)} y2={46} color={INK} width={4} />
          <Txt x={460} y={55} size={28} color={INK} weight={700} anchor="end">follow</Txt>
          <Txt x={676} y={55} size={28} color={DIM} weight={600} anchor="start">= a person</Txt>
        </g>
      )}

      {/* line 5: shared relays and the same addresses */}
      {relayLit > 0.003 && l5Out < 0.999 && (
        <g opacity={relayLit * (1 - l5Out)}>
          <Relay x={640} y={SLAB.y + SLAB.band * 2 + 18} w={120} h={30} glow={0.6} />
        </g>
      )}
      {pins > 0.003 && l5Out < 0.999 && (
        <g opacity={(1 - l5Out)}>
          {[
            colonyPoint(0, FORGE.repo.x - 112, FORGE.repo.y - 40, 0),
            colonyPoint(1, -150 + 4, 138, 0),
            colonyPoint(2, STREAM.card.x - 104, STREAM.card.y - 104, 0),
          ].map((p, i) => (
            <Pin key={i} x={p.x} y={p.y} s={0.9 * Math.min(1, pins * 1.3)} opacity={Math.min(1, pins * 2)} />
          ))}
          <Txt x={640} y={54} size={30} color={TEAL_LIT} weight={700} opacity={pins}>same addresses</Txt>
        </g>
      )}

      {/* ---------------- line 6: a new colony ---------------- */}
      {plot > 0.003 && (
        <g>
          <Plot cx={NEW_X} u={plot} glow={newGlow + shared * 0.5}>
            <Txt x={NEW_X} y={104} size={30} color={TEAL_LIT} weight={700}>new colony</Txt>
            <Txt x={NEW_X} y={138} size={24} color={DIM} weight={600}>cheap, not free</Txt>
          </Plot>
          {newGlow > 0.01 && <Glow x={NEW_X} y={290} r={190} color={TEAL} opacity={newGlow * (0.6 + 0.2 * Math.sin(life * 2))} />}
          <KindBadge x={NEW_X - 50} y={196} w={130} h={46} kind="" hollow={doc < 0.6} opacity={hollow} />
          {doc > 0.003 && <DocCard x={NEW_X - 50} y={312} w={104} h={124} fill={doc} opacity={Math.min(1, doc * 3)} />}
          {build > 0.003 && (
            <g>
              {[0, 1].map((k) => {
                const u = clamp(build * 3 - k);
                return (
                  <g key={k} opacity={Math.min(1, u * 2)} transform={`translate(${(1 - u) * 40}, 0)`}>
                    <Phone x={NEW_X + 62} y={250 + k * 92} w={44} h={78} />
                  </g>
                );
              })}
              <g opacity={clamp(build * 3 - 2)}>
                <Relay x={NEW_X + 128} y={296} w={52} h={30} />
              </g>
              <Txt x={NEW_X + 92} y={412} size={22} color={DIM} weight={600} opacity={clamp(build * 3 - 2)}>2 clients, 1 relay</Txt>
            </g>
          )}
          {publish > 0.003 && <Arrow x1={NEW_X - 50} y1={378} x2={NEW_X - 50} y2={lerp(380, SLAB.y + 10, publish)} color={TEAL_LIT} width={5} />}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
