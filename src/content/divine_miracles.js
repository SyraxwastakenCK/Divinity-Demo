/* ---- src/content/divine_miracles.js ---- */
'use strict';
/* ===== Phase 4.5: Miracles & Curses – the rest of Life & Creation, Miracles & Blessings, Curses & Punishments =====
   Every power acts through the simulation that already runs the world, and every one goes through the pipeline of 4.1
   (validate, cost, effect, record) and the reading of 4.4 (each people decides whose hand it was; subtle gifts, a
   better harvest or more children, mostly pass for luck, while a spring that rises from nothing cannot):
     LIFE & CREATION  regrow (plants and trees come back, scorched ground heals), enrich (soil fertility of fields and
                      wild land), herds (the beasts conceive: births), green (the land turns to grassland or forest:
                      a new habitat, through the biome map and vegetation)
     MIRACLES         sacred light, fertility blessing (people conceive more: Faith.mod 'fertility'), healing spring
                      (a lasting spring: fresh water in Env.waterField, and the sick who come to it heal), harvest
                      blessing (fields grow faster and yield more: economy.js), protection (a settlement: disasters do a
                      fifth of their harm, sickness hardly gets in, its fighters stand stronger), cleansing (sickness and
                      plague cured, with immunity), renewal (fires out, floods down, a drought or ash broken, plants
                      return), divine protection (one person: death turns away from them, twice)
     CURSES           sickness (an outbreak of plague.js), blight (crops fail and grow badly), barrenness (fewer
                      children, poorer fields), dread (people flee and cannot work, animals run), withering (the land's
                      plants die back under a zone), driving out the beasts (the game leaves and keeps away),
                      misfortune (accidents, spoiled stores, lost wood, a house fire), doom (one person, often a ruler:
                      they sicken and waste, and their people see them as cursed)
   No power deletes people at a stroke: curses work through sickness, hunger, fear and bad luck, which the people can
   live through, fight, or flee. Lasting effects are Divine effects (saved and resumed with Divine.save); the state
   the rest of the game reads (Miracles.of / mul) is worked out from the effects that are running. */
const Miracles={
  springs:[],
  /* the effects running, by people and by place (refreshed once a second) */
  idx:null,idxT:-1,
  index(){if(this.idx&&W.time-this.idxT<1&&Divine.active.length===this.idxN)return this.idx;this.idxN=Divine.active.length;   /* a new or ended effect is seen at once */const T={},A=[];for(const E of Divine.active){if(W.time<E.start)continue;if(E.tid)(T[E.tid]||(T[E.tid]={}))[E.power]=E;if(E.x!=null&&E.r)A.push(E)}this.idx={T,A};this.idxT=W.time;return this.idx},
  of(t,id){const I=this.index();return!!(t&&I.T[t.id]&&I.T[t.id][id])},
  at(x,y,id){for(const E of this.index().A)if(E.power===id&&(x-E.x)**2+(y-E.y)**2<=E.r*E.r)return E;return null},
  /* the settlement a power aimed at a place falls on */
  tribeAt(T,r){let best=null,bd=(r||12)**2;for(const t of Folk.tribes.values()){const d=(t.camp.x-T.x)**2+(t.camp.y-T.y)**2;if(d<bd&&t.members.size>0){bd=d;best=t}}return best},
  sum(R){const D=R.dmg||{},L=[],n=(k,one,many)=>{const v=Math.round(D[k]||0);if(v)L.push(v+' '+(v===1?one:many))};
    n('healed','healed','healed');n('cured','cured of sickness','cured of sickness');n('spared','saved from death','saved from death');n('warded','blow softened by the protection','blows softened by the protection');n('born','born','born');n('conceived','child conceived','children conceived');
    n('regrown','place of land grown back','places of land grown back');n('greened','place turned green','places turned green');n('enriched','field enriched','fields enriched');n('harvest','basket of extra harvest','baskets of extra harvest');
    n('mishaps','mishap','mishaps');n('fled','person fled in terror','people fled in terror');n('driven','animal driven away','animals driven away');n('withered','place withered','places withered');n('sickened','fell ill','fell ill');
    const s=DD.sum(R);return L.length?L.join(', ')+(s!=='No harm was done.'?'; '+s.replace(/\.$/,'').toLowerCase():'')+'.':s},
  close(d,R,what){Divine.note(R,this.sum(R),true);if(Influence.nature(d).kind!=='help'){DD.react(d,R,what);return}
    /* a gift: what each people felt of it, in its chronicle */
    Divine.react(R,d,{why:t=>what+' near '+t.camp.name,text:(t,c)=>{const L=R.tribes&&R.tribes[t.id],g=L?this.sum({dmg:L}):'';return c.touched?'The '+t.name+' were touched by '+what+' near '+t.camp.name+'.'+(g&&g!=='No harm was done.'?' '+g.charAt(0).toUpperCase()+g.slice(1):''):c.witnesses?c.witnesses+' of the '+t.name+' saw '+what+' near '+t.camp.name+'.':null}})},
  touch(R,t,n){if(t)Divine.civ(R,t,'touched',n==null?1:n)},
  /* the multipliers the rest of the game reads */
  growMul(f){let m=1;const t=Folk.tribes.get(f.tribe);if(t&&this.of(t,'harvest'))m*=1.8;if(this.at(f.x,f.y,'blight'))m*=.3;return m},
  yieldMul(t,f){let m=1;if(this.of(t,'harvest'))m*=1.4;if(f&&this.at(f.x,f.y,'blight'))m*=.5;if(this.of(t,'misfortune'))m*=.8;return m},
  fertMul(t){let m=1;if(this.of(t,'fertility'))m*=3;if(this.of(t,'barren'))m*=.2;return m},
  sickMul(t){let m=1;if(this.of(t,'ward'))m*=.3;if(this.of(t,'plague_curse'))m*=1.5;return m},
  /* a spring: fresh water where it rises, and healing for those who come to it */
  isSpring(i){if(!this.springs.length)return false;const N=W.N;for(const s of this.springs)if(((s.y|0)*N+(s.x|0))===i)return true;return false},
  springStep(dt){if(!this.springs.length)return;for(const s of this.springs){for(const p of Divine.peopleNear(s.x,s.y,1.8)){if(p.hp<1)p.hp=Math.min(1,p.hp+dt*.02);if(p.sick&&Math.random()<dt*.035){p.sick=0;if(p.plague)Plague.recover(p);s.cured=(s.cured||0)+1;const R=Disaster.R(s.rid);if(R)Disaster.hit(R,'cured')}}
      for(const a of Divine.animalsNear(s.x,s.y,1.8))if(a.hp<1)a.hp=Math.min(1,a.hp+dt*.02)}},
  /* the ward: what a protected settlement is spared */
  wardAt(x,y){const E=this.at(x,y,'ward');return E||null},
  /* the springs, drawn on the ground: clear water in a ring of wet stones, light glinting on it */
  drawSprings(pc){if(!this.springs.length)return;for(const s of this.springs){if(!Iso.on(s.x,s.y,pc*3))continue;const x=Iso.sx(s.x,s.y),y=Iso.sy(s.x,s.y),r=pc*.62;ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle='rgba(92,84,70,.85)';ctx.beginPath();ctx.ellipse(x,y,r*1.18,r*.62,0,0,6.283);ctx.fill();const g=ctx.createRadialGradient(x,y-r*.1,r*.1,x,y,r);g.addColorStop(0,'#bff2ff');g.addColorStop(.6,'#4fb6d8');g.addColorStop(1,'#2a7fa8');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r,r*.5,0,0,6.283);ctx.fill();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35+.15*Math.sin(vt*2+s.x);ctx.drawImage(Light.glowSprite('#c8f4ff'),x-r*1.4,y-r*.9,r*2.8,r*1.6);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      if(Math.random()<.08)FX.hot(s.x+(Math.random()-.5)*.5,s.y+(Math.random()-.5)*.3,.05,{vh:.3,g:-.02,life:1,r:.03,col:'#e8fbff',streak:0})}},
};
/* -------- the record's summary knows the gifts too -------- */
const MIR=(o)=>Divine.add(Object.assign({radius:false,intensity:[1,3,2]},o));
const settle=(T)=>Miracles.tribeAt(T)?null:'There is no settlement here: choose a place by a people\'s camp.';
const near=(t)=>Divine.peopleNear(t.camp.x,t.camp.y,14).filter(p=>p.tribe===t.id);
/* ======================= LIFE & CREATION ======================= */
MIR({id:'regrow',cat:'life',name:'Regrowth',icon:'leaf',target:'area',radius:true,dom:'forest',awe:1,
  desc:'Make the land grow back: grass, shrubs and fruit come back to what the land can bear, scorched and withered ground heals, and trees begin to grow again where they were lost.',
  dur:.2,cost:o=>5+2*o.r+3*o.intensity,cool:.4,area:o=>o.r+1+o.intensity,
  apply(R,o,T){const N=W.N;let n=0,tr=0;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const i=y*N+x;if(W.H[i]<W.sea)continue;
      const k=.4+.2*o.intensity,b0=Env.G[i]+Env.B[i];Env.G[i]+=(Env.Gc[i]-Env.G[i])*k;Env.B[i]+=(Env.Bc[i]-Env.B[i])*k;Env.F[i]+=(Env.Fc[i]-Env.F[i])*k;if(Env.G[i]+Env.B[i]>b0+.05)n++;
      const s=Disaster.scar.get(i);if(s&&s.k!=='crater'&&s.k!=='crack'){Disaster.scar.delete(i);if(typeof Veg!=='undefined'){Veg.queue(i);tr++}}}
    Disaster.ver++;Disaster.hit(R,'regrown',n);Divine.note(R,'Green came back over '+n+' places'+(tr?', and '+tr+' scorched places began to grow trees again':'')+'.');Divine.witness(R,T.x,T.y,o.r);return{dur:.2,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the land turning green overnight')},
  draw(E,pc){const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0||!Iso.on(E.x,E.y,pc*(E.r+3)))return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.28*k;ctx.drawImage(Light.glowSprite('#9fe07a'),x-R2*1.1,y-R2*.55,R2*2.2,R2*1.1);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(Math.random()<.5)FX.hot(E.x+(Math.random()-.5)*E.r*1.6,E.y+(Math.random()-.5)*E.r*1.6,.05,{vh:.5,g:-.05,life:1.6,r:.04,col:'#c8f59a',streak:0})}});
MIR({id:'enrich',cat:'life',name:'Rich soil',icon:'leaf',target:'area',radius:true,dom:'earth',awe:.6,
  desc:'Make the soil rich: fields in the place grow richer for good (their fertility rises), and the wild land bears more grass and leaves for the beasts.',
  dur:.1,cost:o=>6+2*o.r+3*o.intensity,cool:1,area:o=>o.r+1,
  apply(R,o,T){const N=W.N,k=1+.12*o.intensity;let c=0;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const i=y*N+x;if(!Env.Gc[i]&&!Env.Bc[i])continue;Env.Gc[i]=Math.min(1.5,Env.Gc[i]*k);Env.Bc[i]=Math.min(1.7,Env.Bc[i]*k);c++}
    let f=0;for(const b of Disaster.build(T.x,T.y,o.r+1))if(b.kind==='field'){b.fert=Math.min(1,(b.fert||.5)+.1*o.intensity);f++;Miracles.touch(R,Folk.tribes.get(b.tribe))}
    Disaster.hit(R,'enriched',f);Divine.note(R,'The soil grew rich'+(f?': '+f+' fields will bear more':'')+'; the wild land of '+c+' places bears more.');Divine.witness(R,T.x,T.y,o.r);return{dur:.1}},
  end(E,R){Miracles.close(this,R,'the earth growing rich')}});
MIR({id:'herds',cat:'life',name:'Call of the herds',icon:'leaf',target:'area',radius:true,dom:'herd',awe:.7,
  desc:'Bless the grazing and browsing beasts of the place: the grown females conceive, and calves, foals and fawns are born within days. Helps a dwindling species recover.',
  dur:o=>1+.5*o.intensity,cost:o=>6+2*o.r+3*o.intensity,cool:1,area:o=>o.r*2+2,
  count(T,o){return Divine.animalsNear(T.x,T.y,o.r).filter(a=>!a.fly&&a.sp.diet!=='carnivore').length},countLabel:'grazing animals',
  validate(T,o){return this.count(T,o)?null:'No grazing or browsing animals are there.'},
  apply(R,o,T){let n=0;for(const a of Divine.animalsNear(T.x,T.y,o.r)){if(a.fly||a.sp.diet==='carnivore'||a.sex!=='F'||a.preg>0||Eco.juv(a)||a.owner)continue;if(Math.random()<.35+.2*o.intensity){a.preg=Math.max(.02,(a.sp.gest||.3)*.15);n++}}
    Disaster.hit(R,'conceived',n);Divine.note(R,n+' grazing animals conceived.');Divine.witness(R,T.x,T.y,o.r);return{dur:1+.5*o.intensity,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the herds growing')}});
MIR({id:'green',cat:'life',name:'Green the land',icon:'leaf',target:'area',radius:true,dom:'forest',awe:1.2,
  desc:'Change the land itself: grassland becomes forest, dry land becomes grassland. A new habitat for the creatures that live there (the biome map, the plants, the trees and the food all follow).',
  dur:.2,cost:o=>8+3*o.r+4*o.intensity,cool:1.5,area:o=>o.r+1,
  count(T,o){const N=W.N;let n=0;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const b=W.Bi[y*N+x];if(b===2||b===4||b===9||b===10)n++}return n},countLabel:'places can turn green',
  validate(T,o){return this.count(T,o)?null:'Nothing here can turn green (it is already forest, or water, rock, snow or beach).'},
  apply(R,o,T){const N=W.N;let n=0,x0=N,y0=N,x1=0,y1=0;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const i=y*N+x,b=W.Bi[i];if(b!==2&&b!==4&&b!==9&&b!==10)continue;
      W.M[i]=Math.max(W.M[i],b===2?.63:b===4?.4:.55);const nb=bio(i);if(nb!==b){W.Bi[i]=nb;if(typeof mark==='function')mark(i);if(typeof Veg!=='undefined')Veg.queue(i);n++;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}}
    if(n){Env.recap(x0-1,y0-1,x1+1,y1+1);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*N+x;Env.G[i]=Math.max(Env.G[i],Env.Gc[i]*.7);Env.B[i]=Math.max(Env.B[i],Env.Bc[i]*.7)}}
    Disaster.hit(R,'greened',n);Divine.note(R,n+' places of land turned green.');Divine.witness(R,T.x,T.y,o.r,{wake:1});return{dur:.2,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the land changing its face')},
  draw(E,pc){const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0||!Iso.on(E.x,E.y,pc*(E.r+3)))return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3*k;ctx.drawImage(Light.glowSprite('#7fd06a'),x-R2*1.1,y-R2*.55,R2*2.2,R2*1.1);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}});
/* ======================= MIRACLES & BLESSINGS ======================= */
MIR({id:'light',cat:'miracle',name:'Sacred light',icon:'sun',target:'point',dom:'sun',awe:2,intensity:[1,3,1],
  desc:'Let a golden light stand over a place for hours. Everyone who sees it is calmed (fear leaves them), those under it are strengthened, and a people that sees it may make the place holy.',
  dur:o=>.2+.1*o.intensity,cost:o=>10*o.intensity,cool:.8,
  apply(R,o,T){const E={dur:.2+.1*o.intensity,x:T.x,y:T.y,r:3+o.intensity};E.seen=Divine.witness(R,T.x,T.y,4+3*o.intensity,{wake:o.intensity>=2}).seen;Divine.note(R,'A golden light stood over the land.');return E},
  tick(E,sd,R){E.scan=(E.scan||0)+sd;if(E.scan<1)return;E.scan=0;for(const p of Divine.peopleNear(E.x,E.y,E.r)){if(p.hp<1){p.hp=Math.min(1,p.hp+.02);}if(p.state==='flee'){p.fleeWhy='';Folk.done(p)}if(!p.lit){p.lit=1;Divine.touched(R,p);Disaster.hit(R,'healed',p.hp<.9?1:0);const t=Folk.tribes.get(p.tribe);if(t)Miracles.touch(R,t)}}
    E.seen=Divine.witness(R,E.x,E.y,4+3*R.intensity,{seen:E.seen}).seen},
  end(E,R){for(const p of Divine.peopleNear(E.x,E.y,E.r+2))p.lit=0;Divine.note(R,E.seen.length+' people saw the light.',true);Miracles.close(this,R,'a golden light from the sky')},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*12))return;const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0)return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),H=pc*16,w=pc*(1.2+.1*Math.sin(vt*1.7));
    ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(0,y-H,0,y);g.addColorStop(0,'rgba(255,214,120,0)');g.addColorStop(.4,'rgba(255,214,120,.5)');g.addColorStop(1,'rgba(255,226,150,.9)');ctx.fillStyle=g;ctx.globalAlpha=.4*k;ctx.fillRect(x-w*1.8,y-H,w*3.6,H);ctx.globalAlpha=.8*k;ctx.fillRect(x-w*.4,y-H,w*.8,H);
    const R2=(E.r+.6)*pc*ISO_C;ctx.globalAlpha=.35*k;ctx.drawImage(Light.glowSprite('#ffd890'),x-R2,y-R2*.5,R2*2,R2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}});
MIR({id:'fertility',cat:'miracle',name:'Fertility blessing',icon:'sun',target:'point',dom:'moon',awe:.6,
  desc:'Bless a people with children: for days their couples conceive three times as readily. (Most will take it for a good year, not a miracle.)',
  dur:o=>1.5+.75*o.intensity,cost:o=>8+5*o.intensity,cool:2,validate:settle,
  apply(R,o,T){const t=Miracles.tribeAt(T);Miracles.touch(R,t,t.members.size);R.tid=t.id;Divine.note(R,'A blessing of children lay on the '+t.name+'.');return{dur:1.5+.75*o.intensity,tid:t.id,x:t.camp.x,y:t.camp.y,r:8}},
  end(E,R){Miracles.close(this,R,'the children born that season')}});
MIR({id:'spring',cat:'miracle',name:'Healing spring',icon:'sun',target:'point',dom:'water',awe:1.8,intensity:[1,1,1],
  desc:'Make a spring rise from the ground. It stays: fresh water for people and beasts (the nearest water moves to it), and the sick and wounded who come to it heal.',
  dur:.4,cost:()=>22,cool:3,
  validate(T){const i=Disaster.idx(T.x,T.y);if(!Disaster.land(i)||W.R[i])return'The spring must rise on dry land.';if(Miracles.springs.some(s=>Math.hypot(s.x-T.x,s.y-T.y)<6))return'There is a spring here already.';return null},
  apply(R,o,T){const s={x:(T.x|0)+.5,y:(T.y|0)+.5,at:W.time,rid:R.id,cured:0};Miracles.springs.push(s);Env.waterField();const t=Miracles.tribeAt(T,18);if(t)Miracles.touch(R,t);
    Divine.note(R,'Water rose from the dry ground and did not stop.');Divine.witness(R,T.x,T.y,4,{wake:1});return{dur:.4,x:s.x,y:s.y,r:2}},
  end(E,R){const s=Miracles.springs.find(q=>q.rid===R.id);if(s)Divine.note(R,'The spring still runs'+(s.cured?'; '+s.cured+' were cured at it so far':'')+'.',true);Miracles.close(this,R,'a spring rising from dry ground')}});
MIR({id:'harvest',cat:'miracle',name:'Harvest blessing',icon:'sun',target:'point',dom:'earth',awe:.6,
  desc:'Bless the fields of a people: for days their crops grow almost twice as fast, and every harvest brought in while the blessing lasts is two fifths greater. (Many will thank the weather.)',
  dur:o=>1.5+.75*o.intensity,cost:o=>8+5*o.intensity,cool:2,
  validate(T){const t=Miracles.tribeAt(T);if(!t)return'There is no settlement here: choose a place by a people\'s camp.';if(!Settle.of(t).some(b=>b.kind==='field'&&b.done))return'The '+t.name+' have no fields.';return null},
  apply(R,o,T){const t=Miracles.tribeAt(T);Miracles.touch(R,t,t.members.size);R.tid=t.id;const FL=Settle.of(t).filter(b=>b.kind==='field'&&b.done),nf=FL.length;R.g0=FL.reduce((a,f)=>a+(f.stage==='growing'?f.grow:0),0);Divine.note(R,'A blessing lay on the '+nf+' fields of the '+t.name+'.');return{dur:1.5+.75*o.intensity,tid:t.id,x:t.camp.x,y:t.camp.y,r:10}},
  end(E,R){const t=Folk.tribes.get(E.tid);if(t){const FL=Settle.of(t).filter(b=>b.kind==='field'&&b.done);Divine.note(R,'While the blessing lasted, '+FL.filter(f=>f.stage==='ripe'||f.stage==='stubble').length+' of their '+FL.length+' fields came ripe or were reaped.',true)}Miracles.close(this,R,'the great harvest')}});
MIR({id:'ward',cat:'miracle',name:'Protection',icon:'sun',target:'point',dom:'sky',awe:1.4,
  desc:'Spread a protection over a settlement for days: fire, flood, quakes, storms and falling stars do a fifth of their harm there, sickness can hardly get in, and its fighters stand stronger against raiders.',
  dur:o=>1+.75*o.intensity,cost:o=>10+6*o.intensity,cool:2,validate:settle,
  apply(R,o,T){const t=Miracles.tribeAt(T);Miracles.touch(R,t,t.members.size);R.tid=t.id;Divine.note(R,'A shining veil settled over '+t.camp.name+'.');Divine.witness(R,t.camp.x,t.camp.y,6);return{dur:1+.75*o.intensity,tid:t.id,x:t.camp.x,y:t.camp.y,r:12+o.intensity*2}},
  end(E,R){Miracles.close(this,R,'the shining veil over their village')},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*(E.r+3)))return;const k=Math.min(1,E.t/4,(E.dur*DAY-E.t)/4);if(k<=0)return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=E.r*Math.SQRT2*ISO_C*pc,pulse=.75+.25*Math.sin(vt*1.4);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,236,170,'+(.45*k*pulse)+')';ctx.lineWidth=2*dpr;ctx.beginPath();ctx.ellipse(x,y,R2,R2/2,0,0,6.283);ctx.stroke();
    ctx.globalAlpha=.1*k;ctx.drawImage(Light.glowSprite('#fff0c0'),x-R2,y-R2*.75,R2*2,R2*1.2);ctx.restore()}});
MIR({id:'cleanse',cat:'miracle',name:'Cleansing',icon:'sun',target:'area',radius:true,dom:'water',awe:1.5,
  desc:'Wash the sickness out of a place: every sick person and animal there is cured (and cannot catch the same plague again); an outbreak with no one left sick in a village ends there.',
  dur:.2,cost:o=>8+3*o.r+3*o.intensity,cool:1.5,area:o=>o.r+2,
  count(T,o){return Divine.peopleNear(T.x,T.y,o.r).filter(p=>p.sick).length+Divine.animalsNear(T.x,T.y,o.r).filter(a=>a.sick).length},countLabel:'sick',
  validate(T,o){return this.count(T,o)?null:'No one there is sick.'},
  apply(R,o,T){let n=0;for(const p of Divine.peopleNear(T.x,T.y,o.r)){if(!p.sick)continue;p.sick=0;if(p.plague)Plague.recover(p);n++;Divine.touched(R,p);Miracles.touch(R,Folk.tribes.get(p.tribe));Folk.note(p,'Was cured by a cleansing that came from nowhere')}
    for(const a of Divine.animalsNear(T.x,T.y,o.r))if(a.sick){a.sick=0;n++}
    for(const O of Plague.active())for(const id of O.tribes){if(O.now[id]>0){const left=Folk.member(Folk.tribes.get(id)||{members:new Set()},p=>!p.dead&&p.plague===O.id).length;O.now[id]=left}}
    Disaster.hit(R,'cured',n);Divine.note(R,n+' were cured of their sickness.');Divine.witness(R,T.x,T.y,o.r);return{dur:.2,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the sickness washing away')},
  draw(E,pc){const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0||!Iso.on(E.x,E.y,pc*(E.r+3)))return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.3*k;ctx.drawImage(Light.glowSprite('#a8e6ff'),x-R2*1.1,y-R2*.55,R2*2.2,R2*1.1);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(Math.random()<.6)FX.hot(E.x+(Math.random()-.5)*E.r*1.6,E.y+(Math.random()-.5)*E.r*1.6,.4,{vh:-.6,g:.1,life:1.2,r:.035,col:'#cdefff',streak:1})}});
MIR({id:'renewal',cat:'miracle',name:'Renewal',icon:'sun',target:'area',radius:true,dom:'sky',awe:1.3,
  desc:'Heal a stricken land for days: fires there go out, flood water drains away, a drought, deep cold, heat or ash over it is broken, and the plants grow back day by day.',
  dur:o=>.8+.4*o.intensity,cost:o=>10+3*o.r+4*o.intensity,cool:2,area:o=>o.r*2+4,
  apply(R,o,T){let f=0,w=0,z=0;for(const[i,c]of[...Disaster.burn])if(((i%W.N)+.5-T.x)**2+(((i/W.N)|0)+.5-T.y)**2<=o.r*o.r){Disaster.burn.delete(i);f++}
    for(const i of[...Disaster.flood.keys()])if(((i%W.N)+.5-T.x)**2+(((i/W.N)|0)+.5-T.y)**2<=o.r*o.r){Disaster.flood.get(i).until=W.time;w++}
    for(const zz of Disaster.zones.slice())if(zz.kind!=='storm'&&Math.hypot(zz.x-T.x,zz.y-T.y)<=o.r+zz.r*.5){zz.until=W.time;z++}
    for(const b of Disaster.build(T.x,T.y,o.r))if(b.blaze>0){b.blaze=0;f++}Disaster.ver++;
    Divine.note(R,'The land was renewed'+(f?': '+f+' fires went out':'')+(w?', the water drained from '+w+' places':'')+(z?', a '+(z>1?z+' spells of ':'')+'bad weather broke':'')+'.');Divine.witness(R,T.x,T.y,o.r);return{dur:.8+.4*o.intensity,x:T.x,y:T.y,r:o.r}},
  tick(E,sd,R){E.acc=(E.acc||0)+sd;if(E.acc<2)return;const d=E.acc;E.acc=0;const N=W.N;let n=0;for(let y=Math.max(0,E.y-E.r|0);y<=Math.min(N-1,E.y+E.r|0);y++)for(let x=Math.max(0,E.x-E.r|0);x<=Math.min(N-1,E.x+E.r|0);x++){if((x-E.x)**2+(y-E.y)**2>E.r*E.r)continue;const i=y*N+x,k=Math.min(1,.02*d);
      if(Env.G[i]<Env.Gc[i]*.9){Env.G[i]+=(Env.Gc[i]-Env.G[i])*k;Env.B[i]+=(Env.Bc[i]-Env.B[i])*k;n++}}if(n)Disaster.hit(R,'regrown',n*.02)},
  end(E,R){Miracles.close(this,R,'a stricken land healing')}});
MIR({id:'shield',cat:'miracle',name:'Divine protection',icon:'sun',target:'person',dom:null,awe:1.2,
  desc:'Hold your hand over one person for days: twice, when death comes for them (by wounds, fire, water, sickness, hunger or cold), it turns away and they live. Old age it does not stop.',
  dur:o=>1.5+.75*o.intensity,cost:o=>8+4*o.intensity,cool:.5,
  validate(T){const e=Divine.entity(T);return e?null:'No one is there.'},
  apply(R,o,T){const p=Divine.entity(T);p.shieldR=R.id;p.shieldN=2;Divine.touched(R,p);Miracles.touch(R,Folk.tribes.get(p.tribe));Divine.note(R,'An unseen hand was laid over '+p.name+'.');return{dur:1.5+.75*o.intensity,pid:p.id,targets:[{type:'person',id:p.id}]}},
  end(E,R){const p=Folk.byId.get(E.pid);if(p&&p.shieldR===R.id){p.shieldR=0;p.shieldN=0}Miracles.close(this,R,'a death turned away')},
  draw(E,pc){const p=Folk.byId.get(E.pid);if(!p||p.dead||!Iso.on(p.x,p.y,pc*3))return;const x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y)-pc*.7,R2=pc*(.6+.05*Math.sin(vt*3));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.35;ctx.drawImage(Light.glowSprite('#fff2c0'),x-R2,y-R2,R2*2,R2*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}});
/* ======================= CURSES & PUNISHMENTS ======================= */
MIR({id:'plague_curse',cat:'curse',name:'Curse of sickness',icon:'skull',target:'point',dom:'death',awe:1,
  desc:'Send a sickness on a people: an outbreak begins among them and spreads as sickness does (to neighbours, by traders), and the deadlier the stronger the curse. Healers, wells and quarantine fight it.',
  dur:o=>1+.5*o.intensity,cost:o=>10+6*o.intensity,cool:2,
  validate(T){const t=Miracles.tribeAt(T);if(!t)return'There is no settlement here: choose a place by a people\'s camp.';if(Plague.in(t))return'A sickness is already among the '+t.name+'.';return null},
  apply(R,o,T){const t=Miracles.tribeAt(T),K=Object.entries(PLAGUE_KINDS).filter(([id,k])=>(t.era||1)>=k.era&&(!k.town||t.members.size>=24)).sort((a,b)=>a[1].lethal-b[1].lethal),pick=K[Math.min(K.length-1,Math.round((o.intensity-1)/2*(K.length-1)))];
    const O=Plague.start(t,pick[0]);if(O){O.rid=R.id;const ppl=Folk.member(t,p=>!p.dead&&!p.plague).sort(()=>Math.random()-.5).slice(0,o.intensity*2);for(const p of ppl)Plague.infect(p,O,null)}R.tid=t.id;Miracles.touch(R,t,t.members.size);
    Divine.note(R,'The '+PLAGUE_KINDS[pick[0]].name+' broke out among the '+t.name+'.');return{dur:1+.5*o.intensity,tid:t.id,oid:O&&O.id,x:t.camp.x,y:t.camp.y,r:8}},
  end(E,R){const O=Plague.get(E.oid);if(O)Divine.note(R,O.total+' have fallen ill so far'+(O.deaths?', '+O.deaths+' have died':'')+(O.over?'; the sickness has passed.':'; it is still among them.'),true);Miracles.close(this,R,'the sickness that came upon them')}});
MIR({id:'blight',cat:'curse',name:'Blight',icon:'skull',target:'area',radius:true,dom:'earth',awe:.7,
  desc:'Blight the crops of a place: the growing crops there fail, and for days whatever is sown grows at a third of its pace and yields half; the wild fruit rots.',
  dur:o=>1.5+.5*o.intensity,cost:o=>8+3*o.r+3*o.intensity,cool:1.5,area:o=>o.r+3,
  apply(R,o,T){let n=0;for(const b of Disaster.build(T.x,T.y,o.r))if(b.kind==='field'){if(b.stage==='growing'||b.stage==='ripe'){Disaster.crop(b,'blight',R);n++}Miracles.touch(R,Folk.tribes.get(b.tribe))}
    const N=W.N;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++)if((x-T.x)**2+(y-T.y)**2<=o.r*o.r)Env.F[y*N+x]*=.3;
    Divine.note(R,'A blight fell on the land'+(n?': '+n+' fields failed':'')+'.');return{dur:1.5+.5*o.intensity,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the blight on their fields')},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*(E.r+3)))return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;ctx.globalAlpha=.16;ctx.fillStyle='#4a3a20';ctx.beginPath();ctx.ellipse(x,y,R2,R2/2,0,0,6.283);ctx.fill();ctx.globalAlpha=1}});
MIR({id:'barren',cat:'curse',name:'Barrenness',icon:'skull',target:'point',dom:'moon',awe:.5,
  desc:'Close the wombs of a people for days: their couples conceive a fifth as often, and their fields lose some of their richness for good. (Few will see a curse in it.)',
  dur:o=>1.5+.75*o.intensity,cost:o=>8+5*o.intensity,cool:2,validate:settle,
  apply(R,o,T){const t=Miracles.tribeAt(T);Miracles.touch(R,t,t.members.size);R.tid=t.id;let f=0;for(const b of Settle.of(t))if(b.kind==='field'){b.fert=Math.max(.15,(b.fert||.5)-.05*o.intensity);f++}Divine.note(R,'A barrenness lay on the '+t.name+(f?' and their '+f+' fields':'')+'.');return{dur:1.5+.75*o.intensity,tid:t.id,x:t.camp.x,y:t.camp.y,r:8}},
  end(E,R){Miracles.close(this,R,'the empty cradles')}});
MIR({id:'dread',cat:'curse',name:'Dread',icon:'skull',target:'area',radius:true,dom:null,awe:1.4,
  desc:'Fill a place with terror for hours: people there drop their work and flee (again and again while it lasts), the beasts run, and a people that lives through it grows fearful and restless.',
  dur:o=>.3+.2*o.intensity,cost:o=>6+3*o.r+3*o.intensity,cool:1,area:o=>o.r+4,
  apply(R,o,T){Divine.note(R,'A terror with no shape fell on the land.');Divine.witness(R,T.x,T.y,o.r,{wake:1});return{dur:.3+.2*o.intensity,x:T.x,y:T.y,r:o.r}},
  tick(E,sd,R){E.acc=(E.acc||0)+sd;if(E.acc<1.5)return;E.acc=0;const fled=E.fled||(E.fled={});
    for(const p of Divine.peopleNear(E.x,E.y,E.r)){if(p.war||p.state==='carried')continue;const dx=p.x-E.x,dy=p.y-E.y,d=Math.hypot(dx,dy)||1;Folk.set(p,'flee',Math.max(1,Math.min(W.N-2,p.x+dx/d*(E.r+3-d))),Math.max(1,Math.min(W.N-2,p.y+dy/d*(E.r+3-d))));p.run=1;p.fleeWhy='dread';if(!fled[p.id]){fled[p.id]=1;Disaster.hit(R,'fled',1,Folk.tribes.get(p.tribe));Divine.touched(R,p);Miracles.touch(R,Folk.tribes.get(p.tribe))}}
    for(const a of Divine.animalsNear(E.x,E.y,E.r))if(!a.fly)Eco.set(a,'flee',a.x+(a.x-E.x)*2,a.y+(a.y-E.y)*2,1)},
  end(E,R){for(const id in R.civs){const t=Folk.tribes.get(+id);if(t&&R.civs[id].touched&&typeof Statecraft!=='undefined'){Statecraft.mem(t,'commons',-4);const F=Faith.of(t);F.dev=Math.min(1,F.dev+.04)}}Miracles.close(this,R,'a terror with no shape')},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*(E.r+3)))return;const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0)return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;ctx.globalAlpha=.22*k*(.8+.2*Math.sin(vt*5));ctx.fillStyle='#1a0820';ctx.beginPath();ctx.ellipse(x,y,R2,R2/2,0,0,6.283);ctx.fill();ctx.globalAlpha=1}});
MIR({id:'wither',cat:'curse',name:'Withering',icon:'skull',target:'area',radius:true,dom:'forest',awe:1,
  desc:'Wither a land for days: its grass, leaves and fruit die back under a grey blight that lets nothing grow, and some of its trees die.',
  dur:o=>1+.5*o.intensity,cost:o=>8+3*o.r+4*o.intensity,cool:1.5,area:o=>o.r+3,
  apply(R,o,T){const z=Disaster.zone('wither',T.x,T.y,o.r,1+.5*o.intensity,{rid:R.id,i:o.intensity});const N=W.N;let tr=0,n=0;
    for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const i=y*N+x;if(!Env.Gc[i]&&!Env.Bc[i])continue;Env.G[i]*=.3;Env.B[i]*=.5;Env.F[i]*=.2;n++;
      const a=W.veg&&W.veg.cell[i];if(a)for(const q of a.slice())if(Math.random()<.12*o.intensity){Settle.fell(q);tr++}}
    Disaster.hit(R,'withered',n);if(tr)Disaster.hit(R,'trees',tr);for(const b of Disaster.build(T.x,T.y,o.r))if(b.kind==='field')Miracles.touch(R,Folk.tribes.get(b.tribe));
    Divine.note(R,'The land withered over '+n+' places'+(tr?' and '+tr+' trees died':'')+'.');Divine.witness(R,T.x,T.y,o.r);return{dur:1+.5*o.intensity,x:T.x,y:T.y,r:o.r}},
  end(E,R){Miracles.close(this,R,'the land withering')}});
MIR({id:'drive',cat:'curse',name:'Drive out the beasts',icon:'skull',target:'area',radius:true,dom:'beast',awe:.7,
  desc:'Drive the animals out of a land and keep them out for days: the game a people hunts is gone from round them, and the herds feed elsewhere.',
  dur:o=>1+.5*o.intensity,cost:o=>6+3*o.r+3*o.intensity,cool:1,area:o=>o.r*2+4,
  apply(R,o,T){const n=Divine.animalsNear(T.x,T.y,o.r).filter(a=>!a.fly).length;Divine.note(R,n?'The beasts grew restless and began to leave the land ('+n+' were there).':'The land turned hostile to beasts: none that comes will stay.');for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-T.x,t.camp.y-T.y)<o.r+6)Miracles.touch(R,t);return{dur:1+.5*o.intensity,x:T.x,y:T.y,r:o.r,n0:n}},
  tick(E,sd,R){E.acc=(E.acc||0)+sd;if(E.acc<1)return;E.acc=0;const gone=E.gone||(E.gone={});for(const a of Divine.animalsNear(E.x,E.y,E.r)){if(a.fly||a.owner)continue;const dx=a.x-E.x,dy=a.y-E.y,d=Math.hypot(dx,dy)||1;Eco.set(a,'flee',a.x+dx/d*(E.r+4-d),a.y+dy/d*(E.r+4-d),1);if(!gone[a.id]){gone[a.id]=1;Disaster.hit(R,'driven')}}},
  end(E,R){const left=Divine.animalsNear(E.x,E.y,E.r).filter(a=>!a.fly).length;Divine.note(R,(E.n0||0)+' animals were in the land when it began; '+left+' are there now.',true);Miracles.close(this,R,'the beasts fleeing their land')}});
MIR({id:'misfortune',cat:'curse',name:'Misfortune',icon:'skull',target:'point',dom:null,awe:.8,
  desc:'Lay ill luck on a settlement for days: accidents wound its workers, its stores spoil, its wood rots, a hearth fire catches a roof, and even its harvests come in poorer.',
  dur:o=>1.5+.75*o.intensity,cost:o=>8+5*o.intensity,cool:1.5,validate:settle,
  apply(R,o,T){const t=Miracles.tribeAt(T);R.tid=t.id;Miracles.touch(R,t);Divine.note(R,'Ill luck settled on '+t.camp.name+'.');return{dur:1.5+.75*o.intensity,tid:t.id,x:t.camp.x,y:t.camp.y,r:8,k:o.intensity}},
  tick(E,sd,R){const t=Folk.tribes.get(E.tid);if(!t)return;if(Math.random()>sd*(.12+.06*E.k)/10)return;   /* one or two mishaps a day */
    const r=Math.random(),ev=s=>{Folk.event(t,s,'tragedy');Divine.note(R,s,true);Disaster.hit(R,'mishaps',1,t)};
    const spoil=()=>{const lost=t.store*.08;t.store-=lost;Disaster.hit(R,'food',Math.round(lost));ev('Part of the stores of the '+t.name+' spoiled.')};   /* whatever else cannot happen just now, food can always spoil */
    if(r<.35){const p=Folk.member(t,p=>!p.dead&&p.age>=14&&p.state!=='sleep').sort(()=>Math.random()-.5)[0];if(p){Disaster.hurt(p,.25+.15*Math.random(),'killed in an accident',R);ev(p.name+' of the '+t.name+' was hurt in an accident.')}else spoil()}
    else if(r<.6){const lost=t.store*.08;t.store-=lost;Disaster.hit(R,'food',Math.round(lost));ev('Part of the stores of the '+t.name+' spoiled.')}
    else if(r<.8){const w=(t.res.wood||0)*.12;t.res.wood=(t.res.wood||0)-w;ev('Rot got into the wood of the '+t.name+'.')}
    else{const b=Settle.of(t).filter(b=>b.done&&b.kind!=='field'&&b.kind!=='bridge'&&!b.abandoned&&Disaster.flam(b)>0)[0];if(b){b.blaze=Math.max(b.blaze||0,.3);b.fireRid=R.id;ev('A hearth fire caught the roof of the '+Disaster.bname(b)+' at '+t.camp.name+'.')}else spoil()}},
  end(E,R){Miracles.close(this,R,'the ill luck that dogged them')}});
MIR({id:'doom',cat:'curse',name:'Doom',icon:'skull',target:'person',dom:'death',awe:1,
  desc:'Curse one person (a ruler, a seer, anyone): for days they sicken and waste, and their people, seeing it, take them for cursed; a cursed ruler loses the trust of the common folk. They may die of it, or live through it.',
  dur:o=>1.5+.75*o.intensity,cost:o=>10+5*o.intensity,cool:1.5,
  validate(T){const e=Divine.entity(T);return e?null:'No one is there.'},
  apply(R,o,T){const p=Divine.entity(T),t=Folk.tribes.get(p.tribe);p.doomR=R.id;p.sick=Math.max(p.sick||0,.6);Divine.touched(R,p);Miracles.touch(R,t);
    const ruler=t&&t.chief===p.id;if(ruler&&typeof Statecraft!=='undefined'){Statecraft.mem(t,'commons',-8);Statecraft.mem(t,'priests',-5)}
    Divine.note(R,p.name+(ruler?', who rules the '+t.name+',':'')+' fell under a shadow.');if(t)Folk.event(t,p.name+(ruler?', the ruler of the '+t.name+',':'')+' fell into a wasting sickness; '+(ruler?'many whispered that the ruler was cursed.':'some said '+(p.sex==='F'?'she':'he')+' was cursed.'),'faith');return{dur:1.5+.75*o.intensity,pid:p.id,k:o.intensity,targets:[{type:'person',id:p.id}]}},
  tick(E,sd,R){const p=Folk.byId.get(E.pid);if(!p||p.dead)return;p.hp-=sd/DAY*(.12+.06*E.k);if(p.sick<.3)p.sick=.5;if(p.hp<=0){Folk.die(p,'wasted away under a curse');if(p.dead)Disaster.hit(R,'killed',1,Folk.tribes.get(p.tribe))}},
  end(E,R){const p=Folk.byId.get(E.pid)||Folk.past&&Folk.past.get(E.pid);if(p&&!p.dead){p.doomR=0;Divine.note(R,p.name+' lived through the curse.',true)}else Divine.note(R,(p?p.name:'They')+' did not live through it.',true);Miracles.close(this,R,'the curse on '+(p?p.name:'one of them'))},
  draw(E,pc){const p=Folk.byId.get(E.pid);if(!p||p.dead||!Iso.on(p.x,p.y,pc*3))return;const x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y)-pc*.6,R2=pc*.6;ctx.globalAlpha=.35;ctx.fillStyle='#2a0a30';ctx.beginPath();ctx.arc(x,y,R2,0,6.283);ctx.fill();ctx.globalAlpha=1}});
/* ======================= the hooks: where the rest of the game feels them ======================= */
DISASTER_ZONES.wither={name:'Withering',wx:'clear',dT:0,veg:.05,thirst:1.1,move:1,dry:1.3};
/* children: Faith.mod('fertility') is the conception chance of people.js; sickness: Faith.mod('sick') */
{const M0=Faith.mod;Faith.mod=function(t,k){const v=M0.apply(this,arguments);if(!t||!t.id)return v;if(k==='fertility')return v*Miracles.fertMul(t);if(k==='sick')return v*Miracles.sickMul(t);return v}}
/* a protected settlement: disasters do a fifth of their harm, sickness hardly gets in, its fighters stand stronger */
const wardHit=E=>{const R=Divine.rec(E.rid);if(R)Disaster.hit(R,'warded',1,Folk.tribes.get(E.tid))};
{const D0=Disaster.damage;Disaster.damage=function(b,v){const E=b&&v>0&&Miracles.wardAt(b.x,b.y);if(E){arguments[1]=v*.2;wardHit(E)}return D0.apply(this,arguments)}}
{const H0=Disaster.hurt;Disaster.hurt=function(e,v){const E=e&&!e.spId&&v>0&&Miracles.wardAt(e.x,e.y);if(E){arguments[1]=v*.2;if(!e.wardT||W.time-e.wardT>DAY*.2){e.wardT=W.time;wardHit(E)}}return H0.apply(this,arguments)}}
{const I0=Plague.infect;Plague.infect=function(p,O,from){if(p&&from&&Miracles.wardAt(p.x,p.y)&&Math.random()<.8)return false;return I0.apply(this,arguments)}}
{const P0=War.power;War.power=function(t){const v=P0.apply(this,arguments);return t&&Miracles.of(t,'ward')?v*1.3:v}}
/* a death turned away */
{const D0=Folk.die;Folk.die=function(p,cause){if(p&&!p.dead&&p.shieldN>0&&!/old age/.test(cause||'')){const R=Divine.rec(p.shieldR);p.shieldN--;p.hp=.25;p.bleed=0;p.hunger=Math.min(p.hunger,.5);p.thirst=Math.min(p.thirst,.5);p.warmth=Math.max(p.warmth||0,.5);if(p.sick&&cause&&/fever|cough|flux|pox|plague|sick/.test(cause)){p.sick=0;if(p.plague)Plague.recover(p)}
    const t=Folk.tribes.get(p.tribe),s=p.name+' should have '+(cause==='starvation'?'starved':cause==='thirst'?'died of thirst':cause==='cold'?'frozen':'died ('+cause+')')+', but lived, as if some hand had held '+(p.sex==='F'?'her':'him')+' back.';Folk.note(p,'Lived when death came for '+(p.sex==='F'?'her':'him'));if(t)Folk.event(t,s,'faith');if(R){Divine.note(R,s,true);Disaster.hit(R,'spared',1,t)}return}
  return D0.apply(this,arguments)}}
/* the plague the curse sent: its dead are the curse's */
{const D0=Plague.died;Plague.died=function(p,t){const O=this.get(p.plague);const r=D0.apply(this,arguments);if(O&&O.rid){const R=Divine.rec(O.rid);if(R)Disaster.hit(R,'killed',1,t)}return r}}
{const I0=Plague.infect;Plague.infect=function(p,O){const r=I0.apply(this,arguments);if(r&&O&&O.rid){const R=Divine.rec(O.rid);if(R)Disaster.hit(R,'sickened',1,Folk.tribes.get(p.tribe))}return r}}
/* children conceived during a blessing of children (or a barrenness): people.js notes each new pregnancy */
{const N0=Folk.note;Folk.note=function(p,text){if(text==='Is expecting a child'&&p){const t=Folk.tribes.get(p.tribe),E=t&&Miracles.index().T[t.id],B=E&&(E.fertility||E.barren);if(B){const R=Divine.rec(B.rid);if(R)Disaster.hit(R,'conceived',1,t)}}return N0.apply(this,arguments)}}
/* births during a blessing of children or of the herds */
DV.on('personBorn',(c,m)=>{if(!m)return;const t=Folk.tribes.get(m.tribe);if(!t)return;const E=Miracles.index().T[t.id];const B=E&&(E.fertility||E.barren);if(B){const R=Divine.rec(B.rid);if(R)Disaster.hit(R,'born',1,t)}});
DV.on('animalBorn',(c,m)=>{if(!m)return;const E=Miracles.at(m.x,m.y,'herds');if(E){const R=Divine.rec(E.rid);if(R)Disaster.hit(R,'born')}});
/* springs are fresh water (the nearest water moves to them), and heal */
DV.on('simStep',sd=>{Miracles.sAcc=(Miracles.sAcc||0)+sd;if(Miracles.sAcc>=1){const d=Miracles.sAcc;Miracles.sAcc=0;Miracles.springStep(d)}});
DV.on('worldBuilt',()=>{Miracles.springs=[];Miracles.idx=null});
{const S0=Divine.save,L0=Divine.load;Divine.save=function(){const o=S0.apply(this,arguments);o.springs=JSON.parse(JSON.stringify(Miracles.springs));return o};Divine.load=function(S){const r=L0.apply(this,arguments);Miracles.springs=Array.isArray(S&&S.springs)?S.springs:[];Miracles.idx=null;if(Miracles.springs.length&&Env.waterField)Env.waterField();return r}}
/* how each kind of deed looks to the peoples (influence.js): the subtle ones mostly pass for luck */
Object.assign(DIVINE_NATURE,{regrow:{kind:'help',u:.55},enrich:{kind:'help',u:.3},herds:{kind:'help',u:.35},green:{kind:'help',u:.75},light:{kind:'help',u:1},fertility:{kind:'help',u:.25},spring:{kind:'help',u:.95},
  harvest:{kind:'help',u:.3},ward:{kind:'help',u:.8},cleanse:{kind:'help',u:.85},renewal:{kind:'help',u:.65},shield:{kind:'help',u:.9},
  plague_curse:{kind:'harm',u:.25},blight:{kind:'harm',u:.3},barren:{kind:'harm',u:.2},dread:{kind:'harm',u:.75},wither:{kind:'harm',u:.6},drive:{kind:'harm',u:.4},misfortune:{kind:'harm',u:.3},doom:{kind:'harm',u:.5}});
/* a blessing that leaves no losses still weighs, by how many it reached (influence.js weigh) */
{const W0=Influence.weigh;Influence.weigh=function(R,d,t,c,kind){const v=W0.apply(this,arguments);const D=(R.tribes&&R.tribes[t.id])||{};
  if(kind==='help'){const g=(D.healed||0)*.6+(D.cured||0)*.6+(D.spared||0)*2+(D.conceived||0)*.4+(D.born||0)*.5+(D.enriched||0)*.2;return Math.min(5,Math.max(v,g?.3+g:v))}
  if(kind==='harm'){const h=(D.sickened||0)*.3+(D.mishaps||0)*.4+(D.fled||0)*.08;return Math.min(6,v+h)}return v}}

;
