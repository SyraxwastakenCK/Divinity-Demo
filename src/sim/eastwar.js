/* ---- src/sim/eastwar.js ---- */
'use strict';
/* ===== Kings, guards, samurai and ninjas of the medieval east =====
   Only among the peoples of the east (East.is) from the Early Medieval age on. Everything goes through what was there before: soldiers (military.js), the guard of the crown (royals.js),
   schemes (intrigue.js), fires (disaster.js), explorers (explore.js), classes (society.js), battles (war.js).
   The crown     a ruler of at least SMALL people and the one they are married to have a guard like the crowned of the desert: two each (the second pair from TWO people on). A king of the east
                 does not ride out with the army and does not stand in the line. He steps back behind his guard and draws his own sword only in the last need (crit): nobody of the guard
                 stands near him any more, he is hurt and the enemy is within arm's reach, or no defender is left.
   Samurai       (p.sam) not guards but the best of the army: the soldiers with the longest service behind them, about one in six. Each is worth nearly half as much again as another soldier.
                 One who has served long gets fields of their own and is counted among the landed (society.js); in times of peace some go out alone, for a day or to see the world.
   Ninja         (p.nin) very few, and nobody in the village knows it. They serve whoever pays: rulers of their own or of another people, and schemers (Intrigue): to kill, or to set fire to a
                 store or a barracks. They walk there themselves, wait in hiding for the night, and whoever is awake near by may see them. They are faster than every unit of every army.
     job         p.nin.job {k kill|burn|roam, by employer, to victim people, q person, b building, s scheme, x,y, stage go|lurk|in|act|out|back, t0, seen}
   Nothing is stored beside p.sam, p.nin, t.ninAt and t.samAt. */
const EastWar={off:0,SMALL:14,TWO:26,acc:0,tick:0,stats:{sam:0,nin:0,kills:0,burns:0,fails:0,seen:0,crit:0,roads:0,lands:0},
  land(t){return!!t&&!this.off&&(t.era||1)>=3&&East.is(t)},
  reset(){this.acc=0;this.tick=0;this.stats={sam:0,nin:0,kills:0,burns:0,fails:0,seen:0,crit:0,roads:0,lands:0}},
  /* ---------- the crown ---------- */
  pair(t){const c=Folk.byId.get(t.chief);if(!c||c.dead||c.tribe!==t.id||c.age<16||t.members.size<this.SMALL)return[];const m=Folk.byId.get(c.partner);return m&&!m.dead&&m.tribe===t.id&&m.age>=16&&m.sex!==c.sex?[c,m]:[c]},
  crown(p){const t=Folk.tribes.get(p.tribe);return this.land(t)&&this.pair(t).includes(p)},
  /* the guards who can still fight and are near enough */
  up(r,d){return Royals.guards(r).filter(g=>g.hp>.34&&g.state!=='sleep'&&!g.inside&&Math.hypot(g.x-r.x,g.y-r.y)<(d||6))},
  /* the last need: z is whoever threatens, d how far */
  crit(r,d,left){return r.hp<.55&&d<1.6||r.hp<.4&&d<3||left===0&&d<9||!this.up(r,5).length&&d<3.2},
  /* beasts and murderers, outside a war */
  drive(p,t){if(p.rg){/* whoever raises a hand against the one they guard has to do with them */const r=Folk.byId.get(p.rg);if(!r||r.dead||!this.land(t)||p.war||p.jail||p.ship)return false;const a=p.hp>.3&&this.foe(r);if(!a){if(p.stand){p.stand=0;Folk.done(p)}return false}if(!Doings.free(p))return false;/* they put themselves between: the blow meant for the crown has to go through them */if(a.stand===r.id&&Math.hypot(a.x-p.x,a.y-p.y)<1.9)a.stand=p.id;p.stand=a.id;p.standT=W.time;p.inside=0;if(r.stand===a.id&&!this.crit(r,Math.hypot(a.x-r.x,a.y-r.y)))r.stand=0;if(p.state!=='stand')Folk.set(p,'stand',a.x,a.y,1);return true}
    if(p.id!==t.chief||!this.land(t)||p.war||p.led||!Royals.is(p))return false;
    const a=this.foe(p),z=a||Folk.danger(p);if(!z){if(p.state==='defend'&&p.stT>2)Folk.done(p);return false}const d=Math.hypot(z.x-p.x,z.y-p.y);if(d>7)return false;
    if(this.crit(p,d)){if(!p.critT||W.time-p.critT>DAY){p.critT=W.time;this.stats.crit++;Folk.note(p,'Had to draw the sword with their own hand')}p.inside=0;if(a){p.stand=a.id;p.standT=W.time;if(p.state!=='stand')Folk.set(p,'stand',a.x,a.y,1);return true}if(p.state!=='defend'){Folk.set(p,'defend',z.x,z.y,1);p.tgt=z.id}return true}
    /* behind the guards, home if that is not past the danger */p.stand=0;if(p.state==='flee'&&p.stT<1.5)return true;const b=Royals.home(p),h=b&&Settle.door(b),l=d||1;let x=p.x+(p.x-z.x)/l*4,y=p.y+(p.y-z.y)/l*4;if(h&&Math.hypot(h[0]-z.x,h[1]-z.y)>d+.5){x=h[0]+.2;y=h[1]+.2;if(Math.hypot(x-p.x,y-p.y)<.9){Folk.set(p,'hide',p.x,p.y);p.inside=b.id;return true}}if(!Folk.ok(x,y)){x=t.camp.x;y=t.camp.y}Folk.set(p,'flee',x,y,1);return true},
  foe(r){const G=Royals.guards(r).map(g=>g.id);let a=null,bd=7;Folk.near(r,7,q=>{if((q.stand===r.id||q.stand&&G.includes(q.stand)&&!q.rg)&&!q.dead&&q.hp>.28&&!q.led){const d=Math.hypot(q.x-r.x,q.y-r.y);if(d<bd){bd=d;a=q}}});return a},
  /* a battle at home: the king stays behind; his guard leaves him only as far as the enemy comes near */
  battle(B,dt){const d=Folk.tribes.get(B.def);if(!this.land(d)||!(B.phase==='fight'||B.phase==='siege'))return;const R=this.pair(d);if(!R.length)return;const A=B.F.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.war&&q.war.B===B&&q.war.side==='att'&&q.war.stage!=='flee');
    let left=0;for(const i of B.D){const q=Folk.byId.get(i);if(q&&!q.dead&&q.war&&q.war.B===B&&q.war.stage!=='flee'&&!q.war.own)left++}
    for(const r of R){const G=Royals.guards(r);let near=null,nd=1e9;for(const a of A){const k=Math.hypot(a.x-r.x,a.y-r.y);if(k<nd){nd=k;near=a}}
      for(const g of G){if(!g.war)continue;if(g.war.B!==B||g.ship)continue;if(near&&nd<(g.war.own?8:5.5)&&g.hp>Military.nerve(g))this.join(g,B,r);else if(g.war.own&&g.war.side==='def')this.fall(g,B)}
      if(r!==R[0]||r.sex!=='M'||!r.war||r.war.B!==B)continue;const c=near&&this.crit(r,nd,left);if(c&&r.hp>.2){if(!r.war.crit){r.war.crit=1;this.stats.crit++;if(!B.kingT){B.kingT=W.time;Folk.event(d,r.name+', '+Royals.title(r)+' of the '+d.name+', drew the sword himself: '+(left?'the enemy had come through to him.':'nobody else was left to hold '+d.camp.name+'.'),'war')}}this.join(r,B,r)}
      else if(r.war.own&&r.war.side==='def'&&(!near||nd>4.5))this.fall(r,B)}},
  join(p,B,r){const w=p.war;if(w.own&&w.side==='def')return;w.side='def';w.own=r.id;w.stage='';w.tg=0;B.H.delete(p.id);B.D.add(p.id);p.inside=0;Folk.done(p)},
  fall(p,B){const w=p.war;w.side='hide';w.own=0;w.crit=0;w.tg=0;B.D.delete(p.id);B.H.add(p.id);const b=p.home&&Settle.byId.get(p.home),h=b?Settle.door(b):[p.x,p.y];Folk.set(p,'hide',h[0],h[1]+.3)},
  /* the blows of those who stand before the king: they do not run after anybody */
  hold(p,B,foes,own,enemy,dt){const w=p.war,r=Folk.byId.get(w.own)||p;p.hunger=Math.min(p.hunger,.6);p.thirst=Math.min(p.thirst,.6);let tg=null,bd=1e9;for(const q of foes){const d=Math.hypot(q.x-p.x,q.y-p.y);if(Math.hypot(q.x-r.x,q.y-r.y)<(p===r&&!p.war.last?9:6.5)&&d<bd){bd=d;tg=q}}
    if(!tg){if(p!==r&&Math.hypot(p.x-r.x,p.y-r.y)>1.6)Folk.set(p,'fight',r.x+(p.rgj?.8:-.8),r.y-.1);else if(p.state!=='fight')Folk.set(p,'fight',p.x,p.y);return}
    if(bd>1.1){if(p.state!=='fight'||Math.hypot(p.tx-tg.x,p.ty-tg.y)>.6){Folk.set(p,'fight',tg.x,tg.y);p.run=bd>2.5?1:0}return}p.tx=p.x;p.ty=p.y;p.face=(tg.x-tg.y)<(p.x-p.y)?1:-1;if(p.cool>0)return;p.cool=1.4+Math.random()*.9;p.lunge=.35;p.atk='melee';p.atkT=W.time;
    const bl=Military.blow(p,tg,0);if(Math.random()>.45+p.skill.hunt*.3-(tg.trait.brave-.5)*.1+bl[0])return;const dmg=(.21+p.skill.hunt*.14)*bl[1];tg.hp-=dmg;tg.bleed=(tg.bleed||0)+dmg*.4;tg.hit=.35;tg.think=0;if(typeof FX!=='undefined'&&FX.blood)FX.blood(tg.x,tg.y,[tg.x-p.x,tg.y-p.y],4);
    if(tg.hp<=0){B.dead.att++;p.kills=(p.kills||0)+1;Folk.die(tg,'killed attacking '+own.camp.name,p)}},
  /* ---------- samurai ---------- */
  worth(p){const s=p.sol;return(s.xp||0)*2+(s.rank||0)*.35+(s.fights||0)*.12+(s.dr||0)*.6+p.trait.brave*.5+(p.trait.diligence||.5)*.3+(s.full?.5:0)},
  samurai(t,M){const S=M.filter(p=>p.sol),H=M.filter(p=>p.sam),n=Math.min(12,Math.round(S.length/6+.15));if(H.length>=n||W.time<(t.samAt||0))return;
    const L=S.filter(p=>!p.sam&&!p.nin&&!p.rg&&!p.nb&&p.sex==='M'&&p.age>=20&&p.age<54&&p.hp>.6&&p.id!==t.chief&&!p.thrall&&!p.slv&&!p.sick&&W.time-(p.sol.since||0)>(H.length?YEAR*.6:DAY)).sort((a,b)=>this.worth(b)-this.worth(a)),p=L[0];if(!p||this.worth(p)<(H.length?1.5:1))return;t.samAt=W.time+DAY*(H.length?4:1.5);
    p.sam={since:W.time,land:0,ways:0};this.stats.sam++;const o=p.sol;o.mor=Math.min(1,(o.mor||.5)+.1);Psyche.fame(p,.12,'being named a samurai');Folk.note(p,'Was named a samurai of the '+t.name);if(!H.length)Folk.event(t,p.name+' was named a samurai of the '+t.name+', the first to bear the two swords for '+t.camp.name+'.','war')},
  /* fields for long service; where nobody owns land there is none to give */
  grant(t,M){if(!t.landed||Math.random()>.05)return;const p=M.filter(p=>p.sam&&!p.sam.land&&W.time-p.sam.since>YEAR*1.5&&p.home).sort((a,b)=>a.sam.since-b.sam.since)[0],b=p&&Settle.byId.get(p.home),h=b&&b.hh;if(!h)return;const F=Settle.of(t).filter(f=>f.kind==='field'&&f.done&&!f.gone),c={};for(const f of F)if(f.ld)c[f.ld]=(c[f.ld]||0)+1;const big=F.filter(f=>!f.ld||f.ld!==h.id&&c[f.ld]>=3).sort((x,y)=>(y.ld?c[y.ld]:99)-(x.ld?c[x.ld]:99)).slice(0,2);if(!big.length)return;
    for(const f of big)f.ld=h.id;h.land=(h.land||0)+big.length;p.sam.land=W.time;this.stats.lands++;Folk.note(p,'Was given land for long service');Folk.event(t,p.name+' was given '+(big.length>1?'two fields':'a field')+' at '+t.camp.name+' for long service with the sword, and sits among the landed now.','society')},
  /* alone into the world: a real explorer (explore.js), who comes home and tells of it */
  road(t,M){if(t.members.size<20||Math.random()>.035||War.list.some(w=>!w.over&&(w.a===t.id||w.b===t.id))||M.some(p=>p.sam&&p.trip))return;const p=Doings.pick(M.filter(p=>p.sam&&Doings.free(p)&&!p.sick&&p.age<50&&p.hp>.75&&p.hunger<.6&&!/^(marshal)$/.test((t.council||{}).marshal===p.id?'marshal':'')));if(!p||typeof Explore==='undefined')return;const g=Explore.aim(t,t.camp.x,t.camp.y,Explore.range(t)*(.6+Math.random()*.4));if(!g)return;
    Journey.start(p,t,'explore',g[0],g[1],{legs:2+Math.floor(Math.random()*3),n:0,found:[],prov:3.4,seen0:t.seen||0,solo:1});p.inside=0;p.sam.ways=(p.sam.ways||0)+1;this.stats.roads++;Folk.note(p,'Set out alone, with two swords and a bag of rice');Doings.say(t,'samroad',YEAR*2,p.name+', a samurai of the '+t.name+', set out alone to see the world.','discovery')},
  /* ---------- ninjas ---------- */
  ninjas(t,M){const H=M.filter(p=>p.nin),n=t.members.size<(Shadow.off?24:18)?0:1+(t.members.size>=60)+(t.members.size>=120);if(H.length>=n||W.time<(t.ninAt||0))return;
    const L=M.filter(p=>!p.nin&&!p.sam&&!p.rg&&!p.nb&&!(p.sol&&p.sol.full)&&p.age>=16&&p.age<33&&p.hp>.75&&!p.preg&&!p.sick&&!p.thrall&&!p.slv&&!p.chain&&!p.novice&&p.id!==t.chief&&p.id!==t.shaman&&!this.pair(t).includes(p)&&!/^(priest|shaman|elder)$/.test(p.role)&&Doings.free(p)),v=p=>(p.trait.tact||.5)+(p.trait.curiosity||.5)*.4+p.trait.brave*.5+p.skill.hunt*.4-p.age*.006,p=L.sort((a,b)=>v(b)-v(a))[0];t.ninAt=W.time+DAY*(4+Math.random()*4);if(!p)return;
    if(p.sol)Military.discharge(t,p,'');p.nin={since:W.time,next:W.time+DAY*(1+Math.random()*2),done:0};this.stats.nin++;Folk.note(p,'Learned to walk without a sound. Nobody at home knows');Doings.say(t,'ninja',YEAR*12,'At '+t.camp.name+' they tell in whispers of people who go over the roofs at night and can be hired.','culture')},
  /* do they wear the black cloth just now */
  masked(p){return!!p.nin&&(!!p.nin.job||p.state==='kata'&&!p.sam)},
  /* who could do it for t against o: of their own, or of another people of the east near by that is no friend of o */
  forHire(t,o){let best=null,bs=1e9;for(const x of Folk.tribes.values()){if(x.gone||x===o||!this.land(x))continue;const own=x===t,d=Math.hypot(x.camp.x-t.camp.x,x.camp.y-t.camp.y);if(!own&&(d>(Shadow.off?90:125)||War.at(x,t)||Statecraft.rel(x,t)<-20||Statecraft.rel(x,o)>45)||!Way.joined(x.camp.x,x.camp.y,o.camp.x,o.camp.y))continue;const price=own?1:2.2;if((t.treasury||0)<price)continue;for(const i of x.members){const p=Folk.byId.get(i);if(!p||!p.nin||p.nin.job||W.time<p.nin.next||!Doings.free(p)||p.hp<.75||p.sick||p.preg||p.age>50)continue;const s=(own?0:30)+d*.3-(p.nin.done||0)*3;if(s<bs){bs=s;best={p,x,price}}}}return best},
  send(H,t,o,J){const p=H.p,x=H.x;if(x!==t||H.price){t.treasury=Math.max(0,(t.treasury||0)-H.price);const b=p.home&&Settle.byId.get(p.home);if(b&&b.hh)b.hh.w=Math.min(10,(b.hh.w||0)+H.price*.5);else x.treasury=(x.treasury||0)+H.price*.5}
    p.nin.job=Object.assign({by:t.id,to:o.id,stage:'go',t0:W.time,bag:3.2,skin:2.4,kun:7,seen:0},J);p.inside=0;p.carry=0;Folk.done(p);Folk.note(p,x===t?'Was sent out by night':'Took the silver of the '+t.name+' and set out');return p},
  /* once a day: rulers who would rather pay than march */
  order(t){if(W.time<(t.ninNx||0)||t.moving||t.members.size<16)return;const c=Folk.byId.get(t.chief);if(!c||c.dead)return;const k=c.trait.kind||.5;if(k>.78)return;
    for(const o of Folk.tribes.values()){if(o===t||o.gone||o.moving||o.members.size<12||o.camp&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)>(Shadow.off?100:130))continue;const war=War.at(t,o),r=Statecraft.rel(t,o);const sly=!Shadow.off;/* an enemy, a rival; and with the finer craft also a neighbour nobody calls a friend, for the chest, the packs and the whispers alone */if(!war&&r>(sly?22:-50)||Math.random()>(war?sly?.14:.09:r>-22?.009:r>-50?.035:sly?.05:.02)*(1.35-k))continue;const H=this.forHire(t,o);if(!H)continue;const Z=sly&&Shadow.pick(t,o,war);if(Z){this.send(H,t,o,Z);t.ninNx=W.time+YEAR*(.5+Math.random()*1.1);return}if(!war&&r>(sly?-22:-50))continue;
      if((war||r<-50)&&Math.random()<(war?.35:.2)+(.4-k)*.3){const v=Folk.byId.get(o.chief);if(!v||Intrigue.of(c))continue;const s=Intrigue.begin(c,v,'realm',t);s.how='ninja';s.nin=H.p.id;this.send(H,t,o,{k:'kill',q:v.id,s:s.id})}
      else{const b=this.prey(o);if(!b)continue;this.send(H,t,o,{k:'burn',b:b.id})}t.ninNx=W.time+YEAR*(.7+Math.random()*1.4);return}},
  /* what hurts most when it burns */
  prey(o){const v=b=>{const c=(Settle.def(b)||{}).cat;return(c==='storage'?3:c==='military'?2:c==='workshop'?1:0)*(Disaster.flam(b)+.25)*(.7+Math.random()*.6)};return Settle.of(o).filter(b=>b.done&&!b.gone&&!b.abandoned&&!(b.blaze>0)&&!b.pier&&!/^(field|midden|well)$/.test(b.kind)&&v(b)>.3).sort((a,b)=>v(b)-v(a))[0]||null},
  /* a scheme that has ripened: whoever can pay does not use the knife himself */
  hire(s,t,p,q){const v=Folk.tribes.get(q.tribe)||t;if((t.era||1)<3||!v.camp)return false;const b=p.home&&Settle.byId.get(p.home),w=s.why==='realm'?t.treasury||0:b&&b.hh?b.hh.w||0:0;if(w<2.4)return false;const was=t.treasury;t.treasury=Math.max(was||0,9);const H=this.forHire(t,s.why==='realm'?v:{camp:v.camp,id:-1});t.treasury=was;if(!H||H.p.id===p.id||H.p.id===q.id||Folk.kin(H.p,q)||Math.random()<.35)return false;
    if(s.why!=='realm'){b.hh.w-=1.6;H.price=0}s.nin=H.p.id;s.how='ninja';this.send(H,t,v,{k:'kill',q:q.id,s:s.id});return true},
  end(p,why){const J=p.nin.job;if(!J)return;p.nin.job=null;p.nin.next=W.time+DAY*(J.k==='roam'?2+Math.random()*3:5+Math.random()*6);p.trick=null;if(p.state==='shadow'||p.state==='lurkn')Folk.done(p);if(J.s&&!J.done){const s=Intrigue.list.find(x=>x.id===J.s&&!x.over);if(s){s.nin=0;s.prog=.55;if(s.how==='ninja')s.how='knife'}}},
  /* where it is to be done */
  mark(J){if(J.k==='burn'){const b=Settle.byId.get(J.b);return b&&!b.gone&&!b.abandoned?Settle.door(b).concat(b):null}if(J.k==='kill'){const q=Folk.byId.get(J.q);if(!q||q.dead||q.ship||q.war)return null;const b=q.inside>0&&Settle.byId.get(q.inside);if(b){const d=Settle.door(b);return[d[0],d[1],b,q]}return[q.x,q.y,null,q]}return[J.x,J.y,null]},
  /* whoever is awake near by may see them: the guard at the gate more easily than a sleepy neighbour */
  watchers(p,o,r){const L=[];Folk.near(p,r||6,q=>{if(q!==p&&!q.dead&&q.tribe===o&&q.age>=14&&q.state!=='sleep'&&!q.inside&&q.hp>.3)L.push(q)});return L},
  eye(q){return q.rg||q.sol&&Military.DUTY.test(q.state)?.2:q.sol?.1:.055},
  spotted(p,J){const L=this.watchers(p,J.to);let c=1;for(const q of L)c*=1-this.eye(q);const A=(typeof Pets!=='undefined'&&Pets.near)?0:0;return Math.random()<Math.min(.85,(1-c)+.05+A)*(1.15-(p.trait.tact||.5)*.6)*(W.time-J.t0>DAY*6?1.1:1)?L:null},
  alarm(p,J,L){const o=Folk.tribes.get(J.to);J.seen=1;this.stats.seen++;let n=0;for(const q of L.sort((a,b)=>this.eye(b)-this.eye(a)).concat(this.near(p,o))){if(n>=5||q.stand||!Doings.free(q)||q.age<16||q.age>58||q.hp<.5)continue;q.inside=0;q.stand=p.id;q.standT=W.time;Folk.done(q);q.commit=0;n++}if(o)Doings.say(o,'ninseen',DAY*6,'A cry in the night at '+o.camp.name+': someone in black had been seen on the roofs!','justice')},
  near(p,o){const L=[];if(o)Folk.near(p,9,q=>{if(q.tribe===o.id&&!q.dead&&(q.sol||q.rg||q.trait.brave>.6)&&q.age>=16)L.push(q)});return L},
  trick(p,k){p.trick={k,at:W.time}},
  smoke(p){if(typeof FX==='undefined'||!FX.near(p.x,p.y))return;for(let k=0;k<9;k++){const a=k*.7;FX.puff(p.x+Math.cos(a)*.15,p.y+Math.sin(a)*.15,.25+k*.05,{vx:Math.cos(a)*.5,vy:Math.sin(a)*.5,r:.2,grow:2.2,life:1.5,a:.55,tone:'dust',vh:.25})}},
  kunai(p,q){p.cool=1.1+Math.random()*.4;p.atk='throw';p.atkT=W.time;p.face=(q.x-q.y)<(p.x-p.y)?1:-1;const d=Math.hypot(q.x-p.x,q.y-p.y),B=Military.blow(p,q,1),hit=Math.random()<.55+p.skill.hunt*.25-d*.05+B[0]*.5;PeopleArt.spear(p.x,p.y,q.x,q.y,hit,1);if(!hit)return;const v=(.07+Math.random()*.1)*B[1];q.hp-=v;q.bleed=(q.bleed||0)+v*.5;q.hit=.35;q.limp=W.time+8;q.hurtBy='killed by a throwing knife';Psyche.feel(q,'fear',.2);if(q.hp<=0)Folk.die(q,'killed by a throwing knife',p)},
  /* everything a ninja does while there is a job */
  work(p,t,c){const N=p.nin,J=N.job;if(!J)return false;if(p.war||p.jail||p.ship||p.trap){if(p.jail)this.end(p);return false}const o=Folk.tribes.get(J.to),T=W.time;
    /* bag and skin */if(Eco.atWater(Folk.idx(p))){J.skin=2.4;p.thirst=Math.min(p.thirst,.05)}else if(p.thirst>.45&&J.skin>0){const k=Math.min(J.skin,p.thirst-.08);J.skin-=k;p.thirst-=k}if(p.hunger>.45&&J.bag>0){const k=Math.min(J.bag,p.hunger-.08);J.bag-=k;p.hunger-=k}p.warmth=Math.max(p.warmth,.45);if(p.thirst>.72||p.hunger>.85)return false;
    /* whoever has caught up */let foe=null,fd=5;Folk.near(p,5,q=>{if(q.stand===p.id&&!q.dead&&q.hp>.28){const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<fd){fd=d;foe=q}}});p.stand=0;
    if(foe&&J.stage!=='out'&&J.stage!=='back'&&J.stage!=='act'){J.seen=J.seen||1;this.flee(p,J,foe)}
    if(foe&&p.cool<=0){if(fd<1.2){if(Math.random()<.4)this.trick(p,Math.random()<.5?'roll':'flip');else Outlaws.strike(p,foe,'killed by someone in black')}else if(fd>1.5&&J.kun>0&&Math.random()<.5){J.kun--;this.kunai(p,foe);return true}}
    const beast=Folk.danger(p);if(beast&&Math.hypot(beast.x-p.x,beast.y-p.y)<2.4&&J.stage!=='act')return false;
    const go=(x,y,run)=>{if(p.state!=='shadow'||Math.hypot(p.tx-x,p.ty-y)>1||!p.moving&&p.stT>3)Folk.set(p,'shadow',x,y,run);p.run=run?1:0;return true},X=J.stage==='back'?null:this.mark(J);
    if(J.stage!=='back'&&J.stage!=='out'&&(!X||T-J.t0>DAY*(J.k==='roam'?3:11)||p.hp<.4||J.k!=='roam'&&(!o||o.gone||t.id!==J.by&&War.at(t,Folk.tribes.get(J.by)||t))))J.stage='back';
    /* the finer craft: other clothes, doubt, roofs, water, caravans (shadow.js) */if(X&&J.k!=='roam'&&J.stage!=='back'&&J.stage!=='out'&&J.stage!=='act'&&!Shadow.off){const z=Shadow.turn(p,t,c,J,X,go,o);if(z!==undefined)return z}
    if(J.stage==='go'){/* long ways: by day a few hours of sleep under a bush */if(p.energy<.28||p.state==='sleep'&&p.energy<.8){if(p.state!=='sleep'){Folk.set(p,'sleep');p.biv=1}return true}const d=Math.hypot(X[0]-p.x,X[1]-p.y);if(J.k==='roam'){if(d<1.8){J.stage='stay';J.at=T;return true}return go(X[0],X[1],0)}
      if(!J.hx||J.try>6){const s=Doings.spot(X[0],X[1],Shadow.off?9:7.5,Shadow.off?13:10.5);if(s&&Eco.region(s[0],s[1])===Eco.region(p.x,p.y)||s&&Way.joined(p.x,p.y,s[0],s[1])){J.hx=s[0];J.hy=s[1];J.try=0}else if((J.no=(J.no||0)+1)>20){J.stage='back';return true}else return true}
      if(Math.hypot(J.hx-p.x,J.hy-p.y)<1.4){J.stage='lurk';J.at=T;return true}if(J.px!=null&&Math.hypot(p.x-J.px,p.y-J.py)<.3)J.try=(J.try||0)+1;else J.try=0;J.px=p.x;J.py=p.y;return go(J.hx,J.hy,1)}
    if(J.stage==='stay'){if(T-J.at>DAY*.45||c.storm){J.stage='back';return true}if(c.night&&p.energy<.5||p.state==='sleep'&&p.energy<.9){if(p.state!=='sleep'){Folk.set(p,'sleep');p.biv=1}return true}if(p.state!=='kata')Folk.set(p,'kata',p.x,p.y);return true}
    if(J.stage==='lurk'){if(c.hr>=22.8||c.hr<3.6){if(J.k==='kill'&&X[3]&&X[3].state!=='sleep'&&!X[3].inside&&T-J.at<DAY*3&&Math.random()<.9)return this.wait(p);J.stage='in';return true}if(T-J.at>DAY*4){J.stage='back';return true}p.energy=Math.min(1,p.energy+.01);return this.wait(p)}
    if(J.stage==='in'){const d=Math.hypot(X[0]-p.x,X[1]-p.y);if(!J.eye&&d<4.5){J.eye=1;const L=this.spotted(p,J);if(L){this.alarm(p,J,L);/* the bold go on all the same */if(p.trait.brave<.62||L.length>2||Math.random()<.5){this.flee(p,J,L[0]||{x:X[0],y:X[1]});return true}}}
      if(d<1.1||d<2.8&&!p.moving&&p.state==='shadow'&&p.stT>.8){J.stage='act';J.at=T;p.inside=0;Folk.set(p,'lurkn',p.x,p.y);if(J.k==='kill'&&X[2]){p.inside=X[2].id}return true}if(J.ia==null)J.ia=T;if(T-J.ia>DAY*.45){J.stage='back';return true}return go(X[0],X[1],1)}
    if(J.stage==='act'){if(T-J.at<(J.k==='burn'?2:2.6))return true;this.act(p,t,o,J,X);return true}
    if(J.stage==='out'){if(Math.hypot(J.ox-p.x,J.oy-p.y)<2||T-J.at>DAY*.35){J.stage='back';return true}return go(J.ox,J.oy,1)}
    const C=t.camp,d=Math.hypot(C.x-p.x,C.y-p.y);if(d<5||T-J.t0>DAY*20){if(J.done)N.done=(N.done||0)+1;this.end(p);return false}if(p.energy<.22||p.state==='sleep'&&p.energy<.7){if(p.state!=='sleep'){Folk.set(p,'sleep');p.biv=1}return true}return go(C.x+(p.id%5-2)*.6,C.y+2,J.seen?1:0)},
  wait(p){if(p.state!=='lurkn')Folk.set(p,'lurkn',p.x,p.y);return true},
  flee(p,J,z){J.stage='out';J.at=W.time;let b=null,bs=-1e9;const C=(Folk.tribes.get(J.to)||{}).camp||p;for(let k=0;k<14;k++){const a=k/14*6.283,x=p.x+Math.cos(a)*15,y=p.y+Math.sin(a)*15;if(!Folk.ok(x,y))continue;const s=Math.hypot(x-z.x,y-z.y)+Math.hypot(x-C.x,y-C.y)+Math.random()*3;if(s>bs){bs=s;b=[x,y]}}b=b||[p.x,p.y];J.ox=b[0];J.oy=b[1];p.inside=0;this.smoke(p);this.trick(p,Math.random()<.5?'roll':'flip')},
  act(p,t,o,J,X){const em=Folk.tribes.get(J.by);p.inside=0;
    if(J.k==='burn'){const b=X[2];if(!b||!o){this.flee(p,J,p);return}J.done=1;b.blaze=Math.max(b.blaze||0,.4);b.arson=p.id;this.stats.burns++;const known=Math.random()<(J.seen?.55:.12);Folk.event(o,'In the night fire broke out in the '+Disaster.bname(b)+' of '+o.camp.name+'. It had been laid'+(known&&em?', and the trail led to the '+em.name+'.':'; by whom, nobody knows.'),'famine');if(known&&em){Migrate.rel(o,em,-26);Migrate.rel(em,o,-6)}Folk.note(p,'Set fire to the '+Disaster.bname(b)+' of '+o.camp.name);this.flee(p,J,b);return}
    const q=X[3],s=Intrigue.list.find(x=>x.id===J.s&&!x.over),by=s&&Folk.byId.get(s.by),G=q?this.watchers(q,J.to,3.5).filter(g=>g.rg||g.sol).length:0;if(!q||!s||!by){this.flee(p,J,p);return}
    /* the scheme itself decides what comes of it (Intrigue.strike); the hand is surer and leaves less behind */const T=by.trait,k=T.tact,h=s.help;T.tact=Math.max(.5,1.05+(p.trait.tact-.5)*.4-G*.35-(J.seen?.3:0));s.help=h.concat([p.id,p.id]);s.ninDone=1;const st=Folk.tribes.get(s.t);this.direct=1;try{Intrigue.strike(s,st||t,by,q)}finally{T.tact=k;s.help=h;this.direct=0}
    J.done=1;const ok=q.dead;if(ok){this.stats.kills++;p.kills=(p.kills||0)+1;Folk.note(p,'Was in the house of '+q.name+' by night');const qt=Folk.tribes.get(J.to);if(qt)Doings.say(qt,'ninkill',YEAR*3,'Not a door was broken and not a dog had barked. At '+qt.camp.name+' they say it was no common murderer.','justice')}else{this.stats.fails++;q.inside=0;const L=this.watchers(p,J.to,8);this.alarm(p,J,L)}this.flee(p,J,q)},
  /* nothing to do tonight: now and then out to the glade, to keep the hand in */
  loiter(p,t,c){const N=p.nin;if(!t||p.war||!Doings.free(p)||p.stand||W.time<(N.next||0)||c.storm||p.hunger>.5||p.thirst>.5||p.preg||p.energy<.55)return false;if(N.nx2&&W.time<N.nx2)return false;N.nx2=W.time+DAY*(.6+Math.random()*1.2);const far=Math.random()<.35,s=Doings.spot(t.camp.x,t.camp.y,far?14:8,far?28:13);if(!s||!Way.joined(p.x,p.y,s[0],s[1]))return false;N.job={k:'roam',by:t.id,to:0,x:s[0],y:s[1],stage:'go',t0:W.time,bag:1.5,skin:2.4,kun:7,seen:0};p.inside=0;return this.work(p,t,c)},
  /* faster than every unit of every army */
  top:0,
  pace(p){if(!this.top){let m=1;for(const k in UNITS){const U=UNITS[k];m=Math.max(m,U.cls==='cavalry'?(U.spd||1)/1.4*1.3:U.spd||1)}this.top=m*1.08}const J=p.nin.job;return J?J.stage==='stay'?1:J.stage==='go'||J.stage==='back'?Math.max(1.35,this.top*.92):this.top:p.war?this.top*.9:1},
  /* whoever is caught in black is asked who paid */
  fell(p,J){const o=Folk.tribes.get(J.to),e=Folk.tribes.get(J.by);this.end(p);if(J.k==='roam'||!o||!e||Math.hypot(p.x-o.camp.x,p.y-o.camp.y)>26)return;const told=Math.random()>.3+(p.trait.loyalty||.5)*.6;Folk.event(o,'Someone in black was killed at '+o.camp.name+(told?'. On the body was silver of the '+e.name+'.':'. No one knew the face under the cloth.'),'justice');if(told&&e!==o){Migrate.rel(o,e,-24);Migrate.rel(e,o,-5)}},
  daily(){for(const t of Folk.tribes.values()){if(t.gone)continue;if(!this.land(t)){if((t.era||1)>=3)this.order(t);continue}const M=Folk.member(t);if(!t.moving){this.samurai(t,M);this.grant(t,M);this.road(t,M);this.ninjas(t,M)}this.order(t)}},
  step(sd){this.acc+=sd;if(this.acc>=DAY){this.acc=0;this.daily()}this.tick+=sd;if(this.tick<1)return;this.tick=0;for(const t of Folk.tribes.values())if(!t.roy&&t.members.size>=this.SMALL&&this.land(t)&&!t.gone)Royals.watch(t)},
};
Doings.add('shadow',{name:'Moving unseen',commit:0,work(p){if(!p.nin||!p.nin.job||p.stT>90)Folk.done(p)},why:p=>p.nin&&p.nin.job?EastWar.why(p):''});
Doings.add('lurkn',{name:'Waiting in hiding',commit:0,sit:1,work(p){if(!p.nin||!p.nin.job||p.stT>60)Folk.done(p)},why:p=>EastWar.why(p)});
Doings.add('kata',{name:'Practising alone',commit:14,work(p,t,dt){if(!Folk.arrived(p,.6)){if(p.stT>40)Folk.done(p);return}if(typeof Leisure!=='undefined')Leisure.joy(p,dt*.01);if(p.sol)p.sol.dr=Math.min(1,(p.sol.dr||0)+dt*.0004);p.skill.hunt=Math.min(1,p.skill.hunt+dt*.0002);if(p.stT>26)Folk.done(p)},why:()=>'The same movement, a thousand times, until it no longer needs a thought.'});
EastWar.why=function(p){const J=p.nin&&p.nin.job;if(!J)return'';const o=Folk.tribes.get(J.to);return J.stage==='back'||J.stage==='out'?'Is on the way home, and was never here.':J.k==='roam'?'Goes alone, for the sake of going alone.':J.stage==='lurk'?'Waits until the last light is out.':J.k==='burn'?'Was paid for a fire at '+(o?o.camp.name:'a strange town')+'.':'Was paid for a death at '+(o?o.camp.name:'a strange town')+'.'};
/* ---------- where it meets the rest ---------- */
{const E=EastWar,L=t=>E.land(t);
 /* the crown of the east */
 const P=Royals.pair;Royals.pair=function(t){return t&&!t.nob&&L(t)?E.pair(t):P.apply(this,arguments)};
 const I=Royals.is;Royals.is=function(p){if(!p||p.dead||p.age<16)return false;const t=Folk.tribes.get(p.tribe);return t&&!t.nob&&L(t)?E.pair(t).includes(p):I.apply(this,arguments)};
 const H=Royals.home;Royals.home=function(p){const t=Folk.tribes.get(p.tribe);if(t&&!t.nob&&L(t)){const b=p.home&&Settle.byId.get(p.home);return b&&b.done&&!b.gone&&!b.abandoned?b:null}return H.apply(this,arguments)};
 const T2=Royals.two;Royals.two=function(t){return t.nob||!L(t)?T2.apply(this,arguments):t.members.size>=E.TWO};
 const F=Royals.fit;Royals.fit=function(p,t){return!p.sam&&!p.nin&&F.apply(this,arguments)};
 const DN=Royals.dine;Royals.dine=function(p,t,c){if(p.nb||!t||t.nob||!L(t))return DN.apply(this,arguments);if(p.id!==t.chief||p.hunger<.4||!this.is(p)||!Doings.free(p)||p.stand||c.storm||c.hr<6||c.hr>=21||t.store<Math.max(1,t.members.size*.2)||p.thirst>.6||t.moving||p.inside||p.led)return false;const b=this.home(p);if(!b||Math.hypot(b.x-p.x,b.y-p.y)>16||Folk.danger(p))return false;const s=this.throne(p,b);if(!s||Eco.region(s[0],s[1])!==Eco.region(p.x,p.y))return false;if(p.state==='throne')return true;Folk.set(p,'throne',s[0],s[1]);p.satT=0;return true};
 const ID=Royals.idea;Royals.idea=function(p,t,c){if(!p.nb&&t&&!t.nob&&L(t)&&(p.id!==t.chief&&Math.random()<.6||p.led||Math.random()<.25))return false;return ID.apply(this,arguments)};
 Doings.drives.unshift((p,t,c)=>{if(!t||E.off)return false;if(p.nin){if(p.nin.job){if(E.work(p,t,c))return true}else if(c.hr>18.5&&c.hr<23&&L(t)&&E.loiter(p,t,c))return true}return(p.rg||p.id===t.chief)&&E.drive(p,t,c)});
 /* a samurai begins the day with the sword; soldiers of the east sometimes do as they do */
 Doings.ideas.unshift((p,t,c)=>{if(!p.sam||!L(t)||c.hr<5.5||c.hr>10||c.storm||p.kataD===Math.floor(W.time/DAY)||p.hunger>.5||p.thirst>.5||Math.random()<.3)return false;p.kataD=Math.floor(W.time/DAY);const s=Doings.spot(t.camp.x,t.camp.y,5,10);if(!s||Eco.region(s[0],s[1])!==Eco.region(p.x,p.y))return false;Folk.set(p,'kata',s[0],s[1]);return true});
 const FR=Doings.free;Doings.free=function(p){return FR.apply(this,arguments)&&!(p.nin&&p.nin.job)};
 /* war */
 const A=War.able;War.able=function(p,t){if(t&&!t.nob&&(p.id===t.chief||p.rg)&&L(t))return false;if(p.nin&&p.nin.job&&p.nin.job.k!=='roam')return false;return A.apply(this,arguments)};
 const S=War.str;War.str=function(p,t){return S.apply(this,arguments)*(p.sam?1.45:p.nin?1.2:1)};
 const B=Military.blow;Military.blow=function(p,q,shot){const r=B.apply(this,arguments);if(p.sam){r[0]+=.1;r[1]*=1.22}else if(p.nin)r[0]+=.12;if(q.sam)r[1]*=.8;if(q.nin){r[0]-=.22;if(q.nin.job&&Math.random()<.35)E.trick(q,Math.random()<.5?'roll':'flip')}if((p.rg||q.rg)&&!p.nb){if(p.rg)r[1]*=1.12;if(q.rg)r[1]*=.86}return r};
 const G=War.fighter;War.fighter=function(p,B,foes,own,enemy,dt){if(p.war&&p.war.own&&p.war.side==='def'){if(p.hp<Military.nerve(p)*.7&&p.war.own!==p.id){p.war.own=0;return G.apply(this,arguments)}return E.hold(p,B,foes,own,enemy,dt)}return G.apply(this,arguments)};
 const W0=War.fight;War.fight=function(B,dt){if(!E.off&&B.rally)E.battle(B,dt);return W0.apply(this,arguments)};
 /* schemes that somebody else carries out */
 const ST=Intrigue.step;Intrigue.step=function(s){if(s.nin){const n=Folk.byId.get(s.nin);if(n&&!n.dead&&n.nin&&n.nin.job&&n.nin.job.s===s.id){const p=Folk.byId.get(s.by),q=Folk.byId.get(s.tg);if(p&&!p.dead&&q&&!q.dead)return}else s.nin=0}return ST.apply(this,arguments)};
 const SK=Intrigue.strike;Intrigue.strike=function(s,t,p,q){if(!E.direct&&!E.off&&!s.nin&&!s.ninDone&&E.hire(s,t,p,q))return;return SK.apply(this,arguments)};
 /* who they are to the others */
 const R=Society.raw;Society.raw=function(p,t,h){const c=R.apply(this,arguments);return p.sam&&p.sam.land&&/^(soldier|farmer|craft|labour|worker|poor|common)/.test(c)?'land':c};
 const K=Folk.die;Folk.die=function(p){const J=p&&!p.dead&&p.nin&&p.nin.job,cr=p&&!p.dead&&p.tribe&&!p.nb?Folk.tribes.get(p.tribe):null,roy=cr&&cr.roy&&!cr.nob&&(p.rg||cr.roy.g[p.id]),r=K.apply(this,arguments);if(p&&p.dead){if(J)E.fell(p,J);if(roy&&!cr.gone)cr.roy.soon=1}return r};
}
SAVE_MODS.EastWar=[()=>EastWar,'off SMALL TWO tick top direct'];
/* a samurai who falls in battle is written of */
DV.on('personDied',(p,cause)=>{if(!p.sam||EastWar.off||!/^killed (attack|defend)/.test(cause||''))return;const t=Folk.tribes.get(p.tribe);if(t)Doings.say(t,'samfell',YEAR*1.5,p.name+', a samurai of the '+t.name+', fell with the sword in hand.','war')});
DV.on('worldReset',()=>EastWar.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||EastWar.off)return;EastWar.step(sd)});
;
