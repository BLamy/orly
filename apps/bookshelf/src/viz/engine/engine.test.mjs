// Run with `npm run test:engine`. The engine's logic has no DOM in it, so a
// fake <audio> and a hand-cranked frame loop are enough to test all of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const core = (name) => fileURLToPath(new URL(`./core/${name}.ts`, import.meta.url));
const { outputFiles } = await esbuild.build({
  stdin: {
    contents: ['timeline', 'caption-parts', 'narration', 'clock', 'controller']
      .map((name) => `export * from ${JSON.stringify(core(name))};`)
      .join('\n'),
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { Timeline, captionParts, partStarts, fitToNarration, createNarrationTimeMap, MediaClock, PlaybackController, readsClock } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);

const near = (actual, expected, within = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= within, `${actual} is not within ${within} of ${expected}`);

// ---------------------------------------------------------------- timeline

test('a move that starts during another takes over from wherever the value is', () => {
  const tl = new Timeline();
  const x = tl.channel('x', 0);
  tl.tween(x, 10, { at: 0, dur: 10 });
  tl.tween(x, 0, { at: 5, dur: 5 });
  near(tl.sample(5).get(x), 5);
  near(tl.sample(7.5).get(x), 2.5);
  near(tl.sample(10).get(x), 0);
  let last = tl.sample(0).get(x);
  for (let t = 0; t <= 10; t += 0.01) {
    const now = tl.sample(t).get(x);
    assert.ok(Math.abs(now - last) < 0.02, `jumped at ${t}`);
    last = now;
  }
});

test('a move scheduled together with a set starts from the value that was set', () => {
  const tl = new Timeline();
  const x = tl.channel('x', -1);
  tl.set(x, 0, 2);
  tl.tween(x, 1, { at: 2, dur: 1 });
  assert.equal(tl.sample(1.99).get(x), -1);
  assert.equal(tl.sample(2).get(x), 0);
  near(tl.sample(2.5).get(x), 0.5);
});

test('sampling one moment never changes a moment sampled earlier', () => {
  const tl = new Timeline();
  const cam = tl.channel('cam', { x: 0, y: [0, 0] });
  tl.tween(cam, { x: 10, y: [10, 20] }, { at: 0, dur: 10 });
  const early = tl.sample(1);
  const value = early.get(cam);
  tl.sample(9).get(cam);
  assert.deepEqual(value, { x: 1, y: [1, 2] });
  assert.deepEqual(early.get(cam), { x: 1, y: [1, 2] });
});

test('still() is only claimed when nothing on screen changes', () => {
  const tl = new Timeline();
  const x = tl.channel('x', 0);
  const y = tl.channel('y', 0);
  tl.tween(x, 1, { at: 1, dur: 1 });
  tl.set(y, 1, 4);
  tl.tween(x, 2, { at: 6, dur: 0.5 });
  tl.caption({ at: 7, dur: 2, text: 'hello' });
  tl.hold(9, 3);
  const picture = (t) => {
    const s = tl.sample(t);
    return JSON.stringify([s.get(x), s.get(y), s.captions.filter((c) => c.u > 0)]);
  };
  let still = 0;
  for (let a = 0; a <= 12; a += 0.05)
    for (const b of [a + 0.016, a + 0.3, a + 1.5]) {
      if (!tl.still(a, b)) continue;
      still++;
      assert.equal(picture(a), picture(b), `${a} and ${b} differ`);
    }
  assert.ok(still > 300, 'most of this timeline is still');
  assert.equal(tl.still(3.99, 4), false, 'a set takes effect on time');
  assert.equal(tl.still(4, 5.9), true);
  assert.equal(tl.still(7, 7.3), false, 'a caption is fading in');
  assert.equal(tl.still(7, 7.3, true), true, 'but the stage is still');
});

test('an edit is visible to the next sample', () => {
  const tl = new Timeline();
  const x = tl.channel('x', 0);
  tl.tween(x, 1, { at: 1, dur: 1 });
  assert.equal(tl.duration, 2);
  assert.equal(tl.still(3, 4), true);
  tl.updateKeyframe(tl.describe().channels[0].keys[0].id, { at: 3, dur: 2 });
  assert.equal(tl.duration, 5);
  assert.equal(tl.still(3, 4), false);
  near(tl.sample(4).get(x), 0.5);
  tl.resetOverrides();
  assert.equal(tl.duration, 2);
  assert.equal(tl.sample(2).get(x), 1);
});

test('a scene that reads the time itself is noticed', () => {
  const tl = new Timeline();
  tl.hold(0, 5);
  const state = tl.sample(1);
  assert.equal(readsClock(state), false);
  assert.equal(state.t, 1);
  assert.equal(readsClock(state), true);
});

// --------------------------------------------------------------- narration

/** Two captions at 1 s and 5 s; `x` and `y` move together on the second. */
function scene() {
  const tl = new Timeline();
  const x = tl.channel('x', 0);
  const y = tl.channel('y', 0);
  tl.caption({ at: 1, dur: 3, text: 'first' });
  tl.caption({ at: 5, dur: 3, text: 'second' });
  tl.tween(x, 1, { at: 5, dur: 2 });
  tl.tween(y, 1, { at: 5, dur: 2 });
  tl.hold(8, 2);
  return { tl, x, y };
}

test('a fitted scene lasts as long as its recording and hits every cue', () => {
  const { tl, x } = scene();
  const view = fitToNarration(tl, { cues: [0.5, 12], duration: 30 });
  assert.equal(view.duration, 30);
  assert.deepEqual(view.beats, [0.5, 12]);
  assert.equal(view.sample(11.9).get(x), 0);
  assert.equal(view.sample(12).get(x), 0);
  assert.ok(view.sample(12.2).get(x) > 0);
  assert.equal(view.sample(30).get(x), 1);
  const at = (t) => view.sample(t).captions.filter((c) => c.u > 0).map((c) => c.text);
  assert.deepEqual(at(0.4), []);
  assert.deepEqual(at(1), ['first']);
  assert.deepEqual(at(11.5), ['first'], 'stays up until the next line');
  assert.deepEqual(at(12.5), ['second']);
  assert.deepEqual(at(29), ['second']);
});

test('fitting never edits the scene, so it can be shared', () => {
  const { tl } = scene();
  const before = JSON.stringify([tl.describe(), tl.duration, tl.version]);
  const long = fitToNarration(tl, { cues: [0.5, 12], duration: 30 });
  const short = fitToNarration(tl, { cues: [0.2, 1], duration: 3 });
  for (let t = 0; t < 30; t += 0.5) [long, short].forEach((view) => view.sample(t));
  assert.equal(JSON.stringify([tl.describe(), tl.duration, tl.version]), before);
  assert.equal(long.duration, 30);
  assert.equal(short.duration, 3);
});

test('things timed together stay together, however hard a scene is stretched', () => {
  const { tl, x, y } = scene();
  const view = fitToNarration(tl, { cues: [0.1, 0.4], duration: 40 });
  for (let t = 0; t <= 40; t += 0.1) {
    const s = view.sample(t);
    assert.equal(s.get(x), s.get(y));
  }
});

test('a fitted scene knows when it is still, in its own time', () => {
  const { tl } = scene();
  const view = fitToNarration(tl, { cues: [0.5, 12], duration: 30 });
  assert.equal(view.still(2, 11), true);
  assert.equal(view.still(11, 12.5), false);
  assert.equal(view.still(22, 29), true);
});

test('a fitted scene follows edits to the original', () => {
  const { tl, x } = scene();
  const view = fitToNarration(tl, { cues: [0.5, 12], duration: 30 });
  view.sample(1);
  const { id } = tl.describe().channels.find((c) => c.key === 'x').keys[0];
  tl.updateKeyframe(id, { at: 1, dur: 0.1 });
  assert.equal(view.sample(5).get(x), 1);
});

test('without a recorded length the ending keeps the pace of the rest', () => {
  const { tl } = scene();
  near(createNarrationTimeMap(tl, { cues: [1, 10] }).playbackDuration, 20);
  near(fitToNarration(tl, { cues: [] }).duration, 10);
});

test('missing and out-of-order cues are skipped, not fatal', () => {
  const { tl } = scene();
  const map = createNarrationTimeMap(tl, { cues: [NaN, 6], duration: 12 });
  near(map.toSource(6), 5);
  near(map.toPlayback(map.toSource(9)), 9);
  assert.equal(fitToNarration(tl, { cues: [NaN, 6], duration: 12 }).beats.length, 2);
});

// ---------------------------------------------------------- caption pieces

const LONG = "V-JEPA, a video model run on single pictures, outlines a room's parts. A match score measures overlap with the right labels. It scores 43 out of 100 when the room is upright, and 29 once it's tilted.";

test('a long caption is cut where a reader would pause, and nothing is lost', () => {
  assert.deepEqual(captionParts(LONG), [
    "V-JEPA, a video model run on single pictures, outlines a room's parts.",
    'A match score measures overlap with the right labels.',
    "It scores 43 out of 100 when the room is upright, and 29 once it's tilted.",
  ]);
  assert.deepEqual(captionParts('Short enough.'), ['Short enough.']);
  assert.deepEqual(captionParts(''), ['']);
  const words = 'one two three four five six seven eight nine ten eleven twelve '.repeat(6).trim();
  const parts = captionParts(words, 40);
  assert.equal(parts.join(' '), words);
  assert.ok(parts.every((p) => p.length <= 40));
  // A word that is longer than a piece still gets shown.
  assert.equal(captionParts(`see ${'x'.repeat(200)} there`).join(' ').length, 210);
});

test('pieces start with their first word, or share the time when no words are known', () => {
  const parts = ['One two.', 'Three four five.'];
  assert.deepEqual(partStarts(parts, { at: 10, dur: 5 }, [10, 10.4, 12, 12.5, 13]), [10, 12]);
  const [, guess] = partStarts(parts, { at: 10, dur: 5 });
  assert.ok(guess > 11 && guess < 12.5, String(guess));
  assert.deepEqual(partStarts(parts, { at: 10, dur: 5 }, [10, 10.4]), partStarts(parts, { at: 10, dur: 5 }), 'word times that do not match are ignored');
});

test('a fitted scene says which piece is being spoken, and is redrawn when that changes', () => {
  const tl = new Timeline();
  const words = LONG.split(' ');
  tl.caption({ at: 0, dur: 20, text: LONG, words: words.map((_, i) => i * 0.4) });
  const view = fitToNarration(tl, { cues: [0], duration: 20 });
  const at = (t) => view.sample(t).captions[0];
  assert.equal(at(1).parts[at(1).part].startsWith('V-JEPA'), true);
  const second = words.indexOf('A') * 0.4;
  assert.equal(at(second - 0.01).part, 0);
  assert.equal(at(second).part, 1);
  assert.equal(at(19).part, 2);
  assert.equal(view.still(1, second - 0.1), true);
  assert.equal(view.still(second - 0.01, second), false);
  assert.equal(view.still(second, second + 0.02), false);
  assert.equal(view.still(second + 0.1, second + 0.5), true);
});

// ------------------------------------------------------------- audio clock

const FRAME = 1000 / 60;

test('a clock that is only refreshed every 47 ms still moves evenly', () => {
  const clock = new MediaClock();
  clock.reset(0, 0);
  const steps = [];
  let last = 0;
  for (let i = 1; i <= 600; i++) {
    const now = i * FRAME;
    const reading = Math.floor(now / 47) * 0.047;
    const t = clock.read(reading, now);
    if (i > 60) steps.push((t - last) * 1000);
    last = t;
    assert.ok(Math.abs(t - now / 1000) < 0.06, 'stays with the sound');
  }
  const worst = Math.max(...steps.map((step) => Math.abs(step - FRAME)));
  assert.ok(worst < 5, `worst step was ${worst.toFixed(1)} ms off`);
});

test('the clock holds until the sound moves, and again when it runs dry', () => {
  const clock = new MediaClock();
  clock.reset(10, 10);
  assert.equal(clock.read(10, 1000), 10);
  assert.equal(clock.read(10, 1500), 10, 'waiting for the first sound');
  near(clock.read(10.02, 1516), 10.02);
  let t = 10.02;
  for (let now = 1532; now < 4000; now += 16) {
    const next = clock.read(10.02, now);
    assert.ok(next >= t);
    t = next;
  }
  assert.ok(t <= 10.02 + 0.25 + 1e-9, 'never far ahead of the sound');
  assert.ok(clock.quietFor(4000) > 2000);
});

test('the clock follows a seek at once', () => {
  const clock = new MediaClock();
  clock.reset(0, 0);
  clock.read(0.02, 20);
  clock.read(0.04, 40);
  assert.equal(clock.read(42, 60), 42);
  assert.equal(clock.read(3, 80), 3);
});

// -------------------------------------------------------------- controller

/** Frames that only happen when a test says so. */
class Frames {
  time = 1000;
  queue = new Map();
  id = 0;
  now = () => this.time;
  request = (fn) => (this.queue.set(++this.id, fn), this.id);
  cancel = (id) => void this.queue.delete(id);
  step(ms) {
    this.time += ms;
    const due = [...this.queue.values()];
    this.queue.clear();
    due.forEach((fn) => fn(this.time));
  }
}

const refusal = (name) => Object.assign(new Error(name), { name });

/** As much of an <audio> element as matters here. */
class FakeAudio {
  duration = 60;
  paused = true;
  seeking = false;
  readyState = 4;
  playbackRate = 1;
  muted = false;
  /** names of errors for the coming play() calls; null lets one through */
  refusals = [];
  /** Chromium's rule for <audio>: not a note before a tap, muted or not */
  needsTap = false;
  starved = false;
  error = null;
  /** where a jump trips the decoder: [from, to] in seconds */
  deadSpots = [];
  /** how often the file was opened again */
  loads = 0;
  listeners = new Map();
  position = 0;
  get currentTime() {
    return this.position;
  }
  set currentTime(t) {
    this.position = t;
    this.emit('seeking');
    if (this.deadSpots.some(([from, to]) => t >= from && t < to)) this.fail(3);
  }
  /** Broken from now on, and the browser says so a moment later. */
  fail(code) {
    this.error = { code };
    queueMicrotask(() => this.emit('error'));
  }
  load() {
    this.loads++;
    this.error = null;
    this.position = 0;
    this.paused = true;
    this.playbackRate = 1;
  }
  get ended() {
    return this.position >= this.duration;
  }
  addEventListener(type, fn) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  removeEventListener(type, fn) {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((f) => f !== fn));
  }
  emit(type) {
    (this.listeners.get(type) ?? []).forEach((fn) => fn());
  }
  async play() {
    const error = this.refusals.shift();
    if (this.needsTap) throw refusal('NotAllowedError');
    if (error && !(error === 'NotAllowedError' && this.muted)) throw refusal(error);
    if (this.error) throw refusal('NotSupportedError');
    if (this.ended) this.position = 0;
    if (!this.paused) return;
    this.paused = false;
    this.emit('play');
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.emit('pause');
  }
  advance(ms) {
    if (this.paused || this.starved || this.error) return;
    this.position = Math.min(this.duration, this.position + ms / 1000);
    if (!this.ended) return;
    this.paused = true;
    this.emit('pause');
    this.emit('ended');
  }
}

const settle = () => new Promise((resolve) => setImmediate(resolve));

function player({ duration = 10, audio } = {}) {
  const tl = new Timeline();
  const x = tl.channel('x', 0);
  tl.tween(x, 1, { at: 1, dur: 1 });
  tl.caption({ at: 3, dur: 2, text: 'line' });
  tl.hold(0, duration);
  const frames = new Frames();
  const controller = new PlaybackController(tl, frames);
  if (audio) controller.setMedia(audio, audio.whenRefused);
  const run = (ms) => {
    for (let left = ms; left > 0.001; left -= FRAME) {
      audio?.advance(FRAME);
      frames.step(FRAME);
    }
  };
  return { controller, tl, x, frames, run, at: () => controller.getSnapshot() };
}

test('plays to the end on its own clock, and again from the start', async () => {
  const { controller, run, at } = player();
  assert.equal(at().status, 'paused');
  await controller.play();
  assert.equal(at().status, 'playing');
  run(4000);
  near(at().t, 4, 0.1);
  run(7000);
  assert.equal(at().status, 'ended');
  assert.equal(at().t, 10);
  controller.toggle();
  run(1000);
  near(at().t, 1, 0.1);
  assert.equal(at().status, 'playing');
});

test('looping goes round instead of ending', async () => {
  const { controller, run, at } = player({ duration: 6 });
  controller.setLooping(true);
  await controller.play();
  run(8000);
  assert.equal(at().status, 'playing');
  near(at().t, 2, 0.2);
});

test('the picture is only drawn again when it changes, while the time keeps ticking', async () => {
  const { controller, run, at } = player();
  await controller.play();
  run(100);
  const before = at();
  run(600);
  assert.equal(at().state, before.state, 'nothing moves in the first second');
  assert.ok(at().t > before.t + 0.5);
  run(500);
  assert.notEqual(at().state, before.state);
});

test('captions come and go without the stage being drawn again', async () => {
  const { controller, run, at } = player();
  await controller.play();
  run(2500);
  const { state } = at();
  const fades = new Set();
  for (let i = 0; i < 60; i++) {
    run(FRAME);
    fades.add(at().captions[0]?.u);
  }
  assert.ok(fades.size > 15, 'the caption fades in smoothly');
  assert.equal(at().state, state);
});

test('a scene that reads the time is drawn on every frame', async () => {
  const { controller, run, at } = player();
  await controller.play();
  void at().state.t;
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    run(FRAME);
    void at().state.t;
    seen.add(at().state);
  }
  assert.equal(seen.size, 10);
});

test('returning to a sleeping tab does not skip ahead', async () => {
  const { controller, run, frames, at } = player();
  await controller.play();
  run(500);
  frames.step(8000);
  assert.ok(at().t < 0.7);
});

test('pressing play before the scene has loaded starts it when it arrives', async () => {
  const audio = new FakeAudio();
  const { tl, frames, run } = player();
  const waiting = new PlaybackController(new Timeline(), frames);
  waiting.setMedia(audio);
  await waiting.play();
  assert.equal(waiting.getSnapshot().status, 'buffering');
  assert.equal(audio.paused, true, 'the voice waits for the picture');
  waiting.setTimeline(tl);
  await settle();
  assert.equal(audio.paused, false);
  audio.advance(16);
  run(16);
  assert.equal(waiting.getSnapshot().status, 'playing');
});

test('a scene whose recording is still being fetched holds its first frame', async () => {
  const audio = new FakeAudio();
  const { controller, tl, run, at } = player();
  controller.setAwaiting(true);
  await controller.play();
  run(1000);
  assert.equal(at().status, 'buffering');
  assert.equal(at().t, 0);
  controller.seek(4);
  run(500);
  assert.equal(at().t, 4, 'but it can be scrubbed');
  controller.setAwaiting(false);
  controller.setMedia(audio);
  await settle();
  near(audio.currentTime, 4, 0.05);
  audio.advance(1000);
  run(FRAME);
  assert.equal(at().status, 'playing');
  near(at().t, 5, 0.1);

  // The next chapter, on the same element.
  controller.setMedia(null);
  controller.setAwaiting(true);
  controller.setTimeline(fitToNarration(tl, { duration: 8 }));
  run(1000);
  assert.equal(audio.paused, true);
  assert.equal(at().status, 'buffering');
  assert.equal(at().t, 0);
  controller.setAwaiting(false);
  controller.setMedia(audio);
  await settle();
  assert.equal(audio.paused, false);
  assert.equal(audio.currentTime, 0);
});

test('a pause while the recording is being fetched wins', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player();
  controller.setAwaiting(true);
  await controller.play();
  controller.pause();
  controller.setAwaiting(false);
  controller.setMedia(audio);
  await settle();
  run(500);
  assert.equal(at().status, 'paused');
  assert.equal(audio.paused, true);
});

test('changing scenes mid-sentence waits, sound and all, for the next one to load', async () => {
  const audio = new FakeAudio();
  const { controller, tl, run, at } = player({ audio });
  await controller.play();
  run(2000);
  controller.setTimeline(new Timeline());
  // A browser reports the time once more when an element changes file.
  audio.emit('timeupdate');
  run(1000);
  assert.equal(at().status, 'buffering');
  assert.equal(at().t, 0);
  assert.equal(audio.paused, true);
  assert.equal(audio.currentTime, 0);
  controller.setTimeline(tl);
  await settle();
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 1, 0.1);
});

test('the picture waits for the sound, and stops with it', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  audio.starved = true;
  await controller.play();
  run(1000);
  assert.equal(at().status, 'buffering');
  assert.equal(at().t, 0);
  audio.starved = false;
  run(2000);
  assert.equal(at().status, 'playing');
  near(at().t, 2, 0.1);
  audio.starved = true;
  run(1000);
  assert.equal(at().status, 'buffering');
  assert.ok(at().t < 2.4);
});

test('someone else pausing, starting or moving the sound moves the picture too', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(1000);
  audio.pause();
  assert.equal(at().status, 'paused');
  audio.currentTime = 6;
  assert.equal(at().t, 6);
  await audio.play();
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 7, 0.1);
  audio.currentTime = 2;
  run(FRAME);
  near(at().t, 2, 0.1);
});

test('refused sound leaves the player paused, waiting for a tap', async () => {
  const audio = new FakeAudio();
  audio.refusals = ['NotAllowedError'];
  const { controller, run, at } = player({ audio });
  await controller.play();
  assert.equal(at().status, 'paused');
  assert.equal(at().blocked, true);
  await controller.play();
  run(500);
  assert.equal(at().status, 'playing');
  assert.equal(at().blocked, false);
});

test('refused sound can also carry on muted until a tap allows it', async () => {
  const audio = Object.assign(new FakeAudio(), { whenRefused: 'mute', refusals: ['NotAllowedError'] });
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(500);
  assert.equal(at().status, 'playing');
  assert.equal(at().blocked, true);
  assert.equal(audio.muted, true);
  controller.allowSound();
  await settle();
  assert.equal(audio.muted, false);
  assert.equal(at().blocked, false);
  run(500);
  near(at().t, 1, 0.1);
});

test('refused even muted, the picture carries on alone until a tap', async () => {
  const audio = Object.assign(new FakeAudio(), { whenRefused: 'mute', needsTap: true });
  const { controller, run, at } = player({ audio });
  await controller.play();
  audio.emit('loadedmetadata'); // the recording opens after both tries were turned down
  run(1000);
  assert.equal(at().status, 'playing');
  assert.equal(at().blocked, true);
  near(at().t, 1, 0.1);
  audio.needsTap = false;
  controller.allowSound();
  await settle();
  run(500);
  assert.equal(audio.paused, false);
  near(audio.currentTime, 1.5, 0.1);
  near(at().t, 1.5, 0.1);
});

test('turning the sound off and on again counts as that tap', async () => {
  const audio = Object.assign(new FakeAudio(), { whenRefused: 'mute', refusals: ['NotAllowedError'] });
  const { controller, at } = player({ audio });
  await controller.play();
  controller.setMuted(true);
  assert.equal(audio.muted, true);
  controller.setMuted(false);
  await settle();
  assert.equal(audio.muted, false);
  assert.equal(at().blocked, false);
});

test('turning on sound that was refused while it was off', async () => {
  const audio = Object.assign(new FakeAudio(), { whenRefused: 'mute', needsTap: true });
  const { controller, run, at } = player({ audio });
  controller.setMuted(true);
  await controller.play();
  run(1000);
  assert.equal(at().status, 'playing');
  audio.needsTap = false; // the tap on the sound button
  controller.setMuted(false);
  await settle();
  run(500);
  assert.equal(audio.muted, false);
  assert.equal(audio.paused, false);
  near(audio.currentTime, 1.5, 0.1);
  near(at().t, 1.5, 0.1);
});

test('an element muted by someone else stays muted', async () => {
  const audio = new FakeAudio();
  const { controller, at } = player({ audio });
  audio.muted = true;
  audio.refusals = ['NotAllowedError'];
  await controller.play();
  assert.equal(audio.muted, true);
  assert.equal(at().blocked, false, 'a muted start is always allowed');
});

test('a recording that cannot be played leaves a silent picture, not a stuck one', async () => {
  const audio = new FakeAudio();
  audio.refusals = ['NotSupportedError'];
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(2000);
  assert.equal(at().status, 'playing');
  near(at().t, 2, 0.1);
});

test('a recording that breaks halfway leaves a silent picture too', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(2000);
  audio.starved = true;
  audio.emit('error');
  run(2000);
  assert.equal(at().status, 'playing');
  assert.equal(at().broken, true);
  near(at().t, 4, 0.1);
  controller.setMedia(null);
  assert.equal(at().broken, false, 'that was about the recording before');
});

test('a jump that trips the decoder goes on just past that spot, with sound', async () => {
  const audio = new FakeAudio();
  audio.deadSpots = [[5, 5.03]];
  audio.playbackRate = 1.5;
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(1000);
  controller.seek(5.01);
  await settle();
  assert.equal(audio.loads, 1);
  assert.equal(audio.error, null);
  assert.equal(at().broken, false);
  assert.equal(audio.playbackRate, 1.5, 'opening it again forgets the speed');
  near(audio.position, 5.07, 0.005);
  run(1000);
  assert.equal(at().status, 'playing');
  assert.equal(audio.paused, false);
  near(audio.position, 6.07, 0.05);
  near(at().t, audio.position, 0.1);
});

test('a jump made with a media key gets past such a spot as well', async () => {
  const audio = new FakeAudio();
  audio.deadSpots = [[5, 5.03]];
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(8000);
  audio.currentTime = 5;
  await settle();
  run(1000);
  assert.equal(at().status, 'playing');
  near(audio.position, 6.06, 0.05);
  near(at().t, 6.06, 0.1);
  for (let i = 0; i < 6; i++) {
    audio.currentTime = 5.01;
    await settle();
    run(400);
  }
  assert.equal(at().broken, false, 'the same spot once more is no reason to give up');
  assert.equal(audio.paused, false);
  near(audio.position, 5.47, 0.05);
});

test('a paused player gets past such a spot as well, and stays paused', async () => {
  const audio = new FakeAudio();
  audio.deadSpots = [[5, 5.03]];
  const { controller, run, at } = player({ audio });
  controller.seek(5);
  await settle();
  assert.equal(at().status, 'paused');
  assert.equal(audio.paused, true);
  near(at().t, 5.06, 0.005);
  await controller.play();
  run(1000);
  assert.equal(audio.paused, false);
  near(at().t, 6.06, 0.1);
});

test('a recording that is broken for good is let go of, and tried again at the next jump', async () => {
  const audio = new FakeAudio();
  audio.deadSpots = [[4, 9]];
  const { controller, run, at } = player({ audio });
  await controller.play();
  controller.seek(5);
  for (let i = 0; i < 8; i++) await settle();
  assert.equal(audio.loads, 3, 'it stops trying');
  assert.equal(at().broken, true);
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 6.18, 0.1);
  controller.seek(2);
  await settle();
  run(1000);
  assert.equal(at().status, 'playing');
  assert.equal(audio.paused, false, 'the sound is back');
  assert.equal(at().broken, false);
  near(audio.position, 3, 0.05);
  near(at().t, 3, 0.1);
});

test('a jump in a recording that never opened leaves the silent picture playing', async () => {
  const audio = new FakeAudio();
  audio.load = () => audio.fail(4);
  audio.fail(4);
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(500);
  controller.seek(5);
  await settle();
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 6, 0.1);
});

test('a recording shorter than its chapter still reaches the end', async () => {
  const audio = new FakeAudio();
  audio.duration = 9.2;
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(9500);
  assert.equal(at().status, 'playing');
  run(1000);
  assert.equal(at().status, 'ended');
  controller.seek(5);
  assert.equal(at().status, 'paused');
  await controller.play();
  run(500);
  near(at().t, 5.5, 0.1);
  assert.equal(audio.paused, false);
});

test('a recording longer than its chapter is stopped at the end', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(10_100);
  assert.equal(at().status, 'ended');
  assert.equal(at().t, 10);
  assert.equal(audio.paused, true);
});

test('a chapter ends in a background tab, where no frames arrive', async () => {
  const audio = new FakeAudio();
  const { controller, at } = player({ audio });
  await controller.play();
  audio.advance(10_050);
  audio.emit('timeupdate');
  assert.equal(at().status, 'ended');
});

test('dragging the slider holds playback and picks it up where it is dropped', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(1000);
  controller.beginScrub();
  assert.equal(at().scrubbing, true);
  for (const t of [4, 7, 5]) {
    controller.seek(t);
    run(100);
    assert.equal(at().t, t);
  }
  controller.endScrub();
  assert.equal(at().scrubbing, false);
  await settle();
  run(1000);
  near(at().t, 6, 0.1);
  controller.beginScrub();
  controller.seek(10);
  controller.endScrub();
  assert.equal(at().status, 'ended');
});

test('dragging back from the end plays on from there', async () => {
  const { controller, run, at } = player();
  await controller.play();
  run(11000);
  assert.equal(at().status, 'ended');
  controller.beginScrub();
  controller.seek(4);
  assert.equal(at().status, 'paused');
  controller.endScrub();
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 5, 0.05);
});

test('touching the slider while the scene loads does not cancel playing it', async () => {
  const { tl, frames, run } = player();
  const waiting = new PlaybackController(new Timeline(), frames);
  await waiting.play();
  waiting.beginScrub();
  waiting.seek(4);
  waiting.endScrub();
  assert.equal(waiting.getSnapshot().status, 'buffering');
  waiting.setTimeline(tl);
  run(500);
  assert.equal(waiting.getSnapshot().status, 'playing');
});

test('a drag while paused stays paused', () => {
  const { controller, at } = player();
  controller.beginScrub();
  controller.seek(3);
  controller.endScrub();
  assert.equal(at().status, 'paused');
  assert.equal(at().t, 3);
});

test('sound turned on halfway joins in halfway', async () => {
  const { controller, frames, run, at } = player();
  await controller.play();
  run(4000);
  const audio = new FakeAudio();
  audio.duration = NaN;
  controller.setMedia(audio, 'mute');
  near(audio.currentTime, 4, 0.1);
  // A browser that forgets where to start once the file turns up.
  audio.position = 0;
  audio.duration = 60;
  audio.emit('loadedmetadata');
  near(audio.currentTime, 4, 0.1);
  await settle();
  for (let i = 0; i < 60; i++) {
    audio.advance(FRAME);
    frames.step(FRAME);
  }
  near(at().t, 5, 0.15);
});

test('letting go of the sound silences it and carries on alone', async () => {
  const audio = new FakeAudio();
  const { controller, run, at } = player({ audio });
  await controller.play();
  run(1000);
  controller.setMedia(null);
  assert.equal(audio.paused, true);
  run(1000);
  assert.equal(at().status, 'playing');
  near(at().t, 2, 0.1);
});

test('pausing during a slow start wins', async () => {
  const audio = new FakeAudio();
  const { controller, at } = player({ audio });
  audio.refusals = ['AbortError'];
  const starting = controller.play();
  controller.pause();
  await starting;
  assert.equal(at().status, 'paused');
  assert.equal(at().blocked, false);
});

test('beats step between captions', () => {
  const { controller, at } = player();
  controller.stepBeat(1);
  assert.equal(at().t, 3);
  controller.stepBeat(1);
  assert.equal(at().t, 10);
  controller.stepBeat(-1);
  controller.stepBeat(-1);
  assert.equal(at().t, 0);
});

test('skipping moves by a few seconds, and stays inside the scene', async () => {
  const { controller, run, at } = player();
  controller.skip(4);
  assert.equal(at().t, 4);
  controller.skip(-5);
  assert.equal(at().t, 0);
  await controller.play();
  run(1000);
  controller.skip(5);
  near(at().t, 6, 0.05);
  controller.skip(5);
  run(FRAME);
  assert.equal(at().status, 'ended');
});

test('an edit redraws the current moment', () => {
  const { controller, tl, x, at } = player();
  tl.subscribe(controller.refresh);
  controller.seek(1.5);
  near(at().state.get(x), 0.5);
  tl.updateKeyframe(tl.describe().channels[0].keys[0].id, { at: 0, dur: 1 });
  assert.equal(at().state.get(x), 1);
  assert.equal(at().version, 1);
});
