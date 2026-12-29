/* ---- src/sim/strategic.js ---- */
'use strict';
/* ===== Strategic places (Phase 6.0) =====
   Some places on a map are worth more than others: the pass that is the only way through the mountains, the strait every
   ship must sail through, the neck of land between two countries, the narrow road between a cliff and the sea, a valley
   closed in by hills, a sheltered bay. They are found on the land as it is (scan), by one question: if this spot were
   closed, how far would people have to go round? So an old world has them too, and a god who digs a channel or raises a
   mountain makes and unmakes them.
   What they are for
     names    the first people to hold a place names it in its own tongue, and the name stays
     holding  a people holds a place that lies in its land, or that it guards from close by (Phase 6: with a garrison)
     toll     traders and ships of others who go through pay the holder a share of what they carry
     war      an enemy who must come through a pass held against him comes through it at a cost (War)
     home     peoples looking for a place to live like a valley, a bay, and the neighbourhood of a pass or a strait
   Phase 8 added the ford (the only shallow place of a deep river), the heights that look over the land, the oasis and
   the mouth of a river, and what all of them do every day:
     soil     fields bear more in a valley, at a river mouth, by a ford and round an oasis (Farm.fert)
     fish     a bay and a river mouth are full of fish (haul)
     rest     traders on the road drink and rest at an oasis or a ford; whoever holds it hears the news of the world
     lookout  a people that holds the heights sees an army before it has pitched its tents, and wild beasts from afar
     outpost  the holder builds a post there, in steps: a watch, then a tower, then a fort (S.post). It makes the place
              harder to take, and falls to whoever takes the place
     war      peoples fight for the place itself (war goal 'place'), and the victor keeps it (cede)
     blows    men who stand higher hit better, men who stand in the water of a ford hit worse (ground)
   Later modules (6.1 garrisons, 6.2 campaigns, 6.6 occupation) read Strategic.list, of(t), between(a,b). */
const STRAT_KINDS={
  pass:{name:'Pass',land:1,desc:'the way through the mountains',col:'#d9a35c',feat:'mountain',shield:.3},
  narrows:{name:'Narrows',land:1,desc:'a narrow road between the heights and the water',col:'#d98a5c',feat:'mountain',shield:.25},
  isthmus:{name:'Neck',land:1,desc:'the only land between two countries',col:'#e2d06a',feat:'sea',shield:.25},
  strait:{name:'Strait',land:0,desc:'the narrow water between two seas',col:'#6fd0e6',feat:'sea',shield:0},
  valley:{name:'Valley',land:1,desc:'good land closed in by mountains',col:'#8fd06a',feat:'valley',shield:0,soil:.1,use:'sheltered fields that bear more'},
  bay:{name:'Bay',land:0,desc:'sheltered water, a harbour made by nature',col:'#a9c8f0',feat:'sea',shield:0,fish:1.35,use:'fish in plenty'},
  ford:{name:'Ford',land:1,desc:'the shallow place where a deep river can be crossed',col:'#9fd8d0',feat:'river',shield:.3,soil:.06,use:'the only crossing: tolls, water for the road, a bad place to attack over'},
  hill:{name:'Heights',land:1,desc:'high ground that looks over all the land around',col:'#e8c98a',feat:'mountain',shield:.22,sight:19,use:'armies and beasts are seen from afar, and men fight better from above'},
  oasis:{name:'Oasis',land:1,desc:'sweet water and shade in the middle of the desert',col:'#7fe0a0',feat:'lake',shield:.18,soil:.2,use:'water, dates and rest for every caravan and army that crosses the desert'},
  mouth:{name:'River Mouth',land:1,desc:'where the river meets the sea: silt, reeds and fish',col:'#8fc6e8',feat:'river',shield:.1,soil:.14,fish:1.4,use:'deep silt for the fields, and fish'},
};
const Strategic={
  list:[],nid:1,dirty:1,acc:0,at:-1e9,
  reset(){this.list=[];this.nid=1;this.dirty=1;this.run=null;this.slow=0;this.acc=0;this.at=-1e9;this.big=null},
  get(id){return this.list.find(s=>s.id===id)||(typeof Infra!=='undefined'?Infra.head(id):undefined)},
  of(t){return this.list.filter(s=>s.by===t.id)},
  title(s){return s.road?s.name:s.name?s.name+' '+STRAT_KINDS[s.k].name:(s.k==='hill'?'the nameless ':'a nameless ')+STRAT_KINDS[s.k].name.toLowerCase()},
  /* ---------- finding them ---------- */
  /* distance to the nearest blocked cell (chamfer, in cells) */
  dist(ok,n){const D=new Float32Array(n*n).fill(1e4);for(let i=0;i<n*n;i++)if(!ok[i])D[i]=0;const q=1.41421;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;if(!D[i])continue;let v=D[i];if(x)v=Math.min(v,D[i-1]+1);if(y){v=Math.min(v,D[i-n]+1);if(x)v=Math.min(v,D[i-n-1]+q);if(x<n-1)v=Math.min(v,D[i-n+1]+q)}D[i]=v}
    for(let y=n-1;y>=0;y--)for(let x=n-1;x>=0;x--){const i=y*n+x;if(!D[i])continue;let v=D[i];if(x<n-1)v=Math.min(v,D[i+1]+1);if(y<n-1){v=Math.min(v,D[i+n]+1);if(x<n-1)v=Math.min(v,D[i+n+1]+q);if(x)v=Math.min(v,D[i+n-1]+q)}D[i]=v}return D},
  /* the necks of a grid: narrow places with room on both sides that are far to go round. Returns [x,y,half width,detour] */
  necks(...a){return Slices.all(this.necksRun(...a))},
  *necksRun(ok,n,maxw,win,room,far,apart){let ops=0;const D=this.dist(ok,n),C=[];yield;for(let y=3;y<n-3;y++)for(let x=3;x<n-3;x++){const i=y*n+x,d=D[i];if(d<.9||d>maxw)continue;if(D[i-1]>d+.01&&D[i+1]>d+.01||D[i-n]>d+.01&&D[i+n]>d+.01||D[i-n-1]>d+.01&&D[i+n+1]>d+.01||D[i-n+1]>d+.01&&D[i+n-1]>d+.01||D[i-1]===d&&D[i+1]===d&&(D[i-n]<d&&D[i+n]<d)||D[i-n]===d&&D[i+n]===d&&(D[i-1]<d&&D[i+1]<d))C.push([d,i])}
    C.sort((a,b)=>a[0]-b[0]);const out=[],S=new Int32Array(n*n),Q=new Int32Array(n*n),G=new Int32Array(n*n);let st=0,tries=0;yield;
    for(const[d,c]of C){const cx=c%n,cy=c/n|0;if(out.some(o=>Math.hypot(o[0]-cx,o[1]-cy)<apart)||tries>1600)continue;tries++;if(ops>6000){ops=0;yield}
      /* close a disc here: does the country round it fall apart? */
      const r=d+1.05,shut=(x,y)=>(x-cx)**2+(y-cy)**2<=r*r,parts=[];st++;for(let k=0;k<20;k++){const a=k/20*6.283,x=Math.round(cx+Math.cos(a)*(r+1)),y=Math.round(cy+Math.sin(a)*(r+1));if(x<0||y<0||x>=n||y>=n)continue;const s=y*n+x;if(!ok[s]||S[s]===st||shut(x,y))continue;
        let h=0,t=0;Q[t++]=s;S[s]=st;while(h<t){const i=Q[h++],X=i%n,Y=i/n|0;for(let e=0;e<4;e++){const u=e===0?X-1:e===1?X+1:X,v=e===2?Y-1:e===3?Y+1:Y;if(u<0||v<0||u>=n||v>=n||Math.abs(u-cx)>win||Math.abs(v-cy)>win)continue;const j=v*n+u;if(ok[j]&&S[j]!==st&&!shut(u,v)){S[j]=st;Q[t++]=j}}}ops+=t;parts.push([t,s])}
      parts.sort((a,b)=>b[0]-a[0]);if(parts.length<2||parts[1][0]<room)continue;
      /* how far is it round? */
      const a=parts[0][1],b=parts[1][1],R=win*4.5;st++;let h=0,t=0,found=0;Q[t++]=a;S[a]=st;G[a]=0;while(h<t){const i=Q[h++];if(i===b){found=G[i];break}const X=i%n,Y=i/n|0;for(let e=0;e<4;e++){const u=e===0?X-1:e===1?X+1:X,v=e===2?Y-1:e===3?Y+1:Y;if(u<0||v<0||u>=n||v>=n||Math.abs(u-cx)>R||Math.abs(v-cy)>R)continue;const j=v*n+u;if(ok[j]&&S[j]!==st&&!shut(u,v)){S[j]=st;G[j]=G[i]+1;Q[t++]=j}}}ops+=t;
      if(found&&found<far)continue;out.push([cx,cy,d,found||999])}
    return out},
  /* the land is read in one go (a new world), or a part at every step while the world is played: together it is a stop of a sixth of a second */
  scan(){this.run=null;const g=this.sweep();let r;do r=g.next();while(!r.done);return r.value},
  *sweep(){if(!W||!Eco.Ac)return;this.dirty=0;this.at=W.time;const W0=W;const N=W.N,n2=N*N,H=W.H,sea=W.sea,Ac=Eco.Ac,F=[],add=(k,x,y,w,v,o)=>F.push(Object.assign({k,x,y,w,v},o||{}));
    /* on land */
    const ok=new Uint8Array(n2);for(let i=0;i<n2;i++)ok[i]=H[i]>=sea&&Ac[i]<=2&&W.Vo[i]<.5?1:0;
    const nk=yield*this.necksRun(ok,N,4.6,15,95,58,13);if(W!==W0)return;for(const[x,y,d,far]of nk){/* what stands on its two sides */let wet=0,high=0;for(let k=0;k<32;k++){const a=k/32*6.283;for(let r=d-.5;r<d+3;r+=.7){const X=Math.round(x+Math.cos(a)*r),Y=Math.round(y+Math.sin(a)*r);if(X<0||Y<0||X>=N||Y>=N)break;const i=Y*N+X;if(!ok[i]){H[i]<sea?wet++:high++;break}}}
      const q=wet/Math.max(1,wet+high);if(wet+high<4)continue;add(q>.72?'isthmus':q<.28?'pass':'narrows',x+.5,y+.5,d*2,cl(far/160,.35,1))}
    yield;if(W!==W0)return;
    /* on the water: on the navigators' grid of 2 x 2 cells */
    const G=Sea.grid(),nw=new Uint8Array(G.n*G.n);for(let i=0;i<nw.length;i++)nw[i]=G.nav[i]&&G.size[G.body[i]]>=140?1:0;
    const ns=yield*this.necksRun(nw,G.n,3.7,9,34,40,10);if(W!==W0)return;for(const[x,y,d,far]of ns){if(Math.min(x,y,G.n-x,G.n-y)*2<Sea.EDGE()+3)continue;add('strait',x*2+1,y*2+1,d*4,cl(far/90,.35,1))}
    yield;if(W!==W0)return;
    /* valleys: low ground with heights on both sides of it */
    const V=new Uint8Array(n2),hi=(x,y,dx,dy)=>{for(let r=1;r<=11;r++){const X=x+dx*r,Y=y+dy*r;if(X<0||Y<0||X>=N||Y>=N)return 0;const i=Y*N+X;if(H[i]<sea)return 0;if(Ac[i]===3)return r}return 0};
    for(let y=8;y<N-8;y+=1){if(!(y&15)){yield;if(W!==W0)return}for(let x=8;x<N-8;x+=1){const i=y*N+x;if(!ok[i]||Ac[i]>1)continue;let n=0;for(const[a,b]of[[1,0],[0,1],[1,1],[1,-1]]){const p=hi(x,y,a,b);if(p&&hi(x,y,-a,-b))n++}if(n)V[i]=1}}
    yield;if(W!==W0)return;
    const seen=new Uint8Array(n2),q=new Int32Array(n2);for(let s=0;s<n2;s++){if(!(s&32767)){yield;if(W!==W0)return}if(!V[s]||seen[s])continue;let h=0,t=0,sx=0,sy=0,m=0;q[t++]=s;seen[s]=1;while(h<t){const i=q[h++],x=i%N;sx+=x;sy+=i/N|0;m+=W.M[i];for(let e_=0,j;e_<8&&(j=e_===0?i-N:e_===1?i+N:e_===2?i-1:e_===3?i+1:e_===4?i-N-1:e_===5?i-N+1:e_===6?i+N-1:i+N+1,true);e_++)if(V[j]&&!seen[j]){seen[j]=1;q[t++]=j}}
      if(t<120)continue;const cx=sx/t,cy=sy/t;let b=q[0],bd=1e9;for(let k=0;k<t;k++){const i=q[k],d=(i%N-cx)**2+((i/N|0)-cy)**2;if(d<bd){bd=d;b=i}}add('valley',b%N+.5,(b/N|0)+.5,0,cl(t/420,.3,1)*cl(.45+m/t,.5,1),{area:t})}
    yield;if(W!==W0)return;
    /* bays: water that the land holds in its arms */
    {const B=[];for(let y=6;y<G.n-6;y+=1)for(let x=6;x<G.n-6;x+=1){if(x===6&&!(y&7)){yield;if(W!==W0)return}const g=y*G.n+x;if(!nw[g]||Math.min(x,y,G.n-x,G.n-y)*2<Sea.EDGE()+5)continue;let c=0;for(let k=0;k<12;k++){const a=k/12*6.283;for(let r=1;r<=7;r++){const X=Math.round(x+Math.cos(a)*r),Y=Math.round(y+Math.sin(a)*r);if(!G.nav[Y*G.n+X]){c++;break}}}if(c>=9){let o=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(nw[(y+b)*G.n+x+a])o++;if(o>=8)B.push([c+o*.1+Math.random()*.01,x,y])}}
      B.sort((a,b)=>b[0]-a[0]);const got=[];for(const[c,x,y]of B){if(got.length>=9)break;if(got.some(o=>Math.hypot(o[0]-x,o[1]-y)<15)||F.some(f=>f.k==='strait'&&Math.hypot(f.x-x*2,f.y-y*2)<16))continue;got.push([x,y]);add('bay',x*2+1,y*2+1,0,.5)}}
    yield;if(W!==W0)return;
    /* fords: a shallow cell with the deep river above and below it, and walkable banks */
    if(Eco.Deep){const D=Eco.Deep,C=[];for(let y=6;y<N-6;y++)for(let x=6;x<N-6;x++){if(x===6&&!(y&15)){yield;if(W!==W0)return}const i=y*N+x;if(!Eco.Wet[i]||D[i]||!ok[i])continue;let n=0,q=0,dx=0,dy=0;for(let b=-6;b<=6;b++)for(let a=-6;a<=6;a++)if(D[i+b*N+a]){n++;if(a*a+b*b<=6){q++}dx+=a;dy+=b}if(n<9||!q||Math.hypot(dx,dy)/n>2.6)continue;let side=0;for(const[a,b]of[[3,0],[0,3],[3,3],[3,-3]])if(ok[i+b*N+a]&&ok[i-b*N-a]&&!D[i+b*N+a]&&!D[i-b*N-a]&&!Eco.Wet[i+b*N+a]&&!Eco.Wet[i-b*N-a])side++;if(side)C.push([n+side*2-Math.hypot(dx,dy)/n*3,x,y])}
      C.sort((a,b)=>b[0]-a[0]);const got=[];for(const[v,x,y]of C){if(got.length>=14)break;if(got.some(o=>Math.hypot(o[0]-x,o[1]-y)<17))continue;got.push([x,y]);add('ford',x+.5,y+.5,3,cl(v/44,.35,1))}}
    yield;if(W!==W0)return;
    /* heights: a top one can stand on, well above the open country round it */
    {const C=[];for(let y=12;y<N-12;y+=2)for(let x=12;x<N-12;x+=2){if(x===12&&!(y&15)){yield;if(W!==W0)return}const i=y*N+x;if(!ok[i]||Ac[i]>2||Eco.Wet[i])continue;const h=H[i];let top=1,s=0,n=0,land=0;for(let k=0;k<12&&top;k++){const a=k*.5236,ca=Math.cos(a),sa=Math.sin(a);if(H[Math.round(y+sa*3)*N+Math.round(x+ca*3)]>h+.008)top=0;const j=Math.round(y+sa*10)*N+Math.round(x+ca*10);if(j<0||j>=n2)continue;n++;s+=Math.max(H[j],sea);if(ok[j]&&Ac[j]<2)land++;if(H[j]>h+.03)top=0}if(!top||land<6)continue;const p=(h-s/n)*N/160;if(p>.05)C.push([p*land/n,x,y])}
      C.sort((a,b)=>b[0]-a[0]);const got=[];for(const[v,x,y]of C){if(got.length>=14)break;if(got.some(o=>Math.hypot(o[0]-x,o[1]-y)<24))continue;got.push([x,y]);add('hill',x+.5,y+.5,7,cl(v*5,.35,1))}}
    for(const o of W.oases||[])add('oasis',o.x,o.y,Math.max(6,(o.rg||3)*2),.95);
    yield;if(W!==W0)return;
    /* river mouths */
    if(Eco.Wet){const C=[];for(let y=8;y<N-8;y++)for(let x=8;x<N-8;x++){if(x===8&&!(y&31)){yield;if(W!==W0)return}const i=y*N+x;if(!Eco.Wet[i]||H[i]<sea)continue;let s=0;for(let e_=0,j;e_<4&&(j=e_===0?i-1:e_===1?i+1:e_===2?i-N:i+N,true);e_++)if(H[j]<sea){const g=(y>>1)*G.n+(x>>1);if(G.nav[g]||G.nav[g-1]||G.nav[g+1]||G.nav[g-G.n]||G.nav[g+G.n])s=1}if(!s)continue;let r=0,d=0;for(let b=-7;b<=7;b++)for(let a=-7;a<=7;a++){const j=i+b*N+a;if(Eco.Wet[j]&&H[j]>=sea){r++;if(Eco.Deep[j])d++}}if(r>8)C.push([r+d*1.5,x,y])}
      C.sort((a,b)=>b[0]-a[0]);const got=[];for(const[v,x,y]of C){if(got.length>=12)break;if(got.some(o=>Math.hypot(o[0]-x,o[1]-y)<20))continue;got.push([x,y]);add('mouth',x+.5,y+.5,6,cl(v/60,.35,1))}}
    yield;if(W!==W0)return;
    /* the best of each kind; a place already known keeps its name and its history */
    const cap={pass:16,narrows:9,isthmus:6,strait:9,valley:9,bay:8,ford:12,hill:12,oasis:12,mouth:9},old=this.list,out=[];for(const k in cap){const L=F.filter(f=>f.k===k).sort((a,b)=>b.v-a.v).slice(0,cap[k]);for(const f of L){const o=old.find(q=>!q.used&&!q.made&&q.k===k&&Math.hypot(q.x-f.x,q.y-f.y)<(k==='valley'?12:7));if(o){o.used=1;Object.assign(o,f);out.push(o)}else out.push(Object.assign(f,{id:this.nid++,name:'',by:0,since:0,toll:0,passed:0,held:[],since0:W.time}))}}
    for(const o of old)if(!o.used&&o.name&&!o.made){const t=Folk.tribes&&Folk.tribes.get(o.by);if(t)Folk.event(t,this.title(o)+' is no more: the land has changed.','settlement')}
    for(const s of out)delete s.used;this.list=out.concat(old.filter(o=>o.made&&!o.used));return out},
  /* ---------- who holds them ---------- */
  holder(s){if(s.force){const t=Folk.tribes.get(s.force.t);if(t&&W.time<s.force.until)return t;s.force=null}if(s.made){/* built by hands: it is theirs who hold it, until they are gone or too far away */const t=Folk.tribes.get(s.by);if(t&&!t.gone&&Math.hypot(t.camp.x-s.x,t.camp.y-s.y)<36)return t;let b=null,bd=26;for(const q of Folk.tribes.values()){const d=Math.hypot(q.camp.x-s.x,q.camp.y-s.y)-(q.id===s.built?12:0);if(d<bd&&Polity.settled(q)&&Way.joined(q.camp.x,q.camp.y,s.x,s.y)){bd=d;b=q}}return b}let best=null,bs=0;const land=STRAT_KINDS[s.k].land;for(const t of Folk.tribes.values()){if(!Polity.settled(t)&&!(t.camp.kind==='permanent'&&W.time-(t.settled||W.time)>YEAR))continue;const d=Math.hypot(t.camp.x-s.x,t.camp.y-s.y),R=Math.max(13,(Polity.radius(t)||0)+5)+Math.min(8,t.members.size*.1);let g=0;if(typeof Military!=='undefined')g=Military.guards(t,s);if(d>R&&!g)continue;if(land&&!g&&!Way.joined(t.camp.x,t.camp.y,s.x,s.y)&&d>12)continue;const v=(R-d)/R+t.members.size*.004+g*2+(s.by===t.id?.25:0);if(v>bs){bs=v;best=t}}return best},
  /* has the shape of the land changed at all? Grass that turned to dust also calls 'terrainChanged', and to read the whole land again is a stop of a tenth of a second */
  shape(){const H=W.H,Ac=Eco.Ac,sea=W.sea,V=W.Vo;let h=7;for(let i=0,n=W.N*W.N;i<n;i++)h=Math.imul(h,31)+(H[i]<sea?1:2+(H[i]*60|0)*4)+(Ac[i]>2?1e4:0)+(V[i]>=.5?2e4:0)|0;return h},
  tick(){if(!Folk.tribes)return;if(this.dirty&&W.time-this.at>DAY*.5&&this.list.length&&Eco.Ac){const h=this.shape();if(h===this.shp)this.dirty=0;else this.shp=h}if(this.dirty&&W.time-this.at>DAY*.5||!this.list.length&&this.at<0){if(this.slow)this.run=this.run||this.sweep();else this.scan()}
    for(const s of this.list){const t=this.holder(s),was=s.by&&Folk.tribes.get(s.by);if((t?t.id:0)===s.by)continue;
      if(!t){if(!was||W.time-s.since>DAY*2){s.by=0;s.since=W.time}continue}
      if(was&&W.time-s.since<DAY*3)continue;const first=!s.name,K=STRAT_KINDS[s.k];if(first){s.name=cap(Lang.lex(t.lang,K.feat==='valley'?'river':K.feat));let n=Folk.placeName(t,K.feat==='valley'?'river':K.feat);s.name=Tongue.bare(n);s.namer=t.name}
      s.by=t.id;s.since=W.time;(s.held||(s.held=[])).push({t:t.id,n:t.name,at:W.time});if(s.held.length>12)s.held.shift();
      if(first)Folk.event(t,s.k==='valley'?'The '+t.name+' called the land between the mountains '+s.name+' Valley, and said it was theirs.':s.k==='oasis'?'The '+t.name+' called the green water in the desert '+s.name+' Oasis, and keep it.':s.k==='bay'?'The '+t.name+' named the sheltered water near '+t.camp.name+' '+s.name+' Bay.':'The '+t.name+' came to hold '+K.desc+' near '+t.camp.name+' and named it '+s.name+' '+K.name+'.','settlement');
      else if(was)Folk.event2(t,was,this.title(s)+' passed from the '+was.name+' to the '+t.name+'.','politics');else Folk.event(t,'The '+t.name+' came to hold '+this.title(s)+'.','politics')}},
  /* ---------- the toll ---------- */
  near(s,x,y){return Math.hypot(s.x-x,s.y-y)<(s.w||4)*.5+2.2},
  pay(o,s,key,worth,who){const h=s.by&&Folk.tribes.get(s.by),t=Folk.tribes.get(who);if(!h||!t||h===t||h.allies&&h.allies[t.id]||h.overlord===t.id||t.overlord===h.id)return 0;const L=o.tolls||(o.tolls=[]);const k=s.id*4+(key==='go'?1:2);if(L.includes(k))return 0;L.push(k);const x=Math.min(3,worth*.06);if(x<=0)return 0;s.toll+=x;s.passed++;h.treasury=(h.treasury||0)+x;h.tolls=(h.tolls||0)+x;Migrate.rel(t,h,-.25);
    if(!s.tolled&&s.k!=='valley'&&s.k!=='bay'){s.tolled=1;Folk.event2(h,t,'The '+h.name+' began to take a toll of all who go through '+this.title(s)+'. The first to pay were the '+t.name+'.','economy')}return x},
  watch(){this.road();this.warn();const L=this.list.filter(s=>s.by&&!/^(valley|bay|hill|mouth|tower|fort)$/.test(s.k));if(!L.length)return;
    for(const t of Folk.tribes.values()){const p=t.tradeOut&&Folk.byId.get(t.tradeOut);if(!p||!p.trade)continue;for(const s of L)if(STRAT_KINDS[s.k].land&&this.near(s,p.x,p.y)){const T=p.trade,go=T.stage==='go',k=go?T.k1:T.k2,a=go?T.a1:T.a2;if(a>.2){const V=TRADE_VAL[k]||1,x=this.pay(T,s,T.stage,a*V,t.id);if(x>0)go?T.a1=Math.max(0,a-x/V):T.a2=Math.max(0,a-x/V)}}}
    for(const q of Sea.ships){if(q.dead||q.st!=='sail'||!q.job||q.job.kind!=='trade')continue;for(const s of L)if(s.k==='strait'&&this.near(s,q.x,q.y)){const J=q.job,go=J.stage==='out',k=go?J.k1:Object.keys(q.load||{})[0],a=go?J.a1:(q.load||{})[k];if(!k||!(a>.2)||!TRADE_VAL[k])continue;const x=this.pay(J,s,go?'go':'back',a*TRADE_VAL[k],q.tribe);if(x>0){if(go)J.a1=a-x/TRADE_VAL[k];else q.load[k]=a-x/TRADE_VAL[k]}}}},
  /* ---------- in war ---------- */
  /* the held places an enemy coming by land from a to b must go through */
  between(a,b){const P=Way.find(a.camp.x,a.camp.y,b.camp.x,b.camp.y);if(!P)return[];const L=this.list.filter(s=>STRAT_KINDS[s.k].shield&&s.k!=='mouth'),out=[];let x=a.camp.x,y=a.camp.y;for(const q of P){const d=Math.hypot(q[0]-x,q[1]-y),n=Math.max(1,Math.ceil(d));for(let k=1;k<=n;k++){const X=x+(q[0]-x)*k/n,Y=y+(q[1]-y)*k/n;for(const s of L)if(!out.includes(s)&&this.near(s,X,Y))out.push(s)}x=q[0];y=q[1]}return out},
  shield(att,def){let b=0;for(const s of this.between(att,def))if(s.by===def.id)b=Math.max(b,STRAT_KINDS[s.k].shield*(typeof Military!=='undefined'?.6+.9*Math.min(1,Military.guards(def,s)):1)+this.wall(s));return 1+b},
  /* ---------- where to live ---------- */
  lure(x,y){let b=0;for(const s of this.list){if(s.made)continue;const d=Math.hypot(s.x-x,s.y-y);if(s.k==='valley'){if(d<14)b=Math.max(b,.9*(1-d/16))}else if(s.k==='oasis'||s.k==='mouth'){if(d>2&&d<13)b=Math.max(b,(s.k==='oasis'?1.6:1)*(1-Math.abs(d-6)/11))}else if(s.k==='bay'){if(d<13)b=Math.max(b,.7*(1-d/15))}else if(d>4&&d<13)b=Math.max(b,.55*(1-Math.abs(d-7)/9))}return b},
  /* ---------- every day ---------- */
  /* how much better the soil is here (Farm.fert), how much richer the fishing (Folk.work) */
  soil(x,y){let b=0;for(const s of this.list){const v=STRAT_KINDS[s.k].soil;if(!v)continue;const d=(s.x-x)**2+(s.y-y)**2;if(d<144)b=Math.max(b,v*s.v*(1-Math.sqrt(d)/16))}return b},
  haul(x,y){let m=1;for(const s of this.list){const v=STRAT_KINDS[s.k].fish;if(v&&(s.x-x)**2+(s.y-y)**2<130)m=Math.max(m,v)}return m},
  /* from the heights, and from any held place with a post or men on it, strangers are seen (WarCamp.seen, Folk.danger) */
  sees(t,x,y){for(const s of this.list){if(s.by!==t.id||s.made&&!(s.post&&s.post.prog>=1&&Infra.manned(s)))continue;const r=(STRAT_KINDS[s.k].sight||0)+(s.post&&s.post.prog>=1?s.made?s.post.lv*2:9+s.post.lv*2:0);if(r&&(s.x-x)**2+(s.y-y)**2<r*r)return s}return null},
  /* a beast that stalks someone within sight of a lookout of their own people is called out: they see it in time */
  warn(){for(const a of Eco.list){if(a.dead||a.state!=='manhunt'||a.seen||!a.tgtP)continue;const p=Folk.byId.get(a.tgtP);if(!p||p.dead||(a.x-p.x)**2+(a.y-p.y)**2>144)continue;const t=Folk.tribes.get(p.tribe),s=t&&this.sees(t,a.x,a.y);if(!s)continue;a.seen=1;s.warned=(s.warned||0)+1;Folk.note(p,'Warned of a '+(SPECIES[a.spId]?SPECIES[a.spId].name.toLowerCase():'beast')+' by the lookout at '+this.title(s))}},
  /* the travellers on the road */
  road(){const L=this.list.filter(s=>s.k==='oasis'||s.k==='ford');for(const t of Folk.tribes.values()){const p=t.tradeOut&&Folk.byId.get(t.tradeOut);if(!p||!p.trade)continue;for(const s of L){if((s.x-p.x)**2+(s.y-p.y)**2>(s.w*.5+3)**2)continue;p.thirst=0;if(s.k==='oasis'){p.hunger=Math.min(p.hunger,.2);p.energy=Math.min(1,p.energy+.3)}const T=p.trade,k='r'+s.id+T.stage;if(T.rest===k)continue;T.rest=k;s.rests=(s.rests||0)+1;const h=Folk.tribes.get(s.by);if(h&&h!==t){Migrate.rel(h,t,.6);Migrate.rel(t,h,.6);if(s.k==='oasis'){h.treasury=(h.treasury||0)+.6;s.toll+=.6}}if(s.rests===12&&s.name)Folk.event(h||t,'Hardly a day goes by without a caravan at '+this.title(s)+'.','economy')}}},
  /* ---------- the outpost ---------- */
  wall(s){const o=s.post;return o&&o.prog>=1&&o.t===s.by?.07*o.lv:0},
  art(s,lv){const d=this.dry(s);if(s.k==='oasis')return['g_caravan_rest','g_desert_han','g_caravanserai'][lv-1];if(s.k==='mouth')return d?['g_trading_post','g_trading_post','g_fort_outpost'][lv-1]:['watchtower_prim','tower_timber','tower_square'][lv-1];
    if(d)return(s.k==='hill'?['g_watch_tower','g_signal_tower','g_defense_tower']:s.k==='isthmus'?['g_guard_post','g_border_outpost','g_fort_outpost']:['g_guard_post','g_defense_tower','g_fort_outpost'])[lv-1];return(s.k==='hill'?['watchtower_prim','tower_timber','tower_beacon2']:['watchtower_prim','tower_timber','tower_square'])[lv-1]},
  dry(s){const h=HAB[Env.hk[(s.y|0)*W.N+(s.x|0)]];return h==='desert'||h==='oasis'||h==='savanna'||Veg.DD&&Veg.DD[(s.y|0)*W.N+(s.x|0)]<=9},
  POST:[null,{name:'watch post',era:1,cost:{wood:7},foot:2.1},{name:'tower',era:3,cost:{wood:8,stone:10},foot:2.7},{name:'fort',era:4,cost:{wood:12,stone:24},foot:3.8}],
  size(s,lv){const g=this.art(s,lv);return g[0]==='g'?/tower|post$/.test(g)&&!/trading/.test(g)?2.8+lv*.4:3.7+lv*.35:this.POST[lv].foot},
  postSite(s,foot){const near=(x,y,r)=>Settle.list.some(b=>!b.gone&&Math.hypot(b.x-x,b.y-y)<Settle.def(b).foot*.5+r);let r0=s.k==='oasis'?1:.4;for(let k=0;k<90;k++){const a=k*2.4,r=r0+Math.sqrt(k)*.75+(s.k==='oasis'?(s.w*.5+1):s.k==='ford'?2:0),x=s.x+Math.cos(a)*r,y=s.y+Math.sin(a)*r,z=W.oases&&W.oases.length&&oasisNear(x,y);if(z&&z.d<z.o.rs+foot*.5+.5||near(x,y,foot*.5+.3))continue;let good=1;for(const[u,v]of[[0,0],[foot*.4,0],[-foot*.4,0],[0,foot*.4],[0,-foot*.4]]){const i=((y+v)|0)*W.N+((x+u)|0);if(!Folk.ok(x+u,y+v)||Eco.Wet[i]||Eco.Ac[i]>2){good=0;break}}if(good)return[x,y]}return null},
  works(){for(const s of this.list){const K=STRAT_KINDS[s.k];if(!K.land||s.k==='valley')continue;if(s.made){const q=s.post,t=Folk.tribes.get(s.by);if(q&&t&&q.t!==t.id){q.t=t.id;Folk.event(t,'The '+t.name+' put their own men into '+this.title(s)+'.','war')}continue}const o=s.post,t=s.by&&Folk.tribes.get(s.by);
      if(o&&!t){if(!o.empty)o.empty=W.time;else if(W.time-o.empty>YEAR*4)s.post=null;continue}if(!t)continue;if(o&&o.t!==t.id){const w=Folk.tribes.get(o.t);o.t=t.id;o.empty=0;if(o.prog>=1)Folk.event(t,'The '+t.name+' took over the '+this.POST[o.lv].name+' at '+this.title(s)+(w?', built by the '+w.name:'')+'.','war')}if(o)o.empty=0;
      const men=Military.atPost(t,s).filter(p=>p.sol.out.at).length,d=Math.hypot(s.x-t.camp.x,s.y-t.camp.y);
      if(o&&o.prog<1){const hands=men+(d<16?1:.35);o.prog=Math.min(1,o.prog+.09*hands/o.lv);if(o.prog>=1){this.built=(this.built||0)+1;Folk.event(t,'The '+t.name+' finished a '+this.POST[o.lv].name+' at '+this.title(s)+'. '+(K.sight?'From up there every road can be watched.':s.k==='oasis'?'Every caravan can rest there now.':'No one goes by unseen.'),'settlement')}continue}
      const lv=o?o.lv+1:1,P=this.POST[lv];if(!P||(t.era||1)<P.era||t.moving||t.members.size<10+lv*5||W.time-s.since<YEAR*.25||o&&W.time-o.at<YEAR*3)continue;if(d>26&&!men)continue;if(t.store<t.members.size||Object.keys(P.cost).some(k=>(t.res[k]||0)<P.cost[k]*1.4))continue;if(this.list.some(q=>q!==s&&q.by===t.id&&q.post&&q.post.prog<1))continue;
      const foot=this.size(s,lv),q=o?[o.x,o.y]:this.postSite(s,foot);if(!q)continue;for(const k in P.cost)t.res[k]-=P.cost[k];s.post={lv,prog:.05,t:t.id,x:q[0],y:q[1],at:W.time,foot,kind:this.art(s,lv),was:o?o.kind:null,wasF:o?o.foot:0,item:1};Fort.clearAt(s.post,foot*.45)}},
  collect(vis,x0,x1,y0,y1){for(const s of this.list){const o=s.post;if(!o||o.x<x0-4||o.x>x1+4||o.y<y0-3||o.y>y1+7)continue;const D=CIV_SPRITES[o.kind];if(!D)continue;o.bld=1;if(o.prog>=1){Animals.screen(o);vis.push(o)}else{const q=o._q||(o._q={item:1,bld:1});q.x=o.x;q.y=o.y;q.kind=o.was||(o.prog>.4?'scaf_tier2':'scaf_materials');q.made=o;q.foot=o.was?o.wasF:o.foot*.6;Animals.screen(q);vis.push(q)}}},
  /* ---------- in the fight ---------- */
  ground(p,q){const N=W.N,a=(p.y|0)*N+(p.x|0),b=(q.y|0)*N+(q.x|0);let h=cl((W.H[a]-W.H[b])*N/160*1.6,-.1,.1);if(Eco.Wet[a]&&!Eco.BR[a])h-=.14;if(Eco.Wet[b]&&!Eco.BR[b])h+=.06;return h},
  /* the place goes to the victor of a war fought for it */
  cede(w,a,b){const s=this.get(w.place)||this.of(b).filter(s=>STRAT_KINDS[s.k].land&&!s.made).sort((x,y)=>y.v-x.v)[0];if(!s)return'The '+a.name+' beat the '+b.name+', but the place they had fought over is no more.';s.by=a.id;s.since=W.time;s.force={t:a.id,until:W.time+YEAR*4};(s.held||(s.held=[])).push({t:a.id,n:a.name,at:W.time});return'The '+a.name+' won '+this.title(s)+' from the '+b.name+(s.post&&s.post.prog>=1&&!s.made?', with the '+this.POST[s.post.lv].name+' on it':'')+'.'},
  /* ---------- on the map ---------- */
  draw(pc){const on=typeof Lens!=='undefined'&&Lens.on==='strat';if(!this.list.length||!on&&(pc<5||pc>44)||document.body.classList.contains('noui')&&!on)return;const g=ctx;g.save();g.setTransform(1,0,0,1,0,0);g.textAlign='center';const fs=Math.round(cl(pc*.36,10,14)*dpr);g.font=fs+'px DivTitle,Georgia,serif';
    for(const s of this.list){if(!s.name&&!on)continue;const K=STRAT_KINDS[s.k],x=Iso.sx(s.x,s.y),y=Iso.sy(s.x,s.y);if(x<-150||y<-40||x>cv.width+150||y>cv.height+40)continue;const t=Folk.tribes.get(s.by);
      if(on){g.fillStyle=t?t.color:'rgba(240,235,215,.9)';g.strokeStyle='#14100a';g.lineWidth=2*dpr;const r=6.5*dpr;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fill();g.stroke();g.fillStyle=K.col;g.beginPath();g.arc(x,y,2.6*dpr,0,6.283);g.fill()}
      const txt=s.name?s.name+' '+K.name:K.name;g.globalAlpha=on?1:.82;g.lineWidth=3*dpr;g.strokeStyle='rgba(18,14,8,.72)';g.lineJoin='round';g.strokeText(txt,x,y-(on?11*dpr:0));g.fillStyle=K.col;g.fillText(txt,x,y-(on?11*dpr:0));g.globalAlpha=1}
    g.restore()},
  info(c){let s=null,bd=36;for(const q of this.list){const r=q.k==='valley'?9:Math.max(4,q.w*.7),d=Math.hypot(q.x-c[0]-.5,q.y-c[1]-.5);if(d<r&&d<bd){bd=d;s=q}}if(!s)return'';const t=Folk.tribes&&Folk.tribes.get(s.by),K=STRAT_KINDS[s.k];return'<br><b>'+(s.name?s.name+' '+K.name:K.name)+'</b> <span>'+K.desc+(s.w?', '+Math.round(s.w)+' steps wide':'')+(t?', held by the '+t.name:', nobody\'s')+(s.passed?', '+s.passed+' tolls taken':'')+(s.rests?', '+s.rests+' caravans rested':'')+(s.post&&s.made?', '+(s.post.prog<1?'being built ('+Math.round(s.post.prog*100)+'%)':'a '+INFRA_WORKS[s.k][s.post.lv].name+(Infra.manned(s)?', manned':', nobody on watch')):s.post?', '+(s.post.prog<1?'a '+this.POST[s.post.lv].name+' being built ('+Math.round(s.post.prog*100)+'%)':'a '+this.POST[s.post.lv].name+' on it'):'')+(K.use?'. '+K.use.charAt(0).toUpperCase()+K.use.slice(1):'')+'</span>'},
  panel(t){const L=this.of(t);if(!L.length)return'';return'<span>Strategic places</span><b>'+L.map(s=>'<a data-st="'+s.id+'">'+this.title(s)+'</a>').join(', ')+(t.tolls>=1?' &middot; '+Math.round(t.tolls)+' taken in tolls':'')+'</b>'},
};
DV.on('worldBuilt',()=>{Strategic.reset();setTimeout(()=>{if(W&&!Strategic.list.length)Strategic.scan()},50)});
DV.on('terrainChanged',()=>{Strategic.dirty=1});
DV.on('simStep',sd=>{if(!W||!Folk.tribes)return;if(Strategic.run&&(Warp.on?Strategic.run.next().done:Slices.go(Strategic.run,1.5)))Strategic.run=null;Strategic.wt=(Strategic.wt||0)+sd;if(Strategic.wt>=1.5){Strategic.wt=0;Strategic.watch()}Strategic.acc+=sd;if(Strategic.acc>=DAY*.5){Strategic.acc=0;Strategic.slow=1;try{Strategic.tick()}finally{Strategic.slow=0}Strategic.works()}});
/* where it meets the rest */
{const S0=Folk.siteScore;Folk.siteScore=function(x,y,t){const s=S0.apply(this,arguments);return s>-20?s+Strategic.lure(x,y):s};
 const R0=War.reckon;War.reckon=function(w,att,def,F,al,dl,lead){const b=Strategic.shield(att,def);if(b>1){const s=Strategic.between(att,def).find(s=>s.by===def.id);w.shield=b;if(s)w.at=s.id}else w.shield=1;return R0.apply(this,arguments)};
 const M0=War.motive;War.motive=function(a,b){const m=M0.apply(this,arguments);if(!m||!Strategic.list.length)return m;const n=Strategic.of(b).filter(s=>s.k!=='bay'&&!s.made&&Math.hypot(s.x-a.camp.x,s.y-a.camp.y)<45).length;if(n){const T=War.rulerT(a);m.score+=Math.min(12,n*(T.includes('ambitious')||T.includes('greedy')?6:3));m.prize=1;
    /* or it is the place itself they want */
    if(m.goal==='raid'&&m.ratio>1){const P=Strategic.of(b).filter(s=>STRAT_KINDS[s.k].land&&s.k!=='valley'&&!s.made&&Math.hypot(s.x-a.camp.x,s.y-a.camp.y)<45&&!Strategic.of(a).some(q=>q.k===s.k&&Math.hypot(q.x-s.x,q.y-s.y)<20)).sort((x,y)=>y.v-x.v)[0];if(P){const T=War.rulerT(a);m.score+=6*P.v+(P.k==='oasis'?6:0);if(P.k==='oasis'||T.includes('ambitious')||T.includes('greedy')||(a.id*7+P.id*3+Folk.year())%3===0){m.goal='place';m.place=P.id;m.placeName=Strategic.title(P)}}}}return m};
 const D0=War.declare;War.declare=function(a,b,goal,m){const w=D0.apply(this,arguments);if(w&&goal==='place'&&m)w.place=m.place;return w};
 /* warcamp.js and this one draw their names on the map together */
 const N0=Strategic.draw;Strategic.draw=function(pc){N0.call(this,pc);if(typeof WarCamp!=='undefined'&&WarCamp.list.length)WarCamp.draw(pc)};
 const I0=Strategic.info;Strategic.info=function(c){return(typeof WarCamp!=='undefined'?WarCamp.info(c):'')+I0.call(this,c)};
 const Q0=Strategic.panel;Strategic.panel=function(t){return(typeof WarCamp!=='undefined'?WarCamp.panel(t):'')+Q0.call(this,t)}}

;
