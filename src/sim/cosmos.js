/* ---- src/sim/cosmos.js ---- */
'use strict';
/* ===== The order of the world =====
   Natural laws   what a god may set for a whole world, when it is made or later: how readily people have children, how
                  long they live, how hard sickness and disasters strike, how fast knowledge ripens, how quickly peoples
                  turn to war, how rich the ground is in ores, how far the climate swings. Every value is a multiplier
                  (1: as the world always was); the systems they name read them (Cosmos.k).
   Long climate   under the seasons run slow swings of several decades: warm ages and cold ages, and the dark years after
                  a great eruption or a fallen star. They move the same temperature the seasons move (W.so), so snow
                  lines, biomes, harvests and herds follow by themselves.
   Worn land      ground that is grazed bare or tilled year after year round a settlement slowly dries out; left alone,
                  or under trees, it recovers. A long-settled dry country can turn to desert this way.
   Identity       the world's own name, made from its seed or given by the player. */
const COSMOS_LAWS={
  fertility:{name:'Fertility',lo:'few children',hi:'many children',text:'How readily couples have children.'},
  lifespan:{name:'Length of life',lo:'brief lives',hi:'long lives',min:.6,max:1.8,text:'How many years a body lasts before old age.'},
  sickness:{name:'Sickness',lo:'rare',hi:'rampant',text:'How often fevers and plagues take hold.'},
  knowledge:{name:'Pace of history',lo:'very slow',hi:'swift',min:.2,max:3,text:'How fast knowledge ripens into discoveries and new ages.'},
  war:{name:'Strife',lo:'peaceable',hi:'warlike',min:0,max:2.5,text:'How quickly a quarrel between peoples becomes a war.'},
  calamity:{name:'Calamities',lo:'gentle world',hi:'cruel world',min:0,max:3,text:'How often disasters come of themselves.'},
  riches:{name:'Riches of the earth',lo:'poor ground',hi:'rich ground',min:.3,max:2.5,birth:1,text:'How many veins of metal, coal and salt lie in the ground.'},
  climate:{name:'Swing of the climate',lo:'steady',hi:'ages of ice and heat',min:0,max:2.5,text:'How far the long warm and cold ages swing.'},
};
const COSMOS_LEVEL={gentle:{name:'Gentle',calamity:.5,sickness:.6,war:.6},natural:{name:'Natural'},harsh:{name:'Harsh',calamity:1.5,sickness:1.35,war:1.3,fertility:.9},merciless:{name:'Merciless',calamity:2.2,sickness:1.8,war:1.7,fertility:.8}};
const Cosmos={
  L:{},name:'',level:'natural',dT:0,shock:0,epoch:'',epochAt:0,epochs:[],ero:null,acc:0,yAcc:0,made:0,given:null,
  k(id){const v=this.L[id];return v==null?1:v},
  reset(){this.L={};for(const k in COSMOS_LAWS)this.L[k]=1;this.L.knowledge=.7;   /* a new world ripens slowly: ages take generations */this.level='natural';this.dT=0;this.shock=0;this.epoch='';this.epochAt=0;this.epochs=[];this.ero=null;this.acc=0;this.yAcc=0;this.made=Date.now();
    this.name=this.named(cfg.seed);const g=this.given;if(g){this.given=null;if(g.name)this.name=g.name;if(g.level&&COSMOS_LEVEL[g.level]){this.level=g.level;for(const k in COSMOS_LAWS)if(COSMOS_LEVEL[g.level][k]!=null)this.L[k]=COSMOS_LEVEL[g.level][k]}for(const k in(g.laws||{}))if(COSMOS_LAWS[k])this.L[k]=g.laws[k]}},
  /* a name for the world out of its seed: the same seed is the same world */
  named(seed){try{const L=Lang.make(hashStr('world'+seed)>>>0),n=Lang.place(L,['sea','earth','sky','mountain','river'][hashStr('w'+seed)%5]).name;return n||'Nameless world'}catch(e){return'World '+seed}},
  set(id,v){const D=COSMOS_LAWS[id];if(!D)return;this.L[id]=cl(v,D.min==null?.4:D.min,D.max==null?2:D.max)},
  /* ---------- the long climate ---------- */
  wave(t){const y=t/YEAR,s=(hashStr('clim'+cfg.seed)>>>0)%1000/1000*6.283;return(Math.sin(y/97*6.283+s)*.5+Math.sin(y/43*6.283+s*2.3)*.32+Math.sin(y/19*6.283+s*4.1)*.18)-(Math.sin(s)*.5+Math.sin(s*2.3)*.32+Math.sin(s*4.1)*.18)*Math.exp(-y/30)},   /* a new world starts at its own mean */
  step(sd){this.acc+=sd;if(this.acc<DAY/2)return;const d=this.acc;this.acc=0;this.shock*=Math.pow(.5,d/(YEAR*1.1));if(Math.abs(this.shock)<.002)this.shock=0;
    this.dT=cl(this.wave(W.time)*.05*this.k('climate')+this.shock,-.14,.12);
    const e=this.dT<-.028?'cold':this.dT>.028?'warm':Math.abs(this.dT)<.018?'':this.epoch;if(e!==this.epoch){this.epoch=e;this.epochAt=W.time;this.epochs.push({k:e,at:W.time});if(this.epochs.length>60)this.epochs.shift();
      const s=e==='cold'?'The winters grew longer year by year: a cold age came over the world.':e==='warm'?'The summers grew longer and the snows drew back: a warm age came over the world.':'The climate settled again to what the elders remembered.';
      Folk.event(null,s,'climate');if(typeof History!=='undefined')History.add(null,s,'event')}
    this.yAcc+=d;if(this.yAcc>=YEAR/4){this.yAcc=0;this.wear()}},
  /* dark years after a great eruption or a fallen star */
  dim(v,why){this.shock=cl(this.shock-v,-.1,.1);if(v>.02)Folk.event(null,'Ash and dust veiled the sun after '+why+': the summers will be cold for some years.','climate')},
  epochName(){return this.epoch==='cold'?'a cold age':this.epoch==='warm'?'a warm age':'temperate years'},
  /* ---------- worn land: one season's wear and healing, on blocks of 4x4 cells ---------- */
  E:4,
  wear(){const E=this.E,N=W.N,m=Math.ceil(N/E);if(!this.ero||this.ero.length!==m*m)this.ero=new Float32Array(m*m);const X=this.ero,load=new Float32Array(m*m);
    for(const t of Folk.tribes.values()){if(!(t.camp.kind==='permanent'||t.camp.kind==='village'))continue;const n=t.members.size,r=Math.min(5,2+Math.sqrt(n)*.35)|0,cx=t.camp.x/E|0,cy=t.camp.y/E|0,w=(n/60+(typeof Herd!=='undefined'?Herd.of(t).length/50:0))*(Tech.has(t,'rotation')?.45:1)*(Tech.has(t,'irrigation')?.7:1);
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const xx=cx+x,yy=cy+y;if(xx<0||yy<0||xx>=m||yy>=m)continue;load[yy*m+xx]+=w*Math.max(0,1-Math.hypot(x,y)/(r+1))}}
    let ch=0;for(let y=0;y<m;y++)for(let x=0;x<m;x++){const k=y*m+x,l=load[k];if(!l&&!X[k])continue;const i=Math.min(N-1,y*E+2)*N+Math.min(N-1,x*E+2);if(W.H[i]<W.sea){X[k]=0;continue}
      const dry=W.T[i]>.5&&W.M[i]<.52?1:.25,old=X[k],v=cl(old+(l>.12?l*.0035*dry:0)-(BIO_BASE[W.Bi[i]]===3?.0016:.0009),0,.16),d=v-old;if(Math.abs(d)<1e-5)continue;X[k]=v;
      for(let b=0;b<E;b++)for(let a=0;a<E;a++){const xx=x*E+a,yy=y*E+b;if(xx>=N||yy>=N)continue;const j=yy*N+xx;W.M[j]=cl(W.M[j]-d);if((a+b)%2===0){const nb=bio(j);if(nb!==W.Bi[j]){W.Bi[j]=nb;mark(j);ch++}}}}return ch},
  worn(x,y){const E=this.E,m=Math.ceil(W.N/E);return this.ero?this.ero[(y/E|0)*m+(x/E|0)]||0:0},
};
DV.on('worldReset',()=>Cosmos.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)Cosmos.step(sd)});
{const T=WorldEvents.tectStep;WorldEvents.tectStep=function(dt){return T.call(this,dt*Cosmos.k('calamity'))}}
/* the natural laws at work in the systems they name */
{const S=Urban.sick;Urban.sick=function(t){return S.call(this,t)*Cosmos.k('sickness')};
 const F=Faith.mod;Faith.mod=function(t,k){const v=F.call(this,t,k);return k==='fertility'?v*Cosmos.k('fertility'):v};
 const D=Tech.lore;Tech.lore=function(t,ppl){return D.call(this,t,ppl)*Cosmos.k('knowledge')};
 const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m)m.score+=(Cosmos.k('war')-1)*22;return m&&Cosmos.k('war')<=0?null:m}}

;
