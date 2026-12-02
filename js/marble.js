// Marmo procedurale: le venature sono calcolate nello spazio del mondo,
// quindi continuano da un blocco all'altro senza stirarsi.
import * as THREE from 'three';

const NOISE = /* glsl */`
float cvH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cvN(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cvH(i), cvH(i + vec3(1,0,0)), f.x), mix(cvH(i + vec3(0,1,0)), cvH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(cvH(i + vec3(0,0,1)), cvH(i + vec3(1,0,1)), f.x), mix(cvH(i + vec3(0,1,1)), cvH(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float cvF(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * cvN(p); p *= 2.03; a *= 0.5; } return s; }
`;

export function marble({
  base = 0xdcd9d3, vein = 0x55534f, scale = 0.05, roughness = 0.62,
  veins = 1.0, envMapIntensity = 1.0, local = false,
} = {}) {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness, metalness: 0, envMapIntensity });
  m.onBeforeCompile = (s) => {
    s.uniforms.uVein = { value: new THREE.Color(vein) };
    s.uniforms.uScale = { value: scale };
    s.uniforms.uVeins = { value: veins };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCvPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 cvW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          cvW = instanceMatrix * cvW;
        #endif
        vCvPos = ${local ? 'transformed' : '(modelMatrix * cvW).xyz'};`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vCvPos; uniform vec3 uVein; uniform float uScale; uniform float uVeins;
        ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vCvPos * uScale;
        float f = cvF(q);
        float v = abs(sin((q.x * 0.8 + q.y * 1.7 + q.z * 0.5) * 2.6 + f * 9.0));
        float vein = pow(1.0 - v, 46.0);
        float fine = pow(1.0 - abs(sin((q.x * 1.3 - q.y * 0.6 + q.z) * 6.0 + cvF(q * 3.1) * 8.0)), 60.0) * 0.3;
        float cloud = cvF(q * 4.0 + 7.0);
        diffuseColor.rgb *= 0.86 + 0.18 * cloud;
        diffuseColor.rgb = mix(diffuseColor.rgb, uVein, clamp((vein + fine) * uVeins, 0.0, 1.0) * 0.6);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (cvN(vCvPos * uScale * 18.0) - 0.5) * 0.2, 0.05, 1.0);`);
  };
  m.customProgramCacheKey = () => `marble-${local}`;
  return m;
}
