/* ---- src/sim/forest.js ---- */
'use strict';
/* ===== The living forest =====
   A tree is not scenery. Each one grows from sapling to old age over the years (faster on moist ground), old ones fall,
   droughts and browsing herds take the young ones, and grown trees seed new ones round them in spring and autumn where
   there is light, soil and no one's hearth, field or path. So a clearing cut for a village closes again when the
   village has gone, a burnt slope is green with saplings after some years, and a wood grazed by too many deer grows
   old without heirs. One pass over all trees takes a day; the plants' food (Env) follows what stands in the cell. */
const Forest={
  cur:0,acc:0,births:0,deaths:0,base:0,
  reset(){this.cur=0;this.acc=0;this.births=0;this.deaths=0;this.base=this.count();this.nT=null;this.dr=0},
  count(){let n=0;if(W&&W.veg&&W.veg.chunks)for(const c of W.veg.chunks)for(const t of c.trees)if(!t.prop&&!DV.trees[t.d].prop)n++;return n},
  /* how many trees stand now (counted afresh twice a day). What the axe takes leaves room for the young again: until V94 the
     wood remembered only its own births and deaths, and a world of villages went bare within a hundred years */
  now(){if(this.nT==null||W.time-this.nT>DAY*.5||W.time<this.nT){this.nT=W.time;this.nN=this.count()}return this.nN},
  /* seeds carried far by birds and the wind: bare land with no tree near finds its way back to wood */
  drift(dt){this.dr=(this.dr||0)+dt*Math.max(0,this.base-this.now())/DAY*.014;const V=W.veg,N=W.N;let g=0;while(this.dr>=1&&g++<40){const x=2+Math.random()*(N-4),y=2+Math.random()*(N-4),j=(y|0)*N+(x|0),z=V.Z[j],pk=z&&V.pick[z];if(!pk||V.D[j]<.05||W.H[j]<W.sea+.016)continue;let u=Math.random()*pk.total,k=0;while(pk.cum[k]<u)k++;const def=DV.trees[pk.ids[k]];if(def.prop||def.dead||def.under)continue;if(this.seed({x,y,d:pk.ids[k]}))this.dr--}if(this.dr>3)this.dr=3},
  moist(x,y){return Sky.ready?cl(Sky.at(Sky.m,x,y)/Math.max(.08,Sky.at(Sky.mn[seasonAt()],x,y)),.3,1.5):1},
  step(dt){if(laws.eco===0||!W.veg||!W.veg.chunks)return;this.acc+=dt;if(this.base&&seasonAt()!==3)this.drift(dt);const V=W.veg,n=V.chunks.length,k=Math.floor(this.acc/DAY*n);if(k<1)return;this.acc-=k*DAY/n;for(let q=0;q<Math.min(k,60);q++){this.cur=(this.cur+1)%n;this.day(V.chunks[this.cur])}},
  /* a day in the life of the trees of one 16x16 piece of land */
  day(ch){const L=ch.trees;if(!L.length)return;const s=seasonAt(),V=W.veg;let moved=0,gone=null,seeds=null;const m=this.moist(L[0].x,L[0].y);
    for(const t of L){const d=DV.trees[t.d];if(t.prop||d.prop||t.dead||d.dead||d.under)continue;
      if(t.s<1.02){if(s!==3){const g=(t.s<.6?.03:.042)*m*(t.cop?2.1:1);   /* shoots from an old root grow twice as fast */t.s=Math.min(1.02,t.s+g);if(t.s-(t.ds||(t.ds=t.s-g))>.05){t.ds=t.s;t.w=d.w*t.s;moved=1}}
        if(t.s<.6&&!t.cop&&Math.random()<.012+(m<.6?.05:0)+(Env.B[(t.y|0)*W.N+(t.x|0)]<.08?.03:0)){(gone||(gone=[])).push(t);continue}}   /* a sapling dies of thirst, or is eaten bare */
      else{if(t.s<1.32&&s!==3)t.s+=.0035*m;if(t.s>1.2&&Math.random()<.0035*(t.s>1.3?2.2:1)*(m<.5?3:1)){(gone||(gone=[])).push(t);continue}
        if((s===0||s===2)&&Math.random()<.055*m)(seeds||(seeds=[])).push(t)}
      const st=t.s<.62?0:t.s<.9?1:t.s<1.12?2:3;if(st!==t.st)t.st=st}
    if(gone)for(const t of gone){Settle.fell(t);Settle.felled--;this.deaths++;Env.recap(t.x|0,t.y|0,t.x|0,t.y|0)}
    if(seeds)for(const t of seeds)for(let k=0;k<4;k++)if(this.seed(t))break;
    if(moved)ch.ver++},
  seed(t){const N=W.N,V=W.veg,def0=DV.trees[t.d],a=Math.random()*6.283,r=.8+Math.random()*Math.random()*4.2,x=t.x+Math.cos(a)*r,y=t.y+Math.sin(a)*r;if(x<1||y<1||x>=N-1||y>=N-1)return false;const j=(y|0)*N+(x|0),z=V.Z[j],pk=z&&V.pick[z];if(!pk||V.D[j]<.03||W.H[j]<W.sea+.016)return false;
    if(this.now()>=this.base*1.12)return false;   /* the wood is as full as the land lets it be */
    let ti=t.d;if(!pk.ids.includes(t.d)){let u=Math.random()*pk.total,k=0;while(pk.cum[k]<u)k++;ti=pk.ids[k]}const def=DV.trees[ti];if(def.prop||def.dead)return false;
    const sm=V.sample(x,y);if(sm.rv>.14||sm.vo>.06||Hydro.at(x,y)>.01)return false;if(Disaster.scar&&Disaster.scar.has(j)&&Math.random()<.6)return false;
    if(typeof Settle!=='undefined'&&Settle.blocks(x,y,def.h*.5)||typeof Trails!=='undefined'&&(Trails.onPath(x,y)||Trails.at(x,y)>6))return false;if(Settle.list.some(b=>b.kind==='field'&&Math.abs(b.x-x)<2.4&&Math.abs(b.y-.8-y)<2))return false;
    const s=.42+Math.random()*.06,w=def.w*s;if(V.crowded(x,y,def.w*.8,.3+.15*(1-V.D[j])))return false;
    const rot=(Math.random()-.5)*.09,n={x,y,d:ti,w,s,st:0,r:rot,cs:Math.cos(rot),sn:Math.sin(rot),f:Math.random()<.5?-1:1,v:Math.random()*8|0,ph:Math.random()*6.283,u:Math.random(),dead:0,ds:s};
    (V.cell[j]||(V.cell[j]=[])).push(n);const c=V.chunkOf(x|0,y|0);c.trees.push(n);c.ver++;c.sorted=false;this.births++;Env.recap(x|0,y|0,x|0,y|0);return true},
};
DV.on('worldBuilt',()=>Forest.reset());DV.on('simStep',dt=>{if(W&&Env.G)Forest.step(dt)});

;
