/* ---- src/render/pirate_base_art.js ---- */
'use strict';
/* ===== The bases of the pirates on the screen =====
   Three pictures of the player of this world, cut by tools/pirateart/base.py (dist/assets_25.js, numbers PIRATE_BASES): a fortress of ship timber, a stone fort
   on a rock like a skull, and the horned rock of the dark crew. What was painted into them as light, smoke and flags is alive here: the flags stream from
   their poles, lanterns and windows glow at night, beacon and camp fires burn and smoke. A fortress nobody lives in is dark and has no flag. */
const PirBaseArt={
  st:0,on(){if(this.st===2)return true;if(this.st===0){this.st=1;if(window.TREE_ASSETS&&TREE_ASSETS.beast_pb1)this.st=2;else if(typeof dvLoad==='function')dvLoad(25).then(ok=>{this.st=ok&&TREE_ASSETS.beast_pb1?2:3},()=>{this.st=3})}return this.st===2},
  ready(b){return this.on()&&Sheets.has('beast_'+b.k)},
  /* its place on the screen: the front corner of its ground */
  box(b,pc){const M=PIRATE_BASES[b.k],w=PirBase.W*pc,h=w*M.h/M.w,H=PirBase.H,X=Iso.sx(b.x+H,b.y+H),Y=Iso.sy(b.x+H,b.y+H);return{M,w,h,x:X-w*M.ax,y:Y-h*M.ay}},
  see(b,pc){const o=this.box(b,pc);return o.x<cv.width&&o.x+o.w>0&&o.y<cv.height&&o.y+o.h>0},
  all(){const L=[];for(const P of Pirates.list)if(P.b)L.push([P.b,P]);for(const f of Pirates.forts||[])L.push([f.b,null]);return L},
  collect(vis){const pc=W.K*cam.z*dpr;for(const[b,P]of this.all()){if(!this.see(b,pc)||!this.on()||!Sheets.need('beast_'+b.k))continue;vis.push({boat:1,pb:3,b,P,x:b.x,y:b.y,sx:Iso.sx(b.x,b.y),sy:Iso.sy(b.x,b.y),dk:b.x+b.y})}},
  tend(N){const pc=W.K*cam.z*dpr;for(const[b,P]of this.all())if(this.see(b,pc)&&this.on()){N.add('beast_'+b.k);if(P)PIRATE_BASES[b.k].flag.forEach((f,i)=>N.add('beast_'+b.k+'_f'+(i+1)))}},
  /* whoever is on it stands before the picture, in the order of the ground */
  over(b,dk){const c=b.x+b.y;return c+.02+(dk-c+40)*.002},
  /* people on a base in the sea: their feet are set on the stair, bridge or court they are on; behind the walls nobody is seen */
  feet(p){for(const[b]of this.all()){if(!b.sea||Math.abs(p.x-b.x)>16||Math.abs(p.y-b.y)>16)continue;const q=PirBase.to(b,p.x,p.y),d=PirBase.deck(b.k,q[0],q[1]);if(d[2]>90)continue;const pc=W.K*cam.z*dpr,k=PirBase.W*pc/1500,Z=this.F||(this.F=new WeakMap());let o=Z.get(p);const X=d[0]-q[0],Y=d[1]-q[1];if(!o||vt-o.t>.5||vt<o.t)Z.set(p,o={x:X,y:Y,t:vt});else{const u=Math.min(1,(vt-o.t)*7);o.x+=(X-o.x)*u;o.y+=(Y-o.y)*u;o.t=vt}
      p.dk=this.over(b,p.x+p.y);if(d[3]&&d[2]<60&&this.ready(b)){p.sx=p.sy=-9e4;return}p.sx+=o.x*k;p.sy+=o.y*k;return}},
  /* flags hang from a pole at their left edge; PirateArt.flag knows only poles at the right one */
  mir(im){if(im._m)return im._m;const c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.translate(im.width,0);g.scale(-1,1);g.drawImage(im,0,0);return im._m=c},
  draw(g,o,pc){const b=o.b,P=o.P,{M,w,h,x,y}=this.box(b,pc),im=PirateArt.lvl('beast_'+b.k,h);if(!im)return;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.imageSmoothingEnabled=true;
    /* its shade on water and ground */g.globalAlpha=.5*Math.max(.4,Light.alpha);g.drawImage(TreeSprites.shadow,x-w*.04,y+h*(M.ay-.5),w*1.08,h*.56);g.globalAlpha=1;
    g.drawImage(im,x,y,w,h);if(!P)return;const wind=Env.weatherAt(Eco.idx(b)).shelter?1.6:1;
    M.flag.forEach((f,i)=>{const q=PirateArt.lvl('beast_'+b.k+'_f'+(i+1),f[3]*h);if(!q)return;const fw=f[2]*w,fh=f[3]*h;g.save();g.translate(x+f[0]*w,y+f[1]*h);g.scale(-1,1);PirateArt.flag(g,this.mir(q),-fw,0,fw,fh,P.id*2+i*1.7,.085*wind);g.restore()});
    if(M.fire.length&&PirateArt.lit(P)&&Flame.on()){Flame.l=Flame.lean();M.fire.forEach((q,i)=>Flame.put(g,'tall',x+q[0]*w,y+q[1]*h,w*.034*q[2],P.id*11+i,.95));
      if(speed>0&&pc>9&&typeof FX!=='undefined'&&laws.fx!==0&&Math.random()<.06){const q=M.fire[0],u=(q[0]-M.ax)*PirBase.W/ISO_C/2,X=b.x+u,Y=b.y-u,z=(M.ay-q[1])*PirBase.W*M.h/M.w-PirBase.H*ISO_C;FX.puff(X,Y,z+.3,{tone:'soot',vh:.55,r:.12,grow:1.6,life:3,a:.28,wind:1})}}},
  glows(pc){if(!(Light.dark>.12)||!this.on())return;const g=ctx;g.setTransform(1,0,0,1,0,0);for(const P of Pirates.list){if(!P.b||!this.ready(P.b)||!this.see(P.b,pc)||!PirateArt.lit(P))continue;const{M,w,h,x,y}=this.box(P.b,pc);const at=(q,c,k,i)=>{const R=w*k*q[2]*(1+.06*Math.sin(vt*7+i*2.1+P.id));g.drawImage(Light.glowSprite(c),x+q[0]*w-R,y+q[1]*h-R,R*2,R*2)};M.light.forEach((q,i)=>at(q,'#ffc870',.042,i));M.fire.forEach((q,i)=>at(q,'#ff9a48',.085,i+9))}},
};
{const OD=SeaArt.onDeck;SeaArt.onDeck=function(p){if(Eco.PR[(p.y|0)*W.N+(p.x|0)]===255)return PirBaseArt.feet(p);return OD.apply(this,arguments)}}
;
