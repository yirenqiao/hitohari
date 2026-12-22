import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)), port = +(process.env.PORT || 8093);
const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
createServer(async (q, r) => {
  try {
    const path = normalize(join(root, decodeURIComponent(new URL(q.url, "http://x").pathname)));
    if (!path.startsWith(root)) throw new Error("outside");
    const file = path.endsWith(sep) ? join(path, "index.html") : path, data = await readFile(file);
    r.writeHead(200, { "content-type": type[extname(file)] || "application/octet-stream", "x-content-type-options": "nosniff" }).end(data);
  } catch { r.writeHead(404).end("Not found"); }
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
