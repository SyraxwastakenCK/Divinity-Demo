/* ---- src/sim/sky.js ---- */
'use strict';
/* ===== The sky: regional weather =====
   There used to be one weather for the whole world: when it rained, it rained on every shore at once, and snow fell on
   the desert. The sky is now a grid of air over the map (one cell of air over 12 x 12 cells of land), and the weather
   of a place is what the air above it is doing:
     vapour (q)      rises from the sea and lakes (more when warm), a little from wet land, and is carried by the wind
     wind            a prevailing wind that turns with the seasons, bent by the highs and lows that travel over the map
     rising air (L)  the lows; and wherever the wind is pushed up a mountain side
     cloud (c)       vapour that rises cools and condenses; sinking air clears the sky
     rain (P)        falls from thick cloud and uses the vapour up: the far side of a mountain range stays dry, and
                     the inside of a big continent is drier than its shores
     soil (m)        what rain leaves in the ground; it dries in sun and heat; plants grow by it
     Ta              warm and cold spells travelling with the air
   From these comes the word used everywhere else (WEATHER): clear, cloudy, rain, storm, snow, drought, heatwave - for
   one place, not for the world. Env.wxAt(i), Env.weatherAt(i) and Env.temp(i) read it; people, animals, plants, fields,
   fires, faith and the climate events all ask for the weather where they are.
   At the start the sky runs two years ahead by itself and remembers what every place usually gets in each season
   (Pn, mn): "drier than usual" always means usual for that place.
   A weather can still be laid over the whole world for a while (Env.wx='storm' with Env.wxUntil): then it wins. */
Object.assign(WEATHER,{cloudy:{name:'Cloudy',p:[0,0,0,0],dT:-.01,veg:1,thirst:.95,move:1}});
const SKY_KINDS=['clear','cloudy','rain','storm','snow','drought','heatwave'],SKY_W=SKY_KINDS.map(k=>WEATHER[k]);
const Sky={
  B:12,ready:false,n:0,acc:0,
  reset(){const N=W.N,B=this.B,n=this.n=Math.ceil(N/B),n2=n*n,r=rng(hashStr(String(cfg.seed)+'sky'));
    for(const k of['q','c','P','m','Ta','L','ux','uy','hs','sea','heat','dry','lift0','q2','c2'])this[k]=new Float32Array(n2);this.kind=new Uint8Array(n2);this.vm=new Float32Array(n2).fill(1);
    this.ci=new Uint16Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++)this.ci[y*N+x]=(y/B|0)*n+(x/B|0);
    for(let gy=0;gy<n;gy++)for(let gx=0;gx<n;gx++){let s=0,t=0,h=0,T=0,M=0,wet=0;for(let y=gy*B;y<Math.min(N,gy*B+B);y+=2)for(let x=gx*B;x<Math.min(N,gx*B+B);x+=2){const i=y*N+x;t++;T+=W.T[i];if(W.H[i]<W.sea){s++;continue}h+=W.H[i]-W.sea;M+=W.M[i];if(W.R[i])wet++}
      const k=gy*n+gx,l=t-s;this.sea[k]=(s+wet*.35)/t;this.heat[k]=T/t;this.hs[k]=h/t;this.dry[k]=l?cl(M/l,.05,.95):.5}
    /* the travelling highs and lows, and the slower warm and cold spells: sums of long waves carried by the wind */
    const wave=(a,b)=>{const an=r()*6.283,L=a+r()*(b-a);return[Math.cos(an)*6.283/L,Math.sin(an)*6.283/L,r()*6.283,(r()-.5)*1.6,.7+r()*.6]};
    this.K=[wave(90,150),wave(70,120),wave(120,200),wave(55,85),wave(45,70)];this.KT=[wave(170,300),wave(130,220),wave(220,380)];
    this.a0=r()*6.283;this.D=[0,0];this.t=0;this.q.fill(.55);this.m.fill(.45);this.ready=false;this.inj=null;
    /* two years alone, to find each place's own climate */
    const W0=W.time,so=W.so,S=48,dt=YEAR/4/S;this.Pn=[0,1,2,3].map(()=>new Float32Array(n2));this.mn=[0,1,2,3].map(()=>new Float32Array(n2));this.wetDays=[0,1,2,3].map(()=>new Float32Array(n2));
    const base=YEAR*8;for(let k=0;k<S*8;k++){W.time=base+(k+.5)*dt;W.so=Math.round(Math.sin((W.time/YEAR)%1*6.2832)*SEASON_AMP)/100;this.move(dt/DAY,1);if(k>=S*4){const s=seasonAt();for(let i=0;i<n2;i++){this.Pn[s][i]+=this.P[i]/S;this.mn[s][i]+=this.m[i]/S;if(this.P[i]>.2)this.wetDays[s][i]+=1/S}}}
    W.time=W0;W.so=so;this.classify();this.ready=true},
  /* the wind (cells per day) at the scale of the whole map */
  windNow(){const y=(this.t/8)%1*6.283,a=this.a0+.8*Math.sin(y)+.55*Math.sin(this.t*.63+1)+.3*Math.sin(this.t*1.71),s=95+25*Math.sin(y+1.2)+20*Math.sin(this.t*.9);return[Math.cos(a)*s,Math.sin(a)*s]},
  smp(F,x,y,out){const n=this.n;if(x<-.5||y<-.5||x>n-.5||y>n-.5)return out;x=cl(x,0,n-1.001);y=cl(y,0,n-1.001);const i=x|0,j=y|0,u=x-i,v=y-j,k=j*n+i;return(F[k]*(1-u)+F[k+1]*u)*(1-v)+(F[k+n]*(1-u)+F[k+n+1]*u)*v},
  /* one step of the air, d days long */
  move(d){const n=this.n,B=this.B,[U,V]=this.windNow(),q=this.q,c=this.c,P=this.P,m=this.m,so=W.so,s=seasonAt();this.t+=d;this.D[0]+=U*d*.75;this.D[1]+=V*d*.75;this.W0=[U,V];
    const K=this.K,KT=this.KT,Dx=this.D[0],Dy=this.D[1],t=this.t,SE=[.9,1.3,.85,.45][s];
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,x=(i+.5)*B-Dx,y=(j+.5)*B-Dy;let L=0,sx=0,sy=0,w=0;
      for(const[kx,ky,ph,om,a]of K){const an=kx*x+ky*y+ph+om*t,sn=Math.sin(an),cs=Math.cos(an);L+=a*sn;w+=a;const l=Math.hypot(kx,ky)*40;sx+=a*cs*ky*l;sy-=a*cs*kx*l}
      L/=w*.55;let A=0,aw=0;for(const[kx,ky,ph,om,a]of KT){A+=a*Math.sin(kx*x+ky*y+ph+om*t*.6);aw+=a}
      const ux=this.ux[k]=U+sx/w*900,uy=this.uy[k]=V+sy/w*900;
      /* the mountains: air pushed up the windward side, sinking behind */
      const hx=(this.hs[i<n-1?k+1:k]-this.hs[i?k-1:k]),hy=(this.hs[j<n-1?k+n:k]-this.hs[j?k-n:k]),oro=cl((ux*hx+uy*hy)*.045,-.9,1.1);this.L[k]=cl(L,-1.2,1.2)+oro;
      this.Ta[k]=A/aw*.055*(s===1||s===3?1.25:1)-Math.min(1,c[k])*.012;
      const bx=i-ux*d/B,by=j-uy*d/B,heat=this.heat[k]+so;let Q=this.smp(q,bx,by,.72),C=this.smp(c,bx,by,.15);
      const sea=this.sea[k];Q+=(cl(.62+.5*heat,.4,1.05)-Q)*sea*1.9*d*(.6+heat*.8)+(1-sea)*m[k]*.42*d*(.4+heat)*SE;
      const lift=this.L[k]*.62+(this.dry[k]-.5)*.75*(1-sea)-.1*sea+(this.inj?this.inj[k]:0),e=Q*(1+.62*lift)-.6,want=cl(e*2.6,0,1.5);
      C+=(want-C)*Math.min(1,d*(want>C?7:9));const p=Math.max(0,C-.4)*1.75;Q=Math.max(.04,Q-p*.62*d);
      this.q2[k]=Q;this.c2[k]=C;P[k]=p;
      if(sea<.95){const ev=(.32+.95*heat)*SE*(1-.6*Math.min(1,C));m[k]=cl(m[k]+d*.75*(p*(1.02-m[k])*.95-ev*m[k]*.62),.01,1)}}
    [this.q,this.q2]=[this.q2,this.q];[this.c,this.c2]=[this.c2,this.c];
    if(this.inj)for(let k=0;k<this.inj.length;k++)this.inj[k]*=Math.exp(-d*1.6)},
  /* what people would call it */
  classify(){const s=seasonAt(),mn=this.mn[s],n2=this.n*this.n;let sum={};for(let k=0;k<n2;k++){const p=this.P[k],heat=this.heat[k]+W.so,r=this.m[k]/Math.max(.05,mn[k]);let w=0;
      if(p>.22)w=p>.95&&heat>.33&&s!==3?3:2;else if(this.c[k]>.3)w=1;else if(s===1&&this.Ta[k]>.026&&heat>.48&&r<.95)w=6;else if(r<.45&&s!==3&&heat>.42)w=5;this.kind[k]=w;
      /* how well plants grow on this moisture, against what they are used to here */
      this.vm[k]=cl(.35+.65*r,.25,1.3)*(w===2||w===3?1.12:1)*(w===6?.8:1);if(this.sea[k]<.9)sum[SKY_KINDS[w]]=(sum[SKY_KINDS[w]]||0)+1}
    this.mix=sum},
  step(sd){if(!this.ready||!laws.weather)return;this.acc+=sd;const h=DAY/40;let g=0;if(this.acc>=h){while(this.acc>=h&&g++<6){this.acc-=h;this.move(1/40)}if(this.acc>h*4)this.acc=0;this.zones();this.classify()}},
  /* a god's storm or drought (disaster.js) is part of the same sky: the air round it is moved too */
  zones(){if(typeof Disaster==='undefined'||!Disaster.zones.length)return;for(const z of Disaster.zones){/* a drought the sky made by itself is only watched, never pushed: it used to dry the sky that had made it, no rain could end it, and half the world stayed parched for decades. A god's drought is pushed for the first part of its days, then the rain may come back */
      const own=typeof z.rid==='string'&&z.rid[0]==='w',late=W.time-z.start>(z.until-z.start)*.7;const a=z.kind==='storm'?.05:z.kind==='drought'||z.kind==='heat'?(own&&z.kind==='drought'||late?0:-.05):z.kind==='cold'?.02:0;if(a)this.inject(z.x,z.y,z.r+4,a)}},
  /* push the air up (rain) or down (clear sky) over an area */
  inject(x,y,r,a){const n=this.n,B=this.B;if(!this.inj)this.inj=new Float32Array(n*n);for(let j=Math.max(0,(y-r)/B|0);j<=Math.min(n-1,(y+r)/B|0);j++)for(let i=Math.max(0,(x-r)/B|0);i<=Math.min(n-1,(x+r)/B|0);i++){const k=j*n+i,f=Math.max(.25,1-Math.hypot((i+.5)*B-x,(j+.5)*B-y)/(r+B));this.inj[k]=cl(this.inj[k]+a*f,-3,1.6);if(a>0)this.q[k]=Math.min(1.1,this.q[k]+a*f*.5)}},
  cell(x,y){const n=this.n;return Math.min(n-1,Math.max(0,y/this.B|0))*n+Math.min(n-1,Math.max(0,x/this.B|0))},
  /* smooth value at a map point */
  at(F,x,y){return this.smp(F,cl(x/this.B-.5,0,this.n-1),cl(y/this.B-.5,0,this.n-1),0)},
};
/* ---------- the rest of the game asks for the weather of a place ---------- */
Env._fix='';
Object.defineProperty(Env,'wx',{get(){if(this._fix&&W.time<this.wxUntil)return this._fix;return Sky.ready&&typeof cam!=='undefined'&&W?this.wxAt(Eco.idx({x:cl(cam.x/W.K,0,W.N-1),y:cl(cam.y/W.K,0,W.N-1)})):'clear'},
  set(v){this._fix=v;if(W&&this.wxUntil<W.time+1)this.wxUntil=W.time+DAY*.5}});
/* the weather word at map cell i; precipitation is snow where it freezes */
Env.wxAt=function(i){if(!laws.weather)return'clear';let k;if(this._fix&&W.time<this.wxUntil)k=this._fix;else if(!Sky.ready)return'clear';else k=SKY_KINDS[Sky.kind[Sky.ci[i]]];
  if(k==='rain'||k==='snow'||k==='storm'){const T=W.T[i]+W.so*1.9;if(T<.38)return'snow';if(k==='snow'&&T>.42)return'rain'}else if((k==='drought'||k==='heatwave')&&!(this._fix&&W.time<this.wxUntil)&&W.T[i]+W.so<.36)return'clear';   /* on the cold heights of a dry land it is only clear */return k};
Env.weather=function(){return laws.weather?WEATHER[this.wx]||WEATHER.clear:WEATHER.clear};   /* over the middle of the view: for drawing only */
Env.weatherAt=function(i){const z=Disaster.zones.length?Disaster.zoneAt(i):null;return z?z.w:WEATHER[this.wxAt(i)]};
Env.weatherName=function(i){if(i==null)return this.weather().name;return this.weatherAt(i).name};
Env.temp=function(i,noWx){const h=hourAt(),t=W.T[i]+W.so+(h<5||h>21?-.04:0);if(noWx)return t;const z=Disaster.zones.length?Disaster.zoneAt(i):null;if(z){const v=t+z.w.dT;return z.cap!=null?Math.min(v,z.cap):v}
  return t+WEATHER[this.wxAt(i)].dT+(Sky.ready&&laws.weather&&!(this._fix&&W.time<this.wxUntil)?Sky.Ta[Sky.ci[i]]:0)};
{const I0=Env.init;Env.init=function(){this._fix='';const r=I0.apply(this,arguments);this._fix='';this.wxUntil=0;Sky.reset();return r}}
DV.on('simStep',sd=>Sky.step(sd));

;
