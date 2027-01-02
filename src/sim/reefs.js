/* ---- src/sim/reefs.js ---- */
'use strict';
/* ===== Rocks in the sea =====
   Groups of rocks that stand out of the water: belts of skerries off the coasts, reefs far out at sea, and single rocks near the shore. They are really there:
     ships find their way round them (the cells they stand in are closed on the sea chart, Sea.grid); never so that one water is cut off from another
     in a storm a ship that is driven among them strikes, and may be broken on them; a helmsman who no longer minds his course (siren.js) runs straight on them
     the sea is shallow round them and breaks on them (water.js, ocean.js); fish are plentiful there; no pier is built between them
   They come from the seed of the world; worlds saved before them get theirs the first time they are opened, well away from every ship and pier. */
const REEF_ART={"reef_tower":{"w":251,"h":306,"p":[[0.512,0.969,0.725]],"t":"tall","s":3.0},"reef_gate":{"w":323,"h":240,"p":[[0.771,0.806,0.412],[0.215,0.956,0.396]],"t":"arch","s":4.7},"reef_islet":{"w":272,"h":245,"p":[[0.493,0.925,0.945]],"t":"tall","s":3.5},"reef_twins":{"w":248,"h":215,"p":[[0.5,0.933,0.956]],"t":"tall","s":3.3},"reef_flat":{"w":326,"h":154,"p":[[0.357,0.893,0.669],[0.84,0.867,0.169]],"t":"flat","s":3.7},"reef_crag":{"w":232,"h":212,"p":[[0.498,0.946,0.948]],"t":"small","s":2.3},"reef_pillar":{"w":235,"h":276,"p":[[0.404,0.918,0.762]],"t":"tall","s":2.9},"reef_bridge":{"w":342,"h":262,"p":[[0.256,0.95,0.421],[0.77,0.832,0.401]],"t":"arch","s":4.8},"reef_steps":{"w":338,"h":238,"p":[[0.499,0.952,0.941]],"t":"flat","s":4.0},"reef_jag":{"w":316,"h":197,"p":[[0.597,0.931,0.608],[0.726,0.921,0.203],[0.853,0.907,0.158]],"t":"small","s":2.9},"reef_cave":{"w":334,"h":208,"p":[[0.251,0.919,0.506],[0.768,0.792,0.371]],"t":"arch","s":4.5},"reef_surf":{"w":306,"h":200,"p":[[0.497,0.967,0.931]],"t":"small","s":3.0}};
const Reefs={
  list:[],groups:[],shoal:null,ok:0,struck:0,
  reset(){this.list=[];this.groups=[];this.shoal=null;this.ok=0;this.struck=0},
  /* how far the land is (up to m cells) */
  shore(x,y,m){const N=W.N,H=W.H;for(let r=1;r<=m;r++){const n=Math.max(8,r*5);for(let k=0;k<n;k++){const a=k/n*6.283,X=x+Math.cos(a)*r|0,Y=y+Math.sin(a)*r|0;if(X>=0&&Y>=0&&X<N&&Y<N&&H[Y*N+X]>=W.sea)return r}}return m+1},
  sea(x,y){const i=(y|0)*W.N+(x|0);return x>1&&y>1&&x<W.N-1&&y<W.N-1&&W.H[i]<W.sea&&!!W.O[i]},
  /* the ground a rock covers: a line across the picture (on the map it runs from one corner of the view to the other) */
  foot(r,fn){const h=r.w*.4,n=Math.max(1,Math.ceil(h/.5));for(let k=-n;k<=n;k++)fn(r.x+k/n*h*.7071,r.y-k/n*h*.7071)},
  make(){this.reset();if(!W||!W.H||!W.O)return;const N=W.N,R=rng(((typeof cfg!=='undefined'&&+cfg.seed||7)*2654435761^0x5ea)|0),E=Sea.EDGE()+3.5,G=Sea.grid();let wet=0;for(let i=0;i<W.O.length;i+=7)if(W.O[i])wet++;wet*=7;const all=Object.keys(REEF_ART),of=t=>all.filter(k=>REEF_ART[k].t===t),pick=L=>L[R()*L.length|0];
    const plan=[['reef',Math.min(7,Math.round(wet/5600)),13,99],['belt',Math.min(12,Math.round(wet/3000)),4.5,9],['rock',Math.min(34,Math.round(wet/1100)),2.6,4.6]];
    for(const[k,n,d0,d1]of plan)for(let m=0,tr=0;m<n&&tr<n*60;tr++){const x=E+R()*(N-2*E),y=E+R()*(N-2*E);if(!this.sea(x,y))continue;const d=this.shore(x,y,14);if(d<d0||d>d1)continue;if(this.groups.some(g=>Math.hypot(g.x-x,g.y-y)<(k==='rock'&&g.k==='rock'?7:13)))continue;if(G.size[Sea.body(x,y)]<160)continue;
      const L=[],a=R()*3.1416,put=(key,u,v,s)=>{const q={k:key,x:x+Math.cos(a)*u-Math.sin(a)*v,y:y+Math.sin(a)*u+Math.cos(a)*v,w:REEF_ART[key].s*(.82+R()*.36)*(s||1),f:R()<.5?1:0,ph:+(R()*6.28).toFixed(2)};if(!this.sea(q.x,q.y)||Sea.rim(q.x,q.y)<E||L.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<(o.w+q.w)*.34))return;let ok=1;this.foot(q,(X,Y)=>{if(!this.sea(X,Y))ok=0});if(ok)L.push(q)};
      if(k==='reef'){put(pick(R()<.55?of('arch'):of('tall')),0,0,1.1);const n=6+(R()*4|0),t0=R()*6.28,gap=R()*6.28;for(let i=0;i<n;i++){const b=t0+i/n*6.283,e=Math.abs(Math.atan2(Math.sin(b-gap),Math.cos(b-gap)));if(e<.75)continue;/* an opening to the sea */const r=4.2+R()*1.6;put(pick(R()<.4?of('tall'):R()<.6?of('flat'):of('small')),Math.cos(b)*r*1.25,Math.sin(b)*r,.9)}}
      else if(k==='belt'){const n=4+(R()*3|0);for(let i=0;i<n;i++)put(pick(R()<.34?of('tall'):R()<.5?of('flat'):of('small')),(i-(n-1)/2)*2.7+R()-.5,(R()-.5)*3.2,.92)}
      else{put(pick(R()<.4?of('small'):R()<.4?of('flat'):R()<.25?of('arch'):of('tall')),0,0,.85);if(R()<.4)put('reef_crag',2.3,1.3,.7)}
      if(!L.length||k==='reef'&&L.length<4)continue;if(!this.fits(L))continue;m++;const g={id:this.groups.length+1,k,x:+x.toFixed(2),y:+y.toFixed(2),n:L.length,r:k==='reef'?6.5:k==='belt'?5:1.6};this.groups.push(g);for(const q of L){q.g=g.id;q.x=+q.x.toFixed(2);q.y=+q.y.toFixed(2);q.w=+q.w.toFixed(2);this.list.push(q)}}
    this.changed()},
  /* would these rocks cut the water in two? (the chart is tried with them, and put back) */
  fits(L){const G=Sea.grid(),C=new Set();for(const r of L)this.foot(r,(x,y)=>{const g=Sea.cell(x,y);if(G.nav[g])C.add(g)});if(!C.size)return true;const n=G.n,w=[...C];let x0=1e9,x1=0,y0=1e9,y1=0;for(const g of w){x0=Math.min(x0,g%n);x1=Math.max(x1,g%n);y0=Math.min(y0,g/n|0);y1=Math.max(y1,g/n|0)}x0=Math.max(0,x0-3);y0=Math.max(0,y0-3);x1=Math.min(n-1,x1+3);y1=Math.min(n-1,y1+3);
    /* in a window round them: as many separate waters as before */
    const count=t=>{const S=new Set();let c=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const s=y*n+x;if(!G.nav[s]||S.has(s)||t&&C.has(s))continue;c++;const Q=[s];S.add(s);while(Q.length){const g=Q.pop(),X=g%n,Y=g/n|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=X+a,v=Y+b;if(u<x0||v<y0||u>x1||v>y1)continue;const j=v*n+u;if(G.nav[j]&&!S.has(j)&&!(t&&C.has(j))){S.add(j);Q.push(j)}}}}return c};
    return count(1)<=count(0)},
  /* closed on the chart */
  chart(nav){for(const r of this.list)this.foot(r,(x,y)=>{nav[Sea.cell(x,y)]=0})},
  changed(){this.list=this.list.slice();Sea.dirty=1;if(Sea.rich!==undefined)Sea.rich=null;if(typeof Water!=='undefined')Water.dirty=true},
  /* the distance to the land, as the waves see it, and how shallow it is round the rocks */
  coast(D){const N=W.N;this.shoal=null;if(!this.list.length)return;const L=this.shoal=new Uint8Array(N*N).fill(255);for(const r of this.list){const h=r.w*.34,c=.7071;for(let y=Math.max(0,r.y-9|0);y<Math.min(N,r.y+10);y++)for(let x=Math.max(0,r.x-9|0);x<Math.min(N,r.x+10);x++){const dx=x+.5-r.x,dy=y+.5-r.y,u=Math.max(-h,Math.min(h,(dx-dy)*c)),d=Math.hypot(dx-u*c,dy+u*c),i=y*N+x;D[i]=Math.min(D[i],Math.max(0,d-.25));L[i]=Math.min(L[i],d*10)}}},
  near(x,y,r){for(const q of this.list){const dx=x-q.x,dy=y-q.y,d=r+q.w*.35;if(dx*dx+dy*dy<d*d)return q}return null},
  /* the nearest group */
  group(x,y,m,k){let b=null,bd=m||1e9;for(const g of this.groups){if(k&&!k.includes(g.k))continue;const d=Math.hypot(g.x-x,g.y-y);if(d<bd){bd=d;b=g}}return b},
  /* ---------- a ship strikes ---------- */
  strike(s,p,how){if(s.st==='sink'||s.st==='kraken'||s.dead)return false;const q=this.near(s.x,s.y,2.5);s.hp-=p*(1.15-.5*Sea.K(s).sea);s.shake=1;s.v*=.2;this.struck++;if(typeof FX!=='undefined'&&FX.near(s.x,s.y))for(let k=0;k<5;k++)FX.splash(s.x+(Math.random()-.5)*1.6,s.y+(Math.random()-.5),1.5);
    /* thrown back from the rock */if(q){const a=Math.atan2(s.y-q.y,s.x-q.x);for(const r of[1.1,.6]){const x=s.x+Math.cos(a)*r,y=s.y+Math.sin(a)*r;if(Sea.open(x,y)){s.x=x;s.y=y;break}}}
    const t=Folk.tribes.get(s.tribe);if(s.hp<=.05){Sea.sink(s,how||'broken on the rocks');return true}if(t&&(s.rkT==null||W.time-s.rkT>DAY*2))Folk.event(t,'The '+s.name+' struck a rock in the sea and sprang a leak.','sea');s.rkT=W.time;s.path=null;return true},
  /* an old world or a new one: nothing stands where ships lie or piers are */
  settle(){this.ok=1;const B=[];for(const s of Sea.ships)if(!s.dead)B.push([s.x,s.y,7]);for(const b of Settle.list)if(b.pier)B.push([b.pier.x+b.pier.dx*4,b.pier.y+b.pier.dy*4,8]);if(Folk.tribes)for(const t of Folk.tribes.values()){if(t.yard)B.push([t.yard.x,t.yard.y,8]);const p=t.pierS&&t.pierS.p;if(p)B.push([p.x+p.dx*4,p.y+p.dy*4,7])}
    if(typeof Pirates!=='undefined'&&Pirates.list)for(const g of Pirates.list)if(g&&g.base)B.push([g.base.x,g.base.y,12]);const n=this.list.length;this.list=this.list.filter(r=>!B.some(b=>Math.hypot(b[0]-r.x,b[1]-r.y)<b[2]));if(this.list.length!==n){this.groups=this.groups.filter(g=>(g.n=this.list.filter(r=>r.g===g.id).length)>0);this.changed()}},
};
DV.on('worldBuilt',()=>{try{Reefs.make()}catch(e){console.warn('Reefs',e);Reefs.reset()}if(typeof Shorefolk!=='undefined')Shorefolk.G=null});   /* the map of the shores is drawn anew with the rocks */
DV.on('terrainChanged',()=>{if(!Reefs.list.length||!W||!W.H)return;const n=Reefs.list.length,L=Reefs.list.filter(r=>W.H[(r.y|0)*W.N+(r.x|0)]<W.sea);if(L.length!==n){Reefs.list=L;Reefs.groups=Reefs.groups.filter(g=>L.some(r=>r.g===g.id));Reefs.changed()}});   /* the land rose: they are part of it now */
{const G0=Sea.grid;Sea.grid=function(){if(this.G&&this.G.rk!==Reefs.list)this.dirty=1;const G=G0.apply(this,arguments);G.rk=Reefs.list;return G};
 const T0=Sea.tick;Sea.tick=function(dt){if(!Reefs.ok&&dt>0)Reefs.settle();return T0.apply(this,arguments)};
 /* a storm among the rocks */
 const S0=Sea.weather;Sea.weather=function(t,s,dt){const r=S0.apply(this,arguments);if(s.st==='sink'||s.dead||!Reefs.list.length||!Env.weatherAt(Eco.idx(s)).shelter)return r;if(s.st!=='moored'&&Math.random()<dt*.05*(1.1-this.K(s).sea)&&Reefs.near(s.x,s.y,1.5))Reefs.strike(s,.16+Math.random()*.3,'driven on the rocks in a storm and lost');return r};
}
SAVE_MODS.Reefs=[()=>Reefs,'shoal'];
