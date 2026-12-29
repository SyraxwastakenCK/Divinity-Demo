/* ---- src/sim/command.js ---- */
'use strict';
/* ===== Phase 6.2: who decides, what they mean to do, and the armies that walk to do it =====
   Built on what was there: War (why peoples fight, a fight blow by blow, peace), WarCamp (the camp before a town), Military
   (soldiers, units, commanders), Strategic (passes, fords, heights). Nothing of it is done twice here.
     The council   each side of a war has a plan (w.plan.a, w.plan.b). The marshal, under the ruler, weighs what he believes of
                   the enemy (an estimate, better with scouts, fresh eyes and a gifted marshal), the walls, the passes held against
                   him, bread, season, weariness and friends, and picks a way: storm the town, take the pass first, burn the
                   fields, wait until ready, or hold. The plan is a list of steps, each with an aim (ARMY_AIMS).
     The army      an army is a record in War.battles (cmd:1): units of real people under one leader, with bread, a place on the
                   map, a road and an aim. In sight of the god every one of them walks; far away the army moves as one body along
                   the same road at the pace of its slowest unit, halts by night, eats and tires.
                   phase  road → camp | work | wait → home;  'march','siege','fight' are the old ones (war.js, warcamp.js)
     The leader    four times a day he looks at it again: is there bread for the way, have too many fallen, is home in danger, is the
                   town stronger than was thought? He may press on, turn on the fields instead, turn back, or refuse.
     Together      vassals and allies are called and send men of their own, who wait at the meeting place and march with the host;
                   friends come to a besieged town and fall on the besiegers' back; a people that sees an army coming may go out and
                   meet it on the road; an army abroad turns back when its own town is attacked.
     Orders        each unit has an order (u.obj): march, hold a pass, guard the seat, stand to arms, stay in reserve.
   Adding an aim: ARMY_AIMS (content/military_units.js), a way to choose it in Command.weigh, its end in Command.arrive. */
const Command={
  nid:1,acc:0,sel:0,count:0,stats:{plans:0,armies:0,road:0,fields:0,relief:0,harried:0,places:0,turned:0,contingents:0,refused:0},
  reset(){this.nid=1;this.acc=0;this.sel=0;this.count=0;this.stats={plans:0,armies:0,road:0,fields:0,relief:0,harried:0,places:0,turned:0,contingents:0,refused:0}},
  /* ---------- reading armies ---------- */
  all(){return War.battles.filter(B=>B.cmd)},
  get(id){return War.battles.find(B=>B.cmd&&B.id===id)||null},
  of(t){return War.battles.filter(B=>B.cmd&&(B.att===t.id||(B.with||[]).some(q=>q.t===t.id)))},
  men(B){const o=[];for(const id of B.F){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'&&p.war.stage!=='flee')o.push(p)}return o},
  lead(B,F){let L=Folk.byId.get(B.lead);if(L&&!L.dead&&L.war&&L.war.B===B&&L.war.stage!=='flee')return L;F=F||this.men(B);if(!F.length)return null;const own=F.filter(p=>p.tribe===B.att),t=Folk.tribes.get(B.att),N=(own.length?own:F).slice().sort((a,b)=>(b.sol?b.sol.rank:0)-(a.sol?a.sol.rank:0)||Military.cmdScore(b)-Military.cmdScore(a))[0];
    if(B.lead!==N.id){const was=L&&L.name;B.lead=N.id;if(was)this.log(B,N.name+' took the lead after '+was);Folk.note(N,'Took the lead of the army in the field')}return N},
  /* how much more a well led band is worth (.88 to 1.14) */
  led(p){if(!p)return .9;const K=Military.cmd(p);return .88+.18*K.tactics+.08*K.leadership},
  worth(F){let s=0;for(const p of F)s+=War.str(p,Folk.tribes.get(p.tribe));return s},
  /* those of a people who are at home and can fight */
  home(t){let s=0;for(const id of t.members){const p=Folk.byId.get(id);if(p&&!p.dead&&!p.war&&War.able(p,t))s+=War.str(p,t)}return s},
  odds(a,b){const k=typeof Battle!=='undefined'?2.6:2;a=Math.pow(Math.max(0,a),k);b=Math.pow(Math.max(0,b),k);return a/Math.max(1e-6,a+b)}/* measured over thousands of battles (battle.js); 2 was the old throw of the dice */,
  walls(o){return Math.max(Settle.of(o).some(b=>b.done&&/keep|castle|citadel|palisade|stone_wall|fortified|watchtower/.test(b.kind))?1.25:1,typeof Fort!=='undefined'?Fort.bonus(o):1)},
  chief(t){const M=t.mil,p=Folk.byId.get(M&&M.lead)||Folk.byId.get(t.council&&t.council.marshal)||Folk.byId.get(t.chief);return p&&!p.dead?p:null},
  side(w,t){return w.a===t.id?'a':'b'},
  near(B){const b=Eco.box;return!!b&&B.x>b[0]-12&&B.x<b[2]+12&&B.y>b[1]-12&&B.y<b[3]+12},
  log(B,s){(B.log||(B.log=[])).push([W.time,s]);if(B.log.length>10)B.log.shift();B.why=s},
  /* ---------- what they believe of the enemy ---------- */
  sight(t,o,how){const M=Military.of(t),I=M.eye||(M.eye={}),L=this.chief(t),K=L?Military.cmd(L).tactics:.3,sc=Military.units(t).some(u=>(u.type==='scout'||UNITS[u.type].cls==='cavalry')&&u.S.length)?1:0,q=cl((how==='seen'?.3:.75)-K*.25-sc*.12,.05,.7);
    return I[o.id]={str:+(this.home(o)*(1+(Math.random()*2-1)*q)).toFixed(2),at:W.time,q:+q.toFixed(2),how}},
  est(t,o){const M=Military.of(t),e=M.eye&&M.eye[o.id];return(e&&W.time-e.at<DAY*2.5?e:this.sight(t,o,Strategic.sees(t,o.camp.x,o.camp.y)?'seen':'hearsay')).str},
  /* ---------- the council of war ---------- */
  /* how many would go, and what they are worth, for an aim (without calling anyone) */
  force(t,k){const A=Folk.member(t,p=>!p.war&&War.able(p,t)),n=this.need(t,k,A.length),F=this.pick(t,k,n,A);return{n:F.length,str:this.worth(F)}},
  /* days of bread each of n men could be given (as Military.provision will), and what a way asks of a careful leader */
  /* for a long road more is loaded, as far as the stores allow (days) */
  more(t,n,d){return Math.max(0,Math.min(cl(d/24-1.3,0,2.8),(t.store-t.members.size*1.1-n*1.6)/(n*1.45)))},
  bread(t,n,d){const c=t.members.size,x=Math.min(n*1.4,Math.max(0,t.store-c*.25)),y=Math.min(n*.9,Math.max(0,t.store-x-c*.4));return .55+1.35*cl(x/Math.max(.1,n*1.4)*.7+y/Math.max(.1,n*.9)*.3)+this.more(t,n,d||0)},
  asks(d,K){return d/27*(.35+K.discipline*.6)},
  need(t,k,a){const L=t.laws||[],P=ARMY_AIMS[k].part*(L.includes('levy')?1.2:1);return Math.max(3,Math.min(40,Math.round(a*P)+1))},
  /* units first, those that suit the aim best; garrisons and the household guard stay. With too few, others are called up */
  pick(t,k,n,A){const aim=ARMY_AIMS[k],ok=new Set(A),S=Military.soldiers(t).filter(p=>ok.has(p)&&p.sol.loy>.15),out=[],keep=k==='meet'||k==='relief'?.1:.18,max=S.length?Math.ceil(S.length*(1-keep)):0;
    const U=Military.units(t).filter(u=>u.S.length&&u.corps!=='garrison'&&(u.corps!=='guard'||aim.guard)).map(u=>[u,(aim.w[UNITS[u.type].cls]||1)*(.6+.6*(u.ready||.5))*(u.type==='scout'&&k==='harry'?1.3:1)]).sort((a,b)=>b[1]-a[1]);
    for(const[u]of U){if(out.length>=n||out.length>=max)break;const L=Military.men(u).filter(p=>ok.has(p)&&p.sol.loy>.15).sort((a,b)=>Military.str(b,t)-Military.str(a,t));for(const p of L){if(out.length>=Math.max(n,3)||out.length>=max)break;out.push(p)}}
    if(aim.levy&&out.length<n){const L=A.filter(p=>!p.sol).sort((a,b)=>(b.sex==='M')-(a.sex==='M')||War.str(b,t)-War.str(a,t)),m=Math.max(k==='join'||k==='relief'?0:3,Math.ceil(A.length*aim.levy));for(const p of L){if(out.length>=n||out.length>=m)break;out.push(p)}}return out},
  /* friends who could send men: vassals owe it, allies promised it */
  friends(w,t,o){const s=this.side(w,t),ids=new Set((s==='a'?w.allyA:w.allyB)||[]);for(const v of Polity.vassals(t))ids.add(v.id);if(t.overlord)ids.add(t.overlord);const L=[];for(const id of ids){const v=Folk.tribes.get(id);if(v&&v!==o&&v!==t&&!War.at(v,t)&&v.overlord!==o.id&&o.overlord!==v.id)L.push(v)}return L},
  /* how long the road between two peoples really is, round lakes and mountains (looked up once, and again when one of them has moved or a year has gone) */
  miles(a,b){if(a.id>b.id){const c=a;a=b;b=c}const M=Military.of(a),L=M.way||(M.way={}),r=L[b.id],k=(a.camp.x|0)+','+(a.camp.y|0)+','+(b.camp.x|0)+','+(b.camp.y|0);if(r&&r.k===k&&W.time-r.at<YEAR)return r.n;const n=WarCamp.way(a.camp.x,a.camp.y,b.camp.x,b.camp.y).length||War.dist(a,b)*1.3;L[b.id]={n,k,at:W.time};return n},
  canCome(v,t){return v.members.size>=8&&!v.moving&&War.dist(v,t)<58&&Way.joined(v.camp.x,v.camp.y,t.camp.x,t.camp.y)&&this.miles(v,t)<80},
  /* the held place that bars the road to the enemy */
  gate(t,o){return Strategic.between(t,o).filter(s=>s.by===o.id&&STRAT_KINDS[s.k].land&&Math.hypot(s.x-o.camp.x,s.y-o.camp.y)>7).sort((a,b)=>STRAT_KINDS[b.k].shield-STRAT_KINDS[a.k].shield)[0]||null},
  watch(o,s){return this.worth(Military.atPost(o,s).filter(p=>p.sol.out.at))},
  /* what is worth burning: a field, a pen, or the paths where they gather, away from the houses and on our side if it can be */
  prey(t,o){const C=o.camp,f=x=>{const d=Math.hypot(x.x-C.x,x.y-C.y);return(x.kind==='field'?(x.stage==='ripe'?5:x.stage==='growing'?3:.5):x.beast?2.5:1)+Math.min(9,d)*.35-Math.hypot(x.x-t.camp.x,x.y-t.camp.y)*.03-(d<4.5?4:0)};
    const L=Settle.of(o).filter(b=>b.kind==='field'&&b.done&&!b.gone).map(b=>({kind:'field',id:b.id,stage:b.stage,x:b.x,y:b.y}));for(const a of Herd.of(o))if(a.sp.mass>.5&&!a.rider)L.push({beast:1,kind:'herd',x:a.x,y:a.y});
    const d=War.dist(t,o)||1;for(const r of[9,7.5,11])for(const q of[0,.5,-.5]){const a=Math.atan2(t.camp.y-C.y,t.camp.x-C.x)+q,x=C.x+Math.cos(a)*Math.min(r,d*.5),y=C.y+Math.sin(a)*Math.min(r,d*.5);if(Folk.ok(x,y))L.push({kind:'wild',x,y})}
    return L.filter(x=>Way.joined(t.camp.x,t.camp.y,x.x,x.y)).sort((a,b)=>f(b)-f(a))[0]||null},
  /* the ways open to them and what each is thought to be worth: [{k,u,odds,steps,why}] */
  weigh(w,t,o){const s=this.side(w,t),att=s==='a',L=this.chief(t),K=L?Military.cmd(L):{tactics:.3,courage:.5,loyalty:.6,leadership:.4,discipline:.4},R=War.rulerT(t),days=Econ.days(t),win=seasonAt()===3,wall=typeof Siege!=='undefined'?Siege.reach(t,o,this.walls(o)):this.walls(o),his=this.est(t,o);
    const need=cl((att?.39:.54)-K.courage*.24-(R.includes('bold')?.06:0)-(R.includes('ambitious')?.03:0)+(R.includes('wise')?.04:0)+(t.weary||0)*.16,.18,.68);
    const Fr=this.friends(w,t,o).filter(v=>this.canCome(v,t)&&!this.busy(v)),fr=Fr.reduce((a,v)=>a+War.power(v)*.16,0),led=this.led(L);
    const f=this.force(t,'town'),mine=(f.str+fr)*led,out=War.battles.some(B=>B.cmd&&B.att===o.id&&B.phase!=='home'),gate=this.gate(t,o),sh=gate?Strategic.shield(t,o):1,place=att&&w.goal==='place'?Strategic.get(w.place):null;
    const oT=this.odds(mine,his*1.25*wall*sh),oF=this.odds(mine,his*1.25*wall),P=place&&place.by!==t.id?place:gate,oP=P?this.odds(this.force(t,'place').str*led,this.watch(o,P)*1.2+his*.22+.3):0,Hf=this.force(t,'harry'),prey=this.prey(t,o),fast=Military.units(t).some(u=>u.S.length>1&&UNITS[u.type].cls==='cavalry')?1:0,oH=prey?this.odds(Hf.str*(1+fast*.3)*led,his*.34):0;
    const big=/^(conquest|freedom|throne|revenge|holy)$/.test(w.goal)?.12:w.goal==='raid'?-.04:0,name=o.camp.name,O=[],T={k:'town',t:o.id,name},add=(k,u,odds,steps,why)=>O.push({k,u:u+(Math.random()-.5)*.12*(1-K.tactics),odds:+odds.toFixed(2),steps,why});
    const cold=att&&win&&days<4?.5:0,ready=t.mil&&t.mil.units.length?t.mil.ready||0:.5,late=(W.time-w.since)/YEAR;
    const far=this.miles(t,o),bend=far/Math.max(1,War.dist(t,o)),eat=(n,d)=>K.courage>=.78||this.bread(t,n,d)>this.asks(d,K)*1.15+.12;let bare=0;
    if(f.n>=3){
      if(!eat(f.n,far-11)||days<.9)bare=1;if(oT>=need&&!bare)add('storm',oT+big+(K.courage-.5)*.24+(out?.1:0)-cold-(att?0:.12),oT,[T],out?'their warriors are away and the town lies open':fr>mine*.25?'with their friends beside them they are strong enough':oT<.45?'their leader trusts in courage more than in numbers':'they believe they are strong enough');
      if(place&&place.by!==t.id&&oP>=need-.12&&eat(f.n*.5,Math.hypot(place.x-t.camp.x,place.y-t.camp.y)*bend))add('ground',1.05*oP+.15-cold,oP,[{k:'place',s:place.id,x:place.x,y:place.y,name:Strategic.title(place)}],'it is the place itself they want');
      if(gate&&gate!==place&&oP>=need-.12&&oF>=need&&sh>1.06&&!bare)add('gate',oP*.45+oF*.6+big*.5-cold+(oT<need?.15:0),Math.min(oP,oF),[{k:'place',s:gate.id,x:gate.x,y:gate.y,name:Strategic.title(gate)},T],'the road to '+name+' goes through it');
      if(prey&&oH>=need-.1&&Hf.n>=3&&(days<1.5||eat(Hf.n,Math.hypot(prey.x-t.camp.x,prey.y-t.camp.y)*bend))&&!(t.harryT&&t.harryT>W.time))add('harry',oH*.5+(K.tactics-.4)*.12+(days<2.5?.25:0)+fast*.12+(w.goal==='raid'?.14:0)+(wall>1.2?.1:0)-(w['hr'+s]||0)*.07-cold*.5-(att?0:.08),oH,[{k:'harry',t:o.id,x:prey.x,y:prey.y,name:prey.kind==='field'?'the fields of '+name:prey.kind==='herd'?'the herds of '+name:'the land about '+name}],days<2.5?'they are hungry, and there is bread in the enemy\'s fields':wall>1.2?'the walls are too strong, the fields are not':'the enemy can be hurt without storming the town')}
    if(att&&far>150&&!O.length)add('hold',.9,1,[{k:'hold'}],'the road to '+name+' is too long for an army');
    if(att&&late<.45&&(cold||ready<.42||days<1.6||bare))add('ready',.46+(cold?days<2.5?.36:.14:0)+(ready<.3?.08:0),0,[{k:'ready'}],cold?'nobody marches in the snow with empty bags':days<1.6||bare?'there is no bread to give an army':'the soldiers are not ready');
    add('hold',(att?.24:.46)+(his>mine*1.5?.1:0),1,[{k:'hold'}],att?'the enemy is too strong to be attacked':'they will meet the enemy at home');
    return O.sort((a,b)=>b.u-a.u)},
  /* before a war of choice the ruler asks the council: is there any way to win it? (freedom, faith and stolen people are not weighed) */
  consent(a,b,goal){if(/^(freedom|holy|captives|throne)$/.test(goal)||!Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y))return true;const k=this.weigh({a:a.id,b:b.id,goal,since:W.time,allyA:[],allyB:[],score:0,place:0},a,b)[0].k;if(k!=='hold')return true;this.stats.spared=(this.stats.spared||0)+1;return false},
  busy(t){return War.battles.some(B=>B.cmd&&B.phase!=='home'&&(B.att===t.id||(B.with||[]).some(q=>q.t===t.id)))},
  plan(w,t,o){const s=this.side(w,t),O=this.weigh(w,t,o),b=O[0],L=this.chief(t),R=Folk.byId.get(t.chief),was=w.plan&&w.plan[s];if(!w.plan)w.plan={};
    const P=w.plan[s]={k:b.k,steps:b.steps,i:0,why:b.why,odds:b.odds,at:W.time,by:L?L.id:0,his:+this.est(t,o).toFixed(1),n:(was?was.n:0)+1,other:O.slice(1,3).map(x=>[x.k,+x.u.toFixed(2)]),until:b.k==='ready'?W.time+DAY*1.6:b.k==='hold'?W.time+DAY*1.2:0};this.stats.plans++;
    if(!was||was.k!==b.k){const nm=L?L.name:'the elders';Military.of(t).log.push([W.time,'Council of war against the '+o.name+': '+this.says(P)+'.']);if(Military.of(t).log.length>14)Military.of(t).log.shift();if(L)Folk.note(L,'Gave counsel in the war against the '+o.name+': '+this.says(P))}
    return P},
  /* a plan in words */
  says(P){const S=P.steps.map(x=>x.name),W0={storm:'march on '+S[0],ground:'take '+S[0],gate:'take '+S[0]+' first, then march on '+S[1],harry:'burn and plunder '+S[0],ready:'wait and make ready',hold:'stay at home and hold what they have'}[P.k];return W0+', because '+P.why},
  /* each side in turn: is there a plan, and is it time for its next step? (when War.tick would once have sent a band) */
  order(w){for(const[x,y]of[[w.a,w.b],[w.b,w.a]]){const t=Folk.tribes.get(x),o=Folk.tribes.get(y);if(t&&o&&!t.moving&&t.members.size>=5)this.next(w,t,o)}},
  next(w,t,o){const s=this.side(w,t);let P=w.plan&&w.plan[s];if(this.busy(t))return;
    if(!P||P.dirty||P.i>=P.steps.length||P.until&&W.time>P.until||W.time-P.at>DAY*2.2&&!(P.call&&P.call.n&&W.time<P.call.until+DAY))P=this.plan(w,t,o);
    const st=P.steps[P.i];if(!st||st.k==='hold'||st.k==='ready')return;if(st.k==='town'&&w.battle)return;if(P.no>W.time)return;
    /* friends are called, and waited for at the meeting place */
    if(st.k==='town'&&!P.call){P.call={until:W.time+DAY*.8,n:0};for(const v of this.friends(w,t,o))if(this.ask(w,v,t,o,'join')){P.call.n++;P.call.until=Math.max(P.call.until,W.time+DAY*Math.min(3.8,.7+this.miles(v,t)/22))}if(P.call.n)return}
    if(P.call&&P.call.n&&W.time<P.call.until&&War.battles.some(B=>B.cmd&&B.obj.k==='join'&&B.obj.t===t.id&&B.phase==='road'))return;
    if(Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y))this.form(w,t,o,st,P)},
  /* ---------- raising an army ---------- */
  form(w,t,o,st,P){const A=Folk.member(t,p=>!p.war&&War.able(p,t)&&Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<30),F=this.pick(t,st.k,this.need(t,st.k,A.length),A);if(F.length<(st.k==='join'?2:3)){if(P)P.no=W.time+DAY;return null}
    const g=st.k==='join'||st.k==='relief'?Folk.tribes.get(st.t):st.k==='meet'?null:o,mi=g?this.miles(t,g)*(st.x!=null&&g===o?cl(Math.hypot(st.x-t.camp.x,st.y-t.camp.y)/Math.max(1,War.dist(t,o)),.2,1.2):1):0,ex=this.more(t,F.length,mi);if(ex>0){t.store-=ex*F.length*1.45;Econ.flow(t,'food',-ex*F.length*1.45)}
    const sup=Military.provision(t,F),own=Military.leader(t,F)||F.slice().sort((a,b)=>Military.cmdScore(b)-Military.cmdScore(a))[0],s=this.side(w,t);
    const B={cmd:1,id:this.nid++,obj:Object.assign({},st),w,att:t.id,def:o.id,side:s,F:F.map(p=>p.id),D:new Set(),H:new Set(),start:W.time,born:W.time,sup,food:.55+1.35*sup+ex,phase:'road',lead:own.id,inCamp:0,bonusA:0,bonusD:0,dead:{att:0,def:0},rally:0,x:t.camp.x,y:t.camp.y,n0:F.length,with:[],log:[],loot:null,units:[],thinkT:W.time+DAY*.2,des:st.k==='harry'&&Econ.days(t)<1.5?1:0};   /* des: hunger itself sent them */
    /* friends who wait at the meeting place fall in */
    if(st.k==='town'||st.k==='relief')for(const q of War.battles.slice())if(q.cmd&&q.obj.k==='join'&&q.obj.t===t.id&&q.phase==='wait')this.merge(q,B,F);
    for(const p of F){p.war={B,side:'att'};Folk.done(p);p.think=0;p.state='idle'}B.str0=this.worth(F);
    for(const u of Military.units(t)){const n=u.S.filter(id=>B.F.includes(id)).length;if(n&&n>=u.S.length*.5){u.obj={k:'march',b:B.id};B.units.push(u.id)}}
    War.battles.push(B);this.stats.armies++;this.log(B,'set out to '+this.aim(B));if(st.k==='town'){w.battle=B;w.battles++;if(P&&P.call)P.call.until=0}
    const n=B.F.length,wh=B.with.length?', with '+B.with.map(q=>q.n+' of the '+Folk.tribes.get(q.t).name).join(' and ')+' among them,':'';
    if(st.k==='town'){War.ev(t,own.name+' led '+n+' warriors of the '+t.name+wh+' against '+o.camp.name+'.');if(this.spotted(B,o))this.warn(B,o)}
    else if(st.k==='place')War.ev(t,own.name+' led '+n+' warriors of the '+t.name+' out to take '+st.name+' from the '+o.name+'.');
    else if(st.k==='harry')War.ev(t,own.name+' rode out with '.replace('rode',F.some(p=>p.sol&&p.sol.gear.horse)?'rode':'went')+n+' of the '+t.name+' to plunder '+st.name+'.');
    for(const p of F)if(p.sol&&p.sol.gear.horse)Military.mount(p);
    return B},
  merge(q,B,F){const M=this.men(q);for(const p of M){p.war={B,side:'att'};B.F.push(p.id);F.push(p)}B.with.push({t:q.att,n:M.length});B.food=(B.food*(B.F.length-M.length)+(q.food||0)*M.length)/Math.max(1,B.F.length);B.n0=B.F.length;const v=Folk.tribes.get(q.att);if(v)for(const u of Military.units(v))if(u.obj&&u.obj.b===q.id)u.obj.b=B.id;War.battles=War.battles.filter(x=>x!==q)},
  /* a call for help: do they come? */
  ask(w,v,t,o,k){const A=w.asked||(w.asked={});if(A[v.id]>W.time||!this.canCome(v,t)||this.busy(v)||War.of(v).some(x=>x!==w&&x.battle)||Econ.days(v)<1.4)return null;A[v.id]=W.time+DAY*2.4;
    const vas=v.overlord===t.id,lord=t.overlord===v.id,rel=typeof Statecraft!=='undefined'?Statecraft.rel(v,t):0,go=cl((vas?.62:lord?.6:.5)+rel/130-(v.weary||0)*.5+(vas&&War.power(t)>War.power(v)*1.5?.12:0),.05,.95);
    const ch=Folk.byId.get(v.chief),nm=ch?ch.name+' of the '+v.name:'The '+v.name;
    if(Math.random()>go){this.stats.refused++;if(vas){Migrate.rel(t,v,-8);Folk.event2(t,v,nm+' did not answer the call of their lord, the '+t.name+', to the war against the '+o.name+'.','war')}else War.ev(t,'The '+v.name+' sent good wishes to the '+t.name+', but no warriors.');return null}
    const B=this.form(w,v,o,k==='join'?{k:'join',t:t.id,x:t.camp.x,y:t.camp.y,name:t.camp.name}:{k:'relief',t:t.id,x:t.camp.x,y:t.camp.y,name:t.camp.name});if(!B)return null;B.side=this.side(w,t);this.stats.contingents++;const L=Folk.byId.get(B.lead);
    Folk.event2(t,v,(L?L.name+' led ':'')+B.F.length+' warriors of the '+v.name+(k==='join'?' to '+t.camp.name+' to march with the '+t.name+(vas?', as they owe their lord.':', as friends do.'):' to the help of '+t.camp.name+'.'),'war');return B},
  /* ---------- in the field ---------- */
  target(B){const o=B.obj;if(o.k==='home'){const t=Folk.tribes.get(B.att);return t?[t.camp.x,t.camp.y,3]:null}if(o.k==='meet'){const X=this.get(o.b);return X&&X.phase!=='fight'?[X.x,X.y,this.near(X)&&typeof Battle!=='undefined'?7.5:2.2]:X&&X.phase==='fight'?[X.x,X.y,2.2]:null}
    if(o.k==='town'||o.k==='join'||o.k==='relief'){const t=Folk.tribes.get(o.k==='town'?B.def:o.t);return t?[t.camp.x,t.camp.y,o.k==='town'?11:o.k==='join'?3.5:9]:null}return[o.x,o.y,2.2]},
  aim(B){const o=B.obj;return{town:'attack '+o.name,place:'take '+o.name,harry:'plunder '+o.name,join:'join the '+((Folk.tribes.get(o.t)||{}).name||'host')+' at '+o.name,relief:'help '+o.name,meet:'meet the enemy on the road',home:'go home'}[o.k]||o.k},
  doing(B){const f=B.phase;return f==='road'?'on the march':f==='home'?'on the way home':f==='camp'?'in camp before '+((Folk.tribes.get(B.def)||{camp:{}}).camp.name||'the town'):f==='work'?(B.obj.k==='harry'?'plundering':'taking hold'):f==='wait'?'waiting at the meeting place':f==='siege'?'at the gate':f==='fight'?'in battle':B.wc&&B.wc.st!=='out'?(B.wc.st==='to'?'on the march':'in camp'):'on the march'},
  pace(F){let v=9;for(const p of F){const s=(p.sol?Military.pace(p):1)*(p.ride?1.3:1)*(p.hp<.4?.7:1);if(s<v)v=s}return v===9?1:v},
  /* one army, dt seconds later (War.fight asks for armies on the road, at work, waiting, going home) */
  run(B,dt){const t=Folk.tribes.get(B.att),w=B.w;for(const id of B.F){const p=Folk.byId.get(id);if(p&&!p.dead&&p.war&&p.war.B===B&&p.war.side==='att'&&p.war.stage==='flee')this.flee(p)}
    let F=this.men(B);if(!t||!F.length){this.end(B,t?'broken':'');return}const L=this.lead(B,F);
    if(W.time-B.born>DAY*(9+(B.len||0)/15+(B.sg&&!B.sg.end||B.obj.k==='hold'||B.sgd?9:0))){this.release(B);return}
    if(w&&w.over&&B.phase!=='home'&&B.phase!=='fight')this.back(B,'peace was made',1);
    this.think(B,F,L,t);if(!War.battles.includes(B))return;
    if(B.phase==='road'||B.phase==='home')this.road(B,dt,F,L,t);else if(B.phase==='camp')this.camp(B,dt,F,L,t);else if(B.phase==='work')this.work(B,dt,F,L,t);else if(B.phase==='wait')this.wait(B,dt,F,L,t)},
  flee(p){const t=Folk.tribes.get(p.tribe);if(!t){p.war=null;return}if(Math.hypot(p.x-t.camp.x,p.y-t.camp.y)<3||p.hunger>.85||p.thirst>.85){p.war=null;p.run=0;Folk.done(p)}else if(p.state!=='flee'){Folk.set(p,'flee',t.camp.x,t.camp.y);p.run=1}},
  /* the bread was drawn from the wagon already (Campaign.road); here it reaches the mouths */
  feed(B,F,wet){const dry=!wet&&WarCamp.desert(B.x,B.y),f=seasonAt()===3?0:Farm.fert(B.x,B.y)||0;if(f>.1&&!WarCamp.night())B.food+=(B.dt||1)/DAY*f*Math.min(1,7/(F.length+3))*.9;for(const p of F){if(B.food>0)p.hunger=Math.min(p.hunger,.4);else if(f>.1)p.hunger=Math.min(p.hunger,.78);p.thirst=Math.min(p.thirst,dry?.72:.4);p.warmth=Math.max(p.warmth,B.food>0?.5:.38)}},
  /* the whole army set down on its road, two and two, for as long as no one is looking (or as the first step in sight) */
  file(B,F,st){const P=B.rt&&B.rt.pts||[],i=B.ri||0;F.forEach((p,k)=>{const j=Math.max(0,Math.floor(i-(k>>1)*.45)),q=P.length?P[Math.min(P.length-1,j)]:[B.x,B.y],s=(k%2?.32:-.32),x=q[0]+s,y=q[1]-s*.6,ok=Folk.ok(x,y);p.x=ok?x:q[0];p.y=ok?y:q[1];p.tx=p.x;p.ty=p.y;p.path=null;p.xw=null;if(p.state!==st){Folk.set(p,st,p.x,p.y);p.run=0}p.moving=0})},
  road(B,dt,F,L,t){if(B.wc){if(B.wc.st==='struck')B.wc=0;else{WarCamp.run(B,dt);B.x=L.x;B.y=L.y;return}}
    const T=this.target(B);if(!T){this.back(B,'the enemy was gone');return}const near=this.near(B),night=WarCamp.night();
    if(near){B.x=L.x;B.y=L.y}
    if(!B.rt||Math.hypot(B.rt.x-T[0],B.rt.y-T[1])>3){B.rt={x:T[0],y:T[1],at:W.time,pts:WarCamp.way(B.x,B.y,T[0],T[1])};B.ri=0;B.len=B.rt.pts.length}
    if(!B.rested||W.time-B.rested>1)B.rested=W.time;Campaign.road(B,dt);const en=WarCamp.mean(F,'energy'),left=Math.hypot(T[0]-B.x,T[1]-B.y);
    if(left<=T[2]){this.arrive(B,F,L,t);return}
    /* the attack on a town in the god's sight is the old one: every man walks, the camp is pitched, the gate is battered */
    if(B.obj.k==='town'&&(War.near(t)||War.near(Folk.tribes.get(B.def)))){B.phase='march';B.start=W.time;B.wc=undefined;for(const p of F){Folk.done(p);p.state='idle'}return}
    this.stats.road+=dt;
    if(near){const spent=en<.2&&left>4&&W.time-(B.halted||-1e9)>DAY*.5;   /* worn out, they lie down by day too */
      if((spent||night&&en<.75&&left>8&&B.nights!==Math.floor((W.time+DAY*.25)/DAY))&&!this.shadow(B)){B.halted=W.time;B.nights=Math.floor((W.time+DAY*.25)/DAY);const S=this.level(L.x,L.y);if(S){const d=Folk.tribes.get(B.def)||t;B.wc=WarCamp.make(B,'bivouac',S,t,d,F.length);B.wc.next=0;return}}
      for(const p of F){if(B.food>0&&p.kitF<.3)p.kitF=.6;WarCamp.marchTo(p,B,T[0],T[1])}B.ri=this.along(B);return}
    B.far=(B.far||0)+dt;if(B.far<1)return;dt=B.dt=B.far;B.far=0;const i=Math.min(B.rt.pts.length-1,B.ri|0),q=B.rt.pts[i]||[B.x,B.y],cell=(q[1]|0)*W.N+(q[0]|0);this.feed(B,F,Eco.atWater(cell));
    B.worn=en<(B.worn?.42:.12)?1:0;/* worn out, as after a battle, they rest until they can walk again */if(night&&left>5||B.worn){this.file(B,F,'sleep');if(!B.halt){B.halt=1;WarCamp.stats.nights++}return}B.halt=0;
    const c=Way.cost(cell)||1,v=1.06*this.pace(F)*(seasonAt()===3?.85:1)*(en<.3?.8:1)/Math.sqrt(Math.max(.6,c));B.ri=(B.ri||0)+v*dt;const j=Math.min(B.rt.pts.length-1,B.ri|0),z=B.rt.pts[j];if(z){B.x=z[0];B.y=z[1]}this.file(B,F,'march')},
  /* those who go home do not lie down in the shadow of the enemy's army */
  shadow(B){return B.phase==='home'&&War.battles.some(q=>q!==B&&q.cmd&&q.w===B.w&&q.att!==B.att&&Math.hypot(q.x-B.x,q.y-B.y)<13)},
  along(B){const P=B.rt.pts;let b=0,bd=1e9;for(let k=0;k<P.length;k+=2){const d=(P[k][0]-B.x)**2+(P[k][1]-B.y)**2;if(d<bd){bd=d;b=k}}return b},
  level(x,y){let S=null,bs=-1;for(let k=0;k<24;k++){const a=k*2.4,q=Math.sqrt(k)*.9,X=x+Math.cos(a)*q,Y=y+Math.sin(a)*q;if(!Folk.ok(X,Y))continue;const v=WarCamp.room(X,Y,2.2)-q*.02;if(v>bs){bs=v;S={x:X,y:Y,r:2.2}}}return S},
  /* ---------- the leader looks at it again ---------- */
  think(B,F,L,t){if(W.time<(B.thinkT||0)||!L)return;B.thinkT=W.time+DAY/4;const K=Military.cmd(L),o=Folk.tribes.get(B.def),k=B.obj.k,T=this.target(B),left=T?Math.hypot(T[0]-B.x,T[1]-B.y):0,way=Math.max(left,B.rt&&B.rt.pts?B.rt.pts.length-(B.ri||0)-(T?T[2]:0):0);if(k==='home')return;
    if(!L.sol)K.loyalty=.6;
    /* their own town is attacked: home, by the shortest way, and into the back of the besiegers */
    const X=War.battles.find(q=>q!==B&&q.def===t.id&&q.att!==t.id&&(q.cmd?q.obj.k==='town'&&q.phase!=='home':1));
    if(X&&!(k==='relief'&&B.obj.t===t.id)&&!B.deaf){const his=this.worth(X.F.map(i=>Folk.byId.get(i)).filter(p=>p&&!p.dead&&p.war&&p.war.B===X)),me=this.home(t)*1.25*this.walls(t);if(his>me*.75&&K.loyalty>.3&&Math.hypot(B.x-t.camp.x,B.y-t.camp.y)>6){if(B.w.battle===B)B.w.battle=null;this.drop(B);B.obj={k:'relief',t:t.id,x:t.camp.x,y:t.camp.y,name:t.camp.name};B.phase='road';B.rt=null;this.stats.turned++;this.log(B,'turned back to save '+t.camp.name);War.ev(t,'Word came to '+L.name+' that '+t.camp.name+' was attacked: the army of the '+t.name+' turned back.');this.dirty(B,t);return}B.deaf=1}
    if(K.loyalty<.18&&Math.random()<.3){this.back(B,L.name+' would not fight for such a ruler');return}
    if(F.length<B.n0*.5&&K.courage<.8&&B.phase!=='wait'){this.back(B,'half of them were gone');return}
    if((k==='town'||k==='place'||k==='harry'||k==='meet')&&B.phase!=='work'){const want=this.asks(way,K);if(B.food<want&&K.courage<.78&&!B.des){this.back(B,'there was not bread enough for the way');return}}
    /* near the town, with their own eyes on it */
    if(k==='town'&&!B.sure&&left<20&&o){const his=this.sight(t,o,'seen').str,his2=his*1.25*(typeof Siege!=='undefined'?Siege.reach(t,o,this.walls(o)):this.walls(o)),od=this.odds(this.worth(F)*this.led(L)*(B.food>0?1:.85),his2),th=cl(.4-K.courage*.26-K.tactics*.04,.12,.4);B.odds=+od.toFixed(2);
      if(od<th){const y=this.prey(t,o),oh=y?this.odds(this.worth(F)*this.led(L),his*.5):0;if(y&&oh>th+.05&&!B.w.over){if(B.w.battle===B)B.w.battle=null;this.drop(B);B.obj={k:'harry',t:o.id,x:y.x,y:y.y,name:y.kind==='field'?'the fields of '+o.camp.name:y.kind==='herd'?'the herds of '+o.camp.name:'the land about '+o.camp.name};B.phase='road';B.rt=null;this.stats.turned++;this.log(B,'found '+o.camp.name+' too strong and turned on '+B.obj.name);War.ev(t,L.name+' looked at the walls of '+o.camp.name+' and turned the warriors of the '+t.name+' on the land about it instead.'.replace('walls',this.walls(o)>1.1?'walls':'watch fires'))}
        else this.back(B,o.camp.name+' was stronger than they had been told');return}
      B.sure=1;this.log(B,'saw '+o.camp.name+' and judged that it could be done')}},
  dirty(B,t){const P=B.w&&B.w.plan&&B.w.plan[this.side(B.w,t)];if(P)P.dirty=1},
  /* leave a camp behind */
  drop(B){const c=B.wcm||B.wc;if(c){if(c.next)WarCamp.strike(c.next);WarCamp.strike(c)}B.wc=0;B.wcm=null;for(const p of this.men(B)){p.war.stage='';Folk.done(p);p.state='idle'}},
  /* the army turns round */
  back(B,why,quiet){const t=Folk.tribes.get(B.att),w=B.w;this.drop(B);if(w&&w.battle===B){w.battle=null;w.next=Math.max(w.next||0,W.time+DAY*.8)}const was=B.obj;B.obj={k:'home',name:t?t.camp.name:''};B.was=was.k;B.phase='home';B.rt=null;B.rally=0;this.log(B,'turned for home: '+why);if(!quiet){this.stats.turned++;const L=Folk.byId.get(B.lead);if(t)War.ev(t,'The army of the '+t.name+(L?' under '+L.name:'')+' turned back'+(was.name?' from '+was.name:'')+': '+why+'.');if(t)this.dirty(B,t);if(w&&t){const P=w.plan&&w.plan[this.side(w,t)];if(P)P.no=W.time+DAY*(/bread|stronger/.test(why)?2.2:1)}}},
  /* the goal of the road is reached */
  arrive(B,F,L,t){const o=B.obj,w=B.w,d=Folk.tribes.get(B.def);
    if(o.k==='home'){this.release(B);return}
    if(o.k==='town'){B.phase='camp';B.at=W.time;B.until=W.time+DAY*(.45+Math.random()*.3+(d&&Fort.standing(d)?.5:0));this.log(B,'halted before '+o.name);if(d)this.warn(B,d);return}
    if(o.k==='join'){const h=War.battles.find(q=>q.cmd&&q.att===o.t&&q.obj.k==='town'&&Math.hypot(q.x-B.x,q.y-B.y)<6&&q.phase==='road');if(h){this.merge(B,h,[]);return}B.phase='wait';B.at=W.time;B.until=W.time+DAY*3.2;return}
    if(o.k==='relief'){const X=this.besieger(o.t);if(X){this.stats.relief++;const h=Folk.tribes.get(o.t),a=Folk.tribes.get(X.att);War.ev(h,(L?L.name:'Help')+' came with '+F.length+' warriors'+(t!==h?' of the '+t.name:'')+' to the help of '+h.camp.name+', and fell on the '+(a?a.name:'enemy')+' from behind.');this.clash(X,B,h);return}B.phase='wait';B.at=W.time;B.until=W.time+DAY*.8;return}
    if(o.k==='meet'){const X=this.get(o.b)||null;if(!X||X.phase==='fight'||X.phase==='siege'){if(X&&X.phase==='siege'){this.clash(X,B,t);return}if(X&&X.field){this.joinField(X,B);return}this.back(B,'the enemy was gone',1);return}this.clash(X,B,t);return}
    if(o.k==='place'){const s=Strategic.get(o.s);if(!s||s.by===B.att){this.stepOn(B,F,L,t,s);return}const G=d?Military.atPost(d,s).filter(p=>p.sol.out.at&&!p.war&&Math.hypot(p.x-s.x,p.y-s.y)<5):[];if(G.length&&!B.cleared){B.cleared=1;this.clash(B,G,d,'at '+Strategic.title(s));return}}
    B.phase='work';B.at=W.time},
  besieger(id){return War.battles.find(q=>q.def===id&&q.att!==id&&(q.cmd?q.obj.k==='town'&&/^(camp|march|siege|fight)$/.test(q.phase)&&!q.field:1))},
  /* before the town, out of the god's sight: a day of rest and scouting, then the reckoning (War.reckon) */
  /* the god looks at a host that has already stood its day before the town: it does not pitch a second camp, its camp stands, and it comes out of it */
  rested(B,F,L,t,d){if(!L||F.length<4||W.time<B.until-DAY*.26||typeof WarCamp==='undefined')return;const S=WarCamp.site(t,d,L.x,L.y,F.length);if(!S)return;const c=WarCamp.make(B,'siege',S,t,d,F.length);c.items.forEach(o=>WarCamp.stand(o));c.meals=F.length;WarCamp.stats.camps++;B.wc=c;if(B.food==null)B.food=.4;
    for(const p of F){p.energy=Math.max(p.energy,.72);p.hunger=Math.min(p.hunger,.35);p.thirst=Math.min(p.thirst,.35)}WarCamp.out(B,c,t,d,F,'Fed and rested, the '+t.name+' formed up before their tents and moved on '+d.camp.name+'.')},
  camp(B,dt,F,L,t){const d=Folk.tribes.get(B.def),w=B.w;if(!d){this.back(B,'the town was gone');return}if(War.near(t)||War.near(d)){if(B.sg&&!B.sg.end&&Siege.can(B,F.length,d)){Siege.show(B,F,L,t,d);return}B.phase='march';B.start=W.time;B.wc=undefined;this.rested(B,F,L,t,d);return}
    B.far=(B.far||0)+dt;if(B.far<1)return;dt=B.dt=B.far;B.far=0;Campaign.road(B,dt);this.feed(B,F,1);const n=WarCamp.night();for(const p of F){p.tx=p.x;p.ty=p.y;if(n&&p.state!=='sleep')Folk.set(p,'sleep',p.x,p.y);else if(!n&&p.state!=='muster')Folk.set(p,'muster',p.x,p.y);if(!n)p.energy=Math.min(1,p.energy+dt/DAY*1.2)}
    if(typeof Siege!=='undefined'&&(B.sg&&!B.sg.end||W.time>=B.until-DAY*.55)&&Siege.far(B,dt,F,L,t,d))return;
    const h=hourAt();if(W.time<B.until||h<5||h>17)return;this.storm(B,F,L,t,d)},
  storm(B,F,L,t,d){const w=B.w,s=B.side,al=(s==='a'?w.allyA:w.allyB).concat([]).map(i=>Folk.tribes.get(i)).filter(v=>v&&v!==t&&!this.canCome(v,t)),dl=(s==='a'?w.allyB:w.allyA).map(i=>Folk.tribes.get(i)).filter(v=>v&&v!==d&&!this.canCome(v,d)),dL=this.chief(d);
    /* friends of the town who stand in it fight with it */
    const H=[];for(const q of War.battles)if(q.cmd&&q.phase==='wait'&&q.obj.t===d.id&&q.att!==B.att)for(const p of this.men(q))H.push(p);
    w.sup=cl(B.food>0?.6+B.food*.4:.35);w.led=this.led(L)/this.led(dL);w.help=H.map(p=>p.id);War.reckon(w,t,d,F,al,dl,L);w.led=1;w.help=null;this.spoils(B,t);
    const S=this.men(B);if(!S.length){this.end(B);return}B.wc=0;B.obj={k:'home',name:t.camp.name};B.was='town';B.phase='home';B.rt=null;this.log(B,'marched home after the fight at '+d.camp.name);this.dirty(B,t);this.dirty(B,d);const P=w.plan&&w.plan[this.side(w,t)];if(P)P.i++},
  spoils(B,t){const w=B.w;for(const q of B.with||[]){const v=Folk.tribes.get(q.t);if(!v)continue;const x=Math.min(t.store*.06,q.n*2);t.store-=x;v.store+=x;Migrate.rel(v,t,4);Migrate.rel(t,v,6)}},
  wait(B,dt,F,L,t){const h=Folk.tribes.get(B.obj.t);if(!h){this.back(B,'their friends were gone',1);return}
    if(B.obj.k==='relief'){const X=this.besieger(h.id);if(X){this.clash(X,B,h);return}if(W.time>B.until&&W.time-B.at<DAY*3.5&&War.battles.some(q=>q.cmd&&q.def===h.id&&q.obj.k==='town'&&q.phase!=='home'))B.until=W.time+DAY*.4;/* the enemy is still on the way */}
    B.x=L.x;B.y=L.y;const n=WarCamp.night();for(const p of F){if(p.hunger>.45&&h.store>1){const k=p.hunger-.1;h.store-=k;p.hunger-=k;Econ.flow(h,'food',-k)}p.thirst=Math.min(p.thirst,.45);p.warmth=Math.max(p.warmth,.5);const a=p.id*2.4,r=1.4+(p.id%4)*.4,x=h.camp.x+Math.cos(a)*r,y=h.camp.y+1.6+Math.sin(a)*r*.7;if(n&&p.energy<.9){if(p.state!=='sleep')Folk.set(p,'sleep',p.x,p.y)}else if(p.state!=='muster'||p.stT>30)Folk.set(p,'muster',Folk.ok(x,y)?x:h.camp.x,Folk.ok(x,y)?y:h.camp.y)}
    if(W.time>B.until)this.back(B,B.obj.k==='join'?'nobody marched':'the danger was past',1)},
  /* taking hold of a place, plundering the land */
  work(B,dt,F,L,t){const o=B.obj,near=this.near(B),d=Folk.tribes.get(B.def),w=B.w;B.x=o.x;B.y=o.y;Campaign.road(B,dt);if(!d){this.back(B,'the enemy was gone');return}
    for(const p of F){p.thirst=Math.min(p.thirst,.5);if(B.food>0)p.hunger=Math.min(p.hunger,.5);const st=o.k==='harry'?'forage':'muster';if(p.state!==st||p.stT>7){const a=p.id*1.7+W.time*.2,r=o.k==='harry'?1+(p.id%4)*.7:.8+(p.id%3)*.5,x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;p.fgT=0;Folk.set(p,st,Folk.ok(x,y)?x:o.x,Folk.ok(x,y)?y:o.y);if(!near){p.x=p.tx;p.y=p.ty}}else if(o.k==='harry'&&p.stT%1.4<dt)p.lunge=.25}
    if(W.time-B.at<DAY*(o.k==='harry'?.16:.2))return;
    if(o.k==='harry'){this.plunder(B,F,L,t,d);return}
    const s=Strategic.get(o.s);if(s&&s.by!==B.att){const was=Folk.tribes.get(s.by);s.by=t.id;s.since=W.time;s.force={t:t.id,until:W.time+YEAR*.9,w:w.id};(s.held||(s.held=[])).push({t:t.id,n:t.name,at:W.time});if(s.held.length>12)s.held.shift();this.stats.places++;w.score+=(t.id===w.a?1:-1)*(w.goal==='place'&&w.place===s.id?1:.5);Folk.event2(t,d,L.name+' and the warriors of the '+t.name+' took '+Strategic.title(s)+' from the '+(was?was.name:d.name)+'.','war');Military.of(t).glory=cl((Military.of(t).glory||0)+.06,-.25,.25)}
    this.stepOn(B,F,L,t,s)},
  /* the place is theirs: on to the next step from here, or home */
  stepOn(B,F,L,t,s){const w=B.w,P=w.plan&&w.plan[this.side(w,t)],nx=P&&P.steps[P.i+1],d=Folk.tribes.get(B.def);if(P)P.i++;
    if(nx&&nx.k==='town'&&d&&!w.battle&&!w.over&&B.food>.45&&F.length>=3){B.obj=Object.assign({},nx);B.phase='road';B.rt=null;B.sure=0;w.battle=B;w.battles++;this.log(B,'went on from there against '+d.camp.name);War.ev(t,'From '+(s?Strategic.title(s):'there')+' '+L.name+' led the '+t.name+' on against '+d.camp.name+'.');return}
    this.back(B,'the work was done',1)},
  plunder(B,F,L,t,d){const o=B.obj,w=B.w,loot={food:0,beasts:[],res:{}};let burnt=0;for(const f of Settle.of(d))if(f.kind==='field'&&f.done&&Math.hypot(f.x-o.x,f.y-o.y)<4.5&&(f.stage==='ripe'||f.stage==='growing')){loot.food+=f.stage==='ripe'?4:.6;f.stage='stubble';f.grow=0;burnt++;if(typeof FX!=='undefined'&&FX.near&&FX.near(f.x,f.y))FX.puff(f.x,f.y,.6,{r:.4,grow:3,life:2,a:.5,tone:'mid'})}
    for(const a of Herd.of(d)){if(loot.beasts.length>=Math.ceil(F.length/3))break;if(a.rider||a.sp.mass<.4||Math.hypot(a.x-o.x,a.y-o.y)>7)continue;Eco.leave(a);a.owner=t.id;a.led=0;loot.beasts.push(a.id)}
    const x=Math.min(d.store*.07,F.length*1.6);d.store-=x;Econ.flow(d,'food',-x);loot.food+=x;for(const k of['wood','hides','grain','tools']){const y=Math.min((d.res[k]||0)*.08,F.length*.25);if(y>.1){d.res[k]-=y;loot.res[k]=y}}
    B.loot=loot;B.food+=Math.min(.6,loot.food*.15/F.length);const s=this.side(w,t);w['hr'+s]=(w['hr'+s]||0)+1;w.score+=(t.id===w.a?1:-1)*(w.goal==='raid'?1:.5);w.loot+=loot.food;t.harryT=W.time+DAY*1.2;this.stats.harried++;Statecraft.mem(d,'commons',-4);const M=Military.of(d);M.scare=Math.max(M.scare||0,.6);
    Folk.event2(t,d,L.name+' and '+(F.length-1)+' others of the '+t.name+' came over the land of the '+d.name+': they '+(burnt?'burned '+(burnt===1?'a field':burnt+' fields'):'plundered the country about '+d.camp.name)+(loot.beasts.length?', drove off '+loot.beasts.length+(loot.beasts.length===1?' animal':' animals'):'')+' and carried away '+Math.round(loot.food)+' meals.','war');const P=w.plan&&w.plan[s];if(P)P.i++;this.back(B,'loaded with plunder',1)},
  /* ---------- a fight in the open ---------- */
  /* A = the army that is met; Q = the army that meets it, or a few men who stand in its way (the watch of a pass) */
  clash(A,Q,own,where){const F=this.men2(A),D=(Array.isArray(Q)?Q:this.men(Q)).filter(p=>p&&!p.dead);if(!F.length||!D.length)return;const B2=Array.isArray(Q)?null:Q;this.stats.fields++;
    if(!A.cmd){/* a band of the old kind (over the sea): they join the defenders of the town */this.lend(A,D,B2);return}
    const near=this.near(A),hr=A.w;if(A.phase!=='fight')A.prev=A.phase;const c=A.wcm||A.wc;A.fieldOf=own.id;A.where=where||'';
    if(near){A.phase='fight';A.bt=null;A.nobt=0;A.field={at:W.time,b2:B2?B2.id:0,by:own.id,dead:{att:A.dead.att,def:A.dead.def},F:F.map(p=>p.id),D:D.map(p=>p.id)};A.start=W.time;A.rally=1;A.inCamp=0;for(const p of F){if(p.war)p.war.stage='';Folk.done(p)}this.lend(A,D,B2);if(B2){A.keep=Object.assign({},B2,{F:B2.F.slice()})}
      Folk.event2(Folk.tribes.get(A.att),own,'The '+own.name+' and the '+Folk.tribes.get(A.att).name+' met in the open'+(where?' '+where:' field')+'.','war');return}
    const a=Folk.tribes.get(A.att),La=this.lead(A,F),Lb=B2?this.lead(B2,D):D.slice().sort((x,y)=>Military.cmdScore(y)-Military.cmdScore(x))[0];
    let sa=this.worth(F)*this.led(La)*(A.food>0?1:.8),sb=this.worth(D)*this.led(Lb)*1.08+(c||A.phase==='camp'?this.home(own)*.3:0);if(typeof Battle!=='undefined'&&F.length>=2&&D.length>=2){const q=Battle.afar({kind:B2||D.length>5?'field':'pass',w:A.w,at:[A.x,A.y],from:B2?[A.x*2-B2.x,A.y*2-B2.y]:[2*A.x-own.camp.x,2*A.y-own.camp.y],where:where||'on the road to '+(A.obj.name||own.camp.name),A:{t:a,F,lead:La,mul:A.food>0?1:.8},D:{t:own,F:D,lead:Lb,mul:sb/Math.max(.01,this.worth(D)*this.led(Lb)*1.08)}});for(const[p,k]of q.dead){A.dead[k==='A'?'att':'def']++;Folk.die(p,'killed in the field '+(k==='A'?'against the '+own.name:'against the '+a.name))}A.bt=q.bt;this.after(A,q.win,F,D,own,B2);return}
    const wood=Env.hk&&HAB[Env.hk[(A.y|0)*W.N+(A.x|0)]]==='forest';if(wood)sb*=1.06;const win=Math.random()<this.odds(sa,sb);
    for(const[L,k,s,won]of[[F,'att',sb/(sa+sb),win],[D,'def',sa/(sa+sb),!win]])for(const p of L)if(Math.random()<.24*s*(won?.7:1.4)){A.dead[k]++;Folk.die(p,'killed in the field '+(k==='att'?'against the '+own.name:'against the '+a.name))}else if(Math.random()<.3*s){p.hp=Math.max(.3,p.hp-.2-Math.random()*.25)}
    this.after(A,win,F,D,own,B2)},
  men2(A){return A.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===A&&p.war.side==='att'&&p.war.stage!=='flee')},
  lend(A,D,B2){for(const p of D){p.war={B:A,side:'def'};A.D.add(p.id);Folk.done(p);p.think=0}if(B2)War.battles=War.battles.filter(x=>x!==B2)},
  joinField(X,B){const D=this.men(B);if(X.field)X.field.D.push(...D.map(p=>p.id));this.lend(X,D,B)},
  /* step of a field fight in sight: is it over? (true: this battle was dealt with here) */
  field(A){const f=A.field;if(!f)return false;const F=this.men2(A),D=f.D.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===A&&p.war.stage!=='flee'),o=A.bt&&A.bt.over,long=W.time-f.at>DAY*(A.bt?2.4:.8);if(F.length&&D.length&&!long&&!o)return false;
    const win=o?o.win==='A':long?this.worth(F)>this.worth(D):F.length>0;A.field=null;const g=L=>L.map(id=>Folk.byId.get(id)).filter(Boolean);this.after(A,win,g(f.F),g(f.D),Folk.tribes.get(f.by),A.keep);A.keep=null;return true},
  /* what a fight in the open leaves behind */
  after(A,win,F,D,own,B2){const bt=A.bt||null,left=bt&&!win&&bt.over&&bt.over.how!=='rout';if(bt)Battle.told(bt,A,own,win,F,D);A.bt=null;const w=A.w,a=Folk.tribes.get(A.att),s=A.side,ka=A.dead.att,kd=A.dead.def;w.dead[s]+=ka;w.dead[s==='a'?'b':'a']+=kd;A.dead={att:0,def:0};w.score+=(win?1:-1)*(s==='a'?1:-1)*(Array.isArray(B2)||!B2?.25:.6);w.fields=(w.fields||0)+1;Military.fought(a,F,win);Military.fought(own,D,!win);
    const La=Folk.byId.get(A.lead),place=A.where||'on the road to '+(A.obj.name||own.camp.name);Folk.event2(a,own,(win?'The '+a.name+(La&&!La.dead?' under '+La.name:'')+' beat the '+own.name+' in the open ':'The '+own.name+' beat the '+a.name+' in the open ')+place+'. '+(ka+kd?ka+' of the '+a.name+' and '+kd+' of the '+own.name+' fell.':'No one fell.'),'war');
    /* those who came to meet them */
    const L=D.filter(p=>!p.dead);if(B2)War.battles=War.battles.filter(x=>!(x.cmd&&x.id===B2.id&&x!==A));for(const p of L){if(p.war&&(p.war.B===A||B2&&p.war.B.id===B2.id)){p.war=null;p.run=0;Folk.done(p)}A.D.delete(p.id)}
    if(B2&&L.length){this.homeward(L,w,B2.food||.5,own,win?'after the lost fight':'after the victory',B2)}else if(B2)this.orders(B2,Folk.tribes.get(B2.att));
    if(win===false&&A.loot){/* the plunder is taken back */const x=A.loot;own.store+=x.food;for(const k in x.res)own.res[k]=(own.res[k]||0)+x.res[k];for(const id of x.beasts){const b=Eco.byId.get(id);if(b&&!b.dead){b.owner=own.id}}A.loot=null}
    const S=this.men2(A);if(bt)Battle.taken(bt,own,a,win,F,D);
    /* beaten, but still an army: they march home together (battle.js) */
    if(left&&S.length>=3){for(const p of S){p.war.stage='';p.war.bk=0;Folk.done(p);p.state='idle'}A.rally=0;A.inCamp=0;A.where='';A.start=W.time;this.back(A,'the field was lost',1);w.next=Math.max(w.next||0,W.time+DAY);return}
    if(!win||!S.length){this.drop(A);for(const p of S){if(p.war)p.war.stage='flee'}this.end(A,'broken');this.dirty(A,a);if(w.battle===A)w.battle=null;w.next=Math.max(w.next||0,W.time+DAY);const P=w.plan&&w.plan[this.side(w,a)];if(P)P.no=W.time+DAY*1.2;return}
    for(const p of S){p.war.stage='';Folk.done(p);p.state='idle'}this.drop(A);A.n0=Math.max(3,A.n0);A.sure=0;A.rally=0;A.start=W.time;A.inCamp=0;A.where='';const pv=A.prev;A.phase=pv==='home'?'home':'road';A.rt=null;this.log(A,'won the field against the '+own.name);if(pv==='work'||pv==='wait'){A.phase='work';A.at=W.time-DAY*.1}},
  /* ---------- the end of an army ---------- */
  /* what is left of a band after a fight goes home together, by tribe: with bread, a leader and a halt by night */
  homeward(L,w,food,own,why,from){const by={};for(const p of L){if(p.dead||p.war||p.ship||p.sol&&p.sol.out)continue;(by[p.tribe]||(by[p.tribe]=[])).push(p)}for(const id in by){const t=Folk.tribes.get(+id),G=by[id];if(!t||!G.length)continue;const M=G.reduce((a,p)=>[a[0]+p.x/G.length,a[1]+p.y/G.length],[0,0]);if(Math.hypot(M[0]-t.camp.x,M[1]-t.camp.y)<13||G.length<2||!Way.joined(G[0].x,G[0].y,t.camp.x,t.camp.y)){for(const p of G)if(p.sol)Military.unmount(p);this.orders(null,t,G);continue}
      const ld=Military.leader(t,G)||G[0],o=Folk.tribes.get(w.a===t.id?w.b:w.a)||t,B={cmd:1,id:this.nid++,obj:{k:'home',name:t.camp.name},w,att:t.id,def:o.id,side:this.side(w,t),F:G.map(p=>p.id),D:new Set(),H:new Set(),start:W.time,born:W.time,sup:.5,food:Math.max(.15,food),phase:'home',lead:ld.id,inCamp:0,dead:{att:0,def:0},rally:0,x:ld.x,y:ld.y,n0:G.length,with:[],log:[],loot:from&&from.att===t.id?from.loot:null,units:[],thinkT:W.time+DAY,was:from&&from.obj?from.obj.k:'town'};
      for(const p of G){p.war={B,side:'att'};Folk.done(p);p.state='idle'}for(const u of Military.units(t))if(u.S.some(i=>B.F.includes(i))){u.obj={k:'march',b:B.id};B.units.push(u.id)}War.battles.push(B);this.log(B,'marched home '+why)}},
  /* home again: everyone back to their own life */
  release(B){const L=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B),t=Folk.tribes.get(B.att);for(const p of L){const h=Folk.tribes.get(p.tribe);p.war=null;p.run=0;if(p.sol)Military.unmount(p);Folk.done(p);p.state='idle';if(p.kitF)p.kitF=0}
    if(t){if(B.food>0){t.store+=B.food*L.length*.6}if(B.loot){const x=B.loot;t.store+=x.food;Econ.flow(t,'food',x.food);for(const k in x.res)t.res[k]=(t.res[k]||0)+x.res[k];for(const id of x.beasts){const a=Eco.byId.get(id);if(a&&!a.dead&&a.owner===t.id){const h=Herd.home(t,a);a.x=h[0];a.y=h[1];Eco.set(a,'idle')}}if(x.food+x.beasts.length>2)War.ev(t,'The raiders of the '+t.name+' came home to '+t.camp.name+' with '+Math.round(x.food)+' meals'+(x.beasts.length?' and '+x.beasts.length+(x.beasts.length===1?' animal':' animals'):'')+'.')}
      /* friends who marched with them go their own way home */
      const G=L.filter(p=>p.tribe!==t.id);if(G.length&&B.w)this.homeward(G,B.w,1,t,'from the war of their friends')}
    this.end(B)},
  end(B,how){War.battles=War.battles.filter(x=>x!==B);const w=B.w;if(w&&w.battle===B)w.battle=null;const c=B.wcm||B.wc;if(c){if(c.next)WarCamp.strike(c.next);WarCamp.strike(c)}for(const id of B.F.concat([...B.D],[...B.H])){const p=Folk.byId.get(id);if(p&&p.war&&p.war.B===B){p.war=null;p.run=0;if(p.sol)Military.unmount(p);Folk.done(p)}}for(const t of Folk.tribes.values())this.orders(B,t)},
  orders(B,t,G){if(t&&t.mil)for(const u of t.mil.units)if(u.obj&&u.obj.k==='march'&&(B?u.obj.b===B.id:G?G.some(p=>p.sol&&p.sol.u===u.id):0))u.obj=null},
  /* ---------- those who are marched against ---------- */
  spotted(B,o){const d=Math.hypot(B.x-o.camp.x,B.y-o.camp.y);if(d<13)return true;const by=d<46&&Strategic.sees(o,B.x,B.y);if(by){if(by.made)Infra.beacon(o,by,B);return true}if(d>34)return false;let s=false;Folk.near({x:B.x,y:B.y},9,q=>{if(q.tribe===o.id&&!q.war)s=true});return s},
  warn(B,o){if(B.told)return;B.told=1;const t=Folk.tribes.get(B.att);War.ev(o,'A war band of the '+t.name+', '+B.F.length+' strong, was seen marching on '+o.camp.name+'!')},
  /* an army comes: go out and meet it, call for help, or stay behind the walls */
  alarm(){for(const X of this.all()){if(!/^(road|camp|work|march|home)$/.test(X.phase)||X.field||!/^(town|harry|place)$/.test(X.obj.k==='home'&&X.loot?'harry':X.obj.k))continue;const o=Folk.tribes.get(X.def),w=X.w;if(!o||!w||w.over||o.moving)continue;if(X.phase==='march')this.track(X);if(!X.met&&this.spotted(X,o)){X.met=W.time;if(X.obj.k==='town')this.warn(X,o);
        const L=this.chief(o),K=L?Military.cmd(L):{courage:.5,tactics:.3},F=this.men(X),err=1+(Math.random()*2-1)*(.4-.3*K.tactics),his=this.worth(F)*err,f=this.force(o,'meet'),mine=f.str*this.led(L),od=this.odds(mine,his*1.05),wall=this.walls(o),need=cl(.56-K.courage*.26+(X.obj.k==='town'&&wall>1.1?.2:0),.25,.75),t=Folk.tribes.get(X.att);
        /* friends of the town */
        if(X.obj.k==='town')for(const v of this.friends(w,o,t))this.ask(w,v,o,t,'relief');
        const s=this.side(w,o),P=w.plan&&w.plan[s];
        if(f.n>=3&&od>=need&&!this.busy(o)&&!(X.obj.k==='home'&&!Military.units(o).some(u=>u.S.length&&UNITS[u.type].cls==='cavalry'))){const B=this.form(w,o,t,{k:'meet',b:X.id,name:'the enemy'});if(B){War.ev(o,(L?L.name:'The boldest')+' would not wait behind '+(wall>1.1?'the walls':'the houses')+' and led '+B.F.length+' of the '+o.name+' out to meet the '+t.name+'.');Military.of(o).log.push([W.time,'Went out to meet the army of the '+t.name+'.'])}}
        else{X.stay=1;Military.of(o).log.push([W.time,'Saw the army of the '+t.name+' coming and stood to arms at home.'])}if(Military.of(o).log.length>14)Military.of(o).log.shift()}}},
  track(B){const L=Folk.byId.get(B.lead);if(L&&!L.dead){B.x=L.x;B.y=L.y}},
  /* ---------- every half day: orders for those who stay, and the fronts ---------- */
  tick(){for(const w of War.list){if(!War.live(w))continue;const a=Folk.tribes.get(w.a),b=Folk.tribes.get(w.b);if(w.battle&&Way.joined(a.camp.x,a.camp.y,b.camp.x,b.camp.y))this.order(w);   /* the other side, and lesser armies, while the main one is out */
      /* two peoples who sit at home and wait make peace sooner */
      const P=w.plan;if(P&&!w.battle&&P.a&&P.b&&/hold|ready/.test(P.a.k)&&P.b.k==='hold'&&W.time-w.since>YEAR*.45&&!War.battles.some(B=>B.w===w)&&Math.random()<.12)War.peace(w,a,b,'weary')}
    for(const t of Folk.tribes.values())if(t.mil&&t.mil.units.length)this.stand(t)},
  stand(t){const M=t.mil,wars=War.of(t),X=War.battles.find(q=>q.def===t.id&&q.att!==t.id&&(!q.cmd||q.obj.k==='town'&&q.phase!=='home')),away=new Set(this.of(t).map(B=>B.id));
    if(!M.frontAt)M.frontAt=W.time-YEAR*.4*((t.id*7)%10)/10;if(W.time-M.frontAt>YEAR*.4){M.frontAt=W.time;this.front(t)}
    for(const u of M.units){if(u.obj&&u.obj.k==='march'){if(away.has(u.obj.b))continue;u.obj=null}if(u.corps==='garrison'&&u.obj&&u.obj.k==='hold')continue;u.obj=u.corps==='guard'?{k:'guard'}:X?{k:'defend'}:wars.length?{k:'reserve'}:M.threat>.45?{k:'ready'}:null}
    for(const w of wars){const P=w.plan&&w.plan[this.side(w,t)];if(P&&P.k==='ready')M.scare=Math.max(M.scare||0,.72)}   /* making ready: more are called up, and they drill every day */
    /* who holds at home sends more men to the pass the enemy must use */
    if(wars.length&&M.posts){for(const w of wars){const P=w.plan&&w.plan[this.side(w,t)];if(!P||P.k!=='hold')continue;const o=Folk.tribes.get(w.a===t.id?w.b:w.a);if(!o)continue;const s=Strategic.between(o,t).find(s=>s.by===t.id&&STRAT_KINDS[s.k].land&&Math.hypot(s.x-t.camp.x,s.y-t.camp.y)<27);if(!s)continue;let q=M.posts.find(q=>q.s===s.id);if(!q&&Military.soldiers(t).length>=5){q={s:s.id,n:1,told:0};M.posts.push(q)}if(q)q.n=Math.min(3,Math.max(q.n,Military.soldiers(t).length>=8?3:2));P.pass=s.id}}},
  /* in peace: from where would trouble come? The places on that road are watched first (Military.posts) */
  front(t){const M=t.mil;M.front=null;let b=null,bs=.18;for(const o of Folk.tribes.values()){if(o===t||o.members.size<6||t.allies&&t.allies[o.id]||o.overlord===t.id)continue;const d=War.dist(t,o);if(d>60)continue;const rel=Statecraft.rel(t,o),v=(1-d/80)*(.15+Math.min(1,War.power(o)/Math.max(1,War.power(t)))*.35+Math.max(0,-rel)/90+(Polity.feud(t,o)?.3:0));if(v>bs){bs=v;b=o}}
    if(b)M.front={o:b.id,v:+bs.toFixed(2),s:Way.joined(b.camp.x,b.camp.y,t.camp.x,t.camp.y)?Strategic.between(b,t).filter(s=>s.by===t.id).map(s=>s.id):[]}},
  order1(t,u){const o=u.obj;if(!o)return'drill and wait';const s=o.s&&Strategic.get(o.s);if(o.k==='march'){const B=this.get(o.b);return B?this.aim(B):'come home'}return{hold:'hold '+(s?Strategic.title(s):'the pass'),guard:'guard the ruler and the seat',defend:'defend '+t.camp.name,reserve:'stay in reserve at '+t.camp.name,ready:'stand ready'}[o.k]||'drill and wait'},
};
DV.on('worldBuilt',()=>Command.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;Command.acc+=sd;Command.at=(Command.at||0)+sd;if(Command.at>=4){Command.at=0;if(War.battles.length)Command.alarm()}if(Command.acc>=DAY/2){Command.acc=0;Command.tick()}});
/* ---------- where it meets the war ---------- */
{const T0=War.tick,C0=War.declare,W0=War.wish;War.tick=function(){Command.ask1=1;try{return T0.apply(this,arguments)}finally{Command.ask1=0}};War.wish=function(){const w=Command.ask1;Command.ask1=1;try{return W0.apply(this,arguments)}finally{Command.ask1=w}};
 War.declare=function(a,b,goal){return Command.ask1&&!Command.consent(a,b,goal)?null:C0.apply(this,arguments)};
 const L0=War.launch;War.launch=function(w,att,def){if(!Way.joined(att.camp.x,att.camp.y,def.camp.x,def.camp.y)||w.old)return L0.apply(this,arguments);w.next=W.time+DAY*.45;Command.order(w)};
 const F0=War.fight;War.fight=function(B,dt){if(B.cmd){if(/^(road|home|camp|work|wait)$/.test(B.phase)){Command.run(B,dt);return}Command.track(B);
     if(B.field){if(Command.field(B))return}else if(B.phase==='march'&&B.wc&&B.wc.st!=='out'||B.phase==='march'&&!B.wcm){const F=Command.men(B),t=Folk.tribes.get(B.att);if(F.length&&t){Command.think(B,F,Command.lead(B,F),t);if(!this.battles.includes(B)||B.phase!=='march')return}}}
   return F0.call(this,B,dt)};
 /* those who are abroad cannot defend the town, but they count when the strength of a people is weighed */
 const A0=War.able;War.able=function(p,t){if(p.war&&!Command.count&&p.war.side==='att'&&p.war.B&&p.war.B.cmd)return false;return A0.apply(this,arguments)};
 const P0=War.power;War.power=function(t){Command.count++;try{return P0.apply(this,arguments)}finally{Command.count--}};
 /* friends of another people fight with their own arms and drill, and run to their own hearth */
 const S0=War.str;War.str=function(p,t){if(p.tribe&&(!t||p.tribe!==t.id)){const o=Folk.tribes.get(p.tribe);if(o)t=o}return S0.call(this,p,t)};
 const G0=War.fighter;War.fighter=function(p,B,foes,own,enemy,dt){if(p.tribe!==own.id){const o=Folk.tribes.get(p.tribe);if(o)own=o}return G0.call(this,p,B,foes,own,enemy,dt)};
 const K0=Military.fought;Military.fought=function(t,F,win){const by=new Map();for(const p of F){const k=p.tribe||t.id;if(!by.has(k))by.set(k,[]);by.get(k).push(p)}if(!by.has(t.id))by.set(t.id,[]);for(const[k,L]of by){const o=Folk.tribes.get(k);if(o)K0.call(this,o,L,win)}};
 const E0=War.finish;War.finish=function(B,win,how){if(!B.cmd||/^(road|home|work|wait|camp)$/.test(B.phase)){if(B.cmd){Command.back(B,'they could go no further');return}return E0.apply(this,arguments)}
   const t=Folk.tribes.get(B.att),w=B.w,F=B.F.map(id=>Folk.byId.get(id)).filter(p=>p&&!p.dead&&p.war&&p.war.B===B),gone=new Set(F.filter(p=>p.war.stage==='flee').map(p=>p.id)),food=(B.food||0)*.5,x0=t?t.store:0;E0.apply(this,arguments);if(!t||!w)return;
   for(const o of Folk.tribes.values())Command.orders(B,o);if(win)Command.spoils(B,t);const L=F.filter(p=>!p.dead&&!gone.has(p.id)&&!p.war);if(L.length)Command.homeward(L,w,food,t,how==='turned back'?'without a fight':win?'with the victory':'after the lost fight',B);const d=Folk.tribes.get(B.def);Command.dirty(B,t);if(d)Command.dirty(B,d);const P=w.plan&&w.plan[Command.side(w,t)];if(P){P.i++;P.no=W.time+DAY*.8}};
 const Q0=War.peace;War.peace=function(w,a,b,end){const r=Q0.apply(this,arguments);for(const s of Strategic.list)if(s.force&&s.force.w===w.id){const h=s.force.t,won=end==='won'&&h===a.id||end==='lost'&&h===b.id;if(!won)s.force=null}for(const B of War.battles.slice())if(B.cmd&&B.w===w&&B.phase!=='home'&&!B.field)Command.back(B,'peace was made',1);return r};
 const O0=Military.posts;Military.posts=function(t){const L=O0.apply(this,arguments),f=t.mil&&t.mil.front;return f&&f.s.length?L.sort((a,b)=>f.s.includes(b.id)-f.s.includes(a.id)):L}}

;
