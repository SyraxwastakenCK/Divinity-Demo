/* ---- src/sim/legacy.js ---- */
'use strict';
/* ===== Cultural and religious historical memory (Phase 10.4) =====
   What a people leaves in the lives of others, counted from what is there, and the days on which a people remembers what happened to it.
     Traces     scan(): for every people of today, what came from which other people, living or gone: words in the tongue (exchange.js), a tongue
                that grew out of theirs, food, music, art and beliefs taken over (ethnos.js), customs (traditions.js), gods and a faith they founded
                (faith.js), crafts they taught (tech.js), houses they raised that stand in towns of others, people who live by their ways.
                Nothing is added by hand: a word that is replaced, a faith that dies, a house that falls is gone from the count.
     Legacies   Legacy.B: once a year, how much of the life of the world carries traces of a people (0..100), as a series.
     Tongues    the tongue of a people that is gone lives on as the tongue of prayer and letters where its organised faith is kept by people who
                write, and as a common tongue among peoples who all still follow it: it fades far more slowly, and two who know the same third tongue understand each other.
     Old ways   a people that is rid of its lord may take up again what it had before him (Ethnos.adopt keeps what was replaced).
     Days       t.cmm: a day kept every year in the season of the event, with a feast of the faith (faith.js holds it: people really gather and
                eat): freedom, a war won, the dead of a famine, a sickness or a disaster, a great one, the founding. It binds the people, eases grief,
                keeps a grudge warm or lets it cool, and a lord of today does not like to see a day of freedom. Kept it grows strong; not kept, or
                with the years, it is given up.
     Books      Legacy.F[faith] and Legacy.C[culture]: who followed, year by year, and what happened to them.
   Legacy.off=1: nothing of this acts, nothing is written. */
const LEG_KINDS={tongue:{n:'Tongue',c:'#5a9a8a',w:.25},word:{n:'Words',c:'#7fc0ae',w:.06,m:.3},way:{n:'Ways of life',c:'#c98a2b',w:.14},custom:{n:'Customs',c:'#d9b25a',w:.15},faith:{n:'Faith',c:'#8a6cc0',w:.35},god:{n:'Gods',c:'#b79be0',w:.12},craft:{n:'Crafts',c:'#4f86a8',w:.03,m:.3},town:{n:'Houses they built',c:'#a8693a',w:.03,m:.25},folk:{n:'People of their ways',c:'#c06a86',w:.4}};
const CMM_KINDS={freedom:{n:'freedom',time:'dusk',mode:'dance'},victory:{n:'a victory',time:'dusk',mode:'feast'},dead:{n:'the dead',time:'night',mode:'procession'},great:{n:'a great one',time:'dusk',mode:'procession'},founder:{n:'the founding',time:'dusk',mode:'feast'}};
Object.assign(HIST_TYPES,{revival:{n:'Old ways come back',g:'works',c:'#d58fb5'},memorial:{n:'A day of remembrance',g:'works',c:'#c9b458'}});Object.assign(HIST_BASE,{revival:14,memorial:8});
Object.assign(HIST_WHY,{oldways:p=>'it was not forgotten what their elders had done',remember:(p,n)=>'they would not forget '+(n||p)});
const Legacy={
  off:0,B:{},F:{},C:{},by:0,acc:0,stats:{days:0,kept:0,given:0,revived:0},
  reset(){this.B={};this.F={};this.C={};this.by=0;this.acc=0;this.now=null;this.nT=-1;this.stats={days:0,kept:0,given:0,revived:0}},
  T(i){return Folk.tribes.get(+i)},
  names(){const N=new Map(),L=new Map();for(const t of[...(Folk.graveyard||[]),...Folk.tribes.values()]){N.set(t.name,t.id);if(t.lang&&!L.has(t.lang.name))L.set(t.lang.name,t.id)}return{N,L}},
  /* ---------- what came from whom: Map source -> Map people -> [[kind, how much, what]] ---------- */
  scan(){if(this.now&&this.nT===W.time)return this.now;const G=new Map(),{N,L}=this.names(),put=(s,t,k,n,x)=>{s=+s;if(!s||s===t.id||!(n>0))return;let g=G.get(s);if(!g)G.set(s,g=new Map());let q=g.get(t.id);if(!q)g.set(t.id,q=[]);const e=q.find(e=>e[0]===k);if(e){e[1]+=n;if(x&&e[2].length<6)e[2].push(x)}else q.push([k,n,x?[x]:[]])},own=new Map();
    const cul=new Map();for(const c of Ethnos.list)cul.set(c.id,c);
    for(const b of Settle.list)if(b.o0&&b.done&&!b.abandoned&&b.tribe&&b.tribe!==b.o0){const k=b.tribe+':'+b.o0;own.set(k,(own.get(k)||0)+1)}
    for(const t of Folk.tribes.values()){const n=t.members.size;if(!n)continue;const La=t.lang;
      if(La){if(La.parent&&L.has(La.parent))put(L.get(La.parent),t,'tongue',1,La.name+' grew out of '+La.parent);for(const w of La.loans||[])if(w.i||L.has(w.from))put(w.i||L.get(w.from),t,'word',1,'"'+w.w+'" for '+w.c)}
      const V=t.ways;if(V&&V.born)for(const k in V.born){const b=V.born[k];if(b&&b.from)put(b.from,t,'way',1,(WAYS[k]||{})[V[k]]||V[k])}
      const C=t.trad&&t.trad.c;if(C)for(const k in C)if(C[k].by&&TRAD[k])put(C[k].by,t,'custom',1,TRAD[k].name);
      const F=t.faith;if(F){const R=F.rid&&Faith.R.get(F.rid);if(R){put(R.tid,t,'faith',1,R.name)}for(const g of F.gods)if(g.borrowed&&(g.bi||N.has(g.borrowed)))put(g.bi||N.get(g.borrowed),t,'god',1,g.name)}
      const M=t.techMeta||{};for(const k in M)if(M[k].from&&M[k].how!=='inherited'&&(M[k].fi||N.has(M[k].from))&&TECH[k])put(M[k].fi||N.get(M[k].from),t,'craft',1,TECH[k].name.toLowerCase());
      const c={};for(const id of t.members){const p=Folk.byId.get(id),q=p&&p.cul&&p.cul!==t.cul?cul.get(p.cul):null;if(q&&q.by!==t.id)c[q.id]=(c[q.id]||0)+1}for(const i in c)put(cul.get(+i).by,t,'folk',c[i]/n,cul.get(+i).name)}
    for(const[k,n]of own){const[a,b]=k.split(':'),t=this.T(a);if(t)put(b,t,'town',n,'')}
    this.now=G;this.nT=W.time;return G},
  /* how much of the life of one people carries the traces (0..1) */
  share(q){let v=0;for(const[k,n]of q){const K=LEG_KINDS[k];v+=Math.min(K.m||K.w*3,K.w*n)}return cl(v)},
  /* the whole legacy of one people */
  of(i){const g=this.scan().get(+i),o={v:0,T:[],k:{}};if(!g)return o;let all=0;for(const t of Folk.tribes.values())all+=t.members.size;for(const[id,q]of g){const t=this.T(id);if(!t)continue;const s=this.share(q);o.T.push({t,s,q});o.v+=s*t.members.size/Math.max(1,all);for(const[k,n]of q)o.k[k]=(o.k[k]||0)+(k==='folk'?n*t.members.size:n)}o.v=Math.round(o.v*1000)/10;o.T.sort((a,b)=>b.s-a.s);return o},
  between(a,i){const g=this.scan().get(+i),q=g&&g.get(a.id);return q?this.share(q):0},
  list(){return Object.values(this.B).sort((a,b)=>this.val(b)-this.val(a)||b.top-a.top)},val(b){const q=b.S[b.S.length-1];return q?q[1]:0},
  /* ---------- days of remembrance ---------- */
  days(t){return Array.isArray(t.cmm)?t.cmm:t.cmm=[]},
  day(t,k,e,name,o){o=o||{};if(this.off||!t||!t.faith||!e||t.members.size<8)return null;const L=this.days(t),C=t.faith.cust;if(L.some(d=>d.e===e.id)||C.fests.some(f=>f.name===name))return null;if(L.length>=3||C.fests.length>=9){const w=L.filter(d=>d.s<.45).sort((a,b)=>a.s-b.s)[0];if(!w)return null;this.drop(t,w)}
    const K=CMM_KINDS[k],g=Faith.chief(t),id='hd'+e.id,d={e:e.id,k,id,name,s:.55,at:W.time,n:0,foe:o.foe||0,ly:Folk.year(e.at)};C.fests.push({id,name,season:Math.floor((((e.at/YEAR)%1+.125)%1)*4),every:'year',time:K.time,mode:K.mode,god:g?g.name:'',dom:null,cm:e.id,why:e.text});L.push(d);this.stats.days++;
    if(o.say!==0)Historian.file('memorial',{key:'day:'+t.id+':'+e.id,P:[[t.id,'s']],t,k:'faith',imp:2,text:'The '+t.name+' keep '+name+' every '+SEASON_NAMES[C.fests[C.fests.length-1].season].toLowerCase()+' now.',Y:[['remember',.9,1,e.id]]});return d},
  drop(t,d,why){t.cmm=this.days(t).filter(x=>x!==d);const C=t.faith&&t.faith.cust;if(C)C.fests=C.fests.filter(f=>f.id!==d.id);this.stats.given++;if(why)Folk.event(t,'The '+t.name+' no longer keep '+d.name+': '+why+'.','faith')},
  place(e,t){return e.pl||t.camp.name},
  /* what of the last year is worth a day of its own */
  look(t){if(t.members.size<14||!t.faith||W.time-(t.cmT||-1e9)<YEAR*2)return;const e=Historian.files(t,['freed','war','famine','epidemic','disaster','passing','united'],1.2,e=>!this.days(t).some(d=>d.e===e.id))
      .map(e=>{const h=e.h,r=(h.P.find(p=>p[0]===t.id)||[])[1],n=h.now||{},dead=(n.dead||0)+(n.starved||0)*.5;if(h.ty==='freed'&&r!=='l'&&t.overlord===0&&!t.under)return[.95,'freedom',e,(h.P.find(p=>p[1]==='l')||[])[0]];if(h.ty==='united')return[.7,'victory',e,0];if(h.ty==='war'&&h.end&&h.win===t.id)return[.35+Math.min(.5,(h.w||20)/90),'victory',e,h.lose];if(/^(famine|epidemic|disaster)$/.test(h.ty)&&dead>=Math.max(3,t.members.size*.08))return[Math.min(.9,.4+dead/t.members.size*2),'dead',e,0];if(h.ty==='passing')return[Math.min(.8,(h.w||20)/45),'great',e,0];return null}).filter(Boolean).sort((a,b)=>b[0]-a[0])[0];
    if(!e||Math.random()>e[0]*.8)return;const[,k,ev,foe]=e,o=foe&&Historian.any(foe),f=ev.p&&ev.p.length&&typeof Figures!=='undefined'?Figures.L.get(ev.p[ev.p.length-1]):null,yr=Folk.year(ev.at);const nm=k==='freedom'?'the Day of Freedom':k==='victory'?(ev.h.ty==='united'?'the Day of the Whole Realm':o?'the Day of the '+o.name.split(' ')[0]+' War':'the Day of Victory'):k==='dead'?{famine:'the Night of the Empty Bowls',epidemic:'the Night of the Sick',disaster:'the Night of the Lost'}[ev.h.ty]:f?f.name+'\'s Day':'';if(!nm)return;if(this.day(t,k,ev,nm,{foe:o?o.id:0}))t.cmT=W.time},
  /* a year with its days */
  keep(t){const F=t.faith;if(!F)return;const y=Folk.year();for(const d of this.days(t).slice()){const f=F.cust.fests.find(f=>f.id===d.id);if(!f){t.cmm=this.days(t).filter(x=>x!==d);continue}const held=(F.lastFest[d.id]||0)>=y-1&&F.lastFest[d.id]!==d.lh;const age=y-d.ly;
      if(held){d.lh=F.lastFest[d.id];d.n++;this.stats.kept++;d.s=cl(d.s+.09*(1-d.s));this.felt(t,d)}else d.s-=.1;d.s-=.012+Math.min(.03,age*.0004)+(t.under?.03:0);
      const o=d.foe&&this.T(d.foe);if(d.k==='victory'&&d.foe&&!o)d.s-=.01;if(o&&t.overlord===o.id&&d.k!=='dead'){/* the old foe is lord here now */d.s-=.12;Diplomacy.remember(t,o,'would not let us keep '+d.name,-5)}d.s=Math.round(d.s*1000)/1000;
      if(d.s<.12)this.drop(t,d,t.under||t.overlord?'their lord does not want it':age>40?'no one lives who knew why':'fewer came every year')}},
  /* what a day does to those who keep it */
  felt(t,d){const M=Folk.member(t),o=d.foe&&this.T(d.foe);for(const p of M){if(p.age<6||!p.mood)continue;if(d.k==='dead')Psyche.feel(p,'grief',-.12*d.s);else Psyche.feel(p,'joy',.08*d.s)}
    if(o&&!(t.allies||{})[o.id]&&(d.k==='victory'||d.k==='freedom')){const r=Statecraft.rel(t,o);if(r<25){Diplomacy.remember(t,o,d.k==='freedom'?'once ruled over us':'once was our enemy in a great war',-3*d.s);Diplomacy.remember(o,t,'celebrate every year that we lost',-3*d.s)}}
    if(t.overlord&&d.k==='freedom'){const l=this.T(t.overlord);if(l)Diplomacy.remember(l,t,'keep a day of freedom under our eyes',-4*d.s)}},
  /* ---------- the ways from before a lord ---------- */
  back(t){const V=t.ways;if(!V||!V.was||t.overlord||t.under)return;for(const k in V.was){const o=V.was[k],b=V.born&&V.born[k];if(!b||b.from!==o.from||W.time-o.at>YEAR*90){delete V.was[k];continue}/* only what a lord of theirs brought */if(!Courses.R.some(R=>R.id===o.from||R.lord===o.from&&R.M.some(m=>m[0]===t.id&&m[2]))&&!o.l)continue;if(o.v==='bread')continue;if(Math.random()>.08+Ethnos.v(t,'traditional')*.3)continue;
      const lord=Historian.any(o.from),old=V[k];V[k]=o.v;delete V.was[k];delete V.born[k];this.stats.revived++;Historian.file('revival',{key:'rev:'+t.id+':'+k+':'+Math.floor(W.time),P:[[t.id,'s']],t,k:'culture',imp:2,text:'The '+t.name+' went back to '+WAYS[k][o.v]+', as before the time of the '+(lord?lord.name:'strangers')+', and gave up '+(WAYS[k][old]||old)+'.',Y:[['oldways',.7,1,0],['ev',.6,1,(Historian.last(t,['freed'],40)||{}).id||0]]});return}},
  /* ---------- the books of faiths and cultures ---------- */
  follow(){const n={},p={};for(const t of Folk.tribes.values()){const r=t.faith&&t.faith.rid||0;if(r)p[r]=(p[r]||0)+1;for(const id of t.members){const q=Folk.byId.get(id),x=q&&(q.cr||r);if(x)n[x]=(n[x]||0)+1}}return{n,p}},
  faiths(y){const{n,p}=this.follow();for(const R of Faith.R.values()){let b=this.F[R.id];if(!b){b=this.F[R.id]={id:R.id,name:R.name,S:[],L:[],top:0,ty:0,end:0};b.L.push([R.at,R.parent?'split':'born',R.tid,R.parent||0])}if(R.org&&!b.org){b.org=1;b.L.push([R.org,'org',R.tid,0])}const v=n[R.id]||0;this.put(b.S,[y,v,p[R.id]||0]);if(v>b.top){b.top=v;b.ty=y}if(!v&&!b.end&&W.time-R.at>YEAR){b.end=W.time;b.L.push([W.time,'end',0,0])}else if(v&&b.end)b.end=0}
    for(const t of Folk.tribes.values()){const r=t.faith&&t.faith.rid||0;if(t.rid0!=null&&r&&r!==t.rid0){const b=this.F[r],R=Faith.R.get(r),x=Exchange.L.filter(e=>e.a===t.id&&e.k==='faith'&&W.time-e.at<YEAR*1.2).pop(),l=t.overlord&&this.T(t.overlord),by=l&&l.faith&&l.faith.rid===r?l.id:x?x.b:0;if(b&&R&&R.tid!==t.id)b.L.push([W.time,'gain',t.id,by]);if(b&&b.L.length>40)b.L.splice(1,1)}t.rid0=r}},
  cultures(y){const n={},p={};for(const t of Folk.tribes.values())if(t.cul)p[t.cul]=(p[t.cul]||0)+1;for(const c of Ethnos.list){let b=this.C[c.id];if(!b)b=this.C[c.id]={id:c.id,name:c.name,at:c.since,by:c.by,parent:c.parent,place:c.place,S:[],top:0,ty:0,end:0};this.put(b.S,[y,c.people||0,p[c.id]||0]);if((c.people||0)>b.top){b.top=c.people;b.ty=y}b.end=c.gone||0}},
  /* a series that stays short: the older, the coarser */
  put(S,r){const l=S[S.length-1];if(l&&l[0]===r[0]){S[S.length-1]=r;return}S.push(r);if(S.length>90){const o=[];for(let i=0;i<S.length;i++)if(i>=S.length-30||i%2===0)o.push(S[i]);S.length=0;S.push(...o)}},
  yearly(){const y=Folk.year();for(const b of Settle.list)if(b.o0==null&&b.done&&b.tribe)b.o0=b.tribe;this.now=null;const G=this.scan();
    for(const i of G.keys()){const o=this.of(i),t=Historian.any(i);if(!t||o.v<.4&&!this.B[i])continue;let b=this.B[i];if(!b)b=this.B[i]={id:+i,name:t.name,S:[],top:0,ty:0,end:0};this.put(b.S,[y,o.v,o.T.length]);if(o.v>b.top){b.top=o.v;b.ty=y}}
    for(const i in this.B){const b=this.B[i],l=b.S[b.S.length-1];if(l&&l[0]<y&&!G.has(+i))this.put(b.S,[y,0,0])}const K=Object.keys(this.B);if(K.length>200)for(const i of K.sort((a,b)=>this.val(this.B[a])*9+this.B[a].top-this.val(this.B[b])*9-this.B[b].top).slice(0,30))delete this.B[i];
    this.faiths(y);this.cultures(y);Turns.go('legacy',[...Folk.tribes.values()],DAY,t=>{if(t.gone)return;this.keep(t);this.look(t);this.back(t)})},
  tick(){const y=Folk.year();if(this.by!==y){const f=this.by===0;this.by=y;this.yearly();if(f)this.old()}},
  /* an older world: the days it would have kept are not made up; only the books begin */
  old(){for(const t of Folk.tribes.values())this.days(t)},
  /* two who know the same third tongue */
  third(t,o){const a=t.tng,b=o.tng;let v=0,k=0;if(!a||!b)return{v,k};for(const i in a){const q=b[i];if(q>.3&&a[i]>.3){const m=Math.min(a[i],q)*.8;if(m>v){v=m;k=+i}}}return{v,k}},
  /* does the tongue of a people that is gone still have a use here? */
  use(t,i){const R=t.faith&&t.faith.rid&&Faith.R.get(t.faith.rid);if(R&&R.tid===+i&&R.org&&t.knows.writing)return'prayer';if((t.tng[i]||0)>.3){let n=0;for(const o of Folk.tribes.values())if(o!==t&&o.tng&&o.tng[i]>.3&&(t.contact||{})[o.id]!=null&&++n>=2)return'common'}return''},
  mend(){const ob=o=>o&&typeof o==='object'&&!Array.isArray(o),num=v=>typeof v==='number'&&isFinite(v),ser=S=>Array.isArray(S)?S.filter(r=>Array.isArray(r)&&r.every(num)):[];for(const k of['B','F','C']){if(!ob(this[k]))this[k]={};for(const i in this[k]){const b=this[k][i];if(!ob(b)||!b.name){delete this[k][i];continue}b.S=ser(b.S);for(const q of['top','ty','end'])if(!num(b[q]))b[q]=0;if(k==='F')b.L=Array.isArray(b.L)?b.L.filter(r=>Array.isArray(r)&&num(r[0])&&typeof r[1]==='string'):[]}}if(!ob(this.stats))this.stats={};for(const k of['days','kept','given','revived'])if(!num(this.stats[k]))this.stats[k]=0;if(!num(this.by))this.by=0;this.now=null;
    for(const t of Folk.tribes.values()){if(t.cmm!=null){t.cmm=Array.isArray(t.cmm)?t.cmm.filter(d=>ob(d)&&CMM_KINDS[d.k]&&num(d.s)&&d.id&&d.name):[];for(const d of t.cmm)for(const k of['n','ly','at','foe'])if(!num(d[k]))d[k]=0}if(t.ways&&t.ways.was!=null&&!ob(t.ways.was))delete t.ways.was}},
};
SAVE_MODS.Legacy=[()=>Legacy,'off now nT'];
DV.on('worldReset',()=>Legacy.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Legacy.acc+=sd;if(Legacy.acc<DAY)return;Legacy.acc=0;if(!Legacy.off&&Env.G)try{Legacy.tick()}catch(e){console.error('Legacy',e)}});
/* those who part keep the days of home */
DV.on('tribeFounded',t=>{if(Legacy.off||!t||!t.parent||!t.faith)return;const P=Folk.tribes.get(t.parent);if(P&&Array.isArray(P.cmm))t.cmm=P.cmm.filter(d=>t.faith.cust.fests.some(f=>f.id===d.id)).map(d=>Object.assign({},d,{s:Math.round(d.s*800)/1000}))});
{const G=Legacy;
 const A0=Ethnos.adopt;Ethnos.adopt=function(t,o,k){const v=t&&t.ways&&t.ways[k],b=t&&t.ways&&t.ways.born&&t.ways.born[k],r=A0.apply(this,arguments);if(r&&!G.off&&v){const w=t.ways.was||(t.ways.was={}),q=w[k];if(q&&q.from===o.id)return r;w[k]={v:q&&b&&q.from===b.from&&q.l?q.v:v,from:o.id,at:W.time,l:t.overlord===o.id?1:0}}return r};
 const K0=Exchange.knows;Exchange.knows=function(t,o){const v=K0.apply(this,arguments);if(G.off||t===o||v>=.8)return v;return Math.max(v,G.third(t,o).v)};
 const S0=Exchange.season;Exchange.season=function(t){const g=t.tng;let H=null;if(!G.off&&g)for(const i in g)if(!Folk.tribes.has(+i)&&G.use(t,i))(H||(H={}))[i]=g[i];const r=S0.apply(this,arguments);if(H)for(const i in H)t.tng[i]=Math.round(Math.max(t.tng[i]||0,H[i]-.0015)*1e4)/1e4;return r};
 const W0=Relate.weigh;Relate.weigh=function(a,b){const F=W0.apply(this,arguments);if(G.off||!G.now)return F;/* both carry much of the same third people */let m=0,k=0;for(const[i,g]of G.now){if(i===a.id||i===b.id)continue;const x=g.get(a.id),y=x&&g.get(b.id);if(!y)continue;const v=Math.min(G.share(x),G.share(y));if(v>m){m=v;k=i}}if(m>.3){const t=Historian.any(k);if(t)F.push(['heritage',Math.round(m*40)/10,'we both live with what the '+t.name+' left us'])}return F};
 Relate.GONE.heritage='what they had in common from old days had faded';
 const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{G.mend()}catch(e){console.warn('Legacy',e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
