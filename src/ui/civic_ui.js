/* ---- src/ui/civic_ui.js ---- */
'use strict';
/* ===== Urban services in the almanac (Phase 8.6) =====
   "Services of the towns": for each town what is served, how many are reached, what it costs and in what state it is; what is
   missing most. Lines in the panel of a house (what reaches it) and of a people; the lens "Well served". */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>',A=(k,s)=>{if(!Art.I[k])Art.I[k]=s};
 A('well',p('M12 26h24v15H12z','#a9a196')+p('M12 26q12-6 24 0-12 6-24 0z','#5fa7b8')+p('M13 12h3v14h-3zM32 12h3v14h-3z','#7a5230')+p('M8 13L24 4l16 9z','#b5523a')+'<path d="M24 13v11" stroke="#3b2212" stroke-width="1.800"/>'+p('M21 21h6l-1 5h-4z','#c08a4a',1.600));
 A('drop',p('M24 5q14 17 14 26a14 13 0 0 1-28 0q0-9 14-26z','#5fa7c8')+'<path d="M17 31q1 7 8 8" fill="none" stroke="#e8f6fb" stroke-width="2.600" stroke-linecap="round"/>');
 A('broom',p('M31 4l4 3-14 20-4-3z','#a5713f')+p('M14 23l11 7-7 13q-9 1-13-6z','#d8b45a')+'<path d="M9 38l8-10M14 41l7-11" stroke="#3b2212" stroke-width="1.600"/>');
 A('seal',p('M10 8h28v24H10z','#f0e0b6')+'<path d="M15 14h18M15 19h18M15 24h10" stroke="#7a5326" stroke-width="2"/>'+p('M31 26a7 7 0 1 1 0 14 7 7 0 0 1 0-14z','#b5402e'));
 A('bed',p('M5 14h4v24H5zM39 24h4v14h-4z','#7a5230')+p('M9 24h30v8H9z','#c9564a')+p('M10 18h11v6H10z','#f0e6cc'));A('stall',p('M8 20h32v20H8z','#c08a4a')+p('M5 10h38l-3 11q-4 3-7 0-4 3-8 0-4 3-8 0-4 3-8 0z','#d8573f'))}
Object.assign(CIVIC.water,{icon:'well'});CIVIC.waste.icon='broom';CIVIC.bath.icon='drop';CIVIC.office.icon='seal';CIVIC.inn.icon='bed';CIVIC.market.icon='stall';if(Art.I.lrn_book)CIVIC.school.icon='lrn_book';
Look.PAGE.services='well';
const CivicUI={
  f:0,n:0,esc(s){return Charts.esc(s)},ic(k){return Art.icon(Art.I[k]?k:'scroll')},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},
  T(){return Almanac.live().filter(t=>t.civ&&t.civ.S.water)},
  word(q){return q>.8?'well served':q>.62?'mostly served':q>.42?'served in parts':'left to themselves'},
  state(k){return k>.8?'in good order':k>.6?'worn':k>.45?'badly kept':'falling to ruin'},
  row(t,k){const D=CIVIC[k],s=t.civ.S[k],p=Math.round(s.c*100),own=Object.keys(D.B).length;return'<div class="civ-r"><span class="civ-i">'+this.ic(D.icon)+'</span><b>'+D.name+'</b>'+this.bar(s.c,D.col)+'<em>'+p+'%</em><div class="dim">'+(k==='store'?'room for '+Math.round(Supply.room(t))+', '+Math.round(Supply.held(t))+' in it':k==='school'?(s.cap?s.cap+' children learn outside the home':'nobody teaches'):k==='office'?(s.c>.3?'wardens at work':'nobody sees to it'):k==='inn'?(s.n?'there is an inn':'travellers sleep in barns'):!s.n&&k!=='water'?(k==='heal'&&t.shaman?'only the healer of the altar':k==='guard'&&(t.watch||[]).length?'only the night watch':'none'):!s.n?'from the river and the lake':s.n+(s.n===1?' place':' places')+', enough for '+Math.min(999,s.cap)+(k==='altar'?'':', '+this.state(s.k)))+'</div></div>'},
  card(t){const I=t.civ,x=el('div','cm-c'),K=Object.keys(I.S).sort((a,b)=>CIVIC[b].w-CIVIC[a].w),L=I.lo&&CIVIC[I.lo];
    x.innerHTML='<div class="sup-h">'+Art.icon(Look.PAGE.services,'big')+'<div><b>'+Almanac.link(t)+'</b><em>'+this.esc(t.camp.name)+', '+this.word(I.Q)+'</em></div></div>'+K.map(k=>this.row(t,k)).join('')+
      (L?this.line('Missing most',L.name.toLowerCase()+'. <span class="dim">What it does: '+L.does+'</span>'):'')+((t.era||1)>=3?this.line('Upkeep',(I.cost*8).toFixed(1)+' coin a year'+(I.cost?', <span class="dim">'+(I.F>.75?'paid':I.F>.5?'paid in part':'mostly unpaid')+'</span>':'')):this.line('Upkeep','<span class="dim">the people do it themselves</span>'))+
      (I.L.length?'<div class="mob-l">'+I.L.slice(-3).reverse().map(e=>'<div class="mob-s">'+this.ic(e.k==='bad'?'close':'hammer')+'<span>'+this.esc(e.x)+' <span class="dim">year '+Folk.year(e.at)+'</span></span></div>').join('')+'</div>':'');return x},
  page(B){if(Civic.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No people has settled for good yet. Services begin with the first well.'));return}const m=(k,f)=>{const A=T.filter(t=>t.civ.S[k]);return A.length?A.reduce((a,t)=>a+t.civ.S[k].c*t.members.size,0)/A.reduce((a,t)=>a+t.members.size,0):null},pc=v=>v==null?'none yet':Math.round(v*100)+'%',s=Civic.stats;
    Almanac.tiles(B,[['With clean water',pc(m('water')),'of the people in towns and villages'],['Drained and swept',pc(m('waste')),''],['Within reach of care',pc(m('heal')),s.nursed+' nursed so far'],['In sight of a guard',pc(m('guard')),'']]);
    const H=Civic.h;if(H.length>2)Charts.line(Almanac.cell(Almanac.grid(B)),{title:'Who is reached',note:'share of the people, mean of all settlements',series:[['water','Water'],['waste','Drains'],['heal','Care'],['guard','Guard']].map(([k,n])=>({name:n,pts:H.filter(h=>h[k]!=null).map(h=>[h.y,h[k]*100])})).filter(q=>q.pts.length>1),y:v=>Math.round(v)+'%',zero:1});
    Almanac.h(B,'Town by town','A service reaches only the houses around it, serves only as many as it has room for, and falls to ruin when no one pays.');const L=T.slice().sort((a,b)=>(b.id===this.f)-(a.id===this.f)||b.members.size-a.members.size),n=this.n||6,G=el('div','sup-g2');for(const t of L.slice(0,n))G.append(this.card(t));B.append(G);MobUI.more(B,n,L.length,()=>{this.n=n+6})},
  house(b){const t=Folk.tribes.get(b.tribe),I=t&&t.civ;if(Civic.off||!I||!I.S.water||!b.done)return'';let s='';if(SHELTER[b.kind].cat==='shelter'&&b.res&&b.res.length){const K=['water','waste','heal','bath','market','guard'].filter(k=>I.S[k]),y=K.filter(k=>Civic.at(b,k)),no=K.filter(k=>!Civic.at(b,k)),f=k=>CIVIC[k].name.toLowerCase();if(y.length)s+='<span>Within reach</span><b>'+y.map(f).join(', ')+'</b>';if(no.length)s+='<span>Out of reach</span><b class="dim">'+no.map(f).join(', ')+'</b>'}
    else{const k=CIV_K.find(k=>CIVIC[k].B[b.kind]);if(k&&CIVIC[k].B[b.kind][0]<1e4&&I.S[k])s+='<span>Serves</span><b><a data-civ="'+t.id+'">'+CIVIC[k].name.toLowerCase()+' for about '+Math.round(CIVIC[k].B[b.kind][0]*cl(1-(b.dmg||0))*(CIVIC[k].B[b.kind][2]?.5+.5*I.F:.95))+' people</a></b>'}return s},
  panel(t){const I=t.civ;if(Civic.off||!I||!I.S.water)return'';return'<span>Services</span><b><a data-civ="'+t.id+'">'+this.word(I.Q)+(I.lo?' <span class="dim">missing: '+CIVIC[I.lo].name.toLowerCase()+'</span>':'')+'</a></b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='towns')>=0?ALM_PAGES.findIndex(q=>q[0]==='towns')+1:ALM_PAGES.findIndex(q=>q[0]==='notable'),0,['services','Services of the towns','Life']);
Almanac.pg_services=function(B){CivicUI.page(B)};
{const H0=Urban.house;Urban.house=function(b){let r=H0.apply(this,arguments);try{r+=CivicUI.house(b)}catch(e){console.warn('CivicUI',e)}return r};
 const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=CivicUI.panel(t)}catch(e){console.warn('CivicUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-civ]');if(!a)return;CivicUI.f=+a.dataset.civ;Almanac.open('services')});
DV.on('worldReset',()=>{CivicUI.f=CivicUI.n=0});
{const Q=[[.8,'#3f9a55','well served'],[.62,'#8ab84a','mostly served'],[.42,'#e0b04a','in parts'],[0,'#c5533b','left to themselves']],q=t=>t.civ&&t.civ.S.water?t.civ.Q:0;LENSES.services={name:'Well served',icon:'<path d="M5 20V10h14v10zM8 10V5h8v5M3 20h18"/>',cat:1,tc:t=>Q.find(s=>q(t)>=s[0])[1],nm:t=>CivicUI.word(q(t)),text:'How well water, drains, care, markets and guards reach the people of each settlement.'};LENSES.services.legend=()=>Q.map(s=>[s[2],s[1]])}
{const s=el('style');s.textContent=`[data-civ]{cursor:pointer}.civ-r{display:grid;grid-template-columns:22px minmax(110px,1.200fr) 1.500fr 40px;gap:2px 9px;align-items:center;padding:5px 0;border-top:1px solid rgba(140,95,45,.22);font-size:13.500px}.civ-r .dim{grid-column:2/-1}.civ-r em{font-style:normal;font-weight:700;text-align:right}.civ-i .ic,.civ-i svg{width:20px;height:20px}`;document.head.append(s)}

;
