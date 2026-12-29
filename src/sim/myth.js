'use strict';
/* ===== What the White Stag and the Night Wolf are, and what people think they are =====
   THE TRUTH (only the god, the one who plays, is ever told it):
     the White Stag   is the god's own reflection. It comes sooner to a world whose god has been gentle, and stays away while the god is angry.
     the Night Wolf   is the god's anguish and anger. The death of the stag tears it loose (holy.js); so does the god's own wrath, when many
                      heavy blows have fallen on the peoples in a short time (Myth.heart.anger). It lies down when the anger has gone; and
                      a cursed people that the god helps is forgiven, and the wolf leaves it.
   THE STORIES (all that people have): nobody knows. Each people that has met one of them, lost someone to it or heard of it from
   travellers makes up its mind in its own way: a power, a dead ruler, a man nobody buried, or only a pale deer and a great wolf. The true
   answer is one of the guesses, and nothing marks it as true. There is always a second opinion, and there are always people who laugh.
     t.myth[k] = {tell, alt, bel, wit, at, n, from, old}
       tell, alt  what most of the believers say, and what the others say       bel   which part of the people believes it (never all, never none)
       wit        those alive who saw it with their own eyes                     old   the last of them has died: it is only a story now
     A sight or a death makes belief grow, years make it fade, faster when no witness is left. Travellers carry a story to other
     peoples, and it changes on the way. New blood on the ground can change what a people holds it to be.
     What it does: who takes the stag for a pale deer raises a spear more easily, and is slower to ask forgiveness (Holy.dares, Holy.weigh).
   Saved: t.myth with the people, Myth.heart with the module. */
const MYTH_NAME={stag:'the White Stag',wolf:'the Night Wolf'},MYTH_OF={white_stag:'stag',night_wolf:'wolf'};
const MYTH_MAX=.85,MYTH_MIN=.04;
/* w: how near the thought lies to this people; low: it is an ordinary beast, there is nothing behind it */
const MYTHS={
  stag:{
    god:{txt:'a hidden power that walked among them',w:(t,F,P)=>.5+(F.awe.unseen||0)*.12+(P?P.known*1.4:0)+(Faith.has(t,'unseen_maker')?1.2:0),say:['Something looked out of that beast, and it was no beast.','I think it was a god. I would not swear to it.']},
    soul:{txt:'an old ruler who had come back to see how they live',w:(t,F)=>.4+(Faith.has(t,'reborn')?1.6:0)+(Faith.has(t,'ancestors_watch')?1.6:0)+Math.min(1,(t.graves||[]).length*.08),say:['My grandmother said it was an old chief, come to see how we live.','It looked at us as the dead look at us in dreams.']},
    wood:{txt:'the lord of the wood',w:(t,F)=>.5+(F.gods.some(g=>g.dom==='forest'||g.dom==='beast')?2:0)+(t.culture&&t.culture.totem==='deer'?1.5:0),say:['The wood belongs to it. We only cut there.','Leave the first branch for the lord of the wood, just in case.']},
    omen:{txt:'a sign of good years',w:()=>.7,say:['They say the harvest is good where it has walked.','A good sign. Or a lucky year. Who can tell?']},
    deer:{low:1,txt:'only a pale deer',w:(t,F)=>.5+(1-(F.dev||0))*.9+(Faith.has(t,'dust')?2:0),say:['A pale deer. I have seen a pale crow, too.','A deer, some mist, and a hunter who had not eaten.']}},
  wolf:{
    wrath:{txt:'the anger of a hidden power',w:(t,F,P)=>.5+(F.awe.unseen||0)*.1+(P?P.known*.8+(P.label==='hostile'?1.5:0):0)+(Holy.of(t)?.8:0),say:['Someone made something angry. That is all I know.','It is anger with teeth, the old ones say. The old ones say many things.']},
    grief:{txt:'something great that is in pain',w:(t,F)=>.35+(Holy.of(t)?.7:0),say:['I heard it howl. It did not sound hungry. It sounded hurt.','My mother said it weeps. I only heard a wolf.']},
    dead:{txt:'a man who was never buried',w:(t,F)=>.5+(Faith.has(t,'underworld')?1.4:0)+(Faith.god(t,'death')?.8:0),say:['It is one of ours, whom nobody buried.','They say it goes to the doors it knew when it was a man.']},
    sent:{txt:'a thing their enemies had sent',w:t=>Myth.enemy(t)?1.3:0,say:['Ask our neighbours who sent it.','Funny, that it never goes to our enemies.']},
    beast:{low:1,txt:'only a great wolf, that had grown used to people',w:(t,F)=>.5+(1-(F.dev||0))*.8+(Faith.has(t,'dust')?2:0),say:['A wolf. A big one. Shut the door and it is a small one.','Hungry winters make large wolves, and fear makes them larger.']}},
};
const Myth={
  heart:{anger:0,grief:0,joy:0,tid:0},acc:0,wrathT:0,ad:0,
  reset(){this.heart={anger:0,grief:0,joy:0,tid:0};this.acc=0;this.wrathT=0;this.ad=0},
  of(t,k){return t&&t.myth&&t.myth[k]||null},
  enemy(t){for(const o of Folk.tribes.values())if(o!==t&&typeof War!=='undefined'&&War.enemy(t,o))return o;return null},
  /* what a people holds it to be: likelier what is near to its own faith */
  pick(t,k,not,low){const F=Faith.of(t),P=t.percept,L=Object.entries(MYTHS[k]).filter(([id,m])=>id!==not&&(low==null||!!m.low===low)).map(([id,m])=>[id,Math.max(0,m.w(t,F,P))]);let r=Math.random()*L.reduce((a,x)=>a+x[1],0);for(const x of L)if((r-=x[1])<=0)return x[0];return L[0][0]},
  pair(t,k){const tell=this.pick(t,k),low=!!MYTHS[k][tell].low;return[tell,this.pick(t,k,tell,low?false:Math.random()<.65?true:null)]},
  text(k,id){return MYTHS[k][id]?MYTHS[k][id].txt:'nobody knows what'},
  share(b){return b>.62?'Most':b>.38?'Many':b>.16?'Some':'A few'},
  /* something happened that feeds the story. o: {from: the people it was heard from, tell, quiet} */
  heard(t,k,v,o={}){if(!t||!t.members||!t.members.size)return null;const M=t.myth||(t.myth={});let e=M[k];
    if(!e){let[tell,alt]=this.pair(t,k);if(o.tell&&MYTHS[k][o.tell]&&Math.random()<.65&&o.tell!==alt)tell=o.tell;e=M[k]={tell,alt,bel:cl(.12+v+(Faith.of(t).dev||0)*.25,MYTH_MIN,MYTH_MAX),wit:[],at:W.time,n:1,from:o.from||'',old:0};
      if(!o.quiet)Folk.event(t,(o.from?'Travellers brought the story of '+MYTH_NAME[k]+' from the '+o.from+'. ':'')+'Nobody among the '+t.name+' can say what '+MYTH_NAME[k]+' is. '+this.share(e.bel)+' hold it to be '+this.text(k,tell)+'; others say it is '+this.text(k,alt)+'.','faith');return e}
    e.n++;e.at=W.time;e.bel=cl(e.bel+v*(1-e.bel),MYTH_MIN,MYTH_MAX);
    if(v>=.15&&Math.random()<.18){const was=e.tell,n=this.pair(t,k);if(n[0]!==was){e.tell=n[0];e.alt=n[1]===n[0]?was:n[1];if(!o.quiet)Folk.event(t,'The '+t.name+' used to say '+MYTH_NAME[k]+' was '+this.text(k,was)+'. Now more of them hold it to be '+this.text(k,e.tell)+'. No one has proof of either.','faith')}}
    return e},
  /* seen with their own eyes */
  saw(p,k){const t=Folk.tribes.get(p.tribe);if(!t||p.age<5)return;const e=this.of(t,k)||this.heard(t,k,.2);if(!e||e.wit.includes(p.id))return;e.wit.push(p.id);e.had=1;e.old=0;if(e.wit.length>60)e.wit.shift();e.bel=cl(e.bel+.012,MYTH_MIN,MYTH_MAX)},
  /* one person's own mind. 2: believes what is told, 1: does not know, 0: laughs at it (or holds the other opinion) */
  mind(p,k){const t=Folk.tribes.get(p.tribe),e=this.of(t,k);if(!e)return null;const T=p.trait||{},h=((p.id*2654435761^(k==='wolf'?40503:9973))>>>0)%1000/1000,saw=e.wit.includes(p.id),
      v=e.bel+(saw?.1:0)+(p.id===t.shaman?.3:0)+(p.vow?.15:0)-((T.curiosity==null?.5:T.curiosity)-.5)*.25-h*1.3+.2;return{e,saw,v:v>.18?2:v>-.12?1:0}},
  quote(p,k){const m=this.mind(p,k);if(!m)return null;const L=MYTHS[k],i=p.id&1,q=id=>L[id]?L[id].say[i]:'';return m.v===2?q(m.e.tell):m.v===0?q(m.e.alt):m.saw?(i?'I was there, and I still do not know what I saw.':'I saw it. Do not ask me what it was.'):(i?'Some say this, some say that. I was not there.':'Who knows? The story grows with every winter.')},
  /* Holy.dares: who thinks it a pale deer (or has never heard of it) thinks less of it */
  scorn(t){const e=this.of(t,'stag');return!e?0:MYTHS.stag[e.tell].low?.12:-(e.bel-.3)*.3},
  /* Holy.weigh: only those who see more than a beast in it think of asking for forgiveness */
  heed(t){const e=this.of(t,'stag');return!e?1:MYTHS.stag[e.tell].low?.45:.6+e.bel},
  /* ---------- once a day ---------- */
  daily(){const H=this.heart;H.anger*=Math.pow(.5,DAY/(YEAR*2));H.grief*=Math.pow(.5,DAY/(YEAR*3));H.joy*=Math.pow(.5,DAY/(YEAR*3));
    if(!this.ad){this.ad=1;/* a world from before the stories: what they lived through they know */for(const M of Providence.leg){const k=MYTH_OF[M.k];if(k)for(const id in M.seen||{}){const t=Folk.tribes.get(+id);if(t&&!this.of(t,k))this.heard(t,k,.15,{quiet:1})}}for(const C of Holy.curses){const t=Folk.tribes.get(C.tid);if(t)for(const k of['stag','wolf'])if(!this.of(t,k)&&(k==='stag'||C.nights||C.taken))this.heard(t,k,.25,{quiet:1})}}
    const T=[...Folk.tribes.values()];
    for(const t of T){if(!t.myth)continue;for(const k in t.myth){const e=t.myth[k],n=e.wit.length;if(n)e.wit=e.wit.filter(id=>{const p=Folk.byId.get(id);return p&&!p.dead&&p.tribe===t.id});
        if(e.had&&!e.wit.length&&!e.old&&!Providence.leg.some(M=>MYTH_OF[M.k]===k&&!M.gone)){e.old=1;Folk.event(t,'The last of the '+t.name+' who had seen '+MYTH_NAME[k]+' with their own eyes is gone. What is left is a story, and nobody can say how much of it is true.','faith')}
        e.bel=Math.max(MYTH_MIN,e.bel*Math.pow(.5,DAY/(YEAR*(e.wit.length?9:4.5))));
        this.debate(t,k,e);this.travel(t,k,e,T)}}
    this.wrath(T)},
  /* two people who do not agree */
  debate(t,k,e){if(e.n<1||t.moving||t.members.size<8||Math.random()>.03||W.time-((t.saidAt||{})['myth'+k]||-1e9)<YEAR*5)return;const L=Folk.member(t,p=>p.age>=14&&!p.dead),a=Doings.pick(L.filter(p=>this.mind(p,k).v===2)),b=Doings.pick(L.filter(p=>this.mind(p,k).v===0));if(!a||!b)return;
    if(a.mood&&b.mood&&(a.trait.temper||.5)+(b.trait.temper||.5)>1.25){Psyche.bond(a,b,-.08);Psyche.bond(b,a,-.08)}
    if(Doings.say(t,'myth'+k,YEAR*5,'By the fire '+a.name+' swore that '+MYTH_NAME[k]+' was '+this.text(k,e.tell)+'. '+b.name+' laughed, and said it was '+this.text(k,e.alt)+'. They did not agree.','faith'))e.bel=cl(e.bel+(Math.random()-.5)*.08,MYTH_MIN,MYTH_MAX)},
  /* the story goes with those who travel, and is another story when it arrives */
  travel(t,k,e,T){if(e.bel<.15||T.length<2||Math.random()>.02)return;const o=Doings.pick(T);if(o===t||this.of(o,k)||!Explore.met(t,o)||typeof War!=='undefined'&&War.enemy(t,o))return;this.heard(o,k,.02+e.bel*.12,{from:t.name,tell:e.tell})},
  /* ---------- the god's own heart (no people ever learns of this) ---------- */
  deed(R,d){const N=Influence.nature(d),H=this.heart;let hurt=0,good=0,top=0,tw=0;if(/^legend_/.test(d.id))return;
    for(const id in R.civs){const c=R.civs[id],t=Folk.tribes.get(+id);if(!t||!c.witnesses&&!c.touched)continue;if(N.kind!=='harm'&&N.kind!=='help')continue;const w=Influence.weigh(R,d,t,c,N.kind);
      if(N.kind==='harm'){hurt+=w;if(w>tw){tw=w;top=t.id}}else{good+=w;if(c.touched)this.mercy(t,w,R)}}
    if(hurt>.5){H.anger=Math.min(1.5,H.anger+hurt/12);if(top)H.tid=top}
    if(good){H.joy=Math.min(1,H.joy+good*.05);H.anger=Math.max(0,H.anger-good*.03);if(Holy.next>W.time+DAY*20)Holy.next=Math.max(W.time+DAY*20,Holy.next-good*.12*YEAR)}},
  /* a cursed people the god is good to: the anger grows quiet */
  MERCY:8,   /* one good deed counts for 2.5 at most: it takes four of them, or many small ones */
  mercy(t,w,R){w=Math.min(2.5,w);const C=Holy.of(t);if(C){C.mercy=(C.mercy||0)+w;if(C.mercy>=this.MERCY){Divine.note(R,'You forgave the '+t.name+' the death of the White Stag, and the Night Wolf lay down.',true);Holy.lift(C,'mercy');DV.emit('forgiven',t)}else Divine.note(R,'Your anguish over the White Stag grew quieter ('+Math.round(C.mercy/this.MERCY*100)+' parts in 100 of what it takes to forgive the '+t.name+').',true)}
    else{const M=Holy.leg('night_wolf');if(M&&M.wrath===t.id){M.calm=(M.calm||0)+w;if(M.calm>=this.MERCY){Divine.note(R,'You were good to the '+t.name+' again, and your anger lay down.',true);this.rest(M,t)}}}},
  /* heavy blows in a short time: the anger gets up and walks by itself */
  wrath(T){const H=this.heart,M=Holy.leg('night_wolf');
    if(M&&M.wrath){if(W.time>M.until||H.anger<.12)this.rest(M,Folk.tribes.get(M.wrath));return}
    if(M||H.anger<1||W.time<this.wrathT||laws.dark===0||laws.dark===false||Holy.curses.some(C=>!C.over))return;const t=Folk.tribes.get(H.tid);if(!t||t.members.size<8||t.moving)return;const d=Holy.den(t);if(!d)return;const a=Providence.raise('night_wolf',d[0],d[1]);if(!a)return;const L=Providence.leg[Providence.leg.length-1];
    L.wrath=t.id;L.until=W.time+YEAR*.7;L.w={st:'den',den:d,at:W.time,tid:t.id};a.hunger=.8;H.anger=.6;this.wrathT=W.time+YEAR*6;DV.emit('wrathWalks',t,a)},
  rest(M,t){const w=M.w;if(w&&/^(feed|lick)$/.test(w.st))M.leave=1;else Holy.vanish(M);if(t&&this.of(t,'wolf'))Folk.event(t,'One morning there were no tracks round '+t.camp.name+'. Nobody among the '+t.name+' can say why it went, or whether it will come back.','faith')},
  /* how the reflection looks: the light of the stag at night (render/holy_art.js) */
  shine(){return cl(1+this.heart.joy*.5-this.heart.anger*.55,.35,1.5)},
  look(){const H=this.heart;return H.anger>.5?'its light is dim: you have been angry, and it shows':H.grief>.4?'it is wary: it has been killed once':H.joy>.3?'it shines: you have been gentle, and it shows':'it is calm, as you are'},
};
SAVE_MODS.Myth=[()=>Myth,'acc MERCY'];
DV.on('worldReset',()=>Myth.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Folk.tribes.size)return;Myth.acc+=sd;if(Myth.acc>=DAY){Myth.acc-=DAY;Myth.daily()}});
/* a people that leaves takes the stories with it, without those who stayed */
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P&&P.myth){t.myth={};for(const k in P.myth){const e=P.myth[k];t.myth[k]=Object.assign({},e,{wit:e.wit.filter(id=>{const p=Folk.byId.get(id);return p&&p.tribe===t.id})})}}});
/* who sees them */
{const L=Providence.tickLegend;Providence.tickLegend=function(M,sd){const k=MYTH_OF[M.k],n=k&&M.seen?Object.keys(M.seen).length:0,r=L.apply(this,arguments);if(!k||M.gone)return r;const a=Eco.byId.get(M.id);if(!a||a.dead)return r;
   if(Object.keys(M.seen||{}).length>n)for(const id in M.seen)if(M.seen[id]===W.time)Myth.heard(Folk.tribes.get(+id),k,.2);
   if((M.wt=(M.wt||0)-sd)<=0){M.wt=3;if(k==='stag'||!(M.w&&M.w.st==='den'))for(const p of Divine.peopleNear(a.x,a.y,k==='stag'?8:6))if(!p.dead&&!p.inside&&p.state!=='sleep')Myth.saw(p,k)}return r};
 /* blood */
 const H=Holy.hit;Holy.hit=function(a,M,p){const t=p&&Folk.tribes.get(p.tribe),r=H.apply(this,arguments);if(t&&Folk.tribes.has(t.id)){if(r)Myth.heard(t,'wolf',.22);else if(p&&!p.dead)Myth.saw(p,'wolf')}return r};
 const C=Holy.curse;Holy.curse=function(t,p){const r=C.apply(this,arguments);Myth.heart.grief=1;Myth.heard(t,'stag',.25);if(p&&!p.dead)Myth.saw(p,'stag');return r};
 /* nothing is left of it that could be shown to those who were not there */
 const F=Holy.fallen;Holy.fallen=function(a){const r=F.apply(this,arguments),S={};Folk.near(a,9,q=>{if(!q.dead&&q.age>=5&&!q.inside){Myth.saw(q,'wolf');S[q.tribe]=(S[q.tribe]||0)+1}});const id=Object.keys(S).sort((x,y)=>S[y]-S[x])[0],t=id&&Folk.tribes.get(+id);if(t){Myth.heard(t,'wolf',.12);Folk.event(t,'Those who were there say the Night Wolf came apart into shadow, and left nothing on the ground. Those who were not there asked to see the skin.','faith')}return r};
 const D=Divine.react;Divine.react=function(R,d){const r=D.apply(this,arguments);if(R&&d&&!R.felt){R.felt=1;try{Myth.deed(R,d)}catch(e){console.error('Myth.deed',e)}}return r}}
Object.assign(DIVINE_NATURE,{legend_white_stag:{kind:'sign',u:.8},legend_night_wolf:{kind:'sign',u:.8}});
/* what the god is told of them */
Object.assign(LEGENDS.white_stag,{text:'Your own reflection. Where it walks the grass comes back, the fruit is heavy, and the sick find their feet. People do not know what it is: each people has its own story. Whoever kills it wakes your anguish.'});
Object.assign(LEGENDS.night_wolf,{text:'Your anguish and your anger, as large as a horse. It eats the flesh of people and nothing else, sleeps by day and comes at night. People call it many things, and are sure of none.'});
for(const k of['white_stag','night_wolf']){const d=DIVINE_POWERS['legend_'+k];if(d)d.desc='Bring a legend to life. '+LEGENDS[k].text}
