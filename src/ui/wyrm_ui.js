'use strict';
/* ===== The dragon's own panel: what it is doing, what it is like, and how it stands with each people (src/sim/wyrm.js) =====
   Tap the dragon to open it. The peoples' panels say the same from their side. */
const WyrmUI={
  id:0,t:0,COL:['#3f7d3a','#9a7a1e','#b8581c','#a82a1c'],
  pick(sx,sy){if(!W||!Folk.tribes||typeof TitanArt==='undefined')return null;const T=TitanArt.pick(sx,sy,W.K*cam.z*dpr);return T&&T.k==='dragon'?T:null},
  box(){let d=$('#wyr');if(!d){d=el('div','g panel');d.id='wyr';d.hidden=true;document.body.append(d);Look.watch(d)}return d},
  open(T){this.id=T.id;this.key='';this.render()},
  close(){this.id=0;const d=$('#wyr');if(d)d.hidden=true},
  T(){return Titans.list.find(T=>T.id===this.id)},
  rows(T){return[...Folk.tribes.values()].filter(t=>T.seen[t.id]&&Wyrm.reach(T,t)).map(t=>({t,s:Wyrm.stand(T,t),w:Wyrm.anger(T,t)})).sort((a,b)=>b.s[1]-a.s[1]||b.w-a.w).slice(0,8)},
  render(){const T=this.T(),d=this.box();if(!T||T.gone){this.close();return}d.hidden=false;const bar=LifeUI.bar,R=this.rows(T);
    const body='<b>'+esc(T.name)+'</b><div class="sub">Dragon, '+Wyrm.temper(T)+'</div><div class="kv"><span>Doing</span><b>'+esc(Wyrm.doing(T))+'</b><span>Health</span>'+bar(T.hp/TITANS.dragon.max,'#7fc46b')+'<span>Fed</span>'+bar(1-T.hunger,'#e0a04a')+'<span>Hoard</span><b>'+Math.round(T.gold)+' gold'+(Relics.list.some(r=>r.own.k==='beast'&&r.own.id===T.id)?', and '+Relics.list.filter(r=>r.own.k==='beast'&&r.own.id===T.id).map(r=>esc(r.name)).slice(0,3).join(', '):'')+'</b><span>Its way</span><b>hunts wild beasts when it is hungry; burns only those who anger it and do not make it good</b></div><div class="sec">How it stands with them</div>'+
      (R.length?'<div class="kv">'+R.map(({t,s,w})=>'<span>'+esc(t.name)+'</span><b><i style="font-style:normal;color:'+this.COL[s[1]]+'">'+esc(s[0])+'</i>'+(w>.03?bar(Math.min(1,w/1.4),'#c8402a'):'')+'</b>').join('')+'</div>':'<div class="dim">No people has seen it yet.</div>');
    if(!d.querySelector('.body')){d.innerHTML='<div class="body"></div><div class="row"><button class="gold" data-w="go">Show me</button><button class="chip" data-w="x">Close</button></div>';d.querySelector('[data-w=x]').onclick=()=>this.close();d.querySelector('[data-w=go]').onclick=()=>{const T=this.T();if(T){cam.tx=T.x*W.K;cam.ty=T.y*W.K;cam.tz=Math.max(cam.tz,30/W.K)}}}
    if(this.key!==body){this.key=body;d.querySelector('.body').innerHTML=body}},
  tribe(t){if(typeof Titans==='undefined')return'';let h='';for(const T of Titans.live('dragon')){if(!T.seen[t.id]||!Wyrm.reach(T,t))continue;const s=Wyrm.stand(T,t),P=Appease.P[t.id];h+='<span>'+esc(T.name)+'</span><b><i style="font-style:normal;color:'+this.COL[s[1]]+'">'+esc(s[0])+'</i>'+(P&&P.b===T.id?'. <span>They '+esc(APPEASE[P.k].does(t,T))+'</span>':'')+'</b>'}return h?'<div class="sec">The dragon</div><div class="kv">'+h+'</div>':''},
};
DV.on('frame',dt=>{if(WyrmUI.id&&(WyrmUI.t+=dt)>.5){WyrmUI.t=0;WyrmUI.render()}});
DV.on('worldReset',()=>WyrmUI.close());
{const F=PeopleUI.faith;PeopleUI.faith=function(t){return F.apply(this,arguments)+WyrmUI.tribe(t)};
 const s=el('style');s.textContent='#wyr{left:8px;width:min(340px,calc(100vw - 20px))}@media(max-width:760px){#wyr{left:5px;right:5px;width:auto}}';document.head.append(s)}
/* the narrator, and a word to the god */
Object.assign(SAGA_AT,{dragon_warns:SAGA_AT.dragon_seen,dragon_calmed:SAGA_AT.dragon_seen});
SAGA_MOOD.dark+=' dragon_warns dragon_theft';
DV.on('dragonWarns',(T,t,q)=>{Saga.cue('dragon_warns',{who:T.name+' over '+t.camp.name,x:t.camp.x,y:t.camp.y,t:t.id});HUD.toast(T.name+' warns the '+t.name,'Because '+WYRM_WHY[q].sum+'. It will wait '+Divine.span(Wyrm.grace(T))+' for them to make it good.',{cls:'bad',icon:'alert',long:1,go:[T.x,T.y]})});
DV.on('dragonCalmed',(T,t)=>Saga.cue('dragon_calmed',{who:T.name+' and the '+t.name,x:T.x,y:T.y,t:t.id}));
DV.on('dragonTheft',(T,t,p)=>Saga.cue('dragon_theft',{who:p.name+' of the '+t.name,x:T.lair.x,y:T.lair.y,t:t.id}));
DV.on('dragonPeace',(T,t)=>Saga.cue('dragon_peace',{who:'The '+t.name+' and '+T.name,x:t.camp.x,y:t.camp.y,t:t.id}));
