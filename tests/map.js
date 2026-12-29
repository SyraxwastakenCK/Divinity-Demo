/* the land alone, without a browser: pictures and shares of the biomes. node tests/map.js size type seed,seed,.. out.ppm [gen] */
const fs=require('fs'),vm=require('vm'),path=require('path');const S=f=>fs.readFileSync(path.join(__dirname,'../src',f),'utf8');
const [,,n=576,type='continents',seeds='1,2,3,4',out='/tmp/map.ppm',gen=3]=process.argv;
const code='var DV={on(){},emit(){}},performance={now:()=>Date.now()},document={querySelector(){return null},createElement(){return{}}},window={},localStorage={};class Path2D{lineTo(){}moveTo(){}};'+['core/util.js','core/random.js','core/big.js','content/biomes.js','world/landforms.js','world/planet.js','world/generator.js','world/hydrology.js','world/zones.js','world/props.js'].map(S).join('\n').replace(/^\$\(.*$/gm,'')+
';globalThis.go=(cfg)=>{W=Gen.make(cfg);Hydro.build(false);if(cfg.gen>=2)Land.rivers();Gen.oases();Hydro.build(true);Gen.checkOases();flood();return W};globalThis.X={bioAt:(i)=>bioAt(i,0),BN,Planet,shade};';
const C=vm.createContext({console,Math,Date,Promise,setTimeout,clearTimeout});vm.runInContext(code,C);
const L=seeds.split(','),N=+n,w=N*Math.min(2,L.length),rows=Math.ceil(L.length/2),B=Buffer.alloc(w*N*rows*3);
L.forEach((seed,k)=>{const t=Date.now(),W=C.go({size:N,type,seed,gen:+gen}),cnt={};let land=0;const ox=(k%2)*N,oy=(k>>1)*N;for(let i=0;i<N*N;i++){const b=C.X.bioAt(i),x=i%N,y=i/N|0;let c=C.X.Planet.COL[b];if(b){land++;cnt[C.X.BN[b]]=(cnt[C.X.BN[b]]||0)+1;const s=1-C.X.shade(x,y)*1.1;c=c.map(v=>v*Math.max(.6,Math.min(1.3,s)));if(W.R[i])c=[70,130,180]}else{const d=Math.min(1,(W.sea-W.H[i])*5);c=[62-34*d,128-62*d,170-54*d];if(!W.O[i])c=[90,150,196]}
  const o=((oy+y)*w+ox+x)*3;B[o]=Math.min(255,c[0]);B[o+1]=Math.min(255,c[1]);B[o+2]=Math.min(255,c[2])}
  for(const o of W.oases){const p=((oy+(o.y|0))*w+ox+(o.x|0));for(const d of[0,1,w,w+1,-1,-w])B[(p+d)*3]=20,B[(p+d)*3+1]=220,B[(p+d)*3+2]=200}
  console.log(seed,Date.now()-t+' ms','land '+(land/N/N*100|0)+'%','oases '+W.oases.length,'vol '+W.vol.length,Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/land*100).toFixed(1)).join(', '))});
fs.writeFileSync(out,Buffer.concat([Buffer.from('P6 '+w+' '+N*rows+' 255\n'),B]));
