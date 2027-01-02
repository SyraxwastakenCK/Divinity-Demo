/* ---- src/render/water.js ---- */
'use strict';
/* ===== Living water: waves, surf and river currents =====
   Replaces the old repeating stroke texture and dashed river lines with a per-pixel water layer drawn over the
   visible part of the map every frame:
     sea      swells that roll towards the shore (they follow the coastline, using the distance to land), break into
              foam on the beach and wash back; between them the open water glitters and darkens in moving troughs
     lakes    the same, calmer and without surf
     rivers   long streaks and ripples that travel downstream along each river at its own speed, with foam where the
              river is fast and soft bright edges along the banks
   Fields (distance to shore, river coverage and flow direction) are built once per world and again after terrain
   edits; the per-frame cost scales with the screen, not the map (its resolution drops when zoomed out). */
const Water={
  ready:false,dirty:true,RR:5,img:null,cv:null,
  build(){
    if(!W||!W.H)return;const N=W.N,H=W.H,sea=W.sea,n=N*N;
    /* distance to land for every water cell (8-neighbour BFS, capped) */
    const D=new Float32Array(n).fill(99),q=new Int32Array(n);let qh=0,qt=0;
    for(let i=0;i<n;i++)if(H[i]>=sea){D[i]=0;q[qt++]=i}
    while(qh<qt){const i=q[qh++],x=i%N,d=D[i];if(d>=14)continue;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=(i/N|0)+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;const j=yy*N+xx,nd=d+(dx&&dy?1.41:1);if(nd<D[j]){D[j]=nd;q[qt++]=j}}}
    /* soften the octagonal BFS steps so wave fronts curve smoothly around the coast */
    for(let pass=0;pass<3;pass++){const T=D.slice();for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(H[i]>=sea)continue;D[i]=(T[i]*4+T[i-1]+T[i+1]+T[i-N]+T[i+N])/8}}
    if(typeof Reefs!=='undefined')Reefs.coast(D);this.D=D;
    /* rivers: coverage per sub-pixel and the downstream direction per cell */
    const RR=this.RR,M=N*RR,pn=this.pn=Math.ceil(M/64),cov=new Array(pn*pn).fill(null),fdx=new Float32Array(n),fdy=new Float32Array(n),fsp=new Float32Array(n);
    if(Hydro.grid){const S=Hydro.S;
      for(let i=0;i<n;i++){const L=Hydro.grid[i];if(!L||H[i]<sea)continue;const x=i%N,y=i/N|0;let ax=0,ay=0,sl=0;
        for(const s of L){const dx=S[s+2]-S[s],dy=S[s+3]-S[s+1],l=Math.hypot(dx,dy)||1;ax+=dx/l;ay+=dy/l;sl=Math.max(sl,S[s+6])}
        const l=Math.hypot(ax,ay)||1;fdx[i]=ax/l;fdy[i]=ay/l;fsp[i]=.7+Math.min(2.2,sl*350);
        for(let sy=0;sy<RR;sy++)for(let sx=0;sx<RR;sx++){const c=Hydro.at(x+(sx+.5)/RR,y+(sy+.5)/RR);if(c>0){const X=x*RR+sx,Y=y*RR+sy,k=(Y>>6)*pn+(X>>6);(cov[k]||(cov[k]=new Uint8Array(4096)))[(Y&63)<<6|X&63]=Math.min(255,c*255)}}}}
    this.cov=cov;this.fdx=fdx;this.fdy=fdy;this.fsp=fsp;this.ready=true;this.dirty=false;
  },
  /* the river coverage at a point of the finer map (kept in squares of 64 x 64, only where a river runs: whole it was 19 MB) */
  cv1(x,y){const p=this.cov[(y>>6)*this.pn+(x>>6)];return p?p[(y&63)<<6|x&63]:0},
  /* is there a river in this part of the map? */
  flows(x0,y0,x1,y1){const a=this.RR,p=this.pn;for(let y=Math.max(0,y0*a>>6);y<=Math.min(p-1,y1*a>>6);y++)for(let x=Math.max(0,x0*a>>6);x<=Math.min(p-1,x1*a>>6);x++)if(this.cov[y*p+x])return true;return false},
  /* re-shade the moving surface if due (returns true when the picture changed; this.reg = its map rectangle) */
  refresh(){return this.draw(true)},
  draw(only){
    if(!W||!W.H)return false;if(typeof Reefs!=='undefined'&&this.rk!==Reefs.list){this.rk=Reefs.list;this.dirty=true}if(this.dirty||!this.ready)this.build();if(!this.ready)return false;const gpu=!!only&&typeof Ocean!=='undefined'&&Ocean.on();   /* the sea and the lakes are the card's work then: only the rivers are left */
    const N=W.N,K=W.K,z=cam.z,H=W.H,sea=W.sea,O=W.O,D=this.D,RR=this.RR,M=N*RR,cov=this.cov;
    const IV=Iso.view(),hw=IV.hw,hh=IV.hh,cx=IV.cx,cy=IV.cy;
    const x0=Math.max(0,Math.floor(cx-hw)),y0=Math.max(0,Math.floor(cy-hh)),x1=Math.min(N,Math.ceil(cx+hw)+1),y1=Math.min(N,Math.ceil(cy+hh)+1);
    const wc=x1-x0,hc=y1-y0;if(wc<=0||hc<=0)return;
    const pc=K*z*dpr;let R=Math.max(1,Math.min(16,Math.round(pc/3)));const cap=pc<14?14000:30000;while(wc*hc*R*R>cap&&R>1)R--;
    if(wc*hc*R*R>cap)R=Math.sqrt(cap/(wc*hc));   /* zoomed far out: under one pixel per cell, so the pixel budget holds at every zoom */
    if(gpu&&!this.flows(x0,y0,x1,y1)){if(this.none)return false;this.none=1;this.key='';if(!this.cv)this.cv=el('canvas');this.cv.width=this.cv.height=2;this.img=null;this.reg=[0,0,1,1];return true}this.none=0;
    const w=Math.ceil(wc*R),h=Math.ceil(hc*R),key=x0+','+y0+','+wc+','+hc+','+R.toFixed(3)+(gpu?'g':'');
    /* the water moves slowly: re-shade at most ~24 times a second while the view stands still, reuse the last image between */
    if(key===this.key&&Math.abs(vt-this.vt)<(pc<6?.3:pc<14?.18:.1)&&!this.dirty){if(!only){wt();ctx.imageSmoothingEnabled=true;ctx.drawImage(this.cv,x0*K,y0*K,wc*K,hc*K)}return false}
    this.key=key;this.vt=vt;this.reg=[x0,y0,w/R,h/R];
    if(!this.cv){this.cv=el('canvas')}if(this.cv.width!==w||this.cv.height!==h||!this.img){this.cv.width=w;this.cv.height=h;this.img=this.cv.getContext('2d').createImageData(w,h)}
    const P=this.img.data,t=vt,calm=Env.weather?Env.weather():{},storm=calm.shelter?1.6:1,stp=RR/R;
    for(let py=0;py<h;py++){const fy=y0+(py+.5)/R,gy=Math.min(N-2,Math.max(0,Math.floor(fy-.5))),ty=cl(fy-.5-gy);
      for(let px=0;px<w;px++){const o=(py*w+px)*4,fx=x0+(px+.5)/R,gx=Math.min(N-2,Math.max(0,Math.floor(fx-.5))),tx=cl(fx-.5-gx),i=gy*N+gx;
        const hv=H[i]*(1-tx)*(1-ty)+H[i+1]*tx*(1-ty)+H[i+N]*(1-tx)*ty+H[i+N+1]*tx*ty;
        let a=0,k=0,r=255,g=255,b=255;
        if(hv<sea&&gpu){P[o+3]=0;continue}
        if(hv<sea){
          const d=D[i]*(1-tx)*(1-ty)+D[i+1]*tx*(1-ty)+D[i+N]*(1-tx)*ty+D[i+N+1]*tx*ty,ci=(fy|0)*N+(fx|0),lake=!O[ci],amp=(lake?.45:1)*storm;
          /* swells rolling in to the shore */
          if(d<5.5&&!lake){const wob=Math.sin(fx*.55+fy*.35)*.45+Math.sin(fx*.21-fy*.47+t*.1)*.5,ph=d*.62-t*.3+wob,c=Math.cos(ph*6.2832),crest=c>0?c*c*c:0,
              brk=cl(.55+.7*Math.sin(fx*.9+fy*.6+t*.05)*Math.sin(fx*.37-fy*1.1-t*.04)),near=d<1.6?d/1.6:1-(d-1.6)/3.9;
            a+=crest*.3*brk*near*amp;if(c<-.6)k+=(-.6-c)*.16*near*amp}
          /* surf: foam on the waterline, pulsing as waves break and wash back */
          if(d<1.6){const wash=.5+.5*Math.sin(t*1.1-d*2.6+Math.sin(fx*1.7+fy*1.3)*1.4),f=(1.6-d)/1.6,lace=.75+.25*Math.sin(fx*9.1+fy*7.3+t*.7)*Math.sin(fx*5.7-fy*8.9);a+=f*f*(.35+.6*wash)*lace*(lake?.5:1);if(d<.55)a+=(.55-d)*1.1*(lake?.4:1)}
          /* open water: moving glints and troughs */
          const deep=Math.min(1,(sea-hv)*40+.25),sw=Math.sin(fx*.7+fy*.3-t*.35)+Math.sin(-fx*.25+fy*.8+t*.27),
            wx=fx+Math.sin(fy*1.3+t*.4)*.6,wy=fy+Math.sin(fx*1.1-t*.33)*.6,
            gl=Math.sin(wx*4.3+wy*1.7+t*1.2)+Math.sin(-wx*1.9+wy*4.6-t*1.05)+Math.sin(wx*3.1-wy*3.9+t*.8);
          if(gl>2.35)a+=(gl-2.35)*(sw>.3?.8:.35)*deep*amp;
          if(sw<-1.2)k+=(-1.2-sw)*.12*deep*amp;
        }else{
          /* rivers: streaks travelling downstream */
          const ux=fx*RR-.5,uy=fy*RR-.5,ix=Math.max(0,Math.min(M-2,ux|0)),iy=Math.max(0,Math.min(M-2,uy|0)),ax=cl(ux-ix),ay=cl(uy-iy),c=(this.cv1(ix,iy)*(1-ax)+this.cv1(ix+1,iy)*ax)*(1-ay)+(this.cv1(ix,iy+1)*(1-ax)+this.cv1(ix+1,iy+1)*ax)*ay;
          if(c>3){const cc=c/255,gi=gy*N+gx,b00=(1-tx)*(1-ty),b10=tx*(1-ty),b01=(1-tx)*ty,b11=tx*ty,F=this.fdx,G=this.fdy,Sp=this.fsp,
              dx=F[gi]*b00+F[gi+1]*b10+F[gi+N]*b01+F[gi+N+1]*b11,dy=G[gi]*b00+G[gi+1]*b10+G[gi+N]*b01+G[gi+N+1]*b11,sp=Math.max(.6,Sp[gi]*b00+Sp[gi+1]*b10+Sp[gi+N]*b01+Sp[gi+N+1]*b11);
            /* flow map: the ripple pattern is pushed downstream and reset in two staggered phases, cross-faded so the reset never shows */
            const T0=t*.45,p1=T0-Math.floor(T0),p2=(T0+.5)-Math.floor(T0+.5),wb=Math.abs(p1*2-1),L=sp*1.1,
              u1=fx-dx*p1*L,v1=fy-dy*p1*L,u2=fx-dx*p2*L+.37,v2=fy-dy*p2*L+.61,
              n1=Math.sin(u1*3.3+Math.sin(v1*2.3)*1.6)*.55+Math.sin(v1*3.7+Math.sin(u1*1.9+1)*1.6)*.55+Math.sin((u1+v1)*6.1+Math.sin(u1*4.3))*.3,
              n2=Math.sin(u2*3.3+Math.sin(v2*2.3)*1.6)*.55+Math.sin(v2*3.7+Math.sin(u2*1.9+1)*1.6)*.55+Math.sin((u2+v2)*6.1+Math.sin(u2*4.3))*.3,v=n1*(1-wb)+n2*wb,
              st=v>.32?(v-.32)*1.7:0,edge=cc<.65&&cc>.06?(.65-cc)*.75*(.65+.35*Math.sin(t*2.2+fx*3+fy*2)):0;
            a=st*st*.85*cc+edge+(sp>2?.12*cc*st:0);
            if(v<-.5)k+=(-.5-v)*.28*cc}
        }
        if(k>a){r=8;g=38;b=58;a=Math.min(.35,k-a*.5)}
        P[o]=r;P[o+1]=g;P[o+2]=b;P[o+3]=a>.9?230:a*255}}
    const cx2=this.cv.getContext('2d');cx2.putImageData(this.img,0,0);
    if(!only){wt();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(this.cv,x0*K,y0*K,wc*K,hc*K)}return true
  }
};
DV.on('worldBuilt',()=>{Water.dirty=true});
DV.on('hydroRebuilt',()=>{Water.dirty=true});
DV.on('terrainChanged',()=>{Water.dirty=true});

;
