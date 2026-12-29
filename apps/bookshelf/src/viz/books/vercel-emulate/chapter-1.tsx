// Vercel Emulate, chapter 1: one road from your app to the provider's tower. The robot browser stalls at the grey
// tower's three doors, the tower is lifted away, the amber emulator drops into its place, and the browser comes home
// with a session cookie.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  APP_LT,
  AppBox,
  Arc,
  BAD,
  BROWSER_LT,
  Browser,
  CastDefs,
  Clock,
  Cookie,
  Cross,
  Cues,
  DIM,
  EMU,
  EMU_LT,
  GOOD,
  Glow,
  INK,
  OCTO_LT,
  OTHER,
  Avatar,
  Motes,
  Padlock,
  REAL_LT,
  Road,
  T,
  Tag,
  Tower,
  clamp,
  lerp,
  makeMotes,
  mix,
  stag,
  textW,
  towerGeo,
  wave,
} from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'vercel-emulate-1';
const MOTES = makeMotes(mulberry32(11));

const ROAD_Y = 490;
const APP = { x: 70, y: 230, w: 240, h: 190 };
const TW = towerGeo(1062, ROAD_Y, 252, 370);
const HOME_X = 420;
const AT_TOWER = 838;
const BOUND_X = 640;

const STEPS = ['open the app', 'sign in', 'dashboard'];
const STEP_X = [400, 640, 880];
const STEP_Y = 160;

const DOORS = ['password', '2FA code', 'device check'];
const ENDPOINTS = ['/login/oauth/authorize', '/user'];
const CONFIG: { k: string; real: string; path: string }[] = [
  { k: 'authorize', real: 'github.com', path: '/login/oauth/…' },
  { k: 'token', real: 'github.com', path: '/login/oauth/…' },
  { k: 'user info', real: 'api.github.com', path: '/user' },
];

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const at = (l: number) => voice.at(l);
  const end = (l: number) => voice.end(l);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  c.set('carX', HOME_X, 0);

  // ── line 0: a boring test, failing in CI
  c.in('app', 0, 0.5);
  c.to('road', 0.22, 0, 0.6);
  c.set('screenLbl', 0, 0);
  c.in('screenLbl', at(1) + 0.6, 0.5);
  c.in('car', on(0, 'test') - 0.1, 0.5, ease.pop);
  c.in('strip', on(0, 'open') - 0.15, 0.4);
  c.in('s0', on(0, 'open') - 0.05, 0.4);
  c.in('s1', on(0, 'sign'), 0.4);
  c.in('s2', on(0, 'dashboard'), 0.4);
  c.in('ci', on(0, 'continuous'), 0.5, ease.pop);
  c.in('fail', on(0, 'fails') - 0.05, 0.45);
  c.out('s2', on(0, 'fails'), 0.5);
  c.out('strip', at(1) + 0.3, 0.6);

  // ── line 1: the dance for three
  c.to('road', 1, on(1, 'dance') - 0.1, 1.2, ease.draw);
  c.in('lblBrowser', on(1, 'browser') - 0.05, 0.5);
  c.in('appGlow', on(1, 'your app') - 0.05, 0.4);
  c.out('appGlow', on(1, 'identity'), 0.6);
  c.in('tower', on(1, 'identity') - 0.1, 0.9, ease.move);
  c.in('lblProvider', on(1, 'identity'), 0.5);
  c.in('nopw', on(1, 'password') - 0.4, 0.5);
  c.in('nopwX', on(1, 'password'), 0.5);
  c.move('carX', 600, on(1, 'hands'), 1.6);
  c.in('wait', on(1, 'waits') - 0.1, 0.5);

  // ── line 2: off to the real provider, out on the public internet
  c.out('nopw', at(2), 0.5);
  c.move('carX', AT_TOWER, on(2, 'redirected') - 0.1, 1.5);
  c.in('addr', on(2, 'redirected'), 0.5);
  c.in('bound', on(2, 'public') - 0.1, 0.8, ease.draw);
  c.in('dim', on(2, 'leaves'), 0.8);

  // ── line 3: the three doors
  c.out('addr', at(3) + 0.2, 0.5);
  c.out('wait', at(3), 0.5);
  c.out('lblBrowser', at(3), 0.4);
  c.in('bump', on(3, 'stops') - 0.1, 0.5);
  c.in('d0', on(3, 'password'), 0.5);
  c.in('d1', on(3, 'two-factor'), 0.5);
  c.in('d2', on(3, 'device'), 0.5);
  c.in('robotsOut', on(3, 'keep robots') - 0.1, 0.5);
  c.in('flag', on(3, 'robot#2') - 0.4, 0.6, ease.pop);

  // ── line 4: the usual pains, the usual stub, and the bold move
  c.out('robotsOut', at(4), 0.5);
  c.out('lblProvider', at(4), 0.5);
  c.in('w0', on(4, 'credentials') - 0.3, 0.45, ease.pop);
  c.in('w1', on(4, 'rate'), 0.45, ease.pop);
  c.in('w2', on(4, 'flaky'), 0.45, ease.pop);
  c.out('warn', on(4, 'give up') - 0.1, 0.5);
  c.set('warn', 1, 0);
  c.in('detour', on(4, 'stub') - 0.1, 1.0, ease.draw);
  c.in('detourX', on(4, 'login') + 0.2, 0.5);
  c.out('detourO', on(4, 'something'), 0.5);
  c.set('detourO', 1, 0);
  c.in('lift', on(4, 'replaces') - 0.05, 1.3, ease.move);
  c.out('doors', on(4, 'replaces'), 0.4);
  c.set('doors', 1, 0);
  c.in('slot', on(4, 'replaces') + 0.4, 0.6);

  // ── line 5: the stand-in server on a local port
  c.in('drop', on(5, 'stand-in') - 0.1, 1.0, ease.move);
  c.out('slot', on(5, 'stand-in') + 0.6, 0.4);
  c.in('lblEmu', on(5, 'server') - 0.1, 0.5);
  c.in('ep', on(5, 'same endpoints') - 0.1, 0.9, ease.linear);
  c.in('portGlow', on(5, 'local port') - 0.05, 0.5);
  c.out('bound', on(5, 'next'), 0.6);
  c.in('hostLit', on(5, 'next'), 0.5);
  c.out('dim', on(5, 'next'), 0.6);
  c.out('flag', on(5, 'next'), 0.4);

  // ── line 6: three addresses in the config
  c.out('ep', at(6) + 0.3, 0.5);
  c.out('portGlow', at(6) + 0.3, 0.5);
  c.out('lblEmu', on(6, 'Three'), 0.4);
  c.in('card', on(6, 'Three') - 0.1, 0.8, ease.move);
  c.in('r0', on(6, 'addresses') - 0.1, 0.4);
  c.in('r1', on(6, 'addresses') + 0.15, 0.4);
  c.in('r2', on(6, 'addresses') + 0.4, 0.4);
  c.in('k0', on(6, 'authorize') - 0.1, 0.3);
  c.in('k1', on(6, 'token') - 0.1, 0.3);
  c.in('k2', on(6, 'user info') - 0.1, 0.3);
  c.in('swap', on(6, 'point') - 0.1, 1.2, ease.linear);
  c.out('card', at(7) - 0.1, 0.6, ease.move);
  c.out('hostLit', at(7), 0.5);

  // ── line 7: the dance again, no wall
  c.move('carX', HOME_X, at(7), 1.1);
  c.move('carX', AT_TOWER, on(7, 'redirect') - 0.3, 1.6);
  c.in('sameRedirect', on(7, 'redirect') - 0.1, 0.5);
  c.in('three', on(7, 'three') - 0.1, 0.5);
  c.in('picker', on(7, 'provider') - 0.1, 0.7);
  c.in('noWall', on(7, 'no wall') - 0.05, 0.5, ease.pop);
  c.out('sameRedirect', end(7) + 0.8, 0.5);

  // ── line 8: home with a session
  c.in('cookie', on(8, 'signed-in') - 0.1, 0.6, ease.pop);
  c.move('carX', HOME_X, on(8, 'back') - 0.2, 1.8);
  c.out('three', on(8, 'dashboard') - 0.2, 0.5);
  c.in('screen', on(8, 'dashboard') - 0.05, 0.7);
  c.in('swapBr', on(8, 'inside') - 0.1, 0.7, ease.draw);

  // ── line 9: signed in as whom?
  c.out('swapBr', at(9) + 0.6, 0.5);
  c.out('noWall', at(9) + 0.6, 0.5);
  c.in('whom', on(9, 'signed') - 0.1, 0.6);
  c.in('cast', on(9, 'cast') - 0.1, 0.8, ease.move);
  c.in('castLbl', on(9, 'cast#2') - 0.1, 0.6);
  c.out('sessLbl', at(9) + 0.6, 0.5);
  c.set('sessLbl', 1, 0);

  return { tl, c };
}
const scene = buildScene();

function Step({ i, lit, fail, o }: { i: number; lit: number; fail: number; o: number }) {
  const text = STEPS[i];
  const size = 30;
  const w = textW(text, size) + 44;
  const h = 58;
  const x = STEP_X[i];
  const col = i === 1 && fail > 0 ? mix(GOOD, BAD, fail) : GOOD;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={STEP_Y - h / 2} width={w} height={h} rx={h / 2} fill={col} fillOpacity={0.08 + 0.2 * lit} stroke={mix('#3b465c', col, lit)} strokeWidth={3} />
      <T x={x} y={STEP_Y + 11} size={size} weight={700} color={mix('#7d8aa0', '#f1f5f9', lit)}>
        {text}
      </T>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const carX0 = v('carX');
  const stuck = clamp((carX0 - 800) / 30) * (t > voice.at(3) && t < voice.at(6) ? 1 : 0);
  const bump = v('bump');
  const carX = carX0 + stuck * (Math.sin(t * 7) * 3 + 10 * Math.sin(Math.PI * clamp(bump * 1.6))) ;
  const spin = carX0 / (2 * Math.PI * 11);
  const lift = v('lift');
  const drop = v('drop');
  const doorsO = v('doors');
  const flow = carX0 * 1.0;
  const carBob = Math.sin(t * 3.1) * 1.5;
  const realO = v('tower') * (1 - clamp((lift - 0.55) / 0.45));
  const realDY = -lift * 560 + (1 - v('tower')) * 30;
  const emuDY = -(1 - drop) * 520;
  const swap = v('swap');
  const cardP = v('card');

  // where the address tag sits: above the car, kept clear of the tower
  const addrX = Math.min(carX, 700);

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <clipPath id={`${ID}-above`}>
          <rect x={0} y={-600} width={1280} height={600 + ROAD_Y} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />
      <Motes pts={MOTES} t={t} />

      {/* the public internet boundary */}
      {v('bound') > 0 && (
        <g opacity={v('bound')}>
          <line x1={BOUND_X} y1={ROAD_Y + 20} x2={BOUND_X} y2={lerp(ROAD_Y + 20, 130, v('bound'))} stroke={DIM} strokeWidth={2.5} strokeDasharray="6 10" />
          <g transform={`translate(${BOUND_X + 34},${152})`}>
            <circle r={17} fill="none" stroke={REAL_LT} strokeWidth={2.5} />
            <ellipse rx={7} ry={17} fill="none" stroke={REAL_LT} strokeWidth={2} />
            <line x1={-17} y1={0} x2={17} y2={0} stroke={REAL_LT} strokeWidth={2} />
          </g>
          <T x={BOUND_X + 60} y={161} size={28} anchor="start" color={REAL_LT} weight={700}>
            public internet
          </T>
        </g>
      )}

      <Road id={ID} x1={60} x2={1220} y={ROAD_Y} p={v('road')} flow={flow} />

      {/* the empty slot outline after the lift */}
      {v('slot') > 0 && (
        <rect
          x={TW.x}
          y={TW.y + 10}
          width={TW.w}
          height={TW.h - 10}
          rx={20}
          fill={EMU}
          fillOpacity={0.05 + 0.06 * wave(t, 1.2)}
          stroke={EMU_LT}
          strokeWidth={3}
          strokeDasharray="12 10"
          opacity={v('slot') * (0.55 + 0.45 * wave(t, 1.2))}
        />
      )}

      {/* the real provider's tower */}
      {realO > 0 && (
        <g transform={`translate(0,${realDY})`} clipPath={lift > 0 ? undefined : `url(#${ID}-above)`}>
          <Tower id={ID} g={TW} kind="real" sign="github.com" o={realO} t={t} lit={0.3 * (v('d0') + v('d1') + v('d2'))}>
            <g opacity={doorsO}>
              {DOORS.map((name, i) => {
                const f = TW.face;
                const dh = (f.h - 20) / 3;
                const y = f.y + i * (dh + 10);
                const lit = v(`d${i}`);
                return (
                  <g key={name}>
                    <rect x={f.x} y={y} width={f.w} height={dh} rx={12} fill={mix('#1c2331', '#3a4659', lit)} stroke={mix('#4a5568', '#dbe4f0', lit)} strokeWidth={lit > 0.5 ? 3.5 : 2} />
                    <Padlock x={f.x + 22} y={y + 24} s={0.75} color={mix('#56627a', '#e2e8f0', lit)} />
                    {i === 0 && (
                      <g>
                        <rect x={f.x + 46} y={y + 10} width={f.w - 62} height={28} rx={6} fill="#0b1020" stroke={mix('#4a5568', REAL_LT, lit)} strokeWidth={2} />
                        {[0, 1, 2, 3, 4, 5].map((k) => (
                          <circle key={k} cx={f.x + 66 + k * 20} cy={y + 24} r={5} fill={mix('#56627a', '#f1f5f9', lit)} />
                        ))}
                      </g>
                    )}
                    {i === 1 &&
                      [0, 1, 2, 3, 4, 5].map((k) => (
                        <rect key={k} x={f.x + 48 + k * 24} y={y + 9} width={19} height={30} rx={4} fill="#0b1020" stroke={mix('#4a5568', REAL_LT, lit)} strokeWidth={2} />
                      ))}
                    {i === 2 && (
                      <g>
                        <rect x={f.x + f.w / 2 - 12} y={y + 6} width={24} height={36} rx={5} fill="#0b1020" stroke={mix('#4a5568', REAL_LT, lit)} strokeWidth={2.5} />
                        <circle cx={f.x + f.w / 2} cy={y + 36} r={2.5} fill={mix('#4a5568', REAL_LT, lit)} />
                      </g>
                    )}
                    <T x={f.x + f.w / 2} y={y + dh - 14} size={24} weight={700} color={mix('#7d8aa0', '#f8fafc', lit)}>
                      {name}
                    </T>
                  </g>
                );
              })}
            </g>
          </Tower>
          <T x={TW.x + TW.w / 2} y={TW.y - 18} size={28} weight={700} color={REAL_LT} o={v('lblProvider')}>
            identity provider
          </T>
        </g>
      )}

      {/* the emulator, in the very same spot */}
      {drop > 0 && (
        <g transform={`translate(0,${emuDY})`} opacity={clamp(drop * 3)}>
          <Tower id={ID} g={TW} kind="emu" sign="localhost:4001" t={t} lit={0.6 * v('portGlow') + 0.3 * v('picker')}>
            {(() => {
              const f = TW.face;
              const p = v('picker');
              return (
                <g>
                  {/* an open doorway */}
                  <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={14} fill="#2a1d02" stroke={EMU_LT} strokeOpacity={0.5} strokeWidth={2} />
                  <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={14} fill={EMU_LT} opacity={0.08 + 0.1 * p} />
                  {[0, 1, 2].map((k) => {
                    const u = ((t / 5 + k / 3) % 1 + 1) % 1;
                    return <rect key={k} x={f.x + 8 + u * (f.w - 40)} y={f.y + 8} width={24} height={f.h - 16} rx={12} fill={EMU_LT} opacity={0.1 * Math.sin(Math.PI * u) * (1 - 0.6 * p)} />;
                  })}
                  {p > 0 && (
                    <g opacity={p}>
                      <T x={f.x + f.w / 2} y={f.y + 38} size={24} weight={700} color="#ffe3a3">
                        choose a user
                      </T>
                      {[
                        { name: 'octocat', who: 'octo' as const },
                        { name: 'developer', who: 'other' as const },
                      ].map((u, i) => {
                        const y = f.y + 66 + i * 74;
                        const pop = stag(p, i, 2, 1);
                        return (
                          <g key={u.name} opacity={pop}>
                            <rect x={f.x + 12} y={y} width={f.w - 24} height={60} rx={14} fill="#0b1020" fillOpacity={0.6} stroke={u.who === 'octo' ? OCTO_LT : OTHER} strokeWidth={2.5} />
                            <Avatar id={ID} x={f.x + 44} y={y + 30} r={20} who={u.who} />
                            <T x={f.x + 74} y={y + 39} size={26} anchor="start" weight={700} color={u.who === 'octo' ? OCTO_LT : '#d5dde8'}>
                              {u.name}
                            </T>
                          </g>
                        );
                      })}
                      <T x={f.x + f.w / 2} y={f.y + f.h - 26} size={28} weight={800} color={GOOD} o={v('noWall')}>
                        no wall
                      </T>
                    </g>
                  )}
                </g>
              );
            })()}
          </Tower>
          <T x={TW.x + TW.w / 2} y={TW.y - 18} size={28} weight={700} color={EMU_LT} o={Math.max(v('lblEmu'), v('three'))}>
            {v('three') > 0.01 ? 'provider (yours)' : 'emulator'}
          </T>
        </g>
      )}

      {/* the same endpoints */}
      {v('ep') > 0 &&
        ENDPOINTS.map((e, i) => (
          <Tag key={e} x={TW.x - 30} y={230 + i * 62} text={e} mono size={24} color={EMU_LT} anchor="end" o={stag(v('ep'), i, 2, 1)} />
        ))}

      {/* your app */}
      <AppBox
        id={ID}
        x={APP.x}
        y={APP.y}
        w={APP.w}
        h={APP.h}
        o={v('app')}
        dim={v('dim')}
        dotted={v('dim')}
        screen={v('screen')}
        screenLabel={v('screenLbl')}
        hostLit={v('hostLit')}
      >
        {v('wait') > 0 && (
          <g opacity={v('wait') * (1 - v('screen'))}>
            <Clock x={APP.x + APP.w - 6} y={APP.y + 4} r={26} turn={t / 3} color={DIM} />
            <T x={APP.x + APP.w + 28} y={APP.y + 13} size={24} anchor="start" color={DIM} weight={600}>
              waits
            </T>
          </g>
        )}
      </AppBox>
      <Glow id={ID} k="app" x={APP.x + APP.w / 2} y={APP.y + APP.h / 2} r={200} o={v('appGlow') * 0.8} />

      {/* no password here */}
      {v('nopw') > 0 && (
        <g opacity={v('nopw')}>
          <rect x={APP.x + 20} y={APP.y - 86} width={200} height={44} rx={10} fill="#0b1020" stroke={DIM} strokeWidth={2.5} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <circle key={k} cx={APP.x + 52 + k * 27} cy={APP.y - 64} r={6.5} fill={DIM} />
          ))}
          <Cross x={APP.x + 120} y={APP.y - 64} r={30} p={v('nopwX')} />
          <T x={APP.x + 240} y={APP.y - 56} size={26} anchor="start" weight={700} color={INK} o={v('nopwX')}>
            no password here
          </T>
        </g>
      )}

      {/* the address the browser is sent to */}
      {v('addr') > 0 && (
        <g opacity={v('addr')}>
          <line x1={carX} y1={ROAD_Y - 122} x2={addrX} y2={300} stroke={BROWSER_LT} strokeWidth={2} strokeDasharray="4 6" />
          <Tag x={addrX} y={286} text="github.com/login/oauth/authorize" mono size={24} color={BROWSER_LT} />
        </g>
      )}

      {/* the detour that most teams take */}
      {v('detour') > 0 && (
        <g opacity={v('detourO')}>
          <Arc a={[carX - 70, ROAD_Y - 30]} c={[560, 420]} b={[470, 250]} p={v('detour')} color={DIM} w={5} dash="10 10" />
          <Tag x={470} y={212} text="stub the login?" size={28} color={DIM} strike={v('detourX')} o={clamp(v('detour') * 2 - 1)} />
        </g>
      )}

      {/* the browser */}
      <Browser
        id={ID}
        x={carX}
        y={ROAD_Y - 2 + carBob}
        o={v('car')}
        spin={spin}
        flag={v('flag')}
        roof={<Cookie id={ID} x={0} y={-38} r={34} o={v('cookie')} label="" />}
      />
      {v('cookie') > 0 && (
        <T x={carX + 50} y={ROAD_Y - 168} size={26} anchor="start" weight={700} color="#e2a65a" o={v('cookie') * v('sessLbl')}>
          session
        </T>
      )}
      <T x={carX} y={ROAD_Y - 140} size={28} weight={700} color={BROWSER_LT} o={Math.max(v('lblBrowser'), v('three')) * (1 - v('cookie'))}>
        browser
      </T>

      {/* warnings over the stuck browser */}
      {v('warn') > 0 &&
        ['real credentials', 'rate limits', 'flaky networks'].map((w, i) => (
          <Tag key={w} x={560} y={180 + i * 66} text={w} size={28} color={BAD} o={v(`w${i}`) * v('warn')} />
        ))}

      {/* built to keep robots out */}
      <Tag x={TW.x - 26} y={250} text="built to keep robots out" size={26} color={REAL_LT} anchor="end" o={v('robotsOut')} />

      {/* the config card: only the host in each address changes */}
      {cardP > 0.01 && (
        <g transform={`translate(${lerp(APP.x + APP.w / 2, 380, cardP)},${lerp(APP.y + APP.h / 2, 300, cardP)}) scale(${lerp(0.35, 1, cardP)})`} opacity={clamp(cardP * 2)}>
          <rect x={-330} y={-178} width={660} height={356} rx={22} fill="#0d1c16" stroke={APP_LT} strokeWidth={3} />
          <T x={-298} y={-128} size={28} anchor="start" weight={750} color={APP_LT}>
            provider config
          </T>
          {CONFIG.map((r, i) => {
            const y = -60 + i * 84;
            const o = v(`r${i}`);
            const sw = stag(swap, i, 3, 1.2);
            return (
              <g key={r.k} opacity={o}>
                <line x1={-298} y1={y + 28} x2={298} y2={y + 28} stroke="#1f3b2f" strokeWidth={2} />
                <T x={-298} y={y + 10} size={28} anchor="start" weight={700} color={mix('#9fb0c8', '#ffffff', v(`k${i}`))}>
                  {r.k}
                </T>
                <rect x={-138} y={y - 22} width={226} height={44} rx={10} fill={mix('#1c2331', '#3a2a05', sw)} stroke={mix('#4a5568', EMU_LT, sw)} strokeWidth={2} />
                <T x={-125} y={y + 9} size={25} anchor="start" mono weight={600} color={DIM} o={1 - sw}>
                  {r.real}
                </T>
                <T x={-125} y={y + 9} size={25} anchor="start" mono weight={700} color={EMU_LT} o={sw}>
                  localhost:4001
                </T>
                <T x={96} y={y + 9} size={25} anchor="start" mono weight={600} color={DIM}>
                  {r.path}
                </T>
              </g>
            );
          })}
        </g>
      )}

      {/* same redirect, along the road */}
      {v('sameRedirect') > 0 && (
        <g opacity={v('sameRedirect')}>
          <Arc a={[340, ROAD_Y + 2]} c={[600, ROAD_Y + 2]} b={[TW.x - 40, ROAD_Y + 2]} p={v('sameRedirect')} color={BROWSER_LT} w={4} />
          <T x={600} y={ROAD_Y - 168} size={28} weight={700} color={BROWSER_LT}>
            same redirect
          </T>
        </g>
      )}

      {/* the three steps of the test */}
      {v('strip') > 0 && (
        <g>
          {[0, 1].map((i) => (
            <line key={i} x1={STEP_X[i] + 92 - (i === 0 ? 0 : 30)} y1={STEP_Y} x2={STEP_X[i + 1] - 92 + (i === 0 ? 40 : 0)} y2={STEP_Y} stroke="#3b465c" strokeWidth={3} opacity={v('strip')} />
          ))}
          {STEPS.map((_, i) => (
            <Step key={i} i={i} lit={i === 2 ? v('s2') : v(`s${i}`)} fail={v('fail')} o={v('strip')} />
          ))}
          <Cross x={STEP_X[1]} y={STEP_Y} r={38} p={v('fail') * v('strip')} w={11} />
          <Tag x={STEP_X[1]} y={STEP_Y + 72} text="CI: fails" size={28} color={BAD} solid o={v('ci') * v('strip') * (0.35 + 0.65 * v('fail'))} />
        </g>
      )}

      {/* the swap bracket */}
      {v('swapBr') > 0 && (
        <g opacity={v('swapBr')}>
          <path
            d={`M${TW.x - 46},${TW.y + 40} h-14 V${ROAD_Y - 20} h14`}
            fill="none"
            stroke={EMU_LT}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={900}
            strokeDashoffset={900 * (1 - v('swapBr'))}
          />
          <T x={TW.x - 76} y={TW.y + 150} size={30} anchor="end" weight={750} color={EMU_LT}>
            inside this swap
          </T>
        </g>
      )}

      {/* signed in as whom? */}
      {v('whom') > 0 && (
        <g opacity={v('whom')}>
          <T x={640} y={140} size={44} weight={800} color={INK}>
            signed in as whom?
          </T>
        </g>
      )}
      {v('cast') > 0 && (
        <g opacity={v('cast')}>
          {/* the row of faces: octocat, then silhouettes still to be written */}
          {[0, 1, 2, 3].map((i) => {
            const x = 500 + i * 100;
            const y = 250 + Math.sin(t * 1.6 + i) * 3;
            const p = stag(v('cast'), i, 4, 1.5);
            return <Avatar key={i} id={ID} x={x} y={y} r={40} who={i === 0 ? 'octo' : 'other'} o={p} q={i === 0 ? 0 : 1} />;
          })}
          <T x={650} y={346} size={34} weight={750} color={EMU_LT} o={v('castLbl')}>
            the cast
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
