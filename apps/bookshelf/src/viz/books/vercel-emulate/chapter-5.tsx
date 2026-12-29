// Vercel Emulate, chapter 5: the same sign-in on two lanes — the real provider in grey above, the emulator in amber
// below — four steps in lockstep, three places where they differ, the app code shared by both, and one last road.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  APP_LT,
  AppBox,
  Avatar,
  BAD,
  Broom,
  Browser,
  CastDefs,
  Cookie,
  Cues,
  Cursor,
  DIM,
  EMU_LT,
  GOOD,
  Glow,
  INK,
  MONO,
  Motes,
  OCTO_LT,
  Padlock,
  Page,
  REAL_LT,
  Road,
  T,
  TOKEN_LT,
  Tag,
  TokenKey,
  Tower,
  clamp,
  lerp,
  makeMotes,
  mix,
  stag,
  towerGeo,
  wave,
} from './cast';
import recording from './chapter-5.voice.json';

const voice = voiceTrack(recording);
const ID = 'vercel-emulate-5';
const MOTES = makeMotes(mulberry32(55));

const TOP_Y = 210;
const BOT_Y = 430;
const MID_Y = 320;
const LX0 = 270;
const LX1 = 1110;
const COLS = [380, 570, 760, 950];
const STEPS = ['authorize', 'redirect + code', 'token exchange', 'user info'];
const CAR_S = 0.6;
const CAR0 = 330;

const BARS_X = [560, 680, 800];
const UNIT = 28;

const CHAIN = [
  { text: 'seed: octocat', x: 220, w: 210 },
  { text: 'picker', x: 445, w: 150 },
  { text: 'code → token', x: 670, w: 210 },
  { text: 'session → dashboard', x: 960, w: 290 },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const at = (l: number) => voice.at(l);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  c.set('carX', 170, 0);
  c.move('carX', CAR0, 0.2, 5.5);

  // ── line 0: one sign-in, then two worlds side by side
  c.in('road', 0, 0.5);
  c.in('q', on(0, 'how') - 0.15, 0.5, ease.pop);
  c.out('q', on(0, 'both') + 0.3, 0.5);
  c.in('split', on(0, 'both') - 0.1, 1.2, ease.move);
  c.in('names', on(0, 'worlds') - 0.1, 0.6);
  c.in('sameLbl', on(0, 'side by') - 0.1, 0.6);
  c.out('sameLbl', at(1) + 0.6, 0.5);

  // ── line 1: the same four steps, in lockstep
  c.in('s0', on(1, 'authorize') - 0.1, 0.4, ease.pop);
  c.in('s1', on(1, 'redirect') - 0.1, 0.4, ease.pop);
  c.in('s2', on(1, 'token') - 0.1, 0.4, ease.pop);
  c.in('s3', on(1, 'user') - 0.1, 0.4, ease.pop);
  c.move('carX', COLS[0], on(1, 'authorize') - 0.4, 0.5);
  c.move('carX', COLS[1], on(1, 'redirect') - 0.4, 0.5);
  c.move('carX', COLS[2], on(1, 'token') - 0.4, 0.5);
  c.move('carX', COLS[3], on(1, 'user') - 0.4, 0.5);
  c.in('ep', on(1, 'user') - 0.05, 0.5);
  c.out('cars', at(2) + 0.6, 0.5);
  c.set('cars', 1, 0);

  // ── line 2: token response formats
  c.out('ep', at(2) + 0.6, 0.4);
  c.out('stepLbl', at(2) + 0.6, 0.4);
  c.set('stepLbl', 1, 0);
  c.in('accept', on(2, 'Ask') - 0.1, 0.6, ease.move);
  c.in('botCard', on(2, 'sends') - 0.1, 0.5, ease.pop);
  c.in('topCard', on(2, 'GitHub') - 0.1, 0.5, ease.pop);
  c.out('accept', on(2, 'emulator#2') - 0.2, 0.4);
  c.in('flip', on(2, 'sends#2') - 0.1, 0.7, ease.move);

  // ── line 3: three places; first, the proof
  c.out('cards', at(3) + 0.4, 0.5);
  c.set('cards', 1, 0);
  c.in('heads', on(3, 'three') - 0.1, 0.9, ease.linear);
  c.in('h0', on(3, 'First') - 0.1, 0.4);
  c.in('pw', on(3, 'password') - 0.1, 0.5);
  c.in('twofa', on(3, 'second') - 0.1, 0.5);
  c.in('pick', on(3, 'one-click') - 0.2, 0.5);
  c.in('click', on(3, 'picker') - 0.05, 0.3);

  // ── line 4: second, the memory
  c.out('proof', at(4), 0.5);
  c.set('proof', 1, 0);
  c.out('h0', at(4), 0.4);
  c.in('h1', on(4, 'Second') - 0.1, 0.4);
  c.in('dc', on(4, 'datacenter') - 0.3, 0.6);
  c.in('mem', on(4, 'in-memory') - 0.2, 0.6);
  c.in('seedFeed', on(4, 'seed') - 0.3, 0.8, ease.move);

  // ── line 5: third, time
  c.out('memory', at(5), 0.5);
  c.set('memory', 1, 0);
  c.out('h1', at(5), 0.4);
  c.in('h2', on(5, 'Third') - 0.1, 0.4);
  c.in('grow', on(5, 'accumulates') - 0.2, 2.2, ease.linear);
  c.in('runs', on(5, 'resets') - 0.2, 3.4, ease.linear);
  c.in('sameSeed', on(5, 'every') - 0.1, 0.5);

  // ── line 6: your app code is not on the list
  c.out('time', at(6), 0.5);
  c.set('time', 1, 0);
  c.out('h2', at(6), 0.4);
  c.in('app', on(6, 'not') - 0.3, 0.8, ease.move);
  c.in('notList', on(6, 'not') - 0.1, 0.5, ease.pop);
  c.out('heads', on(6, 'routes') - 0.2, 0.5);
  c.in('i0', on(6, 'routes') - 0.1, 0.4);
  c.in('i1', on(6, 'fields') - 0.1, 0.4);
  c.in('i2', on(6, 'session') - 0.1, 0.4);

  // ── line 7: code you own; skipped proof; tokens that never expire
  c.in('own', on(7, 'code you own') - 0.2, 0.6);
  c.in('skip', on(7, 'skips') - 0.1, 0.5);
  c.in('never', on(7, 'never') - 0.1, 0.9, ease.move);
  c.in('eight', on(7, 'expiring') - 0.1, 1.0, ease.move);

  // ── line 8: the journey, end to end
  for (const k of ['app', 'skip', 'never', 'eight', 'own']) c.out(k, at(8), 0.5);
  c.in('chain', on(8, 'seed') - 0.3, 0.5);
  c.in('hide', at(8), 0.6);
  c.out('hide', at(9) - 0.1, 0.6);
  c.set('place', 0, 0);
  c.set('place', 1, at(8) + 0.8);
  c.set('walk', 0, 0);
  c.to('walk', 0, on(8, 'seed') - 0.1, 0.4);
  c.to('walk', 1, on(8, 'picker') - 0.1, 0.6, ease.move);
  c.to('walk', 2, on(8, 'code') - 0.1, 0.6, ease.move);
  c.to('walk', 3, on(8, 'session') - 0.1, 0.6, ease.move);

  // ── line 9: same dance, tamer partner
  c.out('chain', at(9) - 0.2, 0.5);
  c.in('final', at(9) - 0.1, 1.4, ease.move);
  c.in('tamer', on(9, 'Same') - 0.05, 0.6);
  c.in('title', on(9, 'signed-in') - 0.1, 0.6);
  c.in('drive', on(9, 'emulate') - 0.3, 2.4, ease.move);

  return { tl, c };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const split = v('split');
  const fin = v('final');
  const laneO = 1 - clamp(fin * 2);
  const topY = lerp(MID_Y, TOP_Y, split);
  const botY = lerp(MID_Y, BOT_Y, split);
  const carX = v('carX');
  const lit = (i: number) => v(`s${i}`);

  // towers: at the lanes' ends, then out to the final road
  // the towers jump to their last places while hidden behind the journey of line 8
  const pl = v('place') > 0.5;
  const tt = pl ? towerGeo(200, 420, 240, 240) : towerGeo(1170, topY + 17, 100, 150);
  const bt = pl ? towerGeo(1080, 420, 240, 240) : towerGeo(1170, botY + 17, 100, 150);
  const hide = v('hide');
  const towerO = v('names') * (1 - hide);

  // time: bars per run
  const grow = v('grow');
  const runs = v('runs');
  const topH = (i: number) => UNIT * (1 + (i + 1) * 0.8 * stag(grow, i, 3, 0.3));
  const botH = (i: number) => {
    const p = stag(runs, i, 3, 0.2);
    // rises during the run, then the broom cuts it back to the seed
    const up = clamp(p * 2);
    const cut = clamp(p * 2 - 1);
    return UNIT * (1 + up * (1 - cut) * 1.2);
  };

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-fade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={EMU_LT} />
          <stop offset="0.75" stopColor={EMU_LT} />
          <stop offset="1" stopColor={EMU_LT} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />
      <Motes pts={MOTES} t={t} />

      {/* ───── the two lanes ───── */}
      {laneO > 0 && (
        <g opacity={laneO}>
          <g opacity={1 - 0.75 * hide}>
          <Glow id={ID} k="real" x={690} y={topY} r={520} ry={60} o={0.35 * split} />
          <Glow id={ID} k="emu" x={690} y={botY} r={520} ry={60} o={0.35 * split} />
          <Road id={ID} x1={LX0} x2={LX1} y={topY} flow={t * 30} h={30} o={v('road')} />
          {split > 0 && (
            <g>
              <Road id={ID} x1={LX0} x2={LX1} y={botY} flow={t * 30} h={30} />
              <rect x={LX0} y={botY - 15} width={LX1 - LX0} height={30} rx={15} fill={EMU_LT} opacity={0.12 * split} />
            </g>
          )}
          <T x={640} y={150} size={44} weight={800} color={INK} o={v('q')}>
            how much was real?
          </T>
          <T x={50} y={topY + 9} size={28} anchor="start" weight={750} color={REAL_LT} o={v('names') * (1 - hide)}>
            real provider
          </T>
          <T x={50} y={botY + 9} size={28} anchor="start" weight={750} color={EMU_LT} o={v('names') * (1 - hide)}>
            emulator
          </T>
          <T x={760} y={MID_Y + 9} size={26} weight={700} color={DIM} o={v('sameLbl')}>
            same sign-in, side by side
          </T>

          {/* the four stops, in the same columns on both lanes */}
          {COLS.map((x, i) => {
            const o = lit(i);
            if (o <= 0) return null;
            return (
              <g key={i} opacity={o}>
                {[topY, botY].map((y, k) => (
                  <g key={k}>
                    <circle cx={x} cy={y} r={22} fill="#0b1020" stroke={k === 0 ? REAL_LT : EMU_LT} strokeWidth={4} />
                    <circle cx={x} cy={y} r={9} fill={k === 0 ? REAL_LT : EMU_LT} opacity={0.6 + 0.4 * wave(t, 2, i)} />
                  </g>
                ))}
                <line x1={x} y1={topY + 24} x2={x} y2={botY - 24} stroke={DIM} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 8" />
                <g opacity={v('stepLbl')}>
                  <rect x={x - 91} y={MID_Y - 22} width={182} height={42} rx={21} fill="#0b1020" stroke={DIM} strokeOpacity={0.4} strokeWidth={2} />
                  <T x={x} y={MID_Y + 7} size={21} weight={750}>
                    {STEPS[i]}
                  </T>
                </g>
              </g>
            );
          })}
          {v('ep') > 0 && (
            <g opacity={v('ep')}>
              <text x={COLS[3]} y={topY + 52} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill={REAL_LT}>
                GET api.github.com/user
              </text>
              <text x={COLS[3]} y={botY + 52} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill={EMU_LT}>
                GET /user
              </text>
            </g>
          )}

          {/* the same browser on each lane */}
          {v('cars') > 0 &&
            [topY, botY].map((y, k) => <Browser key={k} id={ID} x={carX} y={y - 2} s={CAR_S} spin={carX / 40} o={v('cars') * (k === 1 ? split : 1)} />)}

          </g>
          {/* ───── line 2: the token response ───── */}
          {v('cards') > 0 && (
            <g opacity={v('cards')}>
              {v('accept') > 0 && (
                <g opacity={v('accept')} transform={`translate(${(1 - v('accept')) * -60},0)`}>
                  <rect x={COLS[2] - 260} y={BOT_Y + 44} width={520} height={44} rx={10} fill="#0e1626" stroke={EMU_LT} strokeWidth={2.5} />
                  <text x={COLS[2]} y={BOT_Y + 74} textAnchor="middle" fontFamily={MONO} fontSize={20} fontWeight={700} fill={EMU_LT}>
                    Accept: application/x-www-form-urlencoded
                  </text>
                </g>
              )}
              {[
                { y: topY, o: v('topCard'), head: 'GitHub default: form-encoded', body: 'access_token=…&token_type=bearer', col: REAL_LT, flip: 0 },
                { y: botY, o: v('botCard'), head: v('flip') > 0.5 ? 'emulator default: JSON' : 'asked for form → sends form', body: v('flip') > 0.5 ? '{ "access_token": "…" }' : 'access_token=…&token_type=bearer', col: EMU_LT, flip: v('flip') },
              ].map((cd, k) => {
                if (cd.o <= 0) return null;
                const sy = Math.abs(Math.cos(Math.PI * cd.flip));
                return (
                  <g key={k} opacity={cd.o} transform={`translate(${COLS[2]},${cd.y - 62}) scale(1,${sy})`}>
                    <rect x={-250} y={-46} width={500} height={92} rx={14} fill="#121826" stroke={cd.col} strokeWidth={3} />
                    <T x={-228} y={-14} size={24} anchor="start" weight={750} color={cd.col}>
                      {cd.head}
                    </T>
                    <text x={-228} y={24} fontFamily={MONO} fontSize={22} fontWeight={700} fill={INK}>
                      {cd.body}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* ───── the three headings ───── */}
          {v('heads') > 0 &&
            ['1  the proof', '2  the memory', '3  time'].map((h, i) => {
              const o = stag(v('heads'), i, 3, 1);
              const on = v(`h${i}`);
              return (
                <g key={h} opacity={o}>
                  <rect x={400 + i * 240 - 100} y={44} width={200} height={42} rx={21} fill={on > 0.5 ? EMU_LT : 'none'} fillOpacity={0.16} stroke={mix('#56627a', EMU_LT, on)} strokeWidth={2.5} />
                  <T x={400 + i * 240} y={74} size={26} weight={800} color={mix('#7d8aa0', '#ffffff', on)}>
                    {h}
                  </T>
                </g>
              );
            })}

          {/* 1: the proof */}
          {v('proof') > 0 && (
            <g opacity={v('proof')}>
              <g opacity={v('pw')}>
                <rect x={430} y={topY - 92} width={200} height={42} rx={8} fill="#0b1020" stroke={REAL_LT} strokeWidth={2.5} />
                {[0, 1, 2, 3, 4, 5, 6].map((k) => (
                  <circle key={k} cx={456 + k * 24} cy={topY - 71} r={6} fill={REAL_LT} />
                ))}
                <T x={530} y={topY - 26} size={24} weight={700} color={REAL_LT}>
                  password
                </T>
              </g>
              <g opacity={v('twofa')}>
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <rect key={k} x={660 + k * 30} y={topY - 92} width={24} height={42} rx={5} fill="#0b1020" stroke={REAL_LT} strokeWidth={2.5} />
                ))}
                <T x={747} y={topY - 26} size={24} weight={700} color={REAL_LT}>
                  second factor
                </T>
              </g>
              <g opacity={v('pick')}>
                {['other', 'other', 'octo'].map((w, k) => (
                  <Avatar key={k} id={ID} x={460 + k * 62} y={botY - 66} r={24} who={w as 'octo' | 'other'} glow={k === 2 ? 0.6 * v('click') : 0} />
                ))}
                <Cursor x={590} y={botY - 66} o={v('pick')} press={v('click')} />
                <T x={640} y={botY - 56} size={28} anchor="start" weight={800} color={EMU_LT}>
                  one-click picker
                </T>
              </g>
            </g>
          )}

          {/* 2: the memory */}
          {v('memory') > 0 && (
            <g opacity={v('memory')}>
              <g opacity={v('dc')}>
                {[
                  [520, -70, 50],
                  [570, -86, 60],
                  [630, -72, 48],
                  [575, -58, 70],
                ].map(([x, dy, r], k) => (
                  <ellipse key={k} cx={x} cy={topY + dy} rx={r} ry={r * 0.55} fill="#3a4659" />
                ))}
                <Padlock x={575} y={topY - 74} s={1.1} color="#cbd5e1" />
                <T x={700} y={topY - 60} size={26} anchor="start" weight={700} color={REAL_LT}>
                  a datacenter you can't see
                </T>
              </g>
              <g opacity={v('mem')}>
                <rect x={540} y={botY - 112} width={130} height={80} rx={12} fill="#2b2006" stroke={EMU_LT} strokeWidth={3} />
                {[0, 1, 2].map((k) => (
                  <rect key={k} x={556} y={botY - 98 + k * 20} width={98 * stag(v('seedFeed'), k, 3, 1)} height={12} rx={4} fill={[OCTO_LT, '#94a3b8', TOKEN_LT][k]} />
                ))}
                <g transform={`translate(${lerp(430, 460, v('seedFeed'))},${botY - 112})`}>
                  <Page x={0} y={0} w={56} h={70} />
                </g>
                <T x={700} y={botY - 76} size={26} anchor="start" weight={700} color={EMU_LT}>
                  in-memory store,
                </T>
                <T x={700} y={botY - 44} size={26} anchor="start" weight={700} color={EMU_LT}>
                  booted from your seed
                </T>
              </g>
            </g>
          )}

          {/* 3: time */}
          {v('time') > 0 && (
            <g opacity={v('time')}>
              {grow > 0 &&
                BARS_X.map((x, i) => {
                  const h = topH(i);
                  return <rect key={i} x={x - 28} y={topY - 18 - h} width={56} height={h} rx={6} fill={REAL_LT} opacity={stag(grow, i, 3, 0.3) > 0 ? 0.85 : 0.3} />;
                })}
              {grow > 0 && (
                <T x={880} y={topY - 50} size={24} anchor="start" weight={700} color={REAL_LT}>
                  state accumulates
                </T>
              )}
              {runs > 0 && (
                <g>
                  <line x1={BARS_X[0] - 50} y1={botY - 18 - UNIT} x2={BARS_X[2] + 50} y2={botY - 18 - UNIT} stroke={EMU_LT} strokeWidth={2} strokeDasharray="5 6" />
                  <T x={BARS_X[0] - 58} y={botY - 18 - UNIT + 7} size={22} anchor="end" weight={700} color={EMU_LT}>
                    seed
                  </T>
                  {BARS_X.map((x, i) => {
                    const h = botH(i);
                    const p = stag(runs, i, 3, 0.2);
                    return (
                      <g key={i} opacity={p > 0 ? 1 : 0}>
                        <rect x={x - 28} y={botY - 18 - h} width={56} height={h} rx={6} fill={EMU_LT} opacity={0.85} />
                        {p > 0.45 && p < 0.95 && <Broom x={x + 10} y={botY - 18 - UNIT - 4} s={0.32} rot={-60 + 40 * Math.sin(t * 10)} />}
                      </g>
                    );
                  })}
                  <T x={880} y={botY - 50} size={24} anchor="start" weight={700} color={EMU_LT}>
                    reset between tests
                  </T>
                </g>
              )}
              {(grow > 0 || runs > 0) &&
                BARS_X.map((x, i) => (
                  <T key={i} x={x} y={MID_Y + 8} size={22} weight={700} color={DIM}>
                    {`run ${i + 1}`}
                  </T>
                ))}
              <T x={BARS_X[1]} y={MID_Y + 40} size={20} weight={600} color={DIM} o={grow > 0 ? 1 : 0}>
                a sketch, not data
              </T>
              <T x={BARS_X[1]} y={botY + 58} size={24} weight={700} color={GOOD} o={v('sameSeed')}>
                every run starts from the seed
              </T>
            </g>
          )}

          {/* line 7: skipped proof, tokens that do or don't expire */}
          {v('skip') > 0 && (
            <g opacity={v('skip')}>
              <Tag x={COLS[0]} y={botY - 62} text="password + 2FA" size={24} color={DIM} strike={clamp(v('skip') * 2 - 0.6)} />
              <T x={COLS[0]} y={botY - 100} size={24} weight={800} color={EMU_LT}>
                skipped
              </T>
            </g>
          )}
          {v('never') > 0 && (
            <g opacity={clamp(v('never') * 2)}>
              <TokenKey id={ID} x={870} y={botY - 64} s={0.55} text="" />
              <rect x={930} y={botY - 72} width={175 * v('never')} height={16} rx={8} fill={`url(#${ID}-fade)`} />
              <T x={1010} y={botY - 100} size={26} weight={800} color={EMU_LT}>
                never expires
              </T>
            </g>
          )}
          {v('eight') > 0 && (
            <g opacity={clamp(v('eight') * 2)}>
              <TokenKey id={ID} x={870} y={topY - 64} s={0.55} text="" grey={1} />
              <rect x={930} y={topY - 72} width={120 * v('eight')} height={16} rx={8} fill={REAL_LT} />
              <line x1={1050} y1={topY - 84} x2={1050} y2={topY - 48} stroke={BAD} strokeWidth={4} opacity={clamp(v('eight') * 3 - 2)} />
              <T x={990} y={topY - 100} size={26} weight={800} color={REAL_LT}>
                expiring: 8 hours
              </T>
            </g>
          )}

          {/* line 6: your app, one box across both lanes */}
          {v('app') > 0 && (
            <g opacity={clamp(v('app') * 2)}>
              <Glow id={ID} k="app" x={640} y={MID_Y} r={260} ry={240} o={0.5 + 0.4 * v('own')} />
              <g transform={`translate(640,${MID_Y}) scale(${lerp(0.6, 1, v('app'))}) translate(-640,${-MID_Y})`}>
                <rect x={500} y={110} width={280} height={360} rx={22} fill="#0f2e21" stroke={mix(APP_LT, '#ffffff', 0.4 * v('own'))} strokeWidth={3 + 2 * v('own')} />
                <T x={640} y={156} size={30} weight={800} color="#eafff5">
                  your app code
                </T>
                {['same routes', 'same fields', 'same session'].map((it, i) => (
                  <g key={it} opacity={v(`i${i}`)}>
                    <rect x={526} y={196 + i * 62} width={228} height={46} rx={12} fill={APP_LT} fillOpacity={0.15} stroke={APP_LT} strokeWidth={2} />
                    <T x={640} y={228 + i * 62} size={26} weight={750} color="#eafff5">
                      {it}
                    </T>
                  </g>
                ))}
                <Tag x={640} y={420} text="not on the list" size={24} color={GOOD} o={v('notList')} />
              </g>
              <T x={640} y={512} size={24} weight={650} color={DIM} o={v('i1')}>
                it asks both for JSON
              </T>
            </g>
          )}

          {/* line 8: the journey, end to end */}
          {v('chain') > 0 && (
            <g opacity={v('chain')}>
              {CHAIN.map((ch, i) => {
                const litC = clamp(v('walk') + 1 - i);
                const last = i === CHAIN.length - 1;
                const col = last ? APP_LT : EMU_LT;
                return (
                  <g key={ch.text} opacity={0.35 + 0.65 * clamp(litC)}>
                    {i > 0 && <line x1={CHAIN[i - 1].x + CHAIN[i - 1].w / 2 + 4} y1={MID_Y} x2={ch.x - ch.w / 2 - 6} y2={MID_Y} stroke={col} strokeWidth={4} />}
                    <rect x={ch.x - ch.w / 2} y={MID_Y - 30} width={ch.w} height={60} rx={16} fill={last ? '#0f2e21' : '#1a1405'} stroke={col} strokeWidth={3} />
                    <T x={ch.x} y={MID_Y + 9} size={24} weight={750} color={last ? '#eafff5' : '#ffe3a3'}>
                      {ch.text}
                    </T>
                  </g>
                );
              })}
              {(() => {
                const w = v('walk');
                const i0 = Math.floor(w);
                const f = w - i0;
                const a = CHAIN[Math.min(i0, 3)].x;
                const b = CHAIN[Math.min(i0 + 1, 3)].x;
                const x = lerp(a, b, f);
                const hop = Math.sin(Math.PI * f) * 26;
                return <Avatar id={ID} x={x} y={MID_Y - 70 - hop} r={30} who="octo" glow={0.6} />;
              })()}
            </g>
          )}
        </g>
      )}

      {/* ───── the towers ───── */}
      <Tower id={ID} g={tt} kind="real" sign={pl ? 'github.com' : ''} t={t} o={towerO} />
      <Tower id={ID} g={bt} kind="emu" sign={pl ? 'localhost:4001' : ''} t={t} o={towerO} lit={0.3} />

      {/* ───── the last picture: one road, both partners ───── */}
      {fin > 0 && (
        <g opacity={clamp(fin * 2 - 0.4)}>
          <Road id={ID} x1={320} x2={530} y={420} flow={-t * 30} h={26} />
          <Road id={ID} x1={750} x2={960} y={420} flow={t * 30} h={26} />
          <AppBox id={ID} x={530} y={255} w={220} h={160} host="" screenLabel={1} screen={0.8} />
          <Browser id={ID} x={lerp(790, 900, v('drive'))} y={418} s={0.62} spin={v('drive') * 6} roof={<Cookie id={ID} x={0} y={-28} r={26} label="" o={v('drive')} />} />
          <T x={640} y={130} size={46} weight={800} color={INK} o={v('tamer')}>
            same dance, tamer partner
          </T>
          <T x={640} y={486} size={30} weight={700} color={EMU_LT} o={v('title')}>
            the signed-in test, without the login
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
