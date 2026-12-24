// What a search finds: each matching series on a small shelf of its own, and the books that
// belong to no series together on another.
import { useMemo } from 'react';
import type { BookMeta } from './cover';
import { DownloadSeriesButton } from './DownloadButton';
import { BOOK_PART, BOOK_SLOT } from './layout';
import { groupMatches, isChronologicalSeries, searchBooks } from './shared';
import { BOOK, FrontBook, partFor, SpineBook, useTurned } from './ShelfBook';
import { SubscribeButton } from './SubscribeButton';

/** Between covers, and from the last one to the end of the board: .lib-ledge in library.css. */
const COVER_GAP = 14;
const ENDS = 36;

/** `width` is the most a shelf can take. */
function ResultSet({ name, books, width }: { name?: string; books: BookMeta[]; width: number }) {
  const { turned, book } = useTurned();
  const coversPerBoard = Math.max(1, Math.floor((width - ENDS + COVER_GAP) / (BOOK.face + COVER_GAP)));
  // A series shows its covers if one board can hold them all, and its spines otherwise.
  const covers = !name || books.length <= coversPerBoard;
  const perBoard = covers ? coversPerBoard : Math.max(1, Math.floor((width - ENDS - BOOK_PART) / BOOK_SLOT));
  const boards: number[] = [];
  for (let first = 0; first < books.length; first += perBoard) boards.push(first);

  return (
    <div className="lib-set" role={name ? 'group' : undefined} aria-label={name}>
      {boards.map((first) => (
        <div key={first} className="lib-ledge">
          <div className={`lib-ledge-books${covers ? ' is-covers' : ''}`}>
            {books.slice(first, first + perBoard).map((b, i) => {
              const n = first + i;
              return covers ? (
                <FrontBook key={b.slug} book={b} />
              ) : (
                <SpineBook
                  key={b.slug}
                  book={b}
                  seriesIndex={isChronologicalSeries(name) ? undefined : b.seriesOrder ?? n + 1}
                  open={turned === n}
                  parts={partFor(n, turned, first, perBoard)}
                  {...book(n)}
                />
              );
            })}
          </div>
          <div className="lib-ledge-front">
            {name && first === 0 && (
              <>
                <span className="lib-label" aria-hidden="true">{name}</span>
                <SubscribeButton series={name} />
                <DownloadSeriesButton slugs={books.map((b) => b.slug)} />
              </>
            )}
          </div>
          <span className="lib-plank" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

export function SearchResults({ books, query, width }: { books: BookMeta[]; query: string; width: number }) {
  const found = useMemo(() => searchBooks(books, query), [books, query]);
  const { sets, singles } = useMemo(() => groupMatches(found), [found]);
  if (!found.length) {
    return <div className="lib-empty">No books match “{query}”. Try a title, a series name, or a chapter title.</div>;
  }
  return (
    <>
      <div className="lib-result-count">
        {found.length} {found.length === 1 ? 'book matches' : 'books match'} “{query}”
      </div>
      <div className="lib-results">
        {sets.map(([name, inSeries]) => (
          <ResultSet key={name} name={name} books={inSeries} width={width} />
        ))}
        {singles.length > 0 && <ResultSet books={singles} width={width} />}
      </div>
    </>
  );
}
