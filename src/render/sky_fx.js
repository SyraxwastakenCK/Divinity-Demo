/* ---- src/render/sky_fx.js ---- */
'use strict';
/* ===== Clouds, their shadows, and rain seen from afar =====
   The clouds are the sky's own (src/sim/sky.js): each puff rides on the wind over a place, and is as thick as the cloud
   there; where the air is dry there is none. So a front can be watched crossing the land, building up against the
   mountains and raining out. Seen from high above one looks down on the clouds; closer in, the eye passes below them
   and only their shadows drift over the ground. From afar rain and snow hang under the clouds as grey and white
   veils, and thunderheads flicker. Puffs live on a jittered lattice carried by the wind, inside the world's own block:
   none hang in the empty space round it. */
const SkyFX={
  spr:null,STEP:9,flash:{},
  /* a cloud: a heap of soft lobes, lit from above, grey underneath; [picture, shadow] */
  make(seed,dark){const r=rng(seed),w=320,h=190,A=el('canvas');A.width=w;A.height=h;const g=A.getContext('2d'),L=[];const n=15;
    for(let i=0;i<n;i++){const u=(i+.5)/n,x=54+u*(w-108)+(r()-.5)*26,arch=Math.sin(u*Math.PI),R=(20+arch*30)*(.75+r()*.45),y=122-arch*34*(.5+r()*.8);L.push([x,y,R])}
    for(let i=0;i<9;i++){const x=70+r()*(w-140);L.push([x,128+r()*8,24+r()*16])}
    L.sort((a,b)=>a[1]-b[1]);
    for(const[x,y,R]of L){const q=g.createRadialGradient(x,y,0,x,y,R),t=cl((y-60)/90),c0=dark?150-t*62:255-t*34,c1=dark?158-t*60:255-t*26,c2=dark?172-t*54:255-t*14;const col=a=>'rgba('+(c0|0)+','+(c1|0)+','+(c2|0)+','+a+')';
      q.addColorStop(0,col(.78));q.addColorStop(.5,col(.48));q.addColorStop(.8,col(.14));q.addColorStop(1,col(0));g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R);
      /* light on the crown of each lobe */
      const hx=x-R*.22,hy=y-R*.4,hr=R*.62,l=g.createRadialGradient(hx,hy,0,hx,hy,hr);l.addColorStop(0,dark?'rgba(205,212,224,.35)':'rgba(255,255,255,.7)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(hx-hr,hy-hr,2*hr,2*hr)}
    return A},
  shadow(seed){const r=rng(seed),A=el('canvas');A.width=160;A.height=80;const g=A.getContext('2d');for(let i=0;i<9;i++){const x=36+r()*88,y=26+r()*28,R=16+r()*14,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,'rgba(12,20,38,.5)');q.addColorStop(1,'rgba(12,20,38,0)');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}return A},
  /* falling rain (streaks) or snow (flakes) as a tall strip that scrolls */
  veil(kind){const w=128,h=256,A=el('canvas');A.width=w;A.height=h;const g=A.getContext('2d'),r=rng(kind==='snow'?5:9);
    if(kind==='snow'){for(let i=0;i<260;i++){g.fillStyle='rgba(245,249,255,'+(.25+r()*.5)+')';const s=1+r()*1.8,x=r()*w,y=r()*h;g.fillRect(x,y,s,s)}}
    else{for(let i=0;i<210;i++){const x=r()*w,y=r()*h,l=14+r()*30;for(const o of[0,-h]){g.strokeStyle='rgba(206,222,244,'+(.12+r()*.22)+')';g.lineWidth=.8+r()*.8;g.beginPath();g.moveTo(x,y+o);g.lineTo(x-l*.16,y+o+l);g.stroke()}}}
    const M=el('canvas');M.width=w;M.height=h;const m=M.getContext('2d'),fade=m.createLinearGradient(0,0,w,0);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(.35,'#000');fade.addColorStop(.65,'#000');fade.addColorStop(1,'rgba(0,0,0,0)');this['mask']=fade;return A},
  init(){this.spr=[];for(let i=0;i<6;i++)this.spr.push({w:this.make(100+i*7),d:this.make(100+i*7,1),s:this.shadow(300+i)});this.rain=this.veil('rain');this.snow=this.veil('snow');this.tmp=el('canvas');this.tmp.width=96;this.tmp.height=128},
  /* a soft-edged veil of rain or snow, animated once per frame and shared by every raining cloud */
  sheet(kind){const T=this['t_'+kind]||(this['t_'+kind]=(()=>{const c=el('canvas');c.width=96;c.height=128;return c})());if(T.at===vt)return T;T.at=vt;const g=T.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,96,128);
    const im=kind==='snow'?this.snow:this.rain,o=(vt*(kind==='snow'?26:210))%256;g.drawImage(im,0,o-256,128,256);g.drawImage(im,0,o,128,256);
    g.globalCompositeOperation='destination-in';const q=g.createLinearGradient(0,0,96,0);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.3,'rgba(0,0,0,1)');q.addColorStop(.7,'rgba(0,0,0,1)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,96,128);
    const v=g.createLinearGradient(0,0,0,128);v.addColorStop(0,'rgba(0,0,0,.95)');v.addColorStop(.7,'rgba(0,0,0,.7)');v.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=v;g.fillRect(0,0,96,128);return T},
  h(a,b,c){let x=Math.imul(a*374761393+b*668265263+c*1274126177|0,1103515245);x^=x>>>15;return((Math.imul(x,2246822519)>>>8)&65535)/65535},
  /* slow noise over the lattice: clouds stand together in banks with open sky between them */
  lump(i,j){const q=(s,o)=>{const x=i/s+o,y=j/s,a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v);return(this.h(a,b,o)*(1-U)+this.h(a+1,b,o)*U)*(1-V)+(this.h(a,b+1,o)*(1-U)+this.h(a+1,b+1,o)*U)*V};return q(3.1,7)*.65+q(7.3,11)*.35},
  /* the puffs in view: [x, y, thickness, rain, dark, id] */
  puffs(m){const S=this.STEP,D=Sky.D,V=Iso.view(m),N=W.N,out=[],x0=Math.max(-4,V.x0),x1=Math.min(N+4,V.x1),y0=Math.max(-4,V.y0),y1=Math.min(N+4,V.y1);
    const fixed=Env._fix&&W.time<Env.wxUntil?Env._fix:'';const ox=D[0]/.75,oy=D[1]/.75;
    for(let j=Math.floor((y0-oy)/S);j<=Math.ceil((y1-oy)/S);j++)for(let i=Math.floor((x0-ox)/S);i<=Math.ceil((x1-ox)/S);i++){
      const x=(i+this.h(i,j,1)*1.1)*S+ox,y=(j+this.h(i,j,2)*1.1)*S+oy;if(x<1||y<1||x>N-1||y>N-1)continue;const u=this.h(i,j,3),lump=this.lump(i,j);
      let c,p,k;if(fixed){c=fixed==='storm'?1.1:fixed==='rain'||fixed==='snow'?.8:fixed==='clear'?.16:.05;p=/rain|storm|snow/.test(fixed)?.7:0}else{c=Sky.at(Sky.c,x,y);p=Sky.at(Sky.P,x,y)}
      const e=Math.min(1,x/9,y/9,(N-x)/9,(N-y)/9),a=cl((c-.06-u*.26-lump*.42)*2.1)*e;if(a<.05)continue;out.push([x,y,a,p,cl((c-.62)*1.5+p*.35),((i*7+j*13)%6+6)%6,u,i*4096+j])}
    out.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);return out},
  /* shadows on the ground (before anything that stands in the sky), then the clouds themselves */
  draw(){if(!laws.clouds||!laws.weather||!Sky.ready)return;if(!this.spr)this.init();const z=cam.z,pc=W.K*z*dpr,far=cl((30-pc)/16),P=this.puffs(14+Relief.max);this.drawn=P.length;if(!P.length)return;
    ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';const day=laws.dn?1-Light.dark*.75:1,H=8.5*pc,sz=S=>S;
    /* the shadow falls away from the sun */
    for(const[x,y,a,p,dk,k,u]of P){const s=pc*(11+u*u*24+dk*4)*(.62+a*.5),X=Iso.sx(x,y)+Light.sx*pc*3,Y=Iso.sy(x,y);if(X<-s||Y<-s||X>cv.width+s||Y>cv.height+s)continue;ctx.globalAlpha=a*(.26+.22*dk)*day*(pc>30?.85:1);ctx.drawImage(this.spr[k].s,X-s*.62,Y-s*.31,s*1.24,s*.62)}
    if(far<=.01){ctx.globalAlpha=1;return}
    const lift=Relief.max*.55*pc+H*.35;
    for(const[x,y,a,p,dk,k,u,id]of P){const s=pc*(11+u*u*24+dk*4)*(.62+a*.5),X=Iso.sx(x,y),Y=Iso.sy(x,y)+Relief.lift(x,y)*pc-lift;if(X<-s||Y<-s||X>cv.width+s||Y-s>cv.height)continue;
      if(p>.2){const cold=W.T[(y|0)*W.N+(x|0)]+W.so*1.9<.38,T=this.sheet(cold?'snow':'rain'),w=s*.8,h2=lift+pc*3;ctx.globalAlpha=far*cl(p*.95)*(cold?.85:.75);ctx.drawImage(T,X-w/2,Y-s*.04,w,h2)}
      const S0=this.spr[k],al=far*a*.86;if(dk<.98){ctx.globalAlpha=al*(1-dk*.85);ctx.drawImage(S0.w,X-s*.5,Y-s*.36,s,s*.594)}if(dk>.03){ctx.globalAlpha=al*Math.min(1,dk*1.1);ctx.drawImage(S0.d,X-s*.5,Y-s*.36,s,s*.594)}
      /* thunderheads flicker from within */
      if(p>1&&W.T[(y|0)*W.N+(x|0)]+W.so>.33){let f=this.flash[id];if(!f||vt>f)f=this.flash[id]=vt+1+Math.random()*7;const e=f-vt;if(e<.16){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=far*(e<.05||e>.1?.85:.3);ctx.drawImage(Light.glowSprite('#cfdcff'),X-s*.3,Y-s*.2,s*.6,s*.34);if(e<.05||e>.1){const b=rng(id^(f*10|0));ctx.strokeStyle='#eaf1ff';ctx.lineWidth=Math.max(1,pc*.09);ctx.beginPath();let bx=X+(b()-.5)*s*.3,by=Y+s*.06;ctx.moveTo(bx,by);for(let q=0;q<6;q++){bx+=(b()-.5)*s*.09;by+=(lift+pc)/6;ctx.lineTo(bx,by)}ctx.stroke()}ctx.globalCompositeOperation='source-over'}}}
    ctx.globalAlpha=1;for(const k in this.flash)if(this.flash[k]<vt-20)delete this.flash[k]},
};
/* the weather in the air before the eye: only close to the ground (from afar it is the clouds' own rain), and it
   comes and goes gently as a front passes or the view moves into it */
{const D0=WeatherFX.draw;WeatherFX.k=0;WeatherFX.last='';WeatherFX.draw=function(){if(!Env.G||!laws.weather)return;const pc=W.K*cam.z*dpr,near=cl((pc-11)/12),i=Eco.idx({x:cam.x/W.K,y:cam.y/W.K});
  const z=Disaster.zones.length?Disaster.zoneAt(i):null,wx=z?'zone':Env.wxAt(i),on=wx!=='clear'&&wx!=='cloudy'&&near>0;const dt=Math.min(.1,Math.max(0,vt-(this.vt0||vt)));this.vt0=vt;
  if(on){this.k=Math.min(1,this.k+dt*.9);this.keep=wx}else this.k=Math.max(0,this.k-dt*.7);const c=ctx.canvas;if(c.style&&c!==cv)c.style.opacity=(this.k*near).toFixed(3);
  if(on)D0.apply(this,arguments);else if(this.k>.01&&this.keep&&this.keep!=='zone'){const W0=Env.wxAt;Env.wxAt=()=>this.keep;try{D0.apply(this,arguments)}finally{Env.wxAt=W0}}}}

;
