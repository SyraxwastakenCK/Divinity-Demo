/* ---- src/ui/hud_now.js ---- */
'use strict';
/* ===== What goes on now, what was told, and a lighter hand on a phone =====
     Now     round seals under the clock: every great thing that is going on (events of the world, sieges, raids of pirates, a dragon
             on the wing), one seal for each kind with its number. A seal opens a card: what it is, for how long, and the way there.
             Nothing is invented for it: it reads WorldEvents, Siege, Pirates and Titans, and a seal goes when the thing is over.
     bell    the last notices, also those that had no room on the screen or went by unseen; tap one to go there.
     phone   the speeds fold into one button beside the clock; a window has a handle and is pushed down with the finger, a notice
             is pushed away; the tools step back while the views are open and the phone lies on its side.
     play    goes on with the speed there was before the pause. */
const Now={
  d:null,c:null,open:'',sig:'',log:[],un:0,last:1,MAX:5,
  ICON:{drought:'drought',flood:'flood',fire:'flame',storm:'storm',winter:'winter',epidemic:'plague',famine:'famine',war:'swords',civil_war:'swords',rebellion:'swords',siege:'castle',raid:'pirate',dragon:'dragon',quake:'quake',migration:'people',epizootic:'plague'},
  WORD:{famine:'Famines',war:'Wars',epidemic:'Sicknesses',fire:'Fires',storm:'Storms',siege:'Sieges',raid:'Raids of pirates',dragon:'Dragons on the wing',drought:'Droughts',flood:'Floods'},
  init(){const d=this.d=el('div');d.id='now';d.setAttribute('role','toolbar');d.setAttribute('aria-label','What is going on now');const c=this.c=el('div','g');c.id='nowc';c.hidden=true;document.body.append(d,c);
    document.addEventListener('pointerdown',e=>{if(this.open&&!e.target.closest('#nowc,#now'))this.shut()},true)},
  ago(at){const d=Math.max(0,(W.time-at)/DAY);return d<1?Math.max(1,Math.round(d*24))+' h':d<16?Math.round(d)+(Math.round(d)===1?' day':' days'):Math.round(d/8*10)/10+' years'},
  /* everything great that is going on, the gravest first: {k kind, n name, x, y, s how grave, at since when, t a line about it, E the event} */
  all(){const L=[],put=(k,n,x,y,s,at,t,o)=>L.push({k,n,x,y,s,at,t,...o});if(!W||!Folk.tribes)return L;
    for(const E of WorldEvents.list){if(E.done||E.sev<2&&E.type!=='epidemic')continue;const K=WORLD_EVENTS[E.type]||{};if(K.obs&&E.sev<3||E.cat==='discovery')continue;let x=E.x,y=E.y;if(x==null){const t=Folk.tribes.get(E.peoples[0]);if(t){x=t.camp.x;y=t.camp.y}}put(E.type,E.name,x,y,E.sev,E.start,E.cause||'',{E})}
    if(typeof Siege!=='undefined')for(const S of Siege.list)put('siege','The siege of '+S.town,S.x,S.y,4,S.at,'The '+S.an+' lie before the walls of the '+S.dn+'.');
    if(typeof Pirates!=='undefined')for(const P of Pirates.list){const G=P.go;if(!G||G.k!=='raid'||G.st!=='ashore')continue;const t=Folk.tribes.get(G.t);if(t)put('raid','Pirates at '+t.camp.name,t.camp.x,t.camp.y,4,G.at,P.name+' has come ashore to plunder the '+t.name+'.')}
    if(typeof Titans!=='undefined'&&typeof Wyrm!=='undefined')for(const T of Titans.live('dragon'))if(Wyrm.raging(T))put('dragon',T.name,T.x,T.y,5,null,'It circles over the land, or fights upon it.');
    return L.sort((a,b)=>b.s-a.s||(b.at||0)-(a.at||0))},
  groups(){const G=new Map();for(const e of this.all()){if(!G.has(e.k))G.set(e.k,[]);G.get(e.k).push(e)}return[...G]},
  icon(k,L){const i=this.ICON[k];return i&&Art.has(i)?i:Art.has(k)?k:Look.word(L&&L[0].n||k,'World Events')},
  title(k,L){return L.length>1?this.WORD[k]||(WORLD_EVENTS[k]&&WORLD_EVENTS[k].name)||L[0].n:L[0].n},
  tick(){if(!this.d||!W)return;const G=this.groups(),show=G.slice(0,this.MAX),rest=G.slice(this.MAX).reduce((a,g)=>a+g[1].length,0),n=this.un;
    const sig=show.map(([k,L])=>k+L.length+(L[0].s>3?'!':'')).join()+'|'+rest+'|'+n+'|'+this.open+'|'+(this.log.length>0);document.body.classList.toggle('hasnow',show.length>0||this.log.length>0);
    if(sig!==this.sig){this.sig=sig;const d=this.d,old=new Set([...d.children].map(b=>b.dataset.n));d.innerHTML='';
      const mk=(k,ic,num,tt,cls)=>{const b=el('button',(cls||'')+(this.open===k?' on':'')+(old.has(k)?'':' new'),svg(ic)+(num>1||k==='bell'&&num?'<i>'+(num>99?'99':num)+'</i>':''));b.dataset.n=k;b.title=tt;b.setAttribute('aria-label',tt);b.onclick=()=>this.show(k);d.append(b)};
      for(const[k,L]of show)mk(k,this.icon(k,L),L.length,this.title(k,L)+(L.length>1?': '+L.length+' going on':''),L[0].s>3?'grave':'');
      if(rest)mk('more','World Events',rest,'More that is going on');if(this.log.length)mk('bell','bell',n,'What was told: the last notices','bell')}
    if(this.open&&this.open!=='bell'&&(this.ct=(this.ct||0)+1)%8===0)this.card()},
  show(k){if(k==='more'){this.shut();HUD.goTab('World Events');return}if(this.open===k){this.shut();return}this.open=k;if(k==='bell')this.un=0;this.sig='';this.csig='';this.card();this.tick()},
  shut(){this.open='';this.c.hidden=true;this.sig='';this.csig='';this.tick()},
  fly(x,y){if(x==null)return;if(Eco.follow)LifeUI.stopFollow();if(Folk.follow)PeopleUI.stopFollow();cam.tx=x*W.K;cam.ty=y*W.K;cam.tz=Math.max(cam.tz,24/W.K)},
  card(){const c=this.c,k=this.open,E=Charts.esc;let L=null;if(k!=='bell'){L=(this.groups().find(g=>g[0]===k)||[])[1];if(!L){this.shut();return}}
    const sig=k+(L?L.map(e=>e.n+(e.at==null?'':this.ago(e.at))).join():this.log.length);if(sig===this.csig)return;this.csig=sig;c.hidden=false;c.innerHTML='';
    const h=el('div','nh',svg(L?this.icon(k,L):'bell')+'<b>'+E(L?this.title(k,L):'What was told')+'</b>'),x=el('button','chip','Close');x.onclick=()=>this.shut();h.append(x);c.append(h);const w=el('div','nl');c.append(w);
    if(L)for(const e of L.slice(0,12)){const r=el('div','ni',(L.length>1?'<b>'+E(e.n)+'</b>':'')+(e.t?'<span>'+(e.t.length>150?E(e.t.slice(0,148))+'…':E(e.t))+'</span>':'')+(e.at!=null?'<small>for '+this.ago(e.at)+'</small>':'')),q=el('div','nb');
        if(e.x!=null){const b=el('button','chip',svg('eye')+'Go there');b.onclick=()=>{this.fly(e.x,e.y);this.shut()};q.append(b)}if(e.E){const b=el('button','chip',svg('book')+'Read');b.onclick=()=>{this.shut();EventsUI.cat='all';EventsUI.open=e.E.id;HUD.goTab('World Events');setTimeout(()=>{const o=document.querySelector('.evrec.open');if(o)o.scrollIntoView({block:'nearest'})},60)};q.append(b)}r.append(q);w.append(r)}
    else for(const q of this.log.slice().reverse()){const r=el(q.go?'button':'div','ni nn '+(q.cls||''),'<i class="ns">'+svg(q.ic)+'</i><span><b>'+q.title+'</b>'+q.text+'<small>'+E(q.when)+'</small></span>');if(q.go)r.onclick=()=>{try{q.go()}catch(e){}this.shut()};w.append(r)}},
  told(title,text,o){if(Menu.on||!W||typeof text!=='string')return;const l=this.log[this.log.length-1];if(l&&l.title===title&&l.text===text)return;this.log.push({title,text,cls:o.cls||'',go:o.go||null,ic:o.art&&Art.has(o.art)?o.art:Look.word(title,Art.has(o.icon)?o.icon:'star'),when:Folk.when?String(Folk.when()):''});if(this.log.length>40)this.log.shift();if(this.open!=='bell')this.un++},
};
{const I=HUD.init;HUD.init=function(){const r=I.apply(this,arguments);Now.init();Swipe.init();return r}}
{const T=HUD.toast;HUD.toast=function(a,b,o={}){Now.told(a,b,o);return T.apply(this,arguments)}}
{const K=HUD.tick;HUD.tick=function(){const r=K.apply(this,arguments);if((this.nt=(this.nt||0)+1)%3===0)Now.tick();return r}}
DV.on('worldBuilt',()=>{Now.log=[];Now.un=0;Now.open='';Now.sig='';if(Now.c)Now.c.hidden=true});

/* ---- the speeds: one button beside the clock on a phone; play goes on as fast as before ---- */
{const S=spd;spd=function(){if(speed>0)Now.last=speed;const r=S.apply(this,arguments),s=$('#sp'),B=[...s.children],V=[0,1,2,5,10,20,50];if(!B.length)return r;s.classList.toggle('still',!speed);
    B[0].onclick=()=>{speed=speed?0:Now.last||1;spd()};
    B.forEach((b,i)=>{if(!i)return;b.classList.toggle('cur',V[i]===Now.last);const f=b.onclick;b.onclick=()=>{const one=innerWidth<=760;if(one&&!s.classList.contains('open')){s.classList.add('open');clearTimeout(Now.st);Now.st=setTimeout(()=>{s.classList.remove('open');HUD.layout()},6000);HUD.layout();return}s.classList.remove('open');f();if(one)HUD.layout()}});return r}}
addEventListener('keydown',e=>{if(e.key!==' '||speed||!W||Menu.on||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;const l=Now.last;if(l>1)setTimeout(()=>{if(speed===1){speed=l;spd()}},0)},true);

/* ---- pushed away with the finger ---- */
const Swipe={
  close(e){if(e.id==='hum')PeopleUI.close();else if(e.id==='ani')LifeUI.close();else if(e.id==='pn'){$('#dock').classList.add('min');tabs()}else e.hidden=true;HUD.layout()},
  init(){let s=null;const small=()=>innerWidth<=760;
    const T=e=>e.target.closest&&(e.target.closest('.toast')||small()&&e.target.closest('#ani,#hum,#trb,#hist,#eco,#pn'));
    document.addEventListener('touchstart',e=>{s=null;if(e.touches.length>1)return;const d=T(e);if(!d||e.target.closest('input,canvas,select,textarea,.seg,.dvcats'))return;const t=e.touches[0],toast=d.classList.contains('toast');if(!toast&&d.scrollTop>1)return;s={d,toast,x:t.clientX,y:t.clientY,on:0,v:0};
      /* the window writes itself anew while it is touched: what was under the finger may be gone, but it still hears the finger */
      const q=e.target,off=()=>{q.removeEventListener('touchmove',move);q.removeEventListener('touchend',done);q.removeEventListener('touchcancel',done)},done=()=>{off();end()};q.addEventListener('touchmove',move,{passive:false});q.addEventListener('touchend',done);q.addEventListener('touchcancel',done)},{passive:true});
    const move=e=>{if(!s)return;const t=e.touches[0],dx=t.clientX-s.x,dy=t.clientY-s.y;
      if(!s.on){if(s.toast?Math.hypot(dx,dy)<9:Math.abs(dy)<9&&Math.abs(dx)<9)return;if(!s.toast&&(dy<=0||Math.abs(dx)>dy||s.d.scrollTop>1)){s=null;return}s.on=1;s.d.style.transition='none';s.d.style.animation='none'}
      if(e.cancelable)e.preventDefault();s.v=s.toast?(Math.abs(dx)>Math.abs(dy)?dx:Math.min(0,dy)):Math.max(0,dy);s.ax=s.toast&&Math.abs(dx)>Math.abs(dy);s.d.style.transform=s.ax?'translateX('+s.v+'px)':'translateY('+s.v+'px)';s.d.style.opacity=Math.max(.25,1-Math.abs(s.v)/(s.toast?180:420))};
    const end=()=>{const q=s;s=null;if(!q||!q.on)return;const st=q.d.style,far=Math.abs(q.v)>(q.toast?46:Math.min(110,q.d.offsetHeight*.3));st.transition='transform .2s ease-out,opacity .2s';
      if(q.toast){if(far){st.transform=(q.ax?'translateX(':'translateY(')+Math.sign(q.v)*400+'px)';st.opacity=0;const t=HUD.toasts.find(t=>t.el===q.d);if(t)t.out=1;q.d.onclick=null;setTimeout(()=>q.d.remove(),210)}else{st.transform='';st.opacity=''}return}
      const back=()=>{st.transition='';st.transform='';st.opacity=''};if(far){st.transform='translateY(110%)';setTimeout(()=>{this.close(q.d);back()},190)}else{st.transform='';st.opacity='';setTimeout(back,210)}};}};

/* ---- where things stand ---- */
{const L=HUD.layout;HUD.layout=function(){const r=L.apply(this,arguments),B=document.body,ln=$('#lens'),st=$('#stats'),S=document.documentElement.style,low=B.classList.contains('low');B.classList.toggle('lensed',!!ln&&!ln.hidden);
    if(st){const b=st.getBoundingClientRect();S.setProperty('--st-b',Math.round(b.bottom)+'px');
      /* on its side: a notice beside an open window stands under the counts, not on them */
      if(low&&B.classList.contains('pan')&&b.width){const p=[...document.querySelectorAll('.panel')].find(e=>!e.hidden),q=p&&p.getBoundingClientRect();if(q&&q.left<innerWidth/2)S.setProperty('--hud-b',Math.round(b.bottom)+'px')}}
    /* on a wide screen the tools move aside for the views where they would lie on them */
    if(innerWidth>760&&!low&&ln&&!ln.hidden&&!$('#pn').hidden&&!$('#dock').classList.contains('min')){const a=ln.getBoundingClientRect(),b=$('#pn').getBoundingClientRect(),x=Math.round(a.right+8);if(b.height&&a.bottom>b.top&&a.right>b.left&&parseFloat(S.getPropertyValue('--dl')||0)<x){const m=$('#mm'),y=m&&!m.hidden?Math.round(innerWidth-m.getBoundingClientRect().left+8):0,dw=innerWidth-x-y-16;if(dw>=440){S.setProperty('--dl',x+'px');S.setProperty('--dr',y+'px');B.classList.toggle('tight',dw<790);B.classList.toggle('tight2',dw<690)}}}
    return r}}
/* on its side a phone has room for the views or for the tools: opening the tools puts the choice of views away, the view itself stays */
{const G=HUD.goTab;HUD.goTab=function(){if(document.body.classList.contains('low')&&Lens.open){Lens.open=false;Lens.render()}return G.apply(this,arguments)}}
{const T=tabs;tabs=function(){const r=T.apply(this,arguments);for(const b of $('#tabs').children){const f=b.onclick;b.onclick=function(){if(document.body.classList.contains('low')&&Lens.open){Lens.open=false;Lens.render();HUD.layout()}return f.apply(this,arguments)}}return r}}
/* what the age is called, for the phone where the clock card has no room for it: in the choice that opens from the card */
{const C=HUD.choose;HUD.choose=function(){const r=C.apply(this,arguments),d=$('#hudc');if(d)d.prepend(el('div','cage',Charts.esc($('#ti .age').textContent)+'<br><span class="dim">Day '+(Math.floor(W.time/DAY)+1)+' of the world</span>'));return r}}
/* how to move about is told in the first hours of play and in Help, not for ever */
{let n=0;try{n=+localStorage.getItem('divinity.hint')||0}catch(e){}const P=panel;panel=function(){const r=P.apply(this,arguments),D=[...pn.children].filter(e=>e.textContent===DV.INSPECT_HINT);if(n>30)for(const e of D)e.remove();else if(D.length){n++;try{localStorage.setItem('divinity.hint',n)}catch(e){}}document.body.classList.toggle('knows',n>30);return r}}

/* ---- finding a page of the almanac, a people, a person or a town: seventy-five pages are too many for one row ----
   Pages (or /) opens the list: the pages by their groups, and a field that finds pages, peoples (also those that are gone), people and towns by name. */
const Finder={
  init(){const A=Almanac.d,h=A.querySelector('.alh'),b=this.b=el('button','chip alpg',Art.icon('lens')+'<span>Pages</span>');b.title='All pages, and find by name (/)';b.onclick=()=>this.toggle();h.insertBefore(b,h.querySelector('[data-x]'));
    const d=this.d=el('div','');d.id='almf';d.hidden=true;d.innerHTML='<div class="fq"><input type="search" placeholder="Find a page, a people, a person, a town" aria-label="Find a page, a people, a person or a town" autocomplete="off" spellcheck="false"></div><div class="fl"></div>';A.append(d);this.q=d.querySelector('input');this.q.oninput=()=>this.list();
    this.q.onkeydown=e=>{if(e.key==='Enter'){const f=d.querySelector('.fl button');if(f)f.click()}else if(e.key==='Escape'){e.stopPropagation();this.shut()}};
    addEventListener('keydown',e=>{if(e.key!=='/'||!W||Menu.on||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey)return;e.preventDefault();if(A.hidden)Almanac.open();if(this.d.hidden)this.toggle();this.q.focus()})},
  shut(){this.d.hidden=true;this.b.classList.remove('on')},
  toggle(){if(!this.d.hidden){this.shut();return}this.d.hidden=false;this.d.style.setProperty('--alh',Almanac.d.querySelector('.alh').offsetHeight+'px');this.b.classList.add('on');this.q.value='';this.list();this.d.querySelector('.fl').scrollTop=0;if(matchMedia('(pointer:fine)').matches)this.q.focus()},
  norm:s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),
  list(){const w=this.d.querySelector('.fl'),q=this.norm(this.q.value.trim()),hit=n=>!q||this.norm(n).includes(q);w.innerHTML='';
    const sec=(t,L)=>{if(!L.length)return;w.append(el('i','',t));const g=el('div','fg');for(const[ic,n,sub,f,on]of L){const b=el('button',on?'on':'',(ic[0]==='#'||ic.startsWith('rgb')||ic.startsWith('hsl')?'<i class="dot" style="background:'+ic+'"></i>':Art.icon(ic))+'<span>'+Charts.esc(n)+(sub?'<small>'+Charts.esc(sub)+'</small>':'')+'</span>');b.onclick=()=>{this.shut();f()};g.append(b)}w.append(g)};
    if(q.length>1){const T=[...Folk.tribes.values()].filter(t=>t.members.size&&hit(t.name)).sort((a,b)=>b.members.size-a.members.size).slice(0,8);
      sec('Peoples',[...T.map(t=>[t.color||'flag',t.name,t.members.size+' people, at '+t.camp.name,()=>{Almanac.close();PeopleUI.tribe(t.id);Almanac.fly(t.camp.x,t.camp.y)}]),...(Folk.graveyard||[]).filter(t=>hit(t.name)).slice(-6).map(t=>['ruin',t.name,'gone',()=>{Almanac.bk={k:'peoples',id:t.id};Almanac.open('book')}])]);
      sec('Towns and camps',[...Folk.tribes.values()].filter(t=>t.members.size&&hit(t.camp.name)).slice(0,8).map(t=>['village',t.camp.name,'of the '+t.name,()=>{Almanac.close();Almanac.fly(t.camp.x,t.camp.y)}]));
      sec('People',Folk.list.filter(p=>!p.dead&&hit(p.name+(p.clan?' '+p.clan:''))).sort((a,b)=>(b.fame||0)-(a.fame||0)).slice(0,10).map(p=>{const t=Folk.tribes.get(p.tribe);return['person',p.name+(p.clan?' '+p.clan:''),Math.floor(p.age)+', '+(ROLE_NAME[p.role]||p.role)+(t?' of the '+t.name:''),()=>{Almanac.close();PeopleUI.open(p);Almanac.fly(p.x,p.y)}]}))}
    const G=new Map();for(const[id,n,g]of ALM_PAGES)if(hit(n)||q&&hit(g)){if(!G.has(g))G.set(g,[]);G.get(g).push([Look.PAGE[id]||'scroll',n,'',()=>Almanac.open(id),id===Almanac.page])}
    for(const[g,L]of G)sec(g,L);if(!w.children.length)w.append(el('div','dim','Nothing by that name.'))}};
{const I=Almanac.init;Almanac.init=function(){const r=I.apply(this,arguments);Finder.init();return r};const C=Almanac.close;Almanac.close=function(){Finder.d&&Finder.shut();return C.apply(this,arguments)}}

;
