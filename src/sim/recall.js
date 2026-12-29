/* ---- src/sim/recall.js ---- */
'use strict';
/* ===== How peoples remember: one record, many memories (Phase 10.7) =====
   The chronicle with the files of the historian is the record: what happened. Nothing here ever writes into it. What lives here is what each
   people makes of it, in layers:
     the record        Chronicle / Historian, by its number (m.e)
     the people        M[people]: [{e, v view (RC_VIEWS), f the people it is told of, s how alive (0..1), src own | kin | heard | dug, fr from whom,
                       d how far it has drifted from what was first told, x how many times as many dead as there were, h the hero it is told of,
                       at when they took it up, w0 weight, tl last told, lv the lord who made them tell it so, was the view before}]
     their culture     songs and books made of it (Letters: w.ev), the day kept for it (Legacy: t.cmm), read from there
     their faith       m.g {k, g god, r faith}: a punishment, a test, a gift, a sign. When the faith changes it is read anew (g0: how it was read before)
     each person       voices(): the living who were there, with what they themselves remember (Psyche: p.mem) or how they see it by nature
     hearsay           what traders, travellers and songs carry from people to people: it drifts on the way, the more the less they understand each other
   A memory fades: slowly while people live who saw it, while it is written, sung or kept as a day, and while someone tells it at the fire; else
   within two or three generations, great things later. While it is not written it drifts: the dead become more, another hero steps in.
   What it does: how a people feels about another (Relate 'tales'), long after wrongs have cooled; two who tell the same thing against each other;
   subjects who remember their freedom; a lord who has it told his way, and what comes back when he is gone; friends whose scribes sit down together
   and find that both were wrong; songs and books made of what is remembered.
   Recall.off=1: nothing of this acts. */
Object.assign(HIST_TYPES,{retold:{n:'An old story is told anew',g:'works',c:'#c79ac0'}});Object.assign(HIST_BASE,{retold:9});
Object.assign(HIST_WHY,{retell:(p,n)=>'they had told it otherwise until then',atpeace:p=>'they had been friends for a long time',lordsay:p=>'the '+p+' ruled over them',nolord:p=>'the '+p+' did not rule over them any more'});
const Recall={
  off:0,M:{},D:{},V:{},seen:0,wait:[],acc:0,yr:0,stats:{taken:0,heard:0,lost:0,retold:0,reread:0,wrong:0,put:0,back:0,dug:0},
  reset(){this.M={};this.D={};this.V={};this.seen=0;this.wait=[];this.acc=0;this.yr=0;this.stats={taken:0,heard:0,lost:0,retold:0,reread:0,wrong:0,put:0,back:0,dug:0}},
  T(i){return Folk.tribes.get(+i)},any(i){return i?Historian.any(i):null},ev(m){return m&&Historian.get(m.e)||null},
  of(t){return this.M[t.id]||(this.M[t.id]=[])},get(t,e){const i=typeof e==='number'?e:e.id;return(this.M[t.id]||[]).find(m=>m.e===i)||null},
  cap(t){return 14+((t.knows||{}).writing?6:0)+(t.libB?6:0)},
  /* ---------- the part a people had in it ---------- */
  war(e){const s=e.h&&e.h.s.find(q=>q[0]==='war');return s?Annals.war(s[1]):null},
  divine(e){return!!(e.h&&(e.h.ty==='divine'||e.h.s.some(q=>q[0]==='god')))},
  side(e,i){const P=e.h?e.h.P:[],k=P.findIndex(q=>q[0]===i);if(k<0)return'';const r=P[k][1];if(e.h.ty==='rebellion')return k===0?'s':this.rebel(e)===i?'n':'t';if(r==='b')return k===0?'a':k===1?'b':'t';return r||'s'},
  /* who rose and went their own way in a rising, and from whom */
  rebel(e){const P=e.h.P,o=P[0]&&P[0][0];for(const[i]of P){const t=this.any(i);if(i!==o&&t&&t.parent===o&&Math.abs((t.founded||0)-e.at)<YEAR*.6)return i}return 0},
  won(e,i){const h=e.h,R=this.war(e),w=h.win||(R&&R.res==='won'?R.a:R&&R.res==='lost'?R.b:0),l=h.lose||(R&&R.res==='won'?R.b:R&&R.res==='lost'?R.a:0);return w===i?'win':l===i?'lose':'draw'},
  foe(e,i){const W1=this.war(e);if(W1&&(W1.a===i||W1.b===i))return W1.a===i?W1.b:W1.a;const P=e.h?e.h.P:[],r=this.side(e,i);const q=P.find(q=>q[0]!==i&&q[1]!=='t'&&q[1]!==r)||P.find(q=>q[0]!==i&&q[1]!=='t');return q?q[0]:0},
  dead(e,i){const R=this.war(e);if(R&&R.dead)return R.a===i?R.dead[0]:R.b===i?R.dead[1]:R.dead[0]+R.dead[1];const n=e.h.now||{};return Math.max(n.dead||0,n.starved||0)},
  /* what lies near to them when they make up their minds */
  mind(t,e,own){const F=t.faith,r=this.side(e,t.id),u=t.under,ty=e.h.ty;return{side:r,R:(typeof Statecraft!=='undefined'?Statecraft.traits(t):t.rulerTraits)||[],n:t.members.size,dead:this.dead(e,t.id),god:F&&F.gods.length?cl((F.dev||0)*(Faith.has(t,'fate')||Faith.has(t,'dust')?.4:1),0,1):0,poor:cl(((t.content==null?.6:t.content)<.5?1.2-(t.content||0)*1.6:.15)+(e.h.Y.some(q=>/^(tax|graft|unequal|bread)$/.test(q[0]))?.7:0),0,2),
      robbed:e.h.Y.some(q=>/^(looted|cut)$/.test(q[0]))||e.h.Y.some(q=>q[3]&&((this.ev({e:q[3]})||{}).h||{}).ty==='war')?1:0,under:!!(u||t.overlord),res:u?u.res||0:.5,shut:Faith.has(t,'closed'),newRule:!!((t.rulers||[]).length&&t.rulers[t.rulers.length-1].from>e.at),feud:!!(e.h.P.some(q=>q[0]!==t.id&&((t.feud||{})[q[0]]||((this.any(q[0])||{}).feud||{})[t.id]))),f:0,near:0,lost:/^(fall|decline|famine|breakup|wane|civil_war)$/.test(ty)?1:0,own}},
  /* the one a misfortune or a deed is laid at */
  whom(t,e,mi){const f=this.foe(e,t.id),ty=e.h.ty;if(ty==='rebellion'){const o=e.h.P[0]&&e.h.P[0][0],n=this.rebel(e);return n===t.id?o:o===t.id?n:0}if(/^(war|battle|siege|civil_war|conquest|vassal|freed|betrayal|alliance|treaty|help|parted|embargo|founding|split|breakup)$/.test(ty))return f;
    if(ty==='epidemic'){const P=e.h.P.map(q=>q[0]);let b=0,bs=0;for(const o of Folk.tribes.values()){if(o===t||(t.contact||{})[o.id]==null)continue;const v=Statecraft.rel(t,o),s=(P.includes(o.id)?1:0)+(v<0?-v/60:0)+(o.cul!==t.cul?.3:0)-War.dist(t,o)/160;if(s>bs){bs=s;b=o.id}}return b}
    if(/^(famine|want)$/.test(ty)&&mi.robbed){for(const q of e.h.Y){const w=q[3]&&this.ev({e:q[3]});if(w&&w.h&&w.h.ty==='war'){const o=this.foe(w,t.id);if(o)return o}}const w=Historian.files(t,['war'],2)[0];if(w)return this.foe(w,t.id)}return 0},
  set(ty,r,e,t,own){if(!own)return RC_SETS.heard['*'];const S=RC_SETS[ty]||RC_SETS['*'];if(S.win){if(r==='t')return S.t;return S[this.won(e,t.id)]}return S[r]||S['*']||RC_SETS['*']['*']},
  view(t,e,own,not){const mi=this.mind(t,e,own),f=this.whom(t,e,mi);mi.f=f;if(!own){const a=e.h.P[0]&&this.T(e.h.P[0][0]);mi.near=/^(war|conquest|vassal|siege|betrayal)$/.test(e.h.ty)&&a&&a!==t&&War.dist(a,t)<70&&Statecraft.rel(t,a)<12?1:0;if(mi.near)mi.f=a.id}
    /* a deed of the god that they read already (influence.js) is read here in the same way */
    const g=this.divine(e)&&WorldMemory.list.find(m=>m.src==='divine'&&e.h.s.some(q=>q[0]==='god'&&q[1]===m.ref)),rd=g&&g.reads[t.id];if(own&&rd&&not!=='heaven'&&/unseen|trial|god|test|blame/.test(rd))return{v:'heaven',f:0};
    const L=this.set(e.h.ty,mi.side,e,t,own).map(([k,w])=>[k,k===not?0:Math.max(0,w(mi))]);let s=L.reduce((a,q)=>a+q[1],0),x=Math.random()*s,v=L[0][0];if(!(s>0))v=not&&L.length===1?not:own?'plain':'news';else for(const q of L)if((x-=q[1])<=0){v=q[0];break}
    return{v,f:mi.f}},
  /* ---------- the reading of the faith ---------- */
  sacred(t,e,m){const F=t.faith;if(!F||!F.gods.length||(F.dev||0)<.28)return null;const ty=e.h.ty,D=/disaster|climate/.test(ty)&&/flood|rain|storm|sea/i.test(e.text)?'water|storm|rain|sea':/fire|volcan|erupt/i.test(e.text)?'fire|mountain|sun':/famine|want|drought/i.test(ty+e.text)?'earth|harvest|rain|sun':/war|conquest|freed|battle/.test(ty)?'war|hunt|sky':/passing|epidemic/.test(ty)?'death':'',g=D&&F.gods.find(g=>new RegExp(D).test(g.dom||''))||Faith.chief(t);
    let k='';if(/^(famine|epidemic|disaster|climate|want|fall|divine)$/.test(ty)||/^(war|battle|siege|conquest|vassal)$/.test(ty)&&(this.won(e,t.id)==='lose'||this.side(e,t.id)==='v'))k=m.v==='heaven'||Math.random()<.5?'punish':'test';else if(/^(war|freed|battle|siege|discovery|help|united|reunited|town|growth)$/.test(ty))k=/war|battle|siege/.test(ty)&&this.won(e,t.id)!=='win'?'':'gift';else if(/^(founding|migration|land_found|holy|faith|prophet|settled|split|exodus)$/.test(ty))k='sign';else if(ty==='passing')k='call';
    return k&&g?{k,g:g.name,r:F.rid||0}:null},
  /* ---------- a people takes something up into its memory ---------- */
  take(t,e,o){o=o||{};if(this.off||!t||!t.members.size||!e||!e.h)return null;const L=this.of(t);let m=L.find(m=>m.e===e.id);const own=e.t.includes(t.id)&&!o.fr||o.src==='kin';if(m&&(m.src!=='heard'||!own&&o.src!=='dug'))return m;
    const w=e.h.w||0;if(m)L.splice(L.indexOf(m),1);m={e:e.id,v:'plain',f:0,s:Math.round((own?.42+Math.min(.55,w/110):.3+Math.min(.35,w/160))*(o.k||1)*1000)/1000,src:o.src||(own?'own':'heard'),fr:o.fr||0,d:o.d||0,x:o.x||1,h:0,at:W.time,w0:w,tl:0};
    if(o.m){m.v=o.m.v;m.f=o.m.f;m.h=o.m.h;m.was=o.m.was;if(m.src==='kin'&&o.m.g)m.g=Object.assign({},o.m.g)}else{const q=this.view(t,e,own);m.v=q.v;m.f=q.f;if(e.p.length&&/^(passing|discovery|war|battle|siege|prophet|holy|work|coup|dynasty|freed|united|rebellion)$/.test(e.h.ty)){const p=e.p.find(i=>{const q=Folk.byId.get(i)||Folk.past.get(i);return q&&q.name});m.h=p||0}}
    if(own&&!m.g){const g=this.sacred(t,e,m);if(g){m.g=g;if(m.v==='heaven'&&t.faith)t.faith.dev=Math.min(1,t.faith.dev+.02)}}
    L.push(m);if(L.length>this.cap(t))this.drop(t,L.slice().sort((a,b)=>this.worth(a)-this.worth(b))[0]);this.stats[m.src==='heard'?'heard':m.src==='dug'?'dug':'taken']++;return m},
  worth(m){return m.s*(.4+m.w0/70)*(m.src==='heard'?.55:1)},
  drop(t,m){const L=this.of(t),i=L.indexOf(m);if(i>=0){L.splice(i,1);this.stats.lost++}},
  /* a thing is remembered once it can be seen what it was: a war when it is over, the rest after a season */
  ripe(e){return e.h.end||W.time-e.at>YEAR*(/^(war|civil_war|famine|epidemic)$/.test(e.h.ty)?4:.25)},
  look(){const C=Chronicle.list;if(!C.length)return;for(let i=C.length-1;i>=0&&C[i].id>this.seen;i--)if(W.time-C[i].at<YEAR*6)this.wait.push(C[i].id);this.seen=C[C.length-1].id;if(this.wait.length>400)this.wait=this.wait.slice(-400);
    const K=[];for(const i of this.wait){const e=Chronicle.get(i);if(!e||e.of)continue;if(!e.h){if(W.time-e.at<DAY*3)K.push(i);continue}if(!this.ripe(e)){K.push(i);continue}if(e.h.w<12||/^(retold|memorial|ruin|route|lost|contact)$/.test(e.h.ty))continue;for(const id of e.t){const t=this.T(id);if(t)this.take(t,e)}}this.wait=K},
  /* ---------- the year of a memory ---------- */
  songs(t,e){return Letters.list.filter(w=>w.ev===e&&w.known[t.id])},
  written(t,m){return Letters.list.find(w=>w.ev===m.e&&w.written&&w.known[t.id])||null},
  day(t,m){return Legacy.days(t).find(d=>d.e===m.e)||null},
  saw(t,e){const y=(W.time-e.at)/YEAR,L=[];for(const id of t.members){const p=Folk.byId.get(id);if(p&&!p.dead&&p.age-y>=5&&!(p.joinT>e.at))L.push(p)}return L},
  age(t){const L=this.of(t);if(!L.length)return;let old=0,el=0;for(const id of t.members){const p=Folk.byId.get(id);if(!p)continue;if(p.age>old)old=p.age;if(p.role==='elder')el++}
    for(const m of L.slice()){const e=this.ev(m);if(!e||!e.h){this.drop(t,m);continue}const y=(W.time-e.at)/YEAR,bk=this.written(t,m),day=this.day(t,m),sg=bk?1:this.songs(t,m.e).length,live=m.src==='own'&&old-y>=5;let r=m.src==='heard'?.07:.045;r/=1+m.w0/45;if(live)r*=.35;if(bk)r*=.3;else if(sg)r*=.6;if(day)r*=.4;if(m.tl&&W.time-m.tl<YEAR*2)r*=.6;if(!el&&!live&&!bk)r*=1.5;if(m.lv)r*=1.2;m.s=Math.round((m.s-r)*1000)/1000;
      if(m.s<.07){this.drop(t,m);continue}
      if(!bk&&!live){m.d=Math.round((m.d+.02+Math.random()*.03)*1000)/1000;if(this.dead(e,t.id)>1&&Math.random()<.25)m.x=Math.min(6,Math.round(m.x*(1.08+Math.random()*.2)*100)/100);if(m.d>.8&&m.h&&!m.hs&&Math.random()<.04)this.hero(t,m,e)}
      else if(bk&&m.d>0&&W.time-m.at>YEAR){/* whoever can read it finds the numbers again */m.d=Math.max(0,m.d-.1);m.x=Math.max(1,Math.round((m.x-(m.x-1)*.4)*100)/100);if(m.hs&&Math.random()<.2){m.h=m.hs;m.hs=0}}
      if(m.g&&t.faith&&t.faith.rid&&m.g.r!==t.faith.rid&&t.faith.gods.length&&Math.random()<.3){const g=this.sacred(t,e,m);if(g&&g.g!==m.g.g){g.g0=m.g.g;g.at=W.time;m.g=g;this.stats.reread++}else if(g)m.g.r=t.faith.rid}
      this.turn(t,m,e,y)}},
  /* another is put in the place of the one who did it: the best known of the time */
  hero(t,m,e){let b=null;for(const f of Figures.L.values())if(f.t===t.id&&f.id!==m.h&&f.rem>.3&&(f.b==null||f.b<e.at)&&(!b||f.E*f.rem>b.E*b.rem))b=f;if(!b)return;m.hs=m.h;m.h=b.id;this.stats.wrong++},
  /* it can come to be told otherwise */
  turn(t,m,e,y){const o=m.f&&this.T(m.f),V=RC_VIEWS[m.v],big=m.w0>=22;if(!V)return;const say=(o2,s,Y)=>{this.stats.retold++;if(big&&W.time-(t.rtT||-1e9)>YEAR*12){t.rtT=W.time;Historian.file('retold',{key:'rt:'+t.id+':'+m.e+':'+Math.floor(W.time),P:[[t.id,'s'],...(o2?[[o2.id,'t']]:[])],t,k:'culture',imp:2,text:s,Y})}},nm=this.name(e);
    const u=t.under&&t.under.by||t.overlord||0;
    if(u&&o&&u===o.id&&V.r<-.2&&!m.lv&&(o.knows||{}).writing&&Math.random()<.05+.08*(t.under?t.under.int||0:0)){m.was=m.v;m.v='order';m.lv=u;this.stats.put++;say(o,'In the land of the '+t.name+' '+nm+' is told now as the '+o.name+' want it told.',[['lordsay',.9,1,0,o.name],['retell',.4,1,m.e]]);return}
    if(m.lv&&u!==m.lv){if(Math.random()<.3){const l=this.any(m.lv);m.v=m.was||'yoke';m.was=0;m.lv=0;m.s=Math.min(1,m.s+.1);this.stats.back++;say(l&&!l.gone?l:null,'The '+t.name+' tell again of '+nm+' as their elders told it.',[['nolord',.9,1,0,l?l.name:'lord'],['retell',.4,1,m.e]])}return}
    if(!o||m.v==='both'||y<8)return;const v=Statecraft.rel(t,o);
    if(V.r<-.2&&v>28){const n=this.get(o,m.e),wr=(t.knows||{}).writing&&(o.knows||{}).writing;if(Math.random()<(wr?.09:.03)){m.v='both';if(n&&n.f===t.id&&(RC_VIEWS[n.v]||{}).r<0)n.v='both';Diplomacy.remember(t,o,'sat down with us over the old story',4);Diplomacy.remember(o,t,'sat down with us over the old story',4);say(o,(wr?'Scribes of the '+t.name+' and the '+o.name+' laid their books side by side. Of ':'Old people of the '+t.name+' and the '+o.name+' sat down together. Of ')+nm+' both peoples say now that neither was in the right.',[['atpeace',.8,1,0],['retell',.4,1,m.e]])}}
    else if(V.r>.2&&v<-30&&Math.random()<.12){m.v='dim';m.s=Math.max(.08,m.s-.1);this.stats.retold++}},
  /* ---------- told, sung and carried ---------- */
  pick(t,f){const L=this.of(t).filter(m=>!f||f(m));return L.length?Doings.weigh(L,m=>.05+m.s*(.5+m.w0/60)):null},
  tell(t,p){const m=this.pick(t);if(!m)return null;m.tl=W.time;m.s=Math.min(1,Math.round((m.s+.012)*1000)/1000);if(p&&Math.random()<.2)Folk.note(p,'Told at the fire of '+this.name(this.ev(m)||{text:'old times'}));return m},
  /* one thing goes from one people to another */
  pass(a,b,k){if(this.off||!a||!b||a===b)return null;const m=this.pick(a,m=>m.w0>=16&&m.s>.2&&m.e&&m.fr!==b.id);if(!m)return null;const e=this.ev(m);if(!e||!e.h)return null;const h=this.get(b,e);if(e.t.includes(b.id)){return null}
    const un=cl(Exchange.knows(b,a)),d=Math.round((m.d+.15+(1-un)*.45)*100)/100,x=Math.min(6,Math.round(m.x*(1+Math.random()*(.2+(1-un)*.6))*100)/100);
    if(h){if(h.src==='heard'&&h.fr!==a.id&&!h.b&&(RC_VIEWS[m.v]||{}).r!==(RC_VIEWS[h.v]||{}).r){h.b={v:m.v,f:m.f,fr:a.id};if(d<h.d){h.d=d;h.x=x}}h.s=Math.min(.9,h.s+.05);return h}
    /* they do not believe everything of a friend */
    const own=m.src==='own'||m.src==='kin',o=m.f&&this.T(m.f),r=RC_VIEWS[m.v]?RC_VIEWS[m.v].r:0,keep=own&&o&&o!==b&&r<-.2&&Statecraft.rel(b,o)<18&&Statecraft.rel(b,a)>-10;const n=this.take(b,e,{fr:a.id,d,x,k:k||1,src:'heard'});if(n&&keep&&n.v!=='dread'){n.v='dread';n.f=m.f}if(n&&own&&o===b)n.v='news';if(n&&m.h)n.h=m.h;return n},
  /* ---------- what it does to how they feel about each other ---------- */
  feel(t){const V={},now=W.time;for(const m of this.of(t)){const R=RC_VIEWS[m.v],e=this.ev(m);if(!R||!R.r||!m.f||!e)continue;const o=this.T(m.f);if(!o||o===t)continue;/* fresh wrongs are counted by diplomacy.js: this is what stays when they have cooled */const y=(now-e.at)/YEAR,k=R.r*m.s*Math.min(1.1,.25+m.w0/50)*(m.src==='heard'?.5:1)*cl(.15+y/14,0,1)*15,q=V[o.id]||(V[o.id]={v:0,m:0,b:0,c:0});q.v+=k;if(Math.abs(k)>q.b){q.b=Math.abs(k);q.m=m.e}
      const n=this.get(o,m.e),Rn=n&&RC_VIEWS[n.v];if(n&&n.f===t.id&&Rn&&Rn.r<-.1&&R.r<-.1&&y>5)q.c+=Math.min(m.s,n.s)*3}
    for(const i in V){const q=V[i];q.v=Math.round(cl(q.v-q.c,-13,9)*10)/10;q.c=Math.round(q.c*10)/10;if(Math.abs(q.v)<.6)delete V[i]}this.V[t.id]=V;return V},
  word(t,o){const q=(this.V[t.id]||{})[o.id],m=q&&this.get(t,q.m);return m&&RC_VIEWS[m.v].short?RC_VIEWS[m.v].short(o)+(q.c>=1?', and the others tell it the other way round':''):''},
  /* ---------- in words ---------- */
  name(e){let n=Historian.name(e).replace(/ \(year -?\d+\)$/,'').replace(/^"(.*)"$/,'$1').replace(/[.\s]+$/,'');return n.length>70&&e.h?(HIST_TYPES[e.h.ty].n.toLowerCase()+(e.x!=null?' '+WorldEvents.place(e.x,e.y):'')):n},
  count(n,u){const w=u?'us':'them';return n<=1?'':n<8?'a handful of '+w+' died':n<14?'more than ten of '+w+' died':n<26?'twenty and more of '+w+' died':n<45?'more than thirty of '+w+' died':n<80?'more than fifty of '+w+' died':n<140?'a hundred of '+w+' died':u?'we died in hundreds':'they died in hundreds'},
  when(e){const y=(W.time-e.at)/YEAR;return y<4?'A few years ago':y<18?'When the grown ones were children':y<40?'In our parents’ time':y<70?'In our grandparents’ time':y<150?'Long ago':'In the old days, which nobody can count'},
  who(i){const p=i&&(Folk.byId.get(i)||Folk.past.get(i)||Figures.L.get(i));return p?p.name:''},
  ctx(t,m,e){const o=this.any(m.f);return{o:o?o.name:'strangers',w:/^disaster$/.test(e.h.ty)?this.name(e).replace(/ (in|at|near|by|over) the .*$/,'').replace(/:.*$/,''):RC_WHAT[e.h.ty]||'it',h:this.who(m.h)}},
  told(t,m){const e=this.ev(m);if(!e||!e.h)return null;const V=RC_VIEWS[m.v]||RC_VIEWS.plain,c=this.ctx(t,m,e),own=m.src!=='heard'&&m.src!=='dug',n=Math.round(this.dead(e,own?t.id:0)*m.x),k=/^(war|battle|siege|famine|epidemic|disaster|civil_war|rebellion|divine|conquest)$/.test(e.h.ty)?this.count(n,own):'';const s=[];if(own&&V.s!==RC_VIEWS.plain.s)s.push(this.when(e)+'. '+V.s(c));else{const a=this.any(e.h.P[0]&&e.h.P[0][0]);s.push(this.when(e)+': '+(own||!a||!/^(famine|want|epidemic|disaster|climate)$/.test(e.h.ty)?this.name(e):c.w+' came over the '+a.name).replace(/^./,q=>q.toUpperCase())+'. '+V.s(c))}
    if(k)s.push(k.charAt(0).toUpperCase()+k.slice(1)+'.');if(m.h&&c.h&&!/great|small/.test(m.v)&&own)s.push('It was in the days of '+c.h+'.');return s.join(' ')},
  /* where the memory parts from the record: each sentence is measured against it */
  differ(t,m){const e=this.ev(m),L=[];if(!e||!e.h)return L;const V=RC_VIEWS[m.v],own=m.src!=='heard'&&m.src!=='dug',r=this.dead(e,own?t.id:0),n=Math.round(r*m.x);if(V&&V.x){const s=V.x(m,e,t);if(s)L.push(s)}if(r>0&&m.x>=1.5&&this.count(n)!==this.count(r))L.push('The record counts '+r+' dead, not '+n+'.');if(m.hs)L.push('The record knows '+(this.who(m.hs)||'another')+' in it, not '+(this.who(m.h)||'this one')+'.');if(m.b)L.push('The '+((this.any(m.b.fr)||{}).name||'others')+' tell it otherwise.');return L},
  far(t,m){const n=this.differ(t,m).length;return n>=2||m.d>1.2?'far from the record':n||m.d>.5?'not quite as it was':'much as it was'},
  /* the living who were there, in their own words */
  voices(t,e,n){const y=(W.time-e.at)/YEAR,L=this.saw(t,e).sort((a,b)=>b.age-a.age||a.id-b.id).slice(0,n||3);return L.map(p=>{const a=Math.floor(p.age-y),q=(p.mem||[]).filter(x=>Math.abs(x.at-e.at)<YEAR*.6||e.h.end&&x.at>=e.at&&x.at<=e.h.end+DAY).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))[0];let s='';if(!q){let k='child';if(a>=12){let b=-1;for(const j of['temper','curiosity','spirit','loyalty','greed'])if((p.trait[j]||0)>b){b=p.trait[j]||0;k=j}}s=RC_SAY[k][(p.id+e.id)%2]}return{p,age:a,mem:q?q.text:'',v:q?q.v:0,s}})},
  /* every people that still knows of it */
  all(e){const L=[];for(const t of Folk.tribes.values()){const m=this.get(t,e);if(m)L.push([t,m])}return L.sort((a,b)=>b[1].s-a[1].s)},
  /* ---------- the days and years ---------- */
  daily(){if(!this.seen)this.old();this.look()},
  yearly(t){this.age(t);this.feel(t);const u=t.under;if(u){/* subjects who remember their freedom */let k=0;for(const m of this.of(t))if(m.f===u.by&&/^(yoke|wronged|unbeaten)$/.test(m.v))k=Math.max(k,m.s);if(k>.3&&u.res!=null)u.res=Math.min(1,u.res+.012*k);else if(this.of(t).some(m=>m.lv===u.by))u.res=Math.max(0,u.res-.01)}},
  /* an older world: what the record holds of the last eighty years, for those who were in it */
  old(){const C=Chronicle.list;if(!C.length)return;const L=C.filter(e=>e.h&&!e.of&&e.h.w>=16&&W.time-e.at<YEAR*80&&this.ripe(e)&&e.h.ty!=='memorial').sort((a,b)=>b.h.w-a.h.w);for(const t of Folk.tribes.values()){let n=0;for(const e of L)if(e.t.includes(t.id)&&n<12){const m=this.take(t,e);if(m){n++;const y=(W.time-e.at)/YEAR;m.s=Math.max(.1,Math.round((m.s-y*.02/(1+m.w0/45))*1000)/1000);if(y>40){m.d=Math.round((y-40)*.02*100)/100}m.at=e.at}}this.feel(t)}this.seen=C[C.length-1].id},
  /* a people is gone: what it told is kept for the books, and those who took its people in keep the greatest of it */
  gone(t){const L=this.M[t.id];if(!L)return;const B=L.slice().sort((a,b)=>this.worth(b)-this.worth(a));if(B.length)this.D[t.id]={name:t.name,L:B.slice(0,4)};delete this.M[t.id];delete this.V[t.id];const K=Object.keys(this.D);if(K.length>90)delete this.D[K[0]];const c={};for(const p of Folk.list)if(!p.dead&&p.fromT===t.id&&p.tribe)c[p.tribe]=(c[p.tribe]||0)+1;const to=Object.entries(c).sort((a,b)=>b[1]-a[1])[0],o=to&&to[1]>=3&&this.T(to[0]);if(o)for(const m of B.slice(0,3)){const e=this.ev(m);if(e&&!this.get(o,e))this.take(o,e,{src:'kin',fr:t.id,m,d:m.d,x:m.x,k:.7})}},
  mend(){const ob=o=>o&&typeof o==='object'&&!Array.isArray(o),num=v=>typeof v==='number'&&isFinite(v);for(const k of['M','D','V'])if(!ob(this[k]))this[k]={};for(const i in this.M){if(!Folk.tribes.has(+i)||!Array.isArray(this.M[i])){delete this.M[i];continue}this.M[i]=this.M[i].filter(m=>ob(m)&&num(m.e)&&RC_VIEWS[m.v]&&num(m.s)&&Chronicle.get(m.e));for(const m of this.M[i]){for(const k of['f','fr','d','h','at','w0','tl'])if(!num(m[k]))m[k]=0;if(!num(m.x)||m.x<1)m.x=1;if(!/^(own|kin|heard|dug)$/.test(m.src))m.src='heard';if(m.g&&!RC_FAITH[m.g.k])delete m.g}}
    for(const i in this.D){const d=this.D[i];if(!ob(d)||!Array.isArray(d.L))delete this.D[i];else d.L=d.L.filter(m=>ob(m)&&RC_VIEWS[m.v]&&num(m.e))}for(const i in this.V)if(!Folk.tribes.has(+i)||!ob(this.V[i]))delete this.V[i];if(!Array.isArray(this.wait))this.wait=[];this.wait=this.wait.filter(num);if(!num(this.seen))this.seen=0;if(!ob(this.stats))this.stats={};for(const k of['taken','heard','lost','retold','reread','wrong','put','back','dug'])if(!num(this.stats[k]))this.stats[k]=0},
};
SAVE_MODS.Recall=[()=>Recall,'off'];
DV.on('worldReset',()=>Recall.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||Recall.off)return;Recall.acc+=sd;if(Recall.acc<DAY)return;Recall.acc=0;try{Recall.daily();const y=Folk.year();if(Recall.yr!==y){const f=!Recall.yr;Recall.yr=y;for(const i in Recall.M)if(!Folk.tribes.has(+i)){const t=Recall.any(i);if(t)Recall.gone(t);else delete Recall.M[i]}if(!f)Turns.go('recall',[...Folk.tribes.values()],DAY*8,t=>Recall.yearly(t))}}catch(e){console.error('Recall',e)}});
/* those who part take the memory of home with them */
DV.on('tribeFounded',t=>{if(Recall.off||!t||!t.parent)return;const P=Recall.M[t.parent];if(!P)return;for(const m of P.slice()){const e=Recall.ev(m);if(e&&!Recall.get(t,e))Recall.take(t,e,{src:m.src==='heard'?'heard':'kin',fr:m.src==='heard'?m.fr:t.parent,m,d:m.d,x:m.x,k:.9})}});
{const R=Recall,safe=f=>{try{f()}catch(e){console.error('Recall',e)}};
 const F0=Relate.weigh;Relate.weigh=function(a,b){const F=F0.apply(this,arguments);if(R.off)return F;const q=(R.V[a.id]||{})[b.id];if(q&&Math.abs(q.v)>=.6){const s=R.word(a,b)||'what the old people tell of them';F.push(['tales',q.v,s])}return F};
 Relate.GONE.tales='the old stories were told less';
 const J0=Folk.join;Folk.join=function(p,t){if(p&&t&&p.tribe&&p.tribe!==t.id)p.joinT=W.time;return J0.apply(this,arguments)};
 /* the tale at the fire is one of these */
 const S0=Folk.set;Folk.set=function(p,st){const r=S0.apply(this,arguments);if(st==='story'&&!R.off&&p&&p.tribe){const t=Folk.tribes.get(p.tribe);if(t)safe(()=>R.tell(t,p))}return r};
 /* songs and books are made of what is remembered, and know what they are about */
 const M0=Letters.matter;Letters.matter=function(p,t){if(!R.off&&t&&Math.random()<.4){const m=R.pick(t,m=>m.w0>=16&&m.src!=='heard'),e=m&&R.ev(m);if(e&&e.h){const ty=e.h.ty;return{k:/war|battle|siege|conquest|freed|rebellion|betray|vassal/.test(ty)?'war':/famine|epidemic|want|disaster|climate/.test(ty)?'hunger':/founding|migration|split|exodus|settled|land_found/.test(ty)?'journey':/faith|holy|prophet|schism|divine/.test(ty)?'gods':ty==='passing'?'death':'joy',text:e.text,who:m.h||0,ev:e.id}}}return M0.apply(this,arguments)};
 const W0=Letters.write;Letters.write=function(k,p,t,M){M=M||this.matter(p,t);const w=W0.call(this,k,p,t,M);if(w&&!R.off&&t)safe(()=>{let e=M.ev||0;if(!e&&M.text){const m=R.of(t).find(m=>{const e=R.ev(m);return e&&(e.text===M.text||e.h.o&&e.h.o===M.text)});if(m)e=m.e}/* the history of a war (annals.js) */if(!e&&k==='chronicle'){const q=R.of(t).find(m=>{const e=R.ev(m),A=e&&R.war(e);return A&&(M.text||'').includes(A.name.replace(/^The /,''))});if(q)e=q.e}if(e){w.ev=e;const m=R.get(t,e);if(m)m.s=Math.min(1,m.s+.08)}});return w};
 const C0=Letters.carry;Letters.carry=function(a,b,share){const r=C0.apply(this,arguments);if(!R.off&&a&&b)safe(()=>{if(Math.random()<(share||.45))R.pass(a,b);if(Math.random()<(share||.45))R.pass(b,a);/* a song brings its story with it */for(const w of Letters.list)if(w.ev&&w.at0!==0&&(w.known[a.id]===W.time||w.known[b.id]===W.time)){const t=w.known[a.id]===W.time?a:b,o=t===a?b:a,e=Historian.get(w.ev);if(e&&e.h&&!R.get(t,e))R.take(t,e,{src:'heard',fr:o.id,d:w.written?.05:.3,x:1})}});return r};
 const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>safe(()=>R.mend());if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
