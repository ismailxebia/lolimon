/** Kumbara. Delapan tingkat per bahan, sama dengan perender Satwa.
 * Motif menempel pada koordinat tanah liat dan ruas, termasuk saat guci miring. */
import type { Bahan } from "./satwa";

export const cat = {
  batu: { w: ["#261d29","#372933","#493438","#634542","#805f50","#9f8070","#c5a487","#e5ccb0"], tepi: "#201724" },
  besi: { w: ["#241e2b","#372a32","#48353a","#5c4341","#76584e","#927665","#bc9e80","#e7cc9a"], tepi: "#211925" },
  liat: { w: ["#34232b","#483039","#604133","#785236","#916940","#b48a55","#d5ab6d","#edd39a"], tepi: "#30202a" },
  kuningan: { w: ["#37232a","#503431","#735039","#916744","#af8450","#cda163","#e0b97a","#ffe2a4"], tepi: "#382228" },
  bara: { w: ["#631f26","#a13c29","#c54b26","#e46a28","#fb8d32","#ffad46","#ffcf70","#ffeaa2"], tepi: "#772b24", nyala: 0.85 },
  nila: { w: ["#391c3f","#542455","#692e81","#8f48ac","#ae60d2","#d78af3","#f4b9ff","#fff2e9"], tepi: "#301832", nyala: 0.84 },
  api: { w: ["#653e79","#835396","#9863b5","#b97aca","#d888bf","#fa996b","#ffbd69","#ffebaa"], tepi: "#713d88", nyala: 1 },
  arang: { w: ["#191522","#251e29","#30252b","#47343b","#604242","#8b5743","#b87044","#e1a76a"], tepi: "#171421" },
} satisfies Record<string, Bahan>;
export const M = Object.fromEntries(Object.keys(cat).map((k, i) => [k, i])) as Record<keyof typeof cat, number>;
export const P = { polos: 0, guci: 1, ulir: 2, leher: 3, mata: 4, bulu: 5, capit: 6, bara: 7, lidah: 8, percik: 9, ruas: 10 };

/** uA.x napas tungku, y sentakan capit, z terang mata, w redup. */
export const lukis = /* glsl */ `
float butir = ns(floor((L.xy+L.z*vec2(.29,.57))/4.0)*.65);
float kasar = ns((L.xz+L.y*vec2(.39,.27))*.035);
float pijar = uA.x + .09*sin(4.7*uT+L.y*.05);
t = 1.6 + 3.7*c + (butir-.5)*1.18 + (kasar-.5)*1.4 + vI.z;
if (pola==1 || pola==2 || pola==3){
  // Guci putar. Perunggu lebih terang di punggung ukiran, tua di alurnya.
  float a=abs(u), h=v, b = ns(vec2(u*3.,h*.041));
  t=1.86+3.18*c+(b-.5)*1.46+(butir-.5)*.89+vI.z;
  // Kilau di bibir guci dan bayangan di bawah lis.
  if(h>318.) t+=.62*pijar+.62*sin(u*4.2);
  if(h>130. && h<156.)t-=1.24*smoothstep(136.,156.,h);
  if(h<79.)t-=.78;
  if(h>58. && h<152. && b<.28 && butir<.56)t-=.9;
  float kilap=dot(n,normalize(vec3(-.32,.72,.61)));
  t+=smoothstep(.89,.997,kilap)*1.07;
  if(pola==2){
    // Dua belas ukiran menyambung melingkari guci tanpa putus di belakang.
    vec2 q=vec2((fract((u-.785398)*1.90986+.5)-.5)*2.43,(h-198.)/34.);
    float r=length(q), sudut=atan(q.y,q.x);
    float alur=fract(r*1.13+sudut/6.283185+.32)-.5;
    float d=r<.24? r-.136 : (r>.92 ? r-.99 : alur);
    float sisi=q.y*sign(d)+.32*q.x;
    t-=.38;
    if (abs(d)<.076) t-=2.34;
    else if(abs(d)<.225) t+=sisi<0.?1.25:-.48;
    if(abs(q.y)>.91) t-=1.55;
  }
  if(pola==3){
    vec2 q=vec2((fract(u*1.90986+.5)-.5)*4.85,(h-279.)/21.);
    float r=length(q*vec2(1.+q.y*.16,1.));
    t-=.55+smoothstep(291.,315.,h)*1.85;
    if(r<1.2) {m=7.;t=.65;}
    if(r<.87) {m=4.; t=1.7-3.5*q.y-1.35*abs(q.x)+1.85*pijar;}
    if (r>1.2 && r<1.4 && q.y<0.) t+=1.3;
  }
  // Rekahan bercabang. Dua retakan besar berbeda di kiri dan kanan.
  float X=(a-(u>0.?1.17:1.42))*183., Y=h-(u>0.?134.:96.);
  float patah=abs(X-.32*Y-abs(Y+7.)*.22 + (ns(vec2(h*.054,2.))-.5)*15.);
  float belah=abs(Y+13.+.24*X-abs(X-24.)*.52+(ns(vec2(a*9.,1.))-.5)*22.);
  float cabang=abs(X+52.+.18*Y-abs(Y-16.)*.53);
  float d=min(min(patah+.073*abs(Y),belah+.064*abs(X)),cabang+.122*abs(Y-11.)+1.);
  d=min(d,abs(abs(u)-2.56+.045*sin(h*.075))*172.+abs(h-190.)*.069);
  float inti=(max(abs(X-Y*.59)-7.,0.)+max(.71*abs(Y)-3.,0.)+6.*(b-.5))*.208;
  float retak=min(inti,d*.88);
  if(retak<13.) t+=.54+1.17*pijar;
  if(retak<6.) {m=7.;t=.7;}
  if(retak<4.88+pijar*.42) {m=4.;t=4.42-retak*.81+1.85*pijar+butir;}
  if (b<.19 && butir<.32) t-=1.1;
}
if(pola==4){
  // Mata batu kecubung dengan dua pantulan dan sabit cahaya kuning dari bawah.
  float d=length(n.xy-vec2(.04,-.21));
  t=4.86-4.96*d+uA.z+.43*c;
  if(d<.38)t+=.82;
  if(n.y<-.25-.3*abs(n.x)){m=4.; t=6.63-3.45*abs(n.x);}
  if(n.y<-.69-.16*abs(n.x)){m=4.;t=2.57-1.36*n.y;}
  if (length((n.xy-vec2(-.29,.43))*vec2(1.,.89))<.323) {m=4.;t=7.;}
  else if(length(n.xy-vec2(.21,-.18))<.21){m=5.;t=6.;}
  // Kelopak kecubung turun melewati pantulan atas. Sisakan sabit amber
  // di bawah dan satu garis ungu di celah kelopak.
  float batas=1.+1.16*uA.z+.18*n.x*n.x;
  if(uA.z<-.1 && n.y>batas){
    m=5.; t=.52+1.65*c;
    if(n.y<batas+.132)t=3.45;
  }
}
if(pola==5){
  float r=abs(u);
  t=2.25+4.66*(1.-r)+.6*pijar-2.35*v+.38*sin(v*17.);
  if(r>.8)t=1.;
}
if (pola==6) {
  // Kulit basal dengan bara di celahnya.
  vec2 q=vec2(L.z,L.y);
  float celah=abs(q.x-31.-.29*q.y+abs(q.y-9.)*.37+9.*(ns(vec2(q.y*.06,3.))-.5));
  float belahan=abs(q.y-32.+abs(q.x-54.)*.66+14.*(kasar-.5));
  float f=min(celah+.083*abs(q.y),belahan+.11*abs(q.x-32.));
  float lubang=ns((L.zy+L.x*vec2(.39,.24))*.068);
  float atas=smoothstep(-8.,55.,L.y);
  t=2.26+2.08*c+.53*atas+vI.z*.45+(kasar-.5)*1.21+(butir-.5)*.91;
  t+=smoothstep(.925,.996,c)*1.5;
  if(lubang<.21) t-=1.42; else if(lubang<.28 && n.y<.1)t+=.68;
  if(vI.z>.1 && L.z>32. && L.z<121. && L.y>26.){
    float mantel=abs(L.x)+.34*abs(L.z-76.)-.58*L.y;
    if(mantel<4.){m=4.;t=2.09-.063*mantel+uA.y+kasar;}
  }
  if(vI.z>.1 && L.z>-43.){
    if(f<10.) t+=1.;
    if(f<6.3){m=4.;t=4.5+1.65*uA.y-.55*f+butir;}
    if(L.y<0. && L.y>-52. && L.z>57. && n.y<-.29){m=4.;t=1.42-3.1*n.y;}
  }
  if(lubang<.13 && kasar>.51) {m=4.; t=2.6+2.1*pijar;}
}
if (pola==7) {
  t=2.35+1.15*c+1.8*kasar+1.42*uA.y+1.35*n.z+.62*butir;
  if(vI.y==44.) t-=1.42*abs(u)+.7;
  garis=2.;
}
if (pola==8) {
  // Suhu mengikuti pusaran yang naik melintasi semua jaring. Laju lapisan
  // dalam berbeda dari kulit api. Hanya delapan warna pada kisi akhir.
  bool kecil=vI.x==4.;
  vec2 alir=vec2(L.x+.57*L.z,L.y)*(kecil?.044:.026);
  alir.x+=.48*sin(alir.y*2.2-uT*3.75)+.29*cos(alir.y*3.1-uT*4.78);
  float arus=ns(alir*vec2(1.55,.81)-vec2(.15,uT*2.07));
  float pusar=ns(alir*vec2(2.7,1.62)+vec2(arus,-uT*3.2));
  float depan=smoothstep(.35,.99,n.z);
  float panas=v+.37*(arus-.5)+.152*(pusar-.5)+.28*(depan-.69);
  panas+=.14*(pijar-.5)-.31*(1.-smoothstep(.17,.57,n.z));
  if(!kecil){
    float pusat=abs(L.x-12.-16.*sin(4.3*uT-L.y*.056)-.5*max(L.y-44.,0.));
    panas+=.05*(1.-smoothstep(12.,49.,pusat))-.27*smoothstep(39.,98.,pusat);
    panas+=.118*sin(.11*L.x-2.9*alir.y+3.7*uT)*smoothstep(.16,.5,u);
    t=clamp((panas-.06)*6.8,0.,7.);
    if(u>.33) t=max(1.+depan,t);
  } else {
    t=2.15+3.96*panas+uA.y*.36-.98*(1.-depan);
    if(u>.63 && t<3.5) {m=6.;t=5.;}
  }
  garis=0.;
}
if(pola==9){
  float inti=v*n.z;
  t=m==6.?1.+2.*inti:3.6+2.*inti;
  if(inti>.74 && u<.2){m=4.;t=4.+2.1*inti;}
  garis=0.;
}
if(pola==10){
  if(v<.12||v>.88) t-=.88;
  if(vI.y>=60. && vI.y<69.)t+=.58;
  if(vI.y<60. && n.y<.27) t+=.65;
  if(vI.y==40. || vI.y==46.){m=7.;t=3.08+c*3.32+v*.58;}
  if(vI.y==41. || vI.y==47.) t+=.82;
  if(v>.16 && v<.25)t+=.96;
}
if(pola==0 && vI.y==13.) t-=.83;
if(pola==0 && vI.y>=22. && vI.y<=23.) {m=7.;t=5.24+2.18*c;}
if(pola==0 && vI.y>=28. && vI.y<=29.) {m=4.;t=1.7+2.4*c;}
if(pola==0 && vI.y>=14. && vI.y<=15.){m=7.; t=3.6+2.35*c;}
if(pola==0 && vI.y>=18. && vI.y<=19.) t+=.85*smoothstep(.6,.9,c);
if(pola<4 || pola==6 || pola==10) {
  if(n.z<.33) t-=.95;
  if(c>.94 && butir>.72 && pola!=6)t+=.85;
}
t-=uA.w*2.8;
`;

/** Cahaya pantul di kisi akhir, setelah penentuan palet dan garis satu piksel.
 * Hanya bahan berpijar (kanal B pada tekstur bantu Satwa) menjadi sumber.
 * Warna benda dan ketebalan garis tetap dibaca dari piksel terdekat. */
export const pendar = /* glsl */ `
  if(q.y>6 && q.x>=7 && q.x<textureSize(a,0).x-7 && q.y<textureSize(a,0).y-7){
    vec3 cahaya=vec3(0.);
    for(int i=0;i<12;i++){
      ivec2 arah=ivec2[12](ivec2(-2,0),ivec2(2,0),ivec2(0,-2),ivec2(0,2),
        ivec2(-3,-3),ivec2(3,-3),ivec2(-3,3),ivec2(3,3),
        ivec2(-6,0),ivec2(6,0),ivec2(0,-6),ivec2(0,6))[i];
      ivec2 tempat=q+arah;
      float sumber=texelFetch(aux,tempat,0).z;
      vec3 warna=texelFetch(a,tempat,0).rgb;
      cahaya+=warna*sumber*(i<4?.145:i<8?.069:.036);
    }
    float pijar=texelFetch(aux,q,0).z;
    vec3 pantul=floor(sqrt(cahaya)*16.+.5)/16.;
    o.rgb+=pantul*(c.a<.5?.245:.175)*(1.-.48*pijar)*(1.-o.rgb);
  }
`;
