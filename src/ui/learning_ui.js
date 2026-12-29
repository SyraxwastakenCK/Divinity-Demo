/* ---- src/ui/learning_ui.js ---- */
'use strict';
/* ===== Learning in the almanac (Phase 8.4) =====
   "Education & literacy": who can read, who learns where and from whom, what learned people are good for, which arts are in
   danger of being forgotten. Everything is read from sim/learning.js. */
{const p=(d,f,w)=>'<path d="'+d+'" fill="'+f+'" stroke="#3b2212" stroke-width="'+(w||2)+'" stroke-linejoin="round"/>';
 Art.I.lrn_book=p('M4 12q10-4 20 2v28q-10-6-20-2z','#f0e0b6')+p('M44 12q-10-4-20 2v28q10-6 20-2z','#e6d09c')+'<path d="M9 18q6-1 10 1M9 24q6-1 10 1M9 30q6-1 10 1M39 18q-6-1-10 1M39 24q-6-1-10 1" fill="none" stroke="#7a5326" stroke-width="2.200" stroke-linecap="round"/>'+p('M33 34L43 6l3 1-9 28-4 4z','#c0603a')}
Look.PAGE.learning='lrn_book';
const LRN_IC={fall:'arrow_down',kept:'hand',saved:'lrn_book',lost:'close',copy:'quill',abroad:'cart',home:'family'};
const LearnUI={
  f:0,n:0,esc(s){return Charts.esc(s)},ic(k){return Art.icon(Art.I[k]?k:'scroll')},line(n,h){return MobUI.line(n,h)},bar(v,c){return MobUI.bar(v,c)},pc(v){return v>0&&v<.01?'under 1%':Math.round(v*100)+'%'},
  T(){return Almanac.live().filter(t=>t.lrn&&t.lrn.kids!=null&&t.soc)},
  word(v){return v>.85?'reads and writes better than most':v>=.45?'reads and writes':v>.18?'knows some letters':'cannot read'},
  /* who learns where: one bar, the parts named under it */
  ways(c){const K=Object.keys(LRN_PATH).filter(k=>c[k]>0),n=K.reduce((a,k)=>a+c[k],0);if(!n)return'<span class="dim">no children</span>';return'<div class="lrn-w">'+K.map(k=>'<i style="flex:'+c[k]+';background:'+LRN_PATH[k].col+'"></i>').join('')+'</div><div class="lrn-k">'+K.map(k=>'<span><i class="soc-d" style="background:'+LRN_PATH[k].col+'"></i>'+LRN_PATH[k].name+' <b>'+c[k]+'</b></span>').join('')+'</div>'},
  classes(L){const K=Object.keys(L.cls).filter(k=>SOC_CLASS[k]&&L.cls[k][0]>=1&&L.cls[k][1]).sort((a,b)=>L.cls[b][1]/L.cls[b][0]-L.cls[a][1]/L.cls[a][0]).slice(0,5);return K.map(k=>SOC_CLASS[k].name.toLowerCase()+' '+L.cls[k][1]+' of '+L.cls[k][0]).join(', ')},
  mates(t){return Folk.member(t,p=>p.lrnBy==='craft'||p.lrnBy==='pen').slice(0,4)},
  card(t){const L=t.lrn,I=t.inst,q=I&&I.k.school,x=el('div','cm-c'),wr=Learning.w(t),no=Object.keys(L.no).filter(k=>L.no[k]>=2&&TECH[k]&&t.knows[k]),M=this.mates(t),A=Folk.member(t,p=>p.trip&&p.trip.k==='study');
    x.innerHTML='<div class="sup-h">'+Art.icon('lrn_book','big')+'<div><b>'+Almanac.link(t)+'</b><em>'+(wr?this.pc(L.lit)+' of the grown can read':'no one has invented letters here yet')+'</em></div></div>'+
      (wr&&L.lit?this.line('Readers',this.esc(this.classes(L))):'')+'<div class="soc-t">The young learn</div>'+this.ways(L.c)+
      (L.m?this.line('Masters',L.m+' <span class="dim">'+(L.c.craft?L.c.craft+(L.c.craft===1?' apprentice':' apprentices'):'without an apprentice')+'</span>'):'')+
      (M.length?this.line('Side by side',M.map(p=>MobUI.who(p.id)+' with '+MobUI.who(p.mst)).join(', ')):'')+
      (q?this.line('School','<a data-inst="'+t.id+'">'+this.esc(Institutions.name(t,'school'))+'</a>, '+InstUI.works(q.v)[0]+(q.lack?' <span class="dim">'+q.lack+'</span>':'')):'')+
      (Object.keys(L.f).length?this.line('Learned in',Object.keys(LRN_FIELD).filter(k=>L.f[k]).map(k=>LRN_FIELD[k].name+' '+L.f[k]+' <span class="dim">'+LRN_FIELD[k].does+'</span>').join('<br>')):'')+
      (A.length?this.line('Abroad',A.map(p=>MobUI.who(p.id)+' among '+(Folk.tribes.get(p.trip.to)?Almanac.link(Folk.tribes.get(p.trip.to)):'strangers')).join(', ')):'')+
      (no.length?this.line('In danger','<span class="ins-b">'+no.map(k=>TECH[k].name.toLowerCase()).join(', ')+'</span> <span class="dim">no one practises it now</span>'):'')+
      (L.L.length?'<div class="mob-l">'+L.L.slice(-5).reverse().map(e=>'<div class="mob-s">'+this.ic(LRN_IC[e.k])+'<span>'+this.esc(e.x)+' <span class="dim">year '+Folk.year(e.at)+'</span></span></div>').join('')+'</div>':'');return x},
  page(B){if(Learning.off){B.append(el('div','dim','This is switched off.'));return}const T=this.T();if(!T.length){B.append(el('div','dim','No people has been looked at yet. Let a day pass.'));return}
    let g=0,r=0,ap=0,m=0;const C={},s=Learning.stats;for(const t of T){const L=t.lrn;for(const k in L.cls){g+=L.cls[k][0];r+=L.cls[k][1]}for(const k in L.c)C[k]=(C[k]||0)+L.c[k];ap+=L.c.craft||0;m+=L.m}
    const W=T.filter(t=>Learning.w(t)).length,sc=T.filter(t=>t.inst&&t.inst.k.school&&t.inst.k.school.st.length).length;
    Almanac.tiles(B,[['Can read',g?this.pc(r/g):'none',W?W+' of '+T.length+' peoples have letters':'no people has letters yet'],['Apprentices',ap,m+(m===1?' master':' masters')],['Schools with a teacher',sc,(C.school||0)+' children'],['Arts forgotten',s.lost,s.saved?s.saved+' found again in books':s.copied?s.copied+' books copied':'']]);
    const H=Learning.h;if(H.length>2){const G=Almanac.grid(B);Charts.line(Almanac.cell(G),{title:'Share of the grown who can read',note:'per cent, all peoples together',series:[{name:'Can read',pts:H.map(h=>[h.y,h.lit*100])}],y:v=>Math.round(v)+'%',zero:1});Charts.line(Almanac.cell(G),{title:'Learning outside the home',series:[{name:'With a master',pts:H.map(h=>[h.y,h.ap])},{name:'Letters and songs',pts:H.map(h=>[h.y,h.sc])}],zero:1})}
    Almanac.h(B,'How the young learn','Most learn at home, by doing what their parents do. Anything more takes a teacher, some years, and a house that can spare the hands.');const x=el('div','cm-c');x.innerHTML=this.ways(C);B.append(x);
    Almanac.h(B,'People by people','An art lives in the hands of those who practise it. When the last of them dies without an apprentice, and no book describes it, it is gone.');
    const L=T.slice().sort((a,b)=>(b.id===this.f)-(a.id===this.f)||b.members.size*(.2+b.lrn.lit)-a.members.size*(.2+a.lrn.lit)),k=this.n||6,G=el('div','sup-g2');for(const t of L.slice(0,k))G.append(this.card(t));B.append(G);MobUI.more(B,k,L.length,()=>{this.n=k+6})},
  /* ---------- lines in the panels ---------- */
  person(p){const t=Folk.tribes.get(p.tribe);if(Learning.off||!t||!t.lrn||p.age<5)return'';let s='';const m=p.mst&&Folk.byId.get(p.mst);if(p.lrnBy)s+='<span>Learns</span><b>'+(m?(p.lrnBy==='pen'?'letters':(ROLE_NAME[m.role]||'the trade').toLowerCase()+'\'s work')+' with '+MobUI.who(m.id):'<a data-lrn="'+t.id+'">'+LRN_PATH[p.lrnBy].name+'</a>')+'</b>';else if(p.edu)s+='<span>Learned</span><b>'+LRN_PATH[p.edu].done.replace(/^was /,'')+'</b>';if(p.fld)s+='<span>Knows</span><b>'+LRN_FIELD[p.fld].name+'</b>';if(Learning.w(t)&&p.ltr!=null&&p.age>=8)s+='<span>Letters</span><b><a data-lrn="'+t.id+'">'+this.word(p.ltr)+'</a></b>';
    const A=Folk.member(t,q=>q.mst===p.id&&q.lrnBy);if(A.length)s+='<span>Teaches</span><b>'+A.map(q=>MobUI.who(q.id)).join(', ')+'</b>';return s},
  panel(t){const L=t.lrn;if(Learning.off||!L||!t.soc)return'';const o=['craft','altar','pen','school','univ'].reduce((a,k)=>a+(L.c[k]||0),0);return'<span>Learning</span><b><a data-lrn="'+t.id+'">'+(Learning.w(t)?this.pc(L.lit)+' can read':'no letters')+'</a>'+(o?' <span class="dim">'+o+' in teaching</span>':'')+'</b>'},
};
ALM_PAGES.splice(ALM_PAGES.findIndex(q=>q[0]==='institutions'),0,['learning','Education & literacy',ALM_PAGES.find(q=>q[0]==='mobility')?ALM_PAGES.find(q=>q[0]==='mobility')[2]:'Power']);
Almanac.pg_learning=function(B){LearnUI.page(B)};
const LRN_SCALE=[[.3,'#2f5d8a','more than 30 in 100'],[.18,'#5b8fb8','18 to 30'],[.09,'#9dbfd4','9 to 18'],[.001,'#cfdde0','fewer than 9'],[-1,'#b9ab8c','no one']];
LENSES.literacy={name:'Who can read',icon:'<path d="M3 6q5-2 9 1v13q-4-3-9-1zM21 6q-5-2-9 1v13q4-3 9-1z"/>',cat:1,tc:t=>LRN_SCALE.find(s=>(t.lrn?t.lrn.lit:0)>=s[0])[1],nm:t=>t.lrn&&t.lrn.lit?LearnUI.pc(t.lrn.lit)+' can read':'no one can read',text:'How many of the grown people can read.'};
LENSES.literacy.legend=()=>LRN_SCALE.map(s=>[s[2],s[1]]);
{const C0=PeopleUI.close_;PeopleUI.close_=function(p){let h='';try{h=LearnUI.person(p)}catch(e){console.warn('LearnUI',e)}return h+C0.apply(this,arguments)};
 const T0=PeopleUI.trades;PeopleUI.trades=function(t){let h='';try{h=LearnUI.panel(t)}catch(e){console.warn('LearnUI',e)}return h+T0.apply(this,arguments)}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-lrn]');if(!a)return;LearnUI.f=+a.dataset.lrn;Almanac.open('learning')});
DV.on('worldReset',()=>{LearnUI.f=LearnUI.n=0});
{const s=el('style');s.textContent=`[data-lrn]{cursor:pointer}.lrn-w{display:flex;gap:2px;height:12px;margin:5px 0 6px}.lrn-w i{display:block;min-width:3px;border-radius:2px}.lrn-k{display:flex;flex-wrap:wrap;gap:3px 14px;margin:0 0 7px;font-size:13px}`;document.head.append(s)}

;
