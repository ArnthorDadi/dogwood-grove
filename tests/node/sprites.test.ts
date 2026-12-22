import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkAssetBudget, checkPng } from "../../scripts/gate-rules.mjs";
import { renderPlaceholders, writePlaceholders } from "../../scripts/placeholder-sprites.mjs";
import {
  C_MAX,
  CHROMA_BUMP,
  hexToOklch,
  hybridColour,
  loadRamps,
  VARIETY_COLOUR,
} from "../../scripts/sprites/colour.mjs";
import { drawSheet, STAGE_HEIGHTS } from "../../scripts/sprites/draw.mjs";
import { MANIFEST, VARIETIES } from "../../scripts/sprites/manifest.mjs";
import { pngInfo } from "../../scripts/sprites/png.mjs";
import { VARIETY_ORDER } from "../../src/shared/definitions/plots";

const root = join(import.meta.dirname, "../..");
const spritesDir = join(root, "public/sprites");
const ramps = loadRamps(join(root, "research/design/design-tokens.css"));
const brief = readFileSync(join(root, "docs/SPRITE-BRIEF.md"), "utf8");

describe("the sprite manifest (sprite brief §1.1–§1.2)", () => {
  it("has 74 sheets: 21 family × variety, 36 hybrids, 17 scene", () => {
    expect(MANIFEST).toHaveLength(74);
    expect(new Set(MANIFEST.map((s) => s.name)).size).toBe(74);
    expect(MANIFEST.filter((s) => s.kind === "plant")).toHaveLength(21);
    expect(MANIFEST.filter((s) => s.kind === "hybrid")).toHaveLength(36);
    expect(MANIFEST.filter((s) => s.kind === "scene")).toHaveLength(17);
  });

  it("uses the shared variety order and a colour for every variety", () => {
    expect(VARIETIES).toEqual(VARIETY_ORDER);
    for (const [family, varieties] of Object.entries(VARIETIES))
      expect(Object.keys(VARIETY_COLOUR[family as keyof typeof VARIETY_COLOUR])).toEqual(varieties);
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
  it("stand 8 / 14 / 20 / 26 px tall on the bottom row, centred in the tile", () => {
    for (const sheet of MANIFEST.filter((s) => s.kind !== "scene")) {
      const c = drawSheet(sheet, ramps);
      for (let f = 0; f < 4; f++) {
        const at = (x: number, y: number) => c.pixels[y * c.width + f * 32 + x] ?? 0;
        const rows = [...Array(32).keys()].filter((y) =>
          [...Array(32).keys()].some((x) => at(x, y) !== 0),
        );
        expect([sheet.name, f, rows.length, rows.at(-1)]).toEqual([
          sheet.name,
          f,
          STAGE_HEIGHTS[f],
          31,
        ]);
        for (let y = 0; y < 32; y++)
          for (let x = 0; x < 16; x++) expect(at(x, y) === 0).toBe(at(31 - x, y) === 0);
      }
    }
  });

  it("paint each hybrid's bud and bloom in its own colour, never louder than the yard (design §11.5)", () => {
    for (const sheet of MANIFEST) {
      if (sheet.kind !== "hybrid") continue;
      const v = VARIETY_COLOUR[sheet.family as keyof typeof VARIETY_COLOUR] as Record<
        string,
        string
      >;
      const colour = hybridColour(v[sheet.a] ?? "", v[sheet.b] ?? "");
      expect(drawSheet(sheet, ramps).palette).toContain(colour);
      expect(hexToOklch(colour)[1]).toBeLessThanOrEqual(C_MAX + 0.005);
    }
  });

  it("set C_MAX one bump above the most saturated variety colour", () => {
    const chromas = Object.values(VARIETY_COLOUR).flatMap((v) =>
      Object.values(v).map((hex) => hexToOklch(hex)[1]),
    );
    expect(C_MAX).toBe(Math.max(...chromas) + CHROMA_BUMP);
  });

  it("never give a hybrid the same colour as either parent (design §11.5)", () => {
    for (const sheet of MANIFEST) {
      if (sheet.kind !== "hybrid") continue;
      const v = VARIETY_COLOUR[sheet.family as keyof typeof VARIETY_COLOUR] as Record<
        string,
        string
      >;
      const colour = hybridColour(v[sheet.a] ?? "", v[sheet.b] ?? "");
      expect([sheet.name, colour === v[sheet.a] || colour === v[sheet.b]]).toEqual([
        sheet.name,
        false,
      ]);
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
    expect({ written, kept }).toEqual({ written: 73, kept: 1 });
    expect(readFileSync(join(dir, "foxglove-purple.png")).equals(real)).toBe(true);
    expect(existsSync(join(dir, "plot-soil.png"))).toBe(true);
  });
});
