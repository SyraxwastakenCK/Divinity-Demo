/* ---- src/sim/commerce.js ---- */
'use strict';
/* ===== Trade as a means of power (Phase 7.5) =====
   Prices (supply.js) and routes (routes.js) are what happens by itself. This is what rulers do with them.
     Dependency   how much of what a people lives on comes from another (dep): counted from the goods that really came in the last
                  year (t.mkt.im), weighed by how badly each is needed. Bread weighs most.
     Duties       every people from the second age on takes a share of foreign goods at the gate (t.duty). It rises with an empty
                  treasury, a greedy ruler, workshops to protect; market towns and ports keep it low. It is paid in coin, or in
                  kind, and it goes to the treasury. Dear gates turn traders away to others.
     Restrictions a good kept at home (t.noex: bread before a hungry year, metal in a war), a foreign good barred or charged
                  because it ruins the own workshops (t.prot), goods refused to one people only (rule.ex: no iron for those we fear).
     Privileges   the traders of a friend, a lord or an indispensable supplier come in free (rule.fav).
     Monopoly     who sells most of a good to several peoples who need it asks what they like for it (MO), more or less by the
                  character of the ruler. It makes them rich, and it is resented.
     Rivalry      two peoples who sell the same good to the same customers (RV). The bolder one sells below the price for a year.
     Embargo      closed markets have a cause and an aim (B): drop the claim, end the war, pay for the broken oath, let our people
                  go, open your gates. Friends are asked by envoy to join; from three peoples on it is a common embargo. The one it
                  is meant for looks at the damage and gives in, strikes back, or bears it; the one who began it gives up when it
                  hurts himself more.
     Crisis       those who lose what they depended on, and feel it in the stores or in the prices, are in a crisis (t.ecri): the
                  common folk and the merchants turn against the ruler, soldiers without iron and bread are worth less, and a
                  closed market may be opened with the sword (war aim 'market').
     Weight       who feeds and supplies many is listened to by all of them (Diplomacy.judge), is not lightly attacked by them
                  (War.motive), and the greatest is known as a trading power (t.tpow).
   Nothing here makes goods or coin. Duties move them, restrictions stop them.
   Commerce.off=1: as before 7.5. */
const COMM_ESS={salt:.12,wood:.16,coal:.2,metal:.24,ore:.14,copper:.12,tin:.06,tools:.18,hides:.07,wool:.05,cloth:.08,medicine:.1,pots:.04,clay:.02,stone:.04,luxury:.03,silver:.04,gold:.03};
const COMM_WAR=['metal','tools','ore','copper','tin'];
const COMM_AIM={claim:{ask:'give up their claim',won:'gave up their claim'},stop:{ask:'end their war',won:'made peace'},oath:{ask:'pay for the broken oath',won:'paid for the oath they had broken'},taken:{ask:'let the slaves go home',won:'let the slaves go'},open:{ask:'open their markets',won:'opened their gates again'},hate:{ask:'',won:''}};
Object.assign(DIPLO_DEEDS,{barred:{t:/sold us no|turned our traders|heavy duty on us|forced us with closed markets/,fame:0,name:'trade refused'},market:{t:/opened their markets to us|helped us with coin/,fame:0,name:'trade favoured'}});
Object.assign(Relate.GONE,{depend:'they no longer needed their goods',dear:'they no longer paid whatever was asked',barred:'their gates were open again',favour:'the free entry was over',rivals:'they no longer sold to the same people'});
WAR_GOALS.market={name:'war for the open market',won:'forced the closed markets open'};
const Commerce={
  off:0,R:{},B:[],MO:[],RV:{},acc:0,said:0,hf:0,D:null,stats:{duty:0,bans:0,embargo:0,joined:0,yield:0,given:0,crises:0,mono:0,aid:0,wars:0,turned:0},COST:10,
  reset(){this.R={};this.B=[];this.MO=[];this.RV={};this.acc=0;this.said=0;this.hf=0;this.D=null;for(const k in this.stats)this.stats[k]=0},
  T(i){return Folk.tribes.get(+i)},
  on(t){return!this.off&&!!t&&(t.era||1)>=2},
  key(a,b){return a.id+':'+b.id},
  rule(a,b){return this.R[a.id+':'+b.id]},
  mk(a,b){const k=this.key(a,b);return this.R[k]||(this.R[k]={a:a.id,b:b.id})},
  cap(s){return s.charAt(0).toUpperCase()+s.slice(1)},
  /* at most a few of these a year; the great ones are always told */
  tell(a,b,s,big){if(!big&&W.time<this.said)return;if(!big)this.said=W.time+YEAR*.22;if(b)Folk.event2(a,b,s,'economy');else Folk.event(a,s,'economy');if(big===2)History.add(a,s,'economy')},
  /* ---------- who lives by whom ---------- */
  /* 0..1: the part of what t lives on that o brought within the last year */
  dep(t,o){if(this.off||!t||!o||t===o||!t.mkt||!t.mkt.im)return 0;const D=this.D&&this.D.at===W.time?this.D:(this.D={at:W.time,m:new Map()}),k=t.id+':'+o.id;let v=D.m.get(k);if(v===undefined)D.m.set(k,v=Math.min(1,this.parts(t,o).reduce((s,e)=>s+e[1],0)));return v},
  parts(t,o){const im=t.mkt&&t.mkt.im,L=[];if(!im)return L;const f=(((im.food||{})[o.id]||0)+((im.grain||{})[o.id]||0)*2.6)/Math.max(1,t.members.size*.67*8);if(f>.01)L.push([(im.grain||{})[o.id]>0?'grain':'food',Math.min(1,f)]);
    for(const k in COMM_ESS){const x=im[k]&&im[k][o.id];if(!x||Trade.need(t,k)<.5)continue;const s=Supply.share(t,k,o.id)*COMM_ESS[k];if(s>.004)L.push([k,s])}return L.sort((a,b)=>b[1]-a[1])},
  /* the part of what t sells that o buys */
  buys(t,o){const ex=t.mkt&&t.mkt.ex;if(!ex)return 0;let a=0,s=0;for(const k in ex)for(const i in ex[k]){const v=ex[k][i]*(TRADE_VAL[k]||1);s+=v;if(+i===o.id)a+=v}return s>3?a/s*Math.min(1,s/(t.members.size*.35)):0},
  weight(t){let s=0,n=0;const L=[];for(const o of Folk.tribes.values()){if(o===t)continue;const d=this.dep(o,t);if(d<.03)continue;s+=d*o.members.size;if(d>=.1){n++;L.push([o,d])}}return{s,n,L:L.sort((a,b)=>b[1]-a[1])}},
  /* ---------- the gate: duties, privileges, restrictions ---------- */
  fav(a,b){if(this.off)return false;const r=this.R[a.id+':'+b.id];return!!(r&&r.fav)||a.overlord===b.id||!Treaty.off&&!!Treaty.has(a,b,'access')},
  /* what a takes of goods that b brings */
  rate(a,b,k){if(!this.on(a)||!b||this.fav(a,b))return 0;const r=this.R[a.id+':'+b.id];let v=r&&r.t?r.t.v:(a.duty||0)*(Diplomacy.pact(a,b,'trade')?.5:a.allies&&a.allies[b.id]?.4:1);if(k&&a.prot&&a.prot[k]&&a.prot[k].v<1)v+=a.prot[k].v;return Math.min(.6,v)},
  /* '' or why goods of this kind do not go from f to t */
  ban(f,t,k){if(this.off||!f||!t||k==='coin')return'';const N=f.noex&&f.noex[k];if(N&&!(this.fav(f,t)&&!N.hard))return'the '+f.name+' keep their '+TRADE_NAME[k]+' at home';const r=this.R[f.id+':'+t.id];if(r&&r.ex&&r.ex[k])return'the '+f.name+' sell the '+t.name+' no '+TRADE_NAME[k];const P=t.prot&&t.prot[k];if(P&&P.v>=1&&!this.fav(t,f))return'the '+t.name+' let no foreign '+TRADE_NAME[k]+' in';return''},
  /* the duty is taken: from the trader's people in coin, what is missing in kind; the own merchants pay from the coin that goes round */
  take(t,o,k1,v1,k2,v2,p){const V=(k,v)=>v>0?v*(k==='coin'?0:TRADE_VAL[k]||1):0,x=V(k1,v1)*this.rate(o,t,k1),y=V(k2,v2)*this.rate(t,o,k2);
    if(x>.02){const c=Math.min(x,(t.treasury||0)*.2);if(c>0){t.treasury-=c;this.gain(o,c,t)}const T=p&&p.trade,rest=x-c;if(rest>.05&&T&&T.a2>0&&T.k2===k2&&k2!=='coin'){const q=Math.min(T.a2*.35,rest/(TRADE_VAL[k2]||1));T.a2-=q;Trade.add(o,k2,q);this.gain(o,0,t,q*(TRADE_VAL[k2]||1))}}
    if(y>.02&&t.mkt&&t.mkt.coin>1){const c=Math.min(y,t.mkt.coin*.04);t.mkt.coin-=c;this.gain(t,c,o)}},
  gain(t,c,from,kind){const y=Folk.year(),u=t.cus&&t.cus.y===y?t.cus:(t.cus={y,v:0,was:t.cus?t.cus.y===y-1?t.cus.v:0:0});if(c)t.treasury=(t.treasury||0)+c;u.v+=c+(kind||0);this.stats.duty+=c+(kind||0)},
  customs(t){const u=t.cus,y=Folk.year();return!u?0:u.y===y?Math.max(u.v,u.was||0):u.y===y-1?u.v:0},
  /* what the ruler thinks the gate should bring */
  wish(t){const T=Statecraft.traits(t),e=t.mkt&&t.mkt.eco?t.mkt.eco.k:'self',n=t.members.size,poor=cl(1-(t.treasury||0)/(n*.35+2));let v=.04+poor*.06+(T.includes('greedy')?.05:0)+(T.includes('generous')||T.includes('wise')?-.02:0)+(/craft/.test(e)?.03:0)-(/market|port/.test(e)?.05:0)-(/city/.test(e)?.04:0)+((t.laws||[]).includes('tariffs')?.08:0)-((t.laws||[]).includes('open_roads')?.05:0);return Math.round(cl(v*((t.era||1)<3?.6:1),0,.24)*100)/100},
  duties(t){const v=this.wish(t),o=t.duty||0;if(Math.abs(v-o)<.015)return;t.duty=Math.round((o+(v-o)*.6)*100)/100;if(Math.abs(t.duty-(t.dutyT||0))>=.07&&W.time-(t.dutyAt||-1e9)>YEAR*8&&Supply.partners(t).length>=2){const up=t.duty>(t.dutyT||0);t.dutyT=t.duty;t.dutyAt=W.time;this.tell(t,0,up?'The '+t.name+' took '+(t.duty>=.14?'a heavy':'a higher')+' duty at their gates: one part in '+Math.round(1/t.duty)+' of every foreign load'+((t.treasury||0)<t.members.size*.2?', for the treasury was empty':'')+'.':'The '+t.name+' lowered the duty at their gates, and more traders came.')}},
  /* goods kept at home, and foreign goods kept out */
  keep(t){const M=t.mkt;if(!M||!M.p)return;const X=t.noex||{},n=t.members.size,war=War.of(t).length,Z=Supply.scan(t),days=Econ.days(t),sold=k=>Supply.sum(M.ex&&M.ex[k])*(TRADE_VAL[k]||1);let done=0;
    /* bread: a bad year is coming, and there is still something to keep */
    const bad=Z.fail>.35?'the fields had failed':Z.dry?'of the drought':Z.ash?'of the ash on the fields':Z.sieged?'the town was besieged':war&&days<5?'of the war':'';
    for(const k of['grain','food']){const now=X[k];if(!now&&bad&&days<18&&sold(k)>2){(t.noex||(t.noex=X))[k]={at:W.time,why:bad,hard:days<4?1:0};this.stats.bans++;if(!done++)this.tell(t,0,'The '+t.name+' let no more bread out of their gates: '+(/^of /.test(bad)?'that came '+bad:bad)+'.',1)}else if(now&&(!bad&&days>3||days>24)&&W.time-now.at>DAY*2){delete X[k];if(!done++&&!X.grain&&!X.food)this.tell(t,0,'The '+t.name+' sold bread again.')}}
    /* in a war iron stays at home */
    for(const k of COMM_WAR){const now=X[k];if(!now&&war&&(t.era||1)>=3&&sold(k)>3&&Trade.have(t,k)<Trade.need(t,k)*2.5){(t.noex||(t.noex=X))[k]={at:W.time,why:'of the war',hard:0};this.stats.bans++;if(!done++)this.tell(t,0,'While the war lasts the '+t.name+' sell no '+TRADE_NAME[k]+' to strangers.')}else if(now&&!war)delete X[k]}
    if(t.noex&&!Object.keys(t.noex).length)delete t.noex;
    /* the own workshops */
    const P=t.prot||{},T=Statecraft.traits(t);for(const k of['cloth','tools','pots','luxury','wool','grain']){const r=Econ.rate(t,k),im=Supply.sum(M.im&&M.im[k]),use=Supply.use(t,k),made=r?r[0]*8-im:0,now=P[k];
      if(!now&&(t.era||1)>=3&&made>use*.55&&im>use*.22&&im*(TRADE_VAL[k]||1)>4&&(M.p[k]||1)<.95&&!T.includes('generous')){const hard=T.includes('ambitious')||T.includes('cruel');(t.prot||(t.prot=P))[k]={at:W.time,v:hard?1:.25};this.stats.bans++;Statecraft.mem(t,'merchants',-3);Statecraft.mem(t,'commons',2);this.tell(t,0,hard?'The '+t.name+' let no more foreign '+TRADE_NAME[k]+' in: their own '+(k==='grain'?'farmers':k==='wool'?'herders':'workshops')+' could not sell theirs.':'The '+t.name+' laid a heavy duty on foreign '+TRADE_NAME[k]+' to protect their own '+(k==='grain'?'farmers':k==='wool'?'herders':'workshops')+'.')}
      else if(now&&((M.p[k]||1)>1.45||made<use*.3||W.time-now.at>YEAR*14)){delete P[k];Statecraft.mem(t,'merchants',2)}}
    if(t.prot&&!Object.keys(t.prot).length)delete t.prot},
  /* ---------- monopoly and rivalry, looked at twice a year ---------- */
  survey(){const S={},V={};for(const t of Folk.tribes.values()){const ex=t.mkt&&t.mkt.ex;if(!ex||!this.on(t))continue;for(const k in ex){if(k==='food'||k==='thatch'||k==='clay')continue;for(const i in ex[k]){const o=this.T(i);if(!o)continue;const v=ex[k][i]*(TRADE_VAL[k]||1);if(v<.25)continue;const s=S[k]||(S[k]={sum:0,by:{}}),b=s.by[t.id]||(s.by[t.id]={v:0,n:0,to:{}});s.sum+=v;b.v+=v;b.to[i]=v;if(Supply.share(o,k,t.id)>.1&&Trade.need(o,k)>.5)b.n++}}}
    const old=this.MO;this.MO=[];for(const k in S){const s=S[k];let b=0;for(const i in s.by)if(!b||s.by[i].v>s.by[b].v)b=i;const q=s.by[b],sh=q.v/s.sum,was=old.find(m=>m.k===k&&m.t===+b);if(sh>=(was?.55:.68)&&q.n>=(was?1:2)&&s.sum>=(was?2.5:4))this.MO.push({k,t:+b,at:was?was.at:W.time,sh:Math.round(sh*100)/100,n:q.n,told:was?was.told:0});
      /* two who sell the same to the same */
      const I=Object.keys(s.by);for(let i=0;i<I.length;i++)for(let j=i+1;j<I.length;j++){let v=0;const A=s.by[I[i]].to,B=s.by[I[j]].to;for(const c in A)if(B[c])v+=Math.min(A[c],B[c]);if(v>1.2){const kk=Math.min(I[i],I[j])+':'+Math.max(I[i],I[j]),r=V[kk]||(V[kk]={v:0,k,m:0});r.v+=v;if(v>r.m){r.m=v;r.k=k}}}}
    for(const k in V){const w=this.RV[k];V[k].v=Math.round(V[k].v*10)/10;V[k].at=w?w.at:W.time;V[k].told=w?w.told:0}this.RV=V;
    for(const m of this.MO)if(!m.told&&W.time-m.at>=YEAR*.4){const t=this.T(m.t);m.told=1;this.stats.mono++;const s='Nearly all the '+TRADE_NAME[m.k]+' that is bought in these lands came from the '+t.name+'. They asked what they liked for it, and '+m.n+' peoples paid.';this.tell(t,0,s,2)}
    for(const m of old)if(m.told&&!this.MO.some(q=>q.k===m.k&&q.t===m.t)){const t=this.T(m.t);if(t&&W.time-m.at>YEAR*2)this.tell(t,0,'The '+t.name+' were no longer the only ones who sold '+TRADE_NAME[m.k]+'.')}
    /* the great trading powers */
    const W1=[...Folk.tribes.values()].filter(t=>this.on(t)&&t.mkt).map(t=>[t,this.weight(t)]).sort((a,b)=>b[1].s-a[1].s),all=W1.reduce((s,e)=>s+e[1].s,0);W1.forEach(([t,w],i)=>{const big=w.n>=(t.tpow?2:4)&&w.s>all*(t.tpow?.12:.22)&&i<3;if(big&&!t.tpow){t.tpow={at:W.time};const s='The '+t.name+' had become a great trading power: '+Treaty.names(w.L.slice(0,4).map(e=>e[0]))+' lived by what came from them.';this.tell(t,w.L[0][0],s,2);Statecraft.mem(t,'merchants',5);Relate.known(t,'the merchants of half the world',3)}else if(!big&&t.tpow){if(W.time-t.tpow.at>YEAR*3)this.tell(t,0,'The days when so many lived by the trade of the '+t.name+' were over.');t.tpow=null}})},
  mono(t,k){for(const m of this.MO)if(m.t===t.id&&m.k===k)return m;return null},
  /* what the only seller adds, what the rival takes off; a and b agree on a price for k */
  mark(a,b,k){let f=1;for(const[s,o]of[[a,b],[b,a]]){if(this.MO.length&&this.mono(s,k)&&!this.mono(o,k)){const T=Statecraft.traits(s);f*=this.fav(s,o)?1.04:T.includes('greedy')?1.45:T.includes('ambitious')||T.includes('cruel')?1.32:T.includes('just')||T.includes('generous')?1.08:1.2}if(s.low&&s.low.k===k&&s.low.until>W.time&&Trade.surplus(s,k)>0)f*=.82}return f},
  rival(a,b){return this.RV[Math.min(a.id,b.id)+':'+Math.max(a.id,b.id)]||null},
  /* ---------- what lies between two peoples that a closed market could settle ---------- */
  griefs(a,b){const L=[],mem=(a.wrongs||{})[b.id]||[];for(const w of War.of(b)){const e=this.T(w.a===b.id?w.b:w.a);if(!e||e===a||War.at(a,b))continue;if(e.overlord===a.id||a.allies&&a.allies[e.id]||Diplomacy.pact(a,e,'def')||Diplomacy.pact(a,e,'guar')||this.dep(a,e)>.12)L.push([w.a===b.id?17:7,'stop','of their war against the '+e.name,e.id])}
    const c=Diplomacy.claim(b,a);if(c)L.push([12,'claim','they laid claim to the '+c.why]);const o=mem.filter(e=>W.time-e.at<YEAR*7&&/broke|betrayed|stopped paying|did not repay/.test(e.text)).sort((x,y)=>x.v-y.v)[0];if(o)L.push([14,'oath','they '+o.text.replace(/\bus\b/g,'them').replace(/\bour\b/g,'their')]);
    const s=Relate.sheet(b).taken[a.id]||0;if(s)L.push([8+Math.min(8,s*2),'taken',s===1?'one of theirs was a slave there':s+' of theirs were slaves there']);const r=this.rule(b,a);if(r&&(r.t&&r.t.v>.2||r.ex))L.push([10,'open',r.ex?'they had been refused '+TRADE_NAME[Object.keys(r.ex)[0]]:'of the duty laid on their goods']);
    const v=Statecraft.rel(a,b);if(v<-26)L.push([Math.min(14,(-v-20)*.4),'hate','of old hatred']);const q=this.rival(a,b);if(q&&q.v>4)L.push([Math.min(6,q.v*.4),'hate','they took their customers']);return L.sort((x,y)=>y[0]-x[0])},
  /* the choices of a ruler towards one neighbour, each with its weight; the reasons are the same that are shown */
  weigh(t,o){const L=[],T=Statecraft.traits(t),is=q=>T.includes(q),v=Statecraft.rel(t,o),r=this.rule(t,o),hold=this.dep(o,t),need=this.dep(t,o),sell=this.buys(t,o),G=this.griefs(t,o),g=G.reduce((s,e,i)=>s+e[0]*(i?.35:1),0),pr=War.power(o)/Math.max(1,War.power(t)),fear=pr>1.5?Math.min(16,(pr-1.5)*10):0,cost=need*75+sell*24+(is('greedy')?4:0),bond=t.allies&&t.allies[o.id]||t.overlord===o.id||o.overlord===t.id;
    const top=G[0],why=top?top[2]:'';
    if(!War.at(t,o)&&!bond){
      if(top&&!Diplomacy.pact(t,o,'embargo')&&!Diplomacy.pact(t,o,'trade')&&((t.ties||{})[o.id]||0)>=1&&(hold>.02||this.buys(o,t)>.03||need>.02))L.push({k:'embargo',w:g+hold*55+this.buys(o,t)*18-cost-fear-13+(is('ambitious')?4:0)-(is('just')&&top[1]==='hate'?8:0)-(is('wise')?3:0),why,aim:top[1],x:top[3]});
      if(top&&!(r&&r.t)&&!this.fav(t,o)&&((t.ties||{})[o.id]||0)>=2)L.push({k:'tariff',w:g*.8-cost*.35-fear*.5-7+(is('greedy')?5:0),why,aim:top[1]});
      if((v<-8||g>10)&&!(r&&r.ex)){const im=o.mkt&&o.mkt.im||{};let b='',s=0;for(const k of COMM_WAR){const q=Supply.share(o,k,t.id);if(im[k]&&q>s&&(TRADE_VAL[k]||1)*(im[k][t.id]||0)>1){s=q;b=k}}if(b)L.push({k:'refuse',w:s*20+g*.45+(pr>.9?5:0)-sell*14-fear*.4-8,why:pr>.9?'they feared what would be made of it':why||'they did not trust them',good:b})}}
    if(!(r&&r.fav)&&!this.fav(t,o)&&v>6&&!War.at(t,o)&&((t.ties||{})[o.id]||0)>=3)L.push({k:'favour',w:v*.24+need*42+(bond?5:0)+(Diplomacy.pact(t,o,'trade')?3:0)-(t.duty||0)*22-(is('greedy')?5:0)+(is('generous')?3:0)-6,why:need>.14?'they could not do without what came from there':bond?'they were friends':'good trade for many years'});
    if((t.treasury||0)>t.members.size*.9+12&&(o.treasury||0)<o.members.size*.3&&v>-12&&v<45&&!War.at(t,o)&&W.time-((r&&r.aid)||-1e9)>YEAR*4)L.push({k:'aid',w:(is('ambitious')?5:0)+(is('generous')?6:0)-(is('greedy')?9:0)+this.buys(t,o)*10+(pr>.7?3:0)+(o.ecri?6:0)-3,why:o.ecri?'hard times there':'the wish to be listened to there'});
    return L},
  think(t){t.comN=W.time+YEAR*(.4+Math.random()*.3);this.duties(t);this.keep(t);this.undo(t);const L=[];for(const o of Diplomacy.near(t)){if(!this.on(o))continue;for(const m of this.weigh(t,o)){m.o=o;L.push(m)}}
    /* sell below the price of the one who takes our customers */
    for(const k in this.RV){const[x,y]=k.split(':').map(Number),r=this.RV[k];if(x!==t.id&&y!==t.id)continue;const o=this.T(x===t.id?y:x);if(!o||r.v<3||t.low&&t.low.until>W.time-YEAR*3)continue;const T=Statecraft.traits(t);L.push({k:'under',o,w:Math.min(8,r.v*.6)+(T.includes('bold')?4:0)+(T.includes('ambitious')?3:0)-(T.includes('just')?3:0)-6+(Trade.surplus(t,r.k)>4?2:-6),good:r.k,why:''})}
    const m=L.filter(m=>isFinite(m.w)).sort((a,b)=>b.w-a.w)[0];if(m&&m.w+Math.random()*3>4.5)this.act(t,m.o,m);this.friends(t)},
  act(t,o,m){const N=TRADE_NAME[m.good],why=m.why?(/^of /.test(m.why)?' because '+m.why:': '+m.why):'';
    if(m.k==='embargo'){Diplomacy.sign(t,o,'embargo',t);const q=this.B.find(b=>!b.end&&b.a===t.id&&b.b===o.id)||this.open(t,o,m.aim,m.why,m.x);this.stats.embargo++;Diplomacy.remember(o,t,'closed their markets to us',-8);const A=COMM_AIM[m.aim].won;this.tell(t,o,'The '+t.name+' closed their markets to the '+o.name+why+'.'+(A?' They would stay closed until the '+o.name+' '+A+'.':''),2);return q}
    if(m.k==='tariff'){const r=this.mk(t,o);r.t={v:.32,at:W.time,why:m.why};Diplomacy.remember(o,t,'laid a heavy duty on us',-4);this.tell(t,o,'The '+t.name+' laid a duty of a third on all goods of the '+o.name+why+'.',1)}
    if(m.k==='refuse'){const r=this.mk(t,o);(r.ex||(r.ex={}))[m.good]={at:W.time,why:m.why};this.stats.bans++;Diplomacy.remember(o,t,'sold us no '+N,-5);this.tell(t,o,'The '+t.name+' sold the '+o.name+' no more '+N+why+'.',1)}
    if(m.k==='favour'){const r=this.mk(t,o);r.fav={at:W.time,why:m.why};delete r.t;delete r.ex;Diplomacy.remember(o,t,'opened their markets to us',6);this.tell(t,o,'The '+t.name+' gave the traders of the '+o.name+' free entry to their markets'+why+'.')}
    if(m.k==='aid'){const x=Math.min((t.treasury||0)*.14,o.members.size*.5+4);t.treasury-=x;o.treasury=(o.treasury||0)+x;this.mk(t,o).aid=W.time;this.stats.aid++;Diplomacy.remember(o,t,'helped us with coin',9);this.tell(t,o,'The '+t.name+' sent the '+o.name+' '+Math.round(x)+' in coin'+(o.ecri?', to help them through hard times':', and wished to be listened to there')+'.')}
    if(m.k==='under'){t.low={k:m.good,until:W.time+YEAR,vs:o.id};Statecraft.mem(o,'merchants',-4);Diplomacy.remember(o,t,'took our customers',-3);this.tell(t,o,'The '+t.name+' sold their '+N+' below the price of the '+o.name+', to have the customers for themselves.')}
    return m},
  /* measures whose reason is gone */
  undo(t){for(const k in this.R){const r=this.R[k];if(r.a!==t.id)continue;const o=this.T(r.b);if(!o){delete this.R[k];continue}const v=Statecraft.rel(t,o),g=this.griefs(t,o)[0],calm=v>-6&&!(g&&g[0]>8);if(r.t&&(calm&&W.time-r.t.at>YEAR||W.time-r.t.at>YEAR*10)){delete r.t;this.tell(t,o,'The '+t.name+' took back the heavy duty on the goods of the '+o.name+'.')}if(r.ex&&calm)for(const q in r.ex)if(W.time-r.ex[q].at>YEAR){delete r.ex[q];this.tell(t,o,'The '+t.name+' sold the '+o.name+' '+TRADE_NAME[q]+' again.')}if(r.ex&&!Object.keys(r.ex).length)delete r.ex;
      if(r.fav&&(v<-4||War.at(t,o)||Diplomacy.pact(t,o,'embargo'))&&W.time-r.fav.at>YEAR*.3){delete r.fav;Diplomacy.remember(o,t,'turned our traders away',-4);this.tell(t,o,'The free entry of the '+o.name+' to the markets of the '+t.name+' was over.')}
      if(!r.t&&!r.ex&&!r.fav&&!r.aid)delete this.R[k]}},
  /* ---------- embargoes with an aim ---------- */
  open(a,b,aim,why,x,lead){const q={a:a.id,b:b.id,aim:COMM_AIM[aim]?aim:'hate',why:why||'of old hatred',x:x||0,lead:lead||0,at:W.time,h0:Math.round(this.dep(b,a)*100)/100,end:0,how:''};this.B.push(q);if(this.B.length>70){const i=this.B.findIndex(e=>e.end);this.B.splice(i<0?0:i,1)}return q},
  live(){return this.B.filter(q=>!q.end)},
  /* the book follows what is really closed (others close markets too: Diplomacy.think, envoys) */
  sync(){for(const q of this.B)if(!q.end){const a=this.T(q.a),b=this.T(q.b);if(!a||!b||!Diplomacy.pact(a,b,'embargo')){q.end=W.time;q.how=q.how||(a&&b?'over':'gone')}}
    for(const k in Diplomacy.P){const e=Diplomacy.P[k].embargo;if(!e)continue;const[x,y]=k.split(':').map(Number),a=this.T(e.by||x),b=this.T(a&&a.id===x?y:x);if(!a||!b||this.B.some(q=>!q.end&&(q.a===a.id&&q.b===b.id||q.a===b.id&&q.b===a.id)))continue;const g=this.griefs(a,b)[0]||[0,'hate','of old hatred'],f=this.B.find(q=>!q.end&&q.b===b.id&&q.a!==a.id&&!q.lead&&(a.allies&&a.allies[q.a]||Diplomacy.pact(a,this.T(q.a),'def')||/embargo/.test(((this.T(q.a).wrongs||{})[a.id]||[]).map(m=>m.text).join())));
      if(f){this.open(a,b,f.aim,f.why,f.x,f.a);this.stats.joined++;this.league(f,b)}else this.open(a,b,g[1],g[2],g[3])}},
  league(f,b){const L=this.B.filter(q=>!q.end&&q.b===b.id&&(q===f||q.lead===f.a)).map(q=>this.T(q.a)).filter(Boolean);if(L.length>=3&&!f.big){f.big=1;const A=COMM_AIM[f.aim].ask;this.tell(L[0],b,'No market of '+Treaty.names(L)+' was open to the '+b.name+' any more'+(A?', until they would '+A:'')+'.',2)}},
  /* those who began it ask their friends to close their markets as well */
  friends(t){const q=this.B.find(q=>!q.end&&q.a===t.id&&!q.lead&&q.aim!=='hate'&&!(q.ask>W.time));if(!q||t.envoy)return;const b=this.T(q.b);if(!b)return;const c=Diplomacy.near(t).filter(o=>o!==b&&this.on(o)&&!Diplomacy.pact(o,b,'embargo')&&!War.at(o,b)&&Statecraft.rel(o,t)>4&&!((t.refused||{})[o.id+'join']>W.time)).sort((x,y)=>this.dep(b,y)+Statecraft.rel(y,t)*.004-this.dep(b,x)-Statecraft.rel(x,t)*.004)[0];q.ask=W.time+YEAR;if(c)Diplomacy.send(t,c,'join',{against:b.id})},
  /* what it costs the one it is meant for, and the one who does it */
  harm(q){const b=this.T(q.b),a=this.T(q.a);if(!a||!b)return[0,0];const L=(t,o)=>{const l=t.mkt&&t.mkt.lost&&t.mkt.lost[o.id];return l?l.v+(l.s||0)*.35:0};return[L(b,a),L(a,b)]},
  /* twice a year each side looks at it again */
  look(){const by={};for(const q of this.live())(by[q.b]||(by[q.b]=[])).push(q);
    for(const i in by){const b=this.T(i),L=by[i];if(!b)continue;let h=0;for(const q of L)h+=this.harm(q)[0];h=Math.min(1.2,h);const T=Statecraft.traits(b),is=k=>T.includes(k);
      for(const q of L){if(q.lead||q.end)continue;const a=this.T(q.a);if(!a||War.at(a,b)||W.time-q.at<YEAR*.6)continue;const F=L.filter(e=>e.lead===q.a).length,pr=War.power(a)/Math.max(1,War.power(b)),s=h*62+(b.ecri?9:0)+F*4+cl((pr-1)*6,-6,9)+(is('wise')?5:0)+(is('just')?5:0)-(is('bold')?9:0)-(is('ambitious')?5:0)-(is('cruel')?4:0)-({stop:20,claim:17,oath:16,taken:14,open:10}[q.aim]||99);q.s=Math.round(s);
        if(s>0&&this.yield(q,a,b,L))continue;
        /* struck back once */
        if(!q.back&&q.aim!=='hate'&&(is('bold')||is('cruel')||is('ambitious'))&&h>.08){q.back=1;for(const o of Supply.partners(a)){if(o===b||!(b.allies&&b.allies[o.id]||o.overlord===b.id)||Diplomacy.pact(o,a,'embargo'))continue;Diplomacy.sign(o,a,'embargo',o);this.open(o,a,'open','of the embargo against the '+b.name,0);Diplomacy.remember(a,o,'closed their markets to us',-7);this.tell(o,a,'The '+o.name+' stood by the '+b.name+' and closed their markets to the '+a.name+'.',1);break}}
        /* patience */
        const own=this.harm(q)[1],y=(W.time-q.at)/YEAR;if(q.aim!=='hate'?y>3&&own>.1&&s<-8||y>9:y>2&&(own>.12||Statecraft.rel(a,b)>-8)||y>12)this.lift(q,a,b,L,'given')}}},
  yield(q,a,b,L){const A=COMM_AIM[q.aim];if(!A||!A.won)return false;let w='';
    if(q.aim==='claim'){const n=Diplomacy.claims.length;Diplomacy.claims=Diplomacy.claims.filter(c=>!(c.a===b.id&&c.b===a.id));if(Diplomacy.claims.length===n)w='the claim was gone already'}
    else if(q.aim==='stop'){const e=this.T(q.x),k=e&&War.at(b,e);if(k){if(k.battle||W.time-k.since<YEAR*.3)return false;War.peace(k,this.T(k.a),this.T(k.b),'weary')}else w='the war was over already'}
    else if(q.aim==='oath'){const x=Math.min((b.treasury||0)*.3,a.members.size*.3+3);if(x>.5){b.treasury-=x;a.treasury=(a.treasury||0)+x}for(const e of(a.wrongs||{})[b.id]||[])if(/broke|betrayed|stopped paying|did not repay/.test(e.text))e.v*=.45;Diplomacy.remember(a,b,'paid what they owed',5)}
    else if(q.aim==='taken'){let n=0;for(const p of Captives.of(b).slice())if(p.thrall.from===a.id){Captives.release(p,'Came home when the '+b.name+' let the captives go');n++}if(!n)w='there were none left to set free'}
    else if(q.aim==='open'){const r=this.rule(b,a);if(r){delete r.t;delete r.ex}}
    this.stats.yield++;Diplomacy.remember(b,a,'forced us with closed markets',-9);Statecraft.mem(b,'warriors',-4);Statecraft.mem(b,'merchants',5);Statecraft.mem(a,'elders',4);q.won=1;
    if(!w)this.tell(a,b,'What no army had done, the closed markets did: the '+b.name+' '+A.won.replace('made peace',()=>{const e=this.T(q.x);return e?'made peace with the '+e.name:'made peace'})+'.',2);this.lift(q,a,b,L,'won');return true},
  lift(q,a,b,L,how){for(const e of L||[q])if(e===q||e.lead===q.a){const c=this.T(e.a);if(c)Diplomacy.drop(c,b,'embargo');e.end=W.time;e.how=how}if(how==='given'){this.stats.given++;const y=Math.round((W.time-q.at)/YEAR);this.tell(a,b,'After '+(y<2?'a year':y+' years')+' the '+a.name+' opened their markets to the '+b.name+' again. '+(q.aim==='hate'?'No one could say any more what it had been for.':'It had cost them more than it had brought.'),1)}},
  /* ---------- what is lost when a market closes, and the crisis that follows ---------- */
  losses(t){const M=t.mkt;if(!M||!M.im)return;const X=M.lost||{},seen={};
    for(const o of Supply.partners(t)){const sea=!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y);let c=Supply.cut(t,o,sea);const r=!sea&&Routes.get(t,o);if(!c&&r&&r.blk)c=r.blk;const P=this.parts(t,o);let d=0;const ks=[];for(const[k,s]of P){if(c||this.ban(o,t,k)){d+=s;ks.push(k)}}const w=c||(ks.length?this.ban(o,t,ks[0]):'');const now=X[o.id];if(!w){if(now)delete X[o.id];continue}seen[o.id]=1;if(!now){const s=c?this.buys(t,o):0;if(d>=.04||s>=.12)(M.lost||(M.lost=X))[o.id]={v:Math.round(Math.min(1,d)*1e3)/1e3,s:Math.round(s*1e3)/1e3,at:W.time,why:w,ks}}else{now.why=w;now.v*=.965;now.s=(now.s||0)*.95;if(d>now.v){now.v=d;now.ks=ks}}}
    /* those who are gone for good are forgotten within a year, like the rest after some three */
    for(const i in X)if(!seen[i]){X[i].v*=.92;if(!this.T(i)||X[i].v<.03)delete X[i]}else if(X[i].v<.02&&(X[i].s||0)<.03)delete X[i];if(M.lost&&!Object.keys(M.lost).length)delete M.lost},
  pain(t){const M=t.mkt,X=M&&M.lost;if(!X)return{l:0,p:0,o:0,ks:[]};let l=0,b=0;const ks=new Set();for(const i in X){l+=X[i].v;if(!b||X[i].v>X[b].v)b=i;for(const k of X[i].ks||[])ks.add(k)}let p=0;const days=Econ.days(t);for(const k of ks){if(/^(food|grain)$/.test(k)){p=Math.max(p,cl((3.4-days)/3));p=Math.max(p,cl(((M.p[k]||1)-1.25)*.8)*.7)}else p=Math.max(p,cl(((M.p[k]||1)/Math.max(.6,Math.min(1.4,M.av[k]||1))-1.15)*1.1)*Math.min(1,(COMM_ESS[k]||.05)*4.5))}return{l:Math.min(1,l),p,o:+b,ks:[...ks],why:b?X[b].why:''}},
  crisis(t){const c=t.ecri;if(!c&&!(t.mkt&&t.mkt.lost))return;const q=this.pain(t),sev=cl(q.l*.75+q.p*.55);
    if(!c){if(q.l>=.13&&q.p>=.22&&sev>=.24&&t.members.size>=14&&!(t.ecriT>W.time)){t.ecri={at:W.time,from:q.o,why:q.why,ks:q.ks.slice(0,3),s:sev,top:sev};this.stats.crises++;const o=this.T(q.o),ks=q.ks.slice(0,2).map(k=>TRADE_NAME[k]).join(' and ');this.tell(t,o,'Want came to '+t.camp.name+'. '+this.cap(ks)+' had come from '+(o?'the '+o.name:'others')+', and now '+q.why+'.',2)}return}
    c.s=c.s*.85+sev*.15;c.top=Math.max(c.top,c.s);const s=c.s,war=c.ks.some(k=>COMM_WAR.includes(k));Statecraft.mem(t,'commons',-.42*s);Statecraft.mem(t,'merchants',-.36*s);if(war)Statecraft.mem(t,'warriors',-.25*s);if(s>.45&&t.facActT)t.facActT-=DAY*s;
    if(s<.13&&W.time-c.at>DAY*3){const y=Math.round((W.time-c.at)/YEAR);t.ecri=null;t.ecriT=W.time+YEAR*2;if(c.top>.3)this.tell(t,0,'The want at '+t.camp.name+' was over'+(y>=1?' after '+(y===1?'a year':y+' years'):'')+': '+(q.l<.05?'goods came in again':'they had learned to do without')+'.',1)}},
  /* those who eat what others grow lay something by for the day the road is closed */
  reserve(t){const M=t.mkt,f=M.eco&&M.eco.fed||0,T=Statecraft.traits(t);t.resv=f>.18&&(t.era||1)>=3&&(t.treasury||0)>6&&(T.includes('wise')||f>.32)?1:0},
  /* ---------- the clock ---------- */
  daily(){this.D=null;this.sync();for(const t of Folk.tribes.values()){if(!t.mkt||!t.mkt.im||!Polity.settled(t))continue;this.losses(t);this.crisis(t);if(this.on(t)&&t.members.size>=12&&!(t.comN>W.time)){if(t.comN==null)t.comN=W.time+YEAR*Math.random()*.6;else this.think(t)}}
    if(++this.hf>=4){this.hf=0;this.survey();this.look();for(const t of Folk.tribes.values())if(t.mkt&&t.mkt.eco)this.reserve(t);for(const k in this.R)if(!this.T(this.R[k].a)||!this.T(this.R[k].b))delete this.R[k]}},
  /* ---------- a thought in the night ---------- */
  guess(t,o,k){if(!this.on(t)||!this.on(o))return{no:'they do not think in markets yet'};if(!Explore.met(t,o))return{no:'they have never met'};const r=this.rule(t,o)||{};
    if(k==='lift'){const e=Diplomacy.pact(t,o,'embargo');if(!e&&!r.t&&!r.ex)return{no:'nothing stands between their markets'};const g=this.griefs(t,o)[0];return{s:10+this.dep(t,o)*60+Statecraft.rel(t,o)*.3-(g?g[0]:0),m:{k:'lift'}}}
    if(k==='favour'&&(r.fav||this.fav(t,o)))return{no:'their traders come in free already'};if(k!=='favour'&&k!=='aid'&&(War.at(t,o)))return{no:'they are at war'};if(k==='embargo'&&Diplomacy.pact(t,o,'embargo'))return{no:'their markets are closed already'};if(k==='embargo'&&(t.allies&&t.allies[o.id]||t.overlord===o.id||o.overlord===t.id))return{no:'they are bound to each other'};if(k==='tariff'&&(r.t||this.fav(t,o)))return{no:r.t?'the duty is high already':'free entry was promised'};if(k==='aid'&&(t.treasury||0)<8)return{no:'the treasury is empty'};
    const m=this.weigh(t,o).find(m=>m.k===k),g=this.griefs(t,o)[0],v=Statecraft.rel(t,o);const w=m?m.w:k==='favour'?v*.3-4:k==='aid'?v*.2-2:-Math.max(4,v*.5)-this.dep(t,o)*60;return{s:w+9,m:m||{k,why:g?g[2]:k==='favour'?'good will':k==='aid'?'the wish to be listened to there':'of a dream their ruler had',aim:g?g[1]:'hate',x:g&&g[3]}}},
  whisper(t,o,k){if(Divine.energy<this.COST)return'Not enough divine energy ('+this.COST+' needed, '+Math.floor(Divine.energy)+' held).';const q=this.guess(t,o,k);if(q.no)return'It cannot be: '+q.no+'.';Divine.energy-=this.COST;const c=Folk.byId.get(t.chief),n=c?c.name:'The ruler';if(q.s<=0)return n+' woke, thought about it, and shook their head.';
    if(k==='lift'){for(const e of this.live())if(e.a===t.id&&e.b===o.id||e.a===o.id&&e.b===t.id){e.end=W.time;e.how='given'}Diplomacy.drop(t,o,'embargo');const r=this.rule(t,o);if(r){delete r.t;delete r.ex}this.tell(t,o,n+' of the '+t.name+' had a dream, and in the morning the gates stood open for the traders of the '+o.name+'.',1)}else this.act(t,o,q.m);return''},
  /* after loading: only what makes sense stays */
  mend(){const ob=o=>o&&typeof o==='object'&&!Array.isArray(o),num=v=>typeof v==='number'&&isFinite(v);this.D=null;if(!ob(this.R))this.R={};for(const k in this.R){const r=this.R[k];if(!ob(r)||!/^\d+:\d+$/.test(k)||!this.T(r.a)||!this.T(r.b)||k!==r.a+':'+r.b){delete this.R[k];continue}if(r.t&&!num(r.t.v))delete r.t;if(r.ex){if(!ob(r.ex))delete r.ex;else for(const q in r.ex)if(!TRADE_VAL[q]||!ob(r.ex[q]))delete r.ex[q]}if(r.fav&&!ob(r.fav))delete r.fav}
    this.B=Array.isArray(this.B)?this.B.filter(q=>ob(q)&&COMM_AIM[q.aim]&&num(q.at)):[];this.MO=Array.isArray(this.MO)?this.MO.filter(m=>ob(m)&&TRADE_VAL[m.k]&&this.T(m.t)&&num(m.sh)):[];if(!ob(this.RV))this.RV={};for(const k in this.RV)if(!ob(this.RV[k])||!num(this.RV[k].v)||!TRADE_VAL[this.RV[k].k])delete this.RV[k];if(!ob(this.stats))this.stats={};for(const k of['duty','bans','embargo','joined','yield','given','crises','mono','aid','wars','turned'])if(!num(this.stats[k]))this.stats[k]=0;for(const k of['said','hf','acc'])if(!num(this[k]))this[k]=0;
    for(const t of Folk.tribes.values()){if(t.duty!=null&&!num(t.duty))t.duty=0;t.duty=cl(t.duty||0,0,.4);if(t.comN!=null&&!num(t.comN))t.comN=null;for(const w of['noex','prot'])if(t[w]){if(!ob(t[w]))delete t[w];else for(const k in t[w])if(!TRADE_VAL[k]||!ob(t[w][k])||!num(t[w][k].at))delete t[w][k]}if(t.prot)for(const k in t.prot)if(!num(t.prot[k].v))delete t.prot[k];if(t.ecri&&(!ob(t.ecri)||!num(t.ecri.s)||!Array.isArray(t.ecri.ks)))t.ecri=null;if(t.low&&(!ob(t.low)||!TRADE_VAL[t.low.k]))t.low=null;if(t.cus&&(!ob(t.cus)||!num(t.cus.v)))delete t.cus;if(t.tpow&&!ob(t.tpow))t.tpow=null;const X=t.mkt&&t.mkt.lost;if(X){if(!ob(X))delete t.mkt.lost;else for(const i in X)if(!ob(X[i])||!num(X[i].v))delete X[i]}}},
};
SAVE_MODS.Commerce=[()=>Commerce,'off D COST'];
DV.on('worldReset',()=>Commerce.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||Commerce.off||Supply.off)return;Commerce.acc+=sd;if(Commerce.acc<DAY)return;Commerce.acc=0;Commerce.daily()});
/* ---------- where it meets the rest ---------- */
{/* the goods: what is kept back is not there for them */
 const S=Trade.spare;Trade.spare=function(t,o,k){return!Commerce.off&&Commerce.ban(t,o,k)?0:S.apply(this,arguments)};
 const A=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,o=T&&T.stage==='go'&&!T.pact&&Folk.tribes.get(T.to);if(o&&!Commerce.off){const w=Commerce.ban(o,t,T.k2)||Commerce.ban(t,o,T.k1);if(w){T.stage='back';T.ret=T.a1;T.a2=0;Commerce.stats.turned++;Folk.done(p);Folk.note(p,'Was turned away at the gate of '+o.camp.name+': '+w);return}}return A.apply(this,arguments)};
 const Q=Routes.done;Routes.done=function(t,o,k1,v1,k2,v2,sea,p){const r=Q.apply(this,arguments);if(t&&o&&!Commerce.off)Commerce.take(t,o,k1,v1,k2,v2,p);return r};
 const D=Diplomacy.trade;Diplomacy.trade=function(t,o){const v=D.apply(this,arguments);if(!v||Commerce.off)return v;return v*Math.max(.3,1-(Commerce.rate(o,t)+Commerce.rate(t,o))*.95)*(Commerce.fav(o,t)?1.08:1)};
 const C=Supply.cost;Supply.cost=function(t,o){return C.apply(this,arguments)+(Commerce.off?0:(Commerce.rate(t,o)+Commerce.rate(o,t))*.5)};
 const M=Market.deal;Market.deal=function(t,o,k){const v=M.apply(this,arguments);return Commerce.off||!(Commerce.MO.length||t.low||o.low)?v:v*Commerce.mark(t,o,k)};
 const P=Supply.prices;Supply.prices=function(t,M){const r=P.apply(this,arguments);if(!Commerce.off&&t.resv)M.re.grain=Math.max(M.re.grain||0,+(t.members.size*.9).toFixed(1));return r};
 /* how the peoples see each other */
 const W0=Relate.weigh;Relate.weigh=function(a,b){const F=W0.apply(this,arguments);if(Commerce.off)return F;const add=(k,v,s)=>{if(isFinite(v)&&Math.abs(v)>=.6)F.push([k,Math.round(v*10)/10,s])},d=Commerce.dep(a,b),r=Commerce.rule(b,a);if(d>.03)add('depend',Math.min(9,d*30),'we live by what comes from them');
   for(const m of Commerce.MO)if(m.t===b.id&&!Commerce.fav(b,a)&&Supply.share(a,m.k,b.id)>.25){const T=Statecraft.traits(b);add('dear',T.includes('just')||T.includes('generous')?-1.5:T.includes('greedy')?-7:-4,'they ask what they like for their '+TRADE_NAME[m.k]);break}
   if(r){if(r.t||r.ex)add('barred',-(r.t?6:0)-(r.ex?6:0),r.ex?'they refuse to sell us '+TRADE_NAME[Object.keys(r.ex)[0]]:'their heavy duty on our goods');if(r.fav)add('favour',6,'our traders come in free')}const q=Commerce.rival(a,b);if(q&&q.v>1.5)add('rivals',-Math.min(8,q.v*.45),'they sell '+TRADE_NAME[q.k]+' to our customers');return F};
 /* who feeds them is listened to */
 const J=Diplomacy.judge;Diplomacy.judge=function(o,t,k){const j=J.apply(this,arguments);if(Commerce.off||k==='gift')return j;const d=Commerce.dep(o,t),u=t.ecri&&k==='join'?0:Math.min(18,d*48)+(t.tpow?2:0);if(u>.8){j.s+=u;if(j.s>=0&&(!j.why||Math.abs(j.why[0])<u))j.why=[u,'they lived by the trade with the '+t.name]}return j};
 /* no one burns the barn he eats from; but a closed market can be a reason */
 const V=War.motive;War.motive=function(a,b){const m=V.apply(this,arguments);if(!m||Commerce.off||m.goal==='freedom')return m;const d=Commerce.dep(a,b),l=a.mkt&&a.mkt.lost&&a.mkt.lost[b.id],own=l&&(Commerce.B.some(q=>!q.end&&q.a===b.id&&q.b===a.id)||(Commerce.rule(b,a)||{}).ex);if(own&&l.v>.06){m.score+=Math.min(24,l.v*60)+(a.ecri&&a.ecri.from===b.id?8:0);if(m.goal==='raid')m.goal='market'}else if(d>.05)m.score-=Math.min(20,d*50);return m};
 const G=War.power;War.power=function(t){const v=G.apply(this,arguments);return!Commerce.off&&t&&t.ecri?v*(1-.16*t.ecri.s*(t.ecri.ks.some(k=>COMM_WAR.includes(k)||/food|grain/.test(k))?1:.4)):v};
 const X=War.peace;War.peace=function(w,a,b,end){const r=X.apply(this,arguments);if(!Commerce.off&&w.goal==='market'&&end==='won'&&a&&b){Commerce.stats.wars++;Diplomacy.drop(a,b,'embargo');const q=Commerce.mk(b,a);delete q.t;delete q.ex;q.fav={at:W.time,why:'the peace demanded it'};Commerce.tell(a,b,'The peace opened the markets of the '+b.name+' to the '+a.name+', free of any duty.',2)}return r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);const m=()=>{try{Commerce.mend()}catch(e){console.warn('Commerce.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}

;
