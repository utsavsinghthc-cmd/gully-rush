// Optional private deployment. Run behind an HTTPS reverse proxy with WebSocket support.
const http = require("node:http"),
  fs = require("node:fs"),
  { WebSocketServer } = require("./ws.cjs");
const types = {
  webp:"image/webp",png:"image/png",webmanifest:"application/manifest+json",bin:"application/octet-stream",apk:"application/vnd.android.package-archive",exe:"application/octet-stream",
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
};
const files = [
  "index.html", "rush.png","rush.webmanifest","GullyRush.exe","GullyRush.apk",
  "rush-hot.webp","rush-aarav.webp","rush-cast.webp","rush-audio.bin","rush-city.webp","rush-lines.js","rush-stage.webp","rush-cover.webp","rush-art.js","rush-nawab.webp","rush-face.webp",
  "scene.js",
  "arena.js",
  "rooms.js",
  "club.js",
  "combos.js",
  "peer.js",
  "three.js",
  "game.js",
  "voices.js",
  "style.css",
  "art.js",
  "anton.woff2",
];
const server = http.createServer((req, res) => {
  let path = req.url.split("?")[0].slice(1) || "index.html";
  if (!files.includes(path)) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader("Content-Type", types[path.split(".").pop()]);
  if (path === "index.html")
    return res.end(
      fs
        .readFileSync(__dirname + "/index.html", "utf8")
        .replace("<head>", '<head><meta name="gully-relay" content="yes">'),
    );
  fs.createReadStream(__dirname + "/" + path).pipe(res);
});
const wss = new WebSocketServer({
  server,
  path: "/gully-room",
  maxPayload: 8192,
});
const rooms = new Map();
wss.on("connection", (ws, req) => {
  if (
    !["http://", "https://"].some(
      (s) => req.headers.origin === s + req.headers.host,
    )
  ) {
    ws.close();
    return;
  }
  let room,
    limit = 0,
    alive = true;
  const heartbeat = setInterval(() => {
    if (!alive) return ws.terminate();
    alive = false;
    ws.ping();
  }, 25000);
  ws.on("pong", () => (alive = true));
  ws.on("error", () => ws.terminate());
  const rate = setInterval(() => (limit = 0), 1000);
  const expiry = setTimeout(() => ws.close(), 1200000);
  ws.on("message", (raw) => {
    if (++limit > 160) return ws.close();
    if (!room) {
      let cmd;
      try {
        cmd = JSON.parse(raw);
      } catch {
        return ws.close();
      }
      if (typeof cmd?.code !== "string" || !/^[A-Z2-9]{8}$/.test(cmd.code))
        return ws.close();
      let old = rooms.get(cmd.code);
      if (cmd.host === true && !old && rooms.size < 200) {
        room = { host: ws, code: cmd.code };
        rooms.set(cmd.code, room);
        ws.send("waiting");
      } else if (cmd.host === false && old && !old.guest) {
        room = old;
        room.guest = ws;
        ws.send("paired");
        room.host.send("paired");
      } else ws.close(4001, "Room missing or busy");
      return;
    }
    let target = room.host === ws ? room.guest : room.host;
    if (target?.readyState === 1 && target.bufferedAmount < 256000)
      target.send(raw.toString());
  });
  ws.on("close", () => {
    clearInterval(heartbeat);
    clearInterval(rate);
    clearTimeout(expiry);
    if (room && rooms.get(room.code) === room) {
      rooms.delete(room.code);
      for (let other of [room.host, room.guest])
        if (other && other !== ws) other.close();
    }
  });
});
server.listen(
  Number(process.env.PORT || 8080),
  process.env.HOST || "0.0.0.0",
  () => {
    const port = server.address().port;
    console.log("On this PC open http://localhost:" + port);
    if (!process.env.HOST)
      for (const adapters of Object.values(
        require("node:os").networkInterfaces(),
      ))
        for (const a of adapters)
          if (a.family === "IPv4" && !a.internal)
            console.log("Same Wi-Fi link   http://" + a.address + ":" + port);
    console.log("Keep this window open. Press Ctrl+C to stop.");
  },
);
server.on("error", (err) => {
  console.error(
    err.code === "EADDRINUSE"
      ? "Port already in use. Close the other server or set PORT."
      : err.message,
  );
  process.exitCode = 1;
});
