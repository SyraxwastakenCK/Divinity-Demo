/* ---- src/content/divine_disasters.js ---- */
'use strict';
/* ===== Phase 4.2: the powers of Destruction & Catastrophe =====
   Each acts through the disaster simulation (src/sim/disaster.js) and the existing world: weather, fire, buildings,
   fields, terrain, the volcano system, the fallen star of the Wonders. Each keeps an effect open while its
   consequences play out, then closes its record with what really happened (Disaster.hit counts) and lets the peoples
   who saw it or suffered it react (Divine.react). */
const DD={
  /* what came of it, in words, from the counts */
  sum(R){const D=R.dmg||{},L=[],n=(k,one,many)=>{const v=Math.round(D[k]||0);if(v)L.push(v+' '+(v===1?one:many))};
    n('killed','person killed','people killed');n('hurt','hurt','hurt');n('animals','animal killed','animals killed');n('ruined','building destroyed','buildings destroyed');n('damaged','building damaged','buildings damaged');
    n('fields','field lost','fields lost');n('trees','tree lost','trees lost');n('cells','place burned','places burned');n('flooded','place flooded','places flooded');n('crack','cell of ground split','cells of ground split');
    n('walls','stretch of wall thrown down','stretches of wall thrown down');n('saved','building saved from the fire','buildings saved from the fire');n('food','meal of stores lost','meals of stores lost');
    return L.length?L.join(', ')+'.':'No harm was done.'},
  /* the peoples who saw it or suffered it remember it */
  react(d,R,what){Divine.react(R,d,{why:t=>what+' near '+t.camp.name,text:(t,c)=>{const ls=c.touched?DD.sum({dmg:DD.byTribe(R,t)}):'',harm=ls&&ls!=='No harm was done.'?' Their losses: '+ls:'';   /* no empty loss lists */
    return c.touched?'The '+t.name+' were struck by '+what+' near '+t.camp.name+'.'+harm:c.witnesses?c.witnesses+' of the '+t.name+' saw '+what+' near '+t.camp.name+'.':null}})},
  /* the losses of one tribe: counted from its chronicle markers kept on the record */
  byTribe(R,t){return(R.tribes&&R.tribes[t.id])||{}},
  close(d,R,what){Divine.note(R,DD.sum(R),true);this.react(d,R,what)},
  area:(base,per)=>o=>base+per*o.r,
};
const watch=(d)=>({dur:d});   /* an effect that stays open while the consequences play out */

Divine.add({id:'lightning',cat:'ruin',name:'Lightning',icon:'bolt',target:'point',radius:false,intensity:[1,3,2],dom:'storm',awe:1.2,
  desc:'Strike one place with lightning. Whoever stands there is burned or killed; a tree, dry ground or a roof may catch fire, and a fire can spread on its own.',
  dur:.5,cost:o=>3+3*o.intensity,cool:.05,
  apply(R,o,T){Disaster.strike(T.x,T.y,.6+.2*o.intensity,R,'god');Divine.note(R,'Lightning struck the ground'+(R.dmg&&R.dmg.cells?' and set it alight':R.dmg&&R.dmg.roofs?' and set a roof alight':'')+'.');Divine.witness(R,T.x,T.y,4);return watch(.5)},
  end(E,R){DD.close(this,R,'lightning from a clear place in the sky')}});
Divine.add({id:'fire',cat:'ruin',name:'Fire',icon:'flame',target:'area',radius:true,intensity:[1,3,2],dom:'fire',awe:1.3,
  desc:'Set the land alight. Grass, shrubs and trees burn and the fire spreads by itself with the wind, faster in summer and drought, slower in rain; it stops at water and bare rock. People fight it at their houses.',
  dur:1,cost:o=>4+2*o.r+3*o.intensity,cool:.3,
  validate(T,o){let n=0;for(let y=T.y-o.r;y<=T.y+o.r;y++)for(let x=T.x-o.r;x<=T.x+o.r;x++){if(!Disaster.inside(x,y)||(x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;const i=Disaster.idx(x,y);if(Disaster.land(i)&&(Disaster.fuel(i)>.15||Disaster.build(x+.5,y+.5,1).length))n++}return n?null:'Nothing there will burn.'},
  apply(R,o,T){let n=0;for(let y=T.y-o.r;y<=T.y+o.r;y++)for(let x=T.x-o.r;x<=T.x+o.r;x++){if((x-T.x)**2+(y-T.y)**2>o.r*o.r)continue;if(Math.random()<.55&&Disaster.ignite(x,y,.45+.15*o.intensity,R))n++}
    Divine.note(R,'Fire sprang up in '+n+' places at once.');Divine.witness(R,T.x,T.y,o.r);Disaster.flee(T.x,T.y,o.r+3,'fire');return watch(1)},
  end(E,R){const still=[...Disaster.burn.values()].filter(c=>c.rid===R.id).length;if(still)Divine.note(R,'The fire was still burning in '+still+' places.',true);DD.close(this,R,'a fire that sprang up from nothing')}});
Divine.add({id:'quake',cat:'ruin',name:'Earthquake',icon:'quake',target:'area',radius:true,intensity:[1,3,2],dom:'earth',awe:1.6,
  desc:'Shake the earth. Buildings crack or fall (stone ones fall hardest, tents hardly at all), people inside falling houses are crushed, trees topple, and a strong quake splits the ground along a fault. Aftershocks follow for some hours.',
  area:DD.area(4,2),dur:.4,cost:o=>8+6*o.intensity,cool:1,
  apply(R,o,T){const q=Disaster.quake(T.x,T.y,o.r,o.intensity,R);let s='The earth shook: '+q.ruined+' buildings fell, '+q.dmg+' were cracked.';
    if(o.intensity>=2){const c=Disaster.rupture(T.x,T.y,o.r*1.2,o.intensity,R);if(c.n)s+=' The ground split open along '+c.n+' cells.'}
    Divine.note(R,s);Divine.witness(R,T.x,T.y,o.r,{wake:1});return{dur:.4,x:T.x,y:T.y,r:o.r,i:o.intensity,after:o.intensity}},
  tick(E,sd,R){if(E.after>0&&E.t>4&&Math.random()<sd*.04){E.after--;const a=Math.random()*6.283,q=Disaster.quake(E.x+Math.cos(a)*E.r*.3,E.y+Math.sin(a)*E.r*.3,E.r*.6,Math.max(.6,E.i*.45),R);Divine.note(R,'An aftershock: '+q.ruined+' more buildings fell.',true)}},
  end(E,R){DD.close(this,R,'the earth shaking')}});
Divine.add({id:'rupture',cat:'ruin',name:'Ground rupture',icon:'crack',target:'point',radius:false,intensity:[1,3,2],dom:'earth',awe:1.4,
  desc:'Split the ground open along a line through this place: the land drops along the crack (a real change of the terrain: water may follow it), whatever stands on it is damaged, and the ground trembles round it.',
  dur:.1,cost:o=>6+5*o.intensity,cool:.5,
  apply(R,o,T){const c=Disaster.rupture(T.x,T.y,6+3*o.intensity,o.intensity,R);const q=Disaster.quake(T.x,T.y,3+o.intensity,o.intensity*.5,R);
    Divine.note(R,'The ground split along '+c.n+' cells'+(q.ruined?'; '+q.ruined+' buildings fell':'')+'.');Divine.witness(R,T.x,T.y,4,{wake:1});return watch(.1)},
  end(E,R){DD.close(this,R,'the ground splitting open')}});
Divine.add({id:'flood',cat:'ruin',name:'Flood',icon:'wave',target:'area',radius:true,intensity:[1,3,2],dom:'water',awe:1.4,
  desc:'Make the rivers, lakes or sea rise over the low ground round them. Flooded places slow and drown people and animals, spoil crops and stores, damage houses; when the water goes the fields are richer for the silt.',
  area:DD.area(3,2),dur:o=>.4+.3*o.intensity,cost:o=>8+5*o.intensity,cool:1,
  validate(T,o){const N=W.N;for(let y=Math.max(0,T.y-o.r|0);y<=Math.min(N-1,T.y+o.r|0);y++)for(let x=Math.max(0,T.x-o.r|0);x<=Math.min(N-1,T.x+o.r|0);x++){const i=y*N+x;if(W.H[i]<W.sea||W.R[i])return null}return'There is no river, lake or sea there to rise.'},
  apply(R,o,T){const n=Disaster.floodArea(T.x,T.y,o.r,.008+.01*o.intensity,.4+.3*o.intensity,R);Disaster.hit(R,'flooded',n);Divine.note(R,n?'The water rose over '+n+' places of low ground.':'The water rose, but the banks held.');
    Divine.witness(R,T.x,T.y,o.r);return watch(.4+.3*o.intensity+.05)},
  end(E,R){DD.close(this,R,'the water rising over the land')}});
Divine.add({id:'storm',cat:'ruin',name:'Severe storm',icon:'storm',target:'area',radius:true,intensity:[1,3,2],dom:'storm',awe:1.3,
  desc:'Raise a storm over this land: rain and wind (people and animals take shelter and move slowly), lightning that can start fires, roofs and tents torn, trees thrown down; rain puts fires out; a strong, long storm floods the low ground.',
  area:DD.area(5,3),dur:o=>.3+.25*o.intensity,cost:o=>6+5*o.intensity,cool:.6,
  apply(R,o,T){Disaster.zone('storm',T.x,T.y,o.r,.3+.25*o.intensity,{rid:R.id,i:o.intensity});Divine.note(R,'Black clouds gathered and a storm broke.');Divine.witness(R,T.x,T.y,o.r,{wake:1});return watch(.3+.25*o.intensity)},
  end(E,R){DD.close(this,R,'a storm out of a clear sky')}});
Divine.add({id:'drought',cat:'ruin',name:'Drought',icon:'sun',target:'area',radius:true,intensity:[1,3,2],dom:'sky',awe:1.1,
  desc:'Hold back the rain from this land for days. Plants wither, the smaller rivers dry up (a strong drought dries them all), so the nearest water moves away; crops fail, people and animals thirst, and fires catch and spread easily.',
  area:DD.area(8,4),dur:o=>2+2*o.intensity,cost:o=>10+7*o.intensity,cool:2,
  apply(R,o,T){Disaster.zone('drought',T.x,T.y,o.r,2+2*o.intensity,{rid:R.id,i:o.intensity});const dr=Disaster.dryR?Disaster.dryR.size:0;Disaster.hit(R,'riversDry',dr);
    Divine.note(R,'The rain stopped and the land began to dry'+(dr?': '+dr+' stretches of river ran dry':'')+'.');Divine.witness(R,T.x,T.y,o.r);return watch(2+2*o.intensity)},
  end(E,R){DD.close(this,R,'a drought')}});
Divine.add({id:'cold',cat:'ruin',name:'Extreme cold',icon:'snow',target:'area',radius:true,intensity:[1,3,2],dom:'winter',awe:1.2,
  desc:'Bring a deep cold over this land: snow and frost whatever the season. People lose warmth away from fire and shelter, animals that cannot bear cold move away or die, growing crops freeze.',
  area:DD.area(6,3),dur:o=>.8+.6*o.intensity,cost:o=>8+6*o.intensity,cool:1.5,
  apply(R,o,T){Disaster.zone('cold',T.x,T.y,o.r,.8+.6*o.intensity,{rid:R.id,i:o.intensity});Divine.note(R,'A bitter cold fell and snow drove across the land.');Divine.witness(R,T.x,T.y,o.r);return watch(.8+.6*o.intensity)},
  end(E,R){DD.close(this,R,'a cold that came out of season')}});
Divine.add({id:'meteor',cat:'ruin',name:'Falling star',icon:'meteor',target:'point',radius:false,intensity:[1,3,2],dom:'sky',awe:2,
  desc:'Bring a star down from the sky. It leaves a crater (the land itself is changed), destroys everything where it strikes, kills or wounds the living round it, sets the land alight and shakes the earth. The fallen star stays, and a people may come to build round it.',
  dur:.1,cost:o=>18+14*o.intensity,cool:2,
  validate(T){return Disaster.land(Disaster.idx(T.x,T.y))?null:'It would fall into the water.'},
  apply(R,o,T){if(typeof Wonders!=='undefined')Wonders.fall={x:T.x,y:T.y,t0:vt};Divine.note(R,'A star came down out of the sky.');Divine.witness(R,T.x,T.y,10,{wake:1});return{delay:1.3/DAY,dur:.1,x:T.x,y:T.y,i:o.intensity}},
  begin(E,R){Disaster.impact(E.x,E.y,E.i,R)},
  end(E,R){DD.close(this,R,'a star falling out of the sky')}});
Divine.add({id:'volcano',cat:'ruin',name:'Eruption',icon:'volcano',target:'point',radius:false,intensity:[1,3,2],dom:'fire',awe:1.8,
  desc:'Wake a volcano (one already in the world: raise one first with the Terrain volcano tool). Lava runs down its slopes, burning and swallowing whatever is in its way, ash falls over the country round it, withering plants and crops, and the people flee.',
  dur:o=>.3+.2*o.intensity,cost:o=>12+9*o.intensity,cool:1.5,
  pick(T){let best=null,bd=14*14;for(const v of W.vol||[]){const d=(v[0]+.5-T.x)**2+(v[1]+.5-T.y)**2;if(d<bd){bd=d;best=v}}return best},
  validate(T){return this.pick(T)?null:'There is no volcano near. Raise one with the Terrain volcano tool first.'},
  apply(R,o,T){const v=this.pick(T),q=Disaster.erupt(v,o.intensity,R);R.x=v[0]+.5;R.y=v[1]+.5;const I=o.intensity;
    Divine.note(R,(q.slept?'The sleeping mountain woke: ':'The mountain erupted: ')+'lava ran down '+q.cells+' cells of its slopes and ash began to fall.');Divine.witness(R,R.x,R.y,q.ar,{wake:1});
    return{dur:.3+.2*I,v:[v[0],v[1]],next:6}},
  tick(E,sd){E.next-=sd;if(E.next<=0){E.next=8+Math.random()*6;const v=(W.vol||[]).find(q=>q[0]===E.v[0]&&q[1]===E.v[1]);if(v&&typeof Volcano!=='undefined')Volcano.erupt(v)}},
  end(E,R){DD.close(this,R,'the burning mountain')}});

;
