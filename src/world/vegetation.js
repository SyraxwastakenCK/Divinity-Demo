/* ---- src/world/vegetation.js ---- */
'use strict';
/* ===== Vegetation: where every tree stands =====
   Data and rules only; drawing is in src/render/trees.js.
   generate()   classify each cell into a zone (src/world/zones.js), then scatter jittered candidates, rejecting water, rivers,
                lava and crowding, and choosing a tree type by the zone's weights. Fully deterministic from the world seed.
   regen(rect)  after terrain/climate edits, regrow only the touched area.
   Trees are kept in 16x16-cell chunks (for culling and baking) and per-cell buckets (for spacing queries). */
const TREE_STAGES=[{name:'sapling',s:[.42,.58]},{name:'young',s:[.66,.86]},{name:'mature',s:[.92,1.12]},{name:'old',s:[1.12,1.32]}];

const Veg={
  CS:16,                                              // chunk size in cells
  P:{attempts:4,tmax:1.15,gapDense:.24,gapSparse:.42}, // spacing/density tuning: gap = min distance as a fraction of the two canopy widths
  Z:null,D:null,cell:null,chunks:null,zid:{},znames:[null],pick:[null],_s:{h:0,rv:0,vo:0},

  init(){
    const N=W.N,sd=hashStr(String(W.cfg.seed))+777;
    this.salt=sd&0xffff;
    this.nz={a:Noise(sd+1),s1:Noise(sd+2),s2:Noise(sd+3),g:Noise(sd+4),c:Noise(sd+5),d:Noise(sd+6)};
    this.zid={};this.znames=[null];this.pick=[null];
    DV.trees.forEach((d,ti)=>{if(d.prop)return;for(const z in d.zones){if(!(d.zones[z]>0))continue;const id=this.idOf(z),p=this.pick[id]||(this.pick[id]={ids:[],cum:[],total:0});p.total+=d.zones[z];p.ids.push(ti);p.cum.push(p.total)}});
    this.maxW=Math.max(...DV.trees.filter(d=>!d.oasis).map(d=>(d.w||d.h)*(d.prop?1.1:1.32)));   /* props too (wide rocks, arches): a chunk's picture must hold every sprite whole */
    this.padX=Math.ceil(this.maxW/2)+1;this.padT=Math.ceil(Math.max(...DV.trees.filter(d=>!d.oasis).map(d=>d.h))*1.32)+1;   // how far a canopy can reach sideways / above its trunk (cells)
    this.cn=Math.ceil(N/this.CS);
    this.chunks=Array.from({length:this.cn*this.cn},()=>({trees:[],ver:1,sorted:true,bakes:{}}));
    this.Z=new Uint8Array(N*N);this.D=new Float32Array(N*N);this.cell=new Array(N*N).fill(null);this.pcell=new Array(N*N).fill(null);this.q=new Set();Props.init();
  },
  idOf(name){return this.zid[name]||(this.zid[name]=this.znames.push(name)-1)},
  rnd(x,y,k){let h=Math.imul(x+this.salt,374761393)^Math.imul(y+1013,668265263)^Math.imul(k+17,2246822519);h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296},
  chunkOf(x,y){return this.chunks[((y/this.CS)|0)*this.cn+((x/this.CS)|0)]},

  /* distance to the desert (cells, 255 = far) for the dying woods at its edge (src/world/zones.js) */
  desertDist(){const N=W.N,n=N*N,D=this.DD&&this.DD.length===n?this.DD:(this.DD=new Uint8Array(n)),q=Big.queue(n);let h=0,t=0;D.fill(255);
    for(let i=0;i<n;i++)if(W.H[i]>=W.sea&&bioAt(i,0)===4){D[i]=0;q[t++]=i}
    while(h<t){const i=q[h++],x=i%N,d=D[i]+1;if(d>=DEAD_R)continue;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]===255){D[j]=d;q[t++]=j}}},
  generate(){this.init();const N=W.N;this.desertDist();this.classify(0,0,N-1,N-1);this.scatter(0,0,N-1,N-1);Props.scatter(0,0,N-1,N-1);Props.oases();for(const c of this.chunks)this.sorted(c)},

  classify(x0,y0,x1,y1){
    const N=W.N,{Z,D}=this;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=y*N+x,b=bioB(i);let F=.5;
      if(b===2||b===3){let n=0,f=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=x+dx,c=y+dy;if(a<0||c<0||a>=N||c>=N)continue;n++;if(bioB(c*N+a)===3)f++}F=f/n}
      const r=classifyCell(i,x,y,F);
      if(r){Z[i]=this.idOf(r[0]);D[i]=r[1]}else{Z[i]=0;D[i]=0}
    }
  },

  /* bilinear sample matching how the terrain image is drawn, so trees agree with what the player sees */
  sample(px,py){
    const{N,H,R,Vo}=W,gx=px-.5,gy=py-.5,xa=Math.floor(gx),ya=Math.floor(gy),fx=gx-xa,fy=gy-ya,
      xb=Math.min(N-1,xa+1),yb=Math.min(N-1,ya+1),xc=Math.max(0,xa),yc=Math.max(0,ya),
      i0=yc*N+xc,i1=yc*N+xb,i2=yb*N+xc,i3=yb*N+xb,w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy,s=this._s;
    s.h=H[i0]*w0+H[i1]*w1+H[i2]*w2+H[i3]*w3;s.rv=R[i0]*w0+R[i1]*w1+R[i2]*w2+R[i3]*w3;s.vo=Vo[i0]*w0+Vo[i1]*w1+Vo[i2]*w2+Vo[i3]*w3;return s;
  },
  stage(zone,d,u){const w=this.znames[zone]==='ancient'?[.02,.08,.3,.6]:d<.2?[.2,.32,.36,.12]:[.1,.26,.46,.18];let a=0;for(let s=0;s<4;s++){a+=w[s];if(u<a)return s}return 3},
  crowded(px,py,w,gap){
    const N=W.N,R=Math.ceil(gap*(w+this.maxW)),cx=Math.floor(px),cy=Math.floor(py);
    for(let y=Math.max(0,cy-R);y<=Math.min(N-1,cy+R);y++)for(let x=Math.max(0,cx-R);x<=Math.min(N-1,cx+R);x++){
      const a=this.cell[y*N+x];if(a)for(const t of a){const dx=t.x-px,dy=t.y-py,m=gap*(w+t.w);if(dx*dx+dy*dy<m*m)return true}}
    return false;
  },

  scatter(x0,y0,x1,y1){
    const N=W.N,sea=W.sea,{Z,D}=this,P=this.P;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=y*N+x,z=Z[i],pk=z&&this.pick[z],d=D[i];if(!pk||d<.004)continue;
      const q=Math.min(1,d*P.tmax/P.attempts*1.25);
      for(let k=0;k<P.attempts;k++){
        const o=k*9;if(this.rnd(x,y,o)>q)continue;
        const px=x+this.rnd(x,y,o+1),py=y+this.rnd(x,y,o+2),s=this.sample(px,py);
        if(s.h<sea+.016||s.rv>.14||s.vo>.06||Hydro.at(px,py)>.01||Hydro.bank>.45)continue;   // water, river channels and banks, lava
        const u=this.rnd(x,y,o+3)*pk.total;let j=0;while(pk.cum[j]<u)j++;
        const ti=pk.ids[j],def=DV.trees[ti],st=this.stage(z,d,this.rnd(x,y,o+4)),S=TREE_STAGES[st],sc=S.s[0]+(S.s[1]-S.s[0])*this.rnd(x,y,o+5),
          w=def.w*sc,gap=P.gapSparse+(P.gapDense-P.gapSparse)*d;
        if(this.crowded(px,py,w,gap))continue;
        if(typeof Settle!=='undefined'&&Settle.blocks(px,py,def.h*sc))continue;   /* nothing regrows inside a lived-in camp */
        const rot=(this.rnd(x,y,o+6)-.5)*.09;
        const t={x:px,y:py,d:ti,w,s:sc,st,r:rot,cs:Math.cos(rot),sn:Math.sin(rot),f:this.rnd(x,y,o+7)<.5?-1:1,v:(this.rnd(x,y,o+8)*8|0),ph:this.rnd(x,y,o+4)*6.283,u:this.rnd(x,y,o+5),dead:0};
        (this.cell[i]||(this.cell[i]=[])).push(t);
        const c=this.chunkOf(x,y);c.trees.push(t);c.ver++;c.sorted=false;
      }
    }
  },

  /* regrow trees inside a cell rectangle (terrain or climate was edited there) */
  regen(x0,y0,x1,y1){
    if(!this.Z)return;const N=W.N;x0=Math.max(0,x0|0);y0=Math.max(0,y0|0);x1=Math.min(N-1,x1|0);y1=Math.min(N-1,y1|0);if(x1<x0||y1<y0)return;
    const now=performance.now();if(!(now-(this.ddT||0)<400)){this.ddT=now;this.desertDist()}this.classify(x0-3,y0-3,x1+3,y1+3);   /* the desert's reach, at most a few times a second while painting */
    const hit=new Set();
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*N+x;for(const L of[this.cell,this.pcell]){const a=L[i];if(!a)continue;for(const t of a)t.dead=1;hit.add(this.chunkOf(x,y));L[i]=null}}
    for(const c of hit){c.trees=c.trees.filter(t=>!t.dead);c.ver++}
    this.scatter(x0,y0,x1,y1);Props.scatter(x0,y0,x1,y1);
  },
  queue(i){if(this.Z)this.q.add(i)},
  flush(max){let n=0;for(const i of this.q){this.q.delete(i);this.regen(i%W.N,(i/W.N)|0,i%W.N,(i/W.N)|0);if(++n>=max)break}},
  sorted(c){if(!c.sorted){c.trees.sort((a,b)=>a.x+a.y-b.x-b.y);c.sorted=true}return c.trees},   /* isometric depth */

  /* text for the inspector */
  describe(x,y){
    const i=y*W.N+x,zn=this.znames[this.Z[i]],a=this.cell[i],pz=propZone(i,x,y),out={zone:zn?(ZONE_LABEL[zn]||zn):pz?(PROP_LABEL[pz[0]]||pz[0]):null,trees:'',props:Props.describe(x,y)};
    if(a&&a.length){const c={};for(const t of a){const k=DV.trees[t.d].name+' ('+TREE_STAGES[t.st].name+')';c[k]=(c[k]||0)+1}out.trees=Object.entries(c).map(([k,n])=>n>1?n+' x '+k:k).join(', ')}
    return out;
  }
};

/* Any terrain/climate edit (tools, sea level, future systems) regrows trees in the touched rectangle. */
DV.on('terrainChanged',(x0,y0,x1,y1)=>Veg.regen(x0,y0,x1,y1));

;
