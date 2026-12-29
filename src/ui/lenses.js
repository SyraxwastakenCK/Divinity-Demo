/* ---- src/ui/lenses.js ---- */
'use strict';
/* ===== Lenses: see the world as a god does =====
   A lens lays one quantity of the simulation over the land: warmth, rain, soil, good farmland, where people live, how
   the peoples see you, wild game, danger. It reads the live state (nothing is estimated for show), is painted on the
   ground with the relief under it, and is renewed every second; what stands on the ground is dimmed while it is on. */
const LENSES={
  temp:{name:'Warmth',icon:'<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v8"/>',lo:'freezing',hi:'hot',ramp:[[40,60,140],[90,150,210],[190,220,200],[240,200,110],[205,75,45]],f:(i,x,y)=>cl((W.T[i]+W.so+(Sky.ready?Sky.at(Sky.Ta,x,y):0)-.1)/.8),text:'How warm it is now, with the season and the passing warm and cold air.'},
  rain:{name:'Rain & cloud',icon:'<path d="M7 14a4 4 0 0 1-.6-8A5.5 5.5 0 0 1 17 6.500a3.8 3.8 0 0 1 .5 7.500z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>',lo:'clear',hi:'downpour',ramp:[[60,70,90],[120,140,165],[90,160,215],[50,100,215],[125,60,200]],sea:1,f:(i,x,y)=>cl(Math.max(Sky.at(Sky.c,x,y)*.4,.35+Sky.at(Sky.P,x,y)*.6-(Sky.at(Sky.P,x,y)>.12?0:1))),text:'Cloud (grey) and falling rain or snow (blue to violet), carried by the wind.'},
  soil:{name:'Soil moisture',icon:'<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z"/>',lo:'parched',hi:'soaked',ramp:[[190,95,50],[225,175,95],[215,215,140],[110,180,140],[35,110,150]],f:(i,x,y)=>cl(Sky.at(Sky.m,x,y)*.75+W.M[i]*.25),text:'The water in the ground: plants and fields grow by it, and it follows the rain.'},
  farm:{name:'Farmland',icon:'<path d="M12 21V8M12 9c-2-1-3-3-3-5 2 1 3 3 3 5zM12 9c2-1 3-3 3-5-2 1-3 3-3 5zM12 14c-2.5-.5-4-2.5-4-4.5 2.5.5 4 2.5 4 4.500zM12 14c2.5-.5 4-2.5 4-4.5-2.5.5-4 2.5-4 4.500z"/><path d="M4 21h16"/>',lo:'barren',hi:'rich',ramp:[[90,75,70],[140,110,75],[200,180,90],[130,185,75],[40,140,60]],f:(i,x,y)=>cl(Farm.fert(x,y)),text:'How well a field would bear here: soil, water nearby and warmth.'},
  folk:{name:'People',icon:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-4 2.5-6 5.5-6s5.5 2 5.5 6"/><circle cx="17" cy="9.5" r="2.2"/><path d="M16.5 14c2.5 0 4.2 1.7 4.2 5"/>',lo:'no one',hi:'crowded',ramp:[[30,30,50],[95,50,110],[190,70,95],[240,150,70],[255,240,170]],cover:1,pts:()=>Folk.list.filter(p=>!p.dead).map(p=>[p.x,p.y,1,7]),k:.09,text:'Where people live and walk.'},
  faith:{name:'How they see you',tc:t=>(PERCEPTS[Influence.of(t).label]||PERCEPTS.unknown).col,legend:()=>Object.values(PERCEPTS).map(p=>[p.name,p.col]),icon:'<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.500S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',cat:1,text:'Each people\'s land in the colour of what it takes you for.'},
  game:{name:'Wild game',icon:'<circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="8" r="1.8"/><circle cx="4.8" cy="12.5" r="1.6"/><circle cx="19.2" cy="12.5" r="1.6"/><path d="M12 11.500c-3 0-5.2 4-4 6 1 1.5 2.8.8 4 .8s3 .7 4-.8c1.2-2-1-6-4-6z"/>',lo:'empty',hi:'teeming',ramp:[[45,40,45],[95,80,55],[150,140,70],[120,185,90],[190,240,130]],cover:1,pts:()=>Eco.list.filter(a=>!a.dead&&!a.owner&&a.sp.diet==='herbivore').map(a=>[a.x,a.y,cl((a.sp.mass||4)/6,.25,1.5),9]),k:.12,text:'Plant-eaters running wild: what hunters and beasts of prey live on.'},
  fear:{name:'Where game is afraid',icon:'<path d="M12 4c-5 0-8 4-8 9v7l2.7-2 2.6 2 2.7-2 2.7 2 2.6-2 2.7 2v-7c0-5-3-9-8-9z"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>',lo:'at ease',hi:'avoided',ramp:[[50,70,60],[105,110,80],[190,140,80],[190,80,70],[110,30,60]],f:(i,x,y)=>cl((Eco.fearAt('FP',x,y)+Eco.fearAt('FH',x,y))*.55),text:'Where animals were killed by hunters or by people: the herds graze elsewhere for days.'},
  strat:{name:'Strategic places',icon:'<path d="M3 20l5-9 3 4 4-8 6 13z"/><path d="M12 20l-1.500-3 2-2-1-2.500"/>',lo:'open country',hi:'closed in',ramp:[[55,60,58],[80,84,70],[120,108,78],[170,130,80],[220,170,95]],sea:0,f:(i,x,y)=>{let v=0;for(const s of Strategic.list){const r=s.k==='valley'?13:8,d=Math.hypot(s.x-x,s.y-y);if(d<r)v=Math.max(v,(1-d/r)*(.45+.55*s.v))}return Math.max(v,Eco.Ac[i]>=3?.06:.0)},text:'Passes, straits, necks of land, valleys and bays, in the colour of the people that holds them.'},
  danger:{name:'Danger',icon:'<path d="M12 3L2.5 20h19z"/><path d="M12 10v5M12 17.500v.5"/>',lo:'safe',hi:'deadly',ramp:[[40,60,60],[110,120,70],[215,170,70],[225,95,50],[160,25,45]],cover:1,k:.2,text:'Beasts of prey, wars, sickness and disasters going on now.',
    pts:()=>{const L=[];for(const a of Eco.list)if(!a.dead&&!a.owner&&a.sp.diet==='carnivore'&&!a.fly)L.push([a.x,a.y,cl((a.sp.mass||4)/5,.3,1.6),8]);for(const w of War.list)if(!w.over)for(const id of[w.a,w.b]){const t=Folk.tribes.get(id);if(t)L.push([t.camp.x,t.camp.y,3,14])}for(const E of WorldEvents.list)if(!E.done&&E.x!=null&&!/festival|harvest|migration/.test(E.type))L.push([E.x,E.y,1.5+(E.sev||1),Math.max(6,E.r||8)]);for(const t of Folk.tribes.values())if(Plague.in(t))L.push([t.camp.x,t.camp.y,3,9]);return L}},
};
const Lens={
  on:'',ver:0,at:-1e9,R:3,cv:null,
  set(id){this.on=this.on===id?'':id;this.at=-1e9;this.ver++;cv.style.opacity=this.on?.62:'';this.render()},
  col(R,v){v=cl(v)*(R.length-1);const i=Math.min(R.length-2,v|0),u=v-i,a=R[i],b=R[i+1];return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]},
  /* any css colour as three numbers */
  rgb(c){const M=this.rc||(this.rc={});if(M[c])return M[c];const g=(this.rg||(this.rg=el('canvas').getContext('2d',{willReadFrequently:true})));g.clearRect(0,0,1,1);g.fillStyle=c;g.fillRect(0,0,1,1);const d=g.getImageData(0,0,1,1).data;return M[c]=[d[0],d[1],d[2]]},
  build(){const L=LENSES[this.on],N=W.N,R=this.R,n=Math.ceil(N/R);if(!this.cv)this.cv=el('canvas');if(this.cv.width!==n)this.cv.width=this.cv.height=n;const g=this.cv.getContext('2d'),im=g.createImageData(n,n),D=im.data;let F=null,Cx=null;
    if(L.pts||L.cat){F=new Float32Array(n*n);if(L.cat)Cx=new Array(n*n);const P=L.cat?[...Folk.tribes.values()].map(t=>[t.camp.x,t.camp.y,1,Math.max(11,(Polity.radius(t)||0)+3),L.tc(t)?this.rgb(L.tc(t)):null]).filter(p=>p[4]):L.pts();
      for(const[x,y,w,r,c]of P){const q=r/R,cx=x/R,cy=y/R;for(let j=Math.max(0,Math.floor(cy-q));j<=Math.min(n-1,cy+q);j++)for(let i=Math.max(0,Math.floor(cx-q));i<=Math.min(n-1,cx+q);i++){const d=((i+.5-cx)**2+(j+.5-cy)**2)/(q*q);if(d>=1)continue;const k=j*n+i;if(L.cat){const v=Math.min(1,(1-d)*2.2);if(v>F[k]){F[k]=v;Cx[k]=c}}else F[k]+=w*(1-d)*(1-d)*L.k}}}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=Math.min(N-1,i*R+1),y=Math.min(N-1,j*R+1),m=y*N+x,k=j*n+i,o=k*4,sea=W.H[m]<W.sea;let c,a=226;
      if(L.cat){if(!Cx[k]||sea){D[o]=20;D[o+1]=24;D[o+2]=34;D[o+3]=sea?70:165;continue}c=Cx[k];a=120+115*F[k]}
      else{const v=F?1-Math.exp(-F[k]*1.6):L.f(m,x+.5,y+.5);c=this.col(L.ramp,v);if(sea)a=L.sea?165:F&&v>.05?120:60}
      D[o]=c[0];D[o+1]=c[1];D[o+2]=c[2];D[o+3]=a}
    g.putImageData(im,0,0);this.ver++;this.built=this.on},
  frame(){if(!this.on||!W||!Folk.tribes||!Sky.ready)return;const now=performance.now();if(this.built===this.on&&now-this.at<1000)return;if(this.built===this.on&&!speed&&this.wt===W.time)return;this.at=now;this.wt=W.time;try{this.build()}catch(e){console.warn(e)}},
  /* on the ground picture */
  draw(){if(!this.on||!this.cv||this.built!==this.on)return;wt();ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha=.94;ctx.drawImage(this.cv,0,0,W.S,W.S);const L=LENSES[this.on];if(L.lines){ctx.globalAlpha=1;ctx.lineCap='round';try{L.lines(ctx,W.K)}catch(e){}}ctx.restore()},
  /* ---------- the choice, and what the colours mean ---------- */
  open:false,
  toggle(){this.open=!this.open;if(!this.open&&this.on)this.set(this.on);this.render()},
  next(){const K=['',...Object.keys(LENSES)],i=(K.indexOf(this.on)+1)%K.length;if(!K[i]){this.on&&this.set(this.on);this.open=false;this.render()}else{this.open=true;this.set(K[i])}},
  render(){let d=$('#lens');if(!this.open){if(d)d.hidden=true;return}if(!d){d=el('div','g');d.id='lens';$('#hud').append(d)}d.hidden=false;d.innerHTML='';const row=el('div','lnr');
    for(const id in LENSES){const L=LENSES[id],b=el('button',this.on===id?'on':'',(Look.LENS[id]&&Art.icon(Look.LENS[id]))||'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+L.icon+'</svg>');b.title=L.name;b.setAttribute('aria-label',L.name);b.onclick=()=>this.set(id);row.append(b)}d.append(row);/* on a phone the choices lie in one row that can be pushed along */{const o=row.querySelector('.on');row.scrollLeft=o&&o.offsetLeft?o.offsetLeft-row.offsetLeft-row.clientWidth/2+o.offsetWidth/2:this.sx||0;row.onscroll=()=>this.sx=row.scrollLeft}
    const L=LENSES[this.on];if(!L){d.append(el('div','dim','Choose what to see laid over the land.'));return}
    const tx=el('div','dim'+(this.all?' all':''),L.text);tx.onclick=()=>{this.all=this.all?0:1;tx.classList.toggle('all',!!this.all)};d.append(el('b','lnn',L.name),tx);
    if(L.cat){const h=el('div','lnc');for(const[n,c]of L.legend().slice(0,14)){const s=el('span','','<i style="background:'+c+'"></i>');s.append(document.createTextNode(n));h.append(s)}d.append(h)}
    else{const g='linear-gradient(90deg,'+L.ramp.map(c=>'rgb('+c+')').join(',')+')';d.append(el('div','lng','<span>'+L.lo+'</span><i style="background:'+g+'"></i><span>'+L.hi+'</span>'))}},
};
DV.on('frame',()=>Lens.frame());DV.on('worldBuilt',()=>{Lens.built='';Lens.at=-1e9});

;
