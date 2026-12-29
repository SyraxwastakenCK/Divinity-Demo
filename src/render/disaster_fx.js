/* ---- src/render/disaster_fx.js ---- */
'use strict';
/* ===== Phase 4.2: what the disasters look like (the simulation is src/sim/disaster.js) =====
   On the ground (painted into the ground picture, refreshed when Disaster.ver changes): burnt and scorched land,
   the crater, the crack of a rupture, cooling lava, silt after a flood, flood water, and the zones (parched earth
   under a drought, snow under a deep cold, grey ash, wet dark ground under a storm).
   Over the world (screen space, every frame): flames on burning ground and burning buildings, smoke and embers,
   lightning bolts, rain, snow and ash falling inside a zone, the darkness under storm clouds, the shaking of a quake.
   Glow layer: the light of fires and fresh lava. Everything is drawn only where the camera looks. */
const DisasterFX={
  sx:0,sy:0,
  ground(){const D=Disaster;if(!D.scar.size&&!D.flood.size&&!D.zones.length)return;const K=W.K,N=W.N,V=Iso.view(2);wt();
    for(const z of D.zones){const col=z.kind==='drought'?'rgba(196,158,86,':z.kind==='cold'?'rgba(238,245,255,':z.kind==='ash'?'rgba(96,94,92,':'rgba(24,34,46,',a=z.kind==='cold'?.55:z.kind==='drought'?.12+.06*z.i:z.kind==='ash'?.32:.14;
      const g=ctx.createRadialGradient(z.x*K,z.y*K,0,z.x*K,z.y*K,z.r*K);g.addColorStop(0,col+a+')');g.addColorStop(.75,col+(a*.85)+')');g.addColorStop(1,col+'0)');ctx.fillStyle=g;ctx.fillRect((z.x-z.r)*K,(z.y-z.r)*K,z.r*2*K,z.r*2*K)}
    this.scars();if(this.sc){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';this.sc.draw(ctx,K,Ground.pass&&Ground.R||Iso.view(1))}
    if(typeof EA!=='undefined'){EA.crackGround(V);return}   /* torn edges and depth: effects_art.js */
    for(const[i,s]of D.scar){if(s.k!=='crack')continue;const x=i%N,y=i/N|0;if(x<V.x0||x>V.x1||y<V.y0||y>V.y1)continue;ctx.fillStyle='rgba(22,16,12,.9)';ctx.fillRect(x*K+K*.3,y*K,K*.4,K);ctx.fillRect(x*K,y*K+K*.3,K,K*.4)}},
  /* burnt land, craters, cold lava, silt and flood water: two dots of colour per cell, laid over the land as one picture,
     so the marks flow into each other (they used to be overlapping discs, and a burnt plain looked like a fishing net) */
  scars(){const D=Disaster,N=W.N,M=N*2,key=D.ver+':'+D.scar.size+':'+D.flood.size+':'+Math.floor(W.time/(DAY*.25));if(this.scK===key&&this.scN===N)return;this.scK=key;if(!this.scC||this.scN!==N){if(this.scC)this.scC.shut();this.scC=new Sparse(N,2)}this.scN=N;if(!D.scar.size&&!D.flood.size){this.scC.shut();this.sc=null;return}
    /* the marks of one square after the other: only one of them is in hand at a time */const Q=new Map(),I=this.scI||(this.scI=new ImageData(256,256)),P=I.data,C=this.scC,n0=C.n;const now=W.time;
    const put=(i,r,gr,b,a)=>{const k=((i/N|0)>>7)*n0+(i%N>>7);let L=Q.get(k);if(!L)Q.set(k,L=[]);L.push(i,r,gr,b,a)},dot=(i,r,gr,b,a)=>{const x=(i%N)*2,y=(i/N|0)*2;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const o=(((y&255)+dy)*256+(x&255)+dx)*4,n=(((x+dx)*73856093^(y+dy)*19349663)>>>0)%100/100;P[o]=r;P[o+1]=gr;P[o+2]=b;P[o+3]=Math.min(255,a*(.72+.42*n)*255)}};
    for(const[i,s]of D.scar){const age=Math.min(1,(now-s.t)/(YEAR*2));if(s.k==='crack')continue;
      if(s.k==='crater')put(i,52,40,32,.72);else if(s.k==='lava')now-s.t<DAY*2?put(i,70,28,16,.85):put(i,40,32,30,.8);else if(s.k==='silt')put(i,128,104,70,.34*(1-age));else put(i,30,23,19,.66*Math.pow(1-age,1.3))}
    for(const i of D.flood.keys())put(i,58,112,146,.62);
    for(const k of[...C.S.keys()])if(!Q.has(k))C.drop(k);for(const[k,L]of Q){P.fill(0);for(let j=0;j<L.length;j+=5)dot(L[j],L[j+1],L[j+2],L[j+3],L[j+4]);C.put(I,k%n0*256,(k/n0|0)*256)}this.sc=C},
  /* what the ground picture shows of all this, as far as it lies in it: burnt cells, floods, cracks and the ground under a drought, snow
     or ash. A fire at the other end of the world does not repaint the ground here */
  key(){if(typeof Disaster==='undefined')return 0;const D=Disaster,R=Ground.R,N=W.N;if(!R)return D.ver;const at=D.ver+':'+(R.x0|0)+','+(R.y0|0)+','+(R.x1|0)+','+(R.y1|0);if(this.kAt===at)return this.kV;
    let k=0;const cell=(i,q)=>{const x=i%N,y=i/N|0;if(Ground.close(x,y,3))k=(k+(i*2654435761^q*40503))|0};
    for(const[i,s]of D.scar)cell(i,s.k.length*7+s.k.charCodeAt(1));for(const i of D.flood.keys())cell(i,1);
    for(const z of D.zones)if(Ground.close(z.x,z.y,z.r+3))k=(k*31+z.id*17+z.kind.length)|0;this.kAt=at;return this.kV=k},
  /* ---- over the world ---- */
  /* a picture standing on the ground at (X,Y): h its height on screen; mirrored by flip */
  spr(id,X,Y,h,flip,alpha){const M=BuildArt.img&&BuildArt.img[id],D=CIV_SPRITES[id];if(!M||!D||h<3)return;let l=M.length-1;while(l>0&&M[l].height<h)l--;const im=M[l],w=h*D.w/D.h;
    if(alpha!=null)ctx.globalAlpha=alpha;if(flip){ctx.setTransform(-1,0,0,1,2*X,0);ctx.drawImage(im,X-w*D.ax,Y-h*D.ay,w,h);ctx.setTransform(1,0,0,1,0,0)}else ctx.drawImage(im,X-w*D.ax,Y-h*D.ay,w,h);if(alpha!=null)ctx.globalAlpha=1},
  draw(pc){const D=Disaster;ctx.setTransform(1,0,0,1,0,0);this.quake();
    /* burning ground: the forest-fire pictures, from a first flame to a full blaze by the heat; dying down to a small flame;
       two neighbouring stages flicker into each other, each cell mirrored by its place so a fire front does not repeat */
    const real=typeof Flame!=='undefined'&&Flame.on(),near=pc>=NEAR_PC;   /* flame_art.js burns them among the other things of the scene; far off, one flame a place here */
    if(D.burn.size&&pc>2.5&&!(real&&near)){if(real)Flame.l=Flame.lean();const N=W.N,V=Iso.view(2),L=[];for(const[i,c]of D.burn){const x=i%N+.5,y=(i/N|0)+.5;if(x<V.x0||x>V.x1||y<V.y0||y>V.y1)continue;L.push([x,y,c,i])}
      L.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);if(L.length>900)L.length=900;const cw=ISO_C*pc;
      for(const[x,y,c,i]of L){const X=Iso.sx(x,y),Y=Iso.sy(x,y)+cw*.18;if(X<-cw*2||X>cv.width+cw*2||Y<-cw||Y>cv.height+cw*3)continue;
        const st=c.f<.25?0:Math.min(3,Math.floor(c.h*4)),ph=vt*2.2+i*1.37,fl=(ph%1)<.5,k=st>0&&fl&&Math.sin(ph*3.1)>.6?st-1:st,tr=W.veg&&W.veg.cell[i]&&W.veg.cell[i].length,h=cw*(1.05+.35*c.h)*(tr&&st>1?2.1:tr?1.5:1)*(1+.05*Math.sin(ph*5));if(real){Flame.put(ctx,tr?'tall':'wide',X,Y,h*1.25,i,.95);continue}   /* a burning tree burns tall */
        this.spr('fx_fire_f'+k,X+((i*37)%7-3)*cw*.04,Y,h,(i*7)&1)}}
    /* burning buildings: the house-fire pictures by how far it has burned; when it falls in, the last ones */
    for(const b of Settle.list){if(!(b.blaze>0)&&!(b.burnt&&b.ruinAt&&W.time-b.ruinAt<DAY*2.5)||real&&near)continue;if(!Iso.on(b.x,b.y,pc*4))continue;
      const d=Settle.def(b),fw=(d&&d.foot?Settle.wide(b):1.5),X=Iso.sx(b.x,b.y),Y=Iso.sy(b.x,b.y)+pc*.1,h=pc*ISO_C*fw*1.15,ph=vt*2+b.id;
      if(b.blaze>0){const st=(b.dmg||0)>.75?4+((ph%1)<.5?1:0):Math.min(3,Math.floor(b.blaze*3.6))+((ph%1)<.35&&b.blaze>.3?-1:0);this.spr('fx_fire_h'+Math.max(0,st),X,Y,h*(.7+.5*b.blaze),b.id&1)}
      else{const e=(W.time-b.ruinAt)/DAY,k=e<.25?1:e<.8?2:3;this.spr('fx_fire_a'+k,X,Y,h*(k===3?.75:.95),b.id&1,k===3?Math.min(1,(2.5-e)/.8):1)}}   /* burned down: embers, then a smoking heap */
    for(const z of D.zones)if(z.kind!=='drought'&&z.kind!=='heat'&&z.kind!=='wither')this.weather(z,pc);
    this.bolts(pc)},
  weather(z,pc){const X=Iso.sx(z.x,z.y),Y=Iso.sy(z.x,z.y),Rx=z.r*Math.SQRT2*ISO_C*pc,Ry=Rx/2;if(X+Rx<0||X-Rx>cv.width||Y+Ry<-200||Y-Ry>cv.height+200)return;
    ctx.save();ctx.beginPath();ctx.ellipse(X,Y,Rx,Ry*1.6,0,0,6.283);ctx.clip();
    if(z.kind==='storm'){/* the gloom under the storm clouds: deepest in the middle, gone at the edge (it used to be one flat grey dome) */ctx.save();ctx.translate(X,Y-Ry*.35);ctx.scale(1,Ry*1.25/Rx);const q=ctx.createRadialGradient(0,0,0,0,0,Rx),al=.26+.07*z.i;q.addColorStop(0,'rgba(10,16,28,'+al+')');q.addColorStop(.55,'rgba(10,16,28,'+al*.7+')');q.addColorStop(1,'rgba(10,16,28,0)');ctx.fillStyle=q;ctx.fillRect(-Rx,-Rx,Rx*2,Rx*2);ctx.restore()}
    if(z.kind==='ash'){/* a pall of ash, thickest in the middle, gone at the edge */ctx.save();ctx.translate(X,Y);ctx.scale(1,Ry*1.5/Rx);const q=ctx.createRadialGradient(0,0,0,0,0,Rx);q.addColorStop(0,'rgba(56,52,50,.4)');q.addColorStop(.6,'rgba(58,54,51,.26)');q.addColorStop(1,'rgba(60,56,52,0)');ctx.fillStyle=q;ctx.fillRect(-Rx,-Rx,Rx*2,Rx*2);ctx.restore();for(let k=0;k<9;k++){const a=k*.7+vt*.03,r=Rx*(.26+.05*(k%3)),x=X+Math.cos(a)*Rx*.5+Math.sin(vt*.1+k)*20,y=Y+Math.sin(a)*Ry*.6;ctx.globalAlpha=.3;ctx.drawImage(FX.cloud('ash',k),x-r,y-r*.45,r*2,r*.9)}ctx.globalAlpha=1}
    const n=Math.min(z.kind==='storm'?420:260,Math.round(Rx*Ry/900*(z.kind==='storm'?1.2:.8))),W2=Rx*2,H2=Ry*3.2,x0=X-Rx,y0=Y-Ry*1.6;
    ctx.strokeStyle=z.kind==='storm'?'rgba(200,220,245,.75)':'rgba(255,255,255,.85)';ctx.fillStyle=z.kind==='ash'?'rgba(70,66,62,.8)':'rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,dpr);
    if(z.kind==='storm')ctx.beginPath();
    for(let k=0;k<n;k++){const r1=((k*92821)%1000)/1000,r2=((k*68917)%1000)/1000,sp=z.kind==='storm'?1.6:z.kind==='cold'?.25:.12;
      const px=x0+((r1*W2+vt*(z.kind==='storm'?-60:-12)*dpr)%W2+W2)%W2,py=y0+((r2*H2+vt*sp*H2*.5)%H2+H2)%H2;
      if(z.kind==='storm'){ctx.moveTo(px,py);ctx.lineTo(px-4*dpr,py+14*dpr)}else{const q=((k*37199)%1000)/1000,cold=z.kind==='cold',s=(cold?2.2+3.6*q*q:2.4+4*q)*dpr,wx=px+Math.sin(vt*(.7+q)+k)*7*dpr;ctx.globalAlpha=cold?.95:.7;ctx.drawImage(cold?FX.spark('#f4f8ff'):FX.cloud('ash',k),wx-s,py-s,s*2,s*2);ctx.globalAlpha=1}}
    if(z.kind==='storm')ctx.stroke();ctx.restore()},
  /* a lightning strike: the five pictures of it in 0.6 s (the bolt, it touches, the blast, the ring, the last sparks),
     standing on the struck place, with a flash of the sky and a glow at the foot */
  bolts(pc){const B=Disaster.bolts;if(!B||!B.length)return;const T=.6;for(const b of B.slice()){const e=vt-b.t;if(e>T||e<0){B.splice(B.indexOf(b),1);continue}if(!Iso.on(b.x,b.y,cv.height))continue;
      const X=Iso.sx(b.x,b.y),Y=Iso.sy(b.x,b.y),k=Math.min(4,Math.floor(e/T*5)),h=Math.min(cv.height*.85,Math.max(pc*9,cv.height*.32));
      if(e<.14){ctx.fillStyle='rgba(235,240,255,'+(.3*(1-e/.14))+')';ctx.fillRect(0,0,cv.width,cv.height)}
      ctx.globalCompositeOperation='lighter';const G=Light.glowSprite('#cfe0ff'),R=pc*(2.5-k*.35);ctx.globalAlpha=.7*(1-e/T);ctx.drawImage(G,X-R,Y-R*.6,R*2,R*1.2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      this.spr('fx_bolt_'+k,X,Y,h,(b.x*13|0)&1,k===4?1-(e/T-.8)/.2:1)}},
  /* the ground shakes: the camera trembles while a quake lasts */
  quake(){const D=Disaster;if(!(D.shake>0)){if(this.sx||this.sy){cam.x-=this.sx;cam.y-=this.sy;cam.tx-=this.sx;cam.ty-=this.sy;this.sx=this.sy=0}return}
    const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-(this.qt||now-16))/1000));this.qt=now;D.shake=Math.max(0,D.shake-dt*1.2);const a=D.shake*1.2,nx=(Math.random()-.5)*a,ny=(Math.random()-.5)*a;cam.x+=nx-this.sx;cam.y+=ny-this.sy;cam.tx+=nx-this.sx;cam.ty+=ny-this.sy;this.sx=nx;this.sy=ny},
  /* ---- glow layer ---- */
  hot(){const D=Disaster;return D.burn.size>0||!!(D.bolts&&D.bolts.length)||Settle.list.some(b=>b.blaze>0)},
  glow(pc){const D=Disaster;if(!this.hot())return;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';const N=W.N,V=Iso.view(3),G=Light.glowSprite('#ff9040');let n=0;
    for(const[i,c]of D.burn){const x=i%N+.5,y=(i/N|0)+.5;if(x<V.x0||x>V.x1||y<V.y0||y>V.y1)continue;if(++n>500)break;const X=Iso.sx(x,y),Y=Iso.sy(x,y)-pc*.3,R=pc*(1.1+.5*c.h)*(1+.08*Math.sin(vt*9+i));ctx.globalAlpha=.35*c.h;ctx.drawImage(G,X-R,Y-R*.7,R*2,R*1.4)}
    for(const b of Settle.list)if(b.blaze>0&&Iso.on(b.x,b.y,pc*3)){const X=Iso.sx(b.x,b.y),Y=Iso.sy(b.x,b.y)-pc,R=pc*2.4*(.6+b.blaze);ctx.globalAlpha=.4*b.blaze;ctx.drawImage(G,X-R,Y-R*.7,R*2,R*1.4)}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
};

;
