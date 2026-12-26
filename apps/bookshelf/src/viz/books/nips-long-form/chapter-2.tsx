// Long Form, chapter 2: the article's name is the amber address plate (kind, author, label), not its
// hash. A relay keeps one slot per address; an edit replaces what is in it. An address link follows
// the slot to whatever is current; a hash link stays frozen on one version, which may be gone.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER, AMBER_LIT, AUTHOR, AddressPlate, ArticlePage, Arrow, Badge, CastDefs, Cross, FROZEN, GOOD, GREEN_LIT,
  GhostPage, HASH_V1, HASH_V2, LABEL, MONO, PAGE_H, PAGE_W, Pencil, PhotoFile, RED, RelaySlab, Tick, Txt, UI,
  bump, clamp, lerp, plateSegs, smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-long-form-2';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const PLATE_BIG = { x: 640 - (843 / 2), y: 104, h: 112, scale: 1.5, name: 28, value: 42 };
const PLATE_SLAB = { x: 640 - (393 / 2), y: 152, h: 72, scale: 0.7, name: 20, value: 24 };
const SLAB = { x: 450, y: 138, w: 380, h: 440 };
const SLOT = { x: 480, y: 236, w: 320, h: 330 };
const PS = 0.5; // small page scale
const PW = PAGE_W * PS;
const PH = PAGE_H * PS;
const IN_SLOT = { x: 640 - PW / 2, y: 248 };
const V2_START = { x: 150, y: 248 };
const GHOST = { x: 960, y: 262 };
// number line
const NL = { x0: 160, x1: 1120, y: 440 };
const nx = (n: number) => NL.x0 + (n / 40000) * (NL.x1 - NL.x0);
// link tags
const ADDR_TAG = { x: 50, y: 70, w: 360, h: 142 };
const HASH_TAG = { x: 880, y: 70, w: 340, h: 142 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), plateIn: ch('plateIn'), line: ch('line'), range: ch('range'), dot: ch('dot'), hash: ch('hash'),
    hashX: ch('hashX'), segK: ch('segK'), segA: ch('segA'), segL: ch('segL'), l0Out: ch('l0Out'),
    toSlab: ch('toSlab'), labelGlow: ch('labelGlow'), v1In: ch('v1In'), slotGlow: ch('slotGlow'), one: ch('one'),
    typo: ch('typo'), pencil: ch('pencil'), v2In: ch('v2In'), sameLabel: ch('sameLabel'), hashes: ch('hashes'), newer: ch('newer'),
    swap: ch('swap'), keep: ch('keep'), ghost: ch('ghost'), mayDrop: ch('mayDrop'), l2Out: ch('l2Out'),
    addr: ch('addr'), coord: ch('coord'), notHash: ch('notHash'), follow: ch('follow'), land: ch('land'),
    hashTag: ch('hashTag'), hashLit: ch('hashLit'), frozen: ch('frozen'), hashArrow: ch('hashArrow'), cite: ch('cite'),
    gone: ch('gone'), living: ch('living'), flash: ch('flash'), edit3: ch('edit3'), snapLabel: ch('snapLabel'),
    each: ch('each'), slotPulse: ch('slotPulse'), finalLabels: ch('finalLabels'), file: ch('file'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — ranges; the article is addressable; its name is not the hash but three things
  tl.tween(c.plateIn, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(c.line, 1, { at: v.on(0, 'sorted') - 0.4, dur: 1.2, ease: ease.draw });
  tl.tween(c.range, 1, { at: v.on(0, 'ranges'), dur: 0.7, ease: ease.enter });
  tl.tween(c.dot, 1, { at: v.on(0, 'article'), dur: 1.0, ease: ease.move });
  tl.tween(c.hash, 1, { at: v.on(0, 'not the hash'), dur: 0.5, ease: ease.enter });
  tl.tween(c.hashX, 1, { at: v.on(0, 'hash') , dur: 0.4, ease: ease.pop });
  tl.tween(c.hash, 0, { at: v.on(0, 'three things'), dur: 0.5, ease: ease.move });
  tl.tween(c.segK, 1, { at: v.on(0, 'kind'), dur: 0.5, ease: ease.enter });
  tl.tween(c.segA, 1, { at: v.on(0, 'author'), dur: 0.5, ease: ease.enter });
  tl.tween(c.segL, 1, { at: v.on(0, 'chosen label'), dur: 0.5, ease: ease.enter });

  // line 1 — the plate goes onto a relay slot; version 1 is published into it
  tl.tween(c.l0Out, 1, { at: v.at(1) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(c.toSlab, 1, { at: v.at(1) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(c.labelGlow, 1, { at: v.on(1, 'label'), dur: 2.0, ease: ease.linear });
  tl.tween(c.v1In, 1, { at: v.on(1, 'publish'), dur: 1.2, ease: ease.move });
  tl.tween(c.slotGlow, 1, { at: v.on(1, 'single slot'), dur: 1.6, ease: ease.linear });
  tl.tween(c.one, 1, { at: v.on(1, 'one address') - 0.1, dur: 0.6, ease: ease.pop });

  // line 2 — fix a typo: version 2, new hash, newer; the relay keeps the newer, may drop the old
  tl.tween(c.one, 0, { at: v.at(2) - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(c.typo, 1, { at: v.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(c.pencil, 1, { at: v.on(2, 'fix'), dur: 1.3, ease: ease.move });
  tl.tween(c.v2In, 1, { at: v.on(2, 'same label') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(c.sameLabel, 1, { at: v.on(2, 'same label'), dur: 1.4, ease: ease.linear });
  tl.tween(c.hashes, 1, { at: v.on(2, 'new hash'), dur: 0.5, ease: ease.enter });
  tl.tween(c.newer, 1, { at: v.on(2, 'newer time'), dur: 0.5, ease: ease.enter });
  tl.tween(c.swap, 1, { at: v.on(2, 'must keep') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(c.keep, 1, { at: v.on(2, 'keep'), dur: 0.5, ease: ease.enter });
  tl.tween(c.ghost, 1, { at: v.on(2, 'may drop'), dur: 0.7, ease: ease.move });
  tl.tween(c.mayDrop, 1, { at: v.on(2, 'may drop'), dur: 0.5, ease: ease.enter });

  // line 3 — the address link: coordinate, not a hash; lands on the current version
  tl.tween(c.l2Out, 1, { at: v.at(3) + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(c.addr, 1, { at: v.on(3, 'address link') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.coord, 1, { at: v.on(3, 'coordinate'), dur: 1.2, ease: ease.linear });
  tl.tween(c.notHash, 1, { at: v.on(3, 'not a hash'), dur: 0.5, ease: ease.enter });
  tl.tween(c.follow, 1, { at: v.on(3, 'follow'), dur: 1.1, ease: ease.draw });
  tl.tween(c.land, 1, { at: v.on(3, 'land'), dur: 0.6, ease: ease.enter });

  // line 4 — the hash link: frozen on one version; good for citing; may be gone
  tl.tween(c.notHash, 0, { at: v.at(4), dur: 0.5, ease: ease.move });
  tl.tween(c.hashTag, 1, { at: v.at(4) - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.hashLit, 1, { at: v.on(4, 'hash'), dur: 1.2, ease: ease.linear });
  tl.tween(c.frozen, 1, { at: v.on(4, 'frozen'), dur: 0.5, ease: ease.pop });
  tl.tween(c.hashArrow, 1, { at: v.on(4, 'names'), dur: 0.9, ease: ease.draw });
  tl.tween(c.cite, 1, { at: v.on(4, 'citation'), dur: 0.5, ease: ease.enter });
  tl.tween(c.gone, 1, { at: v.on(4, 'relay may'), dur: 1.2, ease: ease.move });

  // line 5 — a living pointer and a snapshot; edit in place and the pointer follows
  tl.tween(c.living, 1, { at: v.on(5, 'living'), dur: 0.5, ease: ease.enter });
  tl.tween(c.flash, 1, { at: v.on(5, 'snapshot'), dur: 0.8, ease: ease.linear });
  tl.tween(c.snapLabel, 1, { at: v.on(5, 'snapshot'), dur: 0.5, ease: ease.enter });
  tl.tween(c.edit3, 1, { at: v.on(5, 'editing'), dur: 1.3, ease: ease.move });
  tl.tween(c.each, 1, { at: v.on(5, 'different link'), dur: 0.5, ease: ease.enter });

  // line 6 — one address, one current version; links that know which they want; a file?
  tl.tween(c.slotPulse, 1, { at: v.at(6), dur: 1.6, ease: ease.linear });
  tl.tween(c.finalLabels, 1, { at: v.on(6, 'links'), dur: 0.6, ease: ease.move });
  tl.tween(c.file, 1, { at: v.on(6, 'a file') - 0.15, dur: 0.7, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces drawn only in this chapter
// ---------------------------------------------------------------------------
function VerTag({ cx, y, ver, sub, opacity = 1, subColor = '#cfd6e2' }: { cx: number; y: number; ver: string; sub?: string; opacity?: number; subColor?: string }) {
  if (opacity <= 0.003) return null;
  const w = 200;
  return (
    <g opacity={opacity}>
      <rect x={cx - w / 2} y={y} width={w} height={sub ? 60 : 36} rx={10} fill="#111a2c" stroke="#e6edf6" strokeOpacity={0.5} strokeWidth={2} />
      <text x={cx} y={y + 26} fontSize={23} fontFamily={UI} fontWeight={800} fill="#f2f5fb" textAnchor="middle">
        {ver}
      </text>
      {sub && (
        <text x={cx} y={y + 52} fontSize={21} fontFamily={MONO} fontWeight={700} fill={subColor} textAnchor="middle">
          {sub}
        </text>
      )}
    </g>
  );
}

function LinkTag({
  x, y, w, h, title, value, valueColor, frame, opacity = 1, lit = 0, extra, extraOp = 0,
}: {
  x: number; y: number; w: number; h: number; title: string; value: string; valueColor: string; frame: string;
  opacity?: number; lit?: number; extra?: { text: string; op: number; color: string }[]; extraOp?: number;
}) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity}>
      <rect x={x + 8} y={y + 12} width={w} height={h} rx={18} fill="#000" opacity={0.35} />
      <path
        d={`M${x + 34} ${y} H${x + w - 18} a18 18 0 0 1 18 18 V${y + h - 18} a18 18 0 0 1 -18 18 H${x + 34} L${x} ${y + h / 2} Z`}
        fill="#141c2d"
        stroke={frame}
        strokeWidth={3}
      />
      <circle cx={x + 30} cy={y + h / 2} r={8} fill="none" stroke={frame} strokeWidth={3} />
      <text x={x + 56} y={y + 42} fontSize={30} fontFamily={UI} fontWeight={800} fill="#f2f5fb">
        {title}
      </text>
      {lit > 0 && <rect x={x + 48} y={y + 56} width={w - 66} height={38} rx={8} fill={valueColor} opacity={0.25 * lit} />}
      <text x={x + 56} y={y + 84} fontSize={value.length > 14 ? 21 : 28} fontFamily={MONO} fontWeight={800} fill={valueColor}>
        {value}
      </text>
      {extra?.map((e, i) =>
        e.op > 0.003 ? (
          <text key={i} x={x + 56} y={y + 124} fontSize={26} fontFamily={UI} fontWeight={800} fill={e.color} opacity={e.op * extraOp}>
            {e.text}
          </text>
        ) : null,
      )}
    </g>
  );
}

function Snowflake({ x, y, r, opacity }: { x: number; y: number; r: number; opacity: number }) {
  if (opacity <= 0.003) return null;
  return (
    <g opacity={opacity} stroke={FROZEN} strokeWidth={4} strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`translate(${x},${y}) rotate(${a})`}>
          <line x1={-r} y1={0} x2={r} y2={0} />
          <line x1={r * 0.6} y1={0} x2={r * 0.85} y2={-r * 0.25} />
          <line x1={r * 0.6} y1={0} x2={r * 0.85} y2={r * 0.25} />
          <line x1={-r * 0.6} y1={0} x2={-r * 0.85} y2={-r * 0.25} />
          <line x1={-r * 0.6} y1={0} x2={-r * 0.85} y2={r * 0.25} />
        </g>
      ))}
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
  const toSlab = smooth(g(c.toSlab));
  const l0Out = g(c.l0Out);

  // plate
  const plate = {
    x: lerp(PLATE_BIG.x, PLATE_SLAB.x, toSlab),
    y: lerp(PLATE_BIG.y, PLATE_SLAB.y, toSlab),
    h: lerp(PLATE_BIG.h, PLATE_SLAB.h, toSlab),
    scale: lerp(PLATE_BIG.scale, PLATE_SLAB.scale, toSlab),
    name: lerp(PLATE_BIG.name, PLATE_SLAB.name, toSlab),
    value: lerp(PLATE_BIG.value, PLATE_SLAB.value, toSlab),
  };
  const segs = plateSegs([g(c.segK), g(c.segA), g(c.segL)], plate.scale);
  const plateW = segs.reduce((a, q) => a + q.w, 0) + 12;
  const labelGlow = bump(g(c.labelGlow)) + bump(g(c.sameLabel)) * 0.8;
  const slotPulse = bump(g(c.slotPulse));

  // pages
  const v1In = smooth(g(c.v1In));
  const swap = smooth(g(c.swap));
  const v1 = {
    x: lerp(lerp(-240, IN_SLOT.x, v1In), GHOST.x, swap),
    y: lerp(IN_SLOT.y, GHOST.y, swap),
  };
  const v2In = g(c.v2In);
  const v2 = {
    x: lerp(V2_START.x, IN_SLOT.x, swap),
    y: IN_SLOT.y,
  };
  const ghost = g(c.ghost);
  const gone = g(c.gone);
  const edit3 = g(c.edit3);
  const pencil = g(c.pencil);
  const typoFix = clamp((pencil - 0.45) * 3);

  // links
  const follow = g(c.follow);
  const land = g(c.land);
  const living = g(c.living);
  const finalLabels = g(c.finalLabels);
  const hashArrow = g(c.hashArrow);
  const flash = g(c.flash);
  const sel = (life * 0.8) % 1;

  // L0 pieces
  const lineOp = g(c.line) * (1 - l0Out);
  const hashOp = g(c.hash);

  const ver2Label = edit3 > 0.55 ? 'version 3' : 'version 2';
  const ver2Sub = edit3 > 0.55 ? 'newest' : `${HASH_V2} · newer`;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* ---------------- L0: ranges, the not-hash ---------------- */}
      {lineOp > 0.003 && (
        <g opacity={lineOp}>
          <line x1={NL.x0} y1={NL.y} x2={lerp(NL.x0, NL.x1, g(c.line))} y2={NL.y} stroke="#c9d1dc" strokeWidth={4} strokeLinecap="round" />
          {[0, 10000, 20000, 30000, 40000].map((n, i) => (
            <g key={n} opacity={clamp(g(c.line) * 5 - i)}>
              <line x1={nx(n)} y1={NL.y - 12} x2={nx(n)} y2={NL.y + 12} stroke="#c9d1dc" strokeWidth={3} />
              <Txt x={nx(n)} y={NL.y + 46} size={24} color="#c9d1dc" weight={600}>{n === 0 ? '0' : `${n / 1000},000`}</Txt>
            </g>
          ))}
          {g(c.range) > 0.003 && (
            <g opacity={g(c.range)}>
              <rect x={nx(30000)} y={NL.y - 22} width={(nx(40000) - nx(30000)) * g(c.range)} height={44} rx={10} fill={AMBER} opacity={0.35} />
              <rect x={nx(30000)} y={NL.y - 22} width={(nx(40000) - nx(30000)) * g(c.range)} height={44} rx={10} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
              <Txt x={(nx(30000) + nx(40000)) / 2 - 20} y={NL.y - 40} size={26} color={AMBER_LIT} weight={800}>addressable: 30000 to 39999</Txt>
            </g>
          )}
          {g(c.dot) > 0.003 && (
            <g opacity={clamp(g(c.dot) * 3)}>
              <circle cx={nx(30023)} cy={lerp(300, NL.y, smooth(g(c.dot)))} r={15} fill={GREEN_LIT} stroke="#fff" strokeWidth={3} />
              <Txt x={nx(30023) - 26} y={lerp(300, NL.y, smooth(g(c.dot))) + 8} size={26} anchor="end" color={GREEN_LIT} weight={800}>article</Txt>
            </g>
          )}
        </g>
      )}
      {hashOp > 0.003 && (
        <g opacity={hashOp * (1 - l0Out)}>
          <Txt x={640} y={318} size={52} mono weight={800} color="#cfd6e2">{HASH_V1}</Txt>
          <Txt x={640} y={368} size={24} color="#9aa6b8" weight={600}>the hash</Txt>
          <Cross x={640} y={300} r={46} opacity={g(c.hashX)} />
        </g>
      )}

      {/* ---------------- the relay slab and its one slot ---------------- */}
      {toSlab > 0.003 && (
        <g opacity={toSlab}>
          <RelaySlab x={SLAB.x} y={SLAB.y + (1 - toSlab) * 60} w={SLAB.w} h={SLAB.h} label="" />
          <rect x={SLOT.x} y={SLOT.y} width={SLOT.w} height={SLOT.h} rx={14} fill="#23272d" stroke="#2c3036" strokeWidth={3} />
          <rect x={SLOT.x} y={SLOT.y} width={SLOT.w} height={14} rx={7} fill="#000" opacity={0.3} />
          {(bump(g(c.slotGlow)) > 0 || slotPulse > 0) && (
            <rect x={SLOT.x - 6} y={SLOT.y - 6} width={SLOT.w + 12} height={SLOT.h + 12} rx={18} fill="none" stroke={AMBER_LIT} strokeWidth={6} opacity={Math.max(bump(g(c.slotGlow)), slotPulse)} />
          )}
          <Txt x={SLAB.x + SLAB.w / 2} y={SLAB.y + SLAB.h - 6 + 0} size={22} color="#1f2226" weight={800} halo={false} opacity={0}>relay</Txt>
        </g>
      )}
      <Txt x={SLAB.x + SLAB.w + 18} y={SLAB.y + SLAB.h - 14} size={26} anchor="start" color="#aeb4bc" weight={800} opacity={toSlab * (1 - g(c.file))}>relay</Txt>

      {/* version 1: in the slot, then pushed out to a ghost, then gone */}
      {v1In > 0.003 && (
        <g>
          <ArticlePage x={v1.x} y={v1.y} s={PS} bare typo={g(c.typo) * (1 - typoFix)} opacity={1 - ghost} />
          <GhostPage x={v1.x} y={v1.y} s={PS} opacity={ghost} fade={gone} />
          <VerTag cx={v1.x + PW / 2} y={v1.y + PH + 8} ver="version 1" sub={g(c.hashes) > 0 ? `${HASH_V1} · earlier` : undefined} opacity={1 - clamp(g(c.addr) * 1.5)} />
        </g>
      )}
      <Pencil x={IN_SLOT.x + 98 + Math.sin(life * 9) * 18 * clamp(pencil * 3)} y={IN_SLOT.y + 128 - bump(pencil) * 20} s={0.9} opacity={bump(pencil) * 1.6 > 1 ? 1 : bump(pencil) * 1.6} />

      {/* version 2 (then 3): appears at the left with the same label, swaps into the slot */}
      {v2In > 0.003 && (
        <g opacity={v2In}>
          <ArticlePage x={v2.x} y={v2.y} s={PS} bare rim={land * (1 - swap * 0) * bump(g(c.land)) + bump(edit3) * 0.8} />
          <VerTag cx={v2.x + PW / 2} y={v2.y + PH + 8} ver={ver2Label} sub={g(c.hashes) > 0 ? ver2Sub : undefined} subColor={GOOD} />
          {/* the same label, shown above version 2 while it waits */}
          {swap < 0.99 && (
            <g opacity={(1 - swap) * clamp(g(c.sameLabel) * 3)}>
              <rect x={v2.x + PW / 2 - 90} y={v2.y - 56} width={180} height={42} rx={10} fill="url(#nips-long-form-plate)" stroke={AMBER_LIT} strokeWidth={2} />
              <text x={v2.x + PW / 2} y={v2.y - 27} fontSize={24} fontFamily={MONO} fontWeight={800} fill="#1d0f02" textAnchor="middle">{LABEL}</text>
              <Txt x={v2.x + PW / 2} y={v2.y - 70} size={24} color={AMBER_LIT} weight={700}>same label</Txt>
            </g>
          )}
        </g>
      )}
      <Pencil x={IN_SLOT.x + 120} y={IN_SLOT.y + 90 - bump(edit3) * 16} s={0.9} opacity={Math.min(1, bump(edit3) * 1.6)} />

      {/* L1: one address, one slot */}
      {g(c.one) > 0.003 && (
        <g opacity={g(c.one)}>
          <Txt x={1020} y={390} size={130} color={AMBER_LIT} weight={900}>1</Txt>
          <Txt x={1020} y={448} size={28} weight={700}>one address</Txt>
          <Txt x={1020} y={484} size={28} weight={700}>= one slot</Txt>
        </g>
      )}

      {/* L2: MUST keep / MAY drop */}
      {g(c.keep) * (1 - g(c.l2Out)) > 0.003 && (
        <g opacity={g(c.keep) * (1 - g(c.l2Out))}>
          <Tick x={SLAB.x + SLAB.w - 22} y={SLAB.y + 104} r={22} opacity={g(c.keep)} />
          <Txt x={640} y={98} size={30} color={GOOD} weight={800}>relay MUST keep the newer</Txt>
        </g>
      )}
      <Txt x={GHOST.x + PW / 2} y={GHOST.y - 22} size={28} color="#c9d1dc" weight={800} opacity={g(c.mayDrop) * (1 - g(c.l2Out))}>
        MAY be dropped
      </Txt>

      {/* ---------------- the address link ---------------- */}
      <LinkTag
        {...ADDR_TAG}
        x={ADDR_TAG.x - (1 - g(c.addr)) * 60}
        opacity={g(c.addr)}
        title="address link"
        value={`30023:${AUTHOR}:${LABEL}`}
        valueColor={AMBER_LIT}
        frame={GREEN_LIT}
        lit={bump(g(c.coord))}
        extra={[
          { text: 'living pointer', op: living * (1 - g(c.each)), color: GREEN_LIT },
          { text: 'moves with edits', op: g(c.each) * (1 - finalLabels), color: GREEN_LIT },
          { text: 'latest', op: finalLabels, color: GREEN_LIT },
        ]}
        extraOp={1}
      />
      {g(c.notHash) > 0.003 && (
        <g opacity={g(c.notHash)}>
          <Txt x={230} y={268} size={34} mono weight={800} color="#9aa6b8">{HASH_V1}</Txt>
          <Cross x={230} y={256} r={26} opacity={g(c.notHash)} width={7} />
          <Txt x={230} y={306} size={24} color="#9aa6b8" weight={600}>not a hash</Txt>
        </g>
      )}
      {/* green arrow from the address link into the slot: follows the slot, pulses when living */}
      <Arrow
        x1={ADDR_TAG.x + ADDR_TAG.w - 20}
        y1={ADDR_TAG.y + ADDR_TAG.h + 4}
        x2={IN_SLOT.x - 10}
        y2={IN_SLOT.y + 120}
        u={follow}
        color={GREEN_LIT}
        width={7}
        bend={-0.18}
        dash={living > 0 ? `${18} ${10}` : undefined}
      />
      {living > 0 && follow > 0.99 && (
        <circle
          cx={lerp(ADDR_TAG.x + ADDR_TAG.w - 20, IN_SLOT.x - 10, sel)}
          cy={lerp(ADDR_TAG.y + ADDR_TAG.h + 4, IN_SLOT.y + 120, sel) + Math.sin(sel * Math.PI) * 20}
          r={9}
          fill={GREEN_LIT}
          opacity={bump(sel)}
        />
      )}
      <Txt x={230} y={400} size={28} color={GREEN_LIT} weight={800} opacity={land * (1 - living)}>lands on the latest</Txt>
      <Txt x={230} y={436} size={28} color={GREEN_LIT} weight={800} opacity={land * (1 - living)}>it can find</Txt>

      {/* ---------------- the hash link ---------------- */}
      <LinkTag
        {...HASH_TAG}
        x={HASH_TAG.x + (1 - g(c.hashTag)) * 60}
        opacity={g(c.hashTag)}
        title="hash link"
        value={HASH_V1}
        valueColor={FROZEN}
        frame={g(c.frozen) > 0.5 ? FROZEN : '#9aa6b8'}
        lit={bump(g(c.hashLit))}
        extra={[
          { text: '“a citation”', op: g(c.cite) * (1 - g(c.snapLabel)), color: '#cfd6e2' },
          { text: 'snapshot', op: g(c.snapLabel) * (1 - g(c.each)), color: FROZEN },
          { text: 'stays on one version', op: g(c.each) * (1 - finalLabels), color: FROZEN },
          { text: 'this exact one', op: finalLabels, color: FROZEN },
        ]}
        extraOp={1}
      />
      {g(c.frozen) > 0.003 && (
        <g opacity={g(c.hashTag)}>
          <rect x={HASH_TAG.x - 8} y={HASH_TAG.y - 8} width={HASH_TAG.w + 16} height={HASH_TAG.h + 16} rx={22} fill="none" stroke={FROZEN} strokeWidth={4} opacity={g(c.frozen)} strokeDasharray="4 6" />
          <Snowflake x={HASH_TAG.x + HASH_TAG.w - 40} y={HASH_TAG.y + 40} r={22 * g(c.frozen)} opacity={g(c.frozen)} />
        </g>
      )}
      {flash > 0.003 && flash < 0.999 && (
        <circle cx={HASH_TAG.x + HASH_TAG.w / 2} cy={HASH_TAG.y + HASH_TAG.h / 2} r={60 + flash * 160} fill="#ffffff" opacity={0.5 * (1 - flash)} />
      )}
      <Arrow
        x1={HASH_TAG.x + 170}
        y1={HASH_TAG.y + HASH_TAG.h + 6}
        x2={GHOST.x + PW / 2}
        y2={GHOST.y - 8}
        u={hashArrow}
        color={FROZEN}
        width={7}
      />
      {gone > 0.003 && (
        <g opacity={gone}>
          <Cross x={GHOST.x + PW / 2} y={GHOST.y + PH / 2 - 10} r={36} />
          <Txt x={GHOST.x + PW / 2} y={GHOST.y + PH / 2 + 70} size={34} color={RED} weight={900}>gone?</Txt>
        </g>
      )}

      {/* ---------------- the plate (drawn last, on top of the slab) ---------------- */}
      <AddressPlate
        x={plate.x}
        y={plate.y}
        h={plate.h}
        segs={segs.map((q, i) => (i === 2 ? { ...q } : q))}
        opacity={g(c.plateIn)}
        nameSize={plate.name}
        valueSize={plate.value}
        glow={Math.max(slotPulse, 0)}
        sheen={toSlab > 0.99 ? ((life / 3.2) % 1.6) : -1}
      />
      {labelGlow > 0.003 && (
        <rect
          x={plate.x + segs[0].w + segs[1].w + 12 - 6}
          y={plate.y - 6}
          width={segs[2].w + 12}
          height={plate.h + 12}
          rx={14}
          fill="none"
          stroke="#fff3c4"
          strokeWidth={5}
          opacity={Math.min(1, labelGlow)}
        />
      )}
      <Badge x={plate.x + plateW / 2} y={plate.y - 22} anchor="middle" opacity={g(c.segA)} />

      {/* L6: a file? */}
      {g(c.file) > 0.003 && (
        <g opacity={g(c.file)} transform={`translate(${(1 - g(c.file)) * 80},0)`}>
          <PhotoFile x={150} y={420} w={84} id={`${P}-file`} />
          <Txt x={300} y={480} size={30} weight={800}>a file?</Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
