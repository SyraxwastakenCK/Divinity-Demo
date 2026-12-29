/* ---- src/sim/environment.js ---- */
'use strict';
/* ===== Environment for the ecosystem: food resources, drinking water, temperature, seasons and weather =====
   Food lives in four per-cell fields that animals actually eat down and that regrow over time:
     G grass, B browse (leaves, shrubs), F fruit (berries, nuts, seeds, acorns), I insects.
   Each has a capacity from the habitat and the plants that stand in the cell (berry bushes, oaks, bushes, grass tufts),
   scaled by season and weather. Overgrazed cells (below 12% of capacity) recover much more slowly.
   Seasons and weather use the existing world clock (W.time, DAY, YEAR): there is no second clock. */
const SEASON_AMP=11;   /* how far the seasons swing the warmth of the land (hundredths): deep enough for snow on the plains in a hard winter */
const SEASON_NAMES=['Spring','Summer','Autumn','Winter'];
const seasonAt=()=>Math.floor((((W.time/YEAR)%1+.125)%1)*4);
const hourAt=()=>((W.time%DAY)/DAY*24+6)%24;
const HAB=['water','grass','savanna','forest','taiga','tundra','snow','mountain','desert','wetland','beach','volcanic','oasis','steppe'];
//                    G    B    F    I
const HAB_DESERT=HAB.indexOf('desert'),HAB_OASIS=HAB.indexOf('oasis');
const HAB_CAP={grass:[1,.3,.1,.5],savanna:[.7,.3,.05,.4],forest:[.4,.9,.35,.6],taiga:[.35,.6,.25,.35],tundra:[.3,.2,.1,.15],snow:[.03,.05,0,0],
  steppe:[1.1,.08,.02,.4],mountain:[.25,.35,.05,.15],desert:[.06,.24,.03,.15],oasis:[.3,.35,.12,.45],wetland:[.6,.5,.2,.6],beach:[.1,.05,0,.2],volcanic:[0,0,0,0],water:[0,0,0,0]};
const SEASON_MUL=[[.8,.9,.3,.7],[1,1,.9,1],[.7,.6,1.4,.6],[.42,.5,.12,.12]];   // [season][G,B,F,I]
/* weather: p = chance per season (spring, summer, autumn, winter); dT temperature shift; veg regrowth; thirst; move speed */
const WEATHER={
  clear:{name:'Clear',p:[.45,.45,.45,.45],dT:0,veg:1,thirst:1,move:1},
  rain:{name:'Rain',p:[.35,.15,.3,.05],dT:-.02,veg:1.5,thirst:.75,move:.95},
  storm:{name:'Storm',p:[.15,.12,.15,.1],dT:-.04,veg:1.2,thirst:.8,move:.8,shelter:1},
  snow:{name:'Snow',p:[0,0,.05,.4],dT:-.08,veg:.3,thirst:.9,move:.75},
  drought:{name:'Drought',p:[.05,.15,.05,0],dT:.04,veg:.25,thirst:1.4,move:1},
  heatwave:{name:'Heatwave',p:[0,.13,0,0],dT:.12,veg:.6,thirst:1.7,move:.9}
};
const Env={
  wx:'clear',wxUntil:0,cur:0,
  init(){
    const N=W.N,n=N*N;for(const k of['G','B','F','I','R','Gc','Bc','Fc','Ic','Rc'])this[k]=new Float32Array(n);
    this.hk=new Uint8Array(n);this.Wd=new Uint16Array(n);this.recap(0,0,N-1,N-1);
    const s=seasonAt();for(let i=0;i<n;i++){this.G[i]=this.Gc[i]*SEASON_MUL[s][0];this.B[i]=this.Bc[i]*SEASON_MUL[s][1];this.F[i]=this.Fc[i]*SEASON_MUL[s][2];this.I[i]=this.Ic[i]*SEASON_MUL[s][3];this.R[i]=this.Rc[i]*.9}
    this.waterField();this.wx='clear';this.wxUntil=W.time+DAY*.8;
  },
  habOf(i){
    const{H,Vo,R,sea}=W;if(H[i]<sea)return'water';if(Vo[i]>.15)return'volcanic';if(R[i])return'wetland';
    if(W.oases&&W.oases.length&&oasisNear(i%W.N+.5,(i/W.N|0)+.5))return'oasis';   /* the green ring round a desert pool */
    const b0=bioAt(i,0),b=BIO_BASE[b0];if(b0===9)return'steppe';if(b0===10)return'savanna';if(b0===12)return'taiga';if(b===1)return'beach';if(b===8)return'snow';if(b===6)return'mountain';if(b===5)return'tundra';if(b===4)return'desert';
    const z=Veg.znames[Veg.Z[i]];if(z==='cold'||z==='frost')return b===3?'taiga':'tundra';if(b===3)return'forest';return z==='savanna'?'savanna':'grass';
  },
  /* capacity from habitat + the plants in the cell (deforestation and terrain edits change it) */
  recap(x0,y0,x1,y1){
    const N=W.N;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*N+x,h=this.habOf(i);this.hk[i]=HAB.indexOf(h);const c=HAB_CAP[h];let g=c[0],b=c[1],f=c[2],ins=c[3];
      let rt=0;const pr=Veg.pcell&&Veg.pcell[i];if(pr)for(const t of pr){const df=DV.trees[t.d],id=df.id;f+=df.fruit||0;rt+=df.roots||0;if(df.kind==='plant'&&/assets\/desert\//.test(df.src))b+=.2;   /* thorny desert scrub: what camels browse */   /* prickly pears, mesquite pods; agave hearts and yucca roots */
        if(/berry|rowan/.test(id))f+=.5;else if(/^bush|hedge/.test(id))b+=.2;else if(/grass|clover|pampas/.test(id))g+=.1;else if(/mushroom|amanita|chanterelle/.test(id))f+=.1;else if(/leaf_pile|log|stump|moss/.test(id))ins+=.15}
      const tr=Veg.cell&&Veg.cell[i];if(tr)for(const t of tr){const id=DV.trees[t.d].id;if(DV.trees[t.d].dead){ins+=.06;continue}b+=.12;if(/oak|maple/.test(id))f+=.12;if(id==='blossom')f+=.08;f+=(DV.trees[t.d].fruit||0)*Math.min(1,t.s||1)}   /* dates: a grown palm bears more than a young one */
      this.Gc[i]=Math.min(1.3,g);this.Bc[i]=Math.min(1.5,b);this.Fc[i]=Math.min(1.6,f);this.Ic[i]=Math.min(1.2,ins);
      this.Rc[i]=Math.min(.7,(h==='snow'||h==='desert'||h==='beach'||h==='volcanic'||h==='water'?0:c[0]*.25+c[1]*.3+(h==='wetland'||h==='oasis'?.15:0))+rt);   /* roots and tubers: dug only by people */
      for(const k of['G','B','F','I','R'])this[k][i]=Math.min(this[k][i],this[k+'c'][i]);}
  },
  /* distance (in cells, walking on land) to the nearest fresh water: lakes and rivers, not the salty sea */
  waterField(){const D=this.Wd;this.wjob=null;Slices.all(this.waterRun(D,Big.queue(W.N*W.N)));this.wv=(this.wv||0)+1},
  /* the small rivers dried up or run again: nobody notices it in the same instant, so while the game is watched it is reckoned beside the pictures */
  waterSoon(){if(!Slices.live()||!this.Wd){this.waterField();return}const n=W.N*W.N,D=new Uint16Array(n);this.wjob={W,D,g:this.waterRun(D,new Int32Array(n))}},
  waterGo(){const J=this.wjob;if(!J)return;if(J.W!==W){this.wjob=null;return}if(Warp.on){this.waterField();return}if(!Slices.go(J.g,1.5))return;this.wjob=null;this.Wd=J.D;this.wv=(this.wv||0)+1},
  *waterRun(D,q){
    const{N,H,sea,R}=W,n=N*N;let qh=0,qt=0;D.fill(65535);
    const dry=typeof Disaster!=='undefined'&&Disaster.dryR;for(let i=0;i<n;i++){if(!(i&8191))yield;if((H[i]<sea&&isLake(i))||R[i]&&!(dry&&dry.has(i))){D[i]=0;q[qt++]=i}}
    if(typeof Miracles!=='undefined')for(const sp of Miracles.springs){const i=(sp.y|0)*N+(sp.x|0);if(D[i]!==0){D[i]=0;q[qt++]=i}}   /* healing springs (divine_miracles.js) */
    while(qh<qt){if(!(qh&4095))yield;const i=q[qh++],x=i%N,d=D[i]+1;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]===65535&&H[j]>=sea){D[j]=d;q[qt++]=j}}
  },
  weather(){return laws.weather?WEATHER[this.wx]:WEATHER.clear},
  weatherName(i){const w=this.weather();if(this.wx==='snow'&&i!=null&&this.temp(i,1)>.32)return'Rain';if(this.wx==='rain'&&i!=null&&this.temp(i,1)<.2)return'Snow';return w.name},
  temp(i,noWx){const h=hourAt(),night=h<5||h>21?-.04:0;return W.T[i]+W.so+night+(noWx?0:this.weather().dT)},
  update(dt){
    /* the weather itself is made by the sky (sky.js) */
    // regrow 1/8 of the cells per call (rotating), each with 8x the time step
    const fixed=this._fix&&W.time<this.wxUntil,SV=!fixed&&Sky.ready&&laws.weather?Sky.vm:null,CI=Sky.ci;   /* plants grow by the moisture of their own ground */
    const N=W.N,n=N*N,s=seasonAt(),M=SEASON_MUL[s],wv=fixed?this.weather().veg:1,step=Math.ceil(n/8),a=this.cur,b=Math.min(n,a+step),d=dt*8;
    const F=['G','B','F','I'];
    const ZM=typeof Disaster!=='undefined'&&Disaster.zones.length?Disaster.zmask:null;   /* plants under a disaster's weather grow toward what it allows (disaster.js) */
    for(let k=0;k<4;k++){const X=this[F[k]],C=this[F[k]+'c'],m=M[k]*(k<2?wv:k===2?Math.min(1.2,wv):1);
      for(let i=a;i<b;i++){const cap=C[i];if(!cap)continue;const tgt=cap*m*(ZM&&k<3?ZM[i]:1)*(SV?k<2?SV[CI[i]]:Math.min(1.15,.4+.6*SV[CI[i]]):1),x=X[i];
        X[i]=x<tgt?x+(tgt-x)*Math.min(1,(x<cap*.12?.004:.025)*d):x+(tgt-x)*Math.min(1,.04*d)}}
    /* roots and tubers keep through the winter and regrow slowly once dug out */
    {const X=this.R,C=this.Rc,m=[.9,.8,1,.75][s];for(let i=a;i<b;i++){const cap=C[i];if(!cap)continue;const tgt=cap*m,x=X[i];X[i]=x<tgt?x+(tgt-x)*Math.min(1,(x<cap*.12?.003:.012)*d):x+(tgt-x)*Math.min(1,.03*d)}}
    this.cur=b>=n?0:b;
  },
  /* how much food a diet finds in cell i (0..~1.5) */
  foodAt(i,food){return(food.grass||0)*this.G[i]+(food.browse||0)*this.B[i]+(food.fruit||0)*this.F[i]+(food.insects||0)*this.I[i]+(food.roots||0)*this.R[i]},
  /* eat from cell i: removes food in proportion to preference x availability, returns nutrition gained */
  eat(i,food,amount){
    const parts=[['G','grass'],['B','browse'],['F','fruit'],['I','insects'],['R','roots']];let tot=0;for(const[k,f]of parts)tot+=(food[f]||0)*this[k][i];if(tot<=.001)return 0;
    let got=0;for(const[k,f]of parts){const w=(food[f]||0)*this[k][i];if(!w)continue;const take=Math.min(this[k][i],amount*w/tot);this[k][i]-=take;got+=take*(f==='fruit'?1.4:f==='insects'?1.2:1)}
    return got;
  },
  coverage(){let a=0,c=0;for(let i=0;i<this.G.length;i++){a+=this.G[i]+this.B[i];c+=this.Gc[i]+this.Bc[i]}return c?a/c:0}
};
DV.on('terrainChanged',(x0,y0,x1,y1)=>{if(Env.G)Env.recap(x0-1,y0-1,x1+1,y1+1)});
DV.on('hydroRebuilt',()=>{if(Env.G){Env.waterField();Env.recap(0,0,W.N-1,W.N-1)}});

;
