/* ---- src/sim/annals.js ---- */
'use strict';
/* ===== The annals of war (Phase 6.8) =====
   What war.js, battle.js, siege.js and navy.js remember is short: twenty years, sixty battles. Here it is kept for good.
   Nothing is reckoned twice: every line comes from what those files report when something ends.
     wars      {id, name, base, a, b, an, bn, ac, bc, goal, why, at, end, res 'won'|'lost'|'weary'|'', dead [a,b], n battles, sea,
                all [names with a], alb, loot, tr {name, terms}, pre 1: begun before the annals, old 1: told only by the chronicle}
     fights    {id, w war, k 'field'|'town'|'breach'|'pass'|'raid'|'siege'|'sea', at, x, y, name, A, D, win, how, wx, gr, lines, bt}
               A and D: {t, name, n, dead, hurt, taken, plan, why, lead, lid} (at sea n0 ships and sunk as well)
     leaders   Map person -> {id, name, tn, t, title, b battles, w won, l lost, sg towns taken, sea, k fallen enemies, d own dead,
                up won against the odds, F [fights], foe {people: battles}, r renown 0..1, epi, died, age, cause}
     T         people -> {name, col, wars, won, lost, b, bw, bl, sg, taken, fell, dead, killed, sea, sunk, sank}
     years     [year, wars begun, battles, fallen, sieges, sea fights, soldiers]
   What the past does:
     - who has fought a people before knows how it fights: a leader's eye in battle is better (know)
     - renown walks ahead of a leader: his own stand firmer, the enemy is uneasy (Battle.open)
     - a people weighs what the last wars with a neighbour brought before it begins another (weigh, War.motive)
     - where there is writing, a scholar writes the history of a great war; the commanders of every people that has the
       book have read how the enemy fights (book, Letters)
   Annals.off=1: nothing of this has any effect; the books are still kept. */
const ANNALS_FIGHT={field:'Battle',town:'Fight for the town',breach:'Storm of the wall',pass:'Skirmish',raid:'Raid',siege:'Siege',sea:'Sea fight'};
const ANNALS_EPI=[['the Unbeaten',L=>L.w>=5&&!L.l],['Wall-Breaker',L=>L.sg>=3],['of the Waves',L=>L.sea>=4&&L.sw>=3],['the Outnumbered',L=>L.up>=3],['the Hammer',L=>L.w>=8],['the Stubborn',L=>L.b>=9&&L.w<L.b*.5],['the Costly',L=>L.w>=4&&L.d>L.k*1.2&&L.d>=25]];
const ORDINAL=['','second ','third ','fourth ','fifth ','sixth ','seventh ','eighth ','ninth ','tenth ','eleventh ','twelfth '];
const Annals={
  off:0,wars:[],fights:[],leaders:new Map(),T:{},years:[],cur:null,nid:1,yr:0,last:null,MAXW:500,MAXF:700,MAXL:360,acc:0,
  reset(){this.wars=[];this.fights=[];this.leaders=new Map();this.T={};this.years=[];this.cur=this.blank();this.nid=1;this.last=null;this.yr=Folk.year?Folk.year():0;this.acc=0},
  blank(){return{b:0,dead:0,sg:0,sea:0}},
  now(){return this.cur||(this.cur=this.blank())},
  war(id){return this.wars.find(w=>w.id===id)||null},
  fight(id){return this.fights.find(f=>f.id===id)||null},
  people(id){const t=Folk.tribes.get(id)||(Folk.graveyard||[]).find(q=>q.id===id),R=this.T[id]||(this.T[id]={id,name:'',col:'#888',wars:0,won:0,lost:0,b:0,bw:0,bl:0,sg:0,taken:0,fell:0,dead:0,killed:0,sea:0,sunk:0,sank:0});if(t){R.name=t.name;R.col=t.color}return R},
  color(id){const t=Folk.tribes.get(id);return t?t.color:(this.T[id]||{}).col||'#888'},
  ofWar(w){return this.fights.filter(f=>f.w===w.id)},
  /* ---------- wars ---------- */
  base(a,b,goal,m){const pl=m&&m.placeName;return{raid:'raids on '+b.camp.name,revenge:'blood feud of the '+a.name+' and the '+b.name,conquest:'war for '+b.camp.name,freedom:'rising of the '+a.name,holy:'holy war of the '+a.name,throne:'war for the throne of the '+b.name,place:'war for '+(pl||'the borderlands of '+b.camp.name),claim:'war of the claim on '+b.camp.name,relic:'war for '+(pl||'a treasure'),justice:'war of the unavenged',captives:'war of the captives'}[goal]||'war of '+b.camp.name},
  named(base){const n=this.wars.filter(w=>w.base===base).length;return'The '+(n<ORDINAL.length?ORDINAL[n]:(n+1)+'th ')+base},
  declared(w,a,b,m){const base=this.base(a,b,w.goal,m),W1={id:w.id,name:this.named(base),base,a:a.id,b:b.id,an:a.name,bn:b.name,ac:a.color,bc:b.color,goal:w.goal,why:w.why||'',at:w.since,end:0,res:'',dead:[0,0],n:0,sea:0,all:(w.allyA||[]).map(i=>(Folk.tribes.get(i)||{}).name).filter(Boolean),alb:(w.allyB||[]).map(i=>(Folk.tribes.get(i)||{}).name).filter(Boolean),loot:0,tr:null};
    this.wars.push(W1);this.people(a.id).wars++;this.people(b.id).wars++;if(this.wars.length>this.MAXW)this.thin('wars',x=>(x.end?0:1e6)+x.dead[0]+x.dead[1]+x.n*3+(x.tr?4:0)+x.at/YEAR*.1);return W1},
  sync(w){const R=this.war(w.id);if(!R)return null;R.dead=[w.dead.a||0,w.dead.b||0];R.n=w.battles;R.sea=w.seaB||0;R.loot=Math.round(w.loot||0);if(w.why&&!R.why)R.why=w.why;return R},
  /* from War.peace, and for wars whose people died out */
  ended(w,how){const R=this.sync(w);if(!R||R.end)return;R.end=w.end||W.time;R.res=how||w.result||'';R.n=Math.max(R.n,this.ofWar(R).filter(f=>f.k!=='siege').length);const q=w.treaty&&Conquest.treaties.find(q=>q.id===w.treaty);if(q)R.tr={name:q.name,terms:q.terms.map(x=>x.text)};
    if(R.res==='won'||R.res==='lost'){const x=R.res==='won'?[R.a,R.b]:[R.b,R.a];this.people(x[0]).won++;this.people(x[1]).lost++}
    const a=Folk.tribes.get(R.a),b=Folk.tribes.get(R.b),big=R.dead[0]+R.dead[1]>=8||R.n>=4;if(big&&a&&b){Folk.event2(a,b,'Those who came after called it '+R.name.replace(/^The /,'the ')+': '+R.n+(R.n===1?' battle':' battles')+', '+(R.dead[0]+R.dead[1])+' dead.','war');for(const t of[a,b])if((t.knows||{}).writing)(t.annalQ||(t.annalQ=[])).push(R.id)}},
  /* ---------- battles ---------- */
  put(f){f.id=this.nid++;this.fights.push(f);this.now().b++;if(f.k==='siege'){this.cur.b--;this.cur.sg++}if(f.k==='sea')this.cur.sea++;if(this.fights.length>this.MAXF)this.thin('fights',x=>x.A.dead+x.D.dead+(x.k==='siege'?6:x.k==='sea'?4:0)+(x.at-W.time)/YEAR*.12);return f},
  /* the small and old go first; what was great stays */
  thin(k,v){const L=this[k],n=Math.floor(L.length*.1)+1,S=new Set(L.slice().sort((x,y)=>v(x)-v(y)).slice(0,n));this[k]=L.filter(x=>!S.has(x))},
  where(R){return R.where||'in the open'},
  fname(k,wh,at){const base=ANNALS_FIGHT[k]+' '+({siege:'of '}[k]||'')+wh,n=this.fights.filter(f=>f.base===base).length;return[base,n?ORDINAL[n]?ORDINAL[n].replace(/^./,c=>c.toUpperCase())+base.replace(/^./,c=>c.toLowerCase()):base+' ('+(n+1)+')':base]},
  /* from Battle.record */
  fought(R,w){const s=S=>({t:S.t,name:S.name,n:S.n,dead:S.dead,hurt:S.hurt,taken:S.taken||0,plan:S.plan,why:S.why,lead:S.lead,lid:S.lid,fell:S.fell}),A=s(R.A),D=s(R.D),[base,name]=this.fname(R.kind,this.where(R));
    const f=this.put({w:w?w.id:0,k:R.kind,at:R.at,x:R.x,y:R.y,base,name,A,D,win:R.win,how:R.how,wx:R.wx,gr:R.gr,dur:R.dur,lines:R.turns.filter(x=>!/^The lines/.test(x[1])).slice(-7).map(x=>x[1]),bt:R.id});
    this.count(f);this.last=f;return f},
  count(f){for(const[X,Y,k]of[[f.A,f.D,'A'],[f.D,f.A,'D']]){const P=this.people(X.t);P.b++;if(f.win===k)P.bw++;else if(f.win)P.bl++;P.dead+=X.dead;P.killed+=Y.dead;if(f.k==='sea')P.sea++;if(X.lid)this.led(X.lid,f,k)}this.now().dead+=f.A.dead+f.D.dead},
  /* from War.after: a fight that no one drew up in lines (a lone raid, a town that opened its gate) */
  after(w,att,def,win,ka,kd,lead){const L=this.last;if(L&&L.w===w.id&&W.time-L.at<DAY*1.2&&!L.told){L.told=1;return}if(w.how||!ka&&!kd&&!win)return;/* terms and treason: the siege tells it, and so it does of all that happens before the walls while it lasts */if(Siege.list.some(S=>S.a===att.id&&S.d===def.id)||this.fights.slice(-6).some(f=>f.k==='siege'&&f.A.t===att.id&&f.D.t===def.id&&W.time-f.at<DAY*.3))return;
    const[base,name]=this.fname('raid','on '+def.camp.name);const f=this.put({w:w.id,k:'raid',at:W.time,x:Math.round(def.camp.x),y:Math.round(def.camp.y),base,name,A:{t:att.id,name:att.name,n:0,dead:ka,hurt:0,taken:0,plan:'',why:'',lead:lead?lead.name:'',lid:lead?lead.id:0},D:{t:def.id,name:def.name,n:0,dead:kd,hurt:0,taken:0,plan:'',why:'',lead:'',lid:0},win:win?'A':'D',how:'',wx:'',gr:'',dur:0,lines:[],told:1});this.count(f)},
  /* from Siege.end; the storms of the wall have their own lines, so only the others who died are counted here */
  sieged(r,lid){const w=War.list.find(w=>!w.over&&(w.a===r.a&&w.b===r.d||w.a===r.d&&w.b===r.a))||War.list.slice().reverse().find(w=>w.a===r.a&&w.b===r.d||w.a===r.d&&w.b===r.a),[base,name]=this.fname('siege',r.town),L=lid&&(Folk.byId.get(lid)||Folk.past.get(lid)),S=this.fights.filter(f=>f.k!=='siege'&&f.at>=r.at-.01&&f.A.t===r.a&&f.D.t===r.d),x=i=>Math.max(0,(r.lost[i]||0)-S.reduce((a,f)=>a+(i?f.D:f.A).dead,0));
    const f=this.put({w:w?w.id:0,k:'siege',at:r.end,from:r.at,x:r.x,y:r.y,base,name,A:{t:r.a,name:r.an,n:r.n0,dead:r.lost[0],hurt:0,taken:0,plan:'',why:'',lead:L?L.name:'',lid:lid||0},D:{t:r.d,name:r.dn,n:0,dead:r.lost[1],hurt:0,taken:0,plan:'',why:'',lead:'',lid:0},win:r.how==='taken'?'A':'D',how:r.how,sg:r.id,days:r.days,wall:r.wall,eng:r.eng.slice(0,12),lines:r.log.slice(-7).map(l=>l[1].replace(/^./,c=>c.toUpperCase())+'.')});
    const P=this.people(r.a),Q=this.people(r.d);P.sg++;P.dead+=x(0);P.killed+=x(1);Q.dead+=x(1);Q.killed+=x(0);this.now().dead+=x(0)+x(1);if(lid)this.led(lid,f,'A');return f},
  /* the town fell (Siege.fall): how, and what it cost */
  fell(r){if(!r)return;const f=this.fights.slice().reverse().find(f=>f.sg===r.id);if(!f||f.fall)return;f.fall=r.fall||'storm';f.win='A';f.how='taken';f.burnt=r.burnt||0;f.slain=r.slain||0;f.gold=r.gold||0;this.people(r.a).taken++;this.people(r.d).fell++;const L=this.leaders.get(f.A.lid);if(L&&!f.cr){f.cr=1;L.sg++;this.renown(L)}},
  /* from the end of a battle at sea */
  atSea(R){const s=S=>({t:S.t,name:S.name,n:S.m0,ships:S.n0,dead:S.dead,hurt:0,taken:0,sunk:S.sunk,prize:S.taken,plan:S.plan,why:'',lead:S.an,lid:S.adm||0});const A=s(R.A),D=s(R.D),[base,name]=this.fname('sea',R.name),f=this.put({w:R.w||0,k:'sea',at:R.at,x:+R.x.toFixed(1),y:+R.y.toFixed(1),base,name,A,D,win:R.win,how:R.how,wx:'',gr:'',dur:Math.round(R.dur),lines:R.turns.slice(-7).map(x=>x[1])});this.count(f);
    for(const[X,Y]of[[A,D],[D,A]]){const P=this.people(X.t);P.sunk+=X.sunk+X.prize;P.sank+=Y.sunk+Y.prize}return f},
  /* ---------- commanders ---------- */
  title(p,t){if(!p||!t)return'captain';if(t.chief===p.id)return Polity.title(t,p);if(t.navy&&t.navy.adm===p.id)return'admiral';if(t.council&&t.council.marshal===p.id||t.mil&&t.mil.lead===p.id)return(t.era||1)>=2?'marshal':'war leader';return p.sol&&p.sol.rank>=4?'captain':'war leader'},
  led(id,f,k){let L=this.leaders.get(id);const p=Folk.byId.get(id),t=p&&Folk.tribes.get(p.tribe),X=f[k],Y=f[k==='A'?'D':'A'];if(!L){L={id,name:X.lead||(p?p.name:'?'),t:X.t,tn:X.name,title:'',since:f.at,b:0,w:0,l:0,sg:0,sea:0,sw:0,k:0,d:0,up:0,F:[],foe:{},r:0,epi:'',died:0,age:0,cause:''};this.leaders.set(id,L);if(this.leaders.size>this.MAXL)this.forget()}
    if(t){L.title=this.title(p,t);if(p.sex)L.sex=p.sex}
    L.F.push(f.id);if(L.F.length>24)L.F.shift();if(f.k==='siege'){this.renown(L);return L}
    L.b++;L.k+=Y.dead;L.d+=X.dead;L.foe[Y.t]=(L.foe[Y.t]||0)+1;if(f.k==='sea')L.sea++;if(f.win===k){L.w++;if(f.k==='sea')L.sw++;if(Y.n>X.n*1.25&&Y.n>=5)L.up++}else if(f.win)L.l++;L.q=(L.q||0)+(f.win===k?.05*Math.min(1,Y.n/14)*cl(Y.n/Math.max(1,X.n),.5,2)+.012:f.win?-.022:0);this.renown(L);
    if(p&&!p.dead&&!L.epi&&L.r>.22){const e=ANNALS_EPI.find(e=>e[1](L));if(e){L.epi=e[0];Folk.note(p,'Was called '+p.name+' '+e[0]);if(t){Folk.event(t,'They began to call '+(L.title?'the '+L.title+' ':'')+p.name+' "'+e[0]+'": '+L.w+' of '+L.b+' battles won'+(L.sg?', '+L.sg+(L.sg===1?' town':' towns')+' taken':'')+'.','fame');Psyche.fame(p,.12,'')}}}
    return L},
  renown(L){L.r=cl((L.q||0)+L.sg*.07,0,1)},
  forget(){const V=[...this.leaders.values()].filter(L=>L.died||!Folk.byId.has(L.id)).sort((a,b)=>a.r+a.b*.01-(b.r+b.b*.01));for(const L of V.slice(0,Math.ceil(this.MAXL*.1)))this.leaders.delete(L.id)},
  full(L){return L.name+(L.epi?' '+L.epi:'')},
  /* ---------- what the past does ---------- */
  /* how well someone knows the way this enemy fights: battles against them, and the books about them */
  know(id,foe,t){const L=this.leaders.get(id),n=L&&L.foe[foe]||0;return Math.min(.1,n*.025)+(t&&this.book(t,foe)?.04:0)},
  book(t,foe){return Letters.list.find(w=>w.foes&&w.known[t.id]&&w.foes.includes(foe)&&w.foes.includes(t.id))||null},
  /* what the last wars with them brought, as reasons for or against a new one */
  weigh(a,b){let s=0;for(const w of this.wars){if(!w.end||w.old||W.time-w.end>YEAR*25)continue;const A=w.a===a.id&&w.b===b.id,B=w.b===a.id&&w.a===b.id;if(!A&&!B)continue;const f=1-(W.time-w.end)/(YEAR*25),i=A?0:1,won=w.res==='won'&&A||w.res==='lost'&&B,lost=w.res==='won'&&B||w.res==='lost'&&A;s+=f*((won?5:lost?-7:-2)-Math.min(8,w.dead[i]/Math.max(12,a.members.size)*40))}return cl(s,-18,8)},
  weighText(a,b){const L=this.wars.filter(w=>w.end&&W.time-w.end<YEAR*25&&(w.a===a.id&&w.b===b.id||w.b===a.id&&w.a===b.id));if(!L.length)return'';const w=L[L.length-1],won=w.res==='won'&&w.a===a.id||w.res==='lost'&&w.b===a.id,lost=(w.res==='won'||w.res==='lost')&&!won;return won?'they had beaten them before, in '+w.name.replace(/^The /,'the '):lost?'they had not forgotten how '+w.name.replace(/^The /,'the ')+' ended':'the last war between them had settled nothing'},
  /* a scholar takes down the history of a war that is over */
  daily(){for(const t of Folk.tribes.values()){const Q=t.annalQ;if(!Q||!Q.length)continue;const w=this.war(Q[0]);if(!w||!(t.knows||{}).writing||W.time-w.end>YEAR*6){Q.shift();continue}if(t.moving||Math.random()>.12)continue;const S=Letters.scholars(t).filter(p=>!p.pen&&!p.sol);if(!S.length)continue;Q.shift();const p=Doings.weigh(S,p=>.2+(p.trait.curiosity||.5)+(p.role==='scribe'?1:0));this.write(p,t,w)}},
  write(p,t,w){const F=this.ofWar(w).sort((a,b)=>b.A.dead+b.D.dead-a.A.dead-a.D.dead)[0],mine=t.id===w.a?0:1,en=mine?w.an:w.bn,B=Letters.write('chronicle',p,t,{k:'war',text:w.name+', year '+Folk.year(w.at)+' to '+Folk.year(w.end)+(F?': the '+F.name.replace(/^./,c=>c.toLowerCase()):'')+'.'});if(!B)return null;B.title=p.name+': '+w.name.replace(/^The /,'The History of the ');B.war=w.id;B.foes=[w.a,w.b];w.book=B.id;w.by=p.name;this.books=(this.books||0)+1;return B},
  /* ---------- the count of the years ---------- */
  step(sd){this.acc+=sd;if(this.acc<DAY/2)return;this.acc=0;this.d2=(this.d2|0)+1;for(const w of War.list){if(!w.over)this.sync(w);else if(this.war(w.id)&&!this.war(w.id).end)this.ended(w,w.result||'gone')}if(this.d2%2===0)this.daily();
    const y=Folk.year();if(y!==this.yr){this.yr=y;const c=this.now();let s=0;for(const p of Folk.list)if(p.sol)s++;this.years.push([y,this.wars.filter(w=>!w.old&&W.time-w.at<=YEAR).length,c.b,c.dead,c.sg,c.sea,s]);if(this.years.length>420)for(let i=209;i>0;i-=2)this.years.splice(i,1);this.cur=this.blank()}},
  died(p,why){const L=this.leaders.get(p.id);if(!L||L.died)return;L.died=W.time;L.age=Math.round(p.age);const q=Folk.past.get(p.id);L.cause=why||q&&q.cause||'';const t=Folk.tribes.get(p.tribe);if(t&&L.r>.3)Folk.event(t,this.full(L)+', who had led '+L.b+(L.b===1?' battle':' battles')+' and won '+L.w+', was dead ('+(L.cause||'nobody knew of what')+').','fame')},
  /* ---------- a world from before the annals: what the older books still tell ---------- */
  adopt(){if(!W||this.wars.length||this.fights.length)return;this.cur=this.blank();this.yr=Folk.year();const nm=new Map();for(const t of[...(Folk.graveyard||[]),...Folk.tribes.values()])nm.set(t.name,t);
    /* wars only the chronicle knows */
    const live=new Set(War.list.map(w=>Math.round(w.since*4))),E=[],seen=new Set();for(const e of History.log.map(e=>({at:e.at,text:e.text})).concat(Chronicle.list.map(e=>({at:e.at,text:e.text}))).sort((a,b)=>a.at-b.at)){if(!/^(War: the |Peace between the )/.test(e.text))continue;const k=e.text+Math.round(e.at*4);if(!seen.has(k)){seen.add(k);E.push(e)}}
    let q=-1;for(const e of E){let m=e.text.match(/^War: the (.+?) against the (.+?) \((.+)\)\.$/);if(m){if(live.has(Math.round(e.at*4)))continue;const a=nm.get(m[1]),b=nm.get(m[2]),goal=Object.keys(WAR_GOALS).find(k=>WAR_GOALS[k].name===m[3])||'raid';this.wars.push({id:q--,name:'The '+WAR_GOALS[goal].name.replace(/^war$/,'war')+' of the '+m[1]+' against the '+m[2],base:'',a:a?a.id:0,b:b?b.id:0,an:m[1],bn:m[2],ac:a?a.color:'#888',bc:b?b.color:'#888',goal,why:'',at:e.at,end:e.at,res:'',dead:[0,0],n:0,sea:0,all:[],alb:[],loot:0,tr:null,old:1});continue}
      m=e.text.match(/^Peace between the (.+?) and the (.+?)(?:: the (.+?) (.+))?\.$/);if(m){const w=this.wars.slice().reverse().find(w=>w.old&&!w.res&&w.an===m[1]&&w.bn===m[2]&&w.at<=e.at);if(w){w.end=e.at;w.res=m[4]==='held'?'lost':m[3]?'won':'weary'}}}
    for(const w of this.wars)if(!w.res)w.res='gone';
    for(const w of War.list){const g=id=>Folk.tribes.get(id)||(Folk.graveyard||[]).find(t=>t.id===id),a=g(w.a),b=g(w.b);if(!a||!b)continue;const R=this.declared(w,a,b,w.place?{placeName:(s=>s?Strategic.title(s):'')(Strategic.get(w.place))}:null);R.pre=1;this.sync(w);if(w.over){R.end=w.end;R.res=w.result||'gone';const q=w.treaty&&Conquest.treaties.find(q=>q.id===w.treaty);if(q)R.tr={name:q.name,terms:q.terms.map(x=>x.text)};if(R.res==='won'||R.res==='lost'){const x=R.res==='won'?[R.a,R.b]:[R.b,R.a];this.people(x[0]).won++;this.people(x[1]).lost++}}}
    const find=(a,b,at)=>War.list.find(w=>(w.a===a&&w.b===b||w.a===b&&w.b===a)&&at>=w.since-.01&&(!w.over||at<=w.end+.5)),L=[...Battle.past.map(r=>[r.at,()=>this.fought(r,find(r.A.t,r.D.t,r.at))]),...Siege.past.map(r=>[r.end,()=>{this.sieged(r,0);if(r.how==='taken')this.fell(r)}]),...Navy.past.map(r=>[r.at,()=>this.atSea(r)])].sort((x,y)=>x[0]-y[0]);for(const x of L)try{x[1]()}catch(e){}
    this.last=null;this.cur=this.blank();for(const l of this.leaders.values()){const p=Folk.past.get(l.id);if(p){l.died=p.at;l.age=Math.round(p.age);l.cause=p.cause||''}}},
};
DV.on('worldReset',()=>Annals.reset());
SAVE_MODS.Annals=[()=>Annals,'off MAXW MAXF MAXL last'];
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G)Annals.step(sd)});
DV.on('seaBattle',R=>Annals.atSea(R));
DV.on('personDied',(p,c)=>Annals.died(p,c));
/* ---------- where the books are fed ---------- */
{const D0=War.declare;War.declare=function(a,b,goal,m){const w=D0.apply(this,arguments);if(w&&w.id&&w.dead&&!Annals.war(w.id)){if(!w.why){const s=Annals.weighText(a,b);if(s)w.why=s.replace(/^./,c=>c.toUpperCase())+'.'}Annals.declared(w,a,b,m)}return w};
 const P0=War.peace;War.peace=function(w){const r=P0.apply(this,arguments);if(w.over)Annals.ended(w,w.result);return r};
 const A0=War.after;War.after=function(w,att,def,win,ka,kd,lead){const r=A0.apply(this,arguments);Annals.after(w,att,def,win,ka,kd,lead);Annals.sync(w);return r};
 const R0=Battle.record;Battle.record=function(bt){const old=bt.rec,R=R0.apply(this,arguments);if(!old&&R){const a=R.A.t,b=R.D.t,w=War.list.find(w=>War.live(w)&&(w.a===a&&w.b===b||w.a===b&&w.b===a))||War.list.find(w=>War.live(w)&&(w.a===a||w.b===a)&&[w.a,w.b].some(i=>(Folk.tribes.get(i)||{}).overlord===b||(Folk.tribes.get(b)||{}).overlord===i));Annals.fought(R,w||null)}return R};
 const E0=Siege.end;Siege.end=function(B,S){const was=S.end,r=E0.apply(this,arguments);if(!was&&S.end){const q=this.past[this.past.length-1];if(q&&q.id===S.id)Annals.sieged(q,B&&B.lead||0)}return r};
 const F0=Siege.fall;Siege.fall=function(B,w,t,d){const n0=this.past.length,S=B.sg,r=F0.apply(this,arguments);if(S)Annals.fell(this.past.find(q=>q.id===S.id));return r};
 /* the admiral's name goes into the book with his number */
 const C0=Navy.close;Navy.close=function(B){const id={A:B.A.adm,D:B.D.adm},f0=Annals.fights.length,r=C0.apply(this,arguments);const f=Annals.fights.length>f0&&Annals.fights[Annals.fights.length-1];if(f&&f.k==='sea')for(const k of['A','D'])if(id[k]&&!f[k].lid){f[k].lid=id[k];Annals.led(id[k],f,k)}return r};
 /* the strength of a people is asked once in a round of reasons for war (War.memo) */
 const Q0=War.power;War.power=function(t){const M=this.memo;if(!M)return Q0.apply(this,arguments);let v=M.power.get(t.id);if(v===undefined)M.power.set(t.id,v=Q0.apply(this,arguments));return v};
 /* ---------- what the past does ---------- */
 const O0=Battle.open;Battle.open=function(o){const bt=O0.apply(this,arguments);if(Annals.off)return bt;for(const[k,e]of[['A','D'],['D','A']]){const S=bt[k],E=bt[e],L=S.lead&&Annals.leaders.get(S.lead),kn=S.lead?Annals.know(S.lead,E.t,Folk.tribes.get(S.t)):0;if(kn){S.tac=Math.min(1,S.tac+kn);S.kn=kn}if(L&&L.r>.05){S.ren=L.r;for(const b of bt.blocks){const v=b.s===k?.07*L.r:-.05*L.r;b.mor=cl(b.mor+v,.2,.97);b.base=cl(b.base+v,.2,.97)}if(L.r>.3)bt.turns.push([0,'The '+S.name+' followed '+Annals.full(L)+', whose name the '+E.name+' knew.'])}}return bt};
 const M0=War.motive;War.motive=function(a,b){const m=M0.apply(this,arguments);if(m&&!Annals.off&&m.goal!=='freedom'){const h=Annals.weigh(a,b);if(h){m.score+=h;m.past=h}}return m}}
