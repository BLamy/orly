// The Cedar Bench, chapter 2: one 48 in rail on two 18 in legs, drawn big, put together with clamps only, checked,
// levelled, sanded where it will vanish, then glued, screwed and left clamped for a day.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BAD,
  Clamp,
  Cross,
  DIMINK,
  Dial,
  GLUE,
  GOOD,
  GlueBottle,
  INK,
  LEN_COLOR,
  Label,
  Level,
  Motes,
  Padlock,
  RainCloud,
  Sander,
  Screw,
  ScrewHead,
  STEEL,
  Slab,
  Spotlight,
  WineGlass,
  WoodDefs,
  clamp,
  lerp,
  smooth,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'cedar-garden-bench-2';

// ---------------------------------------------------------------------------------------------------------------
// The frame, 17 px to the inch: a 48 in rail on two 18 in legs, 2×4s seen on their 3½ in face.
// ---------------------------------------------------------------------------------------------------------------
const PPI = 17;
const RAIL_W = 48 * PPI;
const W35 = 3.5 * PPI;
const LEG_H = 18 * PPI;
const RX = 640 - RAIL_W / 2;
const RY = 150;
const LEG_Y = RY + W35;
const LEG_L = RX;
const LEG_R = RX + RAIL_W - W35;
const DX = 18;
const DY = -16;
const PIVOT: [number, number] = [640, LEG_Y + LEG_H];
const CENTER_Y = 372;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const T = voice.duration;
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  const rail = ch('rail');
  const legs = ch('legs');
  const names = ch('names');
  const clamps = ch('clamps'); // 0 off, 1 on
  const dryLab = ch('dryLab');
  const glueX = ch('glueX');
  const screwX = ch('screwX');
  const props = ch('props');
  const watch = ch('watch');
  const watchV = ch('watchV');
  const lock = ch('lock');
  const lockShut = ch('lockShut');
  const proud = ch('proud');
  const ring = ch('ring');
  const flip = ch('flip');
  const shrug = ch('shrug');
  const glued = ch('glued');
  const newBoard = ch('newBoard');
  const level = ch('level');
  const levelUp = ch('levelUp');
  const levelLab = ch('levelLab');
  const tilt = ch('tilt');
  const glass = ch('glass');
  const glassX = ch('glassX');
  const vanish = ch('vanish');
  const legGlow = ch('legGlow');
  const railGlow = ch('railGlow');
  const rail2 = ch('rail2');
  const legArrow = ch('legArrow'); // the inside of each leg, named
  const under = ch('under'); // the underside of the rail, named
  const steelLab = ch('steelLab');
  const apart = ch('apart');
  const sander = ch('sander'); // 0..3: rail, left leg, right leg
  const sandO = ch('sandO');
  const sandLab = ch('sandLab');
  const smoothLab = ch('smoothLab');
  const glueLine = ch('glueLine');
  const screws = ch('screws');
  const permLab = ch('permLab');
  const workLab = ch('workLab');
  const clock = ch('clock');
  const hours = ch('hours');
  const touch = ch('touch');
  const cloud = ch('cloud');
  const shrink = ch('shrink');
  const steps = ch('steps');
  const layer2 = ch('layer2');

  tl.tween(life, T, { at: 0, dur: T, ease: ease.linear });

  // 0 — the rail, then a leg under each end.
  tl.tween(rail, 1, { at: 0, dur: 1.2, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(0, 'forty-eight') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(legs, 1, { at: voice.on(0, 'eighteen') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(names, 2, { at: voice.on(0, 'eighteen'), dur: 0.4, ease: ease.enter });

  // 1 — clamps only; no glue, no screws; ten minutes; before it is permanent.
  tl.tween(clamps, 1, { at: voice.on(1, 'clamps') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(dryLab, 1, { at: voice.on(1, 'clamps'), dur: 0.4, ease: ease.enter });
  tl.tween(props, 1, { at: voice.on(1, 'No') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glueX, 1, { at: voice.on(1, 'glue'), dur: 0.3, ease: ease.pop });
  tl.tween(props, 2, { at: voice.on(1, 'no#2') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(screwX, 1, { at: voice.on(1, 'screws'), dur: 0.3, ease: ease.pop });
  tl.tween(props, 3, { at: voice.on(1, 'ten') - 0.6, dur: 0.5, ease: ease.move });
  tl.tween(watch, 1, { at: voice.on(1, 'ten') - 0.15, dur: 0.4, ease: ease.enter });
  tl.tween(watchV, 10, { at: voice.on(1, 'ten') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(lock, 1, { at: voice.on(1, 'permanent') - 0.1, dur: 0.4, ease: ease.enter });
  const end1 = voice.end(1) + 0.15;
  tl.tween(watch, 0, { at: end1, dur: 0.4, ease: ease.move });
  tl.tween(lock, 0, { at: end1, dur: 0.4, ease: ease.move });
  tl.tween(dryLab, 0, { at: end1, dur: 0.4, ease: ease.move });

  // 2 — a rail ⅛ in proud, a leg on backwards: a shrug clamped, a new board glued.
  tl.tween(proud, 1, { at: voice.on(2, 'eighth') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(ring, 1, { at: voice.on(2, 'eighth') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(flip, 1, { at: voice.on(2, 'backwards') - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(shrug, 1, { at: voice.on(2, 'clamped'), dur: 0.4, ease: ease.enter });
  tl.tween(proud, 0, { at: voice.on(2, 'assembly'), dur: 0.5, ease: ease.move });
  tl.tween(flip, 0, { at: voice.on(2, 'shrug') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(ring, 0, { at: voice.on(2, 'shrug'), dur: 0.4, ease: ease.move });
  tl.tween(glued, 1, { at: voice.on(2, 'glued') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(proud, 1, { at: voice.on(2, 'glued') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(newBoard, 1, { at: voice.on(2, 'new') - 0.1, dur: 0.6, ease: ease.move });
  const end2 = voice.end(2) + 0.15;
  tl.tween(newBoard, 2, { at: end2, dur: 0.6, ease: ease.move });
  tl.tween(glued, 0, { at: end2, dur: 0.4, ease: ease.move });
  tl.tween(shrug, 0, { at: end2, dur: 0.4, ease: ease.move });
  tl.tween(proud, 0, { at: end2, dur: 0.5, ease: ease.move });
  tl.tween(clamps, 0, { at: end2, dur: 0.5, ease: ease.move });

  // 3 — the level, again and again; then a tilt and a sliding glass.
  tl.tween(level, 1, { at: voice.on(3, 'level') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(levelLab, 1, { at: voice.on(3, 'level'), dur: 0.4, ease: ease.enter });
  const hop = (at: number) => {
    tl.tween(levelUp, 1, { at, dur: 0.25, ease: ease.move });
    tl.tween(levelUp, 0, { at: at + 0.25, dur: 0.25, ease: ease.move });
  };
  hop(voice.on(3, 'keeps') - 0.3);
  hop(voice.on(3, 'on#2') - 0.25);
  hop(voice.on(3, 'bench') - 0.1);
  tl.tween(tilt, 1, { at: voice.on(3, 'out') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(glass, 1, { at: voice.on(3, 'glass') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(glassX, 1, { at: voice.on(3, 'slides') - 0.05, dur: 1.3, ease: ease.enter });
  const end3 = voice.end(3) + 0.15;
  tl.tween(glass, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(level, 0, { at: end3 + 0.2, dur: 0.4, ease: ease.move });
  tl.tween(levelLab, 0, { at: end3, dur: 0.4, ease: ease.move });
  tl.tween(tilt, 0, { at: end3 + 0.2, dur: 0.8, ease: ease.move });

  // 4 — the faces about to vanish; a second rail closes over one of them.
  tl.tween(vanish, 1, { at: voice.on(4, 'surfaces') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(vanish, 0, { at: voice.on(4, 'inside') - 0.2, dur: 0.3, ease: ease.move });
  tl.tween(legGlow, 1, { at: voice.on(4, 'surfaces') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(legArrow, 1, { at: voice.on(4, 'inside') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(under, 1, { at: voice.on(4, 'underside') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(rail2, 1, { at: voice.on(4, 'closes') - 0.3, dur: 1.0, ease: ease.move });
  const end4 = voice.end(4) + 0.15;
  tl.tween(legArrow, 0, { at: end4, dur: 0.4, ease: ease.move });
  tl.tween(under, 0, { at: end4, dur: 0.4, ease: ease.move });
  tl.tween(railGlow, 1, { at: voice.at(5), dur: 0.5, ease: ease.enter });

  // 5 — sand every piece while it is loose.
  tl.tween(rail2, 0, { at: voice.at(5) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(apart, 1, { at: voice.at(5), dur: 0.8, ease: ease.move });
  tl.tween(sandLab, 1, { at: voice.on(5, 'sanded'), dur: 0.4, ease: ease.enter });
  tl.tween(sandO, 1, { at: voice.on(5, 'sanded') - 0.3, dur: 0.3, ease: ease.enter });
  tl.tween(sander, 1, { at: voice.on(5, 'sanded') - 0.1, dur: 2.6, ease: ease.linear });
  tl.tween(sander, 2, { at: voice.on(5, 'feels'), dur: 1.5, ease: ease.linear });
  tl.tween(sander, 3, { at: voice.on(5, 'sand parts'), dur: 1.5, ease: ease.linear });
  tl.tween(sandO, 0, { at: voice.on(5, 'bench') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(apart, 0, { at: voice.on(5, 'difference') - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(smoothLab, 1, { at: voice.on(5, 'smooth') - 0.1, dur: 0.4, ease: ease.enter });
  const end5 = voice.end(5) + 0.15;
  tl.tween(sandLab, 0, { at: end5, dur: 0.4, ease: ease.move });
  tl.tween(smoothLab, 0, { at: end5, dur: 0.4, ease: ease.move });
  tl.tween(legGlow, 0, { at: end5, dur: 0.5, ease: ease.move });
  tl.tween(railGlow, 0, { at: end5, dur: 0.5, ease: ease.move });

  // 6 — now it becomes permanent: glue, the same clamps, 2 in screws.
  tl.tween(lock, 1, { at: voice.on(6, 'become') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lockShut, 1, { at: voice.on(6, 'permanent') - 0.1, dur: 0.35, ease: ease.pop });
  tl.tween(permLab, 1, { at: voice.on(6, 'Wood'), dur: 0.4, ease: ease.enter });
  tl.tween(glueLine, 1, { at: voice.on(6, 'Wood') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(clamps, 1, { at: voice.on(6, 'clamps') - 0.1, dur: 0.6, ease: ease.pop });
  tl.tween(screws, 1, { at: voice.on(6, 'two') - 0.1, dur: 1.6, ease: ease.linear });
  tl.tween(permLab, 2, { at: voice.on(6, 'two'), dur: 0.4, ease: ease.enter });
  tl.tween(steelLab, 1, { at: voice.on(6, 'rust-resistant') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lock, 0, { at: voice.on(6, 'while') - 0.2, dur: 0.4, ease: ease.move });
  tl.tween(workLab, 1, { at: voice.on(6, 'glue#2') - 0.1, dur: 0.4, ease: ease.enter });
  const end6 = voice.end(6) + 0.15;
  tl.tween(workLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(steelLab, 0, { at: end6, dur: 0.4, ease: ease.move });
  tl.tween(permLab, 0, { at: end6, dur: 0.4, ease: ease.move });

  // 7 — 24 hours on the clock; dry to the touch at one hour is not strong; it will live outdoors.
  tl.tween(clock, 1, { at: voice.on(7, 'leave') - 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(hours, 1, { at: voice.on(7, 'full') - 0.05, dur: voice.on(7, 'hour') - voice.on(7, 'full'), ease: ease.linear });
  tl.tween(hours, 24, { at: voice.on(7, 'nowhere'), dur: voice.end(7) - voice.on(7, 'nowhere') - 0.3, ease: ease.linear });
  tl.tween(touch, 1, { at: voice.on(7, 'dry') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(cloud, 1, { at: voice.on(7, 'live') - 0.2, dur: 1.4, ease: ease.move });
  const end7 = voice.end(7) + 0.4;
  tl.tween(clock, 0, { at: end7, dur: 0.5, ease: ease.move });
  tl.tween(touch, 0, { at: end7, dur: 0.4, ease: ease.move });
  tl.tween(cloud, 2, { at: end7, dur: 0.8, ease: ease.move });

  // 8 — the rhythm, and the next layer waiting.
  tl.tween(shrink, 1, { at: voice.at(8) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(clamps, 0, { at: voice.at(8) - 0.3, dur: 0.5, ease: ease.move });
  const say = ['Dry', 'level', 'sand', 'glue', 'wait'];
  say.forEach((w, i) => tl.tween(steps, i + 1, { at: voice.on(8, w) - 0.05, dur: 0.4, ease: ease.enter }));
  tl.tween(layer2, 1, { at: voice.on(8, 'layer') - 0.4, dur: 0.9, ease: ease.move });

  return { tl, life, rail, legs, names, clamps, dryLab, glueX, screwX, props, watch, watchV, lock, lockShut, proud, ring, flip, shrug, glued, newBoard, level, levelUp, levelLab, tilt, glass, glassX, vanish, legGlow, railGlow, rail2, legArrow, under, steelLab, apart, sander, sandO, sandLab, smoothLab, glueLine, screws, permLab, workLab, clock, hours, touch, cloud, shrink, steps, layer2 };
}
const scene = buildScene();

/** A leg, with its pencil face mark; `flip` turns it end for end, so the mark ends up upside down at the top. */
function Leg({ x, y, flipU, glow, sandedTo, label }: { x: number; y: number; flipU: number; glow: number; sandedTo: number; label: number }) {
  const c = Math.cos(flipU * Math.PI);
  const cx = x + W35 / 2;
  const cy = y + LEG_H / 2;
  const back = c < 0;
  const glowColor = sandedTo > 0.5 ? GOOD : BAD;
  return (
    <g transform={`translate(0 ${cy}) scale(1 ${Math.max(0.04, Math.abs(c))}) translate(0 ${-cy})`}>
      <Slab id={ID} x={x} y={y} w={W35} h={LEG_H} dx={DX} dy={DY} ppi={PPI} vertical seed={back ? 11 : 7} outline={back ? BAD : LEN_COLOR[18]} frontGlow={glow > 0 ? glowColor : undefined} frontGlowO={glow * 0.42} />
      {back ? (
        <path d={`M${cx - 10},${y + 48}l10,18l10,-18Z`} fill="none" stroke={BAD} strokeWidth={3} />
      ) : (
        <path d={`M${cx - 10},${y + LEG_H - 48}l10,-18l10,18Z`} fill="none" stroke="#fff4dc" strokeWidth={2.5} opacity={0.85} />
      )}
      {label > 0.001 && !back && (
        <Label x={cx} y={y + LEG_H / 2} size={33} weight={800} opacity={label} rotate={-90}>
          18 in leg
        </Label>
      )}
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const rail = s.get(scene.rail);
  const legs = s.get(scene.legs);
  const names = s.get(scene.names);
  const clampsV = s.get(scene.clamps);
  const proud = s.get(scene.proud);
  const flip = s.get(scene.flip);
  const tilt = s.get(scene.tilt);
  const apart = smooth(s.get(scene.apart));
  const sander = s.get(scene.sander);
  const legGlow = s.get(scene.legGlow);
  const railGlow = s.get(scene.railGlow);
  const rail2 = s.get(scene.rail2);
  const glueLine = s.get(scene.glueLine);
  const screws = s.get(scene.screws);
  const shrink = smooth(s.get(scene.shrink));
  const layer2 = s.get(scene.layer2);
  const newBoard = s.get(scene.newBoard);
  const glued = s.get(scene.glued);

  const railDX = proud * 16 + (1 - smooth(rail)) * -900;
  const railDY = -apart * 56;
  const legDX = apart * 46;
  const legRise = (1 - smooth(legs)) * 120;
  const legO = clamp(legs * 2);

  // sanding: each face turns from red to teal once the sander has passed over it
  const railSanded = clamp(sander);
  const leftSanded = clamp(sander - 1);
  const rightSanded = clamp(sander - 2);
  const sandX = sander < 1 ? RX + 60 + railSanded * (RAIL_W - 120) : sander < 2 ? LEG_L - legDX + W35 / 2 : LEG_R + legDX + W35 / 2;
  const sandY = sander < 1 ? RY + railDY + W35 / 2 + 10 : sander < 2 ? LEG_Y + 40 + leftSanded * (LEG_H - 80) : LEG_Y + 40 + rightSanded * (LEG_H - 80);

  const frameScale = lerp(1, 0.62, shrink);
  const frameTf = `translate(640 ${lerp(0, 30, shrink)}) scale(${frameScale}) translate(-640 0) rotate(${tilt * 3} ${PIVOT[0]} ${PIVOT[1]})`;

  // clamp positions, the same every time
  const clampEls = (o: number, key: string) =>
    o > 0.001 ? (
      <g key={key}>
        {[0, 1].map((side) => (
          <Clamp key={side} id={ID} x={(side ? LEG_R + W35 / 2 : LEG_L + W35 / 2) + (side ? legDX : -legDX)} yTop={RY + DY + railDY} yBot={LEG_Y + LEG_H + 2} side={side ? 1 : -1} reach={58} open={(1 - clamp(o)) * 40} opacity={clamp(o * 1.6)} />
        ))}
      </g>
    ) : null;

  const railFrontGlow = railGlow > 0 ? (railSanded > 0 ? undefined : BAD) : undefined;
  const glueO = Math.max(glueLine, glued);

  const frame = (
    <g transform={frameTf}>
      {/* the next layer, waiting above */}
      {layer2 > 0.001 && <Slab id={ID} x={RX - DX} y={RY - 92 - (1 - smooth(layer2)) * 60 + Math.sin(life * 2) * 4} w={RAIL_W} h={W35} dx={DX} dy={DY} ppi={PPI} seed={21} outline={LEN_COLOR[48]} opacity={smooth(layer2)} label="next layer" labelSize={34} />}
      {legO > 0.001 && (
        <g opacity={legO} transform={`translate(0 ${legRise})`}>
          <Leg x={LEG_L - legDX} y={LEG_Y} flipU={flip} glow={legGlow} sandedTo={leftSanded} label={clamp(names - 1)} />
          <Leg x={LEG_R + legDX} y={LEG_Y} flipU={0} glow={legGlow} sandedTo={rightSanded} label={0} />
        </g>
      )}
      <Slab id={ID} x={RX + railDX} y={RY + railDY} w={RAIL_W} h={W35} dx={DX} dy={DY} ppi={PPI} seed={5} outline={glued > 0.5 ? BAD : LEN_COLOR[48]} opacity={clamp(rail * 2)} frontGlow={railFrontGlow} frontGlowO={railGlow * 0.42} label={names > 0.01 ? '48 in rail' : undefined} labelSize={34} />
      {/* sanded part of the rail */}
      {railGlow > 0 && railSanded > 0 && (
        <>
          <rect x={RX + railDX} y={RY + railDY} width={RAIL_W * railSanded} height={W35} fill={GOOD} opacity={0.42 * railGlow} />
          <rect x={RX + railDX + RAIL_W * railSanded} y={RY + railDY} width={RAIL_W * (1 - railSanded)} height={W35} fill={BAD} opacity={0.42 * railGlow} />
        </>
      )}
      {/* the underside of the rail, between the legs */}
      {s.get(scene.under) > 0.001 && <rect x={LEG_L + W35 + 4} y={LEG_Y - 5} width={LEG_R - LEG_L - W35 - 8} height={10} rx={5} fill={BAD} opacity={s.get(scene.under)} />}
      {/* glue at the joints */}
      {glueO > 0.001 && (
        <g opacity={clamp(glueO * 2)}>
          {[LEG_L, LEG_R].map((x, i) => (
            <rect key={i} x={x} y={LEG_Y - 3} width={W35 * smooth(glueO)} height={6} rx={3} fill={GLUE} />
          ))}
          {[LEG_L, LEG_R].map((x, i) => (
            <rect key={`h${i}`} x={x - 6} y={LEG_Y - 9} width={W35 + 12} height={18} rx={9} fill={GLUE} opacity={0.18} />
          ))}
        </g>
      )}
      {/* the second rail closing over the face below it */}
      {rail2 > 0.001 &&
        [LEG_L, LEG_R].flatMap((lx, i) => {
          const gy = LEG_Y - DY - (1 - smooth(rail2)) * 150;
          return [
            <Slab key={`b${i}`} id={ID} x={lx - DX} y={gy} w={W35} h={W35} dx={DX} dy={DY} ppi={PPI} seed={13 + i} outline={LEN_COLOR[3.5]} opacity={clamp(rail2 * 2)} />,
            <Slab key={`m${i}`} id={ID} x={lx - DX} y={gy + W35} w={W35} h={14.5 * PPI} dx={DX} dy={DY} ppi={PPI} vertical seed={15 + i} outline={LEN_COLOR[14.5]} opacity={clamp(rail2 * 2)} />,
          ];
        })}
      {rail2 > 0.001 && <Slab id={ID} x={RX - DX} y={RY - DY - (1 - smooth(rail2)) * 150} w={RAIL_W} h={W35} dx={DX} dy={DY} ppi={PPI} seed={9} outline={LEN_COLOR[48]} opacity={clamp(rail2 * 2)} />}
      {/* screws through the first layer, into the legs */}
      {screws > 0.001 &&
        [LEG_L, LEG_R].flatMap((x, i) =>
          [0, 1].map((j) => {
            const u = clamp(screws * 2.2 - (i * 2 + j) * 0.4);
            if (u <= 0) return null;
            const sx = x + W35 / 2 + (j ? 13 : -13);
            const sy = RY + W35 / 2;
            return <ScrewHead key={`${i}${j}`} id={ID} x={sx} y={sy} r={lerp(16, 8, smooth(u))} turn={u * 3} opacity={clamp(u * 3)} />;
          }),
        )}
      {clampEls(clampsV, 'c')}
      {/* the proud end, ringed */}
      {s.get(scene.ring) > 0.001 && (
        <g opacity={s.get(scene.ring)}>
          <circle cx={RX + RAIL_W + 8} cy={LEG_Y} r={56} fill="none" stroke={BAD} strokeWidth={4} />
        </g>
      )}
      {newBoard > 0.001 && newBoard < 2 && <Slab id={ID} x={RX + (1 - smooth(clamp(newBoard))) * 900} y={58 - smooth(clamp(newBoard - 1)) * 140} w={RAIL_W} h={W35} dx={DX} dy={DY} ppi={PPI} seed={31} outline={INK} label="a new board" labelSize={30} opacity={1 - clamp(newBoard - 1)} />}
      {/* the level, and the glass */}
      {s.get(scene.level) > 0.001 && <Level x={640} y={RY + DY / 2 - s.get(scene.levelUp) * 40} w={320} bubble={tilt * 0.95} opacity={s.get(scene.level)} />}
      {s.get(scene.glass) > 0.001 && <WineGlass x={lerp(430, 1000, smooth(s.get(scene.glassX)) )} y={RY + DY / 2} s={1.05} opacity={s.get(scene.glass)} />}
      {/* the sander */}
      {s.get(scene.sandO) > 0.001 && <Sander x={sandX} y={sandY + 6} w={120} run={life} opacity={s.get(scene.sandO)} />}
    </g>
  );

  // --- the middle of the stage: props that come and go between the legs -----------------------------------------
  const props = s.get(scene.props);
  const watch = s.get(scene.watch);
  const lock = s.get(scene.lock);
  const clock = s.get(scene.clock);
  const hours = s.get(scene.hours);
  const touch = s.get(scene.touch);
  const cloud = s.get(scene.cloud);
  const steps = s.get(scene.steps);
  const strength = 1 - Math.exp(-hours / 6);
  const propsO = clamp(props) * (1 - clamp(props - 2));

  const stepEls: ReactElement[] = [];
  const stepNames = ['dry run', 'level', 'sand', 'glue', 'wait'];
  for (let i = 0; i < 5; i++) {
    const u = clamp(steps - i);
    if (u <= 0) continue;
    const x = 640 + (i - 2) * 210;
    const y = 440;
    const icon =
      i === 0 ? (
        <Clamp id={ID} x={x + 10} yTop={y - 30} yBot={y + 26} side={-1} reach={30} scale={0.55} />
      ) : i === 1 ? (
        <Level x={x} y={y + 12} w={130} />
      ) : i === 2 ? (
        <Sander x={x} y={y + 30} w={100} run={life} />
      ) : i === 3 ? (
        <GlueBottle x={x} y={y + 34} s={0.5} />
      ) : (
        <Dial x={x} y={y} r={34} value={24} of={24} ticks={12} />
      );
    stepEls.push(
      <g key={i} opacity={u} transform={`translate(0 ${(1 - u) * 20})`}>
        {icon}
        <Label x={x} y={y + 66} size={30} weight={750}>
          {stepNames[i]}
        </Label>
      </g>,
    );
  }

  return (
    <g>
      <WoodDefs id={ID} />
      <Spotlight id={ID} cx={640 + Math.sin(life * 0.15) * 40} cy={330} />
      <Motes t={life} />
      {cloud > 0.001 && cloud < 2 && <RainCloud x={lerp(1420, 1010, smooth(clamp(cloud))) + smooth(clamp(cloud - 1)) * 400} y={100} s={0.85} rain={life} opacity={clamp(cloud * 2) * (1 - clamp(cloud - 1))} />}
      {frame}

      {/* the props between the legs */}
      {propsO > 0.001 && (
        <g opacity={propsO}>
          <GlueBottle x={520} y={470} s={0.95} />
          <Cross x={520} y={400} r={56} opacity={s.get(scene.glueX)} />
          {props > 1.001 && (
            <g opacity={clamp(props - 1)}>
              <Screw id={ID} x={770} y={330} len={150} d={20} />
              <Cross x={770} y={400} r={56} opacity={s.get(scene.screwX)} />
            </g>
          )}
        </g>
      )}
      {watch > 0.001 && (
        <g opacity={watch}>
          <Dial x={540} y={CENTER_Y} r={78} value={s.get(scene.watchV)} of={60} ticks={12} color={INK} />
          <Label x={540} y={CENTER_Y + 122} size={32} weight={800}>
            about 10 min
          </Label>
        </g>
      )}
      {lock > 0.001 && (
        <g opacity={lock}>
          <Padlock x={s.get(scene.lockShut) > 0 || clock > 0 ? 640 : 770} y={CENTER_Y} s={1.3} shut={s.get(scene.lockShut)} />
          <Label x={s.get(scene.lockShut) > 0 ? 640 : 770} y={CENTER_Y + 100} size={30} weight={750} color={s.get(scene.lockShut) > 0.5 ? GLUE : DIMINK}>
            permanent
          </Label>
        </g>
      )}
      {clock > 0.001 && (
        <g opacity={clock}>
          <Dial x={520} y={CENTER_Y - 6} r={112} value={hours} of={24} ticks={24} color={INK} marks={[{ at: 1, color: BAD, o: touch }]} />
          <Label x={520} y={CENTER_Y + 30} size={44} weight={800}>
            {`${Math.floor(hours + 0.05)} h`}
          </Label>
          {/* strength, rising slowly */}
          <rect x={690} y={CENTER_Y - 110} width={44} height={210} rx={8} fill="rgba(20,14,8,0.8)" stroke={INK} strokeWidth={3} />
          <rect x={695} y={CENTER_Y + 95 - 200 * strength} width={34} height={200 * strength} rx={5} fill={GLUE} />
          <Label x={712} y={CENTER_Y + 136} size={26} weight={700} color={GLUE}>
            strength
          </Label>
          {touch > 0.001 && (
            <g opacity={touch}>
              <line x1={686} x2={750} y1={CENTER_Y + 95 - 200 * (1 - Math.exp(-1 / 6))} y2={CENTER_Y + 95 - 200 * (1 - Math.exp(-1 / 6))} stroke={BAD} strokeWidth={4} />
              <Label x={760} y={CENTER_Y + 50} size={26} weight={750} color={BAD} anchor="start">
                1 hour:
              </Label>
              <Label x={760} y={CENTER_Y + 82} size={26} weight={750} color={BAD} anchor="start">
                dry to the touch
              </Label>
            </g>
          )}
        </g>
      )}
      {stepEls}

      {/* words */}
      <Label x={640} y={96} size={32} weight={750} opacity={s.get(scene.dryLab)}>
        dry assembly: clamps only
      </Label>
      {s.get(scene.ring) > 0.001 && (
        <Label x={RX + RAIL_W - 70} y={LEG_Y + 70} size={30} weight={800} color={BAD} anchor="end" opacity={s.get(scene.ring)}>
          ⅛ in proud
        </Label>
      )}
      {flip > 0.5 && (
        <Label x={LEG_L + 150} y={LEG_Y + 240} size={28} weight={800} color={BAD} anchor="start" opacity={clamp(flip * 2 - 1)}>
          on backwards
        </Label>
      )}
      <Label x={640} y={CENTER_Y - 10} size={34} weight={800} color={GOOD} opacity={s.get(scene.shrug)}>
        clamped: a shrug
      </Label>
      <Label x={640} y={CENTER_Y + 44} size={34} weight={800} color={BAD} opacity={glued}>
        glued: a new board
      </Label>
      <Label x={640} y={72} size={30} weight={750} opacity={s.get(scene.levelLab)}>
        check level, and keep checking
      </Label>
      <Label x={640} y={CENTER_Y + 20} size={34} weight={800} color={BAD} opacity={s.get(scene.vanish)}>
        surfaces about to vanish
      </Label>
      {s.get(scene.legArrow) > 0.001 && (
        <g opacity={s.get(scene.legArrow)}>
          <Label x={640} y={CENTER_Y + 12} size={32} weight={800} color={BAD}>
            inside of each leg
          </Label>
          <path d={`M470,${CENTER_Y}H${LEG_L + W35 + 14}m14,-12l-14,12l14,12`} fill="none" stroke={BAD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M810,${CENTER_Y}H${LEG_R - 14}m-14,-12l14,12l-14,12`} fill="none" stroke={BAD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {s.get(scene.under) > 0.001 && (
        <g opacity={s.get(scene.under)}>
          <path d={`M640,${LEG_Y + 52}V${LEG_Y + 16}m-12,14l12,-14l12,14`} fill="none" stroke={BAD} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          <Label x={640} y={LEG_Y + 90} size={32} weight={800} color={BAD}>
            underside of the rail
          </Label>
        </g>
      )}
      <Label x={640} y={CENTER_Y + 10} size={32} weight={750} opacity={s.get(scene.sandLab)}>
        sand first, then assemble
      </Label>
      <Label x={640} y={CENTER_Y + 62} size={34} weight={800} color={GOOD} opacity={s.get(scene.smoothLab)}>
        smooth all over
      </Label>
      {s.get(scene.permLab) > 0.001 && (
        <Label x={640} y={96} size={32} weight={750} opacity={clamp(s.get(scene.permLab))}>
          {s.get(scene.permLab) > 1.5 ? 'outdoor glue + clamps + 2 in screws' : 'outdoor glue + clamps'}
        </Label>
      )}
      <Label x={640} y={LEG_Y + 50} size={30} weight={750} color={STEEL} opacity={s.get(scene.steelLab)}>
        stainless or galvanized
      </Label>
      <Label x={640} y={CENTER_Y + 140} size={30} weight={750} color={GLUE} opacity={s.get(scene.workLab)}>
        the glue does the real work
      </Label>
      {clock > 0.001 && (
        <Label x={640} y={96} size={32} weight={750} opacity={clock}>
          clamps stay on 24 hours
        </Label>
      )}
    </g>
  );
}
export const vizScene = () => scene;
