/* ---- src/world/props.js ---- */
'use strict';
/* ===== Props: grass, flowers, bushes, ferns, mushrooms, rocks, ores, crystals, ponds, ice, reeds, lilies, waterfalls =====
   propZone() decides what kind of ground a cell is; each prop in src/content/props.js lists weights per zone (pz) and
   where it may stand (on: land / shore / water / sea). Props share the vegetation chunks, so they are depth-sorted with
   trees, baked at far zoom, and regrow with every terrain edit. Waterfalls come from the river system (Hydro.falls).
   To add a zone: return its name here and give props weights for it. */
const PROP_LABEL={oasis:'Oasis',erg:'Sand sea',hamada:'Stony desert',meadow:'Meadow',spring_meadow:'Flower meadow',autumn_meadow:'Autumn meadow',forest_floor:'Forest floor',ancient_floor:'Ancient forest floor',
  autumn_floor:'Autumn forest floor',spring_floor:'Bluebell wood',taiga_floor:'Taiga floor',savanna:'Savanna',desert:'Desert',tundra:'Tundra',snow:'Snowfield',
  mountain:'Mountain',hills:'Rocky hills',volcanic:'Volcanic ground',beach:'Beach',shore:'Riverbank',marsh:'Marsh',lake:'Lake',reef:'Coral reef',icesea:'Ice sea'};

/* inland fresh water: below sea level, not ocean, and not a sandbar pocket within 2 cells of the ocean */
function isLake(j){const{H,O,sea,N}=W;if(H[j]>=sea||O[j])return false;const x=j%N,y=j/N|0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const a=x+dx,b=y+dy;if(a>=0&&b>=0&&a<N&&b<N&&O[b*N+a])return false}return true}

function propZone(i,x,y){
  const{H,T,O,R,Vo,sea,mtn,N}=W,h=H[i],t=T[i],n=N*N;
  const oz=oasisNear(x+.5,y+.5);if(oz){if(oz.d<oz.o.rs+.4)return null;if(oz.d<oz.o.rg&&h>=sea)return['oasis',.2]}   /* the oasis picture covers its pool and shore */
  if(h<sea){const dep=sea-h;
    if(!isLake(i)){if(t<.2)return['icesea',.007];if(t>.6&&dep>.008&&dep<.06)return['reef',.016];return null}
    return dep<.02?['marsh',.3]:['lake',.035]}
  if(Vo[i]>.15)return['volcanic',.06];
  const b0=bioAt(i,0),b=BIO_BASE[b0];if(b===8)return['snow',b0===11?.008:.02];
  let wet=false;for(let e_=0,d;e_<8&&(d=e_===0?-1:e_===1?1:e_===2?-N:e_===3?N:e_===4?-N-1:e_===5?-N+1:e_===6?N-1:N+1,true);e_++){const j=i+d;if(j>=0&&j<n&&(R[j]||isLake(j))){wet=true;break}}
  if(wet&&t>.25&&b!==4)return['shore',.34];                     // lake and river banks
  if(b===1)return['beach',.025];
  if(b===6)return['mountain',.11];
  if(b===5)return['tundra',.07];
  if(b===4){const du=W.DU?W.DU[i]:0;if(du>.3)return['erg',.006];                          /* sand sea: bare dunes, a tumbleweed, a tuft */
    if(W.HA&&W.HA[i])return['hamada',.022];         /* stony desert: rocks, spires, scrub */
    return['desert',.016]}                                                                     /* desert scrub: cacti, agave, creosote */
  if((h-sea)/(mtn-sea)>.72&&Veg.rnd(x,y,991)<.35)return['hills',.07];
  const dd=Veg.DD?Veg.DD[i]:255;if(dd<12&&Veg.rnd(x,y,556)<1-dd/12)return['savanna',.1];   /* the desert's edge: dry grass, dry bushes, deadwood */
  const vz=Veg.znames[Veg.Z[i]];if(b0===9)return[W.T[i]>.52||Veg.rnd(x,y,557)<.45?'savanna':'meadow',.1];   /* steppe: tufts, dry bushes, a few flowers */
  if(b===3)return[{ancient:'ancient_floor',autumn:'autumn_floor',spring:'spring_floor',cold:'taiga_floor',frost:'taiga_floor'}[vz]||'forest_floor',.32];
  const m={savanna:'savanna',spring:'spring_meadow',autumn:'autumn_meadow',cold:'tundra',frost:'tundra'}[vz]||'meadow';
  return[m,m==='savanna'?.12:m==='tundra'?.07:.26];
}

const Props={
  pick:{},
  /* the oasis pictures, one on each oasis pool (W.oases); depth-sorted with the people and trees round them */
  oases(){this.oa=[];if(!W.oases)return;for(const o of W.oases){const ti=DV.trees.findIndex(d=>d.id===o.kind);if(ti<0)continue;
    this.oa.push({x:o.x,y:o.y,d:ti,s:1,f:1,v:0,cs:1,sn:0,st:2,r:0,ph:0,u:1,w:DV.trees[ti].w,oasis:o})}},
  collect(vis,x0,x1,y0,y1){if(!this.oa)return;for(const t of this.oa){const R=t.oasis.rs+2;if(t.x<x0-R||t.x>x1+R||t.y<y0-R||t.y>y1+R)continue;
    t.sx=Iso.sx(t.x,t.y);t.sy=Iso.sy(t.x,t.y);t.dk=t.x+t.y-t.oasis.rs*1.2;t.oa=1;vis.push(t)}},   /* sorted by its back edge: whoever stands on it is drawn over it */
  drawFar(pc){if(!this.oa)return;ctx.setTransform(1,0,0,1,0,0);for(const t of this.oa){const sx=Iso.sx(t.x,t.y),sy=Iso.sy(t.x,t.y),R=DV.trees[t.d].w*pc;
    if(sx<-R||sx>cv.width+R||sy<-R||sy>cv.height+R)continue;Trees.drawTree(ctx,t,sx,sy,pc,0)}},
  init(){
    this.pick={};
    DV.trees.forEach((d,ti)=>{if(!d.prop)return;for(const z in d.pz){if(!(d.pz[z]>0))continue;const p=this.pick[z]||(this.pick[z]={ids:[],cum:[],total:0});p.total+=d.pz[z];p.ids.push(ti);p.cum.push(p.total)}});
    this.falls={};for(const id of['waterfall_small','waterfall_tiered','waterfall_tall','waterfall_frozen'])this.falls[id]=DV.trees.findIndex(d=>d.id===id);
  },
  fits(def,px,py){
    const s=Veg.sample(px,py),sea=W.sea,c=Hydro.at(px,py),bk=Hydro.bank;
    if(def.on==='sea')return s.h<sea-.008;
    if(def.on==='water')return s.h<sea-.002||(c>.95&&Hydro.dep>.6);
    if(def.on==='shore')return(c>.02&&c<.75)||bk>.3||Math.abs(s.h-sea)<.012;
    return s.h>=sea+.012&&c<.02&&bk<.55&&s.vo<.5;
  },
  crowded(px,py,w,big){
    const N=W.N,cx=px|0,cy=py|0;
    for(let y=Math.max(0,cy-3);y<=Math.min(N-1,cy+3);y++)for(let x=Math.max(0,cx-3);x<=Math.min(N-1,cx+3);x++){const i=y*N+x;
      const a=Veg.pcell[i];if(a)for(const t of a){const m=.32*(w+t.w);if((t.x-px)**2+(t.y-py)**2<m*m)return true}
      const b=Veg.cell[i];if(b)for(const t of b){const m=big?.45*(w+t.w):.16*t.w;if((t.x-px)**2+(t.y-py)**2<m*m)return true}}
    return false;
  },
  add(ti,px,py,sc,x,y,k){
    const d=DV.trees[ti],rot=(Veg.rnd(x,y,k+6)-.5)*.08,
      t={x:px,y:py,d:ti,w:d.w*sc,s:sc,st:2,r:rot,cs:Math.cos(rot),sn:Math.sin(rot),f:d.noflip||Veg.rnd(x,y,k+7)<.5?1:-1,v:0,ph:Veg.rnd(x,y,k+4)*6.283,u:1,dead:0,prop:1};
    const i=(py|0)*W.N+(px|0);(Veg.pcell[i]||(Veg.pcell[i]=[])).push(t);const c=Veg.chunkOf(px|0,py|0);c.trees.push(t);c.ver++;c.sorted=false;
  },
  scatter(x0,y0,x1,y1){
    const N=W.N;x0=Math.max(0,x0);y0=Math.max(0,y0);x1=Math.min(N-1,x1);y1=Math.min(N-1,y1);
    for(const f of Hydro.falls){if(f.x<x0||f.x>=x1+1||f.y<y0||f.y>=y1+1)continue;            // waterfalls where rivers drop
      const id=f.cold?'waterfall_frozen':f.w<.9?'waterfall_small':f.w<1.5?'waterfall_tiered':'waterfall_tall',ti=this.falls[id];
      if(ti>=0)this.add(ti,f.x,f.y,cl(f.w/1.1,.85,1.35),f.x|0,f.y|0,700)}
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const r=propZone(y*N+x,x,y);if(!r)continue;const pk=this.pick[r[0]];if(!pk)continue;
      for(let k=0;k<2;k++){const o=500+k*11;if(Veg.rnd(x,y,o)>r[1])continue;
        const px=x+Veg.rnd(x,y,o+1),py=y+Veg.rnd(x,y,o+2),u=Veg.rnd(x,y,o+3)*pk.total;let j=0;while(pk.cum[j]<u)j++;
        const ti=pk.ids[j],d=DV.trees[ti];if(!this.fits(d,px,py))continue;
        const sc=.82+.36*Veg.rnd(x,y,o+5),w=d.w*sc;if(this.crowded(px,py,w,d.h>=.9||w>1.3))continue;
        this.add(ti,px,py,sc,x,y,o)}
    }
  },
  describe(x,y){const a=Veg.pcell[y*W.N+x];if(!a||!a.length)return'';const c={};for(const t of a){const n=DV.trees[t.d].name;c[n]=(c[n]||0)+1}return Object.entries(c).map(([k,n])=>n>1?n+' x '+k:k).join(', ')}
};

;
