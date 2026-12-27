import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.DEMO_DIR || join(root, "dist-static-demo"));
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";
const basePath = `/${(process.env.BASE_PATH || "/").replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".so": "application/octet-stream",
  ".sqlite": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
};

http
  .createServer((request, response) => {
    try {
      const url = new URL(request.url || "/", `http://${host}:${port}`);
      if (!url.pathname.startsWith(basePath)) {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Not found");
        return;
      }
      let rel = normalize(decodeURIComponent(url.pathname.slice(basePath.length))).replace(/^\/+/, "");
      if (!rel || rel === "." || rel.endsWith("/")) rel = rel && rel !== "." ? `${rel}index.html` : "index.html";
      const file = join(outDir, rel);
      if (!file.startsWith(outDir) || !existsSync(file) || !statSync(file).isFile()) {
        const notFound = join(outDir, "404.html");
        if (existsSync(notFound)) {
          response.writeHead(404, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
          response.end(readFileSync(notFound));
        } else {
          response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          response.end("Not found");
        }
        return;
      }
      response.writeHead(200, {
        "Content-Type": mime[extname(file)] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      response.end(readFileSync(file));
    } catch (error) {
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end(String(error));
    }
  })
  .listen(port, host, () => {
    console.log(`Serving ${outDir} at http://${host}:${port}${basePath}`);
  });
