const T = THREE,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(40, 1, 0.1, 110);
let renderer,
  stage,
  actors = [],
  ref,
  train,
  kites = [],
  sparks = [],
  shake = 0;
const unit = new T.SphereGeometry(1, 22, 16),
  taper = new T.CylinderGeometry(1, 0.78, 1, 16),
  cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 10),
  mats = {};
function group(p, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
function shape(p, g, c, x, y, z, a, b, d) {
  let mat = (mats[c] ??= c.startsWith("!")
    ? new T.MeshBasicMaterial({ color: c.slice(1) })
    : new T.MeshStandardMaterial({ color: c, roughness: 0.74 }));
  let o = new T.Mesh(g, mat);
  o.position.set(x, y, z);
  o.scale.set(a, b, d);
  p.add(o);
  return o;
}
const ball = (p, c, x, y, z, a, b = a, d = a) =>
  shape(p, unit, c, x, y, z, a, b, d);
const rect = (p, c, x, y, z, a, b, d) => shape(p, cube, c, x, y, z, a, b, d);
const v = (...args) => new T.Vector3(...args);
function link(o, a, b) {
  let delta = b.clone().sub(a);
  o.position.lerpVectors(a, b, 0.5);
  o.scale.y = delta.length();
  o.quaternion.setFromUnitVectors(v(0, 1, 0), delta.normalize());
}
function stick(p, c, a, b, r) {
  let o = shape(p, rod, c, 0, 0, 0, r, 1, r);
  link(o, v(...a), v(...b));
  return o;
}
const black = "#151323",
  hair = "#201a24",
  white = "#fff6dc",
  gold = "!#ffce2c";
function shadow(p, size) {
  const o = new T.Mesh(
    quad,
    new T.MeshBasicMaterial({
      map: softMap,
      color: 0x090518,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  o.rotation.x = -pi / 2;
  o.scale.set(size * 2.68, size * 1.14, 1);
  o.position.y = 0.012;
  p.add(o);
  return o;
}
// The painted portrait is the UV skin of a convex face, with a closed dark back.
// Pairs give the two silhouette edges at successive heights in the atlas.
let faceAtlas;
const atlasReady = new Promise((resolve, reject) => {
  faceAtlas = new T.TextureLoader().load(
    portraitURL,
    resolve,
    undefined,
    reject,
  );
});
faceAtlas.colorSpace = T.SRGBColorSpace;
faceAtlas.anisotropy = 4;
const portraitMat = new T.MeshStandardMaterial({
  roughness: 0.94,
  emissiveMap: faceAtlas,
  emissive: 0xffffff,
  emissiveIntensity: 0.28,
  color: 0xcccccc,
  vertexColors: true,
  map: faceAtlas,
  side: T.DoubleSide,
});
const profiles = [
  [
    [6, 183, 275],
    [28, 130, 319],
    [65, 95, 350],
    [112, 78, 366],
    [159, 82, 363],
    [193, 96, 352],
    [220, 82, 367],
    [266, 93, 353],
    [297, 108, 338],
    [335, 121, 325],
    [373, 159, 290],
    [392, 199, 251],
  ],
  [
    [9, 172, 299],
    [25, 127, 324],
    [60, 92, 337],
    [104, 89, 351],
    [151, 97, 355],
    [188, 104, 348],
    [220, 92, 360],
    [261, 100, 350],
    [294, 112, 339],
    [325, 119, 328],
    [371, 163, 284],
    [391, 201, 248],
  ],
  [
    [12, 188, 266],
    [31, 139, 305],
    [65, 101, 342],
    [109, 84, 362],
    [145, 89, 359],
    [185, 99, 350],
    [210, 84, 366],
    [262, 96, 352],
    [300, 110, 339],
    [343, 124, 322],
    [367, 154, 295],
    [392, 202, 249],
  ],
];
const skulls = new Map();
function sculpt(id, hot) {
  let key = id + 3 * Number(hot);
  if (skulls.has(key)) return skulls.get(key);
  let pos = [],
    uv = [],
    tri = [],
    rows = profiles[id],
    cols = 36,
    shades = [];
  // Extra contour rings keep the mouth and eyelids independent of the cheeks.
  const eyes = [218, 221, 202][id],
    lip = hot ? [322, 320, 312][id] : [317, 331, 300][id];
  const extra = [
    eyes - 32,
    eyes - 14,
    eyes,
    eyes + 12,
    eyes + 31,
    lip - 21,
    lip - 7,
    lip + 6,
    lip + 18,
    lip + 32,
  ];
  const detailed = rows.slice();
  for (const y of extra) {
    const i = rows.findIndex((row) => row[0] >= y);
    if (i < 1 || rows[i][0] === y) continue;
    const k = (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]);
    detailed.push([
      y,
      ...[1, 2].map((n) => T.MathUtils.lerp(rows[i - 1][n], rows[i][n], k)),
    ]);
  }
  const jaw = [],
    blink = [];
  detailed
    .sort((a, b) => a[0] - b[0])
    .forEach(([y, left, right], j) => {
      for (let k = 0; k <= cols; k++) {
        let u = k / cols,
          x = left + 5 + u * (right - left - 10);
        let z =
          Math.sqrt(Math.max(0, 1 - ((y - 199) / 200) ** 2)) *
          Math.sqrt(4 * u * (1 - u));
        let nose =
          0.07 * Math.exp(-(((x - 222) / 32) ** 2 + ((y - 252) / 48) ** 2));
        pos.push(
          (x - 222) * 0.00345,
          (208 - y) * 0.00352,
          0.012 + 0.39 * z + nose,
        );
        const light =
          (0.67 + 0.33 * Math.pow(4 * u * (1 - u), 0.48)) *
          (1 - 0.43 * T.MathUtils.smoothstep(y, 331, 394));
        const mouth =
          Math.exp(-(((x - 222) / 81) ** 2)) *
          T.MathUtils.smoothstep(y, lip - 8, lip + 18);
        const eyelid = Math.exp(
          -(((Math.abs(x - 222) - 71) / 52) ** 2 + ((y - eyes) / 22) ** 2),
        );
        const articulation = Math.exp(
          -(((x - 222) / 65) ** 2 + ((y - lip - 9) / 13) ** 2),
        );
        jaw.push(
          -0.00024 * (x - 222) * articulation,
          -mouth * (hot ? 0.061 : 0.048) - 0.023 * articulation,
          0.021 * mouth,
        );
        blink.push(0, (y - eyes) * 0.00345 * eyelid, 0);
        shades.push(light, light, light);
        uv.push((id + x / 443.5) / 4, 1 - (Number(hot) + y / 443.5) / 2);
        let a = j * (cols + 1) + k;
        if (j && k)
          tri.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1);
      }
    });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(tri);
  geo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  geo.computeVertexNormals();
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [jaw, blink].map(
    (array) => new T.Float32BufferAttribute(array, 3),
  );
  skulls.set(key, geo);
  return geo;
}

const haloGeo = new T.TorusGeometry(1, 0.043, 6, 40);
function signature(root, id) {
  let rig = group(root);
  if (id === 0) {
    for (let k = 0; k < 4; k++)
      shape(rig, haloGeo, k % 2 ? "!#ff5130" : "!#ffe174", 0, 0, 0, 1, 1, 1);
  } else if (id === 1) {
    for (let k = 0; k < 26; k++)
      stick(rig, k % 3 ? "!#3affca" : "!#ffffff", [0, 0, 0], [1, 1, 0], 0.024);
  } else {
    for (let k = 0; k < 3; k++)
      shape(
        rig,
        haloGeo,
        k % 2 ? "!#55beff" : "!#f5faff",
        0,
        0,
        0,
        1,
        1,
        1,
      ).rotation.x = pi * 0.5;
    for (let k = 0; k < 12; k++)
      rect(rig, k % 2 ? "!#60e2ff" : "!#275aff", 0, 0, 0, 0.075, 0.5, 0.06);
  }
  return rig;
}
function cast(rig, id, u) {
  let thrust = T.MathUtils.smoothstep(u, 0.1, 0.45);
  let fade = 1 - T.MathUtils.smoothstep(u, 0.54, 0.92);
  rig.visible = u > 0 && u < 0.92;
  if (!rig.visible) return;
  if (id === 0) {
    rig.children.forEach((o, k) => {
      let size = 0.04 + fade * (0.46 + 0.18 * sin(u * 15 + k));
      o.position.set(0.68 + thrust * (2.18 - 0.42 * k), 1.76, 0.26);
      o.rotation.y = 0.95 + 0.25 * sin(u * 9 + k);
      o.rotation.z = u * 5;
      o.scale.set(size, size, size);
    });
  } else if (id === 1) {
    const point = (i, l) =>
      v(
        -1.55 + i * 0.253 + (thrust - 0.7) * 0.75,
        1.39 +
          l * 0.48 +
          0.21 * sin(i * 13.8 + u * 34 + l) +
          0.093 * cos(i * 7),
        0.21,
      );
    rig.children.forEach((o, k) => {
      const l = k % 2,
        i = Math.floor(k / 2);
      link(o, point(i, l), point(i + 1, l));
      o.scale.x = o.scale.z = 0.027 * fade;
    });
  } else {
    let wave = T.MathUtils.smoothstep(u, 0.245, 0.77);
    rig.children.forEach((o, k) => {
      if (k < 3) {
        o.position.set(1.36, 0.06 + k * 0.082, 0);
        o.scale.setScalar(0.04 + wave * (2.06 - k * 0.26) * fade);
      } else {
        let rise = sin(wave * pi) * (0.32 + 0.41 * Math.abs(sin(k * 1.23)));
        o.position.set(1.36 + (k - 8.5) * wave * 0.335, rise, 0.24 * sin(k));
        o.rotation.z = -(k - 8.5) * 0.075;
        o.scale.y = 0.017 + rise * 1.25;
      }
    });
  }
}

// A tapered ribbon follows the actual striking joint over the last 110 ms.
function makeTrail(parent, id) {
  const g = new T.BufferGeometry(),
    idx = [];
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(72), 3).setUsage(T.DynamicDrawUsage),
  );
  for (let i = 2; i < 24; i += 2) idx.push(i - 2, i - 1, i, i - 1, i + 1, i);
  g.setIndex(idx);
  g.userData.batched = true;
  let obj = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: [0xffad3d, 0x57ffce, 0x69c7ff][id],
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  obj.visible = false;
  obj.frustumCulled = false;
  parent.add(obj);
  return { obj, points: [] };
}
function trace(a, f, t) {
  const { obj, points } = a.trail;
  const action = f.act;
  if (!prefs.motion || t < (a.trail.last || 0)) points.length = 0;
  a.trail.last = t;
  while (points.length && t - points[0].t > 0.11) points.shift();
  if (
    prefs.motion &&
    action &&
    action.type !== "grab" &&
    action.time / action.duration < action.frame + 0.19
  ) {
    const foot = ["kick", "sweep"].includes(action.type);
    const node = foot ? a.limbs[1].foot : a.limbs[f.alt ? 0 : 1].hand;
    const pt = node.getWorldPosition(v());
    if (a.trail.node !== node) {
      points.length = 0;
      a.trail.node = node;
    }
    if (!points.length || pt.distanceToSquared(points.at(-1).pt) > 0.0004)
      points.push({ pt, t });
  }
  if (points.length > 12) points.shift();
  obj.visible = points.length > 1;
  if (!obj.visible) return;
  const pos = obj.geometry.attributes.position;
  points.forEach(({ pt, t: stamp }, i) => {
    const tangent = points[Math.min(i + 1, points.length - 1)].pt
      .clone()
      .sub(points[Math.max(i - 1, 0)].pt);
    const width = (0.112 * (1 - (t - stamp) / 0.11) * (i + 1)) / points.length;
    const side = v(-tangent.y, tangent.x, 0).normalize().multiplyScalar(width);
    pos.setXYZ(2 * i, pt.x + side.x, pt.y + side.y, 0.41);
    pos.setXYZ(2 * i + 1, pt.x - side.x, pt.y - side.y, 0.41);
  });
  pos.needsUpdate = true;
  obj.geometry.setDrawRange(0, (points.length - 1) * 6);
}
// Elliptical sections keep the collar seated on a tapered torso.
function cut(p, color, rows) {
  const vs = [],
    idx = [],
    segments = 28;
  rows.forEach(([y, rx, rz, offset = 0], j) => {
    for (let i = 0; i < segments; i++) {
      const a = (2 * pi * i) / segments;
      vs.push(rx * sin(a), y, rz * cos(a) + offset);
      const k = j * segments + i,
        r = j * segments + ((i + 1) % segments);
      if (j) idx.push(k - segments, r - segments, k, k, r - segments, r);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return shape(p, g, color, 0, 0, 0, 1, 1, 1);
}
function crownRig(head){
  const crown=group(head,0,.54,.04);
  shape(crown,rod,"#ec8f19",0,0,0,.431,.125,.365);
  for(const y of [-.058,.058])shape(crown,rod,"!#ffdf74",0,y,0,.446,.022,.378);
  for(let i=0;i<10;i++){
    const a=i*pi/5,x=.365*sin(a),z=.316*cos(a),h=i%2?.13:.21;
    shape(crown,taper,"#ffbe32",x,.07,.98*z,.066,.11,.066);
    const point=rect(crown,"#ffca39",x,.11,z,.127,h,.09);
    point.rotation.order="YXZ";point.rotation.y=a;point.rotation.z=.785;
    ball(crown,"!#fff1b0",x,.102+h*.55,z,.027);
    ball(crown,i%2?"!#fff2aa":"!#b80f30",.438*sin(a),0,.374*cos(a),.04);
  }
  batch(crown);crown.visible=false;
  return crown;
}
function fighter(index) {
  const id = rig(index),
    design = outfit(index);
  const root = group(stage),
    body = group(root),
    head = group(body, 0, 1.098, 0),
    limbs = [];
  const coat = index===2?"#17131b":design?.[2] ?? ["#b02040", "#128061", "#242841"][id],
    glove = index===2?"#39232a":design?.[3] ?? ["#ff3941", "#1ae097", "#397cff"][id],
    skin = ["#b96845", "#cb8055", "#ce8151"][id];
  let jacket = group(body);
  jacket.rotation.y = 0.62;
  const build = design?.[5] ?? [1, 0.975, 1.055][id];
  const trim = index===2?"#251d20":["#68112a", "#093d39", "#111328"][id];
  const accent = index===2?"#ffb735":design?.[3] ?? [glove, "#adff59", "#f8b53a"][id];
  jacket.scale.set(.76*build,1.025,.68);
  const denim=index===2?"#252534":id===1?"#222b38":"#292839";
  // The seat follows the pelvis independently of chest rotation.
  const seat=group(body);
  cut(seat,denim,[[-.186,.04,.021],[-.171,.155,.062],[-.151,.24,.12],
    [-.106,.287,.15],[-.035,.299,.192],[.095,.254,.17]]);
  stick(seat,"#191b26",[0,-.143,.125],[0,-.082,.161],.007);
  cut(jacket,coat,[
    [-.094,.35,.265],[-.08,.418,.319],[-.015,.429,.33],[.016,.446,.343],
    [.053,.428,.332],[.088,.437,.329],[.165,.39,.301],[.21,.388,.303],
    [.25,.377,.297],[.44,.401,.313],[.61,.452,.342],[.706,.482,.31],
    [.766,.415,.266],[.816,.254,.205],[.85,.14,.155],[.855,.035,.035]]);
  cut(jacket,trim,[[-.097,.385,.305],[-.086,.424,.325],[-.02,.433,.335],[-.015,.422,.324]]);
  cut(jacket,accent,[[-.03,.435,.337],[-.021,.435,.337]]);
  stick(jacket,black,[0,-.082,.332],[0,.15,.306],.018);
  stick(jacket,"#b8a595",[0,-.082,.351],[0,.15,.322],.006);
  // Shadowed throat, neckline and raised asymmetric lapels.
  // Vertex shading blends the jaw shadow into the lighter throat.
  const neck = cut(body, skin, [
    [0.75, 0.197, 0.17, 0.033],
    [0.849, 0.179, 0.181, 0.041],
    [0.91, 0.165, 0.155, 0.016],
    [0.958, 0.146, 0.126, -0.006],
    [1.025, 0.143, 0.117, -0.014],
    [1.11, 0.158, 0.124, -0.014],
  ]);
  const socket=neck.geometry.attributes.position;
  neck.userData.rest=socket.array.slice();
  socket.setUsage(T.DynamicDrawUsage);
  neck.scale.set(.60,1,.54);
  const neckTint = [];
  for (const value of [0.48, 0.6, 0.34, 0.24, 0.16, 0.14]) {
    for (let j = 0; j < 28; j++)
      neckTint.push(value*.85,value*.78,value*.72);
  }
  neck.geometry.setAttribute(
    "color",
    new T.Float32BufferAttribute(neckTint, 3),
  );
  neck.geometry.userData.batched = true;
  const tintKey = "neck" + index;
  neck.material = mats[tintKey] ??= new T.MeshStandardMaterial({
    color:
      index === 7
        ? "#484769"
        : index === 8
          ? "#142d26"
          : index === 9
            ? "#975844"
            : ["#ac6643","#bd7046","#b87451","#a9583c","#906247","#805038","#ac6441",null,null,null,"#aa6846","#93573b"][index]||skin,
    vertexColors: true,
    roughness: 0.9,
  });
  cut(jacket, trim, [
    [0.71, 0.307, 0.259],
    [0.79, 0.298, 0.241],
    [0.815, 0.272, 0.221],
    [0.823, 0.166, 0.17],
  ]);
  ball(jacket, black, 0, 0.742, 0.26, 0.175, 0.104, 0.062);
  for (const side of [-1, 1]) {
    const lapel = ball(
      jacket,
      id === 2 ? black : coat,
      side * 0.205,
      0.79,
      0.13,
      0.115,
      0.126,
      0.126,
    );
    lapel.rotation.z = -side * 0.38;
    stick(jacket, trim, [0, 0.56, 0.331], [side * 0.216, 0.892, 0.211], 0.049);
    stick(
      jacket,
      accent,
      [0, 0.558, 0.365],
      [side * 0.22, 0.895, 0.245],
      0.016,
    );
    stick(
      jacket,
      trim,
      [side * 0.29, 0.16, 0.17],
      [side * 0.39, 0.58, 0.161],
      0.038,
    );
    for (let n = 0; n < 3; n++)
      stick(
        jacket,
        trim,
        [side * 0.13, 0.205 + 0.045 * n, 0.27],
        [side * 0.287, 0.25 + 0.043 * n, 0.174],
        0.009,
      );
  }
  const zip = [
    [0, 0.137, 0.287],
    [0, 0.45, 0.314],
    [0, 0.59, 0.349],
  ];
  for (let i = 0; i < 2; i++) {
    stick(jacket, black, zip[i], zip[i + 1], 0.031);
    stick(
      jacket,
      "#d9bda0",
      zip[i].map((q, j) => (j === 2 ? q + 0.029 : q)),
      zip[i + 1].map((q, j) => (j === 2 ? q + 0.029 : q)),
      0.008,
    );
  }
  for (let j = 0; j < 9; j++)
    rect(
      jacket,
      white,
      0,
      0.165 + 0.046 * j,
      0.321 + 0.0044 * j,
      0.029,
      0.006,
      0.01,
    );
  for (let k of [-1, 1]) {
    stick(
      jacket,
      black,
      [k * 0.21, 0.18, 0.25],
      [k * 0.306, 0.287, 0.21],
      0.021,
    );
    stick(
      jacket,
      white,
      [k * 0.21, 0.185, 0.262],
      [k * 0.298, 0.28, 0.222],
      0.009,
    );
  }
  if(index===2){
    // Paired ivory jaws, teeth and a spring pin mounted on the chest.
    const clip=group(jacket,.136,.469,.343);
    clip.rotation.z=-.25;
    clip.rotation.y=.22;
    for(const s of [-1,1]){
      ball(clip,"#ffe3a0",s*.056,0,.018,.039,.094,.032);
      ball(clip,"#fff2bf",s*.052,.031,.038,.036,.056,.023);
      for(let j=-1;j<=1;j++)
        rect(clip,"#fff0c9",s*.033,j*.044,.044,.062,.014,.018);
      stick(jacket,accent,[s*.157,.735,.279],[s*.335,.859,.154],.012);
      for(let j=0;j<5;j++)
        ball(jacket,accent,s*(.2+.022*j),.712+.015*j,.255-.015*j,.011,.023,.012).rotation.z=s*.68;
    }
    stick(clip,"#a36630",[0,-.067,.05],[0,.067,.05],.012);
    for(let j=-2;j<=2;j++) ball(clip,"#ffcb76",0,j*.012,.05,.02,.005,.019);
  }else{
  ball(jacket, white, -0.214, 0.484, 0.256, 0.082, 0.082, 0.031);
  ball(jacket, glove, -0.214, 0.484, 0.27, 0.064, 0.064, 0.029);
  rect(jacket, white, -0.214, 0.484, 0.297, 0.071, 0.022, 0.015).rotation.z =
    0.67;
  }
  rect(jacket, gold, 0, 0.336, 0.341, 0.04, 0.079, 0.016);

  head.scale.set(0.652, 0.581, 0.653).multiplyScalar(build);
  const face = index===2 ? new T.Mesh(guestMesh(2),nawabFace) : design
    ? new T.Mesh(guestMesh(index), index===11?utsavFace:extraFaces)
    : new T.Mesh(sculpt(id, false), portraitMat);
  head.add(face);
  // A tapered lower skull closes the gap between portrait, ears and nape.
  if(index>=2){
    cut(head,index===8?coat:index===7?"#413557":"#472b24",[
      [-.58,.123,.107,.028],[-.495,.244,.194,.02],
      [-.35,.308,.233,.003],[-.164,.348,.236,-.026],[.05,.345,.208,-.047]
    ]);
  }
  if(index===2){
    ball(head,hair,0,.075,-.072,.346,.49,.273);
    head.scale.set(.686,.602,.667);
  }else if (design) {
    const alloy = index === 7 || index === 8;
    ball(head, index === 8 ? coat : hair, 0, 0.054, -0.059, 0.354, 0.513, 0.294);
    for (let side of [-1, 1]) {
      if (alloy || index === 5)
        ball(jacket, coat, side * 0.404, 0.711, 0, 0.234, 0.168, 0.271);
      if (index === 6 || index === 10)
        stick(
          jacket,
          accent,
          [side * 0.19, 0.825, 0],
          [side * 0.35, 0.43, -0.33],
          0.055,
        );
      for (let k = 0; k < (index % 3) + 1; k++)
        stick(
          jacket,
          accent,
          [side * 0.036, 0.25 + 0.058 * k, 0.32],
          [side * 0.24, 0.35 + 0.058 * k, 0.259],
          0.014,
        );
    }
    if (alloy)
      rect(
        jacket,
        "!" + accent,
        0,
        0.46,
        0.344,
        0.125,
        0.125,
        0.04,
      ).rotation.z = 0.785;
  } else {
    ball(head, "#221921", 0, 0.043, -0.053, 0.431, 0.613, 0.35);
    ball(head, "#2a1820", 0, -0.32, -0.019, 0.335, 0.293, 0.214);
    for (const sign of [-1, 1]) {
      ball(head, skin, sign * 0.427, -0.085, -0.016, 0.056, 0.125, 0.069);
      ball(head, "#743529", sign * 0.439, -0.092, 0.029, 0.031, 0.081, 0.025);
    }
    ball(head, hair, 0, 0.366, -0.03, 0.47, 0.325, 0.323);
  }
  // Keep the portrait and expression rig intact. Head size is independent of shoulder width.
  head.scale.set(.374,.348,.378).multiplyScalar(1+(build-1)*.32);
  for (let s of [-1, 1]) {
    const sleeve = garment(body, coat, accent, true),
      trouser = garment(body, denim, accent, false);
    let hand = group(body);
    let cuff = ball(body, black, 0, 0, 0, 0.149, 0.11, 0.146);
    let tape = ball(body, white, 0, 0, 0, 0.146, 0.035, 0.15);
    let band = ball(body, glove, 0, 0, 0, 0.151, 0.056, 0.15);
    for (let j = -1; j < 3; j++)
      ball(hand, glove, 0.134, (j - 0.5) * 0.061, 0.077, 0.052, 0.045, 0.072);

    ball(hand, glove, 0, 0, 0, 0.2, 0.195, 0.177);
    ball(hand, glove, 0.052, -0.082, 0.118, 0.093);
    rect(hand, white, -0.09, 0, 0.147, 0.058, 0.204, 0.028);
    let foot = group(body);
    ball(foot, black, 0.05, 0, 0, 0.256, 0.139, 0.158);
    rect(foot, white, 0.05, -0.073, 0, 0.457, 0.071, 0.267);
    rect(foot, glove, 0.08, 0.026, 0.15, 0.18, 0.04, 0.018);
    for (let k = 0; k < 3; k++)
      rect(
        foot,
        white,
        0.056 + k * 0.038,
        0.077,
        0.097,
        0.021,
        0.024,
        0.105,
      ).rotation.z = -0.19;
    const shinBand = shape(body, rod, trim, 0, 0, 0, 0.125, 0.068, 0.125);
    const shinEdge = shape(body, rod, accent, 0, 0, 0, 0.125, 0.018, 0.125);
    hand.scale.set(.53,.505,.51);
    foot.scale.set(.84,.72,.695);
    for(const wrap of [cuff,tape,band])wrap.scale.multiplyScalar(.54);
    limbs.push({
      sleeve,
      trouser,
      shinBand,
      shinEdge,
      cuff,
      tape,
      band,
      s,
      hand,
      foot,
    });
  }
  // Merge fixed details without losing the individual animated joints.
  // Signature piping, cuffs and boot detail.
  for (const side of [-1, 1]) {
    for (let line = 0; line <= id; line++)
      stick(
        jacket,
        id === 2 ? gold : white,
        [side * (0.19 + line * 0.045), 0.56, 0.251],
        [side * (0.285 + line * 0.038), 0.696, 0.139],
        0.012,
      );
    stick(
      jacket,
      glove,
      [side * 0.12, 0.13, 0.29],
      [side * 0.32, 0.225, 0.16],
      0.016,
    );
  }
  for (const l of limbs) {
    ball(l.foot, glove, -0.076, 0.091, 0, 0.135, 0.067, 0.15);
    for (let j = 0; j < 2; j++)
      rect(
        l.foot,
        white,
        0.015 + j * 0.045,
        0.065,
        0.144,
        0.023,
        0.083,
        0.02,
      ).rotation.z = -0.44;
    ball(l.hand, black, -0.032, 0.012, 0.161, 0.066, 0.065, 0.021);
    rect(
      l.hand,
      id === 2 ? gold : white,
      -0.032,
      0.01,
      0.184,
      0.068,
      0.019,
      0.012,
    ).rotation.z = 0.65;
  }
  for (const l of limbs) {
    // Padded glove rolls, contrasting welt, boot laces and ankle support.
    ball(l.hand, trim, -0.106, -0.024, 0, 0.124, 0.168, 0.149);
    for (let n = 0; n < 3; n++)
      stick(
        l.hand,
        trim,
        [0.104, 0.092 - 0.055 * n, 0.15],
        [0.151, 0.089 - 0.055 * n, 0.113],
        0.007,
      );
    stick(l.hand, accent, [-0.113, 0.137, 0.088], [0.057, 0.131, 0.099], 0.012);
    ball(l.foot, trim, -0.071, 0.115, 0, 0.142, 0.119, 0.136);
    for (let n = 0; n < 3; n++)
      stick(
        l.foot,
        white,
        [0.015 + 0.045 * n, 0.139 - 0.012 * n, -0.071],
        [0.047 + 0.045 * n, 0.142 - 0.012 * n, 0.071],
        0.009,
      );
  }
  // Raised collar welt, twin shoulder stripes and panel stitching.
  for (const side of [-1, 1]) {
    for (const k of [0, 1]) {
      const x = 0.27 + k * 0.045;
      stick(
        jacket,
        k ? trim : accent,
        [side * x, 0.772, 0.183],
        [side * (x + 0.096), 0.681, 0.2],
        0.014,
      );
    }
    for (let j = 0; j < 6; j++) {
      const u = j / 6;
      stick(
        jacket,
        "#e2bea4",
        [side * (0.025 + u * 0.179), 0.578 + 0.277 * u, 0.364 - 0.102 * u],
        [side * (0.037 + u * 0.179), 0.595 + 0.277 * u, 0.357 - 0.102 * u],
        0.005,
      );
    }
  }
  ball(jacket, trim, 0, 0.808, -0.093, 0.319, 0.137, 0.18);
  // Embroidered rank bars and a wide high collar following the shoulders.
  for (let k = 0; index!==2 && k <= id; k++) {
    rect(
      jacket,
      accent,
      0.19,
      0.515 + k * 0.043,
      0.29,
      0.123,
      0.019,
      0.022,
    ).rotation.z = 0.18;
  }
  for (let side of [-1, 1]) {
    stick(
      jacket,
      trim,
      [side * 0.274, 0.797, 0.07],
      [side * 0.412, 0.742, 0.015],
      0.049,
    );
    stick(
      jacket,
      accent,
      [side * 0.282, 0.837, 0.082],
      [side * 0.41, 0.783, 0.024],
      0.017,
    );
  }
  if(index===2){jacket.updateWorldMatrix(true,true);for(const part of [...jacket.children])if(part.isGroup){for(const piece of [...part.children])jacket.attach(piece);jacket.remove(part)}}
  batch(jacket);
  for (const l of limbs) {
    batch(l.foot);
    batch(l.hand);
  }
  let fx = group(body);
  for (let i = 0; i < 9; i++) {
    let flash = ball(
      fx,
      ["!#ff453d", "!#32ffbe", "!#3b9cff"][id],
      0,
      0,
      0,
      0.2,
      0.05,
      0.06,
    );
    flash.rotation.z = (i * pi) / 9;
  }
  let aura = group(body);
  for (let i = 0; i < 13; i++) ball(aura, gold, 0, 0, 0, 0.017, 0.105, 0.017);
  return {
    build,
    jacket,
    crown:index===2?crownRig(head):null,
    trail: makeTrail(stage, id),
    signature: signature(root, id),
    artPlane: makeArtPlane(root),
    fx,
    root,
    body,
    head,
    face,
    neck, seat, limbs,
    aura,
    shadow: shadow(stage, 0.87),
  };
}
// Pose grammar. Each row selects E, R, normal and excited movement phrases,
// followed by guard height, stance width, weight transfer and roundhouse arc.
const motionBook = [
  ["sight", "rise", "lens", "orbit", 0.07, 0.408, 0.16, 0.18],
  ["sprint", "wheel", "flash", "cyclone", -0.07, 0.47, 0.27, 0.32],
  ["bow", "hammer", "salute", "quarry", 0.01, 0.52, 0.12, 0.12],
  ["draw", "wheel", "arrow", "volley", 0.045, 0.495, 0.22, 0.23],
  ["bow", "echo", "wave", "canon", -0.05, 0.43, 0.14, 0.31],
  ["quarry", "stomp", "hammer", "summit", 0.105, 0.57, 0.21, 0.13],
  ["wheel", "flash", "orbit", "phoenix", 0.025, 0.478, 0.24, 0.37],
  ["rise", "sight", "reactor", "pulse", 0.115, 0.445, 0.13, 0.22],
  ["stomp", "veil", "rift", "eclipse", 0.035, 0.525, 0.11, 0.27],
  ["sprint", "echo", "drum", "roll", -0.09, 0.462, 0.19, 0.35],
  ["rise", "wheel", "summit", "sky", 0.085, 0.502, 0.18, 0.42],
  ["glide","launch","comet","festival",-.055,.485,.202,.32],
];
function emote(a, f, t, idle, blink, volume, hit, charge, guard, impact, down) {
  const m = a.face.morphTargetInfluences,
    i = f.skin;
  const loop = t * (0.88 + (i % 5) * 0.074) + i * 1.57;
  const beat = Math.max(0, sin(loop)) ** 4,
    grin = Math.max(0, -sin(loop)) ** 3;
  const win = f.win ? T.MathUtils.smoothstep(t - f.victory, 0, 0.45) : 0;
  const pain = Math.max(down * 0.82, f.stun > 0 ? 0.62 : 0, (1 - impact) ** 2);
  const shout = clamp(
    hit * (f.act?.heavy || f.act?.type === "super" ? 1 : 0.55) + 0.22 * charge,
  );
  const tension =
    clamp(
      0.82 * guard +
        0.86 * charge +
        0.66 * hit +
        (f.hot ? 0.44 : 0) +
        (idle ? 0.6 * beat : 0.1 * beat),
    ) *
    (1 - win);
  const flinch = sin(pi * clamp(impact * 2.3));
  m[0] = clamp(Math.max(volume, shout * 0.92, pain * 0.68, 0.39 * win));
  m[1] = clamp(Math.max(blink, flinch * 0.93, down * 0.9));
  if (i >= 2) {
    m[2] = tension * (1 - pain);
    m[3] = clamp(win + 0.49 * grin * (idle ? 1 : 0.26)) * (1 - pain);
    m[4] = clamp(
      flinch * 0.91 + win * 0.4 + shout * 0.5 + (idle ? 0.42 * grin : 0),
    );
    m[5] = clamp((idle ? 0.8 * grin : 0.21 * beat) + 0.45 * win) * (1 - pain);
    m[6] = pain;
  }
  a.head.rotation.x += 0.1 * tension - 0.1 * shout - 0.08 * win + 0.05 * grin;
  a.head.rotation.z +=
    0.078 * (idle ? grin : 0) + win * 0.09 * sin(t * 6) - 0.084 * flinch;
  if (idle) a.head.rotation.y += 0.13 * sin(loop) + 0.05 * beat;
}
// Wind-up and release use the actual contact frame. q=1 is always impact.
function phrase(f, u, frame) {
  const slot = voiceSlot(f),
    kind = motionBook[f.skin][slot];
  const q = clamp(u / frame),
    post = clamp((u - frame) / (1 - frame));
  const load = sin(pi * q),
    land = sin(pi * post),
    a = q * pi * 2;
  const sweep =
    T.MathUtils.smoothstep(q, 0.58, 1) *
    (1 - T.MathUtils.smoothstep(post, 0.05, 0.69));
  let lean = 0,
    turn = 0,
    drop = 0,
    hop = 0,
    step = 0,
    tilt = 0;
  switch (kind) {
    case "glide":
      turn=-.83*load; drop=.18*load; lean=.22*load; step=.24*sweep; break;
    case "launch":
      drop=.32*load; hop=.32*sweep; turn=.6*load; lean=-.25*load+.28*sweep; break;
    case "comet":
      turn=.52*load-.65*sweep; tilt=.14*load; step=.22*sweep; lean=-.23*sweep; break;
    case "festival":
      turn=.94*sin(2*a)*load-.44*sweep;
      hop=.46*load; tilt=.26*sin(a)*load; step=.25*sweep; break;
    case "sight":
    case "lens":
      lean = -0.15 * load;
      turn = 0.31 * load;
      tilt = 0.16 * load;
      break;
    case "draw":
      turn = 0.36 * load;
      lean = -0.27 * load;
      drop = 0.21 * load;
      break;
    case "arrow":
    case "volley":
      turn = -0.88 * load + 0.38 * sweep;
      lean = 0.2 * load - 0.25 * sweep;
      step = 0.16 * sweep;
      break;
    case "sprint":
    case "flash":
      lean = -0.39 * load;
      drop = 0.22 * load;
      step = 0.2 * sweep;
      turn = 0.31 * sin(a) * load;
      break;
    case "wheel":
    case "cyclone":
    case "orbit":
      turn = 0.89 * sin(a) * load;
      lean = 0.24 * load;
      hop = 0.29 * load ** 2;
      break;
    case "salute":
    case "bow":
      lean = -0.36 * load;
      turn = -0.4 * load;
      drop = 0.18 * load;
      break;
    case "hammer":
    case "quarry":
    case "stomp":
    case "summit":
      lean = 0.27 * load - 0.34 * sweep;
      drop = 0.26 * sweep;
      hop = kind === "summit" ? 0.54 * load ** 2 : 0;
      break;
    case "echo":
    case "wave":
    case "canon":
      turn = 0.57 * load * sin(a * 1.5);
      lean = 0.22 * load * cos(a * 1.5);
      break;
    case "phoenix":
    case "rise":
    case "sky":
      drop = 0.24 * load;
      hop = (kind === "sky" ? 0.83 : 0.45) * sweep;
      lean = 0.33 * sweep - 0.24 * load;
      break;
    case "reactor":
    case "pulse":
      turn = -0.57 * load;
      lean = 0.21 * load;
      step = 0.11 * sweep;
      break;
    case "veil":
    case "rift":
    case "eclipse":
      hop = 0.34 * load;
      tilt = -0.23 * load;
      turn = 0.59 * load;
      break;
    case "drum":
    case "roll":
      drop = 0.14 * load * (1 + cos(3 * a));
      turn = 0.48 * sin(3 * a) * load;
      step = 0.1 * sweep;
      break;
  }
  return {
    kind,
    q,
    post,
    a,
    load,
    land,
    sweep,
    lean,
    turn,
    drop,
    hop,
    step,
    tilt,
  };
}
function flourish(w, s, p, hit, kick) {
  const { kind, a, load, sweep, land, q } = p;
  const front = s > 0,
    wave = sin(a + s * 1.4),
    reach = front ? 1.27 : 0.24;
  let x = 0.37,
    y = 0.79,
    z = -s * 0.3;
  switch (kind) {
    case "glide": x=.12+s*.65; y=.73-s*.29; z=-s*.44;break;
    case "launch": x=.34; y=front?.18:1.03; z=-s*.22;break;
    case "comet": x=front?.46:-.38; y=front?1.15:.49; z=-s*.16;break;
    case "festival": x=.28+.52*s*cos(2*a); y=.8+.51*s*sin(2*a);z=-s*.4;break;
    case "sight":
      x = 0.47;
      y = 1.11 + s * 0.11;
      z = -s * 0.14;
      break;
    case "lens":
      x = 0.34 + s * 0.26;
      y = 0.82 + s * 0.26;
      z = -s * 0.22;
      break;
    case "orbit":
      x = 0.46 + 0.27 * wave;
      y = 0.91 + 0.48 * cos(a + s * 1.4);
      z = -s * 0.35;
      break;
    case "flash":
    case "sprint":
      x = 0.28 + 0.55 * s * cos(2 * a);
      y = 0.62 - 0.25 * s * sin(2 * a);
      break;
    case "cyclone":
    case "wheel":
      x = 0.09 + s * 0.61 * cos(a);
      y = 0.83 + s * 0.36 * sin(a);
      z = -s * 0.72 * sin(a);
      break;
    case "bow":
    case "salute":
      x = front ? 0.37 : -0.22;
      y = front ? 1.27 : 0.35;
      z = front ? -0.12 : 0.36;
      break;
    case "arrow":
    case "draw":
    case "volley":
      x = front ? 1.15 : -0.19;
      y = front ? 0.96 : 1.08;
      z = -s * 0.11;
      if (kind === "draw") {
        x = 0.29 + s * 0.22;
        y = 0.64;
        z = -s * 0.42;
      }
      if (kind === "volley" && !front) x += 0.32 * sin(3 * a);
      break;
    case "echo":
    case "wave":
    case "canon":
      x = 0.46 + 0.31 * wave;
      y = 0.83 + 0.44 * cos(a + s * 1.4);
      z = -s * (0.38 + 0.2 * sin(a));
      break;
    case "quarry":
    case "hammer":
    case "summit":
      x = 0.07 + s * 0.47;
      y = 1.65;
      z = -s * 0.33;
      break;
    case "stomp":
      x = -0.19;
      y = 1.11;
      z = -s * 0.68;
      break;
    case "rise":
    case "sky":
    case "phoenix":
      x = -0.13;
      y = 0.31 + 0.35 * q;
      z = -s * 0.56;
      break;
    case "reactor":
    case "pulse":
      x = 0.56;
      y = 0.72 + s * 0.15;
      z = -s * (0.14 + 0.19 * cos(a));
      break;
    case "veil":
    case "rift":
    case "eclipse":
      x = 0.08 + s * 0.61;
      y = 0.78 + 0.68 * q;
      z = -s * 0.5;
      break;
    case "drum":
    case "roll":
      x = 0.46 + 0.36 * s * sin(3 * a);
      y = 0.76 + 0.39 * s * cos(3 * a);
      z = -s * 0.25;
      break;
  }
  w.lerp(v(x, y, z), load);
  if (!kick) {
    switch (kind) {
      case "launch": w.lerp(v(front?.82:.2,front?1.54:.51,-s*.17),hit);break;
      case "comet": w.lerp(v(front?1.36:-.4,.88,-s*.16),hit);break;
      case "festival": w.lerp(v(1.17,.85+s*.12,-s*.15),hit);break;
      case "arrow":
      case "volley":
      case "draw":
        w.lerp(v(front ? 1.29 : -0.56, front ? 0.97 : 1.07, -s * 0.17), sweep);
        break;
      case "hammer":
      case "summit":
      case "quarry":
        w.lerp(v(0.91, 0.02, -s * 0.2), hit);
        break;
      case "reactor":
      case "sight":
        w.lerp(v(reach, 0.87, -s * 0.17), hit);
        break;
      case "pulse":
      case "lens":
      case "wave":
        w.lerp(v(1.22, 0.87 + s * 0.14, -s * 0.12), hit);
        break;
      case "eclipse":
      case "rift":
        w.lerp(v(0.68, 1.22 - s * 0.44, s * 0.24), hit);
        break;
      case "sky":
      case "phoenix":
        w.lerp(v(front ? 0.94 : 0.05, front ? 1.53 : 0.24, -s * 0.22), hit);
        break;
      case "salute":
        w.lerp(v(front ? 1.3 : -0.3, front ? 0.84 : 0.39, -s * 0.24), hit);
        break;
      case "roll":
      case "drum":
      case "canon":
        w.lerp(
          v(0.85 + s * 0.43 * sin(a * 4 + 0.9), 0.8 + s * 0.13, -s * 0.16),
          hit,
        );
        break;
    }
  }
  w.y += 0.12 * land * s;
}

function pose(a, f, t, opponent) {
  const range=f.act?.contact ?? (opponent ? Math.abs(opponent.x-f.x) : Infinity);
  const contact=f.act?.skill==null && f.act?.type!=="super" && range<=f.act?.reach && f.act.pair==null && !f.act.code;
  let { root, body, head, face, limbs, aura } = a;
  let act = f.act?.type,
    u = act ? clamp(f.act.time / f.act.duration) : 0;
  let frame = f.act?.frame || 0.35;
  const power = f.act?.skill !== undefined || act === "super";
  const strike = T.MathUtils.smoothstep(
    u,
    power ? frame - .093 : frame * (f.act?.heavy ? .49 : .28),
    frame,
  );
  const follow = T.MathUtils.smoothstep(
    u,
    frame + (power ? 0.016 : 0.036),
    power ? Math.min(.99, frame + .204) : .89,
  );
  const gathered = power ? sin(pi * clamp(u / frame)) : 0;
  let hit = strike * (1 - follow),
    kick = act === "kick" || act === "sweep",
    swing = act === "punch" || act === "super" || act === "grab";
  const impact = clamp((t - (f.impact ?? -1)) / 0.45);
  const falling = f.down > 0 && !f.win;
  let down = falling
      ? phase === "result" || phase === "end"
        ? T.MathUtils.smoothstep(impact, 0, 0.63)
        : T.MathUtils.smoothstep(impact, 0, 0.42) *
          (1 - T.MathUtils.smoothstep(impact, 0.55, 0.91))
      : 0,
    low = f.low || act === "sweep",
    gait = !act&&!falling&&!f.y&&!f.stun&&!f.win ? f.gait||0 : 0,
    phaseStep=f.stride||0,
    walk=gait*sin(phaseStep);
  const age=t-(f.impact??-10), gut=f.reaction==="body";
  const recoilWave=!falling&&!f.win&&age>=0&&age<.32?
    (f.force||1)*(.44+.56*T.MathUtils.smoothstep(age,0,.055))*
    (1-T.MathUtils.smoothstep(age,.054,.31)):0;
  const code = f.act?.code,
    upper = code === "u",
    kneeDrive = code === "k",
    high = code === "h",
    shin = code === "l",
    guard = f.guard || 0;
  const idle = phase === "menu";
  const rhythm =
    t * [4.6, 7, 3.7, 6.3, 4.35, 3.3, 6.7, 4.9, 3.9, 7.4, 5.55,6.12][f.skin];
  const book = motionBook[f.skin],
    motion = power ? phrase(f, u, frame) : null;
  const ready =
    idle && prefs.motion ? Math.max(0, cos(t * 1.25 + f.skin * 2.1)) ** 3 : 0;
  const live = !idle && !f.win && !down && !f.stun ? 1 - guard : 0;
  a.jacket.rotation.y =
    [0.61, 0.68, 0.47][f.id] +
    0.052 * sin(rhythm) +
    0.15 * walk +
    (swing ? (f.alt ? 0.35 : -0.23) * hit : 0.09 * windValue(u, frame));
  function windValue(x, y) {
    return sin(pi * clamp(x / (y * 0.7)));
  }
  let recoil = (f.push || 0) * (1 - T.MathUtils.smoothstep(impact, 0, 0.36));
  root.position.set(
    f.x + recoil * f.dir,
    f.y + (falling ? 0.25 * sin(impact * pi) : 0),
    0,
  );
  root.rotation.y = 0;
  root.scale.x = f.dir;
  a.shadow.position.x = root.position.x;
  a.shadow.material.opacity = 0.92 / (1 + f.y * 1.7);
  a.shadow.scale.x = (2.4 + 0.45 * down) * a.build;
  let h =
    1.411 +
    [0.025, 0.04, 0.017][f.id] * sin(rhythm + f.id) -
    0.4 * (act === "sweep" ? 1 : f.duck || 0) -
    gait*(.062+.034*cos(2*phaseStep)) -
    0.08 * guard -
    down * .961;
  if (upper) h += 0.14 * hit;
  body.position.y = h;
  body.rotation.z =
    down * 1.49 +
    recoilWave*(gut?-.215:.235) +
    (kick ? 0.26 : swing ? -0.19 : 0) * hit;
  let breath = sin(t * (f.hot ? 9 : 5) + f.id),
    wind = sin(pi * clamp(u / (frame * 0.64)));
  body.position.x =
    0.024 * breath + (swing ? 0.176 : 0.065) * hit - 0.068 * wind;
  body.rotation.z += 0.023 * breath + 0.1 * wind;
  head.rotation.y =
    (f.win ? 0.035 : 0.46) + 0.065 * breath + 0.21 * hit - 0.23 * wind;
  head.rotation.x = (f.block ? 0.16 : 0.045) + 0.044 * cos(t * 6) - 0.16 * hit;
  head.rotation.z = 0.035 * sin(t * 5) + (f.stun > 0 ? 0.22 : 0);
  // Compress through a body blow, turn away from a cross, recover to guard.
  body.position.x-=.087*recoilWave;
  body.position.y-=recoilWave*(gut?.142:.045);
  body.position.z=.043*walk;
  body.rotation.z-=.037*gait;
  head.rotation.z=.035*sin(t*5)+(gut?-.122:.18)*recoilWave;
  head.rotation.y+=recoilWave*(f.reaction==="chin"?-.38:.16)-.044*walk;
  a.jacket.rotation.y+=.145*walk-.21*recoilWave;
  if (excitedPoints[f.skin]) {
    face.geometry = guestMesh(f.skin, !!f.hot);
    face.material = f.skin===2?nawabFace:f.skin===11 ? utsavFace : f.hot ? excitedFaces : extraFaces;
  }
  if (f.skin < 2)
    face.geometry = sculpt(
      f.id,
      !!(f.hot || f.win || act === "super" || f.act?.skill !== undefined),
    );
  const volume =
    activeSpeaker === f.skin
      ? mouthLevel(speaking?.mode === "skill" || f.skin===11 ? 4 + f.skin : f.id)
      : 0;
  const blinking = Math.max(
    0,
    1 - Math.abs(((t + f.id * 0.83) % 3.62) - 1.81) * 10,
  );

  head.rotation.x += volume * 0.057;
  head.rotation.z += volume * 0.021 * (f.id === 1 ? -1 : 1);
  head.rotation.y *= 0.94;
  // Keep eyes on the opponent, with a brief recoil and return on contact.
  const flinch = sin(pi * impact) * (1 - impact);
  if (!f.win && !idle) {
    head.rotation.y += 0.164 - 0.32 * flinch;
    head.rotation.x += 0.061 * guard - 0.34 * flinch;
    head.rotation.z += 0.21 * flinch;
  }
  if (f.act?.heavy) body.rotation.z += (kick ? 0.12 : -0.14) * hit;
  if (upper) body.rotation.z += 0.42 * hit;
  if (kneeDrive) body.rotation.z -= 0.19 * hit;
  if (shin) body.rotation.z -= 0.18 * hit;
  body.rotation.z += 0.055 * walk - 0.075 * guard;
  // Drive the punch from the rear leg and unwind the lead shoulder at contact.
  const windUp = act ? sin(pi*clamp(u/frame))*(1-hit) : 0;
  const release = act ? sin(pi*clamp((u-frame)/(1-frame))) : 0;
  if(swing || kick){
    const strength=power?1:f.act.heavy?.78:.52;
    body.position.y-=strength*(.114*windUp+.062*release);
    body.position.x+=strength*(.12*hit-.078*windUp);
    body.rotation.z+=strength*(.11*windUp-.09*release);
    a.jacket.rotation.y+=(kick?1:f.alt?1:-1)*strength*(.57*hit-.34*windUp);
    head.rotation.z-=body.rotation.z*.49;
    head.rotation.y-=.12*windUp;
  }
  if (idle) {
    a.jacket.rotation.y = .43+.044*sin(rhythm*.39);
    body.position.y= h=1.41+.009*sin(t*2.7+f.id);
    body.position.x = -.038+.019*sin(t*1.43);
    body.rotation.z = -.039+.015*sin(t*1.43);
    head.rotation.set(
      0.02 + 0.024 * breath,
      .28+.085*sin(t*1.4+f.id),
      0.012 * breath,
    );
  }
  drawArt(a.artPlane, f, u);
  emote(a, f, t, idle, blinking, volume, hit, gathered, guard, impact, down);
  if (motion) {
    body.rotation.z += motion.lean - 0.085 * motion.land;
    body.position.y -= motion.drop;
    root.position.y += motion.hop;
    a.shadow.material.opacity /= 1 + motion.hop * 1.7;
    body.position.x += motion.step - 0.07 * motion.load;
    a.jacket.rotation.y += motion.turn;
    head.rotation.z += motion.tilt - motion.lean * 0.44;
    head.rotation.y -= motion.turn * 0.22;
  } else if (live) {
    a.jacket.rotation.y += live * (book[5] - 0.45) * 1.5;
    body.position.x += live * (book[6] - 0.15) * hit;
    body.rotation.z += live * book[4] * sin(rhythm);
  }
  if(a.crown){
    const champion=phase==="result" && f.skin===2 && f.win && royalWin();
    a.crown.visible=champion && finalTime()>2.45;
    if(champion){
      const e=finalTime(), bow=sin(pi*T.MathUtils.smoothstep(e,2.05,3.55));
      const land=T.MathUtils.smoothstep(e,2.45,3.21);
      a.crown.position.y=.515+(1-land)*.77;
      a.crown.scale.setScalar(.68+.32*land);
      a.crown.rotation.y=(1-land)*1.9;
      a.jacket.rotation.y*=1-T.MathUtils.smoothstep(e,1.6,2.7);
      head.rotation.x+=.29*bow-.105*land;
      body.rotation.z-=.11*bow;
    }
  }
  // Anchor at the base of the skull. Keep the collar fixed while the upper
  // neck follows the moving head, even during strong recoil or victory bows.
  const facing=head.rotation.y;
  const pivot=v(.082*sin(facing), (f.skin<2?1.005:.995)-.019*guard,.082*cos(facing));
  head.position.copy(pivot).add(v(0,.35*head.scale.y,0).applyQuaternion(head.quaternion));
  const n=a.neck, points=n.geometry.attributes.position, rest=n.userData.rest;
  const nape=v(0,-.215*head.scale.y,0).applyQuaternion(head.quaternion).add(head.position);
  for(let k=0;k<points.count;k++){
    const y=rest[k*3+1], w=T.MathUtils.smoothstep(y,.81,1.06);
    points.setXYZ(k,rest[k*3]+w*nape.x/n.scale.x,y+w*(nape.y-1.046),
      rest[k*3+2]+w*(nape.z-.065)/n.scale.z);
  }
  points.needsUpdate=true;
  n.geometry.computeVertexNormals();
  const fxTime =
    u < frame ? (0.45 * u) / frame : 0.45 + (0.55 * (u - frame)) / (1 - frame);
  cast(a.signature, f.id, act === "super" && f.skin < 3 ? fxTime : 0);
  a.fx.visible = act === "super";
  if (a.fx.visible) {
    let id = f.id;
    a.fx.position.set(0.5 + hit * (id === 0 ? 1.68 : 1.04), 0.75, 0.22);
    a.fx.rotation.z = 8 * u;
    a.fx.scale.setScalar(hit);
    a.fx.children.forEach((o, i) => {
      let angle = (i * 2 * pi) / 9;
      o.position.set(0.48 * cos(angle), 0.48 * sin(angle), 0);
      o.rotation.z = angle + (id === 1 ? 1.5 : 0);
      o.scale.x = id === 2 ? 0.44 : 0.26;
    });
  }
  aura.visible = f.hot || act === "super";
  aura.children.forEach((o, i) => {
    o.position.set(
      0.62 * cos(i * 4 + t * 2),
      ((i * 0.172 + t * 1.65) % 2.7) - 1,
      0.55 * sin(i * 4 + t * 2),
    );
    o.rotation.z = 0.3 * sin(i + t);
  });
  a.seat.rotation.y=idle?.34:.84-.135*walk+(kick?.43:f.alt?.19:-.16)*hit;
  if(!idle&&!power&&!down){
    body.rotation.z+=.067*walk+.035*release;
    if(swing||kick)a.jacket.rotation.y+=(kick?.24:f.alt?.18:-.14)*hit;
  }
  for (let l of limbs) {
    let s = l.s,
      front = s === 1,
      active = act === "grab" || act === "super" || s === (f.alt ? -1 : 1);
    let shoulder = v(s * .324 * a.build, .693, 0).applyAxisAngle(
        v(0, 1, 0),
        a.jacket.rotation.y,
      ),
      wrist = v(
        [0.425, 0.515, 0.39][f.id] + s * [0.145, 0.205, 0.125][f.id],
        [0.815, 0.737, 0.72][f.id] + s * [0.045, -0.055, 0.065][f.id],
        -s * 0.325,
      );
    wrist.x += 0.036 * sin(rhythm + s) + walk * 0.067 * s;
    wrist.y += 0.032 * cos(rhythm + s) + s * 0.024 * walk;
    wrist.y += book[4] * live;
    wrist.x += (book[6] - 0.16) * live * s;
    if (!motion && swing && active) {
      wrist.y += book[7] * wind * (f.alt ? -0.83 : 0.71);
      wrist.z += s * book[6] * sin(pi * u);
    }
    if (swing && active) {
      wrist.x -= 0.25 * wind;
      wrist.y += 0.095 * wind;
    }
    // Balance through the supporting arm. Tuck the recovering fist to the cheek.
    if (swing && !active) wrist.lerp(v(0.236, 0.89, 0.31), hit * 0.92);
    if (kick) {
      wrist.x -= hit * (front ? 0.34 : 0.68);
      wrist.y += hit * (front ? 0.08 : -0.29);
    }
    wrist.x-=.21*recoilWave+.126*s*walk;
    wrist.y-=.104*recoilWave+.043*s*walk;
    if(!power&&swing&&active)wrist.y+=.059*hit;
    wrist.lerp(v(0.54, 0.96 + s * 0.17, -s * 0.125), guard);
    if (idle) {
      wrist.set(
        s * (0.345 * a.build + 0.017 * breath),
        0.615 + 0.036 * breath,
        0.436,
      );
    }
    if (swing && active)
      wrist.lerp(
        v(
          act === "grab" ? 0.96 : f.act?.heavy ? 1.31 : 1.16,
          (f.act?.heavy ? 0.95 : 0.72) + s * 0.07,
          -s * 0.11,
        ),
        hit,
      );
    if (upper && active) {
      wrist.y += 0.56 * hit - 0.48 * wind;
      wrist.x -= 0.29 * hit;
    }
    if (code === "c" && active) wrist.z += 0.33 * wind;
    if (motion) flourish(wrist, s, motion, hit, kick);
    if (idle) wrist.lerp(v(s * 0.27, 0.88 + s * book[4], 0.56), ready);
    if (act === "grab") {
      wrist.y += sin(u * pi) * 0.25;
      wrist.z = s * 0.21;
    }
    if (f.win) {
      const up = T.MathUtils.smoothstep(t - f.victory, 0, 0.4);
      const salute = f.skin % 4;
      const raised =
        salute === 0 || (salute === 1 && front) || (salute === 2 && !front);
      wrist.lerp(
        raised
          ? v(0.05 + s * 0.57, 1.53 + 0.09 * sin(t * 8), -s * 0.23)
          : v(
              0.34,
              salute === 3 ? 0.83 + s * 0.085 : 0.39,
              salute === 3 ? s * 0.14 : -s * 0.34,
            ),
        up,
      );
    }
    if(f.win && f.skin===2 && royalWin()){
      const e=finalTime(), raise=T.MathUtils.smoothstep(e,3.22,4.17);
      const salute=v(s<0?.08:.51,s<0?.61:.25,s<0?.53:.23);
      salute.lerp(v(s*.71,1.46+.04*sin(6*e),.14),raise);
      wrist.lerp(salute,T.MathUtils.smoothstep(e,.25,1.75));
    }
    if(f.skin===2 && !f.win && !f.stun && !f.act){
      if(idle) wrist.x+=s*.116;
      else if(s<0) wrist.lerp(v(-.035,.783,.445),.91*(1-guard));
    }
    if (down) wrist.lerp(v(-0.35, 0.63, -s * 0.39), down);
    if(idle){
      const beat=sin(t*2.8+s);
      wrist.set(s*(.419+.019*beat),-.194+.018*beat,.147-s*.137);
      const lift=front?[.34,.17,.05][f.id]:[.09,.24,.045][f.id];
      wrist.lerp(v(s*.245,.658+s*.07,.422-s*.136),lift+ready*(.92-lift));
    }else if(!down && !f.win){
      if(!act)wrist.y+=.085*(1-guard);
      if(swing && active){
        shoulder.x+=.123*hit;
        wrist.y+=.15*hit;
        wrist.x-=.115*windUp;
        wrist.z-=s*.127*windUp;
      }
      if(kick) wrist.z-=s*.14*hit;
    }
    // End ordinary blows on the visible surface, even at minimum range.
    const surface=(height,pad)=>v(range-pad-body.position.x,
      height-body.position.y,-body.position.z).applyQuaternion(body.quaternion.clone().invert());
    if(contact && act==="punch" && active)
      wrist.lerp(surface(f.act.heavy?2.46:2.22,.24),hit);
    // Two-link elbow, biased down and out. Avoid overextension on arcs.
    const axis=wrist.clone().sub(shoulder);
    const reach=axis.length();
    axis.normalize();
    const limit=.962+.13*hit;
    if(reach>limit)wrist.copy(shoulder).addScaledVector(axis,limit);
    const pole=idle?v(s*.32,-1,-.82):v(-.46,-1,-s*.52);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const elbow=shoulder.clone().lerp(wrist,.5).addScaledVector(pole,
      Math.sqrt(Math.max(.0016,.214-.25*reach*reach))*(1-.64*(swing&&active?hit:0)));
    l.sleeve(shoulder, elbow, wrist);
    const foreRotation = new T.Quaternion().setFromUnitVectors(
      v(0, 1, 0),
      wrist.clone().sub(elbow).normalize(),
    );
    for (let [part, at] of [
      [l.cuff, 0.78],
      [l.tape, 0.64],
      [l.band, 0.51],
    ]) {
      part.position.lerpVectors(elbow, wrist, at);
      part.quaternion.copy(foreRotation);
    }
    l.hand.rotation.z =
      0.27 - 0.59 * (active ? hit : 0) + 0.12 * sin(rhythm + s);

    if(idle)l.hand.rotation.z=Math.atan2(wrist.y-elbow.y,wrist.x-elbow.x);
    l.hand.position.copy(wrist);

    // Linear stance phase cancels root travel. The other foot swings from
    // heel to toe with matching endpoint velocity, even when walking backwards.
    const cycle=phaseStep+(front?0:pi);
    const q=((cycle/(2*pi))%1+1)%1;
    const lift=q<.5?0:sin(2*pi*q)**2*gait;
    const travel=.79*(.5-2*q+(q<.5?0:2*T.MathUtils.smoothstep(q,.5,1)));
    let hip = v(s * .097+.044*s*walk, -.054, -s * .112),
      ankle = v(
        s * book[5] + travel*gait,
        -h + .09 + lift*.172,
        -s * 0.216,
      );
    if (f.y > 0) {
      let tuck = T.MathUtils.smoothstep(f.y, 0, 0.68);
      ankle.y += tuck * (front ? 0.53 : 0.27);
      ankle.x -= tuck * 0.17;
    }
    if (kick && front)
      ankle.lerp(
        v(
          f.act?.heavy ? 1.37 : 1.24,
          act === "sweep" ? -0.35 : f.act?.heavy ? 0.78 : 0.28,
          -0.12,
        ),
        hit,
      );
    if (kick && front) {
      ankle.y += .54*windUp + .24*release*(1-hit);
      ankle.x -= .27*windUp+.12*release*(1-hit);
      ankle.z += book[7] * sin(pi * u) * (f.act.heavy ? -1 : 1);
      ankle.y += book[6] * wind;
      if (motion) {
        ankle.z += motion.load * motion.turn * 0.53;
        ankle.y += (motion.kind === "stomp" ? 0.63 : 0.22) * motion.load;
      }
    }
    if (!down && !f.y && !(kick && front)) {
      ankle.x -= body.position.x;
      ankle.y -= body.position.y - h;
      ankle.applyAxisAngle(v(0, 0, 1), -body.rotation.z);
    }
    if(contact && front && act==="kick")
      ankle.lerp(surface(f.act.heavy?2.2:1.83,.346),hit);
    if (front && kneeDrive) ankle.lerp(v(0.51, -0.11, -0.15), hit);
    if (front && high) ankle.y += 0.195 * hit;
    if (front && shin && act !== "sweep") ankle.y -= 0.87 * hit;
    if (down) ankle.lerp(v(s * 0.1, -0.95, -s * 0.19), down);
    let knee = hip.clone().lerp(ankle, 0.5);
    knee.x += (low ? 0.38 : 0.17) * (1 - (kick && front ? hit : 0));
    if(kick && front){
      knee.x+=.24*windUp;
      knee.y+=.34*windUp+.128*hit;
      knee.z+=.13*windUp;
    }
    knee.x+=lift*.184;
    knee.y+=lift*.081;
    if (front && kneeDrive) knee.lerp(v(0.98, 0.39, -0.18), hit);
    if (idle) {
      hip.set(s*.137*a.build,-.055,-s*.049);
      ankle.set(s*.269*a.build-body.position.x,-h+.086,-s*.153).applyAxisAngle(v(0,0,1),-body.rotation.z);
      knee.set(s*.18*a.build+.05,ankle.y*.51,.077-s*.088);
    }
    l.foot.rotation.y = idle ? -1.26+s*.29 : (front ? -.18 : -.58-.78*(kick?hit:0));
    l.trouser(hip, knee, ankle);
    const shinRotation = new T.Quaternion().setFromUnitVectors(
      v(0, 1, 0),
      ankle.clone().sub(knee).normalize(),
    );
    for (const [band, u] of [
      [l.shinBand, .858],
      [l.shinEdge, .891],
    ]) {
      band.position.lerpVectors(knee, ankle, u);
      band.quaternion.copy(shinRotation);
      band.scale.x = band.scale.z = .089;
    }

    l.foot.position.copy(ankle);
    l.foot.rotation.z =
      kick && front ? hit * .45-.31*windUp : -body.rotation.z*(1-down)+lift*.24*cos(cycle);
  }
}
// Sheru has a canine head on a two-legged referee rig.
function dog() {
  const p = group(stage, 0, 0, -2.14),
    torso = group(p, 0, 1, 0),
    h = group(torso, 0, 1.04, 0.04);
  const tan = "#c87b37",
    skin = "#b66a45",
    arms = [],
    legs = [],
    ears = [],
    eyes = [];
  shadow(p, 0.46);
  ball(torso, black, 0, 0.04, 0, 0.292, 0.19, 0.203);
  shape(torso, taper, white, 0, 0.437, 0, 0.325, 0.75, 0.22);
  for (let j = -2; j <= 2; j++) {
    let theta = j * 0.57;
    stick(
      torso,
      black,
      [0.25 * sin(theta), 0.086, 0.177 * cos(theta)],
      [0.328 * sin(theta), 0.787, 0.218 * cos(theta)],
      0.037,
    );
  }
  ball(torso, black, 0, 0.092, 0, 0.29, 0.064, 0.219);
  rect(torso, gold, 0, 0.094, 0.22, 0.114, 0.067, 0.02);
  ball(torso, black, 0, 0.8, 0, 0.209, 0.081, 0.185);
  for (let s of [-1, 1]) {
    stick(torso, "#e43639", [s * 0.13, 0.818, 0.184], [0, 0.482, 0.263], 0.018);
    let arm = group(torso, s * 0.316, 0.706, 0);
    ball(arm, black, 0, 0, 0, 0.126);
    shape(arm, taper, white, 0, -0.137, 0, 0.123, 0.29, 0.132);
    rect(arm, black, 0, -0.145, 0.116, 0.066, 0.29, 0.023);
    ball(arm, skin, 0, -0.325, 0, 0.093);
    let fore = group(arm, 0, -0.33, 0);
    shape(fore, taper, skin, 0, -0.168, 0, 0.089, 0.34, 0.091);
    shape(fore, rod, black, 0, -0.287, 0, 0.087, 0.097, 0.093);
    let hand = group(fore, 0, -0.409, 0);
    ball(hand, skin, 0, 0, 0, 0.093, 0.124, 0.083);
    ball(hand, skin, -s * 0.072, 0.022, 0.045, 0.046, 0.071, 0.043);
    for (let i = -1; i < 3; i++)
      ball(hand, skin, (i - 0.5) * 0.04, -0.084, 0.027, 0.024, 0.058, 0.05);
    arms.push({ s, arm, fore, hand });
    let leg = group(p, s * 0.149, 1, 0);
    leg.rotation.z = s * 0.12;
    shape(leg, taper, "#222333", 0, -0.245, 0, 0.144, 0.51, 0.152);
    ball(leg, black, 0, -0.48, 0, 0.126);
    shape(leg, taper, "#1b1d30", 0, -0.689, 0, 0.126, 0.454, 0.126);
    let boot = group(leg, 0, -0.904, 0.065);
    ball(boot, black, 0, 0, 0, 0.125, 0.109, 0.211);
    rect(boot, white, 0, -0.064, 0, 0.216, 0.041, 0.34);
    legs.push({ s, leg });
  }
  ball(torso, gold, 0, 0.471, 0.27, 0.061);
  rect(torso, gold, 0.045, 0.482, 0.285, 0.097, 0.04, 0.052);
  shape(torso, rod, "#241820", 0, 0.85, 0, 0.19, 0.35, 0.174);
  ball(torso, "#262031", 0, 0.793, 0.008, 0.264, 0.105, 0.23);
  ball(torso, "#b42424", 0, 0.822, 0.011, 0.233, 0.069, 0.222);
  ball(h, "#17121c", 0, 0.054, -0.026, 0.271, 0.333, 0.247);
  const face = refereeFace(h);
  return { p, torso, h, arms, legs, face };
}
function officiate(fs, t, dt, cheer) {
  const { p, torso, h, arms, legs, face } = ref;
  const verdict = cheer && score?.[won] === 2;
  const close = verdict ? T.MathUtils.smoothstep(finalTime(), .29, 1.25)*(royalWin()?1-T.MathUtils.smoothstep(finalTime(),1.68,2.58):1) : 0;
  ref.close = close;
  p.position.z = -2.14 + close * 4.15;
  h.position.y = 1.174 + 0.019 * sin(5 * t);
  const speakingLevel = mouthLevel(3);
  face(t, cheer, speakingLevel);
  const mid = (fs[0].x + fs[1].x) / 2,
    gap = fs[1].x - fs[0].x;
  // Move into a clear sightline when fighters clinch.
  if (gap > 2.43) ref.side = 0;
  else if (gap < 2.19 && !ref.side) ref.side = mid > 0 ? -1 : 1;
  let goal = mid + (ref.side || 0) * (1.46 + gap * 0.45) * (1 - close);
  let dx = goal - p.position.x,
    walk = clamp(Math.abs(dx) * 2);
  p.position.x += clamp(dx, -dt * 4, dt * 4);
  let start = phase === "intro",
    signal = cheer || start,
    look = cheer
      ? fs[0].win
        ? -1
        : 1
      : clamp((mid - p.position.x) * 0.51 + 0.35 * sin(t * 2), -0.8, 0.8);
  ref.lift = T.MathUtils.damp(ref.lift || 0, signal ? 1 : 0, 9, dt);
  torso.position.y =
    1 + 0.024 * sin(5 * t) + walk * 0.039 * Math.abs(sin(t * 10));
  torso.rotation.y = look * 0.29;
  h.rotation.set(0.07 * sin(t * 5), look * 0.65, 0.08 * cos(t * 3));
  h.rotation.y *= 0.51 * (1 - close);
  torso.rotation.y *= 1 - close;
  h.rotation.x += close * 0.094 * sin(t * 8) + 0.082 * speakingLevel;
  for (let { s, leg } of legs) leg.rotation.x = s * 0.47 * sin(t * 12) * walk;
  for (let { s, arm, fore, hand } of arms) {
    let lift = cheer && s !== look ? 0 : ref.lift;
    arm.rotation.z =
      s * (0.27 + lift * (cheer ? 1.94 : 1.17) + 0.052 * sin(4 * t));
    arm.rotation.x = -0.16 - walk * s * 0.29 * sin(t * 12);
    fore.rotation.x = -0.53 - 0.17 * cos(t * 4) + lift * 0.44;
    fore.rotation.z = s * (lift * 0.46 - 0.11);
    hand.rotation.z = 0.16 * sin(t * 9);
  }
}
// Batch the stationary architecture by material.
function batch(parent) {
  let sets = new Map();
  for (let o of parent.children) {
    o.updateMatrix();
    let g = o.geometry.clone().applyMatrix4(o.matrix);
    if (!sets.has(o.material))
      sets.set(o.material, { pos: [], norm: [], idx: [] });
    let { pos, norm, idx } = sets.get(o.material),
      offset = pos.length / 3;
    for (let n of g.index.array) idx.push(n + offset);
    pos.push(...g.attributes.position.array);
    norm.push(...g.attributes.normal.array);
    g.dispose();
  }
  parent.clear();
  sets.forEach(({ pos, norm, idx }, mat) => {
    let g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(norm, 3));
    g.userData.batched = true;
    parent.add(new T.Mesh(g, mat));
  });
}
function arena(n, ids) {
  if (!renderer) {
    renderer = new T.WebGLRenderer({
      canvas: document.querySelector("canvas"),
      antialias: true,
      alpha: false,
    });
    scene.add(new T.HemisphereLight(0xfff7ef, 0xe0b0ff, 1.72));
    let key = new T.DirectionalLight(0xffe6ba, 2.15);
    key.position.set(4, 8, 6);
    scene.add(key);
    let rim = new T.DirectionalLight(0x91beff, 3.1);
    rim.position.set(-4, 3, -5);
    scene.add(rim);
  }
  if (stage) {
    stage.traverse((o) => {
      if (o.userData.deck) o.material.dispose();
      if (o.geometry?.userData.batched) o.geometry.dispose();
      if (o.geometry === artPlane) o.material.map.dispose();
      if (o.material?.transparent) o.material.dispose();
    });
    scene.remove(stage);
  }
  stage = group(scene);
  sparks = [];
  train = null;
  kites = [];
  shake = 0;
  const p = group(stage);
  installSet(n, p);
  batch(p);
  actors = ids.map(fighter);
  ref = dog();
  resize();
}
function resize() {
  if (!renderer) return;
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      prefs.quality === 0 ? 1 : 1.6,
      [960, 1550, 2200][prefs.quality] / innerWidth,
    ),
  );
  const { clientWidth: w, clientHeight: h } = renderer.domElement;
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  cam.clearViewOffset();
  cam.userData.playWidth = 1;
  // Frame the duel between the thumb zones without moving the hit boxes.
  if (w > h && $("#select").hidden && $("#buttons").offsetWidth) {
    const left = $("#stick").getBoundingClientRect().right;
    const right = $("#buttons").getBoundingClientRect().left;
    cam.userData.playWidth = Math.max(0.39, (right - left) / w);
    cam.setViewOffset(w, h, (w - right - left) / 2, 0, w, h);
  }
  cam.updateProjectionMatrix();
}
addEventListener("resize", resize);
function burst(x,y,c,force=.52,dir=0) {
  shake=prefs.motion?.103*force:0;
  for (let i = 0; i < (prefs.quality === 0 ? 7 : 14); i++) {
    let o = ball(stage, i % 2 ? c : "!#fffac1", x, y, 0.59, 0.034, 0.16, 0.034);
    let a = i * 2.4;
    o.rotation.z = -a;
    const speed=(3.5+i%4)*force;
    o.scale.x*=.55;
    sparks.push({o,dx:sin(a)*speed+dir*1.8,dy:cos(a)*speed,life:.145+.014*(i%4)});
  }
}
function draw(fs, t, dt, cheer) {
  presentation(fs);
  actors.forEach((a, i) => {
    pose(a, fs[i], fs[i].heldAt ?? t, fs[1-i]);
    if (fs[i].heldAt == null) trace(a, fs[i], t);
  });
  officiate(fs, t, dt, cheer);
  if (train) train.position.x = ((t * 4 + 16) % 56) - 28;
  kites.forEach((q, i) => {
    q.position.set(
      i * 3 - 8 + sin(t + i),
      3.5 + (i % 3) + 0.4 * cos(t + i),
      -9,
    );
    q.rotation.z = 0.4 * sin(t + i);
  });
  sparks = sparks.filter((s) => {
    s.life -= dt;
    const drag=Math.exp(-dt*8);
    s.dx*=drag;s.dy=s.dy*drag-6*dt;
    s.o.position.x += s.dx * dt;
    s.o.position.y += s.dy * dt;
    s.o.scale.y = Math.max(0, s.life * 0.76);
    if (s.life <= 0) stage.remove(s.o);
    return s.life > 0;
  });
  let dist = Math.abs(fs[0].x - fs[1].x),
    mid = (fs[0].x + fs[1].x) / 2;
  let z = Math.max(
    6.9 + dist * 0.21,
    (dist / 2 + 0.82) / (0.35 * cam.aspect * cam.userData.playWidth),
    (dist / 2 + (innerHeight >= innerWidth ? 1.08 : 1.55)) /
      (0.35 * cam.aspect),
    (Math.max(...fs.map((f) => f.y)) + 1.7) * 3.65,
  );
  let cinematic = fs.some((f) => f.act?.type === "super");
  let target = cinematic
    ? -0.52
    : fs.some((f) => f.act?.skill !== undefined)
      ? -0.28
      : cheer
        ? 0.36
        : 0;
  ref.zoom = T.MathUtils.damp(ref.zoom || 0, target, 7, dt);
  if (prefs.motion) {
    z += ref.zoom;
    // Ease from establishing shot to fighting distance before controls unlock.
    if (phase === "intro" && !training)
      z += 1.45 * T.MathUtils.smoothstep(delay, 0.12, 1.62);
  }
  shake *= Math.exp(-dt * 21);
  ref.mid = T.MathUtils.damp(ref.mid ?? mid, mid, 12, dt);
  ref.camZ = T.MathUtils.damp(ref.camZ ?? z, z, 14, dt);
  const focus = prefs.motion ? ref.mid : mid;
  cam.position.set(
    focus + shake * sin(t * 166),
    2.26 + shake,
    Math.max(z - 0.35, ref.camZ)-shake*1.35,
  );
  cam.lookAt(focus, 1.62, 0);
  const caster = powerAction(fs);
  if (caster && prefs.motion) {
    const u = caster.act.time / caster.act.duration;
    const track = sin(pi * clamp(u));
    const closeup = sin(pi * clamp(u / caster.act.frame)) ** 2;
    const focusX = T.MathUtils.lerp(
      focus,
      caster.x + 0.37 * caster.dir,
      closeup * 0.91,
    );
    cam.position.z = T.MathUtils.lerp(
      cam.position.z,
      Math.max(4.42, 2.55 / cam.aspect),
      closeup * 0.83,
    );
    cam.position.x += caster.dir * 0.42 * track;
    cam.position.y -= 0.36 * track;
    cam.position.z -= 0.35 * track;
    cam.position.x += focusX - focus;
    if(caster.skin===2){
      const slot=voiceSlot(caster), side=caster.dir;
      const sweep=sin(pi*2*clamp(u/caster.act.frame))*closeup;
      cam.position.x+=side*([-.75,.94,1.23,-1.36][slot]*closeup+.73*sweep);
      cam.position.y+=[-.7,-.3,-.91,.69][slot]*closeup;
      cam.position.z-=.34*closeup;
      cam.lookAt(focusX-side*.19*closeup,1.53+[.16,.41,.44,.4][slot]*closeup,0);
    }else cam.lookAt(focusX, 1.53 + 0.43 * closeup, 0);
  }
  if (caster && prefs.motion) {
    const u = caster.act.time / caster.act.duration,
      anticipation = sin(pi * clamp(u / caster.act.frame)) ** 2;
    const impact = Math.exp(-(((u - caster.act.frame) / 0.054) ** 2));
    cam.rotateZ(caster.dir * (0.05 * anticipation - 0.022 * impact));
    // Arc around the wind-up. Pull out for contact, then settle on recovery.
    const slot=voiceSlot(caster);
    const orbit=sin(pi*2*clamp(u/caster.act.frame))*anticipation;
    cam.translateX(caster.dir*orbit*[.31,-.42,.47,-.52][slot]);
    cam.rotateY(caster.dir*orbit*[.075,-.1,.116,-.13][slot]);
    cam.translateZ(.68*anticipation+.30*impact);
    cam.translateY(.135*anticipation);
  }
  if (ref.close) {
    const p = ref.close;
    cam.position.lerp(v(ref.p.position.x, 2.05, prefs.motion ? 5.72 : 6.8), p);
    cam.lookAt(T.MathUtils.lerp(focus, ref.p.position.x, p), 1.62, 2 * p);
  }
  if(cheer && royalWin()){
    const e=finalTime(), hero=fs[won], move=T.MathUtils.smoothstep(e,1.76,2.68);
    const rise=T.MathUtils.smoothstep(e,3.15,4.38);
    const arc=prefs.motion?hero.dir*.76*sin((e-3.85)*1.06):0;
    const centre=hero.x;
    const distance=Math.max(3.76+rise*.92,2.22/cam.aspect);
    cam.position.lerp(v(centre+arc,2.16-.82*rise,distance),move);
    cam.lookAt(T.MathUtils.lerp(T.MathUtils.lerp(focus,ref.p.position.x,ref.close),centre,move),
      1.62+.62*move-.24*rise,2*ref.close*(1-move));
    if(prefs.motion && e>=3.2 && !actors[won].celebrated){
      actors[won].celebrated=true;
      for(const s of [-1,1])burst(centre+s*.63,2.68,"!#ffbc28");
    }
  }else for(const actor of actors)actor.celebrated=false;
  cityFrame();
  renderer.render(scene, cam);
}

// Translucent world-space effects follow the fighter and camera. The two
// textures are reused for the whole match. Animation uses replicated hit time.
const artPlane = new T.PlaneGeometry(6.5, 4.4);
function makeArtPlane(root) {
  const canvas = document.createElement("canvas");
  canvas.width = 650;
  canvas.height = 440;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const mesh = new T.Mesh(
    artPlane,
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
    }),
  );
  mesh.position.set(1.25, 1.7, 0.18);
  mesh.visible = false;
  mesh.renderOrder = 12;
  root.add(mesh);
  return mesh;
}
function drawArt(rig, f, u) {
  const a = f.act,
    skill = a?.skill !== undefined;
  const finisher = a?.last && a.pair !== undefined;
  rig.visible = !!(skill || finisher || a?.type === "super");
  if (!rig.visible) return;
  const texture = rig.material.map,
    c = texture.image.getContext("2d");
  const q = u / a.frame,
    release = clamp((u - a.frame) / (1 - a.frame)),
    charge = T.MathUtils.smoothstep(q, 0.08, 1),
    fade = 1 - T.MathUtils.smoothstep(release, 0.09, 0.87);
  const kind = 2 * f.id + (a.skill || 0),
    color = f.skin===2 && !finisher ? (a.skill===0?"#56dcff":"#ff9c23") :
      outfit(f.skin)?.[3] ??
      ["#ff4214", "#ff831a", "#00ffa8", "#0cfde4", "#309aff", "#5565ff"][kind];
  const light = [
    "#ffeb71",
    "#fff6bc",
    "#afffed",
    "#82f8ff",
    "#95edff",
    "#c2efff",
  ][kind];
  const x = Number.isFinite(a.contact)
    ? clamp(100 * a.contact, 85, 350)
    : finisher
      ? 150
      : skill
        ? [346, 134, 113, 172, 270, 151][kind]
        : [274, 122, 145][f.id];
  const y =
    a.code === "l"
      ? 35
      : a.code === "u"
        ? 222
        : a.code === "h"
          ? 202
          : a.code === "k"
            ? 138
            : !skill && !finisher && f.id === 2
              ? 52
              : 162;
  const detail = prefs.quality === 0 || !prefs.motion ? 1 : 2;
  c.clearRect(0, 0, 650, 440);
  c.save();
  c.translate(200, 390);
  c.scale(1, -1);
  c.globalAlpha = fade * (finisher ? 0.75 : 1);
  c.lineJoin = "round";
  c.lineCap = "round";
  function ray(points, w, col) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.stroke();
  }
  function energy(points, w) {
    if (detail > 1) ray(points, w * 4, color + "44");
    ray(points, w * 1.85, color);
    ray(points, w, light);
    ray(points, w * 0.34, "#fff");
  }
  function glow(px, py, r) {
    if (r <= 0) return;
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.13, light);
    g.addColorStop(0.39, color + "b0");
    g.addColorStop(1, color + "00");
    c.fillStyle = g;
    c.fillRect(px - r, py - r, r * 2, r * 2);
  }
  function ring(px, py, rx, ry, angle, w, col, start = 0, len = pi * 2) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.ellipse(px, py, rx, ry, angle, start, start + len);
    c.stroke();
  }
  if (!finisher && prefs.motion) {
    const spin = clamp(q),
      pulse = sin(pi * spin);
    c.save();
    c.globalAlpha = 0.8 * pulse;
    for (let n = 0; n < 12 * detail; n++) {
      const angle = n * 2.4 + spin * 3.6;
      const r = 34 + (1 - spin) * (70 + (n % 6) * 11);
      const dx = r * cos(angle),
        dy = r * sin(angle);
      ray(
        [
          [46 + dx, 148 + dy],
          [46 + dx * 1.18, 148 + dy * 1.18],
        ],
        2 + (n % 3),
        n % 2 ? light : color,
      );
    }
    ring(8, 8, 42 + spin * 75, 10 + spin * 9, 0, 4, light, spin * 6, 4.8);
    c.restore();
  }
  if (!finisher && f.skin >= 3) {
    const slot = voiceSlot(f),
      n = slot + 1,
      fire = T.MathUtils.smoothstep(q, 0.68, 1),
      rise = sin(pi * clamp(q)),
      spin = clamp(q) * pi + release * 2;
    const px = 97 + (x - 97) * fire,
      py = skill ? y : 152 + 23 * fire;
    c.save();
    c.globalAlpha = fade * T.MathUtils.smoothstep(q, 0, 0.32);
    switch (f.skin) {
      case 11: {
        const cy=[38,70+152*fire,162,162][slot];
        glow(px,cy,34+36*fire);
        if(slot===0) {
          for(let j=0;j<3;j++) ring(px,cy+j*9,74+j*14,14,0,5-j,j===1?"#ffd258":color,spin+j,4.7);
        } else if(slot===1) {
          for(let j=-1;j<=1;j++) energy(Array.from({length:18},(_,k)=>[px+j*22+18*sin(spin*4+k*.38),cy-k*8]),3);
        } else {
          for(let j=0;j<(slot===2?1:6);j++){
            const angle=j*pi/3+spin*2, r=slot===2?0:74*(1-fire)+release*94;
            const sx=px+cos(angle)*r,sy=cy+sin(angle)*r;
            energy([[sx-100,sy-38*sin(angle)],[sx-55,sy+16],[sx-44,sy-7],[sx,sy]],3);
            ray(Array.from({length:11},(_,k)=>{const d=(k%2?9:24)*(slot===2?1.6:1);return [sx+d*cos(angle+k*pi/5),sy+d*sin(angle+k*pi/5)]}),4,"#ffcf43");
          }
        }
        break;
      }
      case 3: {
        // Bowstring and a volley that converges at contact.
        const pull = 47 * rise;
        const ox = 112;
        ring(ox - 39, 183, 53, 81, 0, 5, color, -1.37, 2.74);
        ray(
          [
            [ox - 28, 104],
            [ox - 32 - pull, 183],
            [ox - 28, 262],
          ],
          2,
          light,
        );
        for (let k = 0; k < (slot === 3 ? 3 : 1); k++) {
          let dy = [0, -28, 28][k] * (1 - fire),
            end = 133 + (Math.max(x, 147) - 133) * fire;
          energy(
            [
              [ox - 32 - pull + fire * 52, 183 + dy],
              [end, 183 + dy],
            ],
            3,
          );
          ray(
            [
              [end - 14, 192 + dy],
              [end, 183 + dy],
              [end - 14, 174 + dy],
            ],
            4,
            light,
          );
        }
        break;
      }
      case 4: // Expanding sound fronts
        for (let j = 0; j < 3 + n; j++) {
          let r = ((spin * 0.6 + j / (3 + n)) % 1) * (0.41 + 0.59 * charge);
          ring(
            65 + 150 * r,
            py,
            9 + 31 * r,
            20 + 82 * r,
            -0.12,
            5 - 3 * r,
            j % 2 ? light : color,
            -1.41,
            2.82,
          );
        }
        break;
      case 5: // Fractured ground
        for (let j = -3; j <= 3; j++) {
          const at = px + j * 39,
            h = (25 + 72 * fire) * (1 - 0.15 * Math.abs(j));
          ray(
            [
              [at - 18, 6],
              [at + 7, h],
              [at + 12, 7],
            ],
            5,
            j % 2 ? color : light,
          );
          ray(
            [
              [at, 6],
              [at + 22, -8],
              [at + 35, -3],
              [at + 55, -22],
            ],
            3,
            color,
          );
        }
        break;
      case 6: // Spinning fire blades
        for (let k = 0; k < n + 2; k++) {
          const th = spin * 2 + (k * 2 * pi) / (n + 2),
            r = 44 + 42 * charge;
          ring(px, py, r, r, 0, 7, color, th, 0.81);
          ray(
            [
              [px + r * cos(th), py + r * sin(th)],
              [px + 1.39 * r * cos(th + 0.36), py + 1.39 * r * sin(th + 0.36)],
            ],
            4,
            light,
          );
        }
        break;
      case 7: // Power core
        glow(90, py, 42 + 46 * charge);
        for (let k = 0; k < 3; k++)
          ring(
            90,
            py,
            32 + k * 9,
            32 + k * 9,
            0,
            4,
            light,
            spin * 2 + k * 2,
            4,
          );
        if (fire > 0)
          energy(
            [
              [90, py],
              [px, py],
            ],
            (5 + n) * fire,
          );
        break;
      case 8: // Eclipse and orbiting shards
        c.fillStyle = "#09191d99";
        c.beginPath();
        c.arc(px, py, 39 * charge, 0, 2 * pi);
        c.fill();
        for (let j = 0; j < n + 1; j++)
          ring(
            px,
            py,
            44 * charge + 19,
            40 * charge + 4,
            spin + (j * pi) / (n + 1),
            3,
            j % 2 ? color : light,
          );
        glow(px + 42 * cos(spin), py + 42 * sin(spin), 25);
        break;
      case 9: // Bass waveform
        for (let k = 0; k < 18; k++) {
          const h =
            7 + Math.abs(sin(k * 0.75 + spin * 4)) * charge * (30 + n * 9);
          ray(
            [
              [58 + k * 9, py - h],
              [58 + k * 9, py + h],
            ],
            5,
            k % 3 ? color : light,
          );
        }
        break;
      case 10: // Updraft
        for (let j = 0; j < 4 + n; j++) {
          let h = (j * 35 + spin * 63) % 234;
          ring(
            px - 12,
            33 + h,
            28 + h * 0.22,
            8 + h * 0.046,
            0.19,
            4,
            j % 2 ? light : color,
            spin + j,
            4.35,
          );
        }
        break;
    }
    c.restore();
  }
  if (skill && f.skin < 3) {
    const mx = 45 + charge * 65,
      my = kind === 4 ? 28 : kind === 1 ? 100 + charge * 110 : y;
    glow(mx, my, charge * 68);
    if (kind === 0) {
      const end = 105 + (x - 105) * T.MathUtils.smoothstep(q, 0.56, 1.02);
      for (let i = 0; i < 4; i++) {
        const r = (23 + 12 * sin(q * 5 + i) + release * 60) * charge;
        ring(
          mx + ((end - mx) * i) / 4,
          y,
          0.35 * r,
          r,
          -0.09,
          4,
          i % 2 ? light : color,
        );
      }
      energy(
        [
          [mx, y],
          [end, y],
        ],
        12 * charge + 0.1,
      );
      glow(end, y, 56 * charge);
      for (let d of [-1, 1])
        ray(
          [
            [mx, y + d * 22],
            [end, y],
          ],
          2,
          light,
        );
    } else if (kind === 1 || kind === 3) {
      const tilt = kind === 1 ? -0.96 : -0.28;
      for (let j = 0; j < 5; j++) {
        const r = 82 + 9 * j + release * 36;
        const start = -2.1 + charge * 1.09 + release * 1.9 + j * 0.09;
        ring(
          61,
          147,
          r,
          r * 0.78,
          tilt + 0.72,
          14 - j * 2,
          j === 2 ? "#fff" : j % 2 ? light : color,
          start,
          charge * 2.36,
        );
      }
    }
    if (kind === 2 || kind === 3) {
      for (let j = 0; j < 2 * detail; j++) {
        const pts = [];
        for (let i = 0; i <= 19; i++) {
          let t = i / 19;
          pts.push([
            x - (kind === 2 ? 307 : 182) * (1 - t) * charge,
            y +
              (1 - t) *
                ((j - 1.5) * 42 +
                  24 * sin(i * 3.7 + j + Math.floor(u * 28)) +
                  17 * cos(i * 14 + j * 7)),
          ]);
        }
        energy(pts, 2.5);
      }
    }
    if (kind === 4) {
      for (let i = 0; i < 10; i++) {
        const p = clamp((q - 0.25 - i * 0.066) * 3.6);
        const height =
          (50 + 64 * Math.abs(sin(i * 11))) * sin(p * pi * 0.56) * fade;
        let base = 54 + 27 * i;
        const tip = [base + height * 0.32, height + 4];
        c.fillStyle = i % 2 ? color : "#2040bb";
        c.beginPath();
        c.moveTo(base - 17, 6);
        c.lineTo(...tip);
        c.lineTo(base + 16, 6);
        c.fill();
        ray([[base - 15, 6], tip, [base + 4, 25 * p]], 4, light);
      }
      energy(
        [
          [43, 8],
          [50 + 265 * charge, 9],
        ],
        5,
      );
    }
    if (kind === 5) {
      for (let j = 0; j < 3; j++) {
        let r = (40 + 16 * j + release * 60) * charge;
        ring(
          mx + 35 * charge,
          y,
          r,
          r,
          0.5,
          7 - j * 2,
          j === 1 ? light : color,
          u * 7 + j,
          pi * 1.6,
        );
      }
      for (let j = 0; j < 8; j++) {
        let t = (j * pi) / 4 + u * 2;
        ray(
          [
            [mx + cos(t) * 35, y + sin(t) * 35],
            [mx + cos(t) * 79, y + sin(t) * 79],
          ],
          4,
          light,
        );
      }
    }
  }
  if(f.skin===2 && !finisher){
    const slot=voiceSlot(f), fire=T.MathUtils.smoothstep(q,.69,1);
    const cx=85+(x-85)*fire,cy=slot===0?29:slot===1?154:112;
    c.save();
    c.globalAlpha=fade*T.MathUtils.smoothstep(q,.12,.56);
    if(slot===0){
      // Crystal ridge travels from the boot to the contact point.
      for(let i=0;i<10;i++){
        const k=i/9,b=40+k*(cx-40),h=(18+56*k)*charge*(1-release);
        ray([[b-9,8],[b+h*.38,9+h],[b+9,8]],4,i%2?light:"#6ffaff");
        ray([[b,9],[b+h*.38,9+h]],2,"white");
      }
    }else if(slot===1){
      for(let i=0;i<4;i++){
        const r=14+12*i+release*70;
        ring(cx-i*13,cy,r*.48,r,-.22,4,i%2?"#ffe29d":color,u*9+i,4.9);
      }
      glow(cx,cy,64*charge);
    }else{
      // Rotating palace rosette with a central jewel.
      c.translate(cx,cy);
      const radius=30+charge*45+release*82;
      for(let i=0;i<12;i++){
        const t=i*pi/6+u*(f.hot?-4:2);
        ring(cos(t)*radius,sin(t)*radius,radius*.42,radius*.13,t,2,i%2?"#ffd168":"#fff6c7");
      }
      ring(0,0,radius*.75,radius*.75,0,3,"#ffb53a");
      const gem=radius*.38;
      c.rotate(u*(f.hot?-4:2));
      ray([[0,gem],[gem*.67,0],[0,-gem],[-gem*.67,0],[0,gem]],4,"#ffe492");
      glow(0,0,gem*.82);
    }
    c.restore();
  }
  if(!finisher && prefs.motion){
    const flare=T.MathUtils.smoothstep(q,.7,1)*(1-T.MathUtils.smoothstep(release,0,.36));
    c.save();
    c.globalAlpha=flare*.77;
    const arcY=skill?y:162;
    for(let i=0;i<(skill?2:4);i++){
      const radius=45+18*i+release*215;
      ring(x,arcY,radius,radius*.72,(i%2?1:-1)*.65,4-i,i%2?light:color,3*u+i*1.8,2.2);
    }
    c.restore();
  }
  if (a.contact !== undefined) {
    const power = finisher ? 0.58 : skill ? 1 : 1.28;
    const size = power * (0.12 + 0.88 * T.MathUtils.smoothstep(q, 0.85, 1.1));
    glow(x, y, 91 * size);
    ring(x, y, 18 + release * 130, 18 + release * 125, 0.3, 3, light);
    for (let i = 0; i < detail * 10; i++) {
      const theta = i * 2.4,
        r = (35 + release * 143) * size,
        end = r + (29 + 52 * Math.abs(sin(i * 8))) * size;
      ray(
        [
          [x + r * cos(theta), y + r * sin(theta)],
          [x + end * cos(theta), y + end * sin(theta)],
        ],
        i % 3 ? 2 : 5,
        i % 2 ? light : color,
      );
    }
  }
  c.restore();
  if (a.type === "super" && fade > 0 && charge > 0) {
    c.save();
    c.translate(x, y);
    c.globalCompositeOperation = "lighter";
    const n = 5 + f.skin + (f.hot ? 4 : 0),
      radius = 32 + charge * 37 + release * 155;
    c.rotate((f.skin % 2 ? -1 : 1) * u * (f.hot ? 11 : 5));
    c.globalAlpha = charge * fade * 0.86;
    for (let i = 0; i < n; i++) {
      c.rotate((2 * Math.PI) / n);
      c.strokeStyle = i % 2 ? color : light;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, radius, 0, 4 / n);
      c.stroke();
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(radius + 4, -4);
      c.lineTo(radius + 10 + charge * 18 + release * 65, 0);
      c.lineTo(radius + 4, 4);
      c.fill();
    }
    c.restore();
  }
  texture.needsUpdate = true;
}
// Atlas columns 4 and 8 provide the referee's calm and cheering expressions.
// The muzzle projects forward while both ears fold back independently.
const dogMaterial = portraitMat.clone();

dogMaterial.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <map_fragment>",
    `
 #include <map_fragment>
 vec3 fur=texture2D(map,vMapUv).rgb;
 if(fur.g>.30 && fur.r>.44 && fur.b<.094 && fur.g>fur.r*.39 && abs(vMapUv.x-.875)>.041)discard;
 `,
  );
};
function refereeFace(h) {
  const profiles = [
    [
      [20, 189, 262],
      [39, 135, 313],
      [72, 98, 346],
      [108, 69, 377],
      [150, 46, 397],
      [191, 59, 384],
      [220, 75, 368],
      [249, 94, 349],
      [266, 111, 335],
      [283, 133, 315],
      [318, 149, 300],
      [346, 169, 277],
      [366, 196, 251],
    ],
    [
      [35, 193, 249],
      [56, 127, 316],
      [88, 87, 369],
      [128, 49, 389],
      [159, 28, 413],
      [205, 25, 416],
      [236, 43, 402],
      [254, 83, 368],
      [269, 111, 330],
      [292, 128, 318],
      [323, 143, 303],
      [351, 163, 283],
      [381, 188, 256],
    ],
  ];
  const faces = profiles.map((rows, hot) => {
    let points = [],
      tex = [],
      tint = [],
      index = [],
      n = 32;
    rows.forEach(([y, l, r], row) => {
      for (let i = 0; i <= n; i++) {
        let u = i / n,
          x = l + (r - l) * u,
          dx = (x - 222) / 210;
        let snout = Math.exp(-((dx * 2.5) ** 2 + ((y - 264) / 89) ** 2));
        const z =
          0.29 * Math.sqrt(4 * u * (1 - u)) + 0.19 * snout - 0.17 * dx * dx;
        points.push((x - 222) * 0.00245, (189 - y) * 0.00248, z);
        tex.push((3 + x / 443.5) / 4, 1 - (hot + y / 443.5) / 2);
        tint.push(1, 1, 1);
        const a = row * (n + 1) + i;
        if (i && row) index.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    geo.userData.batched = true;
    const mesh = new T.Mesh(geo, dogMaterial);
    h.add(mesh);
    return { mesh, points };
  });
  return (t, cheer, talk) => {
    faces[0].mesh.visible = !cheer;
    faces[1].mesh.visible = cheer;
    const { mesh, points } = faces[+cheer],
      pos = mesh.geometry.attributes.position;
    const blink = Math.max(0, 1 - Math.abs((t % 3.1) - 1.6) * 14);
    for (let j = 0; j < pos.count; j++) {
      const x = points[j * 3],
        y = points[j * 3 + 1];
      const ear = clamp((Math.abs(x) - 0.24) * 6);
      const jaw = clamp((-y - 0.14) * 5);
      const eyelid = clamp(1 - Math.abs(y - 0.088) * 12) * (1 - ear);
      pos.setY(
        j,
        y +
          ear * 0.04 * sin(t * 6 + x * 5) -
          jaw * (0.065 * talk + 0.008 * (1 + sin(16 * t))) -
          0.025 * blink * eyelid,
      );
    }
    pos.needsUpdate = true;
  };
}
// Continuous, tapered fabric follows the animated joint chain. Narrow rings
// either side of the bend soften the silhouette and preserve joint volume.
const knit = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.88,
  side: T.DoubleSide,
});
function garment(parent, base, accent, arm) {
  // Cross sections at the deltoid, biceps, elbow, forearm and wrist,
  // or the seat, quads, kneecap, calf and gathered ankle.
  const sections=arm?
    [[-.25,.026],[-.19,.077],[-.08,.104],[.06,.117],[.19,.116],[.34,.105],
    [.46,.099],[.61,.1],[.75,.086],[.815,.096],[.88,.082],[.94,.09],[1,.082],
    [1.085,.088],[1.19,.092],[1.32,.087],[1.48,.077],[1.62,.069],[1.79,.064],[1.91,.056]]:
    [[-.17,.086],[-.07,.147],[.046,.162],[.17,.166],[.31,.163],[.52,.145],
    [.68,.126],[.8,.11],[.86,.116],[.92,.107],[1,.107],[1.045,.099],[1.09,.108],
    [1.14,.101],[1.28,.116],[1.39,.115],[1.54,.102],[1.68,.088],[1.73,.096],
    [1.79,.085],[1.82,.092],[1.87,.086],[1.98,.074],[2,.063]];
  const count = 24,
    indices = [],
    colors = [],
    geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(
    new Float32Array(sections.length * count * 3),
    3,
  );
  pos.setUsage(T.DynamicDrawUsage);
  sections.forEach(([k, r], i) => {
    for (let j = 0; j < count; j++) {
      const color=new T.Color(base);
      const seam=(j===6||j===18);
      if(seam && arm && k>.15 && k<.74)color.lerp(new T.Color(accent),.24);
      color.multiplyScalar((seam?.7:1)*(1+.06*cos(j*pi/3))*(i===9||i===11||i===17?.73:1));
      colors.push(color.r, color.g, color.b);
      const a = i * count + j,
        b = i * count + ((j + 1) % count);
      if (i) indices.push(a - count, b - count, a, b - count, b, a);
    }
  });
  geo.setIndex(indices);
  geo.setAttribute("position", pos);
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.userData.batched = true;
  const mesh = new T.Mesh(geo, knit);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return (a, b, c) => {
    const ab = b.clone().sub(a),
      bc = c.clone().sub(b);
    const d0 = ab.clone().normalize(),
      d1 = bc.clone().normalize();
    const axis = v(0, 0, 1);
    if (Math.abs(d0.z) > 0.96) axis.set(1, 0, 0);
    axis.addScaledVector(d0, -axis.dot(d0)).normalize();
    const p = v(),
      t = v(),
      cross = v();
    sections.forEach(([k, r], i) => {
      const fold=(k>.76&&k<1.15)||(!arm&&k>1.65);
      if (k <= 1) p.copy(a).addScaledVector(ab, k);
      else p.copy(b).addScaledVector(bc, k - 1);
      const bend = Math.max(0, 1 - Math.abs(1 - k) / 0.39);
      p.addScaledVector(bc, 0.085 * bend * bend).addScaledVector(
        ab,
        -0.085 * bend * bend,
      );
      t.copy(d0)
        .lerp(d1, T.MathUtils.smoothstep(k, 0.61, 1.39))
        .normalize();
      axis.addScaledVector(t, -t.dot(axis)).normalize();
      cross.crossVectors(t, axis);
      for (let j = 0; j < count; j++) {
        const angle = (j * 2 * pi) / count;
        const cloth=r*(1+.022*cos(5*angle+3*k)+(fold?.049*sin(3*angle+i*2):0));
        const x=cos(angle)*cloth*(arm?1:1.075), y=sin(angle)*cloth;
        const crease=fold?.018*sin(angle+i*.59):0;
        pos.setXYZ(
          i * count + j,
          p.x + crease*t.x + x * axis.x + y * cross.x,
          p.y + crease*t.y + x * axis.y + y * cross.y,
          p.z + crease*t.z + x * axis.z + y * cross.z,
        );
      }
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
