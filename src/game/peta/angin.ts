/** Nilai bersama semua shader map: waktu, angin, letak pemain, dan aturan benda yang menutupi pemain. */
import * as THREE from "three";

export const angin = { uT: { value: 0 }, uKuat: { value: 1 }, uPemain: { value: new THREE.Vector3(0, -50, 0) }, uJejak: { value: new THREE.Vector3(0, -50, 0) }, uPet: { value: new THREE.Vector3(0, -50, 0) }, uLayar: { value: new THREE.Vector3(0, 0, 1) }, uPutar: { value: new THREE.Vector2(1, 0) }, /** rumput yang diguncang sesuatu di dalamnya: x, z, jari-jari, kuat. */ uGoyang: { value: new THREE.Vector4(0, 0, 1, 0) } };
/** `uPutar` = cos dan sin selisih arah kamera dari arah awalnya.
 *  `p` = posisi di ruang kamera. Yang berada di antara kamera dan pemain menipis bertitik-titik; yang jauh di depan pemain dan setinggi tengah layar
 *  (candi, tembok, menara) hilang sama sekali, supaya map tetap terbuka dari arah mana pun. `utuh` = yang jauh tidak pernah hilang; hanya lubang kecil di depan pemain. */
export const MENIPIS = (p: string, utuh = false) => `{ float z_ = uLayar.z, w_ = -${p}.z; if (w_ < z_ - 0.7) { vec2 q_ = ${p}.xy * (z_ / w_) - uLayar.xy; float k_ = max(smoothstep(0.7, 1.6, length(q_ * vec2(1.0, 0.8))), smoothstep(-0.3, -0.75, q_.y)); vec2 b_ = mod(floor(gl_FragCoord.xy / 2.0), 4.0); float t_ = mod(b_.x * 5.0 + b_.y * 7.0 + b_.x * b_.y * 3.0, 16.0) / 16.0; float j_ = smoothstep(12.0, 13.4, z_ - w_) * smoothstep(-1.8, -0.9, q_.y); if (t_ > 0.14 + 0.86 * k_${utuh ? "" : " || t_ >= 1.0 - j_"}) discard; } }`;
/** pasang aturan menipis ke bahan standar (atap, tiang, batang pohon). */
export function tembus<T extends THREE.Material>(m: T, utuh = false): T {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.uniforms.uLayar = angin.uLayar; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uLayar;").replace("#include <map_fragment>", `${MENIPIS("(-vViewPosition)", utuh)}\n#include <map_fragment>`); };
  const kunci = m.customProgramCacheKey; m.customProgramCacheKey = () => (utuh ? "tembusUtuh" : "tembus") + kunci.call(m); return m;
}

const lin = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
/** Batu, tebing, dan kayu yang menua: lumut merambat dari celah ke sisi yang menghadap langit, kaki yang menyentuh air gelap dan mengilap.
 *  `kadar` = banyaknya lumut (0..1). `tri` = tekstur ditempel menurut arah permukaan (untuk batu yang tidak punya UV rapi). */
export function alam<T extends THREE.MeshStandardMaterial>(m: T, kadar: number, tri = false): T {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    lama.call(m, s, r);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAw, vAn;").replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 a_ = vec4(transformed, 1.0); vec3 n_ = objectNormal;
      #ifdef USE_INSTANCING
        a_ = instanceMatrix * a_; n_ = mat3(instanceMatrix) * n_;
      #endif
      vAw = (modelMatrix * a_).xyz; vAn = mat3(modelMatrix) * n_; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vAw, vAn; float hA(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float nA(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0); return mix(mix(mix(hA(i), hA(i + o.yxx), f.x), mix(hA(i + o.xyx), hA(i + o.yyx), f.x), f.y), mix(mix(hA(i + o.xxy), hA(i + o.yxy), f.x), mix(hA(i + o.xyy), hA(i + o.yyy), f.x), f.y), f.z); }`)
      .replace("#include <map_fragment>", tri ? "{ vec3 q_ = abs(vAn); vec2 u_ = q_.y > max(q_.x, q_.z) ? vAw.xz : q_.x > q_.z ? vAw.zy : vAw.xy; diffuseColor *= texture2D(map, u_ * 0.5); }" : "#include <map_fragment>")
      .replace("#include <color_fragment>", `#include <color_fragment>
      float basah_; { vec3 P = (floor(vAw * 32.0) + 0.5) / 32.0, n = normalize(vAn); float a = nA(P * 0.85), b = nA(P * 3.1 + 7.0), c = nA(P * 8.0 + 3.0), h = hA(floor(vAw * 32.0) + 0.5), terang = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        basah_ = 1.0 - smoothstep(-0.40, -0.24, P.y + (b - 0.5) * 0.16);
        float k = n.y * 0.42 + (a - 0.5) * 1.35 + (b - 0.5) * 0.75 + (c - 0.5) * 0.4 + ${(kadar - 0.62).toFixed(3)} + 0.22 - min(0.42, terang * 0.9) + 0.2 * smoothstep(0.5, -0.35, P.y) - 3.0 * smoothstep(1.5, 0.9, length(P.xz - vec2(-7.4, 6.5))), s = k + (h - 0.5) * 0.16;
        float t = (k - 0.42) * 1.5 + (c - 0.5) * 1.1 + n.y * 0.22 + (h - 0.5) * 0.3; vec3 L = t < 0.16 ? ${lin("#2b4a30")} : t < 0.42 ? ${lin("#456f38")} : t < 0.74 ? ${lin("#6d9a42")} : ${lin("#9cba55")};
        #ifdef USE_COLOR
          L *= clamp(vColor.g, 0.35, 1.05);
        #endif
        if (s > 0.42) diffuseColor.rgb = mix(L, diffuseColor.rgb, 0.16); else diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.92, 0.74), smoothstep(0.16, 0.42, s));
        diffuseColor.rgb *= 1.0 - 0.45 * basah_; }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.34, basah_ * 0.8);");
  };
  const kunci = m.customProgramCacheKey; m.customProgramCacheKey = () => `alam${kadar}${tri}` + kunci.call(m); return m;
}

/** BAMBU: satu rumus angin untuk batang dan rantingnya, jadi keduanya selalu menempel. Pangkalnya diam, pucuknya berayun lambat dan jauh; hembusan berjalan dari rumpun ke rumpun.
 *  `akar` = pangkal rumpun, `kode` = nomor batang (bulat) + bobot ayunan 0..1 (pecahan). w = kuat hembusan saat itu. */
export const GLSL_BAMBU = `vec4 ayunBambu(vec2 akar, float kode, float T){
  float j = floor(kode), b = kode - j, s = dot(akar, vec2(0.21, 0.13)), e = 0.5 + 0.5 * sin(T * 0.52 - s + 1.3 * sin(T * 0.13 + akar.y * 0.09)); e *= e;
  float x = b * (0.06 + 0.52 * e + (sin(T * 0.93 - s * 1.7 + j * 0.9) * 0.6 + sin(T * 1.61 - s + j * 2.3) * 0.28) * (0.12 + 0.24 * e)), z = b * sin(T * 0.71 + j * 1.9 + s) * (0.07 + 0.14 * e);
  return vec4(x, -0.32 * (x * x + z * z), z, e); }`;
/** batang (dan bayangannya) ikut `ayunBambu`; butuh atribut aAkar dan aKode. */
export function berayun<T extends THREE.Material>(m: T, akarAda: boolean): T {
  const lama = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { lama.call(m, s, r); s.uniforms.uT = angin.uT; s.uniforms.uKuat = angin.uKuat;
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${akarAda ? "" : "attribute vec3 aAkar;"} attribute float aKode; uniform float uT, uKuat; ${GLSL_BAMBU}`).replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += ayunBambu(aAkar.xy, aKode, uT).xyz * uKuat;"); };
  const kunci = m.customProgramCacheKey; m.customProgramCacheKey = () => `ayun${akarAda}` + kunci.call(m); return m;
}
