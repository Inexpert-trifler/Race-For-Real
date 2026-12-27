// Local-only preview of installed circuits over the production client.
// Usage after npm run build: node scripts/site/preview-3d.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import mime from "mime-types";

const ids = fs
  .readdirSync("public/tracks")
  .filter(
    (id) =>
      /^[a-z0-9]+_rr3$/.test(id) &&
      ["track_data.json", "track.glb"].every((file) =>
        fs.existsSync("public/tracks/" + id + "/" + file),
      ),
  );
const marker = '<meta name="rfr-local-tracks" content="' + ids.join(",") + '">';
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
    const match = route.match(
      /^\/tracks\/([a-z0-9]+_rr3)\/(track_data\.json|track\.glb|LICENSE\.md)$/,
    );
    let file = path.resolve(root, "." + route);
    if (file !== root && !file.startsWith(root + path.sep)) return fail(403);
    if (match && ids.includes(match[1])) file = "public" + route;
    else if (route === "/") file = path.join(root, "index.html");
    else if (!path.extname(file)) file += ".html";
    if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile())
      return fail(404);
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader(
      "Content-Type",
      mime.lookup(file) || "application/octet-stream",
    );
    if (req.method === "HEAD") return res.end();
    if (file.endsWith(".html"))
      return res.end(
        fs.readFileSync(file, "utf8").replace("<head>", "<head>" + marker),
      );
    fs.createReadStream(file)
      .on("error", () => res.destroy())
      .pipe(res);
  })
  .listen(8877, "127.0.0.1", () =>
    console.log("http://127.0.0.1:8877/play", ids),
  );
