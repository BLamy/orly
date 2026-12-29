// Rendering the Rules, chapter 2: a filmstrip of a gold reference and three blocks is rolled out once without a
// gradient graph, replayed with one, folded into the grid of who may read whom, doubled to show that the same mask
// is not enough, unfolded again so a later loss can reach an earlier history encoding and stop at the locked frame.
import { Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BLUE_LIT,
  Bead,
  CastDefs,
  DIM,
  GOLD,
  IMG,
  IMG_LIT,
  INK,
  LOCK,
  Label,
  Lock,
  MiniFrame,
  ROSE,
  ROSE_LIT,
  SOFT,
  Tick,
  arrowHead,
  bump,
  clamp01,
  lerp,
  smooth,
  stag,
  ui,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'agentgarten-rendering-the-rules-2';
const WRONG = '#ff6a4d';
const GREYLANE = '#8d9ab0';

// ── the strip ──────────────────────────────────────────────────────────────
const SY = 300;
const TW = 140;
const TH = (TW * 360) / 624;
const NAMES_T = ['C0', 'U1', 'Z1', 'U2', 'Z2', 'U3', 'Z3'];
const pairC = (k: number) => 398 + 332 * k;
const stripX = (i: number, split: number) => {
  if (i === 0) return 142;
  const k = Math.floor((i - 1) / 2);
  const isZ = (i - 1) % 2 === 1;
  return pairC(k) + (isZ ? 76 : -76) * split;
};
const CAP_Y = 410;

// ── the grid of who may read whom ──────────────────────────────────────────
const CELL = 50;
const GW = 8 * CELL;
const GH = 7 * CELL;
const COLS_N = ['text', 'C0', 'U1', 'Z1', 'U2', 'Z2', 'U3', 'Z3'];
/** rows C0, U1, Z1, U2, Z2, U3, Z3; columns text, C0, U1, Z1, U2, Z2, U3, Z3 (from the code's loop) */
const SEES: number[][] = [[0, 1], [0, 1, 2], [0, 1, 3], [0, 1, 3, 4], [0, 1, 3, 5], [0, 1, 3, 5, 6], [0, 1, 3, 5, 7]];
const CAN = SEES.map((row) => Array.from({ length: 8 }, (_, c) => row.includes(c)));
const GRID_HOME = { x: 700, y: 300, s: 1 };
const GRID_L = { x: 300, y: 250, s: 0.68 };
const GRID_R = { x: 1000, y: 250, s: 0.68 };
/** block calls of the rollout: C0 alone, then each block's two rows */
const CALLS = [[0, 1], [1, 3], [3, 5], [5, 7]];

type G = { x: number; y: number; s: number };
const toScreen = (g: G, nx: number, ny: number) => ({ x: g.x + (nx - GW / 2) * g.s, y: g.y + (ny - GH / 2) * g.s });

// ── timeline ───────────────────────────────────────────────────────────────
const NAMES = [
  'life', 'stripIn', 'exLabel', 'dep', 'depOut', 'enc', 'probe', 'miss', 'l0Out',
  'p1', 'lane', 'laneLabel', 'tickU', 'tickZ', 'recLabel', 'l1Out',
  'lane2', 'locks', 'fixedLabel', 'rebuild', 'rebuildLabel', 'l2Out',
  'fold', 'qHi', 'pHi', 'u3Hi', 'never', 'l3Out',
  'twin', 'eq', 'shapes', 'neq', 'l4Out',
  'snap', 'chk1', 'chips', 'chk2', 'chk3', 'l5Out',
  'loss', 'flow', 'reach', 'stop', 'l6Out',
  'drop', 'pred', 'dmd', 'adv', 'chain', 'cross', 'l7Out',
  'big', 'fixedBig', 'mem', 'stream',
] as const;
type Num = (typeof NAMES)[number];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1 }, cameraInterp);
  const gridA = tl.channel<G>('gridA', GRID_HOME);
  const gridB = tl.channel<G>('gridB', GRID_L);
  const ch = {} as Record<Num, ChannelRef<number>>;
  for (const n of NAMES) ch[n] = tl.channel(n, 0);
  const go = (n: Num, at: number, dur = 0.6, e = ease.enter, to = 1) => tl.tween(ch[n], to, { at, dur, ease: e });
  const D = voice.duration;

  go('life', 0, D, ease.linear);
  tl.tween(cam, { x: 640, y: 300, k: 1.03 }, { at: 0, dur: D, ease: ease.linear });

  // line 0: a later frame depends on earlier encodings; the next-prediction loss misses that
  go('stripIn', 0, 0.9, ease.move);
  go('exLabel', 0.3, 0.5);
  go('dep', voice.on(0, 'depends') - 0.1, 1.4, ease.draw);
  go('enc', voice.on(0, 'encoded') - 0.1, 0.5);
  go('depOut', voice.on(0, 'training') - 0.3, 0.4);
  go('probe', voice.on(0, 'next') - 0.1, 0.6, ease.move);
  go('miss', voice.on(0, 'miss') - 0.05, 0.5);
  go('l0Out', voice.end(0) + 0.35, 0.5);

  // line 1: pass 1 makes U and Z for every block, without a graph, and records them
  go('p1', voice.on(1, 'first'), voice.after(1, 'blocks') - voice.on(1, 'first') + 0.6, ease.linear);
  go('lane', voice.on(1, 'without') - 0.05, 1.2, ease.draw);
  go('laneLabel', voice.on(1, 'without') - 0.05, 0.5);
  go('tickU', voice.on(1, 'noisy') - 0.05, 0.6, ease.linear);
  go('tickZ', voice.on(1, 'clean') - 0.05, 0.6, ease.linear);
  go('recLabel', voice.on(1, 'records') - 0.05, 0.5);
  go('l1Out', voice.end(1) + 0.4, 0.5);

  // line 2: pass 2 reads them again; recorded frames locked; encodings rebuilt with gradients
  go('lane2', voice.on(2, 'second') - 0.05, 1.8, ease.draw);
  go('locks', voice.on(2, 'recorded#2') - 0.05, 0.9, ease.linear);
  go('fixedLabel', voice.on(2, 'stay') - 0.1, 0.5);
  go('rebuild', voice.on(2, 'history'), voice.after(2, 'gradients') - voice.on(2, 'history'), ease.linear);
  go('rebuildLabel', voice.on(2, 'rebuilt') - 0.1, 0.5);
  go('l2Out', voice.end(2) + 0.5, 0.5);

  // line 3: fold into the grid; U rows ask, Z columns publish; U3 reads text, C0, Z1, Z2, U3; never Z3
  go('fold', voice.at(3) - 0.2, 1.2, ease.move);
  go('qHi', voice.on(3, 'noisy') - 0.05, 0.5);
  go('pHi', voice.on(3, 'clean') - 0.05, 0.5);
  go('u3Hi', voice.on(3, 'later') - 0.05, 0.7);
  go('never', voice.on(3, 'never') - 0.05, 0.45, ease.pop);
  go('l3Out', voice.end(3) + 0.4, 0.5);

  // line 4: the same mask twice; different call shapes; rounding can differ
  tl.tween(gridA, GRID_L, { at: voice.at(4) - 0.4, dur: 1.0, ease: ease.move });
  tl.set(gridB, GRID_L, voice.at(4) - 0.4);
  tl.tween(gridB, GRID_R, { at: voice.at(4) - 0.1, dur: 1.0, ease: ease.move });
  go('twin', voice.at(4) - 0.1, 0.6);
  go('eq', voice.on(4, 'matching') + 0.4, 0.5, ease.pop);
  go('shapes', voice.on(4, 'different') - 0.05, 0.8, ease.draw);
  go('neq', voice.on(4, 'reduction') - 0.05, 0.5);
  go('l4Out', voice.end(4) + 0.6, 0.5);

  // line 5: replay matches the rollout's calls, key and value order, projection grouping
  go('snap', voice.on(5, 'preserves'), 1.0, ease.move);
  go('chk1', voice.on(5, 'blockwise') - 0.05, 0.5, ease.pop);
  go('chips', voice.on(5, 'key') - 0.05, 0.7, ease.linear);
  go('chk2', voice.on(5, 'key') - 0.05, 0.5, ease.pop);
  go('chk3', voice.on(5, 'projection') - 0.05, 0.5, ease.pop);
  go('l5Out', voice.end(5) + 0.3, 0.5);

  // back to the strip
  const unfold = voice.end(5) + 0.4;
  go('twin', unfold, 0.5, ease.enter, 0);
  tl.tween(gridA, GRID_HOME, { at: unfold, dur: 0.9, ease: ease.move });
  go('fold', unfold + 0.3, 1.0, ease.move, 0);

  // line 6: a later loss reaches Z1's history encoding and stops at the locked frame
  go('loss', voice.on(6, 'loss') - 0.05, 0.5, ease.pop);
  go('flow', voice.on(6, 'reaches') - 0.1, voice.after(6, 'history') - voice.on(6, 'reaches'), ease.draw);
  go('reach', voice.on(6, 'parameters') - 0.1, 0.5);
  go('stop', voice.on(6, 'stops') - 0.05, 0.7, ease.move);
  go('l6Out', voice.at(7) - 0.4, 0.5);

  // line 7: distribution matching and the adversarial loss act on the replayed prediction; no sampling steps kept
  go('drop', voice.at(7) - 0.5, 0.9, ease.move);
  go('pred', voice.on(7, 'both') - 0.05, 0.6, ease.move);
  go('dmd', voice.on(7, 'distribution') - 0.05, 0.6, ease.move);
  go('adv', voice.on(7, "generator's") - 0.05, 0.6, ease.move);
  go('chain', voice.on(7, 'replayed') - 0.1, 0.6);
  go('cross', voice.on(7, 'without') - 0.05, 0.6, ease.draw);
  go('l7Out', voice.end(7) + 0.6, 0.5);

  // line 8: the frame is fixed evidence; its memory can improve; then a live stream
  go('big', voice.on(8, 'frame') - 0.2, 1.2, ease.move);
  go('drop', voice.on(8, 'frame') - 0.2, 1.2, ease.move, 0);
  go('fixedBig', voice.on(8, 'fixed') - 0.1, 0.5);
  go('mem', voice.on(8, 'way') - 0.1, 1.2, ease.move);
  go('stream', voice.on(8, 'fit') - 0.3, 1.6, ease.move);
  return { tl, cam, gridA, gridB, ch };
}
const scene = buildScene();

// ── small parts ────────────────────────────────────────────────────────────
function Badge({ x, y, text, opacity, color = INK }: { x: number; y: number; text: string; opacity: number; color?: string }) {
  if (opacity <= 0.01) return null;
  return (
    <Label x={x} y={y} size={22} anchor="start" weight={800} color={color} opacity={opacity}>
      {text}
    </Label>
  );
}

function Capsule({ x, y, w, glow, rose, opacity }: { x: number; y: number; w: number; glow: number; rose: number; opacity: number }) {
  if (opacity <= 0.01) return null;
  const h = 22;
  const base = rose > 0.01 ? ROSE : '#cfd6e2';
  return (
    <g opacity={opacity}>
      {(glow > 0.01 || rose > 0.01) && (
        <ellipse cx={x} cy={y} rx={w * 0.75} ry={30} fill={`url(#${UID}-glow-${rose > 0.01 ? 'rose' : 'white'})`} opacity={Math.max(glow, rose)} />
      )}
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#2a3142" stroke="#5c6780" strokeWidth={2} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={base} opacity={Math.max(0.25 * (1 - rose), glow * 0.8, rose)} />
      {Array.from({ length: 6 }, (_, k) => (
        <circle key={k} cx={x - w / 2 + 14 + (k * (w - 28)) / 5} cy={y} r={3} fill="#0d1018" opacity={0.5} />
      ))}
    </g>
  );
}

// ── render ─────────────────────────────────────────────────────────────────
export function Render({ s }: { s: SceneState }) {
  const v = (n: Num) => s.get(scene.ch[n]);
  const cam = s.get(scene.cam);
  const gA = s.get(scene.gridA);
  const gB = s.get(scene.gridB);
  const life = v('life');
  const step = Math.floor(life * 300);

  const stripIn = v('stripIn');
  const p1 = v('p1');
  const fold = v('fold');
  const big = v('big');
  const unfoldPhase = v('l5Out') > 0.5;
  const stripShift = (1 - smooth(stripIn)) * -900;
  const splitOf = (k: number) => smooth(stag(p1, k, 3, 0.7));
  const tilesOn = 1 - clamp01(fold * 1.4);
  const strip = 1 - smooth(big);
  const dropY = 110 * smooth(v('drop'));

  // tile placement: strip position folded toward the grid's row headers, Z1 lifted out in line 8
  const tilePos = (i: number) => {
    const k = i === 0 ? 0 : Math.floor((i - 1) / 2);
    const sp = i === 0 ? 1 : splitOf(k);
    const sx = stripX(i, sp) + stripShift;
    const rs = toScreen(gA, -42, CELL * (i + 0.5));
    let x = lerp(sx, rs.x, smooth(fold));
    let y = lerp(SY, rs.y, smooth(fold));
    let w = lerp(TW, 64 * gA.s, smooth(fold));
    if (i === 2 && big > 0) {
      const bb = smooth(big);
      x = lerp(x, 520, bb);
      y = lerp(y, 222, bb);
      w = lerp(w, 340, bb);
    }
    return { x, y, w, sp };
  };

  const filmOpacity = clamp01(1 - fold * 1.6) * strip;
  const enc = v('enc') * (1 - v('l0Out'));
  const miss = v('miss') * (1 - v('l0Out'));
  const rebuild = v('rebuild');
  const l2Out = v('l2Out');
  const capRose = (k: number) => smooth(stag(rebuild, k, 3, 1)) * (1 - l2Out);
  const flow = v('flow');
  const l6Out = v('l6Out');
  const locks = v('locks');
  const lockOn = (i: number) => clamp01(locks * 8 - i) ;

  // the path of the gradient in line 6: from U3's output down, left under the strip, into Z1's encoding
  const u3x = stripX(5, 1);
  const z1x = stripX(2, 1);
  const flowPath = `M ${u3x} ${SY + TH / 2 + 2} C ${u3x} ${CAP_Y + 60}, ${z1x + 200} ${CAP_Y + 44}, ${z1x + 40} ${CAP_Y + 12}`;
  const flowLen = 640;

  return (
    <Camera {...cam}>
      <CastDefs uid={UID} />
      <defs>
        <linearGradient id={`${UID}-film`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c2130" />
          <stop offset="0.5" stopColor="#141824" />
          <stop offset="1" stopColor="#1c2130" />
        </linearGradient>
      </defs>

      <g transform={`translate(0,${dropY})`}>
      {/* ── the filmstrip ──────────────────────────────────────────────── */}
      {filmOpacity > 0.01 && (
        <g opacity={filmOpacity} transform={`translate(${stripShift},0)`}>
          <rect x={52} y={SY - 62} width={1176} height={124} rx={14} fill={`url(#${UID}-film)`} stroke="#323a4e" strokeWidth={2} />
          {Array.from({ length: 40 }, (_, k) => {
            const x = 66 + k * 29.4 + ((life * 60) % 1) * 0;
            return (
              <g key={k}>
                <rect x={x} y={SY - 56} width={14} height={9} rx={3} fill="#0a0d14" />
                <rect x={x} y={SY + 47} width={14} height={9} rx={3} fill="#0a0d14" />
              </g>
            );
          })}
        </g>
      )}

      {/* ── pass lanes ─────────────────────────────────────────────────── */}
      {v('lane') * (1 - v('l1Out')) > 0.01 && (
        <g opacity={1 - v('l1Out')}>
          <line x1={72} y1={214} x2={72 + 1136 * v('lane')} y2={214} stroke={GREYLANE} strokeWidth={4} strokeDasharray="14 10" strokeDashoffset={-life * 600} />
          <Label x={72} y={150} size={28} anchor="start" color={SOFT} opacity={v('laneLabel')}>
            pass 1: no gradient graph
          </Label>
          <Label x={72} y={186} size={22} anchor="start" color={DIM} weight={500} opacity={v('laneLabel')}>
            graph = the record training learns from
          </Label>
        </g>
      )}
      {v('lane2') * (1 - l2Out) > 0.01 && (
        <g opacity={1 - l2Out}>
          <line x1={72} y1={214} x2={72 + 1136 * v('lane2')} y2={214} stroke={ROSE} strokeWidth={5} strokeLinecap="round" />
          <circle cx={72 + 1136 * v('lane2')} cy={214} r={8} fill={ROSE_LIT} opacity={v('lane2') < 1 ? 1 : 0} />
          <Label x={72} y={186} size={30} anchor="start" color={ROSE_LIT} opacity={clamp01(v('lane2') * 4)}>
            pass 2
          </Label>
          <Label x={1208} y={186} size={28} anchor="end" opacity={v('fixedLabel')}>
            recorded frames: <tspan fill={SOFT}>fixed</tspan>
          </Label>
        </g>
      )}

      {/* ── history encodings under the Z tiles ───────────────────────── */}
      {[0, 1, 2].map((k) => {
        const i = 2 + 2 * k;
        const p = tilePos(i);
        const isZ1 = k === 0;
        const capO = stripIn * filmOpacity + (isZ1 ? smooth(big) : 0);
        const bx = isZ1 && big > 0 ? lerp(p.x, 520, 0) : p.x;
        const by = isZ1 && big > 0 ? lerp(CAP_Y, 372, smooth(big)) : CAP_Y;
        const bw = isZ1 && big > 0 ? lerp(110, 280, smooth(big)) : 110;
        const glow = isZ1 ? enc * (1 - miss) : 0;
        const roseL6 = isZ1 ? clamp01((flow - 0.85) * 7) * (1 - l6Out) : 0;
        const roseL8 = isZ1 ? v('mem') : 0;
        const rose = Math.max(capRose(k), roseL6, roseL8);
        return <Capsule key={k} x={bx} y={by - (isZ1 ? dropY * smooth(big) * 0 : 0)} w={bw} glow={glow} rose={rose} opacity={Math.min(1, capO) * (isZ1 ? 1 - 0.75 * miss : 1) * (1 - (big > 0.01 && isZ1 ? 0 : v('drop')))} />;
      })}

      {/* ── strip tiles ───────────────────────────────────────────────── */}
      {Array.from({ length: 7 }, (_, i) => {
        const p = tilePos(i);
        const isU = i % 2 === 1;
        const isZ = i > 0 && !isU;
        const tileVisible = i === 2 ? Math.max(tilesOn, 1) : 1;
        let o = stripIn * tileVisible * (i === 2 ? 1 : strip);
        if (isU) o *= p.sp;
        if (o <= 0.01) return null;
        const kind = i === 0 ? 'ref' : isU ? 'noisy' : 'clean';
        const h = (p.w * 360) / 624;
        const badgeO = (1 - smooth(fold)) * (i === 0 ? 1 : p.sp) * (i === 2 ? 1 : strip) * (unfoldPhase && fold > 0 ? 0 : 1);
        const k = Math.floor((i - 1) / 2);
        const blockName = i === 2 || i === 4 || i === 6 ? `block ${k + 1}` : '';
        return (
          <g key={i}>
            <MiniFrame uid={UID} cx={p.x} cy={p.y} w={p.w} kind={kind} noise={isU ? 0.9 : 0} step={step} seed={i * 7 + 1} opacity={o} />
            {/* before the split, a block shows as one tile named by its block */}
            {i > 0 && isZ && p.sp < 0.99 && (
              <Label x={p.x} y={p.y - h / 2 - 12} size={24} color={SOFT} opacity={(1 - p.sp) * stripIn * (1 - fold)}>
                {blockName}
              </Label>
            )}
            <Badge x={p.x - p.w / 2 + 8} y={p.y - h / 2 + 26} text={NAMES_T[i]} opacity={badgeO * (i === 0 ? 1 : p.sp)} color={i === 0 ? GOLD : INK} />
            {/* ticks (line 1) become locks (line 2) */}
            {i > 0 && (
              <Tick
                x={p.x + p.w / 2 - 18}
                y={p.y - h / 2 + 18}
                size={22}
                draw={(isU ? stag(v('tickU'), k, 3, 1) : stag(v('tickZ'), k, 3, 1))}
                opacity={(1 - clamp01(locks * 3)) * (1 - fold)}
              />
            )}
            {i > 0 && (
              <Lock
                x={p.x + p.w / 2 - 16 + (i === 2 ? (p.w - TW) * 0.02 : 0)}
                y={p.y - h / 2 + 16 - 20 * (1 - lockOn(i))}
                size={i === 2 ? lerp(22, 40, smooth(big)) : 22}
                opacity={lockOn(i) * (1 - smooth(fold)) * (i === 2 ? 1 : strip)}
              />
            )}
          </g>
        );
      })}

      </g>

      {/* ── line 0: dependence arrow, probe, missed encoding ──────────── */}
      {v('dep') * (1 - v('depOut')) > 0.01 && (
        <g opacity={1 - v('depOut')}>
          {(() => {
            const x1 = pairC(2);
            const x0 = pairC(0);
            const y = SY - TH / 2 - 44;
            const d = `M ${x1} ${y} C ${x1 - 60} ${y - 110}, ${x0 + 60} ${y - 110}, ${x0} ${y}`;
            const L = 760;
            return (
              <g>
                <path d={d} fill="none" stroke={SOFT} strokeWidth={5} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - v('dep'))} />
                {v('dep') > 0.95 && <path d={arrowHead(x0, y, Math.PI * 0.55, 18)} fill="none" stroke={SOFT} strokeWidth={5} strokeLinecap="round" />}
                <Label x={(x0 + x1) / 2} y={SY - TH / 2 - 138} size={26} color={SOFT} opacity={v('dep')}>
                  depends on
                </Label>
              </g>
            );
          })()}
        </g>
      )}
      <Label x={pairC(0)} y={CAP_Y + 50} size={26} opacity={enc}>
        history encoding
      </Label>
      <Label x={pairC(0) + 92} y={CAP_Y + 16} size={48} weight={800} color={WRONG} opacity={miss}>
        ?
      </Label>
      <Label x={pairC(0)} y={CAP_Y + 84} size={24} color={WRONG} opacity={miss}>
        missed?
      </Label>
      {v('probe') * (1 - v('l0Out')) > 0.01 &&
        (() => {
          const pr = smooth(v('probe'));
          const x = pairC(2);
          const yTop = SY - TH / 2;
          const y = lerp(yTop - 120, yTop - 4, pr);
          return (
            <g opacity={1 - v('l0Out')}>
              <line x1={x} y1={yTop - 150} x2={x} y2={y} stroke={ROSE} strokeWidth={6} strokeLinecap="round" />
              <circle cx={x} cy={y} r={11} fill={ROSE_LIT} />
              <ellipse cx={x} cy={yTop} rx={90} ry={26} fill={`url(#${UID}-glow-rose)`} opacity={pr} />
              <Label x={x} y={yTop - 164} size={28} color={ROSE_LIT} opacity={clamp01(pr * 2)}>
                next-prediction loss
              </Label>
            </g>
          );
        })()}
      <Label x={72} y={SY + 108 + dropY} size={24} anchor="start" color={DIM} weight={500} opacity={v('exLabel') * filmOpacity * (1 - clamp01(v('big') * 3))}>
        an example: 3 blocks
      </Label>

      {/* ── line 1 / 2 labels under the strip ─────────────────────────── */}
      <Label x={752} y={CAP_Y + 58} size={28} opacity={v('recLabel') * (1 - v('l1Out'))}>
        recorded: <tspan fill={IMG_LIT}>noisy in</tspan>, clean out
      </Label>
      <Label x={752} y={CAP_Y + 58} size={28} opacity={v('rebuildLabel') * (1 - l2Out)}>
        history encodings: <tspan fill={ROSE_LIT}>rebuilt, gradient on</tspan>
      </Label>
      {/* gradient drops from pass 2 into each encoding */}
      {rebuild > 0.01 &&
        rebuild < 1 &&
        [0, 1, 2].map((k) => {
          const u = stag(rebuild, k, 3, 1);
          if (u <= 0 || u >= 1) return null;
          const x = stripX(2 + 2 * k, 1);
          const y = lerp(214, CAP_Y, smooth(u));
          return <circle key={k} cx={x + 62} cy={y} r={7} fill={ROSE_LIT} opacity={bump(u)} />;
        })}

      {/* ── the grid (lines 3 to 5) ───────────────────────────────────── */}
      {fold > 0.01 &&
        [gA, gB].map((g, gi) => {
          const o = gi === 0 ? 1 : v('twin');
          if (o <= 0.01) return null;
          const cellsIn = clamp01((fold - 0.45) / 0.55);
          const qHi = v('qHi') * (1 - v('l3Out'));
          const pHi = v('pHi') * (1 - v('l3Out'));
          const u3 = v('u3Hi') * (1 - v('l3Out'));
          const never = v('never') * (1 - v('l3Out'));
          const snap = smooth(v('snap'));
          const shapes = v('shapes') * (1 - (gi === 0 ? 0 : 0));
          const x0 = g.x - (GW / 2) * g.s;
          const y0 = g.y - (GH / 2) * g.s;
          return (
            <g key={gi} opacity={o}>
              <g transform={`translate(${x0},${y0}) scale(${g.s})`}>
                {CAN.map((row, r) =>
                  row.map((can, c) => {
                    const u = stag(cellsIn, r + c * 0.3, 7, 2);
                    if (u <= 0) return null;
                    const isURow = r % 2 === 1;
                    const isZCol = c >= 3 && c % 2 === 1;
                    let fill = can ? '#cdd6e4' : '#1b2231';
                    let op = can ? 0.88 : 1;
                    if (can && isURow && qHi > 0.01) fill = qHi > 0.5 ? '#f3c27a' : fill;
                    if (can && isZCol && pHi > 0.01 && !(isURow && qHi > 0.5)) fill = pHi > 0.5 ? '#ffffff' : fill;
                    if (u3 > 0.01) op *= r === 5 ? 1 : 1 - 0.6 * u3;
                    const sz = (CELL - 6) * smooth(u);
                    return (
                      <rect
                        key={`${r}-${c}`}
                        x={c * CELL + CELL / 2 - sz / 2}
                        y={r * CELL + CELL / 2 - sz / 2}
                        width={sz}
                        height={sz}
                        rx={7}
                        fill={fill}
                        opacity={op}
                        stroke={can ? 'none' : '#323b50'}
                        strokeWidth={2}
                      />
                    );
                  }),
                )}
                {/* the U3 row's glow */}
                {u3 > 0.01 && (
                  <rect x={-4} y={5 * CELL - 3} width={GW + 8} height={CELL + 6} rx={12} fill="none" stroke={IMG_LIT} strokeWidth={4} opacity={u3} />
                )}
                {never > 0.01 && (
                  <g opacity={never}>
                    <rect x={7 * CELL + 3} y={5 * CELL + 3} width={CELL - 6} height={CELL - 6} rx={7} fill="none" stroke={WRONG} strokeWidth={4} />
                    <line x1={7 * CELL + 10} y1={6 * CELL - 10} x2={8 * CELL - 10} y2={5 * CELL + 10} stroke={WRONG} strokeWidth={6} strokeLinecap="round" />
                  </g>
                )}
                {/* call shapes: one big call (replay, before) or one per block (rollout) */}
                {shapes > 0.01 &&
                  (gi === 1 || snap > 0.001
                    ? CALLS.map(([r0, r1], k) => {
                        const tY0 = r0 * CELL - 4;
                        const tY1 = r1 * CELL + 4;
                        const yy0 = gi === 1 ? tY0 : lerp(-4, tY0, snap);
                        const yy1 = gi === 1 ? tY1 : lerp(GH + 4, tY1, snap);
                        return (
                          <rect key={k} x={-8} y={yy0 + 3} width={GW + 16} height={yy1 - yy0 - 6} rx={12} fill="none" stroke={BLUE_LIT} strokeWidth={6} opacity={shapes} />
                        );
                      })
                    : <rect x={-8} y={-4} width={GW + 16} height={GH + 8} rx={14} fill="none" stroke={BLUE_LIT} strokeWidth={6} opacity={shapes} />)}
              </g>
              {/* row tiles of the second grid (the first grid's row tiles are the strip's tiles) */}
              {gi === 1 &&
                Array.from({ length: 7 }, (_, r) => {
                  const p = toScreen(g, -42, CELL * (r + 0.5));
                  const isU = r % 2 === 1;
                  return <MiniFrame key={r} uid={UID} cx={p.x} cy={p.y} w={64 * g.s} kind={r === 0 ? 'ref' : isU ? 'noisy' : 'clean'} noise={0.9} step={step} seed={r * 5 + 3} />;
                })}
              {/* column names */}
              {COLS_N.map((n, c) => {
                const p = toScreen(g, c * CELL + CELL / 2, -14);
                return (
                  <Label key={n} x={p.x} y={p.y} size={22} weight={700} color={c === 1 ? GOLD : SOFT} opacity={cellsIn * (1 - v('l3Out')) * (gi === 0 ? 1 : 0)}>
                    {n}
                  </Label>
                );
              })}
            </g>
          );
        })}

      {/* grid labels (line 3) */}
      {(() => {
        const o = 1 - v('l3Out');
        const r3 = toScreen(gA, 0, CELL * 3.5);
        const rU3 = toScreen(gA, GW, CELL * 5.5);
        const top = toScreen(gA, GW, CELL * 1);
        return (
          <g>
            <Label x={r3.x - 100} y={r3.y - 6} size={28} anchor="end" color={IMG_LIT} opacity={v('qHi') * o}>noisy query:</Label>
            <Label x={r3.x - 100} y={r3.y + 26} size={26} anchor="end" opacity={v('qHi') * o}>asks the history</Label>
            <Label x={top.x + 26} y={top.y - 10} size={28} anchor="start" color="#ffffff" opacity={v('pHi') * o}>clean publication:</Label>
            <Label x={top.x + 26} y={top.y + 22} size={26} anchor="start" opacity={v('pHi') * o}>posted as history</Label>
            <Label x={rU3.x + 26} y={rU3.y - 8} size={28} anchor="start" color={IMG_LIT} opacity={v('u3Hi') * o}>U3 reads:</Label>
            <Label x={rU3.x + 26} y={rU3.y + 24} size={26} anchor="start" opacity={v('u3Hi') * o}>text, C0, Z1, Z2, U3</Label>
          </g>
        );
      })()}

      {/* twin labels (lines 4 and 5) */}
      {v('twin') > 0.01 &&
        (() => {
          const o4 = 1 - v('l4Out');
          const o5 = 1 - v('l5Out');
          const tw = v('twin');
          const flick = v('neq') > 0 && v('neq') < 1 ? 1 : 0.65 + 0.35 * Math.abs(Math.sin(life * 260));
          return (
            <g opacity={tw}>
              <Label x={gA.x} y={gA.y - (GH / 2) * gA.s - 36} size={28} color={SOFT} opacity={v('shapes') * o5}>replay</Label>
              <Label x={gB.x} y={gB.y - (GH / 2) * gB.s - 36} size={28} color={SOFT} opacity={v('shapes') * o5}>rollout</Label>
              <Label x={644} y={262} size={80} weight={800} opacity={v('eq') * o5}>=</Label>
              <Label x={644} y={300} size={28} opacity={v('eq') * o5}>same mask</Label>
              <Label x={644} y={356} size={26} color={BLUE_LIT} opacity={v('shapes') * o4}>different call shapes</Label>
              <Label x={644} y={408} size={44} weight={800} color={WRONG} opacity={v('neq') * o4 * flick}>≠ ?</Label>
              <Label x={644} y={446} size={24} opacity={v('neq') * o4}>tiny rounding differences</Label>
              <Label x={644} y={474} size={22} color={DIM} weight={500} opacity={v('neq') * o4}>(schematic, not measured)</Label>
              <Label x={644} y={356} size={26} opacity={v('chk1') * o5}>same block calls <tspan fill="#5fe0a8">✓</tspan></Label>
              <Label x={644} y={400} size={26} opacity={v('chk2') * o5}>same key and value order <tspan fill="#5fe0a8">✓</tspan></Label>
              <Label x={644} y={444} size={26} opacity={v('chk3') * o5}>same projection grouping <tspan fill="#5fe0a8">✓</tspan></Label>
              {[gA, gB].map((g, gi) => (
                <g key={gi}>
                  {[3, 5, 7].map((c, k) => {
                    const u = stag(v('chips'), k, 3, 1) * o5;
                    if (u <= 0) return null;
                    const p = toScreen(g, c * CELL + CELL / 2, GH + 34);
                    return (
                      <g key={c} opacity={u}>
                        <circle cx={p.x} cy={p.y} r={15} fill={SOFT} />
                        <text x={p.x} y={p.y + 7} fontSize={20} fontWeight={800} fontFamily={ui} fill="#141925" textAnchor="middle">
                          {k + 1}
                        </text>
                      </g>
                    );
                  })}
                </g>
              ))}
              <Label x={644} y={482} size={22} color={DIM} weight={500} opacity={v('chk2') * o5}>
                keys, values: what a frame saves
              </Label>
            </g>
          );
        })()}

      {/* ── line 6: the gradient's path ───────────────────────────────── */}
      {v('loss') * (1 - l6Out) > 0.01 && (
        <g opacity={1 - l6Out}>
          <circle cx={u3x} cy={SY - TH / 2 - 4} r={12} fill={ROSE_LIT} />
          <ellipse cx={u3x} cy={SY - TH / 2} rx={90} ry={28} fill={`url(#${UID}-glow-rose)`} />
          <Label x={u3x} y={170} size={28} color={ROSE_LIT} opacity={v('loss')}>loss on a later prediction</Label>
          {flow > 0.01 && (
            <g>
              <path d={flowPath} fill="none" stroke={ROSE} strokeWidth={14} strokeLinecap="round" opacity={0.25} strokeDasharray={flowLen} strokeDashoffset={flowLen * (1 - flow)} />
              <path d={flowPath} fill="none" stroke={ROSE_LIT} strokeWidth={5} strokeLinecap="round" strokeDasharray={flowLen} strokeDashoffset={flowLen * (1 - flow)} />
            </g>
          )}
          <Label x={z1x} y={CAP_Y + 84} size={28} opacity={v('reach')}>
            reaches the <tspan fill={ROSE_LIT}>history encoding</tspan>
          </Label>
          {v('stop') > 0.01 &&
            (() => {
              const st = smooth(v('stop'));
              const yb = SY + TH / 2 + 14;
              const y = lerp(CAP_Y - 12, yb, st);
              return (
                <g>
                  <line x1={z1x} y1={CAP_Y - 12} x2={z1x} y2={y} stroke={ROSE_LIT} strokeWidth={5} strokeLinecap="round" />
                  {st > 0.9 && <line x1={z1x - 22} y1={yb} x2={z1x + 22} y2={yb} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />}
                  <Label x={z1x} y={214} size={28} opacity={clamp01(st * 2 - 0.6)}>
                    stops at the <tspan fill={SOFT}>recorded frame</tspan>
                  </Label>
                </g>
              );
            })()}
        </g>
      )}

      {/* ── line 7: the replayed prediction and its two losses ────────── */}
      {v('pred') * (1 - v('l7Out')) > 0.01 &&
        (() => {
          const o = 1 - v('l7Out');
          const pr = smooth(v('pred'));
          const PX = 690;
          const PY = 196;
          const pw = 200;
          const ph = (pw * 360) / 624;
          const top = SY + dropY - TH / 2 - 4;
          const px = lerp(u3x, PX, pr);
          const py = lerp(top - 40, PY, pr);
          const ch = v('chain');
          const cr = v('cross');
          const steps = [300, 405, 510];
          return (
            <g opacity={o}>
              {ch > 0.01 && (
                <g opacity={ch * (1 - 0.55 * cr)}>
                  {steps.map((x, k) => (
                    <g key={x}>
                      <MiniFrame uid={UID} cx={x} cy={PY} w={90} kind="noisy" noise={0.95 - k * 0.3} step={step} seed={40 + k} />
                      <path d={`M ${x + 50} ${PY} L ${x + 62} ${PY}`} stroke={SOFT} strokeWidth={3} />
                      <path d={arrowHead(x + 64, PY, 0, 8)} fill="none" stroke={SOFT} strokeWidth={3} />
                    </g>
                  ))}
                </g>
              )}
              {cr > 0.01 && (
                <g>
                  <line x1={240} y1={164} x2={240 + 336 * cr} y2={164 + 64 * cr} stroke={WRONG} strokeWidth={6} strokeLinecap="round" />
                  <line x1={240} y1={228} x2={240 + 336 * cr} y2={228 - 64 * cr} stroke={WRONG} strokeWidth={6} strokeLinecap="round" />
                  <Label x={405} y={278} size={26} opacity={clamp01(cr * 2)}>
                    sampling steps: <tspan fill={WRONG}>not kept</tspan>
                  </Label>
                </g>
              )}
              <path d={`M ${u3x} ${top} C ${u3x} ${top - 60}, ${px} ${py + 140}, ${px} ${py + ph / 2 + 4}`} fill="none" stroke={IMG_LIT} strokeWidth={4} opacity={pr} />
              <MiniFrame uid={UID} cx={px} cy={py} w={lerp(TW, pw, pr)} kind="clean" opacity={pr} glow={0.6} />
              <Label x={PX} y={PY - ph / 2 - 18} size={28} color={IMG_LIT} opacity={pr}>replayed prediction</Label>
              {[
                { n: 'dmd' as Num, y: 120, a: 'distribution matching:', b: 'match a teacher' },
                { n: 'adv' as Num, y: 236, a: 'adversarial loss:', b: 'judge of real vs fake' },
              ].map(({ n, y, a, b }) => {
                const u = smooth(v(n));
                if (u <= 0.01) return null;
                const fx = lerp(1000, 880, u);
                const tx = PX + pw / 2 + 12;
                const ty = y < 160 ? PY - 26 : PY + 26;
                return (
                  <g key={n} opacity={u}>
                    <line x1={fx - 10} y1={y - 8} x2={tx + 6} y2={ty} stroke={ROSE_LIT} strokeWidth={4} strokeLinecap="round" />
                    <path d={arrowHead(tx + 2, ty, Math.atan2(ty - (y - 8), tx - fx), 14)} fill="none" stroke={ROSE_LIT} strokeWidth={4} strokeLinecap="round" />
                    <Label x={fx} y={y - 12} size={28} anchor="start" color={ROSE_LIT}>{a}</Label>
                    <Label x={fx} y={y + 18} size={24} anchor="start" color={SOFT} weight={500}>{b}</Label>
                  </g>
                );
              })}
            </g>
          );
        })()}

      {/* ── line 8: the frame fixed, its memory improving, the live stream ── */}
      {big > 0.01 && (
        <g>
          <Label x={720} y={214} size={32} anchor="start" opacity={v('fixedBig')}>
            the frame: <tspan fill={LOCK}>fixed</tspan>
          </Label>
          <Label x={690} y={382} size={30} anchor="start" opacity={v('mem')}>
            the memory of it: <tspan fill={ROSE_LIT}>can improve</tspan>
          </Label>
          {v('mem') > 0.01 &&
            (() => {
              const u = smooth(v('mem'));
              const y0 = 352 - 10 * Math.sin(life * 60) * 0;
              return (
                <g opacity={u}>
                  <line x1={668} y1={y0 + 34} x2={668} y2={y0 + 34 - 40 * u} stroke={ROSE_LIT} strokeWidth={6} strokeLinecap="round" />
                  <path d={arrowHead(668, y0 + 30 - 40 * u, -Math.PI / 2, 14)} fill="none" stroke={ROSE_LIT} strokeWidth={6} strokeLinecap="round" />
                </g>
              );
            })()}
          {v('stream') > 0.01 &&
            (() => {
              const st = smooth(v('stream'));
              const wx = 1020;
              return (
                <g opacity={st}>
                  <rect x={wx} y={440} width={190} height={58} rx={16} fill="none" stroke={BLUE_LIT} strokeWidth={3} strokeDasharray="10 8" />
                  {Array.from({ length: 22 }, (_, k) => {
                    const x = 80 + k * 26 + st * 420 + ((life * 900) % 26);
                    if (x > wx + 175) return null;
                    const o = x < 80 ? 0 : 1;
                    return <Bead key={k} uid={UID} x={x} y={474} kind={k % 9 === 0 ? 'gold' : 'blue'} geo={0} opacity={o * (x > wx ? 0.9 : 1)} scale={0.9} />;
                  })}
                </g>
              );
            })()}
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
