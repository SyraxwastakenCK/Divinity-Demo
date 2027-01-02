/* ---- src/ui/siren_ui.js ---- */
'use strict';
/* ===== The siren's panel, what stands of her in the other panels, the power that calls her, the narrator =====
   The god sees what she is. In the panels of the peoples there is only what they say. */
const SirenUI={
  id:0,t:0,
  DO:{rest:'rests in the deep',swim:'swims',lurk:'lies in wait by the rocks',song:'sings to a ship',serenade:'sings to a harbour',rush:'swims towards those in the water',lunge:'strikes at a ship',grab:'has taken hold of somebody',drag:'goes down with somebody',carry:'carries somebody to the shore',flee:'flees to her own waters',called:'sings where you called her'},
  box(){let d=$('#sirp');if(!d){d=el('div','g panel');d.id='sirp';d.hidden=true;document.body.append(d);Look.watch(d)}return d},
  open(S){this.id=S.id;this.key='';this.render()},close(){this.id=0;const d=$('#sirp');if(d)d.hidden=true},
  render(){const S=Sirens.get(this.id),d=this.box();if(!S){this.close();return}d.hidden=false;const N=Sirens.nat(S),bar=LifeUI.bar,s=S.tgt&&Sea.get(S.tgt),L=Sirens.log.slice(-6).reverse();
    const body='<b>'+esc(S.name)+'</b><div class="sub">Siren, '+N.name+'</div><div class="sub">'+(SIREN_HUES[S.k][S.v||0]||SIREN_HUES[S.k][0]).n+'</div><div class="kv"><span>Doing</span><b>'+this.DO[S.st]+(s&&S.st==='song'?': the '+esc(s.name):'')+'</b><span>Health</span>'+bar(S.hp,'#7fc46b')+(S.nat==='hunter'?'<span>Hunger</span>'+bar(Math.min(1,S.hun),'#e0a04a'):'')+'<span>Her song</span>'+bar(S.song,'#b48ae0')+'<span>What she is</span><b class="secret">'+N.txt+'</b><span>Taken</span><b class="secret">'+(S.won||'nobody yet')+'</b>'+(S.gift?'<span>Carried to the shore</span><b class="secret">'+S.gift+'</b>':'')+'<span>What people say</span><b>'+MythUI.told('siren')+'</b></div>'+(L.length?'<div class="sec">What happened at sea</div><div class="sub secret">No people knows this for certain.</div><div class="kv">'+L.map(q=>'<span>'+esc(q.when)+'</span><b class="secret">'+esc(q.text)+'</b>').join('')+'</div>':'');
    if(!d.querySelector('.body')){d.innerHTML='<div class="body"></div><div class="row"><button class="gold" data-w="go">Show me</button><button class="chip" data-w="x">Close</button></div>';d.querySelector('[data-w=x]').onclick=()=>this.close();d.querySelector('[data-w=go]').onclick=()=>{const S=Sirens.get(this.id);if(S){cam.tx=S.x*W.K;cam.ty=S.y*W.K;cam.tz=Math.max(cam.tz,34/W.K)}}}
    if(this.key!==body){this.key=body;d.querySelector('.body').innerHTML=body}},
  LEVEL(v){return v>.75?'holy to nearly all of them':v>.5?'many pray to it':v>.34?'it has its altar':v>.2?'some leave it gifts':'hardly anybody honours it'},
  tribe(t){const e=Myth.of(t,'siren');if(!e&&!t.sirT)return'';let h='';if((t.sir||0)>.04)h+='<span>How they honour it</span><b>'+this.LEVEL(t.sir)+'</b>';if(t.sirV&&t.sirV.n)h+='<span>Voyages with a gift</span><b>'+t.sirV.n+(t.sirV.n>1?' voyages':' voyage')+', '+t.sirV.bad+' lost'+((t.sir||0)>.45?'. <span>They hold that the gifts keep their ships safe</span>':'')+'</b>';if((t.sirF||0)>.08)h+='<span>Fear of the sea</span><b>'+(t.sirF>.5?'great: few will sail':t.sirF>.25?'many stay ashore':'some stay ashore')+'</b>';if(t.sirX&&t.sirX.length)h+='<span>Waters they sail round</span><b>'+t.sirX.length+'</b>';if((t.sirKn||0)>.1)h+='<span>What they have learned</span><b>'+(t.sirKn>.5?'they stop their ears with wax, and tie the men':t.sirKn>.25?'the old sailors know what to do':'somebody has heard what to do')+'</b>';
    if(t.sirT&&t.sirT.length)h+='<span>What sailors tell</span><b>'+t.sirT.slice(-3).reverse().map(q=>esc(SirenLore.TALES[q.id](q.n))).join('<br>')+'</b>';return h?'<div class="sec">The Voice in the Sea</div><div class="kv">'+h+'</div>':''},
  person(p){if(!p.scar&&!(p.sng>.2)&&!p.sirK)return'';let h='';if(p.sng>.2)h+='<span>The song</span><b class="secret">'+(p.sng>1?'has lost all will':p.sng>.8?'is beside themselves':p.sng>.5?'hears nothing else any more':'listens')+'</b>';if(p.scar)h+='<span>Since that voyage</span><b>'+Sirens.SCAR[p.scar.k]+'</b>';else if(p.sirK>.4)h+='<span>Since that voyage</span><b>knows a voice at sea, and how to keep from it</b>';return h},
};
DV.on('frame',dt=>{if(SirenUI.id&&(SirenUI.t+=dt)>.5){SirenUI.t=0;SirenUI.render()}});
DV.on('worldReset',()=>SirenUI.close());
{const s=el('style');s.textContent='#sirp{left:8px;width:min(340px,calc(100vw - 20px))}@media(max-width:760px){#sirp{left:5px;right:5px;width:auto}}';document.head.append(s);
 /* a tap on her */
 const up=cv.onpointerup;const f=function(e){if(e.type==='pointerup'&&e.button===0&&P.size===1&&P.has(e.pointerId)&&!paint&&moved<8){const S=SirenArt.pick(e.clientX,e.clientY);if(S&&!PeopleArt.pick(e.clientX,e.clientY)){P.delete(e.pointerId);pinch=0;PeopleUI.close();LifeUI.close();WyrmUI.close();SirenUI.open(S);return}SirenUI.close()}return up.call(this,e)};cv.onpointerup=f;cv.onpointercancel=f;
 const T=SeaArt.pick;SeaArt.pick=function(x,y){const S=SirenArt.pick(x,y);if(S&&!T.call(this,x,y))return Object.assign(Object.create(null),{sirenTip:S});return T.call(this,x,y)};
 const TI=Sea.tip;Sea.tip=function(s){if(s&&s.sirenTip){const S=s.sirenTip;return'<b>'+S.name+'</b> <span>siren</span><br>'+SirenUI.DO[S.st]}return TI.apply(this,arguments)};
 const SH=PeopleUI.ship;PeopleUI.ship=function(s){if(s&&s.sirenTip){SirenUI.open(s.sirenTip);return}return SH.apply(this,arguments)};
 const F=PeopleUI.faith;PeopleUI.faith=function(t){return F.apply(this,arguments)+SirenUI.tribe(t)};
 const B=Beyond.person;Beyond.person=function(p){return B.apply(this,arguments)+SirenUI.person(p)}}
/* ---------- the god may call one ---------- */
Divine.add({id:'siren',cat:'ruin',name:'Wake the siren',icon:'wave',target:'point',radius:false,intensity:[1,1,1],dom:'water',awe:.8,
  desc:'The siren nearest to this place in the sea comes up there and sings until the next day. In a world without one, one wakes. No people will ever know for certain what it was.',
  dur:.7,cost:o=>12,cool:.5,
  validate(T){return Sirens.seaAt(T.x+.5,T.y+.5)&&Sea.rim(T.x+.5,T.y+.5)>Sea.EDGE()?null:'She can only be called in the sea, away from the edge of the world.'},
  apply(R,o,T){const x=T.x+.5,y=T.y+.5;let S=Sirens.list.filter(s=>!/^(grab|drag|carry)$/.test(s.st)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(!S){S=Sirens.raise(['hunter','guardian','curious'][Math.random()*3|0],{x,y});if(!S)return{dur:.1}}const p=Sirens.free(x,y,4)||[x,y];S.x=p[0];S.y=p[1];S.sink=1;S.hun=Math.max(S.hun,.7);S.wary=0;Sirens.become(S,'called',{gx:p[0],gy:p[1],tgt:0});Divine.note(R,S.name+' came up from the deep, and began to sing.',true);return{dur:.7,sid:S.id}},
  end(E,R){}});
if(typeof DIVINE_NATURE!=='undefined')DIVINE_NATURE.siren={kind:'sign',u:.8};
/* ---------- what the narrator says ---------- */
{const on=S=>()=>Sirens.list.includes(S)?{x:S.x,y:S.y}:null;SAGA_MOOD.dark+=' sir_song sir_takes sir_wreck sir_took sir_leap sir_moves';
 for(const k of'sir_song sir_far sir_guard sir_lets sir_takes sir_leap sir_hurt sir_took sir_wreck sir_moves sir_shore sir_called'.split(' '))WATCH_OF[k]='person';
 DV.on('sirenSings',(S,s)=>{const t=Folk.tribes.get(s.tribe);Saga.cue(S.nat==='guardian'?'sir_guard':'sir_song',{who:'The '+s.name+(t?' of the '+t.name:''),x:s.x,y:s.y,t:t?t.id:0,on:on(S)})});
 DV.on('sirenTakes',(S,s)=>Saga.cue('sir_takes',{who:'The '+s.name,x:s.x,y:s.y,t:s.tribe,on:()=>s.dead?null:s}));
 DV.on('sirenDefied',(S,s,p)=>Saga.cue('sir_defied',{who:p.name+' of the '+s.name,x:s.x,y:s.y,t:s.tribe,on:()=>s.dead?null:s}));
 DV.on('sirenTook',(S,p)=>Saga.cue('sir_took',{who:p.name,x:S.x,y:S.y,t:p.tribe,on:on(S)}));
 DV.on('sirenOver',(S,s,m)=>{const o={who:'The '+s.name,x:s.x,y:s.y,t:s.tribe};if(s.st==='sink')Saga.cue('sir_wreck',o);else if(S&&S.nat==='guardian'&&!m.gone&&!m.q)Saga.cue('sir_lets',{...o,on:()=>s.dead?null:s})});
 DV.on('sirenHeard',(S,s,p)=>Saga.cue('sir_far',{who:p.name+' of the '+s.name,x:s.x,y:s.y,t:s.tribe,on:()=>s.dead?null:s}));
 DV.on('sirenLeapt',(p,s)=>p.sex!=='F'&&Saga.cue('sir_leap',{who:p.name+' of the '+s.name,x:p.x,y:p.y,t:p.tribe,on:()=>p.dead?null:p}));
 DV.on('sirenHurt',(S,s)=>Saga.cue('sir_hurt',{who:'The '+s.name,x:S.x,y:S.y,t:s.tribe,on:on(S)}));
 DV.on('sirenLeaves',S=>Saga.cue('sir_moves',{who:S.name,x:S.x,y:S.y,on:on(S)}));
 DV.on('sirenShore',S=>Saga.cue('sir_shore',{who:S.name,x:S.x,y:S.y,on:on(S)}));
 DV.on('sirenCalled',p=>p.sex!=='F'&&Saga.cue('sir_called',{who:p.name,x:p.x,y:p.y,t:p.tribe,on:()=>p.dead?null:p}));
 Saga.rules.unshift([/can say what the Voice in the Sea is/,'sir_first'],[/they set an altar by the sea/,'sir_altar'],[/they built a house for the Voice/,'sir_temple'],[/^The old tale of the Voice in the Sea was told again/,'sir_old'],[/kept the Night of the Song/,'sir_night'],[/lay alive on the shore\. Nobody can say how he/,'sir_gift'],[/say that they were given to the Voice/,'sir_given'])}
