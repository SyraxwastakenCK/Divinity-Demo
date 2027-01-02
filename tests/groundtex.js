/* The sharp painted grounds (tools/ground, dist/assets_30.js; GroundTex, Ground.detail). node tests/groundtex.js */
const L=require('./lib.js');let bad=0,n=0;const T=(name,ok,x)=>{n++;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' '+name+(x!==undefined?'  ['+JSON.stringify(x)+']':''))};
(async()=>{const o=await L.open({vp:{width:420,height:420}}),p=o.p;p.setDefaultTimeout(90000);
 await L.world(p,{size:160,type:'pangaea',seed:'11',wildlife:false,humans:false});
 const a=await p.evaluate(()=>{speed=0;const G=GroundTex,hd=G.HD.filter(k=>G.T[k]&&G.T[k].hd&&G.T[k][0].s===512);return{ready:G.ready,hd:hd.length,want:G.HD.length,all:G.NAMES.every(k=>G.T[k]),mb:Object.values(G.T).reduce((s,M)=>s+M.reduce((b,m)=>b+m.d.length,0),0)/1e6}});
 T('every ground is there, the twenty sharp ones in full size, within 26 MB',a.ready&&a.all&&a.hd===a.want&&a.mb<26,a);
 /* the same painting: colours as before */
 const c=await p.evaluate(async()=>{const G=GroundTex,m=()=>Object.fromEntries(G.HD.filter(k=>k!=='rock').map(k=>{const d=G.T[k][G.T[k].length-1].d,s=[0,0,0];for(let i=0;i<d.length;i++)s[i%3]+=d[i]/(d.length/3);return[k,s]}));
   const N=m(),TN=G.T;G.old=true;G.T={};await G.load();const O=m(),old=Object.values(G.T).every(M=>!M.hd&&M[0].s===256);let w=['',0];for(const k in O){const e=Math.max(...O[k].map((v,i)=>Math.abs(v-N[k][i])));if(e>w[1])w=[k,+e.toFixed(1)]}
   /* and without them the game paints as it always did */let ok=true;try{const im=new ImageData(80,80);paintLand(im,80,40,120,40,120,8,8,10,0);ok=im.data.some(v=>v>0);Ground.DT=undefined;Ground.detail();ok=ok&&Ground.hd===0&&!!Ground.DT}catch(e){ok=''+e}
   G.old=false;G.T={};await G.load();Ground.DT=undefined;Ground.detail();return{w,old,ok,hd:Ground.hd}});
 T('the same paintings: no mean colour moved by more than 6 of 255',c.w[1]<=6,c.w);T('without the sharp file the old grounds are used, and nothing breaks',c.old&&c.ok===true&&c.hd===1,c);
 /* seamless: across the edge no greater step than inside (steps under 2 of 255 are the packing of the file, not seen) */
 const e=await p.evaluate(()=>{const R=[];for(const k of GroundTex.HD){const{s:S,d}=GroundTex.T[k][0],st=(ax,at)=>{let s=0;for(let i=0;i<S;i++){const A=ax?(i*S+(at%S))*3:((at%S)*S+i)*3,B=ax?(i*S+((at+1)%S))*3:(((at+1)%S)*S+i)*3;s+=Math.abs(d[A+1]-d[B+1])}return s/S};
   for(const ax of[0,1]){const I=[];for(let q=8;q<S;q+=8)I.push(st(ax,q));I.sort((x,y)=>x-y);R.push([k,ax,+(st(ax,S-1)/Math.max(2,I[I.length-1])).toFixed(2)])}}return R.sort((x,y)=>y[2]-x[2]).slice(0,3)});
 T('they tile without a seam',e[0][2]<1.35,e);
 /* upright on a hill: along the screen the painting runs at one speed, flat or steep */
 const u=await p.evaluate(()=>{TEXD=54;Relief.ensure();let worst=0,steep=0;for(let k=0;k<4000;k++){const x=5+(k*37.77)%(W.N-10),y=5+(k*91.31)%(W.N-10);GroundTex.wx=NaN;GroundTex.s('rock',x,y,2);const v=GroundTex.vv,want=(x+y)*.35355-Relief.lift(x,y);worst=Math.max(worst,Math.abs(v-want));if(GroundTex.sl>.5)steep++}return{worst,steep}});
 T('on every slope the painting stands upright on the screen',u.worst<1e-3&&u.steep>20,u);
 const g=await p.evaluate(async()=>{const r=[];for(const z of[46,22,6]){cam.tx=cam.x=56*W.K;cam.ty=cam.y=100*W.K;cam.tz=cam.z=z/W.K;for(let i=0;i<4;i++)await new Promise(q=>requestAnimationFrame(q));draw();r.push(Ground.gl.getError())}return{r,ok:Ground.ok}});
 T('the shader draws it near and far without an error',g.ok&&g.r.every(v=>v===0),g);
 if(o.errs.length){bad++;console.log('FAIL page errors',o.errs.slice(0,4))}console.log(bad?bad+' of '+n+' failed':'all '+n+' passed');await o.close();process.exit(bad?1:0)})().catch(e=>{console.log('FAIL broke off',e.stack.slice(0,600));process.exit(1)});
