/* ---- src/content/world_events.js ---- */
'use strict';
/* ===== Phase 4.3: the kinds of world event (the engine and the detectors: src/sim/events.js) =====
   Each kind: cat, name, dom (the faith domain a people reads it through; dom2 a second), what(E) (how a people
   speaks of it), cool (years before the same kind may come again in the same place), max (most at once), instant
   (resolved the moment it happens: an event the peoples' own systems made), obs (recorded, not made, here),
   begin(E,o) (it acts on the world), tick(E,dt), over(E) (resolved?), end(E,why), resume(E) (after loading). */
const WE=(id,o)=>{WORLD_EVENTS[id]=Object.assign({id},o)};
/* the zones of the 4.2 disaster simulation, held open while the event lasts */
const WEzone=(E)=>Disaster.zones.find(z=>z.rid===E.id);
const WEherd=(x,y,r)=>{const L=[];for(const a of Divine.animalsNear(x,y,r))if(!a.fly&&a.sp&&a.sp.diet!=='carnivore'&&L.length<300)L.push(a.id);return L};
/* the herds leave a stricken land: counted at the start and the end; the dead are counted apart */
const WEleave=(E)=>{const ids=E.data.herd||[],a0=ids.length;if(a0<12)return;let gone=0,died=0;for(const id of ids){const a=Eco.byId.get(id);if(!a||a.dead){died++;continue}if(Math.hypot(a.x-E.x,a.y-E.y)>E.r+2)gone++}E.data.left=gone;E.data.died=died;if(gone>=a0*.35&&gone>=8)
  WorldEvents.add('animal_migration',{name:'The herds leave the '+E.name.toLowerCase(),x:E.x,y:E.y,r:E.r,sev:gone>=30?2:1,parent:E.id,force:1,cool:0,data:{gone},cause:gone+' of the '+a0+' grazing and browsing animals that were there when '+E.name.toLowerCase()+' began had moved out of the land'+(died?', and '+died+' had died':'')+'.'})};
/* ---------------- NATURAL ---------------- */
WE('drought',{cat:'natural',name:'Drought',dom:'sun',dom2:'sky',cool:1.5,what:()=>'the drought',memo:()=>'the year the rains failed',
  begin(E){const z=Disaster.zone('drought',E.x,E.y,E.r,40,{rid:E.id,i:Math.min(3,E.sev)});E.data.herd=WEherd(E.x,E.y,E.r);const dr=Disaster.dryR?Disaster.dryR.size:0;if(dr)Disaster.hit(E,'riversDry',dr);
    Divine.note(E,'The land dried'+(dr?' and '+dr+' stretches of the smaller rivers ran dry':'')+'.')},
  tick(E){const C=WorldEvents.clim;if(!C)return;const R=(E.data.regions||[]).map(i=>C.R[i]).filter(Boolean);if(!R.length)return;const ra=R.reduce((a,g)=>a+g.ra,0)/R.length;E.data.ra=ra;
    const sev=ra<-.28?3:ra<-.2?2:1;if(sev>E.sev){E.sev=sev;const z=WEzone(E);if(z){z.i=sev;z.w.dT=DISASTER_ZONES.drought.dT*(.6+.2*sev)}Divine.note(E,'The drought grew worse.',true)}},
  over(E){const z=WEzone(E);if(!z)return true;return W.time-E.start>DAY*1.5&&(E.data.ra==null?-1:E.data.ra)>-.06||W.time-E.start>DAY*8},
  end(E){const z=WEzone(E);if(z)Disaster.zoneEnd(z);WEleave(E)}});
WE('flood',{cat:'natural',name:'Flood',dom:'water',dom2:'storm',cool:1.5,what:()=>'the flood',memo:()=>'the year the river rose',
  begin(E){const N=W.N;let best=null,bd=1e9;for(let y=Math.max(1,E.y-E.r|0);y<=Math.min(N-2,E.y+E.r|0);y++)for(let x=Math.max(1,E.x-E.r|0);x<=Math.min(N-2,E.x+E.r|0);x++){const i=y*N+x;if(!W.R[i])continue;const d=Math.hypot(x-E.x,y-E.y);if(d<bd){bd=d;best=[x+.5,y+.5]}}
    if(!best){E.data.none=1;return}E.x=best[0];E.y=best[1];const days=.4+.25*E.sev,n=Disaster.floodArea(E.x,E.y,E.r,.006+.004*E.sev,days,E);E.data.until=W.time+days*DAY+DAY*.05;E.data.n=n;Disaster.hit(E,'flooded',n);if(!n)E.data.none=1;
    Divine.note(E,n?'The water rose over '+n+' places of low ground.':'The banks held.')},
  over(E){return E.data.none||W.time>=E.data.until}});
WE('fire',{cat:'natural',name:'Wildfire',dom:'fire',dom2:'forest',cool:.5,what:()=>'the fire in the woods',memo:()=>'the great fire',
  begin(E){const x=E.x,y=E.y;if(E.data.wx==='storm')Disaster.strike(x,y,1,E,'storm');let n=Disaster.burn.size;for(let k=0;k<4;k++)Disaster.ignite(x+(Math.random()-.5)*2,y+(Math.random()-.5)*2,.7,E);E.data.herd=WEherd(x,y,10);
    if(E.data.human){const t=Folk.tribes.get(E.data.human);if(t)Folk.event(t,'A fire from the hearths of '+t.camp.name+' got away into the dry land.','tragedy')}},
  tick(E){let n=0,sx=0,sy=0,far=0;for(const[i,c]of Disaster.burn)if(c.rid===E.id){n++;const x=i%W.N,y=i/W.N|0;sx+=x;sy+=y;far=Math.max(far,Math.hypot(x-E.x,y-E.y))}E.data.now=n;if(n){E.r=Math.max(E.r,far+2)}
    const c=(E.dmg&&E.dmg.cells)||0;const sev=c>400?4:c>150?3:c>40?2:1;if(sev>E.sev)E.sev=sev},
  over(E){return W.time-E.start>DAY*.05&&!E.data.now},
  trivial(E){return(E.dmg.cells||0)<6&&!E.peoples.length&&!(E.dmg.hurt||E.dmg.killed||E.dmg.damaged)},
  end(E){WEleave(E)}});
WE('storm',{cat:'natural',name:'Great storm',dom:'storm',dom2:'sky',cool:1.5,what:()=>'the storm',memo:()=>'the great storm',
  begin(E){Disaster.zone('storm',E.x,E.y,E.r,.3+.25*E.sev,{rid:E.id,i:Math.min(3,E.sev)})},over(E){return!WEzone(E)}});
WE('winter',{cat:'natural',name:'Hard winter',dom:'winter',dom2:'sky',cool:2,what:()=>'the hard winter',memo:()=>'the winter of deep snow',
  begin(E){Disaster.zone('cold',E.x,E.y,E.r,.8+.5*E.sev,{rid:E.id,i:Math.min(3,E.sev)});E.data.herd=WEherd(E.x,E.y,E.r)},over(E){return!WEzone(E)},end(E){WEleave(E)}});
WE('heatwave',{cat:'natural',name:'Heatwave',dom:'sun',cool:1.5,what:()=>'the burning heat',memo:()=>'the summer of fire',
  begin(E){Disaster.zone('heat',E.x,E.y,E.r,.8+.4*E.sev,{rid:E.id,i:Math.min(3,E.sev)});E.data.herd=WEherd(E.x,E.y,E.r)},over(E){return!WEzone(E)},end(E){WEleave(E)}});
WE('rumble',{cat:'natural',name:'The mountain rumbles',dom:'mountain',dom2:'fire',cool:.3,what:()=>'the rumbling of the mountain',toastSev:1,
  begin(E){Disaster.quake(E.x,E.y,4,.4,E);if(typeof FX!=='undefined'&&FX.dust)FX.dust(E.x,E.y,[0,0]);for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-E.x,t.camp.y-E.y)<E.r+20)Folk.event(t,'The mountain near '+t.camp.name+' rumbled and smoked, and the ground trembled.','faith')},
  over(E){return W.time-E.start>DAY*.1}});
WE('eruption',{cat:'natural',name:'Eruption',dom:'fire',dom2:'mountain',cool:.2,many:1,what:()=>'the fire from the mountain',memo:()=>'the day the mountain burned',
  begin(E){const v=(W.vol||[]).find(q=>WorldEvents.vkey(q)===E.data.v);if(!v){E.data.none=1;return}const q=Disaster.erupt(v,E.data.I||1,E);E.r=q.ar;Divine.note(E,(q.slept?'The sleeping mountain woke: ':'The mountain erupted: ')+'lava ran down '+q.cells+' cells of its slopes and ash began to fall.');E.data.next=6;E.data.herd=WEherd(E.x,E.y,E.r)},
  tick(E,dt){E.data.next-=dt;if(E.data.next<=0){E.data.next=8+Math.random()*6;const v=(W.vol||[]).find(q=>WorldEvents.vkey(q)===E.data.v);if(v&&typeof Volcano!=='undefined')Volcano.erupt(v)}},
  over(E){return E.data.none||!WEzone(E)&&W.time-E.start>DAY*.3},end(E){WEleave(E)}});
WE('quake',{cat:'natural',name:'Earthquake',dom:'earth',dom2:'mountain',cool:.3,what:()=>'the shaking of the earth',memo:()=>'the year the earth shook',
  begin(E){const I=E.data.I||1,q=Disaster.quake(E.x,E.y,E.r,I,E);let s='The earth shook: '+q.ruined+' buildings fell, '+q.dmg+' were cracked.';if(I>=2){const c=Disaster.rupture(E.x,E.y,E.r*1.2,I,E);if(c.n)s+=' The ground split open along '+c.n+' cells.'}Divine.note(E,s);E.data.after=I},
  tick(E,dt){if(E.data.after>0&&W.time-E.start>4&&Math.random()<dt*.04){E.data.after--;const a=Math.random()*6.283,q=Disaster.quake(E.x+Math.cos(a)*E.r*.3,E.y+Math.sin(a)*E.r*.3,E.r*.6,Math.max(.6,(E.data.I||1)*.45),E);Divine.note(E,'An aftershock: '+q.ruined+' more buildings fell.',true)}},
  over(E){return W.time-E.start>DAY*.4},
  trivial(E){return E.sev<=1&&!E.peoples.length&&!(E.dmg.damaged||E.dmg.ruined||E.dmg.hurt||E.dmg.killed)}});
WE('impact',{cat:'natural',name:'Falling star',dom:'sky',dom2:'fire',cool:0,many:1,what:()=>'the star that fell',memo:()=>'the day a star fell',
  begin(E){if(typeof Wonders!=='undefined')Wonders.fall={x:E.x,y:E.y,t0:vt};E.data.at=W.time+1.3},
  tick(E){if(!E.data.hit&&W.time>=E.data.at){E.data.hit=1;Disaster.impact(E.x,E.y,E.data.I||1,E)}},over(E){return E.data.hit&&W.time-E.start>DAY*.1}});
/* ---------------- BIOLOGICAL ---------------- */
WE('epidemic',{cat:'biological',name:'Epidemic',dom:'death',obs:1,noInterp:1,toastSev:2,over(E){const O=Plague.list.find(o=>o.weid===E.id);return!O||O.over}});
WE('epizootic',{cat:'biological',name:'Sickness among the beasts',dom:'beast',dom2:'herd',cool:1,toastSev:2,what:E=>'the sickness among the beasts',
  tick(E){let n=0;for(const a of Divine.animalsNear(E.x,E.y,E.r))if(a.sick&&a.spId===E.data.sp)n++;E.data.now=n;E.data.q=n<2?(E.data.q||0)+1:0},over(E){return(E.data.q||0)>=20||W.time-E.start>DAY*6}});
WE('locusts',{cat:'biological',name:'Locust swarm',dom:'earth',dom2:'beast',cool:3,what:()=>'the locusts',memo:()=>'the year of the locusts',
  begin(E){WorldEvents.swarms.push({id:E.id,x:E.x,y:E.y,r:E.r,until:W.time+DAY*(1+.6*E.sev)});E.data.fields=0},
  tick(E,dt){const S=WorldEvents.swarms.find(s=>s.id===E.id);if(!S)return;const[wx,wy]=Disaster.wind;S.x+=(wx*.06+(Math.random()-.5)*.05)*dt;S.y+=(wy*.06+(Math.random()-.5)*.05)*dt;E.x=S.x;E.y=S.y;
    const N=W.N;if(!Disaster.inside(S.x,S.y)||W.H[Disaster.idx(S.x,S.y)]<W.sea||Env.temp(Disaster.idx(S.x,S.y),1)<.3){S.until=0;return}
    const k=Math.pow(.92,dt);for(let y=Math.max(0,S.y-S.r|0);y<=Math.min(N-1,S.y+S.r|0);y++)for(let x=Math.max(0,S.x-S.r|0);x<=Math.min(N-1,S.x+S.r|0);x++){if((x-S.x)**2+(y-S.y)**2>S.r*S.r)continue;const i=y*N+x;Env.G[i]*=k;Env.B[i]*=Math.pow(.96,dt);Env.F[i]*=k}
    for(const b of Disaster.build(S.x,S.y,S.r))if(b.kind==='field'&&(b.stage==='growing'||b.stage==='ripe')&&Math.random()<dt*.08){Disaster.crop(b,'locusts',E);E.data.fields++}
    E.r=S.r},
  over(E){const S=WorldEvents.swarms.find(s=>s.id===E.id);return!S||W.time>=S.until},
  end(E){WorldEvents.swarms=WorldEvents.swarms.filter(s=>s.id!==E.id)}});
WE('animal_migration',{cat:'biological',name:'The herds move',dom:'herd',dom2:'beast',instant:1,toastSev:2,what:()=>'the herds leaving',noInterp:1});
WE('decline',{cat:'biological',name:'A species declines',dom:'beast',instant:1,noArea:1,noInterp:1,toastSev:2});
WE('recovery',{cat:'biological',name:'A species recovers',dom:'beast',instant:1,noArea:1,noInterp:1,toastSev:2});
WE('boom',{cat:'biological',name:'A species multiplies',dom:'beast',instant:1,noArea:1,noInterp:1,toastSev:3});
WE('collapse_eco',{cat:'biological',name:'The land dies',dom:'earth',dom2:'forest',instant:1,toastSev:2,what:()=>'the death of the land'});
/* ---------------- CIVILIZATION (made by the peoples' own systems; famine is found in events.js) ---------------- */
WE('famine',{cat:'civil',name:'Famine',dom:'earth',cool:.5,max:12,many:1,noArea:1,what:()=>'the hunger',memo:()=>'the hungry year',
  end(E){const t=Folk.tribes.get(E.data.tid);if(t)Folk.event(t,'The hunger at '+t.camp.name+' ended'+(E.dmg.starved?'; '+E.dmg.starved+' had starved':'')+'.','famine')}});
WE('war',{cat:'civil',name:'War',obs:1,noInterp:1,toastSev:9,over(E){const w=War.list.find(w=>w.weid===E.id);return!w||!War.live(w)}});
WE('civil_war',{cat:'civil',name:'Civil war',obs:1,noInterp:1,toastSev:2,over(E){const w=War.list.find(w=>w.weid===E.id);return!w||!War.live(w)}});
for(const[id,name,sev]of[['rebellion','Rising',2],['coup','Overthrow',2],['unrest','Unrest',9],['crisis','Economic crisis',2],['dynasty','New dynasty',9],['expansion','A realm grows',9],['migration','Migration',9],['fall','A people falls',2],['founding','New settlement',9]])
  WE(id,{cat:'civil',name,obs:1,instant:1,noInterp:1,toastSev:sev});
/* ---------------- DISCOVERY ---------------- */
for(const[id,name,sev]of[['discovery','Discovery',9],['exchange','Knowledge shared',9],['new_age','A new age',2],['trade_route','Trade route',9]])WE(id,{cat:'discovery',name,obs:1,instant:1,noInterp:1,noArea:1,toastSev:sev});
/* ---------------- RELIGIOUS ---------------- */
for(const[id,name,sev]of[['new_faith','A new faith',9],['prophet','Prophet',9],['schism','Schism',2],['sacred_site','Sacred site',9],['miracle_seen','A wonder seen',9],['pilgrimage','Pilgrimage',9],['holy_day','A new holy day',9],['tradition','A new tradition',2],['reformation','Reformation',2],['persecution','Persecution',2],['holy_dispute','Holy ground disputed',2]])WE(id,{cat:'religious',name,obs:1,instant:1,noInterp:1,toastSev:sev});
/* ---------------- COSMIC: drive the omens of faith.js (Omens.on draws the sky) ---------------- */
WE('solar_eclipse',{cat:'cosmic',name:'Eclipse of the sun',dom:'sun',dom2:'moon',noArea:1,many:1,noInterp:1,toastSev:2,
  begin(E){const B=E.data.band;Omens.on={id:'eclipse',t0:W.time,until:W.time+DAY*.12,band:B};let n=0;
    for(const t of Folk.tribes.values()){const inB=WorldEvents.inBand(B,t.camp.x,t.camp.y);if(!inB){Folk.event(t,'A bite was taken out of the sun for a while; at '+t.camp.name+' the light only dimmed.','faith');Faith.feel(t,'sun',.4);continue}
      n++;E.peoples.push(t.id);Divine.civ(E,t,'witnesses',t.members.size);const F=Faith.of(t);F.omens=(F.omens||0)+1;Faith.feel(t,'sun',2.5,'the day the sun went dark');Faith.feel(t,'unseen',1.5);
      const g=Faith.god(t,'sun')||Faith.god(t,'moon');Folk.event(t,'The sun went dark in the middle of the day over '+t.camp.name+'. The '+t.name+' '+(g?'cried out to '+g.name+' until the light came back.':'hid by their fire in terror.'),'faith');
      if(g&&!t.rite)Rites.start(t,'omen',{subj:'the dark sun',god:g.name,mode:'vigil',dur:DAY*.1,quiet:1})}
    E.x=B.x;E.y=B.y;E.r=B.w;Divine.note(E,n?'The sun was wholly dark over '+n+' people'+(n>1?'s':'')+'; elsewhere it only dimmed.':'The band of darkness crossed empty land; the peoples saw only a dimming.')},
  over(E){return W.time>E.start+DAY*.12},instantHistory:1});
WE('lunar_eclipse',{cat:'cosmic',name:'The red moon',dom:'moon',noArea:1,many:1,noInterp:1,toastSev:2,begin(E){Omens.on={id:'blood_moon',t0:W.time,until:W.time+DAY*.4};OMENS.blood_moon.run();for(const t of Folk.tribes.values())E.peoples.push(t.id)},over(E){return W.time>E.start+DAY*.4}});
WE('comet',{cat:'cosmic',name:'Comet',dom:'sky',noArea:1,many:1,noInterp:1,toastSev:2,begin(E){E.name=(E.data.name||'A comet').replace(/^the /,'The ');Omens.on={id:'comet',t0:W.time,until:W.time+DAY*3};OMENS.comet.run();for(const t of Folk.tribes.values())E.peoples.push(t.id)},over(E){return W.time>E.start+DAY*3}});
WE('meteor_shower',{cat:'cosmic',name:'Shower of falling stars',dom:'sky',noArea:1,many:1,noInterp:1,toastSev:2,
  begin(E){for(const t of Folk.tribes.values()){E.peoples.push(t.id);Faith.feel(t,'sky',.6,'the night the stars fell');if(E.sev>=2)Folk.event(t,'Stars fell all night over '+t.camp.name+'.','faith')}
    /* rarely, one stone survives to strike the land */
    const f=E.data.fresh||.3;if(Math.random()<.05*f){for(let k=0;k<60;k++){const x=6+Math.random()*(W.N-12),y=6+Math.random()*(W.N-12);if(Disaster.land(Disaster.idx(x,y))){E.data.impactAt=W.time+DAY*(.1+Math.random()*.6);E.data.ix=x;E.data.iy=y;break}}}},
  tick(E){if(E.data.impactAt&&W.time>=E.data.impactAt){E.data.impactAt=0;WorldEvents.add('impact',{x:E.data.ix,y:E.data.iy,r:5,sev:2,parent:E.id,data:{I:1+(Math.random()<.3?1:0)},force:1,cool:0,cause:'A stone out of the shower of falling stars did not burn away in the sky.'})}},
  over(E){return W.time>E.start+DAY*.5&&!E.data.impactAt}});
WE('aurora',{cat:'cosmic',name:'Lights in the northern sky',dom:'sky',cool:.25,noInterp:1,toastSev:2,
  begin(E){for(const t of Folk.tribes.values()){if(Math.hypot(t.camp.x-E.x,t.camp.y-E.y)>E.r)continue;E.peoples.push(t.id);Divine.civ(E,t,'witnesses',t.members.size);Faith.feel(t,'sky',1.4,'the night the sky burned green');
    const g=Faith.god(t,'sky')||Faith.god(t,'moon');Folk.event(t,'Green fire rippled across the night sky over '+t.camp.name+'. '+(g?'The '+t.name+' said '+g.name+' was dancing.':'The '+t.name+' watched it until dawn.'),'faith')}},
  over(E){return W.time>E.start+DAY*.25||hourAt()>5&&hourAt()<19}});

;
