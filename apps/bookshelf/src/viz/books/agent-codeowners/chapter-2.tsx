// Agent CODEOWNERS, chapter 2: three agent references split into harness and agent; each harness turns an adapter
// gear, each agent becomes its own native file, and all three pour into one shared review contract.
import { Camera, CAMERA_HOME, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  CH,
  CastDefs,
  Chip,
  Code,
  CodeBlock,
  Cross,
  DIM,
  Example,
  GREEN,
  GREY,
  Gear,
  Halo,
  INK,
  RED,
  T,
  TEAL,
  TEAL_HI,
  Tick,
  Wire,
  clamp,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'agent-codeowners-2';

// Harnesses are violet throughout the book; agents are teal.
const VIOLET = '#b69cff';
const VIOLET_DEEP = '#2a2150';

// ───────────── data (from the plan) ─────────────
const REFS = [
  { harness: '@claude', agent: '/db-review', dir: '.claude/agents', ext: '.md', format: 'Markdown + YAML' },
  { harness: '@codex', agent: '/package-json-review', dir: '.codex/agents', ext: '.toml', format: 'TOML' },
  { harness: '@opencode', agent: '/foobar-review', dir: '.opencode/agents', ext: '.md', format: 'Markdown' },
];

// ───────────── layout ─────────────
const ROW_Y = [200, 300, 400];
const FOURTH_Y = 492;
const SL = 500; // where the slashes line up while the references are whole
const REF_FS = 44;
const GEAR_X = 90;
const HNAME_X = 122;
const CARD_X = 280;
const CARD_W = 940;
const CARD_W_COMPACT = 550;
const CARD_H = 80;
const EXP = { x: 280, y: 160, w: 940, h: 342 };
const SLOT = { x: 920, y: 160, w: 300, h: 262 };
const SLOT_BIG = { x: 866, y: 116, w: 354, h: 392 };
const HEAD_Y = 106;
const SUB_Y = 141;

type Rect = { x: number; y: number; w: number; h: number };
const lerpRect = (a: Rect, b: Rect, u: number): Rect => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const turn = tl.channel('turn', 0);
  const refIn = tl.channel('refIn', 0); // 0..3 references shown
  const solo = tl.channel('solo', 1); // the first reference, alone and large
  const heads = tl.channel('heads', 0);
  const hl = tl.channel('hl', -1); // which reference is being named
  const recog = tl.channel('recog', 0);
  const other = tl.channel('other', 0);
  const otherTag = tl.channel('otherTag', 0);
  const door = tl.channel('door', 0);
  const toGear = tl.channel('toGear', 0);
  const toCard = tl.channel('toCard', 0);
  const repo = tl.channel('repo', 0);
  const formats = tl.channel('formats', 0);
  const exp = [0, 1, 2].map((i) => tl.channel(`exp${i}`, 0));
  const yaml = tl.channel('yaml', 0);
  const native0 = tl.channel('native0', 0);
  const instr = tl.channel('instr', 0);
  const lock = tl.channel('lock', 0);
  const native1 = tl.channel('native1', 0);
  const fname = tl.channel('fname', 0);
  const denyEdit = tl.channel('denyEdit', 0);
  const denyShell = tl.channel('denyShell', 0);
  const compact = tl.channel('compact', 0);
  const universal = tl.channel('universal', 0);
  const veto = tl.channel('veto', 0);
  const stays = tl.channel('stays', 0);
  const slot = tl.channel('slot', 0);
  const contract = tl.channel('contract', 0);
  const pub = tl.channel('pub', 0);
  const blind = tl.channel('blind', 0);
  const big = tl.channel('big', 0);
  const steps = tl.channel('steps', 0);
  const sev = tl.channel('sev', 0);
  const concl = tl.channel('concl', 0);
  const surge = tl.channel('surge', 0);
  const outGlow = tl.channel('outGlow', 0);
  const finalHead = tl.channel('finalHead', 0);
  const finalShape = tl.channel('finalShape', 0);
  const headsGone = tl.channel('headsGone', 0);

  tl.tween(turn, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // 0 — references, split into harness and agent.
  tl.tween(refIn, 1, { at: 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(heads, 1, { at: voice.on(0, 'a harness') - 0.1, dur: 1.1, ease: ease.move });
  tl.set(hl, 0, voice.on(0, 'Claude') - 0.1);
  tl.tween(solo, 0, { at: voice.on(0, 'Codex') - 0.5, dur: 0.9, ease: ease.move });
  tl.tween(refIn, 2, { at: voice.on(0, 'Codex') - 0.1, dur: 0.6, ease: ease.enter });
  tl.set(hl, 1, voice.on(0, 'Codex') - 0.1);
  tl.tween(refIn, 3, { at: voice.on(0, 'Open Code') - 0.1, dur: 0.6, ease: ease.enter });
  tl.set(hl, 2, voice.on(0, 'Open Code') - 0.1);
  tl.set(hl, -1, voice.end(0) + 0.2);

  // 1 — three recognised harnesses; anything else is just a name.
  tl.tween(recog, 1, { at: voice.on(1, 'three harness') - 0.1, dur: 1.0, ease: ease.linear });
  tl.tween(other, 1, { at: voice.on(1, 'anything else') - 0.15, dur: 0.9, ease: ease.move });
  tl.tween(otherTag, 1, { at: voice.on(1, 'ordinary') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(door, 1, { at: voice.on(1, 'never as a command') - 0.1, dur: 0.7, ease: ease.draw });

  // 2 — harness → adapter gear; agent → a file already in the repo, in its own format.
  const t2 = voice.at(2);
  tl.tween(other, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(otherTag, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(door, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(recog, 0, { at: t2, dur: 0.5, ease: ease.move });
  tl.tween(toGear, 1, { at: voice.on(2, 'harness segment') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(toCard, 1, { at: voice.on(2, 'agent segment') - 0.1, dur: 1.2, ease: ease.move });
  tl.tween(repo, 1, { at: voice.on(2, 'already') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(formats, 1, { at: voice.on(2, 'written') - 0.1, dur: 1.2, ease: ease.linear });

  // 3 — the Claude file opens.
  tl.tween(exp[0], 1, { at: voice.at(3) - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(yaml, 1, { at: voice.on(3, 'structured header') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(native0, 1, { at: voice.on(3, 'natively') - 0.1, dur: 0.5, ease: ease.pop });

  // 4 — the Codex file opens.
  tl.tween(exp[0], 0, { at: voice.at(4) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(exp[1], 1, { at: voice.at(4) + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(instr, 1, { at: voice.on(4, 'instructions') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(lock, 1, { at: voice.on(4, 'not to edit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(native1, 1, { at: voice.on(4, 'Codex supports') - 0.1, dur: 0.5, ease: ease.pop });

  // 5 — the OpenCode file opens.
  tl.tween(exp[1], 0, { at: voice.at(5) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(exp[2], 1, { at: voice.at(5) + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(fname, 1, { at: voice.on(5, 'filename') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(denyEdit, 1, { at: voice.on(5, 'edit') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(denyShell, 1, { at: voice.on(5, 'shell') - 0.1, dur: 0.5, ease: ease.enter });

  // 6 — no universal format: each stays as it is.
  const t6 = voice.at(6);
  tl.tween(exp[2], 0, { at: t6 - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(compact, 1, { at: t6 + 0.1, dur: 1.0, ease: ease.move });
  tl.tween(universal, 1, { at: voice.on(6, 'translated') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(veto, 1, { at: voice.on(6, 'universal format') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(stays, 1, { at: voice.on(6, 'stays') - 0.1, dur: 0.6, ease: ease.enter });

  // 7 — every adapter normalises into one shared contract.
  const t7 = voice.at(7);
  tl.tween(universal, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(veto, 0, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(headsGone, 1, { at: t7, dur: 0.5, ease: ease.move });
  tl.tween(slot, 1, { at: voice.on(7, 'normalizes') - 0.2, dur: 1.2, ease: ease.move });
  tl.tween(contract, 1, { at: voice.on(7, 'one shared') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(pub, 1, { at: voice.on(7, 'code publishing') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(blind, 1, { at: voice.on(7, 'never') - 0.1, dur: 0.5, ease: ease.enter });

  // 8 — one interface: resolve, review, findings.
  const t8 = voice.at(8);
  tl.tween(pub, 0, { at: t8 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(blind, 0, { at: t8 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(big, 1, { at: t8, dur: 1.0, ease: ease.move });
  tl.tween(steps, 1, { at: voice.on(8, 'resolve') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(steps, 2, { at: voice.on(8, 'run the review') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(steps, 3, { at: voice.on(8, 'return findings') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(sev, 1, { at: voice.on(8, 'severity') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(concl, 1, { at: voice.on(8, 'conclusion') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(surge, 1, { at: voice.on(8, 'three formats in') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(outGlow, 1, { at: voice.on(8, 'one shape out') - 0.1, dur: 0.5, ease: ease.enter });

  // 9 — three native files, one shared shape.
  tl.tween(finalHead, 1, { at: voice.on(9, 'three harnesses') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(finalShape, 1, { at: voice.on(9, 'one shared') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, cam, turn, refIn, solo, heads, hl, recog, other, otherTag, door, toGear, toCard, repo, formats, exp, yaml, native0,
    instr, lock, native1, fname, denyEdit, denyShell, compact, universal, veto, stays, slot, contract, pub, blind, big,
    steps, sev, concl, surge, outGlow, finalHead, finalShape, headsGone,
  };
}
const scene = buildScene();

/** A rubber stamp: a rotated outlined word. */
function Stamp({ x, y, text, color, u, size = 24, anchor = 'end' }: { x: number; y: number; text: string; color: string; u: number; size?: number; anchor?: 'end' | 'middle' }) {
  if (u <= 0.01) return null;
  const w = text.length * size * 0.5 + 34;
  const cx = anchor === 'end' ? x - w / 2 : x;
  return (
    <g opacity={clamp(u * 2)} transform={`translate(${cx}, ${y}) rotate(-3) scale(${1.25 - 0.25 * Math.min(1, u)})`}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.9} rx={10} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={3} />
      <T x={0} y={1} size={size} anchor="middle" weight={750} color={color}>
        {text}
      </T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const turn = s.get(scene.turn) * voice.duration;
  const refIn = s.get(scene.refIn);
  const solo = smooth(s.get(scene.solo));
  const soloFs = lerp(REF_FS, 64, solo);
  const soloSl = lerp(SL, 640 - (17 * 64 * CH) / 2 + 7 * 64 * CH, solo);
  const heads = smooth(s.get(scene.heads));
  const hl = s.get(scene.hl);
  const recog = s.get(scene.recog);
  const other = s.get(scene.other);
  const otherTag = s.get(scene.otherTag);
  const door = s.get(scene.door);
  const toGear = smooth(s.get(scene.toGear));
  const toCard = smooth(s.get(scene.toCard));
  const repo = s.get(scene.repo);
  const formats = s.get(scene.formats);
  const exp = scene.exp.map((c) => smooth(s.get(c)));
  const yaml = s.get(scene.yaml);
  const native0 = s.get(scene.native0);
  const instr = s.get(scene.instr);
  const lock = s.get(scene.lock);
  const native1 = s.get(scene.native1);
  const fname = s.get(scene.fname);
  const denyEdit = s.get(scene.denyEdit);
  const denyShell = s.get(scene.denyShell);
  const compact = smooth(s.get(scene.compact));
  const universal = s.get(scene.universal);
  const veto = s.get(scene.veto);
  const stays = s.get(scene.stays);
  const slot = s.get(scene.slot);
  const contract = s.get(scene.contract);
  const pub = s.get(scene.pub);
  const blind = s.get(scene.blind);
  const big = smooth(s.get(scene.big));
  const steps = s.get(scene.steps);
  const sev = s.get(scene.sev);
  const concl = s.get(scene.concl);
  const surge = s.get(scene.surge);
  const outGlow = s.get(scene.outGlow);
  const finalHead = s.get(scene.finalHead);
  const finalShape = s.get(scene.finalShape);
  const headsGone = s.get(scene.headsGone);

  const anyExp = Math.max(...exp);
  const cardsShown = toCard;
  const slotR = lerpRect(SLOT, SLOT_BIG, big);
  const slotO = clamp(slot * 1.5);
  const breathe = Math.sin(turn * 1.4);

  // ── headers: they travel from the slash to the columns they name ──
  const hHeadX = lerp(soloSl - 20, 60, toGear);
  const aHeadX = lerp(soloSl + 20, CARD_X, toCard);
  const headY = lerp(HEAD_Y, 196, solo);
  const subY = headY + SUB_Y - HEAD_Y;
  const hSubA = 1 - toGear;
  const aSubA = 1 - toCard;
  const aHeadO = heads * (1 - stays);

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs id={ID} />

      {/* ───────── column heads ───────── */}
      <g opacity={heads * (1 - headsGone)}>
        <T x={hHeadX} y={headY} size={32} weight={750} color={VIOLET} anchor={toGear > 0.5 ? 'start' : 'end'}>
          harness
        </T>
        <T x={hHeadX} y={subY} size={23} color={DIM} anchor="end" o={hSubA}>
          the tool that runs it
        </T>
        <T x={hHeadX} y={subY} size={23} color={DIM} anchor="start" o={toGear}>
          picks the adapter
        </T>
      </g>
      <g opacity={aHeadO}>
        <T x={aHeadX} y={headY} size={32} weight={750} color={TEAL_HI}>
          agent
        </T>
        <T x={aHeadX} y={subY} size={23} color={DIM} o={aSubA}>
          which one to run
        </T>
        <T x={aHeadX} y={subY} size={23} color={DIM} o={toCard}>
          names a file
        </T>
      </g>
      {repo > 0.01 && aHeadO > 0.01 && (
        <g opacity={aHeadO}>
          <Chip x={CARD_X + 150} y={SUB_Y} text="already in the repo" color={TEAL_HI} fill="#0f3a38" size={21} o={clamp(repo * 2)} />
        </g>
      )}
      <T x={CARD_X} y={HEAD_Y} size={32} weight={750} color={GREEN} o={stays * (1 - headsGone)}>
        stays as it is
      </T>
      <T x={CARD_X} y={SUB_Y} size={23} color={DIM} o={stays * (1 - headsGone)}>
        three native formats
      </T>
      <T x={CARD_X} y={HEAD_Y} size={32} weight={750} color={INK} o={finalHead}>
        three native files
      </T>

      {/* ───────── recognised: a bracket over the three harnesses ───────── */}
      {recog > 0.01 && (
        <g opacity={clamp(recog * 3)}>
          <path d={`M172,${ROW_Y[0] - 22} H162 V${ROW_Y[2] + 22} H172`} fill="none" stroke={GREEN} strokeWidth={3.5} />
          <T x={148} y={ROW_Y[1] - 18} size={28} weight={800} color={GREEN} anchor="end">
            only 3
          </T>
          <T x={148} y={ROW_Y[1] + 18} size={22} color={GREEN} anchor="end">
            recognized
          </T>
        </g>
      )}

      {/* ───────── the universal card that is never made ───────── */}
      {universal > 0.01 && (
        <g opacity={clamp(universal * 1.6)}>
          {[0, 1, 2].map((i) => (
            <Wire key={i} a={[CARD_X + CARD_W_COMPACT + 12, ROW_Y[i]]} b={[930, 300 + (i - 1) * 40]} u={universal} color={GREY} w={3} dash="9 8" />
          ))}
          <rect x={930} y={210} width={270} height={180} rx={16} fill="#161b25" stroke={GREY} strokeWidth={2.5} strokeDasharray="10 8" />
          {veto > 0.01 && <Cross x={1065} y={300} s={150} color={RED} u={veto} w={10} o={0.8} />}
          <rect x={968} y={262} width={194} height={76} rx={10} fill="#161b25" opacity={0.85} />
          <T x={1065} y={282} size={28} weight={700} anchor="middle" color={GREY}>
            universal
          </T>
          <T x={1065} y={318} size={28} weight={700} anchor="middle" color={GREY}>
            format
          </T>
          <T x={1065} y={186} size={22} anchor="middle" color={DIM} o={clamp(universal * 2 - 1)}>
            translate
          </T>
          <T x={1065} y={436} size={30} weight={800} anchor="middle" color={RED} o={veto}>
            no universal format
          </T>
        </g>
      )}

      {/* ───────── the shared contract slot ───────── */}
      {slotO > 0.01 && (
        <g opacity={slotO}>
          {[0, 1, 2].map((i) => {
            const a: [number, number] = [CARD_X + CARD_W_COMPACT + 4, ROW_Y[i]];
            const b: [number, number] = [slotR.x - 4, lerp(ROW_Y[i], slotR.y + slotR.h * (0.3 + i * 0.2), big)];
            const dashOff = -turn * 60;
            const sw = 4 + 3 * Math.sin(clamp(surge * 1.2 - i * 0.1) * Math.PI);
            return (
              <g key={i}>
                <Wire a={a} b={b} u={slot} color={TEAL} w={sw} o={0.85} />
                {slot > 0.99 && <path d={`M${a[0]},${a[1]} L${b[0]},${b[1]}`} stroke={TEAL_HI} strokeWidth={3} strokeDasharray="4 22" strokeDashoffset={dashOff} strokeLinecap="round" opacity={0.9} />}
              </g>
            );
          })}
          <Halo id={ID} tone="teal" x={slotR.x + slotR.w / 2} y={slotR.y + slotR.h / 2} rx={slotR.w * 0.9} ry={slotR.h * 0.75} o={0.6 + 0.25 * breathe + 0.4 * outGlow} />
          <rect x={slotR.x} y={slotR.y} width={slotR.w} height={slotR.h} rx={22} fill={`url(#${ID}-teal)`} stroke={TEAL} strokeWidth={3 + 2 * outGlow} />
          {/* three streams blending into one inside the slot */}
          {big < 0.5 &&
            [0, 1, 2].map((i) => {
              const y0 = lerp(ROW_Y[i], slotR.y + slotR.h * (0.3 + i * 0.2), big);
              return <path key={i} d={`M${slotR.x + 4},${y0} C${slotR.x + 120},${y0} ${slotR.x + 120},${slotR.y + slotR.h * 0.62} ${slotR.x + slotR.w - 30},${slotR.y + slotR.h * 0.62}`} fill="none" stroke={TEAL_HI} strokeWidth={4} opacity={0.5 * (1 - big * 2)} />;
            })}
          <T x={slotR.x + slotR.w / 2} y={slotR.y + 36} size={26} weight={750} anchor="middle" color={TEAL_HI} o={contract * (1 - finalShape)}>
            one shared contract
          </T>
          <T x={slotR.x + slotR.w / 2} y={slotR.y + 36} size={28} weight={800} anchor="middle" color={TEAL_HI} o={finalShape}>
            one shared shape
          </T>
          {big < 0.5 && contract > 0.01 && (
            <circle cx={slotR.x + slotR.w - 30} cy={slotR.y + slotR.h * 0.62} r={10 + 3 * breathe} fill={TEAL_HI} opacity={contract * (1 - big * 2)} />
          )}
        </g>
      )}

      {/* the code that publishes results */}
      {pub > 0.01 && (
        <g opacity={clamp(pub * 2)} transform={`translate(${SLOT.x - 30}, 450) scale(${0.85 + 0.15 * Math.min(1, pub)})`}>
          <Wire a={[SLOT.w / 2 + 30, -28]} b={[SLOT.w / 2 + 30, -4]} color={TEAL} w={4} />
          <rect x={0} y={0} width={SLOT.w + 60} height={72} rx={14} fill="#161b25" stroke={INK} strokeOpacity={0.6} strokeWidth={2.5} />
          <T x={SLOT.w / 2 + 30} y={24} size={26} weight={700} anchor="middle" color={INK}>
            publishes results
          </T>
          <T x={SLOT.w / 2 + 30} y={53} size={21} anchor="middle" color={DIM} o={blind}>
            doesn&apos;t know which harness ran
          </T>
        </g>
      )}

      {/* the interface, opened */}
      {big > 0.3 && (
        <g opacity={clamp((big - 0.3) / 0.7)}>
          {['resolve', 'review', 'findings'].map((w, i) => {
            const u = clamp(steps - i);
            const y = slotR.y + 92 + i * 56;
            const cxs = slotR.x + slotR.w / 2;
            return (
              <g key={w} opacity={u}>
                {i > 0 && <path d={`M${cxs},${y - 36} V${y - 22}`} stroke={TEAL_HI} strokeWidth={3} />}
                {i > 0 && <path d={`M${cxs - 7},${y - 28} L${cxs},${y - 20} L${cxs + 7},${y - 28}`} fill="none" stroke={TEAL_HI} strokeWidth={3} />}
                <Chip x={cxs} y={y} text={w} color={TEAL_HI} fill="#0f3a38" size={23} anchor="middle" />
              </g>
            );
          })}
          {/* the result, drawn like the real output */}
          <g opacity={clamp(steps - 2)}>
            <rect x={slotR.x + 16} y={slotR.y + 238} width={slotR.w - 32} height={140} rx={14} fill="#10151e" stroke={INK} strokeOpacity={0.35 + 0.5 * outGlow} strokeWidth={2} />
            <T x={slotR.x + 100} y={slotR.y + 262} size={21} anchor="middle" color={DIM} o={sev}>
              severity
            </T>
            <T x={slotR.x + 262} y={slotR.y + 262} size={21} anchor="middle" color={DIM} o={concl}>
              conclusion
            </T>
            <Chip x={slotR.x + 100} y={slotR.y + 306} text="blocking" color={RED} size={22} anchor="middle" o={sev} />
            <Chip x={slotR.x + 100} y={slotR.y + 352} text="warning" color={AMBER} size={22} anchor="middle" o={sev} />
            <Chip x={slotR.x + 262} y={slotR.y + 306} text="fail" color={RED} size={22} anchor="middle" o={concl} />
            <Chip x={slotR.x + 262} y={slotR.y + 352} text="pass" color={GREEN} size={22} anchor="middle" o={concl} />
          </g>
        </g>
      )}

      {/* ───────── the three rows ───────── */}
      {REFS.map((r, i) => {
        const appear = clamp(refIn - i);
        if (appear <= 0.01) return null;
        const y0 = i === 0 ? lerp(ROW_Y[0], 300, solo) : ROW_Y[i];
        const y = ROW_Y[i];
        const RF = i === 0 ? soloFs : REF_FS;
        const S0 = i === 0 ? soloSl : SL;
        const e = exp[i];
        const othersOpen = Math.max(...exp.filter((_, j) => j !== i));
        const lit = hl === i ? 1 : 0;
        const rowDim = 1 - 0.6 * othersOpen;

        // harness: whole reference → gear column
        const hfs = lerp(RF, 26, toGear);
        const d = 12 * heads; // the capsule splits at its slash
        const hx = lerp(S0 - d - r.harness.length * RF * CH, HNAME_X, toGear);
        // the card, unfolding from the agent's place
        const fmtU = stag(formats, i, 3, 0.5);
        const rowRect: Rect = { x: CARD_X, y: y - CARD_H / 2, w: lerp(CARD_W, CARD_W_COMPACT, compact), h: CARD_H };
        const rect = lerpRect(rowRect, EXP, e);
        const unfold = clamp(toCard * 1.4 - 0.25);
        const cardO = unfold * (1 - othersOpen);
        const ffs = lerp(lerp(26, 22, compact), 28, e);
        const fileX = rect.x + 22;
        const fileY = rect.y + lerp(CARD_H / 2, 44, e);
        const dirW = r.dir.length * ffs * CH;
        // agent: whole reference → the card's file name
        const afs = lerp(RF, ffs, toCard);
        const ax = lerp(S0 + d, fileX + dirW, toCard);
        const ay = lerp(y0, fileY, toCard);
        const agentO = toCard > 0.5 ? 1 - othersOpen : 1;
        const fileFull = clamp(toCard * 2 - 1);
        const contentO = clamp(e * 2 - 1);
        const nameCol = r.dir.length + 1;

        return (
          <g key={i} opacity={appear} transform={`translate(${(1 - appear) * 30}, 0)`}>
            {(lit > 0 || (i === 0 && solo > 0.01)) && <Halo id={ID} tone="teal" x={S0} y={y0} rx={RF * 10} ry={RF * 1.6} o={0.9} />}

            {/* the reference as a capsule, splitting into harness and agent */}
            {toGear < 0.99 && (
              <g opacity={(1 - toGear) * (1 - recog * 0)}>
                <rect x={S0 - d - r.harness.length * RF * CH - 18} y={y0 - RF * 0.78} width={r.harness.length * RF * CH + 18 + (heads > 0.02 ? 6 : 18)} height={RF * 1.56} rx={16} fill={heads > 0.02 ? VIOLET_DEEP : '#162026'} stroke={mix('#5d6b7a', VIOLET, heads)} strokeWidth={2.5} />
              </g>
            )}
            {toCard < 0.99 && (
              <g opacity={1 - toCard}>
                <rect x={S0 + d - (heads > 0.02 ? 6 : 0)} y={y0 - RF * 0.78} width={r.agent.length * RF * CH + 18 + (heads > 0.02 ? 6 : 0)} height={RF * 1.56} rx={16} fill={heads > 0.02 ? '#0f3a38' : '#162026'} stroke={mix('#5d6b7a', TEAL, heads)} strokeWidth={2.5} />
              </g>
            )}
            {/* gear: the adapter this harness picks */}
            {toGear > 0.01 && (
              <g opacity={toGear * rowDim} transform={`translate(${GEAR_X}, ${y}) scale(${toGear})`}>
                <Gear x={0} y={0} r={24} turn={turn * (e > 0.5 ? 90 : 30) + i * 15} color={VIOLET} hole="#0c1018" />
              </g>
            )}
            {toGear > 0.01 && e > 0.01 && <Wire a={[GEAR_X + 28, y]} b={[rect.x - 4, Math.max(rect.y + 30, Math.min(y, rect.y + rect.h - 30))]} color={VIOLET} w={3} o={e} />}
            <T x={hx} y={lerp(y0, y, toGear)} size={hfs} mono weight={650} color={VIOLET} o={rowDim}>
              {r.harness}
            </T>
            {recog > 0.01 && <Tick x={SL - 12 - r.harness.length * REF_FS * CH - 40} y={y} s={30} color={GREEN} u={stag(recog, i, 3, 0.5)} o={clamp(recog * 3)} />}

            {/* the file card */}
            {cardO > 0.01 && (
              <g opacity={cardO}>
                {e > 0.01 && <Halo id={ID} tone="teal" x={rect.x + rect.w / 2} y={rect.y + rect.h / 2} rx={rect.w * 0.6} ry={rect.h * 0.7} o={e * (0.6 + 0.2 * breathe)} />}
                <g transform={`translate(${rect.x}, 0) scale(${unfold}, 1) translate(${-rect.x}, 0)`}>
                  <rect x={rect.x + 6} y={rect.y + 8} width={rect.w} height={rect.h} rx={14} fill="#000" opacity={0.3} />
                  <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={14} fill={`url(#${ID}-page)`} stroke={TEAL} strokeOpacity={0.45 + 0.4 * e} strokeWidth={2} />
                  <rect x={rect.x} y={rect.y + 10} width={6} height={rect.h - 20} rx={3} fill={TEAL} opacity={0.4 + 0.6 * repo} />
                  {e > 0.01 && <line x1={rect.x + 20} x2={rect.x + rect.w - 20} y1={rect.y + 82} y2={rect.y + 82} stroke={TEAL} strokeOpacity={0.3 * e} strokeWidth={2} />}
                </g>
                <Chip x={rect.x + rect.w - 18} y={fileY} text={r.format} color={DIM} size={21} anchor="end" o={fmtU * (1 - compact) * (1 - e)} />
                {/* file name around the agent part */}
                {toCard > 0.999 ? (
                  <Code x={fileX} y={fileY} size={ffs} runs={[{ text: r.dir, color: DIM }, { text: r.agent, color: TEAL_HI }, { text: r.ext, color: DIM }]} />
                ) : (
                  <>
                    <Code x={fileX} y={fileY} size={ffs} runs={[{ text: r.dir, color: DIM }]} o={fileFull} />
                    <Code x={fileX + (r.dir.length + r.agent.length) * ffs * CH} y={fileY} size={ffs} runs={[{ text: r.ext, color: DIM }]} o={fileFull} />
                  </>
                )}
              </g>
            )}
            {i === 2 && fname > 0.01 && e > 0.01 && (
              <g opacity={fname * e}>
                <rect x={fileX + nameCol * ffs * CH - 5} y={fileY - ffs * 0.75} width={(r.agent.length - 1) * ffs * CH + 10} height={ffs * 1.5} rx={8} fill={TEAL} fillOpacity={0.2} stroke={TEAL_HI} strokeWidth={2.5} />
                <Wire a={[fileX + (nameCol + 6) * ffs * CH, fileY + ffs * 0.8]} b={[fileX + (nameCol + 6) * ffs * CH, fileY + 62]} u={fname} color={TEAL_HI} w={3} />
                <T x={fileX + (nameCol + 6) * ffs * CH + 14} y={fileY + 66} size={26} weight={700} color={TEAL_HI} o={clamp(fname * 2 - 1)}>
                  filename = agent name
                </T>
              </g>
            )}
            <T x={ax} y={ay} size={afs} mono weight={650} color={TEAL_HI} o={toCard > 0.999 ? 0 : agentO}>
              {r.agent}
            </T>
            {i === 2 && cardO > 0.01 && (
              <Example x={rect.x + 8} y={rect.y + rect.h + 22} text="foobar is a made-up name" o={cardO * (1 - (e > 0 && e < 1 ? 1 : 0))} />
            )}

            {/* contents, when open */}
            {contentO > 0.01 && i === 0 && (
              <g opacity={contentO}>
                {yaml > 0.01 && (
                  <g opacity={yaml}>
                    <rect x={rect.x + 20} y={rect.y + 92} width={420} height={180} rx={10} fill={TEAL} fillOpacity={0.1} stroke={TEAL_HI} strokeWidth={2.5} />
                    <T x={rect.x + 464} y={rect.y + 182} size={32} weight={800} color={TEAL_HI}>
                      YAML header
                    </T>
                  </g>
                )}
                <CodeBlock
                  x={rect.x + 34}
                  y={rect.y + 114}
                  size={26}
                  lh={34}
                  lines={['---', 'name: db-review', 'tools: Read, Glob, Grep', 'model: sonnet', '---'].map((l, k) => [{ text: l, color: k === 0 || k === 4 ? DIM : INK }])}
                />
                {[0, 1].map((k) => (
                  <rect key={k} x={rect.x + 34} y={rect.y + 292 + k * 22} width={k ? 260 : 380} height={8} rx={4} fill={DIM} opacity={0.35} />
                ))}
                <Example x={rect.x + rect.w - 24} y={rect.y + 50} anchor="end" />
                <Stamp x={rect.x + rect.w - 28} y={rect.y + rect.h - 44} text="Claude Code reads this natively" color={GREEN} u={native0} />
              </g>
            )}
            {contentO > 0.01 && i === 1 && (
              <g opacity={contentO}>
                <Code x={rect.x + 34} y={rect.y + 130} size={25} runs={[{ text: 'name', color: INK }, { text: ' = ', color: DIM }, { text: '"package-json-review"', color: AMBER }]} />
                <Code x={rect.x + 34} y={rect.y + 180} size={25} runs={[{ text: 'description', color: INK }, { text: ' = ', color: DIM }, { text: '"package file review"', color: AMBER }]} />
                {instr > 0.01 && <rect x={rect.x + 22} y={rect.y + 206} width={rect.w - 44} height={48} rx={10} fill={AMBER} fillOpacity={0.12 * instr} stroke={AMBER} strokeWidth={2.5} opacity={instr} />}
                <Code x={rect.x + 34} y={rect.y + 230} size={25} runs={[{ text: 'developer_instructions', color: INK }, { text: ' = ', color: DIM }, { text: '"Do not edit files."', color: mix(AMBER, '#ffe1a8', instr) }]} />
                <T x={rect.x + 34} y={rect.y + 282} size={26} weight={700} color={INK} o={lock}>
                  a request, not a lock
                </T>
                <Example x={rect.x + rect.w - 24} y={rect.y + 50} anchor="end" />
                <Stamp x={rect.x + rect.w - 28} y={rect.y + rect.h - 44} text="Codex reads this natively" color={GREEN} u={native1} />
              </g>
            )}
            {contentO > 0.01 && i === 2 && (
              <g opacity={contentO}>
                <Code x={rect.x + 34} y={rect.y + 150} size={26} runs={[{ text: '---', color: DIM }]} />
                <Code x={rect.x + 34} y={rect.y + 186} size={26} runs={[{ text: 'permissions:', color: INK }]} />
                {[
                  { k: 'edit', u: denyEdit, yy: 226 },
                  { k: 'shell', u: denyShell, yy: 266 },
                ].map(({ k, u, yy }) => (
                  <g key={k}>
                    {u > 0.01 && <rect x={rect.x + 52} y={rect.y + yy - 20} width={(u * 300)} height={40} rx={8} fill={RED} fillOpacity={0.16} />}
                    {u > 0.01 && <rect x={rect.x + 46} y={rect.y + yy - 20} width={7} height={40} rx={3} fill={RED} opacity={u} />}
                    <Code x={rect.x + 70} y={rect.y + yy} size={26} runs={[{ text: `${k}: `, color: INK }, { text: 'deny', color: mix(INK, RED, u) }]} o={0.35 + 0.65 * u} />
                  </g>
                ))}
                <Code x={rect.x + 34} y={rect.y + 304} size={26} runs={[{ text: '---', color: DIM }]} />
                <Example x={rect.x + rect.w - 24} y={rect.y + rect.h - 30} anchor="end" />
              </g>
            )}
          </g>
        );
      })}

      {/* ───────── anything else: just a name ───────── */}
      {other > 0.01 && (
        <g opacity={clamp(other * 2)} transform={`translate(${(1 - smooth(other)) * 700}, 0)`}>
          <Code x={SL - 12 - 9 * REF_FS * CH} y={FOURTH_Y} size={REF_FS} runs={[{ text: '@somebody', color: GREY }, { text: '/else', color: GREY }]} />
          <Cross x={SL - 12 - 9 * REF_FS * CH - 40} y={FOURTH_Y} s={24} color={GREY} u={clamp(other * 2 - 1)} w={5} />
        </g>
      )}
      <T x={SL + 12 + 5 * REF_FS * CH + 26} y={FOURTH_Y} size={25} weight={650} color={DIM} o={otherTag}>
        just a name, never a command
      </T>
      {door > 0.01 && (
        <g opacity={clamp(door * 2) * clamp(otherTag * 2)}>
          <Wire a={[1052, FOURTH_Y]} b={[1110, FOURTH_Y]} u={door} color={GREY} w={4} />
          <line x1={1114} x2={1114} y1={FOURTH_Y - 16} y2={FOURTH_Y + 16} stroke={GREY} strokeWidth={4} opacity={clamp(door * 2 - 1)} />
          <g opacity={clamp(door * 2 - 1)}>
            <rect x={1130} y={FOURTH_Y - 40} width={56} height={80} rx={6} fill="#161b25" stroke={GREY} strokeWidth={3} />
            <circle cx={1174} cy={FOURTH_Y + 4} r={4} fill={GREY} />
          </g>
        </g>
      )}
    </Camera>
  );
}
export const vizScene = () => scene;
