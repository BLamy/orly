// Vercel Emulate, chapter 2: the emulator's store, one big amber cabinet. Lines of a hand-written seed file fly into
// it as user cards, a client card and token rows; a test scribbles a repo in, and reset sweeps it back to the seed.
import { Timeline, ease, mulberry32, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  APP_LT,
  Avatar,
  BAD,
  BROWSER,
  BROWSER_LT,
  Broom,
  CastDefs,
  Cues,
  DIM,
  EMU_LT,
  GOOD,
  Glow,
  INK,
  MONO,
  Motes,
  OCTO_LT,
  OTHER,
  Padlock,
  Page,
  REAL_LT,
  T,
  TOKEN,
  TOKEN_LT,
  Tag,
  clamp,
  lerp,
  makeMotes,
  mix,
  qbez,
  stag,
  wave,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'vercel-emulate-2';
const MOTES = makeMotes(mulberry32(22));

const STORE = { x: 520, y: 92, w: 700, h: 408 };
const PAGE = { x: 70, y: 104, w: 380, h: 376 };
const UCARD = { w: 316, full: 124, compact: 56 };
const U_X = [540, 870];
const U_Y = 142;
const APPC = { x: 540, y: 282, w: 660, full: 156, compact: 48 };
const TOK_Y = [436, 476];
const REPO = { x: 870, y: 342, w: 330, h: 58 };

/** seed file lines: block, text, indent */
const FILE: { b: number; text: string; x: number; y: number }[] = [
  { b: 0, text: 'users:', x: 0, y: 156 },
  { b: 0, text: '- login: octocat', x: 18, y: 196 },
  { b: 0, text: '- login: developer', x: 18, y: 236 },
  { b: 1, text: 'oauth_apps:', x: 0, y: 290 },
  { b: 1, text: '- client_id: emu_…', x: 18, y: 330 },
  { b: 2, text: 'tokens:', x: 0, y: 384 },
  { b: 2, text: 'test_token_admin', x: 18, y: 424 },
  { b: 2, text: 'test_token_user1', x: 18, y: 464 },
];

const USERS = [
  { login: 'octocat', name: 'The Octocat', email: 'octocat@github.com', who: 'octo' as const },
  { login: 'developer', name: 'Developer', email: 'dev@example.com', who: 'other' as const },
];
const TOKENS = [
  { tok: 'test_token_admin', login: 'admin', scopes: 'repo, user, …' },
  { tok: 'test_token_user1', login: 'octocat', scopes: 'repo, user' },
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

  // ── line 0: somebody has to exist; a database vs a file written by hand
  c.in('store', 0, 0.6);
  c.in('ghost', on(0, 'somebody') - 0.1, 0.5);
  c.in('db', on(0, 'real') - 0.1, 0.6);
  c.in('dbLbl', on(0, 'real') - 0.05, 0.5);
  c.in('dbAway', on(0, 'emulator') - 0.1, 0.8, ease.move);
  c.in('page', on(0, 'file') - 0.15, 0.8, ease.move);
  c.in('pageLbl', on(0, 'file') + 0.1, 0.5);
  c.in('hand', on(0, 'by hand') - 0.1, 1.0, ease.draw);
  c.out('hand', at(1) + 0.4, 0.5);

  // ── line 1: the cast list
  c.in('b0', on(1, 'few lines') - 0.1, 1.2, ease.linear);
  c.in('fly0', on(1, 'octocat') - 0.1, 0.9, ease.move);
  c.out('ghost', on(1, 'octocat') + 0.3, 0.4);
  c.in('fly1', on(1, 'developer') - 0.1, 0.9, ease.move);
  c.in('x0', on(1, 'sign-up') - 0.1, 0.5);
  c.in('x1', on(1, 'verification') - 0.1, 0.5);
  c.in('x2', on(1, 'waiting') - 0.1, 0.5);
  c.out('xs', at(2) + 0.4, 0.5);
  c.set('xs', 1, 0);

  // ── line 2: full users, in memory
  c.in('mem', on(2, 'in-memory') - 0.1, 0.5, ease.pop);
  c.in('loginLit', on(2, 'login') - 0.1, 0.4);
  c.out('loginLit', on(2, 'name') + 0.2, 0.4);
  c.in('rowName', on(2, 'name') - 0.1, 0.5);
  c.in('rowEmail', on(2, 'email') - 0.1, 0.5);
  c.in('shine', on(2, 'run after') - 0.1, 1.2, ease.linear);
  c.out('rows', at(3) + 0.3, 0.5);
  c.set('rows', 1, 0);
  c.out('mem', at(3) + 0.3, 0.4);

  // ── line 3: your app, registered as a client
  c.in('b1', on(3, 'same file') - 0.1, 0.8, ease.linear);
  c.in('flyApp', on(3, 'registers') - 0.1, 0.9, ease.move);
  c.in('aId', on(3, 'id') - 0.1, 0.4);
  c.in('aSecret', on(3, 'secret') - 0.1, 0.4);
  c.in('aCb', on(3, 'callback') - 0.2, 0.4);
  c.in('only', on(3, 'allowed') - 0.1, 0.5, ease.pop);
  c.out('appRows', at(4) + 0.3, 0.5);
  c.set('appRows', 1, 0);

  // ── line 4: pre-baked tokens
  c.in('b2', on(4, 'pre-bake') - 0.1, 0.9, ease.linear);
  c.in('flyTok', on(4, 'Each one') - 0.1, 0.9, ease.move);
  c.in('tStr', on(4, 'secret string') - 0.1, 0.4);
  c.in('tUser', on(4, 'user') - 0.1, 0.5);
  c.in('tScope', on(4, 'scopes') - 0.15, 0.5);
  c.in('robot', on(4, 'skip') - 0.1, 0.6);
  c.out('scopesO', at(5) + 0.2, 0.5);
  c.set('scopesO', 1, 0);
  c.out('robot', at(5), 0.5);

  // ── line 5: one call boots the world
  c.out('fileBody', at(5), 0.4);
  c.set('fileBody', 1, 0);
  c.in('icon', at(5), 0.7, ease.move);
  c.in('call', at(5) + 0.1, 0.6);
  c.in('bootE', on(5, 'boots') - 0.05, 0.25);
  c.in('bootR', on(5, 'boots') + 0.25, 1.3, ease.linear);
  c.in('hlSvc', on(5, 'service') - 0.3, 0.4);
  c.in('hlPort', on(5, 'port') - 0.2, 0.4);
  c.in('hand', on(5, 'hand over') - 0.1, 0.9, ease.move);
  c.in('listen', on(5, 'listening') - 0.1, 0.5, ease.pop);

  // ── line 6: a test scribbles on the world
  c.out('call', at(6) + 0.2, 0.5);
  c.out('hlSvc', at(6), 0.3);
  c.out('hlPort', at(6), 0.3);
  c.in('t1', on(6, 'test') - 0.1, 0.5);
  c.in('repo', on(6, 'creates') - 0.1, 0.8, ease.pop);
  c.in('t2', on(6, 'State') - 0.15, 0.5);
  c.in('changed', on(6, 'accumulates') - 0.1, 0.8, ease.draw);

  // ── line 7: reset
  c.out('t1', at(7), 0.4);
  c.out('t2', at(7), 0.4);
  c.in('resetCode', on(7, 'call') - 0.1, 0.5);
  c.in('broomIn', on(7, 'reset') - 0.25, 0.4);
  c.in('broom', on(7, 'wiped') - 0.5, 1.3, ease.move);
  c.out('broomIn', on(7, 'wiped') + 0.9, 0.4);
  c.out('changed', on(7, 'wiped') + 0.2, 0.5);
  c.in('wipedLbl', on(7, 'wiped') - 0.1, 0.5);
  c.in('reseed', on(7, 're-seeded') + 0.2, 2.0, ease.linear);
  c.in('repoGhost', on(7, 'scribbles') - 0.1, 0.4);
  c.out('repoGhostO', on(7, 'vanish') + 0.3, 0.6);
  c.set('repoGhostO', 1, 0);
  c.in('walk', on(7, 'walks') - 0.1, 0.9, ease.pop);

  // ── line 8: every test, the same world
  c.out('resetCode', at(8), 0.4);
  c.out('wipedLbl', at(8), 0.4);
  c.in('runs', on(8, 'Every') - 0.1, 1.6, ease.linear);
  c.in('same', on(8, 'identical') - 0.1, 0.5);
  c.in('mocks', on(8, 'mocking') - 0.2, 0.5);
  c.in('mocksX', on(8, 'mocking') + 0.2, 0.5);

  // ── line 9: the cast is ready; a door to the picker
  c.out('runs', at(9), 0.5);
  c.out('same', at(9), 0.5);
  c.out('mocks', end(8) + 1.5, 0.5);
  c.in('ready', on(9, 'cast') - 0.1, 0.9, ease.move);
  c.in('door', on(9, 'page') - 0.2, 0.7);
  c.in('doorOpen', on(9, 'picks') - 0.1, 1.2, ease.move);

  return { tl, c };
}
const scene = buildScene();

// ───────── drawing helpers ─────────

/** visibility of store item i (0..4) through boot, broom and re-seed */
function itemState(v: (k: string) => number, i: number, cx: number) {
  const n = 5;
  const bootE = v('bootE');
  let vis = 1 - bootE + bootE * stag(v('bootR'), i, n, 1.5);
  const bx = lerp(STORE.x - 60, STORE.x + STORE.w + 80, v('broom'));
  const wipe = clamp((bx - cx) / 70);
  const back = stag(v('reseed'), i, n, 1.5);
  const hop = -10 * Math.sin(Math.PI * v('walk'));
  if (back > 0) return { vis: vis * back, dx: -(1 - back) * 200, dy: hop };
  return { vis: vis * (1 - wipe), dx: wipe * 60, dy: 0 };
}

function UserCard({ x, y, u, s }: { x: number; y: number; u: (typeof USERS)[number]; s: { rows: number; name: number; email: number; login: number; glow: number; shine: number } }) {
  const h = lerp(UCARD.compact, UCARD.full, Math.max(s.name, s.email) * s.rows);
  const octo = u.who === 'octo';
  const col = octo ? OCTO_LT : OTHER;
  return (
    <g>
      {s.glow > 0 && <Glow id={ID} k="octo" x={x + UCARD.w / 2} y={y + h / 2} r={220} ry={110} o={s.glow} />}
      <rect x={x} y={y} width={UCARD.w} height={h} rx={14} fill="#161c2a" stroke={col} strokeWidth={2.5 + s.login * 2} />
      {s.shine > 0 && s.shine < 1 && (
        <rect x={x + lerp(0, UCARD.w - 40, s.shine)} y={y + 4} width={40} height={h - 8} rx={10} fill="#fff" opacity={0.18 * Math.sin(Math.PI * s.shine)} />
      )}
      <Avatar id={ID} x={x + 30} y={y + 28} r={18} who={u.who} />
      <T x={x + 60} y={y + 38} size={28} anchor="start" weight={750} color={col}>
        {u.login}
      </T>
      {[
        { k: 'name', val: u.name, o: s.name },
        { k: 'email', val: u.email, o: s.email },
      ].map((r, i) => (
        <g key={r.k} opacity={r.o * s.rows}>
          <text x={x + 18} y={y + 78 + i * 34} fontFamily={MONO} fontSize={20} fill={DIM} fontWeight={600}>
            {r.k}
          </text>
          <text x={x + 92} y={y + 78 + i * 34} fontFamily={MONO} fontSize={21} fill={INK} fontWeight={600}>
            {r.val}
          </text>
        </g>
      ))}
    </g>
  );
}

function RobotHead({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <line x1={0} y1={-24} x2={0} y2={-34} stroke="#e6f0ff" strokeWidth={3} />
      <circle cx={0} cy={-36} r={4.5} fill="#e6f0ff" />
      <rect x={-24} y={-24} width={48} height={40} rx={11} fill="#e6f0ff" />
      <circle cx={-10} cy={-5} r={5.5} fill={BROWSER} />
      <circle cx={10} cy={-5} r={5.5} fill={BROWSER} />
      <rect x={-10} y={6} width={20} height={4} rx={2} fill={BROWSER} />
    </g>
  );
}

function MiniStore({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={120} height={74} rx={10} fill="#1a1405" stroke={EMU_LT} strokeWidth={2.5} />
      <rect x={x + 10} y={y + 10} width={46} height={18} rx={4} fill={OCTO_LT} />
      <rect x={x + 64} y={y + 10} width={46} height={18} rx={4} fill={OTHER} />
      <rect x={x + 10} y={y + 34} width={100} height={12} rx={4} fill={APP_LT} />
      <rect x={x + 10} y={y + 52} width={100} height={12} rx={4} fill={TOKEN_LT} />
    </g>
  );
}

export function Render({ s }: { s: SceneState }) {
  const v = scene.c.reader(s);
  const t = v('life');
  const storeO = v('store');
  const rows = v('rows');
  const appRows = v('appRows');
  const ready = v('ready');
  const fileBody = v('fileBody');
  const pageP = v('page');

  // file block glow: which block is being read
  const lineO = (b: number, k: number, nIn: number) => (b === 0 ? stag(v('b0'), k, nIn, 0.5) : b === 1 ? stag(v('b1'), k, nIn, 0.5) : stag(v('b2'), k, nIn, 0.5));
  const activeBlock = t < voice.at(3) ? 0 : t < voice.at(4) ? 1 : 2;

  // flying cards: from a file line to their store place
  const fly = (p: number, from: [number, number], to: [number, number]): [number, number] => qbez(from, [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 120], to, p);

  const u0 = itemState(v, 0, U_X[0] + UCARD.w / 2);
  const u1 = itemState(v, 1, U_X[1] + UCARD.w / 2);
  const ap = itemState(v, 2, APPC.x + 200);
  const k0 = itemState(v, 3, 700);
  const k1 = itemState(v, 4, 720);

  const bx = lerp(STORE.x - 60, STORE.x + STORE.w + 80, v('broom'));
  const repoWipe = clamp((bx - (REPO.x + REPO.w / 2)) / 70);

  const userStyle = (i: number) => ({
    rows,
    name: v('rowName'),
    email: v('rowEmail'),
    login: v('loginLit'),
    glow: i === 0 ? ready * 0.8 : 0,
    shine: clamp(v('shine') * 2 - (v('shine') > 0.5 ? 1 : 0)),
  });

  return (
    <g>
      <defs>
        <CastDefs id={ID} />
        <linearGradient id={`${ID}-cab`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2006" />
          <stop offset="1" stopColor="#140f04" />
        </linearGradient>
        <linearGradient id={`${ID}-db`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d8ba1" />
          <stop offset="0.6" stopColor="#4d5a6e" />
          <stop offset="1" stopColor="#2c3545" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1280} height={720} fill={`url(#${ID}-vignette)`} />
      <Motes pts={MOTES} t={t} />

      {/* ───── the store ───── */}
      <g opacity={storeO}>
        <Glow id={ID} k="emu" x={STORE.x + STORE.w / 2} y={STORE.y + STORE.h / 2} r={480} ry={300} o={0.25 + 0.1 * wave(t, 6)} />
        <rect x={STORE.x + 14} y={STORE.y + 14} width={STORE.w} height={STORE.h} rx={22} fill="#000" opacity={0.35} />
        <rect x={STORE.x} y={STORE.y} width={STORE.w} height={STORE.h} rx={22} fill={`url(#${ID}-cab)`} stroke={mix(EMU_LT, BAD, v('changed'))} strokeWidth={3 + 2 * v('changed')} />
        {[STORE.y + 268, STORE.y + 318].map((y, i) => (
          <line key={i} x1={STORE.x + 16} y1={y + (i === 0 ? 0 : 14)} x2={STORE.x + STORE.w - 16} y2={y + (i === 0 ? 0 : 14)} stroke={EMU_LT} strokeOpacity={0.14} strokeWidth={2} />
        ))}
        <line x1={STORE.x + 16} y1={STORE.y + 44} x2={STORE.x + STORE.w - 16} y2={STORE.y + 44} stroke={EMU_LT} strokeOpacity={0.3} strokeWidth={2} />
        <T x={STORE.x + 24} y={STORE.y + 32} size={26} anchor="start" weight={750} color={EMU_LT}>
          {t >= voice.on(9, 'cast') - 0.1 ? 'the cast is ready' : "the emulator's store"}
        </T>
        <Tag x={STORE.x + 330} y={STORE.y + 23} text="in memory" size={22} color={EMU_LT} anchor="start" o={v('mem')} />
        {v('listen') > 0 && (
          <g opacity={v('listen')}>
            <circle cx={STORE.x + STORE.w - 150} cy={STORE.y + 23} r={13} fill={GOOD} opacity={0.3 + 0.3 * wave(t, 1.4)} />
            <circle cx={STORE.x + STORE.w - 150} cy={STORE.y + 23} r={7} fill={GOOD} />
            <T x={STORE.x + STORE.w - 130} y={STORE.y + 31} size={24} anchor="start" weight={700} color={GOOD}>
              listening
            </T>
          </g>
        )}
        <Tag x={STORE.x + STORE.w - 24} y={STORE.y - 26} text="mocks" size={24} color={REAL_LT} anchor="end" o={v('mocks')} strike={v('mocksX')} />

        {/* the empty place where somebody should be */}
        {v('ghost') > 0 && (
          <g opacity={v('ghost') * (0.55 + 0.45 * wave(t, 1.5))}>
            <rect x={U_X[0]} y={U_Y} width={UCARD.w} height={UCARD.compact} rx={14} fill="none" stroke={EMU_LT} strokeWidth={2.5} strokeDasharray="10 8" />
            <T x={U_X[0] + UCARD.w / 2} y={U_Y + 38} size={28} weight={800} color={EMU_LT}>
              ?
            </T>
          </g>
        )}

        {/* user cards */}
        {USERS.map((u, i) => {
          const p = v(`fly${i}`);
          if (p <= 0) return null;
          const st = i === 0 ? u0 : u1;
          const line = FILE[1 + i];
          const [fx, fy] = fly(p, [PAGE.x + 40 + line.x, line.y - 20], [U_X[i], U_Y]);
          const sc = lerp(0.6, 1, p);
          const lift = 0;
          const scale = 1;
          return (
            <g key={u.login} opacity={Math.min(1, p * 3) * st.vis * (i === 1 ? 1 - 0.35 * ready : 1)} transform={`translate(${fx + st.dx},${fy + lift + st.dy}) scale(${sc * scale})`}>
              <UserCard x={0} y={0} u={u} s={userStyle(i)} />
            </g>
          );
        })}

        {/* the client card */}
        {v('flyApp') > 0 && (() => {
          const p = v('flyApp');
          const [fx, fy] = fly(p, [PAGE.x + 40, 310], [APPC.x, APPC.y]);
          const full = Math.max(v('aId'), v('aSecret'), v('aCb')) * appRows;
          const h = lerp(APPC.compact, APPC.full, full);
          const rowsA = [
            { k: 'client_id', val: 'emu_github_client_id', o: v('aId') },
            { k: 'secret', val: 'emu_github_client_secret', o: v('aSecret') },
            { k: 'callback', val: 'localhost:3000/api/auth/callback/github', o: v('aCb') },
          ];
          return (
            <g opacity={Math.min(1, p * 3) * ap.vis} transform={`translate(${fx + ap.dx},${fy + ap.dy}) scale(${lerp(0.6, 1, p)})`}>
              <rect x={0} y={0} width={APPC.w} height={h} rx={14} fill="#10241b" stroke={APP_LT} strokeWidth={2.5} />
              <T x={18} y={33} size={26} anchor="start" weight={750} color={APP_LT} o={t < voice.at(4) + 0.3 ? 1 : full}>
                your app, as a client
              </T>
              <T x={18} y={33} size={26} anchor="start" weight={750} color={APP_LT} o={t < voice.at(4) + 0.3 ? 0 : 1 - full}>
                your app
              </T>
              <text x={150} y={32} fontFamily={MONO} fontSize={22} fill={INK} fontWeight={600} opacity={t < voice.at(4) + 0.3 ? 0 : 1 - full}>
                emu_github_client_id
              </text>
              {rowsA.map((r, i) => (
                <g key={r.k} opacity={r.o * appRows}>
                  <text x={18} y={76 + i * 32} fontFamily={MONO} fontSize={20} fill={DIM} fontWeight={600}>
                    {r.k}
                  </text>
                  <text x={150} y={76 + i * 32} fontFamily={MONO} fontSize={22} fill={INK} fontWeight={600}>
                    {r.val}
                  </text>
                </g>
              ))}
              {v('only') > 0 && (
                <g opacity={v('only') * appRows}>
                  <rect x={140} y={115} width={510} height={34} rx={8} fill="none" stroke={GOOD} strokeWidth={2.5} />
                  <Padlock x={630} y={98} s={0.7} color={GOOD} />
                  <Tag x={640} y={22} text="only this address" size={22} color={GOOD} anchor="end" />
                </g>
              )}
            </g>
          );
        })()}

        {/* token rows */}
        {TOKENS.map((r, i) => {
          const p = stag(v('flyTok'), i, 2, 0.6);
          if (p <= 0) return null;
          const st = i === 0 ? k0 : k1;
          const line = FILE[6 + i];
          const [fx, fy] = fly(p, [PAGE.x + 40 + line.x, line.y - 10], [548, TOK_Y[i]]);
          const octo = r.login === 'octocat';
          return (
            <g key={r.tok} opacity={Math.min(1, p * 3) * st.vis} transform={`translate(${fx + st.dx},${fy + st.dy})`}>
              <rect x={-10} y={-24} width={226} height={34} rx={8} fill={TOKEN} fillOpacity={0.18 + 0.25 * v('tStr')} stroke={TOKEN_LT} strokeWidth={2} />
              <text x={0} y={0} fontFamily={MONO} fontSize={21} fill="#fff" fontWeight={700}>
                {r.tok}
              </text>
              <g opacity={v('tUser')}>
                <line x1={226} y1={-7} x2={262} y2={-7} stroke={DIM} strokeWidth={3} />
                <path d="M262,-14 L274,-7 L262,0 Z" fill={DIM} />
                <Avatar id={ID} x={296} y={-7} r={15} who={octo ? 'octo' : 'other'} />
                <T x={320} y={1} size={24} anchor="start" weight={700} color={octo ? OCTO_LT : '#d5dde8'}>
                  {r.login}
                </T>
              </g>
              <g opacity={v('tScope') * v('scopesO')}>
                <rect x={430} y={-24} width={176} height={34} rx={17} fill="none" stroke={TOKEN_LT} strokeWidth={2} />
                <text x={518} y={0} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={TOKEN_LT} fontWeight={600}>
                  {r.scopes}
                </text>
              </g>
            </g>
          );
        })}

        {/* a test that skips the browser */}
        {v('robot') > 0 && (
          <g opacity={v('robot')}>
            <RobotHead x={1160} y={372} s={0.9} />
            <T x={1118} y={378} size={26} anchor="end" weight={700} color={BROWSER_LT}>
              skips the browser
            </T>
            <path d="M1160,398 Q1180,430 1145,452" fill="none" stroke={BROWSER_LT} strokeWidth={3} />
            <path d="M1145,452 l4,-14 l9,10 Z" fill={BROWSER_LT} />
          </g>
        )}

        {/* the scribble: a repo created by a test */}
        {v('repo') > 0 && (
          <g opacity={v('repo') * (1 - repoWipe)} transform={`translate(${repoWipe * 60},${(1 - v('repo')) * -40})`}>
            <rect x={REPO.x} y={REPO.y} width={REPO.w} height={REPO.h} rx={12} fill="#2a1014" stroke={BAD} strokeWidth={2.5} strokeDasharray="7 5" />
            <rect x={REPO.x + 16} y={REPO.y + 14} width={24} height={30} rx={4} fill="none" stroke={BAD} strokeWidth={2.5} />
            <T x={REPO.x + 54} y={REPO.y + 38} size={26} anchor="start" weight={750} color="#ffd0d8">
              my-repo
            </T>
            <T x={REPO.x + 168} y={REPO.y + 37} size={21} anchor="start" weight={600} color={DIM}>
              (an example)
            </T>
          </g>
        )}
        {v('repoGhost') > 0 && (
          <rect x={REPO.x} y={REPO.y} width={REPO.w} height={REPO.h} rx={12} fill="none" stroke={BAD} strokeWidth={2} strokeDasharray="4 8" opacity={v('repoGhost') * v('repoGhostO') * 0.8} />
        )}
      </g>

      {/* the broom */}
      {v('broomIn') > 0 && <Broom x={bx} y={STORE.y + STORE.h - 14} s={1.15} rot={-18 + Math.sin(t * 9) * 4} o={v('broomIn')} />}

      {/* ───── left side ───── */}
      {/* the real provider's database */}
      {v('db') > 0 && v('dbAway') < 1 && (
        <g opacity={v('db') * (1 - v('dbAway'))} transform={`translate(${-v('dbAway') * 160},0)`}>
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <rect x={170} y={170 + k * 62} width={180} height={62} fill={`url(#${ID}-db)`} />
              <ellipse cx={260} cy={232 + k * 62} rx={90} ry={22} fill="#3a4659" stroke={REAL_LT} strokeOpacity={0.5} strokeWidth={2} />
            </g>
          ))}
          <ellipse cx={260} cy={170} rx={90} ry={22} fill="#8d9ab0" stroke={REAL_LT} strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={320} cy={206 + k * 62} r={5} fill={GOOD} opacity={0.4 + 0.5 * wave(t, 1.3, k)} />
          ))}
          <T x={260} y={410} size={28} weight={700} color={REAL_LT} o={v('dbLbl')}>
            a real provider:
          </T>
          <T x={260} y={446} size={28} weight={700} color={REAL_LT} o={v('dbLbl')}>
            a database
          </T>
        </g>
      )}

      {/* the seed file */}
      {pageP > 0 && (
        <g>
          <g opacity={1 - v('icon')}>
            <g transform={`translate(0,${(1 - pageP) * 40})`} opacity={pageP}>
              <Page x={PAGE.x} y={PAGE.y} w={PAGE.w} h={PAGE.h * pageP} />
            </g>
            <T x={PAGE.x} y={PAGE.y - 22} size={28} anchor="start" weight={750} color={EMU_LT} o={v('pageLbl')}>
              the emulator: a seed file
            </T>
            {v('hand') > 0 && t < voice.at(5) && (
              <g opacity={v('hand') > 0 ? 1 : 0}>
                <path
                  d={`M${PAGE.x + 40},${PAGE.y + 330} c30,-26 50,26 80,0 s50,-26 80,0 s50,26 80,0`}
                  fill="none"
                  stroke={EMU_LT}
                  strokeWidth={4}
                  strokeLinecap="round"
                  strokeDasharray={300}
                  strokeDashoffset={300 * (1 - v('hand'))}
                />
                <T x={PAGE.x + PAGE.w / 2} y={PAGE.y + 300} size={28} weight={700} color={INK}>
                  written by hand
                </T>
              </g>
            )}
            <g opacity={fileBody}>
              {FILE.map((ln, k) => {
                const inBlock = FILE.filter((f) => f.b === ln.b);
                const idx = inBlock.indexOf(ln);
                const o = lineO(ln.b, idx, inBlock.length);
                if (o <= 0) return null;
                const lit = ln.b === activeBlock ? 1 : 0;
                // once a line's content has flown into the store, the file keeps only a mark of it
                const flown = idx === 0 ? 0 : ln.b === 0 ? v(`fly${idx - 1}`) : ln.b === 1 ? v('flyApp') : stag(v('flyTok'), idx - 1, 2, 0.6);
                const flyLit = flown > 0 && flown < 1;
                const col = flyLit ? '#fff' : lit ? (idx === 0 ? EMU_LT : INK) : '#5d6a80';
                const asBar = clamp(flown * 2 - 1);
                const barW = ln.text.length * 24 * 0.6;
                return (
                  <g key={k} opacity={o}>
                    <text x={PAGE.x + 22 + ln.x} y={ln.y} fontFamily={MONO} fontSize={24} fontWeight={idx === 0 ? 700 : 600} fill={col} opacity={1 - asBar}>
                      {ln.text}
                    </text>
                    {asBar > 0 && <rect x={PAGE.x + 22 + ln.x} y={ln.y - 14} width={barW * (0.6 + 0.4 * asBar)} height={10} rx={5} fill={lit ? '#8a6a20' : '#3e4658'} opacity={asBar} />}
                  </g>
                );
              })}
            </g>
          </g>
        </g>
      )}

      {/* the seed, as a file icon, handed to the call */}
      {v('icon') > 0 && (() => {
        const ho = v('hand') * (t >= voice.at(5) ? 1 : 0);
        const ix = lerp(PAGE.x + 40, 300, ho);
        const iy = lerp(380, 252, ho);
        const resetGlow = t > voice.at(7) && t < voice.at(8) ? v('reseed') * (1 - v('reseed')) * 4 : 0;
        const show = t < voice.at(8) || v('runs') === 0 ? 1 : 1 - clamp(v('runs') * 4);
        return (
          <g opacity={v('icon') * show * (t >= voice.at(6) && t < voice.at(7) ? 0.6 : 1) * (1 - v('door'))}>
            <Glow id={ID} k="emu" x={ix + 34} y={iy + 42} r={90} o={resetGlow} />
            <g transform={`translate(${ix},${iy}) scale(${lerp(1, 0.55, ho)})`}>
              <Page x={0} y={0} w={68} h={84} />
              {[0, 1, 2, 3].map((k) => (
                <rect key={k} x={12} y={34 + k * 11} width={[40, 30, 36, 24][k]} height={5} rx={2.5} fill={EMU_LT} opacity={0.7} />
              ))}
            </g>
            <T x={ix + 34 * lerp(1, 0.55, ho)} y={iy + lerp(112, 74, ho)} size={24} weight={700} color={EMU_LT} o={1 - ho}>
              seed file
            </T>
          </g>
        );
      })()}

      {/* the call */}
      {v('call') > 0 && (
        <g opacity={v('call')}>
          <rect x={255} y={166} width={146} height={38} rx={8} fill={EMU_LT} opacity={0.22 * v('hlSvc')} stroke={EMU_LT} strokeOpacity={v('hlSvc')} strokeWidth={2} />
          <rect x={205} y={210} width={79} height={38} rx={8} fill={EMU_LT} opacity={0.22 * v('hlPort')} stroke={EMU_LT} strokeOpacity={v('hlPort')} strokeWidth={2} />
          <rect x={104} y={254} width={79} height={38} rx={8} fill={EMU_LT} opacity={0.22 * v('hand')} stroke={EMU_LT} strokeOpacity={v('hand')} strokeWidth={2} />
          {[
            { text: 'createEmulator({', y: 150, x: 0 },
            { text: "service: 'github',", y: 194, x: 30 },
            { text: 'port: 4001,', y: 238, x: 30 },
            { text: 'seed,', y: 282, x: 30 },
            { text: '})', y: 326, x: 0 },
          ].map((ln, k) => (
            <text key={k} x={PAGE.x + 10 + ln.x} y={ln.y} fontFamily={MONO} fontSize={28} fontWeight={k === 0 ? 800 : 600} fill={k === 0 ? EMU_LT : INK}>
              {ln.text}
            </text>
          ))}
        </g>
      )}

      {/* tests scribbling */}
      {v('t1') > 0 && (
        <g opacity={v('t1')}>
          <Tag x={PAGE.x + 10} y={160} text="test 1" size={26} color={BROWSER_LT} anchor="start" />
          <text x={PAGE.x + 10} y={222} fontFamily={MONO} fontSize={26} fontWeight={700} fill={INK}>
            POST /user/repos
          </text>
          <path d={`M${PAGE.x + 330},${212} Q${700},${170} ${REPO.x - 10},${REPO.y + 20}`} fill="none" stroke={BAD} strokeWidth={3} strokeDasharray="6 7" opacity={v('repo')} />
        </g>
      )}
      {v('t2') > 0 && (
        <g opacity={v('t2')}>
          <Tag x={PAGE.x + 10} y={300} text="next test" size={26} color={BROWSER_LT} anchor="start" />
          <Tag x={PAGE.x + 10} y={364} text="changed world" size={26} color={BAD} anchor="start" o={v('changed') > 0 ? 1 : 0} />
        </g>
      )}

      {/* reset */}
      {v('resetCode') > 0 && (
        <g opacity={v('resetCode')}>
          <text x={PAGE.x + 10} y={176} fontFamily={MONO} fontSize={34} fontWeight={800} fill={EMU_LT}>
            github.reset()
          </text>
          <T x={PAGE.x + 10} y={240} size={28} anchor="start" weight={700} o={v('wipedLbl')}>
            wiped, then re-seeded
          </T>
        </g>
      )}

      {/* every test, the same world */}
      {v('runs') > 0 &&
        [0, 1, 2].map((k) => {
          const p = stag(v('runs'), k, 3, 1);
          const y = 128 + k * 112;
          return (
            <g key={k} opacity={p}>
              <Tag x={PAGE.x + 10} y={y + 37} text={`test ${k + 1}`} size={26} color={BROWSER_LT} anchor="start" />
              <MiniStore x={PAGE.x + 190} y={y} />
              {k < 2 && <Broom x={PAGE.x + 70} y={y + 104} s={0.3} rot={-35} />}
            </g>
          );
        })}
      <T x={PAGE.x + 10} y={476} size={28} anchor="start" weight={750} color={GOOD} o={v('same')}>
        same world each time
      </T>

      {/* no sign-up, no email, no waiting */}
      {v('xs') > 0 &&
        ['sign-up flow', 'verification email', 'waiting'].map((w, k) => (
          <T key={w} x={870} y={340 + k * 54} size={30} weight={700} color={DIM} o={v(`x${k}`) * v('xs')} strike={clamp(v(`x${k}`) * 1.6 - 0.4)}>
            {w}
          </T>
        ))}

      {/* the door to the picker */}
      {v('door') > 0 && (
        <g opacity={v('door')}>
          <rect x={170} y={150} width={190} height={290} rx={10} fill="#2a1d02" stroke={EMU_LT} strokeWidth={4} />
          <rect x={176} y={156} width={178} height={278} rx={6} fill={EMU_LT} opacity={0.2 + 0.25 * v('doorOpen')} />
          <path
            d={`M176,156 L${lerp(354, 230, v('doorOpen'))},${lerp(156, 130, v('doorOpen'))} L${lerp(354, 230, v('doorOpen'))},${lerp(434, 460, v('doorOpen'))} L176,434 Z`}
            fill="#4a3505"
            stroke={EMU_LT}
            strokeWidth={3}
          />
          <T x={265} y={490} size={28} weight={750} color={EMU_LT}>
            next: the picker
          </T>
        </g>
      )}
    </g>
  );
}

export const vizScene = () => scene;
