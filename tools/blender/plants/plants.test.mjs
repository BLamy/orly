// The plant models against what the shelf asks of them. Run with `npm run test:shelf`.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PLANT_SHAPES, POTS, VARIANTS, plantChoice } from '../../../apps/bookshelf/src/shelf-decor/plants.ts';

const shelf = new URL('../../../apps/bookshelf/src/shelf-decor/', import.meta.url);
const KINDS = Object.keys(PLANT_SHAPES);
const MODELS = [...KINDS, 'pots'];

/** A plant and its pot together. */
const MOST_TRIANGLES = 25_000;
/** All the models, as served. */
const MOST_BYTES = 1.5 * 1024 * 1024;

function read(name) {
  const bytes = readFileSync(new URL(`models/${name}.glb`, shelf));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const length = bytes.readUInt32LE(12);
  return { bytes, gltf: JSON.parse(bytes.subarray(20, 20 + length)), binary: bytes.subarray(28 + length) };
}

function triangles(gltf, node) {
  const own = node.mesh === undefined ? 0 : gltf.meshes[node.mesh].primitives.reduce((sum, p) => sum + gltf.accessors[p.indices].count / 3, 0);
  return own + (node.children ?? []).reduce((sum, child) => sum + triangles(gltf, gltf.nodes[child]), 0);
}

const named = (gltf, pattern) => gltf.nodes.filter((node) => pattern.test(node.name));

test('there is a model for every plant, with every version the shelf can pick', () => {
  assert.deepEqual(readdirSync(new URL('models/', shelf)).filter((f) => f.endsWith('.glb')).sort(), MODELS.map((m) => `${m}.glb`).sort());
  for (const kind of KINDS) assert.equal(named(read(kind).gltf, /^Foliage\d+$/).length, VARIANTS[kind], kind);
  assert.equal(named(read('pots').gltf, /^Pot\d+$/).length, POTS);
});

test('every mesh decodes and every picture is a plain WebP', async () => {
  await MeshoptDecoder.ready;
  for (const name of MODELS) {
    const { gltf, binary } = read(name);
    for (const view of gltf.bufferViews) {
      const packed = view.extensions?.EXT_meshopt_compression;
      if (!packed) continue;
      const out = new Uint8Array(packed.count * packed.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, packed.count, packed.byteStride, binary.subarray(packed.byteOffset, packed.byteOffset + packed.byteLength), packed.mode, packed.filter);
    }
    assert(gltf.images.length >= 1, `${name} has no picture`);
    for (const image of gltf.images) {
      assert.equal(image.mimeType, 'image/webp');
      const { byteOffset } = gltf.bufferViews[image.bufferView];
      assert.equal(binary.toString('ascii', byteOffset, byteOffset + 4), 'RIFF');
    }
  }
});

test('the pictures in the models are the ones in art/', () => {
  const art = new URL('art/', import.meta.url);
  const painted = new Map(readdirSync(art).filter((f) => f.endsWith('.webp')).map((f) => [f, readFileSync(new URL(f, art))]));
  const used = new Set();
  for (const name of MODELS) {
    const { gltf, binary } = read(name);
    for (const image of gltf.images) {
      const { byteOffset = 0, byteLength } = gltf.bufferViews[image.bufferView];
      const bytes = binary.subarray(byteOffset, byteOffset + byteLength);
      const match = [...painted].find(([, picture]) => picture.equals(bytes));
      assert(match, `${name}.glb carries a picture that is not in art/: rebuild it (see README.md)`);
      used.add(match[0]);
    }
  }
  assert.deepEqual([...painted.keys()].filter((f) => !used.has(f)), [], 'painted but in no model');
});

test('every part says how it sways, and painted leaves are cut out rather than blended', () => {
  for (const kind of KINDS) {
    const { gltf } = read(kind);
    for (const mesh of gltf.meshes) {
      for (const primitive of mesh.primitives) assert(primitive.attributes.TEXCOORD_1 !== undefined, `${kind} has a part with no sway`);
    }
  }
  for (const kind of ['monstera', 'pothos', 'hearts']) {
    const leaves = read(kind).gltf.materials.filter((m) => m.name.startsWith('Foliage'));
    assert(leaves.length > 0);
    for (const material of leaves) assert.equal(material.alphaMode, 'MASK', kind);
  }
});

test('the models stay small', () => {
  const pots = read('pots').gltf;
  const biggestPot = Math.max(...named(pots, /^Pot\d+$/).map((pot) => triangles(pots, pot)));
  for (const kind of KINDS) {
    const { gltf } = read(kind);
    for (const version of named(gltf, /^Foliage\d+$/)) {
      const count = triangles(gltf, version) + biggestPot;
      assert(count <= MOST_TRIANGLES, `${kind} ${version.name} takes ${count} triangles`);
    }
  }
  const total = MODELS.reduce((sum, name) => sum + read(name).bytes.length, 0);
  assert(total <= MOST_BYTES, `all models: ${total} bytes`);
});

test('a seed always grows the same plant, and plants differ', () => {
  for (const kind of KINDS) {
    const seeds = Array.from({ length: 200 }, (_, i) => i - 100);
    for (const seed of seeds) {
      const choice = plantChoice(seed, kind);
      assert.deepEqual(choice, plantChoice(seed, kind));
      assert(choice.pot >= 0 && choice.pot < POTS);
      assert(choice.variant >= 0 && choice.variant < VARIANTS[kind]);
    }
    assert.equal(new Set(seeds.map((seed) => plantChoice(seed, kind).pot)).size, POTS, `${kind} never gets some pot`);
  }
  assert(new Set(KINDS.map((kind) => plantChoice(0, kind).pot)).size > 1, 'one seed, one pot for every kind');
});

test('three.js is only fetched once a plant is about to be seen', () => {
  const spot = readFileSync(new URL('ShelfPlant.tsx', shelf), 'utf8');
  assert.match(spot, /import\('\.\/drawPlants'\)/);
  assert.doesNotMatch(spot, /^import (?!type ).*(three|drawPlants)/m);
  assert.doesNotMatch(readFileSync(new URL('plants.ts', shelf), 'utf8'), /^import/m);
  assert(existsSync(new URL('drawPlants.ts', shelf)));
});
