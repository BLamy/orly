// Places in an MP3 a player must not jump to. A browser finds a moment by guessing the byte, looking for three frame starts in a row
// and beginning at the middle one. Compressed sound now and then holds look-alikes. When the middle one has another rate or other
// channels, Chromium gives up on the whole recording ("Unsupported midstream configuration change"). About one chapter in twenty has
// such a place, a thirtieth of a second wide. (Two real frames after one look-alike are far more common, and nearly always harmless.
// The player gets past both: see `rescue` in the engine's controller.)
//   node generator/dead-spots.mjs <file.mp3> …
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const KBPS = {
  11: [32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  12: [32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  13: [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  21: [32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  22: [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
KBPS[23] = KBPS[22];

/** The frame that would start at byte `i`, or null. Every version and layer, because a browser takes them all. */
export function frameAt(b, i) {
  if (i < 0 || i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
  const version = (b[i + 1] >> 3) & 3; // 3: MPEG 1, 2: MPEG 2, 0: MPEG 2.5
  const layer = 4 - ((b[i + 1] >> 1) & 3);
  const rate = b[i + 2] >> 4;
  const hertz = (b[i + 2] >> 2) & 3;
  if (version === 1 || layer === 4 || rate === 0 || rate === 15 || hertz === 3) return null;
  const hz = [44100, 48000, 32000][hertz] >> (version === 3 ? 0 : version === 2 ? 1 : 2);
  const kbps = KBPS[`${version === 3 ? 1 : 2}${layer}`][rate - 1];
  const pad = (b[i + 2] >> 1) & 1;
  const size = layer === 1
    ? (Math.floor((12000 * kbps) / hz) + pad) * 4
    : Math.floor(((layer === 3 && version !== 3 ? 72000 : 144000) * kbps) / hz) + pad;
  const samples = layer === 1 ? 384 : layer === 3 && version !== 3 ? 576 : 1152;
  return { size, hz, layer, channels: b[i + 3] >> 6 === 3 ? 1 : 2, seconds: samples / hz };
}

/** The seconds at which a jump would trip the decoder. */
export function deadSpots(b) {
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
  const own = frameAt(b, i);
  const spots = [];
  for (let t = 0, frame = own; frame; i += frame.size, t += frame.seconds, frame = frameAt(b, i)) {
    for (let k = i + 1; k < i + frame.size; k++) {
      const first = frameAt(b, k);
      const middle = first && frameAt(b, k + first.size);
      const last = middle && frameAt(b, k + first.size + middle.size);
      if (last && (middle.hz !== own.hz || middle.layer !== own.layer || middle.channels !== own.channels)) spots.push(Number(t.toFixed(2)));
    }
  }
  return spots;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let bad = 0;
  const files = process.argv.slice(2);
  for (const file of files) {
    const spots = deadSpots(readFileSync(file));
    if (!spots.length) continue;
    bad++;
    console.log(`${file}: ${spots.map((t) => `${t} s`).join(', ')}`);
  }
  console.log(`${bad} of ${files.length} recordings have a place a player can't jump to`);
}
