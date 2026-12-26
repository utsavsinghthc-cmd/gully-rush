const cityURL =
  "rush-city.webp";
const cityReady = new Promise((resolve, reject) => {
  const t = new T.TextureLoader().load(cityURL, resolve, undefined, reject);
  t.colorSpace = T.SRGBColorSpace;
  scene.background = t;
});
const surfaces = [];
function canvasMap(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"));
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const softMap = canvasMap(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 63);
  g.addColorStop(0, "white");
  g.addColorStop(0.45, "#ffffffaa");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
const quad = new T.PlaneGeometry();
function court(n) {
  const neon = glowColors[n],
    ink = n ? "#202443" : "#503046";
  const tex = (surfaces[n] ??= canvasMap(2048, 1024, (c) => {
    c.translate(1024, 512);
    let grad = c.createLinearGradient(0, -512, 0, 512);
    [
      ink,
      ["#865361", "#393b6a", "#376283", "#94422a", "#245547", "#462471"][n],
      ["#a5685e", "#3a4266", "#54758a", "#955131", "#386652", "#492f63"][n],
      ink,
      "#11112b",
    ].forEach((color, i) => grad.addColorStop(i / 4, color));
    c.fillStyle = grad;
    c.fillRect(-1024, -512, 2048, 1024);
    for (let x = -1024; x < 1024; x += 128)
      for (let y = -512; y < 512; y += 128) {
        c.strokeStyle = "#130f2688";
        c.lineWidth = 2;
        c.strokeRect(x, y, 128, 128);
        c.strokeStyle = "#fff2";
        c.lineWidth = 1;
        c.strokeRect(x + 2, y + 2, 124, 124);
      }
    // Baked pools of reflected light across the boards.
    for (let side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const light = c.createRadialGradient(412, -218, 4, 412, -218, 442);
      light.addColorStop(
        0,
        n ? (side < 0 ? "#15baffab" : "#fb39afad") : "#ff9e4d97",
      );
      light.addColorStop(1, "#0000");
      c.fillStyle = light;
      c.fillRect(0, -512, 1024, 1024);
      c.restore();
    }
    c.strokeStyle = neon;
    c.lineWidth = 4;
    c.strokeRect(-480, -174, 960, 348);
    c.strokeStyle = "#fff1bc99";
    c.lineWidth = 2;
    c.strokeRect(-474, -168, 948, 336);
    for (let s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.fillStyle = neon;
      for (let i = 0; i < 7; i++) {
        let x = 364 + i * 15;
        c.beginPath();
        c.moveTo(x, -133);
        c.lineTo(x + 9, -133);
        c.lineTo(x - 16, -103);
        c.lineTo(x - 25, -103);
        c.fill();
      }
      c.fillRect(176, -114, 6, 228);
      c.fillRect(188, -76, 2, 152);
      c.restore();
    }
    c.fillStyle = "#17112860";
    c.strokeStyle = neon;
    for (let r of [125, 115, 94]) {
      c.lineWidth = r === 115 ? 6 : 2;
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * pi);
      if (r === 125) c.fill();
      c.stroke();
    }
    c.save();
    c.fillStyle = neon;
    c.textAlign = "center";
    c.transform(1, 0, -0.16, 1, 0, 0);
    c.font = "100px Anton";
    c.fillText("GR", 0, 43);
    c.restore();
    c.strokeStyle = neon;
    c.lineWidth = 3;
    for (let j = 0; j < 48; j++) {
      c.rotate(pi / 24);
      c.beginPath();
      c.moveTo(99, 0);
      c.lineTo(j % 4 ? 103 : 109, 0);
      c.stroke();
    }
    let seed = 12;
    for (let j = 0; j < 32000; j++) {
      seed = (seed * 16807) % 2147483647;
      c.fillStyle = j % 2 ? "#06050c27" : "#ffffff20";
      c.fillRect(
        (seed % 2048) - 1024,
        ((seed >> 12) % 1024) - 512,
        1 + (j % 7),
        1,
      );
    }
  }));
  const floor = new T.Mesh(quad, new T.MeshBasicMaterial({ map: tex }));
  floor.scale.set(24, 12, 1);
  floor.rotation.x = -pi / 2;
  stage.add(floor);
  floor.userData.deck = true;
}
function cityFrame() {
  const tex = scene.background;
  if (map >= 2) {
    const w = Math.min(0.952, cam.aspect * 0.91),
      h = w / cam.aspect;
    tex.repeat.set(w / 2, h / 2);
    tex.offset.set(
      (map % 2) * 0.5 +
        (1 - w) / 4 +
        clamp(cam.position.x * 0.002, -0.011, 0.011),
      (map < 4 ? 0.5 : 0) + 0.498 - h / 2,
    );
    tex.updateMatrix();
    if (motes && prefs.motion) {
      let pos = motes.geometry.attributes.position,
        time = performance.now() * 0.00036;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, (((i * 0.67 + (map === 2 ? -1 : 1) * time) % 5) + 5) % 5);
        pos.setX(i, sin(i * 45) * 9 + 0.25 * sin(i + time * 2));
      }
      pos.needsUpdate = true;
    }
    return;
  }
  const w = Math.min(0.946, cam.aspect * 0.579),
    h = (w * 2) / cam.aspect;
  tex.repeat.set(w, h * 0.5);
  tex.offset.set(
    (1 - w) / 2 + clamp(cam.position.x * 0.005, -0.025, 0.025),
    (map ? 0 : 0.5) + (map ? 0.497 : 0.46) - h * 0.5,
  );
  // The back rail always occludes the bottom edge of the panorama.
  tex.updateMatrix();
}
function installSet(n, p) {
  scene.background = n < 2 ? mainSky : secondSky;
  motes = null;
  court(n);
  const rim = scene.children.filter((o) => o.isDirectionalLight);
  rim[0].color.set(n ? 0xe7ebff : 0xffebda);
  rim[1].color.set(n ? 0x47caff : 0xffbc72);
  rim[1].position.set(n ? -4 : 4, 2, -4);
  rim[1].intensity = n ? 4 : 3.2;
  if (n >= 2) {
    rim[1].color.set(glowColors[n]);
    scenery(n, p);
    return;
  }
  const amber = "!#ffe690",
    ice = "!#53dfff",
    pink = "!#fd439d",
    steel = "#22233d";
  // Shadowed parapet and brass caps.
  rect(p, n ? steel : "#512535", 0, 0.22, -4.35, 27, 0.47, 0.36);
  for (const y of [0.12, 0.39, 0.54])
    rect(
      p,
      y === 0.39 ? (n ? ice : amber) : steel,
      0,
      y,
      -4.34,
      27,
      0.042,
      0.46,
    );
  for (let i = -14; i <= 14; i++) {
    const x = i * 0.95;
    rect(p, steel, x, 0.62, -4.3, 0.062, 0.85, 0.065);
    if (!n)
      for (let s of [-1, 1])
        rect(
          p,
          "#553141",
          x + s * 0.24,
          0.77,
          -4.3,
          0.029,
          0.665,
          0.04,
        ).rotation.z = s * 0.79;
  }
  rect(p, n ? pink : "#f4a164", 0, 1.04, -4.3, 28, 0.047, 0.083);
  if (!n) {
    for (let s of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        const x = s * (5.8 + j * 3.6);
        rect(p, "#462035", x, 0.64, -3.98, 0.56, 1.28, 0.62);
        for (let y of [0.15, 1.16, 1.32])
          rect(p, "#cc774b", x, y, -3.98, 0.64, 0.077, 0.68);
        rect(p, amber, x, 1.53, -3.98, 0.29, 0.4, 0.28);
        for (let edge of [-1, 1])
          rect(p, black, x + edge * 0.149, 1.53, -3.834, 0.024, 0.45, 0.024);
        for (let y of [1.39, 1.66])
          rect(p, black, x, y, -3.832, 0.31, 0.019, 0.019);
        shape(p, taper, black, x, 1.84, -3.98, 0.19, 0.135, 0.19).rotation.z =
          pi;
        ball(p, amber, x, 1.94, -3.98, 0.032);
        rect(p, black, x, 1.77, -3.98, 0.43, 0.09, 0.42);
      }
    }
    const point = (x) => [x, 4.02 + 0.018 * x * x, -5.6];
    for (let i = -22; i < 22; i++) {
      const x = i * 0.55,
        [, y, z] = point(x);
      stick(p, black, point(x), point(x + 0.55), 0.013);
      stick(p, black, [x, y, z], [x, y - 0.09, z], 0.018);
      ball(p, amber, x, y - 0.115, z, 0.049, 0.071, 0.049);
    }
    for (let i = 0; i < 4; i++) {
      let q = group(stage);
      rect(
        q,
        ["!#ffcc40", "#f84450", "#0498ac", "#bd195a"][i],
        0,
        0,
        0,
        0.32,
        0.32,
        0.024,
      ).rotation.z = pi / 4;
      stick(q, amber, [0, -0.198, 0], [0.1, -0.45, 0], 0.009);
      kites.push(q);
    }
  } else {
    rect(p, steel, 0, 0.18, -7.3, 54, 0.51, 2);
    rect(p, ice, 0, 0.35, -6.28, 54, 0.045, 0.04);
    train = group(stage, 0, -0.4, 0);
    for (let j = -2; j <= 2; j++) {
      const x = j * 5.4;
      rect(train, "#252642", x, 1.68, -7.35, 5.34, 1.65, 1.8);
      rect(train, "#474f70", x, 2.52, -7.35, 5.2, 0.1, 1.66);
      for (let i = -2; i <= 2; i++) {
        const a = x + i;
        rect(train, black, a, 1.9, -6.43, 0.97, 0.93, 0.05);
        rect(
          train,
          i % 2 ? "!#46799f" : "!#6f76ae",
          a,
          1.9,
          -6.394,
          0.85,
          0.68,
          0.025,
        );
        rect(train, "#292450", a + 0.12, 1.9, -6.37, 0.044, 0.7, 0.05);
      }
      for (let j of [-1, 1]) {
        rect(train, steel, x + j * 1.54, 1.68, -6.34, 0.14, 1.56, 0.025);
        rect(train, ice, x + j * 1.54, 2.33, -6.31, 0.06, 0.09, 0.025);
        rect(train, steel, x + j * 2.39, 1.48, -6.32, 0.26, 0.33, 0.025);
      }
      rect(train, ice, x, 2.39, -6.32, 1.65, 0.04, 0.024);
      for (let y of [1.09, 1.25])
        rect(train, y > 1.2 ? ice : pink, x, y, -6.4, 5.32, 0.064, 0.045);
    }
    batch(train);
    for (let s of [-1, 1])
      for (let j of [5.9, 10]) {
        rect(p, steel, s * j, 2, -4.8, 0.52, 6, 0.56);
        for (let k of [-1, 1])
          rect(
            p,
            s > 0 ? pink : ice,
            s * j + k * 0.187,
            2,
            -4.5,
            0.047,
            6,
            0.04,
          );
        for (let k = 0; k < 7; k++)
          rect(p, steel, s * j, k * 0.69, -4.48, 0.55, 0.08, 0.07);
      }
  }
}
const mainSky = scene.background;
let secondSky, extraFaces, excitedFaces;
let nawabFace;
const nawabURL="rush-nawab.webp";
document.documentElement.style.setProperty("--nawab","url("+nawabURL+")");
let utsavFace;
const utsavURL="rush-aarav.webp";
document.documentElement.style.setProperty("--utsav","url("+utsavURL+")");
const excitedPoints = {
  2:[.525,.766,-.04,.128],
  11:[.531,.793,-.022,.137],
  3: [0.407, 0.655, 0.107, 0.11],
  7: [0.47, 0.718, 0, 0.123],
  10: [0.42, 0.74, -0.016, 0.13],
  9: [0.535, 0.754, -0.04, 0.128],
};
function atlas(url) {
  return new Promise((resolve, reject) => {
    const t = new T.TextureLoader().load(url, resolve, undefined, reject);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
  });
}
const expansionReady = Promise.all([
  atlas(stageURL),
  atlas("rush-cast.webp"),
  atlas("rush-hot.webp"), atlas(utsavURL),atlas(nawabURL),
]).then(([sky, heads, hotHeads, utsav, nawab]) => {
  secondSky = sky;
  extraFaces = portraitMat.clone();
  extraFaces.map = extraFaces.emissiveMap = heads;
  extraFaces.alphaTest = 0.57;
  extraFaces.vertexColors = true;
  extraFaces.emissiveIntensity=.245;
  nawabFace=extraFaces.clone(); nawabFace.map=nawabFace.emissiveMap=nawab;
  utsavFace = extraFaces.clone(); utsavFace.map = utsavFace.emissiveMap = utsav;
  excitedFaces = extraFaces.clone();
  excitedFaces.map = excitedFaces.emissiveMap = hotHeads;
});
const guestMeshes = new Map();
function guestMesh(index, excited = false) {
  const key = excited ? index + 20 : index;
  if (guestMeshes.has(key)) return guestMeshes.get(key);
  const k = index - 3,
    geo = new T.PlaneGeometry(1, 1, 42, 48),
    pos = geo.attributes.position,
    uv = geo.attributes.uv;
  // Eyelids, brows and lip corners calibrated per portrait, in tile coordinates.
  const jaw = [],
    blink = [],
    focus = [],
    grin = [],
    surprise = [],
    sneer = [],
    wince = [];
  const lighting=[];
  let eye = [0.51, 0.515, 0.433, 0.53, 0.54, 0.49, 0.52, 0.5][k],
    lip = [0.76, 0.77, 0.68, 0.77, 0.804, 0.68, 0.79, 0.78][k],
    mid = [0, 0.005, 0.01, 0.005, -0.01, 0, -0.008, -0.036][k],
    span = [0.137, 0.13, 0.14, 0.12, 0.13, 0.077, 0.115, 0.12][k];
  if(index===2) [eye,lip,mid,span]=[.533,.765,.034,.129];
  if(index===11) [eye,lip,mid,span]=[.52,.78,.03,.137];
  if (excited) [eye, lip, mid, span] = excitedPoints[index];
  for (let j = 0; j < pos.count; j++) {
    const x = uv.getX(j),
      y = 1 - uv.getY(j),
      a = x - 0.5;
    const bulge = Math.sqrt(
      Math.max(0, 1 - (2.38 * a) ** 2 - ((y - 0.49) * 1.9) ** 2),
    );
    const nose =
      0.067 * Math.exp(-((a / 0.092) ** 2 + ((y - eye - 0.112) / 0.103) ** 2));
    // Curve the temples into the skull and roll the underside of the chin inward.
    const rim=T.MathUtils.smoothstep(Math.abs(a),.22,.43);
    const jawline=T.MathUtils.smoothstep(y,.795,.991);
    const shade=1.04-.27*rim-.49*jawline;
    lighting.push(shade,shade,shade);
    pos.setXYZ(j,a*(1.295-.114*rim),(0.502-y)*1.37,
      .04+.342*bulge+nose-.152*rim-.103*jawline);
    if(index===11 || index===2) uv.setXY(j,(+excited+x)/2,1-y); else uv.setXY(
      j,
      ((k % 4) + 0.007 + x * 0.986) / 4,
      1 - (Math.floor(k / 4) + 0.011 + y * 0.978) / 2,
    );
    const dx = a - mid,
      r = Math.abs(dx),
      side = Math.sign(dx);
    const mask = (cx, cy, w, h) =>
      Math.exp(-(((r - cx) / w) ** 2 + ((y - cy) / h) ** 2));
    const lids = mask(span, eye, 0.105, 0.059),
      brow = mask(span, eye - 0.064, 0.122, 0.061),
      inner = mask(0.066, eye - 0.073, 0.088, 0.072),
      corner = mask(0.105, lip, 0.072, 0.067),
      chin = mask(0, lip + 0.055, 0.17, 0.109),
      open = mask(0, lip, 0.105, 0.058);
    const rigid = k === 5 ? 0 : 1;
    jaw.push(
      0,
      -rigid * (0.054 * chin + 0.19 * (y - lip) * open),
      0.022 * chin * rigid,
    );
    blink.push(0, (y - eye) * 1.32 * lids, 0);
    focus.push(
      -side * 0.009 * inner,
      0.014 * brow - 0.052 * inner + 0.48 * (y - eye) * lids,
      0.015 * inner,
    );
    grin.push(
      0.025 * side * corner * rigid,
      0.054 * corner * rigid + 0.008 * lids,
      0.018 * corner * rigid,
    );
    surprise.push(0, 0.043 * brow - 0.45 * (y - eye) * lids, 0.009 * lids);
    sneer.push(
      0.012 * side * corner * rigid,
      dx > 0 ? 0.048 * corner * rigid : 0.036 * brow,
      0,
    );
    wince.push(
      -side * 0.017 * corner * rigid,
      -0.036 * corner * rigid + 0.027 * inner,
      0.01 * brow,
    );
  }
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [
    jaw,
    blink,
    focus,
    grin,
    surprise,
    sneer,
    wince,
  ].map((arr) => new T.Float32BufferAttribute(arr, 3));
  geo.computeVertexNormals();
  geo.setAttribute("color",new T.Float32BufferAttribute(lighting,3));
  guestMeshes.set(key, geo);
  return geo;
}
const glowColors = [
  "#ffcb74",
  "#60ecff",
  "#9ff6ff",
  "#ffbc52",
  "#a7ffba",
  "#e68dff",
];
let motes;
function scenery(n, p) {
  const light = "!" + glowColors[n],
    dark = ["#285269", "#703224", "#133f32", "#302250"][n - 2];
  rect(p, dark, 0, 0.115, -4.15, 28, 0.24, 0.6);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = side * (5.75 + j * 2.45),
        z = -4.2;
      if (n === 2) {
        stick(p, black, [x, 0, z], [x, 4, z], 0.036);
        for (let l = 0; l < 8; l++) {
          const h = 3.65 - 0.4 * sin((pi * l) / 8);
          rect(
            p,
            ["#ca3451", "#f3ca52", "#067387", "#2657aa"][l % 4],
            x + side * l * 0.3,
            h,
            z,
            0.274,
            0.38,
            0.027,
          ).rotation.z = 0.14 * sin(l);
        }
      } else if (n === 3) {
        for (let l = 0; l < 5; l++)
          rect(p, dark, x, 0.22 * l + 0.2, z, 0.7 - l * 0.074, 0.21, 0.58);
        shape(p, taper, black, x, 1.34, z, 0.41, 0.36, 0.41);
        for (let l = -2; l <= 2; l++)
          ball(
            p,
            l % 2 ? light : "!#ff7622",
            x + l * 0.089,
            1.65,
            z,
            0.08,
            0.37 - 0.079 * Math.abs(l),
            0.075,
          );
      } else if (n === 4) {
        for (let l = 0; l < 6; l++)
          rect(p, dark, x, 0.3 + l * 0.48, z, 0.78, 0.46, 0.74).rotation.y =
            0.09 * l;
        for (let l = 0; l < 9; l++)
          ball(
            p,
            l % 2 ? "#50814a" : "#245a39",
            x + 0.38 * cos(l * 3),
            2.9 - 0.12 * l,
            z + 0.39,
            0.16,
            0.24,
            0.1,
          );
        rect(p, light, x, 1.2, z + 0.385, 0.13, 0.13, 0.02).rotation.z = 0.78;
      } else {
        for (let l = 0; l < 3; l++)
          rect(
            p,
            l === 1 ? light : dark,
            x + side * l * 0.21,
            1.12,
            z,
            0.145,
            2.5,
            0.2,
          ).rotation.z = -side * 0.31;
        rect(p, light, 0, 0.28, z, 23, 0.037, 0.24);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.userData.batched = true;
  const verts = new Float32Array(270);
  for (let i = 0; i < 90; i++)
    verts.set(
      [sin(i * 45) * 9, (5 * (i % 23)) / 23, -1.4 - (3 * (i % 19)) / 19],
      3 * i,
    );
  g.setAttribute("position", new T.BufferAttribute(verts, 3));
  motes = new T.Points(
    g,
    new T.PointsMaterial({
      size: n === 2 ? 0.095 : 0.066,
      map: softMap,
      color: glowColors[n],
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  stage.add(motes);
}
