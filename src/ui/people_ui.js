/* ---- src/ui/people_ui.js ---- */
'use strict';
/* ===== Civilizations tab (Phase 3.1): tribes list, person inspector with follow mode, tribe panel with language,
   leadership, economy, culture and the history timeline built from simulation events ===== */
const civTab=DV.tabs.find(t=>t.id==='Civilizations');delete civTab.sealed;
DV.addTool('Civilizations',{id:'hand',label:'Inspect',hint:'Tap a person to inspect them.',inspect:true});
DV.addTool('Civilizations',{id:'humans',label:'Place humans',hint:'Tap land to place the chosen number of people. They start as wanderers with no tribe: they forage, look for each other, pair up, and three or more who stay together found a tribe of their own.',click(c){
  const n=Folk.placeHumans(c[0]+.5,c[1]+.5,PeopleUI.count);if(!n.length)$('#inf').textContent='People cannot be placed there: pick dry land.';else{$('#inf').textContent=n.length+' '+(n.length>1?'people':'person')+' placed. They speak '+Folk.bands.get(n[0].band).lang.name+'.'}}});
DV.addTool('Civilizations',{id:'smite',label:'Remove people',hint:'Tap to remove people under the brush.',click(c,r){Folk.removeAt(c,r)}});
civTab.render=pn=>{
  const cnt=el('div','row');cnt.append(el('span','lb','People per tap'));for(const n of[1,2,3,5,10,20]){const b=el('button','chip'+(PeopleUI.count===n?' on':''),String(n));b.onclick=()=>{PeopleUI.count=n;panel()};cnt.append(b)}
  const wn=Folk.list?Folk.list.filter(p=>!p.tribe).length:0;
  const list=el('div','tribes');
  if(!Folk.tribes||!Folk.tribes.size)list.append(el('div','dim',wn?wn+' wanderers live in this world. No tribe has formed yet.':'No people live in this world yet. Choose Place humans and tap the land.'));
  else{if(wn)list.append(el('div','dim',wn+' wanderers have no tribe yet.'));for(const t of Folk.tribes.values()){const b=el('button','tribe');const ch=Folk.byId.get(t.chief);
    b.innerHTML='<i style="background:'+t.color+'"></i><b>'+t.name+'</b><span>'+t.members.size+' people, '+Settle.kindLabel(t).toLowerCase()+', '+Antiquity.label(t).replace(' age','').toLowerCase()+', '+(ch?'chief '+ch.name:'no chief')+'</span>';b.onclick=()=>{PeopleUI.tribe(t.id);cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K;cam.tz=Math.max(cam.tz,24/W.K)};list.append(b)}}
  const row=el('div','row');const hb=el('button','chip','Chronicle');hb.onclick=()=>PeopleUI.chronicle();const wh=el('button','chip','History of the world');wh.onclick=()=>HistoryUI.toggle();row.append(hb,wh);
  pn.append(cnt,list,row);
};

const PeopleUI={
  t:0,count:5,
  init(){for(const id of['hum','trb']){const d=el('div','g panel');d.id=id;d.hidden=true;document.body.append(d)}},
  open(p){LifeUI.close();Sea.sel=0;Sea.fol=0;Folk.sel=p.id;Settle.sel=0;this.render(true)},
  building(b){LifeUI.close();this.stopFollow();Sea.sel=0;Folk.sel=0;Settle.sel=b.id;$('#hum').dataset.key='';this.renderB()},
  close(){Folk.sel=0;Settle.sel=0;Sea.sel=0;Sea.fol=0;this.stopFollow();if($('#hum'))$('#hum').hidden=true},
  follow(p){if(!this.prev)this.prev={x:cam.tx,y:cam.ty,z:cam.tz};Folk.follow=p.id;cam.tz=Math.max(cam.tz,34/W.K);this.render(true)},
  stopFollow(){if(Folk.follow&&this.prev){cam.tx=this.prev.x;cam.ty=this.prev.y;cam.tz=this.prev.z}Folk.follow=0;this.prev=null},
  bar(v,col){return LifeUI.bar(v,col)},
  who(id){const p=Folk.byId.get(id);if(p)return'<a data-p="'+id+'">'+p.name+'</a>';const d=Folk.past.get(id);return d?d.name+' <span>(died)</span>':'<span>unknown</span>'},
  age(a){return a<1?Math.round(a*12)+' months':Math.floor(a)+' years'},
  render(force){
    const box=$('#hum');if(!box)return;const p=Folk.byId.get(Folk.sel),d=Folk.past.get(Folk.sel);
    if(!p&&!d){box.hidden=true;return}box.hidden=false;
    if(!p){box.dataset.key='';box.innerHTML='<b>'+d.name+' '+d.clan+'</b><div class="sub">'+(d.sex==='F'?'Woman':'Man')+' of the '+d.tribe+'</div><p>Died of '+d.cause+' at '+this.age(d.age)+' ('+d.when+').</p><div class="life">'+d.life.slice(-8).map(x=>'<div>'+x+'</div>').join('')+'</div><div class="row"><button class="chip" data-k="close">Close</button></div>';this.wire(box);this.stopFollow();return}
    const t=Folk.tribes.get(p.tribe),i=Folk.idx(p),kids=p.kids.filter(id=>Folk.byId.has(id));
    const stage=p.age<3?'infant':p.age<14?'child':p.age>=55?'elder':'adult',sex=p.sex==='F'?(p.age<14?'girl':'woman'):(p.age<14?'boy':'man');
    const title=t&&p.id===t.chief?' &middot; <span style="color:var(--gold)">'+Lang.title(t.lang,'chief')+' (chief)</span>':t&&p.id===t.shaman?' &middot; <span style="color:var(--gold)">'+Lang.title(t.lang,'shaman')+' (shaman)</span>':'';
    const band=Folk.bands.get(p.band);
    const body='<b>'+p.name+' '+p.clan+'</b>'+title+'<div class="sub">'+this.age(p.age)+' old '+sex+(t?' of the <a data-t="'+p.tribe+'">'+t.name+'</a>':', a wanderer with no tribe'+(band?', speaks '+band.lang.name:''))+' &middot; '+(ROLE_NAME[p.role]||p.role)+'</div>'+
      '<div class="kv"><span>Doing</span><b>'+(p.state==='return'&&GOODS[p.carryKind]?'Carrying '+GOODS[p.carryKind]+' home':(FOLK_STATE[p.state]||p.state)+(p.carry>0?', carrying '+(GOODS[p.carryKind]||p.carry.toFixed(1)+' meals of '+(p.carryKind||'food')):''))+'</b>'+
      '<span>Health</span>'+this.bar(p.hp,'#7fc46b')+'<span>Fed</span>'+this.bar(1-p.hunger,'#e0a04a')+'<span>Watered</span>'+this.bar(1-p.thirst,'#5aa8e0')+
      '<span>Energy</span>'+this.bar(p.energy,'#c9b4ff')+'<span>Warmth</span>'+this.bar(p.warmth,'#ff8a5a')+
      ((p.bleed||0)>.02?'<span>Wounds</span><b style="color:#ff6a5a">bleeding</b>':'')+(p.sick?'<span>Status</span><b style="color:#e0c45a">fever</b>':'')+(p.preg>0?'<span>Expecting</span><b>'+Math.max(1,Math.round((1-p.preg)*.75*8))+' days to go</b>':'')+
      '<span>Family</span><b>mother '+(p.mother?this.who(p.mother):'<span>unknown</span>')+', father '+(p.father?this.who(p.father):'<span>unknown</span>')+'</b>'+
      '<span>Partner</span><b>'+(p.partner?this.who(p.partner):'none')+'</b><span>Children</span><b>'+(p.kids.length?p.kids.map(id=>this.who(id)).join(', '):'none')+'</b>'+
      (p.ship&&Sea.get(p.ship)?'<span>Ship</span><b><a data-s="'+p.ship+'">'+Sea.get(p.ship).name+'</a>'+(p.aboard?' (aboard)':'')+'</b>':'')+
      '<span>Home</span><b>'+(p.home&&Settle.byId.get(p.home)?'<a data-b="'+p.home+'">'+SHELTER[Settle.byId.get(p.home).kind].name+'</a>'+(p.inside>0?' (inside)':''):p.trap?'trapped in the mine':p.inside>0?'inside the '+SHELTER[Settle.byId.get(p.inside)?.kind]?.name.toLowerCase():'sleeps by the fire')+'</b>'+
      '<span>Skills</span><b>hunting '+Math.round(p.skill.hunt*100)+', gathering '+Math.round(p.skill.gather*100)+', fishing '+Math.round(p.skill.fish*100)+(p.skill.build?', building '+Math.round(p.skill.build*100):'')+(p.kills?', '+p.kills+' kills':'')+'</b>'+
      MilUI.person(p)+'<span>Nature</span><b>'+(Psyche.words(p).join(', ')||this.nature(p))+'</b><span>Feels</span><b>'+Psyche.mood(p)+'</b><span>Why</span><b>'+Psyche.why(p)+'</b>'+this.close_(p)+(Math.abs(p.fame||0)>.2?'<span>Name</span><b>'+(p.fame<0?'in bad repute':p.fame>=2?'known far and wide':p.fame>=1?'known in many lands':'respected at home')+'</b>':'')+(p.chosen?'<span>Fate</span><b style="color:var(--gold)">chosen by you</b>':'')+(p.cul&&Ethnos.get(p.cul)?'<span>Culture</span><b>'+Ethnos.get(p.cul).name+'</b>':'')+'<span>Place</span><b>'+HAB[Env.hk[i]]+', '+Math.round(Env.temp(i)*30-5)+'°</b></div>'+
      '<div class="life">'+p.life.slice(-7).reverse().map(x=>'<div>'+x+'</div>').join('')+'</div>';
    const key=p.id+':'+(Folk.follow===p.id);
    if(box.dataset.key!==key){box.dataset.key=key;box.innerHTML='<div class="body"></div><div class="row">'+(Folk.follow===p.id?'<button class="chip on" data-k="unfollow">Back to world view</button>':'<button class="gold" data-k="follow">Follow</button>')+'<button class="chip" data-k="bio">Life story</button><button class="chip" data-k="close">Close</button></div>';box.querySelector('[data-k=bio]').onclick=()=>{Almanac.bk={k:'people',id:Folk.sel||p.id};Almanac.open('book')}}
    box.querySelector('.body').innerHTML=body;this.wire(box);
  },
  /* whom they love and whom they cannot stand */
  close_(p){const B=Object.entries(p.bonds||{}).map(([id,v])=>[Folk.byId.get(+id),v]).filter(x=>x[0]&&!x[0].dead&&x[0].id!==p.partner).sort((a,b)=>b[1]-a[1]),f=B.filter(x=>x[1]>.3).slice(0,3),e=B.filter(x=>x[1]<-.15).slice(-2);return(f.length?'<span>Friends</span><b>'+f.map(x=>this.who(x[0].id)).join(', ')+'</b>':'')+(e.length?'<span>At odds with</span><b>'+e.map(x=>this.who(x[0].id)).join(', ')+'</b>':'')},
  nature(p){const T=p.trait,o=[];if(T.lead>.68)o.push('a born leader');if(T.brave>.7)o.push('brave');else if(T.brave<.3)o.push('cautious');if(T.spirit>.7)o.push('deeply spiritual');if(T.kind>.7)o.push('kind');else if(T.kind<.3)o.push('harsh');return o.join(', ')||'steady'},
  wire(box){
    box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,p=Folk.byId.get(Folk.sel);if(k==='follow'&&p)this.follow(p);if(k==='unfollow'){this.stopFollow();this.render()}if(k==='close')this.close();if(k==='tclose')$('#trb').hidden=true});
    box.querySelectorAll('a[data-p]').forEach(l=>l.onclick=()=>{const p=Folk.byId.get(+l.dataset.p);if(p){Folk.sel=p.id;if(Folk.follow)Folk.follow=p.id;LifeUI.close();this.render()}});
    box.querySelectorAll('a[data-s]').forEach(l=>l.onclick=()=>{const s=Sea.get(+l.dataset.s);if(s){this.ship(s);cam.tx=s.x*W.K;cam.ty=s.y*W.K;cam.tz=Math.max(cam.tz,30/W.K)}});
    box.querySelectorAll('a[data-st]').forEach(l=>l.onclick=()=>{const s=Strategic.get(+l.dataset.st);if(s){cam.tx=s.x*W.K;cam.ty=s.y*W.K;cam.tz=24/W.K;$('#inf').innerHTML='<b>'+Strategic.title(s)+'</b>'+Strategic.info([s.x-.5,s.y-.5])}});
    box.querySelectorAll('a[data-t]').forEach(l=>l.onclick=()=>this.tribe(+l.dataset.t));
    box.querySelectorAll('a[data-b]').forEach(l=>l.onclick=()=>{const b=Settle.byId.get(+l.dataset.b);if(b){this.building(b);cam.tx=b.x*W.K;cam.ty=b.y*W.K;cam.tz=Math.max(cam.tz,30/W.K)}});
  },
  /* a building or a cave */
  renderB(){
    const box=$('#hum'),b=Settle.byId.get(Settle.sel);if(!box)return;if(!b){box.hidden=true;Settle.sel=0;return}box.hidden=false;
    const d=Settle.def(b),t=Folk.tribes.get(b.tribe),i=Eco.idx(b),yr=x=>'year '+Folk.year(x);
    const miss=!b.done&&Settle.missing(b),mats=d.cost?Object.entries(d.cost).map(([k,v])=>v+' '+MAT_NAME[k]).join(', '):'';
    const workers=t?Folk.member(t,p=>(p.state==='build'&&p.tgt===b.id)||t.project===b.id&&(p.state==='chop'||p.state==='reeds')):[];
    const status=b.natural?(t?'home of the '+t.name:'unclaimed'):!b.done?'under construction <span class="prog"><i style="width:'+Math.round((b.prog||0)*100)+'%"></i></span> '+Math.round((b.prog||0)*100)+'%':b.abandoned?'abandoned in '+yr(b.abandoned)+(b.was?' by the '+b.was:'')+', falling apart':'standing since '+yr(b.built||b.since);
    const body='<b>'+d.name+'</b>'+(t?' of the <a data-t="'+t.id+'">'+t.name+'</a>':'')+'<div class="sub">'+d.fn+'</div>'+
      '<div class="kv"><span>Status</span><b>'+status+'</b>'+
      (miss?'<span>Waiting for</span><b>'+Object.entries(miss).map(([k,v])=>v.toFixed(1)+' '+MAT_NAME[k]).join(', ')+'</b>':'')+
      (!b.done&&workers.length?'<span>Builders</span><b>'+workers.map(p=>this.who(p.id)+' ('+(FOLK_STATE[p.state]||p.state).toLowerCase()+')').join(', ')+'</b>':'')+
      (d.cat==='shelter'?'<span>Sleeps</span><b>'+(b.done&&b.res&&b.res.length?b.res.map(id=>this.who(id)).join(', ')+' ('+b.res.filter(id=>(Folk.byId.get(id)?.age||9)>=3).length+' of '+d.cap+' places)':'up to '+d.cap+' people')+'</b>':'')+
      (b.done&&typeof Urban!=='undefined'?Urban.house(b):'')+Mining.house(b)+Sea.house(b)+
      (b.kind==='smokehouse'&&b.done?'<span>Effect</span><b>stored food spoils at less than half the rate</b>':'')+
      (b.kind==='field'?'<span>Crop</span><b>'+({fallow:'fallow, waiting for spring sowing',growing:'grain growing <span class="prog"><i style="width:'+Math.round((b.grow||0)*100)+'%"></i></span> '+Math.round((b.grow||0)*100)+'%',ripe:'ripe: must be harvested soon',stubble:'harvested'+(b.lastYield?' ('+Math.round(b.lastYield)+' baskets)':''),failed:'failed (frost, drought or left to rot)'}[b.stage]||b.stage)+'</b>'+
        '<span>Soil</span><b>'+(b.fert>.7?'rich':b.fert>.5?'good':b.fert>.3?'tired':'poor')+' ('+Math.round(b.fert*100)+')'+(b.fence?', fenced':'')+(b.care!=null&&b.stage==='growing'?', '+(b.care>.6?'well weeded':b.care>.3?'some weeds':'overgrown with weeds'):'')+'</b>':'')+
      (SHELTER[b.kind].cat==='pen'&&SHELTER[b.kind].animals>0&&t?'<span>Animals</span><b>'+(()=>{const c={};for(const a of Herd.of(t))c[a.sp.name]=(c[a.sp.name]||0)+1;return Object.entries(c).map(([k,v])=>v+' '+k.toLowerCase()).join(', ')||'none yet'})()+' (room for '+SHELTER.animal_pen.animals+')</b>':'')+
      (b.kind==='granary'&&t?'<span>Holds</span><b>'+Math.floor(t.res.grain)+' baskets of grain, '+t.res.seed.toFixed(1)+' of seed</b>':'')+
      (mats?'<span>Built from</span><b>'+mats+' and '+d.work+' hours of work</b>':d.natural?'<span>Made by</span><b>nature</b>':d.proc?'<span>Made by</span><b>clearing and tilling the ground</b>':'')+
      '<span>Place</span><b>'+HAB[Env.hk[i]]+', '+Math.round(Env.temp(i)*30-5)+'°'+(t&&t.camp?', '+t.camp.name:'')+'</b></div>';
    const key='b'+b.id;if(box.dataset.key!==key){box.dataset.key=key;box.innerHTML='<div class="body"></div><div class="row"><button class="chip" data-k="close">Close</button></div>'}
    box.querySelector('.body').innerHTML=body;this.wire(box)},

  tribe(id){this.selT=id;this.renderTribe(true)},
  renderTribe(){
    const box=$('#trb'),t=Folk.tribes.get(this.selT);if(!box||box.hidden&&!this.selT)return;
    if(!t){if(this.selT==='log')return;box.hidden=true;return}box.hidden=false;
    const ppl=Folk.member(t),L=t.lang,ld=Lang.describe(L),ch=Folk.byId.get(t.chief),sh=Folk.byId.get(t.shaman);
    const cnt=r=>ppl.filter(p=>p.role===r).length,days=t.store/Math.max(1,ppl.length*.77);
    const kills=Object.entries(t.stats.kills).map(([k,v])=>v+' '+(DV.species[k]?.name||k).toLowerCase()).join(', ')||'none yet',def=Object.entries(t.stats.defended||{}).map(([k,v])=>v+' '+(DV.species[k]?.name||k).toLowerCase()).join(', ');
    const words=['water','fire','river','mountain','deer','wolf','chief','spirit','sun','moon','mother','home'].map(w=>'<span>'+w+'</span><b>'+L.lex[w]+'</b>').join('');
    box.innerHTML='<div class="row"><i class="dot" style="background:'+t.color+'"></i><b class="tt">'+t.name+'</b><button class="chip" onclick="Almanac.bk={k:\'peoples\',id:'+t.id+'};Almanac.open(\'book\')">History</button><button class="chip" data-k="tclose">Close</button></div>'+
      '<div class="sub">"'+t.meaning+'" &middot; '+Antiquity.label(t)+' &middot; founded '+Math.max(0,Folk.year()-Math.floor(t.founded/YEAR)-1)+' years ago'+(t.parent?' (split from an older tribe)':'')+'</div>'+
      '<div class="kv"><span>People</span><b>'+ppl.length+': '+['hunter','gatherer','fisher','farmer','herder','builder','woodcutter','toolmaker','soldier','elder'].filter(r=>cnt(r)).map(r=>cnt(r)+' '+ROLE_NAME[r].toLowerCase()+(cnt(r)>1?'s':'')).join(', ')+', '+(cnt('child')+cnt('infant'))+' children</b>'+
      (t.dogs&&Encounters.dogs(t)?'<span>Dogs</span><b>'+Encounters.dogs(t)+'</b>':'')+(t.foe?'<span>Hunting</span><b style="color:#ff9f6a">'+t.foe.name+', the '+t.foe.sp+' that killed '+t.foe.names.slice(-3).join(', ')+'</b>':'')+'<span>Chief</span><b>'+(ch?this.who(ch.id)+' ('+Math.floor(ch.age)+')':'none')+'</b><span>Shaman</span><b>'+(sh?this.who(sh.id):'none')+'</b>'+
      '<span>Camp</span><b>'+t.camp.name+' ('+t.camp.feature+', '+HAB[Env.hk[Eco.idx(t.camp)]]+')</b>'+
      '<span>Settlement</span><b>'+Settle.kindLabel(t)+(t.camp.kind==='permanent'?' since year '+Folk.year(t.settled):'')+'</b>'+
      '<span>Hearth</span><b>'+(()=>{const f=CampLife.fuel(t);return(f<.05?'the fire has gone out':f<.35?'the fire burns low':'the fire burns well')+(t.waterTrips?', '+t.waterTrips+' water trips':'')+(t.storyTold?', stories told at dusk':'')+(t.watching?', a watch by the fire':'')})()+'</b>'+
      '<span>Shelters</span><b>'+(Settle.of(t).filter(b=>b.done&&SHELTER[b.kind].cat==='shelter').map(b=>'<a data-b="'+b.id+'">'+SHELTER[b.kind].name+'</a> ('+(b.res?b.res.length:0)+')').join(', ')||'none: they sleep by the fire')+'</b>'+
      '<span>Beds</span><b>'+Settle.cap(t)+' for '+ppl.filter(p=>p.age>=3).length+' people (small children sleep with their mothers)</b>'+
      (()=>{const pj=Settle.byId.get(t.project);if(!pj)return'';const m=Settle.missing(pj);return'<span>Building</span><b><a data-b="'+pj.id+'">'+SHELTER[pj.kind].name+'</a> <span class="prog"><i style="width:'+Math.round(pj.prog*100)+'%"></i></span> '+(m?'waiting for '+Object.entries(m).map(([k,v])=>v.toFixed(1)+' '+MAT_NAME[k]).join(', '):Math.round(pj.prog*100)+'%')+'</b>'})()+
      (Settle.of(t).some(b=>b.kind==='smokehouse'&&b.done)?'<span>Food keeping</span><b>smokehouse'+(Settle.of(t).some(b=>b.kind==='granary'&&b.done)?' and granary':'')+'</b>':Settle.of(t).some(b=>b.kind==='granary'&&b.done)?'<span>Food keeping</span><b>granary</b>':'')+
      '<span>Grounds</span><b>'+(t.areas&&(t.areas.hunt||t.areas.gather)?['hunt','gather'].filter(k=>t.areas[k]).map(k=>{const a=t.areas[k],dx=a.x-t.camp.x,dy=a.y-t.camp.y,dist=Math.hypot(dx,dy);return(k==='hunt'?'hunting ':'gathering ')+(dist<2?'around the camp':Math.round(dist)+' steps '+(Math.abs(dy)>Math.abs(dx)*.5?(dy<0?'north':'south'):'')+(Math.abs(dx)>Math.abs(dy)*.5?(dx<0?'west':'east'):''))}).join(', ')+' (outlined on the map)':'not yet known')+'</b>'+
      (typeof Urban!=='undefined'?Urban.panel(t):'')+Mining.panel(t)+Sea.panel(t)+Strategic.panel(t)+'</div>'+this.rule(t)+this.defence(t)+this.town(t)+this.faith(t)+this.knowledge(t)+'<div class="sec">Economy</div><div class="kv">'+this.goods(t)+
      (t.knows&&t.knows.farming?'<span>Fields</span><b>'+(Settle.of(t).filter(b=>b.kind==='field').map(b=>'<a data-b="'+b.id+'">'+({fallow:'fallow',growing:'growing '+Math.round(b.grow*100)+'%',ripe:'ripe',stubble:'harvested',failed:'failed'}[b.stage]||b.stage)+(b.done?'':' (clearing)')+'</a>').join(', ')||'none yet')+(t.harvests?' &middot; '+t.harvests+' harvests':'')+'</b>':'')+
      (t.knows&&t.knows.herding?'<span>Herd</span><b>'+(()=>{const c={};for(const a of Herd.of(t))c[a.sp.name]=(c[a.sp.name]||0)+1;return Object.entries(c).map(([k,v])=>v+' '+k.toLowerCase()).join(', ')||'none yet'})()+(t.stats.milk?' &middot; '+Math.round(t.stats.milk)+' meals of milk so far':'')+'</b>':'')+
      this.plans(t)+this.trades(t)+
      '<span>Food store</span><b>'+t.store.toFixed(0)+' meals ('+days.toFixed(1)+' days)</b>'+
      '<span>Land around</span><b>'+(t.local?t.local.plants.toFixed(0)+' plant food, '+t.local.game.toFixed(0)+' game':'-')+'</b>'+
      '<span>Food brought in</span><b>'+t.stats.plants.toFixed(0)+' plants, '+t.stats.meat.toFixed(0)+' meat, '+t.stats.fish.toFixed(0)+' fish</b>'+
      '<span>Hunts</span><b>'+kills+'</b>'+(def?'<span>Defended</span><b>killed '+def+'</b>':'')+'<span>Born / died</span><b>'+t.stats.born+' / '+t.stats.died+'</b>'+
      '<span>Culture</span><b>'+{fur:'heavy furs',hide:'hide clothing',light:'light clothing'}[t.culture.dress]+(t.culture.wool?' and woven wool':'')+', family through the '+t.culture.lineage+', '+(t.culture.hereditary?'chiefs from the chief\'s family':'chiefs chosen by the elders')+'</b>'+
      '<span>Beliefs</span><b>'+([t.culture.totem?'the '+(t.culture.totem==='sky'?'sky':t.culture.totem==='eagle'?'eagle':(SPECIES[t.culture.totem]?SPECIES[t.culture.totem].name.toLowerCase():t.culture.totem))+' is their totem':'',t.shaman?'spirits honoured by a shaman':'',t.buried?'the ancestors rest in a burial mound':'',t.harvests>=2?'harvest festivals':''].filter(Boolean).join(', ')||'none yet: culture grows with the tribe\'s history')+'</b>'+
      '<span>Sacred places</span><b>'+(Settle.of(t).filter(b=>SHELTER[b.kind].cat==='culture'||SHELTER[b.kind].cat==='tower').map(b=>'<a data-b="'+b.id+'">'+SHELTER[b.kind].name+'</a>'+(b.done?'':' (building)')).join(', ')||'none yet')+'</b>'+
      '<span>Clans</span><b>'+t.clans.map(c=>c.name+' ('+c.meaning+')').join(', ')+'</b></div>'+
      '<div class="sec">Language: '+L.name+(L.parent?' <span>(dialect of '+L.parent+(L.family&&L.family!==L.parent?', '+L.family+' family':'')+')</span>':'')+'</div>'+
      '<div class="kv"><span>Sounds</span><b>'+ld.sounds+'</b><span>Character</span><b>'+ld.style+'</b><span>Syllables</span><b>'+ld.syllables+'</b><span>Word order</span><b>'+ld.order+' &middot; "'+Lang.sample(L)+'" (the chief hunts the deer)</b><span>Endings</span><b>'+ld.endings+'</b>'+
      (L.changes?'<span>Sound changes</span><b>'+L.changes.join(', ')+'</b>':'')+'</div><div class="words">'+words+'</div>'+
      '<div class="sec">Chiefs</div><div class="life">'+t.rulers.map(r=>'<div>'+r.name+' '+r.clan+': year '+(Math.floor(r.from/YEAR)+1)+(r.to?' to '+(Math.floor(r.to/YEAR)+1):', ruling')+'</div>').join('')+'</div>'+
      '<div class="sec">History</div>'+(t.writtenFrom?'<div class="sub">Written down since year '+Folk.year(t.writtenFrom)+'; what came before is remembered by the elders.</div>':'<div class="sub">They cannot write: their history lives in the memory of the elders.</div>')+'<div class="life hist">'+t.history.slice().reverse().slice(0,60).map(e=>'<div class="'+e.kind+'"><span>'+e.when+'</span> '+e.text+'</div>').join('')+'</div>';
    this.wire(box);
  },
  chronicle(){this.selT='log';const box=$('#trb');box.hidden=false;
    box.innerHTML='<div class="row"><b class="tt">Chronicle of the peoples</b><button class="chip" data-k="tclose">Close</button></div><div class="sub">'+Folk.stats.born+' born, '+Folk.stats.died+' died. Causes: '+(Object.entries(Folk.stats.cause).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', ')||'none yet')+'</div>'+
      '<div class="life hist">'+Folk.log.slice().reverse().slice(0,120).map(e=>'<div class="'+e.kind+'"><span>'+e.when+'</span> <b>'+(e.tribe||'Wanderers')+'</b>: '+e.text+'</div>').join('')+'</div>';this.wire(box)},
  /* the tribe's faith: its gods and where they came from, its customs, its graves (faith.js) */
  /* government, laws, taxes, realm (polity.js) */
  rule(t){if(typeof Polity==='undefined')return'';const D=Polity.describe(t),tl=a=>'the '+a.name;
    const houses=(t.dynasties||[]).length;
    return'<div class="sec">Rule</div><div class="kv"><span>Government</span><b>'+D.gov+(t.gov?' since year '+Folk.year(t.gov.since):'')+'</b><span>Ruler</span><b>'+(t.chief?'<a data-p="'+t.chief+'">'+D.ruler+'</a>':'none')+'</b>'+
      (D.house?'<span>Dynasty</span><b>'+D.house+' (since year '+Folk.year(t.dynasty.since)+(houses>1?'; '+(houses-1)+' earlier house'+(houses>2?'s':''):'')+')</b>':'')+
      '<span>Laws</span><b>'+(D.laws.length?D.laws.map(l=>'<span title="'+l.text.replace(/"/g,'&quot;')+'">'+l.name+'</span>').join(', '):'only custom')+'</b>'+
      ((t.era||1)>=3||D.tax?'<span>Taxes</span><b>'+Math.round(D.tax*100)+'% of the surplus &middot; treasury '+Math.round(D.treasury)+(t.tribute?' &middot; '+Math.round(t.tribute)+' paid in tribute':'')+'</b>':'')+
      '<span>Contentment</span><b><span class="prog"><i style="width:'+Math.round(D.content*100)+'%"></i></span> '+(D.content>.7?'content':D.content>.45?'grumbling a little':D.content>.3?'restless':'discontented')+(t.disputes?' &middot; '+t.disputes+' quarrel'+(t.disputes>1?'s':'')+' over the succession':'')+'</b>'+
      (D.overlord?'<span>Overlord</span><b>vassals of the '+D.overlord.name+'</b>':'')+(D.vassals.length?'<span>Vassals</span><b>'+D.vassals.map(tl).join(', ')+'</b>':'')+(D.feud.length?'<span>Feuds</span><b>'+D.feud.map(tl).join(', ')+'</b>':'')+
      (D.land?'<span>Land held</span><b>'+D.land+' cells round '+t.camp.name+' (key B shows the borders)</b>':'')+'</div>'+this.statecraft(t)},
  /* factions, council, character, decrees, relations (statecraft.js) */
  /* walls, sickness, roads, refugees (Phase 3.9) */
  defence(t){let h='';const bar=v=>'<span class="prog"><i style="width:'+Math.round(cl(v,0,1)*100)+'%"></i></span>';
    if(typeof Fort!=='undefined'){const F=Fort.describe(t);if(F)h+='<span>Walls</span><b>'+(F.done?'A '+F.name:'Building a '+F.name+' '+bar(F.built)+' '+Math.round(F.built*100)+'%')+
      (F.towers?' <span class="dim">('+F.towers+' tower'+(F.towers>1?'s':'')+')</span>':'')+(F.done&&F.gate<1?' <span class="dim">gate '+(F.gate<=0?'broken':'damaged')+'</span>':'')+(F.burnt?' <span class="dim">'+F.burnt+' stretch'+(F.burnt>1?'es':'')+' to mend</span>':'')+(F.hurt?' <span class="dim">'+F.hurt+' stretch'+(F.hurt>1?'es':'')+' cracked</span>':'')+(F.works&&F.works.length?' <span class="dim">with '+F.works.map(k=>FORT_WORKS[k].name).join(', ')+'</span>':'')+(F.wip?' <span class="dim">(making '+FORT_WORKS[F.wip].name+')</span>':'')+(F.old?' <span class="dim">(the old '+F.old+' still guards it)</span>':'')+
      (F.bonus>1?' <span class="dim">defence +'+Math.round((F.bonus-1)*100)+'%</span>':'')+'</b>'}
    if(typeof Plague!=='undefined'){const P=Plague.describe(t);if(P.now)h+='<span>Sickness</span><b>The '+P.now.name+': '+P.now.sick+' ill, '+P.now.cases+' have had it, '+P.now.dead+' dead'+(P.closed?' <span class="dim">(gates shut to strangers)</span>':'')+'</b>';
      if(P.past.length)h+='<span>Past plagues</span><b>'+P.past.map(x=>'the '+x.name+' <span class="dim">('+x.dead+' dead of '+x.cases+')</span>').join(', ')+'</b>'}
    if(typeof Roads!=='undefined'){const R=Roads.of(t).filter(r=>r.road);if(R.length)h+='<span>Roads</span><b>'+R.map(r=>{const o=Folk.tribes.get(r.a===t.id?r.b:r.a);return o?'to '+o.camp.name+(r.paved?' <span class="dim">(paved)</span>':''):''}).filter(Boolean).join(', ')+'</b>'}
    const ref=Folk.member(t,p=>p.refuge&&p.refuge.from===t.id).length;if(ref)h+='<span>Fled hunger</span><b>'+ref+' on the road to beg bread</b>';
    return h?'<div class="sec">Defence and health</div><div class="kv">'+h+'</div>':''},
  statecraft(t){if(typeof Statecraft==='undefined'||!t.chief)return'';const S=Statecraft.describe(t),bar=v=>'<span class="prog"><i style="width:'+Math.round(v)+'%"></i></span>';
    const word=v=>v>70?'loyal':v>50?'content':v>32?'uneasy':v>16?'angry':'rebellious';
    let h='<div class="sec">Statecraft</div><div class="kv">';
    if(S.traits.length)h+='<span>Character</span><b>'+S.traits.map(k=>POLITY_TRAITS[k].name).join(', ')+'</b>';
    if(S.regency)h+='<span>Regency</span><b>'+(S.regency.regent?this.who(S.regency.regent.id):'?')+' rules for '+(S.regency.heir?this.who(S.regency.heir.id)+' ('+Math.floor(S.regency.heir.age)+')':'the heir')+'</b>';
    if(t.rule&&t.rule.F){const r=t.rule,F=r.F.slice().sort((x,y)=>Math.abs(y[0])-Math.abs(x[0])).slice(0,4);h+='<span>Right to rule</span><b title="'+Math.round(r.legit*100)+' of 100">'+bar(r.legit*100)+' '+Rule.word(r.legit)+(F.length?'<div class="dim">'+F.map(f=>(f[0]<0?'− ':'+ ')+f[1]).join('<br>')+'</div>':'')+'</b>';if((t.era||1)>=3)h+='<span>Officials</span><b>'+Rule.gword(r.graft)+(r.caught?' <span class="dim">('+r.caught+(r.caught===1?' was':' were')+' found out)</span>':'')+'</b>'}
    h+='<span>Factions</span><b>'+S.facs.map(f=>'<div title="'+Math.round(f.power*100)+'% of the weight">'+f.name+' '+bar(f.op)+' '+word(f.op)+'</div>').join('')+'</b>';
    if(S.council.length)h+='<span>Council</span><b>'+S.council.map(c=>c.name+': '+this.who(c.p.id)).join('<br>')+'</b>';
    if(S.decrees.length)h+='<span>Decrees</span><b>'+S.decrees.join(', ')+'</b>';
    if(typeof War!=='undefined'){const Wd=War.describe(t);if(Wd.length)h+='<span>At war</span><b>'+Wd.map(x=>(x.att?'against':'attacked by')+' the '+x.o.name+' <span class="dim">('+x.goal+', since year '+Folk.year(x.since)+', '+x.battles+' battle'+(x.battles===1?'':'s')+', '+x.mine+' of ours and '+x.theirs+' of theirs fallen'+(x.battle?', fighting now':'')+')</span>').join('<br>')+'</b>';
      const tr=Object.entries(t.truce||{}).filter(([id,u])=>u>W.time).map(([id])=>Folk.tribes.get(+id)).filter(Boolean);if(tr.length)h+='<span>Truce</span><b>'+tr.map(o=>'the '+o.name).join(', ')+'</b>'}
    if(S.allies.length)h+='<span>Allies</span><b>'+S.allies.map(a=>'the '+a.name).join(', ')+'</b>';
    const rl=typeof RelUI!=='undefined'&&!Relate.off?RelUI.line(t):'';if(rl)h+=rl;else if(S.rel.length)h+='<span>Neighbours</span><b>'+S.rel.slice(0,5).map(([o,v])=>'the '+o.name+' <span class="dim">('+(v>40?'friendly':v>10?'warm':v>-10?'wary':v>-35?'cold':'hostile')+')</span>').join(', ')+'</b>';
    const ep=t.rulers.filter(r=>r.epithet).slice(-4);if(ep.length)h+='<span>Remembered</span><b>'+ep.map(r=>r.name+' '+r.epithet).join(', ')+'</b>';
    return h+'</div>'},
  town(t){if(typeof Town==='undefined'||!Town.is(t))return'';const q=Town.quarters(t),G=t.guilds||{},uniq=a=>[...new Set(a)].join(', ');
    return'<div class="sec">Town</div><div class="kv"><span>Market</span><b>'+(q.market.length?uniq(q.market)+' &middot; '+(t.markets||0)+' market days':'none yet')+'</b>'+
      '<span>Craftsmen</span><b>'+(uniq(q.guild)||'none yet')+'</b><span>Homes</span><b>'+q.homes+' houses</b>'+(q.holy.length?'<span>Holy quarter</span><b>'+uniq(q.holy)+'</b>':'')+(q.lord.length?'<span>Seat</span><b>'+uniq(q.lord)+'</b>':'')+
      (Object.keys(G).length?'<span>Guilds</span><b>'+Object.entries(G).map(([r,g])=>TOWN_GUILDS[r].name+(g.master?' (master '+this.who(g.master)+')':'')+(g.hall?', own hall':'')).join('; ')+'</b>':'')+'</div>'},
  /* the build queue (settlement.js choose) and trade (trade.js) */
  plans(t){const P=(t.plans||[]).filter(x=>!(Settle.byId.get(t.project)&&Settle.byId.get(t.project).kind===x.kind));if(!P.length)return'';
    return'<span>Plans</span><b>'+P.slice(0,5).map((x,i)=>(i?'':'next: ')+SHELTER[x.kind].name.toLowerCase()+' <span class="dim">('+x.why+')</span>').join(', ')+'</b>'},
  trades(t){if(typeof Trade==='undefined')return'';const P=Trade.partners(t),q=t.tradeOut&&Folk.byId.get(t.tradeOut);if(!P.length&&!q)return'';
    let s=P.slice(0,4).map(([o,n])=>'the '+o.name+' ('+n+(n>1?' trips':' trip')+')').join(', ');
    if(q&&q.trade){const o=Folk.tribes.get(q.trade.to);s=(s?s+'; ':'')+this.who(q.id)+' is '+(q.trade.stage==='go'?'on the way to the '+(o?o.name:'neighbours')+' with '+TRADE_NAME[q.trade.k1]:'coming home with '+(q.trade.a2>0?TRADE_NAME[q.trade.k2]:'nothing'))}
    return'<span>Trade</span><b>'+s+'</b>'},
  faith(t){if(typeof Faith==='undefined')return'';const F=Faith.of(t),R=Faith.R.get(F.rid),C=F.cust,cg=Faith.chief(t);
    const stage=!F.gods.length?(F.spirits.length?'they sense spirits in '+F.spirits.slice(0,4).map(k=>DOM_LABEL[k]).join(', '):'no beliefs yet: their faith will grow from what happens to them'):F.org?'an organised faith with priests'+(R&&R.book?' and a holy book, the '+R.book:''):'a shaman speaks with the gods';
    let h='<div class="sec">Faith'+(R?': '+R.name+' <span>('+R.meaning+(R.tid!==t.id?', from the '+R.tribe:'')+')</span>':'')+'</div><div class="kv"><span>Belief</span><b>'+stage+'</b>'+
      '<span>Devotion</span><b>'+this.bar(F.dev,'#c9a35a')+'</b>';
    if(F.gods.length&&typeof OneGod!=='undefined')h+='<span>They pray to</span><b>'+OneGod.kind(t)+(F.saints&&F.saints.length?' <span class="dim">(servants of the one: '+F.saints.map(s=>s.name).join(', ')+')</span>':'')+'</b>';
    if(F.gods.length)h+='<span>Gods</span><b class="gods">'+F.gods.map(g=>'<div>'+Faith.svg(g.sym,g.col,14)+' <b>'+g.name+'</b>'+(g===cg?' <i>chief of the gods</i>':'')+', '+(g.dom==='unseen'?'a power with no face':g.dom==='hero'?g.title:(g.sex==='F'?'goddess':'god')+' of '+DOM_LABEL[g.dom])+'<span> &middot; '+g.when+(g.why?': '+g.why:'')+'</span></div>').join('')+'</b>';
    h+='<span>The dead</span><b>'+(C.burial?BURIAL[C.burial]:'no custom yet')+(t.graves&&t.graves.length?' &middot; '+t.graves.length+' graves, the last of '+t.graves.slice(-3).reverse().map(g=>g.name).join(', '):'')+'</b>';
    if(C.rites.length)h+='<span>Rites</span><b>'+C.rites.map(k=>RITE_NAME[k]).join(', ')+'</b>';
    if(F.tenets&&F.tenets.length)h+='<span>Teachings</span><b class="gods">'+F.tenets.map(id=>'<div><b>'+TENETS[id].name+'</b><span> &middot; '+TENETS[id].text+'</span></div>').join('')+'</b>';
    if(C.fests.length)h+='<span>Festivals</span><b>'+C.fests.map(f=>f.name+' <span>('+(f.every==='moon'?'every moon':SEASON_NAMES[f.season].toLowerCase())+', '+({dance:'dance',bonfire:'bonfire',procession:'procession',vigil:'vigil',feast:'feast',water:'at the water',games:'games',lanterns:'lanterns',masks:'masks',ring:'ring'}[f.mode]||f.mode)+(f.god?', '+f.god:'')+')</span>').join(', ')+'</b>';
    if(F.places&&F.places.length)h+='<span>Holy places found</span><b>'+F.places.map(x=>x.what).join(', ')+'</b>';
    {const P=t.percept;if(P&&P.label!=='unknown'&&typeof PERCEPTS!=='undefined'){const K=PERCEPTS[P.label];h+='<span>The hidden power</span><b><span style="color:'+K.col+'">'+K.name+'</span> &middot; '+K.text+'</b>';if(P.places.length)h+='<span>Its places</span><b>'+P.places.map(q=>(q.kind==='holy'?'holy: ':'cursed: ')+q.what).join('; ')+'</b>';if(P.laws&&P.laws.length&&typeof COV_LAWS!=='undefined')h+='<span>What they believe it wants</span><b>'+P.laws.map(x=>COV_LAWS[x.id].text.replace('The hidden power','It')).join(' ')+'</b>';{const sr=P.seer&&Folk.byId.get(P.seer);if(sr&&!sr.dead)h+='<span>Its seer</span><b>'+sr.name+'</b>'}}}   /* Phase 4.4 */
    if(typeof Sanctum!=='undefined')h+=Sanctum.panel(t);
    if(typeof Creed!=='undefined')h+=Creed.panel(t);   /* Phase 4.6 */
    if(typeof WorldMemory!=='undefined')h+=WorldMemory.panel(t);   /* Phase 4.7 */
    if(F.forgotten&&F.forgotten.length)h+='<span>Forgotten gods</span><b>'+F.forgotten.join(', ')+'</b>';
    if(F.refused&&F.refused.length)h+='<span>Teachings refused</span><b>'+F.refused.map(id=>TENETS[id].name).join(', ')+'</b>';
    if(C.taboo)h+='<span>Sacred animal</span><b>the '+(SPECIES[C.taboo]?SPECIES[C.taboo].name.toLowerCase():C.taboo)+': never hunted</b>';
    {const mine=Settle.list.filter(b=>b.wonder&&b.tribe===t.id),holy=Wonders.holyFor(t),sh=Folk.byId.get(t.shaman);
      if(mine.length)h+='<span>Great sanctuary</span><b>'+mine.map(b=>'<a data-b="'+b.id+'">'+SHELTER[b.kind].name+'</a>'+(b.done?' (finished)':' <span class="prog"><i style="width:'+Math.round(b.prog*100)+'%"></i></span> '+Math.round(b.prog*100)+'%, '+Folk.member(t,p=>p.crew===b.id).length+' at work there')).join(', ')+'</b>';
      if(holy.length&&sh)h+='<span>Pilgrimage</span><b>'+(sh.hajj?sh.name+' has made '+sh.hajj+' pilgrimage'+(sh.hajj>1?'s':'')+' to the '+SHELTER[holy[0].kind].name:sh.name+' has never made the pilgrimage to the '+SHELTER[holy[0].kind].name+': '+(sh.sex==='F'?'she':'he')+' cannot heal yet')+(sh.pilgrim?' (on the road now)':'')+'</b>';
      if(Wonders.star&&Wonders.star.owner===t.id)h+='<span>The fallen star</span><b>claimed by them, holy to them</b>'}
    if(t.rite&&W.time<t.rite.until)h+='<span>Now</span><b>'+RITE_NAME[t.rite.kind]+(t.rite.subj?' ('+t.rite.subj+')':'')+(t.rite.god?' before '+t.rite.god:'')+'</b>';
    const top=Object.entries(F.awe).filter(([k])=>k!=='hero').sort((a,b)=>b[1]-a[1]).slice(0,4);if(top.length)h+='<span>What they fear and honour</span><b>'+top.map(([k,v])=>DOM_LABEL[k]+' '+Math.round(v)).join(', ')+'</b>';
    return h+'</div>'},
  /* what the tribe knows, what it is working out, and what is still out of reach (tech.js) */
  knowledge(t){if(typeof Tech==='undefined')return'';const K=t.knows||{},M=t.techMeta||{},all=Object.values(TECH);
    const known=all.filter(T=>K[T.id]),open=Tech.open(t),cur=t.inq&&TECH[t.inq],pct=T=>Math.min(99,Math.round((t.prog&&t.prog[T.id]||0)/Math.max(1,T.cost)*100));
    const chip=T=>{const m=M[T.id];return'<i class="tk" title="'+T.desc+(m&&m.at?' &middot; year '+Folk.year(m.at)+(m.how==='learned'?', taught by the '+m.from:m.how==='inherited'?', from the '+m.from:''):'')+'">'+T.name+'</i>'};
    const next=all.filter(T=>!K[T.id]&&!open.includes(T)&&T.era<=Math.max(2,(t.era||1)+1)).slice(0,5);
    const g=Tech.grade(t),tg=t.tg||0,tc=cur&&Tech.teacher(t,cur.id);
    return'<div class="sec">Knowledge</div><div class="kv"><span>Age</span><b>'+Antiquity.label(t)+(t.eraAt?' since year '+Folk.year(Antiquity.in(t)?t.anc:t.eraAt):'')+'</b>'+(typeof East!=='undefined'&&East.is(t)?'<span>Builds</span><b>in the manner of the east</b>':'')+
      '<span>Lore</span><b>'+((t.lore||0)*4).toFixed(1)+' a day'+(K.writing?' (with writing)':'')+'</b>'+
      (cur?'<span>Working out</span><b>'+cur.name+' <span class="prog"><i style="width:'+pct(cur)+'%"></i></span> '+pct(cur)+'%'+(tc?' <span>(learning from the '+tc.name+')</span>':'')+'</b>':'')+
      (open.filter(T=>T!==cur).length?'<span>Also learning</span><b>'+open.filter(T=>T!==cur).map(T=>T.name+' '+pct(T)+'%').join(', ')+'</b>':'')+
      (g?'<span>Tools</span><b>'+Tech.metalName(tg)+(Math.round(tg)<g?' (now making '+Tech.metalName(g)+')':'')+'</b>':'')+
      '</div><div class="techs">'+known.map(chip).join('')+'</div>'+
      (next.length?'<div class="life">'+next.map(T=>'<div><b>'+T.name+'</b> '+Tech.why(t,T)+'</div>').join('')+'</div>':'')},
  /* stock and daily balance of every good */
  goods(t){const r=Econ.res(t);const row=k=>{const v=r[k]||0,f=Econ.rate(t,k);const bal=f?f[0]-f[1]:0;return'<span>'+GOODS[k][0].toUpperCase()+GOODS[k].slice(1)+'</span><b>'+(v<10?v.toFixed(1):Math.floor(v))+(f&&(f[0]>.05||f[1]>.05)?' <span style="color:'+(bal>=0?'#9fd08a':'#e8a090')+'">('+(bal>=0?'+':'')+bal.toFixed(1)+' a day)</span>':'')+'</b>'};
    return['grain','seed','wood','thatch','hides','stone','clay','ore','metal','gold','tools','pots','wool'].filter(k=>{const f=Econ.rate(t,k);return(r[k]||0)>.05||f&&(f[0]>.05||f[1]>.05)}).map(row).join('')||'<span>Goods</span><b>none stored yet</b>'},
  frame(dt){
    if(Folk.follow){const p=Folk.byId.get(Folk.follow);if(p){cam.tx=p.x*W.K;cam.ty=p.y*W.K}else{Folk.follow=0;this.prev=null}}
    if(Sea.fol){const s=Sea.get(Sea.fol);if(s){cam.tx=s.x*W.K;cam.ty=s.y*W.K}else{Sea.fol=0;this.prev=null}}
    this.t+=dt;if(this.t>.4){this.t=0;if(Folk.sel)this.render();else if(Settle.sel)this.renderB();else if(Sea.sel)this.renderS();else if(Military.sel)MilUI.render();this.k2=(this.k2||0)+1;if(this.k2%5===0){const b=$('#trb');if(b&&!b.hidden){if(this.selT==='log')this.chronicle();else this.renderTribe()}if(curTab()&&curTab().id==='Civilizations'&&!pn.matches(':hover'))panel()}}
  }
};
DV.on('frame',dt=>PeopleUI.frame(dt));
DV.on('worldBuilt',()=>{const b=$('#trb');if(b)b.hidden=true;PeopleUI.selT=0});

;
