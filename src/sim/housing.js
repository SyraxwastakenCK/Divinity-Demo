/* ---- src/sim/housing.js ---- */
'use strict';
/* ===== a roof for everyone =====
   An old village has no gap left near the fire: every place Settle.start tried at random was taken, and for generations half of the people
   slept in the open. Now, when no place is found for a house, the ground round the village is searched properly, further and further
   out, on a few places a time; and where there really is no ground left (an island, a wall, the sea on three sides), the houses that stand are made
   larger: a room behind, a floor above. That costs wood and stone like any building, and it is kept in the house itself (b.ext, b.bdef). */
const Housing={
  off:0,stats:{far:0,ext:0,none:0},
  reset(){this.stats={far:0,ext:0,none:0}},
  kind(k){const d=SHELTER[k];return!!d&&d.cat==='shelter'&&!d.portable&&!d.noble&&k!=='chief_lodge'},
  /* a place for a house, on a spiral round the fire: goes on next time where it left off (t.hsg) */
  find(t,kind){const d=SHELTER[kind],c=t.camp,foot=d.foot,reg=Eco.region(c.x,c.y),S=t.hsg&&t.hsg.c===c.since?t.hsg:(t.hsg={c:c.since,k:0,n:0}),R=Math.min(26,13+t.members.size*.07)+(S.dn?9:0),max=Math.ceil(R*R*1.15);
    const was=Settle.sk;Settle.sk=Math.min(was||1.34,S.dn?.94:1.2);if(S.dn&&typeof Streets!=='undefined')Streets.loose=1;Settle.terr=S.dn&&!Embers.off&&Roofs.tight(t)?1:0;   /* on the slopes above the village, on terraces, where the level ground is gone */try{for(let j=0;j<240;j++){if(S.k>=max){S.k=0;S.n++;S.full=W.time;return null}const k=S.k++,a=k*2.39996,r=3.4+Math.sqrt(k/1.15)*.97,x=c.x+Math.cos(a)*r,y=c.y+Math.sin(a)*r*.86;if(r>R)continue;
      if(!Folk.ok(x,y)||Eco.region(x,y)!==reg&&Eco.region(x,y+.6)!==reg)continue;if(!Settle.siteOk(x,y,foot))continue;if(t.holy&&Sanctum.inside(t.holy,x,y,foot*.5+.5))continue;if((t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.5+.3))continue;if(typeof Fort!=='undefined'&&Fort.blocks(x,y,foot*.45+.8))continue;
      {const O=typeof Polity!=='undefined'&&Polity.own,o=O?O[(y|0)*W.N+(x|0)]:0;if(o&&o!==t.id)continue}
      let ok=1;for(const b of Settle.list){if(Math.hypot(b.x-x,(b.y-y)*1.3)<(Settle.def(b).foot+foot)*(S.dn?.43:.5)+(S.dn?.1:.2)){ok=0;break}if(b.kind==='field'&&Math.abs(b.x-x)<1.2+foot*.5&&y>b.y-2.1&&y<b.y+1.1){ok=0;break}}if(ok){if(S.dn&&typeof Streets!=='undefined')Streets.yield(x,y,foot);return[x,y]}}}finally{Settle.sk=was;Settle.terr=0;if(typeof Streets!=='undefined')Streets.loose=0}return null},
  /* a room behind, a floor above: at most half as much again, twice as much from the Middle Ages on; where most have no roof and no ground is left, twice that */
  extend(t){const top=((t.era||1)>=3?1:.5)*(!Embers.off&&Roofs.tight(t)?2:1),L=Settle.of(t).filter(b=>b.done&&!b.abandoned&&!(b.dmg>.2)&&this.kind(b.kind)&&(b.ext||0)+2<=Math.max(2,SHELTER[b.kind].cap*top));if(!L.length)return null;const b=L.sort((a,b)=>(a.ext||0)-(b.ext||0)||b.res.length-a.res.length)[0],C=[{wood:3,stone:2},{stone:5},{wood:1,thatch:8},{hides:1,thatch:10}].find(C=>Object.keys(C).every(k=>(t.res[k]||0)>=C[k]));if(!C)return null;   /* with what there is: timber and stone, stone alone, clay and thatch */
    for(const k in C){t.res[k]-=C[k];Econ.flow(t,k,-C[k])}b.ext=(b.ext||0)+2;const d=Settle.def(b);b.bdef=Object.assign({},d,{cap:d.cap+2});this.stats.ext++;const p=b.hh&&Folk.byId.get(b.hh.head);if(p)Folk.note(p,(t.era||1)>=3?'Built a floor onto the house':'Built a room onto the house');
    Doings.say(t,'ext',YEAR*12,'There is no ground left to build on at '+t.camp.name+'. People have begun to build onto the houses that stand.','building');return b},
};
DV.on('worldReset',()=>Housing.reset());
{const S=Settle.start;Settle.start=function(t,kind,why,o){const r=S.apply(this,arguments);if(r||Housing.off||!Housing.kind(kind)||t.moving||o&&(o.xy||o.at||o.replace)||!(t.camp.kind==='village'||t.camp.kind==='permanent'))return r;
  if(t.hsg&&t.hsg.full&&W.time-t.hsg.full<YEAR){if(W.time-(t.extT||-1e9)>DAY*1.5/(1+Math.min(5,(t.homeless||0)/14))&&(t.homeless||0)>=2&&Housing.extend(t))t.extT=W.time;else Housing.stats.none++;return null}
  const p=Housing.find(t,kind);if(!p)return null;Housing.stats.far++;return S.call(this,t,kind,why,Object.assign({},o,{xy:p}))}}

;
