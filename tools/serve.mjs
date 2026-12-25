// Tiny static server. PORT, BASE (sub-path such as /repo/) and ROOT are optional.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.env.ROOT || ".");
const base = process.env.BASE || "/";
const port = Number(process.env.PORT || 8080);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain",
};

http.createServer((req, res) => {
  let url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!url.startsWith(base)) { res.writeHead(404); return res.end("Not found"); }
  url = url.slice(base.length) || "index.html";
  let file = path.join(root, url);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) && url === "js/config.js") file = path.join(root, "js/config.example.js");
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    res.end(data);
  });
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
