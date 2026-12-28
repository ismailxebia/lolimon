/** derau halus untuk shader: acak, nilai, empat oktaf, dan butir film satu piksel layar. */
/** `pw` = pangkat yang aman: di tepi segitiga nilai antara bisa sedikit negatif, dan pow() dari angka negatif merusak seluruh layar lewat bloom. */
export const PW = "float pw(float x, float y){ return pow(max(x, 0.0), y); }";
export const DERAU2 = `${PW} float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fb2(vec2 p){ return n2(p) * 0.53 + n2(p * 2.03 + 17.0) * 0.27 + n2(p * 4.1 + 31.0) * 0.13 + n2(p * 8.3 + 7.0) * 0.07; } float butir(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`;
