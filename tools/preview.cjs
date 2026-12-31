const http = require("http"),
  fs = require("fs"),
  path = require("path");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
http
  .createServer((req, res) => {
    let file =
      new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
    if (
      !/^(assets\/)?[a-zA-Z0-9-]+\.[a-z0-9]+$/.test(file) ||
      !types[path.extname(file)] ||
      !fs.existsSync(file)
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader("Content-Type", types[path.extname(file)]);
    res.setHeader("Cache-Control", "no-cache");
    fs.createReadStream(file).pipe(res);
  })
  .listen(4187, "127.0.0.1", () =>
    console.log("Orbita preview http://127.0.0.1:4187/"),
  );
