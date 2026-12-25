import { Fragment, useEffect, useMemo, useState } from 'react';
import { assetUrl } from './shared';
import './grades.css';

/** One graded title (generator/book-grades.mjs → public/generated/book-grades.json). */
interface GradeEntry {
  slug: string;
  kind: 'book' | 'film';
  title: string;
  subtitle?: string;
  series?: string;
  href: string;
  scores: Record<string, number>;
  mean: number;
  pass: boolean;
  notes: Record<string, string>;
  issues: { chapter?: number; severity: 'critical' | 'major' | 'minor'; problem: string; fix: string }[];
  bestMoment?: string;
  confidence?: string;
  gradedBy?: string;
  /** 'watched': played from beginning to end first; 'read': judged from its transcript and a few pictures */
  evidence?: 'watched' | 'read';
  /** the same book in the previous grading run, or its previous round */
  prev?: { mean: number; scores: Record<string, number> };
}
interface GradesDoc {
  date: string;
  rubric: string;
  graders: string;
  /** 'watched': every book was played and its recording listened to first (generator/watch-book.mjs); 'mixed': some still
   *  have the grade of an older run (`read`); absent in older runs, where no book was played */
  evidence?: 'watched' | 'mixed';
  read?: { date: string; books: number };
  /** what changed since the previous run, and when that run was */
  note?: string;
  prevDate?: string;
  bar: number;
  floor: number;
  dims: string[];
  entries: GradeEntry[];
}

type SortKey = 'mean' | 'title' | string;
type Kind = 'all' | 'book' | 'film';

const LABEL: Record<string, string> = {
  accuracy: 'Accuracy',
  depth: 'Depth',
  clarity: 'Clarity',
  story: 'Story',
  visual: 'Visual',
  sync: 'Sync',
  sound: 'Sound',
  curiosity: 'Curiosity',
};
const tier = (v: number, floor: number) => (v >= floor ? 'is-good' : v >= floor - 1 ? 'is-ok' : 'is-weak');
const delta = (now: number, was?: number) => {
  if (was == null) return null;
  const d = now - was;
  if (Math.abs(d) < 0.005) return <span className="g-delta">±0</span>;
  return <span className={`g-delta ${d > 0 ? 'is-up' : 'is-down'}`}>{d > 0 ? '▲' : '▼'}{Math.abs(d).toFixed(2)}</span>;
};
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** The Grades tab — every book scored on the film excellence gate's eight dimensions (docs/book-quality.md §4),
 *  with the films' own critic reviews alongside for comparison. Sort by any dimension; open a row for the
 *  grader's notes, issues and best moment. */
export function GradesPanel() {
  const [doc, setDoc] = useState<GradesDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'mean', desc: true });
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(assetUrl('generated/book-grades.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: GradesDoc) => alive && setDoc(d))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(() => {
    if (!doc) return [];
    const needle = q.trim().toLowerCase();
    const list = doc.entries.filter(
      (e) => (kind === 'all' || e.kind === kind) && (!needle || [e.title, e.subtitle, e.series, e.slug].some((x) => x?.toLowerCase().includes(needle))),
    );
    const val = (e: GradeEntry) => (sort.key === 'mean' ? e.mean : sort.key === 'title' ? e.title.toLowerCase() : e.scores[sort.key] ?? 0);
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const c = x < y ? -1 : x > y ? 1 : 0;
      return sort.desc ? -c : c;
    });
  }, [doc, q, kind, sort]);

  const books = useMemo(() => doc?.entries.filter((e) => e.kind === 'book') ?? [], [doc]);
  // the arrows compare the same books on both sides: only those that had a grade before
  const again = useMemo(() => books.filter((b) => b.prev), [books]);

  if (error) return <div className="grades-panel"><p className="grades-note">Couldn't load grades: {error}</p></div>;
  if (!doc) return <div className="grades-panel"><div className="grades-spinner" role="status" aria-label="Loading grades" /></div>;

  const setKey = (key: SortKey) => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== 'title' }));
  const arrow = (key: SortKey) => (sort.key === key ? (sort.desc ? ' ↓' : ' ↑') : '');
  const passing = books.filter((b) => b.pass).length;
  const played = books.filter((b) => b.evidence === 'watched').length;

  return (
    <div className="grades-panel">
      <header className="grades-head">
        <h1>Grades</h1>
        <p className="grades-note">
          Every book scored on the films' eight-dimension excellence gate: pass means every dimension ≥ {doc.floor} and a mean ≥{' '}
          {doc.bar}. {doc.read ? `${played} of ${books.length} books` : `${books.length} books`} graded {doc.date} by {doc.graders.split(' (')[0]}
          {doc.evidence ? (
            <>
              . {doc.read ? 'Those marked “watched” were' : 'Each book was'} played from beginning to end first: the graders saw three or
              four frames of every spoken line, when every label came and went, what a speech recognizer heard in the recording, and the
              quotes behind every claim. The music and the feel of the motion are the parts they can't judge.
              {doc.read && (
                <>
                  {' '}
                  The other {books.length - played} keep their grades of {doc.read.date}, given from the narration and preview frames alone, so
                  their <em>visual</em>, <em>sync</em> and <em>sound</em> are estimates.
                </>
              )}
            </>
          ) : (
            <>
              ; graders read the narration, cue timings and preview frames but could not watch or hear the books, so <em>visual</em>,{' '}
              <em>sync</em> and <em>sound</em> are estimates.
            </>
          )}
        </p>
        <div className="grades-summary">
          <span>
            <b>{passing}</b> of {books.length} books pass
          </span>
          {doc.read && (
            <span>
              watched books <b>{avg(books.filter((b) => b.evidence === 'watched').map((b) => b.mean)).toFixed(2)}</b>
            </span>
          )}
          <span>
            book mean <b>{avg(books.map((b) => b.mean)).toFixed(2)}</b>
            {doc.prevDate && again.length > 0 && <> (was {avg(again.map((b) => b.prev!.mean)).toFixed(2)} on {doc.prevDate})</>}
          </span>
          {doc.entries
            .filter((e) => e.kind === 'film')
            .map((f) => (
              <span key={f.slug}>
                film “{f.title}” <b>{f.mean.toFixed(2)}</b> {f.pass ? '✓' : ''}
              </span>
            ))}
        </div>
        {doc.note && <p className="grades-note">{doc.note}</p>}
        <ul className="grades-dims" aria-label="Book average per dimension">
          {doc.dims.map((d) => {
            const v = avg(books.map((b) => b.scores[d]));
            return (
              <li key={d}>
                <span>{LABEL[d] ?? d}</span>
                <span className="grades-bar" aria-hidden>
                  <i className={tier(v, doc.floor)} style={{ width: `${v * 10}%` }} />
                  <b style={{ left: `${doc.floor * 10}%` }} />
                </span>
                <span className="grades-num">
                  {v.toFixed(2)}{' '}
                  {again.length > 0 && delta(avg(again.map((b) => b.scores[d])), avg(again.map((b) => b.prev!.scores[d])))}
                </span>
              </li>
            );
          })}
        </ul>
      </header>

      <div className="grades-controls">
        <input type="search" placeholder="Filter by title, series or slug…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter grades" />
        <div className="grades-seg" role="group" aria-label="Show">
          {(['all', 'book', 'film'] as Kind[]).map((k) => (
            <button key={k} className={kind === k ? 'is-active' : ''} onClick={() => setKind(k)} aria-pressed={kind === k}>
              {k === 'all' ? 'All' : k === 'book' ? 'Books' : 'Films'}
            </button>
          ))}
        </div>
        <span className="grades-count">{rows.length} shown</span>
      </div>

      <div className="grades-tablewrap">
        <table className="grades-table">
          <thead>
            <tr>
              <th className="g-rank">#</th>
              <th className="g-title">
                <button onClick={() => setKey('title')}>Title{arrow('title')}</button>
              </th>
              <th className="g-mean">
                <button onClick={() => setKey('mean')}>Mean{arrow('mean')}</button>
              </th>
              {doc.dims.map((d) => (
                <th key={d} className="g-dim">
                  <button onClick={() => setKey(d)} title={`Sort by ${LABEL[d] ?? d}`}>
                    {(LABEL[d] ?? d).slice(0, 4)}
                    {arrow(d)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => {
              const isOpen = open === e.slug;
              const lowest = doc.dims.reduce((lo, d) => (e.scores[d] < e.scores[lo] ? d : lo), doc.dims[0]);
              return (
                <Fragment key={e.slug}>
                  <tr className={`g-row${isOpen ? ' is-open' : ''}${e.kind === 'film' ? ' is-film' : ''}`} onClick={() => setOpen(isOpen ? null : e.slug)}>
                    <td className="g-rank">{i + 1}</td>
                    <td className="g-title">
                      <button className="g-toggle" aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} notes for ${e.title}`}>
                        {isOpen ? '▾' : '▸'}
                      </button>
                      <span className="g-name">
                        {e.kind === 'film' && <span className="g-tag">film</span>}
                        {doc.read && e.evidence === 'watched' && <span className="g-tag">watched</span>}
                        {e.title}
                        {e.pass && <span className="g-pass">passes</span>}
                      </span>
                      <span className="g-sub">
                        {e.series ?? e.subtitle ?? ''}
                        <span className="g-lowest">
                          {' '}
                          · lowest: {LABEL[lowest]} {e.scores[lowest]}
                        </span>
                      </span>
                    </td>
                    <td className={`g-mean ${tier(e.mean, doc.floor)}`}>
                      {e.mean.toFixed(2)}
                      {e.prev && <div>{delta(e.mean, e.prev.mean)}</div>}
                    </td>
                    {doc.dims.map((d) => (
                      <td key={d} className={`g-dim ${tier(e.scores[d], doc.floor)}`}>
                        {Number.isInteger(e.scores[d]) ? e.scores[d] : e.scores[d].toFixed(1)}
                      </td>
                    ))}
                  </tr>
                  {isOpen && (
                    <tr className="g-detail">
                      <td colSpan={3 + doc.dims.length}>
                        <div className="g-detail-inner">
                          <a className="g-open" href={e.href} onClick={(ev) => ev.stopPropagation()}>
                            Open the {e.kind} →
                          </a>
                          <ul className="g-notes">
                            {[...doc.dims]
                              .sort((a, b) => e.scores[a] - e.scores[b])
                              .map((d) => (
                                <li key={d}>
                                  <span className={`g-chip ${tier(e.scores[d], doc.floor)}`}>
                                    {LABEL[d]} {e.scores[d]}
                                    {e.prev && e.prev.scores[d] !== e.scores[d] ? ` (was ${e.prev.scores[d]})` : ''}
                                  </span>
                                  {e.notes[d]}
                                </li>
                              ))}
                          </ul>
                          {e.issues.length > 0 && (
                            <>
                              <h3>Issues</h3>
                              <ol className="g-issues">
                                {e.issues.map((it, k) => (
                                  <li key={k}>
                                    <span className={`g-sev is-${it.severity}`}>{it.severity}</span>
                                    {it.chapter ? <span className="g-ch">ch {it.chapter}</span> : null}
                                    {it.problem} <em>Fix: {it.fix}</em>
                                  </li>
                                ))}
                              </ol>
                            </>
                          )}
                          {e.bestMoment && (
                            <p className="g-best">
                              <b>Best moment:</b> {e.bestMoment}
                            </p>
                          )}
                          {e.gradedBy && <p className="g-by">Graded by {e.gradedBy}{e.confidence ? ` · confidence ${e.confidence}` : ''}</p>}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
