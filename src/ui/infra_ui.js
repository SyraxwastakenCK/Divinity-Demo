/* ---- src/ui/infra_ui.js ---- */
'use strict';
/* ===== What an army stands on, to be seen and read (Phase 6.5) =====
   In the panel of a people: the quarters and who has a bed, the grounds, the racks and what lies on them, the army granary, the towers,
   the forts, the roads. A panel for one tower or fort (click on it, or on its name). On the map: the beacon that burns, and in the view
   "Armies & war" a mark on every tower and fort in the colour of those who hold it. Everything is read from sim/infra.js. */
const InfraArt={
  /* where on the picture the fire of the beacon stands: share of the height above the foot */
  TOP:{lookout:.86,g_watch_tower:.85,g_signal_tower:.84,palisade_fort:.8,hill_fort:.93,g_border_outpost:.85,g_fort_outpost:.88},
  dress(){for(const s of Strategic.list)if(s.made&&s.post){const o=s.post,P=INFRA_WORKS[s.k][o.lv];if(P.art==='tower_beacon2'&&o.kind!==P.dry)o.kind=s.beacon>W.time?'tower_beacon2':'tower_lookout'}},
  fires(){const g=ctx,pc=W.K*cam.z*dpr;if(pc<3)return;for(const s of Strategic.list){if(!s.made||!(s.beacon>W.time)||!s.post||s.post.prog<1)continue;const o=s.post,X=Iso.sx(o.x,o.y),Y=Iso.sy(o.x,o.y);if(X<-200||X>cv.width+200||Y<-100||Y>cv.height+600)continue;if(o.kind==='tower_beacon2'){const G=Light.glowSprite('#ff8a30'),h=BuildArt.size(o,pc)[1],R=h*.5*(1+.06*Math.sin(vt*9+s.id));g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(G,X-R,Y-h*.88-R,R*2,R*2);g.restore();continue}
      const h=BuildArt.size(o,pc)[1];Flame.hearth(g,X,Y-h*(this.TOP[o.kind]||.85),Math.max(5,pc*.95),s.id*3+1,1)}},
  /* the light it throws into the night (lighting.js) */
  glows(pc){for(const s of Strategic.list){if(!s.made||!(s.beacon>W.time)||!s.post||s.post.prog<1)continue;const x=Iso.sx(s.post.x,s.post.y),y=Iso.sy(s.post.x,s.post.y)-pc*1.6,R=pc*5.5*(1+.05*Math.sin(vt*9+s.id));if(x<-R||y<-R||x>cv.width+R||y>cv.height+R)continue;ctx.drawImage(Light.glowSprite('#ff9040'),x-R,y-R,R*2,R*2)}},
  /* the roads of the army lie on the ground like the ways of a village (the same strips, trails.js): a cart track, or laid stone.
     A picture is painted for each when it comes into sight, and put away when it is gone from it */
  pics:new Map(),
  lines(t){const M=t.mil,o=[];if(!M)return o;for(const r of M.roads||[])if(r.pts)o.push([t.id+':'+Math.round(r.pts[0][0]*9)+':'+r.pts.length+':'+(r.s||0),r.pts,r.paved,r.pts.length]);if(M.road&&M.road.n>1)o.push([t.id+':now',M.road.pts,M.road.paved,M.road.n]);return o},
  key(t){const M=t.mil;return M&&(M.road||M.roads&&M.roads.length)?'~'+(M.roads||[]).reduce((a,r)=>a+1+(r.paved?9:0),0)+'.'+(M.road?M.road.n>>1:0):''},
  smooth(P){return P.map((q,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];return[(a[0]+2*q[0]+b[0])/4,(a[1]+2*q[1]+b[1])/4]})},
  roads(pc){if(!Folk.tribes||pc<7)return;const K=W.K,R=Ground.pass?Ground.R:Iso.view(4);for(const t of Folk.tribes.values())for(const[id,P,pv,n]of this.lines(t)){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}if(x1<R.x0-1||x0>R.x1+1||y1<R.y0-1||y0>R.y1+1)continue;
      const k=(n>>1)+'|'+pv;let q=this.pics.get(id);if(!q||q.k!==k){if(q&&q.p)q.p.cv.width=q.p.cv.height=0;const px=Trails.PX;try{Trails.PX=Math.min(px,LEAN?16:30);q={k,px:Trails.PX,p:Trails.paintNet(t,{lines:[{p:this.smooth(P.slice(0,n)),key:'mil'+id,mil:1,paved:pv,use:9}],cells:[]})}}finally{Trails.PX=px}this.pics.set(id,q)}q.u=rt;if(q.p){wt();ctx.globalAlpha=1;ctx.drawImage(q.p.cv,q.p.ax*K,q.p.ay*K,q.p.cv.width/q.px*K,q.p.cv.height/q.px*K)}}
    for(const[id,q]of this.pics)if(rt-q.u>30){if(q.p)q.p.cv.width=q.p.cv.height=0;this.pics.delete(id)}ctx.setTransform(1,0,0,1,0,0)},
  marks(){const g=ctx,d=dpr;g.save();g.setTransform(1,0,0,1,0,0);for(const s of Strategic.list){if(!s.made||!s.post)continue;const X=Iso.sx(s.x,s.y),Y=Iso.sy(s.x,s.y)-15*d;if(X<-20||Y<-20||X>cv.width+20||Y>cv.height+20)continue;const t=Folk.tribes.get(s.by),lit=s.beacon>W.time;g.globalAlpha=s.post.prog<1?.5:Infra.manned(s)?1:.7;MilUI.tower(g,X,Y,(s.k==='fort'?7:4.8)*d,lit?'#ff8a3a':t?t.color:'#cfc6b4')}g.restore()},
};
Object.assign(MilUI,{
  wLink(s){return'<a data-st="'+s.id+'">'+Strategic.title(s)+'</a>'},
  work(id){const s=Strategic.get(id);if(!s||s.road)return;LifeUI.close();PeopleUI.stopFollow();Folk.sel=0;Settle.sel=0;Sea.sel=0;Military.sel=['work',id];$('#hum').dataset.key='';this.render()},
  wPick(sx,sy){const pc=W.K*cam.z;if(pc<6)return null;let b=null,by=-1e9;for(const s of Strategic.list){const o=s.post;if(!s.made||!o)continue;const X=Iso.sx(o.x,o.y)/dpr,Y=Iso.sy(o.x,o.y)/dpr,z=BuildArt.size(o,pc),w=z[0]*.38;if(Math.abs(sx-X)<w&&sy<Y+pc*.6&&sy>Y-z[1]*.92&&Y>by){b=s;by=Y}}return b},
  renderWork(id){const box=$('#hum'),s=Strategic.list.find(s=>s.id===id);if(!s||!s.post){Military.sel=0;box.hidden=true;return}box.hidden=false;const o=s.post,P=INFRA_WORKS[s.k][o.lv],t=Folk.tribes.get(s.by),b=Folk.tribes.get(s.built),f=Folk.tribes.get(s.front),up=o.prog>=1,M=Infra.men(s),all=t?Military.atPost(t,s):[],R=t&&t.mil&&(t.mil.roads||[]).find(r=>r.s===s.id),gang=t&&t.mil&&t.mil.road&&t.mil.road.s===s.id?t.mil.road:null,lit=s.beacon>W.time;
    let h='<b>'+Strategic.title(s)+'</b><div class="sub">'+(up?P.name.replace(/^./,x=>x.toUpperCase()):'A '+P.name+' being built')+(lit?', <span style="color:#ff9f6a">the beacon burns</span>':'')+'</div><div class="kv"><span>Held by</span><b>'+(t?'<a data-t="'+t.id+'">'+t.name+'</a>':'nobody')+(b&&b!==t?' <span class="dim">built by the '+b.name+'</span>':'')+'</b>';
    if(!up)h+='<span>Work</span><b>'+this.bar(o.prog)+' '+this.pc(o.prog)+(t&&P.cost.stone&&(t.res.stone||0)<1.5?' <span class="dim">stone is short</span>':t&&(t.res.wood||0)<1.5?' <span class="dim">they cut the timber themselves</span>':'')+'</b>';
    h+='<span>'+(up?s.k==='fort'?'Garrison':'On watch':'At work')+'</span><b>'+(M.length?M.map(p=>PeopleUI.who(p.id)).join(', '):all.length?'<span class="dim">on their way</span>':'<span class="dim">nobody'+(up&&!Infra.manned(s)?', the place is empty':'')+'</span>')+'</b>';
    if(up)h+='<span>Bread</span><b>'+this.bar(cl(s.food/P.bread))+' '+s.food.toFixed(0)+' of '+P.bread+'</b><span>Condition</span><b>'+this.bar(s.cond)+' '+this.word(s.cond,['falling down','neglected','worn','good','sound'])+'</b><span>Sees</span><b>'+(STRAT_KINDS[s.k].sight+o.lv*2)+' steps around'+(Infra.manned(s)?'':', if somebody is there')+'</b>';
    if(f)h+='<span>Watches</span><b>the road of the <a data-t="'+f.id+'">'+f.name+'</a></b>';
    h+='<span>Road</span><b>'+(R?(R.paved?'paved':'cut')+', '+R.len+' steps to '+t.camp.name:gang?'being laid, '+gang.n+' of '+gang.pts.length+' steps':'<span class="dim">none, only a track</span>')+'</b>';
    if(s.lit||s.harried)h+='<span>So far</span><b>'+[s.lit?'the beacon was lit '+(s.lit===1?'once':s.lit+' times'):'',s.harried?'the garrison fell on passing enemies '+(s.harried===1?'once':s.harried+' times'):''].filter(Boolean).join(', ')+'</b>';
    h+='<span>Stands since</span><b>year '+Folk.year(s.since0||s.since)+'</b></div>';if(s.held&&s.held.length>1)h+='<div class="sec">Who held it</div><div class="kv" style="display:block">'+s.held.slice(-6).map(q=>'<div class="dim">Year '+Folk.year(q.at)+': the '+q.n+'</div>').join('')+'</div>';
    const key='wk'+id;if(box.dataset.key!==key){box.dataset.key=key;box.innerHTML='<div class="body"></div><div class="row"><button class="gold" data-mk="go">Show</button><button class="chip" data-k="close">Close</button></div>';box.querySelector('[data-mk=go]').onclick=()=>{const q=Strategic.get(id);if(q){cam.tx=q.x*W.K;cam.ty=q.y*W.K;cam.tz=Math.max(cam.tz,30/W.K)}}}
    const B=box.querySelector('.body');if(B._h!==h){B._h=h;B.innerHTML=h;PeopleUI.wire(box)}},
  /* the rows in the panel of a people */
  infra(t){const M=t.mil;if(!M)return'';const mine=Infra.mine(t),beds=Infra.beds(t),L=Military.soldiers(t),full=L.filter(p=>p.sol.full).length,n=Infra.stock(t),R=Infra.racks(t),cap=Infra.bread(t),S=Infra.sites(t),T=S.filter(s=>s.k==='tower'),F=S.filter(s=>s.k==='fort'),rd=(M.roads||[]).filter(r=>r.at0===t.camp.since),lk=b=>'<a data-b="'+b.id+'">'+SHELTER[b.kind].name+'</a>',st=s=>this.wLink(s)+' <span class="dim">'+(s.post.prog<1?'being built, '+this.pc(s.post.prog):(s.beacon>W.time?'the beacon burns, ':'')+(Infra.men(s).length?Infra.men(s).length+' there':Infra.manned(s)?'manned':'empty')+(s.food>=1?', bread '+s.food.toFixed(0):''))+'</span>';
    const q=mine.filter(b=>SHELTER[b.kind].beds),g=mine.filter(b=>/^(training_ground|armory_yard|archery_butts|riding_yard|stone_barracks)$/.test(b.kind)),a=mine.filter(b=>SHELTER[b.kind].racks>=26);if(!mine.length&&!S.length&&!rd.length&&!M.road&&!n)return'';
    let h='<div class="sec">Military infrastructure</div><div class="kv"><span>Quarters</span><b>'+(q.length?q.map(lk).join(', ')+' <span class="dim">'+(M.bedded||0)+' of '+beds+' beds taken</span>':full?'none, '+(full===1?'the one who serves':'the '+full+' who serve')+' full time live'+(full===1?'s':'')+' at home':'none')+'</b>';
    if(g.length)h+='<span>Training</span><b>'+g.map(lk).join(', ')+'</b>';h+='<span>Arms kept</span><b>'+(a.length?a.map(lk).join(', ')+' ':'')+n+' of '+R+' dry places'+(n>R?', <span style="color:#ff9f6a">the rest rusts</span>':'')+'</b>';
    if(cap)h+='<span>Army granary</span><b>'+this.bar(cl(((M.depot||{}).food||0)/cap))+' '+Math.round((M.depot||{}).food||0)+' of '+cap+' meals</b>';if(T.length)h+='<span>Watchtowers</span><b>'+T.map(s=>'<div>'+st(s)+'</div>').join('')+'</b>';if(F.length)h+='<span>Forts</span><b>'+F.map(s=>'<div>'+st(s)+'</div>').join('')+'</b>';
    if(rd.length||M.road)h+='<span>Roads</span><b>'+rd.map(r=>'<div>to '+(Strategic.get(r.s)?this.wLink(Strategic.get(r.s)):r.name)+' <span class="dim">'+(r.paved?'paved, ':'')+r.len+' steps</span></div>').join('')+(M.road?'<div>to '+M.road.name+' <span class="dim">being '+(M.road.paved?'paved':'laid')+', '+M.road.n+' of '+M.road.pts.length+' steps</span></div>':'')+'</b>';return h+'</div>'},
});
{const N0=Trails.drawNet;Trails.drawNet=function(pc,phase){if(phase==='ground')InfraArt.roads(pc);return N0.apply(this,arguments)};
 const S0=Trails.style;Trails.style=function(t,L){return L&&L.mil?{tex:L.paved?'stone':'track',w:L.paved?.8:.7,a:1}:S0.apply(this,arguments)};
 const A0=Trails.age;Trails.age=function(t,L){return L&&L.mil?1:A0.apply(this,arguments)};
 const K0=Trails.picKey;Trails.picKey=function(t){return K0.apply(this,arguments)+InfraArt.key(t)};
 DV.on('worldBuilt',()=>{InfraArt.pics.clear()});}
{const R0=MilUI.render;MilUI.render=function(){if(Military.sel&&Military.sel[0]==='work'){this.renderWork(Military.sel[1]);return}return R0.apply(this,arguments)};
 const P0=MilUI.panel;MilUI.panel=function(t){return P0.apply(this,arguments)+this.infra(t)};
 const W0=PeopleUI.wire;PeopleUI.wire=function(box){W0.apply(this,arguments);box.querySelectorAll('a[data-st]').forEach(l=>{const s=Strategic.get(+l.dataset.st);if(s&&s.made)l.onclick=()=>MilUI.work(s.id)})};
 const C0=Strategic.collect;Strategic.collect=function(){InfraArt.dress();return C0.apply(this,arguments)};
 const D0=Strategic.draw;Strategic.draw=function(pc){InfraArt.fires();if(Lens.on==='arms'&&!document.body.classList.contains('noui'))InfraArt.marks();return D0.apply(this,arguments)};
 LENSES.arms.text+=' A small tower with its colour: a watchtower or a fort and who holds it, orange while its beacon burns.'}
