/* ---- src/render/fx.js ---- */
'use strict';
/* ===== FX: shared particle effects =====
   - cloud(tone,k): soft, billowing puff sprites made from fractal noise and lit from above (smoke, steam, ash, dust,
     mist, sulphur). Used by the volcanoes, camp fires and the small effects below. Made once per tone, on first use.
   - spark(col): a small hot point with a bright core (sparks, embers, spatter).
   - a light particle system in map space (x, y and a height h in cells above the ground, so it sits on the isometric
     camera and the relief): dust kicked up by running animals and people, splashes where they wade, blood drops from
     a wound, the puff of a spear or an arrow striking, smoke and sparks from camp fires.
     FX.draw() draws the lit-by-day ones after the world (before the time-of-day tint); FX.glow() draws the hot ones
     on the light layer (added, after the tint) so they shine at night.
   Everything is capped and only made near the camera. */
const FX={
  P:[],G:[],S:{},lt:0,acc:0,
  TONES:{miasma:[126,146,52],pall:[186,180,170],rot:[112,92,62],loam:[86,60,34],fire:[250,132,34],blaze:[255,206,104],dark:[64,58,56],mid:[124,118,116],light:[210,206,204],steam:[244,246,250],ash:[44,40,40],dust:[196,172,132],
    sand:[214,186,136],mist:[226,232,240],sulphur:[238,228,150],smoke:[178,174,168],soot:[86,80,78]},
  /* a billowing puff: 4 shapes per tone, 96 px, lit from the top left */
  cloud(tone,k){const key=tone+(k&3);if(this.S[key])return this.S[key];const c=el('canvas'),Z=96;c.width=c.height=Z;const g=c.getContext('2d'),im=g.createImageData(Z,Z),d=im.data,
      nz=Noise(9100+(k&3)*31+tone.length*7),nz2=Noise(7300+(k&3)*17),col=this.TONES[tone]||this.TONES.mid,
      lo=col.map(v=>v*.62),hi=col.map(v=>Math.min(255,v*1.16+14));
    for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=(x+.5)/Z-.5,v=(y+.5)/Z-.5,r=Math.hypot(u,v)*2,n=nz(x/22+(k&3)*3,y/22,4),n2=nz2(x/9,y/9,3),
      edge=r+(n-.5)*.62+(n2-.5)*.18,a=cl((1-edge)/.42);if(a<=0)continue;
      /* light from above: the top of each billow is bright, the underside in shade */
      const lit=cl(.55-v*1.1+(n-.5)*.9+(n2-.5)*.4),o=(y*Z+x)*4;
      d[o]=lo[0]+(hi[0]-lo[0])*lit;d[o+1]=lo[1]+(hi[1]-lo[1])*lit;d[o+2]=lo[2]+(hi[2]-lo[2])*lit;d[o+3]=255*a*a*(3-2*a)*(.7+.3*n2)}
    g.putImageData(im,0,0);return this.S[key]=c},
  spark(col){const key='s'+col;if(this.S[key])return this.S[key];const c=el('canvas');c.width=c.height=32;const g=c.getContext('2d'),r=g.createRadialGradient(16,16,0,16,16,16);
    r.addColorStop(0,'#ffffff');r.addColorStop(.16,col);r.addColorStop(.45,col+'66');r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,32,32);return this.S[key]=c},
  /* screen point of a map point lifted h cells */
  at(x,y,h,pc){return[Iso.sx(x,y),Iso.sy(x,y)-h*pc]},
  near(x,y){const V=Iso.view(2);return x>V.x0&&x<V.x1&&y>V.y0&&y<V.y1},

  /* ---------- emitters ---------- */
  puff(x,y,h,o){if(this.P.length>700||typeof Settings!=='undefined'&&Settings.v.weatherFx<1&&Math.random()>Settings.v.weatherFx)return;this.P.push(Object.assign({x,y,h,vx:0,vy:0,vh:.3,r:.25,grow:1.6,age:0,life:1.6,a:.5,tone:'dust',k:Math.random()*4|0,rot:Math.random()*6.283,vr:(Math.random()-.5)*.6,g:0},o))},
  hot(x,y,h,o){if(this.G.length>500)return;this.G.push(Object.assign({x,y,h,vx:0,vy:0,vh:0,r:.05,age:0,life:.8,col:'#ffb040',g:4,streak:1},o))},
  dust(x,y,dir,tone){if(tone!=='light'&&W&&laws.weather){/* wet ground gives no dust, only a little water */const i=(y|0)*W.N+(x|0),w=Env.wxAt?Env.wxAt(i):'';if(w==='rain'||w==='storm'){if(Math.random()<.3)this.splash(x,y,.5);return}if(w==='snow'||typeof Snow!=="undefined"&&Snow.D&&Snow.D[i]>.3)tone='mist'}
    for(let k=0;k<2;k++)this.puff(x+(Math.random()-.5)*.3,y+(Math.random()-.5)*.2,.05,{vx:-dir[0]*.3+(Math.random()-.5)*.3,vy:-dir[1]*.3+(Math.random()-.5)*.2,vh:.25+Math.random()*.25,r:.12+Math.random()*.1,grow:2.4,life:1+Math.random()*.6,a:.42,tone:tone||'dust'})},
  splash(x,y,s){s=s||1;for(let k=0;k<5;k++){const a=Math.random()*6.283,sp=(.6+Math.random()*.8)*s;this.puff(x,y,.05,{drop:1,vx:Math.cos(a)*sp*.5,vy:Math.sin(a)*sp*.3,vh:1.4+Math.random()*1.2*s,r:.035,grow:0,life:.55,a:.8,col:'rgba(225,238,250,'})}
    this.puff(x,y,0,{ring:1,r:.12*s,grow:5,life:.7,a:.55})},
  blood(x,y,dir,n){for(let k=0;k<(n||6);k++){const a=Math.atan2(dir[1],dir[0])+(Math.random()-.5)*1.6,sp=.8+Math.random()*1.4;
    this.puff(x,y,.45+Math.random()*.3,{drop:1,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.6,vh:.6+Math.random()*1.2,r:.03+Math.random()*.025,grow:0,life:.6,a:.95,col:'rgba(120,10,12,'})}},
  hit(x,y){this.puff(x,y,.4,{r:.12,grow:3,life:.5,a:.45,tone:'dust',vh:.2})},
  /* a camp fire: smoke rising and leaning with the wind, sparks flying up (called per frame for visible fires) */
  fire(x,y,f,dt,wet){if(f<.05)return;this.acc+=dt;const[wx,wy]=this.wind();
    if(Math.random()<dt*2.4*f)this.puff(x+(Math.random()-.5)*.15,y,.55,{tone:wet?'mist':'smoke',vx:wx*.25,vy:wy*.25,vh:.55+Math.random()*.25,r:.14,grow:3.2,life:3.6+Math.random()*1.5,a:wet?.5:.38,wind:1});
    if(Math.random()<dt*7*f*(wet?.3:1))this.hot(x+(Math.random()-.5)*.25,y+(Math.random()-.5)*.1,.3,{vx:(Math.random()-.5)*.35+wx*.3,vy:(Math.random()-.5)*.2+wy*.3,vh:1.1+Math.random()*1.3,g:-.2,life:.9+Math.random()*1.1,r:.03,col:Math.random()<.5?'#ffc860':'#ff8a30',flick:Math.random()*6,wob:1})},
  wind(){const a=.7+Math.sin(vt*.011)*.9,wx=Env.weather?Env.weather():{},s=wx.shelter?1.6:.5;return[Math.cos(a)*s,Math.sin(a)*s]},

  /* ---------- movers: dust behind runners, splashes where they wade ---------- */
  kick(dt,pc){if(pc<10||!Trees.vis)return;const N=W.N;
    for(const t of Trees.vis){if(!(t.ani||t.hum)||t.dead||t.body||!(t.moving||t.vm))continue;const fast=t.hum?t.run:(t.state==='flee'||t.state==='hunt'&&t.charge||t.run2||t.state==='chase');
      if(t.sp&&t.sp.fly&&t.alt>.02)continue;const i=(t.y|0)*N+(t.x|0);if(i<0||i>=N*N)continue;
      const lx=t._fxx==null?t.x:t._fxx,ly=t._fxy==null?t.y:t._fxy,mv=Math.hypot(t.x-lx,t.y-ly);t._fxx=t.x;t._fxy=t.y;if(mv<.004)continue;
      if(Eco.Wet&&Eco.Wet[i]||W.H[i]<W.sea){if(Math.random()<dt*(fast?6:2.2))this.splash(t.x,t.y,t.sp&&t.sp.mass>3?1.3:.8);continue}
      if(!fast)continue;const h=HAB[Env.hk[i]],dry=h==='desert'||h==='steppe'||h==='savanna'||h==='mountain'||h==='beach'||seasonAt()===2&&h==='grass'||Env.wxAt(i)==='drought';
      if(Math.random()<dt*(dry?9:2.5)*(t.sp?Math.min(1.6,.5+Math.sqrt(t.sp.mass)*.4):.8))this.dust(t.x,t.y,[(t.x-lx)/mv,(t.y-ly)/mv],h==='desert'||h==='beach'?'sand':h==='snow'||h==='tundra'?'mist':'dust')}},

  update(){const dt=Math.min(.1,Math.max(0,vt-(this.lt||vt)));this.lt=vt;if(!W||dt<=0)return dt;const[wx,wy]=this.wind();
    for(const L of[this.P,this.G]){let j=0;for(let i=0;i<L.length;i++){const p=L[i];p.age+=dt;if(p.age>p.life)continue;
      if(p.drop||p.streak){p.vh-=(p.g!=null&&p.streak?p.g:9)*dt;p.h+=p.vh*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const b=Math.min(dt,.022);p.px=p.x-p.vx*b;p.py=p.y-p.vy*b;p.ph=p.h-p.vh*b;   /* the trail of one 45th of a second, however slow the frames are */if(p.wob){p.vx+=Math.sin(vt*7+p.flick)*dt*.6}if(p.h<0&&p.drop)continue}
      else{const up=Math.min(1,p.h/2);p.h+=p.vh*dt*(1-p.age/p.life*.5);p.x+=(p.vx+(p.wind?wx*.35*up:0))*dt;p.y+=(p.vy+(p.wind?wy*.35*up:0))*dt;p.vx*=1-dt*1.5;p.vy*=1-dt*1.5;p.rot+=p.vr*dt}
      L[j++]=p}L.length=j}
    return dt},
  draw(pc){const dt=this.update();if(laws.fx===0)return;this.kick(dt,pc);if(!this.P.length)return;ctx.setTransform(1,0,0,1,0,0);
    for(const p of this.P){const u=p.age/p.life,[X,Y]=this.at(p.x,p.y,p.h,pc);
      if(p.drop){const s=Math.max(1,p.r*pc),q=p.a*(1-u*u);
        if(p.chip){/* a chip of stone or wood: it turns as it flies */ctx.fillStyle=p.col+q+')';const a=p.rot+p.age*9,c=Math.cos(a)*s,d=Math.sin(a)*s;ctx.beginPath();ctx.moveTo(X+c,Y+d);ctx.lineTo(X-d*.8,Y+c*.7);ctx.lineTo(X-c*.9,Y-d*.6);ctx.lineTo(X+d*.6,Y-c);ctx.fill();continue}
        /* a drop is drawn out along its way */
        const[PX,PY]=p.px!=null?this.at(p.px,p.py,p.ph,pc):[X,Y];ctx.strokeStyle=p.col+q+')';ctx.lineCap='round';ctx.lineWidth=s;ctx.beginPath();ctx.moveTo(PX+(X-PX)*.3,PY+(Y-PY)*.3);ctx.lineTo(X+.01,Y);ctx.stroke();continue}
      if(p.ring){const r=p.r*(1+u*p.grow)*pc;ctx.strokeStyle='rgba(235,245,255,'+(p.a*(1-u))+')';ctx.lineWidth=Math.max(1,pc*.03);ctx.beginPath();ctx.ellipse(X,Y,r,r*.45,0,0,6.283);ctx.stroke();continue}
      const r=p.r*(1+u*p.grow)*pc,a=p.a*Math.min(1,p.age*6)*(1-u)**1.3;if(r<.8||a<.01)continue;
      ctx.globalAlpha=a;ctx.save();ctx.translate(X,Y);ctx.rotate(p.rot);ctx.drawImage(this.cloud(p.tone,p.k),-r,-r,r*2,r*2);ctx.restore()}
    ctx.globalAlpha=1},
  glow(pc){if(!this.G.length||laws.fx===0)return;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
    for(const p of this.G){const u=p.age/p.life,[X,Y]=this.at(p.x,p.y,p.h,pc),a=(1-u)*(p.flick!=null?.75+.25*Math.sin(vt*30+p.flick):1);if(a<.02)continue;
      if(p.streak&&p.px!=null){const[PX,PY]=this.at(p.px,p.py,p.ph,pc),l=Math.hypot(X-PX,Y-PY);if(l>1.5){ctx.globalAlpha=a*.8;ctx.strokeStyle=p.col;ctx.lineWidth=Math.min(2.5*dpr,Math.max(1,p.r*pc*.9));ctx.lineCap='round';ctx.beginPath();ctx.moveTo(PX,PY);ctx.lineTo(X,Y);ctx.stroke()}}
      const s=Math.min(5*dpr,Math.max(1.5,p.r*pc*2.6));ctx.globalAlpha=a;ctx.drawImage(this.spark(p.col),X-s,Y-s,s*2,s*2)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
};
DV.on('worldBuilt',()=>{FX.P=[];FX.G=[]});

/* ===== Weather on screen =====
   rain      three depths of streaks (fine and slow far off, long and bright close by) slanting with the wind, and
             splashes ticking on the ground
   storm     heavier rain, a dark sky with darker edges, and lightning: a forked bolt with a glow, the flash flickering
             twice before it fades
   snow      soft flakes at three depths, the near ones big and drifting, swaying as they fall; a pale haze above
   drought   a warm dusty haze with motes drifting in the hot air
   heatwave  an orange glare, brightest at the horizon, with shimmering bands of hot air */
const WeatherFX={
  sp:[],lt:0,next:0,bolt:null,
  r(k,s){const x=Math.sin(k*12.9898+s*78.233)*43758.5453;return x-Math.floor(x)},
  grad(X,Hd,c0,c1){const g=X.createLinearGradient(0,0,0,Hd);g.addColorStop(0,c0);g.addColorStop(1,c1);return g},
  vignette(X,Wd,Hd,col,a){const g=X.createRadialGradient(Wd/2,Hd/2,Math.min(Wd,Hd)*.35,Wd/2,Hd/2,Math.max(Wd,Hd)*.75);g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(1,'rgba('+col+','+a+')');X.fillStyle=g;X.fillRect(0,0,Wd,Hd)},
  rain(X,Wd,Hd,T,heavy,dt){const sl=heavy?.32:.16,L=[[60,9,480,.16,.8],[80,15,700,.26,1],[40,24,980,.4,1.5]];X.lineCap='round';
    for(let l=0;l<3;l++){const[n0,len,spd,a,w]=L[l],n=Math.round(n0*(heavy?1.8:1)*(typeof Settings!=='undefined'?Settings.v.weatherFx:1));X.strokeStyle='rgba(208,224,255,'+a+')';X.lineWidth=w*dpr;X.beginPath();
      for(let k=0;k<n;k++){const r1=this.r(k,l+1),r2=this.r(k,l+7),r3=this.r(k,l+13),H2=Hd+len*dpr*2,y=(r2*H2+T*spd*dpr*(.85+.3*r3))%H2-len*dpr,x=((r1*Wd*1.3+y*sl)%(Wd*1.3))-Wd*.15,dl=len*dpr*(heavy?1.25:1);
        X.moveTo(x,y);X.lineTo(x-dl*sl,y-dl)}X.stroke()}
    /* splashes */
    const want=dt*(typeof Settings!=='undefined'?Settings.v.weatherFx:1)*(heavy?90:45)*(Wd*Hd)/(1280*800*dpr*dpr);let c=want;while(c>0){if(Math.random()<c)this.sp.push({x:Math.random()*Wd,y:Hd*(.08+Math.random()*.92),t:T});c--}
    if(this.sp.length>220)this.sp.splice(0,this.sp.length-220);
    X.lineWidth=dpr;for(const s of this.sp){const u=(T-s.t)/.32;if(u<0||u>1)continue;const r=(2+u*5)*dpr*(.6+s.y/Hd*.7);X.strokeStyle='rgba(225,236,255,'+(.5*(1-u))+')';X.beginPath();X.ellipse(s.x,s.y,r,r*.35,0,Math.PI,6.283);X.stroke();
      if(u<.5){X.fillStyle='rgba(230,240,255,'+(.6*(1-u*2))+')';X.fillRect(s.x-r*.6,s.y-u*9*dpr,dpr,dpr);X.fillRect(s.x+r*.5,s.y-u*7*dpr,dpr,dpr)}}
    this.sp=this.sp.filter(s=>T-s.t<.32)},
  lightning(X,Wd,Hd,T){
    if(!this.next||T>this.next+30||T<this.next-30)this.next=T+2+Math.random()*6;
    if(T>this.next){this.bolt={t:T,x:Wd*(.12+Math.random()*.76),seed:Math.random()*1e5|0,end:Hd*(.35+Math.random()*.35)};this.next=T+3+Math.random()*9}
    const b=this.bolt;if(!b)return;const e=T-b.t;if(e<0||e>1.2){if(e>1.2)this.bolt=null;return}
    const f=e<.06?1:e<.11?.25:e<.18?.85:Math.exp(-(e-.18)*7)*.7;
    X.fillStyle='rgba(222,230,255,'+(.32*f)+')';X.fillRect(0,0,Wd,Hd);
    if(e>.3)return;const r=rng(b.seed),path=(x,y,y1,lw,depth)=>{const P=[[x,y]];while(y<y1){x+=(r()-.5)*44*dpr;y+=(10+r()*22)*dpr;P.push([x,y]);
        if(depth<2&&r()<.12){const bx=x,by=y;path(bx,by,by+(y1-by)*.4*r(),lw*.5,depth+1)}}
      for(const[col,w]of[['rgba(150,175,255,'+(.3*f)+')',lw*5],['rgba(240,244,255,'+f+')',lw]]){X.strokeStyle=col;X.lineWidth=w;X.beginPath();P.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]));X.stroke()}};
    X.lineJoin='round';path(b.x,0,b.end,2.2*dpr,0)},
  snow(X,Wd,Hd,T){X.fillStyle=this.grad(X,Hd,'rgba(236,242,250,.16)','rgba(236,242,250,0)');X.fillRect(0,0,Wd,Hd*.6);
    const L=[[110,1.1,24,.55],[80,2,40,.75],[26,3.6,70,.85]],sp=FX.spark('#f4f8ff');
    for(let l=0;l<3;l++){const[n,sz,spd,a]=L[l];X.globalAlpha=a;for(let k=0;k<n;k++){const r1=this.r(k,l+3),r2=this.r(k,l+9),r3=this.r(k,l+17),H2=Hd+20*dpr,y=(r2*H2+T*spd*dpr*(.7+.6*r3))%H2-10*dpr,
      x=(r1*Wd+Math.sin(T*(.6+r3)+k)*18*dpr*(l+1)+T*8*dpr*(l+1))%Wd,s=sz*dpr*(.8+.5*r3)*2.2;X.drawImage(sp,x-s,y-s,s*2,s*2)}}X.globalAlpha=1},
  motes(X,Wd,Hd,T,col,n){X.fillStyle=col;for(let k=0;k<n;k++){const r1=this.r(k,21),r2=this.r(k,23),x=(r1*Wd+T*(10+r2*18)*dpr)%Wd,y=(r2*Hd+Math.sin(T*.7+k)*14*dpr)%Hd,s=(1+r1*1.6)*dpr;X.globalAlpha=.25+.25*Math.sin(T*1.3+k);X.fillRect(x,y,s,s)}X.globalAlpha=1},
  draw(){
    if(!Env.G||!laws.weather)return;const i=Eco.idx({x:cam.x/W.K,y:cam.y/W.K});
    /* under a disaster's zone the sky is the zone's (drought, heat: their glare here; storm, cold, ash: drawn over their own area by disaster_fx) */
    const z=typeof Disaster!=='undefined'&&Disaster.zones.length?Disaster.zoneAt(i):null,wx=z?(z.kind==='drought'?'drought':z.kind==='heat'?'heatwave':'clear'):Env.wxAt(i);if(wx==='clear'||wx==='cloudy'){this.sp.length=0;return}
    const cold=Env.temp(i,1)<.3,kind=wx==='snow'?(cold?'snow':'rain'):wx==='rain'&&cold?'snow':wx,X=ctx,Wd=cv.width,Hd=cv.height,T=vt,dt=Math.min(.1,Math.max(0,T-(this.lt||T)));this.lt=T;
    X.setTransform(1,0,0,1,0,0);
    if(kind==='rain'){X.fillStyle=this.grad(X,Hd,'rgba(70,86,110,.16)','rgba(70,86,110,.04)');X.fillRect(0,0,Wd,Hd);this.rain(X,Wd,Hd,T,0,dt)}
    else if(kind==='storm'){X.fillStyle=this.grad(X,Hd,'rgba(14,20,36,.42)','rgba(18,26,44,.2)');X.fillRect(0,0,Wd,Hd);this.vignette(X,Wd,Hd,'8,12,24',.45);this.rain(X,Wd,Hd,T,1,dt);this.lightning(X,Wd,Hd,T)}
    else if(kind==='snow')this.snow(X,Wd,Hd,T);
    else if(kind==='drought'){X.fillStyle=this.grad(X,Hd,'rgba(222,170,90,.16)','rgba(200,150,80,.06)');X.fillRect(0,0,Wd,Hd);this.vignette(X,Wd,Hd,'150,100,40',.18);this.motes(X,Wd,Hd,T,'#e8d2a0',70)}
    else if(kind==='heatwave'){X.fillStyle=this.grad(X,Hd,'rgba(255,170,80,.2)','rgba(255,130,50,.05)');X.fillRect(0,0,Wd,Hd);
      {const G=Light.glowSprite('#ffd6a0');X.globalCompositeOperation='screen';for(let k=0;k<12;k++){const u=(this.r(k,31)+T*.02*(1+this.r(k,33)))%1,x=(this.r(k,35)*1.2-.1)*Wd+Math.sin(T*.5+k)*Wd*.03,y=Hd*(1.05-u*1.1),w=Wd*(.14+.12*this.r(k,37));X.globalAlpha=.13*Math.sin(u*Math.PI);X.drawImage(G,x-w,y-w*.16,w*2,w*.32)}X.globalAlpha=1;X.globalCompositeOperation='source-over'}   /* warm air rising in soft drifts */
      this.vignette(X,Wd,Hd,'170,70,20',.16)}
  }
};

;
