/* ---- src/sim/letters.js ---- */
'use strict';
/* ===== Songs and books =====
   People make songs about what happened to them: a war, a famine, a murder, a love. A song lives as long as someone
   knows it: it goes with traders, brides and wanderers from people to people, and when the last people that knew it is
   gone, it is gone. Where there is writing, works are written down as well: epics, chronicles, treatises, holy books,
   plays, satires on rulers. Each has an author, a subject that really happened, and an effect that is real:
     song       lifts whoever hears it; about a war it makes them brave, about the dead it lets them weep
     epic       holds a people together (morale), and makes the one it tells of famous for ever
     chronicle  keeps the past: a people that has one forgets less
     treatise   moves the inquiry of every people that has a copy
     scripture  deepens the faith and carries it along the trade roads
     satire     makes the ruler smaller; some rulers do not laugh
   Libraries keep them. In one, scholars learn faster and even a shrinking people loses hardly any of what it knew.
   When a library burns, every book of which there was no other copy is lost for good. */
Object.assign(SHELTER,{library:{name:'Library',cat:'hall',cap:0,cost:{stone:12,wood:10},work:90,foot:2.9,light:1,lightY:.9,fn:'Books are kept and copied here: knowledge grows faster, and a people in decline forgets hardly anything. If it burns, the only copies burn with it.'}});
const LETTERS={song:'song',epic:'epic',chronicle:'chronicle',treatise:'treatise',scripture:'holy book',play:'play',satire:'satire'};
const SONG_A=['Sing','Hear','Tell','Remember'],SONG_L={
  war:['They came with the {s} wind, and the dogs were still.','He laid down his bread and he took up his spear,','and the river ran on as if nothing were lost.','Who counts now the fires on the {p} hill?'],
  love:['By the water I saw you, the reeds were not high,','you laughed, and the whole of the winter went by.','O {n}, if the road should not lead to your door,','then what are roads, what is walking for?'],
  death:['The fire is low, {n}, and your place is bare.','I still lay your bowl by the stone at the edge.','The snow does not ask, and the stars do not care,','but I do, but I do, every night.'],
  hunger:['The store was swept clean and the swallows had gone,','and mother said: sleep, for in sleep you have eaten.','We were {k} at the fire; now count us at dawn.','And still in the spring there was grass on the {p}.'],
  journey:['Behind us the smoke, and before us no road,','the little ones slept on the top of the load.','And someone said: here. And we laid down our packs,','and that is how {p} began.'],
  gods:['{g} looked down and saw us, how small,','and gave to us fire, and the dark, and the fall.','What did we give? A handful of grain.','{g}, do not count. Look down on us again.'],
  joy:['Bring out the drum, for the barley is in,','the old man is dancing, the baby will grin.','Tomorrow is work and tomorrow is rain,','but tonight we are all of us children again.'],
};
const Letters={
  list:[],nid:1,acc:0,lost:0,
  reset(){this.list=[];this.nid=1;this.acc=0;this.lost=0},
  get(id){return id?this.list.find(w=>w.id===id):null},
  known(t){return this.list.filter(w=>w.known[t.id])},
  books(t){return this.list.filter(w=>w.known[t.id]&&w.written)},
  /* what is in someone's mind to sing or write of */
  matter(p,t){const m=p.mem&&Doings.pick(p.mem.filter(x=>Math.abs(x.v)>.3)),H=t?t.history.filter(e=>W.time-e.t<YEAR*12&&/^(war|founding|tragedy|faith|famine|epidemic|migration|split|fame|leader)$/.test(e.kind)&&e.text.length<170):[],e=Doings.pick(H);if(p.mood&&p.mood.grief>.4&&m)return{k:'death',text:m.text,who:m.who};if(e&&Math.random()<.65)return{k:e.kind==='war'?'war':/famine|epidemic/.test(e.kind)?'hunger':/founding|migration|split/.test(e.kind)?'journey':e.kind==='faith'?'gods':e.kind==='tragedy'?'death':'joy',text:e.text};const q=p.partner&&Folk.byId.get(p.partner);if(q&&Math.random()<.6)return{k:'love',text:'For '+q.name,who:q.id};return{k:Math.random()<.5?'joy':'gods',text:'The feast of the harvest'}},
  verse(p,t,M){const F=t&&t.faith&&t.faith.gods,g=F&&F.length?Doings.pick(F).name:'The sky',nm=(M.who&&(Folk.byId.get(M.who)||Folk.past.get(M.who))||{}).name||((M.text||'').match(/\p{Lu}[\p{L}'-]{3,}/gu)||[]).find(x=>!/^(The|They|Year|When|With|For|And|From|Lost|Their|Came|Saw)$/.test(x))||p.name;return SONG_L[M.k].map(l=>l.replace(/\{n\}/g,nm).replace(/\{g\}/g,g).replace(/\{p\}/g,t?t.camp.name:'the shore').replace(/\{s\}/g,SEASON_NAMES[seasonAt()].toLowerCase()).replace(/\{k\}/g,String(t?t.members.size:4)))},
  name(k,p,t,M){const n=(M.text||'').match(/\p{Lu}[\p{L}'-]{3,}/gu)||[],w=n.find(x=>!/^(The|They|Year|When|With|For|And|From|First|Lost|Their|Under)$/.test(x))||p.name,pl=t?t.camp.name:'the Road';
    if(k==='song')return({war:['The Lay of '+w,'Song of the '+SEASON_NAMES[seasonAt()]+' War','Who Counts the Fires'],love:['To '+w,'By the Water','The Road to Your Door'],death:['Lament for '+w,'The Empty Place','The Fire Is Low'],hunger:['The Year of the Swept Store','Sleep, for in Sleep You Have Eaten'],journey:['How '+pl+' Began','The Road Behind Us'],gods:['Look Down on Us Again','A Handful of Grain'],joy:['Bring Out the Drum','The Old Man Is Dancing','Tomorrow Is Rain']})[M.k][Math.floor(Math.random()*2)];
    if(k==='epic')return'The Deeds of '+w;if(k==='chronicle')return'Chronicle of the '+(t?t.name:'Road');if(k==='scripture')return'The Words of '+((t&&t.faith.gods[0]||{}).name||'the Gods');if(k==='play')return Doings.pick(['The Judgement of '+w,w+' at the Gate','The Two Sisters of '+pl,'The Night of '+w]);if(k==='satire')return Doings.pick(['The Goose on the Throne','A Praise of Large Bellies','The Wise Donkey of '+pl]);
    const T=t&&t.inq&&TECH[t.inq];return'On '+(T?T.name.replace(/^(The|A|An) /,x=>x.toLowerCase()):Doings.pick(['the Stars','Healing Herbs','the Building of Walls','Number','the Nature of Rivers','Good Rule']))},
  write(k,p,t,M){M=M||this.matter(p,t);const w={id:this.nid++,k,title:this.name(k,p,t,M),by:p.name,pid:p.id,tn:t?t.name:'the wanderers',tid:t?t.id:0,at:W.time,about:M.text||'',m:M.k,q:cl(.25+(p.trait.curiosity||.5)*.4+(Marks.has(p,'genius')?.3:0)+Math.random()*.25+(Minds.on(p,'song')?.15:0)),known:{},written:k==='song'?0:1,verse:k==='song'||k==='epic'||k==='play'?this.verse(p,t,M):null,tech:k==='treatise'&&t?t.inq||0:0,used:{}};
    if(t)w.known[t.id]=W.time;this.list.push(w);if(this.list.length>320){const i=this.list.findIndex(x=>x.k==='song'&&x.q<.6);this.list.splice(i<0?0:i,1)}p.works=(p.works||0)+1;Folk.note(p,(k==='song'?'Made the song':'Wrote')+' "'+w.title+'"');Psyche.fame(p,.05+w.q*.15,'"'+w.title+'"');if(t){if(k==='song'){if(w.q>.6)Doings.say(t,'song',YEAR*1.5,p.name+' made a song that everyone at '+t.camp.name+' was soon singing: "'+w.title+'".','culture')}else Folk.event(t,p.name+' of the '+p.clan+' finished '+(k==='epic'||k==='scripture'||k==='chronicle'?'a great work, ':'a '+LETTERS[k]+', ')+'"'+w.title+'"'+(M.text&&k!=='treatise'&&k!=='satire'&&k!=='scripture'?', on this: '+M.text:'.'),'culture');if(k!=='song'&&w.q>.7)History.add(t,p.name+' of the '+t.name+' wrote "'+w.title+'".','culture');this.effect(w,t,1)}return w},
  /* what a work does to a people that gets to know it, once */
  effect(w,t,own){if(w.used[t.id])return;w.used[t.id]=1;const k=w.k;if(k==='treatise'&&t.prog){const id=w.tech&&!t.knows[w.tech]?w.tech:t.inq;if(id&&TECH[id])t.prog[id]=(t.prog[id]||0)+TECH[id].cost*.08*(1+w.q)}
    else if(k==='scripture'&&t.faith){t.faith.dev=Math.min(1,t.faith.dev+.05*(.5+w.q));if(typeof Statecraft!=='undefined')Statecraft.mem(t,'priests',6)}else if(k==='epic')t.morale=Math.min(1,(t.morale||.5)+.06);
    else if(k==='satire'&&own&&typeof Statecraft!=='undefined'){Statecraft.mem(t,'commons',-8);const ch=Folk.byId.get(t.chief),a=Folk.byId.get(w.pid);if(ch&&a&&ch!==a){Psyche.bond(ch,a,-.6);const cruel=(t.rulerTraits||[]).includes('cruel');if((cruel||(ch.trait.temper||.5)>.7)&&typeof Intrigue!=='undefined'){Folk.event(t,ch.name+' did not laugh at "'+w.title+'". '+a.name+' was seized.','justice');Intrigue.sentence(a,t,'mockery')}}}
    if(!own&&w.k!=='song'&&t.members.size)Doings.say(t,'copy',YEAR*4,'A copy of "'+w.title+'" by '+w.by+' of the '+w.tn+' came to '+t.camp.name+'.','culture')},
  /* a song was sung to its end: those who listened carry it */
  sung(p,t){let w=null;if(Minds.on(p,'song')||Math.random()<.05+(Marks.has(p,'genius')?.05:0)){w=this.write('song',p,t);if(p.insp&&p.insp.k==='song')p.insp=null}else{const L=this.known(t).filter(x=>x.k==='song');w=L.length?Doings.weigh(L,x=>.2+x.q+(x.pid===p.id?1:0)):null}p.song=w?w.id:0;const harp=p.relic?Relics.pow(p,/harp|drum/):0;
    Folk.near(p,3.5,q=>{if(q.state!=='harken'&&q.tribe!==p.tribe)return;Leisure.joy(q,.08+harp*.04);if(!w||!q.mood)return;Psyche.bond(q,p,.03);if(w.m==='death')q.mood.grief=Math.max(0,q.mood.grief-.12*(1+w.q));else if(w.m==='war')q.mood.fear=Math.max(0,q.mood.fear-.1);else Psyche.feel(q,'joy',.05*(1+w.q+harp*.3));if(w.m==='love'&&q.partner){const o=Folk.byId.get(q.partner);if(o)Psyche.bond(q,o,.04)}});if(w)w.sung=(w.sung||0)+1},
  /* someone carries songs and copies from one people to another */
  carry(a,b,share){if(!a||!b||a===b)return;const A=this.known(a),B=this.known(b);for(const[S,o,k]of[[A,b,(b.knows||{}).writing],[B,a,(a.knows||{}).writing]]){const w=Doings.weigh(S.filter(x=>!x.known[o.id]&&(x.k==='song'||k)),x=>x.q*(x.k==='song'?1.6:1));if(w&&Math.random()<(share||.45)){w.known[o.id]=W.time;this.effect(w,o,0)}}},
  scholars(t){return Folk.member(t,p=>/^(scribe|elder|shaman|chief)$/.test(p.role)&&p.age>=20&&Doings.free(p))},
  daily(){for(const t of Folk.tribes.values()){if(!(t.knows||{}).writing||t.moving)continue;const Lb=Doings.has(t,'library');
      /* the library burned, fell or was left */
      if(t.libB&&!Lb){const b=Settle.byId.get(t.libB);t.libB=0;if(!b||b.abandoned)this.burn(t,b)}if(Lb&&!t.libB)t.libB=Lb.id;
      if(Math.random()<(Lb?.045:.02)*(1+((t.knows||{}).books?.6:0)+((t.knows||{}).printing?1.2:0))){const S=this.scholars(t),p=Doings.weigh(S,q=>(q.trait.curiosity||.5)+(q.role==='scribe'?1.5:0)+(Marks.has(q,'genius')?2:0));if(p){const ch=Folk.byId.get(t.chief),mine=this.books(t),has=k=>mine.some(w=>w.k===k&&w.tid===t.id);
          const k=Doings.weigh(Object.keys(LETTERS),q=>q==='song'?0:q==='epic'?.7:q==='chronicle'?has('chronicle')?.1:1.2:q==='treatise'?(t.inq&&mine.some(w=>w.tech===t.inq&&w.tid===t.id)?.05:1.6)*(t.inq?1:.4):q==='scripture'?has('scripture')||!t.faith||!t.faith.gods.length?0:p.role==='shaman'?3:.5:q==='play'?Doings.has(t,'theatre')?1.4:.15:q==='satire'?ch&&ch!==p&&Psyche.like(p,ch)<-.1?.9:.03:0);p.pen={k,at:W.time}}}}},
  burn(t,b){const L=this.books(t),how=b&&b.burnt?'burned':'was lost';let n=0,last=null;for(const w of L){delete w.known[t.id];if(!Object.keys(w.known).some(id=>Folk.tribes.has(+id))){w.lostAt=W.time;n++;if(!last||w.q>last.q)last=w}}this.lost+=n;if(L.length){Folk.event(t,'The library of '+t.camp.name+' '+how+'. '+(n?n+' book'+(n>1?'s':'')+' of which there was no other copy '+(n>1?'are':'is')+' gone for ever'+(last?', among them "'+last.title+'" by '+last.by:'')+'.':'Copies of all of them are kept elsewhere.'),'collapse');History.add(t,'The library of the '+t.name+' '+how+'; '+n+' books were lost for ever.','collapse')}},
  html(p){const L=this.list.filter(w=>w.pid===p.id);return L.length?'<span>Works</span><b>'+L.slice(-4).map(w=>'<span title="'+esc((w.verse||[w.about]).join(' / '))+'">"'+esc(w.title)+'"</span>').join('<br>')+'</b>':''},
};
Doings.add('pen',{name:'Writing a book',commit:18,sit:1,work(p,t,dt){if(!p.pen||!t){Folk.done(p);return}if(Folk.arrived(p,.8))p.pen.n=(p.pen.n||0)+dt;if(p.pen.n>26){const k=p.pen.k;p.pen=null;Letters.write(k,p,t);Leisure.joy(p,.3);Folk.done(p);return}if(p.stT>20)Folk.done(p)},why:p=>p.pen?'Is writing '+(/^[ae]/.test(LETTERS[p.pen.k])?'an ':'a ')+LETTERS[p.pen.k]+'.':''});
Doings.idea((p,t,c)=>{if(!p.pen)return false;if(W.time-p.pen.at>YEAR){p.pen=null;return false}if(c.hr<8||c.hr>19)return false;const b=Doings.has(t,'library')||Doings.has(t,'chapter_hall')||p.home&&Settle.byId.get(p.home),d=b&&b.done?Settle.door(b):[t.camp.x+1,t.camp.y+.6];Folk.set(p,'pen',d[0]+.3,d[1]+.15);return true});
{const L=Tech.lore;Tech.lore=function(t,ppl){return L.call(this,t,ppl)*(Doings.has(t,'library')?1.12+Math.min(.13,Letters.books(t).length*.012):1)};
 const Y=Ages.year;Ages.year=function(t){if(Doings.has(t,'library')&&Letters.books(t).length&&Math.random()<.8)return;return Y.call(this,t)};
 const X=Trade.end;if(X)Trade.end=function(p,t){const T=p.trade,o=T&&Folk.tribes.get(T.to);if(o&&t&&T.stage!=='go')Letters.carry(t,o,.3);return X.apply(this,arguments)};
 const S=Journey.settled;Journey.settled=function(p,t,T){const o=Folk.tribes.get(T.to);if(o&&t)Letters.carry(t,o,.6);return S.apply(this,arguments)};
 const N=Town.need;Town.need=function(t,ppl,mine){const r=N.apply(this,arguments);if(r)return r;if(!/^(village|permanent)$/.test(t.camp.kind)||(t.era||1)<3||!(t.knows||{}).writing||mine.some(b=>b.kind==='library')||t.noSite&&t.noSite.library&&W.time-t.noSite.library<YEAR*1.5)return null;return ppl.length>=34&&Letters.books(t).length>=2?{kind:'library',why:'the books need a roof of their own'}:null}}
/* daughters keep the songs of their mother people */
DV.on('tribeFounded',t=>{if(t.parent)for(const w of Letters.list)if(w.known[t.parent]&&(w.k==='song'||Math.random()<.2)){w.known[t.id]=W.time;w.used[t.id]=1}});
DV.on('worldReset',()=>Letters.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Letters.acc+=sd;if(Letters.acc>=DAY){Letters.acc=0;Letters.daily()}});

;
