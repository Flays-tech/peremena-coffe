// Minimal static server for local preview: bun server.js
const ROOT = import.meta.dir;
const PORT = 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const server = Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  async fetch(request) {
    let path = decodeURIComponent(new URL(request.url).pathname);
    if (path.endsWith("/")) path += "index.html";
    if (path.includes("..")) return new Response("Forbidden", { status: 403 });

    const file = Bun.file(ROOT + path);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });

    const dot = path.lastIndexOf(".");
    const type = TYPES[path.slice(dot).toLowerCase()] || "application/octet-stream";
    return new Response(file, { headers: { "content-type": type, "cache-control": "no-store" } });
  },
});

console.log(`SERVER_PID=${process.pid}`);
console.log(`READY http://127.0.0.1:${server.port}/`);
