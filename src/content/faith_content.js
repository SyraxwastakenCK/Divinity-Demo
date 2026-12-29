/* ---- src/content/faith_content.js ---- */
'use strict';
/* ===== Phase 3.5: the content of faith - teachings, festivals, religious events, omens =====
   Everything here is data the faith engine (src/sim/faith.js) reads; nothing is hard-wired there. To add to the faith
   of the world, add an entry to one of these tables (see docs/EXPANDING.md, "Faith"). Every function receives the tribe
   t and its faith F (Faith.of(t)); helpers: Faith.god(t,dom), Faith.chief(t), Faith.has(t,tenetId), Faith.feel(t,dom,v,why),
   F.awe[dom], F.mem[dom], F.count[riteKind], t.stats, t.knows, t.era, SPECIES, Herd, Settle.

   TENETS: teachings a faith can come to hold. One per axis (afterlife, creation, beasts, rule, practice, outsiders, purity,
   time). A tenet comes to a tribe in a vision of its shaman or the preaching of a prophet, born of what the tribe has
   lived through; it can be refused (dissent), and a refused teaching can split a tribe and found a new branch of the faith.
     axis     which question it answers (a faith holds one answer per axis)
     name     short name; text: one sentence of what they believe
     w(t,F)   how likely a vision brings it now (0: it cannot); vision(t,F,who): how the vision is told (optional)
     mod      what it changes in their lives: heal, sick, fertility, devDecay, borrow, convert, feast, spareYoung,
              hunt (see Faith.mod and where it is read); burial: the custom of the dead it brings
     fests    festivals it brings with it (FESTIVALS ids)
   FESTIVALS: what a tribe keeps through the year.
     name, season (0 spring .. 3 winter; null: not seasonal), every ('year' | 'moon'), time ('dawn' | 'day' | 'dusk' | 'night'),
     mode (how they keep it, Rites: ring, dance, bonfire, procession, vigil, feast, water, games, lanterns, masks),
     dom (needs a god of this domain), tenet (needs this teaching), cond(t,F) (more conditions), dur (days),
     text(t,g) (how the chronicle tells it), effect(t,F,g) (what it does)
   EVENTS: religious events in a tribe: visions, prophets, miracles, crises of faith, sacred places found, martyrs...
           optional cool: years before the same event may happen again in that tribe (default 1).
     chance(t,F): chance per year (0: not now); run(t,F): what happens
   OMENS: signs in the sky the whole world sees (an eclipse, a comet, a blood moon). chance: per year; run(): what
     happens; dur (days) and draw (Omens.draw) for the sky. */
const TENETS={
  /* --- after death --- */
  reborn:{axis:'afterlife',name:'The dead are born again',text:'A child carries the soul of an ancestor; names are given back to the newborn.',
    w:(t,F)=>(t.stats.born||0)>8&&(F.oldDead||0)>=2?2:0,mod:{fertility:1.12},fests:['naming_feast']},
  underworld:{axis:'afterlife',name:'The land beneath',text:'The dead go down into the land beneath, and need food and tools for the road.',
    w:(t,F)=>Faith.god(t,'death')?3:(F.awe.death||0)>6?1:0,burial:'grave',fests:['feast_of_dead']},
  sky_home:{axis:'afterlife',name:'The dead go to the stars',text:'The smoke of the dead rises to the sky, where they shine as stars.',
    w:(t,F)=>(Faith.god(t,'sky')||Faith.god(t,'sun')||F.sawStar)?2.5:0,burial:'pyre',fests:['star_watch']},
  ancestors_watch:{axis:'afterlife',name:'The ancestors watch',text:'The dead stay near the camp and watch over the living.',
    w:(t,F)=>(t.graves||[]).length>=4||Faith.god(t,'hero')?2.5:0,mod:{devDecay:.6},fests:['ancestors_day']},
  dust:{axis:'afterlife',name:'Dust to dust',text:'After death there is nothing; what matters is this life.',
    w:(t,F)=>F.gods.length<=1&&F.dev<.3?1.2:0,mod:{devDecay:1.6,hunt:1.08}},
  /* --- how the world began --- */
  unseen_maker:{axis:'creation',name:'The hidden maker',text:'A power no one has seen shaped the land and moves it still.',
    w:(t,F)=>(F.awe.unseen||0)>4?4:0,fests:['day_of_unseen']},
  world_egg:{axis:'creation',name:'The world egg',text:'Earth and sky were one egg; the first god broke it in two.',
    w:(t,F)=>Faith.god(t,'earth')&&(Faith.god(t,'sky')||Faith.god(t,'sun'))?2:Faith.god(t,'earth')?.8:0},
  cyclic:{axis:'creation',name:'The turning world',text:'The world dies every winter and is born again every spring.',
    w:(t,F)=>Faith.god(t,'sun')||Faith.god(t,'winter')||t.knows.farming?1.6:0,fests:['new_fire']},
  beast_born:{axis:'creation',name:'Children of the beast',text:'The first people were born of their totem animal.',
    w:(t,F)=>t.culture.totem?2:0},
  fire_born:{axis:'creation',name:'Born of the fire mountain',text:'The first people climbed out of the burning mountain.',
    w:(t,F)=>(F.awe.fire||0)>8?3:0,fests:['great_fire']},
  /* --- the beasts --- */
  kin_of_beasts:{axis:'beasts',name:'Kin of the beasts',text:'Beasts are our kin: the hunter asks forgiveness, spares the young and the mothers.',
    w:(t,F)=>Faith.god(t,'beast')||t.culture.totem?2:0,mod:{spareYoung:1,hunt:.92}},
  lords_of_beasts:{axis:'beasts',name:'Masters of the beasts',text:'The gods gave the beasts to people to hunt and to herd.',
    w:(t,F)=>Object.values(t.stats.kills||{}).reduce((a,b)=>a+b,0)>25||t.knows.herding?1.6:0,mod:{hunt:1.1},fests:['great_hunt']},
  /* --- who rules --- */
  god_chief:{axis:'rule',name:'The chief is of the gods',text:'The chief descends from the chief of the gods; the line of chiefs is holy.',
    w:(t,F)=>F.gods.length>=2&&t.rulers.length>=2?1.5:0,on:t=>{t.culture.hereditary=true}},
  shaman_speaks:{axis:'rule',name:'The shaman speaks for the gods',text:'No chief decides against the word of the shaman.',
    w:(t,F)=>t.shaman&&F.dev>.4?1.6:0,mod:{devDecay:.7}},
  all_equal:{axis:'rule',name:'All are equal before the spirits',text:'The elders choose the chief; no family is above another.',
    w:(t,F)=>!t.culture.hereditary?1.2:0,on:t=>{t.culture.hereditary=false}},
  /* --- practice --- */
  sacrifice:{axis:'practice',name:'Blood sacrifice',text:'The gods are fed with the blood of the best beast of the herd.',
    w:(t,F)=>t.knows.herding&&(F.count&&F.count.offering||0)>=1?2.2:0,fests:['sacrifice_day']},
  fasting:{axis:'practice',name:'Fasting',text:'Hunger cleanses: before the great days they eat nothing.',
    w:(t,F)=>Faith.god(t,'moon')||(F.droughts||0)>=1?1.6:.3,mod:{sick:.92},fests:['moon_fast']},
  feasting:{axis:'practice',name:'The gods love a feast',text:'Plenty shared is worship: every festival is a feast.',
    w:(t,F)=>t.store>t.members.size*4?2:0,mod:{feast:1.6},fests:['harvest_feast']},
  ecstatic:{axis:'practice',name:'The trance dance',text:'In the drum and the dance the spirits come into the dancers.',
    w:(t,F)=>Faith.god(t,'forest')||Faith.god(t,'unseen')||(F.count&&F.count.festival||0)>=4?1.8:0,mod:{heal:1.15},fests:['mask_dance']},
  /* --- strangers --- */
  zeal:{axis:'outsiders',name:'Spread the word',text:'Every people should know the true gods.',
    w:(t,F)=>t.era>=2&&F.dev>.5?1.5:0,mod:{convert:2.5}},
  closed:{axis:'outsiders',name:'The faith of the blood',text:'The gods are ours alone; strangers may not share them.',
    w:(t,F)=>F.gods.length>=2?1:0,mod:{borrow:0,convert:0}},
  open_arms:{axis:'outsiders',name:'Many paths',text:'Every people has its own gods, and all of them are honoured.',
    w:(t,F)=>(F.borrowed||0)>=1?2.5:.6,mod:{borrow:2.2}},
  /* --- purity --- */
  water_purity:{axis:'purity',name:'Cleansed by water',text:'Water washes away sickness and sin: they bathe before every rite.',
    w:(t,F)=>Faith.god(t,'water')?2.2:0,mod:{sick:.85},fests:['water_blessing']},
  fire_purity:{axis:'purity',name:'Cleansed by fire',text:'Fire makes all things clean: the dead are burned, sick huts are burned.',
    w:(t,F)=>Faith.god(t,'fire')?2.2:0,mod:{sick:.9},burial:'pyre'},
  /* --- time and fate --- */
  fate:{axis:'time',name:'Written in the stars',text:'Everything is foretold; the signs in the sky must be read.',
    w:(t,F)=>F.sawStar||(F.omens||0)>=1?2.5:0},
  end_days:{axis:'time',name:'The end of days',text:'The world will end in fire and a new one will rise.',
    w:(t,F)=>(F.awe.fire||0)>6&&(F.omens||0)>=1?2:0,mod:{devDecay:.5}}
};
const FESTIVALS={
  /* seasonal festivals of the gods */
  spring_flood:{name:'the spring flood',season:0,time:'day',mode:'water',dom:'water',dur:.18,text:(t,g)=>'The '+t.name+' went down to the water to greet '+g+', who brings the spring flood.'},
  rain_feast:{name:'the rain feast',season:0,time:'dusk',mode:'dance',dom:'storm',dur:.2},
  first_thunder:{name:'the first thunder',season:0,time:'dusk',mode:'bonfire',dom:'sky',dur:.18},
  green_days:{name:'the green days',season:0,time:'day',mode:'games',dom:'forest',dur:.2,text:(t,g)=>'The young of the '+t.name+' ran races in the green days of '+g+'.'},
  calving:{name:'the calving',season:0,time:'dawn',mode:'procession',dom:'herd',dur:.18},
  midsummer:{name:'midsummer',season:1,time:'dusk',mode:'bonfire',dom:'sun',dur:.22,text:(t,g)=>'On midsummer night the '+t.name+' leapt over the fires of '+g+'.'},
  the_climb:{name:'the climb',season:1,time:'dawn',mode:'procession',dom:'mountain',dur:.2},
  harvest:{name:'harvest',season:2,time:'dusk',mode:'feast',dom:'earth',dur:.22,text:(t,g)=>'The '+t.name+' gave the first sheaves to '+g+' and feasted.'},
  great_fire:{name:'the great fire',season:2,time:'night',mode:'bonfire',dom:'fire',dur:.22},
  hunt_feast:{name:'the hunt feast',season:2,time:'dusk',mode:'feast',dom:'beast',dur:.2},
  night_of_dead:{name:'the night of the dead',season:2,time:'night',mode:'lanterns',dom:'death',dur:.22,text:(t,g)=>'On the night of the dead the '+t.name+' carried lights to the graves for '+g+'.'},
  ancestors_day:{name:'the ancestors\' day',season:2,time:'day',mode:'procession',dur:.2,cond:(t,F)=>Faith.god(t,'hero')||Faith.has(t,'ancestors_watch'),text:t=>'The '+t.name+' walked to the graves of their ancestors.'},
  long_night:{name:'the long night',season:3,time:'night',mode:'vigil',dom:'moon',dur:.25,text:(t,g)=>'The '+t.name+' sat awake through the long night of '+g+'.'},
  midwinter:{name:'midwinter',season:3,time:'night',mode:'bonfire',dom:'winter',dur:.22},
  forge_night:{name:'the forge night',season:3,time:'night',mode:'ring',dom:'craft',dur:.18},
  /* festivals that come with a teaching */
  naming_feast:{name:'the feast of returned names',season:0,time:'dusk',mode:'feast',tenet:'reborn',dur:.18},
  feast_of_dead:{name:'the meal for the dead',season:2,time:'dusk',mode:'feast',tenet:'underworld',dur:.2,text:t=>'The '+t.name+' set food on the graves and ate with their dead.'},
  star_watch:{name:'the star watch',season:1,time:'night',mode:'vigil',tenet:'sky_home',dur:.22,text:t=>'The '+t.name+' sat under the stars, naming their dead among them.'},
  day_of_unseen:{name:'the day of the Unseen',season:3,time:'day',mode:'masks',tenet:'unseen_maker',dur:.2,text:t=>'Masked, the '+t.name+' danced for the hidden maker, so the land would stay still.'},
  new_fire:{name:'the new fire',season:0,time:'dawn',mode:'bonfire',tenet:'cyclic',dur:.18,text:t=>'All fires of the '+t.name+' were put out, and a new fire was lit for the new year.'},
  great_hunt:{name:'the great hunt',season:2,time:'dusk',mode:'games',tenet:'lords_of_beasts',dur:.2},
  sacrifice_day:{name:'the day of blood',season:2,time:'dawn',mode:'ring',tenet:'sacrifice',dur:.15,
    effect:(t,F,g)=>{const H=typeof Herd!=='undefined'?Herd.of(t):[];if(H.length>4){const a=H.sort((a,b)=>Eco.mass(b)-Eco.mass(a))[0];Eco.die(a,'sacrificed');F.dev=Math.min(1,F.dev+.08);Folk.event(t,'The '+t.name+' sacrificed their finest '+a.sp.name.toLowerCase()+' to '+(g||'their gods')+'.','faith')}}},
  moon_fast:{name:'the moon fast',season:null,every:'moon',time:'night',mode:'vigil',tenet:'fasting',dur:.2,effect:(t,F)=>{F.dev=Math.min(1,F.dev+.02)}},
  harvest_feast:{name:'the great feast',season:2,time:'dusk',mode:'feast',tenet:'feasting',dur:.22,effect:t=>{t.store=Math.max(0,t.store-t.members.size*.5)}},
  mask_dance:{name:'the trance dance',season:1,time:'night',mode:'masks',tenet:'ecstatic',dur:.22},
  water_blessing:{name:'the water blessing',season:0,time:'dawn',mode:'water',tenet:'water_purity',dur:.18,text:t=>'The '+t.name+' bathed in the water at dawn to wash the year away.'},
  /* every moon, with a moon goddess */
  full_moon:{name:'the full moon',season:null,every:'moon',time:'night',mode:'dance',dom:'moon',dur:.15,quiet:1}
};
const FAITH_EVENTS={
  /* a vision: a new teaching (Faith.reveal) */
  vision:{chance:(t,F)=>t.shaman&&F.gods.length?1.1*(.5+F.dev):0,run:(t,F)=>Faith.reveal(t,Folk.byId.get(t.shaman),'vision')},
  /* a prophet rises among the people and preaches; a teaching against the faith may split the tribe */
  prophet:{chance:(t,F)=>F.gods.length&&t.members.size>=14?.35:0,run:(t,F)=>{const p=Folk.member(t,q=>q.age>=20&&q.id!==t.shaman&&q.id!==t.chief&&q.trait.spirit>.7).sort((a,b)=>b.trait.spirit-a.trait.spirit)[0];if(p)Faith.reveal(t,p,'prophet')}},
  /* a crisis of faith: hard times though they gave offerings */
  doubt:{chance:(t,F)=>F.gods.length>=2&&(F.hard||0)>=2&&(F.count&&F.count.offering||0)>=1?.6:0,run:(t,F)=>{const g=F.gods.filter(g=>g.dom!=='hero').sort((a,b)=>(a.fav||0)-(b.fav||0))[0];if(!g)return;F.dev=Math.max(0,F.dev-.15);
    if((g.fav||0)<6&&F.gods.length>2){F.gods=F.gods.filter(x=>x!==g);(F.forgotten||(F.forgotten=[])).push(g.name);Folk.event(t,'The '+t.name+' stopped praying to '+g.name+': the god had not helped them. Only the old remember the name now.','faith')}
    else Folk.event(t,'Hard times shook the faith of the '+t.name+': some no longer believe that '+g.name+' hears them.','faith')}},
  /* a miracle: one near death recovers before the shaman */
  miracle:{cool:3,chance:(t,F)=>t.shaman&&F.dev>.4&&(t.stats.fevers||0)>3?.5:0,run:(t,F)=>{const s=Folk.byId.get(t.shaman),g=Faith.chief(t);if(!s||!g)return;F.dev=Math.min(1,F.dev+.12);g.fav+=5;
    Folk.event(t,'A miracle, the '+t.name+' say: a dying child rose from the fever when '+s.name+' called on '+g.name+'.','faith')}},
  /* a holy place found far out: a spring, an old stone, a strange tree */
  sacred_place:{chance:(t,F)=>F.gods.length&&(F.places||[]).length<3?.4:0,run:(t,F)=>{const k=['a spring that never dries','a stone that sings in the wind','a tree struck by lightning that still lives','a cave with painted walls'][Math.floor(Math.random()*4)];
    (F.places||(F.places=[])).push({what:k,at:W.time,when:Folk.when()});Faith.feel(t,'unseen',1.5);F.dev=Math.min(1,F.dev+.05);Folk.event(t,'Hunters of the '+t.name+' found '+k+'; the place is holy to them now.','faith')}},
  /* a white beast is born in the herd or seen in the wild */
  white_beast:{chance:(t,F)=>Faith.god(t,'beast')||Faith.god(t,'herd')||t.culture.totem?.3:0,run:(t,F)=>{const sp=t.culture.totem&&SPECIES[t.culture.totem]?SPECIES[t.culture.totem].name.toLowerCase():'deer';F.dev=Math.min(1,F.dev+.08);Faith.feel(t,'beast',3,'the white '+sp+' they saw');
    Folk.event(t,'A white '+sp+' was seen near the camp of the '+t.name+': a messenger of the gods, they say. No one may harm it.','faith')}},
  /* the faith passes to a new shaman, who changes the rites */
  new_rite:{chance:(t,F)=>F.cust.fests.length>=3&&F.dev>.3?.25:0,run:(t,F)=>{const f=F.cust.fests[Math.floor(Math.random()*F.cust.fests.length)],modes=['dance','bonfire','procession','vigil','feast','lanterns','masks'],m=modes.filter(x=>x!==f.mode)[Math.floor(Math.random()*6)];
    Folk.event(t,'The '+t.name+' began to keep '+f.name+' differently: '+({dance:'with a dance',bonfire:'round a great fire',procession:'walking in procession',vigil:'sitting a silent vigil',feast:'with a feast',lanterns:'carrying lights',masks:'in masks'}[m])+' now.','faith');f.mode=m}}
};
const OMENS={
  eclipse:{chance:.22,dur:.12,run:()=>{for(const t of Folk.tribes.values()){const F=Faith.of(t);F.omens=(F.omens||0)+1;Faith.feel(t,'sun',2.5,'the day the sun went dark');Faith.feel(t,'unseen',1.5);
      const g=Faith.god(t,'sun')||Faith.god(t,'moon');Folk.event(t,'The sun went dark in the middle of the day. The '+t.name+' '+(g?'cried out to '+g.name+' until the light came back.':'hid by their fire in terror.'),'faith');
      if(g&&!t.rite)Rites.start(t,'omen',{subj:'the dark sun',god:g.name,mode:'vigil',dur:DAY*.1,quiet:1})}History.add(null,'The sun went dark: an eclipse.','faith')}},
  comet:{chance:.15,dur:3,run:()=>{for(const t of Folk.tribes.values()){const F=Faith.of(t);F.omens=(F.omens||0)+1;Faith.feel(t,'sky',2,'the long-haired star');const doom=Faith.has(t,'end_days')||Faith.has(t,'fate');
      Folk.event(t,'A long-haired star hung in the night sky. The '+t.name+' '+(doom?'read it as a sign that the end is near, and fasted.':'took it for a messenger of the gods.'),'faith');if(doom)F.dev=Math.min(1,F.dev+.1)}History.add(null,'A comet hung in the sky for three nights.','faith')}},
  blood_moon:{chance:.2,dur:.4,run:()=>{for(const t of Folk.tribes.values()){const F=Faith.of(t);F.omens=(F.omens||0)+1;Faith.feel(t,'moon',2,'the night the moon turned red');const g=Faith.god(t,'moon')||Faith.god(t,'death');
      Folk.event(t,'The moon rose red as blood. '+(g?'The '+t.name+' gave gifts to '+g.name+'.':'The '+t.name+' did not sleep that night.'),'faith')}History.add(null,'The moon turned red: a blood moon.','faith')}}
};

;
