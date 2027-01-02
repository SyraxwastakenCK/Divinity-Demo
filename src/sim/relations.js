/* ---- src/sim/relations.js ---- */
'use strict';
/* ===== How the peoples stand to each other (Phase 7.1) =====
   Statecraft kept one number for every two peoples, the same for both. Here each people has its own opinion of the other:
   the robbed remember what the robbers forgot, the weak fear those who hardly notice them.
     Opinion     every half day (Statecraft.relations) each people weighs what it knows of the other (Relate.weigh): a list of
                 reasons with their weight, kept and shown as it is. The opinion moves a tenth of the way towards their sum.
     State       friendly, neutral, suspicious, hostile, war, allied, vassal, former allies, former enemies: read from
                 opinion, wars, bonds and what lies behind them (Relate.read). It is slow to change; every change is written
                 down with its cause.
     Memory      Diplomacy.remember keeps what was done to a people, by whom and when; here every memory has a kind (DIPLO_DEEDS)
                 and new ones are added: fair trade, bread given or refused, plundered towns, foreign soldiers in the streets,
                 friends who came and friends who did not.
     Reputation  what a people is known for everywhere (Relate.fame): oaths broken, debts unpaid, friends left alone, promises
                 kept. It fades over some twenty years.
   What follows from it: whom a people attacks (War.motive), which envoys it believes (Diplomacy.judge), with whom it trades
   (Diplomacy.trade), whether an ally comes when called (Relate.answers), and that an alliance can end: before this file
   it lasted for ever.
   R: 'a:b' (what a thinks of b) -> {a, b, v opinion, st state, at since, F [[key, weight, words]], F0 the reasons at the last
   change, H [{at, from, to, why}], war0 end of the last war, ally0 end of the last alliance, cool since when a friend is unwelcome}
   Relate.off=1: everything as before 7.1. */
const DIPLO_STATES={
  friendly:{name:'Friendly',one:'think well of them',col:'#3f8a4a',icon:'st_friendly'},
  neutral:{name:'Neutral',one:'have nothing against them',col:'#8a7a5c',icon:'st_neutral'},
  suspicious:{name:'Suspicious',one:'do not trust them',col:'#b98a1e',icon:'st_suspicious'},
  hostile:{name:'Hostile',one:'wish them ill',col:'#b5502a',icon:'st_hostile'},
  war:{name:'War',one:'are at war with them',col:'#a02622',icon:'st_war'},
  allied:{name:'Allied',one:'stand beside them',col:'#2f6aa0',icon:'st_allied'},
  vassal:{name:'Vassal',one:'bow to them',col:'#74529c',icon:'st_vassal'},
  former_allies:{name:'Former allies',one:'were their friends once',col:'#6d8296',icon:'st_former_allies'},
  former_enemies:{name:'Former enemies',one:'have fought them and not forgotten',col:'#94705f',icon:'st_former_enemies'},
};
/* kinds of memories: how they are recognised, and what they do to the good name of the one who did it */
const DIPLO_DEEDS={
  betrayed:{t:/betrayed our alliance/,fame:-26,name:'betrayal'},
  broke:{t:/broke the treaty|broke the .*Peace|in spite of our friendship/,fame:-20,name:'broken oath'},
  hostage:{t:/killed our hostage/,fame:-14,name:'cruelty'},
  unpaid:{t:/stopped paying|did not repay/,fame:-7,name:'unpaid debt'},
  absent:{t:/did not come when we called/,fame:-7,name:'a friend who stayed away'},
  cruel:{t:/put our people to death|carried off our people/,fame:-4,name:'cruelty'},
  attack:{t:/made war on us/,fame:-2,name:'attack'},
  occupy:{t:/set soldiers in our streets|against its will/,fame:-3,name:'occupation'},
  plunder:{t:/plundered/,fame:-1,name:'plunder'},
  threat:{t:/threatened us|forced us|laid claim|laid reparations|closed their markets|embargo against us|sworn treaty/,fame:0,name:'pressure'},
  help:{t:/came to our help|fought beside us|sent their men/,fame:5,name:'help in war'},
  bread:{t:/took in our hungry/,fame:3,name:'bread given'},
  nobread:{t:/turned our hungry away/,fame:-1,name:'bread refused'},
  trade:{t:/traded fairly/,fame:0,name:'fair trade'},
  paid:{t:/paid their debt|paid what they owed/,fame:3,name:'debt paid'},
  gift:{t:/sent gifts/,fame:0,name:'gifts'},
  pact:{t:/made a .* with us|kept the pact|stood with us/,fame:0,name:'promise'},
};
const Relate={
  R:{},fame_:{},off:0,ready:0,since:-1e9,told:-1e9,stats:{changes:0,ended:0,came:0,stayed:0},
  reset(){this.R={};this.fame_={};this.ready=0;this.since=this.told=-1e9;for(const k in this.stats)this.stats[k]=0;this.T_=null},
  /* what a save brought in: anything that does not make sense is dropped and reckoned anew */
  mend(){const ob=o=>o&&typeof o==='object';if(!ob(this.R)||Array.isArray(this.R))this.R={};if(!ob(this.fame_)||Array.isArray(this.fame_))this.fame_={};for(const q of['since','told'])if(!isFinite(this[q])||this[q]==null||this[q]>W.time)this[q]=-1e9;if(!ob(this.stats))this.stats={changes:0,ended:0,came:0,stayed:0};
    for(const k in this.R){const r=this.R[k];if(!ob(r)||!/^\d+:\d+$/.test(k)||r.st&&!DIPLO_STATES[r.st]){delete this.R[k];continue}if(!isFinite(r.v)||r.v==null)r.v=0;if(!isFinite(r.at)||r.at>W.time)r.at=W.time;if(!Array.isArray(r.F))r.F=[];r.F=r.F.filter(f=>Array.isArray(f)&&isFinite(f[1]));if(!ob(r.F0))r.F0={};if(!Array.isArray(r.H))r.H=[];r.H=r.H.filter(h=>ob(h)&&DIPLO_STATES[h.to]&&isFinite(h.at));for(const q of['war0','ally0','cool'])if(!isFinite(r[q])||r[q]>W.time)r[q]=0}
    for(const k in this.fame_){if(!Array.isArray(this.fame_[k])){delete this.fame_[k];continue}this.fame_[k]=this.fame_[k].filter(e=>ob(e)&&isFinite(e.v)&&e.v!=null&&isFinite(e.at)&&typeof e.text==='string')}
    for(const t of Folk.tribes.values()){if(t.rel)for(const id in t.rel)if(!isFinite(t.rel[id])||t.rel[id]==null)t.rel[id]=0;if(t.wrongs)for(const id in t.wrongs){const L=t.wrongs[id];if(!Array.isArray(L)){delete t.wrongs[id];continue}t.wrongs[id]=L.filter(e=>ob(e)&&isFinite(e.v)&&e.v!=null&&isFinite(e.at)&&typeof e.text==='string')}}},
  key(a,b){return a.id+':'+b.id},
  get(a,b){return this.R[this.key(a,b)]||null},
  of(a,b){const k=this.key(a,b);let r=this.R[k];if(!r||typeof r!=='object'){const v=+Statecraft.rel(a,b);r=this.R[k]={a:a.id,b:b.id,v:isFinite(v)?cl(v,-100,100):0,st:'',at:W.time,F:[],F0:{},H:[],war0:0,ally0:0,cool:0}}return r},
  state(a,b){const r=this.get(a,b);return this.off||!r?'':r.st},
  /* ---------- a good name ---------- */
  fame(t){const L=this.fame_[t.id];if(!L)return 0;let s=0;for(const e of L)s+=e.v*Math.exp(-(W.time-e.at)/YEAR/20);return cl(s,-100,60)},
  known(t,text,v){if(!t||!v)return;const L=this.fame_[t.id]||(this.fame_[t.id]=[]),q=L.find(e=>e.text===text&&W.time-e.at<YEAR*2);if(q){q.v=cl(q.v+v*.4,-60,30);q.at=W.time;return}L.push({at:W.time,text,v});if(L.length>12){let w=0;const f=e=>Math.abs(e.v)*Math.exp(-(W.time-e.at)/YEAR/20);for(let i=1;i<L.length;i++)if(f(L[i])<f(L[w]))w=i;L.splice(w,1)}},
  fameWord(v){return v<=-40?'oath-breakers':v<=-15?'not to be trusted':v<-4?'spoken of with a shrug':v<=5?'little spoken of':v<=20?'known to keep their word':'honoured for keeping their word'},
  deed(text){for(const k in DIPLO_DEEDS)if(DIPLO_DEEDS[k].t.test(text))return k;return'other'},
  /* ---------- what is reckoned once for each people, not for each pair ---------- */
  sheet(t){const M=this.T_&&this.T_.at===W.time?this.T_:(this.T_={at:W.time,m:new Map()});let s=M.m.get(t.id);if(s)return s;const n=Math.max(1,t.members.size),T=Statecraft.traits(t);
    s={n,T,pow:War.power(t),rich:((t.treasury||0)+Math.min(t.store,n*4)*.25)/n,days:Econ.days(t),fame:this.fame(t),crowd:Math.max(cl((n/Math.max(20,t.land||n*4)-.16)*5),typeof Landfull!=='undefined'?cl((Landfull.full(t)-.85)*1.1):0),taken:{},subj:[],foes:[]};
    for(const p of Captives.of(t))if(p.thrall.from)s.taken[p.thrall.from]=(s.taken[p.thrall.from]||0)+1;
    for(const o of Folk.tribes.values())if(o.under&&o.under.by===t.id)s.subj.push(o);for(const w of War.of(t))s.foes.push(w.a===t.id?w.b:w.a);
    const short=[];for(const k of['wood','stone','ore','metal','gold','clay'])if((t.res[k]||0)<Trade.need(t,k)*.6)short.push(k);s.short=short;M.m.set(t.id,s);return s},
  /* ---------- the reasons, as a sees b ---------- */
  weigh(a,b){const F=[],add=(k,v,s)=>{if(isFinite(v)&&Math.abs(v)>=.6)F.push([k,Math.round(v*10)/10,s])},A=this.sheet(a),B=this.sheet(b),d=War.dist(a,b),P=Diplomacy.P[Diplomacy.key(a,b)]||{},ally=!!(a.allies&&a.allies[b.id]),v0=this.of(a,b).v;
    /* trade, and what is in it for them */
    const ties=(a.ties||{})[b.id]||0;add('trade',Math.min(26,ties*2.6)+(P.trade?7:0),'good trade');if(ties>=3&&B.rich>A.rich*1.3)add('wealth',Math.min(6,(B.rich/Math.max(.3,A.rich)-1)*2),'rich customers');else if(B.rich>Math.max(1.2,A.rich*1.8))add('wealth',-Math.min(8,(B.rich/Math.max(.4,A.rich)-1)*(A.T.includes('greedy')?3:1.6)),'envy of their wealth');
    /* faith, tongue, ways, blood */
    if(a.faith&&b.faith&&a.faith.rid&&a.faith.gods.length&&b.faith.gods.length){if(a.faith.rid===b.faith.rid)add('faith',12,'they pray to the same gods');else if(Faith.has(a,'closed')||Faith.has(a,'zeal'))add('faith',-9*(1-d/220),'they pray to other gods, and ours bear no others');else if(Faith.has(b,'closed')||Faith.has(b,'zeal'))add('faith',-3.5*(1-d/160),'their priests curse our gods')}
    if(a.lang&&b.lang&&(a.lang.family||a.lang.name)===(b.lang.family||b.lang.name))add('tongue',6,'they speak as we do');const eth=Ethnos.weigh(a,b);add('ways',eth,eth>0?'their ways are like ours':'their ways are strange');if(a.parent===b.id||b.parent===a.id)add('kin',8,a.parent===b.id?'we came from them':'they came from us');
    /* land */
    const lap=Polity.radius(a)+Polity.radius(b)-d;if(lap>0)add('border',-Math.min(13,4+lap*.55)*(A.T.includes('ambitious')?1.3:1),'their land touches ours');if(lap>-6&&A.crowd>.25)add('crowd',-A.crowd*11,'we are too many for our land, and theirs lies next to it');
    if(Diplomacy.claim(b,a))add('claim',-15,'they lay claim to what is ours');else if(Diplomacy.claim(a,b))add('claim',-9,'they hold what we claim');
    if(d<60&&A.short.length){let n=0;for(const v of Geology.list)if(v.left>v.full*.1&&A.short.includes(v.k)&&Polity.own&&Polity.own[(v.y|0)*W.N+(v.x|0)]===b.id&&Math.hypot(v.x-a.camp.x,v.y-a.camp.y)<55)n++;if(n)add('goods',-Math.min(9,3+n*1.6),'they sit on what we lack')}
    /* strength */
    const r=B.pow/Math.max(1,A.pow);if(!ally&&!P.guar&&b.overlord!==a.id&&d<70&&r>1.45)add('fear',-Math.min(15,(r-1)*5)*(B.T.includes('ambitious')||B.T.includes('cruel')?1.4:1)*(v0>20?.4:1)*(1-d/110),'they are stronger than we are');else if((ally||P.def||P.guar)&&r>1.2)add('shield',Math.min(8,r*3),'a strong friend');
    if(r<.55&&(A.T.includes('bold')||A.T.includes('cruel')||A.T.includes('ambitious')))add('scorn',-5,'they are weak');
    /* two strong peoples in one country: without a common enemy each grows wary of the other, year by year, however good the trade is */
    {const R=this.of(a,b),eq=!ally&&a.overlord!==b.id&&b.overlord!==a.id&&d<85&&r>.6&&r<1.7&&A.n>=24&&B.n>=24&&!A.foes.length;if(!eq){if(R.riv&&W.time-R.riv>YEAR&&(r<.45||r>2.2||A.foes.length||ally))R.riv=0}else if(!R.riv)R.riv=W.time;if(R.riv)add('rival',-Math.min(24,4+(W.time-R.riv)/YEAR*.45)*(A.T.includes('ambitious')?1.3:A.T.includes('wise')||A.T.includes('just')?.7:1)*(1-d/140),'there is room for one great people here, not for two')}
    /* who rules there, and who rules here */
    let c=0;for(const x of B.T)c+={just:5,generous:5,wise:4,pious:1,cruel:-9,greedy:-5,ambitious:-5,bold:-2}[x]||0;add('ruler',c,c>0?'their ruler is well spoken of':'their ruler is ill spoken of');let m=0;for(const x of A.T)m+={just:2,generous:4,wise:2,cruel:-5,greedy:-2,ambitious:-3}[x]||0;add('own',m,m>0?'our ruler is slow to think ill':'our ruler thinks ill of most');
    /* their name, what they did to us, what the wars left */
    if(B.fame)add('fame',B.fame*(B.fame<0?.28:.4),B.fame<0?'they do not keep their word':'they keep their word');const L=(a.wrongs||{})[b.id];if(L){let g=0,w=0;for(const e of L){const f=Diplomacy.felt(e);if(f>0)g+=f;else w+=f}add('kindness',Math.min(32,g),'what they have done for us');add('wrongs',Math.max(-52,w*1.05),'what they have done to us')}
    const war=Annals.weigh(a,b);add('oldwars',war*.9,war>0?'we have beaten them before':'our dead in the old wars');
    /* bonds */
    add('pacts',(P.nap&&Diplomacy.pact(a,b,'nap')?5:0)+(P.emb?9:0)+(P.def?14:0)+(P.guar?(P.guar.by===b.id?14:5):0),'the treaties between us');if(P.embargo)add('embargo',-18,'closed markets');if(ally)add('ally',28,'our alliance');
    if(a.overlord===b.id){const u=a.under;add('lord',u&&u.kind!=='vassal'?-10-(u.res||0)*26:16-(u?u.res||0:0)*44,u&&(u.res||0)>.36?'they rule over us, and it chafes':'they are our lords, and leave us be')}else if(b.overlord===a.id)add('lord',15,'they are our vassals');if(Polity.feud(a,b))add('feud',-60,'the blood feud');
    /* how they treat those they have beaten */
    let h=0,hw='';for(const o of B.subj){if(o===a)continue;const u=o.under;if(u.kind==='vassal'||u.core)continue;const near=o.faith&&a.faith&&o.faith.rid&&o.faith.rid===a.faith.rid||o.cul&&o.cul===a.cul||a.allies&&a.allies[o.id]?1.8:1;const x=(u.way==='harsh'?-6:u.way==='firm'?-2:u.res<.3?1.5:0)*near;h+=x;if(!hw||x<-5)hw=o.name}add('conquered',cl(h,-16,5),h<0?'how they rule over the '+hw:'they are mild to those they have beaten');
    const sl=B.taken[a.id]||0;if(sl)add('taken',-Math.min(20,5+sl*2.5),sl===1?'one of ours is a slave there':sl+' of ours are slaves there');
    /* the enemies of enemies, the friends of enemies */
    let cm=0,fr=0,ff=0;for(const e of A.foes){if(B.foes.includes(e))cm=1;const o=Folk.tribes.get(e);if(o&&b.id!==e&&b.allies&&b.allies[e])fr=1}for(const id in a.allies||{})if(+id!==b.id&&b.allies&&b.allies[id])ff=1;if(cm)add('common',14,'we fight the same enemy');if(fr)add('foefriend',-13,'they are friends of our enemy');else if(ff)add('friendfriend',6,'we have a friend in common');
    return F},
  /* ---------- the state, slow to change ---------- */
  read(a,b,r){if(War.at(a,b))return'war';if(a.overlord===b.id||b.overlord===a.id)return'vassal';if(a.allies&&a.allies[b.id]||Diplomacy.pact(a,b,'def'))return'allied';const v=r.v,was=r.st;
    if(v<(was==='hostile'?-29:-35)||Polity.feud(a,b))return'hostile';if(v>=(was==='friendly'?19:25))return'friendly';
    const y=YEAR*14,wr=r.war0&&W.time-r.war0<y?r.war0:0,al=r.ally0&&W.time-r.ally0<y?r.ally0:0;if(wr||al)return wr>=al?'former_enemies':'former_allies';
    const oath=(a.wrongs&&a.wrongs[b.id]||[]).some(e=>W.time-e.at<YEAR*8&&/broke|betrayed/.test(e.text)),fear=(r.F.find(f=>f[0]==='fear')||[0,0])[1];
    if(v<(was==='suspicious'?-8:-13)||oath||fear<-8&&v<3)return'suspicious';return'neutral'},
  /* what has changed most since the last time, in the direction things went */
  cause(r,up){let b=null,bs=1.5;const now={};for(const f of r.F)now[f[0]]=f;for(const k in{...now,...r.F0}){const d=((now[k]||[0,0])[1]-(r.F0[k]||0))*(up?1:-1);if(d>bs){bs=d;b=now[k]?now[k][2]:'less of: '+k}}if(b&&b.startsWith('less of: '))b=this.GONE[b.slice(9)]||null;
    if(!b){const L=r.F.filter(f=>up?f[1]>0:f[1]<0).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));b=L.length?L[0][2]:''}return b||''},
  GONE:{trade:'the traders came no more',wrongs:'old wrongs were forgotten',kindness:'old kindness was forgotten',feud:'the feud was over',ally:'the alliance was over',claim:'the claim was dropped',fear:'they feared them less',embargo:'the markets were open again',common:'the common enemy was gone',lord:'the bond of lord and vassal was gone',oldwars:'the dead of the old wars were long buried',ruler:'another ruler sat there',pacts:'the treaties had run out',border:'their borders no longer touched',crowd:'there was room again',taken:'the slaves had come home'},
  change(a,b,r,st,quiet){const from=r.st;r.st=st;const up=this.RANK[st]>this.RANK[from],why=st==='war'?this.warWhy(a,b):this.cause(r,up);r.at=W.time;r.F0={};for(const f of r.F)r.F0[f[0]]=f[1];if(!from||quiet)return;
    r.H.push({at:W.time,from,to:st,why});if(r.H.length>16)r.H.shift();this.stats.changes++;
    if((st==='hostile'||st==='friendly')&&from!=='war'&&from!=='allied'&&!(r.told>W.time-YEAR*4)&&W.time-this.told>YEAR*.2&&W.time-this.since>YEAR){r.told=this.told=W.time;   /* a word now and then, not a flood */Folk.event2(a,b,st==='hostile'?'The '+a.name+' came to hate the '+b.name+(why?': '+why.replace(/\bwe\b/g,'they').replace(/\bours?\b/g,m=>m==='our'?'their':'theirs').replace(/\bus\b/g,'them'):'')+'.':'The '+a.name+' began to call the '+b.name+' their friends.','diplomacy')}},
  RANK:{war:0,hostile:1,former_enemies:2,suspicious:2.5,former_allies:3,neutral:3.5,vassal:4,friendly:5,allied:6},
  warWhy(a,b){const w=War.at(a,b),n=w&&Annals.war(w.id);return n?n.name.replace(/^The /,'the '):'war'},
  /* ---------- every half day, in place of Statecraft.relations ---------- */
  /* with many peoples the work is done in parts, one after the other within the half day, so that no single moment is heavy */
  run(all){const first=!this.ready,T=[...Folk.tribes.values()].filter(t=>Polity.settled(t));if(first){this.ready=1;this.since=W.time;this.part_=0}
    const n=all||first?1:Math.min(24,Math.max(1,Math.ceil(T.length/(Slices.live()?T.length>10?2.5:5:14)))),k=n===1?0:(this.part_||0)%n;Statecraft.relT=n===1||k===n-1?W.time:W.time-DAY/2+DAY/2/n*.5;this.part_=k+1;this.T_=null;War.fresh();const L=[];
    try{for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(n>1&&(a.id+b.id)%n!==k||War.dist(a,b)>110||!Explore.met(a,b))continue;L.push(a,b);for(const[x,y]of[[a,b],[b,a]]){const r=this.of(x,y);let v=+Statecraft.rel(x,y);if(!isFinite(v))v=0;r.F=this.weigh(x,y);let g=0;for(const f of r.F)g+=f[1];if(g>40)g=40+(g-40)*.55;   /* goodwill has an end: ten good reasons do not make a love that nothing can shake */r.v=cl(v*.9+cl(g,-100,100)*.1,-100,100);(x.rel||(x.rel={}))[y.id]=r.v}}}finally{War.memo=null}
    for(let i=0;i<L.length;i+=2){const a=L[i],b=L[i+1],p=this.get(a,b),q=this.get(b,a);if(!first){this.bond(a,b,p,q);Statecraft.treaty(a,b,Math.min(p.v,q.v))}for(const[x,y,r]of[[a,b,p],[b,a,q]]){r.v=Statecraft.rel(x,y);const s=this.read(x,y,r);if(s!==r.st)this.change(x,y,r,s,first)}}
    if(k)return;for(const k in this.R){const[x,y]=k.split(':').map(Number);if(!Folk.tribes.has(x)||!Folk.tribes.has(y))delete this.R[k]}for(const id in this.fame_)if(!Folk.tribes.has(+id))delete this.fame_[id];
    for(const t of T)for(const o of(this.sheet(t).subj))if(o.under.kind!=='vassal'&&!o.under.mem){o.under.mem=1;if(W.time-(o.under.since||0)<YEAR)Diplomacy.remember(o,t,'set soldiers in our streets',-22)}},
  /* an alliance lives as long as both want it */
  bond(a,b,p,q){if(!(a.allies&&a.allies[b.id]))return;const x=p.v<=q.v?p:q,c=x===p?a:b,o=c===a?b:a;if(War.at(a,b)){this.part(a,b);return}if(x.v>-6){p.cool=q.cool=0;return}if(!x.cool){x.cool=W.time;return}if(W.time-x.cool<YEAR*.75)return;
    this.part(a,b);const why=this.cause(x,false).replace(/\bwe\b/g,'they').replace(/\bours?\b/g,m=>m==='our'?'their':'theirs').replace(/\bus\b/g,'them');Diplomacy.remember(o,c,'let our alliance die',-6);const s='The '+c.name+' no longer called the '+o.name+' their allies'+(why?': '+why:'')+'.';Folk.event2(c,o,s,'diplomacy');History.add(c,'The alliance of the '+c.name+' and the '+o.name+' came to an end.','politics')},
  part(a,b){if(a.allies)delete a.allies[b.id];if(b.allies)delete b.allies[a.id];Diplomacy.drop(a,b,'def');this.of(a,b).ally0=this.of(b,a).ally0=W.time;this.of(a,b).cool=this.of(b,a).cool=0;this.stats.ended++},
  /* ---------- a friend is called to war: does it come? ---------- */
  answers(o,f,e){const T=Statecraft.traits(o),v=Statecraft.rel(o,f),R=[],add=(n,s)=>R.push([n,s]);add(14+v*.5,v<5?'the friendship had grown cold':'their friendship');add(cl(Diplomacy.ledger(o,f)*.35,-16,16),'what lay between them');add(cl(-Statecraft.rel(o,e)*.2,-14,12),'they wished the '+e.name+' no harm');const busy=War.of(o).length;if(busy)add(-16,'they had a war of their own');const r=War.power(e)/Math.max(1,War.power(o)+War.power(f));if(r>1.3)add(-Math.min(18,(r-1)*12),'they feared the '+e.name);if(Econ.days(o)<1)add(-9,'they had no bread to march on');
    add((T.includes('just')?8:0)+(T.includes('bold')?6:0)+(T.includes('generous')?4:0)-(T.includes('greedy')?7:0)-(T.includes('cruel')?3:0),'their ruler saw no gain in it');const s=R.reduce((x,q)=>x+q[0],0)+(Math.random()-.5)*16;return{yes:s>0,s,why:R.sort((x,y)=>x[0]-y[0])[0][1]}},
  /* ---------- those who leave take the memories with them ---------- */
  inherit(t,nt){if(!t||!nt)return;for(const id in t.wrongs||{}){const o=Folk.tribes.get(+id);if(!o||o===nt||(nt.wrongs||{})[id])continue;(nt.wrongs||(nt.wrongs={}))[id]=t.wrongs[id].map(e=>({at:e.at,text:e.text,v:e.v*.6}))}for(const id in t.rel||{}){const o=Folk.tribes.get(+id);if(!o||o===nt)continue;const R=nt.rel||(nt.rel={});if(R[id]==null)R[id]=t.rel[id]*.6;if(o.rel&&o.rel[nt.id]==null&&o.rel[t.id]!=null)o.rel[nt.id]=o.rel[t.id]*.5}},
  /* fair dealing is remembered as one long memory, not as a hundred */
  dealt(t,o){const L=(t.wrongs||(t.wrongs={}))[o.id]||(t.wrongs[o.id]=[]),e=L.find(q=>q.text==='traded fairly with us');if(e){e.v=Math.min(11,Diplomacy.felt(e)+.9);e.at=W.time;e.n=(e.n||1)+1}else Diplomacy.remember(t,o,'traded fairly with us',2)},
  /* ---------- for the panels ---------- */
  memories(a,b){return((a.wrongs||{})[b.id]||[]).map(e=>({at:e.at,text:e.text,v:Diplomacy.felt(e),k:this.deed(e.text)})).filter(e=>Math.abs(e.v)>.25).sort((x,y)=>y.at-x.at)},
  describe(a,b){const r=this.get(a,b);if(!r||!r.st)return null;return{r,st:DIPLO_STATES[r.st],lord:r.st==='vassal'&&b.overlord===a.id,F:r.F.slice().sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])),M:this.memories(a,b),H:r.H.slice().reverse(),want:cl(r.F.reduce((s,f)=>s+f[1],0),-100,100)}},
  label(a,b){const r=this.get(a,b);if(!r||!r.st)return'';return r.st==='vassal'?(b.overlord===a.id?'their vassals':'their lords'):DIPLO_STATES[r.st].name.toLowerCase()},
  neighbours(t){const L=[];for(const o of Folk.tribes.values()){const r=o!==t&&this.get(t,o);if(r&&r.st&&!o.gone)L.push([o,r])}return L.sort((x,y)=>Math.abs(y[1].v)-Math.abs(x[1].v))}
};
SAVE_MODS.Relate=[()=>Relate,'off T_ RANK GONE'];
DV.on('worldReset',()=>Relate.reset());
/* ---------- where it meets the older files ---------- */
{const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Relate.T_=null;Relate.mend()}catch(e){console.warn(e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r};
 const R0=Statecraft.relations;Statecraft.relations=function(){return Relate.off?R0.apply(this,arguments):Relate.run()};
 /* a deed is known beyond those it was done to */
 const M0=Diplomacy.remember;Diplomacy.remember=function(t,o,text,v){const r=M0.apply(this,arguments);if(!Relate.off&&t&&o&&t!==o){const D=DIPLO_DEEDS[Relate.deed(text)];if(D&&D.fame&&!/sworn treaty/.test(text))Relate.known(o,text.replace(/\bus\b/g,'the '+t.name).replace(/\bour\b/g,'the '+t.name+"'s").replace(/\bwe\b/g,'the '+t.name),D.fame)}return r};
 /* a treaty kept to its last day, a debt paid to the end; and bonds are cut in anger when either of the two is angry */
 const D0=Diplomacy.daily;Diplomacy.daily=function(){if(Relate.off)return D0.apply(this,arguments);for(const k in this.P){const p=this.P[k];if(p.nap&&p.nap.until<=W.time){const[a,b]=k.split(':').map(i=>Folk.tribes.get(+i));if(a&&b)for(const[x,y]of[[a,b],[b,a]]){this.remember(x,y,'kept the pact of peace with us',5);Relate.known(y,'kept a pact of peace to its last day',3)}}}
   /* each ruler thinks with his own opinion; what binds two peoples lasts as long as the colder of them wants it */
   const due=this.dues.slice(),R=Statecraft.rel,T=this.think;Turns.each(this.slow,'envoys',DAY*.3,t=>{if(Polity.settled(t)&&t.members.size>=10)Diplomacy.think(t)});
   try{this.think=()=>{};Statecraft.rel=function(a,b){return Math.min(R.call(this,a,b),R.call(this,b,a))};D0.apply(this,arguments)}finally{Statecraft.rel=R;this.think=T}
   for(const d of due)if(!this.dues.includes(d)&&d.left===0&&W.time-d.at<=YEAR*10){const a=Folk.tribes.get(d.from),b=Folk.tribes.get(d.to);if(a&&b&&!War.at(a,b))this.remember(b,a,'paid what they owed',5)}};
 /* whom they would attack */
 const V0=War.motive;War.motive=function(a,b){const m=V0.apply(this,arguments);if(!m||Relate.off||m.goal==='freedom')return m;const s=Relate.state(a,b),f=Relate.fame(b);const x=({hostile:7,friendly:-15,former_enemies:m.goal==='revenge'?0:-5,former_allies:-4,suspicious:1}[s]||0)+(f<-20?Math.min(6,-f*.12):0);if(x){m.score+=x;m.state=s}return m};
 /* which envoys they believe */
 const J0=Diplomacy.judge;Diplomacy.judge=function(o,t,k,x,p){const j=J0.apply(this,arguments);if(Relate.off||k==='gift'||k==='ultimatum')return j;const f=Relate.fame(t),s=Relate.state(o,t),own=Relate.memories(o,t).some(e=>e.k==='broke'||e.k==='betrayed');let v=cl(f*(k==='trade'?.18:.32),-22,9),w=f<0?'a name for broken oaths':'a name for keeping their word';if(own&&/nap|def|guar|emb/.test(k)){v-=11;w='they had been lied to before'}if(s==='suspicious'&&/emb|def|guar/.test(k)){v-=6;if(v>-9)w='suspicion'}
   if(v){j.s+=v;if(!j.why||Math.sign(v)===Math.sign(j.s)&&Math.abs(v)>Math.abs(j.why[0]))j.why=[v,w]}return j};
 /* with whom they trade */
 const T0=Diplomacy.trade;Diplomacy.trade=function(t,o){const v=T0.apply(this,arguments);if(!v||Relate.off)return v;const s=Relate.state(t,o),q=Relate.state(o,t);return v*({friendly:1.12,allied:1.15,suspicious:.85,hostile:.55}[s]||1)*({suspicious:.92,hostile:.6}[q]||1)*(Relate.fame(o)<-25?.88:1)};
 const A0=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,go=T&&T.stage==='go',o=go&&Folk.tribes.get(T.to),r=A0.apply(this,arguments);if(o&&T.stage==='back'&&T.a2>0&&!Relate.off){Relate.dealt(t,o);Relate.dealt(o,t)}return r};
 /* the hungry at the gate */
 const G0=Migrate.arrive;Migrate.arrive=function(p,t,o){const q=p.refuge,ask=q&&!q.asked&&!q.back&&o.id!==q.from,r=G0.apply(this,arguments);if(ask&&!Relate.off){if(p.tribe===o.id)Diplomacy.remember(t,o,'took in our hungry',6);else if(q.back)Diplomacy.remember(t,o,'turned our hungry away',-4)}return r};
 /* war: who comes, who does not, and what is left behind */
 const W0=War.declare;War.declare=function(a,b,goal,m){if(Relate.off)return W0.apply(this,arguments);const was=!!(a.allies&&a.allies[b.id])||!!Diplomacy.pact(a,b,'def');if(was)Relate.part(a,b);const out=[],come=[];
   for(const[f,e]of[[b,a],[a,b]])for(const id in{...f.allies}){const o=Folk.tribes.get(+id);if(!o||o===e||o.overlord===f.id||War.at(o,e)||f===a&&b.allies&&b.allies[id])continue;const q=Relate.answers(o,f,e);if(q.yes)come.push([o,f]);else{out.push([o,f,f.allies[id],q.why]);delete f.allies[id]}}
   let w;try{w=W0.apply(this,arguments)}finally{for(const[o,f,at]of out)f.allies[o.id]=at}if(!w)return w;
   if(was){Diplomacy.remember(b,a,'betrayed our alliance',-44);Folk.event2(a,b,'They had sworn to stand together. The '+a.name+' turned on the '+b.name+' all the same, and it was spoken of in every hall.','diplomacy');History.add(a,'The '+a.name+' betrayed their allies, the '+b.name+'.','politics')}
   for(const[o,f,,why]of out){Relate.stats.stayed++;Diplomacy.remember(f,o,'did not come when we called',-13);Folk.event2(f,o,'The '+f.name+' called the '+o.name+' to arms. No one came: '+why+'.','diplomacy')}
   for(const[o,f]of come)if((f===b?w.allyB:w.allyA).includes(o.id)){Relate.stats.came++;if(!((f.wrongs||{})[o.id]||[]).some(e=>e.at===W.time&&/came to our help/.test(e.text)))Diplomacy.remember(f,o,f===b?'came to our help in war':'fought beside us',f===b?15:9)}
   for(const v of Polity.vassals(b))if(w.allyB.includes(v.id))Diplomacy.remember(b,v,'sent their men to our war',6);return w};
 const P0=War.peace;War.peace=function(w,a,b){const r=P0.apply(this,arguments);if(a&&b)Relate.of(a,b).war0=Relate.of(b,a).war0=W.time;return r};
 const F0=War.after;War.after=function(w,att,def,win){const r=F0.apply(this,arguments);if(win&&!w.mild&&!Relate.off)Diplomacy.remember(def,att,'plundered '+def.camp.name,-7);return r};
 const S0=Folk.split;Folk.split=function(t){const nt=S0.apply(this,arguments);if(nt&&nt.id&&!Relate.off)Relate.inherit(t,nt);return nt};
}

;
