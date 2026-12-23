// The drawing surface of the placeholder sprites: an indexed image, drawn with
// filled rectangles on whole pixels.
import { hexToRgb } from "./png.mjs";

/** @typedef {(x: number, y: number, w: number, h: number, hex: string, alpha?: number) => void} Rect */

/** @param {readonly number[]} rgb */
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/**
 * `over` laid on `under` at `alpha`.
 * @param {string} under @param {string} over @param {number} alpha
 */
export function mix(under, over, alpha) {
  const top = hexToRgb(over);
  return toHex(hexToRgb(under).map((v, i) => v * (1 - alpha) + (top[i] ?? 0) * alpha));
}

/**
 * The same hue, darker: every channel times `k`.
 * @param {string} hex @param {number} k
 */
export const shade = (hex, k) => toHex(hexToRgb(hex).map((v) => v * k));

/** An indexed drawing surface; index 0 is transparent. */
export class Canvas {
  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
    /** `#rrggbb`, or `#rrggbbaa` for a soft shadow. @type {string[]} */
    this.palette = [];
  }

  /** @param {string} hex */
  index(hex) {
    const at = this.palette.indexOf(hex);
    if (at >= 0) return at + 1;
    this.palette.push(hex);
    return this.palette.length;
  }

  /**
   * A filled rectangle, cut to the surface. With an `alpha` it mixes into what
   * is drawn below it, and stays see-through where nothing is.
   * @type {Rect}
   */
  rect = (x, y, w, h, hex, alpha = 1) => {
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [x1, y1] = [x0 + Math.floor(w), y0 + Math.floor(h)];
    for (let yy = Math.max(0, y0); yy < Math.min(this.height, y1); yy++)
      for (let xx = Math.max(0, x0); xx < Math.min(this.width, x1); xx++) {
        const at = yy * this.width + xx;
        const under = this.palette[(this.pixels[at] ?? 0) - 1];
        this.pixels[at] = this.index(
          alpha === 1
            ? hex
            : under === undefined
              ? hex + Math.round(alpha * 255).toString(16)
              : mix(under, hex, alpha),
        );
      }
  };
}

/**
 * The same pen, moved.
 * @param {Rect} pen @param {number} dx @param {number} dy @returns {Rect}
 */
export const shifted = (pen, dx, dy) => (x, y, w, h, hex, alpha) =>
  pen(x + dx, y + dy, w, h, hex, alpha);

/**
 * A pen that draws only inside one frame of a sheet, so nothing spills into
 * the next frame.
 * @param {Rect} pen @param {number} fx @param {number} fy @param {number} fw @param {number} fh
 * @returns {Rect}
 */
export const framed = (pen, fx, fy, fw, fh) => (x, y, w, h, hex, alpha) => {
  const [x0, y0] = [Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y))];
  const x1 = Math.min(fw, Math.floor(x) + Math.floor(w));
  const y1 = Math.min(fh, Math.floor(y) + Math.floor(h));
  if (x1 > x0 && y1 > y0) pen(fx + x0, fy + y0, x1 - x0, y1 - y0, hex, alpha);
};

/**
 * A fixed pseudo-random number in 0..1 for a pixel: the same scatter on every
 * run, so the sheets are reproducible.
 * @param {number} x @param {number} y
 */
export function hash(x, y) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
