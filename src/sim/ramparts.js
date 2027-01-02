/* ---- src/sim/ramparts.js ---- */
'use strict';
/* ===== Where a wall runs =====
   Fort.plan (fort.js) laid every wall as one rectangle, whatever the ground was: it climbed cliffs, broke off in the sea with a loose end and
   ran into the wall of the next town. The rectangle is still what a wall starts from (Fort.box; the siege works, the patrols and the town plan
   go by it), but now
     - a corner that would lie in water, on rock, in another people's town or on empty ground is cut out: the wall steps in there, with a tower
       at every bend (the notches: Fort.N, the runs: Fort.E)
     - a run is laid only where there is ground for it, and ends in a tower on the shore or at the rock, not in the air
     - it keeps clear of the walls of others
     - its foot follows the ground, and its towers stand upright (BuildArt.wall)
   Walls that stood finished in an older world are set out anew once when it is opened. Fort.square=1 brings the old plan back. */
Fort.plan0=Fort.plan;Fort.extent0=Fort.extent;Fort.square=0;
/* the walls of others: the side that goes least into them draws back, as far as the houses allow */
Fort.extent=function(t,st,big){const E=this.extent0(t,st,big);if(this.square)return E;const c=t.camp,m=big?2.6:1.8,B=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge'&&!b.abandoned&&!b.gone&&!b.pier),T={ex1:4.5,ex0:4.5,ey1:4.5,ey0:4.5};
  for(const b of B){const f=(Settle.def(b).foot||1.5)*.42+1.4+(big?.9:0),x=b.x-c.x,y=b.y-c.y;if(Math.abs(x)>26||Math.abs(y)>26)continue;T.ex1=Math.max(T.ex1,x+f);T.ex0=Math.max(T.ex0,f-x);T.ey1=Math.max(T.ey1,y+f);T.ey0=Math.max(T.ey0,f-y)}
  for(const o of Folk.tribes.values()){const f=o!==t&&!o.gone&&o.fort;if(!f||!f.box)continue;const[a,b,p,q]=f.box;if(a-m>c.x+E.ex1||p+m<c.x-E.ex0||b-m>c.y+E.ey1||q+m<c.y-E.ey0)continue;
    const L=[['ex1',a-m-c.x],['ex0',c.x-p-m],['ey1',b-m-c.y],['ey0',c.y-q-m]].filter(z=>z[1]>=T[z[0]]).sort((u,v)=>(E[u[0]]-u[1])-(E[v[0]]-v[1]))[0];if(L)E[L[0]]=Math.min(E[L[0]],L[1])}
  return E};
/* the height of the ground as it is drawn, in cells, and how steep it is; a wall does not climb the side of a mountain, it ends against it */
Fort.high=(x,y)=>{Relief.ensure();const o=Relief.on;Relief.on=true;try{return Relief.lift(x,y)}finally{Relief.on=o}};
Fort.STEEP=.42;Fort.RISE=4;
Fort.steep=function(x,y,ax){const h=this.high;if(ax)return Math.abs(ax==='x'?h(x+1,y)-h(x-1,y):h(x,y+1)-h(x,y-1))/2;return Math.hypot(h(x+1,y)-h(x-1,y),h(x,y+1)-h(x,y-1))/2};
/* what may be cut out of a corner: [w, h] of the notch */
Fort.notch=function(t,box,min,big){const mn=big?8:6;const[x0,y0,x1,y1]=box,c=t.camp,reg=Eco.region(c.x,c.y),nx=Math.ceil(x1-x0),ny=Math.ceil(y1-y0),V=new Float32Array(nx*ny),Bd=new Uint8Array(nx*ny),h0=this.high(c.x,c.y),own=[],near=[],oth=[];
  for(const b of Settle.list){if(b.gone||b.item||b.natural)continue;if(b.x<x0-6||b.x>x1+6||b.y<y0-6||b.y>y1+6)continue;const f=(Settle.def(b).foot||1.5)*.42;if(b.tribe===t.id&&!b.abandoned){if(b.kind==='field')near.push([b.x,b.y-.8]);else if(b.kind!=='bridge'&&!b.pier){own.push([b.x,b.y,f+2.2]);near.push([b.x,b.y])}}else if(b.tribe&&b.tribe!==t.id)oth.push([b.x,b.y,f+2])}
  own.push([c.x,c.y,4.5]);if(t.holy)own.push([t.holy.x,t.holy.y,Sanctum.R(t.holy)+1.6]);const st=typeof Streets!=='undefined'&&Streets.has(t)?t.street.S.filter(s=>s.k!=='lane').flatMap(s=>s.p):[],F=[...Folk.tribes.values()].filter(o=>o!==t&&!o.gone&&o.fort&&o.fort.box).map(o=>o.fort.box);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+i+.5,y=y0+j+.5,k=Eco.idx({x,y});let v;
    if(own.some(b=>Math.hypot(b[0]-x,b[1]-y)<b[2]))v=-1e5;
    else if(k<0||W.H[k]<W.sea||W.H[k]>=1.02||Eco.Wet&&Eco.Wet[k]||Eco.Ac&&Eco.Ac[k]>1||W.Vo[k]>=.5||Eco.region(x,y)!==reg||this.steep(x,y)>this.STEEP*1.2||this.high(x,y)-h0>this.RISE){v=1;Bd[j*nx+i]=1}
    else if(oth.some(b=>Math.hypot(b[0]-x,b[1]-y)<b[2])||F.some(b=>x>b[0]-1.5&&x<b[2]+1.5&&y>b[1]-1.5&&y<b[3]+1.5)){v=1.6;Bd[j*nx+i]=1}
    else{let d=99;for(const b of near)d=Math.min(d,Math.hypot(b[0]-x,b[1]-y));v=d>6?.16:-.5;if(st.some(q=>Math.hypot(q[0]-x,q[1]-y)<1.4))v-=.8}V[j*nx+i]=v}
  const S=new Float64Array((nx+1)*(ny+1));for(let j=0;j<ny;j++)for(let i=0,r=0;i<nx;i++){r+=V[j*nx+i];S[(j+1)*(nx+1)+i+1]=S[j*(nx+1)+i+1]+r}
  const sum=(a,b,p,q)=>S[q*(nx+1)+p]-S[b*(nx+1)+p]-S[q*(nx+1)+a]+S[b*(nx+1)+a],line=(a,b,p,q)=>{let n=0;for(let j=b;j<=q;j++)for(let i=a;i<=p;i++)if(Bd[Math.min(ny-1,j)*nx+Math.min(nx-1,i)])n++;return n};
  /* 0 left (x0,y1), 1 front (x1,y1), 2 right (x1,y0), 3 back (x0,y0) */
  const N=[null,null,null,null],keep=min+6;for(const k of[1,0,2,3]){const R=k===1||k===2,D=k<2,ow=N[[1,0,3,2][k]],oh=N[[3,2,1,0][k]],mw=Math.min(nx*.55,x1-x0-(ow?ow[0]:0)-keep),mh=Math.min(ny*.55,y1-y0-(oh?oh[1]:0)-keep);let b=null,bs=0;
    for(let w=mn;w<=mw;w++)for(let h=mn;h<=mh;h++){const a=R?nx-w:0,p=R?nx:w,e=D?ny-h:0,q=D?ny:h;let s=sum(a,e,p,q)-5;if(s<=bs-12)continue;
      const vx=R?a:p,hy=D?e:q;s+=((line(a,D?ny-1:0,p-1,D?ny-1:0)+line(R?nx-1:0,e,R?nx-1:0,q-1))-(line(a,hy,p-1,hy)+line(vx,e,vx,q-1)))*1.4;if(s>bs){bs=s;b=[w,h]}}
    N[k]=b}return N};
Fort.inside=(f,x,y)=>{const b=f.box;return x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]&&!(f.N&&f.N.some(n=>x>n[0]&&x<n[2]&&y>n[1]&&y<n[3]))};
Fort.plan=function(t,style){if(this.square)return this.plan0(t,style);if(t.noWall>W.time)return;const S=FORT_STYLES[style],WS=WALL_SETS[S.set],big=!!WS.great,k=this.scale(S.set),c=t.camp,B=Settle.of(t).filter(b=>b.kind!=='field'&&b.kind!=='bridge'&&!b.abandoned&&!b.gone);
  let ex0=4.5,ex1=4.5,ey0=4.5,ey1=4.5;for(const b of B){const fo=(Settle.def(b).foot||1.5)*.42+1.4,dx=b.x-c.x,dy=b.y-c.y;if(Math.abs(dx)>26||Math.abs(dy)>26)continue;ex1=Math.max(ex1,dx+fo);ex0=Math.max(ex0,fo-dx);ey1=Math.max(ey1,dy+fo);ey0=Math.max(ey0,fo-dy)}
  const m0=big?.9:0,mn={ex0:ex0+m0,ex1:ex1+m0,ey0:ey0+m0,ey1:ey1+m0},st=typeof Streets!=='undefined'&&Streets.plan(t)?t.street.stage:0;if(st){const E=this.extent(t,st,big);ex0=E.ex0;ex1=E.ex1;ey0=E.ey0;ey1=E.ey1}else if(big){ex1+=2.2;ey1+=2.2;ex0+=.9;ey0+=.9}
  /* a side that would lie on rock or in the water draws in to better ground, as far as the houses let it */
  {const h0=this.high(c.x,c.y),bad=(x,y,ax)=>{const i=Eco.idx({x,y});return i<0||W.H[i]<W.sea||W.H[i]>=1.02||this.steep(x,y,ax)>this.STEEP||this.high(x,y)-h0>this.RISE},E={ex0,ex1,ey0,ey1};
   for(const k of['ey1','ex1','ey0','ex0']){const ax=k[1]==='y'?'x':'y',s=k[2]==='1'?1:-1,of=d=>{const u0=ax==='x'?c.x-E.ex0:c.y-E.ey0,u1=ax==='x'?c.x+E.ex1:c.y+E.ey1;let n=0,m=0;for(let u=u0+.5;u<u1;u+=1){m++;if(ax==='x'?bad(u,c.y+s*d,ax):bad(c.x+s*d,u,ax))n++}return n/m};
    const b0=of(E[k]);if(b0<.2)continue;let best=b0-.12,bd=E[k];for(let d=E[k]-.5;d>=Math.max(mn[k],E[k]-7);d-=.5){const v=of(d)+(E[k]-d)*.03;if(v<best){best=v;bd=d}}E[k]=bd}
   ex0=E.ex0;ex1=E.ex1;ey0=E.ey0;ey1=E.ey1}
  const x0=c.x-ex0,x1=c.x+ex1,y0=c.y-ey0,y1=c.y+ey1,box=[x0,y0,x1,y1],arch=big&&!(t.members.size>=36||typeof Polity!=='undefined'&&t.gov&&/lordship|kingdom/.test(t.gov)),GP=arch?WS.arch:WS.gate,AP=big?WS.arch:WS.gate,GW=this.span(GP)*k;
  const N=this.notch(t,box,GW,big),Z=N.map(n=>n||[0,0]),el0=this.span(WS.end,0,1)*k,er0=this.span(WS.end,1,2)*k,normal=[[0,1],[1,0],[0,-1],[-1,0]],reg=Eco.region(c.x,c.y),h0=this.high(c.x,c.y);
  const sea=(x,y)=>{const i=Eco.idx({x,y});return i<0||W.H[i]<W.sea||W.H[i]>=1.02},dryAt=(x,y)=>{const i=Eco.idx({x,y});return i>=0&&W.H[i]>=W.sea&&!(Eco.Wet&&Eco.Wet[i])&&Eco.region(x,y)===reg};
  /* the front corner is one great piece, if it stands on ground and is not cut out; elsewhere towers */
  const end=!N[1]&&![[0,0],[-el0,0],[0,-er0],[-el0/2,0],[0,-er0/2]].some(q=>sea(x1+q[0],y1+q[1])),el=end?el0:0,er=end?er0:0,back=(!big||WS.nook)&&!N[3]&&!sea(x0,y0),cl=back?this.span(WS.corner,0,1)*k:0,cr=back?this.span(WS.corner,1,2)*k:0;
  const E=[{ax:'x',at:y1,a:x0+Z[0][0],b:x1-Z[1][0]-el,si:0},{ax:'y',at:x1,a:y0+Z[2][1],b:y1-Z[1][1]-er,si:1},{ax:'x',at:y0,a:x0+Z[3][0]+cr,b:x1-Z[2][0],si:2},{ax:'y',at:x0,a:y0+Z[3][1]+cl,b:y1-Z[0][1],si:3}],cut=[];
  N.forEach((n,i)=>{if(!n)return;const[w,h]=n,R=i===1||i===2,D=i<2,xa=R?x1-w:x0,xb=R?x1:x0+w,ya=D?y1-h:y0,yb=D?y1:y0+h;cut.push([xa,ya,xb,yb]);E.push({ax:'x',at:D?ya:yb,a:xa,b:xb,si:D?0:2,nt:1},{ax:'y',at:R?xa:xb,a:ya,b:yb,si:R?1:3,nt:1})});
  const pt=(sd,u)=>sd.ax==='x'?[u,sd.at]:[sd.at,u];
  /* where there is ground for a run: a little way into the shallows and no further */
  for(const e of E){e.L=[];let s=null;const n=Math.max(1,Math.ceil((e.b-e.a)/.5));for(let q=0;q<=n;q++){const u=e.a+(e.b-e.a)*q/n,q0=pt(e,u),w=sea(...q0)||this.steep(q0[0],q0[1],e.ax)>this.STEEP||this.high(...q0)-h0>this.RISE;if(!w&&s==null)s=u;if((w||q===n)&&s!=null){const v=w?u:e.b;if(e.L.length&&s-e.L[e.L.length-1][1]<(sea(...pt(e,(s+e.L[e.L.length-1][1])/2))?1.3:2.4))e.L[e.L.length-1][1]=v;else e.L.push([s,v]);s=null}}e.L=e.L.filter(z=>z[1]-z[0]>=(big?2.6:1.6))}
  /* no stumps: a stretch that stands alone, or a tail of a few steps behind the last tower, is not worth its stones */
  for(const e of E){const L=e.L.filter(z=>{const l=z[1]-z[0],j=(z[0]<=e.a+.01)+(z[1]>=e.b-.01);return j===2||l>=(big?j?4.5:7:j?2.4:4)});if(E.some(q=>q!==e&&q.L.length)||L.length)e.L=L}
  const on=(e,u,m)=>e.L.some(z=>u-m>=z[0]-.01&&u+m<=z[1]+.01);
  /* the gate's side: towards the nearest neighbour, or the harbour */
  let pref=0,bd=1e9;for(const o of Folk.tribes.values()){if(o===t)continue;const d=Math.hypot(o.camp.x-c.x,o.camp.y-c.y);if(d<bd){bd=d;const a=Math.atan2(o.camp.y-c.y,o.camp.x-c.x);pref=Math.abs(Math.cos(a))>Math.abs(Math.sin(a))?(Math.cos(a)>0?1:3):(Math.sin(a)>0?0:2)}}
  const P=typeof Navy!=='undefined'&&!Navy.off&&Sea.pier(t);if(P&&Math.abs(P.x-c.x)<26&&Math.abs(P.y-c.y)<26){const D=[P.y-y1,P.x-x1,y0-P.y,x0-P.x],m=Math.max(...D);if(m>-2)pref=D.indexOf(m)}
  const free=(e,u)=>{const n=normal[e.si],[x,y]=pt(e,u);const a=big?2.7:2.2,b=big?2.4:1.6,go=(x,y)=>dryAt(x,y)&&Folk.ok(x,y);return on(e,u,GW/2)&&go(x+n[0]*a,y+n[1]*a)&&go(x-n[0]*b,y-n[1]*b)},side=[null,null,null,null],order=[pref,(pref+1)%4,(pref+3)%4,(pref+2)%4];
  if(st){const ok=[];for(let si=0;si<4;si++){const a=Streets.arm(t,si),e=E[si],u=a&&Streets.crossing(a,si,e.at);if(u!=null&&u!==false&&free(e,u))ok.push({si,u,a})}
    if(ok.length){const m=order.map(s=>ok.find(q=>q.si===s)).find(q=>q),n=big?4:st>1?3:2;ok.sort((p,q)=>(q===m)-(p===m)||((q.si-m.si+4)%4===2)-((p.si-m.si+4)%4===2));for(const q of ok.slice(0,n))side[q.si]={u:q.u,st:q.a.id,main:q===m}}}
  if(!side.some(q=>q)){/* no street meets it: the middle of the best side, or the nearest place to it with ground on both sides */
    for(const si of order){const e=E[si],m=(e.a+e.b)/2;let u=null;for(let d=0;d<(e.b-e.a)/2&&u==null;d+=.7)for(const q of[m+d,m-d])if(free(e,q)){u=q;break}if(u!=null){side[si]={u,main:true};break}}
    if(!side.some(q=>q))for(const si of order){const z=E[si].L.slice().sort((a,b)=>b[1]-b[0]-a[1]+a[0])[0];if(z&&z[1]-z[0]>=GW*.8){side[si]={u:(z[0]+z[1])/2,main:true};break}}}
  const segs=[],gates=[],rnd=i=>((Math.sin(c.x*12.9+c.y*78.2+i*37.7)*43758.5)%1+1)%1,dry=()=>false;
  E.forEach((e,i)=>{for(const z of e.L){const g=i<4&&side[e.si]&&side[e.si].u>=z[0]&&side[e.si].u<=z[1]?side[e.si]:null,n0=segs.length;this.fill(t,{sd:{ax:e.ax,at:e.at,a:z[0],b:z[1]},si:e.si,pt,WS,big,k,rnd:q=>rnd(q+i*5),sea:dry,S,segs,gates,arch,n:normal[e.si],GP,AP,g});if(e.nt)for(const q of segs.slice(n0))q.nt=1}});
  if(!segs.length){/* rock and water all round: they need none. (The old plan left them building an empty wall for ever.) */t.noWall=W.time+YEAR*4;return}
  let gate=gates.find(g=>g.main)||gates[0]||null;for(const g of gates)if(g.st!=null){const p=t.street.S[g.st].p;let b=0,bd=9;p.forEach((q,i)=>{const d=Math.hypot(q[0]-g.x,q[1]-g.y);if(d<bd){bd=d;b=i}});g.si=b}
  /* every bend and every end: a tower. A palisade ends in its own watch post */
  const pts=[];for(const s of segs)for(let i=0;i<2;i++)pts.push([s.pts[i][0],s.pts[i][1],s]);const add=o=>segs.push(Object.assign({set:S.set,wall:1,item:1,t:t.id,fort:1,tower:1,prog:0,done:0},o)),skip=(x,y)=>end&&(Math.hypot(x-x1+el,y-y1)<.6||Math.hypot(x-x1,y-y1+er)<.6)||back&&(Math.hypot(x-x0-cr,y-y0)<.6||Math.hypot(x-x0,y-y0-cl)<.6),seen=[];
  for(const p of pts){const[x,y,s]=p,o=pts.filter(q=>q[2]!==s&&Math.hypot(q[0]-x,q[1]-y)<.3),bend=o.some(q=>(q[2].pts[0][0]===q[2].pts[1][0])!==(s.pts[0][0]===s.pts[1][0]));if(o.length&&!bend||skip(x,y)||seen.some(q=>Math.hypot(q[0]-x,q[1]-y)<2.2))continue;seen.push([x,y]);
    if(!big){if(!o.length&&!s.gate&&!s.gate2){s.kind=WS.tower;s.piece='tower';s.tower=1}continue}
    let X=x,Y=y;if(sea(X,Y)){const i=Math.hypot(s.pts[0][0]-x,s.pts[0][1]-y)<.3?1:0,l=Math.hypot(s.pts[i][0]-x,s.pts[i][1]-y);for(let d=.4;d<Math.min(3,l)&&sea(X,Y);d+=.4){X=x+(s.pts[i][0]-x)*d/l;Y=y+(s.pts[i][1]-y)*d/l}if(sea(X,Y))continue}
    const h=this.span(WS.post,0,1)*k/2;add({kind:WS.post,piece:'post',pts:[[X-h,Y+h],[X+h,Y+h],[X+h,Y-h]],x:X,y:Y,len:h*4,side:s.side,nt:s.nt})}
  if(big)for(const s of segs)if(s.piece==='tower'&&segs.some(q=>(q.piece==='post'||q.gate||q.gate2)&&Math.hypot(q.x-s.x,q.y-s.y)<(q.piece==='post'?5.2:4))){s.piece=s.side>=2?'walk':'straight';s.kind=WS[s.piece];delete s.tower}   /* not tower upon tower */
  if(back)add({kind:WS.corner,piece:'corner',pts:[[x0,y0+cl],[x0,y0],[x0+cr,y0]],x:x0+cr*.3,y:y0+cl*.3,len:cl+cr,side:2});
  if(end)add({kind:WS.end,piece:'end',pts:[[x1-el,y1],[x1,y1],[x1,y1-er]],x:x1-.3,y:y1-.3,len:el+er,side:0});
  const gs=segs.find(q=>q.gate)||segs[0];segs.sort((a,b)=>Math.hypot(a.x-gs.x,a.y-gs.y)-Math.hypot(b.x-gs.x,b.y-gs.y));
  const old=t.fort;t.fort={style,cx:c.x,cy:c.y,box,N:cut.length?cut:null,E:E.flatMap(e=>e.L.map(z=>[e.ax==='x'?0:1,e.at,z[0],z[1],e.si].map(v=>+v.toFixed(2)))),v2:1,segs,gate,gates,wide:st,gateHp:0,door:0,since:W.time,done:0,old:old?old.style:null,oldSegs:old?old.segs.filter(q=>q.done&&!q.gap):null};
  if(old){if(old.works)t.fort.works=old.works;const o=this.built(old)>=.6?old:old.prev;if(o)t.fort.prev={style:o.style,box:o.box,N:o.N,segs:o.segs,gate:o.gate,gates:o.gates,gateHp:o.gateHp,works:o.works}}
  this.items(t);if(this.quiet)return;
  const what=S.name;if(old&&old.style===style){Folk.event(t,'The '+t.name+' began to build a '+(st?'far wider':'wider')+' '+what+' round '+c.name+(st?': it is to take in the streets, the near fields and the ground for the quarters to come.':': the village had grown past its old wall.'),'war');return}
  Folk.event(t,old?'The '+t.name+' began to raise a '+what+' in place of their old '+FORT_STYLES[old.style].name+' round '+c.name+'.':'The '+t.name+' began to ring '+c.name+' with a '+what+', with a gate and a watch on the wall.','war')};
/* a stretch nobody can reach is left out (Fort.leave): the wall on either side of it closes with a tower, which is raised from the wall itself */
Fort.cap=function(t){const f=t.fort,WS=f&&f.segs.length&&WALL_SETS[f.segs[0].set];if(!WS||!f.v2)return 0;const T=f.segs.filter(s=>s.piece==='post'||s.piece==='end'||s.piece==='corner'),R=f.segs.filter(s=>!s.gap&&s.pts.length===2),same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.35;let n=0;
  for(const s of R)for(const p of s.pts){if(R.some(q=>q!==s&&q.pts.some(r=>same(r,p)))||T.some(q=>Math.hypot(q.x-p[0],q.y-p[1])<2.6||q.pts.some(r=>same(r,p))))continue;
    if(!WS.great){if(!s.gate&&!s.gate2&&!s.tower){s.kind=WS.tower;s.piece='tower';s.tower=1;n++}continue}
    const h=this.span(WS.post,0,1)*this.scale(s.set)/2,X=p[0],Y=p[1],e={set:s.set,wall:1,item:1,t:t.id,fort:1,tower:1,prog:s.done?1:0,done:s.done?1:0,kind:WS.post,piece:'post',pts:[[X-h,Y+h],[X+h,Y+h],[X+h,Y-h]],x:X,y:Y,len:h*4,side:s.side};f.segs.push(e);T.push(e);n++}return n};
{const L0=Fort.leave;Fort.leave=function(t,s){if(s.piece==='post'){s.done=1;s.prog=1;s.burnt=0;this.items(t);this.check(t);return}const r=L0.call(this,t,s);if(s.gap&&t.fort&&this.cap(t))this.items(t);return r}}
{/* new buildings keep off the runs as they lie */
 const B0=Fort.blocks;Fort.blocks=function(x,y,r){for(const t of Folk.tribes.values()){const f=t.fort;if(!f||!f.E)continue;const[a,b,c,d]=f.box;if(x<a-r-3||x>c+r+3||y<b-r-3||y>d+r+3)continue;const g=this.great(f),o=g?r+.2:r,k=g?1.2:0;for(const[ax,at,u,v]of f.E){const p=ax?y:x,q=ax?x:y;if(p>u-o-k&&p<v+o&&q>at-o-k&&q<at+o)return true}
   if(g)for(const s of f.segs)if(s.piece==='end'||s.piece==='post')for(const q of s.pts)if(Math.abs(q[0]-x)<o&&Math.abs(q[1]-y)<o)return true}
  const H=[];for(const t of Folk.tribes.values())if(t.fort&&t.fort.E&&t.fort.box&&!(t.fort.prev&&!t.fort.done)){H.push([t.fort,t.fort.box]);t.fort.box=null}try{return B0.call(this,x,y,r)}finally{for(const[f,b]of H)f.box=b}};
 /* a wall finished in an older world is set out anew, as if it had always stood so */
 Fort.reset2=function(t){const f=t.fort;if(!f||f.v2||!f.box||t.moving||!(t.camp.kind==='village'||t.camp.kind==='permanent')||typeof Siege!=='undefined'&&Siege.list.some(s=>s.d===t.id))return 0;
  if(!f.segs.length&&!f.done){/* a plan without a single piece */t.fort=f.prev?Object.assign({done:1,since:f.since,cx:f.cx,cy:f.cy},f.prev):null;this.items(t);return t.fort?this.reset2(t):0}
  const h=f.segs.filter(s=>s.done&&!s.gap).length/Math.max(1,f.segs.filter(s=>!s.gap).length);t.fort=null;delete t.noWall;this.quiet=1;let n=null;try{const lag=typeof City!=='undefined'&&City.off;if(typeof City!=='undefined')City.off=1;try{this.plan(t,f.style)}finally{if(typeof City!=='undefined')City.off=lag}n=t.fort}catch(e){console.error('walls: '+(e.stack||e))}finally{this.quiet=0}
  if(!n||!n.gate||n.segs.length<3){t.fort=f;this.items(t);return 0}for(const s of n.segs)if(!s.gate&&s.piece!=='post'&&!this.spot(t,s))s.gap=1;const L=n.segs.filter(s=>!s.gap);L.forEach((s,i)=>{if(f.done||i<Math.round(h*L.length)){s.prog=1;s.done=1;for(let a=0;a<s.pts.length-1;a++)for(let q=0,m=Math.max(1,Math.round((s.len||2)/1.6));q<=m;q++){const A=s.pts[a],B=s.pts[a+1];this.clearAt({x:A[0]+(B[0]-A[0])*q/m,y:A[1]+(B[1]-A[1])*q/m},1)}}});Object.assign(n,{works:f.works||undefined,gateHp:f.gateHp,done:f.done?1:0,prev:f.prev||null,wip:f.wip||null,since:f.since,at:f.at,check:f.check,grow:f.grow,old:f.old,oldSegs:f.done?null:f.oldSegs,wide:f.wide});if(!n.works)delete n.works;
  for(const b of f.segs)if(b.burnt&&!b.gap){/* a breach stays a breach */const s=n.segs.filter(s=>s.done&&!s.gap&&!s.burnt&&!s.gate&&!s.gate2&&s.pts.length===2).sort((p,q)=>Math.hypot(p.x-b.x,p.y-b.y)-Math.hypot(q.x-b.x,q.y-b.y))[0];if(s){s.burnt=1;s.prog=0}}
  this.cap(t);for(const p of Folk.member(t))if(p.fortW===t.id)p.fortW=0;this.items(t);return 1};
 const U=SaveGame.unpack;SaveGame.unpack=function(){const r=U.apply(this,arguments);try{if(!Fort.square)for(const t of Folk.tribes.values())if(t.fort&&!t.gone)Fort.reset2(t)}catch(e){console.error('walls: '+(e.stack||e))}return r}}
