/* ---- src/render/shadow_art.js ---- */
'use strict';
/* ===== The ninja where nobody looks (src/sim/shadow.js): on the roofs, in the water by a ship, and the doubt of whoever has raised their head =====
   On a roof the feet are on its own edge, as the picture of the house has it (ROOFS). They run low along the ridge, gather themselves before a gap and land on their
   haunches, one hand on the tiles; whoever hides lies behind the ridge, and only the head looks over it. */
const ShadowArt={P:new WeakMap(),
  rf(p){const J=p.nin&&p.nin.job;return J&&J.rf&&J.rf.m?J.rf:null},
  /* the picture for it: [which, the frame, how far the body leans] (the drawings of the ninja: EASTWAR_ANIMS.enj) */
  pose(p){const R=this.rf(p);if(!R)return null;const k=R.k,f=p.face>0?-1:1,up=R.s*f;
    if(R.m==='still')return['flip',R.hid||k>.35||R.k===1?14:13,Math.max(-.22,Math.min(.22,-up*.28))];
    if(R.m==='up')return k<.14?['flip',1,0]:k>.88?['flip',13,0]:R.L[R.i]&&R.L[R.i].T>.95?['run',null,-.62+.3*k]:['flip',k<.3?2:3,-.12];
    if(R.m==='down')return k<.12?['flip',2,0]:k<.8?['flip',3,.1]:['flip',k<.94?12:13,0];
    if(R.m==='leap')return R.d>2.1?k<.1?['flip',2,0]:k>.93?['flip',13,0]:['flip',Math.min(12,3+Math.floor((k-.1)/.83*10)),0]:k<.14?['flip',2,-.05]:k<.84?['flip',3,-.1+.3*k]:['flip',k<.95?12:13,0];
    return[R.m==='creep'?'walk':'run',null,Math.max(-.3,Math.min(.3,-up*.3))+(R.m==='creep'?.14:.05)]},
  /* how far behind the ridge: 0 on it, 1 only the eyes over it. It takes a moment */
  sink(p,R){let Z=this.P.get(p);if(!Z||vt-Z.t>1)this.P.set(p,Z={v:R.hid?1:0,t:vt});const d=Math.min(.1,Math.max(0,vt-Z.t));Z.t=vt;Z.v+=Math.max(-d*4.5,Math.min(d*4.5,(R.hid?1:0)-Z.v));return Z.v*Z.v*(3-2*Z.v)},
  /* what lies above the edge of the roof: whoever is behind the ridge is seen only there */
  mask(g,p,b,R,pc){const q=Shadow.prof(b);if(!q)return;const X=p.sx-R.u*pc,Y=p.sy;g.setTransform(1,0,0,1,0,0);g.beginPath();g.moveTo(X-q.w*pc/2-pc*3,Y-pc*30);g.lineTo(X-q.w*pc/2-pc*3,Y-q.V[0]*pc);for(let i=0;i<=q.n;i++)g.lineTo(X+(i/q.n-.5)*q.w*pc,Y-q.V[i]*pc+1);g.lineTo(X+q.w*pc/2+pc*3,Y-q.V[q.n]*pc);g.lineTo(X+q.w*pc/2+pc*3,Y-pc*30);g.closePath();g.clip()},
  /* a stroke of the brush over the head of whoever wonders, and of whoever is sure */
  sign(g,p,pc,k){const X=p.sx,Y=p.sy-pc*HUMAN.h*1.2,s=Math.max(9,pc*.4);g.setTransform(1,0,0,1,0,0);g.font='700 '+s+'px DivTitle,Georgia,serif';g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=s*.16;g.lineJoin='round';g.strokeStyle='rgba(18,13,9,.82)';g.strokeText(k,X,Y);g.fillStyle=k==='!'?'#e8683c':'#f0dca2';g.fillText(k,X,Y)},
};
{const P=PeopleArt.draw;PeopleArt.draw=function(g,p,pc){const R=!p.body&&p.nin?ShadowArt.rf(p):null;
   if(R){const y=p.sy,al=Light.alpha,b=R.b&&Settle.byId.get(R.b),on=/^(run|creep|still)$/.test(R.m),Hp=HUMAN.h*pc,z=on&&b?ShadowArt.sink(p,R):0;let saved=0;if(z>.02){g.save();saved=1;ShadowArt.mask(g,p,b,R,pc)}
     /* a little on the near side of the ridge, so that both feet have tiles under them; in the air there is no shadow on them */
     p.sy=y-R.h*pc+(on?Hp*(.035+Math.min(.09,Math.abs(R.s)*.1))*(1-z)+Hp*.36*z:0);if(!on||z>.3)Light.alpha=0;ShadowArt.T=ShadowArt.pose(p);try{return P.apply(this,arguments)}finally{p.sy=y;Light.alpha=al;ShadowArt.T=null;if(saved)g.restore()}}
   const r=P.apply(this,arguments);if(Shadow.look.size&&!p.body&&pc>18){const q=Shadow.look.get(p.id);if(q){if(W.time>q[1]||W.time<q[1]-3)Shadow.look.delete(p.id);else if(!p.inside)ShadowArt.sign(g,p,pc,q[0])}}return r};
 /* the pictures: the one the roof asks for, leaning as the roof does */
 const A=EastWarriors.want;EastWarriors.want=function(p,s){const T=ShadowArt.T;return T&&s==='enj'?T[0]:A.apply(this,arguments)};
 const F=DesertFolk.frame;DesertFolk.frame=function(Z,Q,p){const T=ShadowArt.T;return T&&T[1]!=null&&Z.s==='enj'&&Z.q==='flip'?T[1]:F.apply(this,arguments)};
 const U=DesertFolk.put;DesertFolk.put=function(g,s){const T=ShadowArt.T;if(T&&T[2]&&s==='enj')g.rotate(T[2]);return U.apply(this,arguments)}}
