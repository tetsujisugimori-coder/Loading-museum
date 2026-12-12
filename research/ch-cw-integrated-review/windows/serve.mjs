import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { createInterface } from "node:readline/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const publicRoot = fileURLToPath(new URL("./web/", import.meta.url));
const lan = process.argv.includes("--lan");
const host = lan ? await selectHomeInterface() : "127.0.0.1";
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

async function selectHomeInterface() {
  let interfaces;
  try {
    interfaces = networkInterfaces();
  } catch {
    console.error("The list of local network interfaces is unavailable.");
    process.exit(1);
  }
  const addresses = Object.entries(interfaces).flatMap(([name, entries]) =>
    (entries ?? []).filter(entry => entry.family === "IPv4" && !entry.internal &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(entry.address))
      .map(entry => ({name, address: entry.address})));
  if (!addresses.length) {
    console.error("Connect this PC to a private IPv4 network first.");
    process.exit(1);
  }
  addresses.forEach((item, index) => console.log(`${index + 1}. ${item.name} (${item.address})`));
  const prompt = createInterface({input: process.stdin, output: process.stdout});
  try {
    const answer = (await prompt.question("Select the home Wi-Fi interface by number: ")).trim();
    const selection = addresses.find((_, index) => String(index + 1) === answer);
    if (selection) return selection.address;
    console.error("No network interface selected.");
    process.exit(1);
  } finally {
    prompt.close();
  }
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
  console.log(`${lan ? "LAN" : "PC"}: http://${host}:${port}/`);
  if (lan) startPortal();
});

function startPortal() {
  const folder = fileURLToPath(new URL("./portal/", import.meta.url));
  const onWindows = process.platform === "win32";
  const args = ["serve.py", "dist", "--bind", host, "--port", "8765"];
  const portal = spawn(onWindows ? "py" : "python3", onWindows ? ["-3", ...args] : args, {
    cwd: folder,
    stdio: "inherit"
  });
  portal.on("error", () => {
    console.error("The iPhone portal could not start. Check the Python launcher and the portal folder.");
  });
  process.once("exit", () => {
    if (portal.exitCode === null && portal.signalCode === null) portal.kill();
  });
  process.once("SIGINT", () => process.exit(0));
  process.once("SIGTERM", () => process.exit(0));
}
