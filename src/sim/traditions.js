/* ---- src/sim/traditions.js ---- */
'use strict';
/* ===== Phase 8.5: traditions, arts and golden ages =====
   Food, music, crafts, taboos and leanings (ethnos.js), gods, burials and feasts (faith.js), songs and books (letters.js) were there.
   What was missing: customs as something people do, that lives as long as it is done, and artists who live from it.
     TRAD      customs, each with a reason to begin, a way it is practised, and what it changes. Two that exclude each other cannot
               both be kept (not)
     t.trad    {c:{custom:{s how strong 0..1,at,by from whom,n times done}}, gone:[lost ones], P patronage, F how the arts stand,
               G golden age or 0, W works, L log}
     strength  grows when it is done, fades when nothing of the kind happens or its reason is gone; under .06 it is forgotten.
               The old and the traditional keep it, war, hunger and many newcomers wear it down. Neighbours may take it over (Exchange)
     artists   p.artist: a few who are gifted for it and whom somebody feeds: ruler, altar, rich houses, a guild. No patron, no art
     works     songs, carvings, cloth, painted walls, plays: joy for those who live with it, renown, some are sold
     golden age  when bread, peace, patrons, readers and open roads come together for two years; it ends when they fail.
               Nobody declares it; it shows in works, visitors, discoveries
   Traditions.off=1: nothing of this happens. */
const TRAD={
  open_table:{name:'The open table',kind:'guest',text:'Whoever comes at evening is fed first and asked for a name afterwards.',does:'traders like to come, newcomers find their place sooner; it costs food',w:t=>.35+(1-Ethnos.v(t,'martial'))*.5+Ethnos.v(t,'mercantile')*.4+(Ethnos.taboo(t,'strangers')?-1:0),use:(t,X)=>X.guests,not:['closed_door']},
  closed_door:{name:'The closed door',kind:'guest',text:'Strangers sleep outside the fence, and answer before they eat.',does:'fewer traders, but thieves and spies find it harder',w:t=>.1+Ethnos.v(t,'traditional')*.5+(Ethnos.taboo(t,'strangers')?.8:0)+(War.of(t).length?.35:0),use:(t,X)=>.5+X.guests*.5,not:['open_table']},
  bride_gift:{name:'The bride gift',kind:'wed',text:'Whoever marries into a house brings something to it.',does:'at a wedding, coin goes from the richer house to the other',w:t=>.4+Ethnos.v(t,'traditional')*.4,use:(t,X)=>X.wed},
  matched:{name:'Matched by the elders',kind:'wed',text:'Two houses marry, not two people.',does:'weddings tie houses together; the hearts are asked later',w:t=>.1+Ethnos.v(t,'traditional')*.8+(t.soc&&/manor|houses/.test(t.soc.o)?.3:0),use:(t,X)=>X.wed,not:['free_heart']},
  free_heart:{name:'Married for love',kind:'wed',text:'No one is given to anyone.',does:'couples are happier; houses gain nothing from it',w:t=>.2+(1-Ethnos.v(t,'traditional'))*.7,use:(t,X)=>X.wed,not:['matched']},
  after_dead:{name:'Named after the dead',kind:'name',text:'A grandparent comes back in the name of the child.',does:'names stay in a family, and the dead are remembered',w:t=>.3+Ethnos.v(t,'traditional')*.5+Ethnos.v(t,'pious')*.3,use:(t,X)=>X.born},
  by_deed:{name:'Names that are earned',kind:'name',text:'A name is given twice: by the mother, and by what was done.',does:'those who are known get a second name; people strive for it',w:t=>.15+Ethnos.v(t,'martial')*.6,use:(t,X)=>X.famed},
  story_night:{name:'The night of stories',kind:'fest',text:'In winter the old tell it all from the beginning, and the children may stay up.',does:'children learn more at home; nothing is forgotten so soon',w:t=>.35+Ethnos.v(t,'learned')*.5+Ethnos.v(t,'traditional')*.2,season:3,use:(t,X)=>X.old,run:(t,X)=>'told their story from the beginning'},
  harvest_home:{name:'The harvest table',kind:'fest',text:'When the last sheaf is in, no one eats alone.',does:'a feast in autumn: food is spent, and people hold together',w:t=>t.knows.farming?.7:0,season:2,use:(t,X)=>X.food,run:(t,X)=>'sat down at one table after the harvest'},
  spring_fair:{name:'The spring fair',kind:'fest',text:'Three days in spring everybody sells, and everybody looks.',does:'houses earn, neighbours come and like it',w:t=>(t.era||1)>=3?.2+Ethnos.v(t,'mercantile')*.9:0,season:0,use:(t,X)=>X.trade,run:(t,X)=>'held their spring fair'},
  first_blood:{name:'The first hunt',kind:'fest',text:'Who has brought home the first game sits with the grown-ups.',does:'the young hunt better and braver',w:t=>.3+Ethnos.v(t,'martial')*.5+((t.era||1)<3?.3:0),season:2,use:(t,X)=>X.hunt,run:(t,X)=>'let their young sit with the hunters for the first time'},
  day_of_dead:{name:'The day of the fallen',kind:'fest',text:'Once a year their names are read aloud, all of them.',does:'grief after wars and sickness passes sooner; the seat gains respect',w:t=>.15+Math.min(.8,X_dead(t)*.12)+Ethnos.v(t,'pious')*.2,season:3,use:(t,X)=>Math.min(1,.3+X_dead(t)*.1),run:(t,X)=>'read the names of their fallen aloud'},
  masters_piece:{name:'The master\'s piece',kind:'work',text:'No one is called a master before the others have turned the thing in their hands.',does:'craftspeople learn faster and work better',w:t=>(t.era||1)>=3?.25+Object.keys(t.guilds||{}).length*.25:0,use:(t,X)=>X.craft},
  help_build:{name:'Everybody builds',kind:'work',text:'A roof is a day\'s work for the whole lane.',does:'houses are finished sooner',w:t=>.4+(t.soc&&/kin|clans/.test(t.soc.o)?.4:0),use:(t,X)=>X.build},
  feast_colours:{not:['plain_cloth'],name:'Feast colours',kind:'dress',text:'On feast days everybody wears the colour of the people.',does:'people see who they are; cloth is dyed and sold',w:t=>.3+(t.knows.weaving||t.culture&&t.culture.wool?.4:0),use:(t,X)=>X.fests},
  plain_cloth:{name:'Plain cloth',kind:'dress',text:'To show what one owns is to ask for envy.',does:'riches cause less envy',w:t=>.05+Ethnos.v(t,'pious')*.5+(1-Ethnos.v(t,'mercantile'))*.25,use:()=>.6,not:['feast_colours']},
};
const TRAD_KIND={guest:'Guests',wed:'Marriage',name:'Names',fest:'Feasts',work:'Work',dress:'Dress'};
const TRAD_WORK={song:{name:'a song',w:p=>p.trait.spirit,q:'joy'},carving:{name:'a carving',w:p=>.3+(p.skill.craft||0),q:'sell'},cloth:{name:'a woven hanging',w:p=>.35+(p.skill.craft||0)*.5,q:'sell',need:t=>(t.res.wool||0)+(t.res.cloth||0)>.5||t.knows.weaving},wall:{name:'a painted wall',w:p=>.4+(p.trait.curiosity||.5)*.4,q:'joy',need:t=>(t.era||1)>=2},mask:{name:'a mask for the feasts',w:p=>.3+p.trait.spirit*.4,q:'joy'},play:{name:'a play',w:p=>.2+(p.ltr||0),q:'joy',need:t=>!!t.knows.writing}};
function X_dead(t){return Math.max(0,(t.trad&&t.trad.dead)||0)}
const Traditions={
  off:0,stats:{begun:0,lost:0,taken:0,works:0,golden:0},h:[],
  reset(){for(const k in this.stats)this.stats[k]=0;this.h=[]},
  of(t){return t.trad||(t.trad={c:{},gone:[],P:0,F:0,G:0,gT:0,W:[],L:[],dead:0,at:W.time,x:{},fy:{}})},
  s(t,k){const c=!this.off&&t&&t.trad&&t.trad.c[k];return c?c.s:0},
  log(I,k,x){I.L.push({k,x,at:W.time});if(I.L.length>24)I.L.shift()},
  /* what has happened since yesterday that customs live from */
  hit(t,k,v){if(this.off||!t)return;const x=this.of(t).x;x[k]=Math.min(1.6,(x[k]||0)+(v||.4))},
  day(t){if(this.off||t.moving)return;const I=this.of(t),n=t.members.size;if(n<6)return;const X={guests:0,wed:0,born:0,famed:0,old:0,food:0,trade:0,hunt:0,craft:0,build:0,fests:0};for(const k in X)X[k]=Math.min(1,I.x[k]||0);const ppl=Folk.member(t);let old=0,cr=0;for(const p of ppl){if(p.age>50)old++;if(SOC_CRAFT[p.role])cr++}X.old=Math.min(1,old/Math.max(3,n*.1));X.craft=Math.min(1,cr/2);X.food=Math.min(1,Econ.days(t,n)/3);if(Object.keys(t.contact||{}).length)X.trade=Math.max(X.trade,.3);
    for(const k in I.x)I.x[k]*=.93;I.dead=Math.max(0,I.dead*.995);{let k=0;for(const q in t.stats.kills||{})k+=t.stats.kills[q];if(I.ks!=null&&k>I.ks)X.hunt=Math.max(X.hunt,Math.min(1,.4+(k-I.ks)*.2));I.ks=k;if(X.hunt)I.x.hunt=X.hunt}if(I.c.closed_door)t.crime=(t.crime||0)*(1-.03*I.c.closed_door.s);
    /* a day of keeping what is there */
    const wear=(X.food<.35?.004:0)+(War.of(t).length?.002:0)+(t.mig&&t.mig.ten?t.mig.ten*.004:0)+(t.under?.0025:0),keep=.35+Ethnos.v(t,'traditional')*.9;
    for(const k in I.c){const D=TRAD[k],c=I.c[k],u=D.use(t,X)*Math.min(1,.35+D.w(t));c.s=+cl(c.s+(u-.3)*.011*(u>.3?1:.55/keep)-wear*.6/keep).toFixed(4);if(c.s<.06)this.lose(t,I,k)}
    if(Math.random()<.13)this.fresh(t,I,X);this.feasts(t,I,X,ppl);this.arts(t,I,X,ppl);this.age(t,I,X,ppl)},
  lose(t,I,k){delete I.c[k];this.stats.lost++;I.gone.push({k,at:W.time});if(I.gone.length>8)I.gone.shift();this.log(I,'lost',TRAD[k].name+' is no longer kept');Doings.say(t,'trlost',YEAR*5,'At '+t.camp.name+' only the old remember '+TRAD[k].name.toLowerCase()+'. No one keeps it now.','culture')},
  begin(t,I,k,by){I.c[k]={s:by?.22:.3,at:W.time,by:by?by.id:0,bn:by?by.name:'',n:0};this.stats[by?'taken':'begun']++;for(const q of TRAD[k].not||[])if(I.c[q])this.lose(t,I,q);this.log(I,'new',TRAD[k].name+(by?', taken from the '+by.name:' became a custom'));Doings.say(t,'trnew',YEAR*4,by?'The '+t.name+' do now as the '+by.name+' do: '+TRAD[k].name.toLowerCase()+'. '+TRAD[k].text:'It has become a custom at '+t.camp.name+': '+TRAD[k].name.toLowerCase()+'. '+TRAD[k].text,'culture')},
  /* a new one out of their own life, or from those they meet */
  fresh(t,I,X){const have=Object.keys(I.c),cap=2+Math.min(6,Math.floor(t.members.size/12));if(have.length>=cap)return;const O=[];const cd=(W.time-t.founded)/YEAR>3?1:.4;
    for(const k in TRAD){if(I.c[k])continue;const D=TRAD[k],w=D.w(t),u=D.use(t,X);if(w<.3||(D.not||[]).some(q=>I.c[q]&&I.c[q].s>.35)||I.gone.some(g=>g.k===k&&W.time-g.at<YEAR*4))continue;if(u>.3)O.push([k,null,w*u*cd]);
    }
    for(const id in t.contact||{}){const o=Folk.tribes.get(+id);if(!o||!o.trad||War.at(t,o))continue;for(const k in o.trad.c){if(I.c[k]||o.trad.c[k].s<.45)continue;const w=TRAD[k].w(t);if(w<.25||(TRAD[k].not||[]).some(q=>I.c[q]&&I.c[q].s>.4))continue;O.push([k,o,w*(1.25-Ethnos.v(t,'traditional'))*.22*(o.cul===t.cul?2:1)*(o.trad.G?2.5:1)])}}
    const q=Doings.weigh(O,x=>x[2]);if(q&&Math.random()<Math.min(.9,q[2]+.15))this.begin(t,I,q[0],q[1])},
  /* once a year, in its season */
  feasts(t,I,X,ppl){const s=seasonAt(),y=Folk.year();for(const k in I.c){const D=TRAD[k];if(!D.run||D.season!==s||I.fy[k]===y||Math.random()>.45)continue;const c=I.c[k];if(X.food<.3&&k!=='day_of_dead'&&k!=='story_night'){I.fy[k]=y;c.s=cl(c.s-.05);continue}I.fy[k]=y;c.n++;c.s=cl(c.s+.05);this.hit(t,'fests',.8);const m=c.s;
      if(k==='harvest_home'){t.store=Math.max(0,t.store-ppl.length*.12*m)}
      if(k==='spring_fair'){for(const h of Mobility.houses(t))h.w=Math.min(10,h.w+.05*m*(X.trade+.4)*(/^(craft|merchant|farmer)$/.test(h.cl)?2:1));t.treasury=(t.treasury||0)+ppl.length*.006*m;for(const id in t.contact||{}){const o=Folk.tribes.get(+id);if(o&&!War.at(t,o)&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<45&&Math.random()<.4){Diplomacy.remember(o,t,'came to their fair',1);this.hit(t,'guests',.3)}}}
      if(k==='first_blood')for(const p of ppl)if(p.age>=11&&p.age<18){p.skill.hunt=Math.min(1,(p.skill.hunt||0)+.03*m);p.trait.brave=Math.min(1,p.trait.brave+.01)}
      if(k==='story_night')for(const p of ppl)if(p.age>=4&&p.age<15){p.trait.curiosity=Math.min(1,(p.trait.curiosity||.5)+.008*m);if(p.ltr!=null&&p.ltr<.3&&t.knows.writing)p.ltr+=.004}
      if(k==='day_of_dead'){I.dead*=1-.4*m;if(t.rule&&t.rule.legit!=null)t.rule.legit=cl(t.rule.legit+.01*m)}
      for(const p of ppl)if(p.mood&&!p.war&&!p.trip){Psyche.feel(p,'joy',.12*m);if(p.fun!=null)p.fun=Math.min(1,p.fun+.25*m);if(k==='day_of_dead'&&p.mood.grief)p.mood.grief*=1-.4*m}if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',1.5*m);
      I.now={k,till:W.time+DAY*.9,at:W.time};Doings.say(t,'trf'+k,YEAR*6,'The '+t.name+' '+D.run(t,X)+', as they do every year.','culture')}
    if(I.now&&I.now.till<W.time)I.now=null},
  /* ---------- artists live from somebody ---------- */
  gift(p){return(p.trait.spirit||.5)*.45+(p.trait.curiosity||.5)*.35+(p.skill.craft||0)*.3+(p.artQ||0)},
  arts(t,I,X,ppl){const H=Mobility.houses(t),n=ppl.length;let g=0;const who=[];const tr=t.treasury||0;if(X.food>.5&&tr>n*.08){g+=Math.min(1.2,tr/n*.5);who.push('ruler')}if(t.holy&&t.faith&&t.faith.dev>.4&&(t.shaman||0)){g+=.35;who.push('altar')}const rich=H.filter(h=>h.w>4);if(rich.length){g+=Math.min(1.4,rich.length*.3);who.push('houses')}if(Object.keys(t.guilds||{}).length){g+=.3;who.push('guilds')}if(X.food<.3||War.of(t).length)g*=.5;
    I.P=+(I.P+(g-I.P)*.05).toFixed(4);I.pw=who;const A=ppl.filter(p=>p.artist),max=I.P<.25||n<14?0:Math.min(5,Math.ceil(I.P*(.6+n/70)));
    for(const p of A)if(p.age>74||p.thrall){p.artist='';}
    if(A.length>max&&Math.random()<.1){const p=A.sort((a,b)=>this.gift(a)-this.gift(b))[0];p.artist='';Folk.note(p,'Found nobody who would pay for it any more, and went back to other work')}
    else if(A.length<max&&Math.random()<.12){const p=ppl.filter(p=>!p.artist&&p.age>=16&&p.age<50&&!p.thrall&&!p.post&&p.id!==t.chief&&p.id!==t.shaman&&!(p.sol&&p.sol.full)&&!p.lrnBy&&Doings.free(p)).sort((a,b)=>this.gift(b)-this.gift(a))[0];if(p&&this.gift(p)>.5){const k=Doings.weigh(Object.keys(TRAD_WORK).filter(k=>!TRAD_WORK[k].need||TRAD_WORK[k].need(t)),k=>TRAD_WORK[k].w(p));p.artist=k;p.artT=0;const m=who[0]||'houses';Folk.note(p,'Was fed by '+({ruler:'the ruler',altar:'the altar',houses:'a rich house',guilds:'the guilds'}[m])+' to make things nobody needs')}}
    for(const p of A){if(!p.artist||p.sick>.2||p.trip||p.war)continue;p.artT=(p.artT||0)+(.5+this.gift(p))*(.7+Math.min(1,I.P)*.5);p.artQ=Math.min(.45,(p.artQ||0)+.0012);if(p.artT>9+Math.random()*14){p.artT=0;this.work(t,I,p)}}
    const f=Math.min(1,I.W.reduce((a,w)=>a+(W.time-w.at<YEAR*8?w.q*(1-(W.time-w.at)/(YEAR*9)):0),0)/Math.max(3,n*.09));I.F=+(I.F+(f-I.F)*.1).toFixed(4);
    if(I.F>.15)for(const p of ppl)if(p.fun!=null&&Math.random()<I.F*.35)p.fun=Math.min(1,p.fun+.04)},
  work(t,I,p){const D=TRAD_WORK[p.artist],q=cl(this.gift(p)*.75+Math.random()*.35);if(!D)return;this.stats.works++;const w={k:p.artist,by:p.id,an:p.name,at:W.time,q:+q.toFixed(2),s:0};I.W.push(w);if(I.W.length>18)I.W.splice(I.W.indexOf(I.W.slice().sort((a,b)=>a.q-b.q)[0]),1);
    const h=Society.hh(p);if(D.q==='sell'){const v=.15+q*.5;w.s=v;if(h)h.w=Math.min(10,h.w+v*.6);t.treasury=(t.treasury||0)+v*.4}else for(const o of Folk.member(t))if(o.mood&&Math.random()<.3)Psyche.feel(o,'joy',.05+q*.08);
    Folk.note(p,'Made '+D.name);Psyche.fame(p,.02+q*.06,'the arts');if(q>.82){this.log(I,'work',p.name+' made '+D.name+' people come to see');Doings.say(t,'work',YEAR*4,p.name+' of '+t.camp.name+' made '+D.name+'. People stand before it and forget what they had come for.','culture');if(p.artist==='play'||p.artist==='song')this.hit(t,'fests',.4)}},
  /* ---------- the good years ---------- */
  parts(t,I,X){const n=t.members.size,war=War.of(t).length;return[[X.food,'bread'],[war||t.under?0:1,'peace'],[Math.min(1,I.P),'patrons'],[Math.min(1,I.F*1.6),'artists at work'],[Math.min(1,(t.lrn?t.lrn.lit:0)*3.2),'people who read'],[Math.min(1,Object.keys(t.contact||{}).length/5)*.6+X.trade*.4,'open roads'],[cl(t.content==null?.5:t.content),'people who are content'],[Math.min(1,n/70),'enough people']]},
  age(t,I,X,ppl){const Q=this.parts(t,I,X),v=Q.reduce((a,q)=>a+q[0],0)/Q.length,lo=Q.slice().sort((a,b)=>a[0]-b[0])[0];I.fl=+((I.fl==null?v:I.fl)*.97+v*.03).toFixed(4);I.lo=lo[1];
    if(!I.G){I.gT=I.fl>.66&&lo[0]>.2?(I.gT||0)+1:Math.max(0,(I.gT||0)-1);if(I.gT>=16){I.G={at:W.time,w0:this.stats.works,why:Q.filter(q=>q[0]>.75).map(q=>q[1]).slice(0,3)};I.gT=0;this.stats.golden++;this.log(I,'gold','A golden age began');const s='People will say later that these were the good years of the '+t.name+': there was '+(I.G.why.join(', ')||'enough of everything')+', and things were made at '+t.camp.name+' that no one had made before.';Folk.event(t,s,'culture');if(typeof History!=='undefined')History.add(t,'A golden age of the '+t.name+' began.','culture')}}
    else{I.gf=X.food<.25||War.of(t).length>1||t.under||t.content!=null&&t.content<.28?(I.gf||0)+1:Math.max(0,(I.gf||0)-.5);if(I.fl<.52||I.gf>=14){I.gf=0;I.fl=Math.min(I.fl,.6);const y=Math.max(1,Math.round((W.time-I.G.at)/YEAR));I.ga=(I.ga||[]).concat({a:I.G.at,b:W.time,why:lo[1]}).slice(-6);I.G=0;this.log(I,'dusk','The golden age ended after '+y+(y===1?' year':' years'));Folk.event(t,'The good years of the '+t.name+' are over. They had lasted '+y+(y===1?' year':' years')+'; what failed first was '+lo[1]+'.','culture');if(typeof History!=='undefined')History.add(t,'The golden age of the '+t.name+' ended after '+y+(y===1?' year.':' years.'),'culture')}
      else if(Math.random()<.02)for(const id in t.contact||{}){const o=Folk.tribes.get(+id);if(o&&!War.at(t,o))Diplomacy.remember(o,t,'they are spoken of everywhere',1)}}},
  yearly(y){const R={y,n:0,k:0,w:this.stats.works,g:0,f:0};for(const t of Folk.tribes.values()){const I=t.trad;if(!I)continue;R.n++;R.k+=Object.keys(I.c).length;R.f+=I.F;if(I.G)R.g++}if(!R.n)return;R.k=+(R.k/R.n).toFixed(2);R.f=+(R.f/R.n).toFixed(3);this.h.push(R);if(this.h.length>240)this.h=this.h.filter((x,i)=>i%2||i>this.h.length-40)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['begun','lost','taken','works','golden'])if(!num(this.stats[k]))this.stats[k]=0;if(!Array.isArray(this.h))this.h=[];this.h=this.h.filter(r=>r&&num(r.y)&&num(r.k));
    for(const p of Folk.list)if(p.artist&&!TRAD_WORK[p.artist])p.artist='';for(const t of Folk.tribes.values()){const I=t.trad;if(I==null)continue;if(typeof I!=='object'||Array.isArray(I)){t.trad=null;continue}t.trad=null;const D=this.of(t);t.trad=I;for(const k in D)if(I[k]==null||k!=='G'&&(typeof I[k]!==typeof D[k]||Array.isArray(I[k])!==Array.isArray(D[k]))||num(D[k])&&k!=='G'&&!num(I[k]))I[k]=D[k];if(I.G&&!num(I.G.at))I.G=0;for(const k in I.c)if(!TRAD[k]||!I.c[k]||!num(I.c[k].s))delete I.c[k];for(const k in I.c)for(const q of TRAD[k].not||[])if(I.c[k]&&I.c[q])delete I.c[I.c[k].s>=I.c[q].s?q:k];I.W=I.W.filter(w=>w&&TRAD_WORK[w.k]&&num(w.q));I.L=I.L.filter(e=>e&&e.x);I.gone=I.gone.filter(g=>g&&TRAD[g.k]);for(const k in I.x)if(!num(I.x[k]))delete I.x[k]}},
};
DV.on('worldReset',()=>Traditions.reset());
SAVE_MODS.Traditions=[()=>Traditions,'off'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{Traditions.mend()}catch(e){console.warn('Traditions',e)}return r}}
{const D=Society.day;Society.day=function(t){const r=D.apply(this,arguments);try{const y=Folk.year(),H=Traditions.h;if(!Traditions.off&&(!H.length||H[H.length-1].y<y))Traditions.yearly(y);Traditions.day(t)}catch(e){console.error('Traditions',e)}return r};
 const s=(t,k)=>Traditions.s(t,k);
 /* what customs change */
 const M=Polity.mod;Polity.mod=function(t,k){let v=M.apply(this,arguments);if(k==='trade'&&t&&t.trad&&!Traditions.off)v+=s(t,'open_table')*.05-s(t,'closed_door')*.04+(t.trad.G?.06:0);if(k==='craft')v+=s(t,'masters_piece')*.08;return v};
 const B=Tech.build;Tech.build=function(t){return B.apply(this,arguments)*(1+s(t,'help_build')*.1)};
 const L=Tech.lore;Tech.lore=function(t,ppl){return L.apply(this,arguments)*(1+(t.trad&&t.trad.G&&!Traditions.off?.1:0))};
 const E=Exodus.season;Exodus.season=function(t){const r=E.apply(this,arguments),I=t.mig;if(I&&I.ten)I.ten*=1-s(t,'open_table')*.12;return r};
 const H=Learning.hands;Learning.hands=function(ppl,l){H.apply(this,arguments);const t=ppl[0]&&Folk.tribes.get(ppl[0].tribe),v=s(t,'masters_piece');if(v)for(const p of ppl)if(SOC_CRAFT[p.role]&&(p.skill.craft||0)<.92)p.skill.craft=Math.min(.92,(p.skill.craft||0)+.0025*v)};
 const P=Folk.pair;Folk.pair=function(a,b,quiet){const r=P.apply(this,arguments),t=this.tribes.get(a.tribe);if(!quiet&&t&&!Traditions.off&&t.trad){Traditions.hit(t,'wed',.7);const x=Society.hh(a),y=Society.hh(b),g=s(t,'bride_gift');if(g>.15&&x&&y&&x!==y){const[f,o]=x.w>y.w?[x,y]:[y,x],v=Math.min(.6,(f.w-o.w)*.2)*g;if(v>.03){f.w-=v;o.w+=v;Folk.note(a,'Gifts went from one house to the other at the wedding')}}
   if(s(t,'free_heart')>.2){Psyche.feel(a,'joy',.2);Psyche.feel(b,'joy',.2)}if(s(t,'matched')>.2&&x&&y&&x!==y){const h1=Folk.byId.get(x.head),h2=Folk.byId.get(y.head);if(h1&&h2&&h1!==h2){Psyche.bond(h1,h2,.25);Psyche.bond(h2,h1,.25)}}}return r}}
/* children, visitors, deaths */
DV.on('personBorn',(c,m)=>{const t=Folk.tribes.get(c.tribe);if(!t||Traditions.off||!t.trad)return;Traditions.hit(t,'born',.35);const v=Traditions.s(t,'after_dead');if(v>.2&&Math.random()<v*.6){const f=Folk.byId.get(c.father),G=[m&&m.mother,m&&m.father,f&&f.mother,f&&f.father].map(i=>i&&Folk.byId.get(i)).filter(q=>q&&q.dead&&q.sex===c.sex);const g=G[0];if(g&&!Folk.member(t,q=>q!==c&&!q.dead&&q.name===g.name).length){c.name=g.name;c.namedFor=g.id;Folk.note(c,'Named after '+g.name+', a grandparent')}}});
{const D=Folk.die;Folk.die=function(p,why){const t=p&&!p.dead&&this.tribes.get(p.tribe),r=D.apply(this,arguments);if(t&&t.trad&&p.age>=14&&!Traditions.off)t.trad.dead=Math.min(12,(t.trad.dead||0)+(p.war||p.plague?1:.25));return r};
 const F=Psyche.fame;Psyche.fame=function(p,v,why){const r=F.apply(this,arguments);if(p&&!Traditions.off&&v>0){const t=Folk.tribes.get(p.tribe);if(t&&t.trad){Traditions.hit(t,'famed',v);if((p.fame||0)>.55&&!p.epi&&p.age>=18&&!/ the /.test(p.name)&&Traditions.s(t,'by_deed')>.25&&why){p.epi=/war|battle|foe|fight|siege|games/.test(why)?'the Strong':/art|song|play|making/.test(why)?'the Maker':/hunt|beast/.test(why)?'the Hunter':/abroad|book|learn/.test(why)?'the Learned':'the Known';Folk.note(p,'Is called '+p.name+' '+p.epi+' now')}}}return r};
 const T=Trade.end;Trade.end=function(p,t){const o=p.trade&&Folk.tribes.get(p.trade.to);if(o){Traditions.hit(o,'guests',.5);Traditions.hit(o,'trade',.5)}if(t)Traditions.hit(t,'trade',.4);return T.apply(this,arguments)};
 const S=Settle.finish;if(S)Settle.finish=function(b){const r=S.apply(this,arguments),t=b&&Folk.tribes.get(b.tribe);if(t)Traditions.hit(t,'build',.35);return r}}
/* to be seen: artists at their work, by the hall or the altar */
Doings.add('artwork',{name:'Making something beautiful',commit:9,work(p,t,dt){if((p.stT%1.4)<dt&&p.artist!=='song'&&p.artist!=='play')p.lunge=.2;if(p.stT>10||p.hunger>.7||p.thirst>.65){p.dutyT=W.time;Folk.done(p)}},why:p=>({song:'Hums the same line again and again.',play:'Walks up and down and speaks to nobody.',wall:'Mixes the red once more.'}[p.artist]||'It is not finished yet.')});
Doings.ideas.unshift((p,t,c)=>{if(!p.artist||Traditions.off||!t||c.hr<9||c.hr>17||c.storm||W.time-(p.dutyT||-1e9)<DAY*.5||!Doings.free(p))return false;const b=['theatre','village_hall','shrine','chapter_hall','workshop_hut'].map(k=>Doings.has(t,k)).find(Boolean)||p.home&&Settle.byId.get(p.home),d=b&&b.done?Settle.door(b):[t.camp.x+1,t.camp.y+1],r0=Eco.region(p.x,p.y),ok=q=>q&&Eco.region(q[0],q[1])===r0?q:null,s=ok(Doings.spot(d[0],d[1]+.5,.3,1.6))||ok(Doings.spot(t.camp.x+1,t.camp.y+1,.3,2.4));   /* a door that has been built up: near the fire of the town then */
   if(!s)return false;Folk.set(p,'artwork',s[0],s[1]);return true});

;
