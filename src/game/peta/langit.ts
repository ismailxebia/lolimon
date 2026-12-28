/** LANGIT: kubah biru dengan awan menumpuk berpiksel. Kamera map menunduk, jadi langit terutama terlihat sebagai pantulan di kolam dan kanal;
 *  kalau kameranya diturunkan, di atas hutan tampak punggung gunung berlapis yang makin jauh makin pudar. */
import * as THREE from "three";
import { angin } from "./angin";

export function buatLangit() {
  const u = { uT: angin.uT, uAtas: { value: new THREE.Color() }, uBawah: { value: new THREE.Color() }, uAwan: { value: new THREE.Color() }, uTeduh: { value: new THREE.Color() }, uGunung: { value: new THREE.Color() },
    /** cakrawala diturunkan (radian) untuk tempat yang tinggi; 1 = bulan siang yang pucat tampak di langit. */ uTurun: { value: 0 }, uBulan: { value: 0 },
    /** 1 = langit malam berbintang dengan bulan besar; `uPutar` memutar bintangnya, `uSeret` 0..1 menyeretnya jadi garis lengkung. `uPurnama` = letak bulan malam (mendatar, tinggi, jari-jari). */ uMalam: { value: 0 }, uPutar: { value: 0 }, uSeret: { value: 0 }, uPurnama: { value: new THREE.Vector3(-0.7, 0.185, 0.05) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    // selalu sejauh mata memandang, di belakang semua benda
    vertexShader: "varying vec3 vA; void main(){ vA = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 40.0 + cameraPosition, 1.0); gl_Position = vec4(p.xy, p.w * 0.99999, p.w); }",
    fragmentShader: `varying vec3 vA; uniform float uT; uniform vec3 uAtas, uBawah, uAwan, uTeduh, uGunung; uniform float uTurun, uBulan, uMalam, uPutar, uSeret; uniform vec3 uPurnama;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      // gumpalan: bulatan besar menumpuk, tepinya digerogoti bulatan kecil
      float awan(vec2 p){ float b = n(p * vec2(2.6, 3.4) + 4.0), k = 1.0 - abs(2.0 * n(p * vec2(9.0, 11.0)) - 1.0), c = 1.0 - abs(2.0 * n(p * vec2(23.0, 27.0) + 7.0) - 1.0); return b * 0.66 + k * 0.24 + c * 0.1 - smoothstep(0.5, 1.25, p.y) * 0.3 - smoothstep(0.12, 0.0, p.y) * 0.2; }
      float punggung(float a, float s, float o){ return n(vec2(a * s + o, o)) * 0.62 + n(vec2(a * s * 2.9 + o, o + 3.0)) * 0.27 + n(vec2(a * s * 8.0, o + 9.0)) * 0.11; }
      void main(){
        vec3 d = normalize(vA); vec2 p = floor(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)) + uTurun) * 260.0) / 260.0; p.x += uT * 0.0025;
        vec3 c = mix(uBawah, uAtas, smoothstep(0.0, 0.75, p.y));
        // malam: bintang mengitari satu kutub, dua lapis; saat waktu berputar jejaknya memanjang
        float diBulan = 9.0;
        if (uMalam > 0.0) { vec2 a = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))), q = (floor(a * 860.0) + 0.5) / 860.0 - vec2(-0.9, 0.52); float r = length(q), th = atan(q.y, q.x) + uPutar;
          for (int i = 0; i < 3; i++) { float s = i == 0 ? 52.0 : i == 1 ? 90.0 : 150.0, cincin = floor(r * s), busur = floor(max(3.0, cincin * 2.4)), x = fract(th / 6.28318 + h(vec2(cincin, 5.0 + float(i)))) * busur, k = h(vec2(floor(x), cincin + float(i) * 91.0)), k2 = h(vec2(cincin * 1.7, floor(x) + 13.0));
            // letaknya diacak di dalam petaknya; diam = satu piksel, diseret = garis tipis yang memudar ke ekornya
            float dr = abs(fract(r * s) - 0.2 - 0.6 * k2) / s, panjang = 6.28318 * r / busur, f = fract(x), dx = (f - 0.12) * panjang, titik = step(abs(dx), 0.00062 * (i == 0 && k > 0.95 ? 1.9 : 1.0)), garis = step(0.0, dx) * smoothstep(0.12 + 0.88 * uSeret, 0.0, f) * step(0.01, uSeret);
            float ada = step(0.84, k) * step(dr, i == 0 && k > 0.95 ? 0.0012 : 0.00062) * max(titik, garis * 0.8), kedip = 0.62 + 0.38 * sin(uT * (0.8 + k2 * 2.4) + k * 160.0);
            c += (k2 > 0.82 ? vec3(1.0, 0.84, 0.62) : k2 > 0.4 ? vec3(0.72, 0.86, 1.0) : vec3(0.95, 0.97, 1.0)) * ada * mix(kedip, 1.0, uSeret) * (i == 0 ? 1.25 : i == 1 ? 0.75 : 0.36) * uMalam * smoothstep(0.02, 0.16, a.y); }
          vec2 b = (floor(a * 860.0) + 0.5) / 860.0 - uPurnama.xy; float m = length(b) / uPurnama.z; diBulan = m;
          // halo berundak halus, lalu piringan dengan laut dan kawahnya
          c += vec3(0.15, 0.21, 0.36) * uMalam * (exp(-m * 0.75) * 1.7 + 0.16 * smoothstep(0.05, 0.0, abs(m - 2.35)));
          if (m < 1.0) { vec2 z = b / uPurnama.z; float laut = smoothstep(0.42, 0.7, n(z * 1.7 + 11.3) * 0.7 + n(z * 4.2 + 3.0) * 0.3), kawah = 0.0; for (int i = 0; i < 5; i++) { float fi = float(i); vec2 o = vec2(sin(fi * 2.4 + 0.7), cos(fi * 3.1)) * (0.24 + 0.11 * fi); float e = length(z - o) / (0.09 + 0.022 * mod(fi * 2.0, 3.0)); kawah += e < 0.75 ? -0.07 : e < 1.05 ? 0.09 : 0.0; }
            c = mix(c, vec3(1.2, 1.14, 0.98) * (1.0 - 0.26 * laut + kawah - 0.16 * smoothstep(0.7, 1.0, m)), uMalam); } }
        // bulan siang: piringan pucat besar, lautnya sedikit lebih gelap, sisi bawahnya larut di kabut
        if (uBulan > 0.0) { vec2 b = (floor(vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0)) + uTurun) * 700.0) / 700.0 - vec2(-0.60, 0.13)) / 0.088; float r = length(b); if (r < 1.0) c = mix(c, vec3(1.0, 0.95, 0.86) * (0.86 + 0.2 * n(b * 2.3 + 9.0) + 0.08 * n(b * 7.0)), uBulan * (0.5 + 0.3 * smoothstep(-1.0, 0.8, b.y)) * smoothstep(1.0, 0.97, r)); else c += vec3(0.10, 0.07, 0.04) * uBulan * smoothstep(1.7, 1.0, r); }
        float a = awan(p), t = a - awan(p + vec2(-0.035, 0.05));
        // awan malam: tipis, tersibak di sekitar bulan, tepinya keperakan
        if (uMalam > 0.0) { float tipis = smoothstep(0.44, 0.74, a + (n(p * 30.0) - 0.5) * 0.06) * (1.0 - smoothstep(3.4, 1.3, diBulan)), perak = smoothstep(7.0, 1.6, diBulan); c = mix(c, mix(uTeduh, uAwan, 0.35 + 0.5 * perak + clamp(t * 2.0, -0.2, 0.3)), tipis * 0.6 * uMalam); }
        if (uMalam > 0.5) {}
        else if (a > 0.5) c = mix(uTeduh, uAwan, smoothstep(-0.05, 0.05, t + (a - 0.56) * 0.12) );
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
