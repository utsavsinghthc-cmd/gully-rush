// Local two-client regression test for room isolation, full rooms and teardown.
const { fork } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const WS = require("./ws.cjs");
const srv = fork(require.resolve("./relay.cjs"), [], {
  silent: true,
  env: { ...process.env, HOST: "127.0.0.1", PORT: "0" },
});
const watchdog = setTimeout(() => {
  srv.kill();
  console.error("Test timed out");
  process.exit(1);
}, 12000);
async function run() {
  const output = (await once(srv.stdout, "data"))[0].toString();
  const addr = "127.0.0.1:" + output.match(/localhost:(\d+)/)[1];
  const origin = "http://" + addr;
  const join = async (host, code) => {
    const ws = new WS("ws://" + addr + "/gully-room", { origin });
    await once(ws, "open");
    ws.send(JSON.stringify({ host, code }));
    return ws;
  };
  const page = await (await fetch(origin)).text();
  assert.match(page, /gully-relay/);
  for(const [,src] of page.matchAll(/<script (?:defer )?src="([^"]+)"/g)){ const res=await fetch(origin+"/"+src);assert.equal(res.status,200,src);await res.arrayBuffer();}
  assert.equal((await fetch(origin + "/relay.cjs")).status, 404);
  const a = await join(true, "TEST2345");
  assert.equal(String((await once(a, "message"))[0]), "waiting");
  const paired = once(a, "message"),
    b = await join(false, "TEST2345");
  assert.equal(String((await once(b, "message"))[0]), "paired");
  assert.equal(String((await paired)[0]), "paired");
  const c = await join(false, "TEST2345");
  assert.equal((await once(c, "close"))[0], 4001);
  const got = once(a, "message");
  b.send('{"key":4,"down":true}');
  assert.deepEqual(JSON.parse((await got)[0]), { key: 4, down: true });
  const closed = once(b, "close");
  a.close();
  await closed;
  console.log(
    "PASS · lobby, restricted files, pairing, two-player limit, guest input, cleanup",
  );
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    clearTimeout(watchdog);
    srv.kill();
  });
