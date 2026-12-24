import { useEffect, useRef } from 'react';
import type { PlantSpot } from './drawPlants';
import { BLEED } from './plants';

/**
 * A potted plant standing on a shelf board. `width` and `height` are its spot in CSS
 * pixels, with the pot on the bottom edge; `trail` is how far vines may hang below that.
 * Decorative: it never takes the pointer, and the shelf works the same if it cannot be drawn.
 */
export function ShelfPlant({ kind, width, height, seed, trail }: PlantSpot) {
  const ref = useRef<HTMLCanvasElement>(null!);

  useEffect(() => {
    const canvas = ref.current;
    let gone = false;
    let clear = () => {};
    // three.js and the models are only fetched once a plant is about to be seen
    const nearby = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      nearby.disconnect();
      void import('./drawPlants')
        .then(({ growPlant }) => growPlant(canvas, { kind, width, height, seed, trail }, () => !gone))
        .then((done) => {
          if (gone) done();
          else clear = done;
        })
        .catch(() => {}); // offline, say: the spot stays empty
    }, { rootMargin: '80px' });
    nearby.observe(canvas);
    return () => {
      gone = true;
      nearby.disconnect();
      clear();
    };
  }, [kind, width, height, seed, trail]);

  return (
    <canvas
      ref={ref}
      className="shelf-plant"
      aria-hidden="true"
      style={{
        width: width + 2 * BLEED,
        height: height + trail + 2 * BLEED,
        margin: `${-BLEED}px ${-BLEED}px ${-trail - BLEED}px`,
        opacity: 0, // until it is drawn
      }}
    />
  );
}
