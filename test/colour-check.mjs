// Colour check: runs headless Chrome on colour-fixture.html and checks computed backgrounds.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const chrome = process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (!existsSync(chrome)) { console.error(`Chrome not found: ${chrome} (set CHROME_PATH)`); process.exit(2); }
const fixture = fileURLToPath(new URL("./colour-fixture.html", import.meta.url));
const dom = execFileSync(chrome, ["--headless=new", "--allow-file-access-from-files",
  "--disable-gpu", "--dump-dom", "file://" + fixture], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const m = dom.match(/data-result="([^"]*)"/);
if (!m) { console.error("No result in DOM"); process.exit(2); }
const res = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&"));

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const enc = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function toRgb(s) { // returns [r,g,b,a] in 0..1 sRGB
  let n;
  if ((n = s.match(/^rgba?\(([^)]+)\)/))) {
    const p = n[1].split(/[\s,/]+/).map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p[3] ?? 1];
  }
  if ((n = s.match(/^color\(srgb ([^)]+)\)/))) {
    const p = n[1].split(/[\s/]+/).map(Number); return [p[0], p[1], p[2], p[3] ?? 1];
  }
  if ((n = s.match(/^color\(srgb-linear ([^)]+)\)/))) {
    const p = n[1].split(/[\s/]+/).map(Number); return [enc(p[0]), enc(p[1]), enc(p[2]), p[3] ?? 1];
  }
  throw new Error("Unparsed colour: " + s);
}
function lightness(s) {
  const h = s.match(/^hsla?\(([^)]+)\)/);
  if (h) { const p = h[1].split(/[\s,/]+/); if ((p[3] ?? "1") === "0") return null; return parseFloat(p[2]); }
  const [r, g, b, a] = toRgb(s);
  if (a === 0) return null; // transparent
  return ((Math.max(r, g, b) + Math.min(r, g, b)) / 2) * 100;
}

let fails = 0;
const near = (name, got, want, tol = 0.5) => {
  const ok = got !== null && Math.abs(got - want) <= tol;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${got === null ? "transparent" : got.toFixed(2)} (want ${want.toFixed(2)})`);
  if (!ok) fails++;
};
const L = (mode, k) => lightness(res[mode][k]);
const base = JSON.parse(process.env.SIDEBAR_BASELINE || '{"theme-dark":12.94,"theme-light":96.08}');

for (const [mode, page] of [["theme-dark", 18], ["theme-light", 100]]) {
  near(`${mode} page`, L(mode, "page"), page);
  const p = L(mode, "page");
  near(`${mode} code`, L(mode, "code"), p - 5);
  near(`${mode} table header`, L(mode, "header"), p - 5);
  near(`${mode} alternate row`, L(mode, "altRow"), p - 5);
  near(`${mode} normal row`, L(mode, "row"), p - 2.5);
  const rowL = L(mode, "row");
  const differs = rowL !== null && Math.abs(rowL - p) > 0.5;
  console.log(`${differs ? "PASS" : "FAIL"} ${mode} normal row differs from page`);
  if (!differs) fails++;
  near(`${mode} sidebar unchanged`, L(mode, "side"), base[mode]);
}
near("minimal-dark-black page", L("theme-dark minimal-dark-black", "page"), 0);
console.log(fails ? `${fails} check(s) failed` : "All checks passed");
process.exit(fails ? 1 : 0);
