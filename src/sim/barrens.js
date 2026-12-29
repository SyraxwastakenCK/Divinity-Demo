/* ---- src/sim/barrens.js ---- */
'use strict';
/* ===== Land grazed bare =====
   On the dry plains (steppe, savanna, the edge of the desert) grass that is eaten down faster than it comes back leaves the
   soil open, and the wind takes it. Barrens.D holds for every cell how much is gone (0..255). A bare place bears less grass and
   browse (Env.G, Env.B under a lower lid) and poorer fields (Farm.fert); herds must go further, which strips the next place.
   It mends slowly when it is left alone, faster under rain. Peoples who know the rotation of fields, or have lost their
   pastures once, rest their land: it wears less near them.
   One eighth of the world is looked at every eighth of a day. The map 'Worn land' among the lenses shows it. */
const Barrens={
  D:null,cur:0,acc:0,worn:0,told:{},
  reset(){this.D=null;this.cur=0;this.acc=0;this.worn=0;this.told={}},
  map(){const n=W.N*W.N;if(!(this.D instanceof Uint8Array)||this.D.length!==n)this.D=new Uint8Array(n);return this.D},
  dry(i){const h=HAB[Env.hk[i]];return h==='steppe'||h==='savanna'?1:h==='grass'&&W.M[i]<.42?.6:0},
  step(sd){this.acc+=sd;if(this.acc<DAY/8)return;this.acc%=DAY/8;const D=this.map(),n=D.length,st=Math.ceil(n/8),a=this.cur,b=Math.min(n,a+st),s=seasonAt(),M=SEASON_MUL[s],N=W.N,care=this.keepers();if(!a)this.nw=0;
    for(let i=a;i<b;i++){let v=D[i];const k=this.dry(i);if(!k){if(v)D[i]=v>3?v-3:0;continue}const cap=Env.Gc[i];if(cap<.05)continue;const x=Env.G[i]/(cap*Math.max(.35,M[0])),wet=Sky.ready&&Sky.m?Sky.at(Sky.m,i%N,i/N|0):W.M[i];
      if(s!==3&&x<.34)v+=(.34-x)*30*k*(wet<.35?1.5:wet>.6?.4:1)*(care.length&&this.kept(care,i%N,i/N|0)?.45:1);else if(x>.5||s===3)v-=wet>.5?2.6:1.2;v=v<0?0:v>235?235:v;const r=v|0;D[i]=r+(Math.random()<v-r?1:0);
      if(v>8){const lid=1-.72*v/255,g=cap*lid;if(Env.G[i]>g)Env.G[i]=g;const bb=Env.Bc[i]*(1-.4*v/255);if(Env.B[i]>bb)Env.B[i]=bb;if(v>90)this.nw++}}
    this.cur=b>=n?0:b;if(!this.cur){this.worn=this.nw;this.tell()}},
  keepers(){const L=[];for(const t of Folk.tribes.values())if(Tech.has(t,'rotation')||t.lostGrass)L.push([t.camp.x,t.camp.y,(Polity.radius(t)+4)**2]);return L},
  kept(L,x,y){for(const q of L)if((q[0]-x)**2+(q[1]-y)**2<q[2])return true;return false},
  at(x,y){const D=this.D;if(!D||!D.length)return 0;const N=W.N;return D[Math.max(0,Math.min(N-1,y|0))*N+Math.max(0,Math.min(N-1,x|0))]/255},
  /* what a people sees round its village */
  round(t){const R=Math.min(14,Polity.radius(t)+3),N=W.N;let s=0,n=0;for(let y=Math.max(0,t.camp.y-R|0);y<=Math.min(N-1,t.camp.y+R);y+=2)for(let x=Math.max(0,t.camp.x-R|0);x<=Math.min(N-1,t.camp.x+R);x+=2){const i=y*N+x;if(!this.dry(i))continue;n++;s+=this.D[i]}return n>8?s/n/255:0},
  tell(){for(const t of Folk.tribes.values()){if(!Polity.settled(t))continue;const v=this.round(t);t.bare=Math.round(v*100)/100;const L=this.told[t.id]||0;if(v>.34&&!(W.time-L<YEAR*6)){this.told[t.id]=W.time;t.lostGrass=W.time;const h=Herd.of(t).length;Folk.event(t,'The pastures round '+t.camp.name+' have turned to dust: '+(h>5?'their '+h+' beasts ate the grass faster than it grew':'too many mouths grazed the dry ground')+', and the wind carried the soil away.','economy');if(t.faith)Faith.feel(t,'earth',2,'the grass died round '+t.camp.name)}
      else if(L&&v<.1&&W.time-L>YEAR*2&&t.lostGrass){t.lostGrass=0;this.told[t.id]=0;Folk.event(t,'Grass grows again on the bare ground round '+t.camp.name+': the '+t.name+' had learned to let it rest.','economy')}}}
};
SAVE_MODS.Barrens=[()=>Barrens,'cur acc nw'];
DV.on('worldReset',()=>Barrens.reset());DV.on('simStep',sd=>{if(W&&Env.Gc)Barrens.step(sd)});
{const F0=Farm.fert;Farm.fert=function(x,y){const v=F0.apply(this,arguments);return v&&Barrens.D?v*(1-.5*Barrens.at(x,y)):v}}
LENSES.worn={name:'Worn land',icon:'<path d="M3 18c3-2 6-2 9 0s6 2 9 0M3 13c3-2 6-2 9 0s6 2 9 0"/><path d="M8 8V4M12 9V3M16 8V5"/>',lo:'grass',hi:'bare soil',ramp:[[70,110,70],[150,150,85],[205,160,95],[190,105,60],[120,55,40]],f:(i,x,y)=>cl(Barrens.at(x,y)*1.15),text:'Dry plains that were grazed faster than the grass grew back: the wind takes the soil. It mends when the land is left to rest.'};

;
