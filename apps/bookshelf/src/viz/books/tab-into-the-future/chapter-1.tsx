// Tab Into the Future, chapter 1: one big sign-up form. A violet dashed halo offers the next field, the white focus
// ring only moves when the person presses a key, and at the end the form is unchanged with Save untouched.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  AMBER,
  DIM,
  FORM,
  FocusRing,
  FormCard,
  FormDefs,
  GREEN,
  Halo,
  INK,
  Keycap,
  MONO,
  ModelOrb,
  PersonIcon,
  RING,
  ROSE,
  Strike,
  Swatch,
  TEALK,
  Toggle,
  Txt,
  VIOLET,
  at,
  clamp,
  grow,
  stag,
} from './cast';
import type { Rect } from './cast';
import recording from './chapter-1.voice.json';

const voice = voiceTrack(recording);
const ID = 'tab-into-the-future-1';

// the page on the stage
const FX = 90;
const FY = 60;
const R = {
  menu: at(FORM.menu, FX, FY),
  name: at(FORM.name, FX, FY),
  email: at(FORM.email, FX, FY),
  save: at(FORM.save, FX, FY),
};
// where the tag of whatever sits on a field is written (text start, baseline)
const TAG = {
  menu: { x: 300, y: 102 },
  nameRing: { x: 462, y: FY + FORM.nameLabelY },
  emailRing: { x: 462, y: FY + FORM.emailLabelY },
  nameHalo: { x: 516, y: FY + FORM.nameLabelY },
};
// the right column
const COL = 1015;
const KEY = { x: 930, y: 395 };
const KTAG = 1040;
const MODEL = { x: 868, y: 238 };
const KEY_LABELS = ['Tab', 'Esc', '⇧ Tab', 'Tab', 'Esc', 'Tab'];
const SAVE_SHIFT = 300;

const press = (tl: Timeline, ch: ChannelRef<number>, t: number) => {
  tl.tween(ch, 1, { at: t, dur: 0.1, ease: ease.enter });
  tl.tween(ch, 0, { at: t + 0.12, dur: 0.32, ease: ease.move });
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const v = voice;
  const flow = tl.channel('flow', 0);
  tl.tween(flow, v.duration, { at: 0, dur: v.duration, ease: ease.linear });

  const form = tl.channel('form', 0);
  const fields = tl.channel('fields', 1);
  const editor = tl.channel('editor', 0);
  const indent = tl.channel('indent', 0);
  const saveDx = tl.channel('saveDx', 0);
  const ring = tl.channel<Rect>('ring', R.menu);
  const ringOp = tl.channel('ringOp', 0);
  const ringTag = tl.channel('ringTag', TAG.menu);
  const halo = tl.channel<Rect>('halo', R.name);
  const haloOp = tl.channel('haloOp', 0);
  const haloTag = tl.channel('haloTag', 0);
  const unsure = tl.channel('unsure', 0);
  const staleTag = tl.channel('staleTag', 0);
  const thread = tl.channel('thread', 0);
  const legend = tl.channel('legend', 0);
  const person = tl.channel('person', 0);
  const personLit = tl.channel('personLit', 0);
  const key = tl.channel('key', 0);
  const keyPress = tl.channel('keyPress', 0);
  const keyIdx = tl.channel('keyIdx', 0);
  const keyGlow = tl.channel('keyGlow', 0);
  const badge = tl.channel('badge', 0);
  const model = tl.channel('model', 0);
  const pattern = tl.channel('pattern', 0);
  const sw = tl.channel('sw', 0);
  const swOn = tl.channel('swOn', 0);
  const stamp = tl.channel('stamp', 0);
  const combo = tl.channel('combo', 0);
  const head = tl.channel('head', 0);
  const saveNo = tl.channel('saveNo', 0);
  const icons = tl.channel('icons', 0);
  const iconsOut = tl.channel('iconsOut', 0);
  const kt = {
    ordinary: tl.channel('ktOrdinary', 0),
    dismiss: tl.channel('ktDismiss', 0),
    back: tl.channel('ktBack', 0),
    leave: tl.channel('ktLeave', 0),
  };
  const fight = tl.channel('fight', 0);
  const indentTag = tl.channel('indentTag', 0);
  const sites = tl.channel('sites', 0);
  const sitesHead = tl.channel('sitesHead', 0);
  const offers = tl.channel('offers', 0);
  const chooses = tl.channel('chooses', 0);

  // 0 ── the page, the ring, the person, the key, a page you know, the local model
  tl.tween(form, 1, { at: 0, dur: 0.8, ease: ease.enter });
  tl.tween(ringOp, 1, { at: 0.35, dur: 0.5, ease: ease.enter });
  tl.tween(person, 1, { at: v.on(0, 'person'), dur: 0.5, ease: ease.enter });
  tl.tween(key, 1, { at: v.on(0, 'keyboard') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(badge, 1, { at: v.on(0, 'familiar'), dur: 0.5, ease: ease.enter });
  tl.tween(model, 1, { at: v.on(0, 'local model'), dur: 0.6, ease: ease.enter });
  tl.tween(pattern, 1, { at: v.on(0, 'recognizes'), dur: 1.8, ease: ease.linear });

  // 1 ── it predicts the name field: a violet thread becomes the dashed halo; dashed vs solid
  const tP = v.on(1, 'predicts');
  tl.tween(thread, 1, { at: tP - 0.05, dur: 0.75, ease: ease.draw });
  tl.tween(haloOp, 1, { at: tP + 0.45, dur: 0.6, ease: ease.enter });
  tl.tween(haloTag, 1, { at: tP + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(thread, 2, { at: v.on(1, 'useful'), dur: 0.6, ease: ease.move });
  tl.tween(legend, 1, { at: v.on(1, 'distinct'), dur: 0.8, ease: ease.draw });
  const out1 = v.end(1) + 0.1;
  for (const c of [badge, model, person]) tl.tween(c, 0, { at: out1, dur: 0.5, ease: ease.move });

  // 2 ── opted in; Tab accepts: the ring slides onto the halo, which settles into it; a proposal, not a standard
  tl.tween(sw, 1, { at: v.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(swOn, 1, { at: v.on(2, 'opted'), dur: 0.45, ease: ease.move });
  const tTab = v.on(2, 'Tab');
  press(tl, keyPress, tTab);
  tl.tween(ring, R.name, { at: tTab + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ringTag, TAG.nameRing, { at: tTab + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(haloTag, 0, { at: tTab + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(halo, grow(R.name, -6), { at: v.on(2, 'suggestion'), dur: 0.7, ease: ease.move });
  tl.tween(haloOp, 0, { at: v.on(2, 'suggestion'), dur: 0.7, ease: ease.move });
  tl.tween(stamp, 1, { at: v.on(2, 'proposal'), dur: 0.45, ease: ease.pop });
  tl.tween(combo, 1, { at: v.on(2, 'not a standard'), dur: 0.5, ease: ease.enter });
  tl.tween(sw, 0, { at: v.end(2) + 0.1, dur: 0.5, ease: ease.move });

  // 3 ── focus is the whole action: no save, no submit, no purchase, no autopilot
  tl.tween(head, 1, { at: v.at(3), dur: 0.6, ease: ease.enter });
  tl.tween(stamp, 0, { at: v.at(3) + 1.3, dur: 0.5, ease: ease.move });
  tl.tween(combo, 0, { at: v.at(3) + 1.3, dur: 0.5, ease: ease.move });
  tl.tween(saveNo, 1, { at: v.on(3, 'click save'), dur: 0.5, ease: ease.enter });
  tl.tween(icons, 1, { at: v.on(3, 'submit'), dur: 0.5, ease: ease.enter });
  tl.tween(icons, 2, { at: v.on(3, 'purchase'), dur: 0.5, ease: ease.enter });
  tl.tween(icons, 3, { at: v.on(3, 'autonomous'), dur: 0.5, ease: ease.enter });
  const out3 = v.after(3, 'autonomous') + 1.6;
  tl.tween(head, 0, { at: out3, dur: 0.5, ease: ease.move });
  tl.tween(iconsOut, 1, { at: out3, dur: 0.5, ease: ease.move });
  tl.tween(saveNo, 0, { at: out3, dur: 0.5, ease: ease.move });

  // 4 ── an unsure guess on Save; the page changes and the guess goes stale; Tab just goes to the next field
  tl.set(halo, R.save, v.at(4) - 0.5);
  tl.tween(haloOp, 0.85, { at: v.on(4, 'unsure'), dur: 0.4, ease: ease.enter });
  tl.tween(unsure, 1, { at: v.on(4, 'unsure'), dur: 0.4, ease: ease.enter });
  tl.tween(saveDx, SAVE_SHIFT, { at: v.on(4, 'target') - 0.05, dur: 0.9, ease: ease.move });
  tl.tween(staleTag, 1, { at: v.on(4, 'changed'), dur: 0.4, ease: ease.move });
  tl.tween(unsure, 0, { at: v.on(4, 'changed'), dur: 0.4, ease: ease.move });
  const tOrd = v.on(4, 'ordinary');
  press(tl, keyPress, tOrd);
  tl.tween(kt.ordinary, 1, { at: tOrd, dur: 0.45, ease: ease.enter });
  tl.tween(ring, R.email, { at: tOrd + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ringTag, TAG.emailRing, { at: tOrd + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(fight, 1, { at: v.on(4, 'fight') - 0.05, dur: 0.6, ease: ease.enter });
  const out4 = v.end(4) + 0.1;
  tl.tween(fight, 0, { at: out4, dur: 0.45, ease: ease.move });
  tl.tween(kt.ordinary, 0, { at: out4, dur: 0.35, ease: ease.move });

  // 5 ── Escape dismisses; Shift-Tab steps back; in an editor Tab indents
  const tEsc = v.on(5, 'Escape');
  tl.tween(keyIdx, 1, { at: tEsc - 0.45, dur: 0.4, ease: ease.move });
  press(tl, keyPress, tEsc);
  tl.tween(kt.dismiss, 1, { at: tEsc + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(haloOp, 0, { at: tEsc + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(halo, grow(R.save, -14), { at: tEsc + 0.15, dur: 0.6, ease: ease.move });
  tl.tween(staleTag, 0, { at: tEsc + 0.15, dur: 0.5, ease: ease.move });
  const tRev = v.on(5, 'Reverse');
  tl.tween(kt.dismiss, 0, { at: tRev - 0.55, dur: 0.35, ease: ease.move });
  tl.tween(keyIdx, 2, { at: tRev - 0.45, dur: 0.4, ease: ease.move });
  press(tl, keyPress, tRev);
  tl.tween(kt.back, 1, { at: tRev + 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ring, R.name, { at: tRev + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ringTag, TAG.nameRing, { at: tRev + 0.1, dur: 0.8, ease: ease.move });
  const tApp = v.on(5, 'applications');
  tl.tween(kt.back, 0, { at: tApp - 0.8, dur: 0.35, ease: ease.move });
  tl.tween(keyIdx, 3, { at: tApp - 0.7, dur: 0.4, ease: ease.move });
  tl.tween(editor, 1, { at: tApp, dur: 0.8, ease: ease.move });
  tl.tween(ringOp, 0, { at: tApp, dur: 0.5, ease: ease.move });
  tl.set(saveDx, 0, tApp + 0.9);
  const tUse = v.on(5, 'use');
  press(tl, keyPress, tUse);
  tl.tween(indent, 1, { at: tUse + 0.05, dur: 0.5, ease: ease.move });
  tl.tween(indentTag, 1, { at: tUse + 0.15, dur: 0.45, ease: ease.enter });

  // 6 ── the form comes back; opt-in, declared sites only; a new key behaviour needs a way out people are told about
  const back6 = tUse + 2.2;
  tl.tween(editor, 0, { at: back6, dur: 0.8, ease: ease.move });
  tl.tween(indentTag, 0, { at: back6, dur: 0.4, ease: ease.move });
  tl.set(indent, 0, back6 + 0.9);
  tl.set(ring, R.menu, back6);
  tl.set(ringTag, TAG.menu, back6);
  tl.tween(ringOp, 1, { at: back6 + 0.6, dur: 0.5, ease: ease.enter });
  tl.tween(sitesHead, 1, { at: v.on(6, 'opt-in'), dur: 0.5, ease: ease.enter });
  tl.tween(sites, 1, { at: v.on(6, 'declared'), dur: 1.2, ease: ease.linear });
  const tComp = v.on(6, 'Compatibility');
  tl.tween(keyIdx, 4, { at: tComp - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(kt.leave, 1, { at: tComp + 0.1, dur: 0.5, ease: ease.enter });
  const out6 = v.end(6) + 0.1;
  tl.tween(sitesHead, 0, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(sites, 2, { at: out6, dur: 0.5, ease: ease.move });
  tl.tween(kt.leave, 0, { at: out6, dur: 0.4, ease: ease.move });
  tl.tween(keyIdx, 5, { at: out6 + 0.3, dur: 0.4, ease: ease.move });

  // 7 ── the browser offers (a halo on Display name); the person chooses (Tab, and the ring goes there)
  tl.tween(offers, 1, { at: v.on(7, 'browser'), dur: 0.6, ease: ease.enter });
  tl.set(halo, R.name, v.at(7));
  tl.tween(haloOp, 1, { at: v.on(7, 'offers'), dur: 0.6, ease: ease.enter });
  tl.tween(haloTag, 1, { at: v.on(7, 'offers') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(person, 1, { at: v.on(7, 'person'), dur: 0.5, ease: ease.enter });
  tl.tween(chooses, 1, { at: v.on(7, 'person'), dur: 0.6, ease: ease.enter });
  const tCh = v.on(7, 'chooses');
  press(tl, keyPress, tCh);
  tl.tween(personLit, 1, { at: tCh, dur: 0.4, ease: ease.enter });
  tl.tween(keyGlow, 1, { at: tCh, dur: 0.4, ease: ease.enter });
  tl.tween(ring, R.name, { at: tCh + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(ringTag, TAG.nameRing, { at: tCh + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(haloTag, 0, { at: tCh + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(halo, grow(R.name, -6), { at: tCh + 0.5, dur: 0.7, ease: ease.move });
  tl.tween(haloOp, 0, { at: tCh + 0.5, dur: 0.7, ease: ease.move });

  return {
    tl, flow, form, fields, editor, indent, saveDx, ring, ringOp, ringTag, halo, haloOp, haloTag, unsure, staleTag, thread,
    legend, person, personLit, key, keyPress, keyIdx, keyGlow, badge, model, pattern, sw, swOn, stamp, combo, head, saveNo,
    icons, iconsOut, kt, fight, indentTag, sites, sitesHead, offers, chooses,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// pieces of the right column
// ---------------------------------------------------------------------------------------------------------------
function Icon({ kind, x, y, p }: { kind: number; x: number; y: number; p: number }) {
  if (p <= 0) return null;
  const s = 80;
  const c = '#cbd5e1';
  const words = ['submit', 'purchase', 'autonomous'];
  return (
    <g opacity={clamp(p * 1.6)} transform={`translate(0 ${(1 - p) * 18})`}>
      <rect x={x - s / 2} y={y - s / 2} width={s} height={s} rx={18} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
      {kind === 0 && (
        <g fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${x - 20} ${y + 2} L${x + 20} ${y - 16} L${x + 6} ${y + 20} L${x - 2} ${y + 6} Z`} />
          <path d={`M${x - 2} ${y + 6} L${x + 20} ${y - 16}`} />
        </g>
      )}
      {kind === 1 && (
        <g fill="none" stroke={c} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
          <path d={`M${x - 24} ${y - 18} h8 l8 26 h24 l6 -18 h-34`} />
          <circle cx={x - 4} cy={y + 18} r={3.5} fill={c} />
          <circle cx={x + 16} cy={y + 18} r={3.5} fill={c} />
        </g>
      )}
      {kind === 2 && (
        <g fill="none" stroke={c} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
          <rect x={x - 20} y={y - 12} width={40} height={30} rx={8} />
          <line x1={x} y1={y - 12} x2={x} y2={y - 22} />
          <circle cx={x} cy={y - 24} r={3} fill={c} />
          <circle cx={x - 8} cy={y + 2} r={3.5} fill={c} />
          <circle cx={x + 8} cy={y + 2} r={3.5} fill={c} />
        </g>
      )}
      <Strike x={x} y={y} s={s * 0.95} p={clamp(p * 2 - 0.6)} />
      <Txt x={x} y={y + 74} size={24} anchor="middle" color={DIM}>
        {words[kind]}
      </Txt>
    </g>
  );
}

const SITES = [
  { name: 'this form', on: true },
  { name: 'help desk', on: true },
  { name: 'mail', on: false },
  { name: 'editor', on: false },
];

export function Render({ s }: { s: SceneState }) {
  const sc = scene;
  const flow = s.get(sc.flow);
  const form = s.get(sc.form);
  const editor = s.get(sc.editor);
  const ring = s.get(sc.ring);
  const ringOp = s.get(sc.ringOp);
  const rt = s.get(sc.ringTag);
  const halo = s.get(sc.halo);
  const unsure = s.get(sc.unsure);
  // an unsure guess flickers softly and stays dim
  const haloOp = s.get(sc.haloOp) * (1 - unsure * (0.35 + 0.25 * Math.sin(flow * 9) * Math.sin(flow * 3.1)));
  const saveDx = s.get(sc.saveDx);
  const keyIdx = s.get(sc.keyIdx);
  const frac = keyIdx - Math.floor(keyIdx);
  const squish = Math.max(0.06, Math.abs(Math.cos(Math.PI * frac)));
  const keyLabel = KEY_LABELS[Math.round(keyIdx)] ?? 'Tab';
  const thread = s.get(sc.thread);
  const legend = s.get(sc.legend);
  const sites = s.get(sc.sites);
  const icons = s.get(sc.icons);
  const iconsOut = 1 - s.get(sc.iconsOut);
  const stale = s.get(sc.staleTag);
  const shiftP = saveDx / SAVE_SHIFT;
  const indent = s.get(sc.indent);
  const hTag = s.get(sc.haloTag);

  return (
    <g>
      <FormDefs id={ID} />
      <FormCard id={ID} x={FX} y={FY} opacity={form} fields={1 - editor} menuOpacity={1 - editor} saveDx={saveDx} sheen={flow / 14}>
        {/* the editor the page turns into */}
        {editor > 0.01 && (
          <g opacity={editor}>
            <Txt x={30} y={44} size={24} color={DIM}>
              a text editor
            </Txt>
            {[
              { t: 'Trip plan', y: 124, w: 700 },
              { t: '• pack bags', y: 180, w: 500 },
              { t: '• tickets', y: 236, w: 500 },
              { t: '• print them', y: 292, w: 500, ind: true },
              { t: '• passport', y: 348, w: 500 },
            ].map((l) => (
              <Txt key={l.t} x={34 + (l.ind ? indent * 56 : 0)} y={l.y} size={28} font={MONO} color={l.ind ? INK : '#cbd5e1'} weight={l.w}>
                {l.t}
              </Txt>
            ))}
            <rect x={28 + indent * 56} y={266} width={3.5} height={34} fill={TEALK} />
          </g>
        )}
      </FormCard>
      {/* Tab indents here */}
      <Txt x={FX + 330} y={FY + 292} size={26} color={TEALK} weight={600} opacity={s.get(sc.indentTag)}>
        ← Tab indents here
      </Txt>

      {/* the violet thread from the model to the name field */}
      {thread > 0 && thread < 2 && (
        <path
          d={`M${MODEL.x - 50} ${MODEL.y - 18} Q ${790} ${150} ${R.name.x + R.name.w + 16} ${R.name.y + 26}`}
          fill="none"
          stroke={VIOLET}
          strokeWidth={4}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={thread <= 1 ? 1 - thread : -(thread - 1)}
          opacity={thread <= 1 ? 1 : 2 - thread}
        />
      )}

      <Halo r={halo} opacity={haloOp} flow={flow} />
      <FocusRing r={ring} opacity={ringOp * form} />

      {/* tags on the page */}
      <g opacity={ringOp * form}>
        <Swatch x={rt.x} y={rt.y - 8} kind="solid" color={RING} p={1} />
        <Txt x={rt.x + 52} y={rt.y} size={24} color={RING} weight={600}>
          keyboard focus
        </Txt>
      </g>
      <g opacity={hTag}>
        <Swatch x={TAG.nameHalo.x} y={TAG.nameHalo.y - 8} kind="dashed" color={VIOLET} p={1} />
        <Txt x={TAG.nameHalo.x + 52} y={TAG.nameHalo.y} size={24} color={VIOLET} weight={600}>
          suggestion
        </Txt>
      </g>
      {/* dashed = suggestion, solid = keyboard focus: the two marks grow brighter side by side */}
      {legend > 0 && (
        <g opacity={legend * (1 - clamp((s.t - voice.end(1) - 0.2) / 0.5))}>
          <rect x={TAG.nameHalo.x - 6} y={TAG.nameHalo.y - 30} width={190} height={42} rx={10} fill="none" stroke={VIOLET} strokeOpacity={0.5 * legend} />
          <rect x={rt.x - 6} y={rt.y - 30} width={240} height={42} rx={10} fill="none" stroke={RING} strokeOpacity={0.5 * legend} />
        </g>
      )}
      {/* the unsure guess, then the stale one */}
      {(unsure > 0.01 || stale > 0.01) && (
        <g>
          <Txt x={R.save.x + R.save.w + 30} y={R.save.y + 38} size={26} color={VIOLET} weight={600} opacity={s.get(sc.haloOp) > 0.05 ? clamp(unsure * 1.5) * (1 - shiftP) : 0}>
            unsure ?
          </Txt>
          <Txt x={R.save.x + R.save.w / 2} y={R.save.y + 38} size={26} color={VIOLET} weight={600} anchor="middle" opacity={stale}>
            stale
          </Txt>
        </g>
      )}
      {/* Save is not clicked */}
      {s.get(sc.saveNo) > 0 && (
        <g opacity={s.get(sc.saveNo)}>
          <circle cx={R.save.x + R.save.w} cy={R.save.y} r={17} fill="#3f0d1a" stroke={ROSE} strokeWidth={3} />
          <path d={`M${R.save.x + R.save.w - 7} ${R.save.y - 7} l14 14 M${R.save.x + R.save.w + 7} ${R.save.y - 7} l-14 14`} stroke={ROSE} strokeWidth={3.5} strokeLinecap="round" />
          <Txt x={R.save.x + R.save.w + 30} y={R.save.y + 38} size={26} color={ROSE} weight={600}>
            not clicked
          </Txt>
        </g>
      )}

      {/* ── right column ── */}
      {/* a page you know */}
      {s.get(sc.badge) > 0 && (
        <g opacity={s.get(sc.badge)}>
          <rect x={COL - 160} y={88} width={320} height={56} rx={28} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={COL - 124} cy={116} r={14} fill="none" stroke={TEALK} strokeWidth={3} />
          <path d={`M${COL - 124} ${107} v9 l6 5`} fill="none" stroke={TEALK} strokeWidth={3} strokeLinecap="round" />
          <Txt x={COL - 98} y={125} size={26} color={INK}>
            a page you know
          </Txt>
        </g>
      )}
      <ModelOrb id={ID} x={MODEL.x} y={MODEL.y} r={50} opacity={s.get(sc.model)} pattern={s.get(sc.pattern)} twinkle={flow} lit={s.get(sc.pattern)} />
      <Txt x={MODEL.x + 72} y={MODEL.y + 10} size={30} color={VIOLET} weight={600} opacity={s.get(sc.model)}>
        local model
      </Txt>

      {/* opted in */}
      {s.get(sc.sw) > 0 && (
        <g opacity={s.get(sc.sw)}>
          <Txt x={COL - 150} y={126} size={28} color={INK}>
            opted in
          </Txt>
          <Toggle x={COL + 10} y={116} on={s.get(sc.swOn)} w={84} />
          <Txt x={COL + 112} y={126} size={28} color={TEALK} weight={700} opacity={s.get(sc.swOn)}>
            on
          </Txt>
        </g>
      )}
      {/* standard combobox: Enter accepts */}
      {s.get(sc.combo) > 0 && (
        <g opacity={s.get(sc.combo)}>
          <Keycap x={COL - 130} y={232} w={110} h={70} label="Enter" size={24} />
          <Txt x={COL - 56} y={226} size={24} color={DIM}>
            standard combobox:
          </Txt>
          <Txt x={COL - 56} y={258} size={26} color={INK} weight={600}>
            Enter accepts
          </Txt>
        </g>
      )}
      {/* focus is the whole action */}
      <Txt x={COL} y={112} size={36} anchor="middle" weight={700} opacity={s.get(sc.head)}>
        Focus is
      </Txt>
      <Txt x={COL} y={156} size={36} anchor="middle" weight={700} opacity={s.get(sc.head)}>
        the whole action
      </Txt>
      {iconsOut > 0 && [0, 1, 2].map((i) => <Icon key={i} kind={i} x={COL - 138 + i * 138} y={232} p={clamp(icons - i) * iconsOut} />)}

      {/* no fight with the keyboard */}
      {s.get(sc.fight) > 0 && (
        <g opacity={s.get(sc.fight)}>
          <rect x={COL - 150} y={202} width={70} height={52} rx={12} fill="none" stroke={VIOLET} strokeWidth={3} strokeDasharray="9 6" />
          <path d={`M${COL - 80} 228 C ${COL - 30} 210, ${COL + 30} 246, ${COL + 86} 228`} fill="none" stroke="#cbd5e1" strokeWidth={4} />
          <PersonIcon x={COL + 120} y={228} r={30} />
          <Strike x={COL} y={228} s={86} />
          <Txt x={COL} y={312} size={28} anchor="middle" weight={600}>
            no fight with the keyboard
          </Txt>
        </g>
      )}

      {/* declared sites only */}
      <Txt x={COL} y={104} size={28} anchor="middle" weight={700} opacity={s.get(sc.sitesHead)}>
        opt-in · declared sites only
      </Txt>
      {sites > 0 &&
        SITES.map((site, i) => {
          const p = sites <= 1 ? stag(sites, i, 4, 1) : 2 - sites;
          if (p <= 0) return null;
          const y = 158 + i * 48;
          const c = site.on ? INK : '#64748b';
          return (
            <g key={site.name} opacity={p}>
              {site.on ? (
                <path d={`M${COL - 176} ${y - 8} l8 9 l16 -18`} fill="none" stroke={GREEN} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <line x1={COL - 176} y1={y - 8} x2={COL - 152} y2={y - 8} stroke="#64748b" strokeWidth={4} strokeLinecap="round" />
              )}
              <Txt x={COL - 136} y={y} size={28} color={c}>
                {site.name}
              </Txt>
              <Toggle x={COL + 110} y={y - 9} on={site.on ? clamp(p * 1.5 - 0.3) : 0} w={64} />
            </g>
          );
        })}
      <Txt x={COL + 175} y={338} size={20} anchor="end" color={DIM} opacity={sites <= 1 ? clamp(sites * 2) : 2 - sites}>
        made-up sites
      </Txt>

      {/* the browser offers / the person chooses */}
      {s.get(sc.offers) > 0 && (
        <g opacity={s.get(sc.offers)}>
          <Swatch x={COL - 170} y={130} kind="dashed" color={VIOLET} />
          <Txt x={COL - 116} y={142} size={34} color={VIOLET} weight={700}>
            the browser offers
          </Txt>
        </g>
      )}
      {s.get(sc.chooses) > 0 && (
        <g opacity={s.get(sc.chooses)}>
          <Swatch x={COL - 170} y={222} kind="solid" color={GREEN} />
          <Txt x={COL - 116} y={234} size={34} color={GREEN} weight={700}>
            the person chooses
          </Txt>
        </g>
      )}

      {/* the key and the person */}
      <Keycap
        x={KEY.x}
        y={KEY.y}
        w={160}
        h={120}
        label={keyLabel}
        press={s.get(sc.keyPress)}
        opacity={s.get(sc.key)}
        squish={squish}
        glow={Math.max(s.get(sc.keyGlow), s.get(sc.keyPress) * 0.8)}
        glowColor={s.get(sc.keyGlow) > 0 ? GREEN : TEALK}
        size={keyLabel.length > 3 ? 34 : 44}
      />
      {/* stamp: our proposal, not a standard */}
      {s.get(sc.stamp) > 0 && (
        <g opacity={clamp(s.get(sc.stamp))} transform={`rotate(-4 ${KEY.x} ${KEY.y + 70}) translate(${KEY.x} ${KEY.y + 70}) scale(${0.85 + 0.15 * s.get(sc.stamp)}) translate(${-KEY.x} ${-KEY.y - 70})`}>
          <rect x={KEY.x - 120} y={KEY.y + 22} width={330} height={92} rx={12} fill="#1c1407" fillOpacity={0.92} stroke={AMBER} strokeWidth={3} />
          <Txt x={KEY.x + 45} y={KEY.y + 58} size={26} anchor="middle" color={AMBER} weight={700}>
            our proposal,
          </Txt>
          <Txt x={KEY.x + 45} y={KEY.y + 98} size={26} anchor="middle" color={AMBER} weight={700}>
            not a standard
          </Txt>
        </g>
      )}
      <PersonIcon x={1125} y={385} r={36} opacity={s.get(sc.person)} lit={s.get(sc.personLit)} />
      <Txt x={1125} y={456} size={24} anchor="middle" color={GREEN} opacity={s.get(sc.person) * (1 - s.get(sc.chooses))}>
        person
      </Txt>
      {/* what the key does now */}
      <Txt x={KTAG} y={404} size={30} color={INK} weight={600} opacity={s.get(sc.kt.ordinary)}>
        ordinary Tab
      </Txt>
      <Txt x={KTAG} y={404} size={30} color={INK} weight={600} opacity={s.get(sc.kt.dismiss)}>
        dismiss
      </Txt>
      <Txt x={KTAG} y={404} size={30} color={INK} weight={600} opacity={s.get(sc.kt.back)}>
        back
      </Txt>
      <Txt x={KTAG} y={390} size={28} color={INK} weight={600} opacity={s.get(sc.kt.leave)}>
        tell people
      </Txt>
      <Txt x={KTAG} y={424} size={28} color={INK} weight={600} opacity={s.get(sc.kt.leave)}>
        how to leave
      </Txt>
    </g>
  );
}
export const vizScene = () => scene;
