/* ---- src/sim/ethnos.js ---- */
'use strict';
/* ===== Ways of life =====
   A culture is a thing of its own, older or younger than any state: it has a name, a birthplace, a parent it grew out of,
   and people who live by it. Every person carries the culture they were raised in; every people (tribe, realm) has a
   leading culture and usually minorities.
   Customs     cuisine, music, art, dress colours, a taboo: taken from the land they live in, then changed by contact.
   Values      five leanings, moved by what a people lives through: martial, mercantile, pious, learned, traditional.
               They act: on war, on trade, on learning, on how fast customs change.
   Diffusion   a custom passes along busy trade roads, with settlers, with a conqueror, by marriage.
   Assimilation minorities take on the leading culture over a generation or two; slowly if the peoples are far apart in
               tongue and faith. A large minority that does not is a source of unrest (realms.js).
   Divergence  a daughter people that has lived apart for a generation and grown different becomes a culture of its own. */
const WAYS={
  cuisine:{game:'roast game and marrow',fish:'smoked fish and shell broth',berries:'berry cakes and honey',bread:'flat bread and barley beer',milk:'curds, butter and milk',dates:'dates and spiced goat',stew:'long-simmered root stew',rice:'marsh grain and eel'},
  music:{drums:'deep drums',flutes:'bone flutes',throat:'throat singing',harp:'bow harps',horns:'great horns',choir:'many-voiced choirs',rattles:'rattles and foot-stamping'},
  art:{carving:'wood carving',beads:'bead and shell work',masks:'painted masks',weave:'patterned weaving',pots:'painted pottery',stone:'carved stones',tattoo:'tattooing',metal:'fine metalwork'},
  taboo:{strangers:'strangers may not sleep inside the camp',sea:'the open sea belongs to the dead',waste:'no food may ever be thrown away',blood:'blood of one\'s own may not be shed',night:'no work is begun after dark',trees:'an old tree is never felled without a prayer',none:'few things are forbidden'},
};
const WAY_VALUES=['martial','mercantile','pious','learned','traditional'];
const Ethnos={
  list:[],nid:1,acc:0,
  reset(){this.list=[];this.nid=1;this.acc=0},
  get(id){return this.list.find(c=>c.id===id)},
  colour(id){return'hsl('+(id*137.5%360|0)+' '+(48+id%3*10)+'% '+(54+id%2*8)+'%)'},
  found(t,parent){const L=t.lang,nm=L&&(L.name||'').replace(/\b(Old|New|High|Low|North|South|East|West)\b ?/g,'')||t.name;let name=nm;if(this.list.some(c=>c.name===name))name=t.name;let k=2;const base=name;while(this.list.some(c=>c.name===name))name=base+' '+['II','III','IV','V','VI'][k++-2];
    const c={id:this.nid++,name,since:W.time,place:t.camp.name,parent:parent?parent.id:0,by:t.id,people:0,gone:0};this.list.push(c);if(this.list.length>160){const i=this.list.findIndex(x=>x.gone&&!this.list.some(y=>y.parent===x.id));if(i>=0)this.list.splice(i,1)}return c},
  of(t){if(t.ways)return t.ways;const P=t.parent&&Folk.tribes.get(t.parent);
    if(P&&P!==t&&P.ways){t.ways=JSON.parse(JSON.stringify(P.ways));t.cul=P.cul;t.culAt=W.time;t.ways.born={};for(const v of WAY_VALUES)t.ways.v[v]=cl(t.ways.v[v]+gauss()*.06)}
    else{const R=rng((hashStr('way'+cfg.seed+t.id)>>>0)%1e9),pick=o=>{const K=Object.keys(o);return K[Math.floor(R()*K.length)]};t.ways={cuisine:this.staple(t),music:pick(WAYS.music),art:pick(WAYS.art),taboo:pick(WAYS.taboo),v:{},born:{}};for(const v of WAY_VALUES)t.ways.v[v]=cl(.5+(R()-.5)*.5);
      /* peoples of one tongue at the dawn are one culture */
      const kin=[...Folk.tribes.values()].find(o=>o!==t&&o.ways&&o.cul&&o.lang&&t.lang&&(o.lang.family||o.lang.name)===(t.lang.family||t.lang.name));t.cul=kin?kin.cul:this.found(t,null).id;t.culAt=W.time}
    for(const id of t.members){const p=Folk.byId.get(id);if(p&&!p.cul)p.cul=t.cul}return t.ways},
  /* what the land puts on the table */
  staple(t){const i=(t.camp.y|0)*W.N+(t.camp.x|0),h=HAB[Env.hk[i]],near=(r,f)=>{for(let y=-r;y<=r;y+=2)for(let x=-r;x<=r;x+=2){const a=(t.camp.x|0)+x,b=(t.camp.y|0)+y;if(a>0&&b>0&&a<W.N&&b<W.N&&f(b*W.N+a))return true}return false};if(t.knows.farming&&t.stats.crop>8)return'bread';if(h==='desert')return'dates';if(h==='wetland')return'rice';if(near(8,j=>W.H[j]<W.sea))return'fish';if(typeof Herd!=='undefined'&&Herd.of(t).length>8)return'milk';return h==='forest'?'berries':h==='taiga'?'stew':'game'},
  v(t,k){return t&&t.ways?t.ways.v[k]:.5},
  taboo(t,k){return!!(t&&t.ways&&t.ways.taboo===k)},
  /* 0 the same .. 1 strangers */
  apart(a,b){if(!a.ways||!b.ways)return .5;let d=0;for(const k of['cuisine','music','art','taboo'])if(a.ways[k]!==b.ways[k])d+=.13;for(const v of WAY_VALUES)d+=Math.abs(a.ways.v[v]-b.ways.v[v])*.16;if(a.cul!==b.cul)d+=.12;if(a.lang&&b.lang&&(a.lang.family||a.lang.name)!==(b.lang.family||b.lang.name))d+=.14;return cl(d)},
  weigh(a,b){return(a.cul&&a.cul===b.cul?9:0)-this.apart(a,b)*12+3},
  mixOf(t){const m={};let n=0;for(const id of t.members){const p=Folk.byId.get(id);if(!p)continue;const c=p.cul||t.cul;m[c]=(m[c]||0)+1;n++}for(const k in m)m[k]/=n||1;return m},
  adopt(t,o,k,how){if(t.ways[k]===o.ways[k])return false;t.ways[k]=o.ways[k];t.ways.born[k]={from:o.id,name:o.name,at:W.time};if((t.wayT||-1e9)<W.time-YEAR*2){t.wayT=W.time;const s={cuisine:'began to cook as the '+o.name+' do: '+WAYS.cuisine[o.ways.cuisine],music:'took up the '+WAYS.music[o.ways.music]+' of the '+o.name,art:'learned '+WAYS.art[o.ways.art]+' from the '+o.name,taboo:'took over a belief of the '+o.name+': '+WAYS.taboo[o.ways.taboo]}[k];Folk.event2(t,o,'The '+t.name+' '+s+(how?' ('+how+')':'')+'.','culture')}return true},
  mix(t,o,s){this.of(t);this.of(o);for(const v of WAY_VALUES)t.ways.v[v]+=(o.ways.v[v]-t.ways.v[v])*cl(s)*.3;if(Math.random()<s*.6)this.adopt(t,o,['cuisine','music','art'][Math.floor(Math.random()*3)],'with the settlers')},
  /* ---------- four times a year ---------- */
  step(){const cnt={};
    for(const t of Folk.tribes.values()){const w=this.of(t),V=w.v,n=t.members.size||1,mv=(k,to,s)=>{V[k]=cl(V[k]+(to-V[k])*s)};
      const war=War.of(t).length>0,tr=(t.stats.trades||0)-(t.trS||0);t.trS=t.stats.trades||0;
      mv('martial',war?.92:Statecraft.op?.42:.4,war?.02:.004);mv('mercantile',tr>0?.9:.35,tr>0?.012*Math.min(3,tr):.003);mv('pious',t.faith&&t.faith.dev!=null?cl(.2+t.faith.dev):.5,.008);mv('learned',t.knows.writing?.75+(t.curious||.5)*.2:.35+(t.curious||.5)*.2,.006);mv('traditional',cl(.5+(W.time-(t.culAt||0))/YEAR/160-(Object.keys(t.contact||{}).length)*.02),.006);
      const open=1.25-V.traditional;
      for(const id in t.ties||{}){const o=Folk.tribes.get(+id);if(!o||!o.ways||(t.ties[id]||0)<3)continue;if((typeof Exchange==='undefined'||Exchange.off)&&Math.random()<.006*Math.min(4,1+t.ties[id]*.1)*open)this.adopt(t,o,['cuisine','music','art'][Math.floor(Math.random()*3)],'along the trade road');for(const v of WAY_VALUES)V[v]+=(o.ways.v[v]-V[v])*.0015*open}
      if(t.overlord){const o=Folk.tribes.get(t.overlord);if(o&&o.ways&&(typeof Exchange==='undefined'||Exchange.off)&&Math.random()<.02*open)this.adopt(t,o,['cuisine','music','art','taboo'][Math.floor(Math.random()*4)],'from their lords')}
      if(t.knows.farming&&w.cuisine!=='bread'&&t.stats.crop>30&&Math.random()<.02){w.cuisine='bread';Folk.event(t,'Bread took the place of '+WAYS.cuisine.game.split(' ')[1]+' and roots on the tables of '+t.camp.name+'.','culture')}
      if(t.knows.ironworking&&w.art!=='metal'&&Math.random()<.002){w.art='metal';Folk.event(t,'The smiths of the '+t.name+' became artists: their fine metalwork is known by its patterns.','culture')}
      /* people change with the years they live among others */
      const lead=this.get(t.cul);for(const id of t.members){const p=Folk.byId.get(id);if(!p)continue;if(!p.cul)p.cul=t.cul;if(p.cul!==t.cul){const L=this.get(p.cul),near=L&&lead&&(L.parent===lead.id||lead.parent===L.id);if(Math.random()<(p.age<16?.035:.007)*(near?1.8:1)*(.5+open*.5))p.cul=t.cul}cnt[p.cul]=(cnt[p.cul]||0)+1}
      const M=this.mixOf(t);t.culMix=M;let top=t.cul,ts=M[t.cul]||0;for(const k in M)if(M[k]>ts+.12){ts=M[k];top=+k}
      if(top!==t.cul&&this.get(top)){const old=lead;t.cul=top;t.culAt=W.time;Folk.event(t,'The '+t.name+' live by '+this.get(top).name+' ways now; the '+(old?old.name:'old')+' ways are kept only in some houses.','culture')}
      /* apart for a generation, and grown different: a culture of its own */
      const age=(W.time-(t.culAt||0))/YEAR;if(age>24&&n>=14&&Math.random()<.03){const sis=[...Folk.tribes.values()].filter(o=>o!==t&&o.cul===t.cul&&o.ways&&o.members.size>=8);const far=sis.map(o=>{const d=Math.hypot(o.camp.x-t.camp.x,o.camp.y-t.camp.y);return[o,this.apart(t,o)>.2+(d<30?.12:0)]}),nf=far.filter(q=>q[1]).length;
        /* where many live by one culture nobody grows apart from all of them: enough that they differ from most, and those who live as they do go with them */const own=sis.length&&nf>=sis.length*(sis.length<3?1:Math.max(.5,.8-sis.length*.02)),kin=far.filter(q=>!q[1]&&(q[0].parent===t.id||t.parent===q[0].id||Math.hypot(q[0].camp.x-t.camp.x,q[0].camp.y-t.camp.y)<45)&&lead&&lead.by!==q[0].id&&this.apart(t,q[0])<.18).map(q=>q[0]);
        if(own&&lead&&lead.by!==t.id){const c=this.found(t,lead);for(const id of t.members){const p=Folk.byId.get(id);if(p&&p.cul===lead.id)p.cul=c.id}t.cul=c.id;t.culAt=W.time;for(const o of kin){for(const id of o.members){const p=Folk.byId.get(id);if(p&&p.cul===lead.id)p.cul=c.id}o.cul=c.id;o.culAt=W.time}Folk.event(t,'So much had changed since they left the '+lead.name+' that the '+t.name+' are a people of their own ways now: the '+c.name+' culture was born at '+t.camp.name+(kin.length?', and the '+kin.slice(0,3).map(o=>o.name).join(' and the ')+' live by it too':'')+'.','culture');if(typeof History!=='undefined')History.add(t,'The '+c.name+' culture grew out of the '+lead.name+'.','culture')}}}
    for(const p of Folk.list)if(!p.tribe&&p.cul)cnt[p.cul]=(cnt[p.cul]||0)+1;
    for(const c of this.list){c.people=cnt[c.id]||0;c.peak=Math.max(c.peak||0,c.people);if(!c.people&&!c.gone&&W.time-c.since>YEAR){c.gone=W.time;const s='The last who lived by '+c.name+' ways are gone.';Folk.event(null,s,'culture');if(typeof History!=='undefined'&&c.peak>20)History.add(null,s,'culture')}}},
  describe(t){const w=this.of(t),c=this.get(t.cul),V=WAY_VALUES.map(k=>[k,w.v[k]]).sort((a,b)=>b[1]-a[1]);return{name:c?c.name:'',c,cuisine:WAYS.cuisine[w.cuisine],music:WAYS.music[w.music],art:WAYS.art[w.art],taboo:WAYS.taboo[w.taboo],top:V.slice(0,2).map(x=>x[0]),V,mix:Object.entries(t.culMix||this.mixOf(t)).map(([k,s])=>[this.get(+k),s]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1])}},
};
DV.on('worldReset',()=>Ethnos.reset());
DV.on('tribeFounded',t=>Ethnos.of(t));
DV.on('personBorn',(c,m)=>{const t=Folk.tribes.get(c.tribe),f=Folk.byId.get(c.father);c.cul=f&&f.cul&&m&&m.cul&&f.cul!==m.cul?(t&&(t.cul===m.cul||t.cul===f.cul)?(Math.random()<.65?t.cul:t.cul===m.cul?f.cul:m.cul):Math.random()<.5?m.cul:f.cul):(m&&m.cul)||(t&&t.cul)||0});
DV.on('simStep',sd=>{if(!W||!Folk.tribes||!Env.G)return;Ethnos.acc+=sd;if(Ethnos.acc>=YEAR/4){Ethnos.acc=0;Ethnos.step()}});
{const M=War.motive;War.motive=function(a,b){const m=M.call(this,a,b);if(m)m.score+=(Ethnos.v(a,'martial')-.45)*22;return m};
 const L=Tech.lore;Tech.lore=function(t,ppl){return L.call(this,t,ppl)*(.85+Ethnos.v(t,'learned')*.3)}}

;
