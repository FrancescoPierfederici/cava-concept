// Pietra realistica: texture fotografiche (Poly Haven, CC0) proiettate da tre direzioni
// nello spazio del mondo (triplanar), più una deformazione irregolare dei blocchi
// che rompe gli spigoli perfetti.
import * as THREE from 'three';

const NOISE = /* glsl */`
float stH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float stN(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(stH(i), stH(i + vec3(1,0,0)), f.x), mix(stH(i + vec3(0,1,0)), stH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(stH(i + vec3(0,0,1)), stH(i + vec3(1,0,1)), f.x), mix(stH(i + vec3(0,1,1)), stH(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

const loader = new THREE.TextureLoader();
export function tex(url, manager) {
  const t = (manager ? new THREE.TextureLoader(manager) : loader).load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function stone({
  diff, nor, rough, scale = 0.1, disp = 0, roughness = 0.85, envMapIntensity = 0.8,
  desat = 0.85, bright = 1.5, normalK = 1.0, lift = 0,
} = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness: 0, envMapIntensity });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      tDiff: { value: diff }, tNor: { value: nor }, tRough: { value: rough || diff },
      uS: { value: scale }, uDisp: { value: disp }, uDesat: { value: desat }, uBright: { value: bright }, uNorK: { value: normalK }, uLift: { value: lift },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSP; varying vec3 vSN; uniform float uDisp;
        ${NOISE}`)
      .replace('#include <project_vertex>', `
        vec4 sw = vec4(transformed, 1.0);
        vec3 nw = objectNormal;
        #ifdef USE_INSTANCING
          sw = instanceMatrix * sw;
          nw = mat3(instanceMatrix) * nw;
        #endif
        sw = modelMatrix * sw;
        vSN = normalize(mat3(modelMatrix) * nw);
        if (uDisp > 0.0) {
          vec3 q = sw.xyz;
          sw.xyz += (vec3(stN(q * 0.19), stN(q * 0.19 + 17.0), stN(q * 0.19 + 31.0)) - 0.5) * uDisp
                  + (vec3(stN(q * 0.8), stN(q * 0.8 + 5.0), stN(q * 0.8 + 9.0)) - 0.5) * uDisp * 0.3;
        }
        vSP = sw.xyz;
        vec4 mvPosition = viewMatrix * sw;
        gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tDiff; uniform sampler2D tNor; uniform sampler2D tRough;
        uniform float uS; uniform float uDesat; uniform float uBright; uniform float uNorK; uniform float uLift;
        varying vec3 vSP; varying vec3 vSN;
        ${NOISE}
        vec3 stW(vec3 n){ vec3 w = pow(abs(n), vec3(5.0)); return w / (w.x + w.y + w.z); }
        // due scale mescolate da un rumore lento: niente ripetizioni visibili
        vec4 stTri(sampler2D t, vec3 p, vec3 w, float mixv){
          vec4 a = texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z;
          vec3 p2 = p * 0.31 + 0.37;
          vec4 b = texture2D(t, p2.zy) * w.x + texture2D(t, p2.xz) * w.y + texture2D(t, p2.xy) * w.z;
          return mix(a, b, mixv);
        }`)
      .replace('#include <map_fragment>', `
        vec3 stWt = stW(normalize(vSN));
        vec3 stP = vSP * uS;
        float stMix = smoothstep(0.3, 0.7, stN(vSP * 0.035));
        vec3 stC = pow(stTri(tDiff, stP, stWt, stMix).rgb, vec3(2.2));
        stC = mix(stC, vec3(dot(stC, vec3(0.299, 0.587, 0.114))), uDesat);
        stC = mix(stC, vec3(0.62), uLift);           // marmo più bianco, crepe meno sporche
        stC *= 0.82 + 0.36 * stN(vSP * 0.06);
        diffuseColor.rgb *= stC * uBright;`)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = clamp(roughness * (0.55 + 0.9 * stTri(tRough, stP, stWt, stMix).g), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `
        {
          vec3 N = normalize(vSN);
          vec3 p = stP;
          vec3 tx = texture2D(tNor, p.zy).xyz * 2.0 - 1.0;
          vec3 ty = texture2D(tNor, p.xz).xyz * 2.0 - 1.0;
          vec3 tz = texture2D(tNor, p.xy).xyz * 2.0 - 1.0;
          tx.xy *= uNorK; ty.xy *= uNorK; tz.xy *= uNorK;
          tx = vec3(tx.xy + N.zy, abs(tx.z) * N.x);
          ty = vec3(ty.xy + N.xz, abs(ty.z) * N.y);
          tz = vec3(tz.xy + N.xy, abs(tz.z) * N.z);
          vec3 wn = normalize(tx.zyx * stWt.x + ty.xzy * stWt.y + tz.xyz * stWt.z);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
        }`);
  };
  m.customProgramCacheKey = () => `stone-${disp > 0}`;
  return m;
}
