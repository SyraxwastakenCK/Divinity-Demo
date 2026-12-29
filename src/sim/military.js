/* ---- src/sim/military.js ---- */
'use strict';
/* ===== Phase 6.1: the military foundation =====
   Every people keeps, as its age, wealth, neighbours and rulers allow, some of its own people under arms. There are no
   separate soldiers: a soldier is a person (people.js) with a service record (p.sol), who still eats, tires, ages, has a
   family and dies. What an army is made of (gear, kinds of unit, corps) is data in content/military_units.js.
     Organisation  t.mil: units grouped in corps. Stone age: a small war band of hunters. Late stone age: a village
                   militia. Early Medieval: the levy, a household guard, garrisons. Medieval: standing companies too.
                   War band, militia and levy keep their trades and meet to drill; guards, garrisons and companies serve
                   full time (role 'soldier'): they do no other work, and are paid from the treasury.
     Recruiting    every half day the leaders weigh adults, food, treasury, threat, laws and the ruler's character
                   (want), and call up or send home a few people. A hungry people sends its soldiers home.
     Equipment     spears, bows, shields and coats are made by the soldiers and toolmakers, metal arms and mail by the
                   smith, out of the people's stores; horses come from the herd. Things wear out and are lost in battle;
                   what is worn is asked for again, and medicine from the stores is spent on the wounded.
     Training      on muster days units drill on the training ground: it takes hours of work, food and gear, and raises
                   the drill of each man (p.sol.dr) and the unit's sense of its formation (u.fam).
     Command       ruler, marshal (or war chief), generals, regional commanders (the borders, the home country, the
                   vassals' own marshals), wardens and captains. Who commands comes from service and
                   character, the marshal from the ruler's council. Their gifts change drill, order and spirit.
     Supply        soldiers eat from the common store; food, missing gear, horses, unpaid wages all move readiness.
     Posts         units keep turns of the watch at strategic places (strategic.js) their people hold.
   War (war.js) asks here for strength, for who marches, and for how a blow lands. Later stages read: Military.units(t),
   unit(t,id), str(p,t), cmd(p), guards(t,place), provision(t,men); a unit's obj, state, x, y are kept for them.
   Per person  p.sol {u unit, k corps, full, gear{k:quality}, con condition, from home, dr drill, xp, mor, dis, loy, rank, since, out watch duty}
   Per people  t.mil {units, stock{k:[quality]}, sup, threat, tend, lead, gen, want, log} */
Object.assign(FOLK_STATE,{drill:'Training with the unit',fletch:'Making arms',guard:'Standing guard',patrol:'On patrol',post:'Marching to a post',relieved:'Marching home from a post'});
Object.assign(COMMIT,{drill:14,fletch:16,guard:9,patrol:14,post:20,relieved:20});
Object.assign(WORK_STILL,{fletch:1});
ROLE_NAME.soldier='Soldier';
Object.assign(SHELTER,{
  training_ground:{name:'Training ground',cat:'military',cap:0,flat:1,cost:{wood:7,thatch:1},work:22,foot:3.3,fn:'A fenced yard with straw men and spear racks: the militia drills here and learns twice as fast.'},
  armory_yard:{name:'Armoury yard',cat:'military',cap:0,flat:1,cost:{wood:18,stone:5},work:60,foot:3.5,fn:'Racks under a roof keep the arms dry, and there is room for whole companies to drill.'},
  stone_barracks:{name:'Barracks',cat:'military',cap:0,flat:1,cost:{stone:34,wood:16},work:170,foot:3.9,fn:'A walled drill yard with towers: the standing companies train, arm and gather here.'},
});
Object.assign(BUILD_PRI,{training_ground:47,armory_yard:43,stone_barracks:41});
const Military={
  nid:1,acc:0,sel:0,horned:0,
  /* ---------- reading an army ---------- */
  of(t){return t.mil||(t.mil={units:[],stock:{},threat:0,tend:{},lead:0,gen:[],want:{part:0,full:0},made:0,lost:0,log:[],pay:1,form:''})},
  units(t){return t.mil?t.mil.units:[]},
  unit(t,id){return t.mil&&t.mil.units.find(u=>u.id===id)||null},
  men(u){const o=[];for(const id of u.S){const p=Folk.byId.get(id);if(p&&!p.dead&&p.sol)o.push(p)}return o},
  soldiers(t){const o=[];for(const u of this.units(t))for(const p of this.men(u))o.push(p);return o},
  note(t,s,big){const M=this.of(t);M.log.push([W.time,s]);if(M.log.length>14)M.log.shift();if(big!==0)Folk.event(t,s,'war')},
  adults(t){return Folk.member(t,p=>p.age>=16&&p.age<56&&p.role!=='infant')},
  kindName(u,t){const U=UNITS[u.type];return U.names&&U.names[Math.min(4,t.era||1)]||U.name},
  name(u,t){const C=CORPS[u.corps];if(u.corps==='garrison'&&u.obj&&u.obj.s){const s=Strategic.get(u.obj.s);if(s&&s.name)return'Garrison of '+s.name}
    const vet=u.vet?'Veteran ':'',n=this.kindName(u,t);if(u.corps==='guard')return(Polity.gov(t).hereditary?'Household guard':'Guard')+' of '+t.camp.name;
    const same=t.mil.units.filter(q=>q.type===u.type&&q.corps===u.corps),i=same.indexOf(u);return vet+n+' of '+t.camp.name+(same.length>1?' ('+['first','second','third','fourth','fifth','sixth'][i]+')':'')},
  /* what the whole of it is called: it grows with the age and with the seat of power */
  formName(t){const U=this.units(t);if(!U.length)return'nobody under arms';const e=Math.min(4,t.era||1),king=t.gov&&t.gov.type==='kingdom',full=U.some(u=>CORPS[u.corps].full),reg=U.some(u=>u.corps==='regular'||u.corps==='elite');
    return e<=1?'Tribal war band':e===2?'Village militia':king?(reg?'Royal army':'Royal levy'+(full?' and guard':'')):reg?'Standing army and levy':full?(U.some(u=>u.corps==='garrison')?'Regional levy and garrison':'Regional levy and guard'):'Regional levy'},
  /* ---------- a soldier's worth: from the body, the training, the arms, the spirit and the unit ---------- */
  /* inborn strength of the body, .8 to 1.2 of a common one, in its best years; and the condition a life of drill, bread and rest
     (or of marches, hunger and wounds) has left it in, 0..1 (p.sol.con, kept in spirit()) */
  might(p){const b=.8+.4*(((p.id*2654435761)>>>0)%1000)/1000;return cl((b*(p.sex==='F'?.92:1)*(p.age<20?.9:p.age>42?1-(p.age-42)*.014:1))/1.2)},
  con(p){const s=p.sol;return s&&s.con!=null?s.con:.7},
  body(p){return(.8+.4*(((p.id*2654435761)>>>0)%1000)/1000)*(.79+.3*this.con(p))*(.3+.7*cl(p.hp))*(1-.5*Math.max(0,p.hunger-.5))*(1-.25*Math.max(0,.3-p.energy)/.3)*(p.age<20?.9:p.age>42?1-(p.age-42)*.014:1)*(p.sex==='F'?.92:1)*(p.sick>0?.7:1)*(p.limp>W.time?.8:1)},
  kit(p,w){let s=0,best=0;const G=p.sol.gear;for(const k in G){const v=(GEAR[k][w]||0)*(k==='horse'?1:G[k]);if(w==='att'&&GEAR[k].rng==null&&k!=='horse'&&k!=='arrows'){best=Math.max(best,v)}else s+=v}return s+best},
  skill(p){const s=p.sol;return .5+p.skill.hunt*.22+s.dr*.5+s.xp*.35+(p.trait.brave-.5)*.22},
  str(p,t){const s=p.sol,u=this.unit(t,s.u),F=u?FORMS[UNITS[u.type].form].ord*(u.fam||0):0;
    return this.body(p)*this.skill(p)*(1+this.kit(p,'att')+this.kit(p,'def')*.8)*(.78+.34*s.mor)*(.93+.14*s.dis)*(1+F+(u?(u.ord||0)*.12:0))},
  /* a commander's gifts, each from what the person is and has lived through */
  cmd(p){const s=p.sol||{xp:0,dr:0,dis:.4,loy:.6,fights:0};return{tactics:cl(.12+s.xp*.45+p.trait.lead*.22+s.dr*.15+Math.min(.2,(s.fights||0)*.04)),leadership:cl(p.trait.lead*.75+Math.min(.25,p.age/160)),courage:cl(p.trait.brave),discipline:cl(s.dis),loyalty:cl(s.loy),experience:cl(s.xp)}},
  cmdScore(p){const c=this.cmd(p);return c.tactics*.35+c.leadership*.35+c.courage*.15+c.experience*.25+(p.age<20?-.3:0)+(p.hp<.4?-.3:0)},
  /* ---------- the lie of the land and the past: what a people's army leans to ---------- */
  tend(t){const N=W.N,c=t.camp,T={hill:0,wood:0,plain:0,sea:0,rich:0,war:0};let n=0;for(let dy=-14;dy<=14;dy+=2)for(let dx=-14;dx<=14;dx+=2){const x=(c.x|0)+dx,y=(c.y|0)+dy;if(x<0||y<0||x>=N||y>=N)continue;const i=y*N+x;n++;if(W.H[i]<W.sea){T.sea++;continue}if(Eco.Ac[i]>=1&&Eco.Ac[i]<5)T.hill++;
      const h=HAB[Env.hk[i]];if(h==='forest'||h==='taiga')T.wood++;else if((h==='grass'||h==='savanna'||h==='desert')&&Eco.Ac[i]<1)T.plain++}
    for(const k of['hill','wood','plain','sea'])T[k]=cl(T[k]/Math.max(1,n)*1.6);
    T.sea=cl(T.sea*(t.knows&&t.knows.boats?1:.4));T.rich=cl(((t.treasury||0)/90)+((typeof Town!=='undefined'&&Town.stalls(t).length)||0)*.12);T.war=cl((t.mil&&t.mil.fought||0)*.09);
    /* customs, herds and rulers lean on it too: a warlike people, a people of the horse */
    const V=t.ways&&t.ways.v;T.martial=cl(V?(V.martial-.35)*1.5:0);T.herd=cl((typeof Herd!=='undefined'&&Tech.has(t,'riding')?Herd.of(t).filter(a=>/^horse/.test(a.spId)).length:0)/Math.max(8,t.members.size)*3);
    T.foe=0;const foe=this.foes(t);T.foe=foe.cav;T.shot=foe.rng;for(const k in T)T[k]=+cl(T[k]*(.85+.3*(((t.id*37+k.length*53+k.charCodeAt(1)*7)%100)/100))).toFixed(3);return T},
  /* what the neighbours they fear would send against them: the share of riders and of archers, by nearness and ill will */
  foes(t){let cav=0,rng=0,all=0;for(const o of Folk.tribes.values()){if(o===t||!o.mil||!o.mil.units.length||t.allies&&t.allies[o.id]||o.overlord===t.id)continue;const d=War.dist(t,o);if(d>75)continue;const ill=War.enemy(t,o)?3:Polity.feud(t,o)?1.6:typeof Statecraft!=='undefined'&&Statecraft.rel(t,o)<0?1:.35,w=(1-d/95)*ill;for(const u of o.mil.units){const n=u.S.length*w,c=UNITS[u.type].cls;all+=n;if(c==='cavalry')cav+=n;else if(c==='ranged')rng+=n}}return all<1?{cav:0,rng:0}:{cav:cl(cav/all*1.4),rng:cl(rng/all*1.2)}},
  leaning(t){const T=t.mil&&t.mil.tend||{},L=Object.entries(T).filter(x=>x[1]>.34).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>TENDS[x[0]].text);return L},
  /* ---------- how much danger the people feel, 0..1 ---------- */
  danger(t){let T=0;for(const w of War.of(t))T=Math.max(T,w.battle?1:.85);const me=War.power(t);
    for(const o of Folk.tribes.values()){if(o===t||o.members.size<6)continue;const d=War.dist(t,o);if(d>75)continue;if(t.allies&&t.allies[o.id]||o.overlord===t.id)continue;const rel=typeof Statecraft!=='undefined'?Statecraft.rel(t,o):0,near=1-d/95,big=cl(War.power(o)/Math.max(1,me),0,2)/2,feud=Polity.feud(t,o);
      let v=near*(.12+big*.3+(rel<0?Math.min(.35,-rel/110):-Math.min(.15,rel/200)))+(feud?.22:0);if(t.truce&&t.truce[o.id]>W.time)v*=.6;T=Math.max(T,v)}
    const M=this.of(t);return cl(Math.max(T,(M.scare||0)))},
  /* ---------- how many to keep under arms ---------- */
  want(t,A,days){const e=Math.min(4,t.era||1),M=this.of(t),n=t.members.size,T=M.threat,L=t.laws||[],R=War.rulerT(t),perm=t.camp.kind==='permanent'||t.camp.kind==='village';
    if(t.moving||n<9||A<5)return{part:0,full:0,why:n<9?'too few people':t.moving?'on the move':'too few adults'};
    let will=1;for(const k of R)will*={bold:1.15,ambitious:1.2,cruel:1.15,just:.95,wise:.97,generous:.9,pious:.9}[k]||1;if(L.includes('levy'))will*=1.25;if(typeof Statecraft!=='undefined'&&e>=3)will*=.9+.2*Statecraft.op(t,'warriors')/100;will*=(.92+.25*(M.tend.war||0))*(.94+.2*(M.tend.martial||0));
    let part=A*[0,.27,.33,.3,.2][e]*(.55+.9*T)*will,full=e>=3?A*[0,0,0,.075,.13][e]*(.7+.8*T)*will:0,why='';
    if(e===1&&n>=9)part=Math.max(part,3);if(e===2&&!perm)part*=.6;if(e===2&&n>=14)part=Math.max(part,4);
    /* full bellies first: soldiers who eat and do not work are the first thing a hungry people gives up */
    if(days<1){full=0;part*=.45;why='there is not enough food'}else if(days<2.2){full*=.4;part*=.8;why='food is short'}else if(days<3.5)full*=.8;
    if(t.supply!=null&&t.supply<.75){full*=.7;why=why||'less food comes in than is eaten'}
    /* wages: what the treasury can pay for half a year */
    if(e>=3){const cap=Math.floor((t.treasury||0)/(this.wage(t)*4))+(n>=24?1:0);if(full>cap){full=cap;why=why||'the treasury cannot pay more'}if(n<16)full=0}
    /* room to teach: how many raw recruits the ground and the captains can take at once (in grave danger nobody asks) */
    const cap=M.cap=this.capacity(t);if(M.raw>=cap&&T<.7){const S=this.soldiers(t);part=Math.min(part,S.filter(p=>!p.sol.full).length);why=why||'the drill ground is full of recruits'}
    /* commitments: hands the harvest, the building and the holy ground cannot spare */
    if(Statecraft&&t.content!=null&&t.content<.3)part*=.8;
    return{part:Math.round(Math.min(part,A*.5)),full:Math.round(Math.min(full,A*.24)),why}},
  capacity(t){const M=this.of(t),f=this.field(t).q,L=Folk.byId.get(M.lead);return Math.round((3+M.units.length*1.5)*(.6+.4*f)*(.8+.4*(L?this.cmd(L).leadership:.4)))},
  wage(t){return[0,0,0,.1,.14][Math.min(4,t.era||1)]||.1},
  fit(p,t){return p.age>=16&&p.age<46&&p.hp>.6&&!p.sick&&!(p.preg>0)&&!p.sol&&!p.trade&&!p.ship&&!p.crew&&!p.pilgrim&&!p.refuge&&!p.novice&&!p.trap&&!p.mc&&!p.war&&p.id!==t.chief&&p.id!==t.shaman&&!/^(infant|child|elder|shaman|chief|smith|scribe|priest)$/.test(p.role)&&((t.era||1)>=3?p.sex==='M':p.sex==='M'||p.trait.brave>.55&&!(p.kids||[]).some(id=>{const k=Folk.byId.get(id);return k&&k.age<3}))},
  /* ---------- can the people field this kind? ---------- */
  canMake(t,k){const G=GEAR[k],r=t.res||{};if((t.era||1)<G.era||G.tech&&!Tech.has(t,G.tech))return false;if(G.herd)return this.freeHorses(t).length>0;if(G.make){for(const m in G.make)if((r[m]||0)<G.make[m]*2)return false;return true}return Tech.grade(t)>0&&(Settle.of(t).some(b=>b.kind==='smithy'&&b.done))&&((r.metal||0)>=G.metal.metal*.8||(r.ore||0)>=2)},
  canType(t,id){const U=UNITS[id],e=Math.min(4,t.era||1),M=this.of(t);if(U.cls==='siege'||!U.w[e])return false;return U.req.every(k=>(M.stock[k]||[]).length>0||this.canMake(t,k))},
  weight(t,id){const U=UNITS[id],T=this.of(t).tend||{};let w=U.w[Math.min(4,t.era||1)]||0;if(U.tend){let m=1;for(const k in U.tend)m+=U.tend[k]*(T[k]||0)*2.4;w*=Math.min(4.2,m)}const g=GOV_ARMS[(t.gov||{}).type];if(g&&g[id])w*=g[id];if(U.cls==='infantry')w*=1-.35*(T.plain||0);if(U.cls==='cavalry')w*=.55+(T.plain||0)*1.3-.6*(T.hill||0)*.5;return Math.max(0,w)},
  freeHorses(t){if(!Tech.has(t,'riding'))return[];const used=new Set();for(const p of this.soldiers(t))if(p.sol.gear.horse)used.add(p.sol.mount);return Herd.of(t).filter(a=>/^horse/.test(a.spId)&&!used.has(a.id)&&a.age>=a.sp.mature*.8&&a.hp>.5)},
  /* the kind of unit the corps lacks most, by what the people leans to */
  pickType(t,corps){const C=CORPS[corps],U=this.units(t).filter(u=>u.corps===corps);let best=null,bs=0;for(const id of C.kinds){if(!this.canType(t,id))continue;const n=U.filter(u=>u.type===id).reduce((a,u)=>a+Math.max(3,u.S.length),0),lim=UNITS[id].max;if(lim&&n>=lim)continue;const s=this.weight(t,id)/(n+3);if(s>bs){bs=s;best=id}}return best},
  size(t,u){const U=UNITS[u.type];return U.max||CORPS[u.corps].size},
  /* where a recruit goes: a unit of the corps with room, or a new one */
  place(t,corps){const M=this.of(t),U=M.units.filter(u=>u.corps===corps&&u.S.length<this.size(t,u)).sort((a,b)=>a.S.length-b.S.length);const total=M.units.filter(u=>u.corps===corps);
    const type=this.pickType(t,corps);if(!type&&!U.length)return null;
    const small=U.find(u=>u.S.length<3);if(small)return small;
    if(U.length&&(!type||U.some(u=>u.type===type)))return U.find(u=>u.type===type)||U[0];
    if(U.length&&total.length>=1&&total.some(u=>u.S.length<(corps==='warband'||corps==='militia'?4:5)))return total.filter(u=>u.S.length<this.size(t,u)).sort((a,b)=>a.S.length-b.S.length)[0];
    if(!type)return U[0]||null;const u={id:this.nid++,corps,type,S:[],cmd:0,since:W.time,fam:0,ord:0,vet:0,fallen:0,wounded:0,fights:0,wins:0,obj:null,state:'at home',x:t.camp.x,y:t.camp.y};M.units.push(u);return u},
  enlist(t,p,u){const C=CORPS[u.corps];p.sol={t:t.id,u:u.id,k:u.corps,full:C.full,gear:{},dr:p.skill.hunt*.08,xp:0,mor:.55+p.trait.brave*.2,dis:.25+(1-Math.abs(p.trait.brave-.5))*.15,loy:cl(.45+(t.content==null?.5:t.content)*.35),rank:0,since:W.time,fights:0,out:null,mount:0,mt:0,drills:0,con:cl(.45+.35*p.hp-.25*p.hunger),from:t.camp.name};u.S.push(p.id);if(u.since&&u.S.length===1)u.x=t.camp.x;
    if(C.full){Folk.note(p,'Took service in the '+C.name+' of '+t.camp.name);p.role='soldier';p.sprRole='';if(t.builders)t.builders.delete(p.id)}else Folk.note(p,'Joined the '+C.name+' of the '+t.name);Folk.done(p)},
  /* out of the service: the arms go back on the rack */
  discharge(t,p,why){const s=p.sol;if(!s)return;const M=t&&t.mil;if(M&&s.t===t.id){for(const k in s.gear)if(k!=='horse')(M.stock[k]||(M.stock[k]=[])).push(s.gear[k]);const u=this.unit(t,s.u);if(u){u.S=u.S.filter(i=>i!==p.id);if(u.cmd===p.id){u.cmd=0;u.fam*=.9}}}
    if(s.out&&t)t.store+=Math.max(0,s.out.food||0);this.unmount(p);p.sol=null;p.away=0;p.sprRole='';if(why&&!p.dead)Folk.note(p,why);if(!p.dead)Folk.done(p)},
  /* who suits a kind best */
  suits(p,U){const h=p.skill.hunt,age=Math.max(0,p.age-32)*.012;return(U.cls==='ranged'?h*1.2:U.cls==='cavalry'?p.trait.brave*.6+(p.skill.herd||0)*.6:U===UNITS.scout?h*.6+(p.age<28?.5:0):U===UNITS.guard?p.trait.brave*.5+p.hp*.5:p.trait.brave*.6+h*.4)+(p.role==='hunter'?.25:0)-(p.role==='farmer'?.12:0)-(p.kids&&p.kids.length?.05:0)-age+(p.sex==='M'?.2:0)},
  recruit(t,A,corps,n){let k=0;while(k<n){const u=this.place(t,corps);if(!u)break;const U=UNITS[u.type];let c=null;
      if(CORPS[corps].full){/* the standing corps take trained men from the levy first */const L=this.soldiers(t).filter(p=>!p.sol.full&&p.age<44&&p.hp>.6&&!p.war&&!p.sol.out&&p.sol.k!=='warband'&&!/^(smith|scribe)$/.test(p.role));c=L.sort((a,b)=>b.sol.dr+b.sol.xp+this.suits(b,U)*.5-(a.sol.dr+a.sol.xp+this.suits(a,U)*.5))[0];
        if(c){const o=c.sol,kp={dr:o.dr,xp:o.xp,dis:o.dis,fights:o.fights,drills:o.drills,con:o.con,from:o.from};this.discharge(t,c);this.enlist(t,c,u);Object.assign(c.sol,kp)}}
      if(!c){c=Folk.member(t,p=>this.fit(p,t)).sort((a,b)=>this.suits(b,U)-this.suits(a,U))[0];if(!c)break;this.enlist(t,c,u)}k++}return k},
  /* ---------- equipment ---------- */
  wantGear(u){const U=UNITS[u.type];return U.req.concat(U.want)},
  /* what is missing: {kind: pieces}; a piece worn below this is asked for again, and thrown away when the new one comes */
  WORN:.22,
  lacks(t){const o={},M=this.of(t);for(const u of M.units)for(const p of this.men(u))for(const k of this.wantGear(u))if(p.sol.gear[k]==null&&(k!=='arrows'||p.sol.gear.bow!=null||p.sol.gear.crossbow!=null)&&!GEAR[k].herd||p.sol.gear[k]<this.WORN&&k!=='horse')o[k]=(o[k]||0)+1;if(M.open>0){const k=Tech.has(t,'bow')&&(o.spear||0)>=(o.bow||0)+2?'bow':'spear';o[k]=(o[k]||0)+M.open}   /* arms are laid up for those about to be called */
    for(const k in o){o[k]-=(M.stock[k]||[]).filter(q=>q>=this.WORN).length;if(o[k]<=0)delete o[k]}return o},
  issue(t){const M=this.of(t),free=this.freeHorses(t);for(const u of M.units){const L=this.men(u).sort((a,b)=>b.sol.rank-a.sol.rank||b.sol.dr-a.sol.dr);for(const k of this.wantGear(u))for(const p of L){const G=p.sol.gear;
        if(GEAR[k].herd){if(G.horse!=null){const a=Eco.byId.get(p.sol.mount);if(!a||a.dead||a.owner!==t.id){delete G.horse;p.sol.mount=0;p.sol.mt=0}}if(G.horse==null&&free.length){const a=free.shift();G.horse=1;p.sol.mount=a.id}continue}
        const S=M.stock[k];if(!S||!S.length)continue;let bi=0;for(let i=1;i<S.length;i++)if(S[i]>S[bi])bi=i;if(G[k]==null){G[k]=S.splice(bi,1)[0]}else if(S[bi]>G[k]+.15){const o=G[k];G[k]=S.splice(bi,1)[0];if(o<this.WORN)M.swapped=(M.swapped||0)+1;else S.push(o)}}
      /* gear the unit does not use goes back on the rack */
      const use=this.wantGear(u);for(const p of L)for(const k in p.sol.gear)if(!use.includes(k)&&k!=='spear'){if(k==='horse')this.unmount(p,1);else(M.stock[k]||(M.stock[k]=[])).push(p.sol.gear[k]);delete p.sol.gear[k]}}
    for(const k in M.stock){const S=M.stock[k];const most=typeof Infra!=='undefined'?Infra.most(t):40;if(S.length>most){S.sort((a,b)=>b-a);S.length=most}}
    /* what the smiths' count of arms means to the rest of the game (mining.js) */
    let a=0;for(const p of this.soldiers(t))for(const k of['spear','sword','crossbow'])if(p.sol.gear[k]>.45)a++;for(const k of['spear','sword','crossbow'])for(const q of M.stock[k]||[])if(q>.45)a++;if(Tech.grade(t)>0)t.arms=a},
  craftQ(p,base){return cl(base+((p.skill.craft||0)*.2)+(Math.random()-.5)*.08,.15,1)},
  /* something a soldier or a toolmaker can make now, of what can be spared */
  toMake(t){const L=t._lack||(t._lack=this.lacks(t)),r=t.res||{},th=this.of(t).threat,keep={wood:th>.6?0:.4,stone:0,hides:0};let best=null,bn=0;for(const k in L){const G=GEAR[k];if(!G.make||L[k]<=0||(t.era||1)<G.era||G.tech&&!Tech.has(t,G.tech))continue;let ok=1;for(const m in G.make)if((r[m]||0)<G.make[m]+(keep[m]||0))ok=0;const n=L[k]*(k==='spear'||k==='bow'?2:1);if(ok&&n>bn){bn=n;best=k}}return best},
  /* what is wanted first but has no wood or stone on the pile: the soldier fetches it himself */
  fetch(p,t){const L=t._lack||(t._lack=this.lacks(t)),r=t.res||{};for(const k of['spear','bow','shield','arrows']){const G=GEAR[k];if(!L[k]||(t.era||1)<G.era||G.tech&&!Tech.has(t,G.tech))continue;
      if((r.wood||0)<G.make.wood+.4){if(Folk.member(t,q=>q.sol&&q.state==='chop').length>=2)return false;const tr=Settle.tree(p,t);if(!tr)return false;Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tree=tr;return true}
      if(G.make.stone&&(r.stone||0)<G.make.stone){const q=Econ.quarry(p,t);if(!q)return false;Folk.set(p,'quarry',q[0],q[1]);return true}if(!G.make.hides||(r.hides||0)>=G.make.hides)return false}return false},
  make(p,t){let k=p.making;if(!k){k=this.toMake(t);if(!k)return this.fetch(p,t);const C=GEAR[k].make;for(const m in C){t.res[m]-=C[m];Econ.flow(t,m,-C[m])}if(t._lack&&t._lack[k])t._lack[k]--}   /* the materials are taken to the bench; an interrupted piece is finished later */
    const y=this.yard(t),c=t.camp;let x=c.x+1+Math.random()*.6,z=c.y+.7;if(y&&Math.random()<.6){const s=this.spot(t,(p.id%5)-2,1.4);x=s[0];z=s[1]}Folk.set(p,'fletch',x,z);p.making=k;return true},
  made(p,t){const k=p.making,G=GEAR[k];p.making='';if(!G||!G.make)return;const M=this.of(t);(M.stock[k]||(M.stock[k]=[])).push(this.craftQ(p,k==='spear'?.32:.48));M.made++;p.skill.craft=Math.min(1,(p.skill.craft||0)+.004);t._lack=null;p.happyMade=W.time},
  /* the smith asks what to forge (mining.js); then it is forged of the best metal the people know */
  order(t){const L=t._lack||(t._lack=this.lacks(t)),r=t.res||{};let best=null,bn=0;for(const k in L){const G=GEAR[k];if(!G.metal||(t.era||1)<G.era||G.tech&&!Tech.has(t,G.tech))continue;if((r.metal||0)<G.metal.metal+.3||(r.wood||0)<(G.metal.wood||0)+.2||(r.hides||0)<(G.metal.hides||0))continue;const n=L[k]*(k==='sword'||k==='crossbow'?1.6:k==='spear'?.9:1);if(n>bn){bn=n;best=k}}if(!best&&(r.metal||0)>=2.2&&(r.wood||0)>=.8&&(t.arms||0)<Mining.fighters(t)*.6)best=Tech.has(t,'bronze')&&(t.era||1)>=GEAR.sword.era?'sword':'spear';   /* with metal to spare, arms are laid up against a bad year */
    return best},
  metal(t){if(!t.mil)return 0;const L=t._lack||(t._lack=this.lacks(t));let s=0;for(const k in L)if(GEAR[k].metal&&(t.era||1)>=GEAR[k].era&&(!GEAR[k].tech||Tech.has(t,GEAR[k].tech)))s+=L[k]*GEAR[k].metal.metal;return Math.min(9,s)},
  forge(p,t){const k=this.order(t);if(!k)return null;const C=GEAR[k].metal,r=t.res;for(const m in C){r[m]-=C[m];Econ.flow(t,m,-C[m])}const M=this.of(t);(M.stock[k]||(M.stock[k]=[])).push(this.craftQ(p,[.35,.48,.62,.78][Tech.grade(t)]||.5));M.made++;M.forged=(M.forged||0)+1;if(GEAR[k].att)t.arms=(t.arms||0)+1;t._lack=null;return GEAR[k].one},
  /* a rich treasury buys what the smith cannot make, from a people it trades with that has metal to spare */
  buy(t){const M=t.mil;if((t.treasury||0)<35||!t.ties)return;const L=t._lack||{};for(const k of['sword','mail','crossbow','plate']){const G=GEAR[k];if(!L[k]||(t.era||1)<G.era)continue;const price=G.metal.metal*9+3;if(t.treasury<price+25)continue;
      let o=null;for(const id in t.ties){const q=Folk.tribes.get(+id);if(!q||t.ties[id]<1||War.enemy(t,q)||!Tech.grade(q)||G.tech&&!Tech.has(q,G.tech)||(q.res.metal||0)<G.metal.metal+1)continue;if(!o||q.res.metal>o.res.metal)o=q}if(!o)continue;
      o.res.metal-=G.metal.metal;Econ.flow(o,'metal',-G.metal.metal);if((o.era||1)>=3)o.treasury=(o.treasury||0)+price;else o.store+=price;t.treasury-=price;(M.stock[k]||(M.stock[k]=[])).push([.35,.48,.62,.78][Tech.grade(o)]);M.bought=(M.bought||0)+1;L[k]--;if(!M.toldBuy){M.toldBuy=1;Folk.event2(t,o,'The '+t.name+' bought arms for their soldiers from the smiths of the '+o.name+'.','economy')}return}},
  wear(p,x){const G=p.sol.gear;for(const k in G){if(k==='horse')continue;G[k]-=x*GEAR[k].wear;if(G[k]<.12){delete G[k];const t=Folk.tribes.get(p.tribe);if(t){t._lack=null;this.of(t).broken=(this.of(t).broken||0)+1}}}},
  /* ---------- horses under riders ---------- */
  mount(p){const s=p.sol;if(!s||s.mt||!s.gear.horse)return;const a=Eco.byId.get(s.mount);if(!a||a.dead)return;s.mt=1;p.ride=1;a.rider=p.id},
  unmount(p,lose){const s=p.sol;if(!s)return;const a=s.mount&&Eco.byId.get(s.mount);if(a){a.rider=0;if(s.mt){a.x=p.x;a.y=p.y}}s.mt=0;p.ride=0;if(lose)s.mount=0},
  /* ---------- the training ground ---------- */
  yard(t){const L=Settle.of(t).filter(b=>b.done&&!b.abandoned&&SHELTER[b.kind].cat==='military');return L.filter(b=>/^(training_ground|armory_yard|stone_barracks)$/.test(b.kind)).sort((a,b)=>SHELTER[b.kind].foot-SHELTER[a.kind].foot)[0]||null},
  field(t){const b=this.yard(t);if(b){const c=Settle.centre(b);return{x:c[0],y:c[1],b,q:b.kind==='training_ground'?1.7:b.kind==='armory_yard'?2:2.3}}const M=this.of(t);if(M.fld&&M.fld.at===t.camp.since&&Folk.ok(M.fld.x,M.fld.y))return M.fld;
    const c=t.camp,a0=Layout.orient(t).open;for(const r of[3.8,4.4,5,5.8,6.6])for(const o of[0,.5,-.5,1,-1,1.6,-1.6,2.4]){const x=c.x+Math.cos(a0+o)*r,y=c.y+Math.sin(a0+o)*r*.8;if(!Folk.ok(x,y)||!Folk.ok(x+.8,y)||!Folk.ok(x-.8,y)||Eco.Wet[Eco.idx({x,y})]||Settle.list.some(b=>Math.hypot(b.x-x,b.y-y)<(Settle.def(b).foot||1)*.5+1.1))continue;return M.fld={x,y,q:1,at:c.since}}return M.fld={x:c.x+1.6,y:c.y+1.2,q:1,at:c.since}},
  /* a place in the ranks: k along the rank, r the rank (screen left-right and front-back) */
  spot(t,k,r){const f=this.field(t),[dx,dy]=Iso.un(k*.4,r*.2);return[f.x+dx,f.y+dy]},
  day(){return Math.floor((W.time+DAY*.25)/DAY)},
  drills(t,u,p,hr){if(hr<6.4||hr>=(p.sol.full?15.2:14.2)||u.S.length<2&&t.mil.units.length<2)return false;const s=p.sol,M=t.mil,days=t.store/Math.max(1,t.members.size*.67);if(days<(s.full?.8:1.2)||p.energy<.03||p.hunger>.6||p.hp<.55||s.loy<.18)return false;
    if(!s.full&&p.role==='farmer'&&(seasonAt()===2||Farm.sowing(t)))return false;return this.muster(t,u)},
  /* is today a muster day of this unit? In quiet years the levy drills every third or fourth day, in danger every day */
  every(t,u){const T=t.mil.threat;return CORPS[u.corps].full?(T<.5?2:1):T>.6?1:T>.35?2:(t.era||1)===1?4:3},
  muster(t,u){return(u.id+this.day())%this.every(t,u)===0},
  /* mornings of drill belong to the unit: the wall and the works wait (fort.js) */
  busy(p,t){const s=p.sol,u=t.mil&&this.unit(t,s.u),hr=(W.time/DAY*24+6)%24;return!!u&&hr>6.4&&hr<15&&u.S.length>1&&this.muster(t,u)},
  /* the call to the ranks comes before a nap and before the day's work (Folk.decide) */
  fall(p,t,c){const u=t.mil&&this.unit(t,p.sol.u);if(!u||t.moving||c.storm)return false;
    if(!this.weapon(p)&&c.hr>=6.4&&c.hr<17.5&&p.energy>.15&&p.hunger<.6&&Math.random()<.7&&this.make(p,t))return true;   /* a soldier with empty hands sees to that first */
    return this.drills(t,u,p,c.hr)&&this.job(p,t,c)},
  /* the horn: in the morning those who drill today, or whose turn it is to go to a post, put down what they are doing */
  horn(t){const M=t.mil;if(t.moving||!M.units.length)return;for(const u of M.units){const d=this.muster(t,u),full=CORPS[u.corps].full,post=M.posts&&M.posts.some(o=>{const S=Strategic.get(o.s);return S&&this.atPost(t,S).filter(q=>!S.made||!q.sol.out.back&&q.sol.out.until-W.time>DAY).length<o.n}),arm=this.toMake(t);if(!d&&!full&&!post&&!arm)continue;
      for(const p of this.men(u)){if(!d&&!full&&!post&&(p.making?0:this.weapon(p)))continue;   /* the unarmed are called to make themselves a weapon */
        if(p.war||p.away||p.trade||p.ship||p.crew||p.pilgrim||p.refuge||p.trap||p.mc||/^(eat|drink|seekWater|warm|flee|defend|return|haul|butcher|milk|dig|migrate|carried|drill|post|relieved|guard|fletch)$/.test(p.state)||p.state==='sleep'&&p.energy<.1||p.carry>1||Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>15)continue;if(!full&&p.role==='farmer'&&(seasonAt()===2||Farm.sowing(t)))continue;Folk.done(p)}}},
  /* ---------- the watch at the strategic places ---------- */
  posts(t){const M=this.of(t);if(typeof Strategic==='undefined')return[];return Strategic.of(t).filter(s=>STRAT_KINDS[s.k].land&&s.k!=='valley').filter(s=>{const d=Math.hypot(s.x-t.camp.x,s.y-t.camp.y);return d>4&&d<27&&Way.joined(t.camp.x,t.camp.y,s.x,s.y)}).sort((a,b)=>STRAT_KINDS[b.k].shield*b.v-STRAT_KINDS[a.k].shield*a.v)},
  atPost(t,s){const o=[];for(const u of this.units(t))for(const p of this.men(u))if(p.sol.out&&p.sol.out.s===s.id)o.push(p);return o},
  /* how well a place is guarded, for the war (strategic.js): the men who stand there now */
  guards(t,s){let v=0;for(const p of this.atPost(t,s))if(p.sol.out.at)v+=this.str(p,t);return Math.min(1.2,v*.3)},
  send(p,t){const M=t.mil,s=p.sol,A=M.posts;if(!A||!A.length||p.hp<.7||p.hunger>.5||p.thirst>.45||p.energy<.5||War.of(t).some(w=>w.battle))return false;const days=t.store/Math.max(1,t.members.size*.67);if(days<(A.some(o=>o.s>=1e6)?1.1:1.6))return false;
    if(!s.full&&p.role==='farmer'&&(seasonAt()===2||seasonAt()===0))return false;if(s.full&&s.k==='guard'||s.last>W.time-DAY*(s.full?A.some(o=>o.s>=1e6&&o.s<2e6)?.5:1:2.5))return false;
    for(const o of A){const S=Strategic.get(o.s);if(!S)continue;/* those who soon go home, or are on the way, no longer count: the relief comes before they leave */const here=this.atPost(t,S).filter(q=>!S.made||!q.sol.out.back&&q.sol.out.until-W.time>DAY).length;if(here>=o.n)continue;const d=Math.hypot(S.x-t.camp.x,S.y-t.camp.y),trip=2*d/15+(s.full?2.2+(S.food>2&&S.made?S.k==='fort'?4.5:2.4:0):1.2),food=Math.min(trip*.85,t.store*.12);if(food<trip*.5)continue;t.store-=food;Econ.flow(t,'food',-food);
      const ld=typeof Infra!=='undefined'?Infra.load(t,S,p):0;s.out={s:S.id,k:here,food,ld,water:3.2,until:W.time+DAY*trip,at:0,back:0};p.away=1;p.carry=0;this.mount(p);Folk.dress(p,t);this.duty(p,t,Folk.lctx(Folk.idx(p)));if(!o.told){o.told=1;this.note(t,p.name+' was sent with '+(o.n>1?'a few others':'food and water')+' to '+(S.post&&S.post.prog<1&&S.made?'build at ':'keep watch at ')+Strategic.title(S)+'.')}return true}
    return false},
  duty(p,t,c){const s=p.sol,o=s&&s.out;if(!o){p.away=0;return false}const S=Strategic.get(o.s),i=Folk.idx(p),hd=Math.hypot(p.x-t.camp.x,p.y-t.camp.y);
    if(S&&S.food>0&&o.at&&!o.back&&p.hunger>.35){const k=Math.min(S.food,p.hunger-.05);S.food-=k;p.hunger-=k}if(S&&S.made&&o.at&&S.post&&S.post.prog>=1)o.water=3.2;if(p.hunger>.42&&o.food>0){const k=Math.min(o.food,p.hunger-.08);o.food-=k;p.hunger-=k}if(Eco.atWater(i)){o.water=3.2;if(p.thirst>.25){Folk.set(p,'drink');return true}}if(p.thirst>.42&&o.water>0){const k=Math.min(o.water,p.thirst-.08);o.water-=k;p.thirst-=k}
    if(p.thirst>.6||p.hunger>.75){if(!o.back)o.back=1;if(p.thirst>.62)return false}
    if(!o.back&&(!S||S.by!==t.id||W.time>o.until-hd/14*DAY||p.hp<.5||p.sick>.2||t.moving||War.of(t).some(w=>w.battle&&w.battle.def===t.id)))o.back=1;
    if(o.back){if(hd<3.2){t.store+=Math.max(0,o.food);s.out=null;s.last=W.time;p.away=0;s.xp=Math.min(1,s.xp+.012);this.unmount(p);Folk.dress(p,t);Folk.done(p);return false}
      if(c.night&&p.energy<.3&&hd>5){Folk.set(p,'sleep');p.biv=1;p.warmth=Math.max(p.warmth,.5);return true}Folk.set(p,'relieved',t.camp.x+(p.id%5-2)*.3,t.camp.y+.6);return true}
    const a=o.k*2.1+.6,x=S.x+Math.cos(a)*(S.made&&S.post?S.post.foot*.36+.35:.95),y=S.y+Math.sin(a)*(S.made&&S.post?S.post.foot*.24+.45:.75),d=Math.hypot(p.x-x,p.y-y);
    if(d>1.3){if(c.night&&p.energy<.25&&d>5){Folk.set(p,'sleep');p.biv=1;p.warmth=Math.max(p.warmth,.5);return true}Folk.set(p,'post',x,y);return true}
    if(!o.at){o.at=1;if(s.mt)this.unmount(p);if(o.ld){S.food=(S.food||0)+o.ld;o.ld=0}}p.warmth=Math.max(p.warmth,S.made&&S.post.prog>=1?.85:.6);if(S.made)S.manAt=W.time;
    if((c.night&&(o.k%2===this.day()%2||p.energy<.35)||p.energy<.15)){Folk.set(p,'sleep');p.biv=1;return true}if(!c.night&&!c.storm&&(S.road||S.made&&S.post&&S.post.prog<1)){Folk.set(p,'raise',S.x+Math.cos(a)*(S.road?.5:S.post.foot*.5+.2),S.y+Math.sin(a)*(S.road?.35:S.post.foot*.32+.2));return true}Folk.set(p,'guard',x,y);return true},
  /* ---------- a day in the service (from Folk.decide, by day) ---------- */
  job(p,t,c){const s=p.sol,M=t.mil;if(!M||t.moving||c.storm)return false;const u=this.unit(t,s.u);if(!u)return false;const hr=c.hr;
    if(hr>=6.4&&hr<10.5&&this.send(p,t))return true;
    if(this.drills(t,u,p,hr)){const D=M.units.filter(q=>q.S.length>0),row=D.filter(q=>q.id<u.id&&this.sameDay(t,q,u)).length,L=u.S.filter(id=>id!==u.cmd),k=L.indexOf(p.id),W0=UNITS[u.type].cls==='cavalry'?.9:1;
      const w=Math.min(5,Math.max(3,Math.ceil(L.length/2))),q=p.id===u.cmd?this.spot(t,-(w+1)/2-.2,row*2.1+.3):this.spot(t,(k%w-(w-1)/2)/W0,row*2.1+(k/w|0)*1.1-.3);if(UNITS[u.type].cls==='cavalry')this.mount(p);if(!(p.skin>0))p.skin=.9;if(!(p.prov>0)&&t.store>t.members.size){p.prov=.4;t.store-=.4;Econ.flow(t,'food',-.4)}   /* a skin of water and some bread for the morning */
      Folk.set(p,'drill',q[0],q[1]);p.away=0;return true}
    if(M.pj&&hr<18.5&&(s.full||p.role!=='farmer')&&Math.random()<.75){const b=Settle.byId.get(M.pj);if(b&&!b.done&&Settle.job(p,t,b))return true}
    if(!s.full){const bare=UNITS[u.type].req.concat(UNITS[u.type].want.slice(0,1)).some(k=>s.gear[k]==null);if((bare||p.making)&&hr>7&&hr<18&&Math.random()<(M.threat>.5?.9:.6)&&this.make(p,t))return true;return false}
    if(t.store<t.members.size*.5)return false;   /* hunger: every hand looks for food */
    if(Math.random()<.5&&this.make(p,t))return true;
    if(s.k==='guard'){const b=Settle.of(t).filter(b=>b.done&&(POLITY_SEATS.includes(b.kind)||b.kind==='chief_lodge')).pop();if(b&&Math.random()<.7){const d=Settle.door(b),k=u.S.indexOf(p.id);Folk.set(p,'guard',d[0]+(k%2?.45:-.45),d[1]+.18+(k>>1)*.22);return true}}
    /* rounds of the village and the land about it; now and then a rest by the yard */
    if(Math.random()>.55+M.threat*.4){const q=this.spot(t,(p.id%5)-2,2.2+(p.id%3)*.4);Folk.set(p,'idle',q[0],q[1]);p.commit=6;return true}
    const a=((W.time/DAY)*1.7+p.id*.9)%6.283,r=t.fort&&t.fort.done?6.5:7.5;for(let k=0;k<5;k++){let x=t.camp.x+Math.cos(a+k*.5)*r,y=t.camp.y+Math.sin(a+k*.5)*r*.8;const fb=t.fort&&t.fort.wide&&t.fort.done&&t.fort.box;if(fb&&p.id%2){/* every other man walks the wide wall */const C=Math.cos(a+k*.5),S=Math.sin(a+k*.5);x=t.camp.x+C*((C>0?fb[2]-t.camp.x:t.camp.x-fb[0])-2.6);y=t.camp.y+S*((S>0?fb[3]-t.camp.y:t.camp.y-fb[1])-2.6)}if(Folk.ok(x,y)&&!Eco.Wet[Eco.idx({x,y})]){if(s.gear.horse)this.mount(p);Folk.set(p,'patrol',x,y);return true}}return false},
  sameDay(t,a,b){return this.muster(t,a)&&this.muster(t,b)},
  /* ---------- the hours themselves (from Folk.work) ---------- */
  work(p,dt){const s=p.sol,t=Folk.tribes.get(p.tribe);if(p.state==='fletch'){if(!t){Folk.done(p);return true}if(Folk.arrived(p,.6)&&p.stT>8){this.made(p,t);Folk.done(p);p.state='idle'}return true}if(!s||!t)return false;
    switch(p.state){
      case'drill':{if(!Folk.arrived(p,.35)){if(p.stT>18)Folk.done(p);return true}const u=this.unit(t,s.u);if(!u||p.energy<.01||(W.time/DAY*24+6)%24>15.4){this.unmount(p);Folk.done(p);p.state='idle';Folk.dress(p,t);return true}
        const c=u.cmd&&Folk.byId.get(u.cmd),here=c&&c.state==='drill',L=here?this.cmd(c).leadership:0,cap=s.full?.97:(t.era||1)===1?.4:.6,f=this.field(t);
        const g=dt*.07*f.q*(typeof Infra!=='undefined'?Infra.ground(t,u):1)*(here?.8+.7*L:.55)*(.7+.6*s.mor);s.dr+=Math.max(0,(cap-s.dr))*g;s.dis+=Math.max(0,(s.full?.95:.65)-s.dis)*g*.8;s.xp+=Math.max(0,.18-s.xp)*g*.3;u.fam=Math.min(1,(u.fam||0)+dt*.0028*(s.full?1.4:1)*(here?1.2:.6)*f.q/Math.max(2,u.S.length)*3);if(c===p)s.xp=Math.min(1,s.xp+dt*.0006);
        p.hunger=Math.min(1,p.hunger+dt/DAY*.7);p.thirst=Math.min(1,p.thirst+dt/DAY*.7);p.energy=Math.max(0,p.energy-dt/DAY*.5);this.wear(p,dt*.00045);t.mil.hours=(t.mil.hours||0)+dt;
        p.face=c===p?-1:1;const U=UNITS[u.type],b=Math.floor((W.time+(U.cls==='ranged'?u.id*.4+p.id*.37:u.id*.7))/2.2);if(p.beatD!==b){p.beatD=b;p.lunge=.35;p.atk=U.cls==='ranged'?'throw':'melee';p.atkT=W.time;if(U.cls==='ranged'&&s.gear.bow!=null&&W.time-0>0&&typeof PeopleArt!=='undefined'){const q=Iso.un(-1.5,-.28);PeopleArt.spear(p.x,p.y,p.x+q[0],p.y+q[1],1,1)}}return true}
      case'guard':if(Folk.arrived(p,.3)){s.xp=Math.min(1,s.xp+dt/DAY*.008);if(p.stT>9)Folk.done(p)}return true;
      case'patrol':if(Folk.arrived(p,.6)||p.stT>20){s.xp=Math.min(1,s.xp+.002);this.unmount(p);Folk.done(p)}return true;
      case'raise':{const S=s.out&&Strategic.get(s.out.s);if(!S||p.stT>16||p.energy<.08){Folk.done(p);return true}if(!Folk.arrived(p,.5)){if(p.stT>9)Folk.done(p);return true}p.face=S.x-S.y<p.x-p.y?1:-1;p.buildT=(p.buildT||0)+dt;if((p.buildT%1.2)<dt)p.lunge=.32;p.energy=Math.max(0,p.energy-dt/DAY*.3);Infra.labour(p,t,S,dt);if(S.road?!t.mil.road||t.mil.road.n!==(p.rdN==null?p.rdN=t.mil.road.n:p.rdN):S.post&&S.post.prog>=1){p.rdN=null;Folk.done(p)}return true}
      case'post':case'relieved':if(Folk.arrived(p,.9))Folk.done(p);return true}
    return false},
  /* what a soldier wears when on duty (guards, garrisons and companies always do) */
  DUTY:/^(drill|guard|patrol|post|relieved|march|fight|raise)$/,
  dress(p,t){const s=p.sol;if(!s||!t||p.age<14)return'';if(!s.full&&!(this.DUTY.test(p.state)||s.out||p.war&&p.war.side!=='hide'))return'';const u=this.unit(t,s.u),e=t.era||1;if(!u)return'';const U=UNITS[u.type];
    if(p.sex==='F')return e<3&&U.sprF?U.sprF[p.id%U.sprF.length]:'';if(s.rank>=6&&e>=4)return'marshal_m';if(s.rank===4&&e>=4&&U.cls==='infantry')return'sergeant_m';if(e<3&&Folk.desertDress(p,t,'warrior',e))return'desert_warrior_m';
    const L=U.spr[e]||U.spr[Math.min(4,e+1)]||U.spr[e-1];if(!L)return'';return L[(u.id+(u.corps==='levy'||e<3?p.id:0))%L.length]},
  /* ---------- who commands ---------- */
  command(t){const M=this.of(t),S=this.soldiers(t),e=t.era||1;if(!S.length){M.lead=0;M.gen=[];M.reg=[];return}
    /* the marshal is a councillor of the ruler (statecraft.js); before there are marshals the best warrior leads */
    const mar=t.council&&t.council.marshal&&Folk.byId.get(t.council.marshal);let lead=mar&&!mar.dead&&mar.tribe===t.id?mar:null;if(!lead){const cur=Folk.byId.get(M.lead);lead=cur&&!cur.dead&&cur.tribe===t.id&&cur.sol&&cur.age<58?cur:S.slice().sort((a,b)=>this.cmdScore(b)-this.cmdScore(a))[0]}
    if(lead&&M.lead!==lead.id){const was=M.lead;M.lead=lead.id;Folk.note(lead,e>=3&&lead===mar?'Took command of the army of the '+t.name:'Was followed as war leader of the '+t.name);if((was||e>=3)&&W.time-(M.toldLead||-1e9)>YEAR*(e>=3?1.5:4))M.toldLead=W.time,this.note(t,lead.name+(e>=3&&lead===mar?', the marshal, took':' took')+' command of the '+this.formName(t).toLowerCase()+' of the '+t.name+'.',M.told?1:0)}
    for(const p of S)p.sol.rank=p===lead?7:p.sol.xp>.3?2:p.sol.dr>.18?1:0;
    for(const u of M.units){const L=this.men(u);if(!L.length)continue;const cur=Folk.byId.get(u.cmd);if(!cur||cur.dead||!cur.sol||cur.sol.u!==u.id||cur.age>55){const c=L.slice().sort((a,b)=>this.cmdScore(b)-this.cmdScore(a))[0];if(u.cmd&&u.cmd!==c.id)u.fam*=.92;u.cmd=c.id;if(L.length>=3)Folk.note(c,'Was made '+CORPS[u.corps].lead+' of the '+this.kindName(u,t).toLowerCase()+' of '+t.camp.name)}
      const c=Folk.byId.get(u.cmd);if(c&&c!==lead)c.sol.rank=u.corps==='garrison'?5:4;const x=L.filter(p=>p.sol.rank<3).sort((a,b)=>b.sol.xp-a.sol.xp)[0];if(x&&L.length>=5)x.sol.rank=3}
    /* generals (Medieval): over the levy and over the standing corps, when there are units enough to need them */
    M.gen=[];if(e>=4&&M.units.length>=3){for(const full of[1,0]){const G=M.units.filter(u=>CORPS[u.corps].full===full);if(G.length<2&&!(full&&G.length))continue;const c=G.map(u=>Folk.byId.get(u.cmd)).filter(p=>p&&p.sol&&p!==lead&&!M.gen.some(g=>g.id===p.id)).sort((a,b)=>this.cmdScore(b)-this.cmdScore(a))[0];if(c){c.sol.rank=6;M.gen.push({id:c.id,full,units:G.map(u=>u.id)})}}}
    this.regions(t)},
  /* regional commanders (from the levies on): each holds a part of the people's land. A march is the garrisons of the border places,
     under the best of their wardens; the home country is the levy that stands about the seat. The marshals of the vassal peoples
     answer for their own lands (vassalArmies). M.reg [{id, k:'march'|'home', units, s place}] */
  regions(t){const M=t.mil,e=t.era||1;M.reg=[];if(e<3||M.units.length<3)return;const taken=new Set([M.lead,...M.gen.map(g=>g.id)]);
    const name=(k,G,s)=>{if(!G.length)return;const c=G.map(u=>Folk.byId.get(u.cmd)).filter(p=>p&&p.sol&&!taken.has(p.id)).sort((a,b)=>this.cmdScore(b)-this.cmdScore(a))[0];if(!c)return;taken.add(c.id);c.sol.rank=Math.max(c.sol.rank,5);M.reg.push({id:c.id,k,units:G.map(u=>u.id),s:s||0});if(c.sol.reg!==k){c.sol.reg=k;Folk.note(c,k==='march'?'Was given the command of the borders of the '+t.name:'Was given the command of the country about '+t.camp.name)}};
    const gar=M.units.filter(u=>u.corps==='garrison'),lev=M.units.filter(u=>!CORPS[u.corps].full);name('march',gar,(M.posts&&M.posts[0]||{}).s);if(lev.length>=2)name('home',lev);
    for(const u of M.units){const c=Folk.byId.get(u.cmd);if(c&&c.sol&&c.sol.reg&&!M.reg.some(r=>r.id===c.id))c.sol.reg=''}},
  region(t,u){return(t.mil.reg||[]).find(r=>r.units.includes(u.id))||null},
  vassalArmies(t){return Polity.vassals(t).filter(o=>o.mil&&o.mil.units.length).map(o=>({t:o,lead:Folk.byId.get(o.mil.lead)||null,n:o.mil.units.reduce((a,u)=>a+u.S.length,0),ready:o.mil.ready||0}))},
  /* those above a unit, nearest first: the regional commander, the general, the marshal */
  chain(t,u){const M=t.mil,o=[],r=this.region(t,u),g=(M.gen||[]).find(g=>g.units.includes(u.id));for(const id of[r&&r.id,g&&g.id,M.lead]){const p=id&&id!==u.cmd&&Folk.byId.get(id);if(p&&!p.dead&&!o.includes(p))o.push(p)}return o},
  superior(t,p){const M=t.mil;if(!M)return 0;if(p.id===M.lead)return t.chief===p.id?0:t.chief;if(!p.sol)return 0;const u=this.unit(t,p.sol.u);if(u&&u.cmd!==p.id)return u.cmd||M.lead;const r=u&&this.region(t,u);if(r&&r.id!==p.id&&!M.gen.some(g=>g.id===p.id))return r.id;const g=M.gen.find(g=>g.id!==p.id&&u&&g.units.includes(u.id));return g?g.id:M.lead},
  /* ---------- every half day ---------- */
  tick(t){const M=this.of(t),ppl=Folk.member(t),A=this.adults(t).length,days=Econ.days(t,ppl.length),e=t.era||1;t._lack=null;
    /* the rolls: the dead, those who left, and people who came from another tribe under arms */
    for(const u of M.units)u.S=u.S.filter(id=>{const p=Folk.byId.get(id);return p&&!p.dead&&p.tribe===t.id&&p.sol&&p.sol.u===u.id});
    for(const p of ppl)if(p.sol&&(p.sol.t!==t.id||!M.units.some(u=>u.id===p.sol.u))){const G=p.sol.gear;p.sol=null;p.away=0;p.ride=0;p.sprRole='';if(G)for(const k in G)if(k!=='horse')(M.stock[k]||(M.stock[k]=[])).push(G[k])}
    if(!M.tendAt||W.time-M.tendAt>YEAR){M.tendAt=W.time;M.tend=this.tend(t)}
    M.scare=Math.max(0,(M.scare||0)-.02);const th=this.danger(t);M.threat+=(th-M.threat)*(th>M.threat?.5:.12);
    /* arms forged before there were soldiers to carry them (older worlds) */
    if(!M.began){M.began=W.time;const n=Math.min(16,Math.floor(t.arms||0)),q=[.35,.48,.62,.78][Tech.grade(t)];for(let k=0;k<n;k++){const g=k%2&&Tech.has(t,'bronze')?'sword':'spear';(M.stock[g]||(M.stock[g]=[])).push(q)}}
    /* a new age, a new kind of army: the old corps is taken into the new one */
    const base=e<=1?'warband':e===2?'militia':'levy';for(const u of M.units)if(!CORPS[u.corps].full&&u.corps!==base){const was=u.corps;u.corps=base;for(const p of this.men(u)){p.sol.k=base;if(e>=3&&p.sex==='F')this.discharge(t,p,'Laid down her arms when the levy of the men was called')}if(!M.turned||M.turned!==base){M.turned=base;this.note(t,was==='warband'?'The war band of the '+t.name+' became the militia of '+t.camp.name+': every able household now sends someone to drill.':'The militia of the '+t.name+' was ordered into a levy, called up unit by unit.')}}
    const w=M.want=this.want(t,A,days),S=this.soldiers(t);let part=S.filter(p=>!p.sol.full),full=S.filter(p=>p.sol.full);
    /* sent home: too old, crippled, worn out, disloyal, or more than can be kept */
    for(const p of S){if(p.war||p.sol.out)continue;const s=p.sol;if(p.age>(s.full?50:54)||p.hp<.25&&s.full||p.preg>.2||p.id===t.chief||p.id===t.shaman)this.discharge(t,p,p.age>49?'Put down the spear after '+Math.max(1,Math.round((W.time-s.since)/YEAR))+' years of service':'Left the service');
      else if(s.loy<.08&&s.full){M.left=(M.left||0)+1;this.discharge(t,p,'Left the service unpaid and bitter');if(!(M.toldLeft>W.time-YEAR)){M.toldLeft=W.time;this.note(t,p.name+' left the service of the '+t.name+': '+(M.pay<.5?'there was no pay.':'the soldiers had lost their faith in the ruler.'))}}}
    part=part.filter(p=>p.sol);full=full.filter(p=>p.sol);const drop=(L,n)=>L.filter(p=>!p.war&&!p.sol.out).sort((a,b)=>a.sol.xp+a.sol.dr+a.sol.rank*.1-(b.sol.xp+b.sol.dr+b.sol.rank*.1)).slice(0,n);
    if(full.length>w.full+(days<1?0:1)){const n=Math.min(days<1?4:1,full.length-w.full);for(const p of drop(full,n))this.discharge(t,p,w.why?'Sent home from the service: '+w.why:'Sent home from the service');if(days<1.2&&!(M.toldHungry>W.time-YEAR)){M.toldHungry=W.time;this.note(t,'With the stores running low, the '+t.name+' sent soldiers home to the fields.')}}
    if(part.length>w.part*1.35+1)for(const p of drop(part,Math.min(3,Math.ceil(part.length-w.part*1.35))))this.discharge(t,p,'Went back to ordinary work');
    /* no use calling up more people than can be given a weapon, unless the enemy is at the door */
    const now=this.soldiers(t),bare=now.filter(p=>!this.weapon(p)).length,can=this.canMake(t,'spear');M.bare=bare;M.open=Math.max(0,Math.min(4,w.part+w.full-now.length));if(now.length>=3&&bare>Math.max(can?2:1,now.length*(can?.55:.4))&&M.threat<.7){w.part=Math.min(w.part,part.length);w.full=Math.min(w.full,full.length);w.why=w.why||'there are not arms enough'}
    /* called up */
    const press=M.threat>.7?4:M.threat>.4?2:1,first=!M.units.length;
    if(part.length<w.part)this.recruit(t,A,base,Math.min(first?3:press,w.part-part.length));
    if(full.length<w.full&&days>=(M.threat>.7?1:2)){const G=Polity.gov(t),wantG=(G.hereditary||t.gov&&/lordship|kingdom|theocracy/.test(t.gov.type))?Math.min(6,1+Math.round(w.full*.4)):0,cnt=k=>M.units.filter(u=>u.corps===k).reduce((a,u)=>a+u.S.length,0),P=this.posts(t).length;
      const vets=e>=4?this.soldiers(t).filter(p=>p.sol.k==='regular'&&p.sol.xp>=UNITS.elite.xp&&p.sol.dr>=UNITS.elite.drill).length:0;
      const k=cnt('guard')<wantG&&this.canType(t,'guard')?'guard':cnt('garrison')<Math.min(6+3*Strategic.of(t).filter(s=>s.k==='fort').length,P*2,Math.ceil(w.full*.45))?'garrison':'regular';this.recruit(t,A,k,1);if(vets>=4&&cnt('elite')<4&&this.canType(t,'elite'))this.makeElite(t)}
    /* units too small to stand are folded into their fellows; empty ones are struck off */
    for(const u of M.units){if(u.S.length&&u.S.length<3&&W.time-u.since>DAY*3&&u.corps!=='guard'){const o=M.units.find(q=>q!==u&&q.corps===u.corps&&q.S.length>=2&&q.S.length+u.S.length<=this.size(t,q)+2&&!UNITS[q.type].max);if(o){for(const p of this.men(u)){p.sol.u=o.id;o.S.push(p.id)}u.S=[]}}}
    M.units=M.units.filter(u=>u.S.length||W.time-u.since<DAY*.6);
    this.works(t,ppl,days);this.rearm(t);t._lack=this.lacks(t);this.buy(t);this.issue(t);t._lack=null;this.command(t);this.spirit(t,days);
    /* the watch: which places, how many at each */
    const P=this.posts(t),gar=M.units.filter(u=>u.corps==='garrison').reduce((a,u)=>a+u.S.length,0),old=M.posts||[],most=gar?Math.ceil(gar/2):e>=2&&days>2&&M.units.reduce((a,u)=>a+u.S.length,0)>=(M.threat>.24?4:5)?1:0;M.posts=typeof Infra!=='undefined'?Infra.watch(t,P,old,most,gar>=3?2:M.threat>.7?2:1,gar):P.slice(0,most).map(s=>{const o=old.find(q=>q.s===s.id);return{s:s.id,n:gar>=3?2:M.threat>.7?2:1,told:o?o.told:0}});const gu=M.units.filter(u=>u.corps==='garrison');gu.forEach((u,i)=>{const L=M.posts.filter(q=>!(q.s>=2e6)),q=L[i%Math.max(1,L.length)];u.obj=q?{k:'hold',s:q.s}:null});
    for(const u of M.units)this.measure(t,u,days);
    const spare=k=>(M.stock[k]||[]).filter(q=>q>=this.WORN).length;M.raw=this.soldiers(t).filter(p=>p.sol.dr<.15).length;M.cost={hands:A?this.soldiers(t).filter(p=>p.sol.full).length/A:0,food:this.soldiers(t).length*.67,wage:this.soldiers(t).filter(p=>p.sol.full).length*this.wage(t)};
    M.sup={food:days,med:+((t.res&&t.res.medicine)||0).toFixed(2),spare:Object.keys(M.stock).reduce((a,k)=>a+(k==='arrows'?0:spare(k)),0),lack:this.lacks(t),horses:this.freeHorses(t).length,herbs:Tech.has(t,'herbs')?1:0,pay:M.pay};t._lack=M.sup.lack;M.str=M.units.reduce((a,u)=>a+u.str,0);M.ready=M.units.length?M.units.reduce((a,u)=>a+u.ready*u.S.length,0)/Math.max(1,M.units.reduce((a,u)=>a+u.S.length,0)):0;
    const n=M.units.reduce((a,u)=>a+u.S.length,0);if(!M.told&&n>=3){M.told=1;const L=Folk.byId.get(M.lead),nm=L?L.name:'the boldest';this.note(t,e<=1?nm+' gathered the first war band of the '+t.name+': '+n+' warriors who will stand together when the need comes.':e===2?'The households of '+t.camp.name+' formed a militia of '+n+' under '+nm+'.':'The '+t.name+' put '+n+' people under arms under '+nm+'.');if(typeof History!=='undefined')History.add(t,'The '+t.name+' raised their first '+(e<=1?'war band':e===2?'militia':'levy')+'.','war')}
    if(!M.toldG&&M.units.some(u=>u.corps==='guard'&&u.S.length>=2)){M.toldG=1;const r=Folk.byId.get(t.chief);this.note(t,'A household guard was sworn to '+(r?'the '+Polity.title(t,r)+' '+r.name:'the ruler')+' of the '+t.name+'.')}
    if(!M.toldR&&M.units.some(u=>u.corps==='regular'&&u.S.length>=3)){M.toldR=1;this.note(t,'The '+t.name+' now keep a standing company: soldiers who do nothing else, paid from the treasury.')}},
  makeElite(t){const M=t.mil,L=this.soldiers(t).filter(p=>p.sol.k==='regular'&&!p.war&&!p.sol.out&&p.sol.xp>=UNITS.elite.xp&&p.sol.dr>=UNITS.elite.drill).sort((a,b)=>b.sol.xp-a.sol.xp).slice(0,4);if(L.length<4)return;const u={id:this.nid++,corps:'elite',type:'elite',S:[],cmd:0,since:W.time,fam:.4,ord:0,vet:1,fallen:0,wounded:0,fights:0,wins:0,obj:null,state:'at home',x:t.camp.x,y:t.camp.y};M.units.push(u);
    for(const p of L){const o=this.unit(t,p.sol.u);if(o){o.S=o.S.filter(i=>i!==p.id);if(o.cmd===p.id)o.cmd=0}p.sol.u=u.id;p.sol.k='elite';u.S.push(p.id)}this.note(t,'The most seasoned soldiers of the '+t.name+' were gathered into an elite company.')},
  /* a unit is given a better kind when its people can carry it: at most one a tick */
  rearm(t){const M=t.mil,e=t.era||1,up={militia:['spearman','swordsman'],spearman:['shield','heavy'],swordsman:['heavy'],archer:['longbow'],shield:[]};
    for(const u of M.units){const L=this.men(u);if(!L.length)continue;const C=CORPS[u.corps];if(!UNITS[u.type].w[e]||!C.kinds.includes(u.type)){const k=this.pickType(t,u.corps);if(k)u.type=k}
      const dr=L.reduce((a,p)=>a+p.sol.dr,0)/L.length,xp=L.reduce((a,p)=>a+p.sol.xp,0)/L.length;u.vet=xp>.42&&e>=2?1:0;
      /* a unit that cannot be given its arms goes on as plain militia, with what it has */
      if(UNITS[u.type].req.length&&W.time-(u.armT||u.since)>YEAR*.5&&L.filter(p=>this.armed(p,u)).length<L.length*.35){const k=u.type==='militia'?null:C.full?(UNITS[u.type].cls!=='infantry'&&C.kinds.includes('swordsman')&&this.canType(t,'swordsman')?'swordsman':C.kinds.includes('spearman')&&this.canType(t,'spearman')?'spearman':null):'militia';if(k&&k!==u.type&&C.kinds.includes(k)){u.type=k;u.armT=W.time;u.fam*=.7;continue}}
      if(W.time-(u.armT||u.since)<YEAR*.6)continue;
      /* horses to spare and a people that leans to them: a company on foot is put on horseback */
      if(e>=3&&L.length>=2&&UNITS[u.type].cls!=='cavalry'&&UNITS[u.type].cls!=='special'){const free=this.freeHorses(t).length,k=free>=Math.max(2,L.length*.6)&&C.kinds.filter(k=>UNITS[k].cls==='cavalry'&&this.canType(t,k)&&this.weight(t,k)>this.weight(t,u.type)*1.2&&UNITS[k].req.every(g=>g==='horse'||L.filter(p=>p.sol.gear[g]!=null).length+(M.stock[g]||[]).length>=L.length*.6||g!=='mail'&&g!=='sword'&&this.canMake(t,g))).sort((a,b)=>this.weight(t,b)-this.weight(t,a))[0];
        if(k){const was=this.kindName(u,t);u.type=k;u.armT=W.time;u.fam*=.6;this.note(t,'The '+was.toLowerCase()+' of '+t.camp.name+' were given horses and now ride as '+this.kindName(u,t).toLowerCase()+'.');return}}
      for(const k of up[u.type]||[]){const U=UNITS[k];if(!C.kinds.includes(k)||!U.w[e]||dr<(U.drill||.2))continue;const have=U.req.every(g=>L.filter(p=>p.sol.gear[g]!=null).length+(M.stock[g]||[]).length>=L.length*.7);if(!have||M.units.filter(q=>q.type===k).length>=2+(k==='shield'?1:0))continue;const was=this.kindName(u,t);u.type=k;u.armT=W.time;u.fam*=.7;this.note(t,'The '+was.toLowerCase()+' of '+t.camp.name+' were armed anew and now fight as '+this.kindName(u,t).toLowerCase()+'.');return}}},
  /* pay, bread, a leader worth following: what holds an army together */
  spirit(t,days){const M=t.mil,S=this.soldiers(t),full=S.filter(p=>p.sol.full);if(full.length){const due=full.length*this.wage(t)*.5,x=Math.min(t.treasury||0,due);t.treasury=(t.treasury||0)-x;M.paid=(M.paid||0)+x;M.pay+=((due>0?x/due:1)-M.pay)*.4}else M.pay=1;
    const lead=Folk.byId.get(M.lead),LL=lead?this.cmd(lead).leadership:.3,con=t.content==null?.5:t.content;
    for(const u of M.units){const c=Folk.byId.get(u.cmd),K=c&&c.sol?this.cmd(c):null,up=this.chain(t,u),UL=up.length?up.reduce((a,q)=>a+this.cmd(q).leadership,0)/up.length:LL;for(const p of this.men(u)){const s=p.sol,fed=1-cl((p.hunger-.4)/.5);
        const co=cl(.22+.33*fed+.2*p.hp+.1*Math.min(1,p.energy*2)+.22*s.dr-(p.sick>0?.25:0)-(p.war||s.out?.18:0));s.con=this.con(p)+(co-this.con(p))*.12;
        const goal=.22+.2*fed+.1*Math.min(1,days/3)+.16*(K?K.leadership:0)+.06*UL+.1*(s.gear&&this.armed(p,u)?1:0)+.1*con+(M.glory||0)-(s.full?(1-M.pay)*.3:0);s.mor+=(cl(goal,.05,1)-s.mor)*.18;
        s.dis+=((s.full?.45:.28)-s.dis)*.006+(K?(K.discipline-s.dis)*.012:0);const lg=.25+.4*con+(s.full?.3*M.pay:.18)+.1*s.xp-(p.hunger>.7?.25:0);s.loy+=(cl(lg)-s.loy)*.05;s.dr*=.9985;s.dr=cl(s.dr)}}
    this.tendWounds(t);M.glory=(M.glory||0)*.96},
  /* the wounded who are at home are dressed with what medicine the people have; without any they heal as anyone does */
  tendWounds(t){const M=t.mil,r=t.res||{};let need=0,done=0;for(const p of this.soldiers(t)){if(p.hp>=.75||p.war||p.sol.out||p.dead)continue;need++;const x=Math.min(.12,r.medicine||0);if(x<.04)continue;r.medicine-=x;Econ.flow(t,'medicine',-x);p.hp=Math.min(1,p.hp+x*.7*(Tech.has(t,'medicine')?1.4:1));done++;M.healed=(M.healed||0)+x}M.hurt=need;M.dressed=done},
  weapon(p){const G=p.sol.gear;return G.spear!=null||G.sword!=null||G.bow!=null||G.crossbow!=null},
  armed(p,u){const R=UNITS[u.type].req,G=p.sol.gear;return R.length?R.every(k=>G[k]!=null):UNITS[u.type].want.some(k=>G[k]!=null)},
  /* how fast one goes on duty: scouts are quick, mail is heavy, the worn out drag their feet (people.js; p.ride gives the horse its own) */
  pace(p){const t=Folk.tribes.get(p.tribe),u=t&&t.mil&&this.unit(t,p.sol.u);if(!u)return 1;const U=UNITS[u.type];return(U.cls==='cavalry'?(p.ride?U.spd/1.4:1):U.spd||1)*(this.con(p)<.35?.9:1)},
  where(p,t){const s=p.sol;if(s.out){const S=Strategic.get(s.out.s);return(s.out.at?'at ':s.out.back?'coming home from ':'on the way to ')+(S?Strategic.title(S):'a pass')}if(p.war)return'with the army in the field';const d=Math.hypot(p.x-t.camp.x,p.y-t.camp.y);return p.state==='drill'?'on the drill ground of '+t.camp.name:d<9?'in '+t.camp.name:'in the country about '+t.camp.name},
  /* what the panels show and the war uses of a unit */
  measure(t,u,days){const L=this.men(u),n=L.length||1,U=UNITS[u.type],avg=f=>L.reduce((a,p)=>a+f(p),0)/n,R=U.req,Wt=U.want;let h=0,m=0,q=0,qn=0;for(const p of L){for(const k of R){m+=2;if(p.sol.gear[k]!=null)h+=2}for(const k of Wt.slice(0,2)){m+=1;if(p.sol.gear[k]!=null)h+=1}for(const k in p.sol.gear)if(k!=='horse'){q+=p.sol.gear[k];qn++}}
    const c=Folk.byId.get(u.cmd),K=c&&c.sol?this.cmd(c):null,up=this.chain(t,u);u.eq=m?h/m:1;u.q=qn?q/qn:0;u.dr=avg(p=>p.sol.dr);u.xp=avg(p=>p.sol.xp);u.mor=avg(p=>p.sol.mor);u.dis=avg(p=>p.sol.dis);u.loy=avg(p=>p.sol.loy);u.hp=avg(p=>p.hp);u.ord=cl((u.fam||0)*.4+u.dis*.25+(K?K.tactics*.2+K.leadership*.2:-.1)+(up.length?up.reduce((a,p)=>a+this.cmd(p).tactics,0)/up.length*.1:0));u.con=avg(p=>this.con(p));u.str=L.reduce((a,p)=>a+this.str(p,t),0);u.spd=U.spd*(U.cls==='cavalry'?(L.filter(p=>p.sol.gear.horse).length/n):1);if(U.cls==='cavalry')u.spd=Math.max(.95,u.spd);
    /* supply: bread, whole arms, and dressings for the wounded */
    let have=0,worn=0;for(const p of L)for(const k in p.sol.gear)if(k!=='horse'){have++;if(p.sol.gear[k]<this.WORN)worn++}const hurt=L.filter(p=>p.hp<.75).length,Q=u.supply={food:cl(cl(days/3)*.6+.4*(1-Math.max(0,avg(p=>p.hunger)-.4))),arms:cl((have?1-worn/have:R.length?0:1)*(.5+.5*u.eq)),med:hurt?cl((t.res&&t.res.medicine||0)/(hurt*.24)):1};
    u.sup=cl(Q.food*.7+Q.arms*.2+Q.med*.1);u.ready=cl(u.eq*.3+Math.min(1,u.dr/.55)*.22+u.sup*.18+u.mor*.14+u.ord*.1+Math.min(1,n/5)*.06)*(u.hp>.5?1:.7)*(.68+.32*Q.food);u.wounded=L.filter(p=>p.hp<.55).length;const out=L.filter(p=>p.sol.out).length,W0=L.some(p=>p.war);u.state=W0?'at war':out?out+' on watch':L.some(p=>p.state==='drill')?'drilling':'at home';u.x=avg(p=>p.x);u.y=avg(p=>p.y)},
  /* the soldiers build their own ground: a works of the army beside the village's own (Settle.start, Settle.job) */
  works(t,ppl,days){const M=t.mil;let b=M.pj&&Settle.byId.get(M.pj);if(b&&(b.done||b.gone||b.tribe!==t.id)){if(b.done)M.fld=null;b=null;M.pj=0}
    if(b&&W.time-Math.max(b.lastWork||0,b.gotT||0,b.started)>DAY*10){for(const k in b.got)t.res[k]=(t.res[k]||0)+b.got[k];(t.noSite||(t.noSite={}))[b.kind]=W.time;Settle.remove(b);b=null;M.pj=0}
    if(b||t.moving||days<1.5||W.time<(M.worksT||0)||(t.camp.kind!=='village'&&t.camp.kind!=='permanent'))return;M.worksT=W.time+DAY;const w=this.need(t,ppl,Settle.of(t));if(!w||Settle.of(t).some(q=>q.kind===w.kind))return;const xy=w.replace?null:this.site(t,SHELTER[w.kind].foot);if(!w.replace&&!xy){(t.noSite||(t.noSite={}))[w.kind]=W.time;M.worksT=W.time+DAY;return}if(xy)w.xy=xy;const keep=t.project;b=Settle.start(t,w.kind,w.why,w);t.project=keep;if(b)M.pj=b.id;else M.worksT=W.time+DAY*2.5},
  /* an open yard needs less of the ground than a house: the nearest level spot where nothing stands */
  site(t,foot){const c=t.camp,reg=Eco.region(c.x,c.y),h=foot*.42;let best=null,bs=1e9;/* in a crowded town, outside the houses */for(let k=0;k<820;k++){const a=k*2.39996,r=4.2+k/520*10,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r;if(r>=bs)break;let ok=Eco.region(x,y)===reg&&!Fort.blocks(x,y,foot*.4+.5);if(!ok)continue;
      for(const[dx,dy]of[[0,0],[h,0],[-h,0],[0,h],[0,-h],[h*.6,h*.6],[-h*.6,-h*.6],[h*.6,-h*.6],[-h*.6,h*.6]]){const i=Eco.idx({x:x+dx,y:y+dy});if(!Folk.ok(x+dx,y+dy)||Eco.Wet[i]||Eco.Ac[i]>1||W.Vo[i]>.05){ok=false;break}}if(!ok)continue;
      if(t.holy&&Sanctum.inside(t.holy,x,y,foot*.35)||(t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.45)||W.oases&&W.oases.length&&(z=>z&&z.d<z.o.rs+foot*.5)(oasisNear(x,y)))continue;
      if(Settle.list.some(b=>Math.hypot(b.x-x,(b.y-y)*1.15)<((Settle.def(b).foot||1)+foot)*.48+.1)||!Settle.room(x,y,foot*(Skins.desert(t)?1.5:1.3)))continue;bs=r;best=[x,y]}return best},
  /* what the army needs built */
  need(t,ppl,mine){const M=t.mil;if(!M||(t.era||1)<2||!M.units.length)return null;const e=t.era,n=M.units.reduce((a,u)=>a+u.S.length,0),is=k=>mine.some(b=>b.kind===k),have=mine.filter(b=>/^(training_ground|armory_yard|stone_barracks)$/.test(b.kind)).length;
    if(e>=4&&n>=10&&Tech.has(t,'mortar')&&!is('stone_barracks')&&(t.treasury||0)>12)return{kind:'stone_barracks',why:'the standing companies need a drill yard and an armoury of their own'};
    if(e>=3&&n>=7&&!is('armory_yard')&&!is('stone_barracks'))return{kind:'armory_yard',why:'the arms of the levy rust in the rain',replace:(mine.find(b=>b.kind==='training_ground'&&b.done)||{}).id};
    if(n>=4&&!have)return{kind:'training_ground',why:'the militia needs a place to drill'};return null},
  /* ---------- the war's questions (war.js) ---------- */
  /* who marches: soldiers first, some are left to keep the camp; with too few, others are called up as before */
  band(t,n,max){const S=this.soldiers(t).filter(p=>War.able(p,t)&&p.sol.loy>.15);if(S.length<3)return null;S.sort((a,b)=>this.str(b,t)-this.str(a,t));const home=Math.floor(S.length*.18),k=Math.min(max,Math.max(n,S.length-home));const out=S.slice(0,Math.min(k,S.length-home));if(out.length<Math.min(n,3)||out.length<n*.6){const L=Folk.member(t,p=>!p.sol&&War.able(p,t)).sort((a,b)=>(b.sex==='M')-(a.sex==='M')||War.str(b,t)-War.str(a,t));for(const p of L){if(out.length>=n)break;out.push(p)}}return out},
  /* bread for the march, out of the store: what share of what they need can be given */
  provision(t,F){const need=F.length*1.4,x=Math.min(need,Math.max(0,t.store-t.members.size*.25));t.store-=x;Econ.flow(t,'food',-x);return need?x/need:1},
  leader(t,F){const M=t.mil;if(!M)return null;return F.find(p=>p.id===M.lead)||F.filter(p=>p.sol).sort((a,b)=>b.sol.rank-a.sol.rank||this.cmdScore(b)-this.cmdScore(a))[0]||null},
  /* how a blow lands: [added chance, times the harm], from the arms and drill of one and the shield and mail of the other */
  blow(p,q,shot){let h=0,d=1;const a=p.sol,b=q.sol;if(a){h+=a.dr*.16+a.xp*.08+(a.mor-.5)*.08;d*=1+this.kit(p,'att')*.55}if(b){const sh=b.gear.shield;if(sh!=null)h-=(shot?.16:.09)*sh;h-=b.dr*.08;d*=1-Math.min(.5,this.kit(q,'def')*.6)}return[h,d]},
  shoots(p){const s=p.sol;if(!s)return null;return(s.gear.bow!=null||s.gear.crossbow!=null)&&s.gear.arrows!=null},
  nerve(p){const s=p.sol;return s?.36-.12*s.dis-.08*s.mor+(s.loy<.25?.08:0):.33},
  /* after a battle: what it taught, cost and broke (F: those who fought, alive or dead) */
  fought(t,F,win){if(!t.mil)return;const M=t.mil;M.fought=(M.fought||0)+1;M.glory=cl((M.glory||0)+(win?.12:-.12),-.25,.25);if(!win)M.scare=Math.max(M.scare||0,.8);const U=new Set();for(const p of F){const s=p.sol;if(!s)continue;U.add(s.u);if(p.dead)continue;s.fights++;s.xp=Math.min(1,s.xp+(win?.1:.08)*(1-s.xp*.6));s.dr=Math.min(1,s.dr+.02);s.dis=cl(s.dis+(win?.02:-.02));this.wear(p,.05+Math.random()*.1)}
    for(const id of U){const u=this.unit(t,id);if(u){u.fights++;if(win)u.wins++;u.fam=Math.min(1,u.fam+.05)}}t._lack=null},
  died(p){const s=p.sol;if(!s)return;const t=Folk.tribes.get(s.t);if(!t||!t.mil)return;const u=this.unit(t,s.u),home=Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<14;if(u){u.S=u.S.filter(i=>i!==p.id);if(p.war||/killed/.test(p.cause||''))u.fallen++;if(u.cmd===p.id){u.cmd=0;u.fam*=.85;for(const q of this.men(u))q.sol.mor*=.85}}
    for(const k in s.gear)if(k!=='horse'){if(home||Math.random()<.4)(t.mil.stock[k]||(t.mil.stock[k]=[])).push(s.gear[k]*.95);else t.mil.lost++}const a=s.mount&&Eco.byId.get(s.mount);if(a)a.rider=0;t._lack=null},
};
/* ---------- where it meets the rest of the game ---------- */
DV.on('personDied',(p,cause)=>{p.cause=cause;Military.died(p)});
DV.on('worldBuilt',()=>{Military.nid=1;Military.acc=0;Military.sel=0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Military.acc+=sd;if(Military.acc>=DAY/2){Military.acc=0;Turns.go('military',[...Folk.tribes.values()],DAY/4,t=>Military.tick(t))}
  const hr=(W.time/DAY*24+6)%24,d=Military.day();if(hr>=6.5&&hr<9){const k=d*2+(hr>=8?1:0);if(Military.horned!==k){Military.horned=k;for(const t of Folk.tribes.values())if(t.mil&&!t.gone)Military.horn(t)}}});
{const W0=Folk.work;Folk.work=function(p,dt){if((p.sol||p.state==='fletch')&&Military.work(p,dt))return;return W0.apply(this,arguments)};
 const D0=Folk.dress;Folk.dress=function(p,t){if(p.sol){const s=Military.dress(p,t);if(s&&CIV_SPRITES[s]){p.sprRole='mil';p.spr=s;return}}else if(p.sprRole==='mil')p.sprRole='';if(p.sprRole==='mil')p.sprRole='';return D0.apply(this,arguments)};
 const S0=War.str;War.str=function(p,t){return t&&p.sol&&p.sol.t===t.id?Military.str(p,t):S0.apply(this,arguments)};
 const A0=War.able;War.able=function(p,t){return!p.away&&A0.apply(this,arguments)};
 const R0=War.reckon;War.reckon=function(w,att,def,F,al,dl,lead){const D=Folk.member(def,p=>this.able(p,def)),wins=w.score,r=R0.apply(this,arguments),win=(w.score-wins)*(att.id===w.a?1:-1)>0;Military.fought(att,F,win);Military.fought(def,D,!win);return r};
 const F0=War.finish;War.finish=function(B,win,how){const g=ids=>[...ids].map(id=>Folk.byId.get(id)).filter(Boolean),a=Folk.tribes.get(B.att),d=Folk.tribes.get(B.def),FA=g(B.F),FD=g(B.D);const r=F0.apply(this,arguments);if(a&&d&&how!=='turned back'){Military.fought(a,FA,win);Military.fought(d,FD,!win)}for(const p of FA.concat(FD))if(p.sol)Military.unmount(p);return r};
 const H0=Herd.steer;Herd.steer=function(a){if(a.rider){const p=Folk.byId.get(a.rider);if(p&&p.sol&&p.sol.mt&&p.sol.mount===a.id){a.x=p.x;a.y=p.y;a.thirst=Math.min(a.thirst,.4);Eco.set(a,'idle');a.think=.5;return true}a.rider=0}return H0.apply(this,arguments)};
 const Z0=Layout.zone;Layout.zone=function(kind){const d=SHELTER[kind];return d&&d.cat==='military'?'muster':Z0.apply(this,arguments)};
 const C0=Layout.candidates;Layout.candidates=function(t,kind){if(this.zone(kind)!=='muster')return C0.apply(this,arguments);const L=this.orient(t),out=[];for(const r of[4.6,5.3,6,6.9,8,9.2,10.4,11.8])for(const o of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2,-2,2.5,-2.5,3.1])out.push(this.P(t.camp,L.open+o,r));return out}}
POLITY_OFFICES.marshal.pick=(p,t)=>p.trait.brave*.45+p.trait.lead*.3+p.skill.hunt*.2+(p.sol?.25+p.sol.xp*.7+p.sol.dr*.3+Math.min(.3,(p.sol.fights||0)*.06):0)+(p.age<55?.2:0);
POLITY_OFFICES.marshal.fn='commands the army under the ruler: a gifted marshal lifts its order and its spirit';

;
