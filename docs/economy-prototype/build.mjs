// PROTOTYPE — puts page.html, rules.js and the sprites into one file that opens
// with a double-click. Run: node docs/economy-prototype/build.mjs
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { craftedSheets } from "./crafted-art.mjs";
const here = new URL("./", import.meta.url);
const sprites = new URL("../../public/sprites/", here);
const skip = /lantern\.png$|-hybrid-|^(cross-ring|collection-note|season-|name-plank)/;
const rule = (name, bytes) =>
  `.s-${name}{background-image:url(data:image/png;base64,${bytes.toString("base64")})}`;
const css = readdirSync(sprites)
  .filter((f) => f.endsWith(".png") && !skip.test(f))
  .map((f) => rule(f.slice(0, -4), readFileSync(new URL(f, sprites))))
  .concat(craftedSheets().map(([name, bytes]) => rule(name, bytes)))
  .join("\n");
const html = readFileSync(new URL("page.html", here), "utf8")
  .replace("/*SPRITES*/", () => css)
  .replace("/*RULES*/", () => readFileSync(new URL("rules.js", here), "utf8"));
writeFileSync(new URL("index.html", here), html);
console.log(`index.html, ${Math.round(html.length / 1024)} KB`);
