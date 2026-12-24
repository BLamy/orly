// The desktop bookcase: a crown, two uprights and a plinth around one board after
// another. layout.ts decides what stands where; library.css draws the wood.
import { useMemo, type CSSProperties } from 'react';
import { PLANT_SHAPES } from '../shelf-decor/plants';
import { ShelfPlant } from '../shelf-decor/ShelfPlant';
import { layOutShelf, SERIES_GAP, type Board, type ShelfGroup, type Stretch } from './layout';
import { isChronologicalSeries, RECENT_SHELF, type Shelves } from './shared';
import { partFor, SpineBook, useTurned, type TurnEvents } from './ShelfBook';

/** Taller than the books, so foliage rises above them into the headroom under the next board. */
const PLANT_H = 336;
/** How far vines may hang: the board's front edge and the headroom below it. */
const TRAIL = 96;

/** Everything on the shelf, in order. Series follow one another with no headings: what
 *  they are is on the label on the board. */
function shelfGroups(shelves: Shelves): ShelfGroup[] {
  const groups: ShelfGroup[] = [
    { name: RECENT_SHELF, kind: 'books', books: shelves.recent, alone: true },
    { name: 'Featured · Video Library', kind: 'tapes', books: shelves.films, alone: true },
  ];
  if (shelves.featured) groups.push({ name: shelves.featured[0], kind: 'books', books: shelves.featured[1] });
  for (const [name, books] of shelves.seriesRows) groups.push({ name, kind: 'books', books });
  groups.push({ name: null, kind: 'books', books: shelves.loops }, { name: null, kind: 'books', books: shelves.more });
  return groups.filter((g) => g.books.length > 0);
}

/** Books on their own stretch of board. `first` is the number the first of them has on the
 *  whole board, which is how `turned` counts too. */
function BookStretch({ stretch, first, turned, book }: { stretch: Stretch; first: number; turned: number | null; book: (n: number) => TurnEvents }) {
  const { runs, width, left, right, partLeft, partRight } = stretch;
  const count = runs.reduce((n, run) => n + run.books.length, 0);
  const parted = partFor(first, turned, first, count) !== undefined;
  let next = first;
  return (
    <div
      className={`lib-stretch${parted ? ' is-parted' : ''}`}
      style={{ width, padding: `0 ${right}px 0 ${left}px`, gap: SERIES_GAP, '--part-left': `${partLeft}px`, '--part-right': `${partRight}px` } as CSSProperties}
    >
      {runs.map((run) => {
        const { name, kind } = run.group;
        const tapes = kind === 'tapes';
        const label = name && run.continued ? `${name} (continued)` : name;
        const numbered = name !== RECENT_SHELF && !isChronologicalSeries(name ?? undefined);
        return (
          <div key={run.books[0].slug} className="lib-group" style={{ width: run.width }} role={label ? 'group' : undefined} aria-label={label ?? undefined}>
            <div className={`lib-run${tapes ? ' lib-rack' : ''}`}>
              {run.books.map((b) => {
                const n = next++;
                return (
                  <SpineBook
                    key={b.slug}
                    book={b}
                    seriesIndex={numbered ? b.seriesOrder : undefined}
                    open={turned === n}
                    parts={partFor(n, turned, first, count)}
                    {...book(n)}
                  />
                );
              })}
            </div>
            {label && (
              <span className={`lib-label${tapes ? ' is-tape' : ''}`} title={label} aria-hidden="true">
                {label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ShelfBoard({ board, index }: { board: Board; index: number }) {
  const { turned, book } = useTurned();
  let books = 0;
  return (
    <div
      className="lib-board"
      // no two boards are sawn from the same place in the log
      style={{ '--grain': `${-((index * 397) % 1024)}px ${-((index * 67) % 160)}px` } as CSSProperties}
    >
      {board.map((spot, s) => {
        if (spot.kind === 'plant') {
          return (
            <div key={s} className="lib-plant" style={{ width: spot.width }}>
              <ShelfPlant kind={spot.plant} width={spot.width} height={PLANT_H} trail={TRAIL} seed={spot.seed} />
            </div>
          );
        }
        const first = books;
        books += spot.runs.reduce((n, run) => n + run.books.length, 0);
        return <BookStretch key={s} stretch={spot} first={first} turned={turned} book={book} />;
      })}
      <span className="lib-plank" aria-hidden="true" />
    </div>
  );
}

export function Bookcase({ shelves, width }: { shelves: Shelves; width: number }) {
  const boards = useMemo(() => layOutShelf(shelfGroups(shelves), width, PLANT_SHAPES), [shelves, width]);
  return (
    <section className="lib-wall">
      <span className="lib-crown" aria-hidden="true" />
      {boards.map((board, i) => (
        <ShelfBoard key={i} board={board} index={i} />
      ))}
      <span className="lib-side is-left" aria-hidden="true" />
      <span className="lib-side is-right" aria-hidden="true" />
      <span className="lib-plinth" aria-hidden="true" />
    </section>
  );
}
