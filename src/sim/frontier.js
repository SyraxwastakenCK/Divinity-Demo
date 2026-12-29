/* ---- src/sim/frontier.js ---- */
'use strict';
/* ===== Phase 9.7: the frontier =====
   Until now a daughter village was founded when home was full. A council that knows more land can want a place out there for a reason:
     village  room for those who have none        farm    good soil, when bread is short       mine   a vein, when metal is short
     post     a market where the roads cross      woods   timber, when the woods at home are gone     coast  (Sea.colony) over the water
   Towers and forts at the border are the army's (infra.js) and are only counted here. A frontier place is a village like every other: real
   people of the mother town walk there with food, seed and tools, and build with their hands (Folk.spawnTribe, settlement.js); it stays
   under the mother town (Polity.onSplit), may starve, be robbed, taken, left, or grow into a town. The site is only as good as what is
   known of it: with a poor map (Carto) they may end up on worse ground than they hoped.
     o.front  {k, of mother, on, at, why, x,y vein or crossing, v vein id, n0, top, st new|holds|grows|hungry|town, log}
     t.xpl.fr when the council last founded one */
const FRONT_KINDS={
  village:{name:'Frontier village',icon:'house',what:'to find room for those who have none',n:12},
  farm:{name:'Farm settlement',icon:'wheat',what:'to break good soil',n:10},
  mine:{name:'Mining outpost',icon:'pick',what:'to dig for ore',n:10},
  post:{name:'Trading post',icon:'cart',what:'to open a market where the roads meet',n:9},
  woods:{name:'Woodcutters\' settlement',icon:'axe',what:'to cut timber',n:9},
  coast:{name:'Colony over the sea',icon:'boat',what:'to live on a new shore',n:10},
};
const Frontier={
  off:0,acc:0,stats:{made:0,lost:0,town:0},past:[],
  reset(){this.acc=0;this.past=[];for(const k in this.stats)this.stats[k]=0},
  T(id){return Folk.tribes.get(id)},
  of(t){return[...Folk.tribes.values()].filter(o=>o.front&&o.front.of===t.id)},
  cap(t){const n=t.members.size,e=t.era||1;return e<2||n<30?0:(n>=130&&e>=3?3:n>=65&&e>=3?2:1)},
  /* the world has room for only so many peoples */
  full(){return Folk.tribes.size>=Math.max(10,W.N*W.N/420)},
  free(x,y,t,r){for(const o of Folk.tribes.values())if(Math.hypot(o.camp.x-x,o.camp.y-y)<(o===t?r+4:r))return false;return true},
  /* a place to live near a point; what is badly mapped turns out otherwise */
  site(t,x,y,r){const q=Math.max(Carto.v(t,'region'),Carto.v(t,'settle')*.8,GeoKnow.at(t,x,y)>=4?.7:0),w=(1-q)*4;for(let k=0;k<3;k++){const a=Math.random()*6.283,s=Folk.bestSite(x+Math.cos(a)*w*Math.random(),y+Math.sin(a)*w*Math.random(),0,r,t);if(s&&s.s>-1.5&&this.free(s.x,s.y,t,14)&&Eco.region(s.x,s.y)===Eco.region(t.camp.x,t.camp.y))return s}return null},
  options(t){const S=Exped.state(t),c=t.camp,R=Math.min(Explore.range(t),110),L=[],r=t.res||{},d=o=>Math.hypot(o.x-c.x,o.y-c.y),kn=(o,l)=>GeoKnow.at(t,o.x,o.y)>=(l||2),wh=o=>Exped.dir(o.x-c.x,o.y-c.y),add=(k,w,o,why,x)=>{if(w>.3)L.push(Object.assign({k,w:w-d(o)*.004,x:o.x,y:o.y,why},x||{}))};
    if(S.K.smelting){const met=(r.metal||0)/Math.max(1,S.n*.12),near=Geology.list.some(o=>o.found[t.id]&&o.left>0&&(o.k==='copper'||o.k==='tin'||o.k==='iron')&&d(o)<18);if(met<1)for(const o of Geology.list){if(!o.found[t.id]||!(o.left>o.full*.25)||d(o)<18||d(o)>R||o.k==='salt'||!t.knows[DEPOSITS[o.k].need])continue;add('mine',(.5+(1-met)*.5+(near?0:.35)+(o.rich||.5)*.3)*(S.R.includes('greedy')?1.2:1),o,'There is '+DEPOSITS[o.k].name.toLowerCase()+' in the '+wh(o)+', and hardly any metal at '+c.name+'.',{v:o.id})}}
    if(S.days<3||S.crowd>.75)for(const f of Lands.known(t)){if(!/^(valley|mouth|oasis|ford)$/.test(f.k)||d(f)<18||d(f)>R)continue;const s=Folk.ok(f.x,f.y)?Folk.siteScore(f.x,f.y,t):-9;if(s>.2)add('farm',.35+cl((3-S.days)*.3,0,.6)+Math.min(.4,s*.12)+cl(S.crowd-.75),f,Lands.call(t,f).replace(/^the/,'The')+' has better soil than the worn fields of '+c.name+'.',{f:f.id})}
    if(S.crowd>.8){const P=t.prospect&&W.time-t.prospect.at<YEAR*14&&d(t.prospect)>18?t.prospect:null;if(P)add('village',.4+cl((S.crowd-.8)*2.4,0,1.1),P,c.name+' has no room for the young, and '+(P.by||'travellers')+' found land in the '+wh(P)+'.',{pr:1})}
    if(S.era>=3&&S.V('mercantile')>.42){const RT=Routes.of(t).filter(q=>!q.sea&&q.P&&q.P.length>5&&q.len>34);if(RT.length)for(const f of Lands.known(t)){if(!/^(pass|ford|narrows|isthmus|mouth|oasis|bay)$/.test(f.k)||d(f)<20||d(f)>R)continue;let b=null;for(const q of RT)for(let i=0;i<q.P.length;i+=2)if(Math.hypot(q.P[i]/10-f.x,q.P[i+1]/10-f.y)<9){b=q;break}if(b)add('post',.25+S.V('mercantile')*.75+Math.min(.3,RT.length*.06),f,'The traders of '+c.name+' pass '+Lands.call(t,f)+' anyway; whoever sits there earns twice.',{f:f.id,r:b.id})}}
    if(S.era>=2&&(r.wood||0)<S.n*.04&&Sea.wood(c.x,c.y,9)<14)for(const f of Lands.known(t,'forest')){if(d(f)<20||d(f)>R)continue;add('woods',.65+S.V('traditional')*.1,f,'The woods round '+c.name+' are cut, and '+Lands.call(t,f)+' is full of timber.',{f:f.id})}
    return L.sort((a,b)=>b.w-a.w)},
  think(t){const X=Exped.X(t);if(W.time<(X.frN||0)||t.moving||t.front&&t.front.st==='new')return null;X.frN=W.time+DAY*(5+Math.random()*4);const cap=this.cap(t);if(!cap||this.full()||!Polity.settled(t)||War.of(t).length||seasonAt()===3||Econ.days(t)<1.6||W.time-(t.splitAt||0)<YEAR*2||typeof Plague!=='undefined'&&Plague.closed(t))return null;const own=this.of(t).filter(o=>o.front.st!=='town');if(own.length>=cap){X.frW='they have places enough to look after';return null}
    const O=this.options(t);X.frO=O.slice(0,4).map(o=>({k:o.k,w:+o.w.toFixed(2),why:o.why}));for(const o of O.slice(0,3)){if(o.w<.6)break;if(own.some(q=>q.front.k===o.k)&&Math.random()<.7)continue;const s=this.site(t,o.x,o.y,o.k==='mine'?9:7);if(!s){X.frW='nobody found ground to live on there';continue}const r=this.found(t,o,s);if(r)return r;X.frW='nobody would go'}return null},
  /* who goes: households without land or room, young pairs, those who like the unknown, and whoever has the craft for it */
  folk(t,k,n){const L=Folk.member(t),can=p=>p&&!p.dead&&p.tribe===t.id&&!p.trip&&!p.trade&&!p.war&&!p.sol&&!p.jail&&!p.thrall&&!p.ship&&!p.away&&!p.pilgrim&&!p.nb&&p.id!==t.chief&&p.id!==t.shaman&&!(p.preg>.7)&&!(p.sick>.3),go=[],max=Math.min(n,Math.floor(L.length*.3)),add=p=>{if(!can(p)||go.includes(p)||go.length>=max+2)return;go.push(p);for(const c of p.kids||[]){const q=Folk.byId.get(c);if(can(q)&&q.age<14&&!go.includes(q))go.push(q)}};
    const skill=p=>k==='mine'?(p.role==='miner'?.8:0)+(p.skill.craft||0)*.4:k==='farm'?(p.role==='farmer'?.5:0)+(p.skill.gather||0)*.4:k==='post'?(p.trait.tact||.5)*.5+(p.xpe?.3:0):k==='woods'?(p.skill.build||0)*.5:k==='fish'?(p.role==='fisher'?.6:0)+(p.skill.fish||0)*.6:0,sc=p=>{Psyche.of(p);const h=Society.hh(p);return(p.trait.curiosity||.5)*.5+(p.trait.brave||.5)*.4+(h&&h.w<1?.5:0)+(p.home?0:.4)+(p.aim==='wander'?.3:0)+skill(p)+Math.random()*.3};
    const A=L.filter(p=>can(p)&&p.age>=18&&p.age<46&&p.hp>.6).map(p=>[sc(p),p]).sort((a,b)=>b[0]-a[0]);const lead=A.slice(0,8).map(a=>a[1]).sort((a,b)=>(b.trait.lead||.5)-(a.trait.lead||.5))[0];if(!lead)return[];add(lead);if(lead.partner)add(Folk.byId.get(lead.partner));for(const[,p]of A){if(go.length>=max)break;add(p);if(p.partner)add(Folk.byId.get(p.partner))}return go},
  found(t,o,s){const K=FRONT_KINDS[o.k],go=this.folk(t,o.k,K.n+Math.min(6,t.members.size*.05|0));if(go.length<6||go.filter(p=>p.age>=15).length<4)return null;const lead=go[0],food=Math.min(t.store*.24,go.length*.67*9),r=t.res||{};if(food<go.length*.67*3)return null;
    const nt=Folk.spawnTribe(s.x,s.y,0,t,go);if(!nt)return null;t.splitAt=W.time;t.store-=food;nt.store=food;Econ.res(nt);const give={};for(const[k,v]of Object.entries({seed:o.k==='farm'?.4:.2,tools:.25,wood:.25,hides:.15,grain:.12})){const x=Math.min((r[k]||0)*v,k==='wood'?10:k==='grain'?14:5);if(x>.1){r[k]-=x;nt.res[k]=(nt.res[k]||0)+x;give[k]=+x.toFixed(1)}}
    if(nt.chief!==lead.id&&nt.members.has(lead.id)){nt.chief=lead.id;nt.rulers=[{id:lead.id,name:lead.name,clan:lead.clan,from:W.time,to:0}]}nt.clans=t.clans.slice();nt.culture=Object.assign({},t.culture);nt.rulerTraits=undefined;(t.ties||(t.ties={}))[nt.id]=3;(nt.ties||(nt.ties={}))[t.id]=3;Migrate.rel(t,nt,25);Migrate.rel(nt,t,25);for(const p of go){Folk.dress(p,nt);Folk.done(p);Folk.note(p,'Went with '+lead.name+' '+K.what)}
    nt.camp.kind='permanent';nt.moving=1;nt.lastMove=W.time;nt.front={k:o.k,of:t.id,on:t.name,at:W.time,why:o.why,x:+o.x.toFixed(1),y:+o.y.toFixed(1),v:o.v||0,f:o.f||0,n0:go.length,top:go.length,st:'new',give,food:+food.toFixed(1),log:[]};if(o.pr)t.prospect=null;if(!(t.feud&&t.feud[nt.id]))Polity.onSplit(t,nt);const X=Exped.X(t);X.fr=W.time;X.frW='';this.stats.made++;if(o.v){const g=Geology.get(o.v);if(g)g.found[nt.id]=W.time}
    this.log(nt,'Founded by '+go.length+' people from '+t.camp.name);const txt=lead.name+' led '+go.length+' people from '+t.camp.name+' to '+nt.camp.name+' '+K.what+'. '+o.why;Exped.chron(t,'front',null,txt,{x:nt.camp.x,y:nt.camp.y,fk:o.k,o:nt.id});Folk.event2(t,nt,txt,'exploration');if(this.stats.made===1)History.add(t,'The '+t.name+' founded '+nt.camp.name+', the first settlement in the world that was planned from home '+K.what+'.','exploration');DV.emit('frontier',t,nt,o);return nt},
  log(o,s){const L=o.front.log;L.push([W.time,s]);if(L.length>8)L.shift()},
  /* how it goes out there */
  day(o){const f=o.front,t=this.T(f.of),n=o.members.size,d=Econ.days(o),y=(W.time-f.at)/YEAR,was=f.st;f.top=Math.max(f.top||0,n);let st=was;if(was==='town')return;if(y<1.5)st='new';else if(d<.7||n<5)st='hungry';else if(n>=f.n0*1.5)st='grows';else st='holds';if(n>=34&&y>6&&(o.era||1)>=3)st='town';if(st!==was&&(st==='town'||W.time-(f.stT||-1e9)>YEAR)){f.st=st;f.stT=W.time;
      const s={hungry:'There is hunger at '+o.camp.name+'; some speak of going home.',grows:o.camp.name+' has grown to '+n+' people.',holds:o.camp.name+' holds out.',town:o.camp.name+', once a '+FRONT_KINDS[f.k].name.toLowerCase()+' of '+n+' people, is a place of its own now.'}[st];if(s)this.log(o,s);if(st==='town'){this.stats.town++;Exped.chron(o,'front',null,'After '+Math.round(y)+' years '+s,{x:o.camp.x,y:o.camp.y,fk:f.k});Folk.event(o,'After '+Math.round(y)+' years '+s,'founding');History.add(o,s.charAt(0).toUpperCase()+s.slice(1),'exploration')}else if(st==='hungry')Folk.event(o,s,'famine')}
    if(!t||War.at(t,o))return;/* the mother town looks after it: a sack of food when it can, news both ways */if(st==='hungry'&&!(f.aid>W.time-YEAR*.4)&&Econ.days(t)>3){f.aid=W.time;const v=Math.min(8,t.store*.06,o.members.size*.67*4);if(v>=2&&!Succour.off)Succour.send(t,o,v,'they were their own people')}
    /* a trading post makes the roads that pass it better, and lives by them */
    if(f.k==='post'&&d>.5){let c=0;for(const r of Routes.of(t))if(!r.sea&&r.st==='open'&&r.P)for(let i=0;i<r.P.length;i+=2)if(Math.hypot(r.P[i]/10-o.camp.x,r.P[i+1]/10-o.camp.y)<12){r.po=W.time;c++;break}if(c&&(o.era||1)>=3){const v=Math.min(.25,c*.05);o.treasury=(o.treasury||0)+v;t.treasury=(t.treasury||0)+v*.5;f.earn=(f.earn||0)+v}}
    if(f.k==='mine'&&f.v){const g=Geology.get(f.v);if(g&&g.left<=0&&!f.dry){f.dry=1;this.log(o,'The vein is worked out.');Exped.chron(o,'front',null,'The vein at '+o.camp.name+' is worked out.',{x:o.camp.x,y:o.camp.y,fk:'mine'})}}},
  gone(o,why){const f=o.front;this.stats.lost++;this.past.push({k:f.k,n:o.camp.name,on:f.on,at:f.at,to:W.time,top:f.top,why,x:+o.camp.x.toFixed(1),y:+o.camp.y.toFixed(1)});if(this.past.length>60)this.past.shift();const t=this.T(f.of)||o;Exped.chron(t,'front',null,o.camp.name+', the '+FRONT_KINDS[f.k].name.toLowerCase()+' of the '+f.on+', '+why+' after '+Math.max(1,Math.round((W.time-f.at)/YEAR))+' years.',{x:o.camp.x,y:o.camp.y,fk:f.k,lost:1});if(this.T(f.of))Folk.event(this.T(f.of),'Nobody answers any more from '+o.camp.name+', the '+FRONT_KINDS[f.k].name.toLowerCase()+' '+Math.max(1,Math.round((W.time-f.at)/YEAR))+' years old.','exploration')},
  tick(){Turns.go('frontier',[...Folk.tribes.values()],DAY*.7,t=>{if(t.front)this.day(t);this.think(t)});for(const o of Folk.graveyard||[])if(o.front&&!o.front.over&&W.time-(o.gone||0)<YEAR){o.front.over=1;this.gone(o,(o.stats&&o.stats.war)?'was destroyed':'was left')}},
  mend(){for(const t of Folk.tribes.values()){const f=t.front;if(f===undefined||f===null)continue;if(typeof f!=='object'||!FRONT_KINDS[f.k]||!Number.isFinite(f.at)){t.front=undefined;continue}if(!Array.isArray(f.log))f.log=[];if(!Number.isFinite(f.n0))f.n0=8}if(!Array.isArray(this.past))this.past=[]},
};
SAVE_MODS.Frontier=[()=>Frontier,'off acc'];
{const L=Routes.look;Routes.look=function(r){const x=L.apply(this,arguments);if(!Frontier.off&&r.po>W.time-DAY*3&&r.st!=='cut'){r.q=+Math.min(1.4,r.q*1.1).toFixed(2);r.risk=+Math.max(0,(r.risk||0)-.05).toFixed(2)}return x};
 /* those at a vein dig: they were sent for it */
 const S=Trade.short;Trade.short=function(t,k){const v=S.apply(this,arguments);return!Frontier.off&&t.front&&t.front.k==='mine'&&!t.front.dry&&k==='metal'?Math.max(v,2):v};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),m=()=>{try{Frontier.mend()}catch(e){console.warn('Frontier.mend',e)}};if(r&&r.then)return r.then(v=>{m();return v});m();return r}}
DV.on('worldReset',()=>Frontier.reset());
DV.on('colony',(t,nt)=>{if(Frontier.off)return;nt.front={k:'coast',of:t.id,on:t.name,at:W.time,why:'The ships of '+t.camp.name+' had found '+((nt.colony||{}).name||'a new shore')+'.',x:nt.camp.x,y:nt.camp.y,v:0,f:0,n0:nt.members.size,top:nt.members.size,st:'new',give:{},food:0,log:[]};Frontier.stats.made++;Frontier.log(nt,'Founded from the sea by '+nt.members.size+' people from '+t.camp.name);Exped.chron(t,'front',null,'People of '+t.camp.name+' crossed the sea and founded '+nt.camp.name+'.',{x:nt.camp.x,y:nt.camp.y,fk:'coast',o:nt.id})});
DV.on('simStep',sd=>{if(Frontier.off||!W||!Folk.tribes||!Env.G)return;Frontier.acc+=sd;if(Frontier.acc>=DAY){Frontier.acc=0;Frontier.tick()}});

;
