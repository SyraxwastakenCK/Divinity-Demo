/* ---- src/render/trails.js ---- */
'use strict';
/* ===== Paths worn by feet =====
   Every step a tribe's people take near their camp wears the ground a little (a traffic map at 4 x 4 per cell).
   Where many feet pass, between the homes and the fire, down to the water, out to the fields and the woodpile, the grass
   gives way to bare earth and a path appears; paths nobody uses grow over again. A village also lays out its streets
   from the square towards the water, the fields and the woods (see Layout in src/sim/camplife.js).
   Drawn as one soft layer over the land, under everything that stands on it. */
const Trails={
  R:4,Q:64,T:null,dirty:[],mk:null,cv:null,acc:0,
  /* T: how worn the ground is, in squares of 64 x 64 points that exist only where somebody has walked; RD, RP: roads and paving */
  reset(){const N=W.N,R=this.R=N>720?3:4,M=N*R;this.nq=Math.ceil(M/64);this.T=new Array(this.nq*this.nq).fill(null);this.RD=new Uint8Array(M*M);this.RP=new Uint8Array(M*M);if(this.cv)this.cv.shut();this.cv=new Sparse(N,R);this.mk=new Uint8Array(this.nq*this.nq);this.dirty=[];this.full=1},
  /* the squares to paint again: each only once in the list */
  soil(k){const M=W.N*this.R,s=((k/M|0)>>6)*this.nq+(k%M>>6);if(!this.mk[s]){this.mk[s]=1;this.dirty.push(s)}},
  clean(){this.mk.fill(0);this.dirty.length=0},
  /* the wear at a point (k: its number in the whole map) */
  worn(k){const M=W.N*this.R,x=k%M,y=k/M|0,P=this.T&&this.T[(y>>6)*this.nq+(x>>6)];return P?P[(y&63)<<6|x&63]:0},
  wear(k,v){const M=W.N*this.R,x=k%M,y=k/M|0,s=(y>>6)*this.nq+(x>>6);(this.T[s]||(this.T[s]=new Float32Array(4096)))[(y&63)<<6|x&63]=v},
  at(x,y){const R=this.R;return this.worn(((y*R)|0)*W.N*R+((x*R)|0))},
  /* for the save: [steps to the next worn point, its wear, ...] */
  packT(){const M=W.N*this.R,L=[];this.T.forEach((P,s)=>{if(!P)return;const x0=s%this.nq<<6,y0=(s/this.nq|0)<<6;for(let i=0;i<4096;i++)if(P[i]>.4)L.push([(y0+(i>>6))*M+x0+(i&63),P[i]])});L.sort((a,b)=>a[0]-b[0]);const o=[];let l=0;for(const[k,v]of L){o.push(k-l,+v.toFixed(1));l=k}return o},
  unpackT(a){this.T.fill(null);let l=0;for(let i=0;i<a.length;i+=2){l+=a[i];this.wear(l,a[i+1])}},
  add(x,y,v){const R=this.R,M=W.N*R,ix=(x*R)|0,iy=(y*R)|0;if(ix<1||iy<1||ix>=M-1||iy>=M-1)return;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=(iy+dy)*M+ix+dx,w=dx||dy?(dx&&dy?.08:.3):1;this.wear(k,Math.min(60,this.worn(k)+v*w));if(!this.full)this.soil(k)}},
  /* a person's step near their camp */
  step(p,len){if(!this.T)return;if(p.trade&&typeof Roads!=='undefined')Roads.trace(p);const t=Folk.tribes.get(p.tribe);if(!t)return;const d2=(p.x-t.camp.x)**2+(p.y-t.camp.y)**2;if(d2>26*26)return;this.add(p.x,p.y+.05,len*2.2*(p.carry>0?1.5:1))},
  /* a road (roads.js): worn for good, never growing over; paved between stone-building villages */
  road(x,y,paved){const R=this.RD;if(!R)return;const M=W.N*this.R,ix=(x*this.R)|0,iy=(y*this.R)|0;if(ix<1||iy<1||ix>=M-1||iy>=M-1)return;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=(iy+dy)*M+ix+dx,v=dx||dy?(dx&&dy?5:9):14;if(R[k]<v){R[k]=v;this.soil(k)}if(paved&&!(dx&&dy))this.RP[k]=1}},
  /* streets of a village: worn in from the start */
  streets(t){return;if(t.streets===t.camp.since||typeof Layout==='undefined')return;t.streets=t.camp.since;const L=Layout.orient(t),c=t.camp;
    for(const a of L.style==='river'?[L.water+Math.PI/2,L.water-Math.PI/2,L.water+Math.PI,L.soil]:[L.water,L.soil,L.wood,L.water+Math.PI]){const ux=Math.cos(a),uy=Math.sin(a)*.75,n=Math.hypot(ux,uy);for(let s=1.2;s<11;s+=.12){const x=c.x+ux/n*s,y=c.y+uy/n*s;if(!Folk.ok(x,y)||Eco.Wet[Eco.idx({x,y})])break;this.add(x,y,1.2+Math.random()*.6)}}},
  /* paths nobody uses grow over (every few hours) */
  decay(){if(!this.T)return;const T=this.T;for(let s=0;s<T.length;s++){const P=T[s];if(!P)continue;let any=0,see=0;for(let k=0;k<4096;k++){const v=P[k];if(v>0){const n=v*.997;P[k]=n<.05?0:n;if(n>=.05)any=1;if(v>=2&&v<17&&(n<2||(n*4|0)!==(v*4|0)))see=1}}if(!any)T[s]=null;if((see||!any)&&!this.mk[s]){this.mk[s]=1;this.dirty.push(s)}}},   /* repainted only where the eye could tell */
  /* only the 64 x 64 squares that changed */
  paint(){const M=W.N*this.R,R=this.R,N=W.N,RR=this.RD,RP=this.RP,q=this.nq,E=64;let Q=this.dirty;
    if(this.full){this.cv.clear();const S=new Set();this.T.forEach((P,s)=>{if(P)S.add(s)});for(let k=0;k<RR.length;k++)if(RR[k]>=2)S.add(((k/M|0)>>6)*q+(k%M>>6));Q=[...S]}
    const im=this.im||(this.im=new ImageData(E,E)),P=im.data;
    for(const s of Q){const x0=s%q*E,y0=(s/q|0)*E,T=this.T[s],w=Math.min(E,M-x0),h=Math.min(E,M-y0);P.fill(0);let any=0;
      for(let b=0;b<h;b++)for(let c=0;c<w;c++){const x=x0+c,y=y0+b,k=y*M+x,tv=T?T[b<<6|c]:0,rv=RR[k],v=Math.max(tv,rv);if(v<2)continue;
        const i=((y/R)|0)*N+((x/R)|0);if(W.H[i]<W.sea||Eco.Wet&&Eco.Wet[i])continue;   /* only well-trodden ground, never in the water */
        const o=(b<<6|c)*4,hb=HAB[Env.hk[i]],snow=hb==='snow'||hb==='tundra',sand=hb==='desert'||hb==='beach',n=((x*73856093^y*19349663)>>>0)%100/100;   /* ragged edges */
        const a=cl((v-2)/14)*(.62+.25*n);if(rv>=tv&&RP[k]){P[o]=138;P[o+1]=132;P[o+2]=122}else{P[o]=snow?150:sand?168:112;P[o+1]=snow?140:sand?140:88;P[o+2]=snow?132:sand?102:60}P[o+3]=a*230;if(P[o+3])any=1}
      this.cv.put(im,x0,y0,!any)}
    this.clean();this.full=0},
  draw(){if(!this.T||!W)return;this.acc=(this.acc||0)+1;if(this.dirty.length&&(Ground.pass||this.acc%15===0)||this.full)this.paint();   /* the ground picture is painted only now and then (relief.js): what is new goes into it each time */
    wt();ctx.imageSmoothingEnabled=true;ctx.globalAlpha=1;this.cv.draw(ctx,W.K,Ground.pass&&Ground.R||Iso.view(1))},
};
/* ===== The path network =====
   Paths are laid tile by tile, one map cell per tile, with the footpath tiles of the path sheet (tools/pathtiles.py
   turns the isometric tiles into flat top-down ones: straight, bend, T, crossing, plaza, dead end, forest trail,
   stepping stones). A tribe's network grows like a real one: it starts at the hearth plaza; in a village the streets
   are laid first; then, from the nearest place outwards, every door, the water, each field and the sacred places is
   joined to the network by the cheapest way (a search over the cells): along paths that are already there, around
   houses and fields, over gentle ground, across a stream only where it is narrow (a plank bridge, or stepping stones
   over a single wet cell), with as few turns as possible. Every cell knows which of its four sides it is joined on,
   and that picks the tile and its turn. Paths are drawn on the ground, under everything that stands. */
Trails.TILE={};{const rot=(m,r)=>{for(let k=0;k<r;k++)m=((m<<1)|(m>>3))&15;return m};
  for(const[m,k]of[[5,'I'],[6,'L'],[7,'T'],[15,'X'],[4,'E']])for(let r=0;r<4;r++){const q=rot(m,r);if(!Trails.TILE[q])Trails.TILE[q]=[k,r]}}
const NB=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];   /* N E S W: dx, dy, bit */
const NB8=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]],ANG8=NB8.map(([x,y])=>Math.atan2(y,x)),TURN8=ANG8.flatMap(a=>ANG8.map(b=>{const tq=b-a,tn=Math.abs(Math.atan2(Math.sin(tq),Math.cos(tq)));return tn>1.6?1.6:tn>.8?.5:tn>.1?.12:0}));   /* and the diagonals */
Trails.keyOf=function(t,done,L){return done.length+':'+t.camp.since+':'+t.camp.kind+':'+(L&&L.style)+':'+(W.brv||0)+(typeof Streets!=='undefined'&&Streets.plan(t)?':'+t.street.rev+':'+(t.fort?t.fort.since+(t.fort.done?'d':''):0):'')};
Trails.base=t=>[Settle.of(t).filter(b=>b.done||b.kind==='field'),typeof Layout!=='undefined'?Layout.orient(t):null];
Trails.old=function(t){return!t.net||t.netKey!==this.keyOf(t,...this.base(t))};
Trails.net=function(t){return this.old(t)?Slices.all(this.netRun(t)):t.net};
/* worked out a slice at a time while the game is played (see Trails.go): in a town the search for all its ways took a tenth of a second */
Trails.netRun=function*(t){
  const[done,L]=this.base(t),key=this.keyOf(t,done,L);let ops=0;
  const c=t.camp,cx0=c.x,cy0=c.y,since=c.since,N=W.N,RAD=typeof Streets!=='undefined'&&Streets.has(t)?25:16,D=RAD*2+1,x0=(c.x|0)-RAD,y0=(c.y|0)-RAD,DD=D*D,INF=1e9;
  const cost=new Float32Array(DD),gl=k=>{const gx=x0+k%D,gy=y0+(k/D|0);return gx<1||gy<1||gx>=N-1||gy>=N-1?-1:gy*N+gx};
  for(let k=0;k<DD;k++){const i=gl(k);if(i<0||W.H[i]<W.sea||W.Vo&&W.Vo[i]>=.5){cost[k]=INF*2;continue}
    let v=1;if(Eco.Deep&&Eco.Deep[i]&&!Eco.BR[i]){cost[k]=INF;continue}if(Eco.BR&&Eco.BR[i])v=1.2;else if(Eco.Wet&&Eco.Wet[i])v=4;   /* deep water only on a bridge; shallow water is forded */if(Eco.Ac&&Eco.Ac[i]>=2)v+=1.6;const tr=W.veg&&W.veg.cell[i];if(tr&&tr.some(q=>!DV.trees[q.d].prop))v+=.5;cost[k]=v}
  const block=(xa,xb,ya,yb)=>{for(let gy=Math.floor(ya);gy<=Math.floor(yb);gy++)for(let gx=Math.floor(xa);gx<=Math.floor(xb);gx++){const lx=gx-x0,ly=gy-y0;if(lx<0||ly<0||lx>=D||ly>=D)continue;
    if(gx+.5>xa&&gx+.5<xb&&gy+.5>ya&&gy+.5<yb)cost[ly*D+lx]=INF}};
  for(const b of Settle.list){if(Math.abs(b.x-c.x)>RAD+4||Math.abs(b.y-c.y)>RAD+4||b.item||b.kind==='bridge')continue;
    if(b.kind==='field'){block(b.x-1.25,b.x+1.25,b.y-1.7,b.y+.05);continue}const f=Settle.wide(b);block(b.x-f*.36,b.x+f*.36,b.y-f*.45,b.y-.08)}
  /* the search walks in eight directions (never cutting the corner of a house), with a price on every turn: paths
     come out as people make them, the shortest comfortable way, not a grid */
  const inNet=new Uint8Array(DD),hk=(c.y-y0|0)*D+(c.x-x0|0);inNet[hk]=1;cost[hk]=1;
  const adj=new Map(),link=(a,b)=>{if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a)};
  const par=new Int32Array(DD).fill(-1),routes=[];
  const dist=new Float32Array(DD*8),prev=new Int32Array(DD*8);let HD=new Float64Array(4096),HS=new Int32Array(4096),hn=0,ps=0;
  const push=(d,s)=>{if(hn===HD.length){const a=new Float64Array(hn*2),b=new Int32Array(hn*2);a.set(HD);b.set(HS);HD=a;HS=b}let i=hn++;while(i>0){const p=(i-1)>>1;if(HD[p]<=d)break;HD[i]=HD[p];HS[i]=HS[p];i=p}HD[i]=d;HS[i]=s};
  const pop=()=>{const top=HD[0];ps=HS[0];hn--;if(hn){const d=HD[hn],s=HS[hn];let i=0;for(;;){const l=2*i+1,r=l+1;let m=i,v=d;if(l<hn&&HD[l]<v){m=l;v=HD[l]}if(r<hn&&HD[r]<v){m=r;v=HD[r]}if(m===i)break;HD[i]=HD[m];HS[i]=HS[m];i=m}HD[i]=d;HS[i]=s}return top};
  const FAIL=[];const route=function*(wx,wy,wt,kind,squeeze){let lx=Math.floor(wx)-x0,ly=Math.floor(wy)-y0;if(lx<1||ly<1||lx>=D-1||ly>=D-1){FAIL.push('out');return}let k0=ly*D+lx;
    if(inNet[k0])return;if(cost[k0]>=INF||cost[k0]>=7){/* a door in a wall or at the water: start from the nearest open dry cell */let bk=-1,bd=9;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const k=k0+dy*D+dx,d=Math.abs(dx)+Math.abs(dy);if(k>=0&&k<DD&&cost[k]<7&&d<bd){bd=d;bk=k}}if(bk<0){FAIL.push('walled '+cost[k0]);return}k0=bk;if(inNet[k0])return}
    dist.fill(INF);hn=0;yield;for(let d=0;d<8;d++){dist[k0*8+d]=0;prev[k0*8+d]=-1;push(0,k0*8+d)}let end=-1;
    while(hn){if(++ops>700){ops=0;yield}const d0=pop(),s=ps;if(d0>dist[s])continue;const k=s>>3,dir=s&7;if(inNet[k]&&k!==k0){end=s;break}const kx=k%D,ky=k/D|0;
      for(let nd=0;nd<8;nd++){const ax=NB8[nd][0],ay=NB8[nd][1],nx=kx+ax,ny=ky+ay;if(nx<0||ny<0||nx>=D||ny>=D)continue;const nk=ny*D+nx;if(cost[nk]>=INF*2||cost[nk]>=INF&&!squeeze)continue;
        if(ax&&ay&&(cost[ky*D+nx]>=INF||cost[ny*D+kx]>=INF))continue;
        const dg=ax&&ay?1.414:1,turn=d0>0?TURN8[dir<<3|nd]:0;
        const near=!inNet[nk]&&(inNet[nk-1]||inNet[nk+1]||inNet[nk-D]||inNet[nk+D]),v=(inNet[nk]?.18*dg:(cost[nk]>=INF?40:cost[nk])*dg+(near?.7:0))+turn,ns=nk*8+nd,dn=d0+v;
        if(dn<dist[ns]){dist[ns]=dn;prev[ns]=s;push(dn,ns)}}}
    if(end<0){if(!squeeze)return yield*route(wx,wy,wt,kind,1);FAIL.push('noway');return}   /* hemmed in: squeeze along a wall */
    const R=[];let s2=end;while(s2>=0){const k=s2>>3,p=prev[s2];R.push(k);if(p>=0){link(p>>3,k);if(!inNet[p>>3]||par[p>>3]<0)par[p>>3]=k}s2=p}
    for(const k of R)inNet[k]=1;R.reverse();routes.push({k:R,w:wt||1,kind:kind||'door',gx:wx,gy:wy})};
  /* 1. streets (villages), 2. the water, 3. every door and field and the sacred places, nearest first */
  const PL=typeof Streets!=='undefined'?Streets.plan(t):null;
  if(PL){/* the streets of the plan (streets.js), as far as they are trodden; where an old house stands in the way they go round it */
    const op=Streets.open(t),cellOf=(x,y)=>{const lx=Math.floor(x)-x0,ly=Math.floor(y)-y0;return lx<1||ly<1||lx>=D-1||ly>=D-1?-1:ly*D+lx};
    for(let si=0;si<PL.S.length;si++){const s=PL.S[si],n=op[si];if(n<4)continue;let last=cellOf(s.p[0][0],s.p[0][1]),R=[],Q=[],kd=s.k==='lane'?'lane':'street',w=kd==='lane'?1.5:3;if(last<0||s.par!=null&&!inNet[last])continue;if(cost[last]<7||last===hk){R.push(last);Q.push(s.p[0])}
      const flush=()=>{if(R.length>1&&Q.length>1)routes.push({k:R.slice().reverse(),w,kind:kd,gx:Q[Q.length-1][0],gy:Q[Q.length-1][1],P:Q.slice().reverse(),nm:s.name});R=[];Q=[]};
      for(let i=1;i<=n;i++){const[x,y]=s.p[i],k=cellOf(x,y);if(k<0)break;if(cost[k]>=7&&k!==hk){if(R.length){flush();last=-1}continue}
        if(!R.length&&last<0){/* past the obstacle: joined to the street behind it by the way round */const j=Math.min(n,i+3),q=s.p[j];yield*route(q[0],q[1],w,kd);const kk=cellOf(q[0],q[1]);if(kk<0||!inNet[kk])break;i=j;last=kk;R.push(kk);Q.push(q);continue}
        if(k!==last){let a=last;/* one step at a time, so that neighbours in the net touch */const ax=a%D,ay=a/D|0,bx=k%D,by=k/D|0,m=Math.max(Math.abs(bx-ax),Math.abs(by-ay));for(let q=1;q<=m;q++){const kq=(ay+Math.round((by-ay)*q/m))*D+ax+Math.round((bx-ax)*q/m);if(kq===a)continue;link(a,kq);if(!inNet[kq]){inNet[kq]=1;par[kq]=a}R.push(kq);a=kq}last=k}Q.push([x,y])}
      flush()}}
  else if(c.kind==='village'&&L){const dirs=L.style==='river'?[L.water+Math.PI/2,L.water-Math.PI/2,L.water+Math.PI,L.soil]:[L.water,L.soil,L.wood,L.water+Math.PI];
    for(const a of dirs){const ux=Math.cos(a),uy=Math.sin(a)*.75,n=Math.hypot(ux,uy);let s=1.5;while(s<10.5&&Folk.ok(c.x+ux/n*(s+.5),c.y+uy/n*(s+.5))&&!Eco.Wet[Eco.idx({x:c.x+ux/n*(s+.5),y:c.y+uy/n*(s+.5)})])s+=.5;if(s>3)yield*route(c.x+ux/n*s,c.y+uy/n*s,3,'street')}}
  const w=CampLife.water(t);if(w){let[a,b]=w;for(let k=0;k<12&&Eco.Wet[Eco.idx({x:a,y:b})];k++){a+=(c.x-a)*.12;b+=(c.y-b)*.12}yield*route(a,b,2,'water')}
  const goals=[];for(const b of done){const d=SHELTER[b.kind];if(!d)continue;
    if(b.kind==='field')goals.push([b.x,b.y+.45,2.5,.8,'field']);else if(d.cat!=='culture'&&d.cat!=='item'||/ritual|burial|stone_circle/.test(b.kind)){const[dx]=Settle.door(b);goals.push([dx,b.y+.45,0,/hall|lodge|granary|well|smithy|mill|market|church|chapel|tower/.test(b.kind)?1.6:d.cat==='culture'?.6:1,'door'])}}
  /* a field or a shed close to a path needs no path of its own (people just step across) */
  const near=(x,y,r)=>{const lx=Math.floor(x)-x0,ly=Math.floor(y)-y0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const k=(ly+dy)*D+lx+dx;if(k>=0&&k<DD&&inNet[k])return true}return false};
  goals.sort((p,q)=>Math.hypot(p[0]-c.x,p[1]-c.y)-Math.hypot(q[0]-c.x,q[1]-c.y));for(const g of goals)if(!g[2]||!near(g[0],g[1],g[2]|0))yield*route(g[0],g[1],g[3],g[4]);yield;if(t.gone||t.camp!==c||c.x!==cx0||c.y!==cy0||c.since!==since)return t.net||null;   /* they moved away meanwhile */
  /* how much each cell is walked: every route counts all the way home along the network */
  const use=new Float32Array(DD);for(const r of routes){let k=r.k[0],n=0;const seen=new Set();while(k>=0&&n++<400&&!seen.has(k)){seen.add(k);use[k]+=r.w;k=k===hk?-1:par[k]}for(const k of r.k)if(!seen.has(k))use[k]+=r.w}
  /* the cells, ready to draw */
  const cells=[],wet=new Set(),toG=k=>gl(k);for(let k=0;k<DD;k++){if(!inNet[k])continue;const i=gl(k);if(i<0)continue;const gx=x0+k%D,gy=y0+(k/D|0),h=HAB[Env.hk[i]];
    let m=0;const A=adj.get(k);if(A)for(const j of A){const dx=j%D-k%D,dy=(j/D|0)-(k/D|0);for(const[ax2,ay2,bit]of NB)if(ax2===dx&&ay2===dy)m|=bit}
    const e={gx,gy,i,m,hearth:k===hk,use:use[k],nb:A?[...A].map(toG).filter(j=>j>=0):[],wet:!!(Eco.Wet&&Eco.Wet[i]),bare:h==='snow'||h==='tundra'||h==='desert'||h==='beach',forest:!!(W.veg&&W.veg.cell[i]&&W.veg.cell[i].filter(q=>!DV.trees[q.d].prop).length>1),v:((gx*73856093)^(gy*19349663))>>>0};
    if(e.wet){wet.add(i);if(!e.m)e.m=5}cells.push(e)}
  for(const e of cells)if(e.wet){e.br=!!(Eco.BR&&Eco.BR[e.i]);e.stones=!e.br}   /* on a bridge (drawn with the bridge), or a ford with stepping stones */
  for(const e of cells)if(!e.wet)this.clearCell(e.gx,e.gy);   /* the path is kept clear of trees and bushes */
  /* each route as a smooth line on the map: corners cut wherever the ground between is open (a path never
     zig-zags round nothing), then rounded, with a little wander */
  const ok=(x,y)=>{const lx=Math.floor(x)-x0,ly=Math.floor(y)-y0;if(lx<0||ly<0||lx>=D||ly>=D)return false;const k=ly*D+lx;return inNet[k]||cost[k]<7};
  const sight=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.2);for(let q=1;q<n;q++){const f=q/n;if(!ok(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f))return false}return true};
  const lines=routes.map(r=>{if(r.P){let u=0;for(const k of r.k)u=Math.max(u,use[k]);return{p:r.P.filter((_,i)=>i%2===0||i===r.P.length-1),w:r.w,kind:r.kind,use:u,nm:r.nm,key:'s'+Math.round(r.P[r.P.length-1][0]*2)+','+Math.round(r.P[r.P.length-1][1]*2)+r.nm}}let P=r.k.map(k=>[x0+k%D+.5,y0+(k/D|0)+.5]);const g0=[r.gx,r.gy];if(Math.hypot(g0[0]-P[0][0],g0[1]-P[0][1])<1.3&&ok(g0[0],g0[1]))P.unshift(g0);
    const S=[P[0]];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+8);while(j>i+1&&!sight(P[i],P[j]))j--;S.push(P[j]);i=j}
    let C=S;for(let it=0;it<3;it++){if(C.length<3)break;const O=[C[0]];for(let q=0;q<C.length-1;q++){const[a1,b1]=C[q],[a2,b2]=C[q+1];O.push([a1*.75+a2*.25,b1*.75+b2*.25],[a1*.25+a2*.75,b1*.25+b2*.75])}O.push(C[C.length-1]);C=O}
    const wob=r.kind==='street'?.03:.07;C=C.map((q,n)=>n===0||n===C.length-1?q:[q[0]+(vn(q[0]*1.7+t.id,q[1]*1.7)-.5)*wob*2,q[1]+(vn(q[0]*1.7,q[1]*1.7+t.id*3)-.5)*wob*2]);
    let u=0;if(PL&&(r.kind==='door'||r.kind==='field'))u=r.w;else for(const k of r.k)u=Math.max(u,use[k]);return{p:C,w:r.w,kind:r.kind,use:u,key:Math.round(r.gx*2)+','+Math.round(r.gy*2)}});
  {const B=t.pathBorn||(t.pathBorn=new Map());for(const L of lines)if(!B.has(L.key))B.set(L.key,W.time)}   /* when each way was first walked */
  yield;t.net={cells,wet,FAIL,lines,set:new Set(cells.map(e=>e.i)),map:new Map(cells.map(e=>[e.i,e]))};t.netKey=key;return t.net};
Trails.clearCell=function(x,y){const V=W.veg,N=W.N;if(!V||!V.cell)return;const i=y*N+x,hit=new Set();
  for(const L of[V.cell,V.pcell]){const a=L&&L[i];if(!a)continue;for(const q of a){q.dead=1;hit.add(V.chunkOf(x,y))}L[i]=null}
  for(const ch of hit){ch.trees=ch.trees.filter(q=>!q.dead);ch.ver++;ch.sorted=false}};
Trails.onBridge=function(x,y,tid){const t=Folk.tribes.get(tid);return!!(t&&t.net&&t.net.wet.has((y|0)*W.N+(x|0)))};
/* people keep to the paths: a walk inside the camp follows the network when that is not much longer than going straight */
Trails.via=function(p){if(p.run||!p.tribe)return null;const t=Folk.tribes.get(p.tribe);if(!t||!t.net||t.net.cells.length<3)return null;const c=t.camp,N=W.N;
  if(Math.abs(p.x-c.x)>25||Math.abs(p.y-c.y)>25||Math.abs(p.tx-c.x)>25||Math.abs(p.ty-c.y)>25)return null;
  const R=p.route;if(R&&R.off&&R.tx===p.tx&&R.ty===p.ty)return null;   /* the path was blocked on this walk: straight on */
  if(!R||R.tx!==p.tx||R.ty!==p.ty||R.key!==t.netKey){const d=Math.hypot(p.tx-p.x,p.ty-p.y);p.route={tx:p.tx,ty:p.ty,key:t.netKey,w:[],sp:t.street?(t.era>=4?1.5:t.era>=3?1.36:1.24):1.12};if(d<3)return null;
    const M=t.net.map,nearest=(x,y)=>{let b=null,bd=2.3;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const i=((y|0)+dy)*N+(x|0)+dx,e=M.get(i);if(!e)continue;const dd=Math.hypot(e.gx+.5-x,e.gy+.5-y);if(dd<bd){bd=dd;b=e}}return b};
    const a=nearest(p.x,p.y),g=nearest(p.tx,p.ty);if(!a||!g||a===g)return null;
    const prev=new Map([[a.i,-1]]),q=[a];for(let h=0;h<q.length&&!prev.has(g.i);h++){const e=q[h];for(const j of e.nb){if(prev.has(j)||!M.has(j))continue;prev.set(j,e.i);q.push(M.get(j))}}
    if(!prev.has(g.i))return null;const w=[];for(let i=g.i;i!==-1;i=prev.get(i)){const e=M.get(i);w.push([e.gx+.5+(((p.id*7+i)%5)-2)*.06,e.gy+.5+(((p.id*3+i)%5)-2)*.06])}w.reverse();
    if(w.length>d*1.6+2)return null;p.route.w=w.filter((_,k)=>k===0||k===w.length-1||k%2===0)}
  const w=p.route.w;while(w.length&&Math.hypot(w[0][0]-p.x,w[0][1]-p.y)<.4)w.shift();return w.length?w[0]:null};
Trails.onPath=function(x,y){if(!Folk.tribes)return false;const i=(y|0)*W.N+(x|0);for(const t of Folk.tribes.values())if(t.net&&Math.abs(t.camp.x-x)<26&&Math.abs(t.camp.y-y)<26&&t.net.set.has(i))return true;return false};
/* The network is painted once (and again when it changes) into a picture of its own in map space, the way the path
   tiles are painted: packed dirt (assets/terrain/path_dirt.png) inside a darker trodden rim with a ragged edge, two
   wheel/foot ruts along the middle, a lighter worn crown, pebbles, and tufts of grass leaning over the edges. Drawn as
   one continuous surface, so there are no tile seams; bends, forks and crossings come out rounded. */
Trails.PX=56;
/* what a tribe's paths are made of, by its age and way of life:
     moving bands          faint, narrow footpaths
     settled camp, village  footpaths; the main ways (streets, the way to water, much-used runs) wider, and cart
                            tracks with two ruts once the tribe has the wheel
     Early Medieval         the main ways are rutted tracks
     Medieval               the main ways are paved (stone blocks or cobbles), the square flagged */
Trails.style=function(t,L){const settled=t.camp.kind==='permanent'||t.camp.kind==='village',era=t.era||1,main=L.kind==='street'||L.kind==='water'||L.use>=5,wheel=t.knows&&t.knows.wheel;
  if(L.kind==='lane'&&settled)return era>=4?{tex:t.id%2?'cobble':'stone',w:.66,a:1}:{tex:era>=3||wheel?'track':'foot',w:.56,a:.95};   /* a lane between houses (streets.js) */
  if(!settled)return{tex:'foot',w:.34+Math.min(.1,L.use*.012),a:.8};
  if(era>=4&&main)return{tex:t.id%2?'cobble':'stone',w:.86,a:1};
  if(era>=3&&main)return{tex:'track',w:.72,a:1};
  if(main)return{tex:wheel?'track':'foot',w:wheel?.66:.5,a:.95};
  return{tex:'foot',w:.4+Math.min(.12,L.use*.015),a:.92}};
/* the age of a path: a new one starts as a trace in the grass and wears in over half a year */
Trails.age=function(t,L){const B=t.pathBorn||(t.pathBorn=new Map());if(!B.has(L.key))B.set(L.key,W.time);return Math.min(1,(W.time-B.get(L.key))/(YEAR*.5))};
Trails.picKey=function(t){if(!t.net)return t.netKey||'';let y=0;for(const L of t.net.lines){const a=this.age(t,L);if(a<1)y+=Math.floor(a*4)}return t.netKey+'#'+y};
/* The network is painted (again only when it changes) into a picture of its own in map space. Every route is a ribbon:
   the strip painted from the path sheet (assets/terrain/ps_*.png: a cart track with ruts and pebbles, a footpath,
   stone blocks, cobbles; tools/pathstrips.py) laid along the curve slice by slice, turning with it; under it a soft
   halo of trodden, darker ground; then the middle of every ribbon once more, so where paths meet, no grass edge
   crosses the way. Over fords and bridges the ribbon stops (the stones and the deck are drawn there). */
Trails.paintNet=function(t,net){return Slices.all(this.paintRun(t,net))};
Trails.paintRun=function*(t,net){let PX=this.PX;const ST=BuildArt.tex&&BuildArt.tex.ps||{},lines=net.lines.filter(L=>L.p.length>1);if(!lines.length)return null;
  let ax=1e9,ay=1e9,bx=-1e9,by=-1e9;for(const L of lines)for(const[x,y]of L.p){ax=Math.min(ax,x);ay=Math.min(ay,y);bx=Math.max(bx,x);by=Math.max(by,y)}
  ax=Math.floor(ax)-2;ay=Math.floor(ay)-2;bx=Math.ceil(bx)+2;by=Math.ceil(by)+2;
  const lod=LEAN?this.LOD||999:999;PX=Math.min(PX,lod,Math.max(26,Math.floor((LEAN?(Trails.live>8?1050:1500):2150)/Math.max(bx-ax,by-ay))));   /* a large town: a coarser picture, not a larger one */
  const cvn=el('canvas');cvn.width=(bx-ax)*PX;cvn.height=(by-ay)*PX;const g=cvn.getContext('2d'),C=(x,y)=>[(x-ax)*PX,(y-ay)*PX];g.imageSmoothingEnabled=true;
  const wetAt=(x,y)=>{const i=(y|0)*W.N+(x|0);return Eco.Wet&&Eco.Wet[i]||W.H[i]<W.sea};
  const snowAt=(x,y)=>{const h=HAB[Env.hk[(y|0)*W.N+(x|0)]];return h==='snow'||h==='tundra'};
  /* the curve resampled every quarter cell, with its direction */
  const walk=(P,step)=>{const out=[];let acc=0;for(let q=0;q<P.length-1;q++){const[x0,y0]=P[q],[x1,y1]=P[q+1],L=Math.hypot(x1-x0,y1-y0);if(L<1e-6)continue;const tx=(x1-x0)/L,ty=(y1-y0)/L;
      for(let d=acc;d<L;d+=step)out.push([x0+tx*d,y0+ty*d,tx,ty]);acc=(acc-L)%step;if(acc<0)acc+=step}const e=P[P.length-1],f=P[P.length-2];const L=Math.hypot(e[0]-f[0],e[1]-f[1])||1;out.push([e[0],e[1],(e[0]-f[0])/L,(e[1]-f[1])/L]);return out};
  const SL=lines.map(L=>({L,st:this.style(t,L),age:this.age(t,L)})).sort((a,b)=>a.st.w-b.st.w);
  /* 1. trodden ground: a soft darker halo, widest for the busiest ways */
  for(const{L,st,age}of SL){for(const[k,al]of[[1.9,.05],[1.55,.07],[1.25,.09]]){g.strokeStyle=st.tex==='stone'||st.tex==='cobble'?'rgba(60,50,40,'+al*.8+')':'rgba(70,50,28,'+al*(.4+.6*age)+')';
      g.lineWidth=st.w*k*PX;g.lineCap='round';g.lineJoin='round';g.beginPath();L.p.forEach(([x,y],n)=>{const[X,Y]=C(x,y);n?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke()}yield}
  /* 2. the ribbons; 3. their middles again (clean junctions) */
  const ribbon=function*(P,img,w,alpha,core){if(!img)return;let ops=0;const iw=img.width,ih=img.height,sc=w*PX/iw,rows=8,ds=rows*sc/PX;let v=0;
    const sx=core?iw*.27:0,sw=core?iw*.46:iw,dw=core?w*PX*.46:w*PX;
    for(const[x,y,tx,ty]of walk(P,ds)){if(++ops>60){ops=0;yield}if(!wetAt(x,y)){const[X,Y]=C(x,y);g.globalAlpha=alpha*(snowAt(x,y)?.8:1);g.setTransform(-ty,tx,tx,ty,X,Y);g.drawImage(img,sx,v,sw,rows,-dw/2,-rows*sc*.1,dw,rows*sc*1.35)}v=(v+rows)%ih}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1};
  for(const{L,st,age}of SL)yield*ribbon(L.p,ST[st.tex]||ST.foot,st.w,st.a*(.35+.65*age),false);
  for(const{L,st,age}of SL)yield*ribbon(L.p,ST[st.tex]||ST.foot,st.w,st.a*(.35+.65*age),true);
  /* the open ground by the hearth: a worn round yard; a flagged square in a Medieval town */
  const hearth=net.cells.find(e=>e.hearth);if(hearth){const[X,Y]=C(hearth.gx+.5,hearth.gy+.5),settled=t.camp.kind==='permanent'||t.camp.kind==='village',r=(t.era>=3?1.7:settled?1.35:1)*PX;
    const plaza=t.era>=4?ST.flag:BuildArt.tex&&BuildArt.tex.pt&&BuildArt.tex.pt.P;if(plaza){const P=Array.isArray(plaza)?plaza[0]:plaza;g.save();
      const m=el('canvas');m.width=m.height=Math.ceil(r*2);const mg=m.getContext('2d');const pat=mg.createPattern(P,'repeat');pat.setTransform(new DOMMatrix([PX*1.1/P.width,0,0,PX*1.1/P.width,0,0]));
      mg.fillStyle=t.era>=4?pat:'#8c6a42';if(t.era<4){mg.drawImage(P,0,0,m.width,m.height)}else{mg.fillRect(0,0,m.width,m.height)}
      const rg=mg.createRadialGradient(r,r,r*.55,r,r,r);rg.addColorStop(0,'rgba(0,0,0,1)');rg.addColorStop(1,'rgba(0,0,0,0)');mg.globalCompositeOperation='destination-in';mg.fillStyle=rg;mg.fillRect(0,0,m.width,m.height);
      g.globalAlpha=settled?.95:.75;g.drawImage(m,X-r,Y-r*.95);g.restore()}}
  return{cv:cvn,ax,ay,PX,lod}};
/* a phone keeps the streets as fine as they are seen (steps of pixels to a cell): thirty towns from high above need a quarter of the room, and one seen from near is as sharp as ever */
Trails.lodOf=function(pc){for(const q of[14,20,28,40])if(q>=pc*1.2)return q;return 999};
/* the painted network lies on the ground: drawn through the map projection (wt), like the terrain under it */
Trails.seen=function(q){const F=Ground.F;if(!F||!q.cv)return true;const x0=q.ax,y0=q.ay,x1=x0+(q.w0||q.cv.width)/q.PX,y1=y0+(q.h0||q.cv.height)/q.PX;return x1-y0>F.p0&&x0-y1<F.p1&&x1+y1>F.q0&&x0+y0<F.q1};
/* a phone keeps the painted networks of the towns in sight and lets the longest unseen go (their size is remembered, w0 h0, so that nothing out of sight is painted again) */
Trails.thin=function(){const now=performance.now();if(now-(this.thT||0)<2500)return;this.thT=now;const L=[];let n=0;for(const t of Folk.tribes.values()){const q=t.netPic;if(q&&q.cv&&!q.w0){n+=q.cv.width*q.cv.height;L.push(q)}}if(n<7e6)return;L.sort((a,b)=>(a.u||0)-(b.u||0));for(const q of L){if(n<5e6||now-(q.u||0)<4000)break;n-=q.cv.width*q.cv.height;q.w0=q.cv.width;q.h0=q.cv.height;q.cv.width=q.cv.height=0}};
/* While the game is played a town's ways are worked out and painted beside the pictures, a few thousandths of a second in each; the
   old ones lie there until the new ones are done. First come those that have nothing to show yet. */
Trails.jobs=new Map();
Trails.ask=function(t){if(!this.jobs.has(t.id))this.jobs.set(t.id,{t,W,g:null})};
Trails.task=function*(t){if(this.old(t))yield*this.netRun(t);const net=t.net;if(!net)return;const pk=this.picKey(t),q=t.netPic;if(q!==undefined&&t.netPicKey===pk&&!(q&&(q.w0||LEAN&&(q.lod<this.LOD||q.lod>this.LOD*2.1))))return;
  const p=yield*this.paintRun(t,net),o=t.netPic;t.netPic=p;t.netPicKey=pk;if(o&&o.cv&&o!==p)o.cv.width=o.cv.height=0};
Trails.go=function(){if(!this.jobs.size)return;let J=null;for(const j of this.jobs.values()){if(j.W!==W||j.t.gone||Folk.tribes.get(j.t.id)!==j.t){this.jobs.delete(j.t.id);continue}if(j.g){J=j;break}if(!J||(!j.t.netPic||j.t.netPic.w0)&&J.t.netPic&&!J.t.netPic.w0)J=j}
  if(!J)return;if(!J.g)J.g=this.task(J.t);let end=true;try{{const old=J.t.netPic&&!J.t.netPic.w0;end=Slices.go(J.g,old?2:5,!old)}}catch(e){console.error('trails: '+(e.stack||e))}if(!end)return;this.jobs.delete(J.t.id);if(typeof Ground!=='undefined'){if(this.jobs.size)Ground.more=1;else Ground.dirty2=true}};
DV.on('worldReset',()=>Trails.jobs.clear());DV.on('frame',()=>{if(W&&Folk.tribes)Trails.go()});
/* the painted network lies on the ground (Ground's pass, map pixels); bridge posts and rails stand up (screen pass) */
Trails.drawNet=function(pc,phase){if(!Folk.tribes)return;const K=W.K,P=BuildArt.tex&&BuildArt.tex.pt||{},R=Ground.pass?Ground.R:Iso.view(4);
  ctx.imageSmoothingEnabled=true;
  let wait=0,spent=0,shown=0;if(LEAN&&Ground.pass)this.LOD=this.lodOf(pc);const lodOff=q=>LEAN&&Ground.pass&&q&&q.cv&&(q.lod<this.LOD||q.lod>this.LOD*2.1);
  for(const t of Folk.tribes.values()){const c=t.camp;if(c.x<R.x0-26||c.x>R.x1+26||c.y<R.y0-26||c.y>R.y1+26)continue;
    /* outside the picture altogether (it is a lozenge in the box R): neither worked out nor drawn */
    if(phase!=='posts'&&Ground.pass&&t.netPic&&!this.seen(t.netPic))continue;const soft=Slices.live();if(soft&&phase!=='posts'&&this.old(t))this.ask(t);const net=soft?t.net:this.net(t);if(!net)continue;
    if(phase!=='posts'){{const pk=this.picKey(t);if(t.netPic===undefined||t.netPicKey!==pk||t.netPic&&t.netPic.w0||lodOff(t.netPic)){
          /* the network of a town takes a while to paint: a few hundredths of a second for them in one picture, the others in the next
             (until then the old one lies there) */
          if(soft)this.ask(t);else if(Ground.pass&&spent>14){wait++;if(t.netPic===undefined||t.netPic&&t.netPic.w0)continue}
          else{const T0=performance.now(),o=t.netPic;t.netPic=this.paintNet(t,net);spent+=performance.now()-T0;t.netPicKey=pk;if(o&&o.cv&&o!==t.netPic)o.cv.width=o.cv.height=0}}}
      const pic=t.netPic;if(pic){pic.u=performance.now();shown++}wt();ctx.globalAlpha=1;if(pic&&pic.cv)ctx.drawImage(pic.cv,pic.ax*K,pic.ay*K,pic.cv.width/(pic.PX||this.PX)*K,pic.cv.height/(pic.PX||this.PX)*K);
      if(pc>5)for(const e of net.cells)if(e.wet&&!e.br)this.deck(e,P)}
}
  if(phase!=='posts')this.live=shown;   /* many towns in one picture on a phone: coarser pictures of their streets */
  if(wait)Ground.more=1;
  if(pc>5)this.bridges(pc,phase);
  ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0)};
/* the tribes' footbridges (Settle.bridgeStart): the deck lies on the river, painted from the bridge sheet
   (assets/terrain/br_*.png: lashed logs, railed planks, rope-and-plank, snowy, sandy), one deck piece per cell of
   water and half a cell onto each bank; a bridge being built grows out from the bank as the work goes on; posts
   stand at both ends */
Trails.bridges=function(pc,phase){const K=W.K,B=BuildArt.tex&&BuildArt.tex.br||{};
  for(const b of Settle.list){if(b.kind!=='bridge')continue;if(!Iso.on(b.x,b.y,pc*12))continue;const L=b.cells.length,ax=b.dir==='x',[a0,a1]=b.ends,sx=Math.sign(a1[0]-a0[0]),sy=Math.sign(a1[1]-a0[1]);
    const n=b.done?L+1:Math.max(0,Math.floor((b.prog||0)*(L+1)));
    if(phase!=='posts'){const im=B[b.style]||B.planks;wt();const g=ctx;
      for(let k=0;k<=n&&k<=L+1;k++){const cx=a0[0]+sx*(k*(L+1)/(L+1))+sx*.0,cy=a0[1]+sy*k,x=ax?a0[0]+sx*k:a0[0],y=ax?a0[1]:a0[1]+sy*k;
        if(k===0||k===L+1){if(k===L+1&&!b.done)continue}
        g.save();g.translate(x*K,y*K);if(ax)g.rotate(Math.PI/2);g.fillStyle='rgba(10,20,30,.25)';g.fillRect(-K*.3+K*.08,-K*.55+K*.08,K*.6,K*1.1);
        if(im)g.drawImage(im,-K*.55,-K*.55,K*1.1,K*1.1);else{g.fillStyle='#8a6236';g.fillRect(-K*.3,-K*.5,K*.6,K)}g.restore()}}
    else{const H=pc*.38;ctx.setTransform(1,0,0,1,0,0);ctx.lineCap='round';
      for(const[e,k]of[[a0,0],[a1,1]]){if(k===1&&!b.done)continue;for(const side of[-.32,.32]){const px=ax?e[0]:e[0]+side,py=ax?e[1]+side:e[1],[X,Y]=Iso.S(px,py);
        ctx.strokeStyle='#3e2814';ctx.lineWidth=Math.max(1.5,pc*.08);ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X,Y-H);ctx.stroke();ctx.fillStyle='#8a6a44';ctx.beginPath();ctx.arc(X,Y-H,Math.max(1,pc*.045),0,6.283);ctx.fill()}}}}};
/* a plank footbridge across a stream (or stepping stones over a single wet cell): the deck and its shadow lie on the
   ground; the posts and hand-rails stand upright on it */
Trails.deck=function(e,P){const K=W.K,along=!!(e.m&5),g=ctx;wt();g.save();g.translate((e.gx+.5)*K,(e.gy+.5)*K);if(!along)g.rotate(Math.PI/2);
  if(e.stones&&P.S){g.drawImage(P.S[P.S.length>1?1:0],-K*.52,-K*.52,K*1.04,K*1.04);g.restore();return}
  const w=K*.5,h=K*1.04,ln=Math.max(.4,K*.012);g.fillStyle='rgba(20,30,40,.25)';g.fillRect(-w/2+K*.08,-h/2+K*.08,w,h);
  for(let k=0;k<7;k++){const y=-h/2+k*h/7;g.fillStyle=k%2?'#8a6236':'#9a7044';g.fillRect(-w/2,y,w,h/7-ln);g.fillStyle='rgba(60,38,20,.5)';g.fillRect(-w/2,y+h/7-ln,w,ln)}
  g.fillStyle='#5a3a1e';for(const sx of[-1,1])g.fillRect(sx*w/2-K*.03,-h/2,K*.06,h);g.restore()};
Trails.posts=function(e,pc){const along=!!(e.m&5),cx=e.gx+.5,cy=e.gy+.5,H=pc*.32,g=ctx;g.setTransform(1,0,0,1,0,0);g.lineCap='round';
  for(const side of[-.25,.25]){const p0=Iso.S(cx+(along?side:-.5),cy+(along?-.5:side)),p1=Iso.S(cx+(along?side:.5),cy+(along?.5:side));
    g.strokeStyle='#3e2814';g.lineWidth=Math.max(1.5,pc*.07);g.beginPath();for(const q of[p0,p1]){g.moveTo(q[0],q[1]);g.lineTo(q[0],q[1]-H)}g.stroke();
    g.strokeStyle='#6e4a28';g.lineWidth=Math.max(1,pc*.045);g.beginPath();g.moveTo(p0[0],p0[1]-H*.85);g.lineTo(p1[0],p1[1]-H*.85);g.moveTo(p0[0],p0[1]-H*.45);g.lineTo(p1[0],p1[1]-H*.45);g.stroke()}};
DV.on('worldBuilt',()=>Trails.reset());
DV.on('terrainChanged',()=>{if(Trails.T)Trails.full=1});

;
