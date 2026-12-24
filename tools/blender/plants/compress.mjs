/** Quantize attributes independently, preserving embedded image buffer views. */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const dir = 'apps/bookshelf/src/shelf-decor/models/';
const report = [];
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const selected = new Set(process.argv.slice(2));
for (const file of readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  const source = readFileSync(dir + file);
  const jsonLength = source.readUInt32LE(12);
  const gltf = JSON.parse(source.subarray(20, 20 + jsonLength));
  if (selected.size === 0 || selected.has(file.slice(0, -4))) {
    const binary = source.subarray(28 + jsonLength);
    const chunks = [];
    const images = new Map();
    let offset = 0;
    let fallback = 0;
    const semantics = new Map();
    for (const mesh of gltf.meshes) {
      for (const primitive of mesh.primitives) {
        for (const [semantic, index] of Object.entries(primitive.attributes))
          semantics.set(index, semantic);
      }
    }
    for (let index = 0; index < gltf.bufferViews.length; index++) {
      const view = gltf.bufferViews[index];
      const accessors = gltf.accessors.map((accessor, i) => ({ accessor, i })).filter(({ accessor }) => accessor.bufferView === index);
      let raw;
      const compressed = view.extensions?.EXT_meshopt_compression;
      if (compressed) {
        raw = Buffer.alloc(compressed.count * compressed.byteStride);
        MeshoptDecoder.decodeGltfBuffer(raw, compressed.count, compressed.byteStride, binary.subarray(compressed.byteOffset, compressed.byteOffset + compressed.byteLength), compressed.mode, compressed.filter);
      }
      else {
        raw = Buffer.from(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength));
      }
      if (accessors.length === 0) {
        // Images remain ordinary embedded bytes, never meshopt data.
        const key = raw.toString('base64');
        if (images.has(key)) {
          view.buffer = 0;
          view.byteOffset = images.get(key);
          continue;
        }
        images.set(key, offset);
        view.buffer = 0;
        view.byteOffset = offset;
        chunks.push(raw);
        offset += raw.length;
      }
      else {
        for (const { accessor, i } of accessors) {
          if (accessor.componentType !== 5126) {
            continue;
          }
          const semantic = semantics.get(i) || '';
          const precision = semantic.startsWith('TEXCOORD') ? 1024 : semantic === 'NORMAL' ? 128 : semantic.startsWith('COLOR') ? 32 : 1024;
          const stride = view.byteStride || components[accessor.type] * 4;
          const low = Array(components[accessor.type]).fill(Infinity);
          const high = low.map(() => -Infinity);
          for (let j = 0; j < accessor.count; j++) {
            for (let c = 0; c < components[accessor.type]; c++) {
              const at = (accessor.byteOffset || 0) + j * stride + c * 4;
              const value = Math.round(raw.readFloatLE(at) * precision) / precision;
              raw.writeFloatLE(value, at);
              low[c] = Math.min(low[c], value);
              high[c] = Math.max(high[c], value);
            }
          }
          if (accessor.min) {
            accessor.min = low;
          }
          if (accessor.max) {
            accessor.max = high;
          }
        }
        const accessor = accessors[0].accessor;
        const semantic = semantics.get(accessors[0].i) || '';
        if (accessors.length === 1 && accessor.componentType === 5126 && (semantic.startsWith('COLOR') || semantic === 'NORMAL' || semantic.startsWith('TEXCOORD'))) {
          const color = semantic.startsWith('COLOR');
          const normal = semantic === 'NORMAL';
          const count = components[accessor.type];
          const stride = 4;
          const packed = Buffer.alloc(accessor.count * stride);
          for (let j = 0; j < accessor.count; j++)
            for (let k = 0; k < count; k++) {
              const value = raw.readFloatLE(j * count * 4 + k * 4);
              if (normal) {
                packed.writeInt8(Math.max(-127, Math.min(127, Math.round(value * 127))), j * stride + k);
              }
              else {
                if (color) {
                  packed.writeUInt8(Math.max(0, Math.min(255, Math.round(value * 255))), j * stride + k);
                }
                else {
                  packed.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(value * 65535))), j * stride + k * 2);
                }
              }
            }
          raw = packed;
          accessor.componentType = normal ? 5120 : color ? 5121 : 5123;
          accessor.normalized = true;
          view.byteStride = stride;
          view.byteLength = raw.length;
          gltf.extensionsUsed = [...new Set([...(gltf.extensionsUsed || []), 'KHR_mesh_quantization'])];
          gltf.extensionsRequired = [...new Set([...(gltf.extensionsRequired || []), 'KHR_mesh_quantization'])];
        }
        // Blender's named Color export is normalized U16; eight bits retain
        // baked shade precision and avoid doubling every vertex's colour data.
        if (accessors.length === 1 && semantic.startsWith('COLOR') && accessor.componentType === 5123 && accessor.normalized) {
          const count = components[accessor.type];
          const packed = Buffer.alloc(accessor.count * 4, 255);
          for (let j = 0; j < accessor.count; j++) {
            for (let k = 0; k < count; k++) {
              packed[j * 4 + k] = Math.round(raw.readUInt16LE(j * count * 2 + k * 2) / 65535 * 32) * 255 / 32;
            }
          }
          raw = packed;
          accessor.componentType = 5121;
          view.byteStride = 4;
          view.byteLength = raw.length;
        }
        const stride = view.byteStride || components[accessor.type] * bytes[accessor.componentType];
        const mode = view.target === 34963 ? 'TRIANGLES' : 'ATTRIBUTES';
        const encoded = MeshoptEncoder.encodeGltfBuffer(raw, raw.length / stride, stride, mode);
        view.extensions = { EXT_meshopt_compression: { buffer: 0, byteOffset: offset, byteLength: encoded.length, byteStride: stride, count: raw.length / stride, mode, filter: 'NONE' } };
        view.buffer = 1;
        view.byteOffset = fallback;
        fallback += view.byteLength;
        chunks.push(Buffer.from(encoded));
        offset += encoded.length;
      }
      const padding = (4 - offset % 4) % 4;
      chunks.push(Buffer.alloc(padding));
      offset += padding;
    }
    gltf.extensionsUsed = [...new Set([...(gltf.extensionsUsed || []), 'EXT_meshopt_compression'])];
    gltf.extensionsRequired = [...new Set([...(gltf.extensionsRequired || []), 'EXT_meshopt_compression'])];
    gltf.buffers = [{ byteLength: offset }, { byteLength: fallback, extensions: { EXT_meshopt_compression: { fallback: true } } }];
    const json = Buffer.from(JSON.stringify(gltf));
    const padded = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
    const bin = Buffer.concat(chunks);
    const header = Buffer.alloc(20);
    header.writeUInt32LE(0x46546c67);
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(28 + padded.length + bin.length, 8);
    header.writeUInt32LE(padded.length, 12);
    header.writeUInt32LE(0x4e4f534a, 16);
    const binaryHeader = Buffer.alloc(8);
    binaryHeader.writeUInt32LE(bin.length);
    binaryHeader.writeUInt32LE(0x004e4942, 4);
    writeFileSync(dir + file, Buffer.concat([header, padded, binaryHeader, bin]));
  }
  const triangles = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0), 0);
  report.push({ file, bytes: readFileSync(dir + file).length, triangles });
}
console.table(report);
