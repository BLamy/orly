// The Turn That Mattered, chapter 2: one turn is read twice, the hint's gaps add up to evidence, and a belief gauge
// steps with every turn, leaving a before and after mark each time: a hair at the bathroom, a leap at the turn that
// cools the tomato. How far it moves is the turn's credit.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  ACCENT,
  BAD,
  BATH,
  BEAD_NAMES,
  BELIEF,
  B_START,
  Bead,
  CARRY,
  COLD,
  COOL,
  CREDIT,
  DIM,
  Defs,
  EVIDENCE,
  Example,
  GAMMA,
  GAUGE,
  Gauge,
  INK,
  LAMP,
  LOGIT_SPAN,
  Label,
  Lamp,
  MONO,
  Note,
  SLATE,
  Strike,
  TAKE,
  TURNS,
  beadR,
  beadX,
  clamp,
  creditSize,
  gaugeU,
  lerp,
  logit,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'the-turn-that-mattered-2';

// the gauge, at the ribbon's left end
const GX = 150;
const GTOP = 120;
const GBOT = 460;
const gy = (u: number) => GBOT - (GBOT - GTOP) * u;
// the ribbon
const RY = 450;
const SP = 76;
const FOC = (640 - 290) / SP;
const RB = beadR(SP);
const bx = (i: number) => beadX(i, FOC, SP);
const NAME_Y = RY + 72;
// the reading
const CY = 250;
const CR = 58;
const LX = 260;
const RX = 1020;
// the agent's action on the cool-tomato turn, in whole words, and how much the hint moves each (an example)
const PIECES = ['cool', 'tomato', 'with', 'fridge'];
const SPARK = [34, 58, -22, 62];
const CHIP_Y = 310;
const CHIP_H = 40;
const chipW = (p: string) => p.length * 15 + 26;
const MAX_CREDIT = Math.max(...CREDIT.map(Math.abs));
const LOG_PX = (GBOT - GTOP) / (2 * LOGIT_SPAN);
// the steps: lane k (1-based) beside the gauge holds turn k's before and after marks
const laneX = (k: number) => GX + 40 + 15 * (k - 1);
const LANES = 8;
// the zoomed look at turn 3: older evidence fades by more than its small plus of new evidence adds
const IX = 860;
const IW = 84;
const I_BASE = 360;
const I_TOP = 205;
const I_PX = 900; // pixels per unit of log-odds evidence, in the zoomed view
const FADE_PX = (1 - GAMMA) * CARRY[1] * I_PX;
const NEW_PX = EVIDENCE[TAKE] * I_PX;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0 — one turn lifts out and is read twice
  const ribO = tl.channel('ribO', 0);
  const names = tl.channel('names', 0);
  const lift = tl.channel('lift', 0);
  const split = tl.channel('split', 0);
  const twice = tl.channel('twice', 0);
  const asIs = tl.channel('asIs', 0);
  const slip = tl.channel('slip', 0);
  const train = tl.channel('train', 0);
  tl.set(ribO, 1, 0);
  tl.tween(names, 1, { at: 0.2, dur: 0.6, ease: ease.enter });
  // chapter one's last image: the lamp's flat light on every bead; the lamp lifts away
  const lampY = tl.channel('lampY', 92);
  const lampLight = tl.channel('lampLight', 1);
  tl.tween(lampLight, 0, { at: 0.3, dur: 1.6, ease: ease.move });
  tl.tween(lampY, -110, { at: 0.6, dur: 1.8, ease: ease.move });
  tl.tween(lift, 1, { at: voice.on(0, 'same') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(0, 'twice') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(twice, 1, { at: voice.on(0, 'twice'), dur: 0.6, ease: ease.enter });
  tl.tween(asIs, 1, { at: voice.on(0, 'once'), dur: 0.5, ease: ease.enter });
  tl.tween(slip, 1, { at: voice.on(0, 'hint') - 0.1, dur: 0.5, ease: ease.pop });
  tl.tween(train, 1, { at: voice.on(0, 'only') - 0.05, dur: 0.5, ease: ease.enter });

  // line 1 — the note opens; the reader with the hint is the self-teacher
  const open = tl.channel('open', 0);
  const noteText = tl.channel('noteText', 0);
  const cap = tl.channel('cap', 0);
  tl.tween(open, 1, { at: voice.on(1, 'note') - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(noteText, 1, { at: voice.on(1, 'cool') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(cap, 1, { at: voice.on(1, 'self-teacher') - 0.1, dur: 0.6, ease: ease.pop });

  // line 2 — the text it wrote, in whole words; each piece likelier or less likely with the hint
  const chips = tl.channel('chips', 0);
  const pieces = tl.channel('pieces', 0);
  const chipLbl = tl.channel('chipLbl', 0);
  const sparkUp = tl.channel('sparkUp', 0);
  const sparkDown = tl.channel('sparkDown', 0);
  const gapLbl = tl.channel('gapLbl', 0);
  tl.tween(twice, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(chips, 1, { at: voice.on(2, 'exact') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(chipLbl, 1, { at: voice.on(2, 'text') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(pieces, 1, { at: voice.on(2, 'piece') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(gapLbl, 1, { at: voice.on(2, 'shows'), dur: 0.6, ease: ease.enter });
  tl.tween(sparkUp, 1, { at: voice.on(2, 'likelier') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(sparkDown, 1, { at: voice.on(2, 'less') - 0.1, dur: 0.6, ease: ease.pop });

  // line 3 — the gaps add up to one number for the turn: its evidence; positive
  const gather = tl.channel('gather', 0);
  const evid = tl.channel('evid', 0);
  const plus = tl.channel('plus', 0);
  tl.tween(gapLbl, 0, { at: voice.on(3, 'add') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(chipLbl, 0, { at: voice.on(3, 'add') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(gather, 1, { at: voice.on(3, 'add') - 0.05, dur: 1.5, ease: ease.move });
  tl.tween(evid, 1, { at: voice.on(3, 'evidence') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(plus, 1, { at: voice.on(3, 'positive') - 0.1, dur: 0.7, ease: ease.enter });

  // line 4 — the belief gauge rises; it starts at how often the group won, 4 of 8; the method's name
  const grow = tl.channel('grow', 0);
  const needleIn = tl.channel('needleIn', 0);
  const startLbl = tl.channel('startLbl', 0);
  const name = tl.channel('name', 0);
  const expand = tl.channel('expand', 0);
  const reread = tl.channel('reread', 0);
  const at4 = voice.at(4);
  tl.tween(evid, 0, { at: at4, dur: 0.5, ease: ease.move });
  const absorb = tl.channel('absorb', 0);
  tl.tween(absorb, 1, { at: at4, dur: 0.8, ease: ease.move });
  tl.tween(asIs, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(train, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(open, 0, { at: at4, dur: 0.6, ease: ease.move });
  tl.tween(noteText, 0, { at: at4, dur: 0.3, ease: ease.move });
  tl.tween(slip, 0, { at: at4 + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(cap, 0, { at: at4, dur: 0.5, ease: ease.move });
  tl.tween(split, 0, { at: at4, dur: 0.9, ease: ease.move });
  tl.tween(plus, 0, { at: at4 + 0.8, dur: 0.6, ease: ease.move });
  tl.tween(lift, 0, { at: at4 + 0.8, dur: 1.0, ease: ease.move });
  tl.tween(grow, 1, { at: voice.on(4, 'belief') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(needleIn, 1, { at: voice.on(4, 'how often') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(startLbl, 1, { at: voice.on(4, 'group') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(name, 1, { at: voice.on(4, 'AgentOPSD') - 0.1, dur: 0.7, ease: ease.enter });
  tl.tween(expand, 1, { at: voice.on(4, 'on-policy') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(reread, 1, { at: voice.on(4, 'learning') - 0.1, dur: 2.6, ease: ease.linear });

  // line 5 — each turn moves the belief up or down by its new evidence, less a fading of older evidence; credit
  const step = tl.channel('step', 0);
  const keyUp = tl.channel('keyUp', 0);
  const keyDown = tl.channel('keyDown', 0);
  const inset = tl.channel('inset', 0);
  const sliver = tl.channel('sliver', 0);
  const drop = tl.channel('drop', 0);
  const dips = tl.channel('dips', 0);
  const creditLbl = tl.channel('creditLbl', 0);
  const creditWord = tl.channel('creditWord', 0);
  const lblX = tl.channel('lblX', laneX(3) + 20);
  tl.tween(startLbl, 0, { at: voice.on(5, 'moves') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(expand, 0, { at: voice.at(5) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(step, 1, { at: voice.on(5, 'moves') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(keyUp, 1, { at: voice.on(5, 'up') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(step, 2, { at: voice.on(5, 'down') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(keyDown, 1, { at: voice.on(5, 'down') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(inset, 1, { at: voice.on(5, 'less') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sliver, 1, { at: voice.on(5, 'fades') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(drop, 1, { at: voice.on(5, 'fades') + 0.45, dur: 0.5, ease: ease.move });
  tl.tween(step, 3, { at: voice.on(5, 'fades') + 0.55, dur: 0.5, ease: ease.move });
  tl.tween(dips, 1, { at: voice.on(5, 'fades') + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(creditLbl, 1, { at: voice.on(5, 'how far') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(creditWord, 1, { at: voice.on(5, 'credit') - 0.1, dur: 0.5, ease: ease.pop });
  // the evidence signs have done their job once credit is named; they clear to keep the stage readable
  const signsOut = tl.channel('signsOut', 0);
  tl.tween(signsOut, 1, { at: voice.on(5, 'How') - 0.1, dur: 0.5, ease: ease.move });

  // line 6 — a hair at the bathroom, a leap at the cool-tomato turn: the pivotal turn
  const bathLbl = tl.channel('bathLbl', 0);
  const coolLbl = tl.channel('coolLbl', 0);
  const swell = tl.channel('swell', 0);
  tl.tween(inset, 0, { at: voice.at(6) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(step, 4, { at: voice.on(6, 'bathroom') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(bathLbl, 1, { at: voice.on(6, 'bathroom') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(step, 5, { at: voice.on(6, 'moves') + 0.1, dur: 0.35, ease: ease.move });
  tl.tween(step, 6, { at: voice.on(6, 'moves') + 0.6, dur: 0.35, ease: ease.move });
  tl.tween(step, 7, { at: voice.on(6, 'moves') + 1.1, dur: 0.35, ease: ease.move });
  tl.tween(lblX, laneX(8) + 20, { at: voice.at(6) - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(step, 8, { at: voice.on(6, 'cools') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(coolLbl, 1, { at: voice.on(6, 'cools') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(swell, 1, { at: voice.on(6, 'pivotal') - 0.1, dur: 0.8, ease: ease.pop });

  // line 7 — log-odds: the axis stretches; each older block keeps 95% of its height, the new block goes on top
  const lanesOut = tl.channel('lanesOut', 0);
  const logm = tl.channel('logm', 0);
  const blocks = tl.channel('blocks', 0);
  const formula = tl.channel('formula', 0);
  tl.tween(bathLbl, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(coolLbl, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(lanesOut, 1, { at: voice.at(7), dur: 0.6, ease: ease.move });
  tl.tween(keyUp, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(keyDown, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  const logLbl = tl.channel('logLbl', 0);
  tl.tween(logm, 1, { at: voice.on(7, 'scale') - 0.1, dur: 1.4, ease: ease.move });
  tl.tween(logLbl, 1, { at: voice.on(7, 'log-odds') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(blocks, 1, { at: voice.on(7, 'evidence') - 0.1, dur: 0.8, ease: ease.enter });
  tl.tween(step, 9, { at: voice.on(7, 'adds') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(step, 10, { at: voice.on(7, 'older') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(formula, 1, { at: voice.on(7, 'ninety-five') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(step, 11, { at: voice.on(7, 'ninety-five') - 0.05, dur: 0.5, ease: ease.move });
  tl.tween(step, 12, { at: voice.on(7, 'each') - 0.05, dur: 0.5, ease: ease.move });

  // line 8 — no second network, no extra attempts; just some extra reading
  const critic = tl.channel('critic', 0);
  const criticX = tl.channel('criticX', 0);
  const extra = tl.channel('extra', 0);
  const extraX = tl.channel('extraX', 0);
  const noCritic = tl.channel('noCritic', 0);
  const noExtra = tl.channel('noExtra', 0);
  const scan = tl.channel('scan', 0);
  const readLbl = tl.channel('readLbl', 0);
  tl.tween(blocks, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(formula, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(logLbl, 0, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(critic, 1, { at: voice.on(8, 'second') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(criticX, 1, { at: voice.on(8, 'trained') - 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(noCritic, 1, { at: voice.on(8, 'trained') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(extra, 1, { at: voice.on(8, 'no extra') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(noExtra, 1, { at: voice.on(8, 'no extra') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(extraX, 1, { at: voice.on(8, 'needed') - 0.05, dur: 0.4, ease: ease.draw });
  tl.tween(scan, 1, { at: voice.on(8, 'extra#2') - 0.1, dur: 1.4, ease: ease.linear });
  tl.tween(readLbl, 1, { at: voice.on(8, 'extra#2') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(critic, 0.35, { at: voice.on(8, 'the cost'), dur: 0.6, ease: ease.move });
  tl.tween(extra, 0.35, { at: voice.on(8, 'the cost'), dur: 0.6, ease: ease.move });
  tl.tween(critic, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(extra, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });

  // line 9 — every turn gets a score of its own: beads sized by credit; a narrow band hints how gently it's used
  const sized = tl.channel('sized', 0);
  const scoreLbl = tl.channel('scoreLbl', 0);
  const band = tl.channel('band', 0);
  tl.tween(noCritic, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(noExtra, 0, { at: voice.at(9), dur: 0.5, ease: ease.move });
  tl.tween(readLbl, 0, { at: voice.at(9) - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(sized, 1, { at: voice.on(9, 'score') - 0.1, dur: 1.1, ease: ease.move });
  tl.tween(scoreLbl, 1, { at: voice.on(9, 'score') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(band, 1, { at: voice.on(9, 'gently') - 0.1, dur: 0.9, ease: ease.draw });

  return {
    tl, life, ribO, names, lampY, lampLight, lift, split, twice, asIs, slip, train, open, noteText, cap, chips, pieces, chipLbl,
    sparkUp, sparkDown, gapLbl, gather, evid, absorb, plus, grow, needleIn, startLbl, name, expand, reread, step, keyUp,
    keyDown, inset, sliver, drop, dips, creditLbl, creditWord, lblX, bathLbl, coolLbl, swell, lanesOut, logm, blocks,
    formula, logLbl, signsOut, critic, criticX, extra, extraX, noCritic, noExtra, scan, readLbl, sized, scoreLbl, band,
  };
}
const scene = buildScene();

/** the belief at a (fractional) step: BELIEF[k] after k turns */
const beliefAt = (st: number) => {
  const k = Math.min(TURNS - 1, Math.floor(st));
  return lerp(BELIEF[k], BELIEF[k + 1], clamp(st - k));
};

export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const ribO = s.get(scene.ribO);
  const lift = s.get(scene.lift);
  const split = s.get(scene.split);
  const step = s.get(scene.step);
  const swell = s.get(scene.swell);
  const sized = s.get(scene.sized);
  const scan = s.get(scene.scan);
  const reread = s.get(scene.reread);
  const logm = s.get(scene.logm);
  const plus = s.get(scene.plus);
  const lampLight = s.get(scene.lampLight);
  const lampY = s.get(scene.lampY);
  const names = s.get(scene.names);
  const lanesOut = s.get(scene.lanesOut);
  const signsOut = s.get(scene.signsOut);
  const bob = (i: number) => Math.sin(life * Math.PI * 2 * 9 + i * 0.6) * 2;

  // ── the ribbon ──
  const beads = [];
  const signs = [];
  const sweep = (p: number) => (p > 0 && p < 1 ? lerp(250, 1230, p) : -999);
  for (let i = 0; i < TURNS; i++) {
    const lit = clamp(step - i);
    const cr = CREDIT[i] / MAX_CREDIT;
    const isC = i === COOL;
    let mult = lerp(1, creditSize(i), sized);
    if (isC) mult = lerp(lerp(1, 1.3, swell), creditSize(i), sized);
    const r = RB * mult;
    const current = step > 0.5 && step < TURNS - 0.01 && Math.abs(i - (Math.ceil(step) - 1)) < 0.5 ? 1 : 0;
    const hit = Math.max(clamp(1 - Math.abs(bx(i) - sweep(scan)) / 70), clamp(1 - Math.abs(bx(i) - sweep(reread)) / 70));
    const up = cr >= 0;
    const strength = clamp(0.35 + 0.65 * Math.sqrt(Math.abs(cr)));
    const hot = up ? lit * strength : 0;
    const cold = up ? 0 : lit * strength;
    beads.push(
      <Bead
        key={i}
        id={ID}
        x={bx(i)}
        y={RY + bob(i) + 30 * (1 - ribO)}
        r={r}
        o={isC ? lerp(0.5, 1, Math.max(lit, 1 - lift)) * (1 - lift * 0.8) : lerp(0.5, 1, lit)}
        alpha={ribO * (isC ? 1 - 0.75 * lift : 1)}
        hot={isC ? Math.max(hot, swell) : hot}
        cold={cold}
        warm={Math.max(hit * 0.8, lampLight)}
        num={i + 1}
        numO={i === BATH || i === COOL ? (isC ? 1 - lift : 1) : 0}
        ring={current * 0.9}
        ringColor={INK}
      />,
    );
    // the sign of the turn's new evidence, beside each lit bead
    if (lit > 0.01 && signsOut < 0.99) {
      signs.push(
        <Label key={i} x={bx(i) + r * 0.78} y={RY - r * 0.62} size={24} weight={800} color={INK} anchor="start" o={lit * (1 - signsOut)}>
          {EVIDENCE[i] >= 0 ? '+' : '−'}
        </Label>,
      );
    }
  }

  // ── the turn being read, and its two copies ──
  const cx = bx(COOL);
  const cx0 = lerp(cx, 640, lift);
  const cy0 = lerp(RY, CY, lift);
  const cr0 = lerp(RB, CR, lift);
  const copies = [];
  if (lift > 0.01) {
    for (const side of [-1, 1] as const) {
      const x = lerp(cx0, side < 0 ? LX : RX, split);
      copies.push(
        <Bead key={side} id={ID} x={x} y={cy0 + bob(side * 3) * lift} r={cr0} o={1} hot={plus * (side > 0 ? 1 : 0.85)} num={COOL + 1} numO={side > 0 ? lift : clamp(split * 4)} />,
      );
    }
  }
  const slip = s.get(scene.slip);
  const open = s.get(scene.open);
  const noteX = lerp(RX + 44, RX, open);
  const noteY = lerp(CY - 46, 118, open);
  const capO = s.get(scene.cap);

  // ── the words of the action and their sparks ──
  const chips = s.get(scene.chips);
  const pieces = s.get(scene.pieces);
  const sparkUp = s.get(scene.sparkUp);
  const sparkDown = s.get(scene.sparkDown);
  const gather = s.get(scene.gather);
  const absorb = s.get(scene.absorb);
  const gap = lerp(0, 18, pieces);
  const widths = PIECES.map(chipW);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (PIECES.length - 1);
  let run = 640 - total / 2;
  const chipX = widths.map((w) => {
    const c = run + w / 2;
    run += w + gap;
    return c;
  });
  const chipTop = CHIP_Y - CHIP_H / 2;
  const chipBot = CHIP_Y + CHIP_H / 2;
  let stack = 0;
  const stacked = SPARK.map((v) => {
    const from = stack;
    stack += v;
    return from;
  });
  const sparkEls = [];
  if (chips > 0.01 && absorb < 0.99) {
    for (let i = 0; i < PIECES.length; i++) {
      const v = SPARK[i];
      const grown = v > 0 ? sparkUp : sparkDown;
      if (grown <= 0.01) continue;
      const g0 = clamp(gather * 1.4 - i * 0.1);
      const x = lerp(chipX[i], 640, g0);
      const y0 = lerp(lerp(v > 0 ? chipTop : chipBot, chipTop - stacked[i], g0), CY, absorb);
      const y1 = y0 - v * grown * (1 - absorb);
      const col = v > 0 ? ACCENT : BAD;
      sparkEls.push(
        <g key={i}>
          <line x1={x} y1={y0} x2={x} y2={y1} stroke={col} strokeWidth={lerp(6, 22, g0)} strokeLinecap="round" opacity={0.9 * (1 - absorb)} />
          <circle cx={x} cy={y1} r={6} fill={col} opacity={grown * (1 - g0)} />
        </g>,
      );
    }
  }
  const colTop = chipTop - stack;

  // ── the gauge ──
  const grow = s.get(scene.grow);
  const needleIn = s.get(scene.needleIn);
  const belief = beliefAt(step);
  const gU = gaugeU(belief, logm) * needleIn;
  const startU = gaugeU(B_START, logm);
  const linTicks: [number, string][] = [
    [0, '0%'],
    [0.5, '50%'],
    [1, '100%'],
  ];
  const logTicks: [number, string][] = [
    [0.1, '10%'],
    [0.5, '50%'],
    [0.9, '90%'],
  ];

  // the steps: each turn's before (hollow) and after (filled) marks, joined, in its own lane
  const laneEls = [];
  if (step > 0.01 && lanesOut < 0.99) {
    for (let k = 1; k <= LANES; k++) {
      const p = clamp(step - (k - 1));
      if (p <= 0) continue;
      const y0 = gy(gaugeU(BELIEF[k - 1], logm));
      const y1 = gy(gaugeU(lerp(BELIEF[k - 1], BELIEF[k], p), logm));
      const col = CREDIT[k - 1] >= 0 ? ACCENT : COLD;
      const x = laneX(k);
      laneEls.push(
        <g key={k} opacity={(1 - lanesOut) * clamp(p * 3)}>
          <line x1={x} y1={y0} x2={x} y2={y1} stroke={col} strokeWidth={4} strokeLinecap="round" />
          <circle cx={x} cy={y0} r={5.5} fill="#0b0d12" stroke={col} strokeWidth={2.5} />
          <circle cx={x} cy={y1} r={5.5} fill={col} />
        </g>,
      );
    }
  }
  const lblX = s.get(scene.lblX);
  const creditLbl = s.get(scene.creditLbl) * (1 - lanesOut);

  // evidence blocks on the log-odds scale, stacked from the starting belief: each decayed by gamma per turn since
  const blocks = s.get(scene.blocks);
  const blockEls = [];
  if (blocks > 0.01) {
    const k = Math.min(TURNS, Math.floor(step + 0.001));
    const fr = clamp(step - k);
    let acc = logit(B_START);
    for (let j = 0; j < k; j++) {
      // during a step, the older blocks shrink to 95% as the new one arrives
      const h = EVIDENCE[j] * Math.pow(GAMMA, k - 1 - j + fr);
      const yA = GBOT - (acc + LOGIT_SPAN) * LOG_PX;
      acc += h;
      const yB = GBOT - (acc + LOGIT_SPAN) * LOG_PX;
      blockEls.push(
        <rect key={j} x={GX + 44} y={Math.min(yA, yB)} width={48} height={Math.max(2, Math.abs(yB - yA))} rx={3} fill={h >= 0 ? ACCENT : COLD} stroke="#0b0d12" strokeWidth={1.5} opacity={blocks} />,
      );
    }
    if (fr > 0.01 && k < TURNS) {
      const h = EVIDENCE[k] * fr;
      const yA = GBOT - (acc + LOGIT_SPAN) * LOG_PX;
      const yB = GBOT - (acc + h + LOGIT_SPAN) * LOG_PX;
      blockEls.push(
        <rect key="new" x={GX + 44} y={Math.min(yA, yB)} width={48} height={Math.max(2, Math.abs(yB - yA))} rx={3} fill={h >= 0 ? ACCENT : COLD} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.5} opacity={blocks} />,
      );
    }
  }

  // ── the zoomed look at turn 3 ──
  const inset = s.get(scene.inset);
  const sliver = s.get(scene.sliver);
  const drop = s.get(scene.drop);
  const dips = s.get(scene.dips);
  const fadeTop = I_TOP + FADE_PX;
  const newTop = fadeTop - NEW_PX;

  const critic = s.get(scene.critic);
  const extra = s.get(scene.extra);
  const band = s.get(scene.band);
  const bandC = (bx(0) + bx(TURNS - 1)) / 2;
  const bandW = lerp(0, bx(TURNS - 1) - bx(0) + 40, band);
  const keyUp = s.get(scene.keyUp);
  const keyDown = s.get(scene.keyDown);

  return (
    <g>
      <Defs id={ID} />
      <Lamp id={ID} x={640} y={lampY} o={clamp((lampY + 110) / 140)} light={lampLight} floor={RY + 40} />

      {/* the method's name */}
      <Label x={640} y={92} size={34} weight={700} o={s.get(scene.name)}>
        AgentOPSD
      </Label>
      <Label x={640} y={126} size={24} color={DIM} weight={500} o={s.get(scene.expand)}>
        OPSD: on-policy self-distillation
      </Label>

      {/* the key to the beads' colors */}
      <g opacity={Math.max(keyUp, keyDown)}>
        <g opacity={keyUp}>
          <Bead id={ID} x={1010} y={100} r={13} o={1} hot={1} />
          <Label x={1034} y={109} size={26} anchor="start">
            belief up
          </Label>
        </g>
        <g opacity={keyDown}>
          <Bead id={ID} x={1010} y={142} r={13} o={1} cold={1} />
          <Label x={1034} y={151} size={26} anchor="start">
            belief down
          </Label>
        </g>
      </g>

      {/* the band that hints how gently the scores are used */}
      {band > 0.01 && (
        <g opacity={band}>
          <rect x={bandC - bandW / 2 - 20} y={RY - 50} width={bandW + 40} height={96} rx={48} fill={LAMP} opacity={0.06} />
          <rect x={bandC - bandW / 2 - 20} y={RY - 50} width={bandW + 40} height={96} rx={48} fill="none" stroke={LAMP} strokeOpacity={0.65} strokeWidth={2} />
        </g>
      )}

      {beads}
      {signs}

      {/* the hint, rereading the attempt */}
      {reread > 0.01 && reread < 0.99 && (
        <Note x={sweep(reread)} y={RY - 64} w={56} h={26} o={clamp(Math.min(reread * 8, (1 - reread) * 8))} rot={8} />
      )}

      {/* the names of the two beads that matter, on the ribbon from the first frame */}
      <Label x={bx(BATH)} y={NAME_Y} size={24} color={DIM} o={names * ribO}>
        {BEAD_NAMES[BATH]}
      </Label>
      <Label x={bx(COOL)} y={NAME_Y + 12 * Math.max(swell, sized) * (1 - lift)} size={24} color={INK} o={names * ribO}>
        {BEAD_NAMES[COOL]}
      </Label>
      <Label x={bx(BATH)} y={RY - 52} size={24} color={INK} o={s.get(scene.bathLbl)}>
        small step
      </Label>
      <Label x={bx(COOL)} y={RY - 62 - 12 * swell} size={26} weight={700} color={ACCENT} o={s.get(scene.coolLbl) * (1 - sized)}>
        big jump
      </Label>
      <Example x={bx(5.5)} y={RY - 110} o={Math.max(s.get(scene.bathLbl), s.get(scene.coolLbl)) * (1 - sized)} />

      {/* the gauge */}
      <Gauge id={ID} x={GX} top={GTOP} bot={GBOT} value={gU} grow={grow} o={grow > 0 ? 1 : 0} needle={needleIn} fill={needleIn} />
      {grow > 0.5 && (
        <g opacity={clamp(grow * 2 - 1)}>
          <Label x={GX} y={GTOP - 26} size={28} color={GAUGE}>
            belief
          </Label>
          {linTicks.map(([u, t]) => (
            <g key={t} opacity={1 - clamp(logm * 1.6)}>
              <line x1={GX - 20} y1={gy(u)} x2={GX - 13} y2={gy(u)} stroke={GAUGE} strokeWidth={2} />
              <Label x={GX - 26} y={gy(u) + 8} size={22} anchor="end" color={DIM} weight={500}>
                {t}
              </Label>
            </g>
          ))}
          {logTicks.map(([p, t]) => (
            <g key={t} opacity={clamp(logm * 1.6 - 0.6)}>
              <line x1={GX - 20} y1={gy(gaugeU(p, logm))} x2={GX - 13} y2={gy(gaugeU(p, logm))} stroke={GAUGE} strokeWidth={2} />
              <Label x={GX - 26} y={gy(gaugeU(p, logm)) + 8} size={22} anchor="end" color={DIM} weight={500}>
                {t}
              </Label>
            </g>
          ))}
        </g>
      )}
      <Label x={GX + 54} y={GTOP - 26} size={28} anchor="start" color={GAUGE} weight={700} o={s.get(scene.logLbl)}>
        log-odds scale
      </Label>

      {/* where the belief starts: the group from chapter one */}
      <g opacity={s.get(scene.startLbl)}>
        <line x1={GX + 36} y1={gy(startU)} x2={GX + 60} y2={gy(startU)} stroke={GAUGE} strokeWidth={2} />
        <Label x={GX + 70} y={gy(startU) + 9} size={28} anchor="start" color={INK}>
          starts at: group won 4 of 8
        </Label>
        <Example x={GX + 70} y={gy(startU) + 40} anchor="start" />
      </g>

      {/* each turn's step: before and after, joined; that is its credit */}
      {laneEls}
      <g opacity={creditLbl}>
        <Label x={lblX} y={236} size={32} anchor="start" color={ACCENT} weight={800} o={s.get(scene.creditWord)}>
          credit
        </Label>
        <Label x={lblX} y={268} size={24} anchor="start" color={INK} weight={500}>
          = how far the belief moved
        </Label>
      </g>

      {/* the zoomed look: older evidence fades by more than turn 3's small plus */}
      {inset > 0.01 && (
        <g opacity={inset}>
          <line x1={bx(TAKE) + 10} y1={RY - RB - 8} x2={IX - IW / 2 - 8} y2={I_BASE - 6} stroke={DIM} strokeWidth={1.5} strokeDasharray="3 6" />
          {/* the pile of older evidence, cut off below */}
          <rect x={IX - IW / 2} y={fadeTop} width={IW} height={I_BASE - fadeTop} fill="#3a4152" stroke={SLATE} strokeWidth={1.5} />
          <path d={`M${IX - IW / 2 - 4},${I_BASE} l12,-8 l12,8 l12,-8 l12,8 l12,-8 l12,8 l8,-5`} fill="none" stroke="#0b0d12" strokeWidth={6} />
          {/* its fading top */}
          <rect x={IX - IW / 2} y={I_TOP} width={IW} height={FADE_PX} fill={sliver > 0.05 ? BAD : '#3a4152'} stroke={SLATE} strokeWidth={1.5} opacity={1 - clamp(sliver * 1.6 - 0.6)} />
          <line x1={IX - IW / 2 - 18} y1={I_TOP} x2={IX + IW / 2 + 18} y2={I_TOP} stroke={INK} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="6 5" />
          {/* turn 3's new evidence, dropping on top */}
          {drop > 0.01 && (
            <rect x={IX - IW / 2} y={lerp(I_TOP - 90, newTop, drop)} width={IW} height={NEW_PX} fill={ACCENT} stroke="#0b0d12" strokeWidth={1} opacity={drop} />
          )}
          <Label x={IX - IW / 2 - 18} y={I_BASE - 36} size={26} anchor="end" color={INK}>
            older evidence
          </Label>
          <Label x={IX + IW / 2 + 18} y={I_TOP + FADE_PX * 0.5 + 9} size={26} anchor="start" color={BAD} weight={700} o={sliver * (1 - drop)}>
            fades
          </Label>
          <Label x={IX + IW / 2 + 18} y={newTop + 8} size={26} anchor="start" color={ACCENT} weight={700} o={drop}>
            + new
          </Label>
          <Label x={IX + IW / 2 + 18} y={I_TOP - 14} size={22} anchor="start" color={DIM} weight={500} o={drop}>
            before
          </Label>
          <Label x={IX} y={I_TOP - 50} size={28} weight={700} color={COLD} o={dips}>
            net: belief dips
          </Label>
          <Example x={IX} y={I_BASE + 34} text="turn 3, zoomed in: an example" />
        </g>
      )}

      {/* evidence adds on; older blocks keep 95% */}
      {blockEls}
      <Label x={GX + 112} y={gy(gaugeU(B_START, 1)) + 8} size={26} anchor="start" color={INK} o={blocks * (1 - s.get(scene.formula))}>
        evidence, added up
      </Label>
      <g opacity={s.get(scene.formula)}>
        <Label x={GX + 122} y={210} size={30} anchor="start" weight={700}>
          total = <tspan fill={LAMP}>0.95</tspan> × old total + new evidence
        </Label>
        <Label x={GX + 122} y={246} size={24} anchor="start" color={DIM} weight={500}>
          older evidence keeps 95% each turn
        </Label>
      </g>

      {/* the read-twice stage */}
      {copies}
      <Label x={LX} y={140} size={28} o={s.get(scene.twice)}>
        same model, read twice
      </Label>
      <Label x={LX} y={CY + CR + 42} size={28} color={DIM} o={s.get(scene.asIs) * split}>
        as is
      </Label>
      {/* the hint: a slip that opens into a note */}
      <Note x={noteX} y={noteY} w={lerp(56, 330, open)} h={lerp(26, 84, open)} o={slip} rot={lerp(12, 0, open)}>
        <text x={noteX} y={noteY - 4} textAnchor="middle" fontFamily={MONO} fontSize={24} fill="#3b2f19" opacity={s.get(scene.noteText)}>
          cool it in the fridge
        </text>
        <text x={noteX} y={noteY + 28} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#8a4b2a" opacity={s.get(scene.noteText) * s.get(scene.train)}>
          training only
        </text>
      </Note>
      <Label x={RX} y={CY + CR + 42} size={26} color={LAMP} o={s.get(scene.train) * (1 - open)}>
        hint: training only
      </Label>
      <Example x={RX - 180} y={124} anchor="end" o={s.get(scene.noteText)} />
      {capO > 0.01 && (
        <g opacity={capO} transform={`translate(${RX} ${CY - CR + 4}) scale(${0.6 + 0.4 * capO})`}>
          <path d="M-46,-6 L0,-24 L46,-6 L0,12 Z" fill="#1d2230" stroke={INK} strokeWidth={2} />
          <path d="M-24,4 L-24,16 Q0,28 24,16 L24,4" fill="#1d2230" stroke={INK} strokeWidth={2} />
          <path d="M0,-6 L36,4 L36,26" fill="none" stroke={LAMP} strokeWidth={2.5} />
          <circle cx={36} cy={28} r={4} fill={LAMP} />
        </g>
      )}
      <Label x={RX} y={CY + CR + 42} size={30} weight={700} o={capO}>
        self-teacher
      </Label>

      {/* the agent's text, in pieces */}
      {chips > 0.01 &&
        PIECES.map((p, i) => (
          <g key={p} opacity={chips * (1 - clamp(gather * 1.5))}>
            <rect x={chipX[i] - widths[i] / 2} y={chipTop} width={widths[i]} height={CHIP_H} rx={8} fill="#1a1f2b" stroke={SLATE} strokeOpacity={0.7} />
            <text x={chipX[i]} y={CHIP_Y + 8} textAnchor="middle" fontFamily={MONO} fontSize={24} fill={INK}>
              {p}
            </text>
          </g>
        ))}
      <g opacity={s.get(scene.chipLbl) * (1 - clamp(gather * 1.5))}>
        <Label x={640} y={chipBot + 50} size={26} color={INK} weight={500}>
          pieces of the action text
        </Label>
        <Label x={640} y={chipBot + 78} size={20} color={DIM} weight={500} italic>
          real pieces can be parts of words
        </Label>
      </g>
      {sparkEls}
      <g opacity={s.get(scene.gapLbl)}>
        <Label x={640} y={chipTop - 84} size={28}>
          gap per piece
        </Label>
        <Example x={640} y={chipTop - 112} o={sparkUp} />
      </g>
      <g opacity={s.get(scene.evid)}>
        <Label x={612} y={colTop + 40} size={30} anchor="end" weight={700} color={ACCENT}>
          evidence
        </Label>
        <Label x={612} y={colTop + 72} size={24} anchor="end" color={DIM}>
          = sum of gaps
        </Label>
      </g>
      <Label x={640} y={colTop - 14} size={44} weight={700} color={ACCENT} o={plus * s.get(scene.evid)}>
        +
      </Label>

      {/* no critic, no extra attempts */}
      {critic > 0.01 && (
        <g opacity={critic}>
          <circle cx={1060} cy={230 - 20 * (1 - critic)} r={70} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="9 8" />
          <Label x={1060} y={222 - 20 * (1 - critic)} size={26} color={DIM}>
            critic
          </Label>
          <Label x={1060} y={248 - 20 * (1 - critic)} size={20} color={DIM} weight={500}>
            a second network
          </Label>
          <Strike x0={985} y0={165} x1={1135} y1={295} u={s.get(scene.criticX)} />
        </g>
      )}
      {extra > 0.01 && (
        <g opacity={extra}>
          {[0, 1].map((k) => (
            <g key={k}>
              {Array.from({ length: 8 }, (_, i) => (
                <circle key={i} cx={bx(i)} cy={250 + k * 46} r={RB * 0.55} fill="none" stroke={DIM} strokeWidth={1.5} strokeDasharray="4 4" />
              ))}
            </g>
          ))}
          <Strike x0={bx(0) - 20} y0={273} x1={bx(7) + 20} y1={273} u={s.get(scene.extraX)} />
        </g>
      )}
      <Label x={1060} y={346} size={28} o={s.get(scene.noCritic)}>
        no critic
      </Label>
      <Label x={bx(3.5)} y={200} size={28} o={s.get(scene.noExtra)}>
        no extra attempts
      </Label>
      <Label x={bx(5.5)} y={RY - 62} size={28} color={LAMP} o={s.get(scene.readLbl)}>
        extra reading
      </Label>

      {/* every turn has a score */}
      <Label x={bx(5.5)} y={RY - 150} size={34} weight={700} o={s.get(scene.scoreLbl)}>
        every turn has a score
      </Label>
      <Label x={bx(5.5)} y={RY - 112} size={24} color={DIM} weight={500} o={s.get(scene.scoreLbl)}>
        bigger bead = belief moved more
      </Label>
    </g>
  );
}
export const vizScene = () => scene;
