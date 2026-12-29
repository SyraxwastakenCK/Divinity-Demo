/* ---- src/sim/renewal.js ---- */
'use strict';
/* ===== A new age, and the old houses =====
   When a people enters a new age its towns do not change in a day. The families pull the old huts down one after another and build in the
   manner of the time, on the same ground:
     - who begins: households with means and the houses near the hearth; the shacks of the poor come last, when the family has the means
     - how fast:   spread over about ten years, one house at a time in a small place, up to four in a town
     - when not:   without the timber, stone and clay for it, without food in store, in a siege, or while many sleep in the open
     - the old house is not lost: two fifths of what it was made of goes into the new one, and it is taken down before the eyes of the player
     - where the house of the age is too broad for the old ground, a narrower one with fewer beds is built there
   The families do this themselves, beside whatever the chief has ordered (the same hands as Urban.homes). t.renew: {e age, at, n0 old houses
   then, k begun, f told of the beginning}. Renewal.off=1 switches it off: then only the chief's old rule is left (Tech.need). */
const Renewal={off:0,D:-1e9,SPAN:10,go:0,stats:{begun:0,poor:0,held:0,narrow:0},
  reset(){this.D=-1e9;this.go=0;this.stats={begun:0,poor:0,held:0,narrow:0}},
  /* the age a house belongs to */
  TWO:/^(pit_dwelling|hide_longhouse|log_house|stilt_house|stilt_hut|daub_house|thatch_lodge|round_mud_hut|two_storey_hut|hut_compound|timber_house|cottage)$/,
  age(k){const d=SHELTER[k];return d.era||(this.TWO.test(k)?2:1)},
  home(b){const d=SHELTER[b.kind];return!!d&&d.cat==='shelter'&&!d.natural&&!d.noble&&b.done&&!b.gone&&!b.abandoned&&!b.item&&!/^(chief_lodge|priest_house|farmstead|noble_house)$/.test(b.kind)},
  SHY:/^(shack|turf_hut)$/,   /* a matter of poverty, not of age: they are not counted, and come last */
  old(b,t){return this.home(b)&&!this.SHY.test(b.kind)&&this.age(b.kind)<Math.min(8,t.era||1)},
  /* the houses of the age, the one least seen first */
  kinds(t,M){const e=t.era||1,c=k=>M.filter(b=>b.kind===k).length;if(e>=3){const k0=Tech.house(t,M),E=ERA_HOUSES[Math.min(8,e)],ci=Eco.idx(t.camp),T=Env.temp(ci,true),h=HAB[Env.hk[ci]],L=(T<.3?E.cold:h==='wetland'?E.wet:h==='desert'||h==='savanna'||T>.74?E.dry:E.any)||E.any;
      const S=(a,b)=>c(a)-c(b);return[k0,...L.filter(k=>k!==k0).sort(S),...(e>=4?['timber_house2','thatch_house','thatch_house2','stone_cottage'].filter(k=>!L.includes(k)).sort(S):[])]}   /* who cannot pay for the house of the age takes the one before it */
    const i=Eco.idx(t.camp),T=Env.temp(i,true),h=HAB[Env.hk[i]];return(T<.3?['pit_dwelling','hide_longhouse','log_house']:h==='wetland'||Settle.wetNear(t.camp)>=6?['stilt_house','daub_house']:h==='desert'||h==='savanna'||T>.74?['round_mud_hut','daub_house','cottage']:['daub_house','thatch_lodge','round_mud_hut','two_storey_hut','hut_compound','timber_house']).sort((a,b)=>c(a)-c(b))},
  /* what is in store, with two fifths of the old house */
  can(t,kind,old){const c=SHELTER[kind].cost||{},o=Settle.def(old).cost||{};for(const k in c)if(c[k]>(t.res[k]||0)+(o[k]||0)*.4+.5)return false;return true},
  day(t){if(!Roofs.set(t)||(t.era||1)<2||!t.members.size)return;const M=Settle.of(t),e=typeof Antiquity!=='undefined'?Antiquity.stage(t):t.era,O=M.filter(b=>this.old(b,t));let R=t.renew;
    if(!R||R.e!==e)R=t.renew={e,at:W.time,n0:O.length,k:0,f:0};const X=O.length>2?[]:M.filter(b=>this.home(b)&&this.SHY.test(b.kind)&&b.hh&&(b.hh.w||0)>=.3);if(!O.length){if(R.f===1&&!M.some(b=>b.from&&!b.done)){R.f=2;Folk.event(t,'No house of an older age stands in '+t.camp.name+' any more.','building')}if(!X.length||(t.homeless||0)>t.members.size*.06)return}
    const U=Urban.of(t),L=(U.own||[]).map(id=>Settle.byId.get(id)).filter(b=>b&&!b.done&&!b.gone),mine=L.filter(b=>b.from).length,H=M.filter(b=>this.home(b)).length;
    if(O.length&&R.k>=Math.ceil(Math.max(R.n0,O.length)*Math.min(1,((W.time-R.at)/YEAR+.4)/this.SPAN))&&W.time-R.at<YEAR*this.SPAN||mine>=Math.min(4,Math.ceil(H/14)))return;
    if(Econ.days(t)<2||typeof Siege!=='undefined'&&Siege.shut(t)||(t.homeless||0)>t.members.size*.15&&mine){this.stats.held++;return}
    const c=t.camp,v=b=>(this.SHY.test(b.kind)?-9:0)+(b.hh&&b.hh.w||0)*1.4-Math.hypot(b.x-c.x,b.y-c.y)*.05-(this.age(b.kind)-1)*1.2,Q=O.concat(X).filter(b=>t.project!==b.id&&!M.some(q=>q.replace===b.id)).sort((a,b)=>v(b)-v(a)),K=this.kinds(t,M);
    for(const old of Q.slice(0,4)){const crowd=(t.homeless||0)>t.members.size*.15,a=Settle.def(old);let kind=null,narrow=0;for(const k of K){const d=SHELTER[k];if(!d||this.age(k)<=this.age(old.kind)||!this.can(t,k,old)||crowd&&d.cap<=a.cap)continue;const nr=d.foot>a.foot+.02&&!Roofs.fits(old,k)?1:0;if(!kind||narrow&&!nr){kind=k;narrow=nr}if(!nr)break}
      if(!kind){this.stats.poor++;continue}
      const d=SHELTER[kind],o={replace:old.id,xy:[old.x,old.y],quiet:1};if(narrow){o.bdef=Object.assign({},d,{foot:a.foot,big:a.big||SHELTER[old.kind].big||d.big,cap:Math.max(Math.min(a.cap,d.cap),d.cap-2)});this.stats.narrow++}
      const face=Skins.of(old),w=Settle.wide(old),mir=old.mir,p=t.project;let b=null;this.go=1;try{b=Settle.start(t,kind,'the old house belongs to another age',o)}finally{this.go=0;t.project=p}if(!b)continue;
      b.from=face;b.fromW=+w.toFixed(2);b.fromM=mir?1:0;b.own=1;(U.own||(U.own=[])).push(b.id);R.k++;this.stats.begun++;
      if(!R.f){R.f=1;Folk.event(t,'The old houses at '+c.name+' belong to another age. One after another the families pull them down and build in the manner of the new time.','building')}return}},
  tick(){for(const t of[...Folk.tribes.values()])if(!t.gone)this.day(t)},
  /* for the panel of the town */
  count(t){const M=Settle.of(t).filter(b=>this.home(b));return[M.filter(b=>this.old(b,t)).length,M.length]},
  /* ---------- the old house comes down ---------- */
  FALL:.16,
  draw(g,b,x,y,w,h,pc){const M=BuildArt.img[b.from],D=CIV_SPRITES[b.from];if(!M||!D)return;const ow=b.fromW/Math.max(.1,Settle.wide(b))*w,oh=ow*D.h/D.w,ox=b.sx-ow/2,oy=b.sy-(w-ow)*.25-oh*D.ay,k=cl((b.prog||0)/this.FALL);let l=M.length-1;while(l>0&&M[l].height<oh)l--;const im=b.fromM?BuildArt.mirror(M[l]):M[l];
    if(k<=.02){g.drawImage(im,ox,oy,ow,oh);return}
    const n=18,r=i=>((Math.sin(i*12.9898+(b.id%997)*78.233)*43758.5453)%1+1)%1;g.save();g.beginPath();g.moveTo(ox,oy+oh);for(let i=0;i<=n;i++){const q=ox+ow*i/n,t=oy+oh*Math.min(1,(k*.93)+(r(i)-.5)*.13*Math.min(1,k*6)*(1-k*.6));g.lineTo(q,t);if(i<n)g.lineTo(q+ow/n*(.35+r(i+9)*.5),t+(r(i+60)-.5)*oh*.02)}g.lineTo(ox+ow,oy+oh);g.closePath();g.clip();g.drawImage(im,ox,oy,ow,oh);g.restore();
    BuildArt.spr(g,'mat_logs',b.sx+ow*.42,b.sy+pc*.08,pc*(.5+k*.5),b.id%2)},
};
DV.on('worldReset',()=>Renewal.reset());
DV.on('simStep',()=>{if(Renewal.off||W.time-Renewal.D<DAY&&W.time>=Renewal.D)return;Renewal.D=W.time;try{Renewal.tick()}catch(e){console.error('renewal: '+(e.stack||e))}});
{const S0=BuildArt.site;BuildArt.site=function(g,b,im,x,y,w,h,pc,D){if(b.from&&(b.prog||0)<Renewal.FALL&&CIV_SPRITES[b.from]&&this.img[b.from])return Renewal.draw(g,b,x,y,w,h,pc);return S0.apply(this,arguments)};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);Renewal.D=W.time;return r}}
