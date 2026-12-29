/* ---- src/sim/cartography.js ---- */
'use strict';
/* ===== Phase 9.4: maps =====
   To know a land and to have a map of it are two things. A map is made by someone who sits down and draws (Doings 'mapwork'): out of what the
   people knows on that day (geoknow.js, lands.js, the chart of its ships, its roads, its scouts), as well as that person can. It is right on
   the day it is made and grows old after that. Six kinds, each for another use, and each only where there is something to draw:
     t.crt   {q worth of the map of the land, maps:{kind:{q,at,by,n,cov,src}}, job:{k,p,at,w,need}, made, L log}
   Quality comes from the hand (letters, journeys seen, skill at it), from what was surveyed, from schools and libraries, numbers and stars.
   Without writing there is charcoal on a hide: better than nothing.
   What maps are for: region  expeditions lose their way less and dare more     trade   caravans go faster and safer (Routes)
                      coast   ships keep off the rocks in storms (Sea)          war     armies march faster (Command)
                      settle  daughter villages and outposts find better places polity  a border both sides have drawn is quarrelled over less
   Maps are copied for friends (embassies), taken in conquest, and burn with the library. */
const MAP_KINDS={
  region:{name:'Map of the land',icon:'map',on:t=>GeoKnow.count(t).known>.02,what:'mountains, waters and woods',use:'expeditions lose their way less'},
  settle:{name:'Map of settlements',icon:'house',on:t=>Object.keys(GeoKnow.S(t)).length>0,what:'who lives where',use:'new villages find better ground'},
  trade:{name:'Map of the trade roads',icon:'cart',on:t=>Routes.of(t).length>0,what:'roads, markets and what they pay',use:'caravans are faster and safer'},
  coast:{name:'Chart of the coasts',icon:'boat',on:t=>!!t.knows.boats&&Object.keys(t.chart||{}).length>2,what:'shores, harbours and shallows',use:'ships suffer less in storms'},
  polity:{name:'Map of the borders',icon:'crown',on:t=>(t.era||1)>=3&&Object.keys(GeoKnow.S(t)).length>1,what:'whose land is whose',use:'borders both sides have drawn stay quieter'},
  war:{name:'Map for war',icon:'shield',on:t=>(t.era||1)>=2&&(Object.keys(Exped.X(t).intel).length>0||Lands.known(t).some(f=>f.s)),what:'passes, fords, walls and camps',use:'armies march faster'},
};
const Carto={
  off:0,stats:{made:0,copied:0,taken:0,burned:0},reset(){for(const k in this.stats)this.stats[k]=0},
  of(t){let c=t.crt;if(!c||typeof c!=='object'||!c.maps||typeof c.maps!=='object')c=t.crt={q:0,maps:{},job:null,made:0,L:[]};if(!Array.isArray(c.L))c.L=[];return c},
  /* worth of a map today: the world goes on, the drawing does not */
  v(t,k){if(this.off||!t)return 0;const m=t.crt&&t.crt.maps&&t.crt.maps[k];return m?m.q*(1-.6*cl((W.time-m.at)/YEAR/(k==='region'||k==='coast'?32:14))):0},
  P(id){const p=Folk.byId.get(id);return p&&!p.dead?p:null},
  hand(p,t){return cl((p.ltr||0)*.45+Math.min(.3,p.xpe?p.xpe.n*.06:0)+Math.min(.25,(p.maps||0)*.05)+(p.trait.curiosity||.5)*.12+(p.role==='scribe'?.1:0))},
  /* the best this person could draw now, and why not better */
  quality(t,k,p){const K=t.knows,R=[],add=(v,s)=>{if(v>.004)R.push([+v.toFixed(2),s]);return v};let v=add(.08+this.hand(p,t)*.34,'the hand of '+p.name);const c=GeoKnow.count(t),G=GeoKnow.of(t);let s4=0,s3=0,a=0;for(let i=0;i<G.length;i++){const l=G[i]&7;if(l>=2)a++;if(l>=3)s3++;if(l>=4)s4++}
    v+=add(cl(s3/Math.max(1,a))*.14,'land they walked themselves');v+=add(Math.min(.16,s4/Math.max(1,a)*.5),'land that was measured');if(t.inst&&Institutions.has(t,'school'))v+=add(.07,'a school');if(Doings.has(t,'library'))v+=add(.06,'a library');if(K.mathematics)v+=add(.07,'numbers');if(K.astronomy)v+=add(.06,'the stars');v+=add(Exped.X(t).sk*.12,'old travellers');
    if(k==='coast')v+=add(Math.min(.1,Object.keys(t.chart||{}).length*.0035),'what the ships have seen');if(k==='war')v+=add(Math.min(.1,Object.keys(Exped.X(t).intel).length*.04),'what the scouts told');if(k==='trade')v+=add(Math.min(.1,Routes.of(t).length*.025),'what the merchants know');
    const top=K.writing?(K.mathematics?.97:.72):.34;return{q:+cl(v,.05,top).toFixed(2),R,cov:+c.known.toFixed(3)}},
  /* which map they miss most */
  want(t){const E=k=>Ethnos.v(t,k),war=War.of(t).length>0,L=[];for(const k in MAP_KINDS){if(!MAP_KINDS[k].on(t))continue;const m=t.crt.maps[k],old=m?this.v(t,k):0,grown=m&&k==='region'?cl(GeoKnow.count(t).known/Math.max(.01,m.cov)-1.15)*.5:0;let w={region:.55+E('learned')*.3,settle:.32,trade:.2+E('mercantile')*.6,coast:.35+E('mercantile')*.25+Math.min(.3,Object.keys(t.chart||{}).length*.01),polity:.25,war:.1+E('martial')*.45+(war?.5:0)}[k];w*=1-Math.min(1,old*1.25);w+=grown;if(m&&W.time-m.at<YEAR*4)w*=.3;L.push([w,k])}L.sort((a,b)=>b[0]-a[0]);return L[0]},
  able(t){const L=Folk.member(t,p=>p.age>=16&&!p.trip&&!p.trade&&!p.jail&&!p.thrall&&!p.war&&!p.sol&&!p.away&&!p.ship&&!p.pen&&!(p.sick>.3)&&p.id!==t.chief);for(const p of L)Psyche.of(p);return L.sort((x,y)=>this.hand(y,t)-this.hand(x,t))},
  day(t){if(t.members.size<14||t.moving)return;const c=this.of(t);c.q=+this.v(t,'region').toFixed(3);if(c.job){const p=this.P(c.job.p);const J=c.job;if(J.w!==J.lw){J.lw=J.w;J.la=W.time}if(!p||p.tribe!==t.id||p.thrall||p.jail||W.time-J.la>DAY*3){/* the pen falls to another hand, or the sheet stays as it is */if(p)p.mapk=0;const L=W.time-J.at<YEAR*2.5&&this.able(t).filter(q=>q!==p);if(L&&L.length){J.p=L[0].id;L[0].mapk=J.k;J.la=W.time}else c.job=null}else if(c.job.w>=c.job.need&&!p.trip)this.done(t,p);return}
    if(!t.knows.writing&&(t.era||1)<2||Math.random()>.09+Ethnos.v(t,'learned')*.1||Econ.days(t)<1.5)return;const b=this.want(t);if(!b||b[0]<.3)return;const wr=!!t.knows.writing,p=this.able(t)[0];if(!p)return;
    const r=t.res||{};if(wr){if((r.hides||0)>=.6)r.hides-=.5;else if((t.treasury||0)>=1.5)t.treasury-=1;else return}else if((r.hides||0)>=.3)r.hides-=.3;else return;
    c.job={k:b[1],p:p.id,at:W.time,w:0,need:wr?4:2,la:W.time};p.mapk=b[1];Folk.note(p,'Began to draw: '+MAP_KINDS[b[1]].name.toLowerCase())},
  done(t,p){const c=t.crt,k=c.job.k,Q=this.quality(t,k,p),o=c.maps[k],K=MAP_KINDS[k];c.job=null;p.mapk=0;p.maps=(p.maps||0)+1;/* a clumsy new map does not replace a fine one that is still true */if(o&&this.v(t,k)>Q.q){Folk.note(p,'Drew a new '+K.name.toLowerCase()+', but the old one was better');return}
    c.maps[k]={q:Q.q,at:W.time,by:p.name,pid:p.id,cov:Q.cov,R:Q.R.sort((a,b)=>b[0]-a[0]).slice(0,5),n:(o?o.n:0)+1};c.made++;this.stats.made++;c.q=+this.v(t,'region').toFixed(3);c.L.push([W.time,k,Q.q,p.name]);if(c.L.length>16)c.L.shift();Psyche.fame(p,.03+Q.q*.1,'drawing a map');if(t.prog&&t.inq)t.prog[t.inq]=(t.prog[t.inq]||0)+Q.q*6;if(k==='region')for(const f of Lands.known(t)){const d=t.lnd[f.id];if(d.m)d.on=1}
    const s=p.name+' drew the '+(o?'new ':'first ')+K.name.charAt(0).toLowerCase()+K.name.slice(1)+' of the '+t.name+': '+this.word(Q.q)+'.';Exped.chron(t,'map',null,s,{mk:k,q:Q.q});if(!o||Q.q-o.q>.15)Folk.event(t,s,'exploration');if(Q.q>.75&&(!o||o.q<=.75))History.add(t,p.name+' of the '+t.name+' drew '+(k==='coast'?'a chart':'a map')+' so true that others came to copy it.','exploration')},
  word(q){return q>.8?'true in every line':q>.6?'a good map':q>.42?'right in the large things':q>.25?'more guess than measure':'a few lines on a hide'},
  /* friends lend each other their maps; copies are a little worse */
  copy(a,b,k,src){const m=a.crt&&a.crt.maps[k];if(!m)return false;const c=this.of(b),q=+(m.q*.93).toFixed(2),val=this.v(a,k)*.93;if(val<=this.v(b,k)+.05)return false;c.maps[k]={q,at:m.at,by:m.by,pid:0,cov:m.cov,R:m.R,n:(c.maps[k]?c.maps[k].n:0)+1,src:src||a.name};
    const A=GeoKnow.of(a),B=GeoKnow.of(b);if(k==='region'||k==='coast'){let n=0;for(let j=0;j<A.length&&n<14;j++){const i=(j*37+b.id*13)%A.length;if((A[i]&7)>=3&&(B[i]&7)<2){GeoKnow.mark(b,i,1);n++}}}return true},
  lend(){const T=[...Folk.tribes.values()];for(const a of T)if(a.crt)for(const b of T)if(a!==b&&b.members.size>=12&&Diplomacy.pact(a,b,'emb')&&Math.random()<.04){const ks=Object.keys(a.crt.maps).filter(k=>k!=='war'||Diplomacy.pact(a,b,'def'));const k=Doings.pick(ks);if(k&&this.copy(a,b,k)){this.stats.copied++;Exped.chron(b,'map',null,'The '+a.name+' let the '+b.name+' copy their '+MAP_KINDS[k].name.charAt(0).toLowerCase()+MAP_KINDS[k].name.slice(1)+'.',{mk:k})}}},
  tick(){this.acc=0;Turns.go('maps',[...Folk.tribes.values()],DAY*.7,t=>this.day(t));this.lend()},
  mend(){for(const t of Folk.tribes.values()){if(!t.crt)continue;const c=this.of(t);if(!Number.isFinite(c.q))c.q=0;if(!Number.isFinite(c.made))c.made=0;for(const k in c.maps){const m=c.maps[k];if(!MAP_KINDS[k]||!m||!Number.isFinite(m.q+m.at))delete c.maps[k];else if(!Array.isArray(m.R))m.R=[]}if(c.job&&!MAP_KINDS[c.job.k])c.job=null}for(const k of['made','copied','taken','burned'])if(!Number.isFinite(this.stats[k]))this.stats[k]=0},
};
Carto.acc=0;
SAVE_MODS.Carto=[()=>Carto,'off acc'];
Doings.add('mapwork',{name:'Drawing a map',commit:14,work(p,t,dt){if(!Folk.arrived(p,.9)){if(p.stT>30)Folk.done(p);return}if((p.stT%1.7)<dt)p.lunge=.12;if(p.stT>9||p.hunger>.7||p.thirst>.65){if(p.stT>6&&t&&t.crt&&t.crt.job&&t.crt.job.p===p.id)t.crt.job.w++;p.dutyT=W.time;Folk.done(p)}},why:p=>'Draws '+((MAP_KINDS[p.mapk]||{}).what||'the land')+' from what the travellers told.'});
Doings.drives.push((p,t,c)=>{if(p.state==='mapwork'&&p.stT<14&&p.thirst<.65&&p.hunger<.7&&!p.alarm)return true;   /* once at it, they draw on: asked again every moment they used to begin anew and never finished */if(!p.mapk||Carto.off||!t||c.hr<7||c.hr>18||p.hunger>.55||p.thirst>.5||p.energy<.3||p.alarm||W.time-(p.dutyT||-1e9)<DAY*.3||!Doings.free(p))return false;if(!t.crt||!t.crt.job||t.crt.job.p!==p.id){p.mapk=0;return false}if(t.crt.job.w>=t.crt.job.need)return false;const b=['library','university','school_house','chapter_hall','village_hall'].map(k=>Doings.has(t,k)).find(Boolean)||p.home&&Settle.byId.get(p.home),d=b&&b.done?Settle.door(b):[t.camp.x+1,t.camp.y+1],r0=Eco.region(p.x,p.y),ok=q=>q&&Eco.region(q[0],q[1])===r0?q:null,s=ok(Doings.spot(d[0],d[1]+.5,.3,1.6))||ok(Doings.spot(t.camp.x+1,t.camp.y+1,.3,2.4));   /* a door that has been built up: near the fire of the town then */
   if(!s)return false;Folk.set(p,'mapwork',s[0],s[1]);return true});
/* what maps are good for */
{const R=Routes.look;Routes.look=function(r,a,b){const x=R.apply(this,arguments);if(Carto.off||r.st==='cut')return x;const v=Math.max(Carto.v(a,'trade'),Carto.v(b,'trade'),r.sea?Math.max(Carto.v(a,'coast'),Carto.v(b,'coast')):0);if(v>.05){r.q=+Math.min(1.35,r.q*(1+v*.12)).toFixed(2);r.risk=+Math.max(0,(r.risk||0)-v*.06).toFixed(2)}return x};
 const P=Command.pace;Command.pace=function(F){const v=P.apply(this,arguments);return Carto.off||!F.length?v:v*(1+.12*Carto.v(Folk.tribes.get(F[0].tribe),'war'))};
 const S=Sea.weather;Sea.weather=function(t,s,dt){return S.call(this,t,s,Carto.off?dt:dt*(1-.35*Carto.v(t,'coast')))};
 const G=Geopol.why;Geopol.why=function(q){const L=G.apply(this,arguments);if(!Carto.off&&Array.isArray(L)){const v=Math.min(Carto.v(this.T(q.a),'polity'),Carto.v(this.T(q.b),'polity'));if(v>.15)L.push([-v*.14,'both have drawn the same border on their maps'])}return L};
 const E=Exped.plan;Exped.plan=function(t,o){const r=E.apply(this,arguments);if(r.e&&!Carto.off)r.e.risk=+cl(r.e.risk-Carto.v(t,'region')*.1).toFixed(2);return r};
 /* the conqueror carries off the maps; a burned library takes them along */
 const O=Conquest.occupy;Conquest.occupy=function(t,b,w){const r=O.apply(this,arguments);if(!Carto.off&&b&&b.crt){let n=0;for(const k in b.crt.maps)if(Carto.copy(b,t,k,b.name)){n++;t.crt.maps[k].took=1}if(n){Carto.stats.taken+=n;Exped.chron(t,'map',null,'The '+t.name+' carried off the maps of the '+b.name+'.')}}return r};
 const B=Letters.burn;Letters.burn=function(t,b){const r=B.apply(this,arguments);if(!Carto.off&&t&&t.crt)for(const k in t.crt.maps)if(Math.random()<.55){delete t.crt.maps[k];Carto.stats.burned++}return r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),m=()=>{try{Carto.mend()}catch(e){console.warn('Carto.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}
DV.on('worldReset',()=>Carto.reset());
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(!Carto.off&&P&&P.crt)for(const k of['region','settle'])Carto.copy(P,t,k,P.name)});
DV.on('simStep',sd=>{if(Carto.off||!W||!Folk.tribes||!Env.G)return;Carto.acc+=sd;if(Carto.acc>=DAY)Carto.tick()});

;
