/* ---- src/sim/worldbook.js ---- */
'use strict';
/* ===== The book of the world: what passed between the peoples, why, and what came of it (Phase 7.9) =====
   The chronicle (chronicle.js) keeps every event as a sentence and guesses what hangs together. This book keeps what happened
   between peoples as facts, taken once a day from the things themselves: treaties (Treaty.L), wars (Annals.wars), closed markets
   (Commerce.B), want (t.ecri), trading powers (t.tpow), roads (Routes.L, Routes.old), claims (Diplomacy.claims), borders
   (Geopol.P), spheres (t.sph), moods (Relate.R), waves of migrants (Exodus.F) and gifts of culture (Exchange.L).
     entry  {id, at, k (kind), a, b, o:[others], an, bn, x, y, text, why, imp 1..5, sub, c (its place in the chronicle),
             f:[[id, sure]]  what it came from      t:[ids]  what came of it
             m  how things stood that day           z  how they stood two years later}
   What it came from: for most kinds the simulation knows it (an embargo has an aim, a peace its war, a broken oath its oath);
   these links are "sure". For others the last thing between the two that could have led to it is taken, and the page says "after",
   not "because of". What came of it is measured, not told: opinion of each other, what they trade, what the others think of them.
   Every source carries a mark (wb) once it is in the book, so nothing is written twice, not even after loading.
   A world saved before this book is read back from the same sources, as far as they reach.
   Worldbook.off=1: nothing is written, everything else goes on as before. */
const WB_KINDS={
  treaty:{n:'Treaty',c:'#6f9ec4',i:'wb_treaty'},alliance:{n:'Alliance',c:'#5f9e52',i:'st_allied',g:'bond'},parted:{n:'Alliance ended',c:'#8d9aa6',i:'st_former_allies',g:'bond'},help:{n:'Help in need',c:'#8fbf5a',i:'wb_help',g:'bond'},friendly:{n:'Friendship',c:'#86bf4e',i:'st_friendly',g:'mood'},hostile:{n:'Hatred',c:'#b5502a',i:'st_hostile',g:'mood'},
  route:{n:'Trade route opened',c:'#d9a441',i:'wb_road',g:'trade'},cut:{n:'Trade route cut',c:'#c07a3c',i:'wb_cut',g:'trade'},lost:{n:'Trade route lost',c:'#a8693a',i:'wb_cut',g:'trade'},embargo:{n:'Markets closed',c:'#c5432f',i:'cm_shut',g:'trade'},opened:{n:'Markets opened',c:'#8fae4a',i:'cm_open',g:'trade'},crisis:{n:'Economic crisis',c:'#d8683a',i:'cm_want',g:'trade'},influence:{n:'Influence',c:'#e0b13f',i:'cm_power',g:'power'},
  betrayal:{n:'Betrayal',c:'#8e2f3c',i:'wb_broken',g:'bond'},claim:{n:'Claim',c:'#f07a3c',i:'geo_border',g:'land'},border:{n:'Border quarrel',c:'#e2832c',i:'geo_border',g:'land'},settled:{n:'Border settled',c:'#6fbf73',i:'geo_border',g:'land'},war:{n:'War',c:'#d8392c',i:'st_war',g:'war'},peace:{n:'Peace',c:'#9cc7d8',i:'st_former_enemies',g:'war'},
  vassal:{n:'Vassalage',c:'#c99a2e',i:'st_vassal',g:'power'},freed:{n:'Freedom',c:'#7fb5a0',i:'st_vassal',g:'power'},wave:{n:'Migration',c:'#7fa8a0',i:'mig_go',g:'folk'},culture:{n:'Cultural exchange',c:'#d58fb5',i:'mig_mix',g:'folk'}};
WB_KINDS.treaty.g='bond';
const WB_GROUPS={all:'Everything',bond:'Treaties & alliances',war:'War & peace',trade:'Trade',land:'Land & borders',power:'Power',folk:'People & culture',mood:'Moods'};
/* the words of the chronicle by which the same event is found there */
const WB_TELL={treaty:/agreed|pact|opened|gave|swore|share|bought|embass|treaty|pay/i,alliance:/alliance|stand together|side by side|defen/i,parted:/alliance|came to an end|parted/i,betrayal:/betray|went back|broke|sworn/i,embargo:/closed their markets|embargo|sell/i,opened:/opened|closed markets|lifted/i,crisis:/want came/i,route:/caravans|ships now|call the way/i,cut:/nothing goes/i,lost:/given up|no one travels/i,claim:/claim/i,settled:/stones|bought|divided|quarrel/i,war:/war/i,peace:/peace|truce|war|bowed|freedom|revenge|raids/i,vassal:/fealty|vassal|bowed|submit|lord/i,freed:/free|broke away|refused their tribute/i,influence:/trading power|listen/i,wave:/one family after another/i,help:/hunger|sent the|help/i,hostile:/hate/i,friendly:/friends/i,border:/border/i,culture:/./};
const Worldbook={
  off:0,L:[],nid:1,ready:0,acc:0,MAX:900,wait:[],stats:{n:0,linked:0,measured:0},
  reset(){this.L=[];this.nid=1;this.ready=0;this.warm=0;this.acc=0;this.wait=[];this.cq={};for(const k in this.stats)this.stats[k]=0},
  T(i){return Folk.tribes.get(+i)},
  any(i){return this.T(i)||(Folk.graveyard||[]).find(t=>t.id===+i)||null},
  get(id){let a=0,b=this.L.length-1;while(a<=b){const m=(a+b)>>1,e=this.L[m];if(e.id===id)return e;if(e.id<id)a=m+1;else b=m-1}return null},
  nm(i){const t=this.any(i);return t?'the '+t.name:'a people that is gone'},
  cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s},
  /* ---------- how things stand between two peoples ---------- */
  flow(a,b){let v=0;for(const[t,o]of[[a,b],[b,a]]){const im=t.mkt&&t.mkt.im;if(im)for(const k in im)v+=(im[k][o.id]||0)*(TRADE_VAL[k]||1)}return Math.round(v)},
  /* what the peoples who know a think of it, those two left out */
  talk(a,b){let s=0,n=0;for(const o of Folk.tribes.values()){if(o===a||o===b||!Explore.met(o,a)||!Polity.settled(o))continue;s+=Statecraft.rel(o,a);n++}return n?Math.round(s/n*10)/10:null},
  state(a,b){const m={v:b?[Math.round(Statecraft.rel(a,b)),Math.round(Statecraft.rel(b,a))]:null,tr:b?this.flow(a,b):0,c:Math.round((a.content==null?.6:a.content)*100),n:a.members.size};const h=this.talk(a,b);if(h!=null)m.h=h;return m},
  /* ---------- writing ---------- */
  put(e,old){old=old||e.at<W.time-DAY*4;const a=this.any(e.a),b=e.b?this.any(e.b):null;if(!a)return null;e.id=this.nid++;e.an=a.name;e.bn=b?b.name:'';e.o=(e.o||[]).filter(i=>i!==e.a&&i!==e.b).slice(0,8);e.f=[];e.t=[];e.imp=e.imp||2;e.why=String(e.why||'').slice(0,160);if(e.x==null&&a.camp){const q=b&&b.camp&&/^(border|claim|settled|route|cut|lost)$/.test(e.k)?[(a.camp.x+b.camp.x)/2,(a.camp.y+b.camp.y)/2]:[a.camp.x,a.camp.y];e.x=q[0];e.y=q[1]}e.x=Math.round(e.x||0);e.y=Math.round(e.y||0);
    this.L.push(e);this.stats.n++;if(this.L.length>this.MAX)this.thin();
    for(const[c,sure]of this.root(e))if(c&&c!==e&&c.id<e.id&&c.at<=e.at+1&&!e.f.some(q=>q[0]===c.id)){e.f.push([c.id,sure?1:0]);if(c.t.length<16)c.t.push(e.id);this.stats.linked++}
    if(!old){const A=this.T(e.a),B=e.b?this.T(e.b):null;if(e.imp>=2&&A&&(B||!e.b)){e.m=this.state(A,B);this.wait.push([e.id,e.at+YEAR*2])}this.told(e)}
    return e},
  /* its place in the chronicle; what is told nowhere else is told there. The sure links go into the chronicle as well */
  told(e){const R=WB_TELL[e.k],C=Chronicle.list;let q=null;for(let i=C.length-1;i>=0&&C[i].at>=e.at-DAY*1.6;i--){const c=C[i];if(c.t.includes(e.a)&&(!e.b||c.t.includes(e.b))&&R.test(c.text)){q=c;break}}
    if(!q&&e.imp>=3){const K={war:'war',peace:'war',embargo:'economy',crisis:'crisis',route:'economy',cut:'economy',lost:'economy',wave:'migration',culture:'culture',vassal:'politics',freed:'politics'}[e.k]||'diplomacy';q=Chronicle.add(this.any(e.a),e.text,K,{imp:Math.min(3,e.imp),x:e.x,y:e.y});if(q&&e.b&&!q.t.includes(e.b))q.t.push(e.b)}
    if(!q)return;e.c=q.id;for(const[i,s]of e.f){if(!s)continue;const f=this.get(i),p=f&&f.c&&Chronicle.get(f.c);if(p&&p!==q&&p.id<q.id&&!q.b.includes(p.id)){q.b.unshift(p.id);if(q.b.length>4)q.b.pop();if(!p.a.includes(q.id)&&p.a.length<8)p.a.push(q.id)}}},
  thin(){const cut=Math.floor(this.MAX*.88),keep=new Set(this.L.map((e,i)=>[e.imp*260+i+(e.t.length?120:0)+(W.time-e.at<YEAR*8?2000:0),e.id]).sort((p,q)=>q[0]-p[0]).slice(0,cut).map(q=>q[1]));this.L=this.L.filter(e=>keep.has(e.id));for(const e of this.L){e.f=e.f.filter(q=>keep.has(q[0]));e.t=e.t.filter(i=>keep.has(i))}this.wait=this.wait.filter(q=>keep.has(q[0]))},
  /* ---------- what it came from ---------- */
  /* the latest of these kinds within so many years: between the same two ('p'), or touching one of them ('a' / 'b' / 'e' either) */
  last(e,K,y,who,f){for(let i=this.L.length-1;i>=0;i--){const c=this.L[i];if(c===e||c.at>e.at+1)continue;if(c.at<e.at-y*YEAR)break;if(!K.includes(c.k))continue;const S=[c.a,c.b].concat(c.o),A=S.includes(e.a),B=!!e.b&&S.includes(e.b);if(!(who==='p'?A&&B:who==='a'?A:who==='b'?B:A||B))continue;if(f&&!f(c))continue;return c}return null},
  root(e){const p=(K,y,f)=>this.last(e,K,y,'p',f),a=(K,y,f)=>this.last(e,K,y,'a',f),b=(K,y,f)=>this.last(e,K,y,'b',f),x=(K,y,f)=>this.last(e,K,y,'e',f),w=e.why,one=(...L)=>{for(const q of L)if(q[0])return[q];return[]};
    switch(e.k){
      case'peace':return one([p(['war'],60,c=>e.w?c.w===e.w:true),1]);
      case'betrayal':return one([p(['treaty','alliance','settled','vassal'],80,c=>e.q?c.q===e.q:true),1]).concat(one([a(['claim','crisis','war','betrayal'],4,c=>c.a===e.a&&(c.b===e.b||c.k==='crisis')),0]));
      case'parted':return one([p(['betrayal','war'],1.5),1],[p(['hostile','claim','embargo','border'],8),0],[p(['alliance'],80),0]);
      case'alliance':case'help':{if(e.k==='help')return one([this.last(e,['crisis'],6,'b',c=>c.a===e.b),1],[p(['treaty','alliance'],12),0]);
        if(e.foe){const c=this.last(e,['war','betrayal','claim','vassal','embargo','influence','border'],8,'e',c=>c.a===e.foe||c.b===e.foe);if(c)return[[c,1]]}return one([p(['help'],10),0],[x(['war'],3,c=>c.k==='war'),0],[p(['treaty','friendly','route'],14),0])}
      case'treaty':{if(e.foe){const c=this.last(e,['war','betrayal','claim'],6,'e',c=>c.a===e.foe||c.b===e.foe);if(c)return[[c,1]]}
        if(e.sub==='share')return one([x(['crisis'],4),0],[p(['help','route','treaty'],12),0]);if(e.sub==='tribute')return one([p(['war','hostile','claim','border'],6),0]);if(/^(trade|access)$/.test(e.sub))return one([p(['opened','peace','route'],8),0],[p(['treaty','friendly'],14),0]);if(e.sub==='passage')return one([a(['war'],2),0]);return one([p(['peace','friendly','help','treaty'],10),0],[p(['hostile','claim','border'],6),0])}
      case'settled':return one([p(['claim'],60),1],[p(['border'],12),0]);
      case'embargo':return e.sub==='claim'?one([p(['claim'],40,c=>c.a===e.b),1]):e.sub==='stop'?one([b(['war'],20),1]):e.sub==='oath'?one([p(['betrayal'],40,c=>c.a===e.b),1],[p(['war'],20),0]):e.sub==='open'?one([p(['embargo'],20),1],[p(['influence','hostile'],10),0]):one([p(['betrayal','war','border','claim','hostile'],12),0]);
      case'opened':return one([p(['embargo'],60,c=>e.q?c.q===e.q:true),1]);
      case'crisis':return/war|army|soldier/.test(w)?one([x(['war'],8),1]):/closed|market|embargo|sell|let no/.test(w)?one([p(['embargo'],20),1],[p(['betrayal','hostile'],8),0]):/keep their/.test(w)?one([b(['crisis','war'],5),0]):one([p(['cut','lost'],4),1],[p(['war','embargo'],6),0]);
      case'cut':case'lost':return/war|army|soldier/.test(w)?one([p(['war'],20),1],[x(['war'],8),1]):/market|closed/.test(w)?one([p(['embargo'],30),1]):e.k==='lost'?one([p(['cut'],12),1],[p(['route'],80),0]):[];
      case'route':return one([p(['treaty'],12,c=>/^(trade|access|share)$/.test(c.sub)),0],[p(['peace','opened'],8),0]);
      case'claim':return one([a(['peace'],25,c=>/lost/.test(w)),1],[p(['war','border','hostile'],8),0],[a(['crisis'],4,c=>c.a===e.a),0]);
      case'border':return one([p(['claim'],40),1],[p(['betrayal','war','hostile'],8),0],[this.last(e,['wave'],6,'p'),0]);
      case'war':{const g=e.sub,L=g==='claim'?one([p(['claim'],60,c=>c.a===e.a),1]):g==='market'?one([p(['embargo'],20),1],[a(['crisis'],6,c=>c.a===e.a),1]):g==='league'?one([a(['treaty','alliance'],12,c=>c.sub==='coal'),1]):g==='freedom'?one([p(['vassal'],200),1]):g==='revenge'?one([p(['betrayal','war','peace'],30),1]):[];
        for(const q of one([p(['betrayal','embargo','claim','border'],6),0],[p(['hostile'],5),0],[a(['crisis'],2,c=>c.a===e.a),0]))if(!L.length||q[0]!==L[0][0])L.push(q);return L}
      case'vassal':return one([p(['war'],1.2),1],[p(['peace'],1),1],[b(['war','crisis'],4),0],[p(['help','influence','treaty'],12),0]);
      case'freed':return one([p(['vassal'],200),1]).concat(one([p(['war'],2),0],[x(['crisis','war'],3),0]));
      case'influence':return e.sub==='sphere'?one([p(['help','vassal','alliance'],14),0],[a(['influence'],20,c=>c.a===e.a&&c.sub!=='sphere'),0],[p(['treaty','route'],14),0]):one([a(['route'],60),0]);
      case'wave':return e.sub==='war'?one([a(['war'],6),1]):/^(hunger|crowd)$/.test(e.sub)?one([a(['crisis'],4,c=>c.a===e.a),1],[a(['war','cut'],2),0]):/^(rule|faith)$/.test(e.sub)?one([a(['vassal','war'],10),0]):e.sub==='home'?one([a(['wave'],30,c=>c.a===e.b&&c.b===e.a),1]):[];
      case'culture':return e.sub==='folk'?one([p(['wave'],40),1]):e.sub==='road'?one([p(['route'],80),1]):e.sub==='lord'?one([p(['vassal'],200),1]):e.sub==='envoy'?one([p(['alliance','treaty'],60),1]):one([p(['route','wave','treaty'],40),0]);
      case'hostile':return/betray|treaty|word|oath|went back/.test(w)?one([p(['betrayal'],30),1]):/claim|land|border/.test(w)?one([p(['claim','border'],30),1]):/market|trader|dear|sell|duty/.test(w)?one([p(['embargo'],20),1]):/war|dead|fought|killed/.test(w)?one([p(['war'],30),1]):one([p(['betrayal','war','claim','embargo','border'],8),0]);
      case'friendly':return/fed|hunger|help/.test(w)?one([p(['help'],20),1]):/trade|trader|goods/.test(w)?one([p(['route','treaty'],40),1]):/alliance|treat|pact/.test(w)?one([p(['alliance','treaty'],30),1]):/enemy/.test(w)?one([x(['war'],8),0]):one([p(['peace','help','treaty','settled'],10),0]);}
    return[]},
  /* ---------- reading the world: what is new since yesterday ---------- */
  find(){const N=[],T=i=>this.T(i),n=i=>this.nm(i),C=s=>this.cap(s),now=W.time,put=e=>N.push(e),fresh=at=>Math.min(now,isFinite(at)?at:now);
    /* treaties and how they end */
    for(const q of Treaty.L){if(!q.wb){q.wb=1;const[a,b]=q.k==='vassal'?[q.lord||q.P[0],q.P.find(i=>i!==(q.lord||q.P[0]))]:q.P,o=q.P.slice(2),A='the '+(q.k==='vassal'?(this.any(a)||{name:'?'}).name:q.N[0]),B='the '+(q.k==='vassal'?(this.any(b)||{name:'?'}).name:q.N[1]),K=TREATY_KINDS[q.k],e={at:fresh(q.at),a,b,o,q:q.id,sub:q.k};if(!K||!b)continue;
        if(q.k==='peace'){if(!Annals.wars.some(w=>w.end&&(w.a===a&&w.b===b||w.a===b&&w.b===a)&&Math.abs(w.end-q.at)<YEAR*.2))put(Object.assign(e,{k:'peace',imp:3,text:C(A)+' and '+B+' made peace'+(q.name&&q.cid?': the '+q.name:'')+'.',why:(q.terms||[]).slice(0,2).join('; ')}))}
        else if(q.k==='vassal')put(Object.assign(e,{k:'vassal',imp:4,text:C(B)+' became the vassals of '+A+'.'}));
        else if(/^(ally|def|coal)$/.test(q.k))put(Object.assign(e,{k:'alliance',imp:q.k==='def'?3:4,foe:q.foe||0,text:q.k==='coal'?C(q.N.slice(0,-1).map(x=>'the '+x).join(', ')+' and the '+q.N[q.N.length-1])+' swore to stand together against '+(q.foeN?'the '+q.foeN:'a common enemy')+'.':C(A)+' and '+B+(q.k==='ally'?' swore an alliance.':' swore to defend each other.')}));
        else if(q.k==='settle')put(Object.assign(e,{k:'settled',imp:3,text:C(A)+' and '+B+' settled their quarrel about the border.',why:(q.terms||[])[0]||''}));
        else put(Object.assign(e,{k:'treaty',imp:/^(share|tribute|guar|access)$/.test(q.k)?3:/^(emb|open)$/.test(q.k)?1:2,foe:q.foe||0,text:q.k==='guar'?C(A)+' swore to protect '+B+'.':q.k==='tribute'&&q.give&&q.give[0]?C(n(q.give[0].f))+' bought peace from '+n(q.give[0].t)+' with a tribute.':q.k==='emb'?C(A)+' and '+B+' opened embassies in each other\'s towns.':q.k==='open'?C(A)+' and '+B+' opened their borders to each other.':C(A)+' and '+B+' agreed on '+(/^Sharing/.test(K.name)?'the sharing of goods':/^Right/.test(K.name)?'the right of passage':'a '+K.name.toLowerCase())+'.',why:(q.terms||[]).slice(0,2).join('; ')}))}
      if(q.end&&q.wb<2){q.wb=2;const h=q.end.how,at=fresh(q.end.at),by=q.end.by,K=TREATY_KINDS[q.k];if(!K)continue;const v=q.k==='vassal'?q.P.find(i=>i!==q.lord):0;
        if(h==='broken'&&by){const o=q.P.filter(i=>i!==by);if(q.k==='peace'&&!q.cid)continue;if(q.k==='share'&&/hungry|none to send|no one to send|never came/.test(q.end.why||'')){put({k:'treaty',at,a:by,b:o[0],q:q.id,sub:'short',imp:2,text:C(n(by))+' could not send what they had promised '+n(o[0])+', and the agreement fell apart.',why:q.end.why});continue}put({k:'betrayal',at,a:by,b:o[0],o:o.slice(1),q:q.id,sub:q.k,imp:/^(ally|def|coal)$/.test(q.k)?5:/^(nap|vassal|settle|peace|guar)$/.test(q.k)?4:3,text:C(n(by))+' broke the '+({nap:'pact of peace',emb:'peace of the embassies',share:'agreement to share goods',open:'agreement on open borders'}[q.k]||K.name.toLowerCase())+' with '+n(o[0])+'.',why:q.end.why})}
        else if(q.k==='vassal'&&!/gone/.test(h)){const V=T(v);if(V&&V.overlord!==q.lord)put({k:'freed',at,a:v,b:q.lord,q:q.id,imp:3,text:C(n(v))+' were no longer the vassals of '+n(q.lord)+'.',why:q.end.why})}
        else if(/^(ally|def)$/.test(q.k)&&h!=='gone'){const[A,B]=q.P.map(T);if(A&&B&&!(A.allies&&A.allies[B.id])&&!Diplomacy.pact(A,B,'def'))put({k:'parted',at,a:A.id,b:B.id,q:q.id,imp:3,text:'The alliance of '+n(A.id)+' and '+n(B.id)+' came to an end.',why:q.end.why})}}
      /* one who left a league */
      if(q.br&&(q.wbr||0)<q.br.length){if(q.k==='coal'||q.k==='vassal')for(const r of q.br.slice(q.wbr||0)){const o=q.P.filter(i=>i!==r.by);if(!q.end&&o.length)put({k:'betrayal',at:fresh(r.at),a:r.by,b:o[0],o:o.slice(1),q:q.id,sub:q.k,imp:q.k==='coal'?4:3,text:C(n(r.by))+(q.k==='vassal'?' left their vassals, '+n(o[0])+', to their enemies.':' went back on the '+(q.name||'coalition')+'.'),why:r.why||''})}q.wbr=q.br.length}}
    /* wars */
    for(const w of Annals.wars){if(!w.wb){w.wb=1;const g=WAR_GOALS[w.goal];put({k:'war',at:fresh(w.at),a:w.a,b:w.b,w:w.id,sub:w.goal,imp:w.goal==='raid'?3:4,text:'The '+w.an+' went to war against the '+w.bn+(w.name?': '+w.name.replace(/^The /,'the '):'')+'.',why:(w.rs||[])[0]||(g?g.name:'')})}
      if(w.end&&w.wb<2){w.wb=2;const d=(w.dead||[0,0]);put({k:'peace',at:fresh(w.end),a:w.a,b:w.b,w:w.id,imp:w.goal==='raid'?2:3,text:(w.name||'The war')+' ended: '+(w.res==='won'?'the '+w.an+' '+((WAR_GOALS[w.goal]||{}).won||'won'):w.res==='lost'?'the '+w.bn+' held':'both were worn out')+(w.tr&&w.tr.name?', with the '+w.tr.name:'')+'.',why:w.tr?(w.tr.terms||[]).slice(0,2).join('; '):d[0]+d[1]?d[0]+d[1]+' had fallen':''})}}
    /* closed markets */
    for(const q of Commerce.B){if(q.lead){q.wb=2;continue}if(!q.wb){q.wb=1;const J=Commerce.B.filter(e=>e.lead===q.a&&e.b===q.b&&!e.end).map(e=>e.a);q.wid=q.wid||this.nid+1e6*Math.round(q.at);put({k:'embargo',at:fresh(q.at),a:q.a,b:q.b,o:J,q:q.wid,sub:q.aim,imp:J.length?4:3,text:C(n(q.a))+' closed their markets to '+n(q.b)+'.',why:q.why})}
      if(q.end&&q.wb<2){q.wb=2;put({k:'opened',at:fresh(q.end),a:q.a,b:q.b,q:q.wid,imp:q.how==='won'?3:2,text:q.how==='won'?'The closed markets did their work: '+n(q.b)+' '+(((COMM_AIM[q.aim]||{}).won)||'gave in')+'.':C(n(q.a))+' opened their markets to '+n(q.b)+' again.'})}}
    /* want, trading powers, spheres */
    for(const t of Folk.tribes.values()){const c=t.ecri;if(c&&!c.wb){c.wb=1;put({k:'crisis',at:fresh(c.at),a:t.id,b:T(c.from)?c.from:0,imp:4,text:'The '+t.name+' fell into want: no '+c.ks.map(k=>TRADE_NAME[k]||k).join(' and no ')+' came any more.',why:c.why})}
      if(t.tpow&&!t.tpow.wb){t.tpow.wb=1;const L=Commerce.weight(t).L;put({k:'influence',at:fresh(t.tpow.at),a:t.id,b:0,o:L.slice(0,6).map(q=>q[0].id),sub:'trade',imp:4,text:'The '+t.name+' became a great trading power.',why:L.length?L.length+' peoples live partly by their goods':''})}
      const s=t.sph;if(s&&!s.wb&&now-s.at>YEAR){s.wb=1;if(T(s.by))put({k:'influence',at:fresh(now),a:s.by,b:t.id,sub:'sphere',imp:1,text:'The '+t.name+' listen to '+n(s.by)+' now.'})}}
    /* roads */
    for(const r of Routes.L){const a=T(r.a),b=T(r.b);if(!a||!b)continue;if(r.lv>=2&&!r.wb){r.wb=1;const g=Routes.main(r).slice(0,2).map(k=>TRADE_NAME[k]);put({k:'route',at:now,a:r.a,b:r.b,sub:r.sea?'sea':'land',imp:r.lv>2?3:2,text:(r.sea?'Ships sailed':'Caravans went')+' between '+(a.camp.name===b.camp.name?'the '+a.name+' and the '+b.name:a.camp.name+' and '+b.camp.name)+' all year'+(g.length?', with '+g.join(' and '):'')+'.'})}
      if(r.wb&&r.st==='cut'&&r.wb!==2&&now-r.stAt>DAY*2){r.wb=2;if(!(r.wbT>now-YEAR*3)){r.wbT=now;put({k:'cut',at:now,a:r.a,b:r.b,sub:r.sea?'sea':'land',imp:r.lv>2||r.top>2?4:3,text:'Nothing went '+(r.sea?'over the sea ':'')+'between '+(a.camp.name===b.camp.name?'the '+a.name+' and the '+b.name:a.camp.name+' and '+b.camp.name)+' any more.',why:r.why})}}else if(r.wb===2&&r.st!=='cut')r.wb=3}
    for(const r of Routes.old)if(!r.wb){r.wb=1;if(r.top>=2&&(this.any(r.a)&&this.any(r.b)))put({k:'lost',at:fresh(r.to),a:r.a,b:r.b,sub:r.sea?'sea':'land',imp:r.top>2?3:2,text:'The '+(r.sea?'sea road':'road')+' '+(/ and /.test(r.nm)?'between '+r.nm:r.nm.replace(/^the /,'called the '))+' was given up.',why:r.why})}
    /* land */
    for(const c of Diplomacy.claims)if(!c.wb){c.wb=1;put({k:'claim',at:fresh(c.at),a:c.a,b:c.b,x:c.x,y:c.y,imp:3,text:C(n(c.a))+' laid claim to the '+c.why+', held by '+n(c.b)+'.',why:(c.r||[]).slice(0,3).map(r=>GEO_WHY[r[0]]).filter(Boolean).join(', ')})}
    if(!Geopol.off)for(const k in Geopol.P){const q=Geopol.P[k];if((q.st==='disputed'||q.st==='strained')&&q.heat>.5){if(!(q.wb>now-YEAR*6)){q.wb=now;const R=Geopol.why(q).filter(r=>r[0]>0);put({k:'border',at:now,a:q.a,b:q.b,x:q.x,y:q.y,imp:3,text:'The border between '+n(q.a)+' and '+n(q.b)+' was no longer safe'+(Geopol.men(q,T(q.a)).length||Geopol.men(q,T(q.b)).length?', and soldiers stood there':'')+'.',why:R.slice(0,2).map(r=>r[1]).join(', ')})}}}
    /* moods */
    for(const k in Relate.R){const r=Relate.R[k],H=r.H;if(!H||!H.length)continue;const h=H[H.length-1];if(!(h.at>(r.wb||-1e9)))continue;const first=r.wb==null;r.wb=h.at;if(!/^(hostile|friendly)$/.test(h.to)||h.from==='war'&&h.to==='hostile'||h.from==='allied'||first&&!this.ready&&now-h.at>YEAR*40)continue;if(!T(r.a)||!T(r.b)||this.last({at:h.at,a:r.a,b:r.b},[h.to],6,'p'))continue;const w=String(h.why||'');put({k:h.to,at:fresh(h.at),a:r.a,b:r.b,imp:1,text:C(n(r.a))+(h.to==='hostile'?' came to hate ':' began to call ')+n(r.b)+(h.to==='hostile'?'':' their friends')+'.',why:w.replace(/\bwe\b/g,'they').replace(/\bours\b/g,'theirs').replace(/\bour\b/g,'their').replace(/\bus\b/g,'them')})}
    /* people on the move, and what they bring */
    for(const f of Exodus.F)if(f.wave&&!f.wb){f.wb=1;if(this.any(f.a)&&this.any(f.b))put({k:'wave',at:fresh(f.at),a:f.a,b:f.b,sub:f.k,imp:3,text:f.n+' people of the '+f.an+' went to live with the '+f.bn+'.',why:f.k==='home'?'it was quiet at home again':(MIG_WHY[f.k]||{}).name?MIG_WHY[f.k].name.toLowerCase():''})}
    this.gifts(put);
    /* who attacks breaks everything at once: one entry, under the gravest of the oaths */
    const B={};for(const e of N)if(e.k==='betrayal'){const k=e.a+':'+e.b;(B[k]||(B[k]=[])).push(e)}for(const k in B){const L=B[k];if(L.length<2)continue;L.sort((x,y)=>y.imp-x.imp);const G=L.filter(e=>Math.abs(e.at-L[0].at)<DAY*3).slice(1);for(const e of G)N.splice(N.indexOf(e),1);if(G.length)L[0].why=(L[0].why||'')+(L[0].why?'; ':'')+'with it fell '+G.length+(G.length===1?' other agreement':' other agreements')}
    return N},
  /* one gift is a curiosity, four in a dozen years are an age of learning from each other */
  gifts(put){const now=W.time,G={};let any=0;for(let i=Exchange.L.length-1;i>=0;i--){const e=Exchange.L[i];if(e.at<now-YEAR*12)break;if(!e.wb)any=1;const k=e.a+':'+e.b;(G[k]||(G[k]=[])).push(e)}if(!any)return;for(const e of Exchange.L)e.wb=1;const Q=this.cq||(this.cq={});
    for(const k in G){const L=G[k],god=L.find(e=>e.k==='god'&&W.time-e.at<YEAR);if(L.length<4&&!(god&&L.length>1)||Q[k]>now-YEAR*20)continue;const a=this.any(L[0].a),b=this.any(L[0].b);if(!a||!b)continue;Q[k]=now;const by={};for(const e of L)by[e.by]=(by[e.by]||0)+1;const way=Object.keys(by).sort((x,y)=>by[y]-by[x])[0];put({k:'culture',at:now,a:L[0].b,b:L[0].a,sub:way,imp:3,text:'The '+a.name+' learned much from the '+b.name+': '+[...new Set(L.map(e=>({word:'words',god:'gods',feast:'feasts',music:'songs',cuisine:'dishes',art:'ways of ornament',taboo:'customs of the table',craft:'crafts'}[e.k]||'customs')))].slice(0,4).join(', ')+'.',why:XCH_BY[way]||''})}
    for(const k in Q)if(Q[k]<now-YEAR*20)delete Q[k]},
  /* help in need: told by those who give it (see below) */
  helped(f,t,what){if(this.off||!this.ready||!f||!t||this.last({at:W.time,a:f.id,b:t.id},['help'],3,'p',c=>c.a===f.id))return;this.put({k:'help',at:W.time,a:f.id,b:t.id,imp:3,text:'The '+f.name+' helped the '+t.name+' in their need'+(what?' with '+what:'')+'.'})},
  daily(){/* the older books are written up first */if(!this.ready&&(this.warm=(this.warm||0)+1)<3)return;const old=!this.ready,N=this.find().filter(e=>!old||e.imp>1);N.sort((p,q)=>p.at-q.at);for(const e of N)this.put(e,old);this.ready=1;
    /* two years later */
    while(this.wait.length&&this.wait[0][1]<=W.time){const e=this.get(this.wait.shift()[0]),A=e&&this.T(e.a),B=e&&e.b?this.T(e.b):null;if(!e||!A||e.b&&!B)continue;e.z=this.state(A,B);this.stats.measured++}},
  /* ---------- reading it ---------- */
  /* what came of it, in words: only what really changed */
  after(e){const m=e.m,z=e.z,R=[];if(!m||!z)return R;const A='the '+e.an,B='the '+e.bn;if(m.v&&z.v){const d0=z.v[0]-m.v[0],d1=z.v[1]-m.v[1];if(Math.abs(d1)>=6)R.push([d1,this.cap(B)+' thought '+(d1>0?'better':'worse')+' of '+A,m.v[1],z.v[1]]);if(Math.abs(d0)>=6)R.push([d0,this.cap(A)+' thought '+(d0>0?'better':'worse')+' of '+B,m.v[0],z.v[0]])}
    if(e.b&&Math.abs(z.tr-m.tr)>=Math.max(4,m.tr*.25))R.push([z.tr>m.tr?1:-1,z.tr>m.tr?'More was traded between them':'Less was traded between them',m.tr,z.tr]);if(m.h!=null&&z.h!=null&&Math.abs(z.h-m.h)>=2.5)R.push([z.h-m.h,'The other peoples thought '+(z.h>m.h?'better':'worse')+' of '+A,Math.round(m.h),Math.round(z.h)]);
    if(Math.abs(z.c-m.c)>=12)R.push([z.c-m.c,'The people of '+A+' were '+(z.c>m.c?'more':'less')+' content',m.c,z.c]);if(Math.abs(z.n-m.n)>=Math.max(6,m.n*.15))R.push([z.n-m.n,this.cap(A)+' were '+(z.n>m.n?'more':'fewer'),m.n,z.n]);return R},
  list(o){o=o||{};const L=[];for(let i=this.L.length-1;i>=0;i--){const e=this.L[i];if(o.g&&o.g!=='all'&&WB_KINDS[e.k].g!==o.g)continue;if(o.t&&e.a!==o.t&&e.b!==o.t&&!e.o.includes(o.t))continue;if(o.b&&e.a!==o.b&&e.b!==o.b&&!e.o.includes(o.b))continue;if(o.imp&&e.imp<o.imp)continue;L.push(e);if(L.length>=(o.n||60))break}return L},
  /* the whole story one event belongs to, oldest first */
  tale(id,max=24){const S=new Set([id]),Q=[id];while(Q.length&&S.size<max){const e=this.get(Q.shift());if(!e)continue;for(const i of e.f.map(q=>q[0]).concat(e.t))if(!S.has(i)&&S.size<max){S.add(i);Q.push(i)}}return[...S].map(i=>this.get(i)).filter(Boolean).sort((a,b)=>a.at-b.at||a.id-b.id)},
  /* the stories worth telling: linked events, the weightiest first */
  tales(n=6,since){const seen=new Set(),L=[];for(let i=this.L.length-1;i>=0;i--){const e=this.L[i];if(since&&e.at<since)break;if(seen.has(e.id)||!e.f.length&&!e.t.length)continue;const T=this.tale(e.id,14);for(const q of T)seen.add(q.id);if(T.length<3)continue;const k=new Set(T.map(q=>q.k)),l=T[T.length-1];L.push({T,k,s:k.size*3+T.reduce((s,q)=>s+q.imp,0)*.6-(W.time-l.at)/YEAR*.25,name:this.titled(T,k)})}return L.sort((a,b)=>b.s-a.s).slice(0,n)},
  titled(T,k){const h=q=>k.has(q),pair=T.find(e=>e.b)||T[0],x='the '+pair.an+(pair.bn?' and the '+pair.bn:'');const w=T.find(e=>e.k==='betrayal'&&e.imp>3);return w?'The broken word of the '+w.an:h('claim')&&h('war')?'A quarrel over land that came to war: '+x:h('claim')&&h('settled')?'A quarrel over land that was settled: '+x:h('crisis')&&h('help')?'Bread in a hard year: '+x:h('crisis')&&(h('war')||h('cut')||h('embargo'))?'When the goods stopped coming: '+x:h('embargo')?'Closed markets: '+x:h('culture')?'What two peoples learned: '+x:h('wave')?'Those who left: '+x:h('vassal')?'Lords and vassals: '+x:h('war')?'War and what came of it: '+x:h('alliance')?'How they became allies: '+x:h('route')?'By the trade road: '+x:'Between '+x},
  /* in worlds from before Folk.properName several peoples could bear the very same name: the oldest keeps it, the others take one of their own */
  names(){const S=new Map();let n=0;for(const t of[...Folk.tribes.values()].sort((a,b)=>(a.founded||0)-(b.founded||0)||a.id-b.id)){if(!S.has(t.name)){S.set(t.name,t);continue}if(!t.lang||!t.camp)continue;const was=t.name,q=Folk.properName(t.lang,[t.camp.feature||'river'],t);t.name=q.name;t.meaning=q.meaning;S.set(t.name,t);n++;for(const T of Treaty.L)if(!T.end)T.P.forEach((i,j)=>{if(i===t.id)T.N[j]=t.name});Folk.event(t,'There were too many who called themselves '+was+'. The people of '+t.camp.name+' took a name of their own: '+t.name+'.','culture')}return n},
  /* ---------- after loading ---------- */
  mend(){const num=v=>typeof v==='number'&&isFinite(v),ob=o=>o&&typeof o==='object'&&!Array.isArray(o);if(!Array.isArray(this.L))this.L=[];const ids=new Set();this.L=this.L.filter(e=>ob(e)&&num(e.id)&&num(e.at)&&WB_KINDS[e.k]&&num(e.a)&&typeof e.text==='string'&&!ids.has(e.id)&&ids.add(e.id)).sort((a,b)=>a.id-b.id);
    for(const e of this.L){if(e.at>W.time)e.at=W.time;e.f=Array.isArray(e.f)?e.f.filter(q=>Array.isArray(q)&&ids.has(q[0])&&q[0]<e.id):[];e.t=Array.isArray(e.t)?e.t.filter(i=>ids.has(i)&&i>e.id):[];if(!Array.isArray(e.o))e.o=[];if(!num(e.imp))e.imp=2;e.b=num(e.b)?e.b:0;e.an=String(e.an||'?');e.bn=String(e.bn||'');e.why=typeof e.why==='string'?e.why:'';if(!num(e.x)||!num(e.y))e.x=e.y=0;for(const w of['m','z'])if(e[w]&&(!ob(e[w])||!num(e[w].tr)||!num(e[w].c)||!num(e[w].n)||e[w].v&&!(Array.isArray(e[w].v)&&e[w].v.every(num))))delete e[w]}
    const top=this.L.length?this.L[this.L.length-1].id:0;if(!num(this.nid)||this.nid<=top)this.nid=top+1;this.wait=Array.isArray(this.wait)?this.wait.filter(q=>Array.isArray(q)&&ids.has(q[0])&&num(q[1])):[];if(!num(this.acc))this.acc=0;if(!num(this.ready))this.ready=0;if(!ob(this.cq))this.cq={};if(!ob(this.stats))this.stats={};for(const k of['n','linked','measured'])if(!num(this.stats[k]))this.stats[k]=0},
};
SAVE_MODS.Worldbook=[()=>Worldbook,'off MAX'];
DV.on('worldReset',()=>Worldbook.reset());
DV.on('simStep',sd=>{if(!W||!Folk.tribes||Worldbook.off)return;Worldbook.acc+=sd;if(Worldbook.acc<DAY)return;Worldbook.acc=0;try{Worldbook.daily()}catch(e){console.error('Worldbook',e)}});
{const U0=SaveGame.unpack;SaveGame.unpack=function(){const r=U0.apply(this,arguments),f=()=>{try{Worldbook.mend();Worldbook.names();Worldbook.warm=0}catch(e){console.warn(e)}};if(r&&r.then)return r.then(x=>{f();return x});f();return r};
 /* bread that came when it was needed: agreed deliveries, and coin sent to those in want */
 const G0=Treaty.got;Treaty.got=function(q,g,f,t){const was=q.told,r=G0.apply(this,arguments);if(q.told!==was&&q.told===W.time)Worldbook.helped(f,t,TRADE_NAME[g.k]);return r}}

;
