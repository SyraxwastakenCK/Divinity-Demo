/* ---- src/ui/royals_ui.js ---- */
'use strict';
/* ===== The king, the queen, their guards, the palace and the shipyards on the screen ===== */
const RoyalUI={
  who(id){return PeopleUI.who(id)},
  names(L){return L.map(p=>this.who(p.id)).join(' and ')},
  person(p){if(p.rg){const r=Folk.byId.get(p.rg);return r?'<span>Royal guard</span><b class="secret">guards '+Royals.title(r)+' '+this.who(r.id)+(p.rgm==='gate'?'; on watch at the gate now':p.state==='sleep'?'; asleep until the other wakes them':'')+'</b>':''}
    if(!Royals.is(p))return'';const t=Folk.tribes.get(p.tribe),G=Royals.guards(p),o=Royals.pair(t).find(q=>q!==p),b=Royals.palace(t),first=p.id===t.chief;return'<span>Crown</span><b class="secret">'+Royals.title(p)+' of the '+t.name+(first?'':', married to the ruler')+'</b><span>Guards</span><b>'+(G.length?this.names(G)+(G.length>1?', always beside '+Doings.him(p):''):o&&t.members.size<Royals.PAIRS?'the two of '+this.who(o.id)+': the people is too small for more':'nobody fit for it now')+'</b>'+(b&&Royals.home(p)===b?'<span>Palace</span><b><a data-b="'+b.id+'">'+Settle.def(b).name+' of '+t.camp.name+'</a></b>':'')},
  house(b){const t=Folk.tribes.get(b.tribe);if(!t)return'';if(b.kind==='noble_house'&&Royals.pal(b)){if(!b.done)return'<span>For</span><b>the ruling house</b>';const R=Royals.pair(t);return R.length?'<span>Thrones</span><b>'+R.map(r=>Royals.title(r)+' '+this.who(r.id)).join(' and ')+'</b><span>Royal guard</span><b>'+R.reduce((n,r)=>n+Royals.guards(r).length,0)+' men; two at the gate by night</b>':''}
    if(b.done&&Yards.is(b)){const y=t.yard;return'<span>Ships built here</span><b>'+(b.wr||'none yet')+'</b>'+(y&&(b.kind==='shipyard')?'<span>In work</span><b>'+Social.an(SHIPS[y.k].name.toLowerCase())+', '+Math.round(Math.min(1,y.work/SHIPS[y.k].work)*100)+'% done</b>':'')}return''},
  tribe(t){const R=Royals.pair(t);if(!R.length||!Royals.on())return'';const b=Royals.palace(t),pj=t.nob?t.nob.pj&&Settle.byId.get(t.nob.pj):EastCourt.site(t),B=pj&&Royals.pal(pj)&&!pj.done?pj:null;return'<div class="sec">The crown</div><div class="kv">'+R.map(r=>'<span>'+cap(Royals.title(r))+'</span><b>'+this.who(r.id)+', '+Math.floor(r.age)+' years. Guards: '+(this.names(Royals.guards(r))||(r!==R[0]?'shared with the ruler':'none fit'))+'</b>').join('')+'<span>Palace</span><b>'+(b?'<a data-b="'+b.id+'">'+Settle.def(b).name+'</a>, built '+(W.time-(b.built||0)<YEAR?'this year':Math.floor((W.time-(b.built||0))/YEAR)+' years ago'):B?'':'none: '+(t.members.size<Royals.SMALL?'a people of '+Royals.SMALL+' would build one':'not begun yet'))+(B?(b?'; ':'')+'<a data-b="'+B.id+'">'+Settle.def(B).name+'</a> is being built, '+Math.round((B.prog||0)*100)+'% done':'')+'</b></div>'}
};
{const C=PeopleUI.close_;PeopleUI.close_=function(p){return C.apply(this,arguments)+RoyalUI.person(p)};
 const H=Urban.house;Urban.house=function(b){return H.apply(this,arguments)+RoyalUI.house(b)};
 const T=NobleUI.tribe;NobleUI.tribe=function(t){return RoyalUI.tribe(t)+T.apply(this,arguments)}}
;
