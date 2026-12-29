/* ---- src/sim/explore.js ---- */
'use strict';
/* ===== Journeys and the known world =====
   The map      every people knows only the land it has seen: what lies round its camp, along its traders' roads and its
                soldiers' marches, along the coasts its ships have charted, and what its explorers walked. Knowledge is
                kept per people on blocks of six cells (t.map). A daughter people takes a copy along; friendly peoples
                with embassies share theirs (diplomacy.js).
   Meeting      two peoples have to meet before they can trade, treat or fight: when one sees the other's camp, or a
                traveller of one arrives there (t.contact).
   Expeditions  curious peoples with food to spare send out a leader with a few companions into the nearest unknown land.
                They walk leg by leg, live on what they carry and find, may be killed by beasts, thirst or cold, and come
                home with what they saw: veins in the ground, peoples nobody knew, good land to settle (a later daughter
                village goes there), burning mountains and lonely springs.
   Journeys     the same walking is used by envoys, by people who leave one people for another, and by the exiled.
                p.trip: {k, stage, x, y, t0, prov, ...}; Journey.decide is a day on the road (from Folk.decide). */
Object.assign(FOLK_STATE,{journey:'On a journey'});Object.assign(COMMIT,{journey:400});
const Journey={
  sent:0,lost:0,
  free(p,t){return p.age>=17&&p.age<54&&p.hp>.65&&p.hunger<.7&&!p.preg&&!p.sick&&!p.crew&&!p.pilgrim&&!p.trade&&!p.trip&&!p.away&&!p.ship&&!p.refuge&&!p.war&&!p.mc&&!p.trap&&p.id!==t.chief&&p.id!==t.shaman&&!/^(infant|child|elder|soldier)$/.test(p.role)&&!(t.builders&&t.builders.has(p.id))},
  start(p,t,k,x,y,o){const far=Math.hypot(x-p.x,y-p.y),prov=Math.min(t.store*.12,(o&&o.prov)||Math.max(2.4,Math.min(5,1.6+far*.035)));   /* food by the length of the way, and a skin of water */t.store-=prov;p.trip=Object.assign({k,x,y,stage:'go',t0:W.time,prov,home:t.id,max:YEAR*.9},o||{},{prov});p.carry=0;Folk.done(p);this.sent++;return p.trip},
  decide(p,t,c){const T=p.trip;if(!T)return false;
    if(T.lead){const L=Folk.byId.get(T.lead);if(!L||L.dead||!L.trip||L.tribe!==p.tribe){T.lead=0;T.stage='back'}else{T.stage=L.trip.stage;T.x=L.x+Math.cos(p.id)*1.1;T.y=L.y+Math.sin(p.id)*.8}}
    if(W.time-T.t0>T.max&&T.stage==='go'&&!T.lead){T.stage='back'}
    /* far too long on the way home: the water has cut it off, the people has moved on, or there is never enough to eat. They ask
       at the nearest hearth instead of wandering for years */
    if(T.stage==='back'&&!T.lead&&W.time-T.t0>T.max*(Way.joined(p.x,p.y,t.camp.x,t.camp.y)?1.6:1)&&W.time>(T.sk||0)&&p.state!=='sleep'){T.sk=W.time+DAY*2;const d=Math.hypot(p.x-t.camp.x,p.y-t.camp.y),J=Way.joined(p.x,p.y,t.camp.x,t.camp.y);if(d<=14&&J){this.home(p,t,T);return false}if(d>26||!T.sw){if(d<=26&&!J){T.sw=1;p.swim=W.time+DAY;/* home lies just over the water */}else this.strand(p,t,T)}else{T.sw=0;this.strand(p,t,T)}}
    if(Eco.atWater(Folk.idx(p))){T.skin=2.2;p.thirst=Math.min(p.thirst,.05)}else if(p.thirst>.45&&(T.skin==null||T.skin>0)){if(T.skin==null)T.skin=1.8;const k=Math.min(T.skin,p.thirst-.08);T.skin-=k;p.thirst-=k}
    if(p.thirst>.68)return false;
    if(p.hunger>.5&&T.prov>0){const k=Math.min(T.prov,p.hunger-.1);T.prov-=k;p.hunger-=k}
    if(p.hunger>.62&&!c.night){if(p.state==='gather'&&p.desp&&p.stT<40)return true;if(Folk.forage(p,t))return true}
    if(c.night&&(p.energy<.4||p.state==='sleep'&&p.energy<.95)){if(p.state!=='sleep')Folk.set(p,'sleep');p.biv=1;return true}
    if(p.warmth<.25&&Env.temp(Folk.idx(p))<.3&&T.stage==='go'&&!T.lead)T.stage='back';
    if(p.hp<.4&&T.stage==='go'&&!T.lead)T.stage='back';
    const X=T.stage==='back'?t.camp.x:T.x,Y=T.stage==='back'?t.camp.y:T.y;p.biv=0;
    Folk.set(p,'journey',X+Math.cos(p.id*1.7)*.8,Y+Math.sin(p.id*1.7)*.6);if(p.state==='journey')p.run=p.energy>.35&&p.hp>.5?1:0;
    if(p.state==='journey'&&T.lx!=null&&Math.hypot(p.x-T.lx,p.y-T.ly)<.6){if((T.stuck=(T.stuck||0)+1)>14){T.stuck=0;if(T.stage==='go'&&!T.lead){if(T.k==='explore'&&T.found&&Explore.leg(p,t,T))return true;T.stage='back'}else if(T.stage==='back'&&W.time-T.t0>T.max*2){p.trip=null;Folk.done(p);return false}}}else T.stuck=0;T.lx=p.x;T.ly=p.y;
    return true},
  strand(p,t,T){let to=null,bd=80;for(const o of Folk.tribes.values()){if(o===t||o.moving||o.members.size<5||War.at(t,o)||T.not===o.id||typeof Plague!=='undefined'&&Plague.closed(o)||!Way.joined(p.x,p.y,o.camp.x,o.camp.y))continue;const d=Math.hypot(o.camp.x-p.x,o.camp.y-p.y);if(d<bd){bd=d;to=o}}if(!to)return false;
    if(t.envoy===p.id)t.envoy=0;const fam=[p];for(const id of t.members){const q=Folk.byId.get(id);if(q&&!q.dead&&q.trip&&q.trip.lead===p.id)fam.push(q)}
    p.trip={k:'settle',x:to.camp.x,y:to.camp.y,stage:'go',t0:W.time,prov:T.prov||0,home:t.id,max:YEAR*.8,to:to.id,not:to.id,why:'lost',fam:fam.map(q=>q.id),hn:to.name,wy:'the way home, which they could not find'};for(const q of fam)if(q!==p)q.trip.why='lost';Folk.note(p,'Could not find the way home, and turned towards the fires of the '+to.name);this.strayed=(this.strayed||0)+1;return true},
  /* the end of a leg (Folk.work, state 'journey') */
  work(p,t){const T=p.trip;if(!T){Folk.done(p);return}if(!Folk.arrived(p,T.k==='explore'?2.2:1.6))return;if(T.lead&&T.stage==='go'){const L=Folk.byId.get(T.lead);if(L&&Math.hypot(L.x-p.x,L.y-p.y)>2.4)Folk.done(p);/* the leader walked on: after them */return}Folk.done(p);
    if(T.stage==='back'){if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>12&&W.time-T.t0<T.max*2.5)return;/* turned round just now: the way home is still before them */this.home(p,t,T);return}
    if(T.k==='explore'&&T.found)Explore.leg(p,t,T)||(T.stage='back');
    else if(T.k==='envoy'){Diplomacy.arrive(p,t,T);T.stage='back'}
    else if(T.k==='settle'){this.settled(p,t,T)}
    else T.stage='back'},
  home(p,t,T){p.trip=null;p.trips=(p.trips||0)+1;t.store+=Math.max(0,T.prov)*.6;if(T.k==='explore'&&T.found)Explore.report(p,t,T);if(T.k==='envoy')Diplomacy.home(p,t,T);if(typeof Psyche!=='undefined')Psyche.feel(p,'joy',.15)},
  /* ---------- going to live with another people ---------- */
  settle(who,t,to){const fam=[who];const pa=Folk.byId.get(who.partner);if(pa&&pa.tribe===t.id&&pa.id!==t.chief&&pa.id!==t.shaman&&!pa.trade&&!pa.ship&&!pa.war&&!pa.trip)fam.push(pa);for(const id of who.kids){const k=Folk.byId.get(id);if(k&&k.tribe===t.id&&k.age<15)fam.push(k)}
    const g=fam.filter(p=>p.age>=3),T=this.start(who,t,'settle',to.camp.x,to.camp.y,{to:to.id,fam:fam.map(p=>p.id),max:YEAR*.6});for(const p of g)if(p!==who)this.start(p,t,'settle',to.camp.x,to.camp.y,{to:to.id,lead:who.id,prov:1.4,max:YEAR*.6});
    Folk.note(who,'Left '+t.camp.name+' to live among the '+to.name);if(t.members.size<60)Folk.event(t,who.name+(fam.length>1?' and '+(fam.length-1)+' of the family':'')+' left '+t.camp.name+' for a better life among the '+to.name+'.','migration');return T},
  settled(p,t,T){const o=Folk.tribes.get(T.to);const fam=(T.fam||[p.id]).map(id=>Folk.byId.get(id)).filter(q=>q&&!q.dead&&(Math.hypot(q.x-p.x,q.y-p.y)<12||q.age<3));if(!o||o.gone||War.at(t,o)){for(const q of fam)if(q.trip)q.trip.stage='back';return}
    for(const q of fam){q.trip=null;Folk.join(q,o);q.home=0;q.fromT=t.id;Folk.done(q);Folk.dress(q,o);Folk.note(q,'Came to live among the '+o.name);if(q.age>=14&&typeof Psyche!=='undefined'){Psyche.feel(q,'joy',.2);q.trait.loyalty=cl((q.trait.loyalty||.5)+.05)}}
    Explore.meet(t,o,p);const S=Census.now(o);S.imm+=fam.length;Census.now(t).emi+=fam.length;if(typeof Ethnos!=='undefined')Ethnos.mix(o,t,fam.length/Math.max(8,o.members.size)*.5);
    if(o.members.size<60)Folk.event(o,p.name+(fam.length>1?' and '+(fam.length-1)+' more':'')+' came from the '+t.name+' to live at '+o.camp.name+'.','migration')},
  /* driven out: only when there is somewhere to go */
  exile(p,t){let to=null,bd=80;for(const o of Folk.tribes.values()){if(o===t||!Trade.ok(o)||!Explore.met(t,o))continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d<bd&&Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)){bd=d;to=o}}if(!to||p.trip)return false;if(p.partner){const q=Folk.byId.get(p.partner);if(q)q.partner=0;p.partner=0}this.start(p,t,'settle',to.camp.x,to.camp.y,{to:to.id,fam:[p.id],exile:1});return true},
  why(p){const T=p.trip,o=T.to&&Folk.tribes.get(T.to);if(T.lead){const L=Folk.byId.get(T.lead);return'Goes with '+(L?L.name:'the leader')+(T.k==='explore'?' into unknown land.':'.')}if(T.stage==='back')return'Is on the way home'+(T.k==='explore'?' with news of far places.':T.k==='envoy'?' with the answer.':'.');
    return T.k==='explore'?'Wants to know what lies beyond the edge of the map.':T.k==='envoy'?'Carries a message to the '+(o?o.name:'neighbours')+': '+(Diplomacy.KIND[T.msg]||{}).name+'.':T.exile?'Was driven out, and must ask strangers for a roof.':'Leaves for a better life among the '+(o?o.name:'neighbours')+'.'},
};
const Explore={
  B:6,acc:0,
  reset(){this.acc=0},
  m(){return Math.ceil(W.N/this.B)},
  of(t){const m=this.m();if(!t.map||t.map.length!==m*m){t.map=new Uint8Array(m*m);t.contact=t.contact||{};for(const o in(t.ties||{}))t.contact[o]=1;for(const o in(t.rel||{}))t.contact[o]=1;this.see(t,t.camp.x,t.camp.y,16)}return t.map},
  see(t,x,y,r){const B=this.B,m=this.m(),M=t.map,R=Math.max(0,Math.ceil(r/B)),cx=x/B|0,cy=y/B|0;let n=0;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cx+i,b=cy+j;if(a<0||b<0||a>=m||b>=m||Math.hypot(i,j)*B>r+B*.4)continue;const k=b*m+a;if(!M[k]){M[k]=1;n++}}if(n)t.seen=(t.seen||0)+n;return n},
  knows(t,x,y){const M=this.of(t),B=this.B;return!!M[(y/B|0)*this.m()+(x/B|0)]},
  share(t){const M=this.of(t);let n=0;for(let i=0;i<M.length;i++)n+=M[i];return n/M.length},
  met(a,b){return!!(a.contact&&a.contact[b.id]||b.contact&&b.contact[a.id])},
  meet(a,b,p){if(!a||!b||a===b)return false;const first=!this.met(a,b);(a.contact||(a.contact={}))[b.id]=a.contact[b.id]||W.time;(b.contact||(b.contact={}))[a.id]=b.contact[a.id]||W.time;
    if(first&&p!==0&&W.time-Math.min(a.founded,b.founded)>YEAR){const kin=a.lang&&b.lang&&(a.lang.family||a.lang.name)===(b.lang.family||b.lang.name);Folk.event2(a,b,(p?p.name+' of the '+a.name+' came upon the '+b.name+' at '+b.camp.name:'The '+a.name+' and the '+b.name+' met for the first time')+'. '+(kin?'Their words were strange, and yet half of them could be understood.':'Neither understood a word the other said.'),'contact')}return first},
  /* ---------- twice a day: what everyone has seen ---------- */
  daily(slow){Turns.each(slow,'lookout',DAY*.2,t=>this.lookout(t));Turns.each(slow,'journeys',DAY*.4,t=>this.plan(t))},
  lookout(t){const T=Folk.tribes.values();{this.of(t);const n=t.members.size;this.see(t,t.camp.x,t.camp.y,13+Math.sqrt(n)*1.6+((t.era||1)-1)*2);
      for(const id of t.members){const p=Folk.byId.get(id);if(!p)continue;if(p.trip&&p.trip.ex&&typeof Exped!=='undefined'&&!Exped.off){Exped.see(p,t);continue}   /* what an expedition sees is known at home when it comes home (expedition.js) */if(p.ship&&typeof SeaQuest!=='undefined'&&!SeaQuest.off&&SeaQuest.see(p,t))continue;if(p.trip||p.trade||p.away||p.refuge||p.war||p.ship)this.see(t,p.x,p.y,p.trip&&p.trip.k==='explore'?9:5)}
      if(t.chart)for(const k in t.chart){if((t.chSeen||(t.chSeen={}))[k])continue;t.chSeen[k]=1;this.see(t,(k%64)*16+8,(k/64|0)*16+8,8)}
      for(const o of T)if(o!==t&&!this.met(t,o)&&this.knows(t,o.camp.x,o.camp.y)&&(Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<48||t.chart))this.meet(t,o)}},
  range(t){const K=t.knows;return 36+(K.wheel?8:0)+(K.riding?16:0)+(K.writing?8:0)+(K.astronomy?14:0)+(K.navigation?14:0)+(K.printing?20:0)+((t.era||1)-1)*8},
  plan(t){if(t.moving||t.members.size<12||W.time<(t.expN||0)||seasonAt()===3||War.of(t).length)return;if(Econ.days(t)<2){t.expN=W.time+DAY*2;return}
    const cur=t.curious==null?.5:t.curious,L=Folk.member(t,p=>Journey.free(p,t));if(L.length<4)return;t.expN=W.time+YEAR*(1.25-cur*.8)*(.6+Math.random()*.7);for(const p of L)Psyche.of(p);
    L.sort((a,b)=>b.trait.curiosity+b.trait.brave*.4+(b.aim==='wander'?.5:0)-a.trait.curiosity-a.trait.brave*.4-(a.aim==='wander'?.5:0));const lead=L[0],g=this.aim(t,t.camp.x,t.camp.y,this.range(t));if(!g)return;
    const T=Journey.start(lead,t,'explore',g[0],g[1],{legs:2+Math.floor(Math.random()*3)+(t.era>=3?1:0),n:0,found:[],prov:3,seen0:t.seen||0});const mates=Math.min(3,Math.floor(L.length/9)+((t.era||1)>=3?1:0));for(const p of L.slice(1,1+mates))Journey.start(p,t,'explore',lead.x,lead.y,{lead:lead.id,prov:2.4});T.mates=mates;
    t.exps=(t.exps||0)+1;Folk.note(lead,'Set out to see what lies beyond the known land');if(t.exps<=2||t.exps%4===0)Folk.event(t,lead.name+(mates?' and '+mates+' companion'+(mates>1?'s':''):'')+' set out from '+t.camp.name+' into land nobody has seen.','exploration')},
  /* the nearest worthwhile blank on the map */
  aim(t,x,y,R){const B=this.B,m=this.m(),M=this.of(t),N=W.N,rg=Eco.region(t.camp.x,t.camp.y);let best=null,bs=-1e9;for(let k=0;k<160;k++){const a=Math.random()*6.283,r=6+Math.random()*R,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(X<3||Y<3||X>N-3||Y>N-3||Math.hypot(X-t.camp.x,Y-t.camp.y)>R*1.25)continue;const c=(Y/B|0)*m+(X/B|0);if(M[c]||!Folk.ok(X,Y)||Eco.region(X,Y)!==rg)continue;
      let nb=0;for(let e_=0,d;e_<4&&(d=e_===0?-1:e_===1?1:e_===2?-m:m,true);e_++)if(M[c+d]===0)nb++;const s=nb*3-r*.25+W.H[(Y|0)*N+(X|0)]*8+Math.random()*4-(typeof WorldMemory!=='undefined'?WorldMemory.feared(t,X,Y)*2:0);if(s>bs){bs=s;best=[X,Y]}}return best},
  /* one leg walked: look round, note what is there, choose the next */
  leg(p,t,T){this.look(p,t,T);if(++T.n>=T.legs||T.prov<.4&&p.hunger>.4)return false;const g=this.aim(t,p.x,p.y,this.range(t)*.7);if(!g)return false;T.x=g[0];T.y=g[1];Folk.done(p);return true},
  look(p,t,T){this.see(t,p.x,p.y,11);const F=T.found;const add=(k,s)=>{if(!F.some(f=>f[1]===s))F.push([k,s])};
    for(const o of Geology.list)if(!o.found[t.id]&&o.left>0&&Math.hypot(o.x-p.x,o.y-p.y)<9){o.found[t.id]=W.time;if(t.knows[DEPOSITS[o.k].need]||o.k==='salt')add('vein',(o.rich>.6?'rich ':'')+DEPOSITS[o.k].name.toLowerCase()+' in the ground')}
    for(const o of Folk.tribes.values())if(o!==t&&!this.met(t,o)&&Math.hypot(o.camp.x-p.x,o.camp.y-p.y)<14){this.meet(t,o,p);add('people','a people called the '+o.name)}
    for(const v of W.vol)if(Math.hypot(v[0]-p.x,v[1]-p.y)<16)add('mountain',v[3]==='active'?'a mountain that burns':'a great broken mountain');for(const o of W.oases||[])if(Math.hypot(o.x-p.x,o.y-p.y)<10)add('spring','a spring with palms in the desert');
    if(p.id&&!(T.pros&&T.pros.s>1.2)){const s=Folk.siteScore(p.x,p.y,t);if(s>(T.pros?T.pros.s:.2)&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>18)T.pros={x:p.x,y:p.y,s}}},
  report(p,t,T){const n=(t.seen||0)-(T.seen0||0),F=T.found.map(f=>f[1]),d=Math.max(1,Math.round((W.time-T.t0)/DAY));if(T.pros)t.prospect={x:T.pros.x,y:T.pros.y,s:T.pros.s,at:W.time,by:p.name};if(n<=0&&!F.length)return;t.explored=(t.explored||0)+n;t.prog&&t.inq&&(t.prog[t.inq]=(t.prog[t.inq]||0)+Math.min(12,n*.4));
    Psyche.fame(p,.08+F.length*.1,'seeing far places');Folk.note(p,'Came home from '+d+' days in unknown land');
    if(F.length||n>30)Folk.event(t,p.name+' came home after '+d+' days'+(F.length?' and told of '+(F.length>1?F.slice(0,3).join(', ').replace(/, ([^,]*)$/,' and $1'):F[0]):' and drew the land in the ashes')+(T.pros&&T.pros.s>.8?'. There is good land out there to settle':'')+'.','exploration')},
  /* a daughter village goes where the explorers found good land (Folk.split) */
  site(t){const P=t.prospect;if(!P||W.time-P.at>YEAR*14)return null;t.prospect=null;if(Eco.region(P.x,P.y)!==Eco.region(t.camp.x,t.camp.y))return null;for(const o of Folk.tribes.values())if(Math.hypot(o.camp.x-P.x,o.camp.y-P.y)<(W.N<400?14:30))return null;const s=Folk.bestSite(P.x,P.y,0,8,t);return s&&s.s>-5?s:null},
};
DV.on('worldReset',()=>{Explore.reset();Journey.sent=0;Journey.lost=0});
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.map){t.map=P.map.slice();t.seen=P.seen||0;t.contact=Object.assign({},P.contact);Explore.meet(t,P,0);for(const o of Geology.list)if(o.found[P.id])o.found[t.id]=W.time}else Explore.of(t)});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Explore.acc+=sd;if(Explore.acc>=DAY/2){Explore.acc=0;Explore.daily(1)}});
DV.on('personDied',(p,cause)=>{if(p.trip){Journey.lost++;const t=Folk.tribes.get(p.tribe);if(t&&!p.trip.lead&&p.trip.k==='explore'&&!p.trip.ex)Folk.event(t,p.name+', who had gone to see the land beyond, never came home.','exploration')}});
/* peoples that have never met neither fight nor trade */
{const M=War.motive;War.motive=function(a,b){return Explore.met(a,b)?M.call(this,a,b):null}}

;
