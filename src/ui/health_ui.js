/* ---- src/ui/health_ui.js ---- */
'use strict';
/* ===== Public health in the almanac (Phase 8.8): from sim/health.js and sim/plague.js ===== */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.hlt_leaf=p('M10 40Q6 14 40 6q4 32-22 32z','#6aa84f')+'<path d="M9 43Q20 26 34 13M18 31l-2-9M24 25l10 0" fill="none" stroke="#2f5a26" stroke-width="2.200" stroke-linecap="round"/>'}
Look.PAGE.health='hlt_leaf';
const HealthUI={
  f:0,n:0,esc(s){return Charts.esc(s)},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},
  T(){return Almanac.live().filter(t=>t.hlt&&t.hlt.lo!=null)},
  col(v){return v>.72?'#3f9a55':v>.56?'#8ab84a':v>.42?'#e0a04a':'#c5533b'},word(v){return v>.72?'a healthy place':v>.56?'healthy enough':v>.42?'an unhealthy place':'people fall ill all the time'},
  know(k){return k<.06?'knows next to nothing about healing':k<.18?'knows a few herbs':k<.34?'knows herbs, bones and fevers':k<.55?'has healers who learn from each other':'has physicians'},
  card(t){const I=t.hlt,x=el('div','cm-c'),a=Health.span(t),O=Plague.in(t),kd=I.D.filter(d=>d[0]<14).length,N=Object.keys(I.N).filter(k=>HLT_CAUSE[k]).sort((a,b)=>I.N[b]-I.N[a]).slice(0,4),R=Object.keys(I.R).filter(k=>I.R[k]>.15);
    x.innerHTML='<div class="sup-h">'+Art.icon('hlt_leaf','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+this.esc(t.camp.name)+', '+this.word(I.v)+'</em></div></div>'+(O?'<div class="chip">'+cap(O.name)+': '+(O.now[t.id]||0)+' lie ill, '+(O.dead[t.id]||0)+' dead</div>':'')+
      '<div class="hlt-g">'+Object.keys(HLT_SIDE).map(k=>'<span>'+HLT_SIDE[k]+'</span>'+this.bar(I.S[k],this.col(I.S[k]))).join('')+'</div>'+
      (I.lo?this.line('Weakest',HLT_SIDE[I.lo].toLowerCase()):'')+this.line('Healing','The people '+this.know(I.K)+(I.sick?', '+I.sick+(I.sick===1?' lies ill now':' lie ill now'):''))+
      (R.length?this.line('Remedies',R.map(k=>(PLAGUE_KINDS[k]?PLAGUE_KINDS[k].name:k)+' <span class="dim">'+HLT_REM[k]+'</span>').join('<br>')):'')+
      this.line('A life',a?'those who grow up reach '+Math.round(a)+' years on average'+(kd?', <span class="dim">'+kd+' of the last '+I.D.length+' dead were children</span>':''):'<span class="dim">too few have died to say</span>')+(N.length?this.line('They died of',N.map(k=>HLT_CAUSE[k]+' '+I.N[k]).join(', ')):'')+
      (I.L.length?'<div class="mob-l">'+I.L.slice(-3).reverse().map(e=>'<div class="mob-s">'+Art.icon('hlt_leaf')+'<span>'+this.esc(e.x)+' <span class="dim">year '+Folk.year(e.at)+'</span></span></div>').join('')+'</div>':'');return x},
  page(B){if(Health.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No people has been looked at yet. Let a day pass.'));return}const n=T.reduce((a,t)=>a+t.members.size,0),v=T.reduce((a,t)=>a+t.hlt.v*t.members.size,0)/n,sk=T.reduce((a,t)=>a+(t.hlt.sick||0),0),D=[];for(const t of T)for(const d of t.hlt.D)if(d[0]>=14)D.push(d[0]);const N={};for(const t of T)for(const k in t.hlt.N)N[k]=(N[k]||0)+t.hlt.N[k];const w=Object.keys(N).sort((a,b)=>N[b]-N[a])[0];
    Almanac.tiles(B,[['On the whole',this.word(v),''],['Ill now',sk,Math.round(sk/n*100)+'% of the people'],['Who grows up reaches',D.length>8?Math.round(D.reduce((a,b)=>a+b,0)/D.length)+' years':'&ndash;','mean of the latest deaths'],['Most die of',w?HLT_CAUSE[w]:'&ndash;',Health.stats.found+' remedies found']]);
    const H=Health.h;if(H.length>2){const G=Almanac.grid(B);const A=H.filter(h=>h.a);if(A.length>1)Charts.line(Almanac.cell(G),{title:'How old people become',note:'mean age at death of those who grew up, last four years',series:[{name:'Years',pts:A.map(h=>[h.y,h.a])}]});Charts.line(Almanac.cell(G),{title:'Living and healing',note:'0 as bad as can be, 1 as good as can be',series:[{name:'Living',pts:H.map(h=>[h.y,h.v])},{name:'Healing',pts:H.map(h=>[h.y,h.K])}],zero:1})}
    if(w){Almanac.h(B,'What people die of');const s=Object.values(N).reduce((a,b)=>a+b,0),x=el('div','cm-c');x.innerHTML=Object.keys(N).sort((a,b)=>N[b]-N[a]).map(k=>'<div class="trd-b"><span>'+cap(HLT_CAUSE[k])+'</span>'+this.bar(N[k]/s,'#9a5a4a')+'<b>'+N[k]+'</b></div>').join('');B.append(x)}
    Almanac.h(B,'Settlement by settlement','Good water, clean lanes and a healer make sickness rarer. Nothing makes it stay away for good.');const L=T.slice().sort((a,b)=>(b.id===this.f)-(a.id===this.f)||b.members.size-a.members.size),m=this.n||6,G=el('div','sup-g2');for(const t of L.slice(0,m))G.append(this.card(t));B.append(G);MobUI.more(B,m,L.length,()=>{this.n=m+6})},
  panel(t){const I=t.hlt;if(Health.off||!I||I.lo==null)return'';return'<span>Health</span><b><a data-hlt="'+t.id+'">'+this.word(I.v)+(I.lo?' <span class="dim">weakest: '+HLT_SIDE[I.lo].toLowerCase()+'</span>':'')+'</a></b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='services')+1,0,['health','Public health','Life']);
Almanac.pg_health=function(B){HealthUI.page(B)};
{const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=HealthUI.panel(t)}catch(e){console.warn('HealthUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-hlt]');if(!a)return;HealthUI.f=+a.dataset.hlt;Almanac.open('health')});
DV.on('worldReset',()=>{HealthUI.f=HealthUI.n=0});
LENSES.health={name:'Health',icon:'<path d="M12 21C4 15 3 11 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 3-1 7-9 13z"/>',cat:1,tc:t=>t.hlt&&t.hlt.lo!=null?HealthUI.col(t.hlt.v):'#b9ab8c',nm:t=>t.hlt&&t.hlt.lo!=null?HealthUI.word(t.hlt.v):'not known yet',text:'How healthy it is to live in each settlement.'};
LENSES.health.legend=()=>[['healthy','#3f9a55'],['healthy enough','#8ab84a'],['unhealthy','#e0a04a'],['sickly','#c5533b']];
{const s=el('style');s.textContent='[data-hlt],[data-lin]{cursor:pointer}.hlt-g{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:5px 9px;align-items:center;padding:7px 0;font-size:13.500px}@media(max-width:480px){.hlt-g{grid-template-columns:auto 1fr}}';document.head.append(s)}

;
