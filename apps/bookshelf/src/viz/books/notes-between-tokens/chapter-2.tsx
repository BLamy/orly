// Notes Between Tokens, chapter 2: the sentence is read twice; each token's finished thinking from read 1 slides one
// place right into read 2, and the note is filtered, rescaled and cut to three tenths before a clean copy appears.
import { Timeline, colors, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER,
  CLEAN,
  CastDefs,
  DIM,
  LABEL,
  Label,
  LoopRing,
  Motes,
  Note,
  StageLight,
  Thread,
  TokenCard,
  bump,
  clamp01,
  lerp,
} from './cast';

const voice = voiceTrack(recording);
const UID = 'notes-between-tokens-2';
const ui = colors.font.ui;

// ---- two tapes of the made-up sentence -------------------------------------------------------------------------
const WORDS = ['The', 'capital', 'of', 'France', 'is'];
const N = WORDS.length;
const XS = [300, 505, 710, 915, 1120];
const TS = 0.44; // card scale on a tape
const CW = 250 * TS;
const CH = 340 * TS;
const RR = 96;
const TOP0 = 290; // the single tape, before the second read exists
const TOP1 = 170; // read 1, once read 2 is beneath it
const BOT = 392; // read 2
const FOCUS = 3; // the read-2 "France" card the story moves in on
const FX = 470; // where it goes
const FY = 300;
const NX = 840; // where its note goes
// which slats of the note the token lets in (a sketch: the real gate is learned)
const GATE = [1, 0.15, 0.9, 1, 0.1, 0.2, 0.85, 0.1];
const SETTINGS = ['0', '0.05', '0.1', '0.3', '0.6'];
// the 0.3 bar and the ending
const BAR_W = 150;
const CARD_H = 340;
const END_Y = 280;
const END_CARD_X = 400;
const END_CLEAN_X = 868;

/** the note a chain card holds at its base (line 0) */
const chainNote = (i: number, y: number) => [XS[i] + CW * 0.36, y + CH * 0.5 + 4] as const;
/** where a read-2 card's incoming note rests: on its top-left corner */
const lowNote = (j: number) => [XS[j] - CW * 0.26, BOT - CH * 0.5 + 6] as const;
/** a quadratic thread, the same shape `Thread` draws */
function qpt(from: readonly [number, number], to: readonly [number, number], bend: number, u: number) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 + (-dy / L) * bend;
  const cy = (y1 + y2) / 2 + (dx / L) * bend;
  return [(1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2, (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2] as const;
}
const downFrom = (i: number) => [XS[i], TOP1 + CH * 0.5 + 6] as const;
const DOWN_BEND = -26;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const V = voice;

  const life = tl.channel('life', 0);
  const spread = tl.channel('spread', 0);
  const spot = tl.channel('spot', 0);
  const chain = tl.channel('chain', 0);
  const seq = tl.channel('seq', 0);
  const fuseOut = tl.channel('fuseOut', 0);
  const allSpin = tl.channel('allSpin', 0);
  const topY = tl.channel('topY', TOP0);
  const bot = tl.channel('bot', 0);
  const read1Lbl = tl.channel('read1Lbl', 0);
  const read2Lbl = tl.channel('read2Lbl', 0);
  const botLit = tl.channel('botLit', 0);
  const read1 = tl.channel('read1', 0);
  const topCore = tl.channel('topCore', 0);
  const down = tl.channel('down', 0);
  const doc = tl.channel('doc', 0);
  const only = tl.channel('only', 0);
  const shimmer = tl.channel('shimmer', 0);
  const noiseLbl = tl.channel('noiseLbl', 0);
  const pulse = tl.channel('pulse', 0);
  const lowSpin = tl.channel('lowSpin', 0);
  const bracket = tl.channel('bracket', 0);
  const focus = tl.channel('focus', 0);
  const beam = tl.channel('beam', 0);
  const gate = tl.channel('gate', 0);
  const filterLbl = tl.channel('filterLbl', 0);
  const grow = tl.channel('grow', 0);
  const caliper = tl.channel('caliper', 0);
  const ghostS = tl.channel('ghostS', 0);
  const ghostB = tl.channel('ghostB', 0);
  const bar = tl.channel('bar', 0);
  const level = tl.channel('level', 0);
  const num = tl.channel('num', 0);
  const cross = tl.channel('cross', 0);
  const dial = tl.channel('dial', 0);
  const dialAt = tl.channel('dialAt', 3);
  const tidy = tl.channel('tidy', 0);
  const rest = tl.channel('rest', 0);
  const clean = tl.channel('clean', 0);
  const cleanLbl = tl.channel('cleanLbl', 0);
  const lean = tl.channel('lean', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });

  // 0: the big card becomes a tape of five. [Token five] is lit; [token four's] note goes to it, then [token
  //    three's] note to token four, [and so on down the line] back to the start.
  tl.tween(spread, 1, { at: 0.3, dur: 1.6, ease: ease.move });
  tl.tween(spot, 1, { at: V.on(0, 'token five'), dur: 0.6, ease: ease.enter });
  tl.tween(chain, 1, { at: V.on(0, "token four's"), dur: 0.9, ease: ease.move });
  tl.tween(spot, 2, { at: V.on(0, "token four's"), dur: 0.6, ease: ease.enter });
  tl.tween(chain, 2, { at: V.on(0, "token three's"), dur: 0.9, ease: ease.move });
  tl.tween(chain, 4, { at: V.on(0, 'and so on'), dur: 1.4, ease: ease.move });

  // 1: [one token at a time]: a bead runs the chain one link after another. The chain goes on [so training];
  //    [reads the whole sentence at once] spins every ring together; [twice] a second tape beneath.
  tl.tween(seq, 4, { at: V.on(1, 'go one token'), dur: 1.6, ease: ease.linear });
  tl.tween(fuseOut, 1, { at: V.on(1, 'so training'), dur: 0.8, ease: ease.move });
  tl.tween(spot, 0, { at: V.on(1, 'so training'), dur: 0.8, ease: ease.move });
  tl.tween(allSpin, 1.5, { at: V.on(1, 'reads the whole sentence'), dur: 1.4, ease: ease.move });
  tl.tween(read1Lbl, 1, { at: V.on(1, 'reads the whole sentence'), dur: 0.5, ease: ease.enter });
  tl.tween(topY, TOP1, { at: V.on(1, 'twice'), dur: 1.0, ease: ease.move });
  tl.tween(bot, 1, { at: V.on(1, 'twice'), dur: 1.1, ease: ease.move });
  tl.tween(read2Lbl, 1, { at: V.on(1, 'twice') + 0.7, dur: 0.5, ease: ease.enter });

  // 2: read 1: no notes. Every ring turns in parallel and every card ends glowing with its own finished thinking.
  tl.tween(read1, 8, { at: V.on(2, 'goes through'), dur: 1.4, ease: ease.linear });
  tl.tween(topCore, 1, { at: V.on(2, 'holding'), dur: 0.8, ease: ease.enter });

  // 3: read 2 lights. [each token gets a note]: each glow lifts out and runs down one place to the right.
  //    [start of a document]: the first read-2 card gets none. [just before it]: 'of' → 'France'. [noise]: shimmer.
  tl.tween(botLit, 1, { at: V.on(3, 'second read'), dur: 0.7, ease: ease.enter });
  tl.tween(down, 1, { at: V.on(3, 'each token gets'), dur: 1.4, ease: ease.move });
  tl.tween(doc, 1, { at: V.on(3, 'start of a document'), dur: 0.6, ease: ease.enter });
  tl.tween(doc, 0, { at: V.on(3, 'it is'), dur: 0.5, ease: ease.move });
  tl.tween(only, 1, { at: V.on(3, 'just before it'), dur: 0.6, ease: ease.move });
  tl.tween(only, 0, { at: V.on(3, 'with a little'), dur: 0.5, ease: ease.move });
  //    The threads keep shimmering, and the noise is named, until the line has ended.
  const noiseT = V.on(3, 'noise');
  tl.tween(shimmer, 1, { at: noiseT - 0.1, dur: V.end(3) + 0.5 - noiseT, ease: ease.linear });
  tl.tween(noiseLbl, 1, { at: noiseT, dur: 0.5, ease: ease.enter });
  tl.tween(noiseLbl, 0, { at: V.end(3) + 0.25, dur: 0.5, ease: ease.move });

  // 4: [nothing waits]: the threads pulse together and the read-2 rings all spin at once. [at the same time]: bracket.
  tl.tween(pulse, 3, { at: V.on(4, 'nothing waits'), dur: 3.6, ease: ease.linear });
  tl.tween(lowSpin, 2, { at: V.on(4, 'nothing waits'), dur: 2.4, ease: ease.move });
  tl.tween(bracket, 1, { at: V.on(4, 'at the same time'), dur: 0.8, ease: ease.draw });

  // 5: in on one read-2 card and its note. [decides which parts]: the shutters set. [filter] names them.
  tl.tween(focus, 1, { at: V.at(5), dur: 1.5, ease: ease.move });
  tl.tween(beam, 1, { at: V.on(5, 'decides'), dur: 0.6, ease: ease.enter });
  tl.tween(gate, 1, { at: V.on(5, 'decides') + 0.2, dur: 1.2, ease: ease.move });
  tl.tween(beam, 0, { at: V.on(5, 'let in'), dur: 0.8, ease: ease.move });
  tl.tween(filterLbl, 1, { at: V.on(5, 'filter'), dur: 0.5, ease: ease.enter });

  // 6: [rescaled]: measured against the card and grown to match it. Too small and too big flicker past.
  tl.tween(filterLbl, 0, { at: V.at(6), dur: 0.5, ease: ease.move });
  tl.tween(caliper, 1, { at: V.on(6, 'rescaled'), dur: 0.7, ease: ease.draw });
  tl.tween(grow, 1, { at: V.on(6, 'rescaled') + 0.3, dur: 1.1, ease: ease.move });
  tl.tween(ghostS, 1, { at: V.on(6, 'fade out'), dur: 0.9, ease: ease.linear });
  tl.tween(ghostB, 1, { at: V.on(6, 'drown'), dur: 0.9, ease: ease.linear });
  tl.tween(caliper, 0, { at: V.end(6) + 0.2, dur: 0.6, ease: ease.move });

  // 7: [three tenths]: the note becomes a bar as tall as the token, its 0.3 level marked; only that slice stays
  //    lit, and on [mixed in] it crosses over to the token. [several amounts]: five stops, settling on 0.3.
  const tt = V.on(7, 'three tenths');
  tl.tween(bar, 1, { at: tt - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(level, 1, { at: tt + 0.3, dur: 0.6, ease: ease.move });
  tl.tween(num, 1, { at: tt + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(cross, 1, { at: V.on(7, 'mixed in'), dur: 1.0, ease: ease.move });
  const sw = V.on(7, 'several amounts');
  tl.tween(dial, 1, { at: sw - 0.4, dur: 0.5, ease: ease.enter });
  tl.tween(dialAt, 0, { at: sw, dur: 0.5, ease: ease.move });
  tl.tween(dialAt, 4, { at: sw + 0.5, dur: 0.9, ease: ease.move });
  tl.tween(dialAt, 3, { at: V.on(7, 'best balance'), dur: 0.5, ease: ease.move });

  // 8: the rest clears; the token and its slice of note move left. [clean copy]: a blue-grey copy of the token
  //    slides out to the right. [never added to]: the note leans toward it and stops short.
  tl.tween(tidy, 1, { at: V.at(8), dur: 0.6, ease: ease.move });
  tl.tween(rest, 1, { at: V.on(8, 'tames'), dur: 1.2, ease: ease.move });
  tl.tween(clean, 1, { at: V.on(8, 'clean copy') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(cleanLbl, 1, { at: V.on(8, 'clean copy') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(lean, 1, { at: V.on(8, 'never added'), dur: 0.5, ease: ease.move });
  tl.tween(lean, 0.82, { at: V.on(8, 'never added') + 0.5, dur: 0.3, ease: ease.move });

  return {
    tl,
    c: { life, spread, spot, chain, seq, fuseOut, allSpin, topY, bot, read1Lbl, read2Lbl, botLit, read1, topCore, down, doc, only, shimmer, noiseLbl, pulse, lowSpin, bracket },
    d: { focus, beam, gate, filterLbl, grow, caliper, ghostS, ghostB, bar, level, num, cross, dial, dialAt, tidy, rest, clean, cleanLbl, lean },
  };
}
const scene = buildScene();

export function Render({ s }: { s: SceneState }) {
  const { c, d } = scene;
  const t = s.get(c.life);
  const spread = s.get(c.spread);
  const spot = s.get(c.spot);
  const chain = s.get(c.chain);
  const seq = s.get(c.seq);
  const fuseOut = s.get(c.fuseOut);
  const topY = s.get(c.topY);
  const bot = s.get(c.bot);
  const botY = lerp(760, BOT, bot);
  const botLit = s.get(c.botLit);
  const read1 = s.get(c.read1);
  const topCore = s.get(c.topCore);
  const down = s.get(c.down);
  const only = s.get(c.only);
  const pulse = s.get(c.pulse);
  const sh = s.get(c.shimmer);
  // the shimmer: a quick wobble that rises at once, holds, and settles after the line
  const wob = Math.sin(sh * Math.PI * 11) * clamp01(sh * 8) * clamp01((1 - sh) * 5);
  const f = s.get(d.focus);
  const away = 1 - clamp01(f * 1.6);
  const bob = Math.sin(t * 0.9) * 2.5;
  const base = t * 0.07;

  // ---- the focused card and its note (acts 5 to 8) ----
  const grow = s.get(d.grow);
  const barU = s.get(d.bar);
  const cross = s.get(d.cross);
  const tidy = s.get(d.tidy);
  const rest = s.get(d.rest);
  const clean = s.get(d.clean);
  const lean = s.get(d.lean);
  const cardX = lerp(lerp(XS[FOCUS], FX, f), END_CARD_X, rest);
  const cardY = lerp(lerp(botY, FY, f), END_Y, rest) + bob;
  const cardS = lerp(TS, 1, f);
  const noteH0 = 230;
  // too small, then too loud: the note itself shrinks and swells past the card's measure before settling
  const swing = (1 - 0.62 * bump(s.get(d.ghostS))) * (1 + 0.45 * bump(s.get(d.ghostB)));
  const noteH = lerp(noteH0, CARD_H, grow) * swing;
  const noteW = lerp(noteH * 0.7, BAR_W, barU);
  const [n2x, n2y] = lowNote(FOCUS);
  const fNoteX = lerp(n2x, NX, f);
  const fNoteY = lerp(n2y, FY, f) + bob * 0.6;
  const fNoteW = lerp(50, noteW, f);
  const fNoteH = lerp(36, noteH, f);

  return (
    <g>
      <CastDefs uid={UID} />
      <StageLight uid={UID} x={640} y={330} rx={620} ry={330} />
      <Motes t={t} />

      {/* spotlights on token five and token four */}
      {[4, 3].map((i, k) => {
        const o = clamp01(spot - k) * away * (1 - fuseOut);
        if (o <= 0.002) return null;
        return <ellipse key={i} cx={XS[i]} cy={topY} rx={120} ry={130} fill={`url(#${UID}-glow)`} opacity={o} />;
      })}

      {/* read 1 (the only tape, at first) */}
      {[0, 2, 3, 4, 1].map((i) => {
        const word = WORDS[i];
        const x = lerp(640, XS[i], spread);
        const ts = lerp(1, TS, spread);
        const o = i === 1 ? 1 : clamp01((spread - 0.2) * 2.5);
        const lk = clamp01(chain - (3 - Math.min(i, 3))) * (1 - fuseOut); // this card's note is in the chain
        const spin = base + s.get(c.allSpin) + read1 * 0.25 + lk * 0.5;
        const ringO = clamp01((spread - 0.6) * 2.5) * away;
        const topLit = read1 > 0 ? read1 : 8 * lk;
        const lit = 0.25 + 0.45 * clamp01(spot - (i === 4 ? 0 : i === 3 ? 1 : 9)) * (1 - fuseOut) + 0.35 * topCore;
        const core = i < 4 ? topCore * (1 - down) : topCore;
        return (
          <g key={`t${i}`} opacity={away}>
            <LoopRing uid={UID} x={x} y={topY + bob} r={(RR * ts) / TS} opacity={ringO * 0.9} lit={topLit} spin={spin} comet={ringO} width={2} tickLen={10} />
            <TokenCard uid={UID} x={x} y={topY + bob} scale={ts} word={word} opacity={o} lit={lit} core={core * 0.9} />
          </g>
        );
      })}
      {/* the chain (line 0): each card's note, and a thread to the token after it */}
      {[0, 1, 2, 3].map((k) => {
        const lk = clamp01(chain - (3 - k));
        const o = (1 - fuseOut) * away;
        if (lk <= 0.002 || o <= 0.002) return null;
        const [x, y] = chainNote(k, topY);
        const run = clamp01(seq - k);
        return (
          <g key={`c${k}`}>
            <Note uid={UID} x={x} y={y + bob} w={56} h={40} rot={-8} opacity={clamp01(lk * 3) * o} lines={2} />
            <Thread
              uid={UID}
              from={[x + 22, y + bob]}
              to={[XS[k + 1] - CW / 2 - 4, topY + 40 + bob]}
              bend={26}
              draw={clamp01(lk * 1.6 - 0.4)}
              bead={run > 0 && run < 1 ? run : lk > 0.4 && lk < 1 ? (lk - 0.4) / 0.6 : -1}
              opacity={o}
              width={2.5}
            />
          </g>
        );
      })}

      {/* read 2 */}
      {WORDS.map((word, i) => {
        if (bot <= 0.002) return null;
        const isF = i === FOCUS;
        const o = lerp(0.4, 1, botLit) * (isF ? 1 : away);
        const spin = base + s.get(c.lowSpin);
        const x = isF ? cardX : XS[i];
        const y = isF ? cardY : botY + bob;
        const sc = isF ? cardS : TS;
        const docU = i === 0 ? s.get(c.doc) : 0;
        return (
          <g key={`b${i}`} opacity={bot}>
            <LoopRing uid={UID} x={XS[i]} y={botY + bob} r={RR} opacity={o * away * 0.9} lit={8 * clamp01(s.get(c.lowSpin) * 2)} spin={spin} comet={botLit * away} width={2} tickLen={10} />
            {isF && clean > 0.002 && (
              <TokenCard uid={UID} x={lerp(x, END_CLEAN_X, clean)} y={y} scale={sc} word={WORDS[FOCUS]} paper={CLEAN} opacity={clamp01(clean * 4)} lit={0.35 * clean} />
            )}
            <TokenCard uid={UID} x={x} y={y} scale={sc} word={word} opacity={o} lit={isF ? 0.3 + 0.5 * f : 0.25 * botLit} trace={docU} />
          </g>
        );
      })}
      <Label x={XS[0]} y={BOT + CH / 2 + 32} text="no note" size={24} color={DIM} weight={500} opacity={s.get(c.doc) * away} />

      {/* threads from each read-1 card down to the next token in read 2, and the notes that travel them */}
      {[0, 1, 2, 3].map((i) => {
        if (down <= 0.001) return null;
        const isF = i + 1 === FOCUS;
        const hi = isF ? 1 : 1 - 0.75 * only;
        const from = [downFrom(i)[0], downFrom(i)[1] + bob] as const;
        const to = [lowNote(i + 1)[0], lowNote(i + 1)[1] - 14 + bob] as const;
        const bend = DOWN_BEND + 16 * wob;
        const beadU = pulse > 0 && pulse < 3 ? pulse % 1 : isF && only > 0.5 ? (t * 0.8) % 1 : -1;
        const [px, py] = qpt(from, to, bend, down);
        const landed = lowNote(i + 1);
        const nx = down >= 1 ? landed[0] + wob * 3 : px;
        const ny = down >= 1 ? landed[1] + bob + wob * 2 : py;
        const showNote = !(isF && f > 0);
        return (
          <g key={`d${i}`}>
            <Thread uid={UID} from={from} to={to} bend={bend} draw={down} bead={beadU} opacity={hi * away} width={isF ? 2.5 + 1.5 * only : 2.5} />
            {showNote && <Note uid={UID} x={nx} y={ny} w={50} h={36} rot={-8} opacity={hi * away} lines={2} />}
          </g>
        );
      })}
      {/* the bracket over all of read 2 */}
      {(() => {
        const b = s.get(c.bracket) * away;
        if (b <= 0.002) return null;
        const y = BOT + CH / 2 + 26;
        const x0 = XS[0] - 70;
        const x1 = XS[N - 1] + 70;
        const mid = (x0 + x1) / 2;
        const xm = lerp(mid, x1, b);
        const xl = lerp(mid, x0, b);
        return <path d={`M${xl} ${y - 12} L${xl} ${y} L${xm} ${y} L${xm} ${y - 12}`} fill="none" stroke={LABEL} strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />;
      })()}
      <Label x={(XS[0] + XS[N - 1]) / 2} y={BOT + RR + 50} text="noise = jitter that regularizes training only" size={24} weight={500} opacity={s.get(c.noiseLbl) * away} />
      <Label x={XS[0] - RR - 22} y={topY + 10} text="read 1" anchor="end" size={30} opacity={s.get(c.read1Lbl) * away} />
      <Label x={XS[0] - RR - 22} y={botY + 10} text="read 2" anchor="end" size={30} opacity={s.get(c.read2Lbl) * away} />
      <Label x={1240} y={560} text="an example" size={22} color={DIM} anchor="end" weight={500} opacity={spread * away} />

      {/* the focused note */}
      {f > 0.002 && (
        <g>
          {/* the token looks at the note: a beam from the card across the shutters */}
          {(() => {
            const b = s.get(d.beam);
            if (b <= 0.002) return null;
            return (
              <polygon
                points={`${cardX + 125},${FY - 120} ${fNoteX - fNoteW / 2},${FY - noteH / 2} ${fNoteX - fNoteW / 2},${FY + noteH / 2} ${cardX + 125},${FY + 120}`}
                fill={LABEL}
                opacity={0.08 * b}
              />
            );
          })()}
          {/* caliper: the card's height carried across to the note */}
          {(() => {
            const k = s.get(d.caliper);
            if (k <= 0.002) return null;
            const x0 = cardX - 140;
            const x1 = lerp(x0, fNoteX + 150, k);
            return (
              <g stroke={LABEL} strokeWidth={2} strokeOpacity={0.75}>
                {[FY - 170, FY + 170].map((y) => (
                  <line key={y} x1={x0} x2={x1} y1={y + bob} y2={y + bob} strokeDasharray="8 8" />
                ))}
                <line x1={fNoteX + 150} x2={fNoteX + 150} y1={FY - 170 + bob} y2={FY + 170 + bob} opacity={k > 0.95 ? 1 : 0} />
              </g>
            );
          })()}
          {barU < 0.5 ? (
            <Note
              uid={UID}
              x={fNoteX}
              y={fNoteY}
              w={fNoteW}
              h={fNoteH}
              rot={lerp(-8, 0, f)}
              opacity={1}
              glow={0.9}
              slats={f > 0.5 ? GATE.map((g) => lerp(1, g, s.get(d.gate))) : undefined}
              lines={2}
              crumple={0}
            />
          ) : null}
          <Label x={fNoteX} y={FY - noteH / 2 - 30} text="filter" opacity={s.get(d.filterLbl)} />
          <ThreeTenths
            uid={UID}
            bar={barU}
            level={s.get(d.level)}
            num={s.get(d.num)}
            cross={cross}
            tidy={tidy}
            lean={lean}
            dial={s.get(d.dial)}
            dialAt={s.get(d.dialAt)}
            cardX={cardX}
            cardY={cardY}
            noteY={fNoteY}
          />
          <Label x={END_CLEAN_X} y={END_Y + CARD_H / 2 + 44} text="clean copy" size={32} color={CLEAN} opacity={s.get(d.cleanLbl)} />
        </g>
      )}
    </g>
  );
}

/** The note as a bar as tall as the token, three tenths of it lit; that slice crosses over to the token. */
function ThreeTenths({
  uid,
  bar,
  level,
  num,
  cross,
  tidy,
  lean,
  dial,
  dialAt,
  cardX,
  cardY,
  noteY,
}: {
  uid: string;
  bar: number;
  level: number;
  num: number;
  cross: number;
  tidy: number;
  lean: number;
  dial: number;
  dialAt: number;
  cardX: number;
  cardY: number;
  noteY: number;
}) {
  if (bar < 0.5) return null;
  const top = noteY - CARD_H / 2;
  const bottom = noteY + CARD_H / 2;
  const x0 = NX - BAR_W / 2;
  const sliceH = CARD_H * 0.3;
  const yLevel = bottom - sliceH;
  const ghostO = (1 - tidy) * clamp01((bar - 0.5) * 2);
  // the slice: in the bar, then against the token's right side (overlapping it a little), then leaning away
  const restX = cardX + 125 + BAR_W / 2 - 22;
  const restY = cardY + CARD_H / 2 - sliceH / 2;
  const sx = lerp(NX, restX, cross) + 46 * lean;
  const sy = lerp(bottom - sliceH / 2, restY, cross);
  const rot = 9 * lean;
  const dimTop = clamp01(level);
  const at = dialAt;
  const dx0 = 948;
  const step = 64;
  const lo = Math.floor(Math.min(3.999, at));
  const px = lerp(dx0 + lo * step, dx0 + Math.min(4, lo + 1) * step, at - lo);
  return (
    <g fontFamily={ui}>
      {/* the whole note, as a bar the token's height: its top seven tenths go dark once the level is marked */}
      {ghostO > 0.002 && (
        <g opacity={ghostO}>
          <rect x={x0} y={top} width={BAR_W} height={CARD_H - sliceH} rx={6} fill={`url(#${uid}-note)`} opacity={1 - 0.7 * dimTop} />
          {cross > 0.01 && <rect x={x0 + 4} y={yLevel + 4} width={BAR_W - 8} height={sliceH - 8} rx={4} fill="none" stroke={AMBER} strokeOpacity={0.5 * cross} strokeWidth={2} strokeDasharray="6 6" />}
          <rect x={x0} y={top} width={BAR_W} height={CARD_H} rx={6} fill="none" stroke={AMBER} strokeOpacity={0.55} strokeWidth={2} />
          {level > 0.01 && (
            <line x1={x0 - 18} x2={lerp(x0 - 18, x0 + BAR_W + 18, level)} y1={yLevel} y2={yLevel} stroke="#fff1d2" strokeWidth={3} strokeLinecap="round" />
          )}
          <g opacity={num}>
            <text x={x0 + BAR_W + 34} y={yLevel + 30} fontSize={96} fontWeight={700} fill={AMBER}>
              0.3
            </text>
            <text x={x0 + BAR_W + 38} y={yLevel + 78} fontSize={30} fontWeight={600} fill={LABEL}>
              of the note
            </text>
          </g>
          {dial > 0.002 && (
            <g opacity={dial}>
              <line x1={dx0} x2={dx0 + 4 * step} y1={top + 92} y2={top + 92} stroke={LABEL} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
              {SETTINGS.map((v, k) => (
                <g key={v}>
                  <circle cx={dx0 + k * step} cy={top + 92} r={6} fill={k === 3 ? AMBER : LABEL} opacity={k === 3 ? 1 : 0.55} />
                  <text x={dx0 + k * step} y={top + 126} textAnchor="middle" fontSize={22} fontWeight={600} fill={k === 3 ? AMBER : LABEL} opacity={k === 3 ? 1 : 0.7}>
                    {v}
                  </text>
                </g>
              ))}
              <path d={`M${px - 10} ${top + 62} L${px + 10} ${top + 62} L${px} ${top + 78} Z`} fill={LABEL} />
            </g>
          )}
        </g>
      )}
      {/* the slice that is mixed in */}
      <g transform={`translate(${sx} ${sy}) rotate(${rot} ${-BAR_W / 2} ${sliceH / 2})`}>
        <ellipse rx={BAR_W * 0.8} ry={sliceH * 0.9} fill={`url(#${uid}-amberglow)`} opacity={0.7} />
        <rect x={-BAR_W / 2} y={-sliceH / 2} width={BAR_W} height={sliceH} rx={6} fill={`url(#${uid}-note)`} />
        <rect x={-BAR_W / 2} y={-sliceH / 2} width={BAR_W} height={sliceH} rx={6} fill="none" stroke="#ffe7b8" strokeOpacity={0.6} strokeWidth={1.2} />
      </g>
    </g>
  );
}

export const vizScene = () => scene;
