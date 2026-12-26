import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAssetBudget, checkPng } from "../../scripts/gate-rules.mjs";
import { renderPlaceholders, writePlaceholders } from "../../scripts/placeholder-sprites.mjs";
import { loadRamps, VARIETY_COLOUR } from "../../scripts/sprites/colour.mjs";
import { drawSheet } from "../../scripts/sprites/draw.mjs";
import { MANIFEST } from "../../scripts/sprites/manifest.mjs";
import { MOUND_TOP, STAGE_HEIGHTS } from "../../scripts/sprites/plants.mjs";
import { pngInfo } from "../../scripts/sprites/png.mjs";
import { KINDS } from "../../src/shared/definitions/kinds";
import { FAMILIES } from "../../src/shared/definitions/plants";

const root = join(import.meta.dirname, "../..");
const spritesDir = join(root, "public/sprites");
const ramps = loadRamps(join(root, "research/design/design-tokens.css"));
const brief = readFileSync(join(root, "docs/SPRITE-BRIEF.md"), "utf8");

describe("the sprite manifest (sprite brief §1.1–§1.2)", () => {
  it("has 56 sheets: 21 shop plants, 12 crafted, 23 scene (design §11.2)", () => {
    expect(MANIFEST).toHaveLength(56);
    expect(new Set(MANIFEST.map((s) => s.name)).size).toBe(56);
    expect(MANIFEST.filter((s) => s.kind === "plant")).toHaveLength(21);
    expect(MANIFEST.filter((s) => s.kind === "crafted")).toHaveLength(12);
    expect(MANIFEST.filter((s) => s.kind === "scene")).toHaveLength(23);
  });

  it("has one sheet for every kind, named by its id", () => {
    const plants = MANIFEST.filter((s) => s.kind !== "scene").map((s) => s.name);
    expect(plants.sort()).toEqual(KINDS.map((kind) => `${kind.id}.png`).sort());
  });

  it("gives every variety of the shared order a colour", () => {
    for (const [family, colours] of Object.entries(VARIETY_COLOUR))
      expect(Object.keys(colours)).toEqual(
        Object.entries(FAMILIES).find(([id]) => id === family)?.[1].varieties,
      );
  });

  it("names exactly the files the brief names", () => {
    const section = brief.slice(brief.indexOf("## 1. What is being made"), brief.indexOf("## 2. "));
    const named = new Set(
      [...section.matchAll(/`([a-z-]+\.png)`/g)]
        .map((m) => m[1] ?? "")
        .filter((n) => !["pixel-font.png", "plot-bed.png", "ground.png"].includes(n)),
    );
    expect([...named].sort()).toEqual(MANIFEST.map((s) => s.name).sort());
  });

  it("gives each scene sheet the brief's size and frame count", () => {
    for (const sheet of MANIFEST.filter((s) => s.kind === "scene")) {
      const row = new RegExp(
        `\\| \`${sheet.name.replace(".", "\\.")}\` \\| (\\d+) × (\\d+) \\| (\\d+)`,
      ).exec(brief);
      expect(row, sheet.name).not.toBeNull();
      expect([Number(row?.[1]), Number(row?.[2]), Number(row?.[3])]).toEqual([
        sheet.width,
        sheet.height,
        sheet.frames,
      ]);
    }
  });
});

describe("the placeholder sheets in public/sprites (sprite brief §6.0)", () => {
  it("holds every manifest file at its size, and nothing else", () => {
    const pngs = readdirSync(spritesDir).filter((n) => n.endsWith(".png"));
    expect(pngs.sort()).toEqual(MANIFEST.map((s) => s.name).sort());
    for (const sheet of MANIFEST) {
      const info = pngInfo(readFileSync(join(spritesDir, sheet.name)));
      expect([sheet.name, info?.width, info?.height]).toEqual([
        sheet.name,
        sheet.width,
        sheet.height,
      ]);
    }
  });

  it("matches the generator byte for byte where a placeholder is still in place", () => {
    for (const [name, bytes] of renderPlaceholders()) {
      const committed = readFileSync(join(spritesDir, name));
      if (pngInfo(committed)?.placeholder) expect(committed.equals(bytes), name).toBe(true);
    }
  });

  it("renders the same bytes every time (deterministic)", () => {
    const a = renderPlaceholders();
    const b = renderPlaceholders();
    expect(a.map(([n, buf]) => [n, buf.toString("base64")])).toEqual(
      b.map(([n, buf]) => [n, buf.toString("base64")]),
    );
  });

  it("passes the NFR-009 palette check and the NFR-006 budget", () => {
    const sheets = renderPlaceholders();
    for (const [name, buf] of sheets) expect(checkPng(`public/sprites/${name}`, buf)).toEqual([]);
    expect(checkAssetBudget(sheets.map(([name, buf]) => ({ path: name, buf })))).toEqual([]);
  });
});

describe("plant frames (sprite brief §2 rules 2–5)", () => {
  /** The rows and columns of one frame that hold a pixel. */
  const drawn = (sheet: (typeof MANIFEST)[number], f: number) => {
    const c = drawSheet(sheet, ramps);
    const at = (x: number, y: number) => c.pixels[y * c.width + f * 32 + x] ?? 0;
    const span = [...Array(32).keys()];
    return {
      rows: span.filter((y) => span.some((x) => at(x, y) !== 0)),
      columns: (y: number) => span.filter((x) => at(x, y) !== 0),
    };
  };
  const plants = MANIFEST.filter((s) => s.kind !== "scene");

  it("stand 8 / 14 / 20 / 26 px tall on the mound in the bottom 2 px, when from the shop", () => {
    for (const sheet of plants.filter((s) => s.kind === "plant"))
      for (let f = 0; f < 4; f++) {
        const { rows } = drawn(sheet, f);
        expect([sheet.name, f, MOUND_TOP - (rows[0] ?? 0), rows.at(-1)]).toEqual([
          sheet.name,
          f,
          STAGE_HEIGHTS[f],
          31,
        ]);
      }
  });

  it("share one mound and one stem column in every frame, so all stand at one depth", () => {
    const run = (from: number, n: number) => [...Array(n).keys()].map((i) => from + i);
    for (const sheet of plants)
      for (let f = 0; f < 4; f++) {
        const { columns } = drawn(sheet, f);
        expect([sheet.name, f, columns(30), columns(31)]).toEqual([
          sheet.name,
          f,
          run(12, 7),
          run(10, 11),
        ]);
        // Something grows out of the mound's middle.
        expect(columns(29).some((x) => x >= 14 && x <= 16)).toBe(true);
      }
  });

  it("make a crafted plant tallest in bloom, inside its tile, with four different frames", () => {
    for (const sheet of plants.filter((s) => s.kind === "crafted")) {
      const heights = [0, 1, 2, 3].map((f) => MOUND_TOP - (drawn(sheet, f).rows[0] ?? 0));
      expect([sheet.name, Math.max(...heights)]).toEqual([sheet.name, heights[3]]);
      expect(heights[3]).toBeLessThanOrEqual(MOUND_TOP);
      expect(new Set(heights).size, sheet.name).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("swapping in real art (ticket #8)", () => {
  it("never overwrites a sheet without the placeholder mark, and refreshes one with it", () => {
    const dir = mkdtempSync(join(tmpdir(), "sprites-"));
    const real = Buffer.from("not a placeholder: a real sheet");
    writeFileSync(join(dir, "foxglove-purple.png"), real);
    const stale = renderPlaceholders().find(([n]) => n === "iris-white.png")?.[1];
    writeFileSync(join(dir, "iris-white.png"), Buffer.concat([stale ?? Buffer.alloc(0)]));
    const { written, kept } = writePlaceholders(dir);
    expect({ written, kept }).toEqual({ written: 55, kept: 1 });
    expect(readFileSync(join(dir, "foxglove-purple.png")).equals(real)).toBe(true);
    expect(existsSync(join(dir, "plot-soil.png"))).toBe(true);
  });
});
