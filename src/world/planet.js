/* ---- src/world/planet.js ---- */
'use strict';
/* ===== The planet (worlds of the third generation, cfg.gen 3) =====
   The older worlds were lands with weather on them. These are whole planets seen flat: hot in the middle, ice at both ends,
   and what lies between follows from the same causes as on the earth:
   plates        the crust is a dozen plates that drift. Where two press together the land is folded up: the mountain ranges
                 (Land.ranges) follow those belts, and where they press under the sea there are chains of islands
   erosion       rain cuts valleys into the raised land before the ranges' crests are laid over it
   winds         easterly near the equator, westerly in the temperate lands, easterly again at the poles. Air drinks from the
                 sea, rains on the windward side of the mountains and arrives dry behind them
   belts         rain forest and savanna, the great deserts, steppe, meadow and leaf forest, taiga, tundra, ice. A belt
                 bends with the winds and the mountains, so no two worlds wear them alike.
   Biome ids 9..12 (steppe, savanna, polar ice, taiga) exist only on these worlds. BIO_BASE says which old biome each of them
   behaves like where the code only asks "is it grass, is it wood". Older saves keep their own generator, untouched. */
const BIO_BASE=[0,1,2,3,4,5,6,7,8,2,2,8,3];
const Planet={
  /* latitude 0 (equator) .. 1 (the edge), bent a little */
  lat(c,x,y){const u=x/c.N,v=y/c.N;return Math.min(1,Math.abs(v-.5)*2+(c.nz(u*2.6+61,v*2.6+3,3)-.5)*.16)},
  curve(T,x){for(let k=1;k<T.length;k++)if(x<=T[k][0]){const a=T[k-1],b=T[k];return a[1]+(b[1]-a[1])*sm((x-a[0])/(b[0]-a[0]))}return T[T.length-1][1]},
  HEAT:[[0,.98],[.25,.88],[.45,.69],[.6,.54],[.76,.36],[.88,.2],[1,.03]],
  WET:[[0,.9],[.12,.62],[.24,.36],[.35,.06],[.44,.1],[.53,.34],[.62,.52],[.72,.62],[.82,.5],[1,.38]],
  /* lands do not lie on one another: their middles are pushed apart */
  spread(bl,isl,r){for(let g=0;g<30;g++)for(let a=0;a<bl.length;a++)for(let b=0;b<a;b++){const A=bl[a],B=bl[b],dx=A[0]-B[0],dy=A[1]-B[1],d=Math.hypot(dx,dy)||.01,w=(A[2]+B[2])*(isl?1.1:.95);if(d<w){const k=(w-d)/d*.25;A[0]=cl(A[0]+dx*k,.1,.9);A[1]=cl(A[1]+dy*k,.17,.83);B[0]=cl(B[0]-dx*k,.1,.9);B[1]=cl(B[1]-dy*k,.17,.83)}}},
  /* ---------- the crust ---------- */
  plates(c){const{N,sd}=c,R=rng(sd+301),nq=Noise(sd+302),n=c.isl?15:c.pg?9:12,P=[];for(let k=0;k<n;k++){let best=null,bd=-1;for(let t=0;t<9;t++){const p=[R(),R()];let d=9;for(const q of P)d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1]));if(d>bd){bd=d;best=p}}const a=R()*6.283,v=.4+R()*.6;P.push([best[0],best[1],Math.cos(a)*v,Math.sin(a)*v])}
    const B=new Float32Array(N*N),st=N>240?2:1,at=(x,y)=>{const u=x/N,v=y/N,wu=u+(nq(u*3.2,v*3.2,3)-.5)*.3,wv=v+(nq(u*3.2+40,v*3.2,3)-.5)*.3;let a=null,b=null,da=9,db=9;for(const p of P){const d=Math.hypot(p[0]-wu,p[1]-wv);if(d<da){db=da;b=a;da=d;a=p}else if(d<db){db=d;b=p}}
        const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[0]-a[0])/L,ny=(b[1]-a[1])/L,push=(a[2]-b[2])*nx+(a[3]-b[3])*ny,e=(db-da)/.075;return Math.max(0,1-e*e*.5)*cl(push*1.15+.2)};
    for(let y=0;y<N;y+=st)for(let x=0;x<N;x+=st){const q=at(x,y);for(let b=0;b<st&&y+b<N;b++)for(let a=0;a<st&&x+a<N;a++)B[(y+b)*N+x+a]=q}c.belt=B},
  base(c){const{N,H,nz,nr,bl,isl,pg,sd}=c,R=rng(sd+303);this.plates(c);const B=c.belt;
    /* lands of uneven outline, and land under the ice at one pole at least */
    const L=bl.map(b=>{const a=R()*3.14,k=1+R()*.55;return[b[0],b[1],b[2]*(isl?1:1.02),Math.cos(a),Math.sin(a),k]});
    const south=R()<.5?1:0,cap_=(s,w)=>L.push([.3+R()*.4,s?.93:.07,.105,1,0,w,1]);cap_(south,2.3+R()*.7);if(R()<.8)cap_(1-south,1.2+R()*.9);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N,wu=u+(nz(u*3,v*3+9,4)-.5)*.34+(nz(u*11+3,v*11,3)-.5)*.07,wv=v+(nz(u*3+7,v*3,4)-.5)*.3+(nz(u*11,v*11+5,3)-.5)*.07;let m=0;
      for(const b of L){const dx=(b[6]?u*.5+wu*.5:wu)-b[0],dy=(b[6]?v*.6+wv*.4:wv)-b[1],q=1-Math.hypot((dx*b[3]+dy*b[4])/b[5],(dy*b[3]-dx*b[4])*(b[6]?1:Math.sqrt(b[5])))/b[2];if(q>m)m=q}
      const p=sm(Math.min(1,m*(isl?1.35:2.1))),b=B[i];
      H[i]=(nz(u*8,v*8,6)*.46+p*.42+(nz(u*4.3+20,v*4.3,3)-.42)*.32*p+(1-Math.abs(nr(u*6,v*6,3)*2-1))*.07*p+b*(.05+.15*p)*(.6+.8*nr(u*9,v*9,3)))*Math.max(.25,Math.min(1,.36+(Math.min(u,v,1-u,1-v)-(nz(u*7+80,v*7,3)-.36)*.13)*15))}},
  /* rain cuts the raised land into valleys and spurs */
  erode(c){Big.run(()=>this.erode1(c))},
  erode1(c){const{N,H,sea,mtn}=c,n=N*N,A=Big.f32(n),D=Big.i32(n),O=Big.i32(n);let m=0;for(let i=0;i<n;i++)if(H[i]>=sea)O[m++]=i;const land=O.subarray(0,m),nb=[-N-1,-N,-N+1,-1,1,N-1,N,N+1];
    for(let g=0;g<5;g++){land.sort((a,b)=>H[b]-H[a]);A.fill(1);for(const i of land){const x=i%N;let b=-1,s=0;if(x&&x<N-1&&i>=N&&i<n-N)for(let d=0;d<8;d++){const j=i+nb[d],q=(H[i]-H[j])*(d===0||d===2||d===5||d===7?.7071:1);if(q>s){s=q;b=j}}D[i]=b;if(b>=0)A[b]+=A[i]}
      for(let k=m-1;k>=0;k--){const i=land[k],j=D[i];if(j<0)continue;const f=Math.min(.42,.035*Math.sqrt(A[i]));H[i]=Math.max(sea+.006,H[i]-(H[i]-Math.max(sea,H[j]))*f)}
      /* scree and soil creep: what is too steep slides */
      for(const i of land){const x=i%N;if(!x||x===N-1||i<N||i>=n-N)continue;const q=(H[i-1]+H[i+1]+H[i-N]+H[i+N])*.25;H[i]=Math.max(sea+.004,H[i]+(q-H[i])*.12)}}},
  blur(A,N,r,k){Big.run(()=>this.blur1(A,N,r,k))},
  blur1(A,N,r,k){const T=Big.f32(N*N);while(k--){for(let y=0;y<N;y++){let s=0;for(let x=-r;x<N;x++){if(x+r<N)s+=A[y*N+x+r];if(x-r-1>=0)s-=A[y*N+x-r-1];if(x>=0)T[y*N+x]=s/(Math.min(N-1,x+r)-Math.max(0,x-r)+1)}}
      for(let x=0;x<N;x++){let s=0;for(let y=-r;y<N;y++){if(y+r<N)s+=T[(y+r)*N+x];if(y-r-1>=0)s-=T[(y-r-1)*N+x];if(y>=0)A[y*N+x]=s/(Math.min(N-1,y+r)-Math.max(0,y-r)+1)}}}},
  /* ---------- heat, winds and rain ---------- */
  climate(c,T,M,op){const{N,H,sea,nm,VA}=c,n=N*N,bm=Big.mark(),Hs=Big.f32(n),A=Big.f32(n),Or=Big.f32(n);Hs.set(H);this.blur(Hs,N,Math.max(1,Math.round(N/190)),2);const st=384/N;
    for(let y=0;y<N;y++){const l0=Math.abs(y/N-.5)*2,east=l0<.36||l0>.84;   /* the air goes round the world twice, so where the picture begins does not matter */
      let q=.75;for(let g=0;g<2;g++)for(let k=0;k<N;k++){const x=east?N-1-k:k,i=y*N+x;if(H[i]<sea){q+=(1-q)*.075*st;if(g)A[i]=q;continue}const j=y*N+Math.max(0,Math.min(N-1,x+(east?3:-3))),up=Math.max(0,Hs[i]-Math.max(sea,Hs[j])),r=Math.min(.3,(.0065+up*.85)*st);if(g){A[i]=q;Or[i]=Math.min(1,up*q*13)}q=Math.max(.1,q*(1-r))}}
    const r=Math.max(2,Math.round(N/75));this.blur(A,N,r,2);this.blur(Or,N,Math.max(1,r>>1),1);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N,l=this.lat(c,x,y);
      T[i]=cl(this.curve(this.HEAT,l)+(nm(u*4+9,v*4,3)-.5)*.1-Math.max(0,H[i]-sea)*.75+(op.temp||0));
      M[i]=cl(this.curve(this.WET,l)*.66+A[i]*.42-.1+Or[i]*.3+(nm(u*5,v*5,4)-.5)*.62+(op.wet||0)+(H[i]>=sea?VA[i]*.14:0))}
    this.blur(M,N,1,1);Big.back(bm)},
  /* ---------- what grows there ---------- */
  bio(i,so,w=W){const h=w.H[i],t=w.T[i]+so,m=w.M[i];if(h>w.mtn)return t<.36||h>w.mtn+.1&&t<.44?8:6;if(t<.17)return 11;if(h<w.sea+.008)return t<.3?5:1;if(t<.3)return 5;
    if(m<.3&&t>.5)return 4;if(t<.42)return m>.44?12:m<.33?9:2;if(t>.68)return m>.62?3:m>.53&&t<.78?2:10;if(m<.42)return 9;return m>.62?3:2},
  /* a sketch of the world on a canvas of N x N (the menu's preview, tests/map.js): colours by biome */
  COL:[[40,92,132],[226,206,150],[128,168,82],[62,112,56],[228,196,128],[150,160,136],[138,130,122],[92,52,44],[240,244,248],[178,180,104],[196,176,84],[226,238,246],[70,104,84]],
};

;
