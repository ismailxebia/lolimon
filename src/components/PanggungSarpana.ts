/** urat lava pada alas diganti mengikuti unsur monsternya. */
const URAT: Record<string,Record<string,string>> = { es: { "#ffe17a":"#e6fbff", "#ff6a1a":"#5fd2f2", "#aa4430":"#3a6b98", "#ffbb41":"#c4f2ff", "#dc4c18":"#3f97cc" },
  kaca: { "#ffe17a":"#fff0c4", "#ff6a1a":"#4cc2a8", "#aa4430":"#1f6f78", "#ffbb41":"#fbacb6", "#dc4c18":"#9882d9" } };

/** Studio isometrik, dengan alas basal beruas. Digambar sekali pada kisi piksel sprite. */
export function panggung(w:number, h:number, dasar:number, urat="") {
  const c=document.createElement("canvas");
  c.width=w; c.height=h;
  const x=c.getContext("2d")!;
  const tengah=Math.floor(w/2);
  function blok(a:number,b:number,l:number,t:number,warna:string) {
    x.fillStyle=URAT[urat]?.[warna] ?? warna;
    x.fillRect(Math.round(a),Math.round(b),l,t);
  }
  const gr=x.createRadialGradient(tengah,dasar-52,24,tengah,dasar-52,Math.max(170,w*0.54));
  gr.addColorStop(0,"#343d49"); gr.addColorStop(0.65,"#232c38"); gr.addColorStop(1,"#171d27");
  x.fillStyle=gr; x.fillRect(0,0,w,h);
  for(let i=0;i<w;i++) {
    for(let j=0;j<h;j++) {
      const u=i-tengah, v=j-dasar;
      if(Math.abs(u)+Math.abs(v)*2>205) continue;
      if((u+2*v)%38===0 || (u-2*v)%38===0) blok(i,j,1,1,"#8eabb62a");
    }
  }
  // Kemiringan alas mengikuti sudut kamera saat sprite dirender.
  for(let j=39;j>=-27;j--) for(let i=-78;i<=78;i++) {
    const r=Math.hypot(i,j*2.9);
    const a=Math.atan2(j*2.9,i), q=Math.cos(a*8);
    const depan= Math.sqrt(Math.max(0,74**2-i*i))/2.9;
    let col="";
    if (r<=74) {
      if(r>72.7) col="#18141f";
      else if(r>71.3) col="#756f72";
      else if(Math.abs(r-61)<1.3 || (r>61 && q>0.983)) col=Math.abs(r-61)<0.62 ? "#ffe17a" : "#ff6a1a";
      else if(Math.abs(r-61)<3.4 || (r>61 && q>0.926)) col="#aa4430";
      else if(r>64 && q< -0.98) col="#28252f";
      else col=r>64 ? "#534d59" : r>48 ? "#443e4b" : "#2d2935";
    } else if(j>0 && Math.abs(i)<74 && j<depan+11) {
      const angle=Math.acos(i/74)*8, band=Math.cos(angle);
      if(j>depan+9 || band< -0.978) col="#14121f";
      else if(band>0.989) col="#ffbb41";
      else if(band>0.962) col="#dc4c18";
      else col=j<depan+2 ? "#635968" : band< -0.82 ? "#211c26" : Math.floor(angle/3.14)%2 ? "#37313d" : "#2e2a36";
    }
    if(col) blok(tengah+i,dasar+j,1,1,col);
  }
  return c;
}
