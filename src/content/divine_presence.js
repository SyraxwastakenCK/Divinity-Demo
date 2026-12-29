/* ---- src/content/divine_presence.js ---- */
'use strict';
/* ===== The quiet powers =====
   A god does not only strike and heal. Two powers move the sky itself (sky.js: Sky.inject pushes the air up or down over
   a place, and what follows is the weather's own work: the rain needs vapour, it wets the soil, it fills the rivers'
   land, and it is carried off by the wind), and two speak to minds:
     rain      Call the rain       air is lifted over the land: cloud gathers, and it rains if the air has water in it
     clear     Clear the sky       air sinks: rain stops, cloud thins, the sun dries the ground
     inspire   Inspiration         one mind sees further: the people's present inquiry leaps ahead (tech.js)
     dream     Dream of peace      the chief of a people dreams; whether the dream is heeded depends on the dreamer and
                                   on how the people see the god: feuds may be laid down, a war may be broken off */
MIR({id:'rain',cat:'life',name:'Call the rain',icon:'rain',target:'area',radius:true,dom:'storm',awe:.45,area:o=>o.r+6,
  desc:'Lift the air over a land until cloud gathers and rain falls. It is real rain: it needs moist air, wets the soil and the fields, and drifts with the wind. Over a bone-dry inland sky it comes slowly.',
  dur:o=>.3+.25*o.intensity,cost:o=>5+o.r+3*o.intensity,cool:.4,
  apply(R,o,T){Presence.hush('clear',T.x,T.y,o.r);const k=Sky.cell(T.x,T.y);R.m0=Sky.m[k];R.p0=Sky.P[k];Divine.note(R,'The air over the land began to rise'+(Sky.q[k]<.4?', but there was little water in it.':', and clouds gathered.'));return{dur:.3+.25*o.intensity,x:T.x,y:T.y,r:o.r+4,amt:.5+.35*o.intensity,best:0}},
  tick(E,sd,R){Sky.inject(E.x,E.y,E.r+6,E.amt*sd/DAY*9);const k=Sky.cell(E.x,E.y);E.best=Math.max(E.best,Sky.P[k]);
    /* the thirsty land is the measure of the gift */
    if(!E.fell&&Sky.P[k]>.25){E.fell=1;R.wetAt=W.time;Divine.note(R,'Rain began to fall.');for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-E.x,t.camp.y-E.y)<E.r+10&&(R.m0||.5)<Sky.mn[seasonAt()][k]*.8)Miracles.touch(R,t,Math.ceil(t.members.size/2))}},
  end(E,R){const k=Sky.cell(E.x,E.y);Divine.note(R,E.fell?'The rain left the ground '+(Sky.m[k]>(R.m0||0)+.03?'wetter (soil moisture '+Math.round((R.m0||0)*100)+'% to '+Math.round(Sky.m[k]*100)+'%).':'hardly wetter: it was moist already.'):'Clouds came, but the air was too dry to rain.',true);if(E.fell)Miracles.close(this,R,'the rain that came')}});
MIR({id:'clear',cat:'life',name:'Clear the sky',icon:'sun',target:'area',radius:true,dom:'sun',awe:.4,area:o=>o.r+6,
  desc:'Press the air down over a land: the rain or snow stops, the clouds thin out and the ground dries. It ends a storm or a long snowfall; kept up over dry land it does harm.',
  dur:o=>.3+.25*o.intensity,cost:o=>5+o.r+3*o.intensity,cool:.4,
  apply(R,o,T){Presence.hush('rain',T.x,T.y,o.r);const k=Sky.cell(T.x,T.y);R.c0=Sky.c[k];R.k0=Sky.kind[k];Divine.note(R,'The clouds were pressed apart over the land.');return{dur:.3+.25*o.intensity,x:T.x,y:T.y,r:o.r+4,amt:.6+.4*o.intensity}},
  tick(E,sd,R){Sky.inject(E.x,E.y,E.r+6,-E.amt*sd/DAY*9);const k=Sky.cell(E.x,E.y);if(!E.done&&R.k0>=2&&R.k0<=4&&Sky.P[k]<.12){E.done=1;Divine.note(R,(R.k0===4?'The snow':'The rain')+' stopped.');for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-E.x,t.camp.y-E.y)<E.r+10)Miracles.touch(R,t,Math.ceil(t.members.size/3))}},
  end(E,R){const k=Sky.cell(E.x,E.y);Divine.note(R,Sky.c[k]<(R.c0||0)*.6||Sky.c[k]<.2?'The sky stood clear.':'The wind brought new clouds.',true);if(E.done)Miracles.close(this,R,'the sky that cleared')}});
const Presence={
  /* a new word to the sky takes back the old one: rain called over a land ends when it is told to clear, and the other way */
  hush(id,x,y,r){for(const E of Divine.active)if(E.power===id&&E.end>W.time&&Math.hypot(E.x-x,E.y-y)<E.r+r+6)E.end=W.time},
  /* the mind an idea can find: the wisest grown-up at the place, awake or asleep */
  mind(t,T){let b=null,bs=-1;for(const p of Folk.member(t,p=>!p.dead&&p.age>=14)){const s=(p.role==='elder'||p.role==='scribe'?.6:0)+(p.trait?p.trait.mind||p.trait.lead||.5:.5)+(p.age>30?.2:0)-Math.hypot(p.x-T.x,p.y-T.y)*.05;if(s>bs){bs=s;b=p}}return b},
  topic(t){const open=Tech.open(t);if(!open.length)return null;return open.find(x=>x.id===t.inq)||open.slice().sort((a,b)=>(t.prog&&t.prog[b.id]||0)/b.cost-(t.prog&&t.prog[a.id]||0)/a.cost)[0]},
  /* how willingly a people follows a dream: how it sees the god, and who dreams */
  heed(t,ch,n){const P=Influence.of(t),L={unknown:0,distant:.05,benevolent:.25,protective:.32,hostile:.12,unpredictable:-.05}[P.label]||0;return cl(.12+.14*n+L+((ch.trait&&ch.trait.kind||.5)-.5)*.5+Covenant.share(t)*.3,.05,.95)},
  quarrel(t){const w=typeof War!=='undefined'?War.of(t)[0]:null;if(w){const o=Folk.tribes.get(w.a===t.id?w.b:w.a);if(o)return{w,o}}
    let b=null,bd=1e9;for(const o of Folk.tribes.values()){if(o===t||!Polity.feud(t,o))continue;const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);if(d<bd){bd=d;b=o}}if(b)return{o:b,feud:1};
    let r=-8;for(const o of Folk.tribes.values()){if(o===t)continue;const v=Statecraft.rel(t,o);if(v<r){r=v;b=o}}return b?{o:b,sour:1}:null},
};
MIR({id:'inspire',cat:'presence',name:'Inspiration',icon:'eye',target:'point',dom:'sun',awe:.35,
  desc:'Put a thought into the mind of a people\'s wisest: the question they are working on leaps ahead, and may be solved at once. They will call it their own idea, as a rule.',
  dur:.15,cost:o=>8+6*o.intensity,cool:1,
  validate(T){const t=Miracles.tribeAt(T);if(!t)return'There is no settlement here: choose a place by a people\'s camp.';if(!Presence.mind(t,T))return'There is no grown mind here to reach.';return Presence.topic(t)?null:'The '+t.name+' have nothing open to discover right now: their life must change first.'},
  apply(R,o,T){const t=Miracles.tribeAt(T),p=Presence.mind(t,T),X=Presence.topic(t);t.prog=t.prog||{};const a0=(t.prog[X.id]||0)/X.cost;t.prog[X.id]=Math.min(X.cost*.999,(t.prog[X.id]||0)+X.cost*(.16+.14*o.intensity));t.inq=X.id;const a1=t.prog[X.id]/X.cost;
    R.tid=t.id;Miracles.touch(R,t,1);Divine.touched(R,p);Folk.note(p,'Woke one day with an idea about '+X.name.toLowerCase());Divine.note(R,p.name+' of the '+t.name+' saw something about '+X.name.toLowerCase()+' that no one had seen before ('+Math.round(a0*100)+'% to '+Math.round(a1*100)+'% of the way).');
    if(a1>=.985){Tech.learn(t,X.id,null,'inspired');Divine.note(R,'And with that it was found: the '+t.name+' know '+X.name.toLowerCase()+' now.',true)}
    return{dur:.15,tid:t.id,pid:p.id,x:p.x,y:p.y,r:3}},
  end(E,R){Miracles.close(this,R,'a thought from nowhere')},
  draw(E,pc){const p=Folk.byId.get(E.pid);if(!p||p.dead||!Iso.on(p.x,p.y,pc*3))return;const k=Math.min(1,E.t/1,(E.dur*DAY-E.t)/2);if(k<=0)return;const x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y)-pc*1.15,s=pc*(.5+.08*Math.sin(vt*4));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.8*k;ctx.drawImage(Light.glowSprite('#fff2b0'),x-s,y-s,s*2,s*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';if(Math.random()<.3)FX.hot(p.x+(Math.random()-.5)*.4,p.y,1,{vh:.5,g:-.02,life:1,r:.03,col:'#ffeaa0',streak:0})}});
MIR({id:'dream',cat:'presence',name:'Dream of peace',icon:'moon',target:'point',dom:'moon',awe:.6,
  desc:'Send the chief of a people a dream in which their quarrel ends. A kind chief, or a people that trusts you, may heed it: a war is broken off, a feud laid down, a sour neighbour greeted. A hard one shrugs it off.',
  dur:.35,cost:o=>8+6*o.intensity,cool:1.5,
  validate(T){const t=Miracles.tribeAt(T);if(!t)return'There is no settlement here: choose a place by a people\'s camp.';const c=Folk.byId.get(t.chief);if(!c||c.dead)return'The '+t.name+' have no chief to dream.';return Presence.quarrel(t)?null:'The '+t.name+' have no quarrel with anyone.'},
  apply(R,o,T){const t=Miracles.tribeAt(T),c=Folk.byId.get(t.chief),q=Presence.quarrel(t);R.tid=t.id;Divine.touched(R,c);Miracles.touch(R,t,1);Folk.note(c,'Dreamed of a fire shared with the '+q.o.name);Divine.note(R,c.name+', chief of the '+t.name+', dreamed of sharing a fire with the '+q.o.name+'.');
    return{dur:.35,tid:t.id,pid:c.id,oid:q.o.id,n:o.intensity,x:c.x,y:c.y,r:3}},
  end(E,R){const t=Folk.tribes.get(E.tid),o=Folk.tribes.get(E.oid),c=Folk.byId.get(E.pid);if(!t||!o||!c||c.dead){Divine.note(R,'The dream was lost: there was no one left to follow it.',true);return}
    const q=Presence.quarrel(t);if(!q||q.o!==o){Divine.note(R,'The quarrel had ended by itself before morning.',true);return}
    const p=Presence.heed(t,c,E.n)*(q.w?.75:1),ok=Math.random()<p,L=Influence.of(t).label;
    if(!ok){Divine.note(R,c.name+' told the dream at the fire, laughed at it, and let it go (it had '+Math.round(p*100)+' chances in 100).',true);Miracles.close(this,R,'the chief\'s dream');return}
    const up=v=>{for(const[a,b]of[[t,o],[o,t]])(a.rel||(a.rel={}))[b.id]=Math.max(Statecraft.rel(a,b),v)};let s;
    if(q.w){const a=Folk.tribes.get(q.w.a),b=Folk.tribes.get(q.w.b);War.peace(q.w,a,b,'weary');up(-5);s='broke off the war with the '+o.name}
    else if(q.feud){if(t.feud)delete t.feud[o.id];if(o.feud)delete o.feud[t.id];up(5);s='laid down the old feud with the '+o.name}
    else{up(8);s='sent gifts to the '+o.name+', whom they had not greeted for years'}
    R.outcome=q.w?'war ended':q.feud?'feud ended':'friends';const txt=c.name+' followed a dream and '+s+'.';Folk.event(t,txt,'politics');Folk.event(o,'The '+t.name+' came in peace: '+txt,'politics');if(typeof History!=='undefined'&&(q.w||q.feud))History.add(t,txt,'politics');Divine.note(R,txt+' (The dream had '+Math.round(p*100)+' chances in 100'+(L==='protective'||L==='benevolent'?', for they trust you':'')+'.)',true);Miracles.close(this,R,'the chief\'s dream')},
  draw(E,pc){const p=Folk.byId.get(E.pid);if(!p||p.dead||!Iso.on(p.x,p.y,pc*4))return;const k=Math.min(1,E.t/2,(E.dur*DAY-E.t)/2);if(k<=0)return;const x=Iso.sx(p.x,p.y),y=Iso.sy(p.x,p.y);ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const u=(vt*.25+i/3)%1,s=pc*(.25+u*.55),X=x+Math.sin(vt+i*2)*pc*.25,Y=y-pc*(.8+u*1.5);ctx.globalAlpha=.5*k*Math.sin(u*Math.PI);ctx.drawImage(Light.glowSprite('#b9c8ff'),X-s,Y-s*.7,s*2,s*1.4)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}});
Object.assign(DIVINE_NATURE,{rain:{kind:'help',u:.2,ctx:R=>(R.m0||.5)<.25?1.8:1},clear:{kind:'help',u:.2},inspire:{kind:'help',u:.12},dream:{kind:'help',u:.6}});

;
