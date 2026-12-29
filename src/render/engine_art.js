/* ---- src/render/engine_art.js ---- */
'use strict';
/* ===== The great siege engines, drawn from the pictures (tools/fortart/engines.py, content/great_walls.js ENGINE_ART) =====
   Each engine was taken apart: what stands still, and what moves. The arm of the catapult and of the trebuchet turns on its axle (seen
   in the slant of the picture), the box of stones hangs from it and falls, the sling swings over, the ram runs on its chains, the bridge
   of the tower comes down on its two chains, the wheels turn as far as it has gone, the string of the ballista springs and is wound back.
   An engine that looks away from us shows its back: the tower its hides and its ladder, the ram the butt of its log.
   The models drawn by code in siege_art.js are still there, and are used until a picture is loaded (and for the ladders). */
const EngineArt={
  /* pixels of the picture to a tile: how large each stands in the world */
  S:{trebuchet:170,catapult:262,ram:215,tower:126,ballista:300},
  F:{},BL:[],
  need(k){return ENGINE_ART[k]?Sheets.need('siege_'+k):null},
  /* 1 = drawn from the picture */
  has(k){return!!(ENGINE_ART[k]&&this.need(k))},
  mix(a,b,t){return a+(b-a)*t},
  part(g,L,A,n,dx,dy){const r=A.p[n];if(!r)return;const d=this.d,im=L[this.l];g.drawImage(im,r[0]/d,r[1]/d,r[2]/d,r[3]/d,r[4]+(dx||0),r[5]+(dy||0),r[2],r[3])},
  /* a part laid flat, turned so that its axis runs from P along E */
  arm(g,L,A,n,P,E,l){const r=A.p[n],d=this.d,m=Math.hypot(E[0],E[1])||1,c=E[0]/m,s=E[1]/m,k=m/l;g.save();g.transform(c*k,s*k,-s,c,P[0],P[1]);g.drawImage(L[this.l],r[0]/d,r[1]/d,r[2]/d,r[3]/d,-r[4],-r[5],r[2],r[3]);g.restore()},
  rope(g,a,b,w){g.lineCap='round';g.strokeStyle='#2a1c0e';g.lineWidth=w||5;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle='#b8976a';g.lineWidth=(w||5)*.55;g.stroke()},
  chain(g,a,b){g.lineCap='butt';g.strokeStyle='#17181b';g.lineWidth=6;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.strokeStyle='#8c9199';g.lineWidth=3;g.setLineDash([5,3]);g.stroke();g.setLineDash([])},
  wheels(g,L,A,roll,dir){if(!roll||!A.wh)return;const d=this.d;A.wh.forEach((w,i)=>{const r=A.p['w'+i],R=w[2],n=r[2]/2/1.15*1.15,k=R/n;g.save();g.transform(.727,.308*w[3],0,1,w[0],w[1]);g.rotate(roll*dir*.2/(R/A._s));g.drawImage(L[this.l],r[0]/d,r[1]/d,r[2]/d,r[3]/d,-R,-R,R*2,R*2);g.restore()})},
  flag(L,A,col){const k=col||'#6d7fa8';if(this.F[k])return this.F[k];const F0=L[0]||L[1],q=L[0]?1:2,r=A.p.flag,c=el('canvas');c.width=r[2];c.height=r[3];const g=c.getContext('2d');g.drawImage(F0,r[0]/q,r[1]/q,r[2]/q,r[3]/q,0,0,r[2],r[3]);g.globalCompositeOperation='multiply';g.fillStyle=k;g.fillRect(0,0,r[2],r[3]);g.globalCompositeOperation='destination-in';g.drawImage(F0,r[0]/q,r[1]/q,r[2]/q,r[3]/q,0,0,r[2],r[3]);return q>1?c:this.F[k]=c},
  /* draw it: q what moves (SiegeArt.pose), part how much of it is built */
  put(g,e,q,X,Y,pc,part){const A=ENGINE_ART[e.k],s=this.need(e.k);if(!s)return false;const L=s.L,S=A._s=this.S[e.k],k=pc/S*(e.k==='tower'&&e.low||1),a=e.a||0,dx=Math.cos(a)-Math.sin(a),dy=Math.cos(a)+Math.sin(a),axis=e.k==='ram'||e.k==='tower',back=axis&&dy<-.05,fl=axis?(back?dx<0:dx>0):dx*A.face<-.01;
    this.l=Sheets.lvl(s,k);if(LEAN){if(!(s.top<=this.l))s.top=this.l;if(!L[this.l]){Sheets.soon(s);this.l=1}}this.d=1<<this.l;const E=SIEGE_ENGINES[e.k],u=W.time-(e.shot||-99),O=A.o,full=part>.72;g.save();g.transform(fl?-k:k,0,0,k,X,Y);g.translate(-O[0],-O[1]);g.imageSmoothingQuality='high';
    if(part<1&&!full){const h=A.h*(.12+.95*part/.72);g.beginPath();const y0=A.h-h;g.moveTo(-20,A.h+20);let j=0;for(let x=-20;x<A.w+20;x+=26,j++){const y=y0+((j*37)%5-2)*7;g.lineTo(x,y);g.lineTo(x+26,y+((j*13)%3-1)*6)}g.lineTo(A.w+20,A.h+20);g.closePath();g.clip()}
    if(e.k==='ram'){const m=q.log*S*(back?1:-1);this.part(g,L,A,'body');if(full)this.part(g,L,A,back?'logb':'log',A.ax[0]*m,A.ax[1]*m);this.wheels(g,L,A,q.roll,back?-1:1);this.part(g,L,A,'front');this.wheels(g,L,A,q.roll,back?-1:1)}
    else if(e.k==='tower'){const f=q.bridge*1.571,len=154,v=[A.out[0]*Math.sin(f)*(back?-1:1),A.out[1]*Math.sin(f)*(back?-1:1)-len*Math.cos(f)],P=back?A.fa:A.ha,Q=back?A.fb:A.hb,br=()=>{const r=A.p.bridge,d=this.d;g.save();g.transform((Q[0]-P[0])/r[2],(Q[1]-P[1])/r[2],v[0]/r[3],v[1]/r[3],P[0],P[1]);g.drawImage(L[this.l],r[0]/d,r[1]/d,r[2]/d,r[3]/d,0,0,r[2],r[3]);g.restore()};
      if(back){if(full&&q.bridge>.05){br()}this.part(g,L,A,'back')}else{this.part(g,L,A,'body');if(full){br();this.chain(g,A.ca,[P[0]+v[0],P[1]+v[1]]);this.chain(g,A.cb,[Q[0]+v[0],Q[1]+v[1]])}}this.wheels(g,L,A,q.roll,back?-1:1);
      if(part>=1&&q.col){const r=A.p.flag,F=this.flag(L,A,q.col),n=8;for(let i=0;i<n;i++){const x=i/n*r[2],w=r[2]/n,z=Math.sin(vt*5-i*.8)*i*.9;g.drawImage(F,x,0,w,r[3],r[4]+x,r[5]+z,w+.6,r[3])}}}
    else if(e.k==='catapult'){const rest=.16,top=1.62,f=(q.arm-rest)/(top-rest),th=.35+f*1.44,R=370,V=[R*Math.cos(th)*.727,-R*(Math.cos(th)*.308+Math.sin(th))];this.part(g,L,A,'body');this.wheels(g,L,A,q.roll,1);if(full){this.arm(g,L,A,q.load?'arm':'arm0',A.piv,V,A.arm);if(q.wind||q.load)this.rope(g,[A.piv[0]+V[0]*.72,A.piv[1]+V[1]*.72],A.win[0],6)}this.part(g,L,A,'front')}
    else if(e.k==='trebuchet'){const ev=E.thr.every/1.3,w=u<.55?(u/.55)**2.2:u<2?1:1-sm(cl((u-2)/(ev*.45))),sw=u>=.55&&u<2?Math.sin((u-.55)*5.2)*.3*Math.exp(-(u-.55)*1.5):0,th=-.59+w*2.33+sw,R=444,V=[-R*Math.cos(th)*.727,-R*(Math.cos(th)*.25+Math.sin(th))],P=A.piv,H=[P[0]-V[0]*.327,P[1]-V[1]*.327],T=[P[0]+V[0],P[1]+V[1]];
      this.part(g,L,A,'body');if(full){const z=Math.sin((u-.3)*4)*.1*(u<4?Math.exp(-u*.7):0);g.save();g.translate(H[0],H[1]);g.rotate(z);this.part(g,L,A,'cw',-A.hin[0],-A.hin[1]);g.restore();this.arm(g,L,A,'arm',P,V,A.arm);
        const ph=u<.55?-1.24+(u/.55)**2.2*5.1:u<2?3.86+(6.283-3.86)*sm((u-.55)/1.45)+Math.sin((u-.55)*7)*.25*Math.exp(-(u-.55)):6.283-1.24*sm(cl((u-2)/(ev*.4)));g.save();g.translate(T[0],T[1]);g.rotate(ph);this.part(g,L,A,q.load?'sling':'sling0',-A.st[0],-A.st[1]);g.restore();
        if(u>2.2||u<0)for(const W1 of A.win)this.rope(g,W1,[P[0]+V[0]*(W1===A.win[0]?.8:.66),P[1]+V[1]*(W1===A.win[0]?.8:.66)],5)}this.part(g,L,A,'front')}
    else if(e.k==='ballista'){const ev=E.bolt.every/1.3,ld=u>ev*.8||u<0,t=u<.06?0:u<.12?(u-.06)/.06:u<ev*.25?1:1-cl((u-ev*.25)/(ev*.5)),N=[this.mix(A.nk[0],A.fw[0],t),this.mix(A.nk[1],A.fw[1],t)];this.part(g,L,A,'body');this.wheels(g,L,A,q.roll,-1);if(full){this.rope(g,A.s1,N,5);this.rope(g,A.s2,N,5);if(ld)this.part(g,L,A,'bolt')}}
    g.restore();return true},
  /* the bolt of a ballista in the air */
  shoot(e,x1,y1,h1){const c=Math.cos(e.a||0),s=Math.sin(e.a||0);this.BL.push({x0:e.x+c*.9,y0:e.y+s*.9,h0:.95,x1,y1,h1,t:vt,l:Math.max(.12,Math.hypot(x1-e.x,y1-e.y)/26)});if(this.BL.length>20)this.BL.shift()},
  fly(pc){for(let i=this.BL.length-1;i>=0;i--){const b=this.BL[i],u=(vt-b.t)/b.l;if(u>=1||u<0){this.BL.splice(i,1);continue}const at=v=>[Iso.sx(b.x0+(b.x1-b.x0)*v,b.y0+(b.y1-b.y0)*v),Iso.sy(b.x0+(b.x1-b.x0)*v,b.y0+(b.y1-b.y0)*v)-(b.h0+(b.h1-b.h0)*v+.5*v*(1-v))*pc],p=at(u),q=at(Math.min(1,u+.05)),a=Math.atan2(q[1]-p[1],q[0]-p[0]),l=pc*.75;ctx.setTransform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),p[0],p[1]);ctx.globalAlpha=1;ctx.lineCap='round';ctx.strokeStyle='#23150a';ctx.lineWidth=Math.max(1.6,pc*.05);ctx.beginPath();ctx.moveTo(-l,0);ctx.lineTo(0,0);ctx.stroke();ctx.strokeStyle='#a5764a';ctx.lineWidth=Math.max(1,pc*.03);ctx.stroke();ctx.fillStyle='#c9d0d8';ctx.beginPath();ctx.moveTo(pc*.16,0);ctx.lineTo(-pc*.04,-pc*.06);ctx.lineTo(0,0);ctx.lineTo(-pc*.04,pc*.06);ctx.closePath();ctx.fill()}ctx.setTransform(1,0,0,1,0,0)},
};
{const E0=SiegeArt.engine;SiegeArt.engine=function(g,o,pc){const e=o.e;if(pc<5||!EngineArt.has(e.k))return E0.apply(this,arguments);const t=o.t,wreck=o.wreck,X=Iso.sx(e.x,e.y),Y=Iso.sy(e.x,e.y),big={tower:1.7,trebuchet:1.95,catapult:1.45,ram:1.6,ballista:1.2}[e.k];g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
   let q,al=1,part=e.prog,b=-1,ob=e;if(wreck){const age=(W.time-e.at)/DAY;b=e.burnt&&W.time>e.burnt?(W.time-e.burnt)/DAY:-1;if(age>2.2)al=cl((3-age)/.8);if(b>=0)part=Math.min(e.prog,Math.max(.2,.72*(1-cl((b-.05)/.4)*.72)));ob=Object.assign(this.wk(e),{x:e.x,y:e.y});q=this.pose(ob,null);q.at=0;q.col=''}else{q=this.pose(e,t);
     if(e.st==='build'){const N=SIEGE_ENGINES[e.k],left=e.wood/N.make.wood-e.prog;if(left>.04&&BuildArt.img.mat_logs)BuildArt.spr(g,'mat_logs',X+pc*1.6,Y+pc*.6,pc*(.7+.6*cl(left)),0)}}
   if(TreeSprites.shadow){g.globalAlpha=.42*al;g.drawImage(TreeSprites.shadow,X-pc*big,Y-pc*big*.36,pc*big*2,pc*big*.76);g.globalAlpha=1}
   if(!wreck&&SIEGE_ENGINES[e.k].thr&&e.st!=='build'){/* the stones beside it */const r=rng(e.id*17),c=Math.cos(e.a),s=Math.sin(e.a);for(let i=0;i<9;i++){const f=-.7-r()*.8,z=1.35+r()*.6,x=f*c-z*s,y=f*s+z*c;this.rock(g,X+(x-y)*ISO_C*pc,Y+(x+y)*ISO_C*.5*pc-(i>5?.1*pc:0),pc*(.085+r()*.04),i)}}
   /* before a low wall of the old kind the bridge must not hang in the air */
   ob.low=1;if(e.k==='tower'&&!wreck){const S=Siege.list.find(S=>S.eng.includes(e)),f=S&&Fort.ring(Folk.tribes.get(S.d)||{});if(f&&!Fort.great(f))ob.low=.62}
   if(b>.03){/* charred: the whole of it on a sheet of its own, blackened */const w=Math.ceil(pc*5.2),c=this.scr||(this.scr=el('canvas'));if(c.width<w||c.width>w*2.5){c.width=c.height=w}const h=c.getContext('2d');h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='source-over';h.clearRect(0,0,c.width,c.height);EngineArt.put(h,ob,q,w/2,w*.78,pc,part);h.setTransform(1,0,0,1,0,0);h.globalCompositeOperation='source-atop';h.fillStyle='rgba(12,9,8,'+(.35+.47*cl(b/.2)).toFixed(2)+')';h.fillRect(0,0,w,w);h.globalCompositeOperation='source-over';g.globalAlpha=al;g.drawImage(c,0,0,w,w,X-w/2,Y-w*.78,w,w)}
   else{g.globalAlpha=al;EngineArt.put(g,ob,q,X,Y,pc,Math.max(.08,part))}g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
   if(typeof Flame!=='undefined'){const f=wreck?(b>=0&&b<.42?1-cl((b-.28)/.14)*.75:0):W.time-(e.fire||-99)<4?.55:0;if(f>0){if(Flame.on()){Flame.l=Flame.lean();const H=(e.k==='tower'?3:e.k==='trebuchet'?2.5:1.7)*pc*f;for(let i=0;i<(wreck?5:2);i++)Flame.put(g,i%2?'tall':'wide',X+(i-2)*pc*.45,Y-pc*(wreck?.05+i%2*.25:1.1),H*(.75+.25*Math.sin(vt*3+i*2)),(e.at|0)+i*3,.95)}else Flame.warm();
     for(let i=0;i<4;i++){const u=(vt*.22+i/4)%1;BuildArt.smoke(g,'dark',i,X+Math.sin(u*5+i)*pc*.3,Y-pc*(1.4+u*3),pc*(.4+u*.95),.4*f*(1-u)*Math.min(1,u*6),u*2+i,u)}g.setTransform(1,0,0,1,0,0);g.globalAlpha=1}}};
 const S0=SiegeArt.stones;SiegeArt.stones=function(pc){S0.apply(this,arguments)};
 const F=FX.draw;FX.draw=function(pc){F.apply(this,arguments);if(EngineArt.BL.length)EngineArt.fly(pc)};
}
