/* ---- src/sim/urban.js ---- */
'use strict';
/* ===== Phase 3.10: the life of a settlement =====
   settlement.js builds houses; this is what happens to a village once it stands, year after year.
   Households   every lived-in house has a household: its head (the eldest grown person under the roof), its clan and its
                standing. Craft, trade, land and a seat in the council make a household richer; many mouths and hunger
                make it poorer. The house and its standing pass to an heir who lives there. A rich household is the first
                to rebuild its house when a new age brings better ones; a wide gap between rich and poor makes the common
                people restless.
   Upkeep       roofs rot and walls crack: tents and thatch in a few years, timber slower, stone slowest; storms and wet
                ground hurry it, an empty house goes twice as fast. The people mend what they live in (it costs wood and
                working hours). What nobody mends falls in. A house that has stood empty for two years while beds are
                plenty is pulled down and its timber used again.
   Filth        a crowded village fouls itself: people, pens and offal, more so without a place to throw refuse or a
                clean well. Filth breeds fever and plague (plague.js). A village that has been through it learns to carry
                its refuse out to a midden; paved streets drain, a second well keeps the water clean, rain washes.
   Yards        the garden behind each village house feeds its household a little in the growing season.
   Growth       a village splits when the land no longer feeds it, not at a fixed number: a well-fed one goes on growing
                into a large village and a town. Its fields, wells and farmsteads grow with it; households of farmers move
                out to a farmstead beside the far fields.
   The pull     young people without land or a partner leave small places for a well-fed town with a market, a temple and
                walls. Towns grow by newcomers as much as by births, and hamlets round them empty: a landscape of a few
                large places and many small ones comes about by itself.
   Rank         camp, hamlet, village, large village, market town, town, city: what a place is, by its people and what
                stands in it. */
Object.assign(SHELTER,{
  midden:{name:'Midden',cat:'infra',cap:0,cost:{wood:2},work:10,foot:1.7,fn:'A fenced heap at the edge of the village where refuse, ash and dung are thrown: the village stays cleaner, the fields get dung.'},
  second_well:{name:'Roofed well',cat:'infra',cap:0,cost:{stone:5,wood:3},work:30,foot:1.25,fn:'A second well, roofed and walled, so a large village need not drink from one hole: less sickness.'},
  farmstead:{name:'Farmstead',cat:'shelter',cap:7,warm:.9,cost:{wood:7,thatch:3},work:46,foot:2.3,fn:'A house and byre out by the far fields: a household of farmers lives here, close to its work.'},
});
SHELTER.second_well.water=1;
SKIN_DEFAULT.midden='fe_compost';SKIN_DEFAULT.second_well='well2';for(const k of['fe_compost','well2','farmstead','timber_barn','sod_cabin'])if(!SKIN_ART.includes(k))SKIN_ART.push(k);
Object.assign(BUILD_PRI,{midden:61,second_well:60,farmstead:63});
const URBAN_RANKS=[['camp','Camp'],['hamlet','Hamlet'],['village','Village'],['large','Large village'],['market','Market town'],['town','Town'],['city','City']];
const Urban={
  acc:0,dacc:0,
  reset(){this.acc=0;this.dacc=0},
  of(t){return t.urb||(t.urb={filth:0,rank:0,gini:0,came:0,left:0,pulled:0,fallen:0,midden:0})},
  /* ---------- rank ---------- */
  rankOf(t){const n=t.members.size,k=t.camp.kind;if(k!=='permanent'&&k!=='village')return 0;if(n<14||k==='permanent')return 1;const S=Settle.of(t),st=S.filter(b=>b.done&&b.kind==='market_stall').length,tw=typeof Town!=='undefined'&&Town.is(t);
    if(tw&&n>=70)return 6;if(tw&&n>=36)return 5;if(st>=2)return 4;return n>=32?3:2},
  label(t){return URBAN_RANKS[this.of(t).rank][1]},
  /* ---------- upkeep: what a year does to a building of this kind ---------- */
  rate(b){const d=Settle.def(b);if(d.natural||b.wonder||b.kind==='field'||b.kind==='bridge'||b.kind==='midden'||b.kind==='cave_mine'||b.kind==='gold_mine')return 0;   /* the timbers of a mine: mining.js */
    if(d.portable)return .17;if(typeof Disaster!=='undefined'&&Disaster.stone(b))return .025;if(d.cat==='culture')return .03;return d.cost&&d.cost.thatch||b.turf?.085:.055},
  wear(t,B,y){const wx=Env.weatherAt(Eco.idx(t.camp)),storm=wx.shelter?2.2:1,wet=Settle.wetNear(t.camp)>=6?1.25:1;
    for(const b of B){if(!b.done||b.abandoned||b.gone||b.blaze>0)continue;const r=this.rate(b);if(!r)continue;const home=Settle.def(b).cat==='shelter',empty=home&&!(b.res&&b.res.length);
      b.wear=(b.wear||0)+r*y*storm*wet*(empty?2.1:1);
      if(empty){b.vac=(b.vac||0)+y}else b.vac=0;
      if(b.wear<.12)continue;b.dmg=(b.dmg||0)+b.wear;b.wear=0;if(typeof Disaster!=='undefined')Disaster.ver++;
      if(b.dmg>=.96){b.dmg=.96;this.fall(t,b)}}},
  fall(t,b){for(const p of Folk.member(t))if(p.home===b.id){p.home=0;if(p.inside===b.id)p.inside=0}
    const n=SHELTER[b.kind].name.toLowerCase();this.of(t).fallen++;b.abandoned=W.time;b.was=t.name;b.tribe=0;b.ruinBy='age';Folk.event(t,'The old '+n+' at '+t.camp.name+' fell in: nobody had mended it.','building')},
  /* an empty house while beds are plenty: pulled down, its timber used again */
  clear(t,B){const beds=Settle.cap(t),need=Folk.member(t,p=>p.age>=3).length;if(beds<need+7)return;
    const b=B.find(b=>b.done&&b.vac>2&&!SHELTER[b.kind].natural&&b.kind!=='chief_lodge'&&b.kind!=='priest_house'&&SHELTER[b.kind].cat==='shelter');if(!b)return;const c=Settle.def(b).cost||{};for(const k in c)t.res[k]=(t.res[k]||0)+c[k]*.45*(1-(b.dmg||0));
    Settle.remove(b);Folk.event(t,'An empty '+SHELTER[b.kind].name.toLowerCase()+' at '+t.camp.name+' was pulled down and its timber used again.','building')},
  /* ---------- a roof of one's own ----------
     The village as a whole puts up one building at a time; a family without a house does not wait for that: it builds
     its own, with its own hands, beside the common work (up to two such houses at once in a large village). */
  homes(t,B,ppl){const U=this.of(t),L=U.own=(U.own||[]).filter(id=>{const b=Settle.byId.get(id);return b&&!b.done&&!b.gone&&b.tribe===t.id});if(t.moving||!/^(permanent|village)$/.test(t.camp.kind))return;
    for(const id of L){const b=Settle.byId.get(id);Settle.turf(b,t);if(W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>DAY*8){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];Settle.remove(b);(t.noSite||(t.noSite={}))[b.kind]=W.time}}
    const adults=ppl.filter(p=>p.age>=3).length,cap=Settle.cap(t),main=Settle.byId.get(t.project),coming=[main].concat(L.map(id=>Settle.byId.get(id))).filter(b=>b&&!b.gone&&!b.done).reduce((a,b)=>a+(Settle.def(b).cap||0),0);
    if(adults-cap-coming<2||L.length>=(ppl.length>=26?2:1)||Econ.days(t)<.8)return;const fake=B.concat(coming?[{kind:'wattle_roundhut',done:1,fake:1,x:t.camp.x,y:t.camp.y,tribe:t.id,got:{}}]:[]),w=Settle.need(t,ppl,fake,cap,adults);if(!w||SHELTER[w.kind].cat!=='shelter'||SHELTER[w.kind].portable)return;
    const keep=t.project,b=Settle.start(t,w.kind,'a family without a roof would not wait any longer',{});t.project=keep;if(b){b.own=1;L.push(b.id)}},
  job(p,t){const L=t.urb&&t.urb.own;if(!L||!L.length||p.home&&!(p.id%3===0)||p.age<14||p.hp<.45||p.preg>.6||p.role==='shaman')return false;const b=Settle.byId.get(L[p.id%L.length]);return!!(b&&!b.done&&Settle.job(p,t,b))},
  /* ---------- households ---------- */
  TRADE:{smith:.09,scribe:.06,potter:.055,miner:.045,toolmaker:.045,woodcutter:.03,farmer:.03,herder:.035,chief:.12,shaman:.05,hunter:.02,fisher:.02,gatherer:.008,builder:.015},
  households(t,B,ppl){const days=Econ.days(t,ppl.length),town=this.of(t).rank>=4,L=[];
    for(const b of B){if(!b.done||SHELTER[b.kind].cat!=='shelter')continue;const R=(b.res||[]).map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.tribe===t.id),G=R.filter(p=>p.age>=16);if(!G.length){if(b.hh&&!R.length)b.hh=null;continue}
      let h=b.hh;const old=h&&Folk.byId.get(h.head);
      if(!h||!old||old.dead||old.tribe!==t.id||!R.includes(old)){const past=h&&(old||Folk.past.get(h.head)),kin=h&&G.filter(p=>p.mother===h.head||p.father===h.head||p.id===h.mate).sort((a,c)=>(c.id===h.mate)-(a.id===h.mate)||c.age-a.age)[0];
        const nh=kin||G.slice().sort((a,c)=>c.age-a.age)[0];
        if(h&&kin){Folk.note(kin,'Became head of the household of '+(past?past.name:'the late head'));h.head=kin.id;h.mate=kin.partner||0;h.heirs=(h.heirs||0)+1}
        else{const o=h;h=b.hh={head:nh.id,mate:nh.partner||0,w:h&&h.clan===nh.clan?h.w*.6:.8+Math.random()*.6,clan:nh.clan,since:W.time,heirs:0,id:0,land:0,cl:'',poor:0};if(typeof Society!=='undefined')Society.moved(t,h,nh,o)}}
      else h.mate=old.partner||h.mate||0;
      let v=-.012*R.length-(days<1?.05:0);for(const p of G)v+=(this.TRADE[p.role]||.01)*(town?1.5:1)*(.6+Math.max(p.skill.craft||0,p.skill.farm||0,p.skill.hunt||0)*.8);
      const sg=typeof Society!=='undefined'?Society.gain(t,h,G,R):null;   /* what they really earned (society.js) */
      h.w=Math.max(0,Math.min(10,sg==null?h.w+v*(1-h.w/12):h.w+sg));h.n=R.length;L.push(h)}
    t.worn=B.filter(b=>b.done&&b.dmg>.04).length;
    /* how unequal the village is (0 all alike, towards 1 one house owns all) */
    const X=L.map(h=>h.w).sort((a,b)=>a-b),s=X.reduce((a,b)=>a+b,0);let g=0;X.forEach((x,i)=>g+=(2*(i+1)-X.length-1)*x);const U=this.of(t);U.gini=X.length>2&&s>0?g/(X.length*s):0;U.hh=L.length;
    if(U.gini>.38&&typeof Statecraft!=='undefined'&&Math.random()<.12)Statecraft.mem(t,'commons',-1.5)},
  std(h){return h.w<1?'poor':h.w<2.6?'getting by':h.w<5?'well-off':'rich'},
  /* ---------- filth ---------- */
  filthy(t,B,ppl){const U=this.of(t),n=ppl.length;if(t.camp.kind!=='permanent'&&t.camp.kind!=='village'){U.filth*=.8;return}
    const has=k=>B.some(b=>b.done&&b.kind===k),crowd=n/Math.max(6,Settle.cap(t)),pens=B.filter(b=>b.done&&SHELTER[b.kind].cat==='pen'&&Math.hypot(b.x-t.camp.x,b.y-t.camp.y)<7).length;
    let f=n/58+Math.min(.22,Math.max(0,crowd-1)*.2)+pens*.06;if(has('midden'))f*=.58;if(has('second_well'))f*=.82;else if(has('well'))f*=.92;if(Tech.has(t,'masonry')&&(t.era||1)>=3)f*=.85;
    const wx=Env.wxAt(Eco.idx(t.camp));if(wx==='rain'||wx==='storm')U.filth-=.02;U.filth+=(Math.min(1,f)-U.filth)*.06;U.filth=cl(U.filth);
    if(U.midden&&!U.midT&&has('midden')){U.midT=1}},
  /* how much the filth adds to fevers and plagues (people.js, plague.js) */
  sick(t){return t&&t.urb?.8+t.urb.filth*.9:1},
  /* ---------- what a growing village asks for (Settle.need) ---------- */
  need(t,ppl,mine){if(t.camp.kind!=='village')return null;const U=this.of(t),n=ppl.length,has=k=>mine.some(b=>b.kind===k),no=k=>t.noSite&&t.noSite[k]&&W.time-t.noSite[k]<YEAR;
    if(!has('midden')&&!no('midden')&&n>=14&&(U.filth>.3||t.plagueMem&&U.filth>.2))return{kind:'midden',why:t.plagueMem?'since the sickness the elders want the refuse carried out of the village':'the refuse lies between the houses'};
    if(n>=34&&!has('second_well')&&!no('second_well')&&(mine.some(b=>b.kind==='well')||Env.Wd[Eco.idx(t.camp)]<=2.5))return{kind:'second_well',why:'one well is not enough for so many people'};
    const F=mine.filter(b=>b.kind==='field'&&!b.fake),far=F.filter(f=>Math.hypot(f.x-t.camp.x,f.y-t.camp.y)>6.5);
    if(n>=18&&far.length>=3&&!no('farmstead')&&mine.filter(b=>b.kind==='farmstead').length<Math.floor(far.length/4)+(far.length>=3?1:0)){const x=far.reduce((a,f)=>a+f.x,0)/far.length,y=far.reduce((a,f)=>a+f.y,0)/far.length,d=Math.hypot(x-t.camp.x,y-t.camp.y)||1;
      const e=Math.max(...far.map(f=>((f.x-x)*(x-t.camp.x)+(f.y-y)*(y-t.camp.y))/d))+2.6;return{kind:'farmstead',why:'the far fields are a long walk from the village',at:[x+(x-t.camp.x)/d*e,y+(y-t.camp.y)/d*e]}}
    return null},
  /* the garden plots behind the houses, in the growing season */
  yards(t,B){if(t.camp.kind!=='village'||!t.knows||!t.knows.farming)return;const s=seasonAt();if(s===3)return;const n=B.filter(b=>b.done&&SHELTER[b.kind].cat==='shelter'&&b.res&&b.res.length&&!SHELTER[b.kind].natural).length,k=n*(s===1||s===2?.3:.14)*.25;t.store+=k;t.inflow=(t.inflow||0)+k;t.stats.garden=(t.stats.garden||0)+k},
  /* how many people a place holds before a band leaves (people.js tribeTick) */
  limit(t,ppl){const vil=t.camp.kind==='village',base=t.era>=4?70:t.era>=3?52:vil?40:30,days=Econ.days(t,ppl.length);return Math.round(base*(vil&&days>2.4?1.7:vil&&days>1.6?1.3:1))},
  /* ---------- the pull of the town ---------- */
  pull(t){const S=Settle.of(t),n=t.members.size,days=Econ.days(t);if(days<1.8||t.camp.kind!=='village'||typeof Plague!=='undefined'&&(Plague.closed(t)||Plague.in(t)))return 0;
    return Math.min(3,days*.35)+S.filter(b=>b.done&&b.kind==='market_stall').length*.5+(S.some(b=>b.done&&SHELTER[b.kind].cat==='temple')?.8:0)+(t.fort&&t.fort.done?.6:0)+Math.min(1.5,n/30)-(this.of(t).filth*1.2)-(War.of(t).length?1.5:0)},
  youth(){const T=[...Folk.tribes.values()];if(T.length<2)return;const P=new Map(T.map(t=>[t,this.pull(t)]));
    for(const a of T){if(a.moving||a.members.size<9||Math.random()>.3)continue;const pa=P.get(a),days=Econ.days(a);let best=null,bs=1.4;
      for(const b of T){if(b===a)continue;const d=Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y);if(d>48||typeof Polity!=='undefined'&&Polity.feud(a,b)||War.enemy(a,b))continue;const s=P.get(b)-pa-d*.025+(days<1?.6:0)+(this.of(b).rank-this.of(a).rank)*.25;if(P.get(b)>0&&s>bs&&Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y)){bs=s;best=b}}
      if(!best)continue;const lead=Folk.member(a,p=>p.age>=16&&p.age<32&&!p.partner&&!p.preg&&p.hp>.6&&!p.war&&!p.trade&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&p.id!==a.chief&&p.id!==a.shaman).sort((x,y)=>(y.trait.lead||0)+Math.random()*.5-(x.trait.lead||0)-Math.random()*.5)[0];if(!lead)continue;
      const g=Migrate.gid++;lead.refuge={from:a.id,to:best.id,t0:W.time,g,lead:lead.id,work:1};Folk.done(lead);lead.think=0;this.of(a).left++;this.of(best).pulled++;
      Folk.note(lead,'Left '+a.camp.name+' to seek a living at '+best.camp.name);if(this.of(a).left<=3||Math.random()<.25)Folk.event(a,lead.name+' left '+a.camp.name+' to seek a living at '+best.camp.name+', the '+this.label(best).toLowerCase()+' of the '+best.name+'.','life')}},
  /* grown trees within a morning's walk */
  woods(t){const V=W.veg,N=W.N,c=t.camp;if(!V||!V.cell)return 99;let n=0;for(let y=Math.max(0,(c.y-18)|0);y<=Math.min(N-1,(c.y+18)|0);y++)for(let x=Math.max(0,(c.x-18)|0);x<=Math.min(N-1,(c.x+18)|0);x++){const a=V.cell[y*N+x];if(a)for(const q of a)if(!q.dead&&q.s>=.72&&!DV.trees[q.d].prop)n++}return n},
  /* ---------- the clock ---------- */
  quarter(){for(const t of Folk.tribes.values())this.quarter1(t)},
  quarter1(t){{const ppl=Folk.member(t),B=Settle.of(t);this.wear(t,B,.25*DAY/YEAR);if(ppl.length){this.households(t,B,ppl);this.filthy(t,B,ppl);this.yards(t,B);this.homes(t,B,ppl)}this.clear(t,B);
      t.trees=this.woods(t);const U=this.of(t),r=this.rankOf(t);if(r!==U.rank){if(r>U.rank&&r>=2&&r>(U.top||0)){U.top=r;const N=URBAN_RANKS[r][1].toLowerCase();if(r!==5)Folk.event(t,t.camp.name+' had grown into a '+N+': '+ppl.length+' people in '+B.filter(b=>b.done&&SHELTER[b.kind].cat==='shelter').length+' houses.','settlement')}U.rank=r}}},
  tick(dt){this.acc+=dt;if(this.acc>=DAY/4){this.acc=0;Turns.go('urban',[...Folk.tribes.values()],DAY/6,t=>this.quarter1(t))}this.dacc+=dt;if(this.dacc>=DAY*2){this.dacc=0;this.youth()}},
  /* for the panel */
  panel(t){const U=this.of(t),bar=(v,c)=>'<span class="prog"><i style="width:'+Math.round(cl(v)*100)+'%'+(c?';background:'+c:'')+'"></i></span>',H=Settle.of(t).filter(b=>b.done&&b.hh);let h='<span>Rank</span><b>'+this.label(t)+'</b>';
    if(H.length){const c={};for(const b of H)c[this.std(b.hh)]=(c[this.std(b.hh)]||0)+1;const top=H.slice().sort((a,b)=>b.hh.w-a.hh.w)[0],hd=Folk.byId.get(top.hh.head);
      h+='<span>Households</span><b>'+H.length+': '+['rich','well-off','getting by','poor'].filter(k=>c[k]).map(k=>c[k]+' '+k).join(', ')+(hd?' &middot; the first house is that of <a data-p="'+hd.id+'">'+hd.name+'</a>':'')+(U.gini>.38?' <span class="dim">(a wide gap: the poor grumble)</span>':'')+'</b>'}
    const worn=Settle.of(t).filter(b=>b.done&&b.dmg>.1).length;h+='<span>Upkeep</span><b>'+(worn?worn+' building'+(worn>1?'s':'')+' in need of mending':'all buildings in good repair')+(U.fallen?' &middot; '+U.fallen+' fell in over the years':'')+'</b>';
    if(U.rank>=1)h+='<span>Filth</span><b>'+bar(U.filth,U.filth>.55?'#b0663a':'#8a8f4a')+' '+(U.filth>.6?'foul: fevers spread':U.filth>.35?'dirty':'clean enough')+'</b>';
    if(U.pulled||U.left)h+='<span>Newcomers</span><b>'+U.pulled+' came to seek a living here, '+U.left+' left for larger places</b>';return h},
  house(b){const H=b.hh;if(!H)return'';const p=Folk.byId.get(H.head);return'<span>Household</span><b>'+(p?'<a data-p="'+p.id+'">'+p.name+'</a> '+p.clan:'none')+', '+this.std(H)+(H.heirs?' &middot; in the family for '+(H.heirs+1)+' generations':'')+'</b>'+(b.dmg>.1?'<span>State</span><b>'+(b.dmg>.5?'falling apart':'worn, wants mending')+'</b>':'')},
};
DV.on('worldBuilt',()=>Urban.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes)Urban.tick(sd)});
/* a newcomer who came for work, not from hunger (roads.js Migrate) */
{const A0=Migrate.arrive;Migrate.arrive=function(p,t,o){const R=p.refuge;if(!R||!R.work)return A0.apply(this,arguments);p.refuge=null;const ok=Econ.days(o)>1&&!(typeof Plague!=='undefined'&&Plague.closed(o));
  if(!ok){Folk.note(p,'Found no work at '+o.camp.name+' and turned back');Folk.done(p);return}
  Folk.join(p,o);p.home=0;Folk.done(p);Folk.note(p,'Settled at '+o.camp.name);const U=Urban.of(o);U.came++;if(U.came<=2)Folk.event(o,p.name+' of the '+t.name+' came to '+o.camp.name+' to seek a living, and stayed.','life');this.rel(t,o,1)}}

;
