/* ---- src/sim/speciate.js ---- */
'use strict';
/* ===== Origin of species =====
   A kind cut in two by water or walls of rock lives two lives. When a part of it has been alone for long, and its land asks
   something else of it (cold, heat, few mouthfuls, no hunters), its body drifts, and one day it is a kind of its own: small
   on small islands, large and shaggy in the cold, long-legged and pale in the heat. It goes on from there by the same rules
   as every other species (Providence.register). */
const Speciate={
  iso:{},acc:0,born:[],YEARS:12,MAX:6,
  reset(){this.iso={};this.acc=0;this.born=[]},
  yearly(){if(laws.eco===0||!Eco.list||this.born.length>=this.MAX||Providence.made.length>=12)return;const G={};for(const a of Eco.list){if(a.dead||a.owner||a.fam||a.sp.fly||a.sp.made||a.sp.cls==='domestic'||a.sp.desert)continue;const r=Eco.region(a.x,a.y);if(r<0)continue;const S=G[a.spId]||(G[a.spId]={});(S[r]||(S[r]=[])).push(a)}
    const seen={};for(const id in G){const R=Object.entries(G[id]).sort((a,b)=>b[1].length-a[1].length);if(R.length<2||R[0][1].length<8)continue;for(const[r,L]of R.slice(1)){if(L.length<5)continue;const k=id+':'+r;seen[k]=1;if(!this.iso[k]){this.iso[k]=W.time;continue}
        const yrs=(W.time-this.iso[k])/YEAR;for(const a of L){/* the drift of a small number, a little every year */const i=Eco.idx(a),T=Env.temp(i,1),d=T<.3?.012:T>.7?-.006:-.01;a.g.size=cl(a.g.size+d,.6,1.4);a.g.speed=cl((a.g.speed||1)+(T>.6?.006:-.003),.7,1.35)}
        if(yrs>=this.YEARS&&Math.random()<.25){this.split(id,L,r);delete this.iso[k];return}}}
    for(const k in this.iso)if(!seen[k]){/* a bad year is not the end of them */const c=k.lastIndexOf(':'),L=G[k.slice(0,c)]&&G[k.slice(0,c)][k.slice(c+1)];if(!L||L.length<2)delete this.iso[k]}},
  split(id,L,r){const B=SPECIES[id];if(!B)return;let T=0,S=0,V=0,x=0,y=0;for(const a of L){T+=Env.temp(Eco.idx(a),1);S+=a.g.size;V+=a.g.speed||1;x+=a.x;y+=a.y}const n=L.length;T/=n;S/=n;V/=n;x/=n;y/=n;const near=Doings.nearest(x,y),b=B.name.toLowerCase(),nm=cap((T<.3?Doings.pick(['shaggy','snow','white-maned']):T>.7?Doings.pick(['dune','pale','long-legged']):S<.97?Doings.pick(['dwarf','island','lesser']):Doings.pick(['island','ringed','dark-backed']))+' '+b);if(Object.values(SPECIES).some(s=>s.name.toLowerCase()===nm.toLowerCase()))return;
    const D={id:'evo_'+(this.born.length+1)+'_'+Math.floor(W.time),name:nm,base:id,size:cl(S*(T<.3?1.12:.88),.7,1.4),speed:cl(V*(T>.7?1.1:1),.8,1.3),fierce:1,cold:T<.3?1:0,heat:T>.7?1:0,tint:T<.3?{c:'#e6ebee',a:.42}:T>.7?{c:'#e0c088',a:.4}:{c:Doings.pick(['#5a4632','#8a5a3a','#6e7a52']),a:.36},at:W.time,evo:1};const s=Providence.register(D);if(!s)return;Providence.made.push(D);for(const a of L){a.spId=D.id;a.sp=s;a.g.size=cl(a.g.size/S,.8,1.2);a.kind=undefined;if(a.group)Eco.leave(a)}Eco.stats.ever[D.id]=1;this.born.push({id:D.id,name:nm,from:id,at:W.time,x,y,n});
    Chronicle.add(null,'Cut off from their kin for generations, the '+Doings.many(b)+' of one land have become something else: the '+nm+'.','discovery',{x,y,imp:5});if(typeof HUD!=='undefined'&&!Warp.on)HUD.toast('A new species',nm+': born of the '+b+', and no longer the same.',{long:1,go:()=>{cam.tx=x*W.K;cam.ty=y*W.K}});return D},
  tick(sd){this.acc+=sd;if(this.acc>=YEAR){this.acc=0;this.yearly()}},
};
DV.on('worldReset',()=>Speciate.reset());
DV.on('simStep',sd=>{if(W&&Env.G)Speciate.tick(sd)});

;
