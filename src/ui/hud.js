/* ---- src/ui/hud.js ---- */
'use strict';
/* ===== HUD: the heads-up display round the world view =====
   - the clock card (day, hour, year, season bar, weather and temperature under the camera) with the speed buttons
   - world counts (animals, people, tribes, history), each opening its dashboard
   - tabs with icons and number keys, a header on the tool panel, a button to fold the panel away
   - the minimap: the whole world as a diamond (as the isometric view sees it), tribes as dots, the view as a frame;
     click or drag on it to look there
   - toasts: discoveries, new tribes, splits, famines, tribes lost, kinds of animal that died out; click one to go there
   - a tooltip naming whatever is under the mouse (an animal, a person, a building)
   - keyboard shortcuts and a help card (?), and H to hide the whole interface for a clear view */
const ICON={
  lens:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M7.5 10.5a3 3 0 0 1 3-3"/>',
  Creation:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18"/>',
  Terrain:'<path d="M2.5 20l6.5-11 4 6.5 3-4.5 5.5 9z"/><path d="M7.3 12l1.7 1.5 1.6-1.4"/>',
  Nature:'<path d="M12 3l5 7h-2.6l3.6 5.5H6l3.6-5.5H7z"/><path d="M12 15.5V21"/>',
  Life:'<circle cx="8" cy="8.5" r="1.8"/><circle cx="16" cy="8.5" r="1.8"/><circle cx="4.8" cy="13" r="1.6"/><circle cx="19.2" cy="13" r="1.6"/><path d="M12 12c-3 0-5.2 4.2-4 6.2 1 1.5 2.8.8 4 .8s3 .7 4-.8c1.2-2-1-6.2-4-6.2z"/>',
  Civilizations:'<path d="M2.5 20L12 4.5 21.5 20z"/><path d="M12 4.5V20M9 20l3-5 3 5"/>',
  'Divine Powers':'<path d="M13.5 2.5L5 14h6l-1.5 7.5L19 10h-6z"/>',
  'World Events':'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M5.3 5.3l2.8 2.8M15.9 15.9l2.8 2.8M5.3 18.7l2.8-2.8M15.9 8.1l2.8-2.8"/>',
  'World Laws':'<path d="M12 4v16M7 20h10M4.5 7.5h15M4.5 7.5L2 13h5zM19.5 7.5L17 13h5z"/><path d="M2 13a2.5 2.5 0 0 0 5 0M17 13a2.5 2.5 0 0 0 5 0"/>',
  pause:'<path d="M8.5 5v14M15.5 5v14"/>',play:'<path d="M7 5l12 7-12 7z"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.8 2.7-6 6-6s6 2.2 6 6"/><circle cx="17" cy="9" r="2.3"/><path d="M15.8 14.3c3 0 5.2 2 5.2 5.2"/>',
  flag:'<path d="M5 21V4M5 4h12l-2.5 4 2.5 4H5"/>',
  book:'<path d="M3.5 5.5c3-1.2 6-1.2 8.5.8 2.5-2 5.5-2 8.5-.8v13.5c-3-1.2-6-1.2-8.5.8-2.5-2-5.5-2-8.5-.8z"/><path d="M12 6.3V20"/>',
  chart:'<path d="M4 20V4M4 20h16M7.5 15l3.5-4.5 3 3 5-6.5"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>',
  cloud:'<path d="M7 18.5h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.6 1.2A3.4 3.4 0 0 0 7 18.5z"/>',
  rain:'<path d="M7 15h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.6 1.2A3.4 3.4 0 0 0 7 15z"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>',
  snow:'<path d="M7 15h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.6 1.2A3.4 3.4 0 0 0 7 15z"/><path d="M8 19h.01M12 21h.01M16 19h.01M10 22.5h.01M14 22.5h.01"/>',
  storm:'<path d="M7 15h10a4 4 0 0 0 .3-8 6 6 0 0 0-11.6 1.2A3.4 3.4 0 0 0 7 15z"/><path d="M12.5 15.5l-2.5 3.5h3l-2 3.5"/>',
  fog:'<path d="M4 9h16M2.5 13h15M6 17h14M4 21h10"/>',
  wave:'<path d="M12 3v11M12 4l5.5 8H12M11 6l-4 6h4M4 15h16l-2.4 4H6.4z"/><path d="M3 21.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  alert:'<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.3h.01"/>',
  leaf:'<path d="M5 19C5 10 11 5 20 4c-.5 9-5.5 15-15 15z"/><path d="M5 19l8-8"/>',
  map:'<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 16.8h.01"/>',
  eye:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  down:'<path d="M6 9l6 6 6-6"/>',up:'<path d="M6 15l6-6 6 6"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  hand:'<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5v-5a1.5 1.5 0 0 1 3 0V15c0 3.5-2.5 6-6 6-2.5 0-4-1-5.5-3L3 14.5a1.5 1.5 0 0 1 2.3-1.9L8 15"/>'};
const svg=k=>Art.has(k)?Art.icon(k):'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+(ICON[k]||'')+'</svg>';
const SEASON_COL=['#86c46f','#e6bb62','#d0874a','#9cc6e6'];
const MM_COL={Water:[34,78,112],Beach:[214,198,146],Grassland:[112,154,74],Forest:[58,104,52],Desert:[212,178,106],Tundra:[150,160,136],Mountain:[136,128,118],'Volcanic waste':[74,58,54],Snowcap:[232,238,242],Steppe:[172,172,98],Savanna:[190,168,80],'Polar ice':[216,232,242],Taiga:[66,98,78]};

const HUD={
  t:0,toasts:[],queue:[],mmOn:true,
  init(){
    /* the clock card */
    const ti=$('#ti');ti.insertAdjacentHTML('beforeend','<div class="wx"></div><div class="when"></div><div class="season"><span class="sn"></span><span class="sbar"><i></i></span></div><div class="seed"></div>');
    /* world counts */
    const st=el('div');st.id='stats';
    const mk=(k,ic,title,fn)=>{const b=el('button',null,svg(ic)+'<span class="v">0</span><span class="l">'+k+'</span>');b.title=title;b.onclick=fn;b.dataset.k=k;st.append(b);return b};
    mk('animals','Life','Animals living in this world - open the ecosystem dashboard (E)',()=>LifeUI.toggleDash());
    mk('people','people','People - open the Civilizations tab (C)',()=>this.goTab('Civilizations'));
    mk('tribes','flag','Tribes - the chronicle of the peoples',()=>{const b=$('#trb');if(!b.hidden&&PeopleUI.selT==='log')b.hidden=true;else PeopleUI.chronicle()});
    mk('year','book','The history of the world (Y)',()=>HistoryUI.toggle());
    mk('almanac','chart','Almanac: charts, tables and books of the world (G)',()=>Almanac.toggle());st.lastChild.querySelector('.v').textContent='';
    mk('lens','lens','Lenses: warmth, rain, soil, people, faith, danger... (L)',()=>Lens.toggle());st.lastChild.querySelector('.v').textContent='';
    $('#sp').after(st);this.extra();Almanac.init();
    /* minimap */
    const mm=el('div','g');mm.id='mm';mm.innerHTML='<div class="mmh">'+svg('map')+'<b>The world</b><span class="mmz"></span><button title="Hide the map (M)">'+svg('down')+'</button></div><canvas width="440" height="244"></canvas>';
    document.body.append(mm);mm.querySelector('button').onclick=()=>this.toggleMap();this.mmc=mm.querySelector('canvas');this.mmInput();
    if(innerWidth<760)this.mmOn=false;mm.hidden=!this.mmOn;
    /* toasts, tooltip, help */
    const ts=el('div');ts.id='toasts';document.body.append(ts);
    const tip=el('div');tip.id='tip';document.body.append(tip);
    const h=el('div');h.id='help';h.hidden=true;h.innerHTML=this.helpHTML();document.body.append(h);
    h.onclick=e=>{if(e.target.closest('[data-k=noui]')){h.hidden=true;document.body.classList.add('noui');return}if(e.target===h||e.target.closest('[data-k=x]'))h.hidden=true};
    const ui=el('button','g',svg('eye'));ui.id='uion';ui.title='Show the interface (H)';ui.onclick=()=>document.body.classList.remove('noui');document.body.append(ui);
    this.tipInput();this.keys();
    addEventListener('resize',()=>this.layout());
    /* the animal inspector's bars blink when a need is critical */
    LifeUI.bar=(v,col)=>'<i class="bar'+(v<.2?' lo':'')+'" title="'+Math.round(cl(v)*100)+'%"><i style="width:'+Math.round(cl(v)*100)+'%;background:'+col+'"></i></i>';
  },
  /* the second row: what else to keep an eye on is the player's choice (Settings.v.hud); a click opens its page */
  MORE:{settlements:['Settlements','peoples',()=>Settle.list?[...Folk.tribes.values()].filter(t=>t.camp.kind==='permanent'||t.camp.kind==='village').length:0,'Civilizations'],wars:['Wars','war',()=>War.list.filter(w=>War.live(w)).length,'alert'],food:['Days of food','economy',()=>{const T=[...Folk.tribes.values()];let a=0,n=0;for(const t of T){a+=Econ.days(t)*t.members.size;n+=t.members.size}return n?(a/n).toFixed(0):'–'},'leaf'],known:['Discoveries','knowledge',()=>{const S=new Set();for(const t of Folk.tribes.values())for(const k in t.knows)S.add(k);return S.size},'star'],sick:['Sick','society',()=>Folk.list.filter(p=>p.sick).length,'help'],trees:['Trees','nature',()=>Charts.n(W.veg.chunks.reduce((a,c)=>a+c.trees.length,0)),'Nature'],energy:['Divine energy','laws',()=>Math.floor(Divine.energy),'Divine Powers'],events:['World events','chronicle',()=>WorldEvents.list.filter(e=>!e.done).length,'World Events']},
  extra(){const d=el('div');d.id='hud2';d.hidden=true;$('#stats').after(d);this.exd=d;const b=$('#ti b');b.classList.add('wn');b.title='Choose what is shown here';b.style.cursor='pointer';$('#ti').append(el('div','age'));$('#ti').onclick=()=>this.choose()},
  choose(){const d=$('#hudc');if(d){d.remove();return}const c=el('div','g');c.id='hudc';c.style.cssText='padding:10px;display:flex;flex-wrap:wrap;gap:5px;font-size:12px';c.append(el('div','dim','What to keep in view:'));for(const k in this.MORE){const b=el('button','chip'+(Settings.v.hud.includes(k)?' on':''),this.MORE[k][0]);b.onclick=()=>{const H=Settings.v.hud.filter(x=>x!==k);if(H.length===Settings.v.hud.length)H.push(k);Settings.set('hud',H);b.classList.toggle('on');this.exk='';this.more()};c.append(b)}this.exd.after(c)},
  more(){const H=Settings.v.hud.filter(k=>this.MORE[k]),key=H.join();const d=this.exd;if(this.exk!==key){this.exk=key;d.innerHTML='';d.id='hud2';d.className='';d.hidden=!H.length;for(const k of H){const M=this.MORE[k],b=el('button','',svg(Art.has(k)?k:M[3])+'<span class="v"></span>');b.title=M[0];b.setAttribute('aria-label',M[0]);b.dataset.x=k;b.onclick=()=>Almanac.open(M[1]);d.append(b)}}if((this.mk_=(this.mk_||0)+1)%4===1||this.mk1!==key){this.mk1=key;for(const b of d.children){let v='';try{v=this.MORE[b.dataset.x][2]()}catch(e){}Look.num(b.querySelector('.v'),v)}
      const T=[...Folk.tribes.values()],best=Math.max(1,...T.map(t=>t.era||1)),pr=Math.max(1,...T.map(t=>t.period||1));$('#ti b').textContent=Cosmos.name||'Divinity';$('#ti .age').textContent=(T.length?PERIODS[pr]||ERAS[best].name:'Before people')+' · '+Cosmos.epochName()}},
  goTab(id){if(typeof tab==='undefined')return;this.aside();tab=id;tool=null;cv.style.cursor='grab';$('#dock').classList.remove('min');tabs();panel()},
  /* a phone shows either the tools or a panel, never both on top of each other */
  aside(){if(innerWidth>760&&innerHeight>=520)return;for(const e of document.querySelectorAll('.panel'))if(!e.hidden){e.hidden=true;if(e.id==='hum')PeopleUI.close();else if(e.id==='ani')LifeUI.close()}},
  /* where the HUD and the dock end, for the panels' CSS */
  layout(){const r=document.documentElement.style,B=document.body,m=$('#mm'),wide=innerWidth>760,low=wide&&innerHeight<520;B.classList.toggle('low',low);
    let dl=0,dr=0,mr=0,tl=0,tr=0;let P=[...document.querySelectorAll('.panel')].filter(e=>!e.hidden);
    if((!wide||low)&&P.length>1){const nw=P.filter(e=>!(this.was||[]).includes(e)),keep=nw[nw.length-1]||P[P.length-1];for(const e of P)if(e!==keep){if(e.id==='hum')PeopleUI.close();else if(e.id==='ani')LifeUI.close();else e.hidden=true}P=[keep]}this.was=P;const open=P.length>0;const say=(!wide||low)&&typeof Saga!=='undefined'&&!!Saga.cur;B.classList.toggle('saying',say);B.classList.toggle('snug',low||open&&innerWidth<1100||!!$("#lens")&&!$("#lens").hidden&&!wide);B.classList.toggle('pan',open);if(wide){const ins=['ani','hum'].map(i=>$('#'+i)).find(e=>e&&!e.hidden),dash=['eco','trb','hist'].map(i=>$('#'+i)).find(e=>e&&!e.hidden);
      if(ins)dl=Math.round(ins.getBoundingClientRect().right+8);
      if(dash)dr=Math.round(innerWidth-dash.getBoundingClientRect().left+8);tl=dl;tr=dr;if(m&&!m.hidden)dr=Math.max(dr,mr=Math.round(innerWidth-m.getBoundingClientRect().left+8));
      /* the dock is kept in the middle while it fits there; it moves aside only for the panels that would cover it */
      const full=$('#tabs')?Math.max(820,this.tw||0):820,half=Math.min(full,innerWidth-16)/2,c=innerWidth/2;if(dl<c-half&&dr<c-half)dl=dr=0;   /* one side covered: the middle moves, so both sides count */
      const room=innerWidth-dl-dr-16;B.classList.toggle('cramp',room<520);if(room<520){dl=0;dr=innerWidth-mr-16<520?0:mr}const dw=Math.min(full,innerWidth-dl-dr-16);B.classList.toggle('tight',dw<790);B.classList.toggle('tight2',dw<690)}
    else{B.classList.remove('cramp','tight','tight2')}
    r.setProperty('--dl',dl+'px');r.setProperty('--dr',dr+'px');
    /* notices stand between the open panels; where there is hardly room, one at a time */
    const ln=$('#lens'),lens=low&&ln&&!ln.hidden;if(low&&!open){if(lens)tl=Math.round(ln.getBoundingClientRect().right);else tr=innerWidth-350}if(innerWidth-tl-tr<230)tl=tr=0;r.setProperty('--tl',tl+'px');r.setProperty('--tr',tr+'px');this.room=!wide||low||open&&innerWidth<1100?1:innerWidth<1181?2:3;
    const h=$('#hud').getBoundingClientRect(),d=$('#dock').getBoundingClientRect();
    /* the bar at the top: where it ends in the middle (notices), on the right (dashboards), and under the notes on the left (inspectors) */
    const foot=(...q)=>Math.max(0,...q.map(s=>{const e=$(s);if(!e||e.hidden)return 0;const b=e.getBoundingClientRect();return b.width?b.bottom:0}));
    r.setProperty('--bar-b',Math.round(wide?foot('#ti','#sp','#stats'):h.bottom)+'px');r.setProperty('--bar-r',Math.round(wide?foot('#stats','#hud2','#hudc'):0)+'px');
    r.setProperty('--hud-b',Math.round(low?foot(lens?'#stats':'#ti'):wide?foot('#ti','#inf','#lens'):h.bottom)+'px');r.setProperty('--dock-h',Math.round(innerHeight-d.top)+'px');
    r.setProperty('--mm-h',m&&!m.hidden&&wide?Math.round(innerHeight-m.getBoundingClientRect().top)+'px':'0px');const tb=$('#tabs');if(tb&&wide&&!B.classList.contains('tight'))this.tw=Math.min(980,tb.scrollWidth+24)},
  /* ---------- the clock card and the counts ---------- */
  frame(dt){if(!W)return;this.t+=dt;
    if(this.t>.25){this.t=0;this.clock();this.counts();this.layout();this.tick()}
    if(this.mmOn&&!$('#mm').hidden&&(this.mt=(this.mt||0)+dt)>.2){this.mt=0;this.drawMap()}},
  clock(){const t=W.time,h=((t%DAY)/DAY*24+6)%24,sf=((t/YEAR%1+.125)%1)*4,si=Math.floor(sf),night=h<6||h>=20;
    const i=Eco.idx({x:cl(cam.x/W.K,0,W.N-1),y:cl(cam.y/W.K,0,W.N-1)}),wn=Env.G?Env.weatherName(i):'Clear',temp=Env.G?Math.round(Env.temp(i)*30-5):null;
    const ic=/storm|thunder/i.test(wn)?'storm':/snow|blizzard/i.test(wn)?'snow':/rain|shower|drizzle/i.test(wn)?'rain':/fog|mist/i.test(wn)?'fog':/cloud|overcast/i.test(wn)?'cloud':night?'moon':'sun';
    const y=typeof Folk!=='undefined'&&Folk.year?Folk.year():1,ti=$('#ti');
    const key=ic+wn+temp;if(this.wxk!==key){this.wxk=key;ti.querySelector('.wx').innerHTML=svg(ic)+'<span class="wn2">'+wn+'</span>'+(temp!=null?'<em>'+temp+'°</em>':'');ti.querySelector('.wx').title=wn+(temp!=null?', '+temp+'°':'')+': the weather under the camera. The ring is the season.'}
    /* the ring round the weather is the season, filling as it passes; the sky in it follows the hour */
    const wx=ti.querySelector('.wx').style;wx.setProperty('--sp',(sf%1).toFixed(2));wx.setProperty('--sc',SEASON_COL[si]);wx.setProperty('--sky1',night?'#46568f':h<8||h>=18?'#f2b27a':/rain|storm|snow|fog|cloud|overcast/i.test(wn)?'#b6cbd6':'#8ecbec')
    ti.querySelector('.when').innerHTML='Year '+y+' <em>&middot;</em> '+['Spring','Summer','Autumn','Winter'][si]+'<span class="dd"> <em>&middot;</em> Day '+(Math.floor(t/DAY)+1)+'</span> <em>&middot;</em> '+String(h|0).padStart(2,'0')+':'+String(h%1*60|0).padStart(2,'0');
    ti.querySelector('.sn').textContent=['Spring','Summer','Autumn','Winter'][si];const b=ti.querySelector('.sbar i');b.style.width=Math.round(sf%1*100)+'%';b.style.background=SEASON_COL[si];
    ti.querySelector('.seed').textContent='Seed '+cfg.seed+' \u00b7 '+W.N+' \u00d7 '+W.N+' \u00b7 press ? for help'},
  counts(){const S=$('#stats');if(!S)return;const set=(k,v,on)=>{const b=S.querySelector('[data-k='+k+']');Look.num(b.querySelector('.v'),v,k==='people'||k==='tribes');b.classList.toggle('on',!!on)};
    set('animals',Eco.list.length,!$('#eco').hidden);
    set('people',Folk.list?Folk.list.length:0,typeof tab!=='undefined'&&tab==='Civilizations');
    set('tribes',Folk.tribes?Folk.tribes.size:0,!$('#trb').hidden);
    this.more();S.querySelector('[data-k=almanac]').classList.toggle('on',!Almanac.d.hidden);S.querySelector('[data-k=lens]').classList.toggle('on',!!Lens.on);
    set('year','Y'+(Folk.year?Folk.year():1),!$('#hist').hidden)},

  /* ---------- minimap ---------- */
  bakeMap(){if(!W)return;const N=W.N,c=this.base||(this.base=el('canvas'));c.width=N;c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),D=im.data;
    for(let i=0;i<N*N;i++){const w=W.H[i]<W.sea;let col=w?MM_COL.Water:MM_COL[BN[W.Bi[i]]]||MM_COL.Grassland;let k;
      if(w){const d=(W.sea-W.H[i])/Math.max(.05,W.sea);k=1.25-Math.min(.75,d*1.6)}else{k=.78+Math.min(.45,(W.H[i]-W.sea)/(1-W.sea)*.9);if(W.R[i])col=[70,130,180]}
      D[i*4]=Math.min(255,col[0]*k);D[i*4+1]=Math.min(255,col[1]*k);D[i*4+2]=Math.min(255,col[2]*k);D[i*4+3]=255}
    g.putImageData(im,0,0);this.baked=W},
  mmT(){const c=this.mmc,N=W.N,s=c.width/(2*N),oy=(c.height-N*s)/2;return{s,oy,u:(x,y)=>(x-y)*s+c.width/2,v:(x,y)=>(x+y)*s/2+oy}},
  drawMap(){const c=this.mmc;if(!c||!W)return;if(this.baked!==W||this.dirty&&performance.now()-(this.dirtyT||0)>2500){this.dirty=0;this.bakeMap()}
    const g=c.getContext('2d'),{s,oy,u,v}=this.mmT();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
    g.setTransform(s,s/2,-s,s/2,c.width/2,oy);g.imageSmoothingEnabled=true;g.drawImage(this.base,0,0);g.setTransform(1,0,0,1,0,0);
    /* tribes */
    if(Folk.tribes)for(const t of Folk.tribes.values()){const x=u(t.camp.x,t.camp.y),y=v(t.camp.x,t.camp.y);g.fillStyle=t.color;g.strokeStyle='#120d05';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,6.283);g.fill();g.stroke()}
    SeaArt.map(g,u,v);
    /* who is being followed or inspected */
    const f=Sea.sel&&Sea.get(Sea.sel)||Eco.byId.get(Eco.follow||Eco.sel)||(Folk.byId&&Folk.byId.get(Folk.follow||Folk.sel));
    if(f){const x=u(f.x,f.y),y=v(f.x,f.y);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x,y,6+Math.sin(performance.now()/200)*1.5,0,6.283);g.stroke()}
    /* the view */
    const P=[[0,0],[vw,0],[vw,vh],[0,vh]].map(([a,b])=>Iso.flat?Iso.flat(a,b):Iso.cell(a,b));g.strokeStyle='rgba(255,235,180,.95)';g.lineWidth=2;g.fillStyle='rgba(255,235,180,.08)';g.beginPath();
    P.forEach((p,k)=>{const x=u(cl(p[0],0,W.N),cl(p[1],0,W.N)),y=v(cl(p[0],0,W.N),cl(p[1],0,W.N));k?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fill();g.stroke();
    $('#mm .mmz').textContent=Math.round(cam.z*W.K*10)/10+'\u00d7'},
  mmInput(){const c=this.mmc;let down=false;const go=e=>{if(!W)return;const r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*c.width,py=(e.clientY-r.top)/r.height*c.height,{s,oy}=this.mmT();
      const a=(px-c.width/2)/s,b=(py-oy)*2/s,x=(a+b)/2,y=(b-a)/2;cam.tx=cl(x,0,W.N)*W.K;cam.ty=cl(y,0,W.N)*W.K;if(Eco.follow)LifeUI.stopFollow();if(Folk.follow)PeopleUI.stopFollow()};
    c.onpointerdown=e=>{down=true;c.setPointerCapture(e.pointerId);go(e)};c.onpointermove=e=>{if(down)go(e)};c.onpointerup=c.onpointercancel=()=>{down=false};
    c.onwheel=e=>{e.preventDefault();zoomAt(vw/2,vh/2,Math.exp(-e.deltaY*.0015))}},
  toggleMap(){this.mmOn=!this.mmOn;$('#mm').hidden=!this.mmOn;this.layout()},

  /* ---------- toasts ---------- */
  toast(title,text,o={}){const tp=typeof Settings!=='undefined'?Settings.v.tips:'all';if(tp==='none'||typeof Menu!=='undefined'&&Menu.on||tp==='great'&&!(o.cls==='bad'||o.long))return;if(typeof Settings!=='undefined'&&Settings.v.pauseNote&&(o.long||o.cls==='bad')&&speed){speed=0;spd()}if(this.queue.length>6)this.queue.shift();this.queue.push({title,text,...o})},
  tick(){const box=$('#toasts');if(!box)return;const now=performance.now();
    for(const t of this.toasts)if(!t.out&&now-t.at>(t.long?9000:6500)){t.out=1;t.el.classList.add('out');setTimeout(()=>t.el.remove(),420)}
    this.toasts=this.toasts.filter(t=>t.el.isConnected);
    while(this.queue.length&&!document.body.classList.contains('saying')&&this.toasts.filter(t=>!t.out).length<(this.room||3)&&(this.room>2||this.toasts.length<this.room)){const q=this.queue.shift(),great=!!q.long,e=el('div','toast '+(q.cls||'')+(great?' great':''),'<div class="seal">'+svg(q.art||Look.word(q.title,Art.has(q.icon)?q.icon:'star'))+'</div><div class="tx"><b>'+q.title+'</b>'+q.text+'</div>');if(great)Look.sparks(e);
      e.onclick=()=>{if(q.go)q.go();e.classList.add('out');setTimeout(()=>e.remove(),420)};box.append(e);this.toasts.push({el:e,at:now,long:q.long})}
    /* a notice never lies on the panel below: when the pile grows down to it, the oldest goes first */
    {const pn=$('#pn'),live=this.toasts.filter(t=>!t.out),a=pn&&!pn.hidden&&pn.getBoundingClientRect(),b=live.length>1&&box.getBoundingClientRect();if(a&&a.height&&b&&b.top<a.top&&b.bottom>a.top+6&&b.right>a.left&&b.left<a.right){const t=live[0];t.out=1;t.el.remove()}}
    /* kinds of animal that died out */
    if(Eco.stats&&(this.ex=(this.ex||0)+1)%8===0){const by={};for(const a of Eco.list)if(!a.dead)by[a.spId]=1;const was=this.alive||{};
      for(const id in was)if(!by[id]&&SPECIES[id]&&Eco.stats.ever[id])this.toast('Died out',(SPECIES[id].name)+' no longer live in this world.',{cls:'bad',icon:'alert',long:1});this.alive=by}},
  history(t,e){const go=t?()=>{PeopleUI.tribe(t.id);cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K;cam.tz=Math.max(cam.tz,24/W.K)}:null,txt=e.text.length>170?e.text.slice(0,167)+'...':e.text;
    const K={discovery:['Discovery','star',''],founding:['A new tribe','flag','life'],split:['A tribe divides','flag','sky'],collapse:['A tribe is lost','alert','bad'],famine:['Famine','alert','bad'],epidemic:['Sickness','alert','bad'],settlement:['Settlement','Civilizations','sky'],faith:['Faith','star','sky'],politics:['Politics','flag','sky'],war:['War','alert','bad'],sea:['The sea','wave','sky']}[e.kind];if(e.kind==='sea'&&!/kraken|first boat|named it|founded|had never seen such|never came home|found on the shore/.test(e.text))return;if(e.kind==='war'&&!/went to war|bowed|refused the demand|made peace|truce|took their revenge|won their freedom|broke the defence|drove the warriors|marching on|hero|began to ring|in place of their old|was finished after|gave way|held the gate/.test(e.text))return;if(e.kind==='politics'&&!/became a (kingdom|free town|lordship|temple rule)|seized the seat|founded the House|declared themselves free|swore fealty|at feud|crowned|regent|came of age|allies|pact of friendship|made peace|blood price|murdered|plot|rose against|rioted|shut their workshops|gods had turned|drove|would no longer bear|passed by inheritance|remembered as/.test(e.text))return;
    if(!K)return;if(e.kind==='faith'&&!/gave a name to the power|began to worship|honour their late chief|was born\.|wrote down the sayings|took up the faith|sacred to the|resolved to raise|stands finished|star fell|claimed it|first pilgrimage/.test(e.text))return;   /* only the great moments of a faith */if(e.kind==='settlement'&&!/permanent|village|settled/i.test(e.text))return;this.toast(K[0],txt,{icon:K[1],art:{discovery:'bulb',founding:'tent',split:'flag',collapse:'ruin',famine:'famine',epidemic:'plague',settlement:'village',faith:'temple',politics:'crown',war:'swords',sea:/kraken/.test(e.text)?'kraken':'ship'}[e.kind],cls:K[2],go,long:e.kind==='discovery'})},

  /* ---------- tooltip ---------- */
  tipInput(){const tip=$('#tip');let last=0;
    cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!W)return;if(e.buttons){tip.classList.remove('on');return}const now=performance.now();if(now-last<70)return;last=now;
      let h='';const p=PeopleArt.pick(e.clientX,e.clientY);
      if(p){const t=Folk.tribes.get(p.tribe);h='<b>'+p.name+'</b> <span>'+(ROLE_NAME[p.role]||p.role)+(t?' of the '+t.name:', wanderer')+'</span><br>'+(FOLK_STATE[p.state]||p.state)}
      else{const a=Animals.pick(e.clientX,e.clientY);
        if(a){if(a.ani===2)h='<b>'+(a.sp?a.sp.name:'Carcass')+'</b> <span>carcass'+(a.m0?', '+Math.round(a.meat/a.m0*100)+'% meat left':'')+'</span>';
          else h='<b>'+a.name+'</b> <span>'+a.sp.name+', '+(a.sex==='F'?'female':'male')+(Eco.juv(a)?', young':'')+'</span><br>'+(a.state==='eat'&&a.sp.eatLabel?a.sp.eatLabel:STATE_LABEL[a.state]||a.state)}
        else if((a=>a)(SeaArt.pick(e.clientX,e.clientY)))h=Sea.tip(SeaArt.pick(e.clientX,e.clientY));
        else if(MilUI.sPick&&MilUI.sPick(e.clientX,e.clientY)){const q=MilUI.sPick(e.clientX,e.clientY);h='<b>'+SIEGE_ENGINES[q.e.k].one.replace(/^an? /,'').replace(/^./,x=>x.toUpperCase())+'</b> <span>of the '+q.S.an+'</span><br>'+MilUI.sEngine(q.e).replace(/^<div>[^<]*/,'').replace(/<[^>]+>/g,'').trim()}
        else{const b=BuildArt.pick(e.clientX,e.clientY);if(b){const t=Folk.tribes.get(b.tribe);h=b.rem?'<b>Ruins of '+Charts.esc(Sites.name(b.site))+'</b><br>'+Charts.esc(SHELTER[b.kind].name.toLowerCase())+(b.rem.o?' of the '+Charts.esc(b.rem.o):''):'<b>'+SHELTER[b.kind].name+'</b>'+(t?' <span>of the '+t.name+'</span>':'')+(b.done||b.natural?'':'<br>under construction, '+Math.round((b.prog||0)*100)+'%')}}}
      if(!h){tip.classList.remove('on');return}tip.innerHTML=h;const w=tip.offsetWidth,x=e.clientX+16+w>innerWidth?e.clientX-w-12:e.clientX+16;tip.style.transform='translate('+x+'px,'+(e.clientY+16)+'px)';tip.classList.add('on')});
    cv.addEventListener('pointerleave',()=>tip.classList.remove('on'));cv.addEventListener('pointerdown',()=>tip.classList.remove('on'))},

  /* ---------- keys and help ---------- */
  keys(){const SP=[0,1,2,5,10,20,50];
    addEventListener('keydown',e=>{if(!W||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key,help=$('#help');
      if(k==='?'||k==='F1'){e.preventDefault();help.hidden=!help.hidden;return}
      if(k==='Escape'){if(!help.hidden){help.hidden=true;return}if(document.body.classList.contains('noui')){document.body.classList.remove('noui');return}
        if(Menu.on){if(Menu.play){Menu.page==='home'?Menu.resume():Menu.go('home')}return}if(Almanac.d&&!Almanac.d.hidden){Almanac.close();return}if(tool){tool=null;cv.style.cursor='grab';panel();return}let any=false;for(const id of['hist','trb','eco'])if(!$('#'+id).hidden){$('#'+id).hidden=true;any=true;break}if(any)return;if(!$('#ani').hidden||!$('#hum').hidden){LifeUI.close();PeopleUI.close();return}Menu.pause();return}if(Menu.on)return;
      if(/^[1-9]$/.test(k)){const d=DV.tabs[+k-1];if(d)this.goTab(d.id);return}
      if(k==='['||k===']'){let i=SP.indexOf(speed);if(i<0)i=1;i=cl(i+(k===']'?1:-1),0,SP.length-1);speed=SP[i];spd();return}
      const K=k.toLowerCase();
      if(K==='h'){document.body.classList.toggle('noui');return}
      if(K==='m'){this.toggleMap();return}
      if(K==='b'&&typeof Polity!=='undefined'){Polity.show=!Polity.show;return}
      if(K==='l'){Lens.next();return}
      if(K==='g'){Almanac.toggle();return}
      if(K==='e'){LifeUI.toggleDash();return}
      if(K==='y'){HistoryUI.toggle();return}
      if(K==='c'){this.goTab('Civilizations');return}
      if(K==='f'){const a=Eco.byId.get(Eco.sel),p=Folk.byId&&Folk.byId.get(Folk.sel);if(Eco.follow||Folk.follow){LifeUI.stopFollow();PeopleUI.stopFollow();LifeUI.render(true);if(Folk.sel)PeopleUI.render(true)}else if(a)LifeUI.follow(a);else if(p)PeopleUI.follow(p);return}
      if(K==='p'){$('#dock').classList.toggle('min');tabs();this.layout();return}})},
  helpHTML(){const r=(k,t)=>'<span>'+k+'</span><span>'+t+'</span>';
    return'<div class="g card"><h2>Divinity<button class="chip" data-k="x">Close</button></h2><p>You shape a living world: raise land, plant forests, release animals and people, and watch what they make of it.</p>'+
      '<h3>The world</h3><div class="keys">'+r('Drag','move the view')+r('Scroll / pinch, <kbd>+</kbd> <kbd>-</kbd>','zoom')+r('<kbd>\u2190</kbd><kbd>\u2191</kbd><kbd>\u2192</kbd><kbd>\u2193</kbd>','move the view')+r('Click','inspect an animal, a person, a building or the ground')+r('Minimap','click or drag to look somewhere else')+'</div>'+
      '<h3>Time</h3><div class="keys">'+r('<kbd>Space</kbd>','pause / play')+r('<kbd>[</kbd> <kbd>]</kbd>','slower / faster')+r('<kbd>Esc</kbd>','put a tool down, close a window, or open the menu: save, load, settings')+'</div>'+
      '<h3>Panels</h3><div class="keys">'+r('<kbd>1</kbd> \u2013 <kbd>7</kbd>','open a tab of tools')+r('<kbd>P</kbd>','fold the tool panel away')+r('<kbd>B</kbd>','show or hide the borders of the realms')+r('<kbd>G</kbd>','the almanac: charts and tables of every people, their trade, wars, beliefs, laws and history')+r('<kbd>/</kbd>','find a page of the almanac, a people, a town or a person by name')+r('<kbd>L</kbd>','lenses: warmth, rain, soil, people, faith, danger, politics, culture, languages, trade, riches, armies, sickness')+r('<kbd>E</kbd>','ecosystem dashboard')+r('<kbd>C</kbd>','civilizations')+r('<kbd>Y</kbd>','history of the world')+r('<kbd>F</kbd>','follow the one you inspect (again to stop)')+r('<kbd>M</kbd>','show / hide the minimap')+r('<kbd>H</kbd>','hide the whole interface')+r('<kbd>Esc</kbd>','put the tool down, close a panel')+r('<kbd>?</kbd>','this help')+'</div>'+
      '<h3>Land and war</h3><p>Passes, fords, heights, oases, necks of land and river mouths are places worth holding: peoples post watches there, build outposts, take tolls, fish and farm better, and fight over them. An army on the march stops for the night; before an attack it pitches a war camp to eat, drink and sleep. Click a camp or a place to see how it stands; the lens <i>Strategic places</i> shows them all.</p>'+
      '<h3>Lives, legends and the dark</h3><p>Open any person to see their marks, moods, secrets and treasures. <em>Live as them</em> puts you in their skin: tap the ground or use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. <em>Watch</em> tells you what happens to them. In Civilizations, <em>Dream a building</em> shows a people where to build. In World Laws you set the storyteller, the ages of the world, dark legends and great beasts, or switch them off. The Almanac holds the map of all years, treasures and books, legends and life in the towns.</p>'+
      '<div class="row" style="margin-top:14px;gap:8px;display:flex"><button class="chip" data-k="noui">'+svg('eye')+' Hide the interface</button></div><p style="margin-top:10px">Notices at the top tell of discoveries, new tribes, famines and lost kinds; click one to go there.</p></div>'}
};

/* tabs with icons and number keys, a fold button; speed buttons with icons; a header on the tool panel */
const TAB_SHORT={Civilizations:'Peoples','Divine Powers':'Powers','World Events':'Events','World Laws':'Laws'},TAB_TIP={Creation:'make a new world, save and load',Terrain:'raise and lower the land',Nature:'plant woods and meadows, spread sand and frost',Life:'release animals',Civilizations:'place people and see their tribes','Divine Powers':'blessings, miracles, curses and ruin','World Events':'everything great that happens','World Laws':'what the world is allowed to do'};
tabs=function(){const t=$('#tabs');t.innerHTML='';const min=$('#dock').classList.contains('min');
  DV.tabs.forEach((d,k)=>{const b=el('button',(d.id===tab&&!min?'on':'')+(d.sealed?' sealed':''),svg(d.sealed?'lock':d.id)+'<span class="t">'+(TAB_SHORT[d.id]||d.id)+'</span><span class="k">'+(k+1)+'</span>');b.dataset.a=d.id;b.title=d.id+': '+(TAB_TIP[d.id]||'')+' ('+(k+1)+')';
    b.onclick=()=>{const was=document.body.classList.contains('pan')&&(innerWidth<761||innerHeight<520);HUD.aside();if(!was&&d.id===tab&&!$('#dock').classList.contains('min')){$('#dock').classList.add('min');tabs();HUD.layout();return}$('#dock').classList.remove('min');tab=d.id;tool=null;cv.style.cursor='grab';tabs();panel();HUD.layout()};t.append(b)});
  const hb=el('button','min',svg('help'));hb.title='Controls and shortcuts (?)';hb.onclick=()=>{$('#help').hidden=false};t.append(hb);
  const f=el('button','min',svg(min?'up':'down'));f.title=min?'Show the tool panel (P)':'Fold the tool panel away (P)';f.onclick=()=>{$('#dock').classList.toggle('min');tabs();HUD.layout()};t.append(f)};
spd=function(){const s=$('#sp');s.innerHTML='';[[0,'pause'],[1,'1x'],[2,'2x'],[5,'5x'],[10,'10x'],[20,'20x'],[50,'50x']].forEach(([v,t])=>{
  const b=el('button',v===speed?'on':'',v===0?svg(speed===0?'play':'pause'):t);b.title=v===0?(speed===0?'Play (Space)':'Pause (Space)'):'Speed '+t+' ( [ and ] )';b.onclick=()=>{speed=v===0&&speed===0?1:v;spd()};s.append(b)})};
{const _panel=panel;let last='';panel=function(){_panel();const d=curTab();if(!d)return;pn.dataset.a=d.id;if(last!==d.id){last=d.id;pn.scrollTop=0;pn.style.animation='none';void pn.offsetWidth;pn.style.animation=''}const T=d.tools&&tool?d.tools.find(x=>x.id===tool.id):null;
  const h=el('div','phead',svg(d.sealed?'lock':d.id)+'<b>'+d.id+'</b>'+(T?'<span>'+svg('hand')+' '+T.label+'</span>':'')+'<span class="hint">'+(tool?'<kbd>Esc</kbd> put the tool down':'<kbd>?</kbd> help')+'</span>');pn.prepend(h)}}

DV.on('frame',dt=>HUD.frame(dt));
DV.on('historyEvent',(t,e)=>HUD.history(t,e));
DV.on('terrainChanged',()=>{HUD.dirty=1;HUD.dirtyT=performance.now()});
DV.on('worldBuilt',()=>{HUD.baked=null;HUD.alive=null;HUD.queue=[];HUD.toast('A new world','Seed '+cfg.seed+', '+W.N+' \u00d7 '+W.N+' cells. Press ? for the controls.',{icon:'Creation',cls:'sky'})});

;
