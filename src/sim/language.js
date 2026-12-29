/* ---- src/sim/language.js ---- */
'use strict';
/* ===== Procedural languages =====
   Every tribe speaks a language built from rules, not from random letters:
     phonology   a consonant and vowel inventory, chosen with a 'sound' bias (hard, flowing or clustered)
     phonotactics syllable shapes (CV, CVC, V, CCV...), allowed clusters and codas, preferred word length
     morphology  male and female name endings, a clan (family) marker, a place-name ending, plural and genitive
     syntax      basic word order (SOV / SVO / VSO), adjective before or after the noun
     lexicon     native roots for core concepts (water, fire, river, chief...), used to build every name
   derive() makes a daughter language: regular sound changes applied to the whole lexicon plus small inventory drift,
   so neighbouring peoples that split from one tribe still sound related (language families).
   This is how it was for every people; since sim/tongues.js a people speaks one of the traditions of content/tongues.js, chosen by its land,
   and the random languages below still name the worlds.
   Expand: add concepts to LEX_CONCEPTS, sound pools to SOUND_SETS, or new sound changes to SHIFTS. */
const LEX_CONCEPTS=['people','speech','water','fire','sun','moon','sky','earth','river','lake','sea','mountain','hill','forest','tree','stone','snow','grass',
  'deer','wolf','bear','bison','boar','hare','bird','fish','hunt','spear','home','camp','mother','father','child','elder','chief','spirit','death','life',
  'red','white','black','green','gold','great','old','new','high','deep','cold','warm','strong','swift','wise','dawn','night','storm','rain','star','blood','bone','salt','spring',
  'god','holy','pray','grave','gift','feast','soul','dream'];   /* the words of faith (Phase 3.5) */
const SOUND_SETS={
  hard:{C:{k:5,t:4,g:3,d:3,r:4,kh:2,z:2,b:2,p:2,m:2,n:3,s:2,v:1,th:1},V:{a:5,o:4,u:3,e:2,i:2},shape:{CVC:5,CV:3,CCVC:1,V:.5},len:[1,2],clus:['kr','gr','tr','dr','br','st','sk']},
  flowing:{C:{l:5,n:4,m:4,s:3,r:3,v:2,y:2,w:2,th:1,h:2,f:1,d:1,t:1},V:{a:5,e:4,i:4,o:3,u:2,ae:1,ei:1,ia:1},shape:{CV:6,V:2,CVC:2,VC:1},len:[2,3],clus:['ly','ny','sl']},
  clustered:{C:{s:4,t:4,k:3,sh:3,r:3,l:3,n:3,m:2,v:2,z:2,p:2,ch:1,g:1,j:1},V:{a:4,e:3,i:3,o:3,u:2,y:1},shape:{CCV:3,CVC:4,CCVC:2,CV:2},len:[1,3],clus:['st','sk','sh','tr','sv','zr','kv','pr','sl','sn']},
  open:{C:{h:3,k:3,t:3,m:3,n:3,p:2,l:2,w:2,r:2,y:1},V:{a:5,i:4,u:4,o:3,e:3},shape:{CV:7,V:2,CVV:1},len:[2,3],clus:[]},
};
const SHIFTS=[   // regular sound changes for daughter languages: [pattern, replacement, how a linguist would write it]
  [/k(?!h)/g,'kh','k > kh'],[/p(?!h)/g,'f','p > f'],[/t(?=[ie])/g,'ch','t > ch before i, e'],[/s$/g,'sh','final s > sh'],[/o/g,'u','o > u'],[/a(?=[^aeiou]?$)/g,'e','final a > e'],
  [/g(?!h)/g,'gh','g > gh'],[/d(?=[aeiou])/g,'dh','d > dh before vowels'],[/u/g,'o','u > o'],[/e$/g,'a','final e > a'],[/r$/g,'rn','final r > rn'],[/^h/g,'','initial h lost']];
function langRng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const wpick=(r,o)=>{let s=0;for(const k in o)s+=o[k];let x=r()*s;for(const k in o){x-=o[k];if(x<=0)return k}return Object.keys(o)[0]};
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
/* a language made of rules sooner or later makes a word that hurts somebody in a real one: such names are thrown again */
const LANG_BAD=/n[ie]g+(?:[aeou]r?|ro|ros|ra|ras)$|^nig+|fag+[oi]t|f[ua]c?k(?:er)?$|cunt|shit|r[ea]p(?:e|ist)$|slut|whor[ae]|peni[sz]|vagin|porn|hitler|^nazi|^(?:kike|kikes|chink|spic|gook|coon|paki|jap|homo|dyke|tranny|retard|dick|cock|cum|anus|anal|tits?|twat|puta|puto|sex|sexy|sik|siki[ms]?|sikis|got|gote|pic|bok|ibne|kahpe|yarak|yarrak|amcik|amk|am|orospu|gavat|pezevenk)$/i;
const langBad=s=>String(s||'').split(/[^a-z]+/i).some(w=>LANG_BAD.test(w));

const Lang={
  make(seed,style){
    const r=langRng(seed),styles=Object.keys(SOUND_SETS);style=style||styles[Math.floor(r()*styles.length)];
    const S=SOUND_SETS[style],C={},V={};
    for(const k in S.C)if(r()<.82)C[k]=S.C[k]*(.6+r()*.8);for(const k in S.V)if(r()<.9||k.length===1)V[k]=S.V[k]*(.6+r()*.8);
    if(Object.keys(C).length<6)Object.assign(C,{t:2,n:2,k:2,m:2,r:2,s:2});if(Object.keys(V).length<3)Object.assign(V,{a:3,i:2,o:2});
    const L={seed,style,C,V,shape:S.shape,len:S.len,clus:S.clus.filter(()=>r()<.7),r,
      order:wpick(r,{SOV:4,SVO:3,VSO:1.5}),adj:r()<.55?'after':'before',gen:r()<.5?'suffix':'particle',lineage:r()<.7?'father':'mother',lex:{},used:new Set()};
    L.m=this.affix(L,1,true);L.f=this.affix(L,1,false);if(L.f===L.m)L.f+= Object.keys(V)[0];
    L.clan=this.affix(L,1+(r()<.4),false);L.place=this.affix(L,1,true);L.plural=this.affix(L,1,false);L.of=this.word(L,1);for(let k=0;k<9&&/^(the|an?|and|of|in|is|or|to|we|he|she|it|on|at|no)$/.test(L.of);k++)L.of=this.word(L,1);   /* not a word that reads as English in a name (the Nimae the Hinae) */
    for(const c of LEX_CONCEPTS)this.lex(L,c);
    L.name=cap(this.lex(L,'speech'));L.people=cap(this.lex(L,'people'));
    return L;
  },
  syl(L,first){const r=L.r;let sh=wpick(r,L.shape),o='';
    for(let i=0;i<sh.length;i++){const ch=sh[i];
      if(ch==='C'){if(i===0&&sh[1]==='C'&&L.clus.length){o+=L.clus[Math.floor(r()*L.clus.length)];i++;continue}o+=wpick(r,L.C)}
      else o+=wpick(r,L.V)}
    return o},
  word(L,n){let w='';for(let i=0;i<n;i++)w+=this.syl(L,i===0);
    if(L.shifts)for(const[a,b]of L.shifts)w=w.replace(a,b);                          // a daughter language keeps its sound changes in new words too
    return w.replace(/(.)\1\1+/g,'$1$1').replace(/([aeiouy])\1+/g,'$1')||'a'},
  affix(L,n,closed){let a=this.word(L,n);if(closed&&/[aeiouy]$/.test(a))a+=wpick(L.r,{n:3,r:2,s:2,m:1,k:1,l:1});return a.slice(0,5)},
  lex(L,c){if(L.lex[c])return L.lex[c];let w,k=0;do{w=this.word(L,L.len[0]+Math.floor(L.r()*(L.len[1]-L.len[0]+1)))}while((L.used.has(w)||w.length<2||langBad(w))&&k++<20);L.used.add(w);return L.lex[c]=w},
  join(a,b){if(/[aeiouy]$/.test(a)&&/^[aeiouy]/.test(b))b=b.slice(1);if(!/[aeiouy]$/.test(a)&&!/^[aeiouy]/.test(b)&&/[^aeiouy]{2}$/.test(a))a=a.slice(0,-1);return a+b},
  /* ---------- names ---------- */
  given(L,sex){const r=L.r,root=this.word(L,L.len[0]+(r()<.5?0:1)).slice(0,7);return cap(r()<.7?this.join(root,sex==='F'?L.f:L.m):root)},
  clanName(L){const roots=['deer','wolf','bear','bison','river','stone','fire','sun','moon','tree','star','storm','spring','bone','snow','hill','lake','swift','strong','red','white','black'];
    const c=roots[Math.floor(L.r()*roots.length)];return{name:cap(this.join(this.lex(L,c),L.clan)),meaning:c}},
  place(L,feature){const adj=['great','old','high','deep','cold','warm','red','white','green','swift','black'][Math.floor(L.r()*11)];
    const base=this.lex(L,feature||'camp');const w=L.r()<.5?(L.adj==='before'?this.join(this.lex(L,adj),base):this.join(base,this.lex(L,adj))):base;
    return{name:cap(this.join(w,L.place)),meaning:(L.r()<.5?'':adj+' ')+(feature||'camp')}},
  tribeName(L,feature){const f=feature||'river';
    return{name:L.gen==='suffix'?cap(this.join(this.lex(L,'people'),'')+' '+cap(this.join(this.lex(L,f),L.clan))):cap(this.lex(L,'people'))+' '+L.of+' '+cap(this.lex(L,f)),meaning:'people of the '+f}},
  title(L,role){return cap(this.lex(L,role==='shaman'?'spirit':role))},
  /* a short phrase showing the grammar: "the chief hunts the deer" */
  sample(L){const S=this.lex(L,'chief'),O=this.lex(L,'deer'),Vb=this.lex(L,'hunt');const parts={S,O,V:Vb};return L.order.split('').map(k=>parts[k]).join(' ')},
  /* daughter language: regular sound changes over the whole lexicon, slight inventory drift */
  derive(P,seed){
    const r=langRng(seed),L=Object.assign({},P,{seed,r,lex:{},used:new Set(),C:{...P.C},V:{...P.V},parent:P.name,family:P.family||P.name});
    const words=Object.values(P.lex),live=SHIFTS.filter(([a])=>words.filter(w=>{a.lastIndex=0;return a.test(w)}).length>=4);   // only changes that touch real words
    const pick=live.filter(()=>r()<.35);if(!pick.length&&live.length)pick.push(live[Math.floor(r()*live.length)]);const ch=(P.shifts||[]).concat(pick);
    const own=ch.slice((P.shifts||[]).length),sc=w=>{for(const[a,b]of own)w=w.replace(a,b);return w||'a'};L.shifts=ch;
    for(const c in P.lex){const w=sc(P.lex[c]);L.lex[c]=w;L.used.add(w)}
    for(const k of['m','f','clan','place','plural','of'])L[k]=sc(P[k]);
    L.changes=own.map(x=>x[2]);L.depth=(P.depth||0)+1;
    if(r()<.3)L.order=wpick(r,{SOV:4,SVO:3,VSO:1.5});
    L.name=cap(L.lex.speech);if(L.name===P.name)L.name=cap(this.join(L.lex.speech,L.place));L.people=cap(L.lex.people);return L;
  },
  /* the sound changes this language can go through: those of its tradition (sim/tongues.js), else the common ones */
  shiftsOf(L){const T=typeof TONGUES!=='undefined'&&L.tr&&TONGUES[L.tr];return T?T.S:SHIFTS},
  describe(L){const cons=Object.keys(L.C).sort().join(' '),vow=Object.keys(L.V).sort().join(' ');
    return{sounds:cons+' / '+vow,style:{hard:'short, hard-sounding words',flowing:'long, flowing syllables',clustered:'dense consonant clusters',open:'open syllables, ends in vowels'}[L.style],
      syllables:Object.keys(L.shape).join(', '),order:L.order,endings:'male -'+L.m+', female -'+L.f+', clan -'+L.clan+', places -'+L.place}}
};
{const again=k=>{const F=Lang[k];Lang[k]=function(){let r=F.apply(this,arguments);for(let i=0;i<12&&langBad(typeof r==='string'?r:r.name);i++)r=F.apply(this,arguments);return r}};for(const k of['given','clanName','place','title'])again(k);
 const T=Lang.tribeName;Lang.tribeName=function(){const r=T.apply(this,arguments);if(langBad(r.name))r.name=r.name.split(' ').map(w=>langBad(w)?w+'ai':w).join(' ');return r}}

;
