import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Bookcase } from './Bookcase';
import type { BookMeta } from './cover';
import { SearchResults } from './SearchResults';
import { assetUrl, buildShelves, registerAnimalPool, setFilmOpener } from './shared';
import { MobileShelf } from './MobileShelf';
import { BrowseFeed } from './BrowseFeed';
import { SettingsPanel } from './SettingsPanel';
import { GradesPanel } from './GradesPanel';
import { getDownloadedSlugs, onDownloadsChanged } from '../offline/downloads';
import { checkSubscriptions } from '../offline/subscriptions';
import { useOnline } from '../offline/useOnline';
import { TabBar, type ShelfTab } from '../shell/TabBar';
import { useScrollChrome } from '@orly/mobile-ui';
import { useLandscape } from '../shell/useLandscape';
import { ThemeToggle } from '../shell/ThemeToggle';
import { OfflineBanner } from '../shell/OfflineBanner';
import { ShelfStack, routeKey, useNavRoutes } from '../shell/nav';
import './library.css';

// a film is a tape in the VCR: the player loads when one is pushed
const FilmPlayer = lazy(() => import('../player/FilmPlayer'));

const TAB_KEY = 'orly-tab';
function tabParam(): ShelfTab {
  const t = new URLSearchParams(window.location.search).get('tab');
  return t === 'shelf' ? 'shelf' : 'library';
}
// Re-check subscribed series against library.json every 20 minutes while the
// tab is open — there's no push infra for a static site, so "auto-download
// as new chapters come out" means "the next time this poll runs."
const SUBSCRIPTION_POLL_MS = 20 * 60 * 1000;

const REPO_URL = 'https://github.com/BLamy/orly';
const WORKFLOWS_URL = 'https://github.com/BLamy/orly/blob/main/generator/prompts/storyboard.txt';

// The mobile browse UI takes over on small screens and touch-first devices
// (landscape phones included); desktop keeps the spine shelf.
export const MOBILE_MQ = '(max-width: 820px), ((hover: none) and (pointer: coarse) and (max-width: 1180px))';

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** The width a board has for books, measured on a probe laid out like the case. Follows
 *  the window after a short wait, so dragging its edge doesn't re-shelve everything on the way. */
function useRowWidth(): [number, React.RefObject<HTMLDivElement>] {
  const probeRef = useRef<HTMLDivElement>(null!);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = probeRef.current;
    if (!el) return;
    let t: number | undefined;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(measure, 120);
    });
    ro.observe(el);
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
    };
  }, []);
  return [width, probeRef];
}

export function DesktopShelf({
  books,
  error,
  emptyMessage,
}: {
  books: BookMeta[] | null;
  error: string | null;
  emptyMessage?: string;
}) {
  const [query, setQuery] = useState('');
  const [rowWidth, probeRef] = useRowWidth();

  const shelves = useMemo(() => (books && books.length ? buildShelves(books) : null), [books]);

  const q = query.trim();

  return (
    <div className="lib">
      <div className="lib-corner">
        <ThemeToggle />
        <a
          className="lib-gh"
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View the source on GitHub"
          title="View the source on GitHub"
        >
          <GitHubMark />
        </a>
      </div>

      <header className="lib-head">
        <div className="lib-eyebrow">The Secret Lives of Data</div>
        <h1 className="lib-title">The O’RLY Bookshelf</h1>
        <p className="lib-sub">
          Pick any codebase, get a narrated, animated explainer — bound as an “O’RLY?” parody book.
          Hover a spine to turn it; click to read.
        </p>
        {books && books.length > 0 && (
          <div className="lib-search">
            <input
              className="lib-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${books.length} books — titles, series, chapters…`}
              aria-label="Search the bookshelf"
            />
            {query && (
              <button className="lib-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                ×
              </button>
            )}
          </div>
        )}
      </header>

      {error && <div className="lib-empty">Couldn’t load the library: {error}</div>}
      {!books && !error && <div className="lib-empty">Loading the shelf…</div>}
      {books && books.length === 0 && (
        <div className="lib-empty">
          {emptyMessage ?? (
            <>No books yet — generate one with <code>npm run explain</code>.</>
          )}
        </div>
      )}

      <div className="lib-row-probe" aria-hidden="true">
        <div ref={probeRef} />
      </div>

      {q && books?.length
        ? <SearchResults books={books} query={q} width={rowWidth} />
        : shelves && <Bookcase shelves={shelves} width={rowWidth} />}

      <footer className="lib-foot">
        by Brett Lamy · an “O’RLY?” parody · icons via the Noun Project (CC BY) · made with Claude Code using{' '}
        <a href={WORKFLOWS_URL} target="_blank" rel="noopener noreferrer">
          workflows
        </a>
      </footer>
    </div>
  );
}

/**
 * The shelf: tabs, the desktop bookcase or the mobile lists. It is the root of the shelf's outer navigation stack
 * (shell/nav.tsx), onto which a film is pushed from any tab, with a back button to the shelf; each mobile tab has
 * its own inner stack for series and books (MobileShelf).
 */
export function Library() {
  const [books, setBooks] = useState<BookMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_MQ).matches);
  const online = useOnline();
  const isTab = (v: unknown): v is ShelfTab =>
    v === 'browse' || v === 'library' || v === 'shelf' || v === 'grades' || v === 'settings';
  const [tab, setTabState] = useState<ShelfTab>(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('tab');
    if (isTab(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem(TAB_KEY);
      // the Grades page is reached by link (?tab=grades), not restored as the last tab: it has no tab in the bar
      if (isTab(saved) && saved !== 'grades') return saved;
    } catch { /* private mode */ }
    return 'library';
  });
  const setTab = (t: ShelfTab) => {
    setTabState(t);
    try {
      localStorage.setItem(TAB_KEY, t);
    } catch { /* private mode — session-only */ }
    const url = new URL(window.location.href);
    url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url);
  };
  // Offline can't browse the full catalog (nothing to fetch) — force the
  // visible set to what's downloaded regardless of which tab is selected,
  // but leave the user's actual tab choice alone so it resumes once online.
  const visibleTab: ShelfTab = online ? tab : 'shelf';

  const [downloadedSlugs, setDownloadedSlugs] = useState<string[]>(() => getDownloadedSlugs());
  useEffect(() => onDownloadsChanged(() => setDownloadedSlugs(getDownloadedSlugs())), []);

  // The tab bar belongs to each tab's ROOT page (like a real
  // UITabBarController) — hidden once you've drilled into a series or a
  // book on whichever tab is currently visible. Each MobileShelf instance
  // reports its own pushed/popped state independently since both stay
  // mounted at once (see the dual-mount note below).
  const [shelfScreenOpen, setShelfScreenOpen] = useState(false);
  const [libraryScreenOpen, setLibraryScreenOpen] = useState(false);
  const activeScreenOpen =
    visibleTab === 'shelf' ? shelfScreenOpen : visibleTab === 'library' ? libraryScreenOpen : false;

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const onChange = () => setMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    fetch(assetUrl('generated/library.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        // Unlisted books stay out of every shelf surface (shelves, search,
        // feed, subscriptions) but remain playable at ?bundle=<slug>.
        const listed = ((d.books || []) as BookMeta[]).filter((b) => !b.hidden);
        registerAnimalPool(d.books || []);
        setBooks(listed);
        void checkSubscriptions(listed);
      })
      .catch((e) => setError(e.message));
    const iv = window.setInterval(() => {
      fetch(assetUrl('generated/library.json'))
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((d) => void checkSubscriptions(((d.books || []) as BookMeta[]).filter((b) => !b.hidden)))
        .catch(() => {});
    }, SUBSCRIPTION_POLL_MS);
    return () => window.clearInterval(iv);
  }, []);

  const shelfBooks = useMemo(
    () => (books ? books.filter((b) => downloadedSlugs.includes(b.slug)) : null),
    [books, downloadedSlugs]
  );
  const libraryBooks = online ? books : shelfBooks;
  const { hidden: chromeHidden } = useScrollChrome();
  const landscape = useLandscape();

  // films push onto the outer stack from anywhere on the shelf (openBook → setFilmOpener)
  const films = useNavRoutes({ kinds: ['film'] });

  // the shelf itself: the root screen of the film stack
  const shelf = (
    <>
      <OfflineBanner />
      {/* desktop: a normal-flow top nav row, so it must come BEFORE the
          shelf content in the DOM; mobile's fixed bottom bar doesn't care
          about DOM order, so sharing this one placement is fine either way. */}
      {!mobile && <TabBar tab={visibleTab} onChange={setTab} mobile={mobile} />}
      {visibleTab === 'settings' ? (
        <SettingsPanel />
      ) : visibleTab === 'grades' ? (
        <GradesPanel />
      ) : visibleTab === 'browse' ? (
        <BrowseFeed
          books={online ? books : shelfBooks}
          active
          mobile={mobile}
          fullBleed={mobile && landscape}
        />
      ) : mobile ? (
        // Both tabs stay mounted always (display:none, not unmounted) so
        // each keeps its OWN drill-down navigation position — switching
        // tabs and back returns you to exactly where you left off, like a
        // real UITabBarController hosting two UINavigationControllers.
        <>
          <div style={{ display: visibleTab === 'shelf' ? 'contents' : 'none' }}>
            <MobileShelf
              books={shelfBooks}
              error={books ? null : error}
              active={visibleTab === 'shelf'}
              covered={films.routes.length > 0}
              emptyMessage="Nothing downloaded yet — browse the Library."
              onScreenOpenChange={setShelfScreenOpen}
            />
          </div>
          <div style={{ display: visibleTab === 'library' ? 'contents' : 'none' }}>
            <MobileShelf
              books={libraryBooks}
              error={error}
              active={visibleTab === 'library'}
              covered={films.routes.length > 0}
              onScreenOpenChange={setLibraryScreenOpen}
            />
          </div>
        </>
      ) : (
        <DesktopShelf
          books={visibleTab === 'shelf' ? shelfBooks : libraryBooks}
          error={visibleTab === 'shelf' ? (books ? null : error) : error}
          emptyMessage={
            visibleTab === 'shelf' ? 'Nothing downloaded yet — browse the Library.' : undefined
          }
        />
      )}
      {/* Browse held sideways is the one full-bleed screen: the bar is gone and
          the video gets the whole phone. Everywhere else it stays reachable —
          and it comes straight back when you rotate upright. */}
      {mobile && !activeScreenOpen && !(visibleTab === 'browse' && landscape) && (
        <TabBar
          tab={visibleTab}
          onChange={setTab}
          mobile={mobile}
          // The auto-hiding bottom bar only makes sense on the scrollable list
          // tabs; on Browse/Settings there's no scroll to bring it back, so
          // keep it pinned and always reachable.
          hidden={chromeHidden && (visibleTab === 'shelf' || visibleTab === 'library')}
        />
      )}
    </>
  );

  const pushFilm = films.push;
  useEffect(() => {
    setFilmOpener((slug) => pushFilm({ kind: 'film', slug }));
    return () => setFilmOpener(null);
  }, [pushFilm]);
  const filmTitle = (slug: string) => books?.find((b) => b.slug === slug)?.title ?? 'Film';

  return (
    <ShelfStack
      rootTitle={visibleTab === 'shelf' ? 'Saved' : visibleTab === 'grades' ? 'Grades' : visibleTab === 'browse' ? 'Browse' : 'Library'}
      root={shelf}
      screens={films.routes.map((r) => ({
        key: routeKey(r),
        title: r.kind === 'film' ? filmTitle(r.slug) : '',
        content: r.kind === 'film' && (
          <Suspense fallback={<div className="bp-loading">Loading the tape…</div>}>
            <FilmPlayer key={r.slug} slug={r.slug} onEject={films.pop} />
          </Suspense>
        ),
      }))}
      onPop={films.pop}
    />
  );
}
