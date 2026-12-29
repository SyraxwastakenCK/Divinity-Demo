/* ---- src/ui/lines_ui.js ---- */
'use strict';
/* ===== Families in the almanac (Phase 8.9): "Families": which names count, since when, what they do, who rose and who fell.
   From sim/lines.js. ===== */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.lin_tree=p('M21 44q3-10 1-18h5q-2 9 2 18z','#8a5a30')+p('M24 28Q6 30 7 18 6 8 17 9q6-8 14-2 12-1 10 10 1 12-17 11z','#6aa84f')+'<circle cx="15" cy="17" r="3" fill="#d8573f" stroke="#3b2212" stroke-width="1.500"/><circle cx="26" cy="13" r="3" fill="#d8573f" stroke="#3b2212" stroke-width="1.500"/><circle cx="33" cy="21" r="3" fill="#d8573f" stroke="#3b2212" stroke-width="1.500"/>'}
Look.PAGE.families='lin_tree';
const LineUI={
  f:0,n:0,q:'',esc(s){return Charts.esc(s)},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},
  rep(v){return v>.45?'the name is a recommendation':v>.15?'well spoken of':v>-.15?'nothing special is said of them':v>-.45?'people count their change twice':'no one wants to have to do with them'},
  occ(L){return L.occ?({craft:'crafts'}[L.occ]||L.occ+(/s$/.test(L.occ)?'':'s'))+(L.g-L.og>=1?', for '+(L.g-L.og+1)+' generations':''):''},
  card(L){const x=el('div','cm-c'),t=Folk.tribes.get(L.t),y=Folk.year(L.at),A=Folk.list.filter(p=>p.lin===L.id&&!p.dead).sort((a,b)=>(b.id===(t&&t.chief))-(a.id===(t&&t.chief))||(b.fame||0)-(a.fame||0)||b.age-a.age).slice(0,5),br=Object.keys(L.br).filter(i=>Folk.tribes.has(+i)&&+i!==L.t);
    x.innerHTML='<div class="sup-h">'+Art.icon('lin_tree','big')+'<div><b>The '+this.esc(L.nm)+' family</b><em>'+(t?Almanac.link(t)+', ':'')+LIN_RANK[L.rk]+'</em></div></div>'+this.line('Since',(y<=1?'the first years':'year '+y)+', '+L.g+(L.g===1?' generation':' generations')+' <span class="dim">from '+MobUI.who(L.f,L.fn)+'</span>')+
      (L.end?this.line('Ended','year '+Folk.year(L.end)):this.line('Living',L.n+(br.length?' <span class="dim">and others among the '+br.slice(0,3).map(i=>this.esc(Folk.tribes.get(+i).name)).join(', ')+'</span>':''))+this.line('Means',L.hs?(L.w/L.hs>4?'rich':L.w/L.hs>2.2?'well-off':L.w/L.hs>1?'enough':'poor')+' <span class="dim">'+L.hs+(L.hs===1?' house':' houses')+'</span>':'they live in other people\'s houses'))+
      this.line('Name',this.bar((L.rep+1)/2,L.rep>.15?'#3f9a55':L.rep>-.15?'#b98a1e':'#c5533b')+' <span class="dim">'+this.rep(L.rep)+'</span>')+(L.occ?this.line('Trade',this.occ(L)):'')+(L.off?this.line('Office',L.o?'hold '+(L.o>=3?'the seat':L.o===1?'an office':L.o+' offices')+' now':'held offices once'):'')+
      (A.length?this.line('Among them',A.map(p=>MobUI.who(p.id)).join(', ')):'')+(L.D.length?'<div class="mob-l">'+L.D.slice(-4).reverse().map(d=>'<div class="mob-s">'+Art.icon('lin_tree')+'<span>'+this.esc(d.x)+' <span class="dim">year '+Folk.year(d.at)+'</span></span></div>').join('')+'</div>':'');return x},
  page(B){if(Lines.off){B.append(el('div','dim','This is switched off.'));return}const A=Object.values(Lines.L),V=A.filter(L=>!L.end&&L.n);if(!V.length){B.append(el('div','dim','No family has a name yet. Let a day pass.'));return}const s=Lines.stats,o=V.slice().sort((a,b)=>b.g-a.g)[0],g=V.filter(L=>L.rk>=3).length;
    Almanac.tiles(B,[['Families',V.length,g+' of them leading or great'],['Oldest name',this.esc(o.nm),o.g+' generations'],['Rose',s.rose,s.fell+' fell'],['Helped their own',s.aid,'times a poor branch got something from a rich one']]);
    const H=Lines.h;if(H.length>2)Charts.line(Almanac.cell(Almanac.grid(B)),{title:'Leading and great families',series:[{name:'Families',pts:H.map(h=>[h.y,h.g])}],zero:1});
    MobUI.chips(B,[['','Those that count'],['old','The oldest'],['up','On the way up'],['bad','In bad repute'],['end','Gone']],this.q,k=>{this.q=k;this.n=0;Almanac.render()});
    let L=this.q==='end'?A.filter(L=>L.end).sort((a,b)=>b.pk-a.pk||b.end-a.end):this.q==='old'?V.sort((a,b)=>b.g-a.g||a.at-b.at):this.q==='bad'?V.filter(L=>L.rep<-.15).sort((a,b)=>a.rep-b.rep):this.q==='up'?V.filter(L=>L.rk>=2&&L.D.length).sort((a,b)=>b.D[b.D.length-1].at-a.D[a.D.length-1].at):V.sort((a,b)=>(b.id===this.f)-(a.id===this.f)||(b.sc||0)-(a.sc||0));
    Almanac.h(B,'Name by name','A family is what its people make of the name. It takes generations to get up, and one trial to lose half of it.');if(!L.length){B.append(el('div','dim','None at the moment.'));return}const n=this.n||6,G=el('div','sup-g2');for(const q of L.slice(0,n))G.append(this.card(q));B.append(G);MobUI.more(B,n,L.length,()=>{this.n=n+6})},
  person(p){const L=Lines.get(p);if(Lines.off||!L)return'';return'<span>House</span><b><a data-lin="'+L.id+'">the '+this.esc(L.nm)+' family</a> <span class="dim">'+LIN_RANK[L.rk]+', '+(p.lg||1)+'. generation</span></b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='fortunes')+1,0,['families','Families','Life']);
Almanac.pg_families=function(B){LineUI.page(B)};
{const C0=PeopleUI.close_;PeopleUI.close_=function(p){let h='';try{h=LineUI.person(p)}catch(e){console.warn('LineUI',e)}return h+C0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-lin]');if(!a)return;LineUI.f=+a.dataset.lin;LineUI.q='';Almanac.open('families')});
DV.on('worldReset',()=>{LineUI.f=LineUI.n=0;LineUI.q=''});

;
