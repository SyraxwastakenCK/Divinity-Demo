/* ---- src/sim/psyche.js ---- */
'use strict';
/* ===== The inner life of people =====
   Character     beside leadership, spirit, courage and kindness everyone has an ambition, a temper, curiosity, tact,
                 greed, generosity, loyalty and diligence of their own: half from the parents, half their own.
   Feelings      joy, grief, fear and anger rise with what happens to a person (a birth, a death, a victory, a theft,
                 hunger, plague) and fade with time. Together with a full belly, a roof, friends and wealth they make
                 up how content someone is.
   Bonds         people who live side by side come to like or dislike each other, by how alike they are, whose family
                 and faith they share, and what they did to each other. A friend's death is mourned, a rival is avoided,
                 and with a hot temper a quarrel comes to blows.
   Memories      the few things a person never forgets, good and bad; they weigh on their feelings for years.
   Aims          every grown person wants something from life: a family, mastery, wealth, a seat of power, glory, the
                 gods, far places, revenge or peace. It steers what they volunteer for, and reaching it is a joy.
   Name          deeds make a name (renown): it counts when a ruler is chosen, and the chronicle remembers it.
   All of it acts: the grieving do not work, the content work better, friends sit together, lovers are chosen by
   liking, the unhappy leave for a better place, the greedy and poor steal, the ambitious press claims.
   Nothing here is shown that the simulation does not use (Psyche.why explains a person's present choice). */
Object.assign(FOLK_STATE,{grieve:'Grieving',brawl:'Going to settle a quarrel',visit:'Visiting a friend'});
Object.assign(COMMIT,{grieve:16,brawl:14,visit:12});
const PSY_TRAITS={ambition:['ambitious','content with their lot'],temper:['hot-tempered','even-tempered'],curiosity:['curious','set in their ways'],tact:['tactful','blunt'],greed:['greedy','unworldly'],giving:['generous','self-seeking'],loyalty:['loyal','footloose'],diligence:['hard-working','easy-going']};
const PSY_GOALS={
  family:{name:'raise a family',w:p=>.8+p.trait.kind*.6,done:p=>p.kids.filter(k=>Folk.byId.has(k)).length>=3,joy:.4},
  mastery:{name:'become a master of their craft',w:p=>.4+p.trait.diligence*.9,done:p=>Math.max(p.skill.craft||0,p.skill.hunt||0,p.skill.build||0,p.skill.farm||0,p.skill.fish||0,p.skill.dig||0)>.93,joy:.35,fame:.25},
  wealth:{name:'grow rich',w:p=>p.trait.greed*1.1,done:p=>{const b=p.home&&Settle.byId.get(p.home);return!!(b&&b.hh&&b.hh.head===p.id&&b.hh.w>5)},joy:.35,fame:.1},
  power:{name:'hold power',w:p=>Math.max(0,p.trait.ambition*1.3+p.trait.lead*.6-.75),done:p=>{const t=Folk.tribes.get(p.tribe);return!!t&&(t.chief===p.id||t.council&&Object.values(t.council).includes(p.id))},joy:.5,fame:.2},
  glory:{name:'win glory in arms',w:p=>Math.max(0,p.trait.brave*.9+p.trait.temper*.4-.55),done:p=>(p.kills||0)>=12||p.fights>=3,joy:.4,fame:.2},
  faith:{name:'serve the gods',w:p=>Math.max(0,p.trait.spirit*1.3-.55),done:p=>{const t=Folk.tribes.get(p.tribe);return!!t&&t.shaman===p.id||!!p.pilgrimed},joy:.4},
  wander:{name:'see what lies beyond the hills',w:p=>Math.max(0,p.trait.curiosity*1.2+p.trait.brave*.3-.7),done:p=>(p.trips||0)>=2,joy:.45,fame:.1},
  peace:{name:'live in peace',w:p=>.25+(1-p.trait.temper)*.5,done:p=>p.age>60,joy:.2},
};
const Psyche={
  acc:0,quarrels:0,thefts:0,moves:0,
  reset(){this.acc=0;this.quarrels=0;this.thefts=0;this.moves=0},
  /* ---------- character ---------- */
  of(p){const T=p.trait;if(T.ambition!=null)return p;const m=Folk.byId.get(p.mother),f=Folk.byId.get(p.father);
    for(const k in PSY_TRAITS){const a=m&&m.trait[k],b=f&&f.trait[k],own=cl(.5+gauss()*.2);T[k]=a!=null&&b!=null?cl((a+b)*.27+own*.46+gauss()*.04):a!=null||b!=null?cl((a!=null?a:b)*.45+own*.55):own}
    T.giving=cl(T.giving*.6+T.kind*.4);T.ambition=cl(T.ambition*.75+T.lead*.25);p.mood={joy:0,grief:0,fear:0,anger:0,h:.6};p.bonds={};p.mem=[];p.aim='';p.fame=p.fame||0;return p},
  words(p){this.of(p);const o=[];for(const k in PSY_TRAITS){const v=p.trait[k];if(v>.68)o.push([v-.5,PSY_TRAITS[k][0]]);else if(v<.3)o.push([.5-v,PSY_TRAITS[k][1]])}return o.sort((a,b)=>b[0]-a[0]).slice(0,4).map(x=>x[1])},
  /* ---------- feelings and memories ---------- */
  feel(p,k,v){this.of(p);p.mood[k]=cl((p.mood[k]||0)+v)},
  remember(p,text,v,who){this.of(p);const M=p.mem;M.push({at:W.time,text,v,who:who||0});if(M.length>8){let w=0;for(let i=1;i<M.length;i++)if(Math.abs(M[i].v)*(1-Math.min(.7,(W.time-M[i].at)/YEAR/40))<Math.abs(M[w].v)*(1-Math.min(.7,(W.time-M[w].at)/YEAR/40)))w=i;M.splice(w,1)}},
  bond(p,q,v){if(!p||!q||p===q)return;this.of(p);const B=p.bonds,n=cl((B[q.id]||0)+v,-1,1);if(Math.abs(n)<.04){delete B[q.id];return}B[q.id]=n;const K=Object.keys(B);if(K.length>9){let w=K[0];for(const k of K)if(Math.abs(B[k])<Math.abs(B[w]))w=k;delete B[w]}},
  like(p,q){return(p.bonds&&p.bonds[q.id])||0},
  fame(p,v,why){if(!p||p.dead)return;const o=p.fame||0;p.fame=Math.min(3,o+v);if(why&&(o<1&&p.fame>=1||o<2&&p.fame>=2)){const t=Folk.tribes.get(p.tribe);if(t){Folk.event(t,p.name+' of the '+p.clan+' is known '+(p.fame>=2?'far beyond the borders':'to everyone in '+t.camp.name)+' for '+why+'.','fame');Folk.note(p,'Won a name for '+why)}}},
  /* how two people suit each other, -1..1 */
  suit(p,q){this.of(p);this.of(q);const A=p.trait,B=q.trait;let d=0;for(const k of['temper','curiosity','kind','spirit','diligence'])d+=Math.abs(A[k]-B[k]);
    let v=.42-d*.34+(B.tact-.5)*.35+(B.giving-.5)*.2-(A.temper>.7&&B.temper>.7?.25:0);if(p.clan===q.clan)v+=.12;if(p.cul&&q.cul&&p.cul!==q.cul)v-=.1;
    if(A.ambition>.7&&B.ambition>.7)v-=.22;return cl(v,-1,1)},
  /* ---------- twice a day, people by people ---------- */
  daily(slow){Turns.each(slow,'psyche',DAY*.3,t=>this.folk(t))},
  folk(t){{const ppl=Folk.member(t);let H=0,C=0,n=0,cn=0;const war=War.of(t).length>0,plague=typeof Plague!=='undefined'&&Plague.in(t),days=Econ.days(t,ppl.length);
      for(const p of ppl){this.of(p);const m=p.mood,b=p.home&&Settle.byId.get(p.home);m.joy*=.93;m.grief*=p.trait.kind>.5?.975:.965;m.fear*=.9;m.anger*=.9-.04*(1-p.trait.temper);
        if(p.hunger>.75){m.fear=cl(m.fear+.05);m.anger=cl(m.anger+.04)}if(war&&p.age>=6)m.fear=cl(m.fear+.035*(1.2-p.trait.brave));if(plague)m.fear=cl(m.fear+.06*(1.2-p.trait.brave));
        let bs=0;for(const k in p.bonds){const q=Folk.byId.get(+k);if(!q){delete p.bonds[k];continue}const v=p.bonds[k];p.bonds[k]=v*.997;if(v>.2)bs+=v}
        const mem=p.mem.reduce((a,x)=>a+x.v*Math.exp(-(W.time-x.at)/YEAR/9),0);
        const h=cl(.5+m.joy*.4-m.grief*.42-m.fear*.28-m.anger*.18+(days>3?.07:days<1?-.14:0)+(b?.06:-.05)+(p.partner?.05:0)+Math.min(.14,bs*.045)+(b&&b.hh?(Math.min(5,b.hh.w)-1.6)*.03*(.5+p.trait.greed):0)+cl(mem*.1,-.14,.14)-(p.sick?.12:0)+((t.content==null?.6:t.content)-.55)*.22);
        m.h+=(h-m.h)*.16;if(p.age>=14){H+=m.h;C+=p.trait.curiosity;n++}if(!p.age||p.age<15)continue;
        if(!p.aim)this.choose(p);else if(Math.random()<.05){const G=PSY_GOALS[p.aim];if(G&&!p.aimed&&G.done(p)){p.aimed=W.time;this.feel(p,'joy',G.joy);if(G.fame)this.fame(p,G.fame,G===PSY_GOALS.mastery?'mastery of their craft':'getting what they wanted');this.remember(p,'Reached what they wanted: to '+G.name,.6);Folk.note(p,'Had what they wanted from life: to '+G.name)}else if(p.aimed&&W.time-p.aimed>YEAR*6){p.aimed=0;p.aim='';}}
        /* the company of the day */
        if(ppl.length>2&&Math.random()<.35){const q=ppl[Math.floor(Math.random()*ppl.length)];if(q!==p&&q.age>=14&&Math.abs(q.x-p.x)<9&&Math.abs(q.y-p.y)<9){const v=(this.suit(p,q)+gauss()*.18)*.13;this.bond(p,q,v);this.bond(q,p,v*.8)}}}
      const morale=n?H/n:.6;t.morale=t.morale==null?morale:t.morale*.8+morale*.2;t.curious=n?C/n:.5;
      if(ppl.length>=8&&!t.moving){this.trouble(t,ppl);this.part(t,ppl);this.leave(t,ppl)}}},
  choose(p){let b='',s=0;for(const k in PSY_GOALS){const w=PSY_GOALS[k].w(p)*(.55+Math.random()*.9);if(w>s){s=w;b=k}}p.aim=b;p.aimed=0},
  /* ---------- crime and quarrels ---------- */
  trouble(t,ppl){const law=(t.laws||[]).includes('elders_judge')||(t.laws||[]).includes('law_code'),poorDays=Econ.days(t,ppl.length)<1.6;
    for(const p of ppl){if(p.age<15||p.age>58||p.id===t.chief||p.trip||p.trade||p.ship||p.war)continue;const m=p.mood,b=p.home&&Settle.byId.get(p.home),w=b&&b.hh?b.hh.w:.8;
      /* theft */
      const want=(p.trait.greed-.55)*.5+(1-p.trait.loyalty)*.15+(w<1?.12:0)+(poorDays?.1:0)+m.anger*.1-p.trait.spirit*.12-(law?.1:0);
      if(want>.12&&Math.random()<want*.006){const rich=ppl.filter(q=>q!==p&&q.home&&q.home!==p.home).map(q=>Settle.byId.get(q.home)).filter(h=>h&&h.hh&&h.hh.w>w+.4).sort((a,c)=>c.hh.w-a.hh.w)[0],v=rich?Math.min(.5,rich.hh.w*.2):0,vict=rich&&Folk.byId.get(rich.hh.head);this.thefts++;t.crime=(t.crime||0)+1;
        if(rich)rich.hh.w-=v;else t.store=Math.max(0,t.store-1.5);if(b&&b.hh)b.hh.w+=v;
        if(Math.random()<(law?.62:.42)){/* caught */const who=vict?vict.name:'the common store';if(b&&b.hh)b.hh.w=Math.max(0,b.hh.w-v*1.5);if(rich)rich.hh.w+=v;p.fame=Math.max(-1,(p.fame||0)-.25);this.feel(p,'anger',.3);if(vict){this.bond(vict,p,-.5);this.bond(p,vict,-.35);this.feel(vict,'anger',.35);this.remember(vict,p.name+' stole from their house',-.4,p.id)}
          const third=(p.thief=(p.thief||0)+1)>=3;Folk.note(p,'Was caught stealing from '+who);
          if(third&&typeof Journey!=='undefined'&&Journey.exile(p,t)){Folk.event(t,p.name+', caught stealing for the third time, was driven out of '+t.camp.name+'.','justice')}
          else if(ppl.length<60||third)Folk.event(t,p.name+' was caught stealing from '+who+' and had to pay it back'+(law?' before the judges':'')+'.','justice')}
        continue}
      /* a quarrel comes to blows */
      if(m.anger+p.trait.temper*.5>.42&&Math.random()<.02*(law?.6:1)){let foe=null,s=-.12;for(const k in p.bonds)if(p.bonds[k]<s){const q=Folk.byId.get(+k);if(q&&q.tribe===t.id&&q.age>=15&&!q.war&&!q.trip&&!q.ship&&Math.hypot(q.x-p.x,q.y-p.y)<20){s=p.bonds[k];foe=q}}if(foe&&!p.quar)p.quar=foe.id}}},
  brawl(p,q,t){this.quarrels++;p.quar=0;const hot=(p.trait.temper+q.trait.temper)/2,a=.05+Math.random()*.16*(.5+hot),b=.05+Math.random()*.16*(.5+hot);p.hit=.4;q.hit=.4;p.lunge=.3;q.lunge=.3;p.hp-=a;q.hp-=b;this.bond(p,q,-.12);this.bond(q,p,-.3);p.mood.anger*=.35;this.feel(q,'anger',.35);
    const lose=p.hp<q.hp?p:q,win=lose===p?q:p;if(lose.hp<=.08&&hot>.55&&!(t.laws||[]).includes('blood_price')||lose.hp<=0){lose.hp=0;this.remember(win,'Killed '+lose.name+' in a quarrel',-.8,lose.id);Folk.die(lose,'killed in a quarrel with '+win.name,win);win.fame=Math.max(-1,(win.fame||0)-.5);const b1=win.home&&Settle.byId.get(win.home);if((t.laws||[]).includes('blood_price')&&b1&&b1.hh){b1.hh.w*=.4;Folk.note(win,'Paid the blood price for '+lose.name)}return}
    lose.hp=Math.max(.05,lose.hp);win.hp=Math.max(.05,win.hp);this.remember(q,'Was attacked by '+p.name,-.35,p.id);if(t.members.size<45&&W.time-(t.brawlT||-1e9)>YEAR){t.brawlT=W.time;Folk.event(t,p.name+' and '+q.name+' came to blows at '+t.camp.name+'.','justice')}
    /* the headman, or a tactful friend, makes peace between them */
    const mk=Folk.member(t,x=>x!==p&&x!==q&&x.age>=20&&x.trait.tact>.66)[0];if(mk&&Math.random()<.4){this.bond(p,q,.35);this.bond(q,p,.35);this.fame(mk,.04,'making peace between quarrelling neighbours')}},
  /* ---------- couples ---------- */
  match(a,L){let b=null,s=-9;for(const q of L){if(q.sex!=='M'||q.partner||Folk.kin(a,q)||Math.abs(q.age-a.age)>=14)continue;const v=this.suit(a,q)+this.like(a,q)*1.4+(q.fame||0)*.12-Math.abs(q.age-a.age)*.018+Math.random()*.2;if(v>s){s=v;b=q}}return b},
  part(t,ppl){for(const p of ppl){if(p.sex!=='F'||!p.partner||p.preg)continue;const q=Folk.byId.get(p.partner);if(!q||q.tribe!==t.id)continue;const v=(this.like(p,q)+this.like(q,p))/2;
      if(v>-.45){if(Math.random()<.3){this.bond(p,q,this.suit(p,q)*.06+.022);this.bond(q,p,this.suit(q,p)*.06+.022)}continue}
      if(Math.random()<.01*(t.faith&&t.faith.dev>.6?.35:1)){p.partner=0;q.partner=0;Folk.note(p,'Parted from '+q.name);Folk.note(q,'Parted from '+p.name);this.feel(p,'grief',.2);this.feel(q,'grief',.2);t.partings=(t.partings||0)+1}}},
  /* ---------- those who go: to a better place they have heard of ---------- */
  leave(t,ppl){if(typeof Journey==='undefined'||W.time-(t.emigT||0)<DAY*2)return;const mor=t.morale==null?.6:t.morale;if(Math.random()>.12+(.5-mor)*.6)return;
    const L=ppl.filter(p=>p.age>=17&&p.age<48&&p.id!==t.chief&&p.id!==t.shaman&&!p.preg&&p.hp>.5&&!p.trip&&!p.trade&&!p.ship&&!p.war&&!p.away&&!p.refuge&&!p.crew&&!p.pilgrim&&!(p.sol&&p.sol.full));
    let who=null,s=.5;for(const p of L){const v=(1-p.mood.h)*.75+(1-p.trait.loyalty)*.35+p.trait.curiosity*.12-Object.values(p.bonds).filter(x=>x>.3).length*.06-(p.partner?.05:0)+Math.random()*.12;if(v>s+.12){s=v-.12;who=p}}if(!who)return;
    let to=null,b=0;for(const o of Folk.tribes.values()){if(o===t||o.moving||o.members.size<8||!Trade.ok(o)||!Explore.met(t,o)||War.at(t,o)||typeof Plague!=='undefined'&&Plague.closed(o))continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d>80||!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))continue;
      const v=((o.morale==null?.6:o.morale)-mor)*2.4+(Econ.days(o)-Econ.days(t))*.04+Statecraft.rel(t,o)/140+(o.lang&&t.lang&&(o.lang.family||o.lang.name)===(t.lang.family||t.lang.name)?.15:0)+(Folk.member(o,q=>Folk.kin(q,who)||q.id===who.partner)[0]?.5:0)-d/160;if(v>b){b=v;to=o}}
    if(to){t.emigT=W.time;this.moves++;Journey.settle(who,t,to)}},
  /* ---------- the day of a person (Folk.decide, before work) ---------- */
  decide(p,t,c){const m=p.mood;if(!m||p.age<14)return false;
    if(p.quar){const q=Folk.byId.get(p.quar);if(!q||q.dead||q.tribe!==t.id||q.inside||Math.hypot(q.x-p.x,q.y-p.y)>16||W.time-(p.quarT||(p.quarT=W.time))>DAY){p.quar=0;p.quarT=0}else{Folk.set(p,'brawl',q.x,q.y);p.tgt=q.id;return true}}
    if(m.grief>.5&&Math.random()<m.grief*.55){const g=Settle.of(t).find(b=>b.kind==='burial_mound'&&b.done),hb=p.home&&Settle.byId.get(p.home),a=(p.id*1.9)%6.283;if(g&&Folk.ok(g.x+Math.cos(a)*1.6,g.y+Math.sin(a)*1.1))Folk.set(p,'grieve',g.x+Math.cos(a)*1.6,g.y+Math.sin(a)*1.1);else if(hb&&hb.done){const d=Settle.door(hb);Folk.set(p,'grieve',d[0]+.5,d[1]+.2)}else Folk.set(p,'grieve',t.camp.x+Math.cos(a)*1.8,t.camp.y+Math.sin(a)*1.2);return true}
    /* the easy-going and the friendly take a little time off when the store is full */
    if(!c.storm&&m.h>.35&&Math.random()<.05*(1.35-p.trait.diligence)&&Econ.days(t)>3){const q=this.friend(p,16);if(q){Folk.set(p,'visit',q.x+(q.x<p.x?.7:-.7),q.y);p.tgt=q.id;return true}}
    return false},
  friend(p,r){let b=null,s=.18;for(const k in p.bonds||{}){if(p.bonds[k]<=s)continue;const q=Folk.byId.get(+k);if(q&&!q.dead&&q.state!=='sleep'&&!q.inside&&(q.x-p.x)**2+(q.y-p.y)**2<r*r){s=p.bonds[k];b=q}}return b},
  work(p,t,dt){switch(p.state){
      case'brawl':{const q=Folk.byId.get(p.tgt);if(!q||q.dead){p.quar=0;Folk.done(p);break}p.tx=q.x;p.ty=q.y;if(Folk.arrived(p,.9)){this.brawl(p,q,t);if(!p.dead)Folk.done(p)}else if(p.stT>14){p.quar=0;Folk.done(p)}break}
      case'visit':{const q=Folk.byId.get(p.tgt);if(!q||q.dead){Folk.done(p);break}if(Folk.arrived(p,1.1)&&p.stT>5){this.bond(p,q,.05);this.bond(q,p,.05);this.feel(p,'joy',.05);this.feel(q,'joy',.05);Folk.done(p)}break}
      case'grieve':if(p.stT>COMMIT.grieve){p.mood.grief*=.9;Folk.done(p)}break}},
  /* ---------- why is this person doing that? ---------- */
  why(p){this.of(p);const t=Folk.tribes.get(p.tribe),m=p.mood,s=p.state,store=t?Econ.days(t):0;const R=[];
    if(p.war)return p.war.side==='hide'?'There is an attack: they hide until it is over.':'There is a battle, and they stand with their people.';
    if(p.trip)return Journey.why(p);if(p.trade){const o=Folk.tribes.get(p.trade.to);return'Carries '+TRADE_NAME[p.trade.stage==='go'?p.trade.k1:p.trade.k2]+' '+(p.trade.stage==='go'?'to':'home from')+' the '+(o?o.name:'neighbours')+': it is worth more there.'}
    if(p.refuge)return'Fled from hunger, and hopes a neighbour will take the family in.';
    switch(s){case'grieve':{const g=p.mem.filter(x=>x.v<0).pop();return g?g.text+'; there is no heart for work today.':'Mourns, and has no heart for work.'}
      case'brawl':{const q=Folk.byId.get(p.tgt);return'Is angry with '+(q?q.name:'someone')+' and means to settle it.'}
      case'visit':case'chat':{const q=Folk.byId.get(p.tgt);return q?'Enjoys the company of '+q.name+(this.like(p,q)>.4?', a close friend':'')+'.':'Has time for a talk.'}
      case'drink':case'seekWater':return'Thirst comes before everything else.';case'eat':return'Is hungry, and there is food in the store.';
      case'sleep':return p.energy<.4?'Worn out from the day.':'It is night.';case'warm':return'Is chilled and needs the fire.';case'flee':return p.trait.brave<.4?'A beast is near, and they are not the brave kind.':'A beast is near and there is no one to stand with.';case'defend':return'A beast threatens the camp, and there are others to stand with.';
      case'hunt':case'stalk':case'scout':R.push(store<2?'The store is low: meat is needed.':'Hunting feeds the people, and hides are always wanted.');break;
      case'gather':case'forage':R.push(p.hunger>.6?'Looks for something to eat right now.':store<2?'There is little left in the store.':'Fills the baskets while the season lasts.');break;
      case'delve':{const o=Geology.get(p.tgt);R.push(o?DEPOSITS[o.k].name+' is wanted at '+t.camp.name+'.':'');break}
      case'build':case'chop':{const b=t&&Settle.byId.get(t.project);R.push(b?(b.why?b.why.charAt(0).toUpperCase()+b.why.slice(1)+'.':'The '+SHELTER[b.kind].name.toLowerCase()+' is waiting for hands and timber.'):'Wood is needed.');break}
      case'sow':case'till':R.push('The sowing days are few.');break;case'harvest':R.push('Ripe grain does not wait.');break;case'write':R.push('What is not written down is forgotten.');break;
      case'heal':R.push('Someone is sick, and they know how to help.');break;case'rite':case'pray':case'ritual':R.push(p.trait.spirit>.6?'The gods matter deeply to them.':'The whole people is at the ceremony.');break;
      case'idle':R.push(p.sick>.2?'Is ill and rests.':p.hp<.35?'Is hurt and must heal.':'Rests a while.');break}
    if(!R.length&&ROLE_NAME[p.role]&&p.age>=14)R.push('It is '+Social.an(ROLE_NAME[p.role].toLowerCase())+'\'s work'+(p.trait.diligence>.68?', and they take pride in it':p.trait.diligence<.3?', done without hurry':'')+'.');
    if(p.age>=15&&p.aim&&!p.aimed&&PSY_GOALS[p.aim])R.push('Wants to '+PSY_GOALS[p.aim].name+'.');return R.filter(Boolean).join(' ')},
  mood(p){this.of(p);const m=p.mood,L=[['grief','grieving',.3],['fear','afraid',.3],['anger','angry',.35],['joy','joyful',.25]].filter(x=>m[x[0]]>x[2]).sort((a,b)=>m[b[0]]-m[a[0]]);return(m.h>.72?'happy':m.h>.55?'content':m.h>.4?'uneasy':m.h>.25?'unhappy':'in despair')+(L.length?', '+L.map(x=>x[1]).slice(0,2).join(' and '):'')},
};
DV.on('worldReset',()=>Psyche.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Psyche.acc+=sd;if(Psyche.acc>=DAY/2){Psyche.acc=0;Psyche.daily(1)}});
/* what happens to people is felt by those near them */
DV.on('personBorn',(c,m)=>{Psyche.of(c);const f=Folk.byId.get(c.father);for(const p of[m,f])if(p&&!p.dead){Psyche.feel(p,'joy',.35);if(p.kids.length===1)Psyche.remember(p,'The birth of '+c.name,.5,c.id)}});
DV.on('personDied',(p,cause)=>{const t=Folk.tribes.get(p.tribe);if(!t)return;const kin=new Set([p.partner,p.mother,p.father,...p.kids]);const killer=/^killed (fighting|defending|by the|attacking)/.test(cause);
  for(const id of t.members){const q=Folk.byId.get(id);if(!q||q.dead||q.age<5||!q.mood)continue;const b=q.bonds[p.id]||0,k=kin.has(q.id);if(!k&&b<.25){if(b<-.4)Psyche.feel(q,'joy',.08);continue}
    const v=k?(q.id===p.partner?.75:p.age<14?.7:p.age>60?.4:.6):b*.6;Psyche.feel(q,'grief',v);if(killer)Psyche.feel(q,'anger',v*.6);if(k||b>.5)Psyche.remember(q,(q.id===p.partner?'Lost '+(p.sex==='F'?'his wife':'her husband')+' ':q.id===p.mother||q.id===p.father?'Lost a child, ':p.kids.includes(q.id)?'Lost a parent, ':'Lost a friend, ')+p.name+(cause==='old age'?'':' ('+cause+')'),-v,p.id);
    if(killer&&k&&q.age>=14&&q.trait.temper>.55){q.aim='glory';q.aimed=0}}});
DV.on('techLearned',(t,id)=>{const M=t.techMeta&&t.techMeta[id];if(M&&M.how!=='discovered')return;const c=Folk.member(t,p=>p.age>=16&&p.age<75).map(p=>{Psyche.of(p);return[p,p.trait.curiosity+(p.role==='scribe'?.5:0)+(p.role==='shaman'||p.role==='elder'?.15:0)+(p.skill.craft||0)*.3+Math.random()*.3]}).sort((a,b)=>b[1]-a[1])[0];if(!c)return;M.by=c[0].name;M.pid=c[0].id;Folk.note(c[0],'Worked out '+TECH[id].name.toLowerCase()+' for the '+t.name);Psyche.feel(c[0],'joy',.4);Psyche.remember(c[0],'Worked out '+TECH[id].name.toLowerCase(),.7);Psyche.fame(c[0],.35+(TECH[id].era||1)*.08,'working out '+TECH[id].name.toLowerCase())});
/* content people work better; curious peoples think further */
{const E=Econ.eff;Econ.eff=function(t){return E.call(this,t)*(t&&t.morale!=null?cl(.78+t.morale*.36,.82,1.1):1)};
 const L=Tech.lore;Tech.lore=function(t,ppl){return L.call(this,t,ppl)*(t.curious!=null?.75+t.curious*.5:1)}}

;
