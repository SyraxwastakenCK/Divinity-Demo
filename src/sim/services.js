/* ---- src/sim/services.js ---- */
'use strict';
/* ===== What a town owes its people =====
   Smoke       forges, kilns, foundries and factories foul the air of a place; wind and rain clear it. Bad air makes ill,
               spoils moods, and a great smoke town gets bitter rain (tempests.js).
   The watch   a town of size, or one with thieves, sends men with torches through its lanes at night: they catch
               burglars, wake people when a roof burns, and see things others would rather keep hidden.
   Gardens     a rich, crowded town plants a garden in its middle.
   The homeless  who has no roof freezes, falls ill, steals sooner, and leaves.
   Contentment the whole of it, from nine sides, for every settlement: what is good here, what is missing, and who
               leaves because of it. */
Object.assign(SHELTER,{garden:{name:'Public garden',cat:'hall',cap:0,cost:{stone:6,wood:6},work:46,foot:2.6,light:0,lightY:1,proc:0,fn:'Trees, benches and a fountain in the middle of the town. People come here in the evening for no reason at all.'}});
const SMOKE={smithy:.12,kiln_house:.1,kiln:.08,foundry:.3,furnace:.22,smelter:.22,factory:.5,power_house:.55,tannery:.06,brickworks:.2,charcoal:.12,bakery:.03,station:.1};
const Services={
  acc:0,reset(){this.acc=0},
  smoky(b){if(!b.done||b.abandoned)return 0;const v=SMOKE[b.kind];if(v)return v*(1+((b.lv||1)-1)*.4);return/kiln|furnac|smelt|foundry|factory|forge/.test(b.kind)?.12:0},
  daily(){for(const t of Folk.tribes.values()){const B=Settle.of(t),ppl=Folk.member(t),n=ppl.length;if(!n)continue;const set=/^(village|permanent)$/.test(t.camp.kind);
      let s=0;for(const b of B)s+=this.smoky(b);const wx=Env.wxAt?Env.wxAt(Eco.idx(t.camp)):Env.wx,gr=B.some(b=>b.kind==='garden'&&b.done);s=1-Math.exp(-s*.55);if(gr)s*=.85;t.smog=cl((t.smog||0)+(s-(t.smog||0))*.14-(wx==='storm'?.08:wx==='rain'?.04:0));
      if(t.smog>.35)for(const p of ppl)if(Math.random()<(t.smog-.3)*.02*(p.age<10||p.age>55?2:1)){p.sick=Math.max(p.sick||0,.18);p.smogged=1}
      /* the watch */const want=set&&n>=22&&(t.era||1)>=3&&((t.crime||0)>.12||n>=42||Edicts.on(t,'curfew'))?Math.min(3,1+(n/45|0)+(Edicts.on(t,'curfew')?1:0)+(Polity.mod(t,'guard')>0&&n>=30?1:0)):0;t.watch=(t.watch||[]).filter(id=>{const p=Folk.byId.get(id);return p&&!p.dead&&p.tribe===t.id&&p.age<58&&!p.war&&!p.jail&&!p.olaw&&!p.trip}).slice(0,want);if(t.watch.length<want){const p=ppl.filter(p=>!t.watch.includes(p.id)&&Doings.free(p)&&p.age>=18&&p.age<50&&p.hp>.7&&p.id!==t.chief&&p.id!==t.shaman&&!p.sol&&!(p.preg>0)).sort((a,b)=>b.trait.brave+(b.trait.loyalty||.5)-a.trait.brave-(a.trait.loyalty||.5))[0];if(p){t.watch.push(p.id);Folk.note(p,'Joined the night watch of '+t.camp.name);if(!t.watchT){t.watchT=W.time;Folk.event(t,t.camp.name+' has a night watch now: '+p.name+' walks the lanes with a torch.','civic')}}}
      t.crime=Math.max(0,(t.crime||0)*(.985-.02*t.watch.length));
      /* those without a roof */let hl=0;if(set)for(const p of ppl)if(p.age>=3&&!p.home&&!p.trip&&!p.war&&!p.ship)hl++;t.homeless=hl;if(set&&hl)for(const p of ppl)if(!p.home&&p.age>=8&&Math.random()<.1)Psyche.feel(p,'grief',.06);
      if(gr)for(const p of ppl)if(p.fun!=null&&Math.random()<.4)p.fun=Math.min(1,p.fun+.05);
      this.weigh(t,B,ppl,set)}},
  /* nine sides of a life */
  SIDES:{food:'Food',home:'Homes',health:'Health',air:'Clean air and streets',safety:'Safety',fun:'Joy',faith:'Faith',rule:'Rule',kin:'Love and friends'},
  weigh(t,B,ppl,set){const n=ppl.length,days=Econ.days(t,n),A=ppl.filter(p=>p.age>=10),av=f=>A.length?A.reduce((a,p)=>a+f(p),0)/A.length:.5;const S={food:cl(days/4),home:set?cl(1-(t.homeless||0)/Math.max(1,n)*1.3):.6,health:cl(1-ppl.filter(p=>p.sick>.1||p.hp<.5).length/n*2.2),air:cl(1-(t.urb?t.urb.filth:0)*.7-(t.smog||0)*.7),safety:cl(1-(t.crime||0)*.9-(War.of(t).length?.35:0)-(t.pale?.1:0)-(t.raidT&&W.time-t.raidT<YEAR?.2:0)+((t.watch||[]).length?.08:0)+(t.fort&&t.fort.done?.08:0)),fun:cl(av(p=>p.fun==null?.5:p.fun)),faith:cl(t.faith?.45+(t.faith.dev||0)*.55:.4),rule:cl(t.content==null?.6:t.content),kin:cl(av(p=>(p.partner?.45:0)+Math.min(.55,Object.values(p.bonds||{}).filter(v=>v>.3).length*.14)))};
    const W9={food:2,home:1.3,health:1.3,air:.8,safety:1.2,fun:.9,faith:.6,rule:1,kin:.8};let v=0,w=0;for(const k in S){v+=S[k]*W9[k];w+=W9[k]}v/=w;t.life=t.life||{};t.life.s=S;t.life.v=t.life.v==null?v:t.life.v*.8+v*.2;t.life.low=Object.keys(S).sort((a,b)=>S[a]-S[b])[0];
    const H=t.life.h||(t.life.h=[]);if(!H.length||W.time-H[H.length-1][0]>YEAR*.5){H.push([Math.round(W.time),+t.life.v.toFixed(3)]);if(H.length>120)H.splice(0,2)}
    for(const p of A)if(p.mood&&Math.random()<.3)t.life.v>.6?Psyche.feel(p,'joy',(t.life.v-.6)*.1):Psyche.feel(p,'grief',(.6-t.life.v)*.06)},
  word(v){return v>.8?'a good place to live':v>.66?'people are mostly content':v>.52?'it could be better':v>.38?'people are unhappy':'those who can, leave'},
  html(t){const L=t.life;if(!L||!L.s)return'';return'<div class="lifeb"><b>'+Math.round(L.v*100)+'</b> <span>'+this.word(L.v)+'</span></div><div class="kv">'+Object.keys(this.SIDES).map(k=>'<span>'+this.SIDES[k]+'</span>'+PeopleUI.bar(L.s[k],L.s[k]>.66?'#7fc46b':L.s[k]>.4?'#e0a04a':'#d8553e')).join('')+((t.homeless||0)?'<span>Without a roof</span><b>'+t.homeless+'</b>':'')+((t.smog||0)>.15?'<span>Smoke</span><b>'+(t.smog>.6?'thick':t.smog>.35?'heavy':'light')+'</b>':'')+((t.watch||[]).length?'<span>Night watch</span><b>'+t.watch.map(i=>PeopleUI.who(i)).join(', ')+'</b>':'')+(Edicts.of(t).length?'<span>Edicts</span><b>'+Edicts.of(t).map(k=>'<span title="'+esc(EDICTS[k].text)+'">'+EDICTS[k].name+'</span>').join(', ')+'</b>':'')+'</div>'},
  tick(sd){this.acc+=sd;if(this.acc>=DAY){this.acc=0;this.daily()}},
};
Doings.add('watch',{name:'On the night watch',commit:5,work(p,t){if(!t){Folk.done(p);return}if(p.stT>1&&(p.wchT||0)<W.time){p.wchT=W.time+2;
    Folk.near(p,5,q=>{if(q.olaw&&q.state==='sneak'&&!q.stand){Outlaws.alarm(t,q,Outlaws.get(q.olaw))}else if(q.risen==='dead'&&!p.stand){p.stand=q.id;p.standT=W.time}else if(q.tribe===t.id&&q.state==='tryst'&&Math.random()<.08){Psyche.fame(q,-.05,'gossip')}});
    for(const b of Settle.of(t))if(b.blaze>0&&!b.wAl&&Math.hypot(b.x-p.x,b.y-p.y)<9){b.wAl=1;b.blaze=Math.max(.05,b.blaze-.2);for(const q of Folk.member(t,q=>q.state==='sleep'&&Math.hypot(q.x-b.x,q.y-b.y)<9)){q.inside=0;Folk.done(q)}Doings.say(t,'wfire',YEAR*2,'The watch of '+t.camp.name+' saw the fire first and woke the street.','civic')}}
  if(Folk.arrived(p,.8)||p.stT>14)Folk.done(p)},why:p=>'Someone has to be awake.'});
Doings.drive((p,t,c)=>{if(!t||!t.watch||!c.night||!t.watch.includes(p.id)||p.war||p.stand||!Doings.free(p)||p.hunger>.6||p.thirst>.6||p.hp<.5||p.energy<.12)return false;if(p.state==='watch'&&p.stT<12)return true;const B=Settle.of(t).filter(b=>b.done&&Math.hypot(b.x-t.camp.x,b.y-t.camp.y)<12),b=B.length&&Doings.pick(B),d=b?Settle.door(b):[t.camp.x,t.camp.y];p.inside=0;Folk.set(p,'watch',d[0]+(Math.random()-.5),d[1]+.5+Math.random()*.4);return true});
{const N=Town.need;Town.need=function(t,ppl,mine){const r=N.apply(this,arguments);if(r)return r;if((t.era||1)>=4&&t.camp.kind==='village'&&ppl.length>=38&&!mine.some(b=>b.kind==='garden')&&Econ.days(t)>2.5&&!(t.noSite&&t.noSite.garden&&W.time-t.noSite.garden<YEAR))return{kind:'garden',why:'there is no green left between the houses'};return null};
 const P=Urban.pull;Urban.pull=function(t){const v=P.call(this,t);return t.life?v+(t.life.v-.55)*2.2:v};
 const Z=Town.zone;if(Z)Town.zone=function(k){return k==='garden'?Z.call(this,'well')||Z.call(this,k):Z.apply(this,arguments)}}
Doings.idea((p,t,c)=>{if(!t||c.night||c.hr<16.5||p.age<5||Math.random()>.12)return false;const g=Settle.of(t).find(b=>b.kind==='garden'&&b.done);if(!g)return false;const a=p.id*2.1;Folk.set(p,'chat',g.x+Math.cos(a)*1.5,g.y+.4+Math.abs(Math.sin(a))*1.1);p.commit=12;if(p.fun!=null)p.fun=Math.min(1,p.fun+.12);return true});
DV.on('worldReset',()=>Services.reset());
DV.on('simStep',sd=>{if(W&&Folk.tribes)Services.tick(sd)});
/* Many hands: whoever would only stand about in daylight while a building waits for wood, stone or work goes and helps, as
   long as there is food in the stores. First at the common work, then at their own house. */
{const D=Folk.decide;Folk.decide=function(p){const r=D.apply(this,arguments);if(p.state!=='idle'||p.dead||!p.tribe||p.age<15||p.age>58||p.preg||p.hp<.55||p.sick>.15||p.hunger>.5||p.thirst>.5||p.carry>0||p.war||p.jail||p.brk||p.id===(typeof Avatar!=='undefined'?Avatar.id:0))return r;
  const t=this.tribes.get(p.tribe),c=this.ctx||{},hr=c.hr;if(!t||t.moving||t.rite||t.camp.kind==='camp'||hr<6.5||hr>17.5||c.storm||p.id===t.chief||!Doings.free(p)||Econ.days(t)<1.1||Math.hypot(p.x-t.camp.x,p.y-t.camp.y)>16)return r;
  if(t.handsT==null||W.time-t.handsT>DAY*.12){t.handsT=W.time;t.hands=0}if(t.hands>=Math.max(1,Math.ceil(t.members.size*.08)))return r;
  if(t.project&&Settle.job(p,t)||t.urb&&t.urb.own&&t.urb.own.length&&Urban.job(p,t))t.hands++;return r}}
;
