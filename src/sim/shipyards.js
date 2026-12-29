/* ---- src/sim/shipyards.js ---- */
'use strict';
/* ===== The shipyards =====
   Five pictures from the player of this world (content/royal_art.js): on the coasts of the temperate lands a small yard, a larger one, and the great yard of
   the navy with its dry dock; for the peoples of the desert the yard with the clay tower and their own great yard. Each stands where the picture says: the
   slipways in the water, the sheds on dry land.
     the shipyard   a people of twenty that builds plank ships (era 3, Shipbuilding) and has launched two boats has one built on the shore by its pier.
                    Ships are built a third faster there; the larger yard (a people of 34, six launches) is two thirds faster. The shipwrights work in it.
     the naval yard the works of the war harbour (navy.js) are the great yard now, if the shore has room for it: eleven cells from end to end. Where it has
                    not, the old small one is built as before; a small one that stands is replaced when the people is large enough.
   Without a fitting shore within fourteen cells of the pier no yard is built, and ships are built at the pier as before.
   State: b.bdef.yd=1, b.wr (ships built there), t.yardWhy. */
Object.assign(SHELTER,{shipyard:{name:'Shipyard',cat:'workshop',cap:0,cost:{wood:22,stone:6},work:110,foot:8.4,fn:'Slipways, a crane and a shed for the shipwrights: ships are built a third faster here.'}});
SKIN_DEFAULT.shipyard='carpentry';if(typeof BUILD_PRI!=='undefined')BUILD_PRI.shipyard=40;
const YARDS={yard_small:{foot:8.4,sp:1.33},yard_mid:{foot:9.5,sp:1.66},yard_dry:{foot:8.4,sp:1.5},yard_great:{foot:12.4,great:1},yard_dry_great:{foot:12.4,great:1}};
for(const k in YARDS)if(CIV_SPRITES[k]&&!SKIN_ART.includes(k))SKIN_ART.push(k);
const Yards={
  on(){return!!CIV_SPRITES.yard_small},
  art(t,k){const d=Skins.desert(t);return k==='great'?d?'yard_dry_great':'yard_great':d?'yard_dry':k==='mid'?'yard_mid':'yard_small'},
  of(t){return Settle.of(t).find(b=>b.kind==='shipyard'&&b.done&&!b.abandoned)||null},
  is(b){return!!b&&!!b.bdef&&!!b.bdef.yd},
  /* what must be land (1) and what water (-1) under the picture, a: to the lower right, c: to the lower left, both -1..1 */
  zone(great,a,c){if(great){const v=(a+c)/2;return v<.05?1:v>.5?-1:0}const u=(a-c)/2,v=(a+c)/2;return u-.35*v>.12?1:u-.2*v<-.22?-1:0},
  /* the place on the shore for a yard: [x, y, mirrored] */
  spot(t,great,foot){const P=Sea.pier(t);if(!P)return null;const p=P.pier,c=t.camp,reg=Eco.region(c.x,c.y),N=W.N,H=foot*.354,B=Settle.list.filter(b=>!b.gone&&b.kind!=='pier'&&Math.abs(b.x-p.x)<32&&Math.abs(b.y-p.y)<32),L=PIER_ART[P.skin]||4.5,sea=(x,y)=>x>2&&y>2&&x<N-2&&y<N-2&&W.H[(y|0)*N+(x|0)]<W.sea,dry=(x,y)=>{const i=(y|0)*N+(x|0);return Folk.ok(x,y)&&W.H[i]>=W.sea&&!Eco.Wet[i]&&Eco.Ac[i]<=1};let best=null,bs=-1e9;
    for(let dy=-14;dy<=14;dy+=.7)for(let dx=-14;dx<=14;dx+=.7){const x=p.x+dx,y=p.y+dy,d=Math.hypot(dx,dy);if(d>14||!dry(x,y)||Eco.region(x,y)!==reg||Math.hypot(x-c.x,y-c.y)<foot*.5+2.6)continue;
      /* clear of the pier and its deck */let bad=0;for(let k=0;k<=5&&!bad;k++){const a=p.x+p.dx*L*k/5-x,b=p.y+p.dy*L*k/5-y;if(Math.max(Math.abs(a),Math.abs(b))<H+.7)bad=1}if(bad)continue;
      const Z=[];for(const b of B)if(Math.max(Math.abs(b.x-x),Math.abs(b.y-y))<((b.kind==='field'?2.2:Settle.wide(b)||1)+foot)*.354+.3){Z.push(b);if(Z.length>(great?9:4)||!Royals.ruin(b)&&(b.tribe!==t.id||!(Royals.poor(b)||great&&(Royals.yields(t,b)&&b.kind!=='noble_house'||b.kind==='naval_yard'&&b.done&&!this.is(b))))){bad=1;break}}if(bad||typeof Fort!=='undefined'&&Fort.blocks(x,y,foot*.42)||t.holy&&Sanctum.inside(t.holy,x,y,foot*.5)||(t.graves||[]).some(g=>Math.hypot(g.x-x,g.y-y)<foot*.45))continue;
      for(const m of great?[0]:[0,1]){let ln=0,l=0,wn=0,w=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const a=i*.45,q=j*.45,z=m?this.zone(great,q,a):this.zone(great,a,q);if(!z)continue;const X=x+a*H,Y=y+q*H;if(z>0){ln++;if(dry(X,Y))l++}else{wn++;if(sea(X,Y))w++}}
        l/=ln;w/=wn;if(l<.8||w<(great?.6:.66))continue;/* and open water before the slipway */const o=great?[1.7,1.7]:m?[1.9,-.4]:[-.4,1.9];if(!sea(x+o[0]*H,y+o[1]*H))continue;
        const s=l*6+w*7-d*.22-Math.hypot(x-c.x,y-c.y)*.12-Z.length*1.6-(Z.some(b=>b.kind==='naval_yard')?6:0);if(s>bs){const D=this.door(x,y,foot,this.art(t,great?'great':'small'),m);if(!Folk.ok(D[0],D[1])||Eco.region(D[0],D[1])!==reg)continue;bs=s;best=[x,y,m];best.Z=Z}}}
    return best},
  door(x,y,f,k,m){const D=CIV_SPRITES[k].door,o=(D[0]-.5)*(m?-1:1),q=Iso.un(o*f,f/4*(1-2*Math.abs(o))+.12);return[x+q[0],y-.3+q[1]]},
  bdef(t,k){const s=this.art(t,k),Y=YARDS[s];return k==='great'?Object.assign({},SHELTER.naval_yard,{name:'Great naval yard',foot:Y.foot,big:1,yd:1,cost:{wood:34,stone:22,metal:2},work:190,fn:'A dry dock behind gates, a tread-wheel crane, smithies, sheds and moorings: three more places for warships, which are built and mended faster here.'}):Object.assign({},SHELTER.shipyard,{name:k==='mid'?'Large shipyard':'Shipyard',foot:Y.foot,big:1,yd:1,cost:k==='mid'?{wood:28,stone:14,metal:1}:SHELTER.shipyard.cost,work:k==='mid'?150:110,fn:'Slipways, a crane and a shed for the shipwrights: ships are built '+(Y.sp>1.6?'two thirds':Y.sp>1.4?'half as fast again':'a third')+(Y.sp>1.4&&Y.sp<1.6?'':' faster')+' here.'})},
  /* asked with the needs of the harbour (Sea.need) */
  need(t,ppl,mine){if(!this.on()||(t.era||1)<3||!t.knows.shipbuilding||t.moving||!Sea.pier(t)||mine.some(b=>this.is(b)&&!b.done))return null;const n=ppl.length,ns=t.noSite||(t.noSite={}),b=mine.find(b=>b.kind==='shipyard'),r=t.res,mk=(kind,k,xy,why)=>({kind,why,Z:xy.Z,xy:[xy[0],xy[1]],mir:xy[2]?1:0,skin:this.art(t,k),bdef:this.bdef(t,k)});
    if(!b){if(n<20||(t.shipsBuilt||0)<2||ns.shipyard&&W.time-ns.shipyard<YEAR*1.5||!Mining.stocked(r,SHELTER.shipyard.cost,.3))return null;const s=this.spot(t,0,YARDS[this.art(t,'small')].foot);if(!s){ns.shipyard=W.time;return null}return mk('shipyard','small',s,'the shipwrights of '+t.camp.name+' need slipways and a shed')}
    if(b.done&&b.skin==='yard_small'&&!Skins.desert(t)&&n>=34&&(t.shipsBuilt||0)>=6&&Mining.stocked(r,{wood:28,stone:14},.5))return mk('shipyard','mid',[b.x,b.y,b.mir],'the ships have outgrown the old yard');
    const o=mine.find(b=>b.kind==='naval_yard'&&b.done&&!this.is(b));if(o&&n>=34&&!(ns.great&&W.time-ns.great<YEAR*2)&&Mining.stocked(r,{wood:34,stone:22},.4)){const s=this.spot(t,1,YARDS.yard_great.foot);if(!s){ns.great=W.time;return null}return mk('naval_yard','great',s,'the warships need a dry dock')}
    return null},
  /* where in the yard the shipwrights stand: on its dry side */
  stand(b,p){const h=Settle.wide(b)*.354*.86,reg=Eco.region(p.x,p.y);for(let k=0;k<26;k++){const x=b.x+(Math.random()*2-1)*h,y=b.y+(Math.random()*2-1)*h;if(Folk.ok(x,y)&&Eco.region(x,y)===reg)return[x,y]}return null},
  near(t){const b=this.of(t),P=b&&Sea.pier(t);return P?b:null},
  /* the ground of the yards, where no ship lies at anchor */
  under(x,y){for(const b of this.L||[]){const h=Settle.wide(b)*.354+.5;if(Math.abs(b.x-x)<h&&Math.abs(b.y-y)<h)return true}return false}
};
{const N=Sea.need;Sea.need=function(t,ppl,mine){return N.apply(this,arguments)||Yards.need(t,ppl,mine)};
 /* the navy asks for its yard: the great one, if the shore has room */
 const NS=Navy.site;Navy.site=function(t,foot){const r=NS.apply(this,arguments);if(foot===SHELTER.naval_yard.foot&&Yards.on()){const n=t.members.size,ns=t.noSite||{};Yards.put=n>=30&&!(ns.great&&W.time-ns.great<YEAR*2)?Yards.spot(t,1,YARDS.yard_great.foot):null;if(Yards.put){Yards.putT=t.id;return r||[Yards.put[0],Yards.put[1]]}}return r};
 const S=Settle.start;Settle.start=function(t,kind,why,o){const p=Yards.put;if(kind==='naval_yard'&&p&&Yards.putT===t.id&&!(o&&o.bdef)){Yards.put=null;o=Object.assign({},o,{Z:p.Z,xy:[p[0],p[1]],mir:p[2]?1:0,skin:Yards.art(t,'great'),bdef:Yards.bdef(t,'great')});return S.call(this,t,kind,why,o)}return S.apply(this,arguments)};
 /* small houses on the shore make way for it */
 const S1=Settle.start;Settle.start=function(t,kind,why,o){const Z=o&&o.Z;if(Z&&Z.length&&Royals.clear(t,Z))Folk.event(t,(Z.length>1?'Some buildings':'A building')+' by the water at '+t.camp.name+' had to make way for the ships; the timber was given back to those they belonged to.','building');return S1.apply(this,arguments)};
 /* a new yard takes the place of the old */

 const F=Settle.finish;Settle.finish=function(b,t){const r=F.apply(this,arguments);if(b.kind==='shipyard'||b.kind==='naval_yard'&&Yards.is(b)){for(const o of this.of(t).slice())if(o!==b&&o.kind===b.kind&&o.done){const c=this.def(o).cost||{};for(const k in c)t.res[k]=(t.res[k]||0)+c[k]*.4;b.wr=(b.wr||0)+(o.wr||0);this.remove(o)}}return r};
 /* built from its dry side */
 const A=Settle.workAt;Settle.workAt=function(p,b){if(Yards.is(b)){const s=Yards.stand(b,p);if(s){Folk.set(p,'build',s[0],s[1]);p.tgt=b.id;return true}}return A.apply(this,arguments)};
 const P=Skins.pick;Skins.pick=function(b){if(Yards.is(b)){const t=Folk.tribes.get(b.tribe),d=t?this.desert(t):/dry/.test(b.skin||''),g=b.kind==='naval_yard';return g?d?'yard_dry_great':'yard_great':d?'yard_dry':b.skin==='yard_mid'?'yard_mid':'yard_small'}return P.apply(this,arguments)};
 /* the shipwrights work in the yard; the hull lies by the pier as before */
 const J=Sea.job;Sea.job=function(p,t){const r=J.apply(this,arguments);if(r&&p.state==='shipbuild'&&p.stT<.01){const b=Yards.near(t),s=b&&Yards.stand(b,p);if(s){Folk.set(p,'shipbuild',s[0],s[1])}}return r};
 const W1=Sea.work;Sea.work=function(p,t,dt){let k=1;if(p.state==='shipbuild'&&t&&t.yard){const b=Yards.of(t);if(b&&Math.max(Math.abs(b.x-p.x),Math.abs(b.y-p.y))<Settle.wide(b)*.45){k=(YARDS[Skins.of(b)]||{sp:1.33}).sp||1.33;b.hot=W.time}}return W1.call(this,p,t,dt*k)};
 const H=Sea.launch;Sea.launch=function(t,y){const s=H.apply(this,arguments),war=SHIPS[y.k].use==='war',b=war&&Settle.of(t).find(b=>b.kind==='naval_yard'&&b.done&&Yards.is(b))||Yards.of(t);if(b)b.wr=(b.wr||0)+1;return s};
 /* ships keep off the slipways */
 const L=Sea.slot;Sea.slot=function(t){Yards.L=Settle.of(t).filter(b=>Yards.is(b));if(!Yards.L.length)return L.apply(this,arguments);const o=this.open;this.open=function(x,y){return o.call(Sea,x,y)&&!Yards.under(x,y)};try{return L.apply(this,arguments)}finally{if(Object.prototype.hasOwnProperty.call(this,'open'))this.open=o}}}
;
