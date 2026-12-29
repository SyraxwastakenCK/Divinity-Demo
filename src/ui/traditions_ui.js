/* ---- src/ui/traditions_ui.js ---- */
'use strict';
/* ===== Traditions and arts in the almanac (Phase 8.5) =====
   "Traditions & arts": what a people keeps doing and how strongly, where it came from, what it changes; who feeds the artists,
   what they made; how near the good years are and what is missing. Everything is read from sim/traditions.js. */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.trad=p('M22 5h4v38h-4z','#8a5a30')+p('M26 8l16 4-5 5 5 5-16 2z','#c0603a')+p('M22 22L8 25l4 4-4 4 14 2z','#d8b65a')+p('M14 43h20v3H14z','#b98a55')}
Look.PAGE.traditions='trad';
const TRAD_COL={guest:'#4f86a8',wed:'#c06a86',name:'#7a5aa8',fest:'#c5532f',work:'#8a6a3a',dress:'#5a9a6a'};
const TradUI={
  f:0,n:0,esc(s){return Charts.esc(s)},ic(k){return Art.icon(Art.I[k]?k:'scroll')},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},
  T(){return Almanac.live().filter(t=>t.trad&&t.trad.fl!=null)},
  strong(s){return s>.75?'nobody would do otherwise':s>.5?'most keep it':s>.28?'many keep it':'some keep it'},
  arts(v){return v>.6?'flourishing':v>.35?'alive':v>.12?'a few people':'hardly any'},
  row(t,k){const c=t.trad.c[k],D=TRAD[k],l=TRAD_COL[D.kind];return'<div class="trd-r"><div class="ins-h"><b>'+D.name+'</b><span class="soc-m" style="--c:'+l+'">'+TRAD_KIND[D.kind]+'</span></div>'+this.bar(c.s,l)+'<div class="ins-q">'+this.esc(D.text)+'</div><div class="dim">'+this.strong(c.s)+(c.bn?', learned from the '+this.esc(c.bn):'')+', since year '+Folk.year(c.at)+(D.run&&c.n?', held '+c.n+(c.n===1?' time':' times'):'')+'</div><div>'+D.does.replace(/^./,x=>x.toUpperCase())+'.</div></div>'},
  card(t){const I=t.trad,x=el('div','cm-c'),K=Object.keys(I.c).sort((a,b)=>I.c[b].s-I.c[a].s),A=Folk.member(t,p=>p.artist),W=I.W.slice().sort((a,b)=>b.at-a.at).slice(0,3),w=Ethnos.of(t),P=Traditions.parts(t,I,Object.assign({trade:0,food:Math.min(1,Econ.days(t)/3)})),lo=P.slice().sort((a,b)=>a[0]-b[0])[0];
    x.innerHTML='<div class="sup-h">'+Art.icon('trad','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+(I.G?'in their golden age since year '+Folk.year(I.G.at):WAYS.music[w.music]+', '+WAYS.art[w.art])+'</em></div></div>'+
      (I.now?'<div class="chip">'+TRAD[I.now.k].name+' is being held today</div>':'')+(K.length?K.map(k=>this.row(t,k)).join(''):'<div class="dim">No customs of their own yet.</div>')+
      this.line('The arts',this.arts(I.F)+(I.pw&&I.pw.length&&I.P>.15?' <span class="dim">fed by '+I.pw.map(q=>({ruler:'the ruler',altar:'the altar',houses:'rich houses',guilds:'the guilds'}[q])).join(', ')+'</span>':' <span class="dim">nobody feeds artists here</span>'))+
      (A.length?this.line('Artists',A.map(p=>MobUI.who(p.id)+' <span class="dim">'+TRAD_WORK[p.artist].name.replace(/^an? /,'')+'</span>').join(', ')):'')+(W.length?this.line('Lately',W.map(q=>TRAD_WORK[q.k].name+' by '+MobUI.who(q.by,q.an)+(q.s?' <span class="dim">sold</span>':q.q>.8?' <span class="dim">people come to see it</span>':'')).join(', ')):'')+
      this.line('Good years',this.bar(I.fl,'#b98a1e')+' <span class="dim">'+(I.G?'they last as long as nothing fails; weakest now: '+lo[1]:'what is missing most: '+lo[1])+'</span>')+
      (I.L.length?'<div class="mob-l">'+I.L.slice(-4).reverse().map(e=>'<div class="mob-s">'+this.ic({lost:'close',new:'trad',gold:'crown',dusk:'moon',work:'mask'}[e.k])+'<span>'+this.esc(e.x)+' <span class="dim">year '+Folk.year(e.at)+'</span></span></div>').join('')+'</div>':'');return x},
  page(B){if(Traditions.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No people has been looked at yet. Let a day pass.'));return}const C={};let g=0,a=0,w=0;for(const t of T){for(const k in t.trad.c)C[k]=(C[k]||0)+1;if(t.trad.G)g++;w+=t.trad.W.length;a+=Folk.member(t,p=>p.artist).length}const K=Object.keys(C).sort((x,y)=>C[y]-C[x]),s=Traditions.stats;
    Almanac.tiles(B,[['Customs kept',K.reduce((q,k)=>q+C[k],0),K.length?'most common: '+TRAD[K[0]].name.toLowerCase():'none yet'],['Artists',a,s.works+' works so far'],['Golden ages now',g,s.golden+' in all'],['Forgotten',s.lost,s.taken+' taken from others']]);
    const H=Traditions.h;if(H.length>2){const G=Almanac.grid(B);Charts.line(Almanac.cell(G),{title:'Customs to a people',series:[{name:'Customs',pts:H.map(h=>[h.y,h.k])}],zero:1});Charts.line(Almanac.cell(G),{title:'How the arts stand',note:'mean of all peoples; 1 is as well as can be',series:[{name:'Arts',pts:H.map(h=>[h.y,h.f])}],zero:1})}
    if(K.length){Almanac.h(B,'What is kept, and by how many','A custom lives as long as it is done. When nothing of the kind happens any more, it fades and is forgotten.');const x=el('div','cm-c');x.innerHTML=K.slice(0,10).map(k=>'<div class="trd-b"><span>'+TRAD[k].name+'</span>'+this.bar(C[k]/T.length,TRAD_COL[TRAD[k].kind])+'<b>'+C[k]+'</b></div>').join('');B.append(x)}
    Almanac.h(B,'People by people','No two keep the same. Customs change with the land, the wars, the neighbours and with every generation.');const L=T.slice().sort((p,q)=>(q.id===this.f)-(p.id===this.f)||(q.trad.G?1:0)-(p.trad.G?1:0)||q.trad.fl*q.members.size-p.trad.fl*p.members.size),n=this.n||6,G=el('div','sup-g2');for(const t of L.slice(0,n))G.append(this.card(t));B.append(G);MobUI.more(B,n,L.length,()=>{this.n=n+6})},
  person(p){let s='';if(p.artist&&TRAD_WORK[p.artist])s+='<span>Art</span><b>works on '+TRAD_WORK[p.artist].name+'</b>';if(p.epi)s+='<span>Known as</span><b>'+this.esc(p.name+' '+p.epi)+'</b>';if(p.namedFor)s+='<span>Named after</span><b>a grandparent</b>';return s},
  panel(t){const I=t.trad;if(Traditions.off||!I)return'';const K=Object.keys(I.c).sort((a,b)=>I.c[b].s-I.c[a].s);return'<span>Customs</span><b><a data-trad="'+t.id+'">'+(K.length?TRAD[K[0]].name+(K.length>1?' <span class="dim">and '+(K.length-1)+' more</span>':''):'none yet')+'</a>'+(I.G?' <span class="chip">golden age</span>':'')+'</b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='culture')+1,0,['traditions','Traditions & arts','Life']);
Almanac.pg_traditions=function(B){TradUI.page(B)};
{const C0=PeopleUI.close_;PeopleUI.close_=function(p){let h='';try{h=TradUI.person(p)}catch(e){console.warn('TradUI',e)}return h+C0.apply(this,arguments)};
 const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=TradUI.panel(t)}catch(e){console.warn('TradUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-trad]');if(!a)return;TradUI.f=+a.dataset.trad;Almanac.open('traditions')});
DV.on('worldReset',()=>{TradUI.f=TradUI.n=0});
{const s=el('style');s.textContent=`[data-trad]{cursor:pointer}.trd-r{padding:7px 0;border-top:1px solid rgba(140,95,45,.28);font-size:13.500px;line-height:1.350}.trd-r .sup-b,.trd-b .sup-b{display:block;margin:3px 0}.trd-b{display:grid;grid-template-columns:minmax(110px,1.1fr) 2fr 30px;gap:10px;align-items:center;padding:3px 0;font-size:13.500px}.trd-b b{text-align:right}`;document.head.append(s)}

;
