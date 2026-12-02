// Il mondo di Cava: gradoni della cava a cielo aperto, parete con galleria,
// sala sotterranea a pilastri con le sculture. Tutto generato dal codice.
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
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  const h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return l(
    l(l(h(0,0,0), h(1,0,0), fx), l(h(0,1,0), h(1,1,0), fx), fy),
    l(l(h(0,0,1), h(1,0,1), fx), l(h(0,1,1), h(1,1,1), fx), fy), fz);
}
const fbm3 = (x, y, z) => noise3(x, y, z) * 0.6 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.12;

// ---------- costruzione ----------
export function buildWorld(scene, { mobile }) {
  const R = rng(1621);
  const world = new THREE.Group();
  scene.add(world);

  const stone = marble({ base: 0xe2dfd9, vein: 0x4c4a46, scale: 0.03, roughness: 0.72, envMapIntensity: 0.9 });
  const blocks = []; // { pos, size, rotY, tint }
  const add = (x, y, z, w, h, d, rotY = 0) => blocks.push({ x, y, z, w, h, d, rotY, tint: 0.9 + R() * 0.12 });

  // 1) Gradoni ai due lati del canalone (asse -Z)
  const STEP_H = 9, STEP_IN = 6, INNER = 12, STEPS = mobile ? 7 : 8;
  for (const side of [-1, 1]) {
    for (let i = 0; i < STEPS; i++) {
      let z = 70;
      while (z > -140) {
        const L = Math.min(7 + R() * 11, z + 140);
        const h = STEP_H - R() * 1.6;
        const inset = (R() - 0.5) * 1.4;
        const depth = 34;
        const cx = side * (INNER + i * STEP_IN + inset + depth / 2);
        if (R() < 0.45) {
          const h1 = h * (0.35 + R() * 0.3), in2 = side * (0.6 + R() * 1.6);
          add(cx, i * STEP_H + h1 / 2, z - L / 2, depth, h1, L - 0.18, (R() - 0.5) * 0.012);
          add(cx + in2, i * STEP_H + h1 + (h - h1) / 2, z - L / 2, depth, h - h1 - 0.15, L - 0.18, (R() - 0.5) * 0.012);
        } else add(cx, i * STEP_H + h / 2, z - L / 2, depth, h, L - 0.18, (R() - 0.5) * 0.012);
        z -= L;
      }
    }
  }

  // 2) Parete di fondo con la bocca della galleria (10 x 18 m): blocchi sfalsati, altezze diverse
  const FACE_Z = -140, FACE_D = 30;
  let y = 0;
  while (y < 72) {
    const h = 6 + R() * 6;
    const spans = y < 18 ? [[-100, -5], [5, 100]] : [[-100, 100]];
    for (const [a, b] of spans) {
      let x = a;
      while (x < b) {
        const w = Math.min(5 + R() * 13, b - x);
        const jitter = R() * 3.5;
        add(x + w / 2, y + h / 2, FACE_Z - FACE_D / 2 - jitter / 2, w - 0.2, h - 0.2, FACE_D - jitter, 0);
        x += w;
      }
    }
    y += h;
  }
  if (y < 18) y = 18;

  // 3) Blocchi sciolti sul fondo della cava
  for (let n = 0; n < (mobile ? 22 : 38); n++) {
    const side = R() < 0.5 ? -1 : 1;
    const w = 2 + R() * 4.5, h = 1.6 + R() * 3.4, d = 2 + R() * 5;
    const x = side * (4.5 + R() * 6.5);
    const z = 50 - R() * 185;
    add(x, h / 2, z, w, h, d, (R() - 0.5) * 0.9);
    if (R() < 0.3) { const h2 = 1.2 + R() * 2; add(x + (R() - 0.5), h + h2 / 2, z + (R() - 0.5), w * 0.7, h2, d * 0.7, (R() - 0.5) * 0.9); }
  }

  // 4) Sala sotterranea: pareti, soffitto, pilastri
  const HALL = { z0: -170, z1: -278, x: 64, h: 32 };
  add(0, HALL.h + 6, (HALL.z0 + HALL.z1) / 2, HALL.x * 2 + 20, 12, HALL.z0 - HALL.z1 + 4);     // soffitto
  add(-HALL.x - 5, HALL.h / 2, (HALL.z0 + HALL.z1) / 2, 10, HALL.h, HALL.z0 - HALL.z1);         // parete sx
  add(HALL.x + 5, HALL.h / 2, (HALL.z0 + HALL.z1) / 2, 10, HALL.h, HALL.z0 - HALL.z1);          // parete dx
  add(0, HALL.h / 2, HALL.z1 - 5, HALL.x * 2 + 20, HALL.h, 10);                                 // fondo
  for (const px of [-27, 27]) for (const pz of [-196, -238]) add(px, HALL.h / 2, pz, 15, HALL.h, 15);

  // Instanced mesh unica per tutti i blocchi
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.035);
  const inst = new THREE.InstancedMesh(geo, stone, blocks.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  blocks.forEach((b, i) => {
    q.setFromEuler(e.set(0, b.rotY, 0));
    m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, c.setScalar(b.tint));
  });
  inst.castShadow = true; inst.receiveShadow = true;
  world.add(inst);

  // Pavimento
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 700), marble({ base: 0xc9c6c0, vein: 0x5a5854, scale: 0.08, roughness: 0.85, veins: 0.5, envMapIntensity: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -150; floor.receiveShadow = true;
  world.add(floor);

  // Strisce di luce a terra nella galleria
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(4) });
  for (const sx of [-4.3, 4.3]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 26), stripMat);
    strip.position.set(sx, 0.03, -156);
    world.add(strip);
  }

  // ---------- sculture ----------
  const polished = marble({ base: 0xf0eee9, vein: 0x3e3c39, scale: 0.55, roughness: 0.22, envMapIntensity: 1.2, local: true });
  const rough = marble({ base: 0xd9d6d0, vein: 0x4c4a46, scale: 0.35, roughness: 0.9, envMapIntensity: 0.8, local: true });
  const plinthMat = marble({ base: 0x2a2928, vein: 0x8a8781, scale: 0.4, roughness: 0.5, veins: 0.6, local: true });

  const sculptures = new THREE.Group();
  world.add(sculptures);

  function blob(r, det, { amp = 0.25, freq = 1.4, seed = 0, sx = 1, sy = 1, sz = 1, twist = 0 } = {}) {
    let g = new THREE.IcosahedronGeometry(r, det);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const d = 1 + amp * (fbm3(v.x * freq + seed, v.y * freq + seed, v.z * freq - seed) - 0.5) * 2;
      v.multiplyScalar(r * d);
      v.x *= sx; v.y *= sy; v.z *= sz;
      if (twist) { const a = v.y * twist, cs = Math.cos(a), sn = Math.sin(a); const x = v.x * cs - v.z * sn; v.z = v.x * sn + v.z * cs; v.x = x; }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }
  function plinth(x, z, w, h) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 2, 0.04), plinthMat);
    m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true;
    sculptures.add(m);
    return h;
  }
  const DET = mobile ? 24 : 48;

  // Scultura 1 — figura torta, verticale
  const s1h = plinth(-15, -200, 3.4, 1.2);
  const s1 = new THREE.Mesh(blob(1.6, DET, { amp: 0.3, freq: 1.3, seed: 3, sx: 0.8, sy: 2.6, sz: 0.7, twist: 0.55 }), polished);
  s1.position.set(-15, s1h + 4.1, -200); s1.castShadow = true;
  sculptures.add(s1);

  // Scultura 2 — anello in piedi
  const s2h = plinth(16, -220, 4.2, 0.9);
  let tg = new THREE.TorusGeometry(3.4, 1.05, mobile ? 48 : 96, mobile ? 96 : 220);
  tg.deleteAttribute('normal'); tg.deleteAttribute('uv'); tg = mergeVertices(tg);
  { const p = tg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm3(v.x * 0.5 + 9, v.y * 0.5, v.z * 0.5); v.multiplyScalar(1 + (n - 0.5) * 0.12); p.setXYZ(i, v.x, v.y, v.z); }
    tg.computeVertexNormals(); }
  const s2 = new THREE.Mesh(tg, polished);
  s2.position.set(16, s2h + 4.6, -220); s2.rotation.y = -0.5; s2.castShadow = true;
  sculptures.add(s2);

  // Scultura 3 — il "non finito": blocco grezzo da cui emerge una forma levigata
  const C = { x: 0, z: -254 };
  let bg = new THREE.BoxGeometry(7, 5, 6, 28, 20, 24);
  bg.deleteAttribute('normal'); bg.deleteAttribute('uv'); bg = mergeVertices(bg);
  { const p = bg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = fbm3(v.x * 0.7, v.y * 0.7 + 3, v.z * 0.7) - 0.5;
      const top = THREE.MathUtils.smoothstep(v.y, 0.5, 2.5);
      v.x += n * 0.45; v.z += n * 0.45; v.y += n * 0.3 - top * (fbm3(v.x * 0.6, 1, v.z * 0.6) * 1.6);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    bg.computeVertexNormals(); }
  const block = new THREE.Mesh(bg, rough);
  block.position.set(C.x, 2.5, C.z); block.castShadow = block.receiveShadow = true;
  sculptures.add(block);
  const s3 = new THREE.Mesh(blob(2.4, DET, { amp: 0.34, freq: 1.1, seed: 11, sx: 1.15, sy: 1.5, sz: 0.95, twist: 0.25 }), polished);
  s3.position.set(C.x, 6.2, C.z); s3.rotation.y = 0.4; s3.castShadow = true;
  sculptures.add(s3);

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
  spot(-13, -200, -15, 3, 700, !mobile);
  spot(13, -220, 16, 3, 700, false);
  spot(2, -252, 0, 4, 650, !mobile);
  const tunnelLight = new THREE.PointLight(0xffffff, 60, 40, 1.4);
  tunnelLight.position.set(0, 12, -158);
  scene.add(tunnelLight);

  // ---------- percorso della camera ----------
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 98, 14),
    new THREE.Vector3(1, 62, -12),
    new THREE.Vector3(-4, 26, -48),
    new THREE.Vector3(3, 8, -86),
    new THREE.Vector3(0, 5, -118),
    new THREE.Vector3(0, 6.5, -136),
    new THREE.Vector3(0, 7, -158),
    new THREE.Vector3(0, 9, -180),
    new THREE.Vector3(-5, 7, -203),
    new THREE.Vector3(4, 7, -219),
    new THREE.Vector3(0, 8, -231),
  ], false, 'catmullrom', 0.4);
  const look = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 46, -120),
    new THREE.Vector3(0, 22, -115),
    new THREE.Vector3(0, 9, -125),
    new THREE.Vector3(0, 7, -140),
    new THREE.Vector3(0, 7, -150),
    new THREE.Vector3(0, 7, -170),
    new THREE.Vector3(0, 8, -195),
    new THREE.Vector3(-8, 6, -205),
    new THREE.Vector3(8, 6, -225),
    new THREE.Vector3(0, 5.5, -254),
    new THREE.Vector3(0, 5, -254),
  ], false, 'catmullrom', 0.4);

  const time = (t) => {
    s1.rotation.y = t * 0.05;
    s2.rotation.y = -0.5 + Math.sin(t * 0.1) * 0.15;
    s3.rotation.y = 0.4 + t * 0.04;
  };

  return { path, look, spots, tunnelLight, stripMat, time, FACE_Z, HALL };
}
