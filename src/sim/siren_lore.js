/* ---- src/sim/siren_lore.js ---- */
'use strict';
/* ===== What the peoples make of the Voice in the Sea =====
   The truth stands in siren.js and only the god is told it. Here is everything else:
     tales      those who come home are changed by it, or not (Sirens.judge), and each tells it in their own way: a woman under the water, something that
                sang behind the ship, a crew that called to someone nobody saw, those who are not eaten but taken to the deep. Some say sailors made it all up.
                The story is one more of Myth's (MYTHS.siren): each people holds it to be something else, no one has proof, witnesses die, it grows vague,
                and a new night at sea wakes it again. Ships that trade carry it from harbour to harbour, and it changes on the way.
     fear       t.sirF: a people that has lost crews to it finds fewer hands for the sea; t.sirX: the waters they sail round
     knowledge  t.sirKn: what those who kept their heads have taught the others (stop your ears, tie the men, turn round)
     worship    t.sir 0..1, grows by itself out of belief, life by the sea, the sea's dead and those who think she speaks to them. Nobody decides it.
                from .2  food and goods are left to the sea before a voyage: the crew's hearts are firmer, and they sail where others do not dare
                from .34 an altar on the shore with shells and pearls; from .6 a temple; the Night of the Song once a year; a holy place
                         on the shore nearest to where she was heard, and pilgrims who walk to it
                those who died at sea are said to have been given to her; a ship lost in spite of the gifts does not end the belief
   Saved with the people: t.sir t.sirF t.sirKn t.sirX t.sirH t.sirT t.sirRite t.sirV (voyages with a gift: {n,ok,bad}). */
MYTH_NAME.siren='the Voice in the Sea';
const sirenShore=t=>(t.camp&&(t.camp.feature==='sea'||Sea.pier(t))?1:0);
MYTHS.siren={
  goddess:{txt:'a goddess of the sea, who sings to those she loves',cult:1,w:(t,F)=>.5+(Faith.god(t,'water')?1.6:0)+(F.dev||0)*.9+sirenShore(t)*.3,say:['She sang, and the sea lay down to listen. What would you call that?','We do not say her name on the water. We sing it, softly.']},
  plenty:{txt:'the one who sends the fish',cult:.9,w:t=>.35+sirenShore(t)*.5+Math.min(1,((t.shf&&t.shf.F)||0)*1.4),say:['Where she sings the nets are heavy. My father knew it, and his father.','Give her the first fish. She gives back the rest.']},
  messenger:{txt:'a messenger of the gods of the sea',cult:.8,w:(t,F)=>.35+(F.gods.length>1?.7:0)+(F.awe.unseen||0)*.08,say:['It is a message. We have only not learned the language.','The priest says the gods speak through her. The priest has never been to sea.']},
  death:{txt:'death, who calls sailors by their names',cult:.45,w:(t,F)=>.5+(Faith.god(t,'death')?1.1:0)+Math.min(1.4,(t.sirL||0)*.2),say:['If you hear it, stop your ears and do not ask who it was.','It knew my brother’s name.']},
  curse:{txt:'a curse that lies on those waters',cult:.3,w:t=>.5+Math.min(1,(t.sirL||0)*.15)+(t.lostSea?.3:0),say:['Too many drowned there. The water has learned to cry.','That sea is bad. Sail round it, and do not talk about it.']},
  deep:{txt:'a people of the deep, who take the drowned to live with them',cult:.6,w:(t,F)=>.45+(Faith.has(t,'underworld')?1.1:0)+(Faith.has(t,'reborn')?.7:0),say:['They do not eat them. They take them down, and give them a house.','My son is not dead. He lives with them.']},
  tale:{low:1,txt:'a story sailors tell, to explain a bad voyage',cult:.05,w:(t,F)=>.55+(1-(F.dev||0))*.6+(1-sirenShore(t))*1.1+(Faith.has(t,'dust')?1.6:0),say:['Wind in the rigging, and too much to drink.','They ran on a rock, and did not want to say so.']}};
RITE_NAME.sirens='the Night of the Song';
Object.assign(SHELTER,{
  siren_altar:{name:'Altar of the sea',cat:'culture',cap:0,cost:{stone:6},work:34,foot:2.1,light:1,ring:[3.5,5.5],fn:'A basin of sea water between grey stones, set with shells and pearls. Before a voyage they leave food here for the Voice in the Sea.'},
  siren_temple:{name:'Temple of the Voice',cat:'culture',cap:0,cost:{stone:22,wood:5},work:120,foot:3.3,light:1,ring:[4,7],fn:'Steps, a great shell and a pearl, and smoke over the harbour. Here the song of the sea is holy.'}});
BUILD_PRI.siren_altar=41;BUILD_PRI.siren_temple=40;
const SirenLore={
  acc:0,
  /* ---------- those who come home ---------- */
  TALES:{
    woman:n=>n+' tells of a woman under the water, more beautiful than anyone ashore.',
    follow:n=>n+' says something followed the ship, and sang.',
    called:n=>n+' says the crew called out to a woman whom nobody else could see.',
    deep:n=>n+' says they are not eaten. They are taken down into the deep, alive.',
    teeth:n=>n+' says it had a mouth full of teeth, and would not say more.',
    gods:n=>n+' says it was a messenger, and that the gods of the sea want something.',
    nothing:n=>n+' says there was no singing at all. There was wind, and there was a rock.',
    shore:n=>n+' says cold arms carried them to the shore.'},
  home(p,t){const k=p.sirW,r=Sirens.judge(p);if(!r)return;if(r==='far'){if(t&&Math.random()<.35&&!Myth.of(t,'siren'))Myth.heard(t,'siren',.05);return}
    if(!t||!t.members.has(p.id))return;const cap=p.id===(k.cap||0),T=p.trait||{};
    t.sirKn=cl((t.sirKn||0)+(r==='whole'?.05:.02),0,.9);
    const id=k.by?'shore':r==='whole'&&!k.seen?(T.curiosity>.55?'follow':'nothing'):k.seen&&(r==='fear'||T.brave<.35)?'teeth':r==='called'?(T.spirit>.6?'gods':'deep'):cap?'called':k.seen?'woman':['follow','woman','called','nothing'][p.id&3];this.tell(t,p,id,k);
    if(!Myth.of(t,'siren')||k.seen)Myth.saw(p,'siren');
    if(k.x!=null&&(k.e||0)>.3){const X=t.sirX||(t.sirX=[]),o=X.find(q=>Math.hypot(q.x-k.x,q.y-k.y)<9);if(o)o.at=W.time;else{X.push({x:Math.round(k.x),y:Math.round(k.y),r:12,at:W.time});if(X.length>6)X.shift()}this.holy(t,k.x,k.y)}},
  tell(t,p,id,k){const L=t.sirT||(t.sirT=[]),text=this.TALES[id](p.name);if(L.some(q=>q.who===p.id&&q.id===id))return;L.push({who:p.id,n:p.name,id,at:W.time});if(L.length>7)L.shift();const e=Myth.of(t,'siren');if(W.time-((t.saidAt||{}).sirtale||-1e9)>DAY*2)Doings.say(t,'sirtale',DAY*2,text,'sea');
    Folk.note(p,id==='nothing'?'Says there was no voice at sea':'Told what was heard at sea');
    /* some do not believe a word */if(e&&e.bel<.5&&Math.random()<.3)Doings.say(t,'sirdoubt',YEAR*3,'In '+t.camp.name+' they laughed at what '+p.name+' told them of the sea. Not all of them laughed.','faith')},
  /* a whole ship comes back, or does not */
  over(S,s,m){const t=Folk.tribes.get(s.tribe);if(!t)return;const L=Sea.people(s).concat(Sirens.wat.filter(w=>w.ship===s.id).map(w=>Folk.byId.get(w.id)).filter(Boolean));for(const p of L)if(p.sirW&&!p.sirW.done){p.sirW.lost=m.gone||0;p.sirW.cap=s.cap;p.sirW.s0=s.id+'.'+Math.round(m.t0)}
    if(s.st!=='sink'&&!s.dead){if(m.gone){s.sirLost=(s.sirLost||0)+m.gone;s.sirN=m.n0}}else if(!L.length)t.sirGone=(t.sirGone||0)+1},
  port(t,s){/* she lies in the harbour again */const n=s.sirLost||0;if(!n)return;s.sirLost=0;const k=Sea.people(s).length||s.crew.length;t.sirL=(t.sirL||0)+n;t.sirF=cl((t.sirF||0)+.1+n*.05,0,.85);const first=!Myth.of(t,'siren');
    Folk.event(t,'The '+s.name+' came home to '+t.camp.name+' with '+n+(n===1?' sailor':' sailors')+' fewer, and those who came back did not agree about what had happened.','sea');Myth.heard(t,'siren',.2+Math.min(.2,n*.04));const e=Myth.of(t,'siren');if(e&&e.old){e.old=0;Folk.event(t,'The old tale of '+MYTH_NAME.siren+' was told again in '+t.camp.name+', and this time nobody laughed.','faith')}
    if(!first&&(t.sir||0)>.2&&Math.random()<.5)Doings.say(t,'sirgiven',YEAR*2,'Of those whom the sea had kept the '+t.name+' say that they were given to the Voice.','faith')},
  /* ---------- the holy place: the shore nearest to where she was heard ---------- */
  holy(t,x,y){if(t.sirH&&Math.random()<.8)return;const c=t.camp,reg=Eco.region(c.x,c.y);let b=null,bd=1e9;for(let r=2;r<42;r+=1.5)for(let k=0;k<20;k++){const a=k*.314+r,X=c.x+Math.cos(a)*r,Y=c.y+Math.sin(a)*r;if(!Folk.ok(X,Y)||Eco.region(X,Y)!==reg||!Sea.water(X,Y,2.4))continue;const d=Math.hypot(X-x,Y-y);if(d<bd){bd=d;b=[X,Y]}}if(b&&bd<70)t.sirH={x:+b[0].toFixed(1),y:+b[1].toFixed(1),at:W.time}},
  /* ---------- a new day among a people ---------- */
  level(t){return t.sir||0},
  target(t){const e=Myth.of(t,'siren');if(!e)return 0;const L=Folk.member(t),n=L.length||1,c=L.filter(p=>p.scar&&p.scar.k==='called').length,sea=Math.min(1,(sirenShore(t)?.45:0)+Math.min(.3,Sea.of(t).length*.1)+Math.min(.25,(t.seaTrips||0)*.01));if(!sea)return 0;const m=MYTHS.siren[e.tell],a=MYTHS.siren[e.alt];
    return cl(e.bel*(m.cult+(a?a.cult*.25:0))*(.35+sea*.8)+Math.min(.3,c/n*3)+Math.min(.14,(t.sirL||0)*.012)+(t.faith?t.faith.dev*.1:0)-(Faith.has(t,'dust')?.3:0),0,1)},
  day(t,d){const e=Myth.of(t,'siren');if(t.sirF)t.sirF=Math.max(0,t.sirF*Math.pow(.5,d/(YEAR*2.5))-.0005);if(t.sirKn)t.sirKn*=Math.pow(.5,d/(YEAR*22));if(t.sirX){t.sirX=t.sirX.filter(x=>W.time-x.at<YEAR*9);if(!t.sirX.length)delete t.sirX}if(t.sirT)t.sirT=t.sirT.filter(q=>W.time-q.at<YEAR*30);if(!e){if(t.sir)t.sir=Math.max(0,t.sir-.002);return}
    const g=this.target(t),was=t.sir||0;t.sir=was+(g-was)*Math.min(1,d/(YEAR*1.6));if(t.sir<.01)t.sir=0;
    if(was<.2&&t.sir>=.2&&!t.sirO){t.sirO=1;Folk.event(t,'The '+t.name+' began to leave the first bread and the first fish to the sea, for '+MYTH_NAME.siren+'.','faith')}
    if(!(t.sir>=.2)||t.moving)return;
    /* they give */if(t.sir>.3&&Math.random()<.05*d/DAY&&t.store>t.members.size*.25){t.store-=Math.min(t.store*.02,1.5);if(t.sir>.5&&(t.bank||0)>20)t.bank-=Math.min(8,t.bank*.02);t.sirGift=(t.sirGift||0)+1;const sp=this.place(t);if(sp&&!t.rite&&Math.random()<.4)Rites.start(t,'offering',{x:sp[0],y:sp[1],god:MYTH_NAME.siren,mode:'vigil',small:1,dur:DAY*.08,quiet:1});Doings.say(t,'sirgift',YEAR*3,'Bread, oil and beads were laid in the sea before '+t.camp.name+'. The tide took them, and that was held to be an answer.','faith')}
    /* the Night of the Song */const y=Math.floor(W.time/YEAR);if(t.sir>.34&&t.sirFest!==y&&hourAt()>18&&!t.rite&&Math.random()<.3){const sp=this.place(t);if(sp){const R=Rites.start(t,'sirens',{x:sp[0],y:sp[1],mode:t.sir>.6?'lanterns':'vigil',fire:1,dur:DAY*.16,god:MYTH_NAME.siren});if(R!==null){t.sirFest=y;t.sirRite=Math.max(t.sirRite||0,W.time+DAY*3);for(const p of Folk.member(t))if(p.mood&&!p.ship)Psyche.feel(p,'joy',.08);Doings.say(t,'sirfest',YEAR*4,'The '+t.name+' kept the Night of the Song: they stood on the shore without a word, and listened to the sea.','faith')}}}
    /* pilgrims */if(t.sir>.34&&t.sirH&&Math.random()<.06*d/DAY&&!Folk.member(t,q=>q.pilgrim==='song').length){const H=t.sirH;if(Math.hypot(H.x-t.camp.x,H.y-t.camp.y)>6){const p=Folk.member(t,q=>Doings.free(q)&&q.age>=16&&q.hp>.6&&!(q.preg>.3)&&(q.scar&&q.scar.k==='called'||q.trait.spirit>.6)&&W.time-(q.sirP||-1e9)>YEAR).sort((a,b)=>(b.scar?1:0)-(a.scar?1:0))[0];if(p){p.pilgrim='song';p.pstage='go';Doings.say(t,'sirpil',YEAR*3,p.name+' of the '+t.name+' walked to the shore where the Voice had been heard, to listen.','faith')}}}},
  place(t){const b=Settle.of(t).find(b=>b.done&&b.kind==='siren_temple')||Settle.of(t).find(b=>b.done&&b.kind==='siren_altar');if(b)return[b.x,b.y+SHELTER[b.kind].foot*.5+.3];return sirenShore(t)?Rites.shore(t):null},
  need(t,ppl,mine){const L=t.sir||0;if(L<.34||!CIV_SPRITES.siren_altar||!sirenShore(t)||t.moving||ppl.length<9||t.camp.kind==='camp')return null;const ns=t.noSite||{},no=k=>ns[k]&&W.time-ns[k]<YEAR*1.5||mine.some(b=>b.kind===k);const k=L>=.6&&ppl.length>=25&&(t.era||1)>=3&&mine.some(b=>b.kind==='siren_altar')&&!no('siren_temple')&&(t.res.stone||0)>=8?'siren_temple':!no('siren_altar')&&(t.res.stone||0)>=2?'siren_altar':null;if(!k)return null;
    const xy=Navy.site(t,SHELTER[k].foot);if(!xy){(t.noSite||(t.noSite={}))[k]=W.time;return null}return{kind:k,why:k==='siren_altar'?'they wish to lay gifts before the Voice in the Sea':'the altar by the sea has grown too small for those who come',xy}},
  /* ---------- before they sail ---------- */
  bless(t,s,job){if((t.sir||0)<.2||job.kind==='lighter')return;const V=t.sirV||(t.sirV={n:0,ok:0,bad:0});s.sirG=1;V.n++;t.store=Math.max(0,t.store-Math.min(t.store*.01,.6));t.sirRite=Math.max(t.sirRite||0,W.time+DAY*6);if(t.sirF>.1)t.sirF*=.9;Doings.say(t,'sirbless',YEAR*3,'Before the '+s.name+' sailed they poured oil on the water, and asked the Voice to let her pass.','faith')},
  back(t,s){if(!s.sirG)return;s.sirG=0;const V=t.sirV;if(!V)return;V.ok++;if(V.ok===6)Folk.event(t,'Six ships had gone out with a gift to the sea and six had come home. Among the '+t.name+' that is enough to believe in it.','faith')},
  gone(t,s){if(!s.sirG)return;s.sirG=0;const V=t.sirV;if(!V)return;V.bad++;const e=Myth.of(t,'siren');if(e)Doings.say(t,'sirbad',YEAR*2,'The '+s.name+' had sailed with a gift to the sea and was lost all the same. '+(e.bel>.45?'The gift was too small, they said.':'There were those who asked what the gifts were for.'),'faith');if(e&&e.bel<=.45)e.bel*=.85},
  /* ---------- the waters they sail round (Sea.route, Sea.ground) ---------- */
  dread(t){if(!t||!t.sirX||!t.sirX.length)return null;const k=(t.sirRite||0)>W.time&&(t.sir||0)>.45?0:Math.min(1,.45+(t.sirF||0)*1.2);return k?{L:t.sirX,k}:null},
  cost(D,x,y){let v=0;for(const q of D.L){const d=Math.hypot(q.x-x,q.y-y);if(d<q.r)v+=7*D.k*(1-d/q.r)}return v},
  /* ---------- those who carry it ---------- */
  haunted(){const hr=hourAt(),n=hr>19||hr<5;for(const p of Folk.list){if(!p.scar||p.dead)continue;const k=p.scar,t=Folk.tribes.get(p.tribe);k.v=Math.max(.15,k.v*Math.pow(.5,DAY/2/(YEAR*14)));if(!t)continue;
      if(k.k==='song'){if(n&&p.mood&&Math.random()<.25*k.v){Psyche.feel(p,'grief',.05);p.energy=Math.max(.1,p.energy-.12*k.v)}}
      else if(k.k==='called'){if(p.trait&&p.trait.spirit<.9)p.trait.spirit=Math.min(.95,p.trait.spirit+.002);const e=Myth.of(t,'siren')||Myth.heard(t,'siren',.1);if(e&&Math.random()<.05)e.bel=cl(e.bel+.01,MYTH_MIN,MYTH_MAX);if(Math.random()<.01)Doings.say(t,'sircalled',YEAR*4,p.name+' stands on the shore at night and answers somebody. Some have begun to stand there as well.','faith')}
      if(k.k!=='fear'&&n&&hr>19&&sirenShore(t)&&Doings.free(p)&&!p.inside&&Math.random()<.3*k.v){const s=Rites.shore(t);if(s&&Math.hypot(s[0]-t.camp.x,s[1]-t.camp.y)<14)Folk.set(p,'idle',s[0],s[1])}}},
  tick(){for(const t of Folk.tribes.values())this.day(t,DAY/2);
    for(const p of Folk.list){const k=p.sirW;if(k&&!k.done&&!p.dead&&!p.ship&&!p.sea&&W.time-k.at>6)this.home(p,Folk.tribes.get(p.tribe));if(k&&k.done&&W.time-k.at>YEAR)delete p.sirW}this.haunted()},
};
SAVE_MODS.SirenLore=[()=>SirenLore,'acc TALES'];
DV.on('worldReset',()=>{SirenLore.acc=0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Folk.tribes.size)return;SirenLore.acc+=sd;if(SirenLore.acc>=DAY/2){SirenLore.acc-=DAY/2;SirenLore.tick()}});
DV.on('sirenOver',(S,s,m)=>SirenLore.over(S,s,m));
DV.on('tribeFounded',t=>{const P=t.parent&&Folk.tribes.get(t.parent);if(P){for(const k of['sir','sirKn','sirF'])if(P[k])t[k]=P[k]*.8;if(P.sirX)t.sirX=P.sirX.map(x=>Object.assign({},x))}});
{const N=Sea.need;Sea.need=function(t,ppl,mine){return N.apply(this,arguments)||SirenLore.need(t,ppl,mine)};
 const S=Sea.send;Sea.send=function(t,s,job){const r=S.apply(this,arguments);SirenLore.bless(t,s,job||{});return r};
 const K=Sea.sink;Sea.sink=function(s){const t=Folk.tribes.get(s.tribe);if(t&&s.st!=='sink'&&!s.dead)SirenLore.gone(t,s);return K.apply(this,arguments)};
 const H=Sea.home;Sea.home=function(t,s){SirenLore.back(t,s);return H.apply(this,arguments)};
 /* the harbour counts who is missing */
 const T=Sea.step;Sea.step=function(s){const a=s.st,r=T.apply(this,arguments);if(s.sirLost&&s.st==='moored'&&a!=='moored'){const t=Folk.tribes.get(s.tribe);if(t)SirenLore.port(t,s)}return r};
 const B=Sea.barter;Sea.barter=function(t,s){const o=Folk.tribes.get(s.job&&s.job.to),r=B.apply(this,arguments);if(o)for(const[a,b]of[[t,o],[o,t]]){const e=Myth.of(a,'siren');if(e&&!Myth.of(b,'siren')&&Math.random()<.25+e.bel*.5)Myth.heard(b,'siren',.03+e.bel*.14,{from:a.name,tell:e.tell});if((a.sirKn||0)>(b.sirKn||0)+.1)b.sirKn=(b.sirKn||0)+(a.sirKn-(b.sirKn||0))*.15}return r};
 const C=Sea.course;Sea.course=function(s){const o=this.dreadful;this.dreadful=SirenLore.dread(Folk.tribes.get(s.tribe));try{return C.apply(this,arguments)}finally{this.dreadful=o}};
 const P=Wonders.pilgrimStep;Wonders.pilgrimStep=function(p,t,c){if(p.pilgrim!=='song')return P.apply(this,arguments);const H=t.sirH;if(!H){p.pilgrim=0;return false}if(p.pstage==='go'){Folk.set(p,'pilgrim',H.x+(Math.random()-.5)*.5,H.y+(Math.random()-.5)*.3);return true}if(p.pstage==='pray'&&W.time<p.prayEnd){if(p.state!=='pray')Folk.set(p,'pray');return true}
   p.pilgrim=0;p.pstage='';p.sirP=W.time;if(p.mood)Psyche.feel(p,'joy',.2);if(t.faith)t.faith.dev=Math.min(1,t.faith.dev+.01);Folk.note(p,'Walked to the shore where the Voice was heard, and sat there till dark');Folk.done(p);return false}}
for(const k of['siren_altar','siren_altar_d','siren_temple','siren_temple_d'])if(CIV_SPRITES[k]&&!SKIN_ART.includes(k))SKIN_ART.push(k);
{const P=Skins.pick;Skins.pick=function(b){if(b.kind==='siren_altar'||b.kind==='siren_temple')return CIV_SPRITES[b.kind+'_d']&&(Looks.sand(b.x,b.y)||this.desert(Folk.tribes.get(b.tribe)))?b.kind+'_d':null;return P.apply(this,arguments)}}
/* the first altar, the first house: told once to every people (the Holy Book and the narrator hear it from here) */
{const F=Settle.finish;Settle.finish=function(b,t){const r=F.apply(this,arguments);if(t&&t.camp&&b.kind==='siren_altar')Doings.say(t,'siraltar',1e9,'In '+t.camp.name+' they set an altar by the sea, with its face to the water.','faith');else if(t&&t.camp&&b.kind==='siren_temple')Doings.say(t,'sirtemple',1e9,'In '+t.camp.name+' they built a house for the Voice, and its steps go down into the tide.','faith');return r}}
