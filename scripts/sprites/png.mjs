// A minimal palette-indexed PNG writer (8-bit, colour type 3) for the
// placeholder sprites. No dependency: node:zlib does the deflate and the CRC.
// The same pixels and palette always give the same bytes.
import { crc32, deflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The tEXt keyword/value that marks a file as a generated placeholder. */
export const PLACEHOLDER_MARK = "dogwood-grove placeholder";

/**
 * @param {string} name
 * @param {Buffer} data
 */
function chunk(name, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(name, 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** @param {string} hex `#rrggbb`; an `aa` pair after it is left out */
export function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Encode an indexed image. Index 0 is always fully transparent; `palette`
 * holds the colours for indices 1..n, `#rrggbb` or `#rrggbbaa`.
 * @param {{ width: number, height: number, pixels: Uint8Array, palette: readonly string[] }} image
 */
export function encodePng({ width, height, pixels, palette }) {
  if (pixels.length !== width * height) throw new Error("pixel count does not match the size");
  if (palette.length > 255) throw new Error("too many colours for one PNG palette");

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // indexed colour

  // Index 0 is the transparent background; its RGB is a palette colour, never black.
  const entries = [palette[0] ?? "#63842f", ...palette];
  const plte = Buffer.from(entries.flatMap(hexToRgb));
  const trns = Buffer.from([
    0,
    ...palette.map((hex) => (hex.length === 9 ? Number.parseInt(hex.slice(7), 16) : 255)),
  ]);

  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0; // filter: none
    raw.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }

  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", ihdr),
    chunk("PLTE", plte),
    chunk("tRNS", trns),
    chunk("tEXt", Buffer.from(`Software\0${PLACEHOLDER_MARK}`, "latin1")),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Read a PNG's size and whether it carries the placeholder mark, without
 * decoding pixels.
 * @param {Buffer} buf
 */
export function pngInfo(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIGNATURE)) return null;
  let width = 0;
  let height = 0;
  let placeholder = false;
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const name = buf.toString("latin1", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (name === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
    } else if (name === "tEXt" && data.toString("latin1").endsWith(`\0${PLACEHOLDER_MARK}`)) {
      placeholder = true;
    }
    off += 12 + len;
  }
  return { width, height, placeholder };
}
