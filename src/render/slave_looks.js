/* ---- src/render/slave_looks.js ---- */
'use strict';
/* ===== No two of the unfree look alike =====
   The player's sheets show one man and one woman. tools/slaveart/looks.py marked in every frame what is skin, hair, cloth and beard (mask_slm_* and
   mask_slf_* in dist/assets_14.js); here each person gets a look of their own, for life: skin, hair, beard or cropped head, long or short hair or
   a kerchief, a little taller or broader. The rags are the same dirty white for all, as in the pictures in chains. With age the hair turns grey. The light and shade of the drawing stay as they are.
   Frames are painted when they are first seen and forgotten when nobody wears them. Without the masks everybody is drawn as in the sheet. */
const SlaveLook={
  on:true,CAP:9e6,   /* pixels of painted frames kept at most */
  SK:[20,60,110,160,200],HK:[15,40,70,100,130],
  BASE:{slf:{skin:[[41,19,9],[82,53,39],[142,101,80],[200,149,120],[232,184,152]],hair:[[30,16,9],[56,35,26],[90,62,48],[124,91,72],[153,120,104]]},
        slm:{skin:[[45,17,5],[82,54,39],[142,101,80],[202,149,119],[233,183,150]],hair:[[32,16,6],[58,38,24],[90,64,46],[123,94,70],[155,120,98]]}},
  SKIN:{own:null,fair:[[48,26,20],[118,72,58],[196,140,118],[236,186,162],[250,212,192]],olive:[[40,26,14],[100,70,42],[160,118,78],[205,162,114],[226,186,140]],brown:[[34,20,12],[76,46,28],[122,78,50],[160,108,72],[182,130,92]],dark:[[26,15,10],[56,33,22],[88,54,37],[118,76,53],[142,96,70]],deep:[[20,12,10],[40,25,19],[62,40,30],[86,57,44],[112,78,62]]},
  HAIR:{own:null,black:[[13,10,10],[27,22,21],[49,42,41],[77,68,66],[104,94,92]],blond:[[56,38,18],[116,84,42],[176,136,74],[214,176,108],[236,206,144]],red:[[44,16,8],[104,42,18],[158,74,34],[192,104,54],[214,134,80]],grey:[[44,42,42],[92,90,90],[142,140,138],[178,176,174],[204,202,200]],light:[[44,28,14],[90,62,36],[136,98,60],[170,128,84],[196,156,110]],brown:[[22,13,9],[48,31,22],[78,53,38],[108,78,58],[132,100,78]]},
/* the dirty white of the pictures in chains, dark to light. The working pictures were drawn in beige and brown: W and T say which light there (shirt, trousers) is which light here, D what colour it had */
  RAG:{K:[25,60,100,140,180,220,240],slf:[[38,25,14],[76,61,47],[114,98,83],[154,138,122],[196,178,158],[230,218,201],[244,233,214]],slm:[[38,27,14],[74,61,46],[112,98,84],[152,138,122],[193,180,161],[229,221,204],[242,234,219]],
    work:/^(eat|dig|hammer|lean|wipe)$/,W:[[0,60,100,150,180,195,255],[0,60,108,174,208,224,255]],T:[[0,45,80,110,135,160,255],[0,45,92,146,176,198,255]],D:[[0,70,110,150,185,255],[0,88,128,170,205,250],[0,66,106,150,184,240],[0,50,86,127,158,225]]},
  /* which hair goes with which skin */
  FIT:{own:['own','brown','black','light','own'],fair:['blond','light','red','own','brown','blond'],olive:['black','brown','own','black'],brown:['black','black','brown'],dark:['black','black','brown'],deep:['black']},
  L:new WeakMap(),T:{},M:new Map(),V:new Map(),px:0,n:0,at:-1,
  rnd(id,k){let h=Math.imul(id^k*0x9E3779B1,0x85EBCA6B);h=Math.imul(h^h>>>13,0xC2B2AE35);h=Math.imul(h^h>>>16,0x27D4EB2F);return((h^h>>>15)>>>0)/4294967296},
  /* the look of a person: the same whenever and wherever one sees them, and after loading a save */
  of(p){const old=p.age>=46+this.rnd(p.id,9)*16?1:0,Z=this.L.get(p);if(Z&&Z.old===old)return Z;const r=k=>this.rnd(p.id,k),pick=(A,k)=>A[Math.min(A.length-1,r(k)*A.length|0)],w=p.sex==='F',u=r(1);
    const skin=u<.18?'own':u<.36?'fair':u<.55?'olive':u<.72?'brown':u<.87?'dark':'deep',hair=old?'grey':pick(this.FIT[skin],2),u3=r(3);
    const style=w?(u3<.4?'':u3<.7?'bob':'ker'):u3<.27?'':u3<.52?'beard':u3<.68?'stubble':u3<.86?'crop':'cropbeard';
    const q={old,skin,hair,style,h:.95+r(6)*.1,w:.96+r(7)*.09};q.key=[skin,hair,style].join('-');this.L.set(p,q);return q},
  /* light -> colour, 256 steps, from five known colours */
  lut(K,R){const k=K.join()+R.join();if(this.T[k])return this.T[k];const o=new Float32Array(768),X=[0,...K,255];for(let c=0;c<3;c++){const Y=[R[0][c]*.2,...R.map(q=>q[c]),Math.min(255,R[4][c]*1.18)];for(let i=0,j=0;i<256;i++){while(j<5&&i>X[j+1])j++;o[i*3+c]=Y[j]+(Y[j+1]-Y[j])*(i-X[j])/(X[j+1]-X[j])}}return this.T[k]=o},
  mix(X,Y,x){let j=0;while(j<X.length-2&&x>X[j+1])j++;return Y[j]+(Y[j+1]-Y[j])*(x-X[j])/(X[j+1]-X[j])},
  /* light in a working picture -> dirty white, 256 steps; d: what the drawing had there */
  rag(s,t){const k='rag'+s+t;if(this.T[k])return this.T[k];const G=this.RAG,X=[0,...G.K,255],o=new Float32Array(768),d=new Float32Array(768),M=t?G[t]:null;for(let i=0;i<256;i++){const l=M?this.mix(M[0],M[1],i):i;for(let c=0;c<3;c++){o[i*3+c]=this.mix(X,[0,...G[s].map(q=>q[c]),250],l);d[i*3+c]=this.mix(G.D[0],G.D[c+1],i)}}return this.T[k]={o,d}},
  mask(n){let m=this.M.get(n);if(m){m.u=rt;return m.d?m:null}m={u:rt,d:null};this.M.set(n,m);const src=window.TREE_ASSETS&&TREE_ASSETS['mask_'+n];if(!src){m.u=1e12;return null}
    const full=im=>{const c=el('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const D=g.getImageData(0,0,c.width,c.height).data,d=new Uint8Array(c.width*c.height);for(let i=0;i<d.length;i++)d[i]=Math.round(D[i*4]/20);m.w=c.width;m.d=d;c.width=0;Lean.shut(im)};Lean.img(src).then(im=>Lean.real(im)).then(full).catch(()=>{});return null},
  /* one frame in the colours of a look */
  bake(im,m,s,q,Q,f,L){const w=Q.w,h=Q.h,c=Q.c||1,X=f%c*w,Y=(f/c|0)*h,B=this.BASE[s];const cv0=this.c0||(this.c0=el('canvas'));if(cv0.width<w)cv0.width=w;if(cv0.height<h)cv0.height=h;const g=this.g0||(this.g0=cv0.getContext('2d',{willReadFrequently:true}));g.clearRect(0,0,cv0.width,cv0.height);g.drawImage(im,X,Y,w,h,0,0,w,h);
    const I=g.getImageData(0,0,w,h),D=I.data,M=m.d,bs=this.lut(this.SK,B.skin),bh=this.lut(this.HK,B.hair),ts=this.SKIN[L.skin]?this.lut(this.SK,this.SKIN[L.skin]):bs,th=this.HAIR[L.hair]?this.lut(this.HK,this.HAIR[L.hair]):bh,work=this.RAG.work.test(q),cw=work?this.rag(s,'W'):null,ct=work?this.rag(s,'T'):null,rg=this.rag(s,'').o,bob=L.style==='bob',crop=/^crop/.test(L.style),beard=/beard$/.test(L.style),stub=L.style==='stubble',ker=L.style==='ker';
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;if(!D[i+3])continue;let k=M[(Y+y)*m.w+X+x];if(!k)continue;const r=D[i],a=D[i+1],b=D[i+2],l=Math.min(255,r*.3+a*.55+b*.15|0),o=l*3;
      if(k===3||k===11){if(work){const z=k===3?cw:ct;D[i]=z.o[o]+(r-z.d[o])*.35;D[i+1]=z.o[o+1]+(a-z.d[o+1])*.35;D[i+2]=z.o[o+2]+(b-z.d[o+2])*.35}continue}
      if(k===1||k===4||k===10){let R=ts[o]+(r-bs[o])*.3,G=ts[o+1]+(a-bs[o+1])*.3,H=ts[o+2]+(b-bs[o+2])*.3;if(k!==1&&(beard||stub)){const q=beard?k===4?.8:.38:.38,j=Math.floor(l*(beard?.42:.35)+(beard?4:0))*3;R+=(th[j]-R)*q;G+=(th[j+1]-G)*q;H+=(th[j+2]-H)*q}D[i]=R;D[i+1]=G;D[i+2]=H;continue}
      /* hair, and what is under it when it is cut */
      if(k>5){if(bob){if(k===7){D[i+3]=0;continue}if(k===6){for(let c=0;c<3;c++)D[i+c]=rg[450+c];continue}if(k===8){for(let c=0;c<3;c++)D[i+c]=ts[285+c];continue}for(let c=0;c<3;c++)D[i+c]=th[30+c];continue}if(crop){if(k===7){D[i+3]=0;continue}for(let c=0;c<3;c++)D[i+c]=ts[42+c];continue}}
      if(crop){const j=Math.min(255,l*.62+42|0)*3,n=Math.min(255,l*.5+18|0)*3;for(let c=0;c<3;c++)D[i+c]=ts[j+c]*.62+th[n+c]*.38;continue}
      if(ker&&k===5){const q=Math.max(50,Math.min(215,172*Math.pow(l/52,.55)))|0;for(let c=0;c<3;c++)D[i+c]=rg[q*3+c];continue}
      const j=Math.min(104,l)*3,q=l<105?.3*Math.max(.4,Math.min(1.6,(th[j]+th[j+1]+th[j+2])/(bh[o]+bh[o+1]+bh[o+2]))):0;D[i]=th[j]+(r-bh[o])*q;D[i+1]=th[j+1]+(a-bh[o+1])*q;D[i+2]=th[j+2]+(b-bh[o+2])*q}
    g.putImageData(I,0,0);return cv0},
  /* like Sheets.put, in somebody's own colours; false: not ready, take the sheet */
  put(g,s,q,Q,f,k,al,L){if(!this.on||!Q)return false;const sh=Sheets.S['beast_'+s+'_'+q];if(!sh||!sh.L)return false;const m=this.mask(s+'_'+q);if(!m)return false;let lv=Sheets.lvl(sh,k/L.h*1.12);/* tall or small: everybody equally sharp */const nm=s+'_'+q+'/',top=sh.L.length-1;
    /* a great crowd: the next ones are painted smaller, so that a telephone has room for them */if(!this.V.has(nm+lv+'/'+L.key)){if(this.px>this.CAP&&vt-(this.tC||0)>.3){this.tC=vt;this.trim(.4)}if(lv<top&&this.px>this.CAP*.7&&this.V.has(nm+(lv+1)+'/'+L.key))lv++;else if(this.px>this.CAP)lv=Math.min(top,lv+(this.px>this.CAP*1.5?2:1))}
    const d=1<<lv,cw=Math.ceil(Q.w/d),ch=Math.ceil(Q.h/d),c=Q.c||1,key=nm+lv+'/'+L.key;
    let v=this.V.get(key);if(!v){const e=el('canvas');e.width=cw*c;e.height=ch*Math.ceil(Q.n/c);v={e,g:e.getContext('2d'),b:new Uint8Array(Q.n),n:0,u:rt};this.V.set(key,v);this.px+=e.width*e.height}v.u=rt;
    if(!v.b[f]){if(this.at!==vt){this.at=vt;this.n=0}
      if(this.n>=7&&v.n){/* enough for one picture: the nearest frame that is there */for(let j=1;j<Q.n;j++){const a=(f+j)%Q.n,b=(f-j+Q.n)%Q.n;if(v.b[b]){f=b;break}if(v.b[a]){f=a;break}}}
      else if(!sh.L[0]){/* the full size is being fetched */Sheets.soon(sh);sh.top=0;if(!v.n)return false;for(let j=1;j<Q.n;j++){const a=(f+j)%Q.n,b=(f-j+Q.n)%Q.n;if(v.b[b]){f=b;break}if(v.b[a]){f=a;break}}}
      else{sh.top=0;this.n++;let im=this.bake(sh.L[0],m,s,q,Q,f,L),w=Q.w,h=Q.h;const x=f%c*cw,y=(f/c|0)*ch;
        /* smaller step by step, so that the lines stay */for(let j=1;j<lv;j++){const t=this['c'+j]||(this['c'+j]=el('canvas')),W1=Math.ceil(w/2),H1=Math.ceil(h/2);t.width=W1;t.height=H1;const G=t.getContext('2d');G.imageSmoothingQuality='high';G.drawImage(im,0,0,w,h,0,0,w/2,h/2);im=t;w/=2;h/=2}
        v.g.imageSmoothingEnabled=lv>0;v.g.imageSmoothingQuality='high';v.g.drawImage(im,0,0,w,h,x,y,Q.w/d,Q.h/d);v.b[f]=1;v.n++}}
    g.globalAlpha=al;g.drawImage(v.e,f%c*cw,(f/c|0)*ch,Q.w/d,Q.h/d,-Q.ax*k,-Q.ay*k,Q.w*k,Q.h*k);return true},
  drop(k){const v=this.V.get(k);this.px-=v.e.width*v.e.height;v.e.width=v.e.height=0;this.V.delete(k)},
  /* too much: what nobody wears just now goes first */
  trim(s){for(const[k,v]of[...this.V].sort((a,b)=>a[1].u-b[1].u)){if(this.px<=this.CAP*.6||rt-v.u<s)break;this.drop(k)}},
  tend(){if((this.tT||0)>rt)return;this.tT=rt+2;for(const[k,v]of this.V)if(rt-v.u>14)this.drop(k);if(this.px>this.CAP)this.trim(.5);for(const[k,m]of this.M)if(m.d&&rt-m.u>40)this.M.delete(k)}
};
;
