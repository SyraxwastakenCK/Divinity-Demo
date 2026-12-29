/* ---- src/ui/history_ui.js ---- */
'use strict';
/* ===== History of the world (Phase 3.4) =====
   A window opened from the Civilizations tab:
     timeline    one row per tribe that ever lived (founding to today or to its end), coloured by the age it was in;
                 tap a row to open that tribe
     firsts      the first people in the world to make each discovery, and to enter each age
     knowledge   every discovery of the tree, grouped by age: who knows it now and what it does
     great events the world's own record (first tribe, eras, splits, tribes that vanished) */
const HistoryUI={
  t:0,tab:'time',
  init(){const d=el('div','g panel');d.id='hist';d.hidden=true;document.body.append(d)},
  toggle(){const d=$('#hist');d.hidden=!d.hidden;if(!d.hidden)this.render(true)},
  render(force){const d=$('#hist');if(!d||d.hidden)return;
    if(force||!d.querySelector('.hbody')){d.innerHTML='<div class="row"><b class="tt">History of the world</b><button class="chip" data-k="x">Close</button></div>'+
        '<div class="row htabs">'+[['time','Timeline'],['firsts','Firsts'],['tree','Knowledge'],['realms','Realms'],['faith','Faiths'],['lang','Languages'],['divine','The god\'s deeds'],['memory','World memory'],['events','Great events']].map(([k,n])=>'<button class="chip'+(this.tab===k?' on':'')+'" data-tab="'+k+'">'+Art.icon(Look.HIST[k]||'scroll')+n+'</button>').join('')+'</div><div class="hbody"></div>';
      d.querySelector('[data-k=x]').onclick=()=>{d.hidden=true};d.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.tab;this.render(true)})}
    const B=d.querySelector('.hbody'),live=[...Folk.tribes.values()];
    const head='<div class="sub">Year '+Folk.year()+' &middot; '+live.length+' living tribe'+(live.length===1?'':'s')+', '+(Folk.graveyard||[]).length+' gone &middot; '+Folk.list.length+' people</div>';
    if(this.tab==='time'){
      B.innerHTML=head+'<div class="legend">'+ERAS.slice(1).map(e=>'<i style="background:'+e.col+'"></i>'+e.name.replace(' age','')).join(' ')+'</div><canvas id="htl"></canvas>'+
        (live.length?'':'<div class="dim">No tribe has formed yet. Place humans on the land: when they come together, their story begins here.</div>');
      this.timeline(B.querySelector('#htl'))}
    else if(this.tab==='firsts'){
      const rows=Object.values(TECH).filter(T=>History.firsts[T.id]&&T.cost>0).sort((a,b)=>History.firsts[a.id].at-History.firsts[b.id].at).map(T=>{const f=History.firsts[T.id];return'<div><span>Year '+Folk.year(f.at)+'</span> <b>'+T.name+'</b>: the '+f.tribe+'</div>'});
      const eras=ERAS.map((E,e)=>e).filter(e=>e>1&&History.eraFirst[e]).map(e=>'<div class="era"><span>Year '+Folk.year(History.eraFirst[e].at)+'</span> <b>'+ERAS[e].name+'</b>: the '+History.eraFirst[e].tribe+'</div>');
      B.innerHTML=head+'<div class="life hist">'+(eras.concat(rows).join('')||'<div>Nothing has been discovered yet.</div>')+'</div>'}
    else if(this.tab==='tree'){let h=head;
      for(let e=1;e<ERAS.length;e++){h+='<div class="sec" style="color:'+ERAS[e].col+'">'+ERAS[e].name+'</div><div class="tree">';
        for(const T of Object.values(TECH).filter(T=>T.era===e)){const who=live.filter(t=>t.knows&&t.knows[T.id]),f=History.firsts[T.id];
          h+='<div class="tn'+(who.length?' on':'')+'"><b>'+T.name+'</b>'+(T.needs.length?'<span> after '+T.needs.map(k=>TECH[k].name.toLowerCase()).join(', ')+'</span>':'')+'<div>'+T.desc+'</div>'+
            '<div class="who">'+(who.length?who.map(t=>'<a data-t="'+t.id+'"><i class="dot" style="background:'+t.color+'"></i>'+t.name+'</a>').join(' '):f?'known once, by the '+f.tribe+' (now gone)':'nobody yet')+'</div></div>'}
        h+='</div>'}
      B.innerHTML=h}
    else if(this.tab==='realms')B.innerHTML=head+this.realms(live);
    else if(this.tab==='faith')B.innerHTML=head+this.faiths(live);
    else if(this.tab==='lang')B.innerHTML=head+this.langs(live);
    else if(this.tab==='divine'){B.innerHTML=head+this.divine();B.querySelectorAll('[data-dc]').forEach(b=>b.onclick=()=>{this.dcat=b.dataset.dc;this.render(true)});
      B.querySelectorAll('[data-go]').forEach(l=>l.onclick=()=>{const[x,y]=l.dataset.go.split(',').map(Number);cam.tx=x*W.K;cam.ty=y*W.K;cam.tz=Math.max(cam.tz,26/W.K)})}
    else if(this.tab==='memory'){B.innerHTML=head+this.memory();this.memStrip(B.querySelector('#hms'));B.querySelectorAll('[data-mi]').forEach(b=>b.onclick=()=>{this.mimp=+b.dataset.mi;this.render(true)});B.querySelectorAll('[data-mc]').forEach(b=>b.onclick=()=>{this.mcat=b.dataset.mc;this.render(true)});
      B.querySelectorAll('[data-go]').forEach(l=>l.onclick=()=>{const[x,y]=l.dataset.go.split(',').map(Number);cam.tx=x*W.K;cam.ty=y*W.K})}
    else{B.innerHTML=head+'<div class="life hist">'+(History.log.slice().reverse().slice(0,150).map(e=>'<div class="'+e.kind+'"><span>'+e.when+'</span> '+e.text+'</div>').join('')||'<div>The world is young: nothing has happened yet.</div>')+'</div>'}
    B.querySelectorAll('a[data-t]').forEach(l=>l.onclick=()=>{const t=Folk.tribes.get(+l.dataset.t);if(t){PeopleUI.tribe(t.id);cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K}})},
  /* the religions of the world as a family tree: who founded each, who follows it now (faith.js) */
  /* the realms: governments, rulers, dynasties, vassals (polity.js) */
  realms(live){const T=[...Folk.tribes.values()].filter(t=>t.gov||t.rulers.length);if(!T.length)return'<div class="sub">No peoples yet.</div>';
    const wars=typeof War!=='undefined'?War.list.slice(-12).reverse().map(w=>{const a=Folk.tribes.get(w.a),b=Folk.tribes.get(w.b);return'<div class="sub">'+(w.over?'':'<b>now</b> ')+'year '+Folk.year(w.since)+': '+(a?'the '+a.name:'a lost people')+' against '+(b?'the '+b.name:'a lost people')+' – '+WAR_GOALS[w.goal].name+', '+w.battles+' battles, '+(w.dead.a+w.dead.b)+' dead'+(w.over?' – '+(w.result==='won'?'the attackers won':w.result==='lost'?'the defenders held':'peace from weariness'):'')+'</div>'}).join(''):'';
    const pl=typeof Plague!=='undefined'?Plague.list.slice(-8).reverse().map(o=>'<div class="dim">'+o.name.replace(/^the /,'The ')+(o.over?'':' (raging)')+': '+o.total+' fell ill in '+o.tribes.length+' village'+(o.tribes.length>1?'s':'')+', '+o.deaths+' died</div>').join(''):'';
    return(wars?'<div class="hrow"><b>Wars</b>'+wars+'</div>':'')+(pl?'<div class="hrow"><b>Plagues</b>'+pl+'</div>':'')+T.sort((a,b)=>(b.era||1)-(a.era||1)||b.members.size-a.members.size).map(t=>{const D=typeof Polity!=='undefined'?Polity.describe(t):{gov:'Band',ruler:'',laws:[],vassals:[]},H=t.dynasties||[];
      return'<div class="hrow"><b style="color:'+t.color+'">'+t.name+'</b> <span>'+D.gov+' &middot; '+D.ruler+(D.overlord?' &middot; vassals of the '+D.overlord.name:'')+(D.vassals.length?' &middot; lords of '+D.vassals.map(v=>'the '+v.name).join(', '):'')+'</span>'+
        (H.length?'<div class="sub">'+H.map(h=>h.name+' (year '+Folk.year(h.since)+(h.to?' to '+Folk.year(h.to):', ruling')+')').join(' &rarr; ')+'</div>':'')+
        (D.laws.length?'<div class="sub">Laws: '+D.laws.map(l=>l.name).join(', ')+'</div>':'')+'<div class="sub">Rulers: '+t.rulers.slice(-6).map(r=>(r.title||'chief')+' '+r.name+(r.epithet?' '+r.epithet:'')+(r.how&&r.how!=='came of age'?' <i>('+r.how+')</i>':'')).join(', ')+'</div>'+(t.allies&&Object.keys(t.allies).length?'<div class="sub">Allies: '+Object.keys(t.allies).map(id=>Folk.tribes.get(+id)).filter(Boolean).map(o=>'the '+o.name).join(', ')+'</div>':'')+'</div>'}).join('')},
  faiths(live){const R=[...Faith.R.values()];if(!R.length)return'<div class="dim">No people worships a god yet. Beliefs grow from what a tribe lives through: storms, hunts, deaths, the burning mountain...</div>'+
      (live.length?'<div class="sec">Spirits they sense</div><div class="life">'+live.map(t=>{const F=t.faith;return'<div><a data-t="'+t.id+'"><i class="dot" style="background:'+t.color+'"></i>'+t.name+'</a>: '+(F&&F.spirits.length?F.spirits.map(k=>DOM_LABEL[k]).join(', '):'nothing yet')+'</div>'}).join('')+'</div>':'');
    const kids=p=>R.filter(r=>r.parent===p),row=(r,d)=>{const f=live.filter(t=>t.faith&&t.faith.rid===r.id),n=f.reduce((a,t)=>a+t.members.size,0);
      return'<div class="fr" style="margin-left:'+d*16+'px">'+Faith.svg(r.sym,r.col,16)+' <b>'+r.name+'</b> <span>'+r.meaning+', founded by the '+r.tribe+', '+r.when.toLowerCase()+(r.org?' &middot; organised'+(r.book?', holy book: the '+r.book:''):'')+(r.tenets&&r.tenets.length?'<br>teaches: '+r.tenets.map(id=>TENETS[id].name.toLowerCase()).join('; '):'')+'</span><div class="who">'+(f.length?f.map(t=>'<a data-t="'+t.id+'"><i class="dot" style="background:'+t.color+'"></i>'+t.name+'</a>').join(' ')+' &middot; '+n+' faithful':'no one follows it any more')+'</div></div>'+kids(r.id).map(k=>row(k,d+1)).join('')};
    const G=Settle.list.filter(b=>b.wonder),gl=G.length?'<div class="sec">Great holy places</div><div class="life">'+G.map(b=>{const t=Folk.tribes.get(b.tribe);return'<div><b>'+SHELTER[b.kind].name+'</b>'+(b.god?' of '+b.god:'')+', '+(t?'<a data-t="'+t.id+'">the '+t.name+'</a>':'its people are gone')+': '+(b.done?'finished in year '+Folk.year(b.finished):'being built, '+Math.round(b.prog*100)+'%')+'</div>'}).join('')+'</div>':'';
    return gl+'<div class="ftree">'+R.filter(r=>!r.parent||!Faith.R.has(r.parent)).map(r=>row(r,0)).join('')+'</div>'},
  /* the languages as families: mother tongues and their daughters, with a few words side by side */
  langs(live){const all=[...live,...(Folk.graveyard||[])];if(!all.length)return'<div class="dim">No language is spoken yet.</div>';
    const L=new Map();for(const t of all){const l=t.lang;if(!L.has(l.name))L.set(l.name,{l,t:[],alive:0});const e=L.get(l.name);e.t.push(t);if(!t.gone)e.alive++}
    const fam=new Map();for(const e of L.values()){const f=e.l.family||e.l.name;if(!fam.has(f))fam.set(f,[]);fam.get(f).push(e)}
    const W0=['water','fire','sun','mother','god','death'];let h='';
    for(const[f,es]of fam){const byP=p=>es.filter(e=>(e.l.parent||null)===p),root=es.filter(e=>!e.l.parent||!es.some(x=>x.l.name===e.l.parent));
      h+='<div class="sec">The '+f+' family <span>('+es.length+' language'+(es.length>1?'s':'')+')</span></div><table class="lt"><tr><th></th>'+W0.map(w=>'<th>'+w+'</th>').join('')+'</tr>';
      const row=(e,d)=>'<tr'+(e.alive?'':' class="gone"')+'><td style="padding-left:'+(d*12+2)+'px">'+(d?'&#8627; ':'')+'<b>'+e.l.name+'</b> <span>'+e.t.filter(t=>!t.gone).map(t=>'<a data-t="'+t.id+'">'+t.name+'</a>').join(', ')+(e.alive?'':'(no longer spoken)')+(e.l.changes&&e.l.changes.length?'<br>'+e.l.changes.slice(-3).join(', '):'')+'</span></td>'+W0.map(w=>'<td>'+(e.l.lex[w]||'')+'</td>').join('')+'</tr>'+byP(e.l.name).map(k=>row(k,d+1)).join('');
      h+=root.map(e=>row(e,0)).join('')+'</table>'}
    return h},
  /* ---------- The god's deeds (Phase 4.8): every intervention, how each people took it, and what came of it ---------- */
  dcat:'all',
  divine(){if(typeof Divine==='undefined')return'';const cats=[['all','All']].concat(DIVINE_CATS.map(c=>[c.id,c.name]));
    const seen=new Set(),L=[];for(const R of Divine.log){seen.add(R.id);L.push({R,at:R.start,cat:(DIVINE_POWERS[R.power]||{}).cat})}
    if(typeof WorldMemory!=='undefined')for(const m of WorldMemory.list)if(m.src==='divine'&&!seen.has(m.ref))L.push({m,at:m.at,cat:(DIVINE_POWERS[m.type]||{}).cat});   /* older deeds, kept only in the memory */
    const all=L.length,F=L.filter(x=>this.dcat==='all'||x.cat===this.dcat).sort((a,b)=>b.at-a.at);
    /* the sums: what the god has done to the world */
    let k=0,h=0,born=0,ru=0;for(const x of L){const D=(x.R||x.m).dmg||{};k+=(D.killed||0)+(D.starved||0);h+=(D.healed||0)+(D.cured||0)+(D.spared||0);born+=(D.born||0);ru+=(D.ruined||0)}
    const T=[...Folk.tribes.values()].filter(t=>t.members.size&&t.percept&&t.percept.label!=='unknown');
    let out='<div class="row htabs">'+cats.map(([c,n])=>'<button class="chip'+(this.dcat===c?' on':'')+'" data-dc="'+c+'">'+(c==='all'?'':divIcon('cat_'+c,c))+n+'</button>').join('')+'</div>';
    out+='<div class="dim">'+all+' intervention'+(all===1?'':'s')+' remembered · '+k+' died of them · '+h+' healed, cured or saved'+(born?' · '+born+' born of a blessing':'')+(ru?' · '+ru+' buildings ruined':'')+'</div>';
    if(T.length)out+='<div class="dvseen">'+T.map(t=>'<span>the '+t.name+': <b style="color:'+PERCEPTS[t.percept.label].col+'">'+PERCEPTS[t.percept.label].name+'</b></span>').join(' · ')+'</div>';
    if(!F.length)return out+'<div class="dim">'+(all?'Nothing of this kind yet.':'The god has not acted yet. Every intervention is written here: what it did, how each people took it, and what came of it.')+'</div>';
    out+='<div class="mem">';let yr=null;
    for(const x of F.slice(0,150)){const R=x.R,m=x.m||(typeof WorldMemory!=='undefined'?WorldMemory.byRef('divine',R.id):null),d=DIVINE_POWERS[R?R.power:m.type]||{},y=R?Folk.year(R.start):m.year;
      if(y!==yr){yr=y;out+='<div class="sec">Year '+y+'</div>'}
      const name=R?R.name:m.name,X=R?R.x:m.x,Y=R?R.y:m.y,where=typeof WorldEvents!=='undefined'&&X!=null?WorldEvents.place(X,Y):'';
      const lines=R?[...R.immediate.map(l=>l.text)].slice(0,2):m.immediate.slice(0,2);
      const reacts=R?Object.values(R.civs).filter(c=>c.reading&&c.reading.text).map(c=>c.reading.text):[];
      const later=m?m.long.map(l=>l.text+' <span>('+l.when+')</span>'):[];
      out+='<div class="mrec dvrec">'+'<div>'+divIcon(d.id||'',d.cat)+' <b>'+name+'</b>'+(R&&!R.done?' <span class="dim">(going on)</span>':'')+(m?' <span class="stars">'+'&#9733;'.repeat(m.importance)+'<i>'+'&#9733;'.repeat(5-m.importance)+'</i></span>':'')+'</div>'+
        '<div class="sub">'+(R?R.year:m.when)+(where?' &middot; <a data-go="'+X+','+Y+'">'+where+'</a>':'')+(R?' &middot; intensity '+R.intensity:'')+'</div>'+
        (lines.length?'<div>'+lines.join(' ')+'</div>':'')+
        (reacts.length?'<div class="lt2 rx">'+reacts.slice(0,4).map(t=>'<div>'+t+'</div>').join('')+'</div>':'')+
        (later.length?'<div class="lt2">'+later.map(t=>'<div>&rarr; '+t+'</div>').join('')+'</div>':'')+'</div>'}
    return out+'</div>'},
  /* ---------- World memory (Phase 4.7): the lasting record, with what each event led to ---------- */
  mimp:2,mcat:'all',
  memCats(){return{all:'All',divine:'The god',natural:'Natural',biological:'Life & sickness',civil:'Peoples',religious:'Faith',discovery:'Discovery',cosmic:'Sky'}},
  memCol(m){return m.cat==='divine'?(m.divine&&m.divine.harm?'#e08a6a':'#f0d27a'):(WE_CATS[m.cat]||{}).col||'#ccc'},
  memRows(){const M=typeof WorldMemory!=='undefined'?WorldMemory.list:[];return M.filter(m=>m.importance>=this.mimp&&(this.mcat==='all'||m.cat===this.mcat))},
  memory(){if(typeof WorldMemory==='undefined')return'';const L=this.memRows(),C=this.memCats();
    let h='<div class="row htabs">'+[[1,'Everything'],[2,'Notable'],[3,'Important'],[4,'Great']].map(([k,n])=>'<button class="chip'+(this.mimp===k?' on':'')+'" data-mi="'+k+'">'+n+'</button>').join('')+'</div>'+
      '<div class="row htabs">'+Object.entries(C).map(([k,n])=>'<button class="chip'+(this.mcat===k?' on':'')+'" data-mc="'+k+'">'+n+'</button>').join('')+'</div><canvas id="hms"></canvas>';
    if(!L.length)return h+'<div class="dim">'+(WorldMemory.list.length?'Nothing of this kind is remembered yet.':'Nothing the world remembers has happened yet. Great events, and every deed of the god that did something, are written here when they are over.')+'</div>';
    let yr=null;h+='<div class="mem">';
    for(const m of L.slice().reverse().slice(0,160)){if(m.year!==yr){yr=m.year;h+='<div class="sec">Year '+yr+'</div>'}
      const st='&#9733;'.repeat(m.importance)+'<i>'+'&#9733;'.repeat(5-m.importance)+'</i>';
      h+='<div class="mrec" id="mrec'+m.id+'"><div><i class="dot" style="background:'+this.memCol(m)+'"></i><b>'+m.name+'</b> <span class="stars" title="'+WorldMemory.impName(m.importance)+'">'+st+'</span></div>'+
        '<div class="sub">'+m.when+(m.where?' &middot; <a data-go="'+m.x+','+m.y+'">'+m.where+'</a>':'')+(m.names.length?' &middot; '+m.names.map(n=>'the '+n).join(', '):'')+'</div>'+
        (m.cause?'<div class="dim">'+m.cause+'</div>':'')+(m.immediate.length?'<div>'+m.immediate.slice(0,2).join(' ')+'</div>':'')+
        (m.long.length?'<div class="lt2">'+m.long.map(x=>'<div>&rarr; '+x.text+' <span>('+x.when+')</span></div>').join('')+'</div>':'')+'</div>'}
    return h+'</div>'},
  /* the strip: every remembered event as a dot on the years, by kind; larger for what mattered more */
  memStrip(c){if(!c)return;const L=this.memRows();const W0=c.parentNode.clientWidth||320,H=64,dp=window.devicePixelRatio||1;c.style.width=W0+'px';c.style.height=H+'px';c.width=W0*dp;c.height=H*dp;
    const g=c.getContext('2d');g.scale(dp,dp);g.clearRect(0,0,W0,H);if(!L.length)return;const t0=Math.min(...L.map(m=>m.at)),t1=Math.max(W.time,t0+YEAR),X=v=>8+(v-t0)/(t1-t0)*(W0-16);
    const cats=Object.keys(this.memCats()).slice(1),lane=k=>8+Math.max(0,cats.indexOf(k))*(H-26)/(cats.length-1);
    g.strokeStyle='rgba(90,55,25,.18)';g.fillStyle='#775834';g.font='700 10.5px DivText,system-ui,sans-serif';const yrs=(t1-t0)/YEAR,step=yrs>40?10:yrs>16?5:yrs>6?2:1;
    for(let y=Math.ceil(Folk.year(t0)/step)*step;y<=Folk.year(t1);y+=step){const x=X((y-1)*YEAR);if(x<4)continue;g.beginPath();g.moveTo(x,0);g.lineTo(x,H-12);g.stroke();g.fillText('y'+y,x-6,H-2)}
    for(const m of L){g.fillStyle=this.memCol(m);g.globalAlpha=.85;g.beginPath();g.arc(X(m.at),lane(m.cat),1.5+m.importance*.9,0,7);g.fill()}g.globalAlpha=1;
    c.onclick=e=>{const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let best=null,bd=12;for(const m of L){const d=Math.hypot(X(m.at)-x,lane(m.cat)-y);if(d<bd){bd=d;best=m}}if(best){const el2=document.getElementById('mrec'+best.id);if(el2){el2.scrollIntoView({block:'center'});el2.classList.add('hl');setTimeout(()=>el2.classList.remove('hl'),1500)}}}},
  /* one bar per tribe, coloured by its ages; splits drawn as a line from the parent */
  timeline(c){const L=History.lines();const rows=Math.max(1,L.length),rh=22,lw=Math.min(120,c.parentNode.clientWidth*.34||110);
    const W0=c.parentNode.clientWidth||320,H=rows*rh+26,dp=window.devicePixelRatio||1;c.style.width=W0+'px';c.style.height=H+'px';c.width=W0*dp;c.height=H*dp;
    const g=c.getContext('2d');g.scale(dp,dp);g.clearRect(0,0,W0,H);if(!L.length)return;
    const t0=Math.min(...L.map(l=>l.from)),t1=Math.max(W.time,t0+YEAR),X=v=>lw+(v-t0)/(t1-t0)*(W0-lw-6);
    g.font='700 11.5px DivText,system-ui,sans-serif';g.textBaseline='middle';
    /* year ticks */
    const yrs=(t1-t0)/YEAR,step=yrs>80?20:yrs>40?10:yrs>16?5:yrs>6?2:1;g.fillStyle='#775834';g.strokeStyle='rgba(90,55,25,.18)';
    for(let y=Math.ceil(Folk.year(t0)/step)*step;y<=Folk.year(t1);y+=step){const x=X((y-1)*YEAR);if(x<lw)continue;g.beginPath();g.moveTo(x,0);g.lineTo(x,H-16);g.stroke();g.fillText('y'+y,x-8,H-7)}
    const rowOf=new Map();L.forEach((l,k)=>rowOf.set(l.t.id,k));
    L.forEach((l,k)=>{const y=k*rh+rh/2,t=l.t;
      g.fillStyle=t.gone?'#9a8258':'#3b2614';const nm=t.name.length>15?t.name.slice(0,14)+'…':t.name;g.fillText(nm,14,y);g.fillStyle=t.color;g.beginPath();g.arc(6,y,3.5,0,7);g.fill();
      const E=l.eras.slice().sort((a,b)=>a.at-b.at);for(let j=0;j<E.length;j++){const a=Math.max(E[j].at,l.from),b=j+1<E.length?E[j+1].at:l.to;if(b<=a&&j+1<E.length)continue;
        g.fillStyle=ERAS[E[j].era].col;g.globalAlpha=t.gone?.45:1;g.fillRect(X(a),y-6,Math.max(1.5,X(b)-X(a)),12);g.globalAlpha=1}
      if(t.gone){g.fillStyle='#ad3820';g.fillRect(X(l.to)-1,y-8,2,16)}
      if(t.parent&&rowOf.has(t.parent)){const py=rowOf.get(t.parent)*rh+rh/2;g.strokeStyle='rgba(90,55,25,.55)';g.setLineDash([2,2]);g.beginPath();g.moveTo(X(l.from),py);g.lineTo(X(l.from),y);g.stroke();g.setLineDash([])}});
    c.onclick=e=>{const r=c.getBoundingClientRect(),k=Math.floor((e.clientY-r.top)/rh),l=L[k];if(l&&!l.t.gone){PeopleUI.tribe(l.t.id);cam.tx=l.t.camp.x*W.K;cam.ty=l.t.camp.y*W.K}}},
  frame(dt){this.t+=dt;if(this.t>2){this.t=0;const d=$('#hist');if(d&&!d.hidden&&!d.matches(':hover'))this.render()}}
};
DV.on('frame',dt=>HistoryUI.frame(dt));
DV.on('worldBuilt',()=>{const d=$('#hist');if(d)d.hidden=true});

;
