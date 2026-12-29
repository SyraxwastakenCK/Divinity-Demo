/* ---- src/ui/settings.js ---- */
'use strict';
/* ===== Settings of the player (not of the world) =====
   Kept in this browser (localStorage), used by every world. Settings.v holds the values, Settings.apply() makes them so.
   Adding one: a line in SETTINGS and, where it acts, Settings.v.<id>. */
const SETTINGS={
  graphics:{name:'Graphics',rows:[
    ['quality','Picture sharpness','pick',{auto:'Automatic',high:'High',mid:'Balanced',low:'Fast'},'Automatic lowers it only when the picture becomes choppy.'],
    ['atmos','Atmosphere','range',[0,1,.1],'Golden mornings, moonlight, haze and mist over the land.'],
    ['sway','Plants move in the wind','toggle'],['weatherFx','Rain, snow and particles','range',[.2,1,.2],'Fewer particles are faster.'],['vignette','Dark edges of the picture','toggle']]},
  audio:{name:'Sound',rows:[['master','All sound','range',[0,1,.05]],['music','Music','range',[0,1,.05],'It follows the time of day, the season and what happens in the world.'],['ambient','Nature','range',[0,1,.05],'Wind, water, birds, rain and thunder of the place you look at.'],['fx','Life and works','range',[0,1,.05],'Hammers, bells, animals, battle.'],['ui','Buttons and notices','range',[0,1,.05]],['voice','Narrator','range',[0,1,.05],'The voice of the opening.'],['subs','Subtitles','toggle','The narrator\'s words, written.']]},
  time:{name:'Time & saving',rows:[['speed0','Speed when a world opens','pick',{0:'Paused',1:'1x',2:'2x',5:'5x'}],['autosave','Save by itself','pick',{0:'Never',2:'Every 2 min',5:'Every 5 min',10:'Every 10 min',20:'Every 20 min'}],['slots','Automatic saves kept','pick',{1:'1',2:'2',3:'3',5:'5'},'Older automatic saves stay until newer ones take their place.'],['pauseNote','Pause when something great happens','toggle'],['perf','Show performance','toggle','Frames per second, time spent simulating, and how much lives in the world.']]},
  controls:{name:'Controls',rows:[['zoom','Zoom speed','range',[.4,2.5,.1]],['pan','Arrow-key speed','range',[.4,2.5,.1]],['invert','Turn the wheel around','toggle'],['edge','Move the view at the edge of the screen','toggle']],keys:1},
  access:{name:'Accessibility',rows:[['scale','Size of the interface','range',[.85,1.4,.05]],['contrast','High contrast','toggle','Solid panels and brighter text.'],['calm','Less motion','toggle','No sliding panels, shaking or flashing.'],['tips','Notices','pick',{all:'All',great:'Only great events',none:'None'}]]},
};
const Settings={
  D:{quality:'auto',atmos:.8,sway:1,weatherFx:1,vignette:1,master:.6,music:.5,ambient:.7,fx:.6,ui:.4,voice:.9,subs:1,speed0:1,autosave:5,slots:3,pauseNote:0,perf:0,zoom:1,pan:1,invert:0,edge:0,scale:1,contrast:0,calm:0,tips:'all',hud:['settlements','wars','food','known'],seen:0},
  v:{},
  load(){this.v=Object.assign({},this.D);try{Object.assign(this.v,JSON.parse(localStorage.getItem('divinity.settings')||'{}'))}catch(e){}if(!Array.isArray(this.v.hud))this.v.hud=this.D.hud.slice();if(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches&&!this.v.seen)this.v.calm=1},
  save(){try{localStorage.setItem('divinity.settings',JSON.stringify(this.v))}catch(e){}},
  set(k,v){this.v[k]=v;this.save();this.apply(k);DV.emit('settings',k)},
  apply(k){const v=this.v,b=document.body.classList;b.toggle('hc',!!v.contrast);b.toggle('calm',!!v.calm);document.documentElement.style.setProperty('--uiz',v.scale);const vg=$('#vg');if(vg)vg.style.display=v.vignette?'':'none';
    if(!k||k==='quality'){if(v.quality==='auto'){if(k)RS=1}else RS={high:1,mid:.8,low:.6}[v.quality]||1;resize()}
    if(k==='scale'&&typeof HUD!=='undefined'&&HUD.mmc)HUD.layout()},
  keys:[['Space','Pause or play'],['[  ]','Slower, faster'],['1 – 7','Tools'],['G','Almanac: charts and tables of the world'],['Y','History'],['L','Lenses'],['B','Borders'],['E','Animals'],['C','Peoples'],['F','Follow'],['M','Map'],['P','Fold the tools away'],['H','Hide the interface'],['Esc','Close, then the menu'],['?','Help'],['Arrows, + −','Move, zoom']],
  render(box,cat){cat=cat||this.cat||'graphics';this.cat=cat;box.innerHTML='';const nav=el('div','stnav');for(const k in SETTINGS){const b=el('button',k===cat?'on':'',Art.icon(Look.SET[k]||'gear')+SETTINGS[k].name);b.onclick=()=>this.render(box,k);nav.append(b)}const body=el('div','stbody');box.append(nav,body);if(cat==='graphics'||cat==='access'){const row=el('div','strow'),L=el('div','stl');L.append(el('b','','Language'));row.append(L,Dil.chips());body.append(row)}
    for(const[id,name,type,o,text]of SETTINGS[cat].rows){const row=el('label','strow'),L=el('div','stl');L.append(el('b','',name));const tx=typeof o==='string'?o:text;if(tx)L.append(el('span','dim',tx));row.append(L);
      if(type==='toggle'){const c=el('input');c.type='checkbox';c.className='sw';c.checked=!!this.v[id];c.onchange=()=>this.set(id,c.checked?1:0);row.append(c)}
      else if(type==='range'){const c=el('input'),n=el('output','',''),f=()=>n.textContent=Math.round(c.value*100)+'%';c.type='range';[c.min,c.max,c.step]=o;c.value=this.v[id];f();c.oninput=()=>{f();this.set(id,+c.value)};const w=el('div','stw');w.append(c,n);row.append(w)}
      else{const c=el('select');for(const k in o){const q=el('option','',o[k]);q.value=k;if(String(this.v[id])===k)q.selected=true;c.append(q)}c.onchange=()=>this.set(id,isNaN(+c.value)?c.value:+c.value);row.append(c)}
      body.append(row)}
    if(SETTINGS[cat].keys){const k=el('div','stkeys');for(const[a,b]of this.keys)k.append(el('kbd','',a),el('span','',b));body.append(el('b','sth','Keys'),k)}
    const r=el('button','chip','Back to the defaults');r.onclick=()=>{for(const q of SETTINGS[cat].rows)this.v[q[0]]=this.D[q[0]];this.save();this.apply('quality');DV.emit('settings');this.render(box,cat)};body.append(r)},
};
Settings.load();
/* the performance card: how long the pieces of a frame take, and how much is alive */
const PerfCard={d:null,t:0,sim:0,draw:0,n:0,frame(dt){const on=Settings.v.perf&&!Warp.on;if(!on){if(this.d)this.d.hidden=true;return}if(!this.d){this.d=el('div','g');this.d.id='perf';document.body.append(this.d);
    /* measured where it happens: around one tick of the world and one drawing of it */
    const T=tick,D=draw,me=this;tick=function(){const a=performance.now();T();me.sim+=performance.now()-a};draw=function(){const a=performance.now();D();me.draw+=performance.now()-a}}
  this.d.hidden=false;this.n++;this.t+=dt;if(this.t<.5)return;const n=this.n;this.d.textContent=(1000/Perf.ema).toFixed(0)+' frames/s   sharpness '+Math.round(RS*100)+'%\ndraw '+(this.draw/n).toFixed(1)+' ms   ticks '+(this.sim/n).toFixed(1)+' ms\n'+Eco.list.length+' animals  '+Folk.list.length+' people  '+Settle.list.length+' buildings'+(performance.memory?'\n'+Math.round(performance.memory.usedJSHeapSize/1048576)+' MB':'');this.t=this.sim=this.draw=this.n=0}};
DV.on('frame',dt=>PerfCard.frame(dt));
{const T=Perf.tick;Perf.tick=function(ms){if(Settings.v.quality!=='auto'){if(ms>0&&ms<250)this.ema+=(ms-this.ema)*.05;return}T.call(this,ms)}}
/* moving the view at the edge of the screen */
{let ex=0,ey=0;addEventListener('pointermove',e=>{if(!Settings.v.edge||e.pointerType!=='mouse'){ex=ey=0;return}ex=e.clientX<4?1:e.clientX>innerWidth-5?-1:0;ey=e.clientY<4?1:e.clientY>innerHeight-5?-1:0});DV.on('frame',dt=>{if((ex||ey)&&Settings.v.edge&&W&&!(typeof Menu!=='undefined'&&Menu.on))pan(ex*dt*700,ey*dt*700)})}

;
