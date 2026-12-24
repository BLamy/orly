# Shelf plants

The six plants on the desktop bookcase, and their six pots. `apps/bookshelf/src/shelf-decor/`
pots, lights and moves them (`drawPlants.ts`) and says how much room each wants (`plants.ts`).

## Rebuilding

```sh
bash tools/blender/plants/rebuild.sh           # everything, in under a minute
bash tools/blender/plants/rebuild.sh hearts    # or only the ones named
node tools/blender/plants/art.mjs monstera     # first, if a picture has to change
```

`BLENDER_BIN` overrides `/opt/homebrew/bin/blender` (5.2.1). The scripts are the source and
seed all their chance, so building again gives the same files. The steps:

1. `art.mjs` paints what the models wear into `art/`: leaves with their outlines cut out,
   blades, cactus skin, glazes and soil. `art.json` says where a leaf joins its stalk.
2. `build.py` runs each species' script in Blender and exports a GLB. `common.py` explains the
   shared helpers, and `leaves.py` turns a painted leaf into a curved one on a stalk.
3. `compress.mjs` packs the meshes for three.js's own meshopt decoder. Pictures go in untouched.
4. `plants.test.mjs` checks the result; `npm run test:shelf` runs it too.

## What the shelf relies on

- Groups are named `Foliage0`, `Foliage1`, … (the versions of a plant) and `Pot0` to `Pot5`.
  `VARIANTS` and `POTS` in `plants.ts` say how many there are.
- Every rim is 0.30 in radius and 0.43 high, with soil at 0.375, so any plant fits any pot.
- `Color` darkens or tints a vertex. The second UV set, `Sway`, holds how freely it moves and
  when. A leaf's underside colour is in its material's extras.

## Sizes

| Model | Bytes | Triangles in each version |
| --- | ---: | --- |
| cactus | 227,504 | 3,875 · 4,018 · 10,157 |
| hearts | 98,108 | 3,712 · 3,656 |
| monstera | 140,496 | 2,916 · 2,916 |
| pothos | 199,608 | 7,184 · 7,288 |
| pots | 208,036 | 3,464 · 3,720 · 2,824 · 2,696 · 3,592 · 2,824 |
| snake | 62,012 | 1,936 · 1,936 |
| spider | 114,756 | 4,352 · 5,248 |

About 1 MB in all, fetched only when a plant is about to be seen. The tests allow 1.5 MB, and
25,000 triangles for a plant with its pot.

## Who made them

Blender models: requested **gpt-6-astra**, high effort; the session reported gpt-6-astra.
Pictures, renderer and the final spacing of the string of hearts: Claude Opus 5.6. Nothing
was downloaded: no models, scans or photographs.
