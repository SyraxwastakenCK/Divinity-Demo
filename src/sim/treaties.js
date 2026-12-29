/* ---- src/sim/treaties.js ---- */
'use strict';
/* ===== Treaties and agreements (Phase 7.2) =====
   One book for everything two or more peoples have sworn to each other. Each entry (a record in Treaty.L) knows its kind, who
   swore it, where and when, how long it holds, its terms, what has been delivered, who gave notice, and how it ended.

   What was there already keeps its own place and its own rules, and is written into the book as well (Treaty.sync):
     nap trade def guar emb   Diplomacy.P       ally   t.allies       vassal   t.overlord       peace   Conquest.treaties, t.truce
   New kinds, which live in the book alone:
     access    mutual trade access    no tolls for each other's traders, better trade
     open      open borders           hunters and gatherers may cross; the hungry are let in; the border chafes less
     passage   right of passage       armies may march through; without it they may be stopped, and are resented
     share     sharing of goods       each side sends what the other lacks, four times a year, by real carriers on the road
     tribute   tribute                the weaker pays goods or coin four times a year and is left in peace for it
     settle    territorial settlement a claim is laid down: the land is bought, or the old border is marked with stones
     coal      coalition              several peoples against one: attacked together, attacking together
   An agreement is offered by an envoy who walks there (Diplomacy.send), and the ruler who is asked weighs what it brings
   (Treaty.want), besides goodwill, the envoy's words and the good name of those who ask. Before that, Treaty.bar says why an
   agreement is not possible at all. The two sides look at it again every half year (Treaty.review): it can be renewed, ended
   with half a year's notice, or broken. A broken word is remembered by the one it was given to and by all who hear of it.
   Adding a kind: a line in TREATY_KINDS, its rules in Treaty.bar, its worth in Treaty.want, its terms in Treaty.draft. */
const TREATY_KINDS={
  nap:{name:'Pact of Peace',old:1,years:8,does:'Neither attacks the other. Who does is known as an oath-breaker.'},
  def:{name:'Defensive Alliance',old:1,does:'Who is attacked calls the other, and the other is bound to come.'},
  ally:{name:'Alliance',old:1,does:'Each stands by the other in every war, in attack and in defence.'},
  peace:{name:'Peace',old:1,does:'The war is over on these terms, and no weapon is raised while the truce lasts.'},
  trade:{name:'Trade Agreement',old:1,does:'Their traders are welcome: more is traded, and over longer roads.'},
  access:{name:'Market Accord',years:10,does:'No tolls for each other\'s traders on the road, at the gate or in the strait.'},
  open:{name:'Open Borders',years:10,does:'Each may hunt and gather on the other\'s land, and the hungry are let in.'},
  passage:{name:'Right of Passage',years:4,does:'Armies may march through the other\'s land.'},
  share:{name:'Sharing of Goods',years:4,does:'Four times a year each sends what was agreed.'},
  vassal:{name:'Bond of Vassalage',old:1,does:'The vassal pays and brings soldiers. The lord must protect it.'},
  tribute:{name:'Tribute',years:6,does:'The weaker pays four times a year, and is not attacked.'},
  settle:{name:'Border Settlement',years:25,does:'The claim is laid down and may not be raised again.'},
  coal:{name:'Coalition',years:8,does:'An attack on one is an attack on all, and they march together.'},
  guar:{name:'Guarantee',old:1,does:'The stronger has sworn to stand by the weaker if it is attacked.'},
  emb:{name:'Embassy',old:1,does:'Each keeps a house in the other\'s town: news, maps and names are shared.'},
};
Object.assign(TRADE_NAME,{coin:'coin'});Object.assign(TRADE_CARRY,{coin:'gold'});
WAR_GOALS.league={name:'war of the coalition',won:'broke the power they had feared'};
Object.assign(Diplomacy.KIND,{ally:{name:'the offer of an alliance'},access:{name:'the offer of free markets'},open:{name:'the offer of open borders'},passage:{name:'a request for the right of passage'},share:{name:'the offer to share goods'},tribute:{name:'a demand for tribute'},settle:{name:'a proposal to settle the border'},coal:{name:'a call to a coalition'},vassal:{name:'an offer of fealty'}});
Object.assign(DIPLO_DEEDS,{unkept:{t:/went back on the|did not honour/,fame:-9,name:'word not kept'},trespass:{t:/marched an army through our|let our enemies through|hunted and gathered on our/,fame:0,name:'trespass'},spared:{t:/let us off|sent what was agreed/,fame:0,name:'fair dealing'}});
Relate.GONE.accords='their agreements had run out';
const Treaty={
  L:[],nid:1,ready:0,off:0,ix:null,acc:0,fr:{},stats:{made:0,kept:0,broken:0,ended:0,sent:0,missed:0,barred:0},
  EACH:YEAR/4,
  reset(){this.L=[];this.nid=1;this.ready=0;this.ix=null;this.acc=0;this.fr={};this.hint={};for(const k in this.stats)this.stats[k]=0},
  T(id){return Folk.tribes.get(id)||null},
  /* ---------- the book ---------- */
  live(){return this.L.filter(q=>!q.end)},
  index(){const m=this.ix=new Map();for(const q of this.L)if(!q.end)for(let i=0;i<q.P.length;i++)for(let j=i+1;j<q.P.length;j++){const a=Math.min(q.P[i],q.P[j]),b=Math.max(q.P[i],q.P[j]),k=a+':'+b;let l=m.get(k);if(!l)m.set(k,l=[]);l.push(q)}return m},
  pair(a,b){const m=this.ix||this.index();return m.get(a.id<b.id?a.id+':'+b.id:b.id+':'+a.id)||[]},
  has(a,b,k){if(this.off||!a||!b)return null;for(const q of this.pair(a,b))if(q.k===k)return q;return null},
  of(t){return this.L.filter(q=>!q.end&&q.P.includes(t.id))},
  get(id){return this.L.find(q=>q.id===id)},
  others(q,t){return q.P.filter(i=>i!==t.id).map(i=>this.T(i)).filter(Boolean)},
  names(L){const n=L.map(t=>'the '+t.name);return n.length>1?n.slice(0,-1).join(', ')+' and '+n[n.length-1]:n[0]||'no one'},
  title(q){return q.name||TREATY_KINDS[q.k].name},
  called(k,place){const K=TREATY_KINDS[k],base=K.name+' of '+place,n=this.L.filter(q=>q.base===base).length;return[base,(n?['','Second ','Third ','Fourth ','Fifth ','Sixth '][n]||'New ':'')+base]},
  /* write it down; what follows from it at once is done in Treaty.make */
  add(k,P,o){const K=TREATY_KINDS[k],at=o&&o.at!=null?o.at:W.time,L=P.map(i=>this.T(i)),pl=o&&o.place||L[1]&&L[1].camp.name||L[0].camp.name,nm=o&&o.name?[o.name,o.name]:this.called(k,pl);
    const q=Object.assign({id:this.nid++,k,P:P.slice(),N:L.map(t=>t?t.name:''),base:nm[0],name:nm[1],place:pl,at,until:K.years?at+K.years*YEAR:0,terms:[],rev:W.time+YEAR*(.4+Math.random()*.3)},o||{});q.at=at;this.L.push(q);this.ix=null;this.trim();return q},
  trim(){const E=this.L.filter(q=>q.end);if(E.length>160){const cut=new Set(E.sort((a,b)=>a.end.at-b.end.at).slice(0,E.length-140).map(q=>q.id));this.L=this.L.filter(q=>!cut.has(q.id))}},
  close(q,how,by,why){if(q.end)return;q.end={at:W.time,how,by:by?by.id:0,n:by?by.name:'',why:why||''};q.notice=null;this.ix=null;this.stats[how==='broken'?'broken':how==='kept'?'kept':'ended']++;if(q.give)for(const g of q.give)g.out=0},
  /* ---------- may they agree on this at all? '' or the reason why not ---------- */
  bar(k,a,b,x){const K=TREATY_KINDS[k];if(!K||!a||!b||a===b||a.gone||b.gone)return'there is no one to agree with';if(!Explore.met(a,b))return'they have never met';if(!Polity.settled(a)||!Polity.settled(b))return'both must be settled peoples';
    if(k==='peace')return War.at(a,b)?'':'there is no war between them';if(War.at(a,b))return'they are at war with each other';if(Polity.feud(a,b))return'there is blood between them';
    for(const t of[a,b])if(t.under&&t.under.kind!=='vassal'&&!t.under.core)return'the '+t.name+' do not rule themselves';
    const lord=a.overlord===b.id||b.overlord===a.id;if(lord&&/^(nap|def|ally|tribute|coal|passage|vassal|guar)$/.test(k))return'one is the lord of the other already';
    if(/^(def|ally|coal|vassal|guar)$/.test(k))for(const t of[a,b])if(t.overlord&&!(k==='guar'))return'the '+t.name+' have a lord who decides this';
    if(this.has(a,b,k)&&k!=='coal'||DIPLO_PACTS[k]&&Diplomacy.pact(a,b,k))return'they have agreed on this already';
    const near=Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y);if(!near)return'no road leads from one to the other';
    if(/^(trade|access|share)$/.test(k)&&Diplomacy.pact(a,b,'embargo'))return'their markets are closed to each other';
    if(k==='access'&&!((a.ties||{})[b.id]>=1))return'they do not trade with each other';
    if(k==='share'){if(!(x&&x.give&&x.give.length))return'neither has what the other lacks';if(WarCamp.roadLen(a,b)>95)return'the road is too long to carry goods'}
    if(k==='nap'&&a.allies&&a.allies[b.id])return'they are allies already';if(k==='def'&&a.allies&&a.allies[b.id])return'they are allies already';
    if((k==='ally'||k==='def')&&[...Folk.tribes.values()].some(e=>War.at(a,e)&&b.allies&&b.allies[e.id]||War.at(b,e)&&a.allies&&a.allies[e.id]))return'one is the friend of the other\'s enemy';
    if(k==='tribute'){if(this.has(a,b,'coal')||a.allies&&a.allies[b.id]||Diplomacy.pact(a,b,'nap')||Diplomacy.pact(a,b,'def'))return'they have sworn to leave each other in peace';if(!(x&&x.give&&x.give.length))return'there is nothing to take';if(WarCamp.roadLen(a,b)>95)return'the road is too long to carry goods'}
    if(k==='settle'&&!Diplomacy.claim(a,b)&&!Diplomacy.claim(b,a)&&Polity.radius(a)+Polity.radius(b)<War.dist(a,b)+2)return'there is nothing between them to settle';
    if(k==='passage'&&!(War.dist(a,b)<90))return'their lands are far apart';
    if(k==='vassal'&&War.power(b)<War.power(a)*1.4)return'the '+b.name+' are not strong enough to protect anyone';
    if(k==='coal'){const E=x&&this.T(x.foe);if(!E)return'there is no common enemy';if(E===a||E===b)return'no one joins a league against themselves';for(const t of[a,b]){if(t.allies&&t.allies[E.id]||t.overlord===E.id||E.overlord===t.id||Diplomacy.pact(t,E,'def'))return'the '+t.name+' are bound to the '+E.name;if(!Explore.met(t,E))return'the '+t.name+' do not know the '+E.name}const q=this.league(a,E);if(q&&q.P.includes(b.id))return'they stand together already'}
    return''},
  league(t,E){return this.L.find(q=>!q.end&&q.k==='coal'&&q.foe===E.id&&q.P.includes(t.id))},
  /* ---------- the terms t would offer o; null when there is nothing to offer ---------- */
  draft(k,t,o){
    if(k==='share'){const pick=(f,g)=>{let b=null,bs=0;for(const k in TRADE_VAL){if(k==='gold')continue;const w=Trade.short(g,k),s=Trade.spare(f,g,k);if(w<1.2||s<1.8||k==='food'&&Econ.days(f)<4)continue;const v=Math.min(w*.5,s*.3,9),sc=v*Market.val(g,k)*(k==='food'&&Econ.days(g)<3?2.2:1);if(v>=1&&sc>bs){bs=sc;b={f:f.id,t:g.id,k,v:Math.round(v*10)/10}}}return b};
      const x=pick(o,t),y=pick(t,o),give=[];if(!x&&!y)return null;if(x&&y&&x.k!==y.k){const vx=x.v*Market.val(t,x.k),vy=y.v*Market.val(o,y.k),r=vx/vy;if(r>1.5)x.v=Math.round(x.v*1.5/r*10)/10;else if(r<.66)y.v=Math.round(y.v*r*1.5*10)/10}/* neither pays much more than the other */for(const g of[x,y])if(g&&g.v>=.4)give.push(g);return give.length?{give}:null}
    if(k==='tribute'){/* t demands, o pays: what they have most of, or coin */const n=o.members.size,sum=Math.max(3,n*.12+(o.treasury||0)*.05);let b=null,bs=0;for(const k in TRADE_VAL){const s=Trade.surplus(o,k);if(s<2||k==='food'&&Econ.days(o)<4)continue;const v=Math.min(s*.3,sum/TRADE_VAL[k]),sc=v*Market.val(t,k);if(sc>bs){bs=sc;b={f:o.id,t:t.id,k,v:Math.round(v*10)/10}}}
      if((o.treasury||0)>sum*2&&(!b||bs<sum*1.3))b={f:o.id,t:t.id,k:'coin',v:Math.round(sum*10)/10};return b&&b.v>=.4?{give:[b]}:null}
    if(k==='settle'){const c=Diplomacy.claim(t,o),d=Diplomacy.claim(o,t),by=c?t:d?o:null,to=by===t?o:t;if(by&&(by.treasury||0)>8&&(by.era||1)>=2)return{how:'buy',by:by.id,pay:Math.round(Math.min((by.treasury||0)*.5,8+to.members.size*.15)),why:(c||d).why};return{how:'stones',by:by?by.id:0,why:by?(c||d).why:''}}
    if(k==='coal'){let E=null,s=0;const pt=War.power(t);for(const e of Diplomacy.near(t)){if(e===o||e===t)continue;const r=War.power(e)/Math.max(1,pt),v=Statecraft.rel(t,e);if(v>-14||r<.9)continue;const w=(r-.7)*20-v*.4+(War.at(t,e)?14:0)-Math.max(0,Statecraft.rel(o,e))*.6;if(w>s&&!(o.allies&&o.allies[e.id])){s=w;E=e}}return E?{foe:E.id}:null}
    if(k==='passage'){const w=t.wantPass;return w&&w.o===o.id&&this.T(w.foe)?{foe:w.foe}:{foe:0}}
    return{}},
  words(k,x,a,b){const n=i=>{const t=this.T(i);return t?'the '+t.name:'a people that is gone'};
    if(k==='share'||k==='tribute')return x.give.map(g=>n(g.f)+' send '+n(g.t)+' '+(Math.round(g.v*10)/10)+' '+TRADE_NAME[g.k]+' four times a year');
    if(k==='settle')return x.how==='buy'?[n(x.by)+' paid '+x.pay+' for the '+(x.why||'land by the border')]:['the border was marked with stones'+(x.why?', and the claim to the '+x.why+' laid down':'')];
    if(k==='passage')return x.foe&&this.T(x.foe)?['for the war against '+n(x.foe)+', and as long as it lasts']:['for armies of both'];
    if(k==='coal')return['against '+n(x.foe)];if(k==='vassal')return[n(a.id)+' bow to '+n(b.id)];return[]},
  /* ---------- what is it worth to t to agree on this with o? [points, reason] ---------- */
  want(t,o,k,x){const R=[],add=(n,s)=>{if(isFinite(n)&&Math.abs(n)>.5)R.push([n,s])},T=Statecraft.traits(t),is=q=>T.includes(q),v=Statecraft.rel(t,o),pt=War.power(t),po=War.power(o),r=po/Math.max(1,pt);
    if(k==='nap'){add(r>1.1?14:r<.6?-12:3,r>1.1?'fear of a stronger neighbour':r<.6?'contempt for a weak one':'a wish for quiet borders');if(War.of(t).length)add(12,'a war on another border')}
    else if(k==='def'||k==='ally'){let c=0;for(const e of Folk.tribes.values())if(e!==t&&e!==o){if(War.at(t,e)&&War.at(o,e)){c=22;break}if(Explore.met(t,e)&&Statecraft.rel(t,e)<-22&&War.power(e)>pt*.8&&War.dist(t,e)<75)c=Math.max(c,Statecraft.rel(o,e)<0?18:9)}add(c,'a common danger');add(-12,'fear of other people\'s wars');add(cl(r*7,0,13),'the strength of such a friend');
      if(k==='ally'){add(Diplomacy.pact(t,o,'def')?9:0,'they have stood together before');add(-Math.max(0,Object.keys(t.allies||{}).length-1)*6,'they have friends enough');add(is('bold')||is('ambitious')?6:0,'a ruler with plans')}}
    else if(k==='access'){add(Math.min(16,((t.ties||{})[o.id]||0)*1.4),'good trade so far');let n=0;for(const q in TRADE_VAL)if(n<4&&Trade.short(t,q)>1&&Trade.surplus(o,q)>1)n++;add(n*3,'goods they need');add(is('greedy')?6:0,'a love of profit');add(-Math.min(12,3+(t.tolls||0)*.04),'the tolls they would lose');add(-3,'their own traders\' jealousy')}
    else if(k==='open'){const c=q=>Relate.sheet(q).crowd;add(c(t)>.25?c(t)*12:0,'they are crowded, and the other land is wide');add(c(o)>.25?-c(o)*13:0,'fear that strangers would eat their game');add(t.lang&&o.lang&&t.lang.name===o.lang.name?7:0,'they speak one tongue');add(t.faith&&o.faith&&t.faith.rid&&t.faith.rid===o.faith.rid?5:0,'they pray to the same gods');add(is('generous')?6:is('cruel')?-6:0,is('generous')?'an open-handed ruler':'a hard ruler');if(typeof Faith!=='undefined'&&Faith.has(t,'closed'))add(-9,'their gods want no strangers');if(o.plagueAt>W.time-YEAR)add(-12,'the sickness over there');add(-5,'distrust of strangers')}
    else if(k==='passage'){const E=x&&this.T(x.foe);if(E){const e=Statecraft.rel(t,E);add(-e*.45,e<0?'their own quarrel with the '+E.name:'their friendship with the '+E.name);if(t.allies&&t.allies[E.id]||E.overlord===t.id||t.overlord===E.id||Diplomacy.pact(t,E,'def'))add(-45,'they are sworn to the '+E.name)}add(-8,'no one likes foreign soldiers on the road');add(r>1.3?Math.min(12,(r-1)*10):0,'fear of saying no')}
    else if(k==='share'){let g=0,l=0,need='';for(const q of x.give){const sh=Trade.short(t,q.k),w=q.v*(q.k==='coin'?1:Market.val(t,q.k));if(q.t===t.id){g+=w*(sh>q.v?1.7:sh>0?1.2:.5);if(sh>q.v)need=TRADE_NAME[q.k]}else l+=w*(Trade.surplus(t,q.k)>q.v*2?.55:1.4)}const s=Math.sqrt(t.members.size)*.55;add(cl(g/s*4,0,26),need?'the '+need+' they lack':'what they would get');add(-cl(l/s*4,0,30),'what it would cost them');if(!g){add(v*.35,'they would help a friend');add(is('generous')?11:is('just')?5:is('greedy')?-12:0,is('greedy')?'a ruler who gives nothing away':'an open-handed ruler');const u=x.give.find(q=>q.f===t.id&&q.t===o.id);if(u&&/food|grain/.test(u.k)&&Econ.days(o)<2)add(9,'the hunger over there')}}
    else if(k==='tribute'){let c=0;for(const q of x.give)c+=q.v*(TRADE_VAL[q.k]||1);const pay=x.give.some(q=>q.f===t.id);if(pay){/* with those who would stand by them */let own=pt;for(const f of Folk.tribes.values())if(f!==o&&f!==t&&(t.allies&&t.allies[f.id]||Diplomacy.pact(t,f,'def')))own+=War.power(f)*.5;const r=po/Math.max(1,own);add(cl((r-1.35)*30,-60,34),r>1.35?'the strength of those who demand it':'trust in their own strength');add(-8,'pride');add(is('bold')?-16:0,'a bold ruler\'s pride');add(War.of(t).length?11:0,'a war they already fight');add(-Math.min(18,(Object.keys(t.allies||{}).length+Diplomacy.pacts(t).filter(p=>p.k==='def'||p.k==='guar').length)*7),'the hope that friends will come');add(-cl(c/Math.sqrt(t.members.size)*2.2,0,14),'the price')}else{add(cl(c*1.2,3,18),'the goods that come in');add(is('greedy')||is('ambitious')?5:is('just')?-9:0,is('just')?'a just ruler\'s shame':'a ruler who likes to take')}}
    else if(k==='settle'){const c=Diplomacy.claim(t,o),d=Diplomacy.claim(o,t),by=x&&x.by===t.id;add(6,'a wish for quiet borders');if(x&&x.how==='buy')add(by?6-(x.pay||0)*.35:cl((x.pay||0)*.8,2,16),by?'land that is theirs for good':'the price that is paid');if(!by&&x&&x.how==='buy')add(-9,'the loss of land');if(c&&!(x&&x.how==='buy'))add(-10,'what they would give up');if(d)add(r>1.2?Math.min(14,(r-1)*14):4,r>1.2?'fear of a stronger neighbour':'the end of an old claim');add(is('wise')||is('just')?6:is('ambitious')?-9:0,is('ambitious')?'a ruler who wants more':'a ruler who weighs things')}
    else if(k==='coal'){const E=this.T(x.foe);if(!E)return R;const e=Statecraft.rel(t,E),re=War.power(E)/Math.max(1,pt);add(cl((re-.75)*15,-14,20),re>.75?'fear of the '+E.name:'the '+E.name+' do not frighten them');add(-e*.45,e<0?'their own quarrel with the '+E.name:'their friendship with the '+E.name);const w=War.dist(t,E);add(w>60?-(w-60)*.4:4,w>60?'it is far away':'they live next to them');if(War.of(t).some(w=>w.a!==E.id&&w.b!==E.id))add(-13,'a war they already fight');add(is('bold')?6:is('wise')?-2:0,'a bold ruler');add(cl((po/Math.max(1,War.power(E))-.4)*10,-5,9),'the strength of those who call')}
    else if(k==='vassal'){if(x&&x.lord===t.id){add(9,'more people under their hand');add(is('ambitious')?7:0,'a ruler who wants more');for(const e of Folk.tribes.values())if(e!==t&&War.at(o,e)){add(-14,'the war they would inherit');break}}else{let c=0;for(const e of Folk.tribes.values())if(e!==t&&e!==o&&Statecraft.rel(t,e)<-22&&War.power(e)>pt*1.1&&War.dist(t,e)<65)c=Math.max(c,16);add(c,'danger on the border');add((r-2)*5,'the shelter of a strong lord');add(is('bold')||is('ambitious')?-20:-10,'pride')}}
    return R},
  /* the whole judgement of o about an offer by t (added to what goodwill, words and memory say: Diplomacy.judge) */
  need:{ally:26,access:9,open:10,passage:5,share:5,tribute:0,settle:4,coal:9,vassal:5},
  sum(R){return R.reduce((s,q)=>s+q[0],0)},
  /* ---------- it is agreed ---------- */
  make(k,t,o,x,p){x=x||{};const s0=this.words(k,x,t,o);let q=null;this.stats.made++;
    if(k==='coal'){const E=this.T(x.foe);q=this.league(t,E)||this.league(o,E);if(q){const n=q.P.includes(t.id)?o:t;if(!q.P.includes(n.id)){q.P.push(n.id);q.N.push(n.name)}q.until=W.time+TREATY_KINDS.coal.years*YEAR;this.ix=null;Folk.event2(n,this.others(q,n)[0],'The '+n.name+' joined the '+q.name+' against the '+E.name+'.','diplomacy')}
      else{q=this.add(k,[t.id,o.id],{foe:E.id,foeN:E.name,terms:s0});const s='The '+t.name+' and the '+o.name+' swore to stand together against the '+E.name+': the '+q.name+'.';Folk.event2(t,o,s,'diplomacy');Folk.event(E,'Word came that the '+t.name+' and the '+o.name+' had joined hands against the '+E.name+'.','diplomacy');History.add(t,s,'politics')}Diplomacy.remember(E,t,'formed a league against us',-9);Diplomacy.remember(E,o,'formed a league against us',-9);return q}
    if(k==='ally'){(t.allies||(t.allies={}))[o.id]=W.time;(o.allies||(o.allies={}))[t.id]=W.time;q=this.add(k,[t.id,o.id]);const s='The '+t.name+' and the '+o.name+' swore an alliance at '+o.camp.name+': in every war, side by side.';Folk.event2(t,o,s,'diplomacy');History.add(t,s,'politics');return q}
    if(k==='vassal'){t.overlord=o.id;t.vassalAt=W.time;q=this.add(k,[o.id,t.id],{terms:s0,lord:o.id});const s='The '+t.name+' sent to '+o.camp.name+' and offered fealty for protection. The '+o.name+' became their lords.';Folk.event2(o,t,s,'politics');History.add(t,s,'politics');Polity.mapT=-1e9;return q}
    q=this.add(k,[t.id,o.id],{terms:s0});
    if(x.give)q.give=x.give.map(g=>({f:g.f,t:g.t,k:g.k,v:g.v,next:W.time+DAY*(1+Math.random()*2),n:0,sum:0,miss:0,out:0}));
    if(k==='passage'&&x.foe){q.foe=x.foe;q.foeN=(this.T(x.foe)||{}).name||''}
    if(k==='settle'){const by=x.by&&this.T(x.by),to=by&&(by===t?o:t);if(x.how==='buy'&&by){const pay=Math.min(by.treasury||0,x.pay||0);by.treasury=(by.treasury||0)-pay;to.treasury=(to.treasury||0)+pay;q.paid=pay;
        const vein=Geology.list.find(v=>v.found[by.id]&&v.left>0&&Polity.own&&Polity.own[(v.y|0)*W.N+(v.x|0)]===to.id&&Math.hypot(v.x-by.camp.x,v.y-by.camp.y)<40);if(vein&&!/fields/.test(x.why||'')){vein.given=by.id;q.vein=1}
        else if(Polity.own){const L=Conquest.border(by,to,3);for(const c of L)Conquest.ced[c]=[by.id,W.time,to.id];q.land=L.length;Conquest.stats.districts+=L.length}Polity.mapT=-1e9}
      Diplomacy.claims=Diplomacy.claims.filter(c=>!(c.a===t.id&&c.b===o.id||c.a===o.id&&c.b===t.id))}
    if(k==='access'){Statecraft.mem(t,'merchants',5);Statecraft.mem(o,'merchants',5)}
    const say={access:'agreed on free markets: no tolls between them any more',open:'opened their borders to each other',passage:x.foe&&this.T(x.foe)?null:'gave each other\'s armies the right of passage',share:null,tribute:null,settle:x.how==='buy'?null:'marked their border with stones and laid the old quarrel down'}[k];
    let s;if(say)s='The '+t.name+' and the '+o.name+' '+say+'.';else if(k==='passage')s='The '+o.name+' gave the army of the '+t.name+' the right to march through their land, against the '+this.T(x.foe).name+'.';else if(k==='share')s='The '+t.name+' and the '+o.name+' agreed to share: '+s0.join('; ')+'.';else if(k==='tribute')s='The '+o.name+' bowed to the demand of the '+t.name+' and pay to be left in peace: '+q.give.map(g=>(Math.round(g.v*10)/10)+' '+TRADE_NAME[g.k]).join(', ')+' four times a year.';else{const by=this.T(x.by),to=by===t?o:t;s='The '+by.name+' bought the '+(x.why||'land by the border')+' from the '+to.name+' for '+Math.round(q.paid)+', and the quarrel was over.'}
    Folk.event2(t,o,s,'diplomacy');if(/tribute|settle/.test(k))History.add(t,s,'politics');return q},
  /* ---------- the word is broken ---------- */
  breach(q,by,why,soft){if(!q||q.end)return;const O=this.others(q,by),K=q.k,nm='the '+this.title(q);(q.br||(q.br=[])).push({at:W.time,by:by.id,why});
    /* one who fails a league leaves it; the others stay together */
    if(K==='coal'&&q.P.length>2){q.P=q.P.filter(i=>i!==by.id);q.N=q.P.map(i=>(this.T(i)||{}).name||'');this.ix=null;this.stats.broken++}else this.close(q,'broken',by,why);
    const v=soft?-8:{coal:-20,share:-12,tribute:-12,settle:-16,passage:-9,open:-9,access:-9,vassal:-16}[K]||-14;for(const o of O)if(o!==by)Diplomacy.remember(o,by,'went back on the '+this.title(q),v);
    /* the friends of the one who was lied to hear of it first; those who hold a treaty with the liar look at it again */
    for(const o of Folk.tribes.values()){if(o===by||O.includes(o)||!Explore.met(o,by))continue;let n=0;for(const u of O)if(u.allies&&u.allies[o.id]||Statecraft.rel(o,u)>30)n=1;if(n)Migrate.rel(o,by,-4);for(const r of this.pair(o,by))if(!r.end)r.rev=Math.min(r.rev||1e18,W.time+DAY*(1+Math.random()*3))}
    if(O.length){const s='The '+by.name+' went back on '+nm+(why?': '+why:'')+'.';Folk.event2(by,O[0],s,'diplomacy');if(/coal|settle|vassal|tribute/.test(K))History.add(by,s,'politics')}},
  /* ---------- what binds the peoples elsewhere, written into this book ---------- */
  hint:{},
  tell(a,b,k,how,by,why){this.hint[Diplomacy.key(a,b)+k]={how,by:by||null,why:why||'',at:W.time}},
  sync(){const quiet=!this.ready;this.ready=1;const seen=new Set(),put=(k,a,b,at,o)=>{const id=k+Diplomacy.key(a,b);if(seen.has(id))return null;seen.add(id);let q=this.pair(a,b).find(q=>q.k===k);if(!q)q=this.add(k,o&&o.P||[a.id,b.id],Object.assign({at:isFinite(at)?Math.min(at,W.time):W.time,until:0,quiet:quiet?1:0},o||{}));return q};
    for(const k in Diplomacy.P){const[x,y]=k.split(':').map(Number),a=this.T(x),b=this.T(y),p=Diplomacy.P[k];if(!a||!b||!p)continue;for(const n in DIPLO_PACTS){const z=p[n];if(!z||z.until&&z.until<=W.time)continue;const by=z.by===b.id?[b.id,a.id]:[a.id,b.id],q=put(n,a,b,z.at,{P:by});if(q)q.until=z.until||0}}
    for(const t of Folk.tribes.values()){for(const i in t.allies||{}){const o=this.T(+i);if(o&&o.id>t.id)put('ally',t,o,t.allies[i])}
      if(t.overlord){const o=this.T(t.overlord);if(o&&!(t.under&&t.under.kind==='occ')){const q=put('vassal',t,o,t.vassalAt,{P:[o.id,t.id],lord:o.id});if(q&&q.lord!==o.id){this.close(q,'ended',null,'the lord became the vassal');seen.delete('vassal'+Diplomacy.key(t,o));put('vassal',t,o,t.vassalAt,{P:[o.id,t.id],lord:o.id})}if(q)q.prov=t.under&&t.under.kind==='prov'?1:0}}}
    for(const c of Conquest.treaties){if(c.broken||c.done)continue;const a=this.T(c.a),b=this.T(c.b);if(!a||!b||Conquest.between(a,b)!==c)continue;const id='peace'+Diplomacy.key(a,b);let q=this.pair(a,b).find(q=>q.k==='peace');if(q&&q.cid!==c.id){this.close(q,'ended',null,'another war, another peace');q=null}if(!q)q=this.add('peace',[a.id,b.id],{name:c.name,at:c.at,until:c.until,cid:c.id,quiet:quiet?1:0});q.until=c.until;q.terms=c.terms.map(x=>x.text);seen.add(id)}
    for(const t of Folk.tribes.values())for(const i in t.truce||{}){const o=this.T(+i);if(!o||o.id<t.id||!(t.truce[i]>W.time)||War.at(t,o)||seen.has('peace'+Diplomacy.key(t,o)))continue;const q=put('peace',t,o,t.truce[i]-YEAR*2);if(q&&!q.terms.length){q.until=t.truce[i];q.terms=['a truce of two years']}}
    /* what is no longer there has ended */
    for(const q of this.L){if(q.end)continue;const P=q.P.map(i=>this.T(i)),n=P.findIndex(t=>!t||t.gone);if(n>=0&&(q.k!=='coal'||q.P.length<3)){this.close(q,'gone',null,'the '+(q.N[n]||'others')+' are no more');continue}if(n>=0){q.N=q.N.filter((x,i)=>P[i]);q.P=q.P.filter((x,i)=>P[i]);this.ix=null;continue}
      if(!TREATY_KINDS[q.k].old||seen.has(q.k+Diplomacy.key(P[0],P[1])))continue;const h=this.hint[Diplomacy.key(P[0],P[1])+q.k];if(h&&W.time-h.at<DAY*3)this.close(q,h.how,h.by,h.why);else if(q.until&&q.until<=W.time+DAY)this.close(q,'kept',null,'it was kept to the last day');else if(q.k==='peace')this.close(q,War.at(P[0],P[1])?'broken':'kept',null,War.at(P[0],P[1])?'they went to war again':'the years were over');else if(q.k==='vassal')this.close(q,'ended',null,P[1].overlord?'another lord took them':'they are free');else this.close(q,'ended',null,'the friendship had gone cold')}
    this.hint={}},
  /* ---------- every day ---------- */
  daily(){this.sync();const now=W.time;
    for(const q of this.L.slice()){if(q.end)continue;const K=TREATY_KINDS[q.k];if(q.give)this.deliver(q);if(q.end)continue;
      if(K.old){continue}const P=q.P.map(i=>this.T(i));
      if(q.k==='coal'){if(this.band(q,P))continue}
      else{const[a,b]=P;/* still possible? */if(War.at(a,b)){this.close(q,'broken',null,'they went to war');continue}
        const ly=a.overlord===b.id||b.overlord===a.id;if(ly&&/^(tribute|passage)$/.test(q.k)){this.close(q,'ended',null,'one became the lord of the other');continue}
        for(const t of P)if(t.under&&t.under.kind==='occ'&&!q.end)this.close(q,'gone',null,'strangers rule the '+t.name);if(q.end)continue;
        if(q.k!=='settle'&&Polity.feud(a,b)){this.close(q,'broken',null,'blood was shed between them');continue}
        if(q.k==='passage'&&q.foe){const E=this.T(q.foe);if(!E||!P.some(t=>War.at(t,E))){if(!q.idle)q.idle=now;else if(now-q.idle>YEAR*.4){this.close(q,'kept',null,'the war was over');continue}}else q.idle=0}
        if(/^(access|share)$/.test(q.k)&&Diplomacy.pact(a,b,'embargo')){const e=Diplomacy.pact(a,b,'embargo');this.breach(q,this.T(e.by)||a,'they closed their markets');continue}}
      if(q.notice&&now>=q.notice.until){const by=this.T(q.notice.by);this.close(q,'cancelled',by,q.notice.why);if(by)for(const o of this.others(q,by)){Diplomacy.remember(o,by,'ended our '+K.name.toLowerCase(),-3);Folk.event2(by,o,'The '+this.title(q)+' ended, as the '+by.name+' had said it would.','diplomacy')}continue}
      if(q.until&&now>=q.until){this.expire(q,P);continue}
      if(now>=q.rev){q.rev=now+YEAR*(.45+Math.random()*.15);this.review(q,P)}}
    this.rub()},
  /* how glad t is of what they have */
  mood(q,t){const o=this.others(q,t)[0];if(!o)return{s:0,R:[]};const x={give:q.give,foe:q.foe,by:q.by,lord:q.lord,how:'kept'};if(q.k==='settle'){const v=Statecraft.rel(t,o);return{s:16+v*.2-(Statecraft.traits(t).includes('ambitious')?6:0),R:[[v*.2,'how they stand to each other']]}}
    const R=this.want(t,o,q.k,x),v=Statecraft.rel(t,o);R.push([v*.4,v<0?'the bad blood between them':'the goodwill between them']);R.push([7,'what is agreed is agreed']);if(q.k==='share')for(const g of q.give)if(g.t===t.id&&g.miss)R.push([-6*g.miss,'the goods that did not come']);return{s:this.sum(R),R}},
  review(q,P){for(const t of P){if(!t||q.end)continue;const T=Statecraft.traits(t),m=this.mood(q,t);q.m=q.m||{};q.m[t.id]=Math.round(m.s);
      if(q.notice){if(q.notice.by===t.id&&m.s>8){q.notice=null;const o=this.others(q,t)[0];if(o)Folk.event2(t,o,'The '+t.name+' thought better of it: the '+this.title(q)+' holds.','diplomacy')}continue}
      if(m.s>=-2)continue;const why=(m.R.filter(r=>r[0]<0).sort((a,b)=>a[0]-b[0])[0]||[0,'it brought them nothing'])[1],hard=T.includes('cruel')||T.includes('greedy')||T.includes('ambitious');
      /* some do not wait until the half year is over */
      if(m.s<-12&&Math.random()<(hard?.45:T.includes('just')||T.includes('wise')?.02:.14)){this.breach(q,t,q.k==='tribute'&&q.give[0].f===t.id?'they would pay no more':why);if(q.k==='tribute'){const o=this.T(q.give[0].t);if(o&&q.give[0].f===t.id&&!Diplomacy.claim(o,t))Diplomacy.press(o,t,'tribute they had sworn')}return}
      if(m.s<-5||Math.random()<.35){q.notice={by:t.id,at:W.time,until:W.time+YEAR*.5,why};const o=this.others(q,t)[0];if(o&&q.k!=='coal')Folk.event2(t,o,'The '+t.name+' gave notice: in half a year the '+this.title(q)+' ends. '+why.charAt(0).toUpperCase()+why.slice(1)+'.','diplomacy')}}},
  expire(q,P){if(q.k!=='settle'&&!q.notice&&P.every(t=>t&&this.mood(q,t).s>4)&&!(q.k==='passage'&&q.foe)){q.n=(q.n||0)+1;q.until=W.time+TREATY_KINDS[q.k].years*YEAR;const s='The '+this.title(q)+' was sworn anew.';Folk.event2(P[0],P[1],s,'diplomacy');for(const[x,y]of[[P[0],P[1]],[P[1],P[0]]])Diplomacy.remember(x,y,'made our '+TREATY_KINDS[q.k].name.toLowerCase()+' last with us',3);return}
    this.close(q,'kept',null,'it was kept to the last day');for(const x of P)for(const y of P)if(x!==y){Diplomacy.remember(x,y,'kept the pact with us',3)}for(const t of P)Relate.known(t,'kept what they had agreed to the last day',2);Folk.event2(P[0],P[1],'The '+this.title(q)+' ran out. It had been kept to the last day.','diplomacy')},
  /* a league: who is left, is the enemy still to be feared, do they march? true when it is over */
  band(q,P){const E=this.T(q.foe);if(!E||P.length<2){this.close(q,E?'gone':'kept',null,E?'no one was left in it':'the enemy is no more');return true}
    const top=P.slice().sort((a,b)=>War.power(b)-War.power(a))[0],pe=War.power(E),all=P.reduce((s,t)=>s+War.power(t),0),old=W.time-q.at>YEAR;
    if(E.under&&E.under.kind!=='vassal'||old&&!P.some(t=>War.at(t,E))&&pe<War.power(top)*.55){this.close(q,'kept',null,'the '+E.name+' are no longer to be feared');for(const t of P)for(const o of P)if(t!==o)Diplomacy.remember(t,o,'stood with us in the league',8);Folk.event2(P[0],P[1],'The '+this.title(q)+' was laid down: no one feared the '+E.name+' any longer.','diplomacy');return true}
    if(W.time-q.at<YEAR*.3||P.some(t=>War.at(t,E))||q.war&&q.war>W.time-YEAR*3||Math.random()>.04)return false;
    if(all<pe*1.25)return false;const L=P.filter(t=>!War.of(t).length&&!(t.truce&&t.truce[E.id]>W.time)&&Econ.days(t)>2&&War.dist(t,E)<75&&Way.joined(t.camp.x,t.camp.y,E.camp.x,E.camp.y)&&Statecraft.rel(t,E)<-12&&!Diplomacy.pact(t,E,'nap')&&!Statecraft.traits(t).includes('just')).sort((a,b)=>War.power(b)-War.power(a))[0];if(!L||War.at(L,E))return false;
    const w=War.declare(L,E,'league',{ratio:all/Math.max(1,pe)});if(w){q.war=W.time;History.add(L,'The '+this.title(q)+' marched against the '+E.name+'.','war')}return false},
  /* ---------- goods on the road ---------- */
  carrier(t){return Folk.member(t,q=>q.age>=17&&q.age<54&&q.hp>.65&&!q.preg&&!q.crew&&!q.pilgrim&&!q.trade&&!q.escort&&!q.away&&!q.ship&&!q.war&&!q.trip&&!q.sol&&!q.refuge&&!q.jail&&!q.thrall&&!q.olaw&&q.id!==t.chief&&!/^(shaman|elder|soldier|infant|child|smith|scribe)$/.test(q.role)&&!(t.builders&&t.builders.has(q.id))).sort((a,b)=>(a.sick?1:0)-(b.sick?1:0)||b.hp-a.hp)[0]},
  have(t,k){return k==='coin'?t.treasury||0:Trade.have(t,k)},
  deliver(q){for(const g of q.give){const f=this.T(g.f),t=this.T(g.t);if(!f||!t)continue;
      if(g.out){const p=Folk.byId.get(g.out);if(p&&!p.dead&&p.trade&&p.trade.pact===q.id&&p.trade.gi===q.give.indexOf(g)&&(p.trade.stage==='go'||g.ok))continue;g.out=0;if(g.ok){g.ok=0;continue}g.lost=(g.lost||0)+1;g.next=W.time+DAY*2;this.short(q,g,f,t,'the carriers never came')}
      if(q.end||W.time<g.next)continue;const have=this.have(f,g.k),poor=/food|grain/.test(g.k)&&Econ.days(f)<1.3;
      if(have<g.v*.6||poor){g.next=W.time+this.EACH*.5;this.short(q,g,f,t,poor?'they were hungry themselves':'they had none to send');continue}
      if(typeof Plague!=='undefined'&&(Plague.closed(f)||Plague.closed(t))){g.next=W.time+DAY*3;continue}
      const p=this.carrier(f);if(!p){g.next=W.time+DAY;if((g.wait=(g.wait||0)+1)>14){g.wait=0;this.short(q,g,f,t,'they had no one to send')}continue}
      g.wait=0;const v=Math.min(g.v,have),d=War.dist(f,t),prov=Math.min(f.store*.25,1.6+d*.05);if(g.k==='coin')f.treasury-=v;else Trade.add(f,g.k,-v);f.store-=prov;
      p.trade={to:t.id,k1:g.k,a1:v,k2:g.k,a2:0,stage:'go',t0:W.time,prov,beast:this.dry(f.camp)||this.dry(t.camp)?'camel':'donkey',pact:q.id,gi:q.give.indexOf(g)};p.pk=null;g.out=p.id;g.ok=0;g.next=W.time+this.EACH;Folk.done(p);this.stats.sent++;Folk.note(p,'Set out with what the '+f.name+' owe the '+t.name)}},
  dry(c){const i=Eco.idx(c),h=HAB[Env.hk[i]];return h==='desert'||h==='savanna'||!!(Veg.DD&&Veg.DD[i]<=9)},
  got(q,g,f,t,v,p){g.ok=1;g.n++;g.sum+=v;g.miss=0;if(g.k==='coin')t.treasury=(t.treasury||0)+v;else Trade.add(t,g.k,v);if(q.k==='tribute'){f.tribute=(f.tribute||0)+v*(TRADE_VAL[g.k]||1);Diplomacy.remember(f,t,'takes tribute of us',-2.5)}else{Diplomacy.remember(t,f,'sent what was agreed',2);Trade_tie(f,t,.5)}
    Folk.note(p,'Brought '+TRADE_NAME[g.k]+' to the '+t.name+', as agreed');if(g.n===1)Folk.event2(f,t,p.name+' of the '+f.name+' came to '+t.camp.name+' with '+TRADE_NAME[g.k]+(q.k==='tribute'?': the first of the tribute.':', the first that was agreed.'),'economy');
    else if(/food|grain/.test(g.k)&&Econ.days(t)<1.6&&!(q.told>W.time-YEAR)){q.told=W.time;Folk.event2(t,f,'There was hunger at '+t.camp.name+' when the carriers of the '+f.name+' came with '+TRADE_NAME[g.k]+'. It was not forgotten.','diplomacy');Diplomacy.remember(t,f,'fed us when we were hungry',9)}},
  /* what was owed did not come: once is bad luck, twice is a talk, three times a broken word */
  short(q,g,f,t,why){g.miss++;(this.why||(this.why={}))[why]=(this.why[why]||0)+1;this.stats.missed++;if(g.miss<2)return;const T=Statecraft.traits(t),v=Statecraft.rel(t,f),really=Trade.surplus(f,g.k==='coin'?'gold':g.k)<g.v||/never came/.test(why);
    if(q.k==='share'&&really&&(v>28||T.includes('generous')||T.includes('just')||T.includes('wise')&&v>5)&&!(q.let>W.time-YEAR)){q.let=W.time;g.miss=0;g.v=Math.max(.5,Math.round(g.v*6)/10);g.next=W.time+this.EACH;q.terms=this.words(q.k,q,t,f);Diplomacy.remember(f,t,'let us off when we could not pay',7);Folk.event2(t,f,'The '+f.name+' could not send what they had promised: '+why+'. The '+t.name+' let them off, and asked for less from then on.','diplomacy');return}
    if(g.miss>=3){this.breach(q,f,why,really);if(q.k==='tribute'&&!q.end)return;if(q.k==='tribute'&&!Diplomacy.claim(t,f))Diplomacy.press(t,f,'tribute they had sworn')}},
  /* ---------- strangers on the land ---------- */
  owner(x,y){const O=Polity.own;return O?O[(y|0)*W.N+(x|0)]:0},
  free(t,o){return!!(o.allies&&o.allies[t.id]||t.overlord===o.id||o.overlord===t.id||this.has(t,o,'open'))},
  rub(){if(!Polity.own)return;for(const k in this.fr)if((this.fr[k]-=.6)<=0)delete this.fr[k];for(const p of Folk.list){if(p.dead||!/^(hunt|stalk|gather|forage|fish|chop)$/.test(p.state)||p.war||p.trade||p.trip||p.olaw)continue;const i=this.owner(p.x,p.y);if(!i||i===p.tribe)continue;const t=this.T(p.tribe),o=this.T(i);if(!t||!o||this.free(t,o))continue;const k=t.id+':'+o.id;this.fr[k]=(this.fr[k]||0)+1;
      if(this.fr[k]>14){this.fr[k]=0;if(War.at(t,o))continue;Diplomacy.remember(o,t,'hunted and gathered on our land',-4);if(!((o.rubT||0)>W.time-YEAR*3)){o.rubT=W.time;Folk.event2(o,t,'Again and again people of the '+t.name+' were seen hunting and gathering on the land of the '+o.name+'. No one had given them leave.','diplomacy')}}}},
  /* the lands an army must cross that belong to neither side */
  crossing(a,d){if(!Polity.own)return[];const n={};for(const[x,y]of WarCamp.way(a.camp.x,a.camp.y,d.camp.x,d.camp.y)){const i=this.owner(x,y);if(i&&i!==a.id&&i!==d.id)n[i]=(n[i]||0)+1}return Object.keys(n).filter(i=>n[i]>=4).map(i=>this.T(+i)).filter(o=>o&&!War.at(o,a))},
  right(t,o){return!!(o.allies&&o.allies[t.id]||t.overlord===o.id||o.overlord===t.id||o.under&&o.under.by===t.id||this.has(t,o,'passage')||this.pair(t,o).some(q=>q.k==='coal'))},
  /* may the army go? true, or false when it has to wait */
  pass(w,a,d){const C=this.crossing(a,d);if(!C.length)return true;const A=w.pass||(w.pass={}),pa=War.power(a);let ok=true;
    for(const o of C){const k=a.id+':'+o.id,r=A[k]||(A[k]={n:0,t:-1e9});if(this.right(a,o)){const q=this.has(a,o,'passage');if(q&&!r.told){r.told=1;Diplomacy.remember(d,o,'let our enemies through',-8);q.used=(q.used||0)+1}continue}
      const po=War.power(o),v=Statecraft.rel(o,a)*.5-Statecraft.rel(o,d)*.35+cl((pa/Math.max(1,po)-1)*12,-8,24)+(War.of(o).length?14:0)-2;
      if(v<0&&po>pa*.4&&r.n<2&&!(o.under&&o.under.kind==='occ')){r.n++;ok=false;a.wantPass={o:o.id,foe:d.id,at:W.time};a.envT=Math.min(a.envT||0,W.time);if(r.n===1){this.stats.barred++;Folk.event2(o,a,'The '+o.name+' closed the road through their land. The army of the '+a.name+', on the way to '+d.camp.name+', did not get through.','diplomacy');Diplomacy.remember(d,o,'closed the road to our enemies',7);Diplomacy.remember(a,o,'closed the road to our army',-6)}continue}
      if(W.time-r.t>YEAR*.6){r.t=W.time;Diplomacy.remember(o,a,'marched an army through our land',-9);if(!r.ev){r.ev=1;Folk.event2(o,a,'The army of the '+a.name+' marched through the land of the '+o.name+' without asking.','diplomacy')}}}
    if(!ok)w.next=W.time+DAY*1.6;return ok},
  /* ---------- what a ruler would like to agree on ---------- */
  offers(t){const near=Diplomacy.near(t),L=[],T=Statecraft.traits(t),pw=War.power(t),is=q=>T.includes(q);if(!near.length)return L;const S=Relate.sheet(t),foes=War.of(t);
    const add=(k,o,w)=>{if((t.refused||{})[o.id+k]>W.time)return;const x=this.draft(k,t,o);if(!x)return;if(k==='vassal')x.lord=o.id;if(this.bar(k,t,o,x))return;const v=Statecraft.rel(t,o),m=this.sum(this.want(t,o,k,x))+v*.3;if(m<2)return;/* it must be good for them first of all */L.push({k,o,x,w:w*(typeof Policy!=='undefined'&&Policy.can(t)?1:.7+Math.random()*.6)+Math.min(1.5,m*.04)})};
    const P=t.wantPass;if(P){const o=this.T(P.o),E=this.T(P.foe);if(!o||!E||!War.at(t,E)||W.time-P.at>YEAR)t.wantPass=null;else if(!this.right(t,o)){const x={foe:E.id};if(!((t.refused||{})[o.id+'passage']>W.time)&&!this.bar('passage',t,o,x))L.push({k:'passage',o,x,w:9})}}
    const hungry=S.days<2.2,danger=near.filter(e=>Statecraft.rel(t,e)<-20&&War.power(e)>pw*.95);
    for(const o of near){const v=Statecraft.rel(t,o),ties=(t.ties||{})[o.id]||0,po=War.power(o);if(War.at(t,o))continue;
      if(v>-6)add('share',o,(hungry?3.4:1.1)+(ties>=3?.4:0));
      if(Diplomacy.claim(t,o)||Diplomacy.claim(o,t))add('settle',o,1.7+(is('wise')||is('just')?1:0)-(is('ambitious')?1:0));else if(v<14&&Polity.radius(t)+Polity.radius(o)-War.dist(t,o)>5)add('settle',o,.6+(is('wise')?.6:0));
      if(ties>=4&&v>4)add('access',o,1+Math.min(1,ties*.06)+(is('greedy')?.5:0));
      if(v>17)add('open',o,.5+(S.crowd>.25?1:0)+(ties>=5?.3:0));
      if(v>30&&(t.era||1)>=2&&(Diplomacy.pact(t,o,'def')||v>46||foes.some(w=>War.at(o,this.T(w.a===t.id?w.b:w.a)))))add('ally',o,1.6);
      if(danger.length&&v>-8)add('coal',o,2.4+(foes.length?.8:0));
      if(!foes.length&&pw>po*1.6&&v<16&&(t.era||1)>=2&&War.dist(t,o)<62&&!is('just')&&!is('generous')&&(is('greedy')||is('ambitious')||is('cruel')||v<-18))add('tribute',o,1+(is('greedy')?1:0)+(is('ambitious')?.5:0));
      if((o.era||1)>=3&&v>12&&danger.length&&po>pw*2&&!(is('bold')||is('ambitious')))add('vassal',o,2.2)}
    return L.sort((a,b)=>b.w-a.w)},
  think(t){if(t.envoy||W.time<(t.envT||0))return;const m=this.offers(t)[0];if(!m||m.w<1&&Math.random()<.6){t.envT=W.time+DAY*(2+Math.random()*2);return}
    if(Diplomacy.send(t,m.o,m.k,m.x))t.envT=W.time+YEAR*(.35+Math.random()*.5)*(t.council&&t.council.envoy?.6:1);else t.envT=W.time+DAY*3},
  /* the god puts a thought into a ruler's head: does it hold there? '' or why not */
  COST:12,
  whisper(t,o,k){if(Divine.energy<this.COST)return'Not enough divine energy ('+this.COST+' needed, '+Math.floor(Divine.energy)+' held).';const x=this.draft(k,t,o)||(k==='share'||k==='tribute'||k==='coal'?null:{});if(x&&k==='vassal')x.lord=o.id;const no=this.bar(k,t,o,x);if(no)return'It cannot be: '+no+'.';if(t.envoy)return'The '+t.name+' have an envoy on the road already.';if(!Diplomacy.send(t,o,k,x))return'They have no one to send.';Divine.energy-=this.COST;const c=Folk.byId.get(t.chief);Folk.event2(t,o,(c?c.name+' of the '+t.name:'The ruler of the '+t.name)+' woke with a thought that had not been there the evening before, and sent an envoy to the '+o.name+'.','divine');return''},
  /* what o would probably say, for the panel: the envoy is taken as an ordinary one */
  guess(t,o,k){const x=this.draft(k,t,o)||(k==='share'||k==='tribute'||k==='coal'?null:{});if(x&&k==='vassal')x.lord=o.id;const no=this.bar(k,t,o,x);if(no)return{no};const p={trait:{tact:.5}},j=Diplomacy.judge(o,t,k,x,p),n=this.need[k]!=null?this.need[k]:{nap:4,trade:8,emb:6,def:14,guar:6}[k]||6;return{s:j.s-n,why:j.why?j.why[1]:'',x,terms:this.words(k,x||{},t,o),yes:j.s>=n}},
  /* ---------- what a save brought in ---------- */
  mend(){const ob=o=>o&&typeof o==='object';if(!Array.isArray(this.L)){this.L=[];this.ready=0}if(!ob(this.fr)||Array.isArray(this.fr))this.fr={};for(const k in this.fr)if(!isFinite(this.fr[k])||this.fr[k]==null)delete this.fr[k];if(!ob(this.stats))this.stats={};for(const k of['made','kept','broken','ended','sent','missed','barred'])if(!isFinite(this.stats[k])||this.stats[k]==null)this.stats[k]=0;this.hint={};this.ix=null;
    const seen=new Set(),ids=new Set();let top=0;this.L=this.L.filter(q=>{if(!ob(q)||!TREATY_KINDS[q.k]||!Array.isArray(q.P)||q.P.length<2||!q.P.every(i=>Number.isInteger(i))||new Set(q.P).size!==q.P.length||!isFinite(q.at)||q.at==null||!Number.isInteger(q.id)||ids.has(q.id))return false;
      if(q.at>W.time)q.at=W.time;if(!isFinite(q.until)||q.until==null)q.until=0;if(!isFinite(q.rev)||q.rev==null)q.rev=W.time+YEAR*.5;if(!Array.isArray(q.terms))q.terms=[];q.terms=q.terms.filter(x=>typeof x==='string');if(!Array.isArray(q.N)||q.N.length!==q.P.length)q.N=q.P.map(i=>(this.T(i)||{}).name||'');if(typeof q.name!=='string')q.name=TREATY_KINDS[q.k].name;if(q.end&&(!ob(q.end)||!isFinite(q.end.at)))q.end={at:W.time,how:'ended',by:0,n:'',why:''};if(q.notice&&(!ob(q.notice)||!isFinite(q.notice.until)||q.notice.until==null))q.notice=null;if(q.br&&!Array.isArray(q.br))q.br=null;
      if(q.k==='share'||q.k==='tribute'){q.give=Array.isArray(q.give)?q.give.filter(g=>ob(g)&&q.P.includes(g.f)&&q.P.includes(g.t)&&(TRADE_VAL[g.k]||g.k==='coin')&&isFinite(g.v)&&g.v>0):[];if(!q.give.length&&!q.end)return false;for(const g of q.give){for(const z of['n','sum','miss','out'])if(!isFinite(g[z])||g[z]==null)g[z]=0;if(!isFinite(g.next)||g.next==null)g.next=W.time+DAY}}
      if(q.k==='coal'&&!Number.isInteger(q.foe))return false;if(!q.end){const s=q.k==='coal'?'coal'+q.foe+':'+q.P.slice().sort().join():q.k+Math.min(...q.P)+':'+Math.max(...q.P);if(seen.has(s))return false;seen.add(s)}ids.add(q.id);top=Math.max(top,q.id);return true});this.nid=Math.max(top+1,Number.isInteger(this.nid)?this.nid:1)},
};
function Trade_tie(a,b,v){const x=a.ties||(a.ties={}),y=b.ties||(b.ties={});x[b.id]=(x[b.id]||0)+v;y[a.id]=(y[a.id]||0)+v}
SAVE_MODS.Treaty=[()=>Treaty,'off ix hint EACH COST need'];
DV.on('worldReset',()=>Treaty.reset());
/* ---------- where it meets the older files ---------- */
{const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Treaty.mend()}catch(e){console.warn(e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r};
 /* the day: what both still want is sworn anew before it runs out; then the older rules; then the book */
 const D0=Diplomacy.daily;Diplomacy.daily=function(){if(Treaty.off)return D0.apply(this,arguments);for(const k in this.P){const p=this.P[k];if(!p.nap||!p.nap.until||p.nap.until>W.time+DAY||p.nap.until<=W.time-DAY)continue;const[a,b]=k.split(':').map(i=>Folk.tribes.get(+i));if(!a||!b||War.at(a,b))continue;const m=(t,o)=>Treaty.sum(Treaty.want(t,o,'nap'))+Statecraft.rel(t,o)*.5;if(m(a,b)>5&&m(b,a)>5){p.nap.until=W.time+DIPLO_PACTS.nap.years*YEAR;const q=Treaty.has(a,b,'nap');if(q)q.n=(q.n||0)+1;Folk.event2(a,b,'The '+a.name+' and the '+b.name+' swore their pact of peace anew.','diplomacy')}}
   const r=D0.apply(this,arguments);Treaty.daily();Turns.each(this.slow,'treaties',DAY*.4,t=>{if(Polity.settled(t)&&t.members.size>=10)Treaty.think(t)});return r};
 /* the ruler who is asked */
 const J0=Diplomacy.judge;Diplomacy.judge=function(o,t,k,x,p){if(Treaty.need[k]==null)return J0.apply(this,arguments);const add=k==='vassal'?Treaty.want(o,t,k,Object.assign({},x,{lord:o.id})):Treaty.want(o,t,k,x||{});
   if(k==='tribute'){const s=Treaty.sum(add);return{s,why:add.sort((a,b)=>s>=0?b[0]-a[0]:a[0]-b[0])[0]}}
   const j=J0.apply(this,arguments);let f=Relate.off?0:Relate.memories(o,t).filter(e=>e.k==='unkept'||e.k==='broke'||e.k==='betrayed').length;if(f){f=-Math.min(20,f*9);add.push([f,'they had been lied to before'])}const s=j.s+Treaty.sum(add),R=(j.why?[j.why]:[]).concat(add);return{s,why:R.sort((a,b)=>s>=(Treaty.need[k]||0)?b[0]-a[0]:a[0]-b[0])[0]}};
 const A0=Diplomacy.arrive;Diplomacy.arrive=function(p,t,T){const k=T.msg;if(Treaty.need[k]==null)return A0.apply(this,arguments);const o=Folk.tribes.get(T.to);if(!o||o.gone){T.ans='gone';return}Explore.meet(t,o,p);
   /* things may have changed while the envoy walked: goods are counted again */
   let x=T.arg||{};if(/^(share|tribute)$/.test(k))x=Treaty.draft(k,t,o)||x;const no=Treaty.bar(k,t,o,x);if(no){T.ans='no';T.why=no;return}
   const J=this.judge(o,t,k,x,p),ok=J.s>=Treaty.need[k],why=J.why?J.why[1]:'';T.ans=ok?'yes':'no';T.why=why;
   if(ok){const q=Treaty.make(k,t,o,x,p);if(q)q.why=why;if(k==='passage')t.wantPass=null;if(k==='tribute'){this.remember(o,t,'forced us to pay for peace',-11)}else{this.remember(o,t,'made an agreement with us',4);this.remember(t,o,'made an agreement with us',4)}Psyche.fame(p,.12,'making treaties');return}
   (t.refused||(t.refused={}))[o.id+k]=W.time+YEAR*(k==='share'||k==='passage'?1.2:2.5);const N={ally:'an alliance',access:'free markets',open:'open borders',passage:'a right of passage',share:'a sharing of goods',settle:'a settlement of the border',coal:'a coalition against the '+((Folk.tribes.get(x.foe)||{}).name||'enemy'),vassal:'fealty'}[k];
   if(k==='tribute'){this.remember(o,t,'threatened us with war',-12);Folk.event2(t,o,'The '+t.name+' demanded tribute of the '+o.name+'. The '+o.name+' sent their envoy home with empty hands: '+why+'.','diplomacy');if(!War.at(t,o)&&War.power(t)>War.power(o)&&Math.random()<.35&&!(t.truce&&t.truce[o.id]>W.time))War.declare(t,o,'raid',{ratio:1})}
   else Folk.event2(t,o,k==='vassal'?'The '+t.name+' offered fealty to the '+o.name+', who did not want them: '+why+'.':'The '+o.name+' would not hear of '+N+' with the '+t.name+': '+why+'.','diplomacy')};
 /* carriers: no barter, they hand over what is owed */
 const C0=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade;if(!T||!T.pact)return C0.apply(this,arguments);if(T.stage!=='go'){this.end(p,t);return}Folk.done(p);const o=Folk.tribes.get(T.to),q=Treaty.get(T.pact),g=q&&q.give&&q.give[T.gi];T.stage='back';T.ret=0;if(!o||!q||q.end||!g||g.out!==p.id){T.ret=T.a1;T.a1=0;return}const v=T.a1;T.a1=0;Treaty.got(q,g,t,o,v,p)};
 const E0=Trade.end;Trade.end=function(p,t){const T=p.trade;if(!T||!T.pact)return E0.apply(this,arguments);const v=(T.stage==='go'?T.a1:T.ret)||0;if(v>0){if(T.k1==='coin')t.treasury=(t.treasury||0)+v;else this.add(t,T.k1,v)}if(T.prov>0)t.store+=T.prov*.5;if(typeof Roads!=='undefined')try{Roads.trip(t,p)}catch(e){}p.trade=null;p.carry=0;p.carryKind='';Folk.done(p)};
 /* robbed on the way: what was not taken is brought home */
 const X0=Trade.decide;Trade.decide=function(p,t,c){const T=p.trade;if(T&&T.pact&&T.stage==='back'&&T.a1>0){T.ret=(T.ret||0)+T.a1;T.a1=0}return X0.apply(this,arguments)};
 /* markets and tolls */
 const T0=Diplomacy.trade;Diplomacy.trade=function(t,o){const v=T0.apply(this,arguments);return v&&Treaty.has(t,o,'access')?v*1.25:v};
 const Y0=Strategic.pay;Strategic.pay=function(o,s,key,worth,who){const h=s.by&&Folk.tribes.get(s.by),t=Folk.tribes.get(who);if(h&&t&&h!==t&&Treaty.has(h,t,'access'))return 0;return Y0.apply(this,arguments)};
 /* a claim laid down stays down, unless a ruler wants land more than a good name */
 const P0=Diplomacy.press;Diplomacy.press=function(a,b,why){const q=Treaty.has(a,b,'settle');if(q&&!/tribute/.test(why)){const T=Statecraft.traits(a);if(!((T.includes('ambitious')||T.includes('greedy'))&&Math.random()<.12))return null;Treaty.breach(q,a,'they wanted the land after all')}return P0.apply(this,arguments)};
 /* the hungry at an open border */
 const M0=Migrate.arrive;Migrate.arrive=function(p,t,o){const R=p.refuge;if(!R||R.asked||R.back||!Treaty.has(t,o,'open'))return M0.apply(this,arguments);const L=o.laws;o.laws=(L||[]).concat('hospitality','sanctuary');try{return M0.apply(this,arguments)}finally{o.laws=L}};
 /* what the agreements do to how they see each other */
 const W0=Relate.weigh;Relate.weigh=function(a,b){const F=W0.apply(this,arguments);if(Treaty.off)return F;let v=0,s=0,n='';const L=Treaty.pair(a,b);if(!L.length)return F;for(const q of L){const x={access:4,open:5,passage:3,share:7,settle:6,coal:10,tribute:q.give&&q.give[0].t===a.id?5:-9,peace:0}[q.k]||0;v+=x;if(Math.abs(x)>s){s=Math.abs(x);n=q.k==='tribute'?(x<0?'they make us pay tribute':'they pay us tribute'):'what we have agreed on'}if(q.k==='settle'||q.k==='open')for(const f of F)if(f[0]==='border')f[1]=Math.round(f[1]*(q.k==='settle'?.4:.7)*10)/10}if(v)F.push(['accords',v,n]);return F};
 /* whom they leave alone */
 const V0=War.motive;War.motive=function(a,b){if(!Treaty.off&&Treaty.has(a,b,'coal'))return null;const m=V0.apply(this,arguments);if(!m||Treaty.off||m.goal==='freedom')return m;for(const q of Treaty.pair(a,b)){if(q.k==='tribute'&&q.give[0].t===a.id){if(!this.rulerT(a).includes('cruel'))return null;m.score-=26}else m.score-={share:10,open:4,access:6,settle:14,passage:3,peace:8}[q.k]||0}return m};
 /* what war does to the book, and who comes because they have sworn to */
 const O0=Diplomacy.allies;Diplomacy.allies=function(){const L=O0.apply(this,arguments);return Treaty.no?L.filter(o=>!Treaty.no.has(o.id)):L};
 const R0=Diplomacy.broke;Diplomacy.broke=function(a,b){if(!Treaty.off)for(const k in DIPLO_PACTS)if(this.pact(a,b,k))Treaty.tell(a,b,k,'broken',a,'they attacked');return R0.apply(this,arguments)};
 const L0=War.declare;War.declare=function(a,b,goal,m){if(Treaty.off)return L0.apply(this,arguments);Treaty.sync();const no=new Map(),lord=b.overlord&&b.overlord!==a.id&&!(b.under&&b.under.kind!=='vassal')?Folk.tribes.get(b.overlord):null,ally0=!!(a.allies&&a.allies[b.id]);
   /* a defensive alliance binds; still, some do not come, and that is a broken oath */
   for(const x of Diplomacy.pacts(b))if(x.k==='def'&&x.o!==a&&!War.at(x.o,a)){const q=Relate.answers(x.o,b,a);if(q.s+20<0)no.set(x.o.id,q.why)}Treaty.no=no;const book=Treaty.pair(a,b).slice();let w;try{w=L0.apply(this,arguments)}finally{Treaty.no=null}if(!w)return w;
   for(const[id,why]of no){const o=Folk.tribes.get(id),q=Treaty.has(o,b,'def');if(!w.allyB.includes(id)){Diplomacy.drop(o,b,'def');if(q)Treaty.breach(q,o,'the '+b.name+' were attacked, and they did not come: '+why)}}
   /* what a and b had agreed on is over. The first blow broke it */
   let told=0;for(const q of book){if(q.end)continue;if(DIPLO_PACTS[q.k]||q.k==='ally'){Treaty.close(q,'broken',a,'they attacked');continue}if(q.k==='peace'){Treaty.close(q,'broken',a,'they went to war again');continue}if(q.k==='vassal'){Treaty.close(q,'broken',a,'they went to war');continue}if(q.k==='coal'){Treaty.breach(q,a,'they turned on their own league');continue}Treaty.close(q,'broken',a,'they went to war');if(!told){told=1;Diplomacy.remember(b,a,'went back on the '+Treaty.title(q),-12)}}
   /* leagues: attacked together, attacking together */
   for(const[f,e]of[[b,a],[a,b]])for(const q of Treaty.of(f)){if(q.k!=='coal'||q.foe!==e.id)continue;const S=f===b?w.allyB:w.allyA,came=[];for(const id of q.P.slice()){const o=Folk.tribes.get(id);if(!o||o===f||S.includes(id)||(f===b?w.allyA:w.allyB).includes(id)||War.at(o,e))continue;const an=Relate.answers(o,f,e);if(an.s+18>0){S.push(id);came.push(o);Diplomacy.remember(f,o,'stood with us in the league',10)}else Treaty.breach(q,o,'the '+f.name+' went to war with the '+e.name+', and they stayed at home: '+an.why)}
     if(came.length)Folk.event2(came[0],f,'True to the '+Treaty.title(q)+', '+Treaty.names(came)+' took the field beside the '+f.name+'.','diplomacy')}
   /* the lord is bound to protect */
   if(lord&&!War.at(lord,a)&&!w.allyB.includes(lord.id)&&!w.allyA.includes(lord.id)){const an=Relate.answers(lord,b,a);if(an.s+16>0){w.allyB.push(lord.id);Diplomacy.remember(b,lord,'came to our help in war',12);Folk.event2(lord,b,'The '+lord.name+' came to the help of the '+b.name+', their vassals, as a lord must.','diplomacy')}
     else{Diplomacy.remember(b,lord,'left us alone when we were attacked',-16);Relate.known(lord,'left a vassal to its enemies',-7);const q=Treaty.has(b,lord,'vassal'),go=Math.random()<.45&&!(b.under&&b.under.kind!=='vassal');if(q)(q.br||(q.br=[])).push({at:W.time,by:lord.id,why:an.why});if(go){Treaty.tell(b,lord,'vassal','broken',lord,'the lord did not protect them');b.overlord=0;if(b.under)Conquest.end(b);Folk.event2(b,lord,'The '+lord.name+' left the '+b.name+' to their enemies: '+an.why+'. A lord who does not protect is no lord, said the '+b.name+', and paid no more.','politics')}else Folk.event2(b,lord,'The '+b.name+' called to their lords, the '+lord.name+'. No one came: '+an.why+'.','diplomacy')}}
   if(goal==='league'&&!w.league){const q=Treaty.league(a,b);if(q){w.league=q.id;q.war=W.time}}Treaty.sync();return w};
 const Z0=War.peace;War.peace=function(w,a,b){const r=Z0.apply(this,arguments);if(!Treaty.off&&a&&b&&w.over){if(w.league){const q=Treaty.get(w.league),won=w.result==='won'&&w.a===a.id;if(q&&!q.end&&won){Treaty.close(q,'kept',null,'the '+b.name+' were beaten');const P=Treaty.others(q,a);for(const o of P)Diplomacy.remember(a,o,'stood with us in the league',8)}}Treaty.sync()}return r};
 const G0=War.judge;War.judge=function(w,a,b){if(w.goal==='league'&&w.score>=2&&!w.battle&&!(b.under&&b.under.kind==='occ')){this.peace(w,a,b,'won');if(w.over)return true}return G0.apply(this,arguments)};
 /* an army on the road through other people's land */
 const N0=War.launch;War.launch=function(w,att,def){if(!Treaty.off&&!w.old&&!w.rising&&att&&def&&Way.joined(att.camp.x,att.camp.y,def.camp.x,def.camp.y)&&!Treaty.pass(w,att,def))return;return N0.apply(this,arguments)};
 /* an alliance that ends quietly */
 const B0=Relate.part;Relate.part=function(a,b){Treaty.tell(a,b,'ally','cancelled',null,'the friendship had gone cold');Treaty.tell(a,b,'def','cancelled',null,'the friendship had gone cold');return B0.apply(this,arguments)};
}

;
