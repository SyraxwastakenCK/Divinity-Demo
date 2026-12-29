/* ---- src/ui/mobility_ui.js ---- */
'use strict';
/* ===== Rise, fall and unrest in the almanac (Phase 8.2) =====
   "Rise & fall": how unequal each people is, how many stand higher or lower than they were born, which houses went up or down and why,
   titles, debts. "Unrest": who is angry about what, how hot it is, what was tried, what a ruler gave. All read from sim/mobility.js. */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.mob_steps=p('M4 43V34h10v-8h10v-8h10v-8h10v33z','#c99a5a')+p('M4 43v-9h40v9z','#a4713a')+p('M9 25l12-13-3-3 10-3-2 10-3-3-11 14z','#6f9a4a');
 Art.I.mob_unrest=p('M22 20h4v25h-4z','#8a5a30')+p('M14 7q0 8 4 12h12q4-4 4-12','none',3.500)+p('M23 5h2v15h-2z','#c9ced4')+p('M5 45q0-8 6-8t6 8z','#a8423c')+p('M31 45q0-8 6-8t6 8z','#4f86a8')+'<circle cx="11" cy="33" r="4" fill="#e2ab7a" stroke="#3b2212" stroke-width="2"/><circle cx="37" cy="33" r="4" fill="#d99b6a" stroke="#3b2212" stroke-width="2"/>'}
Look.PAGE.fortunes='mob_steps';Look.PAGE.unrest='mob_unrest';
const MOB_COL=['#b3321f','#cf6f26','#b98a22','#5b8a3c','#33603a'];
const MOB_STAGE=['quiet','murmurs','they sent someone','they stand before the door','open revolt'];
const MOB_LOG={petition:'quill',reform:'scroll',no:'close',protest:'mob_unrest',force:'helmet',revolt:'swords',won:'flag',lost:'chain'};
const MobUI={
  n:0,m:0,f:0,esc(s){return Charts.esc(s)},pc(v){return Math.round((v||0)*100)+'%'},line(n,h){return h?'<div class="sup-l"><i>'+n+'</i><span>'+h+'</span></div>':''},
  bar(v,c){return'<span class="sup-b"><i style="width:'+Math.round(cl(v)*100)+'%;background:'+c+'"></i></span>'},
  uneq(g){return g>.6?['a few have nearly everything','#b3321f']:g>.45?['very unequal','#cf6f26']:g>.3?['unequal','#b98a22']:g>.15?['not very unequal','#7f9a3c']:['nearly alike','#5b8a3c']},
  heat(h){return h>.6?['boiling','#8f1f14']:h>.43?['hot','#b3321f']:h>.29?['restless','#cf6f26']:h>.12?['murmuring','#b98a22']:['calm','#5b8a3c']},
  T(){return Almanac.live().filter(t=>t.mob&&t.soc&&t.soc.o)},
  who(id,n){return Folk.byId.get(id)?PeopleUI.who(id):this.esc(n||(Folk.past.get(id)||{}).name||'someone')},
  /* where people stand against where they were born: falling, the same, risen */
  move(m){if(!m)return'<span class="dim">too few grown people to tell</span>';const s=1-m.up-m.dn;return'<span class="mob-m" role="img" aria-label="'+this.pc(m.dn)+' came down, '+this.pc(s)+' stayed, '+this.pc(m.up)+' rose"><i style="flex:'+Math.max(.01,m.dn)+';background:#cf6f26"></i><i style="flex:'+Math.max(.01,s)+';background:#d9c69a"></i><i style="flex:'+Math.max(.01,m.up)+';background:#5b8a3c"></i></span><span class="mob-k"><span>&#9660; '+this.pc(m.dn)+' came down</span><span>'+this.pc(s)+' as born</span><span>&#9650; '+this.pc(m.up)+' rose</span></span>'},
  story(e){const u=e.b>e.a;return'<div class="mob-s"><b class="'+(u?'up':'dn')+'">'+(u?'&#9650;':'&#9660;')+'</b><span>The house of '+this.who(e.p,e.n)+' <span class="dim">'+MOB_BAND[e.a]+' &rarr; '+MOB_BAND[e.b]+', year '+Folk.year(e.at)+'</span><br><em>'+this.esc(e.why)+'</em></span></div>'},
  card(t){const M=t.mob,g=t.urb&&t.urb.gini||0,[w,c]=this.uneq(g),x=el('div','cm-c'),HH=Mobility.houses(t),d=HH.filter(h=>h.debt).length,sv=HH.filter(h=>h.srv).length,sh=HH.filter(h=>h.shop),N=Mobility.live(M),L=M.L.slice(-3).reverse();
    x.innerHTML='<div class="sup-h">'+Art.icon('mob_steps','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+w+' <span class="dim">&ndash; '+HH.length+' houses, '+SOC_ORDER[t.soc.o].name.toLowerCase()+'</span></em></div></div>'+
      this.line('Inequality',this.bar(g/.8,c)+' <span class="dim">the richest tenth of the houses hold '+this.pc(M.top)+'; '+this.pc(M.nd)+' have next to nothing</span>')+
      this.line('Since birth',this.move(M.m))+
      this.line('Birth',['counts for little here','matters somewhat for whom one marries and who gets an office','decides much: whom one marries, who gets an office'][Mobility.shut(t)<.3?0:Mobility.shut(t)<.6?1:2])+
      this.line('Titles',N.map(n=>'<b>'+this.esc(n.nm)+'</b> <span class="dim">since year '+Folk.year(n.at)+', '+this.esc(n.why)+'</span>').join('<br>'))+
      this.line('Debt',d?d+(d===1?' house owes':' houses owe')+' another'+(sv?', '+sv+(sv===1?' works':' work')+' it off':''):'')+
      this.line('Workshops',sh.length?sh.map(h=>this.who(h.head)+' <span class="dim">'+(h.shop.m.length?'with '+h.shop.m.length+(h.shop.m.length===1?' journeyman':' journeymen'):'alone for now')+'</span>').join('<br>'):'')+
      (L.length?'<div class="mob-l">'+L.map(e=>this.story(e)).join('')+'</div>':'');return x},
  chips(B,L,cur,f){const w=el('div','pol-f');for(const[k,n]of L){const b=el('button','chip'+(k===cur?' on':''),n);b.setAttribute('aria-pressed',k===cur);b.onclick=()=>{f(k);Almanac.render()};w.append(b)}B.append(w)},
  more(B,n,t,f){if(n<t){const b=el('button','chip','Show '+Math.min(6,t-n)+' more of '+(t-n));b.style.marginTop='8px';b.onclick=()=>{f();Almanac.render()};B.append(b)}},
  fortunes(B){if(Mobility.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No people has been looked at yet. Let a day pass.'));return}
    let n=0,u=0,d=0,s=0,sg=0,N=0;for(const t of T){const M=t.mob;if(M.m){n+=M.m.n;u+=M.m.n*M.m.up;d+=M.m.n*M.m.dn}if(t.urb&&t.urb.hh>2){s++;sg+=t.urb.gini||0}N+=Mobility.live(M).length}const top=T.filter(t=>t.urb&&t.urb.hh>4).sort((a,b)=>(b.urb.gini||0)-(a.urb.gini||0))[0];
    Almanac.tiles(B,[['Most unequal',top?this.esc(top.name):'no one',top?this.uneq(top.urb.gini)[0]:''],['Rose above their birth',n?this.pc(u/n):'&ndash;','of '+n+' grown people'],['Came down',n?this.pc(d/n):'&ndash;',''],['Noble houses',N,'outside the desert']]);
    const yr=new Map();for(const t of T)for(const g of t.mob.g){const e=yr.get(g[0])||[0,0,0,0];if(g[1]>0){e[0]++;e[1]+=g[1];e[2]+=g[3]}yr.set(g[0],e)}const P=[...yr].sort((a,b)=>a[0]-b[0]).filter(e=>e[1][0]);if(P.length>2){const g=Almanac.grid(B);Charts.line(Almanac.cell(g),{title:'Inequality, mean of all peoples',note:'0 all alike, 1 one house has all',series:[{name:'Inequality',pts:P.map(([y,e])=>[y,+(e[1]/e[0]).toFixed(3)])}],zero:1});Charts.line(Almanac.cell(g),{title:'Houses with next to nothing',series:[{name:'Needy houses',pts:P.map(([y,e])=>[y,+(e[2]/e[0]).toFixed(3)])}],y:v=>Math.round(v*100)+'%',zero:1})}
    Almanac.h(B,'People by people','A house stands by what its people do and by what it has. Each time it rises or falls the reason is written down.');const L=T.slice().sort((a,b)=>(b.id===this.f)-(a.id===this.f)||b.mob.L.length-a.mob.L.length||b.members.size-a.members.size),m=this.n||6,g=el('div','sup-g2');for(const t of L.slice(0,m))g.append(this.card(t));B.append(g);this.more(B,m,L.length,()=>{this.n=m+6})},
  /* ---------- unrest ---------- */
  ucard(t){const M=t.mob,U=M.U,[w,c]=this.heat(U.h),x=el('div','cm-c'),S=t.soc,A=Unrest.army(t).length,L=U.L.slice(-5).reverse(),R=M.R.slice(-3).reverse();
    x.innerHTML='<div class="sup-h">'+Art.icon(U.pr||U.fight?'mob_unrest':U.h>.29?'flame':'scale','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+(U.fight?'open revolt':U.pr?U.pr.L.length+' people stand before the ruler\'s door':U.env?this.who(U.env.id)+' is on the way to the ruler':w)+'</em></div></div>'+
      this.line('Heat',this.bar(U.h,c)+' <span class="dim">'+(U.v>U.h+.03?'rising':U.v<U.h-.03?'cooling':'steady')+'</span>')+
      this.line('Angry',U.h>.12&&U.k&&S.C[U.k]?this.esc(Society.name(t,U.k))+' <span class="dim">'+S.C[U.k].n+' people'+(U.why?': '+this.esc(U.why):'')+'</span>':'<span class="dim">No one in particular.</span>')+
      (U.h>.2?this.line('Unheard',U.no?'sent away '+(U.no===1?'once':U.no+' times'):'')+this.line('Against them',(A?A+' under arms':'no soldiers')+(U.fear>.12?' <span class="dim">and the memory of what was done to the last ones</span>':'')):'')+
      this.line('Granted',R.map(r=>this.esc(r.by?r.by+' '+r.x:r.x)+' <span class="dim">year '+Folk.year(r.at)+'</span>').join('<br>'))+
      (L.length?'<div class="mob-l">'+L.map(e=>'<div class="mob-s">'+Art.icon(MOB_LOG[e.k]||'scroll')+'<span>'+this.esc(e.x)+' <span class="dim">year '+Folk.year(e.at)+'</span></span></div>').join('')+'</div>':'');return x},
  unrest(B){if(Mobility.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T().filter(t=>t.mob.U);if(!T.length){B.append(el('div','dim','No people has been looked at yet. Let a day pass.'));return}const s=Mobility.stats,hot=T.filter(t=>t.mob.U.h>.29||t.mob.U.pr||t.mob.U.fight).length;
    Almanac.tiles(B,[['Restless peoples',hot,'of '+T.length],['Petitions',s.petition,s.reform+(s.reform===1?' reform':' reforms')+' came of it all'],['Protests',s.protest,'work laid down'],['Revolts',s.revolt,s.revolt?s.won+' won, '+s.lost+' put down':'none so far']]);
    Almanac.h(B,'Where it is hot','Want alone does not make a rising. It counts how much is missing and how long, how many it is, how much others have, and whether the ruler is loved, just or feared. Most of it ends with a word at the right time.');
    const L=T.filter(t=>t.mob.U.h>.12||t.mob.U.L.length).sort((a,b)=>(b.id===this.f)-(a.id===this.f)||!!b.mob.U.fight-!!a.mob.U.fight||!!b.mob.U.pr-!!a.mob.U.pr||b.mob.U.h-a.mob.U.h);if(!L.length){B.append(el('div','dim','It is calm everywhere.'));return}const m=this.m||6,g=el('div','sup-g2');for(const t of L.slice(0,m))g.append(this.ucard(t));B.append(g);this.more(B,m,L.length,()=>{this.m=m+6})},
  /* ---------- lines in the panels ---------- */
  person(p){if(Mobility.off||!p.brn||p.age<16||!SOC_CLASS[p.brn])return'';const t=Folk.tribes.get(p.tribe),h=Society.hh(p);if(!t||!t.soc)return'';let s='';const N=p.rank8&&t.mob&&Mobility.live(t.mob).find(n=>h&&n.id===h.id||n.hd===p.id||(n.kids||[]).includes(p.id));if(p.brn!==p.cl)s+='<span>Born</span><b>into a house '+({ruler:'that rules',noble:'of nobles',land:'with land of its own',elder:'of elders',official:'of officials',cleric:'of the altar',scholar:'of the pen',merchant:'of merchants',soldier:'of soldiers',craft:'of craftspeople',farmer:'of free farmers',peasant:'of tenant peasants',labour:'of labourers',kin:'like all the others',dependent:'of dependants',unfree:'that was not free'}[p.brn])+'</b>';
    if(N)s+='<span>Title</span><b><a data-mob="'+t.id+'">'+this.esc(N.nm)+'</a></b>';if(p.boss){const g=Mobility.houses(t).find(h=>h.id===p.boss);if(g)s+='<span>Hired by</span><b>'+PeopleUI.who(g.head)+'</b>'}if(h&&h.shop&&h.head===p.id)s+='<span>Workshop</span><b>'+(h.shop.m.length?h.shop.m.map(i=>PeopleUI.who(i)).join(', '):'no journeymen yet')+'</b>';
    if(h&&h.debt&&p.age>=16){const g=Mobility.houses(t).find(q=>q.id===h.debt.to);if(g)s+='<span>'+(h.srv?'Works off a debt':'In debt')+'</span><b>to '+PeopleUI.who(g.head)+'</b>'}return s},
  panel(t){const U=!Mobility.off&&t.mob&&t.mob.U;if(!U||U.h<.2&&!U.pr&&!U.fight)return'';return'<span>Mood below</span><b><a data-unrest="'+t.id+'">'+(U.fight?'open revolt':U.pr?'they stand before the ruler\'s door':this.heat(U.h)[0])+'</a>'+(U.why?' <span class="dim">'+this.esc(U.why)+'</span>':'')+'</b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='ranks')+1,0,['fortunes','Rise & fall','Life'],['unrest','Unrest & reform','Life']);
Almanac.pg_fortunes=function(B){MobUI.fortunes(B)};Almanac.pg_unrest=function(B){MobUI.unrest(B)};
LENSES.unrest={name:'Unrest',icon:'<path d="M12 21V10M8 3v4a4 4 0 0 0 8 0V3M12 3v7"/>',cat:1,tc:t=>t.mob&&t.mob.U?MobUI.heat(t.mob.U.h)[1]:'#b9ab8c',nm:t=>t.mob&&t.mob.U?MobUI.heat(t.mob.U.h)[0]:'not known yet',text:'How restless each people is.'};
LENSES.unrest.legend=()=>[['calm','#5b8a3c'],['murmuring','#b98a22'],['restless','#cf6f26'],['hot','#b3321f'],['boiling','#8f1f14']];
LENSES.wealth8={name:'Inequality',icon:'<path d="M4 20h4v-3H4zM10 20h4v-7h-4zM16 20h4V5h-4z"/>',cat:1,tc:t=>t.urb&&t.urb.hh>2?MobUI.uneq(t.urb.gini||0)[1]:'#b9ab8c',nm:t=>t.urb&&t.urb.hh>2?MobUI.uneq(t.urb.gini||0)[0]:'too few houses',text:'How unequally what a people owns is shared among its houses.'};
LENSES.wealth8.legend=()=>[['nearly alike','#5b8a3c'],['not very unequal','#7f9a3c'],['unequal','#b98a22'],['very unequal','#cf6f26'],['a few have nearly everything','#b3321f']];
{const C0=PeopleUI.close_;PeopleUI.close_=function(p){let h='';try{h=MobUI.person(p)}catch(e){console.warn('MobUI',e)}return h+C0.apply(this,arguments)};
 const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=MobUI.panel(t)}catch(e){console.warn('MobUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-mob],[data-unrest]');if(!a)return;MobUI.f=+(a.dataset.mob||a.dataset.unrest);Almanac.open(a.dataset.mob?'fortunes':'unrest')});
DV.on('worldReset',()=>{MobUI.n=MobUI.m=MobUI.f=0});
{const s=el('style');s.textContent=`[data-mob],[data-unrest]{cursor:pointer}.mob-m{display:flex;gap:2px;height:12px;margin:3px 0 2px}.mob-m i{border-radius:3px;border:1.500px solid #3b2212;min-width:3px}.mob-k{display:flex;flex-wrap:wrap;gap:1px 12px;font-size:12.500px;color:#6b4a26}.mob-l{border-top:1px solid rgba(140,95,45,.28);margin-top:7px;padding-top:5px}.mob-s{display:grid;grid-template-columns:22px 1fr;gap:6px;padding:3px 0;font-size:13.500px;line-height:1.300}.mob-s b.up{color:#3f6b28}.mob-s b.dn{color:#a8421c}.mob-s .ic,.mob-s svg{width:20px;height:20px}.mob-s em{color:#5c3d1e}`;document.head.append(s)}

