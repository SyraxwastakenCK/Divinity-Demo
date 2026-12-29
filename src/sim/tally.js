/* ---- src/sim/tally.js ---- */
'use strict';
/* ===== The long count (Phase 10.9) =====
   Census (census.js) counts people, Annals (annals.js) counts wars, Legacy counts who follows which faith and lives by which ways, the Atlas keeps the
   borders. What none of them counts is written here once a year, and all of them are read together through one door: series(), over(), compare().
     R   rows [year of the count, years in the row, …TALLY_KEYS]; a number that was not counted is null and stays null
   When there are more than MAX rows the oldest pairs are joined: what is a state becomes the mean, what is an event becomes the sum. So nothing that
   happened is lost from the sums, however old the world grows. Rows are never invented: an older world has its counts from the books it kept (borders
   from the atlas, people and wars from their own counts); the rest begins on the day it was first counted.
   What is counted at the new year of year y happened in year y-1; series() puts it there. */
const TALLY_STATE=['realms','subj','top','own','homes','towns','seen','wealth','days','roads'],TALLY_EVENT=['gain','chg','fnd','left','dis','disd','fam','famd','epi','epid','wend','wlen','mig','made','gone','found','works','said'];
const TALLY_KEYS=TALLY_STATE.concat(TALLY_EVENT);
const TALLY_GROUPS={people:'People',peoples:'Peoples and realms',land:'Land and homes',war:'War',goods:'Trade and wealth',mind:'Knowledge and discovery',woe:'Hunger, sickness, disasters'};
const pc_=v=>Math.round(v*100)+'%',n0_=v=>Charts.n(Math.round(v)),n1_=v=>(Math.round(v*10)/10).toString();
/* g group, n name, src where it is read, ev it is an event (counted for ten years), of divided by, k factor */
const TALLY_M={
  pop:{g:'people',n:'People in the world',src:'world',f:n0_},born:{g:'people',n:'Born for 100 people a year',src:'world',ev:1,of:'pop',k:100,f:n1_},died:{g:'people',n:'Died for 100 people a year',src:'world',ev:1,of:'pop',k:100,f:n1_},life:{g:'people',n:'Age at death',src:'world',f:v=>n1_(v)+' years'},urban:{g:'people',n:'Live in towns',src:'world',f:pc_},gini:{g:'people',n:'Inequality of households',src:'world',f:pc_},
  peoples:{g:'peoples',n:'Peoples',src:'world',f:n1_},made:{g:'peoples',n:'New peoples in ten years',ev:1,k:10,f:n1_},gone:{g:'peoples',n:'Peoples that ended in ten years',ev:1,k:10,f:n1_},realms:{g:'peoples',n:'Realms with subjects',f:n1_},subj:{g:'peoples',n:'Peoples under a lord',f:pc_},top:{g:'peoples',n:'Share of the greatest realm',f:pc_},faiths:{g:'peoples',n:'Faiths',src:'world',f:n1_},
  own:{g:'land',n:'Land that belongs to somebody',f:pc_},gain:{g:'land',n:'Newly claimed land in ten years',ev:1,k:10,f:pc_},chg:{g:'land',n:'Land that changed hands in ten years',ev:1,k:10,f:pc_},homes:{g:'land',n:'Settlements',f:n1_},towns:{g:'land',n:'Towns',f:n1_},fnd:{g:'land',n:'Settlements founded in ten years',ev:1,k:10,f:n1_},left:{g:'land',n:'Settlements left in ten years',ev:1,k:10,f:n1_},mig:{g:'land',n:'Peoples that moved in ten years',ev:1,k:10,f:n1_},
  wars:{g:'war',n:'Wars begun in ten years',src:'war',ev:1,k:10,f:n1_},battles:{g:'war',n:'Fights in ten years',src:'war',ev:1,k:10,f:n1_},dead:{g:'war',n:'Fallen for 1000 people a year',src:'war',ev:1,of:'pop',k:1000,f:n1_},wlen:{g:'war',n:'Length of a war',ev:1,of:'wend',f:v=>n1_(v)+' years'},sol:{g:'war',n:'Under arms',src:'war',of:'pop',f:pc_},
  trades:{g:'goods',n:'Trade journeys for 100 people a year',src:'world',ev:1,of:'pop',k:100,f:n1_},roads:{g:'goods',n:'Trade roads in use',f:n1_},wealth:{g:'goods',n:'Wealth for each person',f:n1_},days:{g:'goods',n:'Food in store',f:v=>n1_(v)+' days'},
  techs:{g:'mind',n:'Things known somewhere',src:'world',f:n0_},seen:{g:'mind',n:'Of the world is known to somebody',f:pc_},found:{g:'mind',n:'Lands found in ten years',ev:1,k:10,f:n1_},works:{g:'mind',n:'Great works in ten years',ev:1,k:10,f:n1_},
  dis:{g:'woe',n:'Disasters in ten years',ev:1,k:10,f:n1_},disd:{g:'woe',n:'Killed by disasters for 1000 people a year',ev:1,of:'pop',k:1000,f:n1_},fam:{g:'woe',n:'Famines in ten years',ev:1,k:10,f:n1_},famd:{g:'woe',n:'Starved for 1000 people a year',ev:1,of:'pop',k:1000,f:n1_},epi:{g:'woe',n:'Pestilences in ten years',ev:1,k:10,f:n1_},epid:{g:'woe',n:'Died of them for 1000 people a year',ev:1,of:'pop',k:1000,f:n1_},
};
/* what is counted of one people (Census.row) */
const TALLY_T={pop:{n:'People',f:n0_},land:{n:'Land',f:n0_},days:{n:'Food in store',f:v=>n1_(v)+' days'},treasury:{n:'Treasury',f:n0_},techs:{n:'Things known',f:n0_},soldiers:{n:'Under arms',f:n1_},life:{n:'Age at death',f:v=>n1_(v)+' years',z:1},morale:{n:'Spirits',f:pc_},gini:{n:'Inequality of households',f:pc_},born:{n:'Born in a year',f:n1_,ev:1},died:{n:'Died in a year',f:n1_,ev:1}};
const Tally={
  off:0,R:[],yr:0,acc:0,from:0,MAX:360,
  reset(){this.R=[];this.yr=Folk.year?Folk.year():0;this.acc=0;this.from=0},
  /* ---------- counting ---------- */
  seen(){const m=Explore.m(),n=m*m,T=[...Folk.tribes.values()].filter(t=>t.map&&t.map.length===n&&t.members.size);let c=0;for(let i=0;i<n;i++)for(const t of T)if(t.map[i]){c++;break}return c/n},
  sea(){const G=Atlas.G,N=W.N;let c=0;for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(W.H[((j+.5)/G*N|0)*N+((i+.5)/G*N|0)]>=W.sea)c++;return Math.max(1,c)},
  /* the borders of one year against those of the year before */
  borders(a,b,land){let own=0,gain=0,chg=0;const B=Atlas.grid(b),A=a&&b.y-a.y===1?Atlas.grid(a):null;for(let i=0;i<B.length;i++){if(!B[i])continue;own++;if(A&&A[i]!==B[i])A[i]?chg++:gain++}const r=v=>Math.round(v/land*1e4)/1e4;return[r(own),A?r(gain):null,A?r(chg):null]},
  events(y){/* what happened in year y */const a=(y-1)*YEAR,b=y*YEAR,o={dis:0,disd:0,fam:0,famd:0,epi:0,epid:0,mig:0,made:0,gone:0,found:0,works:0,said:0,wend:0,wlen:0,fnd:0,left:0},C=Chronicle.list;for(let i=C.length-1;i>=0;i--){const e=C[i];if(e.at<a-YEAR)break;if(e.of&&e.k==='migration'&&e.at>=a&&e.at<b){const h=Historian.get(e.id);if(h&&h.h&&h.h.ty==='migration')o.mig++}if(e.at<a||e.at>=b||!e.h||e.of)continue;const t=e.h.ty,d=Math.max(0,(e.h.now||{}).dead||0,(e.h.now||{}).starved||0);if(t==='disaster'){if(e.h.w>=18)o.dis++;o.disd+=d}else if(t==='famine'){o.fam++;o.famd+=d}else if(t==='epidemic'){o.epi++;o.epid+=d}else if(t==='migration')o.mig++;else if(t==='founding'||t==='split')o.made++;else if(t==='fall'||t==='absorbed')o.gone++;else if(t==='land_found')o.found++;else if(t==='work'||t==='holy')o.works++;else if(t==='faith'||t==='schism')o.said++}
    for(const w of Annals.wars)if(w.end>=a&&w.end<b&&!w.old){o.wend++;o.wlen+=(w.end-w.at)/YEAR}o.wlen=Math.round(o.wlen*100)/100;for(const s of Sites.L){for(const h of s.H)if(h[3]>=a&&h[3]<b)o.fnd++;if(s.end>=a&&s.end<b)o.left++}return o},
  row(y){const o=this.events(y-1),T=[...Folk.tribes.values()].filter(t=>t.members.size),P=T.reduce((a,t)=>a+t.members.size,0)||1,r=v=>Math.round(v*1000)/1000;let w=0,d=0,sj=0,hi=0;for(const t of T){const n=t.members.size;w+=t.treasury||0;for(const b of Settle.of(t))if(b.hh&&b.hh.w!=null)w+=b.hh.w;d+=Math.min(400,Econ.days(t))*n;if(t.overlord)sj++}
    const L=Courses.R.filter(x=>!x.end);o.realms=L.filter(x=>x.M.some(m=>!m[2])).length;for(const t of T){if(t.overlord)continue;let n=t.members.size;for(const b of T)if(b.overlord===t.id)n+=b.members.size;hi=Math.max(hi,n)}o.subj=r(sj/Math.max(1,T.length));o.top=r(hi/P);o.wealth=Math.round(w/P*10)/10;o.days=Math.round(d/P*10)/10;o.homes=Sites.L.filter(s=>!s.end).length;o.towns=T.filter(t=>(t.era||1)>=2&&t.members.size>=40).length;o.seen=r(this.seen());o.roads=Routes.L.filter(q=>q.st==='open').length;
    const S=Atlas.S,s=S[S.length-1];if(s&&s.y===y)[o.own,o.gain,o.chg]=this.borders(S[S.length-2],s,this.sea());return[y,1,...TALLY_KEYS.map(k=>o[k]==null||!isFinite(o[k])?null:o[k])]},
  year(y){if(this.R.length&&this.R[this.R.length-1][0]>=y)return;if(!this.R.length)this.old(y);this.R.push(this.row(y));if(!this.from)this.from=y;/* what was still going on last year is known better now */for(const r of this.R.slice(-4,-1))if(r[1]===1&&r[0]>=this.from){const o=this.events(r[0]-1);for(const k of['dis','disd','fam','famd','epi','epid','mig','made','gone','found','works','said','wend','wlen'])r[2+TALLY_KEYS.indexOf(k)]=o[k]}if(this.R.length>this.MAX)this.fold()},
  /* the far past grows coarser, its sums stay */
  join(a,b){const n=a[1]+b[1],r=[b[0],n];TALLY_KEYS.forEach((k,j)=>{const x=a[j+2],y=b[j+2];if(j<TALLY_STATE.length)r.push(x==null?y:y==null?x:Math.round((x*a[1]+y*b[1])/n*1e4)/1e4);else r.push(x==null||y==null?null:Math.round((x+y)*1e4)/1e4)});return r},
  fold(){const R=this.R,h=R.length>>1,o=[];let i=0;for(;i+1<h;i+=2)o.push(this.join(R[i],R[i+1]));this.R=o.concat(R.slice(i))},
  /* a world from before the long count: only what its own books hold */
  old(y){const S=Atlas.S;if(S.length<4)return;const land=this.sea();S.forEach((s,i)=>{if(s.y>=y)return;const b=this.borders(S[i-1],s,land),o={own:b[0],gain:b[1],chg:b[2]};this.R.push([s.y,i&&s.y-S[i-1].y>1?s.y-S[i-1].y:1,...TALLY_KEYS.map(k=>o[k]==null?null:o[k])])});while(this.R.length>this.MAX)this.fold()},
  tick(){const y=Folk.year();if(y===this.yr||W.time-(y-1)*YEAR<DAY*1.5)return;this.yr=y;if(Folk.tribes.size||this.R.length)this.year(y)},
  /* ---------- reading ---------- */
  /* [[year, value, years, divisor]…] raw: value not yet divided by its measure */
  raw(k,src){if(src==='world'){const i=CENSUS_WORLD.indexOf(k);return Census.world.map(r=>[r[0],r[i],1])}if(src==='war'){const i={wars:1,battles:2,dead:3,sol:6}[k];return Annals.years.map(r=>[r[0],r[i],1])}const j=2+TALLY_KEYS.indexOf(k);return this.R.map(r=>[r[0],r[j],r[1]])},
  at(L,y){/* the nearest count of a list */let a=0,b=L.length-1;while(a<b){const m=(a+b)>>1;L[m][0]<y?a=m+1:b=m}const p=L[a],q=L[a-1];return q&&y-q[0]<p[0]-y?q:p},
  /* the counts of one measure, each [year, value for the chart, years, sum, divisor] */
  rows(k){const M=TALLY_M[k],L=this.raw(k,M.src),D=M.of?M.of==='pop'?Census.world.map(r=>[r[0],r[1],1]):this.raw(M.of):null,o=[],f=M.k||1;for(const q of L){if(q[1]==null||k==='life'&&!q[1])continue;const y=(M.ev?q[0]-1:q[0])-(q[2]-1)/2;let d=q[2];if(M.of){const p=D.length&&this.at(D,q[0]);if(!p||p[1]==null)continue;d=M.of==='pop'?(M.ev?p[1]*q[2]:p[1]):p[1];if(M.of!=='pop'&&!d)continue}else if(!M.ev){o.push([y,q[1],q[2],q[1]*q[2],q[2]]);continue}if(!d)continue;o.push([y,q[1]/d*f,q[2],q[1]*f,d])}return o},
  /* for a chart; events that are rare are drawn as the mean of the years around */
  series(k,n){const M=TALLY_M[k],L=this.rows(k);if(!M.ev||(n||0)<0)return L.map(q=>[Math.round(q[0]),q[1]]);const w=n||5,o=[];let a=0,b=0,s=0,d=0;for(let i=0;i<L.length;i++){while(b<L.length&&L[b][0]<=L[i][0]+w){s+=L[b][3];d+=L[b][4];b++}while(L[a][0]<L[i][0]-w){s-=L[a][3];d-=L[a][4];a++}if(d>0)o.push([Math.round(L[i][0]),Math.max(0,s/d)])}return o},
  /* one measure in a period: {v, n years counted, of years} */
  over(k,a,b){let s=0,d=0,n=0;for(const q of this.rows(k)){if(q[0]<a||q[0]>b)continue;s+=q[3];d+=q[4];n+=q[2]}return n&&d?{v:s/d,n:Math.min(n,b-a+1),of:b-a+1}:null},
  /* and of one people */
  own(t,k,a,b){const i=CENSUS_KEYS.indexOf(k),M=TALLY_T[k];let s=0,n=0;for(const r of t.hist||[]){const y=M.ev?r[0]-1:r[0];if(y<a||y>b||M.z&&!r[i])continue;s+=r[i];n++}return n?{v:s/n,n,of:b-a+1}:null},
  /* two periods side by side */
  compare(A,B,t){const o=[],K=t?TALLY_T:TALLY_M;for(const k in K){const a=t?this.own(t,k,A[0],A[1]):this.over(k,A[0],A[1]),b=t?this.own(t,k,B[0],B[1]):this.over(k,B[0],B[1]);if(!a&&!b)continue;o.push({k,g:K[k].g||'',n:K[k].n,a,b,f:K[k].f,x:a&&b?b.v-a.v:null})}return o},
  /* how much more or less, in words that a reader can check */
  word(a,b,f){if(!a||!b)return'not counted then';if(f&&f(a.v)===f(b.v))return'the same';const x=a.v,y=b.v;if(!x)return'from nothing';if(!y)return'none any more';const r=y/x;return r>=1.95?(r>=9.5?Math.round(r):Math.round(r*2)/2).toString()+' times that':r>1?Math.round((r-1)*100)+'% more':r<=.52?(1/r<2.25?'half of it':'1 in '+(1/r>=9.5?Math.round(1/r):Math.round(2/r)/2)):Math.round((1-r)*100)+'% less'},
  most(L,n){return L.filter(q=>q.a&&q.b&&q.f(q.a.v)!==q.f(q.b.v)&&q.a.n>=2&&q.b.n>=2).map(q=>[Math.abs(Math.log((q.b.v+1e-3)/(q.a.v+1e-3))),q]).sort((a,b)=>b[0]-a[0]).slice(0,n||4).map(q=>q[1])},
  /* who followed what: shares of all people, [[id, name, [[year, share]…]]…], the greatest first; the rest is not hidden */
  shares(which,n){const F=Object.values(which==='faith'?Legacy.F:Legacy.C).filter(f=>f.S.length),pop=Census.world.map(r=>[r[0],r[1],1]);if(!pop.length)return[];const L=F.map(f=>[f.id,f.name,f.S.map(s=>[s[0],Math.min(1,s[1]/Math.max(1,this.at(pop,s[0])[1]))])]).filter(f=>f[2].some(p=>p[1]>0));const top=f=>Math.max(...f[2].map(p=>p[1]));L.sort((a,b)=>top(b)-top(a)||a[0]-b[0]);return L.slice(0,n||5)},
  lead(which,a,b){let m=null;for(const f of Object.values(which==='faith'?Legacy.F:Legacy.C)){const L=f.S.filter(s=>s[0]>=a&&s[0]<=b);if(!L.length)continue;const v=L.reduce((x,s)=>x+s[1],0)/L.length;if(v>0&&(!m||v>m.v))m={name:f.name,v,id:f.id}}if(!m)return null;const p=this.over('pop',a,b);m.s=p?Math.min(1,m.v/p.v):null;return m},
  /* ---------- periods worth looking at ---------- */
  first(){const a=[Census.world[0]&&Census.world[0][0],this.R[0]&&this.R[0][0]].filter(v=>v!=null);return a.length?Math.max(1,Math.min(...a)-1):1},
  periods(){const y=Folk.year(),f=this.first(),L=[],n=y-f,s=n<=60?10:n<=160?25:n<=700?50:n<=2000?100:n<=5000?250:500;L.push(['The last '+Math.min(s,Math.max(1,n))+' years',Math.max(f,y-s),y],['The first '+Math.min(s,Math.max(1,n))+' years',f,Math.min(y,f+s-1)]);for(let a=Math.floor((f-1)/s)*s+1;a<=y;a+=s){const e=Math.min(y,a+s-1);if(e-Math.max(a,f)>=4)L.push(['Years '+Math.max(a,f)+' to '+e,Math.max(a,f),e])}
    for(const h of Narr.L.filter(h=>/^(peace|strife|gold|realm)$/.test(h.k)&&((h.end||W.time)-h.at)/YEAR>=8).sort((a,b)=>b.w-a.w).slice(0,10))L.push([h.title,Math.max(f,Folk.year(h.at)),h.end?Folk.year(h.end):y]);for(const e of Historian.list({min:50,n:200}).filter(e=>Folk.year(e.at)>f+9&&Folk.year(e.at)<y-9).sort((a,b)=>b.h.w-a.h.w).slice(0,4)){const m=Folk.year(e.at),n=HIST_TYPES[e.h.ty].n.toLowerCase()+' of year '+m;L.push(['20 years before the '+n.replace(/^(a|an|the) /,''),Math.max(f,m-20),m-1],['20 years after the '+n.replace(/^(a|an|the) /,''),m+1,Math.min(y,m+20)])}
    return L.filter((q,i)=>q[2]>=q[1]&&L.findIndex(p=>p[0]===q[0])===i)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v),m=TALLY_KEYS.length+2;this.R=Array.isArray(this.R)?this.R.filter(r=>Array.isArray(r)&&num(r[0])&&num(r[1])&&r[1]>0):[];let l=-1e9;this.R=this.R.filter(r=>{if(r[0]<=l)return false;l=r[0];while(r.length<m)r.push(null);r.length=m;for(let i=2;i<m;i++)if(r[i]!=null&&!num(r[i]))r[i]=null;return true});if(!num(this.yr))this.yr=0;if(!num(this.from))this.from=0;if(!this.R.length&&Census.world.length>3){this.old(Folk.year()+1);this.yr=Folk.year()}},
};
SAVE_MODS.Tally=[()=>Tally,'off MAX acc'];
DV.on('worldReset',()=>Tally.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G||Tally.off)return;Tally.acc+=sd;if(Tally.acc<DAY/2)return;Tally.acc=0;try{Tally.tick()}catch(e){console.error('Tally',e)}});
{const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Tally.mend()}catch(e){console.warn('Tally',e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
