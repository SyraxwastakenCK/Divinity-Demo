/* ---- src/sim/diplomacy.js ---- */
'use strict';
/* ===== Between the peoples =====
   Feelings between peoples, blood feuds, vassals and marriage alliances are Statecraft's and Polity's. This is what is
   done on purpose: a ruler sends a real envoy, who walks there, is heard, and walks home with the answer.
   Treaties    a pact of peace (no war for eight years), a trade agreement (traders go further and more often), a mutual
               defence (an attack on one brings in the other), an embassy (goodwill, shared maps and news), a guarantee
               (a strong realm stands by a small one).
   Pressure    claims on land and veins, embargoes that friends may join, ultimatums: give up what is claimed, pay, or
               face war.
   Memory      a people remembers what another did to it (the ledger), good and bad, with the year; old wrongs fade over
               a generation, broken treaties slowest. The ledger is part of how they feel about each other.
   After a war the beaten side may owe reparations, paid year by year out of its treasury.
   Every answer has reasons (Diplomacy.judge) and the reasons are told in the chronicle.
   P: treaties, by pair 'lower:higher' -> {nap,trade,def,emb,guar,embargo}, each {at, until, by}. */
const DIPLO_PACTS={nap:{name:'pact of peace',years:8,min:4},trade:{name:'trade agreement',min:8},emb:{name:'embassy',min:14},def:{name:'defensive pact',min:30},guar:{name:'guarantee',min:12}};
const Diplomacy={
  P:{},claims:[],dues:[],acc:0,sent:0,log:[],
  KIND:{gift:{name:'gifts and greetings'},nap:{name:'the offer of a pact of peace'},trade:{name:'the offer of a trade agreement'},emb:{name:'the wish for an embassy'},def:{name:'the offer of a defensive pact'},guar:{name:'a guarantee of protection'},join:{name:'a call to join an embargo'},ultimatum:{name:'an ultimatum'},peace:{name:'an offer of peace'}},
  reset(){this.P={};this.claims=[];this.dues=[];this.acc=0;this.sent=0;this.log=[]},
  key(a,b){return a.id<b.id?a.id+':'+b.id:b.id+':'+a.id},
  pact(a,b,k){const p=this.P[this.key(a,b)],x=p&&p[k];return x&&(!x.until||x.until>W.time)?x:null},
  sign(a,b,k,by){const p=this.P[this.key(a,b)]||(this.P[this.key(a,b)]={}),D=DIPLO_PACTS[k];p[k]={at:W.time,by:by?by.id:0};if(D&&D.years)p[k].until=W.time+D.years*YEAR;return p[k]},
  drop(a,b,k){const p=this.P[this.key(a,b)];if(p)delete p[k]},
  pacts(t){const M=War.memo;if(M){let L=M.pacts.get(t.id);if(!L)M.pacts.set(t.id,L=this.pacts_(t));return L}return this.pacts_(t)},
  pacts_(t){const o=[];for(const k in this.P){const[x,y]=k.split(':').map(Number);if(x!==t.id&&y!==t.id)continue;const u=Folk.tribes.get(x===t.id?y:x);if(!u)continue;for(const q in this.P[k])if(this.pact(t,u,q))o.push({o:u,k:q,p:this.P[k][q]})}return o},
  /* ---------- the ledger ---------- */
  remember(t,o,text,v){if(!t||!o||t===o)return;const L=(t.wrongs||(t.wrongs={}))[o.id]||(t.wrongs[o.id]=[]);const same=L.find(e=>e.text===text&&W.time-e.at<YEAR*3);if(same){same.v=cl(same.v+v*.4,-60,40);same.at=W.time;return}L.push({at:W.time,text,v});if(L.length>8){let w=0;for(let i=1;i<L.length;i++)if(Math.abs(this.felt(L[i]))<Math.abs(this.felt(L[w])))w=i;L.splice(w,1)}},
  felt(e){const life=/broke|treaty|betray/.test(e.text)?28:14;return e.v*Math.exp(-(W.time-e.at)/YEAR/life)},
  ledger(t,o){const L=(t.wrongs||{})[o.id];return L?L.reduce((s,e)=>s+this.felt(e),0):0},
  /* what treaties and memories add to how two peoples feel (Statecraft.relations) */
  weigh(a,b){let v=cl((this.ledger(a,b)+this.ledger(b,a))*.6,-45,30);const p=this.P[this.key(a,b)];if(p){if(this.pact(a,b,'nap'))v+=5;if(p.trade)v+=7;if(p.emb)v+=9;if(p.def)v+=14;if(p.guar)v+=10;if(p.embargo)v-=18}
    if(this.claim(a,b)||this.claim(b,a))v-=12;for(const e of Folk.tribes.values())if(e!==a&&e!==b&&War.at(a,e)&&War.at(b,e)){v+=14;break}return v},
  /* ---------- claims ---------- */
  claim(a,b){return this.claims.find(c=>c.a===a.id&&c.b===b.id)},
  press(a,b,why){if(this.claim(a,b))return null;const c={a:a.id,b:b.id,why,at:W.time};this.claims.push(c);if(this.claims.length>60)this.claims.shift();this.remember(b,a,'laid claim to our '+why,-7);Folk.event2(a,b,'The '+a.name+' laid claim to the '+why+' held by the '+b.name+'.','diplomacy');return c},
  disputes(t,near){if((t.era||1)<2||!Polity.own||Math.random()>.12)return;const T=Statecraft.traits(t);
    for(const o of near){if(o.overlord===t.id||t.overlord===o.id||this.pact(t,o,'def')||t.allies&&t.allies[o.id]||this.claim(t,o))continue;const greedy=T.includes('ambitious')||T.includes('greedy')||T.includes('bold');
      const vein=Geology.list.find(v=>v.left>v.full*.2&&v.found[t.id]&&Polity.own[(v.y|0)*W.N+(v.x|0)]===o.id&&(t.res[v.k]||0)<Trade.need(t,v.k)*.6&&Math.hypot(v.x-t.camp.x,v.y-t.camp.y)<40);
      if(vein&&Math.random()<(greedy?.5:.18)){this.press(t,o,DEPOSITS[vein.k].name.toLowerCase()+' in the borderland');return}
      const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y),ov=Polity.radius(t)+Polity.radius(o)-d;if(ov>4&&t.members.size>30&&Math.random()<(greedy?.2:.05)){this.press(t,o,'fields along the border');return}}},
  /* ---------- the rulers think, once a day ---------- */
  daily(){for(const t of Folk.tribes.values())if(Polity.settled(t)&&t.members.size>=10)this.think(t);
    for(const k in this.P){const[x,y]=k.split(':').map(Number),a=Folk.tribes.get(x),b=Folk.tribes.get(y);if(!a||!b){delete this.P[k];continue}const p=this.P[k];
      if(p.nap&&p.nap.until<=W.time){delete p.nap;Folk.event2(a,b,'The pact of peace between the '+a.name+' and the '+b.name+' ran out.','diplomacy')}
      const v=Statecraft.rel(a,b);for(const q of['def','emb','trade','guar'])if(p[q]&&v<(q==='trade'?-25:-12)&&Math.random()<.05){delete p[q];Folk.event2(a,b,'The '+DIPLO_PACTS[q].name+' between the '+a.name+' and the '+b.name+' was ended in anger.','diplomacy')}
      if(p.embargo&&v>-5&&W.time-p.embargo.at>YEAR&&Math.random()<.06){delete p.embargo;Folk.event2(a,b,'The '+a.name+' and the '+b.name+' opened their markets to each other again.','diplomacy')}
      if(p.emb&&Math.random()<.12)for(const[m,n]of[[a,b],[b,a]]){const A=Explore.of(m),B=Explore.of(n);let c=0;for(let i=0,q=Math.floor(Math.random()*A.length);i<A.length&&c<3;i++,q=(q+1)%A.length)if(B[q]&&!A[q]){A[q]=1;c++}for(const o of Geology.list)if(o.found[n.id]&&!o.found[m.id]&&Math.random()<.02)o.found[m.id]=W.time;for(const id in n.contact||{}){const o=Folk.tribes.get(+id);if(o&&o!==m&&!Explore.met(m,o)&&Math.random()<.05)Explore.meet(m,o,0)}}}
    this.claims=this.claims.filter(c=>Folk.tribes.has(c.a)&&Folk.tribes.has(c.b)&&W.time-c.at<YEAR*25);
    for(const d of this.dues){const a=Folk.tribes.get(d.from),b=Folk.tribes.get(d.to);if(!a||!b||War.at(a,b)){d.left=0;continue}const x=Math.min(d.left,(a.treasury||0)*.02+.02*a.members.size*DAY/YEAR*2);if((a.treasury||0)>=x){a.treasury-=x;b.treasury=(b.treasury||0)+x;d.left-=x}
      if(d.left<=.2){d.left=0;Folk.event2(a,b,'The '+a.name+' paid the last of the reparations they owed the '+b.name+'.','diplomacy')}else if(W.time-d.at>YEAR*10){d.left=0;this.remember(b,a,'broke the treaty and stopped paying reparations',-14);Folk.event2(a,b,'The '+a.name+' stopped paying what the peace had laid on them.','diplomacy')}}
    this.dues=this.dues.filter(d=>d.left>0)},
  near(t){return[...Folk.tribes.values()].filter(o=>o!==t&&Polity.settled(o)&&o.members.size>=6&&Explore.met(t,o)&&Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y)<95).sort((a,b)=>Math.hypot(a.camp.x-t.camp.x,a.camp.y-t.camp.y)-Math.hypot(b.camp.x-t.camp.x,b.camp.y-t.camp.y)).slice(0,8)},
  think(t){const near=this.near(t);this.disputes(t,near);if(t.envoy){const q=Folk.byId.get(t.envoy);if(q&&!q.dead&&q.trip&&q.trip.k==='envoy'&&W.time-q.trip.t0<YEAR*1.6&&q.tribe===t.id)return;t.envoy=0}
    if(W.time<(t.envN||0)||!near.length)return;const L=this.offers(t,near);
    if(!L.length){t.envN=W.time+DAY*2;return}L.sort((a,b)=>b.w-a.w);const m=L[0];if(m.w<1&&Math.random()<.6){t.envN=W.time+DAY*2;return}
    this.send(t,m.o,m.k,m.x)&&(t.envN=W.time+YEAR*(.35+Math.random()*.5)*(typeof Polity.mod==='function'&&t.council&&t.council.envoy?.6:1))},
  /* everything they could send an envoy for, each with its weight */
  offers(t,near){near=near||this.near(t);const T=Statecraft.traits(t),L=[],K=Trade,plan=typeof Policy!=='undefined'&&Policy.can(t),add=(o,k,w,x)=>{if((t.refused||{})[o.id+k]>W.time)return;L.push({o,k,w:plan?w:w*(.7+Math.random()*.6),x})};
    const pw=War.power(t),war=War.of(t);
    for(const o of near){const v=Statecraft.rel(t,o),at=War.at(t,o),lord=t.overlord===o.id||o.overlord===t.id;
      if(at){const mine=at.a===t.id?at.score:-at.score;if(at.battles>0&&(mine<0||pw<War.power(o)*.7||W.time-at.since>YEAR*.8))add(o,'peace',5+(-mine)*2+(T.includes('just')||T.includes('wise')?2:0));continue}
      if(Polity.feud(t,o)||lord)continue;const ties=(t.ties||{})[o.id]||0,danger=near.some(e=>e!==o&&Statecraft.rel(t,e)<-25&&War.power(e)>pw*.9);
      if(!this.pact(t,o,'nap')&&!(t.allies&&t.allies[o.id])&&v>-20&&(war.length||War.power(o)>pw*.9||T.includes('wise')))add(o,'nap',1.6+(war.length?1.5:0)+(War.power(o)>pw*1.3?1:0));
      if(!this.pact(t,o,'trade')&&ties>=2&&(t.era||1)>=2&&v>0)add(o,'trade',1.2+ties*.12);
      if(!this.pact(t,o,'emb')&&(t.era||1)>=2&&t.knows.writing&&v>8)add(o,'emb',1+v*.02);
      if(!this.pact(t,o,'def')&&(t.era||1)>=2&&v>24&&danger)add(o,'def',2.4);
      if((t.era||1)>=3&&!this.pact(t,o,'guar')&&pw>War.power(o)*2.2&&v>14&&!o.overlord)add(o,'guar',.9+(T.includes('generous')||T.includes('just')?.8:0));
      if(v>-35&&v<22&&!this.pact(t,o,'nap')&&(t.treasury||0)+(t.res.pots||0)+(t.res.hides||0)>4)add(o,'gift',.7+(T.includes('generous')?.8:0)+(War.power(o)>pw?.5:0));
      const c=this.claim(t,o);if(c&&!this.pact(t,o,'nap')&&pw>War.power(o)*1.15&&!T.includes('just'))add(o,'ultimatum',.8+(T.includes('ambitious')?1.2:0)+(T.includes('bold')?.6:0),c);
      if(!plan&&!this.pact(t,o,'embargo')&&v<-28&&v>-70&&(t.era||1)>=2&&Math.random()<.06){this.sign(t,o,'embargo',t);this.remember(o,t,'closed their markets to us',-8);Folk.event2(t,o,'The '+t.name+' closed their markets to the '+o.name+'.','diplomacy');
        const f=near.find(e=>e!==o&&(this.pact(t,e,'def')||t.allies&&t.allies[e.id])&&!this.pact(e,o,'embargo'));if(f)add(f,'join',2.6,{against:o.id})}}
    return L},
  /* ---------- the envoy ---------- */
  send(t,o,k,x){if(!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)&&!(k==='peace'))return false;const L=Folk.member(t,p=>Journey.free(p,t)&&!p.away);if(L.length<2&&k!=='peace')return false;
    if(!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)){return false}
    for(const p of L)Psyche.of(p);const p=L.sort((a,b)=>b.trait.tact*1.2+b.trait.lead*.4+(b.fame||0)*.2-a.trait.tact*1.2-a.trait.lead*.4-(a.fame||0)*.2)[0];if(!p)return false;const G=k==='gift'?this.gift(t):null;
    Journey.start(p,t,'envoy',o.camp.x,o.camp.y,{to:o.id,msg:k,arg:x||null,gift:G,max:YEAR*.7});t.envoy=p.id;this.sent++;Folk.note(p,'Sent as envoy to the '+o.name+' with '+this.KIND[k].name);return true},
  gift(t){const r=t.res;for(const k of['luxury','gold','cloth','pots','hides','grain'])if((r[k]||0)>=1.5){const v=Math.min(3,r[k]*.3);r[k]-=v;Econ.flow(t,k,-v);return{k,v}}return null},
  /* what the ruler who is asked thinks of it, and why: the sum decides */
  judge(o,t,k,x,p){const v=Statecraft.rel(o,t),T=Statecraft.traits(o),r=War.power(t)/Math.max(1,War.power(o)),R=[],add=(n,s)=>{if(Math.abs(n)>.5)R.push([n,s])};
    add(v*.5,v>0?'the goodwill between the two peoples':'the bad blood between them');add((p.trait.tact-.5)*24,p.trait.tact>.5?'the envoy\'s fair words':'the envoy\'s clumsy words');const lg=this.ledger(o,t);add(lg*.3,lg>0?'old kindness':'old wrongs');
    if(k==='nap'){add(r>1.1?14:r<.6?-12:3,r>1.1?'fear of a stronger neighbour':r<.6?'contempt for a weak one':'a wish for quiet borders');if(War.of(o).length)add(12,'a war on another border')}
    if(k==='trade'){add(Math.min(18,((o.ties||{})[t.id]||0)*2.5),'good trade so far');if(T.includes('greedy'))add(8,'a love of profit');add(-6,'their own traders\' jealousy')}
    if(k==='emb')add(-3,'distrust of foreign ears');if(k==='def'){add(-12,'fear of other people\'s wars');if([...Folk.tribes.values()].some(e=>e!==t&&e!==o&&Statecraft.rel(o,e)<-25&&War.power(e)>War.power(o)*.8))add(20,'a common danger')}
    if(k==='guar')add(10,'the shelter of a strong friend');if(k==='join'){add(-6,'the loss of trade');const e=Folk.tribes.get(x&&x.against);if(e)add(-Statecraft.rel(o,e)*.4,Statecraft.rel(o,e)<0?'their own quarrel with the '+e.name:'their friendship with the '+e.name)}
    if(k==='ultimatum'){R.length=0;add((r-1.25)*34,r>1.25?'the strength of those who demand it':'trust in their own strength');add(T.includes('bold')?-22:0,'a bold ruler\'s pride');add(-6,'pride');add(War.of(o).length?12:0,'a war they already fight');add(Object.keys(o.allies||{}).length*-7,'the hope that friends will come')}
    if(k==='peace'){R.length=0;const w=War.at(t,o),s=w?(w.a===o.id?w.score:-w.score):0;add(-s*9,s>0?'they are winning':'the war goes badly');add(w?w.battles*4+(W.time-w.since)/YEAR*8:0,'weariness of war');add(T.includes('cruel')||T.includes('bold')?-10:0,'a warlike ruler');add((p.trait.tact-.5)*20,'the envoy\'s words')}
    if(T.includes('just')&&k!=='ultimatum')add(4,'a just ruler\'s wish for peace');const s=R.reduce((a,x)=>a+x[0],0);return{s,why:R.sort((a,b)=>(s>=0?b[0]-a[0]:a[0]-b[0]))[0]}},
  arrive(p,t,T){const o=Folk.tribes.get(T.to),k=T.msg;if(!o||o.gone){T.ans='gone';return}Explore.meet(t,o,p);const J=this.judge(o,t,k,T.arg,p),need={gift:-1e9,nap:DIPLO_PACTS.nap.min,trade:8,emb:6,def:14,guar:6,join:6,ultimatum:0,peace:10}[k],ok=J.s>=need,why=J.why?J.why[1]:'';T.ans=ok?'yes':'no';T.why=why;
    if(War.at(t,o)&&k!=='peace'){T.ans='no';return}
    if(k==='gift'){if(T.gift)Trade.add(o,T.gift.k,T.gift.v);this.remember(o,t,'sent gifts',6+(T.gift?3:0));Statecraft.mem(o,'elders',1);return}
    if(k==='peace'){const w=War.at(t,o);if(w&&ok&&!w.battle){War.peace(w,Folk.tribes.get(w.a),Folk.tribes.get(w.b),'weary');Folk.event2(t,o,p.name+' of the '+t.name+' carried the offer of peace, and it was taken: '+why+'.','diplomacy');Psyche.fame(p,.3,'bringing peace')}return}
    if(k==='ultimatum'){const what=T.arg?T.arg.why:'tribute';if(ok){this.claims=this.claims.filter(c=>c!==T.arg&&!(c.a===t.id&&c.b===o.id));const pay=Math.min(o.treasury||0,6+t.members.size*.1);o.treasury=(o.treasury||0)-pay;t.treasury=(t.treasury||0)+pay;const vein=Geology.list.find(v=>v.found[t.id]&&v.left>0&&Polity.own&&Polity.own[(v.y|0)*W.N+(v.x|0)]===o.id);if(vein)vein.given=t.id;
          this.remember(o,t,'forced us to give up the '+what,-18);this.sign(t,o,'nap',t);Folk.event2(t,o,'Under threat of war the '+o.name+' gave up the '+what+' to the '+t.name+' and paid them: '+why+'.','diplomacy')}
      else{this.remember(o,t,'threatened us with war',-12);Folk.event2(t,o,'The '+o.name+' turned away the ultimatum of the '+t.name+' over the '+what+': '+why+'.','diplomacy');if(!War.at(t,o)&&War.power(t)>War.power(o)*.95&&Math.random()<.6)War.declare(t,o,'claim',{ratio:1})}return}
    if(k==='join'){const e=Folk.tribes.get(T.arg&&T.arg.against);if(ok&&e){this.sign(o,e,'embargo',o);this.remember(e,o,'joined the embargo against us',-7);this.remember(t,o,'stood with us in the embargo',7);Folk.event2(t,o,'The '+o.name+' joined the '+t.name+' and closed their markets to the '+e.name+'.','diplomacy')}return}
    const N=DIPLO_PACTS[k].name;if(ok){this.sign(t,o,k,t);this.remember(o,t,'made a '+N+' with us',4);this.remember(t,o,'made a '+N+' with us',4);const s=k==='guar'?'The '+t.name+' swore to stand by the '+o.name+' if anyone attacked them.':'The '+t.name+' and the '+o.name+' agreed on '+(/^[aeiou]/i.test(N)?'an ':'a ')+N+': '+why+' carried it.';Folk.event2(t,o,s,'diplomacy');Psyche.fame(p,.12,'making treaties')}
    else{(t.refused||(t.refused={}))[o.id+k]=W.time+YEAR*2.5;Folk.event2(t,o,'The '+o.name+' declined the '+N+' offered by the '+t.name+': '+why+'.','diplomacy')}},
  home(p,t,T){if(t.envoy===p.id)t.envoy=0;const o=Folk.tribes.get(T.to);Folk.note(p,T.ans==='yes'?'Came home from the '+(o?o.name:'neighbours')+' with a yes':T.ans==='no'?'Came home from the '+(o?o.name:'neighbours')+' with a refusal':'Came home from the embassy')},
  /* ---------- war and treaties ---------- */
  allies(b,a){const L=[];for(const x of this.pacts(b))if((x.k==='def'||x.k==='guar'&&x.p.by===x.o.id)&&x.o!==a&&!War.at(x.o,a))L.push(x.o);return L},
  broke(a,b){const X=['nap','trade','emb','def','guar'].filter(k=>this.pact(a,b,k));if(!X.length)return false;for(const k of X)this.drop(a,b,k);const nap=X.includes('nap')||X.includes('def');this.remember(b,a,nap?'broke the treaty and attacked us':'attacked us in spite of our friendship',nap?-38:-22);
    if(nap){for(const o of Folk.tribes.values())if(o!==a&&o!==b&&Explore.met(o,a))this.remember(o,a,'broke a sworn treaty',-7);Statecraft.mem(a,'elders',-6);Folk.event2(a,b,'By this war the '+a.name+' broke a sworn treaty; their word is worth less everywhere now.','diplomacy')}return true},
  trade(t,o){return this.pact(t,o,'embargo')?0:this.pact(t,o,'trade')?1.4:1},
};
WAR_GOALS.claim={name:'war over a claim',won:'took what they had claimed'};
DV.on('worldReset',()=>Diplomacy.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Diplomacy.acc+=sd;if(Diplomacy.acc>=DAY){Diplomacy.acc=0;Diplomacy.slow=1;try{Diplomacy.daily()}finally{Diplomacy.slow=0}}});
{const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(!m)return m;if(m.goal!=='freedom'&&Diplomacy.pact(a,b,'def'))return null;
   if(Diplomacy.pact(a,b,'nap')){const T=this.rulerT(a);if(!(T.includes('cruel')||T.includes('greedy')))return null;m.score-=30}
   m.score-=Diplomacy.allies(b,a).reduce((s,o)=>s+Math.min(16,8*this.power(o)/Math.max(1,this.power(a))),0);
   if(Diplomacy.claim(a,b)){m.score+=18;if(m.goal==='raid')m.goal='claim'}m.score+=cl(-Diplomacy.ledger(a,b)*.3,-8,16);return m};
 const D=War.declare;War.declare=function(a,b,goal,m){Explore.meet(a,b,0);const w=D.call(this,a,b,goal,m);if(!w)return w;Diplomacy.broke(a,b);const J=Diplomacy.allies(b,a).filter(o=>!w.allyB.includes(o.id)&&!w.allyA.includes(o.id));
   for(const o of J){w.allyB.push(o.id);Diplomacy.remember(b,o,'came to our help in war',16);Folk.event2(o,b,'True to their word, the '+o.name+' stood by the '+b.name+'.','diplomacy')}Diplomacy.remember(b,a,'made war on us',-16);return w};
 const P=War.peace;War.peace=function(w,a,b,end){P.call(this,w,a,b,end);const win=end==='won'?a:end==='lost'?b:null,los=win===a?b:a;Diplomacy.claims=Diplomacy.claims.filter(c=>!(c.a===a.id&&c.b===b.id||c.a===b.id&&c.b===a.id));
   if(win&&(win.era||1)>=2&&w.goal!=='raid'){const x=Math.round(6+los.members.size*.25);Diplomacy.dues.push({from:los.id,to:win.id,left:x,sum:x,at:W.time});Diplomacy.remember(los,win,'laid reparations on us',-10);Folk.event2(win,los,'The peace laid reparations on the '+los.name+', to be paid year by year.','diplomacy')}}}

;
