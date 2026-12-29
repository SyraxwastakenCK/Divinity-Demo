/* ---- src/sim/lighthouse.js ---- */
'use strict';
/* ===== Lighthouses =====
   A people with a quay, ships and masons sets a lighthouse near its harbour: of grey stone, or of pale stone and clay in the desert (the two
   pictures of the player of this world, dist/assets_14.js). It is no ornament:
     by night and in foul weather its keepers burn wood from the stores; without wood it stays dark
     a ship in a storm within reach of a burning light knows where the land is: the storm does it only a third of the harm and carries it off less
     b.led counts the ships that came through a storm by its light.
   Drawn here as well: the lamp and its two beams going round (over the night, in Light.overlay) and the smoke of the keepers' hearth. */
SHELTER.lighthouse={name:'Lighthouse',cat:'infra',cap:0,cost:{stone:24,wood:10},work:130,foot:3.1,fn:'A light burns here by night and in storms, as long as there is wood for it. Ships within sight of it come through a storm with a third of the harm.'};
BUILD_PRI.lighthouse=43;
for(const k of['lighthouse','lighthouse_d'])if(CIV_SPRITES[k]&&!SKIN_ART.includes(k))SKIN_ART.push(k);
const Lighthouse={
  REACH:24,acc:0,L:[],G:[],
  has(t){return Settle.of(t).find(b=>b.kind==='lighthouse')},
  need(t,ppl,mine){if((t.era||1)<3||!CIV_SPRITES.lighthouse||!Tech.has(t,'masonry')||ppl.length<20||t.camp.kind!=='village')return null;const P=Sea.pier(t),ns=t.noSite&&t.noSite.lighthouse;if(!P||(P.lv||1)<2||ns&&W.time-ns<YEAR*2||mine.some(b=>b.kind==='lighthouse')||Sea.of(t).length<2)return null;
    if((t.res.stone||0)<9||(t.res.wood||0)<5)return null;const xy=Navy.site(t,SHELTER.lighthouse.foot);if(!xy){(t.noSite||(t.noSite={})).lighthouse=W.time;return null}return{kind:'lighthouse',why:t.lostSea?'too many ships had missed the harbour of '+t.camp.name+' in the dark':'the ships of '+t.camp.name+' come home in the dark',xy}},
  foul(b){const w=Env.weatherAt(Eco.idx(b));return!!(w&&(w.shelter||w.name==='Fog'))},
  /* four times a day: is it dark, is there wood, does somebody live here */
  tick(){this.L.length=0;const h=hourAt(),n=h>=17.5||h<6.5;for(const b of Settle.list){if(b.kind!=='lighthouse'||!b.done||b.gone||b.abandoned||!b.tribe)continue;const t=Folk.tribes.get(b.tribe),want=t&&t.members.size>3&&(n||this.foul(b)),was=b.lit;b.lit=0;if(want&&!(b.blaze>0)&&(t.res.wood||0)>.6){b.lit=1;t.res.wood-=.05;this.L.push(b)}b.dark=want&&!b.lit?1:0;if(b.lit&&!was&&!b.first){b.first=W.time;Folk.event(t,'The light of '+t.camp.name+' burned for the first time, and the ships at sea saw it.','founding')}}},
  near(x,y){let b=null,d=this.REACH;for(const o of this.L){const q=Math.hypot(o.x-x,o.y-y);if(q<d){d=q;b=o}}return b},
  /* ---------- the picture ---------- */
  at(b,pc,o){const k=Skins.of(b),D=CIV_SPRITES[k],Q=LIGHTHOUSE_LIVE[k];if(!Q)return null;const[w,h]=BuildArt.size(b,pc),m=b.mir;BuildArt.place(b);return[b.sx-w/2+w*(m?1-Q[o][0]:Q[o][0]),b.sy-h*D.ay+h*Q[o][1],w,h]},
  /* the keepers' hearth */
  smoke(g,b,pc){const q=this.at(b,pc,'smoke');if(!q||q[2]<26)return;for(let k=0;k<4;k++){const u=((vt*.2+k/4+b.id*.17)%1),r=q[2]*(.018+u*.07);BuildArt.smoke(g,'smoke',k+b.id,q[0]+Math.sin(u*4+k+b.id)*q[2]*.012,q[1]-u*q[3]*.3,r*2,.36*Math.min(1,u*7)*(1-u),u*2+k+b.id,u)}g.globalAlpha=1},
  /* the lamp and its beams, laid over the night: they go round once in twelve seconds, longest when they pass along the picture, dazzling when they pass over the one who looks */
  glows(pc,one){const g=ctx,a0=g.globalAlpha;for(const b of one?[one]:this.L){const q=this.at(b,pc,'lamp');if(!q)continue;const[x,y,w,h]=q,R=pc*this.REACH*.42;if(x<-R*2||y<-R*2||x>cv.width+R*2||y>cv.height+R*2)continue;const th=vt*.52+b.id*1.7,fog=this.foul(b)?1.35:1;
      for(const o of[0,Math.PI]){const c=Math.cos(th+o),s=Math.sin(th+o)*.5,L=R*(.55+.45*Math.abs(c)),ex=x+c*L,ey=y+s*L+h*.34*(L/R),n=Math.hypot(ex-x,ey-y)||1,px=-(ey-y)/n,py=(ex-x)/n,W0=w*.028,W1=L*(.1+.05*Math.abs(s)),G=g.createLinearGradient(x,y,ex,ey),k=(s<0?.55:1)*fog;G.addColorStop(0,'rgba(255,236,176,'+Math.min(.8,.62*k)+')');G.addColorStop(.25,'rgba(255,226,150,'+.26*k+')');G.addColorStop(1,'rgba(255,214,130,0)');g.globalAlpha=Math.min(1,a0*1.15);g.fillStyle=G;
        for(const[z,al]of[[1,.55],[.55,.6]]){g.globalAlpha=Math.min(1,a0*1.15)*al;g.beginPath();g.moveTo(x+px*W0*z,y+py*W0*z);g.lineTo(ex+px*W1*z,ey+py*W1*z);g.quadraticCurveTo(ex+(ex-x)*.06,ey+(ey-y)*.06,ex-px*W1*z,ey-py*W1*z);g.lineTo(x-px*W0*z,y-py*W0*z);g.closePath();g.fill()}}
      const f=Math.pow(Math.max(0,Math.sin(th),-Math.sin(th)),14),r=w*(.3+.5*f)*(.96+.04*Math.sin(vt*9+b.id));g.globalAlpha=Math.min(1,a0*(.95+.4*f));g.drawImage(Light.glowSprite('#ffd98a'),x-r,y-r,r*2,r*2);g.globalAlpha=Math.min(1,a0*1.2);g.drawImage(Light.glowSprite('#fff6d8'),x-w*.1,y-w*.1,w*.2,w*.2);
      /* the light it throws on its own walls and the yard */g.globalAlpha=a0*.35;const rr=w*.8;g.drawImage(Light.glowSprite('#ffb060'),x-rr,y+h*.32-rr*.8,rr*2,rr*1.6)}g.globalAlpha=a0},
};
{const N=Sea.need;Sea.need=function(t,ppl,mine){return N.apply(this,arguments)||Lighthouse.need(t,ppl,mine)};
 const P=Skins.pick;Skins.pick=function(b){if(b.kind==='lighthouse')return CIV_SPRITES.lighthouse_d&&(Looks.sand(b.x,b.y)||this.desert(Folk.tribes.get(b.tribe)))?'lighthouse_d':null;return P.apply(this,arguments)};
 const O=Skins.of;Skins.of=function(b){return b.kind==='lighthouse'&&!CIV_SPRITES.lighthouse?'wt_coast':O.apply(this,arguments)};
 /* a ship in a storm that sees the light */
 const Q=Sea.weather;Sea.weather=function(t,s,dt){const wx=Env.weatherAt(Eco.idx(s));if(!wx.shelter){if(s.lhT)s.lhT=0;return Q.apply(this,arguments)}const b=Lighthouse.L.length?Lighthouse.near(s.x,s.y):null;if(!b)return Q.apply(this,arguments);const h=s.hp,x=s.x,y=s.y,r=Q.apply(this,arguments);if(s.st!=='sink'){s.hp=h-(h-s.hp)*.34;const X=x+(s.x-x)*.4,Y=y+(s.y-y)*.4;if(this.open(X,Y)){s.x=X;s.y=Y}}if(!s.lhT){s.lhT=1;b.led=(b.led||0)+1}return r};
 const K=Sea.sink;Sea.sink=function(s,why){const t=Folk.tribes.get(s.tribe);if(t&&/storm/.test(why||''))t.lostSea=(t.lostSea||0)+1;return K.apply(this,arguments)};
 const H=Sea.house;Sea.house=function(b){if(b.done&&b.kind==='lighthouse')return'<span>Its light</span><b>'+(b.lit?'burning':b.dark?'<span class="warn">dark: there is no wood for it</span>':'burns by night and in storms')+'</b><span>Led through a storm</span><b>'+(b.led?b.led+(b.led===1?' ship':' ships'):'no ship yet')+'</b>';return H.apply(this,arguments)};
 const D=BuildArt.draw;BuildArt.draw=function(g,b,pc){D.apply(this,arguments);if(b.kind==='lighthouse'&&b.done&&!b.abandoned&&!b.gone&&b.tribe){Lighthouse.smoke(g,b,pc);if(b.lit&&g===ctx&&!(Light.dark>.08&&laws.dn)){/* a storm by day */g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.55;Lighthouse.glows(pc,b);g.restore()}}};
 const G=BuildArt.glows;BuildArt.glows=function(pc){G.apply(this,arguments);if(Lighthouse.L.length)Lighthouse.glows(pc)}}
DV.on('worldBuilt',()=>{Lighthouse.L.length=0;Lighthouse.acc=99});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Lighthouse.acc+=sd;if(Lighthouse.acc>=DAY*.02){Lighthouse.acc=0;Lighthouse.tick()}});

;
