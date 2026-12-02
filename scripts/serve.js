const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const port = Number(process.argv[2]) || 4173;

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".pdf": "application/pdf",
};

function send(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(body);
}

http
  .createServer((request, response) => {
    let pathname;

    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      send(response, 400, "Bad request");
      return;
    }

    const requested = pathname === "/" ? "/index.html" : pathname;
    const file = path.join(root, path.normalize(requested));
    const relative = path.relative(root, file);

    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      send(response, 403, "Forbidden");
      return;
    }

    fs.readFile(file, (error, data) => {
      if (error) {
        send(response, 404, "Not found");
        return;
      }

      response.writeHead(200, {
        "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(data);
    });
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`Serving http://127.0.0.1:${port}`);
  });
