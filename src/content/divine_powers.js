/* ---- src/content/divine_powers.js ---- */
'use strict';
/* ===== Phase 4.1 reference powers (the framework is src/sim/divine.js) =====
   Three powers that exercise every part of the pipeline: one creature (Heal), an area (Healing light), a place with
   a lasting sign and a delayed reaction (Divine sign). The other categories are filled in from Phase 4.2 on.
   A power: {id, cat, name, desc, target:'person'|'animal'|'creature'|'point'|'area', radius:bool, intensity:[min,max,default],
   cost:number|fn(o), cool:days|fn(o), dur (days, for the panel), awe (how strongly it is felt), dom (faith domain),
   validate(T,o) -> reason|null, apply(R,o,T) -> effect|null, begin/tick/end(E,dt,R), draw(E,pc)} */

/* ---- healing: shared by Heal and Healing light. It is not instant: wounds close and fever breaks over hours ---- */
const DivineHeal={
  hurt(e){if(!e||e.dead)return false;return e.hp<.97||(e.bleed||0)>.01||!!e.sick},
  what(e){return e.sick?(e.plague&&typeof Plague!=='undefined'?Plague.cause(e):'fever'):(e.bleed||0)>.01?'bleeding wounds':'wounds'},
  start(R,E,targets){E.targets=targets.map(e=>({type:e.spId?'animal':'person',id:e.id,hp0:e.hp,sick0:+(e.sick||0)}));
    for(const e of targets){Divine.touched(R,e);if(!e.spId){const t=Folk.tribes.get(e.tribe);if(t)Divine.civ(R,t,'touched')}}},
  tick(E,sd){const k=sd/(E.dur*DAY);for(const T of E.targets){const e=Divine.entity(T);if(!e){T.lost=1;continue}
      e.hp=Math.min(1,e.hp+E.amt*k);e.bleed=Math.max(0,(e.bleed||0)-k*1.5);if(e.hurtBy&&e.bleed<=0&&!e.spId)e.hurtBy=null;
      if(e.sick){if(e.spId){if(E.t>E.dur*DAY*.5)e.sick=0}else{e.sick=Math.max(0,e.sick-E.cure*k);if(e.sick<=0){e.sick=0;if(e.plague&&typeof Plague!=='undefined')Plague.recover(e)}}}
      if(Math.random()<sd*3&&typeof FX!=='undefined'&&typeof Iso!=='undefined'&&Iso.on(e.x,e.y,60))FX.hot(e.x+(Math.random()-.5)*.5,e.y+(Math.random()-.5)*.3,.2+Math.random()*.5,{vh:.5+Math.random()*.4,g:-.1,life:1.4,r:.04,col:'#ffe6a0',streak:0})}},
  /* what came of it, for the record */
  result(E){let healed=0,cured=0,died=0;const names=[];for(const T of E.targets){const e=T.type==='person'?Folk.byId.get(T.id)||Folk.past&&Folk.past.get(T.id):Eco.byId.get(T.id);
      if(!e||e.dead){died++;continue}if(e.hp>T.hp0+.05||T.hp0>=.97)healed++;if(T.sick0&&!e.sick)cured++;if(names.length<3)names.push(e.name||(e.sp&&e.sp.name)||e.spId)
      if(T.type==='person')Folk.note(e,'Was healed by a light no one could explain')}return{healed,cured,died,names}},
};
Divine.add({id:'heal',cat:'life',name:'Heal',icon:'hand',target:'creature',radius:false,intensity:[1,3,2],
  desc:'Lay a healing light on one person or animal. Wounds close, bleeding stops and fever breaks over a few hours; stronger healing works deeper.',
  dur:.25,cost:o=>5+5*o.intensity,cool:.15,awe:1,dom:null,
  validate(T){const e=Divine.entity(T);if(!e)return'No one is there.';if(!DivineHeal.hurt(e))return(e.name||'That creature')+' is already whole.';return null},
  apply(R,o,T){const e=Divine.entity(T),E={dur:.25,amt:.3+.25*o.intensity,cure:.6*o.intensity};DivineHeal.start(R,E,[e]);
    Divine.note(R,'A warm light settled on '+(e.name||T.name)+', who suffered from '+DivineHeal.what(e)+'.');E.seen=Divine.witness(R,e.x,e.y,0).seen;return E},
  tick(E,sd){DivineHeal.tick(E,sd)},
  end(E,R){const r=DivineHeal.result(E),T=E.targets[0],e=Divine.entity(T);
    Divine.note(R,r.died?R.target.name+' died before the healing was done.':R.target.name+(r.cured?' was cured':' was healed')+(e?' (health '+Math.round(T.hp0*100)+'% to '+Math.round(e.hp*100)+'%).':'.'),true);
    if(T.type==='person'&&e)Divine.react(R,this,{why:()=>e.name+' was healed by a light from nowhere',text:(t,c)=>{const own=e.tribe===t.id;
      return own?e.name+' of the '+t.name+' was healed by a light that came from nowhere'+(r.cured?', and the fever left '+(e.sex==='F'?'her':'him'):'')+'.':c.witnesses?'Some of the '+t.name+' saw a stranger healed by a light from nowhere.':null}})},
  draw(E,pc){const T=E.targets[0],e=Divine.entity(T);if(!e||!Iso.on(e.x,e.y,pc*3))return;const k=Math.min(1,E.t/4,(E.dur*DAY-E.t)/4);if(k<=0)return;
    const x=Iso.sx(e.x,e.y),y=Iso.sy(e.x,e.y)-pc*.5,R2=pc*(.9+.1*Math.sin(vt*3));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.55*k;ctx.drawImage(Light.glowSprite('#ffe2a0'),x-R2,y-R2*1.3,R2*2,R2*2.6);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'},
});
Divine.add({id:'heal_area',cat:'life',name:'Healing light',icon:'sun',target:'area',radius:true,intensity:[1,3,1],
  desc:'Pour healing over a whole place: every wounded or sick person and animal under it mends over a few hours. The wider and stronger, the dearer.',
  dur:.3,cost:o=>6+3*o.r*o.intensity,cool:1,awe:1.3,dom:'sun',
  count(T,o){return Divine.peopleNear(T.x,T.y,o.r+.5).filter(DivineHeal.hurt).length+Divine.animalsNear(T.x,T.y,o.r+.5).filter(DivineHeal.hurt).length},countLabel:'wounded or sick',
  validate(T,o){return this.count(T,o)?null:'No one there is wounded or sick.'},
  apply(R,o,T){const L=[...Divine.peopleNear(T.x,T.y,o.r+.5),...Divine.animalsNear(T.x,T.y,o.r+.5)].filter(DivineHeal.hurt).slice(0,80),E={dur:.3,amt:.2+.15*o.intensity,cure:.4*o.intensity,x:T.x,y:T.y,r:o.r};
    DivineHeal.start(R,E,L);const np=L.filter(e=>!e.spId).length;Divine.note(R,'A wide light fell on the land: '+np+' people and '+(L.length-np)+' animals lay under it, wounded or sick.');E.seen=Divine.witness(R,T.x,T.y,o.r).seen;return E},
  tick(E,sd){DivineHeal.tick(E,sd)},
  end(E,R){const r=DivineHeal.result(E);Divine.note(R,r.healed+' were healed'+(r.cured?', '+r.cured+' cured of sickness':'')+(r.died?'; '+r.died+' died all the same':'')+'.',true);
    Divine.react(R,this,{why:()=>'a light fell from the sky and the sick rose up',text:(t,c)=>c.touched?'A light fell on the land by '+t.camp.name+' and '+c.touched+' of the '+t.name+' who were wounded or sick rose up healed.':c.witnesses?'The '+t.name+' saw a light fall from the sky near '+t.camp.name+'.':null})},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*(E.r+3)))return;const k=Math.min(1,E.t/4,(E.dur*DAY-E.t)/4);if(k<=0)return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),R2=(E.r+.6)*pc*ISO_C;
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.32*k;ctx.drawImage(Light.glowSprite('#ffe8b0'),x-R2*1.15,y-R2*.6,R2*2.3,R2*1.2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(Math.random()<.6)FX.hot(E.x+(Math.random()-.5)*E.r*1.6,E.y+(Math.random()-.5)*E.r*1.6,.1,{vh:.8+Math.random()*.6,g:-.05,life:1.8,r:.04,col:'#fff0c0',streak:0})},
});
Divine.add({id:'sign',cat:'presence',name:'Divine sign',icon:'eye',target:'point',radius:false,intensity:[1,3,1],
  desc:'Raise a pillar of light over a place for some hours; the stronger, the longer and the farther it is seen. Everyone within sight sees it, the curious come to look, and afterwards each people makes of it what its faith allows.',
  dur:o=>.25*o.intensity+.1,cost:o=>8*o.intensity,cool:.5,awe:1.6,dom:'sky',
  apply(R,o,T){const E={dur:.25*o.intensity+.1,x:T.x,y:T.y,drawn:0};Divine.note(R,'A pillar of light rose over the land.');E.sight=4*o.intensity;E.seen=Divine.witness(R,T.x,T.y,1+E.sight,{wake:o.intensity>=3}).seen;return E},
  tick(E,sd,R){E.scan=(E.scan||0)+sd;if(E.scan<1)return;E.scan=0;const w=Divine.witness(R,E.x,E.y,1+(E.sight||0),{seen:E.seen,wake:R.intensity>=3});E.seen=w.seen;
    /* the curious go to look: idle grown-ups who can see it, a few from each people */
    const by={};for(const p of Divine.peopleNear(E.x,E.y,Divine.SIGHT)){if(p.age<12||p.war||p.trade||p.refuge||!/^(idle|chat|roam|tend|play)$/.test(p.state))continue;by[p.tribe]=(by[p.tribe]||0)+1;if(by[p.tribe]>4||p.goneLook===R.id)continue;
      const a=Math.random()*6.283;Folk.set(p,'roam',E.x+Math.cos(a)*1.8,E.y+Math.sin(a)*1.4);p.commit=20;p.goneLook=R.id;E.drawn++}},
  end(E,R){const n=E.seen.length;Divine.note(R,'The light faded. '+n+' people had seen it'+(E.drawn?', '+E.drawn+' of them came close to look':'')+'.',true);
    Divine.react(R,this,{why:(t)=>'a pillar of light stood over the land near '+t.camp.name,text:(t,c)=>c.witnesses?c.witnesses+' of the '+t.name+' saw a pillar of light stand over the land near '+t.camp.name+' for hours, and could not say what it meant.':null})},
  draw(E,pc){if(!Iso.on(E.x,E.y,pc*12))return;const k=Math.min(1,E.t/3,(E.dur*DAY-E.t)/3);if(k<=0)return;const x=Iso.sx(E.x,E.y),y=Iso.sy(E.x,E.y),H=pc*14,w=pc*(.55+.08*Math.sin(vt*2.3));
    ctx.globalCompositeOperation='lighter';const g=ctx.createLinearGradient(0,y-H,0,y);g.addColorStop(0,'rgba(255,244,210,0)');g.addColorStop(.3,'rgba(255,240,200,.7)');g.addColorStop(1,'rgba(255,236,190,1)');
    ctx.fillStyle=g;ctx.globalAlpha=.35*k;ctx.fillRect(x-w*1.6,y-H,w*3.2,H);ctx.globalAlpha=.9*k;ctx.fillRect(x-w/2,y-H,w,H);ctx.globalAlpha=k;ctx.fillRect(x-w*.15,y-H,w*.3,H);ctx.globalAlpha=.9*k;const R2=pc*2.6;ctx.drawImage(Light.glowSprite('#fff0c8'),x-R2,y-R2*.55,R2*2,R2*1.1);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';if(Math.random()<.4)FX.hot(E.x+(Math.random()-.5)*.6,E.y+(Math.random()-.5)*.4,.3,{vh:3+Math.random()*2,g:-.2,life:2.5,r:.04,col:'#fff4d0',streak:0})},
});

;
