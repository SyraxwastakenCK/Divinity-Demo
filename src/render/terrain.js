/* ---- src/render/terrain.js ---- */
'use strict';
/* ===== Terrain rendering: per-pixel procedural biome textures, chunked level-of-detail cache, coastlines, rivers. ===== */
let SALT=0,CR=0,CG=0,CB=0;
const II=new Int32Array(4),WW=new Float32Array(4),cache=new Map(),Q=new Set(),mx=(a,b,t)=>a+(b-a)*t,FL=[[255,255,255],[255,226,90],[246,150,190],[180,140,240],[255,160,80]],LF=[[150,92,40],[176,124,44],[124,64,32]];
let cpx=0,stamp=0;
const hx=(x,y)=>{let n=Math.imul(x+SALT,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return n^n>>>16};
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),u=x-xi,v=y-yi,s=u*u*(3-2*u),t=v*v*(3-2*v),a=(hx(xi,yi)>>>0)/4294967296,b=(hx(xi+1,yi)>>>0)/4294967296,c=(hx(xi,yi+1)>>>0)/4294967296,d=(hx(xi+1,yi+1)>>>0)/4294967296;return a+(b-a)*s+(c-a)*t+(a-b-c+d)*s*t};
/* ===== Painted ground textures (tools/groundtex.py: assets/terrain/g_*.png, seamless, 256 px) =====
   Each biome is painted from these textures: every texel samples a texture twice (straight, and turned and scaled)
   and cross-fades the two with slow noise, so the repeat never shows; textures blend with each other by moisture,
   dryness, slope and broad noise; far away a smaller copy (mip) is used so nothing shimmers. The old procedural
   painting stays as the fallback (textures not loaded, or the page opened from the disk). */
let TEXM=.5,TEXS=0,TEXDU=0,TEXHA=0,TR=0,TG=0,TB=0;
const GroundTex={ready:false,T:{},
  NAMES:['sand_smooth','sand_ripples','sand_pebbles','sand_rocky','sand_cracked','grass_lush','grass_flowers','grass_patchy','grass_forest','grass_dry','grass_rocky',
    'snow_powder','snow_drifts','ice','snow_mud','snow_tundra','snow_tracks','basalt','ash','scoria','sulphur','obsidian','lava_lake','lava_bubbles','lava_river','lava_crust','lava_cooling','lava_shore','lava_plates','lava_glow'],
  /* the same paintings four times as sharp (tools/ground, dist/assets_30.js): these lie larger on the land and upright on the screen, as they
     were painted, where the small ones lay turned and squashed with the map. A small one is opened only where its sharp one is missing. */
  HD:['sand_smooth','sand_ripples','sand_pebbles','sand_rocky','sand_cracked','grass_lush','grass_flowers','grass_patchy','grass_forest','grass_dry','grass_rocky','snow_powder','snow_drifts','ice','snow_mud','snow_tundra','basalt','ash','scoria','rock'],
  BIG:n=>n==='rock'?1.7:/^(sand|snow)/.test(n)?1.5:n==='ice'?1.7:2.1,
  async load(){try{const img=async src=>Lean.real(await Lean.img(src)),has=k=>!!(window.TREE_ASSETS&&TREE_ASSETS[k])&&!this.old;
      const one=async(n,key,S)=>{const im=await img(asset(key,'assets/terrain/g_'+n+'.png')),c=el('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,S,S);if(LEAN)im.close?im.close():im.src!==undefined&&(im.onload=null,im.src='');
        const P=g.getImageData(0,0,S,S).data,D=new Uint8Array(S*S*3);for(let i=0,j=0;i<P.length;i+=4){D[j++]=P[i];D[j++]=P[i+1];D[j++]=P[i+2]}c.width=c.height=0;
        const M=[{s:S,d:D}];while(M[M.length-1].s>8){const a=M[M.length-1],s2=a.s>>1,d=new Uint8Array(s2*s2*3),w=a.s*3;
          for(let y=0,o=0;y<s2;y++)for(let x=0;x<s2;x++)for(let k=0;k<3;k++){const i=y*2*w+x*6+k;d[o++]=(a.d[i]+a.d[i+3]+a.d[i+w]+a.d[i+w+3]+2)>>2}M.push({s:s2,d})}
        const t=M[M.length-1].d;let l=0;for(let i=0;i<t.length;i+=3)l+=t[i]*.3+t[i+1]*.59+t[i+2]*.11;M.hd=S>256?this.BIG(n):0;M.soft=/^(snow_[pd]|ice|sand_s)/.test(n);M.l=l/(t.length/3);this.T[n]=M};
      const L=this.NAMES.filter(n=>!this.HD.includes(n)||!has('tx_h_'+n)).map(n=>[n,'tx_g_'+n,256]).concat(this.HD.filter(n=>has('tx_h_'+n)).map(n=>[n,'tx_h_'+n,512]));
      await Promise.all([0,1,2,3].map(async()=>{while(L.length)await one(...L.shift())}));this.LV.clear();this.LH.clear();
      this.ready=true;if(W&&W.L){refresh();cache.clear();cpx=0;if(typeof Ground!=='undefined')Ground.dirty1=Ground.force1=true}}
    catch(e){console.warn('ground textures not loaded: procedural ground',e);this.ready=false}},
  /* colour of texture n at map point (gx,gy), one repeat every rep cells (into TR,TG,TB) */
  /* (hot: several calls per terrain pixel) the mip level per repeat is cached for the current texel density, the
     cross-fade weight is shared by every texture sampled at the same point, and the textures (powers of two) wrap by mask */
  LV:new Map(),LH:new Map(),LVD:0,wx:NaN,wy:NaN,ww:0,wh:0,uu:0,vv:0,ex:0,sl:0,
  s(n,gx,gy,rep){const M=this.T[n];if(!M){TR=TG=TB=128;return}
    if(this.LVD!==TEXD){this.LVD=TEXD;this.LV.clear();this.LH.clear()}
    if(gx!==this.wx||gy!==this.wy){this.wx=gx;this.wy=gy;const q=vn(gx*.42+5,gy*.42+9);this.ww=sm(cl((q-.3)/.4));this.wh=sm(cl((vn(gx*.21+5,gy*.21+9)*.8+q*.2-.47)/.06));this.uu=(gx-gy)*.70711;this.vv=(gx+gy)*.35355;this.ex=this.sl=0;if(Relief.CL&&Relief.N===W.N&&TEXD>7)this.hill(gx,gy)}
    if(M.hd){this.at(M,this.uu,this.vv,rep);return}
    let lv=this.LV.get(rep);if(lv===undefined){lv=Math.max(0,Math.min(M.length-1,Math.round(Math.log2(256/(rep*TEXD)+1e-6))));this.LV.set(rep,lv)}
    const m=M[Math.min(lv,M.length-1)],S=m.s,S1=S-1,d=m.d,w=this.ww;
    const u1=gx/rep,v1=gy/rep,u2=(gx*.8-gy*.6)/rep*1.13+.37,v2=(gx*.6+gy*.8)/rep*1.13+.71,
      i1=((((v1*S)|0)&S1)*S+(((u1*S)|0)&S1))*3,i2=((((v2*S)|0)&S1)*S+(((u2*S)|0)&S1))*3;
    TR=d[i1]+(d[i2]-d[i1])*w;TG=d[i1+1]+(d[i2+1]-d[i1+1])*w;TB=d[i1+2]+(d[i2+2]-d[i1+2])*w},
  /* on a hillside the painting follows the screen, not the map: it is not drawn out down the slope. ex: how much coarser it must be read there */
  hill(x,y){const N=W.N,M=N+1,CL=Relief.CL,xi=x<0?0:x>=N?N-1:x|0,yi=y<0?0:y>=N?N-1:y|0,u=x-xi,v=y-yi,i=yi*M+xi,a=CL[i],b=CL[i+1],c=CL[i+M],d=CL[i+M+1],p=(b-a)*(1-v)+(d-c)*v,q=(c-a)*(1-u)+(d-b)*u;
    this.sl=cl(Math.hypot(p,q)*1.617-.35);this.vv-=a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;const e=Math.max(Math.abs(.354-p),Math.abs(.354-q));this.ex=e>1?Math.min(4,Math.round(Math.log2(e/.707))):0},
  /* a sharp painting at a point of the screen plane (u across, v down, in cells): whole regions take one of two pieces of it, so no repeat is seen and
     nothing is washed out by lying over itself; between two points of the painting the colour is run smoothly when it is seen from very near */
  at(M,u,v,rep,one){rep*=M.hd;let lv=this.LH.get(rep);if(lv===undefined){lv=Math.max(0,Math.min(M.length-1,Math.round(Math.log2(362/(rep*TEXD)+1e-6))));this.LH.set(rep,lv)}
    lv=Math.min(M.length-1,lv+this.ex);const m=M[lv],S=m.s,S1=S-1,d=m.d,w=one?0:this.wh,k=S/rep;
    if(w<1){this.px(d,S,S1,u*k,v*k,lv);if(w<=0)return}
    const r=TR,g=TG,b=TB;this.px(d,S,S1,u*k*.91+S*.43,v*k*.91+S*.29,lv);if(w<1){TR=r+(TR-r)*w;TG=g+(TG-g)*w;TB=b+(TB-b)*w}},
  px(d,S,S1,x,y,lv){if(lv){const i=((Math.floor(y)&S1)*S+(Math.floor(x)&S1))*3;TR=d[i];TG=d[i+1];TB=d[i+2];return}
    const xa=Math.floor(x),ya=Math.floor(y),fx=x-xa,fy=y-ya,a=(ya&S1)*S,b=((ya+1)&S1)*S,p=xa&S1,q=(xa+1)&S1,i=(a+p)*3,j=(a+q)*3,k=(b+p)*3,l=(b+q)*3,A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,D=fx*fy;
    TR=d[i]*A+d[j]*B+d[k]*C+d[l]*D;TG=d[i+1]*A+d[j+1]*B+d[k+1]*C+d[l+1]*D;TB=d[i+2]*A+d[j+2]*B+d[k+2]*C+d[l+2]*D},
  /* rock: the brightness of the basalt painting (its cracks and facets) as a factor around 1, for any rock colour */
  /* bare rock in its own paint, turned to the colour (r,g,b) of the place; on a steep face the shader lays the painting itself (relief.js, same point, same size), as sharp as the screen: here only its colour */
  crag(gx,gy,rep,r,g,b){const M=this.T.rock;if(!M)return false;if(this.LVD!==TEXD){this.LVD=TEXD;this.LV.clear();this.LH.clear()}if(gx!==this.wx||gy!==this.wy)this.s('rock',gx,gy,rep);
    this.at(M,this.uu,this.vv,rep,1);const w=1-this.sl,l=1+((TR*.3+TG*.59+TB*.11)/M.l-1)*w;CR=mx(r*l,TR*r/144,.5*w);CG=mx(g*l,TG*g/135,.5*w);CB=mx(b*l,TB*b/121,.5*w);
    if(!this.sl&&TEXD>7){const t=sm(cl((vn(gx*.33+61,gy*.33+23)-.42)/.16));if(t>0){const q=r,u=g,v=b,a=CR,c=CG,e=CB;this.s('sand_rocky',gx,gy,2.2);const k=(TR*.3+TG*.59+TB*.11)/this.T.sand_rocky.l;CR=mx(a,q*k,t);CG=mx(c,u*k,t);CB=mx(e,v*k,t)}}   /* between the slabs of level rock lies scree */
    return true},
  rock(u,v,rep,base){this.s('basalt',u,v,rep);const L=(TR*.3+TG*.59+TB*.11)/255;return base*(.62+L*1.25)},
  /* cross-fade: the current colour (CR..) towards texture n by t */
  mix(n,gx,gy,rep,t){if(t<=0)return;this.s(n,gx,gy,rep);if(t<1&&TEXD>7){const M=this.T[n];   /* the light parts of the new painting (blades, stones, crusts) come through first: an edge that is drawn, not a haze of two pictures */
      if(M&&M.hd){const l=(TR*.3+TG*.59+TB*.11-M.l)/70,f=cl((TEXD-7)/9);t=mx(t,sm(cl((t-.5+l*.5)*2.4+.5)),f*(M.soft?.3:.85))}}if(t>=1){CR=TR;CG=TG;CB=TB}else{CR+=(TR-CR)*t;CG+=(TG-CG)*t;CB+=(TB-CB)*t}},
  /* the ground of biome b (false: not painted from textures) */
  paint(b,gx,gy,n1,n2,q){const big=vn(gx*.11+71,gy*.11+13),mid=vn(gx*.5+3,gy*.5+17);
    if(b===9){/* steppe: feather grass, silvery green to straw, bare earth between the tufts */this.mix('grass_patchy',gx,gy,1.8,1);this.mix('grass_dry',gx,gy,1.7,.35+.6*sm(cl((.42-TEXM+(big-.5)*.24)/.12)));this.mix('grass_lush',gx,gy,1.7,sm(cl((mid-.62)/.2))*.4);this.mix('grass_rocky',gx,gy,1.7,sm(cl((TEXS-.03)/.03))*.8);CR=CR*1.03+6;CG=CG*1.02+4;CB=CB*.98+6}
    else if(b===10){/* savanna: tall golden grass on red earth */this.mix('grass_dry',gx,gy,1.8,1);this.mix('sand_pebbles',gx,gy,2,sm(cl((mid-.52)/.2))*.42);this.mix('grass_patchy',gx,gy,1.7,sm(cl((TEXM-.42+(big-.5)*.2)/.12))*.6);CR=CR*1.1+4;CG=CG*1.0;CB=CB*.8}
    else if(b===11){/* the ice sheet: blue ice swept bare between long drifts */this.mix('snow_drifts',gx,gy,3.4,1);this.mix('ice',gx,gy,2.8,sm(cl((big*.6+mid*.4-.5)/.12))*.85);this.mix('snow_powder',gx,gy,2.6,sm(cl((n1-.6)/.2))*.6);CR*=.985;CB=Math.min(255,CB*1.02)}
    else if(b===12){/* taiga: needles, moss and lichen, the first snow in the hollows */this.mix('grass_forest',gx,gy,1.6,1);this.mix('snow_tundra',gx,gy,2,sm(cl((big-.42)/.3))*.4);this.mix('grass_rocky',gx,gy,1.8,sm(cl((mid-.66)/.14))*.6);CR*=.92;CG*=.97;CB=CB*1.02+4}
    else if(b===2){this.mix('grass_lush',gx,gy,1.6,1);this.mix('grass_flowers',gx,gy,1.8,sm(cl((mid-.55)/.2))*.8);
      this.mix('grass_dry',gx,gy,1.7,sm(cl((.36-TEXM+(big-.5)*.2)/.14))*.85);this.mix('grass_patchy',gx,gy,1.7,sm(cl((n2-.78)/.1))*.7);
      this.mix('grass_rocky',gx,gy,1.7,sm(cl((TEXS-.03)/.03)))}
    else if(b===3){this.mix('grass_forest',gx,gy,1.6,1);this.mix('grass_lush',gx,gy,1.6,sm(cl((mid-.6)/.2))*.5)}
    else if(b===1){this.mix('sand_smooth',gx,gy,2.4,1);this.mix('sand_pebbles',gx,gy,2,sm(cl((mid-.45)/.2)))}
    else if(b===4){/* three deserts: wind-rippled dunes (erg), gravel and rock pavement (hamada), and the sandy scrub between them */
      this.mix('sand_smooth',gx,gy,2.6,1);this.mix('sand_ripples',gx,gy,2.6,Math.min(1,sm(cl((big-.32)/.25))*.8+sm(cl(TEXDU/.3))*.6));
      this.mix('sand_pebbles',gx,gy,2.2,sm(cl((mid-.5)/.2))*.5*(1-sm(cl(TEXDU/.25))));
      this.mix('sand_cracked',gx,gy,2.2,sm(cl((.2-TEXM)/.08))*sm(cl((mid-.4)/.2))*(1-sm(cl(TEXDU/.2))));
      this.mix('sand_rocky',gx,gy,2,Math.max(sm(cl((TEXHA-.3)/.5))*(.65+.35*sm(cl((n2-.4)/.3))),sm(cl((n2-.8)/.1))*.6));
      if(TEXHA>.3){const k=1-.1*TEXHA;CR*=k*1.02;CG*=k;CB*=k*.94}}   /* desert varnish: the stony desert is darker and redder */
    else if(b===5){this.mix('snow_tundra',gx,gy,2,1);this.mix('snow_mud',gx,gy,2,sm(cl((mid-.6)/.15))*.8);this.mix('snow_powder',gx,gy,2.4,sm(cl((big-.55)/.15)))}
    else if(b===8){this.mix('snow_powder',gx,gy,2.6,1);this.mix('snow_drifts',gx,gy,3,sm(cl((mid-.42)/.2)));this.mix('snow_tracks',gx,gy,2.2,sm(cl((n2-.85)/.06))*.6)}
    else if(b===7){this.mix('basalt',gx,gy,2,1);this.mix('ash',gx,gy,2.2,sm(cl((mid-.45)/.2)));this.mix('scoria',gx,gy,2,sm(cl((n2-.7)/.12)))}
    else return false;
    const k=.92+big*.16;CR*=k;CG*=k;CB*=k;return true}
};
/* Meadow grass, built like real turf seen from above:
   - broad patches: lush green where the ground is moist, olive and straw-tinted where it dries out;
   - clumps a hand wide: denser, darker tussocks with thinner grass between, bare soil showing here and there;
   - up close (fine detail levels only, so far views never shimmer): single blades, each a short tapered stroke
     leaning its own way, dark at the base and sunlit at the tip, in two layers; clover leaves, a few daisies and
     buttercups, small soil specks. */
let TEXD=8;
const GRASS=[[64,104,34],[86,128,42],[112,148,56],[140,156,74],[160,152,90]];
function grassTex(gx,gy,v,q){
 const big=vn(gx*.22+31,gy*.22+7),mid=vn(gx*.9+3,gy*.9+11),dry=cl((big*.65+mid*.35-.5)*2.2+.5),
  clump=vn(gx*3.1+5,gy*3.1+2),clump2=vn(gx*7.3+1,gy*7.3+9);
 let t=cl(.25+dry*.6+(v-.5)*.25),k=Math.min(3.999,t*4),k0=k|0,f=k-k0,A=GRASS[k0],B=GRASS[k0+1];
 let r=mx(A[0],B[0],f),g=mx(A[1],B[1],f),b=mx(A[2],B[2],f);
 const dense=cl((clump-.42)*2.4)*.75+cl((clump2-.5)*2)*.25;r*=.86+.18*(1-dense);g*=.88+.16*(1-dense);b*=.85+.15*(1-dense);   /* tussocks darker and denser */
 if(clump<.2&&clump2<.45){const s=cl((.2-clump)*6)*.5;r=mx(r,118,s);g=mx(g,98,s);b=mx(b,64,s)}   /* thin grass, soil between */
 if(TEXD>=14){let lit=0,sh=0;
  for(const[F,o]of[[6,0],[9,.5]]){const sx=gx*F+o,sy=gy*F+o*1.7,ci=Math.floor(sx),cj=Math.floor(sy);
   for(let dj=-1;dj<=0;dj++)for(let di=-1;di<=0;di++){const h=hx(ci+di+F*7,cj+dj+F*13)>>>0,px=ci+di+.2+((h&255)/255)*.6,py=cj+dj+.25+((h>>8&255)/255)*.5,
     an=((h>>16&255)/255-.5)*1.5,L=.75+((h>>>24)/255)*.7,ux=Math.sin(an),uy=-Math.cos(an),dx=sx-px,dy=sy-py,al=dx*ux+dy*uy;   /* blade from (px,py) towards its tip */
    if(al<0||al>L)continue;const pr=Math.abs(dx*uy-dy*ux),w=.2*(1-al/L*.85);if(pr<w){const tip=al/L;if(tip>.55)lit=Math.max(lit,tip-.55);else sh=Math.max(sh,.55-tip)}}}
  r=r*(1-sh*.5)+lit*55;g=g*(1-sh*.45)+lit*60;b=b*(1-sh*.5)+lit*18;
  const h2=hx(Math.floor(gx*6)+17,Math.floor(gy*6)+29)>>>0,cx=Math.floor(gx*6)+.5,cy=Math.floor(gy*6)+.5,dd=Math.hypot(gx*6-cx-((h2&15)/15-.5)*.6,gy*6-cy-((h2>>4&15)/15-.5)*.6);
  const kind=h2>>>24;if(kind<6&&dd<.09+.03*(kind&1)){if(kind<2){r=246;g=244;b=232}else if(kind<4){r=246;g=208;b=48}else{r=104;g=140;b=58}}   /* daisies, buttercups, clover */
  else if(kind>250&&dd<.07){r=104;g=84;b=60}}   /* a soil speck */
 r+=q*10;g+=q*12;b+=q*5;CR=r;CG=g;CB=b}
/* Procedural biome ground textures, evaluated per pixel in world space so every zoom level gets real detail */
/* ===== Volcanoes, painted on the ground (the cone itself is in Relief; smoke, embers and eruptions in Volcano) =====
   active:  a crater lake of molten lava under a cracking black crust, glowing rim, lava rivers running down two or
            three gullies (bright near the crater, cooling to dark crust), black basalt and grey ash on the flanks;
   dormant: a cold crater floor with yellow sulphur crusts and steaming vents, grey-brown ash slopes cut by gullies;
   extinct: a blue-green crater lake inside a rocky rim, the flanks greening again. Returns 0 (not a volcano),
   1 (rock: shaded like the land) or 2 (lava: glows, not shaded). */
const VOL_CH=(v,k)=>{const s=(v[0]*73+v[1]*151+k*97)%360;return(s/360)*6.283};   /* the gullies lava runs down (shared with Volcano) */
function volTex(gx,gy,n1,n2,n3){let best=null,bd=1.25;for(const v of W.vol){const rn=Math.hypot(gx-v[0]-.5,gy-v[1]-.5)/v[2];if(rn<bd){bd=rn;best=v}}if(!best)return 0;
 const v=best,st=v[3]||'active',R=v[2],dx=gx-v[0]-.5,dy=gy-v[1]-.5,d=Math.hypot(dx,dy),rn=d/R,ang=Math.atan2(dy,dx),rc=.2,
  gul=Math.pow(Math.abs(Math.sin(ang*7+n1*2.2+v[0])),6)*cl((rn-rc)/.3),ash=vn(gx*1.3+40,gy*1.3)*.5+n2*.5;
 let r,g,b,emit=0,zone='slope',ch=0;
 if(st==='active'){
  if(rn<rc){zone='lake';const cr=vn(gx*5.5,gy*5.5),cr2=vn(gx*13+9,gy*13),ed=Math.abs(cr-.5);if(ed<.12-cr2*.05){r=255;g=mx(230,130,ed*8);b=mx(120,20,ed*8);emit=1}
    else{const c=cl((ed-.1)*6);r=mx(220,46,c);g=mx(90,30,c);b=mx(20,28,c);emit=c<.5?1:0}}   /* crust plates on the lava lake, bright cracks between them */
  else if(rn<rc+.06){zone='rim';const c=(rn-rc)/.06;r=mx(150,40,c)+n2*10;g=mx(46,34,c);b=mx(20,34,c)}   /* the rim, glowing from inside */
  else{r=mx(38,96,ash*cl(rn*1.3))+n2*12;g=mx(34,90,ash*cl(rn*1.3))+n2*10;b=mx(38,92,ash*cl(rn*1.3))+n2*10;const k=1-gul*.35;r*=k;g*=k;b*=k;
    for(let k2=0;k2<3;k2++){let da=ang-VOL_CH(v,k2)+(n1-.5)*.5*rn;da=Math.atan2(Math.sin(da),Math.cos(da));const w=(.06+.1*(1-rn))*R,dc=Math.abs(da)*d;
      if(rn<.92-k2*.12&&dc<w){const heat=cl(1-(rn-rc)/(.8-k2*.12)),edge=dc/w,cr=vn(gx*7+k2,gy*7);
        if(cr>.62-heat*.25&&edge<.8){r=255;g=mx(80,190,heat*(1-edge));b=20;emit=1;ch=2}else{ch=Math.max(ch,1);r=mx(60,150,heat*(1-edge)*.8);g=mx(36,50,heat*(1-edge));b=mx(32,24,heat);emit=heat>.6&&edge<.5?1:0}}}}}
 else if(st==='dormant'){
  if(rn<rc){zone='sulphur';const su=vn(gx*4+3,gy*4)>.6;r=su?mx(200,232,n3):mx(70,96,n2);g=su?mx(180,214,n3):mx(64,88,n2);b=su?mx(60,90,n3):mx(60,80,n2);if(n3>.95){r=g=b=235}}
  else if(rn<rc+.06){zone='rim0';r=86+n2*20;g=78+n2*18;b=72+n2*16}
  else{zone='ash';const t=cl(rn*1.2);r=mx(92,128,ash)*(1-gul*.3)+t*6;g=mx(84,116,ash)*(1-gul*.3)+t*6;b=mx(78,104,ash)*(1-gul*.3)}}
 else{   /* extinct */
  if(rn<rc*.85){zone='crlake';const dp=cl(1-rn/(rc*.85));r=mx(96,40,dp)+n2*8;g=mx(160,110,dp)+n2*8;b=mx(160,128,dp)+n2*6}
  else if(rn<rc+.07){zone='rim0';r=104+n2*24;g=98+n2*20;b=90+n2*18}
  else if(rn<.6){zone='green';const gr=cl((rn-.25)/.35)*cl(1-gul*1.6);r=mx(110,80,gr)+n2*14;g=mx(104,126,gr)+n2*14;b=mx(96,58,gr)+n2*8}
  else return 0}
 if(GroundTex.ready&&zone!=='crlake'){const T=GroundTex,s0=[CR,CG,CB],bright=()=>TR+TG*.6>330;   /* painted from the volcanic textures */
   if(zone==='lake'){T.s('lava_lake',gx,gy,1.3);r=TR;g=TG;b=TB;T.s('lava_bubbles',gx,gy,1.1);const w=sm(cl((vn(gx*1.7,gy*1.7)-.5)*3+.5));r+=(TR-r)*w;g+=(TG-g)*w;b+=(TB-b)*w;emit=1}
   else if(zone==='rim'){T.s('lava_shore',gx,gy,1.5);r=TR;g=TG;b=TB;emit=bright()?1:0}
   else if(zone==='sulphur'){T.s('sulphur',gx,gy,1.6);r=TR;g=TG;b=TB}
   else if(zone==='rim0'){T.s('basalt',gx,gy,1.6);r=TR;g=TG;b=TB}
   else{CR=0;CG=0;CB=0;T.mix(st==='active'?'basalt':'ash',gx,gy,1.9,1);T.mix(st==='active'?'ash':'scoria',gx,gy,2,sm(cl((ash-.45)/.2))*(st==='active'?.7:.5));T.mix('scoria',gx,gy,1.8,sm(cl((n2-.72)/.1))*.8);
     if(zone==='green')T.mix('grass_rocky',gx,gy,1.7,cl((rn-.25)/.35)*cl(1-gul*1.6));const k=1-gul*.3;r=CR*k;g=CG*k;b=CB*k;
     if(ch===2){T.s('lava_river',gx,gy,1.2);r=TR;g=TG;b=TB;emit=1}else if(ch===1){T.s('lava_cooling',gx,gy,1.4);r=r*.15+TR*.85;g=g*.15+TG*.85;b=b*.15+TB*.85;emit=bright()?1:0}}
   CR=s0[0];CG=s0[1];CB=s0[2]}
 if(rn>.72){const f=sm(cl((rn-.72+(n2-.5)*.14+(n1-.5)*.08)/.36));if(f>=1)return 0;CR=mx(r,CR,f);CG=mx(g,CG,f);CB=mx(b,CB,f);return emit?2:1}
 CR=r;CG=g;CB=b;return emit?2:1}
/* snow: soft drifts combed by the wind, blue-lilac shade in the hollows, a glitter of crystals up close */
function snowTex(gx,gy,n1,n2,n3,lo){const dr=Math.sin((gx*.9+gy*.45)*2.6+n1*7)*.5+.5,rp=Math.sin((gx*3.1+gy*1.4)*4+n2*5)*.5+.5,
  sh=cl((1-dr)*.5+(.5-n2)*.6+(lo||0),0,1)*.75;let r=mx(246,176,sh),g=mx(249,190,sh),u=mx(255,226,sh);const k=.97+rp*.05;r*=k;g*=k;u*=k;
  if(n3>.955){r=g=u=255}else if(n3<.04){r-=14;g-=10;u-=4}CR=r;CG=g;CB=u}
/* Procedural biome ground textures, evaluated per pixel in world space so every zoom level gets real detail */
function tex(b,gx,gy,n1,n2,n3,h){let r,g,u,v=n1*.6+n2*.4,q=n3-.5;
 if(GroundTex.ready&&b!==6&&GroundTex.paint(b,gx,gy,n1,n2,q))return;if(b>8)b=BIO_BASE[b];   /* painted textures */
 if(b===2){grassTex(gx,gy,v,q);r=CR;g=CG;u=CB}
 else if(b===3){const lf=n3>.88;r=lf?150:mx(32,58,v)+q*18;g=lf?96:mx(66,100,v)+q*30;u=lf?38:mx(32,50,v)+q*10;if(n1>.62&&!lf){g+=14;r-=6}}
 else if(b===4){const rp=Math.sin((gx*3+gy*1.6)*5+n1*12)*.5+.5,rk=n2>.72&&n1>.5,t=rp*.7+v*.3;r=rk?136+q*40:mx(224,244,t);g=rk?110+q*34:mx(176,210,t);u=rk?86+q*30:mx(100,144,t)}
 else if(b===5){/* tundra: snow lying in patches over moss and frozen grass */const t=sm(cl((n1-.38+(n2-.5)*.25)/.24));snowTex(gx,gy,n1,n2,n3,.1);const sr=CR,sg=CG,sb=CB,c=vn(gx*.7+11,gy*.7);
  const mr=mx(mx(104,150,n2),mx(128,104,n2),c)+q*16,mg=mx(mx(118,146,n2),mx(116,92,n2),c)+q*14,mb=mx(mx(84,104,n2),mx(96,78,n2),c)+q*10;   /* moss green to heather brown */r=mx(mr,sr,t);g=mx(mg,sg,t);u=mx(mb,sb,t)}
 else if(b===6){if(GroundTex.ready&&GroundTex.crag(gx,gy,2.5,128+n2*14,119+n2*13,107+n2*12)){r=CR;g=CG;u=CB}else if(GroundTex.ready){const k=GroundTex.rock(gx,gy,1.9,.95+(n1-.5)*.2);r=128*k;g=118*k;u=106*k}else{const t=(Math.sin(h*260+n1*8)*.5+.5)*.6+n2*.4;r=mx(88,166,t)+q*20;g=mx(82,152,t)+q*18;u=mx(80,138,t)+q*16;if(Math.abs(n2-.5)<.03){r*=.5;g*=.5;u*=.55}}}   /* bare mountain rock */
 else if(b===7){r=mx(34,76,v)+q*18;g=mx(28,64,v)+q*16;u=mx(32,66,v)+q*16}
 else if(b===8){snowTex(gx,gy,n1,n2,n3,0);r=CR;g=CG;u=CB}
 else{const rp=Math.sin((gx*5+gy*2.5)*6+n1*9)*5;r=mx(214,238,v)+q*14-rp;g=mx(186,214,v)+q*14-rp;u=mx(126,160,v)+q*12-rp}
 CR=r;CG=g;CB=u}
/* Smoothed steepness per cell (drives the cliff texture); rebuilt where the terrain changes */
function slopes(){const{N,H}=W;if(W.SL&&W.SL.length===N*N)return W.SL;W.SL=new Float32Array(N*N);slopeArea(0,0,N-1,N-1);return W.SL}
function slopeArea(x0,y0,x1,y1){const{N,H}=W,S=W.SL,sc=N/160,tmp=new Float32Array((x1-x0+3)*(y1-y0+3));if(!S)return;
 const xa=Math.max(0,x0-1),ya=Math.max(0,y0-1),xb=Math.min(N-1,x1+1),yb=Math.min(N-1,y1+1),w=xb-xa+1;
 for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const i=y*N+x,gx=(H[y*N+Math.min(N-1,x+1)]-H[y*N+Math.max(0,x-1)])*.5,gy=(H[Math.min(N-1,y+1)*N+x]-H[Math.max(0,y-1)*N+x])*.5;tmp[(y-ya)*w+(x-xa)]=Math.hypot(gx,gy)*sc}
 for(let y=Math.max(0,y0);y<=Math.min(N-1,y1);y++)for(let x=Math.max(0,x0);x<=Math.min(N-1,x1);x++){let a=0,n=0;
  for(let v=Math.max(ya,y-1);v<=Math.min(yb,y+1);v++)for(let u=Math.max(xa,x-1);u<=Math.min(xb,x+1);u++){a+=tmp[(v-ya)*w+(u-xa)];n++}
  S[y*N+x]=a/n*1.25}}
function paintLand(img,stride,ox,oy,x0,y0,wc,hc,D,wat){TEXD=D;
 const{N,H,Bi,SH,RN,R,Vo,sea}=W,ld=img.data,wd=wat?W.Wt.data:null,hi=D>=7,dec=false,f3=Math.min(34,D*.45),pxa=(x0-ox)*D,pya=(y0-oy)*D;
 const vnear=W.vol.length&&W.vol.some(v=>v[0]+.5+v[2]*1.3>x0&&v[0]+.5-v[2]*1.3<x0+wc&&v[1]+.5+v[2]*1.3>y0&&v[1]+.5-v[2]*1.3<y0+hc);   /* no cone within reach of this rectangle: skip the per-pixel volcano look-up */
 for(let py=pya;py<pya+hc*D;py++)for(let px=pxa;px<pxa+wc*D;px++){
  const gx=ox+(px+.5)/D,gy=oy+(py+.5)/D,fx0=gx-.5,fy0=gy-.5,xa=Math.floor(fx0),ya=Math.floor(fy0),fx=fx0-xa,fy=fy0-ya,xc=Math.max(0,xa),yc=Math.max(0,ya),xb=Math.min(N-1,xa+1),yb=Math.min(N-1,ya+1);
  II[0]=yc*N+xc;II[1]=yc*N+xb;II[2]=yb*N+xc;II[3]=yb*N+xb;WW[0]=(1-fx)*(1-fy);WW[1]=fx*(1-fy);WW[2]=(1-fx)*fy;WW[3]=fx*fy;
  const n1=vn(gx*2.3,gy*2.3),n2=vn(gx*9,gy*9+17),n3=hi?vn(gx*f3,gy*f3+5):.5,jn=vn(gx*6+3,gy*6+9)-.5;
  let h=0,sh=0,rv=0,vo=0,b1=1,b2=1,w1=-9,w2=-9;
  for(let k=0;k<4;k++){const i=II[k],w=WW[k];h+=H[i]*w;sh+=SH[i]*w;rv+=R[i]*w;vo+=Vo[i]*w;const q=w+jn*(RN[i]*2-1)*.7,bb=Bi[i]||1;if(q>w1){w2=w1;b2=b1;w1=q;b1=bb}else if(q>w2){w2=q;b2=bb}}
  const o=(py*stride+px)*4,hd=h+((n1-.5)*.026+(n2-.5)*.012)*(h>=sea?1:cl(1-(sea-h)/.012));   /* a ragged shore, but no sand blobs out in shallow water */
  if(!wd&&h<sea-.02&&hd<sea-.006){ld[o]=ld[o+1]=ld[o+2]=ld[o+3]=0;continue}   /* open water: nothing of the land shows there (fully transparent below), skip the texturing */
  if(wd){const dp=cl((sea-h)*5),v=(n1-.5)*16;let wr,wg,wb;
   if(dp<.35){const t=dp/.35;wr=mx(86,34,t);wg=mx(200,128,t);wb=mx(190,172,t)}else{const t=(dp-.35)/.65;wr=mx(34,10,t);wg=mx(128,42,t);wb=mx(172,98,t)}
   if(h<sea&&!W.O[Math.min(N-1,Math.max(0,gy|0))*N+Math.min(N-1,Math.max(0,gx|0))]){const dl=cl((sea-h)*30);wr=mx(98,34,dl);wg=mx(184,112,dl);wb=mx(192,166,dl)}   // lakes: fresh-water palette, same as rivers
   wd[o]=wr+v;wd[o+1]=wg+v;wd[o+2]=wb+v*.6;wd[o+3]=255}
  let a=sm(cl((hd-sea+.006)/.012));if(h<sea-.002)a*=.42*cl(1-(sea-h)/.014);   /* sand below the surface: seen faintly through the water, not as dry blobs */
  if(GroundTex.ready){const M=W.M;TEXM=M[II[0]]*WW[0]+M[II[1]]*WW[1]+M[II[2]]*WW[2]+M[II[3]]*WW[3];const SL=W.SL||slopes();TEXS=SL[II[0]]*WW[0]+SL[II[1]]*WW[1]+SL[II[2]]*WW[2]+SL[II[3]]*WW[3];
    if(W.DU){const D=W.DU,A=W.HA;TEXDU=D[II[0]]*WW[0]+D[II[1]]*WW[1]+D[II[2]]*WW[2]+D[II[3]]*WW[3];TEXHA=A[II[0]]*WW[0]+A[II[1]]*WW[1]+A[II[2]]*WW[2]+A[II[3]]*WW[3]}}
  tex(b1,gx,gy,n1,n2,n3,h);let r=CR,g=CG,b=CB;
  if(b2!==b1){const t=sm(cl((w1-w2)/.1));if(t<1){tex(b2,gx,gy,n1,n2,n3,h);const m=.5+.5*t;r=mx(CR,r,m);g=mx(CG,g,m);b=mx(CB,b,m)}}
  CR=r;CG=g;CB=b;const vp=vnear&&(vo>.002||h>sea)?volTex(gx,gy,n1,n2,n3):0;   /* by distance from the cone (volTex fades out itself), not by the cell grid */r=CR;g=CG;b=CB;
  if(vp===2){}   /* molten lava: its own light */
  else{const l=1+sh*(Relief.on?.3:1.05)+(n1-.5)*.1;r=(r*l-128)*1.08+128;g=(g*l-128)*1.08+128;b=(b*l-128)*1.08+128;if(h<sea+.02){r*=.88;g*=.9;b*=.92}
   if(h>sea+.015&&vo<.15){                                                             // elevation: steep ground becomes bare, layered rock (cliffs)
    const SL=slopes(),sl=SL[II[0]]*WW[0]+SL[II[1]]*WW[1]+SL[II[2]]*WW[2]+SL[II[3]]*WW[3],t=sm(cl((sl-.075+(n1-.5)*.02+(n2-.5)*.01)/.035));   /* only truly steep ground is bare rock */
    if(t>0){const st=Math.sin(h*620+n1*5+(n3-.5)*1.5)*.5+.5,sn=b1===8||b1===5&&n1>.5,k=(.8+.22*st)*(.9+.2*n2)*(1+sh*.9);
      let cr=sn?226*k:(132+(n3-.5)*22)*k,cg=sn?232*k:(120+(n3-.5)*18)*k,cb=sn?240*k:(106+(n3-.5)*14)*k;
      if(GroundTex.ready&&GroundTex.crag(gx,gy,2.5,sn?222:132,sn?230:121,sn?240:108)){const q=(.94+.1*st)*(1+sh*.6);if(sn){cr=mx(226,CR,.5)*q;cg=mx(232,CG,.5)*q;cb=mx(240,CB,.5)*q}else{cr=CR*q;cg=CG*q;cb=CB*q}CR=r;CG=g;CB=b}
      else if(GroundTex.ready){const rk=GroundTex.rock((gx-gy)*.71,h*58+(gx+gy)*.18,1.7,1)*(1+sh*.6);   /* real rock grain, laid upright on the cliff so it is not stretched */
        if(sn){const w=.75+.25*rk;cr=226*w;cg=232*w;cb=240*w}else{cr=(128+(n3-.5)*16)*rk*(.9+.2*st);cg=(118+(n3-.5)*12)*rk*(.9+.2*st);cb=(106+(n3-.5)*10)*rk*(.9+.2*st)}}
      if(st<.05){cr*=.8;cg*=.8;cb*=.83}                                                   // faint ledge lines between the rock layers
      r=mx(r,cr,t*.88);g=mx(g,cg,t*.88);b=mx(b,cb,t*.88)}}}
  let s=vo>.5?0:Hydro.at(gx+(n2-.5)*.14,gy+(n1-.5)*.14);const hbk=Hydro.bank,hdp=Hydro.dep,hfo=Hydro.foam;if(h<sea)s*=cl((h-sea+.02)/.02);   // river water from the smoothed centre lines
  if(dec&&a>.9&&s<.1&&b1!==8){const sx=gx*2,sy=gy*2,ci=Math.floor(sx),cj=Math.floor(sy),q=hx(ci*3+1,cj*5+2)>>>0,hv=(q&255)/256,jx=(q>>8&255)/256,jy=(q>>16&255)/256,sz=(q>>>24)/256,
   dx=sx-(ci+.2+.6*jx),dy=sy-(cj+.2+.6*jy),rr=.16+.2*sz;
   if(Math.hypot(dx,dy)<rr*(b1===6?1.5:1)&&hv<.5){let c=null;
    if(b1===2)c=hv<.28?[44+sz*30,112+sz*40,34]:hv<.34?FL[jx*5|0]:hv<.4?[128,124,116]:null;
    else if(b1===3)c=hv<.26?LF[jx*3|0]:hv<.32?[110,112,96]:null;
    else if(b1===4)c=hv<.2?[150,124,98]:hv<.25?[96,110,60]:null;
    else if(b1===5)c=hv<.2?[120,134,146]:hv<.3?[246,250,255]:null;
    else if(b1===6)c=[112,106,100];
    else if(b1===7)c=hv<.3?[24,20,24]:hv<.34?[255,140,40]:null;
    else c=hv<.15?[236,226,208]:null;
    if(c){const lt=1+(-dx-dy)/rr*.3;r=c[0]*lt;g=c[1]*lt;b=c[2]*lt}}}
  if(hbk>0&&s<=0&&vo<.5){const k=1-.2*hbk;r*=k;g*=k;b*=k*.97}                                    // wet, darker bank soil
  if(s>0){const sh=(n3-.5)*14;let wr=mx(98,34,hdp)+sh,wg=mx(184,112,hdp)+sh,wb=mx(192,166,hdp)+sh*.6;   // shallow edge -> deep channel
    if(hfo>.012){const fo=cl((hfo-.012)*30)*sm(cl((n2-.35)/.3))*(1-hdp*.5)*.85;wr=mx(wr,236,fo);wg=mx(wg,246,fo);wb=mx(wb,250,fo)}   // rapids
    r=mx(r,wr,s);g=mx(g,wg,s);b=mx(b,wb,s)}
  const f=h<sea-.002?0:cl(1-Math.abs(a-.3)*4)*(.3+.7*n2)*.6;r+=(255-r)*f;   /* surf only on the real shore */g+=(255-g)*f;b+=(255-b)*f;
  ld[o]=r;ld[o+1]=g;ld[o+2]=b;ld[o+3]=Math.max(a,s)*255}}
function bake(x0,y0,x1,y1){const{N}=W;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);
 if(LEAN){   /* a phone keeps no second copy of the two ground pictures: painted in strips, straight onto the canvases */
  const D=W.D0,w=x1-x0+1,A=W.LC.getContext('2d'),B=W.WC.getContext('2d');for(let y=y0;y<=y1;y+=32){const h=Math.min(32,y1-y+1),l=A.createImageData(w*D,h*D);W.Wt=B.createImageData(w*D,h*D);paintLand(l,w*D,x0,y,x0,y,w,h,D,1);A.putImageData(l,x0*D,y*D);B.putImageData(W.Wt,x0*D,y*D)}W.Wt=null}
 else paintLand(W.L,W.mp,0,0,x0,y0,x1-x0+1,y1-y0+1,W.D0,1);
 for(let l=1;l<W.LD.length;l++)for(let cy=y0>>3;cy<=y1>>3;cy++)for(let cx=x0>>3;cx<=x1>>3;cx++){if(pump.job&&pump.job.k===l*1e6+cy*1e3+cx)pump.job.r=0;const c=cache.get(l*1e6+cy*1e3+cx);if(!c)continue;c.st=1;
  /* the stale cells only (chunk-local, inclusive): a cell that changed costs a few hundred pixels, not the whole 8x8 chunk */
  const a0=Math.max(x0,cx*8)-cx*8,b0=Math.max(y0,cy*8)-cy*8,a1=Math.min(x1,cx*8+7)-cx*8,b1=Math.min(y1,cy*8+7)-cy*8,D=c.dr;c.dr=D?[Math.min(D[0],a0),Math.min(D[1],b0),Math.max(D[2],a1),Math.max(D[3],b1)]:[a0,b0,a1,b1]}}
function upload(x0,y0,x1,y1){if(typeof Ground!=='undefined')Ground.mark(x0,y0,x1+1,y1+1);if(LEAN)return;const{N,D0}=W,a=Math.max(0,x0)*D0,b=Math.max(0,y0)*D0,w=(Math.min(N-1,x1)+1)*D0-a,h=(Math.min(N-1,y1)+1)*D0-b;
 W.LC.getContext('2d').putImageData(W.L,0,0,a,b,w,h);W.WC.getContext('2d').putImageData(W.Wt,0,0,a,b,w,h)}
/* Chunk cache: 8x8-cell tiles baked on demand at the texel density the current zoom needs */
function bakeChunk(k){const l=k/1e6|0,cy=(k%1e6)/1e3|0,cx=k%1e3;const D=W.LD[l],w=8*D;let c=cache.get(k);
 if(c&&c.st&&c.dr){const R0=c.dr,wc=R0[2]-R0[0]+1,rows=Math.max(1,Math.min(R0[3]-R0[1]+1,Math.floor(7000/(wc*D*D)))),R=[R0[0],R0[1],R0[2],R0[1]+rows-1],hc=rows;   /* only the stale cells, a few rows at a time (about 7000 pixels) so no frame stalls */
  if(R[3]<R0[3]){c.dr=[R0[0],R[3]+1,R0[2],R0[3]];Q.add(k)}else{c.dr=null;c.st=0}c.t=stamp;
  if(typeof Ground!=='undefined')Ground.mark(cx*8+R[0],cy*8+R[1],cx*8+R[2]+1,cy*8+R[3]+1);
  const g=c.cv.getContext('2d'),img=g.createImageData(wc*D,hc*D);paintLand(img,wc*D,cx*8+R[0],cy*8+R[1],cx*8+R[0],cy*8+R[1],wc,hc,D,0);g.putImageData(img,R[0]*D,R[1]*D);return wc*hc}
 if(typeof Ground!=='undefined')Ground.mark(cx*8,cy*8,cx*8+8,cy*8+8);
 if(!c){c={cv:el('canvas'),px:w*w};c.cv.width=c.cv.height=w;cache.set(k,c);cpx+=c.px}
 const g=c.cv.getContext('2d'),img=g.createImageData(w,w);paintLand(img,w,cx*8,cy*8,cx*8,cy*8,8,8,D,0);g.putImageData(img,0,0);c.st=0;c.dr=null;c.t=stamp;return 64}
/* a new piece is painted row by row of cells, a few in one picture, and shown when it is whole: at the finest scale a piece in one go was a stop of its own, and there is one after the other while the view moves */
function bakeRows(k,t0){let J=pump.job;const l=k/1e6|0,cy=(k%1e6)/1e3|0,cx=k%1e3,D=W.LD[l],w=8*D;if(!J||J.k!==k||J.W!==W){if(J)J.cv.width=J.cv.height=0;J=pump.job={k,W,r:0,cv:el('canvas')};J.cv.width=J.cv.height=w;J.g=J.cv.getContext('2d')}
 while(J.r<8){const img=J.g.createImageData(w,D);paintLand(img,w,cx*8,cy*8+J.r,cx*8,cy*8+J.r,8,1,D,0);J.g.putImageData(img,0,J.r*D);J.r++;if(J.r<8&&performance.now()-t0>=5)return false}
 pump.job=null;cache.set(k,{cv:J.cv,px:w*w,st:0,dr:null,t:stamp});cpx+=w*w;if(typeof Ground!=='undefined')Ground.mark(cx*8,cy*8,cx*8+8,cy*8+8);return true}
function pump(){const t0=performance.now();
 /* missing chunks first, nearest first; a stale chunk (the biome under it changed) keeps its old picture and is re-baked
    at most a few times a second, so a living world does not keep the CPU baking terrain every frame */
 const staleOk=t0-(pump.st||0)>150;let cells=0;
 while(Q.size&&performance.now()-t0<5){let bk=0,bd=1e9,miss=false;for(const k of Q){const c=cache.get(k),m=!c;if(!m&&!staleOk)continue;if(m&&!miss){miss=true;bd=1e9}else if(!m&&miss)continue;const d=Math.hypot((k%1e3+.5)*8*W.K-cam.x,((k%1e6)/1e3|0+.5)*8*W.K-cam.y);if(d<bd){bd=d;bk=k}}if(!bk)break;const was=cache.get(bk);if(!was){const j=pump.job;if(j&&j.W===W&&j.r&&Q.has(j.k)&&!cache.has(j.k))bk=j.k;   /* what was begun first */if(!bakeRows(bk,t0))break;Q.delete(bk);cells+=64;continue}Q.delete(bk);cells+=bakeChunk(bk);if(was){pump.st=performance.now();if(cells>=40)break}}
 if(cpx>(LEAN?1.1e7:4.2e7))[...cache].sort((a,b)=>a[1].t-b[1].t).slice(0,cache.size>>1).forEach(([k,c])=>{if(LEAN&&c.t>=stamp-1)return;cpx-=c.px;cache.delete(k);if(LEAN)c.cv.width=c.cv.height=0})}
function land(){const{N,K,S,D0}=W,z=cam.z,need=Ground.pass&&Ground.tpc?Ground.tpc:K*z*Math.min(dpr,2);let lod=0;   /* as fine as the picture it goes into */
 if(need>D0*1.2){lod=W.LD.length-1;for(let l=1;l<W.LD.length;l++)if(W.LD[l]>=need*.92){lod=l;break}}
 if(!Ground.cr){Q.clear();stamp++}if(!lod){ctx.drawImage(W.LC,0,0,S,S);return}   /* a patch repaint keeps the queue of the rest of the view */
 const IV=Iso.view(1),CK=8*K,e=.7/(z*dpr);
 for(let cy=Math.max(0,Math.floor(IV.y0*K/CK));cy<=Math.min(N/8-1,Math.floor(IV.y1*K/CK));cy++)for(let cx=Math.max(0,Math.floor(IV.x0*K/CK));cx<=Math.min(N/8-1,Math.floor(IV.x1*K/CK));cx++){   /* the chunks under the (diamond-shaped) view */
  if(Ground.pass?!Ground.inF((cx+.5)*8,(cy+.5)*8,12):!Iso.on((cx+.5)*8,(cy+.5)*8,8*K*z*dpr))continue;
  if(Ground.cr){const a0=cx*8,b0=cy*8,a1=a0+8,b1=b0+8;   /* repainting patches: only the chunks under them. The patches are boxes on the screen-like
      picture (P=x-y across, Q=x+y down), wider than their map rectangles, so the test is in P,Q too */
   if(!Ground.cr.some(r=>a0-b1<=r[2]-r[1]+2&&a1-b0>=r[0]-r[3]-2&&a0+b0<=r[2]+r[3]+2&&a1+b1>=r[0]+r[1]-2))continue}
  const k=lod*1e6+cy*1e3+cx;let c=cache.get(k);if(!c||c.st)Q.add(k);
  for(let l=lod-1;!c&&l>0;l--)c=cache.get(l*1e6+cy*1e3+cx);
  if(c){c.t=stamp;ctx.drawImage(c.cv,cx*CK-e/2,cy*CK-e/2,CK+e,CK+e)}
  else ctx.drawImage(W.LC,cx*8*D0,cy*8*D0,8*D0,8*D0,cx*CK-e/2,cy*CK-e/2,CK+e,CK+e)}}
function touch(x0,y0,x1,y1,silent){const ex=[x0,y0,x1,y1];if(W.SL)slopeArea(x0-2,y0-2,x1+2,y1+2);const{N,SH,Bi}=W;x0=Math.max(0,x0-1);y0=Math.max(0,y0-1);x1=Math.min(N-1,x1+1);y1=Math.min(N-1,y1+1);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*N+x;SH[i]=shade(x,y);Bi[i]=bio(i)}
 bake(x0-1,y0-1,x1+1,y1+1);upload(x0-1,y0-1,x1+1,y1+1);if(!silent)DV.emit('terrainChanged',...ex)}
function refresh(){const{N,Bi}=W;for(let i=0;i<N*N;i++)Bi[i]=bio(i);flood();bake(0,0,N-1,N-1);upload(0,0,N-1,N-1)}
function setup(){const{N,SH}=W;W.D0=N<=128?6:N<=192?5:N<=720?4:3;   /* the far picture of the great worlds is a little coarser: 1080 cells at 4 would be more than a phone's canvas can hold */W.LD=W.D0<4?[W.D0,6,10,16,24,36,54,76,108]:[W.D0,10,16,24,36,54,76,108];W.mp=N*W.D0;SALT=hashStr(String(W.cfg.seed))&4095;cache.clear();Q.clear();cpx=0;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)SH[y*N+x]=shade(x,y);
 for(const k of['LC','WC']){W[k]=el('canvas');W[k].width=W[k].height=W.mp}
 if(LEAN){W.L=true;refresh();return}   /* see bake */
 W.L=W.LC.getContext('2d').createImageData(W.mp,W.mp);W.Wt=W.WC.getContext('2d').createImageData(W.mp,W.mp);refresh()}

;
