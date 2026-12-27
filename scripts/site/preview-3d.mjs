// Serve the same static files as the deployed game.
// Usage after npm run build: node scripts/site/preview-3d.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import mime from "mime-types";

const root = path.resolve("out");
if (!fs.existsSync("out/play.html")) throw Error("Run npm run build first");
http
  .createServer((req, res) => {
    const fail = (code) => {
      res.writeHead(code);
      res.end();
    };
    if (!["127.0.0.1:8877", "localhost:8877"].includes(req.headers.host))
      return fail(403);
    if (!["GET", "HEAD"].includes(req.method)) return fail(405);
    const route = req.url.split("?")[0];
    if (route === "/api/config" || route === "/__launcher") {
      res.setHeader("Content-Type", "application/json");
      return res.end(route === "/api/config" ? '{"rooms":false}' : "{}");
    }
    let file = path.resolve(root, "." + route);
    if (file !== root && !file.startsWith(root + path.sep)) return fail(403);
    if (route === "/") file = path.join(root, "index.html");
    else if (!path.extname(file)) file += ".html";
    if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile())
      return fail(404);
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader(
      "Content-Type",
      mime.lookup(file) || "application/octet-stream",
    );
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file)
      .on("error", () => res.destroy())
      .pipe(res);
  })
  .listen(8877, "127.0.0.1", () =>
    console.log("http://127.0.0.1:8877/play"),
  );
