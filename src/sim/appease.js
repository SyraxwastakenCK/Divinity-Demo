/* ---- src/sim/appease.js ---- */
'use strict';
/* ===== How a people lives with a dragon =====
   Whoever has seen a dragon, or heard from its neighbours what one did, has to live with it. Nothing is scripted: the ruler's
   character, the faith, the treasury and what the people own decide which way is taken, and every way is walked by real people.
     worship   they call it a god and give it one of their own: someone who offers, a captive, someone condemned, or whoever
               the lot falls on. A priest leads the way to a stone near the lair, they pray, and it comes. Someone who loves
               the chosen one may break in on the road. After some years it counts them as its own, and flies against
               those they are at war with.
     gold      porters carry coin and gold from the treasury to the hoard, which grows. It asks for more every time.
     goods     food and furs from the store: the tribute of those who have no gold yet.
     cattle    an animal of the herd is led up and left there.
     relic     the finest named thing they own, given once for a long peace.
     word      someone clever goes up alone to talk to it, and has to answer its question.
     hide      no gift: when its shadow comes they put the fires out and lie low. It finds little and comes again.
     defy      nothing is given. The bravest wait for it (titans.js).
   What is given buys peace for a time (T.pact). A gift that does not come is not forgotten: it hunts that people first. */
DV.addLaw({id:'offer',label:'People given to dragons',type:'toggle',value:1});
const APPEASE={
  worship:{name:'Worship and sacrifice',every:YEAR*1.6,does:(t,T)=>'worship '+T.name+' and give it one of their own'},
  gold:{name:'Gold and tribute',every:YEAR*1.1,does:(t,T)=>'pay '+T.name+' in gold'},
  goods:{name:'Food and furs',every:YEAR*.9,does:(t,T)=>'bring '+T.name+' food and furs'},
  cattle:{name:'Beasts from the herd',every:YEAR*.8,does:(t,T)=>'feed '+T.name+' from their herds'},
  relic:{name:'A treasure with a name',every:YEAR*7,does:(t,T)=>'gave '+T.name+' a treasure and were promised peace'},
  word:{name:'Someone who speaks with it',every:YEAR*3.2,does:(t,T)=>'send someone to speak with '+T.name},
  hide:{name:'Lying low',every:0,does:(t,T)=>'give '+T.name+' nothing, and hide when it flies'},
  defy:{name:'Defiance',every:0,does:(t,T)=>'give '+T.name+' nothing'},
};
const RIDDLES=[['what eats everything and dies when it drinks','fire'],['what grows larger the more is taken from it','a hole in the ground'],['who has slept on more gold than it','the mountain'],['what no king can keep and every beggar can give','a word'],['what comes to every door and never knocks','the evening'],['what it will leave behind','a story'],['what walks on the snow and leaves no track','the light of the moon'],['why it should not eat the one who asks','because then no one would tell of it']];
const Appease={
  P:{},runs:[],stones:[],nid:1,acc:0,qa:0,stats:{people:0,gold:0,beasts:0,relics:0,words:0,fled:0,spared:0,missed:0},
  reset(){this.P={};this.runs=[];this.stones=[];this.nid=1;this.acc=0;this.qa=0;this.stats={people:0,gold:0,beasts:0,relics:0,words:0,fled:0,spared:0,missed:0}},
  of(t){return this.P[t.id]||null},
  beast(id){return Titans.list.find(T=>T.id===id&&!T.gone)},
  hid(t){const P=this.P[t.id];return!!P&&P.k==='hide'},
  /* ---------- which way? ---------- */
  weights(t,T,not){const ch=Folk.byId.get(t.chief),tr=ch?ch.trait:{},br=tr.brave==null?.5:tr.brave,L=t.rulerTraits||[],has=k=>L.includes(k),F=t.faith||{},dev=F.dev||0,n=t.members.size,K=t.knows||{},w={};
    const own=Folk.member(t,p=>p.age>=17).length,fire=(F.gods||[]).some(g=>g.dom==='fire'||g.dom==='death');
    w.worship=laws.offer!==0&&laws.offer!==false&&own>=9?Math.max(0,.25+dev*1.5+(fire?.7:0)+(has('pious')?.8:0)+(has('cruel')?.7:0)+(Captives.of(t).length?.5:0)-(has('just')?.9:0)-(has('generous')?.4:0)-(K.philosophy?.6:0)-((t.era||1)>=5?.8:0)-((tr.kind||.5)-.5)*1.6)*Math.min(1,n/26):0;
    const rich=(t.treasury||0)+(t.res.gold||0)*3;w.goods=(t.store||0)>n*.8&&t.store>10?1.05-(has('greedy')?.3:0)-Math.min(.5,rich/60):0;w.gold=rich>=7?1.2+Math.min(1,rich/70)-(has('greedy')?.5:0):0;
    w.cattle=this.kine(t).length?1.1:0;w.relic=Relics.ofTribe(t).some(r=>r.q>=2)?.45:0;w.word=this.speaker(t)?.35+(K.writing?.25:0)+(has('wise')?.6:0):0;
    w.hide=(.3+(n<18?.25:0)+Math.max(0,.55-br)*1.3)*(this.P[t.id]&&this.P[t.id].k==='hide'?.35:1);w.defy=br>.62&&n>=10?(.5+(br-.6)*4+(has('warlike')?.6:0))*Math.min(1,n/24):.05;
    for(const k in w)if(not&&not[k]>W.time)w[k]*=.06;return w},
  choose(t,T,why){const old=this.P[t.id],w=this.weights(t,T,old&&old.not),k=Doings.weigh(Object.keys(w),q=>w[q]);if(!k)return null;const P=this.P[t.id]={t:t.id,b:T.id,k,since:W.time,next:W.time+DAY*(.3+Math.random()),n:old&&old.k===k?old.n:0,ask:old&&old.b===T.id&&old.ask||1,miss:0,given:old&&old.given||[],not:old&&old.not||{}};this.tell(t,T,P,why);return P},
  tell(t,T,P,why){const ch=Folk.byId.get(t.chief),N=ch?ch.name:'The elders',q=why?why+' ':'';
    const S={worship:q+'At '+t.camp.name+' they began to kneel to '+T.name+'. '+N+' said that a god who eats is a god who can be fed.',gold:q+N+' of the '+t.name+' would rather pay than burn: gold shall go to the lair of '+T.name+'.',goods:q+N+' of the '+t.name+' had baskets filled: what they have to eat is what '+T.name+' shall have to eat.',cattle:q+'The '+t.name+' will leave '+T.name+' the best of their herd, so that it need not come for it.',relic:q+N+' of the '+t.name+' looked for the one thing '+T.name+' might want more than fire.',word:q+'"Has anyone ever asked it?" said '+N+' of the '+t.name+'. Someone is to go up and speak with '+T.name+'.',hide:q+'The '+t.name+' have nothing to give '+T.name+'. When its shadow comes the fires go out, and everyone lies low.',defy:q+N+' of the '+t.name+' will give '+T.name+' nothing. "It may come and get it."'};
    Folk.event(t,S[P.k],P.k==='worship'?'faith':P.k==='defy'?'war':'politics');if(P.k==='worship')Faith.feel(t,'fire',2.4,'the coming of '+T.name)},
  kine(t){return typeof Herd==='undefined'?[]:Herd.of(t).filter(a=>!a.dead&&!a.apx&&a.sp.mass>=.6).sort((a,b)=>b.sp.mass-a.sp.mass)},
  speaker(t){const L=Folk.member(t,p=>this.fit(p,t)&&p.age>=20&&((p.trait.tact||.5)+(p.trait.curiosity||.5)>1.12)).sort((a,b)=>this.wit(b)-this.wit(a));return L[0]||null},
  wit(p){return(p.trait.tact||.5)*.5+(p.trait.curiosity||.5)*.35+(p.trait.brave||.5)*.15+Math.min(.2,(p.fame||0)*.1)},
  fit(p,t){return Doings.free(p)&&!p.apx&&!p.slay&&p.age>=17&&p.age<60&&p.hp>.6&&p.hunger<.6&&!(p.preg>0)&&!p.sick&&p.id!==t.chief&&!(t.builders&&t.builders.has(p.id))},
  /* ---------- who is given ---------- */
  chosen(t){const O=Folk.member(t,p=>Doings.free(p)&&!p.apx&&p.age>=17&&p.id!==t.chief&&p.id!==t.shaman&&!(p.preg>0)&&p.hp>.4),L=t.rulerTraits||[],pick=(A,how)=>A.length?{p:Doings.pick(A),how}:null,thr=O.filter(p=>p.thrall),bad=O.filter(p=>p.crimes>0),will=O.filter(p=>(p.trait.spirit||.5)>.66&&((p.trait.brave||.5)>.5||p.age>48)).sort((a,b)=>b.trait.spirit+b.age*.006-a.trait.spirit-a.age*.006).slice(0,3);
    const dev=(t.faith||{}).dev||0;return(thr.length&&(L.includes('cruel')||Math.random()<.45)&&pick(thr,'captive'))||(will.length&&Math.random()<.3+dev*.5&&pick(will,'willing'))||(bad.length&&Math.random()<.6&&pick(bad,'condemned'))||pick(O.filter(p=>!p.thrall),'lot')},
  /* where it is brought: a stone below the lair, or, when no road leads there, a height outside the town */
  place(t,T){const c=t.camp,far=Math.hypot(c.x-T.lair.x,c.y-T.lair.y),near=far<85&&Way.joined(c.x,c.y,T.lair.x,T.lair.y);let s=this.stones.find(s=>s.t===t.id&&s.b===T.id&&s.near===near&&Folk.ok(s.x,s.y+.8)&&(near||Math.hypot(s.x-c.x,s.y-c.y)<30));if(s)return s;let q=null;for(let k=0;k<12&&!q;k++){const o=near?Doings.spot(T.lair.x,T.lair.y,3.6,6):Doings.spot(c.x,c.y,9,14);if(o&&Way.joined(c.x,c.y,o[0],o[1])&&Folk.ok(o[0],o[1]+.8))q=o}if(!q)return null;s={x:q[0],y:q[1],t:t.id,b:T.id,near,at:W.time,n:0};this.stones.push(s);return s},
  /* ---------- setting out ---------- */
  send(t,T,P){const A=APPEASE[P.k],S=this.place(t,T);if(!S)return'no way there';const men=Folk.member(t,p=>this.fit(p,t)&&!p.thrall),R={id:this.nid++,t:t.id,b:T.id,k:P.k,F:[],v:0,a:0,rel:0,gold:0,how:'',st:'go',at:W.time,rt:0,x:S.x,y:S.y,near:S.near?1:0,save:0};let txt='';const take=(n,f)=>{const L=men.filter(p=>!R.F.includes(p.id)&&p.id!==R.v&&(!f||f(p))).sort((a,b)=>b.trait.brave+b.hp-a.trait.brave-a.hp).slice(0,n);for(const p of L)R.F.push(p.id);return L};
    if(P.k==='worship'){const c=this.chosen(t);if(!c)return'no one';const pr=Folk.byId.get(t.shaman),lead=pr&&Doings.free(pr)&&pr.hp>.5&&!pr.apx?pr:men.filter(p=>p!==c.p).sort((a,b)=>b.trait.spirit-a.trait.spirit)[0];if(!lead)return'no priest';R.v=c.p.id;R.how=c.how;R.F.push(lead.id);if(take(Math.min(5,2+(t.members.size/14|0))).length<1)return'no one to walk with them';R.F.splice(1,0,R.v);
      const v=c.p;txt=({willing:v.name+' of the '+v.clan+', '+Math.floor(v.age)+', said: "Let it be me."',captive:'They chose '+v.name+', who had been a captive among them.',condemned:'They chose '+v.name+', whom the people had judged.',lot:'The lot fell on '+v.name+' of the '+v.clan+', '+Math.floor(v.age)+' years old.'})[c.how]+' They set out for the stone of '+T.name+'.';Folk.note(v,c.how==='willing'?'Offered '+Doings.him(v)+'self to '+T.name:'Was chosen for '+T.name);Psyche.feel(v,c.how==='willing'?'joy':'fear',.6);for(const q of this.kin(v,t)){Psyche.feel(q,'grief',.45);Psyche.remember(q,v.name+' was chosen for '+T.name,-.8,v.id)}
      if(c.how==='lot'||c.how==='captive'){const H=this.kin(v,t).filter(q=>this.fit(q,t)&&!R.F.includes(q.id)&&(q.trait.brave||.5)>.5&&(q.trait.loyalty==null||q.trait.loyalty<.72)).sort((a,b)=>b.trait.brave-a.trait.brave)[0];if(H&&Math.random()<.42)R.save=H.id}}
    else if(P.k==='gold'){const g=t.res.gold||0,c=t.treasury||0,want=(7+c*.16+g*.3)*P.ask,coin=Math.min(c*.6,want),bar=Math.min(g*.6,Math.max(0,want-coin)/2);if(coin+bar*3<4)return'empty';const L=take(Math.max(2,Math.min(6,1+Math.round((coin+bar*3)/7))));if(L.length<1)return'no porters';t.treasury=c-coin;t.res.gold=g-bar;R.gold=coin*.5+bar;R.coin=coin;R.bar=bar;txt=L[0].name+' and '+(L.length-1)+' others carry gold to '+(R.near?'the lair of ':'the stone of ')+T.name+'.'}
    else if(P.k==='goods'){const f=Math.min(t.store*.24,(5+t.members.size*.16)*P.ask),h=Math.min((t.res.hides||0)*.5,4);if(f<3||t.store<t.members.size*.5)return'empty';const L=take(Math.max(2,Math.min(5,Math.round(f/3.5))));if(!L.length)return'no porters';t.store-=f;t.res.hides=(t.res.hides||0)-h;R.food=f;R.hides=h;txt=L[0].name+(L.length>1?' and '+(L.length-1)+' other'+(L.length>2?'s':''):'')+' carry baskets of food'+(h>=1?' and furs':'')+' up to '+T.name+'.'}
    else if(P.k==='cattle'){const a=this.kine(t)[0];if(!a)return'no beasts';const L=take(2);if(!L.length)return'no herders';R.a=a.id;a.apx=R.id;a.led=L[0].id;txt=L[0].name+' leads a '+a.sp.name.toLowerCase()+' up to '+T.name+'.'}
    else if(P.k==='relic'){const r=Relics.ofTribe(t).sort((a,b)=>b.q-a.q)[0];if(!r)return'nothing to give';const L=take(3);if(!L.length)return'no bearers';R.rel=r.id;txt=L[0].name+' and '+(L.length-1)+' others carry '+r.name+' out of '+t.camp.name+', to be given to '+T.name+'.'}
    else if(P.k==='word'){const p=this.speaker(t);if(!p)return'no speaker';R.F.push(p.id);take(1);txt=p.name+' of the '+p.clan+' went up alone to speak with '+T.name+'. No one expects to see '+Doings.him(p)+' again.'}
    for(const id of R.F){const p=Folk.byId.get(id);p.apx=R.id;p.bread=1.8;p.inside=0;p.commit=0;if(R.k==='gold'||R.k==='relic'&&id===R.F[0]){p.carry=1;p.carryKind='gold'}else if(R.k==='goods'){p.carry=1;p.carryKind=R.F.indexOf(id)%2?'meat':'fruit'}Folk.done(p)}if(R.save){const h=Folk.byId.get(R.save);h.apx=R.id;h.bread=1.8;Folk.done(h)}
    this.runs.push(R);P.run=R.id;P.told=(P.told||0)+1;if(P.k==='worship'||P.told<3||P.told%4===0)Folk.event(t,txt,P.k==='worship'?'faith':'politics');else Folk.note(Folk.byId.get(R.F[0]),'Went up to '+T.name+' for the '+t.name);return null},
  kin(v,t){const S=new Set([v.partner,v.lover,v.mother,v.father,...(v.kids||[])]);return[...S].map(i=>i&&Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.tribe===t.id&&q.age>=12)},
  /* ---------- on the way, at the stone, and back ---------- */
  who(R){return R.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.apx===R.id)},
  tick(){for(const R of this.runs.slice()){const t=Folk.tribes.get(R.t),T=this.beast(R.b),L=this.who(R),v=R.v&&L.find(p=>p.id===R.v),a=R.a&&Eco.byId.get(R.a);
      if(!t||!T||!L.length||R.v&&!v&&R.st!=='back'&&!R.took){this.fail(R,t,T,!T?'':'They never reached the stone.');continue}const lead=L.find(p=>p.id!==R.v)||L[0],there=L.filter(p=>Math.hypot(p.x-R.x,p.y-R.y)<3.4).length;
      if(R.st==='go'){if(R.save&&v){const h=Folk.byId.get(R.save);if(!h||h.dead)R.save=0;else if(Math.hypot(h.x-v.x,h.y-v.y)<1.6&&Math.hypot(v.x-t.camp.x,v.y-t.camp.y)>8){this.steal(R,t,T,h,v);continue}}
        if(there>=Math.max(1,Math.ceil(L.length*.6))&&(!v||Math.hypot(v.x-R.x,v.y-R.y)<3)&&(!R.a||a&&!a.dead&&Math.hypot(a.x-R.x,a.y-R.y)<5)){R.st='rite';R.rt=W.time;T.pact[t.id]=Math.max(T.pact[t.id]||0,W.time+DAY*3);const s=this.stones.find(s=>s.x===R.x&&s.y===R.y);if(s)s.n++}
        else if(R.a&&(!a||a.dead)){this.fail(R,t,T,'The beast died on the way.');continue}else if(W.time-R.at>DAY*4.5){this.fail(R,t,T,'They turned back: the way was too hard.');continue}}
      else if(R.st==='rite'){const need=R.k==='worship'?11:R.k==='word'?3:6;if(W.time-R.rt<need)continue;
        if((R.k==='gold'||R.k==='relic'||R.k==='goods')&&R.near&&T.st==='sleep'){this.lay(R,t,T);this.done(R,t,T);continue}
        if(T.st==='sleep'||T.st==='sit'){R.st='call';R.rt=W.time;T.claim=R.id;T.prey=0;T.st='claim';T.stT=0;T.took=0;T.up=W.time+2.6;T.cs=0}else if(W.time-R.rt>DAY*1.2)this.noshow(R,t,T,v)}
      else if(R.st==='call'){if(T.claim!==R.id||T.st!=='claim'){if(R.took)this.done(R,t,T);else if(W.time-R.rt>6){R.st='rite';R.rt=W.time-9}}}
      else if(R.st==='back'){if(L.every(p=>Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<9)||W.time-R.rt>DAY*4)this.end(R)}}},
  /* the gold lies on the hoard: it grows by what was carried there */
  lay(R,t,T){if(R.food){this.stats.goods=(this.stats.goods||0)+R.food;T.hunger=Math.min(T.hunger,.2);for(const p of this.who(R))p.carry=0}if(R.gold){T.gold+=R.gold;this.stats.gold+=R.coin+R.bar*3;for(const p of this.who(R)){p.carry=0;if(typeof FX!=='undefined'&&Iso.on(p.x,p.y,40))for(let k=0;k<5;k++)FX.hot(R.x+(Math.random()-.5),R.y+(Math.random()-.5)*.6,.2,{vh:.7,g:-1.4,life:.8,r:.035,col:'#ffd76a',streak:0})}}if(R.rel){const r=Relics.get(R.rel);if(r)Relics.give(r,{k:'beast',id:T.id,name:T.name},'Given to '+T.name+' by the '+t.name+', for peace.');this.stats.relics++}R.took=1},
  /* it takes what was brought (T.st 'claim', called from Titans.dragon) */
  claim(T,dt,slow){const R=this.runs.find(r=>r.id===T.claim);if(!R||T.br){T.claim=0;Titans.home(T);return}const K=TITANS.dragon,f=(T.lair.x-T.lair.y)-(R.x-R.y)>0?1:-1;
    if(T.cs===0){if(!T.cx1){T.cx1=[R.x+f*1.7,R.y-f*1.7+.2];if(!Titans.solid(T.cx1[0],T.cx1[1]))T.cx1=[R.x,R.y-1.2]}T.tx=T.cx1[0];T.ty=T.cx1[1];if(Titans.rising(T,dt))return;const d=Math.hypot(T.tx-T.x,T.ty-T.y);T.z+=((d<3.5?.95:2.4)-T.z)*Math.min(1,dt*1.1);if(Titans.go(T,dt,true,d<4?1.7:Titans.pace(T,dt,K.spd))){T.cs=1}return}
    if(T.cs===1){T.z=Math.max(0,T.z-dt*.95);if(T.z<=0){T.cs=2;T.ct=W.time;T.face=(R.x-R.y)-(T.x-T.y)>0?1:-1}return}
    if(T.cs===2){if(W.time-T.ct<(R.k==='word'?5:2.4))return;const t=Folk.tribes.get(R.t);T.cs=3;T.ct=W.time;if(t)this.take(R,t,T);return}
    if(W.time-T.ct>(R.k==='word'?1:2.6)){T.claim=0;T.cx1=null;T.took=0;T.hunger=Math.min(T.hunger,.15);Titans.home(T)}},
  take(R,t,T){const v=R.v&&Folk.byId.get(R.v),a=R.a&&Eco.byId.get(R.a);R.took=1;T.smash=vt;
    if(v&&!v.dead){const n=v.name;this.stats.people++;v.apx=0;Folk.die(v,'taken by '+T.name+' at the stone');const B=Folk.bodies;if(B&&B.length&&B[B.length-1].name===n)B.pop();   /* nothing is left behind */
      const P=this.P[t.id];if(P)P.given.push([n,W.time,R.how]);for(const q of this.kin(v,t)){Psyche.feel(q,'grief',.5);if(R.how!=='willing'&&Math.random()<.4)q.trait.loyalty=cl((q.trait.loyalty==null?.5:q.trait.loyalty)-.15)}Faith.feel(t,'fire',1.6,'what '+T.name+' took');if(t.faith)t.faith.dev=Math.min(1,(t.faith.dev||0)+.03);if(R.how==='lot')Statecraft.mem(t,'commons',-3)}
    if(a&&!a.dead){this.stats.beasts++;a.owner=null;Eco.die(a,'dragon',null);const i=Eco.corpses.findIndex(c=>c.of===a.id);if(i>=0)Eco.corpses.splice(i,1)}
    if(R.gold||R.rel||R.food)this.lay(R,t,T);
    if(R.k==='word'){const p=this.who(R)[0],Q=RIDDLES[(T.id*7+R.id*3)%RIDDLES.length];if(!p)return;this.stats.words++;const s=this.wit(p)+(Math.random()-.5)*.5;R.q=Q[0];if(s>.5){R.won=1;Psyche.fame(p,.7,'answering '+T.name);Psyche.feel(p,'joy',.7);Folk.note(p,'Spoke with '+T.name+' and came back');Folk.event(t,T.name+' asked '+p.name+' '+Q[0]+'. "'+cap(Q[1])+'," said '+p.name+', and it laughed until stones fell. It will let the '+t.name+' be.','fame')}
      else if(s>.3){R.lost=1;Psyche.feel(p,'fear',.7);Folk.note(p,'Spoke with '+T.name+' and had no answer');Folk.event(t,T.name+' asked '+p.name+' '+Q[0]+'. '+cap(Doings.he(p))+' had no answer, and was sent home to think about it.','dark')}
      else{R.lost=1;T.kills++;p.apx=0;Folk.die(p,'taken by '+T.name+' for a poor answer');const B=Folk.bodies;if(B&&B.length&&B[B.length-1].name===p.name)B.pop()}}},
  /* a small people cannot give as often as a great one, and it knows: whoever eats everyone eats once */
  every(P,t){const n=t.members.size;return APPEASE[P.k].every*(P.k==='worship'?cl(46/Math.max(8,n),1,2.6):1)},
  /* ---------- how it ends ---------- */
  done(R,t,T){const P=this.P[t.id],A=APPEASE[R.k];R.st='back';R.rt=W.time;for(const p of this.who(R)){p.carry=0;Folk.done(p)}if(!P)return;P.run=0;if(R.lost){P.not[P.k]=W.time+YEAR*6;delete T.pact[t.id];this.choose(t,T,'Words had not helped.');return}
    const E=this.every(P,t);P.n++;P.miss=0;P.next=W.time+E*(.9+Math.random()*.25);T.pact[t.id]=W.time+E*1.15+YEAR*.4;T.hunger=Math.min(T.hunger,.2);if(T.st==='sleep')T.until=Math.max(T.until,W.time+DAY*4);if((P.k==='gold'||P.k==='goods')&&P.n%2===0)P.ask=Math.min(3,P.ask*1.22);
    if(P.n===1)Folk.event(t,T.name+' took what the '+t.name+' had brought, and flew over '+t.camp.name+' without burning it.','politics');
    if(P.k==='gold'&&P.n===4)Folk.event(t,'It is never enough: '+T.name+' looks for more gold from the '+t.name+' every year.','politics');
    if(P.k==='worship'&&P.n===3){P.pat=1;Folk.event(t,'The '+t.name+' say that '+T.name+' knows them now. Its shadow passes over them like a hand.','faith')}
    if(P.k==='relic'){P.k=this.kine(t).length?'cattle':'hide';P.next=W.time+A.every*.92}},
  fail(R,t,T,why){if(R.a){const a=Eco.byId.get(R.a);if(a){a.apx=0;a.led=0}}if(t&&R.food){t.store+=R.food*.7;t.res.hides=(t.res.hides||0)+(R.hides||0)}if(t&&R.gold){t.treasury=(t.treasury||0)+(R.coin||0);t.res.gold=(t.res.gold||0)+(R.bar||0)}const P=t&&this.P[t.id];if(P&&P.run===R.id){P.run=0;P.next=W.time+DAY*1.5;P.fails=(P.fails||0)+1;if(why&&T)Folk.event(t,'What the '+t.name+' sent to '+T.name+' did not arrive. '+why,'politics')}this.end(R)},
  end(R){for(const p of Folk.list)if(p.apx===R.id){p.apx=0;p.bread=0;p.carry=0;Folk.done(p)}this.runs=this.runs.filter(r=>r!==R)},
  /* it was not there: whoever had been brought goes home alive */
  noshow(R,t,T,v){const P=this.P[t.id];if(v){this.stats.spared++;Psyche.feel(v,'joy',.9);Psyche.fame(v,.4,'coming back from the stone');Folk.note(v,'Waited at the stone of '+T.name+', and it did not come');if(v.thrall)Captives.release(v,'Came back from the stone alive, and no one dared to hold them any longer');Folk.event(t,T.name+' did not come. '+v.name+' walked home from the stone alive, and nobody knew what to say.','faith')}if(R.a){const a=Eco.byId.get(R.a);if(a){a.apx=0;a.led=0}}if(R.gold||R.rel||R.food)this.lay(R,t,T);R.st='back';R.rt=W.time;if(P){P.run=0;P.n++;P.next=W.time+APPEASE[R.k].every*.6;T.pact[t.id]=W.time+APPEASE[R.k].every*.8}},
  /* someone who loves them has come after them */
  steal(R,t,T,h,v){this.stats.fled++;const P=this.P[t.id];h.apx=v.apx=0;Folk.event(t,h.name+' caught up with them on the road, took '+v.name+' by the hand, and the two of them ran. The stone of '+T.name+' stays empty.','fame');Folk.note(h,'Took '+v.name+' away from the stone of '+T.name);Folk.note(v,'Was taken from the road to the stone by '+h.name);Psyche.fame(h,.5,'taking '+v.name+' from the dragon');this.end(R);if(!Outlaws.cast(h,t,'took '+v.name+' from the dragon')){h.standT=0}else Outlaws.cast(v,t,'fled from the stone');
    if(P){P.run=0;P.miss++;P.next=W.time+DAY*3;this.wrath(t,T,P)}},
  wrath(t,T,P){this.stats.missed++;delete T.pact[t.id];T.owed=T.owed||{};T.owed[t.id]=W.time+YEAR*2;T.hunger=Math.max(T.hunger,.55);if(T.st==='sleep')T.until=Math.min(T.until,W.time+DAY*(1+Math.random()*2));Folk.event(t,'Nothing came for '+T.name+' this time. It has noticed.','dark')},
  /* ---------- once a day ---------- */
  hear(T,t){for(const o of Folk.tribes.values())if(o!==t&&!T.seen[o.id]&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<60&&Explore.met(o,t)){T.seen[o.id]=W.time;Folk.event(o,'People who fled from '+t.camp.name+' told the '+o.name+' about '+T.name+'.','dark')}},
  knows(t,T){return T.seen[t.id]&&Math.hypot(t.camp.x-T.lair.x,t.camp.y-T.lair.y)<95},
  daily(){const D=Titans.live('dragon');for(const id in this.P){const P=this.P[id],t=Folk.tribes.get(+id),T=this.beast(P.b);if(!t||t.gone||!T||!this.knows(t,T)){delete this.P[id];continue}}
    this.stones=this.stones.filter(s=>W.time-s.at<YEAR*60);
    for(const T of D)for(const t of Folk.tribes.values()){if(t.members.size<6||t.moving||!this.knows(t,T))continue;let P=this.P[t.id];if(!P){if(Math.random()<.4)this.choose(t,T);continue}if(P.b!==T.id)continue;
      /* a new ruler, an empty purse, or grief may end it */
      if(P.k==='worship'&&!P.run){const L=t.rulerTraits||[],lots=P.given.filter(g=>g[2]==='lot'&&W.time-g[1]<YEAR*8).length;if(laws.offer===0||laws.offer===false||Math.random()<.004+lots*.006+(L.includes('just')?.03:0)+((t.knows||{}).philosophy?.012:0)-(P.pat?.003:0)){P.not.worship=W.time+YEAR*15;const ch=Folk.byId.get(t.chief);this.choose(t,T,(ch?ch.name:'The elders')+' forbade it: no one of the '+t.name+' shall be given to '+T.name+' again.');continue}}
      if(P.k==='hide'&&W.time-P.since>YEAR&&Math.random()<.09||P.k==='defy'&&W.time-P.since>YEAR*3&&Math.random()<.03){this.choose(t,T);continue}
      if(APPEASE[P.k].every&&!P.run&&W.time>=P.next&&!War.of(t).some(w=>w.stage==='siege')&&(T.st==='sleep'||P.n>0)){const no=this.send(t,T,P);if(no){P.tries=(P.tries||0)+1;P.next=W.time+DAY;if(P.tries>=4){P.tries=0;P.not[P.k]=W.time+YEAR*4;if(P.n){P.miss++;this.wrath(t,T,P)}this.choose(t,T,P.k==='gold'?'The treasury of the '+t.name+' is empty.':P.k==='goods'?'There was not enough left to eat at '+t.camp.name+'.':'')}}else P.tries=0}
      /* the dragon of a people at war */
      if(P.pat&&T.st==='sleep'&&T.hunger>.3&&Math.random()<.16){const e=this.foe(t,T);if(e&&!Wyrm.ready(T,e)){/* it takes their side: their enemies are warned like everyone else (wyrm.js) */Wyrm.rise(T,e,.35,'war')}else if(e){T.set=e.id;Titans.hunt(T);if(T.st==='fly'){T.up=W.time+2.6;Folk.event2(t,e,T.name+' rose from its gold and flew against the '+e.name+'. The '+t.name+' say they only had to ask.','war')}}}}},
  foe(t,T){return[...Folk.tribes.values()].find(e=>e!==t&&War.at(t,e)&&!T.pact[e.id]&&Math.hypot(e.camp.x-T.lair.x,e.camp.y-T.lair.y)<95)},
  /* how much it wants to go to a people (Titans.hunt) */
  lure(T,t){let v=0;if(T.owed&&T.owed[t.id]>W.time)v+=11;if(this.hid(t))v-=5;if(T.set===t.id)v+=40;return v},
  list(T){return Object.values(this.P).filter(P=>P.b===T.id).map(P=>{const t=Folk.tribes.get(P.t);return t?{t,P}:null}).filter(Boolean)},
};
/* the walk: the priest or the leader first, the chosen one behind, the others after; at the stone they stand round it */
Doings.add('offer',{name:'On the way to the dragon',commit:1.6,work(p,t){const R=Appease.runs.find(r=>r.id===p.apx);if(!R){p.apx=0;Folk.done(p);return}if(Eco.atWater(Folk.idx(p)))p.thirst=Math.min(p.thirst,.05);if(p.hunger>.45&&p.bread>0){const k=Math.min(p.bread,p.hunger-.1);p.bread-=k;p.hunger-=k}if(p.thirst>.5&&(p.skin==null||p.skin>0)){if(p.skin==null)p.skin=2;p.skin-=p.thirst-.1;p.thirst=.1}if(p.stT>2)Folk.done(p)},
  why:p=>{const R=Appease.runs.find(r=>r.id===p.apx),T=R&&Appease.beast(R.b);if(!T)return'';return R.st==='back'?'Is on the way home from '+T.name+'.':R.v===p.id?(R.how==='willing'?'Goes to '+T.name+' of '+Doings.his(p)+' own will.':'Is being taken to '+T.name+'.'):R.save===p.id?'Follows them in secret, to bring someone back.':{goods:'Carries food to '+T.name+', and is hungry.',worship:'Leads the chosen one to the stone of '+T.name+'.',gold:'Carries gold to '+T.name+', so that '+Doings.his(p)+' home will not burn.',cattle:'Takes a beast to '+T.name+'.',relic:'Carries a treasure to '+T.name+'.',word:'Wants to hear what '+T.name+' has to say.'}[R.k]}});
Doings.add('kneel',{name:'Before the stone of the dragon',commit:3,sit:1,work(p){if(p.stT>3)Folk.done(p)},why:()=>'Waits for wings.'});
Doings.add('lielow',{name:'Lying low',commit:6,sit:1,work(p,t){const T=p.lowT&&Appease.beast(p.lowT);if(!T||T.z<.4&&T.st!=='land'||p.stT>DAY*.5){p.lowT=0;Folk.done(p)}},why:()=>'No light, no sound: its shadow is over the houses.'});
Doings.drive((p,t,c)=>{if(!p.apx)return false;const R=Appease.runs.find(r=>r.id===p.apx);if(!R||!t||t.id!==R.t||p.war||p.hp<.15){p.apx=0;return false}if(p.thirst>.8||p.hunger>.9)return false;const saver=p.id===R.save,v=R.v&&Folk.byId.get(R.v),i=Math.max(0,R.F.indexOf(p.id));
  if(R.st==='back'&&!saver){if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<6){p.apx=0;p.carry=0;return false}Folk.set(p,'offer',t.camp.x+Math.cos(i*2)*1.4,t.camp.y+Math.sin(i*2),0);return true}
  if(saver){if(!v){p.apx=0;return false}Folk.set(p,'offer',v.x,v.y,p.energy>.2?1:0);return true}
  if(R.st==='go'){const L=i?Folk.byId.get(R.F[0]):null,d=Math.hypot(p.x-R.x,p.y-R.y);if(L&&!L.dead&&L.apx===R.id&&d>5){/* in a line behind the first */const k=.75*i,dx=L.x-R.x,dy=L.y-R.y,q=Math.hypot(dx,dy)||1,x=L.x+dx/q*k,y=L.y+dy/q*k;if(Folk.ok(x,y)){Folk.set(p,'offer',x,y,Math.hypot(p.x-x,p.y-y)>3?1:0);return true}}
    /* the first waits for those who fall behind */if(!i&&d>5){const far=Appease.who(R).some(o=>Math.hypot(o.x-p.x,o.y-p.y)>7&&Math.hypot(o.x-p.x,o.y-p.y)<30);if(far&&p.stT<9){Folk.set(p,'kneel');return true}}}
  const n=Math.max(1,R.F.length-1),a=.5+(i-.5)/n*2.2,back=R.st==='call'&&R.k!=='word'||R.st==='rite'&&W.time-R.rt>8?1:0,r=p.id===R.v?.55:R.st==='call'&&R.k!=='word'?3.6:1.5+(i%2)*.35;let x=R.x+(p.id===R.v?0:Math.cos(a)*r),y=R.y+(p.id===R.v?.55:Math.sin(a)*r*.85+.25);if(!Folk.ok(x,y)){x=R.x;y=R.y+.8}
  if(Math.hypot(p.x-x,p.y-y)>.7){Folk.set(p,'offer',x,y,back);return true}p.face=(R.x-p.x)-(R.y-p.y)>0?1:-1;if(R.st!=='go'){if(p.state!=='kneel')Folk.set(p,'kneel')}else Folk.set(p,'offer',x,y,0);return true});
/* lying low while its shadow is near */
Doings.drive((p,t)=>{if(p.lowT){if(p.state==='lielow')return true;p.lowT=0}if(!t||!Appease.hid(t)||p.war||p.age<4||p.inside)return false;const P=Appease.P[t.id],T=Appease.beast(P.b);if(!T||T.z<.6||T.prey!==t.id&&Math.hypot(T.x-t.camp.x,T.y-t.camp.y)>14)return false;const s=Doings.spot(t.camp.x,t.camp.y,7,13);if(!s)return false;p.lowT=T.id;p.commit=0;Folk.set(p,'lielow',s[0],s[1],1);return true});
/* what the other systems have to know of it */
{const F=Doings.free;Doings.free=function(p){return F.call(this,p)&&!p.apx};
 const D=Titans.dragon;Titans.dragon=function(T,dt,slow){if(T.st==='claim'){Appease.claim(T,dt,slow);return}return D.call(this,T,dt,slow)};
 const G=Titans.deal;Titans.deal=function(T,t){Appease.hear(T,t);if(T.owed)delete T.owed[t.id];T.set=0;const P=Appease.P[t.id];if(P&&P.b===T.id){if(P.k==='hide'&&Math.random()<.5)return;if(P.run)return;P.not[P.k]=W.time+YEAR*2}T.seen[t.id]=T.seen[t.id]||W.time;Appease.choose(t,T,'After the fire:')||G.call(this,T,t)};
 const K=Titans.die;Titans.die=function(T,p){const L=Appease.list(T),r=K.call(this,T,p);if(T.k==='dragon')for(const{t,P}of L){const y=Math.round((W.time-P.since)/YEAR);if(P.k==='worship'){if(t.faith)t.faith.dev*=.8;Folk.event(t,'Their god had a body, and it is dead. '+(P.given.length?'At '+t.camp.name+' they read out the names: '+P.given.slice(-6).map(g=>g[0]).join(', ')+'.':'The '+t.name+' do not know whom to pray to.'),'faith')}else if(APPEASE[P.k].every&&P.n)Folk.event(t,'For the first time in '+Math.max(1,y)+(y>1?' years':' year')+' the '+t.name+' owe no one anything.','fame');for(const R of Appease.runs.filter(R=>R.t===t.id)){R.st='back';R.rt=W.time}delete Appease.P[t.id]}return r}}
DV.on('worldReset',()=>Appease.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Appease.qa+=sd;if(Appease.qa>=.5){Appease.qa=0;if(Appease.runs.length)Appease.tick()}Appease.acc+=sd;if(Appease.acc>=DAY){Appease.acc=0;if(Titans.list.length||Object.keys(Appease.P).length)Appease.daily()}});

;
