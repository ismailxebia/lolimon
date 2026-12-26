/** Nilai bersama semua shader map: waktu, angin, letak pemain, dan aturan benda yang menutupi pemain. */
import * as THREE from "three";

export const angin = { uT: { value: 0 }, uKuat: { value: 1 }, uPemain: { value: new THREE.Vector3(0, -50, 0) }, uJejak: { value: new THREE.Vector3(0, -50, 0) }, uLayar: { value: new THREE.Vector3(0, 0, 1) } };
/** `p` = posisi di ruang kamera. Yang berada di antara kamera dan pemain menipis bertitik-titik. */
export const MENIPIS = (p: string) => `{ float z_ = uLayar.z, w_ = -${p}.z; if (w_ < z_ - 0.7) { vec2 q_ = ${p}.xy * (z_ / w_) - uLayar.xy; float k_ = max(smoothstep(0.7, 1.6, length(q_ * vec2(1.0, 0.8))), smoothstep(-0.3, -0.75, q_.y)); vec2 b_ = mod(floor(gl_FragCoord.xy / 2.0), 4.0); float t_ = mod(b_.x * 5.0 + b_.y * 7.0 + b_.x * b_.y * 3.0, 16.0) / 16.0; if (t_ > 0.14 + 0.86 * k_) discard; } }`;
/** pasang aturan menipis ke bahan standar (atap, tiang, batang pohon). */
export function tembus<T extends THREE.Material>(m: T): T {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.uniforms.uLayar = angin.uLayar; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uLayar;").replace("#include <map_fragment>", `${MENIPIS("(-vViewPosition)")}\n#include <map_fragment>`); };
  const kunci = m.customProgramCacheKey; m.customProgramCacheKey = () => "tembus" + kunci.call(m); return m;
}
