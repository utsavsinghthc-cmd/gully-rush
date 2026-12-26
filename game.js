const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const names = ["Nayan", "Tejas", "Nawab"],
  special = ["Teesri Nazar", "Bijli Vaar", "Shahi Daawat"],
  style = ["Counter", "Speed", "Power"];
const stages = [
  "Patang Heights",
  "Metro 09",
  "Him Peak",
  "Ember Fort",
  "Jade Falls",
  "Orbit 7",
];
// Outfit, guard family, impact colour, signature, build, ultimate range, dash.
const roster = [
  ["Lakshya", 1, "#114869", "#25edff", "Arjun Baan", 0.965, 2.15, 1.86],
  ["Zafar", 0, "#4d2873", "#c09cff", "Goonj", 1, 3.42, 0.27],
  ["Bhairav", 2, "#592634", "#ffb831", "Bhukamp", 1.19, 2.24, 0.54],
  ["Veer", 1, "#831c30", "#ff6440", "Agni Chakra", 1.02, 2.63, 1.26],
  ["Lohit", 0, "#8e1724", "#76efff", "Vajra Kiran", 1.11, 3.62, 0.19],
  ["Kaal", 2, "#104731", "#5dff89", "Kaal Chakra", 1.125, 1.95, 1.09],
  ["Raag", 1, "#352c42", "#c1f546", "Dhol Dhamaka", 0.99, 2.44, 1.52],
  ["Gagan", 2, "#98552d", "#ffcd65", "Aasmaan", 1.16, 2.38, 0.67],
  ["Aarav",1,"#172552","#12e5d6","Taara Vaar",1,2.48,1.18],
];
const outfit = (i) => roster[i - 3],
  rig = (i) => outfit(i)?.[1] ?? i;
for (const [name, id, , , ultimate] of roster) {
  names.push(name);
  style.push(style[id]);
  special.push(ultimate);
}
const fierce = [
  "Drishti Jaal",
  "Mahatoofan",
  "Shahi Badla",
  "Achook Baan",
  "Mehfil Garaj",
  "Parvat Tod",
  "Jwala Mukhi",
  "Vajra Visphot",
  "Mahakaal",
  "Naad Visphot",
  "Megh Prahar", "Jashn Toofaan",
];
const ultimate = (f) => (f.hot ? fierce : special)[f.skin];
const voiceSlot = (f) => f.act.skill ?? (f.hot ? 3 : 2);
const verdictSlot = (i) => voiceBank[3].length - names.length + i;
const validPick = (i) => Number.isInteger(i) && i >= 0 && i < names.length;
const validMap = (i) => Number.isInteger(i) && i >= 0 && i < stages.length;
const ids = [11, 1],
  keys = new Set(),
  queues = [[], []],
  controls = [
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "a",
      "z",
      "g",
      "l",
      "s",
      "x",
      "e",
      "r",
    ],
    ["j", "l2", "i", "k", "1", "2", "3", "0", "4", "5", "6", "7"],
  ];
let slot = 0,
  map = 0,
  level = 1,
  local = false,
  phase = "menu",
  fs = [],
  score,
  round,
  hot,
  paused = false,
  clock,
  delay,
  tm = 0,
  notice = 0,
  stop = 0,
  ai,
  ctx,
  mute = false,
  music = true,
  beat = 0,
  won;
function tile(i, hot = false) {
  if(i===2)return "background:#752e1d var(--nawab) "+(hot?"100%":"0%")+" center / 200% auto no-repeat";
  if(i===11)return "background: #173967 var(--utsav) "+(hot?"100%":"0%")+" 45% / 200% auto no-repeat";
  if (i >= 3)
    return (
      (hot && excitedPoints[i]
        ? "background-image:var(--excitedFaces);background-color:"
        : "background-image:var(--guestFaces);background-color:") +
      outfit(i)[2] +
      ";background-position:" +
      (((i - 3) % 4) * 100) / 3 +
      "% " +
      (i >= 7 ? 100 : 0) +
      "%;" +
      (hot ? "filter:brightness(1.24) saturate(1.45)" : "")
    );
  return "background-position:" + (i * 100) / 3 + "% " + (hot ? 100 : 0) + "%";
}
const royal = $("#royal");
let royalTimer;
function presentNawab(){
  if(royal.open || phase!=="menu") return;
  royal.showModal();
  royalTimer=setTimeout(()=>royal.close(), 3000);
  tone(147,.38,"triangle",294,.09);
}
royal.querySelector("button").onclick=()=>royal.close();
royal.onclose=()=>clearTimeout(royalTimer);
function choose(id) {
  if(id===2) presentNawab();
  if (ids[1 - slot] === id) ids[1 - slot] = ids[slot];
  ids[slot] = id;
  slot = 1 - slot;
  menu();
  tone(420);
}
function menu() {
  previewDirty = true;
  updateLobby();
  $("#p1").textContent = "P1  /  " + names[ids[0]];
  $("#p2").textContent = (local ? "P2" : "CPU") + "  /  " + names[ids[1]];
  $("#p1").classList.toggle("active", !slot);
  $("#p2").classList.toggle("active", !!slot);
  $("#mode").textContent = local ? "2 Players ⇄" : "VS CPU ⇄";
  $("#cards").innerHTML = names
    .map((name, i) => {
      let k = ids.indexOf(i);
      return (
        '<button class="card ' +
        (k >= 0 ? "chosen" : "") +
        '" style="--c:' +
        (k ? "#67deff" : "#ffcf24") +
        '"><i class="face" style="' +
        tile(i) +
        '"></i><div><b>' +
        name +
        "</b><small>" +
        style[i].toUpperCase() +
        "　 /　 " +
        special[i] +
        "</small></div>" +
        (k < 0
          ? ""
          : "<span>" + (k ? (local ? "P2" : "CPU") : "P1") + "</span>") +
        "</button>"
      );
    })
    .join("");
  all(".card").forEach((o, i) => (o.onclick = () => choose(i)));
  const wild = document.createElement("button");
  wild.className = "wild";
  wild.innerHTML = "<b>?</b>Random";
  wild.onclick = () => {
    const pool = names.map((_, i) => i).filter((i) => !ids.includes(i));
    choose(pool[Math.floor(Math.random() * pool.length)]);
  };
  wild.textContent="Random";
  $("nav .wild")?.remove();
  $("nav").append(wild);
  $("#levels").hidden = local;
  all("#levels button").forEach((o, i) => {
    o.classList.toggle("active", i === level);
    o.onclick = () => {
      level = i;
      menu();
    };
  });
  $("#maps").innerHTML = stages
    .map((n) => "<button>" + n + "</button>")
    .join("");
  all("#maps button").forEach((o, i) => {
    o.classList.toggle("active", i === map);
    o.onclick = () => {
      map = i;
      menu();
    };
  });
}
$("#p1").onclick = () => {
  slot = 0;
  menu();
};
$("#p2").onclick = () => {
  slot = 1;
  menu();
};
$("#mode").onclick = () => {
  local = !local;
  menu();
};
function tone(f, d = 0.09, type = "sine", end = f * 0.58, vol = 0.07) {
  if (!ctx || mute || !prefs.volume) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    now = ctx.currentTime;
  o.type = type;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, now + d);
  g.gain.value =
    ((vol * prefs.volume) / 100) *
    (speaking?.node?.buffer?.duration ? 0.66 : 1);
  g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(now + d);
}
// The MP3 bank travels with the game. No speech engine, voice packs or requests.
let activeSpeaker = -1;
const decoded = new Map();
let voiceGate = 0,
  hitCount = 0,
  captionOff = 0,
  serial = 0,
  speaking = null;
function decodeClip(clip) {
  if (!decoded.has(clip)) {
    const job = audioBytes().then(bytes=>new Promise((resolve,reject)=>
      ctx.decodeAudioData(bytes.slice(clip.offset,clip.end),resolve,reject)
    )).catch(e=>{decoded.delete(clip);throw e});
    decoded.set(clip,job);
  }
  return decoded.get(clip);
}
function silenceVoice() {
  ++serial;
  const old = speaking;
  speaking = null;
  if (old?.node) {
    const t = ctx.currentTime;
    old.gain.gain.setTargetAtTime(0, t, 0.009);
    old.node.stop(t + 0.045);
  }
  if (old?.audio) old.audio.pause();
}
function initAudio() {
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (Engine) {
    ctx ??= new Engine();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
}
// Decode on the first gesture. The mixer and rig share a 60 Hz amplitude track.
const tracks = new WeakMap();
function speechTrack(buffer) {
  if (tracks.has(buffer)) return tracks.get(buffer);
  const audio = buffer.getChannelData(0),
    size = Math.round(buffer.sampleRate / 60);
  const rms = [];
  for (let i = 0; i < audio.length; i += size) {
    let sum = 0;
    for (let j = i; j < Math.min(audio.length, i + size); j += 3)
      sum += audio[j] * audio[j];
    rms.push(Math.sqrt((3 * sum) / size));
  }
  const reference = Math.max(
    0.024,
    [...rms].sort((a, b) => b - a)[Math.floor(rms.length * 0.09)],
  );
  const envelope = rms.map(
    (x, i) =>
      clamp(
        ((rms[i - 1] || 0) * 0.22 +
          x * 0.56 +
          (rms[i + 1] || 0) * 0.22 -
          0.004) /
          reference,
      ) ** 0.74,
  );
  tracks.set(buffer, envelope);
  return envelope;
}
let warmed = false;
function warmCast() {
  if (warmed === ids.join() || !prefs.voice || mute) return;
  initAudio();
  if (!ctx) return;
  warmed = ids.join();
  const queue = [
    voiceBank[3][3],
    ...ids.flatMap((i) => voiceBank[rig(i)].slice(0, 7)),
    ...ids.flatMap((i) => [...voiceBank[i + 4], voiceBank[3][verdictSlot(i)]]),
    ...voiceBank.slice(0, 3).flatMap((bank) => bank.slice(0, 7)),
  ];
  async function worker() {
    while (queue.length) {
      try {
        speechTrack(await decodeClip(queue.shift()));
      } catch {
        /* use media element fallback */
      }
    }
  }
  worker();
  worker();
}
addEventListener("pointerdown", warmCast, { once: true });
addEventListener("keydown", warmCast, { once: true });
function clockMs() {
  return ctx ? ctx.currentTime * 1000 : performance.now();
}
function mouthLevel(id) {
  const s = speaking;
  if (!s || s.id !== id) return 0;
  if (s.audio)
    return s.audio.paused ? 0 : 0.38 + 0.32 * sin(s.audio.currentTime * 21);
  const at =
    (ctx.currentTime -
      s.start -
      Math.min(0.18, ctx.outputLatency || 0) +
      0.021) *
    60;
  if (at < 0) return 0;
  const i = Math.floor(at);
  return T.MathUtils.lerp(s.envelope[i] || 0, s.envelope[i + 1] || 0, at - i);
}
function resumeGame() {
  paused = false;
  prev = performance.now();
  initAudio();
  if (speaking?.audio) speaking.audio.play().catch(() => {});
}
function syncCaption() {
  if (captionOff && clockMs() >= captionOff) {
    $("#dialogue").hidden = true;
    captionOff = 0;
  }
}
async function playClip(id, index, mode, offset = 0) {
  if (!prefs.voice || mute || !prefs.volume) return false;
  const clip = voiceBank[id][index];
  silenceVoice();
  const current = serial;
  const level =
    (prefs.volume / 100) *
    (mode === "hit" ? 0.44 : mode === "winner" ? 0.92 : 0.79);
  try {
    initAudio();
    if (!ctx) throw Error("Web Audio unavailable");
    const buffer = await decodeClip(clip);
    if (current !== serial) return false;
    if (mode === "skill") {
      const active = powerAction(fs);
      if (!active || active.skin + 4 !== id || phase !== "fight") return false;
      offset = Math.max(offset, (5 * active.act.time) / active.act.duration);
    }
    const node = ctx.createBufferSource(),
      gain = ctx.createGain();
    node.buffer = buffer;
    gain.gain.value = level;
    node.connect(gain).connect(ctx.destination);
    const envelope = speechTrack(buffer);
    const start = ctx.currentTime;
    if (offset >= buffer.duration) return false;
    speaking = { id, index, mode, node, gain, start: start - offset, envelope };
    if (mode !== "sample") {
      captionOff = (start + buffer.duration - offset) * 1000 + 120;
      voiceGate = Math.max(voiceGate, captionOff);
    }
    node.onended = () => {
      if (current === serial) speaking = null;
    };
    node.start(start, offset);
    return true;
  } catch {
    if (current !== serial) return false;
    const data=await audioBytes().catch(()=>null);
    if(!data || current!==serial)return false;
    const url=URL.createObjectURL(new Blob([data.slice(clip.offset,clip.end)],{type:"audio/mpeg"}));
    const audio=new Audio(url);
    audio.onloadeddata=audio.onerror=()=>URL.revokeObjectURL(url);
    audio.volume = level;
    speaking = { id, index, audio, mode };
    if (offset) audio.currentTime = offset;
    audio.onended = () => {
      if (current === serial) speaking = null;
    };
    try {
      await audio.play();
      return true;
    } catch {
      if (current === serial) speaking = null;
      return false;
    }
  }
}
function sayHindi(index, id, mode, offset = 0, who = id) {
  const now = clockMs();
  if (mode === "hit" && now < voiceGate) return false;
  const clip = voiceBank[id][index];
  const ms = Math.max(
    mode === "hit" ? 930 : 1550,
    (clip.seconds - offset) * 1000 + 155,
  );
  voiceGate = now + ms;
  const note = $("#dialogue");
  activeSpeaker = who;
  captionOff = 0;
  note.hidden = mode === "winner" || mode === "intro";
  note.textContent =
    (id === 3 ? "Sheru Bhai" : names[who]) + "  •  " + clip.caption;
  note.style.setProperty(
    "--ink",
    ["#ff866c", "#62ffc4", "#76caff", "#ffdc49"][id] ??
      outfit(who)?.[3] ??
      "#ffe779",
  );
  captionOff = now + ms;
  playClip(id, index, mode, offset);
  return true;
}
function resetPresentation() {
  voiceGate = hitCount = 0;
  captionOff = 0;
  silenceVoice();

  $("#dialogue").hidden = $("#powerCard").hidden = $("#decision").hidden = true;
  $("#powerCard").dataset.move = "";
  $("#decision").dataset.round = "";
  document.body.classList.remove("cut", "verdict");
}
function contactVoice(attacker, defender) {
  const hurt = hitCount % 2 === 1,
    id = hurt ? defender : attacker;
  if (sayHindi((id===11?4:3) + (hitCount % 4), id===11?15:rig(id), "hit", 0, id)) hitCount++;
}
function powerAction(pair) {
  return pair.find(
    (f) => f.act && (f.act.skill !== undefined || f.act.type === "super"),
  );
}
function powerScale(f) {
  if (!f) return 1;
  // Advance only the performer over the five-second clip.
  return f.act.duration / 5;
}
const royalLength=6.4;
function royalWin(){
  return (phase==="result" || phase==="end") && score[won]===2 && ids[won]===2;
}
function finalTime(){return (royalWin()?royalLength:3.96)-delay}
let scoreCue="", scoreSource, scoreGain, scoreVersion=0, unlocked=false;
function unlockScore(){
  unlocked=true;
  if(!mute && music) initAudio();
  scoreMix();
}
for(const evt of ["pointerdown","keydown"])addEventListener(evt,unlockScore,{once:true});
function scoreMix(){
  if(!unlocked)return;
  const next=!mute && music && prefs.volume && !document.hidden ?
    (royal.open?"entry":royalWin() && phase==="result"?"victory":"title"):"";
  if(next!==scoreCue){
    scoreCue=next;
    const version=++scoreVersion;
    if(scoreSource){
      scoreGain.gain.setTargetAtTime(0,ctx.currentTime,.048);
      scoreSource.stop(ctx.currentTime+.26);
      scoreSource=null;
    }
    if(!next)return;
    if(!ctx)initAudio();
    if(!ctx)return;
    decodeClip(soundtrack[next==="title" ? 0 : next==="entry" ? 1 : 2]).then(buf=>{
      if(version!==scoreVersion)return;
      const node=ctx.createBufferSource();
      node.buffer=buf;
      node.loop=next==="title";
      scoreGain=ctx.createGain();
      scoreGain.gain.value=0;
      node.connect(scoreGain).connect(ctx.destination);
      node.start(0,next==="victory"?clamp(finalTime(),0,buf.duration):0);
      scoreSource=node;
    }).catch(()=>{});
  }
  if(scoreSource){
    const level=speaking?.mode==="winner" ? .095 : speaking ? .14 :
      scoreCue==="title"?(phase==="menu" ? .49 : .21):.52;
    scoreGain.gain.setTargetAtTime(level*prefs.volume/100,ctx.currentTime,.07);
  }
}
document.addEventListener("visibilitychange",scoreMix);
function presentation(pair) {
  const caster = phase === "fight" && powerAction(pair);
  const card = $("#powerCard");
  if (caster) {
    const a = caster.act,
      slot = voiceSlot(caster),
      id = caster.id;
    const token = [caster.i, a.began, slot].join("-");
    if (card.dataset.move !== token) {
      card.dataset.move = token;
      card.querySelector("i").style.cssText = tile(caster.skin, caster.hot);
      card.querySelector("small").textContent =
        names[caster.skin] + (caster.skin===2?"  /  UNBLOCKABLE":"") +
        "  /  " +
        (slot === 3 ? "EXCITED" : slot === 2 ? "ULTIMATE" : "SPECIAL");
      card.querySelector("b").textContent =
        slot >= 2 ? ultimate(caster) : arts[caster.skin][slot][0];
      card.style.setProperty("--glow", caster.skin===2?"#ffbd49":["#ff573b", "#18f7ac", "#4ba2ff"][id]);
      card.classList.toggle("rightSide", !!caster.i);
      // Join an already-running move at the correct clip position, including guest frames.
      const offset = (5 * a.time) / a.duration;
      if (offset < voiceBank[4 + caster.skin][slot].seconds)
        sayHindi(slot, 4 + caster.skin, "skill", offset, caster.skin);
      tone([185, 330, 110][id], 0.37, "triangle", 660, 0.045);
    }
    card.hidden = a.time / a.duration > 0.8;
    document.body.classList.toggle("cut", !card.hidden);
  } else if (card.dataset.move) {
    if (speaking?.mode === "skill") {
      silenceVoice();
      voiceGate = 0;
      $("#dialogue").hidden = true;
    }
    card.dataset.move = "";
    card.hidden = true;
    document.body.classList.remove("cut");
  }
  if (phase === "result" && score[won] === 2 && finalTime() > .71) {
    const banner = $("#decision");
    if (banner.hidden) {
      const winner = ids[won];
      $("#call").textContent = $("#event").textContent = "";
      document.body.classList.add("verdict");
      banner.hidden = false;
      banner.classList.toggle("coronation", winner===2);
      banner.querySelectorAll("i").forEach(el=>el.remove());
      if(winner===2 && prefs.motion)for(let n=0;n<44;n++){
        const foil=document.createElement("i");
        foil.style.left=((n*37)%96)+"%";
        foil.style.animationDelay=(2.28+(n*17%36)/18)+"s";
        banner.append(foil);
      }
      banner.querySelector("small").textContent=winner===2?"SHERU BHAI  /  LUCKNOW KE ASLI NAWAB":"SHERU BHAI KA FAISLA";
      banner.querySelector("b").textContent = winner===2?"UTSAV SINGH":names[winner] + " JEET GAYE!";
      sayHindi(verdictSlot(winner), 3, "winner");
      tone(634, 0.29, "triangle", 905, 0.055);
    }
  }
}
function winnerCard() {
  const lose = 1 - won,
    other = names[ids[lose]];
  const roasts = [
    "Bhai, controller connected tha ya bas confidence?",
    "Itna dodge toh attendance bhi nahi karti!",
    "Bhai, tu fight kar raha tha ya tutorial dekh raha tha?",
    "Lag tha? Haan bhai, maan liya. Ab rematch?",
    "Tera plan kya tha, punches gin ke jeetna?",
  ];
  const line =
    roasts[(matchStats[won].damage + round + ids[lose]) % roasts.length];
  return (
    '<div class="award"><i class="face dog"></i><div><small>SHERU BHAI KA FAISLA</small><h2>' +
    names[ids[won]] +
    ' jeet gaye!</h2></div></div><div class="scoreline">' +
    names[ids[0]] +
    "　 " +
    score.join(" – ") +
    "　 " +
    names[ids[1]] +
    '</div><div class="roast" role="status"><strong>' +
    other +
    ",</strong> " +
    line +
    "</div>" +
    statsTable()
  );
}
function bark() {
  tone(310, 0.14, "sawtooth", 84, 0.055);
  tone(196, 0.16, "triangle", 108);
}
function modal(html, buttons) {
  $("#inner").innerHTML = html;
  for (let [label, action] of buttons) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      $("#box").close();
      action();
    };
    $("#inner").append(b);
  }
  if (!$("#box").open) $("#box").showModal();
}
function help() {
  modal(
    "<h2>Move list</h2><p>Pick a slot, then a fighter. Switch VS CPU to local two-player, or open Play with a friend. Each friend picks a fighter. The host picks the arena.</p><p><strong>Solo, online and P1</strong>　Arrows to move, jump and crouch. Hold back to block. Nawab’s E, R and Super pierce guard. Stay outside their reach. A jab · S heavy punch · Z quick kick · X heavy kick · G grab · Space super.</p><p>Mobile joystick works both ways. Push up to jump. Tap a pair in portrait for an instant combo. Hold down and kick for a sweep. Press two attacks together for a dual strike. E / R spend 40 energy. Link after a final combo hit. See Combos for the full list. A full blue bar unlocks your super.</p><p><strong>Local P2</strong>　I J K L to move. 1 and 4 punch, 2 and 5 kick, 3 grabs, 6 / 7 specials, 0 super.</p><p>Esc pause or leave online · M music · N mute. Round 1 loser gets 17% more speed and 15% more damage.</p>",
    [["Back", () => {}]],
  );
}
$("#help").onclick = help;
function clearInput() {
  keys.clear();
  queues.forEach((q) => (q.length = 0));
}
function home() {
  if (paused) resumeGame();
  resetPresentation();
  $("#standoff").hidden = true;
  training = false;
  clearCombo();
  disconnectRoom();
  phase = "menu";
  paused = false;
  clearInput();
  silenceVoice();
  $("#select").hidden = false;
  resize();
  for (let s of ["#hud", "#pad", "#pause", "#tips"]) $(s).hidden = true;
  $("#call").textContent = $("#event").textContent = "";
  menu();
}
function pause() {
  if (net.role && phase !== "menu" && phase !== "end") {
    releaseAll();
    return modal("<h2>Leave match?</h2>The online fight keeps running.", [
      ["Stay", () => {}],
      ["Leave", home],
    ]);
  }
  if (phase === "menu" || phase === "end" || paused) return;
  paused = true;
  ctx?.suspend().catch(() => {});
  speaking?.audio?.pause();
  releaseAll();
  modal(
    "<h2>Time out</h2><p>Hold back to guard. Get close and grab to break a block. Use your super when the blue meter fills.</p>",
    [
      ["Resume", resumeGame],
      ...(training && phase === "fight" && !fs[0].act
        ? [
            [
              fs[0].hot ? "Try Normal" : "Try Excited",
              () => {
                fs[0].hot = !fs[0].hot;
                document.querySelector(".bar .face").style.cssText = tile(
                  fs[0].skin,
                  fs[0].hot,
                );
                resumeGame();
              },
            ],
          ]
        : []),
      [
        "Moves",
        () =>
          modal(
            "<h2>Controls</h2><p>P1 arrows + A/S punches, Z/X kicks, G grab, E/R specials, Space super. P2 IJKL + 1/4 punches, 2/5 kicks, 3 grab, 6/7 specials, 0 super.</p>",
            [["Resume", resumeGame]],
          ),
      ],
      ["Combos", () => comboList(true)],
      ["Settings", () => settings(true)],
      ["Restart", start],
      ["Quit", home],
    ],
  );
}
$("#pause").onclick = pause;
$("#box").oncancel = (e) => {
  if (speaking && (!paused || speaking.mode === "sample")) silenceVoice();
  if (phase === "end") e.preventDefault();
  else if (net.role && phase === "menu") disconnectRoom();
  else if (paused) resumeGame();
};
addEventListener("blur", () => {
  releaseAll();
  if (!net.role) pause();
});
function start() {
  clearCombo();
  matchStats = [0, 1].map(() => ({ hits: 0, best: 0, damage: 0, blocks: 0 }));
  if (net.role) training = false;
  if (training) local = false;
  if (!net.role) persist();
  try {
    if (
      renderer &&
      previewKey === [...ids, map].join() &&
      phase === "menu" &&
      actors.length === 2
    ) {
      ref.p.visible = true;
      ref.lift = 0;
      ref.p.position.x = 0;
      ref.zoom = 0;
    } else arena(map, ids);
  } catch (e) {
    console.error(e);
    modal(
      "<h2>3D unavailable</h2>Enable WebGL 2 and graphics acceleration in Chrome or Edge, then reload.",
      [["Back", home]],
    );
    return;
  }
  initAudio();
  warmCast();
  $("#select").hidden = true;
  for (let s of ["#hud", "#pad", "#pause", "#tips"]) $(s).hidden = false;
  resize();
  paused = false;
  score = [0, 0];
  round = 1;
  hot = -1;
  tm = beat = stop = 0;
  silenceVoice();
  nextRound();
}
$("#go").onclick = start;
function nextRound() {
  resetPresentation();
  clearInput();
  clearCombo();
  clock = 60;
  phase = "intro";
  delay = training ? 0.8 : round === 1 ? 3.05 : 2;
  matchup();
  if (round === 1 && !training) sayHindi(3, 3, "intro");
  ai = { wait: 0, move: 0, low: false };
  notice = 0;
  fs = ids.map((skin, i) => ({
    skin,
    id: rig(skin),
    i,
    x: i ? 2 : -2,
    y: 0,
    vy: 0,
    dir: i ? -1 : 1,
    hp: 100,
    energy: 0,
    hot: i === hot,
    stun: 0,
    down: 0,
    chain: "",
    last: -2,
    buffer: queues[i],
  }));
  all(".bar").forEach((o, i) => {
    let f = fs[i];
    o.innerHTML =
      '<i class="face" style="' +
      tile(f.skin, f.hot) +
      '"></i><div><b>' +
      names[f.skin] +
      " " +
      (score[i] ? "● ○" : "○ ○") +
      "</b><small>" +
      (f.hot ? "EXCITED" : "NORMAL") +
      '</small><div class="track"><div></div></div><div class="track"><div></div></div></div>';
  });
  $("#tips").textContent =
    local && !net.role
      ? "P1   ARROWS + A S Z X G E R SPACE　　 /　　 P2   I J K L + 1 4 2 5 3 6 7 0"
      : "ARROWS   MOVE　　 A / S   PUNCH　　 Z / X   KICK　　 G   GRAB　　 E / R   SPECIAL　　 SPACE   SUPER";
  $("#call").textContent = training ? "Practice" : "Round " + round;
  if (training) {
    fs[0].energy = 100;
    $("#tips").textContent =
      "PRACTICE     •     A+S    A+Z    A+X    S+Z    S+X    Z+X     •     E / R   SPECIAL     •     ESC   MENU";
  }
  show(
    training
      ? "Unlimited energy"
      : hot < 0
        ? "Sheru Bhai says  •  Ready?"
        : names[ids[hot]] + "  /  Excited mode!",
    1.7,
  );
  tone(625, 0.35, "triangle", 622);
}
function show(msg, d = 0.78) {
  $("#event").textContent = msg;
  notice = d;
}
function updateBars() {
  const intro = $("#standoff");
  if (!intro.hidden && (phase !== "intro" || delay <= 1.62))
    intro.hidden = true;
  all(".bar").forEach((o, i) => {
    const f = fs[i],
      bars = o.querySelectorAll(".track div");
    const rank = score[i] === 2 ? "● ●" : score[i] ? "● ○" : "○ ○";
    const title = names[f.skin] + " " + rank;
    if (o.querySelector("b").textContent !== title)
      o.querySelector("b").textContent = title;
    bars[0].style.width = f.hp + "%";
    bars[0].style.background = f.hp < 28 ? "#fa4059" : "#fddd37";
    bars[1].style.width = f.energy + "%";
    bars[1].style.background = f.energy >= 100 ? "#fff" : "#4eeaff";
    o.querySelector("small").textContent =
      (f.heldAt != null ? "FROZEN" : f.hot ? "EXCITED" : "NORMAL") +
      (f.energy >= 100 ? " · SUPER!" : f.energy >= 40 ? " · SPECIAL" : "") +
      " · " +
      f.energy;
  });
  for (const b of all("#buttons .skill"))
    b.classList.toggle("ready", fs[net.role === "guest" ? 1 : 0].energy >= 40);
  const superReady = fs[net.role === "guest" ? 1 : 0].energy >= 100;
  $('[data-k="l"]').classList.toggle("ready", superReady);
  $("#clock").classList.toggle("urgent", clock <= 10);
  if (training) {
    $("#clock").dataset.now = "training";
    $("#clock").innerHTML = "<div><small>GYM</small>∞</div>";
    return;
  }
  if ($("#clock").dataset.now === round + "-" + Math.ceil(clock)) return;
  $("#clock").dataset.now = round + "-" + Math.ceil(clock);
  $("#clock").innerHTML =
    '<i class="face dog"></i><div><small>R ' +
    round +
    "</small>" +
    Math.ceil(clock) +
    "</div>";
}
function input(k, remote = false) {
  if (net.role && !remote) {
    if (!controls[0].includes(k)) return;
    if (net.role === "guest") {
      sendKey(k, true);
      return;
    }
  }
  if (keys.has(k)) return;
  keys.add(k);
  if (phase !== "fight" || paused) return;
  controls.forEach((c, i) => {
    if ((i && !local) || fs[i].heldAt != null) return;
    let j = c.indexOf(k);
    if (j === 2 && fs[i].y === 0 && !fs[i].stun && !fs[i].act) fs[i].vy = 6.7;
    if (j >= 4) {
      let q = queues[i],
        type = ["punch", "kick", "grab", "super"][j - 4];
      if (j === 8) type = "cross";
      if (j === 9) type = "roundhouse";
      if (j >= 10) {
        if (q.length < 3) q.push({ skill: j - 10, at: tm });
      } else queueStrike(fs[i], j, type);
    }
  });
}
function key(e) {
  let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  return k === " " ? "l" : k === "l" ? "l2" : k;
}
function up(k) {
  if (net.role === "guest" && controls[0].includes(k)) sendKey(k, false);
  keys.delete(k);
}
function releaseAll() {
  for (let k of controls[0]) up(k);
  clearInput();
  resetStick();
}
addEventListener("keydown", (e) => {
  if (
    $("#select").inert ||
    royal.open || $("#box").open ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (e.repeat) {
    e.preventDefault();
    return;
  }
  if (phase === "menu") {
    if (e.key.toLowerCase() === "c") {
      comboList();
      return;
    }
    if (e.key === "Enter" && !e.target.matches("button")) {
      e.preventDefault();
      start();
    } else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      slot = +["ArrowDown", "ArrowUp"].includes(e.key);
      choose(
        (ids[slot] +
          (["ArrowLeft", "ArrowUp"].includes(e.key) ? names.length - 1 : 1)) %
          names.length,
      );
    } else if (e.key.toLowerCase() === "t") {
      map = (map + 1) % stages.length;
      menu();
    } else if (["1", "2", "3"].includes(e.key)) {
      level = +e.key - 1;
      menu();
    }
    return;
  }
  e.preventDefault();
  let k = key(e);
  if (k === "Escape") pause();
  if (k === "m") {
    music = !music;
    persist();
    show("Music " + (music ? "on" : "off"));
  }
  if (k === "n") {
    mute = !mute;
    persist();
    if (mute) silenceVoice();
    show(mute ? "Muted" : "Sound on");
  }
  input(k);
});
addEventListener("keyup", (e) => up(key(e)));
all("[data-k]").forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    b.classList.add("pressed");
    input(b.dataset.k);
  };
  b.onlostpointercapture = () => {
    b.classList.remove("pressed");
    up(b.dataset.k);
  };
  b.oncontextmenu = (e) => e.preventDefault();
});
function brain(f, g, dist, dt) {
  if(level>0)return duelBrain(f,g,dist,dt);
  ai.wait -= dt;
  if (ai.wait > 0 || f.stun || f.act) {
    if (dist < 1.33 && ai.move === f.dir) ai.move = 0;
    return;
  }
  ai.wait = [0.94, 0.65, 0.36][level] + Math.random() * 0.13;
  let r = Math.random();
  ai.low = false;
  ai.move = 0;
  if (dist > 1.52) {
    ai.wait = Math.min(ai.wait, 0.21);
    ai.move = f.dir;
    if (r < 0.08 && f.y === 0) f.vy = 6.7;
    return;
  }
  if (g.act && r < [0.14, 0.39, 0.62][level]) {
    ai.move = -f.dir;
    return;
  }
  if (r < [0.29, 0.16, 0.07][level]) {
    ai.move = -f.dir;
    return;
  }
  if (level && f.energy >= 40 && f.energy < 100 && r > 0.78) {
    f.buffer.push({ skill: r > 0.89 ? 1 : 0, at: tm });
    return;
  }
  let type =
    f.energy >= 100
      ? "super"
      : dist < 1.13 && (g.block || r < 0.25)
        ? "grab"
        : r > 0.61
          ? "kick"
          : "punch";
  ai.low = type === "kick" && r > 0.89;
  if (
    level &&
    !ai.low &&
    !g.act &&
    r > 0.52 &&
    ["punch", "kick"].includes(type)
  )
    type = type === "kick" ? "roundhouse" : "cross";
  f.buffer.push({ type, at: tm });
}
// duration, reach, damage, hit frame
const moves = {
  punch: [0.31, 1.65, 7, 0.31],
  kick: [0.47, 1.92, 11, 0.36],
  grab: [0.55, 1.24, 13, 0.38],
  sweep: [0.55, 1.84, 10, 0.4],
  super: [0.91, 2.58, 27, 0.39],
};
function attack(f, type, forward) {
  if (type === "super" && f.energy < 100) {
    if (!f.i || local) show("Fill the blue meter first");
    return;
  }
  const heavy = type === "cross" || type === "roundhouse";
  if (heavy) type = type === "cross" ? "punch" : "kick";
  if (type === "kick" && f.low) type = "sweep";
  if (type === "super") {
    f.energy = 0;
    show(ultimate(f) + "!", 1);
    tone(140, 0.4, "triangle", 900);
  }
  let [duration, reach, damage, frame] = moves[type];
  if (type === "kick" && !heavy) {
    duration = 0.36;
    damage = 8;
    reach = 1.68;
  }
  if (heavy) {
    duration += 0.135;
    reach += 0.13;
    damage += 5;
    frame = 0.415;
  }
  if (type === "super") {
    // Nayan has the longest reach, Tejas the quickest dash, Nawab the heaviest hit.
    frame = voiceImpact(4 + f.skin, f.hot ? 3 : 2);
    reach = outfit(f.skin)?.[6] ?? [3.14, 2.35, 2.04][f.id];
    duration = [0.9, 0.68, 1.03][f.id];
    damage = [25, 26, 31][f.id];
    if (f.hot)
      reach += [
        0.42, 0.17, 0.29, 0.54, 0.36, 0.19, 0.31, 0.4, 0.57, 0.21, 0.46, 0.45,
      ][f.skin];
  }
  let chain = tm - f.last < 0.84 ? f.chain : "";
  f.chain = (
    chain + (type === "punch" ? "J" : type === "kick" ? "K" : "X")
  ).slice(-3);
  let combo = ["JJJ", "JJK", "JKK", "KK"].some((c) => f.chain.endsWith(c));
  f.alt = heavy;
  f.block = false;
  f.act = {
    began: tm,
    type,
    heavy,
    time: 0,
    duration: duration * (f.id === 1 ? 0.9 : 1),
    reach,
    damage: damage + (combo ? 4 : 0),
    frame,
    combo,
    dash:
      type === "super"
        ? (outfit(f.skin)?.[7] ?? [0.48, 1.6, 0.76][f.id])
        : forward
          ? 0.34
          : 0,
  };
  tone(110, 0.09, "triangle", 270);
}
function step(f, g, dt, elapsed = dt) {
  let c = controls[f.i],
    cpu = f.i && !local,
    dist = Math.abs(g.x - f.x);
  f.gait = T.MathUtils.damp(f.gait || 0, f.moving ? 1 : 0, 19, dt);
  f.duck = T.MathUtils.damp(f.duck || 0, f.low ? 1 : 0, 26, dt);
  f.guard = T.MathUtils.damp(f.guard || 0, f.block ? 1 : 0, 28, dt);

  f.stun = Math.max(0, f.stun - dt);
  f.down = Math.max(0, f.down - dt * 2.45);
  if (cpu && !training) brain(f, g, dist, dt);
  let move = cpu ? ai.move : Number(keys.has(c[1])) - Number(keys.has(c[0]));
  f.vy -= 17 * dt;
  f.y = Math.max(0, f.y + f.vy * dt);
  if (!f.y) f.vy = 0;
  f.block = false;
  f.moving = false;
  if (f.stun) {
    f.low = false;
    return;
  }
  if (!f.act) {
    f.low = !f.y && (cpu ? ai.low : keys.has(c[3]));
    f.block = move === -f.dir && f.y === 0;
    while (f.buffer.length && tm - f.buffer[0].at > 0.71) f.buffer.shift();
    let next = f.buffer[0];
    if (
      next &&
      (next.pair !== undefined ||
        !next.key ||
        !keys.has(c[next.button]) ||
        tm - next.at > 0.093 ||
        cpu)
    ) {
      f.buffer.shift();
      if (next.skill !== undefined) art(f, next.skill);
      else if (next.pair !== undefined) beginPair(f, next.pair);
      else attack(f, next.type, move === f.dir);
    }
    if (!f.act && !f.low) {
      const origin = f.x;
      f.x +=
        move *
        dt *
        (f.id === 1 ? 3.84 : 3.35) *
        (f.hot ? 1.17 : 1) *
        (f.block ? 0.58 : 1);
      // Track signed travel in fighter-local space, including backpedalling.
      const travel=(clamp(f.x,f.i?-4.1:-5,f.i?5:4.1)-origin)*f.dir;
      f.moving=Math.abs(travel)>1e-5;
      f.stride=(f.stride||0)+travel*Math.PI/.79;
    }
  }
  if (f.act) {
    let a = f.act;
    if (a.skill !== undefined || a.type === "super")
      dt = elapsed * powerScale(f);
    a.time += dt;
    if (a.skill !== undefined || a.type === "super") {
      const remaining = 5 * (a.frame - a.time / a.duration);
      if (!a.cued && remaining <= 0.185) {
        a.cued = true;
        tone([520, 870, 250][f.id], 0.185, "triangle", 65, 0.1);
      }
    }
    if (!a.done) {
      const offset = (time) =>
        T.MathUtils.smoothstep(time, 0, a.duration * a.frame);
      f.x += f.dir * a.dash * (offset(a.time) - offset(a.time - dt));
    }
    // A connected final beat can flow directly into a buffered special.
    if (
      a.last &&
      a.connected &&
      f.buffer[0]?.skill !== undefined &&
      f.energy >= 40 &&
      tm - f.buffer[0].at < 0.42 &&
      a.time >= a.frame * a.duration + 0.045
    ) {
      art(f, f.buffer.shift().skill, true);
      return;
    }
    if (a.time >= a.duration) {
      if (a.pair !== undefined && !a.last) {
        pairBeat(f, a.pair, a.index + 1);
        f.act.time = a.time - a.duration;
      } else f.act = null;
    }
  }
}
function resolve(f, g) {
  let a = f.act;
  if (!a || a.done || a.time < a.frame * a.duration) return;
  a.done = true;
  let grab = a.type === "grab",
    sweep = a.type === "sweep",
    sup = a.type === "super",
    skill = a.skill !== undefined;
  if (
    Math.abs(f.x - g.x) > a.reach ||
    g.down > 0.05 ||
    Math.abs(g.y - f.y) >
      (sweep || grab ? 0.36 : sup || (skill && a.code === "u") ? 1.6 : 0.87) ||
    (g.low && a.type === "punch" && !f.low)
  ) {
    f.chain = "";
    f.streak = 0;
    return;
  }
  a.contact = Math.abs(f.x - g.x);
  const royalStrike = f.skin===2 && (a.skill===0 || a.skill===1 || sup);
  if(g.block && royalStrike) show("Guard broken", .52);
  if (g.block && !grab && !royalStrike) {
    matchStats[g.i].blocks++;
    f.streak = 0;
    show("Guard", 0.32);
    tone(320, 0.1, "square", 130);
    burst(g.x, 1.67, "!#51dfff");
    f.chain = "";
    f.streak = 0;
    return;
  }
  let power = (f.hot ? 1.15 : 1) * (f.id === 2 ? 1.08 : 1);
  const damage = Math.min(g.hp, Math.round(a.damage * power));
  g.hp -= damage;
  g.streak = 0;
  f.streak = tm - f.last < 0.88 ? (f.streak || 0) + 1 : 1;
  f.comboDamage = (f.streak === 1 ? 0 : f.comboDamage || 0) + damage;
  const stats = matchStats[f.i];
  stats.hits++;
  stats.damage += damage;
  stats.best = Math.max(stats.best, f.streak);
  if (f.streak >= 2 || training) combo(f.i, f.streak, f.comboDamage);
  if (!skill && !sup) contactVoice(f.skin, g.skin);
  const boot=a.type==="kick"||sweep;
  const force=sup||skill?1.45:a.heavy||grab?1.28:boot?1.06:.81;
  g.reaction=boot?"body":a.heavy||a.code==="u"?"chin":"jab";
  g.force=force;
  impactSound(sup || a.heavy || grab || boot);
  if(!skill&&!sup&&!grab)tone(boot?90:151,boot?.145:.087,"sine",44,.135*force);
  if (training && g.hp === 0) {
    g.hp = 100;
    show("Target reset", 0.6);
  }
  f.energy = clamp(
    f.energy + (sup || skill ? 0 : f.id === 0 ? 26 : 21),
    0,
    100,
  );
  g.energy = Math.min(100, g.energy + 11);
  g.act = null;
  g.chain = "";
  g.stun = sweep || sup || grab ? 0.55 : 0.195;
  g.down = sweep || grab || sup ? 1 : 0;
  const before = g.x;
  g.impact = tm;
  const dual = a.pair !== undefined;
  if (dual && a.last) a.connected = true;
  if (skill) {
    g.stun = sweep ? 0.58 : 0.34;
    g.vy = a.lift;
    a.connected = true;
  }
  g.x +=
    f.dir *
    (skill
      ? a.push
      : sup
        ? 1.26
        : grab
          ? 0.95
          : dual
            ? a.last
              ? 0.48
              : 0.085
            : 0.21);
  if (dual && a.last && a.code === "u") g.vy = 2.95;
  if (dual && a.last && a.code === "l") {
    g.down = 1;
    g.stun = 0.52;
  }
  g.x = clamp(g.x, -5, 5);
  g.push = Math.abs(g.x - before);
  if (sup)
    g.vy =
      [3.8, 3, 2.6, 3.3, 3.6, 4.5, 3.7, 3.2, 4.1, 3.5, 4.8, 4.25][f.skin] +
      (f.hot ? 0.75 : 0);
  burst(
    before-f.dir*.19,
    (sweep||a.code==="l"?.54:skill||sup?1.88:boot?(a.heavy?2.21:1.83):a.heavy?2.48:2.23)+g.y,
    dual || skill ? ["!#ff4747", "!#1affbe", "!#418aff"][f.id] : "!#ff7925", force, f.dir,
  );
  stop = skill ? 0.052 : sup ? 0.074 : dual && !a.last ? .013 : a.heavy ? .078 : boot ? .058 : .044;
  if (skill) tone([850, 490, 92][f.id], 0.27, "triangle", 42, 0.11);
  tone(sup ? 177 : 130, 0.19, "sawtooth", 35);
  if (a.combo) {
    show(f.chain.replaceAll("J", "P") + "  •  Combo!");
    f.chain = "";
  } else if (!skill && (grab || sweep)) show(grab ? "Throw!" : "Sweep!", 0.49);
  f.last = tm;
}
function finish() {
  won = fs[0].hp > fs[1].hp ? 0 : 1;
  score[won]++;
  phase = "result";
  delay = score[won] === 2 ? (ids[won]===2?royalLength:3.96) : 2.25;
  clearInput();
  fs.forEach((f, i) => {
    f.down = i === won ? 0 : 1;
    f.win = i === won;
    f.victory = tm;
    if (!f.win && (!f.impact || tm - f.impact > 0.2)) {
      f.impact = tm;
      f.push = 0;
    }
    f.act = null;
    f.y = 0;
    f.stun = 0;
    f.low = f.block = f.moving = false;
  });
  $("#call").textContent = clock > 0 ? "K.O.!" : "Time!";
  show(names[ids[won]] + " takes round " + round, 2);
  bark();
}
function end() {
  if (net.role === "host") broadcast(performance.now(), true);
  phase = "end";
  // Guest frames stop at the result dialog, so clear the last rendered crown here too.
  if (actors[won]?.crown?.visible) {
    actors[won].crown.visible=false;
    renderer.render(scene,cam);
  }

  saveRecord();
  clearCombo();
  bark();
  if ($("#decision").hidden) sayHindi(verdictSlot(ids[won]), 3, "winner");
  $("#decision").hidden = true;
  document.body.classList.remove("verdict");
  modal(winnerCard(), [
    ...(net.role ? [["Rematch", rematchRequest]] : [["Rematch", start]]),
    ["Fighter select", home],
  ]);
}
// Hit points register at contact. Defer knockback, reaction and KO until the
// final frame, so even an airborne opponent stays exactly where they were.
function cinematicStep(actor) {
  const target = fs[1 - actor.i];
  if (target.heldAt == null) {
    target.heldAt = tm;
    target.buffer.length = 0;
  }
  actor.x = actor.i
    ? clamp(actor.x, target.x + 0.9, 5)
    : clamp(actor.x, -5, target.x - 0.9);
  if (
    !actor.act.done &&
    actor.act.time >= actor.act.duration * actor.act.frame
  ) {
    const result = { ...target };
    resolve(actor, result);
    if (
      result.hp !== target.hp ||
      result.stun !== target.stun ||
      result.impact !== target.impact
    ) {
      target.hp = result.hp;
      target.energy = result.energy;
      target.releaseHit = {
        x: result.x,
        vy: result.vy,
        push: result.push, reaction:result.reaction, force:result.force,
        down: result.down,
        stun: result.stun,
      };
    }
  }
}
function unlockOpponent(f) {
  if (f.heldAt == null) return;
  if (f.releaseHit) {
    Object.assign(f, f.releaseHit, {
      act: null,
      impact: tm,
      chain: "",
      streak: 0,
    });
    delete f.releaseHit;
  } else if (f.impact != null) f.impact += tm - f.heldAt;
  delete f.heldAt;
}
function tick(dt) {
  const elapsed = dt;
  if (phase === "fight") dt *= powerScale(powerAction(fs));
  tm += dt;
  if (tm > comboUntil) clearCombo();
  notice -= dt;
  if (notice <= 0) $("#event").textContent = "";
  if (phase === "intro") {
    delay -= dt;
    if (delay < 0.65) $("#call").textContent = "Fight!";
    if (delay <= 0) {
      $("#call").textContent = "";
      phase = "fight";
      bark();
    }
  } else if (phase === "fight") {
    if (training) fs[0].energy = 100;
    let [a, b] = fs;
    const owner = powerAction(fs);
    if (owner) {
      const other = fs[1 - owner.i];
      step(owner, other, dt, elapsed);
      if (powerAction(fs)) {
        cinematicStep(owner);
        return;
      }
      unlockOpponent(other);
    } else {
      // Alternate priority if both players request a special in one tick.
      const first = round % 2 ? a : b,
        second = first === a ? b : a;
      step(first, second, dt, elapsed);
      if (powerAction(fs)) {
        cinematicStep(first);
        return;
      }
      step(second, first, dt, elapsed);
      if (powerAction(fs)) {
        cinematicStep(second);
        return;
      }
      if (!training) clock = Math.max(0, clock - dt);
    }
    a.x = clamp(a.x, -5, 4.1);
    b.x = clamp(b.x, -4.1, 5);
    if (b.x - a.x < 0.9) {
      let mid = clamp((a.x + b.x) / 2, -4.55, 4.55);
      a.x = mid - 0.45;
      b.x = mid + 0.45;
    }
    if (owner) {
      /* Resume the opponent on the next tick. */
    } else if (round % 2) {
      resolve(a, b);
      resolve(b, a);
    } else {
      resolve(b, a);
      resolve(a, b);
    }
    if (!clock && a.hp === b.hp) {
      clock = 10;
      show("Tie • 10 extra seconds", 1.5);
    }
    if (!clock || !a.hp || !b.hp) finish();
  } else if (phase === "result") {
    delay -= dt;
    if (delay <= 0) {
      if (score[won] === 2) end();
      else {
        if (round === 1) hot = 1 - won;
        round++;
        nextRound();
      }
    }
  }
}
let prev = 0, lastRoyalFrame=0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(
    phase === "fight" && powerAction(fs)?.act ? 0.25 : 0.08,
    Math.max(0, (now - prev) / 1000),
  );
  prev = now;
  scoreMix();
  if (!paused) syncCaption();
  if (phase === "menu") {
    preview(now);
    return;
  }
  if (net.role === "guest") {
    guestFrame(dt);
    return;
  }
  if (phase === "end" || paused) return;
  // RAF timestamps can precede an expensive GPU frame. Match the audible
  // phrase on the authoritative client without jumping over simulation ticks.
  const performer = phase === "fight" && powerAction(fs);
  if (
    performer &&
    speaking?.mode === "skill" &&
    speaking.node &&
    speaking.id === 4 + performer.skin &&
    speaking.index === voiceSlot(performer) &&
    ctx.state === "running" &&
    !performer.act.done
  ) {
    const elapsed = ctx.currentTime - speaking.start;
    const position = (5 * performer.act.time) / performer.act.duration;
    dt = clamp(elapsed - position, 0, 0.35);
  }
  if(royalWin() && scoreCue==="victory" && scoreSource && ctx.state==="running") dt=Math.min(.25,Math.max(dt,(now-lastRoyalFrame)/1000));
  lastRoyalFrame=now;
  if(royalWin() && speaking?.mode==="winner" && speaking.node && ctx.state==="running"){
    dt=clamp(.72+ctx.currentTime-speaking.start-finalTime(),0,.32);
  }
  if (stop > 0) {
    const elapsed = Math.min(stop, dt);
    stop -= elapsed;
    dt -= elapsed;
  }
  if (!dt) return;
  for (let left = dt; left > 0 && stop<=0; left -= 1 / 90) tick(Math.min(left, 1 / 90));
  if (net.role === "host" && phase !== "end") broadcast(now);
  updateBars();
  draw(fs, tm, dt, phase === "result" || phase === "end");
}
// Decide from visible moves, spacing and recovery. Both levels use the same
// input queue, energy costs, reach and damage as a human player.
function duelBrain(f,g,dist,dt) {
  const hard=level===2, incoming=g.act;
  ai.wait-=dt;
  if(f.stun || f.act || f.buffer.length) {
    ai.move=0;
    ai.low=false;
    return;
  }
  if(incoming && !incoming.done && incoming!==ai.seen &&
     incoming.time>=(hard?.064:.112) && dist<incoming.reach+incoming.dash+.12){
    ai.seen=incoming;
    if(incoming.type!=="grab" && Math.random()<(hard?.84:.55)){
      ai.move=-f.dir;
      ai.low=false;
      ai.wait=Math.max(.05,incoming.frame*incoming.duration-incoming.time+.025);
      return;
    }
  }
  if(ai.wait>0 && !(ai.move===f.dir && dist<1.46))return;
  ai.wait=(hard?.095:.17)+Math.random()*(hard?.066:.11);
  ai.low=false;
  ai.move=0;
  const punish=g.stun>0 || incoming?.done;
  const roll=Math.random();
  function queue(action){
    f.buffer.push({...action,at:tm});
    ai.wait=(hard?.29:.485)+Math.random()*(hard?.12:.23);
  }
  if(g.down>.14 || g.y>.86){
    ai.move=dist>1.55?f.dir:0;
    return;
  }
  if(g.block && dist<1.23 && roll<(hard?.92:.66))return queue({type:"grab"});
  if(g.block && dist>=1.23 && dist<2.3 && roll<.69){ai.move=f.dir;return}
  if(f.energy>=100 && dist<2.02 && !g.block)return queue({type:"super"});
  if(f.energy>=40 && f.energy<80 && !g.block && g.y<.36 &&
     roll<(hard?.29:.155) && (punish || dist>1.7 || g.hp<22)){
    const slots=[0,1].filter(i=>dist<arts[f.skin][i][3]+arts[f.skin][i][5]-.06);
    if(slots.length)return queue({skill:slots[Math.floor(Math.random()*slots.length)]});
  }
  if(dist>(hard?1.96:1.8) || (dist>1.62 && roll>(hard?.49:.20))){
    ai.move=f.dir;
    return;
  }
  if(!punish && !incoming && roll<(hard?.075:.20)){ai.move=-f.dir;return}
  if(dist>1.64)return queue({type:dist<1.78 && !g.y?"sweep":"roundhouse"});
  if(!g.block && roll<(hard?.54:.235) && (!incoming || punish)){
    const candidates=[0,1,2,3,4,5].filter(i=>{
      const code=chainData(f.skin,i)[1][0];
      return beats[code][2]>=dist && (!g.low || beats[code][0]==="kick");
    });
    if(candidates.length)return queue({pair:candidates[Math.floor(Math.random()*candidates.length)]});
  }
  const type=g.low?"kick":incoming&&!incoming.done?"punch":
    dist<1.2 && roll>.86?"grab":roll<.65?"punch":roll<.82?"cross":"kick";
  queue({type});
}
