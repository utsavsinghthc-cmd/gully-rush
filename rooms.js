let previewDirty = true,
  previewKey = "",
  lastPreview = 0;
function preview(now) {
  if (now - lastPreview < 16) return;
  lastPreview = now;
  if (previewDirty) {
    previewDirty = false;
    let key = [...ids, map].join();
    if (key !== previewKey) {
      try {
        arena(map, ids);
      } catch (e) {
        console.error(e);
        return;
      }
      previewKey = key;
    }
  }
  if (!renderer || !actors.length) return;
  ref.p.visible = false;
  const tall = innerHeight >= innerWidth;
  const z = tall
      ? Math.max(5.28, 4.5 / cam.aspect)
      : Math.max(6.57, 10.3 / cam.aspect),
    x = z * 0.364 * cam.aspect * (tall ? 0.475 : 0.742);
  cam.position.set(0, 1.68, z);
  cam.lookAt(0, 1.42, 0);
  actors.forEach((a, i) => {
    pose(
      a,
      { skin: ids[i], id: rig(ids[i]), x: i ? x : -x, y: 0, dir: i ? -1 : 1 },
      now / 1000,
    );
    a.root.rotation.y = (i ? -1 : 1) * Math.atan2(x, z);
  });
  if (train) train.position.x = ((now * 0.003) % 53) - 26;
  kites.forEach((q, i) =>
    q.position.set(i * 3 - 8, 3.25 + (i % 3) + 0.32 * sin(now / 1000 + i), -9),
  );
  cityFrame();
  renderer.render(scene, cam);
}
// Pointer capture keeps the joystick working when a thumb leaves the circle.
const stickEl = $("#stick");
let finger = null,
  held = new Set();
function resetStick() {
  for (const k of held) up(k);
  held.clear();
  finger = null;
  stickEl.firstElementChild.style.transform = "";
}
function aim(e) {
  if (e.pointerId !== finger) return;
  const b = stickEl.getBoundingClientRect(),
    r = b.width * 0.5,
    dx = (e.clientX - b.x - r) / r,
    dy = (e.clientY - b.y - r) / r;
  const cap = (r * 0.58) / Math.max(1, Math.hypot(dx, dy));
  stickEl.firstElementChild.style.transform =
    "translate(" + dx * cap + "px," + dy * cap + "px)";
  let next = new Set();
  if (
    Math.abs(dx) > (held.has(dx < 0 ? "ArrowLeft" : "ArrowRight") ? 0.18 : 0.27)
  )
    next.add(dx < 0 ? "ArrowLeft" : "ArrowRight");
  if (Math.abs(dy) > (held.has(dy < 0 ? "ArrowUp" : "ArrowDown") ? 0.32 : 0.49))
    next.add(dy < 0 ? "ArrowUp" : "ArrowDown");
  for (let k of held) if (!next.has(k)) up(k);
  for (let k of next) if (!held.has(k)) input(k);
  held = next;
}
stickEl.onpointerdown = (e) => {
  if (finger !== null) return;
  e.preventDefault();
  finger = e.pointerId;
  stickEl.setPointerCapture(finger);
  aim(e);
};
stickEl.onpointermove = aim;
stickEl.onlostpointercapture = resetStick;
stickEl.oncontextmenu = (e) => e.preventDefault();

const label = document.createElement("div");
label.id = "netlabel";
document.body.append(label);
let net = {};
// The host simulates combat. The guest sends only changes in controller state.
function disconnectRoom() {
  let old = net;
  net = {};
  label.textContent = "";
  clearTimeout(old.timer);
  clearInterval(old.watch);
  old.conn?.close();
  old.peer?.destroy();
  if (old.role) local = old.local;
  previewKey = "";
}
function roomError(message) {
  home();
  modal("<h2>Room closed</h2><p></p>", [
    ["Back", () => {}],
    ["Try again", online],
  ]);
  $("#inner p").textContent = message;
}
function online() {
  modal(
    `<div class="invite">
 <small>GULLY RUSH　 /　 PRIVATE MATCH</small>
 <h2>Play with a friend</h2>
 <button id="createRoom">Host room</button>
 <p>Host arena · ${stages[map]}</p>
 <label for="joinKey">JOIN WITH A ROOM CODE</label>
 <div class="entry"><input id="joinKey" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD 2345" aria-describedby="hintCode"><button id="pasteKey">Paste</button></div>
 <div id="hintCode" role="status">Enter the 8 characters your friend shared.</div>
 <button id="joinRoom">Join</button>
 <p>Both players need Nawab Tribute 16.9. Share only with trusted friends. A direct connection can reveal your IP address.</p></div>`,
    [["Back", () => {}]],
  );
  const field = $("#joinKey"),
    hint = $("#hintCode");
  const clean = () => field.value.toUpperCase().replace(/[\s-]/g, "");
  function validate() {
    const v = clean(),
      ok = /^[A-HJ-NP-Z2-9]{8}$/.test(v);
    field.value = v.slice(0, 4) + (v.length > 4 ? " " + v.slice(4) : "");
    hint.textContent = ok
      ? "Code ready"
      : /[^A-HJ-NP-Z2-9]/.test(v)
        ? "Use A–Z except I and O, and digits 2–9."
        : v.length > 8
          ? "Only 8 characters allowed."
          : v.length + " / 8 characters";
    hint.style.color = ok ? "#70efc8" : "#ffcf70";
    return ok;
  }
  field.oninput = () => {
    const pos = field.selectionStart,
      prefix = field.value.slice(0, pos).replace(/[\s-]/g, "").length;
    validate();
    const n = prefix + (prefix > 4 ? 1 : 0);
    field.setSelectionRange(n, n);
  };
  $("#pasteKey").onclick = async () => {
    try {
      field.value = await navigator.clipboard.readText();
      validate();
    } catch {
      field.focus();
      hint.textContent = "Long press or use Ctrl+V to paste.";
    }
  };
  $("#createRoom").onclick = () => connectRoom(true);
  $("#joinRoom").onclick = () => {
    if (validate()) connectRoom(false, clean());
    else field.focus();
  };
  field.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("#joinRoom").click();
    }
  };
}
$("#online").onclick = online;
// Prefer HTTPS WebSockets for all new matches. Legacy codes still use PeerJS.
const relayURL = "wss://gully-rush-rooms.utsavsinghthc.workers.dev";
function connectRoom(host, code, direct = false) {
  const sameOrigin = !!document.querySelector("meta[name=gully-relay]");
  const cloud = !!relayURL && !sameOrigin && !direct && (host || code.startsWith("R"));
  const relay = cloud || sameOrigin;
  if (!relay && (!window.Peer || !window.RTCPeerConnection))
    return roomError("WebRTC is unavailable. Try Chrome or Edge.");
  if (window.AudioContext || window.webkitAudioContext) {
    initAudio();
    ctx.resume();
  }
  if (host)
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(8)),
      (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
    ).join("");
  if(host && cloud) code="R"+code.slice(1);
  else if(host && !sameOrigin && code.startsWith("R")) code="P"+code.slice(1);
  let session = (net = {
    cloud,
    role: host ? "host" : "guest",
    local,
    last: 0,
    heard: performance.now(),
  });
  const active = () => net === session;
  const fail = (msg) => {
    if (!active()) return;
    if(cloud && host && !session.conn && !$("#roomCode")){
      disconnectRoom();
      connectRoom(true,undefined,true);
      return;
    }
    if (phase !== "end" || session.me) roomError(msg);
    else {
      const btn = $("#inner button");
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Friend left";
      }
    }
  };
  const cancel = () => disconnectRoom();
  modal("<h2>Connecting…</h2><p>Contacting the room service.</p>", [
    ["Cancel", cancel],
  ]);
  let peer;
  try {
    peer = session.peer = relay
      ? relayPeer(host, code, cloud)
      : new Peer(host ? "gully16v-" + code : "grguest-"+Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"), peerSettings());
  } catch (e) {
    return fail("Could not open the room service.");
  }
  session.timer = setTimeout(
    () => fail("Room service timed out. Check your internet connection."),
    cloud ? 16000 : 20000,
  );
  peer.on("error", (e) =>
    fail(
      e.type === "relay-error"
        ? "Could not reach the relay. Check your internet and retry."
        : e.type === "peer-unavailable"
        ? "No host found. Check the room code."
        : "Room connection failed (" + e.type + "). Try a different network.",
    ),
  );
  function attach(c) {
    if (!active() || session.conn) {
      c.close();
      return;
    }
    session.conn = c;
    clearTimeout(session.timer);
    session.timer = setTimeout(
      () =>
        fail(
          "Direct connection timed out. Try another network or the same Wi-Fi.",
        ),
      24000,
    );
    c.on("close", () => fail("Your friend left the room."));
    c.on("error", () => fail("The connection was lost."));
    c.on("data", (d) => {
      if (!active() || !d) return;
      if (phase === "end") {
        session.heard = performance.now();
        if (d.again) {
          session.them = true;
          checkRematch();
        } else if (!host && session.me && d.restart) restartRoom();
        return;
      }
      session.heard = performance.now();
      if (host) {
        if (d.vote && phase === "menu") {
          applyPick(1, d.vote);
        } else if (
          Number.isInteger(d.key) &&
          d.key >= 0 &&
          d.key < controls[1].length &&
          phase === "fight"
        ) {
          const k = controls[1][d.key];
          if (d.down) input(k, true);
          else keys.delete(k);
        }
      } else if (d.lobby && phase === "menu") {
        if (
          !Array.isArray(d.locked) ||
          d.locked.length !== 2 ||
          !d.locked.every((b) => typeof b === "boolean") ||
          !Array.isArray(d.ids) ||
          d.ids.length !== 2 ||
          !d.ids.every(validPick) ||
          d.ids[0] === d.ids[1] ||
          !validMap(d.map)
        )
          return fail("Invalid room settings.");
        ids.splice(0, 2, ...d.ids);
        map = d.map;
        session.locked = d.locked;
        if (d.play && d.locked.every(Boolean)) launchOnline();
        else lobbyView();
      } else if (d.state && session.playing) receiveState(d);
    });
    c.on("open", () => {
      if (!active()) return;
      clearTimeout(session.timer);
      session.heard = performance.now();
      label.textContent = (cloud ? "RELAY" : "ONLINE") + (host ? " • P1" : " • P2");
      session.watch = setInterval(() => {
        if (!active()) return;
        if (performance.now() - session.heard > 18000)
          return fail("No response from the other player.");
        if (c.open) c.send({ ping: true });
      }, 2500);
      if (host) {
        session.locked = [false, false];
        applyPick(0, {});
      }
    });
  }
  peer.on("connection", (c) => (host ? attach(c) : c.close()));
  peer.on("open", () => {
    if (!active()) return;
    clearTimeout(session.timer);
    if (!host) {
      attach(
        peer.connect("gully16v-" + code, {
          reliable: true,
          serialization: "json",
        }),
      );
      return;
    }
    modal(
      '<h2>Room ready</h2><div id="roomCode">' +
        code +
        "</div><p>Waiting for your friend. Ask them to open Play with a friend, enter this code and choose Join. Keep this tab open.</p>",
      [["Cancel", cancel]],
    );
    let copy = document.createElement("button");
    copy.textContent = "Copy code";
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code);
        copy.textContent = "Copied";
      } catch {
        let range = document.createRange();
        range.selectNodeContents($("#roomCode"));
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        copy.textContent = "Select and copy";
      }
    };
    $("#roomCode").after(copy);
    if(cloud)session.timer=setTimeout(()=>fail("Room expired. Host a new room."),600000);
  });
}
function peerSettings() {
  return {};
}
function sendKey(k, down) {
  let key = controls[0].indexOf(k);
  if (key >= 0 && net.conn?.open) net.conn.send({ key, down });
}
function broadcast(now, done = false) {
  if (!net.conn?.open || (!done && now - net.last < (net.cloud ? 48 : 33))) return;
  net.last = now;
  net.conn.send({
    state: true,
    done,
    phase,
    matchStats,
    fs: fs.map(({ buffer, ...f }) => f),
    score,
    round,
    clock,
    tm,
    hot,
    won,
    delay,
    call: $("#call").textContent,
    event: $("#event").textContent,
  });
}
function receiveState(d) {
  if (
    !Array.isArray(d.fs) ||
    d.fs.length !== 2 ||
    !d.fs.every(
      (f, i) =>
        f &&
        f.skin === ids[i] &&
        f.id === rig(ids[i]) &&
        [f.hp, f.energy, f.x, f.y].every(Number.isFinite),
    ) ||
    ![1, 2, 3].includes(d.round) ||
    !Number.isFinite(d.clock) ||
    !Number.isFinite(d.tm) ||
    !["result", "fight", "intro"].includes(d.phase) ||
    !Array.isArray(d.score) ||
    d.score.length !== 2 ||
    !d.score.every((x) => [0, 1, 2].includes(x))
  )
    return;
  if (
    Array.isArray(d.matchStats) &&
    d.matchStats.length === 2 &&
    d.matchStats.every(
      (m) =>
        m &&
        ["hits", "damage", "best", "blocks"].every((k) =>
          Number.isSafeInteger(m[k]),
        ),
    )
  )
    matchStats = d.matchStats;
  if (d.round !== round) {
    round = d.round;
    score = d.score;
    hot = d.hot;
    nextRound();
  }
  for (let i = 0; i < 2; i++)
    if (d.fs[i].hp < fs[i].hp) {
      const streak = d.fs[1 - i].streak;
      if (Number.isInteger(streak) && streak >= 2)
        combo(
          1 - i,
          streak,
          Number.isSafeInteger(d.fs[1 - i].comboDamage)
            ? d.fs[1 - i].comboDamage
            : fs[i].hp - d.fs[i].hp,
        );
      if (!powerAction(d.fs)) contactVoice(ids[1 - i], ids[i]);
      const victim=d.fs[i], force=victim.force||1;
      burst(victim.x+victim.dir*.22,victim.y+(victim.reaction==="body"?1.86:2.28),"!#ff8921",force,-victim.dir);
      impactSound(force>1);
      tone(129, 0.16, "sawtooth", 35);
    }
  if (d.phase !== phase && d.phase !== "intro") bark();
  net.prior = fs;
  net.priorTime = tm;
  net.gap = clamp(
    (performance.now() - (net.received || performance.now())) / 1000,
    0.017,
    0.082,
  );
  fs = d.fs;
  tm = d.tm;
  if (tm > comboUntil) clearCombo();
  phase = d.phase;
  score = d.score;
  won = d.won;
  clock = d.clock;
  delay = d.delay;
  $("#call").textContent = String(d.call).slice(0, 40);
  $("#event").textContent = String(d.event).slice(0, 70);
  net.received = performance.now();
  if (d.done && [0, 1].includes(won)) {
    updateBars();
    draw(fs, tm, 0.04, true);
    end();
  }
}
function guestFrame(dt) {
  if (phase === "end") return;
  updateBars();
  const age = (performance.now() - (net.received || performance.now())) / 1000;
  const blend = clamp(age / (net.gap || 0.033));
  let renderState = fs.map((f, i) => {
    const old = net.prior?.[i];
    if (
      f.heldAt != null ||
      old?.heldAt != null ||
      !old ||
      phase !== "fight" ||
      Math.abs(old.x - f.x) > 1.4
    )
      return f;
    let shown = { ...f };
    for (const prop of ["x", "y", "gait", "stride", "guard", "duck"])
      shown[prop] = T.MathUtils.lerp(old[prop] || 0, f[prop] || 0, blend);
    if (f.act)
      shown.act = {
        ...f.act,
        time: Math.min(
          f.act.duration,
          f.act.time + Math.min(age, 0.04) * powerScale(powerAction([f])),
        ),
      };
    return shown;
  });
  draw(renderState, tm + Math.min(0.05, age), dt, phase === "result");
}
for (const chord of chords) {
  const b = document.createElement("button");
  b.textContent = chord.split("").join("+");
  b.onpointerdown = (e) => {
    e.preventDefault();
    if (paused || phase !== "fight") return;
    const pair = chord.toLowerCase().split("");
    if (pair.some((k) => keys.has(k))) return;
    for (const k of pair) input(k);
    for (const k of pair) up(k);
  };
  $("#quickPairs").append(b);
}
addEventListener("resize", () => {
  if (phase !== "menu") {
    if (paused && fs.length === 2) draw(fs, tm, 0, false);
    releaseAll();
    all(".pressed").forEach((b) => b.classList.remove("pressed"));
  }
});
boot();
// Same room protocol, optional same-origin WebSocket transport.
function relayPeer(host, code, cloud) {
  const socket = new WebSocket(
    cloud ? relayURL + "/v1/" + code + (host ? "/host" : "/guest") :
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/gully-room",
  );
  const events = {},
    handlers = {};
  const conn = {
    open: false,
    on: (k, f) => (handlers[k] = f),
    close: () => socket.close(),
    send: (data) => {
      if(socket.readyState!==1)return;
      if(data.state && !data.done && socket.bufferedAmount>32768)return;
      socket.send(JSON.stringify(data));
    },
  };
  const peer = {
    on: (k, f) => (events[k] = f),
    destroy: () => socket.close(),
    connect: () => conn,
  };
  if(!cloud) socket.onopen = () => socket.send(JSON.stringify({ host, code }));
  socket.onmessage = (e) => {
    if (e.data === "waiting") {
      events.open();
      return;
    }
    if (e.data === "paired") {
      if (host) events.connection(conn);
      else events.open();
      conn.open = true;
      handlers.open?.();
      return;
    }
    try {
      handlers.data?.(JSON.parse(e.data));
    } catch {
      socket.close();
    }
  };
  socket.onclose = (e) => {
    conn.open = false;
    if (handlers.close) handlers.close();
    else events.error?.({ type: e.code===4001 ? "peer-unavailable" : "relay-error" });
  };
  return peer;
}
