/* ---- src/sim/avatar.js ---- */
'use strict';
/* ===== In someone's skin, and someone to watch =====
   Avatar      take one person by the hand: tap the ground and they walk there, tell them what to do. Their body still gets
               hungry, tired and cold, others still like them or not, and they can die. When you let go they live on, and
               remember that for a while they knew exactly what they wanted.
   Watch       people and peoples you want to hear about: what happens to them is told to you.
   Plans       show a people in a dream where a building should stand; they build it with their own hands and wood.
   Names       give a person, a people or a place another name. */
const Avatar={
  id:0,o:null,at:0,
  reset(){this.id=0;this.o=null;this.at=0},
  who(){const p=this.id&&Folk.byId&&Folk.byId.get(this.id);return p&&!p.dead?p:null},
  can(p){return!p||p.dead?'No one is there.':p.age<6?'Too young.':p.risen==='dead'||p.shape?'There is no one in there to talk to.':p.jail?'They are locked up.':p.ship||p.crew?'They are at sea.':p.war?'They are at war: wait until they are home.':null},
  take(p){const no=this.can(p);if(no)return no;if(this.id)this.drop();this.id=p.id;p.led=1;this.o=null;this.at=W.time;p.brk=null;p.trip=null;p.commit=0;p.inside=0;Folk.set(p,'idle');Folk.note(p,'Felt as if someone else were looking through their eyes');return null},
  drop(){const p=this.who();if(p){p.led=0;p.commit=0;Folk.done(p);if(W.time-this.at>DAY*2){Psyche.feel(p,'joy',.2);p.trait.spirit=Math.min(1,(p.trait.spirit||.5)+.1)}}this.id=0;this.o=null},
  go(x,y){const p=this.who();if(!p)return;this.o={k:'go',x,y,at:W.time};p.commit=0;p.think=0},
  near(p,r,f){return Folk.closest(p,r,q=>!q.dead&&!q.inside&&(!f||f(q)))},
  ACTS:{
    eat:['Eat and drink','Goes where there is food and water'],rest:['Sleep','Lies down until rested'],gather:['Gather','Looks for food nearby'],hunt:['Hunt','Goes after an animal nearby'],chop:['Cut wood','Fells a tree and brings the wood home'],
    talk:['Talk','To whoever stands nearest: they will like each other better'],woo:['Woo','Asks the nearest single person for their heart'],pray:['Pray','You hear it, of course'],speak:['Speak to all','A speech before the people: some will follow'],fight:['Attack','The nearest person or beast'],
    steal:['Steal','From the common stores, if no one looks'],rule:['Claim the seat','Challenges the ruler: a duel before everyone'],leave:['Walk away','Leaves the people for good']},
  act(k){const p=this.who();if(!p)return'';const t=Folk.tribes.get(p.tribe);this.o=null;p.commit=0;const say=s=>s;switch(k){
      case'eat':this.o={k:'free',until:W.time+DAY*.35,need:1};return say(p.name+' looks for food and water.');
      case'rest':this.o={k:'rest',at:W.time};return say(p.name+' lies down.');
      case'gather':{if(!Folk.forage(p,t))return'Nothing to eat grows near here.';this.o={k:'busy',until:W.time+DAY*.4};return p.name+' went to gather.'}
      case'hunt':{let a=null,b=1e9;Eco.near(p,14,q=>{if(q.dead||q.sp.fly||q.owner||q.fam)return;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<b){b=d;a=q}});if(!a)return'No animal is near.';this.o={k:'beast',q:a.id,at:W.time};return p.name+' goes after the '+a.sp.name.toLowerCase()+'.'}
      case'chop':{if(!t)return'For whom?';let T=null,b=14;const N=W.N;for(let y=(p.y-13)|0;y<p.y+13;y++)for(let x=(p.x-13)|0;x<p.x+13;x++){if(x<1||y<1||x>=N||y>=N)continue;const A=W.veg.cell[y*N+x];if(!A)continue;for(const tr of A){const d=Math.hypot(tr.x-p.x,tr.y-p.y);if(!tr.dead&&!DV.trees[tr.d].prop&&d<b){b=d;T=tr}}}if(!T)return'No tree stands near.';this.o={k:'tree',T:[T.x,T.y],at:W.time,n:0};this.tr=T;return p.name+' picked a tree.'}
      case'talk':{const q=this.near(p,7,q=>q.age>=3);if(!q)return'No one is near.';this.o={k:'to',q:q.id,do:'talk',at:W.time};return p.name+' walks up to '+q.name+'.'}
      case'woo':{const q=this.near(p,9,q=>q.age>=17&&!q.partner&&q.sex!==p.sex&&!Folk.kin(p,q));if(p.partner)return p.name+' has a partner.';if(p.age<17)return'Too young.';if(!q)return'No one is near whose heart is free.';this.o={k:'to',q:q.id,do:'woo',at:W.time};return p.name+' walks up to '+q.name+', slowly.'}
      case'pray':Divine.energy+=.6;Psyche.feel(p,'joy',.05);p.trait.spirit=Math.min(1,(p.trait.spirit||.5)+.01);this.o={k:'busy',until:W.time+6};Folk.set(p,'prayalone');p.commit=6;return'You hear a voice, and it is your own.';
      case'speak':{if(!t)return'There is no one to speak to.';if(W.time-(p.spokeT||-1e9)<DAY*2)return'They have heard enough for now.';p.spokeT=W.time;let n=0;Folk.near(p,7,q=>{if(q===p||q.tribe!==p.tribe||q.age<10)return;const v=(p.trait.lead||.5)*.5+(Marks.sum(p,'talk')||0)*.25+Math.random()*.4-.35;Psyche.bond(q,p,v*.5);n+=v>0?1:0});Psyche.fame(p,Math.min(.25,n*.02),'a speech');return n?n+' people liked what they heard.':'No one was moved.'}
      case'fight':{const q=this.near(p,5),a=Titans.near(p.x,p.y,6)[0];if(a){p.slay=a.id;a.quest=a.quest||{F:[p.id],at:W.time,t:p.tribe};this.o={k:'free',until:W.time+DAY*.6};return p.name+' goes for '+a.name+'.'}if(!q)return'No one is near.';p.stand=q.id;p.standT=W.time;if(!q.risen&&!q.olaw&&!(q.stand)){q.stand=p.id;q.standT=W.time;if(t&&q.tribe===p.tribe)p.assault=W.time}this.o={k:'fight',q:q.id,at:W.time};return p.name+' attacks '+q.name+'.'}
      case'steal':{if(!t)return'There are no stores here.';if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>7)return'Too far from the stores.';const seen=!!this.near(p,3.5,q=>q!==p&&q.state!=='sleep'&&q.age>=8);t.store=Math.max(0,t.store-1.5);p.hunger=Math.max(0,p.hunger-.5);p.wealth=(p.wealth||0)+1;t.crime=(t.crime||0)+.04;if(seen&&Math.random()<.55){Intrigue.sentence(p,t,'theft');this.drop();return'Someone saw it.'}return'No one saw it.'}
      case'rule':{if(!t)return'There is no seat to claim.';const c=Folk.byId.get(t.chief);if(c===p)return p.name+' rules already.';if(p.age<17)return'Too young.';if(!c)return'There is no one to challenge.';if(Math.hypot(c.x-p.x,c.y-p.y)>12)return'The ruler is not near.';this.o={k:'claim',q:c.id,at:W.time};p.stand=c.id;p.standT=W.time;c.stand=p.id;c.standT=W.time;c.inside=0;Folk.event(t,p.name+' of the '+p.clan+' stood before '+c.name+' and claimed the seat of the '+t.name+'.','politics');return'The people make room.'}
      case'leave':{if(!t)return p.name+' belongs to no one already.';if(t.chief===p.id)return'A ruler cannot simply walk away.';Folk.event(t,p.name+' took a bag and left without a word.','migration');Outlaws.out(p,t);p.led=1;return p.name+' is free.'}}return''},
  drive(p,t,c){if(!p.led)return false;if(this.id!==p.id){p.led=0;return false}const o=this.o;if(p.war||p.jail||p.ship){this.drop();return false}if(p.stand)return false;if(p.hp<.12)return false;
    if(!o){/* waits; but nobody starves for obedience */if(p.hunger>.8||p.thirst>.8||p.energy<.06)return false;if(p.state!=='idle'){Folk.set(p,'idle')}p.commit=1;return true}
    switch(o.k){case'go':if(Math.hypot(o.x-p.x,o.y-p.y)<.7||W.time-o.at>DAY){this.o=null;Folk.set(p,'idle');return true}Folk.set(p,'roam',o.x,o.y,o.run);p.commit=2;return true;
      case'free':if(W.time>o.until||o.need&&p.hunger<.2&&p.thirst<.2)this.o=null;return false;case'busy':if(W.time>o.until){this.o=null;return false}return p.state!=='idle';
      case'rest':if(p.energy>.96){this.o=null;Folk.set(p,'idle');return true}if(p.state!=='sleep')Folk.set(p,'sleep');return true;
      case'beast':{const a=Eco.byId.get(o.q);if(!a||a.dead){const k=Eco.corpses.find(q=>q.of===o.q);if(k&&k.meat>0&&Math.hypot(k.x-p.x,k.y-p.y)<2.5){const m=Math.min(k.meat,3);k.meat-=m;if(t)t.store+=m;p.hunger=Math.max(0,p.hunger-.5);p.skill.hunt=Math.min(1,p.skill.hunt+.03)}this.o=null;return true}const d=Math.hypot(a.x-p.x,a.y-p.y),ar=t&&Military.shoots(p)||t&&t.knows&&t.knows.bow;if(W.time-o.at>DAY*.6){this.o=null;return true}if(d<(ar?5:1.2)){if(p.cool<=0){p.cool=1.4;p.lunge=.35;p.atk=ar?'bow':'melee';p.atkT=W.time;if(ar)PeopleArt.spear(p.x,p.y,a.x,a.y,1,1);if(Math.random()<.35+p.skill.hunt*.5)Eco.wound(a,(.25+Math.random()*.3)/Math.sqrt(Math.max(.4,a.sp.mass)),HUMAN_SRC,'hunted by humans')}Folk.set(p,'idle');p.commit=.5}else{Folk.set(p,'roam',a.x,a.y,1);p.commit=.6}return true}
      case'tree':{const T=this.tr;if(!T||T.dead||W.time-o.at>DAY){this.o=null;return true}if(Math.hypot(T.x-p.x,T.y-p.y)>1.1){Folk.set(p,'roam',T.x+.4,T.y+.3);p.commit=1;return true}if(p.state!=='toilc'){Folk.set(p,'toilc');p.commit=2}o.n+=1;if(o.n>5){Settle.fell(T);if(t)t.res.wood=(t.res.wood||0)+3;this.o=null}return true}
      case'to':{const q=Folk.byId.get(o.q);if(!q||q.dead||W.time-o.at>DAY*.5){this.o=null;return true}if(Math.hypot(q.x-p.x,q.y-p.y)>1.4){Folk.set(p,'roam',q.x,q.y);p.commit=1;return true}if(o.do==='talk'){Psyche.bond(p,q,.18);Psyche.bond(q,p,.14+(Marks.sum(p,'talk')||0)*.12);Psyche.feel(q,'joy',.08);Psyche.feel(p,'joy',.06);if(p.fun!=null)p.fun=Math.min(1,p.fun+.1);Folk.set(p,'chat');Folk.set(q,'chat');p.commit=q.commit=4}else{const L=(q.bonds&&q.bonds[p.id]||0)*1.1+.25+(Marks.sum(p,'love')||0)+(p.fame||0)*.2;if(Math.random()<L){Folk.pair(p,q);HUD.toast('Yes',q.name+' said yes.',{icon:'heart'})}else{Psyche.feel(p,'grief',.12);Psyche.bond(q,p,.04);HUD.toast('Not now',q.name+' laughed, kindly. Talk more first.',{})}}this.o={k:'busy',until:W.time+4};return true}
      case'fight':if(!p.stand)this.o=null;return false;
      case'claim':{const q=Folk.byId.get(o.q);const won=!q||q.dead||q.hp<.34;if(won&&t){p.stand=0;if(q&&!q.dead){q.stand=0;q.hp=Math.max(q.hp,.3)}t.chief=p.id;p.role='chief';const R=t.rulers[t.rulers.length-1];if(R&&!R.to)R.to=W.time;t.rulers.push({id:p.id,name:p.name,clan:p.clan,from:W.time,to:0,m:p.mother,f:p.father,title:Polity.title(t,p)});Folk.roles(t);Folk.dress(p,t);Statecraft.mem(t,'elders',-12);Statecraft.mem(t,'warriors',8);Psyche.fame(p,.4,'taking the seat');Folk.event(t,p.name+' of the '+p.clan+' beat '+(q?q.name:'the old ruler')+' before the whole people and took the seat of the '+t.name+'.','leader');HUD.toast('The seat is yours',p.name+' rules the '+t.name+'.',{long:1})}else if(!p.stand&&!won){Folk.event(t,p.name+' lost the duel for the seat of the '+t.name+'.','politics')}if(won||!p.stand)this.o=null;return true}}
    return false},
};
Doings.add('prayalone',{name:'Praying',commit:6,work(p){if(p.stT>6)Folk.done(p)},why:p=>'You wanted to hear yourself.'});
Doings.add('toilc',{name:'Cutting a tree',commit:2,work(p){},why:p=>'You want wood.'});
Doings.drives.unshift((p,t,c)=>Avatar.drive(p,t,c));
Doings.wilds.unshift((p,c)=>p.led?Avatar.drive(p,null,c):false);
/* ---------- the ones you watch ---------- */
const Watch={
  P:[],T:[],log:[],
  reset(){this.P=[];this.T=[];this.log=[]},
  has(k,id){return this[k].includes(id)},
  flip(k,id){const L=this[k],i=L.indexOf(id);if(i>=0)L.splice(i,1);else{L.push(id);if(L.length>24)L.shift()}},
  say(p,text){this.log.push({at:W.time,id:p.id,name:p.name,text});if(this.log.length>120)this.log.shift();if(typeof HUD!=='undefined'&&!Warp.on)HUD.toast(p.name,text,{icon:'star',go:()=>{const q=Folk.byId.get(p.id);if(q){cam.tx=q.x*W.K;cam.ty=q.y*W.K;PeopleUI.open(q)}}})},
};
{const N=Folk.note;Folk.note=function(p,text){N.apply(this,arguments);if(p&&Watch.P.length&&Watch.P.includes(p.id))Watch.say(p,text+'.')}}
DV.on('personDied',(p,cause)=>{if(Watch.P.includes(p.id)){Watch.say(p,'Died: '+cause+'. '+Math.floor(p.age)+' years old.');Watch.P=Watch.P.filter(i=>i!==p.id)}if(Avatar.id===p.id){Avatar.id=0;Avatar.o=null;if(typeof HUD!=='undefined')HUD.toast('It went dark',p.name+' died, and you are a god again. ('+cause+')',{cls:'bad',long:1})}});
DV.on('historyEvent',(t,e)=>{if(t&&Watch.T.includes(t.id)&&!Warp.on&&typeof HUD!=='undefined'&&/war|leader|politics|tragedy|dark|fame|split|famine|epidemic|disaster|justice/.test(e.kind))HUD.toast(t.name,e.text,{icon:'star',go:()=>{cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K}})});
/* ---------- plans ---------- */
const Plans={
  LIST:{Everyday:[['well',2],['second_well',2],['midden',2],['granary',2],['smokehouse',2],['timber_warehouse',3],['tool_shelter',1],['garden',4]],Work:[['kiln_house',2,'pottery'],['smithy',3,'smelting'],['carpentry',3,'carpentry'],['bakery',3,'milling'],['tannery',3,'tanning'],['cooperage',4],['printing_house',4,'printing'],['factory',4,'factories']],Life:[['alehouse',2,'farming'],['inn',3],['market_stall',2],['theatre',3,'philosophy'],['games_ground',2],['wash_house',4],['trading_post',3]],Mind:[['school_house',4,'schooling'],['library',3,'writing'],['university',4,'university'],['observatory',4,'optics'],['hospital',4,'medicine']],Faith:[['shrine',2],['chapel',3],['parish_church',4],['spirit_tree_face',1],['standing_stones',1]],Order:[['watchtower_prim',2],['gaol',3],['training_ground',2],['archery_butts',2,'bow'],['armory_yard',3],['soldiers_hall',3],['riding_yard',3,'riding'],['arsenal',3,'masonry'],['army_granary',3],['stone_barracks',4],['great_hall',4,'masonry']]},
  no(t,k,e,tk){if(!SHELTER[k])return'Unknown.';if((t.era||1)<e)return'The '+t.name+' cannot build this yet: '+(ERAS[e]?ERAS[e].name.toLowerCase():'a later age')+' work.';if(tk&&TECH[tk]&&!t.knows[tk])return'The '+t.name+' would have to know about '+TECH[tk].name.toLowerCase()+' first.';if(t.camp.kind==='camp'&&e>1)return'They have not settled down yet.';return null},
  place(k,x,y){let R=null;for(const g in this.LIST)for(const q of this.LIST[g])if(q[0]===k)R=q;if(!R)return'Choose what to build first.';const n=Doings.nearest(x,y);if(!n||n.d>22)return'No people lives near enough.';const t=n.t,no=this.no(t,k,R[1],R[2]);if(no)return no;if(!Settle.siteOk(x,y,SHELTER[k].foot)||Settle.list.some(b=>!b.gone&&Math.hypot(b.x-x,(b.y-y)*1.3)<(Settle.def(b).foot+SHELTER[k].foot)*.46))return'It does not fit there: choose free, dry, level ground.';if((t.dreams||[]).length>=4)return'They dream of four buildings already.';if(Divine.energy<3)return'Not enough divine energy (3 needed).';Divine.energy-=3;(t.dreams||(t.dreams=[])).push({k,x,y,at:W.time});return null},
  /* what they saw in a dream comes before what they had planned, unless people sleep without a roof */
  /* a dream that cannot be begun today is not forgotten: it is tried again, and if it never can be, the player gets the energy back and is told */
  fade(t,q){Divine.energy+=3;if(SHELTER[q.k])Folk.event(t,'The dream of a '+SHELTER[q.k].name.toLowerCase()+' at '+t.camp.name+' faded: there was no way to build it.','building')},
  next(t){const back=[];const b=this.pull(t,back);if(back.length)(t.dreams||(t.dreams=[])).push(...back);return b},
  pull(t,back){const D=t.dreams;if(!D||!D.length||t.moving)return null;while(D.length){const q=D.shift(),d=SHELTER[q.k];if(!d||W.time-q.at>YEAR*6){this.fade(t,q);continue}if(!Settle.siteOk(q.x,q.y,d.foot)){/* something stands there by now: the nearest free ground */let s=null;for(let k=0;k<60&&!s;k++){const a=k*2.4,r=1+k*.12,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;if(Folk.ok(x,y)&&Settle.siteOk(x,y,d.foot))s=[x,y]}if(!s){back.push(q);continue}q.x=s[0];q.y=s[1]}const ch=Folk.byId.get(t.chief);const b=Settle.start(t,q.k,(ch?ch.name:'an elder')+' saw it standing there in a dream',{xy:[q.x,q.y]});if(b){b.dreamt={at:q.at,n:(q.n||0)+1};return b}back.push(q)}return null},
  /* a dreamt building they had begun and gave up: they try twice more, nearer their camp; then the energy comes back */
  again(t,b){const q=b.dreamt,d=SHELTER[b.kind];if(!q||!d)return;if(q.n<3&&W.time-q.at<YEAR*6){const mx=(b.x+t.camp.x)/2,my=(b.y+t.camp.y)/2;for(let k=0;k<140;k++){const a=k*2.4,r=1+k*.07,x=mx+Math.cos(a)*r,y=my+Math.sin(a)*r;if(Math.hypot(x-b.x,y-b.y)>2&&Folk.ok(x,y)&&Settle.siteOk(x,y,d.foot)){(t.dreams||(t.dreams=[])).push({k:b.kind,x,y,at:q.at,n:q.n});return}}}this.fade(t,{k:b.kind})},
};
{const C=Settle.choose;Settle.choose=function(t,ppl,mine,cap,beds,dry){if(!dry&&t.dreams&&t.dreams.length&&(!(beds>cap+6)||W.time-t.dreams[0].at>YEAR*.5)){const b=Plans.next(t);if(b)return b}return C.apply(this,arguments)}}
/* a plan nobody has begun yet makes room for the dream, and is taken up again afterwards */
{let A=0;DV.on('worldReset',()=>{A=0});DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;A+=sd;if(A<DAY*.5)return;A=0;for(const t of Folk.tribes.values()){if(!t.dreams||!t.dreams.length||t.moving||t.queued||W.time-t.dreams[0].at<DAY)continue;const b=t.project&&Settle.byId.get(t.project);if(!b||b.done||b.gone||b.work>0)continue;const n=Plans.next(t);if(n){t.queued=b.id;t.project=n.id}}})}
/* ---------- names ---------- */
const Naming={clean(s){return String(s||'').replace(/<[^>]*>/g,'').replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,26)},
  person(p,s){s=this.clean(s);if(!s)return false;Folk.note(p,'Is called '+s+' now, and no one knows who began it');p.name=s;return true},
  tribe(t,s){s=this.clean(s);if(!s)return false;const o=t.name;t.name=s;History.add(t,'The '+o+' call themselves the '+s+' from now on.','politics');return true},
  camp(t,s){s=this.clean(s);if(!s)return false;const o=t.camp.name;t.camp.name=s;Folk.event(t,o+' is called '+s+' from now on. Someone had dreamt it.','settlement');return true}};
DV.on('worldReset',()=>{Avatar.reset();Watch.reset()});

;
