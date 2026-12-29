// Vercel Emulate, chapter 3: the authorize request travels into the amber tower. Its address splits into claims, the
// browser passes gate one (client id) and gate two (return address), and the camera flies into the tower's face: a
// picker with one button per user, no password. One click posts the form back; a code and a cookie come out.
import { Camera, Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AppBox,
  Arc,
  Avatar,
  BAD,
  BROWSER_LT,
  Browser,
  CODE_LT,
  COOKIE_LT,
  CastDefs,
  Check,
  Cookie,
  Cross,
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
  REAL_LT,
  Road,
  T,
  Tag,
  Ticket,
  TokenKey,
  Tower,
  clamp,
  lerp,
  makeMotes,
  mix,
  stag,
  towerGeo,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'vercel-emulate-3';
const MOTES = makeMotes(mulberry32(33));

const ROAD_Y = 490;
const APP = { x: 50, y: 300, w: 200, h: 160 };
const TW = towerGeo(1060, ROAD_Y, 280, 420);
const GHOST = towerGeo(640, 236, 84, 140);
const G1 = 500;
const G2 = 780;
const CAR = { home: 336, mid: 640, door: 1000 };
const ZOOM = { x: 1060, y: 340, k: 1.3 };

const CLAIMS = [
  { text: 'client_id=emu_github_client_id', y: 196 },
  { text: 'redirect_uri=…/callback/github', y: 248 },
  { text: 'scope=user repo', y: 300 },
  { text: 'state=7c1e…', y: 352 },
];

const PICK = [
  { login: 'admin', built: true, who: 'other' as const },
  { login: 'developer', built: false, who: 'other' as const },
  { login: 'ghost', built: true, who: 'other' as const },
  { login: 'octocat', built: false, who: 'octo' as const },
];
const BTN = { x: TW.face.x + 12, w: TW.face.w - 24, h: 44, y0: 232, dy: 50 };

const FIELDS = ['login: octocat', 'redirect_uri', 'scope', 'state', 'client_id'];
const FORM = { x: 870, y: 120, w: 360 };

/** world → screen under the zoom */
function toScreen(x: number, y: number, z: number): [number, number] {
  const k = lerp(1, ZOOM.k, z);
  const cx = lerp(640, ZOOM.x, z);
  const cy = lerp(360, ZOOM.y, z);
  return [640 + (x - cx) * k, 360 + (y - cy) * k];
}

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = new Cues(tl);
  const on = (l: number, w: string) => voice.on(l, w);
  const at = (l: number) => voice.at(l);
  const end = (l: number) => voice.end(l);
  const D = voice.duration;

  c.to('life', D, 0, D, ease.linear);
  c.set('carX', CAR.home, 0);
  c.set('strX', -200, 0);

  // ── line 0: the test clicks sign in; an ordinary request
  c.in('world', 0, 0.5);
  c.in('castGlow', 0, 0.4);
  c.out('castGlow', on(0, 'Now'), 0.6);
  c.in('cursor', on(0, 'test') - 0.6, 0.4);
  c.in('click', on(0, 'clicks') - 0.05, 0.25);
  c.out('click', on(0, 'clicks') + 0.25, 0.3);
  c.out('cursor', on(0, 'app') + 0.2, 0.4);
  c.in('url', on(0, 'standard') - 0.4, 1.0, ease.move);
  c.in('ordinary', on(0, 'standard') + 0.2, 0.5);
  c.in('quiet', on(0, 'Only') - 0.1, 0.6);

  // ── line 1: claims bolted on
  c.out('ordinary', at(1), 0.4);
  c.out('quiet', at(1), 0.4);
  c.in('cl0', on(1, 'client') - 0.1, 0.5, ease.pop);
  c.in('cl1', on(1, 'where') - 0.1, 0.5, ease.pop);
  c.in('cl2', on(1, 'access') - 0.2, 0.5, ease.pop);
  c.in('cl3', on(1, 'random') - 0.1, 0.5, ease.pop);
  c.in('roundTrip', on(1, 'round trip') - 0.1, 1.0, ease.draw);

  // ── line 2: the browser follows the address to the local port
  c.out('claims', at(2) + 0.2, 0.5);
  c.set('claims', 1, 0);
  c.out('url', at(2) + 0.1, 0.6, ease.move);
  c.in('carTag', on(2, 'follows') - 0.1, 0.5);
  c.in('ghost', on(2, 'public') - 0.4, 0.5);
  c.in('ghostArc', on(2, 'public') - 0.3, 0.8, ease.draw);
  c.in('ghostX', on(2, 'internet') + 0.2, 0.5);
  c.in('hostGlow', on(2, 'emulator') - 0.1, 0.5);
  c.in('emuArc', on(2, 'emulator') - 0.1, 1.0, ease.draw);
  c.in('towerLit', on(2, 'local port') - 0.1, 0.6);

  // ── line 3: gate one
  c.out('ghost', at(3), 0.5);
  c.out('emuArc', at(3), 0.5);
  c.out('towerLit', at(3) + 0.3, 0.5);
  c.in('g1', on(3, 'Gate') - 0.1, 0.6, ease.pop);
  c.in('tagId', on(3, 'client id') - 0.1, 0.4);
  c.in('ok1', on(3, 'match') - 0.05, 0.5);
  c.in('open1', on(3, 'registered') - 0.1, 0.6, ease.move);
  c.move('carX', CAR.mid, on(3, 'registered') + 0.2, 1.3);
  c.in('stranger', on(3, 'Strangers') - 0.4, 0.4);
  c.set('strX', -200, 0);
  c.tl.tween(c.ch('strX', -200), CAR.home, { at: on(3, 'Strangers') - 0.5, dur: 1.1, ease: ease.move });
  c.in('close1', on(3, 'Strangers') - 0.3, 0.4);
  c.in('err', on(3, 'error') - 0.1, 0.6, ease.pop);

  // ── line 4: gate two
  c.out('stranger', at(4) + 0.6, 0.5);
  c.out('tagId', at(4), 0.4);
  c.in('g2', on(4, 'Gate') - 0.1, 0.6, ease.pop);
  c.in('tagUri', on(4, 'return') - 0.1, 0.4);
  c.in('cmp', on(4, 'normalizes') - 0.15, 0.6);
  c.in('norm', on(4, 'normalizes'), 1.2, ease.linear);
  c.in('eq', on(4, 'compares') - 0.05, 0.5, ease.pop);
  c.in('open2', on(4, 'compares') + 0.3, 0.6, ease.move);
  c.move('carX', CAR.door, on(4, 'them') + 0.2, 1.4);
  c.in('refuse', on(4, 'real protocol') - 0.1, 0.5, ease.pop);

  // ── line 5: into the tower: the picker
  const z0 = at(5) + 0.2;
  c.in('zoom', z0, 1.6, ease.move);
  c.out('carTag', z0, 0.4);
  c.in('pw', on(5, 'demand') - 0.2, 0.5);
  c.in('pwX', on(5, 'something') - 0.1, 0.6);
  c.in('btns', on(5, 'picker') - 0.3, 1.0, ease.linear);
  c.in('each', on(5, 'One button') - 0.05, 1.6, ease.linear);

  // ── line 6: a choice, not a proof
  c.in('noPw', on(6, 'no passwords') - 0.1, 0.5);
  c.in('choice', on(6, 'choice') - 0.1, 0.5);
  c.in('proof', on(6, 'proof') - 0.1, 0.5);
  c.in('proofX', on(6, 'proof') + 0.3, 0.5);
  c.out('sign', at(7), 0.5);
  c.set('sign', 1, 0);

  // ── line 7: the script finds octocat and clicks
  c.in('code', on(7, 'test') - 0.1, 0.6);
  c.in('stable', on(7, 'stable') - 0.1, 0.4, ease.pop);
  c.in('known', on(7, 'known') - 0.1, 0.4, ease.pop);
  c.in('cur2', on(7, 'finds') - 0.4, 0.4);
  c.in('curMove', on(7, 'finds') - 0.2, 1.2, ease.move);
  c.in('octoLit', on(7, 'octocat') - 0.1, 0.4);
  c.in('press', on(7, 'clicks') - 0.05, 0.2);
  c.out('cur2', end(7) + 0.6, 0.4);

  // ── line 8: the form posts back
  c.out('code', at(8), 0.5);
  c.out('stable', at(8), 0.4);
  c.out('known', at(8), 0.4);
  c.in('form', on(8, 'posts') - 0.1, 0.6, ease.move);
  c.in('f0', on(8, 'login') - 0.1, 0.4, ease.pop);
  c.in('f1', on(8, 'return') - 0.1, 0.4, ease.pop);
  c.in('f2', on(8, 'scope') - 0.1, 0.4, ease.pop);
  c.in('f3', on(8, 'state') - 0.1, 0.4, ease.pop);
  c.in('f4', on(8, 'client') - 0.1, 0.4, ease.pop);

  // ── line 9: one click; a code and a cookie
  c.in('oneClick', on(9, 'One') - 0.1, 0.5, ease.pop);
  c.in('formIn', on(9, 'answers') - 0.5, 0.8, ease.move);
  c.in('ticket', on(9, 'code') - 0.15, 0.8, ease.move);
  c.in('cookie', on(9, 'session') - 0.15, 0.8, ease.move);
  c.in('token', on(9, 'token') - 0.1, 0.6);
  c.in('tokenLbl', on(9, 'next chapter') - 0.1, 0.5);

  return { tl, c };
}
const scene = buildScene();

function Gate({ x, open, title, plate, o, ok, okColor, signO = 1, check = 0 }: { x: number; open: number; title: string; plate: string; o: number; ok: number; okColor: string; signO?: number; check?: number }) {
  if (o <= 0.001) return null;
  const top = ROAD_Y - 120;
  const pw = 54;
  const plateW = plate.length * 22 * 0.6 + 26;
  const ang = -80 * open;
  return (
    <g opacity={o}>
      {[-pw, pw].map((dx) => (
        <rect key={dx} x={x + dx - 7} y={top} width={14} height={ROAD_Y - top + 6} rx={5} fill="#7a5a10" stroke={EMU_LT} strokeWidth={2} />
      ))}
      <rect x={x - pw - 14} y={top - 12} width={2 * pw + 28} height={14} rx={6} fill={EMU_LT} />
      <g opacity={signO}>
        <T x={x} y={top - 128} size={28} weight={800} color={EMU_LT}>
          {title}
        </T>
        <rect x={x - plateW / 2} y={top - 106} width={plateW} height={38} rx={9} fill="#1a1405" stroke={mix(EMU_LT, okColor, ok)} strokeWidth={2.5} />
        <text x={x} y={top - 80} textAnchor="middle" fontFamily={MONO} fontSize={22} fontWeight={700} fill={INK}>
          {plate}
        </text>
        <Check x={x + plateW / 2 + 26} y={top - 88} r={15} p={check} w={6} />
      </g>
      {/* barrier arm, pivoting on the left post */}
      <g transform={`translate(${x - pw},${ROAD_Y - 52}) rotate(${ang})`}>
        <rect x={0} y={-7} width={2 * pw + 14} height={14} rx={7} fill="#f8e2a8" />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={10 + k * 28} y={-7} width={13} height={14} fill={BAD} />
        ))}
      </g>
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const z = v('zoom');
  const k = lerp(1, ZOOM.k, z);
  const cam = { x: lerp(640, ZOOM.x, z), y: lerp(360, ZOOM.y, z), k };
  const worldO = 1 - clamp(z * 1.6);
  const carX = v('carX');
  const spin = carX / (2 * Math.PI * 11);
  const strX = v('strX');
  const f = TW.face;
  const btns = v('btns');
  const press = v('press');

  // the cursor in screen space, travelling to the octocat button
  const oct = BTN.y0 + 3 * BTN.dy;
  const [ox, oy] = toScreen(BTN.x + 150, oct + 30, 1);
  const curX = lerp(300, ox, v('curMove'));
  const curY = lerp(470, oy, v('curMove'));

  // form card position: flies into the tower slot in line 9
  const fin = v('formIn');
  const [slotX, slotY] = toScreen(f.x + f.w / 2, f.y + f.h - 6, 1);

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />
      <Motes pts={MOTES} t={t} />

      <Camera {...cam}>
        {/* ───── the world: road, app, gates ───── */}
        <g opacity={v('world') * worldO}>
          <Road id={ID} x1={40} x2={TW.x + 10} y={ROAD_Y} flow={carX} />
          <AppBox id={ID} x={APP.x} y={APP.y} w={APP.w} h={APP.h} host="">
            <rect x={APP.x + 48} y={APP.y + 104} width={124} height={44} rx={12} fill={GOOD} opacity={0.85 + 0.15 * v('click')} />
            <T x={APP.x + 110} y={APP.y + 134} size={24} weight={800} color="#05261a">
              sign in
            </T>
          </AppBox>

          {/* public internet: not this time */}
          {v('ghost') > 0 && (
            <g opacity={v('ghost')}>
              <Tower id={ID} g={GHOST} kind="real" sign="" o={0.8} t={t} />
              <T x={GHOST.x + GHOST.w / 2} y={GHOST.y - 14} size={26} weight={700} color={REAL_LT}>
                not the public internet
              </T>
              <Arc a={[carX + 30, ROAD_Y - 130]} c={[520, 240]} b={[GHOST.x - 14, GHOST.y + 80]} p={v('ghostArc')} color={REAL_LT} w={3.5} dash="8 8" />
              <Cross x={520} y={292} r={22} p={v('ghostX')} w={7} />
            </g>
          )}
          <Arc a={[carX + 70, ROAD_Y - 120]} c={[700, 300]} b={[TW.x - 10, 300]} p={v('emuArc')} color={EMU_LT} w={4} o={v('emuArc') > 0 ? 1 : 0} />

          <Gate x={G1} open={v('open1') * (1 - v('close1'))} title="Gate one" plate="emu_github_client_id" o={v('g1')} ok={v('ok1') * (1 - v('err'))} okColor={GOOD} signO={1 - v('g2')} check={v('ok1') * (1 - v('close1'))} />
          <Gate x={G2} open={v('open2')} title="Gate two" plate="…/callback/github" o={v('g2')} ok={v('eq')} okColor={GOOD} check={v('eq')} />

          {/* the stranger */}
          {v('stranger') > 0 && (
            <g opacity={v('stranger')}>
              <Browser
                id={ID}
                x={strX}
                y={ROAD_Y - 2}
                tint="#4b5563"
                spin={strX / 69}
                screen={
                  <T x={0} y={-50} size={24} weight={800} color="#e2e8f0" o={1 - clamp(v('err') * 2)}>
                    stranger
                  </T>
                }
              />
              <T x={strX - 40} y={ROAD_Y - 140} size={24} anchor="start" weight={600} color={DIM}>
                a made-up client
              </T>
              {v('err') > 0 && (
                <g transform={`translate(${strX},${lerp(ROAD_Y - 260, ROAD_Y - 64, v('err'))})`} opacity={clamp(v('err') * 2)}>
                  <rect x={-92} y={-58} width={184} height={104} rx={12} fill="#2a0d14" stroke={BAD} strokeWidth={3} />
                  <T x={0} y={-20} size={26} weight={800} color={BAD}>
                    error page
                  </T>
                  <T x={0} y={16} size={22} weight={600} color="#ffd0d8">
                    not registered
                  </T>
                </g>
              )}
            </g>
          )}

          {/* the browser */}
          <Browser id={ID} x={carX} y={ROAD_Y - 2 + Math.sin(t * 3) * 1.2} spin={spin} o={1 - clamp((carX - 900) / 70)} />
          {v('carTag') > 0 && (
            <g opacity={v('carTag') * (1 - clamp((carX - 880) / 60))}>
              {(() => {
                const text = v('tagUri') > 0.5 ? '…/callback/github' : v('tagId') > 0.5 ? 'emu_github_client_id' : 'localhost:4001/login/oauth/…';
                const col = v('tagUri') > 0.5 || v('tagId') > 0.5 ? BROWSER_LT : mix(BROWSER_LT, EMU_LT, v('hostGlow'));
                const w = text.length * 22 * 0.6 + 24;
                return <Tag x={Math.min(Math.max(carX - 60, 272), 880 - w)} y={ROAD_Y - 145} text={text} mono size={22} color={col} anchor="start" />;
              })()}
            </g>
          )}
        </g>

        {/* ───── the tower ───── */}
        <Tower id={ID} g={TW} kind="emu" sign="localhost:4001" t={t} lit={0.4 * v('towerLit') + 0.3 * z} o={v('world')}>
          <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={14} fill={mix('#2a1d02', '#f4efe4', 0)} stroke={EMU_LT} strokeOpacity={0.5} strokeWidth={2} />
          {/* before the zoom: the seeded cast waiting inside */}
          <g opacity={1 - clamp(z * 2)}>
            {PICK.map((p, i) => (
              <Avatar key={p.login} id={ID} x={f.x + 36 + i * 54} y={f.y + f.h - 50 + Math.sin(t * 1.5 + i) * 2} r={20} who={p.who} o={0.55 + 0.45 * v('castGlow')} />
            ))}
          </g>
          {/* the picker page */}
          {z > 0.3 && (
            <g opacity={clamp((z - 0.3) / 0.5)}>
              <rect x={f.x} y={f.y} width={f.w} height={f.h} rx={14} fill="#1b1608" />
              <T x={f.x + f.w / 2} y={f.y + 36} size={21} weight={800} color="#ffe3a3">
                pick a user
              </T>
              {/* where the real provider would ask for a password */}
              {v('pw') > 0 && v('noPw') < 1 && (
                <g opacity={v('pw') * (1 - v('pwX') * 0.6) * (1 - v('noPw'))}>
                  <rect x={f.x + 18} y={f.y + 54} width={f.w - 36} height={30} rx={6} fill="#0b1020" stroke={REAL_LT} strokeWidth={2} />
                  <text x={f.x + 30} y={f.y + 75} fontFamily={MONO} fontSize={16} fill={REAL_LT}>
                    password ••••••
                  </text>
                  <Cross x={f.x + f.w / 2} y={f.y + 69} r={14} p={v('pwX')} w={5} />
                </g>
              )}
              <T x={f.x + f.w / 2} y={f.y + 76} size={20} weight={800} color={GOOD} o={v('noPw') * v('sign')}>
                no passwords
              </T>
              {PICK.map((p, i) => {
                const y = BTN.y0 + i * BTN.dy;
                const o = stag(btns, i, 4, 1.2);
                const pulse = Math.sin(Math.PI * stag(v('each'), i, 4, 1));
                const isOcto = p.who === 'octo';
                const lit = isOcto ? v('octoLit') : 0;
                const dn = isOcto ? press * 3 : 0;
                return (
                  <g key={p.login} opacity={o} transform={`translate(0,${dn})`}>
                    <rect
                      x={BTN.x}
                      y={y}
                      width={BTN.w}
                      height={BTN.h}
                      rx={11}
                      fill={isOcto ? mix('#2a1b14', '#5a2418', lit) : '#22252e'}
                      stroke={isOcto ? mix('#a0705a', OCTO_LT, lit) : mix('#56627a', '#cbd5e1', pulse)}
                      strokeWidth={2 + 1.5 * pulse + 1.5 * lit}
                    />
                    <Avatar id={ID} x={BTN.x + 24} y={y + BTN.h / 2} r={14} who={p.who} />
                    <T x={BTN.x + 46} y={y + 29} size={20} anchor="start" weight={750} color={isOcto ? OCTO_LT : '#e2e8f0'}>
                      {p.login}
                    </T>
                    {p.built && (
                      <T x={BTN.x + BTN.w - 10} y={y + 28} size={16} anchor="end" weight={600} color={DIM}>
                        built in
                      </T>
                    )}
                  </g>
                );
              })}
            </g>
          )}
        </Tower>
      </Camera>

      {/* ───── screen-space: the request's address ───── */}
      {v('url') > 0 && (
        <g opacity={clamp(v('url') * 3) * (t > voice.at(2) ? v('url') : 1)}>
          {(() => {
            const w = lerp(120, 800, v('url'));
            return (
              <g>
                <rect x={60} y={96} width={w} height={54} rx={27} fill="#0e1626" stroke={BROWSER_LT} strokeWidth={3} />
                <svg x={60} y={96} width={w} height={54} overflow="hidden">
                  <text x={28} y={36} fontFamily={MONO} fontSize={26} fontWeight={700}>
                    <tspan fill={mix(INK, EMU_LT, v('hostGlow'))}>localhost:4001</tspan>
                    <tspan fill={INK}>/login/oauth/authorize?…</tspan>
                  </text>
                </svg>
              </g>
            );
          })()}
          <T x={80} y={196} size={28} anchor="start" weight={700} color={DIM} o={v('ordinary')}>
            an ordinary authorize request
          </T>
          <T x={80} y={240} size={26} anchor="start" weight={600} color={DIM} o={v('quiet')}>
            only the host is different
          </T>
          {/* claims bolted on */}
          <g opacity={v('claims')}>
            {CLAIMS.map((cl, i) => {
              const p = v(`cl${i}`);
              if (p <= 0) return null;
              return (
                <g key={cl.text} opacity={p} transform={`translate(${(1 - p) * -20},0)`}>
                  <line x1={420} y1={150} x2={420} y2={cl.y} stroke={BROWSER_LT} strokeOpacity={0.5} strokeWidth={2.5} />
                  <line x1={420} y1={cl.y} x2={436} y2={cl.y} stroke={BROWSER_LT} strokeOpacity={0.5} strokeWidth={2.5} />
                  <Tag x={440} y={cl.y} text={cl.text} mono size={24} color={i === 3 ? EMU_LT : BROWSER_LT} anchor="start" />
                </g>
              );
            })}
            {v('cl3') > 0 && (
              <g opacity={v('cl3')}>
                <T x={642} y={361} size={26} anchor="start" weight={700} color={EMU_LT}>
                  random
                </T>
                {v('roundTrip') > 0 && (
                  <g>
                    <Arc a={[462, 410]} c={[440, 380]} b={[470, 374]} p={v('roundTrip')} color={EMU_LT} w={3.5} />
                    <T x={484} y={418} size={24} anchor="start" weight={600} color={DIM} o={clamp(v('roundTrip') * 2 - 1)}>
                      comes back, gets compared
                    </T>
                  </g>
                )}
              </g>
            )}
          </g>
        </g>
      )}

      {/* the click on sign in */}
      <Cursor x={APP.x + 140} y={APP.y + 132 + (1 - v('cursor')) * 30} o={v('cursor') * worldO} press={v('click')} />

      {/* gate two: normalize, then compare */}
      {v('cmp') > 0 && (
        <g opacity={v('cmp') * worldO}>
          <T x={80} y={100} size={28} anchor="start" weight={750} color={EMU_LT}>
            normalize, then compare
          </T>
          {['registered', 'request'].map((lbl, i) => {
            const y = 146 + i * 48;
            const sweep = stag(v('norm'), i, 2, 0.4);
            return (
              <g key={lbl}>
                <T x={80} y={y + 8} size={24} anchor="start" weight={700} color={DIM}>
                  {lbl}
                </T>
                <rect x={226} y={y - 20} width={540} height={38} rx={9} fill="#1a1405" stroke={mix('#5d6a80', GOOD, v('eq'))} strokeWidth={2.5} />
                {sweep > 0 && sweep < 1 && <rect x={226 + 520 * sweep} y={y - 18} width={22} height={34} rx={6} fill={EMU_LT} opacity={0.45} />}
                <text x={240} y={y + 7} fontFamily={MONO} fontSize={21} fontWeight={600} fill={INK}>
                  localhost:3000/api/auth/callback/github
                </text>
              </g>
            );
          })}
          <Check x={800} y={170} r={18} p={v('eq')} w={7} />
          <g opacity={v('refuse')}>
            <T x={80} y={256} size={24} anchor="start" weight={700} color={BAD}>
              other address: refused
            </T>
            <Cross x={384} y={248} r={12} p={v('refuse')} w={5} />
          </g>
        </g>
      )}

      {/* ───── after the zoom: what is said about the picker ───── */}
      {v('choice') > 0 && (
        <g opacity={v('sign')}>
          <T x={70} y={250} size={48} anchor="start" weight={800} color={EMU_LT} o={v('choice')}>
            a choice,
          </T>
          <T x={70} y={316} size={48} anchor="start" weight={800} color={mix(INK, '#6b7280', v('proofX'))} o={v('proof')} strike={v('proofX')}>
            not a proof
          </T>
        </g>
      )}
      {v('code') > 0 && (
        <g opacity={v('code')}>
          <text x={70} y={200} fontFamily={MONO} fontSize={25} fontWeight={700} fill={INK}>
            page.getByText('octocat')
          </text>
          <text x={110} y={240} fontFamily={MONO} fontSize={25} fontWeight={700} fill={INK}>
            .click()
          </text>
          <Tag x={70} y={320} text="stable markup" size={26} color={GOOD} anchor="start" o={v('stable')} />
          <Tag x={70} y={382} text="known names" size={26} color={GOOD} anchor="start" o={v('known')} />
        </g>
      )}
      <Cursor x={curX} y={curY} o={v('cur2')} press={press} />

      {/* the form posted back */}
      {v('form') > 0 && (() => {
        const p = v('form');
        const sc = lerp(1, 0.2, fin);
        const fx = lerp(FORM.x, slotX - FORM.w * sc * 0.5, fin);
        const fy = lerp(FORM.y + (1 - p) * 40, slotY - 40 * sc, fin);
        return (
          <g opacity={p * (1 - clamp((fin - 0.7) / 0.3))} transform={`translate(${fx},${fy}) scale(${sc})`}>
            <rect x={0} y={0} width={FORM.w} height={340} rx={18} fill="#141b2b" stroke={EMU_LT} strokeWidth={3} />
            <text x={20} y={42} fontFamily={MONO} fontSize={22} fontWeight={800} fill={EMU_LT}>
              POST /login/oauth/callback
            </text>
            {FIELDS.map((fl, i) => (
              <Tag key={fl} x={24} y={92 + i * 54} text={fl} mono size={22} color={i === 0 ? OCTO_LT : DIM} anchor="start" o={v(`f${i}`)} />
            ))}
          </g>
        );
      })()}

      <T x={70} y={140} size={44} anchor="start" weight={800} color={INK} o={v('oneClick')}>
        one click
      </T>

      {/* what comes out: a code and the emulator's own cookie */}
      {v('ticket') > 0 && (() => {
        const p = v('ticket');
        const x = lerp(slotX, 140, p);
        const y = lerp(slotY, 250, p);
        return (
          <g>
            <Glow id={ID} k="code" x={x} y={y} r={110} o={p * 0.5} />
            <Ticket x={x} y={y} s={lerp(0.8, 1.15, p)} rot={(1 - p) * 20} />
            <T x={240} y={243} size={30} anchor="start" weight={800} color={CODE_LT} o={clamp(p * 2 - 1)}>
              code
            </T>
            <T x={240} y={275} size={22} anchor="start" weight={600} color={DIM} o={clamp(p * 2 - 1)}>
              an example
            </T>
          </g>
        );
      })()}
      {v('cookie') > 0 && (() => {
        const p = v('cookie');
        const x = lerp(slotX, 120, p);
        const y = lerp(slotY, 390, p);
        return (
          <g>
            <Cookie id={ID} x={x} y={y} r={lerp(14, 46, p)} label="" rot={t * 6} />
            <T x={186} y={384} size={28} anchor="start" weight={800} color={COOKIE_LT} o={clamp(p * 2 - 1)}>
              _emu_session
            </T>
            <T x={186} y={416} size={22} anchor="start" weight={600} color={DIM} o={clamp(p * 2 - 1)}>
              emulator's cookie
            </T>
          </g>
        );
      })()}
      {v('token') > 0 && (
        <g opacity={v('token')}>
          <rect x={918} y={220} width={300} height={170} rx={18} fill="none" stroke={DIM} strokeWidth={2.5} strokeDasharray="9 9" />
          <TokenKey id={ID} x={1090} y={290} grey={1} text="gho_?" s={1} rot={-6 + Math.sin(t * 1.3) * 3} />
          <T x={1068} y={362} size={26} weight={750} color={DIM} o={v('tokenLbl')}>
            token: next chapter
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
