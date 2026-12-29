/* ---- src/sim/atlas.js ---- */
'use strict';
/* ===== The atlas =====
   Every year the borders of the world are drawn once more and kept, together with where every settlement stood and how large
   it was, and what everyone talked about that year. In the Almanac the years can be turned back and played like a film. */
const Atlas={
  G:96,S:[],T:{},acc:0,max:180,
  reset(){this.S=[];this.T={};this.acc=0},
  snap(){if(!W||!Folk.tribes||!Folk.tribes.size)return;const y=Folk.year();if(this.S.length&&this.S[this.S.length-1].y===y)return;if(!Polity.own||Polity.own.length!==W.N*W.N)return;const G=this.G,N=W.N,R=[];let l=-1,n=0;for(let j=0;j<G;j++)for(let i=0;i<G;i++){const o=Polity.own[((j+.5)/G*N|0)*N+((i+.5)/G*N|0)]||0;if(o===l)n++;else{if(n)R.push(n,l);l=o;n=1}}R.push(n,l);
    const c=[];for(const t of Folk.tribes.values()){c.push([t.id,+(t.camp.x/N).toFixed(3),+(t.camp.y/N).toFixed(3),t.members.size,t.camp.name]);this.T[t.id]=[t.name,t.color]}const w=War.list.filter(w=>!w.over).map(w=>[w.a,w.b]);
    const ev=Chronicle.list?Chronicle.list.filter(e=>(e.imp||1)>=3&&W.time-(e.at!=null?e.at:e.t)<YEAR).slice(-3).map(e=>e.text):[];this.S.push({y,o:R,c,w,ev,p:Folk.list.filter(p=>!p.risen).length,a:typeof WorldAges!=='undefined'?WorldAges.id:''});
    if(this.S.length>this.max){/* the far past thins out */for(let i=this.S.length-60;i>0;i-=2)this.S.splice(i,1)}},
  grid(s){const A=new Int32Array(this.G*this.G);let k=0;for(let i=0;i<s.o.length;i+=2){A.fill(s.o[i+1],k,k+s.o[i]);k+=s.o[i]}return A},
  tick(sd){this.acc+=sd;if(this.acc>=DAY){this.acc=0;this.snap()}},
};
DV.on('worldReset',()=>Atlas.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes)Atlas.tick(sd)});

;
