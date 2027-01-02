/* Murder in the dark as the narrator and the Holy Book tell it (src/ui/saga_hand.js, src/content/hidden_book.js). node tests/hidden.js [v: print the Turkish verses] */
const L=require('./lib.js'),{GROW}=require('./street_stage.js');let bad=0,n=0;const T=(name,ok,x)=>{n++;if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+' '+name+(x!==undefined?'  ['+JSON.stringify(x).slice(0,1500)+']':''))};
(async()=>{const o=await L.open({dpr:1}),p=o.p;p.setDefaultTimeout(0);try{
 await L.world(p,{size:160,type:'pangaea',seed:'11',wildlife:false,humans:true,opt:{tribes:3}});await p.evaluate(()=>{speed=0;Skins.desert=()=>false;window.E0=EastWar.land;EastWar.land=()=>false;W.time=YEAR*100});
 await GROW(p,{n:50,era:4,kinds:['thatch_lodge','daub_house','timber_house','granary','well'],fields:1,wall:0});
 await p.evaluate(()=>{window.CUES=[];const C=Saga.cue;Saga.cue=function(k,o){Saga.real={};const r=C.apply(this,arguments);CUES.push([k,o&&o.who||'',r]);return r};Scripture.read()});
 /* what really happens: the schemes themselves are brought to their end, nothing is invented */
 const r=await p.evaluate(()=>{const t=DT,b=[...Folk.tribes.values()].find(x=>x!==t),o={txt:[]},M=Folk.member(t,q=>q.age>18&&q.id!==t.chief),R=Math.random,Ev=Folk.event;Folk.event=function(a,x){o.txt.push(x);return Ev.apply(this,arguments)};
   const run=(by,tg,why,tr,how,rnd)=>{const s=Intrigue.begin(by,tg,why,tr);s.how=how;let i=0;Math.random=()=>typeof rnd==='function'?rnd(i++):rnd;try{Intrigue.strike(s,tr,by,tg)}finally{Math.random=R}W.time+=1;return s};
   const s0=Intrigue.sentence;Intrigue.sentence=()=>0;
   run(M[0],M[1],'hate',t,'poison',.01);o.dead1=!!M[1].dead;run(M[2],M[3],'hate',t,'knife',i=>i===0?.01:.99);run(M[4],M[5],'hate',t,'knife',i=>i===0?.999:.999);run(M[4],M[5],'hate',t,'poison',i=>i===0?.999:0);
   {const s=Intrigue.begin(M[6],M[7],'hate',t);Intrigue.betrayed(s,t,M[6],M[7],M[8]);W.time+=1}
   const K=Folk.byId.get(t.chief);run(M[9],K,'seat',t,'knife',i=>i===0?.01:i<4?.3:.3);o.seat=t.chief===M[9].id;
   const A=Folk.byId.get(t.chief),B=Folk.byId.get(b.chief);o.plot0=CUES.filter(q=>q[0]==='hid_plot').length;{const s=Intrigue.begin(A,B,'realm',t);Intrigue.betrayed(s,t,A,B,null);W.time+=1}
   run(A,B,'realm',t,'poison',.01);o.realm=!!B.dead;
   Ev.call(Folk,t,M[10].name+', who governed '+b.camp.name+' for the '+t.name+', was found dead at the foot of the stairs.','war');
   Intrigue.sentence=s0;Folk.event=Ev;W.time+=DAY;Scripture.read();o.keys=[...new Set(CUES.filter(q=>q[2]).map(q=>q[0]))];o.who=CUES.filter(q=>q[0]==='hid_plot').map(q=>q[1]);
   o.C=Scripture.C.filter(c=>/^k:/.test(c.key)).map(c=>({k:c.key,t:c.t,ps:c.ps,V:c.V.map(v=>[v.k,v.x])}));const O=Scripture.one().filter(c=>/^k:/.test(c.k));o.pic=O.map(c=>[c.k,Drawing.pool(c)]);o.part=O.map(c=>{let x=Scripture.low(c.t);return SCR_PART[c.b](x.replace(/^of /,''))});
   o.pools=['e','d','w'].map(x=>Drawing.pool({k:'k:'+x,b:'sorrow',at:YEAR*99,V:[{x:'a cup'}],t:''}));return o});
 const want='hid_plot hid_cup hid_knife hid_seat hid_hand hid_foiled hid_lived hid_realm hid_gov'.split(' ');T('every end of a scheme has its line',want.every(k=>r.keys.includes(k)),[want.filter(k=>!r.keys.includes(k)),r.keys]);
 const K=new Set(r.C.flatMap(c=>c.V).map(v=>v[0])),all='hcup hknife hseat hhand hfoil hlive hrealm hgov'.split(' ');T('and its verse in the Book',all.every(k=>K.has(k)),[all.filter(k=>!K.has(k)),r.txt.slice(0,20)]);
 T('a psalm, and a drawing for each land',r.C.some(c=>c.ps&&c.ps.length===5)&&r.pools[0][0]==='kill_east'&&r.pools[1][0]==='kill_desert'&&r.pools[2].join()==='kill_cup,kill_stair',[r.pic,r.pools,r.part]);
 /* a ruler, and somebody in black */
 const w=await p.evaluate(()=>{const t=DT,M=Folk.member(t,q=>q.age>18&&q.id!==t.chief),N=M[0],by=M[1],K=Folk.byId.get(t.chief),R=Math.random;K.inside=0;K.x=N.x+.5;K.y=N.y;N.nin={since:0,next:0,done:0};const s=Intrigue.begin(by,K,'seat',t);N.nin.job={k:'kill',by:t.id,to:t.id,q:K.id,s:s.id,stage:'act',t0:W.time,at:0,seen:0};CUES.length=0;let i=0;Math.random=()=>i++===0?.01:.9;try{EastWar.act(N,t,t,N.nin.job,EastWar.mark(N.nin.job))}finally{Math.random=R}return{dead:!!K.dead,c:CUES.slice()}});
 T('a ruler killed by someone in black has a line of its own',w.dead&&w.c.some(q=>q[0]==='est_lord')&&!w.c.some(q=>/hid_(cup|knife)/.test(q[0])),w);
 const s=await p.evaluate(()=>{const A=Scripture.C.filter(c=>/^k:/.test(c.key)).map(c=>c.key+c.V.length).join();SaveGame.unpack(JSON.parse(JSON.stringify(SaveGame.pack())));Scripture.read();return[A,Scripture.C.filter(c=>/^k:/.test(c.key)).map(c=>c.key+c.V.length).join()]});T('kept in a save',s[0]===s[1]&&s[0],s);
 const tr=await p.evaluate(async P=>{await Dil.set('tr',1);const no=[],out=[],ok=s=>{const x=Dil.t(s);if(x===s||/\b(the|and|of|was)\b/.test(x))no.push([s,x]);return x};const o={a:'the Ashfolk',at:'Karan',w:'Mira',x:'Toren',b:'the chief Arn of the Vale',y:'in the 3rd year of the world'};
   for(const k in SCR)if(/^h(cup|knife|seat|hand|foil|live|realm|gov)$/.test(k))for(const v of SCR[k])out.push([k,ok(Scripture.fill(v,o))]);for(const k in SCR_SAY)if(/^h(cup|knife|seat|hand|foil|live|realm|gov)$/.test(k))for(const v of SCR_SAY[k])ok(v);HIDDEN_PSALM.forEach(ok);Object.values(HiddenBook.T).forEach(ok);P.forEach(ok);
   for(const k in SAGA)if(/^hid_|^est_lord$/.test(k)){ok(SAGA[k].n);for(const v of SAGA[k].v)for(const s of v)ok(s)}ok('Arn, thinking of Mira');ok('Arn of the Vale, thinking of Mira of the Ashfolk');ok('In the house of Mira, who ruled the Ashfolk');return{no,out}},r.part);
 T('all of it in Turkish',!tr.no.length,tr.no.slice(0,5));if(process.argv[2])for(const v of tr.out)console.log(v[0]+': '+v[1]);
 T('no errors',!o.errs||!o.errs.length,o.errs)}catch(e){bad++;console.log('PAGE '+e.stack)}
 console.log(bad?bad+' failed':'all '+n+' passed');await o.close();process.exit(bad?1:0)})();
