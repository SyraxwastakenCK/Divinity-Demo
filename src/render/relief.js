/* ---- src/render/relief.js ---- */
'use strict';
/* ===== Relief and the 3D ground =====
   The world has real height. The simulation keeps its own height map (W.H); from it the renderer builds a display
   relief:
     - river valleys are carved: the land sinks towards every river, deeper where the land around is high, so rivers
       run at the bottom of V and U shaped valleys and mountains stand above them;
     - mountains are drawn up a little more steeply, the whole relief is smoothed so slopes are soft;
     - the sea is a flat surface at height 0, a lake lies flat at the level of its lowest shore.
   lift(x,y) is the height of the ground at a map point, in cells of screen height (the camera looks down at 30
   degrees, so one cell of real height shows as 0.866 cells). Everything uses it:
     - the ground (terrain, water, paths, shadows, fields' soil...) is painted flat in map space into one picture and
       laid over a triangle mesh of the relief by WebGL (Ground), with real sun light on the slopes, darker hollows
       (valleys collect shade) and a depth buffer, so a ridge hides the land behind it;
     - every standing thing is lifted by the lift under its feet (Iso.sy), and a thing behind a ridge is cut off where
       the ridge's silhouette passes in front of it (Relief.occ).
   Without WebGL the old flat drawing is used. */
const Relief={
  on:false,ver:0,dirty:true,max:0,HS:10,CL:null,AO:null,
  ensure(){if(!W||!W.H)return;if(this.dirty||!this.CL||this.N!==W.N){this.build();this.dirty=false}},
  build(){Big.run(()=>this.build1())},
  build1(){
    const N=W.N,H=W.H,sea=W.sea,n=N*N,Hd=Big.get(Float32Array,n);Hd.set(H);const old=this.N===N&&this.CL,R=W.R||new Uint8Array(n);this.N=N;
    /* 1. valleys: distance to the nearest river (cells), the land sinks towards it */
    const D=Big.get(Uint8Array,n).fill(255),q=[];for(let i=0;i<n;i++)if(R[i]&&H[i]>=sea){D[i]=0;q.push(i)}
    const VR=Math.round(10*N/160);
    for(let h=0;h<q.length;h++){const i=q[h],x=i%N,d=D[i];if(d>=VR)continue;for(let e_=0,j;e_<4&&(j=e_===0?i-N:e_===1?i+N:e_===2?x>0?i-1:-1:x<N-1?i+1:-1,true);e_++)if(j>=0&&j<n&&D[j]>d+1){D[j]=d+1;q.push(j)}}
    for(let i=0;i<n;i++){if(D[i]>VR||H[i]<sea)continue;const rel=H[i]-sea,f=Math.pow(1-D[i]/(VR+1),1.5),cut=Math.min(.11,rel*.62)*f;Hd[i]=Math.max(sea+.001,H[i]-cut)}
    /* 2. rugged ridges and peaks on high ground (ridged noise grows with height), steeper mountains, then soft slopes */
    const top=W.mtn||sea+.3;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,d=Hd[i]-sea;if(d<=0)continue;
      const hi=cl((H[i]-(sea+top)/2)/(top-sea)),rg=1-Math.abs(vn(x*.16+9,y*.16)*2-1),rg2=1-Math.abs(vn(x*.37,y*.37+5)*2-1);
      Hd[i]=sea+d*(1+d*.7)+hi*(rg*.06+rg2*.025)*(D[i]<4?.3:1)}
    const tmp=Big.f32(n);for(let pass=0;pass<3;pass++){for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=0,w=0;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const u=x+dx,v=y+dy;if(u<0||v<0||u>=N||v>=N)continue;const k=dx||dy?(dx&&dy?.5:1):2;a+=Hd[v*N+u]*k;w+=k}tmp[y*N+x]=a/w}
      for(let i=0;i<n;i++)Hd[i]=H[i]<sea?Hd[i]:Math.max(sea+.0005,tmp[i])}
    /* 3. height per cell (screen cells), the sea flat at 0, each lake flat at its lowest shore */
    const L=old?this.L:new Float32Array(n),HS=this.HS;for(let i=0;i<n;i++){const d=Hd[i]-sea;L[i]=d>0?Math.min(16,HS*(d+.8*d*d)):0;if(W.cfg.gen>=2&&L[i]>3.2)L[i]=3.2+(L[i]-3.2)*.42}   /* the long ranges of the new worlds are kept lower, so that a pass is not hidden behind its own mountains */
    const seen=Big.u8(n);for(let i=0;i<n;i++){if(H[i]>=sea||W.O[i]||seen[i])continue;const comp=[i];seen[i]=1;let lo=1e9;
      for(let h=0;h<comp.length;h++){const j=comp[h],x=j%N;for(let e_=0,k;e_<4&&(k=e_===0?j-N:e_===1?j+N:e_===2?x>0?j-1:-1:x<N-1?j+1:-1,true);e_++){if(k<0||k>=n)continue;if(H[k]>=sea)lo=Math.min(lo,L[k]);else if(!seen[k]&&!W.O[k]){seen[k]=1;comp.push(k)}}}
      const lv=lo<1e9?Math.max(0,lo-.08):0;for(const j of comp)L[j]=lv}
    /* 3b. volcanoes: a real cone with a crater, standing on the land around it; an active one tallest with a lava
       lake just under its rim, a dormant one with a deep cold crater, an extinct one worn lower, a lake in its crater */
    for(const v of W.vol||[]){const[vx,vy,R]=v,st=v[3]||'active',cx=vx+.5,cy=vy+.5,rc=R*.2;let ring=0,c=0;
      for(let k=0;k<24;k++){const a=k/24*6.283,x=Math.round(cx+Math.cos(a)*R*1.05),y=Math.round(cy+Math.sin(a)*R*1.05);if(x>=0&&y>=0&&x<N&&y<N){ring+=L[y*N+x];c++}}ring=c?ring/c:0;
      const Hc=st==='active'?7.5:st==='dormant'?6.5:4.6,dep=st==='active'?.7:st==='dormant'?1.6:1.1,rim=ring+Hc;
      for(let y=Math.max(0,Math.floor(cy-R-1));y<=Math.min(N-1,Math.ceil(cy+R+1));y++)for(let x=Math.max(0,Math.floor(cx-R-1));x<=Math.min(N-1,Math.ceil(cx+R+1));x++){
        const i=y*N+x,dx=x+.5-cx,dy=y+.5-cy,d=Math.hypot(dx,dy);if(d>R)continue;let h;
        if(d>=rc){const t=(d-rc)/(R-rc),a=Math.atan2(dy,dx),gul=1-.06*Math.pow(Math.abs(Math.sin(a*7+vx)),6)*t;h=ring+Hc*Math.pow(1-t,1.45)*gul;const f=sm(cl((t-.8)/.2));h=h*(1-f)+Math.max(L[i],ring)*f}   /* the flanks, cut by gullies, easing into the land */
        else h=st==='extinct'&&d<rc*.85?rim-dep:rim-dep*Math.pow(1-(d/rc)**2,.6);   /* the crater bowl (a flat lake when extinct) */
        L[i]=Math.max(st==='extinct'?0:L[i]*.2,h)}}
    /* 4. corners (the mesh's vertices): the mean of the cells around them */
    const M=N+1,CL=old?this.CL:new Float32Array(M*M);let mx=0;
    for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){let a=0,c=0,sea0=0;for(const[u,v]of[[x-1,y-1],[x,y-1],[x-1,y],[x,y]]){if(u<0||v<0||u>=N||v>=N)continue;const i=v*N+u;a+=L[i];c++;if(W.O[i])sea0++}
      const h=c?a/c:0;CL[y*M+x]=sea0?Math.min(h,0):h;if(CL[y*M+x]>mx)mx=CL[y*M+x]}
    /* 5. hollows hold the shade: a corner lower than its surroundings is darker, a crest a little brighter */
    const AO=old?this.AO:new Float32Array(M*M),r=3;
    for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){let a=0,c=0;for(let v=Math.max(0,y-r);v<=Math.min(N,y+r);v++)for(let u=Math.max(0,x-r);u<=Math.min(N,x+r);u++){a+=CL[v*M+u];c++}
      AO[y*M+x]=cl(1-(a/c-CL[y*M+x])*.06,.8,1.06)}
    this.L=L;this.CL=CL;this.AO=AO;this.max=mx;this.ver++;
  },
  /* ground height (screen cells) at a map point: bilinear between the four corners around it */
  lift(x,y){const CL=this.CL;if(!this.on||!CL)return 0;const N=this.N,M=N+1;if(x<0)x=0;if(y<0)y=0;if(x>N)x=N;if(y>N)y=N;
    const xi=Math.min(N-1,x|0),yi=Math.min(N-1,y|0),u=x-xi,v=y-yi,a=CL[yi*M+xi],b=CL[yi*M+xi+1],c=CL[(yi+1)*M+xi],d=CL[(yi+1)*M+xi+1];
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v},
  /* how far (screen cells, above its feet) the land in front of a map point rises across it: 0 = fully in view */
  occ(x,y){if(!this.on||this.max<.5)return 0;const f=this.lift(x,y),C=ISO_C;let o=0;
    for(let a=.5;a*C<this.max-f+.5;a+=.5){const r=this.lift(x+a,y+a)-f-a*C;if(r>o)o=r}return o},
};
DV.on('worldBuilt',()=>{Relief.dirty=true});
DV.on('terrainChanged',()=>{Relief.dirty=true});

/* ===== Ground: the relief mesh in WebGL =====
   Layers on the page, bottom to top (the browser composites them, nothing is copied between canvases):
     #gl    the ground on its relief (this);
     #c     everything standing (trees, people, animals, buildings), smoke, clouds;
     #tint  the time-of-day colour (a plain coloured layer that multiplies everything under it);
     #glow  light: camp fires, glowing plants, lava, embers, fireflies (screen-blended, so it shines at night);
     #fx    rain, snow, storms.
   The ground is three textures over the mesh, each sent to the GPU only when it changes:
     base   terrain and sea colour (map pixels; repainted when the view leaves the painted area, the zoom changes a
            lot, the terrain changes or finer terrain detail has been baked);
     over   paths, bridge decks, worn ground, tree shadows, crater heat (repainted when they change, at most a few
            times a second);
     water  the moving surf, swells, glints and river ripples (small, re-shaded up to 24 times a second).
   The cursor and the brush are drawn by the shader itself. */
const Ground={
  gl:undefined,ok:false,R:null,tpc:0,pass:false,vkey:'',dirty1:true,dirty2:true,
  /* a phone may take the graphics away while another app is in front: the layers are made anew (BlackBox.renew) */
  redo(){for(const e of[this.cv,this.tint,this.glow,this.fx])if(e)e.remove();for(const c of[this.B,this.O,this.P])if(c)c.width=c.height=0;if(typeof Snow!=='undefined')Snow.T=null;Object.assign(this,{tn:null,tb:0,gl:undefined,ok:false,F:null,vkey:'',okey:'',wkey:'',DT:undefined,P:null,tc:undefined,dirty1:true,dirty2:true,rv:-1,drect:null,drs:null})},
  init(){if(this.gl!==undefined)return this.ok;this.cv=el('canvas');this.cv.id='gl';let gl=null;const mine=this.cv;mine.addEventListener('webglcontextlost',e=>{e.preventDefault();if(this.cv!==mine)return;this.losses=(this.losses||0)+1;if(this.losses<=8)setTimeout(()=>BlackBox.renew('ground'),document.hidden?0:250)});
    try{gl=this.cv.getContext('webgl',{alpha:false,antialias:true,depth:true,premultipliedAlpha:true})}catch(e){}this.gl=gl;if(!gl)return this.ok=false;
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
    const vs=`attribute vec2 p;attribute float l;attribute vec3 n;uniform vec4 cam;uniform vec2 vp;uniform vec4 rg;uniform vec2 dr;varying vec2 uv;varying vec3 nn;varying vec2 mp;varying float lh;
      void main(){float C=0.70710678;lh=l;float u=(p.x-p.y)*C;float v=(p.x+p.y)*C*0.5-l;
        vec2 s=vec2((u-cam.x)*cam.z+vp.x*0.5,(v-cam.y)*cam.z+vp.y*0.5);
        float d=(p.x+p.y)*0.612+l*0.577;float z=1.0-2.0*clamp((d-dr.x)/(dr.y-dr.x),0.0,1.0);
        gl_Position=vec4(s.x/vp.x*2.0-1.0,1.0-s.y/vp.y*2.0,z*0.999,1.0);uv=(vec2(p.x-p.y,p.x+p.y)-rg.xy)/rg.zw;nn=n;mp=p;}`;
    const fs=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D td;uniform float dk;uniform float hd;uniform sampler2D ts;uniform float sz;uniform sampler2D tb;uniform sampler2D to;uniform sampler2D tw;uniform vec4 wrg;uniform vec3 sun;uniform float flat0;uniform vec4 hov;uniform vec4 selc;uniform float lw;
      varying vec2 uv;varying vec3 nn;varying vec2 mp;varying float lh;
      /*SEA-DECL*/
      void main(){vec4 c=texture2D(tb,uv);/*SEA-HEAD*/bool deep=false;/*SEA-HEAD*/   /* deep: nothing of the ground is seen there, so its detail need not be worked out */
        /* fine detail drawn by the GPU at any zoom: grass and soil grain on flat ground, rock grain on slopes, sampled
           upright on steep ground so it is never stretched down a hillside */
        if(!deep&&dk>0.0&&hd>0.5){vec2 q=vec2((mp.x-mp.y)*0.70711,(mp.x+mp.y)*0.35355-lh);
          float mx3=max(c.r,max(c.g,c.b));float mn3=min(c.r,min(c.g,c.b));float gy=1.0-clamp((mx3-mn3)/(mx3+0.01)*3.2-0.35,0.0,1.0);gy*=1.0-smoothstep(0.62,0.78,mn3);   /* grey and not snow: bare rock */
          float gr=clamp((c.g-max(c.r*0.97,c.b))*9.0,0.0,1.0);float wet=clamp((c.b-max(c.r,c.g))*8.0,0.0,1.0);float sl=clamp(length(nn.xy)*1.4-0.35,0.0,1.0);
          float a=texture2D(td,q/3.36).r-0.5;float b2=texture2D(td,q/4.25).g*2.0-1.0;float e2=texture2D(td,q/3.3+0.37).b-0.5;float sn=smoothstep(0.55,0.7,mn3);
          c.rgb*=1.0+(1.0-wet)*(min(1.0,dk*4.0)*b2*(sl*gy*(1.0-sn)+clamp(length(nn.xy)*1.4-1.1,0.0,1.0)*sn*(1.0-gr)*0.5)+dk*(a*gr*0.5+e2*(1.0-gr)*(1.0-gy)*(1.0-sn)*0.3));}
        else if(!deep&&dk>0.0){float sl=clamp(length(nn.xy)*1.2-0.45,0.0,1.0);vec2 q1=mp*0.62;vec2 q2=vec2((mp.x-mp.y)*0.62,lh*0.88+(mp.x+mp.y)*0.12);
          float a=texture2D(td,q1).r;float b2=texture2D(td,q2).g;float g=mix(a,b2,sl);
          float wet=clamp((c.b-max(c.r,c.g))*8.0,0.0,1.0);c.rgb*=1.0+(g-0.5)*dk*(1.0-wet)*(0.75+0.5*sl);}
        /* the season on the land (sim/snow.js): parched or lush grass, then the snow, thin and patchy at its edge */
        if(!deep&&sz>0.0){vec4 e=texture2D(ts,mp/sz);float gr=clamp((c.g-max(c.r*0.93,c.b))*7.0,0.0,1.0);
          c.rgb=mix(c.rgb,c.rgb*vec3(1.24,1.04,0.62)+vec3(0.03,0.015,0.0),e.g*gr*0.75);c.rgb=mix(c.rgb,c.rgb*vec3(0.88,1.1,0.86),e.b*gr*0.8);
          if(e.r>0.02){float n1=texture2D(td,mp*0.21).r*0.6+texture2D(td,mp*0.057+0.3).r*0.4;if(dk<=0.0)n1=0.5;float st=clamp(length(nn.xy)*0.7-0.35,0.0,0.7);float wa=1.0-clamp((c.b-max(c.r,c.g*0.96))*9.0,0.0,1.0);
            float k=smoothstep(0.10,0.62,e.r+(n1-0.5)*0.85)*(1.0-st)*wa;float lu=dot(c.rgb,vec3(0.3,0.59,0.11));c.rgb=mix(c.rgb,vec3(0.90,0.935,0.985)*(0.86+0.26*lu),k*0.93);}}
        /*SEA-BODY*/
        vec2 wu=(mp-wrg.xy)/wrg.zw;if(wu.x>0.0&&wu.y>0.0&&wu.x<1.0&&wu.y<1.0){vec4 w=texture2D(tw,wu);c.rgb=w.rgb+c.rgb*(1.0-w.a);}
        vec4 o=texture2D(to,uv);c.rgb=o.rgb+c.rgb*(1.0-o.a);c.a=max(c.a,o.a);if(c.a<0.02)discard;
        vec3 N=normalize(vec3(-nn.x,-nn.y,1.0));float d=max(dot(N,sun),0.0);float s=(0.42+0.58*d)/flat0;s=clamp(s,0.7,1.25)*nn.z;c.rgb*=s;
        if(hov.w>0.5){float e;if(hov.z>0.0){e=abs(length(mp-hov.xy)-hov.z);}else{vec2 f=mp-hov.xy;e=(f.x>=0.0&&f.y>=0.0&&f.x<=1.0&&f.y<=1.0)?min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)):9.0;}
          if(e<lw)c.rgb=mix(c.rgb,vec3(1.0,0.93,0.7),0.85);}
        if(selc.w>0.5){vec2 f=mp-selc.xy;float e=(f.x>=0.0&&f.y>=0.0&&f.x<=1.0&&f.y<=1.0)?min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)):9.0;if(e<lw*1.3)c.rgb=mix(c.rgb,vec3(0.9,0.73,0.38),0.9);}
        gl_FragColor=vec4(c.rgb,1.0);}`;
    const make=f=>{const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));return pr};
    this.sea=false;try{/* with the living sea in it (ocean.js); a card that cannot do that gets the ground alone, and the processor shades the water */try{if(typeof Ocean!=='undefined'&&!Ocean.off&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=8){this.pr=make(fs.replace('/*SEA-DECL*/',Ocean.decl).replace('/*SEA-HEAD*/bool deep=false;/*SEA-HEAD*/',Ocean.head).replace('/*SEA-BODY*/',Ocean.body));this.sea=true}}catch(e){console.warn('Ground: the sea is shaded by the processor',e)}
      if(!this.sea)this.pr=make(fs)}catch(e){console.warn('Ground: no WebGL relief',e);this.gl=null;return this.ok=false}
    this.u32=!!gl.getExtension('OES_element_index_uint');
    /* the largest ground picture: 4096 px (3072 on touch devices, to spare their memory), within what the GPU allows */
    this.cap=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048,matchMedia&&matchMedia('(pointer:coarse)').matches?3072:4096);
    this.vb=gl.createBuffer();this.ib=gl.createBuffer();this.T=[0,1,2].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
      for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return t});
    const loc=n=>gl.getUniformLocation(this.pr,n);this.U={};for(const n of['cam','vp','rg','dr','sun','flat0','tb','to','tw','wrg','hov','selc','lw','td','dk','hd','ts','sz','tf','tv','oc','oa','ob','od'])this.U[n]=loc(n);
    this.aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    this.A={p:gl.getAttribLocation(this.pr,'p'),l:gl.getAttribLocation(this.pr,'l'),n:gl.getAttribLocation(this.pr,'n')};
    this.B=el('canvas');this.O=el('canvas');
    /* the page layers */
    const c=$('#c');c.parentNode.insertBefore(this.cv,c);const mk=(tag,id,css)=>{const e=el(tag);e.id=id;e.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;'+css;c.parentNode.insertBefore(e,c.nextSibling.nextSibling?c.nextSibling:null);return e};
    this.fx=mk('canvas','fx','');this.glow=mk('canvas','glow','mix-blend-mode:screen');this.tint=mk('div','tint','mix-blend-mode:multiply;display:none');
    /* order after #c: tint, glow, fx (then the vignette and the interface) */
    c.after(this.tint,this.glow,this.fx);this.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    return this.ok=true},
  frame(){const lv=Relief.on?(Relief.max+.5)*W.K*cam.z:0;   /* high ground below the screen's edge rises into view: its ground must be in the picture */let p0=1e9,q0=1e9,p1=-1e9,q1=-1e9;
    for(const[px,py]of[[0,0],[vw,0],[0,vh+lv],[vw,vh+lv]]){const[x,y]=Iso.flat(px,py);p0=Math.min(p0,x-y);p1=Math.max(p1,x-y);q0=Math.min(q0,x+y);q1=Math.max(q1,x+y)}
    const N=W.N;return{p0:Math.max(-N,p0),q0:Math.max(0,q0),p1:Math.min(N,Math.max(p1,-N+1)),q1:Math.min(2*N,Math.max(q1,1))}},
  /* is a map point within the ground picture's frame (r cells of margin)? */
  inF(x,y,r){const F=this.F;if(!F)return true;const p=x-y,q=x+y;return p>F.p0-r&&p<F.p1+r&&q>F.q0-r&&q<F.q1+r},
  region(){const IV=Iso.view(),N=W.N,x0=Math.max(0,Math.floor(IV.x0)-1),y0=Math.max(0,Math.floor(IV.y0)-1),x1=Math.min(N,Math.ceil(IV.x1)+1),y1=Math.min(N,Math.ceil(IV.y1)+1);return{x0,y0,x1:Math.max(x0+1,x1),y1:Math.max(y0+1,y1)}},
  /* the detail texture (once the ground textures are in): red = the grain of grass and soil, green = the grain of stony ground (slopes),
     each the fine part of a real texture (the texture minus its blur), around mid grey; 256 px, tiling, mipmapped */
  detail(){if(this.DT!==undefined)return this.DT;if(!GroundTex.ready)return null;const gl=this.gl,T0=GroundTex.T,hd=!!(T0.rock&&T0.rock.hd&&T0.grass_lush.hd&&T0.sand_rocky.hd),S=hd?512:256;this.hd=hd?1:0;
    const hp=n=>{const M=GroundTex.T[n];if(!M)return null;const d=M[0].d,L=new Float32Array(S*S);for(let i=0;i<S*S;i++)L[i]=(d[i*3]*.3+d[i*3+1]*.59+d[i*3+2]*.11)/255;
      const B=new Float32Array(S*S),H=new Float32Array(S*S),r=hd?7:6,S1=S-1,m=1/(2*r+1);   /* the blur: along the rows, then down the columns */
      for(let y=0;y<S;y++){let s=0;for(let k=-r;k<=r;k++)s+=L[y*S+(k&S1)];for(let x=0;x<S;x++){H[y*S+x]=s*m;s+=L[y*S+((x+r+1)&S1)]-L[y*S+((x-r)&S1)]}}
      for(let x=0;x<S;x++){let s=0;for(let k=-r;k<=r;k++)s+=H[(k&S1)*S+x];for(let y=0;y<S;y++){B[y*S+x]=s*m;s+=H[((y+r+1)&S1)*S+x]-H[((y-r)&S1)*S+x]}}
      let v=0;for(let i=0;i<S*S;i++){L[i]-=B[i];v+=L[i]*L[i]}const sd=Math.sqrt(v/(S*S))||1;for(let i=0;i<S*S;i++)L[i]=Math.max(-1,Math.min(1,L[i]/sd/3));return L};
    const whole=n=>{const M=T0[n],d=M[0].d,L=new Float32Array(S*S);for(let i=0;i<S*S;i++)L[i]=Math.max(-1,Math.min(1,((d[i*3]*.3+d[i*3+1]*.59+d[i*3+2]*.11)/M.l-1)*1.155));return L};   /* (x 110 / 127: twice the value is the painting's own light over its mean) */
    const g=hp('grass_lush'),rk=hd?whole('rock'):hp('grass_rocky')||hp('basalt'),sd=hd?hp('sand_rocky'):null;if(!g||!rk)return this.DT=null;
    const px=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){px[i*4]=128+g[i]*110;px[i*4+1]=128+rk[i]*110;px[i*4+2]=sd?128+sd[i]*110:128;px[i*4+3]=255}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    if(this.aniso)gl.texParameterf(gl.TEXTURE_2D,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return this.DT=t},
  /* paint into one of the ground pictures (map pixels; the drawing code calls wt()) */
  paint(cvs,fn){const main=ctx;ctx=cvs.getContext('2d');this.pass=true;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cvs.width,cvs.height);wt();try{fn()}finally{this.pass=false;ctx.setTransform(1,0,0,1,0,0);ctx=main}},
  up(k,src){const gl=this.gl,z=src.width*16384+src.height,Z=this.tn||(this.tn=[]);gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,this.T[k]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    if(Z[k]===z){gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,src);return}Z[k]=z;   /* the same size: into the picture the card already has */
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)},
  fail(e){console.warn('Ground: the ground pictures cannot go to WebGL (opened from file:// ? serve the folder over http) - flat ground',e);this.ok=false;this.gl=null;Relief.on=false;Relief.ver++;
    for(const e2 of[this.cv,this.tint,this.glow,this.fx])if(e2)e2.remove()},
  /* one frame of the ground. base(): terrain; over(): the things lying on it. Returns false when there is no
     WebGL (then the caller paints the ground flat on the main canvas). */
  render(base,over){
    Relief.ensure();if(!this.init()){Relief.on=false;return false}
    Relief.on=true;const gl=this.gl,N=W.N,K=W.K,pc=K*cam.z*dpr,want=this.frame(),now=performance.now(),old=this.F,cap=this.cap||2048;
    /* the ground pictures are laid out like the screen (rotated 45 degrees in the map, squashed 2:1): one texel per
       screen pixel at every zoom, instead of a map rectangle round the diamond-shaped view (which wasted half its texels) */
    const mp0=(want.p1-want.p0)*.14+2,mq0=(want.q1-want.q0)*.14+2,sw=Math.min(1,cap/((want.p1-want.p0+2*mp0)*ISO_C*pc),cap/((want.q1-want.q0+2*mq0)*ISO_C*pc/2)),tpW=ISO_C*pc*sw,   /* the sharpness the picture would get now */
      inside=old&&want.p0>=old.p0&&want.q0>=old.q0&&want.p1<=old.p1&&want.q1<=old.q1,zoomOk=old&&this.tp>=tpW*.8&&this.tp<=tpW*1.4;
    try{
      if(!inside||!zoomOk||Relief.ver!==this.rv){const mp=mp0,mq=mq0,
          F={p0:Math.max(-N,want.p0-mp),q0:Math.max(0,want.q0-mq),p1:Math.min(N,want.p1+mp),q1:Math.min(2*N,want.q1+mq)};
        const s2=Math.min(1,cap/((F.p1-F.p0)*ISO_C*pc),cap/((F.q1-F.q0)*ISO_C*pc/2));
        this.F=F;this.tp=ISO_C*pc*s2;this.tq=this.tp/2;this.tpc=this.tp*1.12;this.force1=true;
        this.R={x0:Math.max(0,Math.floor((F.p0+F.q0)/2)),x1:Math.min(N,Math.ceil((F.p1+F.q1)/2)),y0:Math.max(0,Math.floor((F.q0-F.p1)/2)),y1:Math.min(N,Math.ceil((F.q1-F.p0)/2))};   /* the map box round it (culling) */
        const gw=Math.max(2,Math.ceil((F.p1-F.p0)*this.tp)),gh=Math.max(2,Math.ceil((F.q1-F.q0)*this.tq));
        /* the two pictures keep their size while they are big enough and not far too big: a new size at every step of the camera made two new pictures of up to 37 MB each */
        const b0=this.B.width,b1=this.B.height,ar=gw*gh;if(b0*b1<=Math.max(ar*2.6,1.2e6))this.tb=now;if(b0<gw||b1<gh||now-this.tb>20000){this.tb=now;const ch=cap,w2=Math.min(ch,Math.max(gw,Big.up(Math.ceil(gw*1.06)))),h2=Math.min(ch,Math.max(gh,Big.up(Math.ceil(gh*1.06))));Big.made+=2;for(const c of[this.B,this.O]){c.width=w2;c.height=h2}this.tn=[]}this.rv=Relief.ver;this.dirty1=this.dirty2=true;this.wkey=''}
      if(this.dirty1&&(this.force1||now-(this.t1||0)>300)){const D=this.drect,DL=this.drs;this.dirty1=false;this.t1=now;this.drect=null;this.drs=null;
        if(this.force1||!D){this.force1=false;this.paint(this.B,base);this.up(0,this.B)}
        else if(DL&&DL.length>1&&DL.length<=32&&this.patches(DL,base)){}
        else{/* only the part that changed (a biome turned, finer terrain baked): repaint that patch and send just it */
          const F=this.F,x0=Math.max(0,Math.floor((D[0]-D[3]-F.p0)*this.tp)-1),y0=Math.max(0,Math.floor((D[0]+D[1]-F.q0)*this.tq)-1),x1=Math.min(this.B.width,Math.ceil((D[2]-D[1]-F.p0)*this.tp)+1),y1=Math.min(this.B.height,Math.ceil((D[2]+D[3]-F.q0)*this.tq)+1);
          if(x1>x0&&y1>y0){const g=this.B.getContext('2d'),main=ctx;ctx=g;this.pass=true;this.cr=[D];ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();ctx.clearRect(x0,y0,x1-x0,y1-y0);wt();
            try{base()}finally{ctx.restore();this.pass=false;this.cr=null;ctx=main}
            this.send(x0,y0,x1,y1)}}}   /* finer terrain arrives a few times a second */
      /* what lies on the ground is compared only when it may be painted again, and a few times a second */
      const due=now-(this.t2||0)>(speed>2?900:450)&&now-(this.tk||0)>140;if(due)this.tk=now;if(this.dirty2){this.oq=0;this.dirty2=false;this.more=0;this.t2=now;this.okey=this.overKey();this.paint(this.O,over);this.up(1,this.O)}
      else if(this.oq)this.quarter(over,now);
      else if(this.more&&now-(this.t2||0)>300||due&&(this.okey||'')!==this.overKey()||now-(this.t2||0)>6000){this.more=0;this.okey=this.overKey();this.oq=1;this.quarter(over,now)}
      /* the water's moving surface */
      this.pass=true;let wch=false;try{wch=Water.refresh&&Water.refresh()}finally{this.pass=false}if(wch&&Water.cv){this.up(2,Water.cv);this.wr=Water.reg}
    }catch(e){if(e&&e.name==='SecurityError'){this.fail(e);return false}throw e}
    /* the mesh */
    const R=this.R,Rw=R.x1-R.x0,Rh=R.y1-R.y0,tpc=this.tpc,gw=this.B.width,gh=this.B.height;
    if(this.cv.width!==cv.width||this.cv.height!==cv.height){this.cv.width=cv.width;this.cv.height=cv.height}
    for(const c of[this.glow,this.fx])if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}
    let st=1;while((Math.ceil(Rw/st)+1)*(Math.ceil(Rh/st)+1)>(this.u32?220000:65000)||pc*st<2.5&&st<4)st++;
    const key=R.x0+','+R.y0+','+R.x1+','+R.y1+','+st+','+Relief.ver;
    if(key!==this.vkey){this.vkey=key;const M=N+1,CL=Relief.CL,AO=Relief.AO,nx=Math.ceil(Rw/st)+1,ny=Math.ceil(Rh/st)+1,nV=nx*ny*6,nI=(nx-1)*(ny-1)*6,V=this.Va&&this.Va.length>=nV?this.Va:(this.Va=new Float32Array(Math.ceil(nV*1.2)));let o=0;
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=Math.min(R.x1,R.x0+i*st),y=Math.min(R.y1,R.y0+j*st),k=y*M+x,
          hl=CL[y*M+Math.max(0,x-1)],hr=CL[y*M+Math.min(N,x+1)],hu=CL[Math.max(0,y-1)*M+x],hd=CL[Math.min(N,y+1)*M+x];
        V[o++]=x;V[o++]=y;V[o++]=CL[k];V[o++]=(hr-hl)/2/.866;V[o++]=(hd-hu)/2/.866;V[o++]=AO[k]}
      const I=this.Ia&&this.Ia.length>=nI?this.Ia:(this.Ia=new(this.u32?Uint32Array:Uint16Array)(Math.ceil(nI*1.2)));o=0;
      for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;I[o++]=a;I[o++]=b;I[o++]=c;I[o++]=b;I[o++]=d;I[o++]=c}
      gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bufferData(gl.ARRAY_BUFFER,V.subarray(0,nV),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I.subarray(0,nI),gl.STATIC_DRAW);this.ni=nI}
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(6/255,18/255,29/255,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.pr);gl.bindBuffer(gl.ARRAY_BUFFER,this.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);
    gl.enableVertexAttribArray(this.A.p);gl.vertexAttribPointer(this.A.p,2,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(this.A.l);gl.vertexAttribPointer(this.A.l,1,gl.FLOAT,false,24,8);
    gl.enableVertexAttribArray(this.A.n);gl.vertexAttribPointer(this.A.n,3,gl.FLOAT,false,24,12);
    for(let k=0;k<3;k++){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,this.T[k])}gl.uniform1i(this.U.tb,0);gl.uniform1i(this.U.to,1);gl.uniform1i(this.U.tw,2);
    const dt=this.detail();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,dt||this.T[0]);gl.uniform1i(this.U.td,3);gl.uniform1f(this.U.hd,this.hd||0);gl.uniform1f(this.U.dk,dt?.62*Math.min(1,Math.max(0,(pc-9)/22)):0);   /* fades out when zoomed far out */
    gl.activeTexture(gl.TEXTURE4);const sn=typeof Snow!=='undefined'&&(typeof Lens==='undefined'||!Lens.on)?Snow.tex(gl):null;if(!sn)gl.bindTexture(gl.TEXTURE_2D,this.T[0]);gl.uniform1i(this.U.ts,4);gl.uniform1f(this.U.sz,sn?W.N:0);
    if(this.sea)Ocean.bind(gl,this.U,pc);
    const wr=this.wr||[0,0,1,1];gl.uniform4f(this.U.wrg,wr[0],wr[1],wr[2],wr[3]);
    const C=ISO_C,uc=(cam.x-cam.y)/K*C,vc=(cam.x+cam.y)/K*C/2-(cam.l||0);
    gl.uniform4f(this.U.cam,uc,vc,pc,0);gl.uniform2f(this.U.vp,cv.width,cv.height);gl.uniform4f(this.U.rg,this.F.p0,this.F.q0,gw/this.tp,gh/this.tq);
    gl.uniform2f(this.U.dr,(R.x0+R.y0)*.612-2,(R.x1+R.y1)*.612+Relief.max*.577+2);
    /* the sun: from the left of the screen, a little in front (as the sprites are lit), swinging round through the day (Light.sx) */
    const sx=Light.sx||0,el2=.8+.3*(Light.alpha||1),sv=[-.4-.3*sx,.38+.12*sx,el2],sl=Math.hypot(...sv);gl.uniform3f(this.U.sun,sv[0]/sl,sv[1]/sl,sv[2]/sl);gl.uniform1f(this.U.flat0,.42+.58*sv[2]/sl);
    /* cursor: the hovered cell, or the brush circle; the selected cell */
    if(hov)gl.uniform4f(this.U.hov,tool?hov[0]+.5:hov[0],tool?hov[1]+.5:hov[1],tool?brush+.5:0,1);else gl.uniform4f(this.U.hov,0,0,0,0);
    if(sel)gl.uniform4f(this.U.selc,sel[0],sel[1],0,1);else gl.uniform4f(this.U.selc,0,0,0,0);gl.uniform1f(this.U.lw,Math.max(.02,1.6/pc));
    gl.drawElements(gl.TRIANGLES,this.ni,this.u32?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);
    return true},
  /* what lies on the ground did not move, only changed: it is painted anew in four quarters, one in each picture of the screen, and sent when all four are done,
     so that no single picture has to wait for the whole. Each quarter looks only at what lies in it (this.R) */
  quarter(over,now){const F=this.F,i=this.oq-1,w=this.O.width,h=this.O.height,gw=Math.min(w,Math.ceil((F.p1-F.p0)*this.tp)),gh=Math.min(h,Math.ceil((F.q1-F.q0)*this.tq)),hx=gw>>1,hy=gh>>1,N=W.N,
      x0=i&1?hx:0,x1=i&1?w:hx,y0=i&2?hy:0,y1=i&2?h:hy,p0=F.p0+x0/this.tp,p1=i&1?F.p1:F.p0+x1/this.tp,q0=F.q0+y0/this.tq,q1=i&2?F.q1:F.q0+y1/this.tq,R=this.R,main=ctx;
    ctx=this.O.getContext('2d');this.pass=true;this.R={x0:Math.max(0,Math.floor((p0+q0)/2)-1),x1:Math.min(N,Math.ceil((p1+q1)/2)+1),y0:Math.max(0,Math.floor((q0-p1)/2)-1),y1:Math.min(N,Math.ceil((q1-p0)/2)+1)};
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();ctx.clearRect(x0,y0,x1-x0,y1-y0);wt();
    try{over()}finally{ctx.restore();this.pass=false;this.R=R;ctx=main}
    if(++this.oq>4){this.oq=0;this.t2=now;this.up(1,this.O)}},
  /* repaint several small patches of the base picture: one base() pass clipped to all of them (land() draws only the
     chunks under them, see Ground.cr) and one small upload per patch. False when together they cover too much. */
  patches(DL,base){const F=this.F,tp=this.tp,tq=this.tq,Bw=this.B.width,Bh=this.B.height,P=[];let area=0;
    for(const D of DL){const x0=Math.max(0,Math.floor((D[0]-D[3]-F.p0)*tp)-1),y0=Math.max(0,Math.floor((D[0]+D[1]-F.q0)*tq)-1),x1=Math.min(Bw,Math.ceil((D[2]-D[1]-F.p0)*tp)+1),y1=Math.min(Bh,Math.ceil((D[2]+D[3]-F.q0)*tq)+1);
      if(x1>x0&&y1>y0){P.push([x0,y0,x1,y1]);area+=(x1-x0)*(y1-y0)}}
    if(!P.length)return true;if(area>Bw*Bh*.35)return false;
    const g=this.B.getContext('2d'),main=ctx;ctx=g;this.pass=true;this.cr=DL;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();for(const r of P){ctx.rect(r[0],r[1],r[2]-r[0],r[3]-r[1])}ctx.clip();for(const r of P)ctx.clearRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);wt();
    try{base()}finally{ctx.restore();this.pass=false;this.cr=null;ctx=main}
    for(const r of P)this.send(r[0],r[1],r[2],r[3]);
    return true},
  /* a part of the base picture goes to the graphics card. It is widened to one of a few sizes (what lies round it is the same in both), so the canvas it goes by is not made anew each time */
  send(x0,y0,x1,y1){const gl=this.gl,Bw=this.B.width,Bh=this.B.height,w=Big.up(x1-x0),h=Big.up(y1-y0);if(w*h>Bw*Bh*.6||w>Bw||h>Bh){this.up(0,this.B);return}
    const x=Math.min(x0,Bw-w),y=Math.min(y0,Bh-h),C=Big.pad.get(w,h),g=C.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(this.B,x,y,w,h,0,0,w,h);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.T[0]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,C)},
  /* a map rectangle of the terrain changed */
  mark(x0,y0,x1,y1){if(!this.R){this.dirty1=true;return}if(x1<this.R.x0||y1<this.R.y0||x0>this.R.x1||y0>this.R.y1)return;const D=this.drect;this.drect=D?[Math.min(D[0],x0),Math.min(D[1],y0),Math.max(D[2],x1),Math.max(D[3],y1)]:[x0,y0,x1,y1];
    const L=this.drs||(this.drs=[]);if(L.length<=32)L.push([x0,y0,x1,y1]);this.dirty1=true},   /* the separate patches too: scattered changes are repainted one by one, not as one big box round them all */
  /* what the "over" picture shows: when this changes it is repainted */
  /* is it near enough to the ground picture to be seen in it: what changes elsewhere does not repaint it */
  close(x,y,m=30){const R=this.R;return!R||x>R.x0-m&&x<R.x1+m&&y>R.y0-m&&y<R.y1+m},
  overKey(){let k=(typeof Lens!=='undefined'?Lens.on+Lens.ver:'')+'|'+Light.key+'|'+(W.brv||0)+'|'+(typeof DisasterFX!=='undefined'?DisasterFX.key():0)+'|'+Settle.list.reduce((a,b)=>b.kind==='bridge'&&this.close(b.x,b.y)?a+Math.floor((b.prog||0)*8):a,0)+'|'+(W.K*cam.z*dpr>=NEAR_PC?1:0)+'|'+(W.K*cam.z*dpr>3?1:0)+'|'+(typeof BuildArt!=='undefined'&&BuildArt.groundKey?BuildArt.groundKey():0);if(Folk.tribes)for(const t of Folk.tribes.values())if(this.close(t.camp.x,t.camp.y,42))k+='|'+(t.camp.x|0)+','+(t.camp.y|0)+','+Math.min(7,Settle.of(t).length)+(typeof Trails!=='undefined'&&Trails.picKey?Trails.picKey(t):t.netKey||'');return k}
};

;
