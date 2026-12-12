import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const publicRoot = fileURLToPath(new URL("./web/", import.meta.url));
const lan = process.argv.includes("--lan");
const host = lan ? "0.0.0.0" : "127.0.0.1";
const port = 4173;
const mime = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".wasm": "application/wasm", ".webm": "video/webm", ".mp4": "video/mp4",
  ".mp3": "audio/mpeg", ".wav": "audio/wav"
};

function finish(response, status) {
  response.writeHead(status, {"Content-Type": "text/plain; charset=utf-8"});
  response.end(status === 404 ? "Not found" : "Request unavailable");
}

const server = createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) return finish(response, 405);
  let decoded;
  try {
    decoded = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    return finish(response, 400);
  }

  const segments = decoded.split("/").filter(Boolean);
  if (segments.some(segment => segment.startsWith(".") || /[\\:\x00-\x1f]/.test(segment))) {
    return finish(response, 404);
  }
  let filename = path.resolve(publicRoot, ...segments);
  if (!filename.startsWith(path.resolve(publicRoot) + path.sep) && filename !== path.resolve(publicRoot)) {
    return finish(response, 404);
  }

  try {
    let info = await stat(filename);
    if (info.isDirectory()) {
      filename = path.join(filename, "index.html");
      info = await stat(filename);
    }
    if (!info.isFile()) return finish(response, 404);
    response.writeHead(200, {
      "Content-Type": mime[path.extname(filename).toLowerCase()] ?? "application/octet-stream",
      "Content-Length": info.size,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    });
    if (request.method === "HEAD") return response.end();
    const stream = createReadStream(filename);
    stream.on("error", () => response.destroy());
    response.on("close", () => stream.destroy());
    stream.pipe(response);
  } catch {
    if (response.headersSent) response.destroy();
    else finish(response, 404);
  }
});

server.on("error", error => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`PC: http://127.0.0.1:${port}/`);
  if (!lan) return;
  for (const list of Object.values(networkInterfaces())) {
    for (const entry of list ?? []) {
      if (entry.family === "IPv4" && !entry.internal) console.log(`LAN: http://${entry.address}:${port}/`);
    }
  }
});
