/* ---- src/sim/ruins.js ---- */
'use strict';
/* ===== Ruins and what is found in them (Phase 10.6) =====
   What a people leaves behind does not vanish after three years any more (Settle.decay): what was built to last stays as a ruin, as long as its
   material, the climate and what destroyed it allow; what was made of poles and hides is gone. Everything found in a ruin was really there:
     remains    s.rn of a place (sites.js): [{k kind, sk look, x, y, c condition 0..1, b built, a abandoned, h what destroyed it, m material, o who built it}]
     condition  falls every year by the material (stone 1/260, clay 1/90, timber 1/26), more in wet and overgrown land, far less in the desert; quakes and
                floods throw down more; whoever builds near by carries off the stones (they are used); a ruin of their own temple is let alone
     growth     plants take a ruin over according to how fertile the land is (over(s,r))
     found      s.fd {people: when}: they know the place exists. A people whose explorers walked there has found it
     dug        s.dg 0..1 how much of it has been searched, s.kw {people: when} who has read what stood there: who lived there, how long, how it ended
     s.gold     what the last of a vanished people left in the ground, taken from their real treasury; s.gv graves; s.fr the faith of its temple
   A dig is a journey (expedition.js, kind 'dig'): people who can write, or who look for gold, or whose forebears lived there, go out, dig for days with
   food they carried, and only what they bring home counts:
     books that were lost with their owners are read again; crafts the old people knew and they do not are half learned from what they left;
     things with a name (relics.js) come out of the ground; gold; the signs of a dead tongue; and who lived there. Or nothing.
   Ruins.off=1: everything falls apart after three years as before, nobody digs. */
Object.assign(HIST_TYPES,{ruin:{n:'Ruins are found',g:'works',c:'#c8a878'},dig:{n:'A dig in old ruins',g:'works',c:'#d9a441'}});Object.assign(HIST_BASE,{ruin:9,dig:15});
Object.assign(HIST_WHY,{readers:p=>'they had people who could read what others had left',greedy:()=>'they hoped for gold in the ground',kinhome:()=>'their own forebears had lived there',ended:p=>'a people had lived there until '+p+(p===1?' year':' years')+' before'});
EXP_KINDS.dig={name:'Dig in old ruins',goal:'to dig in old ruins',men:3,legs:1};
const RUIN_MAT={stone:{y:260,n:'stone'},clay:{y:90,n:'clay and brick'},wood:{y:26,n:'timber'}};
const RUIN_AIR={desert:.4,steppe:.8,savanna:.85,snow:.7,tundra:.8,mountain:.9,wetland:1.7,forest:1.25,taiga:1,beach:1.3,oasis:1};
/* how readily plants take it over */
const RUIN_GREEN={desert:.08,steppe:.4,savanna:.6,snow:.05,tundra:.25,mountain:.3,wetland:1.3,forest:1.4,taiga:.9,beach:.3,oasis:1,grass:1,volcanic:.05};
const Ruins={
  off:0,acc:0,k:0,MAXS:16,MAX:320,stats:{kept:0,fell:0,taken:0,found:0,digs:0,books:0,crafts:0,relics:0,gold:0,empty:0},
  reset(){this.acc=0;this.k=0;this.V=null;for(const k in this.stats)this.stats[k]=0},
  mat(b){const k=b.kind+' '+(b.skin||''),d=Settle.def(b),c=d&&d.cost||{};if(!d||d.portable||d.natural||d.foot<1.2||/tent|yurt|lean|hide|wind|midden|_pen$|field|rack|banner|torch|drum/.test(b.kind))return'';if(/adobe|mud|brick|cob|clay|desert|^dh_/.test(k)&&!(c.stone>8))return'clay';if(Disaster.stone(b)||(c.stone||0)>=5)return'stone';return'wood'},
  hab(x,y){return HAB[Env.hk[(y|0)*W.N+(x|0)]]},
  /* the share of itself it loses in a year */
  rate(r){const h=this.hab(r.x,r.y);return(RUIN_AIR[h]||1)/RUIN_MAT[r.m].y},
  green(r){const h=this.hab(r.x,r.y),g=RUIN_GREEN[h]==null?1:RUIN_GREEN[h];return 1-Math.exp(-(W.time-r.a)/YEAR*g/14)},
  /* the place a building belongs to */
  site(x,y,tn){let b=null,bd=34;for(const s of Sites.L){const d=Math.hypot(s.x-x,s.y-y)-(tn&&s.H.some(h=>h[1]===tn)?12:0);if(d<bd){bd=d;b=s}}return b},
  title(k){const d=SHELTER[k];return d?d.name.toLowerCase():'building'},
  worth(r){const d=SHELTER[r.k]||{};return r.c*(r.m==='stone'?1.6:r.m==='clay'?1:.5)*(/temple|wonder|seat/.test(d.cat)?2.4:/hall|tower|culture|guild|market/.test(d.cat)?1.7:1)},
  /* an abandoned building is three years old: does something of it stay? */
  keep(b){if(b.item||b.wall||b.pier||b.wonder||b.natural||!b.done||b.kind==='bridge'||b.kind==='field'||!SHELTER[b.kind]||SHELTER[b.kind].proc)return null;const m=this.mat(b);if(!m)return null;
    /* between houses that are lived in, ruins are cleared away */for(const t of Folk.tribes.values())if(Math.hypot(t.camp.x-b.x,t.camp.y-b.y)<11+Math.sqrt(t.members.size))return null;
    const s=this.site(b.x,b.y,b.was);if(!s)return null;const how=b.ruinBy||'',c0=how==='fire'?(m==='wood'?.3:.66):how?.55:.92,a=b.abandoned,r={k:b.kind,x:+b.x.toFixed(1),y:+b.y.toFixed(1),m,h:how,a,b:b.built||b.since||0,o:b.was||'',c:0};if(b.skin)r.sk=b.skin;if(b.mir)r.mr=1;if(b.big)r.bg=b.big;if(b.sz)r.sz=b.sz;r.c=+Math.max(0,c0-(W.time-a)/YEAR*this.rate(r)).toFixed(3);if(r.c<.12)return null;
    const L=s.rn||(s.rn=[]);L.push(r);this.stats.kept++;this.V=null;if(L.length>this.MAXS){L.sort((p,q)=>this.worth(q)-this.worth(p));L.length=this.MAXS}return r},
  /* a people is gone: what lay in its ground */
  last(t){const s=Sites.near(t.camp.x,t.camp.y,9)||null;if(!s)return;const g=(t.res&&t.res.gold||0)+(t.treasury||0);if(g>1)s.gold=+Math.min(40,(s.gold||0)+g*.45).toFixed(1);if(t.graves&&t.graves.length)s.gv=(s.gv||0)+t.graves.length;if(t.faith&&t.faith.rid)s.fr=t.faith.rid},
  places(){return Sites.L.filter(s=>s.rn&&s.rn.length||s.end&&(s.gold||s.gv))},
  size(s){let n=0;for(const r of s.rn||[])n+=this.worth(r);return n+Math.min(2,(s.gv||0)*.06)+(s.gold?.4:0)},
  /* ---------- the years ---------- */
  yearly(){let n=0;for(const s of Sites.L){if(!s.rn)continue;const live=!s.end;for(const r of s.rn){r.c-=this.rate(r)}const w=s.rn.length;s.rn=s.rn.filter(r=>r.c>.1);this.stats.fell+=w-s.rn.length;if(!s.rn.length)delete s.rn;else n+=s.rn.length;if(live)this.clear(s)}
    if(n>this.MAX){const A=[];for(const s of Sites.L)for(const r of s.rn||[])A.push([this.worth(r),r,s]);A.sort((a,b)=>a[0]-b[0]);const K=new Set(A.slice(0,n-this.MAX).map(q=>q[1]));for(const s of Sites.L)if(s.rn){s.rn=s.rn.filter(r=>!K.has(r));if(!s.rn.length)delete s.rn}}this.V=null},
  /* somebody lives there (again): the stones go into their own houses */
  clear(s){const t=Folk.tribes.get(Sites.last(s)[0]);if(t)this.quarry(t,2,14)},
  /* the ground of their own old gods is let alone by those who still pray to them, or who hold to the ways of their fathers */
  dear(t,s){return s.fr&&t.faith&&t.faith.rid===s.fr&&(s.rn||[]).some(r=>(SHELTER[r.k]||{}).cat==='temple')||Sites.mine(t,s)&&typeof Ethnos!=='undefined'&&Ethnos.v(t,'traditional')>.6},
  quarry(t,n,R){const c=t.camp,A=[];for(const s of Sites.L)if(s.rn&&Math.hypot(s.x-c.x,s.y-c.y)<R+30&&!this.dear(t,s))for(const r of s.rn){const d=Math.hypot(r.x-c.x,r.y-c.y);if(d<R)A.push([d,r,s])}A.sort((a,b)=>a[0]-b[0]);let k=0,st=0;for(const[,r,s]of A.slice(0,n)){const C=(SHELTER[r.k]||{}).cost||{};for(const q in C)if(t.res[q]!=null&&(q!=='wood'||r.h!=='fire')){const v=C[q]*.45*r.c;t.res[q]+=v;Econ.flow(t,q,v);if(q==='stone')st+=v}s.rn=s.rn.filter(q=>q!==r);if(!s.rn.length)delete s.rn;k++;this.stats.taken++;var o=s,rr=r}
    if(k){this.V=null;if(st>4)Doings.say(t,'quarry',YEAR*12,'The '+t.name+' carried off the stones of the old '+this.title(rr.k)+(rr.o&&rr.o!==t.name?' of the '+rr.o:'')+' at '+Sites.name(o)+' for their own houses.','building')}return k},
  /* the earth shook, the river rose */
  shake(x,y,r,k){let n=0;for(const s of Sites.L)if(s.rn&&Math.hypot(s.x-x,s.y-y)<r+16)for(const q of s.rn)if(Math.hypot(q.x-x,q.y-y)<r){q.c-=k*(q.m==='stone'?.6:1);n++}if(n)this.V=null;return n},
  /* ---------- who knows of them ---------- */
  find(){const T=[...Folk.tribes.values()],K=8;this.k=(this.k+1)%K;const L=this.places();for(let i=0;i<T.length;i++){if(i%K!==this.k)continue;const t=T[i];if(!t.gk||!t.members.size)continue;for(const s of L){if(s.fd&&s.fd[t.id]||!s.end)continue;if(GeoKnow.at(t,s.x,s.y)<3)continue;this.found(t,s)}}},
  found(t,s){(s.fd||(s.fd={}))[t.id]=W.time;const own=Sites.mine(t,s),y=Math.round((W.time-s.end)/YEAR);if(own){(s.kw||(s.kw={}))[t.id]=W.time;return}this.stats.found++;if(y<4||this.size(s)<1.2||W.time-(t.rfT||-1e9)<YEAR*4)return;t.rfT=W.time;const r=(s.rn||[]).slice().sort((a,b)=>this.worth(b)-this.worth(a))[0],pl=WorldEvents.place(s.x,s.y);
    Historian.file('ruin',{key:'ruin:'+s.id+':'+t.id,P:[[t.id,'s']],t,k:'exploration',imp:2,x:s.x,y:s.y,x0:Math.min(8,this.size(s)),text:'The '+t.name+' found old ruins '+pl+(r?': what is left of a '+this.title(r.k):': graves nobody tends')+(s.rn&&s.rn.length>1?', and '+(s.rn.length-1)+' more':'')+'. Nobody could say who had lived there.',Y:[['ended',.6,1,this.fall(s),y]]})},
  /* the event that ended the place, if the chronicle still has it */
  fall(s){const h=Sites.last(s),e=Historian.last(h[0],['fall','absorbed','conquest','disaster','famine','epidemic'],1e9,q=>Math.abs(q.at-s.end)<YEAR*1.5);return e?e.id:0},
  /* ---------- who digs ---------- */
  aims(t){const S=Exped.state(t),c=t.camp,R=Exped.range(t)*1.1,L=[];if(t.era<2)return null;for(const s of this.places()){if(!s.end||!(s.fd&&s.fd[t.id])||(s.dg||0)>=1||s.hold&&W.time-s.hold<YEAR)continue;const d=Math.hypot(s.x-c.x,s.y-c.y);if(d<7||d>R||!Way.joined(c.x,c.y,s.x,s.y))continue;const own=Sites.mine(t,s),z=Math.min(1,this.size(s)/6)*(1-(s.dg||0)*.8);if(z<.12)continue;const rd=S.K.writing?S.V('learned')*.95+S.rc*.3:0,gr=(S.R.includes('greedy')?.55:.12)+(Econ.days(t)<4?.05:0),kn=own?.3+S.V('traditional')*.35:0,w=(.12+rd+gr*.7+kn)*(.45+z*.75)-d*.006;L.push({s,w,why:own&&kn>=rd?'kinhome':rd>gr?'readers':'greedy'})}
    L.sort((a,b)=>b.w-a.w);return L[0]||null},
  /* the end of the dig: what there was, by the work they did. Kept in the journal; the people learns of it when they come home */
  search(e,p,t){const s=Sites.get(e.rs);if(!s){Exped.say(e,'They found nothing there but grass.');return}const L=Exped.live(e),z=Math.max(1,this.size(s)),sk=L.reduce((a,q)=>a+.5+(q.ltr||0)*.5+(q.trait.curiosity||.5)*.3,0),k=Math.min(1-(s.dg||0),(e.wk2||0)/(26*z)*sk/2.2),o=s.dg||0,H=s.H.filter(h=>h[0]!==t.id),D=[];s.dg=+Math.min(1,o+k).toFixed(3);s.hold=W.time;s.dn=(s.dn||0)+1;e.dug=k;const got=(w)=>Math.random()<w*k*1.6,own=H.map(h=>h[0]),read=!!t.knows.writing;
    /* things with a name */for(const r of Relics.list){const q=r.own;if(D.length>=5)break;if((q.k==='lost'||q.k==='grave')&&!q.far&&Math.hypot(q.x-s.x,q.y-s.y)<13&&got(q.k==='grave'?.5:.9)){D.push({k:'relic',id:r.id,s:r.name});}}
    /* books that no living people has */if(read)for(const w of Letters.list){if(D.filter(d=>d.k==='book').length>=2)break;if(w.k==='song'||!own.includes(w.tid)||w.at>s.end||Object.keys(w.known).some(i=>Folk.tribes.has(+i)))continue;if(got((s.b&&(s.b.library||s.b.chapter_hall)?.7:.3)))D.push({k:'book',id:w.id,s:'"'+w.title+'"'})}
    /* what they knew how to make */for(let i=H.length-1;i>=0;i--){const q=Historian.any(H[i][0]);if(!q||!q.knows)continue;const A=Object.keys(q.knows).filter(k=>!t.knows[k]&&TECH[k]&&(TECH[k].era||1)<=(t.era||1)+1&&TECH[k].needs.every(n=>t.knows[n])&&(!q.techMeta||!q.techMeta[k]||q.techMeta[k].at<=s.end));if(A.length&&got(.75)){const id=A.sort((a,b)=>TECH[b].cost-TECH[a].cost)[Math.floor(Math.random()*Math.min(3,A.length))];D.push({k:'craft',id,q:q.id,s:'things that showed how the old people did their '+TECH[id].name.toLowerCase()})}break}
    if(s.gold>.5&&got(.9)){const g=+(s.gold*cl(.3+k)).toFixed(1);s.gold=+(s.gold-g).toFixed(1);D.push({k:'gold',id:0,v:g,s:'gold in the ground'})}
    /* the signs of a dead tongue */if(read)for(const i of new Set(own)){const q=Historian.any(i);if(!q||!q.knows||!q.knows.writing||Folk.tribes.has(i)||Exchange.kin(t,q)||!got(.8))continue;D.push({k:'signs',id:i,s:'walls with signs nobody reads any more'});break}
    for(const d of D){Exped.find(e,'r_'+d.k,d.id,d.s,s.x,s.y,{q:d.q,v:d.v})}e.rd=(s.dg-o)>.02||D.length?1:0;if(!D.length)Exped.say(e,s.rn&&s.rn.length?'They measured the walls. There was nothing under them.':'They dug, and found ashes and broken pots.')},
  /* home with it */
  home(e,p,t){const s=Sites.get(e.rs);if(!s||!e.rd)return;const h=s.H.filter(h=>h[0]!==t.id).pop()||Sites.last(s),y=Math.max(1,Math.round((W.time-s.end)/YEAR)),St=this.stats,own=Sites.mine(t,s);(s.kw||(s.kw={}))[t.id]=W.time;(s.fd||(s.fd={}))[t.id]=s.fd[t.id]||W.time;St.digs++;const say=[],back=[];
    for(const f of e.F){if(f.k==='r_relic'){const r=Relics.list.find(r=>r.id===f.id);if(!r||r.own.k!=='lost'&&r.own.k!=='grave')continue;Relics.give(r,{k:'person',id:p.id},p.name+' dug it up at '+Sites.name(s)+'.');say.push(r.name);St.relics++}
      else if(f.k==='r_book'){const w=Letters.list.find(w=>w.id===f.id);if(!w)continue;w.known[t.id]=W.time;w.lostAt=0;w.fnd=[t.id,W.time];Letters.effect(w,t,0);say.push('the book "'+w.title+'"');St.books++}
      else if(f.k==='r_craft'){const T=TECH[f.id],q=Historian.any(f.q);if(!T||t.knows[f.id])continue;t.prog[f.id]=(t.prog[f.id]||0)+T.cost*.45;if(t.prog[f.id]>=T.cost)Tech.learn(t,f.id,q||null,'ruins');say.push('how the old people did their '+T.name.toLowerCase());St.crafts++}
      else if(f.k==='r_gold'){t.res.gold=(t.res.gold||0)+f.v;Econ.flow(t,'gold',f.v);say.push('gold');St.gold+=f.v}
      else if(f.k==='r_signs'){const q=Historian.any(f.id);(t.tng||(t.tng={}))[f.id]=cl((t.tng[f.id]||0)+.12);say.push('signs of the tongue of the '+(q?q.name:h[1]))}}
    if(!say.length)St.empty++;(s.fn||(s.fn=[])).push([t.id,t.name,W.time,p.name,say.slice(0,5)]);if(s.fn.length>6)s.fn.shift();if(own)t.morale=Math.min(1,(t.morale||.5)+.06);Psyche.fame(p,.06+say.length*.05,'digging at '+Sites.name(s));
    const pl=say.length>1?say.slice(0,-1).join(', ')+' and '+say[say.length-1]:say[0],w=e.rw||'readers',b=(s.b?Object.keys(s.b).length:0);
    Historian.file('dig',{key:'dig:'+e.id,P:[[t.id,'s']],t,k:'exploration',imp:say.length>1?4:3,x:s.x,y:s.y,x0:Math.min(20,say.length*5+this.size(s)),text:p.name+' of the '+t.name+' dug in the ruins of '+Sites.name(s)+', which the '+h[1]+' had left '+y+(y===1?' year':' years')+' before, and '+(say.length?'brought home '+pl+'.':'found only ashes and broken pots.'),Y:[[w,.7,1,0],['ended',.4,1,this.fall(s),y]],now:{}});
    /* what the dead people wrote and left is known again (recall.js) */if(say.length&&!own&&!Recall.off){const L=Chronicle.list.filter(c=>c.h&&!c.of&&c.t.includes(h[0])&&c.h.w>=16&&!c.t.includes(t.id)).sort((a,b)=>b.h.w-a.h.w).slice(0,back.length||e.F.some(f=>f.k==='r_book')?2:1);for(const c of L)Recall.take(t,c,{src:'dug',fr:h[0],d:e.F.some(f=>f.k==='r_book')?.05:.5,x:1})}},
  /* ---------- old and broken saves ---------- */
  mend(){const num=v=>typeof v==='number'&&isFinite(v),ob=o=>o&&typeof o==='object'&&!Array.isArray(o);for(const s of Sites.L){if(s.rn!=null){s.rn=Array.isArray(s.rn)?s.rn.filter(r=>ob(r)&&SHELTER[r.k]&&RUIN_MAT[r.m]&&num(r.x)&&num(r.y)&&num(r.c)&&num(r.a)&&r.x>0&&r.y>0&&r.x<W.N&&r.y<W.N):[];if(!s.rn.length)delete s.rn}for(const k of['fd','kw'])if(s[k]!=null&&!ob(s[k]))delete s[k];if(s.fn!=null&&!Array.isArray(s.fn))delete s.fn;for(const k of['dg','gold','gv','fr','hold','dn'])if(s[k]!=null&&!num(s[k]))delete s[k]}if(!ob(this.stats))this.stats={};for(const k of['kept','fell','taken','found','digs','books','crafts','relics','gold','empty'])if(!num(this.stats[k]))this.stats[k]=0;this.V=null;
    /* a world from before: which places its peoples already know, without news of it */if(!this.old){this.old=1;for(const t of Folk.tribes.values())if(t.gk)for(const s of Sites.L)if(s.end&&GeoKnow.at(t,s.x,s.y)>=3)(s.fd||(s.fd={}))[t.id]=s.end}},
};
SAVE_MODS.Ruins=[()=>Ruins,'off V MAX MAXS'];
DV.on('worldReset',()=>{Ruins.reset();Ruins.old=0});
DV.on('simStep',sd=>{if(Ruins.off||!W||!Folk.tribes||!Env.G)return;Ruins.acc+=sd;if(Ruins.acc<DAY)return;Ruins.acc=0;Ruins.old=1;try{Ruins.find();const y=Folk.year(W.time);if(Ruins.y!==y){Ruins.y=y;Ruins.yearly()}}catch(e){console.error('Ruins',e)}});
DV.on('historyEvent',e=>{if(!Ruins.off&&e&&e.h&&e.h.ty==='disaster'&&e.x!=null&&!e.rq){e.rq=1;Ruins.shake(e.x,e.y,13,/quake|star|eruption|whirl/i.test(e.text)?.22:.08)}});
Doings.add('ruindig',{name:'Digging in old ruins',commit:16,work(p,t,dt){if(!Folk.arrived(p,.9)&&p.stT<6)return;const e=p.trip&&Exped.get(p.trip.ex);if(!e||!e.dig){Folk.done(p);return}e.wk2=(e.wk2||0)+dt/DAY*8;if(p.stT>14)Folk.done(p)},why:p=>'Digs where a people lived long ago.'});
if(typeof PuppetArt!=='undefined'&&PuppetArt.crouch)PuppetArt.crouch.ruindig=1;
{const U=Ruins,safe=(f,d)=>{try{return f()}catch(e){console.warn('Ruins',e);return d}};
 const D0=Settle.decay;Settle.decay=function(){if(!U.off)for(const b of this.list)if(b.abandoned&&!b.rk&&W.time-b.abandoned>YEAR*3){b.rk=1;safe(()=>U.keep(b))}return D0.apply(this,arguments)};
 const O0=Settle.orphan;Settle.orphan=function(t){if(!U.off)safe(()=>U.last(t));return O0.apply(this,arguments)};
 const C0=Sites.close;Sites.close=function(t){const s=C0.apply(this,arguments);if(s&&!U.off&&t.faith&&t.faith.rid)s.fr=t.faith.rid;return s};
 /* what stands in the way of new houses is used for them */
 const Y0=Acreage.day;Acreage.day=function(t){const r=Y0.apply(this,arguments);if(!U.off&&t.ncr>=2)safe(()=>U.quarry(t,2,Math.min(26,13+t.members.size*.07)));return r};
 /* the council */
 const P0=Exped.options;Exped.options=function(t){const L=P0.apply(this,arguments);if(U.off)return L;const a=safe(()=>U.aims(t),null);if(a){const s=a.s,S=this.state(t),l=(this.X(t).last||{}).dig,y=l?(W.time-l[0])/YEAR:99,q=this.dir(s.x-t.camp.x,s.y-t.camp.y),w=a.w*S.calm*(S.war?.3:1)*(1-.8*cl(1-y/(l&&l[1]?6:10)));if(w>0)L.push({k:'dig',w,x:s.x,y:s.y,rs:s.id,rw:a.why,why:a.why==='kinhome'?'The forebears of the '+t.name+' lived at '+Sites.name(s)+', and the old people still speak of it.':a.why==='greedy'?'There are old ruins in the '+q+', and people whisper of gold in the ground.':'There are old ruins in the '+q+', and the scribes of '+t.camp.name+' want to know whose they were.'});L.sort((x,y)=>y.w-x.w)}return L};
 const N0=Exped.plan;Exped.plan=function(t,o){let q=o;if(o.k==='dig'){/* beside the walls, where one can stand */let g=null;for(let k=0;k<14&&!g;k++){const a=k*2.4,r=k*.35,x=o.x+Math.cos(a)*r,y=o.y+Math.sin(a)*r;if(Folk.ok(x,y)&&Eco.region(x,y)===Eco.region(t.camp.x,t.camp.y))g=[x,y]}if(!g)return{no:'there is no way there'};q=Object.assign({},o,{x:g[0],y:g[1]})}const r=N0.call(this,t,q);if(o.k==='dig'&&r.e){r.e.rs=o.rs;r.e.rw=o.rw;const more=.67*r.G.length*5,may=Math.max(0,t.store*.25-r.e.food),f=Math.min(more,may);r.e.food=+(r.e.food+f).toFixed(2);r.e.digD=Math.max(1.5,Math.min(6,1.2+f/.67/r.G.length));r.e.days=+(r.e.days+r.e.digD).toFixed(1)}return r};
 const L0=Exped.leg;Exped.leg=function(p,t,T,e){if(e.k!=='dig')return L0.apply(this,arguments);this.see(p,t);const s=Sites.get(e.rs);if(!e.dig&&!e.dugAt){if(Math.hypot(p.x-e.x,p.y-e.y)>6)return false;e.dig=W.time+(e.digD||3)*DAY;this.say(e,'They came to the ruins'+(s?' of '+(Sites.mine(t,s)?Sites.name(s):'a village without a name'):'')+' and began to dig.');Folk.done(p);return true}
  if(e.dig){const L=this.live(e),low=L.some(q=>q.hunger>.75&&!(q.trip.prov>0));if(W.time<e.dig&&!low){Folk.done(p);return true}e.dig=0;e.dugAt=W.time;safe(()=>U.search(e,p,t))}return false};
 const J0=Journey.decide;Journey.decide=function(p,t,c){const r=J0.apply(this,arguments),T=p.trip;if(!r||!T||!T.ex||p.state!=='journey'||T.stage!=='go')return r;const e=Exped.get(T.ex);if(!e||!e.dig)return r;if(W.time>e.dig&&!T.lead){return r}if(Math.hypot(p.x-e.x,p.y-e.y)<7&&!c.night&&W.time<e.dig){T.stuck=0;const a=p.id*2.4+Math.floor(W.time/DAY*3),R=(Sites.get(e.rs)||{}).rn,q=R&&R.length?R[(p.id+Math.floor(W.time/DAY))%R.length]:null,x=q&&Math.hypot(q.x-e.x,q.y-e.y)<9?q.x:e.x,y=q&&x===q.x?q.y:e.y,X=x+Math.cos(a)*1.3,Y=y+Math.abs(Math.sin(a))*1+.5;Folk.set(p,'ruindig',Folk.ok(X,Y)?X:e.x,Folk.ok(X,Y)?Y:e.y)}return r};
 const H0=Exped.home;Exped.home=function(p,t,e){const go=e.st==='out'&&e.k==='dig';if(go)e.dig=0;const r=H0.apply(this,arguments);if(go){if(e.rd){e.ok=1;const X=this.X(t);X.ok++;if(X.last&&X.last.dig)X.last.dig[1]=1,X.last.dig[2]=0}safe(()=>U.home(e,p,t))}return r};
 /* the temple of one's own faith, even in ruins, is a place to pray */
 const E0=Creed.holyPlaces;Creed.holyPlaces=function(t){const L=E0.apply(this,arguments);if(!U.off&&t.faith)for(const s of Sites.L){if(!s.end||!s.rn||s.fr!==t.faith.rid||!(s.fd&&s.fd[t.id]))continue;const r=s.rn.find(r=>(SHELTER[r.k]||{}).cat==='temple');if(r)L.push({x:r.x,y:r.y+.8,what:'the ruins of the '+U.title(r.k)+' at '+Sites.name(s),owner:t.id,ruin:s.id})}return L};
 const M0=Sites.mend;Sites.mend=function(){const r=M0.apply(this,arguments);if(!U.off)safe(()=>U.mend());return r}}
