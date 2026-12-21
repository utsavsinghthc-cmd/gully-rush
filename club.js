// Local preferences and the solo record stay on this device.
let training = false,
  matchStats = [],
  comboUntil = -1;
const prefs = {
  quality: 1,
  motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  voice: true,
  volume: 70,
};
let results = [];
try {
  const state = JSON.parse(localStorage.getItem("gullyRush4") || "{}");
  if (state.prefs) {
    for (const k of ["motion", "voice"])
      if (typeof state.prefs[k] === "boolean") prefs[k] = state.prefs[k];
    if ([0, 1, 2].includes(state.prefs.quality))
      prefs.quality = state.prefs.quality;
    if (Number.isFinite(state.prefs.volume))
      prefs.volume = clamp(state.prefs.volume, 0, 100);
    music = state.music !== false;
    mute = !!state.mute;
    if (validMap(state.map)) map = state.map;
    if ([0, 1, 2].includes(state.level)) level = state.level;
    if (
      state.ids?.length === 2 &&
      state.ids.every((i) => validPick(i)) &&
      state.ids[0] !== state.ids[1]
    )
      ids.splice(0, 2, ...state.ids);
    if (Array.isArray(state.results))
      results = state.results
        .filter((r) => r && validPick(r.id) && Number.isInteger(r.best))
        .slice(-50);
  }
} catch {}
function persist() {
  try {
    localStorage.setItem(
      "gullyRush4",
      JSON.stringify({ prefs, results, music, mute, ids, map, level }),
    );
  } catch {}
}
function updateLobby() {
  for (let i of [0, 1]) {
    let k = ids[i],
      el = $(i ? "#rightName" : "#leftName");
    el.innerHTML =
      "<small>" +
      (i ? (local ? "PLAYER 2" : "CPU") : "PLAYER 1") +
      "　/　" +
      (k === 0 ? "ANDHERA PRAKASH" : style[k].toUpperCase()) +
      "</small><b>" +
      names[k] +
      "</b><span>" +
      special[k] +
      "</span>";
  }
  $("#practice").hidden = local;
  $("#go").textContent = local ? "Local fight" : "Fight!";
  $("#mode").setAttribute(
    "aria-label",
    local ? "Switch to CPU" : "Switch to local multiplayer",
  );
}
$("#practice").onclick = () => {
  training = true;
  start();
};
function settings(inGame = false) {
  const close = () => {
    if (speaking?.mode === "sample") silenceVoice();
    if (inGame) resumeGame();
  };
  modal(
    '<h2>Settings</h2><div class="settings"><label>Volume<input type="range" min="0" max="100" value="' +
      prefs.volume +
      '"></label><label>Graphics<select><option>Performance</option><option>Balanced</option><option>High</option></select></label></div>',
    [["Done", close]],
  );
  const container = $(".settings"),
    slider = container.querySelector("input"),
    select = container.querySelector("select");
  select.selectedIndex = prefs.quality;
  select.onchange = () => {
    prefs.quality = select.selectedIndex;
    resize();
    persist();
  };
  slider.oninput = () => {
    prefs.volume = Number(slider.value);
    if (!prefs.volume) silenceVoice();
    persist();
  };
  for (let [title, get, set] of [
    ["Sound", () => !mute, (v) => (mute = !v)],
    ["Music", () => music, (v) => (music = v)],
    ["Hindi voices", () => prefs.voice, (v) => (prefs.voice = v)],
    ["Camera effects", () => prefs.motion, (v) => (prefs.motion = v)],
  ]) {
    const line = document.createElement("label"),
      box = document.createElement("input");
    box.type = "checkbox";
    box.checked = get();
    box.onchange = () => {
      set(box.checked);
      persist();
      if (mute || !prefs.voice) silenceVoice();
    };
    line.append(title, box);
    container.append(line);
  }
  const previews = document.createElement("div"),
    hint = document.createElement("small");
  previews.className = "castSamples";
  hint.textContent = "Hindi audio · Tap to preview";
  if (!inGame) container.append(hint, previews);
  [...names, "Sheru Bhai"].forEach((name, id) => {
    const b = document.createElement("button");
    b.textContent = "▶ " + name;
    b.onclick = async () => {
      if (mute || !prefs.volume || !prefs.voice) {
        hint.textContent = "Enable sound, volume and Hindi voices";
        return;
      }
      const ok = await playClip(
        id === names.length ? 3 : 4 + id,
        id === names.length ? verdictSlot(ids[0]) : 2,
        "sample",
      );
      if (ok) hint.textContent = name + " · Bundled Hindi audio";
      else if (!speaking) hint.textContent = "Check audio settings and retry";
    };
    previews.append(b);
  });
}
$("#config").onclick = () => settings();
// Android may require a fresh touch before accepting a fullscreen request.
(() => {
  const button = $("#full");
  const landscape = matchMedia("(orientation: landscape)");
  const android = /Android/i.test(navigator.userAgent);
  const root = document.documentElement;
  let armed = false, automatic = false, busy = false;
  button.hidden = !document.fullscreenEnabled;
  async function enter() {
    if (!armed || busy || document.fullscreenElement || !landscape.matches) return;
    busy = true;
    automatic = true;
    try {
      await root.requestFullscreen({navigationUI: "hide"});
      armed = false;
      if (!landscape.matches && document.fullscreenElement === root)
        await document.exitFullscreen();
    } catch {
      automatic = false;
      // A denied rotation request leaves the next trusted tap available.
    } finally {
      busy = false;
    }
  }
  function rotate() {
    armed = landscape.matches && !document.fullscreenElement;
    if (armed) enter();
    else if (!landscape.matches && automatic && document.fullscreenElement === root)
      document.exitFullscreen().catch(() => {});
  }
  if (android && document.fullscreenEnabled) {
    landscape.addEventListener("change", rotate);
    window.addEventListener("pointerup", event => {
      if (armed && event.isTrusted && !button.contains(event.target)) enter();
    }, true);
    rotate();
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) automatic = false;
    armed = false;
    requestAnimationFrame(resize);
  });
  button.onclick = async () => {
    if (busy) return;
    armed = automatic = false;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      modal("<h2>Fullscreen</h2>Use your browser’s fullscreen control.", [
        ["Back", () => {}],
      ]);
    }
  };
})();
function saveRecord() {
  if (!local && !training && !net.role) {
    results.push({ id: ids[0], win: won === 0, best: matchStats[0].best });
    results = results.slice(-50);
    persist();
  }
}
$("#record").onclick = () => {
  let rows = names
    .map((n, i) => {
      const rounds = results.filter((r) => r.id === i);
      return (
        "<tr><th>" +
        n +
        "</th><td>" +
        rounds.length +
        "</td><td>" +
        rounds.filter((r) => r.win).length +
        "</td><td>" +
        Math.max(0, ...rounds.map((r) => r.best)) +
        "</td></tr>"
      );
    })
    .join("");
  modal(
    "<h2>Solo record</h2><p>Last 50 CPU matches on this device.</p><table><tr><th>Fighter</th><th>Played</th><th>Won</th><th>Best combo</th></tr>" +
      rows +
      "</table>",
    [["Back", () => {}]],
  );
};
function statsTable() {
  return (
    "<table>" +
    [
      ["Hits", "hits"],
      ["Damage", "damage"],
      ["Blocks", "blocks"],
      ["Best combo", "best"],
    ]
      .map(
        ([label, k]) =>
          "<tr><td>" +
          matchStats[0][k] +
          "</td><th>" +
          label +
          "</th><td>" +
          matchStats[1][k] +
          "</td></tr>",
      )
      .join("") +
    "</table>"
  );
}
function combo(side, count, damage) {
  const el = $("#counter");
  el.textContent = count + " HIT  /  " + damage + " DMG";
  el.className = side ? "second" : "first";
  comboUntil = tm + 0.77;
}
function clearCombo() {
  if (comboUntil < 0) return;
  comboUntil = -1;
  $("#counter").textContent = "";
}
function impactSound(big) {
  if (!ctx || mute || !prefs.volume) return;
  let n = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * 0.125),
      ctx.sampleRate,
    ),
    a = n.getChannelData(0);
  for (let i = 0; i < a.length; i++)
    a[i] = (Math.random() * 2 - 1) * Math.exp((-i / a.length) * 7);
  let src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  filter.frequency.value = big ? 1400 : 3400;
  src.buffer = n;
  gain.gain.value = prefs.volume * (big ? 0.004 : 0.002);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  if (big) tone(112, 0.22, "sine", 38, 0.24);
}
function backingTrack() {
  let i = Math.round(beat * 4) % 16;
  if (i % 4 === 0) tone(143, 0.14, "sine", 42, 0.1);
  if (i % 4 === 2) tone(430, 0.05, "triangle", 141, 0.031);
  if ([1, 4, 6, 9, 14].includes(i)) {
    let note =
      [220, 261.63, 329.63, 293.66][Math.floor(beat / 2) % 4] * (map ? 1.5 : 1);
    tone(note, 0.16, "triangle", note * 0.99, 0.026);
  }
}
function rematchRequest() {
  if (!net.conn?.open) return roomError("Your friend left the room.");
  net.me = true;
  net.conn.send({ again: true });
  modal("<h2>Rematch</h2>Waiting for your friend…", [["Leave room", home]]);
  checkRematch();
}
function checkRematch() {
  if (net.role === "host" && net.me && net.them) {
    net.conn.send({ restart: true });
    restartRoom();
  }
}
function restartRoom() {
  net.me = net.them = false;
  net.last = 0;
  net.heard = performance.now();
  $("#box").close();
  start();
}
