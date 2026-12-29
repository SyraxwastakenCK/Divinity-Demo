/* ---- src/render/divine_fx.js ---- */
'use strict';
/* ===== Divine effects on the world (Phase 4.8) =====
   What the eye gets when the god acts, drawn in the same pass as the other divine effects (Divine.glow), with the
   same tools (Light.glowSprite, the FX particles, which keep their own cap of 500), and always to the size of what the
   power really touches:
   - the cast: a ring that opens to the exact area of the power (its radius, or the one creature or place), in the
     colour of its category, and fades within a second; the creature or place itself flashes
   - the powers of 4.5 that had no picture of their own while they last, each different:
       rich soil     the earth darkens to loam and gold motes rise from it (a short while)
       herds         a warm meadow glow over the area, and a soft pulse over each grazing beast in it
       children      a rose-gold warmth over the village, slow rising motes
       harvest       every field of the people shimmers gold (the fields are where it acts)
       sickness      a sickly green haze over the village, dark motes drifting
       barrenness    a pale ash veil over the village, grey flakes falling
       withering     a grey-brown pall over the exact area, dead leaves falling
       driving out   rings running outward from the centre to the edge of the area
       misfortune    a few crows circling over the village
       renewal       a clear blue-green freshness over the area (the rain itself is the weather's)
   Each fades in and out with its effect, and none is drawn off screen. */
const DIVINE_FXC={life:'#9fe07a',ruin:'#f08a6a',miracle:'#f2d27a',curse:'#c39af0',presence:'#bcd7ff'};
const DivineFX={
  pulses:[],
  cast(R,d){if(!R||!d)return;const e=R.target&&(R.target.type==='person'||R.target.type==='animal')?Divine.entity(R.target):null;
    const r=R.r||(d.area?Math.sqrt(d.area({r:R.r||1,intensity:R.intensity})/Math.PI):0)||(e?.9:1.4);
    this.pulses.push({x:e?e.x:R.x,y:e?e.y:R.y,r,col:DIVINE_FXC[d.cat]||'#fff',t0:performance.now(),dur:1100});if(this.pulses.length>12)this.pulses.shift()},
  /* an ellipse of r cells on the ground at (x,y) */
  ring(x,y,r,pc,col,a,w){const R2=r*pc*ISO_C;ctx.strokeStyle=col;w=w||Math.max(1.5,pc*.11);for(const[m,o]of[[2.6,.22],[1.5,.32],[.6,.7]]){/* light, not a drawn line: a bright thread in a soft band */ctx.globalAlpha=Math.min(1,a)*o;ctx.lineWidth=Math.max(1,w*m);ctx.beginPath();ctx.ellipse(Iso.sx(x,y),Iso.sy(x,y),R2,R2*.5,0,0,6.283);ctx.stroke()}ctx.globalAlpha=1},
  glow(x,y,r,pc,col,a,add){const X=Iso.sx(x,y),Y=Iso.sy(x,y),R2=(r+.6)*pc*ISO_C;if(add!==false)ctx.globalCompositeOperation='lighter';ctx.globalAlpha=a;ctx.drawImage(Light.glowSprite(col),X-R2*1.1,Y-R2*.55,R2*2.2,R2*1.1);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
  veil(x,y,r,pc,col,a){const X=Iso.sx(x,y),Y=Iso.sy(x,y),R2=r*pc*ISO_C,g=ctx.createRadialGradient(X,Y,0,X,Y,R2);g.addColorStop(0,col);g.addColorStop(.7,col);g.addColorStop(1,'rgba(0,0,0,0)');   /* even over the area, soft at its edge */
    ctx.save();ctx.translate(X,Y);ctx.scale(1,.5);ctx.translate(-X,-Y);ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.arc(X,Y,R2,0,6.283);ctx.fill();ctx.restore();ctx.globalAlpha=1},
  k(E,f){return Math.max(0,Math.min(1,E.t/(f||3),(E.dur*DAY-E.t)/(f||3)))},
  mote(E,n,col,o){if(Math.random()>n)return;const a=Math.random()*6.283,d=Math.sqrt(Math.random())*E.r;FX.hot(E.x+Math.cos(a)*d,E.y+Math.sin(a)*d,o&&o.h||.05,Object.assign({vh:.4,g:-.04,life:1.8,r:.04,col,streak:0},o||{}))},
  draw(pc){const now=performance.now();
    for(let i=this.pulses.length-1;i>=0;i--){const P=this.pulses[i],u=(now-P.t0)/P.dur;if(u>=1){this.pulses.splice(i,1);continue}if(!Iso.on(P.x,P.y,pc*(P.r+3)))continue;
      const e=1-Math.pow(1-u,3);this.ring(P.x,P.y,P.r*(.25+.75*e),pc,P.col,(1-u)*1.1,Math.max(2,pc*.16));if(u>.5)this.ring(P.x,P.y,P.r,pc,P.col,(1-u)*.8,Math.max(1,pc*.07));if(u<.35)this.glow(P.x,P.y,P.r*.6,pc,P.col,(.35-u)*1.6);
      /* sparks thrown up all over the place it touches */
      if(!P.sp){P.sp=1;const n=Math.min(60,16+P.r*P.r|0);for(let q=0;q<n;q++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*P.r;FX.hot(P.x+Math.cos(a)*d,P.y+Math.sin(a)*d,.05,{vh:.7+Math.random()*1.1,g:.25,life:1.1+Math.random()*1.3,r:.035+Math.random()*.03,col:Math.random()<.35?'#fff4d8':P.col,streak:0,flick:Math.random()*6})}}}},
};
/* the powers without a picture of their own. The light of each (glows, motes) is drawn with the other divine light on
   the glow layer, which is screen-blended; anything dark (a veil, crows, rings) is drawn on the world itself, in the
   same pass as the disasters' marks, or it would not show. */
const DFX_DRAW={
  enrich(E,pc){const k=DivineFX.k(E,1);if(!k)return;DivineFX.glow(E.x,E.y,E.r||3,pc,'#e8c46a',.3*k);EA.motes(E,E.r||3,pc,['#f0d27a','#c8e07a','#ffe9b0'],.9*k)},
  herds(E,pc){const k=DivineFX.k(E);if(!k)return;DivineFX.glow(E.x,E.y,E.r,pc,'#cfe98a',.2*k);EA.motes(E,E.r,pc,['#d6f08a','#fff0b0'],.7*k,{n:4});
    for(const a of Divine.animalsNear(E.x,E.y,E.r)){if(a.fly||a.owner)continue;if(!Iso.on(a.x,a.y,pc*2))continue;const s=.5+.5*Math.sin(vt*2+a.id);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.22*k*s;const X=Iso.sx(a.x,a.y),Y=Iso.sy(a.x,a.y),w=pc*1.3;ctx.drawImage(Light.glowSprite('#f3e39a'),X-w,Y-w*.6,w*2,w*1.2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}},
  fertility(E,pc){const k=DivineFX.k(E);if(!k)return;DivineFX.glow(E.x,E.y,E.r*.7,pc,'#ffc2b8',.3*k);EA.motes(E,E.r*.7,pc,['#ffd0c4','#ffb0b8','#ffe2a8'],.85*k,{n:4,hi:2.2,sp:.24,s:1.2})},
  harvest(E,pc){const k=DivineFX.k(E);if(!k)return;const t=Folk.tribes.get(E.tid);if(!t)return;
    for(const f of Settle.of(t)){if(f.kind!=='field'||!Iso.on(f.x,f.y,pc*3))continue;const s=.75+.25*Math.sin(vt*1.6+f.x*3);DivineFX.glow(f.x,f.y,1.2,pc,'#ffd970',.5*k*s);if(Math.random()<.08)FX.hot(f.x+(Math.random()-.5)*1.6,f.y+(Math.random()-.5)*1.6,.05,{vh:.35,g:-.03,life:1.5,r:.035,col:'#ffe9a0',streak:0})}},
  plague_curse(E,pc){if(DivineFX.k(E))EA.motes(E,E.r*.8,pc,['#a8b84a','#7e9a34'],.55*DivineFX.k(E),{n:3,hi:.9,sp:.2,s:1.2})},
  barren(E,pc){if(DivineFX.k(E))DivineFX.mote(E,.35,'#d8d2c8',{h:1.6,vh:-.25,g:.02,life:2.4,r:.035})},
  wither(E,pc){if(DivineFX.k(E))DivineFX.mote(E,.5,'#a07a48',{h:1.4,vh:-.3,g:.03,life:2.2,r:.05})},
  regrow(E,pc){const k=DivineFX.k(E,1);if(!k)return;DivineFX.glow(E.x,E.y,E.r||3,pc,'#9fe07a',.26*k);EA.motes(E,E.r||3,pc,['#a8f07a','#d8ffb0','#6fd05a'],.9*k,{hi:1.3})},
  renewal(E,pc){const k=DivineFX.k(E);if(!k)return;DivineFX.glow(E.x,E.y,E.r,pc,'#a8f0d8',.24*k);EA.motes(E,E.r,pc,['#a8f0d8','#d8ffe8','#bfe88a'],.8*k,{n:5})},
};
const DFX_GROUND={
  enrich(E,pc){const k=DivineFX.k(E,1);if(k)DivineFX.veil(E.x,E.y,E.r||3,pc,'rgba(70,48,20,.7)',.75*k)},
  plague_curse(E,pc){const k=DivineFX.k(E);if(k)DivineFX.veil(E.x,E.y,E.r*.8,pc,'rgba(110,140,50,.6)',.6*k);EA.haze(E,E.r*.85,pc,'miasma',.42*k,18)},
  barren(E,pc){const k=DivineFX.k(E);if(k)DivineFX.veil(E.x,E.y,E.r*.8,pc,'rgba(190,186,176,.6)',.55*k);EA.haze(E,E.r*.85,pc,'pall',.4*k,16);EA.falling(E,E.r*.8,pc,['#d8d2c8','#a8a298'],.8*k,3)},
  wither(E,pc){const k=DivineFX.k(E);if(!k)return;DivineFX.veil(E.x,E.y,E.r,pc,'rgba(92,78,58,.6)',.6*k);EA.haze(E,E.r,pc,'rot',.36*k,16);EA.falling(E,E.r,pc,['#a07a48','#7a5430','#b88a4a'],.95*k,6)},
  drive(E,pc){const k=DivineFX.k(E);if(!k)return;for(let i=0;i<3;i++){const u=((vt*.35+i/3)%1);DivineFX.ring(E.x,E.y,E.r*u,pc,'#c4473c',(1-u)*.85*k,Math.max(2,pc*.16))}},
  misfortune(E,pc){const k=DivineFX.k(E);if(!k||!Iso.on(E.x,E.y,pc*8))return;const X=Iso.sx(E.x,E.y),Y=Iso.sy(E.x,E.y)-pc*5;ctx.fillStyle='#1b1814';ctx.globalAlpha=.85*k;
for(let i=0;i<4+(E.k||1)*2;i++){const w=.6+i*.07,a=vt*w+i*2.1,rx=2.2+i*.3,x=X+Math.cos(a)*pc*rx,y=Y+Math.sin(a)*pc*.8+(i%3)*pc*.5,vx=-Math.sin(a),vy=Math.cos(a);EA.bird(ctx,x,y+pc*(5-(i%3)*.5),pc*.4,vx+vy,vy-vx,0,'#000',.12*k);EA.bird(ctx,x,y,pc*.46,vx+vy,vy-vx,Math.sin(vt*(7+i%3)+i*2)*(Math.sin(vt*.4+i)>.4?.2:1),'#17141a',.95*k)}ctx.globalAlpha=1},
  renewal(E,pc){const k=DivineFX.k(E);if(k)DivineFX.ring(E.x,E.y,E.r,pc,'#7fd8bf',.22*k)},
  harvest(E,pc){const k=DivineFX.k(E);if(!k)return;const t=Folk.tribes.get(E.tid);if(!t)return;for(const f of Settle.of(t))if(f.kind==='field'&&Iso.on(f.x,f.y,pc*3))DivineFX.ring(f.x,f.y,1.25,pc,'#ffd76a',(.55+.25*Math.sin(vt*1.6+f.x*3))*k,Math.max(1.5,pc*.1))},   /* each field it acts on, outlined in gold */
  fertility(E,pc){const k=DivineFX.k(E);if(k)EA.falling(E,E.r*.7,pc,['#ffc4c8','#ffe0d8','#f7a8b4'],.9*k,2)},
  herds(E,pc){const k=DivineFX.k(E);if(k)DivineFX.ring(E.x,E.y,E.r,pc,'#c7e07a',.2*k)},
};
DivineFX.ground=function(pc){ctx.setTransform(1,0,0,1,0,0);for(const E of Divine.active){const f=DFX_GROUND[E.power];if(f&&W.time>=E.start&&E.x!=null&&Iso.on(E.x,E.y,pc*((E.r||3)+3)))try{f(E,pc)}catch(e){}}this.draw(pc)};
for(const id in DFX_DRAW){const d=DIVINE_POWERS[id];if(d&&!d.draw)d.draw=DFX_DRAW[id]}
Divine.on('cast',(R,d)=>{try{DivineFX.cast(R,d||DIVINE_POWERS[R.power])}catch(e){}});
/* the casts' rings and the dark marks go on the world, in the disasters' pass (scene.js: DisasterFX.draw) */
{const D0=DisasterFX.draw;DisasterFX.draw=function(pc){D0.apply(this,arguments);if(typeof ctx!=='undefined')try{DivineFX.ground(pc)}catch(e){}}}

;
