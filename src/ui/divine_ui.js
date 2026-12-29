/* ---- src/ui/divine_ui.js ---- */
'use strict';
/* ===== Divine Powers tab (Phase 4.1): the five categories, the powers, intensity, radius (the brush, for area
   powers only), cost, cooldown and divine energy, and the last interventions: tap one to read what came of it,
   "go" to fly there. The panel is built once and its live parts (energy, cooldowns, cost, running interventions)
   are updated in place, so it does not flicker or lose a click. While a power is in hand the pointer shows what it
   would take and whether it may (Divine.preview). ===== */
const divTab=DV.tabs.find(t=>t.id==='Divine Powers');delete divTab.sealed;
const DIVINE_SOON={ruin:'Lightning, fire, earthquakes, floods, storms, drought, cold and meteors arrive in Phase 4.2.',miracle:'No blessings.',curse:'No curses.'};
const DivineUI={
  cat:'life',pow:null,int:{},fo:{},open:null,mx:-1,my:-1,sig:'',
  /* what each group shows: the five kinds of power, and Nature: whatever works on land, weather and beasts, whichever kind it is */
  NATURE:['rain','clear','regrow','enrich','green','herds','spring','god_rainbow','god_whale','storm','cold','drought','flood','god_hail','god_sand','god_tornado','god_wave','god_slide','volcano','quake'],
  SHORT:{life:'Creation',ruin:'Destruction',miracle:'Miracles',curse:'Curses',presence:'Presence'},
  view(c){return c==='nature'?this.NATURE.map(k=>DIVINE_POWERS[k]).filter(d=>d&&!d.hidden):Divine.powers(c).filter(d=>!d.hidden)},
  tool:{id:'divine',label:'Divine power',hint:'',noRing:true,click(c,r){DivineUI.cast(c,r)},onBrush(){DivineUI.live()}},
  sel(id){const d=DIVINE_POWERS[id];this.pow=id;if(this.int[id]==null)this.int[id]=d.intensity[2];if(!this.view(this.cat).includes(d))this.cat=d.cat;const T=this.tool;T.label=d.name;
    T.noBrush=!d.radius;T.brushLabel=d.radius?'Radius':'Brush';
    T.hint=d.target==='area'?'Tap the land: the ring is the area.':d.target==='point'?'Tap the place where it should appear.':'Tap a '+(d.target==='person'?'person':d.target==='animal'?'animal':'person or animal')+'. The one under the pointer is ringed; red means it cannot be done.';
    tool=T;cv.style.cursor='crosshair';if(typeof Ground!=='undefined'&&Ground.B){Ground.dirty1=true;Ground.force1=true}   /* the ground layer drops any old brush ring at once */
    panel()},
  /* the person or animal whose picture is under the pointer, for the powers that take one */
  under(d){if(this.mx<0)return null;const L=[],hit=(D,type)=>{for(const q of D||[]){const[a,x0,y0,x1,y1]=q;if(a.dead)continue;const pad=Math.max(0,8-(x1-x0))/2;if(this.mx>=x0-pad&&this.mx<=x1+pad&&this.my>=y0-pad&&this.my<=y1+pad)L.push({type,id:a.id,y:a.y})}};
    if(d.target==='person'||d.target==='creature')hit(PeopleArt.drawn,'person');if(d.target==='animal'||d.target==='creature')hit(Animals.drawn,'animal');if(!L.length)return null;
    /* where pictures overlap: one the power can act on first, then the one in front */
    for(const c of L)c.ok=!d.validate||!d.validate(c);L.sort((a,b)=>(b.ok-a.ok)||(b.y-a.y));return{type:L[0].type,id:L[0].id}},
  cast(c,r){const d=DIVINE_POWERS[this.pow];if(!d)return;const res=Divine.cast(d.id,c[0]+.5,c[1]+.5,{r,intensity:this.int[d.id],pick:this.under(d)});
    $('#inf').textContent=res.ok?d.name+': '+(res.rec.immediate[0]?res.rec.immediate[0].text:'done.'):res.why;if(res.ok){this.open=res.rec.id;this.fo.log=this.fo.log}this.sig='';this.live()},
  go(R){const e=R.target&&(R.target.type==='person'||R.target.type==='animal')&&!R.done?Divine.entity(R.target):null,x=e?e.x:R.x,y=e?e.y:R.y;cam.tx=x*W.K;cam.ty=y*W.K;cam.tz=Math.max(cam.tz,30/W.K)},
  targetText(d){return d.target==='area'?'an area (the radius slider)':d.target==='point'?'a place':d.target==='person'?'one person':d.target==='animal'?'one animal':'one person or animal'},
  /* the selected power's numbers, as a small table (Phase 4.8): what it takes, how wide, how long, the cost and the rest */
  meta(d){const o={r:brush,intensity:this.int[d.id]},cost=Divine.cost(d,o),cd=Divine.cooldown(d.id),cdl=typeof d.cool==='function'?d.cool(o):d.cool,dur=typeof d.dur==='function'?d.dur(o):d.dur;
    const area=d.area?Math.round(d.area(o))+' cells':d.radius?'radius '+brush+' ('+Math.round(Math.PI*brush*brush)+' cells)':d.target==='point'?'one place':'one '+(d.target==='person'?'person':d.target==='animal'?'animal':'creature');
    const row=(k,v)=>'<span>'+k+'</span><b>'+v+'</b>';
    return'<div class="dvstats">'+row('Target',this.targetText(d).replace(' (the radius slider)',''))+row('Area',area)+row('Intensity',this.int[d.id]+' of '+d.intensity[0]+'–'+d.intensity[1])+row('Lasts',dur?Divine.span(dur*DAY):'at once')+
      row('Cost',cost+' energy'+(cost>Divine.energy?' <span class="warn">(not enough)</span>':''))+row('Rest after',Divine.span(cdl*DAY))+row('Ready',cd>0?'<span class="warn">in '+Divine.span(cd)+'</span>':cost>Divine.energy?'<span class="warn">when energy returns</span>':'<span class="ok">now</span>')+'</div>'},
  /* the record of one intervention, as a line in the list; opened, everything that came of it */
  item(R){const civ=Object.values(R.civs).filter(c=>c.witnesses||c.touched);const last=R.secondary.length?R.secondary[R.secondary.length-1].text:R.immediate[0]?R.immediate[0].text:'';
    const w=el('div','divrec'+(this.open===R.id?' open':''));const head=el('a',null,'<b>'+R.name+'</b> '+(R.done?'':'<span class="dim">(going on)</span> ')+'<span class="dim">'+R.year+'</span>');head.href='#';
    head.onclick=e=>{e.preventDefault();this.open=this.open===R.id?null:R.id;this.sig='';this.live()};const go=el('a','go','go');go.href='#';go.title='Fly there';go.onclick=e=>{e.preventDefault();this.go(R)};
    const top=el('div','row');top.append(head,go);w.append(top);
    if(this.open!==R.id){w.append(el('div','dim',last));return w}
    const lines=[...R.immediate.map(l=>l.text),...R.secondary.map(l=>l.text)];w.append(el('div','lines',lines.map(t=>'· '+t).join('<br>')));
    w.append(el('div','dim','Intensity '+R.intensity+(R.r?' · radius '+R.r:'')+' · cost '+R.cost+(R.entities.length?' · '+R.entities.length+' touched':'')+(civ.length?' · seen by '+civ.map(c=>'the '+c.name+' ('+(c.witnesses||0)+(c.touched?', '+c.touched+' touched':'')+')').join(', '):' · no people saw it')));return w},
  /* how each people sees the god (Phase 4.4) */
  seen(){const T=[...Folk.tribes.values()].filter(t=>t.members.size>0).sort((a,b)=>((b.percept||{}).known||0)-((a.percept||{}).known||0));const box=el('div','divlog');
    /* the prayers waiting for an answer */
    const PR=T.filter(t=>t.percept&&t.percept.prayer);if(PR.length){box.append(el('span','lb','Prayers to you ('+PR.length+')'));for(const t of PR){const pr=t.percept.prayer,w=el('div','divrec prayer'),go=el('a','go','go');go.href='#';go.onclick=e=>{e.preventDefault();cam.tx=t.camp.x*W.K;cam.ty=t.camp.y*W.K;cam.tz=Math.max(cam.tz,26/W.K)};
      const top=el('div','row');top.append(el('span',null,'<b>The '+t.name+'</b> pray '+pr.ask+(pr.by?' <span class="dim">(led by the seer '+pr.by+')</span>':'')),go);w.append(top,el('div','dim',(pr.k==='mercy'?'Answered if no blow falls on them in ':pr.k==='sickness'?'A healing near them answers it. Time left: ':'A gift near them, or the end of their need, answers it. Time left: ')+Divine.span(Math.max(0,pr.until-W.time))+'.'));box.append(w)}}
    box.append(el('span','lb','How the peoples see you'));
    for(const t of T.slice(0,10)){const P=t.percept||{known:0,good:0,bad:0,need:0,label:'unknown',ex:[],places:[]},K=PERCEPTS[P.label],bar=(v,c)=>'<span class="pbar"><i style="width:'+Math.round(Math.min(1,v)*100)+'%;background:'+c+'"></i></span>';
      const last=P.ex[P.ex.length-1],w=el('div','divrec');
      w.innerHTML='<div class="row"><span><b>The '+t.name+'</b> <span class="dim">'+t.camp.name+'</span></span><b style="color:'+K.col+'">'+K.name+'</b></div>'+
        '<div class="dim">known '+bar(P.known,'#c9b98a')+' gifts '+bar(P.good/4,'#e3c46a')+' blows '+bar(P.bad/4,'#e0735e')+' in need '+bar(P.need/4,'#8fd08a')+'</div>'+
        (()=>{const sr=P.seer&&Folk.byId.get(P.seer),nd=typeof Covenant!=='undefined'?Covenant.devotees(t).length:0,L=(P.laws||[]).map(x=>'<i>'+COV_LAWS[x.id].text.replace('The hidden power','It')+'</i>');
          return(L.length||sr||nd||P.answered||P.silence>=.5?'<div class="dim">'+(nd?nd+' of its own among them'+(sr&&!sr.dead?', the seer '+sr.name:'')+'. ':'')+(P.answered?P.answered+' prayer'+(P.answered>1?'s':'')+' answered. ':'')+(P.silence>=.5?'Unanswered prayers weigh on them. ':'')+(L.length?'Their laws: '+L.join(' '):'')+'</div>':'')})()+
        (typeof Creed!=='undefined'&&Creed.readLine(t)?'<div class="dim">How they read what befalls them: '+Creed.readLine(t)+'</div>':'')+'<div class="dim">'+K.text+(last?' Last: '+last.what.toLowerCase()+' ('+last.kind+(last.mis?(last.kind==='help'?', credited to you without your doing':', blamed on you'):'')+', '+last.when+').':'')+(P.places.length?' Places: '+P.places.map(q=>q.kind).join(', ')+'.':'')+'</div>';box.append(w)}
    return box},
  /* update only what changes */
  live(){const q=s=>document.getElementById(s);if(!q('divEn'))return;const E=Math.floor(Divine.energy);q('divEn').textContent=E+' / '+Divine.max;q('divEb').style.width=Math.round(Divine.energy/Divine.max*100)+'%';
    q('divEr').textContent=' +'+Divine.regen().toFixed(1)+' a day, from the worship of '+Math.round(Divine.worship())+' devout';
    for(const s of document.querySelectorAll('.divcd')){const cd=Divine.cooldown(s.dataset.id);s.textContent=cd>0?Divine.span(cd):'';
      /* the shade over a resting power goes round like a clock; one that costs more than there is pales */
      const D=DIVINE_POWERS[s.dataset.id],T_=s.parentNode;if(D&&T_.classList.contains('tile')){const o={r:brush,intensity:this.int[D.id]==null?D.intensity[2]:this.int[D.id]},all=(typeof D.cool==='function'?D.cool(o):D.cool)*DAY,w=T_.querySelector('.cdw'),c=Divine.cost(D,o),e=T_.querySelector('.cost');w.hidden=cd<=0;if(cd>0)w.style.setProperty('--cd',Math.min(1,cd/Math.max(1,all)).toFixed(3));if(e.textContent!==String(c))e.textContent=c;T_.classList.toggle('poor',c>Divine.energy)}}
    const d=DIVINE_POWERS[this.pow],m=q('divMeta');if(m&&d)m.innerHTML=this.meta(d);
    const L=Divine.log.slice(-6).reverse(),sig=L.map(R=>R.id+':'+R.done+':'+R.secondary.length).join(',')+'|'+this.open,box=q('divLog');
    if(box&&sig!==this.sig){this.sig=sig;box.innerHTML='';if(L.length){box.append(el('span','lb','Recent interventions'));for(const R of L)box.append(this.item(R))}}
    const sb=q('divSeen');if(sb){const sg=[...Folk.tribes.values()].map(t=>t.id+':'+(t.percept?t.percept.label+t.percept.ex.length+Math.round(t.percept.known*20)+(t.percept.prayer?'p'+Math.round((t.percept.prayer.until-W.time)/DAY*12):'')+((t.percept.laws||[]).length)+(t.percept.seer||'')+(typeof Covenant!=='undefined'?Covenant.devotees(t).length:''):'')).join(',');if(sg!==this.sg){this.sg=sg;sb.innerHTML='';sb.append(this.seen())}}},
};
divTab.render=pn=>{
  if(!W||!Folk.tribes){pn.append(el('div','dim','Make a world first.'));return}
  const U=DivineUI;U.sig='';
  const en=el('div','divE',Art.icon('Divine Powers')+'<span class="lb">Divine energy</span><span class="prog"><i id="divEb"></i></span><b id="divEn"></b><span class="dim" id="divEr"></span>');
  en.title='Divine energy refills each day. The more devout the peoples of the world, the faster.';pn.append(en);
  const cats=el('div','seg dvcats');const chip=(c,name,ic,n,tt,f)=>{const b=el('button','dvc-'+c+(c===U.cat?' on':''),ic+'<span>'+name+'</span>'+(n?' <span class="dim">'+n+'</span>':''));b.title=tt;b.onclick=f;cats.append(b)};
  for(const c of DIVINE_CATS){const n=U.view(c.id).length;chip(c.id,U.SHORT[c.id]||c.name,divIcon('cat_'+c.id,c.id),n,c.name+': '+(n?n+' power'+(n>1?'s':''):DIVINE_SOON[c.id]||''),()=>{U.cat=c.id;panel()});
    if(c.id==='ruin')chip('nature','Nature',Art.icon('Nature'),U.view('nature').length,'Nature: everything that works on the land, the weather and the beasts',()=>{U.cat='nature';panel()})}
  chip('events','Events',Art.icon('World Events'),0,'World events: what is happening in the world now, by itself or by your hand',()=>HUD.goTab('World Events'));pn.append(cats);
  const P=U.view(U.cat);if(!P.length)pn.append(el('div','dim',DIVINE_SOON[U.cat]||'Nothing here yet.'));const held=tool===U.tool&&P.includes(DIVINE_POWERS[U.pow]);
  const grid=el('div','dvgrid'+(held?' one':''));for(const d of P){const b=el('button','tile dvpow dvc-'+d.cat+(U.pow===d.id&&tool===U.tool?' on':''),divIcon(d.id,d.cat)+'<span>'+d.name+'</span><em class="cost" data-id="'+d.id+'"></em><i class="cdw" hidden></i><span class="dim divcd" data-id="'+d.id+'"></span>');b.title=d.desc;b.dataset.pow=d.id;b.onclick=()=>{U.gx=grid.scrollLeft;U.sel(d.id)};grid.append(b)}pn.append(grid);
  if(held){grid.scrollLeft=U.gx||0;const a=grid.querySelector('.on');if(a&&(a.offsetLeft-grid.offsetLeft<grid.scrollLeft||a.offsetLeft-grid.offsetLeft+a.offsetWidth>grid.scrollLeft+grid.clientWidth))grid.scrollLeft=a.offsetLeft-grid.offsetLeft-grid.clientWidth/2+41;grid.onwheel=e=>{if(!e.deltaX){e.preventDefault();grid.scrollLeft+=e.deltaY}}}
  const d=DIVINE_POWERS[U.pow];
  if(d&&P.includes(d)&&held){const cat=DIVINE_CATS.find(c=>c.id===d.cat),on=tool===U.tool;const card=el('div','dvcard dvc-'+d.cat+(on?' on':''));
    card.innerHTML='<div class="dvhead">'+divIcon(d.id,d.cat,'big')+'<div><b>'+d.name+'</b><span class="dim">'+cat.name+(on?' · in hand: tap the world':' · not in hand')+'</span></div></div><div class="dim">'+d.desc+'</div><div id="divMeta"></div>';pn.append(card);
    if(d.intensity[1]>d.intensity[0]){const s=el('input');s.type='range';s.min=d.intensity[0];s.max=d.intensity[1];s.step=1;s.value=U.int[d.id];const lb=el('span','lb','Intensity '+U.int[d.id]);s.oninput=()=>{U.int[d.id]=+s.value;lb.textContent='Intensity '+s.value;U.live()};pn.append(lb,s)}
    }
  /* what came of it, and how the peoples see it: folded away until wanted, so that the world stays in view */
  const fold=(k,ic,name,box)=>{const f=el('details','fold','<summary>'+Art.icon(ic)+name+'</summary>');f.open=!!U.fo[k];f.ontoggle=()=>{U.fo[k]=f.open};f.append(box);pn.append(f)};
  const box=el('div','divlog');box.id='divLog';fold('log','scroll','What you have done',box);
  const sb=el('div','divlog');sb.id='divSeen';fold('seen','eye','How the peoples see you',sb);U.sg='';
  U.live()};
/* live parts every half second while the tab is open; the pointer is followed for the preview and exact picking */
setInterval(()=>{if(tab==='Divine Powers'&&W)DivineUI.live()},500);
addEventListener('pointermove',e=>{DivineUI.mx=e.clientX;DivineUI.my=e.clientY},{passive:true});
addEventListener('pointerdown',e=>{DivineUI.mx=e.clientX;DivineUI.my=e.clientY},{capture:true,passive:true});

;
