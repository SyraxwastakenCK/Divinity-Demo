/* ---- src/render/lighting.js ---- */
'use strict';
/* ===== Lighting: sun, shadows, time-of-day colour, night lights =====
   The sun crosses the sky east to west on the world clock: shadows of trees, props and animals point away from it,
   long and soft at dawn and dusk, short at noon, faint under the moon. The scene is tinted gold at sunrise/sunset and
   blue at night, and glowing things (glowcaps, glow plants, crystals, rune stones, hot springs, lava) light up the dark.
   Tree shadow layers are re-baked lazily when the sun moves a step (Light.key). */
const GLOW={glowcap_blue:'#4fd2ff',glowcap_purple:'#c46bff',glowplant_purple:'#b46bff',glowflower_blue:'#6cc6ff',rune_stone_blue:'#58e0ff',rune_stone_blue2:'#58e0ff',
  rune_stone_gold:'#ffcf5a',rune_stone_gold2:'#ffcf5a',crystal_blue:'#7cc8ff',crystal_blue2:'#7cc8ff',crystal_purple:'#c58cff',crystal_purple2:'#c58cff',crystal_red:'#ff6a5a',
  crystal_red2:'#ff6a5a',crystal_green:'#7dff9a',crystal_green2:'#7dff9a',crystal_amber:'#ffc45a',crystal_amber2:'#ffc45a',hot_spring:'#ffb070',geode_cluster:'#b48cff'};
const Light={
  sx:-.6,len:.8,alpha:1,dark:0,key:0,tint:[255,255,255],glows:{},
  update(){
    if(!W)return;
    if(!laws.dn){this.sx=-.5;this.len=.7;this.alpha=1;this.dark=0;this.tint=[255,255,255];this.key=1;return}
    const h=hourAt(),day=Math.max(0,Math.sin((h-6)/12*Math.PI)),az=cl((h-12)/6,-1.25,1.25);
    this.dark=cl(1.1-1.6*(.5+.5*Math.cos((h-12)/24*6.2832)));
    if(day>0){this.sx=az;this.len=.35+(1-day)*1.3;this.alpha=.3+.7*Math.sqrt(day)}else{this.sx=.4;this.len=.5;this.alpha=.3}   // moonlight
    const gold=day>0?Math.max(0,1-day*2.4):(this.dark<.6?.6:0),n=this.dark;          // golden hour around sunrise/sunset, deep blue night
    this.tint=[255-n*190-gold*5,255-n*170-gold*60,255-n*95-gold*120].map(v=>Math.max(45,v|0));
    this.key=Math.round(this.sx*3)*100+Math.round(this.len*3)*10+Math.round(this.alpha*3);
  },
  /* where and how big a ground shadow is, for an object w pixels wide standing at (sx,sy) */
  shadowBox(w,dx){const L=this.len,ww=w*(1+Math.abs(this.sx)*L*.55),hh=w*.4*(.8+L*.25);return[ww,hh,(dx+this.sx*L*.32)*w]},
  glowSprite(col){if(this.glows[col])return this.glows[col];const c=el('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,col+'cc');r.addColorStop(.3,col+'55');r.addColorStop(1,col+'00');g.fillStyle=r;g.fillRect(0,0,64,64);return this.glows[col]=c},
  /* after the world is drawn: time-of-day colour, then night lights */
  overlay(lightsOnly){
    if(!laws.dn)return;const t=this.tint;ctx.setTransform(1,0,0,1,0,0);
    if(!lightsOnly){ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgb('+t[0]+','+t[1]+','+t[2]+')';ctx.fillRect(0,0,cv.width,cv.height)}   /* (layered: the #tint layer does this) */
    ctx.globalCompositeOperation='lighter';
    if(this.dark>.08&&W.veg&&W.veg.chunks){
      const V=W.veg,K=W.K,z=cam.z,cs=V.CS,n=V.cn,IV=Iso.view(),hw=IV.hw+2,hh=IV.hh+2,cx=IV.cx,cy=IV.cy,pc=K*z*dpr;
      ctx.globalAlpha=Math.min(.8,this.dark*.85);
      for(let r=Math.max(0,Math.floor((cy-hh)/cs));r<=Math.min(n-1,Math.floor((cy+hh)/cs));r++)for(let c=Math.max(0,Math.floor((cx-hw)/cs));c<=Math.min(n-1,Math.floor((cx+hw)/cs));c++)
        for(const t2 of V.chunks[r*n+c].trees){if(!t2.prop)continue;const col=GLOW[DV.trees[t2.d].id];if(!col)continue;
          const R=(.7+.5*t2.s)*pc*(.92+.08*Math.sin(vt*2+t2.ph)),x=Iso.sx(t2.x,t2.y),y=Iso.sy(t2.x,t2.y)-R*.25;
          ctx.drawImage(this.glowSprite(col),x-R,y-R,R*2,R*2)}
      if(typeof PeopleArt!=='undefined')PeopleArt.glows(pc);if(typeof BuildArt!=='undefined')BuildArt.glows(pc);if(typeof WarCamp!=='undefined')WarCamp.glows(pc);if(typeof InfraArt!=='undefined')InfraArt.glows(pc);                    // camp fires light up the night
      ctx.globalAlpha=1;
    }
    ctx.globalCompositeOperation='source-over';
  }
};

;
