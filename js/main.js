import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { buildWorld, FACE_Z } from './world.js';
import { createSound } from './sound.js';

gsap.registerPlugin(ScrollTrigger);

const mobile = matchMedia('(max-width: 720px)').matches || matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEBUG = new URLSearchParams(location.search);
document.body.classList.add('loading');
// la scritta del caricamento si mette esattamente sopra quella vera: nessun salto all'apertura
function alignLoaderWord() {
  const real = document.querySelector('.s-hero .line'), w = document.querySelector('.loader-word');
  if (!real || !w) return;
  const r = real.getBoundingClientRect(), cs = getComputedStyle(real.closest('.giant'));
  Object.assign(w.style, { position: 'absolute', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px',
    fontSize: cs.fontSize, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, textAlign: 'center', paddingBottom: '0.06em' });
}
alignLoaderWord();
document.fonts && document.fonts.ready.then(alignLoaderWord);
addEventListener('resize', alignLoaderWord);
// al refresh si riparte sempre dall'inizio, senza salti
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

// ---------- renderer ----------
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
const DPR = Math.min(devicePixelRatio, mobile ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const MIST = new THREE.Color(0xa9a8a4);
const DARK = new THREE.Color(0x050505);
scene.background = MIST.clone();
scene.fog = new THREE.FogExp2(MIST.clone(), 0.0048);

const camera = new THREE.PerspectiveCamera(mobile ? 60 : 46, innerWidth / innerHeight, 0.1, 1200);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

// ---------- luci esterne ----------
const hemi = new THREE.HemisphereLight(0xe6e8ec, 0x3a3936, 0.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6ea, 5.5);
sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 400 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);
const SUN_DIR = new THREE.Vector3(-0.6, 0.36, -0.72).normalize(); // luce radente, in controluce

// ---------- mondo ----------
const manager = new THREE.LoadingManager();
let loaded = 0;
manager.onProgress = (_, a, b) => { loaded = a / b; };
const allLoaded = new Promise((r) => { manager.onLoad = r; });
const loaderCount = document.getElementById('loader-count');
const loaderFill = document.getElementById('loader-fill');
const showLoad = (v) => { loaderCount.textContent = String(Math.round(v)).padStart(3, '0'); loaderFill.style.transform = `scaleX(${v / 100})`; };
const loadTick = setInterval(() => showLoad(loaded * 90), 80);
const W = await buildWorld(scene, { mobile, manager });
await allLoaded;
clearInterval(loadTick);

// ---------- post-processing ----------
const target = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: mobile ? 0 : 4 });
const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(DPR);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.6, 0.92);
composer.addPass(bloom);
const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uDark: { value: 0.35 } },
  vertexShader: vert,
  fragmentShader: `precision mediump float; uniform sampler2D tDiffuse; uniform float uDark; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float v = smoothstep(0.9, 0.25, length(vUv - 0.5));
      gl_FragColor = vec4(mix(c.rgb * (1.0 - uDark), c.rgb, v), c.a); }`,
});
composer.addPass(finish);
composer.addPass(new OutputPass());
const grain = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uAmt: { value: 0.045 } },
  vertexShader: vert,
  fragmentShader: `precision mediump float; uniform sampler2D tDiffuse; uniform float uTime; uniform float uAmt; varying vec2 vUv;
    float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(c.rgb + (r(vUv * 1000.0 + uTime) - 0.5) * uAmt, c.a); }`,
});
composer.addPass(grain);

// ---------- polvere di marmo ----------
const DUST = mobile ? 900 : 2200;
const dustGeo = new THREE.BufferGeometry();
const dp = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) { let x, y, z; do { x = (Math.random() - 0.5) * 60; y = (Math.random() - 0.5) * 40; z = (Math.random() - 0.5) * 60; } while (Math.hypot(x, y, z - 15) < 6); dp[i * 3] = x; dp[i * 3 + 1] = y; dp[i * 3 + 2] = z; }
dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dot = document.createElement('canvas'); dot.width = dot.height = 32;
{ const g = dot.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
const dustMat = new THREE.PointsMaterial({ size: 0.12, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, opacity: 0.7, color: 0xffffff, fog: true });
const dust = new THREE.Points(dustGeo, dustMat);
dust.frustumCulled = false;
scene.add(dust);

// ---------- scroll ----------
const lenis = reduced ? null : new Lenis({ prevent: () => false, duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); lenis.stop(); }

const st = { p: 0, cur: 0, mx: 0, my: 0, cmx: 0, cmy: 0, intro: DEBUG.has('p') ? 0 : 1 };
// lo scroll viene convertito in posizione sul percorso usando le sezioni come "ancore":
// quando un testo è fermo a schermo, la camera è nel punto del mondo che racconta.
let anchors = [];
function computeAnchors() {
  const max = document.documentElement.scrollHeight - innerHeight;
  anchors = [...document.querySelectorAll('.s')].map((sec, i, all) => {
    const t = parseFloat(sec.dataset.t);
    if (i === 0) return { sp: 0, t };
    if (i === all.length - 1) return { sp: 1, t };
    return { sp: (sec.offsetTop + 0.5 * (sec.offsetHeight - innerHeight)) / max, t };
  });
}
function scrollToPath(sp) {
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1], b = anchors[i];
    if (sp <= b.sp) return a.t + (b.t - a.t) * ((sp - a.sp) / Math.max(1e-6, b.sp - a.sp));
  }
  return 1;
}
computeAnchors();
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { st.p = scrollToPath(s.progress); }, onRefresh: computeAnchors });
if (DEBUG.has('p')) { st.p = st.cur = scrollToPath(parseFloat(DEBUG.get('p'))); }
addEventListener('pointermove', (e) => { st.mx = e.clientX / innerWidth - 0.5; st.my = e.clientY / innerHeight - 0.5; });

// rivelazione dei titoli
document.querySelectorAll('.line').forEach((l) => { l.innerHTML = `<span>${l.innerHTML}</span>`; });
document.querySelectorAll('.s').forEach((sec, i) => {
  const lines = sec.querySelectorAll('.line > span');
  const rest = sec.querySelectorAll('.kicker, .body, .cta, .fine');
  const inner = sec.querySelector('.inner');
  const all = document.querySelectorAll('.s'), last = i === all.length - 1;
  // Un testo è visibile SOLO mentre è fermo (sticky): compare quando si ferma e sparisce
  // prima di ripartire. Così non attraversa mai il logo, il contatore o un altro testo.
  // I punti sono calcolati sulle misure reali e ricalcolati a ogni ridimensionamento.
  const vh = () => innerHeight;
  const stickTop = () => parseFloat(getComputedStyle(inner).top) || 0;
  const padTop = () => parseFloat(getComputedStyle(sec).paddingTop) || 0;
  const releaseAt = () => stickTop() + inner.offsetHeight;      // posizione del fondo sezione quando il testo riparte
  if (!last) {
    gsap.fromTo(inner, { opacity: 1, y: 0 }, { opacity: 0, y: -14, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: sec, scrub: true, invalidateOnRefresh: true,
        start: () => `bottom ${releaseAt() + vh() * 0.4}px`, end: () => `bottom ${releaseAt() + vh() * 0.12}px` } });
  }
  if (i === 0) return;
  const enter = last
    ? { start: 'top 75%', end: 'top 20%' }
    : { start: () => `top ${stickTop() - padTop() - vh() * 0.02}px`, end: () => `top ${stickTop() - padTop() - vh() * 0.3}px` };
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, ...enter, scrub: reduced ? true : 0.4, invalidateOnRefresh: true } });
  tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, ease: 'power2.out', stagger: 0.12, duration: 1 }, 0)
    .fromTo(rest, { opacity: 0, y: 14 }, { opacity: 1, y: 0, ease: 'power1.out', stagger: 0.08, duration: 0.8 }, 0.25);
});

// HUD
const hudNum = document.getElementById('hud-num');
const hudLabel = document.getElementById('hud-label');
const hudFill = document.getElementById('hud-fill');
const hint = document.querySelector('.hint');
const chapters = [...document.querySelectorAll('.hud-chapters li')];
const sections = [...document.querySelectorAll('.s')];
let lastCh = -1, lastDark = null;
const fmt = (n) => Math.round(n).toLocaleString('it-IT');

document.querySelector('[data-cta]').addEventListener('click', (e) => {
  e.preventDefault();
  lenis ? lenis.scrollTo(0, { duration: 3.2 }) : scrollTo(0, 0);
});

// ---------- frecce capitolo precedente / successivo ----------
// Portano ai punti in cui ogni testo è fermo a schermo (le stesse "ancore" del volo).
const stepBtns = [...document.querySelectorAll('.step')];
const stops = () => { const max = document.documentElement.scrollHeight - innerHeight; return anchors.map((a) => a.sp * max); };
function goStep(dir) {
  const y = lenis ? lenis.targetScroll : scrollY, list = stops();
  const to = dir > 0 ? list.find((v) => v > y + 8) : [...list].reverse().find((v) => v < y - 8);
  if (to === undefined) return;
  lenis ? lenis.scrollTo(to, { duration: 2.4, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) }) : scrollTo(0, to);
}
stepBtns.forEach((b) => b.addEventListener('click', () => goStep(+b.dataset.step)));
function updateSteps() {
  const y = scrollY, list = stops();
  stepBtns[0].disabled = !(y > list[0] + 8);
  stepBtns[1].disabled = !(y < list[list.length - 1] - 8);
}

// ---------- suono (spento di default) ----------
const sound = createSound();
const soundBtn = document.querySelector('.sound');
soundBtn.addEventListener('click', () => {
  const v = !sound.on;
  sound.setOn(v);
  soundBtn.setAttribute('aria-pressed', String(v));
  soundBtn.setAttribute('aria-label', v ? "Disattiva il suono d'ambiente" : "Attiva il suono d'ambiente");
  soundBtn.querySelector('b').textContent = v ? 'on' : 'off';
});

// ---------- qualità adattiva ----------
// Se il dispositivo non regge (meno di ~45 fotogrammi al secondo), abbassa la risoluzione
// un gradino alla volta. Non risale mai, così non "balla". ?fps mostra un contatore.
const QUALITY = [DPR, Math.min(DPR, 1.25), 1, 0.85, 0.7].filter((v, i, a) => a.indexOf(v) === i && v <= DPR);
let qLevel = 0, qFrames = 0, qTime = 0, qSlow = 0, qArmed = false;
const fpsBox = DEBUG.has('fps') ? Object.assign(document.body.appendChild(document.createElement('div')), { className: 'fps' }) : null;
function setQuality(level) {
  qLevel = level;
  const r = QUALITY[level];
  renderer.setPixelRatio(r); composer.setPixelRatio(r);
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  if (level === QUALITY.length - 1) bloom.enabled = false;
}
function watchQuality(dt) {
  if (!qArmed) return;
  qFrames++; qTime += dt;
  if (qTime < 2) return;
  const fps = qFrames / qTime;
  if (fpsBox) fpsBox.textContent = `${Math.round(fps)} fps · risoluzione ${QUALITY[qLevel]}${bloom.enabled ? '' : ' · bloom off'}`;
  qSlow = fps < 45 ? qSlow + 1 : 0;          // due misure lente di fila, non un singolo scatto
  if (qSlow >= 2 && qLevel < QUALITY.length - 1) { setQuality(qLevel + 1); qSlow = 0; }
  qFrames = 0; qTime = 0;
}

// ---------- loop ----------
const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), lookCur = new THREE.Vector3(0, 50, -130);
const tmp = new THREE.Color();
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
let elapsed = 0, firstFrame = true;

function frame(_, dtMs) {
  watchQuality(dtMs / 1000);
  const dt = Math.min(dtMs / 1000, 0.05);
  elapsed += dt;
  const k = (e) => 1 - Math.pow(1 - e, dt * 60);

  st.cur += (st.p - st.cur) * k(reduced ? 1 : 0.06);
  st.intro += (0 - st.intro) * k(0.02);
  const calm = 1 - st.intro;
  st.cmx += (st.mx - st.cmx) * k(0.05);
  st.cmy += (st.my - st.cmy) * k(0.05);
  const t = THREE.MathUtils.clamp(st.cur, 0, 1);

  W.path.getPoint(t, pos);
  W.look.getPoint(t, tgt);
  // intro: discesa solo verticale, nessuno spostamento laterale
  const lift = st.intro * 45;
  pos.y += lift; tgt.y += lift;
  if (!reduced) {
    pos.x += (st.cmx * 2.2 + Math.sin(elapsed * 0.3) * 0.25) * calm;
    pos.y += (-st.cmy * 1.2 + Math.sin(elapsed * 0.45) * 0.15) * calm;
  }
  camera.position.copy(pos);
  if (firstFrame) { lookCur.copy(tgt); firstFrame = false; }
  lookCur.lerp(tgt, k(0.08));
  camera.lookAt(lookCur);

  // dentro/fuori: nebbia bianca -> buio
  const inside = smooth(0.5, 0.585, t);
  scene.fog.color.copy(tmp.copy(MIST).lerp(DARK, inside));
  scene.background.copy(scene.fog.color);
  scene.fog.density = THREE.MathUtils.lerp(0.0048, 0.02, inside);
  sun.intensity = 5.5 * (1 - inside);
  hemi.intensity = THREE.MathUtils.lerp(0.3, 0.03, inside);
  scene.environmentIntensity = THREE.MathUtils.lerp(0.15, 0.04, inside);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(1.0, 1.05, inside);
  finish.uniforms.uDark.value = THREE.MathUtils.lerp(0.28, 0.6, inside);
  bloom.strength = THREE.MathUtils.lerp(0.2, 0.55, inside);
  dustMat.color.setScalar(THREE.MathUtils.lerp(1, 0.9, inside));
  dustMat.size = THREE.MathUtils.lerp(0.11, 0.06, inside);
  W.spots.forEach((s) => { s.intensity = s.userData.base * smooth(0.6, 0.7, t); });
  W.tunnelLight.intensity = 25 * smooth(0.48, 0.55, t) * (1 - smooth(0.66, 0.72, t));

  // sole: segue la camera per avere ombre nitide dove guardi
  sun.target.position.set(pos.x, 0, pos.z - 60);
  sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 200);

  // polvere attorno alla camera
  dust.position.set(pos.x, pos.y, pos.z - 15);
  dust.rotation.y = elapsed * 0.01;

  W.time(elapsed);
  sound.update(inside, Math.abs(st.p - st.cur) * 25, elapsed);
  grain.uniforms.uTime.value = elapsed;

  // HUD
  const inRock = camera.position.z < FACE_Z;
  if (inRock) { hudLabel.textContent = 'Roccia sopra di te'; hudNum.textContent = fmt(76 - camera.position.y + 10 * smooth(FACE_Z, -330, camera.position.z)); }
  else { hudLabel.textContent = 'Quota'; hudNum.textContent = fmt(1100 + camera.position.y); }
  hudFill.style.transform = `scaleX(${t})`;
  updateSteps();
  hint.style.opacity = String(Math.max(0, 1 - scrollY / (innerHeight * 0.12)));
  const mid = scrollY + innerHeight * 1.05;
  let ch = 0; sections.forEach((s) => { if (s.offsetTop <= mid) ch = +s.dataset.ch; });
  if (ch !== lastCh) { chapters.forEach((li, i) => li.classList.toggle('on', i === ch)); document.body.classList.toggle('at-end', ch === chapters.length - 1); lastCh = ch; }
  const dark = inside > 0.5;
  if (dark !== lastDark) { document.body.classList.toggle('dark', dark); lastDark = dark; }

  composer.render();
}

// ---------- avvio ----------
renderer.compile(scene, camera);
gsap.ticker.lagSmoothing(0);
if (lenis) gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.add(frame);

const counter = { v: Math.round(loaded * 90) };
gsap.to(counter, {
  v: 100, duration: DEBUG.has('p') ? 0.1 : 1.2, ease: 'power2.inOut',
  onUpdate: () => showLoad(counter.v),
  onComplete: () => {
    document.getElementById('loader').classList.add('done');
    document.body.classList.remove('loading');
    if (!DEBUG.has('p')) { scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); }
    if (lenis) lenis.start();
    setTimeout(() => { qArmed = true; }, 1500); // si misura dopo l'avvio, non durante
    if (DEBUG.has('p')) { const y = parseFloat(DEBUG.get('p')) * (document.documentElement.scrollHeight - innerHeight); lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }
    gsap.from('.s-hero .kicker, .s-hero .lead', { opacity: 0, y: 14, duration: 1.4, stagger: 0.1, delay: 0.6, ease: 'power3.out' });
  },
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  bloom.resolution.set(innerWidth / 2, innerHeight / 2);
});
