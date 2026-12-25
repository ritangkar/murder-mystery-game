// Copies only the site into dist/. docs/, tests/ and tools/ are never published.
import fs from "node:fs";
import { execSync } from "node:child_process";
import crypto from "node:crypto";

const SITE = ["index.html", "tv.html", "phone.html", "offline.html", "manifest.webmanifest", "sw.js", "css", "js", "assets", "data"];
fs.rmSync("dist", { recursive: true, force: true });
fs.mkdirSync("dist");
for (const item of SITE) fs.cpSync(item, `dist/${item}`, { recursive: true });
execSync("node tools/make-config.mjs dist/js/config.js", { stdio: "inherit" });
fs.writeFileSync("dist/.nojekyll", "");

// Stamp the cache name with the content, so every change becomes a new service worker.
const hash = crypto.createHash("sha256");
for (const f of fs.readdirSync("dist", { recursive: true }).sort()) {
  if (fs.statSync(`dist/${f}`).isFile()) hash.update(f).update(fs.readFileSync(`dist/${f}`));
}
const sw = fs.readFileSync("dist/sw.js", "utf8").replace('"alibi-v1"', `"alibi-${hash.digest("hex").slice(0, 10)}"`);
fs.writeFileSync("dist/sw.js", sw);
console.log("dist/ ready");
