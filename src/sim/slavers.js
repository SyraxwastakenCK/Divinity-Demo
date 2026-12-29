/* ---- src/sim/slavers.js ---- */
'use strict';
/* ===== The slave master =====
   A man (or woman) without a people who rides from one people to the next like a trader, and deals in people. Nothing here
   stands beside the bondage that was there before (captives.js): whoever is sold is one of The unfree (p.thrall) like the
   captives of a war, under the same laws, and may be ransomed, given freedom, or fought for.
     The master   comes out of a people (greedy, unkind) or from far away; has gold, food and water, two hounds, a horse, and
                  tongues: he learns the speech of the places he stays in, and haggles the better for it (S.langs).
     The trade    he buys the captives of a war from those who hold them, takes the lonely, the hungry and children who are far
                  from help, and sells to rulers and rich houses whose laws and character allow it (buys).
     The road     those he has taken walk behind the horse on one chain (S.C, in the order of the chain) along the very way he
                  rode (S.trail). At dusk he halts, lights a fire, feeds them, and they sleep. Over the sea they go as passengers
                  of a ship of a port he pays (Sea job 'slaver').
     Flight       now and then some of them break away from him, and only from him. The whip cracks in the air, the hounds are sent, run them down and hold them (nobody is hurt)
                  till he comes; and the road goes on. Without hounds whoever gets far enough is free, and goes home.
     Those left   a people that sees it, or misses its own, sends a party after him: he fights, or cuts the chain and rides for
                  his life. Where no one may be owned, those he leads are freed as soon as someone stops him.
     The unfree   build, dig, quarry and mine from dawn to dark (toil), tire later and hunger less than others.
   State: Slavers {list, next, stats}; people carry p.slv (master of S), p.chain {s,from,fn,at} (led by S), p.resc (after S),
   p.wayto (on the way home); hounds are real animals with a.slv. Slavers.off=1, or the world law, ends all of it. */
const SLV={CAP:8,GAP:.8,FIRST:1.55,FOOT:1.0,EVE:20,MORN:5.4,HOUNDS:2,VIEW:36};
DV.addLaw({id:'slavers',label:'Slave masters',type:'toggle',value:1,onChange(v){if(!v&&typeof Slavers!=='undefined')Slavers.close()}});
for(const[k,n,c]of[['slride','Riding on',2],['slwait','Halting',1],['slcamp','Resting by the fire',1],['sldeal','Bargaining over people',1],['slhold','Putting someone on the chain',1],['slfoe','Fighting off those who came after them',1],['chained','Led away on a chain',1],['bolt','Running for freedom',1],['held','Held by the hounds',1],['slresc','After the slave master',1],['slhome','On the way home, free',2],['slrest','Resting from hard work',4]])Doings.add(k,{name:n,commit:c,work(){}});
const Slavers={
  list:[],nid:1,next:0,off:0,acc:0,stats:{came:0,taken:0,bought:0,sold:0,redeemed:0,flights:0,ran:0,caught:0,free:0,rescues:0,saved:0,sea:0,tongues:0,toil:0},
  reset(){this.list=[];this.nid=1;this.next=0;this.acc=0;for(const k in this.stats)this.stats[k]=0},
  get(id){return this.list.find(S=>S.id===id)},
  man(S){return Folk.byId.get(S.p)},
  of(p){return p&&(p.slv?this.get(p.slv):p.chain?this.get(p.chain.s):null)||null},
  chain(S){if(S.C.some(i=>{const q=Folk.byId.get(i);return!q||q.dead||!q.chain||q.chain.s!==S.id}))S.C=S.C.filter(i=>{const q=Folk.byId.get(i);return q&&!q.dead&&q.chain&&q.chain.s===S.id});return S.C.map(i=>Folk.byId.get(i))},
  dogs(S){return S.H.map(h=>h.id&&Eco.byId.get(h.id)).filter(a=>a&&!a.dead)},
  face(p,x,y){const d=(x-p.x)-(y-p.y);if(Math.abs(d)>.05)p.face=d<0?1:-1},
  title(p){return p.sex==='F'?'slave mistress':'slave master'},
  /* ---------- who becomes one ---------- */
  ripe(){if(this.off||laws.slavers===0)return false;const T=[...Folk.tribes.values()].filter(t=>t.camp&&t.members.size>=8);return T.length>=2&&T.some(t=>(t.era||1)>=2)&&T.some(t=>this.buys(t))},
  max(){return Folk.tribes.size>=14&&W.N>=230?2:1},
  come(at){const T=[...Folk.tribes.values()].filter(t=>t.members.size>=16&&(t.era||1)>=2&&t.camp);let p=null,t=null,pv=0;
    if(!at){for(const o of T)for(const q of Folk.member(o))if(q.sex==='M'&&q.age>=24&&q.age<44&&q.hp>.7&&!q.sick&&!q.thrall&&!q.sol&&q.id!==o.chief&&q.id!==o.shaman&&Doings.free(q)&&!/^(smith|scribe)$/.test(q.role)&&!q.kids.some(k=>{const c=Folk.byId.get(k);return c&&c.age<14})){const v=(q.trait.greed||.5)+(1-(q.trait.kind||.5))*1.2+(q.trait.brave||.5)*.4+(q.role==='trader'?.2:0)+Math.random()*.25;if(!p||v>pv){pv=v;p=q;t=o}}if(p&&(p.trait.kind||.5)>.55)p=null}
    if(p)Outlaws.out(p,t);
    else{/* from far away */const o=Doings.pick([...Folk.tribes.values()].filter(t=>t.camp))||null;if(!o)return null;let s=at||null;for(let k=0;k<60&&!s;k++){const a=Math.random()*6.283,r=22+Math.random()*20,x=o.camp.x+Math.cos(a)*r,y=o.camp.y+Math.sin(a)*r;if(x>5&&y>5&&x<W.N-5&&y<W.N-5&&Folk.ok(x,y)&&!Eco.Wet[(y|0)*W.N+(x|0)]&&Way.joined(x,y,o.camp.x,o.camp.y))s=[x,y]}if(!s)return null;
      const L=Lang.derive(o.lang,(Folk.seed||1)+W.time*31|0),id=Folk.nbid++;Folk.bands.set(id,{id,lang:L,clans:o.clans.slice(0,3),dress:o.culture.dress});p=Folk.spawn(null,'M',28+Math.random()*12,{band:id,x:s[0],y:s[1]});if(!p)return null;if(!Folk.list.includes(p))Folk.list.push(p);if(!Folk.byId.has(p.id))Folk.byId.set(p.id,p);t=null}
    p.trait.kind=Math.min(p.trait.kind||.5,.2);p.trait.brave=Math.max(p.trait.brave||.5,.55);p.role='wanderer';p.carry=0;p.hp=1;p.energy=.95;p.hunger=.1;p.thirst=.1;
    const S={id:this.nid++,p:p.id,name:p.name,from:t?t.id:0,C:[],H:[],gold:18,food:12,water:4,langs:{},pack:null,st:'road',at:W.time,goal:null,trail:[[p.x,p.y]],up:1,an:null,ban:{},last:0,esc:null,escT:0,prey:null,preyT:W.time+DAY*(.3+Math.random()*.5),hunt:null,sold:0,taken:0,log:[],since:W.time,peoples:{}};
    const g=t||Folk.tribes.get(p.fromT);for(const o of Folk.tribes.values())if(g===o)S.langs[o.lang.name]=1;const TT=[...Folk.tribes.values()].sort((a,b)=>Math.hypot(a.camp.x-p.x,a.camp.y-p.y)-Math.hypot(b.camp.x-p.x,b.camp.y-p.y));for(const o of TT){if(Object.keys(S.langs).length>=4)break;if(!S.langs[o.lang.name])S.langs[o.lang.name]=.55+Math.random()*.4}
    for(let i=0;i<SLV.HOUNDS;i++)S.H.push(this.pup(i));p.slv=S.id;p.ride=1;this.list.push(S);this.stats.came++;this.unstow(S,p);Folk.done(p);
    Folk.note(p,'Bought a horse, a chain and two hounds, and became a '+this.title(p));
    if(t){Folk.event(t,p.name+' of '+t.camp.name+' left with a horse, a chain and two hounds. '+cap(Doings.he(p))+' means to deal in people.','dark');}else Chronicle.add(null,p.name+', a '+this.title(p)+', came riding out of the far lands with two hounds.','dark',{x:p.x,y:p.y,imp:3});
    return S},
  pup(i){const N=['Grip','Ash','Fang','Bramble','Storm','Rook','Iron','Dusk','Bolt','Thorn'];return{id:0,name:N[Math.floor(Math.random()*N.length)],sex:i%2?'F':'M',size:.96+Math.random()*.1,hp:1}},
  /* the hounds and the horse come out of the ship, or are taken aboard */
  unstow(S,p){for(const h of S.H){const o=h.id&&Eco.byId.get(h.id);if(o&&!o.dead)continue;let a=null;for(let k=0;k<8&&!a;k++){const g=Math.random()*6.283,x=p.x+Math.cos(g)*1.1,y=p.y+Math.sin(g)*1.1;if(Folk.ok(x,y))a=this.born('dog',x,y,{sex:h.sex,age:1.4})}if(!a)a=this.born('dog',p.x,p.y,{sex:h.sex,age:1.4});if(!a)continue;a.breed='hound';a.slv=S.id;a.fam=1;a.owner=0;a.tame=1;a.hum=1;a.life=1e9;a.name=h.name;a.hp=h.hp||1;a.g.size=h.size||1;a.g.speed=1.05;a.hunger=.2;a.thirst=.2;if(a.group)Eco.leave(a);h.id=a.id}},
  /* his own animals come with him wherever he stands: on sand, on a slope, in a world full of game */
  born(k,x,y,o){const L=Eco.list,w=Eco.walkable;let a=null;Eco.list=[];Eco.walkable=()=>true;try{a=Eco.spawn(k,x,y,Object.assign({owner:1},o))}finally{Eco.list=L;Eco.walkable=w}if(a){a.owner=0;if(!L.includes(a))L.push(a)}return a},
  gone(a){if(!a)return;Eco.leave(a);const i=Eco.list.indexOf(a);if(i>=0)Eco.list.splice(i,1);Eco.byId.delete(a.id);a.hid=1},
  stow(S){for(const h of S.H){const a=h.id&&Eco.byId.get(h.id);if(a&&!a.dead){h.hp=a.hp;this.gone(a)}h.id=0}this.horse(S,null)},
  /* the horse stands by itself while he is on foot */
  horse(S,p){const o=S.hs&&Eco.byId.get(S.hs);if(!p){if(o)this.gone(o);S.hs=0;return}if(o&&!o.dead)return;const a=this.born('horse_saddled',S.hx,S.hy,{sex:'M',age:6});if(!a){S.hs=0;return}if(a.group)Eco.leave(a);a.slv=S.id;a.slh=1;a.fam=1;a.owner=0;a.tame=1;a.life=1e9;a.name='';a.hunger=.2;a.thirst=.2;a.face=S.hf||1;Eco.set(a,'idle');S.hs=a.id},
  /* ---------- tongues ---------- */
  speaks(S,l){if(!l)return 0;let v=S.langs[l.name]||0;for(const k in S.langs)if(v<.45&&l.family&&(k===l.family||(S.fam||{})[k]===l.family))v=Math.max(v,S.langs[k]*.45);return v},
  learn(S,l,v){if(!l)return;const o=S.langs[l.name]||0;(S.fam||(S.fam={}))[l.name]=l.family||l.name;S.langs[l.name]=Math.min(1,o+v);if(o<.6&&S.langs[l.name]>=.6){this.stats.tongues++;const p=this.man(S);if(p)Folk.note(p,'Learned to bargain in '+l.name)}},
  tongues(S){return Object.keys(S.langs).filter(k=>S.langs[k]>=.5).sort((a,b)=>S.langs[b]-S.langs[a])},
  /* ---------- who buys ---------- */
  GOV:/^(chiefdom|lordship|kingdom|empire|oligarchy|theocracy|confederation|republic)$/,
  buys(t){if(!t||t.gone||!t.camp||t.moving||(t.laws||[]).includes('no_bondage'))return false;const e=t.era||1;if(e>=6)return false;const T=t.rulerTraits||[];if(T.includes('just')||T.includes('generous'))return false;if(Captives.allowed0(t))return true;return e>=2&&this.GOV.test((t.gov||{}).type||'')&&(!/republic|confederation/.test(t.gov.type)||T.some(k=>/cruel|greedy|ambitious/.test(k)))},
  want(t){return Math.max(0,Math.min(4,Math.round(t.members.size*(t.project?.13:.1)))-Math.max(0,Captives.of(t).length-Math.round(t.members.size*.03)))},
  /* the ruler, and the heads of rich houses */
  buyers(t){const o=[],c=Folk.byId.get(t.chief);if(c&&!c.dead)o.push({p:c,rul:1,purse:(t.treasury||0)+Math.max(0,(t.store||0)-t.members.size*1.1)*.2});for(const b of Settle.of(t))if(b.hh&&b.hh.w>1&&b.done){const h=Folk.byId.get(b.hh.head);if(h&&!h.dead&&h!==c&&h.tribe===t.id&&h.age>=16&&!h.thrall)o.push({p:h,b,purse:b.hh.w*2})}
    return[...o.filter(q=>q.rul),...o.filter(q=>!q.rul).sort((a,b)=>b.purse-a.purse).slice(0,3)]},
  purse(t){return this.buyers(t).reduce((s,b)=>s+b.purse,0)},
  worth(q,S,t){const a=q.age,s=q.skill||{},best=Math.max(s.build||0,s.hunt||0,s.gather||0,s.farm||0,s.craft||0,s.fish||0);let v=a<9?1.4:a<14?2.2:a<18?3:a<40?3.6:a<52?2.6:1.4;v+=best*1.8*(a>=14?1:.2);v*=.55+.45*cl(q.hp,0,1);if(t){const w=this.want(t);v*=.85+Math.min(3,w)*.1}return v*(S&&t?.62+.38*this.speaks(S,t.lang):1)},
  /* the ruler or the lady of the house, as they are called there */
  lord(t,b){return b.rul?Polity.title(t,b.p)+' '+b.p.name:(b.p.sex==='F'?'Lady ':'Lord ')+b.p.name},
  /* ---------- onto the chain, and off it ---------- */
  take(S,q,how){const t=Folk.tribes.get(q.tribe),p=this.man(S),pt=q.partner;let from=t?t.id:0,fn=t?t.name:'';if(q.thrall){from=q.thrall.from;fn=q.thrall.fn;q.thrall=null}
    if(t)Outlaws.out(q,t);else{q.trip=null;q.trade=null;q.crew=0;q.job=null;q.olaw=0}q.carry=0;q.carryKind='';q.inside=0;q.wayto=0;q.held=0;q.capt=0;q.partner=pt&&!t?0:q.partner;q.role=q.age<14?'child':'wanderer';
    q.chain={s:S.id,from,fn,at:W.time,pt:pt||0,how};S.C.push(q.id);q.path=null;q.xw=null;Folk.set(q,'chained');S.escT=S.escT||W.time+DAY*(2.5+Math.random()*5);
    Psyche.of(q);Psyche.feel(q,'grief',.5);Psyche.feel(q,'fear',.4);Psyche.remember(q,how==='bought'?'Was sold to '+S.name+', the '+(p?this.title(p):'slave master'):'Was carried off by '+S.name+', the '+(p?this.title(p):'slave master'),-.95);
    Folk.note(q,(how==='bought'?'Was sold to ':'Was carried off by ')+S.name+', the '+(p?this.title(p):'slave master'));this.log(S,how==='bought'?'bought '+q.name+(fn?' of the '+fn:''):'carried off '+q.name+(fn?' of the '+fn:', who had no people'));this.stats[how==='bought'?'bought':'taken']++;S.taken++;return q},
  /* free: home, if there is a home */
  free(q,why,to){if(!q||q.dead)return;const c=q.chain;q.chain=null;q.held=0;this.stats.free++;Marks.give(q,'freed');Psyche.of(q);Psyche.feel(q,'joy',.8);Psyche.remember(q,'Became free again',.9);Folk.note(q,why||'Became free');const o=to||c&&Folk.tribes.get(c.from);q.wayto=o&&o.camp&&!o.gone?o.id:0;q.wayT=W.time;q.wayp=c?c.pt:0;if(q.state==='chained'||q.state==='held'||q.state==='bolt'||q.state==='sleep')Folk.set(q,'idle',q.x,q.y);Folk.done(q)},
  log(S,s){S.log.push([W.time,s]);if(S.log.length>14)S.log.shift()},
  /* the end of one */
  fallen(S,why){for(const q of this.chain(S))this.free(q,'Their chain was opened when '+S.name+' '+(why||'died'));for(const h of S.H){const a=h.id&&Eco.byId.get(h.id);if(a){a.slv=0;a.fam=0;a.life=a.sp.life||5}}const o=S.hs&&Eco.byId.get(S.hs);if(o){o.slv=0;o.fam=0;o.slh=0;o.life=20}S.over=1;const p=this.man(S);if(p){p.slv=0;p.ride=0}this.calm(S);this.list=this.list.filter(q=>q!==S);this.next=W.time+YEAR*(1.5+Math.random()*3)},
  close(){for(const S of this.list.slice()){this.fallen(S,'rode away for ever')}},
  calm(S){if(S.hunt){for(const i of S.hunt.L){const q=Folk.byId.get(i);if(q&&q.resc===S.id){q.resc=0;Folk.done(q)}}S.hunt=null}},
  /* ---------- where next ---------- */
  dist(p,t){return Math.hypot(t.camp.x-p.x,t.camp.y-p.y)},
  open(S,t){return t.camp&&!t.gone&&!t.moving&&t.members.size>=5&&!((S.ban[t.id]||0)>W.time)&&!(typeof Plague!=='undefined'&&Plague.closed(t))&&!(typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id))},
  port(S,p,o,n){let b=null,bd=1e9;for(const h of Folk.tribes.values()){if(h===o||!this.open(S,h)||!Way.joined(p.x,p.y,h.camp.x,h.camp.y)||!Sea.pier(h)||War.enemy(h,o))continue;const H=Sea.haven(h);if(!H)continue;const s=Sea.of(h).find(s=>s.st==='moored'&&!s.job&&s.hp>.55&&!s.sq&&!s.dead&&Sea.K(s).pass>=n+1&&Sea.K(s).range>=Math.hypot(o.camp.x-h.camp.x,o.camp.y-h.camp.y)*1.1);if(!s)continue;const m=Sea.meet(h,o,H);if(!m)continue;const d=this.dist(p,h);if(d<bd){bd=d;b={h,s,m}}}return b},
  plan(S,p,C){const n=C.length,R=[],foodLow=S.food<(n+1)*1.7;for(const t of Folk.tribes.values()){if(!this.open(S,t))continue;const d=this.dist(p,t),near=Way.joined(p.x,p.y,t.camp.x,t.camp.y),w=S.last===t.id&&W.time-S.lastT<DAY*3?.05:(S.seen||{})[t.id]>W.time-YEAR*.6?.35:1;if(d>W.N*.8&&d>150)continue;const f=w*(.8+Math.random()*.4)/(1+d/24)*(near?1:.42),own=C.filter(q=>q.chain.from===t.id).length;let v=0,k='';
      if(n>own&&this.buys(t)){const a=Math.min(n-own,this.want(t)),u=this.purse(t);if(a>0&&u>1.6){v=Math.min(a*2.6,u*.6)*(.45+n/SLV.CAP);k='sell'}}
      const th=n<SLV.CAP&&S.gold>4?Folk.member(t,q=>q.thrall&&!q.thrall.sold&&q.thrall.from!==t.id).length:0;if(th&&this.buys(t)&&th*1.8>v){v=th*1.8;k='buy'}if(n<SLV.CAP&&S.food>5&&t.store<t.members.size*.35&&this.buys(t)&&v<1.4){v=1.4;k='buy'}
      if(foodLow&&near&&t.store>t.members.size*.5&&v<2.5){v=2.5+(S.food<n*.4?4:0);k=k||'stock'}
      if(!v&&near){v=.5*(1-.5*this.speaks(S,t.lang))+(this.buys(t)&&War.of(t).length?.5:0)+(S.pack&&Trade.short(t,S.pack.k)>.5?.6:0);k='trade'}
      if(v>0)R.push([v*f,k,t,near])}
    R.sort((a,b)=>b[0]-a[0]);
    for(const[v,k,t,near]of R.slice(0,4)){if(near){/* a long road: rather a ship, if there is one in a port close by */if(n&&this.dist(p,t)>42&&S.gold>5&&!((S.seaT||0)>W.time)&&Math.random()<.5){const P=this.port(S,p,t,n);if(P&&this.dist(p,P.h)<24){S.goal={k,to:t.id,via:P.h.id,at:W.time};return S.goal}}S.goal={k,to:t.id,at:W.time};return S.goal}if((S.seaT||0)>W.time||S.gold<2)continue;const P=this.port(S,p,t,n);if(P){S.goal={k,to:t.id,via:P.h.id,at:W.time};return S.goal}}
    const s=Doings.spot(p.x,p.y,8,16);S.goal=s?{k:'roam',x:s[0],y:s[1],at:W.time}:null;return S.goal},
  /* somebody nobody would hear: without a people, or out alone and hungry, hurt, or a child far from home */
  mark(S,p){let b=null,bs=.15;const near=new Map();for(const q of Folk.list){if(q.dead||q.slv||q.chain||q.resc||q.ship||q.war||q.sol||q.thrall||q.olaw||q.were||q.risen||q.role==='infant'||q.age<6||q.age>58||q.state==='carried'||q.inside||q.aboard||q.mc||q.trap||q.trade||q.jail||q.refuge||q.preg>.1||q.apx||q.slay)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d>SLV.VIEW||q.kids&&q.kids.some(k=>{const c=Folk.byId.get(k);return c&&c.state==='carried'}))continue;let v=0;
      if(!q.tribe)v=1.2;else{const t=Folk.tribes.get(q.tribe);if(!t||q.id===t.chief||q.id===t.shaman||t.members.size<11||(S.ban[t.id]||0)>W.time||W.time-(t.slvT||-1e9)<YEAR*1.2)continue;const dc=Math.hypot(q.x-t.camp.x,q.y-t.camp.y);if(dc<7)continue;v=.45+(q.hunger>.55?.3:0)+(q.hp<.6?.25:0)+(q.age<14?.1:0)+(q.age>45?-.2:0)+(q.brk||q.mood&&q.mood.h<.3?.2:0)-(S.peoples[t.id]?.25:0)}
      v*=/^(gather|chop|till|sow|harvest|herd|fish|hunt|quarry|dig|mine|build|tend|tendField|digClay|reeds)$/.test(q.state)?1.6:/^(return|idle|journey|drink|eat)$/.test(q.state)?.55:1;v/=1+d/18;if(v<=bs)continue;if(!Way.joined(p.x,p.y,q.x,q.y))continue;let n=0;Folk.near(q,4.2,o=>{if(o!==q&&!o.dead&&!o.chain&&!o.slv&&o.age>=12)n++});if(n>2)continue;if(n&&q.tribe){v*=.5;if(v<=bs)continue}b=q;bs=v}return b},
  /* ---------- how he goes ---------- */
  go(S,p,x,y,run){const C=S.C.length;p.ride=S.up&&!C?1:0;if(p.state!=='slride'||Math.hypot(p.tx-x,p.ty-y)>.6||p.run!==(run?1:0))Folk.set(p,'slride',x,y,run?1:0);else if(!p.moving&&p.stT>4&&Math.hypot(p.x-x,p.y-y)>1.2&&!((S.reT||0)>W.time)){S.reT=W.time+5;p.path=null;Folk.set(p,'slwait',p.x,p.y);Folk.set(p,'slride',x,y,run?1:0)}},
  stand(p,st){if(p.state!==(st||'slwait'))Folk.set(p,st||'slwait',p.x,p.y);p.tx=p.x;p.ty=p.y;p.path=null;p.xw=null;p.moving=0},
  off_(S,p){if(!S.up||S.an)return;S.an={k:'dismount',at:W.time,T:1.75};S.hx=p.x;S.hy=p.y;S.hf=p.face;this.stand(p)},
  on_(S,p){if(S.up||S.an)return;/* to the horse first */if(S.hs&&Math.hypot(p.x-S.hx,p.y-S.hy)>.9){if(p.state!=='slcamp'||Math.hypot(p.tx-S.hx,p.ty-S.hy)>.5)Folk.set(p,'slcamp',S.hx,S.hy);if(p.stT<9)return}S.an={k:'mount',at:W.time,T:1.65};if(S.hs){p.x=p.tx=S.hx;p.y=p.ty=S.hy}this.horse(S,null);p.face=S.hf||p.face;this.stand(p)},
  anim(S,p){const A=S.an;if(!A)return false;if(W.time-A.at<A.T){this.stand(p,A.st);return true}S.an=null;if(A.k==='mount'){S.up=1;p.ride=1}else if(A.k==='dismount'){S.up=0;p.ride=0;this.horse(S,p);const d=p.face>0?-1:1,x=p.x+d*.55,y=p.y+.42-d*.2;if(Folk.ok(x,y)){p.x=p.tx=x;p.y=p.ty=y}}return false},
  whip(S,p,q){if(S.an)return;if(q)this.face(p,q.x,q.y);S.an={k:'whip',at:W.time,T:1.85,st:p.state}},
  /* ---------- one step ---------- */
  tick(dt){for(const S of this.list.slice()){const p=this.man(S);if(!p||p.dead){const n=S.C.length,l=this.chain(S).length;Chronicle.add(null,S.name+', the slave master, is dead'+(l?', and those on the chain walked free':'')+'.','dark',{x:p?p.x:0,y:p?p.y:0,imp:3});this.fallen(S);continue}
      if(p.tribe){/* somebody took them in */this.fallen(S,'gave up the trade');continue}const C=this.chain(S);S.x=p.x;S.y=p.y;
      if((S.fT=(S.fT||0)-dt)<=0){this.feed(S,p,C,1.5-S.fT);S.fT=1.5}
      if(p.ship){if(S.hunt)this.calm(S);this.atSea(S,p,C);continue}if(S.st==='sea'){S.st='road';this.unstow(S,p);S.up=1}
      const busy=this.anim(S,p);if((S.hT=(S.hT||0)-dt)<=0){S.hT=2;this.watch(S,p,C)}
      if(!busy)this.live(S,p,C,dt);if(!S.over&&!p.dead)this.line(S,p,this.chain(S),dt)}},
  live(S,p,C,dt){const hr=hourAt(),night=hr>=SLV.EVE||hr<SLV.MORN,dT=W.time-S.at;
    if(S.hunt&&W.time-S.hunt.at>DAY*1.7)this.calm(S);   /* they do not look for him for ever, whatever he is busy with */
    if(S.esc){this.flight(S,p,C,dt);return}
    if(S.escT&&W.time>S.escT&&C.length&&S.st!=='deal'&&S.st!=='seize'&&!S.hunt){S.escT=W.time+DAY*(3+Math.random()*6);if(this.bolt(S,p,C))return}
    if(!C.length)S.escT=0;
    if(S.hunt&&this.chased(S,p,C))return;
    switch(S.st){
      case'camp':{if(!night&&dT>3&&(p.energy>.4||dT>DAY*.7)||S.up){if(!S.up){this.on_(S,p);if(S.up||S.an){if(S.an&&S.an.k==='mount')S.st='road';S.at=W.time;for(const q of C)if(q.state==='sleep')Folk.set(q,'chained')}return}S.st='road';S.at=W.time;break}
        const d=Math.hypot(p.x-S.cx,p.y-S.cy);if(d>1.25&&dT<8){if(p.state!=='slcamp'||p.stT>7)Folk.set(p,'slcamp',S.cx-.55,S.cy+.5);return}
        /* supper, then sleep: the hounds have the watch */
        if(dT<8.5){if(p.state!=='slcamp'||!p.moving&&(p.tx!==p.x||p.ty!==p.y))Folk.set(p,'slcamp',p.x,p.y);S.eat=1;this.face(p,S.cx,S.cy);if(!S.fed&&dT>3){S.fed=1;this.meal(S,p,C)}return}S.eat=0;
        if(p.state!=='sleep'){Folk.set(p,'sleep');p.biv=1}for(let i=0;i<C.length;i++){const q=C[i];if(dT>9+i*.45&&q.state!=='sleep'){Folk.set(q,'sleep');q.biv=1}}return}
      case'deal':{const t=Folk.tribes.get(S.with);if(!t||this.dist(p,t)>12){S.st='road';S.at=W.time;break}if(S.up){this.off_(S,p);if(dT>2)S.at=W.time;return}if(p.state!=='sldeal')Folk.set(p,'sldeal',p.x,p.y);this.face(p,t.camp.x,t.camp.y);
        if(!S.dealt&&dT>4){S.dealt=1;this.deal(S,p,t,C)}if(dT>8.5){S.last=t.id;S.lastT=W.time;S.goal=null;if(!S.up)this.on_(S,p);if(S.an||S.up){S.st='road';S.at=W.time}}return}
      case'seize':this.seize(S,p,C,dt);return}
    /* on the road */
    if(!S.up){this.on_(S,p);return}
    if(night||p.energy<.1){this.camp(S,p);return}
    if(S.dry){const i=Folk.idx(p);if(Eco.atWater(i)||Eco.hwd()[i]<=1){S.dry=0;this.water(S,p)}else{const w=Eco.downhill(i,HUMAN);if(w)this.go(S,p,w[0],w[1]);else S.dry=0;if(W.time-S.dryT>DAY)S.dry=0;return}}
    /* someone alone */
    if(C.length<SLV.CAP&&W.time>S.preyT&&!S.hunt&&hr>6.5&&hr<18.5&&S.food>C.length*.4&&(S.mk=(S.mk||0)-dt)<=0){S.mk=1.6;const q=this.mark(S,p);if(q){S.prey=q.id;S.st='seize';S.at=W.time;S.ph=0;S.lurk=0;return}if(W.time>S.preyT+DAY*1.5)S.preyT=W.time+DAY*.5}
    let G=S.goal;if(!G||W.time-G.at>DAY*14){if((S.pT||0)>W.time)return;S.pT=W.time+2.5;G=this.plan(S,p,C);if(!G)return}
    if(G.to){const t=Folk.tribes.get(G.via||G.to);if(!t||!Folk.tribes.has(G.to)||!this.open(S,t)){S.goal=null;return}const d=this.dist(p,t);if(d<3.1||d<8&&!p.moving&&p.stT>9){if(G.via){this.embark(S,p,C,t,G);return}S.with=t.id;S.st='deal';S.at=W.time;S.dealt=0;return}
      const a=(S.id*2.1)%6.283;this.go(S,p,t.camp.x+Math.cos(a)*2.4,t.camp.y+Math.sin(a)*1.9,0);if(!p.moving&&p.stT>25){S.goal=null;S.last=t.id;S.lastT=W.time}}
    else{if(Math.hypot(G.x-p.x,G.y-p.y)<1.5||p.stT>40){S.goal=null;return}this.go(S,p,G.x,G.y,0)}},
  camp(S,p){this.off_(S,p);S.st='camp';S.at=W.time;S.fed=0;/* dry ground all round, if there is any */let s=null,sv=9;for(let k=0;k<8&&sv>0;k++){const o=Doings.spot(p.x,p.y,.9,k<4?1.5:2.6);if(!o)continue;let n=0;for(let j=0;j<8;j++){const x=o[0]+Math.cos(j*.785)*1.5,y=o[1]+Math.sin(j*.785)*1.5;if(!Folk.ok(x,y)||Eco.Wet[(y|0)*W.N+(x|0)])n++}if(n<sv){sv=n;s=o}}if(!s)s=[p.x+.6,p.y+.6];S.cx=s[0];S.cy=s[1];S.fire=W.time;this.water(S,p)},
  water(S,p){const i=Folk.idx(p);if(Eco.hwd()[i]<=9)S.water=1.4*(S.C.length+1)+1},
  meal(S,p,C){for(const q of[p,...C]){const k=Math.min(S.food,Math.max(0,q.hunger-.08));S.food-=k;q.hunger-=k}for(const a of this.dogs(S)){a.hunger=.1;S.food=Math.max(0,S.food-.12)}},
  /* food and water from the packs, in small portions on the way; the land gives a little */
  feed(S,p,C,dt){const L=[p,...C],i=Folk.idx(p),need=L.length;if(!p.ship&&Eco.hwd()[i]<=2)this.water(S,p);
    for(const q of L){if(q.thirst>.5&&S.water>0){const k=Math.min(S.water,q.thirst-.1);S.water-=k;q.thirst-=k}if(q.hunger>.55&&S.food>0){const k=Math.min(S.food,q.hunger-.2);S.food-=k;q.hunger-=k}if(q.warmth<.45)q.warmth=.45;if(q.bleed>0)q.bleed=Math.max(0,q.bleed-dt*.02)}
    if(p.ship){S.water=Math.max(S.water,1);return}
    if(!S.water&&!S.dry&&L.some(q=>q.thirst>.62)&&S.st==='road'){S.dry=1;S.dryT=W.time}
    if(S.food<need*1.6)S.food+=((Env.F[i]*.04+Env.B[i]*.012)*.12+(/desert|peak|ice|snow|lava|rock/.test(HAB[Env.hk[i]]||'')?.12:.55)/DAY)*dt*Math.min(6,need);   /* roots, berries, snares, what a farm on the road sells */
    /* nothing left: the weakest is left behind, and goes free */
    if(S.food<=.01){const w=C.filter(q=>q.hunger>.93).sort((a,b)=>a.hp-b.hp)[0];if(w&&!S.esc){this.log(S,'left '+w.name+' behind on the road');this.free(w,'Was left behind on the road, and was free')}}},
  /* the chain: everybody walks where the horse walked */
  line(S,p,C,dt){if(S.st==='sea')return;const T=S.trail;if(!S.esc){const l=T[0];if(!l||Math.hypot(l[0]-p.x,l[1]-p.y)>.22)T.unshift([p.x,p.y]);let s=0,m=Math.max(16,(S.up?SLV.FIRST:SLV.FOOT)+SLV.GAP*(C.length+3)),k=1;for(;k<T.length&&s<m;k++)s+=Math.hypot(T[k][0]-T[k-1][0],T[k][1]-T[k-1][1]);T.length=Math.min(T.length,k+1)}
    if(!C.length)return;const camp=S.st==='camp'&&!S.up;let i=0,k=0,s=0,px=p.x,py=p.y,seg=T.length?Math.hypot(T[0][0]-p.x,T[0][1]-p.y):0,ax=p.x,ay=p.y,bx=T[0]?T[0][0]:p.x,by=T[0]?T[0][1]:p.y;
    for(const q of C){if(q.chain.run)continue;let x,y;if(S.esc){x=q.x;y=q.y;if(q.chain.back){x=p.x+(q.x-p.x)*.55;y=p.y+(q.y-p.y)*.55;if(Math.hypot(q.x-p.x,q.y-p.y)<1.3){x=q.x;y=q.y}}}
      else if(camp){const a=1.9+(i+.5)/Math.max(3,C.length)*3.6,r=1.35+(i%2)*.32;x=S.cx+Math.cos(a)*r;y=S.cy+Math.sin(a)*r;if(Folk.ok(x,y)&&Eco.Wet[(y|0)*W.N+(x|0)]){x=S.cx+Math.cos(a)*.95;y=S.cy+Math.sin(a)*.95}if(!Folk.ok(x,y)){x=q.x;y=q.y}}
      else{const d=(S.up?SLV.FIRST:SLV.FOOT)+SLV.GAP*i;while(s+seg<d&&k<T.length-1){s+=seg;ax=bx;ay=by;k++;bx=T[k][0];by=T[k][1];seg=Math.hypot(bx-ax,by-ay)}const u=seg>0?Math.min(1,(d-s)/seg):0;x=ax+(bx-ax)*u;y=ay+(by-ay)*u;if(s+seg<d&&i>0){/* the way is still short: stand where you are */if(Math.hypot(q.x-x,q.y-y)<SLV.GAP*(i+1)+1.4){x=q.x;y=q.y}}}
      i++;const dx=x-q.x,dy=y-q.y,d=Math.hypot(dx,dy);q.inside=0;q.path=null;q.xw=null;if(q.state!=='sleep'&&q.state!=='chained')Folk.set(q,'chained');if(d>.05&&(q.state!=='sleep'||d>.6)){if(q.state==='sleep')Folk.set(q,'chained');const v=(d>3?1.9:d>.9?1.25:p.moving?1.02:.7)*dt,h=Math.min(d,v);q.x+=dx/d*h;q.y+=dy/d*h;q.moving=1;q.anim+=h*7;if(Math.abs(dx-dy)>.02)q.face=dx-dy<0?1:-1;q.mvT=W.time}else if(W.time-(q.mvT||0)>.25)q.moving=0;q.tx=q.x;q.ty=q.y}},
  /* ---------- at a people ---------- */
  deal(S,p,t,C){const sp=this.speaks(S,t.lang),pay=[];S.peoples[t.id]=(S.peoples[t.id]||0)+1;(S.seen||(S.seen={}))[t.id]=W.time;this.learn(S,t.lang,.22);let bought=[],sold=[],red=[];
    /* their own people, on his chain: they buy them back, or take them back */
    const own=C.filter(q=>q.chain.from===t.id);for(const q of own){const c=1.5+this.worth(q)*.5;if((t.treasury||0)>=c){t.treasury-=c;S.gold+=c}else if(t.store>t.members.size*.7){const f=Math.min(4,t.store*.05);t.store-=f;S.food+=f}this.stats.redeemed++;red.push(q);q.chain=null;this.joinTo(q,t);Marks.give(q,'freed');Folk.note(q,'Was bought back by the people of '+t.camp.name)}
    if(red.length){this.chain(S);Folk.event(t,'The people of '+t.camp.name+' bought '+red.map(q=>q.name).join(' and ')+' back from '+S.name+', the '+this.title(p)+'.','life')}
    const ok=this.buys(t);if(ok)t.slaveT=W.time;   /* where he is welcome they know now what a captive is worth */
    if(ok){/* the captives of their wars */const V=Folk.member(t,q=>q.thrall&&!q.thrall.sold&&q.thrall.from!==t.id&&!q.jail&&Doings.free(q)).sort((a,b)=>this.worth(b)-this.worth(a));for(const q of V){const c=this.worth(q)*.62;if(S.C.length>=SLV.CAP||S.gold<c+1.5||bought.length>=3)break;S.gold-=c;t.treasury=(t.treasury||0)+c;this.take(S,q,'bought');bought.push(q);Statecraft.mem(t,'commons',-.5)}
      /* the condemned out of their gaol */for(const q of Folk.member(t,q=>q.jail&&q.age>=16&&!q.thrall&&q.id!==t.chief)){const c=this.worth(q)*.45;if(this.C2(S)>=SLV.CAP||S.gold<c+1.5)break;S.gold-=c;t.treasury=(t.treasury||0)+c;const f=q.jail.for;q.jail=null;this.take(S,q,'bought');bought.push(q);Folk.note(q,'The people of '+t.camp.name+' sold their prisoner'+(f?', guilty of '+f:''))}
      /* in a famine: some who have nobody go with him for bread */if(t.store<t.members.size*.35&&S.food>4&&t.members.size>12){const n0=bought.length;for(const q of Folk.member(t,q=>q.hunger>.6&&q.age>=15&&q.age<50&&!q.thrall&&!q.sol&&!q.partner&&!q.kids.some(k=>{const c=Folk.byId.get(k);return c&&!c.dead&&c.age<14})&&Doings.free(q)&&q.id!==t.chief&&q.id!==t.shaman).slice(0,2)){if(this.C2(S)>=SLV.CAP||S.food<4)break;S.food-=2.2;t.store+=2.2;this.take(S,q,'bought');bought.push(q);Folk.note(q,'Went with '+S.name+' for bread, in the famine of '+t.camp.name)}if(bought.length>n0)Folk.event(t,'In the hunger of '+t.camp.name+' '+bought.slice(n0).map(q=>q.name).join(' and ')+' went with '+S.name+' the slave master, for bread.','dark')}
      /* and his to them */const B=this.buyers(t);let w=this.want(t)+(bought.length?0:0);const L=this.chain(S).filter(q=>!bought.includes(q)&&q.chain.from!==t.id).sort((a,b)=>this.worth(b,S,t)-this.worth(a,S,t));
      for(const q of L){if(w<=0)break;const c=Math.round(this.worth(q,S,t)*10)/10,b=B.filter(b=>b.purse>=c).sort((a,b)=>(a.n||0)-(b.n||0)||b.purse-a.purse)[0];if(!b)continue;b.n=(b.n||0)+1;b.purse-=c;let got=c;if(b.rul){const g=Math.min(t.treasury||0,c);t.treasury=(t.treasury||0)-g;if(c-g>.01){const f=(c-g)*5;t.store=Math.max(0,t.store-f);const k=Math.min(f,(this.C2(S)+2)*2.6-S.food);S.food+=Math.max(0,k);got=g+Math.max(0,f-Math.max(0,k))*.12}}else b.b.hh.w=Math.max(0,b.b.hh.w-c/2);S.gold+=got;w--;this.sell(S,q,t,b,c);sold.push([q,b,c])}}
    this.goods(S,p,t);
    /* bread for the road */const n=this.C2(S)+1,f=Math.max(0,Math.min(n*2.8+1-S.food,t.store*.16,S.gold*5+1.5));if(f>.2){t.store-=f;S.food+=f;const c=Math.min(S.gold,f/5);S.gold-=c;t.treasury=(t.treasury||0)+c}S.water=1.4*n+1;
    if(S.H.length<SLV.HOUNDS&&S.gold>5&&Encounters.dogs(t)){S.gold-=2;t.treasury=(t.treasury||0)+2;S.H.push(this.pup(S.H.length));this.unstow(S,p);this.log(S,'bought a hound at '+t.camp.name)}
    if(sold.length){const by=[...new Set(sold.map(s=>this.lord(t,s[1])))],sum=sold.reduce((a,s)=>a+s[2],0);t.slaveT=W.time;S.sold+=sold.length;const txt=S.name+', the '+this.title(p)+', sold '+(sold.length>3?sold.length+' people':sold.map(s=>s[0].name).join(' and '))+' to '+by.slice(0,2).join(' and ')+' of the '+t.name+' for '+sum.toFixed(0)+' in gold'+(sp<.5?', with signs and fingers':'')+'.';Folk.event(t,txt,'dark');this.log(S,'sold '+sold.map(s=>s[0].name).join(', ')+' at '+t.camp.name);
      if(!this.first){this.first=1;History.add(t,'The first people were sold for gold: '+txt,'dark')}Statecraft.mem(t,'commons',-1);
      for(const[q]of sold){const o=Folk.tribes.get(q.thrall.from);if(o&&o!==t&&Migrate.rel)Migrate.rel(o,t,-8)}}
    if(bought.length)Folk.event(t,S.name+', the '+this.title(p)+', bought '+(bought.length>3?bought.length+' captives':bought.map(q=>q.name).join(' and '))+' from the '+t.name+'.','dark');
    if(!ok&&this.C2(S))Doings.say(t,'slvno',YEAR*2,S.name+', a '+this.title(p)+', offered people for sale at '+t.camp.name+'. No one there would buy.','politics')},
  C2(S){return this.chain(S).length},
  joinTo(q,t){Folk.join(q,t);q.band=0;q.role=q.age<14?'child':'';q.home=0;q.wayto=0;q.held=0;q.inside=0;const o=q.wayp&&Folk.byId.get(q.wayp);if(o&&!o.dead&&o.tribe===t.id&&!o.partner&&!q.partner){q.partner=o.id;o.partner=q.id}q.wayp=0;Folk.roles(t);Folk.dress(q,t);Folk.set(q,'idle',q.x,q.y);Folk.done(q)},
  sell(S,q,t,b,c){const h=q.chain;q.chain=null;this.joinTo(q,t);q.thrall={from:h.from,fn:h.fn||'far lands',at:W.time,by:t.id,sold:1,lord:b.p.id,ln:this.lord(t,b),price:c};this.stats.sold++;Folk.note(q,'Was sold to '+q.thrall.ln+' of the '+t.name);Folk.note(b.p,'Bought '+q.name+' from a '+(this.man(S)?this.title(this.man(S)):'slave master'));if(b.b&&q.age<62)q.home=b.b.id},
  /* like any trader he carries some goods too */
  goods(S,p,t){if(typeof Trade==='undefined'||!Trade.ok(t))return;const K=S.pack;if(K){const w=Trade.short(t,K.k);if(w>.3){const a=Math.min(K.a,w),v=a*TRADE_VAL[K.k]*.5*(.7+.3*this.speaks(S,t.lang)),g=Math.min(t.treasury||0,v);Trade.add(t,K.k,a);t.treasury=(t.treasury||0)-g;S.gold+=g;if(g<v){const f=Math.min(t.store*.05,(v-g)*3);t.store-=f;S.food+=f}K.a-=a;if(K.a<.2)S.pack=null}}
    if(!S.pack){let b='',bv=.8;for(const k in TRADE_VAL){if(k==='food')continue;const s=Trade.surplus(t,k);if(s>bv){bv=s;b=k}}if(b){const a=Math.min(3.5,bv*.5),c=Math.min(S.gold*.3,a*TRADE_VAL[b]*.22);if(c>.05||a<1){Trade.add(t,b,-a);S.gold-=c;t.treasury=(t.treasury||0)+c;S.pack={k:b,a}}}}},
  /* ---------- over the sea ---------- */
  embark(S,p,C,h,G){S.seaT=W.time+DAY*1.5;const o=Folk.tribes.get(G.to),n=C.length,no=()=>{S.goal=null;S.last=h.id;S.lastT=W.time};if(!o)return no();const P=this.port(S,p,o,n);if(!P||P.h!==h)return no();const K=Sea.K(P.s),fare=2+n*.4;if(S.gold<1.5)return no();const crew=Sea.hands(h,Folk.member(h),K.crew[0],{any:1});if(crew.length<K.crew[0])return no();
    const g=Sea.gateOf(o)||Sea.beach(P.m[0],P.m[1],9);if(!g)return no();const f=Math.min(S.gold,fare);S.gold-=f;h.treasury=(h.treasury||0)+f;this.learn(S,h.lang,.1);S.st='sea';S.at=W.time;Sea.send(h,P.s,{kind:'slaver',S:S.id,to:o.id,x:P.m[0],y:P.m[1],g,days:3,stage:'out'},crew,[p,...C]);G.via=0;S.ship=P.s.id;this.stats.sea++;this.log(S,'took ship on the '+P.s.name+' for '+o.camp.name);
    Folk.event2(h,o,S.name+', the '+this.title(p)+', went aboard the '+P.s.name+' of the '+h.name+(n?' with '+n+' on the chain':'')+', bound for '+o.camp.name+'.','sea')},
  atSea(S,p,C){S.st='sea';if(p.aboard){if(S.H.some(h=>h.id)||S.hs)this.stow(S);S.up=0}else{p.ride=0;S.up=0}for(const q of C){if(q.warmth<.5)q.warmth=.5;if(!q.ship&&p.aboard){q.ship=p.ship;const s=Sea.get(p.ship);if(s){if(!s.pass.includes(q.id))s.pass.push(q.id);Sea.board(q,s)}}}S.trail=[[p.x,p.y]]},
  land(t,s,J){const S=this.get(J.S),L=s.pass.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.ship===s.id),g=J.g||Sea.beach(s.x,s.y,9);if(!g)return false;for(const q of L){Sea.release(q,g[0]+(Math.random()-.5)*.5,g[1]+(Math.random()-.5)*.5);if(!Folk.ok(q.x,q.y)){q.x=q.tx=g[0];q.y=q.ty=g[1]}}s.pass=[];if(S){S.trail=[[g[0],g[1]]];S.st='road';S.at=W.time;S.up=1;const p=this.man(S);if(p)this.unstow(S,p);S.goal=S.goal&&{k:S.goal.k,to:S.goal.to,at:W.time};this.log(S,'came ashore')}return true},
  /* ---------- carrying someone off ---------- */
  seize(S,p,C,dt){const q=Folk.byId.get(S.prey),dT=W.time-S.at,end=(w,why)=>{if(why)S.fail=why;S.prey=null;S.st='road';S.at=W.time;S.preyT=W.time+DAY*(w||.25);for(const a of this.dogs(S))a.slp=0;if(q)q.held=0};if(!q||q.dead||q.chain||q.inside||q.ship||q.war||dT>DAY*.9)return end(0,q?['dead','chain','inside','ship','war'].filter(k=>q[k]).join()||'too long':'gone');const t=Folk.tribes.get(q.tribe),d=Math.hypot(q.x-p.x,q.y-p.y);
    /* who can see it */
    let see=0,ad=0;if((S.wT=(S.wT||0)-dt)<=0){S.wT=.6;Folk.near(q,7.5,o=>{if(o===q||o===p||o.dead||o.chain||o.inside||o.state==='sleep'||o.age<10||o.slv)return;see++;if(o.age>=15&&o.age<60&&Math.hypot(o.x-q.x,o.y-q.y)<4.2)ad++});S.see=see;S.ad=ad}
    /* not alone any more, or too near home: he waits at a distance for a better moment, for a while */
    const dc=t?Math.hypot(q.x-t.camp.x,q.y-t.camp.y):99;if(S.ph<3&&(S.ad>(S.ph?4:dc>8.5?2:1)||dc<(S.ph?4.5:6))){if(d>15)return end(.04,'not alone');if(d<4&&t&&S.ad>1&&S.ph){this.alarm(S,t,null);return end(.3,'seen by '+S.ad)}if(S.ph)S.ph=0;S.lurk=(S.lurk||0)+dt;if(S.lurk>DAY*.22)return end(.15,'never alone');if(d<10){const a=Math.atan2(p.y-q.y,p.x-q.x),x=q.x+Math.cos(a)*10,y=q.y+Math.sin(a)*10;if(d<7&&Folk.ok(x,y))this.go(S,p,x,y,0);else this.stand(p);return}}
    if(S.ph===0){this.go(S,p,q.x,q.y,d>9&&!C.length?1:0);if(d<4.2){/* a friendly word in their own tongue, or a rush */S.ph=1;S.pT2=W.time;const l=t?t.lang:(Folk.bands.get(q.band)||{}).lang,k=this.speaks(S,l);S.lure=Math.random()<.2+k*.55+(q.hunger>.5?.2:0)+(q.age<14?.15:0)?1:0;if(!S.lure){const h=t?t.camp:null,a=Math.atan2(q.y-p.y,q.x-p.x);let x=h?h.x:q.x+Math.cos(a)*9,y=h?h.y:q.y+Math.sin(a)*9;Folk.set(q,'flee',cl(x,2,W.N-3),cl(y,2,W.N-3),1);q.fleeWhy='dread';for(const a of this.dogs(S))a.slp=q.id}}return}
    if(S.ph===1){if(S.lure||q.held>W.time-1.2){q.held=W.time;if(q.state!=='held'){Folk.set(q,'held',q.x,q.y);q.path=null}q.tx=q.x;q.ty=q.y;q.moving=0}if(d<1.15){q.held=W.time;S.ph=2;S.pT2=W.time;return}this.go(S,p,q.x,q.y,S.lure?0:1);if(!S.lure&&!this.dogs(S).length&&W.time-S.pT2>14)return end(0,'too fast');return}
    q.held=W.time;q.tx=q.x;q.ty=q.y;q.moving=0;if(q.state!=='held')Folk.set(q,'held',q.x,q.y);
    if(S.ph===2){this.face(p,q.x,q.y);if(S.up){this.off_(S,p);S.pT2=W.time;return}if(p.state!=='slhold')Folk.set(p,'slhold',p.x,p.y);if(W.time-S.pT2>2.2){S.ph=3;const seen=S.see>0;if(t){t.slvT=W.time;S.ban[t.id]=W.time+YEAR*(seen?2.5:1)}const nm=q.name,kid=q.age<14;this.take(S,q,'taken');
        if(t){(S.miss||(S.miss=[])).push({t:t.id,q:q.id,nm,at:W.time+(seen?0:DAY*(.4+Math.random()*.6)),seen});if(!seen&&Math.random()<.35)S.miss.pop()}else Chronicle.add(null,S.name+', the '+this.title(p)+', carried off '+nm+', who had no people.','dark',{x:p.x,y:p.y,imp:2});end(seen?1.5+Math.random()*2:.15+Math.random()*1.6)}}},
  /* ---------- those who come after him ---------- */
  alarm(S,t,M){S.ban[t.id]=Math.max(S.ban[t.id]||0,W.time+YEAR*2);const p=this.man(S);if(!p||S.hunt)return;const nm=M?M.map(m=>m.nm).join(' and '):'';if(M)for(const m of M){const q=Folk.byId.get(m.q);if(!q||!q.chain)return}
    const kin=q=>M&&M.some(m=>q.kids.includes(m.q)||(Folk.byId.get(m.q)||{}).mother===q.id||(Folk.byId.get(m.q)||{}).father===q.id||(Folk.byId.get(m.q)||{chain:{}}).chain?.pt===q.id),far=this.dist(p,t);
    const L=far<46&&Way.joined(p.x,p.y,t.camp.x,t.camp.y)&&!War.of(t).length?Folk.member(t,q=>Doings.free(q)&&!q.thrall&&!q.crew&&q.age>=17&&q.age<54&&q.hp>.65&&!(q.preg>0)&&!q.sick&&q.id!==t.chief&&q.hunger<.7&&!(q.sol&&q.away)).sort((a,b)=>(kin(b)?2:0)+(b.sol?1:0)+(b.trait.brave||.5)+(b.role==='hunter'?.4:0)-(kin(a)?2:0)-(a.sol?1:0)-(a.trait.brave||.5)-(a.role==='hunter'?.4:0)).slice(0,Math.min(5,2+Math.floor(t.members.size/14))):[];
    if(M)Folk.event(t,(M.some(m=>m.seen)?'They saw it: ':'')+S.name+', the slave master, carried off '+nm+' near '+t.camp.name+'.'+(L.length>=2?' '+L[0].name+' and '+(L.length-1)+' more went after him.':''),'dark');
    if(L.length<2)return;S.hunt={t:t.id,L:L.map(q=>q.id),at:W.time,M:M?M.map(m=>m.q):[]};for(const q of L){Folk.drop(q);q.carry=0;q.resc=S.id;q.inside=0;Folk.done(q);q.commit=0}},
  party(S){return S.hunt?S.hunt.L.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.resc===S.id):[]},
  chased(S,p,C){const H=S.hunt,L=this.party(S);if(!L.length||W.time-H.at>DAY*1.7){this.calm(S);return false}const near=L.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<4.5),d=Math.min(...L.map(q=>Math.hypot(q.x-p.x,q.y-p.y)));
    if(d<1.7&&near.length>=Math.min(2,L.length)){this.clash(S,p,C,near,L);return true}
    if(d<10&&S.up){if(S.st==='seize'){S.prey=null;S.st='road'}/* away from them */const n=L.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(!S.fl||W.time-S.flT>4){const a0=Math.atan2(p.y-n.y,p.x-n.x);S.fl=null;for(let k=0;k<9&&!S.fl;k++){const a=a0+(k%2?1:-1)*Math.ceil(k/2)*.4,x=p.x+Math.cos(a)*13,y=p.y+Math.sin(a)*13;if(x>3&&y>3&&x<W.N-3&&y<W.N-3&&Folk.ok(x,y)&&Way.joined(p.x,p.y,x,y))S.fl=[x,y]}S.flT=W.time}if(S.fl){this.go(S,p,S.fl[0],S.fl[1],1);return true}}
    return false},
  clash(S,p,C,near,L){const t=Folk.tribes.get(S.hunt.t),D=this.dogs(S),str=q=>(q.hp*(.55+(q.trait.brave||.5)*.4+(q.skill.hunt||0)*.4+(q.sol?.45:0))),a=near.reduce((s,q)=>s+str(q),0),b=(1.15*p.hp+D.length*.5)*(.8+Math.random()*.5),win=a*(.75+Math.random()*.5)>b;this.stats.rescues++;
    if(win){/* he cuts the chain and rides for his life, or does not get away */const n=C.length,dead=Math.random()<.22,own=C.filter(q=>q.chain.from===t.id);for(const q of C)this.free(q,'Was freed by the '+t.name,q.chain.from&&Folk.tribes.has(q.chain.from)?null:t);this.stats.saved+=n;Folk.event(t,(near[0].name+' and '+(near.length>2?near.length-1+' others':near[1]?near[1].name:'no one else')+' of the '+t.name)+' caught up with '+S.name+', the slave master'+(n?', and opened the chain: '+n+(n>1?' people are':' is')+' free':'')+'.'+(dead?' He did not live to see it.':' He rode for his life.'),'fame');for(const q of near){q.fame=Math.min(1,(q.fame||0)+.12);Folk.note(q,'Freed '+(n?n+' from the chain':'the road')+' of '+S.name+', the slave master')}
      this.calm(S);S.esc=null;if(dead){Folk.die(p,'killed in a fight with humans');return}p.hp=Math.max(.3,p.hp-.3);S.ban[t.id]=W.time+YEAR*4;S.goal=null;S.st='road';S.gold*=.5}
    else{for(const q of near)if(Math.random()<.6)q.hp=Math.max(.2,q.hp-.12-Math.random()*.22);p.hp=Math.max(.3,p.hp-.12);this.calm(S);S.ban[t.id]=W.time+YEAR*3;Folk.event(t,near[0].name+' of the '+t.name+' caught up with '+S.name+', the slave master, but he and his hounds drove them back.','dark')}},
  /* every two seconds: the missed, the laws of the land, beasts, hounds that are lost */
  watch(S,p,C){if(S.miss&&S.miss.length){const M=S.miss.filter(m=>W.time>=m.at);if(M.length){S.miss=S.miss.filter(m=>!M.includes(m));const t=Folk.tribes.get(M[0].t);if(t)this.alarm(S,t,M.filter(m=>m.t===M[0].t))}}
    const n0=S.H.length;S.H=S.H.filter(h=>{if(!h.id)return true;const a=Eco.byId.get(h.id);return a&&!a.dead});if(S.H.length<n0)this.log(S,'lost a hound');
    if(S.H.some(h=>!h.id))this.unstow(S,p);if(S.hs&&!Eco.byId.get(S.hs))S.hs=0;
    if(C.length&&!S.hunt&&!(S.lawT>W.time))for(const t of Folk.tribes.values())if((t.laws||[]).includes('no_bondage')&&t.camp&&this.dist(p,t)<8.5&&t.members.size>=10){S.lawT=W.time+DAY*2;if(Math.random()<.45){this.alarm(S,t,null);if(S.hunt)Folk.event(t,S.name+', the slave master, came through the land of the '+t.name+' with '+C.length+' on the chain. No one is owned there: they went out to stop him.','justice')}break}
    /* wolves do not come near the hounds */const th=Folk.danger(p);if(th&&this.dogs(S).length&&th.sp&&th.sp.mass<9&&th.hp!=null)Eco.flee(th,p);
    /* the hounds bring a hare now and then */if(S.food<(C.length+1)*1.2&&S.st==='road'&&!S.esc&&!S.game){let b=null,bd=1e9;Eco.near(p,9,(a,d2)=>{if(!a.dead&&!a.owner&&!a.fam&&!a.sp.fly&&PREY[a.spId]&&a.sp.mass<=1.2&&d2<bd){bd=d2;b=a}});if(b&&Math.random()<.4)S.game={id:b.id,at:W.time}}
    if(S.game&&W.time-S.game.at>9)S.game=null;
    /* grown rich and old: he settles */if(p.age>56&&!C.length&&S.gold>40&&S.st==='deal'){const t=Folk.tribes.get(S.with);if(t&&this.buys(t)){t.treasury=(t.treasury||0)+S.gold*.5;this.fallen(S,'gave up the trade');this.joinTo(p,t);Folk.event(t,p.name+', who had dealt in people for years, sold the horse and settled at '+t.camp.name+'.','life')}}},
  /* ---------- a break for freedom, from him and from no one else ---------- */
  bolt(S,p,C){const A=C.filter(q=>q.age>=9&&q.hp>.35&&q.energy>.12);if(!A.length)return false;const all=A.length>=3&&Math.random()<.3,n=all?A.length:1+Math.floor(Math.random()*Math.min(3,A.length*.5+.5)),L=A.sort((a,b)=>(b.trait.brave||.5)+(b.trait.spirit||.5)-(a.trait.brave||.5)-(a.trait.spirit||.5)+(Math.random()-.5)*.6).slice(0,n);
    S.esc={L:L.map(q=>q.id),at:W.time,cmd:0,all,ax:p.x,ay:p.y,night:p.state==='sleep'?1:0,got:0};this.stats.flights++;this.stats.ran+=L.length;L.forEach((q,i)=>{const c=q.chain;c.run=1;c.held=0;c.back=0;const a0=Math.atan2(q.y-p.y,q.x-p.x);let s=null;for(let k=0;k<10&&!s;k++){const a=a0+(Math.random()-.5)*(1.2+k*.3)+(i%2?.35:-.35),r=15+Math.random()*7,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;if(x>3&&y>3&&x<W.N-3&&y<W.N-3&&Folk.ok(x,y)&&Way.joined(q.x,q.y,x,y))s=[x,y]}s=s||[q.x+Math.cos(a0)*4,q.y+Math.sin(a0)*4];q.held=0;Folk.set(q,'bolt',s[0],s[1],1);Psyche.of(q);Psyche.feel(q,'fear',.3)});
    if(all&&L.length>=3){p.hp=Math.max(.35,p.hp-.08);Chronicle.add(null,'Those on the chain of '+S.name+' the slave master rose against him, all '+L.length+' at once.','dark',{x:p.x,y:p.y,imp:2})}this.log(S,(all?'all ':'')+L.length+' broke away');return true},
  flight(S,p,C,dt){const E=S.esc,dT=W.time-E.at,R=E.L.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.chain&&q.chain.s===S.id),run=R.filter(q=>q.chain.run),D=this.dogs(S),loose=run.filter(q=>!q.chain.held);
    if(!E.cmd){if(dT<(E.night?2.6:.9)){if(!E.night)this.stand(p);return}E.cmd=1;E.cT=W.time;this.face(p,run[0]?run[0].x:p.x,run[0]?run[0].y:p.y);if(!S.up)this.whip(S,p,run[0]);else S.cry=W.time;return}
    /* the hounds: each to the nearest one still running */
    for(const a of D){let q=a.slp&&Folk.byId.get(a.slp);if(q&&q.chain&&q.chain.run&&!q.chain.held&&loose.includes(q))continue;const O=D.filter(b=>b!==a).map(b=>b.slp);q=loose.filter(z=>!O.includes(z.id)).concat(loose).sort((u,v)=>(O.includes(u.id)?40:0)-(O.includes(v.id)?40:0)+Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y))[0];if(q)a.slp=q.id;else if(!a.slp||!(Folk.byId.get(a.slp)||{chain:{}}).chain?.held)a.slp=0}
    for(const q of run){const c=q.chain;if(c.held&&dT>DAY*2){/* water or rock between them: he never got there, and in the end the hounds let go */S.C=S.C.filter(i=>i!==q.id);for(const a of D)if(a.slp===q.id)a.slp=0;this.free(q,'Got away from '+S.name+', where he could not follow');E.away=(E.away||0)+1;continue}if(c.held){q.tx=q.x;q.ty=q.y;q.moving=0;q.path=null;if(q.state!=='held')Folk.set(q,'held',q.x,q.y);continue}if(q.state!=='bolt'||!q.moving&&q.stT>1.5&&Math.hypot(q.tx-q.x,q.ty-q.y)<.6){const s=Doings.spot(q.x+(q.x-p.x)*.8,q.y+(q.y-p.y)*.8,1,5);if(s)Folk.set(q,'bolt',s[0],s[1],1)}
      /* no hound left, and far enough: free */const d=Math.hypot(q.x-p.x,q.y-p.y);if(!D.length&&d>13||dT>DAY*1.3||d>40){S.C=S.C.filter(i=>i!==q.id);this.free(q,'Broke the chain of '+S.name+' and got away');E.away=(E.away||0)+1;continue}}
    /* he rides to those the hounds hold */
    const h=run.filter(q=>q.chain&&q.chain.held).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(h){const d=Math.hypot(h.x-p.x,h.y-p.y);if(d<1.3){h.chain.run=0;h.chain.held=0;h.chain.back=1;E.got++;this.stats.caught++;for(const a of D)if(a.slp===h.id)a.slp=0;h.energy=Math.min(h.energy,.5);Folk.set(h,'chained');Folk.note(h,'Broke away from '+S.name+', and was caught by the hounds')}else{if(!S.up&&S.hs&&d>3){this.on_(S,p);return}this.go(S,p,h.x,h.y,1)}return}
    if(run.some(q=>q.chain)){/* after the nearest */if(!S.up&&S.hs){this.on_(S,p);return}const q=loose.find(q=>q.chain);if(q)this.go(S,p,q.x,q.y,1);return}
    /* back to the others */
    const back=C.some(q=>q.chain&&!q.chain.back&&!q.chain.run),d=Math.hypot(p.x-E.ax,p.y-E.ay);if(back&&d>.9&&dT<DAY*2.2){this.go(S,p,E.ax,E.ay,0);return}
    if(E.got||E.away)Chronicle.add(null,(E.away?E.away+' of those '+S.name+' the slave master led got away'+(E.got?'; the hounds caught '+(E.got===1?'one':E.got):'')+'.':E.got+(E.got===1?' who had':' who had')+' broken away from '+S.name+' the slave master '+(E.got===1?'was':'were')+' run down by his hounds.'),'dark',{x:p.x,y:p.y,imp:1});
    for(const q of C)if(q.chain)q.chain.back=0;S.esc=null;S.trail=[[p.x,p.y],...C.map(q=>[q.x,q.y])];S.escT=W.time+DAY*(4+Math.random()*7);if(!S.up&&S.st==='camp'){S.at=W.time-9}else S.st='road'},
  /* how a hound runs: over whatever ground people can cross (they go with people), leaning into its turns; its way round
     an obstacle is looked for as for people. Returns true when it is there */
  pace(a,dt,x,y,v,near){let d=Math.hypot(x-a.x,y-a.y);if(d<(near||.25)){a.moving=0;a.v=0;a.wy=null;return true}
    if(a.wy&&(a.wy.length===0||Math.hypot(a.wyx-x,a.wyy-y)>2.5))a.wy=null;let tx=x,ty=y;if(a.wy){while(a.wy.length>1&&Math.hypot(a.wy[0][0]-a.x,a.wy[0][1]-a.y)<.6)a.wy.shift();[tx,ty]=a.wy[0];if(Math.hypot(tx-a.x,ty-a.y)<.5)a.wy=null}
    if(W.time-(a.mvA||-9)>.6)a.v=v*.25;a.v=a.v<v?Math.min(v,(a.v||0)+dt*4.5):Math.max(v,a.v-dt*7);const i=Eco.idx(a),h=HAB[Env.hk[i]];let sp=a.v*(h==='mountain'?.75:h==='snow'?.85:1);a.wade=Eco.Wet&&Eco.Wet[i]?1:0;if(a.wade)sp*=.6;
    let g=Math.atan2(ty-a.y,tx-a.x);if(a.mh!=null&&W.time-(a.mvA||-9)<.5+dt&&d>.7){const da=Math.atan2(Math.sin(g-a.mh),Math.cos(g-a.mh)),r=(7+3/Math.max(.4,a.v))*dt;if(Math.abs(da)<2.6)g=a.mh+Math.max(-r,Math.min(r,da))}
    const st=Math.min(d,sp*dt);for(const o of[0,.5,-.5,1.1,-1.1,1.8,-1.8]){const nx=a.x+Math.cos(g+o)*st,ny=a.y+Math.sin(g+o)*st;if(!Eco.walkable(nx,ny,HUMAN,i,1)||Eco.Deep&&Eco.Deep[(ny|0)*W.N+(nx|0)]&&!Eco.Deep[i])continue;const u=(nx-ny)-(a.x-a.y);if(Math.abs(u)>st*.25)a.face=u>0?1:-1;a.x=nx;a.y=ny;a.anim=(a.anim||0)+st*5;a.mh=g+o;a.mvA=W.time;a.moving=1;a.run=a.v>1.9?1:0;a.run2=a.v>1.35?1:0;a.bk=o>1||o<-1?(a.bk||0)+dt:0;if(a.bk<.8)return false;break}
    a.bk=0;if(!(a.wyT>W.time)){a.wyT=W.time+2;const P=d>=6?Way.plan(a,'slhound',x,y):Folk.path(a,x,y);if(P&&P.length){a.wy=P.map(q=>[q[0],q[1]]);a.wyx=x;a.wyy=y}}return false},
  /* ---------- a hound's day (Eco.act) ---------- */
  hound(a,S,dt,wx){const p=this.man(S);if(!p)return;const D=this.dogs(S),i=D.indexOf(a),go=(x,y,v,near)=>this.pace(a,dt,x,y,v,near),face=q=>{const u=(q.x-q.y)-(a.x-a.y);if(Math.abs(u)>.08)a.face=u>0?1:-1};a.hunger=Math.min(a.hunger,.55);a.thirst=.15;a.energy=1;a.stamina=1;a.sick=0;a.bleed=0;if(a.hp<1)a.hp=Math.min(1,a.hp+dt/DAY*.3);if(a.state==='flee'||a.state==='down')a.state='idle';
    const q=a.slp&&Folk.byId.get(a.slp);
    if(q&&!q.dead&&(S.esc&&q.chain&&q.chain.run||S.st==='seize'&&q.id===S.prey)){a.state='manhunt';const d=Math.hypot(q.x-a.x,q.y-a.y),held=q.chain?q.chain.held:q.held>W.time-1.2;if(!held&&d<.75){if(q.chain)q.chain.held=1;q.held=W.time;Folk.set(q,'held',q.x,q.y);q.path=null;q.moving=0;a.lunge=.3;a.gd=W.time;q.hit=.2}if(held||d<.75){if(!q.chain)q.held=W.time;face(q);a.moving=0;a.v=0;a.state='bluff';if(d>1.4)go(q.x+.6,q.y+.2,1.2,.5);else if(Math.random()<dt*.3)a.lunge=.25;return}go(q.x,q.y,2.5,.5);return}a.slp=0;
    if(S.game&&i===0){const b=Eco.byId.get(S.game.id);if(!b||b.dead)S.game=null;else{a.state='manhunt';if(Math.hypot(b.x-a.x,b.y-a.y)<.7){a.lunge=.3;S.food+=(PREY[b.spId]||.3)*1.1;Eco.die(b,'the hounds of '+S.name);const c=Eco.corpses.find(c=>c.of===b.id);if(c)c.meat=Math.min(c.meat,.03);S.game=null}else go(b.x,b.y,2.7,.4);return}}
    const dp=Math.hypot(p.x-a.x,p.y-a.y);
    if(S.st==='camp'&&!S.up){const x=S.cx+(i?1.05:-1.15),y=S.cy+(i?-.75:-.55),t=W.time-S.at;if(!go(x,y,dp>4?1.7:.8,.3)){a.state='follow';return}a.state=t<7?'rest':i?((W.time/9|0)%3===0?'alert':'rest'):'sleep';return}
    if(S.st==='deal'){const x=p.x+(i?.9:-.8),y=p.y+(i?.5:.75);if(!go(x,y,dp>4?1.7:.8,.3)){a.state='follow';return}a.state='rest';return}
    /* on the road: one by the horse, one by the end of the chain */
    const v=p.moving?1:0,dx=p.tx-p.x,dy=p.ty-p.y,dd=Math.hypot(dx,dy)||1,ux=v?dx/dd:a.ux||1,uy=v?dy/dd:a.uy||0;a.ux=ux;a.uy=uy;let x,y;const T=S.trail,n=S.C.length;if(i&&n){const L=Folk.byId.get(S.C[n-1]);x=L.x-ux*.7+uy*.45;y=L.y-uy*.7-ux*.45}else{const sd=i?-1:1;x=p.x+ux*.75-uy*.85*sd;y=p.y+uy*.75+ux*.85*sd}
    if(!Folk.ok(x,y)){x=p.x-ux*.8;y=p.y-uy*.8}let d=Math.hypot(x-a.x,y-a.y);a.state='follow';const e=d>4?2.3:d>1.8?1.6:d>.7?1.15:v?.9:.6;
    /* far behind: along the very way he rode */
    if(d>5&&T.length>4){let k=0,kd=1e9;for(let j=0;j<T.length;j++){const q=Math.hypot(T[j][0]-a.x,T[j][1]-a.y);if(q<kd){kd=q;k=j}}if(kd<4&&k>3){const q=T[Math.max(0,k-4)];x=q[0];y=q[1]}else if(d>34){const q=T[T.length-1];a.x=q[0];a.y=q[1];a.wy=null}}
    go(x,y,e,v?.12:.4)},
  steed(a,S,dt){a.hunger=.2;a.thirst=.2;a.energy=1;a.stamina=1;a.moving=0;a.v=0;a.hp=1;if(a.stT>5+a.id%4){a.stT=0;a.state=a.state==='graze'?'idle':'graze'}},
  /* ---------- the work of the unfree ---------- */
  WORK:/^(build|chop|quarry|reeds|mine|mineGold|dig|digClay|pan|slrest)$/,
  toil(p,t){const pj=t.project&&Settle.byId.get(t.project),go=()=>{p.toil=W.time;this.stats.toil++;return true};
    if((p.toilN=(p.toilN||0)+1)%7===0&&p.energy<.75){Folk.set(p,'slrest',p.x,p.y);p.rk=(p.id+p.toilN)%2;return true}
    if(pj&&!pj.done&&!pj.afar&&Settle.job(p,t))return go();
    for(const m of[Mining.mineOf(t),Mining.goldMine(t)])if(m&&m.shut&&!m.afar){Mining.goDig(p,m);return go()}
    const f=t.fort;if(f&&!f.done&&f.segs&&!(typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id))&&(t.res[FORT_STYLES[f.style].mat]||0)>1){const s=Fort.next(f,p),q=s&&Fort.spot(t,s);if(q){Folk.set(p,'build',q[0]+(Math.random()-.5)*.3,q[1]+(Math.random()-.5)*.2);p.fortW=t.id;p.fortS=f.segs.indexOf(s);p.commit=45;return go()}}
    const h=Settle.of(t).find(b=>!b.done&&!b.abandoned&&!b.afar&&b!==pj&&b.started&&!Settle.missing(b)&&Eco.region(b.x,b.y)===Eco.region(p.x,p.y));if(h&&Settle.workAt(p,h))return go();
    const k=p.id%3;if(k!==1&&Mining.miner(p,t))return go();
    if((t.res.stone||0)<14){const q=Econ.quarry(p,t);if(q){Folk.set(p,'quarry',q[0],q[1]);return go()}}
    if((t.res.wood||0)<12){const tr=Settle.tree(p,t);if(tr){Folk.set(p,'chop',tr.x+(tr.x<p.x?.45:-.45),tr.y+.1);p.tgt=0;p.tree=tr;return go()}}
    return false},
  labours(p,t,c){if(p.age<14||p.age>62||!Doings.free(p)||p.sol||p.carry>0||p.stand||t.moving||t.rising||p.id===t.chief||p.brk)return false;const hr=c.hr;if(hr<5.6||hr>=20.4||c.storm||p.hunger>.62&&t.store>.2||p.thirst>.58||p.energy<.1||p.hp<.4||p.sick>.25||p.warmth<.3||p.preg>.6||Folk.danger(p))return false;if(this.WORK.test(p.state)&&p.stT<(p.commit||6)&&p.commit>0)return true;return this.toil(p,t)},
  /* ---------- once a day ---------- */
  daily(){if(this.off||laws.slavers===0)return;if(!this.next)this.next=W.time+YEAR*(.3+Math.random()*.7);if(W.time>=this.next&&this.list.length<this.max()){if(this.ripe()&&this.come())this.next=W.time+YEAR*(3+Math.random()*4);else this.next=W.time+YEAR*.4}
    for(const p of Folk.list)if(p.thrall&&p.thrall.sold){const l=Folk.byId.get(p.thrall.lord);if(!l||l.dead||l.tribe!==p.tribe){const t=Folk.tribes.get(p.tribe),c=t&&Folk.byId.get(t.chief);if(c&&!c.dead){p.thrall.lord=c.id;p.thrall.ln=this.lord(t,{rul:1,p:c})}}}},
  /* ---------- in words ---------- */
  doing(S){const p=this.man(S),G=S.goal,t=G&&Folk.tribes.get(G.to);if(!p)return'';if(S.esc)return S.esc.cmd?'the hounds are after those who broke away':'some of them are breaking away';if(S.hunt)return'pursued by the '+((Folk.tribes.get(S.hunt.t)||{}).name||'people');if(p.ship)return'at sea';if(S.st==='camp')return p.state==='sleep'?'asleep by the fire, the hounds on watch':'resting by the fire';if(S.st==='deal')return'bargaining at '+((Folk.tribes.get(S.with)||{camp:{}}).camp.name||'a village');if(S.st==='seize')return'following someone who is alone';if(S.dry)return'looking for water';if(!t)return'riding on';return{sell:'on the way to sell people at ',buy:'on the way to buy captives at ',stock:'going for bread to ',trade:'riding to '}[G.k]+t.camp.name+(G.via?' by way of the port of '+((Folk.tribes.get(G.via)||{camp:{}}).camp.name||''):'')},
};
SAVE_MODS.Slavers=[()=>Slavers,'off acc GOV WORK'];
/* ---------- where it meets the others ---------- */
{/* the laws: a people that buys may keep, until a just ruler or a law ends it. The unfree rise and flee from a slave master, not from
    the house they work in (Captives.RISE=1 gives back the old risings) */
 Captives.allowed0=Captives.allowed;Captives.allowed=function(t){if(this.allowed0(t))return true;return!!t.slaveT&&!(t.laws||[]).includes('no_bondage')&&Slavers.buys(t)};
 /* people without a tribe: the master, those on the chain, those on the way home */
 Doings.wilds.unshift((p,c)=>{if(p.slv){const S=Slavers.get(p.slv);if(!S){p.slv=0;p.ride=0;return false}return true}
   if(p.chain){const S=Slavers.get(p.chain.s);if(!S){Slavers.free(p,'The chain was gone');return false}return true}
   if(p.held>W.time-1.5)return true;
   if(!p.wayto)return false;const o=Folk.tribes.get(p.wayto);if(!o||!o.camp||W.time-p.wayT>YEAR||!Way.joined(p.x,p.y,o.camp.x,o.camp.y)){p.wayto=0;return false}if(Folk.danger(p)||p.thirst>.55||p.state==='drink'&&p.thirst>.1||p.state==='seekWater'&&p.thirst>.3||p.hunger>.6||c.night&&p.energy<.5||p.state==='sleep'&&p.energy<.8&&c.night)return false;const d=Math.hypot(o.camp.x-p.x,o.camp.y-p.y);
   if(d<3.4){const nm=p.name,from=p.wayp;Slavers.joinTo(p,o);Folk.note(p,'Came home to '+o.camp.name);Folk.event(o,nm+', who had been carried off, came home to '+o.camp.name+'.','life');for(const q of Folk.member(o))if(q.kids.includes(p.id)||p.kids.includes(q.id)||q.id===p.partner){Psyche.of(q);Psyche.feel(q,'joy',.7)}return true}Folk.set(p,'slhome',o.camp.x+.8,o.camp.y+.8,0);return true});
 Doings.drives.unshift((p,t,c)=>{if(p.slv||p.chain)return false;if(p.held>W.time-1.5){p.moving=0;return true}if(p.resc){const S=Slavers.get(p.resc),m=S&&Slavers.man(S);if(!S||!S.hunt||!m||p.hp<.3){p.resc=0;Folk.done(p);return false}if(p.thirst>.8||p.hunger>.88||p.ship||p.war)return false;if(p.state!=='slresc'||p.stT>2.2)Folk.set(p,'slresc',m.x,m.y,p.energy>.15?1:0);return true}
   if(p.thrall&&t&&!p.war&&!p.ship&&Slavers.labours(p,t,c))return true;return false});
 const FR=Doings.free;Doings.free=function(p){return FR(p)&&!p.resc&&!p.chain&&!p.slv};
 /* they are used to hunger and long days */
 const N=Folk.needs;Folk.needs=function(p,dt){if(!p.thrall&&!p.chain&&!p.slv)return N.call(this,p,dt);const h=p.hunger,e=p.energy;N.call(this,p,dt);if(p.dead)return;if(p.hunger>h)p.hunger=h+(p.hunger-h)*.62;if(p.energy<e)p.energy=e-(e-p.energy)*.5};
 /* the hounds and the horse */
 const D=Eco.decide;Eco.decide=function(a){if(a.slv)return;return D.apply(this,arguments)};
 const A=Eco.act;Eco.act=function(a,dt,wx){if(!a.slv)return A.apply(this,arguments);const S=Slavers.get(a.slv);if(!S){a.slv=0;a.fam=0;return A.apply(this,arguments)}a.stT+=dt;a.moving=0;if(a.hit>0)a.hit-=dt;if(a.lunge>0)a.lunge-=dt;if(a.slh)Slavers.steed(a,S,dt);else Slavers.hound(a,S,dt,wx);if(a.moving){a.vmT=.18;a.vm=1}else{a.vmT=(a.vmT||0)-dt;a.vm=a.vmT>0?1:0}};
 const F=Folk.fair;Folk.fair=function(p,t,b){return b&&b.slv?false:F.apply(this,arguments)};
 /* over the sea: they go ashore, not into the people they come to */
 const R=Sea.run;Sea.run=function(t,s,J,dt){if(J.kind==='slaver'&&J.stage==='out'){if(!s.path&&!(J.stay>0)&&!this.course(s,J.x,J.y)){this.goHome(t,s);return}if(!this.sailOn(s,dt))return;s.v=0;if((J.stay=(J.stay||0)+dt)<3)return;Slavers.land(t,s,J);this.goHome(t,s);return}return R.apply(this,arguments)};
 Lighters.SHORE.slaver=1;
 const B=Sea.boarding;Sea.boarding=function(t,s,dt){const J=s.job;if(J&&J.kind==='slaver'){const L=s.pass.map(i=>Folk.byId.get(i)).filter(q=>q&&!q.dead&&q.ship===s.id),S=Slavers.get(J.S);if(L.some(q=>!q.aboard)&&W.time-s.t0<DAY*1.6){this.carry(s);if(typeof Lighters!=='undefined'&&Lighters.big(s))return B.apply(this,arguments);return}const r=B.apply(this,arguments);if(s.st==='sail'&&(!S||!s.pass.includes(S.p)))this.cancel(t,s);return r}return B.apply(this,arguments)}}
DV.on('worldReset',()=>Slavers.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;if(Slavers.list.length)Slavers.tick(sd);Slavers.acc+=sd;if(Slavers.acc>=DAY){Slavers.acc-=DAY;Slavers.daily()}});

;
