/* ---- src/sim/order.js ---- */
'use strict';
/* ===== Phase 8.7: crime, those who look for it, and those who come back =====
   Judges and sentences (intrigue.js, institutions.js), gaols, outlaws in the woods (outlaws.js), the night watch (services.js),
   thieving officials (justrule.js) were there. But a crime was either seen at once or never happened. Now:
     pressure  what drives people to it, for every settlement: want, hunger, no work, inequality, a seat nobody respects, war,
               crowding, bad blood, weak guards (Order.press: the same list is shown)
     a deed    someone with a reason plans it (p.deed) and goes: by night to a house the guard posts do not reach, by day to the
               market with false weights, into the ruler's woods, past the toll. Whoever is seen is caught at the door
     a case    what nobody saw becomes a case with traces. The watch and the courts work through them: few people, many cases,
               and the traces go cold. Now and then they take the wrong one
     arrest    a watchman goes and brings them in; some run for the woods. Then the judges speak (Intrigue.sentence)
     after     the victim gets back what is left. Whoever has paid may work it off: people forget slowly. Most do not do it again
     a ring    where nobody guards, thieves find each other, and the workshops pay to be left alone
   Order.off=1: nothing of this happens. */
Object.assign(CRIMES,{burglary:{name:'breaking into a house',sev:1.5},fraud:{name:'false weights',sev:1},smuggling:{name:'bringing goods past the toll',sev:.9},poaching:{name:'hunting in the ruler\'s woods',sev:1.1},assault:{name:'beating someone half dead',sev:1.8},extortion:{name:'taking money for being left alone',sev:2.4}});
const ordT=(p,k)=>{const v=p.trait[k];return v==null||v!==v?.5:v};   /* a newborn mind has no temper yet (psyche.js) */
const ORDER={
  burglary:{name:'Burglary',icon:'key',night:1,w:(p,t,X)=>.5+X.want*1.2+(ordT(p,'greed')-.5),val:[.25,.7]},
  fraud:{name:'False weights',icon:'balance',w:(p,t,X)=>/^(merchant|craft)$/.test(p.cl||'')?.7+(ordT(p,'greed')-.5)*1.6:0,val:[.1,.35]},
  smuggling:{name:'Smuggling',icon:'cart',w:(p,t,X)=>X.toll>.08&&p.age>17?X.toll*3+(ordT(p,'greed')-.4):0,val:[.2,.6]},
  poaching:{name:'Poaching',icon:'bow',w:(p,t,X)=>X.woods?.35+X.hunger*2.2+(p.hunger||0)*.5:0,val:[.1,.25]},
  assault:{name:'Assault',icon:'fist',w:(p,t,X)=>Math.max(0,ordT(p,'temper')-.55)*2+X.blood*.8,val:[0,0]},
};
const ORD_WHY={want:'poor houses',hunger:'hunger',idle:'no work',gap:'a few own everything',seat:'nobody respects the seat',war:'the war',crowd:'too many in too little room',blood:'old quarrels',guard:'nobody keeps watch'};
const Order={
  off:0,h:[],stats:{done:0,seen:0,solved:0,cold:0,wrong:0,ran:0,mended:0,again:0,rings:0,broken:0},
  reset(){this.h=[];for(const k in this.stats)this.stats[k]=0},
  of(t){return t.ord||(t.ord={P:.2,F:{},C:[],L:[],N:{},R:null,id:1,n:0,sv:0,cd:0,sp:.5})},
  G(p){return p&&!p.dead?p:null},
  /* ---------- why ---------- */
  press(t,ppl,HH){const n=ppl.length,A=ppl.filter(p=>p.age>=15&&p.age<60),poor=HH.length?HH.filter(h=>h.w<1).length/HH.length:.3,days=Econ.days(t,n),U=t.urb||{},r=t.rule,M=t.mob&&t.mob.U,g=t.civ&&t.civ.S.guard?t.civ.S.guard.c:(t.watch||[]).length?.4:.15,idle=t.soc&&t.soc.X&&t.soc.X.idle!=null?t.soc.X.idle:A.length?A.filter(p=>!p.role||p.role==='wanderer'||p.role==='idle').length/A.length:0;
    const F={want:poor*.3,hunger:cl(1.6-days)*.22,idle:Math.min(.12,idle*.4),gap:Math.max(0,(U.gini||0)-.3)*.4,seat:Math.max(0,.55-(r&&r.legit!=null?r.legit:.55))*.35,war:War.of(t).length?.07:0,crowd:Math.min(.12,n/900)+Math.min(.06,(t.homeless||0)/Math.max(1,n)*.4),blood:Math.min(.12,(M?M.h:0)*.12+(t.mig&&t.mig.ten||0)*.1),guard:(1-g)*.12*((t.era||1)>=3?1:.4)};
    const L=t.laws||[];let v=.02;for(const k in F){F[k]=+F[k].toFixed(3);v+=F[k]}v-=(L.includes('eye_for_eye')?.04:0)+(L.includes('night_peace')?.03:0)+Institutions.v(t,'justice')*.07+Institutions.v(t,'temple')*.04+(t.faith?t.faith.dev*.04:0)+Traditions.s(t,'closed_door')*.03;return{v:cl(v,.01,.95),F,g}},
  day(t){if(this.off||!t.gov||t.moving||!t.soc)return;const ppl=Folk.member(t),n=ppl.length;if(n<14)return;const I=this.of(t),HH=Mobility.houses(t),p0=this.press(t,ppl,HH);I.P=+(I.P+(p0.v-I.P)*.1).toFixed(4);I.F=p0.F;I.g=p0.g;
    const L=t.laws||[],duty=t.gov.tax||t.taxRate||0,X={want:cl(HH.filter(h=>h.w<1).length/Math.max(1,HH.length)),hunger:cl(1.6-Econ.days(t,n)),toll:Object.keys(t.contact||{}).length&&(t.era||1)>=3?Math.min(.35,duty+(typeof Commerce!=='undefined'&&Commerce.B.some(b=>!b.end&&(b.a===t.id||b.b===t.id))?.15:0)):0,woods:L.includes('forest_law')||t.soc.o==='manor'&&Econ.days(t,n)<2,blood:p0.F.blood*4,g:p0.g};
    this.plans(t,I,ppl,X,n);this.rush(t,I,ppl);this.work(t,I,ppl,X,n);this.after(t,I,ppl);this.ring(t,I,ppl,HH,X,n)},
  /* ---------- who does it ---------- */
  plans(t,I,ppl,X,n){const k0=n*I.P*.0065;let k=Math.floor(k0)+(Math.random()<k0%1?1:0);if(!k)return;const A=ppl.filter(p=>p.age>=15&&p.age<56&&!p.deed&&!p.jail&&!p.thrall&&p.id!==t.chief&&p.id!==t.shaman&&!p.nb&&!p.war&&!p.trip&&!p.ship&&!p.trade&&!(p.post)&&!(t.watch||[]).includes(p.id));
    while(k-->0){const O=[];for(let i=0;i<16&&A.length;i++){const p=A[Math.random()*A.length|0],h=Society.hh(p),w=h?h.w:.6,v=.12+(ordT(p,'greed')-.5)*.8+(.5-ordT(p,'loyalty'))*.5+(w<1?.3:w>3?-.15:0)+(p.hunger||0)*.3+(p.mood?p.mood.anger*.3:0)-(ordT(p,'spirit')-.5)*.4+(p.rec?p.rec.n*.1-(p.rec.good?.25:0):0)+(I.R&&I.R.M.includes(p.id)?.5:0);if(v>.1)O.push([p,v*v])}
      const q=Doings.weigh(O,x=>x[1]);if(!q)return;const p=q[0],K=Object.keys(ORDER).map(k=>[k,Math.max(0,ORDER[k].w(p,t,X))]),c=Doings.weigh(K,x=>x[1]);if(!c||!c[1])continue;this.plan(t,I,p,c[0])}},
  plan(t,I,p,k){const D={k,at:W.time,by:p.id,vic:0,b:0,v:0},V=ORDER[k].val;let x=null;
    if(k==='burglary'){const B=Settle.of(t).filter(b=>b.done&&SHELTER[b.kind].cat==='shelter'&&b.res&&b.res.length&&b.id!==p.home&&b.hh&&b.hh.w>1.1);const q=Doings.weigh(B.map(b=>[b,b.hh.w*(Civic.at(b,'guard')?.35:1)*(b.robT&&W.time-b.robT<YEAR?.2:1)]),x=>x[1]);if(!q)return null;D.b=q[0].id;D.vic=q[0].hh.head||q[0].res[0];const d=Settle.door(q[0]);x=d;D.v=Math.min(V[1],q[0].hh.w*(.12+Math.random()*.16))}
    else if(k==='assault'){let s=-.1,f=null;for(const i in p.bonds||{})if(p.bonds[i]<s){const q=Folk.byId.get(+i);if(q&&!q.dead&&q.tribe===t.id&&q.age>=15&&!q.war&&!q.trip){s=p.bonds[i];f=q}}if(!f)return null;D.vic=f.id}
    else if(k==='fraud'){const q=Doings.pick(Folk.member(t,q=>q.age>=18&&q.id!==p.id&&!q.thrall));if(!q)return null;D.vic=q.id;D.v=V[0]+Math.random()*(V[1]-V[0]);const m=Doings.has(t,'market_stall')||Doings.has(t,'bazaar');if(m)x=Settle.door(m)}
    else if(k==='poaching')D.v=V[0]+Math.random()*(V[1]-V[0]);else D.v=V[0]+Math.random()*(V[1]-V[0]);
    if(x){D.x=+x[0].toFixed(1);D.y=+(x[1]+.3).toFixed(1)}p.deed=D;return D},
  /* whoever has not gone within a day and a half does it out of our sight */
  rush(t,I,ppl){for(const p of ppl)if(p.deed){if(p.jail||p.war||p.trip||p.sick>.4){p.deed=null;continue}if(W.time-p.deed.at>DAY*(p.deed.x!=null&&/burglary/.test(p.deed.k)?1.4:.4))this.commit(p,t,0)}},
  /* it is done. eyes: how many could see it */
  commit(p,t,eyes){const D=p.deed,I=this.of(t);p.deed=null;if(!D||!ORDER[D.k])return null;const q=D.vic&&Folk.byId.get(D.vic),h=Society.hh(p),b=D.b&&Settle.byId.get(D.b),vh=q&&Society.hh(q);this.stats.done++;I.n++;I.N[D.k]=(I.N[D.k]||0)+1;t.crime=Math.min(3,(t.crime||0)+.35);
    let v=D.v;if(D.k==='burglary'){if(b&&b.hh){v=Math.min(v,b.hh.w*.4);b.hh.w-=v;b.robT=W.time}if(h)h.w=Math.min(10,h.w+v*.8)}else if(D.k==='fraud'){if(vh){v=Math.min(v,vh.w*.2);vh.w-=v}if(h)h.w=Math.min(10,h.w+v)}else if(D.k==='smuggling'){t.treasury=Math.max(0,(t.treasury||0)-v*.5);if(h)h.w=Math.min(10,h.w+v)}else if(D.k==='poaching'){p.hunger=Math.max(0,(p.hunger||0)-.5);if(h)h.w=Math.min(10,h.w+v*.6);t.store+=.6}else if(D.k==='assault'&&q){q.hp=Math.max(.2,q.hp-.2-Math.random()*.2);q.hit=.4;Psyche.bond(q,p,-.3);Psyche.feel(q,'fear',.3)}
    if(I.R&&I.R.M.includes(p.id)){I.R.inc=+(I.R.inc+v*.4).toFixed(2)}
    /* seen? */
    const g=b?(Civic.at(b,'guard')?.3:.05):I.g*.2,se=cl({burglary:.16,fraud:.12,smuggling:.1,poaching:.14,assault:.5}[D.k]+g+Math.min(.3,(eyes||0)*.12)-(p.rec?.03:0)),c={id:I.id++,k:D.k,by:p.id,vic:D.vic||0,vn:q?q.name:'',v:+v.toFixed(3),at:W.time,ev:+cl(.12+Math.random()*.4+g*.5+(D.k==='assault'?.3:0)).toFixed(3),pr:0,st:'open'};
    if(q&&q!==p){Psyche.feel(q,D.k==='assault'?'anger':'fear',.2);Psyche.remember(q,D.k==='burglary'?'Came home to an open door and an empty chest':D.k==='fraud'?'Was cheated at the market':'Was beaten',-.3)}
    if(Math.random()<se){this.stats.seen++;c.ev=1;c.sus=p.id;c.sn=p.name;I.C.push(c);if(!this.reach(t,I))return c;this.take(t,I,c,p,'was seen')}else I.C.push(c);
    if(I.C.length>14)this.cool(t,I,I.C[0]);if(D.k==='burglary')Doings.say(t,'burgl',YEAR*2.5,'A house at '+t.camp.name+' was broken into by night'+(q?', that of '+q.name:'')+'. '+(c.sus?'It was seen who it was.':'Nobody saw anything.'),'justice');return c},
  /* ---------- those who look into it ---------- */
  hands(t){const w=(t.watch||[]).length,j=Institutions.v(t,'justice'),s=Institutions.staff(t,'justice').length;return w*.5+j*(.6+s*.4)+((t.council||{}).marshal?.25:0)+((t.era||1)<3?.35:0)},
  reach(t,I){return this.hands(t)>.15||t.members.size<60},
  work(t,I,ppl,X,n){const H=this.hands(t)*(1-((t.rule||{}).graft||0)*.5)*(I.R?.8:1);I.cap=+H.toFixed(2);const O=I.C.filter(c=>c.st==='open');if(!O.length)return;const e=H/Math.max(1,O.length);
    for(const c of O){const p=this.G(Folk.byId.get(c.by));if(!p||p.tribe!==t.id){if(c.ev>=1||Math.random()<.04)this.cool(t,I,c);continue}
      if(c.sus){const s=this.G(Folk.byId.get(c.sus));if(s&&s.tribe===t.id&&!s.jail){if(!c.arr&&Math.random()<.25+e*.5)this.take(t,I,c,s,'was named');}else this.cool(t,I,c);continue}
      c.pr+=e*.4*(.4+c.ev)*(t.knows.writing?1.1:1);c.ev=+Math.max(.02,c.ev*.988).toFixed(3);
      if(c.pr>.55+(1-c.ev)*.5){/* they think they know */const right=Math.random()<.62+c.ev*.35+Institutions.v(t,'justice')*.12;let s=p;if(!right){const L=ppl.filter(q=>q!==p&&q.age>=15&&q.age<60&&!q.jail&&q.id!==t.chief&&!q.nb&&!q.post).map(q=>[q,(q.rec?2:.4)+((Society.hh(q)||{w:1}).w<1?.8:0)+(q.tribe!==q.fromT&&q.fromT?.5:0)]),z=Doings.weigh(L,x=>x[1]);if(z)s=z[0]}c.sus=s.id;c.sn=s.name;c.bad=s===p?0:1;this.take(t,I,c,s,'was found out')}
      else if(W.time-c.at>YEAR*(1.1+c.ev))this.cool(t,I,c)}},
  cool(t,I,c){c.st='cold';c.to=W.time;this.stats.cold++;I.cd++;this.file(I,c);const q=this.G(Folk.byId.get(c.vic));if(q&&q.mood)Psyche.feel(q,'anger',.15);if(Math.random()<.4&&typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-.6)},
  file(I,c){I.C=I.C.filter(x=>x!==c);I.L.push(c);if(I.L.length>14)I.L.shift()},
  /* a watchman is sent; some do not wait for him */
  take(t,I,c,s,how){if(c.arr)return;c.arr=1;c.how=how;if(ordT(s,'loyalty')<.42&&!c.bad&&Math.random()<.14+(CRIMES[c.k].sev>1.6?.12:0)&&typeof Outlaws!=='undefined'&&Outlaws.cast(s,t,'ran before the watch came')){this.stats.ran++;c.st='ran';c.to=W.time;this.file(I,c);Doings.say(t,'ordrun',YEAR*2,'When the watch came for '+s.name+' of '+t.camp.name+', the bed was still warm. They say '+s.name+' is in the woods now.','justice');return}
    s.want=c.id;s.wantT=W.time},
  /* before the judges. The rest (what the law says, what the purse says) is theirs: intrigue.js, institutions.js */
  court(t,c,s){const I=this.of(t);s.want=0;if(!c||c.st!=='open')return;c.to=W.time;const m=I.R&&I.R.M.includes(s.id),b0=s.tribe,rk=CRIMES[c.k].sev;
    if(c.bad&&Math.random()<.35+Institutions.v(t,'justice')*.4){c.sus=0;c.sn='';c.bad=0;c.arr=0;c.pr=.1;c.to=0;Folk.note(s,'Was taken for something someone else had done, and let go');Psyche.feel(s,'anger',.3);if(typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-.8);return}
    c.st='tried';this.stats.solved++;I.sv++;if(c.bad)this.stats.wrong++;
    /* what is left goes back to whom it was taken from */
    const h=Society.hh(s),vq=this.G(Folk.byId.get(c.vic)),vh=vq&&Society.hh(vq);if(h&&c.v>0&&!c.bad){const r=Math.min(c.v,h.w*.5);h.w-=r;if(vh&&vh!==h)vh.w=Math.min(10,vh.w+r);else t.treasury=(t.treasury||0)+r;c.back=+r.toFixed(2)}if(vq&&vq.mood)vq.mood.anger*=.5;
    const T0=Intrigue.stats.trials;try{Intrigue.sentence(s,t,c.k)}catch(e){console.error('Order',e)}c.out=s.dead?'death':s.jail?'gaol':s.tribe!==b0||s.olaw?'driven out':s.thrall?'bondage':Intrigue.stats.trials===T0?'let off':'fine';
    if(!s.dead){const R=s.rec||(s.rec={n:0,at:W.time});if(R.n)this.stats.again++;R.n++;R.at=W.time;R.k=c.k;R.good=0;if(c.bad)R.wr=1;s.fame=Math.max(-1,(s.fame||0)-.12)}if(c.bad&&c.out!=='let off'){Psyche.remember(s,'Was punished for what someone else did',-.7);if(Math.random()<.35)Doings.say(t,'wrong',YEAR*4,'Some at '+t.camp.name+' say that '+s.name+' never did it. The judges do not like to hear that.','justice')}
    if(c.k==='poaching'&&typeof Statecraft!=='undefined')Statecraft.mem(t,'commons',-1);if(m&&I.R.lead===s.id)this.bust(t,I,s);this.file(I,c)},
  /* ---------- afterwards ---------- */
  after(t,I,ppl){let on=0;for(const p of ppl){if(p.want){const c=I.C.find(c=>c.id===p.want);if(!c)p.want=0;else if(W.time-p.wantT>DAY*.9&&!p.war&&!p.trip)this.court(t,c,p)}
      const R=p.rec;if(!R||R.good||p.jail)continue;on++;const h=Society.hh(p),y=(W.time-R.at)/YEAR;if(y<1.2)continue;const v=.004+Institutions.v(t,'temple')*.004+((t.laws||[]).includes('mild_code')?.004:0)+(p.partner?.003:0)+(h&&h.w>1?.004:0)+(p.role&&!/wanderer|idle/.test(p.role)?.003:0)-R.n*.001;if(Math.random()<v*2.5){R.good=W.time;this.stats.mended++;p.fame=(p.fame||0)+.1;Folk.note(p,'No one brings up the old story any more');Psyche.feel(p,'joy',.2);Doings.say(t,'mended',YEAR*5,p.name+' once stood before the judges of '+t.camp.name+'. Yesterday the neighbours asked for help with a roof, as they ask anyone.','justice')}}I.rec=on},
  /* ---------- those who do it together ---------- */
  ring(t,I,ppl,HH,X,n){const R=I.R;if(!R){if(n<44||(t.era||1)<3||I.g>.6||Math.random()>.035*I.P*(1.4-I.g))return;const A=ppl.filter(p=>p.rec&&!p.rec.good&&!p.jail&&!p.thrall&&p.age>=17&&p.age<55||ordT(p,'greed')>.74&&ordT(p,'loyalty')<.36&&p.age>=18&&p.age<50&&!p.post&&!p.nb&&p.id!==t.chief);if(A.length<3)return;A.sort((a,b)=>b.trait.lead-a.trait.lead);const M=A.slice(0,Math.min(6,2+Math.floor(n/40)));I.R={lead:M[0].id,ln:M[0].name,M:M.map(p=>p.id),at:W.time,inc:0,nm:['The Quiet Lane','The Left Hands','The Lamp-snuffers','The Cellar','The Third Knock'][(t.id+Folk.year())%5]};this.stats.rings++;for(const p of M)Folk.note(p,'Is with '+I.R.nm.replace(/^The/,'the')+' now');return}
    R.M=R.M.filter(i=>{const p=this.G(Folk.byId.get(i));return p&&p.tribe===t.id&&!p.jail&&!p.olaw});if(R.M.length<2){this.bust(t,I,null);return}if(!R.M.includes(R.lead)){const p=R.M.map(i=>Folk.byId.get(i)).sort((a,b)=>b.trait.lead-a.trait.lead)[0];R.lead=p.id;R.ln=p.name}
    /* the workshops and the merchants pay */
    const A=HH.filter(h=>/^(craft|merchant|burgher)$/.test(h.cl)&&h.w>1.4),L=Folk.byId.get(R.lead),lh=Society.hh(L);let g=0;for(const h of A)if(Math.random()<.12*R.M.length/Math.max(2,A.length/3)){const v=Math.min(.12,h.w*.02);h.w-=v;g+=v}if(g&&lh){lh.w=Math.min(10,lh.w+g*.5);R.inc=+(R.inc+g).toFixed(2)}if(t.rule&&t.rule.graft!=null&&Math.random()<.06)t.rule.graft=Math.min(.6,t.rule.graft+.004);if(R.M.length<7&&Math.random()<.02*I.P){const p=ppl.find(p=>p.rec&&!p.rec.good&&!p.jail&&!R.M.includes(p.id)&&p.age>=16);if(p)R.M.push(p.id)}
    if(!R.known&&R.inc>1.2&&Math.random()<.03){R.known=1;Doings.say(t,'ring',YEAR*3,'At '+t.camp.name+' every workshop pays someone to be left alone. No one says whom. They call them '+R.nm.replace(/^The/,'the')+'.','justice')}
    if(R.known&&Math.random()<.012*this.hands(t)){const c={id:I.id++,k:'extortion',by:L.id,vic:0,vn:'',v:+Math.min(1.5,R.inc*.3).toFixed(2),at:W.time,ev:1,pr:1,st:'open',sus:L.id,sn:L.name};I.C.push(c);this.take(t,I,c,L,'was given up by one of their own')}},
  bust(t,I,s){const R=I.R;if(!R)return;I.R=null;this.stats.broken++;if(s){Folk.event(t,'The judges of '+t.camp.name+' have '+s.name+', the head of '+R.nm.replace(/^The/,'the')+'. The workshops keep their money this month.','justice');if(typeof Statecraft!=='undefined')Statecraft.mem(t,'merchants',4)}},
  yearly(y){const R={y,n:0,P:0,o:0,s:this.stats.solved,d:this.stats.done,c:this.stats.cold};for(const t of Folk.tribes.values())if(t.ord&&t.members.size>=14){R.n++;R.P+=t.ord.P;R.o+=t.ord.C.length}if(!R.n)return;R.P=+(R.P/R.n).toFixed(3);this.h.push(R);if(this.h.length>240)this.h=this.h.filter((x,i)=>i%2||i>this.h.length-40)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['done','seen','solved','cold','wrong','ran','mended','again','rings','broken'])if(!num(this.stats[k]))this.stats[k]=0;if(!Array.isArray(this.h))this.h=[];this.h=this.h.filter(r=>r&&num(r.y)&&num(r.P));
    for(const p of Folk.list){if(p.deed&&(!ORDER[p.deed.k]||!num(p.deed.at)))p.deed=null;if(p.rec&&!num(p.rec.n))p.rec=null;if(p.want&&!num(p.wantT))p.want=0}
    for(const t of Folk.tribes.values()){const I=t.ord;if(I==null)continue;if(typeof I!=='object'||Array.isArray(I)||!num(I.P)||!Array.isArray(I.C)||!Array.isArray(I.L)){t.ord=null;continue}const f=c=>c&&CRIMES[c.k]&&num(c.at);I.C=I.C.filter(f);I.L=I.L.filter(f);if(!I.N||typeof I.N!=='object')I.N={};if(!I.F||typeof I.F!=='object')I.F={};if(!num(I.id))I.id=1+I.C.length;for(const k of['n','sv','cd'])if(!num(I[k]))I[k]=0;if(I.R&&(!Array.isArray(I.R.M)||!num(I.R.inc)))I.R=null}},
};
DV.on('worldReset',()=>Order.reset());
SAVE_MODS.Order=[()=>Order,'off'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{Order.mend()}catch(e){console.warn('Order',e)}return r}}
{const D=Society.day;Society.day=function(t){const r=D.apply(this,arguments);try{const y=Folk.year(),H=Order.h;if(!Order.off&&(!H.length||H[H.length-1].y<y))Order.yearly(y);Order.day(t)}catch(e){console.error('Order',e)}return r};
 /* the gaol is built and the watch is raised because of what really happens (t.crime): see services.js, intrigue.js */
 const F=Intrigue.free;Intrigue.free=function(p){const t=Folk.tribes.get(p.tribe),r=F.apply(this,arguments);if(p.rec)p.rec.at=W.time;return r}}
/* ---------- to be seen ---------- */
Doings.add('breakin',{name:'At a door that is not theirs',commit:4,work(p,t,dt){const D=p.deed;if(!D||!t){Folk.done(p);return}if(!Folk.arrived(p,.7)){if(p.stT>45)Folk.done(p);return}if((p.stT%1.2)<dt)p.lunge=.12;p.dT=(p.dT||0)+dt;if(p.dT<3)return;p.dT=0;let e=0,w=null;Folk.near(p,5,q=>{if(q!==p&&q.tribe===t.id&&q.state!=='sleep'&&!q.inside&&q.age>=10){e++;if((t.watch||[]).includes(q.id))w=q}});if(w)e+=3;Order.commit(p,t,e);p.run=1;const a=Math.random()*6.283;Folk.set(p,'flee',p.x+Math.cos(a)*4,p.y+Math.sin(a)*3,1)},why:()=>'Listens. Nobody.'});
Doings.add('arrest',{name:'Fetching someone for the judges',commit:3,work(p,t,dt){const s=Folk.byId.get(p.arT);if(!s||s.dead||!s.want||!t||p.stT>40){p.arT=0;Folk.done(p);return}p.tx=s.x;p.ty=s.y;p.run=Math.hypot(s.x-p.x,s.y-p.y)>5?1:0;if(Math.hypot(s.x-p.x,s.y-p.y)<1.2){const I=Order.of(t),c=I.C.find(c=>c.id===s.want);p.arT=0;Folk.note(p,'Brought '+s.name+' before the judges');Order.court(t,c,s);if(!s.dead){s.inside=0;Folk.done(s)}Folk.done(p)}},why:p=>{const s=Folk.byId.get(p.arT);return s?'Is looking for '+s.name+'.':''}});
Doings.drives.unshift((p,t,c)=>{if(!p.deed||p.deed.x==null||Order.off||!t||p.war||p.jail||p.thirst>.7||p.hunger>.9)return false;const n=ORDER[p.deed.k]&&ORDER[p.deed.k].night;if(n?!(c.hr>=22||c.hr<3.5):c.night)return false;if(p.state==='breakin'&&p.stT<44)return true;if(!Folk.ok(p.deed.x,p.deed.y)||Eco.region(p.deed.x,p.deed.y)!==Eco.region(p.x,p.y)||Math.hypot(p.deed.x-p.x,p.deed.y-p.y)>30){p.deed.x=null;return false}p.inside=0;Folk.set(p,'breakin',p.deed.x,p.deed.y);return true});
Doings.drives.unshift((p,t,c)=>{if(Order.off||!t||!t.ord||!t.ord.C.length||!(t.watch||[]).includes(p.id)||p.war||p.stand||p.hunger>.75||p.thirst>.7||p.hp<.5)return false;if(p.state==='arrest'&&p.arT)return true;if(c.hr<7||c.hr>20)return false;for(const q of t.ord.C){if(!q.arr||q.st!=='open')continue;const s=Folk.byId.get(q.sus);if(!s||s.dead||s.want!==q.id||s.tribe!==t.id||Eco.region(s.x,s.y)!==Eco.region(p.x,p.y)||Math.hypot(s.x-p.x,s.y-p.y)>24)continue;if((t.watch||[]).some(i=>i!==p.id&&(Folk.byId.get(i)||{}).arT===s.id))continue;p.arT=s.id;p.inside=0;Folk.set(p,'arrest',s.x,s.y);return true}return false});

;
