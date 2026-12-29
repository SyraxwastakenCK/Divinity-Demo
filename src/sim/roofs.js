/* ---- src/sim/roofs.js ---- */
'use strict';
/* ===== Roofs, ground and timber in an old, full country (Phase 10.11) =====
   After three or four hundred years in a small world a town of two hundred had a roof for ten: the drill yards and the barracks stood on the only
   level ground, every sapling was trodden down, a house pulled down to be rebuilt found no place again, and children were born all the same. Now
   · the young who find no house marry later: where there is no ground left to build on, births follow the roofs (Landfull.births);
   · homes come first: such a village begins no yard, hall or monument, and gives up its least needed one for houses;
   · an old house is only pulled down for a new one if the new one fits where it stood;
   · where the woods round a village are gone it plants young trees and guards them (cut to the root they shoot again: see forest.js). */
const Roofs={
  off:0,D:0,stats:{spare:0,kept:0,planted:0,held:0},
  reset(){this.D=0;this.stats={spare:0,kept:0,planted:0,held:0}},
  set(t){const k=t.camp&&t.camp.kind;return(k==='village'||k==='permanent')&&!t.moving},
  share(t){return Settle.cap(t)/Math.max(1,t.members.size)},
  /* no ground left, and most without a roof */
  tight(t){return this.set(t)&&t.members.size>=8&&(t.ncr||0)>2&&this.share(t)<.6},
  k(t){if(this.off||!this.set(t)||t.members.size<16||!((t.ncr||0)>2))return 1;const r=this.share(t);return r>=.7?1:Math.max(.2,r/.7)},
  /* what a village without homes can do without: the second of a kind first, then what serves war and show */
  WORTH:{military:1,culture:2,hall:3,market:4,workshop:5,pen:1.5},
  spare(t){if(War.of(t).length||typeof Siege!=='undefined'&&Siege.shut(t))return null;const M=Settle.of(t),n={};for(const b of M)n[b.kind]=(n[b.kind]||0)+1;let best=null,bs=9;
    for(const b of M){const d=Settle.def(b),w=d&&this.WORTH[d.cat];if(!w||!b.done||b.gone||b.natural||b.wonder||b.item||b.pier||b.afar||b.lode||b.lv>1||b.kind==='bridge'||b.kind!=='army_granary'&&/kiln|smithy|harbour|naval|well|mill|granary|bakery|lodge|council|court|palace|castle|keep/.test(b.kind)||Sanctum.holds(b.kind)||t.project===b.id||SHELTER[b.kind]&&SHELTER[b.kind].cap>0)continue;
      if(d.cat==='pen'&&d.animals>0&&(typeof Herd==='undefined'||Herd.of(t).length>0)&&n[b.kind]<2)continue;const s=w-(n[b.kind]>1?2.5:0)-(d.foot||1)*.25;if(s<bs){bs=s;best=b}}return best},
  clear(t){if(!this.tight(t)||t.ncr<6||this.share(t)>.5||W.time-(t.spareT||-1e9)<YEAR*.4)return false;const pj=Settle.byId.get(t.project);if(pj&&!pj.done)return false;const b=this.spare(t);if(!b)return false;t.spareT=W.time;const d=Settle.def(b),C=d.cost||{};
    for(const k in C)if(t.res[k]!=null){t.res[k]+=C[k]*.4;Econ.flow(t,k,C[k]*.4)}Settle.remove(b);this.stats.spare++;if(t.hsg)t.hsg.k=t.hsg.full=0;
    Folk.event(t,'The '+t.name+' pulled down the '+d.name.toLowerCase()+' at '+t.camp.name+': the people have no roof, and there is no other ground.','building');
    const w=(t.plans||[]).find(p=>SHELTER[p.kind]&&SHELTER[p.kind].cat==='shelter');if(w&&Settle.siteOk(b.x,b.y,SHELTER[w.kind].foot))Settle.start(t,w.kind,'families need a roof',{xy:[b.x,b.y]});return true},
  /* would a house of this kind stand where the old one stands? */
  fits(old,kind){const d=SHELTER[kind],L=Settle.list;Settle.list=L.filter(b=>b!==old);try{return Settle.siteOk(old.x,old.y,Math.min(d.foot,2))&&!Settle.list.some(b=>Math.hypot(b.x-old.x,(b.y-old.y)*1.3)<(Settle.def(b).foot+d.foot)*.5)}finally{Settle.list=L;Settle.rdM=null}},
  /* the young wood: planted, fenced and watched, near the village but off its paths and fields */
  plant(t){if(!this.set(t)||(t.era||1)<2||t.members.size<10||(t.trees==null?99:t.trees)>=34||seasonAt()===3||!W.veg||!W.veg.cell||typeof Forest==='undefined'||!Forest.base||Forest.now()>=Forest.base*1.12)return 0;const V=W.veg,N=W.N,c=t.camp;let y=0;
    for(let Y=Math.max(0,(c.y-18)|0);Y<=Math.min(N-1,(c.y+18)|0);Y++)for(let X=Math.max(0,(c.x-18)|0);X<=Math.min(N-1,(c.x+18)|0);X++){const a=V.cell[Y*N+X];if(a)for(const q of a)if(!q.dead&&q.s<.72&&!DV.trees[q.d].prop)y++}
    if(y+t.trees>=40)return 0;let n=0;const F=Settle.of(t).filter(b=>b.kind==='field');
    for(let k=0;k<46&&n<2;k++){const a=Math.random()*6.283,r=4+Math.random()*14,px=c.x+Math.cos(a)*r,py=c.y+Math.sin(a)*r;if(px<2||py<2||px>=N-2||py>=N-2)continue;const j=(py|0)*N+(px|0),z=V.Z[j],pk=z&&V.pick[z];if(!pk||W.H[j]<W.sea+.016||V.D[j]<.02||!Folk.ok(px,py))continue;
      const sm=V.sample(px,py);if(sm.rv>.14||sm.vo>.06||Hydro.at(px,py)>.01)continue;let u=Math.random()*pk.total,i=0;while(pk.cum[i]<u)i++;const id=pk.ids[i],def=DV.trees[id];if(def.prop||def.dead||def.under)continue;
      if(Settle.blocks(px,py,def.h*.5)||typeof Trails!=='undefined'&&Trails.onPath(px,py)||Settle.list.some(b=>b.kind==='field'&&Math.abs(b.x-px)<2.4&&Math.abs(b.y-.8-py)<2)||V.crowded(px,py,def.w*.8,.3+.15*(1-V.D[j])))continue;
      const s=.45,rot=(Math.random()-.5)*.09,q={x:px,y:py,d:id,w:def.w*s,s,st:0,r:rot,cs:Math.cos(rot),sn:Math.sin(rot),f:Math.random()<.5?-1:1,v:Math.random()*8|0,ph:Math.random()*6.283,u:Math.random(),dead:0,ds:s,cop:1};
      (V.cell[j]||(V.cell[j]=[])).push(q);const ch=V.chunkOf(px|0,py|0);ch.trees.push(q);ch.ver++;ch.sorted=false;Forest.births++;Env.recap(px|0,py|0,px|0,py|0);n++}
    if(n){this.stats.planted+=n;Doings.say(t,'copse',YEAR*40,'The woods round '+t.camp.name+' were gone. The '+t.name+' began to plant young trees and to keep the herds away from them.','settlement')}return n},
  /* straw does not keep: what lies about beyond the need of roofs and beasts rots (fifteen hundred loads lay in one town of two hundred) */
  rot(t){const h=t.res&&t.res.thatch||0,keep=20+t.members.size*.8+(typeof Herd!=='undefined'?Herd.of(t).length*2:0);if(h>keep){const x=(h-keep)*.06;t.res.thatch-=x;Econ.flow(t,'thatch',-x)}},
  day(t){this.clear(t);this.plant(t);this.rot(t)},
};
DV.on('worldReset',()=>Roofs.reset());
DV.on('simStep',()=>{if(Roofs.off||W.time-Roofs.D<DAY&&W.time>=Roofs.D)return;Roofs.D=W.time;for(const t of[...Folk.tribes.values()])if(!t.gone)Roofs.day(t)});
{const B0=Landfull.births;Landfull.births=function(t){const k=B0.apply(this,arguments);return Roofs.off?k:Math.max(.1,k*Roofs.k(t))};
 const S0=Settle.start;Settle.start=function(t,kind,why,o){const d=o&&o.bdef||SHELTER[kind];if(Roofs.off||!d||!t.camp)return S0.apply(this,arguments);
  if(o&&o.replace&&d.cat==='shelter'&&!(typeof Renewal!=='undefined'&&Renewal.go)){const old=Settle.byId.get(o.replace);if(old&&!old.gone&&!Roofs.fits(old,kind)){old.stay=W.time;Roofs.stats.kept++;return null}}
  if(Roofs.WORTH[d.cat]&&!(o&&(o.afar||o.lode||o.pier||o.lv))&&!Sanctum.holds(kind)&&!/kiln|smithy|harbour|naval|well|mill|granary|bakery/.test(kind)&&(!o||!o.replace)&&Roofs.tight(t)&&!(d.cat==='military'&&War.of(t).length)){Roofs.stats.held++;return null}
  return S0.apply(this,arguments)}}
/* ---------- fear and thirst ----------
   Whoever is near death for want of water drinks where they stand at a bank, whatever frightens them, and is not driven from their way to the
   water or the bread more than once in a while. A beast or a giant that stayed near a village kept a whole people running until they died of
   thirst beside the river (31 to 61 deaths in five years in the long run of Phase 10.11). Fire and flood underfoot are fled as before. */
{const F0=Folk.set;Folk.set=function(p,st,tx,ty,run){
  if(st==='flee'&&!Roofs.off&&p&&(p.thirst>.88||p.hunger>.95)&&p.age>=3){const i=this.idx(p),D=typeof Disaster!=='undefined'?Disaster:null;
    if(!D||!(D.burn&&D.burn.has(i))&&!(D.flood&&D.flood.has(i))){
      if(p.thirst>.88&&Eco.atWater(i)){if(p.state==='drink')return;return F0.call(this,p,'drink')}
      if(p.flN>W.time&&p.flN<W.time+30&&/^(seekWater|drink|eat|return|idle|forage|gather)$/.test(p.state))return;p.flN=W.time+16}}
  return F0.apply(this,arguments)}}
