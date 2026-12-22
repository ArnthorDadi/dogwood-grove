#!/usr/bin/env node
// `pnpm sprites`: writes the placeholder sprite set (docs/SPRITE-BRIEF.md §6.0)
// into public/sprites/. A file that is missing, or that carries the placeholder
// mark, is (re)written; any other file is real art and is left alone, so a real
// sheet dropped in under the same name replaces its placeholder for good.
// Usage: node scripts/placeholder-sprites.mjs [outDir]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRamps } from "./sprites/colour.mjs";
import { drawSheet } from "./sprites/draw.mjs";
import { MANIFEST } from "./sprites/manifest.mjs";
import { encodePng, pngInfo } from "./sprites/png.mjs";

const TOKENS = new URL("../research/design/design-tokens.css", import.meta.url);

/** Every placeholder sheet, encoded: `[name, bytes]`. */
export function renderPlaceholders() {
  const ramps = loadRamps(TOKENS);
  return MANIFEST.map((sheet) => {
    const c = drawSheet(sheet, ramps);
    return /** @type {const} */ ([sheet.name, encodePng(c)]);
  });
}

/** @param {string} outDir */
export function writePlaceholders(outDir) {
  mkdirSync(outDir, { recursive: true });
  let written = 0;
  let kept = 0;
  for (const [name, bytes] of renderPlaceholders()) {
    const path = join(outDir, name);
    if (existsSync(path) && !pngInfo(readFileSync(path))?.placeholder) {
      kept++;
      continue;
    }
    writeFileSync(path, bytes);
    written++;
  }
  return { written, kept };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] ?? fileURLToPath(new URL("../public/sprites", import.meta.url));
  const { written, kept } = writePlaceholders(out);
  console.log(`sprites: ${written} placeholders written, ${kept} real sheets kept, in ${out}`);
}
