// Run with `npm run test:engine`.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const { outputFiles } = await esbuild.build({
  entryPoints: [fileURLToPath(new URL('./recording.ts', import.meta.url))],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { holdRecording } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

/** What the browser was asked for, and which local copies are still around. */
let requests;
let copies;
/** how the host answers */
let answer;
beforeEach(() => {
  requests = [];
  copies = new Set();
  answer = async () => new Response('sound');
});
globalThis.fetch = (url, options) => {
  requests.push({ url, ...options });
  return answer(options.signal);
};
URL.createObjectURL = () => {
  const address = `blob:${copies.size + requests.length}`;
  copies.add(address);
  return address;
};
URL.revokeObjectURL = (address) => copies.delete(address);

const aMoment = () => new Promise((resolve) => setTimeout(resolve, 5));

test('a recording is fetched whole, once, and let go of when nobody needs it', async () => {
  const player = holdRecording('/a.mp3');
  const preloader = holdRecording('/a.mp3');
  const src = await player.src;
  assert.match(src, /^blob:/);
  assert.equal(await preloader.src, src);
  assert.equal(requests.length, 1);
  assert.equal(new Headers(requests[0].headers).has('range'), false);

  preloader.release();
  await aMoment();
  assert.equal(copies.has(src), true, 'the player still has it');
  player.release();
  await aMoment();
  assert.equal(copies.size, 0);
});

test('what was fetched ahead is handed over, not fetched again', async () => {
  const preloader = holdRecording('/b.mp3');
  const src = await preloader.src;
  // React lets go of the old before it sets up the new.
  preloader.release();
  const player = holdRecording('/b.mp3');
  await aMoment();
  assert.equal(await player.src, src);
  assert.equal(copies.has(src), true);
  assert.equal(requests.length, 1);
  player.release();
  await aMoment();
});

test('a download nobody waits for is stopped', async () => {
  answer = (signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  const { src, release } = holdRecording('/c.mp3');
  release();
  await aMoment();
  assert.equal(requests[0].signal.aborted, true);
  await src;
  assert.equal(copies.size, 0);
});

test('a recording that cannot be fetched is left for the <audio> element to report', async () => {
  answer = async () => new Response('gone', { status: 404 });
  const { src, release } = holdRecording('/d.mp3');
  assert.equal(await src, '/d.mp3');
  release();
  await aMoment();
  answer = async () => new Response('sound');
  const again = holdRecording('/d.mp3');
  assert.match(await again.src, /^blob:/, 'and is tried again next time');
  again.release();
});
