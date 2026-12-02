// Il mondo di Cava: lungo canalone a gradoni con gola e monoliti, parete con
// galleria profonda, grande sala sotterranea a pilastri con le sculture.
// Tutto generato dal codice.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { marble } from './marble.js';
import { stone as stoneMat, tex } from './stone.js';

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

export async function buildWorld(scene, { mobile, manager }) {
  const R = rng(1621);
  const world = new THREE.Group();
  scene.add(world);

  const T = (n) => tex(`assets/tex/${n}.webp`, manager);
  const rockDiff = T('marble_rock_01_diff'), rockNor = T('marble_rock_01_nor_gl'), rockRough = T('marble_rock_01_rough');
  const cliffDiff = T('marble_cliff_05_diff'), cliffNor = T('marble_cliff_05_nor_gl');
  const stone = stoneMat({ diff: rockDiff, nor: rockNor, rough: rockRough, scale: 0.075, disp: 1.1, roughness: 0.9, bright: 1.75, lift: 0.42, envMapIntensity: 0.9 });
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
  const geo = mobile ? new THREE.BoxGeometry(1, 1, 1, 4, 3, 4) : new THREE.BoxGeometry(1, 1, 1, 8, 6, 8);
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
    stoneMat({ diff: cliffDiff, nor: cliffNor, rough: rockRough, scale: 0.06, roughness: 0.95, bright: 1.4, lift: 0.3, envMapIntensity: 0.6 }));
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

  // ---------- sculture: statue vere scansionate (Poly Haven, CC0) vestite di marmo ----------
  const sculptures = new THREE.Group();
  world.add(sculptures);
  const polishedFor = (normalMap) => {
    const m = marble({ base: 0xefede8, vein: 0x4a4845, scale: 1.6, roughness: 0.3, veins: 0.55, envMapIntensity: 1.1 });
    if (normalMap) { m.normalMap = normalMap; m.normalScale.set(1, 1); }
    return m;
  };
  const roughStone = stoneMat({ diff: rockDiff, nor: rockNor, rough: rockRough, scale: 0.35, disp: 0.12, roughness: 0.95, bright: 1.45 });
  const plinthStone = stoneMat({ diff: cliffDiff, nor: cliffNor, rough: rockRough, scale: 0.4, disp: 0.05, roughness: 0.8, bright: 0.55, desat: 0.95 });
  const plinth = (x, z, w, h) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w, 6, 4, 6), plinthStone);
    m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; sculptures.add(m);
    return h;
  };

  const gltf = new GLTFLoader(manager);
  const loadStatue = (id) => gltf.loadAsync(`assets/models/${id}/${id}.gltf`).then((g) => g.scene);
  // mette la statua in piedi su (x, baseY, z) con l'altezza voluta
  function place(obj, x, baseY, z, height, ry = 0) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.material = polishedFor(o.material && o.material.normalMap);
      o.castShadow = o.receiveShadow = true;
    });
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3());
    const k = height / size.y;
    obj.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(obj), c = b2.getCenter(new THREE.Vector3());
    const wrap = new THREE.Group();
    obj.position.set(-c.x, -b2.min.y, -c.z);
    wrap.add(obj); wrap.position.set(x, baseY, z); wrap.rotation.y = ry;
    sculptures.add(wrap);
    return wrap;
  }

  const S1 = { x: -16, z: -356 }, S2 = { x: 17, z: -381 }, S3 = { x: -15, z: -404 }, C = { x: 0, z: -456 };
  const [gothic, lion, horse, bust] = await Promise.all(['gothic_statue', 'lion_head', 'horse_statue_01', 'marble_bust_01'].map(loadStatue));
  place(gothic, S1.x, plinth(S1.x, S1.z, 4, 1.4), S1.z, 7.5, 0.5);
  place(lion, S2.x, plinth(S2.x, S2.z, 4.6, 2.2), S2.z, 4.2, -0.7);
  place(horse, S3.x, plinth(S3.x, S3.z, 5, 1.0), S3.z, 6.2, 0.9);

  // il "non finito": il busto emerge da un blocco grezzo appena sbozzato
  let bg = new THREE.BoxGeometry(7, 4.6, 6, 28, 18, 24);
  bg.deleteAttribute('normal'); bg = mergeVertices(bg);
  { const p = bg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = fbm3(v.x * 0.7, v.y * 0.7 + 3, v.z * 0.7) - 0.5;
      v.x += n * 0.5; v.z += n * 0.5; v.y += n * 0.25;
      v.y -= THREE.MathUtils.smoothstep(v.y, 0.8, 2.3) * fbm3(v.x * 0.5, 1, v.z * 0.5) * 1.4;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    bg.computeVertexNormals(); }
  const block = new THREE.Mesh(bg, roughStone);
  block.position.set(C.x, 2.3, C.z); block.castShadow = block.receiveShadow = true;
  sculptures.add(block);
  place(bust, C.x, 3.6, C.z + 0.3, 5.2, 0.35);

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
  spot(S1.x + 3, S1.z + 2, S1.x, 3, 750, !mobile);
  spot(S2.x - 3, S2.z + 2, S2.x, 3, 750, !mobile);
  spot(S3.x + 3, S3.z + 2, S3.x, 3, 700, false);
  spot(C.x + 3, C.z + 3, C.x, 4, 700, !mobile);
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
    [[-3, 7, -405], [0, 6, -450]],
    [mobile ? [2, 7.5, -414] : [3, 7.5, -424], [mobile ? 0 : -3, 5.5, -456]],
    [mobile ? [0, 7, -424] : [1, 8, -436], [mobile ? 0 : -5, mobile ? 12 : 6, -456]],
  ];
  const curve = (i) => new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k[i])), false, 'catmullrom', 0.4);
  const path = curve(0), look = curve(1);

  const time = () => {};

  return { path, look, segments: keys.length - 1, spots, tunnelLight, time };
}
