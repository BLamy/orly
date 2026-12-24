import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const slug = process.argv[2];
assert.ok(slug, 'Provide a book slug');
const base = process.env.ORLY_PREVIEW_URL || 'http://127.0.0.1:5178';
const blog = fs.readFileSync(path.join(root, `public/generated/${slug}/blog.md`), 'utf8');
const count = (blog.match(/{% viz /g) || []).length;
const browser = await chromium.launch({ headless: true });
const errors = [];

try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/?blog=${slug}`);
  const sections = page.locator('.bp-blog-viz');
  await sections.first().waitFor();
  assert.equal(await sections.count(), count);
  assert.equal(await page.locator('.bp-player').count(), 0);
  // Scenes are only there while they can be seen, so read the post top to bottom.
  for (const section of await sections.all()) {
    await section.scrollIntoViewIfNeeded();
    await section.locator('svg, .bp-blog-viz-error').first().waitFor();
    assert.equal(await page.locator('.bp-blog-viz audio').count(), 0);
    assert.equal(await page.locator('.bp-blog-viz-error').count(), 0);
  }
  assert.equal(errors.length, 0, errors.join('\n'));
  const result = { slug, standaloneBlog: 'passed', liveSections: count, audioElements: 0, pageErrors: errors };
  const evidence = path.join(root, `series/from-rlcd-to-predictive-tab/evidence/${slug}`);
  fs.mkdirSync(evidence, { recursive: true });
  const file = base.startsWith('https:') ? 'live-blog-check.json' : 'blog-check.json';
  fs.writeFileSync(path.join(evidence, file), JSON.stringify(result, null, 2) + '\n');
  console.log(result);
} finally {
  await browser.close();
}
