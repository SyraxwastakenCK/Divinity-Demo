/* ---- src/world/generator.js ---- */
'use strict';
/* ===== World generation: terrain, climate, rivers, volcanoes. Pure data, no drawing. ===== */
const DAY=40,YEAR=DAY*8;   // seconds of simulation per day / year
let W=null;
/* Biome of a cell. so = seasonal temperature offset: bio() uses the current season, bioAt(i,0) is the climate baseline (vegetation uses that so forests don't flicker with the seasons). */
const bioAt=(i,so)=>{const h=W.H[i];if(h<W.sea)return 0;if(W.Vo[i]>.15)return 7;if(W.g3)return Planet.bio(i,so);const t=W.T[i]+so,m=W.M[i];
 if(h>W.mtn)return t<.3||h>W.mtn+(1-W.mtn)*.6?8:6;if(h<W.sea+.012)return 1;if(t<.3)return 5;if(m<.32&&t>.55)return 4;return m>.58?3:2};
const bioB=i=>BIO_BASE[bioAt(i,0)];   /* which of the first nine biomes it behaves like (planet.js) */
const bio=i=>bioAt(i,W.so*.64);   /* the ground's own cover follows the seasons only in part: what lies on it is snow (sim/snow.js) */
const shade=(x,y)=>{const{N,H}=W;return cl((H[Math.min(N-1,y+1)*N+Math.min(N-1,x+1)]-H[Math.max(0,y-1)*N+Math.max(0,x-1)])*8,-.7,.7)};
function cone(H,Vo,N,cx,cy,R,mtn){for(let y=Math.max(0,cy-R|0);y<=Math.min(N-1,cy+R);y++)for(let x=Math.max(0,cx-R|0);x<=Math.min(N-1,cx+R);x++){const d=Math.hypot(x-cx,y-cy);if(d<R){const j=y*N+x;Vo[j]=Math.max(Vo[j],1-d/R*.85);H[j]=Math.max(H[j],mtn+.02*(1-d/R))}}}
const Gen={make(cfg){
 const N=cfg.size,K=N<=128?5:N<=192?4:3,S=N*K,sd=hashStr(String(cfg.seed)),nz=Noise(sd),nm=Noise(sd+1),nt=Noise(sd+2),nr=Noise(sd+3),r=rng(sd+4),n2=N*N,
 H=new Float32Array(n2),M=new Float32Array(n2),T=new Float32Array(n2),Vo=new Float32Array(n2),RN=new Float32Array(n2),SH=new Float32Array(n2),
 R=new Uint8Array(n2),Bi=new Uint8Array(n2),O=new Uint8Array(n2),isl=cfg.type==='islands',pg=cfg.type==='pangaea',bl=[],g3=(cfg.gen||1)>=3,op=cfg.opt||{};   /* op: the maker's wishes (ui/menu.js); without them the world is the one its seed always gave */
 for(let i=0,c=op.conts||(isl?g3?18:14:pg?1:g3?6:4);i<c;i++)bl.push([pg?.5:.12+r()*.76,pg?.5:.12+r()*.76,isl?.06+r()*.09:pg?.4:.15+r()*.1]);
 if(g3&&!pg)Planet.spread(bl,isl,r);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N,wu=u+(nz(u*3,v*3+9,3)-.5)*.25,wv=v+(nz(u*3+7,v*3,3)-.5)*.25;let m=0;
  for(const b of bl)m=Math.max(m,1-Math.hypot(wu-b[0],wv-b[1])/b[2]);m=Math.max(m,0);
  H[i]=(nz(u*8,v*8,6)*.5+m*.7+(1-Math.abs(nr(u*5,v*5,4)*2-1))*m*.25)*Math.min(1,.55+Math.min(u,v,1-u,1-v)*8);RN[i]=r()}
 const g2=(cfg.gen||1)>=2,LF={N,H,nz,nr,nm,bl,isl,pg,sd};if(g3)Planet.base(LF);else if(g2)Land.base(LF);   /* the lands of the second generation (landforms.js) */
 const so=Float32Array.from(H).sort(),sea=so[Math.floor((1-{islands:.27,continents:.37,pangaea:.43}[cfg.type]*(op.land||1))*n2)],mtn=so[Math.floor((1-(1-(g2?.988:.945))*(op.rough||1))*n2)];
 if(g2){LF.sea=sea;LF.mtn=mtn;if(g3)Planet.erode(LF);Land.shape(LF)}
 if(g3)Planet.climate(LF,T,M,op);else{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,u=x/N,v=y/N;
  T[i]=cl(.95-Math.abs(v-.5)*1.7+(nt(u*4,v*4,3)-.5)*.35-Math.max(0,H[i]-sea)*.9+(op.temp||0));
  /* the dry belts: sinking air on either side of the hot middle of the map (like the earth's subtropical deserts) dries
     the land there, more in some places than others, so real deserts form instead of scattered dry patches */
  const lat=Math.abs(v-.5)+(nt(u*3+5,v*3+5,3)-.5)*.16,belt=Math.exp(-(((lat-.19)/.1)**2)),dry=belt*cl(.35+1.1*nm(u*2.2+11,v*2.2+3,3));
  M[i]=cl((nm(u*5,v*5,4)-.5)*1.6+.5-dry*.72+(op.wet||0))}
 /* the land's own climate: far from the sea the air has lost its moisture (continental interiors are dry), and behind a
    mountain range, downwind, lies a rain shadow. The moisture field is then smoothed, so a desert passes into dry steppe
    and grassland over a broad belt instead of meeting a forest at a line. */
 {const bm=Big.mark(),D=Big.i32(n2).fill(-1),q=Big.i32(n2);let qh=0,qt=0;
  for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(H[i]<sea&&D[i]<0){D[i]=0;q[qt++]=i}
  while(qh<qt){const i=q[qh++],x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n2&&D[j]<0&&H[j]<sea){D[j]=0;q[qt++]=j}}   /* the open sea */
  qh=0;const q2=Big.i32(n2);let t2=0;for(let i=0;i<n2;i++)if(D[i]===0)q2[t2++]=i;
  while(qh<t2){const i=q2[qh++],x=i%N,d=D[i]+1;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n2&&D[j]<0){D[j]=d;q2[t2++]=j}}   /* distance inland */
  const west=r()<.5,sh=Big.f32(n2);   /* the prevailing wind: from the west or from the east of the map */
  for(let y=0;y<N;y++){let bar=0;for(let k=0;k<N;k++){const x=west?k:N-1-k,i=y*N+x;bar=Math.max(H[i],bar-.0045);sh[i]=cl((bar-Math.max(H[i],sea)-.06)/.14)}}
  for(let i=0;i<n2;i++){if(H[i]<sea)continue;const inl=sm(cl((D[i]/N-.05)/.16));M[i]=cl(M[i]-inl*.2-sh[i]*.24+(D[i]<4?.06:0)+(g2?LF.VA[i]*.2:0))}
  const M2=Big.f32(n2);for(let pass=0;pass<2;pass++){for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=0,c=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;a+=M[yy*N+xx];c++}M2[y*N+x]=a/c}M.set(M2)}
  for(let i=0;i<n2;i++)M[i]=cl(.5+(M[i]-.5)*1.22);Big.back(bm)}}
 /* sand seas: in the heart of a desert the wind piles the sand into long dune ridges (a little relief, no biome change) */
 const DU=new Float32Array(n2),ang=r()*Math.PI,ca=Math.cos(ang),sa=Math.sin(ang);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=H[i];if(h<sea+.03||h>mtn-.04)continue;const ds=sm(cl((.28-M[i])/.12))*sm(cl((T[i]-.58)/.1));if(ds<=0)continue;
  const u=x/N,v=y/N,erg=sm(cl((nr(u*3.5+2,v*3.5+7,3)-.42)/.16));if(erg<=0)continue;const s=(x*ca+y*sa)*.26+nz(u*7+3,v*7,2)*4.5,ph=s-Math.floor(s),
    rid=ph<.7?ph/.7:(1-ph)/.3;   /* a gentle windward slope and a steep slip face */
  DU[i]=ds*erg;H[i]=h+(rid*rid*(3-2*rid)-.35)*.03*ds*erg*cl((h-sea-.03)/.03)}
 /* stony desert (hamada, reg): where no sand gathers, on raised ground and the flanks of hills */
 const HA=new Uint8Array(n2);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;if(H[i]<sea+.02||DU[i]>.25)continue;const u=x/N,v=y/N;if(nr(u*6+31,v*6+17,3)+(H[i]-sea)/(mtn-sea)*.5>.7)HA[i]=1}
 /* oases are dug after the rivers are known (Gen.oases, called from build() between two hydrology passes) */
 const oases=[],OM=new Uint8Array(n2);   /* OM: oasis ground (the hollow), kept dry by the hydrology except the pool itself */
 /* rivers and lakes are built after this by src/world/hydrology.js (Hydro.build) */
 const vol=[];for(let k=0,c=g3?Math.max(1,N/170|0):g2?Math.max(1,N/110|0):Math.max(1,N/70|0);k<c;k++)for(let t=0;t<(g3?2500:200);t++){const x=r()*N|0,y=r()*N|0;if(H[y*N+x]>mtn){const q=N/45+2,u=r();if(g2&&(LF.keep.some(k=>Math.hypot(k[0]-x,k[1]-y)<k[2]+q)||vol.some(v=>Math.hypot(v[0]-x,v[1]-y)<q*3)))continue;
   vol.push([x,y,q,k===0||u<.34?'active':u<.72?'dormant':'extinct']);cone(H,Vo,N,x,y,q,mtn);break}}
 /* not every volcano is awake: a dormant one has a cold crater (only steam and sulphur), an extinct one is a worn
    cone with a crater lake, slowly greening; only active ones hold lava (W.Vo is the heat of the ground) */
 for(const[x,y,q,st]of vol){if(st==='active')continue;const f=st==='dormant'?.56:.17;
   for(let yy=Math.max(0,y-q|0);yy<=Math.min(N-1,y+q);yy++)for(let xx=Math.max(0,x-q|0);xx<=Math.min(N-1,x+q);xx++){const d=Math.hypot(xx-x,yy-y);if(d<q)Vo[yy*N+xx]=Math.min(Vo[yy*N+xx],f*(1-d/q*.85))}}
 Land.tidy();return{g3,N,K,S,H,M,T,Vo,RN,SH,R,Bi,O,DU,HA,oases,OM,sea,sea0:sea,mtn,vol,so:0,time:0,cfg,_r:r}},
 /* oases: in the deserts, where ground water comes up, a pool fed by a spring. The pool is real water (dug below the
    water level, so people and beasts drink from it); the ground round it is levelled, a little moister, and planted
    with date palms (src/world/zones.js). W.oases is read by the props (the painted oasis over the pool). Called once the
    rivers are known, so an oasis is never put where a river runs (a river would drain into its hollow). */
 oases(){const{N,H,M,T,Vo,DU,OM,oases,sea,mtn}=W,r=W._r;
 const cand=[];
 for(let y=17;y<N-17;y+=3)for(let x=17;x<N-17;x+=3){const i=y*N+x;if(H[i]>=sea+.03&&H[i]<sea+(W.g3?.15:.11)&&M[i]<.27&&T[i]>(W.g3?.53:.6))cand.push(i)}
 for(let k=cand.length-1;k>0;k--){const j=r()*(k+1)|0,t=cand[k];cand[k]=cand[j];cand[j]=t}
 const want=Math.max(cand.length>40?2:0,Math.round(cand.length/(W.g3?26:40)));
 for(const i of cand){if(oases.length>=want)break;const x=i%N,y=i/N|0;if(oases.some(o=>Math.hypot(o.x-x,o.y-y)<22))continue;
  let ok=true;for(let dy=-5;dy<=5&&ok;dy++)for(let dx=-5;dx<=5;dx++){const j=(y+dy)*N+x+dx;if(H[j]<sea||H[j]>mtn-.03||M[j]>(W.g3?.4:.32)){ok=false;break}}if(!ok)continue;
  const lim=((oases.length%3===0?8.9:7.9)+2.5)**2;   /* clear of rivers and shores just past the palm ring */
  /* a true oasis: out in the desert, fed from below - no river running into it, no sea or lake beside it, no volcano */
  for(let dy=-16;dy<=16&&ok;dy++)for(let dx=-16;dx<=16;dx++){const xx=x+dx,yy=y+dy,d2=dx*dx+dy*dy;if(xx<0||yy<0||xx>=N||yy>=N||d2>256)continue;const j=yy*N+xx;if(Vo[j]>.02||d2<=lim&&(W.R[j]||H[j]<sea)){ok=false;break}}if(!ok)continue;
  const great=oases.length%3===0,kind=great?'oasis_great':['oasis_palms','oasis_falls','oasis_twin','oasis_ruins'][r()*4|0],rl=great?2.6:1.75,rs=great?4.4:3.4,rg=rs+4.5;
  const ro=rg+3,base=sea+.008;   /* an oasis lies in a hollow: level round the pool, the desert rising gently away from it */
  for(let dy=-Math.ceil(ro);dy<=Math.ceil(ro);dy++)for(let dx=-Math.ceil(ro);dx<=Math.ceil(ro);dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=N||yy>=N)continue;const j=yy*N+xx,d=Math.hypot(dx,dy);if(d>ro)continue;
   if(d<rl)H[j]=sea-.004-.012*(1-d/rl);                                                     /* the pool */
   else if(H[j]>base){const f=sm(cl((d-rs)/(ro-rs)));H[j]=base+(H[j]-base)*f;DU[j]*=f}      /* level ground round it */
   if(d<rg)M[j]=Math.min(.3,Math.max(M[j],M[j]+.22*(1-d/rg)))}
  for(let dy=-Math.ceil(ro);dy<=Math.ceil(ro);dy++)for(let dx=-Math.ceil(ro);dx<=Math.ceil(ro);dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<N&&yy<N&&Math.hypot(dx,dy)<=ro)OM[yy*N+xx]=1}
  oases.push({x:x+.5,y:y+.5,kind,rl,rs,rg})}
 },
 /* after the second hydrology pass: an oasis that a river found after all is no oasis (its pool stays, a small lake) */
 checkOases(){const{N}=W;W.oases=W.oases.filter(o=>{for(let dy=-12;dy<=12;dy++)for(let dx=-12;dx<=12;dx++){const x=(o.x|0)+dx,y=(o.y|0)+dy;if(x<0||y<0||x>=N||y>=N||Math.hypot(dx,dy)>o.rg+1)continue;if(W.R[y*N+x])return false}return true})}};
function flood(){const{N,H,O,sea}=W,st=[];O.fill(0);
 for(let k=0;k<N;k++)for(const i of[k,(N-1)*N+k,k*N,k*N+N-1])if(H[i]<sea&&!O[i]){O[i]=1;st.push(i)}
 while(st.length){const i=st.pop(),x=i%N;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<N*N&&!O[j]&&H[j]<sea){O[j]=1;st.push(j)}}}

;
