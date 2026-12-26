// The Budget App, chapter 3: the four budget meters from chapter 2, and beside them the month's raw log lines. A
// map step colours and filters them (the December line falls away), a reduce step adds 25 and 100 into 125, the
// totals pour into the meters, shopping crosses its line, a bell rides a queue to a phone, and the totals land in
// the monthly_spending table.
import type { ReactElement } from 'react';
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  BLUE,
  BLUE_HI,
  Bell,
  BudgetLine,
  CATS,
  CAT_COLOR,
  CAT_HI,
  Defs,
  DIM,
  FunnelIcon,
  GOLD_HI,
  Glow,
  INCOME,
  INK,
  JobCard,
  Key,
  Label,
  METER_BOT,
  METER_TOP,
  METER_W,
  METER_X,
  MONO,
  Meter,
  Phone,
  RED,
  RED_HI,
  TEMPLATE,
  clamp,
  hash,
  lerp,
  meterY,
  smooth,
  stag,
} from './cast';
import type { Cat } from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'sds-mint-3';

// ---------------------------------------------------------------------------------------------------------------
// The month's log lines (the book's own example) and what the mapper makes of them.
// ---------------------------------------------------------------------------------------------------------------
const LOGS: { date: string; seller: string; amount: number; cat: Cat; jan: boolean }[] = [
  { date: '2016-01-08', seller: 'Target', amount: 25, cat: 'shopping', jan: true },
  { date: '2016-01-16', seller: 'Target', amount: 100, cat: 'shopping', jan: true },
  { date: '2016-01-21', seller: 'Exxon', amount: 50, cat: 'gas', jan: true },
  { date: '2015-12-30', seller: 'Grocer', amount: 40, cat: 'food', jan: false },
];
const COL_X = 76;
const COL_W = 412;
const rowY = (i: number) => 222 + i * 62;
const SHOP_TOTAL = 125;
const GAS_TOTAL = 50;
// food carries the change the user saved in chapter 2 ($150); the others are the template at the $600 example
const LIMIT: Record<Cat, number> = { housing: INCOME * TEMPLATE.housing, food: 150, gas: INCOME * TEMPLATE.gas, shopping: INCOME * TEMPLATE.shopping };

const TABLE = { x0: 292, x1: 622, y0: 150, hh: 46, rh: 44 };
const PHONE5 = { x: 150, y: 330, w: 200, h: 300 };
const PHONE6 = { x: 130, y: 235, w: 124, h: 210 };
const BOX = { x: 420, y: 130, w: 300, h: 64 };
const LANE_Y = 262;
const LANE_X1 = BOX.x + BOX.w / 2 + 34; // where the envelope waits, just right of the box
const ICON_Y = 420;
const ICONS = [
  { word: 'link', x: 110, say: 'link' },
  { word: 'queue', x: 225, say: 'queue' },
  { word: 'name', x: 340, say: 'name' },
  { word: 'sum', x: 455, say: 'sum' },
  { word: 'speak up', x: 570, say: 'speak' },
];
const BELL = { x: 1172, y: 116 };

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const life = tl.channel('life', 0);
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // line 0
  const clock = tl.channel('clock', 0); // one full turn
  tl.tween(clock, 1, { at: voice.on(0, 'Once') - 0.05, dur: 1.6, ease: ease.move });
  const clockO = tl.channel('clockO', 1);
  tl.tween(clockO, 0, { at: voice.on(0, 'how much') - 0.3, dur: 0.5, ease: ease.enter });
  const drum = tl.channel('drum', 0);
  tl.tween(drum, 1, { at: voice.on(0, 'raw') - 0.3, dur: 0.5, ease: ease.pop });
  tl.tween(drum, 0, { at: voice.after(0, 'back') + 0.6, dur: 0.6, ease: ease.enter });
  const logsOut = tl.channel('logsOut', 0);
  tl.tween(logsOut, 1, { at: voice.on(0, 'raw') - 0.05, dur: 1.4, ease: ease.move });
  const readBack = tl.channel('readBack', 0);
  tl.tween(readBack, 1, { at: voice.on(0, 'read') - 0.05, dur: 0.8, ease: ease.move });
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(0, 'how much') - 0.05, dur: 0.6, ease: ease.pop });
  tl.tween(ask, 0, { at: voice.end(0) + 0.15, dur: 0.5, ease: ease.enter });

  // line 1: map
  const walk = tl.channel('walk', 0);
  tl.tween(walk, 1, { at: voice.on(1, 'walks') - 0.05, dur: 2.2, ease: ease.linear });
  const mapLab = tl.channel('mapLab', 0);
  tl.tween(mapLab, 1, { at: voice.on(1, 'mapper') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(mapLab, 0, { at: voice.end(2) + 0.1, dur: 0.5, ease: ease.enter });
  const named = tl.channel('named', 0);
  tl.tween(named, 1, { at: voice.on(1, 'names') - 0.05, dur: 1.4, ease: ease.linear });
  const cal = tl.channel('cal', 0);
  tl.tween(cal, 1, { at: voice.on(1, 'keeps') - 0.05, dur: 0.5, ease: ease.pop });
  const keep = tl.channel('keep', 0);
  tl.tween(keep, 1, { at: voice.on(1, 'current') - 0.05, dur: 0.7, ease: ease.enter });
  const emit = tl.channel('emit', 0);
  tl.tween(emit, 1, { at: voice.on(1, 'emits') - 0.05, dur: 1.1, ease: ease.linear });
  const partWords = ['user', 'month#2', 'category', 'amount'];
  const parts = partWords.map((w, i) => {
    const c = tl.channel(`part${i}`, 0);
    tl.tween(c, 1, { at: voice.on(1, w) - 0.05, dur: 0.25, ease: ease.enter });
    tl.tween(c, 0, { at: voice.on(1, w) + 0.6, dur: 0.6, ease: ease.enter });
    return c;
  });

  // line 2: December falls
  const dec = tl.channel('dec', 0);
  tl.tween(dec, 1, { at: voice.on(2, 'December') - 0.05, dur: 0.5, ease: ease.enter });
  const drop = tl.channel('drop', 0);
  tl.tween(drop, 1, { at: voice.on(2, 'survive') - 0.1, dur: 1.2, ease: ease.linear });
  const calPulse = tl.channel('calPulse', 0);
  tl.tween(calPulse, 1, { at: voice.on(2, 'Last month') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(calPulse, 0, { at: voice.on(2, 'Last month') + 0.5, dur: 0.8, ease: ease.enter });
  const now = tl.channel('now', 0);
  tl.tween(now, 1, { at: voice.on(2, 'now') - 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(now, 0, { at: voice.end(2) + 0.3, dur: 0.8, ease: ease.enter });

  // line 3: reduce
  const sameKey = tl.channel('sameKey', 0);
  tl.tween(sameKey, 1, { at: voice.on(3, 'adds') - 0.05, dur: 0.6, ease: ease.move });
  const amounts = tl.channel('amounts', 0);
  tl.tween(amounts, 1, { at: voice.on(3, 'Twenty') - 0.05, dur: 0.4, ease: ease.enter });
  const merge = tl.channel('merge', 0);
  tl.tween(merge, 1, { at: voice.on(3, 'become') - 0.05, dur: 0.9, ease: ease.move });
  const eq = tl.channel('eq', 0);
  tl.tween(eq, 1, { at: voice.on(3, 'become') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(eq, 0, { at: voice.end(4) + 0.1, dur: 0.5, ease: ease.enter });
  const gasUp = tl.channel('gasUp', 0);
  tl.tween(gasUp, 1, { at: voice.on(3, 'Fifty') - 0.05, dur: 0.8, ease: ease.move });
  const keyLab = tl.channel('keyLab', 0);
  tl.tween(keyLab, 1, { at: voice.on(3, 'same key') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(keyLab, 0, { at: voice.end(3) + 0.1, dur: 0.5, ease: ease.enter });
  const fly = tl.channel('fly', 0);
  tl.tween(fly, 1, { at: voice.on(3, 'pour') - 0.15, dur: 0.9, ease: ease.move });
  const shopFill = tl.channel('shopFill', 0);
  // poured steadily: it passes the $120 line as the voice says "past that line"
  const pourAt = voice.on(3, 'pour') + 0.7;
  const crossAt = voice.on(4, 'past') - 0.15;
  const pourEnd = pourAt + ((crossAt - pourAt) * SHOP_TOTAL) / LIMIT.shopping;
  tl.tween(shopFill, SHOP_TOTAL, { at: pourAt, dur: pourEnd - pourAt, ease: ease.linear });
  const gasFill = tl.channel('gasFill', 0);
  tl.tween(gasFill, GAS_TOTAL, { at: pourAt, dur: 1.3, ease: ease.move });

  // line 4: the verdict
  const dim = tl.channel('dim', 0);
  tl.tween(dim, 1, { at: voice.at(4), dur: 0.7, ease: ease.enter });
  const restore = tl.channel('restore', 0);
  tl.tween(restore, 1, { at: voice.at(7), dur: 0.8, ease: ease.enter });
  const incPulse = tl.channel('incPulse', 0);
  tl.tween(incPulse, 1, { at: voice.on(4, 'income') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(incPulse, 0, { at: voice.on(4, 'dollars') + 0.3, dur: 0.6, ease: ease.enter });
  const shopLine = tl.channel('shopLine', 0);
  tl.tween(shopLine, 1, { at: voice.on(4, 'hundred#2') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(shopLine, 0, { at: voice.after(4, 'twenty') + 0.4, dur: 0.6, ease: ease.enter });
  const gasCalm = tl.channel('gasCalm', 0);
  tl.tween(gasCalm, 1, { at: voice.on(4, 'Gas') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(gasCalm, 0, { at: voice.after(4, 'sixty') + 0.4, dur: 0.6, ease: ease.enter });
  const bell = tl.channel('bell', 0);
  tl.tween(bell, 1, { at: voice.on(4, 'interrupt') - 0.05, dur: 0.5, ease: ease.pop });
  const ringAmp = tl.channel('ringAmp', 0);
  tl.tween(ringAmp, 1, { at: voice.on(4, 'interrupt') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(ringAmp, 0.15, { at: voice.end(4) + 0.4, dur: 1.0, ease: ease.enter });

  // line 5: the notification
  const box = tl.channel('box', 0);
  tl.tween(box, 1, { at: voice.on(5, 'calls') - 0.1, dur: 0.5, ease: ease.pop });
  const packet = tl.channel('packet', 0); // 0 at meter, 1 at service, 2 down the queue, 3 at the phone
  tl.tween(packet, 1, { at: voice.on(5, 'calls') - 0.05, dur: 1.2, ease: ease.move });
  tl.tween(packet, 2, { at: voice.on(5, 'rides') - 0.05, dur: 2.4, ease: ease.linear });
  tl.tween(packet, 3, { at: voice.on(5, 'reaches') - 0.1, dur: 0.5, ease: ease.move });
  const lane = tl.channel('lane', 0);
  tl.tween(lane, 1, { at: voice.on(5, 'rides') - 0.1, dur: 0.6, ease: ease.draw });
  const phone = tl.channel('phone', 0);
  tl.tween(phone, 1, { at: voice.on(5, 'rides') + 0.2, dur: 0.6, ease: ease.enter });
  const lit = tl.channel('lit', 0);
  tl.tween(lit, 1, { at: voice.on(5, 'reaches') + 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(lit, 0.3, { at: voice.end(5) + 0.2, dur: 0.6, ease: ease.enter });
  const msg = tl.channel('msg', 0);
  tl.tween(msg, 1, { at: voice.on(5, 'you are') - 0.1, dur: 0.6, ease: ease.enter });
  const notifO = tl.channel('notifO', 1);
  tl.tween(notifO, 0, { at: voice.end(5) + 0.1, dur: 0.6, ease: ease.enter });

  // line 6: the monthly_spending table
  const table = tl.channel('table', 0);
  tl.tween(table, 1, { at: voice.on(6, 'land') - 0.2, dur: 0.6, ease: ease.move });
  const rowsIn = tl.channel('rowsIn', 0);
  tl.tween(rowsIn, 1, { at: voice.on(6, 'monthly') - 0.05, dur: 1.2, ease: ease.move });
  const phone6 = tl.channel('phone6', 0); // the phone shrinks to its place beside the table
  tl.tween(phone6, 1, { at: voice.at(6), dur: 1.0, ease: ease.move });
  const opens = tl.channel('opens', 0);
  tl.tween(opens, 1, { at: voice.on(6, 'opens') - 0.05, dur: 0.4, ease: ease.enter });
  const read1 = tl.channel('read1', 0);
  tl.tween(read1, 1, { at: voice.on(6, 'one small') - 0.05, dur: 0.6, ease: ease.draw });
  const perCat = tl.channel('perCat', 0);
  tl.tween(perCat, 1, { at: voice.on(6, 'row per') - 0.05, dur: 0.5, ease: ease.enter });
  const towerT = tl.channel('towerT', 0);
  tl.tween(towerT, 1, { at: voice.on(6, 'not') - 0.1, dur: 0.6, ease: ease.enter });
  const phoneO = tl.channel('phoneO', 1);
  tl.tween(phoneO, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });
  const towerFade = tl.channel('towerFade', 1);
  tl.tween(towerFade, 0, { at: voice.end(6) + 0.1, dur: 0.5, ease: ease.enter });

  // line 7: the loop
  const icons = ICONS.map((ic, i) => {
    const c = tl.channel(`icon${i}`, 0);
    tl.tween(c, 1, { at: voice.on(7, ic.say) - 0.05, dur: 0.5, ease: ease.pop });
    return c;
  });
  const ring2 = tl.channel('ring2', 0);
  tl.tween(ring2, 1, { at: voice.on(7, 'speak') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(ring2, 0, { at: voice.after(7, 'crossed') + 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl, life, clock, clockO, drum, logsOut, readBack, ask, walk, mapLab, named, cal, keep, emit, parts, dec, drop, calPulse,
    now, sameKey, amounts, merge, eq, gasUp, keyLab, fly, shopFill, gasFill, dim, incPulse, shopLine, gasCalm, bell,
    ringAmp, box, packet, lane, phone, lit, msg, notifO, table, rowsIn, phone6, opens, read1, towerT, phoneO,
    towerFade, icons, ring2, restore, perCat,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const life = s.get(scene.life);
  const clock = s.get(scene.clock);
  const clockO = s.get(scene.clockO);
  const drum = s.get(scene.drum);
  const logsOut = s.get(scene.logsOut);
  const readBack = s.get(scene.readBack);
  const ask = s.get(scene.ask);
  const walk = s.get(scene.walk);
  const mapLab = s.get(scene.mapLab);
  const named = s.get(scene.named);
  const cal = s.get(scene.cal);
  const keep = s.get(scene.keep);
  const emit = s.get(scene.emit);
  const parts = scene.parts.map((c) => s.get(c));
  const dec = s.get(scene.dec);
  const drop = s.get(scene.drop);
  const calPulse = s.get(scene.calPulse);
  const now = s.get(scene.now);
  const sameKey = s.get(scene.sameKey);
  const amounts = s.get(scene.amounts);
  const merge = s.get(scene.merge);
  const eq = s.get(scene.eq);
  const gasUp = s.get(scene.gasUp);
  const keyLab = s.get(scene.keyLab);
  const fly = s.get(scene.fly);
  const shopFill = s.get(scene.shopFill);
  const gasFill = s.get(scene.gasFill);
  const dim = s.get(scene.dim);
  const restore = s.get(scene.restore);
  const incPulse = s.get(scene.incPulse);
  const shopLine = s.get(scene.shopLine);
  const gasCalm = s.get(scene.gasCalm);
  const bell = s.get(scene.bell);
  const ringAmp = s.get(scene.ringAmp);
  const box = s.get(scene.box);
  const packet = s.get(scene.packet);
  const lane = s.get(scene.lane);
  const phone = s.get(scene.phone);
  const lit = s.get(scene.lit);
  const msg = s.get(scene.msg);
  const notifO = s.get(scene.notifO);
  const table = s.get(scene.table);
  const rowsIn = s.get(scene.rowsIn);
  const phone6 = s.get(scene.phone6);
  const opens = s.get(scene.opens);
  const read1 = s.get(scene.read1);
  const towerT = s.get(scene.towerT);
  const phoneO = s.get(scene.phoneO);
  const towerFade = s.get(scene.towerFade);
  const icons = scene.icons.map((c) => s.get(c));
  const ring2 = s.get(scene.ring2);
  const perCat = s.get(scene.perCat);

  const els: ReactElement[] = [];
  const over: ReactElement[] = [];

  // ------------------------------------------------------------------------------------------------------------
  // the meters
  // ------------------------------------------------------------------------------------------------------------
  const crossed = shopFill >= LIMIT.shopping;
  CATS.forEach((c) => {
    const x = METER_X[c];
    const d = c === 'housing' || c === 'food' ? dim * 0.8 * (1 - restore) : 0;
    const dLab = c === 'housing' || c === 'food' ? dim : 0;
    const fill = c === 'shopping' ? shopFill : c === 'gas' ? gasFill : 0;
    const lv = meterY(fill);
    const lineY = meterY(LIMIT[c]);
    const glowName = `glow-${c}`;
    const pulse = c === 'shopping' ? shopLine : c === 'gas' ? gasCalm : 0;
    els.push(
      <g key={`m-${c}`}>
        {c === 'shopping' && crossed && <Glow id={ID} name="glowRed" x={x} y={lineY} r={130} opacity={0.6 + 0.2 * Math.sin(life * 4)} />}
        {pulse > 0.01 && <Glow id={ID} name={glowName} x={x} y={lineY} r={120} opacity={pulse} />}
        <Meter id={ID} cat={c} x={x} top={METER_TOP} bottom={METER_BOT} w={METER_W} level={lv + (fill > 0 ? Math.sin(life * 3 + x) * 1.5 : 0)} dim={d} over={c === 'shopping' ? lineY : undefined} />
        <BudgetLine x={x} w={METER_W} y={lineY} color={c === 'shopping' && crossed ? RED_HI : CAT_HI[c]} opacity={1 - d * 0.6} width={4 + pulse * 2} />
        <Label x={x} y={METER_TOP - 24} size={28} color={CAT_HI[c]} opacity={1 - d * 0.5}>
          {c}
        </Label>
      </g>,
    );
    // the budget's value sits over the pour stream, not under it
    over.push(
      <Label key={`v-${c}`} x={x} y={lineY + 24} size={26} color={INK} opacity={1 - clamp(dLab)}>
        {`$${LIMIT[c]}`}
      </Label>,
    );
    if (c === 'food') {
      // the change saved in chapter 2
      over.push(
        <g key="saved" transform={`translate(${x + 40} ${lineY - 38}) rotate(-10)`} opacity={(1 - clamp(dLab)) * (1 - ask)}>
          <rect x={-52} y={-22} width={104} height={44} rx={8} fill="#2b2209" stroke={GOLD_HI} strokeWidth={3} />
          <text x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontSize={26} fontWeight={800} fill={GOLD_HI}>
            saved
          </text>
        </g>,
      );
    }
    // the question, one per meter
    if (ask > 0.001) {
      els.push(
        <Label key={`q-${c}`} x={x} y={330} size={64} color={CAT_HI[c]} weight={800} opacity={ask}>
          ?
        </Label>,
      );
    }
  });
  // readings inside the two meters that have something in them
  if (gasFill > 0.5) {
    const y = meterY(gasFill);
    els.push(
      <g key="gasRead" opacity={clamp((gasFill - 40) / 10)}>
        <Label x={METER_X.gas} y={y - 84} size={38} color={INK} weight={800}>
          <tspan>50</tspan>
          <tspan fontSize={24} fill={CAT_HI.gas}> / 60</tspan>
        </Label>
      </g>,
    );
  }
  if (crossed) {
    const y = meterY(shopFill);
    els.push(
      <g key="shopRead">
        <Label x={METER_X.shopping} y={y - 44} size={36} color={RED_HI} weight={800}>
          <tspan>125</tspan>
          <tspan fontSize={22} fill={INK}> / 120</tspan>
        </Label>
      </g>,
    );
  }
  // pour streams
  if (fly >= 1 && shopFill < SHOP_TOTAL - 0.01) {
    const x = METER_X.shopping;
    els.push(<rect key="pourS" x={x - 7} y={METER_TOP - 10} width={14} height={Math.max(0, meterY(shopFill) - METER_TOP + 10)} rx={7} fill={CAT_COLOR.shopping} opacity={0.85} />);
  }
  if (fly >= 1 && gasFill < GAS_TOTAL - 0.05) {
    const x = METER_X.gas;
    els.push(<rect key="pourG" x={x - 7} y={METER_TOP - 10} width={14} height={Math.max(0, meterY(gasFill) - METER_TOP + 10)} rx={7} fill={CAT_COLOR.gas} opacity={0.85} />);
  }
  els.push(
    <g key="income" opacity={1}>
      <Label x={925} y={92} size={34 + incPulse * 4} color={incPulse > 0.1 ? GOLD_HI : INK} weight={800} anchor="end">
        income $600
      </Label>
      <Label x={940} y={94} size={22} color={DIM} anchor="start">
        (an example)
      </Label>
    </g>,
  );
  // the bell over shopping
  const ringA = Math.sin(life * 14) * 20 * Math.max(ringAmp, ring2);
  els.push(<Bell key="bell" id={ID} x={BELL.x} y={BELL.y} size={56 * bell} opacity={clamp(bell * 2)} glow={0.3 + 0.7 * Math.max(ringAmp, ring2)} ring={ringA} />);

  // ------------------------------------------------------------------------------------------------------------
  // left: the clock, the drum, the log lines
  // ------------------------------------------------------------------------------------------------------------
  if (clockO > 0.001) {
    const a = clock * Math.PI * 2 + life * 0.15;
    els.push(
      <g key="clock" opacity={clockO}>
        <g transform="translate(112 118)">
          <circle r={36} fill="#141820" stroke={DIM} strokeWidth={3} />
          {Array.from({ length: 12 }, (_, i) => {
            const t = (i / 12) * Math.PI * 2;
            return <line key={i} x1={Math.cos(t) * 27} y1={Math.sin(t) * 27} x2={Math.cos(t) * 32} y2={Math.sin(t) * 32} stroke={DIM} strokeWidth={2} />;
          })}
          <line x1={0} y1={0} x2={Math.sin(a) * 26} y2={-Math.cos(a) * 26} stroke={GOLD_HI} strokeWidth={4} strokeLinecap="round" />
          <line x1={0} y1={0} x2={Math.sin(a / 12) * 16} y2={-Math.cos(a / 12) * 16} stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
        <Label x={164} y={118} size={30} anchor="start">
          every day
        </Label>
      </g>,
    );
  }
  if (drum > 0.001) {
    els.push(
      <g key="drum" transform={`translate(300 520) scale(${drum})`} opacity={clamp(drum * 2)}>
        <path d="M-80,-40 V30 A80,16 0 0 0 80,30 V-40" fill="#1a1f27" stroke="#a6afbd" strokeWidth={3} />
        <ellipse cx={0} cy={-40} rx={80} ry={16} fill="#2a313c" stroke="#c4ccd8" strokeWidth={3} />
      </g>,
    );
  }

  // where each line is, and what it has become
  const walkY = lerp(rowY(0) - 30, rowY(3) + 30, walk);
  LOGS.forEach((L, i) => {
    const out = stag(logsOut, i, 4, 2);
    if (out <= 0.001) return;
    const isDec = !L.jan;
    const fall = isDec ? drop : 0;
    if (fall >= 1) return;
    let y = lerp(520, rowY(i), smooth(out));
    let x = COL_X + (1 - smooth(readBack)) * -14;
    // reduce: the second shopping line slides up into the first; gas closes the gap
    if (i === 1) y = lerp(y, rowY(0) + 30, smooth(sameKey) * 0.5) + (rowY(0) - (rowY(0) + 30)) * smooth(merge);
    if (i === 2) y = lerp(y, rowY(1) + 6, smooth(gasUp));
    // the totals fly off to their meters
    let sc = 1;
    let op = clamp(out * 3);
    const flyP = smooth(fly);
    if (L.jan && fly > 0.001 && i !== 1) {
      const tx = METER_X[L.cat];
      const ty = METER_TOP - 40;
      x = lerp(x, tx - 40, flyP);
      y = lerp(y, ty, flyP) - Math.sin(Math.PI * flyP) * 80;
      sc = lerp(1, 0.2, flyP);
      op *= 1 - clamp((fly - 0.7) / 0.3);
    }
    if (i === 1 && merge >= 1) return;
    if (i === 1) op *= 1 - clamp((merge - 0.6) / 0.4);
    if (op <= 0.001) return;
    const nm = stag(named, i, 4, 1.5);
    const em = L.jan ? stag(emit, i, 3, 1.5) : 0;
    const passed = walk > 0 && walkY > y - 10;
    const flash = walk > 0 && walk < 1 ? Math.max(0, 1 - Math.abs(walkY - y) / 30) : 0;
    const rot = isDec ? fall * fall * 40 : 0;
    const fy = isDec ? fall * fall * 320 : 0;
    const decGlow = isDec ? dec : 0;
    const dimDec = isDec ? keep * 0.5 : 0;
    const c = CAT_COLOR[L.cat];
    const hi = CAT_HI[L.cat];
    const amountShown = i === 0 && merge > 0.5 ? SHOP_TOTAL : L.amount;
    const lit = now > 0 && L.jan ? now : 0;
    const shared = (i === 0 || i === 1) ? sameKey * (1 - clamp(fly * 3)) : 0;
    els.push(
      <g key={`log${i}`} transform={`translate(${x} ${y + fy}) rotate(${rot}) scale(${sc})`} opacity={op * (1 - fall)}>
        {lit > 0.01 && <rect x={-14} y={-28} width={COL_W + 28} height={56} rx={14} fill={c} opacity={0.18 * lit} />}
        <rect x={-10} y={-23} width={COL_W + 20} height={46} rx={10} fill={isDec ? '#22181b' : '#12161e'} stroke={em > 0.5 ? hi : decGlow > 0 ? '#c27b84' : '#4a5363'} strokeWidth={em > 0.5 || shared > 0 ? 3 : 2} opacity={1 - dimDec} />
        {flash > 0 && <rect x={-10} y={-23} width={COL_W + 20} height={46} rx={10} fill={GOLD_HI} opacity={0.25 * flash} />}
        <rect x={-10} y={-23} width={8} height={46} rx={4} fill={c} opacity={nm} />
        {em < 1 && (
          <text x={6} y={1} fontFamily={MONO} fontSize={21} dominantBaseline="middle" opacity={(1 - em) * (1 - dimDec * 0.6)} fill={isDec && decGlow > 0 ? '#e7a3ab' : INK}>
            <tspan fill={DIM}>user_id, </tspan>
            <tspan>{L.date}, </tspan>
            <tspan fill={nm > 0.5 ? hi : INK} fontWeight={nm > 0.5 ? 700 : 400}>
              {L.seller}
            </tspan>
            <tspan>{`, ${L.amount}`}</tspan>
          </text>
        )}
        {em > 0 && (
          <text x={6} y={1} fontFamily={MONO} fontSize={20} dominantBaseline="middle" opacity={em} fill={INK}>
            <tspan fill={parts[0] > 0.05 ? GOLD_HI : DIM}>(user_id, </tspan>
            <tspan fill={parts[1] > 0.05 ? GOLD_HI : INK}>2016-01</tspan>
            <tspan fill={DIM}>, </tspan>
            <tspan fill={parts[2] > 0.05 ? GOLD_HI : hi} fontWeight={700}>
              {L.cat}
            </tspan>
            <tspan fill={DIM}>), </tspan>
            <tspan fill={parts[3] > 0.05 || (amounts > 0 && (i === 0 || i === 1) && merge < 1) ? GOLD_HI : INK} fontWeight={800}>
              {amountShown}
            </tspan>
          </text>
        )}
      </g>,
    );
  });
  // the walker
  if (walk > 0.001 && walk < 0.999) {
    els.push(<rect key="walker" x={COL_X - 26} y={walkY - 2} width={COL_W + 52} height={4} rx={2} fill={GOLD_HI} opacity={0.9} />);
    els.push(<circle key="walkerDot" cx={COL_X - 30} cy={walkY} r={8} fill={GOLD_HI} />);
  }
  // the shared-key bracket
  if (sameKey > 0.001 && fly < 0.3) {
    const y0 = rowY(0) - 26;
    const y1 = lerp(rowY(1), rowY(0) + 30, smooth(sameKey) * 0.5 + 0.5 * smooth(merge)) + 26;
    els.push(<path key="bracket" d={`M${COL_X + COL_W + 22},${y0} h14 V${y1} h-14`} fill="none" stroke={CAT_HI.shopping} strokeWidth={4} opacity={clamp(sameKey * 2) * (1 - clamp(fly * 3))} strokeLinejoin="round" />);
  }
  // the calendar at the gate
  if (cal > 0.001) {
    const decLine = LOGS[3];
    void decLine;
    els.push(
      <g key="cal" transform={`translate(${COL_X + COL_W + 72} ${rowY(3) - 4}) scale(${cal * (1 + calPulse * 0.12)})`} opacity={(1 - clamp(fly * 2)) }>
        <rect x={-44} y={-34} width={88} height={70} rx={8} fill="#e9eef6" />
        <rect x={-44} y={-34} width={88} height={20} rx={7} fill={BLUE} />
        <text x={0} y={13} fontSize={20} fontWeight={800} fill="#1b2433" textAnchor="middle" dominantBaseline="middle">
          2016-01
        </text>
      </g>,
    );
  }
  if (dec > 0.001 && drop < 1) {
    over.push(
      <Label key="notMonth" x={COL_X + COL_W / 2} y={rowY(3) + 48 + drop * 60} size={26} color="#e7a3ab" opacity={dec * (1 - clamp((drop - 0.5) * 2))}>
        not this month
      </Label>,
    );
  }
  // labels above the column
  over.push(
    <Label key="mapLab" x={COL_X - 8} y={168} size={26} anchor="start" opacity={mapLab}>
      map: name it, keep this month, emit
    </Label>,
  );
  over.push(
    <Label key="keyLab" x={COL_X - 8} y={168} size={28} anchor="start" color={CAT_HI.shopping} opacity={keyLab}>
      reduce: same key → one sum
    </Label>,
  );
  if (eq > 0.001) {
    over.push(
      <g key="eq" opacity={eq}>
        <Label x={COL_X + COL_W / 2} y={400} size={52} color={CAT_HI.shopping} weight={800}>
          25 + 100 = 125
        </Label>
      </g>,
    );
  }

  // ------------------------------------------------------------------------------------------------------------
  // line 5: the notification service, the queue, the phone
  // ------------------------------------------------------------------------------------------------------------
  const p6 = smooth(phone6);
  const ph = {
    x: lerp(PHONE5.x, PHONE6.x, p6),
    y: lerp(PHONE5.y, PHONE6.y, p6),
    w: lerp(PHONE5.w, PHONE6.w, p6),
    h: lerp(PHONE5.h, PHONE6.h, p6),
  };
  if (box > 0.001 && notifO > 0.001) {
    els.push(
      <g key="box" opacity={notifO}>
        <g transform={`translate(${BOX.x} ${BOX.y}) scale(${box})`}>
          <rect x={-BOX.w / 2} y={-BOX.h / 2} width={BOX.w} height={BOX.h} rx={14} fill="#1b2230" stroke="#c3ccd8" strokeWidth={3} />
          <text x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontSize={26} fontWeight={700} fill={INK}>
            notification service
          </text>
        </g>
      </g>,
    );
  }
  if (lane > 0.001 && notifO > 0.001) {
    const x1 = LANE_X1;
    const x0 = PHONE5.x + PHONE5.w / 2 + 8;
    const xl = lerp(x1, x0, lane);
    els.push(
      <g key="lane" opacity={notifO}>
        <line x1={x1} x2={x1} y1={BOX.y + 22} y2={LANE_Y - 28} stroke={BLUE} strokeWidth={4} opacity={0.7} />
        <rect x={Math.min(xl, x1) - 10} y={LANE_Y - 28} width={Math.abs(x1 - xl) + 40} height={56} rx={28} fill="#0f1c2e" stroke={BLUE} strokeWidth={3} />
        {Array.from({ length: 7 }, (_, i) => {
          const u = (i / 7 + life * 0.12) % 1;
          const x = lerp(x1 + 10, x0 + 20, u);
          return x > xl ? <circle key={i} cx={x} cy={LANE_Y + 18} r={2.5} fill={BLUE_HI} opacity={0.4} /> : null;
        })}
      </g>,
    );
  }
  if (packet > 0.001 && packet < 3 && notifO > 0.001) {
    let x: number;
    let y: number;
    if (packet <= 1) {
      const v = smooth(packet);
      x = lerp(METER_X.shopping, LANE_X1, v);
      y = lerp(METER_TOP - 20, BOX.y, v) - Math.sin(Math.PI * v) * 70;
    } else if (packet <= 2) {
      const v = packet - 1;
      if (v < 0.2) {
        x = LANE_X1;
        y = lerp(BOX.y, LANE_Y, v / 0.2);
      } else {
        x = lerp(LANE_X1, PHONE5.x + PHONE5.w / 2 + 40, (v - 0.2) / 0.8);
        y = LANE_Y;
      }
    } else {
      const v = smooth(packet - 2);
      x = lerp(PHONE5.x + PHONE5.w / 2 + 40, ph.x, v);
      y = LANE_Y;
    }
    els.push(
      <g key="packet" opacity={notifO * (packet > 2.6 ? 1 - (packet - 2.6) / 0.4 : 1)}>
        <Glow id={ID} name="glowRed" x={x} y={y} r={50} />
        <rect x={x - 22} y={y - 15} width={44} height={30} rx={6} fill={RED} stroke={RED_HI} strokeWidth={2} />
        <path d={`M${x - 22},${y - 15} L${x},${y + 3} L${x + 22},${y - 15}`} fill="none" stroke="#ffd0d2" strokeWidth={2} />
      </g>,
    );
  }
  if (phone > 0.001 && phoneO > 0.001) {
    const big = 1 - p6;
    els.push(
      <g key="phone" opacity={clamp(phone * 2) * phoneO}>
        <Glow id={ID} name="glowRed" x={ph.x} y={ph.y} r={150} opacity={lit * 0.6 * big} />
        <Glow id={ID} name="glowWhite" x={ph.x} y={ph.y} r={110} opacity={opens * p6} />
        <Phone x={ph.x} y={ph.y} w={ph.w} h={ph.h} lit={lit * 0.4 + opens * 0.5}>
          {msg > 0.001 && big > 0.001 && (
            <g opacity={msg * clamp(big * 2 - 1)}>
              <rect x={-ph.w / 2 + 14} y={-ph.h / 2 + 34} width={ph.w - 28} height={156} rx={14} fill="#2a1416" stroke={RED} strokeWidth={2} />
              <Bell id={ID} x={0} y={-ph.h / 2 + 64} size={30} />
              {['you are near or', 'over your', 'shopping budget'].map((t, k) => (
                <text key={k} x={0} y={-ph.h / 2 + 104 + k * 26} textAnchor="middle" dominantBaseline="middle" fontSize={20} fontWeight={700} fill={INK}>
                  {t}
                </text>
              ))}
            </g>
          )}
        </Phone>
      </g>,
    );
  }

  // ------------------------------------------------------------------------------------------------------------
  // line 6: the monthly_spending table
  // ------------------------------------------------------------------------------------------------------------
  if (table > 0.001) {
    const slide = (1 - smooth(table)) * -60;
    const rows: { cat: Cat; total: number }[] = [
      { cat: 'shopping', total: SHOP_TOTAL },
      { cat: 'gas', total: GAS_TOTAL },
    ];
    const tW = TABLE.x1 - TABLE.x0;
    const hl = read1;
    els.push(
      <g key="table" transform={`translate(${slide} 0)`} opacity={clamp(table * 2)}>
        <rect x={TABLE.x0} y={TABLE.y0} width={tW} height={TABLE.hh} rx={10} fill="#1f2a3a" stroke="#7d8ba0" strokeWidth={2} />
        <text x={TABLE.x0 + 16} y={TABLE.y0 + TABLE.hh / 2 + 1} fontFamily={MONO} fontSize={24} fontWeight={700} fill={INK} dominantBaseline="middle">
          monthly_spending
        </text>
        {rows.map((r, k) => {
          const p = stag(rowsIn, k, 2, 1.2);
          const y = TABLE.y0 + TABLE.hh + k * TABLE.rh;
          const fromX = METER_X[r.cat] - TABLE.x0;
          const fromY = meterY(r.total) - 40 - y;
          return (
            <g key={k} transform={`translate(${(1 - smooth(p)) * fromX} ${(1 - smooth(p)) * fromY})`} opacity={clamp(p * 3)}>
              <rect x={TABLE.x0} y={y} width={tW} height={TABLE.rh} fill={hl > 0 ? '#1d2a24' : '#141b26'} stroke="#7d8ba0" strokeWidth={1.5} />
              {hl > 0 && <rect x={TABLE.x0} y={y} width={tW} height={TABLE.rh} fill={GOLD_HI} opacity={0.14 * hl + 0.14 * perCat * (0.6 + 0.4 * Math.sin(life * 3 + k))} />}
              <rect x={TABLE.x0} y={y} width={7} height={TABLE.rh} fill={CAT_COLOR[r.cat]} />
              <text x={TABLE.x0 + 18} y={y + TABLE.rh / 2 + 1} fontFamily={MONO} fontSize={22} dominantBaseline="middle" fill={INK}>
                <tspan fill={DIM}>2016-01 · </tspan>
                <tspan fill={CAT_HI[r.cat]} fontWeight={700}>
                  {r.cat}
                </tspan>
                <tspan fill={DIM}> · </tspan>
                <tspan fontWeight={800}>{r.total}</tspan>
              </text>
            </g>
          );
        })}
      </g>,
    );
  }
  if (read1 > 0.001 && phoneO > 0.001) {
    const x0 = PHONE6.x + PHONE6.w / 2 + 6;
    const x1 = TABLE.x0 - 10;
    const y = TABLE.y0 + TABLE.hh + TABLE.rh;
    els.push(
      <g key="read1" opacity={phoneO}>
        <line x1={x0} y1={y} x2={lerp(x0, x1, read1)} y2={y} stroke={GOLD_HI} strokeWidth={3} />
        <path d={`M${x1 - 10},${y - 7} L${x1},${y} L${x1 - 10},${y + 7}`} fill="none" stroke={GOLD_HI} strokeWidth={3} opacity={clamp(read1 * 3 - 2)} />
        <Label x={(x0 + x1) / 2} y={y - 46} size={24} color={GOLD_HI} opacity={clamp(read1 * 2)}>
          1 small
        </Label>
        <Label x={(x0 + x1) / 2} y={y - 20} size={24} color={GOLD_HI} opacity={clamp(read1 * 2)}>
          read
        </Label>
      </g>,
    );
  }
  if (towerT > 0.001 && towerFade > 0.001) {
    const x0 = TABLE.x0;
    const x1 = TABLE.x1;
    const y0 = 320;
    const y1 = 520;
    const lines: ReactElement[] = [];
    for (let k = 0; k < 34; k++) {
      lines.push(<rect key={k} x={x0 + (hash(k) * 8)} y={y1 - (k + 1) * 5.8} width={x1 - x0 - 12} height={3} rx={1.5} fill="#3d4450" opacity={0.8 * clamp(towerT * 1.5 - k / 50)} />);
    }
    els.push(
      <g key="tower" opacity={towerFade}>
        {lines}
        <Label x={(x0 + x1) / 2} y={(y0 + y1) / 2 + 6} size={32} color="#c3cad6" weight={800} opacity={towerT}>
          about 500 purchases
        </Label>
      </g>,
    );
  }

  // ------------------------------------------------------------------------------------------------------------
  // line 7: the loop, five icons that light in order
  // ------------------------------------------------------------------------------------------------------------
  ICONS.forEach((ic, i) => {
    const p = icons[i];
    if (p <= 0.001) return;
    const g = clamp(p);
    const x = ic.x;
    const y = ICON_Y;
    let icon: ReactElement;
    if (i === 0) icon = <Key x={x - 26} y={y} scale={0.75} />;
    else if (i === 1) icon = <JobCard id={ID} x={x} y={y} scale={0.55} word={false} />;
    else if (i === 2) icon = <FunnelIcon x={x} y={y} s={1.2} color={INK} />;
    else if (i === 3)
      icon = (
        <g>
          <rect x={x - 32} y={y - 20} width={30} height={16} rx={4} fill={CAT_COLOR.shopping} />
          <rect x={x - 32} y={y + 4} width={30} height={16} rx={4} fill={CAT_COLOR.shopping} />
          <path d={`M${x + 2},${y - 12} Q${x + 12},${y} ${x + 2},${y + 12}`} stroke={INK} strokeWidth={3} fill="none" />
          <rect x={x + 10} y={y - 9} width={26} height={18} rx={4} fill={CAT_COLOR.shopping} stroke={CAT_HI.shopping} strokeWidth={2} />
        </g>
      );
    else icon = <Bell id={ID} x={x} y={y + 4} size={42} glow={0.4} />;
    over.push(
      <g key={`icon${i}`} opacity={clamp(p * 2)} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * g}) translate(${-x} ${-y})`}>
        <circle cx={x} cy={y} r={42} fill="#151a23" stroke={i === 4 ? RED : '#55607a'} strokeWidth={2.5} />
        {icon}
      </g>,
    );
    over.push(
      <Label key={`iconLab${i}`} x={x} y={y + 66} size={26} color={i === 4 ? RED_HI : INK} opacity={clamp(p * 2)}>
        {ic.word}
      </Label>,
    );
    if (i < 4 && icons[i + 1] > 0.001) {
      over.push(<line key={`iconLine${i}`} x1={x + 46} x2={lerp(x + 46, ICONS[i + 1].x - 46, clamp(icons[i + 1] * 2))} y1={y} y2={y} stroke="#55607a" strokeWidth={3} />);
    }
  });

  return (
    <g>
      <Defs id={ID} />
      {els}
      {over}
    </g>
  );
}

export const vizScene = () => scene;
