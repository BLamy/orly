// Five Doors, chapter 3: the week ring hands over to an example pull request, PR #128. GitHub opens the door: the app is
// installed, a version parks until the preview deploys, the journeys run on the preview, the check ends in a colour, and
// the bug is tagged and filed. The loop now closes per pull request, inside the staging ring.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-3.voice.json';
import {
  BugCard,
  BugIcon,
  Dust,
  EnvTag,
  Glow,
  JOURNEY_REL,
  Journey,
  K,
  PROD_DAY,
  PROD_HOUR,
  Pill,
  QADot,
  RecStrip,
  Switch,
  T,
  Tick,
  Cross,
  WeekRing,
  along,
  arcPath,
  clamp01,
  envTagW,
  lerp,
  popS,
  ringAngle,
  seg,
  smooth,
  stag,
  typed,
  vertexU,
} from './cast';

const voice = voiceTrack(recording);
const D = voice.duration;

// ------------------------------------------------------------------ geometry

// the week ring, where chapter 2 left it
const RC = { x: 380, y: 338 };
const R = 196;
const BAND = 48;
interface RingT {
  x: number;
  y: number;
  k: number;
}
const RING_HOME: RingT = { x: 0, y: 0, k: 1 };
const RING_CORNER: RingT = { x: 124 - RC.x, y: 176 - RC.y, k: 0.33 };
const RING_BIG: RingT = { x: 1010 - RC.x, y: 290 - RC.y, k: 0.7 };
const PER_DAY = 72;
const BAR_X = 716;

// the pull request page
const PR = { x: 236, y: 96, w: 540, h: 440 };
const COMMIT_Y = PR.y + 150;
const CHECK_Y = PR.y + 210;
const COMMENT = { x: PR.x + 30, y: PR.y + 244, w: PR.w - 60, h: 120 };
const MERGE_Y = PR.y + PR.h - 52;
const SLOT = { x: PR.x + 30, y: MERGE_Y - 26, w: 300, h: 52 };
const MERGE = { x: PR.x + 350, y: MERGE_Y - 26, w: 160, h: 52 };

// the right column
const RX = 812;
const RW = 420;
const REPO = { x: RX, y: 140, w: RW, h: 250 };
const SENDERS = ['Vercel', 'Netlify', 'your own workflow'];
const SEND_Y = (i: number) => 156 + i * 62;
const GH = { x: 1090, y: 178, w: 140, h: 64 };
const GATE = { x: 1040, y: 404 };
const PREV = { x: RX, y: 210, w: RW, h: 250 };
const JPTS: [number, number][] = JOURNEY_REL.map(([x, y]) => [PREV.x + 40 + x * 0.44, PREV.y + 170 + y * 0.6]);
const JVU = JPTS.map((_, i) => vertexU(JPTS, i));
const TRACKERS = ['GitHub Issues', 'Linear', 'Jira'];
const TRK_W = ['GitHub Issues', 'Linear', 'Jira'].map((n) => n.length * 12 + 34);
const TRK_X = [RX + TRK_W[0] / 2, RX + TRK_W[0] + 18 + TRK_W[1] / 2, RX + TRK_W[0] + TRK_W[1] + 36 + TRK_W[2] / 2];
const TRK_Y = 486;
const LANE_Y = 330;
const LANE = [
  { x: RX + 30, label: 'commit', c: K.white },
  { x: RX + 150, label: 'preview test', c: K.prevHi },
  { x: RX + 278, label: 'merge', c: K.white },
  { x: RX + 390, label: 'staging', c: K.stageHi },
];

// ------------------------------------------------------------------ timeline

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const life = ch('life');
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  const ringT = tl.channel<RingT>('ring place', RING_HOME);
  const ringO = ch('ring o', 1);
  const ringLbl = ch('ring labels', 1);
  const greenArc = ch('green arc', 1);
  const amberArc = ch('amber arc', 1);
  const carry = ch('chapter 2 numbers', 1);
  const tags = ch('env tags', 1);
  const laneA = ch('merge lane');
  const nightBug = ch('night bug');
  const merged = ch('merged chip');
  const laneL = ch('lane label');
  const laneOut = ch('lane out');

  const pr = ch('pr page');
  const grow = ch('pr page grows');
  const slotHi = ch('slot highlight');
  const beforeL = ch('before label');
  const repo = ch('repo');
  const app = ch('app');
  const installed = ch('installed');
  const prSwitch = ch('pr testing switch');
  const switchRow = ch('switch row');
  const repoOut = ch('repo out');
  const commit = ch('commit');
  const version = ch('version tag');
  const versionL = ch('version label');
  const check = ch('check row');
  const waitingL = ch('waiting');
  const park = ch('park');
  const senders = ch('senders');
  const ghBox = ch('github box');
  const flash = ch('sender flash', -1);
  const notice = ch('notice');
  const sendersOut = ch('senders out');
  const address = ch('address');
  const gateOpen = ch('gate open');
  const roll = ch('version rolls');
  const prev = ch('preview card');
  const jDraw = ch('preview journey');
  const jRun = ch('preview run');
  const prevOut = ch('preview out');
  const comment = ch('comment');
  const commentRows = ch('comment rows');
  const red = ch('check red');
  const badges = ch('badges');
  const grey = ch('grey badge');
  const approve = ch('require approval');
  const green = ch('green');
  const badgesOut = ch('badges out');
  const bug = ch('bug card');
  const prChip = ch('pr chip');
  const filing = ch('issue filing');
  const trk = ch('trackers');
  const copy = ch('copy');
  const bugOut = ch('bug out');
  const lane = ch('final lane');
  const prRing = ch('pr ring');
  const prRingL = ch('pr ring label');
  const stagingL = ch('staging label');
  const bigL = ch('big ring labels');
  const commentOut = ch('comment out');

  // line 0
  tl.tween(carry, 0, { at: 0.5, dur: 0.6, ease: ease.move });
  tl.tween(laneA, 1, { at: voice.on(0, 'but') - 0.1, dur: 0.9, ease: ease.draw });
  tl.tween(nightBug, 1, { at: voice.on(0, 'found at night'), dur: 0.7, ease: ease.linear });
  tl.tween(merged, 1, { at: voice.on(0, 'already merged'), dur: 0.5, ease: ease.linear });
  tl.tween(laneL, 1, { at: voice.on(0, 'merged'), dur: 0.5, ease: ease.enter });
  const t0 = voice.on(0, 'testing each');
  tl.tween(laneOut, 1, { at: t0 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(ringT, RING_CORNER, { at: t0 - 0.3, dur: 1.2, ease: ease.move });
  tl.tween(ringLbl, 0, { at: t0 - 0.3, dur: 0.4, ease: ease.move });
  tl.tween(greenArc, 0, { at: t0 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(tags, 0, { at: t0 - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(pr, 1, { at: t0, dur: 1.0, ease: ease.move });
  tl.tween(stagingL, 1, { at: t0 + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(slotHi, 1, { at: voice.on(0, 'before it lands'), dur: 0.4, ease: ease.enter });
  tl.tween(beforeL, 1, { at: voice.on(0, 'before it lands'), dur: 0.4, ease: ease.enter });
  tl.tween(slotHi, 0, { at: voice.end(0) + 1.2, dur: 0.6, ease: ease.move });
  tl.tween(beforeL, 0, { at: voice.at(1) + 1.5, dur: 0.5, ease: ease.move });

  // line 1
  tl.tween(repo, 1, { at: voice.at(1) - 0.3, dur: 0.6, ease: ease.enter });
  tl.tween(app, 1, { at: voice.on(1, 'Install'), dur: 1.1, ease: ease.move });
  tl.tween(installed, 1, { at: voice.on(1, 'Github App'), dur: 0.4, ease: ease.linear });
  tl.tween(switchRow, 1, { at: voice.on(1, 'pull request testing'), dur: 0.4, ease: ease.enter });
  tl.tween(prSwitch, 1, { at: voice.on(1, 'Github events') - 0.05, dur: 0.5, ease: ease.move });

  // line 2
  tl.tween(grow, 0.44, { at: voice.on(2, 'opens') - 0.5, dur: 0.8, ease: ease.move });
  tl.tween(commit, 1, { at: voice.on(2, 'opens'), dur: 0.6, ease: ease.linear });
  tl.tween(version, 1, { at: voice.on(2, 'records'), dur: 0.5, ease: ease.linear });
  tl.tween(versionL, 1, { at: voice.on(2, 'version'), dur: 0.4, ease: ease.enter });
  tl.tween(check, 1, { at: voice.on(2, 'posts a check'), dur: 0.5, ease: ease.enter });
  tl.tween(waitingL, 1, { at: voice.on(2, 'waiting'), dur: 0.5, ease: ease.linear });

  // line 3
  tl.tween(repoOut, 1, { at: voice.at(3) - 0.4, dur: 0.6, ease: ease.move });
  tl.tween(versionL, 0, { at: voice.at(3) - 0.4, dur: 0.3, ease: ease.move });
  tl.tween(park, 1, { at: voice.on(3, 'version') , dur: 1.0, ease: ease.move });
  tl.tween(ghBox, 1, { at: voice.on(3, 'Github') - 0.05, dur: 0.5, ease: ease.enter });
  ['Vercel', 'Netlify', 'your own workflow'].forEach((w, i) => {
    tl.tween(senders, i + 1, { at: voice.on(3, w) - 0.05, dur: 0.4, ease: ease.linear });
    tl.set(flash, i, voice.on(3, w));
  });
  tl.set(flash, -1, voice.end(3) + 0.3);
  tl.tween(notice, 1, { at: voice.on(3, 'Vercel'), dur: voice.end(3) - voice.on(3, 'Vercel'), ease: ease.linear });
  tl.tween(notice, 2, { at: voice.end(3) + 0.1, dur: 0.9, ease: ease.move });

  // line 4
  tl.tween(address, 1, { at: voice.on(4, 'carries'), dur: 0.9, ease: ease.linear });
  tl.tween(sendersOut, 1, { at: voice.on(4, 'preview address'), dur: 0.5, ease: ease.move });
  tl.tween(gateOpen, 1, { at: voice.on(4, 'and QA') - 0.1, dur: 0.5, ease: ease.move });
  tl.tween(roll, 1, { at: voice.on(4, 'and QA') + 0.2, dur: 0.8, ease: ease.move });
  tl.tween(prev, 1, { at: voice.on(4, 'runs your'), dur: 0.7, ease: ease.move });
  tl.tween(jDraw, 1, { at: voice.on(4, 'journeys'), dur: 0.8, ease: ease.draw });
  tl.tween(jRun, 1, { at: voice.on(4, 'against it'), dur: 3.2, ease: ease.linear });

  // line 5
  tl.tween(grow, 1, { at: voice.on(5, 'One comment') - 0.4, dur: 0.7, ease: ease.move });
  tl.tween(comment, 1, { at: voice.on(5, 'One comment') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(commentRows, 3, { at: voice.on(5, 'updates'), dur: 1.4, ease: ease.linear });
  tl.tween(prevOut, 1, { at: voice.on(5, 'The check') - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(badges, 1, { at: voice.on(5, 'The check') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(red, 1, { at: voice.on(5, 'red'), dur: 0.4, ease: ease.linear });
  tl.tween(grey, 1, { at: voice.on(5, 'neutral'), dur: 0.4, ease: ease.linear });
  tl.tween(approve, 1, { at: voice.on(5, 'require approval'), dur: 0.5, ease: ease.move });
  tl.tween(green, 1, { at: voice.on(5, 'require approval'), dur: 0.5, ease: ease.linear });

  // line 6
  tl.tween(badgesOut, 1, { at: voice.at(6) - 0.4, dur: 0.5, ease: ease.move });
  tl.tween(commentOut, 1, { at: voice.at(6) - 0.4, dur: 0.4, ease: ease.move });
  tl.tween(grow, 0.44, { at: voice.at(6) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(bug, 1, { at: voice.at(6), dur: 0.8, ease: ease.move });
  tl.tween(prChip, 1, { at: voice.on(6, 'tagged'), dur: 0.5, ease: ease.linear });
  tl.tween(filing, 1, { at: voice.on(6, 'issue filing'), dur: 0.5, ease: ease.move });
  tl.tween(trk, 3, { at: voice.on(6, 'Github,'), dur: voice.on(6, 'Jira') + 0.3 - voice.on(6, 'Github,'), ease: ease.linear });
  tl.tween(copy, 1, { at: voice.on(6, 'land in'), dur: 0.9, ease: ease.move });

  // line 7
  const a7 = voice.at(7);
  tl.tween(bugOut, 1, { at: a7 - 0.5, dur: 0.5, ease: ease.move });
  tl.tween(ringO, 0, { at: a7 - 0.5, dur: 0.3, ease: ease.linear });
  tl.set(ringT, { ...RING_BIG, k: RING_BIG.k * 0.6 }, a7 - 0.2);
  tl.tween(ringO, 1, { at: a7 - 0.2, dur: 0.4, ease: ease.linear });
  tl.tween(ringT, RING_BIG, { at: a7 - 0.2, dur: 0.9, ease: ease.move });
  tl.tween(stagingL, 0, { at: a7 - 0.3, dur: 0.3, ease: ease.move });
  tl.tween(bigL, 1, { at: a7 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(prRing, 1, { at: voice.on(7, 'closes'), dur: 1.0, ease: ease.draw });
  tl.tween(prRingL, 1, { at: voice.on(7, 'per pull request'), dur: 0.4, ease: ease.enter });

  return {
    tl, life, ringT, ringO, ringLbl, greenArc, amberArc, carry, tags, laneA, nightBug, merged, laneL, laneOut,
    pr, grow, slotHi, beforeL, repo, app, installed, prSwitch, switchRow, repoOut, commit, version, versionL, check, waitingL,
    park, senders, ghBox, flash, notice, sendersOut, address, gateOpen, roll, prev, jDraw, jRun, prevOut,
    comment, commentRows, red, badges, grey, approve, green, badgesOut,
    bug, prChip, filing, trk, copy, bugOut, lane, prRing, prRingL, stagingL, bigL, commentOut,
  };
}
const scene = buildScene();

// ------------------------------------------------------------------ render

export function Render({ s }: { s: SceneState }) {
  const v = scene;
  const life = s.get(v.life);
  const rt = s.get(v.ringT);
  const ringTransform = `translate(${RC.x + rt.x},${RC.y + rt.y}) scale(${rt.k}) translate(${-RC.x},${-RC.y})`;
  const ringK = rt.k;
  const carry = s.get(v.carry);
  const prodA = ringAngle(PROD_DAY, PROD_HOUR);
  const friA = ringAngle(4, 21);
  const monA = ringAngle(7, 21);
  const ringCx = RC.x + rt.x;
  const ringCy = RC.y + rt.y;

  const prU = s.get(v.pr);
  const growU = s.get(v.grow);
  const prH = lerp(250, PR.h, growU);
  const mDy = prH - PR.h;
  const laneOut = s.get(v.laneOut);
  const laneA = s.get(v.laneA);

  // check status
  const red = s.get(v.red);
  const checkU = s.get(v.check);
  const waiting = s.get(v.waitingL);
  const statusColor = red > 0.5 ? K.bugHi : '#8da2be';

  // version tag position: on the commit, then parked at the gate, then through it
  const park = smooth(s.get(v.park));
  const roll = smooth(s.get(v.roll));
  const vx = lerp(lerp(PR.x + 196, GATE.x - 160, park), GATE.x + 40, roll);
  const vy = lerp(lerp(COMMIT_Y, GATE.y, park), PREV.y + 30, roll);
  const gateOpen = smooth(s.get(v.gateOpen));
  const sendersO = Math.max(s.get(v.ghBox), clamp01(s.get(v.senders))) * (1 - s.get(v.sendersOut));
  const flash = s.get(v.flash);
  const notice = s.get(v.notice);
  const prevO = s.get(v.prev) * (1 - s.get(v.prevOut));
  const jRun = s.get(v.jRun);
  const steps = JPTS.map((_, i) => ({
    tick: i < 4 ? clamp01((jRun * 1.02 - JVU[i]) * 20) * (jRun > 0 ? 1 : 0) : 0,
    cross: i === 4 ? clamp01((jRun - 0.985) * 60) : 0,
  }));
  const repoO = s.get(v.repo) * (1 - s.get(v.repoOut));
  const badgesO = s.get(v.badges) * (1 - s.get(v.badgesOut));
  const bugO = s.get(v.bug) * (1 - s.get(v.bugOut));
  const laneP = s.get(v.lane);

  return (
    <g>
      <Dust life={life} />

      {/* the week ring, where chapter 2 left it, then in the corner */}
      <g transform={ringTransform} opacity={s.get(v.ringO)}>
        <Glow x={RC.x} y={RC.y} r={R * 1.25} color={K.stage} o={0.25} />
        <WeekRing cx={RC.x} cy={RC.y} r={R} band={BAND} labels={s.get(v.ringLbl)} prodTick={clamp01((ringK - 0.9) * 10)} stageTicks={[1, 1, 1, 1, 1]} life={life} />
        {s.get(v.greenArc) > 0.004 && (
          <path d={arcPath(RC.x, RC.y, R + 20, prodA, prodA + 359.9)} fill="none" stroke={K.prodHi} strokeWidth={9} strokeLinecap="round" opacity={s.get(v.greenArc)} />
        )}
        <path d={arcPath(RC.x, RC.y, R + 40, friA, monA)} fill="none" stroke={K.stage} strokeOpacity={0.3} strokeWidth={24} strokeLinecap="round" />
        <path d={arcPath(RC.x, RC.y, R + 40, friA, monA)} fill="none" stroke={K.stageHi} strokeWidth={10 / Math.max(0.6, ringK)} strokeLinecap="round" />
        {/* the pull-request ring inside it */}
        {s.get(v.prRing) > 0.004 && (
          <g>
            <circle cx={RC.x} cy={RC.y} r={R - BAND - 40} fill={K.prev} opacity={0.12 * s.get(v.prRing)} />
            <path d={arcPath(RC.x, RC.y, R - BAND - 40, -90, -90 + 359.9 * s.get(v.prRing))} fill="none" stroke={K.prevHi} strokeWidth={26} strokeLinecap="round" />
          </g>
        )}
      </g>
      <g opacity={carry}>
        <T x={RC.x} y={RC.y - 4} size={26} color={K.white} anchor="middle" weight={600}>
          Fri 9 pm → Mon 9 pm
        </T>
        <T x={RC.x} y={RC.y + 44} size={40} color={K.stageHi} anchor="middle" weight={800}>
          = 3 days
        </T>
        <T x={BAR_X} y={212} size={28} color={K.prodHi} weight={700}>
          Production
        </T>
        <T x={BAR_X + 168} y={212} size={28} color={K.white} weight={700}>
          up to 7 days
        </T>
        <rect x={BAR_X} y={232} width={7 * PER_DAY} height={44} rx={8} fill={K.prod} />
        <T x={BAR_X} y={336} size={28} color={K.stageHi} weight={700}>
          Staging
        </T>
        <T x={BAR_X + 124} y={336} size={28} color={K.white} weight={700}>
          up to 3 days
        </T>
        <rect x={BAR_X} y={356} width={3 * PER_DAY} height={44} rx={8} fill={K.stage} />
      </g>
      <T x={ringCx} y={ringCy + R * ringK + 54 * ringK + 30} size={22} color={K.stageHi} anchor="middle" o={s.get(v.stagingL)} weight={700}>
        staging
      </T>
      <T x={ringCx} y={ringCy + R * ringK + 54 * ringK + 56} size={20} color={K.stageHi} anchor="middle" o={s.get(v.stagingL)} weight={600}>
        weekday nights
      </T>
      <T x={ringCx} y={ringCy - 6} size={26} color={K.prevHi} anchor="middle" o={s.get(v.prRingL)} weight={800}>
        per pull
      </T>
      <T x={ringCx} y={ringCy + 26} size={26} color={K.prevHi} anchor="middle" o={s.get(v.prRingL)} weight={800}>
        request
      </T>
      <T x={ringCx + R * ringK * 0.78 + 30} y={ringCy - R * ringK * 0.78 - 16} size={26} color={K.stageHi} o={s.get(v.bigL)} weight={800}>
        staging
      </T>
      <T x={ringCx} y={ringCy + (R + 40) * ringK + 56} size={30} color={K.white} anchor="middle" o={s.get(v.bigL)} weight={800}>
        before staging
      </T>
      <g opacity={s.get(v.tags)}>
        <EnvTag x={56} y={70} env="prod" size={22} />
        <EnvTag x={716} y={70} env="stage" size={22} />
        <T x={716 + envTagW('stage', 22) + 14} y={78} size={22} color={K.white} mono weight={600}>
          0 21 * * 1-5
        </T>
      </g>

      {/* line 0: merged first, bug found later */}
      {laneA > 0.004 && laneOut < 1 && (
        <g opacity={1 - laneOut}>
          {/* main */}
          <line x1={700} y1={390} x2={700 + 520 * laneA} y2={390} stroke="#8da2be" strokeWidth={6} strokeLinecap="round" />
          <T x={700} y={430} size={22} color={K.muted} weight={700}>
            main
          </T>
          {/* the change, merging in */}
          <path d={`M720,300 C800,300 820,390 900,390`} fill="none" stroke={K.white} strokeWidth={5} strokeDasharray={`${260 * laneA} 300`} />
          <circle cx={720} cy={300} r={14} fill="#0b1220" stroke={K.white} strokeWidth={4} opacity={clamp01(laneA * 4)} />
          <T x={720} y={272} size={22} color={K.white} anchor="middle" o={clamp01(laneA * 4)} weight={600}>
            a change
          </T>
          {s.get(v.merged) > 0.004 && (
            <g transform={`translate(900,390) scale(${popS(s.get(v.merged))})`} opacity={clamp01(s.get(v.merged) * 2)}>
              <rect x={-58} y={-56} width={116} height={36} rx={9} fill={K.prev} />
              <T x={0} y={-31} size={20} color={K.white} anchor="middle" weight={800} ls={1}>
                MERGED
              </T>
              <circle r={10} fill={K.white} />
            </g>
          )}
          {s.get(v.nightBug) > 0.004 && (
            <g opacity={clamp01(s.get(v.nightBug) * 2)}>
              <line x1={1060} y1={350} x2={1060} y2={430} stroke={K.stageHi} strokeWidth={6} strokeLinecap="round" />
              <T x={1060} y={336} size={22} color={K.stageHi} anchor="middle" weight={700}>
                9 pm
              </T>
              <Glow x={1150} y={390} r={60 * popS(seg(s.get(v.nightBug), 0.3, 1))} color={K.bug} />
              <g transform={`translate(1150,390) scale(${1.4 * popS(seg(s.get(v.nightBug), 0.3, 1))})`}>
                <circle r={20} fill="#2a1418" stroke={K.bug} strokeWidth={2.5} />
                <BugIcon x={0} y={1} s={0.75} />
              </g>
            </g>
          )}
          <T x={960} y={500} size={28} color={K.white} anchor="middle" o={s.get(v.laneL)} weight={700}>
            merged first, bug found later
          </T>
        </g>
      )}

      {/* the pull request page */}
      {prU > 0.004 && (
        <g opacity={clamp01(prU * 1.6)} transform={`translate(0,${(1 - smooth(prU)) * 80})`}>
          <rect x={PR.x - 8} y={PR.y - 8} width={PR.w + 16} height={prH + 16} rx={26} fill={K.prev} opacity={0.06} />
          <rect x={PR.x} y={PR.y} width={PR.w} height={prH} rx={20} fill="#111827" stroke="#3b475f" strokeWidth={2} />
          <rect x={PR.x} y={PR.y} width={PR.w} height={92} rx={20} fill="#ffffff" opacity={0.03} />
          <T x={PR.x + 30} y={PR.y + 56} size={40} color={K.white} weight={800}>
            PR #128
          </T>
          <T x={PR.x + 200} y={PR.y + 54} size={24} color="#c3cee0" weight={500}>
            rework coupon flow
          </T>
          <T x={PR.x + PR.w - 24} y={PR.y + 84} size={20} color={K.muted} anchor="end">
            an example
          </T>
          <line x1={PR.x + 20} y1={PR.y + 100} x2={PR.x + PR.w - 20} y2={PR.y + 100} stroke="#ffffff" strokeOpacity={0.08} />
          {/* timeline spine */}
          <line x1={PR.x + 44} y1={PR.y + 120} x2={PR.x + 44} y2={MERGE_Y + mDy - 40} stroke="#ffffff" strokeOpacity={0.08} strokeWidth={3} opacity={growU} />

          {/* commit */}
          {s.get(v.commit) > 0.004 && (
            <g opacity={clamp01(s.get(v.commit) * 2)}>
              <circle cx={PR.x + 44} cy={COMMIT_Y - (1 - popS(s.get(v.commit))) * 30} r={13} fill="#0b1220" stroke={K.white} strokeWidth={4} />
              <T x={PR.x + 76} y={COMMIT_Y + 9} size={26} color={K.white} mono weight={700}>
                a1b2c3
              </T>
            </g>
          )}
          {/* check */}
          {checkU > 0.004 && (
            <g opacity={checkU}>
              <circle cx={PR.x + 44} cy={CHECK_Y} r={14} fill={red > 0.5 ? K.bug : '#1f2937'} stroke={statusColor} strokeWidth={3} />
              {red < 0.5 && <path d={arcPath(PR.x + 44, CHECK_Y, 7, life * 300, life * 300 + 250)} fill="none" stroke={K.white} strokeWidth={3} strokeLinecap="round" />}
              {red >= 0.5 && <BugIcon x={PR.x + 44} y={CHECK_Y + 1} s={0.5} color={K.white} />}
              <T x={PR.x + 76} y={CHECK_Y + 9} size={26} color={K.white} weight={700}>
                QA check
              </T>
              <T x={PR.x + 212} y={CHECK_Y + 8} size={22} color={red > 0.5 ? K.bugHi : K.muted} o={red > 0.5 ? 1 : waiting} weight={600}>
                {red > 0.5 ? 'found a bug' : 'waiting for a deployment'}
              </T>
            </g>
          )}
          {/* the one comment */}
          {s.get(v.comment) * (1 - s.get(v.commentOut)) > 0.004 && <Comment u={s.get(v.comment) * (1 - s.get(v.commentOut))} rows={s.get(v.commentRows)} />}
          {/* test slot in front of the merge button */}
          <g transform={`translate(0,${mDy})`}>
            {s.get(v.slotHi) > 0.004 && <rect x={SLOT.x - 8} y={SLOT.y - 8} width={SLOT.w + 16} height={SLOT.h + 16} rx={18} fill={K.prev} opacity={0.25 * s.get(v.slotHi)} />}
            <rect x={SLOT.x} y={SLOT.y} width={SLOT.w} height={SLOT.h} rx={12} fill="#0b1220" stroke={checkU > 0 ? statusColor : K.prevHi} strokeWidth={2.5} strokeDasharray={checkU > 0 ? undefined : '7 6'} />
            <circle cx={SLOT.x + 30} cy={MERGE_Y} r={10} fill={red > 0.5 ? K.bug : checkU > 0 ? '#64748b' : 'none'} stroke={K.prevHi} strokeWidth={checkU > 0 ? 0 : 2} />
            <T x={SLOT.x + 52} y={MERGE_Y + 8} size={22} color={K.white} weight={700}>
              {checkU > 0 ? (red > 0.5 ? 'test: bugs found' : 'test: waiting') : 'test'}
            </T>
            <path d={`M${SLOT.x + SLOT.w + 6},${MERGE_Y} h12`} stroke="#8da2be" strokeWidth={3} />
            <rect x={MERGE.x} y={MERGE.y} width={MERGE.w} height={MERGE.h} rx={12} fill={red > 0.5 ? '#2a3349' : '#253048'} />
            <T x={MERGE.x + MERGE.w / 2} y={MERGE_Y + 8} size={24} color={red > 0.5 ? '#7b8aa6' : '#c3cee0'} anchor="middle" weight={700}>
              Merge
            </T>
          </g>
          <T x={SLOT.x} y={SLOT.y + mDy - 18} size={24} color={K.prevHi} o={s.get(v.beforeL)} weight={700}>
            test before it lands
          </T>
        </g>
      )}
      {/* version tag */}
      {s.get(v.version) > 0.004 && (
        <g opacity={clamp01(s.get(v.version) * 2) * (1 - seg(roll, 0.7, 1))}>
          <g transform={`translate(${vx},${vy}) scale(${popS(s.get(v.version))})`}>
            <rect x={-6} y={-20} width={112} height={40} rx={10} fill="#1d1640" stroke={K.prevHi} strokeWidth={2.5} />
            <T x={50} y={8} size={22} color={K.prevHi} anchor="middle" weight={800}>
              version
            </T>
            {park > 0.9 && gateOpen < 0.3 && (
              <g transform="translate(118,0)">
                <rect x={-10} y={-6} width={20} height={16} rx={3} fill={K.stageHi} />
                <path d="M-6,-6 v-5 a6,6 0 0 1 12,0 v5" fill="none" stroke={K.stageHi} strokeWidth={3} />
              </g>
            )}
          </g>
          <T x={vx + 110} y={vy + 8} size={22} color={K.white} o={s.get(v.versionL)} weight={600}>
            = what QA will test
          </T>
          <T x={vx + 50} y={vy + 50} size={24} color={K.stageHi} anchor="middle" o={park > 0.9 ? 1 - gateOpen : 0} weight={700}>
            parked
          </T>
        </g>
      )}

      {/* line 1: the GitHub App on the repository */}
      {repoO > 0.004 && (
        <g opacity={repoO}>
          <rect x={REPO.x} y={REPO.y} width={REPO.w} height={REPO.h} rx={18} fill={K.card} stroke="#3b475f" strokeWidth={2} />
          <GitHubMark x={REPO.x + 36} y={REPO.y + 40} s={1} />
          <T x={REPO.x + 66} y={REPO.y + 48} size={26} color={K.white} weight={700}>
            shop repository
          </T>
          {s.get(v.app) > 0.004 && (
            <g transform={`translate(${(1 - smooth(s.get(v.app))) * 260},0)`} opacity={clamp01(s.get(v.app) * 2)}>
              <rect x={REPO.x + 20} y={REPO.y + 76} width={REPO.w - 40} height={70} rx={14} fill="#0e2a2d" stroke={K.qa} strokeWidth={2.5} />
              <circle cx={REPO.x + 54} cy={REPO.y + 111} r={16} fill={K.qa} />
              <path d={`M${REPO.x + 48},${REPO.y + 102} l14,9 l-14,9 z`} fill="#ffffff" />
              <T x={REPO.x + 82} y={REPO.y + 108} size={22} color={K.white} weight={700}>
                Replay QA GitHub App
              </T>
              {s.get(v.installed) > 0.004 && (
                <g opacity={s.get(v.installed)}>
                  <Tick x={REPO.x + 92} y={REPO.y + 128} s={0.8} />
                  <T x={REPO.x + 106} y={REPO.y + 135} size={20} color={K.ok} weight={700}>
                    installed
                  </T>
                </g>
              )}
            </g>
          )}
          <g opacity={s.get(v.switchRow)}>
            <T x={REPO.x + 24} y={REPO.y + 188} size={22} color={K.muted} weight={600}>
              Pull request testing
            </T>
            <Switch x={REPO.x + 24} y={REPO.y + 220} on={s.get(v.prSwitch)} color={K.qa} />
            <T x={REPO.x + 96} y={REPO.y + 228} size={24} color={K.white} o={clamp01(s.get(v.prSwitch) * 2)} weight={700}>
              GitHub events
            </T>
          </g>
        </g>
      )}

      {/* line 3: senders, GitHub, the gate */}
      {sendersO > 0.004 && (
        <g opacity={sendersO}>
          {SENDERS.map((n, i) => {
            const lit = flash === i ? 1 : 0;
            const o = clamp01(s.get(v.senders) - i);
            return <Pill key={n} x={RX} y={SEND_Y(i)} text={n} size={22} color={lit ? '#0b1220' : K.white} fill={lit ? K.white : K.card} stroke={lit ? K.white : '#4a5670'} o={o} glow={lit} />;
          })}
          <rect x={GH.x} y={GH.y - GH.h / 2} width={GH.w} height={GH.h} rx={14} fill={K.card} stroke="#c3cee0" strokeWidth={2} />
          <GitHubMark x={GH.x + 30} y={GH.y} s={0.9} />
          <T x={GH.x + 54} y={GH.y + 8} size={22} color={K.white} weight={700}>
            GitHub
          </T>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${RX + (i === 2 ? 236 : i === 1 ? 120 : 110)},${SEND_Y(i)} C${GH.x - 50},${SEND_Y(i)} ${GH.x - 60},${GH.y} ${GH.x - 4},${GH.y}`} fill="none" stroke={flash === i ? K.white : '#3b475f'} strokeWidth={2} strokeDasharray="5 5" opacity={clamp01(s.get(v.senders) - i)} />
          ))}
        </g>
      )}
      {(park > 0.01 || gateOpen > 0) && s.get(v.prev) < 1 && (
        <g opacity={1 - s.get(v.prev)}>
          {/* the gate */}
          <rect x={GATE.x - 30} y={GATE.y - 58} width={60} height={10} rx={4} fill="#3b475f" />
          <rect x={GATE.x - 30} y={GATE.y + 48} width={60} height={10} rx={4} fill="#3b475f" />
          <g transform={`translate(${GATE.x},${GATE.y - 90 * gateOpen})`} opacity={1 - gateOpen * 0.6}>
            <rect x={-8} y={-48} width={16} height={96} rx={6} fill={K.stageHi} />
            {[-30, -6, 18].map((y) => (
              <rect key={y} x={-8} y={y} width={16} height={12} fill="#1a1206" />
            ))}
          </g>
        </g>
      )}
      {/* the deployment notice: senders → GitHub → gate, then it opens to the address */}
      {notice > 0.004 && s.get(v.prev) < 1 && (
        (() => {
          const b = clamp01(notice - 1);
          const fi = Math.max(0, flash);
          const since = clamp01((s.get(v.senders) - fi - 0.5) * 2);
          const from = RX + (fi === 2 ? 236 : 120);
          const x = notice <= 1 ? lerp(from, GH.x - 10, smooth(since)) : lerp(GH.x + 20, GATE.x - 30, smooth(b));
          const y = notice <= 1 ? lerp(SEND_Y(fi), GH.y, smooth(since)) : lerp(GH.y + 40, GATE.y - 90, smooth(b));
          const addr = s.get(v.address);
          return (
            <g opacity={1 - s.get(v.prev)}>
              {addr < 0.05 ? (
                <g transform={`translate(${x},${y})`}>
                  <rect x={-24} y={-16} width={48} height={32} rx={5} fill="#f8fafc" />
                  <path d="M-24,-16 L0,4 L24,-16" fill="none" stroke="#64748b" strokeWidth={2} />
                </g>
              ) : (
                <g>
                  <rect x={RX} y={GATE.y - 116} width={RW} height={52} rx={12} fill="#1d1640" stroke={K.prevHi} strokeWidth={2} opacity={clamp01(addr * 3)} />
                  <T x={RX + 18} y={GATE.y - 82} size={22} color={K.white} mono weight={700}>
                    {typed('pr-128.preview.example.com', addr)}
                  </T>
                  <T x={RX + RW} y={GATE.y - 128} size={20} color={K.muted} anchor="end" o={addr}>
                    made-up address
                  </T>
                </g>
              )}
              {notice >= 1.9 && addr < 0.05 && (
                <T x={GATE.x - 64} y={GATE.y - 80} size={22} color={K.white} anchor="end" weight={700}>
                  deployment ready
                </T>
              )}
            </g>
          );
        })()
      )}

      {/* line 4: the preview environment */}
      {prevO > 0.004 && (
        <g opacity={clamp01(prevO * 1.5)} transform={`translate(0,${(1 - smooth(s.get(v.prev))) * 30})`}>
          <rect x={PREV.x - 6} y={PREV.y - 6} width={PREV.w + 12} height={PREV.h + 12} rx={24} fill={K.prev} opacity={0.1} />
          <rect x={PREV.x} y={PREV.y} width={PREV.w} height={PREV.h} rx={20} fill="#151030" stroke={K.prev} strokeWidth={2.5} />
          <EnvTag x={PREV.x + 20} y={PREV.y + 34} env="prev" size={22} />
          <T x={PREV.x + 20} y={PREV.y + 84} size={22} color={K.prevHi} mono weight={600}>
            pr-128.preview.example.com
          </T>
          <Journey pts={JPTS} draw={s.get(v.jDraw)} steps={steps} width={7} r={18} numSize={20} />
          {jRun > 0 && <QADot x={along(JPTS, Math.min(jRun, 0.97))[0]} y={along(JPTS, Math.min(jRun, 0.97))[1]} r={10} life={life} />}
        </g>
      )}

      {/* line 5: what the check says */}
      {badgesO > 0.004 && (
        <g opacity={badgesO}>
          <T x={RX} y={180} size={28} color={K.white} weight={800}>
            The check, by result
          </T>
          <T x={RX + 76} y={276} size={20} color={K.muted} o={red} weight={600}>
            as here
          </T>
          <Badge x={RX} y={240} color={K.bug} hi={K.bugHi} u={red} icon="bug" label="bugs found: red" />
          <Badge x={RX} y={320} color={s.get(v.green) > 0.5 ? '#059669' : '#475569'} hi={s.get(v.green) > 0.5 ? K.ok : '#94a3b8'} u={s.get(v.grey)} icon={s.get(v.green) > 0.5 ? 'tick' : 'dash'} label={s.get(v.green) > 0.5 ? 'clean run: green' : 'no bugs: neutral'} />
          {s.get(v.grey) > 0.004 && (
            <g opacity={clamp01(s.get(v.grey))}>
              <Switch x={RX + 64} y={390} on={s.get(v.approve)} color={K.ok} />
              <T x={RX + 136} y={398} size={24} color={K.white} weight={700}>
                {`Require approval: ${s.get(v.approve) > 0.5 ? 'on' : 'off'}`}
              </T>
            </g>
          )}
        </g>
      )}

      {/* line 6: the bug, tagged and filed */}
      {bugO > 0.004 && (
        <g opacity={bugO} transform={`translate(0,${(1 - smooth(s.get(v.bug))) * 60})`}>
          <BugCard x={RX} y={130} w={RW} h={150} title={['Checkout throws', 'a TypeError']} chip="confirmed" titleSize={28} />
          <RecStrip x={RX} y={310} w={RW} h={30} />
          {s.get(v.prChip) > 0.004 && (
            <g transform={`translate(${RX + RW - 84},${250}) rotate(-4) scale(${popS(s.get(v.prChip))})`} opacity={clamp01(s.get(v.prChip) * 2)}>
              <rect x={-62} y={-20} width={124} height={40} rx={10} fill={K.prev} />
              <T x={0} y={8} size={22} color={K.white} anchor="middle" weight={800}>
                PR #128
              </T>
            </g>
          )}
          <Switch x={RX} y={380} on={s.get(v.filing)} color={K.ok} o={clamp01(s.get(v.filing) * 4)} />
          <T x={RX + 72} y={388} size={24} color={K.white} o={clamp01(s.get(v.filing) * 4)} weight={700}>
            {s.get(v.filing) > 0.5 ? 'Issue filing: on' : 'Issue filing'}
          </T>
          {TRACKERS.map((n, i) => {
            const u = clamp01(s.get(v.trk) - i);
            if (u <= 0) return null;
            const w = TRK_W[i];
            return (
              <g key={n} opacity={clamp01(u * 2)}>
                <rect x={TRK_X[i] - w / 2} y={TRK_Y - 26} width={w} height={52} rx={12} fill={K.card} stroke={K.white} strokeOpacity={0.5 + 0.5 * Math.max(0, 1 - Math.abs(s.get(v.trk) - i - 0.5) * 2)} strokeWidth={2} />
                <T x={TRK_X[i]} y={TRK_Y + 8} size={22} color={K.white} anchor="middle" weight={700}>
                  {n}
                </T>
              </g>
            );
          })}
          {s.get(v.copy) > 0.004 && s.get(v.copy) < 1 && (
            <g transform={`translate(${lerp(RX + RW / 2, TRK_X[0], smooth(s.get(v.copy)))},${lerp(230, TRK_Y - 40, smooth(s.get(v.copy)))}) scale(${lerp(0.6, 0.3, s.get(v.copy))})`} opacity={1 - seg(s.get(v.copy), 0.8, 1)}>
              <rect x={-100} y={-40} width={200} height={80} rx={12} fill="#1c1218" stroke={K.bug} strokeWidth={4} />
              <BugIcon x={-60} y={0} s={1.2} />
            </g>
          )}
        </g>
      )}

      {/* line 7: the lane, with the test before the merge */}
      {laneP > 0.004 && (
        <g>
          <line x1={LANE[0].x} y1={LANE_Y} x2={lerp(LANE[0].x, LANE[3].x, smooth(laneP))} y2={LANE_Y} stroke="#8da2be" strokeWidth={4} />
          {LANE.map((n, i) => {
            const u = stag(laneP, i, 4, 1);
            if (u <= 0) return null;
            const isStage = i === 3;
            return (
              <g key={n.label} opacity={u}>
                <circle cx={n.x} cy={LANE_Y} r={i === 1 ? 24 : 17} fill={i === 1 ? '#1d1640' : '#0b1220'} stroke={n.c} strokeWidth={4} strokeOpacity={isStage ? 0.6 : 1} />
                {i === 1 && <Tick x={n.x} y={LANE_Y} s={0.8} color={K.prevHi} />}
                <T x={n.x} y={LANE_Y + (i % 2 ? -40 : 54)} size={24} color={n.c} anchor="middle" weight={700} o={isStage ? 0.75 : 1}>
                  {n.label}
                </T>
              </g>
            );
          })}
          <path d={`M${LANE[0].x - 10},${LANE_Y + 80} h${LANE[2].x - LANE[0].x + 20}`} stroke={K.prevHi} strokeWidth={3} opacity={seg(laneP, 0.6, 1)} />
          <T x={(LANE[0].x + LANE[2].x) / 2} y={LANE_Y + 112} size={24} color={K.prevHi} anchor="middle" o={seg(laneP, 0.6, 1)} weight={800}>
            before staging
          </T>
        </g>
      )}
    </g>
  );
}

function Comment({ u, rows }: { u: number; rows: number }) {
  const c = COMMENT;
  const status = rows < 1 ? 'running…' : rows < 2 ? 'step 4 of 5 passed' : 'bug found at step 5';
  return (
    <g opacity={u}>
      <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={12} fill="#0d1422" stroke="#3b475f" strokeWidth={1.5} />
      <rect x={c.x} y={c.y} width={c.w} height={34} rx={12} fill="#ffffff" opacity={0.04} />
      <T x={c.x + 16} y={c.y + 24} size={20} color={K.muted} weight={700}>
        Replay QA commented
      </T>
      <T x={c.x + c.w - 14} y={c.y + 24} size={20} color={K.qaHi} anchor="end" o={rows > 0 && rows < 3 ? 1 : 0} weight={700}>
        updating
      </T>
      <T x={c.x + 16} y={c.y + 66} size={22} color={K.white} weight={700}>
        Buy a product
      </T>
      <T x={c.x + 180} y={c.y + 66} size={22} color={rows >= 2 ? K.bugHi : K.muted} weight={600}>
        {status}
      </T>
      {rows >= 2.5 && <RecStrip x={c.x + 16} y={c.y + 96} w={c.w - 32} h={24} o={seg(rows, 2.5, 3)} />}
    </g>
  );
}

function Badge({ x, y, color, hi, u, icon, label }: { x: number; y: number; color: string; hi: string; u: number; icon: 'bug' | 'tick' | 'dash'; label: string }) {
  if (u <= 0.004) return null;
  return (
    <g opacity={clamp01(u * 2)}>
      <circle cx={x + 30} cy={y} r={26 * popS(u)} fill={color} />
      <circle cx={x + 30} cy={y} r={34} fill={hi} opacity={0.15} />
      {icon === 'bug' && <BugIcon x={x + 30} y={y + 1} s={0.8} color="#ffffff" />}
      {icon === 'tick' && <Tick x={x + 30} y={y} s={1.1} color="#ffffff" />}
      {icon === 'dash' && <line x1={x + 20} y1={y} x2={x + 40} y2={y} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" />}
      <T x={x + 76} y={y + 10} size={28} color={hi} weight={800}>
        {label}
      </T>
    </g>
  );
}

function GitHubMark({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <circle r={16} fill="#f1f5f9" />
      <path d="M-7,9 C-7,5 -6,3 -4,2 C-9,1 -11,-2 -11,-6 C-11,-8 -10,-10 -9,-11 C-9,-13 -9,-14 -8,-15 C-6,-15 -4,-14 -3,-13 C0,-14 3,-14 4,-13 C6,-14 7,-15 9,-15 C10,-14 10,-13 9,-11 C10,-10 11,-8 11,-6 C11,-2 9,1 4,2 C6,3 7,5 7,9 Z" fill="#0b1220" />
    </g>
  );
}

export const vizScene = () => scene;
