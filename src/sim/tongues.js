/* ---- src/sim/tongues.js ---- */
'use strict';
/* ===== The land and its speech =====
   Every people used to speak something thrown together from random syllables: each name was well formed, and none told where it came from. Now a speech belongs to one
   of the traditions in content/tongues.js. Which one, the land decides where a people first stands: the sands always speak like the sands. A language takes from its tradition
   one of two forms for each concept, a few sound changes, its own way to name peoples and houses, and a name; from then on it lives as before (daughters, drift, borrowed words).
     L.tr       the tradition; a language without it is one of the old random ones (they are still made for the names of worlds)
     L.how      which of the ways to build a name of a people [0] and of a house [1] it uses
     L.turned   the tradition it was before: a people that settles in the sands takes their speech over, and keeps a quarter of its own words
   Worlds from before: every family of languages takes a tradition when the world is opened. Whoever and whatever has a name keeps it, and so does the language itself. */
const TONGUE_STYLE={sand:'hard',steppe:'hard',north:'clustered',woods:'flowing',rivers:'clustered',coast:'flowing',south:'open',isles:'open'};
const TONGUE_SHAPE={sand:{CVC:5,CV:4},steppe:{CVC:5,CV:4,V:1},north:{CVC:5,CCVC:3},woods:{CV:4,CVC:4},rivers:{CV:5,CCVC:3},coast:{CV:5,CVC:4,VC:1},south:{CV:7,CCV:2},isles:{CV:7,V:3}};
/* what is put to a stem: m, f and plural also serve the names of gods and faiths; god: [his endings, her endings] */
const TONGUE_END={
  sand:{m:'an',f:'a',clan:'i',place:'iya',plural:'at',god:[['an','il'],['at','ay']]},steppe:{m:'tay',f:'ana',clan:'oglu',place:'kent',plural:'lik',god:[['gan','khan'],['umay','ana']]},
  north:{m:'mund',f:'dis',clan:'ing',place:'stad',plural:'en',god:[['nir','var'],['nna','gerd']]},woods:{m:'an',f:'wen',clan:'mac',place:'dun',plural:'as',god:[['os','nus'],['ona','wen']]},
  rivers:{m:'mir',f:'mira',clan:'ov',place:'grad',plural:'ba',god:[['bog','un'],['ana','osha']]},coast:{m:'ias',f:'ia',clan:'ides',place:'polis',plural:'eia',god:[['on','eus'],['eia','one']]},
  south:{m:'ni',f:'na',clan:'kwa',place:'ni',plural:'ni',god:[['nga','mbe'],['wa','ma']]},isles:{m:'tane',f:'hine',clan:'ati',place:'nui',plural:'nga',god:[['nui','loa'],['hine','lea']]}};
/* a place: what stands before the word or after it, by the lie of the land ('' = anywhere) */
const TONGUE_PLACE={
  sand:{pre:{river:['Wadi'],lake:['Bir','Birkat'],spring:['Ayn'],sea:['Marsa','Ras'],mountain:['Jabal'],hill:['Tall'],grass:['Marj'],forest:['Wadi','Rawdat'],'':['Dar','Qasr','Hisn']}},
  steppe:{suf:{river:['su','irmak'],lake:['kol','naur'],sea:['dengiz','kum'],mountain:['tau','kaya'],hill:['tepe'],'':['kent','balik','yurt','orda']}},
  north:{suf:{river:['foss','vad'],lake:['vatn','nes'],sea:['vik','havn','nes'],mountain:['fell','berg'],hill:['haug','holm'],forest:['lund','vid'],'':['stad','heim','gard','by','thorp']}},
  woods:{pre:{river:['Aber','Inver'],lake:['Lin','Inis'],sea:['Aber','Pen','Inis'],mountain:['Ben','Pen'],hill:['Dun','Bryn'],forest:['Coed','Lan'],'':['Caer','Tre','Dun','Bal','Lan']}},
  rivers:{suf:{river:['brod','reka'],lake:['pleso','ovo'],sea:['pomor','pol'],mountain:['gora','grad'],hill:['holm','gora'],forest:['bor','ovo'],'':['grad','ovo','itsa','ov','insk']}},
  coast:{suf:{sea:['ria','polis','ene'],mountain:['akra','ossos'],'':['polis','ia','ene','ossos','aia']}},
  south:{pre:{river:['Lu','Ru'],lake:['Nya','Lu'],sea:['Pwa','Mo'],mountain:['Kili','Ntaba'],'':['Ki','Bu','Ma','Ku','Ka']},suf:{'':['ni','kwe','ndala']}},
  isles:{pre:{river:['Wai'],lake:['Wai','Roto'],sea:['Hana','Motu','Whanga'],mountain:['Mauna','Puke'],hill:['Puke'],'':['Hale','Rangi','Papa','Te']}}};
const TONGUE_WORDS=['moon','sun','star','wolf','deer','bear','bird','stone','tree','gold','red','white','black','green','great','old','new','high','strong','storm','spring','salt','dawn','fire'];
const TONGUE_CLANS=['deer','wolf','bear','bison','river','stone','fire','sun','moon','tree','star','storm','spring','bone','snow','hill','lake','swift','strong','red','white','black'];
const Tongue={
  off:false,DRY:12,
  tr(L){return L&&L.tr&&TONGUES[L.tr]?TONGUES[L.tr]:null},
  words:{},
  forms(k,c){const M=this.words[k]||(this.words[k]=(()=>{const A=TONGUES[k].L.trim().split(/\s+/),o={};for(let i=0;i<A.length;i+=2)o[A[i]]=A[i+1].split('/');return o})());return M[c]||null},
  /* ---------- which speech the land gives ---------- */
  sands(x,y){const i=(y|0)*W.N+(x|0),h=HAB[Env.hk[i]];return h==='desert'||h==='oasis'||!!(Veg.DD&&Veg.DD[i]<=9)},   /* the same land that gives the houses of the desert (Wonders.desert) */
  land(x,y){const N=W.N,c={};let n=0,sea=0,T=0;for(let dy=-15;dy<=15;dy+=3)for(let dx=-15;dx<=15;dx+=3){const X=(x|0)+dx,Y=(y|0)+dy;if(X<0||Y<0||X>=N||Y>=N){sea++;n++;continue}const i=Y*N+X;n++;if(W.H[i]<W.sea){sea++;continue}const h=HAB[Env.hk[i]];c[h]=(c[h]||0)+1;T+=W.T[i]}
    const l=Math.max(1,n-sea);for(const h in c)c[h]/=l;return{c,sea:sea/n,T:T/l}},
  weigh(x,y){const{c,sea,T}=this.land(x,y),g=h=>c[h]||0,cold=cl((.42-T)/.12),hot=cl((T-.6)/.12),mild=1-Math.max(cold,hot);
    const w={north:cold*2+(g('taiga')+g('tundra')+g('snow'))*2,steppe:g('steppe')*2.6+g('grass')*.35,south:hot*(1-sea)*1.3+g('savanna')*1.6,isles:(hot+mild*.3)*Math.max(0,sea-.38)*5,coast:(mild+hot*.35)*(Math.min(sea,.6)*1.9+g('mountain')*.5),woods:mild*(g('forest')*1.5+g('wetland')*.5+.2),rivers:mild*(g('forest')*.6+g('grass')*.9+.25)};
    return w},
  pick(x,y,r){if(this.sands(x,y))return'sand';const w=this.weigh(x,y),n={};for(const t of Folk.tribes.values())if(t.lang&&t.lang.tr)n[t.lang.tr]=(n[t.lang.tr]||0)+1;   /* the more peoples speak so already, the rarer it arises anew */
    let s=0;for(const k in w){w[k]=Math.pow(Math.max(0,w[k]),1.7)/(1+(n[k]||0)*.45);s+=w[k]}if(!(s>0))return'rivers';let q=r()*s;for(const k in w){q-=w[k];if(q<=0)return k}return'rivers'},
  at(x,y,seed){if(this.off)return Lang.make(seed);try{return this.make(seed,this.pick(x,y,langRng(seed^0x5bd1)))}catch(e){console.warn('Tongue',e);return Lang.make(seed)}},
  /* ---------- a language ---------- */
  make(seed,k){const r=langRng(seed),D=TONGUES[k],E=TONGUE_END[k],L={seed,tr:k,style:TONGUE_STYLE[k],C:{},V:{},shape:TONGUE_SHAPE[k],len:[1,2],clus:[],r,order:r()<.8?D.order:wpick(r,{SOV:4,SVO:3,VSO:1.5}),adj:D.adj,gen:'particle',lineage:r()<.7?'father':'mother',lex:{},used:new Set(),how:[r()<.6?0:1,r()<.6?0:1]};
    L.shifts=D.S.filter(()=>r()<.2).slice(0,2);for(const e of['m','f','clan','place','plural'])L[e]=E[e];
    for(const c of LEX_CONCEPTS){const F=this.forms(k,c);if(!F)continue;let w=this.sc(L,F[r()<.55?0:1]||F[0]);if(langBad(w))w=F.find(f=>!langBad(f))||w+'ai';L.lex[c]=w;L.used.add(w)}
    for(const c of LEX_CONCEPTS)Lang.lex(L,c);
    this.sounds(L);L.of=L.lex.people;L.name=this.ethnic(L);L.people=cap(L.lex.people);return L},
  sc(L,w){for(const[a,b]of L.shifts||[]){a.lastIndex=0;w=w.replace(a,b)}return this.tidy(w)||'a'},
  tidy:w=>w.replace(/(.)\1\1+/g,'$1$1').replace(/([aeiou])\1\1*/g,'$1').replace(/([sgkt]h)\1/g,'$1').replace(/^([^aeiouy])\1/,'$1'),
  /* the sounds it uses, counted from its words */
  sounds(L){const C={},V={};for(const w of Object.values(L.lex))for(const s of w.match(/kh|gh|sh|zh|dh|th|ch|ph|ng|[a-z]/g)||[]){const o=/^[aeiou]$/.test(s)?V:C;o[s]=(o[s]||0)+1}const by=o=>Object.fromEntries(Object.entries(o).sort((a,b)=>b[1]-a[1]));L.C=by(C);L.V=by(V)},
  taken(n){for(const t of Folk.tribes?Folk.tribes.values():[])if(t.lang&&t.lang.name===n)return true;return(Folk.graveyard||[]).some(t=>t.lang&&t.lang.name===n)},
  ethnic(L){const D=TONGUES[L.tr],E=D.E.split(' '),r=L.r,p=()=>E[Math.floor(r()*E.length)],v=/^([^aeiouy]*[aeiouy]+)/;let n='';for(let i=0;i<24;i++){const a=p(),b=p();n=r()<.3?a:(a.match(v)||[a])[0]+b.replace(v,'');
      n=this.sc(L,n);if(D.e&&(!/reo/.test(D.e)||r()<.2))n=/^[aeiou]/.test(D.e)?n.replace(/[aeiou]+$/,'')+D.e:n+D.e;n=cap(n);if(n.length>4&&!langBad(n)&&!this.taken(n))break}return n},
  /* a daughter: one or two sound changes nobody made before, and here and there the other word of the two */
  derive(P,seed){const r=langRng(seed),L=Object.assign({},P,{seed,r,lex:{},used:new Set(),parent:P.name,family:P.family||P.name,how:(P.how||[0,0]).slice()}),words=Object.values(P.lex),have=new Set((P.shifts||[]).map(x=>x[2]));
    const live=TONGUES[P.tr].S.filter(([a,b,n])=>!have.has(n)&&words.filter(w=>{a.lastIndex=0;return a.test(w)}).length>=3),own=live.filter(()=>r()<.3).slice(0,2);if(!own.length&&live.length)own.push(live[Math.floor(r()*live.length)]);
    L.shifts=(P.shifts||[]).concat(own);L.changes=own.map(x=>x[2]);L.depth=(P.depth||0)+1;delete L.turned;const lent=new Set((P.loans||[]).map(x=>x.c));if(P.loans)L.loans=P.loans.slice();
    for(const c in P.lex){let w=P.lex[c];const F=this.forms(P.tr,c);if(F&&!lent.has(c)&&r()<(own.length?.1:.25)){const o=F[r()<.5?0:1];w=this.sc(P,o||F[0])}w=this.sc({shifts:own},w);if(langBad(w))w=P.lex[c];L.lex[c]=w;L.used.add(w)}
    if(r()<.15)L.order=wpick(r,{SOV:4,SVO:3,VSO:1.5});if(r()<.3)L.how[0]=1-L.how[0];
    this.sounds(L);L.of=L.lex.people;L.people=cap(L.lex.people);L.name=this.ethnic(L);return L},
  /* a people that comes to live in the sands: the speech of the sands over what they brought */
  turn(P,seed,k){const L=this.make(seed,k),r=L.r;for(const c in P.lex)if(r()<.25){const w=P.lex[c];if(langBad(w))continue;L.lex[c]=w;L.used.add(w)}
    L.parent=P.name;L.family=P.family||P.name;L.depth=(P.depth||0)+1;L.turned=P.tr||'old';L.lineage=P.lineage;L.changes=[];this.sounds(L);return L},
  settle(L,x,y,seed){try{if(!this.off&&L&&L.tr&&L.tr!=='sand'&&this.sands(x,y))return this.turn(L,seed,'sand')}catch(e){console.warn('Tongue',e)}return L},
  /* ---------- names ---------- */
  stem(L,w){const s=this.cut(L,w);return/[aeiouy]/.test(s)?s:w},
  cut(L,w){return L.tr==='coast'?w.replace(/(?:ios|aios|os|on|as|is|us|ai|es|e|a|o|i)$/,m=>w.length-m.length<3?m:''):w.replace(/[aeiou]+$/,m=>w.length-m.length<2?m:'')},
  put(a,b){if(/[aeiou]$/.test(a)&&/^[aeiou]/.test(b))a=a.replace(/[aeiou]+$/,'')||a;if(/[^aeiouy]{2}$/.test(a)&&/^[^aeiouy]{2}/.test(b))a=a.replace(/[^aeiouy]$/,'');return this.tidy(a+b)},
  P(L,a){return a[Math.floor(L.r()*a.length)]},
  /* two parts that would only say the same twice, and words that read as English in a sentence */
  echo:(a,b)=>a.slice(0,3)===b.slice(0,3)||a.endsWith(b),PLAIN:/^(one|ones|are|hare|male|make|made|mate|take|tale|like|late|hate|pale|wake|lake|kale|rake|hope|home|here|there|the|that|wait|war|warm|warp|hail|tail|rail|rune|sale|same|name|none|more|horn|stone|her|his|him|man|men|son|sun|star|europe|africa|asia|maria|messiah|allah|god|gods|king|queen|chief|slave|pirate|panda|manure|virus|canine|marine|saline)$/i,
  back:w=>{const m=w.match(/[aeiou](?=[^aeiou]*$)/);return!m||/[aou]/.test(m[0])},
  given(L,sex){const F=sex==='F',k=L.tr,G=TONGUE_GIVEN[k],r=L.r;let n;
    if(r()<.1){const w=L.lex[this.P(L,F?['moon','star','dawn','spring','deer','night','gift','dream','green']:['wolf','bear','stone','strong','sun','storm','spear','swift','gold'])];
      n=F&&!/[aeiou]$/.test(w)&&k!=='north'?w+'a':w;if(n.length>2)return cap(n)}
    if(k==='sand'){const R=this.P(L,G.R);n=this.P(L,F?G.F:G.M).replace(/([123])\1/g,(m,d)=>R[d-1].length>1?R[d-1]:R[d-1]+R[d-1]).replace(/[123]/g,d=>R[d-1])}
    else{const a=this.P(L,G.A);let T=F?G.F:G.M;if(k==='steppe'){const b=this.back(a),q=T.filter(s=>this.back(s)===b);if(q.length>3)T=q}n=G.B&&r()<(k==='south'?.45:.6)?a+this.P(L,G.B):a;let b=this.P(L,T);for(let i=0;i<6&&this.echo(n,b);i++)b=this.P(L,T);n=this.put(n,b)}
    return cap(this.sc(L,n))},
  clanName(L){const c=this.P(L,TONGUE_CLANS),w=L.lex[c],s=this.stem(L,w),h=(L.how||[0,0])[1];let n;
    switch(L.tr){case'sand':n='Al-'+cap(s+'i');break;case'steppe':n=s+(h?(this.back(s)?'dar':'der'):'oglu');break;case'north':n=s+(h?'ung':'ing');break;case'woods':n=(h&&!/^[aeiou]/.test(w)?'o':'mac')+w;break;case'rivers':n=s+(h?'ov':'ovich');break;
      case'coast':n=s+(h?'ades':'ides');break;case'south':n=(h?'mwa':'kwa')+w;break;default:n=(h?'mata':'ati')+w}
    return{name:cap(L.tr==='sand'?n:this.tidy(n)),meaning:c}},
  tribeName(L,f0){const f=f0||'river',w=L.lex[f]||Lang.lex(L,f),s=this.stem(L,w),h=(L.how||[0,0])[0];let n;
    switch(L.tr){case'sand':n=(h?'Ahl ':'Banu ')+cap(w);break;case'steppe':n=cap(h?w+'chin':w+(this.back(w)?'lar':'ler'));break;case'north':n=cap(h?this.put(s,'var'):s+'ings');break;case'woods':n=cap(h?this.put(s,'ari'):s+'ones');break;case'rivers':n=cap(s+(h?'ichi':'ane'));break;
      case'coast':n=cap(s+(h?'enes':'ioi'));break;case'south':n=cap(this.put(h?'ama':'wa',w));break;default:n=(h?'Kai ':'Ngati ')+cap(w)}
    return{name:this.tidy(n),meaning:'people of the '+f}},
  place(L,feature){const f=feature||'camp',D=TONGUE_PLACE[L.tr],r=L.r,A=TONGUE_WORDS.filter(c=>c!==f),c=this.P(L,A),w=L.lex[c]||Lang.lex(L,c),mean=/^(red|white|black|green|great|old|new|high|strong|gold)$/.test(c)?c+' '+f:f+' of the '+c;let n;
    if(L.tr==='sand'){if(r()<.25){const R=this.P(L,TONGUE_GIVEN.sand.R);return{name:cap(this.sc(L,r()<.5?R[0]+'a'+R[1]+R[2]+'iya':'ma'+R[0]+R[1]+'a'+R[2])),meaning:f}}
      const p=this.P(L,D.pre[f]||D.pre['']);return{name:p+' '+(r()<.3?'al-':'')+cap(w),meaning:mean}}
    const suf=D.suf&&(!D.pre||r()<.4);if(suf){const F=(D.suf[f]||D.suf['']).filter(s=>!this.echo(w,s)&&!this.echo(s,w)),s=F.length?this.P(L,F):this.P(L,D.suf['']);
      n=/^[aeiou]/.test(s)?this.put(this.stem(L,w),s):L.tr==='coast'?this.put(this.stem(L,w),'o'+s):L.tr==='rivers'&&(s!=='grad'||/[^aeiou]{2}$/.test(w))?this.put(this.stem(L,w),'o'+s):this.put(w,s)}else n=this.put(this.P(L,D.pre[f]||D.pre['']),w);
    return{name:cap(n),meaning:mean}},
  /* the name alone, where the word for the kind of land is said beside it (Mount Malha, not Mount Jabal Malha) */
  bare:n=>String(n).replace(/^(?:Wadi|Birkat|Bir|Ayn|Marsa|Ras|Jabal|Tall|Marj|Rawdat) (?:al-)?(?=.)/,''),
  /* any word, for things that are named after nothing (relics) */
  word(L,n){const A=Object.values(L.lex);if(A.length<8)return'';if(L.tr==='sand')return this.given(L,L.r()<.5?'F':'M').toLowerCase();const a=this.P(L,A),b=this.P(L,A),v=/^([^aeiouy]*[aeiouy]+)/;return this.tidy((a.match(v)||[a])[0]+b.replace(v,'')+(n>2?'a':''))||a},
  god(L,w,sex,k){const G=TONGUE_END[L.tr].god[sex==='F'?1:0];return cap(k%3===2?w:this.put(/^[aeiou]/.test(G[k%2])?this.stem(L,w):w,G[k%2]))},
  book(L){const s=Lang.lex(L,'speech'),h=Lang.lex(L,'holy');return L.tr==='sand'?cap(s)+' al-'+cap(h):cap(L.adj==='before'?this.put(h,s):this.put(s,h))},
  /* ---------- as the years pass ---------- */
  year(){if(this.off)return;for(const t of Folk.tribes.values()){const L=t.lang;if(!L||!L.tr||L.tr==='sand'||!t.camp||!this.sands(t.camp.x,t.camp.y)){if(t.sandY)t.sandY=0;continue}if((t.sandY=(t.sandY||0)+1)<this.DRY)continue;t.sandY=0;
      const N=this.turn(L,(Folk.seed||1)+t.id*7919+(W.time|0),'sand');t.lang=N;Folk.event(t,'The '+t.name+' have lived so long in the sands that their children speak as the desert speaks. The elders still know the old words.','culture')}},
  /* a world from before: each family of languages takes the speech of the land where most of it lives */
  mend(){const S=new Map(),add=(L,t)=>{if(!L||L.tr||!L.lex||!L.name)return;const f=L.family||L.name;let g=S.get(f);if(!g)S.set(f,g={L:new Set(),T:[]});g.L.add(L);if(t&&t.camp)g.T.push(t)};
    for(const t of Folk.tribes.values())add(t.lang,t);for(const b of Folk.bands?Folk.bands.values():[])add(b.lang);
    for(const[f,g]of S){const seed=hashStr('tongue'+cfg.seed+f)>>>0,v={};let k='rivers';if(g.T.length){for(const t of g.T){const q=this.pick(t.camp.x,t.camp.y,langRng(seed));v[q]=(v[q]||0)+t.members.size+1}k=Object.keys(v).sort((a,b)=>v[b]-v[a])[0]}
      const R=this.make(seed,k);for(const L of g.L){const t=g.T.find(t=>t.lang===L),dry=t&&k!=='sand'&&this.sands(t.camp.x,t.camp.y),s=(L.seed>>>0)+1,N=dry?this.turn(R,s,'sand'):L.parent?this.derive(R,s):R,lent={};
        for(const q of L.loans||[])if(L.lex[q.c])lent[q.c]=L.lex[q.c];
        for(const q of['tr','style','C','V','shape','len','clus','shifts','order','adj','gen','how','m','f','clan','place','plural','of','people'])L[q]=N[q];if(L.changes||L.parent)L.changes=N.changes||[];L.lex=Object.assign({},N.lex,lent);L.used=new Set(Object.values(L.lex));if(!L.r)L.r=langRng(s)}}
    return S.size},
};
/* a language of a tradition goes its own way; the old random ones as before */
{const bad=(r,k)=>{const n=typeof r==='string'?r:r.name;return langBad(n)||k!=='word'&&(Tongue.PLAIN.test(n)||n.length<(k==='given'?3:4)||n.length>16)};
 const of=k=>{const F=Lang[k];Lang[k]=function(L){if(!Tongue.tr(L))return F.apply(this,arguments);let r=Tongue[k].apply(Tongue,arguments);for(let i=0;i<16&&bad(r,k);i++)r=Tongue[k].apply(Tongue,arguments);if(k==='word')return r||F.apply(this,arguments);return r}};for(const k of['given','clanName','place','tribeName','word'])of(k);
 const D=Lang.derive;Lang.derive=function(P,seed){return Tongue.tr(P)?Tongue.derive(P,seed):D.apply(this,arguments)};
 const S=Lang.describe;Lang.describe=function(L){const o=S.apply(this,arguments),T=Tongue.tr(L);if(T){o.style=T.say+(L.turned?'; the speech of the sands, taken over an older one':'');o.endings=T.end}return o};
 const N=Faith.name;Faith.name=function(t,dom,seed){return Tongue.tr(t.lang)?Tongue.god(t.lang,Lang.lex(t.lang,this.word(t,dom)),DOMAINS[dom].sex,(t.id*7+seed*13+dom.length)%6):N.apply(this,arguments)};
 const Y=Faith.speech;Faith.speech=function(){Tongue.year();return Y.apply(this,arguments)}
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments),f=()=>{try{Tongue.mend()}catch(e){console.warn('Tongue',e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r}}
