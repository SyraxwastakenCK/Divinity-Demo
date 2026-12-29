/* ---- src/sim/routes.js ---- */
'use strict';
/* ===== Trade routes (Phase 7.4) =====
   Roads (roads.js) remembers where feet have worn the land. A route is what keeps feet on it: two peoples who have traded at
   least three times have one, over land or over the sea, and it lasts for as long as someone travels it.
     The way      planned once over the land that is there (Way): easy ground and roads are cheap, mountains and marsh dear. It
                  goes round the land of peoples who are at war with either end, and round woods where robbers are known to sit.
                  Those who walk it keep to it. A route over the sea is the course the ships really sailed.
     Its state    open; unsafe (robbers, armies, unrest); slow (snow on the pass, storm, drought in the desert); quiet (nothing to
                  sell just now); closed: war, a closed market, a siege, a blockade, sickness at the gates, a flood, or no way left
                  but through the land of an enemy. Always with the reason in words.
     Caravans     one trader with one animal opens a route. As more goods go by it he leads a string of two, three, four animals,
                  with bigger loads, and guards walk with him where it is dangerous. They are real people of the village: they
                  fight robbers, and when the leader dies one of them brings the goods home. A caravan on its way to a market
                  that has closed turns back; one that meets enemy soldiers is plundered.
     Small trade  between the caravans pedlars and farmers with a donkey go to and fro. They are not shown one by one: every second
                  day a little of what one end has too much of moves to the other, against goods or coin, out of real stores.
     What follows market dues, contented merchants, tolls and guests for the villages along the way, contact between them. A
                  route that closes angers the merchants of both ends, its goods grow dear (supply.js), and after seven years without a
                  traveller it is given up. The greatest get a name: the Salt Road.
     Regions      peoples whose open routes hang together form one market (regions).
   Cost: every route is looked at once a day, an eighth of them at a time; at most one way is planned at a time.
   Routes.off=1 brings back the single traders without routes. */
const ROUTE_ROAD={grain:'Grain',food:'Bread',salt:'Salt',wood:'Timber',stone:'Stone',hides:'Hide',wool:'Wool',cloth:'Cloth',tools:'Tool',pots:'Potters\'',clay:'Clay',ore:'Ore',metal:'Iron',copper:'Copper',tin:'Tin',silver:'Silver',gold:'Gold',coal:'Coal',medicine:'Healers\'',luxury:'Silk'};
const ROUTE_ST={open:'Open',unsafe:'Unsafe',slow:'Slow',quiet:'Quiet',cut:'Closed'};
const Routes={
  off:0,L:[],old:[],nid:1,M:null,acc:0,seq:0,wa:0,said:0,MAX:180,LV:[0,0,11,28],
  stats:{made:0,cut:0,again:0,lost:0,seized:0,turned:0,guards:0,small:0},
  reset(){this.L=[];this.old=[];this.nid=1;this.M=null;this.acc=this.seq=this.wa=this.said=0;for(const k in this.stats)this.stats[k]=0},
  T(i){return Folk.tribes.get(+i)},
  key(a,b,sea){return Math.min(a,b)+'-'+Math.max(a,b)+(sea?'s':'')},
  map(){if(!this.M){this.M=new Map();for(const r of this.L)this.M.set(r.k,r)}return this.M},
  get(t,o,sea){return t&&o?this.map().get(this.key(t.id,o.id,sea)):undefined},
  byId(i){return i?this.L.find(r=>r.id===i):undefined},
  of(t){return this.L.filter(r=>r.a===t.id||r.b===t.id)},
  ends(r){return[this.T(r.a),this.T(r.b)]},
  name(r){if(r.nm)return r.nm;const[a,b]=this.ends(r);return'the '+(r.sea?'sea road':'road')+' between '+(a?a.camp.name:'a lost village')+' and '+(b?b.camp.name:'a lost village')},
  cap(s){return s.charAt(0).toUpperCase()+s.slice(1)},
  make(t,o,sea,v){if(this.L.length>=this.MAX||this.get(t,o,sea))return this.get(t,o,sea);const r={id:this.nid++,k:this.key(t.id,o.id,sea),a:Math.min(t.id,o.id),b:Math.max(t.id,o.id),sea:sea?1:0,at:W.time,st:'open',why:'',stAt:W.time,n:0,val:v||0,g:{},lv:1,top:1,P:[],len:0,dry:0,ow:[],risk:0,rk:[],q:1,blk:'',pt:-1e9,hk:'',last:W.time,cuts:0,rob:0,nm:''};this.L.push(r);this.map().set(r.k,r);this.stats.made++;return r},
  drop(r){this.L=this.L.filter(q=>q!==r);this.M=null},
  /* ---------- the way ---------- */
  /* who must be kept away from: peoples at war with either end whose land could lie on the way, and known robbers */
  shun(r,a,b){const d=Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y),in2=(x,y)=>Math.hypot(x-a.camp.x,y-a.camp.y)+Math.hypot(x-b.camp.x,y-b.camp.y)<d*1.5+44,H=[],B=[];for(const o of Folk.tribes.values())if(o!==a&&o!==b&&(War.at(a,o)||War.at(b,o))&&in2(o.camp.x,o.camp.y))H.push(o.id);
    for(const q of Outlaws.list)if(!q.over&&q.known&&q.M.length>1&&in2(q.x,q.y))B.push(q);return{H,B,k:H.join()+'|'+B.map(q=>q.id).join()+'|'+(W.brv||0)+'|'+[a,b].map(t=>(t.camp.x|0)+','+(t.camp.y|0)).join()}},
  plan(r,a,b,X){r.pt=W.time;r.hk=X.k;const C0=Way.cost,K0=Way.clear,M0=Way.cache,S=new Set(X.H),O=Polity.own,N=W.N,near=(i,q)=>(i%N-q.x)**2+((i/N|0)-q.y)**2<81,G=this.gate(a),H=this.gate(b);let P=null;
    const swap=S.size||X.B.length;try{if(swap){Way.cache=new Map();Way.cost=function(i){let c=C0.call(this,i);if(!c)return 0;if(O&&S.has(O[i]))c+=9;for(const q of X.B)if(near(i,q))c+=2.5;return c};
        if(O&&S.size)Way.clear=function(x0,y0,x1,y1){const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let k=1;k<n;k++)if(S.has(O[((y0+(y1-y0)*k/n)|0)*N+((x0+(x1-x0)*k/n)|0)]))return false;return K0.call(this,x0,y0,x1,y1)}}
      P=Way.find(G[0],G[1],H[0],H[1])}finally{Way.cost=C0;Way.clear=K0;Way.cache=M0}
    if(!P){r.P=[];r.C=null;r.blk='there is no way left over the land';return}
    r.P=[Math.round(G[0]*10),Math.round(G[1]*10)];for(const q of P)r.P.push(Math.round(q[0]*10),Math.round(q[1]*10));this.cells(r);
    let h=0;const on={};if(O)for(const i of r.C)if(S.has(O[i])){h++;on[O[i]]=(on[O[i]]||0)+1}
    if(h>1){const w=this.T(Object.keys(on).sort((x,y)=>on[y]-on[x])[0]);r.blk='the only way goes through the land of the '+(w?w.name:'enemy')+', and there is war with them'}else r.blk=''},
  /* where the way begins: open ground at the heart of the village (a palace or a wall may stand in the middle) */
  gate(t){const c=t.camp,R=Eco.region(c.x,c.y);for(let r=.8;r<6;r+=.7)for(let k=0;k<12;k++){const a=Math.PI/2+(k%2?-1:1)*Math.ceil(k/2)*.524,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r,i=(y|0)*W.N+(x|0);if(Folk.ok(x,y)&&Eco.region(x,y)>=0&&(R<0||Eco.region(x,y)===R)&&Way.cost(i))return[x,y]}return[c.x,c.y]},
  /* the cells along it, one for every two steps */
  cells(r){const P=r.P,C=[],N=W.N;let len=0;for(let i=2;i<P.length;i+=2){const x0=P[i-2]/10,y0=P[i-1]/10,x1=P[i]/10,y1=P[i+1]/10,d=Math.hypot(x1-x0,y1-y0),n=Math.max(1,Math.round(d/2));len+=d;for(let k=0;k<n;k++){const x=cl((x0+(x1-x0)*k/n)|0,0,N-1),y=cl((y0+(y1-y0)*k/n)|0,0,N-1);C.push(y*N+x)}}r.C=C;r.len=+len.toFixed(1);let s=0;for(const i of C)if(HAB[Env.hk[i]]==='desert')s++;r.dry=C.length?+(s/C.length).toFixed(2):0},
  /* ---------- how it stands ---------- */
  look(r,a,b){const R=[];let q=1,risk=0;const add=(v,w)=>{if(v>=.03){risk+=v;R.push([+v.toFixed(2),w])}},N=W.N,C=r.C||[],near=(x,y,d)=>{for(const i of C)if((i%N-x)**2+((i/N|0)-y)**2<d*d)return true;return false};
    const c=Supply.cut(a,b,r.sea);let st='open',why='';if(c){st='cut';why=c}else if(r.blk&&!r.sea){st='cut';why=r.blk}
    /* whose land it crosses */
    const ow={};if(Polity.own&&!r.sea)for(const i of C){const o=Polity.own[i];if(o&&o!==r.a&&o!==r.b)ow[o]=(ow[o]||0)+1}r.ow=Object.keys(ow).filter(i=>ow[i]>1&&this.T(i)).map(Number);
    /* danger */
    for(const o of Outlaws.list)if(!o.over&&o.M.length&&near(o.x,o.y,10)){add(Math.min(.5,.1+o.M.length*.05),o.known?o.name+(/^(the|The) /.test(o.name)||/band/.test(o.name)?'':' and those with them')+' sit by the way':'robbers are said to sit by the way');break}
    if(!r.sea)for(const w of WarCamp.list)if(w.st!=='to'&&w.st!=='struck'&&w.st!=='out'&&near(w.x,w.y,9)){const h=this.T(w.t);add(h===a||h===b?.12:.35,'the army of the '+(h?h.name:'enemy')+' is camped by it');break}
    if(r.rob>.2)add(Math.min(.35,r.rob*.13),'travellers have been robbed on it');for(const t of[a,b])if(W.time-(t.unrestAt||-1e9)<YEAR*.6){add(.12,'there is unrest at '+t.camp.name);break}
    if(War.of(a).length||War.of(b).length)add(.08,'one end is at war');
    if(!r.sea&&risk>0)for(const s of Strategic.list)if((s.by===r.a||s.by===r.b)&&near(s.x,s.y,7)){risk=Math.max(0,risk-.12);R.push([-.12,'the '+this.T(s.by).name+' keep watch over it']);break}
    risk=cl(risk);
    /* weather, season, water and fire on the way */
    let sl='';if(!r.sea){let cold=0,wet=0,fire=0;const z=Disaster.zones.length;let zk='';for(const i of C){if(W.T[i]+W.so<.15&&(Env.hk[i]===7||Env.hk[i]===6||seasonAt()===3))cold++;if(Disaster.flood.size&&Disaster.flood.has(i))wet++;if(Disaster.burn.size&&Disaster.burn.has(i))fire++;if(z&&!zk){const Z=Disaster.zoneAt(i);if(Z)zk=Z.kind}}
        if(wet>1&&st!=='cut'){st='cut';why='the way is under water'}else if(fire>2&&st!=='cut'){st='cut';why='the land it goes through is burning'}
        if(cold>=2&&cold>C.length*.12){q*=.5;sl='snow lies on the way'}if(zk==='storm'||zk==='cold'||zk==='ash'){q*=.6;sl=sl||(zk==='storm'?'a storm lies over it':zk==='cold'?'a deep cold lies over it':'ash falls on it')}else if((zk==='drought'||zk==='heat'||seasonAt()===1)&&r.dry>.45){q*=.75;sl=sl||'there is little water on the way through the desert'}
        q*=1/(1+Math.max(0,r.len-40)/170)}
    else if(seasonAt()===3){q*=.7;sl='of the winter storms'}
    const rd=!r.sea&&Roads.between(a,b);if(rd&&rd.road)q=Math.min(1,q*(rd.paved?1.25:1.12));
    if(st!=='cut'){if(risk>.3){st='unsafe';why=R.slice().sort((x,y)=>y[0]-x[0])[0][1]}else if(sl){st='slow';why=sl}else if(W.time-r.last>YEAR*2){st='quiet';why='there is little to sell each other just now'}}
    r.risk=+risk.toFixed(2);r.rk=R;r.q=+(q*(1-risk*.5)).toFixed(2);this.turn(r,a,b,st,why)},
  /* its state changes: who minds, and what is told */
  turn(r,a,b,st,why){const was=r.st;r.why=why;if(was===st){if(st==='cut'&&W.time-r.stAt>YEAR*7)this.lose(r,a,b,why);else if(st==='quiet'&&W.time-r.last>YEAR*7)this.lose(r,a,b,'there was nothing left to sell each other');return}
    r.st=st;if(st==='cut'){r.stAt=W.time;r.cuts++;r.cv=+r.val.toFixed(1);this.stats.cut++;const w=Math.min(9,1+r.val*.06);for(const t of[a,b])Statecraft.mem(t,'merchants',-w*(t.members.size>=20?1:.4));
      if(r.lv>=2&&W.time-(r.tk||-1e9)>YEAR*4&&W.time>this.said){r.tk=W.time;r.tc=1;this.said=W.time+YEAR*.3;Folk.event2(a,b,'Nothing goes by '+this.name(r)+' any more: '+why+'.','economy')}}
    else if(was==='cut'){const y=(W.time-r.stAt)/YEAR;r.stAt=W.time;r.last=Math.max(r.last,W.time-YEAR);this.stats.again++;for(const t of[a,b])Statecraft.mem(t,'merchants',Math.min(5,1+(r.cv||0)*.04));if(r.tc){r.tc=0;Folk.event2(a,b,'Traders travel '+this.name(r)+' again'+(y>=1.5?', after '+Math.round(y)+' years':'')+'.','economy')}}
    else r.stAt=W.time},
  lose(r,a,b,why){this.stats.lost++;const A=a||(Folk.graveyard||[]).find(q=>q.id===r.a),B=b||(Folk.graveyard||[]).find(q=>q.id===r.b),nm=o=>o?(o.camp&&o.camp.name)||o.name:'a lost village';this.old.push({nm:r.nm||nm(A)+' and '+nm(B),sea:r.sea,from:r.at,to:W.time,why,top:r.top,n:r.n,a:r.a,b:r.b});if(this.old.length>80)this.old.shift();
    if(r.top>=2&&(a||b)){const s=r.nm?'No one travels '+r.nm+' any more: '+why+'.':'The '+(r.sea?'sea road':'road')+' between '+nm(A)+' and '+nm(B)+' was given up: '+why+'.';if(a&&b)Folk.event2(a,b,s,'economy');else Folk.event(a||b,s,'economy');if(r.top>=3)History.add(a||b,s,'economy')}this.drop(r)},
  /* ---------- a load has changed hands ---------- */
  done(t,o,k1,v1,k2,v2,sea,p){if(this.off||!t||!o)return;let r=this.get(t,o,sea);if(!r){if(!(((t.ties||{})[o.id]||0)>=3)||!sea&&!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))return;r=this.make(t,o,sea);if(!r)return}
    const V=(k,v)=>v>0?v*(k==='coin'?1:TRADE_VAL[k]||1):0,w1=V(k1,v1),w2=V(k2,v2),v=w1+w2;r.n++;r.last=W.time;r.val+=v;for(const[k,x]of[[k1,w1],[k2,w2]])if(x>0&&k!=='coin')r.g[k]=(r.g[k]||0)+x;
    /* market dues, content merchants */
    if(r.lv>=2)for(const e of[t,o]){if((e.era||1)>=2)e.treasury=(e.treasury||0)+Math.min(2.5,v*.035);Statecraft.mem(e,'merchants',.35)}
    /* those who live along the way: guests, tolls, and they come to know both ends */
    if(!sea){for(const h of this.along(r)){Explore.meet(t,h,p);Explore.meet(o,h,p);h.treasury=(h.treasury||0)+Math.min(1,v*.02);r.inn=(r.inn||0)+1}
      for(const i of r.ow){const h=this.T(i);if(!h||!(h.laws||[]).includes('road_toll')||h.allies&&h.allies[t.id]||!Treaty.off&&Treaty.has(t,h,'access'))continue;const x=Math.min(1.2,v*.03,(t.treasury||0)*.2);if(x>.05){t.treasury-=x;h.treasury=(h.treasury||0)+x;h.tolls=(h.tolls||0)+x;r.toll=(r.toll||0)+x}}}
    this.level(r,t,o)},
  along(r){const L=[],N=W.N;if(!r.C)return L;for(const h of Folk.tribes.values()){if(h.id===r.a||h.id===r.b||!Trade.ok(h))continue;for(const i of r.C)if((i%N-h.camp.x)**2+((i/N|0)-h.camp.y)**2<56){L.push(h);break}}return L},
  main(r){return Object.keys(r.g).sort((a,b)=>r.g[b]-r.g[a])},
  level(r,a,b){let l=1;if(r.val>=this.LV[2]*(r.lv>=2?.55:1))l=2;const rd=r.sea||(Roads.between(a,b)||{}).road;if(rd&&r.val>=this.LV[3]*(r.lv>=3?.55:1))l=3;if(l===r.lv)return;const up=l>r.lv;r.lv=l;if(!up||l<=r.top)return;r.top=l;const G=this.main(r),g=G.slice(0,2).map(k=>TRADE_NAME[k]);if(!g.length)return;
    if(l===2)Folk.event2(a,b,(r.sea?'Ships now sail to and fro':'Caravans now go to and fro')+' between '+a.camp.name+' and '+b.camp.name+' all year, mostly with '+g.join(' and ')+'.','economy');
    if(l===3){const n='the '+(ROUTE_ROAD[G[0]]||'Great')+' '+(r.sea?'Passage':'Road'),A=this.src(r,G[0])||a;r.nm=this.L.some(q=>q!==r&&q.nm===n)||this.old.some(q=>q.nm===n)?n+' of '+A.camp.name:n;const s='So much '+TRADE_NAME[G[0]]+' goes '+(r.sea?'over the sea':'')+(r.sea?' ':'')+'between '+a.camp.name+' and '+b.camp.name+' that people call the way '+r.nm+'.';Folk.event2(a,b,s,'economy');History.add(A,s,'economy')}},
  /* the end its main good comes from */
  src(r,k){const[a,b]=this.ends(r);if(!a||!b)return a||b;const v=t=>{const o=t===a?b:a,e=t.mkt&&t.mkt.ex&&t.mkt.ex[k];return e&&e[o.id]||0};return v(a)>=v(b)?a:b},
  /* ---------- the caravan ---------- */
  /* what sets out is fitted to the route: more animals and a bigger load, and guards */
  fit(p,t){const T=p.trade;T.rd=0;T.car=1;const o=this.T(T.to),r=this.get(t,o);if(T.pact||T.stage!=='go'||!o){if(r)T.rd=r.id;T.car=cl(Math.ceil((T.a1||0)/7),1,3);return}
    if(!r)return;T.rd=r.id;if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<16&&r.lv>=2&&T.a1>0&&T.a2>0){const f=(r.lv>=3?1.4:.7)*r.q,S=(e,k)=>k==='coin'?(e.treasury||0)*.3:Math.max(0,Trade.spare(e,e===t?o:t,k)),N=(e,k)=>k==='coin'?1e9:Trade.short(e,k),x=Math.min(f,S(t,T.k1)/T.a1,(N(o,T.k1)-T.a1)/T.a1,S(o,T.k2)/T.a2-1,(N(t,T.k2)-T.a2)/T.a2);if(x>.08){Trade.add(t,T.k1,-T.a1*x);T.a1*=1+x;T.a2*=1+x}}
    T.car=cl(Math.ceil((T.k1==='coin'?T.a2:Math.max(T.a1,T.a2))/6)+(r.lv>=3?1:0),1,4);
    const want=t.members.size<18?0:r.risk>.5?2:r.risk>.22||r.lv>=3?1:0;for(let i=0;i<want;i++){const g=Folk.member(t,q=>q!==p&&Doings.free(q)&&q.age>=18&&q.age<50&&q.hp>.75&&q.energy>.35&&q.hunger<.5&&!(q.preg>0)&&!q.sick&&!q.thrall&&!q.sol&&q.id!==t.chief&&/^(hunter|warrior|guard|herder|woodcutter|builder|farmer|gatherer|)$/.test(q.role||'')).sort((x,y)=>(y.trait.brave||0)+y.skill.hunt-(x.trait.brave||0)-x.skill.hunt)[0];if(!g||t.store<1.4)break;t.store-=.9;T.prov=(T.prov||0)+.9;g.escort=p.id;Folk.done(g);this.stats.guards++;Folk.note(g,'Went with the caravan to '+o.camp.name+' to guard it')}},
  guards(p){const L=[];Folk.near(p,9,q=>{if(q.escort===p.id&&!q.dead)L.push(q)});return L},
  back(p,T){T.stage='back';T.ret=T.a1;T.a2=0;Folk.done(p);p.think=0},
  /* who keeps to the way: the points from here to the end he walks to (null: find your own way) */
  steps(p,tx,ty){const T=p.trade,r=T&&this.byId(T.rd);if(!r||r.sea||r.P.length<6)return null;if(T.wT&&W.time-T.wT<3&&Math.hypot(p.x-T.wx,p.y-T.wy)<.6){T.wn=(T.wn||0)+1;if(T.wn>2)return null}else T.wn=0;T.wT=W.time;T.wx=p.x;T.wy=p.y;
    const P=[];for(let i=0;i<r.P.length;i+=2)P.push([r.P[i]/10,r.P[i+1]/10]);if(Math.hypot(P[0][0]-tx,P[0][1]-ty)<Math.hypot(P[P.length-1][0]-tx,P[P.length-1][1]-ty))P.reverse();if(Math.hypot(P[P.length-1][0]-tx,P[P.length-1][1]-ty)>6)return null;
    let b=0,bd=1e9;for(let i=0;i<P.length;i++){const d=(P[i][0]-p.x)**2+(P[i][1]-p.y)**2;if(d<bd){bd=d;b=i}}/* already past that point: on to the next */if(b+1<P.length&&Math.hypot(P[b+1][0]-p.x,P[b+1][1]-p.y)<Math.hypot(P[b+1][0]-P[b][0],P[b+1][1]-P[b][1])&&Way.clear(p.x,p.y,P[b+1][0],P[b+1][1]))b++;
    if(!Way.clear(p.x,p.y,P[b][0],P[b][1])&&bd>2)return null;const L=P.slice(b,-1);L.push([tx,ty]);return L},
  /* ---------- on the way ---------- */
  watch(){for(const p of Folk.list){const T=p.trade;if(!T||p.dead||!p.tribe)continue;const t=this.T(p.tribe);if(!t)continue;const r=T.rd&&this.byId(T.rd);
      if(r&&r.st==='cut'&&T.stage==='go'&&!T.pact&&!T.tb){const o=this.T(T.to);if(!o||Math.hypot(p.x-o.camp.x,p.y-o.camp.y)>7){T.tb=1;this.stats.turned++;Folk.note(p,'Turned back on the way: '+r.why);this.back(p,T);continue}}
      if(!War.of(t).length||T.sz)continue;const E=[];Folk.near(p,4.5,q=>{if(q.tribe!==p.tribe&&!q.dead&&(q.war||q.sol)&&q.hp>.3){const e=this.T(q.tribe);if(e&&War.at(t,e))E.push(q)}});if(!E.length)continue;const G=this.guards(p).filter(g=>g.hp>.35);
      if(G.length&&!T.fg){T.fg=W.time;G.forEach((g,i)=>{g.stand=E[i%E.length].id;g.standT=W.time;Folk.done(g);g.commit=0});continue}if(G.some(g=>g.stand)&&W.time-T.fg<12)continue;this.seize(p,t,T,E[0],r)}},
  seize(p,t,T,q,r){const e=this.T(q.tribe),go=T.stage==='go',k=go?T.k1:T.k2,v=(go?T.a1:T.a2)*.85,w=v*(k==='coin'?1:TRADE_VAL[k]||1);T.sz=1;if(!(v>.05))return;if(go)T.a1-=v;else T.a2-=v;Trade.add(e,k,v*.8);this.stats.seized++;if(r){r.rob+=1;r.last=W.time}Psyche.feel(p,'fear',.6);Psyche.remember(p,'Lost the goods to the soldiers of the '+e.name,-.4);Folk.done(p);if(go)this.back(p,T);
    if(w>2&&W.time-(t.szT||-1e9)>YEAR){t.szT=W.time;Folk.event2(t,e,'Soldiers of the '+e.name+' stopped a caravan of the '+t.name+' and took '+(k==='coin'?'its coin':'the '+TRADE_NAME[k]+' it carried')+'.','war')}},
  /* ---------- small trade between the caravans ---------- */
  small(r,a,b){if(r.lv<2||/^(cut|quiet)$/.test(r.st)||!Trade.ok(a)||!Trade.ok(b)||!a.mkt||!b.mkt)return;const B=.8*r.lv*r.q*cl(Math.min(a.members.size,b.members.size)/45,.4,2.2),pick=(x,y)=>{let k0='',s0=0,v0=0;for(const k in TRADE_VAL){const h=Math.min(Trade.surplus(x,k),Trade.short(y,k));if(!(h>.3)||typeof Commerce!=='undefined'&&Commerce.ban(x,y,k))continue;const u=Market.rel(y,k)/Market.rel(x,k);if(u>1.1&&u*Math.min(h,3)>s0){s0=u*Math.min(h,3);k0=k;v0=h}}return k0?[k0,v0]:null},A=pick(a,b),C=pick(b,a),pr=k=>Market.deal(a,b,k);let v=0;
    const give=(x,y,k,q)=>{Trade.add(x,k,-q);Trade.add(y,k,q*(1-r.risk*.12));Supply.move(x,y,k,q,r.sea);r.g[k]=(r.g[k]||0)+q*(TRADE_VAL[k]||1)};
    if(A&&C&&A[0]!==C[0]){v=Math.min(B,A[1]*pr(A[0]),C[1]*pr(C[0]));if(v>.15){give(a,b,A[0],v/pr(A[0]));give(b,a,C[0],v/pr(C[0]));v*=2}}
    else if((A||C)&&Supply.pays(a)&&Supply.pays(b)){const D=A||C,x=A?a:b,y=A?b:a,w=Supply.worth(a,b,D[0]);v=Math.min(B,D[1]*w,(y.treasury||0)*.06);if(v>.15){give(x,y,D[0],v/w);Trade.add(y,'coin',-v);Trade.add(x,'coin',v)}}
    if(v>.15){r.val+=v;r.last=W.time;this.stats.small+=v}},
  /* ---------- the markets that hang together ---------- */
  regions(){const U=new Map(),f=i=>{let q=i;while(U.get(q)!==q)q=U.get(q);U.set(i,q);return q};for(const r of this.L){if(r.st==='cut'||r.st==='quiet'||!this.T(r.a)||!this.T(r.b))continue;for(const i of[r.a,r.b])if(!U.has(i))U.set(i,i);U.set(f(r.a),f(r.b))}const G={};for(const i of U.keys())(G[f(i)]||(G[f(i)]=[])).push(this.T(i));
    const val=t=>this.of(t).reduce((s,r)=>s+(r.st==='cut'?0:r.val),0);return Object.values(G).filter(g=>g.length>=2).map(g=>{const v=g.map(val);let c=0;for(let i=1;i<g.length;i++)if(v[i]>v[c])c=i;return{T:g,at:g[c],val:v.reduce((a,b)=>a+b,0)/2}}).sort((a,b)=>b.T.length-a.T.length||b.val-a.val)},
  /* ---------- the clock ---------- */
  daily(r){const[a,b]=this.ends(r);if(!a||!b||a.gone||b.gone){this.lose(r,a,b,'one of its ends is no more');return}r.val*=.917;for(const k in r.g)if((r.g[k]*=.917)<.05)delete r.g[k];r.rob*=.94;
    if(a.moving||b.moving||!Trade.ok(a)||!Trade.ok(b)){if(W.time-r.last>YEAR*4)this.lose(r,a,b,'one of its ends moved away');return}
    if(!r.sea){if(!r.C&&r.P.length)this.cells(r);const X=this.shun(r,a,b);if((X.k!==r.hk&&W.time-r.pt>DAY*(r.blk?1.5:3)||W.time-r.pt>YEAR*6)&&!this.wa){this.wa=1;this.plan(r,a,b,X)}if(!r.P.length&&!r.blk)return}else if(!r.C&&r.P.length)this.cells(r);
    this.look(r,a,b);if(!this.L.includes(r))return;this.level(r,a,b);r.day=(r.day||0)+1;if(r.day%2===0)this.small(r,a,b)},
  tick(sd){this.wacc=(this.wacc||0)+sd;if(this.wacc>=2){this.wacc=0;this.watch();for(const s of Sea.ships){if(s.dead||!s.job||s.job.kind!=='trade'||!s.job.k1||s.job.stage!=='out')continue;const q=s.tr||(s.tr=[]),n=q.length;if(n<160&&(!n||Math.hypot(q[n-2]-s.x*10,q[n-1]-s.y*10)>30))q.push(Math.round(s.x*10),Math.round(s.y*10))}}
    this.acc+=sd;if(this.acc<DAY/8)return;this.acc-=DAY/8;if(this.acc>DAY)this.acc=0;this.wa=0;const s=this.seq=(this.seq+1)%8;for(const r of this.L.slice())if(r.id%8===s)this.daily(r)},
  /* ---------- worlds from before, and spoiled data ---------- */
  /* an older world: who has traded three times has a route already. Nothing is told of it. */
  seed(){for(const t of Folk.tribes.values())for(const i in t.ties||{}){const o=this.T(i);if(!o||t.id>o.id||!(t.ties[i]>=3)||!Trade.ok(t)||!Trade.ok(o)||Math.hypot(t.camp.x-o.camp.x,t.camp.y-o.camp.y)>160)continue;const sea=!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y);if(sea&&!((t.seaTo||{})[o.id]||(o.seaTo||{})[t.id]))continue;const r=this.make(t,o,sea,Math.min(16,2+t.ties[i]*.35)/(.6+Math.hypot(t.camp.x-o.camp.x,t.camp.y-o.camp.y)/60));if(!r)return;r.n=t.ties[i];r.at=Math.max(0,W.time-YEAR*Math.min(60,t.ties[i]));r.lv=r.top=r.val>=this.LV[2]?2:1;for(const[x,y]of[[t,o],[o,t]]){const E=x.mkt&&x.mkt.ex||{};for(const k in E)if(E[k][y.id])r.g[k]=(r.g[k]||0)+E[k][y.id]*(TRADE_VAL[k]||1)}if(sea){const p=Sea.pier(t),q=Sea.pier(o);if(p&&q)r.P=[p.pier.x,p.pier.y,q.pier.x,q.pier.y].map(v=>Math.round(v*10))}}},
  mend(){this.M=null;const num=v=>typeof v==='number'&&isFinite(v);if(!Array.isArray(this.L))this.L=[];if(!Array.isArray(this.old))this.old=[];const K=new Set();this.L=this.L.filter(r=>{if(!r||typeof r!=='object'||!num(r.id)||!this.T(r.a)||!this.T(r.b)||r.a===r.b)return false;r.k=this.key(r.a,r.b,r.sea);if(K.has(r.k))return false;K.add(r.k);for(const k of['val','n','risk','rob','cuts','len','dry'])if(!num(r[k])||r[k]<0)r[k]=0;for(const k of['at','last','stAt'])if(!num(r[k]))r[k]=W.time;if(!num(r.pt))r.pt=-1e9;if(!num(r.q))r.q=1;r.lv=cl(r.lv|0,1,3);r.top=Math.max(r.lv,cl(r.top|0,1,3));if(!ROUTE_ST[r.st])r.st='open';if(!Array.isArray(r.P)||r.P.length%2||!r.P.every(num))r.P=[];if(!r.P.length)r.pt=-1e9;if(!r.g||typeof r.g!=='object')r.g={};for(const k in r.g)if(!TRADE_VAL[k]||!num(r.g[k]))delete r.g[k];if(!Array.isArray(r.ow))r.ow=[];if(!Array.isArray(r.rk))r.rk=[];r.why=String(r.why||'');r.blk=String(r.blk||'');r.nm=String(r.nm||'');r.C=null;return true}).slice(0,this.MAX);
    this.old=this.old.filter(q=>q&&num(q.to));this.nid=Math.max(num(this.nid)?this.nid:1,1+this.L.reduce((m,r)=>Math.max(m,r.id),0));if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['made','cut','again','lost','seized','turned','guards','small'])if(!num(this.stats[k]))this.stats[k]=0;for(const k of['acc','seq','wa','said'])if(!num(this[k]))this[k]=0;for(const p of Folk.list)if(p.escort){const L=Folk.byId.get(p.escort);if(!L||!L.trade)p.escort=0}if(!this.L.length&&!this.off)this.seed()},
};
SAVE_MODS.Routes=[()=>Routes,'off M MAX LV wacc'];
DV.on('worldReset',()=>Routes.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes&&Env.G&&!Routes.off)Routes.tick(sd)});
/* a guard walks beside the one who leads the animals, eats what the caravan carries, sleeps when it sleeps */
Doings.add('escort',{name:'Guarding a caravan',commit:2,work(p){if(Folk.arrived(p,.7))p.stT>3&&Folk.done(p)},why:p=>{const L=Folk.byId.get(p.escort);return L?'Walks with '+L.name+' and the goods.':''}});
Doings.drive((p,t,c)=>{if(!p.escort)return false;const L=Folk.byId.get(p.escort);if(!L||L.dead||!L.trade||L.tribe!==p.tribe||p.war){p.escort=0;if(t&&!p.war&&!p.trip&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>14){Journey.start(p,t,'home',t.camp.x,t.camp.y,{});if(p.trip)p.trip.stage='back'}return false}
  if(p.hunger>.5&&L.trade.prov>0){const k=Math.min(L.trade.prov,p.hunger-.1);L.trade.prov-=k;p.hunger-=k}if(p.thirst>.65||p.hunger>.75)return false;const d=Math.hypot(p.x-L.x,p.y-L.y);if(L.state==='sleep'&&d<4){if(p.state!=='sleep')Folk.set(p,'sleep');return true}
  const s=p.id%2?1:-1,x=L.x-(L.face||1)*.4,y=L.y+s*.75;Folk.set(p,'escort',Folk.ok(x,y)?x:L.x,Folk.ok(x,y)?y:L.y,d>7&&p.energy>.2?1:0);return true});
/* where it meets the rest */
{const F=Doings.free;Doings.free=function(p){return F.apply(this,arguments)&&!p.escort};
 const D=Diplomacy.trade;Diplomacy.trade=function(t,o){const v=D.apply(this,arguments);if(!v||Routes.off)return v;const r=Routes.get(t,o);return r&&r.blk&&Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)?0:v};
 const B=Roads.boost;Roads.boost=function(t,o){const v=B.apply(this,arguments);if(Routes.off)return v;const r=Routes.get(t,o);return r?v*(1+(r.lv-1)*.12)*(.45+.55*r.q):v};
 const G=Trade.decide;Trade.decide=function(p,t){if(p.trade&&t&&!Routes.off&&p.trade.rd===undefined)Routes.fit(p,t);return G.apply(this,arguments)};
 const A=Trade.arrive;Trade.arrive=function(p,t){const T=p.trade,go=T&&T.stage==='go'&&!T.pact,o=go&&Folk.tribes.get(T.to),a=go?T.a1:0,r=A.apply(this,arguments);if(o&&T.stage==='back'&&T.a2>0&&p.trade===T)Routes.done(t,o,T.k1,a-(T.ret||0),T.k2,T.a2,0,p);return r};
 const S=Sea.barter;Sea.barter=function(t,s){const J=s.job,o=J&&J.k1&&Folk.tribes.get(J.to),r=S.apply(this,arguments);if(o&&s.load[J.k2]>0&&!Routes.off){Routes.done(t,o,J.k1,J.a1-(s.load[J.k1]||0),J.k2,s.load[J.k2],1);const q=Routes.get(t,o,1);if(q&&s.tr&&s.tr.length>=4){q.P=s.tr.slice();Routes.cells(q)}}s.tr=null;return r};
 const W0=Way.plan;Way.plan=function(p,st,tx,ty){if(st==='trade'&&p.trade&&p.trade.rd&&!Routes.off&&!(p.swim>W.time)){if(p.path&&p.path.length&&p.state===st&&p.wayTo&&Math.hypot(p.wayTo[0]-tx,p.wayTo[1]-ty)<4)return W0.apply(this,arguments);if(Math.hypot(tx-p.x,ty-p.y)>7){const L=Routes.steps(p,tx,ty);if(L&&L.length){p.wayTo=[tx,ty];return L}}}return W0.apply(this,arguments)};
 const K=Folk.die;Folk.die=function(p,c,by){const T=p&&!p.dead&&p.trade,t=T&&Folk.tribes.get(p.tribe),g=T&&!Routes.off?Routes.guards(p).filter(q=>q.hp>.2)[0]:null,r=K.apply(this,arguments);if(g&&p.dead){g.escort=0;g.stand=0;p.trade=null;g.trade=T;T.path=T.path||[];g.pk=null;if(t&&(t.tradeOut===p.id||!t.tradeOut)&&!T.pact)t.tradeOut=g.id;if(T.pact&&t&&typeof Treaty!=='undefined')for(const q of Treaty.L)if(q.id===T.pact)for(const x of q.give||[])if(x.out===p.id)x.out=g.id;for(const q of Folk.list)if(q.escort===p.id)q.escort=g.id;Folk.done(g);Folk.note(g,'Took the lead of the caravan when '+p.name+' died')}return r};
 /* robbers and guards: nobody touches the goods while a guard stands */
 const R=DOINGS.rob.work;DOINGS.rob.work=function(p){const q=Folk.byId.get(p.tgt);if(Routes.off||!q||q.dead||!q.trade)return R.apply(this,arguments);if(Math.hypot(q.x-p.x,q.y-p.y)<3){const L=Routes.guards(q).filter(g=>g.hp>.34&&Math.hypot(g.x-p.x,g.y-p.y)<6);if(L.length){const g=L.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(!g.stand){g.stand=p.id;g.standT=W.time;Folk.done(g);g.commit=0}p.stand=g.id;p.standT=W.time;return}}
  const T=q.trade,v0=(T.a1||0)+(T.a2||0),r=R.apply(this,arguments);if(q.trade===T&&(T.a1||0)+(T.a2||0)<v0-.05){const x=Routes.byId(T.rd);if(x)x.rob+=1}return r};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);const m=()=>{try{Routes.mend()}catch(e){console.warn('Routes.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}

;
