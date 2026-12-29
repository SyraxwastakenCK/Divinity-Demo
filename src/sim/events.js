/* ---- src/sim/events.js ---- */
'use strict';
/* ===== Phase 4.3: the World Events Engine =====
   Events the world makes by itself, out of its own state, and the record of everything great that happens in it.
   Lifecycle of every event: detection (a detector below finds the conditions) -> validation (WorldEvents.add: rest
   period for that kind in that place, the most of a kind at once, no second one over the first) -> trigger (its kind's
   begin(): it acts through the existing simulation, mostly the 4.2 disaster simulation) -> active (tick) ->
   consequences (every hurt, loss and ruin counted on the event by Disaster.hit, the peoples it touched, the events it
   led to: children) -> resolution (its kind's over(): the conditions are gone) -> record (a summary, how each people
   read it through its own faith, the world's history, the tribe chronicles).
   Where the conditions come from (no event is drawn out of thin air):
   - Climate (WorldEvents.clim): the land is cut into regions; each keeps its soil moisture, a measure of recent rain,
     snow lying on the ground, and spells of cold and heat. Rain falls by the world's weather (Env) times the large
     slow weather patterns drifting over the land (some regions get more of the rain, some less, for seasons at a time)
     times how wet the region's climate is. A drought is a region whose ground has dried far below what the same
     weather would have left it with normal rain, for a day or more; a flood is a river land after much rain or a
     great thaw; a forest fire is dry lightning or an escaped hearth fire in a parched, wooded land; an extreme winter
     is a long heavy snowfall over a cold land; a heatwave a long run of hot, dry weather over a hot land.
   - The ground (WorldEvents.tect): strain builds in each region by how young its land is (steep relief, volcanoes
     near) and is released as an earthquake when it passes the breaking point; each volcano builds pressure (faster
     when it is awake) and erupts when it is full, after rumbling and smoking.
   - Life (census): a sickness spreading in a herd, a species falling to a fraction of what it was and recovering, a
     land whose plants and animals are both gone, the herds leaving a stricken land, locusts swarming where a wet
     year is followed by hot dry weather on open grassland.
   - Peoples: famine is found in the stores and the hunger of a tribe; the rest (epidemics, wars, risings, coups,
     migrations, discoveries, new faiths, prophets, schisms) already happen in their own systems and are recorded
     here as they happen (observers at the end), linked to what caused them where it can be traced.
   - The sky (WorldEvents.sky): a moon with its own month and its nodes, so eclipses come when the new or full moon
     falls near a node (a solar eclipse is total only in a band across the land); comets on their own orbits; meteor
     showers on the days the world crosses a comet's path (rarely a stone survives to strike); a sun with a cycle of
     storms that lights auroras over the cold lands. These replace the random omens of faith.js, which they drive. */
const WE_CATS={
  natural:{name:'Natural',col:'#d39a55',icon:'storm'},
  biological:{name:'Biological',col:'#79b45f',icon:'leaf'},
  civil:{name:'Civilization',col:'#d0ad62',icon:'flag'},
  discovery:{name:'Discovery',col:'#62a9d0',icon:'star'},
  religious:{name:'Religious',col:'#b896d8',icon:'eye'},
  cosmic:{name:'Cosmic',col:'#93a6ea',icon:'moon'},
};
const WORLD_EVENTS={};   /* the kinds: src/content/world_events.js */
const WE_SEV=['','minor','moderate','severe','great','catastrophic'];
const WorldEvents={
  list:[],nid:1,acc:0,cool:{},clim:null,tect:null,sky:null,census:null,cap:null,famT:0,bioT:0,
  reset(){this.list=[];this.nid=1;this.acc=0;this.cool={};this.clim=null;this.tect=null;this.sky=null;this.census=null;this.famT=0;this.bioT=0;this.swarms=[];this.aurora=null},
  on(){return!(typeof laws!=='undefined'&&laws.events===0)},
  rec(id){for(let k=this.list.length-1;k>=0;k--)if(this.list[k].id===id)return this.list[k];return null},
  live(type){return this.list.filter(e=>!e.done&&(!type||e.type===type))},
  at(x,y,pad,f){return this.list.filter(e=>!e.done&&e.x!=null&&Math.hypot(e.x-x,e.y-y)<=(e.r||0)+(pad||0)&&(!f||f(e)))},
  /* the events of the last span of time over a place or a people (for causes: what led to this) */
  recent(x,y,span,f){return this.list.filter(e=>e.x!=null&&(!e.done||W.time-e.end<span)&&Math.hypot(e.x-x,e.y-y)<=(e.r||0)+6&&(!f||f(e)))},
  of(t){return this.list.filter(e=>e.peoples.includes(t.id))},
  sevName(s){return WE_SEV[Math.max(1,Math.min(5,Math.round(s)))]},
  place(x,y){let best=null,bd=1e9;for(const t of Folk.tribes.values()){const d=Math.hypot(t.camp.x-x,t.camp.y-y);if(d<bd){bd=d;best=t}}
    return best?(bd<8?'at '+best.camp.name:bd<30?'near '+best.camp.name:'far from '+best.camp.name):'in the empty land'},
  /* ---------- the lifecycle ---------- */
  add(type,o){const K=WORLD_EVENTS[type];if(!K||!W||!Folk.tribes)return null;o=o||{};
    /* validation: rested, not too many at once, not a second over the first */
    const key=o.key||type;if(!o.force&&this.cool[key]>W.time)return null;
    if(!o.force&&K.max&&this.live(type).length>=K.max)return null;
    if(!o.force&&o.x!=null&&!K.many&&this.live(type).some(e=>e.x!=null&&Math.hypot(e.x-o.x,e.y-o.y)<(e.r||0)+(o.r||0)*.6+4))return null;
    const E={id:'w'+this.nid++,type,cat:K.cat,name:o.name||K.name,sev:Math.max(1,Math.min(5,o.sev||1)),x:o.x,y:o.y,r:o.r||0,start:W.time,end:null,year:Folk.when(),
      cause:o.cause||'',data:o.data||{},parent:o.parent||null,children:[],peoples:(o.tribes||[]).slice(),tribes:{},civs:{},dmg:{},immediate:[],secondary:[],interp:{},done:0,key,obs:!!K.obs,summary:''};
    if(E.parent){const P=this.rec(E.parent);if(P&&!P.children.includes(E.id))P.children.push(E.id)}
    this.list.push(E);this.prune();
    if(K.begin)K.begin(E,o);   /* trigger: it acts on the world */
    if(E.x!=null&&!K.noArea)for(const t of Folk.tribes.values())if(!E.peoples.includes(t.id)&&Math.hypot(t.camp.x-E.x,t.camp.y-E.y)<=E.r+3)E.peoples.push(t.id);
    this.cool[key]=W.time+(o.cool!=null?o.cool:K.cool||0)*YEAR;
    if(o.text)Divine.note(E,o.text);
    if(K.instant)this.end(E);else this.announce(E);
    DV.emit('worldEvent',E,'start');return E},
  /* resolution and record */
  end(E,why){if(!E||E.done)return;const K=WORLD_EVENTS[E.type]||{};E.done=1;E.end=W.time;E.endYear=Folk.when();if(K.end)K.end(E,why);
    for(const id in E.civs)if(!E.peoples.includes(+id)&&(E.civs[id].touched||E.civs[id].witnesses))E.peoples.push(+id);
    for(const id in(E.tribes||{}))if(!E.peoples.includes(+id))E.peoples.push(+id);   /* E.tribes: the losses of each people (Disaster.hit) */
    E.summary=K.obs?E.summary||'':typeof DD!=='undefined'?DD.sum(E):'';if(E.summary&&E.summary!=='No harm was done.')Divine.note(E,E.summary,true);
    if(!K.obs&&!K.noInterp)for(const id of E.peoples){const t=Folk.tribes.get(id);if(t)this.interpret(E,t)}
    if(K.trivial&&K.trivial(E)){this.list.splice(this.list.indexOf(E),1);const P=E.parent&&this.rec(E.parent);if(P)P.children=P.children.filter(i=>i!==E.id);DV.emit('worldEvent',E,'trivial');return}
    E.importance=this.weigh(E);
    if(!K.quiet&&!K.obs&&E.importance>=3&&this.harmed(E)&&typeof History!=='undefined'){const t=Folk.tribes.get(E.peoples[0]);History.add(t||null,(K.title?K.title(E):E.name)+(E.summary&&E.summary!=='No harm was done.'?': '+E.summary:'.'),'event')}
    if(K.instant)this.announce(E);
    DV.emit('worldEvent',E,'end')},
  /* how much it mattered: its severity, the dead, the ruin, the peoples it touched */
  weigh(E){const D=E.dmg||{};return Math.round((E.sev||1)+Math.min(3,((D.killed||0)+(D.starved||0))/8)+Math.min(2,(D.ruined||0)/4)+Math.min(1,E.peoples.length/3)+(E.children.length?1:0))},
  /* a storm that felled one tree is weather, not history: the world's record (400 lines) keeps what did harm or was a wonder of the sky */
  harmed(E){const D=E.dmg||{};return(WORLD_EVENTS[E.type]||{}).cat==='cosmic'||(E.sev||1)>=5||(D.killed||0)+(D.starved||0)+(D.ruined||0)*.5+(D.fields||0)*.4+(D.hurt||0)*.05>=2.5},
  prune(){if(this.list.length<=600)return;const old=this.list.filter(e=>e.done).sort((a,b)=>a.importance-b.importance||a.end-b.end);for(const e of old.slice(0,this.list.length-600))this.list.splice(this.list.indexOf(e),1)},
  /* a short notice for the player (the toasts of hud.js), for events that matter */
  announce(E){if(typeof HUD==='undefined'||!HUD.toast)return;const K=WORLD_EVENTS[E.type]||{};if(K.quiet||E.sev<(K.toastSev||2))return;
    HUD.toast(E.name,(E.done&&E.summary?E.summary:E.cause||'').slice(0,160)+(P=>' '+P.charAt(0).toUpperCase()+P.slice(1)+'.')(this.place(E.x||0,E.y||0)),{icon:WE_CATS[E.cat].icon,cls:'sky'})},
  /* ---------- how each people reads it: through its own gods, teachings, rulers and enemies (Phase 4.6 builds on it) ---------- */
  interpret(E,t){const K=WORLD_EVENTS[E.type];if(!K||!K.dom||E.interp[t.id])return;const F=Faith.of(t),c=E.civs[t.id]||{},hit=!!c.touched||!!(E.tribes&&E.tribes[t.id]),D=(E.tribes&&E.tribes[t.id])||{};
    const loss=(D.killed||0)+(D.starved||0)+(D.ruined||0)*2+(D.fields||0)*.5,big=E.sev>=3||loss>=4,dom=K.dom,g=Faith.god(t,dom)||(K.dom2&&Faith.god(t,K.dom2)),what=(K.what?K.what(E):E.name.toLowerCase());
    const ch=Folk.byId.get(t.chief),T=ch&&typeof Polity!=='undefined'?'the '+Polity.title(t,ch)+' '+ch.name:'their leaders';
    let how,text,blame=0;
    const enemy=[...Folk.tribes.values()].find(o=>o!==t&&(typeof War!=='undefined'&&War.enemy(t,o)||typeof Polity!=='undefined'&&Polity.feud(t,o))&&o.faith&&o.faith.gods.some(x=>x.dom===dom));
    if(hit&&enemy&&Math.random()<.6){how='enemy';text='The '+t.name+' said the gods of the '+enemy.name+' had sent '+what+' against them.';if(typeof Migrate!=='undefined')Migrate.rel(t,enemy,-12)}
    /* a people that has come to know the Unseen may put this on it too (influence.js): the fearful blame it, the trusting take it as punishment */
    else if((hit||E.sev>=3)&&typeof Influence!=='undefined'&&t.percept&&t.percept.known>.35&&((t.percept.label==='hostile'||t.percept.label==='unpredictable')&&Math.random()<t.percept.known*.6||(t.percept.label==='benevolent'||t.percept.label==='protective')&&big&&Math.random()<t.percept.known*.25)){how='blame';const L=t.percept.label;
      text=L==='hostile'||L==='unpredictable'?'The '+t.name+' blamed '+Influence.name(t)+' for '+what+'.':'The '+t.name+' believed '+Influence.name(t)+' was punishing them with '+what+'.';Influence.blame(E,t,Math.min(4,(hit?.4:.2)+loss*.5))}
    else if(Faith.has(t,'end_days')||Faith.has(t,'fate')){how='doom';text='The '+t.name+' read '+what+' as a sign of the end of days.';F.dev=Math.min(1,F.dev+.06)}
    else if(g){how='god';text=hit?'The '+t.name+' believed '+g.name+' was angry with them, and brought gifts to appease '+(g.sex==='F'?'her':'him')+'.':'The '+t.name+' saw in '+what+' the hand of '+g.name+'.';g.fav=Math.min(99,(g.fav||0)+(hit?3:1));F.dev=Math.min(1,F.dev+(hit?.04:.02))}
    else if(Faith.has(t,'dust')||!F.gods.length&&(t.era||1)>=3){how='nature';text='The '+t.name+' held '+what+' to be a thing of nature, not of the gods.'}
    else if(hit&&!big){how='test';text='The '+t.name+' took '+what+' as a test they had to bear.';F.dev=Math.min(1,F.dev+.02)}
    else{how='unknown';text='The '+t.name+' wondered what power had sent '+what+'.'}
    /* an unpopular ruler takes the blame for a great blow, whatever the gods were thought to want */
    if(hit&&big&&how!=='nature'&&ch&&t.content!=null&&t.content<40&&typeof Statecraft!=='undefined'){blame=1;text+=' Many whispered that '+T+' had lost the favour of the gods.';Statecraft.mem(t,'commons',-6);Statecraft.mem(t,'priests',-3)}
    Faith.feel(t,dom,hit?(big?2.5:1.2):.5,(K.memo?K.memo(E):what)+(hit?'':' they saw'));
    E.interp[t.id]={how,text,name:t.name,blame};if(hit||E.sev>=3)Folk.event(t,text,'faith')},
  /* ---------- the clock ---------- */
  tick(sd){if(!W||!Folk.tribes||!Env.G)return;this.acc+=sd;if(this.acc<1)return;const dt=this.acc;this.acc=0;
    for(const E of this.live()){const K=WORLD_EVENTS[E.type];if(!K){E.done=1;continue}if(K.tick)K.tick(E,dt);if(!E.done&&K.over&&K.over(E))this.end(E,'over')}
    if(!this.on())return;
    this.climStep(dt);this.tectStep(dt);this.skyStep(dt);
    this.famT+=dt;if(this.famT>=DAY*.25){this.famT=0;this.famine()}
    this.bioT+=dt;if(this.bioT>=DAY){this.bioT=0;this.censusStep()}},
  /* ======================================================================================================
     CLIMATE: regions, moisture, rain, snow, heat
     ====================================================================================================== */
  PR:{clear:.04,cloudy:.08,rain:1,storm:1.6,snow:.7,drought:0,heatwave:0},   /* rain, by the world's weather */
  EV:{clear:1,cloudy:.8,rain:.35,storm:.35,snow:.2,drought:1.5,heatwave:1.8},   /* drying */
  SE:[.9,1.3,.8,.35],
  climInit(){const N=W.N,B=24,RN=Math.ceil(N/B),r=rng(hashStr(String(cfg.seed)+'clim'));const R=[];
    for(let ry=0;ry<RN;ry++)for(let rx=0;rx<RN;rx++){let land=0,sea=0,riv=0,T=0,hs=0,hh=0,dry=0,x0=rx*B,y0=ry*B,sx=0,sy=0;const rivers=[];
      for(let y=y0;y<Math.min(N,y0+B);y+=2)for(let x=x0;x<Math.min(N,x0+B);x+=2){const i=y*N+x;if(W.H[i]<W.sea){sea++;continue}land++;sx+=x;sy+=y;T+=W.T[i];hs+=W.H[i];hh+=W.H[i]*W.H[i];if(W.R[i]){riv++;rivers.push(i)}const h=HAB[Env.hk[i]];if(h==='desert'||h==='volcanic')dry++}
      const tot=land+sea;let coast=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=Math.min(N-1,Math.max(0,(rx+dx+.5)*B|0)),Y=Math.min(N-1,Math.max(0,(ry+dy+.5)*B|0));if(W.H[Y*N+X]<W.sea)coast++}
      const g={i:R.length,rx,ry,x0,y0,land:land/Math.max(1,tot),cx:land?sx/land+.5:x0+B/2,cy:land?sy/land+.5:y0+B/2,heat:land?T/land:.5,
        relief:land>3?Math.sqrt(Math.max(0,hh/land-(hs/land)**2)):0,rivers,hum:Math.max(.35,Math.min(1.35,.7+coast*.06+riv/Math.max(1,land)*1.2-dry/Math.max(1,land)*.6)),
        m:.5,m1:.5,mn:.5,w:0,snow:0,dd:0,wet:0,cold:0,hot:0,bloom:0,fire:0};
      R.push(g)}
    const K=[];for(let k=0;k<3;k++){const a=r()*6.283,L=(5+r()*4)*B;K.push([Math.cos(a)*6.283/L,Math.sin(a)*6.283/L,(.6+r()*.6)*6.283/(YEAR*1.5),r()*6.283,.6+r()*.4])}
    this.clim={B,RN,R,K,ks:K.reduce((a,k)=>a+k[4],0)};
    /* start each region near what its climate holds */
    const s=seasonAt();for(const g of R){const e=this.expect(s,g);g.m=g.m1=g.mn=e}},
  /* the slow weather patterns: how much of the rain falls here (0.05..2) */
  field(x,y){const C=this.clim;let s=0;for(const[kx,ky,w,ph,am]of C.K)s+=am*Math.sin(kx*x+ky*y-w*W.time+ph);return Math.max(.05,1+s/C.ks)},
  evapOf(g,s){return(.35+1.1*g.heat)*this.SE[s]},
  expect(s,g){let tot=0,P=0,E=0;for(const k in WEATHER){const p=WEATHER[k].p[s];tot+=p;P+=p*this.PR[k];E+=p*this.EV[k]}P=P/tot*g.hum;E=E/tot*this.evapOf(g,s);return P/(P+.6*E)},
  climStep(dt){if(!this.clim)this.climInit();const C=this.clim,s=seasonAt(),own=laws.weather&&Sky.ready&&!(Env._fix&&W.time<Env.wxUntil),d=dt/DAY,k=.5*d;let wx=laws.weather&&!own?Env.wx:'clear',Pw=this.PR[wx],Ew=this.EV[wx];   /* own: each region has its own weather (sky.js); otherwise one is laid over the world */
    let eP=0,eE=0,tot=0;for(const q in WEATHER){const p=WEATHER[q].p[s];tot+=p;eP+=p*this.PR[q];eE+=p*this.EV[q]}eP/=tot;eE/=tot;
    for(const g of C.R){if(g.land<.2)continue;let f=this.field(g.cx,g.cy);const ev=this.evapOf(g,s),T=g.heat+W.so;let P=Pw*f*g.hum;
      if(own){const kc=Sky.cell(g.cx,g.cy),i=Eco.idx({x:g.cx,y:g.cy}),p=Sky.at(Sky.P,g.cx,g.cy);wx=g.wx=Env.wxAt(i);P=p;f=p/.7;Pw=Sky.Pn[s][kc]/Math.max(.35,g.hum);
        /* the ground's water is the sky's own: now, and what this land usually has at this season */
        g.m=Sky.at(Sky.m,g.cx,g.cy);const nm=Sky.at(Sky.mn[s],g.cx,g.cy);g.m1+=(nm-g.m1)*Math.min(1,d*1.5);g.mn=g.m1}
      else{g.wx=wx;g.m+=k*(P*(1-g.m)-.6*Ew*ev*g.m);g.m1+=k*(Pw*g.hum*(1-g.m1)-.6*Ew*ev*g.m1);g.mn+=k*(eP*g.hum*(1-g.mn)-.6*eE*ev*g.mn)}
      g.f=f;
      /* snow lies where it is cold, and melts into the rivers when it warms */
      let melt=0;if(T<.3&&(wx==='snow'||wx==='rain'||wx==='storm'))g.snow+=P*d;else if(T>.36&&g.snow>0){melt=Math.min(g.snow,g.snow*1.2*d+.05*d);g.snow-=melt}
      g.w+=P*d+melt*1.6-g.w*d;
      g.pr=(g.pr||0)+P*d-(g.pr||0)*d/2.5;g.pn=(g.pn||0)+Pw*g.hum*d-(g.pn||0)*d/2.5;   /* the rain of the last days here, and what the same weather brought with usual rains */
      g.ra=g.m-g.m1;g.ab=g.m-g.mn;
      /* spells: days of cold snow, of hot dry weather */
      g.cold=(s===3&&wx==='snow'&&f>(own?.5:1.1)&&T<.5)?g.cold+d:Math.max(0,g.cold-d*2);
      g.hot=(s===1&&(wx==='heatwave'||wx==='drought')&&T>.5)?g.hot+d:Math.max(0,g.hot-d*2);
      /* a wet year on open grassland: the eggs of the locusts lie ready */
      g.bloom=Math.max(0,g.bloom-d/(YEAR/DAY)*.5)+(g.ra>.08?d*.3:0);
      g.dd=g.ra<-.15&&g.ab<-.14&&s!==3?g.dd+d:0}
    this.climDetect(dt)},
  /* a small mishap of the weather is only news where someone lives to see it, or now and then in the wild */
  notable(g,sev){if(sev>1)return true;for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-g.cx,t.camp.y-g.cy)<26)return true;return((g.i*7+Math.floor(W.time/YEAR*4)*13)%5)===0},
  climDetect(dt){const C=this.clim,s=seasonAt(),d=dt/DAY;
    for(const g of C.R){if(g.land<.25)continue;const wx=g.wx||'clear';
      /* drought: the regions round that are dry too join it */
      if(g.dd>=1.7&&this.notable(g,g.ra<-.23?2:1)&&!this.at(g.cx,g.cy,45,e=>e.type==='drought').length&&!this.recent(g.cx,g.cy,YEAR*2.5,e=>e.type==='drought').length){const Rg=this.cluster(g,q=>q.dd>=.5&&q.land>.2);this.add('drought',{x:Rg.x,y:Rg.y,r:Math.min(Rg.r,Math.max(18,Math.min(48,W.N*.16))),   /* a land that has just had one is left in peace for some years */
        sev:g.ra<-.28?3:g.ra<-.2?2:1,data:{regions:Rg.ids},key:'drought:'+g.i,cool:4,
        cause:'In the last days this land got '+Math.round(Math.min(.99,(g.pr||0)/Math.max(.01,g.pn||0))*100)+'% of the rain usual here in this season, and its ground dried to '+Math.round(g.m/Math.max(.01,g.mn)*100)+'% of its usual moisture.'})}
      /* flood: much rain, or a great thaw, over a river land */
      if(g.w>2.4&&g.rivers.length>=3&&!this.at(g.cx,g.cy,0,e=>e.type==='drought').length&&this.notable(g,g.w>2.9?2:1)&&!this.at(g.cx,g.cy,55,e=>e.type==='flood').length){const melt=g.snow<.2&&s===0;
        this.add('flood',{x:g.cx,y:g.cy,r:Math.min(14,6+g.w*2),sev:g.w>3.4?3:g.w>2.9?2:1,data:{region:g.i},key:'flood:'+g.i,cool:1.5,cause:(s===0&&g.melted?'The snow of the winter melted all at once and ':'')+'After '+(Math.round(g.w*10)/10)+' days\' worth of rain in a short time the rivers rose over their banks.'})}
      if(s===0&&g.snow<.5)g.melted=0;if(g.snow>1)g.melted=1;
      /* forest fire: dry lightning or a hearth fire got away, in a parched wooded land */
      if((s===1||s===2)&&g.ab<-.15&&Math.random()<d*(wx==='storm'?.8:wx==='heatwave'||wx==='drought'?.3:.05)*Math.min(1,-g.ab*3)*(this.at(g.cx,g.cy,0,e=>e.type==='drought').length?2:1))this.fireStart(g,wx);
      /* severe storm: a storm with much rain behind it, over a wet land */
      if(wx==='storm'&&g.f>1.55&&g.hum>.85&&s!==3&&Math.random()<d*.4&&!this.live('storm').some(e=>Math.hypot(e.x-g.cx,e.y-g.cy)<40))this.add('storm',{x:g.cx,y:g.cy,r:8+Math.round(g.f*3),sev:g.f>1.75?3:g.f>1.6?2:1,key:'storm:'+g.i,cool:1.5,
        cause:'A storm drew far more rain than usual over this land ('+Math.round(g.f*100)+'% of the usual) and grew violent.'});
      /* extreme winter: a long heavy snowfall over a cold land */
      if(g.cold>=.8&&!this.live('winter').some(e=>Math.hypot(e.x-g.cx,e.y-g.cy)<50))this.add('winter',{x:g.cx,y:g.cy,r:14+Math.round(g.cold*3),sev:g.cold>1.8?3:g.cold>1.3?2:1,key:'winter',cool:.5,cause:'Snow fell for '+Math.round(g.cold*10)/10+' days without end over a cold land.'});
      /* heatwave */
      if(g.hot>=1.2&&g.ab<-.08&&!this.live('heatwave').some(e=>Math.hypot(e.x-g.cx,e.y-g.cy)<60))this.add('heatwave',{x:g.cx,y:g.cy,r:14+Math.round(g.hot*3),sev:g.hot>1.8?3:g.hot>1.3?2:1,key:'heat',cool:.6,cause:'Hot, dry weather held for '+Math.round(g.hot*10)/10+' days over an already dry land.'});
      /* locusts: after a wet year on open grassland, hot dry weather */
      if(s===1&&g.bloom>.6&&g.ab<-.08&&g.heat>.5&&Math.random()<d*.25&&this.openLand(g))this.add('locusts',{x:g.cx,y:g.cy,r:4,sev:g.bloom>1.2?2:1,key:'locusts:'+g.i,cool:3,
        cause:'A wet year let the locusts breed in great numbers on the open grassland; the hot dry weather that followed set them swarming.'})}},
  /* the land of the dry regions joined into one event */
  cluster(g,f){const C=this.clim,seen=new Set([g.i]),q=[g];for(let k=0;k<q.length;k++){const a=q[k];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=a.rx+dx,Y=a.ry+dy;if(X<0||Y<0||X>=C.RN||Y>=C.RN)continue;const b=C.R[Y*C.RN+X];if(!seen.has(b.i)&&f(b)&&q.length<9){seen.add(b.i);q.push(b)}}}
    let sx=0,sy=0;for(const a of q){sx+=a.cx;sy+=a.cy}const x=sx/q.length,y=sy/q.length;let r=C.B*.7;for(const a of q)r=Math.max(r,Math.hypot(a.cx-x,a.cy-y)+C.B*.6);return{x,y,r:Math.min(48,r),ids:q.map(a=>a.i)}},
  openLand(g){const N=W.N,C=this.clim;let open=0,n=0;for(let y=g.y0;y<Math.min(N,g.y0+C.B);y+=3)for(let x=g.x0;x<Math.min(N,g.x0+C.B);x+=3){const h=HAB[Env.hk[y*N+x]];if(h==='water')continue;n++;if(h==='grass'||h==='savanna')open++}return n&&open/n>.45},
  regionAt(x,y){const C=this.clim;if(!C)return null;const rx=Math.min(C.RN-1,Math.max(0,x/C.B|0)),ry=Math.min(C.RN-1,Math.max(0,y/C.B|0));return C.R[ry*C.RN+rx]},
  /* where a wild fire starts: lightning in the most wooded dry place, or a hearth fire near a camp in the region */
  fireStart(g,wx){const N=W.N,C=this.clim;if(this.live('fire').some(e=>Math.hypot(e.x-g.cx,e.y-g.cy)<C.B))return;
    let best=null,bf=1.1;for(let k=0;k<40;k++){const x=g.x0+Math.random()*C.B|0,y=g.y0+Math.random()*C.B|0;if(!Disaster.inside(x,y))continue;const i=y*N+x;if(!Disaster.land(i))continue;const f=Disaster.fuel(i)*Disaster.dryness(i);if(f>bf){bf=f;best=[x,y]}}
    if(!best)return;const camp=[...Folk.tribes.values()].find(t=>Math.hypot(t.camp.x-best[0],t.camp.y-best[1])<14&&!t.moving);
    const human=camp&&wx!=='storm'&&Math.random()<.5;
    this.add('fire',{x:best[0]+.5,y:best[1]+.5,r:6,sev:bf>2.4?2:1,data:{human:human?camp.id:0,wx},key:'fire:'+g.i,cool:.5,
      cause:human?'A hearth fire of the '+camp.name+' got away into the parched land round '+camp.camp.name+'.':wx==='storm'?'Lightning out of a dry storm struck a parched, wooded land.':'In the heat, a spark caught in the dry woods.'})},
  /* ======================================================================================================
     THE GROUND: strain and earthquakes, volcano pressure and eruptions
     ====================================================================================================== */
  tectInit(){if(!this.clim)this.climInit();const r=rng(hashStr(String(cfg.seed)+'tect'));this.tect={R:this.clim.R.map(g=>{let v=0;for(const q of W.vol||[])v=Math.max(v,1-Math.hypot(q[0]-g.cx,q[1]-g.cy)/60);
      const rate=g.land<.2?0:Math.max(0,Math.min(1,(g.relief-.05)*10))*.8+v;return{rate,s:r()*.8,thr:.75+r()*.5}}),vol:{}}},
  vkey(v){return v[0]+','+v[1]},
  tectStep(dt){if(!this.tect)this.tectInit();const T=this.tect,d=dt/YEAR;
    for(let k=0;k<T.R.length;k++){const q=T.R[k];if(!q.rate)continue;q.s+=d*q.rate/14;   /* about one quake in fourteen years where the land is youngest and steepest, more near a volcano */
      if(q.s>=q.thr)this.quakeStart(this.clim.R[k],q)}
    for(const v of W.vol||[]){const key=this.vkey(v),P=T.vol[key]||(T.vol[key]={p:Math.random()*.5,last:-1e9});const awake=(v[3]||'active')==='active';P.p+=d*(awake?.22:.05)*(.7+Math.random()*.6);
      if(P.p>=.85&&!P.warned){P.warned=1;this.add('rumble',{x:v[0]+.5,y:v[1]+.5,r:v[2]*2+6,sev:1,data:{v:key},key:'rumble:'+key,cool:.3,cause:'The pressure under the mountain was near breaking.'})}
      if(P.p>=1){const slept=!awake,I=Math.min(3,1+Math.floor((P.p-1)*4+(slept?1.2:0)+Math.random()*.8));P.p=0;P.warned=0;P.last=W.time;
        const rb=this.list.filter(e=>e.type==='rumble'&&e.data.v===key).pop();this.add('eruption',{parent:rb&&rb.id,x:v[0]+.5,y:v[1]+.5,r:v[2]*2.5+4+I*2,sev:I+(slept?1:0),data:{v:key,I,slept},key:'erupt:'+key,cool:.2,force:1,
          cause:(slept?'The mountain had slept, and its fire built up beneath it until it broke out.':'The fire under the mountain built up until it broke out.')})}}},
  quakeStart(g,q){const N=W.N,C=this.clim;let best=null,bs=-1;for(let k=0;k<30;k++){const x=g.x0+2+Math.random()*(C.B-4)|0,y=g.y0+2+Math.random()*(C.B-4)|0;if(x<2||y<2||x>=N-2||y>=N-2)continue;const i=y*N+x;if(!Disaster.land(i))continue;const sl=Math.abs(W.H[i+1]-W.H[i-1])+Math.abs(W.H[i+N]-W.H[i-N]);if(sl>bs){bs=sl;best=[x+.5,y+.5]}}
    if(!best){q.s=0;return}const over=q.s-q.thr,I=Math.min(3,Math.max(1,Math.round(1+over*6+q.thr*1.2-1)));
    const E=this.add('quake',{x:best[0],y:best[1],r:3+I*2,sev:I,data:{I},key:'quake:'+g.i,cool:.3,force:1,cause:'Strain had built for years in the young, steep land here, and the rock gave way.'});
    if(E){q.s=0;q.thr=.75+Math.random()*.5}},
  /* ======================================================================================================
     THE SKY: the moon's month and nodes (eclipses), comets, meteor showers, the sun's cycle (auroras)
     ====================================================================================================== */
  skyInit(){const r=rng(hashStr(String(cfg.seed)+'sky'));this.sky={LM:DAY*(2.5+r()*.4),ph:r(),nodeP:YEAR*(2.1+r()*.6),node:r()*6.283,lastNew:-1,lastFull:-1,n:0,
      comets:Array.from({length:2+Math.floor(r()*2)},(_,k)=>({k,name:['the Long-haired Star','the White Spear','the Weeping Star','the Wanderer'][k],P:YEAR*(5+r()*18),ph:r(),shower:r(),seen:0,last:-1e9})),
      sun:{P:YEAR*(5+r()*2),ph:r()},showerY:-1}},
  skyStep(dt){if(!this.sky)this.skyInit();const S=this.sky,t=W.time,ph=((t/S.LM+S.ph)%1+1)%1,lun=Math.floor(t/S.LM+S.ph),sunA=6.283*(t/YEAR),nodeA=S.node+6.283*t/S.nodeP;
    const near=Math.abs(Math.sin(sunA-nodeA))<.17;
    /* new moon near a node: the sun goes dark over a band of the land; full moon near a node: the moon turns red over the whole night side */
    if(ph<.04&&S.lastNew!==lun){S.lastNew=lun;if(near){S.n++;this.add('solar_eclipse',{sev:2,data:{band:this.band(S.n)},key:'eclipse',cool:0,force:1,cause:'The new moon passed in front of the sun near the crossing of their paths.'})}}
    if(ph>.5&&ph<.54&&S.lastFull!==lun){S.lastFull=lun;if(near&&(hourAt()>19||hourAt()<4||Math.random()<.5))this.add('lunar_eclipse',{sev:2,key:'lunar',cool:0,force:1,cause:'The full moon passed through the shadow of the world near the crossing of their paths.'})}
    /* comets come back on their orbits */
    for(const c of S.comets){const u=((t/c.P+c.ph)%1+1)%1;if(u<3*DAY/c.P&&t-c.last>c.P*.5){c.last=t;c.seen++;this.add('comet',{sev:c.seen===1?3:2,data:{k:c.k,name:c.name,seen:c.seen},key:'comet'+c.k,cool:0,force:1,
        cause:c.seen===1?'A star with a long tail, never seen before by any people, came near the sun.':'The star with the long tail returned, as it had '+c.seen+' times before.'})}}
    /* meteor showers: once a year, on the day the world crosses a comet's dust */
    const yr=Math.floor(t/YEAR),doy=(t/YEAR)%1;for(const c of S.comets){if(doy>=c.shower&&doy<c.shower+.02&&c.shY!==yr){c.shY=yr;const fresh=Math.max(.2,1-(t-c.last)/(YEAR*4));
        this.add('meteor_shower',{sev:fresh>.6?2:1,data:{k:c.k,fresh},key:'shower'+c.k,cool:0,force:1,cause:'The world passed through the dust '+c.name+' left on its road'+(fresh>.6?', fresh from its return':'')+'.'})}}
    /* the sun's cycle: at its height, on cold dark nights, lights in the sky over the cold lands */
    const sun=Math.sin(6.283*(t/S.sun.P+S.sun.ph)),hr=hourAt();if(sun>.8&&(hr>20||hr<4)&&!this.live('aurora').length&&Math.random()<dt/DAY*.6&&this.clim){const C=this.clim.R.filter(g=>g.land>.3&&g.heat<.32);
      if(C.length){const g=C[Math.floor(Math.random()*C.length)];this.add('aurora',{x:g.cx,y:g.cy,r:40,sev:1,key:'aurora',cool:.25,cause:'The sun was at the height of its stormy years; on a dark cold night its storms lit the sky over the cold lands.'})}}},
  /* the path of a solar eclipse: a band across the land */
  band(n){const r=rng(hashStr(String(cfg.seed)+'band'+n)),a=r()*3.1416,N=W.N;return{x:N*(.2+r()*.6),y:N*(.2+r()*.6),ux:Math.cos(a),uy:Math.sin(a),w:N*.09}},
  inBand(B,x,y){return Math.abs((x-B.x)*B.uy-(y-B.y)*B.ux)<B.w},
  /* ======================================================================================================
     LIFE: the census of the animals and the land (once a day)
     ====================================================================================================== */
  censusStep(){const C=this.census||(this.census={sp:{},cover:{}});const cnt={},sick={};
    /* what they died of lately: the old days count for less (each day keeps 85%) */
    if(C.dc)for(const sp in C.dc)for(const k in C.dc[sp])C.dc[sp][k]*=.85;
    for(const a of Eco.list){if(a.dead)continue;cnt[a.spId]=(cnt[a.spId]||0)+1;if(a.sick)(sick[a.spId]||(sick[a.spId]=[])).push(a)}
    for(const id in Object.assign({},cnt,C.sp)){const n=cnt[id]||0,S=C.sp[id]||(C.sp[id]={peak:n,low:n,hist:[]});S.hist.push(n);if(S.hist.length>16)S.hist.shift();S.peak=Math.max(S.peak*.985,n);S.n=n;
      const sp=DV.species[id],nm=sp?sp.name:id.replace(/_/g,' ');
      /* a species falls to a fraction of what it was */
      if(!S.down&&S.peak>=12&&n<S.peak*.3){S.down=W.time;S.from=Math.round(S.peak);const why=this.whyDown(id);this.add('decline',{name:'Decline of the '+nm.toLowerCase(),sev:n<S.peak*.12?3:2,data:{sp:id,from:S.from,to:n},key:'decline:'+id,cool:1,noArea:1,cause:'There were '+S.from+' '+nm.toLowerCase()+' in the world; now '+n+'. '+why})}
      else if(S.down&&n>=S.from*.6){const P=this.list.filter(e=>e.type==='decline'&&e.data.sp===id).pop();S.down=0;this.add('recovery',{name:'Recovery of the '+nm.toLowerCase(),sev:2,parent:P&&P.id,data:{sp:id},key:'recov:'+id,cool:1,cause:'From '+(P?P.data.to:'a few')+' the '+nm.toLowerCase()+' grew back to '+n+'.'})}
      /* a boom: a species tripled in a year */
      if(S.hist.length>=8&&n>=30&&n>S.hist[0]*2.6){const why=this.whyBoom(id);this.add('boom',{name:'The '+nm.toLowerCase()+' multiply',sev:1,data:{sp:id},key:'boom:'+id,cool:2,cause:'The '+nm.toLowerCase()+' grew from '+S.hist[0]+' to '+n+' within a year. '+why})}}
    /* a sickness spreading in a herd */
    for(const id in sick){const L=sick[id];if(L.length<5)continue;let sx=0,sy=0;for(const a of L){sx+=a.x;sy+=a.y}const x=sx/L.length,y=sy/L.length,near=L.filter(a=>Math.hypot(a.x-x,a.y-y)<18).length;
      const tot=Eco.list.filter(a=>!a.dead&&a.spId===id&&Math.hypot(a.x-x,a.y-y)<18).length;if(near>=5&&near>=tot*.25){const sp=DV.species[id];this.add('epizootic',{name:'Sickness among the '+(sp?sp.name.toLowerCase():id),x,y,r:18,sev:near>=12?2:1,data:{sp:id},key:'epiz:'+id,cool:1,
        cause:near+' of '+tot+' '+(sp?sp.name.toLowerCase():id)+' here were sick: the sickness passes from beast to beast where they crowd.'})}}
    this.landStep()},
  whyDown(id){const c=this.census&&this.census.dc&&this.census.dc[id];if(!c)return'';const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return top?'Most of them died of '+top[0].replace(/^hunted by humans$/,'the hunters\' spears')+'.':''},
  whyBoom(id){const sp=DV.species[id];if(!sp)return'';const pred=Object.entries(DV.species).filter(([k,s])=>s.hunts&&s.hunts[id]).map(([k])=>k);const C=this.census.sp;const fell=pred.filter(k=>C[k]&&C[k].hist.length>=8&&C[k].n<C[k].hist[0]*.6);
    return fell.length?'The '+fell.map(k=>DV.species[k].name.toLowerCase()).join(' and ')+' that hunted them had grown few.':''},
  /* a land whose plants and animals are both gone */
  landStep(){const C=this.clim,N=W.N;if(!C)return;const cov=this.census.cover,M=SEASON_MUL[seasonAt()];
    for(const g of C.R){if(g.land<.4)continue;let a=0,c=0;for(let k=0;k<40;k++){const x=g.x0+(Math.random()*C.B|0),y=g.y0+(Math.random()*C.B|0);if(x>=N||y>=N)continue;const i=y*N+x;a+=Env.G[i]+Env.B[i];c+=Env.Gc[i]*M[0]+Env.Bc[i]*M[1]}
      const v=c?a/c:1,an=Eco.cells?this.animalsIn(g):0,P=cov[g.i]||(cov[g.i]={v,an,hist:[]});P.hist.push([v,an]);if(P.hist.length>9)P.hist.shift();
      const old=P.hist[0],low=P.hist.slice(-4).every(h=>h[0]<.3);if(P.hist.length>=8&&v<.25&&low&&old[0]>.6&&old[1]>=10&&an<old[1]*.3&&!this.at(g.cx,g.cy,0,e=>e.type==='drought'||e.type==='heatwave'||e.type==='winter').length){const why=this.recent(g.cx,g.cy,YEAR,e=>['fire','drought','locusts','eruption','heatwave'].includes(e.type)).map(e=>e.name.toLowerCase());
        this.add('collapse_eco',{x:g.cx,y:g.cy,r:C.B*.7,sev:2,key:'eco:'+g.i,cool:3,parent:(this.recent(g.cx,g.cy,YEAR,e=>e.cat==='natural').pop()||{}).id,
          cause:'Within a year the plants here fell to '+Math.round(v*100)+'% of what the land can bear and the animals from '+old[1]+' to '+an+(why.length?', after '+[...new Set(why)].join(' and '):'')+'.'})}}},
  animalsIn(g){const C=this.clim;let n=0;Eco.near({x:g.x0+C.B/2,y:g.y0+C.B/2},C.B*.7,a=>{if(!a.dead&&!a.fly)n++});return n},
  /* ======================================================================================================
     PEOPLES: famine, found in the stores and the hunger
     ====================================================================================================== */
  famine(){for(const e of this.live('famine').slice())if(!Folk.tribes.has(e.peoples[0]))this.end(e,'gone');   /* the people is no more, and its hunger with it */
    for(const t of Folk.tribes.values()){const ppl=Folk.member(t,p=>!p.dead&&p.role!=='infant'),n=ppl.length;if(n<6&&!(n&&this.live('famine').some(e=>e.peoples[0]===t.id)))continue;const days=t.store/Math.max(1,n*.67),hungry=ppl.filter(p=>p.hunger>.6).length/n;
      const E=this.live('famine').find(e=>e.peoples[0]===t.id);
      if(E){E.data.min=Math.min(E.data.min,days);E.data.peak=Math.max(E.data.peak,hungry);if(days>2&&hungry<.25){E.data.ok=(E.data.ok||0)+1;if(E.data.ok>=3)this.end(E,'fed')}else E.data.ok=0;continue}
      t.famQ=days<.8&&hungry>.35?(t.famQ||0)+1:0;
      if(t.famQ>=4){t.famQ=0;const near=this.recent(t.camp.x,t.camp.y,YEAR,e=>['drought','flood','locusts','winter','heatwave','eruption','fire','storm'].includes(e.type)||e.type==='epidemic'&&e.peoples.includes(t.id)),P=near[near.length-1];
        const war=typeof War!=='undefined'&&War.of(t).length,lost=P&&P.tribes&&P.tribes[t.id]&&P.tribes[t.id].fields;
        const why=P?'after '+P.name.toLowerCase()+(lost?' destroyed '+lost+' of their fields':'')+'.':war?'while the war kept the hunters and farmers from their work.':'when the land round '+t.camp.name+' could no longer feed so many.';
        this.add('famine',{name:'Famine at '+t.camp.name,x:t.camp.x,y:t.camp.y,r:6,sev:hungry>.7?3:hungry>.5?2:1,tribes:[t.id],parent:P&&P.id,data:{tid:t.id,min:days,peak:hungry,pop:n},key:'famine:'+t.id,cool:.5,
          cause:'The stores of the '+t.name+' ran out ('+Math.round(days*10)/10+' days of food left) and '+Math.round(hungry*100)+'% of them went hungry, '+why})}}},
  /* the cause of a people's event: the latest event of these kinds over its camp */
  causeOf(t,kinds,span){const L=this.recent(t.camp.x,t.camp.y,span||YEAR,e=>kinds.includes(e.type)&&(e.peoples.includes(t.id)||e.x!=null));return L[L.length-1]||null},
  /* a sickness finds more victims where a flood fouled the water or hunger weakened the people (plague.js) */
  sickMul(t){if(!this.list.length)return 1;let m=1;for(const e of this.live())if(e.x!=null&&Math.hypot(t.camp.x-e.x,t.camp.y-e.y)<=e.r+4){if(e.type==='flood')m*=2.2;else if(e.type==='famine'&&e.peoples[0]===t.id)m*=1.6;else if(e.type==='eruption')m*=1.3}return m},
  /* ---------- keeping ---------- */
  save(){const C=this.clim;return{v:1,list:this.list,nid:this.nid,cool:this.cool,clim:C?C.R.map(g=>[g.m,g.m1,g.mn,g.w,g.snow,g.dd,g.cold,g.hot,g.bloom,g.melted?1:0]):null,
    tect:this.tect?{R:this.tect.R.map(q=>[q.s,q.thr]),vol:this.tect.vol}:null,sky:this.sky?{n:this.sky.n,lastNew:this.sky.lastNew,lastFull:this.sky.lastFull,comets:this.sky.comets.map(c=>[c.seen,c.last,c.shY||-1])}:null,
    census:this.census,swarms:this.swarms}},
  load(S){this.reset();if(!S||typeof S!=='object')return;const arr=v=>Array.isArray(v)?v:[];
    this.list=arr(S.list).filter(e=>e&&WORLD_EVENTS[e.type]).map(e=>Object.assign({children:[],peoples:[],tribes:{},civs:{},dmg:{},immediate:[],secondary:[],interp:{},data:{}},e));this.nid=S.nid||this.list.length+1;this.cool=S.cool||{};
    if(S.clim){this.climInit();S.clim.forEach((a,k)=>{const g=this.clim.R[k];if(!g||!Array.isArray(a))return;[g.m,g.m1,g.mn,g.w,g.snow,g.dd,g.cold,g.hot,g.bloom]=a.map(Number);g.melted=a[9]})}
    if(S.tect){this.tectInit();arr(S.tect.R).forEach((a,k)=>{const q=this.tect.R[k];if(q&&a){q.s=a[0];q.thr=a[1]}});this.tect.vol=S.tect.vol||{}}
    if(S.sky){this.skyInit();const K=this.sky;K.n=S.sky.n||0;K.lastNew=S.sky.lastNew;K.lastFull=S.sky.lastFull;arr(S.sky.comets).forEach((a,k)=>{const c=K.comets[k];if(c&&a){c.seen=a[0];c.last=a[1];c.shY=a[2]}})}
    this.census=S.census||null;this.swarms=arr(S.swarms);
    /* an event whose kind keeps something in the world (a zone, a fire) picks it up again (world_events.js resume) */
    for(const E of this.live()){const K=WORLD_EVENTS[E.type];if(K.resume)K.resume(E)}},
};
/* ======================================================================================================
   OBSERVERS: the events the peoples' own systems already make, recorded as they happen, with what led to them
   ====================================================================================================== */
/* the chronicle lines a call writes (to read what a system decided) */
{const E0=Folk.event;Folk.event=function(t,text,kind){if(WorldEvents.cap)WorldEvents.cap.push({t,text,kind});return E0.apply(this,arguments)}}
WorldEvents.capture=function(fn){const prev=this.cap,L=[];this.cap=L;let r;try{r=fn()}finally{this.cap=prev;if(prev)prev.push(...L)}return{r,L}};
WorldEvents.wrap=function(obj,name,after,opt){const f0=obj[name];if(typeof f0!=='function')return;obj[name]=function(...a){const before=opt&&opt.before?opt.before.apply(this,a):null;const{r,L}=WorldEvents.capture(()=>f0.apply(this,a));try{after.call(this,r,a,L,before)}catch(e){console.warn('world events observer',name,e)}return r}};
const WE_OBS=(type,o)=>WorldEvents.add(type,Object.assign({force:1,cool:0},o));
/* epidemics (plague.js): the sickness, its spread and its toll; flood and famine make outbreaks likelier (WorldEvents.sickMul) */
WorldEvents.wrap(Plague,'start',function(O,[t,kind]){if(!O)return;const n=t.members.size,P=WorldEvents.causeOf(t,['flood','famine','eruption'],YEAR),well=Settle.of(t).some(b=>b.done&&/^well/.test(b.kind));
  const why=[n>=24?'many people crowded together ('+n+')':'',t.store<n*.4?'hunger had weakened them':'',!well?'they drew their water from the open river':'',P?'it came after '+P.name.toLowerCase():''].filter(Boolean);
  const E=WE_OBS('epidemic',{name:'The '+PLAGUE_KINDS[kind].name+' at '+t.camp.name,x:t.camp.x,y:t.camp.y,r:8,sev:PLAGUE_KINDS[kind].lethal>2.5?3:2,tribes:[t.id],parent:P&&P.id,data:{oid:O.id},cause:'A sickness broke out at '+t.camp.name+(why.length?': '+why.join(', ')+'.':'.')});if(E)O.weid=E.id});
WorldEvents.wrap(Plague,'end',function(r,[O]){const E=O&&O.weid&&WorldEvents.rec(O.weid);if(!E)return;E.peoples=[...new Set([...E.peoples,...O.tribes])];E.dmg.killed=O.deaths;E.dmg.hurt=O.total;E.summary=O.total+' fell ill in '+O.tribes.length+' village'+(O.tribes.length>1?'s':'')+(O.deaths?', '+O.deaths+' died.':', and all lived.');E.sev=Math.max(E.sev,O.deaths>=20?4:O.deaths>=8?3:2);WorldEvents.end(E,'passed')});
/* famine deaths and the refugees it drives out */
{const D0=Folk.die;Folk.die=function(p,cause){if(p&&!p.dead&&cause==='starvation'){const F=WorldEvents.live('famine').find(e=>e.peoples[0]===p.tribe);if(F){F.dmg.starved=(F.dmg.starved||0)+1;F.dmg.killed=(F.dmg.killed||0)+1}}return D0.apply(this,arguments)}}
WorldEvents.wrap(Migrate,'daily',function(r,a,L){for(const l of L){if(!l.t||!/Hunger drove/.test(l.text))continue;const F=WorldEvents.live('famine').find(e=>e.peoples[0]===l.t.id);if(F){F.dmg.refugees=(F.dmg.refugees||0)+1;Divine.note(F,l.text,true)}}});
/* wars */
WorldEvents.wrap(War,'declare',function(r,[a,b,goal],L,n0){if(War.list.length<=n0)return;const w=War.list[War.list.length-1];const civil=Polity.feud(a,b)&&(a.parent===b.id||b.parent===a.id);
  const P=WorldEvents.list.filter(e=>(e.type==='famine'||e.type==='rebellion')&&(e.peoples.includes(a.id)||e.peoples.includes(b.id))&&(!e.done||W.time-e.end<YEAR*2)).pop();
  const E=WE_OBS(civil?'civil_war':'war',{name:(civil?'Civil war: ':'')+'the '+a.name+' against the '+b.name,x:(a.camp.x+b.camp.x)/2,y:(a.camp.y+b.camp.y)/2,r:Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y)/2+6,sev:2,tribes:[a.id,b.id],parent:P&&P.id,data:{wid:w.id},noArea:1,
    cause:(L.find(l=>l.kind==='war')||{text:'The '+a.name+' went to war with the '+b.name+' ('+WAR_GOALS[goal].name+').'}).text});if(E)w.weid=E.id},{before(){return War.list.length}});
WorldEvents.wrap(War,'peace',function(r,[w,a,b,end],L){const E=w.weid&&WorldEvents.rec(w.weid);if(!E)return;E.dmg.killed=(w.dead?w.dead.a+w.dead.b:0);E.summary=(L.find(l=>l.kind==='war')||{text:''}).text||('The war ended: '+end+'.');E.sev=Math.max(E.sev,E.dmg.killed>=20?4:E.dmg.killed>=8?3:2);WorldEvents.end(E,end);
  if(end==='won'&&w.goal==='conquest'){const win=Folk.tribes.get(w.a);if(win)WE_OBS('expansion',{name:'The '+win.name+' expand their realm',x:win.camp.x,y:win.camp.y,r:10,sev:2,tribes:[w.a,w.b],parent:E.id,cause:'They won the war of conquest against the '+(Folk.tribes.get(w.b)||{name:'enemy'}).name+'.'})}});
/* risings, riots, strikes, coups (statecraft.js) */
WorldEvents.wrap(Statecraft,'factionAct',function(r,[t],L,u0){const R=t.reign||{};if((R.unrest||0)<=u0)return;const txt=L.map(l=>l.text).join(' ');
  const fam=WorldEvents.live('famine').find(e=>e.peoples[0]===t.id)||WorldEvents.causeOf(t,['famine','epidemic','drought','flood','eruption','quake'],YEAR*.6);
  const type=/led \d+ of them away/.test(txt)?'rebellion':/raised .* on their shields|set .* in the seat|seized/.test(txt)?'coup':/shut their workshops/.test(txt)?'crisis':'unrest';
  WE_OBS(type,{name:{rebellion:'Rising at ',coup:'Overthrow at ',crisis:'Strike of the guilds at ',unrest:'Unrest at '}[type]+t.camp.name,x:t.camp.x,y:t.camp.y,r:5,sev:type==='rebellion'||type==='coup'?3:type==='crisis'?2:1,tribes:[t.id],parent:fam&&fam.id,instant:1,
    cause:(L[0]||{text:''}).text+(fam?' It came after '+fam.name.toLowerCase()+'.':'')})},{before(t){return(t.reign&&t.reign.unrest)||0}});
WorldEvents.wrap(Statecraft,'plot',function(r,[t],L){const l=L.find(l=>l.kind==='politics');if(!l||!/(killed|poison|murder|overthrew|seized|struck down)/i.test(l.text))return;WE_OBS('coup',{name:'Plot at '+t.camp.name,x:t.camp.x,y:t.camp.y,r:5,sev:2,tribes:[t.id],instant:1,cause:l.text})});
/* dynasties (polity.js) */
WorldEvents.wrap(Polity,'found',function(r,[t,p,quiet],L,old){if(!t.dynasty||t.dynasty===old||quiet)return;WE_OBS('dynasty',{name:t.dynasty.name+' rises',x:t.camp.x,y:t.camp.y,r:5,sev:1,tribes:[t.id],instant:1,cause:(L[0]||{text:p.name+' founded a new ruling house among the '+t.name+'.'}).text})},{before(t){return t.dynasty}});
WorldEvents.wrap(Polity,'onSplit',function(r,[t,nt]){if(nt.overlord===t.id)WE_OBS('expansion',{name:'The '+t.name+' gain a vassal',x:nt.camp.x,y:nt.camp.y,r:6,sev:1,tribes:[t.id,nt.id],instant:1,cause:'The '+nt.name+', who went out from the '+t.name+', stayed bound to them as vassals.'})});
/* migrations, collapses, new settlements (people.js, via the chronicle) */
DV.on('historyEvent',(t,e)=>{if(!t||!WorldEvents.on||!W)return;
  if(e.kind==='migration'&&/ moved to /.test(e.text)){const P=WorldEvents.causeOf(t,['drought','flood','fire','quake','eruption','famine','winter','heatwave','locusts','epidemic','collapse_eco'],YEAR);
    WE_OBS('migration',{name:'The '+t.name+' move',x:t.camp.x,y:t.camp.y,r:6,sev:t.members.size>=30?2:1,tribes:[t.id],instant:1,parent:P&&P.id,cause:e.text+(P?' It followed '+P.name[0].toLowerCase()+P.name.slice(1)+'.':'')})}
  else if(e.kind==='collapse'){const P=WorldEvents.causeOf(t,['famine','epidemic','war','civil_war','drought','eruption','quake','flood','fire'],YEAR*2);
    WE_OBS('fall',{name:'End of the '+t.name,x:t.camp.x,y:t.camp.y,r:6,sev:3,tribes:[t.id],instant:1,parent:P&&P.id,cause:e.text+(P?' It came after '+P.name.toLowerCase()+'.':'')})}});
DV.on('tribeFounded',t=>{if(!W||!t.parent)return;const P=Folk.tribes.get(t.parent);if(!P)return;WE_OBS('founding',{name:'The '+t.name+' found '+t.camp.name,x:t.camp.x,y:t.camp.y,r:6,sev:1,tribes:[t.id,P.id],instant:1,cause:'A band left the '+P.name+' to settle new land at '+t.camp.name+'.'})});
/* discoveries (tech.js): firsts in the world, knowledge passed between peoples, new ages, trade roads */
WorldEvents.wrap(Tech,'learn',function(r,[t,id,teach],L,had){if(had||!t.knows[id])return;const T=TECH[id],first=History.firsts[id]&&History.firsts[id].tid===t.id&&History.firsts[id].at===W.time,agri=/farm|plough|irrigat|rotation|mill|terrace|seed/.test(id);
  if(first&&T.cost>0)WE_OBS('discovery',{name:(agri?'Farming discovery: ':'Discovery: ')+T.name.toLowerCase(),x:t.camp.x,y:t.camp.y,r:4,sev:T.era>=3?2:1,tribes:[t.id],instant:1,cause:(L.find(l=>l.kind==='discovery')||{text:'The '+t.name+' were the first in the world to know '+T.name.toLowerCase()+'.'}).text});
  else if(teach&&teach!==t&&T.cost>0)WE_OBS('exchange',{name:T.name+' passes to the '+t.name,x:t.camp.x,y:t.camp.y,r:4,sev:1,tribes:[t.id,teach.id],instant:1,quietToast:1,cause:'The '+teach.name+' taught the '+t.name+' '+T.name.toLowerCase()+'.'})},{before(t,id){return!!(t.knows&&t.knows[id])}});
WorldEvents.wrap(Tech,'enter',function(r,[t,e],L,was){if(t.era<=was)return;WE_OBS('new_age',{name:'The '+t.name+' enter the time they call '+Times.era(e),x:t.camp.x,y:t.camp.y,r:4,sev:2,tribes:[t.id],instant:1,cause:(L[0]||{text:''}).text})},{before(t){return t.era}});
WorldEvents.wrap(Roads,'trip',function(r,a,L){const l=L.find(l=>/wore into a road/.test(l.text));if(!l)return;const p=a[1],t=a[0],o=Folk.tribes.get(p&&p.trade&&p.trade.to);if(!o)return;
  WE_OBS('trade_route',{name:'Road between '+t.camp.name+' and '+o.camp.name,x:(t.camp.x+o.camp.x)/2,y:(t.camp.y+o.camp.y)/2,r:Math.hypot(t.camp.x-o.camp.x,t.camp.y-o.camp.y)/2,sev:1,tribes:[t.id,o.id],instant:1,noArea:1,cause:l.text})});
/* the first time a people finds a good stone, ore or clay near its camp (Tech.geo) is in the chronicle as a 'discovery' too */
/* faiths (faith.js): a new faith, a prophet, a schism, a sacred place, a miracle seen */
WorldEvents.wrap(Faith,'found',function(r,[t],L,rid){const F=t.faith;if(!F||F.rid===rid)return;WE_OBS('new_faith',{name:'A new faith among the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:2,tribes:[t.id],instant:1,cause:(L.find(l=>l.kind==='faith')||{text:'The '+t.name+' gave their beliefs a name and an order.'}).text})},{before(t){return t.faith&&t.faith.rid}});
WorldEvents.wrap(Faith,'reveal',function(r,[t,who,how],L,h0){const F=t.faith;if(!F)return;const l=L.find(l=>l.kind==='faith');if(!l)return;
  if(F.heresy&&F.heresy!==h0)WE_OBS('schism',{name:'Schism among the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:2,tribes:[t.id],instant:1,cause:l.text,parent:(WorldEvents.causeOf(t,['famine','epidemic','eruption','quake','drought','solar_eclipse','comet'],YEAR)||{}).id});
  else if(how==='prophet'||/began to preach/.test(l.text))WE_OBS('prophet',{name:'A prophet among the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:1,tribes:[t.id],instant:1,cause:l.text,parent:(WorldEvents.causeOf(t,['famine','epidemic','eruption','quake','drought','solar_eclipse','comet'],YEAR)||{}).id})},{before(t){return t.faith&&t.faith.heresy}});
WorldEvents.wrap(Faith,'events',function(r,[t],L){for(const l of L){if(l.kind!=='faith')continue;if(/sacred|holy place/i.test(l.text)&&/became|made|marked/.test(l.text))WE_OBS('sacred_site',{name:'A holy place of the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:1,tribes:[t.id],instant:1,cause:l.text});
  else if(/miracle/i.test(l.text))WE_OBS('miracle_seen',{name:'A wonder seen by the '+t.name,x:t.camp.x,y:t.camp.y,r:5,sev:1,tribes:[t.id],instant:1,cause:l.text})}});
/* the sky now drives the omens (faith.js): no more signs drawn at random */
{const T0=Omens.tick;Omens.tick=function(){if(WorldEvents.on())return;return T0.apply(this,arguments)}}
/* what the animals die of (for the cause of a species' decline), and the dead of a herd sickness */
DV.on('animalDied',(a,cause)=>{if(!W||!a)return;const C=WorldEvents.census||(WorldEvents.census={sp:{},cover:{}}),D=C.dc||(C.dc={}),m=D[a.spId]||(D[a.spId]={});m[cause]=(m[cause]||0)+1;
  if(cause==='disease')for(const E of WorldEvents.live('epizootic'))if(E.data.sp===a.spId&&Math.hypot(a.x-E.x,a.y-E.y)<=E.r){E.dmg.animals=(E.dmg.animals||0)+1;break}});
DV.on('simStep',sd=>WorldEvents.tick(sd));
DV.on('worldBuilt',()=>WorldEvents.reset());
/* the events go into the god's keeping (Divine.save: there is still no whole-world save) */
{const S0=Divine.save,L0=Divine.load;Divine.save=function(){const o=S0.apply(this,arguments);o.events=JSON.parse(JSON.stringify(WorldEvents.save()));return o};Divine.load=function(S){const r=L0.apply(this,arguments);WorldEvents.load(S&&S.events||null);return r}}

;
