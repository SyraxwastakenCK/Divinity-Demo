/* ---- src/ui/life.js ---- */
'use strict';
const standPic=id=>{const q=SPECIES[id],b=q&&q.made?q.skin:id,a={desert_lizard:'lizard'}[b]||b;return asset(a+'_stand','assets/animals/'+a+'_stand.png')};   /* a species whose pictures carry a shorter name */
/* ===== Life tab, animal inspector (with follow mode) and the ecosystem dashboard ===== */
const lifeTab=DV.tabs.find(t=>t.id==='Life');delete lifeTab.sealed;
DV.addTool('Life',{id:'hand',label:'Inspect',hint:'Tap an animal to inspect it. Pick a species above, then Release to place it.',inspect:true});
DV.addTool('Life',{id:'release',label:'Release',hint:'Tap land to release the selected species (herds and packs arrive as a group).',click(c,r){
  const n=Eco.release(Eco.selSp,c[0]+.5,c[1]+.5,r>2?r:undefined);if(!n.length)$('#inf').textContent='That species cannot be released there: pick land outside the desert.'}});
DV.addTool('Life',{id:'remove',label:'Remove',hint:'Tap to remove animals under the brush.',click(c,r){Eco.removeAt(c,r)}});
lifeTab.render=pn=>{
  const grid=el('div','spgrid');
  const ids=[...Object.keys(SPECIES).slice(0,4),'fawn',...Object.keys(SPECIES).slice(4)];
  for(const id of ids){const sp=id==='fawn'?{name:'Doe and fawn',cls:'wild'}:SPECIES[id],b=el('button','sp'+(Eco.selSp===id?' on':''));
    const im=el('img');im.src=standPic(id);im.alt='';const n=id==='fawn'?0:Eco.list.reduce((k,q)=>k+(q.spId===id&&!q.dead?1:0),0);b.append(im,el('span',null,sp.name+(sp.cls==='domestic'?' *':'')),el('span','n',id==='fawn'?'':String(n)));
    b.title=sp.cls==='domestic'?'Farm animal: lives wild until a tribe tames it':'';
    b.onclick=()=>{Eco.selSp=id;[...grid.children].forEach(c=>c.classList.remove('on'));b.classList.add('on');if(!tool||tool.id!=='release'){tool=lifeTab.tools.find(t=>t.id==='release');panel();cv.style.cursor='crosshair'}};grid.append(b)}
  const pop=el('button','gold','Populate wildlife'),clr=el('button','chip','Remove all animals'),st=el('button','chip','Ecosystem stats');
  pop.onclick=()=>{Eco.populate();LifeUI.toast(Eco.list.length+' animals now live in this world.')};
  clr.onclick=()=>{for(const a of Eco.list)a.dead=1;Eco.list=[];Eco.byId.clear();Eco.groups.clear();Eco.corpses=[];LifeUI.close()};
  st.onclick=()=>LifeUI.toggleDash();
  pn.append(grid,pop,clr,st);
};

const LifeUI={
  t:0,prev:null,
  init(){
    const ani=el('div','g panel');ani.id='ani';ani.hidden=true;document.body.append(ani);
    const eco=el('div','g panel');eco.id='eco';eco.hidden=true;document.body.append(eco);
    const b=el('button','chip','Ecosystem');b.id='ecobtn';b.onclick=()=>this.toggleDash();$('#hud').append(b);
  },
  toast(t){$('#inf').textContent=t},
  open(a){if(typeof PeopleUI!=='undefined')PeopleUI.close();Eco.sel=a.id;this.render(true)},
  close(){Eco.sel=0;this.stopFollow();$('#ani').hidden=true},
  follow(a){if(!this.prev)this.prev={x:cam.tx,y:cam.ty,z:cam.tz};Eco.follow=a.id;cam.tz=Math.max(cam.tz,30/W.K);this.render(true)},
  stopFollow(){if(Eco.follow&&this.prev){cam.tx=this.prev.x;cam.ty=this.prev.y;cam.tz=this.prev.z}Eco.follow=0;this.prev=null},
  bar(v,col){return'<i class="bar"><i style="width:'+Math.round(cl(v)*100)+'%;background:'+col+'"></i></i>'},
  who(id){const a=Eco.byId.get(id);if(a)return'<a data-id="'+id+'">'+a.name+'</a>';const p=Eco.past.get(id);return p?p.name+' <span>(dead)</span>':'unknown'},
  /* what it knows, fears and carries with it (instinct.js, predation.js, encounters.js) */
  mind(a){let h='';const sp=a.sp,hum=a.hum||0;if(!sp.fly)h+='<span>Alertness</span>'+this.bar(Math.min(1,(a.aw||0)),'#ff9f5a');
    if(!a.owner&&Folk.list&&Folk.list.length&&!sp.fly)h+='<span>People</span><b>'+(a.man?'has killed '+a.man+' of them'+(a.nick?' ('+a.nick+')':''):hum<-.5?'terrified of them':hum<-.15?'shy of them':hum<.15?'wary, as any wild animal':hum<.5?'used to them':'not afraid of them')+'</b>';
    if(a.spId==='dog'){const t=Folk.tribes.get(a.owner);if(t)h+='<span>Belongs to</span><b>the '+t.name+'</b>'}
    if(!sp.hunts&&!a.owner){const f=Eco.fearAt('FP',a.x,a.y)+Eco.fearAt('FH',a.x,a.y);if(f>.3)h+='<span>This place</span><b>'+(f>1.2?'feared: many were killed here':'uneasy: there was a kill here')+'</b>'}
    if(a.hx){let t=0,k=0,best='',bv=0;for(const q in a.hx){t+=a.hx[q].t;k+=a.hx[q].k;if(a.hx[q].k>bv){bv=a.hx[q].k;best=q}}if(t)h+='<span>Hunts</span><b>'+k+' of '+t+' led to a kill'+(best?', mostly '+(SPECIES[best]?Social.pl(SPECIES[best].name.toLowerCase()):best):'')+'</b>'}
    if(a.lame>W.time)h+='<span>Injury</span><b style="color:#ff9f6a">lame for '+Divine.span(a.lame-W.time)+' more</b>';if(a.fat!=null&&!sp.fly&&!a.owner)h+='<span>Fat</span>'+this.bar(a.fat,'#d8c79a');if(a.cache)h+='<span>Cache</span><b>has meat buried nearby</b>';return h},
  render(force){
    const box=$('#ani'),a=Eco.byId.get(Eco.sel),p=Eco.past.get(Eco.sel);
    if(!a&&!p){box.hidden=true;return}box.hidden=false;
    if(!a){box.dataset.key='';box.innerHTML='<b>'+p.name+'</b> <span>'+SPECIES[p.spId].name+'</span><p>Died of '+p.cause+(p.killer?' (killed by a '+p.killer.toLowerCase()+')':'')+' at '+p.age.toFixed(1)+' years.</p><div class="row"><button class="chip" data-k="close">Back to the world</button></div>';this.wire(box);this.stopFollow();return}
    const sp=a.sp,yr=a.age,i=Eco.idx(a),kids=a.kids.filter(id=>Eco.byId.has(id)).length;
    const stage=Eco.juv(a)?(sp.juvenile?'Fawn (young deer)':'Young'):'Adult';
    const body='<b>'+a.name+'</b> <span>#'+a.id+'</span><div class="sub">'+sp.name+', '+(a.sex==='F'?'female':'male')+', '+stage+(sp.cls==='domestic'?', domestic':'')+'</div>'+
      '<div class="kv"><span>Age</span><b>'+yr.toFixed(1)+' of ~'+a.life.toFixed(1)+' years</b><span>Doing</span><b>'+(a.state==='eat'&&a.sp.eatLabel?a.sp.eatLabel:STATE_LABEL[a.state]||a.state)+'</b>'+
      '<span>Health</span>'+this.bar(a.hp,'#7fc46b')+'<span>Fed</span>'+this.bar(1-a.hunger,'#e0a04a')+'<span>Watered</span>'+this.bar(1-a.thirst,'#5aa8e0')+
      '<span>Energy</span>'+this.bar(a.energy,'#c9b4ff')+'<span>Stamina</span>'+this.bar(a.stamina,'#e6bb62')+
      '<span>Diet</span><b>'+sp.diet+'</b><span>Habitat</span><b>'+HAB[Env.hk[i]]+' (suits it '+Math.round(Eco.suit(sp,i)*100)+'%)</b>'+
      '<span>Group</span><b>'+(Eco.groupName(a)||'none')+'</b>'+(typeof Social!=='undefined'?'<span>Standing</span><b>'+Social.role(a)+(a.wins?', '+a.wins+' contests won':'')+'</b>':'')+
      '<span>Family</span><b>mother '+(a.mother?this.who(a.mother):'unknown')+', father '+(a.father?this.who(a.father):'unknown')+', '+kids+' living young, generation '+a.gen+'</b>'+
      ((a.bleed||0)>.02?'<span>Wounds</span><b style="color:#ff6a5a">bleeding'+(a.state==='down'?', collapsed':'')+'</b>':'')+(a.preg>0?'<span>Pregnant</span><b>'+Math.round(a.preg*8)+' days to go</b>':'')+(a.sick?'<span>Status</span><b>sick</b>':'')+this.mind(a)+'</div>'+
      '<div class="genes">'+GENES.map(k=>'<span>'+k+'</span><b>'+a.g[k].toFixed(2)+'</b>').join('')+'</div>';
    const key=a.id+':'+(Eco.follow===a.id);   // buttons are rebuilt only when they change, so clicks never land on a replaced node
    if(box.dataset.key!==key){box.dataset.key=key;box.innerHTML='<div class="body"></div><div class="row">'+(Eco.follow===a.id?'<button class="chip on" data-k="unfollow">Back to world view</button>':'<button class="gold" data-k="follow">Follow</button>')+'<button class="chip" data-k="close">Close</button></div>'}
    box.querySelector('.body').innerHTML=body;this.wire(box);
  },
  wire(box){box.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k,a=Eco.byId.get(Eco.sel);if(k==='follow'&&a)this.follow(a);if(k==='unfollow')this.stopFollow(),this.render();if(k==='close')this.close()});
    box.querySelectorAll('a[data-id]').forEach(l=>l.onclick=()=>{const a=Eco.byId.get(+l.dataset.id);if(a){Eco.sel=a.id;if(Eco.follow)Eco.follow=a.id;this.render()}})},
  toggleDash(){const d=$('#eco');d.hidden=!d.hidden;if(!d.hidden)this.dash()},
  spark(c,vals,col){const g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);if(vals.length<2)return;const mx=Math.max(1,...vals);g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();vals.forEach((v,k)=>{const x=k/(vals.length-1)*w,y=h-1-v/mx*(h-2);k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()},
  dash(){
    const d=$('#eco'),S=Eco.stats;if(!S)return;const by={};let hp=0,pred=0,prey=0;for(const a of Eco.list){by[a.spId]=(by[a.spId]||0)+1;hp+=a.hp;if(a.sp.hunts)pred++;else prey++}
    const H=S.hist,ext=Object.keys(S.ever).filter(id=>!by[id]).map(id=>SPECIES[id].name),cause=Object.entries(S.cause).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', ');
    const old=H.length>6?H[H.length-7].by:{};
    let rows='';for(const id of Object.keys(SPECIES)){if(!S.ever[id])continue;const n=by[id]||0,o=old[id]||0,tr=n>o?'up':n<o?'down':'flat';
      rows+='<tr><td><img src="'+standPic(id)+'" alt=""></td><td>'+SPECIES[id].name+'</td><td>'+n+'</td><td class="'+tr+'">'+(tr==='up'?'rising':tr==='down'?'falling':'steady')+'</td><td>'+(S.bornSp[id]||0)+' / '+(S.diedSp[id]||0)+'</td><td><canvas width="70" height="18" data-sp="'+id+'"></canvas></td></tr>'}
    const gene=k=>{let s=0;for(const a of Eco.list)s+=a.g[k];return Eco.list.length?(s/Eco.list.length).toFixed(3):'-'};
    if(!d.querySelector('.dbody')){d.innerHTML='<div class="row"><b>Ecosystem</b><span class="dwx"></span><button class="chip" data-k="x">Close</button></div><div class="dbody"></div>';d.querySelector('[data-k=x]').onclick=()=>{d.hidden=true}}
    d.querySelector('.dwx').textContent=SEASON_NAMES[seasonAt()]+', '+Env.weatherName(Eco.idx({x:cam.x/W.K,y:cam.y/W.K}));
    d.querySelector('.dbody').innerHTML=
      '<div class="kv"><span>Animals</span><b>'+Eco.list.length+'</b><span>Births / deaths</span><b>'+S.births+' / '+S.deaths+'</b><span>Predators : prey</span><b>'+pred+' : '+prey+(prey?' ('+(pred/prey*100).toFixed(1)+'%)':'')+'</b>'+
      '<span>Average health</span><b>'+(Eco.list.length?Math.round(hp/Eco.list.length*100):0)+'%</b><span>Vegetation</span><b>'+Math.round(Env.coverage()*100)+'% of capacity</b>'+
      '<span>Causes of death</span><b>'+(cause||'none yet')+'</b><span>Extinct here</span><b>'+(ext.join(', ')||'none')+'</b></div>'+
      '<canvas id="ecochart" width="320" height="120"></canvas><div class="legend"><i style="background:#3b2614"></i>all <i style="background:#4f9a35"></i>prey <i style="background:#cc4630"></i>predators <i style="background:#2f80bb"></i>vegetation</div>'+
      (typeof Social!=='undefined'&&Social.logs.length?'<div class="sub"><b>Animal life</b></div><div class="sub">'+Social.logs.slice(0,8).map(e=>'Day '+(Math.floor(e.t/DAY)+1)+': '+e.text).join('<br>')+'</div>':'')+
      '<table>'+rows+'</table><div class="sub">Average genes (1.00 = founders): '+GENES.map(k=>k+' '+gene(k)).join(', ')+'</div>';
    const c=d.querySelector('#ecochart'),g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);
    if(H.length>1){const mx=Math.max(...H.map(s=>s.n),1);
      const line=(f,col,m)=>{g.strokeStyle=col;g.lineWidth=2;g.beginPath();H.forEach((s,k)=>{const x=k/(H.length-1)*w,y=h-4-f(s)/m*(h-8);k?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()};
      line(s=>s.n,'#3b2614',mx);line(s=>s.prey,'#4f9a35',mx);line(s=>s.pred,'#cc4630',mx);line(s=>s.veg,'#2f80bb',1)}
    d.querySelectorAll('canvas[data-sp]').forEach(cv2=>this.spark(cv2,H.map(s=>s.by[cv2.dataset.sp]||0),'#b8791f'));
  },
  frame(dt){
    if(Eco.follow){const a=Eco.byId.get(Eco.follow);if(a){cam.tx=a.x*W.K;cam.ty=a.y*W.K}else{Eco.follow=0;this.prev=null}}
    this.t+=dt;if(this.t>.35){this.t=0;if(Eco.sel)this.render();if(!$('#eco').hidden&&(this.dt2=(this.dt2||0)+1)%4===0)this.dash()}
  }
};
DV.on('frame',dt=>LifeUI.frame(dt));

;
