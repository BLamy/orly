// Where everything stands in the bookcase. No React and no DOM, so
// `npm run test:shelf` can check it in plain Node.
//
// Plants stay where they are and nothing ever covers one. That takes room: an open book is
// wider than its spine, so its neighbours part for it. A board is therefore divided into
// stretches of books with plants between them and at the ends, and every stretch keeps as
// much board bare as one cover needs: beside the plant if the books lean on an upright, and
// on both sides of them if they stand between two plants. Whatever opens in a stretch, and
// whatever makes way for it, stays inside that stretch.
import type { PlantKind, PlantShape } from '../shelf-decor/plants';
import type { BookMeta } from './cover';

/** Width of a standing book and a standing tape: .lib-book and .lib-tape in library.css. */
export const BOOK_SLOT = 52;
export const TAPE_SLOT = 40;
/** How much more board each takes when it shows its cover. */
export const BOOK_PART = 180;
export const TAPE_PART = 116;
/** Kept between a plant and whatever may come toward it, because leaves sway. */
export const CLEAR = 12;
/** Between two series with no plant to separate them. */
export const SERIES_GAP = 36;
/** The sides of the rack the tapes stand in: .lib-rack's padding. */
const RACK = 18;
/** The room a plant gets when there is no reason to give it more or less. */
const PLANT_ROOM = 220;
const MOST_PLANTS = 4;
/** A plant may be drawn this much narrower than it was modelled for, and no more. */
const SQUEEZE = 0.88;

export interface ShelfGroup {
  /** What the label on the board says. Loose books have none. */
  name: string | null;
  kind: 'books' | 'tapes';
  books: BookMeta[];
  /** Shares its board with plants only. */
  alone?: boolean;
}

/** Books of one group standing shoulder to shoulder. */
export interface Run {
  group: ShelfGroup;
  books: BookMeta[];
  width: number;
  /** The rest of a series that began on the board above. */
  continued: boolean;
}

export interface Stretch {
  kind: 'stretch';
  runs: Run[];
  /** Everything: the runs, the gaps between them, and the bare board on either side. */
  width: number;
  left: number;
  right: number;
  /** How far books move, to either side, when one of them shows its cover. */
  partLeft: number;
  partRight: number;
}

export type Spot = Stretch | { kind: 'plant'; plant: PlantKind; seed: number; width: number };

/** What stands on one board, from upright to upright. */
export type Board = Spot[];

/** What must stay together on one board: a series, or a single loose book. */
interface Piece extends Run {
  /** Stands against the piece before it when both land on the same board. */
  joins: boolean;
}

type Shapes = Record<PlantKind, PlantShape>;

const slotOf = (g: ShelfGroup) => (g.kind === 'tapes' ? TAPE_SLOT : BOOK_SLOT);
const partOf = (g: ShelfGroup) => (g.kind === 'tapes' ? TAPE_PART : BOOK_PART);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
/** `total` in `n` whole parts that differ by one at most. */
const inParts = (total: number, n: number) => Array.from({ length: n }, (_, i) => Math.floor((total + n - 1 - i) / n));

/** A short series with a long name needs more board than its books do, or its label would be
 *  cut. A guess from the letter count is enough: the label may stick out a little either side. */
const labelRoom = (g: ShelfGroup) => Math.min(340, Math.round((g.name?.length ?? 0) * (g.kind === 'tapes' ? 9 : 7.3)));

/** A series stays whole unless it is longer than a board. Then its boards get even shares,
 *  so none of them starts with one last book. */
function cut(groups: ShelfGroup[], width: number): Piece[] {
  const pieces: Piece[] = [];
  for (const group of groups) {
    const slot = slotOf(group);
    const rack = group.kind === 'tapes' ? RACK : 0;
    const longest = Math.max(slot, width - partOf(group) - rack);
    const boards = group.name ? Math.ceil(group.books.length / Math.floor(longest / slot)) : group.books.length;
    let at = 0;
    for (const count of inParts(group.books.length, boards)) {
      pieces.push({
        group,
        books: group.books.slice(at, at + count),
        width: rack + Math.max(count * slot, Math.min(labelRoom(group) - rack, longest)),
        continued: at > 0 && !!group.name,
        joins: at > 0 && !group.name,
      });
      at += count;
    }
  }
  return pieces;
}

/** One way to fill a board: with so many plants between its series, and so many at its ends. */
interface Plan {
  between: number;
  ends: number;
  /** How far from ideal it would look. */
  cost: number;
}

const seamsIn = (row: Piece[]) => row.filter((p, i) => i > 0 && !p.joins).length;
const booksIn = (row: Piece[]) => sum(row.map((p) => p.width));

/** The least room 0, 1, 2 … plants can share, if the narrowest ones are picked. All of a board's plants are different,
 *  so three need more than three times what one does. */
const leastRooms = (shapes: Shapes) => {
  const narrow = Object.values(shapes).map((s) => s.minWidth * SQUEEZE).sort((a, b) => a - b);
  return Array.from({ length: MOST_PLANTS + 1 }, (_, n) => sum(narrow.slice(0, n)));
};

/** Every way to fill a board that holds these pieces and no others. */
function plansFor(row: Piece[], width: number, least: number[]): Plan[] {
  const seams = seamsIn(row);
  const plans: Plan[] = [];
  for (let between = 0; between <= Math.min(seams, MOST_PLANTS); between++) {
    const stretches = between + 1;
    for (let ends = 0; ends + between <= MOST_PLANTS; ends++) {
      const plants = between + ends;
      const besidePlants = 2 * between + Math.min(ends, 2);
      const room = width - booksIn(row) - (seams - between) * SERIES_GAP - stretches * partOf(row[0].group) - besidePlants * CLEAR;
      if (room < least[plants]) continue;
      // Plants can shrink or grow some, and a stretch can take a little more bare board than it needs.
      const spare = room - plants * PLANT_ROOM;
      const strain = spare < 0 ? spare / (plants * PLANT_ROOM - least[plants]) : spare / (plants * 80 + stretches * 80);
      plans.push({
        between,
        ends,
        cost: 0.3 + 0.32 * strain * strain + 0.05 * (seams - between) + 0.24 * between + 0.07 * Math.max(0, ends - 2) + (plants ? 0 : 0.45),
      });
    }
  }
  return plans;
}

/** Breaks the run into boards so that all of them fill well, the way a paragraph is
 *  broken into lines: one greedy board can leave the next with a single short series. */
function breakIntoBoards(pieces: Piece[], width: number, least: number[]): Piece[][] {
  const n = pieces.length;
  const cost = new Array<number>(n + 1).fill(Infinity);
  const from = new Array<number>(n + 1).fill(0);
  cost[0] = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j <= n; j++) {
      const row = pieces.slice(i, j);
      if (row.length > 1 && row.some((p) => p.group.alone)) break;
      let best = Math.min(...plansFor(row, width, least).map((p) => p.cost));
      if (best === Infinity) {
        if (row.length > 1) break; // adding more books cannot make room
        best = 50; // a window too narrow for even one piece still has to show it
      }
      if (cost[i] + best < cost[j]) {
        cost[j] = cost[i] + best;
        from[j] = i;
      }
    }
  }
  const boards: Piece[][] = [];
  for (let j = n; j > 0; j = from[j]) boards.unshift(pieces.slice(from[j], j));
  return boards;
}

/** Divides a board's books into stretches of about the same length, breaking only between series. */
function divide(row: Piece[], stretches: number): Piece[][] {
  if (stretches === 1) return [row];
  let best: Piece[][] = [];
  let longest = Infinity;
  for (let i = 1; i < row.length; i++) {
    if (row[i].joins || seamsIn(row.slice(i)) < stretches - 2) continue;
    const option = [row.slice(0, i), ...divide(row.slice(i), stretches - 1)];
    const length = Math.max(...option.map(booksIn));
    if (length < longest) {
      best = option;
      longest = length;
    }
  }
  return best;
}

/** The bare board each stretch needs, and the books on it. */
function stand(pieces: Piece[], plantLeft: boolean, plantRight: boolean, leanRight: boolean): Stretch {
  const runs: Run[] = [];
  for (const { joins, group, books, width, continued } of pieces) {
    const last = runs[runs.length - 1];
    if (joins && last) {
      last.books.push(...books);
      last.width += width;
    } else runs.push({ group, books: [...books], width, continued });
  }
  const part = partOf(pieces[0].group);
  const partLeft = plantLeft && plantRight ? part / 2 : plantLeft || (!plantRight && leanRight) ? part : 0;
  const partRight = part - partLeft;
  const left = partLeft + (plantLeft ? CLEAR : 0);
  const right = partRight + (plantRight ? CLEAR : 0);
  const width = left + sum(runs.map((r) => r.width)) + (runs.length - 1) * SERIES_GAP + right;
  return { kind: 'stretch', runs, width, left, right, partLeft, partRight };
}

/** Gives a stretch more bare board, on the sides where it has some. */
function widen(s: Stretch, by: number) {
  const [toLeft, toRight] = s.left && s.right ? inParts(by, 2) : s.left ? [by, 0] : [0, by];
  s.left += toLeft;
  s.right += toRight;
  s.width += by;
}

/** Shares `room` between plants by the size of each. They may not be able to use all of it. */
function share(kinds: PlantKind[], room: number, shapes: Shapes): number[] {
  const out = kinds.map((k) => shapes[k].idealWidth);
  for (let pass = 0; pass < 6; pass++) {
    const left = room - sum(out);
    if (Math.abs(left) < 0.5) break;
    const free = kinds.map((k, i) => (left > 0 ? out[i] < shapes[k].maxWidth : out[i] > shapes[k].minWidth));
    const weight = sum(kinds.map((k, i) => (free[i] ? shapes[k].idealWidth : 0)));
    if (!weight) break;
    kinds.forEach((k, i) => {
      if (free[i]) out[i] = Math.min(shapes[k].maxWidth, Math.max(shapes[k].minWidth, out[i] + (left * shapes[k].idealWidth) / weight));
    });
  }
  const missing = Math.max(0, sum(out) - room) / kinds.length; // less than they need: all go without the same
  return out.map((w) => Math.floor(w - missing));
}

/** Every ordered choice of `n` different plants. */
function choices(kinds: PlantKind[], n: number): PlantKind[][] {
  if (n === 0) return [[]];
  return kinds.flatMap((k) => choices(kinds.filter((o) => o !== k), n - 1).map((rest) => [k, ...rest]));
}

/** What one board asks of its plants. */
interface Want {
  count: number;
  /** The room they share. */
  room: number;
  /** The plants that have another one right before them. */
  sideBySide: number[];
}
interface Choice {
  plants: PlantKind[];
  /** The same plants whatever their order. */
  set: string;
  widths: number[];
  /** How badly they suit the room; what stands on the boards above is not in it. */
  score: number;
}

/** The first of each set in a list. */
const oncePerSet = <T extends { set: string }>(list: T[]) => {
  const seen = new Set<string>();
  return list.filter(({ set }) => !seen.has(set) && seen.add(set));
};

/** The ways to fill one board's room with plants: the best order for each set of them. */
function fitting({ count, room, sideBySide }: Want, kinds: PlantKind[], shapes: Shapes): Choice[] {
  const all = choices(kinds, Math.min(count, kinds.length))
    .map((plants) => {
      const widths = share(plants, room, shapes);
      let score = ((room - sum(widths)) / 260) ** 2;
      plants.forEach((k, i) => {
        const s = shapes[k];
        const off = (widths[i] - s.idealWidth) / s.idealWidth;
        score += off * off;
        if (widths[i] < s.minWidth) score += 4 * (1 - widths[i] / s.minWidth) + (widths[i] < s.minWidth * SQUEEZE ? 2 : 0);
      });
      for (const i of sideBySide) if (shapes[plants[i]].trails === shapes[plants[i - 1]].trails) score += 0.12;
      return { plants, set: [...plants].sort().join(), widths, score };
    })
    .sort((x, y) => x.score - y.score);
  return oncePerSet(all);
}

/** Picks the plants for the whole case: ones that suit the room they get, and not the ones just above. The boards are
 *  settled together, because a narrow gap has few plants that fit it, and the board above could take the last of them. */
function pickPlants(wants: Want[], shapes: Shapes): Choice[] {
  const kinds = Object.keys(shapes) as PlantKind[];
  interface Path {
    /** The plants on its last board: all that matters to the next one. */
    set: string;
    score: number;
    boards: Choice[];
    used: Partial<Record<PlantKind, number>>;
  }
  let paths: Path[] = [{ set: '', score: 0, boards: [], used: {} }];
  for (const want of wants) {
    const options = fitting(want, kinds, shapes);
    const ways = paths
      .flatMap((path) => options.map((option) => {
        const [twoUp, above] = [path.boards.at(-2)?.plants, path.boards.at(-1)?.plants];
        let score = path.score + option.score;
        for (const k of option.plants) score += (above?.includes(k) ? 2 : twoUp?.includes(k) ? 0.14 : 0) + 0.03 * (path.used[k] ?? 0);
        return { set: option.set, path, option, score };
      }))
      .sort((x, y) => x.score - y.score);
    paths = oncePerSet(ways).map(({ set, path, option, score }) => {
      const used = { ...path.used };
      for (const k of option.plants) used[k] = (used[k] ?? 0) + 1;
      return { set, score, boards: [...path.boards, option], used };
    });
  }
  return paths[0].boards;
}

/** The whole case: the groups in the order given, on boards `width` pixels wide inside.
 *  The same library at the same width always gives the same case. */
export function layOutShelf(groups: ShelfGroup[], width: number, shapes: Shapes): Board[] {
  if (width <= 0) return [];
  let above = '';
  let mirrored = true;
  const least = leastRooms(shapes);
  const boards = breakIntoBoards(cut(groups, width), width, least).map((row) => {
    // Of the ways to fill this board that look about as good, one unlike the board above.
    const [{ between, ends }] = plansFor(row, width, least)
      .map((p) => ({ ...p, cost: p.cost + (`${p.between} ${p.ends}` === above ? 0.12 : 0) }))
      .sort((a, b) => a.cost - b.cost)
      .concat({ between: 0, ends: 0, cost: Infinity });
    above = `${between} ${ends}`;
    // Boards that are heavier on one side take turns.
    if (ends % 2 || !(between + ends)) mirrored = !mirrored;
    const atLeft = mirrored ? Math.ceil(ends / 2) : Math.floor(ends / 2);

    const stretches = divide(row, between + 1).map((pieces, i) =>
      stand(pieces, i > 0 || atLeft > 0, i < between || ends > atLeft, mirrored));
    const order: ('plant' | Stretch)[] = [
      ...Array<'plant'>(atLeft).fill('plant'),
      ...stretches.flatMap((s, i): ('plant' | Stretch)[] => (i ? ['plant', s] : [s])),
      ...Array<'plant'>(ends - atLeft).fill('plant'),
    ];
    const sideBySide: number[] = [];
    let n = 0;
    order.forEach((o, i) => {
      if (o === 'plant' && order[i - 1] === 'plant') sideBySide.push(n);
      if (o === 'plant') n += 1;
    });
    return { stretches, order, count: between + ends, room: width - sum(stretches.map((s) => s.width)), sideBySide };
  });

  const picked = pickPlants(boards, shapes);
  let grown = 0;
  return boards.map(({ stretches, order, room }, i) => {
    const { plants, widths } = picked[i];
    // What the plants have no use for makes the stretches airier.
    const over = room - sum(widths);
    if (over > 0) inParts(over, stretches.length).forEach((by, n) => widen(stretches[n], by));
    let n = 0;
    return order.map((o): Spot => (o === 'plant' ? { kind: 'plant', plant: plants[n], seed: 1 + grown++, width: widths[n++] } : o));
  });
}
