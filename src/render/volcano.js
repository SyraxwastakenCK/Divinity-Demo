/* ---- src/render/volcano.js ---- */
'use strict';
/* ===== Volcano effects =====
   Each volcano is active, dormant or extinct (W.vol[i][3], chosen when the world is made; one raised with the god
   tool is active). The cone and crater are part of the relief (Relief.build) and the ground painting (volTex); here
   is what moves:
   - active:  the lava lake churns (crust plates drift, the cracks between them flicker, bubbles swell and burst);
              pulses of fresh lava run down the lava channels; a plume of smoke billows out of the crater, darker at
              the vent, paler as it rises and leans downwind, lit orange from below; embers spit from the lake.
              Every half minute to a minute and a half the volcano erupts: a flash and a shock ring, a fountain of
              lava spatter, glowing bombs on smoking arcs that burst where they land, and a black ash column that
              rises and spreads at the top like an umbrella, with lightning flickering in it;
   - dormant: steam and yellowish sulphur fumes curl from vents in the crater and on the flanks, now and then a
              stronger gust of steam;
   - extinct: in the early morning and in rain, mist lies over the crater lake.
   Particles live in map space plus a height (cells) above the crater floor, so they sit on the isometric camera.
   The soft puff sprites are FX.cloud (src/render/fx.js). */
const Volcano={
  P:[],B:[],last:0,S:{},
  st(v){return v[3]||'active'},
  /* screen point of a map point at a height h (cells) above the crater floor of volcano v */
  at(v,x,y,h,pc){const cx=v[0]+.5,cy=v[1]+.5,X0=Iso.sx(cx,cy),Y0=Iso.sy(cx,cy),dx=x-cx,dy=y-cy;return[X0+(dx-dy)*ISO_C*pc,Y0+(dx+dy)*ISO_C/2*pc-h*pc]},
  wind(){const a=.7+Math.sin(vt*.011)*.9;let wx=Math.cos(a)*.42,wy=Math.sin(a)*.42;const d=wx+wy;if(d>0){wx-=d*.5;wy-=d*.5}return[wx,wy]},   /* blowing towards the viewer would lay the plume over the slopes: it leans sideways instead */
  base(v,x,y){return Relief.lift(x,y)-Relief.lift(v[0]+.5,v[1]+.5)},
  /* vents of a dormant volcano: a few in the crater, two on the flanks (fixed per volcano) */
  vents(v){if(v.vents)return v.vents;const L=[],rc=v[2]*.2;for(let k=0;k<6;k++){const a=k*2.399+v[0]*.37,fl=k>=4,r=fl?v[2]*(.32+.1*(k%2)):rc*(.2+.6*((k*.618+v[1]*.01)%1));
    L.push({x:v[0]+.5+Math.cos(a)*r,y:v[1]+.5+Math.sin(a)*r,s:fl?.6:1,sul:k%3===1})}return v.vents=L},

  /* ---------- the lava lake textures: drifting crust plates with glowing cracks (tileable Voronoi) ---------- */
  lava(){if(this.S.lava)return this.S.lava;const Z=256,G=5,r=rng(4242),pts=[];for(let gy=0;gy<G;gy++)for(let gx=0;gx<G;gx++)pts.push([(gx+.1+r()*.8)*Z/G,(gy+.1+r()*.8)*Z/G,.6+r()*.7]);
    const nz=Noise(311),nz2=Noise(733),mk=()=>{const c=el('canvas');c.width=c.height=Z;return c},A=mk(),B=mk(),ga=A.getContext('2d'),gb=B.getContext('2d'),ia=ga.createImageData(Z,Z),ib=gb.createImageData(Z,Z),cs=Z/G;
    for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const cx=Math.floor(x/cs),cy=Math.floor(y/cs);let f1=1e9,f2=1e9,w1=1;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const gx=(cx+dx+G)%G,gy=(cy+dy+G)%G,p=pts[gy*G+gx],px=p[0]+(cx+dx<0?-Z:cx+dx>=G?Z:0),py=p[1]+(cy+dy<0?-Z:cy+dy>=G?Z:0),d=Math.hypot(px-x,py-y);if(d<f1){f2=f1;f1=d;w1=p[2]}else if(d<f2)f2=d}
      const n=nz(x/18,y/18,4),n2=nz2(x/5,y/5,3),e=(f2-f1)*w1+(n-.5)*26,
        plate=sm(cl((e-9)/9)),gap=1-plate,hot=1-sm(cl(e/9)),o=(y*Z+x)*4;
      /* molten lava in the gaps (yellow at the heart, orange, red), floating plates of dark crust with glowing edges */
      const mr=255,mg=120+hot*120,mb=30+hot*90,cr=46+n2*30+(1-sm(cl((e-9)/16)))*90,cg=26+n2*16,cb=22+n2*10,spot=n2>.8&&plate>.9?(n2-.8)*5:0;
      ia.data[o]=Math.min(255,mr*gap+cr*plate+spot*200);ia.data[o+1]=Math.min(255,mg*gap+cg*plate+spot*90);ia.data[o+2]=Math.min(255,mb*gap+cb*plate);ia.data[o+3]=255;
      /* the glow of the molten gaps alone (added on top, flickering) */
      ib.data[o]=255*gap*(.5+.5*n2);ib.data[o+1]=(150*hot+40*gap)*(.6+.4*n2);ib.data[o+2]=50*hot;ib.data[o+3]=255}
    ga.putImageData(ia,0,0);gb.putImageData(ib,0,0);return this.S.lava=[A,B]},

  /* ---------- particles ---------- */
  emit(v,kind,n,f){const cx=v[0]+.5,cy=v[1]+.5,rc=v[2]*.2;for(let k=0;k<n;k++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*rc*(f&&f.spread||.5);
    const p={v,kind,x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,h:.15,vx:0,vy:0,vh:0,age:0,life:1,r:.3,g:3,k:Math.random()*4|0,rot:Math.random()*6.283,vr:(Math.random()-.5)*.25};
    if(kind==='smoke'){p.life=15+Math.random()*7;p.vh=1.9+Math.random()*.8;p.r=rc*.28+.25;p.g=5.5;p.tone=Math.random()<.35?'soot':'dark';p.a=.5}
    else if(kind==='ash'){p.life=16+Math.random()*8;p.vh=4.2+Math.random()*2.2;p.r=rc*.55+.45;p.g=4.6;p.tone='ash';p.a=.85;p.top=10+Math.random()*5;p.vx=(Math.random()-.5)*.4;p.vy=(Math.random()-.5)*.4}
    else if(kind==='steam'||kind==='sulphur'){const vv=f.vent;p.x=vv.x+(Math.random()-.5)*.25;p.y=vv.y+(Math.random()-.5)*.2;p.h=this.base(v,p.x,p.y)+.05;p.life=4+Math.random()*3;p.vh=.55+Math.random()*.35;p.r=(.2+Math.random()*.12)*vv.s*(f.gust?2:1);p.g=4;p.tone=kind==='sulphur'?'sulphur':'steam';p.a=kind==='sulphur'?.55:.68}
    else if(kind==='mist'){p.x=cx+(Math.random()-.5)*rc*1.6;p.y=cy+(Math.random()-.5)*rc*1.6;p.h=.1;p.life=9+Math.random()*5;p.vh=.04;p.r=rc*.5;p.g=1.2;p.tone='mist';p.a=.32}
    else if(kind==='ember'){const s=(f&&f.power||1);p.life=1.6+Math.random()*1.4;p.vh=(2.6+Math.random()*3)*s;const b=Math.random()*6.283,sp=Math.random()*.7*s;p.vx=Math.cos(b)*sp;p.vy=Math.sin(b)*sp;p.r=.035+Math.random()*.04}
    else if(kind==='spat'){p.life=2.4;p.vh=6+Math.random()*6;const b=Math.random()*6.283,sp=Math.random()*1.1;p.vx=Math.cos(b)*sp;p.vy=Math.sin(b)*sp;p.r=.06+Math.random()*.06}
    else if(kind==='bomb'){p.life=5;p.vh=5+Math.random()*4.5;const b=Math.random()*6.283,sp=1.2+Math.random()*2.4;p.vx=Math.cos(b)*sp;p.vy=Math.sin(b)*sp;p.r=.11+Math.random()*.09;p.trail=[]}
    this.P.push(p)}},
  erupt(v){v.erupt=vt;this.emit(v,'ash',26,{spread:.8});this.emit(v,'bomb',5);this.emit(v,'spat',40)},
  update(){const now=vt,dt=Math.min(.1,Math.max(0,now-this.last));this.last=now;if(!W||!W.vol||!W.vol.length||dt<=0)return;
    const pc=W.K*cam.z*dpr,[wx,wy]=this.wind(),hr=hourAt(),wet=Env.wx==='rain'||Env.wx==='storm';
    for(const v of W.vol){const st=this.st(v),vis=Iso.on(v[0]+.5,v[1]+.5,pc*v[2]*3+500);
      if(st==='active'){if(v.next==null)v.next=now+15+Math.random()*40;
        if(now>v.next&&!v.erupt){if(vis)this.erupt(v);else v.erupt=now;v.next=now+30+Math.random()*60}if(v.erupt&&now-v.erupt>9)v.erupt=0;
        if(!vis)continue;const e=v.erupt?now-v.erupt:-1,er=e>=0?1:0,peak=er?Math.max(0,1-e/9):0;
        v.acc=(v.acc||0)+dt*(er?4:5.5);while(v.acc>1){v.acc--;this.emit(v,'smoke',1)}
        if(er){v.acc4=(v.acc4||0)+dt*(26*peak+4);while(v.acc4>1){v.acc4--;this.emit(v,'ash',1,{spread:.6})}
          if(e<7){v.acc5=(v.acc5||0)+dt*(90*peak+20);while(v.acc5>1){v.acc5--;this.emit(v,'spat',1,{spread:.35})}}
          if(e<5){v.acc3=(v.acc3||0)+dt*4.5;while(v.acc3>1){v.acc3--;this.emit(v,'bomb',1)}}
          /* lightning in the ash cloud */
          if(e>1.2&&Math.random()<dt*1.6*peak){const ash=this.P.filter(p=>p.v===v&&p.kind==='ash'&&p.h>5);if(ash.length){const p=ash[Math.random()*ash.length|0];this.B.push({v,x:p.x,y:p.y,h:p.h,s:p.r*(1+Math.sqrt(p.age/p.life)*p.g)*.8,t:0,seed:Math.random()*1e4|0})}}}
        v.acc2=(v.acc2||0)+dt*(er?50:7);while(v.acc2>1){v.acc2--;this.emit(v,'ember',1,{power:er?1.7:1})}}
      else if(st==='dormant'&&vis){const V=this.vents(v);if(!v.gust||now>v.gust+60){if(Math.random()<dt*.02)v.gust=now}const gu=v.gust&&now-v.gust<4;
        v.acc=(v.acc||0)+dt*(gu?16:7);while(v.acc>1){v.acc--;const vv=V[Math.random()*V.length|0];this.emit(v,vv.sul&&Math.random()<.6?'sulphur':'steam',1,{vent:vv,gust:gu})}}
      else if(st==='extinct'&&vis&&(hr>4.5&&hr<9.5||wet)){v.acc=(v.acc||0)+dt*.7;while(v.acc>1){v.acc--;this.emit(v,'mist',1)}}}
    const keep=[];for(const p of this.P){p.age+=dt;if(p.age>p.life)continue;
      if(p.kind==='ember'||p.kind==='bomb'||p.kind==='spat'){const bk=Math.min(dt,.03);p.vh-=8*dt;p.px=p.x+p.vx*(dt-bk);p.py=p.y+p.vy*(dt-bk);p.ph=p.h+p.vh*(dt-bk);p.h+=p.vh*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.kind==='bomb'){p.trail.push([p.x,p.y,p.h]);if(p.trail.length>14)p.trail.shift();if(Math.random()<dt*14&&this.P.length<1600)this.P.push({v:p.v,kind:'smoke',x:p.x,y:p.y,h:p.h,vx:0,vy:0,vh:.25,age:0,life:2.2,r:.14,g:3,tone:'soot',a:.5,k:Math.random()*4|0,rot:Math.random()*6.283,vr:.3})}
        const gh=this.base(p.v,p.x,p.y);if(p.h<gh&&p.vh<0){
          if(p.kind==='bomb'){this.P.push({v:p.v,kind:'smoke',x:p.x,y:p.y,h:gh,vx:0,vy:0,vh:.5,age:0,life:3.5,r:.4,g:2.4,tone:'dark',a:.6,k:Math.random()*4|0,rot:Math.random()*6.283,vr:.2});
            for(let k=0;k<7;k++){const a=Math.random()*6.283,s=.6+Math.random();this.P.push({v:p.v,kind:'ember',x:p.x,y:p.y,h:gh,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vh:1.5+Math.random()*2,age:0,life:1,r:.035})}}
          continue}}
      else{const up=Math.min(1,p.h/6),sl=1-p.age/p.life*.55;p.h+=p.vh*dt*sl;p.x+=(p.vx+wx*(.25+up*1.6))*dt;p.y+=(p.vy+wy*(.25+up*1.6))*dt;p.rot+=p.vr*dt;
        if(p.top&&p.h>p.top){p.vh*=1-dt*1.2;const cx=p.v[0]+.5,cy=p.v[1]+.5,dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1;p.vx+=dx/d*dt*.9;p.vy+=dy/d*dt*.9}}   /* the ash umbrella */
      keep.push(p)}
    this.P=keep.length>1600?keep.slice(-1600):keep;
    for(const b of this.B)b.t+=dt;this.B=this.B.filter(b=>b.t<.28)},

  /* ---------- drawing ---------- */
  /* the churning lava lake, drawn over the painted crater (normal pass, before the smoke) */
  lake(v,pc){const rc=v[2]*.2,cx=v[0]+.5,cy=v[1]+.5,X=Iso.sx(cx,cy),Y=Iso.sy(cx,cy),rx=rc*.98*pc,ry=rx*.5;if(rx<4)return;
    const fy=Iso.sy(cx+rc*.7,cy+rc*.7),[A,B]=this.lava(),s=rc*2.4*pc/256,er=v.erupt?1:0,W2=Math.ceil(rx*2)+2,H2=Math.ceil(ry*2)+2;
    /* drawn on its own small canvas, then faded out towards the rim so it melts into the painted crater */
    const C=this.S.lc||(this.S.lc=el('canvas'));if(C.width<W2||C.height<H2){C.width=Math.max(W2,C.width);C.height=Math.max(H2,C.height)}const g=C.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,C.width,C.height);
    const ox=rx+1,oy=ry+1,t=vt*.016,pat=g.createPattern(A,'repeat');pat.setTransform(new DOMMatrix().translate(ox+Math.cos(t+v[0])*rx*.6,oy+Math.sin(t*1.3)*ry*.6).scale(s,s*.5).rotate(t*5));
    g.fillStyle=pat;g.fillRect(0,0,W2,H2);
    const p2=g.createPattern(B,'repeat');p2.setTransform(new DOMMatrix().translate(ox-Math.cos(t*1.7)*rx*.5,oy-Math.sin(t*1.1+1)*ry*.5).scale(s*.7,s*.35).rotate(-t*7));
    g.globalCompositeOperation='lighter';g.globalAlpha=cl(.3+.22*Math.sin(vt*2.1+v[1])+er*.3);g.fillStyle=p2;g.fillRect(0,0,W2,H2);g.globalAlpha=1;
    /* bubbles: a glowing dome swells, bursts in a ring of spatter */
    for(let k=0;k<6;k++){const cyc=Math.floor(vt*.4+k*.37),ph=(vt*.4+k*.37)%1,a=k*2.4+v[0]+cyc*1.7,rr=.72*Math.sqrt((k*.29+cyc*.37)%1),bx=ox+Math.cos(a)*rr*rx,by=oy+Math.sin(a)*rr*ry,s2=rx*.13;
      if(ph<.8){const q=ph/.8,R=s2*(.3+q*.7),gg=g.createRadialGradient(bx-R*.3,by-R*.35,0,bx,by,R);gg.addColorStop(0,'rgba(255,250,200,'+(.9*q)+')');gg.addColorStop(.5,'rgba(255,170,60,'+(.7*q)+')');gg.addColorStop(1,'rgba(220,70,20,0)');
        g.globalCompositeOperation='lighter';g.fillStyle=gg;g.beginPath();g.ellipse(bx,by-q*R*.2,R,R*.6,0,0,6.283);g.fill()}
      else{const q=(ph-.8)/.2;g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,210,110,'+(.8*(1-q))+')';g.lineWidth=Math.max(1,s2*.15*(1-q));g.beginPath();g.ellipse(bx,by,s2*(.6+q*1.3),s2*(.6+q*1.3)*.5,0,0,6.283);g.stroke();
        g.fillStyle='rgba(255,220,140,'+(1-q)+')';for(let m=0;m<6;m++){const an=m*1.05+k,d=s2*(.5+q*1.6);g.fillRect(bx+Math.cos(an)*d,by+Math.sin(an)*d*.5-Math.sin(q*Math.PI)*s2*.8,Math.max(1,s2*.12),Math.max(1,s2*.12))}}}
    /* depth and a soft edge: brighter in the middle, crusted and fading out at the rim */
    g.globalCompositeOperation='source-over';g.save();g.setTransform(1,0,0,.5,0,oy*.5);const gr=g.createRadialGradient(ox,oy,rx*.2,ox,oy,rx);gr.addColorStop(0,'rgba(255,200,90,'+(.12+er*.25)+')');gr.addColorStop(.75,'rgba(80,20,8,0)');gr.addColorStop(1,'rgba(30,12,8,.5)');
    g.fillStyle=gr;g.fillRect(0,oy-rx,W2,rx*2);g.globalCompositeOperation='destination-in';const m=g.createRadialGradient(ox,oy,rx*.55,ox,oy,rx);m.addColorStop(0,'#000');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,oy-rx,W2,rx*2);g.restore();
    /* the front rim hides the near edge */
    const cut=fy-(Y-ry-1);if(cut<H2){g.globalCompositeOperation='destination-out';const lg=g.createLinearGradient(0,cut-ry*.25,0,cut+ry*.1);lg.addColorStop(0,'rgba(0,0,0,0)');lg.addColorStop(1,'#000');g.fillStyle=lg;g.fillRect(0,cut-ry*.25,W2,H2)}
    g.globalCompositeOperation='source-over';ctx.globalAlpha=.95;ctx.drawImage(C,0,0,W2,H2,X-ox,Y-oy,W2,H2);ctx.globalAlpha=1},
  /* smoke, steam, ash and mist (lit by the day: drawn before the time-of-day tint) */
  draw(pc){this.update();if(!W||!W.vol)return;ctx.setTransform(1,0,0,1,0,0);
    for(const v of W.vol)if(this.st(v)==='active'&&Iso.on(v[0]+.5,v[1]+.5,pc*v[2]))this.lake(v,pc);
    if(!this.P.length)return;
    const L=this.P.filter(p=>p.tone).sort((a,b)=>a.h-b.h||(a.x+a.y)-(b.x+b.y));
    for(const p of L){const u=p.age/p.life,[X,Y]=this.at(p.v,p.x,p.y,p.h,pc),r=p.r*(1+Math.sqrt(u)*p.g)*pc,a=p.a*Math.min(1,p.age*1.5)*(1-u)**1.5;
      if(a<.01||r<1)continue;ctx.save();ctx.translate(X,Y);ctx.rotate(p.rot);
      /* smoke pales as it rises and thins: from the dark puff to a light one */
      if(p.kind==='smoke'||p.kind==='ash'){const m=cl(u*1.6+p.h*.03);if(m<.94){ctx.globalAlpha=a*(1-m);ctx.drawImage(FX.cloud(p.tone,p.k),-r,-r,r*2,r*2)}if(m>.06){ctx.globalAlpha=a*m;ctx.drawImage(FX.cloud(p.kind==='ash'?'dark':'mid',p.k),-r,-r,r*2,r*2)}}
      else{ctx.globalAlpha=a;ctx.drawImage(FX.cloud(p.tone,p.k),-r,-r,r*2,r*2)}
      ctx.restore()}
    ctx.globalAlpha=1},
  /* light: the crater glow, lava pulses, the plume lit from below, embers, spatter, bombs, the eruption's flash and
     shock ring, lightning (after the tint, added) */
  glow(pc){if(!W||!W.vol)return;ctx.setTransform(1,0,0,1,0,0);const dark=Light.dark||0;ctx.globalCompositeOperation='lighter';
    for(const v of W.vol){if(this.st(v)!=='active'||!Iso.on(v[0]+.5,v[1]+.5,pc*v[2]*2+200))continue;const rc=v[2]*.2,cx=v[0]+.5,cy=v[1]+.5,X=Iso.sx(cx,cy),Y=Iso.sy(cx,cy),e=v.erupt?vt-v.erupt:-1,er=e>=0?1:0,pul=.85+.15*Math.sin(vt*2.3+v[0])+.05*Math.sin(vt*7.1);
      const R=rc*pc*(2.4+dark*2.2+er*2.6)*pul;ctx.globalAlpha=Math.min(1,.3+dark*.6+er*.35);ctx.drawImage(Light.glowSprite('#ff7a20'),X-R,Y-R*.6,R*2,R*1.2);
      /* fresh lava running down the channels: bright pulses travelling downhill */
      for(let k=0;k<3;k++){const an=VOL_CH(v,k),end=.9-k*.12;for(let j=0;j<9;j++){const u=((vt*(.035+k*.008)+j/9+k*.3)%1),rn=.22+u*(end-.22),x=cx+Math.cos(an)*rn*v[2],y=cy+Math.sin(an)*rn*v[2],sx=Iso.sx(x,y),sy=Iso.sy(x,y),
        s=pc*v[2]*(.085-u*.04)*(1+er*.5);ctx.globalAlpha=(.18+dark*.42+er*.2)*Math.sin(u*Math.PI)*(1-u*.4)*(.7+.3*Math.sin(vt*3+j*2));ctx.drawImage(Light.glowSprite(u<.3?'#ffc060':'#ff6a1c'),sx-s,sy-s*.55,s*2,s*1.1)}
        if(dark>.15)for(let t=.25;t<end;t+=.08){const x=cx+Math.cos(an)*t*v[2],y=cy+Math.sin(an)*t*v[2],sx=Iso.sx(x,y),sy=Iso.sy(x,y),s=pc*(.9-t*.5)*(1.2+dark);
          ctx.globalAlpha=dark*.45*(1-t*.6);ctx.drawImage(Light.glowSprite('#ff6018'),sx-s,sy-s*.6,s*2,s*1.2)}}
      /* the eruption: a flash, a shock ring running out over the ground */
      if(er){const f=Math.max(0,1-e/1.2);if(f>0){ctx.globalAlpha=.7*f;const R2=v[2]*pc*(1.4+e*1.5);ctx.drawImage(Light.glowSprite('#ffd890'),X-R2,Y-R2*.7,R2*2,R2*1.4)}
        const rr=e/1.3;if(rr<1){ctx.globalAlpha=.4*(1-rr)*(1-rr);ctx.strokeStyle='#ffd8a0';ctx.lineWidth=Math.max(2,pc*.45*(1-rr));const Rr=v[2]*pc*(.25+rr*.95);ctx.beginPath();ctx.ellipse(X,Y,Rr,Rr*.5,0,0,6.283);ctx.stroke()}
        const fl=.5+.5*Math.sin(vt*17);ctx.globalAlpha=(.18+.18*fl)*Math.max(.3,1-e/9);const R3=v[2]*pc*1.5;ctx.drawImage(Light.glowSprite('#ff9a40'),X-R3,Y-R3*.8,R3*2,R3*1.6)}}
    /* the plume and the ash lit from below by the lava */
    for(const p of this.P){if(p.kind!=='smoke'&&p.kind!=='ash')continue;if(p.h>5)continue;const u=p.age/p.life,[X,Y]=this.at(p.v,p.x,p.y,p.h,pc),r=p.r*(1+Math.sqrt(u)*p.g)*pc*.8,er=p.v.erupt?1:0;
      ctx.globalAlpha=(1-p.h/5)*(.1+dark*.3+er*.15)*(1-u);ctx.drawImage(Light.glowSprite('#ff7426'),X-r,Y-r*.6,r*2,r*1.6)}
    /* embers, spatter (streaks) and bombs (with their glowing trails) */
    for(const p of this.P){if(p.kind!=='ember'&&p.kind!=='bomb'&&p.kind!=='spat')continue;const u=p.age/p.life,[X,Y]=this.at(p.v,p.x,p.y,p.h,pc);
      if(p.trail&&p.trail.length>1){/* one tongue of fire, thin and red at its tail */const T=p.trail.map(q=>this.at(p.v,q[0],q[1],q[2],pc)),n=T.length,w=Math.max(1.2,p.r*pc*.95),A=[],B=[];for(let i=0;i<n;i++){const a=T[Math.max(0,i-1)],b=T[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,o=w*(i/(n-1))**1.4*(.85+.15*Math.sin(vt*30+i*2)),nx=-(b[1]-a[1])/l*o,ny=(b[0]-a[0])/l*o;A.push([T[i][0]+nx,T[i][1]+ny]);B.push([T[i][0]-nx,T[i][1]-ny])}const G=ctx.createLinearGradient(T[0][0],T[0][1],X,Y);G.addColorStop(0,'rgba(200,40,10,0)');G.addColorStop(.5,'rgba(255,92,24,.45)');G.addColorStop(1,'rgba(255,206,120,.95)');ctx.globalAlpha=1-u*u;ctx.fillStyle=G;ctx.beginPath();for(const q of A)ctx.lineTo(q[0],q[1]);for(let i=n-1;i>=0;i--)ctx.lineTo(B[i][0],B[i][1]);ctx.fill()}
      else if(p.trail&&p.trail.length>99){ctx.lineCap='round';for(let i=1;i<p.trail.length;i++){const q0=p.trail[i-1],q1=p.trail[i],[ax,ay]=this.at(p.v,q0[0],q0[1],q0[2],pc),[bx,by]=this.at(p.v,q1[0],q1[1],q1[2],pc),f=i/p.trail.length;
        ctx.globalAlpha=.55*f;ctx.strokeStyle=f>.7?'#ffc870':'#ff6a20';ctx.lineWidth=Math.max(1,p.r*pc*1.1*f);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()}}
      else if(p.px!=null){const[PX,PY]=this.at(p.v,p.px,p.py,p.ph,pc);ctx.globalAlpha=(1-u)*.8;ctx.strokeStyle=u<.35?'#ffe090':'#ff7a28';ctx.lineWidth=Math.max(1,p.r*pc*.9);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(PX,PY);ctx.lineTo(X+(X-PX)*.5,Y+(Y-PY)*.5);ctx.stroke()}
      const s=Math.min((p.kind==='bomb'?16:9)*dpr,Math.max(1.3,p.r*pc*(p.kind==='bomb'?2.6:1.8)));ctx.globalAlpha=(1-u*u)*.95;ctx.drawImage(FX.spark(u<.4?'#ffd070':'#ff6a20'),X-s,Y-s,s*2,s*2)}
    /* lightning: a forked bolt inside the ash cloud */
    for(const b of this.B){const[X,Y]=this.at(b.v,b.x,b.y,b.h,pc),S=b.s*pc,r=rng(b.seed),f=b.t<.06||(b.t>.12&&b.t<.17)?1:.35;let x=X+(r()-.5)*S,y=Y-S*.5;
      ctx.globalAlpha=.25*f;ctx.drawImage(Light.glowSprite('#b8c8ff'),X-S,Y-S,S*2,S*2);ctx.globalAlpha=f;ctx.strokeStyle='#eef2ff';ctx.lineWidth=Math.max(1,pc*.05);ctx.beginPath();ctx.moveTo(x,y);
      for(let k=0;k<7;k++){x+=(r()-.5)*S*.35;y+=S/7;ctx.lineTo(x,y)}ctx.stroke()}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
  /* the crater's heat on the ground picture (Ground's pass) */
  ground(){const K=W.K;wt();ctx.globalCompositeOperation='lighter';
    for(const v of W.vol){if(this.st(v)!=='active')continue;const X=(v[0]+.5)*K,Y=(v[1]+.5)*K,R=v[2]*.34*K*(.9+.1*Math.sin(vt*4+v[0])),g=ctx.createRadialGradient(X,Y,0,X,Y,R);
      g.addColorStop(0,'rgba(255,150,50,.45)');g.addColorStop(1,'rgba(255,60,0,0)');ctx.fillStyle=g;ctx.fillRect(X-R,Y-R,2*R,2*R)}
    ctx.globalCompositeOperation='source-over'}
};
DV.on('worldBuilt',()=>{Volcano.P=[];Volcano.B=[]});

;
