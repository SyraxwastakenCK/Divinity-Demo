/* ---- src/world/hydrology.js ---- */
'use strict';
/* ===== Hydrology: realistic rivers and lakes =====
   1. Priority-flood the height map from the map edge, so every land cell has a downhill path to the sea.
   2. Each cell drains to its lowest neighbour; rain (more where it is wet) accumulates downstream.
   3. Closed basins deeper than a threshold become lakes; their outlets continue as rivers.
   4. Where accumulated flow passes RIVER_FLOW a river starts. Width grows with the square root of the flow, so creeks
      merge into wide rivers near the coast. Paths are smoothed and given gentle meanders.
   5. Steep drops get rapids (foam) and, where the water falls toward the viewer, a waterfall prop.
   Rivers are drawn per pixel from the smoothed centre lines (Hydro.at) and animated by Hydro.drawFlow.
   Terrain edits rebuild the whole system after the brush stops, so digging a valley re-routes the water. */
let RIVER_FLOW=34;             // cells of rain needed before a stream shows; lower = more rivers

const Hydro={
  S:null,grid:null,chains:[],falls:[],sig:null,dirty:false,t:0,c:0,dep:0,bank:0,foam:0,

  build(first){return Big.run(()=>this.build1(first))},
  build1(first){RIVER_FLOW=W.g3?52:34;
    const{N,H,M,T,sea}=W,n=N*N,nb=[-N-1,-N,-N+1,-1,1,N-1,N,N+1],
      Hf=Big.f32(n),seen=Big.u8(n),order=Big.i32(n),D=Big.i32(n).fill(-1),acc=Big.f32(n);
    // --- 1. priority flood (binary heap) ---
    const hi=Big.i32(n+1),hk=Big.f32(n+1);let hs=0;
    const push=(i,k)=>{let c=hs++;while(c>0){const p=(c-1)>>1;if(hk[p]<=k)break;hi[c]=hi[p];hk[c]=hk[p];c=p}hi[c]=i;hk[c]=k};
    const pop=()=>{const r=hi[0],li=hi[--hs],lk=hk[hs];let c=0;for(;;){let m=2*c+1;if(m>=hs)break;if(m+1<hs&&hk[m+1]<hk[m])m++;if(hk[m]>=lk)break;hi[c]=hi[m];hk[c]=hk[m];c=m}hi[c]=li;hk[c]=lk;return r};
    for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(!seen[i]){seen[i]=1;Hf[i]=H[i];push(i,H[i])}
    let oc=0;
    while(hs){const i=pop();order[oc++]=i;const x=i%N;
      for(let d=0;d<8;d++){const j=i+nb[d],jx=x+(d===0||d===3||d===5?-1:d===2||d===4||d===7?1:0);if(j<0||j>=n||jx<0||jx>=N||seen[j])continue;
        seen[j]=1;Hf[j]=Math.max(H[j],Hf[i]+1e-5);push(j,Hf[j])}}
    // --- 2. drainage direction + flow accumulation (upstream first) ---
    for(let i=0;i<n;i++){const x=i%N;let b=-1,bh=Hf[i];
      for(let d=0;d<8;d++){const j=i+nb[d],jx=x+(d===0||d===3||d===5?-1:d===2||d===4||d===7?1:0);if(j<0||j>=n||jx<0||jx>=N)continue;
        const hj=Hf[j]+(d===0||d===2||d===5||d===7?2e-6:0);if(hj<bh){bh=hj;b=j}}
      D[i]=b}
    for(let k=oc-1;k>=0;k--){const i=order[k];if(H[i]>=sea)acc[i]+=.03+(.35+M[i]*.9)*sm(cl((M[i]-.12)/.25));if(D[i]>=0)acc[D[i]]+=acc[i]}
    // --- 3. lakes in closed basins ---
    const ocean=Big.u8(n),st=[];
    for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(H[i]<sea&&!ocean[i]){ocean[i]=1;st.push(i)}
    while(st.length){const i=st.pop(),x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&!ocean[j]&&H[j]<sea){ocean[j]=1;st.push(j)}}
    const chg=new Uint8Array(n),lab=Big.i32(n);let L=0;
    const OM=W.OM,dry=j=>OM&&OM[j]&&H[j]>=sea;   /* an oasis hollow stays dry ground round its pool */
    for(let i=0;i<n;i++){if(lab[i]||ocean[i]||Hf[i]-H[i]<.004||dry(i))continue;L++;const comp=[i];lab[i]=L;let md=0;
      for(let q=0;q<comp.length;q++){const c=comp[q],x=c%N;md=Math.max(md,Hf[c]-H[c]);
        for(let e_=0,j;e_<4&&(j=e_===0?c-N:e_===1?c+N:e_===2?x>0?c-1:-1:x<N-1?c+1:-1,true);e_++)if(j>=0&&j<n&&!lab[j]&&!ocean[j]&&!dry(j)&&Hf[j]-H[j]>=.004){lab[j]=L;comp.push(j)}}
      if(md>.018&&comp.length>=6)for(const c of comp){const v=Math.min(H[c],sea-.003-Math.min(Hf[c]-H[c],.05)*.6);if(v!==H[c]){H[c]=v;chg[c]=1}}}
    // --- 4. river chains ---
    const riv=Big.u8(n),up=Big.u8(n);
    for(let i=0;i<n;i++)if(H[i]>=sea&&acc[i]>=RIVER_FLOW)riv[i]=1;
    for(let i=0;i<n;i++)if(riv[i]&&D[i]>=0&&riv[D[i]])up[D[i]]++;
    const wid=i=>acc[i]<RIVER_FLOW?.1+.66*Math.pow(acc[i]/RIVER_FLOW,1.15):Math.min(2.6,.42+.34*Math.sqrt(acc[i]/RIVER_FLOW)),seenR=Big.u8(n),chains=[],falls=[],
      srcs=[];for(let i=0;i<n;i++)if(riv[i]&&!up[i])srcs.push(i);srcs.sort((a,b)=>Hf[b]-Hf[a]);
    const jit=(i,k)=>{let h=Math.imul(i+977,374761393)^Math.imul(k+31,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296-.5};
    let lastFall=-99;
    /* the bends: every river point is moved by one slow field over the map (so streams that meet still meet), which turns
       the straight runs of the grid into meanders; wide lowland rivers swing more than brooks on a slope */
    const F1=Noise(hashStr(String(W.cfg&&W.cfg.seed)+'mx')),F2=Noise(hashStr(String(W.cfg&&W.cfg.seed)+'my')),bend=(x,y)=>[(F1(x*.13,y*.13,2)-.5)*4.2,(F2(x*.13+40,y*.13+40,2)-.5)*4.2];
    /* above the place where a stream shows: its headwater, a trickle followed up to its spring */
    const headwater=s0=>{const U=[];let c=s0;for(let g=0;g<16;g++){let b=-1,ba=0;for(const d of nb){const j=c+d;if(j<0||j>=n||H[j]<sea||D[j]!==c||riv[j]||Math.abs(j%N-c%N)>1)continue;if(acc[j]>ba){ba=acc[j];b=j}}if(b<0||ba<RIVER_FLOW*.12)break;U.unshift(b);c=b}return U};
    for(const s0 of srcs){
      const cells=[];
      for(const d of nb){const j=s0+d;if(j>=0&&j<n&&H[j]<sea&&!ocean[j]&&D[j]===s0){cells.push(j);break}}   // river leaving a lake starts at the shore
      if(!cells.length)for(const j of headwater(s0))cells.push(j);
      let c=s0;
      for(let guard=0;guard<4*N;guard++){
        cells.push(c);seenR[c]=1;const nx=D[c];if(nx<0)break;
        if(H[nx]<sea){cells.push(nx);if(D[nx]>=0&&H[D[nx]]<sea)cells.push(D[nx]);break}if(seenR[nx]){cells.push(nx);break}   /* one step on into the sea or lake, so the mouth is open */
        c=nx;
      }
      if(cells.length<2)continue;
      // points with meander jitter (endpoints fixed), then Chaikin smoothing twice
      let P=cells.map((i,k)=>{const e=k>0&&k<cells.length-1,x=i%N+.5,y=(i/N|0)+.5,[bx,by]=bend(x,y),wet=H[i]<sea?.4:1;return{x:x+bx*wet+(e?jit(i,1)*.3:0),y:y+by*wet+(e?jit(i,2)*.3:0),w:wid(i),h:Hf[i]}});
      for(let it=0;it<2;it++){const Q=[P[0]];for(let k=0;k<P.length-1;k++){const a=P[k],b=P[k+1];
        Q.push({x:a.x*.75+b.x*.25,y:a.y*.75+b.y*.25,w:a.w*.75+b.w*.25,h:a.h*.75+b.h*.25},{x:a.x*.25+b.x*.75,y:a.y*.25+b.y*.75,w:a.w*.25+b.w*.75,h:a.h*.25+b.h*.75})}
        Q.push(P[P.length-1]);P=Q}
      chains.push(P);
      // waterfalls: a big drop between neighbouring cells, falling toward the viewer (south)
      for(let k=0;k+1<cells.length;k++){const a=cells[k],b=cells[k+1];if(H[b]<sea)break;
        const drop=Hf[a]-Hf[b],dy=(b/N|0)-(a/N|0),dx=b%N-a%N;
        if(drop>.028&&dy>0&&Math.abs(dx)<=dy){const[bx,by]=bend(b%N+.5,(b/N|0)+.5),fx=b%N+.5+bx,fy=(b/N|0)+.5+by;
          if(!falls.some(f=>Math.hypot(f.x-fx,f.y-fy)<6))falls.push({x:fx,y:fy+.25,w:wid(b),cold:T[b]<.2})}}
    }
    this.chg=chg;return this.lay(chains,falls,first);
  },
  /* put river lines on the map: segments, spatial grid, river cells and flow paths (also used when a saved world is loaded) */
  lay(chains,falls,first){
    const{N,H,M,T,sea}=W,n=N*N;
    // --- segments + spatial grid ---
    const segs=[];for(const P of chains)for(let k=0;k+1<P.length;k++){const a=P[k],b=P[k+1],L2=Math.hypot(b.x-a.x,b.y-a.y)||1e-3;segs.push(a.x,a.y,b.x,b.y,a.w,b.w,Math.max(0,(a.h-b.h)/L2),0)}
    const S=new Float32Array(segs),grid=new Array(n).fill(null),sig=new Float32Array(n);
    for(let s=0;s<S.length;s+=8){const r=Math.max(S[s+4],S[s+5])*.5+.5,
      gx0=Math.max(0,Math.floor(Math.min(S[s],S[s+2])-r)),gx1=Math.min(N-1,Math.floor(Math.max(S[s],S[s+2])+r)),gy0=Math.max(0,Math.floor(Math.min(S[s+1],S[s+3])-r)),gy1=Math.min(N-1,Math.floor(Math.max(S[s+1],S[s+3])+r));
      for(let y=gy0;y<=gy1;y++)for(let x=gx0;x<=gx1;x++){const i=y*N+x;(grid[i]||(grid[i]=[])).push(s);sig[i]+=S[s]*1.3+S[s+1]*2.1+S[s+4]*5+S[s+2]*.7}}
    this.S=S;this.grid=grid;this.chains=chains;this.falls=falls;
    const old=this.sig;this.sig=sig;
    // --- R: cells whose centre is river water (inspector, moisture); paths for the flow animation ---
    W.R.fill(0);for(let i=0;i<n;i++)if(grid[i]&&H[i]>=sea&&this.at(i%N+.5,(i/N|0)+.5)>.35)W.R[i]=1;
    /* river banks are moister, once (not per river cell); in the desert only a narrow green ribbon follows the river */
    if(first){const nearR=new Uint8Array(n);for(let i=0;i<n;i++)if(W.R[i]){const dr=M[i]<.26&&T[i]>.55?1:2;for(let dy=-dr;dy<=dr;dy++)for(let dx=-dr;dx<=dr;dx++){const a=i%N+dx,b=(i/N|0)+dy;if(a>=0&&b>=0&&a<N&&b<N)nearR[b*N+a]=1}}
      for(let i=0;i<n;i++)if(nearR[i])M[i]=Math.min(1,M[i]+.12)}
    this.paths=chains.map(P=>{const p=new Path2D();P.forEach((q,k)=>k?p.lineTo(q.x*W.K,q.y*W.K):p.moveTo(q.x*W.K,q.y*W.K));
      let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,w=0,sl=0;for(const q of P){x0=Math.min(x0,q.x);y0=Math.min(y0,q.y);x1=Math.max(x1,q.x);y1=Math.max(y1,q.y);w+=q.w}
      sl=(P[0].h-P[P.length-1].h)/P.length;return{p,x0,y0,x1,y1,w:w/P.length,speed:.6+Math.min(2,sl*400)}});
    return old;
  },

  /* water coverage at a point in cell units: sets this.c (0..1 water), this.dep (0 edge .. 1 centre), this.bank (wet soil just outside), this.foam (slope) */
  at(gx,gy){
    this.c=0;this.dep=0;this.bank=0;this.foam=0;
    const g=this.grid;if(!g)return 0;const x=gx|0,y=gy|0;if(x<0||y<0||x>=W.N||y>=W.N)return 0;const L=g[y*W.N+x];if(!L)return 0;
    const S=this.S;let best=-9,bw=1,bs=0;
    for(const s of L){const x0=S[s],y0=S[s+1],dx=S[s+2]-x0,dy=S[s+3]-y0,l2=dx*dx+dy*dy,t=l2?cl(((gx-x0)*dx+(gy-y0)*dy)/l2):0,
      px=x0+dx*t-gx,py=y0+dy*t-gy,hw=(S[s+4]+(S[s+5]-S[s+4])*t)*.5,m=hw-Math.sqrt(px*px+py*py);
      if(m>best){best=m;bw=hw;bs=S[s+6]}}
    this.c=cl(best/.1+.5);this.w=bw*2;this.dep=cl(best/Math.max(.25,bw));this.bank=best<0?cl(1+best/.32):0;this.foam=bs;return this.c;
  },

  /* animated current: light streaks travelling downstream (only when close enough to see them) */
  drawFlow(){
    if(!this.paths||W.K*cam.z<4)return;
    const K=W.K,z=cam.z,IV=Iso.view(),hw=IV.hw,hh=IV.hh,cx=IV.cx,cy=IV.cy;
    ctx.save();ctx.lineCap='round';ctx.strokeStyle='rgba(230,248,255,.28)';
    for(const c of this.paths){
      if(c.x1<cx-hw-2||c.x0>cx+hw+2||c.y1<cy-hh-2||c.y0>cy+hh+2)continue;
      ctx.lineWidth=Math.max(.08,c.w*.16)*K;ctx.setLineDash([.45*K,1.5*K]);ctx.lineDashOffset=-vt*K*c.speed;ctx.stroke(c.p);
    }
    ctx.restore();
  },

  /* after terrain edits: rebuild, then redraw only what changed */
  rebuild(){
    this.dirty=false;const old=this.build(false),N=W.N;let x0=N,y0=N,x1=-1,y1=-1;
    for(let i=0;i<N*N;i++)if((old&&old[i]!==this.sig[i])||this.chg[i]){const x=i%N,y=i/N|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0)return;flood();touch(x0-2,y0-2,x1+2,y1+2,true);Veg.regen(x0-2,y0-2,x1+2,y1+2);DV.emit('hydroRebuilt');
  }
};
DV.on('terrainChanged',()=>{Hydro.dirty=true;Hydro.t=performance.now()});
DV.on('frame',()=>{if(Hydro.dirty&&!paint&&performance.now()-Hydro.t>450)Hydro.rebuild()});

;
