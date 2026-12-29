// Buzz, chapter 3: four scattered tools collapse into one channel; one thread fills with signed events, tied by one tag.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AvatarDefs,
  CRIMSON,
  CRIMSON_HI,
  CRIMSON_LIT,
  CardDefs,
  ChannelColumn,
  Check,
  DIM,
  ExampleTag,
  GOOD,
  LATER,
  Label,
  Motes,
  SOFT,
  Seal,
  TONES,
  bump,
  clamp01,
  lerp,
  mix,
  moteTable,
  mono,
  smooth,
  stag,
  ui,
} from './cast';
import type { Who } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const P = 'buzz-3';

// ── layout ─────────────────────────────────────────────────────────────────
const COL_X = 360;
const COL_W = 560;
const COL_Y = 58;
const HEAD_H = 58;
const CARD_X = 378;
const CARD_W = 524;
const CARD_H = 56;
const CARD_Y0 = 134;
const STEP = 70;
const cardY = (i: number) => CARD_Y0 + i * STEP;
const RIGHT_X = 1090;

type Ev = { who: Who; tool: string; kind: string; text: string; brief: string };
const THREAD: Ev[] = [
  { who: 'maya', tool: 'chat', kind: 'chat message', text: '“the token refresh races on cold start”', brief: 'bug report' },
  { who: 'goose', tool: 'pull request', kind: 'patch', text: 'patch 4a2f · +18 −6 in auth/session', brief: 'patch 4a2f' },
  { who: 'ci', tool: 'build & test', kind: 'build & test', text: 'build ✓  tests ✓  lint ✓', brief: 'checks ✓' },
  { who: 'sam', tool: 'review', kind: 'review', text: '“LGTM — nice catch on the cold path”', brief: 'LGTM' },
  { who: 'maya', tool: '', kind: 'merge', text: 'merge decision · recorded', brief: 'merge call' },
];
const SEARCH_HITS = [0, 1, 3, 4];

// the four tools, scattered round the stage, each holding one lonely scrap
const BOX_W = 270;
const BOX_H = 128;
const BOXES = [
  { x: 64, y: 96, rot: -3 },
  { x: 946, y: 110, rot: 2.5 },
  { x: 74, y: 330, rot: 2 },
  { x: 936, y: 340, rot: -2.5 },
];

const MOTES = moteTable(mulberry32(31), 30);

// ── timing ─────────────────────────────────────────────────────────────────
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);
  const frag = tl.channel('frag', 0);
  const four = tl.channel('four', 0);
  const fourB = tl.channel('fourB', 0);
  const branch = tl.channel('branch', 0);
  const become = tl.channel('become', 0);
  const fly = tl.channel('fly', 0);
  const seals = tl.channel('seals', 0);
  const signedLbl = tl.channel('signedLbl', 0);
  const fill = tl.channel('fill', 0);
  const exTag = tl.channel('exTag', 0);
  const sweep = tl.channel('sweep', 0);
  const chip = tl.channel('chip', 0);
  const tags = tl.channel('tags', 0);
  const thread = tl.channel('thread', 0);
  const tagLbl1 = tl.channel('tagLbl1', 0);
  const tagLbl2 = tl.channel('tagLbl2', 0);
  const record = tl.channel('record', 0);
  const rr1 = tl.channel('rr1', 0);
  const rr2 = tl.channel('rr2', 0);
  const pair = tl.channel('pair', 0);
  const search = tl.channel('search', 0);
  const typed = tl.channel('typed', 0);
  const match = tl.channel('match', 0);
  const six = tl.channel('six', 0);
  const status = tl.channel('status', 0);
  const ghosts = tl.channel('ghosts', 0);
  const one = tl.channel('one', 0);
  const glow = tl.channel('glow', 0);
  const brief = tl.channel('brief', 0);
  const hLetter = tl.channel('hLetter', 1);

  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: four tools, four fragments
  const change = tl.channel('change', 0);
  tl.tween(change, 1, { at: 0, dur: 0.5, ease: ease.enter });
  tl.tween(change, 0, { at: voice.on(0, 'Four tools') - 0.2, dur: 0.4, ease: ease.move });
  const toolsAt = [voice.on(0, 'thread in chat'), voice.on(0, 'pull request'), voice.on(0, 'A run'), voice.on(0, 'A review')];
  toolsAt.forEach((t, i) => tl.tween(frag, i + 1, { at: t - 0.1, dur: 0.6, ease: ease.enter }));
  tl.tween(four, 1, { at: voice.on(0, 'Four tools') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(fourB, 1, { at: voice.on(0, 'four fragments') - 0.1, dur: 0.5, ease: ease.enter });

  // line 1: the branch becomes a channel; everything becomes a signed event
  tl.tween(four, 0, { at: voice.on(1, 'feature') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(fourB, 0, { at: voice.on(1, 'feature') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(branch, 1, { at: voice.on(1, 'feature branch') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(become, 1, { at: voice.on(1, 'becomes') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(fly, 1, { at: voice.on(1, 'everything') - 0.1, dur: 2.2, ease: ease.linear });
  tl.tween(seals, 1, { at: voice.on(1, 'signed event') - 0.15, dur: 0.9, ease: ease.linear });
  tl.tween(signedLbl, 1, { at: voice.on(1, 'everything#2') - 0.1, dur: 0.5, ease: ease.enter });

  // line 2: one thread fills, in order
  tl.tween(signedLbl, 0, { at: voice.on(2, 'thread fill') + 0.4, dur: 0.5, ease: ease.move });
  const fillAt = [voice.on(2, 'conversation'), voice.on(2, 'patch'), voice.on(2, 'build'), voice.on(2, 'review'), voice.on(2, 'merge')];
  fillAt.forEach((t, i) => tl.tween(fill, i + 1, { at: t - 0.1, dur: 0.6, ease: ease.move }));
  tl.tween(exTag, 1, { at: fillAt[0] - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(sweep, 1, { at: voice.on(2, 'arriving') - 0.1, dur: 1.6, ease: ease.linear });

  // line 3: one tag ties them together
  tl.tween(brief, 1, { at: voice.at(3) + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(chip, 1, { at: voice.on(3, 'single tag') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tagLbl1, 1, { at: voice.on(3, 'single tag') + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(tags, 1, { at: voice.on(3, 'Every one') - 0.1, dur: 2.4, ease: ease.linear });
  tl.tween(tagLbl2, 1, { at: voice.on(3, 'h tag') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(thread, 1, { at: voice.on(3, 'files') - 0.1, dur: 1.2, ease: ease.draw });
  tl.tween(cam, { x: 680, y: 330, k: 1.06 }, { at: voice.at(3), dur: 2.0, ease: ease.move });
  tl.tween(glow, 1, { at: voice.on(3, 'one shared tag') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(glow, 0, { at: voice.end(3) + 0.2, dur: 0.6, ease: ease.move });

  // line 4: a permanent record, one search
  const l4 = voice.at(4);
  tl.tween(cam, CAMERA_HOME, { at: l4, dur: 1.6, ease: ease.move });
  tl.tween(tagLbl1, 0, { at: l4, dur: 0.5, ease: ease.move });
  tl.tween(tagLbl2, 0, { at: l4, dur: 0.5, ease: ease.move });
    tl.tween(chip, 0, { at: l4, dur: 0.6, ease: ease.move });
  
  tl.tween(hLetter, 0, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(thread, 0, { at: l4, dur: 0.6, ease: ease.move });
  tl.tween(record, 1, { at: voice.on(4, 'permanent') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(rr1, 1, { at: voice.on(4, 'reasoning') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rr2, 1, { at: voice.on(4, 'result') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pair, 1, { at: voice.on(4, 'side by side') - 0.1, dur: 0.8, ease: ease.draw });
  tl.tween(search, 1, { at: voice.on(4, 'searchable') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(typed, 1, { at: voice.on(4, 'searchable') + 0.2, dur: 1.0, ease: ease.linear });
  tl.tween(six, 1, { at: voice.on(4, 'searchable') + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(match, 1, { at: voice.on(4, 'One record') - 0.1, dur: 1.2, ease: ease.linear });

  // line 5: what works today; one context, not four
  const l5 = voice.at(5);
  tl.tween(search, 0, { at: l5 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(six, 0, { at: l5 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rr1, 0, { at: l5 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(rr2, 0, { at: l5 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(pair, 0, { at: l5 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(match, 0, { at: l5 - 0.3, dur: 0.6, ease: ease.move });
  const st = [voice.on(5, 'Threads'), voice.on(5, 'review'), voice.on(5, 'workflows'), voice.on(5, 'git hosting'), voice.on(5, 'forge')];
  st.forEach((t, i) => tl.tween(status, i + 1, { at: t - 0.1, dur: 0.5, ease: ease.enter }));
  tl.tween(ghosts, 1, { at: voice.on(5, 'one context') - 0.6, dur: 1.8, ease: ease.linear });
  tl.tween(one, 1, { at: voice.on(5, 'one context') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, life, frag, four, fourB, branch, become, fly, seals, signedLbl, fill, exTag, sweep, chip, tags, thread,
    tagLbl1, tagLbl2, record, rr1, rr2, pair, search, typed, match, six, status, ghosts, one, glow, change, brief, hLetter,
  };
}
const scene = buildScene();

// ── drawing ────────────────────────────────────────────────────────────────
function Scrap({ x, y, w, h, who }: { x: number; y: number; w: number; h: number; who: Who }) {
  const c = TONES[who].c;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={`url(#${P}-card)`} stroke={mix(c, '#1b2130', 0.55)} strokeWidth={1.5} />
      <rect x={x} y={y} width={7} height={h} rx={3} fill={c} />
      <rect x={x + 18} y={y + h * 0.3} width={w * 0.55} height={h * 0.13} rx={3} fill="#8090aa" opacity={0.5} />
      <rect x={x + 18} y={y + h * 0.58} width={w * 0.35} height={h * 0.13} rx={3} fill="#8090aa" opacity={0.35} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const t = s.get(S.life);
  const frag = s.get(S.frag);
  const become = smooth(s.get(S.become));
  const branch = s.get(S.branch);
  const fly = s.get(S.fly);
  const seals = s.get(S.seals);
  const fill = s.get(S.fill);
  const sweep = s.get(S.sweep);
  const chip = smooth(s.get(S.chip));
  const tags = s.get(S.tags);
  const thread = s.get(S.thread);
  const record = s.get(S.record);
  const match = s.get(S.match);
  const status = s.get(S.status);
  const ghosts = s.get(S.ghosts);
  const glow = s.get(S.glow);
  const typed = s.get(S.typed);

  const landed = [0, 1, 2, 3].reduce((a, i) => a + smooth(stag(fly, i, 4, 1.2)), 0);
  const nCards = Math.min(landed, 4) + clamp01(fill - 4);
  const colHeight = become * (HEAD_H + (nCards > 0 ? 18 * Math.min(1, nCards) + nCards * STEP : 0));
  const colLit = become;

  // channel header grows out of the branch label
  const hx = lerp(470, COL_X, become);
  const hw = lerp(340, COL_W, become);

  return (
    <Camera {...s.get(S.cam)}>
      <defs>
        <AvatarDefs p={P} />
        <CardDefs p={P} />
        <linearGradient id={`${P}-box`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2132" />
          <stop offset="1" stopColor="#10141f" />
        </linearGradient>
      </defs>
      <Motes table={MOTES} t={t} />

      {/* the channel column */}
      {become > 0.004 && (
        <g>
          <ChannelColumn x={COL_X} y={COL_Y} w={COL_W} h={Math.max(HEAD_H, colHeight)} name="fix-auth-refresh" lit={colLit} opacity={1} />
          {record > 0.01 && (
            <rect
              x={COL_X - 4}
              y={COL_Y - 4}
              width={COL_W + 8}
              height={colHeight + 8}
              rx={21}
              fill="none"
              stroke={CRIMSON_HI}
              strokeWidth={3}
              opacity={0.55 * record}
            />
          )}
          {glow > 0.01 && <rect x={COL_X - 14} y={COL_Y - 14} width={COL_W + 28} height={colHeight + 28} rx={28} fill={CRIMSON} opacity={0.12 * glow} />}
        </g>
      )}
      {/* the branch label, before it becomes the header */}
      {branch > 0.004 && become < 0.999 && (
        <g opacity={branch * (1 - become)}>
          <rect x={hx} y={COL_Y} width={hw} height={HEAD_H} rx={14} fill="#161c2a" stroke="#6b7a95" strokeWidth={2} />
          <BranchGlyph x={hx + 34} y={COL_Y + HEAD_H / 2} />
          <text x={hx + 62} y={COL_Y + HEAD_H / 2 + 10} fontFamily={mono} fontSize={28} fill={SOFT}>
            fix/auth-refresh
          </text>
        </g>
      )}
      <ExampleTag x={640} y={COL_Y + HEAD_H + 34} text="an example name" opacity={branch * (1 - clamp01(fly * 3))} />

      {/* line 0: the four tools, and the scraps that fly into the column */}
      {THREAD.slice(0, 4).map((ev, i) => {
        const b = BOXES[i];
        const pre = clamp01(frag - i);
        const f = smooth(stag(fly, i, 4, 1.2));
        const driftX = Math.sin(t * 0.4 + i * 1.7) * 6 * (1 - f);
        const driftY = Math.cos(t * 0.33 + i) * 5 * (1 - f);
        const boxOp = clamp01(pre * 2) * (1 - smooth(f * 2.5));
        // scrap: inside the box, then a full card in the column
        const sx0 = b.x + 24;
        const sy0 = b.y + 64;
        const sx = lerp(sx0 + driftX, CARD_X, f);
        const sy = lerp(sy0 + driftY, cardY(i), f);
        const sw = lerp(BOX_W - 48, CARD_W, f);
        const sh = lerp(44, CARD_H, f);
        const content = clamp01(fill - i);
        const T = TONES[ev.who];
        const lit = i === 0 || i === 1 || i === 3 ? match : 0;
        const pulse = bump(clamp01(tags * 5.2 - i)) + bump(clamp01(sweep * 6 - i)) + glow * 0.5;
        const tagIn = smooth(clamp01(tags * 5.2 - i));
        if (pre <= 0.004) return null;
        return (
          <g key={i}>
            {boxOp > 0.004 && (
              <g opacity={boxOp} transform={`translate(${driftX},${driftY}) rotate(${b.rot * (1 - f)},${b.x + BOX_W / 2},${b.y + BOX_H / 2})`}>
                <rect x={b.x} y={b.y + 6} width={BOX_W} height={BOX_H} rx={14} fill="#000" opacity={0.35} />
                <rect x={b.x} y={b.y} width={BOX_W} height={BOX_H} rx={14} fill={`url(#${P}-box)`} stroke="#3a4560" strokeWidth={2} />
                <path d={`M${b.x} ${b.y + 46}H${b.x + BOX_W}`} stroke="#3a4560" strokeWidth={1.5} />
                {[0, 1, 2].map((d) => (
                  <circle key={d} cx={b.x + 20 + d * 16} cy={b.y + 23} r={4.5} fill="#4b5675" />
                ))}
                <text x={b.x + 76} y={b.y + 33} fontFamily={ui} fontSize={28} fontWeight={700} fill={SOFT}>
                  {ev.tool}
                </text>
              </g>
            )}
            {/* the scrap / card */}
            <g opacity={clamp01(pre * 2)}>
              {(pulse > 0.01 || lit > 0.01) && (
                <rect x={sx - 6} y={sy - 6} width={sw + 12} height={sh + 12} rx={13} fill={lit > 0.01 ? LATER : T.c} opacity={lit > 0.01 ? 0.3 * lit : 0.22 * Math.min(1, pulse)} />
              )}
              {f < 0.999 ? (
                <Scrap x={sx} y={sy} w={sw} h={sh} who={ev.who} />
              ) : (
                <CardBody x={sx} y={sy} ev={ev} content={content} seal={stag(seals, i, 4, 1)} brief={s.get(S.brief)} />
              )}
              {f >= 0.999 && tagIn > 0.01 && <HTab x={CARD_X + CARD_W} y={sy + CARD_H / 2} u={tagIn} letter={s.get(S.hLetter)} />}
            </g>
          </g>
        );
      })}

      {/* the merge card arrives last */}
      {fill > 4.001 && (
        <g opacity={smooth((fill - 4) * 2)} transform={`translate(0,${(1 - smooth(fill - 4)) * 40})`}>
          {(() => {
            const i = 4;
            const pulse = bump(clamp01(tags * 5.2 - i)) + bump(clamp01(sweep * 6 - i)) + glow * 0.5;
            const tagIn = smooth(clamp01(tags * 5.2 - i));
            return (
              <g>
                {(pulse > 0.01 || match > 0.01) && (
                  <rect x={CARD_X - 6} y={cardY(4) - 6} width={CARD_W + 12} height={CARD_H + 12} rx={13} fill={match > 0.01 ? LATER : TONES.maya.c} opacity={match > 0.01 ? 0.3 * match : 0.22 * Math.min(1, pulse)} />
                )}
                <CardBody x={CARD_X} y={cardY(4)} ev={THREAD[4]} content={1} seal={1} brief={s.get(S.brief)} />
                {tagIn > 0.01 && <HTab x={CARD_X + CARD_W} y={cardY(4) + CARD_H / 2} u={tagIn} letter={s.get(S.hLetter)} />}
              </g>
            );
          })()}
        </g>
      )}

      {/* authors' names, left of the column */}
      {THREAD.map((ev, i) => {
        const u = clamp01(fill - i);
        if (u <= 0.004) return null;
        return <Label key={i} x={COL_X - 18} y={cardY(i) + CARD_H / 2 + 10} text={TONES[ev.who].name} size={28} color={TONES[ev.who].c} weight={700} anchor="end" opacity={smooth(u * 1.5)} />;
      })}

      {/* line 0: one change, touching every tool */}
      {s.get(S.change) > 0.004 && (
        <g opacity={s.get(S.change)}>
          {BOXES.map((b, i) => {
            const u = clamp01(frag - i);
            if (u <= 0.01) return null;
            const bx = b.x + BOX_W / 2;
            const by = b.y + BOX_H / 2;
            const x2 = lerp(640, bx > 640 ? b.x : b.x + BOX_W, u);
            const y2 = lerp(290, by, u);
            return <line key={i} x1={640} y1={290} x2={x2} y2={y2} stroke="#8fa3c7" strokeWidth={2.5} strokeDasharray="3 8" strokeLinecap="round" opacity={0.8} />;
          })}
          <circle cx={640} cy={290} r={92 + Math.sin(t * 2) * 4} fill={SOFT} opacity={0.06} />
          <rect x={530} y={254} width={220} height={72} rx={14} fill={`url(#${P}-card)`} stroke="#8fa3c7" strokeWidth={2} />
          <text x={640} y={302} textAnchor="middle" fontFamily={ui} fontSize={34} fontWeight={700} fill={SOFT}>
            a change
          </text>
        </g>
      )}

      {/* line 0: the big 4 */}
      {s.get(S.four) > 0.004 && (
        <g opacity={clamp01(s.get(S.four) * 1.5)}>
          <text x={640} y={318} textAnchor="middle" fontFamily={ui} fontSize={150} fontWeight={800} fill={SOFT} transform={`translate(640,270) scale(${lerp(0.7, 1, s.get(S.four))}) translate(-640,-270)`}>
            4
          </text>
          <text x={640} y={372} textAnchor="middle" fontFamily={ui} fontSize={34} fontWeight={600} fill={DIM}>
            <tspan>tools</tspan>
            <tspan opacity={s.get(S.fourB)}>, fragments</tspan>
          </text>
        </g>
      )}

      {/* line 1 words */}
      <Label x={RIGHT_X} y={250} text="everything is" size={30} color={SOFT} opacity={s.get(S.signedLbl)} />
      <Label x={RIGHT_X} y={290} text="a signed event" size={30} color={SOFT} opacity={s.get(S.signedLbl)} />
      <ExampleTag x={COL_X + COL_W / 2} y={colHeight + COL_Y + 34} text="an example thread, made-up names" opacity={s.get(S.exTag)} />

      {/* line 3: the tag chip, its copies, and the thread that files them */}
      {(chip > 0.004 || thread > 0.004) && (
        <g>
          {thread > 0.01 && (
            <path
              d={`M${CARD_X + CARD_W + 36} ${COL_Y + HEAD_H / 2 + 26} V${lerp(COL_Y + 70, cardY(4) + CARD_H / 2, thread)}`}
              stroke={CRIMSON_HI}
              strokeWidth={3}
              opacity={0.9 * (1 - s.get(S.search) * 0)}
            />
          )}
          <g opacity={clamp01(chip * 2)} transform={`translate(${lerp(-150, 0, s.get(S.thread) > 0 || s.get(S.tags) > 0 ? 1 : chip)},0)`}>
            <rect x={940} y={COL_Y + 6} width={296} height={48} rx={10} fill="#2a0f18" stroke={CRIMSON_LIT} strokeWidth={2} />
            <text x={956} y={COL_Y + 38} fontFamily={mono} fontSize={22} fill="#ffe4ea">
              <tspan fill={CRIMSON_HI} fontWeight={800}>h</tspan> = #fix-auth-refresh
            </text>
          </g>
        </g>
      )}

      {/* line 4: reasoning and result, a search across the record */}
      <Label x={RIGHT_X - 70} y={cardY(0) + CARD_H / 2 + 10} text="reasoning" size={28} color={TONES.maya.c} anchor="start" opacity={s.get(S.rr1)} />
      <Label x={RIGHT_X - 70} y={cardY(4) + CARD_H / 2 + 10} text="result" size={28} color={TONES.maya.c} anchor="start" opacity={s.get(S.rr2)} />
      {s.get(S.pair) > 0.01 && (
        <path
          d={`M${RIGHT_X - 84} ${cardY(0) + CARD_H / 2} H${RIGHT_X - 110} V${cardY(4) + CARD_H / 2} H${RIGHT_X - 84}`}
          fill="none"
          stroke={TONES.maya.c}
          strokeWidth={3}
          strokeDasharray={600}
          strokeDashoffset={600 * (1 - s.get(S.pair))}
          strokeLinejoin="round"
        />
      )}
      {s.get(S.search) > 0.004 && (
        <g opacity={s.get(S.search)}>
          <rect x={1000} y={262} width={230} height={50} rx={25} fill="#141a28" stroke="#8fa3c7" strokeWidth={2} />
          <circle cx={1028} cy={285} r={10} fill="none" stroke={SOFT} strokeWidth={3} />
          <line x1={1035} y1={292} x2={1043} y2={300} stroke={SOFT} strokeWidth={3} strokeLinecap="round" />
          <text x={1054} y={296} fontFamily={ui} fontSize={24} fill={SOFT}>
            {'auth refresh'.slice(0, Math.round(12 * typed))}
          </text>
          {SEARCH_HITS.map((i) => {
            const u = stag(match, SEARCH_HITS.indexOf(i), 4, 1);
            if (u <= 0.01) return null;
            const y = cardY(i) + CARD_H / 2;
            return <path key={i} d={`M1000 287 C960 287 ${960} ${y} ${CARD_X + CARD_W + 10} ${y}`} fill="none" stroke={LATER} strokeWidth={2.5} strokeDasharray="5 6" opacity={u * 0.9} />;
          })}
        </g>
      )}
      <Label x={1115} y={346} text="six months later" size={24} color={DIM} weight={500} italic opacity={s.get(S.six)} />

      {/* line 5: works today; one context, not four */}
      {status > 0.004 &&
        ['threads', 'review', 'workflows', 'git hosting', 'forge UI'].map((w, i) => {
          const u = clamp01(status - i);
          if (u <= 0.004) return null;
          const y = 120 + i * 52;
          const early = i === 4;
          return (
            <g key={w} opacity={smooth(u * 1.4)} transform={`translate(${(1 - smooth(u)) * 24},0)`}>
              {early ? (
                <circle cx={972} cy={y - 9} r={11} fill="none" stroke={LATER} strokeWidth={3} strokeDasharray="4 4" />
              ) : (
                <Check x={972} y={y - 8} s={22} u={u} color={GOOD} />
              )}
              <text x={998} y={y} fontFamily={ui} fontSize={28} fontWeight={600} fill={early ? LATER : SOFT}>
                {w}
                {early && <tspan fontWeight={500}> · early</tspan>}
              </text>
            </g>
          );
        })}
      {ghosts > 0.004 && ghosts < 0.999 &&
        BOXES.map((b, i) => {
          const u = smooth(stag(ghosts, i, 4, 2));
          const op = u < 0.15 ? u / 0.15 : 1 - smooth((u - 0.7) / 0.3);
          const x = lerp(b.x + BOX_W / 2, 640, u);
          const y = lerp(b.y + BOX_H / 2, 300, u);
          const w = lerp(140, 10, u);
          return <rect key={i} x={x - w / 2} y={y - w * 0.33} width={w} height={w * 0.66} rx={Math.min(10, w / 3)} fill="none" stroke="#8fa3c7" strokeWidth={2} opacity={op * 0.9} />;
        })}
      {s.get(S.one) > 0.004 && (
        <g opacity={s.get(S.one)}>
          <rect x={COL_X - 12} y={COL_Y - 12} width={COL_W + 24} height={colHeight + 24} rx={28} fill="none" stroke={CRIMSON_HI} strokeWidth={2} opacity={0.6} />
          <text x={RIGHT_X} y={460} textAnchor="middle" fontFamily={ui} fontSize={32} fontWeight={800} fill={SOFT} stroke="#05070c" strokeWidth={5} strokeOpacity={0.8} paintOrder="stroke">
            <tspan fontSize={84} fill={CRIMSON_HI}>1</tspan>
            <tspan fontSize={32} dx={10}>context, not 4</tspan>
          </text>
        </g>
      )}
    </Camera>
  );
}

function CardBody({ x, y, ev, content, seal, brief = 0 }: { x: number; y: number; ev: Ev; content: number; seal: number; brief?: number }) {
  const T = TONES[ev.who];
  const c = smooth(content);
  return (
    <g>
      <rect x={x} y={y + 4} width={CARD_W} height={CARD_H} rx={10} fill="#000" opacity={0.35} />
      <rect x={x} y={y} width={CARD_W} height={CARD_H} rx={10} fill={`url(#${P}-card)`} stroke={mix(T.c, '#1b2130', 0.5)} strokeWidth={1.5} />
      <rect x={x} y={y} width={9} height={CARD_H} rx={4} fill={T.c} />
      {c < 0.999 && (
        <text x={x + 26} y={y + CARD_H / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={600} fill={DIM} opacity={1 - c}>
          {ev.kind}
        </text>
      )}
      {c > 0.001 && brief < 0.999 && (
        <text x={x + 26} y={y + CARD_H / 2 + 8} fontFamily={ui} fontSize={22} fontWeight={500} fill={SOFT} opacity={c * (1 - smooth(brief * 2))}>
          {ev.text}
        </text>
      )}
      {brief > 0.001 && (
        <text x={x + 26} y={y + CARD_H / 2 + 9} fontFamily={ui} fontSize={26} fontWeight={700} fill={SOFT} opacity={smooth(brief * 2 - 1)}>
          {ev.brief}
        </text>
      )}
      <Seal x={x + CARD_W - 30} y={y + CARD_H / 2} r={16} color={T.c} deep={T.deep} press={seal} />
    </g>
  );
}

/** the h tag stamped onto a card's edge */
function HTab({ x, y, u, letter }: { x: number; y: number; u: number; letter: number }) {
  const k = lerp(1.8, 1, u);
  return (
    <g opacity={clamp01(u * 2)} transform={`translate(${x + 18},${y}) scale(${k})`}>
      <path d="M-14 -16 H12 L22 0 L12 16 H-14 Z" fill={CRIMSON} stroke={CRIMSON_HI} strokeWidth={1.5} />
      {letter > 0.004 && (
        <text x={2} y={8} textAnchor="middle" fontFamily={mono} fontSize={22} fontWeight={800} fill="#fff1f4" opacity={letter}>
          h
        </text>
      )}
    </g>
  );
}

function BranchGlyph({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#9fb0c8" strokeWidth={3} fill="none">
      <circle cx={x - 8} cy={y + 12} r={5} />
      <circle cx={x - 8} cy={y - 12} r={5} />
      <circle cx={x + 10} cy={y - 6} r={5} />
      <path d={`M${x - 8} ${y - 7} V${y + 7} M${x + 10} ${y - 1} Q${x + 10} ${y + 8} ${x - 6} ${y + 9}`} />
    </g>
  );
}

export const vizScene = () => scene;
