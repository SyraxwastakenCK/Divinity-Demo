/* ---- src/sim/acreage.js ---- */
'use strict';
/* ===== ground enough to live on =====
   In an old, crowded world whole peoples made their fire on a strip of beach, a step or two from the fire of another people, and never
   found a place for one house. Now
   · a people that looks for a place to live counts the ground a house could stand on there, and a daughter people is not founded where there is none;
   · a village without a gap left builds closer together and clears the ruins that nobody lives in;
   · who still has no roof after that moves to land with room, and a small people that finds none goes to live with its neighbours. */
const Acreage={
  off:0,A:null,N:0,T:-1e9,D:0,stats:{ruins:0,dense:0,moved:0,joined:0,held:0},
  reset(){this.A=null;this.T=-1e9;this.D=0;this.stats={ruins:0,dense:0,moved:0,joined:0,held:0}},
  /* the places a house could stand on, added up over the map (any oblong is then counted with four look-ups) */
  map(){const N=W.N;if(this.A&&this.N===N&&W.time-this.T<DAY*.7&&W.time>=this.T)return this.A;const F=new Uint8Array(N*N),A=this.A&&this.N===N?this.A:new Int32Array((N+1)*(N+1));
    for(let i=0;i<F.length;i++)F[i]=W.H[i]<W.sea||Eco.Wet&&Eco.Wet[i]||Eco.Ac&&Eco.Ac[i]>1||W.Vo[i]>.05||Env.Wd[i]<.5?0:1;
    for(const b of Settle.list){if(b.gone||b.kind==='bridge'||b.pier)continue;const r=Math.min(6,Settle.wide(b)*.354),x0=Math.max(0,b.x-r|0),x1=Math.min(N-1,b.x+r|0),y0=Math.max(0,b.y-r|0),y1=Math.min(N-1,b.y+r|0);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)F[y*N+x]=0}
    const M=N+1;for(let y=0;y<N;y++){let s=0;for(let x=0;x<N;x++){s+=F[y*N+x];A[(y+1)*M+x+1]=A[y*M+x+1]+s}}
    this.A=A;this.N=N;this.T=W.time;return A},
  room(x,y){const A=this.map(),N=this.N,M=N+1,x0=cl((x|0)-11,0,N),x1=cl((x|0)+12,0,N),y0=cl((y|0)-8,0,N),y1=cl((y|0)+9,0,N);return A[y1*M+x1]-A[y0*M+x1]-A[y1*M+x0]+A[y0*M+x0]},
  want(n){return Math.min(230,45+n*1.3)},
  /* a village where most have no roof and where the search for a place came to nothing */
  short(t){return(t.camp.kind==='village'||t.camp.kind==='permanent')&&!t.moving&&t.hsg&&t.hsg.full&&W.time-t.hsg.full<YEAR*1.2&&Settle.cap(t)<t.members.size*.6},
  day(t){const n=t.members.size;if(n<4||!this.short(t)){if(t.ncr>0)t.ncr--;return}t.ncr=(t.ncr||0)+1;if(t.ncr<3)return;
    const c=t.camp,R=Math.min(26,13+n*.07);
    /* the ruins between the houses come down, their beams and stones are used again */
    const old=Settle.list.filter(b=>b.abandoned&&!b.gone&&!b.wonder&&!b.natural&&!b.item&&b.kind!=='bridge'&&Math.hypot(b.x-c.x,b.y-c.y)<R).slice(0,2);
    if(old.length){for(const b of old){const C=Settle.def(b).cost||{};for(const k in C)if(t.res[k]!=null){t.res[k]+=C[k]*.3;Econ.flow(t,k,C[k]*.3)}Settle.remove(b);this.stats.ruins++}if(t.hsg)t.hsg.k=t.hsg.full=0;Doings.say(t,'ruins',YEAR*10,'The '+t.name+' pulled down the empty houses at '+c.name+' to have ground for new ones.','building');return}
    if(!t.hsg.dn){t.hsg=Object.assign(t.hsg,{dn:1,k:0,full:0});this.stats.dense++;return}   /* house to house, and farther out (Housing.find) */
    if(t.ncr<10||Settle.cap(t)>n*.4||War.of(t).length||typeof Siege!=='undefined'&&Siege.shut(t))return;
    if(n<=90&&this.move(t))return;if(n<=45&&t.ncr>=14)this.live(t)},
  move(t){if(W.time-(t.lastMove||0)<YEAR*2||seasonAt()===3||Settle.of(t).some(b=>b.kind==='field'&&b.done&&b.stage==='ripe'))return false;const c=t.camp,w=this.want(t.members.size);let s=null;
    for(const[a,b]of[[9,34],[26,80]]){const q=Folk.bestSite(c.x,c.y,a,b,t);if(q&&q.s>-6&&this.room(q.x,q.y)>=w*.8&&Way.joined(c.x,c.y,q.x,q.y)&&![...Folk.tribes.values()].some(o=>o!==t&&Math.hypot(o.camp.x-q.x,o.camp.y-q.y)<9)){s=q;break}}
    if(!s)return false;const ppl=Folk.member(t,p=>!p.dead),feat=Folk.feature(s.x,s.y),nm=Folk.placeName(t,feat==='hill'?'camp':feat),pk=Settle.leave(t);
    Folk.event(t,'The '+t.name+' moved to '+nm+', because there was no ground left at '+c.name+' to build a house on.'+pk,'migration');
    t.camp={x:s.x,y:s.y,since:W.time,name:nm,feature:feat,kind:'camp'};t.areas={};t.hsg=null;Settle.claim(t);Folk.clearCamp(t.camp);t.lastMove=W.time;t.moving=1;t.store*=.85;t.carcass=0;t.hunt=null;t.ncr=0;for(const p of ppl)Folk.done(p);this.T=-1e9;this.stats.moved++;return true},
  /* a small people without ground goes to live with its neighbours: only to those who are no enemies, and who have food and roofs or room for them */
  live(t){if(W.time-(this.lastJ||-1e9)<DAY||t.overlord||W.time-t.founded<YEAR*3)return false;const ppl=Folk.member(t),n=ppl.length;if(ppl.some(p=>p.war||p.ship||p.aboard||p.crew||p.trade||p.trip||p.pilgrim||p.away||p.jail))return false;
    let to=null,b=-1e9;for(const o of Folk.tribes.values()){if(o===t||o.moving||o.members.size<n||War.at(t,o)||typeof Plague!=='undefined'&&(Plague.in(o)||Plague.closed(o))||o.members.size+n>Urban.limit(o,Folk.member(o))*1.25)continue;
      const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y),r=Statecraft.rel(t,o);if(d>24||r<-5||!Way.joined(t.camp.x,t.camp.y,o.camp.x,o.camp.y)||Settle.cap(o)<o.members.size*.3&&this.room(o.camp.x,o.camp.y)<this.want(n))continue;const v=r+(o.cul===t.cul?30:0)+(o.parent===t.id||t.parent===o.id||t.parent&&t.parent===o.parent?25:0)-d;if(v>b){b=v;to=o}}
    if(!to)return false;const at=t.camp.name;for(const p of ppl){Folk.join(p,to);p.home=0;p.fromT=t.id;if(p.role!=='infant'&&p.role!=='child')p.role='forager';Folk.done(p);Folk.dress(p,to);Folk.note(p,'Went with the '+t.name+' to live among the '+to.name)}
    const know=Object.keys(t.knows).filter(k=>!to.knows[k]&&TECH[k]&&TECH[k].needs.every(q=>to.knows[q])).sort((x,y)=>TECH[y].cost-TECH[x].cost).slice(0,2);for(const k of know)Tech.learn(to,k,null);to.store+=t.store*.8;for(const k in t.res)if(to.res&&t.res[k]>0)to.res[k]=(to.res[k]||0)+t.res[k]*.6;to.treasury=(to.treasury||0)+(t.treasury||0);t.treasury=0;
    const s='The '+t.name+' had no ground of their own left to build on at '+at+'. All '+n+' of them went to live among the '+to.name+(know.length?', and taught them '+know.map(k=>TECH[k].name.toLowerCase()).join(' and '):'')+'.';Folk.event2(t,to,s,'migration');History.add(to,s,'migration');Settle.leave(t);t.gone=W.time;Settle.orphan(t);Folk.tribes.delete(t.id);(Folk.graveyard=Folk.graveyard||[]).push(t);this.lastJ=W.time;this.stats.joined++;return true},
};
DV.on('worldReset',()=>Acreage.reset());
DV.on('simStep',()=>{if(Acreage.off||W.time-Acreage.D<DAY&&W.time>=Acreage.D)return;Acreage.D=W.time;for(const t of[...Folk.tribes.values()])Acreage.day(t)});
{const S0=Folk.siteScore;Folk.siteScore=function(x,y,t){const v=S0.apply(this,arguments);if(Acreage.off||v<-20)return v;const w=Acreage.want(t&&t.members?t.members.size:12),r=Acreage.room(x,y);return r<w?v-(1-r/w)*5:v};
 const P0=Folk.split;Folk.split=function(t,ppl,lead,feud){if(Acreage.off||lead||feud)return P0.apply(this,arguments);if(t.splitNo>W.time)return;const B0=Folk.bestSite;let held=0;Folk.bestSite=function(){const s=B0.apply(this,arguments);if(s&&Acreage.room(s.x,s.y)<Acreage.want(ppl.length*.4)*.6){held=1;return null}return s};
  try{return P0.apply(this,arguments)}finally{Folk.bestSite=B0;if(held&&W.time-t.splitAt>DAY){t.splitNo=W.time+YEAR*.7;Acreage.stats.held++}}};}

