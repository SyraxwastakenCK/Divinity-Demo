/* ---- src/world/landforms.js ---- */
'use strict';
/* ===== Landforms (worlds of the second generation, cfg.gen 2) =====
   The first worlds were egg-shaped lands with one lump of mountain in the middle: no place on them mattered more than
   another. These have a geography that history can happen in:
   mountain ranges   long crests nobody can climb, with a few passes through them; some run in pairs with a valley between
   straits           an inland sea joined to the ocean by a narrow water; lands that nearly touch across a strait
   land bridges      a neck of land between two countries
   bays              deep, sheltered inlets where a harbour can lie
   river valleys     rivers sink into the land they cross; the ground beside them is flat and moist
   Everything comes from the seed. Which places are strategic is not written down here: it is found afterwards on the land as
   it is (sim/strategic.js), so old worlds and land the god has reshaped have their straits and passes too.
   To add a form: a function in Land, a call in Land.shape(). */
const Land={
  /* the first draft of the land: broad low countries with ragged coasts (the mountains come from the ranges) */
  base(c){const{N,H,nz,nr,bl,isl,pg}=c;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N,
      wu=u+(nz(u*3,v*3+9,4)-.5)*.3+(nz(u*11+3,v*11,2)-.5)*.045,wv=v+(nz(u*3+7,v*3,4)-.5)*.3+(nz(u*11,v*11+5,2)-.5)*.045;let m=0;
      for(const b of bl)m=Math.max(m,1-Math.hypot(wu-b[0],wv-b[1])/b[2]);m=Math.max(m,0);const p=sm(Math.min(1,m*(isl?1.35:2.1)));
      H[i]=(nz(u*8,v*8,6)*.5+p*.4+(nz(u*4.3+20,v*4.3,3)-.42)*.34*p+(1-Math.abs(nr(u*6,v*6,3)*2-1))*.07*p)*Math.min(1,.5+Math.min(u,v,1-u,1-v)*8)}},
  shape(c){this.c=c;{/* the countryside is mostly low: heights between the shore and the mountains are pressed down */const{H,sea,mtn}=c;for(let i=0;i<H.length;i++){const t=(H[i]-sea)/(mtn-sea);if(t>0&&t<1)H[i]=sea+(mtn-sea)*Math.pow(t,1.35)}}
    c.sc=c.N/384;c.keep=[];c.VA=new Float32Array(c.N*c.N);c.dry=new Uint8Array(c.N*c.N);c.R=rng(c.sd+77);c.no=Noise(c.sd+78);
    this.ranges();this.inlandSea();this.narrows();this.bays();this.drain();return c},
  at(x,y){const{N,H}=this.c;return x<0||y<0||x>=N||y>=N?0:H[(y|0)*N+(x|0)]},
  land(x,y){return this.at(x,y)>=this.c.sea},
  rim(x,y){const N=this.c.N;return Math.min(x,y,N-x,N-y)},
  /* every cell within r of a line of points: f(i, distance, index of the nearest point, side) */
  along(P,r,f){const{N}=this.c,B=new Map();for(let k=0;k<P.length;k++){const p=P[k];for(let y=Math.max(0,Math.floor(p[1]-r));y<=Math.min(N-1,Math.ceil(p[1]+r));y++)for(let x=Math.max(0,Math.floor(p[0]-r));x<=Math.min(N-1,Math.ceil(p[0]+r));x++){const d=Math.hypot(x+.5-p[0],y+.5-p[1]);if(d>r)continue;const i=y*N+x,o=B.get(i);if(!o||d<o[0])B.set(i,[d,k])}}
    for(const[i,o]of B)f(i,o[0],o[1])},
  /* ---- a crest line laid over the land ---- */
  crest(P,o){const{H,sea,mtn,no,N}=this.c,n=P.length,s0=o.s0,w=k=>(o.w||2.5)+1.7*no(k*.07+s0,s0,2),hc=k=>mtn+.1+.09*no(k*.11+s0,3.3,2),end=k=>Math.min(1,Math.min(k,n-1-k)/7);
    this.along(P,13,(i,d,k)=>{if(H[i]<sea-.01&&d>w(k))return;const e=end(k),ww=w(k)*(.4+.6*e),top=sea+(hc(k)-sea)*(.35+.65*sm(e)),j=.018*(no((i%N)*.35,(i/N|0)*.35,2)-.5);
      const h=d<ww?top-.02*(d/ww)**2+j:sea+(mtn-sea)*.8*Math.pow(Math.max(0,1-(d-ww)/(12.5-ww)),1.5)*(.3+.7*e);if(h>H[i])H[i]=h})},
  /* the spurs of a range (planet.js worlds): side ridges running down into the country, bent and uneven, too low to bar the way */
  spurs(P,s0){const{H,sea,mtn,no,N,R}=this.c;let side=R()<.5?1:-1;for(let k=5+R()*5;k<P.length-5;k+=3.5+R()*5.5){const a=P[Math.max(0,(k|0)-3)],b=P[Math.min(P.length-1,(k|0)+3)],p=P[k|0];side=R()<.75?-side:side;let an=Math.atan2(b[1]-a[1],b[0]-a[0])+side*(1.05+R()*.75),x=p[0],y=p[1];const L=7+R()*R()*17,Q=[];for(let s=0;s<L;s++){an+=(no(x*.2,y*.2,2)-.5)*.5;x+=Math.cos(an);y+=Math.sin(an);if(this.at(x,y)<sea+.004||this.rim(x,y)<8)break;Q.push([x,y])}
      if(Q.length<4)continue;const hk=.7+R()*.26;this.along(Q,4.6,(i,d,q)=>{if(H[i]<sea||H[i]>=mtn)return;const u=1-q/Q.length,w=1.3+2.6*u,h=sea+(mtn-sea)*hk*(.25+.75*Math.sqrt(u))*Math.max(0,1-(d/w)**1.6*.75)+.012*(no((i%N)*.5,(i/N|0)*.5,2)-.5);if(h>H[i])H[i]=Math.min(h,mtn-.006)})}},
  /* a pass: a saddle cut through the crest, wide enough for an army and no more, with a gentle way up on either side */
  gap(P,k,o){const{H,N,sea,mtn,R}=this.c,a=P[Math.max(0,k-3)],b=P[Math.min(P.length-1,k+3)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/L,ty=(b[1]-a[1])/L,nx=-ty,ny=tx,p=P[k],hw=(o&&o.hw)||1.5+R()*.9,U=14;
    const h1=Math.max(sea+.02,this.at(p[0]+nx*U,p[1]+ny*U)),h2=Math.max(sea+.02,this.at(p[0]-nx*U,p[1]-ny*U)),f=Math.min(mtn+.05,Math.max(h1,h2)+.018+R()*.012);   /* the saddle lies a little above the country on both sides, so no water stands in it */
    for(let y=Math.floor(p[1]-U-2);y<=p[1]+U+2;y++)for(let x=Math.floor(p[0]-U-2);x<=p[0]+U+2;x++){if(x<0||y<0||x>=N||y>=N)continue;const dx=x+.5-p[0],dy=y+.5-p[1],u=dx*nx+dy*ny,v=dx*tx+dy*ty,W0=hw+Math.max(0,Math.abs(u)-5)*.16;if(Math.abs(u)>U||Math.abs(v)>W0+.5)continue;const i=y*N+x;if(H[i]<sea)continue;
      const q=Math.min(1,Math.max(0,Math.abs(u)-4)/(U-4)),t=f+(Math.min(u>0?h1:h2,f)-f)*sm(q);H[i]=Math.abs(u)<U-3?t:Math.min(H[i],t+.004);this.c.dry[i]=1}
    this.c.keep.push([p[0],p[1],9])},
  ranges(){const{N,R,sc,isl,pg,no,H,sea,mtn,VA}=this.c,B=this.c.belt,want=Math.max(2,Math.round((pg?6:isl?6:7)*Math.max(.5,sc)*(B?1.3:1)*(.85+R()*.4))),bt=(x,y)=>x<0||y<0||x>=N||y>=N?0:B[(y|0)*N+(x|0)],done=[];
    for(let g=0;g<want;g++){let best=null,bs=0;for(let t=0;t<26;t++){let x=N*(.08+R()*.84),y=N*(.08+R()*.84);if(!this.land(x,y))continue;const a0=R()*6.283,P=[[x,y]],s0=R()*90,len=(isl?26+R()*34:52+R()*74)*Math.max(.55,sc);
        for(const sg of[1,-1]){let a=a0+(sg<0?Math.PI:0),X=x,Y=y;for(let k=1;k<len/2;k++){a+=(no(k*.045*sg+s0,s0,2)-.5)*.16;if(B){const c1=bt(X+Math.cos(a+.7)*5,Y+Math.sin(a+.7)*5),c2=bt(X+Math.cos(a-.7)*5,Y+Math.sin(a-.7)*5);a+=cl((c1-c2)*.5,-.09,.09)}X+=Math.cos(a);Y+=Math.sin(a);if(this.rim(X,Y)<16||!this.land(X+Math.cos(a)*3,Y+Math.sin(a)*3))break;sg>0?P.push([X,Y]):P.unshift([X,Y])}}
        /* a range stands clear of the others and has land on both sides of it */
        let near=0;for(const Q of done)for(let k=0;k<P.length;k+=4)for(let j=0;j<Q.length;j+=4)if(Math.hypot(P[k][0]-Q[j][0],P[k][1]-Q[j][1])<19)near++;let v=P.length-near*3;if(B&&v>0){let q=0,m=0;for(let k=0;k<P.length;k+=4){q+=bt(P[k][0],P[k][1]);m++}v*=.3+1.4*q/m}if(v>bs){bs=v;best=[P,s0]}}
      if(!best||best[0].length<18)continue;const[P,s0]=best;done.push(P);this.crest(P,{s0,w:B?1.3+R()*2:0});if(B)this.spurs(P,s0);
      /* its passes: one in a short range, more in a long one, at uneven distances */
      let k=9+R()*12;const gaps=[];while(k<P.length-8){gaps.push(k|0);k+=22+R()*20}if(!gaps.length&&P.length>22)gaps.push(P.length>>1);
      /* a twin beside it: the valley between them is the best land in the country, and has two mouths */
      if(P.length>38&&R()<.62&&(this.twins=(g?this.twins:0)||0)<3){const D=(12.5+R()*4)*(R()<.5?-1:1),a=Math.floor(P.length*.1),b=Math.ceil(P.length*.9),Q=[];
        for(let j=a;j<b;j++){const u=(j-a)/(b-a),p=P[Math.max(0,j-2)],q=P[Math.min(P.length-1,j+2)],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,o=D*(.46+.54*Math.pow(Math.sin(Math.PI*u),.55));Q.push([P[j][0]-(q[1]-p[1])/L*o,P[j][1]+(q[0]-p[0])/L*o])}
        if(Q.filter(q=>this.land(q[0],q[1])&&this.rim(q[0],q[1])>12).length>Q.length*.86){this.twins++;done.push(Q);this.crest(Q,{s0:s0+31,w:2.1});
          /* the floor: it falls from the middle to the two mouths, and the mouths open into the country outside */
          const mid=u=>[(P[a+u][0]+Q[u][0])/2,(P[a+u][1]+Q[u][1])/2],E=Q.length-1,out=(m,n)=>{const L=Math.hypot(m[0]-n[0],m[1]-n[1])||1,d=[(m[0]-n[0])/L,(m[1]-n[1])/L];let h=1e9;for(let r=11;r<17;r++)for(const o of[-3,0,3]){const v=this.at(m[0]+d[0]*r-d[1]*o,m[1]+d[1]*r+d[0]*o);if(v>0)h=Math.min(h,Math.max(v,sea+.016))}return{m,d,h:h>1e8?sea+.02:h}},O1=out(mid(0),mid(5)),O2=out(mid(E),mid(E-5)),cap=sea+(mtn-sea)*.62,f1=Math.min(cap,O1.h+.012),f2=Math.min(cap,O2.h+.012),put=(x,y,h,lower)=>{const i=(y|0)*N+(x|0);if(x<1||y<1||x>=N-1||y>=N-1||H[i]<sea&&lower)return;if(!lower||H[i]>h){H[i]=h;this.c.dry[i]=1}};
          for(let u=0;u<=E;u++){const A=P[a+u],B=Q[u],L=Math.hypot(B[0]-A[0],B[1]-A[1]),ju=u/E,fl=f1+(f2-f1)*ju+.014*Math.sin(Math.PI*ju);for(let q=2.6;q<L-2.2;q+=.45){const x=A[0]+(B[0]-A[0])*q/L,y=A[1]+(B[1]-A[1])*q/L,e=Math.min(q-2.6,L-2.2-q),h=fl+Math.max(0,1.4-e)*.008;for(const[ox,oy]of[[0,0],[.6,0],[0,.6]]){put(x+ox,y+oy,h);VA[((y+oy)|0)*N+((x+ox)|0)]=Math.min(1,.4+e*.3)}}}
          for(const[O,f]of[[O1,f1],[O2,f2]])for(let r=0;r<15;r+=.5)for(let o=-3-r*.12;o<=3+r*.12;o+=.5)put(O.m[0]+O.d[0]*r-O.d[1]*o,O.m[1]+O.d[1]*r+O.d[0]*o,f+(O.h-f)*r/15,1);
          this.gap(Q,Math.floor(Q.length*(.3+R()*.4)))}}
      for(const q of gaps)this.gap(P,q)}
    this.done=done},
  /* passes and valley floors must not stand under water: where they lie in a hollow they are filled to its rim */
  drain(){Big.run(()=>this.drain1())},
  drain1(){const{N,H,dry}=this.c,n=N*N,F=Big.f32(n),seen=Big.u8(n),hi=Big.i32(n+1),hk=Big.f32(n+1);let hs=0;
    const push=(i,k)=>{let c=hs++;while(c>0){const p=(c-1)>>1;if(hk[p]<=k)break;hi[c]=hi[p];hk[c]=hk[p];c=p}hi[c]=i;hk[c]=k},pop=()=>{const r=hi[0],li=hi[--hs],lk=hk[hs];let c=0;for(;;){let m=2*c+1;if(m>=hs)break;if(m+1<hs&&hk[m+1]<hk[m])m++;if(hk[m]>=lk)break;hi[c]=hi[m];hk[c]=hk[m];c=m}hi[c]=li;hk[c]=lk;return r};
    for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(!seen[i]){seen[i]=1;F[i]=H[i];push(i,H[i])}
    while(hs){const i=pop(),x=i%N,y=i/N|0;for(let d=0;d<8;d++){const X=x+[1,-1,0,0,1,1,-1,-1][d],Y=y+[0,0,1,-1,1,-1,1,-1][d];if(X<0||Y<0||X>=N||Y>=N)continue;const j=Y*N+X;if(seen[j])continue;seen[j]=1;F[j]=Math.max(H[j],F[i]+(dry[j]?4e-4:1e-5));if(dry[j]&&F[j]>H[j])H[j]=F[j];push(j,F[j])}}},
  comps(wet){const{N,H,sea}=this.c,n=N*N,L=Big.i32(n).fill(-1),S=[],q=Big.i32(n);for(let s=0;s<n;s++){if(L[s]>=0||(H[s]<sea)!==!!wet)continue;const id=S.length;let h=0,t=0;q[t++]=s;L[s]=id;while(h<t){const i=q[h++],x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&L[j]<0&&(H[j]<sea)===!!wet){L[j]=id;q[t++]=j}}S.push(t)}return{L,S}},
  /* distance of every land cell to the nearest open water */
  inland(){const{N,H,sea}=this.c,n=N*N,D=new Int32Array(n).fill(-1),q=Big.queue(n);let h=0,t=0;for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(H[i]<sea&&D[i]<0){D[i]=0;q[t++]=i}
    while(h<t){const i=q[h++],x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]<0&&H[j]<sea){D[j]=0;q[t++]=j}}h=0;this.D=D;   /* the open sea, not the lakes */
    while(h<t){const i=q[h++],x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]<0){D[j]=D[i]+1;q[t++]=j}}return D},
  /* water of a given half width along a line, with firm banks */
  channel(P,w,dep){const{H,sea}=this.c;this.along(P,w+4.5,(i,d,k)=>{const e=w+.5*Math.sin(k*.5);if(d<e)H[i]=Math.min(H[i],sea-.012-dep*(1-d/e));else if(H[i]>=sea&&d<e+3.4)H[i]=Math.max(H[i],sea+.022+.022*Math.min(1,(d-e)/2))})},
  /* a sea inside the land, joined to the ocean by one narrow strait: whoever holds the strait holds the sea */
  inlandSea(){const{N,H,sea,R,sc,isl,no,pg}=this.c,cnt=isl?0:pg?2:1;if(sc<.6)return;for(let g=0;g<cnt;g++){const D=this.inland();let best=null,bs=0;
      for(let t=0;t<900;t++){const x=N*(.14+R()*.72),y=N*(.14+R()*.72),d=D[(y|0)*N+(x|0)];if(d<17||d>42||this.c.keep.some(k=>Math.hypot(k[0]-x,k[1]-y)<k[2]+17))continue;let mt=0;for(let k=0;k<16;k++)if(this.at(x+Math.cos(k/16*6.283)*9,y+Math.sin(k/16*6.283)*9)>this.c.mtn-.02)mt++;const s=20-Math.abs(d-32)*.7-mt*2+R()*6;if(s>bs){bs=s;best=[x,y,d]}}
      if(!best)return;const[cx,cy,d]=best,ra=(d*.74+R()*3),rb=ra*(.62+R()*.25),an=R()*3.14,ca=Math.cos(an),sa=Math.sin(an);
      for(let y=Math.floor(cy-ra-3);y<=cy+ra+3;y++)for(let x=Math.floor(cx-ra-3);x<=cx+ra+3;x++){if(x<2||y<2||x>N-3||y>N-3)continue;const dx=x+.5-cx,dy=y+.5-cy,e=Math.hypot((dx*ca+dy*sa)/ra,(dy*ca-dx*sa)/rb)+(no(x*.11,y*.11,3)-.5)*(this.c.belt?1.3:.5);if(e<1)H[y*N+x]=Math.min(H[y*N+x],sea-.014-.085*Math.min(1,(1-e)*1.6))}
      /* the way out: down the shortest road to the sea, a little bent */
      let x=cx,y=cy;const P=[];let go=null;for(let r=d-2;r<d+8&&!go;r++)for(let k=0;k<64;k++){const a=k/64*6.283,X=cx+Math.cos(a)*r,Y=cy+Math.sin(a)*r;if(this.rim(X,Y)>13&&D[(Y|0)*N+(X|0)]===0&&Math.hypot(X-cx,Y-cy)>ra+3){let q=[X+Math.cos(a)*4,Y+Math.sin(a)*4];go=[q[0],q[1],a];break}}
      if(!go)continue;const L=Math.hypot(go[0]-cx,go[1]-cy),nx=-(go[1]-cy)/L,ny=(go[0]-cx)/L,b=(R()-.5)*7;for(let s=0;s<=L;s++){const u=s/L,o=Math.sin(u*Math.PI)*b+Math.sin(u*9)*.8;P.push([cx+(go[0]-cx)*u+nx*o,cy+(go[1]-cy)*u+ny*o])}
      const from=Math.floor(ra*.55),Q=P.slice(from);this.channel(Q,2.7+R()*.5,.03);const m=Q[Q.length*.55|0];this.c.keep.push([m[0],m[1],10])}},
  /* lands that lie close: capes reach out towards each other and leave a strait between them, or a neck of land joins them */
  narrows(){Big.run(()=>this.narrows1())},
  narrows1(){const{N,H,sea,R,sc,no}=this.c;const bm=Big.mark();let br=0,st=0;for(let g=0;g<7;g++){Big.back(bm);const{L,S}=this.comps(0),E=[];for(let y=14;y<N-14;y+=2)for(let x=14;x<N-14;x+=2){const i=y*N+x;if(L[i]>=0&&S[L[i]]>260*sc&&(L[i-2]<0||L[i+2]<0||L[i-2*N]<0||L[i+2*N]<0))E.push([x,y,L[i]])}
      const B=new Map();for(let a=0;a<E.length;a++)for(let b=a+1;b<E.length;b++){const p=E[a],q=E[b];if(p[2]===q[2])continue;const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<5||d>34)continue;const k=Math.min(p[2],q[2])+':'+Math.max(p[2],q[2]),o=B.get(k);if(!o||d<o[0])B.set(k,[d,p,q])}
      const C=[...B.values()].filter(o=>!this.c.keep.some(k=>k[3]&&Math.hypot(k[0]-(o[1][0]+o[2][0])/2,k[1]-(o[1][1]+o[2][1])/2)<24)).sort((a,b)=>a[0]-b[0]);if(!C.length||st+br>=4)return;const[d,p,q]=C[0],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,bridge=br<1&&d<26&&R()<.4,ux=(q[0]-p[0])/d,uy=(q[1]-p[1])/d;
      const P=[];for(let s=-5;s<=d+5;s++)P.push([p[0]+ux*s+Math.sin(s*.35)*.9*-uy,p[1]+uy*s+Math.sin(s*.35)*.9*ux]);
      const gapw=bridge?0:2.6+R()*.5;this.along(P,9,(i,ds,k)=>{const s=k-5,mid=Math.abs(s-d/2),w=bridge?2.6+Math.max(0,mid-3)*.35:3.4+Math.max(0,mid-gapw)*.42+1.5*(no((i%N)*.3,(i/N|0)*.3,2)-.5);if(!bridge&&mid<gapw+.2){if(ds<9)H[i]=Math.min(H[i],sea-.03);return}if(ds<w&&H[i]<sea+.03)H[i]=Math.max(H[i],sea+.018+.02*(1-ds/w))});
      if(!bridge)this.channel(Array.from({length:19},(_,k)=>[mx-uy*(k-9),my+ux*(k-9)]),gapw,.03);
      this.c.keep.push([mx,my,9,1]);bridge?br++:st++}},
  bays(){const{N,H,sea,R,sc,no}=this.c;const D=this.inland();let n=0;for(let t=0;t<1500&&n<Math.round(6*Math.max(.5,sc));t++){const x=N*(.1+R()*.8),y=N*(.1+R()*.8),d=D[(y|0)*N+(x|0)];if(d<8||d>12||this.c.keep.some(k=>Math.hypot(k[0]-x,k[1]-y)<k[2]+15)||this.at(x,y)>this.c.mtn-.05)continue;let go=null;for(let k=0;k<32;k++){const a=k/32*6.283,X=x+Math.cos(a)*(d+3),Y=y+Math.sin(a)*(d+3);if(this.rim(X,Y)>15&&D[(Y|0)*N+(X|0)]===0){go=[X,Y];break}}if(!go)continue;
      const r=5+R()*2.4;for(let Y=Math.floor(y-r-1);Y<=y+r+1;Y++)for(let X=Math.floor(x-r-1);X<=x+r+1;X++){const e=Math.hypot(X+.5-x,Y+.5-y)/r+(no(X*.2,Y*.2,2)-.5)*.5;if(e<1&&X>1&&Y>1&&X<N-2&&Y<N-2)H[Y*N+X]=Math.min(H[Y*N+X],sea-.012-.05*(1-e))}
      const L=Math.hypot(go[0]-x,go[1]-y),P=[];for(let s=0;s<=L+3;s++)P.push([x+(go[0]-x)*s/L,y+(go[1]-y)*s/L]);this.channel(P,2.9,.025);this.c.keep.push([x,y,9]);n++}},
  /* rivers sink into the land they cross: called after the first look at the water (Gen: between the hydrology passes) */
  /* the drafts of the land are not needed any more (12 MB in a great world) */
  tidy(){this.c=null;this.D=null},
  rivers(){const{N,H,M,sea,OM}=W;for(const C of Hydro.chains)for(let k=0;k<C.length;k+=2){const p=C[k];if(p.w<.95||p.h<sea+.006)continue;const r=2.2+p.w*2.1;for(let y=Math.max(1,Math.floor(p.y-r));y<=Math.min(N-2,Math.ceil(p.y+r));y++)for(let x=Math.max(1,Math.floor(p.x-r));x<=Math.min(N-2,Math.ceil(p.x+r));x++){const d=Math.hypot(x+.5-p.x,y+.5-p.y);if(d>r)continue;const i=y*N+x;if(H[i]<sea||W.Vo[i]>.02)continue;const t=Math.max(sea+.006,p.h+.002+Math.max(0,d-p.w*.7)*.0085);if(H[i]>t)H[i]=t;if(M[i]<.6&&H[i]>=sea)M[i]=Math.min(.6,M[i]+.02*(1-d/r))}}},
};

;
