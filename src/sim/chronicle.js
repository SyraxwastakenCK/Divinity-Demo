/* ---- src/sim/chronicle.js ---- */
'use strict';
/* ===== The chronicle: every event worth keeping, with who, where, and what it hangs together with =====
   The histories of the peoples (t.history) keep 400 lines each, the world's record (History) 400 and the world memory the
   great calamities. The chronicle gathers all of them in one place, for as long as the world lives:
     entry  {id, at, k (kind), text, t:[peoples], p:[persons], x, y, imp 1..5, b:[ids of what came before], a:[ids of what came after]}
   Nothing is written here that the simulation did not report. Persons are found by their names in the text.
   What led to what: when something is written that usually has a reason (a war, a flight, a plague, a break-away, a fall),
   the chronicle looks back for the latest event that could have been the reason and touched the same people(s). These links are
   what a historian would draw: likely, not proven, and the window says so.
   Full at 5000 entries: then the least important and oldest are let go, so the great things stay for good. */
const CHRON_KINDS={
  war:{n:'War',c:'#e07a5f',g:'war'},enemy:{n:'War',c:'#e07a5f',g:'war'},politics:{n:'Politics',c:'#d9a441',g:'state'},leader:{n:'Rulers',c:'#d9a441',g:'state'},diplomacy:{n:'Diplomacy',c:'#c9b458',g:'state'},justice:{n:'Justice',c:'#b9a26a',g:'state'},
  faith:{n:'Faith',c:'#b79be0',g:'faith'},economy:{n:'Economy',c:'#7fb069',g:'trade'},crisis:{n:'Crisis',c:'#e09a5f',g:'trade'},building:{n:'Building',c:'#a9b36a',g:'trade'},sea:{n:'Seafaring',c:'#5fa8d3',g:'explore'},exploration:{n:'Exploration',c:'#5fa8d3',g:'explore'},contact:{n:'First contact',c:'#5fa8d3',g:'explore'},settlement:{n:'Settlement',c:'#8fb8a0',g:'explore'},migration:{n:'Migration',c:'#8fb8a0',g:'explore'},split:{n:'Break-away',c:'#8fb8a0',g:'explore'},
  culture:{n:'Culture',c:'#d58fb5',g:'culture'},life:{n:'Life',c:'#c8bfa8',g:'culture'},fame:{n:'Great people',c:'#f0d27a',g:'culture'},death:{n:'Deaths',c:'#9a9a9a',g:'culture'},tragedy:{n:'Tragedy',c:'#b58a8a',g:'culture'},hunt:{n:'The hunt',c:'#b59a6a',g:'culture'},
  discovery:{n:'Discovery',c:'#6fc3d9',g:'know'},first:{n:'Firsts',c:'#6fc3d9',g:'know'},era:{n:'Ages',c:'#6fc3d9',g:'know'},decline:{n:'Decline',c:'#a08a7a',g:'know'},collapse:{n:'Collapse',c:'#a08a7a',g:'know'},
  dark:{n:'The dark',c:'#9a7fd0',g:'legend'},craft:{n:'Works of hand',c:'#d5b06f',g:'culture'},love:{n:'Love',c:'#e58fb0',g:'culture'},family:{n:'Family',c:'#c8bfa8',g:'culture'},festival:{n:'Festivals',c:'#e8c86a',g:'culture'},civic:{n:'Town life',c:'#a9b36a',g:'state'},
  famine:{n:'Famine',c:'#d08a4a',g:'nature'},epidemic:{n:'Sickness',c:'#9ab05a',g:'nature'},climate:{n:'Climate',c:'#7ab0c0',g:'nature'},disaster:{n:'Disaster',c:'#e0735e',g:'nature'},divine:{n:'Deeds of the god',c:'#f0d27a',g:'divine'},
};
const CHRON_GROUPS={all:'Everything',war:'War',state:'Rule & diplomacy',trade:'Economy & works',explore:'Lands & seas',faith:'Faith',culture:'People & culture',know:'Knowledge',nature:'Nature',legend:'Legends & the dark',divine:'The god'};
/* what could have led to it: [kinds looked back for, years, must both peoples be in it] */
const CHRON_WHY={war:[['war','diplomacy','politics','economy','famine','faith','contact'],4,1],enemy:[['war','diplomacy','politics'],3,1],migration:[['famine','war','epidemic','disaster','climate','politics'],2],split:[['politics','famine','crisis','war'],3],politics:[['war','famine','crisis','death','politics','epidemic'],2],leader:[['death','politics','war'],1.5],
  decline:[['war','epidemic','famine','disaster','crisis'],6],collapse:[['war','epidemic','famine','disaster','crisis','decline'],5],epidemic:[['economy','contact','war','famine'],1.5],famine:[['climate','disaster','war','crisis'],1.5],crisis:[['famine','war','climate','economy','epidemic'],2],diplomacy:[['war','contact','diplomacy','economy'],3,1],faith:[['disaster','divine','epidemic','famine','war','faith'],1.5],fame:[['war','exploration','discovery'],1]};
const CHRON_IMP={war:3,enemy:2,politics:2,leader:2,diplomacy:2,justice:1,faith:1,economy:1,crisis:3,building:1,sea:1,exploration:2,contact:3,settlement:2,migration:2,split:3,culture:1,life:1,fame:2,death:1,tragedy:2,hunt:1,discovery:2,first:3,era:4,decline:4,collapse:4,famine:3,epidemic:3,climate:2,disaster:3,divine:3,dark:3,craft:1,love:1,family:.5,festival:1,civic:1};
const Chronicle={
  list:[],nid:1,MAX:5000,
  reset(){this.list=[];this.nid=1},
  get(id){let a=0,b=this.list.length-1;while(a<=b){const m=(a+b)>>1,e=this.list[m];if(e.id===id)return e;if(e.id<id)a=m+1;else b=m-1}return null},
  /* who is named in it */
  who(text){const S=new Set(text.split(/[^\p{L}'-]+/u).filter(w=>w.length>2&&w[0]!==w[0].toLowerCase()).map(w=>w.replace(/'s$/,''))),L=[];if(!S.size)return L;for(const p of Folk.list)if(S.has(p.name)&&L.length<5)L.push(p.id);return L},
  peoples(text,t){const L=t?[t.id]:[];for(const o of Folk.tribes.values())if(!L.includes(o.id)&&text.includes(o.name))L.push(o.id);return L.slice(0,6)},
  add(t,text,k,o){if(!W||!text)return null;for(let i=this.list.length-1;i>=0&&i>this.list.length-14;i--){const e=this.list[i];if(e.at<W.time-DAY)break;if(e.text===text){if(t&&!e.t.includes(t.id))e.t.push(t.id);e.imp=Math.max(e.imp,o&&o.imp||0);return e}}
    let imp=o&&o.imp||CHRON_IMP[k]||1;const e={id:this.nid++,at:W.time,k,text,t:this.peoples(text,t),p:this.who(text),imp,b:[],a:[]};if(o&&o.x!=null){e.x=o.x;e.y=o.y}else if(t&&t.camp){e.x=t.camp.x;e.y=t.camp.y}
    if(o&&o.cause)e.cause=o.cause;this.why(e);this.list.push(e);if(this.list.length>this.MAX)this.thin();return e},
  why(e){const R=CHRON_WHY[e.k];if(!R||/festival|made a law/.test(e.text)||e.k==='migration'&&/because|season/.test(e.text)||e.k==='faith'&&!/pray|gods?\b|omen|offer|temple|shrine|blam|curse|sign/i.test(e.text))return;   /* it names its own reason, or has none to look for */const from=e.at-R[1]*YEAR,both=R[2]&&e.t.length>1;let b=null,bs=0;for(let i=this.list.length-1;i>=0;i--){const c=this.list[i];if(c.at<from)break;const w=R[0].indexOf(c.k);if(w<0||c.imp<2||(c.k==='politics'||c.k==='faith'||c.k==='economy')&&c.imp<3||/made a law|festival|lifted/.test(c.text))continue;const n=c.t.filter(id=>e.t.includes(id)).length;if(!n||both&&n<2&&c.k!=='famine')continue;const s=c.imp*1.2+n-w*.25-(e.at-c.at)/YEAR*.8+(c.p.some(id=>e.p.includes(id))?1.5:0);if(s>bs){bs=s;b=c}}
    if(b&&bs>1.2){e.b.push(b.id);if(b.a.length<8)b.a.push(e.id)}},
  thin(){const cut=this.list.length*.85,L=this.list.map((e,i)=>[e.imp*900+i*.9+(e.a.length?700:0),e]).sort((a,b)=>b[0]-a[0]).slice(0,cut|0).map(x=>x[1]);this.list=L.sort((a,b)=>a.id-b.id)},
  /* {g:group, t:people, p:person, q:words, imp, from, to} -> newest first */
  find(o){const q=(o.q||'').toLowerCase().trim(),out=[];for(let i=this.list.length-1;i>=0;i--){const e=this.list[i];if(o.imp&&e.imp<o.imp)continue;if(o.g&&o.g!=='all'&&(CHRON_KINDS[e.k]||{}).g!==o.g)continue;if(o.t&&!e.t.includes(o.t))continue;if(o.p&&!e.p.includes(o.p))continue;if(q&&!e.text.toLowerCase().includes(q))continue;if(o.to&&e.at>o.to)continue;if(o.from&&e.at<o.from)break;out.push(e);if(out.length>=(o.n||200))break}return out},
  /* the state of a people in those days, from the census */
  then(t,at){const H=t&&t.hist;if(!H||!H.length)return null;const y=Folk.year(at);return H.reduce((a,r)=>Math.abs(r[0]-y)<Math.abs(a[0]-y)?r:a)},
  /* a world saved before the chronicle: what the older records hold is taken in */
  adopt(){if(this.list.length||!W)return;const L=[];const nm=new Map();for(const t of[...Folk.tribes.values(),...(Folk.graveyard||[])])nm.set(t.name,t);for(const e of History.log)L.push({at:e.at,k:CHRON_KINDS[e.kind]?e.kind:'life',text:e.text,t:nm.has(e.tribe)?[nm.get(e.tribe).id]:[],imp:3});
    for(const t of nm.values())for(const e of t.history||[])if((CHRON_IMP[e.kind]||1)>=2)L.push({at:e.t,k:CHRON_KINDS[e.kind]?e.kind:'life',text:e.text,t:[t.id],imp:CHRON_IMP[e.kind]});
    L.sort((a,b)=>a.at-b.at);const seen=new Set();for(const e of L){const key=e.text;if(seen.has(key))continue;seen.add(key);const T=e.t[0]&&(Folk.tribes.get(e.t[0])||(Folk.graveyard||[]).find(o=>o.id===e.t[0]));const n={id:this.nid++,at:e.at,k:e.k,text:e.text,t:e.t,p:[],imp:e.imp,b:[],a:[]};if(T&&T.camp){n.x=T.camp.x;n.y=T.camp.y}this.why(n);this.list.push(n)}},
};
DV.on('worldReset',()=>Chronicle.reset());
DV.on('historyEvent',(t,e)=>{const k=CHRON_KINDS[e.kind]?e.kind:'life';if((CHRON_IMP[k]||1)<1)return;Chronicle.add(t,e.text,k)});
DV.on('memory',m=>{if(m.importance<2&&m.src!=='divine')return;const T=Folk.tribes.get(m.peoples[0]);const e=Chronicle.add(T,m.name+(m.immediate.length?': '+m.immediate[0]:'.'),m.src==='divine'?'divine':m.cat==='biological'?'epidemic':m.cat==='natural'||m.cat==='cosmic'?'disaster':m.type==='war'?'war':m.cat==='religious'?'faith':m.cat==='discovery'?'discovery':'life',{x:m.x,y:m.y,imp:m.importance,cause:m.cause});if(e)for(const id of m.peoples)if(!e.t.includes(id))e.t.push(id)});
{const A=History.add;History.add=function(t,text,kind){A.call(this,t,text,kind);const k=CHRON_KINDS[kind]?kind:'life';Chronicle.add(t,text,k,{imp:Math.max(3,CHRON_IMP[k]||1)})}}

;
