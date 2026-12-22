#!/usr/bin/env node
// `pnpm gates`: the content gates of docs/ENGINEERING.md §4.1–4.2 over the
// working tree. Runs in CI after the build, in the husky pre-commit hook and in
// the Claude Code Stop hook. Exits 1 with file:line output on any violation.
// Usage: node scripts/gates.mjs [root]
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  checkAssetBudget,
  checkPackageJson,
  checkPng,
  checkSecrets,
  checkText,
  formatViolation,
  isBudgetedAsset,
  isMigration,
} from "./gate-rules.mjs";
import { checkMigrations } from "./schema-gate.mjs";

const SKIP_DIRS = new Set(["node_modules", ".git", ".wrangler", ".claude", "private", "coverage"]);
const NOT_SECRET_SCANNED = /^(pnpm-lock\.yaml|dist\/)/;
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ogg|mp3|wav|zip)$/i;

/** Every file under dir, as forward-slash paths relative to root. */
function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(root, full, out);
    else out.push(relative(root, full).split(sep).join("/"));
  }
  return out;
}

/**
 * The files the gates read: what git tracks or would track (so .dev.vars,
 * .env and private/ stay out, and committed .claude/ files stay in), plus the
 * ignored build output in dist/. Outside a git checkout, every file.
 */
export function listFiles(root) {
  let files;
  try {
    files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
      .split("\0")
      .filter((p) => p && existsSync(join(root, p)));
  } catch {
    return walk(root).sort();
  }
  const dist = join(root, "dist");
  if (existsSync(dist)) files.push(...walk(root, dist));
  return [...new Set(files)].sort();
}

/** @returns {import("./gate-rules.mjs").Violation[]} */
export function runGates(root) {
  const found = [];
  const migrations = [];
  const assets = [];
  for (const path of listFiles(root)) {
    const full = join(root, path);
    if (isBudgetedAsset(path)) assets.push({ path, buf: readFileSync(full) });
    if (path.endsWith(".png")) {
      if (/^(src|public|dist)\//.test(path)) found.push(...checkPng(path, readFileSync(full)));
      continue;
    }
    if (BINARY.test(path)) continue;
    const text = readFileSync(full, "utf8");
    found.push(...checkText(path, text));
    if (isMigration(path)) migrations.push({ path, text });
    if (!NOT_SECRET_SCANNED.test(path)) found.push(...checkSecrets(path, text));
    if (path === "package.json") found.push(...checkPackageJson(path, text));
  }
  found.push(...checkMigrations(migrations));
  found.push(...checkAssetBudget(assets));
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? process.cwd();
  const found = runGates(root);
  if (found.length === 0) {
    console.log(
      "✓ gates: G1, G2, G3, G4, G5, NFR-006, NFR-009, NFR-010, NFR-022, NFR-027 and the D15 effect ban all pass.",
    );
  } else {
    console.error(found.map(formatViolation).join("\n"));
    console.error(
      `\n${found.length} gate violation${found.length === 1 ? "" : "s"}. A gate is never weakened to pass (ENGINEERING §4.3).`,
    );
    process.exit(1);
  }
}
