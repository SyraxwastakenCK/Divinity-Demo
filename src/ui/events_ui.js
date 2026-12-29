/* ---- src/ui/events_ui.js ---- */
'use strict';
/* ===== World Events tab (Phase 4.3) =====
   Everything great that is happening and has happened in the world, by itself or by the god's hand: the events that
   are going on now, then the ones that have ended. Filter by category; tap one to read what caused it, how severe it
   was, where, whom it touched and how each people read it, what came of it, and what it led to (or came from);
   "go" flies there. The list is rebuilt only when something in it changes, so it does not flicker or lose a click. */
const evTab={id:'World Events',tools:[],noBrush:1};DV.tabs.splice(Math.max(0,DV.tabs.findIndex(t=>t.id==='World Laws')),0,evTab);
const EventsUI={
  cat:'all',open:null,sig:'',show:40,
  go(E){if(E.x==null){const t=Folk.tribes.get(E.peoples[0]);if(!t)return;cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K}else{cam.tx=E.x*W.K;cam.ty=E.y*W.K}cam.tz=Math.max(cam.tz,(E.r>20?14:26)/W.K)},
  pips(s){return'<span class="evpip">'+'●'.repeat(Math.round(s))+'<i>'+'●'.repeat(5-Math.round(s))+'</i></span>'},
  where(E){if(E.peoples.length===1&&WORLD_EVENTS[E.type]&&WORLD_EVENTS[E.type].cat==='civil'){const t=Folk.tribes.get(E.peoples[0]);if(t)return'the '+t.name+', at '+t.camp.name}if(E.x==null){const t=Folk.tribes.get(E.peoples[0]);return t?'at '+t.camp.name:''}return WorldEvents.place(E.x,E.y)},
  ago(E){const d=(W.time-E.start)/DAY;return E.done?'':d<1?' · '+Math.max(1,Math.round(d*24))+' h':' · '+(Math.round(d*10)/10)+' d'},
  item(E){const C=WE_CATS[E.cat],w=el('div','evrec'+(this.open===E.id?' open':'')+(E.done?'':' live'));
    const head=el('a',null,'<i class="evdot" style="background:'+C.col+'"></i><b>'+E.name+'</b> '+this.pips(E.sev)+' <span class="dim">'+(E.done?E.year:'now'+this.ago(E))+'</span>');head.href='#';
    head.onclick=e=>{e.preventDefault();this.open=this.open===E.id?null:E.id;this.sig='';this.live()};
    const go=el('a','go','go');go.href='#';go.title='Fly there';go.onclick=e=>{e.preventDefault();this.go(E)};const top=el('div','row');top.append(head,go);w.append(top);
    if(this.open!==E.id){w.append(el('div','dim',(E.cause||'').slice(0,140)+((E.cause||'').length>140?'…':'')));return w}
    const K=WORLD_EVENTS[E.type]||{},b=[];
    b.push('<div class="evk">'+C.name+' · '+WorldEvents.sevName(E.sev)+' · '+this.where(E)+(E.r&&E.x!=null?' · reach '+Math.round(E.r)+' cells':'')+' · '+E.year+(E.done&&E.endYear&&E.endYear!==E.year?' to '+E.endYear:'')+'</div>');
    if(E.cause)b.push('<div><b>Cause.</b> '+E.cause+'</div>');
    const lines=[...E.immediate.map(l=>l.text),...E.secondary.map(l=>l.text)].filter((t,i,a)=>a.indexOf(t)===i);if(lines.length)b.push('<div><b>What happened.</b><br>'+lines.map(t=>'· '+t).join('<br>')+'</div>');
    if(!E.done&&!K.obs&&typeof DD!=='undefined'){const s=DD.sum(E);if(s!=='No harm was done.')b.push('<div><b>So far.</b> '+s+'</div>')}
    const P=E.peoples.map(id=>Folk.tribes.get(id)||(Folk.graveyard||[]).find(t=>t.id===id)).filter(Boolean);
    if(P.length){b.push('<div><b>Peoples.</b><br>'+P.map(t=>{const L=E.tribes&&E.tribes[t.id],I=E.interp[t.id];return'<span class="evpeople">the '+t.name+(L&&typeof DD!=='undefined'?' <span class="dim">('+DD.sum({dmg:L}).replace(/\.$/,'')+')</span>':'')+(I?'<br><i>'+I.text+'</i>':'')+'</span>'}).join('<br>')+'</div>')}
    const par=E.parent&&WorldEvents.rec(E.parent),kids=E.children.map(id=>WorldEvents.rec(id)).filter(Boolean);
    const M=typeof WorldMemory!=='undefined'&&WorldMemory.byRef('event',E.id);if(M&&M.long.length)b.push('<div><b>What came of it later.</b><br>'+M.long.map(l=>'&rarr; '+l.text+' <span class="dim">('+l.when+')</span>').join('<br>')+'</div>');   /* Phase 4.7/4.8: historical consequences */
    w.append(el('div','lines',b.join('')));
    if(par||kids.length){const L=el('div','evlinks');if(par){L.append(el('span','dim','Came after: '));L.append(this.link(par))}if(kids.length){L.append(el('span','dim',(par?' · ':'')+'Led to: '));kids.forEach((k,i)=>{if(i)L.append(document.createTextNode(', '));L.append(this.link(k))})}w.append(L)}
    return w},
  link(E){const a=el('a','evl',E.name);a.href='#';a.onclick=e=>{e.preventDefault();this.open=E.id;this.cat='all';this.sig='';panel()};return a},
  shown(){const L=WorldEvents.list.filter(e=>this.cat==='all'||e.cat===this.cat);const live=L.filter(e=>!e.done).sort((a,b)=>b.sev-a.sev||b.start-a.start),past=L.filter(e=>e.done).sort((a,b)=>b.end-a.end).slice(0,this.show);return{live,past}},
  live(){const box=document.getElementById('evList');if(!box)return;const{live,past}=this.shown();
    const sig=this.cat+'|'+this.open+'|'+live.map(e=>e.id+':'+e.sev+':'+e.secondary.length+':'+Math.round((W.time-e.start)/DAY*24)).join(',')+'|'+past.map(e=>e.id).join(',')+'|'+WorldEvents.list.length;if(sig===this.sig)return;this.sig=sig;
    box.innerHTML='';box.append(el('span','lb',live.length?'Going on now ('+live.length+')':'Nothing great is happening now.'));for(const E of live)box.append(this.item(E));
    if(past.length){box.append(el('span','lb','Before'));for(const E of past)box.append(this.item(E))}
    const n=document.getElementById('evCount');if(n)n.textContent=WorldEvents.list.length+' recorded'},
};
evTab.render=pn=>{if(!W||!Folk.tribes){pn.append(el('div','dim','Make a world first.'));return}const U=EventsUI;U.sig='';
  const cats=el('div','seg dvcats wecats');for(const[k,c]of[['all',{name:'All'}],...Object.entries(WE_CATS)]){const n=WorldEvents.list.filter(e=>k==='all'||e.cat===k).length,b=el('button',k===U.cat?'on':'',(c.icon?Art.icon(c.icon)||'<i class="evdot" style="background:'+c.col+'"></i>':Art.icon('World Events'))+c.name+(n?' <span class="dim">'+n+'</span>':''));b.onclick=()=>{U.cat=k;U.open=null;panel()};cats.append(b)}pn.append(cats);
  const st=el('div','dim',(WorldEvents.on()?'The world makes its own events: droughts and floods from its rains, earthquakes and eruptions from its ground, sickness and booms among its animals, famines, risings and discoveries among its peoples, eclipses and comets in its sky.':'World events are switched off (World Laws): the world makes none of its own; the god\'s interventions and the peoples\' own doings are still recorded.')+' <span id="evCount"></span>');pn.append(st);
  const box=el('div','divlog evlog');box.id='evList';pn.append(box);setTimeout(()=>U.live(),0)};
setInterval(()=>{if(tab==='World Events'&&W)EventsUI.live()},700);

;
