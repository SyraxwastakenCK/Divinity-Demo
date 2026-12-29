/* ---- src/render/ships.js ---- */
'use strict';
/* ===== Drawing ships, piers and the kraken (sea.js) =====
   The pictures are cut by tools/shiptool.py, which also marks on them (SEA_ART): c, the point that lies on the water;
   u, how wide the picture is in ship's lengths; wl, the water line (what is below it is under water and not drawn; the
   explorers' pictures carry their own foam instead); lamp, the lanterns; and for piers a and b, the two ends of the deck.
   A ship heaves and rolls with the swell, more in a storm; the water washes along its side; it leaves a wake; it turns
   to where it sails; fire, sinking and the kraken's arms fade in from picture to picture. */
const SeaArt={
  drawn:[],
  mip(id,h){const M=BuildArt.img[id];if(!M)return null;let l=M.length-1;while(l>0&&M[l].height<h)l--;return M[l]},
  has(id){return!!(SEA_ART[id]&&BuildArt.img[id])},
  see(s,pc){const r=Sea.K(s).len*pc*1.6;return s.sx>-r&&s.sx<cv.width+r&&s.sy>-r&&s.sy<cv.height+r*1.6},
  collect(vis){this.drawn.length=0;const pc=W.K*cam.z*dpr;for(const s of Sea.ships){if(s.dead)continue;s.boat=1;s.sx=Iso.sx(s.x,s.y);s.sy=Iso.sy(s.x,s.y);s.dk=s.x+s.y;if(this.see(s,pc))vis.push(s)}
    if(Folk.tribes)for(const t of Folk.tribes.values())if(t.yard){const y=t.yard,q=t.yardObj||(t.yardObj={boat:2});q.t=t;q.x=y.x;q.y=y.y;q.sx=Iso.sx(y.x,y.y);q.sy=Iso.sy(y.x,y.y);q.dk=y.x+y.y;if(Iso.on(y.x,y.y,pc*6))vis.push(q)}},
  far(L){this.collect(L)},
  /* people on the deck of a pier stand above the water, and in front of the pier whatever its slant */
  onDeck(p){const b=Sea.deckL&&Sea.deckL[Eco.PR[(p.y|0)*W.N+(p.x|0)]-1];if(!b)return;p.sy-=.3*W.K*cam.z*dpr;const d=b.pier,k=b.dk||0;if(p.dk<k+.02)p.dk=k+.02+(p.x+p.y-d.x-d.y)*.002},
  /* ---------- piers ---------- */
  placePier(b){const q=b.pier,A=SEA_ART[b.skin]||SEA_ART.pier_log,L=PIER_ART[b.skin]||4.5,D=CIV_SPRITES[b.skin],pc=W.K*cam.z*dpr,w=Settle.def(b).foot*pc,h=w*D.h/D.w,back=q.dx+q.dy<0;
    const X0=Iso.sx(q.x,q.y),Y0=Iso.sy(q.x,q.y),u=(q.dx-q.dy)*L*ISO_C*pc,v=(q.dx+q.dy)*L*ISO_C/2*pc,mx=X0+u/2,my=Y0+v/2,ax=(A.a[0]+A.b[0])/2,ay=(A.a[1]+A.b[1])/2;
    b.sx=mx-(b.mir?1-ax:ax)*w+w/2;b.sy=my-ay*h+h*D.ay;b.dk=back?q.x+q.y+(q.dx+q.dy)*L*.62:q.x+q.y+.4},
  /* a pier being built: the old one still stands; the new one grows out from the land, post by post */
  pierSite(g,b,im,x,y,w,h,pc){const p=b.prog||0,A=SEA_ART[b.skin],q=b.pier,back=q.dx+q.dy<0;if(!b.after){g.globalAlpha=.13;g.drawImage(BuildArt.filtered(im,'grayscale(1) brightness(1.4)'),x,y,w,h);g.globalAlpha=1;
      if(p>.01){/* land at the lower end of the picture when it runs away from the eye */const land=back?A.a[0]:A.b[0],sea=back?A.b[0]:A.a[0],l=b.mir?1-land:land,s=b.mir?1-sea:sea,d=Math.sign(s-l),e=l+(s-l)*p+d*.04*p;let x0=Math.min(e,d>0?0:1),x1=Math.max(e,d>0?0:1);if(p>.93){x0=0;x1=1}g.save();g.beginPath();g.rect(x+x0*w,y,(x1-x0)*w,h);g.clip();g.drawImage(im,x,y,w,h);g.restore()}}
    const X=Iso.sx(q.x-q.dx*.9+(q.dy?1.1:0),q.y-q.dy*.9+(q.dx?1.1:0)),Y=Iso.sy(q.x-q.dx*.9+(q.dy?1.1:0),q.y-q.dy*.9+(q.dx?1.1:0));if(p<.95)BuildArt.spr(g,(b.lv||1)===3?'mat_stone':'mat_logs',X,Y,pc*(1.5-p*.6),0)},
  /* ---------- under everything: wakes and the shadow in the deep ---------- */
  under(pc){if(!W||!Sea.ships.length)return;const g=ctx;g.setTransform(1,0,0,1,0,0);const now=vt;
    for(const s of Sea.ships){if(s.dead)continue;const K=Sea.K(s),L=K.len*SHIP_BIG;
      const T=s.wk||(s.wk=[]);if(s.v>.25&&(!T.length||Math.hypot(T[T.length-1].x-s.x,T[T.length-1].y-s.y)>.35)){T.push({x:s.x,y:s.y,t:now,v:s.v,h:s.h});if(T.length>34)T.shift()}while(T.length&&(now-T[0].t>9||now<T[0].t))T.shift();
      if(pc>4&&T.length>1){/* two spreading lines of foam and the smooth water between them */
        for(const d of[-1,1]){g.beginPath();let on=0;for(let i=0;i<T.length;i++){const q=T[i],a=now-q.t,w=(.16+a*.11)*Math.min(1.4,L*.25),x=q.x-Math.sin(q.h)*w*d,y=q.y+Math.cos(q.h)*w*d,X=Iso.sx(x,y),Y=Iso.sy(x,y);on?g.lineTo(X,Y):g.moveTo(X,Y);on=1}
          const a=Math.min(1,s.v/1.5);const P=T[0],X0=Iso.sx(P.x,P.y),Y0=Iso.sy(P.x,P.y),X1=Iso.sx(s.x,s.y),Y1=Iso.sy(s.x,s.y);if(Math.hypot(X1-X0,Y1-Y0)>2){const gr=g.createLinearGradient(X0,Y0,X1,Y1);gr.addColorStop(0,'rgba(225,240,250,0)');gr.addColorStop(1,'rgba(232,244,252,'+(.5*a)+')');g.strokeStyle=gr;g.lineWidth=Math.max(1,pc*.07);g.lineCap='round';g.stroke()}}}
      /* the dark of the hull on the water */
      const x=Iso.sx(s.x,s.y),y=Iso.sy(s.x,s.y);if(!(x>-300&&x<cv.width+300&&y>-300&&y<cv.height+300))continue;
      if(s.st!=='kraken'&&s.st!=='sink'){const M=this.shade||(this.shade=(()=>{const c=el('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,6,32,32,32);r.addColorStop(0,'rgba(6,24,38,.5)');r.addColorStop(.55,'rgba(6,24,38,.3)');r.addColorStop(1,'rgba(6,24,38,0)');q.fillStyle=r;q.fillRect(0,0,64,64);return c})());g.drawImage(M,x-L*pc*.62,y-L*pc*.13,L*pc*1.24,L*pc*.34)}
      if(s.st==='kraken'&&s.kr){const k=s.kr,a=k.st==='lurk'?sm(cl(k.t/Sea.KT.lurk)):k.st==='attack'?1-.4*cl(k.t/3):Math.max(0,.6-k.t/6);const id='kr_lurk'+k.n,im=BuildArt.img[id]&&BuildArt.img[id][0];if(im&&a>0){const D=CIV_SPRITES[id],w=pc*L*(1+1.5*(k.st==='lurk'?a:1)),h=w*D.h/D.w,A=SEA_ART[id],sw=Math.sin(vt*.8)*.05;g.save();g.translate(x,y+pc*.2);{/* the sea turns pale over it */const R=w*.62;g.save();g.scale(1,.5);const gr=g.createRadialGradient(0,0,R*.15,0,0,R);gr.addColorStop(0,'rgba(120,190,196,.5)');gr.addColorStop(.6,'rgba(84,152,170,.28)');gr.addColorStop(1,'rgba(70,130,160,0)');g.globalAlpha=a;g.fillStyle=gr;g.fillRect(-R,-R,R*2,R*2);g.restore()}g.transform(1,sw,sw*.6,1,0,0);g.globalAlpha=.95*a;g.drawImage(im,-w*A.c[0],-h*A.c[1],w,h);g.restore();g.globalAlpha=1}
        /* the water begins to boil */
        if(pc>7&&k.st!=='drag'||k.st==='drag'&&k.t<Sea.KT.drag)for(let i=0;i<7;i++){const u=(vt*.5+i/7)%1,an=i*2.4+s.id,r=L*(.35+.25*(i%3));g.strokeStyle='rgba(225,240,248,'+(.4*(1-u)*a)+')';g.lineWidth=Math.max(.8,pc*.04);g.beginPath();g.ellipse(x+Math.cos(an)*r*pc,y+Math.sin(an)*r*pc*.45,pc*(.1+u*.5),pc*(.05+u*.25),0,0,6.283);g.stroke()}}
      if(s.st==='sink'||s.st==='kraken'&&s.kr.st==='drag'){const u=s.st==='sink'?s.sinkT/13:s.kr.t/(Sea.KT.drag+2);for(let i=0;i<4;i++){const q=(u*2.2+i/4)%1;g.strokeStyle='rgba(225,240,248,'+(.4*(1-q)*Math.min(1,(1-u)*3))+')';g.lineWidth=Math.max(1,pc*.05);g.beginPath();g.ellipse(x,y,L*pc*(.35+q*.5),L*pc*(.16+q*.24),0,0,6.283);g.stroke()}}}},
  /* one picture, its water point at (0,0) of the present transform. o: {flip, clip: cut at the water line, wave: strength of the ripple} */
  pic(g,id,w1,o){const A=SEA_ART[id],D=CIV_SPRITES[id];if(!A||!D)return 0;const w=w1*A.u,h=w*D.h/D.w,im=this.mip(id,h);if(!im)return 0;const x=-w*A.c[0],y=-h*A.c[1];g.save();if(o.flip)g.scale(-1,1);
    if(o.sink){/* going down: cut at the level of the sea */const Y=y+h*A.c[1]+o.lip-o.sink,pt=[];for(let i=0;i<=26;i++){const u=i/26,e=(u-.5)*2;pt.push([x-w*.02+u*w*1.04,Y-(1-Math.sqrt(Math.max(0,1-e*e*.96)))*w1*.09+Math.sin(u*21+vt*2.4+o.ph)*w1*.006])}g.beginPath();g.moveTo(x-w*.2,y-h);for(const q of pt)g.lineTo(q[0],q[1]);g.lineTo(x+w*1.2,y-h);g.closePath();g.save();g.clip();o.cut=pt;if(o.rot)g.rotate(o.flip?-o.rot:o.rot)}
    if(A.wl&&o.wave!=null&&!o.sink){const P=A.wl,n=P.length;g.save();g.beginPath();g.moveTo(x-w*.3,y-h*.5);g.lineTo(x-w*.3,y+P[0][1]*h);const pt=[];for(let i=0;i<n-1;i++){const a=P[i],b=P[i+1],m=6;for(let k=0;k<m;k++){const u=k/m,fx=a[0]+(b[0]-a[0])*u,fy=a[1]+(b[1]-a[1])*u;pt.push([x+fx*w,y+fy*h+Math.sin(fx*17+vt*2.1+o.ph)*o.wave+Math.sin(fx*31-vt*2.9)*o.wave*.5])}}pt.push([x+P[n-1][0]*w,y+P[n-1][1]*h]);
      for(const q of pt)g.lineTo(q[0],q[1]);g.lineTo(x+w*1.3,y+P[n-1][1]*h);g.lineTo(x+w*1.3,y-h*.5);g.closePath();g.clip();g.drawImage(im,x,y,w,h);g.restore();
      /* foam along the side */
      g.lineJoin='round';g.lineCap='round';g.beginPath();pt.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.strokeStyle='rgba(14,44,66,.4)';g.lineWidth=Math.max(1,w1*.02);g.stroke();this.foam(g,pt,w1,g.globalAlpha,o.ph,1);
      if(o.v>.4){const q=pt[Math.min(2,pt.length-1)];g.fillStyle='rgba(240,248,253,'+Math.min(.75,o.v*.4)+')';for(let k=0;k<4;k++){const u=(vt*1.6+k/4)%1;g.beginPath();g.arc(q[0]-w1*.02+u*w1*.14,q[1]-Math.sin(u*3.14)*w1*.035,w1*.016*(1.2-u),0,6.283);g.fill()}}}
    else if(o.wob){/* arms that sway: the picture in strips, the upper ones moving further */const n=22,sh=im.height/n;for(let i=0;i<n;i++){const f=1-(i+.5)/n,dx=Math.sin(vt*2.2+f*4.2+o.ph)*o.wob*f*f;g.drawImage(im,0,i*sh,im.width,sh+.6,x+dx,y+i*h/n,w,h/n+.7)}}
    else g.drawImage(im,x,y,w,h);if(o.sink){g.restore();if(o.sink>w1*.05)this.foam(g,o.cut,w1,g.globalAlpha,o.ph,1.5)}g.restore();return h},
  /* broken foam along a line on the water: thicker here, thinner there, gone at the ends, always moving */
  foam(g,pt,w1,a,ph,k){const n=pt.length;g.strokeStyle='rgba(238,247,252,1)';g.lineCap='round';for(let i=0;i<n-1;i++){const u=i/(n-1),e=Math.min(1,u*7,(1-u)*7),v=.5+.5*Math.sin(i*1.9+vt*1.7+ph)*Math.sin(i*.7-vt*1.1),p=pt[i],q=pt[i+1],r=w1*(.0045+.0085*v)*k;for(const[k1,k2]of[[2.6,.22],[1.25,.5]]){g.globalAlpha=a*e*(.35+.65*v)*k2;g.lineWidth=Math.max(.7,r*k1);g.beginPath();g.moveTo(p[0]-(q[0]-p[0])*.4,p[1]-(q[1]-p[1])*.4+w1*.003);g.lineTo(q[0],q[1]+w1*.003);g.stroke()}}g.globalAlpha=a},
  draw(g,s,pc){if(s.boat===2){this.yard(g,s,pc);return}
    const K=Sea.K(s),w1=K.len*SHIP_BIG*pc,flip=(s.face>0)!==!!K.right,st=Env.weatherAt(Eco.idx(s)).shelter?2.6:1,x=s.sx,y=s.sy,A=SEA_ART[K.art],m=s.st==='moored'?.6:1,wind=K.cloth?1:.6;
    const bob=(Math.sin(vt*1.35+s.ph)*.028+Math.sin(vt*.8+s.ph*2)*.018)*pc*st*m*(A.wl?1:.55),roll=(Math.sin(vt*1.05+s.ph*1.7)*.014+(s.v||0)*.006*(flip?1:-1))*st*m*wind+(s.shake?Math.sin(vt*34)*s.shake*.03:0);
    const O={flip,wave:Math.max(.4,pc*.03*Math.min(2,st)),ph:s.ph,v:s.v||0},base=(id,a,o)=>{g.globalAlpha=a;const h=this.pic(g,id,w1,Object.assign({},O,o||{}));g.globalAlpha=1;return h};let top=w1*.8;
    g.setTransform(1,0,0,1,0,0);g.save();
    if(Sea.sel===s.id&&s.st!=='sink'){g.strokeStyle=Folk.tribes.get(s.tribe)?.color||'#e6bb62';g.lineWidth=Math.max(1.5,pc*.05);g.beginPath();g.ellipse(x,y,w1*.6,w1*.2,0,0,6.283);g.stroke()}
    if(s.st==='kraken')this.prey(g,s,pc,w1,x,y,base,bob,roll);
    else if(s.st==='sink'){const T=s.sinkT,id=K.art+'_sink',u=sm(cl((T-4)/8.5)),down=u*w1*.55;
      if(this.has(id)){const f=sm(cl(T/1.6));g.translate(x,y+bob+down);if(f<1){g.save();g.rotate((flip?-1:1)*.1*f);base(s.fire>.2&&this.has(K.art+'_burn')?K.art+'_burn':K.art,1-f*f);g.restore()}base(id,f*(1-sm(cl((T-10.5)/2.2))),{sink:down+.01,lip:w1*.16})}
      else{g.translate(x,y+down*.7);base(K.art,1-sm(cl((T-9.5)/2.6)),{sink:down*.7+.01,lip:w1*.05,rot:(flip?1:-1)*.42*sm(cl(T/5))})}}
    else{g.translate(x,y+bob);g.rotate(roll);const b=this.has(K.art+'_burn')?sm(cl((s.fire-.12)/.35)):0;if(b<1)top=base(K.art,1);if(b>0)base(K.art+'_burn',b);this.crew(g,s,pc,w1,flip);if(s.fire>.1&&b<.6)this.flames(g,s,w1,pc)}
    g.restore();g.setTransform(1,0,0,1,0,0);
    /* the nets are out */
    if(s.st==='work'&&pc>9)this.net(g,s,pc,w1,x,y);
    if(s.st==='board'&&pc>9){/* a rope to the pier */}
    if(s.fire>.1&&typeof FX!=='undefined'&&Math.random()<.12&&FX.near(s.x,s.y))FX.puff(s.x+(Math.random()-.5)*K.len*.4,s.y,1.2,{tone:'soot',vh:.8,r:.28,grow:3,life:3,a:.4*Math.min(1,s.fire*2),wind:1});
    this.drawn.push([s,(x-w1*.5)/dpr,(y-Math.min(top,w1*1.05)*.92)/dpr,(x+w1*.5)/dpr,(y+w1*.08)/dpr])},
  /* small boats: the people in them can be seen */
  CREW:{sh_dug:[[.3,.6],[.62,.58]],sh_cat:[[.47,.7],[.62,.67],[.33,.72]],sh_harv:[[.3,.68],[.82,.6],[.68,.66]],sh_skiff:[[.62,.68],[.3,.72]],sh_exped:[[.24,.66],[.42,.68],[.6,.66],[.8,.6]],sh_cog:[[.42,.76],[.6,.75]],sh_barge:[[.34,.74],[.8,.66],[.24,.72]],sh_vessel:[[.3,.8],[.5,.8],[.64,.78]]},
  crew(g,s,pc,w1,flip){const C=this.CREW[Sea.K(s).art];if(!C||pc<13||!s.crew||!s.crew.length)return;const A=SEA_ART[Sea.K(s).art],D=CIV_SPRITES[Sea.K(s).art],w=w1*A.u,h=w*D.h/D.w;let n=0;
    for(const id of s.crew.concat(s.pass)){const p=Folk.byId.get(id);if(!p||!p.aboard||n>=C.length)continue;const c=C[n++],M=PeopleArt.spr[p.spr];if(!M)continue;const H=HUMAN.h*PeopleArt.scale(p)*pc*ANIMAL_SCALE*.86;let l=M.length-1;while(l>0&&M[l].height<H)l--;const im=M[l],ih=H,iw=ih*im.width/im.height,x=(c[0]-A.c[0])*w*(flip?-1:1),y=(c[1]-A.c[1])*h+(s.st==='work'?Math.sin(vt*2.6+n)*pc*.02:0);
      g.save();g.translate(x,y+ih*.34);if((s.st==='work'?n%2:flip)?1:0)g.scale(-1,1);g.beginPath();g.rect(-iw,-ih,iw*2,ih*.66);g.clip();g.drawImage(im,-iw/2,-ih,iw,ih);g.restore()}},
  flames(g,s,w1,pc){const n=3+Math.round(s.fire*5);g.save();g.globalCompositeOperation='lighter';for(let k=0;k<n;k++){const u=(vt*1.1+k*.37)%1,x=(k/(n-1)-.5)*w1*.6+Math.sin(vt*3+k)*pc*.05,y=-w1*(.08+.06*(k%2))-u*pc*.5,R=pc*(.38-u*.2)*(.6+s.fire);g.globalAlpha=.75*(1-u);g.drawImage(Light.glowSprite(k%2?'#ff8a30':'#ffc04a'),x-R,y-R*1.4,R*2,R*2.4)}g.restore()},
  net(g,s,pc,w1,x,y){const t=vt*.7+s.ph,d=s.face>0?-1:1,cx=x+d*w1*.62,cy=y+w1*.12,rx=w1*.3,ry=w1*.12;g.strokeStyle='rgba(240,232,205,.5)';g.lineWidth=Math.max(.7,pc*.018);g.beginPath();g.moveTo(x+d*w1*.3,y-w1*.06);g.quadraticCurveTo(x+d*w1*.42,y+w1*.04,cx-d*rx*.95,cy);g.stroke();g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,6.283);g.fillStyle='rgba(20,60,80,.12)';g.fill();g.stroke();if(pc>26){g.save();g.clip();g.strokeStyle='rgba(240,232,205,.2)';g.lineWidth=Math.max(.6,pc*.01);g.beginPath();for(let k=-7;k<=7;k++){const X=cx+k*rx*.2,w=Math.sin(vt*1.3+k)*pc*.02;g.moveTo(X-rx*.5,cy-ry+w);g.lineTo(X+rx*.5,cy+ry+w);g.moveTo(X+rx*.5,cy-ry+w);g.lineTo(X-rx*.5,cy+ry+w)}g.stroke();g.restore()}
    for(let k=0;k<12;k++){const a=k/12*6.283,X=cx+Math.cos(a)*rx,Y=cy+Math.sin(a)*ry+Math.sin(t*2+k)*pc*.015,r=Math.max(1,pc*.035);g.fillStyle=k%3?'#d8b27a':'#c0563c';g.beginPath();g.arc(X,Y,r,0,6.283);g.fill()}
    /* gulls over the catch */
    const day=hourAt()>6&&hourAt()<20;if(day)for(let k=0;k<4;k++){const a=t*(.8+k*.13)+k*1.7,X=cx+Math.cos(a)*w1*(.4+k*.08),Y=cy-w1*(.55+.1*k)+Math.sin(a)*w1*.16,f=Math.sin(vt*(7+k)+k)*.5,S=pc*.13;g.strokeStyle='#f4f4f0';g.lineWidth=Math.max(1,pc*.035);g.beginPath();g.moveTo(X-S,Y-f*S);g.quadraticCurveTo(X-S*.4,Y-S*.25,X,Y);g.quadraticCurveTo(X+S*.4,Y-S*.25,X+S,Y-f*S);g.stroke()}},
  /* a ship in the arms of the kraken */
  prey(g,s,pc,w1,x,y,base,bob,roll){const K=Sea.K(s),k=s.kr,at=K.art+'_att',dr=K.art+'_drag',own=this.has(at),big=w1*(own?1:1.02),ph=s.ph,W0=pc*.13;
    if(k.st==='lurk'){const f=k.t/Sea.KT.lurk;g.translate(x,y+bob+Math.sin(vt*5)*pc*.02*f);g.rotate(roll*(1+f*2.5));base(K.art,1);this.crew(g,s,pc,w1,(s.face>0)!==!!K.right);return}
    if(k.st==='attack'){const f=sm(cl(k.t/1.5)),jolt=Math.sin(vt*7)*.022*Math.min(1,k.t/2)+roll;
      if(own){g.translate(x,y+bob);g.rotate(jolt);if(f<1)base(K.art,1-f*f);base(at,f,{wob:W0*.3})}
      else{g.save();g.translate(x,y+bob+w1*.03*f);g.rotate(jolt*2.2);base(K.art,1);g.restore();g.translate(x,y+w1*.1);g.translate(0,(1-f)*w1*.3);const L=Math.max(1,3.6/K.len);g.scale(L*.86,L*.86);base('kr_att'+k.n,f,{flip:0,wob:W0})}return}
    const T=k.t,f=sm(cl(T/1.4)),u=sm(cl((T-2.2)/(Sea.KT.drag-2))),down=u*w1*.62,fade=1-sm(cl((T-Sea.KT.drag+1.2)/2));
    if(own){g.translate(x,y+bob+down);if(f<1)base(at,1-f*f,{wob:W0*.3});base(dr,f*fade,{sink:down+.01,lip:w1*.18})}
    else{g.save();g.translate(x,y+down*.8);base(K.art,fade*(1-u*.4),{sink:down*.8+.01,lip:w1*.04,rot:.5*sm(cl(T/4))});g.restore();const L=Math.max(1,3.6/K.len);g.translate(x,y+w1*.1);g.scale(L*.86,L*.86);if(f<1)base('kr_att'+k.n,1-f*f,{flip:0,wob:W0});g.translate(0,down);base('kr_drag'+k.n,f*fade,{flip:0,sink:down+.01,lip:w1*.2})}},
  /* a ship on the slip: the keel and ribs first, the masts last */
  yard(g,q,pc){const y=q.t.yard;if(!y)return;const K=SHIPS[y.k],A=SEA_ART[K.art],D=CIV_SPRITES[K.art],w1=K.len*SHIP_BIG*pc,w=w1*A.u,h=w*D.h/D.w,im=this.mip(K.art,h);if(!im)return;const p=cl(y.work/K.work),x=q.sx-w*A.c[0],Y=q.sy-h*A.c[1],c=h*(.1+.9*p);g.setTransform(1,0,0,1,0,0);
    g.globalAlpha=.13;g.drawImage(BuildArt.filtered(im,'grayscale(1) brightness(1.4)'),x,Y,w,h);g.globalAlpha=1;
    if(p>.02){const sy=im.height*(1-c/h);g.save();g.beginPath();g.rect(x,Y,w,q.sy-Y+h*.04);g.clip();g.drawImage(p<.8?BuildArt.filtered(im,'sepia(.35) saturate(.75) brightness(1.12)'):im,0,sy,im.width,im.height*c/h,x,Y+h-c,w,c);g.restore();
      /* staging round the hull */
      if(p<.93){g.strokeStyle='#6a4a2c';g.lineWidth=Math.max(1,pc*.045);for(const u of[.12,.36,.62,.88]){const X=x+w*u,b=q.sy+pc*.1;g.beginPath();g.moveTo(X,b);g.lineTo(X,b-Math.min(h*.6,pc*(.6+p*1.1)));g.stroke()}g.beginPath();const yy=q.sy-Math.min(h*.45,pc*(.3+p*.9));g.moveTo(x+w*.08,yy);g.lineTo(x+w*.92,yy);g.stroke()}}},
  /* what flies between ships */
  air(pc){if(!Sea.shots.length)return;const g=ctx;g.setTransform(1,0,0,1,0,0);for(const q of Sea.shots){const u=cl(q.t/q.T),d=Math.hypot(q.x1-q.x0,q.y1-q.y0),H=.9+(q.k==='bolt'?.12:.32)*d,x=q.x0+(q.x1-q.x0)*u,y=q.y0+(q.y1-q.y0)*u,h=(q.hi?3.1:.9)*(1-u)+4*(H-.9)*u*(1-u)+.4*u,X=Iso.sx(x,y),Y=Iso.sy(x,y)-h*pc;
      if(q.k==='bolt'){const v=u+.04,x2=q.x0+(q.x1-q.x0)*v,y2=q.y0+(q.y1-q.y0)*v,h2=.9*(1-v)+4*(H-.9)*v*(1-v)+.4*v;g.strokeStyle='#4a3420';g.lineWidth=Math.max(1.2,pc*.05);g.beginPath();g.moveTo(X,Y);g.lineTo(Iso.sx(x2,y2),Iso.sy(x2,y2)-h2*pc);g.stroke()}
      else if(q.k==='stone'){EA.stone(g,X,Y,Math.max(1.5,pc*.1),3,q.t*7)}
      else{const R=pc*.5;g.save();g.globalCompositeOperation='lighter';g.drawImage(Light.glowSprite('#ff8a30'),X-R,Y-R,R*2,R*2);g.restore();g.fillStyle='#ffd070';g.beginPath();g.arc(X,Y,Math.max(1.5,pc*.07),0,6.283);g.fill();if(speed>0&&Math.random()<.6)FX.hot(x,y,h,{vh:.3,r:.05,life:.6,g:.5,flick:Math.random()*6});if(speed>0&&Math.random()<.35)FX.puff(x,y,h,{tone:'soot',r:.1,grow:1.4,life:1.2,a:.4,vh:.3,wind:1})}}},
  /* lanterns at night, and fires */
  glow(pc){if(!Sea.ships.length)return;const g=ctx,night=Light.dark>.12;g.setTransform(1,0,0,1,0,0);for(const s of Sea.ships){if(s.dead||!this.see(s,pc)||s.sx==null)continue;const K=Sea.K(s),A=SEA_ART[K.art],D=CIV_SPRITES[K.art],w1=K.len*SHIP_BIG*pc,w=w1*A.u,h=w*D.h/D.w,flip=(s.face>0)!==!!K.right;
      if(s.fire>.1&&s.st!=='sink'){const R=w1*(.7+.05*Math.sin(vt*13)+.04*Math.sin(vt*23));g.globalAlpha=Math.min(1,s.fire*1.6);g.drawImage(Light.glowSprite('#ff8230'),s.sx-R,s.sy-w1*.35-R,R*2,R*2);g.globalAlpha=1}
      if(!night||s.st==='sink'||s.st==='kraken'&&s.kr.st!=='lurk')continue;if(s.st==='moored'&&!K.big)continue;for(const l of A.lamp||[[.5,.62,.6]]){const x=s.sx+(l[0]-A.c[0])*w*(flip?-1:1),y=s.sy+(l[1]-A.c[1])*h,R=pc*.62*Math.sqrt(l[2])*(1+.05*Math.sin(vt*7+s.id));g.drawImage(Light.glowSprite('#ffc870'),x-R,y-R,R*2,R*2);g.globalAlpha=.28;g.drawImage(Light.glowSprite('#ffc870'),x-R*.6,s.sy-R*.1,R*1.2,R*1.5);g.globalAlpha=1}}
    for(const q of Sea.shots)if(q.k==='fire'){const u=cl(q.t/q.T),x=Iso.sx(q.x0+(q.x1-q.x0)*u,q.y0+(q.y1-q.y0)*u),y=Iso.sy(q.x0+(q.x1-q.x0)*u,q.y0+(q.y1-q.y0)*u)-pc*1.2,R=pc*1.1;g.drawImage(Light.glowSprite('#ff8a30'),x-R,y-R,R*2,R*2)}},
  /* the little map: ships as small sails in their people's colour, the kraken as a dark ring */
  map(g,u,v){for(const s of Sea.ships){if(s.dead||s.st==='moored')continue;const t=Folk.tribes.get(s.tribe),x=u(s.x,s.y),y=v(s.x,s.y);if(s.st==='kraken'){g.strokeStyle='#ff5a48';g.lineWidth=2;g.beginPath();g.arc(x,y,5+Math.sin(performance.now()/160)*2,0,6.283);g.stroke()}g.fillStyle=t?t.color:'#ddd';g.strokeStyle='#f6eed8';g.lineWidth=1;g.beginPath();g.moveTo(x-3.4,y+2.4);g.lineTo(x+3.4,y+2.4);g.lineTo(x+.4,y-4);g.closePath();g.fill();g.stroke()}},
  pick(x,y){let b=null;for(const d of this.drawn){const[a,x0,y0,x1,y1]=d;const p=Math.max(0,14-(x1-x0))/2;if(x>=x0-p&&x<=x1+p&&y>=y0-p&&y<=y1+p&&(!b||a.dk>b.dk))b=a}return b},
};

;
