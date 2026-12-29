/* ---- src/sim/sites.js ---- */
'use strict';
/* ===== Historical geography (Phase 10.5) =====
   Where history happened. Nothing is drawn or named that did not take place:
     Homes      Sites.L: every place where a people lived for a while: who, under which name, from when to when, how many at most, whose seat
                it was, why it was left, what stood there. Who comes back to an old place of their own takes up the old name.
     Fields     Sites.B: the ground on which peoples fought, all fights of one ground together (annals.js).
     Roads      Sites.R: trade roads that are no longer travelled, with the way they took (routes.js).
     Borders    the yearly map (atlas.js) is the memory: held(x,y) says who held a piece of ground and when, at(y) gives the borders of a year.
     Claims     a people does not forget the home it lost: land where its old home stood is worth more to it than soil and water (Geopol.worth), for
                as long as somebody tells of it; and when it looks for a new place to live, the old one is not a strange one.
   Old worlds: homes are read from the yearly maps, fields from the annals.
   Sites.off=1: nothing new is written, nothing acts. */
Object.assign(HIST_TYPES,{ret:{n:'An old home is lived in again',g:'rise',c:'#9fcf86'}});Object.assign(HIST_BASE,{ret:16});
Object.assign(HIST_WHY,{homesick:p=>'their elders had lived there'+(p?' until '+p+(p===1?' year':' years')+' before':'')});
GEO_WHY.home='their old home stands there';
const SITE_WHY={gone:'the last of them were gone',taken:'they went to live with another people',moved:'they moved on',hunger:'the land could not feed them any longer',war:'enemies had driven them out',disaster:'a disaster had destroyed it',sick:'a sickness had emptied it',water:'there was no water left',cold:'the cold drove them away'};
const Sites={
  off:0,L:[],B:[],R:[],id:1,acc:0,ad:0,MAX:420,stats:{made:0,left:0,again:0},
  reset(){this.L=[];this.B=[];this.R=[];this.id=1;this.acc=0;this.ad=0;this.fid=0;this.H=null;this.stats={made:0,left:0,again:0}},
  get(i){return this.L.find(s=>s.id===+i)||null},
  of(t){const s=t.site&&this.get(t.site);return s&&!s.end?s:null},
  name(s){return s.n[s.n.length-1][0]},
  last(s){return s.H[s.H.length-1]},
  years(s){let y=0;for(const h of s.H)y+=((h[4]||W.time)-h[3])/YEAR;return y},
  /* how much a place has meant */
  w(s){return Math.min(40,s.pk*.35)+Math.min(25,this.years(s)*.35)+(s.seat?18:0)+Math.min(12,(s.H.length-1)*4)+Math.min(14,(s.ev||[]).length*2)+(s.holy?10:0)},
  near(x,y,r){let b=null,d=r||6.5;for(const s of this.L){const q=Math.hypot(s.x-x,s.y-y);if(q<d){d=q;b=s}}return b},
  /* ---------- a people makes its home ---------- */
  open(t){const c=t.camp,s0=this.near(c.x,c.y);let s=s0,old=0;const kin=s&&this.mine(t,s);if(s&&!s.end){/* somebody still lives there: two peoples on one ground */const h=this.last(s);if(h[0]!==t.id){s=null}}
    if(s){old=s.end;const y=Math.round((W.time-s.end)/YEAR);if(old&&kin&&y>=2&&c.name!==this.name(s)&&!W.noSiteName){c.name=this.name(s)}s.H.push([t.id,t.name,c.name,W.time,0]);if(this.name(s)!==c.name)s.n.push([c.name,W.time]);s.end=0;s.why='';t.site=s.id;if(old&&y>=3&&s.pk>=12){this.stats.again++;this.told(t,s,old,y,kin)}else if(!old)return s;return s}
    s={id:this.id++,x:+c.x.toFixed(1),y:+c.y.toFixed(1),n:[[c.name,W.time]],H:[[t.id,t.name,c.name,W.time,0]],at:W.time,end:0,why:'',pk:t.members.size,pt:W.time,k:0,seat:0,holy:0,ev:[],b:{}};this.L.push(s);t.site=s.id;this.stats.made++;if(this.L.length>this.MAX)this.prune();return s},
  told(t,s,old,y,kin){if((s.pk||0)<14&&y<(kin?15:40))return;/* bands pitch their tents on each other's old hearths all the time: the place keeps it (s.H), the chronicle only what was a real village or is long ago */const h=s.H[s.H.length-2],o=h&&Historian.any(h[0]);Historian.file('ret',{key:'ret:'+s.id+':'+t.id+':'+Math.floor(W.time/DAY),P:[[t.id,'s']],t,k:'settlement',imp:3,x:s.x,y:s.y,text:'The '+t.name+(kin?' came back to '+this.name(s)+', which had been left '+y+' years before.':' settled at '+t.camp.name+', where '+(h?h[2]:'an old village')+' of the '+(h?h[1]:'old people')+' had stood until '+y+' years before.'),x0:Math.min(14,s.pk*.12),Y:kin?[['homesick',.7,1,0,y]]:[]})},
  /* is this a home of theirs, or of those they come from? */
  mine(t,s){const I=this.line(t);return s.H.some(h=>I.has(h[0]))},
  line(t){const M=this.LN||(this.LN=new Map()),q=M.get(t.id);if(q)return q;const S=new Set([t.id]);let p=t.parent,n=0;while(p&&n++<5&&!S.has(p)){S.add(p);const o=Historian.any(p);p=o?o.parent:0}if(M.size>120)M.clear();M.set(t.id,S);return S},
  /* why they left: what is known to have happened */
  whyLeft(t){if(t.members.size<2)return'gone';const f=k=>Historian.last(t,k,.7);if(Siege&&t.fleeing||f(['conquest']))return'war';const w=f(['war']);const e=f(['disaster']);if(e&&(e.h.now||{}).houses>2)return'disaster';if(f(['epidemic'])&&t.members.size<10)return'sick';const u=Eco.idx(t.camp);if(Eco.hwd()[u]>12)return'water';if(t.supply<.8||f(['famine']))return'hunger';if(Env.temp(u,true)<.12)return'cold';if(w&&(w.h.now||{}).dead>4)return'war';return'moved'},
  close(t,why){const s=this.of(t);t.site=0;if(!s)return null;const h=this.last(s);h[4]=W.time;s.end=W.time;s.why=why||'moved';s.k=0;const lived=(W.time-h[3])/YEAR;for(const b of Settle.of(t))if(b.done&&!SHELTER[b.kind].portable&&!SHELTER[b.kind].natural)s.b[b.kind]=(s.b[b.kind]||0)+1;
    /* a camp of one summer leaves nothing */if(s.H.length===1&&lived<1.5&&s.pk<30&&Object.keys(s.b).length<2){this.L=this.L.filter(q=>q!==s);return null}s.kn=Object.keys(t.knows).length;s.era=t.era||1;this.stats.left++;return s},
  day(t){if(!t.members.size)return;const c=t.camp;let s=this.of(t);if(t.moving)return;if(s&&Math.hypot(s.x-c.x,s.y-c.y)>7.5){this.close(t,'moved');s=null}if(!s)s=this.open(t);if(!s)return;const n=t.members.size;if(n>s.pk){s.pk=n;s.pt=W.time}if(c.name!==this.name(s)){s.n.push([c.name,W.time]);this.last(s)[2]=c.name}if(c.kind!=='camp')s.k=c.kind==='village'?2:1;if(t.vassals&&t.vassals.length||Courses.subj(t).length)s.seat=1;if(t.wonder)s.holy=1},
  /* events that happened there */
  mark(){const C=Chronicle.list,from=this.cid||0;let top=from;for(let i=C.length-1;i>=0&&C[i].id>from;i--){const e=C[i];top=Math.max(top,e.id);if((e.imp||1)<3||!e.t.length)continue;const t=Folk.tribes.get(e.t[0]),s=t&&this.of(t);if(s&&s.ev.length<24)s.ev.push(e.id)}this.cid=top},
  /* ---------- where they fought ---------- */
  fights(){const F=Annals.fights;let top=this.fid||0;for(let i=F.length-1;i>=0;i--){const f=F[i];if(f.id<=(this.fid||0))break;top=Math.max(top,f.id);this.fight(f)}this.fid=top},
  fight(f){const d=(f.A.dead||0)+(f.D.dead||0);if(!Number.isFinite(f.x+f.y)||d<1&&f.k!=='siege')return;let b=null,m=f.k==='sea'?9:7;for(const q of this.B){if(!!q.sea!==(f.k==='sea'))continue;const e=Math.hypot(q.x-f.x,q.y-f.y);if(e<m){m=e;b=q}}if(!b){b={id:this.id++,x:Math.round(f.x*10)/10,y:Math.round(f.y*10)/10,sea:f.k==='sea'?1:0,n:0,d:0,at:f.at,l:f.at,nm:'',top:0,F:[],T:[]};this.B.push(b)}
    b.n++;b.d+=d;b.at=Math.min(b.at,f.at);b.l=Math.max(b.l,f.at);if(d>=b.top){b.top=d;b.nm=f.name||f.base}for(const i of[f.A.t,f.D.t])if(i&&!b.T.includes(i)&&b.T.length<8)b.T.push(i);b.F.push([f.id,f.at,f.A.name,f.D.name,d,f.win==='A'?1:f.win==='D'?2:0,f.k]);if(b.F.length>12){b.F.sort((p,q)=>q[4]-p[4]);b.F.length=12}if(this.B.length>200){this.B.sort((p,q)=>q.d-p.d);this.B.length=180}},
  /* ---------- roads nobody travels any more ---------- */
  road(r,why){if(!(r.top>=2)||!r.P||r.P.length<4)return;const n=r.P.length/2,st=Math.max(1,Math.ceil(n/26)),P=[];for(let i=0;i<n;i+=st)P.push(r.P[i*2],r.P[i*2+1]);P.push(r.P[n*2-2],r.P[n*2-1]);const a=Historian.any(r.a),b=Historian.any(r.b),q=o=>o&&o.camp?o.camp.name:'a lost village';this.R.push({nm:r.nm||q(a)+' and '+q(b),a:r.a,b:r.b,sea:r.sea?1:0,from:r.at,to:W.time,top:r.top,n:r.n,why:why||'',P});if(this.R.length>70)this.R.splice(this.R.indexOf(this.R.slice().sort((p,q)=>p.top-q.top||p.to-q.to)[0]),1)},
  /* ---------- the borders of any year ---------- */
  snap(y){const S=Atlas.S;let b=null;for(const s of S)if(!b||Math.abs(s.y-y)<Math.abs(b.y-y))b=s;return b},
  who(s,x,y){const G=Atlas.G,i=Math.min(G-1,y/W.N*G|0)*G+Math.min(G-1,x/W.N*G|0);let k=0;for(let q=0;q<s.o.length;q+=2){k+=s.o[q];if(i<k)return s.o[q+1]}return 0},
  held(x,y){const L=[];for(const s of Atlas.S){const o=this.who(s,x,y),l=L[L.length-1];if(l&&l[0]===o)l[2]=s.y;else L.push([o,s.y,s.y])}return L.filter(l=>l[0])},
  /* ---------- homes that are not forgotten ---------- */
  homes(t){const c=this.HM&&this.HM.get(t.id);if(c&&W.time-c.at<YEAR*.5&&W.time>=c.at)return c.L;const I=this.line(t),L=[];for(const s of this.L){/* where they or those they came from still live, nothing was lost */if(!s.end&&I.has(this.last(s)[0]))continue;let v=0,to=0;for(const h of s.H)if(I.has(h[0])){const e=h[4]||W.time;to=Math.max(to,e);v+=Math.min(1,(e-h[3])/YEAR/25)*(h[0]===t.id?1:.6)}if(!v)continue;const y=(W.time-to)/YEAR,k=cl(v*(.5+Math.min(.7,s.pk/80)+(s.seat?.4:0))*Math.exp(-y/(t.knows.writing?85:40)));if(k>.12)L.push({s,k})}L.sort((a,b)=>b.k-a.k);(this.HM||(this.HM=new Map())).set(t.id,{at:W.time,L:L.slice(0,6)});if(this.HM.size>150)this.HM.clear();return L.slice(0,6)},
  /* ---------- clocks ---------- */
  prune(){const E=this.L.filter(s=>s.end).sort((a,b)=>this.w(a)-this.w(b)).slice(0,Math.ceil(this.MAX*.08)),S=new Set(E);this.L=this.L.filter(s=>!S.has(s))},
  tick(){for(const t of Folk.tribes.values())this.day(t);this.fights();this.mark()},
  /* an older world: homes from the yearly maps */
  adopt(){if(this.ad)return;this.ad=1;if(this.L.length)return;const N=W.N,at=y=>Math.max(0,(y-1)*YEAR),cur=new Map();for(const S of Atlas.S){const seen=new Set();for(const[i,x,y,n,nm]of S.c){seen.add(i);const X=x*N,Y=y*N,t=Historian.any(i),tn=t?t.name:(Atlas.T[i]||['a people'])[0];let s=cur.get(i);if(s&&Math.hypot(s.x-X,s.y-Y)>7.5){this.last(s)[4]=s.end=at(S.y);s.why='moved';s=null}
        if(!s){s=this.near(X,Y);if(s&&!s.end)s=null;if(s){s.H.push([i,tn,nm,at(S.y),0]);if(this.name(s)!==nm)s.n.push([nm,at(S.y)]);s.end=0;s.why=''}else{s={id:this.id++,x:+X.toFixed(1),y:+Y.toFixed(1),n:[[nm,at(S.y)]],H:[[i,tn,nm,at(S.y),0]],at:at(S.y),end:0,why:'',pk:n,pt:at(S.y),k:0,seat:0,holy:0,ev:[],b:{},old:1};this.L.push(s)}cur.set(i,s)}if(n>s.pk){s.pk=n;s.pt=at(S.y)}}
      for(const[i,s]of[...cur])if(!seen.has(i)){this.last(s)[4]=s.end=at(S.y);const t=Historian.any(i);s.why=t&&t.gone?'gone':'moved';cur.delete(i)}}
    for(const t of Folk.tribes.values()){const s=cur.get(t.id);if(s)t.site=s.id}for(const[i,s]of cur)if(!Folk.tribes.has(i)){this.last(s)[4]=s.end=W.time;s.why='gone'}
    this.L=this.L.filter(s=>!s.end||s.pk>=12||this.years(s)>=2);for(const r of Courses.R)for(const s of this.L)if(s.H.some(h=>h[0]===r.lord&&h[3]<=(r.end||W.time)&&(h[4]||W.time)>=r.at))s.seat=1;while(this.L.length>this.MAX)this.prune();
    this.fid=0;this.fights();this.cid=Chronicle.nid||0},
  mend(){const num=v=>typeof v==='number'&&isFinite(v),ob=o=>o&&typeof o==='object'&&!Array.isArray(o),ar=Array.isArray;this.L=ar(this.L)?this.L.filter(s=>ob(s)&&num(s.id)&&num(s.x)&&num(s.y)&&ar(s.n)&&s.n.length&&s.n.every(q=>ar(q)&&q[0])&&ar(s.H)&&s.H.length&&s.H.every(h=>ar(h)&&num(h[0])&&num(h[3]))):[];for(const s of this.L){for(const k of['at','end','pk','pt','k','seat','holy'])if(!num(s[k]))s[k]=0;if(!ar(s.ev))s.ev=[];if(!ob(s.b))s.b={}}
    this.B=ar(this.B)?this.B.filter(b=>ob(b)&&num(b.x)&&num(b.y)&&num(b.n)&&ar(b.F)&&ar(b.T)):[];this.R=ar(this.R)?this.R.filter(r=>ob(r)&&ar(r.P)&&r.P.every(num)&&num(r.to)):[];if(!num(this.id))this.id=1;for(const s of[...this.L,...this.B])if(s.id>=this.id)this.id=s.id+1;for(const k of['fid','cid','ad','acc'])if(!num(this[k]))this[k]=0;if(!ob(this.stats))this.stats={};for(const k of['made','left','again'])if(!num(this.stats[k]))this.stats[k]=0;this.HM=this.LN=null;
    for(const t of Folk.tribes.values())if(t.site&&!this.get(t.site))t.site=0;/* one roof: no place with two peoples at once */for(const s of this.L)if(!s.end){const h=this.last(s),t=Folk.tribes.get(h[0]);if(!t||t.site!==s.id){s.end=h[4]=h[4]||W.time;s.why=s.why||'gone'}}if(!this.off)this.adopt()},
};
SAVE_MODS.Sites=[()=>Sites,'off HM LN H'];
DV.on('worldReset',()=>Sites.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Sites.acc+=sd;if(Sites.acc<DAY)return;Sites.acc=0;if(!Sites.off)try{Sites.tick()}catch(e){console.error('Sites',e)}});
{const S=Sites,safe=f=>{try{return f()}catch(e){console.warn('Sites',e)}};
 const L0=Settle.leave;Settle.leave=function(t){if(!S.off&&t&&t.site)safe(()=>S.close(t,S.whyLeft(t)));return L0.apply(this,arguments)};
 const R0=Routes.lose;Routes.lose=function(r,a,b,why){if(!S.off)safe(()=>S.road(r,why));return R0.apply(this,arguments)};
 /* land where the old home stood */
 const W0=Geopol.worth;Geopol.worth=function(t,c){const r=W0.apply(this,arguments);if(S.off||!r[1]||!Geopol.V||!Geopol.V.land[c])return r;const H=S.homes(t);if(!H.length)return r;let v=0;for(const h of H)if(Geopol.cell(h.s.x,h.s.y)===c)v=Math.max(v,h.k*3.2);if(v>.2){r[1].home=Math.round(v*100)/100;r[0]+=v}return r};
 const C0=Geopol.call;Geopol.call=function(t,o,k){if(k==='home'&&!S.off){const C=arguments[7]||[],h=S.homes(t).find(h=>C.includes(Geopol.cell(h.s.x,h.s.y)));if(h)return'ground of '+S.name(h.s)+', their old home'}return C0.apply(this,arguments)};
 const F0=Folk.siteScore;Folk.siteScore=function(x,y,t){const v=F0.apply(this,arguments);if(S.off||!t||!t.id||v<-20||!S.HM)return v;const H=S.homes(t);let k=0;for(const h of H)if(h.s.end&&h.s.why!=='water'&&Math.hypot(h.s.x-x,h.s.y-y)<5)k=Math.max(k,h.k*(h.s.why==='hunger'&&W.time-h.s.end<YEAR*8?0:1));return v+k*.7};
 const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{S.mend()}catch(e){console.warn('Sites',e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
