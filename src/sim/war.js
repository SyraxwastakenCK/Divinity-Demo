/* ---- src/sim/war.js ---- */
'use strict';
/* ===== Phase 3.8: diplomacy and war =====
   Why peoples go to war   every half day each pair of peoples within reach weighs it (War.motive): an old feud, cold
                relations, hunger next to a full granary, a ruler who is ambitious, bold or cruel, angry warriors, the
                levy, the strength of each side, the distance. A just, wise or generous ruler, open roads and guest right
                weigh against it, and a truce forbids it. The aim follows from the motive: a raid for plunder, revenge for
                a feud, conquest (a realm of the Early Medieval age or later against a much weaker people), or the
                freedom of a vassal from its lord. A strong realm may first demand submission: the weaker people bows
                and becomes its vassal, or refuses and is attacked.
   Allies       allies are called to the war and add their warriors to the battles (by marriage alliance, pact of
                friendship or vassalage).
   Battles      the attackers gather a war band (adults of fighting age; more with the levy) under the marshal or the
                boldest, and march on the enemy's camp. Near the camp the defenders rally and the rest hide in their
                houses. Each fighter picks the nearest enemy, closes in, and strikes or shoots (bows reach further, the
                tools of the age hit harder); the badly wounded flee home. The raiders win when no defender stands and
                they reach the fire: they carry off food and goods and may burn a building. They lose when they are all
                dead or fled, and turn back when the fight drags on. Battles the god is not watching (far from the view)
                are fought out by the same rules in one reckoning, so a world of many peoples keeps its wars.
   Peace        a war ends when its aim is met, when one side is exhausted, or when it has gone on too long: a raid
                ends with the plunder, revenge with blood, conquest with the enemy as vassals and tribute, freedom with
                independence. A truce of two years follows.
   Adding a war aim: WAR_GOALS, a line in War.motive, and its end in War.judge. */
Object.assign(FOLK_STATE,{march:'Marching to war',fight:'Fighting',flee:'Fleeing the battle',hide:'Hiding from raiders'});
Object.assign(COMMIT,{march:300,fight:300,flee:300,hide:300});
const WAR_GOALS={
  raid:{name:'raid',won:'carried off their plunder'},
  revenge:{name:'blood feud',won:'took their revenge'},
  conquest:{name:'war of conquest',won:'forced them to bow'},
  place:{name:'war for a place',won:'took the place they had fought for'},
  freedom:{name:'war of independence',won:'won their freedom'},
};
const War={
  list:[],battles:[],nid:1,
  /* ---------- helpers ---------- */
  live(w){return!w.over&&Folk.tribes.has(w.a)&&Folk.tribes.has(w.b)},
  /* while everyone's reasons for war are gone through (tick), nothing changes: strength, pacts and who is at war with whom are
     then asked once for each people, not once for each pair. null at any other time */
  memo:null,
  fresh(){const at=new Map();for(const w of this.list)if(this.live(w)){const k=w.a*1e6+w.b,q=w.b*1e6+w.a;if(!at.has(k))at.set(k,w);if(!at.has(q))at.set(q,w)}return this.memo={at,power:new Map(),pacts:new Map()}},
  at(a,b){if(this.memo)return this.memo.at.get(a.id*1e6+b.id);const x=a.id,y=b.id;for(const w of this.open())if((w.a===x&&w.b===y||w.a===y&&w.b===x)&&this.live(w))return w},
  /* the wars not over yet: a few, of the hundreds an old world has seen */
  open(){const L=this.list,n=L.length;if(this.opL!==L||this.opN!==n||this.opT!==W.time||this.opE!==L[n-1]){this.opL=L;this.opN=n;this.opT=W.time;this.opE=L[n-1];this.op=L.filter(w=>!w.over)}return this.op},
  of(t){const i=t.id;return this.open().filter(w=>(w.a===i||w.b===i)&&this.live(w))},
  enemy(t,o){return!!(t&&o&&this.at(t,o))},
  able(p,t){return p.age>=16&&p.age<56&&p.hp>.55&&!(p.preg>.3)&&p.role!=='infant'&&p.role!=='child'&&!p.trade&&!p.away&&!p.ship&&!p.crew&&!p.pilgrim&&p.state!=='carried'},
  /* fighting strength: each able adult, better with skill, a bow and the tools of the age */
  str(p,t){t=t||{};return(.55+p.skill.hunt*.45+(p.trait.brave-.5)*.3)*Mining.might(t)*(t.knows&&t.knows.bow?1.12:1)},
  power(t){let s=0;for(const id of t.members){const p=Folk.byId.get(id);if(p&&!p.dead&&this.able(p,t))s+=this.str(p,t)}return s},
  dist(a,b){return Math.hypot(a.camp.x-b.camp.x,a.camp.y-b.camp.y)},
  ev(t,s,big){Folk.event(t,s,'war')},
  rulerT(t){return typeof Statecraft!=='undefined'?Statecraft.traits(t):[]},
  /* ---------- why go to war ---------- */
  motive(a,b){if(a.members.size<8||b.members.size<5)return null;if(a.truce&&a.truce[b.id]>W.time)return null;if(a.allies&&a.allies[b.id])return null;
    if(a.overlord===b.id){/* a vassal that feels strong and hates its lord */const r=typeof Statecraft!=='undefined'?Statecraft.rel(a,b):0;return r<-10&&this.power(a)>this.power(b)*.8?{score:70,goal:'freedom'}:null}
    if(b.overlord===a.id)return null;
    const d=this.dist(a,b);if(d>75)return null;const pa=this.power(a),pb=(this.power(b)+(b.allies?Object.keys(b.allies).length*2:0))*(typeof Fort!=='undefined'?Fort.bonus(b):1),ratio=pa/Math.max(1,pb);
    const rel=typeof Statecraft!=='undefined'?Statecraft.rel(a,b):0,feud=typeof Polity!=='undefined'&&Polity.feud(a,b),T=this.rulerT(a),L=a.laws||[];
    const da=a.store/Math.max(1,a.members.size*.67),db=b.store/Math.max(1,b.members.size*.67);
    let s=0,goal='raid';
    if(feud){s+=40;goal='revenge'}
    if(rel<-30)s+=(-rel-30)*.8;
    if(da<1.5&&b.store>a.store*3+20){s+=30;goal=feud?'revenge':'raid'}
    s+=Mining.envy(b)*(T.includes('just')||T.includes('wise')?.4:1);if(T.includes('ambitious'))s+=14;if(T.includes('bold'))s+=12;if(T.includes('cruel'))s+=10;if(T.includes('just'))s-=14;if(T.includes('wise'))s-=14;if(T.includes('generous'))s-=10;
    {const R=typeof Relations!=='undefined'&&!Relations.off&&Relations.get(a,b);if(R)for(const f of R.F){if(f[0]==='crowd')s-=f[1]*1.6;else if(f[0]==='rival')s-=f[1]*.9}}   /* too little land for both, or two who both want to be the first */
    if(typeof Statecraft!=='undefined'&&Statecraft.op(a,'warriors')<35)s+=10;
    if(L.includes('levy'))s+=8;if(L.includes('open_roads'))s-=10;if(L.includes('hospitality'))s-=6;
    if(ratio>1.3)s+=Math.min(25,(ratio-1.3)*25);if(ratio<.85)s-=45;
    if(d>50)s-=(d-50)*.8;
    if((a.ties||{})[b.id]>=3)s-=12;
    if((a.era||1)>=3&&ratio>1.6&&!b.overlord&&(Polity.gov(a).hereditary||a.gov&&a.gov.type==='kingdom')&&!feud&&da>=1.5)goal='conquest';
    return{score:s,goal,ratio}},
  /* ---------- every half day ---------- */
  tick(){if(!W||!Folk.tribes)return;this.list=this.list.filter(w=>!w.over||W.time-w.end<YEAR*20);
    const T=[...Folk.tribes.values()].filter(t=>t.members.size>=5);
    if(this.slow){/* in play one people after the other thinks about its neighbours, in the first half of the half day: all at once was a stop of half a second in a full world */
      const P={power:new Map(),pacts:new Map()};const n=Math.ceil(T.length/16),L=[],at=new Map();for(const a of T)for(let k=0;k<n;k++)L.push(a);Turns.go('warwish',L,DAY*.3,a=>{const k=at.get(a)||0;at.set(a,k+1);this.wish(a,n>1?T.filter((_,i)=>i%n===k%n):T,P)})}else for(const a of T)this.wish(a,T);
    for(const w of this.list){if(!this.live(w)){if(!w.over){w.over=1;w.end=W.time}continue}
      const a=Folk.tribes.get(w.a),b=Folk.tribes.get(w.b);if(w.battle)continue;
      if(this.judge(w,a,b))continue;
      if(W.time>=w.next){const counter=w.score<0&&Math.random()<.35;this.launch(w,counter?b:a,counter?a:b)}}},
  /* does this people want war with one of the others? P: strengths and treaties already asked in this round */
  wish(a,T,P){this.fresh();if(P)Object.assign(this.memo,P);try{for(const b of T){if(a===b||b.gone||!b.members.size||this.at(a,b))continue;const m=this.motive(a,b);if(!m||m.score<50)continue;
      if(Math.random()<(m.score-50)/420){this.memo=null;this.declare(a,b,m.goal,m);this.fresh();if(P){P.pacts.clear();Object.assign(this.memo,P)}}}}finally{this.memo=null}},
  declare(a,b,goal,m){
    const ra=Folk.byId.get(a.chief),T=ra&&typeof Polity!=='undefined'?'the '+Polity.title(a,ra)+' '+ra.name:'the '+a.name;
    /* a strong realm first demands submission */
    if(goal==='conquest'&&m&&m.ratio>2.2){const rb=Folk.byId.get(b.chief),bold=rb&&rb.trait.brave>.62;
      if(!bold&&Math.random()<.55){b.overlord=a.id;b.vassalAt=W.time;const s='Faced with the might of the '+a.name+', the '+b.name+' bowed to the demand of '+T+' and became their vassals, without a blow.';Folk.event2(a,b,s,"war");if(typeof History!=='undefined')History.add(a,'The '+b.name+' submitted to the '+a.name+' without a fight.','war');return null}
      const s='The '+b.name+' refused the demand of '+T+' to submit.';Folk.event2(a,b,s,"war")}
    const w={id:this.nid++,a:a.id,b:b.id,goal,since:W.time,next:W.time+DAY*(.3+Math.random()*.5),score:0,battles:0,dead:{a:0,b:0},fought:{a:0,b:0},loot:0,allyA:[],allyB:[]};this.list.push(w);
    for(const[id,at]of Object.entries(b.allies||{})){const o=Folk.tribes.get(+id);if(o&&o!==a&&!this.at(o,a)){w.allyB.push(o.id)}}
    for(const[id,at]of Object.entries(a.allies||{})){const o=Folk.tribes.get(+id);if(o&&o!==b&&!w.allyB.includes(o.id))w.allyA.push(o.id)}
    for(const v of Polity.vassals(b))if(v!==a&&!w.allyB.includes(v.id))w.allyB.push(v.id);
    const why={raid:'for plunder',revenge:'to avenge the old feud',conquest:'to make them vassals',freedom:'to throw off their rule',holy:'for their gods',claim:'over what they had claimed',throne:'for the throne',relic:'for '+(m&&m.placeName||'a treasure'),justice:'for a murder done in the dark',captives:'to bring their people home',league:'with those who had sworn to stand against them',place:'for '+(m&&m.placeName||'a place both wanted')}[goal]||'';
    const s=T.charAt(0).toUpperCase()+T.slice(1)+' went to war against the '+b.name+' '+why+'.'+(w.allyB.length?' The '+w.allyB.map(i=>Folk.tribes.get(i).name).join(' and the ')+' stood by the '+b.name+'.':'');
    Folk.event2(a,b,s,"war");for(const i of w.allyA.concat(w.allyB)){const o=Folk.tribes.get(i);if(o)this.ev(o,s)}
    if(typeof History!=='undefined')History.add(a,'War: the '+a.name+' against the '+b.name+' ('+WAR_GOALS[goal].name+').','war');
    if(typeof Statecraft!=='undefined'){Statecraft.mem(a,'warriors',8);Statecraft.mem(a,'commons',-4);Statecraft.mem(a,'merchants',-6)}
    return w},
  /* ---------- when does it end ---------- */
  judge(w,a,b){const age=W.time-w.since,pa=this.power(a),pb=this.power(b);
    let end=null;
    if(w.goal==='raid'&&w.score>=2)end='won';
    else if((w.goal==='claim'||w.goal==='relic'||w.goal==='justice'||w.goal==='captives')&&w.score>=2)end='won';
    else if(w.goal==='place'&&w.score>=1)end='won';
    else if(w.goal==='revenge'&&(w.score>=1||w.battles>=2&&w.dead.b>=2))end='won';
    else if((w.goal==='conquest'||w.goal==='freedom')&&w.score>=3)end='won';
    else if(w.score<=-2||pa<pb*.45||w.dead.a>a.members.size*.3)end='lost';
    else if((age>YEAR*1.2||w.battles>=6)&&!(age<YEAR*2.2&&w.battles<9&&this.battles.some(B=>B.cmd&&B.w===w&&B.phase!=='home')))end='weary';
    if(!end)return false;this.peace(w,a,b,end);return true},
  peace(w,a,b,end){w.over=1;w.end=W.time;w.result=end;const g=WAR_GOALS[w.goal],ty=W.time+YEAR*2;(a.truce||(a.truce={}))[b.id]=ty;(b.truce||(b.truce={}))[a.id]=ty;
    let s;
    if(end==='won'){
      if(w.goal==='conquest'){b.overlord=a.id;b.vassalAt=W.time;s='The '+b.name+' were beaten and bowed to the '+a.name+': they are their vassals now and pay them tribute.'}
      else if(w.goal==='freedom'){a.overlord=0;s='The '+a.name+' won their freedom from the '+b.name+'.'}
      else if(w.goal==='revenge'){if(a.feud)delete a.feud[b.id];if(b.feud)delete b.feud[a.id];s='The '+a.name+' took their revenge on the '+b.name+', and the blood feud was ended.'}
      else if(w.goal==='place'&&typeof Strategic!=='undefined')s=Strategic.cede(w,a,b);
      else if(w.goal==='claim'){const x=Math.min(b.treasury||0,10+a.members.size*.1);b.treasury=(b.treasury||0)-x;a.treasury=(a.treasury||0)+x;s='The '+a.name+' took from the '+b.name+' what they had claimed.'}
      else s=w.goal==='raid'?'The raids of the '+a.name+' on the '+b.name+' ended: they had '+g.won+'.':'The '+g.name+' of the '+a.name+' against the '+b.name+' ended: they '+g.won+'.'}
    else if(end==='lost'){const x=Math.min(a.treasury||0,15);a.treasury=(a.treasury||0)-x;b.treasury=(b.treasury||0)+x;s='The '+a.name+' gave up their '+g.name+' against the '+b.name+(x>1?' and paid them '+Math.round(x)+' in reparations':'')+'.';
      if(w.goal==='freedom'&&a.overlord===b.id){a.treasury=0}}
    else s='Worn out by the fighting, the '+a.name+' and the '+b.name+' made peace.';
    s+=' '+(w.dead.a+w.dead.b)+' fell in '+w.battles+' battle'+(w.battles===1?'':'s')+'. A truce of two years was sworn.';
    Folk.event2(a,b,s,"war");if(typeof History!=='undefined')History.add(a,'Peace between the '+a.name+' and the '+b.name+(end==='won'?': the '+a.name+' '+g.won+'.':end==='lost'?': the '+b.name+' held.':'.'),'war');
    if(typeof Statecraft!=='undefined'){const R=x=>x.reign||(x.reign={});if(end==='won'){Statecraft.mem(a,'warriors',10);Statecraft.mem(a,'commons',4)}else{Statecraft.mem(a,'warriors',-8);Statecraft.mem(a,'commons',-8)}
      if(a.rel)a.rel[b.id]=(a.rel[b.id]||0)+10;if(b.rel)b.rel[a.id]=(b.rel[a.id]||0)+10}},
  /* ---------- a battle ---------- */
  band(att,max){const R=Folk.byId.get(att.council&&att.council.marshal)||null,L=att.laws||[],k=L.includes('levy')?.55:.4;
    const A=Folk.member(att,p=>this.able(p,att)).sort((x,y)=>(y.sex==='M')-(x.sex==='M')||this.str(y,att)-this.str(x,att));
    const n=Math.max(3,Math.min(max||40,Math.round(A.length*k)+1));const S=typeof Military!=='undefined'?Military.band(att,n,max||40):null;if(S)return S;   /* the army, if there is one (military.js) */const out=A.slice(0,n);if(R&&!out.includes(R)&&this.able(R,att))out[out.length-1]=R;return out},
  near(t){const bx=Eco.box;if(!bx)return false;const m=20;return t.camp.x>bx[0]-m&&t.camp.x<bx[2]+m&&t.camp.y>bx[1]-m&&t.camp.y<bx[3]+m},
  launch(w,att,def){const F=this.band(att);if(F.length<3){w.next=W.time+DAY;return}w.battles++;const side=att.id===w.a?'a':'b';
    /* allies send a few warriors (reckoned in, not walking) */
    const allies=(side==='a'?w.allyA:w.allyB).map(i=>Folk.tribes.get(i)).filter(Boolean),dallies=(side==='a'?w.allyB:w.allyA).map(i=>Folk.tribes.get(i)).filter(Boolean);
    const sup=Military.provision(att,F);w.sup=sup;const lead=Military.leader(att,F)||F.find(p=>att.council&&p.id===att.council.marshal)||F.slice().sort((x,y)=>y.trait.brave-x.trait.brave)[0];
    if(this.near(att)||this.near(def)){const B={w,att:att.id,def:def.id,side,F:F.map(p=>p.id),D:new Set(),H:new Set(),start:W.time,sup,phase:'march',lead:lead.id,inCamp:0,
        bonusA:allies.reduce((s,o)=>s+this.power(o)*.15,0),bonusD:dallies.reduce((s,o)=>s+this.power(o)*.15,0),dead:{att:0,def:0},rally:0};
      w.battle=B;this.battles.push(B);for(const p of F){p.war={B,side:'att'};Folk.done(p);p.think=0}
      this.ev(att,lead.name+' led '+F.length+' warriors of the '+att.name+' against '+def.camp.name+'.');this.ev(def,'A war band of the '+att.name+', '+F.length+' strong, was seen marching on '+def.camp.name+'!');return}
    this.reckon(w,att,def,F,allies,dallies,lead)},
  /* a battle far from the god's eye, reckoned in one go by the same odds */
  reckon(w,att,def,F,allies,dallies,lead){
    const D=Folk.member(def,p=>this.able(p,def)).concat((w.help||[]).map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead));/* and friends who came to help (command.js) */const walls0=Settle.of(def).some(b=>b.done&&/keep|castle|citadel|palisade|stone_wall|fortified|watchtower/.test(b.kind))?1.25:1,fb=typeof Fort!=='undefined'?Fort.bonus(def)+((def.laws||[]).includes('wall_watch')&&Fort.standing(def)?.12:0):1,walls=Math.max(walls0,fb);
    const pass=w.shield||1;let sa=F.reduce((s,p)=>s+this.str(p,att),0)*(.8+.2*(w.sup==null?1:w.sup))*(w.camp||1)*(w.led||1)+allies.reduce((s,o)=>s+this.power(o)*.15,0),sd=(D.reduce((s,p)=>s+this.str(p,def),0)*1.25+dallies.reduce((s,o)=>s+this.power(o)*.15,0))*walls*pass;   /* and a pass held on the way (strategic.js) */
    let ka=0,kd=0;/* the battle itself, body against body (battle.js); without it the old throw of the dice */
    if(typeof Battle!=='undefined'&&F.length>=2&&D.length>=2){const q=Battle.reckoned(w,att,def,F,D,sa,sd,lead);for(const[p,k]of q.dead){if(k==='A'){Folk.die(p,'killed fighting the '+def.name);ka++}else{Folk.die(p,'killed defending '+def.camp.name+' against the '+att.name);kd++}}this.after(w,att,def,q.win,ka,kd,lead,false);q.after();return}
    const win=Math.random()<sa*sa/(sa*sa+sd*sd);
    for(const p of F)if(Math.random()<.22*sd/(sa+sd)*(win?.7:1.4)){Folk.die(p,'killed fighting the '+def.name);ka++}
    for(const p of D)if(Math.random()<.22*sa/(sa+sd)*(win?1.4:.7)){Folk.die(p,'killed defending '+def.camp.name+' against the '+att.name);kd++}
    this.after(w,att,def,win,ka,kd,lead,false)},
  /* the end of a battle: plunder, fire, the chronicle */
  after(w,att,def,win,ka,kd,lead,seen){const sa=att.id===w.a;w.dead[sa?'a':'b']+=ka;w.dead[sa?'b':'a']+=kd;w.score+=(win?1:-1)*(sa?1:-1);w.next=W.time+DAY*(.6+Math.random()*.8);w.battle=null;
    let loot='';
    if(win){const take=def.store*(w.mild?.16:.25);def.store-=take;att.store+=take;let goods=0;for(const k of['wood','stone','tools','pots','hides','ore','metal','gold','grain']){const x=(def.res[k]||0)*.2;if(x>0){def.res[k]-=x;att.res[k]=(att.res[k]||0)+x;goods+=x}}w.loot+=take+goods;
      loot=' They carried off '+Math.round(take)+' meals'+(goods>1?' and goods':'');
      if(!w.mild&&Math.random()<.35){const B=Settle.of(def).filter(b=>b.done&&!b.abandoned&&/shelter|storage|workshop|pen/.test(SHELTER[b.kind].cat));const b=B[Math.floor(Math.random()*B.length)];if(b){b.abandoned=W.time;b.burnt=1;loot+=' and burned the '+this.bname(b)}}
      if(!w.mild&&typeof Fort!=='undefined'&&Fort.standing(def))loot+=Fort.harm(def);
      loot+='.';if(typeof Statecraft!=='undefined'){Statecraft.mem(def,'commons',-8);Statecraft.mem(def,'warriors',-6)}}
    const L=lead?lead.name:'the war band',s=(win?(w.mild?def.camp.name+' opened its gate to the '+att.name+' under '+L+'.':'The warriors of the '+att.name+' under '+L+' broke the defence of '+def.camp.name+'.')+loot:'The '+def.name+' drove the warriors of the '+att.name+' from '+def.camp.name+'.'+(typeof Fort!=='undefined'&&Fort.standing(def)&&Fort.ring(def).gateHp>0?' The walls held.':''))+' '+(ka+kd?ka+' of the '+att.name+' and '+kd+' of the '+def.name+' fell.':'No one fell.');
    Folk.event2(att,def,s,'war')},
  bname(b){return(SHELTER[b.kind]?SHELTER[b.kind].name:b.kind).toLowerCase()},
  /* ---------- a battle the god is watching: every fighter, every blow (from Folk.step) ---------- */
  step(dt){if(!this.battles.length)return;for(const B of this.battles.slice())this.fight(B,dt)},
  fight(B,dt){const att=Folk.tribes.get(B.att),def=Folk.tribes.get(B.def),w=B.w;
    if(!att||!def){this.finish(B,!!att);return}
    const C=def.camp,F=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B);
    const active=F.filter(p=>p.war.side==='att'&&p.war.stage!=='flee');
    /* the march */
    const G=typeof Fort!=='undefined'&&Fort.standing(def)&&Fort.ring(def).gateHp>0?Fort.gate(def):null;
    if(B.phase==='march'){let close=0;const X=G?G.ox:C.x,Y=G?G.oy:C.y;for(const p of active){const d=Math.hypot(p.x-X,p.y-Y);if(d<(G?6:10))close++;
        /* water skins and dried food for the road; they fill the skins at every water they pass */
        if(p.kitB!==w.start&&p.kitB!==B.start){p.kitB=B.start;p.kitW=2.4;p.kitF=1.4*(B.sup==null?1:B.sup)}const at=Eco.atWater(Folk.idx(p));if(at){p.thirst=Math.min(p.thirst,.05);p.kitW=2.4}else if(p.thirst>.5&&p.kitW>0){const k=Math.min(p.kitW,p.thirst-.1);p.kitW-=k;p.thirst-=k}if(p.hunger>.55&&p.kitF>0){const k=Math.min(p.kitF,p.hunger-.15);p.kitF-=k;p.hunger-=k}const q=WarCamp.next(p,B,X,Y),fin=q[0]===X&&q[1]===Y;WarCamp.aim(p,q[0],q[1],fin?G?1.6:2.6:0)}
      if(close>=Math.max(1,active.length*.4)){B.phase=G?'siege':'fight';if(G){B.n0=active.length;B.s0=W.time;this.ev(def,'The war band of the '+att.name+' found the gate of '+C.name+' barred and began to batter it.')}}
      if(W.time-B.start>DAY*2.5){this.finish(B,false,'turned back');return}}
    /* the defenders rally; the others hide at home */
    if((B.phase==='fight'||B.phase==='siege')&&!B.rally){B.rally=1;for(const id of def.members){const p=Folk.byId.get(id);if(!p||p.dead||p.war||p.aboard)continue;if(Math.hypot(p.x-C.x,p.y-C.y)>26)continue;if(p.ship)Sea.release(p);
        if(this.able(p,def)&&(p.sex==='M'||p.trait.brave>.55||def.members.size<14)){p.war={B,side:'def'};B.D.add(p.id);Folk.done(p)}
        else{p.war={B,side:'hide'};B.H.add(p.id);const h=p.home&&Settle.byId.get(p.home),a=Math.random()*6.283;Folk.set(p,'hide',h?h.x:C.x+Math.cos(a)*2,h?h.y+.4:C.y+Math.sin(a)*2);p.run=1}}
      this.ev(def,'The '+def.name+' took up spears to defend '+C.name+': '+B.D.size+' stood against the raiders.')}
    if(B.phase==='siege'){this.siege(B,att,def,F,active,dt);if(B.phase==='siege'||!this.battles.includes(B))return}
    if(B.phase!=='fight')return;
    const D=[...B.D].map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B);const dact=D.filter(p=>p.war.stage!=='flee');
    for(const p of F.concat(D))this.fighter(p,B,p.war.side==='att'?dact:active,p.war.side==='att'?att:def,p.war.side==='att'?def:att,dt);
    /* in the camp: the raiders reach the fire */
    if(!dact.length&&active.length){B.inCamp+=dt;for(const p of active){if(Math.hypot(p.tx-C.x,p.ty-C.y)>1.6){const a=(p.id*2.4)%6.283;Folk.set(p,'fight',C.x+Math.cos(a)*1.1,C.y+Math.sin(a)*.8);p.run=1}}if(B.inCamp>5){this.finish(B,true);return}}
    if(!active.length){this.finish(B,false);return}
    if(W.time-B.start>DAY*2.5)this.finish(B,false,'turned back')},
  fighter(p,B,foes,own,enemy,dt){const W_=p.war;if(W_.stage==='flee'){const h=p.shore&&Sea.refuge(p)||own.camp;if(Math.hypot(p.x-h.x,p.y-h.y)<3){if(W_.side==='att'){p.war=null;Folk.done(p)}else{}}else if(p.state!=='flee'){Folk.set(p,'flee',h.x,h.y);p.run=1}return}
    if(p.hp<Military.nerve(p)){W_.stage='flee';Folk.note(p,'Fled the battle, wounded');return}
    p.hunger=Math.min(p.hunger,.6);p.thirst=Math.min(p.thirst,.6);
    let tg=W_.tg&&Folk.byId.get(W_.tg);if(!tg||tg.dead||!foes.includes(tg)){tg=null;let bd=1e9;for(const q of foes){const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;tg=q}}W_.tg=tg?tg.id:0}
    if(!tg){if(W_.side==='def'){const C=own.camp;if(Math.hypot(p.x-C.x,p.y-C.y)>3)Folk.set(p,'fight',C.x+(Math.random()-.5)*2,C.y+(Math.random()-.5)*2)}return}
    const d=Math.hypot(tg.x-p.x,tg.y-p.y),sh=Military.shoots(p),bow=sh==null?own.knows&&own.knows.bow&&p.skill.hunt>.35:sh,reach=bow?5:1.2;   /* a soldier fights with what he carries */
    if(d>reach*.9){if(p.state!=='fight'||Math.hypot(p.tx-tg.x,p.ty-tg.y)>.8){Folk.set(p,'fight',tg.x,tg.y);p.run=d>3?1:0}return}
    p.tx=p.x;p.ty=p.y;p.face=(tg.x-tg.y)<(p.x-p.y)?1:-1;
    if(p.cool>0)return;p.cool=1.5+Math.random();p.lunge=.35;p.atk=bow?'throw':'melee';p.atkT=W.time;
    const bl=Military.blow(p,tg,bow),hit=Math.random()<.42+p.skill.hunt*.3-(bow?d*.04:0)-(tg.trait.brave-.5)*.1+bl[0];
    if(bow&&typeof PeopleArt!=='undefined')PeopleArt.spear(p.x,p.y,tg.x,tg.y,hit,1);
    if(!hit)return;const g=(typeof Tech!=='undefined'?Tech.grade(own):0)||0,dmg=(.2+p.skill.hunt*.14+(p.sol?0:g*.03))*(W_.side==='def'?1.05:1.1)*bl[1];tg.hp-=dmg;tg.bleed=(tg.bleed||0)+dmg*.4;tg.hit=.35;tg.think=0;
    if(typeof FX!=='undefined'&&FX.blood)FX.blood(tg.x,tg.y,[tg.x-p.x,tg.y-p.y],4);
    if(tg.hp<=0){const side=tg.war&&tg.war.side;B.dead[side==='att'?'att':'def']++;Folk.die(tg,side==='att'?'killed attacking '+enemy.camp.name:'killed by '+p.name+' of the '+own.name+' defending '+enemy.camp.name,p);p.kills=(p.kills||0)+1;
      if(p.kills===3)Folk.event(own,p.name+' was praised as a hero of the war against the '+enemy.name+'.','war')}},
  /* at a barred gate: the raiders batter it, everyone on the wall throws and shoots down at them */
  siege(B,att,def,F,active,dt){const G=Fort.gate(def),C=def.camp;if(!G||Fort.ring(def).gateHp<=0){B.phase='fight';return}
    const D=[...B.D].map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B&&p.war.stage!=='flee');
    const g=(o)=>(typeof Tech!=='undefined'?Tech.grade(o):0)||0,shoot=(p,foes,r,ch,dm)=>{if(p.cool>0||!foes.length)return;let tg=null,bd=r*r;for(const q of foes){const d=(q.x-p.x)**2+(q.y-p.y)**2;if(d<bd){bd=d;tg=q}}if(!tg)return;
      p.cool=2.2+Math.random();p.lunge=.35;p.atk='throw';p.atkT=W.time;p.face=(tg.x-tg.y)<(p.x-p.y)?1:-1;const hit=Math.random()<ch;if(typeof PeopleArt!=='undefined')PeopleArt.spear(p.x,p.y,tg.x,tg.y,hit,1);if(!hit)return;
      tg.hp-=dm;tg.bleed=(tg.bleed||0)+dm*.3;tg.hit=.35;if(typeof FX!=='undefined'&&FX.blood)FX.blood(tg.x,tg.y,[tg.x-p.x,tg.y-p.y],3);
      if(tg.hp<=0){const side=tg.war&&tg.war.side;B.dead[side==='att'?'att':'def']++;const own=Folk.tribes.get(p.tribe);Folk.die(tg,side==='att'?'killed at the gate of '+C.name:'killed on the wall of '+C.name,p);p.kills=(p.kills||0)+1}};
    /* the defenders behind the gate and along the wall: only so many have a place to shoot from (more with towers) */
    let nS=3+((Fort.ring(def).segs||[]).filter(q=>q.tower&&q.done&&!q.gap).length)*1.5;
    for(const p of F)if(p.war&&p.war.stage==='flee')this.fighter(p,B,[],att,def,dt);for(const id of B.D){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.stage==='flee')this.fighter(p,B,[],def,att,dt)}
    for(const p of D){if(p.hp<.33){p.war.stage='flee';continue}p.hunger=Math.min(p.hunger,.6);p.thirst=Math.min(p.thirst,.6);
      const a=(p.id*1.9)%6.283,x=G.ix+Math.cos(a)*1.3,y=G.iy+Math.sin(a)*1.1;if(Math.hypot(p.x-x,p.y-y)>.8){if(p.state!=='fight'||Math.hypot(p.tx-x,p.ty-y)>.5){Folk.set(p,'fight',x,y);p.run=1}continue}
      p.tx=p.x;p.ty=p.y;if(nS-->0){const bow=def.knows&&def.knows.bow&&p.skill.hunt>.3;shoot(p,active,bow?7:4.5,(bow?.28:.18)+p.skill.hunt*.15,(.1+p.skill.hunt*.06+g(def)*.02))}}
    /* the raiders at the gate */
    for(const p of active){if(p.hp<.33){p.war.stage='flee';Folk.note(p,'Fled from the gate, wounded');continue}p.hunger=Math.min(p.hunger,.6);p.thirst=Math.min(p.thirst,.6);
      const bow=att.knows&&att.knows.bow&&p.skill.hunt>.4&&p.id%3===0,a=(p.id*2.4)%6.283,x=bow?G.ox+Math.cos(a)*1.6:G.x+(G.ox-G.x)*.45+Math.cos(a)*.6,y=bow?G.oy+Math.sin(a)*1.2:G.y+(G.oy-G.y)*.45+Math.sin(a)*.4;
      if(Math.hypot(p.x-x,p.y-y)>.7){if(p.state!=='fight'||Math.hypot(p.tx-x,p.ty-y)>.5){Folk.set(p,'fight',x,y);p.run=0}continue}
      p.tx=p.x;p.ty=p.y;if(bow){shoot(p,D,6,.2+p.skill.hunt*.15,.12);continue}
      p.face=(G.x-G.y)<(p.x-p.y)?1:-1;if(p.cool>0)continue;p.cool=1.4+Math.random()*.6;p.lunge=.4;p.atk='melee';p.atkT=W.time;
      if(Fort.batter(def,(.012+p.skill.hunt*.01)*(1+g(att)*.15))){B.phase='fight';Fort.items(def);
        this.ev(def,'The gate of '+C.name+' gave way before the '+att.name+'!');this.ev(att,'The warriors of the '+att.name+' broke the gate of '+C.name+'.');return}}
    const left=active.filter(p=>!p.dead&&p.war&&p.war.stage!=='flee').length;
    if(!left&&!B.resting){this.finish(B,false);return}
    if(left+(B.resting||0)<(B.n0||1)*.35||W.time-(B.s0||B.start)>(B.limit||DAY*1.4)){this.ev(att,'The war band of the '+att.name+' gave up the siege of '+C.name+': the gate held.');this.finish(B,false)}},
  finish(B,win,how){this.battles=this.battles.filter(x=>x!==B);const att=Folk.tribes.get(B.att),def=Folk.tribes.get(B.def);
    for(const id of B.F.concat([...B.D],[...B.H])){const p=Folk.byId.get(id);if(!p||p.dead||!p.war||p.war.B!==B)continue;p.war=null;p.run=0;Folk.done(p)}   /* everyone goes back to their own life; the raiders walk home */
    if(!att||!def){if(B.w)B.w.battle=null;return}
    if(how==='turned back'){B.w.battle=null;B.w.next=W.time+DAY;this.ev(att,'The war band of the '+att.name+' turned back from '+def.camp.name+'.');return}
    const lead=Folk.byId.get(B.lead);this.after(B.w,att,def,win,B.dead.att,B.dead.def,lead&&!lead.dead?lead:null,true)},
  /* for the panels */
  describe(t){return this.of(t).map(w=>{const me=w.a===t.id,o=Folk.tribes.get(me?w.b:w.a);return{o,goal:WAR_GOALS[w.goal].name,att:me,battles:w.battles,mine:w.dead[me?'a':'b'],theirs:w.dead[me?'b':'a'],since:w.since,battle:!!w.battle}})}
};
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;War.acc=(War.acc||0)+sd;if(War.acc>=DAY/2){War.acc=0;War.slow=1;try{War.tick()}finally{War.slow=0}}});

;
