// Il mondo di Cava: lungo canalone a gradoni con gola e monoliti, parete con
// galleria profonda, grande sala sotterranea a pilastri con le sculture.
// Tutto generato dal codice.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { marble } from './marble.js';

// ---------- utilità ----------
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return l(l(l(h(0,0,0), h(1,0,0), fx), l(h(0,1,0), h(1,1,0), fx), fy),
           l(l(h(0,0,1), h(1,0,1), fx), l(h(0,1,1), h(1,1,1), fx), fy), fz);
}
const fbm3 = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.12;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const FACE_Z = -270;           // parete con la galleria
const FACE_D = 60;                    // lunghezza della galleria
const HALL = { z0: FACE_Z - FACE_D, z1: -475, x: 70, h: 34 };

export function buildWorld(scene, { mobile }) {
  const R = rng(1621);
  const world = new THREE.Group();
  scene.add(world);

  const stone = marble({ base: 0xe4e1db, vein: 0x4a4844, scale: 0.03, roughness: 0.72, envMapIntensity: 0.9 });
  const blocks = [];
  const add = (x, y, z, w, h, d, rotY = 0) => blocks.push({ x, y, z, w, h, d, rotY, tint: 0.86 + R() * 0.16 });

  // larghezza del canalone: si stringe in una gola a metà percorso
  const inner = (z) => 12 - 6 * sstep(-140, -165, z) * (1 - sstep(-200, -225, z));

  // 1) Gradoni ai due lati
  const STEP_H = 9, STEP_IN = 6, STEPS = mobile ? 7 : 8;
  for (const side of [-1, 1]) {
    for (let i = 0; i < STEPS; i++) {
      let z = 80;
      while (z > FACE_Z) {
        const L = Math.min(6 + R() * 12, z - FACE_Z);
        const zc = z - L / 2;
        const h = STEP_H - R() * 2;
        let inset = (R() - 0.5) * 3;
        if (i > 0 && R() < 0.1) inset += 5 + R() * 6;           // tacche profonde dove è stato tolto un blocco
        const depth = 34;
        const cx = side * (inner(zc) + i * STEP_IN + inset + depth / 2);
        const rot = (R() - 0.5) * 0.02;
        if (R() < 0.5) {
          const h1 = h * (0.3 + R() * 0.4), in2 = side * (0.5 + R() * 2.2);
          add(cx, i * STEP_H + h1 / 2, zc, depth, h1, L - 0.2, rot);
          add(cx + in2, i * STEP_H + h1 + (h - h1) / 2, zc, depth, h - h1 - 0.15, L - 0.2, rot);
        } else add(cx, i * STEP_H + h / 2, zc, depth, h, L - 0.2, rot);
        z -= L;
      }
    }
  }

  // 2) Monoliti lasciati in piedi: la camera ci passa in mezzo
  add(-8.2, 21, -122, 5, 42, 5.5, 0.04);
  add(8.6, 17, -128, 4.6, 34, 5, -0.05);

  // 3) Parete di fondo con la bocca della galleria (10 m di larghezza, ~18 di altezza)
  let y = 0;
  while (y < 76) {
    const h = 5 + R() * 7;
    const spans = y < 18 ? [[-110, -5], [5, 110]] : [[-110, 110]];
    for (const [a, b] of spans) {
      let x = a;
      while (x < b) {
        const w = Math.min(4 + R() * 14, b - x);
        const jitter = R() * 4;
        add(x + w / 2, y + h / 2, FACE_Z - FACE_D / 2 - jitter / 2, w - 0.2, h - 0.2, FACE_D - jitter, 0);
        x += w;
      }
    }
    y += h;
  }

  // 4) Blocchi sciolti sul fondo della cava
  for (let n = 0; n < (mobile ? 40 : 70); n++) {
    const z = 60 - R() * 320;
    const side = R() < 0.5 ? -1 : 1;
    const lim = inner(z) - 1;
    if (lim < 5) continue;
    const w = 1.8 + R() * 4, h = 1.4 + R() * 3.4, d = 2 + R() * 5;
    const x = side * (4.5 + R() * (lim - 4.5));
    add(x, h / 2, z, w, h, d, (R() - 0.5) * 0.9);
    if (R() < 0.35) { const h2 = 1.1 + R() * 2; add(x + (R() - 0.5), h + h2 / 2, z + (R() - 0.5), w * 0.7, h2, d * 0.7, (R() - 0.5) * 0.9); }
  }

  // 5) Sala sotterranea
  const midZ = (HALL.z0 + HALL.z1) / 2, lenZ = HALL.z0 - HALL.z1;
  add(0, HALL.h + 6, midZ, HALL.x * 2 + 20, 12, lenZ + 4);
  add(-HALL.x - 5, HALL.h / 2, midZ, 10, HALL.h, lenZ);
  add(HALL.x + 5, HALL.h / 2, midZ, 10, HALL.h, lenZ);
  add(0, HALL.h / 2, HALL.z1 - 5, HALL.x * 2 + 20, HALL.h, 10);
  for (const px of [-31, 31]) for (const pz of [-362, -408, -452]) add(px, HALL.h / 2, pz, 15, HALL.h, 15);
  // blocchi a riposo lungo le pareti
  for (const side of [-1, 1]) {
    let z = HALL.z0 - 6;
    while (z > HALL.z1 + 8) {
      const L = 4 + R() * 4, h = 3 + R() * 2.5;
      const x = side * (HALL.x - 8 - R() * 3);
      add(x, h / 2, z - L / 2, 6 + R() * 3, h, L - 0.4, (R() - 0.5) * 0.1);
      if (R() < 0.55) { const h2 = 2.5 + R() * 2; add(x + (R() - 0.5), h + h2 / 2, z - L / 2, 5 + R() * 2, h2, L - 1, (R() - 0.5) * 0.15); }
      z -= L + 1 + R() * 3;
    }
  }

  // Instanced mesh unica per tutti i blocchi
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.035);
  const inst = new THREE.InstancedMesh(geo, stone, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), v3 = new THREE.Vector3(), s3v = new THREE.Vector3();
  blocks.forEach((b, i) => {
    q.setFromEuler(e.set(0, b.rotY, 0));
    m4.compose(v3.set(b.x, b.y, b.z), q, s3v.set(b.w, b.h, b.d));
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, c.setScalar(b.tint));
  });
  inst.castShadow = true; inst.receiveShadow = true;
  world.add(inst);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 900),
    marble({ base: 0xc6c3bd, vein: 0x5a5854, scale: 0.08, roughness: 0.85, veins: 0.5, envMapIntensity: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -200; floor.receiveShadow = true;
  world.add(floor);

  // Luci della galleria: strisce a terra e costole luminose sulle pareti, una ogni 8 m
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(4), fog: true });
  for (const sx of [-4.3, 4.3]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, FACE_D - 6), stripMat);
    strip.position.set(sx, 0.03, FACE_Z - FACE_D / 2);
    world.add(strip);
  }
  const ribGeo = new THREE.BoxGeometry(0.08, 9, 0.12);
  const ribs = new THREE.InstancedMesh(ribGeo, stripMat, 2 * Math.floor((FACE_D - 8) / 8));
  let ri = 0;
  for (let z = FACE_Z - 6; z > FACE_Z - FACE_D + 2; z -= 8) for (const sx of [-4.85, 4.85]) {
    m4.makeTranslation(sx, 4.5, z); if (ri < ribs.count) ribs.setMatrixAt(ri++, m4);
  }
  ribs.count = ri;
  world.add(ribs);

  // ---------- sculture ----------
  const polished = marble({ base: 0xf2f0eb, vein: 0x3e3c39, scale: 0.55, roughness: 0.22, envMapIntensity: 1.2, local: true });
  const rough = marble({ base: 0xd9d6d0, vein: 0x4c4a46, scale: 0.35, roughness: 0.9, envMapIntensity: 0.8, local: true });
  const plinthMat = marble({ base: 0x2a2928, vein: 0x8a8781, scale: 0.4, roughness: 0.5, veins: 0.6, local: true });
  const sculptures = new THREE.Group();
  world.add(sculptures);
  const DET = mobile ? 24 : 48;

  function blob(r, det, { amp = 0.25, freq = 1.4, seed = 0, sx = 1, sy = 1, sz = 1, twist = 0 } = {}) {
    let g = new THREE.IcosahedronGeometry(r, det);
    g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const d = 1 + amp * (fbm3(v.x * freq + seed, v.y * freq + seed, v.z * freq - seed) - 0.5) * 2;
      v.multiplyScalar(r * d); v.x *= sx; v.y *= sy; v.z *= sz;
      if (twist) { const a = v.y * twist, cs = Math.cos(a), sn = Math.sin(a); const x = v.x * cs - v.z * sn; v.z = v.x * sn + v.z * cs; v.x = x; }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }
  function roughen(g, amt, topCarve = 0) {
    g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = fbm3(v.x * 0.7, v.y * 0.7 + 3, v.z * 0.7) - 0.5;
      v.x += n * amt; v.z += n * amt; v.y += n * amt * 0.6;
      if (topCarve) v.y -= THREE.MathUtils.smoothstep(v.y, 0.5, 2.5) * fbm3(v.x * 0.6, 1, v.z * 0.6) * topCarve;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }
  const put = (mesh, x, y, z, ry = 0) => { mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.castShadow = true; mesh.receiveShadow = true; sculptures.add(mesh); return mesh; };
  const plinth = (x, z, w, h) => { put(new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 2, 0.04), plinthMat), x, h / 2, z); return h; };

  // S1 — figura torta
  const S1 = { x: -16, z: -356 };
  const h1 = plinth(S1.x, S1.z, 3.4, 1.2);
  const s1 = put(new THREE.Mesh(blob(1.6, DET, { amp: 0.3, freq: 1.3, seed: 3, sx: 0.8, sy: 2.6, sz: 0.7, twist: 0.55 }), polished), S1.x, h1 + 4.1, S1.z);

  // S2 — anello in piedi
  const S2 = { x: 17, z: -381 };
  const h2 = plinth(S2.x, S2.z, 4.2, 0.9);
  let tg = new THREE.TorusGeometry(3.4, 1.05, mobile ? 48 : 96, mobile ? 96 : 220);
  tg.deleteAttribute('normal'); tg.deleteAttribute('uv'); tg = mergeVertices(tg);
  { const p = tg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + (fbm3(v.x * 0.5 + 9, v.y * 0.5, v.z * 0.5) - 0.5) * 0.12); p.setXYZ(i, v.x, v.y, v.z); }
    tg.computeVertexNormals(); }
  const s2 = put(new THREE.Mesh(tg, polished), S2.x, h2 + 4.6, S2.z, -0.5);

  // S3 — blocco spaccato: fuori grezzo, dentro levigato
  const S3 = { x: -15, z: -404 };
  const halfGeo = new THREE.BoxGeometry(2.4, 6.5, 4.6, 1, 1, 1);
  const leftHalf = new THREE.Mesh(halfGeo, [polished, rough, rough, rough, rough, rough]);
  const rightHalf = new THREE.Mesh(halfGeo, [rough, polished, rough, rough, rough, rough]);
  put(leftHalf, S3.x - 1.75, 3.25, S3.z, 0.12);
  put(rightHalf, S3.x + 1.75, 3.25, S3.z, -0.12);

  // S4 — totem di forme impilate
  const S4 = { x: 16, z: -426 };
  const h4 = plinth(S4.x, S4.z, 3, 0.8);
  const totem = new THREE.Group();
  [[1.5, 0, 1.6, 11], [1.15, 2.6, 1.3, 21], [0.85, 4.6, 1.4, 31]].forEach(([r, yy, sy, sd]) => {
    const m = new THREE.Mesh(blob(r, mobile ? 16 : 32, { amp: 0.22, freq: 1.6, seed: sd, sy }), polished);
    m.position.y = yy; m.castShadow = true; totem.add(m);
  });
  put(totem, S4.x, h4 + 1.7, S4.z);

  // S5 — il "non finito": blocco grezzo da cui emerge una forma levigata
  const C = { x: 0, z: -456 };
  const block = put(new THREE.Mesh(roughen(new THREE.BoxGeometry(7, 5, 6, 28, 20, 24), 0.45, 1.6), rough), C.x, 2.5, C.z);
  const s5 = put(new THREE.Mesh(blob(2.4, DET, { amp: 0.34, freq: 1.1, seed: 11, sx: 1.15, sy: 1.5, sz: 0.95, twist: 0.25 }), polished), C.x, 6.2, C.z, 0.4);

  // ---------- luci della sala ----------
  const spots = [];
  const spot = (x, z, tx, ty, intensity, shadow) => {
    const L = new THREE.SpotLight(0xffffff, intensity, 60, 0.34, 0.85, 1.6);
    L.position.set(x, HALL.h - 0.5, z);
    L.target.position.set(tx, ty, z);
    if (shadow) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0004; L.shadow.camera.near = 5; L.shadow.camera.far = 60; }
    scene.add(L, L.target);
    L.userData.base = intensity;
    spots.push(L);
  };
  spot(S1.x + 2, S1.z, S1.x, 3, 700, !mobile);
  spot(S2.x - 3, S2.z, S2.x, 3, 700, false);
  spot(S3.x + 2, S3.z, S3.x, 3, 650, false);
  spot(S4.x - 2, S4.z, S4.x, 3, 650, false);
  spot(C.x + 2, C.z, C.x, 4, 650, !mobile);
  const tunnelLight = new THREE.PointLight(0xffffff, 25, 50, 1.4);
  tunnelLight.position.set(0, 12, FACE_Z - FACE_D / 2);
  scene.add(tunnelLight);

  // ---------- percorso della camera: [posizione, punto guardato] ----------
  const keys = [
    [[0, 112, 48], [0, 50, -130]],
    [[1, 88, 16], [0, 36, -150]],
    [[-3, 62, -20], [0, 24, -170]],
    [[4, 40, -55], [0, 16, -180]],
    [[-2, 24, -90], [0, 12, -190]],
    [[0, 15, -124], [0, 9, -210]],
    [[3, 9, -160], [0, 7, -230]],
    [[-2, 6, -195], [0, 7, -260]],
    [[2, 5.5, -228], [0, 7, -275]],
    [[0, 6.5, -252], [0, 7, -290]],
    [[0, 7, -272], [0, 7, -310]],
    [[0, 7, -300], [0, 7, -340]],
    [[0, 8, -328], [-6, 7, -352]],
    [[0, 9, -342], [-14, 6, -358]],
    [[-4, 7.5, -362], [14, 6, -382]],
    [[5, 7.5, -385], [-13, 6, -404]],
    [[-3, 7, -405], [13, 6, -426]],
    [mobile ? [2, 7.5, -414] : [3, 7.5, -424], [mobile ? 0 : -3, 5.5, -456]],
    [mobile ? [0, 7, -424] : [1, 8, -436], [mobile ? 0 : -5, mobile ? 12 : 6, -456]],
  ];
  const curve = (i) => new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k[i])), false, 'catmullrom', 0.4);
  const path = curve(0), look = curve(1);

  const time = (t) => {
    s1.rotation.y = t * 0.05;
    s2.rotation.y = -0.5 + Math.sin(t * 0.1) * 0.15;
    totem.rotation.y = t * 0.04;
    s5.rotation.y = 0.4 + t * 0.04;
  };

  return { path, look, segments: keys.length - 1, spots, tunnelLight, time };
}
