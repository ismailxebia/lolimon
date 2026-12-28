/** Anatomi wujud kawah. Arah gigitan lokal +Z, engsel rahang di belakang taring. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { v } from "./panggung";
import { blobTexture } from "./sprite";
import { RUAS, TulangKaldera } from "./tulangKaldera";

const TAU = 2*Math.PI;
const { smoothstep, lerp } = T.MathUtils;
type Titik = [number,number,number];
const ARANG="#51434a", BAJA="#6c5854", HITAM="#201623", KREM="#dfa775", BATU="#3b303b";

// Palet bertingkat dan tepi gelap seperti pada sprite. Warna di atas satu adalah bara.
function cat() {
  return new T.ShaderMaterial({
    vertexColors:true, side:T.DoubleSide,
    vertexShader:`varying vec3 c,n;
      void main(){
        vec4 P=vec4(position,1.);
        vec3 A=normal;
        #ifdef USE_INSTANCING
          P=instanceMatrix*P;
          A=mat3(instanceMatrix)*A;
        #endif
        c=color;
        n=normalMatrix*A;
        gl_Position=projectionMatrix*modelViewMatrix*P;
      }`,
    fragmentShader:`varying vec3 c,n;
      void main(){
        vec3 N=normalize(n);
        float lampu=dot(N,vec3(-.43,.77,.46));
        float k=.46+.27*floor(4.*clamp(.54+lampu*.53,0.,1.));
        float tepi=1.-abs(N.z);
        vec3 kulit = c*k + vec3(.12,.052,.037)*pow(tepi,3.) + vec3(.049,.021,.01)*max(N.y,0.);
        if(tepi>.93) kulit*=.27;
        gl_FragColor=vec4(c.r>1. ? c:kulit,1.);
      }`,
  });
}

/** Satukan keping tetap menjadi satu geometri per sendi. */
function ukir() {
  const bagian:T.BufferGeometry[]=[];
  function tambah(geo:T.BufferGeometry, warna:string|T.Color){
    const b=geo.index ? geo.toNonIndexed() : geo;
    b.deleteAttribute("uv");
    b.computeVertexNormals();
    const data=new Float32Array(b.attributes.position.count*3);
    const c=new T.Color(warna);
    for(let i=0;i<data.length;i+=3) c.toArray(data,i);
    b.setAttribute("color",new T.BufferAttribute(data,3));
    bagian.push(b);
  }
  function bulat(at:Titik, r:Titik, warna:string|T.Color, rot:Titik=[0,0,0]){
    const geo=new T.SphereGeometry(1,14,9);
    geo.scale(...r).rotateZ(rot[2]).rotateX(rot[0]).rotateY(rot[1]).translate(...at);
    tambah(geo,warna);
  }
  function duri(a:Titik,b:Titik,r:number,s:number,warna:string|T.Color){
    const d=v(...b).sub(v(...a)), tengah=v(...a).lerp(v(...b),0.5);
    const geo=new T.CylinderGeometry(s,r,d.length(),8);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),d.normalize()));
    geo.translate(tengah.x,tengah.y,tengah.z);
    tambah(geo,warna);
  }
  // Profil moncong berpenampang elips, dari tengkuk ke ujung hidung.
  function pelat(irisan:[number,number,number,number][], warna:string){
    const p:number[]=[], idx:number[]=[];
    irisan.forEach(([z,y,w,h],i)=>{
      for(let j=0;j<14;j++){
        const a=TAU*j/14, kotak=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),0.71);
        p.push(w*kotak(Math.cos(a)),y+h*kotak(Math.sin(a)),z);
        const b=i*14+j, c=i*14+(j+1)%14;
        if(i)idx.push(b-14,c-14,c,b-14,c,b);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(p,3)); geo.setIndex(idx);
    tambah(geo,warna);
  }
  const buat=()=>mergeGeometries(bagian);
  return {bulat,duri,pelat,buat};
}

function tengkorak(mat:T.Material) {
  const k=ukir(), j=ukir(), f=ukir(), mata=new T.Color(3.7,0.59,0.024), panas=new T.Color(2.2,0.119,0.012);
  k.pelat([[-.52,.005,.07,.12],[-.34,.012,.36,.27],[-.08,.021,.453,.323],[.17,.006,.404,.262],
    [.36,-.01,.323,.174],[.57,-.045,.247,.124],[.666,-.055,.148,.084],[.682,-.065,0,0]],ARANG);
  k.pelat([[-.25,-.109,.31,.043],[.11,-.168,.398,.064],[.44,-.163,.3,.041],[.62,-.13,.19,.023],[.646,-.128,0,0]],HITAM);
  k.bulat([0,-.195,.22],[.299,.051,.371],"#8c2631");
  k.duri([0,.281,-.28],[0,.235,.23],.147,.068,BAJA);
  k.duri([0,.234,.22],[0,.098,.483],.071,.012,BATU);
  // Rasuk rahang bawah digerakkan sebagai satu bagian bersama lidah.
  j.pelat([[-.19,-.038,0,0],[.03,-.048,.337,.092],[.34,-.099,.349,.095],
    [.59,-.095,.26,.073],[.731,-.05,.14,.052],[.745,-.045,0,0]],KREM);
  j.bulat([0,-.02,.356],[.361,.07,.393],HITAM);
  j.bulat([0,.021,.38],[.293,.057,.327],"#a22c36");
  j.bulat([0,.064,.417],[.115,.026,.261],"#ed4527");
  j.bulat([0,.03,.119],[.218,.058,.14],"#54182a");
  for(const s of [-1,1]){
    // Tanduk berlapis, bilah pelipis dan pipi menyapu ke belakang.
    const tanduk:Titik[]=[[.248*s,.168,-.153],[.342*s,.35,-.236],[.398*s,.518,-.299],
      [.419*s,.658,-.341],[.36*s,.85,-.471]];
    const lebar=[.159,.117,.081,.051,.004];
    for(let i=0;i<4;i++){
      k.duri(tanduk[i],tanduk[i+1],lebar[i],lebar[i+1]*.76, i===3?"#b38465":"#84635a");
      k.bulat(tanduk[i],[lebar[i]*1.03,.037,lebar[i]*1.03],BATU,[0,0,-s*.28]);
    }
    k.duri([s*.36,.04,.03],[s*.62,.2,-.36],.143,.009,BATU);
    k.duri([s*.37,-.061,.012],[s*.59,-.03,-.34],.111,.004,BAJA);
    k.duri([s*.31,-.1,-.03],[s*.49,-.12,-.41],.087,.006,BATU);
    k.duri([s*.181,.158,-.32],[s*.281,.418,-.59],.13,.005,BATU);
    // Pupil vertikal berlapis di bawah pelat alis.
    const mataApi=(z:number,y:number,x:number,w:number,h:number,r:number,col:string|T.Color)=>
      k.bulat([s*x,y,z],[w,h,r],col,[0,s*.99,s*.5]);
    mataApi(.231,.047,.371,.19,.089,.04,HITAM);
    mataApi(.242,.046,.389,.148,.046,.031,panas);
    mataApi(.253,.046,.399,.102,.039,.026,mata);
    mataApi(.253,.048,.419,.017,.046,.015,HITAM);
    mataApi(.269,.062,.425,.009,.014,.009,new T.Color(4,3.1,1.6));
    k.duri([s*.212,.068,.438],[s*.448,.159,.106],.04,.089,BATU);
    k.duri([s*.44,.161,.122],[s*.502,.316,-.13],.087,.005,BAJA);
    k.bulat([s*.139,.035,.6],[.042,.022,.033],HITAM,[-.25,0,s*.39]);
    // Taring utama dan baris gigi kecil mengikuti garis bibir.
    f.duri([s*.178,0,0],[s*.21,-.187,.062],.079,.053,"#fff1cb");
    f.duri([s*.21,-.187,.062],[s*.174,-.409,-.074],.054,.004,"#fff9e2");
    for(let i=0;i<3;i++){
      const x=s*(.242+i*.036), z=.359-i*.098;
      k.duri([x,-.17,z],[x,-.317+i*.023,z-.038],.047,.002,KREM);
      j.duri([x,.011,z+.141],[x,.094,z+.134],.031,.002,"#fff1c9");
    }
    j.duri([s*.024,.08,.56],[s*.077,.066,.808],.022,.004,"#eb3d1e");
  }
  const kepala=new T.Mesh(k.buat(),mat), dagu=new T.Mesh(j.buat(),mat);
  dagu.position.set(0,-.183,-.111);
  const taring=new T.Mesh(f.buat(),mat);
  taring.position.set(0,-.147,.493);
  kepala.add(dagu,taring);
  return {kepala,dagu,taring};
}

// UV memanjang mengikuti nomor ruas sehingga sisik, garis perut dan retakan tak bergeser.
const lingkar = 18;
function kulit() {
  const geo=new T.BufferGeometry(), uv:number[]=[], idx:number[]=[];
  for(let i=0;i<=RUAS;i++) for(let j=0;j<=lingkar;j++){
    uv.push(i/RUAS, j/lingkar-0.5);
    const k=i*(lingkar+1)+j;
    if(i<RUAS && j<lingkar) idx.push(k,k+1,k+lingkar+1,k+1,k+lingkar+2,k+lingkar+1);
  }
  for(const key of ["position","normal"]) {
    geo.setAttribute(key,new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage));
  }
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2)); geo.setIndex(idx);
  const bahan=new T.ShaderMaterial({
    uniforms:{waktu:{value:0}, pijar:{value:0}},
    vertexShader:`varying vec2 p; varying vec3 N; varying float tinggi;
      void main(){tinggi=position.y;p=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p; varying vec3 N; varying float tinggi; uniform float waktu,pijar;
      void main(){
        vec2 g=floor(p*vec2(1280.,144.)) / vec2(1280.,144.);
        float a=abs(g.y), z=g.x;
        vec3 n=normalize(N);
        float tepi=1.-abs(n.z);
        float b=dot(n,vec3(-.48,.67,.55));
        float d=.26+.34*floor(4.*clamp(.5+.51*b,0.,1.));
        // Dua kisi berselang-seling. Tepi tiap sisik menghadap ke ekor.
        vec2 q=vec2(z*79.,g.y*8.);
        vec2 A=fract(q)-.5, B=fract(q+.5)-.5;
        vec2 petak=dot(A,A)<dot(B,B)?A:B;
        float tebal=abs(petak.y)+abs(petak.x)*.89;
        vec3 batu=vec3(.092,.061,.066)*(.95-.78*petak.x);
        if(tebal>.395) batu*=.38;
        else if(tebal>.285 && petak.x<-.08) batu+=vec3(.038,.026,.027);
        if(b>.83 && tebal<.38) batu+=vec3(.055,.041,.032);
        if(a>.329) {
          float ruas=fract(z*62.+.47*cos(a*6.283));
          batu=ruas<.105?vec3(.13,.052,.042):vec3(.51,.263,.134)*(.77+.23*step(.31,ruas));
        }
        vec3 c=batu*d+vec3(.13,.037,.015)*pow(tepi,3.);
        c*=.47+.53*smoothstep(.025,.59,tinggi);
        float v=abs(fract(z*20.-.81*a+.025*sin(a*64.))-.5);
        float gelombang=pow(max(0.,cos(6.283*(z*1.73+waktu*.94))),5.);
        float panas=pijar*(.36+gelombang*.83);
        float w=(.135+.104*panas)*max(0.,1.-a*3.95);
        if(v<w && z<.954) {
          c=mix(vec3(.86,.062,.012),vec3(2.9,1.14,.107),panas*(1.-v/w));
          if(v<w*.31 && panas>.7) c=vec3(3.9,2.12,.31);
        }
        if(tepi>.93) c*=.27;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh=new T.Mesh(geo,bahan);
  mesh.frustumCulled=false;
  return mesh;
}

export class WujudKaldera {
  readonly grup=new T.Group();
  readonly s:TulangKaldera;
  readonly badan=kulit();
  private readonly mat=cat();
  readonly wajah=tengkorak(this.mat);
  private readonly derik:T.Mesh;
  private readonly duri:T.InstancedMesh;
  private readonly bayang=new T.InstancedMesh(
    new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:blobTexture(),color:0x160d19,transparent:true,depthWrite:false,opacity:.27}),
    RUAS/2+1
  );
  private readonly poros=new T.Object3D();
  private readonly atas=v(0,1,0);
  private readonly kanan=v(1,0,0);
  private readonly maju=v(0,0,1);
  private readonly normal=new T.Vector3();
  private readonly basis=new T.Matrix4();
  readonly moncong=new T.Vector3();
  buka=0;
  panas=0;
  constructor(rumah:number, tinggiLawan?:number) {
    this.s=new TulangKaldera(rumah,tinggiLawan);
    const k=ukir(), d=ukir();
    for(let i=0;i<6;i++){
      const r=.237-.022*i;
      k.bulat([0,i*.159,0],[r,.131,r],i%2 ? "#dda560" : "#b57846");
      k.bulat([0,i*.159-.058,0],[r+.004,.039,r+.004],"#704438");
    }
    k.duri([0,.81,0],[0,1.104,0],.097,.008,"#ffe3a2");
    this.derik=new T.Mesh(k.buat(),this.mat);
    d.duri([0,0,0],[0,.239,-.103],.129,.073,BATU);
    d.duri([0,.223,-.092],[0,.435,-.297],.078,.003,BAJA);
    this.duri=new T.InstancedMesh(d.buat(),this.mat,32);
    this.duri.frustumCulled=false;
    this.grup.add(this.badan,this.wajah.kepala,this.derik,this.duri);
    this.grup.traverse(o=>{o.castShadow=true;});
    this.bayang.frustumCulled=false;
    this.grup.add(this.bayang);
  }

  update(t:number) {
    const {s,kanan,atas,maju,normal,poros,badan}=this;
    s.update(t);
    const {kepala,dagu,taring}=this.wajah;
    const p=s.titik, ukuran=s.besar;
    const g=badan.geometry.attributes;
    const u=badan.material.uniforms;
    u.waktu.value=t; u.pijar.value=this.panas;
    // Patokan punggung mengikuti lengkung leher, bahkan ketika ruas tegak lurus.
    // Patokan lantai mencegah sisik perut terbalik saat gulungan terurai.
    const rebah=s.rebah;
    let n=0, bayang=0;
    for(let i=RUAS;i>=0;i--){
      maju.subVectors(p[Math.max(0,i-1)],p[Math.min(i+1,RUAS)]).normalize();
      const ruas=s.leher[i];
      const naik=smoothstep(ruas,0,2.86)*(1-smoothstep(ruas,3.45,5.86))*(1-rebah);
      const turun=smoothstep(ruas,5.92,8.34)*(1-smoothstep(ruas,10.17,11.43))*(1-rebah);
      atas.set(-naik+.18*turun,1-.86*naik-.87*turun,turun-.67*naik);
      kanan.crossVectors(atas,maju).normalize();
      atas.crossVectors(maju,kanan).normalize();
      const k=i/RUAS;
      const r=(.37+.062*Math.sin(k*Math.PI)-.26*smoothstep(k,.72,1))*ukuran;
      for(let j=0;j<=lingkar;j++){
        const a=(j/lingkar-.5)*TAU, q=i*(lingkar+1)+j;
        normal.copy(atas).multiplyScalar(Math.cos(a)).addScaledVector(kanan,Math.sin(a));
        g.normal.setXYZ(q,normal.x,normal.y,normal.z);
        normal.multiplyScalar(r).add(p[i]);
        g.position.setXYZ(q,normal.x,normal.y,normal.z);
      }
      if(i%2===0 && p[i].y<ukuran*2.45){
        const lebar=5.6*r*(1-smoothstep(p[i].y/ukuran,.53,2.45));
        this.basis.makeScale(lebar,1,lebar).setPosition(p[i].x,.023,p[i].z);
        this.bayang.setMatrixAt(bayang++,this.basis);
      }
      if(i>4 && i<154 && i%8===0){
        poros.position.copy(p[i]).addScaledVector(atas,r*.91);
        poros.quaternion.setFromRotationMatrix(this.basis.makeBasis(kanan,atas,maju));
        poros.scale.setScalar(ukuran*lerp(1.23,.46,k));
        poros.updateMatrix(); this.duri.setMatrixAt(n++,poros.matrix);
        if(i<=40) for(const sisi of [-1,1]){
          poros.position.copy(p[i]).addScaledVector(atas,r*.53).addScaledVector(kanan,sisi*r*.68);
          poros.quaternion.setFromRotationMatrix(this.basis);
          poros.rotateZ(-sisi*.93);
          poros.scale.setScalar(ukuran*.82);
          poros.updateMatrix(); this.duri.setMatrixAt(n++,poros.matrix);
        }
      }
    }
    g.position.needsUpdate=true; g.normal.needsUpdate=true;
    this.duri.count=n; this.duri.instanceMatrix.needsUpdate=true;
    this.bayang.count=bayang; this.bayang.instanceMatrix.needsUpdate=true;
    // Kunci sasaran sebelum leher vertikal, saat arah horizontal ruas bisa berbalik.
    const arah=s.depan, lepas=smoothstep(s.pulang,.009,.12);
    const bidik=smoothstep(s.tegak,0,.3)*(1-lepas);
    const angguk=Math.atan2(-arah.y,Math.hypot(arah.x,arah.z));
    const hadap=lerp(-1.57,.16,smoothstep(s.tegak,.04,.95));
    const angkat=.49-.96*Math.sin(Math.PI*s.tegak);
    let sudut=lerp(Math.atan2(arah.x,arah.z),hadap-.32*s.terkam,bidik);
    let tunduk=lerp(angguk,angkat+.88*smoothstep(s.terkam,0,.83),bidik);
    if(s.pulang>.84){
      // Tatapan sudah terkunci ke depan saat sisa tubuh masuk ke gulungan bawah.
      const diam=smoothstep(s.pulang,.84,.887);
      sudut=lerp(sudut<0?sudut+TAU:sudut,2.72,diam);
      tunduk=lerp(tunduk,-.25+.33*smoothstep(s.pulang,.936,1),diam);
    }
    kepala.position.copy(s.kepala);
    kepala.scale.setScalar(ukuran*1.86);
    kepala.rotation.set(tunduk-.13*this.buka,sudut,.052*Math.sin(t*6),"YXZ");
    dagu.rotation.x=this.buka*1.04;
    taring.rotation.x=1.25*(1-smoothstep(this.buka,0,.81));
    this.moncong.set(0,-.18,.6).multiplyScalar(kepala.scale.x).applyQuaternion(kepala.quaternion).add(s.kepala);
    this.derik.position.copy(s.ekor);
    this.derik.scale.setScalar(ukuran);
    normal.subVectors(s.ekor,p[RUAS-3]).normalize();
    normal.y+=1.62;
    normal.x+=.21*Math.sin(t*42);
    this.derik.quaternion.setFromUnitVectors(atas.set(0,1,0),normal.normalize());
  }

  buang(){
    this.grup.removeFromParent();
    this.grup.traverse(m=>{if(m instanceof T.Mesh) m.geometry.dispose();});
    this.duri.dispose();
    this.bayang.dispose(); this.bayang.material.dispose();
    this.mat.dispose();
    this.badan.material.dispose();
  }
}
