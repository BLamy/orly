// Long Form, chapter 4: one note card. A bare link is a dead end; an imeta tag that matches it
// carries the file's fields; the client swaps the link for a blurred placeholder, then the image,
// with alt text alongside. A video note lists one imeta per variant; the player picks by connection,
// drops to a smaller one, and a separate audio track keeps the sound going.
import { interpolateRgb } from 'd3';
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-4.voice.json';
import {
  ArticlePage, Badge, CARD_LIT, CHIP_FILL, CardShell, CastDefs, Chip, GOOD, HILITE, HashGrid, MONO, Sunset, Tick, Txt,
  UI, VIOLET_LIT, X_BITS, X_HEX, bump, clamp, lerp, smooth,
} from './cast';

const voice = voiceTrack(recording);
const P = 'nips-long-form-4';

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
const NOTE_W = 420;
const NOTE_H = 460;
const NOTE_A = { x: 110, y: 76, s: 1 };
const NOTE_B = { x: 380, y: 76, s: 1 };
const NOTE_FIN = { x: 430, y: 112, s: 0.72 };
const PHOTO_FIN = { x: 90, y: 112, s: 0.72 };
const MEDIA = { x: 28, y: 190, w: 364, h: 240 };
const VIDEO = { x: 28, y: 190, w: 364, h: 205 };
const URL = 'https://example.com/sunset.jpg';
const IMETA = { x: 620, y: 70, w: 590, h: 460 };
const irow = (i: number) => IMETA.y + 70 + i * 58;
const CHIP_SMALL = { x: 880, y: 96, w: 220, h: 52 };
const VAR = { x: 870, w: 360, h: 88 };
const varY = (i: number) => 128 + i * 104;
const KBPS_PX = 190 / 3000;
const VARIANTS = [
  { res: '1920x1080', kbps: 3000, label: '3,000 kbps' },
  { res: '1280x720', kbps: 2000, label: '2,000 kbps' },
  { res: 'small', kbps: 0, label: 'an example' },
];

// The picture as a mosaic, sampled from the same scene the vector sunset draws.
const sky = interpolateRgb('#2b3d7a', '#e2725b');
const sky2 = interpolateRgb('#e2725b', '#ffc46b');
const sea = interpolateRgb('#e88a5a', '#1d3a63');
function sceneColor(u: number, v: number): string {
  const dx = (u - 0.55) * (VIDEO.w / VIDEO.h);
  const dy = v - 0.6;
  if (v < 0.62 && Math.hypot(dx, dy) < 0.17) return '#ffe08a';
  if (v < 0.62) {
    if (u < 0.44 && v > 0.5 - 0.1 * Math.abs(Math.sin(u * 9))) return '#2a1f3d';
    return v < 0.35 ? sky(v / 0.35) : sky2((v - 0.35) / 0.27);
  }
  if (Math.abs(u - 0.55) < 0.1 - (v - 0.62) * 0.15 && Math.floor(v * 40) % 2 === 0) return '#ffe8a8';
  return sea((v - 0.62) / 0.38);
}
function mosaic(cell: number) {
  const out: { x: number; y: number; w: number; h: number; c: string }[] = [];
  for (let y = 0; y < VIDEO.h; y += cell) {
    for (let x = 0; x < VIDEO.w; x += cell) {
      const w = Math.min(cell, VIDEO.w - x);
      const h = Math.min(cell, VIDEO.h - y);
      out.push({ x, y, w, h, c: sceneColor((x + w / 2) / VIDEO.w, (y + h / 2) / VIDEO.h) });
    }
  }
  return out;
}
const MOSAIC_720 = mosaic(26);

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const ch = (name: string, init = 0) => tl.channel(name, init);
  const c = {
    life: ch('life'), noteIn: ch('noteIn'), type: ch('type'), bare: ch('bare'), qSize: ch('qSize'), qDesc: ch('qDesc'), qPrev: ch('qPrev'),
    imeta: ch('imeta'), urlRow: ch('urlRow'), join: ch('join'), rM: ch('rM'), rDim: ch('rDim'), rX: ch('rX'), rAlt: ch('rAlt'), rBlur: ch('rBlur'),
    collapse: ch('collapse'), toB: ch('toB'), melt: ch('melt'), frame: ch('frame'), blurIn: ch('blurIn'), sharpen: ch('sharpen'), alt: ch('alt'),
    video: ch('video'), altOut: ch('altOut'), split: ch('split'), v0: ch('v0'), v1: ch('v1'), v2: ch('v2'),
    menu: ch('menu'), pick: ch('pick'), drop: ch('drop'), audio: ch('audio'),
    fin: ch('fin'), photoNote: ch('photoNote'), conv: ch('conv'), labels: ch('labels'), article: ch('article'),
  };
  tl.tween(c.life, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  // line 0 — a link dropped into a note; a dead end: no size, no description, nothing to show
  tl.tween(c.noteIn, 1, { at: 0, dur: 0.7, ease: ease.enter });
  tl.tween(c.type, 1, { at: v.on(0, 'dropping'), dur: 1.3, ease: ease.linear });
  tl.tween(c.bare, 1, { at: v.on(0, 'bare link'), dur: 0.6, ease: ease.enter });
  tl.tween(c.qSize, 1, { at: v.on(0, 'no size') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.qDesc, 1, { at: v.on(0, 'no description') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.qPrev, 1, { at: v.on(0, 'nothing') - 0.1, dur: 0.4, ease: ease.enter });

  // line 1 — the imeta tag: matches the link, carries the file-metadata fields
  tl.tween(c.imeta, 1, { at: v.on(1, 'event') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(c.urlRow, 1, { at: v.on(1, 'media tag'), dur: 0.5, ease: ease.enter });
  tl.tween(c.join, 1, { at: v.on(1, 'matches'), dur: 0.7, ease: ease.draw });
  tl.tween(c.rM, 1, { at: v.on(1, 'media type') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.rDim, 1, { at: v.on(1, 'dimensions') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.rX, 1, { at: v.on(1, 'a hash') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.rAlt, 1, { at: v.on(1, 'alt') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(c.rBlur, 1, { at: v.on(1, 'tiny') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2 — the client swaps the link for a preview: blur first, then the image; alt rides along
  tl.tween(c.collapse, 1, { at: v.at(2) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(c.toB, 1, { at: v.at(2) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(c.melt, 1, { at: v.on(2, 'swaps'), dur: 0.8, ease: ease.move });
  tl.tween(c.frame, 1, { at: v.on(2, 'swaps') + 0.3, dur: 0.8, ease: ease.move });
  tl.tween(c.blurIn, 1, { at: v.on(2, 'blurred') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(c.sharpen, 1, { at: v.on(2, 'then the image'), dur: 1.0, ease: ease.move });
  tl.tween(c.alt, 1, { at: v.on(2, 'alt text'), dur: 0.6, ease: ease.enter });

  // line 3 — a video: several imeta, one for each resolution
  tl.tween(c.altOut, 1, { at: v.at(3), dur: 0.5, ease: ease.move });
  tl.tween(c.video, 1, { at: v.on(3, 'video'), dur: 1.0, ease: ease.move });
  tl.tween(c.split, 1, { at: v.on(3, 'several') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(c.v0, 1, { at: v.on(3, 'full size') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.v1, 1, { at: v.on(3, 'medium') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(c.v2, 1, { at: v.on(3, 'small') - 0.1, dur: 0.5, ease: ease.enter });

  // line 4 — the player reads the menu, picks one that fits, drops to a smaller one; audio keeps going
  tl.tween(c.menu, 1, { at: v.on(4, 'reads'), dur: 1.6, ease: ease.move });
  tl.tween(c.pick, 1, { at: v.on(4, 'picks'), dur: 0.6, ease: ease.move });
  tl.tween(c.drop, 1, { at: v.on(4, 'drop'), dur: 0.9, ease: ease.move });
  tl.tween(c.audio, 1, { at: v.on(4, 'separate') - 0.1, dur: 0.6, ease: ease.enter });

  // line 5 — one convention: a photo inline and a video at any size; then a sentence lifted out
  tl.tween(c.fin, 1, { at: v.at(5) - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(c.photoNote, 1, { at: v.at(5) + 0.2, dur: 1.0, ease: ease.enter });
  tl.tween(c.conv, 1, { at: v.on(5, 'convention') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(c.labels, 1, { at: v.on(5, 'photo'), dur: 0.6, ease: ease.enter });
  tl.tween(c.article, 1, { at: v.on(5, 'lift') - 0.1, dur: 0.9, ease: ease.enter });
  return { tl, cam, c };
}
const scene = buildScene();

// ---------------------------------------------------------------------------
// Pieces drawn only in this chapter
// ---------------------------------------------------------------------------
function Spinner({ x, y, r, angle, op }: { x: number; y: number; r: number; angle: number; op: number }) {
  if (op <= 0.003) return null;
  return (
    <g opacity={op} transform={`translate(${x},${y}) rotate(${angle})`}>
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={0} y1={-r * 0.5} x2={0} y2={-r} stroke="#c9d1dc" strokeWidth={5} strokeLinecap="round" opacity={(i + 1) / 8} transform={`rotate(${i * 45})`} />
      ))}
    </g>
  );
}

function Speaker({ x, y, s, op, wave }: { x: number; y: number; s: number; op: number; wave: number }) {
  if (op <= 0.003) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={op}>
      <path d="M-14 -8 H-4 L8 -18 V18 L-4 8 H-14 Z" fill="#e6edf6" />
      {[0, 1].map((i) => (
        <path key={i} d={`M${14 + i * 9} -${10 + i * 6} a ${14 + i * 8} ${14 + i * 8} 0 0 1 0 ${20 + i * 12}`} fill="none" stroke="#e6edf6" strokeWidth={3.5} strokeLinecap="round" opacity={0.4 + 0.6 * bump((wave + i * 0.3) % 1)} />
      ))}
    </g>
  );
}

function Hand({ x, y, op }: { x: number; y: number; op: number }) {
  if (op <= 0.003) return null;
  // a pointing finger, tip at (x, y), pointing left
  return (
    <g transform={`translate(${x},${y})`} opacity={op}>
      <path d="M0 0 L30 -10 H62 a10 10 0 0 1 0 20 H58 a9 9 0 0 1 0 18 H40 a9 9 0 0 1 -6 0 L30 10 Z" fill="#f3d7b0" stroke="#3b2a14" strokeWidth={2.5} strokeLinejoin="round" transform="scale(-1,1)" />
    </g>
  );
}

interface NoteState {
  link: number; // how much of the link is typed
  bare: number;
  q: [number, number, number];
  answered: [number, number, number];
  melt: number;
  frame: number;
  blur: number;
  sharp: number;
  video: number;
  coarse: number;
  meter: number;
  life: number;
  photoOnly?: boolean;
}

function Note({ x, y, s, op, st }: { x: number; y: number; s: number; op: number; st: NoteState }) {
  if (op <= 0.003) return null;
  const typed = URL.slice(0, Math.round(URL.length * st.link));
  const mediaH = lerp(MEDIA.h, VIDEO.h, st.video);
  const mediaY = lerp(MEDIA.y, MEDIA.y - 40, Math.max(st.frame, st.video));
  const linkOp = 1 - st.melt;
  const qOp = 1 - st.frame;
  const id = `${P}-media-${st.photoOnly ? 'p' : 'v'}`;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={op}>
      <rect x={10} y={14} width={NOTE_W} height={NOTE_H} rx={28} fill="#000" opacity={0.35} />
      <rect width={NOTE_W} height={NOTE_H} rx={28} fill="#141c2d" stroke="#d6dde8" strokeWidth={3} />
      <rect x={3} y={3} width={NOTE_W - 6} height={5} rx={2.5} fill="#fff" opacity={0.08} />
      <circle cx={50} cy={46} r={22} fill="#5b6576" />
      <rect x={84} y={36} width={150} height={18} rx={9} fill="#5b6576" />
      <rect x={28} y={88} width={340} height={15} rx={7.5} fill="#3d4757" />
      <rect x={28} y={116} width={250} height={15} rx={7.5} fill="#3d4757" />
      {/* the bare link */}
      {linkOp > 0.003 && (
        <g opacity={linkOp} transform={`translate(0,${st.melt * 26})`}>
          <text x={28} y={168} fontSize={22} fontFamily={UI} fontWeight={600} fill="#6cb6ff">
            {typed}
          </text>
          <line x1={28} y1={175} x2={28 + 340 * st.link} y2={175} stroke="#6cb6ff" strokeWidth={2.5} />
        </g>
      )}
      {/* the dead end: questions and a spinner */}
      {qOp > 0.003 && st.bare > 0.003 && (
        <g opacity={qOp * st.bare}>
          <rect x={MEDIA.x} y={MEDIA.y + 10} width={MEDIA.w} height={MEDIA.h - 10} rx={14} fill="#0f1524" stroke="#5b6576" strokeWidth={2.5} strokeDasharray="10 8" />
          {(['size?', 'description?', 'preview?'] as const).map((t, i) => {
            const done = st.answered[i];
            return st.q[i] > 0.003 ? (
              <g key={t} opacity={st.q[i]}>
                <text x={MEDIA.x + 26} y={MEDIA.y + 62 + i * 52} fontSize={28} fontFamily={UI} fontWeight={700} fill={done > 0.5 ? GOOD : '#aab3c2'}>
                  {t}
                </text>
                <Tick x={MEDIA.x + MEDIA.w - 40} y={MEDIA.y + 52 + i * 52} r={14} width={6} opacity={done} />
              </g>
            ) : null;
          })}
          <Spinner x={MEDIA.x + MEDIA.w - 50} y={MEDIA.y + 200} r={20} angle={st.life * 240} op={st.q[2] * (1 - st.answered[2])} />
        </g>
      )}
      {/* the preview: blur, then sharp; later a video frame */}
      {st.frame > 0.003 && (
        <g opacity={st.frame}>
          <g transform={`translate(${MEDIA.x},${mediaY})`}>
            {st.blur > 0.003 && <Sunset x={0} y={0} w={MEDIA.w} h={mediaH} id={id} blur={1 - st.sharp} opacity={st.blur * (1 - st.coarse)} />}
            {st.coarse > 0.003 && (
              <g opacity={st.coarse}>
                {MOSAIC_720.map((m, i) => (
                  <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={m.c} />
                ))}
              </g>
            )}
            {st.blur <= 0.003 && <rect width={MEDIA.w} height={mediaH} rx={14} fill="#0f1524" stroke="#5b6576" strokeWidth={2.5} />}
            {st.video > 0.003 && (
              <g opacity={st.video}>
                <circle cx={MEDIA.w / 2} cy={mediaH / 2} r={34} fill="#000" opacity={0.45} />
                <path d={`M${MEDIA.w / 2 - 11} ${mediaH / 2 - 17} L${MEDIA.w / 2 + 19} ${mediaH / 2} L${MEDIA.w / 2 - 11} ${mediaH / 2 + 17} Z`} fill="#fff" />
                <rect x={0} y={mediaH - 8} width={MEDIA.w} height={8} fill="#000" opacity={0.4} />
                <rect x={0} y={mediaH - 8} width={MEDIA.w * ((st.life * 0.03) % 1)} height={8} fill="#e5534b" />
              </g>
            )}
          </g>
        </g>
      )}
      {/* connection meter */}
      {st.meter > 0.003 && st.video > 0.5 && (
        <g transform={`translate(${MEDIA.x},${mediaY + mediaH + 26})`}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 16} y={24 - (i + 1) * 6} width={11} height={(i + 1) * 6} rx={2} fill={st.meter * 4 > i + 0.5 ? GOOD : '#3d4757'} />
          ))}
          <text x={78} y={24} fontSize={24} fontFamily={UI} fontWeight={700} fill="#cfd6e2">
            connection
          </text>
        </g>
      )}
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
  const toB = smooth(g(c.toB));
  const fin = smooth(g(c.fin));
  const note = {
    x: lerp(lerp(NOTE_A.x, NOTE_B.x, toB), NOTE_FIN.x, fin),
    y: lerp(NOTE_A.y, NOTE_FIN.y, fin),
    s: lerp(1, NOTE_FIN.s, fin),
  };
  const pick = g(c.pick);
  const drop = g(c.drop);
  const st: NoteState = {
    link: g(c.type),
    bare: g(c.bare),
    q: [g(c.qSize), g(c.qDesc), g(c.qPrev)],
    answered: [g(c.rDim), g(c.rAlt), g(c.rBlur)],
    melt: g(c.melt),
    frame: g(c.frame),
    blur: g(c.blurIn),
    sharp: g(c.sharpen),
    video: smooth(g(c.video)),
    coarse: drop * (1 - fin),
    meter: pick > 0 && fin < 0.5 ? lerp(1, 0.35, drop) : 0,
    life,
  };
  const photoSt: NoteState = { ...st, video: 0, coarse: 0, meter: 0, photoOnly: true };

  // imeta card → collapses into a small chip → splits into three variant cards
  const imeta = g(c.imeta);
  const collapse = smooth(g(c.collapse));
  const split = smooth(g(c.split));
  const imOp = Math.min(1, imeta * 2);

  const rows: { k: string; v: string; op: number; kw: number; h?: number }[] = [
    { k: 'url', v: URL, op: g(c.urlRow), kw: 66 },
    { k: 'm', v: 'image/jpeg', op: g(c.rM), kw: 52 },
    { k: 'dim', v: '3024x4032', op: g(c.rDim), kw: 66 },
    { k: 'x', v: `${X_HEX.slice(0, 8)}…`, op: g(c.rX), kw: 52 },
    { k: 'alt', v: '', op: g(c.rAlt), kw: 66, h: 84 },
    { k: 'blurhash', v: 'a tiny blur', op: g(c.rBlur), kw: 132 },
  ];
  const rowYs = [0, 1, 2, 3, 4, 5].map((i) => irow(i) + (i > 4 ? 30 : 0));

  const menu = g(c.menu);
  const audio = g(c.audio);
  const selected = pick > 0.5 ? (drop > 0.5 ? 1 : 0) : -1;
  const handY = menu > 0 && menu < 1 ? lerp(varY(0), varY(2), Math.sin(menu * Math.PI)) : lerp(varY(0), varY(1), smooth(drop));
  const finOut = fin;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs />

      {/* the photo note, at the end */}
      <Note x={PHOTO_FIN.x - (1 - g(c.photoNote)) * 60} y={PHOTO_FIN.y} s={PHOTO_FIN.s} op={g(c.photoNote)} st={photoSt} />

      {/* the main note */}
      <Note x={note.x} y={note.y} s={note.s} op={g(c.noteIn)} st={st} />
      <Badge x={note.x + NOTE_W * note.s - 10} y={note.y - 14} anchor="end" opacity={g(c.noteIn) * (1 - finOut)} />

      {/* the line joining the link to the url row */}
      {g(c.join) * (1 - collapse) > 0.003 && (
        <path
          d={`M${NOTE_A.x + 376} ${NOTE_A.y + 162} C ${NOTE_A.x + 470} ${NOTE_A.y + 162}, ${IMETA.x - 60} ${rowYs[0] + 26}, ${IMETA.x + 14} ${rowYs[0] + 26}`}
          fill="none"
          stroke="#6cb6ff"
          strokeWidth={4}
          strokeDasharray={`${600 * g(c.join)} 600`}
          opacity={1 - collapse}
        />
      )}

      {/* the imeta card, full */}
      {imOp * (1 - collapse) > 0.003 && (
        <g opacity={imOp * (1 - collapse)} transform={`translate(${(1 - imeta) * 200 + collapse * 200},${0})`}>
          <CardShell x={IMETA.x} y={IMETA.y} w={IMETA.w} h={IMETA.h + 30} label="" />
          <text x={IMETA.x + 26} y={IMETA.y + 46} fontSize={34} fontFamily={MONO} fontWeight={800} fill={CARD_LIT}>
            imeta
            <tspan dx={16} fontSize={24} fontFamily={UI} fontWeight={600} fill="#cfd6e2">inline metadata</tspan>
          </text>
          {rows.map((r, i) => (
            <Chip
              key={r.k}
              x={IMETA.x + 20}
              y={rowYs[i]}
              w={IMETA.w - 40}
              h={r.h ?? 50}
              k={r.k}
              v={r.v}
              kw={r.kw}
              vSize={i === 0 ? 21 : i === 3 ? 22 : 24}
              mono={i === 3}
              kColor={i === 3 ? VIOLET_LIT : CARD_LIT}
              opacity={r.op}
              glow={bump(r.op) * 0}
            />
          ))}
          {/* alt: two lines of the NIP-92 example sentence */}
          {g(c.rAlt) > 0.003 && (
            <text x={IMETA.x + 20 + 66 + 14} y={rowYs[4] + 34} fontSize={22} fontFamily={UI} fontWeight={600} fill="#f2f5fb" opacity={g(c.rAlt)}>
              A scenic photo overlooking
              <tspan x={IMETA.x + 20 + 66 + 14} dy={30}>the coast of Costa Rica</tspan>
            </text>
          )}
          {/* the hash as a mini grid, the blurhash as a tiny blur */}
          <HashGrid x={IMETA.x + IMETA.w - 110} y={rowYs[3] + 4} pitch={2.6} bits={X_BITS} opacity={g(c.rX)} frame={false} />
          {g(c.rBlur) > 0.003 && <Sunset x={IMETA.x + IMETA.w - 128} y={rowYs[5] + 6} w={80} h={38} id={`${P}-bh`} blur={1} opacity={g(c.rBlur)} />}
        </g>
      )}

      {/* the small imeta chip (after collapse), then three variant cards */}
      {collapse > 0.003 && split < 0.999 && fin < 0.5 && (
        <g opacity={collapse * (1 - split)}>
          <rect x={CHIP_SMALL.x} y={CHIP_SMALL.y} width={CHIP_SMALL.w} height={CHIP_SMALL.h} rx={12} fill={CHIP_FILL} stroke={CARD_LIT} strokeWidth={2.5} />
          <text x={CHIP_SMALL.x + CHIP_SMALL.w / 2} y={CHIP_SMALL.y + 36} fontSize={30} fontFamily={MONO} fontWeight={800} fill={CARD_LIT} textAnchor="middle">
            imeta
          </text>
        </g>
      )}
      {/* alt text bubble */}
      {g(c.alt) * (1 - g(c.altOut)) > 0.003 && (
        <g opacity={g(c.alt) * (1 - g(c.altOut))}>
          <Speaker x={900} y={272} s={1.3} op={1} wave={life * 0.8} />
          <Txt x={940} y={282} size={26} anchor="start" weight={800}>alt text for screen readers</Txt>
          <rect x={870} y={310} width={360} height={96} rx={16} fill="#1b2538" stroke="#cfd6e2" strokeWidth={2} />
          <path d="M870 350 L846 362 L870 372 Z" fill="#1b2538" stroke="#cfd6e2" strokeWidth={2} />
          <text x={892} y={350} fontSize={24} fontFamily={UI} fontWeight={600} fill="#f2f5fb">
            A scenic photo overlooking
            <tspan x={892} dy={32}>the coast of Costa Rica</tspan>
          </text>
        </g>
      )}
      {/* blur first / then the image */}
      <Txt x={note.x + NOTE_W / 2} y={note.y + 430} size={28} color="#cfd6e2" weight={800} opacity={g(c.blurIn) * (1 - g(c.sharpen)) * (1 - g(c.altOut))}>blur first</Txt>
      <Txt x={note.x + NOTE_W / 2} y={note.y + 430} size={28} color="#cfd6e2" weight={800} opacity={g(c.sharpen) * (1 - g(c.altOut))}>then the image</Txt>

      {/* variants */}
      {split > 0.003 && (
        <g opacity={1 - finOut}>
          {VARIANTS.map((vr, i) => {
            const u = smooth(clamp(split * 1.4 - i * 0.2));
            const y = lerp(CHIP_SMALL.y, varY(i), u);
            const filled = i === 0 ? g(c.v0) : i === 1 ? g(c.v1) : g(c.v2);
            const on = selected === i;
            return (
              <g key={i} opacity={u}>
                {on && <rect x={VAR.x - 7} y={y - 7} width={VAR.w + 14} height={VAR.h + 14} rx={18} fill="none" stroke={GOOD} strokeWidth={5} />}
                <rect x={VAR.x} y={y} width={VAR.w} height={VAR.h} rx={14} fill={CHIP_FILL} stroke={CARD_LIT} strokeWidth={2.5} strokeDasharray={i === 2 ? '9 7' : undefined} />
                <text x={VAR.x + 18} y={y + 36} fontSize={22} fontFamily={MONO} fontWeight={800} fill={CARD_LIT}>
                  imeta
                  <tspan dx={14} fontSize={28} fontFamily={UI} fill="#f2f5fb" opacity={filled}>{vr.res}</tspan>
                </text>
                {vr.kbps > 0 ? (
                  <g opacity={filled}>
                    <rect x={VAR.x + 18} y={y + 52} width={vr.kbps * KBPS_PX * filled} height={18} rx={6} fill={CARD_LIT} />
                    <text x={VAR.x + 30 + vr.kbps * KBPS_PX} y={y + 69} fontSize={22} fontFamily={UI} fontWeight={700} fill="#cfd6e2">
                      {vr.label}
                    </text>
                  </g>
                ) : (
                  <text x={VAR.x + 18} y={y + 72} fontSize={22} fontFamily={UI} fontWeight={700} fill="#cfd6e2" opacity={filled}>
                    {vr.label}
                  </text>
                )}
              </g>
            );
          })}
          {/* audio track */}
          {audio > 0.003 && (
            <g opacity={audio}>
              <rect x={VAR.x} y={varY(3) + 8} width={VAR.w} height={VAR.h} rx={14} fill="#10261d" stroke={GOOD} strokeWidth={2.5} />
              <Speaker x={VAR.x + 34} y={varY(3) + 52} s={1} op={1} wave={life * 1.2} />
              <text x={VAR.x + 70} y={varY(3) + 44} fontSize={26} fontFamily={UI} fontWeight={800} fill="#f2f5fb">
                audio
                <tspan dx={10} fontSize={22} fontWeight={600} fill="#cfe6cf">keeps playing</tspan>
              </text>
              <rect x={VAR.x + 70} y={varY(3) + 58} width={320 * KBPS_PX} height={18} rx={6} fill={GOOD} />
              <text x={VAR.x + 82 + 320 * KBPS_PX} y={varY(3) + 75} fontSize={22} fontFamily={UI} fontWeight={700} fill="#cfe6cf">
                320 kbps
              </text>
            </g>
          )}
          <Hand x={VAR.x - 6} y={handY + VAR.h / 2} op={menu > 0 ? 1 - finOut : 0} />
          <Txt x={VAR.x + VAR.w / 2} y={100} size={26} color="#cfd6e2" weight={800} opacity={g(c.v0) * (1 - pick)}>same clip, three sizes</Txt>
          <Txt x={VAR.x + VAR.w / 2} y={100} size={26} color={GOOD} weight={800} opacity={pick * (1 - drop)}>pick by connection</Txt>
          <Txt x={VAR.x + VAR.w / 2} y={100} size={26} color={GOOD} weight={800} opacity={drop}>drop to a smaller one</Txt>
        </g>
      )}

      {/* final: one tag name under both notes; a sentence lifted from an article */}
      {g(c.labels) > 0.003 && (
        <g opacity={g(c.labels)}>
          <Txt x={PHOTO_FIN.x + (NOTE_W * PHOTO_FIN.s) / 2} y={PHOTO_FIN.y - 20} size={28} weight={800}>photo: one imeta</Txt>
          <Txt x={NOTE_FIN.x + (NOTE_W * NOTE_FIN.s) / 2} y={NOTE_FIN.y - 20} size={28} weight={800}>video: several imeta</Txt>
        </g>
      )}
      {g(c.conv) > 0.003 && (
        <g opacity={clamp(g(c.conv) * 3)}>
          <path d={`M${PHOTO_FIN.x + 10} ${PHOTO_FIN.y + NOTE_H * PHOTO_FIN.s + 18} v14 H${NOTE_FIN.x + NOTE_W * NOTE_FIN.s - 10} v-14`} fill="none" stroke={CARD_LIT} strokeWidth={4} />
          <rect x={PHOTO_FIN.x + 286 - 80 + 105} y={PHOTO_FIN.y + NOTE_H * PHOTO_FIN.s + 38} width={160} height={54} rx={12} fill={CHIP_FILL} stroke={CARD_LIT} strokeWidth={3 + 3 * bump(g(c.conv))} />
          <text x={PHOTO_FIN.x + 286 + 105} y={PHOTO_FIN.y + NOTE_H * PHOTO_FIN.s + 76} fontSize={32} fontFamily={MONO} fontWeight={800} fill={CARD_LIT} textAnchor="middle">
            imeta
          </text>
        </g>
      )}
      {g(c.article) > 0.003 && (
        <g opacity={g(c.article)} transform={`translate(${(1 - smooth(g(c.article))) * 160},0)`}>
          <ArticlePage x={900} y={150} s={0.6} bare />
          <rect x={900 + 24 * 0.6 - 6} y={150 + (214 + 2 * 34) * 0.6 - 6} width={312 * 0.6 + 12} height={17 * 0.6 + 12} rx={6} fill={HILITE} opacity={0.75} />
          <Txt x={900 + 108} y={130} size={28} weight={800}>one sentence?</Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
