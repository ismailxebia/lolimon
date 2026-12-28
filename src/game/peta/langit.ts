/** LANGIT: kubah biru dengan awan menumpuk berpiksel. Kamera map menunduk, jadi langit terutama terlihat sebagai pantulan di kolam dan kanal;
 *  kalau kameranya diturunkan, di atas hutan tampak punggung gunung berlapis yang makin jauh makin pudar. */
import * as THREE from "three";
import { angin } from "./angin";

export function buatLangit() {
  const u = { uT: angin.uT, uAtas: { value: new THREE.Color() }, uBawah: { value: new THREE.Color() }, uAwan: { value: new THREE.Color() }, uTeduh: { value: new THREE.Color() }, uGunung: { value: new THREE.Color() },
    /** cakrawala diturunkan (radian) untuk tempat yang tinggi; 1 = bulan siang yang pucat tampak di langit. */ uTurun: { value: 0 }, uBulan: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    // selalu sejauh mata memandang, di belakang semua benda
    vertexShader: "varying vec3 vA; void main(){ vA = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 40.0 + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }",
    fragmentShader: `varying vec3 vA; uniform float uT; uniform vec3 uAtas, uBawah, uAwan, uTeduh, uGunung; uniform float uTurun, uBulan;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      // gumpalan: bulatan besar menumpuk, tepinya digerogoti bulatan kecil
      float awan(vec2 p){ float b = n(p * vec2(2.6, 3.4) + 4.0), k = 1.0 - abs(2.0 * n(p * vec2(9.0, 11.0)) - 1.0), c = 1.0 - abs(2.0 * n(p * vec2(23.0, 27.0) + 7.0) - 1.0); return b * 0.66 + k * 0.24 + c * 0.1 - smoothstep(0.5, 1.25, p.y) * 0.3 - smoothstep(0.12, 0.0, p.y) * 0.2; }
      float punggung(float a, float s, float o){ return n(vec2(a * s + o, o)) * 0.62 + n(vec2(a * s * 2.9 + o, o + 3.0)) * 0.27 + n(vec2(a * s * 8.0, o + 9.0)) * 0.11; }
      void main(){
        vec3 d = normalize(vA); vec2 p = floor(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)) + uTurun) * 260.0) / 260.0; p.x += uT * 0.0025;
        vec3 c = mix(uBawah, uAtas, smoothstep(0.0, 0.75, p.y));
        // bulan siang: piringan pucat besar, lautnya sedikit lebih gelap, sisi bawahnya larut di kabut
        if (uBulan > 0.0) { vec2 b = (floor(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)) + uTurun) * 700.0) / 700.0 - vec2(-0.60, 0.13)) / 0.088; float r = length(b); if (r < 1.0) c = mix(c, vec3(1.0, 0.95, 0.86) * (0.86 + 0.2 * n(b * 2.3 + 9.0) + 0.08 * n(b * 7.0)), uBulan * (0.5 + 0.3 * smoothstep(-1.0, 0.8, b.y)) * smoothstep(1.0, 0.97, r)); else c += vec3(0.10, 0.07, 0.04) * uBulan * smoothstep(1.7, 1.0, r); }
        float a = awan(p), t = a - awan(p + vec2(-0.035, 0.05));
        if (a > 0.5) c = mix(uTeduh, uAwan, smoothstep(-0.05, 0.05, t + (a - 0.56) * 0.12) );
        else if (a > 0.47) c = mix(c, uAwan, 0.45);
        // gunung: tiga lapis, yang belakang nyaris sewarna langit, kakinya tenggelam di kabut lembah
        vec2 g = floor(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)) + uTurun) * 900.0) / 900.0;
        for (int i = 0; i < 3; i++) { float k = float(i), puncak = 0.035 - k * 0.062 + (punggung(g.x, 3.4 + k * 1.5, k * 17.0 + 2.0) - 0.5) * (0.17 - k * 0.03), b = puncak - g.y; if (b > 0.0) c = mix(mix(uGunung, uBawah, 0.66 - k * 0.2) * (0.94 + 0.12 * step(0.5, n(g * vec2(60.0, 90.0) + k))), uBawah, smoothstep(0.0, 0.13, b) * 0.62); }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const q = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), m); q.frustumCulled = false; q.renderOrder = -20; q.name = "langit";
  return { mesh: q, u };
}
