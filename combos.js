// Each beat is one independently resolved contact. The animation and combat
// share one clock so that a blocked or interrupted chain cannot deal delayed hits.
const chords = ["AS", "AZ", "AX", "SZ", "SX", "ZX"];
const localPairs = ["14", "12", "15", "42", "45", "25"];
const styles = [
  [
    ["Double Take", "jc", 0.64],
    ["Split Step", "jl", 0.7],
    ["Lens Flare", "jh", 0.83],
    ["Low Profile", "cl", 0.78],
    ["Blind Spot", "uc", 0.86],
    ["Pivot Cut", "lh", 0.88],
  ],
  [
    ["Static Rush", "jjc", 0.78],
    ["Switch Current", "lj", 0.65],
    ["Flash Step", "hj", 0.72],
    ["Live Wire", "jlu", 0.91],
    ["Storm Break", "jch", 1.02],
    ["Thunder Loop", "klh", 1.04],
  ],
  [
    ["Royal Salute", "cu", 0.83],
    ["Gate Crash", "lk", 0.82],
    ["Awadh Hammer", "hc", 0.95],
    ["Palace Guard", "ku", 0.84],
    ["Crown Fall", "uh", 1.01],
    ["Nawab Sweep", "hl", 0.94],
  ],
];
// Jab, cross, uppercut, shin kick, knee, high kick.
const beats = {
  j: ["punch", false, 1.64, 0.33, 7],
  c: ["punch", true, 1.83, 0.42, 11],
  u: ["punch", true, 1.56, 0.44, 12],
  l: ["kick", false, 1.83, 0.36, 8],
  k: ["kick", true, 1.57, 0.39, 10],
  h: ["kick", true, 2.02, 0.45, 13],
};
const pairButton = { 4: "A", 8: "S", 5: "Z", 9: "X" };
function queueStrike(f, j, type) {
  const q = f.buffer,
    key = pairButton[j],
    prev = q.at(-1);
  // Overlapping presses only. Fast consecutive taps still chain normally.
  if (
    key &&
    prev?.key &&
    key !== prev.key &&
    keys.has(controls[f.i][prev.button]) &&
    tm - prev.at <= 0.093
  ) {
    const pair = chords.findIndex(
      (c) => c.includes(key) && c.includes(prev.key),
    );
    if (pair !== -1) {
      q.pop();
      q.push({ pair, at: tm });
      return;
    }
  }
  if (q.length < 3) q.push({ type, at: tm, key, button: j });
}
const guestChains = [
  "juc ljc jkh lju cjh klh",
  "uj jl uc lk ch hl",
  "cu kl hk lu uh kh",
  "jc ljh jhl kju lch hkl",
  "cc jl ch lk uh lh",
  "uc lk hc ku ch hk",
  "jjc kjl hjc lju ckh lkh",
  "cu ll kh lu hu hl",
  "jku luj hjk clk ukh lhu",
].map((row) => row.split(" "));
function chainData(skin, pair) {
  const [name, base, time] = styles[rig(skin)][pair],
    seq = guestChains[skin - 3]?.[pair] ?? base;
  return [skin===11?["Teen Taal","Chaal Badal","Ulti Ginti","Gully Slip","Aasmaani","Chakri"][pair]:name, seq, Math.max(time, seq.length * 0.245)];
}
function beginPair(f, pair) {
  f.chain = "";
  f.low = false;
  f.block = false;
  const [name, seq] = chainData(f.skin, pair);
  show(
    name +
      "  •  " +
      (f.i && local && !net.role ? localPairs : chords)[pair]
        .split("")
        .join("+"),
    chainData(f.skin, pair)[2],
  );
  tone([310, 510, 203][f.id], 0.12, "triangle", 730);
  pairBeat(f, pair, 0);
}
function pairBeat(f, pair, index) {
  const [, seq, total] = chainData(f.skin, pair),
    code = seq[index],
    last = index === seq.length - 1;
  const [type, heavy, reach, frame, damage] = beats[code];
  const duration = (total * (last ? 1.2 : 1)) / (seq.length + 0.2);
  f.alt = code === "c" || code === "u" || (code === "j" && index === 1);
  f.act = {
    pair,
    index,
    last,
    code,
    type,
    heavy,
    reach,
    frame,
    damage: Math.round(damage * (seq.length === 3 ? 0.77 : 1)),
    duration,
    time: 0,
    dash: index === 0 ? [0.32, 0.53, 0.24][f.id] : 0.17,
  };
}
function comboList(fromPause = false) {
  let rows = chords
    .map(
      (pair, i) =>
        "<tr><th>" +
        pair.split("").join(" + ") +
        "<br><small>" +
        localPairs[i].split("").join(" + ") +
        "</small></th>" +
        ids
          .map((skin) => {
            const [label, seq] = chainData(skin, i);
            return (
              "<td>" +
              label +
              "<br><small>" +
              [...seq]
                .map(
                  (k) =>
                    ({
                      j: "Jab",
                      c: "Cross",
                      l: "Low",
                      k: "Knee",
                      u: "Upper",
                      h: "High",
                    })[k],
                )
                .join(" › ") +
              "</small></td>"
            );
          })
          .join("") +
        "</tr>",
    )
    .join("");
  modal(
    '<h2>Combos & specials</h2><p>Nawab’s E, R and Super pierce guard. Press pairs together. Small keys are for local P2. Link E or R on the final hit for 40 energy.</p><table class="combos"><tr><th>Keys</th>' +
      ids.map((skin) => "<th>" + names[skin] + "</th>").join("") +
      "</tr>" +
      rows +
      [0, 1, 2, 3]
        .map(
          (i) =>
            '<tr class="magic"><th>' +
            ["E", "R", "Space", "Excited Space"][i] +
            " <small>" +
            [6, 7, 0, 0][i] +
            "</small></th>" +
            ids
              .map(
                (id) =>
                  "<td>" +
                  (i === 3
                    ? fierce[id]
                    : i === 2
                      ? special[id]
                      : arts[id][i][0]) +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table><p>E / R · 40 each　　Space · 100　　Practice · Unlimited</p>",
    [
      [
        fromPause ? "Resume" : "Back",
        () => {
          if (fromPause) resumeGame();
        },
      ],
    ],
  );
}
$("#duals").onclick = () => comboList();
async function boot() {
  clearTimeout(window.startupGuard);
  const loader = $("#boot"),
    status = $("#loadStatus");
  const frame = () => new Promise(requestAnimationFrame);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const start = performance.now();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let progress = 0;
  async function step(n, label) {
    status.textContent = label;
    const from = progress,
      started = performance.now();
    do {
      const elapsed = (await frame()) - started;
      progress = Math.round(
        from + (n - from) * (reduced ? 1 : clamp(elapsed / 175)),
      );
      loader.style.setProperty("--progress", progress + "%");
      $("#pct").textContent = progress + "%";
    } while (progress < n);
  }
  for (let i = 0; i < 34; i++) {
    const spark = document.createElement("i");
    spark.style.cssText =
      "left:" +
      ((i * 37) % 100) +
      "%;top:" +
      (54 + ((i * 11) % 35)) +
      "%;animation-delay:-" +
      ((i * 0.31) % 2.5) +
      "s";
    $(".embers").appendChild(spark);
  }
  try {
    const portrait=$("#coverU").cloneNode();
    portrait.removeAttribute("id");
    royal.prepend(portrait, $(".embers").cloneNode(true));
    await step(10, "Loading fighter artwork");
    await Promise.all([
      document.querySelector("#coverU").decode(), cityReady,
      expansionReady,
      atlasReady,
      document.fonts.load("16px Anton"),
    ]);
    await step(35, "Preparing fighters");
    for (let i = 0; i < 3; i++) {
      sculpt(i, false);
      sculpt(i, true);
    }
    await step(54, "Building the arena");
    menu();
    await frame();
    preview(performance.now() + 100);
    if (!renderer || !actors.length) throw Error("WebGL 2 unavailable");
    await step(78, "Compiling lighting");
    if (renderer.compileAsync) await renderer.compileAsync(scene, cam);
    await step(94, "Preparing first frame");
    renderer.render(scene, cam);
    await frame();
    await step(100, "Ready to fight");
    await wait(
      Math.max(320, (reduced ? 2300 : 3700) - (performance.now() - start)),
    );
  } catch (e) {
    console.error(e);
    status.textContent = "Startup interrupted";
    modal(
      "<h2>Loading issue</h2><p>Extract the entire ZIP or open the standalone HTML. Use Chrome or Edge with WebGL 2 and graphics acceleration enabled.</p>",
      [["Retry", () => location.reload()]],
    );
    $("#box").oncancel = (e) => e.preventDefault();
    return;
  }
  loader.classList.add("out");
  $("#select").inert = false;
  requestAnimationFrame(loop);
  setTimeout(() => loader.remove(), 380);
}
function matchup() {
  const panel = $("#standoff");
  panel.hidden = training || round !== 1;
  if (panel.hidden) return;
  all(".versus>div").forEach((div, i) => {
    div.querySelector("i").style.cssText = tile(ids[i]);
    div.querySelector("b").textContent = names[ids[i]];
  });
  panel.querySelector("span").textContent =
    stages[map].toUpperCase() + "   /   BEST OF 3";
}
// Host owns the lobby. Each side can change only its own selection.
function lobbyView() {
  const who = net.role === "host" ? 0 : 1,
    ready = net.locked;
  if (!ready) return;
  let side = ready[who],
    other = ready[1 - who];
  modal(
    "<h2>Pick your fighter</h2><small>" +
      stages[map].toUpperCase() +
      "　 /　 YOU ARE P" +
      (who + 1) +
      '</small><div class="picks">' +
      names
        .map((name, i) => {
          let owner = ids.indexOf(i);
          return (
            '<button data-pick="' +
            i +
            '" ' +
            (side || (owner === 1 - who && other) ? "disabled" : "") +
            ' class="' +
            (owner === who ? "mine" : owner >= 0 ? "theirs" : "") +
            '"><i class="face" style="' +
            tile(i) +
            '"></i><b>' +
            name +
            "</b><span>" +
            (owner < 0
              ? "AVAILABLE"
              : (owner === who ? "YOU" : "FRIEND") +
                (ready[owner] ? " ✓" : "")) +
            "</span></button>"
          );
        })
        .join("") +
      '</div><p id="lobbyTip">' +
      (side
        ? "Waiting for your friend…"
        : other
          ? "Your friend is ready."
          : "Pick a portrait, then tap Ready.") +
      "</p>",
    [],
  );
  for (const b of all("[data-pick]"))
    b.onclick = () => lobbyAction({ pick: Number(b.dataset.pick) });
  let btn = document.createElement("button");
  btn.textContent = side ? "Unready" : "Ready";
  btn.id = "ready";
  btn.onclick = () => lobbyAction({ lock: !side, choice: ids[who] });
  let leave = document.createElement("button");
  leave.textContent = "Leave";
  leave.onclick = () => {
    $("#box").close();
    home();
  };
  $("#inner").append(btn, leave);
  previewDirty = true;
  menu();
}
function lobbyAction(action) {
  if(action.pick===2)presentNawab();
  if (net.role === "host") applyPick(0, action);
  else if (net.conn?.open) net.conn.send({ vote: action });
}
function applyPick(i, msg) {
  if (!net.locked || phase !== "menu" || !msg) return;
  const j = 1 - i;
  if (!net.locked[i] && validPick(msg.pick)) {
    if (ids[j] === msg.pick) {
      if (net.locked[j]) return;
      ids[j] = ids[i];
    }
    ids[i] = msg.pick;
  }
  if (typeof msg.lock === "boolean" && msg.choice === ids[i])
    net.locked[i] = msg.lock;
  const play = net.locked.every(Boolean);
  net.conn.send({ lobby: true, ids, map, locked: net.locked, play });
  if (play) launchOnline();
  else lobbyView();
}
function launchOnline() {
  if(royal.open)royal.close();
  $("#box").close();
  local = true;
  net.playing = true;
  start();
  if (phase === "menu") roomError("Could not start the 3D arena.");
}

// Name, pose, wind-up + recovery, reach, hit fraction, travel, base damage,
// launch velocity, knockback. Index matches the E/R buttons.
const arts = [
  [
    ["Nazar Baan", "c", 0.71, 3.55, 0.41, 0.12, 15, 0, 0.74],
    ["Udaan", "u", 0.69, 1.92, 0.36, 0.46, 17, 4.2, 0.34],
  ],
  [
    ["Chingaari", "k", 0.57, 1.65, 0.44, 1.85, 14, 0, 0.45],
    ["Aandhi", "h", 0.75, 2.35, 0.43, 0.53, 17, 2.7, 0.87],
  ],
  [
    ["Sheet Lehar", "l", 0.86, 3.05, 0.47, 0.21, 16, 0, 0.45],
    ["Shahi Mukka", "c", 0.94, 1.86, 0.48, 0.64, 20, 3.1, 1.45],
  ],
];
arts.push(
  [
    ["Teer", "c", 0.68, 3.23, 0, 0.26, 15, 0, 0.7],
    ["Ghera", "h", 0.72, 2.18, 0, 0.83, 17, 2.2, 0.69],
  ],
  [
    ["Saaz", "l", 0.81, 2.82, 0, 0.25, 16, 0, 0.58],
    ["Awaaz", "u", 0.74, 1.82, 0, 0.72, 18, 3.9, 0.56],
  ],
  [
    ["Chattan", "k", 0.84, 1.86, 0, 1.1, 17, 1.6, 0.52],
    ["Bhu Vaar", "l", 0.96, 3.1, 0, 0.13, 18, 0, 1.1],
  ],
  [
    ["Angaar", "h", 0.64, 2.1, 0, 1.15, 15, 2.3, 0.86],
    ["Tapish", "c", 0.62, 2.61, 0, 0.49, 16, 1, 0.64],
  ],
  [
    ["Loha Panja", "u", 0.78, 1.82, 0, 0.91, 18, 4.3, 0.47],
    ["Surya Kiran", "c", 0.86, 3.76, 0, 0.08, 15, 0, 0.99],
  ],
  [
    ["Parchhai", "l", 0.74, 2.14, 0, 0.84, 16, 0, 0.83],
    ["Andhkaar", "k", 0.85, 1.89, 0, 1.28, 18, 3, 0.68],
  ],
  [
    ["Taal", "k", 0.58, 1.67, 0, 1.68, 14, 2.2, 0.4],
    ["Theka", "l", 0.67, 2.68, 0, 0.33, 16, 0, 0.76],
  ],
  [
    ["Patang", "u", 0.88, 2.02, 0, 0.72, 17, 4.9, 0.31],
    ["Garaj", "h", 0.91, 2.41, 0, 0.58, 19, 3.5, 1.2],
  ],
);
arts.push([
 ["Phisal Patti","l",.83,2.26,0,.83,16,1.2,1.32],
 ["Udaan","u",.94,1.94,0,.66,18,5.2,.35]
]);
// Land the move on the final phrase, leaving time for follow-through.
function voiceImpact(id, slot) {
  return clamp((voiceBank[id][slot].seconds - 0.135) / 5, 0.36, 0.79);
}
function art(f, slot, linked = false) {
  if (f.energy < 40) {
    if (!f.i || local) show("Special needs 40 energy", 0.65);
    return;
  }
  const [name, code, duration, reach, , dash, damage, lift, push] =
    arts[f.skin][slot];
  const frame = voiceImpact(4 + f.skin, slot);
  f.energy -= 40;
  f.block = f.low = false;
  f.chain = "";
  f.alt = code === "c" || code === "u";
  f.act = {
    began: tm,
    skill: slot,
    code,
    duration,
    reach,
    frame,
    dash,
    damage,
    lift,
    push,
    type:
      code === "l" ? "sweep" : code === "h" || code === "k" ? "kick" : "punch",
    heavy: true,
    time: 0,
    linked,
  };
  show((linked ? "CHAIN  •  " : "") + name, duration + 0.23);
  tone(
    [290, 88, 130][f.id],
    duration * frame,
    ["sine", "sawtooth", "triangle"][f.id],
    [1140, 550, 35][f.id],
    0.08,
  );
  tone(slot ? 175 : 225, 0.23, "triangle", slot ? 710 : 55, 0.06);
}
