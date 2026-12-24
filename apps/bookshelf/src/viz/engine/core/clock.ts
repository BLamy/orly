/**
 * Turns an audio element's clock into one that is smooth enough to animate on.
 *
 * `currentTime` is exact, but browsers refresh it at very different rates:
 * Chromium on nearly every frame, Firefox only every 47 ms or so, which shows
 * as judder on anything that moves. Between readings this clock runs on by
 * itself, and each new reading pulls it gently back into line.
 */

/** Further apart than this and someone seeked, or the tab slept: go to the sound. */
const SNAP = 0.3;
/** Share of the remaining error corrected by each new reading. */
const PULL = 0.1;
/** How far the picture may run ahead of an element that has gone quiet. */
const LEAD = 0.25;

export class MediaClock {
  private time = 0;
  private reading = 0;
  private now = 0;
  private readAt = -Infinity;
  /** false from a start or a seek until the element is seen to move */
  private running = false;

  /** Hold at `time` until the element, now reporting `reading`, starts moving. */
  reset(time: number, reading: number): void {
    this.time = time;
    this.reading = reading;
    this.readAt = -Infinity;
    this.running = false;
  }

  /** The time to draw at `now` (ms). `live` is false while the element has
   *  nothing left to play, so there's no sense in running ahead of it. */
  read(reading: number, now: number, rate = 1, live = true): number {
    const elapsed = (Math.max(0, now - this.now) / 1000) * rate;
    this.now = now;

    if (reading === this.reading) {
      if (this.running && live)
        this.time = Math.max(this.time, Math.min(this.time + elapsed, reading + LEAD));
      return this.time;
    }

    const expected = this.time + elapsed;
    const error = reading - expected;
    if (!this.running || Math.abs(error) > SNAP) this.time = reading;
    else this.time = Math.max(this.time, expected + error * PULL);
    this.reading = reading;
    this.readAt = now;
    this.running = true;
    return this.time;
  }

  /** How long ago the element last moved, in ms. */
  quietFor(now: number): number {
    return now - this.readAt;
  }
}
