/* ---- src/sim/influence.js ---- */
'use strict';
/* ===== Phase 4.4: Divine Influence – how each people comes to see the god, and what it does about it =====
   No people knows the player. Each intervention a people sees or suffers is first READ by that people (attribution):
   did a hidden power do this (the Unseen: the player, as far as anyone can tell), one of their own gods, the gods of
   an enemy, or was it a thing of nature? That depends on
     - how uncanny the deed looked: a light that heals from nowhere or a pillar of light can be nothing natural; a
       storm in a stormy season, a drought in summer, a quake in a land of quakes easily can (DIVINE_NATURE);
     - what they already believe: a people that has lived through the Unseen's deeds before sees its hand sooner; a
       teaching of a hidden maker makes it likelier, one that holds the world to be only nature makes it rarer; a
       people with its own god of storms gives a storm to that god.
   Only what a people puts down to the Unseen becomes its EXPERIENCE of the god: a help, a harm or a sign, weighed by
   what it really did to them (the healed, the dead and the ruined counted on the record), and whether it came when
   they were in need (sick, starving, at war, just struck by a disaster). From these experiences, which fade with the
   years, each people keeps its own PERCEPTION (no world-wide reputation):
     unknown        they have not met the god (or have forgotten)
     distant        they know it is there, but it has been silent for years, or it has only shown signs
     benevolent     its gifts far outweigh its blows
     protective     benevolent, and it came when they were in need
     hostile        its blows far outweigh its gifts
     unpredictable  great gifts and great blows both
   What a perception does (real consequences):
     - worship: how much a people's devotion feeds the god's energy (Divine.worship);
     - rites: thanksgiving at the holy place of a gift (with a share of the food), appeasement offerings that cost
       the stores, vigils to read an unpredictable will, prayers to call a silent god back;
     - places: where a great gift fell becomes a holy place, where a great blow fell a cursed one; a people seeks
       the first and shuns the second when it looks for a place to live (Folk.siteScore);
     - the Unseen as a god: a people that worships it gives it a name for what it is to them (the Giver, the Shield,
       the Wrathful, the Two-Faced, the Silent);
     - its next answer: a gift from a god thought hostile is met with suspicion, a blow from a god thought kind is a
       betrayal that shakes their faith, a blow from a feared god brings fear and offerings at once;
     - rulers: a gift in a ruler's reign is taken as the gods' favour to the ruler, a great blow under an unpopular
       ruler as a sign the ruler has lost it (Statecraft faction memory);
     - natural events: a people that has come to fear the Unseen may blame it for a drought or a flood it did not
       send (WorldEvents.interpret), and that wrong belief shapes its perception just the same. */
const infWx=R=>R&&R.x!=null?Env.wxAt(Eco.idx({x:R.x,y:R.y})):Env.wx;   /* the weather where the deed fell */
const DIVINE_NATURE={   /* kind of deed, and how uncanny it looks (0: wholly natural, 1: no nature could do it) */
  heal:{kind:'help',u:.85},heal_area:{kind:'help',u:.9},sign:{kind:'sign',u:1},
  lightning:{kind:'harm',u:.5,ctx:R=>infWx(R)==='storm'?.4:1},fire:{kind:'harm',u:.65},quake:{kind:'harm',u:.25},rupture:{kind:'harm',u:.55},
  flood:{kind:'harm',u:.3,ctx:R=>infWx(R)==='rain'||infWx(R)==='storm'?.5:1.2},storm:{kind:'harm',u:.45,ctx:R=>infWx(R)==='storm'?.4:1.2},drought:{kind:'harm',u:.2,ctx:()=>seasonAt()===1?.6:1.3},
  cold:{kind:'harm',u:.3,ctx:()=>seasonAt()===3?.4:2},meteor:{kind:'harm',u:.55},volcano:{kind:'harm',u:.35},
};
const PERCEPTS={
  unknown:{name:'Unknown',col:'#8f8a7c',epithet:'',text:'They do not know you are there.',worship:1},
  distant:{name:'Distant',col:'#9fb2c8',epithet:'the Silent',text:'They know a hidden power is there, but it keeps its distance.',worship:.7},
  benevolent:{name:'Benevolent',col:'#e3c46a',epithet:'the Giver',text:'They see you as a kind power that gives.',worship:1.4},
  protective:{name:'Protective',col:'#8fd08a',epithet:'the Shield',text:'They see you as their protector, who comes when they are in need.',worship:1.7},
  hostile:{name:'Hostile',col:'#e0735e',epithet:'the Wrathful',text:'They fear you as a power that strikes them.',worship:1.25},
  unpredictable:{name:'Unpredictable',col:'#c08ee0',epithet:'the Two-Faced',text:'They cannot tell what you want: you give and you strike.',worship:1.1},
};
const Influence={
  HL:{good:YEAR*4,bad:YEAR*4,need:YEAR*4,known:YEAR*6,silence:YEAR*3},
  of(t){if(!t)return null;return t.percept||(t.percept={known:0,good:0,bad:0,need:0,last:-1e9,t:W.time,label:'unknown',ex:[],places:[],riteT:-1e9,since:W.time})},
  /* the years fade what they lived through */
  decay(P){const dt=W.time-(P.t||W.time);if(dt<=0)return;for(const k of['good','bad','need','known','silence'])if(P[k])P[k]*=Math.pow(.5,dt/this.HL[k]);P.t=W.time},
  label(P){if(P.known<.15)return'unknown';const g=P.good,b=P.bad;if(W.time-P.last>YEAR*3)return'distant';   /* silent for years: whatever it was, it is far away now */
    if(g>1.2&&b>1.2&&Math.min(g,b)/Math.max(g,b)>.45)return'unpredictable';
    if(b>1&&b>g*1.5)return'hostile';
    if((P.silence||0)>=1.5&&P.silence>g*.8)return'distant';   /* it does not answer their prayers (covenant.js) */
    if(g>1&&g>b*1.5)return P.need>=g*.35&&g>1.2&&g>b*2?'protective':'benevolent';
    if(g+b<1)return'distant';
    return g>=b?'benevolent':'hostile'},
  name(t){const g=Faith.god(t,'unseen');return g?g.name:'the Unseen'},
  nature(d){return DIVINE_NATURE[d.id]||{kind:d.cat==='life'||d.cat==='miracle'?'help':d.cat==='ruin'||d.cat==='curse'?'harm':'sign',u:d.cat==='presence'?1:d.cat==='ruin'?.4:.7}},
  /* is this people in need right now: sick, starving, at war, just struck */
  inNeed(t){if(typeof Plague!=='undefined'&&Plague.in(t))return'the sickness';if(typeof WorldEvents!=='undefined'){if(WorldEvents.live('famine').some(e=>e.peoples[0]===t.id))return'the famine';
      const E=WorldEvents.list.find(e=>e.cat==='natural'&&e.peoples.includes(t.id)&&(!e.done||W.time-e.end<DAY*1.5));if(E)return E.name.toLowerCase()}
    if(typeof War!=='undefined'&&War.of(t).length)return'the war';
    const ppl=Folk.member(t,p=>!p.dead);if(ppl.length&&ppl.filter(p=>p.hp<.6||p.sick).length>ppl.length*.15)return'their wounds and sickness';return null},
  /* ---------- 1: who did it, as this people sees it ---------- */
  read(R,d,t,c){const N=this.nature(d),P=this.of(t);this.decay(P);const F=Faith.of(t);
    let u=N.u*(N.ctx?N.ctx(R):1);const own=d.dom&&Faith.god(t,d.dom);
    let p=u+P.known*.35+(Faith.has(t,'unseen_maker')?.25:0)+(Faith.god(t,'unseen')?.15:0)-(Faith.has(t,'dust')?.3:0)-(own?.2:0)+(typeof Covenant!=='undefined'?Covenant.bonus(t,R,N.kind):0);if(!c.touched)p*=.8;p=Math.max(.02,Math.min(.95,p));
    if(N.kind==='help'&&typeof Covenant!=='undefined'&&Covenant.prayed(t,R))return{to:'unseen',p:1};   /* they prayed to it, and the gift came: they know whose it is */
    if(Math.random()<p)return{to:'unseen',p};
    if(N.kind==='harm'){const enemy=[...Folk.tribes.values()].find(o=>o!==t&&(typeof War!=='undefined'&&War.enemy(t,o)||typeof Polity!=='undefined'&&Polity.feud(t,o)));
      if(own)return{to:'god',god:own,p};if(enemy&&Math.random()<.5)return{to:'enemy',enemy,p};return{to:'nature',p}}
    const g=own||Faith.chief(t);return g?{to:'god',god:g,p}:{to:'nature',p}},
  /* how much it weighed on them, from what it really did */
  weigh(R,d,t,c,kind){const L=(R.tribes&&R.tribes[t.id])||{};
    if(kind==='harm'){const v=(L.killed||0)+(L.hurt||0)*.25+(L.ruined||0)*.6+(L.damaged||0)*.15+(L.fields||0)*.3+(L.walls||0)*.2+(L.food||0)/50;return Math.min(6,v>0?.4+v*.8:c.touched?.4:.2)}
    if(kind==='help')return Math.min(5,c.touched?.3+c.touched*.6:.3);
    return Math.min(1,.3+(c.witnesses||0)*.04)},
  /* ---------- 2: what follows from the reading ---------- */
  after(R,d,t,c,rd){const kind=this.nature(d).kind,G=rd.to==='unseen'?this.name(t):null,F=Faith.of(t);let text='';
    if(rd.to==='unseen'){const P=this.of(t),L0=P.label,w=this.weigh(R,d,t,c,kind),need=kind==='help'?(R.need&&R.need[t.id])||this.inNeed(t):null;   /* the need they were in when it came (Divine 'cast') */const e={kind,w,need,at:W.time,rid:R.id,power:d.id,x:R.x,y:R.y,what:R.name};
      text=this.respond(t,P,e,L0,R)||'';const sr=P.seer&&Folk.byId.get(P.seer);if(sr&&!sr.dead)text+=' The seer '+sr.name+' told them '+(kind==='help'?'it was a gift, and how to give thanks for it':kind==='harm'?'it was a warning, and what they must not do again':'what the sign meant')+'.';this.experience(t,e,R)}
    else if(rd.to==='god'){const g=rd.god;if(kind==='help'){g.fav=Math.min(99,(g.fav||0)+2);text='The '+t.name+' gave thanks to '+g.name+' for it.'}else if(kind==='harm'){g.fav=Math.min(99,(g.fav||0)+1);text='The '+t.name+' believed '+g.name+' was angry with them.'}else text='The '+t.name+' took it for a sign from '+g.name+'.'}
    else if(rd.to==='enemy'){text='The '+t.name+' said the gods of the '+rd.enemy.name+' had done this to them.';if(typeof Migrate!=='undefined')Migrate.rel(t,rd.enemy,-10)}
    else text=kind==='sign'?'':'The '+t.name+' held it to be a thing of nature.';
    c.reading={to:rd.to,god:rd.to==='god'?rd.god.name:rd.to==='unseen'?G:'',enemy:rd.enemy?rd.enemy.name:'',text,label:this.of(t).label};
    if(text){Divine.note(R,text,true);if(rd.to!=='nature'||c.touched)Folk.event(t,text,'faith')}},
  /* how they answer, by what they already believed of the god */
  respond(t,P,e,L0,R){const F=Faith.of(t),n=this.name(t),ch=Folk.byId.get(t.chief),T=ch&&typeof Polity!=='undefined'?'the '+Polity.title(t,ch)+' '+ch.name:'',S=typeof Statecraft!=='undefined'?Statecraft:null;let s='';
    if(e.kind==='help'){
      if(L0==='hostile'){e.w*=.6;s='The '+t.name+' did not trust the gift: why would '+n+', who had struck them, now be kind?'}
      else if(L0==='benevolent'||L0==='protective'){F.dev=Math.min(1,F.dev+.05);s='The '+t.name+' praised '+n+', who had been good to them before'+(e.need?', and came again in '+e.need:'')+'.'}
      else s=e.need?'In '+e.need+', the '+t.name+' felt that a hidden power had come to help them.':'The '+t.name+' felt that a hidden power had been kind to them.';
      if(T&&S&&e.w>=1){S.mem(t,'commons',3);S.mem(t,'priests',3);s+=' They took it as a sign that the gods favoured '+T+'.'}}
    else if(e.kind==='harm'){
      if(L0==='benevolent'||L0==='protective'){e.w*=1.5;F.dev=Math.max(0,F.dev-.1);s='The '+t.name+' could not understand why '+n+', who had been good to them, now struck them; some lost their faith.'}
      else if(L0==='hostile'){F.dev=Math.min(1,F.dev+.05);s='The '+t.name+' feared '+n+' more than ever, and hurried to appease '+(Faith.god(t,'unseen')?.sex==='F'?'her':'it')+' with gifts.';this.rite(t,P,'offering',1)}
      else if(L0==='unpredictable')s='The '+t.name+' wondered what they had done to turn '+n+' against them again.';
      else s='The '+t.name+' felt that a hidden power had struck them.';
      if(T&&S&&e.w>=2&&t.content!=null&&t.content<45){S.mem(t,'commons',-5);s+=' Many said '+T+' had brought the anger down on them.'}}
    else{if(L0==='hostile'){F.dev=Math.min(1,F.dev+.03);s='The '+t.name+' dreaded the sign of '+n+' and kept a vigil.';this.rite(t,P,'omen',1)}else if(L0==='unknown')s='The '+t.name+' wondered what power had shown itself to them.';else s='The '+t.name+' saw in it the sign of '+n+'.'}
    return s},
  /* ---------- 3: the experience, the perception, the places ---------- */
  experience(t,e,R){const P=this.of(t);this.decay(P);const L0=P.label;
    if(e.kind==='help'){P.good+=e.w;if(e.need)P.need+=e.w}else if(e.kind==='harm')P.bad+=e.w;
    P.known=Math.min(1,P.known+.12+.05*e.w);P.last=W.time;P.ex.push({kind:e.kind,w:Math.round(e.w*100)/100,need:e.need||'',at:W.time,when:Folk.when(),what:e.what,rid:e.rid||0,mis:e.mis||0});if(P.ex.length>30)P.ex.shift();
    /* holy and cursed places */
    if(e.x!=null&&(e.kind==='help'&&e.w>=2||e.kind==='harm'&&e.w>=2)){const k=e.kind==='help'?'holy':'cursed';if(!P.places.some(q=>q.kind===k&&Math.hypot(q.x-e.x,q.y-e.y)<6)){
        P.places.push({kind:k,x:e.x,y:e.y,at:W.time,when:Folk.when(),what:(k==='holy'?'where '+(e.what||'the gift').toLowerCase()+' came to them':'where '+(e.what||'the blow').toLowerCase()+' struck them'),rid:e.rid||0});if(P.places.length>8)P.places.shift();
        Folk.event(t,k==='holy'?'The '+t.name+' hold the place where '+this.name(t)+' helped them to be holy.':'The '+t.name+' call the place where '+this.name(t)+' struck them cursed, and will not settle there.','faith');if(R)Divine.note(R,'The '+t.name+' made it a '+k+' place.',true)}}
    this.relabel(t,P,L0)},
  relabel(t,P,L0){P.label=this.label(P);if(P.label===L0)return;P.since=W.time;const K=PERCEPTS[P.label],g=Faith.god(t,'unseen');
    if(g&&K.epithet){g.title=K.epithet;g.char=P.label}
    if(P.label!=='unknown')Folk.event(t,(L0==='unknown'?'The '+t.name+' have come to know a hidden power: ':'The '+t.name+' have changed how they see '+this.name(t)+': ')+K.text.replace(/^They /,'they ').replace(/you/g,g?g.name:'it')+(g&&K.epithet?' They call '+(g.sex==='F'?'her':'it')+' '+K.epithet+'.':''),'faith')},
  /* ---------- 4: the rites a perception keeps ---------- */
  rite(t,P,kind,now){if(t.moving||t.rite&&W.time<t.rite.until)return null;const n=this.name(t),holy=P.places.filter(q=>q.kind==='holy'&&Math.hypot(q.x-t.camp.x,q.y-t.camp.y)<18).pop(),F=Faith.of(t);
    const o={god:n,quiet:0};let cost=0;
    if(kind==='thanks'){o.subj='the gifts of '+n;o.mode='ring';if(holy){o.x=holy.x;o.y=holy.y;o.subj='at the holy place '+holy.what}cost=.02}
    else if(kind==='offering'){o.subj='to appease '+n;o.fire=1;cost=.07*(P.appease||1)}
    else if(kind==='omen'){o.subj='to read the will of '+n;o.mode='vigil';o.dur=DAY*.12}
    else if(kind==='call'){kind='offering';o.subj='to call '+n+' back';o.mode='ring';cost=.02}
    const R=Rites.start(t,kind,o);if(!R)return null;P.riteT=W.time;if(cost){const lost=t.store*cost;t.store-=lost;P.given=(P.given||0)+lost}F.dev=Math.min(1,F.dev+.02);
    if(!now||kind!=='offering')Folk.event(t,'The '+t.name+' '+(kind==='thanks'?'gave thanks to '+n+(holy?' at their holy place':'')+' and shared out food':kind==='omen'?'kept a vigil to read the will of '+n:o.subj.startsWith('to call')?'prayed and made offerings to call '+n+' back to them':'gave part of their stores to appease '+n)+'.','faith');return R},
  daily(){if(!Folk.tribes)return;for(const t of Folk.tribes.values()){const P=t.percept;if(!P)continue;this.decay(P);const L0=P.label;this.relabel(t,P,L0);if(P.label==='unknown'||t.members.size<5)continue;
      const m=typeof Covenant!=='undefined'?Covenant.riteMul(t):1;if(!m)continue;   /* a law of their faith may double the rites, or forbid them */
      const since=(W.time-P.riteT)*m,L=P.label;
      if((L==='benevolent'||L==='protective')&&since>YEAR*.5&&Math.random()<.35*m)this.rite(t,P,'thanks');
      else if(L==='hostile'&&since>YEAR*.4&&Math.random()<.4)this.rite(t,P,'offering');
      else if(L==='unpredictable'&&since>YEAR*.5&&Math.random()<.35)this.rite(t,P,'omen');
      else if(L==='distant'&&since>YEAR&&P.known>.25&&Math.random()<.25){this.rite(t,P,'call');const F=Faith.of(t);F.dev=Math.max(0,F.dev-.01)}}},
  /* a natural event put down to the Unseen (events.js WorldEvents.interpret) */
  blame(E,t,w){const P=this.of(t);this.decay(P);const L0=P.label;this.experience(t,{kind:'harm',w,at:W.time,what:E.name,x:null,y:null,mis:1},null);return L0},
  /* ---------- keeping ---------- */
  save(){const o={};for(const t of Folk.tribes.values())if(t.percept)o[t.id]=t.percept;return JSON.parse(JSON.stringify(o))},
  load(S){if(!S||typeof S!=='object'||!Folk.tribes)return;for(const id in S){const t=Folk.tribes.get(+id),P=S[id];if(!t||!P)continue;t.percept=Object.assign({known:0,good:0,bad:0,need:0,last:-1e9,t:W.time,label:'unknown',ex:[],places:[],riteT:-1e9,since:W.time},P)}},
};
/* the shared reaction of every power (divine.js), now read by each people before it is felt */
Divine.react=function(R,d,how){for(const k in R.civs){const c=R.civs[k],t=Folk.tribes.get(+k);if(!t||!c.witnesses&&!c.touched)continue;
    const w=Math.min(1,(c.witnesses+c.touched*2)/5),v=(d.awe||1)*R.intensity*w*.5,rd=Influence.read(R,d,t,c);
    if(typeof Faith!=='undefined'&&v>0){if(rd.to==='unseen')Faith.feel(t,'unseen',v,how&&how.why?how.why(t,c):null);else if(rd.to==='god')Faith.feel(t,rd.god.dom,v*.8,how&&how.why?how.why(t,c):null);
      if(d.dom)Faith.feel(t,d.dom,v*.5);const F=Faith.of(t);F.dev=Math.min(1,(F.dev||0)+.02*v*(rd.to==='nature'?.3:1))}
    if(how&&how.text){const s=how.text(t,c);if(s){Folk.event(t,s,'faith');this.note(R,s,true)}}
    Influence.after(R,d,t,c,rd);
    R.significance=Math.max(R.significance,Math.min(3,Math.floor(v*2)))}
  if(R.significance>=3&&typeof History!=='undefined'){const t=Folk.tribes.get(+Object.keys(R.civs)[0]);if(t)History.add(t,R.secondary.length?R.secondary[R.secondary.length-1].text:R.name,'faith')}};
/* worship feeds the god by how each people sees it */
Divine.worship=function(){let w=0;for(const t of Folk.tribes.values()){const P=t.percept,m=P?PERCEPTS[P.label].worship:1;w+=(t.faith?t.faith.dev||0:0)*t.members.size*m}return w};
/* a people seeks its holy places and shuns its cursed ones when it looks for a place to live */
{const S0=Folk.siteScore;Folk.siteScore=function(x,y,self){let v=S0.apply(this,arguments);const P=self&&self.percept;if(P&&P.places.length)for(const q of P.places){const d=Math.hypot(q.x-x,q.y-y);if(q.kind==='cursed'&&d<8)v-=8*(1-d/8);else if(q.kind==='holy'&&d<7)v+=1.2*(1-d/7)}return v}}
/* the need each people was in at the moment of the deed (a healing may have ended it by the time they react) */
Divine.on('cast',R=>{if(!R||!Folk.tribes)return;const N={};for(const t of Folk.tribes.values()){const n=Influence.inNeed(t);if(n)N[t.id]=n}R.need=N});
DV.on('simStep',sd=>{Influence.acc=(Influence.acc||0)+sd;if(Influence.acc>=DAY*.5){Influence.acc=0;Influence.daily()}});
{const S0=Divine.save,L0=Divine.load;Divine.save=function(){const o=S0.apply(this,arguments);o.percept=Influence.save();return o};Divine.load=function(S){const r=L0.apply(this,arguments);Influence.load(S&&S.percept);return r}}

;
