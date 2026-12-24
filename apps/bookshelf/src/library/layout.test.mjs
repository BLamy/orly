// The bookcase's layout rules: `npm run test:shelf`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BOOK_PART, BOOK_SLOT, CLEAR, SERIES_GAP, TAPE_PART, TAPE_SLOT, layOutShelf } from './layout.ts';

// Sizes like the real ones, but fixed here: this checks the rules, not the models.
const SHAPES = {
  pothos: { minWidth: 170, idealWidth: 230, maxWidth: 300, trails: true },
  monstera: { minWidth: 200, idealWidth: 270, maxWidth: 340, trails: false },
  hearts: { minWidth: 160, idealWidth: 210, maxWidth: 270, trails: true },
  cactus: { minWidth: 130, idealWidth: 170, maxWidth: 230, trails: false },
  spider: { minWidth: 190, idealWidth: 260, maxWidth: 330, trails: true },
  snake: { minWidth: 130, idealWidth: 180, maxWidth: 240, trails: false },
};
let made = 0;
const some = (n) => Array.from({ length: n }, () => ({ slug: `b${made++}`, title: 'A Book' }));
const series = (name, n, more = {}) => ({ name, kind: 'books', books: some(n), ...more });
const loose = (n) => ({ name: null, kind: 'books', books: some(n) });

/** The groups the live library makes, in shelf order. */
const live = (() => {
  const all = JSON.parse(readFileSync(new URL('../../../../public/generated/library.json', import.meta.url))).books;
  const books = all.filter((b) => !b.hidden && b.kind !== 'film');
  const rows = new Map();
  for (const b of books) if (b.series) rows.set(b.series, [...(rows.get(b.series) ?? []), b]);
  return [
    { name: 'Recently Added', kind: 'books', books: books.slice(0, 8), alone: true },
    { name: 'Video Library', kind: 'tapes', books: all.filter((b) => b.kind === 'film'), alone: true },
    ...[...rows].map(([name, list]) => ({ name, kind: 'books', books: list })),
    { name: null, kind: 'books', books: books.filter((b) => !b.series) },
  ];
})();
/** From the narrowest window that gets a bookcase to the widest a bookcase grows. */
const WIDTHS = [639, 700, 777, 860, 931, 1000, 1077, 1146, 1197, 1212, 1254, 1333, 1400, 1460];
const cases = new Map(WIDTHS.map((width) => [width, layOutShelf(live, width, SHAPES)]));
const everyBoard = function* () {
  for (const [width, boards] of cases) for (const [i, board] of boards.entries()) yield { width, i, board, at: `board ${i} at ${width}px` };
};
const stretchesOn = (board) => board.filter((s) => s.kind === 'stretch');
const runsOn = (board) => stretchesOn(board).flatMap((s) => s.runs);
const plantsOn = (board) => board.filter((s) => s.kind === 'plant');

test('no book, cover or tape ever reaches a plant, whichever one is opened', () => {
  let opened = 0;
  for (const { board, at } of everyBoard()) {
    let x = 0;
    board.forEach((spot, i) => {
      const from = x + (board[i - 1]?.kind === 'plant' ? CLEAR : 0);
      const to = x + spot.width - (board[i + 1]?.kind === 'plant' ? CLEAR : 0);
      const start = x;
      x += spot.width;
      if (spot.kind === 'plant') return;

      // where each of them stands while none is open
      const standing = [];
      let edge = start + spot.left;
      for (const run of spot.runs) {
        const slot = run.group.kind === 'tapes' ? TAPE_SLOT : BOOK_SLOT;
        const books = run.books.length * slot;
        run.books.forEach((_, n) => standing.push({ left: edge + (run.width - books) / 2 + n * slot, slot }));
        edge += run.width + SERIES_GAP;
      }
      const part = spot.runs[0].group.kind === 'tapes' ? TAPE_PART : BOOK_PART;
      assert.equal(spot.partLeft + spot.partRight, part, at);

      standing.forEach((_, turned) => {
        opened += 1;
        let clear = from; // everything so far ends here
        standing.forEach(({ left, slot }, n) => {
          const l = left + (n > turned ? spot.partRight : -spot.partLeft);
          const r = l + slot + (n === turned ? part : 0);
          assert.ok(l >= clear - 0.01, `${at}: opening ${turned + 1}, book ${n + 1} starts at ${l}, inside what ends at ${clear}`);
          assert.ok(r <= to + 0.01, `${at}: opening ${turned + 1}, book ${n + 1} ends at ${r}, past ${to}`);
          clear = r;
        });
      });
    });
  }
  assert.ok(opened > 2000);
});

test('the room books make is wide enough for the cover library.css turns into it', () => {
  const css = readFileSync(new URL('./library.css', import.meta.url), 'utf8');
  const angle = (Number(css.match(/\.is-open \.lib-turn \{[^}]*rotateY\((\d+)deg\)/)[1]) * Math.PI) / 180;
  const depth = Number(css.match(/perspective: (\d+)px/)[1]);
  for (const [rule, slot, part] of [['lib-book', BOOK_SLOT, BOOK_PART], ['lib-tape', TAPE_SLOT, TAPE_PART]]) {
    const px = (name) => Number(css.match(new RegExp(`\\n\\.${rule} \\{[^}]*--${name}: (-?\\d+)px`))[1]);
    assert.equal(px('slot'), slot);
    const eye = slot * 0.3; // perspective-origin
    const seen = (x, z) => eye + ((x - eye) * depth) / (depth + z);
    const hinge = slot - 2;
    const left = seen(hinge + px('settle') - px('spine') * Math.sin(angle), px('spine') * Math.cos(angle));
    const right = seen(hinge + px('settle') + px('face') * Math.cos(angle), px('face') * Math.sin(angle));
    const before = hinge - slot; // where the spine before it ends
    const after = slot + part + hinge - px('spine'); // and where the one after it begins
    assert.ok(left - before >= 9 && after - right >= 9, `${rule}: ${left - before}px before the open one, ${after - right}px after it`);
    assert.ok(Math.abs(left - before - (after - right)) < 3, `${rule} opens in the middle of its room`);
  }
});

test('every book stands on the shelf once, in the order given', () => {
  const given = live.flatMap((g) => g.books.map((b) => b.slug));
  for (const [width, boards] of cases) {
    assert.deepEqual(boards.flatMap(runsOn).flatMap((r) => r.books.map((b) => b.slug)), given, `width ${width}`);
  }
});

test('every board is filled from one side to the other', () => {
  for (const { width, board, at } of everyBoard()) {
    assert.equal(board.reduce((n, s) => n + s.width, 0), width, at);
    for (const s of stretchesOn(board)) {
      const books = s.runs.reduce((n, r) => n + r.width, 0) + (s.runs.length - 1) * SERIES_GAP;
      assert.equal(s.left + books + s.right, s.width, at);
    }
  }
});

test('books lean on an upright, or stand in the middle between two plants', () => {
  for (const { board, at } of everyBoard()) {
    board.forEach((s, i) => {
      if (s.kind !== 'stretch') return;
      const between = board[i - 1] && board[i + 1];
      if (between) assert.ok(Math.abs(s.left - s.right) <= 1, `${at}: ${s.left} and ${s.right}`);
      else assert.equal(Math.min(s.left, s.right), 0, at);
    });
  }
});

test('a board does without a plant only when there is no room for one', () => {
  for (const { board, at } of everyBoard()) {
    if (plantsOn(board).length) continue;
    const bare = stretchesOn(board).reduce((n, s) => n + s.left + s.right, 0);
    assert.ok(bare < BOOK_PART + CLEAR + SHAPES.cactus.minWidth, `${at} leaves ${bare}px bare`);
  }
});

test('a series that fits on a board is never split', () => {
  for (const [width, boards] of cases) {
    const seen = new Map();
    for (const { group } of boards.flatMap(runsOn)) if (group.name) seen.set(group.name, (seen.get(group.name) ?? 0) + 1);
    for (const g of live) {
      if (g.name && g.books.length * BOOK_SLOT <= width - BOOK_PART) assert.equal(seen.get(g.name) ?? 0, 1, `${g.name} at ${width}`);
    }
  }
});

test('a series longer than a board is shared out evenly, and says where it goes on', () => {
  const parts = layOutShelf([series('Long', 40)], 900, SHAPES).flatMap(runsOn);
  const sizes = parts.map((p) => p.books.length);
  assert.ok(sizes.length > 1 && Math.max(...sizes) - Math.min(...sizes) <= 1, String(sizes));
  assert.deepEqual(parts.map((p) => p.continued), parts.map((_, i) => i > 0));
});

test('Recently Added and the tapes share their boards with plants only', () => {
  for (const { board, at } of everyBoard()) {
    if (runsOn(board).some((r) => r.group.alone)) assert.equal(runsOn(board).length, 1, at);
  }
});

test('no plant repeats on a board or on the board below it', () => {
  for (const boards of cases.values()) {
    const kinds = boards.map((b) => plantsOn(b).map((p) => p.plant));
    for (const [i, on] of kinds.entries()) {
      assert.equal(new Set(on).size, on.length, `board ${i}`);
      if (i && on.length + kinds[i - 1].length <= 5) assert.ok(!on.some((k) => kinds[i - 1].includes(k)), `boards ${i - 1} and ${i}: ${kinds[i - 1]} / ${on}`);
    }
  }
});

test('plants get the room they were modelled for', () => {
  for (const { board, at } of everyBoard()) {
    for (const { plant, width } of plantsOn(board)) {
      const { minWidth, maxWidth } = SHAPES[plant];
      assert.ok(width >= minWidth * 0.88 && width <= maxWidth, `${at}: ${plant} in ${width}px`);
    }
  }
});

test('the same library at the same width gives the same shelf', () => {
  assert.deepEqual(layOutShelf(live, 1212, SHAPES), cases.get(1212));
});

test('two series with no plant between them keep a gap', () => {
  const [board, ...more] = layOutShelf([series('One', 5), series('Two', 4)], 900, SHAPES);
  assert.equal(more.length, 0);
  const [{ runs, left, right, width }] = stretchesOn(board);
  assert.deepEqual(runs.map((r) => r.group.name), ['One', 'Two']);
  assert.equal(width - left - right, 9 * BOOK_SLOT + SERIES_GAP);
});

test('a nearly empty shelf, a very narrow one and an empty one all work', () => {
  assert.deepEqual(layOutShelf([], 1200, SHAPES), []);
  assert.deepEqual(layOutShelf([loose(0)], 1200, SHAPES), []);
  assert.deepEqual(layOutShelf([series('One', 3)], 0, SHAPES), []);
  assert.equal(layOutShelf([series('One', 1), loose(1)], 1200, SHAPES).flatMap(runsOn).length, 2);
  assert.equal(layOutShelf([series('One', 3), loose(2)], 240, SHAPES).flatMap(runsOn).flatMap((r) => r.books).length, 5);
});
