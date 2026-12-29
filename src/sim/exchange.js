/* ---- src/sim/exchange.js ---- */
'use strict';
/* ===== What peoples take from each other (Phase 7.8) =====
   Customs already passed along busy trade roads and from lords to vassals (ethnos.js), gods between neighbours (faith.js),
   words between near peoples (Faith.speech), crafts from whoever lives near (tech.js). Here all of it hangs on how two
   peoples really meet, and is written down.
     Ways       reach(t,o): how much of the ways of o comes to t, and by what: goods on a living route, a shared border, people
                of o who live among t (migration.js), envoys and treaties, lords and soldiers, pilgrims and the same gods,
                preachers. War and closed markets cut it. A people that is larger, further on or well spoken of is copied more.
     What       each season a people may take one thing, from whom it hears most: a custom (Ethnos.adopt), a word (into the
                lexicon: every later name is built with it), a god, a feast, a head start in a craft. How open they are comes
                from their ways: the traditional take little.
     Tongues    t.tng[o]: the share of t that understands the tongue of o. It grows where they meet and fades where they do not.
                Those who understand each other trade a little better and think a little better of each other.
     Preachers  a people that wants others to pray as it does (Policy), or with a faith that spreads the word, sends one. They walk
                there, stay some days, and win a few, or are chased away. Those who are won keep that faith (p.cr).
   L: the last things taken {at,a (who took),b (from whom),an,bn,k,what,by,text}. Exchange.off=1: as before 7.8. */
const XCH_BY={road:'along the trade road',border:'across the border',folk:'with those who came to live there',envoy:'from the envoys',lord:'from their lords',faith:'with the pilgrims',preach:'from a preacher',old:'from the neighbours'};
const XCH_K={cuisine:{name:'Food',col:'#c98a2b'},music:{name:'Music',col:'#4f86a8'},art:{name:'Art',col:'#c06a86'},taboo:{name:'Belief',col:'#74529c'},word:{name:'Words',col:'#5a9a8a'},god:{name:'Gods',col:'#b98a1e'},feast:{name:'Feasts',col:'#c5532f'},craft:{name:'Crafts',col:'#7a6a50'},faith:{name:'Faith',col:'#8a6fb0'}};
Object.assign(FOLK_STATE,{preach:'Speaking of their gods'});Object.assign(COMMIT,{preach:60});
const Exchange={
  L:[],off:0,quiet:0,acc:0,stats:{n:0,preached:0,won:0,chased:0},
  reset(){this.L=[];this.acc=0;this.RM=null;for(const k in this.stats)this.stats[k]=0},
  T(i){return Folk.tribes.get(+i)},
  kin(a,b){return(a.lang.family||a.lang.name)===(b.lang.family||b.lang.name)},
  /* ---------- by what ways one people hears of another ---------- */
  reach(t,o){const R=[],add=(k,v,s)=>{if(v>=.02)R.push([k,v,s])},ties=(t.ties||{})[o.id]||0,war=!!War.at(t,o);if(t===o||!Explore.met(t,o))return{v:0,R};
    {let v=0,s='';for(const r of typeof Routes!=='undefined'&&!Routes.off?[Routes.get(t,o),Routes.get(t,o,1)]:[])if(r&&!/^(cut|quiet)$/.test(r.st)){v+=.07+r.lv*.055;s='the '+(r.sea?'ships':'caravans')+' between '+t.camp.name+' and '+o.camp.name}if(!v&&ties>=2){v=Math.min(.12,ties*.015);s='traders who come now and then'}add('road',v,s)}
    if(typeof Geopol!=='undefined'&&!Geopol.off){const q=Geopol.get(t,o);if(q&&q.len)add('border',(.05+Math.min(.09,q.len*.006))*(q.st==='strained'||q.st==='disputed'?.5:1),'the shared border')}else if(War.dist(t,o)<Polity.radius(t)+Polity.radius(o)+4)add('border',.08,'neighbours');
    {const S=Exodus.share(t),n=S.from[o.id]||0;if(n)add('folk',Math.min(.4,n/S.n*1.8+.02),n+(n===1?' of theirs lives':' of theirs live')+' at '+t.camp.name)}
    {const P=Diplomacy.P[Diplomacy.key(t,o)]||{};let v=0;if(P.emb)v+=.07;if(t.allies&&t.allies[o.id])v+=.06;if(Treaty.has(t,o,'open'))v+=.09;if(Treaty.has(t,o,'access'))v+=.03;add('envoy',v,'envoys and treaties')}
    if(t.overlord===o.id)add('lord',t.under&&t.under.kind!=='vassal'?.26:.14,'those who rule over them');else if(o.overlord===t.id)add('lord',.05,'those they rule over');
    if(t.faith&&o.faith&&t.faith.rid&&t.faith.rid===o.faith.rid)add('faith',.07,'the same gods');{const p=(t.xch||{})[o.id];if(p&&p.until>W.time)add('preach',.08,'the words of '+p.n)}
    let v=0;for(const r of R)v+=r[1];if(this.kin(t,o))v*=1.2;if(war)v*=.25;if(Diplomacy.pact(t,o,'embargo'))v*=.6;return{v,R:R.sort((a,b)=>b[1]-a[1])}},
  /* who is looked up to */
  shine(o,t){const f=typeof Relate!=='undefined'?Relate.fame(o):0;return cl(1+((o.era||1)-(t.era||1))*.25+cl(o.members.size/Math.max(10,t.members.size)-1,-.5,1.5)*.18+f*.004+(Statecraft.rel(t,o))*.004,.4,2.4)},
  from(t){const L=[];for(const o of Folk.tribes.values()){if(o===t)continue;const r=this.reach(t,o);if(r.v>.03)L.push({o,v:r.v*this.shine(o,t),R:r.R})}return L.sort((a,b)=>b.v-a.v)},
  /* ---------- the book of it ---------- */
  log(t,o,k,what,by,text){this.stats.n++;this.L.push({at:W.time,a:t.id,b:o.id,an:t.name,bn:o.name,k,what:String(what),by:by||'old',text:text||''});if(this.L.length>260)this.L.splice(0,this.L.length-260)},
  tell(t,o,s,kind){if(t.members.size>=8)Folk.event2(t,o,s,kind||'culture')},
  /* ---------- the things themselves ---------- */
  custom(t,o,by){const w=Ethnos.of(t),v=Ethnos.of(o),K=['cuisine','music','art'].concat(/^(lord|preach|folk)$/.test(by)?['taboo']:[]).filter(k=>w[k]!==v[k]&&!(k==='cuisine'&&v[k]==='bread'&&!t.knows.farming)&&!(k==='art'&&v[k]==='metal'&&!t.knows.smelting));const k=K[Math.floor(Math.random()*K.length)];if(!k)return false;this.by=by;const r=Ethnos.adopt(t,o,k,XCH_BY[by]);this.by='';return r},
  /* a word, fitted to how they speak */
  WORDS:{road:['gold','salt','sea','new','great','gift'],border:['river','hill','bison','spear','grass','stone'],folk:['home','mother','feast','child','bread','warm'],envoy:['chief','gift','high','wise'],lord:['chief','spear','great','blood'],faith:['god','holy','pray','soul'],preach:['god','holy','pray','dream'],old:['gift','boar']},
  fit(L,w){let s=w.toLowerCase();for(const[a,b]of L.shifts||[])if(a instanceof RegExp){a.lastIndex=0;s=s.replace(a,b)}if(/[aeiouy]$/.test(L.lex.speech||'')&&!/[aeiouy]$/.test(s))s+=Object.keys(L.V)[0];return s||w},
  word(t,o,by){const L=t.lang,M=o.lang;if(!L||!M||this.kin(t,o))return false;const C=(this.WORDS[by]||this.WORDS.old).filter(c=>M.lex[c]&&LEX_CONCEPTS.includes(c)&&M.lex[c]!==L.lex[c]&&!(L.loans||[]).some(x=>x.c===c));const c=C[Math.floor(Math.random()*C.length)];if(!c)return false;const w=this.fit(L,M.lex[c]);L.lex[c]=w;L.used&&L.used.add&&L.used.add(w);(L.loans||(L.loans=[])).push({c,from:M.name,i:o.id,w});if(L.loans.length>40)L.loans.shift();this.log(t,o,'word','"'+w+'" ('+c+')',by);if(Math.random()<.5)this.tell(t,o,'The '+t.name+' say "'+w+'" for '+c+' now. The word came '+XCH_BY[by]+' of the '+o.name+'.');return true},
  god(t,o,by){const A=o.faith,B=t.faith;if(!A||!B||!B.gods.length||!A.gods.length||B.gods.length>=7||A.rid&&A.rid===B.rid)return false;const m=Faith.mod(t,'borrow');if(!(Math.random()<m*.8))return false;const g=A.gods.find(g=>g.dom!=='hero'&&!B.gods.some(h=>h.dom===g.dom));if(!g)return false;B.gods.push(Object.assign({},g,{fav:4,at:W.time,when:Folk.when(),why:'borrowed from the '+o.name,borrowed:o.name,bi:o.id}));B.borrowed=(B.borrowed||0)+1;this.log(t,o,'god',g.name,by);this.tell(t,o,'The '+t.name+' began to honour '+g.name+', '+(g.sex==='F'?'goddess':'god')+' of '+DOM_LABEL[g.dom]+', whom they had come to know '+XCH_BY[by]+' of the '+o.name+'.','faith');return true},
  feast(t,o,by){const A=o.faith&&o.faith.cust&&o.faith.cust.fests,B=t.faith&&t.faith.cust&&t.faith.cust.fests;if(!A||!B||B.length>=9)return false;const f=A.find(f=>f&&f.id&&FESTIVALS[f.id]&&!B.some(x=>x.id===f.id));if(!f)return false;const g=Faith.chief(t);B.push(Object.assign({},f,{god:f.dom&&Faith.god(t,f.dom)?Faith.god(t,f.dom).name:g?g.name:''}));this.log(t,o,'feast',f.name,by);this.tell(t,o,'The '+t.name+' keep '+(/^the /i.test(f.name)?f.name.replace(/^The/,'the'):'the '+f.name.toLowerCase())+' as the '+o.name+' do. They learned it '+XCH_BY[by]+'.');return true},
  craft(t,o,by){const L=Object.keys(o.knows||{}).filter(id=>TECH[id]&&!t.knows[id]&&TECH[id].needs.every(q=>t.knows[q])&&TECH[id].era<=(t.era||1)+1&&!TECH[id].practice&&((t.prog||{})[id]||0)<TECH[id].cost*.6);const id=L.sort((a,b)=>TECH[b].want(t)-TECH[a].want(t))[0];if(!id)return false;(t.prog||(t.prog={}))[id]=(t.prog[id]||0)+TECH[id].cost*.22;const seen=this.L.some(e=>e.a===t.id&&e.k==='craft'&&e.what===TECH[id].name);this.log(t,o,'craft',TECH[id].name,by);if(!seen)this.tell(t,o,'The '+t.name+' had seen '+TECH[id].name.toLowerCase()+' among the '+o.name+', and began to try it themselves.','discovery');return true},
  /* ---------- a season ---------- */
  season(t){if(this.off)return;const F=this.from(t),w=Ethnos.of(t),V=w.v,open=1.3-V.traditional;t.tng=t.tng||{};const g=t.tng;
    for(const e of F.slice(0,14)){const v=Math.min(.6,e.v),a=(open*.012)*v;for(const k of WAY_VALUES)V[k]=cl(V[k]+(Ethnos.of(e.o).v[k]-V[k])*a);
      /* tongues: traders and those who live there learn first */const kin=this.kin(t,e.o),cap=cl((kin?.55:0)+v*1.5),c=g[e.o.id]||(kin?.4:0);g[e.o.id]=Math.round((c+(cap-c)*(cap>c?.07:.02))*1000)/1000}
    for(const i in g){const o=this.T(i);if(!o||!F.some(e=>e.o===o)){g[i]=Math.round((g[i]-.012)*1000)/1000;if(!o||g[i]<.02)delete g[i]}}
    if(F.length&&t.members.size>=6){let s=0;for(const e of F)s+=e.v;if(Math.random()<cl(s*.16*open,0,.2)){let x=Math.random()*s,e=F[0];for(const q of F){x-=q.v;if(x<=0){e=q;break}}
        let r=Math.random()*e.R.reduce((a,q)=>a+q[1],0),by=e.R[0][0];for(const q of e.R){r-=q[1];if(r<=0){by=q[0];break}}
        const W1={custom:3,word:2.4,god:/^(faith|preach|folk|lord)$/.test(by)?1.6:.6,feast:/^(faith|folk|border)$/.test(by)?1.2:.5,craft:/^(road|folk|envoy)$/.test(by)?1.3:.4},K=Object.keys(W1).map(k=>[k,W1[k]*Math.random()]).sort((a,b)=>b[1]-a[1]);for(const[k]of K)if(this[k](t,e.o,by))break}}
    if(typeof Policy!=='undefined')this.mission(t)},
  /* ---------- preachers ---------- */
  mission(t){const P=t.pol||{},F=t.faith;if(!F||!F.rid||!F.gods.length||t.moving||t.members.size<18||F.dev<.4||Econ.days(t)<1.4||t.preacher&&Folk.byId.get(t.preacher)&&Folk.byId.get(t.preacher).trip||W.time<(t.preT||0))return null;const aim=P.k==='faith',z=(aim?.3:0)+(Faith.has(t,'zeal')?.12:0)+(Faith.has(t,'closed')?-.3:0)+(F.org?.03:0);if(Math.random()>z)return null;
    let o=aim&&P.to?this.T(P.to):null;if(!o||!this.may(t,o)){const L=[...Folk.tribes.values()].filter(q=>this.may(t,q)).map(q=>[War.dist(t,q)-Statecraft.rel(t,q)*.3-(q.faith?0:10)+(q.faith?q.faith.dev*30:0),q]).sort((a,b)=>a[0]-b[0]);o=L[0]&&L[0][1]}if(!o)return null;return this.preach(t,o)},
  may(t,o){return o!==t&&!o.moving&&o.members.size>=8&&Explore.met(t,o)&&!War.at(t,o)&&!Plague.closed(o)&&(!o.faith||o.faith.rid!==t.faith.rid)&&War.dist(t,o)<80&&!((o.xch||{})[t.id]&&o.xch[t.id].until>W.time)&&Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)},
  preach(t,o){const c=Folk.member(t,p=>Journey.free(p,t)&&!p.cr&&!p.thrall&&!p.sol&&!p.nb&&!p.rg).sort((a,b)=>(b.trait.spirit||.5)+(b.trait.brave||.5)*.4-(a.trait.spirit||.5)-(a.trait.brave||.5)*.4)[0];if(!c)return null;const T=Journey.start(c,t,'preach',o.camp.x,o.camp.y,{to:o.id,max:YEAR*.7,n:0,end:0});t.preacher=c.id;t.preT=W.time+YEAR*2.5;this.stats.preached++;const g=Faith.chief(t);Folk.note(c,'Set out to speak of '+(g?g.name:'the gods')+' to the '+o.name);Folk.event2(t,o,c.name+' of the '+t.name+' took a staff and set out for '+o.camp.name+', to speak of '+(g?g.name:'their gods')+' there.','faith');return T},
  /* a day among the others: some listen, some throw stones */
  speak(p,t,T){const o=this.T(T.to),back=()=>{T.stage='back';T.t0=W.time;Folk.done(p)};if(!o||o.gone||War.at(t,o)||!t.faith||!t.faith.rid){back();return}const F=Faith.of(o),rid=t.faith.rid;if(!T.end){T.t0=W.time;/* the way there does not count against the stay */T.end=W.time+DAY*(1.6+Math.random()*1.4);T.next=W.time+DAY*.3;Explore.meet(t,o,p);(o.xch||(o.xch={}))[t.id]={n:p.name,until:W.time+YEAR*4}}
    if(W.time>=T.next){T.next=W.time+DAY*(.3+Math.random()*.3);const hard=(Faith.has(o,'closed')?.3:0)+(Faith.has(o,'zeal')?.18:0)+(o.shaman?.04:0)+Math.max(0,-Statecraft.rel(o,t))/250+(Ethnos.taboo(o,'strangers')?.08:0)-(Faith.has(o,'open_arms')?.25:0);if(Math.random()<hard){this.stats.chased++;p.hp=Math.max(.2,p.hp-.12);Psyche.feel(p,'grief',.2);Folk.event2(o,t,'They threw stones after '+p.name+' at '+o.camp.name+'. The gods of the '+t.name+' were not wanted there.','faith');Diplomacy.remember(t,o,'chased away one who spoke of our gods',-4);back();return}
      const L=[];Folk.near(p,9,q=>{if(q.tribe===o.id&&q.age>=12&&!q.dead&&q.id!==o.chief&&q.id!==o.shaman&&q.cr!==rid&&!q.thrall)L.push(q)});L.sort((a,b)=>(a.mood&&a.mood.h!=null?a.mood.h:.5)-(b.mood&&b.mood.h!=null?b.mood.h:.5));const ch=.5*(1.15-F.dev)*(.6+(p.trait.spirit||.5)*.8);for(const q of L.slice(0,2))if(Math.random()<ch){q.cr=rid;T.n++;this.stats.won++;const g=Faith.chief(t);Folk.note(q,'Listened to '+p.name+' of the '+t.name+', and prays to '+(g?g.name:'their gods')+' since')}}
    if(W.time>=T.end){if(T.n){this.log(o,t,'faith',T.n+(T.n===1?' was won':' were won'),'preach');Folk.event2(o,t,T.n+(T.n===1?' person':' people')+' at '+o.camp.name+' pray to the gods of the '+t.name+' since '+p.name+' spoke there.','faith')}back();return}
    const a=W.time*.11+p.id;Folk.set(p,'journey',o.camp.x+Math.cos(a)*2.6,o.camp.y+1+Math.sin(a)*1.8)},
  /* ---------- clocks and saves ---------- */
  tick(sd){this.acc+=sd;if(this.acc>=YEAR/4){this.acc=0;Turns.go('exchange',[...Folk.tribes.values()],DAY,t=>this.season(t))}},
  mend(){const ob=o=>o&&typeof o==='object'&&!Array.isArray(o),num=v=>typeof v==='number'&&isFinite(v);if(!ob(this.stats))this.stats={};for(const k of['n','preached','won','chased'])if(!num(this.stats[k]))this.stats[k]=0;if(!num(this.acc))this.acc=0;this.L=(Array.isArray(this.L)?this.L:[]).filter(e=>ob(e)&&XCH_K[e.k]&&num(e.at)&&e.at<=W.time+1&&num(e.a)&&num(e.b)).slice(-260);for(const e of this.L)if(!XCH_BY[e.by])e.by='old';
    /* a save cannot hold the sound changes of a language themselves, only what they are called: they are looked up again */
    const sh=L=>{if(L&&Array.isArray(L.shifts))L.shifts=L.shifts.map(x=>Array.isArray(x)?Lang.shiftsOf(L).find(q=>q[2]===x[2])||SHIFTS.find(q=>q[2]===x[2])||(x[0]instanceof RegExp?x:null):null).filter(Boolean)};for(const t of[...Folk.tribes.values(),...(Folk.graveyard||[])])sh(t.lang);for(const b of(Folk.bands?Folk.bands.values():[]))sh(b.lang);
    for(const t of Folk.tribes.values()){if(t.tng!=null){if(!ob(t.tng))t.tng={};for(const i in t.tng)if(!num(t.tng[i]))delete t.tng[i];else t.tng[i]=cl(t.tng[i])}if(t.xch!=null){if(!ob(t.xch))t.xch={};for(const i in t.xch)if(!ob(t.xch[i])||!num(t.xch[i].until))delete t.xch[i]}if(t.preT!=null&&!num(t.preT))t.preT=0}},
  /* how many of t understand o, and the tongue most peoples can follow */
  knows(t,o){return t===o?1:t.tng&&t.tng[o.id]||(this.kin(t,o)?.4:0)},
  common(){let b=null,m=0;const T=[...Folk.tribes.values()];if(T.length<3)return null;for(const o of T){let s=0;for(const t of T)if(t!==o)s+=this.knows(t,o);s/=T.length-1;if(s>m){m=s;b=o}}return b?{o:b,v:m}:null},
  /* who gave the most */
  givers(span){const c={};for(const e of this.L)if(W.time-e.at<(span||YEAR*30)){const q=c[e.b]||(c[e.b]={id:e.b,n:e.bn,k:0,to:{}});q.k++;q.to[e.a]=1}return Object.values(c).sort((a,b)=>b.k-a.k)},
};
SAVE_MODS.Exchange=[()=>Exchange,'off quiet RM by WORDS'];
DIPLO_DEEDS.stones={t:/chased away one who spoke of our gods/,fame:0,name:'a preacher chased away'};
{const A0=Ethnos.adopt;Ethnos.adopt=function(t,o,k){const r=A0.apply(this,arguments);if(r&&!Exchange.off)Exchange.log(t,o,k,WAYS[k][o.ways[k]],Exchange.by||(t.overlord===o.id?'lord':'folk'));return r};
 /* gods and words that passed by the older ways are written down too */
 const Y0=Faith.yearly;Faith.yearly=function(){if(Exchange.off)return Y0.apply(this,arguments);const B=new Map();for(const t of Folk.tribes.values())B.set(t,[t.faith?t.faith.gods.length:0,t.faith?t.faith.rid:0]);const r=Y0.apply(this,arguments);for(const[t,b]of B){const F=t.faith;if(!F)continue;if(F.rid!==b[1]&&b[1]){const o=[...B.keys()].find(q=>q!==t&&q.faith&&q.faith.rid===F.rid);if(o)Exchange.log(t,o,'faith',(Faith.R.get(F.rid)||{name:'their faith'}).name,'old')}else if(F.gods.length>b[0]){const g=F.gods[F.gods.length-1],o=g.borrowed&&[...B.keys()].find(q=>q.name===g.borrowed);if(o)Exchange.log(t,o,'god',g.name,'old')}}return r};
 const S0=Faith.speech;Faith.speech=function(){if(Exchange.off)return S0.apply(this,arguments);const B=new Map();for(const t of Folk.tribes.values())B.set(t,(t.lang.loans||[]).length);const r=S0.apply(this,arguments);for(const[t,n]of B){const L=t.lang.loans||[];if(L.length>n){const l=L[L.length-1],o=[...B.keys()].find(q=>q!==t&&q.lang.name===l.from);if(o)Exchange.log(t,o,'word','"'+l.w+'" ('+l.c+')','old')}}return r};
 /* a preacher at work */
 const J0=Journey.work;Journey.work=function(p,t){const T=p.trip;if(!T||T.k!=='preach'||T.stage!=='go')return J0.apply(this,arguments);if(!Folk.arrived(p,2.2))return;Folk.done(p);Exchange.speak(p,t,T)};
 const D0=Journey.decide;Journey.decide=function(p,t,c){const T=p.trip;if(T&&T.k==='preach'&&T.stage==='go'&&T.end){if(p.hunger>.45){const o=Exchange.T(T.to);if(o&&o.store>4){o.store-=.4;p.hunger=Math.max(.05,p.hunger-.4)}}if(!c.night&&p.thirst<.6){Exchange.speak(p,t,T);return true}}return D0.apply(this,arguments)};
 /* those who understand each other */
 const W0=Relate.weigh;Relate.weigh=function(a,b){const F=W0.apply(this,arguments);if(Exchange.off||!a.tng)return F;const v=a.tng[b.id]||0;if(v>.25&&!Exchange.kin(a,b))F.push(['speech',Math.round(v*50)/10,'many of us understand their tongue']);return F};
 Relate.GONE.speech='few understood their tongue any more';
 const T0=Diplomacy.trade;Diplomacy.trade=function(t,o){const v=T0.apply(this,arguments);return v&&!Exchange.off&&t&&o?v*(1+Math.min(.12,Math.min(Exchange.knows(t,o),1)*.12)):v};
 const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Exchange.mend()}catch(e){console.warn(e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
DV.on('worldReset',()=>Exchange.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G&&!Exchange.off)Exchange.tick(sd)});
