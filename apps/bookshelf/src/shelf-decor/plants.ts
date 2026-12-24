// What the shelf needs to know about its plants before any of them has loaded: which there
// are, the room each wants, and which one a seed grows. Nothing here loads three.js.

export type PlantKind = 'pothos' | 'monstera' | 'hearts' | 'cactus' | 'spider' | 'snake';

/** The spot a plant looks good in, in CSS pixels at the shelf's plant height. */
export interface PlantShape {
  /** The narrowest spot this plant still looks like itself in. */
  minWidth: number;
  /** The spot it was modelled for. */
  idealWidth: number;
  /** Past this it would stand lost in the middle of its spot. */
  maxWidth: number;
  /** Its vines hang over the front edge of the board. */
  trails: boolean;
}

export const PLANT_SHAPES: Record<PlantKind, PlantShape> = {
  pothos: { minWidth: 170, idealWidth: 230, maxWidth: 300, trails: true },
  monstera: { minWidth: 200, idealWidth: 270, maxWidth: 340, trails: false },
  hearts: { minWidth: 160, idealWidth: 210, maxWidth: 270, trails: true },
  cactus: { minWidth: 130, idealWidth: 170, maxWidth: 230, trails: false },
  spider: { minWidth: 190, idealWidth: 260, maxWidth: 330, trails: true },
  snake: { minWidth: 130, idealWidth: 180, maxWidth: 240, trails: false },
};

/** Room for leaves and shadows outside a plant's own spot, on every side. */
export const BLEED = 40;

export const POTS = 6;
/** How many versions of each plant there are to choose from. */
export const VARIANTS: Record<PlantKind, number> = { pothos: 2, monstera: 2, hearts: 2, cactus: 3, spider: 2, snake: 2 };

/** The same seed always grows the same plant, and neighbouring seeds grow unlike ones. */
export function plantChoice(seed: number, kind: PlantKind) {
  // scramble the seed; the kind goes in too, so a pothos and a cactus don't share a pot
  let n = [...kind].reduce((sum, letter) => Math.imul(sum, 31) + letter.charCodeAt(0), seed ^ 0x9e3779b9);
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  n = (n ^ (n >>> 15)) >>> 0;
  return {
    variant: Math.abs(seed) % VARIANTS[kind],
    pot: n % POTS,
    mirror: n & 8 ? -1 : 1,
    turn: (((n >>> 8) % 101) / 100 - 0.5) * 0.28,
    tint: 0.94 + ((n >>> 16) % 13) / 100,
  };
}
