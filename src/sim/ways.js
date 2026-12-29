/* ---- src/sim/ways.js ---- */
'use strict';
/* ===== Ways: finding the way over the land =====
   People used to walk straight at their goal and only look for a way round once they had run into something, so a long
   journey (a move, a pilgrimage, trade, flight) ended at the first cliff, lake or river. Now anyone setting out for a
   place more than a few steps away, when the straight line is not open, plans the way first: an A* search over the
   whole map that knows what walking costs. Easy ground and roads are cheap, steep ground, thick wood and shallow
   water are dear, bridges are used where they stand; sea, cliffs, lava and deep unbridged rivers cannot be crossed.
   So paths bend round mountains, follow valleys, meet at bridges and fords, and travellers of one road walk together.
   The search is skipped when the two places are not joined by land (Eco.region), limited per moment, and its results
   are shared by everyone going the same way for a while. */
const WAY_DX=[1,-1,0,0,1,1,-1,-1],WAY_DY=[0,0,1,-1,1,-1,1,-1];
const Way={
  G:null,cache:new Map(),spent:0,stats:{n:0,hit:0,ms:0},
  reset(){const n=W.N*W.N;this.G=new Float32Array(n);this.P=new Int32Array(n);this.S=new Uint32Array(n);this.C=new Uint32Array(n);this.st=1;this.cache.clear();this.hk=new Int32Array(n);this.hf=new Float32Array(n)},
  /* what one step on cell i costs (1 = open level ground); 0 = cannot be walked */
  cost(i){const N=W.N;if(!Eco.walkable(i%N+.5,(i/N|0)+.5,HUMAN))return 0;let c=1;if(Eco.BR&&Eco.BR[i])return 1;
    if(Eco.Wet&&Eco.Wet[i])c+=2.2;const a=Eco.Ac?Eco.Ac[i]:0;if(a>=2)c+=1.8;else if(a===1)c+=.5;const h=Env.hk[i];if(h===6)c+=.8;else if(h===3||h===4)c+=.25;else if(h===8)c+=.4;
    if(typeof Trails!=='undefined'&&Trails.RD){const R=Trails.R,M=N*R,k=((i/N|0)*R+(R>>1))*M+(i%N)*R+(R>>1);if(Trails.RD[k]>4)c=Math.min(c,.6)}return c},
  clear(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/.4);let wet=0;for(let k=1;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;if(!Eco.walkable(x,y,HUMAN))return false;const i=(y|0)*W.N+(x|0);if(Eco.Wet&&Eco.Wet[i]&&!Eco.BR[i]&&++wet>4)return false}return true},
  /* list of points from (x0,y0) to (x1,y1), or null when there is no way */
  find(x0,y0,x1,y1,max=70000){const N=W.N;if(!this.G||this.G.length!==N*N)this.reset();
    const s=(y0|0)*N+(x0|0),g=(y1|0)*N+(x1|0);if(s===g)return[[x1,y1]];const key=((y0>>2)*4096+(x0>>2))+':'+((y1>>1)*4096+(x1>>1)),hit=this.cache.get(key);
    if(hit&&W.time-hit.t<DAY&&hit.br===(W.brv||0)&&(!hit.p||this.clear(x0,y0,hit.p.length?hit.p[0][0]:x1,hit.p.length?hit.p[0][1]:y1))){   /* found from a place near by: only good if its first stretch is open from here too */this.stats.hit++;return hit.p&&hit.p.map(q=>q.slice()).concat([[x1,y1]])}
    const r0=Eco.region(x0,y0),r1=Eco.region(x1,y1);if(r0<0||r1<0||r0!==r1)return null;
    const T0=performance.now();const G=this.G,P=this.P,S=this.S,C=this.C,st=++this.st,hk=this.hk,hf=this.hf,gx=g%N,gy=g/N|0;let hn=0;
    const H=i=>{const dx=Math.abs(i%N-gx),dy=Math.abs((i/N|0)-gy);return(Math.max(dx,dy)+.414*Math.min(dx,dy))*.95};
    const push=(k,f)=>{let i=hn++;while(i>0){const p=(i-1)>>1;if(hf[p]<=f)break;hk[i]=hk[p];hf[i]=hf[p];i=p}hk[i]=k;hf[i]=f};
    const pop=()=>{const r=hk[0],k=hk[--hn],f=hf[hn];let i=0;for(;;){let c=i*2+1;if(c>=hn)break;if(c+1<hn&&hf[c+1]<hf[c])c++;if(hf[c]>=f)break;hk[i]=hk[c];hf[i]=hf[c];i=c}hk[i]=k;hf[i]=f;return r};
    G[s]=0;S[s]=st;P[s]=s;push(s,H(s));let n=0,ok=false;
    while(hn>0&&n<max&&hn<hk.length-9){const c=pop();if(C[c]===st)continue;C[c]=st;if(c===g){ok=true;break}n++;const cx=c%N,cy=c/N|0;
      for(let d=0;d<8;d++){const dx=WAY_DX[d],dy=WAY_DY[d],nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=N||ny>=N)continue;const j=ny*N+nx;if(C[j]===st)continue;
        const w=this.cost(j);if(!w)continue;if(d>3&&(!Eco.walkable(nx+.5,cy+.5,HUMAN)||!Eco.walkable(cx+.5,ny+.5,HUMAN)))continue;
        const v=G[c]+w*(d>3?1.414:1);if(S[j]!==st||v<G[j]){S[j]=st;G[j]=v;P[j]=c;push(j,v+H(j))}}}
    let out=null;if(ok){const R=[];for(let c=g;c!==s;c=P[c])R.push([c%N+.5,(c/N|0)+.5]);R.reverse();
      /* pulled straight where the land is open and no dearer */
      out=[];let a=[x0,y0],i=0;while(i<R.length){let k=Math.min(R.length-1,i+14);while(k>i&&!this.clear(a[0],a[1],R[k][0],R[k][1]))k--;out.push(R[k]);a=R[k];i=k+1}}
    const ms=performance.now()-T0;this.spent+=ms;this.stats.n++;this.stats.ms+=ms;
    if(this.cache.size>400){let k=0;for(const q of this.cache.keys()){this.cache.delete(q);if(++k>120)break}}this.cache.set(key,{t:W.time,p:out&&out.slice(0,-1),br:W.brv||0});
    if(out)out[out.length-1]=[x1,y1];return out},
  /* the way someone setting out should take: null = straight ahead (or the old look-round when they run into something) */
  NO:/^(flee|fight|defend|hunt|stalk|carried|play|chat|sleep|eat|drink)$/,
  plan(p,st,tx,ty){if(this.NO.test(st)&&!(st==='hunt'&&p.pty&&!p.stalk&&typeof Chase!=='undefined'&&!Chase.off&&/^(muster|go|place)$/.test((Chase.of(p)||{}).st))||p.war&&!/^(march|towater|forage|sortie)$/.test(st))return null;   /* an army on the march needs its way too */const d=Math.hypot(tx-p.x,ty-p.y);if(d<6||p.swim>W.time)return null;
    if(p.path&&p.path.length&&p.state===st&&p.wayTo&&Math.hypot(p.wayTo[0]-tx,p.wayTo[1]-ty)<4){const L=p.path[p.path.length-1];L[0]=tx;L[1]=ty;return p.path}   /* on the way there already */
    if(this.spent>(p.trip||p.refuge||p.trade?32:14))return null;   /* those far from home may ask first: walking straight ahead they would turn back at every cliff */if(this.clear(p.x,p.y,tx,ty))return null;const w=this.find(p.x,p.y,tx,ty,d<20?9000:70000);if(w&&w.length)p.wayTo=[tx,ty];return w&&w.length?w:null},
  /* can one walk from a to b at all */
  joined(x0,y0,x1,y1){const a=Eco.region(x0,y0);return a>=0&&a===Eco.region(x1,y1)},
};
DV.on('simStep',()=>{Way.spent=0});
DV.on('worldBuilt',()=>Way.reset());

;
