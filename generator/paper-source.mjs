// paper-source.mjs — where a paper book starts: a day's ranking on Hugging Face, and the paper's text, code and record.
//
// Used by papers.mjs (`days` and `fetch`). The paper and its code are other people's files: they are read, never run.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const write = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 1)}\n`);

async function get(url, accept = 'text/html') {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; paper-reader/1.0)', Accept: accept }, signal: AbortSignal.timeout(40000) });
      if (r.ok) return r;
      if (r.status === 404 || r.status === 400) return null;
    } catch { /* try again */ }
    await new Promise((s) => setTimeout(s, 2000 * attempt));
  }
  throw new Error(`no answer from ${url}`);
}

/** A day's papers, most votes first. Equal votes stay in the page's own order. */
export async function ranking(date) {
  const r = await get(`https://huggingface.co/api/daily_papers?date=${date}&limit=100`, 'application/json');
  const list = r ? await r.json() : [];
  return list.map((x) => ({ id: x.paper.id, title: x.paper.title, votes: x.paper.upvotes ?? 0 })).sort((a, b) => b.votes - a.votes);
}

/** The books that exist already, by arXiv id and by the day they were chosen for. */
function published() {
  const g = join(ROOT, 'public/generated');
  const [byPaper, byDay] = [new Map(), new Map()];
  for (const { slug, paperDate } of read(join(g, 'library.json')).books) {
    const f = join(g, slug, 'manifest.json');
    const paper = existsSync(f) ? (read(f).paper ?? {}) : {};
    const id = JSON.stringify(paper).match(/\d{4}\.\d{5}/)?.[0];
    const day = paper.selectedForDate ?? paperDate;
    if (id) byPaper.set(id, slug);
    if (day) byDay.set(day, slug);
  }
  return { byPaper, byDay };
}

/** Print a month: the top paper of every day, and the book it already has. */
export async function days(month) {
  const [y, m] = month.split('-').map(Number);
  const { byPaper, byDay } = published();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = new Date().toISOString().slice(0, 10);
  const dates = Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).filter((d) => d <= today);
  const pages = await Promise.all(dates.map((d) => ranking(d)));
  dates.forEach((d, i) => {
    const [top, next] = pages[i];
    if (!top) return;
    // Votes keep coming in: a day's book can be about the paper that led when it was made.
    const book = byPaper.has(top.id) ? `“${byPaper.get(top.id)}”` : byDay.has(d) ? `“${byDay.get(d)}” (chosen for that day)` : 'no book';
    console.log(`${d}  ${top.id}  ${top.votes} votes (next ${next?.votes ?? 0})  ${book}  ${top.title}`);
  });
}

const entities = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');
const strip = (s) => entities(s.replace(/<[^>]+>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').trim();

/** An arXiv HTML page as plain text, with its tables, captions and formulas (as LaTeX) kept. */
export function paperText(html) {
  let s = html.replace(/<(script|style|nav)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<math[^>]*?alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/gi, (_, tex) => ` $${entities(tex).replace(/\\(display|text|script)style/g, '').replace(/\s+/g, ' ').trim()}$ `);
  s = s.replace(/<table([^>]*)>([\s\S]*?)<\/table>/gi, (_, attrs, body) => {
    if (/ltx_equation|ltx_eqn/.test(attrs)) return `\n${strip(body)}\n`;
    const rows = [...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((r) =>
      [...r[1].matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/gi)].map((c) => {
        const span = Number(c[1].match(/colspan="(\d+)"/i)?.[1] ?? 1);
        return strip(c[2]).replace(/\n/g, ' ').replace(/\|/g, '/') + (span > 1 ? ` (x${span})` : '');
      }),
    );
    return `\n[TABLE]\n${rows.filter((r) => r.some(Boolean)).map((r) => `| ${r.join(' | ')} |`).join('\n')}\n[/TABLE]\n`;
  });
  s = s.replace(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/gi, (_, c) => `\n[CAPTION] ${strip(c)}\n`);
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Math.max(2, Number(n)))} ${strip(t)}\n`);
  s = s.replace(/<li[^>]*>/gi, '\n- ').replace(/<(p|div|section|br|tr|blockquote|article)[^>]*>/gi, '\n');
  return entities(s.replace(/<[^>]+>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** The paper without its reference list, and the list. */
export function splitReferences(text) {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => /^## References\s*$/.test(l));
  if (from < 0) return [text, ''];
  const after = lines.findIndex((l, i) => i > from && /^## /.test(l));
  const to = after < 0 ? lines.length : after;
  return [[...lines.slice(0, from), ...lines.slice(to)].join('\n'), lines.slice(from, to).join('\n')];
}

/** Put the top paper of a day into a folder: its text, its code at one commit, and the record the manifest carries. */
export async function fetchDay(date, folder) {
  const list = await ranking(date);
  const [top, ...rest] = list;
  if (!top) return console.log(`${date}: no papers that day`);
  const { id } = top;
  const dir = folder(id);
  mkdirSync(dir, { recursive: true });
  const hf = await (await get(`https://huggingface.co/api/papers/${id}`, 'application/json')).json();
  const page = await (await get(`https://arxiv.org/abs/${id}`)).text();
  const pick = (re) => strip(page.match(re)?.[1] ?? '');
  const version = `v${Math.max(1, ...[...page.matchAll(/\[v(\d+)\]/g)].map((m) => Number(m[1])))}`;
  const authors = pick(/<div class="authors"[^>]*>([\s\S]*?)<\/div>/i).replace(/^Authors:\s*/, '').split(/\s*,\s*/).filter(Boolean);
  const html = await get(`https://arxiv.org/html/${id}${version}`);
  const body = html ? await html.text() : '';
  if (!body || /No HTML for/i.test(body.slice(0, 5000))) throw new Error(`${id}: arXiv has no HTML version, so quotes couldn't be checked against it`);
  const title = pick(/<h1 class="title[^>]*>([\s\S]*?)<\/h1>/i).replace(/^Title:\s*/, '');
  const [text, references] = splitReferences(paperText(body.match(/<article[\s\S]*<\/article>/i)?.[0] ?? body));
  const abstract = pick(/<blockquote class="abstract[^>]*>([\s\S]*?)<\/blockquote>/i).replace(/^Abstract:\s*/, '');
  writeFileSync(join(dir, 'paper.md'), `# ${title}\n\narXiv:${id}${version}  https://arxiv.org/abs/${id}\nAuthors: ${authors.join(', ')}\n\n## Abstract\n${abstract}\n\n${text}\n`);
  writeFileSync(join(dir, 'references.md'), references);
  // Only a repository the paper's Hugging Face page names is its own; a link in the text may be somebody else's.
  const repo = hf.githubRepo?.replace(/(\.git|\/)$/, '');
  const clone = join(dir, 'repo');
  let commit;
  if (repo && !existsSync(clone)) {
    spawnSync('git', ['clone', '--quiet', '--depth', '1', '--filter=blob:limit=400k', repo, clone], {
      timeout: 120000, stdio: 'pipe', env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' },
    });
  }
  if (existsSync(join(clone, '.git'))) commit = execFileSync('git', ['-C', clone, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  write(join(dir, 'paper.json'), {
    paper: {
      title, authors,
      publishedDate: hf.publishedAt.slice(0, 10),
      selectedForDate: date,
      stableId: `arXiv:${id}`,
      arxivBaseId: id,
      version,
      doi: `10.48550/arXiv.${id}`,
      huggingFaceUrl: `https://huggingface.co/papers/${id}`,
      canonicalUrl: `https://arxiv.org/abs/${id}`,
      pdfUrl: `https://arxiv.org/pdf/${id}`,
      ...(hf.projectPage ? { projectUrl: hf.projectPage } : {}),
      ...(commit ? { officialCodeUrl: repo, officialCodeCommit: commit } : {}),
      popularityEvidence: `Ranked #1 Paper of the Day with ${top.votes} visible upvotes on the Hugging Face page for ${date}; the next two papers showed ${rest.slice(0, 2).map((p) => p.votes).join(' and ')} upvotes.`,
    },
  });
  console.log(`${date}: ${id} “${title}”, ${top.votes} votes (next ${rest[0]?.votes ?? 0}), ${Math.round(text.length / 1000)}k characters, ${commit ? `code at ${commit.slice(0, 8)}` : 'no code'}`);
}
