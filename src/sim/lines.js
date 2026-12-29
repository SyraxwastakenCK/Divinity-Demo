/* ---- src/sim/lines.js ---- */
'use strict';
/* ===== Phase 8.9: families across the generations =====
   Parents, children, couples, clans (people.js), households with wealth, debts and heirs (urban.js, mobility.js), ruling houses
   (polity.js), noble houses (nobles.js) were there, and stay what counts from day to day. This is only their thread through time:
     p.lin     the line somebody belongs to: that of the mother or of the father, as their people reckons it (culture.lineage)
     Lines.L   {id:{nm, t home, f founder, at, g generations, n living, w wealth of its households, pk its best rank and when,
               rep what people think of it -1..1, occ what they do and for how many generations, off offices it held, br where
               branches live, D what is told of it}}. Only lines worth telling of are kept once nobody is left
     name      a family name carries weight: marriages, offices, credit, suspicion. It is earned and lost by what its members do:
               serving, making, teaching, winning on one side; courts, debts, stolen money on the other. It fades in a lifetime
     trade     children tend to do what the family has always done, and start with something of the skill
     kin       a rich branch does not let the poor one starve; whoever moves away writes for the others to come
     rise and fall  of a line are told when they happen, and by what
   Lines.off=1: nothing of this happens. */
const LIN_RANK=['nobody of note','known in the lane','respected','a leading family','a great house'];
const Lines={
  off:0,L:{},nid:1,h:[],stats:{rose:0,fell:0,out:0,aid:0,came:0,trade:0},
  reset(){this.L={};this.nid=1;this.h=[];for(const k in this.stats)this.stats[k]=0},
  get(p){return p&&p.lin?this.L[p.lin]:null},
  name(f){return f.name.split(' ')[0]},
  found(p,t){const id=this.nid++;this.L[id]={id,nm:this.name(p),t:t?t.id:0,tn:t?t.name:'',f:p.id,fn:p.name,at:Math.max(0,W.time-Math.max(0,p.age-16)*YEAR),g:1,n:1,w:0,rk:0,pk:0,pkT:0,rep:0,occ:'',og:0,off:0,br:{},D:[]};p.lin=id;p.lg=1;return this.L[id]},
  /* whose line a child belongs to */
  join(c,t){const mo=t&&t.culture&&t.culture.lineage==='mother',A=[mo?c.mother:c.father,mo?c.father:c.mother];for(const i of A){const q=i&&Folk.byId.get(i);if(q&&q.lin&&this.L[q.lin]){c.lin=q.lin;c.lg=(q.lg||1)+1;const L=this.L[c.lin];if(c.lg>L.g)L.g=c.lg;return L}}return null},
  tell(L,x){L.D.push({x,at:W.time});if(L.D.length>9)L.D.splice(1,1)},
  esteem(p,v,why){const L=this.get(p);if(this.off||!L)return;L.rep=cl(L.rep+v/Math.sqrt(Math.max(1,L.n/4)),-1,1);if(why&&Math.abs(v)>=.12)this.tell(L,why)},
  day(t){if(this.off)return;const ppl=Folk.member(t);if(!ppl.length)return;
    /* the old first, so that children find a line to belong to */
    const N=ppl.filter(p=>!p.lin||!this.L[p.lin]);if(N.length){N.sort((a,b)=>b.age-a.age);for(const p of N)if(!this.join(p,t))this.found(p,t)}
    if(t.moving||ppl.length<8)return;const by=new Map();for(const p of ppl){let a=by.get(p.lin);if(!a)by.set(p.lin,a=[]);a.push(p)}
    for(const[id,M]of by){const L=this.L[id];if(!L)continue;if(L.t===t.id||!Folk.tribes.has(L.t)||!L.n){L.t=t.id;L.tn=t.name;this.look(t,L,M)}else L.br[t.id]=M.length}
    this.aid(t,by);t.lnT=W.time},
  /* once a day for each line at home: how it stands */
  look(t,L,M){L.n=M.length;const S=new Set();let w=0,b=0,o=0,sc=0;const R={};for(const p of M){const h=Society.hh(p);if(h&&h.id&&!S.has(h.id)&&(h.head===p.id||M.some(q=>q.id===h.head))){S.add(h.id);w+=h.w;b=Math.max(b,Society.st(t,SOC_CLASS[h.cl]?h.cl:'kin'))}if(p.post||Object.values(t.council||{}).includes(p.id))o++;if(p.id===t.chief)o+=3;if(p.id===t.shaman)o++;if(p.age>=16&&p.age<62&&SOC_CRAFT[p.role]||/^(farmer|herder|fisher|hunter|merchant|scribe|priest|soldier|builder)$/.test(p.role))R[p.role]=(R[p.role]||0)+1}
    L.w=+w.toFixed(2);L.hs=S.size;L.o=o;if(o>(L.off||0))L.off=o;L.rep=+(L.rep*.9985).toFixed(4);
    const k=Object.keys(R).sort((x,y)=>R[y]-R[x])[0];if(k&&k!==L.occ&&(R[k]>(R[L.occ]||0)+1||!R[L.occ])){L.occ=k;L.og=L.g}
    /* standing: means, offices, name, number */
    sc=w*.32+b/100*1.4+o*.8+L.rep*1.3+Math.min(1,M.length/14)*.7;const rk=sc>5.4?4:sc>3.7?3:sc>2.3?2:sc>1.2?1:0;L.sc=+((L.sc==null?sc:L.sc)*.92+sc*.08).toFixed(3);const r1=L.sc>5.4?4:L.sc>3.7?3:L.sc>2.3?2:L.sc>1.2?1:0;if(r1===L.rk)return;const was=L.rk;L.rk=r1;
    if(r1>L.pk){L.pk=r1;L.pkT=W.time}const old=(W.time-L.at)/YEAR>1.5;if(!old)return;
    if(r1>was&&r1>=3&&L.told!==r1){L.told=r1;this.stats.rose++;const why=o>=3?'the seat is theirs':o?'they serve where things are decided':w>9?'their chests are full':L.rep>.35?'people trust the name':'they are many, and they hold together',x='The '+L.nm+' family became '+LIN_RANK[r1]+' at '+t.camp.name+': '+why;this.tell(L,x);if(r1===4||Math.random()<.4)Doings.say(t,'linup',YEAR*2,x+'.'+(L.g>2?' It took them '+L.g+' generations.':''),'society');if(r1===4&&L.g>2&&typeof History!=='undefined')History.add(t,'The '+L.nm+' family rose to be one of the great houses of the '+t.name+'.','society')}
    else if(r1<was&&L.pk>=3&&r1<=1&&L.told>1){L.told=r1;this.stats.fell++;const why=L.rep<-.25?'no one trusted the name any more':w<1?'nothing was left in the house':M.length<3?'there were too few of them left':'others had taken their places',x='The '+L.nm+' family, once '+LIN_RANK[L.pk]+', is '+LIN_RANK[r1]+' now: '+why;this.tell(L,x);Doings.say(t,'lindn',YEAR*2,x+'.','society')}},
  /* kin help kin */
  aid(t,by){if(Math.random()>.5)return;for(const[id,M]of by){if(M.length<4)continue;const H=new Map();for(const p of M){const h=Society.hh(p);if(h&&h.id&&h.head===p.id)H.set(h.id,h)}if(H.size<2)continue;const A=[...H.values()].sort((a,b)=>a.w-b.w),p=A[0],r=A[A.length-1];if(p.w<.55&&r.w>2.4){const v=Math.min(.3,r.w*.06);r.w-=v;p.w+=v;this.stats.aid++;const a=Folk.byId.get(p.head),b=Folk.byId.get(r.head);if(a&&b){Psyche.bond(a,b,.1);if(Math.random()<.12)Folk.note(a,'Got through the winter with what '+b.name+' sent over')}}}},
  yearly(y){const live=new Set();for(const p of Folk.list)if(p.lin&&!p.dead)live.add(p.lin);let g=0,b=0,k=0,old=0;for(const id in this.L){const L=this.L[id];if(!live.has(+id)){if(!L.end){L.end=W.time;L.n=0;this.stats.out++;if(L.pk>=3&&L.g>1){const t=Folk.tribes.get(L.t);this.tell(L,'The last of them died');if(t)Doings.say(t,'linend',YEAR*3,'With the last of them the '+L.nm+' family of the '+t.name+' came to an end. For '+L.g+' generations everyone had known the name.','society')}}if(L.pk<2||W.time-L.end>YEAR*60)delete this.L[id];continue}k++;if(L.rk>=3)g++;if(L.g>old)old=L.g;if(Object.keys(L.br).length)b++;L.br={}}
    /* many ended ones: the least told go first */const E=Object.values(this.L).filter(L=>L.end);if(E.length>150){E.sort((a,b)=>a.pk-b.pk||a.end-b.end);for(const L of E.slice(0,E.length-150))delete this.L[L.id]}
    if(k)this.h.push({y,k,g,b,o:old,u:this.stats.rose,d:this.stats.fell});if(this.h.length>240)this.h=this.h.filter((x,i)=>i%2||i>this.h.length-40)},
  mend(){const num=v=>typeof v==='number'&&isFinite(v);if(!this.stats||typeof this.stats!=='object')this.stats={};for(const k of['rose','fell','out','aid','came','trade'])if(!num(this.stats[k]))this.stats[k]=0;if(!Array.isArray(this.h))this.h=[];this.h=this.h.filter(r=>r&&num(r.y)&&num(r.k));if(!this.L||typeof this.L!=='object'||Array.isArray(this.L))this.L={};let m=0;for(const id in this.L){const L=this.L[id];if(!L||L.id!==+id||!L.nm){delete this.L[id];continue}m=Math.max(m,L.id);for(const k of['at','g','n','w','rk','pk','rep','og','off'])if(!num(L[k]))L[k]=k==='g'?1:0;if(!Array.isArray(L.D))L.D=[];L.D=L.D.filter(d=>d&&d.x);if(!L.br||typeof L.br!=='object')L.br={};L.rk=cl(L.rk|0,0,4);L.pk=cl(L.pk|0,0,4)}if(!num(this.nid)||this.nid<=m)this.nid=m+1;for(const p of Folk.list)if(p.lin&&!this.L[p.lin])p.lin=0},
};
DV.on('worldReset',()=>Lines.reset());DV.on('personBorn',(c,m)=>{if(Lines.off)return;const t=Folk.tribes.get(c.tribe);try{Lines.join(c,t)}catch(e){console.warn('Lines',e)}});
SAVE_MODS.Lines=[()=>Lines,'off'];
{const U=SaveGame.unpack;SaveGame.unpack=function(S){const r=U.apply(this,arguments);try{Lines.mend()}catch(e){console.warn('Lines',e)}return r}}
{const D=Society.day;Society.day=function(t){const r=D.apply(this,arguments);try{const y=Folk.year(),H=Lines.h;if(!Lines.off&&(!H.length||H[H.length-1].y<y))Lines.yearly(y);Lines.day(t)}catch(e){console.error('Lines',e)}return r};
 /* a good name opens doors */
 const S=Psyche.suit;Psyche.suit=function(p,q){let v=S.apply(this,arguments);if(!Lines.off){const a=Lines.get(p),b=Lines.get(q);if(a&&b&&a!==b)v+=cl((b.rep+a.rep)*.06+Math.min(3,b.rk)*.02-Math.abs(a.rk-b.rk)*.025*(1+(Traditions.s(Folk.tribes.get(p.tribe),'matched')||0)),-.12,.14)}return v};
 const P=Institutions.pick;Institutions.pick=function(t,I,k,ppl){if(Lines.off||Math.random()>.4)return P.apply(this,arguments);const A=ppl.filter(p=>{const L=Lines.get(p);return L&&(L.rep>.12||L.rk>=3)&&L.rep>-.1});const a=[...arguments];if(A.length>=3){a[3]=A;const r=P.apply(this,a);if(r)return r}return P.apply(this,arguments)};
 /* what people do adds up */
 const F=Psyche.fame;Psyche.fame=function(p,v){const r=F.apply(this,arguments);if(v)Lines.esteem(p,cl(v,-.4,.4)*.35);return r};
 const C=Order.court;Order.court=function(t,c,s){const r=C.apply(this,arguments);if(s&&c&&c.st==='tried'&&c.out!=='let off')Lines.esteem(s,-.09-CRIMES[c.k].sev*.03,CRIMES[c.k].sev>=1.5?s.name+' was sentenced for '+CRIMES[c.k].name:'');return r};
 const G=Rule.found;Rule.found=function(t,p){const r=G.apply(this,arguments);Lines.esteem(p,-.3,p.name+' was found with their hands in the treasury');return r};
 const W1=Folk.chooseChief;Folk.chooseChief=function(t){const a=t.chief,r=W1.apply(this,arguments),p=t.chief!==a&&Folk.byId.get(t.chief);if(p)Lines.esteem(p,.22,p.name+' became '+(Polity.title(t,p)||'chief')+' of the '+t.name);return r};
 /* those who left send for the others: a people where relatives live already is the first one thinks of (migration.js) */
 const X=Exodus.hosts;Exodus.hosts=function(t){const r=X.apply(this,arguments);if(Lines.off||!r||!r.length)return r;const B={};for(const id of t.members){const L=Lines.get(Folk.byId.get(id));if(L)for(const k in L.br)B[k]=(B[k]||0)+1}let c=0;for(const h of r)if(B[h.o.id]){h.s+=Math.min(.16,B[h.o.id]*.02);h.R.push([.05,'relatives have written from there']);c=1}return c?r.sort((a,b)=>b.s-a.s):r};
 const J=Folk.join;Folk.join=function(p,t){const L=p&&!Lines.off&&Lines.get(p),k=L&&t&&t.id!==p.tribe&&(L.br[t.id]||L.t===t.id);const r=J.apply(this,arguments);if(k)Lines.stats.came++;return r}}
/* coming of age in a family of craftspeople */
DV.on('simStep',()=>{const y=W&&Math.floor(W.time/(DAY*2));if(Lines.off||!W||Lines.cT===y||!Folk.list)return;Lines.cT=y;for(const p of Folk.list){if(p.lOc||p.age<14||p.age>17||p.dead)continue;p.lOc=1;const L=Lines.get(p);if(!L||!L.occ||L.g<2)continue;const k=L.occ==='hunter'?'hunt':L.occ==='builder'?'build':SOC_CRAFT[L.occ]?'craft':null;if(!k)continue;const h=Society.hh(p);p.skill[k]=Math.min(1,(p.skill[k]||0)+Math.min(.16,.05+.02*L.g));Lines.stats.trade++;if(k==='craft'&&!p.lrnBy&&h&&Math.random()<.35)Folk.note(p,'Grew up between the tools of the '+L.nm+' family')}});

;
