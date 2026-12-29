/* ---- src/sim/snow.js ---- */
'use strict';
/* ===== Snow on the ground, and the land's own green and brown =====
   Where the sky sheds snow (sky.js) and the ground is cold it lies and deepens; where it warms it thaws, first in the
   valleys and last on the heights. F is its depth 0..1 on a grid of 3x3 cells. Deep snow slows every animal that is not
   made for it, and people; it is drawn on the ground (the ground shader, relief.js), on the trees, and it takes the
   prints of whatever walks over it. The same small picture carries how dry or lush the grass stands against the year's
   mean, so a drought is seen coming and a wet spring turns the plains green. */
const Snow={
  R:3,F:null,ver:0,acc:0,prints:[],
  reset(){const G=this.G=Math.ceil(W.N/this.R);this.F=new Float32Array(G*G);this.px=null;this.prints=[];this.acc=0;this.ver++;this.mean=null},
  idx(x,y){return Math.min(this.G-1,Math.max(0,y/this.R|0))*this.G+Math.min(this.G-1,Math.max(0,x/this.R|0))},
  at(x,y){return this.F?this.F[this.idx(x,y)]:0},
  /* how much of its pace an animal keeps */
  drag(a,i){if(!this.F)return 1;const k=this.F[this.idx(i%W.N,(i/W.N)|0)];return k<.15?1:1-.3*k*(a.sp.cold<0?.25:1)*(a.sp.mass<1?.7:1)},
  step(dt){if(!this.F||!Sky.ready||!laws.weather)return;this.acc+=dt;if(this.acc<1)return;const d=this.acc/DAY;this.acc=0;const G=this.G,R=this.R,N=W.N,F=this.F,fx=Env._fix&&W.time<Env.wxUntil?Env._fix:'',so=W.so*1.9,P=Sky.P,Ta=Sky.Ta,ci=Sky.ci;
    for(let gy=0,k=0;gy<G;gy++)for(let gx=0;gx<G;gx++,k++){const i=Math.min(N-1,gy*R+1)*N+Math.min(N-1,gx*R+1);if(W.H[i]<W.sea){F[k]=0;continue}const c=ci[i],T=W.T[i]+so+Ta[c],p=fx?(fx==='snow'?.7:fx==='storm'||fx==='rain'?.5:0):P[c];let v=F[k];
      if(p>.15&&T<.4)v+=d*p*3*Math.min(1,(.42-T)*12);else if(T>.33)v-=d*(T-.33)*9*(p>.2?1.6:1);else v-=d*.04;F[k]=v<0?0:v>1?1:v}
    this.ver++},
  /* the picture the ground shader reads: red the snow, green how parched, blue how lush */
  pixels(){const G=this.G,n=G*G,p=this.px&&this.px.length===n*4?this.px:(this.px=new Uint8Array(n*4)),F=this.F,R=this.R,N=W.N;if(!this.mean&&Sky.mn){const L=Sky.mn,m=this.mean=new Float32Array(L[0].length);for(let i=0;i<m.length;i++)m[i]=(L[0][i]+L[1][i]+L[2][i]+L[3][i])/4}
    for(let gy=0,k=0;gy<G;gy++)for(let gx=0;gx<G;gx++,k++){const x=gx*R+1.5,y=gy*R+1.5;let dr=0,lu=0;if(this.mean&&Sky.ready){const r=Sky.at(Sky.m,x,y)/Math.max(.08,Sky.at(this.mean,x,y));dr=cl((.92-r)*1.9);lu=cl((r-1.02)*1.6)}const o=k*4;p[o]=F[k]*255;p[o+1]=dr*255;p[o+2]=lu*255;p[o+3]=255}return p},
  tex(gl){if(!this.F||!Sky.ready)return null;if(!this.T){this.T=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.T);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);this.tv=-1}
    gl.bindTexture(gl.TEXTURE_2D,this.T);const now=performance.now();if(this.tv!==this.ver&&!(now-(this.tT||0)<350)){this.tv=this.ver;this.tT=now;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,this.G,this.G,0,gl.RGBA,gl.UNSIGNED_BYTE,this.pixels())}return this.T},
  /* a sprite with snow lying on it: white from the crown down, its own light and shade kept */
  cap:new WeakMap(),
  capped(im){let c=this.cap.get(im);if(c)return c;c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d'),h=im.height;g.drawImage(im,0,0);g.globalCompositeOperation='source-atop';const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(243,248,255,.88)');q.addColorStop(.35,'rgba(238,244,254,.62)');q.addColorStop(.7,'rgba(230,238,250,.26)');q.addColorStop(1,'rgba(230,238,250,0)');g.fillStyle=q;g.fillRect(0,0,c.width,h);
    g.globalAlpha=.38;g.globalCompositeOperation='multiply';g.drawImage(im,0,0);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.drawImage(im,0,0);this.cap.set(im,c);return c},
  /* prints: a mark every step, gone when it snows over them or thaws */
  walk(){if(!this.F||W.K*cam.z*dpr<16||!Trees.vis)return;for(const t of Trees.vis){if(!(t.ani===1||t.hum)||t.dead||!t.moving||t.alt>.02||t.hid)continue;const k=this.at(t.x,t.y);if(k<.3)continue;const L=t.prL||(t.prL=[t.x,t.y,1]),dx=t.x-L[0],dy=t.y-L[1],d=Math.hypot(dx,dy),h=t.hum?1:t.sp.h;if(d<.13+h*.1)continue;if(d<1.5){const s=L[2]*h*.07;this.prints.push([t.x-dy/d*s,t.y+dx/d*s,.028+h*.03,W.time,k])}L[0]=t.x;L[1]=t.y;L[2]=-L[2]}
    if(this.prints.length>900)this.prints.splice(0,this.prints.length-900)},
  draw(){const P=this.prints;if(!P.length)return;const pc=W.K*cam.z*dpr;if(pc<14)return;ctx.setTransform(1,0,0,1,0,0);let j=0;for(const p of P){const age=(W.time-p[3])/(DAY*.7),k=this.at(p[0],p[1]);if(age>1||k<.15)continue;P[j++]=p;const x=Iso.sx(p[0],p[1]),y=Iso.sy(p[0],p[1]);if(x<-9||y<-9||x>cv.width+9||y>cv.height+9)continue;const r=Math.max(1,p[2]*pc);ctx.globalAlpha=(1-age)*.42*Math.min(1,k*1.6);ctx.fillStyle='#5f7699';ctx.beginPath();ctx.ellipse(x,y,r,r*.55,0,0,6.283);ctx.fill()}P.length=j;ctx.globalAlpha=1},
};
{const S0=Sky.step;Sky.step=function(dt){const r=S0.apply(this,arguments);Snow.step(dt);return r};const R0=Sky.reset;Sky.reset=function(){Snow.reset();return R0.apply(this,arguments)}}
DV.on('frame',()=>{if(W&&Snow.F)Snow.walk()});

;
