#!/usr/bin/env node
// source-text.mjs — keep a source as plain text, so a quote can be checked against it.
//
//   node generator/source-text.mjs --into <dir> <url> [<url> …]
//
// A web page, a PDF, an arXiv paper (its HTML version, or ar5iv's for older ones) or a GitHub repository. Pages become text
// files; a repository is cloned at one commit. <dir>/index.json records what each file is, so a quote found in it can be given its
// address again: a link, or a file and lines at that commit. Everything fetched is other people's: it is read, never run.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { paperText } from './paper-source.mjs';

const AGENT = 'Mozilla/5.0 (compatible; source-reader/1.0)';
const write = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 1)}\n`);
export const readIndex = (dir) => (existsSync(join(dir, 'index.json')) ? JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) : []);

async function get(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': AGENT, Accept: 'text/html,text/plain,text/markdown,*/*' }, signal: AbortSignal.timeout(40000), redirect: 'follow' });
      if (r.ok) {
        const type = r.headers.get('content-type') ?? '';
        const bytes = new Uint8Array(await r.arrayBuffer());
        const pdf = /pdf/.test(type) || Buffer.from(bytes.subarray(0, 5)).toString('latin1') === '%PDF-';
        return pdf ? { type: 'application/pdf', body: await pdfText(bytes), url: r.url } : { type, body: new TextDecoder(/charset=([\w-]+)/i.exec(type)?.[1] ?? 'utf-8').decode(bytes), url: r.url };
      }
      if ([400, 401, 403, 404, 410].includes(r.status)) return { status: r.status };
    } catch { /* try again */ }
    await new Promise((s) => setTimeout(s, 1500 * attempt));
  }
  return { status: 'no answer' };
}

/** The words of one PDF page. What stands small above or below its line gets a ^ or _, so 2 to the 105th isn't read as 2105. */
export function pageText(items) {
  let out = '';
  let line = null;
  let shift = '';
  for (const { str, transform, height, hasEOL } of items) {
    if (str === undefined) continue;
    if (str.trim()) {
      const size = Math.hypot(transform[2], transform[3]) || height;
      const rise = line && size < line.size * 0.86 ? (transform[5] - line.y) / line.size : 0;
      const now = rise > 0.2 && rise < 1 ? '^' : rise < -0.08 && rise > -0.6 ? '_' : '';
      if (now && now !== shift && /[\p{L}\p{N})\]]$/u.test(out)) out += now;
      if (!now) line = { size, y: transform[5] };
      shift = now;
    }
    out += str + (hasEOL ? '\n' : '');
    if (hasEOL) line = null;
  }
  return out;
}

/** A PDF's words, page by page. Words cut at the end of a line are put together again, so that a quote can be found. */
async function pdfText(bytes) {
  const { getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(bytes);
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    pages.push(`[page ${n}]\n${pageText(items).replace(/(\p{L})[-\u00ad]\s*\n\s*(\p{Ll})/gu, '$1$2').trim()}`);
  }
  return pages.join('\n\n');
}

const titleOf = (html) => paperText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim();
const nameFor = (url) => `${new URL(url).hostname.replace(/^www\./, '')}-${decodeURIComponent(new URL(url).pathname).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'home'}-${createHash('sha256').update(url).digest('hex').slice(0, 5)}`.toLowerCase();

/** A paper by its arXiv id: the publisher's own HTML when there is one, otherwise ar5iv's rendering of the same source. */
async function arxiv(dir, id) {
  const link = `https://arxiv.org/abs/${id}`;
  const abs = await get(link);
  for (const url of [`https://arxiv.org/html/${id}`, `https://ar5iv.labs.arxiv.org/html/${id}`]) {
    const r = await get(url);
    if (!r.body || /No HTML for/i.test(r.body.slice(0, 5000)) || !/<article/i.test(r.body)) continue;
    const file = `arxiv-${id.replace(/[^\w.]+/g, '-')}.txt`;
    const title = (titleOf(abs.body ?? '') || titleOf(r.body)).replace(/^\[[^\]]+\]\s*/, '');
    writeFileSync(join(dir, file), `${title}\n${link}\n\n${paperText(r.body.match(/<article[\s\S]*<\/article>/i)?.[0] ?? r.body)}\n`);
    return { file, kind: 'paper', url: link, title };
  }
  if (!abs.body) return { error: `${link}: ${abs.status}` };
  const pdf = await get(`https://arxiv.org/pdf/${id}`);
  if (pdf.type === 'application/pdf' && pdf.body.length > 4000) {
    const file = `arxiv-${id.replace(/[^\w.]+/g, '-')}.txt`;
    const title = titleOf(abs.body).replace(/^\[[^\]]+\]\s*/, '');
    writeFileSync(join(dir, file), `${title}\n${link}\n\n${pdf.body}\n`);
    return { file, kind: 'paper', url: link, title };
  }
  const file = `arxiv-${id.replace(/[^\w.]+/g, '-')}-abstract.txt`;
  const title = titleOf(abs.body).replace(/^\[[^\]]+\]\s*/, '');
  writeFileSync(join(dir, file), `${title}\n${link}\n(only the abstract page could be read)\n\n${paperText(abs.body.match(/<blockquote class="abstract[\s\S]*?<\/blockquote>/i)?.[0] ?? abs.body)}\n`);
  return { file, kind: 'paper', url: link, title: `${title} (abstract)` };
}

const isText = (file) => {
  if (statSync(file).size > 2e6) return false;
  const [start, f] = [Buffer.alloc(8192), openSync(file, 'r')];
  try { return !start.subarray(0, readSync(f, start)).includes(0); } finally { closeSync(f); }
};

/** Only text can be quoted, so only text is kept: no history, pictures or builds (they were four fifths of the space).
 *  No links either: one could lead to a file that isn't the repository's. */
export function onlyText(folder) {
  for (const x of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, x.name);
    if (x.isDirectory() && x.name !== '.git') onlyText(path);
    else if (!x.isFile() || !isText(path)) rmSync(path, { recursive: true, force: true });
  }
}

/** A public repository at one commit. A private one can't be cloned without a login, and is refused on purpose: what is
 *  quoted here is published. */
function repository(dir, owner, name, at) {
  const folder = `${owner}-${name}`.toLowerCase();
  const to = join(dir, folder);
  const known = readIndex(dir).find((s) => s.file === `${folder}/`);
  if (known) return { file: known.file, kind: known.kind, repo: known.repo, title: known.title };
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1', GIT_ASKPASS: 'true', GIT_LITERAL_PATHSPECS: '1' };
  const git = (args, more = {}) => {
    const r = spawnSync('git', ['-c', 'credential.helper=', ...args], { stdio: 'pipe', timeout: 240000, maxBuffer: 1 << 28, detached: true, env, ...more });
    if (r.error) try { process.kill(-r.pid, 'SIGKILL'); } catch { /* nothing it started is left */ }   // or a download would go on without it
    return r;
  };
  if (!existsSync(to)) {
    const url = `https://github.com/${owner}/${name}`;
    const r = git(['clone', '--quiet', '--no-checkout', '--depth', '1', '--filter=blob:limit=400k', url, to]);
    if (r.status !== 0) {
      rmSync(to, { recursive: true, force: true });
      return { error: `${url}: ${String(r.stderr).trim().split('\n').at(-1) || 'could not be cloned'}` };
    }
    if (at && /^[0-9a-f]{7,40}$/i.test(at)) {
      git(['-C', to, 'fetch', '--quiet', '--depth', '1', 'origin', at]);
      git(['-C', to, 'update-ref', '--no-deref', 'HEAD', at]);
    }
    // Checking everything out would fetch the big files after all, one repository had nine gigabytes of them.
    const here = { env: { ...env, GIT_NO_LAZY_FETCH: '1' } };
    const absent = new Set(String(git(['-C', to, 'rev-list', '--objects', '--missing=print', 'HEAD'], here).stdout).split('\n').filter((l) => l.startsWith('?')).map((l) => l.slice(1).trim()));
    const files = String(git(['-C', to, 'ls-tree', '-r', '-z', 'HEAD'], here).stdout).split('\0').map((l) => /^100\d+ blob ([0-9a-f]+)\t([\s\S]+)$/.exec(l)).filter((m) => m && !absent.has(m[1]));
    git(['-C', to, 'checkout', '--quiet', 'HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], { ...here, input: files.map((m) => m[2]).join('\0') });
  }
  const commit = execFileSync('git', ['-C', to, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  onlyText(to);
  return { file: `${folder}/`, kind: 'repository', repo: `${owner}/${name}@${commit}`, title: `${owner}/${name}` };
}

export async function keep(dir, url) {
  const known = readIndex(dir).find((s) => s.asked === url);
  if (known) return known;
  if (/^http:/i.test(url)) {   // a book may only link to https pages; better to hear it now than when the book is drawn
    const safe = await keep(dir, url.replace(/^http:/i, 'https:'));
    return safe.error ? { error: `${url}: it doesn't open over https, which a book's sources have to; find the same text somewhere that does` } : safe;
  }
  const { hostname, pathname } = new URL(url);
  const paper = /(?:arxiv\.org\/(?:abs|pdf|html)|huggingface\.co\/papers|ar5iv[\w.]*\/html)\/(\d{4}\.\d{4,5}|[a-z-]+\/\d{7})/i.exec(url)?.[1];
  const [owner, name, view, at] = hostname === 'github.com' ? pathname.split('/').filter(Boolean) : [];
  let kept;
  if (paper) kept = await arxiv(dir, paper);
  else if (owner && name && (!view || ['tree', 'blob', 'commit'].includes(view))) kept = repository(dir, owner, name.replace(/\.git$/, ''), at);
  else {
    const r = await get(url);
    if (!r.body) return { error: `${url}: ${r.status}` };
    if (r.type === 'application/pdf') {
      if (r.body.replace(/\[page \d+\]/g, '').trim().length < 400) return { error: `${url}: a PDF of pictures, with no text in it` };
      const file = `${nameFor(url)}.txt`;
      const title = r.body.split('\n').map((l) => l.trim()).find((l) => l.length > 8 && !/^\[page/.test(l))?.slice(0, 120) ?? url.split('/').at(-1);
      writeFileSync(join(dir, file), `${title}\n${url}\n\n${r.body}\n`);
      kept = { file, kind: 'pdf', url, title };
      write(join(dir, 'index.json'), [...readIndex(dir), { asked: url, ...kept }]);
      return kept;
    }
    if (/octet-stream|image|audio|video/.test(r.type)) return { error: `${url}: ${r.type} can't be read as text; look for an HTML version` };
    const html = /html/.test(r.type) || /^\s*<(!doctype|html)/i.test(r.body);
    const main = html ? (r.body.match(/<(main|article)[\s>][\s\S]*<\/\1>/i)?.[0] ?? r.body) : r.body;
    const text = html ? paperText(main) : r.body;
    if (text.length < 400) return { error: `${url}: the page has no text without a browser` };
    const file = `${nameFor(url)}.txt`;
    const title = html ? titleOf(r.body) : url.split('/').at(-1);
    writeFileSync(join(dir, file), `${title}\n${url}\n\n${text}\n`);
    kept = { file, kind: 'page', url, title };
  }
  if (!kept.error) write(join(dir, 'index.json'), [...readIndex(dir), { asked: url, ...kept }]);
  return kept;
}

async function main() {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--into');
  const [, into] = at >= 0 ? argv.splice(at, 2) : [];
  if (!into || !argv.length) {
    console.error('usage: node generator/source-text.mjs --into <dir> <url> [<url> …]');
    process.exit(2);
  }
  const dir = resolve(into);
  mkdirSync(dir, { recursive: true });
  for (const url of argv) {
    let kept;
    try { kept = await keep(dir, url); } catch (e) { kept = { error: `${url}: ${String(e.message).slice(0, 160)}` }; }
    if (kept.error) console.log(`not kept: ${kept.error}`);
    else console.log(`${relative(process.cwd(), join(dir, kept.file))}  ${kept.title}${kept.repo ? ` (commit ${kept.repo.split('@')[1].slice(0, 8)})` : ` (${Math.round(readFileSync(join(dir, kept.file), 'utf8').length / 1000)}k characters)`}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
