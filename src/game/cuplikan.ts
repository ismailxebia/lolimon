/** Bidikan dekat ala anime: monster yang sama difoto ulang dari jarak dekat dengan kisi piksel halus, lalu berdiri di depan kamera
 *  pada kedalaman sungguhan. Arena di belakangnya kabur, pecahan kaca bisa lewat di depan maupun di belakangnya. */
import * as THREE from "three";
import { lari } from "./embun";
import type { Game, Shot } from "./game";
import type { Actor } from "./sprite";
import type { Cuplik, Satwa, V3 as T3 } from "./tokoh/satwa";

export interface Bidik { yaw: number; pitch: number; tulang: number; titik: T3; /** tinggi layar dibagi satu satuan badan. */ rapat: number; geser?: [number, number]; /** 0..1 gambar lawan yang terpantul di sabit. */ pantul?: number; /** kilap yang menyapu sabit, 0..1. */ sapu?: number; tepi?: [number, number, number]; /** 0..1 latar menggelap. */ gelap?: number; /** warna semua yang menyala. */ api?: number; /** 0..1 matanya berubah merah menyala. */ bara?: number }
const simpan = new WeakMap<object, { c: Cuplik; w: number; h: number }>();
/** ukuran bidikan mengikuti bentuk layar; pikselnya kira-kira seperti di tampilan duel. */
function ambil(g: Game, a: Actor) { const s = a.lembar.live as unknown as Satwa, asp = g.camera.aspect, h = Math.round(asp >= 1 ? 300 : Math.min(460, 236 / asp)), w = Math.round(h * asp), ada = simpan.get(s); if (ada && ada.w === w && ada.h === h) return ada; ada?.c.buang(); const x = { c: s.cuplik(w, h), w, h }; simpan.set(s, x); return x; }
export const panaskanCuplikan = (g: Game, a: Actor) => ambil(g, a).c.foto(0, 0.1, 0, [0, 1, 0], 100);
const JARAK = 3;
/** kamera untuk latarnya: tajam tepat di jarak bidikan, arena di belakangnya kabur. */
export const lensaDekat = (pos: THREE.Vector3, look: THREE.Vector3, o: Partial<Shot> = {}): Shot => ({ pos, look, fov: 36, range: 1.6, bokeh: 5.5, focus: look.clone().sub(pos).normalize().multiplyScalar(JARAK).add(pos), ...o });
export function cuplikan(g: Game, a: Actor, d: Actor, dur: number, atur: (t: number, k: number) => Bidik) {
  const { c, w, h } = ambil(g, a), geo = new THREE.PlaneGeometry(2, 2), grup = new THREE.Group(), U = { t: { value: c.warna }, n: { value: c.arah }, b: { value: c.bagian }, L: { value: d.mat.map }, uCell: d.mat.u.uCell, uPx: { value: new THREE.Vector2(w, h) }, uZ: { value: 0 }, uPantul: { value: 0 }, uSapu: { value: -1 }, uTepi: { value: new THREE.Vector3() }, uT: { value: 0 }, uGelap: { value: 0 }, uApi: { value: 0 }, uBara: { value: 0 }, uAsp: { value: w / h } };
  const vs = "varying vec2 v; uniform float uZ; void main(){ v = uv; gl_Position = vec4(position.xy, uZ, 1.0); }";
  const latar = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: U, vertexShader: vs, fragmentShader: "varying vec2 v; uniform float uGelap; void main(){ vec2 q = v - 0.5; gl_FragColor = vec4(0.006, 0.012, 0.026, uGelap * (0.62 + 0.38 * smoothstep(0.1, 0.7, length(q)))); }" });
  const badan = new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: vs, fragmentShader: /* glsl */ `
    varying vec2 v; uniform sampler2D t, n, b, L; uniform vec4 uCell; uniform vec2 uPx; uniform float uPantul, uSapu, uT, uApi, uBara, uAsp; uniform vec3 uTepi;
    float papan(vec2 p){ return mod(p.x + p.y, 2.0) * 0.5 - 0.25; }
    void main(){
      ivec2 p = ivec2(v * uPx); vec4 c = texelFetch(t, p, 0); if (c.a < 0.5) discard; vec4 a = texelFetch(n, p, 0); vec2 nn = (a.xy - 0.5) / 0.24; float z = sqrt(max(0.0, 1.0 - dot(nn, nn))), bag = floor(texelFetch(b, p, 0).g * 255.0 + 0.5); bool sabit = abs(bag - 23.0) < 0.5 || abs(bag - 27.0) < 0.5; vec2 q = (vec2(p) + 0.5) / uPx - 0.5;
      if (abs(bag - 8.0) < 0.5 && uBara > 0.0) { float l = dot(c.rgb, vec3(0.3, 0.6, 0.1)); c.rgb = mix(c.rgb, l < 0.16 ? vec3(0.02, 0.0, 0.01) : mix(vec3(0.5, 0.01, 0.04), vec3(1.5, 0.16, 0.12), smoothstep(0.2, 0.75, l)), uBara); }
      float lampu = 0.3 + 0.6 * max(0.0, dot(vec3(nn, z), normalize(vec3(-0.45, 0.7, 0.55)))); vec3 o = c.rgb * mix(lampu, 1.0, a.z * 0.7);
      if (sabit && uPantul > 0.0) { // bilahnya cermin: lawan terlihat di dalamnya, terpotong di tiap faset
        vec2 r = vec2(-q.x * uAsp, q.y) * 1.15 + nn * vec2(0.34, 0.22) + vec2(0.5, 0.52); if (r.x > 0.0 && r.x < 1.0 && r.y > 0.0 && r.y < 1.0) { vec4 m = texture2D(L, uCell.xy + r * uCell.zw); if (m.a > 0.5) o = mix(o, m.rgb * vec3(0.5, 0.95, 1.0) * 1.1 + 0.03, uPantul * 0.86); else o = mix(o, o * 0.55, uPantul); }
      }
      if (uSapu >= 0.0) { float s = q.x * 0.8 + q.y * 1.1 + 0.9 - uSapu * 1.9 + nn.x * 0.12; if (abs(s) < 0.035) o += sabit ? vec3(3.2) : vec3(0.9); else if (abs(s) < 0.09 + papan(vec2(p)) * 0.04) o += sabit ? vec3(0.6, 0.9, 0.85) : vec3(0.18); }
      o += uTepi * pow(1.0 - z, 2.0) * (0.6 + 0.4 * step(0.0, nn.x)); if (a.z > 0.5) o += c.rgb * uApi * 2.4; gl_FragColor = vec4(o, 1.0);
    }` });
  const q0 = new THREE.Mesh(geo, latar), q1 = new THREE.Mesh(geo, badan); q0.frustumCulled = q1.frustumCulled = false; q0.renderOrder = 5; q1.renderOrder = 5.5; grup.add(q0, q1);
  return lari(g, dur, (k, _dt, t) => {
    const B = atur(t, k), f = g.camera.far, m = g.camera.near; U.uZ.value = (f + m) / (f - m) - (2 * f * m) / ((f - m) * JARAK); U.uPantul.value = B.pantul ?? 0; U.uSapu.value = B.sapu ?? -1; U.uTepi.value.set(...(B.tepi ?? [0.25, 0.7, 0.62])); U.uGelap.value = B.gelap ?? 0.6; U.uApi.value = B.api ?? 0; U.uBara.value = B.bara ?? 0; U.uT.value = t;
    c.foto(B.yaw, B.pitch, B.tulang, B.titik, Math.min(h, w * 0.82) * B.rapat, B.geser);
  }, grup, () => { geo.dispose(); latar.dispose(); badan.dispose(); });
}
