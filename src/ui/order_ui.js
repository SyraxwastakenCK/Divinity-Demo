/* ---- src/ui/order_ui.js ---- */
'use strict';
/* ===== Crime and safety in the almanac (Phase 8.7) =====
   "Crime & safety": what drives people to it in each settlement, what was done, who looks into it and how far they get, whom
   they took, and who came back from it. The god sees who really did it; the judges may not. From sim/order.js. */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.ord_lamp=p('M18 14h12l4 20H14z','#f0c65a')+p('M14 34h20v5H14z','#6a4426')+p('M16 9h16v5H16z','#6a4426')+'<path d="M19 9q5-7 10 0" fill="none" stroke="#3b2212" stroke-width="2.200"/><path d="M24 19q5 6 0 11q-5-5 0-11z" fill="#e0662c" stroke="#3b2212" stroke-width="1.500"/>';
 if(!Art.I.key)Art.I.key=p('M8 18a8 8 0 1 1 14 5l18 0v5h-4v5h-5v-5h-9a8 8 0 0 1-14-10z','#d8a83a');if(!Art.I.fist)Art.I.fist=p('M12 18h24v12l-6 8H18l-6-8z','#d79a6a')}
Look.PAGE.crime='ord_lamp';
const OrderUI={
  f:0,n:0,esc(s){return Charts.esc(s)},ic(k){return Art.icon(Art.I[k]?k:'scroll')},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},
  T(){return Almanac.live().filter(t=>t.ord&&t.ord.g!=null)},
  word(v){return v<.16?'doors stand open at night':v<.27?'mostly quiet':v<.4?'people lock their doors':'no one goes out alone'},col(v){return v<.16?'#3f9a55':v<.27?'#8ab84a':v<.4?'#e0a04a':'#c5533b'},
  nm(k){return ORDER[k]?ORDER[k].name:k==='extortion'?'Extortion':cap(CRIMES[k].name)},
  /* one case, as the god sees it */
  cas(c){const D=ORDER[c.k],w=c.st==='open'?(c.arr?'the watch is after '+MobUI.who(c.sus,c.sn):'open'+(c.pr>.3?', they are close':'')):c.st==='cold'?'never found out':c.st==='ran'?MobUI.who(c.sus,c.sn)+' ran for the woods':MobUI.who(c.sus,c.sn)+(c.how?' '+c.how:'')+': '+(c.out||'judged')+(c.back>.02?', gave some of it back':'');
    return'<div class="mob-s">'+this.ic(D?D.icon:'ord_lamp')+'<span>'+this.nm(c.k)+(c.vic?', at the cost of '+MobUI.who(c.vic,c.vn):'')+' <span class="dim">year '+Folk.year(c.at)+'</span><br>'+w+(c.bad&&c.sus?' <span class="chip">it was someone else: '+MobUI.who(c.by)+'</span>':!c.sus&&c.st!=='tried'?' <span class="dim">only you know: '+MobUI.who(c.by)+'</span>':'')+'</span></div>'},
  card(t){const I=t.ord,x=el('div','cm-c'),W1=Object.keys(I.F).filter(k=>I.F[k]>.012).sort((a,b)=>I.F[b]-I.F[a]).slice(0,4),N=Object.keys(I.N).sort((a,b)=>I.N[b]-I.N[a]).slice(0,4),w=(t.watch||[]).length,j=Institutions.staff(t,'justice').length;
    x.innerHTML='<div class="sup-h">'+Art.icon('ord_lamp','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+this.esc(t.camp.name)+': '+this.word(I.P)+'</em></div></div>'+this.line('Danger',this.bar(I.P*1.7,this.col(I.P)))+
      (W1.length?this.line('It comes from',W1.map(k=>ORD_WHY[k]).join(', ')):'')+(N.length?this.line('So far',N.map(k=>this.nm(k).toLowerCase()+' '+I.N[k]).join(', ')):'')+
      this.line('Who looks into it',(w||j?[w?w+' on the watch':'',j?j+(j===1?' judge':' judges'):''].filter(Boolean).join(', '):'the elders, when they hear of it')+' <span class="dim">'+(I.cap<.4?'they get nowhere':I.C.length>I.cap*3?'more cases than hands':'they keep up')+'</span>')+
      (I.sv+I.cd?this.line('Found out',I.sv+' of '+(I.sv+I.cd)):'')+(I.rec?this.line('With a past',I.rec+(I.rec===1?' person who has':' people who have')+' stood before the judges'):'')+
      (I.R?this.line('Together',(I.R.known?this.esc(I.R.nm):'a ring no one speaks of')+' under '+MobUI.who(I.R.lead,I.R.ln)+', '+I.R.M.length+' of them'):'')+
      (I.C.length||I.L.length?'<div class="mob-l">'+I.C.slice(-3).reverse().concat(I.L.slice(-3).reverse()).slice(0,5).map(c=>this.cas(c)).join('')+'</div>':'<div class="dim">Nothing has happened yet that the judges would have to hear.</div>');return x},
  page(B){if(Order.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No settlement is large enough yet for strangers in its own lanes.'));return}const s=Order.stats,F={};let o=0,r=0;for(const t of T){for(const k in t.ord.F)F[k]=(F[k]||0)+t.ord.F[k];o+=t.ord.C.length;if(t.ord.R)r++}const w=Object.keys(F).sort((a,b)=>F[b]-F[a])[0];
    Almanac.tiles(B,[['Crimes so far',s.done,o+' still open'],['Found out',s.solved+s.cold?Math.round(s.solved/(s.solved+s.cold)*100)+'%':'&ndash;',s.wrong?s.wrong+(s.wrong===1?' wrongly judged':' wrongly judged'):''],['Came back from it',s.mended,s.again+' did it again'],['Most common cause',ORD_WHY[w]||'&ndash;',r?r+(r===1?' ring at work':' rings at work'):'']]);
    const H=Order.h;if(H.length>2){const G=Almanac.grid(B);Charts.line(Almanac.cell(G),{title:'Crimes in a year',series:[{name:'Crimes',pts:H.slice(1).map((h,i)=>[h.y,Math.max(0,h.d-H[i].d)/Math.max(1,h.y-H[i].y)])}],zero:1});Charts.line(Almanac.cell(G),{title:'What becomes of them',note:'cases closed in a year',series:[{name:'Judged',pts:H.slice(1).map((h,i)=>[h.y,Math.max(0,h.s-H[i].s)/Math.max(1,h.y-H[i].y)])},{name:'Never solved',pts:H.slice(1).map((h,i)=>[h.y,Math.max(0,h.c-H[i].c)/Math.max(1,h.y-H[i].y)])}],zero:1})}
    Almanac.h(B,'Settlement by settlement','Not every crime is seen, not every one who is taken did it, and most who have paid for it do not do it again.');const L=T.slice().sort((a,b)=>(b.id===this.f)-(a.id===this.f)||b.ord.P*Math.sqrt(b.members.size)-a.ord.P*Math.sqrt(a.members.size)),n=this.n||6,G=el('div','sup-g2');for(const t of L.slice(0,n))G.append(this.card(t));B.append(G);MobUI.more(B,n,L.length,()=>{this.n=n+6})},
  person(p){const t=Folk.tribes.get(p.tribe);if(Order.off)return'';let s='';if(p.want)s+='<span>Wanted</span><b class="secret">the watch is looking for them</b>';if(p.deed)s+='<span>Planning</span><b class="secret">'+this.nm(p.deed.k).toLowerCase()+'</b>';const R=p.rec;if(R)s+='<span>Past</span><b>'+(R.wr&&R.n===1?'punished for what someone else did':R.good?'stood before the judges once; no one speaks of it now':'stood before the judges'+(R.n>1?' '+R.n+' times':'')+' for '+CRIMES[R.k||'theft'].name)+'</b>';if(t&&t.ord&&t.ord.R&&t.ord.R.M.includes(p.id))s+='<span>Secret</span><b class="secret">'+(t.ord.R.lead===p.id?'leads ':'is with ')+this.esc(t.ord.R.nm.replace(/^The/,'the'))+'</b>';return s},
  panel(t){const I=t.ord;if(Order.off||!I||I.g==null)return'';return'<span>Safety</span><b><a data-ord="'+t.id+'">'+this.word(I.P)+(I.C.length?' <span class="dim">'+I.C.length+(I.C.length===1?' open case':' open cases')+'</span>':'')+'</a></b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='lawbook')+1,0,['crime','Crime & safety','Power']);
Almanac.pg_crime=function(B){OrderUI.page(B)};
{const C0=PeopleUI.close_;PeopleUI.close_=function(p){let h='';try{h=OrderUI.person(p)}catch(e){console.warn('OrderUI',e)}return h+C0.apply(this,arguments)};
 const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=OrderUI.panel(t)}catch(e){console.warn('OrderUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-ord]');if(!a)return;OrderUI.f=+a.dataset.ord;Almanac.open('crime')});
DV.on('worldReset',()=>{OrderUI.f=OrderUI.n=0});
LENSES.safety={name:'Safety',icon:'<path d="M12 3l8 3v6q0 6-8 9q-8-3-8-9V6z"/>',cat:1,tc:t=>t.ord&&t.ord.g!=null?OrderUI.col(t.ord.P):'#b9ab8c',nm:t=>t.ord&&t.ord.g!=null?OrderUI.word(t.ord.P):'too small to say',text:'How safe people are from each other.'};
LENSES.safety.legend=()=>[['quiet','#3f9a55'],['mostly quiet','#8ab84a'],['doors are locked','#e0a04a'],['dangerous','#c5533b']];
{const s=el('style');s.textContent='[data-ord]{cursor:pointer}';document.head.append(s)}

;
